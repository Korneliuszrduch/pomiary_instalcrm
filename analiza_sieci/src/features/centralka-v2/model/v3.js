/** Centralka V3 display helpers. Text lives only in canonicalSegments. */

export function analysisSummary(result) {
  if (!result || typeof result !== "object") return "";
  return String(result.summary || result.conversationSummary || "").trim();
}

export function canonicalSegments(item) {
  const tx = item?.transcription || {};
  if (Array.isArray(tx.canonicalSegments) && tx.canonicalSegments.length) {
    return tx.canonicalSegments
      .filter((s) => s && typeof s === "object")
      .map((s, i) => ({
        index: Number(s.index) || i + 1,
        text: String(s.text || ""),
      }));
  }
  const dialogue = Array.isArray(tx.dialogue) ? tx.dialogue : [];
  return dialogue.map((t, i) => ({
    index: i + 1,
    text: String(t?.text || ""),
    dialogueTurn: t,
  }));
}

export function uiRoleToSpeaker(role) {
  if (role === "seller") return "ja";
  if (role === "customer") return "klient";
  return "unknown";
}

export function speakerToRole(speaker) {
  const s = String(speaker || "").toLowerCase();
  if (s === "ja" || s === "seller") return "seller";
  if (s === "klient" || s === "customer") return "customer";
  return "unknown";
}

/**
 * Display role: manual override > analysis.segmentRoles > dialogue speaker > unknown.
 */
export function roleForSegment(item, segmentIndex) {
  const n = Number(segmentIndex);
  const overrides = item?.transcription?.manualRoleOverrides || {};
  const ov = overrides[n] ?? overrides[String(n)];
  if (ov === "seller" || ov === "customer" || ov === "unknown") return ov;

  const roles = item?.analysis?.result?.segmentRoles;
  if (Array.isArray(roles)) {
    const hit = roles.find((r) => Number(r?.segmentIndex) === n);
    if (hit?.role === "seller" || hit?.role === "customer" || hit?.role === "unknown") {
      return hit.role;
    }
  }

  const segs = canonicalSegments(item);
  const seg = segs.find((s) => s.index === n);
  if (seg?.dialogueTurn?.speaker) return speakerToRole(seg.dialogueTurn.speaker);

  const dialogue = item?.transcription?.dialogue;
  if (Array.isArray(dialogue) && dialogue[n - 1]?.speaker) {
    return speakerToRole(dialogue[n - 1].speaker);
  }
  return "unknown";
}

export function evidenceIndexes(obj, ...keys) {
  if (!obj || typeof obj !== "object") return [];
  const out = [];
  const seen = new Set();
  const push = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v < 1 || seen.has(v)) return;
    seen.add(v);
    out.push(v);
  };
  for (const key of keys) {
    const list = obj[key];
    if (Array.isArray(list)) list.forEach(push);
  }
  if (Array.isArray(obj.evidence)) {
    obj.evidence.forEach((e) => {
      if (e && e.segmentIndex != null) push(e.segmentIndex);
      else if (e && e.dialogueIndex != null) push(Number(e.dialogueIndex) + 1);
    });
  }
  return out;
}

export const CRITERIA_LABELS = {
  greeting: "Powitanie",
  purpose: "Cel rozmowy",
  needs: "Rozpoznanie potrzeb",
  fit: "Dopasowanie oferty",
  objections: "Obiekcje",
  decision: "Decyzja",
  next_step_closing: "Domknięcie / następny krok",
};

export const OUTCOME_V3_LABELS = {
  BOOKED: "Umówione",
  FOLLOW_UP: "Follow-up",
  LOST: "Utrata",
  INFO_ONLY: "Tylko informacja",
  NO_DECISION: "Brak decyzji",
  OTHER: "Inne",
};

export const AGREEMENT_LABELS = {
  appointment: "Termin",
  callback: "Oddzwonienie",
  send_offer: "Wysyłka oferty",
  send_email: "Wysyłka e-maila",
  other: "Inne ustalenie",
};

/**
 * Prefer backend-hydrated quotes; otherwise resolve indexes from canonicalSegments.
 */
export function quotesForIndexes(item, indexes, role, hydrated) {
  if (Array.isArray(hydrated) && hydrated.some((e) => String(e?.text || "").trim())) {
    return hydrated;
  }
  const idxs = Array.isArray(indexes) ? indexes.map(Number).filter((n) => n >= 1) : [];
  if (!idxs.length) return [];
  const segs = canonicalSegments(item);
  const byIndex = new Map(segs.map((s) => [s.index, s]));
  return idxs.map((n) => ({
    segmentIndex: n,
    dialogueIndex: n - 1,
    role: role || "unknown",
    text: byIndex.get(n)?.text || "",
  }));
}
