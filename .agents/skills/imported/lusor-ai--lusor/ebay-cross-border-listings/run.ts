import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import Lusor, { LusorError, type ListedDevice } from "@lusor/sdk";

export type DevicePlatform = "android" | "ios";
export type ListingSurface = "app" | "mobile_web";
type NonCompletedStatus = "login_required" | "blocked" | "error";
export type ReportStatus = "completed" | NonCompletedStatus;
export type BuyingFormat = "buy_it_now" | "auction" | "best_offer" | "unknown";
export type NonEmpty<T> = [T, ...T[]];

export interface CrossBorderListing {
  title: string;
  price: number;
  currency: string;
  shipping: string;
  condition: string;
  sellerLocation: string;
  buyingFormat: BuyingFormat;
  url: string | null;
}

interface BaseReport {
  query: string;
  devicePlatform: DevicePlatform;
  exitCountry: string | null;
  surface: ListingSurface;
  capturedAt: string;
  summary: string;
}

export type EbayCrossBorderListingsReport =
  | (BaseReport & {
      status: "completed";
      listings: NonEmpty<CrossBorderListing>;
    })
  | (BaseReport & {
      status: NonCompletedStatus;
      listings: [];
    });

export interface ListingsRunExpectations {
  query: string;
  devicePlatform: DevicePlatform;
  exitCountry: string | null;
  maxListings: number;
  fallbackCapturedAt?: string;
}

export type ListingsParseResult =
  | { ok: true; report: EbayCrossBorderListingsReport }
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

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNonEmptyArray<T>(items: T[]): items is NonEmpty<T> {
  return items.length > 0;
}

function isDevicePlatform(value: unknown): value is DevicePlatform {
  return value === "android" || value === "ios";
}

function isListingSurface(value: unknown): value is ListingSurface {
  return value === "app" || value === "mobile_web";
}

function isReportStatus(value: unknown): value is ReportStatus {
  return (
    value === "completed" ||
    value === "login_required" ||
    value === "blocked" ||
    value === "error"
  );
}

function isBuyingFormat(value: unknown): value is BuyingFormat {
  return (
    value === "buy_it_now" ||
    value === "auction" ||
    value === "best_offer" ||
    value === "unknown"
  );
}

function parseListing(
  value: unknown,
  index: number,
): { ok: true; value: CrossBorderListing } | { ok: false; message: string } {
  if (!isRecord(value)) {
    return { ok: false, message: `listings[${index}] must be a JSON object.` };
  }
  if (typeof value.title !== "string" || value.title.trim().length === 0) {
    return { ok: false, message: `listings[${index}].title must be a non-empty string.` };
  }
  if (!isFiniteNonNegative(value.price)) {
    return { ok: false, message: `listings[${index}].price must be a finite number >= 0.` };
  }
  if (typeof value.currency !== "string" || !/^[A-Z]{3}$/.test(value.currency.trim())) {
    return { ok: false, message: `listings[${index}].currency must be a 3-letter uppercase ISO code.` };
  }
  if (typeof value.shipping !== "string" || value.shipping.trim().length === 0) {
    return { ok: false, message: `listings[${index}].shipping must be a non-empty string.` };
  }
  if (typeof value.condition !== "string" || value.condition.trim().length === 0) {
    return { ok: false, message: `listings[${index}].condition must be a non-empty string.` };
  }
  if (typeof value.sellerLocation !== "string" || value.sellerLocation.trim().length === 0) {
    return { ok: false, message: `listings[${index}].sellerLocation must be a non-empty string.` };
  }
  if (!isBuyingFormat(value.buyingFormat)) {
    return { ok: false, message: `listings[${index}].buyingFormat is not a supported buying format.` };
  }

  let url: string | null;
  if (value.url === null) {
    url = null;
  } else if (typeof value.url === "string" && value.url.trim().length > 0) {
    url = value.url.trim();
  } else {
    return { ok: false, message: `listings[${index}].url must be a non-empty string or null.` };
  }

  return {
    ok: true,
    value: {
      title: value.title.trim(),
      price: value.price,
      currency: value.currency.trim(),
      shipping: value.shipping.trim(),
      condition: value.condition.trim(),
      sellerLocation: value.sellerLocation.trim(),
      buyingFormat: value.buyingFormat,
      url,
    },
  };
}

export function parseEbayListingsReport(
  value: unknown,
  expected: ListingsRunExpectations,
): ListingsParseResult {
  if (!isRecord(value)) {
    return { ok: false, kind: "schema_mismatch", message: "Report must be a JSON object." };
  }
  if (typeof value.query !== "string" || value.query.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "query must be a non-empty string." };
  }
  if (!isDevicePlatform(value.devicePlatform)) {
    return { ok: false, kind: "schema_mismatch", message: 'devicePlatform must be "android" or "ios".' };
  }
  if (
    value.exitCountry !== null &&
    (typeof value.exitCountry !== "string" || !/^[a-z]{2}$/.test(value.exitCountry))
  ) {
    return { ok: false, kind: "schema_mismatch", message: "exitCountry must be a 2-letter lowercase country code or null." };
  }
  if (!isListingSurface(value.surface)) {
    return { ok: false, kind: "schema_mismatch", message: 'surface must be "app" or "mobile_web".' };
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
  if (typeof value.summary !== "string" || value.summary.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "summary must be a non-empty string." };
  }
  if (!Array.isArray(value.listings)) {
    return { ok: false, kind: "schema_mismatch", message: "listings must be an array." };
  }

  const parsedListings: CrossBorderListing[] = [];
  for (let index = 0; index < value.listings.length; index += 1) {
    const parsed = parseListing(value.listings[index], index);
    if (!parsed.ok) {
      return { ok: false, kind: "schema_mismatch", message: parsed.message };
    }
    parsedListings.push(parsed.value);
  }

  if (value.status === "completed" && !isNonEmptyArray(parsedListings)) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: 'status "completed" requires at least one entry in listings.',
    };
  }
  if (value.status !== "completed" && parsedListings.length > 0) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: `status "${value.status}" requires an empty listings array.`,
    };
  }

  if (value.query.trim().toLowerCase() !== expected.query.trim().toLowerCase()) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched query "${value.query.trim()}" (expected "${expected.query}").`,
    };
  }
  if (value.devicePlatform !== expected.devicePlatform) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched devicePlatform "${value.devicePlatform}" (connected phone is "${expected.devicePlatform}").`,
    };
  }
  if (value.exitCountry !== expected.exitCountry) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched exitCountry "${String(value.exitCountry)}" (expected "${String(expected.exitCountry)}").`,
    };
  }
  if (parsedListings.length > expected.maxListings) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned ${parsedListings.length} listings, exceeding MAX_LISTINGS (${expected.maxListings}).`,
    };
  }

  const base: BaseReport = {
    query: expected.query,
    devicePlatform: expected.devicePlatform,
    exitCountry: expected.exitCountry,
    surface: value.surface,
    capturedAt: resolvedCapturedAt,
    summary: value.summary.trim(),
  };

  if (value.status === "completed") {
    if (!isNonEmptyArray(parsedListings)) {
      return {
        ok: false,
        kind: "schema_mismatch",
        message: 'status "completed" requires at least one entry in listings.',
      };
    }
    return {
      ok: true,
      report: {
        ...base,
        status: "completed",
        listings: parsedListings,
      },
    };
  }

  return {
    ok: true,
    report: {
      ...base,
      status: value.status,
      listings: [],
    },
  };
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
    throw new Error("LUSOR_EXIT_COUNTRY must be a 2-letter ISO 3166-1 alpha-2 country code (for example us, gb, or jp).");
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
  query: string;
  devicePlatform: DevicePlatform;
  exitCountry: string | null;
  maxListings: number;
  capturedAt: string;
}): string {
  const browser = params.devicePlatform === "ios" ? "Safari" : "Chrome";
  const exitLabel = params.exitCountry ?? "null";

  return [
    `Run a read-only eBay cross-border listing comparison for "${params.query}" on this real ${params.devicePlatform} phone.`,
    `Try opening the eBay mobile app first (set surface to "app"). If the eBay app is not installed or fails to open, fall back to https://www.ebay.com/ in ${browser} (set surface to "mobile_web").`,
    "Dismiss optional sign-in, notification, or personalization prompts if they have a skip or close control.",
    `Search for "${params.query}" and extract up to ${params.maxListings} non-sponsored product listings with exact title, numeric price, 3-letter uppercase ISO currency code (for example USD, GBP, JPY, EUR), shipping cost text, condition, seller location (country or region shown on the result or listing page, or "Not listed" if omitted), buyingFormat ("buy_it_now", "auction", "best_offer", or "unknown"), and url (full URL if visible in mobile web or null in the native app).`,
    "Strict read-only pause gate: never sign in, create an account, place a bid, tap Buy It Now, add to cart, watch an item, message a seller, or try to solve or bypass a CAPTCHA.",
    'If a mandatory login wall blocks search results, return status "login_required" with an empty listings array and a concise summary.',
    'If a CAPTCHA or access block appears, return status "blocked" with an empty listings array and a concise summary.',
    'If eBay fails to load or returns an error, return status "error" with an empty listings array and a concise summary.',
    `Return JSON matching the schema with query "${params.query}", devicePlatform "${params.devicePlatform}", exitCountry ${exitLabel === "null" ? "null" : `"${exitLabel}"`}, capturedAt "${params.capturedAt}", and at most ${params.maxListings} entries in listings.`,
  ].join("\n");
}

async function main(): Promise<void> {
  const apiKey = process.env.LUSOR_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set LUSOR_API_KEY to an API key from the Lusor app.");
  }

  const query = process.env.SEARCH_QUERY?.trim() || "Nintendo Switch OLED Japan";
  const maxListings = parsePositiveInt(process.env.MAX_LISTINGS, 5, "MAX_LISTINGS", 10);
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
      query,
      devicePlatform,
      exitCountry,
      maxListings,
      capturedAt,
    }),
  });

  if (process.env.LUSOR_DEBUG === "1") {
    console.error(`device=${phone.id} status=${task.status} recordingUrl=${task.recordingUrl}`);
  }

  if (task.status !== "completed") {
    throw new Error(`Agent ended with ${task.status}${task.error ? `: ${task.error}` : ""}`);
  }

  const parsed = parseEbayListingsReport(task.data, {
    query,
    devicePlatform,
    exitCountry,
    maxListings,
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
