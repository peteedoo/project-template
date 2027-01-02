import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import Lusor, { LusorError, type ListedDevice } from "@lusor/sdk";

export type DevicePlatform = "android" | "ios";
export type WorkflowMode = "research_only" | "research_and_draft";
type StoppedStatus = "login_required" | "app_not_installed" | "blocked" | "error";
export type ReportStatus = "draft_ready" | "research_completed" | StoppedStatus;
export type PublishGateStatus = "paused_before_publish" | "not_reached";
export type NonEmpty<T> = [T, ...T[]];

export interface ReferenceReel {
  creatorHandle: string;
  captionSummary: string;
  viewsOrLikes: string;
}

interface BaseReport {
  topic: string;
  devicePlatform: DevicePlatform;
  capturedAt: string;
  published: false;
  summary: string;
}

export type InstagramTrialReelsReport =
  | (BaseReport & {
      mode: "research_and_draft";
      status: "draft_ready";
      accountHandle: string | null;
      trialReelsToggleAvailable: boolean;
      draftCaption: string;
      publishGateStatus: "paused_before_publish";
      referenceReels: ReferenceReel[];
    })
  | (BaseReport & {
      mode: WorkflowMode;
      status: "research_completed";
      accountHandle: string | null;
      trialReelsToggleAvailable: null;
      draftCaption: null;
      publishGateStatus: "not_reached";
      referenceReels: NonEmpty<ReferenceReel>;
    })
  | (BaseReport & {
      mode: WorkflowMode;
      status: StoppedStatus;
      accountHandle: null;
      trialReelsToggleAvailable: null;
      draftCaption: null;
      publishGateStatus: "not_reached";
      referenceReels: [];
    });

export interface TrialReelsRunExpectations {
  topic: string;
  mode: WorkflowMode;
  devicePlatform: DevicePlatform;
  fallbackCapturedAt?: string;
}

export type TrialReelsParseResult =
  | { ok: true; report: InstagramTrialReelsReport }
  | { ok: false; kind: "schema_mismatch" | "run_mismatch"; message: string };

const ISO_DATE_TIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isIsoDateTime(value: string): boolean {
  return ISO_DATE_TIME_RE.test(value) && !Number.isNaN(Date.parse(value));
}

function isPersistentIpActiveError(error: unknown): boolean {
  if (!(error instanceof LusorError) || error.statusCode !== 409) {
    return false;
  }
  if (isRecord(error.body) && error.body.error === "persistent_ip_active") {
    return true;
  }
  return error.message.includes("persistent_ip_active");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyArray<T>(items: T[]): items is NonEmpty<T> {
  return items.length > 0;
}

function isDevicePlatform(value: unknown): value is DevicePlatform {
  return value === "android" || value === "ios";
}

function isWorkflowMode(value: unknown): value is WorkflowMode {
  return value === "research_only" || value === "research_and_draft";
}

function isReportStatus(value: unknown): value is ReportStatus {
  return (
    value === "draft_ready" ||
    value === "research_completed" ||
    value === "login_required" ||
    value === "app_not_installed" ||
    value === "blocked" ||
    value === "error"
  );
}

function isPublishGateStatus(value: unknown): value is PublishGateStatus {
  return value === "paused_before_publish" || value === "not_reached";
}

function parseOptionalNonEmptyString(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  return undefined;
}

function parseReferenceReel(
  value: unknown,
  index: number,
): { ok: true; value: ReferenceReel } | { ok: false; message: string } {
  if (!isRecord(value)) {
    return { ok: false, message: `referenceReels[${index}] must be a JSON object.` };
  }
  if (typeof value.creatorHandle !== "string" || value.creatorHandle.trim().length === 0) {
    return { ok: false, message: `referenceReels[${index}].creatorHandle must be a non-empty string.` };
  }
  if (typeof value.captionSummary !== "string" || value.captionSummary.trim().length === 0) {
    return { ok: false, message: `referenceReels[${index}].captionSummary must be a non-empty string.` };
  }
  if (typeof value.viewsOrLikes !== "string" || value.viewsOrLikes.trim().length === 0) {
    return { ok: false, message: `referenceReels[${index}].viewsOrLikes must be a non-empty string.` };
  }

  return {
    ok: true,
    value: {
      creatorHandle: value.creatorHandle.trim(),
      captionSummary: value.captionSummary.trim(),
      viewsOrLikes: value.viewsOrLikes.trim(),
    },
  };
}

export function parseTrialReelsReport(
  value: unknown,
  expected: TrialReelsRunExpectations,
): TrialReelsParseResult {
  if (!isRecord(value)) {
    return { ok: false, kind: "schema_mismatch", message: "Report must be a JSON object." };
  }
  if (typeof value.topic !== "string" || value.topic.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "topic must be a non-empty string." };
  }
  if (!isWorkflowMode(value.mode)) {
    return { ok: false, kind: "schema_mismatch", message: 'mode must be "research_only" or "research_and_draft".' };
  }
  if (!isDevicePlatform(value.devicePlatform)) {
    return { ok: false, kind: "schema_mismatch", message: 'devicePlatform must be "android" or "ios".' };
  }
  if (!isReportStatus(value.status)) {
    return { ok: false, kind: "schema_mismatch", message: "status is not a supported report status." };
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

  const accountHandle = parseOptionalNonEmptyString(value.accountHandle);
  if (accountHandle === undefined) {
    return { ok: false, kind: "schema_mismatch", message: "accountHandle must be a non-empty string or null." };
  }

  if (
    value.trialReelsToggleAvailable !== null &&
    typeof value.trialReelsToggleAvailable !== "boolean"
  ) {
    return { ok: false, kind: "schema_mismatch", message: "trialReelsToggleAvailable must be a boolean or null." };
  }

  const draftCaption = parseOptionalNonEmptyString(value.draftCaption);
  if (draftCaption === undefined) {
    return { ok: false, kind: "schema_mismatch", message: "draftCaption must be a non-empty string or null." };
  }

  if (value.published !== false) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: "published must be false because this Kit enforces a mandatory pause gate before publishing.",
    };
  }
  if (!isPublishGateStatus(value.publishGateStatus)) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: 'publishGateStatus must be "paused_before_publish" or "not_reached".',
    };
  }
  if (typeof value.summary !== "string" || value.summary.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "summary must be a non-empty string." };
  }
  if (!Array.isArray(value.referenceReels)) {
    return { ok: false, kind: "schema_mismatch", message: "referenceReels must be an array." };
  }

  const referenceReels: ReferenceReel[] = [];
  for (let index = 0; index < value.referenceReels.length; index += 1) {
    const parsed = parseReferenceReel(value.referenceReels[index], index);
    if (!parsed.ok) {
      return { ok: false, kind: "schema_mismatch", message: parsed.message };
    }
    referenceReels.push(parsed.value);
  }

  if (value.topic.trim().toLowerCase() !== expected.topic.trim().toLowerCase()) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched topic "${value.topic.trim()}" (expected "${expected.topic}").`,
    };
  }
  if (value.mode !== expected.mode) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched mode "${value.mode}" (expected "${expected.mode}").`,
    };
  }
  if (value.devicePlatform !== expected.devicePlatform) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched devicePlatform "${value.devicePlatform}" (connected phone is "${expected.devicePlatform}").`,
    };
  }

  const base: BaseReport = {
    topic: expected.topic,
    devicePlatform: expected.devicePlatform,
    capturedAt: resolvedCapturedAt,
    published: false,
    summary: value.summary.trim(),
  };

  if (value.status === "draft_ready") {
    if (expected.mode !== "research_and_draft") {
      return {
        ok: false,
        kind: "run_mismatch",
        message: 'status "draft_ready" is not valid when MODE is "research_only".',
      };
    }
    if (
      typeof value.trialReelsToggleAvailable !== "boolean" ||
      draftCaption === null ||
      value.publishGateStatus !== "paused_before_publish"
    ) {
      return {
        ok: false,
        kind: "schema_mismatch",
        message:
          'status "draft_ready" requires boolean trialReelsToggleAvailable, non-empty draftCaption, and publishGateStatus "paused_before_publish".',
      };
    }
    return {
      ok: true,
      report: {
        ...base,
        mode: "research_and_draft",
        status: "draft_ready",
        accountHandle,
        trialReelsToggleAvailable: value.trialReelsToggleAvailable,
        draftCaption,
        publishGateStatus: "paused_before_publish",
        referenceReels,
      },
    };
  }

  if (value.status === "research_completed") {
    if (
      value.trialReelsToggleAvailable !== null ||
      draftCaption !== null ||
      value.publishGateStatus !== "not_reached" ||
      !isNonEmptyArray(referenceReels)
    ) {
      return {
        ok: false,
        kind: "schema_mismatch",
        message:
          'status "research_completed" requires trialReelsToggleAvailable=null, draftCaption=null, publishGateStatus="not_reached", and at least one reference reel.',
      };
    }
    return {
      ok: true,
      report: {
        ...base,
        mode: expected.mode,
        status: "research_completed",
        accountHandle,
        trialReelsToggleAvailable: null,
        draftCaption: null,
        publishGateStatus: "not_reached",
        referenceReels,
      },
    };
  }

  if (
    accountHandle !== null ||
    value.trialReelsToggleAvailable !== null ||
    draftCaption !== null ||
    value.publishGateStatus !== "not_reached" ||
    referenceReels.length > 0
  ) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: `status "${value.status}" requires null accountHandle/trialReelsToggleAvailable/draftCaption, publishGateStatus="not_reached", and empty referenceReels.`,
    };
  }

  return {
    ok: true,
    report: {
      ...base,
      mode: expected.mode,
      status: value.status,
      accountHandle: null,
      trialReelsToggleAvailable: null,
      draftCaption: null,
      publishGateStatus: "not_reached",
      referenceReels: [],
    },
  };
}

function parseMode(raw: string | undefined): WorkflowMode {
  if (!raw || raw.trim().length === 0) return "research_and_draft";
  const normalized = raw.trim().toLowerCase();
  if (isWorkflowMode(normalized)) return normalized;
  throw new Error('MODE must be "research_only" or "research_and_draft".');
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string, max: number): number {
  if (!raw || raw.trim().length === 0) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > max) {
    throw new Error(`${name} must be an integer between 1 and ${max}.`);
  }
  return parsed;
}

function parseExitCountry(raw: string | undefined): string | null {
  if (!raw || raw.trim().length === 0) return null;
  const normalized = raw.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(normalized)) {
    throw new Error("LUSOR_EXIT_COUNTRY must be a 2-letter ISO 3166-1 alpha-2 country code (for example us or gb).");
  }
  return normalized;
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
  topic: string;
  mode: WorkflowMode;
  draftCaption: string;
  devicePlatform: DevicePlatform;
  capturedAt: string;
}): string {
  const modeStep =
    params.mode === "research_and_draft"
      ? `After checking up to 3 reference Reels for "${params.topic}", open the Reel composer if a signed-in account and sample video clip are available on the phone, check whether the Trial Reels toggle is visible, prepare the caption "${params.draftCaption}", and STOP before tapping Share or Publish (return status "draft_ready", published false, publishGateStatus "paused_before_publish"). If no media clip is ready for drafting, return status "research_completed" with the reference Reels and publishGateStatus "not_reached".`
      : `Stay read-only in search/Reels discovery for "${params.topic}", collect up to 3 reference Reels (creatorHandle, captionSummary, viewsOrLikes), and return status "research_completed" with trialReelsToggleAvailable null, draftCaption null, published false, and publishGateStatus "not_reached".`;

  return [
    `Open the Instagram app on this real ${params.devicePlatform} phone for a Trial Reels research and draft preparation workflow on topic "${params.topic}".`,
    'If Instagram is not installed on this phone, stop immediately and return status "app_not_installed", accountHandle null, trialReelsToggleAvailable null, draftCaption null, published false, publishGateStatus "not_reached", empty referenceReels, and a concise summary.',
    'If Instagram shows a login, sign-up, or account selection wall because no account is signed in, stop immediately. Never sign in, create an account, or enter credentials. Return status "login_required", accountHandle null, trialReelsToggleAvailable null, draftCaption null, published false, publishGateStatus "not_reached", empty referenceReels, and a concise summary describing the sign-in screen.',
    'If an anti-bot challenge, verification checkpoint, or access block appears, stop immediately and return status "blocked" with null optional fields, published false, publishGateStatus "not_reached", and empty referenceReels.',
    modeStep,
    "Mandatory pause gate: NEVER tap Share, Publish, Post, Follow, Like, Comment, or Send DM. Never fabricate Reels, captions, or handles that are not on screen.",
    `Return JSON matching the schema with topic "${params.topic}", mode "${params.mode}", devicePlatform "${params.devicePlatform}", capturedAt "${params.capturedAt}", and published false.`,
  ].join("\n");
}

async function main(): Promise<void> {
  const apiKey = process.env.LUSOR_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set LUSOR_API_KEY to an API key from the Lusor app.");
  }

  const topic = process.env.TOPIC?.trim() || "mobile app workflow demo";
  const mode = parseMode(process.env.MODE);
  const draftCaption =
    process.env.DRAFT_CAPTION?.trim() ||
    "Testing a short workflow walkthrough as a Trial Reel before sharing to the main feed.";
  const exitCountry = parseExitCountry(process.env.LUSOR_EXIT_COUNTRY);
  const maxCredits = parsePositiveInt(process.env.MAX_CREDITS, 250, "MAX_CREDITS", 2000);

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

  if (exitCountry) {
    try {
      await lusor.device(phone.id).setInternetLocation({ country: exitCountry });
    } catch (error: unknown) {
      if (isPersistentIpActiveError(error)) {
        throw new Error(
          `Phone ${phone.id} already has an active Persistent IP, so setInternetLocation cannot change its rotating exit country. Omit LUSOR_EXIT_COUNTRY to keep the attached Persistent IP.`,
        );
      }
      throw error;
    }
  }

  const devicePlatform: DevicePlatform = phone.platform;
  const capturedAt = new Date().toISOString();

  const task = await lusor.agent({
    device: phone.id,
    maxCredits,
    schema,
    prompt: buildPrompt({
      topic,
      mode,
      draftCaption,
      devicePlatform,
      capturedAt,
    }),
  });

  if (process.env.LUSOR_DEBUG === "1") {
    console.error(`device=${phone.id} status=${task.status} recordingUrl=${task.recordingUrl}`);
  }

  if (task.status !== "completed") {
    throw new Error(`Agent ended with ${task.status}${task.error ? `: ${task.error}` : ""}`);
  }

  const parsed = parseTrialReelsReport(task.data, {
    topic,
    mode,
    devicePlatform,
    fallbackCapturedAt: capturedAt,
  });
  if (!parsed.ok) {
    const label =
      parsed.kind === "schema_mismatch"
        ? "Agent returned data that did not match output.schema.json"
        : "Agent returned data that did not match this run's inputs";
    throw new Error(`${label}: ${parsed.message}`);
  }

  console.log(JSON.stringify(parsed.report, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
