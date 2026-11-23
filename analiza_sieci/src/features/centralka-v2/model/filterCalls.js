/** Default date window for Play discovery (YYYY-MM-DD). */
export function defaultDateRange() {
  return dateRangeLastDays(7);
}

/**
 * Inclusive-ish calendar window: today → N days back (YYYY-MM-DD).
 * @param {number} days
 */
export function dateRangeLastDays(days) {
  const n = Math.max(1, Math.min(366, Number(days) || 7));
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - n);
  return { from: fmtDate(from), to: fmtDate(to) };
}

/** Play list cap for a calendar window (company-wide). */
export function listLimitForDays(days) {
  const n = Math.max(1, Number(days) || 7);
  if (n >= 75) return 2500;
  if (n >= 45) return 1500;
  if (n >= 21) return 800;
  return 300;
}

export function listLimitForDateRange(from, to) {
  if (!from || !to) return 300;
  const a = new Date(from);
  const b = new Date(to);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 300;
  const days = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return listLimitForDays(days);
}

/** Max window for bulk transcribe-all-for-MSISDN (today → 3 months back). */
export function threeMonthDateRange() {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 3);
  return { from: fmtDate(from), to: fmtDate(to) };
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const EMPTY_FILTERS = {
  q: "",
  from: "",
  to: "",
  direction: "",
  transcriptStatus: "",
  outcome: "",
  analysisStatus: "",
  crmStatus: "",
};

/** Digits-only phone helper. */
export function phoneDigits(raw) {
  return String(raw || "").replace(/\D+/g, "");
}

/**
 * If Szukaj looks like a phone number, return normalized MSISDN (48…).
 * Accepts 9-digit PL numbers and longer international forms.
 */
export function msisdnFromSearchQuery(q) {
  const d = phoneDigits(q);
  if (d.length < 9) return "";
  let n = d;
  if (n.startsWith("00")) n = n.slice(2);
  if (n.length === 9) n = `48${n}`;
  return n.length >= 11 ? n : "";
}

export function withDefaultDates(filters = {}) {
  const base = { ...EMPTY_FILTERS, ...filters };
  const d = defaultDateRange();
  if (!base.from) base.from = d.from;
  if (!base.to) base.to = d.to;
  return base;
}

/**
 * Client-side filter for Centralka call list (JSON + Play rows).
 */
export function filterCalls(calls, filters) {
  const list = Array.isArray(calls) ? calls : [];
  if (!filters) return list;
  const q = String(filters.q || "").trim().toLowerCase();
  const qDigits = phoneDigits(q);
  const qLast9 = qDigits.length >= 9 ? qDigits.slice(-9) : "";
  const from = filters.from ? new Date(filters.from) : null;
  const to = filters.to ? new Date(filters.to) : null;
  if (to) to.setHours(23, 59, 59, 999);
  // Phone search: keep rows even without timestamp (JSON meta may omit it).
  const phoneSearch = qLast9.length === 9;

  return list.filter((c) => {
    if (filters.direction) {
      const d = String(c.direction || "").toUpperCase();
      if (d !== String(filters.direction).toUpperCase()) return false;
    }
    if (filters.transcriptStatus) {
      const has = !!c.hasTranscript;
      const st = String(c.transcriptStatus || (has ? "completed" : "pending"));
      if (filters.transcriptStatus === "completed" && !has && st !== "completed") return false;
      if (filters.transcriptStatus === "no_transcript" && has) return false;
      if (filters.transcriptStatus === "failed" && st !== "failed") return false;
      if (filters.transcriptStatus === "processing" && !["processing", "transcribing"].includes(st)) return false;
      if (
        !["completed", "no_transcript", "failed", "processing"].includes(filters.transcriptStatus) &&
        st !== filters.transcriptStatus
      ) {
        return false;
      }
    }
    if (filters.analysisStatus) {
      const has = !!c.hasAnalysis;
      const st = String(c.analysisStatus || (has ? "completed" : "pending"));
      if (filters.analysisStatus === "completed" && !has && st !== "completed") return false;
      if (filters.analysisStatus === "pending" && (has || st === "completed")) return false;
      if (filters.analysisStatus === "failed" && !["failed", "invalid"].includes(st)) return false;
    }
    if (filters.crmStatus) {
      if (String(c.crmStatus || "none") !== filters.crmStatus) return false;
    }
    if (filters.outcome) {
      const o = String(c.outcome || "").toLowerCase();
      if (!o.includes(String(filters.outcome).toLowerCase())) return false;
    }
    if (from || to) {
      const ts = c.timestamp || c.latestTimestamp;
      if (!ts) {
        if (!phoneSearch) return false;
      } else {
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) {
          if (!phoneSearch) return false;
        } else {
          if (from && d < from) return false;
          if (to && d > to) return false;
        }
      }
    }
    if (q) {
      const msisdnDigits = phoneDigits(c.msisdn);
      const phoneHit =
        qLast9 &&
        (msisdnDigits.endsWith(qLast9) ||
          msisdnDigits.includes(qLast9) ||
          phoneDigits(c.callingNumber).includes(qLast9) ||
          phoneDigits(c.calledNumber).includes(qLast9));
      const hay = [c.msisdn, c.crmName, c.clientName, c.outcome, c.latestRecordingId, c.recordingId]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!phoneHit && !hay.includes(q)) return false;
    }
    return true;
  });
}

export function syntheticPlayItem(call) {
  if (!call) return null;
  return {
    recordingId: call.recordingId || call.latestRecordingId,
    msisdn: call.msisdn,
    direction: call.direction || "",
    timestamp: call.timestamp || call.latestTimestamp || "",
    durationSeconds: call.durationSeconds ?? null,
    callingNumber: call.callingNumber || "",
    calledNumber: call.calledNumber || "",
    sourceUrl: call.recordingApiUrl || call.recordingUrl || "",
    transcription: {
      status: call.hasTranscript ? "completed" : "pending",
      text: "",
      dialogue: [],
      speakerQuality: null,
      processedAt: null,
    },
    analysis: { status: "pending", schemaVersion: "2.0", result: null, processedAt: null },
    crmProposal: {
      status: "pending",
      fieldChanges: [],
      decisions: {},
      conflictingFacts: [],
      lastApplyResult: null,
    },
    processingHistory: [],
    fromPlay: true,
  };
}
