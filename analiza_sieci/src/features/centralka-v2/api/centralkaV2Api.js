import { getCrmSessionToken, getLeadsAuthPassword } from "../../../pages/objection-training/leadsAuthSession.js";

const API_BASE = (import.meta.env.VITE_API_BASE || "/php").replace(/\/$/, "");
const V2 = `${API_BASE}/api/v2/centralka`;
const NAMES_URL = `${API_BASE}/centralka_subscriber_names.php`;

function authHeaders(extra = {}) {
  const password = getLeadsAuthPassword();
  const headers = { Accept: "application/json", ...extra };
  if (password) headers["X-Leads-Password"] = password;
  return headers;
}

function phoneLast9(raw) {
  let d = String(raw || "").replace(/\D+/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 9) d = `48${d}`;
  return d.length >= 9 ? d.slice(-9) : "";
}

async function parseJson(res) {
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { ok: false, error: `Non-JSON HTTP ${res.status}`, raw: text?.slice?.(0, 200) };
  }
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.payload = data;
    throw err;
  }
  return data;
}

/** Enrich list rows with CRM display names (existing endpoint; engine name stays out of UI).
 * @param {array} calls
 * @param {Record<string, {sid?: number|string, email?: string, mail?: string, name?: string}>} [preferByLast9]
 */
export async function attachSubscriberNames(calls, preferByLast9 = null) {
  const list = Array.isArray(calls) ? calls : [];
  const phones = [];
  const seen = new Set();
  for (const c of list) {
    const p = c?.msisdn || "";
    const k = phoneLast9(p);
    if (k && !seen.has(k)) {
      seen.add(k);
      phones.push(p.startsWith("48") ? p : `48${k}`);
    }
  }
  if (phones.length === 0) return list;

  const prefer =
    preferByLast9 && typeof preferByLast9 === "object" ? preferByLast9 : null;

  try {
    const body = { phones };
    if (prefer && Object.keys(prefer).length > 0) body.prefer = prefer;
    const res = await fetch(NAMES_URL, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      return applyPreferNameFallback(list, prefer);
    }
    if (!res.ok || data.ok === false) return applyPreferNameFallback(list, prefer);
    const names = data.names && typeof data.names === "object" ? data.names : {};
    const enriched = list.map((c) => {
      const k = phoneLast9(c?.msisdn || "");
      const hit = k && names[k] ? names[k] : null;
      if (!hit?.name) return c;
      return {
        ...c,
        crmName: hit.name,
        crmSid: hit.sid ?? null,
        crmEmail: hit.email || "",
      };
    });
    return applyPreferNameFallback(enriched, prefer);
  } catch {
    return applyPreferNameFallback(list, prefer);
  }
}

/** Force Leads-chosen merchant name/sid when several share one phone. */
function applyPreferNameFallback(list, prefer) {
  if (!prefer || typeof prefer !== "object") return list;
  return list.map((c) => {
    const k = phoneLast9(c?.msisdn || "");
    const pref = k && prefer[k] ? prefer[k] : null;
    if (!pref) return c;
    const name = String(pref.name || "").trim();
    const sid = pref.sid != null && String(pref.sid).trim() !== "" ? pref.sid : null;
    const email = String(pref.email || pref.mail || "").trim();
    let next = c;
    if (name) next = { ...next, crmName: name };
    if (sid != null) next = { ...next, crmSid: sid };
    if (email) next = { ...next, crmEmail: email };
    return next;
  });
}

export async function listCalls(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && String(v).trim() !== "") q.set(k, String(v));
  });
  const qs = q.toString();
  const res = await fetch(`${V2}/calls.php${qs ? `?${qs}` : ""}`, { headers: authHeaders() });
  return parseJson(res);
}

export async function getCall(msisdn, recordingId = "", opts = {}) {
  const q = new URLSearchParams({ msisdn });
  if (recordingId) q.set("recordingId", recordingId);
  const sid = opts?.sid ?? opts?.crmSid;
  if (sid != null && String(sid).trim() !== "") q.set("sid", String(sid));
  const res = await fetch(`${V2}/call.php?${q}`, { headers: authHeaders() });
  return parseJson(res);
}

export async function transcribe({
  msisdn,
  recordingId,
  fromDate,
  toDate,
  force,
  analyze,
  mode,
  recording,
  recordings,
  all,
  max,
  replaceLegacy,
  model,
  asVariant,
  activate,
  allowFallback,
}) {
  const res = await fetch(`${V2}/transcribe.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      msisdn,
      recordingId,
      fromDate,
      toDate,
      force,
      analyze,
      mode,
      recording,
      recordings,
      all: all ? 1 : undefined,
      max,
      replaceLegacy: replaceLegacy ? 1 : undefined,
      model: model || undefined,
      asVariant: asVariant === undefined ? undefined : asVariant ? 1 : 0,
      activate: activate ? 1 : undefined,
      allowFallback: allowFallback === undefined ? undefined : allowFallback ? 1 : 0,
    }),
  });
  return parseJson(res);
}

export async function listTranscriptionModels() {
  const res = await fetch(`${V2}/transcription-models.php`, { headers: authHeaders() });
  return parseJson(res);
}

export async function transcriptionVariantAction(payload) {
  const res = await fetch(`${V2}/transcription-variants.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function analyze({ msisdn, recordingId, mode, sid, crmSid }) {
  const res = await fetch(`${V2}/analyze.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      msisdn,
      recordingId,
      mode,
      sid: sid ?? crmSid ?? undefined,
    }),
  });
  return parseJson(res);
}

export async function updateDialogue({ msisdn, recordingId, speakers }) {
  const res = await fetch(`${V2}/dialogue.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ msisdn, recordingId, speakers }),
  });
  return parseJson(res);
}

/** Ponowny podział JA/KLIENT na istniejącym tekście (bez Whisper). */
export async function resplitDialogue({ msisdn, recordingId }) {
  const res = await fetch(`${V2}/dialogue.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ msisdn, recordingId, resplit: true }),
  });
  return parseJson(res);
}

export async function proposalAction(payload) {
  const res = await fetch(`${V2}/proposal.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function applyToCrm({ msisdn, recordingId, fields, mode, sid, crmSid }) {
  const res = await fetch(`${V2}/crm-apply.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      msisdn,
      recordingId,
      fields,
      mode,
      sid: sid ?? crmSid ?? undefined,
    }),
  });
  return parseJson(res);
}

export async function diagnoseClientColor({ msisdn, recordingId, force = false }) {
  const res = await fetch(`${V2}/client-color.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ msisdn, recordingId, force: !!force }),
  });
  return parseJson(res);
}

/** Mailbox search — same endpoint as legacy Centralka add-contact modal. */
export async function findEmailsByPhone(phone) {
  const msisdn = String(phone || "").replace(/\D+/g, "");
  if (!msisdn) return { ok: false, emails: [], error: "Brak numeru" };
  const res = await fetch(
    `${API_BASE}/centralka_find_emails_by_phone.php?phone=${encodeURIComponent(msisdn)}`,
    { headers: authHeaders(), cache: "no-store" }
  );
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    return { ok: false, emails: [], error: `Nieprawidłowa odpowiedź (HTTP ${res.status})` };
  }
  if (!data.ok) {
    return { ok: false, emails: [], error: data.error || "Błąd wyszukiwania maili" };
  }
  return {
    ok: true,
    emails: Array.isArray(data.emails) ? data.emails : [],
    meta: data.meta || null,
  };
}

/** Extract customer email from transcript via OpenAI (legacy endpoint, V2 dialogue aware). */
export async function extractEmailFromTranscript({ msisdn, recordingId }) {
  const phone = String(msisdn || "").replace(/\D+/g, "");
  if (!phone) return { ok: false, email: "", error: "Brak numeru" };
  const res = await fetch(`${API_BASE}/centralka_extract_email_openai.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      phone,
      recordingId: recordingId || undefined,
      operation: "extract_customer_email",
    }),
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    return { ok: false, email: "", error: `Nieprawidłowa odpowiedź (HTTP ${res.status})` };
  }
  if (!data.ok) {
    return { ok: false, email: "", error: data.error || "Błąd AI przy szukaniu maila" };
  }
  const email = String(data.email || "").trim();
  return {
    ok: true,
    email,
    note: data.note || (email ? "" : "Nie znaleziono e-maila w rozmowie."),
  };
}

/** Numbers excluded from transcription (firm / internal). */
export async function listExcludedNumbers() {
  const res = await fetch(`${V2}/excluded.php`, { headers: authHeaders() });
  return parseJson(res);
}

export async function setExcludedNumber({ msisdn, exclude }) {
  const res = await fetch(`${V2}/excluded.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      action: exclude ? "add" : "remove",
      msisdn,
    }),
  });
  return parseJson(res);
}

export const CENTRALKA_V2_BASE = V2;
