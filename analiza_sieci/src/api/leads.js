import { getJSON } from "./http.js";
import { getCrmSessionToken, getLeadsAuthPassword } from "../pages/objection-training/leadsAuthSession.js";

// Historia maili (mail_thread_by_email.php) czyta z all_emaile/mails_raw – tam zapisuje sent_files_electrical_raport.php.
// Jeśli crm-react jest na innym hoście niż backend (np. inna domena), ustaw VITE_API_BASE na pełny URL, np.:
// VITE_API_BASE=https://terminal.terminaleservice.pl/php
const API_BASE = import.meta.env.VITE_API_BASE ?? "/php";
const CENTRALKA_V2_API = `${String(API_BASE).replace(/\/$/, "")}/api/v2/centralka`;

function centralkaV2AuthHeaders(extra = {}) {
  const password = getLeadsAuthPassword();
  const session = getCrmSessionToken();
  const headers = { Accept: "application/json", ...extra };
  if (password) headers["X-Leads-Password"] = password;
  if (session) headers["X-Crm-Session"] = session;
  return headers;
}

function isCentralkaV2Document(data) {
  return String(data?.schemaVersion || "") === "2.0" && Array.isArray(data?.items);
}

/**
 * Sprawdza, czy hasło do Leadów jest skonfigurowane (LEADS_PASSWORD w .htpasswords/.env).
 * @returns {Promise<{configured: boolean}>}
 */
export async function checkLeadsAuth() {
  const res = await fetch(`${API_BASE}/api/leads_auth.php`, { method: "GET" });
  const data = await res.json().catch(() => ({}));
  return { configured: data.configured === true };
}

/**
 * Weryfikuje hasło do Leadów (backend czyta LEADS_PASSWORD z .htpasswords/.env).
 * @param {string} password
 * @param {string} [email]
 * @returns {Promise<{ok: boolean, error?: string, user?: object, tenant?: object, sessionToken?: string, authMode?: string}>}
 */
export async function verifyLeadsPassword(password, email = "") {
  const res = await fetch(`${API_BASE}/api/leads_auth.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: password || "", email: email || "" }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) {
    return {
      ok: true,
      user: data.user || null,
      tenant: data.tenant || null,
      sessionToken: data.sessionToken || "",
      authMode: data.authMode || "",
    };
  }
  return { ok: false, error: data.error || "Nieprawidłowe hasło." };
}

/**
 * Konto zalogowanego (na start użytkownik 1 = właściciel) + status integracji z .env.
 * @returns {Promise<{ok: boolean, user?: object, tenant?: object, integrations?: object, connectedCount?: number, totalCount?: number, error?: string}>}
 */
export async function instalcrmBridge(action, contact) {
  const res = await fetch(`${API_BASE}/api/instalcrm_bridge.php?action=${encodeURIComponent(action)}`, {
    method: "POST",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(contact || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || "Nie udało się połączyć z InstalCRM.");
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function getCrmMe() {
  const res = await fetch(`${API_BASE}/api/crm_me.php`, {
    method: "GET",
    headers: centralkaV2AuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się wczytać konta." };
}

/**
 * Zespół firmy (ta sama firma / tenant).
 * @returns {Promise<{ok: boolean, user?: object, tenant?: object, members?: Array, error?: string}>}
 */
export async function getCrmTeam() {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "GET",
    headers: centralkaV2AuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się wczytać zespołu." };
}

/**
 * @param {{name: string, email: string, password: string}} payload
 */
/**
 * @param {{company: string, ownerName: string, email: string, password: string}} payload
 */
export async function createCrmCompany(payload) {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "POST",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "create_company", ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się utworzyć firmy." };
}

/**
 * @param {number} tenantId
 */
export async function sendCrmCompanyInvite(tenantId) {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "POST",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "send_invite", tenantId }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się wysłać maila." };
}

/**
 * @param {number} userId
 */
export async function sendCrmMemberInvite(userId) {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "POST",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "send_invite", userId }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się wysłać maila." };
}

export async function peekCrmInvite(token) {
  const res = await fetch(`${API_BASE}/api/crm_invite.php?token=${encodeURIComponent(token || "")}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Link jest nieważny." };
}

export async function setCrmInvitePassword(token, password) {
  const res = await fetch(`${API_BASE}/api/crm_invite.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się ustawić hasła." };
}

export async function addCrmElectrician(payload) {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "POST",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się dodać elektryka." };
}

/**
 * @param {number} userId
 * @param {'active'|'disabled'} status
 */
export async function setCrmMemberStatus(userId, status) {
  const res = await fetch(`${API_BASE}/api/crm_team.php`, {
    method: "PATCH",
    headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ userId, status }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return data;
  return { ok: false, error: data.error || "Nie udało się zmienić statusu." };
}

/**
 * Pobiera kontakty z API (filtrowanie i sortowanie po stronie serwera)
 * @param {string} email - Email subskrybenta (opcjonalny)
 * @param {number} limit - Limit wyników
 * @param {number} offset - Offset dla paginacji
 * @param {boolean} onlyPrimary - Jeśli true, backend zwróci tylko kontakt z podanym emailem
 * @param {Object} [filters] - Filtry: electrical, powerComp, cashless, offerStatus, statusStage, dateFilter, sortBy, search (searchQuery)
 * @param {Object} [options] - options.debug = true dodaje ?debug=1 do zapytania (odpowiedź zawiera _debug)
 * @returns {Promise<{contacts: Array, _debug?: Object}>}
 */
export async function getContacts(email = "", limit = 50, offset = 0, onlyPrimary = false, filters = null, options = null, phone = "") {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });

  if (email) {
    params.append("email", email);
  }
  if (phone) {
    params.append("phone", phone);
  }
  if (onlyPrimary) {
    params.append("only_primary", "1");
  }
  if (options && options.debug) {
    params.append("debug", "1");
  }
  if (options && options.includeTotal) {
    params.append("include_total", "1");
  }
  if (options && options.stageStats) {
    params.append("stage_stats", "1");
  }

  if (filters && typeof filters === "object") {
    if (filters.electrical && filters.electrical !== "all") {
      params.append("electrical", filters.electrical);
    }
    if (filters.powerComp && filters.powerComp !== "all") {
      params.append("power_comp", filters.powerComp);
    }
    if (filters.cashless && filters.cashless !== "all") {
      params.append("cashless", filters.cashless);
    }
    if (filters.offerStatus) params.append("offer_status", filters.offerStatus);
    if (filters.statusStage && filters.statusStage !== "all") {
      params.append("status_stage", filters.statusStage);
    }
    if (filters.dateFilter) params.append("date_contact_to", filters.dateFilter);
    if (filters.sortBy) params.append("sort_by", filters.sortBy);
    if (filters.hasAttachments === "with") {
      params.append("has_attachments", "with");
    }
    if (filters.search != null && String(filters.search).trim() !== "") {
      params.append("search", String(filters.search).trim());
    }
  }

  return getJSON(`${API_BASE}/get_contacts.php?${params.toString()}`, {
    signal: options?.signal,
    headers: centralkaV2AuthHeaders(),
  });
}

/**
 * Statystyki etapów (fid 357) dla wszystkich subskrybentów pasujących do filtrów.
 * Nie pobiera listy kontaktów — tylko COUNT GROUP BY.
 */
export async function getContactStageStats(filters = null, options = null) {
  return getContacts("", 1, 0, false, filters, { ...(options || {}), stageStats: true }, "");
}

/**
 * Wyszukuje kontakty po email i/lub telefonie (np. przed dodaniem nowego kontaktu).
 * @param {string} [email] - Email do wyszukania
 * @param {string} [phone] - Telefon do wyszukania (normalizacja: ostatnie 9 cyfr)
 * @returns {Promise<{contacts: Array}>}
 */
export async function searchContacts(email = "", phone = "", nip = "") {
  const params = new URLSearchParams({ limit: "50", offset: "0" });
  if (email && String(email).trim()) params.append("search_email", String(email).trim());
  if (phone && String(phone).trim()) params.append("search_phone", String(phone).trim());
  if (nip && String(nip).trim()) params.append("search_nip", String(nip).trim());
  const qs = params.toString();
  if (!params.has("search_email") && !params.has("search_phone") && !params.has("search_nip")) {
    return { contacts: [] };
  }
  return getJSON(`${API_BASE}/get_contacts.php?${qs}`, {
    headers: centralkaV2AuthHeaders(),
  });
}

/**
 * Aktualizuje kontakt
 * @param {Object} contactData - Dane kontaktu do aktualizacji
 * @returns {Promise<Object>}
 */
export async function updateContact(contactData) {
  const formData = new FormData();

  // Tryb tylko status (z karty) – backend zaktualizuje tylko 115, 357, 171, bez imienia/nazwiska/telefonu
  if (contactData.onlyStatus) {
    formData.append("onlyStatus", "1");
  }
  // Tryb tylko typ uziemienia (pole 353) – np. po wyszukaniu z maili TAURON
  if (contactData.onlyEarthing) {
    formData.append("onlyEarthing", "1");
  }
  if (contactData.email) formData.append("email", contactData.email);
  // telefon też przy onlyStatus nie jest potrzebny; przy pełnej aktualizacji niżej

  // Przy onlyEarthing backend aktualizuje tylko pole 353
  if (contactData.onlyEarthing) {
    if (contactData.earthingSystemType) formData.append("earthingSystemType", contactData.earthingSystemType);
    if (contactData.earthingFid) formData.append("earthingFid", String(contactData.earthingFid));
    const response = await fetch(`${API_BASE}/update_contact.php`, {
      method: "POST",
      body: formData,
    });
    const text = await response.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`);
    }
    if (!response.ok || data?.error) {
      throw new Error(data?.error || data?.message || `HTTP ${response.status}`);
    }
    return data;
  }

  // Przy onlyStatus nie wysyłamy pozostałych pól (backend ich nie czyta w tym trybie)
  if (contactData.onlyStatus) {
    if (contactData.customerStatus) formData.append("customerStatus", contactData.customerStatus);
    if (contactData.dateContactCustomer) formData.append("dateContactCustomer", contactData.dateContactCustomer);
    if (contactData.statusStage) formData.append("leadStage", contactData.statusStage);
    if (contactData.comments !== undefined) formData.append("comments", contactData.comments ?? "");
    const response = await fetch(`${API_BASE}/update_contact.php`, {
      method: "POST",
      body: formData,
    });
    const text = await response.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`);
    }
    if (!response.ok || data?.error) {
      throw new Error(data?.error || data?.message || `HTTP ${response.status}`);
    }
    return data;
  }

  // Podstawowe pola (pełna aktualizacja)
  // Imię / nazwisko – w formularzu trzymamy je jako name_first / name_last,
  // a backend oczekuje pól nameFirst / nameLast.
  const hasNameFirst = Object.prototype.hasOwnProperty.call(contactData, "nameFirst")
    || Object.prototype.hasOwnProperty.call(contactData, "name_first");
  const hasNameLast = Object.prototype.hasOwnProperty.call(contactData, "nameLast")
    || Object.prototype.hasOwnProperty.call(contactData, "name_last");
  const nameFirst = contactData.nameFirst || contactData.name_first || "";
  const nameLast = contactData.nameLast || contactData.name_last || "";
  if (hasNameFirst) formData.append("nameFirst", nameFirst);
  if (hasNameLast) formData.append("nameLast", nameLast);
  if (contactData.phone !== undefined) formData.append("phone", contactData.phone ?? "");
  // Zawsze wysyłaj city i comments gdy są w payloadzie (np. nowy kontakt – miasto i uwagi muszą się zapisać)
  if (contactData.city !== undefined) formData.append("city", contactData.city ?? "");
  if (contactData.streetBuildingNumber !== undefined) formData.append("streetBuildingNumber", contactData.streetBuildingNumber ?? "");
  if (contactData.zipCode !== undefined) formData.append("zipCode", contactData.zipCode ?? "");
  if (contactData.companyTaxNumber !== undefined) formData.append("companyTaxNumber", contactData.companyTaxNumber ?? "");
  if (contactData.companyName !== undefined) formData.append("companyName", contactData.companyName ?? "");
  if (contactData.companyStreet !== undefined) formData.append("companyStreet", contactData.companyStreet ?? "");
  if (contactData.companyStreetNumber !== undefined || contactData.companyStreet !== undefined) {
    formData.append("companyStreetNumber", contactData.companyStreetNumber ?? "");
  }
  if (contactData.companyPremisesNumber !== undefined || contactData.companyStreet !== undefined) {
    formData.append("companyPremisesNumber", contactData.companyPremisesNumber ?? "");
  }
  if (contactData.companyZipCode !== undefined) formData.append("companyZipCode", contactData.companyZipCode ?? "");
  if (contactData.companyCity !== undefined) formData.append("companyCity", contactData.companyCity ?? "");
  if (contactData.compensationStreet !== undefined) formData.append("compensationStreet", contactData.compensationStreet ?? "");
  if (
    contactData.compensationBuildingAndPremisesNumber !== undefined ||
    contactData.compensationStreet !== undefined
  ) {
    formData.append(
      "compensationBuildingAndPremisesNumber",
      contactData.compensationBuildingAndPremisesNumber ?? ""
    );
  }
  if (contactData.compensationZipCode !== undefined) formData.append("compensationZipCode", contactData.compensationZipCode ?? "");
  if (contactData.compensationCity !== undefined) formData.append("compensationCity", contactData.compensationCity ?? "");
  if (contactData.inspectionPointStreet !== undefined) {
    formData.append("inspectionPointStreet", contactData.inspectionPointStreet ?? "");
  }
  if (
    contactData.inspectionPointBuildingAndPremisesNumber !== undefined ||
    contactData.inspectionPointStreet !== undefined
  ) {
    formData.append(
      "inspectionPointBuildingAndPremisesNumber",
      contactData.inspectionPointBuildingAndPremisesNumber ?? ""
    );
  }
  if (contactData.inspectionPointZipCode !== undefined) {
    formData.append("inspectionPointZipCode", contactData.inspectionPointZipCode ?? "");
  }
  if (contactData.inspectionPointCity !== undefined) {
    formData.append("inspectionPointCity", contactData.inspectionPointCity ?? "");
  }
  if (contactData.inspectionPointName !== undefined) {
    formData.append("inspectionPointName", contactData.inspectionPointName ?? "");
  }
  const inspectionExtraKeys = [
    "inspectionPointFirstName",
    "inspectionPointLastName",
    "inspectionPointPhone",
    "inspectionPointEmail",
    "inspectionPoint2Name",
    "inspectionPoint2Street",
    "inspectionPoint2ZipCode",
    "inspectionPoint2City",
    "inspectionPoint2FirstName",
    "inspectionPoint2LastName",
    "inspectionPoint2Phone",
    "inspectionPoint2Email",
    "inspectionPoint3Name",
    "inspectionPoint3Street",
    "inspectionPoint3ZipCode",
    "inspectionPoint3City",
    "inspectionPoint3FirstName",
    "inspectionPoint3LastName",
    "inspectionPoint3Phone",
    "inspectionPoint3Email",
    "inspectionPoint2EarthingSystemType",
    "inspectionPoint2HasPhotovoltaics",
    "inspectionPoint2TypeOfBuilding",
    "inspectionPoint2NumberOfStoreys",
    "inspectionPoint2SquareMetersOfTheBuilding",
    "inspectionPoint2PriceForElectricalInspection",
    "inspectionPoint2ElectricalInspectionDate",
    "inspectionPoint2ElectricalInspectionTime",
    "inspectionPoint2PriceForAdditionalElectricalServices",
    "inspectionPoint2AdditionalElectricalServiceTime",
    "inspectionPoint3EarthingSystemType",
    "inspectionPoint3HasPhotovoltaics",
    "inspectionPoint3TypeOfBuilding",
    "inspectionPoint3NumberOfStoreys",
    "inspectionPoint3SquareMetersOfTheBuilding",
    "inspectionPoint3PriceForElectricalInspection",
    "inspectionPoint3ElectricalInspectionDate",
    "inspectionPoint3ElectricalInspectionTime",
    "inspectionPoint3PriceForAdditionalElectricalServices",
    "inspectionPoint3AdditionalElectricalServiceTime",
  ];
  inspectionExtraKeys.forEach((key) => {
    if (contactData[key] !== undefined) {
      formData.append(key, contactData[key] ?? "");
    }
  });
  if (contactData.networkMeasurementStartDate !== undefined) {
    formData.append("networkMeasurementStartDate", contactData.networkMeasurementStartDate ?? "");
  }
  if (contactData.networkMeasurementStopDate !== undefined) {
    formData.append("networkMeasurementStopDate", contactData.networkMeasurementStopDate ?? "");
  }
  if (contactData.measurementMeterSerialNumber !== undefined) {
    formData.append("measurementMeterSerialNumber", contactData.measurementMeterSerialNumber ?? "");
  }

  // Statusy i usługi
  if (contactData.customerStatus !== undefined) formData.append("customerStatus", contactData.customerStatus ?? "");
  if (contactData.dateContactCustomer !== undefined) formData.append("dateContactCustomer", contactData.dateContactCustomer ?? "");
  if (contactData.comments !== undefined) formData.append("comments", contactData.comments ?? "");
  if (contactData.selectedElectricalService) formData.append("selectedElectricalService", contactData.selectedElectricalService);
  if (contactData.selectedCashLessPaymentService) formData.append("selectedCashLessPaymentService", contactData.selectedCashLessPaymentService);
  if (contactData.selectedPowerCompensationService) formData.append("selectedPowerCompensationService", contactData.selectedPowerCompensationService);
  if (contactData.selectedTrainingService) formData.append("selectedTrainingService", contactData.selectedTrainingService);
  if (contactData.placeRecommendedTerminal) formData.append("placeRecommendedTerminal", contactData.placeRecommendedTerminal);
  if (contactData.selectedOptionCompanyOfTerminal !== undefined) formData.append("selectedOptionCompanyOfTerminal", contactData.selectedOptionCompanyOfTerminal ?? "");
  if (contactData.statusStage) formData.append("leadStage", contactData.statusStage);
  if (contactData.selectedStatusSentOffer) formData.append("selectedStatusSentOffer", contactData.selectedStatusSentOffer);
  if (contactData.selectedStatusOpenOffer) formData.append("selectedStatusOpenOffer", contactData.selectedStatusOpenOffer);

  // Dodatkowe pola elektryczne / kompensatory
  if (contactData.earthingSystemType) formData.append("earthingSystemType", contactData.earthingSystemType);
  if (contactData.selectedHasPhotovoltaics) formData.append("selectedHasPhotovoltaics", contactData.selectedHasPhotovoltaics);
  if (contactData.selectedTypeOfBuilding) formData.append("selectedTypeOfBuilding", contactData.selectedTypeOfBuilding);
  if (contactData.selectedNumberOfStoreys) formData.append("selectedNumberOfStoreys", contactData.selectedNumberOfStoreys);
  if (contactData.selectednumberofsquaremetersofthebuilding) {
    formData.append(
      "selectednumberofsquaremetersofthebuilding",
      contactData.selectednumberofsquaremetersofthebuilding
    );
  }
  if (contactData.priceForElectricalInspection !== undefined) formData.append("priceForElectricalInspection", contactData.priceForElectricalInspection ?? "");
  if (contactData.electricalInspectionDate1 !== undefined) {
    formData.append("electricalInspectionDate1", contactData.electricalInspectionDate1 ?? "");
  }
  if (contactData.electricalInspectiontime) formData.append("electricalInspectiontime", contactData.electricalInspectiontime);
  if (contactData.priceForadditionalElectricalServices) formData.append("priceForadditionalElectricalServices", contactData.priceForadditionalElectricalServices);
  if (contactData.additionalelectricalservicetime) formData.append("additionalelectricalservicetime", contactData.additionalelectricalservicetime);
  if (contactData.reactivePowerCompensationPrice !== undefined) {
    formData.append("reactivePowerCompensationPrice", contactData.reactivePowerCompensationPrice ?? "");
  }
  if (contactData.averageMonthlyReactivePowerCost !== undefined) {
    formData.append("averageMonthlyReactivePowerCost", contactData.averageMonthlyReactivePowerCost ?? "");
  }
  if (contactData.compensationInvestmentPaybackMonths !== undefined) {
    formData.append(
      "compensationInvestmentPaybackMonths",
      contactData.compensationInvestmentPaybackMonths ?? ""
    );
  }
  if (contactData.idCompensatorLopi) formData.append("idCompensatorLopi", contactData.idCompensatorLopi);
  if (contactData.serialNumberCompensatorLopi) formData.append("serialNumberCompensatorLopi", contactData.serialNumberCompensatorLopi);

  // Pełna aktualizacja: wyślij email jeśli jeszcze nie (np. nowy kontakt tylko z telefonem)
  if (!formData.has("email") && contactData.email !== undefined) formData.append("email", contactData.email ?? "");

  const response = await fetch(`${API_BASE}/update_contact.php`, {
    method: "POST",
    body: formData,
  });

  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`);
  }
  if (!response.ok || data?.error) {
    throw new Error(data?.error || data?.message || `HTTP ${response.status}`);
  }
  return data;
}

/**
 * Rejestruje lub aktualizuje kontakt
 * @param {Object} contactData - Dane kontaktu
 * @returns {Promise<Object>}
 */
export async function registerContact(contactData) {
  const formData = new FormData();

  formData.append("name_first", contactData.name_first ?? "");
  formData.append("name_last", contactData.name_last ?? "");
  formData.append("email", contactData.email ?? "");
  formData.append("phone", contactData.phone ?? "");
  if (contactData.city) formData.append("city", contactData.city);
  if (contactData.placeOfAcquiringTheCustomer) formData.append("placeOfAcquiringTheCustomer", contactData.placeOfAcquiringTheCustomer);
  if (contactData.selectedCashLessPaymentService) formData.append("selectedCashLessPaymentService", contactData.selectedCashLessPaymentService);
  if (contactData.selectedElectricalService) formData.append("selectedElectricalService", contactData.selectedElectricalService);
  if (contactData.selectedPowerCompensationService) formData.append("selectedPowerCompensationService", contactData.selectedPowerCompensationService);
  if (contactData.selectedTrainingService) formData.append("selectedTrainingService", contactData.selectedTrainingService);
  formData.append("leadStage", contactData.leadStage || "Nowy");

  const response = await fetch(`${API_BASE}/register_mail.php`, {
    method: "POST",
    headers: centralkaV2AuthHeaders(),
    body: formData,
  });

  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${response.status}: odpowiedź nie-JSON: ${text.slice(0, 200)}`);
  }
  if (!response.ok || data?.success === false) {
    throw new Error(data?.message || data?.error || `HTTP ${response.status}`);
  }
  return data;
}

/**
 * Usuwa subskrybenta (ustawia status na 'deleted' w bazie, jak w crm.php).
 * @param {number|string} sid - ID subskrybenta
 * @returns {Promise<{success: boolean, message?: string}>}
 */
export async function deleteSubscriber(sid) {
  const res = await fetch(`${API_BASE}/delete_subscriber.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sid: Number(sid) }),
  });
  const data = await res.json().catch(() => ({ success: false, message: "Błąd odpowiedzi" }));
  if (!res.ok) return { success: false, message: data.message || `HTTP ${res.status}` };
  return data;
}

/**
 * Usuwa subskrybenta z listy mailingowej (np. mlid 308, 309, 311, 312 – jak `delete_for_list_subscriber.php` / crm.php).
 * @param {number|string} sid - ID subskrybenta
 * @param {number|string} mlid - ID listy mailingowej
 * @returns {Promise<{success: boolean, message?: string}>}
 */
export async function deleteSubscriberFromList(sid, mlid) {
  const res = await fetch(`${API_BASE}/delete_for_list_subscriber.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sid: Number(sid), mlid: Number(mlid) }),
  });
  const data = await res.json().catch(() => ({ success: false, message: "Błąd odpowiedzi" }));
  if (!res.ok) return { success: false, message: data.message || `HTTP ${res.status}` };
  return data;
}

/**
 * Pobiera listę zweryfikowanych raportów dla kontaktu
 * @param {string} email - Email kontaktu
 * @param {string} phone - Telefon kontaktu (opcjonalny)
 * @returns {Promise<{ok: boolean, reports: Array, count: number}>}
 */
export async function getVerifiedReports(email = "", phone = "") {
  const params = new URLSearchParams();
  
  if (email) {
    params.append("mail", email);
  }
  if (phone) {
    params.append("phone", phone);
  }

  return getJSON(`${API_BASE}/api/get_verified_reports.php?${params.toString()}`);
}

/**
 * Zbiorcze raporty zweryfikowane dla strony kontaktów (1 request, 1 odczyt indeksu).
 * @param {Array<{sid: string|number, mail?: string, email?: string, phone?: string}>} contacts
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ok: boolean, by_sid?: Record<string, Array>, error?: string}>}
 */
export async function getVerifiedReportsBatch(contacts, options = null) {
  const list = Array.isArray(contacts) ? contacts.slice(0, 100) : [];
  const body = {
    contacts: list.map((c) => ({
      sid: String(c?.sid ?? ""),
      mail: String(c?.mail ?? c?.email ?? "").trim(),
      phone: String(c?.phone ?? "").trim(),
    })).filter((c) => c.sid && (c.mail || c.phone)),
  };
  try {
    const res = await fetch(`${API_BASE}/api/get_verified_reports_batch.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: options?.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, by_sid: json.by_sid || {}, index_status: json.index_status };
  } catch (e) {
    if (e?.name === "AbortError") {
      return { ok: false, aborted: true };
    }
    return { ok: false, error: e?.message || "Błąd batch verified reports" };
  }
}

/**
 * Wyszukuje typ uziemienia sieci w mailach TAURON po adresie (city, street_building, zip).
 * Używane gdy "Typ uziemienia sieci" = "W trakcie weryfikacji-Typ sieci" i użytkownik klika "Pokaż historię maili".
 * @param {string} city - Miasto
 * @param {string} streetBuilding - Ulica i numer
 * @param {string} [zip] - Kod pocztowy
 * @returns {Promise<{ok: boolean, found?: boolean, earthing_system?: string, quote?: string, date?: string, case_id?: string}>}
 */
export async function getTauronEarthingByAddress(city, streetBuilding, zip = "") {
  if (!city || !streetBuilding) {
    return { ok: false, error: "Brak miasta lub ulicy" };
  }
  const params = new URLSearchParams({
    city: city.trim(),
    street_building: streetBuilding.trim(),
    zip: (zip || "").trim(),
  });
  try {
    const res = await fetch(`${API_BASE}/tauron_earthing_by_address.php?${params.toString()}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return data;
  } catch (e) {
    return { ok: false, error: e?.message || "Błąd sieci przy wyszukiwaniu TAURON" };
  }
}

/** Cache + kolejka zapytań o odległość od Jankowic 43-215. */
const distanceFromCompanyCache = new Map();
let distanceFromCompanyQueue = Promise.resolve();

export async function getGusCompanyByNip(nip) {
  const digits = String(nip || "").replace(/\D/g, "");
  if (digits.length !== 10) {
    return { ok: false, error: "Podaj poprawny NIP (10 cyfr)." };
  }
  try {
    const res = await fetch(`${API_BASE}/gus_company_by_nip.php?nip=${encodeURIComponent(digits)}`, {
      headers: { Accept: "application/json" },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      nip: String(data.nip || digits),
      name: String(data.name || ""),
      street: String(data.street || ""),
      zip: String(data.zip || ""),
      city: String(data.city || ""),
      addressRaw: String(data.addressRaw || ""),
      regon: String(data.regon || ""),
      statusVat: String(data.statusVat || ""),
    };
  } catch (e) {
    return { ok: false, error: e?.message || "Błąd sieci" };
  }
}

/**
 * Sugerowane kody pocztowe po mieście / wsi (Nominatim via PHP).
 * @param {{ city: string, street?: string }} opts
 * @returns {Promise<{ok: boolean, zip?: string, zips?: string[], items?: Array<{zip: string, label: string}>, error?: string}>}
 */
export async function suggestZipByCity({ city, street = "" } = {}) {
  const c = String(city || "").trim();
  if (!c) return { ok: false, error: "Brak miasta" };
  const s = String(street || "").trim();
  const params = new URLSearchParams({ city: c });
  if (s) params.set("street", s);
  try {
    const res = await fetch(`${API_BASE}/suggest_zip_by_city.php?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok || !data?.zip) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    const items = Array.isArray(data.items)
      ? data.items
          .map((row) => ({
            zip: String(row?.zip || "").trim(),
            label: String(row?.label || row?.zip || "").trim(),
          }))
          .filter((row) => row.zip)
      : [];
    const zips = Array.isArray(data.zips)
      ? data.zips.map((z) => String(z || "").trim()).filter(Boolean)
      : items.map((row) => row.zip);
    const uniqueZips = [...new Set(zips.length ? zips : [String(data.zip)])];
    return {
      ok: true,
      zip: String(data.zip),
      zips: uniqueZips,
      items: items.length ? items : uniqueZips.map((zip) => ({ zip, label: zip })),
      display: data.display,
    };
  } catch (e) {
    return { ok: false, error: e?.message || "Błąd sieci" };
  }
}

/**
 * Odległość w km od siedziby firmy (Jankowice 43-215).
 * @param {{ city: string, zip?: string, street?: string }} opts
 * @returns {Promise<{ok: boolean, km?: number, mode?: string, error?: string}>}
 */
export async function getDistanceFromCompany({ city, zip = "", street = "" } = {}) {
  const c = String(city || "").trim();
  if (!c) return { ok: false, error: "Brak miasta" };
  const z = String(zip || "").trim();
  const s = String(street || "").trim();
  const key = `${c}|${z}|${s}`.toLowerCase();

  if (distanceFromCompanyCache.has(key)) {
    return distanceFromCompanyCache.get(key);
  }

  const run = distanceFromCompanyQueue.then(async () => {
    // lekkie odstępy – Nominatim ma limity; cache PHP i tak pomaga
    await new Promise((r) => setTimeout(r, 150));
    const params = new URLSearchParams({ city: c });
    if (z) params.set("zip", z);
    if (s) params.set("street", s);
    const res = await fetch(`${API_BASE}/distance_from_company.php?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      km: data.km,
      km_exact: data.km_exact,
      mode: data.mode,
      from: data.from,
    };
  });

  distanceFromCompanyCache.set(key, run);
  distanceFromCompanyQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

/**
 * Tworzy wydarzenie w Google Calendar na podstawie danych z formularza.
 * @param {Object} eventData - Dane wydarzenia { name_first, name_last, email, phone, city, streetBuildingNumber, zipCode, dateContactCustomer, calendarId? }
 * @returns {Promise<{ok: boolean, event?: {id, summary, htmlLink, start, end}, error?: string, _debug?: any}>}
 */
export async function createGoogleCalendarEvent(eventData) {
  try {
    console.log("📅 [createGoogleCalendarEvent] Request:", eventData);
    
    const res = await fetch(`${API_BASE}/api/google_calendar_create_event.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(eventData),
    });

    const text = await res.text();
    let result;
    
    try {
      result = JSON.parse(text);
    } catch (e) {
      console.error("❌ [createGoogleCalendarEvent] Invalid JSON response (status " + res.status + "):", text?.slice(0, 300));
      return { ok: false, error: "Nieprawidłowa odpowiedź z serwera.", httpStatus: res.status };
    }

    if (result && typeof result === "object") {
      result.httpStatus = res.status;
    }

    console.log("📥 [createGoogleCalendarEvent] Response:", {
      ok: result?.ok,
      hasEvent: !!result?.event,
      error: result?.error,
      token_error: result?.token_error,
      httpStatus: res.status,
      fullResponse: result,
    });

    return result;
  } catch (error) {
    console.error("❌ [createGoogleCalendarEvent] Exception:", {
      error,
      message: error?.message,
      stack: error?.stack,
    });
    return { ok: false, error: error?.message || "Nieznany błąd" };
  }
}

/**
 * Tworzy folder klienta w katalogu „Przeglądy elektryczne” na Dysku Google.
 * Nazwa: miasto + ulica z numerem + telefon.
 * @param {{ city: string, streetBuildingNumber: string, phone: string, kind?: 'inspection'|'compensation' }} folderData
 * @returns {Promise<{ok: boolean, created?: boolean, folder?: {id: string, name: string, webViewLink: string}, error?: string}>}
 */
export async function createGoogleDriveInspectionFolder(folderData) {
  try {
    const res = await fetch(`${API_BASE}/api/google_drive_create_inspection_folder.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(folderData),
    });
    const text = await res.text();
    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: "Nieprawidłowa odpowiedź z serwera.", httpStatus: res.status };
    }
    if (result && typeof result === "object") {
      result.httpStatus = res.status;
    }
    return result;
  } catch (error) {
    return { ok: false, error: error?.message || "Nieznany błąd" };
  }
}

/**
 * Zapisuje załączniki raportu w folderze przeglądu na Dysku (ten sam katalog co „Utwórz katalog”).
 * @param {{ city: string, streetBuildingNumber: string, phone: string, files: File[], kind?: 'inspection'|'compensation' }} payload
 */
export async function uploadGoogleDriveInspectionFiles(payload) {
  try {
    const formData = new FormData();
    formData.append("city", payload.city || "");
    formData.append("streetBuildingNumber", payload.streetBuildingNumber || "");
    formData.append("phone", payload.phone || "");
    formData.append("kind", payload.kind === "compensation" ? "compensation" : "inspection");
    if (payload.subfolder) formData.append("subfolder", payload.subfolder);
    formData.append("firstName", payload.firstName || "");
    formData.append("lastName", payload.lastName || "");
    formData.append("email", payload.email || "");
    if (payload.reviewTitle) formData.append("reviewTitle", payload.reviewTitle);
    if (Array.isArray(payload.reviewFields) && payload.reviewFields.length > 0) {
      formData.append("reviewFields", JSON.stringify(payload.reviewFields));
    }
    Array.from(payload.files || []).forEach((item, i) => {
      const file = item && item.file instanceof File ? item.file : item;
      if (!file) return;
      const caption =
        item && typeof item.caption === "string"
          ? item.caption
          : Array.isArray(payload.captions)
            ? payload.captions[i]
            : "";
      formData.append("attachments[" + i + "]", file, file.name || ("zalacznik-" + (i + 1)));
      formData.append("captions[" + i + "]", caption || "");
    });
    const res = await fetch(`${API_BASE}/api/google_drive_upload_inspection_files.php`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    });
    const text = await res.text();
    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: "Nieprawidłowa odpowiedź z serwera.", httpStatus: res.status };
    }
    if (result && typeof result === "object") {
      result.httpStatus = res.status;
    }
    return result;
  } catch (error) {
    return { ok: false, error: error?.message || "Nieznany błąd" };
  }
}

/**
 * Wolne terminy z kalendarza KJ Solution (Google FreeBusy).
 * @param {{ from?: string, to?: string }} [range]
 * @returns {Promise<{ok: boolean, days?: Array<{date: string, slots: string[]}>, work?: object, error?: string}>}
 */
export async function getGoogleCalendarFreeSlots(range = {}) {
  try {
    const params = new URLSearchParams();
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    const qs = params.toString();
    const res = await fetch(
      `${API_BASE}/api/google_calendar_freebusy.php${qs ? `?${qs}` : ""}`,
      { method: "GET", headers: { Accept: "application/json" } },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || "Nie udało się pobrać wolnych terminów." };
    }
    return data;
  } catch (error) {
    return { ok: false, error: error?.message || "Nieznany błąd" };
  }
}

/**
 * Tworzy lub aktualizuje kontakt w Google Contacts (People API).
 * @param {Object} contactData - Dane kontaktu { name_first, name_last, email, phone, city, streetBuildingNumber, zipCode, companyName?, companyTaxNumber?, comments?, sid? }
 * @returns {Promise<{ok: boolean, action?: 'created'|'updated', error?: string}>}
 */
export async function syncGoogleContact(contactData) {
  const url = `${API_BASE}/api/google_contacts_upsert.php`;
  console.log("[syncGoogleContact] START – wysyłam do:", url);
  console.log("[syncGoogleContact] Dane kontaktu:", contactData);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(contactData),
    });

    const text = await res.text();
    console.log("[syncGoogleContact] HTTP status:", res.status, res.statusText);
    console.log("[syncGoogleContact] Odpowiedź (raw):", text?.slice(0, 500));

    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      console.error("[syncGoogleContact] Błąd parsowania JSON:", e);
      return { ok: false, error: "Nieprawidłowa odpowiedź z serwera." };
    }

    if (result.ok) {
      console.log("[syncGoogleContact] OK – akcja:", result.action, "resourceName:", result.resourceName);
    } else {
      console.error("[syncGoogleContact] BŁĄD:", result.error);
      if (result._debug) console.log("[syncGoogleContact] Debug:", result._debug);
    }

    return result;
  } catch (error) {
    console.error("[syncGoogleContact] Wyjątek:", error?.message, error);
    return { ok: false, error: error?.message || "Nieznany błąd" };
  }
}

/**
 * Buduje tekst podsumowania z JSON centralki (ta sama logika co crm.php js-link-show-summary).
 * V2: preferuje analysis.result.conversationSummary; legacy: item.summary.
 * Kolejność rozmów: od najnowszej do najstarszej.
 * @param {Object} data - Parsowany JSON z centralka_read_json_raw
 * @returns {string}
 */
function formatSalesAnalysisBlock(s) {
  if (!s || typeof s !== "object") return "";
  const lines = [];
  const salesSummary =
    typeof s.sales_summary === "string" && s.sales_summary.trim() && s.sales_summary !== "Nie określono"
      ? s.sales_summary.trim()
      : "";
  if (salesSummary) lines.push("Sprzedaż (skrót): " + salesSummary);

  const sa = s.sales_analysis && typeof s.sales_analysis === "object" ? s.sales_analysis : null;
  if (!sa) return lines.join("\n");

  const mk = (label, val) => {
    if (val == null) return;
    const t = String(val).trim();
    if (!t || t === "Nie określono") return;
    lines.push(`${label}: ${t}`);
  };
  const mkList = (label, arr) => {
    if (!Array.isArray(arr) || !arr.length) return;
    const items = arr.map((x) => String(x || "").trim()).filter(Boolean);
    if (!items.length) return;
    lines.push(`${label}:`);
    items.forEach((item) => lines.push(` - ${item}`));
  };

  mk("Wynik rozmowy", sa.outcome);
  mk("Etap osiągnięty", sa.stage_reached);
  mkList("Co poszło OK", sa.what_went_well);
  mkList("Co poprawić", sa.what_to_improve);
  mkList("Obiekcje", sa.objections);
  mkList("Sygnały zakupowe", sa.buying_signals);
  mk("Następny krok", sa.next_best_action);
  mkList("Sugerowane pytania", sa.suggested_questions);
  mk("Coaching", sa.coaching_summary);
  if (
    typeof sa.ideal_conversation === "string" &&
    sa.ideal_conversation.trim() &&
    sa.ideal_conversation !== "Nie określono"
  ) {
    lines.push("Idealna rozmowa (jak powinna wyglądać):");
    lines.push(sa.ideal_conversation.trim());
  }

  return lines.join("\n");
}

/** @param {object|null|undefined} item */
function itemTimestamp(item) {
  if (!item || typeof item !== "object") return "";
  return String(
    item.timestamp || item.analysis?.processedAt || item.createdAt || item.updatedAt || ""
  );
}

/**
 * Tekst podsumowania jednej rozmowy: V3 result.summary, V2 conversationSummary, potem legacy summary.
 * @param {object|null|undefined} item
 * @returns {string}
 */
export function getCallConversationSummaryText(item) {
  if (!item || typeof item !== "object") return "";
  const result = item.analysis?.result;
  const v3 = result?.summary || result?.conversationSummary;
  if (typeof v3 === "string" && v3.trim()) return v3.trim();

  const s = item.summary;
  if (!s) return "";
  if (typeof s === "string") return s.trim();
  if (typeof s !== "object") return "";

  const summaryParts = [];
  const ce = Array.isArray(s.client_expectations) ? s.client_expectations.join("; ") : "";
  const mp = Array.isArray(s.my_promises) ? s.my_promises.join("; ") : "";
  if (ce) summaryParts.push("Klient: " + ce);
  if (mp) summaryParts.push("Ja: " + mp);
  if (
    typeof s.sales_summary === "string" &&
    s.sales_summary.trim() &&
    s.sales_summary !== "Nie określono"
  ) {
    summaryParts.push("Sprzedaż: " + s.sales_summary.trim());
  }
  if (summaryParts.length === 0) {
    const additionalInfo = [];
    if (s.customer_identity && s.customer_identity !== "Nie określono na podstawie rozmowy") {
      additionalInfo.push("Tożsamość: " + s.customer_identity);
    }
    if (s.customer_problem && s.customer_problem !== "Nie określono") {
      additionalInfo.push("Problem: " + s.customer_problem);
    }
    if (s.building_description && s.building_description !== "Nie określono w rozmowie") {
      additionalInfo.push("Budynek: " + s.building_description);
    }
    if (s.power_supply_description && s.power_supply_description !== "Nie określono w rozmowie") {
      additionalInfo.push("Zasilanie: " + s.power_supply_description);
    }
    if (Array.isArray(s.technical_notes) && s.technical_notes.length > 0) {
      const notes = s.technical_notes
        .filter((n) => n && n !== "Brak istotnych uwag technicznych w rozmowie.")
        .join("; ");
      if (notes) additionalInfo.push("Uwagi: " + notes);
    }
    if (additionalInfo.length > 0) {
      summaryParts.push(additionalInfo.join(" | "));
    }
  }
  return summaryParts.join(" | ");
}

/**
 * Newest calls with a real summary (V3 summary, V2 conversationSummary, or legacy).
 * @param {object|null|undefined} data
 * @param {number} [limit]
 * @returns {list<{ text: string, timestamp: string, direction: string }>}
 */
export function getLatestCallSummariesFromJson(data, limit = 0) {
  if (!data || typeof data !== "object") return [];
  const rawLimit = Number(limit);
  const max = rawLimit > 0 ? Math.min(80, rawLimit) : 80;
  const items = Array.isArray(data.items) ? data.items.slice() : [];
  if (data.item && typeof data.item === "object") items.push(data.item);
  items.sort((a, b) => itemTimestamp(b).localeCompare(itemTimestamp(a)));
  const out = [];
  for (const it of items) {
    const text = getCallConversationSummaryText(it);
    if (!text) continue;
    out.push({
      text,
      timestamp: itemTimestamp(it),
      direction: String(it.direction || ""),
    });
    if (out.length >= max) break;
  }
  return out;
}

/** @returns {{ text: string, timestamp: string, direction: string }|null} */
export function getLatestCallSummaryFromJson(data) {
  return getLatestCallSummariesFromJson(data, 1)[0] || null;
}

/**
 * Propozycje pól CRM z najnowszych rozmów V2 (crmProposal.fieldChanges).
 * @param {object} data
 * @returns {Record<string, string|number|boolean>|null}
 */
export function formFieldsFromCentralkaV2(data) {
  if (!data || typeof data !== "object") return null;
  const items = Array.isArray(data.items) ? data.items.slice() : [];
  items.sort((a, b) => itemTimestamp(b).localeCompare(itemTimestamp(a)));
  const out = {};
  for (const it of items) {
    if (!it || typeof it !== "object") continue;
    const ff = it.form_fields || it.formFields;
    if (ff && typeof ff === "object") {
      for (const [k, v] of Object.entries(ff)) {
        if (out[k] != null && String(out[k]).trim() !== "") continue;
        if (v == null || String(v).trim() === "") continue;
        out[k] = v;
      }
    }
    const changes = Array.isArray(it.crmProposal?.fieldChanges) ? it.crmProposal.fieldChanges : [];
    for (const ch of changes) {
      const f = ch?.field;
      if (!f || (out[f] != null && String(out[f]).trim() !== "")) continue;
      const v = ch?.proposedValue;
      if (v == null || String(v).trim() === "") continue;
      out[f] = v;
    }
  }
  return Object.keys(out).length ? out : null;
}

export function buildSummaryFromCentralkaJson(data) {
  if (!data || typeof data !== "object") return "(Brak danych)";

  const v2 = isCentralkaV2Document(data);
  let summaryText = "";

  if (Array.isArray(data.items) && data.items.length > 0) {
    const items = data.items
      .slice()
      .filter((item) => item && getCallConversationSummaryText(item))
      .sort((a, b) => itemTimestamp(b).localeCompare(itemTimestamp(a)));

    const lines = items.map((item) => {
      const ts = itemTimestamp(item) || "—";
      const dir = item.direction || "";
      const from = item.callingNumber || "";
      const to = item.calledNumber || "";
      const rid = item.recordingId || "";
      let s = getCallConversationSummaryText(item);
      if (!s) return "";
      if (s.length > 2000) s = s.substring(0, 2000) + "...";
      const meta = [`[${ts}]`, dir ? `(${dir})` : "", from || to ? `${from} → ${to}` : "", rid ? `[${rid}]` : ""]
        .filter(Boolean)
        .join(" ");
      return `${meta}\n${s}`;
    }).filter(Boolean);

    summaryText = lines.join("\n\n————\n\n");
  } else if (data.summary) {
    summaryText = getCallConversationSummaryText({ summary: data.summary }) || "";
  } else {
    const top = data.analysis?.result?.summary || data.analysis?.result?.conversationSummary;
    if (typeof top === "string" && top.trim()) summaryText = top.trim();
  }

  if (!summaryText) {
    summaryText = v2
      ? "(Brak podsumowania V2 — uruchom analizę w Centralce lub poczekaj na zakończenie TX+analizy.)"
      : "(Brak krótkiego podsumowania rozmów)";
  }

  const color = pickClientColorFromJson(data);
  const v2Fields = formFieldsFromCentralkaV2(data);
  let simpleInfoBlock = "";

  if (color?.color) {
    simpleInfoBlock += `Kolor klienta: ${color.color}${color.label ? ` (${color.label})` : ""}`;
    if (color.second) {
      simpleInfoBlock += ` · drugi: ${color.second}${color.second_label ? ` (${color.second_label})` : ""}`;
    }
    if (color.why) simpleInfoBlock += `\nDlaczego: ${color.why}`;
    if (color.how_to_speak) simpleInfoBlock += `\nJak mówić: ${color.how_to_speak}`;
    simpleInfoBlock += "\n";
  }

  if (v2Fields) {
    simpleInfoBlock += "\nPropozycje pól CRM (z analizy V2):\n";
    for (const [k, v] of Object.entries(v2Fields)) {
      simpleInfoBlock += ` - ${k}: ${v}\n`;
    }
  }

  const sortedForLatest = Array.isArray(data.items)
    ? data.items.slice().sort((a, b) => itemTimestamp(b).localeCompare(itemTimestamp(a)))
    : [];
  const latestItem = sortedForLatest[0] || null;
  const latest = latestItem?.summary && typeof latestItem.summary === "object" ? latestItem.summary : null;
  if (!v2 && latest) {
    const mk = (label, val) => (val ? `${label}: ${val}\n` : "");
    simpleInfoBlock += mk("Tożsamość klienta", latest.customer_identity);
    simpleInfoBlock += mk("Problem klienta", latest.customer_problem);
    simpleInfoBlock += mk("Opis budynku", latest.building_description);
    simpleInfoBlock += mk("Opis zasilania", latest.power_supply_description);
    if (Array.isArray(latest.technical_notes) && latest.technical_notes.length) {
      simpleInfoBlock += "Uwagi techniczne:\n";
      simpleInfoBlock += latest.technical_notes.map((n) => ` - ${n}`).join("\n") + "\n";
    }
    const salesBlock = formatSalesAnalysisBlock(latest);
    if (salesBlock) {
      simpleInfoBlock += "\nANALIZA SPRZEDAŻOWA\n";
      simpleInfoBlock += salesBlock + "\n";
    }
  }

  if (!simpleInfoBlock.trim()) {
    simpleInfoBlock = v2
      ? "(Brak koloru / propozycji CRM — opcjonalnie otwórz Centralkę V2.)"
      : "(Brak dodatkowych informacji technicznych)";
  }

  if (v2) {
    return (
      summaryText +
      "\n\n------------------------------\nDODATKOWE (Centralka V2)\n------------------------------\n\n" +
      simpleInfoBlock
    );
  }

  const fullJsonText = JSON.stringify(data, null, 2);
  return (
    summaryText +
    "\n\n------------------------------\nDODATKOWE INFORMACJE Z ROZMOWY\n------------------------------\n\n" +
    simpleInfoBlock +
    "\n\n====================\nPEŁNY JSON Z ROZMOWĄ\n====================\n\n" +
    fullJsonText
  );
}

/**
 * Pobiera ostatni timestamp z pliku JSON centralki.
 * @param {string} jsonFilePath - Ścieżka do pliku JSON
 * @returns {Promise<string|null>} - Ostatni timestamp lub null
 */
async function getLastTimestampFromJson(jsonFilePath) {
  if (!jsonFilePath) return null;

  try {
    const fileParam = encodeURIComponent(jsonFilePath);
    const res = await fetch(`${API_BASE}/centralka_read_json_raw.php?file=${fileParam}`, {
      headers: { Accept: "application/json" },
    });
    const text = await res.text();
    if (!res.ok) return null;

    const data = JSON.parse(text);
    if (!Array.isArray(data.items) || !data.items.length) return null;

    const timestamps = data.items
      .map((item) => item && item.timestamp)
      .filter(Boolean);

    if (!timestamps.length) return null;

    timestamps.sort(); // rosnąco
    return timestamps[timestamps.length - 1]; // najnowszy
  } catch (e) {
    console.error("❌ getLastTimestampFromJson błąd:", e);
    return null;
  }
}

/** Rozmowa = transkrypcja połączenia o szacowanym czasie ≥ 0,5 min (~130 słów/min). */
const MIN_CALL_MINUTES = 0.5;
const TRANSCRIPT_WORDS_PER_MINUTE = 130;
const COMPANY_MAIL_RE = /@(bezpieczneinstalacjeelektryczne\.pl|terminaleservice\.pl)$/i;

function collectEmailsFromMailField(value) {
  const out = [];
  const push = (s) => {
    const t = String(s || "").trim();
    if (!t) return;
    const m = t.match(/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/gi);
    if (m) m.forEach((e) => out.push(e.toLowerCase()));
  };
  if (typeof value === "string") {
    push(value);
  } else if (Array.isArray(value)) {
    value.forEach((x) => {
      if (x && typeof x === "object") push(x.email || x.address || "");
      else push(x);
    });
  }
  return out;
}

function estimateTranscriptMinutes(item) {
  if (!item || typeof item !== "object") return 0;
  const explicit = Number(
    item.duration ??
      item.durationMinutes ??
      item.duration_minutes ??
      item.billsec ??
      item.duration_seconds ??
      item.durationSeconds ??
      item.transcription?.durationSeconds
  );
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit > 20 ? explicit / 60 : explicit;
  }
  const dialogue = Array.isArray(item.dialogue)
    ? item.dialogue
    : Array.isArray(item.transcription?.dialogue)
      ? item.transcription.dialogue
      : [];
  const dialogueText = dialogue
    .map((t) => (t && typeof t === "object" ? t.text : t))
    .filter(Boolean)
    .join(" ");
  const blob = String(item.text || item.transcription?.text || dialogueText || "").trim();
  if (!blob) return 0;
  const lower = blob.toLowerCase();
  if (lower.includes("amara.org")) return 0;
  const words = blob.split(/\s+/).filter(Boolean).length;
  return words / TRANSCRIPT_WORDS_PER_MINUTE;
}

/**
 * Liczba rozmów z JSON centralki: nagranie z transkrypcją ≥ 0,5 min.
 * @param {object} data
 * @returns {number}
 */
export function countCentralkaCallsFromJson(data) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const seen = new Set();
  let n = 0;
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const id = String(item.recordingId || item.timestamp || "").trim();
    if (id && seen.has(id)) continue;
    if (estimateTranscriptMinutes(item) < MIN_CALL_MINUTES) continue;
    if (id) seen.add(id);
    n += 1;
  }
  return n;
}

const CLIENT_COLOR_SET = new Set(["czerwony", "żółty", "niebieski", "zielony"]);

export const CLIENT_COLOR_LABELS = {
  czerwony: "wojownik",
  żółty: "klaun",
  niebieski: "profesor",
  zielony: "romantyk",
};

function asciiFoldClientColor(value) {
  const s = String(value || "")
    .trim()
    .toLowerCase();
  if (s === "zolty") return "żółty";
  return s;
}

/**
 * @param {object|null|undefined} raw
 * @returns {{ color: string, label: string, second: string, second_label: string, confidence: string, why: string, how_to_speak: string }|null}
 */
export function normalizeClientColor(raw) {
  if (!raw || typeof raw !== "object") return null;
  const color = asciiFoldClientColor(raw.color);
  if (!CLIENT_COLOR_SET.has(color)) return null;
  const secondRaw = asciiFoldClientColor(raw.second);
  const second = CLIENT_COLOR_SET.has(secondRaw) && secondRaw !== color ? secondRaw : "";
  return {
    color,
    label: String(raw.label || CLIENT_COLOR_LABELS[color] || "").trim(),
    second,
    second_label: String(raw.second_label || (second ? CLIENT_COLOR_LABELS[second] : "") || "").trim(),
    confidence: String(raw.confidence || "").trim(),
    why: String(raw.why || "").trim(),
    how_to_speak: String(raw.how_to_speak || "").trim(),
  };
}

/**
 * Kolor rozmówcy zapisany w JSON centralki (root albo najnowszy item).
 * @param {object} data
 */
export function pickClientColorFromJson(data) {
  if (!data || typeof data !== "object") return null;
  const root = normalizeClientColor(data.client_color);
  if (root) return root;
  const items = Array.isArray(data.items) ? data.items.slice() : [];
  items.sort((a, b) => String(b?.timestamp || "").localeCompare(String(a?.timestamp || "")));
  for (const it of items) {
    const c = normalizeClientColor(it?.client_color);
    if (c) return c;
  }
  return null;
}

export function clientColorAttemptedFromJson(data) {
  return !!(data && typeof data === "object" && data.client_color && typeof data.client_color === "object");
}

/**
 * Diagnozuje i cache'uje kolor rozmówcy — preferuje Centralkę V2, fallback legacy PHP.
 * @param {string} phone
 * @param {{ force?: boolean }} [opts]
 */
export async function ensureClientColor(phone, opts = {}) {
  let raw = (phone || "").replace(/\D/g, "");
  if (raw.length === 9) raw = "48" + raw;
  if (!raw) return { ok: false, error: "Brak numeru telefonu." };
  const force = !!opts.force;

  try {
    const rawRes = await getCentralkaRawByPhone(raw);
    if (rawRes.ok && rawRes.data) {
      const existing = pickClientColorFromJson(rawRes.data);
      if (existing?.color && !force) {
        return { ok: true, cached: true, color: existing, engine: "json-cache" };
      }
      if (isCentralkaV2Document(rawRes.data)) {
        const items = (rawRes.data.items || [])
          .slice()
          .filter((it) => it && (it.transcription?.text || it.transcription?.dialogue?.length))
          .sort((a, b) => itemTimestamp(b).localeCompare(itemTimestamp(a)));
        const rid = items[0]?.recordingId;
        if (rid) {
          const res = await fetch(`${CENTRALKA_V2_API}/client-color.php`, {
            method: "POST",
            headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ msisdn: raw, recordingId: rid, force }),
          });
          const text = await res.text();
          let data = {};
          try {
            data = text ? JSON.parse(text) : {};
          } catch {
            /* fall through to legacy */
          }
          if (res.ok && data.ok !== false) {
            const color = normalizeClientColor(data.data?.clientColor || data.clientColor || data.data?.color);
            if (color?.color || data.data?.clientColor) {
              return {
                ok: true,
                cached: !!data.data?.cached,
                color: color || normalizeClientColor(data.data?.clientColor),
                engine: "centralka-v2",
              };
            }
          }
        }
      }
    }

    const res = await fetch(
      `${API_BASE}/centralka_client_color.php?phone=${encodeURIComponent(raw)}&force=${force ? "1" : "0"}`,
      { headers: { Accept: "application/json" } }
    );
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: "Odpowiedź nie jest poprawnym JSON." };
    }
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      cached: !!data.cached,
      color: normalizeClientColor(data.color),
      engine: "legacy",
    };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się określić koloru." };
  }
}

/**
 * Maile wysłane do klienta vs odebrane od klienta.
 * @param {Array} items
 * @param {string} contactEmail
 * @returns {{ sent: number, received: number }}
 */
export function countMailDirections(items, contactEmail) {
  const client = String(contactEmail || "").trim().toLowerCase();
  let sent = 0;
  let received = 0;
  if (!Array.isArray(items) || !client) return { sent, received };
  for (const m of items) {
    if (!m || typeof m !== "object") continue;
    const from = collectEmailsFromMailField(m.from).concat(collectEmailsFromMailField(m.from_all));
    const to = collectEmailsFromMailField(m.to)
      .concat(collectEmailsFromMailField(m.to_all))
      .concat(collectEmailsFromMailField(m.cc_all));
    if (from.includes(client)) received += 1;
    else if (to.includes(client) || from.some((e) => COMPANY_MAIL_RE.test(e))) sent += 1;
  }
  return { sent, received };
}

/**
 * Surowy JSON transkrypcji centralki dla numeru.
 * @param {string} phone
 * @returns {Promise<{ok: boolean, data?: object, jsonFile?: string, error?: string}>}
 */
export async function getCentralkaRawByPhone(phone) {
  let raw = (phone || "").replace(/\D/g, "");
  if (raw.length === 9) raw = "48" + raw;
  if (!raw) {
    return { ok: false, error: "Brak numeru telefonu." };
  }
  try {
    const findRes = await getJSON(`${API_BASE}/centralka_find_json_by_phone.php?phone=${encodeURIComponent(raw)}`);
    if (!findRes?.success || !findRes?.json_file) {
      return { ok: false, error: "Brak pliku JSON z transkrypcjami dla tego numeru." };
    }
    const fileParam = encodeURIComponent(findRes.json_file);
    const res = await fetch(`${API_BASE}/centralka_read_json_raw.php?file=${fileParam}`, {
      headers: { Accept: "application/json" },
    });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 150)}` };
    }
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: "Odpowiedź nie jest poprawnym JSON." };
    }
    if (data && typeof data.success === "boolean" && !data.success) {
      return { ok: false, error: data.error || "Błąd odczytu pliku." };
    }
    return { ok: true, data, jsonFile: findRes.json_file };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać transkrypcji." };
  }
}

/**
 * Pobiera podsumowanie rozmów (centralka) dla numeru telefonu – jak js-link-show-summary w crm.php.
 * @param {string} phone - Numer telefonu kontaktu
 * @returns {Promise<{ok: boolean, summary?: string, error?: string, jsonFile?: string, lastTimestamp?: string}>}
 */
export async function getCentralkaSummary(phone) {
  try {
    const rawRes = await getCentralkaRawByPhone(phone);
    if (!rawRes.ok) return { ok: false, error: rawRes.error };
    const summary = buildSummaryFromCentralkaJson(rawRes.data);
    const lastTs = await getLastTimestampFromJson(rawRes.jsonFile);
    return { ok: true, summary, jsonFile: rawRes.jsonFile, lastTimestamp: lastTs || null, callCount: countCentralkaCallsFromJson(rawRes.data), color: pickClientColorFromJson(rawRes.data) };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać podsumowania." };
  }
}

/**
 * Wyciąga form_fields z odpowiedzi JSON centralki (ta sama logika co pickFormFieldsFromCentralkaJson w crm.js).
 * @param {Object} data - Parsowany JSON z centralka_read_json_raw
 * @returns {Object|null} - form_fields lub null
 */
function pickFormFieldsFromCentralkaJson(data) {
  if (!data || typeof data !== "object") return null;

  if (isCentralkaV2Document(data)) {
    const fromV2 = formFieldsFromCentralkaV2(data);
    if (fromV2) return fromV2;
  }

  if (data.form_fields && typeof data.form_fields === "object") return data.form_fields;
  if (data.formFields && typeof data.formFields === "object") return data.formFields;

  if (Array.isArray(data.items) && data.items.length > 0) {
    for (let i = data.items.length - 1; i >= 0; i--) {
      const it = data.items[i] || {};
      if (it.form_fields && typeof it.form_fields === "object") return it.form_fields;
      if (it.formFields && typeof it.formFields === "object") return it.formFields;
      if (it.summary?.form_fields && typeof it.summary.form_fields === "object") return it.summary.form_fields;
    }
    const first = data.items[0] || {};
    return first.form_fields || first.formFields || first.summary?.form_fields || null;
  }

  return null;
}

/**
 * Pobiera form_fields (dane do pól formularza) z JSON centralki dla numeru telefonu – jak js-load-from-centralka-json w crm.php.
 * @param {string} phone - Numer telefonu kontaktu
 * @returns {Promise<{ok: boolean, formFields?: Object, jsonFile?: string, error?: string}>}
 */
export async function getCentralkaFormFields(phone) {
  let raw = (phone || "").replace(/\D/g, "");
  if (raw.length === 9) raw = "48" + raw;
  if (!raw) {
    return { ok: false, error: "Brak numeru telefonu." };
  }

  try {
    const findRes = await getJSON(`${API_BASE}/centralka_find_json_by_phone.php?phone=${encodeURIComponent(raw)}`);
    if (!findRes?.success || !findRes?.json_file) {
      return { ok: false, error: "Brak pliku JSON z transkrypcjami dla tego numeru." };
    }

    const fileParam = encodeURIComponent(findRes.json_file);
    const res = await fetch(`${API_BASE}/centralka_read_json_raw.php?file=${fileParam}`, {
      headers: { Accept: "application/json" },
    });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 150)}` };
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: "Odpowiedź nie jest poprawnym JSON." };
    }

    if (data && typeof data.success === "boolean" && !data.success) {
      return { ok: false, error: data.error || "Błąd odczytu pliku." };
    }

    const formFields = pickFormFieldsFromCentralkaJson(data);
    if (!formFields) {
      return {
        ok: false,
        error: isCentralkaV2Document(data)
          ? "Brak propozycji pól CRM w analizie V2 (crmProposal.fieldChanges). Uruchom analizę w Centralce."
          : "Brak form_fields w pliku JSON.",
      };
    }

    return { ok: true, formFields, jsonFile: findRes.json_file, schemaVersion: data.schemaVersion || null };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać danych z transkrypcji." };
  }
}

/**
 * Uruchamia transkrypcję (+ analizę) przez Centralkę V2 dla numeru.
 * @param {string} phone
 * @param {string|null} fromDate
 * @param {string|null} toDate
 * @param {{ replaceLegacy?: boolean, analyze?: boolean, max?: number }} [opts]
 */
export async function transcribeCentralkaForPhone(phone, fromDate = null, toDate = null, opts = {}) {
  let raw = (phone || "").replace(/\D/g, "");
  if (raw.length === 9) raw = "48" + raw;
  if (!raw) {
    return { ok: false, error: "Brak numeru telefonu." };
  }

  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const payload = {
    msisdn: raw,
    all: 1,
    analyze: opts.analyze !== false,
    max: opts.max != null ? opts.max : 25,
    fromDate: fromDate || fmt(monthAgo),
    toDate: toDate || fmt(now),
  };
  if (opts.replaceLegacy) payload.replaceLegacy = 1;

  try {
    const res = await fetch(`${CENTRALKA_V2_API}/transcribe.php`, {
      method: "POST",
      headers: centralkaV2AuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      return { ok: false, error: `Nieprawidłowa odpowiedź V2 (HTTP ${res.status}).` };
    }

    if (!res.ok || data.ok === false) {
      const err = data.error || data.data?.error || `HTTP ${res.status}`;
      if (String(err).includes("legacy_json_readonly")) {
        return {
          ok: false,
          error:
            "Ten numer ma stary JSON centralki (read-only). Otwórz Centralkę V2 i zrób nową TX z potwierdzeniem zamiany, albo użyj replaceLegacy.",
          legacy: true,
          result: data.data || data,
        };
      }
      if (String(err).includes("msisdn_excluded")) {
        return { ok: false, error: "Numer jest wykluczony z transkrypcji.", result: data.data || data };
      }
      return { ok: false, error: String(err), result: data.data || data };
    }

    return { ok: true, result: data.data || data, engine: "centralka-v2" };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się uruchomić transkrypcji V2." };
  }
}

/**
 * Polluje podsumowanie po TX/analizie V2 (conversationSummary pojawia się asynchronicznie).
 */
export async function pollCentralkaSummary(phone, { attempts = 10, delayMs = 4000 } = {}) {
  let last = { ok: false, error: "timeout" };
  for (let i = 0; i < attempts; i++) {
    await new Promise((r) => setTimeout(r, delayMs));
    last = await getCentralkaSummary(phone);
    if (!last.ok) continue;
    const t = String(last.summary || "");
    if (
      t &&
      !t.includes("(Brak krótkiego podsumowania") &&
      !t.includes("(Brak podsumowania V2")
    ) {
      return last;
    }
  }
  return last;
}

/**
 * Synchronizuje IMAP -> JSON (eksportuje maile do JSON).
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function syncImapToJson(options = {}) {
  const {
    // MAILBOX = auto INBOX + Sent/Wysłane (+ Gmail) – tylko odczyt ze skrzynki
    folder = "MAILBOX",
    repairEmpty = 0,
    max = 300,
    repairEmail = "",
    /** Szukaj w IMAP FROM/TO tego adresu (wysłane + odebrane ze skrzynki) */
    matchEmail = "",
    /** IMAP SEARCH FROM (np. tauron-dystrybucja.pl – pracownicy, nie tylko info@) */
    matchFrom = "",
    /** IMAP SEARCH SUBJECT (np. „dla Miasto, Ulica 1”) */
    matchSubject = "",
  } = options;

  try {
    // Sync ze skrzynki IMAP (odebrane + wysłane). Bez zapisu „ręcznego” z CRM.
    let syncUrl = `${API_BASE}/imap_export_one_json_per_mail.php?folder=${encodeURIComponent(folder)}` +
      `&exclude=${encodeURIComponent("Spam,Trash,Junk,Drafts")}` +
      `&max=${max}&max_chars=20000&reset=0&repair_empty=${repairEmpty}`;
    if (repairEmail && String(repairEmail).trim()) {
      syncUrl += `&repair_email=${encodeURIComponent(String(repairEmail).trim())}`;
    }
    if (matchEmail && String(matchEmail).trim()) {
      syncUrl += `&match_email=${encodeURIComponent(String(matchEmail).trim())}`;
    }
    if (matchFrom && String(matchFrom).trim()) {
      syncUrl += `&match_from=${encodeURIComponent(String(matchFrom).trim())}`;
    }
    if (matchSubject && String(matchSubject).trim()) {
      syncUrl += `&match_subject=${encodeURIComponent(String(matchSubject).trim())}`;
    }

    const res = await fetch(syncUrl, { method: "GET" });
    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    return { ok: true, result: json };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się zsynchronizować IMAP." };
  }
}

/**
 * Pobiera historię maili dla adresu email.
 * @param {string} email - Adres email kontaktu
 * @param {number} limit - Limit wyników (domyślnie 60)
 * @returns {Promise<{ok: boolean, items?: Array, error?: string}>}
 */
export async function getMailThread(email, limit = 60) {
  if (!email || !email.trim()) {
    return { ok: false, error: "Brak adresu email." };
  }

  try {
    // cache: 'no-store' – zawsze pobierz świeże dane (np. maile wysłane z crm.php), bez cache przeglądarki
    const url = `${API_BASE}/mail_thread_by_email.php?email=${encodeURIComponent(email)}&limit=${limit}&_t=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    const items = Array.isArray(json.items) ? json.items : [];
    return { ok: true, items };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać historii maili." };
  }
}

/**
 * Analiza załączników maila (faktury) – jak w crm.php, endpoint analyze_invoice_mail_with_validation.php.
 * @param {Object} params
 * @param {string} params.folder - Folder IMAP
 * @param {string} params.uid - UID wiadomości
 * @param {string} [params.sid] - SID kontaktu
 * @param {string} [params.companyName] - Nazwa firmy (z CRM)
 * @param {string} [params.companyAddress] - Adres firmy (z faktury, zwykle pusty)
 * @param {string} [params.crmAddress] - Adres z CRM (zip + miasto + ulica)
 * @param {boolean|string} [params.raw=true] - Pełne dane (1) czy skrócone (0)
 * @returns {Promise<{invoices: Array, sources: Array}>}
 */
export async function analyzeInvoiceMailAttachments(params) {
  const { folder, uid, sid, companyName, companyAddress, crmAddress, raw } = params || {};
  const q = new URLSearchParams();
  q.set("folder", String(folder || ""));
  q.set("uid", String(uid || ""));
  if (sid) q.set("sid", sid);
  q.set("company_name", String(companyName || ""));
  q.set("company_address", String(companyAddress || ""));
  q.set("crm_address", String(crmAddress || ""));
  q.set("raw", raw === false || raw === "0" ? "0" : "1");
  q.set("strict", "1");
  q.set("debug", "0");
  const res = await fetch(`${API_BASE}/analyze_invoice_mail_with_validation.php?${q.toString()}`);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error("Nie można sparsować odpowiedzi JSON");
  }
  const hasOkFlag = json && (json.ok === true || json.success === true);
  const hasRawStructure = json && Array.isArray(json.invoices) && Array.isArray(json.sources);
  if (!res.ok || (!hasOkFlag && !hasRawStructure)) {
    throw new Error(json?.error || json?.message || `HTTP ${res.status}`);
  }
  return json.data || json;
}

/**
 * Pobiera listę szablonów maili.
 * @returns {Promise<{ok: boolean, templates?: Array, error?: string}>}
 */
export async function getTemplatesList() {
  try {
    const url = `${API_BASE}/templates_list.php`;
    console.log("Pobieram szablony z:", url);
    
    const res = await fetch(url, { 
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });
    
    const text = await res.text();
    console.log("Odpowiedź z templates_list.php (status:", res.status, "Content-Type:", res.headers.get("content-type"), "):", text.slice(0, 500));
    
    // Sprawdź czy to HTML (błąd 404 lub strona błędu)
    if (text.trim().startsWith("<!") || text.trim().startsWith("<?php") || text.includes("<!DOCTYPE")) {
      console.error("Otrzymano HTML zamiast JSON. Możliwy błąd 404 lub strona błędu PHP.");
      console.error("Pełna odpowiedź:", text);
      return { ok: false, error: `Serwer zwrócił HTML zamiast JSON (HTTP ${res.status}). Sprawdź czy endpoint /php/templates_list.php istnieje na serwerze.` };
    }
    
    let json;
    try {
      json = JSON.parse(text);
    } catch (parseErr) {
      console.error("Błąd parsowania JSON z templates_list.php:", parseErr);
      console.error("Pełna odpowiedź:", text);
      return { ok: false, error: "Odpowiedź nie jest poprawnym JSON. Sprawdź konsolę przeglądarki." };
    }

    if (!res.ok || !json?.ok) {
      console.error("Błąd templates_list.php:", { status: res.status, json });
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    const templates = Array.isArray(json.templates) ? json.templates : [];
    console.log("getTemplatesList zwrócił:", templates.length, "szablonów", templates);
    return { ok: true, templates };
  } catch (e) {
    console.error("Błąd getTemplatesList:", e);
    return { ok: false, error: e?.message || "Nie udało się pobrać listy szablonów." };
  }
}

/**
 * Pobiera szablon maila po ID.
 * @param {string} id - ID szablonu
 * @returns {Promise<{ok: boolean, template?: Object, error?: string}>}
 */
export async function getTemplateById(id) {
  if (!id || !id.trim()) {
    return { ok: false, error: "Brak ID szablonu." };
  }

  try {
    const res = await fetch(`${API_BASE}/templates_get.php?id=${encodeURIComponent(id)}`, { method: "GET" });
    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    return { ok: true, template: json.template };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać szablonu." };
  }
}

/**
 * Renderuje szablon z danymi (zamienia {{key}} na wartości).
 * @param {string} template - Tekst szablonu
 * @param {Object} data - Dane do podstawienia
 * @returns {string}
 */
export function renderTemplateString(template, data) {
  if (!template) return "";
  return String(template).replace(/{{\s*([a-zA-Z0-9_\-]+)\s*}}/g, (_, key) => {
    const val = data && Object.prototype.hasOwnProperty.call(data, key) ? data[key] : "";
    return (val === null || val === undefined) ? "" : String(val);
  });
}

/**
 * Zapisuje szablon maila.
 * @param {Object} template - Obiekt szablonu { id, name, to, subject, body_text, body_html?, cc?, bcc? }
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveTemplate(template) {
  try {
    const res = await fetch(`${API_BASE}/templates_save.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ template }),
    });

    const json = await res.json().catch(() => ({}));
    const okFlag = json && (json.ok === true || json.success === true);

    if (!res.ok || !okFlag) {
      console.error("templates_save.php error", json);
      return { ok: false, error: json?.error || "Nieznany błąd zapisu szablonu" };
    }

    return { ok: true };
  } catch (e) {
    console.error("Błąd saveTemplate:", e);
    return { ok: false, error: e?.message || "Nie udało się zapisać szablonu." };
  }
}

/** Rozdziela listę adresów e-mail (przecinek/średnik). */
export function parseCsvEmails(csv) {
  return String(csv || "")
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Wysyła mail (nowy/odpowiedź/przekazanie).
 * @param {Object} mailData - Dane maila { mode, to, subject, body, body_html?, cc?, bcc?, original?, customer_email?, files? }
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
/**
 * Redaguje mail ze szablonu przez OpenAI na podstawie transkrypcji i historii maili subskrybenta.
 * @param {Object} params
 * @param {string} [params.phone]
 * @param {string} [params.email]
 * @param {string} [params.subject]
 * @param {string} [params.body]
 * @param {string} [params.templateName]
 * @param {Object} [params.contact]
 * @returns {Promise<{ok: boolean, subject?: string, body?: string, used?: object, error?: string}>}
 */
export async function draftMailWithAi(params = {}) {
  try {
    const res = await fetch(`${API_BASE}/draft_mail_with_ai.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        phone: params.phone || "",
        email: params.email || "",
        subject: params.subject || "",
        body: params.body || "",
        templateName: params.templateName || "",
        servicePrice: params.servicePrice || "",
        contact: params.contact || {},
      }),
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      return { ok: false, error: `Niepoprawna odpowiedź serwera: ${text.slice(0, 180)}` };
    }
    if (!res.ok || data.ok === false) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      subject: data.subject || "",
      body: data.body || "",
      used: data.used || null,
    };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się zredagować maila." };
  }
}

export async function sendMail(mailData) {
  const {
    mode = "new",
    to,
    subject,
    body,
    body_html = "",
    cc = "",
    bcc = "",
    original = null,
    customer_email = "",
    files = [],
  } = mailData;

  const ccList = Array.isArray(cc) ? cc : parseCsvEmails(cc);
  const bccList = Array.isArray(bcc) ? bcc : parseCsvEmails(bcc);

  if (!to || !to.trim()) {
    return { ok: false, error: "Brak adresu odbiorcy." };
  }

  try {
    const url =
      mode === "forward" ? `${API_BASE}/mail_forward.php` :
      mode === "reply" ? `${API_BASE}/mail_reply.php` :
      `${API_BASE}/mail_send_new.php`;

    let res;
    if (Array.isArray(files) && files.length > 0) {
      const formData = new FormData();
      formData.append("mode", mode);
      formData.append("customer_email", customer_email);
      formData.append("to", to);
      formData.append("subject", subject || "");
      formData.append("body", body || "");
      formData.append("body_html", body_html || ""); // zawsze – PHP używa body_html gdy niepusty (wysyła HTML)
      if (ccList.length) formData.append("cc", ccList.join(","));
      if (bccList.length) formData.append("bcc", bccList.join(","));
      if (original) formData.append("original", JSON.stringify(original));
      files.forEach((file) => {
        formData.append("attachments[]", file, file.name);
      });

      res = await fetch(url, { method: "POST", body: formData });
    } else {
      const payload = {
        mode,
        customer_email,
        to,
        subject: subject || "",
        body: body || "",
        body_html: body_html || "",
        cc: ccList,
        bcc: bccList,
        original,
      };

      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      const errMsg =
        json?.error ||
        (typeof json?.message === "string" ? json.message : null) ||
        `HTTP ${res.status}`;
      return { ok: false, error: errMsg };
    }

    return { ok: true };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się wysłać maila." };
  }
}

/**
 * Wysyła ofertę na przegląd elektryczny do klienta
 * @param {Object} offerData - Dane oferty
 * @param {string} offerData.email - Email klienta
 * @param {string} offerData.name_first - Imię klienta
 * @param {string} offerData.phone - Telefon klienta
 * @param {string} offerData.priceForElectricalInspection - Cena przeglądu
 * @param {string} offerData.dateContactCustomer - Data kontaktu/terminu
 * @param {string} offerData.city - Miasto
 * @param {string} offerData.street_building_number - Ulica i numer
 * @param {string} offerData.zip_code - Kod pocztowy
 * @param {string} offerData.earthingSystemType - Typ uziemienia sieci
 * @param {File[]} files - Opcjonalne pliki do załączenia
 * @returns {Promise<{ok: boolean, success?: boolean, error?: string, trace?: string, logs?: string[]}>}
 */
export async function sendOfferElectricalInspection(offerData, files = []) {
  try {
    const formData = new FormData();
    formData.append("email", offerData.email || "");
    formData.append("name_first", offerData.name_first || "");
    formData.append("phone", offerData.phone || "");
    formData.append("priceForElectricalInspection", offerData.priceForElectricalInspection || "");
    formData.append("dateContactCustomer", offerData.dateContactCustomer || "");
    formData.append("city", offerData.city || "");
    formData.append("street_building_number", offerData.street_building_number || "");
    formData.append("zip_code", offerData.zip_code || "");
    formData.append("earthingSystemType", offerData.earthingSystemType || "");

    if (Array.isArray(files) && files.length > 0) {
      files.forEach((file) => {
        formData.append("file-upload[]", file, file.name);
      });
    }

    const res = await fetch(`${API_BASE}/sent_offer_electrical_inspection.php`, {
      method: "POST",
      mode: "cors",
      body: formData,
    });

    const result = await res.json().catch(() => ({}));

    if (res.ok && result?.success) {
      return { ok: true, success: true, trace: result.trace, logs: result.logs };
    } else {
      return {
        ok: false,
        success: false,
        error: result?.error || `HTTP ${res.status}`,
        trace: result?.trace,
        logs: result?.logs,
      };
    }
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się wysłać oferty." };
  }
}

/**
 * Wysyła maila do Taurona o typ sieci
 * @param {Object} tauronData - Dane do maila do Taurona
 * @param {string} tauronData.email - Email klienta
 * @param {string} tauronData.name_first - Imię klienta
 * @param {string} tauronData.phone - Telefon klienta
 * @param {string} tauronData.city - Miasto
 * @param {string} tauronData.street_building_number - Ulica i numer
 * @param {string} tauronData.zip_code - Kod pocztowy
 * @param {string} tauronData.earthingSystemType - Typ uziemienia sieci
 * @returns {Promise<{ok: boolean, success?: boolean, error?: string}>}
 */
export async function sendMailToTauron(tauronData) {
  try {
    const formData = new FormData();
    formData.append("email", tauronData.email || "");
    formData.append("name_first", tauronData.name_first || "");
    formData.append("phone", tauronData.phone || "");
    formData.append("city", tauronData.city || "");
    formData.append("street_building_number", tauronData.street_building_number || "");
    formData.append("zip_code", tauronData.zip_code || "");
    formData.append("earthingSystemType", tauronData.earthingSystemType || "");

    const res = await fetch(`${API_BASE}/sent_mail_for_tauron_earthing_system_type.php`, {
      method: "POST",
      mode: "cors",
      body: formData,
    });

    const result = await res.json().catch(() => ({}));

    if (res.ok && result?.success) {
      return { ok: true, success: true };
    } else {
      return {
        ok: false,
        success: false,
        error: result?.error || `HTTP ${res.status}`,
      };
    }
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się wysłać maila do Taurona." };
  }
}

/**
 * Aktualizuje verified_index.json o informację o załącznikach dla podanych emaili
 * @param {string[]} emails - Lista emaili do aktualizacji
 * @param {Object} emailToSidMap - Mapowanie email -> sid (opcjonalne)
 * @param {Object} sidToAttachments - Mapowanie sid -> informacja o załącznikach (opcjonalne)
 * @returns {Promise<{ok: boolean, updated?: number, error?: string}>}
 */
export async function updateVerifiedIndexByEmail(emails, emailToSidMap = {}, sidToAttachments = {}) {
  if (!Array.isArray(emails)) {
    emails = [];
  }

  try {
    const res = await fetch(`${API_BASE}/api/update_verified_index_by_email.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emails, email_to_sid: emailToSidMap, sid_to_attachments: sidToAttachments }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    return { ok: true, updated: json.updated || 0 };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się zaktualizować verified_index.json." };
  }
}

/**
 * Aktualizuje contacts_index.json o informację o kontaktach i załącznikach
 * @param {Array} contacts - Lista kontaktów z danymi i informacją o załącznikach
 * @returns {Promise<{ok: boolean, updated?: number, created?: number, error?: string}>}
 */
export async function updateContactsIndex(contacts) {
  if (!Array.isArray(contacts) || contacts.length === 0) {
    return { ok: true, updated: 0, created: 0 };
  }

  try {
    const res = await fetch(`${API_BASE}/api/update_contacts_index.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contacts }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    return { ok: true, updated: json.updated || 0, created: json.created || 0 };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się zaktualizować contacts_index.json." };
  }
}

/**
 * Pobiera contacts_index.json z informacją o kontaktach i załącznikach
 * @returns {Promise<{ok: boolean, data?: Object, error?: string}>}
 */
/**
 * @param {Array<string|number>} [sids] - gdy podane, zwraca slim indeks tylko dla tych sid
 */
export async function getContactsIndex(sids = null) {
  try {
    let url = `${API_BASE}/api/get_contacts_index.php`;
    if (Array.isArray(sids) && sids.length > 0) {
      const cleaned = sids
        .map((s) => String(s).trim())
        .filter((s) => /^\d+$/.test(s))
        .slice(0, 200);
      if (cleaned.length > 0) {
        url += `?sids=${encodeURIComponent(cleaned.join(","))}`;
      }
    }
    const res = await fetch(url, { cache: "no-store" });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }

    return { ok: true, data: json.data || {}, slim: !!json.slim };
  } catch (e) {
    return { ok: false, error: e?.message || "Nie udało się pobrać contacts_index.json." };
  }
}
