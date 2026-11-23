/** CRM comments (fid 116) helpers for Centralka V2 proposals. */

/**
 * Split conversation summary into operator-selectable bullet points.
 * Prefer newlines; else sentences; also split dense “a; b; c” checklist lines.
 */
export function splitSummaryIntoPoints(summary) {
  const raw = String(summary || "").trim();
  if (!raw) return [];

  const lines = raw
    .split(/\n+/)
    .map((l) => l.replace(/^[\s•\-–—*]+/, "").trim())
    .filter(Boolean);

  const points = [];
  for (const line of lines) {
    if (/[;；]/.test(line) && line.length > 80) {
      const parts = line
        .split(/[;；]/)
        .map((p) => p.replace(/^[\s•\-–—*]+/, "").trim())
        .filter((p) => p.length >= 8);
      if (parts.length >= 2) {
        points.push(...parts);
        continue;
      }
    }
    if (line.length > 140 && /[.!?]/.test(line)) {
      const sentences = line
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 8);
      if (sentences.length >= 2) {
        points.push(...sentences);
        continue;
      }
    }
    points.push(line);
  }

  const seen = new Set();
  const out = [];
  for (const p of points) {
    const key = p.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

/** Stamp matching CRM comment habit: [zapis: 9.09.2026, 07:51] (local time). */
export function formatCommentStamp(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `[zapis: ${day}.${month}.${year}, ${hh}:${mm}]`;
}

/**
 * Append one point to existing comment draft.
 * withDate: put stamp before this point (caller decides once-per-session).
 */
export function appendCommentLine(current, line, { withDate = false, now = null } = {}) {
  const add = String(line || "").trim();
  if (!add) return String(current ?? "");
  const cur = String(current ?? "").trim();
  if (cur.includes(add)) return cur;

  const block = withDate ? `${formatCommentStamp(now || new Date())}\n${add}` : add;
  if (!cur) return block;
  return `${cur}\n${block}`;
}

/** @deprecated use appendCommentLine — kept for older imports */
export function buildCommentFromSummary(oldValue, summary) {
  const points = splitSummaryIntoPoints(summary);
  let next = String(oldValue ?? "").trim();
  for (const p of points) next = appendCommentLine(next, p);
  return next;
}

/**
 * Ensure a comments row exists when summary is present.
 * Prefer keeping server-hydrated oldValue (CRM fid 116); never force null over a known value.
 */
export function ensureCommentsInProposal(proposal, summary) {
  const text = String(summary || "").trim();
  const base = proposal && typeof proposal === "object" ? { ...proposal } : { fieldChanges: [] };
  const changes = Array.isArray(base.fieldChanges) ? [...base.fieldChanges] : [];
  const idx = changes.findIndex((c) => c && c.field === "comments");

  if (idx >= 0) {
    return { ...base, fieldChanges: changes };
  }

  if (!text) {
    return { ...base, fieldChanges: changes };
  }

  // Shell only — oldValue must come from API hydrate (CRM). Do not invent "brak".
  changes.push({
    field: "comments",
    oldValue: null,
    oldValueKnown: false,
    proposedValue: "",
    status: "unknown",
    confidence: 0.5,
    evidence: [],
    decision: "pending",
    writable: false,
    requiresReview: true,
    requiresHumanDecision: false,
    source: "conversation_summary",
    appliedToCrm: false,
  });
  return { ...base, fieldChanges: changes };
}
