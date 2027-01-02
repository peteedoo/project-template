import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import Lusor, { type ListedDevice } from "@lusor/sdk";

const SUPPORTED_ENGINES: readonly [
  "perplexity",
  "google_mobile",
  "chatgpt_web",
  "claude",
] = ["perplexity", "google_mobile", "chatgpt_web", "claude"];
export type SearchEngine = (typeof SUPPORTED_ENGINES)[number];

type NonCompletedStatus = "login_required" | "blocked" | "error";
type EngineStatus = "completed" | NonCompletedStatus;
export type DevicePlatform = "android" | "ios";
export type NonEmpty<T> = [T, ...T[]];

interface BaseEngineResult {
  engine: SearchEngine;
  answerSummary: string;
  citedUrls: string[];
  mentionedBrands: string[];
}

export type EngineVisibilityResult =
  | (BaseEngineResult & {
      status: NonCompletedStatus;
      mentioned: false;
      rank: null;
    })
  | (BaseEngineResult & {
      status: "completed";
      mentioned: false;
      rank: null;
    })
  | (BaseEngineResult & {
      status: "completed";
      mentioned: true;
      rank: number;
    });

export interface AiSearchVisibilityReport {
  query: string;
  targetBrand: string;
  devicePlatform: DevicePlatform;
  capturedAt: string;
  enginesChecked: number;
  engines: NonEmpty<EngineVisibilityResult>;
}

export interface VisibilityRunExpectations {
  query: string;
  targetBrand: string;
  devicePlatform: DevicePlatform;
  requestedEngines: NonEmpty<SearchEngine>;
  fallbackCapturedAt?: string;
}

export type VisibilityParseErrorKind = "schema_mismatch" | "consistency_mismatch" | "run_mismatch";

export type VisibilityParseResult =
  | { ok: true; report: AiSearchVisibilityReport }
  | { ok: false; kind: VisibilityParseErrorKind; message: string };

const ISO_DATE_TIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isIsoDateTime(value: string): boolean {
  return ISO_DATE_TIME_RE.test(value) && !Number.isNaN(Date.parse(value));
}

const ENGINE_INSTRUCTIONS: Readonly<Record<SearchEngine, string>> = {
  perplexity:
    "perplexity: open https://www.perplexity.ai/ in the mobile browser, submit the query, and read the answer, cited URLs or domains, and mentioned brands.",
  google_mobile:
    "google_mobile: open https://www.google.com/ in the mobile browser, search the query, and read the Google Mobile AI Overview or top AI summary, cited URLs, and mentioned brands.",
  chatgpt_web:
    "chatgpt_web: open https://chatgpt.com/ in the mobile browser and submit the query only if guest access works without signing in; otherwise record login_required or blocked.",
  claude:
    "claude: open https://claude.ai/ in the mobile browser and submit the query only if guest access works without signing in; otherwise record login_required or blocked.",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyArray<T>(items: T[]): items is NonEmpty<T> {
  return items.length > 0;
}

function isSearchEngine(value: unknown): value is SearchEngine {
  return (
    value === "perplexity" ||
    value === "google_mobile" ||
    value === "chatgpt_web" ||
    value === "claude"
  );
}

function isEngineStatus(value: unknown): value is EngineStatus {
  return (
    value === "completed" ||
    value === "login_required" ||
    value === "blocked" ||
    value === "error"
  );
}

function isDevicePlatform(value: unknown): value is DevicePlatform {
  return value === "android" || value === "ios";
}

function parseNonEmptyStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.trim().length === 0) return null;
    result.push(item.trim());
  }
  return result;
}

function parseRank(value: unknown): number | null | undefined {
  if (value === null) return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1) {
    return value;
  }
  return undefined;
}

type EngineParseResult =
  | { ok: true; value: EngineVisibilityResult }
  | { ok: false; message: string };

function parseEngineResult(value: unknown, index: number): EngineParseResult {
  if (!isRecord(value)) {
    return { ok: false, message: `engines[${index}] must be a JSON object.` };
  }
  if (!isSearchEngine(value.engine)) {
    return { ok: false, message: `engines[${index}].engine is not a supported search engine.` };
  }
  if (!isEngineStatus(value.status)) {
    return { ok: false, message: `engines[${index}].status is not a supported status.` };
  }
  if (typeof value.mentioned !== "boolean") {
    return { ok: false, message: `engines[${index}].mentioned must be a boolean.` };
  }

  const rank = parseRank(value.rank);
  if (rank === undefined) {
    return { ok: false, message: `engines[${index}].rank must be an integer >= 1 or null.` };
  }

  if (typeof value.answerSummary !== "string" || value.answerSummary.trim().length === 0) {
    return { ok: false, message: `engines[${index}].answerSummary must be a non-empty string.` };
  }

  const citedUrls = parseNonEmptyStringList(value.citedUrls);
  if (!citedUrls) {
    return { ok: false, message: `engines[${index}].citedUrls must be an array of non-empty strings.` };
  }

  const mentionedBrands = parseNonEmptyStringList(value.mentionedBrands);
  if (!mentionedBrands) {
    return { ok: false, message: `engines[${index}].mentionedBrands must be an array of non-empty strings.` };
  }

  const base: BaseEngineResult = {
    engine: value.engine,
    answerSummary: value.answerSummary.trim(),
    citedUrls,
    mentionedBrands,
  };

  if (value.status !== "completed") {
    if (value.mentioned || rank !== null) {
      return {
        ok: false,
        message: `engines[${index}] with status "${value.status}" requires mentioned=false and rank=null.`,
      };
    }
    return {
      ok: true,
      value: {
        ...base,
        status: value.status,
        mentioned: false,
        rank: null,
      },
    };
  }

  if (!value.mentioned) {
    if (rank !== null) {
      return {
        ok: false,
        message: `engines[${index}] with status "completed" and mentioned=false requires rank=null.`,
      };
    }
    return {
      ok: true,
      value: {
        ...base,
        status: "completed",
        mentioned: false,
        rank: null,
      },
    };
  }

  if (rank === null) {
    return {
      ok: false,
      message: `engines[${index}] with status "completed" and mentioned=true requires integer rank >= 1.`,
    };
  }

  return {
    ok: true,
    value: {
      ...base,
      status: "completed",
      mentioned: true,
      rank,
    },
  };
}

export function parseVisibilityReport(
  value: unknown,
  expected: VisibilityRunExpectations,
): VisibilityParseResult {
  if (!isRecord(value)) {
    return { ok: false, kind: "schema_mismatch", message: "Report must be a JSON object." };
  }
  if (typeof value.query !== "string" || value.query.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "query must be a non-empty string." };
  }
  if (typeof value.targetBrand !== "string" || value.targetBrand.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "targetBrand must be a non-empty string." };
  }
  if (!isDevicePlatform(value.devicePlatform)) {
    return { ok: false, kind: "schema_mismatch", message: 'devicePlatform must be "android" or "ios".' };
  }
  const rawCapturedAt = typeof value.capturedAt === "string" ? value.capturedAt.trim() : "";
  const resolvedCapturedAt = isIsoDateTime(rawCapturedAt)
    ? rawCapturedAt
    : expected.fallbackCapturedAt && isIsoDateTime(expected.fallbackCapturedAt)
      ? expected.fallbackCapturedAt
      : null;
  if (resolvedCapturedAt === null) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: "capturedAt must be a valid ISO 8601 date-time string.",
    };
  }
  if (
    typeof value.enginesChecked !== "number" ||
    !Number.isInteger(value.enginesChecked) ||
    value.enginesChecked < 1
  ) {
    return { ok: false, kind: "schema_mismatch", message: "enginesChecked must be an integer >= 1." };
  }
  if (!Array.isArray(value.engines) || value.engines.length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "engines must be a non-empty array." };
  }

  const parsedEngines: EngineVisibilityResult[] = [];
  const seen = new Set<SearchEngine>();

  for (let index = 0; index < value.engines.length; index += 1) {
    const parsed = parseEngineResult(value.engines[index], index);
    if (!parsed.ok) {
      return { ok: false, kind: "schema_mismatch", message: parsed.message };
    }
    if (seen.has(parsed.value.engine)) {
      return {
        ok: false,
        kind: "run_mismatch",
        message: `Duplicate engine entry "${parsed.value.engine}" in report.`,
      };
    }
    seen.add(parsed.value.engine);
    parsedEngines.push(parsed.value);
  }

  if (value.enginesChecked !== parsedEngines.length) {
    return {
      ok: false,
      kind: "consistency_mismatch",
      message: `enginesChecked (${value.enginesChecked}) does not match engines.length (${parsedEngines.length}).`,
    };
  }

  if (!isNonEmptyArray(parsedEngines)) {
    return { ok: false, kind: "schema_mismatch", message: "engines must contain at least one result." };
  }

  const normalizedQuery = value.query.trim();
  if (normalizedQuery.toLowerCase() !== expected.query.trim().toLowerCase()) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched query "${normalizedQuery}" (expected "${expected.query}").`,
    };
  }

  const normalizedBrand = value.targetBrand.trim();
  if (normalizedBrand.toLowerCase() !== expected.targetBrand.trim().toLowerCase()) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched targetBrand "${normalizedBrand}" (expected "${expected.targetBrand}").`,
    };
  }

  if (value.devicePlatform !== expected.devicePlatform) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched devicePlatform "${value.devicePlatform}" (connected phone is "${expected.devicePlatform}").`,
    };
  }

  const requestedSet = new Set<SearchEngine>(expected.requestedEngines);
  for (const engineResult of parsedEngines) {
    if (!requestedSet.has(engineResult.engine)) {
      return {
        ok: false,
        kind: "run_mismatch",
        message: `Agent returned unrequested engine "${engineResult.engine}".`,
      };
    }
  }
  const missingEngines = expected.requestedEngines.filter((engine) => !seen.has(engine));
  if (missingEngines.length > 0) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent omitted requested engine(s): ${missingEngines.join(", ")}.`,
    };
  }

  return {
    ok: true,
    report: {
      query: expected.query,
      targetBrand: expected.targetBrand,
      devicePlatform: expected.devicePlatform,
      capturedAt: resolvedCapturedAt,
      enginesChecked: parsedEngines.length,
      engines: parsedEngines,
    },
  };
}

function formatParseErrorLabel(kind: VisibilityParseErrorKind): string {
  switch (kind) {
    case "schema_mismatch":
      return "Agent returned data that did not match output.schema.json";
    case "consistency_mismatch":
      return "Agent returned internally inconsistent report fields";
    case "run_mismatch":
      return "Agent returned data that did not match this run's inputs";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
  if (!raw || raw.trim().length === 0) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

function parseEngines(raw: string | undefined): NonEmpty<SearchEngine> {
  const source = raw && raw.trim().length > 0 ? raw : "perplexity,google_mobile,chatgpt_web";
  const tokens = source
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);

  const unique: SearchEngine[] = [];
  for (const token of tokens) {
    if (!isSearchEngine(token)) {
      throw new Error(
        `Unsupported engine "${token}" in ENGINES. Allowed values: ${SUPPORTED_ENGINES.join(", ")}.`,
      );
    }
    if (!unique.includes(token)) {
      unique.push(token);
    }
  }

  if (!isNonEmptyArray(unique)) {
    throw new Error(
      `ENGINES must list at least one engine. Allowed values: ${SUPPORTED_ENGINES.join(", ")}.`,
    );
  }

  return unique;
}

function selectPhone(phones: ListedDevice[], deviceId: string | undefined): ListedDevice {
  if (!deviceId) {
    const connected = phones.find((phone) => phone.connected);
    if (!connected) {
      throw new Error("No connected phone found. Connect one in the Lusor app under Phones.");
    }
    return connected;
  }

  const exact = phones.find((phone) => phone.id === deviceId);
  if (exact) return exact;

  const prefixMatches = phones.filter((phone) => phone.id.startsWith(deviceId));
  if (prefixMatches.length === 1 && prefixMatches[0]) {
    return prefixMatches[0];
  }
  if (prefixMatches.length > 1) {
    throw new Error(`LUSOR_DEVICE_ID prefix "${deviceId}" matches multiple phones. Use the full id.`);
  }

  throw new Error(`Phone ${deviceId} not found in this workspace.`);
}

async function loadOutputSchema(): Promise<Record<string, unknown>> {
  const raw = await readFile(new URL("./output.schema.json", import.meta.url), "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) {
    throw new Error("output.schema.json must contain a JSON object.");
  }
  return parsed;
}

function buildPrompt(params: {
  query: string;
  targetBrand: string;
  devicePlatform: DevicePlatform;
  capturedAt: string;
  engines: NonEmpty<SearchEngine>;
}): string {
  const browser = params.devicePlatform === "ios" ? "Safari" : "Chrome";
  const engineLines = params.engines.map((engine) => `- ${ENGINE_INSTRUCTIONS[engine]}`);

  return [
    `Run a read-only mobile AI search visibility check in ${browser} for the query "${params.query}" and target brand "${params.targetBrand}".`,
    "Check each requested engine in order:",
    ...engineLines,
    "Strict read-only pause gate: never sign in, create an account, enter credentials, post, buy, or attempt to solve or bypass login walls, verification challenges, or CAPTCHAs.",
    'If an engine requires sign-in before answering, stop on that engine and return status "login_required", mentioned false, rank null, empty citedUrls, empty mentionedBrands, and a short answerSummary explaining that sign-in is required.',
    'If a CAPTCHA, anti-bot challenge, or access block appears, stop on that engine immediately and return status "blocked", mentioned false, rank null, empty citedUrls, empty mentionedBrands, and a short answerSummary.',
    'If the page fails to load or errors out, return status "error", mentioned false, rank null, empty citedUrls, empty mentionedBrands, and a short answerSummary.',
    `When status is "completed", set mentioned to true if "${params.targetBrand}" appears in the answer (case-insensitive). When mentioned is true, set rank to its 1-based position in the answer or brand list (minimum 1). When mentioned is false, set rank to null. Write a concise answerSummary, list visible citedUrls (full URLs or cited domains shown on screen), and list mentionedBrands containing only the products, tools, or brands directly recommended or compared for the query in order of appearance (exclude incidental code hosts, hardware makers, or underlying model API routers).`,
    `Return JSON matching the schema with query "${params.query}", targetBrand "${params.targetBrand}", devicePlatform "${params.devicePlatform}", capturedAt "${params.capturedAt}", enginesChecked ${params.engines.length}, and exactly one entry in engines for each requested engine.`,
  ].join("\n");
}

async function main(): Promise<void> {
  const apiKey = process.env.LUSOR_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set LUSOR_API_KEY to an API key from the Lusor app.");
  }

  const query = process.env.QUERY?.trim() || "best mobile use agent";
  const targetBrand = process.env.TARGET_BRAND?.trim() || "Lusor";
  const engines = parseEngines(process.env.ENGINES);
  const maxCredits = parsePositiveInt(process.env.MAX_CREDITS, 250, "MAX_CREDITS");

  const lusor = new Lusor({ apiKey });
  const schema = await loadOutputSchema();

  const phones = await lusor.devices.list();
  const deviceId = process.env.LUSOR_DEVICE_ID?.trim() || undefined;
  const phone = selectPhone(phones, deviceId);
  if (!phone.connected) {
    throw new Error(`Phone ${phone.id} is offline. Connect it before running this Kit.`);
  }
  if (!isDevicePlatform(phone.platform)) {
    throw new Error(
      `Unsupported phone platform "${String(phone.platform)}" for phone ${phone.id}. Expected "android" or "ios".`,
    );
  }

  const devicePlatform: DevicePlatform = phone.platform;
  const capturedAt = new Date().toISOString();

  const task = await lusor.agent({
    device: phone.id,
    maxCredits,
    schema,
    prompt: buildPrompt({
      query,
      targetBrand,
      devicePlatform,
      capturedAt,
      engines,
    }),
  });

  if (process.env.LUSOR_DEBUG === "1") {
    console.error(`device=${phone.id} status=${task.status} recordingUrl=${task.recordingUrl}`);
  }

  if (task.status !== "completed") {
    throw new Error(`Agent ended with ${task.status}${task.error ? `: ${task.error}` : ""}`);
  }

  const parsed = parseVisibilityReport(task.data, {
    query,
    targetBrand,
    devicePlatform,
    requestedEngines: engines,
    fallbackCapturedAt: capturedAt,
  });
  if (!parsed.ok) {
    throw new Error(`${formatParseErrorLabel(parsed.kind)}: ${parsed.message}`);
  }

  console.log(JSON.stringify(parsed.report, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
