/**
 * Pick MSISDNs with pending transcription for auto-TX cycles.
 * Skips excluded, legacy *rows*, and already transcribed rows.
 *
 * If a number also has old-format (legacy) JSON rows, pending Play rows are still
 * queued and flagged with needsReplaceLegacy so the API can .bak + init V2.
 *
 * @param {array} calls
 * @param {{ maxMsisdns?: number }} [opts]
 * @returns {{
 *   msisdns: string[],
 *   byMsisdn: Map<string, object[]>,
 *   pendingCount: number,
 *   totalMsisdns: number,
 *   skippedLegacyMsisdns: number,
 *   needsReplaceLegacy: Set<string>,
 * }}
 */
export function collectPendingAutoTargets(calls, opts = {}) {
  const maxMsisdns = Math.max(1, Math.min(50, Number(opts.maxMsisdns) || 12));
  const byMsisdn = new Map();
  const legacyMsisdns = new Set();
  const list = Array.isArray(calls) ? calls : [];

  for (const c of list) {
    if (!c || typeof c !== "object") continue;
    const msisdn = String(c.msisdn || "").trim();
    if (!msisdn) continue;
    if (c.legacy || c.hasLegacy) legacyMsisdns.add(msisdn);
  }

  for (const c of list) {
    if (!c || typeof c !== "object") continue;
    // Skip only this row if it is legacy / done / excluded — do not drop the whole number.
    if (c.txExcluded || c.legacy || c.hasTranscript) continue;
    const msisdn = String(c.msisdn || "").trim();
    const recordingId = String(c.recordingId || c.latestRecordingId || "").trim();
    if (!msisdn || !recordingId) continue;
    if (!byMsisdn.has(msisdn)) byMsisdn.set(msisdn, []);
    byMsisdn.get(msisdn).push(c);
  }

  const needsReplaceLegacy = new Set();
  for (const msisdn of byMsisdn.keys()) {
    if (legacyMsisdns.has(msisdn)) needsReplaceLegacy.add(msisdn);
  }

  const all = Array.from(byMsisdn.keys());
  const msisdns = all.slice(0, maxMsisdns);
  let pendingCount = 0;
  for (const rows of byMsisdn.values()) pendingCount += rows.length;

  return {
    msisdns,
    byMsisdn,
    pendingCount,
    totalMsisdns: all.length,
    /** How many MSISDNs in the list have at least one legacy row (info only). */
    skippedLegacyMsisdns: legacyMsisdns.size,
    needsReplaceLegacy,
  };
}

export function isOpenAiQuotaError(errOrMsg) {
  const msg = String(
    typeof errOrMsg === "string"
      ? errOrMsg
      : errOrMsg?.message || errOrMsg?.error || errOrMsg?.payload?.error || ""
  );
  return /429|402|quota|billing|insufficient|brak.rodk|payment.required|openai_quota/i.test(msg);
}

/** Same signal as old Centralka `has_quota_error` (+ scan bulk results / thrown payloads). */
export function responseHasOpenAiQuotaError(data, err) {
  if (data?.has_quota_error === true) return true;
  if (isOpenAiQuotaError(data?.error)) return true;
  if (isOpenAiQuotaError(err)) return true;
  const payload = err?.payload;
  if (payload?.data?.has_quota_error || isOpenAiQuotaError(payload?.error)) return true;
  if (payload?.data && responseHasOpenAiQuotaError(payload.data, null)) return true;
  const results = Array.isArray(data?.results) ? data.results : [];
  for (const r of results) {
    const errs = Array.isArray(r?.errors) ? r.errors : [];
    for (const e of errs) {
      if (isOpenAiQuotaError(e)) return true;
    }
  }
  return false;
}

export const OPENAI_QUOTA_USER_MSG =
  "OpenAI: brak środków lub przekroczony limit API. Sprawdź billing: https://platform.openai.com/account/billing";


/** Pull first useful TX error string from API throw / payload. */
export function transcribeErrorDetail(errOrMsg) {
  if (typeof errOrMsg === "string") return errOrMsg;
  const data = errOrMsg?.payload?.data || errOrMsg?.data || {};
  const tx = data?.transcription || data;
  const errs = Array.isArray(tx?.errors) ? tx.errors : [];
  const fromErrs = errs.map((x) => String(x || "").trim()).find(Boolean);
  return String(
    fromErrs ||
      data?.error ||
      tx?.reason ||
      errOrMsg?.payload?.error ||
      errOrMsg?.message ||
      errOrMsg?.error ||
      ""
  );
}

/** True when 422 means old JSON is still blocking writes (needs replaceLegacy). */
export function isLegacyReadonlyFailure(errOrMsg) {
  const data = errOrMsg?.payload?.data || errOrMsg?.data || {};
  const tx = data?.transcription || {};
  if (data?.legacy === true || tx?.legacy === true) return true;
  const detail = transcribeErrorDetail(errOrMsg);
  return /legacy_json_readonly|legacy_still_readonly|legacy_replace_failed|legacy_backup_failed/i.test(
    detail
  );
}

/** Soft auto-TX failures that must not look like hard 500s / stop the loop. */
export function isSoftTranscribeError(errOrMsg) {
  const msg = transcribeErrorDetail(errOrMsg);
  const data = errOrMsg?.payload?.data || errOrMsg?.payload || errOrMsg?.data || {};
  const tx = data?.transcription || {};
  if (data?.legacy || tx?.legacy || data?.txExcluded || data?.soft) return true;
  return /legacy_json_readonly|msisdn_excluded|lock_acquire_failed|lock_open_failed/i.test(msg);
}

export function seedRecordingsFromCalls(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((c) => ({
      recordingId: c.recordingId || c.latestRecordingId,
      recordingApiUrl: c.recordingApiUrl || c.recordingUrl || "",
      recordingUrl: c.recordingApiUrl || c.recordingUrl || "",
      encryptionKeyName: c.encryptionKeyName || c.encryptionKey || "",
      encryptionKey: c.encryptionKeyName || c.encryptionKey || "",
      timestamp: c.timestamp || c.latestTimestamp || "",
      direction: c.direction || "",
      callingNumber: c.callingNumber || "",
      calledNumber: c.calledNumber || "",
      durationSeconds: c.durationSeconds,
    }))
    .filter((r) => r.recordingId);
}

export const AUTO_TX_INTERVAL_MS = 10000;

/** Allowed auto-TX discovery windows (days back from today). */
export const AUTO_TX_DAY_OPTIONS = [7, 14, 21, 31, 45, 60, 75, 90];

export function normalizeAutoTxDays(raw) {
  const n = Number(raw);
  return AUTO_TX_DAY_OPTIONS.includes(n) ? n : 7;
}
