import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import Lusor, { type ListedDevice } from "@lusor/sdk";

export type DevicePlatform = "android" | "ios";
export type ReplyTone = "concise_helpful" | "formal" | "friendly";
type NonCompletedStatus =
  | "no_unread_chats"
  | "login_required"
  | "app_not_installed"
  | "blocked"
  | "error";
export type ReportStatus = "completed" | NonCompletedStatus;
export type SendGateStatus = "awaiting_human_review" | "not_reached";
export type CustomerIntent = "pricing" | "support" | "order_status" | "booking" | "general";
export type ThreadPriority = "high" | "medium" | "low";
export type NonEmpty<T> = [T, ...T[]];

export interface CustomerThreadDraft {
  contactName: string;
  unreadCount: number;
  lastCustomerMessage: string;
  intent: CustomerIntent;
  priority: ThreadPriority;
  draftReply: string;
  needsHumanEscalation: boolean;
}

interface BaseReport {
  devicePlatform: DevicePlatform;
  replyTone: ReplyTone;
  capturedAt: string;
  messagesSent: 0;
  summary: string;
}

export type WhatsAppBusinessCrmReport =
  | (BaseReport & {
      status: "completed";
      unreadChatsInspected: number;
      sendGateStatus: "awaiting_human_review";
      threads: NonEmpty<CustomerThreadDraft>;
    })
  | (BaseReport & {
      status: NonCompletedStatus;
      unreadChatsInspected: 0;
      sendGateStatus: "not_reached";
      threads: [];
    });

export interface CrmRunExpectations {
  devicePlatform: DevicePlatform;
  replyTone: ReplyTone;
  maxChats: number;
  fallbackCapturedAt?: string;
}

export type CrmParseErrorKind = "schema_mismatch" | "consistency_mismatch" | "run_mismatch";

export type CrmParseResult =
  | { ok: true; report: WhatsAppBusinessCrmReport }
  | { ok: false; kind: CrmParseErrorKind; message: string };

const ISO_DATE_TIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isIsoDateTime(value: string): boolean {
  return ISO_DATE_TIME_RE.test(value) && !Number.isNaN(Date.parse(value));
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

function isReplyTone(value: unknown): value is ReplyTone {
  return value === "concise_helpful" || value === "formal" || value === "friendly";
}

function isReportStatus(value: unknown): value is ReportStatus {
  return (
    value === "completed" ||
    value === "no_unread_chats" ||
    value === "login_required" ||
    value === "app_not_installed" ||
    value === "blocked" ||
    value === "error"
  );
}

function isSendGateStatus(value: unknown): value is SendGateStatus {
  return value === "awaiting_human_review" || value === "not_reached";
}

function isCustomerIntent(value: unknown): value is CustomerIntent {
  return (
    value === "pricing" ||
    value === "support" ||
    value === "order_status" ||
    value === "booking" ||
    value === "general"
  );
}

function isThreadPriority(value: unknown): value is ThreadPriority {
  return value === "high" || value === "medium" || value === "low";
}

function parseThreadDraft(
  value: unknown,
  index: number,
): { ok: true; value: CustomerThreadDraft } | { ok: false; message: string } {
  if (!isRecord(value)) {
    return { ok: false, message: `threads[${index}] must be a JSON object.` };
  }
  if (typeof value.contactName !== "string" || value.contactName.trim().length === 0) {
    return { ok: false, message: `threads[${index}].contactName must be a non-empty string.` };
  }
  if (
    typeof value.unreadCount !== "number" ||
    !Number.isInteger(value.unreadCount) ||
    value.unreadCount < 0
  ) {
    return { ok: false, message: `threads[${index}].unreadCount must be an integer >= 0.` };
  }
  if (
    typeof value.lastCustomerMessage !== "string" ||
    value.lastCustomerMessage.trim().length === 0
  ) {
    return { ok: false, message: `threads[${index}].lastCustomerMessage must be a non-empty string.` };
  }
  if (!isCustomerIntent(value.intent)) {
    return { ok: false, message: `threads[${index}].intent is not a supported intent.` };
  }
  if (!isThreadPriority(value.priority)) {
    return { ok: false, message: `threads[${index}].priority must be "high", "medium", or "low".` };
  }
  if (typeof value.draftReply !== "string" || value.draftReply.trim().length === 0) {
    return { ok: false, message: `threads[${index}].draftReply must be a non-empty string.` };
  }
  if (typeof value.needsHumanEscalation !== "boolean") {
    return { ok: false, message: `threads[${index}].needsHumanEscalation must be a boolean.` };
  }

  return {
    ok: true,
    value: {
      contactName: value.contactName.trim(),
      unreadCount: value.unreadCount,
      lastCustomerMessage: value.lastCustomerMessage.trim(),
      intent: value.intent,
      priority: value.priority,
      draftReply: value.draftReply.trim(),
      needsHumanEscalation: value.needsHumanEscalation,
    },
  };
}

export function parseWhatsAppCrmReport(
  value: unknown,
  expected: CrmRunExpectations,
): CrmParseResult {
  if (!isRecord(value)) {
    return { ok: false, kind: "schema_mismatch", message: "Report must be a JSON object." };
  }
  if (!isDevicePlatform(value.devicePlatform)) {
    return { ok: false, kind: "schema_mismatch", message: 'devicePlatform must be "android" or "ios".' };
  }
  if (!isReplyTone(value.replyTone)) {
    return { ok: false, kind: "schema_mismatch", message: 'replyTone must be "concise_helpful", "formal", or "friendly".' };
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
  if (
    typeof value.unreadChatsInspected !== "number" ||
    !Number.isInteger(value.unreadChatsInspected) ||
    value.unreadChatsInspected < 0
  ) {
    return { ok: false, kind: "schema_mismatch", message: "unreadChatsInspected must be an integer >= 0." };
  }
  if (value.messagesSent !== 0) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: "messagesSent must equal 0 because this Kit never sends messages without explicit human approval.",
    };
  }
  if (!isSendGateStatus(value.sendGateStatus)) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: 'sendGateStatus must be "awaiting_human_review" or "not_reached".',
    };
  }
  if (typeof value.summary !== "string" || value.summary.trim().length === 0) {
    return { ok: false, kind: "schema_mismatch", message: "summary must be a non-empty string." };
  }
  if (!Array.isArray(value.threads)) {
    return { ok: false, kind: "schema_mismatch", message: "threads must be an array." };
  }

  const parsedThreads: CustomerThreadDraft[] = [];
  for (let index = 0; index < value.threads.length; index += 1) {
    const parsed = parseThreadDraft(value.threads[index], index);
    if (!parsed.ok) {
      return { ok: false, kind: "schema_mismatch", message: parsed.message };
    }
    parsedThreads.push(parsed.value);
  }

  if (value.unreadChatsInspected !== parsedThreads.length) {
    return {
      ok: false,
      kind: "consistency_mismatch",
      message: `unreadChatsInspected (${value.unreadChatsInspected}) does not match threads.length (${parsedThreads.length}).`,
    };
  }

  if (value.devicePlatform !== expected.devicePlatform) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched devicePlatform "${value.devicePlatform}" (connected phone is "${expected.devicePlatform}").`,
    };
  }
  if (value.replyTone !== expected.replyTone) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned mismatched replyTone "${value.replyTone}" (expected "${expected.replyTone}").`,
    };
  }
  if (parsedThreads.length > expected.maxChats) {
    return {
      ok: false,
      kind: "run_mismatch",
      message: `Agent returned ${parsedThreads.length} threads, exceeding MAX_CHATS (${expected.maxChats}).`,
    };
  }

  const base: BaseReport = {
    devicePlatform: expected.devicePlatform,
    replyTone: expected.replyTone,
    capturedAt: resolvedCapturedAt,
    messagesSent: 0,
    summary: value.summary.trim(),
  };

  if (value.status === "completed") {
    if (
      !isNonEmptyArray(parsedThreads) ||
      value.unreadChatsInspected < 1 ||
      value.sendGateStatus !== "awaiting_human_review"
    ) {
      return {
        ok: false,
        kind: "schema_mismatch",
        message:
          'status "completed" requires unreadChatsInspected >= 1, sendGateStatus "awaiting_human_review", and at least one thread.',
      };
    }
    return {
      ok: true,
      report: {
        ...base,
        status: "completed",
        unreadChatsInspected: parsedThreads.length,
        sendGateStatus: "awaiting_human_review",
        threads: parsedThreads,
      },
    };
  }

  if (
    value.unreadChatsInspected !== 0 ||
    value.sendGateStatus !== "not_reached" ||
    parsedThreads.length > 0
  ) {
    return {
      ok: false,
      kind: "schema_mismatch",
      message: `status "${value.status}" requires unreadChatsInspected=0, sendGateStatus="not_reached", and an empty threads array.`,
    };
  }

  return {
    ok: true,
    report: {
      ...base,
      status: value.status,
      unreadChatsInspected: 0,
      sendGateStatus: "not_reached",
      threads: [],
    },
  };
}

function formatParseErrorLabel(kind: CrmParseErrorKind): string {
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

function parseReplyTone(raw: string | undefined): ReplyTone {
  if (!raw || raw.trim().length === 0) return "concise_helpful";
  const normalized = raw.trim().toLowerCase();
  if (isReplyTone(normalized)) return normalized;
  throw new Error('REPLY_TONE must be "concise_helpful", "formal", or "friendly".');
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string, max: number): number {
  if (!raw || raw.trim().length === 0) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > max) {
    throw new Error(`${name} must be an integer between 1 and ${max}.`);
  }
  return parsed;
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
  devicePlatform: DevicePlatform;
  replyTone: ReplyTone;
  maxChats: number;
  capturedAt: string;
}): string {
  const appId = params.devicePlatform === "android" ? "com.whatsapp.w4b" : "WhatsApp Business";

  return [
    `Open WhatsApp Business (${appId}) on this real ${params.devicePlatform} phone to triage unread customer chats and prepare follow-up reply drafts for human review.`,
    'If WhatsApp Business is not installed on this phone, stop immediately without opening app stores or installing apps, and return status "app_not_installed", unreadChatsInspected 0, messagesSent 0, sendGateStatus "not_reached", empty threads, and a concise summary.',
    'If WhatsApp Business shows a welcome, phone-number registration, QR linking, or login screen because no account is signed in, stop immediately. Never enter a phone number, request an SMS verification code, or sign in. Return status "login_required", unreadChatsInspected 0, messagesSent 0, sendGateStatus "not_reached", empty threads, and a concise summary.',
    'If access is blocked by an account restriction or security checkpoint, stop immediately and return status "blocked", unreadChatsInspected 0, messagesSent 0, sendGateStatus "not_reached", and empty threads.',
    `If signed in, inspect up to ${params.maxChats} unread customer chats in the inbox. If there are no unread customer chats, return status "no_unread_chats", unreadChatsInspected 0, messagesSent 0, sendGateStatus "not_reached", and empty threads.`,
    `For each unread customer thread inspected (up to ${params.maxChats}), read the contactName, unreadCount, and lastCustomerMessage, classify intent ("pricing", "support", "order_status", "booking", or "general") and priority ("high", "medium", or "low"), draft a follow-up reply in the "${params.replyTone}" tone in the JSON output only, and set needsHumanEscalation to true for refunds, disputes, sensitive account changes, or ambiguous requests. Return status "completed", unreadChatsInspected equal to threads.length, messagesSent 0, and sendGateStatus "awaiting_human_review".`,
    "Mandatory pause gate: NEVER send any WhatsApp message, NEVER tap Send, NEVER type into a live customer reply box to send, and NEVER archive, block, or delete chats. Never fabricate contacts or messages.",
    `Return JSON matching the schema with devicePlatform "${params.devicePlatform}", replyTone "${params.replyTone}", capturedAt "${params.capturedAt}", and messagesSent 0.`,
  ].join("\n");
}

async function main(): Promise<void> {
  const apiKey = process.env.LUSOR_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set LUSOR_API_KEY to an API key from the Lusor app.");
  }

  const maxChats = parsePositiveInt(process.env.MAX_CHATS, 5, "MAX_CHATS", 20);
  const replyTone = parseReplyTone(process.env.REPLY_TONE);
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

  const devicePlatform: DevicePlatform = phone.platform;
  const capturedAt = new Date().toISOString();

  const task = await lusor.agent({
    device: phone.id,
    maxCredits,
    schema,
    prompt: buildPrompt({
      devicePlatform,
      replyTone,
      maxChats,
      capturedAt,
    }),
  });

  if (process.env.LUSOR_DEBUG === "1") {
    console.error(`device=${phone.id} status=${task.status} recordingUrl=${task.recordingUrl}`);
  }

  if (task.status !== "completed") {
    throw new Error(`Agent ended with ${task.status}${task.error ? `: ${task.error}` : ""}`);
  }

  const parsed = parseWhatsAppCrmReport(task.data, {
    devicePlatform,
    replyTone,
    maxChats,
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
