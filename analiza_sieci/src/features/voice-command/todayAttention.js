export const ATTENTION_WINDOW_DAYS = 10;

export function todayYmd(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftYmd(ymd, days) {
  const base = dateToYmd(ymd) || todayYmd();
  const d = new Date(`${base}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + Number(days || 0));
  return todayYmd(d);
}

export function daysDelta(ymd, today = todayYmd()) {
  const a = dateToYmd(today);
  const b = dateToYmd(ymd);
  if (!a || !b) return null;
  const da = new Date(`${a}T12:00:00`);
  const db = new Date(`${b}T12:00:00`);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}

export const ATTENTION_STAGES = ["Umówiona rozmowa telefoniczna", "Oferta w przygotowaniu"];
const ATTENTION_STAGE_SET = new Set(ATTENTION_STAGES);

export function isAttentionStage(stage) {
  const s = String(stage || "").trim();
  if (!s || /spotkanie umowione/i.test(fold(s))) return false;
  return ATTENTION_STAGE_SET.has(s);
}

export function sortTodayAttention(items, today = todayYmd()) {
  return (Array.isArray(items) ? items.slice() : []).sort((a, b) => {
    const da = dateToYmd(a?.date);
    const db = dateToYmd(b?.date);
    if (da && db && da !== db) return db.localeCompare(da);
    if (da && !db) return -1;
    if (!da && db) return 1;
    return 0;
  });
}

function pickContactDate(contact, today) {
  const candidates = [
    contact?.field_value_171,
    contact?.dateContactCustomer,
    contact?.field_value_360,
    contact?.field_value_397,
    contact?.field_value_407,
    contact?.date,
  ]
    .map(dateToYmd)
    .filter((ymd) => ymd && (daysDelta(ymd, today) ?? 1) <= 0);
  if (!candidates.length) return "";
  return candidates.slice().sort((a, b) => b.localeCompare(a))[0];
}

function formatDateReason(label, ymd, today) {
  const delta = daysDelta(ymd, today);
  if (delta === 0) return `${label} na dziś`;
  if (delta < 0) return `${label} ${Math.abs(delta)} dni temu (${ymd})`;
  return "";
}

export function dateToYmd(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const pl = s.match(/^(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{4})/);
  if (pl) return `${pl[3]}-${String(pl[2]).padStart(2, "0")}-${String(pl[1]).padStart(2, "0")}`;
  return "";
}

function fold(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ą/g, "a")
    .replace(/ć/g, "c")
    .replace(/ę/g, "e")
    .replace(/ł/g, "l")
    .replace(/ń/g, "n")
    .replace(/ó/g, "o")
    .replace(/ś/g, "s")
    .replace(/ź/g, "z")
    .replace(/ż/g, "z");
}

function mentionsToday(text, today) {
  const f = fold(text);
  if (!f) return false;
  if (f.includes("dzis") || f.includes("dzisiaj")) return true;
  if (today && f.includes(today)) return true;
  const parts = String(today || "").split("-");
  if (parts.length === 3) {
    const pl = `${Number(parts[2])}.${Number(parts[1])}.${parts[0]}`;
    const pl0 = `${parts[2]}.${parts[1]}.${parts[0]}`;
    if (f.includes(pl) || f.includes(pl0)) return true;
  }
  return false;
}

const COMPANY_MAIL_RE = /@(bezpieczneinstalacjeelektryczne\.pl|terminaleservice\.pl)$/i;

function emailsFromMailField(value) {
  const out = [];
  const push = (s) => {
    const m = String(s || "").match(/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/gi);
    if (m) m.forEach((e) => out.push(e.toLowerCase()));
  };
  if (typeof value === "string") push(value);
  else if (Array.isArray(value)) {
    value.forEach((x) => {
      if (x && typeof x === "object") push(x.email || x.address || "");
      else push(x);
    });
  }
  return out;
}

function mailTimestamp(raw) {
  const t = Date.parse(String(raw || ""));
  return Number.isFinite(t) ? t : 0;
}

/** Ostatni mail od klienta — wymaga odpowiedzi. */
export function mailReplyReasons(items, contactEmail, today = todayYmd()) {
  const client = String(contactEmail || "").trim().toLowerCase();
  const list = Array.isArray(items) ? items.slice() : [];
  if (!list.length) return [];
  list.sort((a, b) => mailTimestamp(b?.date) - mailTimestamp(a?.date));
  const last = list[0];
  if (!last) return [];
  const from = emailsFromMailField(last.from).concat(emailsFromMailField(last.from_all));
  const inbound = client
    ? from.includes(client)
    : from.length > 0 && from.every((e) => !COMPANY_MAIL_RE.test(e));
  if (!inbound) return [];
  const ymd = dateToYmd(last.date) || (mailTimestamp(last.date) ? todayYmd(new Date(mailTimestamp(last.date))) : "");
  const subject = String(last.subject || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const ageDays = mailTimestamp(last.date) ? (Date.now() - mailTimestamp(last.date)) / 86400000 : 99;
  if (ymd === today) return [`mail do odpowiedzi (dziś)${subject ? `: ${subject}` : ""}`];
  if (ageDays <= ATTENTION_WINDOW_DAYS) return [`mail do odpowiedzi${subject ? `: ${subject}` : ""}`];
  return [];
}

export function collectMailReplyAttention(contacts, mailMap, today = todayYmd()) {
  const out = [];
  const list = Array.isArray(contacts) ? contacts : [];
  const map = mailMap instanceof Map ? mailMap : new Map();
  list.forEach((c) => {
    const sid = String(c.sid || "");
    const items = map.get(sid)?.items;
    const reasons = mailReplyReasons(items, c.email, today);
    if (!reasons.length) return;
    const lastMail = Array.isArray(items)
      ? items.slice().sort((a, b) => mailTimestamp(b?.date) - mailTimestamp(a?.date))[0]
      : null;
    out.push({
      source: "mail",
      sid,
      phone: String(c.phone || "").replace(/\D/g, "").slice(-9),
      email: String(c.email || ""),
      name: [c.name_first, c.name_last].filter(Boolean).join(" "),
      city: String(c.field_value_18 || c.city || ""),
      stage: String(c.field_value_357 || ""),
      date: dateToYmd(lastMail?.date) || pickContactDate(c, today),
      reasons,
    });
  });
  return out;
}

export function contactTodayReasons(contact, today) {
  if (!contact || typeof contact !== "object") return [];
  const stage = String(contact.field_value_357 || contact.leadStage || contact.stage || "").trim();
  if (!isAttentionStage(stage)) return [];
  const rawMain = dateToYmd(contact.field_value_171 || contact.dateContactCustomer || contact.date);
  const rawDelta = daysDelta(rawMain, today);
  if (rawMain && rawDelta != null && rawDelta > 0) return [];
  const dateMain = pickContactDate(contact, today);
  const delta = daysDelta(dateMain, today);
  if (dateMain && delta != null && delta > 0) return [];
  const reasons = [stage];
  const line = formatDateReason("termin", dateMain, today);
  if (line) reasons.push(line);
  return reasons;
}

export function collectLeadsTodayAttention(contacts, today = todayYmd()) {
  const list = Array.isArray(contacts) ? contacts : [];
  const out = [];
  const seen = new Set();
  list.forEach((c) => {
    const reasons = contactTodayReasons(c, today);
    if (!reasons.length) return;
    const key = String(c.sid || c.phone || c.email || "");
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    out.push({
      source: "leads",
      sid: c.sid != null ? String(c.sid) : "",
      phone: String(c.phone || "").replace(/\D/g, "").slice(-9),
      email: String(c.email || ""),
      name: [c.name_first, c.name_last].filter(Boolean).join(" "),
      city: String(c.field_value_18 || c.city || ""),
      stage: String(c.field_value_357 || ""),
      date: pickContactDate(c, today),
      reasons: reasons.slice(0, 4),
    });
  });
  return out;
}

export function mergeTodayItems(a, b) {
  const out = [];
  const seen = new Set();
  const add = (item) => {
    if (!item || typeof item !== "object") return;
    const phone = String(item.phone || item.msisdn || "").replace(/\D/g, "").slice(-9);
    const sid = String(item.sid || "");
    const email = String(item.email || "").trim().toLowerCase();
    const key = sid || phone || email || String(item.name || "");
    if (!key) return;
    const prev = out.find(
      (x) =>
        (sid && String(x.sid || "") === sid) ||
        (phone && String(x.phone || "").slice(-9) === phone) ||
        (email && String(x.email || "").toLowerCase() === email)
    );
    if (prev) {
      prev.reasons = [...new Set([...(prev.reasons || []), ...(item.reasons || [])])].slice(0, 6);
      if (!prev.name && item.name) prev.name = item.name;
      if (!prev.sid && item.sid) prev.sid = String(item.sid);
      if (!prev.phone && phone) prev.phone = phone;
      if (!prev.email && email) prev.email = email;
      if (!prev.date && item.date) prev.date = item.date;
      else if (item.date && String(item.date) > String(prev.date || "")) prev.date = item.date;
      return;
    }
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      ...item,
      phone: phone || String(item.phone || ""),
      email: email || String(item.email || ""),
      sid: sid,
      reasons: Array.isArray(item.reasons) ? item.reasons.slice(0, 6) : [],
    });
  };
  (Array.isArray(a) ? a : []).forEach(add);
  (Array.isArray(b) ? b : []).forEach(add);
  return out;
}

export function formatTodayAttentionMessage(items, today = todayYmd()) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) {
    return `Brak kontaktów: umówiona rozmowa telefoniczna albo oferta w przygotowaniu (data od dziś wstecz).`;
  }
  const lines = [`Ważne na dziś (${list.length}):`];
  list.slice(0, 12).forEach((it, i) => {
    const who = [it.name, it.city, it.phone].filter(Boolean).join(" · ");
    lines.push(`${i + 1}. ${who || "kontakt"} — ${it.reasons?.[0] || "uwaga"}`);
  });
  if (list.length > 12) lines.push(`…i jeszcze ${list.length - 12}.`);
  return lines.join("\n");
}

export async function fetchLeadsTodayAttention({
  getContactsFn,
  localContacts = [],
  mailMap,
  phpItems = [],
  today = todayYmd(),
} = {}) {
  const extra = [];
  if (typeof getContactsFn === "function") {
    for (const stage of ATTENTION_STAGES) {
      try {
        const data = await getContactsFn("", 200, 0, false, { statusStage: stage });
        extra.push(...(Array.isArray(data?.contacts) ? data.contacts : []));
      } catch {
        /* keep local */
      }
    }
  }
  const pool = [...(Array.isArray(localContacts) ? localContacts : []), ...extra];
  const hits = collectLeadsTodayAttention(pool, today);
  const extras = (Array.isArray(phpItems) ? phpItems : []).filter((it) => isAttentionStage(it.stage));
  return sortTodayAttention(mergeTodayItems(hits, extras), today);
}

export function parseTodayAttentionCommand(text) {
  const f = fold(text).replace(/\s+/g, " ").trim();
  if (!f) return null;
  if (
    /wazne na dzis|co na dzis|uwagi na dzis|na dzis wazne|dzisiejsze (uwagi|sprawy|kontakty)|co dzisiaj (wazne|zrobic|umowion)|pokaz (wazne|dzis|na dzis)|maile? do odpowiedzi|ofert[ay] do wyslania/.test(
      f
    )
  ) {
    return {
      reply: "Zbieram ważne na dziś…",
      actions: [{ type: "show_today_attention" }],
    };
  }
  return null;
}
