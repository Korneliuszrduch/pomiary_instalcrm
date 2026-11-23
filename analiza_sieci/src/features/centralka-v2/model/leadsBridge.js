/** Build Centralka ↔ Leads deep-link URLs (multi-subscriber safe via sid + mail). */

export function phoneDigits(raw) {
  return String(raw || "").replace(/\D+/g, "");
}

export function phoneWithout48(raw) {
  let d = phoneDigits(raw);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("48")) return d.slice(2);
  return d.slice(-9) || d;
}

export function msisdn48(raw) {
  let d = phoneDigits(raw);
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 9) d = `48${d}`;
  return d.length >= 11 ? d : "";
}

/** Deep-link payload for embedded Centralka (no navigation). */
export function deepLinkFromContact(contact, opts = {}) {
  const phone = String(contact?.phone || opts.phone || "").trim();
  const msisdn = msisdn48(phone);
  if (!msisdn) return null;
  const sid = contact?.sid ?? opts.sid;
  return {
    msisdn,
    returnPhone: phoneWithout48(phone),
    returnSid: sid != null && String(sid).trim() !== "" ? String(sid).trim() : "",
    returnMail: String(contact?.email || opts.mail || opts.email || "").trim(),
    returnName:
      [contact?.name_first, contact?.name_last].filter(Boolean).join(" ").trim() ||
      String(opts.name || "").trim(),
  };
}

/**
 * Link Leads → Centralka for a specific subscriber card.
 * Carries return_* so Centralka can open the same merchant (sid+mail), not only the phone.
 */
export function buildCentralkaHrefForContact(contact, opts = {}) {
  const phone = String(contact?.phone || opts.phone || "").trim();
  const msisdn = msisdn48(phone);
  if (!msisdn) return null;
  const q = new URLSearchParams({
    page: "centralka",
    msisdn,
    return_phone: phoneWithout48(phone),
  });
  const sid = contact?.sid ?? opts.sid;
  if (sid != null && String(sid).trim() !== "") q.set("return_sid", String(sid).trim());
  const mail = String(contact?.email || opts.mail || opts.email || "").trim();
  if (mail) q.set("return_mail", mail);
  const name = [contact?.name_first, contact?.name_last].filter(Boolean).join(" ").trim()
    || String(opts.name || "").trim();
  if (name) q.set("return_name", name);
  return `/crm-react/?${q.toString()}`;
}

/**
 * Link Centralka → Leads. Prefer return_* params (specific merchant under shared phone).
 */
export function leadsReturnHrefFromSearch(search = "") {
  try {
    const sp = new URLSearchParams(
      typeof search === "string" ? search.replace(/^\?/, "") : String(search || "")
    );
    const params = new URLSearchParams({ page: "leads" });

    const sid = String(sp.get("return_sid") || sp.get("sid") || "").trim();
    if (sid) params.set("sid", sid);

    const mail = String(sp.get("return_mail") || sp.get("mail") || sp.get("email") || "").trim();
    if (mail) params.set("mail", mail);

    const phoneRaw =
      sp.get("return_phone") || sp.get("phone") || sp.get("msisdn") || sp.get("q") || "";
    const digits = phoneDigits(phoneRaw);
    if (digits.length >= 9) {
      params.set(
        "phone",
        digits.length === 11 && digits.startsWith("48") ? digits.slice(2) : digits.slice(-9)
      );
    }

    return `/crm-react/?${params.toString()}`;
  } catch {
    return "/crm-react/?page=leads";
  }
}

/**
 * Link Centralka → Leads for the currently selected client (any merchant on the list).
 * Uses crmSid / crmEmail / msisdn so shared phones open the right Leads card.
 */
export function leadsReturnHrefFromClient(client) {
  if (!client || typeof client !== "object") return null;
  try {
    const params = new URLSearchParams({ page: "leads" });
    const sid = client.crmSid ?? client.sid ?? client.returnSid;
    if (sid != null && String(sid).trim() !== "") params.set("sid", String(sid).trim());

    const mail = String(
      client.crmEmail || client.email || client.mail || client.returnMail || ""
    ).trim();
    if (mail) params.set("mail", mail);

    const phoneRaw = client.msisdn || client.phone || client.returnPhone || "";
    const digits = phoneDigits(phoneRaw);
    if (digits.length >= 9) {
      params.set(
        "phone",
        digits.length === 11 && digits.startsWith("48") ? digits.slice(2) : digits.slice(-9)
      );
    }

    if (!params.has("sid") && !params.has("mail") && !params.has("phone")) return null;
    return `/crm-react/?${params.toString()}`;
  } catch {
    return null;
  }
}

/** Prefer focused client; fall back to deep-link return_* from URL. */
export function leadsReturnHrefForContext(client, search = "") {
  return leadsReturnHrefFromClient(client) || leadsReturnHrefFromSearch(search);
}

export function leadsReturnLabelFromClient(client) {
  const name = String(client?.crmName || client?.returnName || "").trim();
  if (name) return `← Wróć do Leadów (${name})`;
  const mail = String(client?.crmEmail || client?.email || "").trim();
  if (mail) return `← Wróć do Leadów (${mail})`;
  const phone = phoneWithout48(client?.msisdn || client?.phone || "");
  if (phone) return `← Wróć do Leadów (${phone})`;
  return "← Wróć do Leadów";
}

export function leadsReturnHrefFromLocation() {
  try {
    return leadsReturnHrefFromSearch(window.location.search || "");
  } catch {
    return "/crm-react/?page=leads";
  }
}

export function leadsReturnLabelFromLocation() {
  try {
    const sp = new URLSearchParams(window.location.search || "");
    const name = String(sp.get("return_name") || "").trim();
    const mail = String(sp.get("return_mail") || sp.get("mail") || "").trim();
    if (name) return `← Wróć do Leadów (${name})`;
    if (mail) return `← Wróć do Leadów (${mail})`;
    const phone = String(sp.get("return_phone") || sp.get("phone") || "").trim();
    if (phone) return `← Wróć do Leadów (${phone})`;
    return "← Wróć do Leadów";
  } catch {
    return "← Wróć do Leadów";
  }
}
