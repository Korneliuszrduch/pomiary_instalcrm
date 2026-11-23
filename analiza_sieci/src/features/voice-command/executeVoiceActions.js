import { openLeadsNewContact, phoneForLeadsUrl } from "../centralka-v2/model/leadsNewContact.js";

export function mapVoiceFieldsToLeadsDraft(fields = {}, msisdn = "") {
  const f = fields && typeof fields === "object" ? fields : {};
  return {
    name_first: f.nameFirst || f.name_first || f.firstName || "",
    name_last: f.nameLast || f.name_last || f.lastName || "",
    email: f.email || "",
    phone: phoneForLeadsUrl(msisdn || f.phone || "") || f.phone || "",
    city: f.city || "",
    streetBuildingNumber: f.streetBuildingNumber || f.street || "",
    zipCode: f.zipCode || "",
    dateContactCustomer: f.dateContactCustomer || "",
    selectedElectricalService: f.selectedElectricalService || "",
    selectedPowerCompensationService: f.selectedPowerCompensationService || "",
    selectedCashLessPaymentService: f.selectedCashLessPaymentService || "",
    selectedTrainingService: f.selectedTrainingService || "",
    selectedTypeOfBuilding: f.selectedTypeOfBuilding || "",
    selectedNumberOfStoreys: f.selectedNumberOfStoreys || f.selectednumberofstoreys || "",
    selectednumberofsquaremetersofthebuilding: f.selectednumberofsquaremetersofthebuilding || "",
    priceForElectricalInspection: f.priceForElectricalInspection || "",
    selectedHasPhotovoltaics: f.selectedHasPhotovoltaics || "",
    placeRecommendedTerminal: f.placeRecommendedTerminal || "",
    leadStage: f.leadStage || "",
    statusStage: f.leadStage || "",
    companyTaxNumber: f.nip || "",
  };
}

export function leadsUrlForPage(page, msisdn = "") {
  if (page === "centralka") {
    const q = new URLSearchParams({ page: "centralka" });
    const phone = String(msisdn || "").replace(/\D+/g, "");
    if (phone) q.set("msisdn", phone.length === 9 ? `48${phone}` : phone);
    return `/crm-react/?${q.toString()}`;
  }
  const q = new URLSearchParams({ page: "leads" });
  const nine = phoneForLeadsUrl(msisdn);
  if (nine) q.set("phone", nine);
  return `/crm-react/?${q.toString()}`;
}

/**
 * Default action runner. Page can pass overrides.
 * @returns {Promise<{ok:boolean, message?:string}>}
 */
export function summarizeLeadHits(list, limit = 8) {
  const rows = Array.isArray(list) ? list : [];
  return rows
    .slice(0, limit)
    .map((c) => {
      const name = [c.name_first, c.name_last].filter(Boolean).join(" ") || "bez imienia";
      const city = String(c.field_value_18 || c.city || "").trim();
      const stage = String(c.field_value_357 || "").trim();
      const who = c.phone || c.email || `sid ${c.sid}`;
      return `${name}${city ? `, ${city}` : ""}${stage ? ` · ${stage}` : ""} (${who})`;
    })
    .join("; ");
}

export async function executeVoiceActions(actions, handlers = {}) {
  const list = Array.isArray(actions) ? actions : [];
  const notes = [];
  let last = { ok: true };
  for (const action of list) {
    if (!action || typeof action !== "object") continue;
    const type = String(action.type || "");
    if (typeof handlers[type] === "function") {
      last = (await handlers[type](action)) || { ok: true };
      if (last.message) notes.push(last.message);
      continue;
    }
    if (type === "add_contact") {
      openLeadsNewContact(action.msisdn, action.fields?.email || "", action.fields || {}, {
        newTab: handlers.newTab !== false,
      });
      last = { ok: true, message: "Otwieram nowy kontakt w Leadach." };
      notes.push(last.message);
      continue;
    }
    if (type === "open_page") {
      window.location.href = leadsUrlForPage(action.page, action.msisdn);
      last = { ok: true };
    }
  }
  return { ...last, message: notes.filter(Boolean).join("\n"), hits: last.hits || null };
}
