/** Build Leads "new contact" URL + localStorage prefill (legacy Centralka parity). */

const LEADS_BASE = "/crm-react/";

export const PREFILL_STORAGE_KEY = "centralkaFormPrefill";

export function phoneDigits(raw) {
  return String(raw || "").replace(/\D+/g, "");
}

export function normalizeMsisdn(raw) {
  let d = phoneDigits(raw);
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 9) d = `48${d}`;
  return d.length >= 11 ? d : "";
}

export function phoneForLeadsUrl(msisdn) {
  const d = phoneDigits(msisdn);
  if (d.length === 11 && d.startsWith("48")) return d.slice(2);
  return d.slice(-9) || d;
}

export function isValidEmail(email) {
  const s = String(email || "").trim();
  if (!s) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

/** Polish postcode NN-NNN. Spoken “43, 215” → 43-215. */
export function formatCrmZip(value) {
  if (value == null) return value;
  const s = String(value).trim();
  if (!s) return "";
  const digits = s.replace(/\D+/g, "");
  if (digits.length === 5) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return s;
}

/** Spoken “małpa” → @. Never leave a dot immediately after @. */
export function formatCrmEmail(value) {
  if (value == null) return value;
  let s = String(value).trim();
  if (!s || s.toLowerCase() === "null") return "";
  s = s.replace(/\s*małpa\s*/gi, "@").replace(/[\s,]/g, "");
  s = s.replace(/@+/g, "@").replace(/@\.+/g, "@");
  return s.toLowerCase();
}

export function normalizeCrmFieldValue(field, value) {
  if (value == null) return value;
  if (field === "zipCode") return formatCrmZip(value);
  if (field === "email") return formatCrmEmail(value);
  return typeof value === "string" ? value.trim() : value;
}

/** Effective CRM field map from proposal + local UI edits (unsaved input). */
export function effectiveFieldsFromProposal(proposal, edits = {}) {
  const out = {};
  const changes = Array.isArray(proposal?.fieldChanges) ? proposal.fieldChanges : [];
  for (const ch of changes) {
    if (!ch || typeof ch !== "object") continue;
    if (String(ch.decision || "") === "rejected") continue;
    const field = String(ch.field || "").trim();
    if (!field) continue;
    const live =
      edits[field] !== undefined && edits[field] !== null
        ? edits[field]
        : ch.proposedValue ?? ch.approvedValue ?? ch.resolvedValue ?? null;
    if (live == null || String(live).trim() === "") continue;
    out[field] = normalizeCrmFieldValue(field, live);
  }
  return out;
}

/** Collect CRM values from a Centralka V2 call item (approved edits beat raw JSON). */
export function fieldsFromCallItem(item) {
  const out = {};
  if (!item || typeof item !== "object") return out;

  const assign = (field, val, { overwrite = false } = {}) => {
    const key = String(field || "").trim();
    if (!key || val == null || String(val).trim() === "") return;
    const next = normalizeCrmFieldValue(key, val);
    if (!overwrite && out[key] != null && String(out[key]).trim() !== "") return;
    out[key] = next;
  };

  const changeValue = (ch) => {
    if (!ch || typeof ch !== "object") return null;
    const v =
      ch.proposedValue ??
      ch.approvedValue ??
      ch.resolvedValue ??
      ch.value ??
      null;
    if (v == null || String(v).trim() === "") return null;
    return v;
  };

  const changes = Array.isArray(item?.crmProposal?.fieldChanges)
    ? item.crmProposal.fieldChanges
    : [];

  // 1) Accepted (operator-corrected) values first
  for (const ch of changes) {
    if (!ch || typeof ch !== "object") continue;
    if (String(ch.decision || "") !== "accepted") continue;
    assign(ch.field, changeValue(ch), { overwrite: true });
  }

  // 2) Pending / edited proposals (skip rejected)
  for (const ch of changes) {
    if (!ch || typeof ch !== "object") continue;
    if (String(ch.decision || "") === "rejected") continue;
    if (String(ch.decision || "") === "accepted") continue;
    assign(ch.field, changeValue(ch));
  }

  const facts = [
    ...(Array.isArray(item?.analysis?.result?.crmFacts) ? item.analysis.result.crmFacts : []),
    ...(Array.isArray(item?.analysis?.result?.confirmedFacts)
      ? item.analysis.result.confirmedFacts
      : []),
    ...(Array.isArray(item?.analysis?.result?.inferredFacts)
      ? item.analysis.result.inferredFacts
      : []),
  ];
  for (const f of facts) {
    if (!f || typeof f !== "object") continue;
    assign(f.field, f.value);
  }

  // Legacy / analysis form_fields — lowest priority (often stale vs operator edits)
  const ff = item.form_fields || item.formFields;
  if (ff && typeof ff === "object") {
    for (const [k, v] of Object.entries(ff)) {
      assign(k, v);
    }
  }

  // Email from transcript text if still missing
  if (!out.email) {
    const fromTx = [
      ...emailsFromText(callItemTranscriptText(item)),
      ...emailsFromSpokenText(callItemTranscriptText(item)),
    ];
    if (fromTx[0]) out.email = fromTx[0];
  }

  return out;
}

export function emailsFromText(text) {
  const s = String(text || "");
  const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const found = s.match(re) || [];
  const uniq = [];
  const seen = new Set();
  for (const e of found) {
    const key = e.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniq.push(e);
  }
  return uniq;
}

/**
 * Reconstruct emails spoken in Polish calls: „piotr kropka x małpa gmail kropka com”.
 */
export function emailsFromSpokenText(text) {
  const original = String(text || "");
  if (!original.trim()) return [];
  const together = /razem\s+pisane|pisane\s+razem|bez\s+kropk|bez\s+spacj/i.test(original);

  // "Piotr Latowski, Małpa, Poczta.fm"
  const m = original.match(
    /([A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+(?:\s+[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+)+)\s*,\s*(małpa|malpa|at)\s*,\s*([A-Za-z0-9.-]+\.[A-Za-z]{2,})/i
  );
  if (m) {
    let local = m[1].toLowerCase().trim();
    local = local.replace(/\s+/g, together ? "" : ".");
    const email = `${local}@${m[3].toLowerCase().trim()}`;
    return isValidEmail(email) ? [email] : [];
  }

  let s = original.toLowerCase();
  s = s
    .replace(/\b(małpa|malpa)\b/gi, " @ ")
    .replace(/\bat\b/gi, " @ ")
    .replace(/\b(kropka|dot)\b/gi, " . ")
    .replace(/,/g, " ")
    .replace(/\s*@\s*/g, "@")
    .replace(/\s*\.\s*/g, ".");
  if (together) {
    s = s.replace(/([a-z0-9])\s+(?=[a-z0-9]+@)/g, "$1");
  }
  return emailsFromText(s);
}

export function callItemTranscriptText(item) {
  if (!item || typeof item !== "object") return "";
  const parts = [
    item?.transcription?.text || "",
    item?.text || "",
    ...(Array.isArray(item?.transcription?.dialogue)
      ? item.transcription.dialogue.map((t) => t?.text || "")
      : []),
    ...(Array.isArray(item?.dialogue) ? item.dialogue.map((t) => t?.text || "") : []),
  ];
  // Prefer client turns first for spoken-email heuristics
  const clientTurns = [
    ...(Array.isArray(item?.transcription?.dialogue) ? item.transcription.dialogue : []),
    ...(Array.isArray(item?.dialogue) ? item.dialogue : []),
  ]
    .filter((t) => /^klient|client/i.test(String(t?.speaker || "")))
    .map((t) => t?.text || "");
  return [...clientTurns, ...parts].join("\n");
}

export function emailsFromCallItem(item) {
  const fields = fieldsFromCallItem(item);
  const list = [];
  if (fields.email && isValidEmail(formatCrmEmail(fields.email))) {
    list.push({ email: String(formatCrmEmail(fields.email)).trim(), source: "analysis" });
  }
  const text = callItemTranscriptText(item);
  for (const e of [...emailsFromText(text), ...emailsFromSpokenText(text)]) {
    if (!list.some((x) => x.email.toLowerCase() === e.toLowerCase())) {
      list.push({
        email: e,
        source: emailsFromText(text).includes(e) ? "transcription" : "spoken",
      });
    }
  }
  return list;
}

/** Merge field maps: later sources win only for empty keys; `overlay` always wins. */
export function mergeFieldMaps(base, ...overlays) {
  const out = { ...(base && typeof base === "object" ? base : {}) };
  for (const src of overlays) {
    if (!src || typeof src !== "object") continue;
    for (const [k, v] of Object.entries(src)) {
      if (v == null || String(v).trim() === "") continue;
      out[k] = typeof v === "string" ? v.trim() : v;
    }
  }
  return out;
}

/** Prefer seed recording, then newest analyzed item. */
export function pickPreferredCallItem(items, seedItem = null) {
  const list = Array.isArray(items) ? items.filter((it) => it && typeof it === "object") : [];
  const seedRid = String(seedItem?.recordingId || "").trim();
  if (seedRid) {
    const hit = list.find((it) => String(it.recordingId || "") === seedRid);
    if (hit) return hit;
  }
  if (seedItem && typeof seedItem === "object") return seedItem;
  for (let i = list.length - 1; i >= 0; i--) {
    const it = list[i];
    if (it?.crmProposal?.fieldChanges?.length || it?.analysis?.result) return it;
  }
  return list[list.length - 1] || seedItem || null;
}

export function buildPrefillPayload(phone, email, fields = {}) {
  const f = fields && typeof fields === "object" ? fields : {};
  const stage = f.leadStage || f.statusStage || "";
  return {
    email: formatCrmEmail(email || f.email || "") || "",
    phone: phoneForLeadsUrl(phone) || f.phone || "",
    name_first: f.nameFirst || f.name_first || f.firstName || "",
    name_last: f.nameLast || f.name_last || f.lastName || "",
    city: f.city || "",
    streetBuildingNumber: f.streetBuildingNumber || f.street || "",
    zipCode: formatCrmZip(f.zipCode || "") || "",
    selectedTypeOfBuilding: f.selectedTypeOfBuilding || "",
    selectedNumberOfStoreys: f.selectednumberofstoreys || f.selectedNumberOfStoreys || "",
    selectednumberofsquaremetersofthebuilding:
      f.selectednumberofsquaremetersofthebuilding || "",
    priceForElectricalInspection: f.priceForElectricalInspection || "",
    selectedHasPhotovoltaics: f.selectedHasPhotovoltaics || "",
    dateContactCustomer: f.dateContactCustomer || "",
    selectedElectricalService: f.selectedElectricalService || f.service || "",
    selectedPowerCompensationService: f.selectedPowerCompensationService || "",
    selectedCashLessPaymentService: f.selectedCashLessPaymentService || "",
    selectedTrainingService: f.selectedTrainingService || "",
    earthingSystemType: f.earthingSystemType || "",
    service: f.service || "",
    placeRecommendedTerminal: f.placeRecommendedTerminal || "",
    leadStage: stage,
    statusStage: stage,
    ts: Date.now(),
  };
}

export function savePrefillToStorage(prefill) {
  try {
    localStorage.setItem(PREFILL_STORAGE_KEY, JSON.stringify(prefill));
  } catch {
    /* ignore */
  }
}

/** Same URL shape as legacy centralkaLeadsNewContactUrl. */
export function buildLeadsNewContactUrl(phone, email, fields = {}) {
  const prefill = buildPrefillPayload(phone, email, fields);
  savePrefillToStorage(prefill);

  const q = new URLSearchParams({ page: "leads", new: "1" });
  if (prefill.phone) q.set("phone", prefill.phone);
  if (prefill.email) q.set("mail", prefill.email);
  if (prefill.name_first) q.set("fname", prefill.name_first);
  if (prefill.name_last) q.set("lname", prefill.name_last);
  if (prefill.city) q.set("city", prefill.city);
  if (prefill.streetBuildingNumber) q.set("street", prefill.streetBuildingNumber);
  if (prefill.zipCode) q.set("zip", prefill.zipCode);
  if (prefill.selectedTypeOfBuilding) q.set("building", prefill.selectedTypeOfBuilding);
  if (prefill.selectedNumberOfStoreys) q.set("storeys", prefill.selectedNumberOfStoreys);
  if (prefill.selectednumberofsquaremetersofthebuilding) {
    q.set("area", prefill.selectednumberofsquaremetersofthebuilding);
  }
  if (prefill.priceForElectricalInspection) q.set("price", prefill.priceForElectricalInspection);
  if (prefill.selectedHasPhotovoltaics) q.set("pv", prefill.selectedHasPhotovoltaics);
  if (prefill.dateContactCustomer) q.set("date", prefill.dateContactCustomer);
  if (prefill.selectedElectricalService) {
    q.set("selectedElectricalService", prefill.selectedElectricalService);
  }
  if (prefill.selectedPowerCompensationService) {
    q.set("selectedPowerCompensationService", prefill.selectedPowerCompensationService);
  }
  if (prefill.selectedCashLessPaymentService) {
    q.set("selectedCashLessPaymentService", prefill.selectedCashLessPaymentService);
  }
  if (prefill.selectedTrainingService) {
    q.set("selectedTrainingService", prefill.selectedTrainingService);
  }
  if (prefill.placeRecommendedTerminal) q.set("a", prefill.placeRecommendedTerminal);
  if (prefill.statusStage || prefill.leadStage) {
    q.set("stage", prefill.statusStage || prefill.leadStage);
  }

  return `/crm-react/?${q.toString()}`;
}

/** Open Leads new-contact flow (same tab or new tab). */
export function openLeadsNewContact(phone, email, fields = {}, { newTab = true } = {}) {
  const url = buildLeadsNewContactUrl(phone, email, fields);
  if (newTab) {
    window.open(url, "_blank", "noopener,noreferrer");
  } else {
    window.location.href = url;
  }
  return url;
}

export function clientNeedsAddToCrm(client) {
  if (!client?.msisdn) return false;
  const name = String(client.crmName || "").trim();
  if (name) return false;
  if (client.crmSid) return false;
  return true;
}
