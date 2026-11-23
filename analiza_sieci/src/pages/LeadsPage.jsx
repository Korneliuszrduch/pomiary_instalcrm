import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { getContacts, getContactStageStats, updateContact, registerContact, searchContacts, getVerifiedReportsBatch, createGoogleCalendarEvent, createGoogleDriveInspectionFolder, uploadGoogleDriveInspectionFiles, syncGoogleContact, getCentralkaSummary, getCentralkaRawByPhone, countCentralkaCallsFromJson, countMailDirections, pickClientColorFromJson, clientColorAttemptedFromJson, ensureClientColor, getCentralkaFormFields, transcribeCentralkaForPhone, pollCentralkaSummary, syncImapToJson, getMailThread, analyzeInvoiceMailAttachments, getTauronEarthingByAddress, getDistanceFromCompany, suggestZipByCity, getGusCompanyByNip, getTemplatesList, getTemplateById, renderTemplateString, draftMailWithAi, sendMail, sendOfferElectricalInspection, sendMailToTauron, saveTemplate, updateVerifiedIndexByEmail, updateContactsIndex, getContactsIndex, checkLeadsAuth, verifyLeadsPassword, getCrmMe, deleteSubscriber, deleteSubscriberFromList, parseCsvEmails, getLatestCallSummariesFromJson } from "../api/leads.js";
import MailComposeEditor, { isHtmlContent } from "../components/MailComposeEditor.jsx";
import ContactCardCommentsField from "../components/ContactCardCommentsField.jsx";
import ContactCardLastCalls from "../components/ContactCardLastCalls.jsx";
import KjAvailabilityCalendar from "../components/KjAvailabilityCalendar.jsx";
import {
  fillSampleCallStructureMaterial,
} from "./sampleCallScriptPrzeglad.js";
import PrzegladPierwszyKontaktSheet, {
  PrzegladDrugiTelefonSheet,
} from "./PrzegladPierwszyKontaktSheet.jsx";
import {
  CLIENT_COLOR_ORDER,
  CLIENT_COLOR_META,
  fillColorCheatSheet,
  fillIndividualCallScript,
} from "./sampleCallByColor.js";
import { fillSampleCallSekretariat } from "./sampleCallSekretariat.js";
import { fillSekretariatColorSheet } from "./sampleCallSekretariatByColor.js";
import GatekeeperObiekcjeSheet from "./GatekeeperObiekcjeSheet.jsx";
import { fetchEnergyDevices } from "../api/energyApi.js";
import {
  applyCrmLoginResult,
  getLeadsAuthUser,
  isLeadsPageUnlocked,
  setCrmSessionToken,
  setLeadsAuthPassword,
  setLeadsAuthUser,
  setLeadsPageUnlocked,
  syncLeadsAuthPasswordFromStorage,
} from "./objection-training/leadsAuthSession.js";
import { buildCentralkaHrefForContact as buildCentralkaHrefForContactShared, deepLinkFromContact } from "../features/centralka-v2/model/leadsBridge.js";
import { phoneForLeadsUrl } from "../features/centralka-v2/model/leadsNewContact.js";
import { VoiceCommandPanel } from "../features/voice-command/VoiceCommandPanel.jsx";
import InstalCrmSend from "../features/instalcrm-bridge/InstalCrmSend.jsx";
import { mapVoiceFieldsToLeadsDraft, summarizeLeadHits } from "../features/voice-command/executeVoiceActions.js";
import {
  fetchLeadsTodayAttention,
  formatTodayAttentionMessage,
  todayYmd,
} from "../features/voice-command/todayAttention.js";
import { sendVoiceCommand } from "../features/voice-command/voiceCommandApi.js";
import { contactMatchesSearch } from "./leadsContentSearch.js";
import "./LeadsPage.css";

const CentralkaEmbedPage = lazy(() => import("../features/centralka-v2/CentralkaV2Page.jsx"));
const ObjectionTraining = lazy(() => import("./objection-training/ObjectionTraining.jsx"));
// npm run dev
// npm run build
// Odblokowanie: shared keys w leadsAuthSession (Leads + Centralka).
const NEW_CONTACT_DRAFT_KEY = "leadsNewContactDraft";

const EMPTY_NEW_CONTACT_FORM = {
  name_first: "",
  name_last: "",
  email: "",
  phone: "",
  city: "",
  streetBuildingNumber: "",
  zipCode: "",
  companyTaxNumber: "",
  companyName: "",
  companyStreet: "",
  companyZipCode: "",
  companyCity: "",
  compensationStreet: "",
  compensationZipCode: "",
  compensationCity: "",
  inspectionPointName: "",
  inspectionPointStreet: "",
  inspectionPointZipCode: "",
  inspectionPointCity: "",
  inspectionPointFirstName: "",
  inspectionPointLastName: "",
  inspectionPointPhone: "",
  inspectionPointEmail: "",
  inspectionPoint2Name: "",
  inspectionPoint2Street: "",
  inspectionPoint2ZipCode: "",
  inspectionPoint2City: "",
  inspectionPoint2FirstName: "",
  inspectionPoint2LastName: "",
  inspectionPoint2Phone: "",
  inspectionPoint3Name: "",
  inspectionPoint3Street: "",
  inspectionPoint3ZipCode: "",
  inspectionPoint3City: "",
  inspectionPoint3FirstName: "",
  inspectionPoint3LastName: "",
  inspectionPoint3Phone: "",
  inspectionPoint2EarthingSystemType: "",
  inspectionPoint2HasPhotovoltaics: "",
  inspectionPoint2TypeOfBuilding: "",
  inspectionPoint2NumberOfStoreys: "",
  inspectionPoint2SquareMetersOfTheBuilding: "",
  inspectionPoint2PriceForElectricalInspection: "",
  inspectionPoint2ElectricalInspectionDate: "",
  inspectionPoint2ElectricalInspectionTime: "",
  inspectionPoint2PriceForAdditionalElectricalServices: "",
  inspectionPoint2AdditionalElectricalServiceTime: "",
  inspectionPoint3EarthingSystemType: "",
  inspectionPoint3HasPhotovoltaics: "",
  inspectionPoint3TypeOfBuilding: "",
  inspectionPoint3NumberOfStoreys: "",
  inspectionPoint3SquareMetersOfTheBuilding: "",
  inspectionPoint3PriceForElectricalInspection: "",
  inspectionPoint3ElectricalInspectionDate: "",
  inspectionPoint3ElectricalInspectionTime: "",
  inspectionPoint3PriceForAdditionalElectricalServices: "",
  inspectionPoint3AdditionalElectricalServiceTime: "",
  networkMeasurementStartDate: "",
  networkMeasurementStopDate: "",
  measurementMeterSerialNumber: "",
  customerStatus: "",
  dateContactCustomer: "",
  comments: "",
  selectedElectricalService: "",
  selectedCashLessPaymentService: "",
  selectedPowerCompensationService: "",
  selectedTrainingService: "",
  placeRecommendedTerminal: "",
  selectedOptionCompanyOfTerminal: "",
  statusStage: "",
  earthingSystemType: "",
  selectedHasPhotovoltaics: "",
  selectedTypeOfBuilding: "",
  selectedNumberOfStoreys: "",
  selectednumberofsquaremetersofthebuilding: "",
  priceForElectricalInspection: "",
  electricalInspectionDate1: "",
  electricalInspectiontime: "",
  priceForadditionalElectricalServices: "",
  additionalelectricalservicetime: "",
  reactivePowerCompensationPrice: "",
  averageMonthlyReactivePowerCost: "",
  compensationInvestmentPaybackMonths: "",
  idCompensatorLopi: "",
  serialNumberCompensatorLopi: "",
  selectedStatusSentOffer: "",
  selectedStatusOpenOffer: "",
};

const INSPECTION_POINT_AREAS = [
  {
    id: 1,
    title: "Przegląd 1",
    nameKey: "inspectionPointName",
    streetKey: "inspectionPointStreet",
    zipKey: "inspectionPointZipCode",
    cityKey: "inspectionPointCity",
    firstNameKey: "inspectionPointFirstName",
    lastNameKey: "inspectionPointLastName",
    phoneKey: "inspectionPointPhone",
    emailKey: "inspectionPointEmail",
    nameFid: 372,
    cityFid: 371,
    streetFid: 368,
    zipFid: 370,
    phoneFid: 376,
    emailFid: 411,
    firstNameFid: 374,
    lastNameFid: 375,
    fields: [
      { name: "inspectionPointName", label: "Nazwa punktu przeglądu", placeholder: "Nazwa punktu przeglądu" },
      { name: "inspectionPointStreet", label: "Ulica i numer punktu przeglądu", placeholder: "Ulica i numer" },
      { name: "inspectionPointZipCode", label: "Kod pocztowy punktu przeglądu", placeholder: "00-000" },
      { name: "inspectionPointCity", label: "Miasto punktu przeglądu", placeholder: "Miasto punktu przeglądu" },
      { name: "inspectionPointFirstName", label: "Imię punktu przeglądu 1", placeholder: "Imię" },
      { name: "inspectionPointLastName", label: "Nazwisko punktu przeglądu 1", placeholder: "Nazwisko" },
      { name: "inspectionPointPhone", label: "Telefon punktu przeglądu 1", placeholder: "Telefon" },
      { name: "inspectionPointEmail", label: "Email punktu przeglądu 1", placeholder: "email@domena.pl" },
    ],
  },
  {
    id: 2,
    title: "Przegląd 2",
    nameKey: "inspectionPoint2Name",
    streetKey: "inspectionPoint2Street",
    zipKey: "inspectionPoint2ZipCode",
    cityKey: "inspectionPoint2City",
    firstNameKey: "inspectionPoint2FirstName",
    lastNameKey: "inspectionPoint2LastName",
    phoneKey: "inspectionPoint2Phone",
    emailKey: "inspectionPoint2Email",
    nameFid: 377,
    cityFid: 380,
    streetFid: 378,
    zipFid: 379,
    phoneFid: 383,
    emailFid: 412,
    firstNameFid: 381,
    lastNameFid: 382,
    fields: [
      { name: "inspectionPoint2Name", label: "Nazwa punktu przeglądu 2", placeholder: "Nazwa punktu przeglądu 2" },
      { name: "inspectionPoint2Street", label: "Ulica i numer punktu przeglądu 2", placeholder: "Ulica i numer" },
      { name: "inspectionPoint2ZipCode", label: "Kod pocztowy punktu przeglądu 2", placeholder: "00-000" },
      { name: "inspectionPoint2City", label: "Miasto punktu przeglądu 2", placeholder: "Miasto" },
      { name: "inspectionPoint2FirstName", label: "Imię punktu przeglądu 2", placeholder: "Imię" },
      { name: "inspectionPoint2LastName", label: "Nazwisko punktu przeglądu 2", placeholder: "Nazwisko" },
      { name: "inspectionPoint2Phone", label: "Telefon punktu przeglądu 2", placeholder: "Telefon" },
      { name: "inspectionPoint2Email", label: "Email punktu przeglądu 2", placeholder: "email@domena.pl" },
    ],
  },
  {
    id: 3,
    title: "Przegląd 3",
    nameKey: "inspectionPoint3Name",
    streetKey: "inspectionPoint3Street",
    zipKey: "inspectionPoint3ZipCode",
    cityKey: "inspectionPoint3City",
    firstNameKey: "inspectionPoint3FirstName",
    lastNameKey: "inspectionPoint3LastName",
    phoneKey: "inspectionPoint3Phone",
    emailKey: "inspectionPoint3Email",
    nameFid: 384,
    cityFid: 387,
    streetFid: 385,
    zipFid: 386,
    phoneFid: 390,
    emailFid: 413,
    firstNameFid: 388,
    lastNameFid: 389,
    fields: [
      { name: "inspectionPoint3Name", label: "Nazwa punktu przeglądu 3", placeholder: "Nazwa punktu przeglądu 3" },
      { name: "inspectionPoint3Street", label: "Ulica i numer punktu przeglądu 3", placeholder: "Ulica i numer" },
      { name: "inspectionPoint3ZipCode", label: "Kod pocztowy punktu przeglądu 3", placeholder: "00-000" },
      { name: "inspectionPoint3City", label: "Miasto punktu przeglądu 3", placeholder: "Miasto" },
      { name: "inspectionPoint3FirstName", label: "Imię punktu przeglądu 3", placeholder: "Imię" },
      { name: "inspectionPoint3LastName", label: "Nazwisko punktu przeglądu 3", placeholder: "Nazwisko" },
      { name: "inspectionPoint3Phone", label: "Telefon punktu przeglądu 3", placeholder: "Telefon" },
      { name: "inspectionPoint3Email", label: "Email punktu przeglądu 3", placeholder: "email@domena.pl" },
    ],
  },
];

const DRIVE_ISSUE_SUBFOLDERS = [
  { id: "brakpe", label: "brakpe" },
  { id: "rcd", label: "rcd" },
  { id: "szkodzonegniazda", label: "szkodzonegniazda" },
  { id: "przewymiarowanebezpieczniki", label: "przewymiarowanebezpieczniki" },
  { id: "spd", label: "spd" },
  { id: "maszyny", label: "maszyny" },
  { id: "mechaniczne", label: "mechaniczne" },
  { id: "zawilgocenia", label: "zawilgocenia" },
  { id: "przyciskiawaryjne", label: "przyciskiawaryjne" },
  { id: "braknapiecia", label: "brak napiecia" },
  { id: "inne", label: "inne" },
];

const INSPECTION_SERVICE_SELECTS = {
  earthing: [
    { value: "", label: "- Wybierz typ uziemienia sieci -" },
    { value: "TN-C", label: "TN-C" },
    { value: "TN-S", label: "TN-S" },
    { value: "TN-C-S", label: "TN-C-S" },
    { value: "TT", label: "TT" },
    { value: "IT", label: "IT" },
    { value: "Do zweryfikowania", label: "Do zweryfikowania" },
    { value: "W trakcie weryfikacji-Typ sieci", label: "W trakcie weryfikacji-Typ sieci" },
  ],
  pv: [
    { value: "", label: "- Wybierz fotowoltaika -" },
    { value: "Brak fotowoltaiki", label: "Brak fotowoltaiki" },
    { value: "Fotowoltaika", label: "Fotowoltaika" },
    { value: "Fotowoltaika + magazyn energii do 10 kwh", label: "Fotowoltaika + magazyn energii do 10 kwh" },
    { value: "Fotowoltaika + magazyn energii powyżej 10 kwh", label: "Fotowoltaika + magazyn energii powyżej 10 kwh" },
  ],
  building: [
    { value: "", label: "- Wybierz typ budynku -" },
    { value: "Dom", label: "Dom" },
    { value: "Dom szeregowy", label: "Dom szeregowy" },
    { value: "Dom z garażem", label: "Dom z garażem" },
    { value: "Dom z osobnym garażem", label: "Dom z osobnym garażem" },
    { value: "Hala", label: "Hala" },
    { value: "Budynek biurowy", label: "Budynek biurowy" },
    { value: "Budynek mieszkalny", label: "Budynek mieszkalny" },
    { value: "Budynek mieszkalno-usługowy", label: "Budynek mieszkalno-usługowy" },
    { value: "Lokal usługowy", label: "Lokal usługowy" },
    { value: "Mieszkanie w bloku", label: "Mieszkanie w bloku" },
    { value: "Kamienica", label: "Kamienica" },
    { value: "Farma fotowoltaiczna", label: "Farma fotowoltaiczna" },
    { value: "Inne", label: "Inne" },
  ],
  storeys: [
    { value: "", label: "- Wybierz liczbę kondygnacji -" },
    { value: "Parter", label: "Parter" },
    { value: "1 kondygnacja", label: "1 kondygnacja" },
    { value: "2 kondygnacje", label: "2 kondygnacje" },
    { value: "3 kondygnacje", label: "3 kondygnacje" },
    { value: "Powyżej 3 kondygnacji", label: "Powyżej 3 kondygnacji" },
  ],
  area: [
    { value: "", label: "- Wybierz powierzchnię -" },
    { value: "do 40 m2", label: "do 40 m2" },
    { value: "do 60 m2", label: "do 60 m2" },
    { value: "do 80 m2", label: "do 80 m2" },
    { value: "do 100 m2", label: "do 100 m2" },
    { value: "do 120 m2", label: "do 120 m2" },
    { value: "do 140 m2", label: "do 140 m2" },
    { value: "do 160 m2", label: "do 160 m2" },
    { value: "do 180 m2", label: "do 180 m2" },
    { value: "do 200 m2", label: "do 200 m2" },
    { value: "do 220 m2", label: "do 220 m2" },
    { value: "do 240 m2", label: "do 240 m2" },
    { value: "powyżej 240 m2", label: "powyżej 240 m2" },
  ],
};

const INSPECTION_POINT_SERVICE_FIELD_DEFS = [
  {
    label: "Typ uziemienia sieci",
    type: "select",
    optionsKey: "earthing",
    hideWhenCalendar: true,
    keys: { 1: "earthingSystemType", 2: "inspectionPoint2EarthingSystemType", 3: "inspectionPoint3EarthingSystemType" },
    fids: { 1: 353, 2: 391, 3: 401 },
    canonicalTemplateKey: "earthingSystemType",
  },
  {
    label: "Fotowoltaika",
    type: "select",
    optionsKey: "pv",
    hideWhenCalendar: true,
    keys: { 1: "selectedHasPhotovoltaics", 2: "inspectionPoint2HasPhotovoltaics", 3: "inspectionPoint3HasPhotovoltaics" },
    fids: { 1: 350, 2: 392, 3: 402 },
    canonicalTemplateKey: "selectedHasPhotovoltaics",
  },
  {
    label: "Typ budynku",
    type: "select",
    optionsKey: "building",
    hideWhenCalendar: true,
    keys: { 1: "selectedTypeOfBuilding", 2: "inspectionPoint2TypeOfBuilding", 3: "inspectionPoint3TypeOfBuilding" },
    fids: { 1: 342, 2: 393, 3: 403 },
    canonicalTemplateKey: "selectedTypeOfBuilding",
  },
  {
    label: "Liczba kondygnacji",
    type: "select",
    optionsKey: "storeys",
    hideWhenCalendar: true,
    keys: { 1: "selectedNumberOfStoreys", 2: "inspectionPoint2NumberOfStoreys", 3: "inspectionPoint3NumberOfStoreys" },
    fids: { 1: 343, 2: 394, 3: 404 },
    canonicalTemplateKey: "selectedNumberOfStoreys",
  },
  {
    label: "Powierzchnia budynku",
    type: "select",
    optionsKey: "area",
    hideWhenCalendar: true,
    keys: { 1: "selectednumberofsquaremetersofthebuilding", 2: "inspectionPoint2SquareMetersOfTheBuilding", 3: "inspectionPoint3SquareMetersOfTheBuilding" },
    fids: { 1: 344, 2: 395, 3: 405 },
    canonicalTemplateKey: "selectednumberofsquaremetersofthebuilding",
  },
  {
    label: "Cena za przegląd elektryczny",
    type: "text",
    placeholder: "Cena za usługę przeglądu elektrycznego",
    hideWhenCalendar: false,
    keys: { 1: "priceForElectricalInspection", 2: "inspectionPoint2PriceForElectricalInspection", 3: "inspectionPoint3PriceForElectricalInspection" },
    fids: { 1: 345, 2: 396, 3: 406 },
    canonicalTemplateKey: "priceForElectricalInspection",
  },
  {
    label: "Data przeglądu elektrycznego",
    type: "date",
    hideWhenCalendar: false,
    keys: { 1: "electricalInspectionDate1", 2: "inspectionPoint2ElectricalInspectionDate", 3: "inspectionPoint3ElectricalInspectionDate" },
    fids: { 1: 360, 2: 397, 3: 407 },
    canonicalTemplateKey: "electricalInspectionDate1",
  },
  {
    label: "Czas przeglądu elektrycznego",
    type: "text",
    placeholder: "Czas przeglądu elektrycznego",
    hideWhenCalendar: true,
    keys: { 1: "electricalInspectiontime", 2: "inspectionPoint2ElectricalInspectionTime", 3: "inspectionPoint3ElectricalInspectionTime" },
    fids: { 1: 351, 2: 398, 3: 408 },
    canonicalTemplateKey: "electricalInspectiontime",
  },
  {
    label: "Cena za dodatkowe usługi elektryczne",
    type: "text",
    placeholder: "Cena za dodatkowe usługi elektryczne",
    hideWhenCalendar: true,
    keys: { 1: "priceForadditionalElectricalServices", 2: "inspectionPoint2PriceForAdditionalElectricalServices", 3: "inspectionPoint3PriceForAdditionalElectricalServices" },
    fids: { 1: 349, 2: 399, 3: 409 },
    canonicalTemplateKey: "priceForadditionalElectricalServices",
  },
  {
    label: "Czas dodatkowej usługi elektrycznej",
    type: "text",
    placeholder: "Czas dodatkowej usługi elektrycznej",
    hideWhenCalendar: true,
    keys: { 1: "additionalelectricalservicetime", 2: "inspectionPoint2AdditionalElectricalServiceTime", 3: "inspectionPoint3AdditionalElectricalServiceTime" },
    fids: { 1: 352, 2: 400, 3: 410 },
    canonicalTemplateKey: "additionalelectricalservicetime",
  },
];

function contactForInstalCrm(contact, formData) {
  const next = { ...(contact || {}) };
  const fill = (fid, value) => {
    const incoming = String(value ?? "").trim();
    if (!incoming || !fid) return;
    const current = String(next[`field_value_${fid}`] ?? "").trim();
    if (!current) next[`field_value_${fid}`] = incoming;
  };
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    [1, 2, 3].forEach((id) => fill(field.fids[id], formData?.[field.keys[id]]));
  });
  INSPECTION_POINT_AREAS.forEach((area) => {
    fill(area.nameFid, formData?.[area.nameKey]);
    fill(area.streetFid, formData?.[area.streetKey]);
    fill(area.zipFid, formData?.[area.zipKey]);
    fill(area.cityFid, formData?.[area.cityKey]);
    fill(area.firstNameFid, formData?.[area.firstNameKey]);
    fill(area.lastNameFid, formData?.[area.lastNameKey]);
    fill(area.phoneFid, formData?.[area.phoneKey]);
    fill(area.emailFid, formData?.[area.emailKey]);
  });
  fill(369, formData?.inspectionPointBuildingAndPremisesNumber);
  fill(52, formData?.streetBuildingNumber);
  fill(53, formData?.zipCode);
  fill(18, formData?.city);
  return next;
}

function listInspectionPointServiceKeys(pointIds) {
  const ids = pointIds || [2, 3];
  const keys = [];
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    ids.forEach((id) => {
      keys.push(field.keys[id]);
    });
  });
  return keys;
}

function inspectionPointServiceValuesFromContact(contact, toDateValue, formOverrides) {
  const f = formOverrides || {};
  const out = {};
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    [2, 3].forEach((id) => {
      const key = field.keys[id];
      const fid = field.fids[id];
      const raw = f[key] ?? contact?.[key] ?? contact?.[`field_value_${fid}`] ?? "";
      out[key] = field.type === "date" && typeof toDateValue === "function" ? toDateValue(raw) : raw;
    });
  });
  return out;
}

function getInspectionPointArea(id) {
  return INSPECTION_POINT_AREAS.find((area) => area.id === Number(id)) || INSPECTION_POINT_AREAS[0];
}

function normalizeCityName(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function collectExtraContactCities(contact, formData, useForm) {
  const pick = (formKey, fid) => {
    const formVal = useForm ? String(formData?.[formKey] || "").trim() : "";
    const contactVal = String(contact?.[`field_value_${fid}`] || contact?.[formKey] || "").trim();
    return formVal || contactVal;
  };
  const mainCity = normalizeCityName(useForm ? formData?.city : "") || normalizeCityName(contact?.field_value_18);
  const rows = [];
  INSPECTION_POINT_AREAS.forEach((area) => {
    const city = pick(area.cityKey, area.cityFid);
    if (!city || (mainCity && normalizeCityName(city) === mainCity)) return;
    rows.push({
      key: "inspection-" + area.id,
      label: area.title,
      city,
      street: pick(area.streetKey, area.streetFid),
      zip: pick(area.zipKey, area.zipFid),
    });
  });
  const compensationCity = pick("compensationCity", 367);
  if (compensationCity && (!mainCity || normalizeCityName(compensationCity) !== mainCity)) {
    rows.push({
      key: "compensation",
      label: "Kompensacja",
      city: compensationCity,
      street: pick("compensationStreet", 364),
      zip: pick("compensationZipCode", 366),
    });
  }
  return rows;
}

const MAIN_CONTACT_SOURCE_FIELDS = new Set([
  "name_first",
  "name_last",
  "email",
  "phone",
  "city",
  "streetBuildingNumber",
  "zipCode",
  "companyName",
  "companyStreet",
  "companyZipCode",
  "companyCity",
  "companyTaxNumber",
]);

const COMPENSATION_SOURCE_FIELDS = new Set([
  "selectedPowerCompensationService",
  "reactivePowerCompensationPrice",
  "averageMonthlyReactivePowerCost",
  "compensationInvestmentPaybackMonths",
  "idCompensatorLopi",
  "serialNumberCompensatorLopi",
  "compensationStreet",
  "compensationZipCode",
  "compensationCity",
  "networkMeasurementStartDate",
  "networkMeasurementStopDate",
  "measurementMeterSerialNumber",
]);

function sourceKindFromFormField(name) {
  const key = String(name || "");
  if (!key || key === "dateContactCustomer") return null;
  if (COMPENSATION_SOURCE_FIELDS.has(key)) return { kind: "compensation", pointId: 1 };
  for (let i = 0; i < INSPECTION_POINT_AREAS.length; i += 1) {
    const area = INSPECTION_POINT_AREAS[i];
    if (
      key === area.nameKey ||
      key === area.streetKey ||
      key === area.zipKey ||
      key === area.cityKey ||
      key === area.firstNameKey ||
      key === area.lastNameKey ||
      key === area.phoneKey ||
      key === area.emailKey
    ) {
      return { kind: "inspection", pointId: area.id };
    }
  }
  for (let i = 0; i < INSPECTION_POINT_SERVICE_FIELD_DEFS.length; i += 1) {
    const field = INSPECTION_POINT_SERVICE_FIELD_DEFS[i];
    const pointIds = [1, 2, 3];
    for (let p = 0; p < pointIds.length; p += 1) {
      const pointId = pointIds[p];
      if (field.keys[pointId] === key) return { kind: "inspection", pointId };
    }
  }
  if (MAIN_CONTACT_SOURCE_FIELDS.has(key)) return { kind: "contact", pointId: 1 };
  return null;
}

function reservationLocationLabel(kind, pointId) {
  if (kind === "compensation") return "Kompensacja";
  if (kind === "inspection") return "Przegląd " + (Number(pointId) || 1);
  return "Kontakt główny";
}

function pickFilledWindowValue(formData, contact, formKey, fid, useExpandedFormData) {
  const formVal = String(formData?.[formKey] || "").trim();
  let contactVal = "";
  if (fid) contactVal = String(contact?.[`field_value_${fid}`] || "").trim();
  if (!contactVal) contactVal = String(contact?.[formKey] || "").trim();
  if (useExpandedFormData && formVal) return formVal;
  return contactVal || formVal || "";
}

function collectFilledInspectionWindowFields(formData, kind, pointId, contact, useExpandedFormData) {
  const rows = [];
  const add = (label, value) => {
    const text = String(value || "").trim();
    if (!label || !text) return;
    rows.push({ label, value: text });
  };
  const pick = (key, fid) => pickFilledWindowValue(formData, contact, key, fid, useExpandedFormData);
  if (kind === "compensation") {
    add("Usługa kompensacji mocy", pick("selectedPowerCompensationService", 354));
    add("Cena usługi kompensacji mocy", pick("reactivePowerCompensationPrice", 358));
    add("Średni miesięczny koszt mocy biernej", pick("averageMonthlyReactivePowerCost", 359));
    add(
      "Okres zwrotu inwestycji kompensacji (miesiące)",
      pick("compensationInvestmentPaybackMonths", 373)
    );
    add("ID kompensatora Lopi", pick("idCompensatorLopi", 355));
    add("Numer seryjny kompensatora Lopi", pick("serialNumberCompensatorLopi", 356));
    add("Ulica i numer kompensacji", pick("compensationStreet", 364));
    add("Kod pocztowy kompensacji", pick("compensationZipCode", 366));
    add("Miasto kompensacji", pick("compensationCity", 367));
    add("Data i godzina start pomiaru", pick("networkMeasurementStartDate", 361));
    add("Data i godzina stop pomiaru", pick("networkMeasurementStopDate", 362));
    add("Licznik serial pomiarowy", pick("measurementMeterSerialNumber", 363));
    return rows;
  }
  const area = getInspectionPointArea(pointId);
  if (area.id === 1) {
    add("Usługa elektryczna", pick("selectedElectricalService", 339));
  }
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    add(field.label, pick(field.keys[area.id], field.fids[area.id]));
  });
  const fieldFids = {
    [area.nameKey]: area.nameFid,
    [area.streetKey]: area.streetFid,
    [area.zipKey]: area.zipFid,
    [area.cityKey]: area.cityFid,
    [area.firstNameKey]: area.firstNameFid,
    [area.lastNameKey]: area.lastNameFid,
    [area.phoneKey]: area.phoneFid,
    [area.emailKey]: area.emailFid,
  };
  (area.fields || []).forEach((field) => {
    add(field.label, pick(field.name, fieldFids[field.name]));
  });
  return rows;
}

function formatReviewFieldsCaption(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  return rows.map((row) => `${row.label}: ${row.value}`).join("\n");
}

function buildNewContactFormFromInspectionPoint(formData, pointId, sourceMeta) {
  const area = getInspectionPointArea(pointId);
  const firstName = String(formData?.[area.firstNameKey] || "").trim();
  const lastName = String(formData?.[area.lastNameKey] || "").trim();
  const email = String(formData?.[area.emailKey] || "").trim();
  const phone = String(formData?.[area.phoneKey] || "").trim();
  const city = String(formData?.[area.cityKey] || "").trim();
  const street = String(formData?.[area.streetKey] || "").trim();
  const zip = String(formData?.[area.zipKey] || "").trim();
  const pointName = String(formData?.[area.nameKey] || "").trim();
  const snapshot = { ...EMPTY_NEW_CONTACT_FORM };
  snapshot.name_first = firstName;
  snapshot.name_last = lastName;
  snapshot.email = email;
  snapshot.phone = phone;
  snapshot.city = city;
  snapshot.streetBuildingNumber = street;
  snapshot.zipCode = zip;
  snapshot.companyName = pointName;
  snapshot.selectedElectricalService = "Usługa elektryczna";
  snapshot.statusStage = "Nowy";
  snapshot.placeRecommendedTerminal = String(formData?.placeRecommendedTerminal || "").trim();
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    const srcKey = field.keys[area.id];
    const destKey = field.keys[1];
    snapshot[destKey] = formData?.[srcKey] || "";
  });
  snapshot.inspectionPointName = pointName;
  snapshot.inspectionPointStreet = street;
  snapshot.inspectionPointZipCode = zip;
  snapshot.inspectionPointCity = city;
  snapshot.inspectionPointFirstName = firstName;
  snapshot.inspectionPointLastName = lastName;
  snapshot.inspectionPointPhone = phone;
  snapshot.inspectionPointEmail = email;
  const srcSid = sourceMeta?.sid != null ? String(sourceMeta.sid).trim() : "";
  snapshot.comments = srcSid
    ? `Utworzono z przeglądu ${area.id} kontaktu SID ${srcSid}.`
    : `Utworzono z przeglądu ${area.id}.`;
  return snapshot;
}

function pickCompensationFolderFields(formData, contact, useExpandedFormData) {
  const pick = (formKey, fid) => {
    const formVal = String(formData?.[formKey] || "").trim();
    const contactVal = String(contact?.[`field_value_${fid}`] || contact?.[formKey] || "").trim();
    if (useExpandedFormData && formVal) return formVal;
    return contactVal || formVal || "";
  };
  const phone =
    String(formData?.phone || "").trim() ||
    String(contact?.phone || "").trim();
  return {
    city: pick("compensationCity", 367),
    streetBuildingNumber: pick("compensationStreet", 364),
    phone,
  };
}

function pickInspectionPersonFields(area, formData, contact, useExpandedFormData) {
  const pick = (formKey, fid) => {
    const formVal = String(formData?.[formKey] || "").trim();
    const contactVal = String(contact?.[`field_value_${fid}`] || contact?.[formKey] || "").trim();
    if (useExpandedFormData && formVal) return formVal;
    return contactVal || formVal || "";
  };
  return {
    firstName: pick(area.firstNameKey, area.firstNameFid),
    lastName: pick(area.lastNameKey, area.lastNameFid),
    email: pick(area.emailKey, area.emailFid),
    phone: pick(area.phoneKey, area.phoneFid),
  };
}

function pickInspectionFolderFields(area, formData, contact, useExpandedFormData) {
  const pick = (formKey, fid) => {
    const formVal = String(formData?.[formKey] || "").trim();
    const contactVal = String(contact?.[`field_value_${fid}`] || contact?.[formKey] || "").trim();
    if (useExpandedFormData && formVal) return formVal;
    return contactVal || formVal || "";
  };
  return {
    city: pick(area.cityKey, area.cityFid),
    streetBuildingNumber: pick(area.streetKey, area.streetFid),
    zipCode: pick(area.zipKey, area.zipFid),
    phone: pick(area.phoneKey, area.phoneFid),
  };
}

function pickActiveCardSource({
  formData,
  contact,
  useExpandedFormData,
  selectedDriveTarget,
  selectedInspectionPoint,
}) {
  const pickMain = (formKey, contactVal) => {
    const formVal = String(formData?.[formKey] || "").trim();
    const fromContact = String(contactVal || "").trim();
    if (useExpandedFormData && formVal) return formVal;
    return fromContact || formVal || "";
  };
  const pickFid = (formKey, fid) => {
    const formVal = String(formData?.[formKey] || "").trim();
    const contactVal = String(contact?.[`field_value_${fid}`] || contact?.[formKey] || "").trim();
    if (useExpandedFormData && formVal) return formVal;
    return contactVal || formVal || "";
  };
  const mainPerson = {
    nameFirst: pickMain("name_first", contact?.name_first),
    nameLast: pickMain("name_last", contact?.name_last),
    email: pickMain("email", contact?.email),
    phone: pickMain("phone", contact?.phone),
  };
  if (selectedDriveTarget === "compensation") {
    const addr = pickCompensationFolderFields(formData, contact, useExpandedFormData);
    return {
      kind: "compensation",
      title: "Kompensacja",
      nameFirst: mainPerson.nameFirst,
      nameLast: mainPerson.nameLast,
      email: mainPerson.email,
      phone: addr.phone || mainPerson.phone,
      city: addr.city,
      streetBuildingNumber: addr.streetBuildingNumber,
      zipCode: pickFid("compensationZipCode", 366),
      selectedTypeOfBuilding: "",
      selectedNumberOfStoreys: "",
      selectedArea: "",
      priceForElectricalInspection: pickFid("reactivePowerCompensationPrice", 358),
      earthingSystemType: "",
    };
  }
  if (selectedDriveTarget === "inspection") {
    const area = getInspectionPointArea(selectedInspectionPoint);
    const person = pickInspectionPersonFields(area, formData, contact, useExpandedFormData);
    const folder = pickInspectionFolderFields(area, formData, contact, useExpandedFormData);
    const service = (canonical) => {
      const field = INSPECTION_POINT_SERVICE_FIELD_DEFS.find((item) => item.canonicalTemplateKey === canonical);
      if (!field) return "";
      return pickFid(field.keys[area.id], field.fids[area.id]);
    };
    return {
      kind: "inspection",
      title: area.title,
      nameFirst: person.firstName,
      nameLast: person.lastName,
      email: person.email,
      phone: person.phone || folder.phone,
      city: folder.city,
      streetBuildingNumber: folder.streetBuildingNumber,
      zipCode: folder.zipCode,
      selectedTypeOfBuilding: service("selectedTypeOfBuilding"),
      selectedNumberOfStoreys: service("selectedNumberOfStoreys"),
      selectedArea: service("selectednumberofsquaremetersofthebuilding"),
      priceForElectricalInspection: service("priceForElectricalInspection"),
      earthingSystemType: service("earthingSystemType"),
    };
  }
  return {
    kind: "contact",
    title: "Kontakt główny",
    nameFirst: mainPerson.nameFirst,
    nameLast: mainPerson.nameLast,
    email: mainPerson.email,
    phone: mainPerson.phone,
    city: pickMain("city", contact?.field_value_18),
    streetBuildingNumber: pickMain(
      "streetBuildingNumber",
      contact?.field_value_52 || contact?.streetBuildingNumber
    ),
    zipCode: pickMain("zipCode", contact?.field_value_53 || contact?.zipCode),
    selectedTypeOfBuilding: pickFid("selectedTypeOfBuilding", 342),
    selectedNumberOfStoreys: pickFid("selectedNumberOfStoreys", 343),
    selectedArea: pickFid("selectednumberofsquaremetersofthebuilding", 344),
    priceForElectricalInspection: pickFid("priceForElectricalInspection", 345),
    earthingSystemType: pickFid("earthingSystemType", 353),
  };
}

function applySelectedInspectionPointToTemplateData(data, selectedId) {
  const area = getInspectionPointArea(selectedId);
  const val = (key) => String(data?.[key] || "").trim();
  const name = val(area.nameKey);
  const street = val(area.streetKey);
  const zip = val(area.zipKey);
  const city = val(area.cityKey);
  const firstName = val(area.firstNameKey);
  const lastName = val(area.lastNameKey);
  const phone = val(area.phoneKey);
  const email = val(area.emailKey);
  const next = {
    ...data,
    inspectionPointName: name,
    inspectionPointStreet: street,
    inspectionPointZipCode: zip,
    inspectionPointCity: city,
    inspectionPointFirstName: firstName,
    inspectionPointLastName: lastName,
    inspectionPointPhone: phone,
    inspectionPointEmail: email,
  };
  if (firstName) next.nameFirst = firstName;
  if (phone) next.phone = phone;
  if (email) next.email = email;
  if (city) next.city = city;
  if (street) next.streetBuildingNumber = street;
  if (zip) next.zipCode = zip;
  INSPECTION_POINT_SERVICE_FIELD_DEFS.forEach((field) => {
    next[field.canonicalTemplateKey] = val(field.keys[selectedId]);
  });
  return next;
}

function InspectionPointServiceFields({ pointId, formData, onChange, isCalendarOpen, includeElectricalService, toDateValue }) {
  return (
    <>
      {includeElectricalService && !isCalendarOpen ? (
        <div className="form-group">
          <label>Usługa elektryczna</label>
          <select
            name="selectedElectricalService"
            value={formData.selectedElectricalService || ""}
            onChange={onChange}
          >
            <option value="">- Wybierz -</option>
            <option value="Usługa elektryczna">Usługa elektryczna</option>
          </select>
        </div>
      ) : null}
      {INSPECTION_POINT_SERVICE_FIELD_DEFS.map((field) => {
        if (field.hideWhenCalendar && isCalendarOpen) return null;
        const name = field.keys[pointId];
        const value = formData[name] || "";
        if (field.type === "select") {
          const options = INSPECTION_SERVICE_SELECTS[field.optionsKey] || [];
          return (
            <div className="form-group" key={name}>
              <label>{field.label}</label>
              <select name={name} value={value} onChange={onChange}>
                {options.map((opt) => (
                  <option key={opt.value || "empty"} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          );
        }
        if (field.type === "date") {
          return (
            <div className="form-group" key={name}>
              <label>{pointId === 1 ? "Data przeglądu elektrycznego 1" : field.label}</label>
              <input
                type="date"
                name={name}
                value={typeof toDateValue === "function" ? toDateValue(value) : value}
                onChange={onChange}
              />
            </div>
          );
        }
        return (
          <div className="form-group" key={name}>
            <label>{field.label}</label>
            <input
              type="text"
              name={name}
              value={value}
              onChange={onChange}
              placeholder={field.placeholder || field.label}
            />
          </div>
        );
      })}
    </>
  );
}

function isElectricalReportByIdOrName(templateId, templateName) {
  const tid = String(templateId || "").toLowerCase();
  const name = String(templateName || "").toLowerCase();
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return (
    (norm(tid).includes("raport") && (norm(tid).includes("przeglad") || norm(tid).includes("elektryc"))) ||
    (norm(name).includes("raport") && (norm(name).includes("przeglad") || norm(name).includes("elektryc")))
  );
}

function InspectionPointArea({ area, selected, onSelect, formData, onChange, extraAction, children, reservationHighlight, gapFieldNames }) {
  const requiredNames = new Set(
    [area.firstNameKey, area.lastNameKey, area.emailKey, area.cityKey, area.streetKey, area.zipKey].filter(Boolean)
  );
  const gapActive = reservationHighlight && Array.isArray(gapFieldNames) && gapFieldNames.length > 0;
  return (
    <div
      className={`inspection-point-area${selected ? " is-selected" : ""}${gapActive ? " inspection-point-area--reservation-focus" : ""}`}
      data-point={area.id}
      onClick={onSelect}
      onFocusCapture={onSelect}
    >
      <div className="inspection-point-area__head">
        <span className="inspection-point-area__badge">{area.id}</span>
        <div className="inspection-point-area__titles">
          <strong>{area.title}</strong>
          <span className="inspection-point-area__hint">
            {selected ? "Wybrany — kalendarz, katalog i raport z tego przeglądu" : "Kliknij, aby wybrać do kalendarza, katalogu i raportu"}
          </span>
        </div>
        {extraAction}
      </div>
      <div className="inspection-point-area__grid">
        {children}
        {area.fields.map((field) => {
          const filled = String(formData[field.name] || "").trim();
          const listed = !gapFieldNames || gapFieldNames.indexOf(field.name) !== -1;
          const markRequired = reservationHighlight && requiredNames.has(field.name) && listed;
          const fieldClass = markRequired
            ? filled
              ? " form-group--reservation-ok"
              : " form-group--reservation-missing"
            : "";
          return (
            <div className={`form-group${fieldClass}`} key={field.name}>
              <label>{field.label}</label>
              <input
                type="text"
                name={field.name}
                value={formData[field.name] || ""}
                onChange={onChange}
                placeholder={field.placeholder}
              />
              {field.name === area.zipKey ? (
                <SuggestedZipHint
                  city={formData[area.cityKey]}
                  street={formData[area.streetKey]}
                  zipCode={formData[field.name]}
                  onApply={(zip) => onChange({ target: { name: field.name, value: zip } })}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function collectNewContactLocalPayload(formData, cardStatusDraft, cardCommentsDraft, cardDateDraft, contactSid = "new") {
  const sid = String(contactSid || "new");
  const payload = { ...EMPTY_NEW_CONTACT_FORM };
  if (formData && typeof formData === "object") {
    for (const [key, value] of Object.entries(formData)) {
      if (key === "savedAt" || key === "sid") continue;
      payload[key] = value ?? "";
    }
  }
  const cardStatus = cardStatusDraft?.get?.(sid);
  const cardComments = cardCommentsDraft?.get?.(sid);
  const cardDate = cardDateDraft?.get?.(sid);
  if (!String(payload.customerStatus || "").trim() && cardStatus != null) payload.customerStatus = cardStatus;
  if (!String(payload.comments || "").trim() && cardComments != null) payload.comments = cardComments;
  if (!String(payload.dateContactCustomer || "").trim() && cardDate != null) payload.dateContactCustomer = cardDate;
  return payload;
}

function countFilledNewContactFields(data) {
  if (!data || typeof data !== "object") return 0;
  return Object.entries(data).filter(([key, value]) => {
    if (key === "savedAt" || key === "sid") return false;
    const text = String(value ?? "").trim();
    if (!text) return false;
    if (key === "statusStage" && text === "Nowy") return false;
    if (key === "dateContactCustomer") return false;
    return true;
  }).length;
}

function collectVisibleNewContactInputs(contactSid = "new") {
  try {
    const sid = String(contactSid || "new");
    const root = document.querySelector(`[data-contact-sid="${sid}"]`);
    if (!root) return {};
    const out = {};
    root.querySelectorAll("input[name], select[name], textarea[name]").forEach((el) => {
      const name = el.getAttribute("name");
      if (!name) return;
      const type = String(el.type || "").toLowerCase();
      if (type === "button" || type === "submit" || type === "checkbox" || type === "radio" || type === "file") return;
      out[name] = el.value ?? "";
    });
    return out;
  } catch {
    return {};
  }
}

function shouldWriteNewContactDraft(payload) {
  if (!newContactDraftHasContent(payload)) return false;
  const stored = readNewContactDraft();
  if (!stored) return true;
  const incomingCount = countFilledNewContactFields(payload);
  const storedCount = countFilledNewContactFields(stored);
  if (incomingCount === 0 && storedCount > 0) return false;
  return true;
}

function readNewContactDraft() {
  try {
    const raw = localStorage.getItem(NEW_CONTACT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeNewContactDraft(data) {
  try {
    localStorage.setItem(NEW_CONTACT_DRAFT_KEY, JSON.stringify({
      ...data,
      savedAt: Date.now(),
    }));
    return true;
  } catch {
    return false;
  }
}

function clearNewContactDraftStorage() {
  try {
    localStorage.removeItem(NEW_CONTACT_DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

function pickNewContactFormSnapshot(stored) {
  if (!stored || typeof stored !== "object") return {};
  const skip = new Set(["savedAt", "sid"]);
  const out = {};
  for (const [key, value] of Object.entries(stored)) {
    if (skip.has(key) || value == null) continue;
    out[key] = value;
  }
  return out;
}

function newContactDraftHasContent(data) {
  if (!data || typeof data !== "object") return false;
  return Object.entries(data).some(([key, value]) => {
    if (key === "savedAt" || key === "sid") return false;
    const text = String(value ?? "").trim();
    if (!text) return false;
    if (key === "statusStage" && text === "Nowy") return false;
    if (key === "dateContactCustomer") return false;
    return true;
  });
}

function newContactDraftPreview(stored) {
  if (!stored || typeof stored !== "object") return "szkic";
  const name = [stored.name_first, stored.name_last].filter(Boolean).join(" ").trim();
  if (name) return name;
  if (String(stored.city || "").trim()) return String(stored.city).trim();
  if (String(stored.phone || "").trim()) return String(stored.phone).trim();
  if (String(stored.email || "").trim()) return String(stored.email).trim();
  if (String(stored.comments || "").trim()) return "z komentarzem";
  return "szkic";
}

function energyDateTimeParam(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const datetimeMatch = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (datetimeMatch) return `${datetimeMatch[1]}T${datetimeMatch[2]}`;
  const dateMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) return dateMatch[1];
  return s;
}

function setOptionalSearchParam(url, key, value) {
  const s = String(value || "").trim();
  if (s) url.searchParams.set(key, s);
}

/** Energy measurements page from compensation meter serial + dates. */
function buildEnergyMeasurementsUrl({
  meterSerial,
  startDate,
  stopDate,
  compensationStreet,
  compensationBuilding,
  compensationZipCode,
  compensationCity,
  email,
  phone,
}) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("page", "energy");
  url.searchParams.set("meter_serial", String(meterSerial).trim());
  const from = energyDateTimeParam(startDate);
  const to = energyDateTimeParam(stopDate);
  if (from) url.searchParams.set("from", from);
  if (to) url.searchParams.set("to", to);
  setOptionalSearchParam(url, "comp_street", compensationStreet);
  setOptionalSearchParam(url, "comp_building", compensationBuilding);
  setOptionalSearchParam(url, "comp_zip", compensationZipCode);
  setOptionalSearchParam(url, "comp_city", compensationCity);
  setOptionalSearchParam(url, "crm_mail", email);
  setOptionalSearchParam(url, "crm_phone", phone);
  return url.toString();
}

function openEnergyMeasurements(opts) {
  const serial = String(opts?.meterSerial || "").trim();
  if (!serial) {
    window.alert("Uzupełnij licznik serial pomiarowy, żeby zobaczyć pomiary.");
    return;
  }
  window.open(buildEnergyMeasurementsUrl({ ...opts, meterSerial: serial }), "_blank", "noopener,noreferrer");
}

function formatEnergyDeviceLatestAt(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const d = new Date(s.includes("T") || s.includes("-") ? s.replace(" ", "T") : s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pl-PL");
}

function joinStreetAndBuilding(street, building) {
  const a = String(street || "").trim();
  const b = String(building || "").trim();
  if (!a) return b;
  if (!b) return a;
  if (a.includes(b)) return a;
  return `${a} ${b}`;
}

/** Kwota z pola karty: "2 550 zł netto" → 2550 */
function parsePlnAmount(raw) {
  const s = String(raw || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s/g, "")
    .replace(/zł.*$/i, "")
    .replace(",", ".");
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return 0;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : 0;
}

function formatPlnNetto(n) {
  return `${Math.round(n).toLocaleString("pl-PL")} zł netto`;
}

function yearlyReactivePowerCostFromMonthly(monthlyRaw) {
  const monthly = parsePlnAmount(monthlyRaw);
  return monthly > 0 ? formatPlnNetto(monthly * 12) : "";
}

function investmentPaybackMonths(priceRaw, monthlyRaw) {
  const price = parsePlnAmount(priceRaw);
  const monthly = parsePlnAmount(monthlyRaw);
  if (price <= 0 || monthly <= 0) return "";
  return String(Math.max(1, Math.ceil(price / monthly)));
}

const CARD_FORM_AI_LABELS = {
  name_first: "Imię",
  name_last: "Nazwisko",
  email: "Email",
  phone: "Telefon",
  city: "Miasto",
  streetBuildingNumber: "Ulica i numer",
  zipCode: "Kod pocztowy",
  companyTaxNumber: "NIP",
  companyName: "Nazwa firmy",
  companyStreet: "Ulica i numer firmy",
  companyZipCode: "Kod pocztowy firmy",
  companyCity: "Miasto firmy",
  compensationStreet: "Ulica i numer kompensacji",
  compensationZipCode: "Kod pocztowy kompensacji",
  compensationCity: "Miasto kompensacji",
  inspectionPointName: "Nazwa punktu przeglądu",
  inspectionPointStreet: "Ulica i numer punktu przeglądu",
  inspectionPointZipCode: "Kod pocztowy punktu przeglądu",
  inspectionPointCity: "Miasto punktu przeglądu",
  inspectionPointFirstName: "Imię punktu przeglądu 1",
  inspectionPointLastName: "Nazwisko punktu przeglądu 1",
  inspectionPointPhone: "Telefon punktu przeglądu 1",
  inspectionPointEmail: "Email punktu przeglądu 1",
  inspectionPoint2Name: "Nazwa punktu przeglądu 2",
  inspectionPoint2Street: "Ulica i numer punktu przeglądu 2",
  inspectionPoint2ZipCode: "Kod pocztowy punktu przeglądu 2",
  inspectionPoint2City: "Miasto punktu przeglądu 2",
  inspectionPoint2FirstName: "Imię punktu przeglądu 2",
  inspectionPoint2LastName: "Nazwisko punktu przeglądu 2",
  inspectionPoint2Phone: "Telefon punktu przeglądu 2",
  inspectionPoint2Email: "Email punktu przeglądu 2",
  inspectionPoint3Name: "Nazwa punktu przeglądu 3",
  inspectionPoint3Street: "Ulica i numer punktu przeglądu 3",
  inspectionPoint3ZipCode: "Kod pocztowy punktu przeglądu 3",
  inspectionPoint3City: "Miasto punktu przeglądu 3",
  inspectionPoint3FirstName: "Imię punktu przeglądu 3",
  inspectionPoint3LastName: "Nazwisko punktu przeglądu 3",
  inspectionPoint3Phone: "Telefon punktu przeglądu 3",
  inspectionPoint3Email: "Email punktu przeglądu 3",
  inspectionPoint2EarthingSystemType: "Typ uziemienia sieci przeglądu 2",
  inspectionPoint2HasPhotovoltaics: "Fotowoltaika przeglądu 2",
  inspectionPoint2TypeOfBuilding: "Typ budynku przeglądu 2",
  inspectionPoint2NumberOfStoreys: "Liczba kondygnacji przeglądu 2",
  inspectionPoint2SquareMetersOfTheBuilding: "Powierzchnia budynku przeglądu 2",
  inspectionPoint2PriceForElectricalInspection: "Cena przeglądu 2",
  inspectionPoint2ElectricalInspectionDate: "Data przeglądu 2",
  inspectionPoint2ElectricalInspectionTime: "Czas przeglądu 2",
  inspectionPoint2PriceForAdditionalElectricalServices: "Cena dodatkowych usług przeglądu 2",
  inspectionPoint2AdditionalElectricalServiceTime: "Czas dodatkowych usług przeglądu 2",
  inspectionPoint3EarthingSystemType: "Typ uziemienia sieci przeglądu 3",
  inspectionPoint3HasPhotovoltaics: "Fotowoltaika przeglądu 3",
  inspectionPoint3TypeOfBuilding: "Typ budynku przeglądu 3",
  inspectionPoint3NumberOfStoreys: "Liczba kondygnacji przeglądu 3",
  inspectionPoint3SquareMetersOfTheBuilding: "Powierzchnia budynku przeglądu 3",
  inspectionPoint3PriceForElectricalInspection: "Cena przeglądu 3",
  inspectionPoint3ElectricalInspectionDate: "Data przeglądu 3",
  inspectionPoint3ElectricalInspectionTime: "Czas przeglądu 3",
  inspectionPoint3PriceForAdditionalElectricalServices: "Cena dodatkowych usług przeglądu 3",
  inspectionPoint3AdditionalElectricalServiceTime: "Czas dodatkowych usług przeglądu 3",
  networkMeasurementStartDate: "Data startu pomiaru sieci",
  networkMeasurementStopDate: "Data końca pomiaru sieci",
  measurementMeterSerialNumber: "Licznik serial pomiarowy",
  customerStatus: "Status klienta",
  dateContactCustomer: "Data kontaktu",
  comments: "Komentarz z karty",
  selectedElectricalService: "Usługa elektryczna",
  selectedCashLessPaymentService: "Płatność bezgotówkowa",
  selectedPowerCompensationService: "Usługa kompensacji mocy",
  selectedTrainingService: "Szkolenie",
  placeRecommendedTerminal: "Źródło pozyskania",
  selectedOptionCompanyOfTerminal: "Firma terminala",
  statusStage: "Etap",
  earthingSystemType: "Typ sieci / uziemienia",
  selectedHasPhotovoltaics: "Fotowoltaika",
  selectedTypeOfBuilding: "Typ budynku",
  selectedNumberOfStoreys: "Liczba kondygnacji",
  selectednumberofsquaremetersofthebuilding: "Powierzchnia budynku m2",
  priceForElectricalInspection: "Cena przeglądu elektrycznego",
  electricalInspectionDate1: "Data przeglądu",
  electricalInspectiontime: "Czas przeglądu",
  priceForadditionalElectricalServices: "Cena dodatkowych usług elektrycznych",
  additionalelectricalservicetime: "Czas dodatkowych usług",
  reactivePowerCompensationPrice: "Cena usługi kompensacji mocy (z pola na karcie)",
  averageMonthlyReactivePowerCost: "Średni miesięczny koszt mocy biernej",
  compensationInvestmentPaybackMonths: "Okres zwrotu inwestycji kompensacji (miesiące)",
  idCompensatorLopi: "ID kompensatora Lopi",
  serialNumberCompensatorLopi: "Serial kompensatora Lopi",
  selectedStatusSentOffer: "Status wysłania oferty",
  selectedStatusOpenOffer: "Status otwarcia oferty",
};

function formatConfirmFieldValue(key, value) {
  const s = value == null ? "" : String(value).trim();
  if (!s) return "";
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (m) return `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}`;
  const dOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dOnly && /date|Date/.test(key)) return `${dOnly[3]}.${dOnly[2]}.${dOnly[1]}`;
  return s;
}

function buildNewContactConfirmLines(formData) {
  const lines = [];
  const seen = new Set();
  const keys = [...Object.keys(EMPTY_NEW_CONTACT_FORM), ...Object.keys(formData || {})];
  for (const key of keys) {
    if (seen.has(key) || key === "sid" || key === "savedAt") continue;
    seen.add(key);
    const value = formatConfirmFieldValue(key, formData?.[key]);
    if (!value) continue;
    lines.push(`${CARD_FORM_AI_LABELS[key] || key}: ${value}`);
  }
  return lines;
}

function cardFormToAiProfile(data) {
  const out = {};
  if (!data || typeof data !== "object") return out;
  for (const [key, value] of Object.entries(data)) {
    if (key === "sid") continue;
    const s = value == null ? "" : String(value).trim();
    if (s === "") continue;
    out[CARD_FORM_AI_LABELS[key] || key] = s;
  }
  const yearly = yearlyReactivePowerCostFromMonthly(data.averageMonthlyReactivePowerCost);
  const months = investmentPaybackMonths(
    data.reactivePowerCompensationPrice,
    data.averageMonthlyReactivePowerCost
  );
  if (yearly) out["Koszt mocy biernej w skali roku"] = yearly;
  if (months) out["Szacowany okres zwrotu inwestycji (miesiące)"] = months;
  return out;
}

function energyMeterSelectOptions(devices, selectedSerial) {
  const bySerial = new Map();
  for (const device of devices || []) {
    const serial = String(device?.meter_serial || "").trim();
    if (!serial) continue;
    const prev = bySerial.get(serial);
    const latestAt = Date.parse(device?.latest_measured_at || "") || 0;
    if (!prev || latestAt >= prev.latestAt) {
      bySerial.set(serial, {
        serial,
        latestAt,
        latestLabel: formatEnergyDeviceLatestAt(device?.latest_measured_at),
      });
    }
  }
  const options = [...bySerial.values()].sort((a, b) => b.latestAt - a.latestAt);
  const current = String(selectedSerial || "").trim();
  if (current && !bySerial.has(current)) {
    options.unshift({ serial: current, latestAt: 0, latestLabel: "" });
  }
  return options;
}

function closeNearestSampleCall(event) {
  event.preventDefault();
  event.stopPropagation();
  const box =
    event.currentTarget.closest("details.contact-sample-call") ||
    event.currentTarget.closest("details.edit-section--follow");
  if (box) box.open = false;
}

function reservationGapInputName(sourceKind, pointId, label) {
  if (sourceKind === "inspection") {
    const area = getInspectionPointArea(pointId);
    const map = {
      "Imię": area.firstNameKey,
      "Nazwisko": area.lastNameKey,
      "Email": area.emailKey,
      "Miasto": area.cityKey,
      "Ulica i numer": area.streetKey,
      "Kod pocztowy": area.zipKey,
    };
    return map[label] || "";
  }
  if (sourceKind === "compensation") {
    const map = {
      "Imię": "name_first",
      "Nazwisko": "name_last",
      "Email": "email",
      "Miasto": "compensationCity",
      "Ulica i numer": "compensationStreet",
      "Kod pocztowy": "compensationZipCode",
    };
    return map[label] || "";
  }
  const map = {
    "Imię": "name_first",
    "Nazwisko": "name_last",
    "Email": "email",
    "Miasto": "city",
    "Ulica i numer": "streetBuildingNumber",
    "Kod pocztowy": "zipCode",
  };
  return map[label] || "";
}

function reservationGapMessage(source, missingLabels) {
  const onlyName = missingLabels.length === 1 && missingLabels[0] === "Imię";
  if (onlyName) {
    return source.kind === "inspection"
      ? `Brak imienia w ${source.title}. Wypełnij imię w zaznaczonym przeglądzie.`
      : "Brak imienia. Wypełnij pole 'Imię' w formularzu lub sprawdź dane kontaktu.";
  }
  const where =
    source.kind === "inspection"
      ? source.title
      : source.kind === "compensation"
        ? "kompensacji (osoba z karty głównej, adres z kompensacji)"
        : "karcie głównej";
  return `Brak wymaganych danych w ${where}:\n\n${missingLabels.join("\n")}\n\nWypełnij te pola w zaznaczonym bloku przed rezerwacją spotkania.`;
}

function waitForNextPaint() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

function focusReservationGapInCard(card, sourceKind, pointId, missingLabels) {
  if (!card) return;
  const point =
    sourceKind === "compensation"
      ? "compensation"
      : sourceKind === "inspection"
        ? String(pointId)
        : "contact";
  const fieldNames = missingLabels
    .map((label) => reservationGapInputName(sourceKind, pointId, label))
    .filter(Boolean);
  const personMissing = fieldNames.some((name) =>
    name === "name_first" || name === "name_last" || name === "email" ||
    name === "city" || name === "streetBuildingNumber" || name === "zipCode"
  );
  if (sourceKind === "inspection") {
    openCardFollowSection(card, "inspection");
  } else if (sourceKind === "compensation") {
    if (personMissing) {
      const fold = card.querySelector("details.edit-contact-fold");
      if (fold) fold.open = true;
    }
    openCardFollowSection(card, "compensation");
  } else {
    const fold = card.querySelector("details.edit-contact-fold");
    if (fold) fold.open = true;
  }
  const input = fieldNames
    .map((name) => card.querySelector(`[name="${name}"]`))
    .find((el) => el && !String(el.value || "").trim());
  const target = input
    || card.querySelector(`[data-point="${point}"]`)
    || card.querySelector(".contact-card-expanded");
  if (target && typeof target.scrollIntoView === "function") {
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  if (input && typeof input.focus === "function") {
    input.focus({ preventScroll: true });
  }
}

function openCardFollowSection(card, panel) {
  if (!card) return false;
  const calendar = card.querySelector(".contact-calendar-panel");
  const sample = card.querySelector(
    ".contact-sample-call:not(.contact-calendar-panel)",
  );
  const inspection = card.querySelector('[data-follow-section="przeglad"], [data-section="przeglad"]');
  const compensation = card.querySelector('[data-section="kompensacja"]');
  if (calendar) calendar.open = panel === "calendar";
  if (sample) sample.open = panel === "sample";
  if (inspection) inspection.open = panel === "inspection";
  if (compensation) compensation.open = panel === "compensation";
  const target =
    panel === "calendar"
      ? calendar
      : panel === "sample"
        ? sample
        : panel === "compensation"
          ? compensation
          : inspection;
  if (!target) return false;
  target.open = true;
  const fold = target.closest("details.edit-contact-fold");
  if (fold) fold.open = true;
  target.scrollIntoView({ block: "start", behavior: "smooth" });
  return true;
}

function openContactFollowPanel(event, panel) {
  event.stopPropagation();
  openCardFollowSection(event.currentTarget.closest(".contact-card"), panel);
}

function SampleCallCloseButton({ onClose, children }) {
  return (
    <button
      type="button"
      className="contact-sample-call__close-fab"
      onClick={(e) => {
        closeNearestSampleCall(e);
        onClose?.();
      }}
    >
      {children || "Zwiń okienko"}
    </button>
  );
}

/** Listy Netsendo – usunięcie powiązania subskrybent–lista (`delete_for_list_subscriber.php`, jak w crm.php). */
const MAILING_LIST_REMOVE_OPTIONS = [
  { mlid: 308, label: "OFERTA PRZEGLĄD ELEKTRYCZNY (308)" },
  { mlid: 309, label: "PO PRZEGLĄDZIE ELEKTRYCZNYM (309)" },
  { mlid: 311, label: "PROŚBA O FAKTURĘ PRAD (311)" },
  { mlid: 312, label: "OFERTA KOMPENSACJA MOCY BIERNEJ (312)" },
];

/** Lista Netsendo po wysłaniu oferty kompensacji mocy biernej (subscribe.php). */
const REACTIVE_POWER_OFFER_LIST = {
  mlid: "312",
  token: "e89c7f9ba5e38955ede3b4d81a018ec14ba8bb0b",
  fields122: "OFERTA KOMPENSACJA MOCY BIERNEJ",
  label: "Oferta kompensacji mocy biernej",
};

function isReactivePowerCompensationSubject(subject) {
  return isReactivePowerCompensationMail({ subject });
}

/** Temat lub nazwa/id szablonu wskazuje ofertę kompensacji mocy biernej. */
function isReactivePowerCompensationMail({ subject, templateName, templateId } = {}) {
  const norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  const parts = [subject, templateName, templateId].map(norm).filter(Boolean);
  const blob = parts.join(" | ");
  if (!blob) return false;
  if (blob.includes("kompensacja mocy biernej")) return true;
  return blob.includes("kompensacja") && blob.includes("mocy biernej");
}

/** NIP w URL / wyszukiwaniu: same cyfry (bez PL, spacji, myślników). */
function normalizeNipDigits(nip) {
  return String(nip || "").replace(/\D/g, "");
}

/** Uzupełnia parametry karty leada w URL (mail/phone zostają jak były, jeśli brak; nip/sid zawsze sync). */
function applyLeadCardUrlParams(params, contact) {
  if (!params || !contact) return params;
  if (contact.email) params.set("mail", String(contact.email).trim());
  if (contact.phone) params.set("phone", String(contact.phone).trim());
  const sid = contact.sid != null && contact.sid !== "" ? String(contact.sid).trim() : "";
  if (sid && sid !== "new") params.set("sid", sid);
  else params.delete("sid");
  const nipDigits = normalizeNipDigits(contact.field_value_120);
  if (nipDigits) params.set("nip", nipDigits);
  else params.delete("nip");
  return params;
}

/** Link do karty w Panelu Leadów (React) – ten sam wzorzec co google_contacts_upsert.php. */
function buildCrmReactLeadsLink(email, sid, opts = {}) {
  const e = String(email || "").trim();
  const s = sid != null && sid !== "" ? String(sid).trim() : "";
  const nameFirst = String(opts.name_first || opts.nameFirst || opts.fname || "").trim();
  const nameLast = String(opts.name_last || opts.nameLast || opts.lname || "").trim();
  const city = String(opts.city || "").trim();
  const street = String(opts.street || opts.streetBuildingNumber || "").trim();
  const zip = String(opts.zip || opts.zipCode || "").trim();
  const nipDigits = normalizeNipDigits(opts.nip || opts.companyTaxNumber || opts.field_value_120);
  const parts = [];
  if (e) parts.push(`mail=${encodeURIComponent(e)}`);
  if (s) parts.push(`sid=${encodeURIComponent(s)}`);
  if (nipDigits) parts.push(`nip=${encodeURIComponent(nipDigits)}`);
  if (nameFirst) parts.push(`fname=${encodeURIComponent(nameFirst)}`);
  if (nameLast) parts.push(`lname=${encodeURIComponent(nameLast)}`);
  if (city) parts.push(`city=${encodeURIComponent(city)}`);
  if (street) parts.push(`street=${encodeURIComponent(street)}`);
  if (zip) parts.push(`zip=${encodeURIComponent(zip)}`);
  if (parts.length === 0) return "";
  return `https://terminal.terminaleservice.pl/crm-react/?page=leads&${parts.join("&")}`;
}

/** Odległość od firmy (Jankowice 43-215) – dopiero po rozwinięciu karty (enabled). */
function ContactCompanyDistance({ city, zip, street, enabled = false }) {
  const [label, setLabel] = useState(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const c = String(city || "").trim();
    if (!c) {
      return;
    }
    let cancelled = false;
    getDistanceFromCompany({
      city: c,
      zip: String(zip || "").trim(),
      street: String(street || "").trim(),
    }).then((res) => {
      if (cancelled || !res?.ok || res.km == null) return;
      const modeHint = res.mode === "driving" ? "" : " (w linii prostej)";
      setLabel(`${res.km} km od firmy${modeHint}`);
    });
    return () => {
      cancelled = true;
    };
  }, [city, zip, street, enabled]);

  if (!enabled || !label) return null;
  return <div className="contact-distance">{label}</div>;
}

/** Podpowiedź kodu pocztowego, gdy miasto jest, a kod pusty. */
function isBlankZip(zipCode) {
  const s = String(zipCode || "").trim();
  return !s || s === "00-000" || s === "00000";
}

function SuggestedZipHint({ city, street, zipCode, onApply }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const c = String(city || "").trim();
    if (!c || !isBlankZip(zipCode)) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setItems([]);
    const t = window.setTimeout(() => {
      suggestZipByCity({
        city: c,
        street: String(street || "").trim(),
      }).then((res) => {
        if (cancelled) return;
        setLoading(false);
        if (res?.ok && Array.isArray(res.items) && res.items.length > 0) {
          setItems(res.items);
        } else {
          setItems([]);
        }
      });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [city, street, zipCode]);

  if (!isBlankZip(zipCode) || !String(city || "").trim()) return null;
  if (loading) {
    return (
      <div className="zip-suggest-hint" style={{ marginTop: 4, fontSize: 12, color: "#64748b" }}>
        Szukam kodów pocztowych…
      </div>
    );
  }
  if (!items.length) return null;
  const many = items.length > 1;
  return (
    <div className="zip-suggest-hint" style={{ marginTop: 4, fontSize: 12, color: "#475569" }}>
      {many ? `Sugerowane kody (${items.length}):` : "Sugerowany kod to"}
      <span style={{ display: "flex", flexWrap: "wrap", gap: "6px 10px", marginTop: many ? 4 : 0 }}>
        {items.map((row) => (
          <button
            key={row.zip + (row.label || "")}
            type="button"
            onClick={() => onApply?.(row.zip)}
            style={{
              border: 0,
              background: "none",
              padding: 0,
              color: "#0b5ed7",
              fontWeight: 700,
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
              textAlign: "left",
            }}
            title={row.label && row.label !== row.zip ? row.label : "Wstaw kod " + row.zip}
          >
            {row.zip}
            {many && row.label && row.label !== row.zip ? (
              <span style={{ fontWeight: 500, color: "#64748b", textDecoration: "none" }}>
                {" "}
                ({row.label})
              </span>
            ) : null}
          </button>
        ))}
      </span>
    </div>
  );
}

function formHasValue(...vals) {
  return vals.some((v) => String(v ?? "").trim() !== "");
}

function confirmSaveIfStageEmpty(statusStage) {
  if (String(statusStage || "").trim()) return true;
  return window.confirm("Etap pusty. Czy zapisać bez ustawienia?");
}

function EditFormSection({ title, filled, hidden, children, follow, sectionId }) {
  if (hidden) return null;
  return (
    <details
      className={follow ? "edit-section edit-section--follow" : "edit-section"}
      data-section={sectionId || undefined}
      data-follow-section={follow ? sectionId : undefined}
      onClick={(e) => e.stopPropagation()}
    >
      <summary className="edit-section__summary">
        <span className="edit-section__title">{title}</span>
        {filled ? <span className="edit-section__badge">wypełnione</span> : null}
        {follow ? <span className="contact-sample-call__fold">Zwiń</span> : null}
      </summary>
      {follow ? <SampleCallCloseButton /> : null}
      <div className="edit-section__grid">{children}</div>
    </details>
  );
}

export default function LeadsPage() {
  const params = new URLSearchParams(window.location.search);
  const emailParam = params.get("mail") || params.get("email") || "";
  const phoneParam = params.get("phone") || "";
  const sidParam = params.get("sid") || "";
  const nipParam = normalizeNipDigits(params.get("nip") || "");
  const openNewFromUrl = params.get("new") === "1";

  const [leadsAuthConfigured, setLeadsAuthConfigured] = useState(null);
  const [leadsUnlocked, setLeadsUnlocked] = useState(() => {
    try {
      syncLeadsAuthPasswordFromStorage();
      return isLeadsPageUnlocked();
    } catch {
      return false;
    }
  });
  const [leadsPasswordInput, setLeadsPasswordInput] = useState("");
  const [leadsEmailInput, setLeadsEmailInput] = useState("");
  const [leadsPasswordError, setLeadsPasswordError] = useState("");
  const [leadsAuthChecking, setLeadsAuthChecking] = useState(true);
  const [crmUser, setCrmUser] = useState(() => getLeadsAuthUser());

  const [energyDevices, setEnergyDevices] = useState([]);
  const [energyDevicesLoading, setEnergyDevicesLoading] = useState(false);

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreContacts, setHasMoreContacts] = useState(false);
  const [contactsNextOffset, setContactsNextOffset] = useState(0);
  const [stageStatsRemote, setStageStatsRemote] = useState(null); // { total, by_stage } | null
  const [stageStatsLoading, setStageStatsLoading] = useState(false);
  const contactsAbortRef = useRef(null);
  const contactsRequestIdRef = useRef(0);
  const stageStatsAbortRef = useRef(null);
  const stageStatsRequestIdRef = useRef(0);
  const verifiedAbortRef = useRef(null);
  const verifiedRequestIdRef = useRef(0);
  const [error, setError] = useState("");
  const [editingContact, setEditingContact] = useState(null);
  const [saving, setSaving] = useState(false);
  const [gusLoading, setGusLoading] = useState(false);
  const [saveBtnLocalStoreMsg, setSaveBtnLocalStoreMsg] = useState(false);
  const saveBtnLocalStoreTimerRef = useRef(null);
  const [message, setMessage] = useState("");
  const [expandedContactSid, setExpandedContactSid] = useState(null);
  const [primaryContactSid, setPrimaryContactSid] = useState(null); // Kontakt z mailem w URL - zawsze na górze
  const [newContactDraft, setNewContactDraft] = useState(null); // Dane z URL – formularz do dodania (nie zapisano)
  const [localNewContactDraft, setLocalNewContactDraft] = useState(() => {
    const stored = readNewContactDraft();
    return newContactDraftHasContent(stored) ? stored : null;
  });
  const [verifyEmailInput, setVerifyEmailInput] = useState(""); // Mail do weryfikacji przed otwarciem karty nowego kontaktu
  const [verifyPhoneInput, setVerifyPhoneInput] = useState(""); // Telefon do weryfikacji
  const [verifyNipInput, setVerifyNipInput] = useState(""); // NIP do weryfikacji
  const [verifyEmailStatus, setVerifyEmailStatus] = useState(null); // { found: contacts[] } po weryfikacji
  const [verifyEmailLoading, setVerifyEmailLoading] = useState(false);
  const newContactDraftRef = useRef(null);
  const [foundRelatedContacts, setFoundRelatedContacts] = useState(null); // Powiązane kontakty po wyszukaniu (email/phone)
  const [nipSiblingContacts, setNipSiblingContacts] = useState([]); // Inne kontakty z tym samym NIP (bez otwartej karty)
  const [nipSiblingsLoading, setNipSiblingsLoading] = useState(false);
  const nipSiblingsRequestIdRef = useRef(0);
  const contactsRef = useRef(contacts);
  contactsRef.current = contacts;
  const [verifiedReportsMap, setVerifiedReportsMap] = useState(new Map()); // Map<contactSid, reports[]>
  const [loadingReports, setLoadingReports] = useState(false); // Czy raporty są w trakcie ładowania
  const [loadingReportsForSids, setLoadingReportsForSids] = useState(() => new Set()); // Które kontakty mają raporty w trakcie ładowania (spinner tylko na tych kartach)
  const [summaryMap, setSummaryMap] = useState(() => new Map()); // Map<contactSid, { text?, loading?, error? }>
  /** Embedded Centralka overlay (stay on Leads). */
  const [centralkaEmbedContact, setCentralkaEmbedContact] = useState(null);
  const [activityCounts, setActivityCounts] = useState(() => new Map()); // Map<sid, { calls, sent, received, color? }>
  const [objectionTrainingOpen, setObjectionTrainingOpen] = useState(false);
  const activityRequestedRef = useRef(new Set());
  const colorRequestedRef = useRef(new Set());
  // Dane z transkrypcji (centralka) – form_fields do zaakceptowania/odrzucenia per kontakt
  const [centralkaFormFieldsBySid, setCentralkaFormFieldsBySid] = useState(() => new Map()); // Map<sid, { formFields, loading?, error?, hiddenKeys: Set }>
  // Przywróć mailMap z sessionStorage przy starcie (przetrwa odświeżenie strony)
  const [openMailThreads, setOpenMailThreads] = useState(() => new Map()); // Map<contactSid, boolean> - które historie maili są otwarte
  const [mailMap, setMailMap] = useState(() => {
    try {
      if (typeof window === "undefined") return new Map();
      const stored = window.sessionStorage.getItem("leadsMailMap");
      if (!stored) return new Map();
      const parsed = JSON.parse(stored);
      // Konwertuj z obiektu z powrotem na Map
      const map = new Map();
      Object.entries(parsed).forEach(([sid, data]) => {
        // Tylko przywróć dane które mają items (nie przywracaj loading/error states)
        if (data && data.items && Array.isArray(data.items) && data.items.length > 0) {
          map.set(sid, {
            loading: false,
            items: data.items,
            error: null,
          });
        }
      });
      return map;
    } catch {
      return new Map();
    }
  }); // Map<contactSid, { items?, loading?, error? }>
  const [mailCompose, setMailCompose] = useState(null); // { mode, to, subject, body, original?, contact?, files? }
  const [templatesList, setTemplatesList] = useState([]); // Lista szablonów
  const [templateSelectsLoaded, setTemplateSelectsLoaded] = useState(new Set()); // Set<contactSid> - które selecty są już załadowane
  const [calendarOpen, setCalendarOpen] = useState(false); // Czy kalendarz jest otwarty
  const [showCallendaryMap, setShowCallendaryMap] = useState(() => new Map()); // Map<contactSid, boolean> - czy pokazać kalendarz appointments dla danego kontaktu
  const [createdEventMap, setCreatedEventMap] = useState(() => new Map()); // Map<contactSid, {summary, htmlLink, start, end}> - ostatnio utworzone wydarzenie dla kontaktu
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);
  const [creatingReservation, setCreatingReservation] = useState(false); // Czy rezerwacja jest w trakcie tworzenia
  const [creatingDriveFolder, setCreatingDriveFolder] = useState(false);
  const [driveFilesModal, setDriveFilesModal] = useState(null);
  const [selectedDriveTarget, setSelectedDriveTarget] = useState("contact");
  const [mainContactBlockOpen, setMainContactBlockOpen] = useState(false);
  const [editContactFoldOpen, setEditContactFoldOpen] = useState(true);
  const [selectedInspectionPoint, setSelectedInspectionPoint] = useState(1);
  const [revealedInspectionPoints, setRevealedInspectionPoints] = useState({ 2: false, 3: false });
  const [removeFromListMlid, setRemoveFromListMlid] = useState(""); // Wybrana lista do usunięcia subskrybenta z powiązania (netsendo mlid)
  const [removingFromMailingList, setRemovingFromMailingList] = useState(false);
  const [templateAdminOpen, setTemplateAdminOpen] = useState(false); // Czy sekcja zarządzania szablonami jest otwarta
  const [templateAdminData, setTemplateAdminData] = useState({
    id: "",
    name: "",
    to: "{{email}}",
    subject: "",
    body_text: "",
    body_html: "",
    cc: "",
    bcc: "",
    useHtml: false,
  }); // Dane formularza zarządzania szablonami
  const [templateAdminSaving, setTemplateAdminSaving] = useState(false); // Czy zapis jest w trakcie
  const [templatePreviewSaving, setTemplatePreviewSaving] = useState(false); // Zapisz szablon z podglądu
  const [aiDrafting, setAiDrafting] = useState(false);
  const [searchQuery, setSearchQuery] = useState(""); // Wyszukiwanie po treści
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(""); // Wersja z opóźnieniem do zapytań API
  const [leadsDebugInfo, setLeadsDebugInfo] = useState(null); // Ostatnia odpowiedź _debug z API (gdy ?debug=1)
  const [loadingAllMails, setLoadingAllMails] = useState(false); // Czy trwa ładowanie wszystkich maili
  const [analyzeFullData, setAnalyzeFullData] = useState(true); // Checkbox "Pełne dane" przy analizie załączników (jak w crm.php)
  const [analyzingMailKey, setAnalyzingMailKey] = useState(null); // "contactSid-uid" gdy trwa analiza – przycisk pokazuje "Analizuję..."
  const [isAutoUpdatingFilters, setIsAutoUpdatingFilters] = useState(false); // Flaga wskazująca, że filtry są aktualizowane automatycznie
  const [filtersInitialized, setFiltersInitialized] = useState(false); // Flaga wskazująca, że filtry zostały zainicjalizowane z localStorage
  const [todayHits, setTodayHits] = useState([]);
  const [todayHitsBusy, setTodayHitsBusy] = useState(false);
  const [todayHitsPage, setTodayHitsPage] = useState(0);
  const TODAY_HITS_PAGE_SIZE = 10;
  const [todayHitsOpen, setTodayHitsOpen] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const stored = window.localStorage.getItem("leadsTodayAttentionOpen");
      if (stored != null) return JSON.parse(stored) === true;
    } catch (e) {}
    return false;
  });
  const todaySourceRef = useRef({ contacts: [], visibleContacts: [], mailMap: new Map() });
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(() => {
    try {
      if (typeof window === "undefined") return true;
      const stored = window.localStorage.getItem("leadsFiltersPanelOpen");
      if (stored != null) return JSON.parse(stored) === true;
    } catch (e) {}
    return true;
  }); // Panel „Filtry i sortowanie” otwarty/zamknięty – zapis w localStorage
  const [statsPanelOpen, setStatsPanelOpen] = useState(() => {
    try {
      if (typeof window === "undefined") return true;
      const stored = window.localStorage.getItem("leadsStatsPanelOpen");
      if (stored != null) return JSON.parse(stored) === true;
    } catch (e) {}
    return true;
  }); // Panel „Statystyki” otwarty/zamknięty – zapis w localStorage
  const [mailMapUpdateCounter, setMailMapUpdateCounter] = useState(0); // Licznik aktualizacji mailMap - wymusza re-render
  const [cardStatusDraft, setCardStatusDraft] = useState(() => new Map()); // Map<sid, string> – niezapisana wartość statusu klienta na karcie
  const [cardCommentsDraft, setCardCommentsDraft] = useState(() => new Map()); // Map<sid, string> – niezapisany komentarz na karcie
  /** Aktualny tekst komentarza bez setState (dyktowanie) — Zapisz czyta stąd w pierwszej kolejności. */
  const cardCommentsDraftRef = useRef(new Map());
  const [cardDateDraft, setCardDateDraft] = useState(() => new Map()); // Map<sid, string> – niezapisywana data kontaktu na karcie (datetime-local)
  const [cardStageDraft, setCardStageDraft] = useState(() => new Map());
  const [networkCheckStatus, setNetworkCheckStatus] = useState(null);
  const [reservationHighlightSid, setReservationHighlightSid] = useState(null);
  const [reservationGapFields, setReservationGapFields] = useState(null);
  const [reservationKindPrompt, setReservationKindPrompt] = useState(null);
  const reservationKindResolveRef = useRef(null);
  const [reservationLocationPrompt, setReservationLocationPrompt] = useState(null);
  const reservationLocationResolveRef = useRef(null);
  const lastFilledCardSourceRef = useRef({ kind: "contact", pointId: 1 });
  const [statusSavedContactSid, setStatusSavedContactSid] = useState(null); // sid kontaktu, przy którym pokazać "Zapisano" (po zapisie statusu z karty)
  const [attachmentsMap, setAttachmentsMap] = useState(() => {
    // Inicjalizuj z localStorage przy starcie
    try {
      const stored = window.localStorage.getItem('leadsAttachments');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('[LeadsPage] Błąd odczytu localStorage przy inicjalizacji:', e);
    }
    return {};
  }); // Map<SID, boolean> - cache dla has_attachments
  
  // Funkcja pomocnicza do zapisywania has_attachments do localStorage i state
  const saveAttachmentsToLocalStorage = (contactsData) => {
    try {
      const newAttachmentsMap = {};
      if (contactsData && contactsData.by_sid) {
        Object.entries(contactsData.by_sid).forEach(([sid, data]) => {
          if (data && typeof data.has_attachments === 'boolean') {
            newAttachmentsMap[sid] = data.has_attachments;
          }
        });
      }
      window.localStorage.setItem('leadsAttachments', JSON.stringify(newAttachmentsMap));
      setAttachmentsMap(newAttachmentsMap); // Zaktualizuj state (cache)
      const withAttachments = Object.values(newAttachmentsMap).filter(v => v === true).length;
      console.log('[LeadsPage] Zapisano has_attachments do localStorage:', Object.keys(newAttachmentsMap).length, 'kontaktów, z czego', withAttachments, 'ma załączniki');
    } catch (e) {
      console.warn('[LeadsPage] Błąd zapisu do localStorage:', e);
    }
  };
  
  // Funkcja pomocnicza do odczytu has_attachments z cache (state) - szybka, bez localStorage lookup
  const getHasAttachmentsFromLocalStorage = (sid) => {
    return attachmentsMap[sid] === true;
  };

  // Domyślne wartości filtrów
  // Funkcja pomocnicza do uzyskania dzisiejszej daty w formacie YYYY-MM-DD
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Statusy, przy których zapisie ustawiamy datę kontaktu na „jutro” (jak w crm.php hideContactToNextDay)
  const STATUSES_TO_SHIFT_DATE = new Set([
    "Ukryj kontakt do jutra",
    "0% 1 Brak kontaktu",
    "0% 2 Brak kontaktu",
    "0% 3 Brak kontaktu",
    "0% 4 Brak kontaktu",
    "0% 5 Wysłałem SMS",
    "0% 6 Brak kontaktu",
  ]);

  const toDatetimeLocal = (d) => {
    const pad = (n) => String(n).padStart(2, "0");
    const y = d.getFullYear();
    const m = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const h = pad(d.getHours());
    const min = pad(d.getMinutes());
    return `${y}-${m}-${day}T${h}:${min}`;
  };

  /** Parsuje datę z API (np. DD.MM.YYYY HH:mm lub ISO) na Date. */
  const parseContactDate = (raw) => {
    const s = (raw || "").trim();
    if (!s) return null;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d;
    const eu = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    if (eu) {
      const day = parseInt(eu[1], 10);
      const month = parseInt(eu[2], 10) - 1;
      const year = parseInt(eu[3], 10);
      const h = eu[4] != null ? parseInt(eu[4], 10) : 0;
      const min = eu[5] != null ? parseInt(eu[5], 10) : 0;
      return new Date(year, month, day, h, min);
    }
    return null;
  };

  /** Format YYYY-MM-DD dla <input type="date">. */
  const toDateInputValue = (raw) => {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const isoDay = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoDay) return isoDay[1];
    const d = parseContactDate(s);
    if (!d || Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  /** Format YYYY-MM-DDTHH:MM dla <input type="datetime-local">. */
  const toDatetimeLocalInputValue = (raw, endOfDay = false) => {
    const s = String(raw || "").trim();
    if (!s) return "";
    const datetimeMatch = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
    if (datetimeMatch) return `${datetimeMatch[1]}T${datetimeMatch[2]}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      return `${s}T${endOfDay ? "23:59" : "00:00"}`;
    }
    const d = parseContactDate(s);
    if (!d || Number.isNaN(d.getTime())) return "";
    const hasTime = /\d{1,2}:\d{2}/.test(s);
    if (!hasTime) {
      if (endOfDay) d.setHours(23, 59, 0, 0);
      else d.setHours(0, 0, 0, 0);
    }
    return toDatetimeLocal(d);
  };

  /** Adres z parametrów URL (link z Google Contacts / CRM). */
  const parseUrlAddressParams = (searchParams) => ({
    city: (searchParams.get("city") || "").trim(),
    streetBuildingNumber: (searchParams.get("street") || searchParams.get("streetBuildingNumber") || "").trim(),
    zipCode: (searchParams.get("zip") || searchParams.get("zipCode") || "").trim(),
  });

  const phoneWithout48 = (p) => {
    const s = String(p || "").replace(/\s/g, "").replace(/^\+?48/, "");
    return s || (p ?? "");
  };

  /** Link do nowej Centralki z filtrem rozmów + return sid/mail (wiele kart na 1 numer). */
  const buildCentralkaHrefForContact = (contact) =>
    buildCentralkaHrefForContactShared(contact);

  /** Pola formularza nowego kontaktu z parametrów URL. */
  const readCentralkaPrefill = () => {
    try {
      const raw = localStorage.getItem("centralkaFormPrefill");
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const age = Date.now() - Number(parsed.ts || 0);
      if (Number.isFinite(age) && age > 30 * 60 * 1000) {
        localStorage.removeItem("centralkaFormPrefill");
        return {};
      }
      return parsed;
    } catch {
      return {};
    }
  };

  const buildFormFromUrlParams = (searchParams) => {
    const electrical = searchParams.get("selectedElectricalService") || "";
    const powerComp = searchParams.get("selectedPowerCompensationService") || "";
    const address = parseUrlAddressParams(searchParams);
    const prefill = readCentralkaPrefill();
    const dateRaw = searchParams.get("date") || prefill.dateContactCustomer || "";
    return {
      email: searchParams.get("mail") || searchParams.get("email") || prefill.email || "",
      phone: phoneWithout48(searchParams.get("phone") || prefill.phone || ""),
      name_first: searchParams.get("fname") || searchParams.get("name_first") || prefill.name_first || "",
      name_last: searchParams.get("lname") || searchParams.get("name_last") || prefill.name_last || "",
      placeRecommendedTerminal: searchParams.get("a") || prefill.placeRecommendedTerminal || "",
      statusStage:
        searchParams.get("stage") ||
        searchParams.get("statusStage") ||
        prefill.statusStage ||
        prefill.leadStage ||
        "Nowy",
      leadStage:
        searchParams.get("stage") ||
        searchParams.get("leadStage") ||
        prefill.leadStage ||
        prefill.statusStage ||
        "",
      dateContactCustomer: dateRaw
        ? (String(dateRaw).includes("T") ? dateRaw : String(dateRaw).replace(" ", "T"))
        : toDatetimeLocal(new Date()),
      selectedElectricalService: (() => {
        const v = electrical || prefill.selectedElectricalService || "";
        return /elektryczna/i.test(v) ? "Usługa elektryczna" : v;
      })(),
      selectedPowerCompensationService: (() => {
        const v = powerComp || prefill.selectedPowerCompensationService || "";
        return /kompensacj|mocy biernej/i.test(v) ? "Usługa kompensacji mocy" : v;
      })(),
      selectedCashLessPaymentService: searchParams.get("selectedCashLessPaymentService") || "",
      selectedTrainingService: searchParams.get("selectedTrainingService") || "",
      city: address.city || prefill.city || "",
      streetBuildingNumber: address.streetBuildingNumber || prefill.streetBuildingNumber || "",
      zipCode: address.zipCode || prefill.zipCode || "",
      comments: (searchParams.get("comments") || "").trim(),
      selectedTypeOfBuilding: searchParams.get("building") || prefill.selectedTypeOfBuilding || "",
      selectedNumberOfStoreys: searchParams.get("storeys") || prefill.selectedNumberOfStoreys || "",
      selectednumberofsquaremetersofthebuilding: searchParams.get("area") || prefill.selectednumberofsquaremetersofthebuilding || "",
      priceForElectricalInspection: searchParams.get("price") || prefill.priceForElectricalInspection || "",
      selectedHasPhotovoltaics: searchParams.get("pv") || prefill.selectedHasPhotovoltaics || "",
    };
  };

  const buildUpdatePayloadFromUrlForm = (formFromUrl) => ({
    email: formFromUrl.email?.trim() ?? "",
    name_first: formFromUrl.name_first ?? "",
    name_last: formFromUrl.name_last ?? "",
    phone: formFromUrl.phone ?? "",
    city: formFromUrl.city ?? "",
    streetBuildingNumber: formFromUrl.streetBuildingNumber ?? "",
    zipCode: formFromUrl.zipCode ?? "",
    companyTaxNumber: "",
    placeRecommendedTerminal: formFromUrl.placeRecommendedTerminal ?? "",
    selectedOptionCompanyOfTerminal: "",
    selectedElectricalService: formFromUrl.selectedElectricalService ?? "",
    selectedCashLessPaymentService: formFromUrl.selectedCashLessPaymentService ?? "",
    selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService ?? "",
    selectedTrainingService: formFromUrl.selectedTrainingService ?? "",
    statusStage: formFromUrl.statusStage ?? "Nowy",
    customerStatus: "",
    dateContactCustomer: formFromUrl.dateContactCustomer ?? "",
    comments: formFromUrl.comments ?? "",
    selectedStatusSentOffer: "",
    selectedStatusOpenOffer: "",
    earthingSystemType: "",
    selectedHasPhotovoltaics: formFromUrl.selectedHasPhotovoltaics ?? "",
    selectedTypeOfBuilding: formFromUrl.selectedTypeOfBuilding ?? "",
    selectedNumberOfStoreys: formFromUrl.selectedNumberOfStoreys ?? "",
    selectednumberofsquaremetersofthebuilding: formFromUrl.selectednumberofsquaremetersofthebuilding ?? "",
    priceForElectricalInspection: formFromUrl.priceForElectricalInspection ?? "",
    electricalInspectionDate1: "",
    electricalInspectiontime: "",
    priceForadditionalElectricalServices: "",
    additionalelectricalservicetime: "",
    reactivePowerCompensationPrice: "",
    averageMonthlyReactivePowerCost: "",
    compensationInvestmentPaybackMonths: "",
    idCompensatorLopi: "",
    serialNumberCompensatorLopi: "",
  });

  /** Buduje tekst z parametrów URL do wyświetlenia w komunikatach (mail, telefon, fname, usługi itd.). */
  const urlParamsSummary = (searchParams) => {
    const parts = [];
    const mail = searchParams.get("mail") || searchParams.get("email") || "";
    const phone = searchParams.get("phone") || "";
    const fname = searchParams.get("fname") || searchParams.get("name_first") || "";
    const lname = searchParams.get("lname") || searchParams.get("name_last") || "";
    const a = searchParams.get("a") || "";
    const electrical = searchParams.get("selectedElectricalService") || "";
    const powerComp = searchParams.get("selectedPowerCompensationService") || "";
    const cashLess = searchParams.get("selectedCashLessPaymentService") || "";
    const training = searchParams.get("selectedTrainingService") || "";
    const { city, streetBuildingNumber, zipCode } = parseUrlAddressParams(searchParams);
    const comments = (searchParams.get("comments") || "").trim();
    if (mail) parts.push(`mail: ${mail}`);
    if (phone) parts.push(`telefon: ${phone}`);
    if (fname) parts.push(`imię: ${fname}`);
    if (lname) parts.push(`nazwisko: ${lname}`);
    if (a) parts.push(`etap/a: ${a}`);
    if (city) parts.push(`miasto: ${city}`);
    if (streetBuildingNumber) parts.push(`ulica: ${streetBuildingNumber}`);
    if (zipCode) parts.push(`kod: ${zipCode}`);
    if (comments) parts.push(`komentarz: ${comments.length > 40 ? comments.slice(0, 40) + "…" : comments}`);
    if (electrical) parts.push(`usługa elektryczna: ${electrical}`);
    if (powerComp) parts.push(`usługa kompensacji mocy: ${powerComp}`);
    if (cashLess) parts.push(`płatność bezgotówkowa: ${cashLess}`);
    if (training) parts.push(`szkolenie: ${training}`);
    return parts.length ? "\n\nZ URL: " + parts.join(", ") : "";
  };

  const defaultFilters = {
    electrical: "all", // all | with
    powerComp: "all", // all | with
    cashless: "all", // all | with
    offerStatus: "", // field_value_234
    statusStage: "all", // field_value_357 (statusStage)
    hasAttachments: "all", // all | with - kontakty z załącznikami w mailach
    verifiedReports: "all", // all | with - kontakty z raportami zweryfikowanymi
    sortBy: "date_desc", // sid_desc | date_desc | date_asc - domyślnie sortowanie po dacie od najnowszej
    limit: 40, // page size (30–50); „Załaduj więcej” dokłada kolejne strony
    dateFilter: getTodayDateString(), // Data końcowa dla filtra daty kontaktu (od 2000-01-01 do tej daty) - domyślnie dzisiaj
  };

  const clampPageSize = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return 40;
    return Math.min(50, Math.max(10, Math.round(v)));
  };

  // Filters & sorting (z pamięcią w localStorage) – wartości „zastosowane” (używane przy ładowaniu i visibleContacts)
  const [filters, setFilters] = useState(() => {
    try {
      if (typeof window === "undefined") return defaultFilters;
      const stored = window.localStorage.getItem("leadsFilters");
      if (!stored) {
        console.log("[Filters] Brak zapisanych filtrów w localStorage, używam domyślnych");
        return defaultFilters;
      }
      const parsed = JSON.parse(stored);
      const merged = { ...defaultFilters, ...parsed };
      // Migracja: stare limity 990+ → rozsądny page size
      merged.limit = clampPageSize(merged.limit > 50 ? 40 : merged.limit);
      // Jeśli dateFilter jest pusty string, używamy domyślnej wartości (dzisiejsza data)
      if (!merged.dateFilter || merged.dateFilter === "") {
        merged.dateFilter = defaultFilters.dateFilter;
      }
      console.log("[Filters] Przywrócono z localStorage:", merged);
      return merged;
    } catch (e) {
      console.error("[Filters] Błąd przywracania z localStorage:", e);
      return defaultFilters;
    }
  });

  // Draft filtrów – edytowane w formularzu; zastosowanie dopiero po kliknięciu „Załaduj”
  const [filterDraft, setFilterDraft] = useState(() => ({ ...defaultFilters }));
  const filterDraftSyncedRef = useRef(false);
  useEffect(() => {
    if (filtersInitialized && !filterDraftSyncedRef.current) {
      filterDraftSyncedRef.current = true;
      setFilterDraft({ ...filters });
    }
  }, [filtersInitialized, filters]);

  // Form state
  const [formData, setFormData] = useState(() => ({ ...EMPTY_NEW_CONTACT_FORM }));

  const persistLocalNewContactDraft = useCallback((data, options = {}) => {
    const sid = String(options.contactSid || "new");
    const payload = collectNewContactLocalPayload(
      { ...(data || formData), ...collectVisibleNewContactInputs(sid) },
      cardStatusDraft,
      cardCommentsDraft,
      cardDateDraft,
      sid
    );
    if (options.force) {
      if (!newContactDraftHasContent(payload)) return false;
    } else if (!shouldWriteNewContactDraft(payload)) {
      return false;
    }
    writeNewContactDraft(payload);
    setLocalNewContactDraft({ ...payload });
    if (options.onSaveButton !== false) {
      if (saveBtnLocalStoreTimerRef.current) {
        window.clearTimeout(saveBtnLocalStoreTimerRef.current);
      }
      setSaveBtnLocalStoreMsg(true);
      saveBtnLocalStoreTimerRef.current = window.setTimeout(() => {
        setSaveBtnLocalStoreMsg(false);
        saveBtnLocalStoreTimerRef.current = null;
      }, 4000);
    }
    if (options.banner) {
      setMessage("Zapisano do local store.");
      setTimeout(() => setMessage(""), 4000);
    }
    return true;
  }, [formData, cardStatusDraft, cardCommentsDraft, cardDateDraft]);

  const openNewContactDraft = useCallback((prefillEmail = "", prefillPhone = "", prefillNip = "", prefillExtras = {}) => {
    const emailTrimmed = (prefillEmail || "").trim();
    const phoneTrimmed = (prefillPhone || "").trim();
    const nipTrimmed = (prefillNip || "").trim();
    const nameFirstTrimmed = String(prefillExtras.name_first || "").trim();
    const nameLastTrimmed = String(prefillExtras.name_last || "").trim();
    const cityTrimmed = String(prefillExtras.city || "").trim();
    const streetTrimmed = String(prefillExtras.streetBuildingNumber || "").trim();
    const zipTrimmed = String(prefillExtras.zipCode || "").trim();
    const snapshot = pickNewContactFormSnapshot(prefillExtras.formSnapshot);
    const emptyDraft = {
      sid: "new",
      name_first: snapshot.name_first || nameFirstTrimmed,
      name_last: snapshot.name_last || nameLastTrimmed,
      email: snapshot.email || emailTrimmed,
      phone: snapshot.phone || phoneTrimmed,
      placeRecommendedTerminal:
        snapshot.placeRecommendedTerminal ||
        String(prefillExtras.placeRecommendedTerminal || "").trim() ||
        "",
      statusStage:
        snapshot.statusStage ||
        String(prefillExtras.statusStage || prefillExtras.leadStage || "").trim() ||
        "Nowy",
      dateContactCustomer: snapshot.dateContactCustomer || prefillExtras.dateContactCustomer || toDatetimeLocal(new Date()),
      selectedElectricalService:
        snapshot.selectedElectricalService ||
        String(prefillExtras.selectedElectricalService || "").trim() ||
        "",
      selectedPowerCompensationService:
        snapshot.selectedPowerCompensationService ||
        String(prefillExtras.selectedPowerCompensationService || "").trim() ||
        "",
      selectedCashLessPaymentService: snapshot.selectedCashLessPaymentService || "",
      selectedTrainingService: snapshot.selectedTrainingService || "",
    };
    setFormData({
      ...EMPTY_NEW_CONTACT_FORM,
      name_first: nameFirstTrimmed,
      name_last: nameLastTrimmed,
      email: emailTrimmed,
      phone: phoneTrimmed,
      companyTaxNumber: nipTrimmed,
      city: cityTrimmed,
      streetBuildingNumber: streetTrimmed,
      zipCode: zipTrimmed,
      customerStatus: "",
      dateContactCustomer: prefillExtras.dateContactCustomer || toDatetimeLocal(new Date()),
      comments: "",
      selectedElectricalService: String(prefillExtras.selectedElectricalService || "").trim(),
      selectedCashLessPaymentService: "",
      selectedPowerCompensationService: String(prefillExtras.selectedPowerCompensationService || "").trim(),
      selectedTrainingService: "",
      placeRecommendedTerminal: String(prefillExtras.placeRecommendedTerminal || "").trim(),
      statusStage:
        String(prefillExtras.statusStage || prefillExtras.leadStage || "").trim() || "Nowy",
      selectedTypeOfBuilding: prefillExtras.selectedTypeOfBuilding || "",
      selectedNumberOfStoreys: prefillExtras.selectedNumberOfStoreys || "",
      selectednumberofsquaremetersofthebuilding: prefillExtras.selectednumberofsquaremetersofthebuilding || "",
      priceForElectricalInspection: prefillExtras.priceForElectricalInspection || "",
      selectedHasPhotovoltaics: prefillExtras.selectedHasPhotovoltaics || "",
      ...snapshot,
    });
    setCardStatusDraft((prev) => {
      const next = new Map(prev);
      const status = String(snapshot.customerStatus || "").trim();
      if (status) next.set("new", status);
      else next.delete("new");
      return next;
    });
    setCardCommentsDraft((prev) => {
      const next = new Map(prev);
      if (Object.prototype.hasOwnProperty.call(snapshot, "comments")) next.set("new", snapshot.comments ?? "");
      else next.delete("new");
      return next;
    });
    setCardDateDraft((prev) => {
      const next = new Map(prev);
      const date = snapshot.dateContactCustomer || prefillExtras.dateContactCustomer || "";
      if (date) next.set("new", date);
      else next.delete("new");
      return next;
    });
    setNewContactDraft(emptyDraft);
    setEditingContact(emptyDraft);
    setExpandedContactSid("new");
    setShowCallendaryMap((prev) => {
      const next = new Map(prev);
      next.set("new", true);
      return next;
    });
    setFoundRelatedContacts(null);
  }, []);

  const fillExistingContactFromLocalStore = useCallback((contactSid) => {
    const stored = readNewContactDraft();
    if (!newContactDraftHasContent(stored)) {
      setLocalNewContactDraft(null);
      setMessage("Brak zapisanego szkicu w local store.");
      setTimeout(() => setMessage(""), 3000);
      return false;
    }
    const snapshot = pickNewContactFormSnapshot(stored);
    setFormData((prev) => {
      const next = { ...prev };
      for (const [key, value] of Object.entries(snapshot)) {
        const text = String(value ?? "").trim();
        if (!text) continue;
        if (key === "statusStage" && text === "Nowy") continue;
        next[key] = value;
      }
      return next;
    });
    const sid = String(contactSid || "");
    if (sid && sid !== "new") {
      if (String(snapshot.customerStatus || "").trim()) {
        setCardStatusDraft((prev) => {
          const next = new Map(prev);
          next.set(sid, snapshot.customerStatus);
          return next;
        });
      }
      if (Object.prototype.hasOwnProperty.call(snapshot, "comments")) {
        setCardCommentsDraft((prev) => {
          const next = new Map(prev);
          next.set(sid, snapshot.comments ?? "");
          return next;
        });
      }
      if (String(snapshot.dateContactCustomer || "").trim()) {
        setCardDateDraft((prev) => {
          const next = new Map(prev);
          next.set(sid, snapshot.dateContactCustomer);
          return next;
        });
      }
    }
    setLocalNewContactDraft(stored);
    setMessage("Wypełniono inputy z local store.");
    setTimeout(() => setMessage(""), 4000);
    return true;
  }, []);

  const restoreNewContactDraftFromLocal = useCallback(() => {
    const stored = readNewContactDraft();
    if (!newContactDraftHasContent(stored)) {
      setLocalNewContactDraft(null);
      setMessage("Brak zapisanego szkicu w local store.");
      setTimeout(() => setMessage(""), 3000);
      return;
    }
    openNewContactDraft(stored.email || "", stored.phone || "", stored.companyTaxNumber || "", {
      name_first: stored.name_first,
      name_last: stored.name_last,
      city: stored.city,
      streetBuildingNumber: stored.streetBuildingNumber,
      zipCode: stored.zipCode,
      selectedTypeOfBuilding: stored.selectedTypeOfBuilding,
      selectedNumberOfStoreys: stored.selectedNumberOfStoreys,
      selectednumberofsquaremetersofthebuilding: stored.selectednumberofsquaremetersofthebuilding,
      priceForElectricalInspection: stored.priceForElectricalInspection,
      selectedHasPhotovoltaics: stored.selectedHasPhotovoltaics,
      dateContactCustomer: stored.dateContactCustomer,
      formSnapshot: stored,
    });
    requestAnimationFrame(() => {
      newContactDraftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [openNewContactDraft]);

  useEffect(() => {
    if (!newContactDraft && String(editingContact?.sid) !== "new") return;
    const commentsMerged = new Map(cardCommentsDraft);
    cardCommentsDraftRef.current.forEach((v, k) => {
      commentsMerged.set(k, v);
    });
    const payload = collectNewContactLocalPayload(
      { ...formData, ...collectVisibleNewContactInputs() },
      cardStatusDraft,
      commentsMerged,
      cardDateDraft
    );
    if (!shouldWriteNewContactDraft(payload)) return;
    writeNewContactDraft(payload);
    setLocalNewContactDraft(payload);
  }, [formData, cardStatusDraft, cardCommentsDraft, cardDateDraft, newContactDraft, editingContact]);

  const newContactPersistRef = useRef({
    active: false,
    formData,
    cardStatusDraft,
    cardCommentsDraft,
    cardDateDraft,
  });
  newContactPersistRef.current = {
    active: Boolean(newContactDraft || String(editingContact?.sid) === "new"),
    formData,
    cardStatusDraft,
    cardCommentsDraft,
    cardDateDraft,
  };
  useEffect(() => {
    const flush = () => {
      const state = newContactPersistRef.current;
      if (!state.active) return;
      const commentsMerged = new Map(state.cardCommentsDraft);
      cardCommentsDraftRef.current.forEach((v, k) => {
        commentsMerged.set(k, v);
      });
      const payload = collectNewContactLocalPayload(
        { ...state.formData, ...collectVisibleNewContactInputs() },
        state.cardStatusDraft,
        commentsMerged,
        state.cardDateDraft
      );
      if (!shouldWriteNewContactDraft(payload)) return;
      writeNewContactDraft(payload);
    };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);

  const handleVerifyEmail = async () => {
    const email = verifyEmailInput.trim();
    const phone = verifyPhoneInput.trim();
    const nip = verifyNipInput.trim();
    if (!email && !phone && !nip) {
      setMessage("Wpisz e-mail, telefon lub NIP do weryfikacji.");
      setTimeout(() => setMessage(""), 3000);
      return;
    }
    if (email && !email.includes("@")) {
      setMessage("Podaj poprawny adres e-mail albo zostaw pole e-mail puste.");
      setTimeout(() => setMessage(""), 4000);
      return;
    }
    setVerifyEmailStatus(null);
    try {
      setVerifyEmailLoading(true);
      const searchResult = await searchContacts(email, phone, nip);
      const rawFound = Array.isArray(searchResult?.contacts) ? searchResult.contacts : [];
      // Filtr po stronie klienta — chroni przed starą wersją API, która przy samym NIP
      // ignorowała search_nip i zwracała zwykłą listę kontaktów.
      const nipDigits = nip.replace(/\D/g, "");
      const phoneLast9 = phone.replace(/\D/g, "").slice(-9);
      const found = rawFound.filter((c) => {
        const checks = [];
        if (email) {
          checks.push(String(c.email || "").trim().toLowerCase() === email.toLowerCase());
        }
        if (phoneLast9) {
          const cPhone = String(c.phone || "").replace(/\D/g, "");
          checks.push(cPhone.length >= 9 && cPhone.slice(-9) === phoneLast9);
        }
        if (nipDigits) {
          const cNip = String(c.field_value_120 || "").replace(/\D/g, "");
          checks.push(cNip !== "" && cNip === nipDigits);
        }
        return checks.length > 0 && checks.some(Boolean);
      });
      if (found.length > 0) {
        const byWhat = [
          email ? "e-mail" : null,
          phone ? "telefon" : null,
          nip ? "NIP" : null,
        ]
          .filter(Boolean)
          .join(" / ");
        const msg = `Znaleziono dopasowania: ${found.length} powiązany(ch) kontakt(ów) po ${byWhat}. Wybierz kontakt z listy poniżej, aby go otworzyć, lub wpisz inne dane, aby dodać nowy.`;
        window.alert(msg);
        setVerifyEmailStatus({ found });
        return;
      }
      openNewContactDraft(email, phone, nip);
      setVerifyEmailInput("");
      setVerifyPhoneInput("");
      setVerifyNipInput("");
      requestAnimationFrame(() => {
        newContactDraftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      setMessage(`Błąd weryfikacji: ${err.message}`);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setVerifyEmailLoading(false);
    }
  };

  // Oznacz filtry jako zainicjalizowane po pierwszym renderze
  useEffect(() => {
    if (!filtersInitialized) {
      setFiltersInitialized(true);
    }
  }, []);

  useEffect(() => {
    setRemoveFromListMlid("");
    setSelectedInspectionPoint(1);
    setSelectedDriveTarget("inspection");
    setRevealedInspectionPoints({ 2: false, 3: false });
  }, [expandedContactSid]);

  const formatRozmowyLabel = (n) => {
    const v = Number(n) || 0;
    if (v === 1) return "1 rozmowa";
    const mod10 = v % 10;
    const mod100 = v % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${v} rozmowy`;
    return `${v} rozmów`;
  };

  const clientColorModifier = (color) => {
    const c = String(color || "");
    if (c === "żółty") return "zolty";
    if (c === "czerwony" || c === "niebieski" || c === "zielony") return c;
    return "";
  };

  const clientColorTitle = (info) => {
    if (!info?.color) return "";
    const parts = [`${info.color}${info.label ? ` (${info.label})` : ""}`];
    if (info.second) parts.push(`drugi: ${info.second}${info.second_label ? ` (${info.second_label})` : ""}`);
    if (info.why) parts.push(info.why);
    if (info.how_to_speak) parts.push(info.how_to_speak);
    return parts.join(" — ");
  };

  const patchActivityCalls = (sid, calls, color) => {
    if (!sid || calls == null) return;
    setActivityCounts((prev) => {
      const next = new Map(prev);
      const cur = next.get(sid) || { calls: 0, sent: 0, received: 0 };
      next.set(sid, {
        ...cur,
        calls,
        ...(color?.color ? { color, colorAttempted: true } : {}),
      });
      return next;
    });
  };

  const refreshCallSummariesForContact = useCallback(async (contact) => {
    const sid = String(contact?.sid || "");
    const phone = contact?.phone;
    if (!sid || sid === "new" || !phone) return;
    try {
      const r = await getCentralkaRawByPhone(phone);
      if (!r.ok) return;
      setActivityCounts((prev) => {
        const next = new Map(prev);
        const cur = next.get(sid) || { calls: 0, sent: 0, received: 0 };
        next.set(sid, {
          ...cur,
          calls: countCentralkaCallsFromJson(r.data),
          color: pickClientColorFromJson(r.data) || cur.color || null,
          colorAttempted: !!clientColorAttemptedFromJson(r.data) || !!cur.colorAttempted,
          lastCallSummaries: getLatestCallSummariesFromJson(r.data),
        });
        return next;
      });
    } catch {
      /* keep previous activity */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const pending = contacts.filter((c) => {
      const sid = String(c?.sid || "");
      if (!sid || activityRequestedRef.current.has(sid)) return false;
      return !!(c.phone || c.email);
    });
    if (pending.length === 0) return undefined;

    pending.forEach((c) => activityRequestedRef.current.add(String(c.sid)));

    const run = async () => {
      const batchSize = 4;
      for (let i = 0; i < pending.length; i += batchSize) {
        if (cancelled) return;
        const batch = pending.slice(i, i + batchSize);
        await Promise.all(
          batch.map(async (contact) => {
            const sid = String(contact.sid);
            const mailItems = mailMap.get(sid)?.items;
            const mailPromise = Array.isArray(mailItems)
              ? Promise.resolve(countMailDirections(mailItems, contact.email))
              : contact.email
                ? getMailThread(contact.email, 60).then((r) =>
                    countMailDirections(r.ok ? r.items || [] : [], contact.email)
                  )
                : Promise.resolve({ sent: 0, received: 0 });
            const callsPromise = contact.phone
              ? getCentralkaRawByPhone(contact.phone).then((r) => {
                  if (!r.ok) return { calls: 0, color: null };
                  return {
                    calls: countCentralkaCallsFromJson(r.data),
                    color: pickClientColorFromJson(r.data),
                    colorAttempted: clientColorAttemptedFromJson(r.data),
                    lastCallSummaries: getLatestCallSummariesFromJson(r.data),
                  };
                })
              : Promise.resolve({ calls: 0, color: null, colorAttempted: false, lastCallSummaries: [] });
            try {
              const [mails, callInfo] = await Promise.all([mailPromise, callsPromise]);
              if (cancelled) return;
              setActivityCounts((prev) => {
                const next = new Map(prev);
                next.set(sid, {
                  calls: callInfo.calls,
                  sent: mails.sent,
                  received: mails.received,
                  color: callInfo.color || null,
                  colorAttempted: !!callInfo.colorAttempted,
                  lastCallSummaries: Array.isArray(callInfo.lastCallSummaries)
                    ? callInfo.lastCallSummaries
                    : [],
                });
                return next;
              });
            } catch {
              if (cancelled) return;
              setActivityCounts((prev) => {
                const next = new Map(prev);
                next.set(sid, { calls: 0, sent: 0, received: 0, color: null, lastCallSummaries: [] });
                return next;
              });
            }
          })
        );
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [contacts]);

  useEffect(() => {
    setActivityCounts((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const contact of contacts) {
        const sid = String(contact?.sid || "");
        const items = mailMap.get(sid)?.items;
        if (!sid || !Array.isArray(items)) continue;
        const { sent, received } = countMailDirections(items, contact.email);
        const cur = next.get(sid);
        if (!cur) {
          next.set(sid, { calls: null, sent, received, color: null });
          changed = true;
        } else if (cur.sent !== sent || cur.received !== received) {
          next.set(sid, { ...cur, sent, received });
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [mailMap, mailMapUpdateCounter, contacts]);

  useEffect(() => {
    if (!centralkaEmbedContact || typeof window === "undefined") return undefined;
    if (window.innerWidth > 767) return undefined;
    const sid = String(centralkaEmbedContact.sid || "");
    if (!sid) return undefined;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(
        `.contact-card[data-contact-sid="${sid}"] .contact-centralka-summary--embed`
      );
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [centralkaEmbedContact]);

  const centralkaEmbedPrevRef = useRef(null);
  useEffect(() => {
    const prev = centralkaEmbedPrevRef.current;
    centralkaEmbedPrevRef.current = centralkaEmbedContact;
    if (prev && !centralkaEmbedContact) {
      void refreshCallSummariesForContact(prev);
    }
  }, [centralkaEmbedContact, refreshCallSummariesForContact]);

  useEffect(() => {
    let cancelled = false;
    const pending = contacts.filter((c) => {
      const sid = String(c?.sid || "");
      if (!sid || !c.phone || colorRequestedRef.current.has(sid)) return false;
      const stats = activityCounts.get(sid);
      if (!stats || stats.calls == null) return false;
      if (stats.color?.color) {
        colorRequestedRef.current.add(sid);
        return false;
      }
      if (stats.colorAttempted) {
        colorRequestedRef.current.add(sid);
        return false;
      }
      return Number(stats.calls) > 0;
    });
    if (pending.length === 0) return undefined;

    pending.forEach((c) => colorRequestedRef.current.add(String(c.sid)));

    const run = async () => {
      const batchSize = 2;
      for (let i = 0; i < pending.length; i += batchSize) {
        if (cancelled) return;
        const batch = pending.slice(i, i + batchSize);
        await Promise.all(
          batch.map(async (contact) => {
            const sid = String(contact.sid);
            try {
              const res = await ensureClientColor(contact.phone);
              if (cancelled) return;
              if (!res.ok || !res.color?.color) return;
              setActivityCounts((prev) => {
                const next = new Map(prev);
                const cur = next.get(sid) || { calls: 0, sent: 0, received: 0 };
                next.set(sid, { ...cur, color: res.color });
                return next;
              });
            } catch {
              /* ignore */
            }
          })
        );
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [contacts, activityCounts]);

  // Wyszukiwanie po treści: debounce → get_contacts.php?search= oraz filtr na załadowanej liście.

  // Funkcja do ładowania maili dla wszystkich kontaktów
  const loadAllMails = async () => {
    if (contacts.length === 0) {
      alert("Brak kontaktów do załadowania.");
      return;
    }

    setLoadingAllMails(true);

    try {
      // 1) Sync ze skrzynki: INBOX + Sent/Gmail (auto MAILBOX)
      const syncResult = await syncImapToJson({
        folder: "MAILBOX",
        repairEmpty: 10,
        max: 500,
      });
      if (!syncResult.ok) {
        // Nie przerywaj – i tak wczytaj historię z już zapisanych JSON
        console.warn("[LoadAllMails] Sync IMAP nieudany, ładuję z JSON:", syncResult.error);
        alert(`Uwaga: sync IMAP nie powiódł się (${syncResult.error}). Ładuję historię z zapisanych maili.`);
      }

      // 2) Przy „Załaduj pocztę” zawsze ładuj maile dla WSZYSTKICH kontaktów z emailem
      //    (także dla tego z otwartym panelem „Historia maili”), żeby nowe maile były od razu widoczne
      let contactsToLoad = contacts.filter((c) => {
        const sid = String(c.sid || "");
        const email = (c.email || "").trim();
        return !!(sid && email);
      });

      setMailMap((prev) => {
        const next = new Map(prev);
        contactsToLoad.forEach((c) => {
          const sid = String(c.sid || "");
          next.set(sid, { loading: true, items: null, error: null });
        });
        return next;
      });

      if (contactsToLoad.length === 0) {
        // Nadal zaktualizuj contacts_index.json dla wszystkich kontaktów
        const contactsToSave = contacts.map(c => {
          const sid = String(c.sid || "");
          if (!sid) return null;
          
          // Sprawdź załączniki z mailMap
          const mailData = mailMap.get(sid);
          let hasAttachments = false;
          let totalAttachmentsCount = 0;
          let mailsWithAttachments = 0;
          let totalMails = 0;
          
          if (mailData && !mailData.loading && !mailData.error && mailData.items && Array.isArray(mailData.items) && mailData.items.length > 0) {
            totalMails = mailData.items.length;
            
            hasAttachments = mailData.items.some((m) => {
              if (!m || typeof m !== 'object') return false;
              const attachments = Array.isArray(m.attachments) ? m.attachments : 
                                 Array.isArray(m.attachment) ? m.attachment : 
                                 Array.isArray(m.files) ? m.files : [];
              return attachments.length > 0;
            });
            
            totalAttachmentsCount = mailData.items.reduce((sum, m) => {
              if (!m || typeof m !== 'object') return sum;
              const attachments = Array.isArray(m.attachments) ? m.attachments : 
                                 Array.isArray(m.attachment) ? m.attachment : 
                                 Array.isArray(m.files) ? m.files : [];
              return sum + attachments.length;
            }, 0);
            
            mailsWithAttachments = mailData.items.filter(m => {
              if (!m || typeof m !== 'object') return false;
              const attachments = Array.isArray(m.attachments) ? m.attachments : 
                                 Array.isArray(m.attachment) ? m.attachment : 
                                 Array.isArray(m.files) ? m.files : [];
              return attachments.length > 0;
            }).length;
          }
          
          return {
            sid: sid,
            email: (c.email || "").trim(),
            phone: (c.phone || "").trim(),
            name_first: (c.name_first || "").trim(),
            name_last: (c.name_last || "").trim(),
            field_value_18: (c.field_value_18 || "").trim(), // miasto
            field_value_171: (c.field_value_171 || "").trim(), // data kontaktu
            has_attachments: hasAttachments,
            total_attachments_count: totalAttachmentsCount,
            mails_with_attachments: mailsWithAttachments,
            total_mails: totalMails,
          };
        }).filter(c => c !== null);
        
        console.log(`[LoadAllMails] Wszystkie maile załadowane. Aktualizacja contacts_index.json dla ${contactsToSave.length} kontaktów`);
        
        if (contactsToSave.length > 0) {
          try {
            const result = await updateContactsIndex(contactsToSave);
            if (result.ok) {
              console.log(`[LoadAllMails] ✅ Zaktualizowano contacts_index.json:`, result);
              // Odśwież localStorage i wymuś re-render
              const sids = contactsToSave.map((c) => c.sid).filter(Boolean);
              const indexResult = await getContactsIndex(sids);
              if (indexResult.ok && indexResult.data) {
                saveAttachmentsToLocalStorage(indexResult.data);
                setMailMapUpdateCounter(prev => prev + 1);
              } else {
                applyAttachmentFlagsFromContacts(contactsToSave);
                setMailMapUpdateCounter(prev => prev + 1);
              }
            } else {
              console.error(`[LoadAllMails] ❌ Błąd aktualizacji contacts_index.json:`, result.error);
            }
          } catch (err) {
            console.error("[LoadAllMails] ❌ Exception podczas aktualizacji contacts_index.json:", err);
          }
        }
        alert("Wszystkie maile są już załadowane.");
        setLoadingAllMails(false);
        return;
      }

      console.log(`Ładowanie maili dla ${contactsToLoad.length} kontaktów...`);

      // 3) Załaduj maile dla każdego kontaktu (równolegle, ale z limitem)
      const batchSize = 5; // Maksymalnie 5 równocześnie
      let loaded = 0;
      const mailResults = new Map(); // Map<sid, {mailData, error?}>
      
      for (let i = 0; i < contactsToLoad.length; i += batchSize) {
        const batch = contactsToLoad.slice(i, i + batchSize);
        const loadPromises = batch.map(async (contact) => {
          const sid = String(contact.sid || "");
          const email = (contact.email || "").trim();
          if (!sid || !email) return;

          try {
            // Pobierz historię maili
            const mailResult = await getMailThread(email, 60);
            
            const mailData = {
              loading: false,
              items: mailResult.ok ? mailResult.items : null,
              error: mailResult.ok ? null : (mailResult.error ?? "Błąd pobierania historii maili."),
            };
            
            // Zapisz do sessionStorage jeśli items są załadowane
            if (mailResult.ok && mailResult.items) {
              saveMailMapToStorage(sid, mailResult.items);
              
              // Debug: sprawdź czy są załączniki
              const hasAttachments = mailResult.items.some((m) => {
                if (!m || typeof m !== 'object') return false;
                const attachments = Array.isArray(m.attachments) ? m.attachments : 
                                   Array.isArray(m.attachment) ? m.attachment : 
                                   Array.isArray(m.files) ? m.files : [];
                return attachments.length > 0;
              });
              if (hasAttachments) {
                console.log(`[LoadAllMails] Kontakt ${sid} ma załączniki w mailach`);
              }
            }
            
            mailResults.set(sid, { mailData });
            loaded++;
          } catch (err) {
            mailResults.set(sid, {
              mailData: {
                loading: false,
                items: null,
                error: err?.message || "Błąd pobierania maili",
              }
            });
          }
        });

        await Promise.all(loadPromises);
        // Małe opóźnienie między batchami, żeby nie przeciążyć serwera
        if (i + batchSize < contactsToLoad.length) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      // Zaktualizuj mailMap jednorazowo na końcu ze wszystkimi wynikami
      setMailMap((prev) => {
        const next = new Map(prev);
        mailResults.forEach((result, sid) => {
          next.set(sid, result.mailData);
        });
        return next;
      });
      
      // Zwiększ licznik, aby wymusić re-render wszystkich komponentów po załadowaniu wszystkich maili
      // Użyj setTimeout, aby upewnić się, że React przetworzy aktualizację mailMap przed zwiększeniem licznika
      await new Promise(resolve => setTimeout(resolve, 50));
      setMailMapUpdateCounter(prev => prev + 1);
      
      // Zaktualizuj contacts_index.json o informację o WSZYSTKICH kontaktach z danymi i załącznikami
      // Użyj połączonych danych: mailResults (nowe) + mailMap (stare dla kontaktów, które nie były ładowane)
      const allMailData = new Map(mailMap);
      mailResults.forEach((result, sid) => {
        allMailData.set(sid, result.mailData);
      });
      
      const contactsToSave = contacts.map(c => {
        const sid = String(c.sid || "");
        if (!sid) return null;
        
        // Sprawdź załączniki z połączonych danych (mailResults + mailMap)
        const mailData = allMailData.get(sid);
        let hasAttachments = false;
        let totalAttachmentsCount = 0;
        let mailsWithAttachments = 0;
        let totalMails = 0;
        
        if (mailData && !mailData.loading && !mailData.error && mailData.items && Array.isArray(mailData.items) && mailData.items.length > 0) {
          totalMails = mailData.items.length;
          
          hasAttachments = mailData.items.some((m) => {
            if (!m || typeof m !== 'object') return false;
            const attachments = Array.isArray(m.attachments) ? m.attachments : 
                               Array.isArray(m.attachment) ? m.attachment : 
                               Array.isArray(m.files) ? m.files : [];
            return attachments.length > 0;
          });
          
          totalAttachmentsCount = mailData.items.reduce((sum, m) => {
            if (!m || typeof m !== 'object') return sum;
            const attachments = Array.isArray(m.attachments) ? m.attachments : 
                               Array.isArray(m.attachment) ? m.attachment : 
                               Array.isArray(m.files) ? m.files : [];
            return sum + attachments.length;
          }, 0);
          
          mailsWithAttachments = mailData.items.filter(m => {
            if (!m || typeof m !== 'object') return false;
            const attachments = Array.isArray(m.attachments) ? m.attachments : 
                               Array.isArray(m.attachment) ? m.attachment : 
                               Array.isArray(m.files) ? m.files : [];
            return attachments.length > 0;
          }).length;
        }
        
        return {
          sid: sid,
          email: (c.email || "").trim(),
          phone: (c.phone || "").trim(),
          name_first: (c.name_first || "").trim(),
          name_last: (c.name_last || "").trim(),
          field_value_18: (c.field_value_18 || "").trim(), // miasto
          field_value_171: (c.field_value_171 || "").trim(), // data kontaktu
          has_attachments: hasAttachments,
          total_attachments_count: totalAttachmentsCount,
          mails_with_attachments: mailsWithAttachments,
          total_mails: totalMails,
        };
      }).filter(c => c !== null);
      
      // Statystyki dla debugowania
      const withMailData = contactsToSave.filter(c => {
        const sid = String(c?.sid || "");
        const mailData = allMailData.get(sid);
        return mailData && !mailData.loading && !mailData.error && mailData.items && Array.isArray(mailData.items) && mailData.items.length > 0;
      }).length;
      const withAttachments = contactsToSave.filter(c => c?.has_attachments === true).length;
      
      console.log(`[LoadAllMails] Aktualizacja contacts_index.json dla ${contactsToSave.length} kontaktów`);
      console.log(`[LoadAllMails] Statystyki: ${withMailData} ma dane mailowe, ${withAttachments} ma załączniki`);
      
      if (contactsToSave.length > 0) {
        try {
          const result = await updateContactsIndex(contactsToSave);
          if (result.ok) {
            console.log(`[LoadAllMails] ✅ Zaktualizowano contacts_index.json:`, result);
            // Odśwież localStorage i wymuś re-render (slim index dla sidów ze strony)
            const sids = contactsToSave.map((c) => c.sid).filter(Boolean);
            const indexResult = await getContactsIndex(sids);
            if (indexResult.ok && indexResult.data) {
              saveAttachmentsToLocalStorage(indexResult.data);
              setMailMapUpdateCounter(prev => prev + 1);
            } else {
              applyAttachmentFlagsFromContacts(contactsToSave);
              setMailMapUpdateCounter(prev => prev + 1);
            }
          } else {
            console.error(`[LoadAllMails] ❌ Błąd aktualizacji contacts_index.json:`, result.error);
          }
        } catch (err) {
          console.error(`[LoadAllMails] ❌ Exception podczas aktualizacji contacts_index.json:`, err);
          // Nie blokuj dalszego działania - to tylko pomocnicza aktualizacja
        }
      }
      
      alert(`Załadowano maile dla ${loaded} kontaktów.`);
    } catch (err) {
      alert(`Błąd podczas ładowania maili: ${err?.message || "Nieznany błąd"}`);
    } finally {
      setLoadingAllMails(false);
    }
  };

  // Load contacts; serwer: filtry + sort + page size; „Załaduj więcej” dokłada offset
  useEffect(() => {
    if (!filtersInitialized) return;
    loadContacts({ append: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- świadomy reset przy zmianie filtrów URL/API
  }, [emailParam, phoneParam, filtersInitialized, filters.statusStage, filters.electrical, filters.powerComp, filters.cashless, filters.sortBy, filters.limit, filters.dateFilter, filters.offerStatus, filters.hasAttachments, debouncedSearchQuery]);

  useEffect(() => {
    let cancelled = false;
    checkLeadsAuth()
      .then(({ configured }) => {
        if (!cancelled) setLeadsAuthConfigured(configured);
      })
      .catch(() => {
        if (!cancelled) setLeadsAuthConfigured(false);
      })
      .finally(() => {
        if (!cancelled) setLeadsAuthChecking(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!leadsUnlocked) return undefined;
    let cancelled = false;
    getCrmMe()
      .then((data) => {
        if (cancelled || !data?.ok || !data.user) return;
        setLeadsAuthUser(data.user);
        setCrmUser(data.user);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [leadsUnlocked]);

  useEffect(() => {
    let cancelled = false;
    setEnergyDevicesLoading(true);
    fetchEnergyDevices()
      .then((res) => {
        if (cancelled) return;
        setEnergyDevices(Array.isArray(res?.devices) ? res.devices : []);
      })
      .catch(() => {
        if (!cancelled) setEnergyDevices([]);
      })
      .finally(() => {
        if (!cancelled) setEnergyDevicesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Otwórz panel „Edytuj kontakt” gdy new=1 w URL (imię/nazwisko/mail/telefon z parametrów)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("new") !== "1") return;
    const formFromUrl = buildFormFromUrlParams(q);
    openNewContactDraft(formFromUrl.email || "", formFromUrl.phone || "", "", {
      name_first: formFromUrl.name_first,
      name_last: formFromUrl.name_last,
      city: formFromUrl.city,
      streetBuildingNumber: formFromUrl.streetBuildingNumber,
      zipCode: formFromUrl.zipCode,
      selectedTypeOfBuilding: formFromUrl.selectedTypeOfBuilding,
      selectedNumberOfStoreys: formFromUrl.selectedNumberOfStoreys,
      selectednumberofsquaremetersofthebuilding: formFromUrl.selectednumberofsquaremetersofthebuilding,
      priceForElectricalInspection: formFromUrl.priceForElectricalInspection,
      selectedHasPhotovoltaics: formFromUrl.selectedHasPhotovoltaics,
      dateContactCustomer: formFromUrl.dateContactCustomer,
      placeRecommendedTerminal: formFromUrl.placeRecommendedTerminal,
      selectedElectricalService: formFromUrl.selectedElectricalService,
      selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService,
      statusStage: formFromUrl.statusStage,
      leadStage: formFromUrl.leadStage || formFromUrl.statusStage,
    });
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState({}, "", url.toString());
    try { localStorage.removeItem("centralkaFormPrefill"); } catch { /* ignore */ }
  }, [openNewContactDraft]);

  // Timeout czyszczący komunikat po zapisie karty – anulowany, gdy sync Google się zwróci
  const saveMessageTimeoutRef = useRef(null);

  // Synchronizacja Google po przekierowaniu (sync=1 w URL) – gdy utworzono nowy kontakt
  const syncAfterRedirectDoneRef = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("sync") !== "1" || contacts.length === 0 || syncAfterRedirectDoneRef.current) return;
    const normalizePhone = (s) => (s || "").replace(/\D/g, "").slice(-9);
    let matchingContact = null;
    if (emailParam) {
      const emailLower = emailParam.toLowerCase();
      matchingContact = contacts.find(c =>
        c.email && c.email.toLowerCase() === emailLower
      );
    }
    if (!matchingContact && phoneParam) {
      const phoneNorm = normalizePhone(phoneParam);
      if (phoneNorm) {
        matchingContact = contacts.find(c =>
          phoneNorm && normalizePhone(c.phone) === phoneNorm
        );
      }
    }
    if (!matchingContact) return;
    syncAfterRedirectDoneRef.current = true;
    const payload = {
      name_first: matchingContact.name_first ?? "",
      name_last: matchingContact.name_last ?? "",
      email: matchingContact.email ?? "",
      phone: matchingContact.phone ?? "",
      city: matchingContact.field_value_18 ?? "",
      streetBuildingNumber: matchingContact.field_value_52 ?? "",
      zipCode: matchingContact.field_value_53 ?? "",
      companyName: String(matchingContact.field_value_147 || matchingContact.companyName || "").trim(),
      companyTaxNumber: String(matchingContact.field_value_120 || matchingContact.companyTaxNumber || "").trim(),
      nip: String(matchingContact.field_value_120 || matchingContact.companyTaxNumber || "").trim(),
      sid: matchingContact.sid,
      comments: matchingContact.field_value_116 ?? "",
    };
    syncGoogleContact(payload).then((res) => {
      if (res?.ok) {
        setMessage((m) => (m ? `${m} Zsynchronizowano z Google.` : "Zsynchronizowano z Google."));
        setTimeout(() => setMessage(""), 12000);
      }
    }).catch((e) => console.warn("[LeadsPage] Google sync po przekierowaniu:", e));
    const url = new URL(window.location.href);
    url.searchParams.delete("sync");
    window.history.replaceState({}, "", url.toString());
  }, [emailParam, phoneParam, contacts]);

  // Aktualizuj primaryContactSid: sid → mail → phone (wiele merchantów na 1 numer)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const phoneFromUrl = sp.get("phone") || "";
    const sidFromUrl = sp.get("sid") || sidParam || "";
    const normalizePhone = (s) => (s || "").replace(/\D/g, "").slice(-9);
    if ((sidFromUrl || emailParam || phoneFromUrl) && contacts.length > 0) {
      let matchingContact = null;
      if (sidFromUrl) {
        matchingContact = contacts.find((c) => String(c.sid) === String(sidFromUrl));
      }
      if (!matchingContact && emailParam) {
        const emailLower = emailParam.toLowerCase();
        matchingContact = contacts.find(
          (c) => c.email && c.email.toLowerCase().trim() === emailLower
        );
      }
      if (!matchingContact && phoneFromUrl) {
        const phoneNorm = normalizePhone(phoneFromUrl);
        if (phoneNorm) {
          matchingContact = contacts.find(
            (c) => normalizePhone(c.phone) === phoneNorm
          );
        }
      }
      if (matchingContact) {
        setPrimaryContactSid(matchingContact.sid);
      } else {
        setPrimaryContactSid(null);
      }
    } else if (!sidFromUrl && !emailParam && !phoneFromUrl) {
      setPrimaryContactSid(null);
    }
  }, [emailParam, phoneParam, sidParam, contacts]);

  useEffect(() => {
    setMainContactBlockOpen(false);
    if (expandedContactSid) setEditContactFoldOpen(true);
  }, [expandedContactSid]);

  // Po otwarciu karty: inne kontakty z tym samym NIP (bez aktualnie otwartego)
  useEffect(() => {
    const mainSid = expandedContactSid;
    if (!mainSid || mainSid === "new") {
      setNipSiblingContacts([]);
      setNipSiblingsLoading(false);
      return;
    }
    const contactList = contactsRef.current || [];
    const contact = contactList.find((c) => String(c.sid) === String(mainSid));
    const nipFromUrl = normalizeNipDigits(
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("nip")
        : nipParam
    );
    const nipDigits =
      normalizeNipDigits(contact?.field_value_120) ||
      (editingContact && String(editingContact.sid) === String(mainSid)
        ? normalizeNipDigits(formData.companyTaxNumber)
        : "") ||
      nipFromUrl;
    if (!nipDigits) {
      setNipSiblingContacts([]);
      setNipSiblingsLoading(false);
      return;
    }

    const localMatches = contactList.filter(
      (c) =>
        String(c.sid) !== String(mainSid) &&
        normalizeNipDigits(c.field_value_120) === nipDigits
    );
    if (localMatches.length > 0) {
      setNipSiblingContacts(localMatches);
    }

    const requestId = ++nipSiblingsRequestIdRef.current;
    setNipSiblingsLoading(true);
    let cancelled = false;
    searchContacts("", "", nipDigits)
      .then((res) => {
        if (cancelled || requestId !== nipSiblingsRequestIdRef.current) return;
        const raw = Array.isArray(res?.contacts) ? res.contacts : [];
        // Wyszukiwanie tylko po NIP — ufamy API; odrzucamy wyłącznie inny NIP gdy pole jest wypełnione
        const fromApi = raw.filter((c) => {
          if (!c || String(c.sid) === String(mainSid)) return false;
          const cNip = normalizeNipDigits(c.field_value_120);
          if (cNip && cNip !== nipDigits) return false;
          return true;
        });
        const bySid = new Map();
        [...localMatches, ...fromApi].forEach((c) => {
          if (c?.sid == null || c.sid === "") return;
          bySid.set(String(c.sid), c);
        });
        setNipSiblingContacts(Array.from(bySid.values()));
      })
      .catch((e) => {
        if (cancelled || requestId !== nipSiblingsRequestIdRef.current) return;
        console.warn("[LeadsPage] kontakty po NIP:", e);
        if (localMatches.length === 0) setNipSiblingContacts([]);
      })
      .finally(() => {
        if (!cancelled && requestId === nipSiblingsRequestIdRef.current) {
          setNipSiblingsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [expandedContactSid, nipParam, editingContact?.sid, formData.companyTaxNumber]);

  // Raporty zweryfikowane: jeden request batch na aktualną listę (bez N+1)
  useEffect(() => {
    if (contacts.length === 0) {
      setLoadingReports(false);
      setLoadingReportsForSids(new Set());
      return;
    }
    const contactsToCheck = contacts.filter((c) => c.email || c.phone);
    if (contactsToCheck.length === 0) {
      setLoadingReports(false);
      setLoadingReportsForSids(new Set());
      return;
    }

    if (verifiedAbortRef.current) {
      verifiedAbortRef.current.abort();
    }
    const ac = new AbortController();
    verifiedAbortRef.current = ac;
    const requestId = ++verifiedRequestIdRef.current;
    const sidsToLoad = new Set(contactsToCheck.map((c) => String(c.sid || "")));
    setLoadingReportsForSids(sidsToLoad);
    setLoadingReports(true);

    const runBatch = async () => {
      const result = await getVerifiedReportsBatch(
        contactsToCheck.map((c) => ({
          sid: c.sid,
          mail: c.email,
          phone: c.phone,
        })),
        { signal: ac.signal }
      );
      if (requestId !== verifiedRequestIdRef.current || ac.signal.aborted || result?.aborted) {
        return;
      }
      if (result?.ok && result.by_sid) {
        setVerifiedReportsMap((prev) => {
          const next = new Map(prev);
          Object.entries(result.by_sid).forEach(([sid, reports]) => {
            next.set(String(sid), Array.isArray(reports) ? reports : []);
          });
          return next;
        });
      }
      setLoadingReportsForSids(new Set());
      setLoadingReports(false);
    };

    const handleForceReload = () => {
      setVerifiedReportsMap(new Map());
      setLoadingReportsForSids(sidsToLoad);
      setLoadingReports(true);
      runBatch();
    };

    window.addEventListener("forceReloadReports", handleForceReload);
    runBatch();

    return () => {
      window.removeEventListener("forceReloadReports", handleForceReload);
      ac.abort();
    };
  }, [contacts]);

  // Zapis filtrów do localStorage przy każdej zmianie (tylko ręczne zmiany, nie automatyczne)
  useEffect(() => {
    // Nie zapisuj jeśli filtry są aktualizowane automatycznie przez searchQuery
    if (isAutoUpdatingFilters) {
      console.log("[Filters] Pomijam zapis - automatyczne ustawianie filtrów");
      return;
    }
    
    // Nie zapisuj przed inicjalizacją filtrów
    if (!filtersInitialized) {
      console.log("[Filters] Pomijam zapis - filtry jeszcze nie zainicjalizowane");
      return;
    }
    
    try {
      if (typeof window === "undefined") return;
      // Zapis pełnego zestawu (defaultFilters + filters), żeby hasAttachments, verifiedReports, offerStatus itd. zawsze były w localStorage
      const fullFilters = { ...defaultFilters, ...filters };
      const filtersToSave = JSON.stringify(fullFilters);
      window.localStorage.setItem("leadsFilters", filtersToSave);
      console.log("[Filters] Zapisano do localStorage:", filtersToSave);
    } catch (e) {
      console.error("[Filters] Błąd zapisu do localStorage:", e);
    }
  }, [filters, isAutoUpdatingFilters, filtersInitialized]);

  const applyAttachmentFlagsFromContacts = (list) => {
    if (!Array.isArray(list) || list.length === 0) return;
    setAttachmentsMap((prev) => {
      const next = { ...prev };
      list.forEach((c) => {
        const sid = String(c?.sid ?? "");
        if (!sid) return;
        if (typeof c.has_attachments === "boolean") {
          next[sid] = c.has_attachments;
        }
      });
      try {
        window.localStorage.setItem("leadsAttachments", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const applyDraftFilters = () => {
    setDebouncedSearchQuery(String(searchQuery || "").trim());
    setFilters({
      ...filterDraft,
      limit: clampPageSize(filterDraft.limit),
    });
  };

  const buildApiFilters = () => ({
    sortBy: filters.sortBy,
    statusStage: filters.statusStage === "all" ? undefined : filters.statusStage,
    electrical: filters.electrical && filters.electrical !== "all" ? filters.electrical : undefined,
    powerComp: filters.powerComp && filters.powerComp !== "all" ? filters.powerComp : undefined,
    cashless: filters.cashless && filters.cashless !== "all" ? filters.cashless : undefined,
    offerStatus: filters.offerStatus || undefined,
    dateFilter: filters.dateFilter || undefined,
    hasAttachments: filters.hasAttachments === "with" ? "with" : undefined,
    search: String(debouncedSearchQuery || "").trim() || undefined,
  });

  const loadStageStats = async (apiFilters, signal) => {
    const requestId = ++stageStatsRequestIdRef.current;
    setStageStatsLoading(true);
    try {
      const data = await getContactStageStats(apiFilters, { signal });
      if (requestId !== stageStatsRequestIdRef.current || signal?.aborted) return;
      if (data?.ok === false) {
        setStageStatsRemote(null);
        return;
      }
      setStageStatsRemote({
        total: Number(data?.total) || 0,
        by_stage: data?.by_stage && typeof data.by_stage === "object" ? data.by_stage : {},
      });
    } catch (err) {
      if (err?.name === "AbortError") return;
      if (requestId !== stageStatsRequestIdRef.current) return;
      console.warn("[LeadsPage] stage stats:", err);
      setStageStatsRemote(null);
    } finally {
      if (requestId === stageStatsRequestIdRef.current) {
        setStageStatsLoading(false);
      }
    }
  };

  const loadContacts = async ({ append = false } = {}) => {
    const requestId = ++contactsRequestIdRef.current;
    if (contactsAbortRef.current) {
      contactsAbortRef.current.abort();
    }
    const ac = new AbortController();
    contactsAbortRef.current = ac;

    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setHasMoreContacts(false);
        setContactsNextOffset(0);
        setVerifiedReportsMap(new Map());
        if (stageStatsAbortRef.current) {
          stageStatsAbortRef.current.abort();
        }
        const statsAc = new AbortController();
        stageStatsAbortRef.current = statsAc;
        loadStageStats(buildApiFilters(), statsAc.signal);
      }
      setError("");
      const pageSize = clampPageSize(filters.limit);
      const offset = append ? contactsNextOffset : 0;
      const apiFilters = buildApiFilters();
      const debugLeads = params.get("debug") === "1";
      const data = await getContacts(
        emailParam,
        pageSize,
        offset,
        false,
        apiFilters,
        { debug: debugLeads, signal: ac.signal },
        phoneParam
      );
      if (requestId !== contactsRequestIdRef.current || ac.signal.aborted) {
        return;
      }
      if (debugLeads) {
        console.log("[LeadsPage getContacts] apiFilters:", apiFilters);
        console.log("[LeadsPage getContacts] response: contacts count =", (data.contacts || []).length);
        if (data._debug) {
          console.log("[LeadsPage getContacts] _debug from API:", data._debug);
          setLeadsDebugInfo(data._debug);
        } else {
          setLeadsDebugInfo(null);
        }
      } else {
        setLeadsDebugInfo(null);
      }

      const incoming = Array.isArray(data.contacts) ? data.contacts : [];
      applyAttachmentFlagsFromContacts(incoming);

      if (append) {
        setContacts((prev) => {
          const seen = new Set(prev.map((c) => String(c.sid)));
          const merged = [...prev];
          incoming.forEach((c) => {
            const sid = String(c?.sid ?? "");
            if (!sid || seen.has(sid)) return;
            seen.add(sid);
            merged.push(c);
          });
          return merged;
        });
      } else {
        setContacts(incoming);
      }

      setHasMoreContacts(!!data.has_more);
      setContactsNextOffset(
        typeof data.next_offset === "number" ? data.next_offset : offset + incoming.length
      );

      // URL primary / new contact — tylko przy świeżym ładowaniu (nie przy „więcej”)
      if (append) {
        return;
      }

      const normalizePhone = (s) => (s || "").replace(/\D/g, "").slice(-9);
      let primaryContact = null;
      let addedNewContactFromUrl = false;

      const persistNewContactFromUrl = async (formFromUrl) => {
        setFormData((prev) => ({ ...prev, ...formFromUrl }));
        try {
          setSaving(true);
          await registerContact({
            name_first: formFromUrl.name_first ?? "",
            name_last: formFromUrl.name_last ?? "",
            email: formFromUrl.email?.trim() ?? "",
            phone: formFromUrl.phone ?? "",
            placeOfAcquiringTheCustomer: formFromUrl.placeRecommendedTerminal ?? "",
            selectedElectricalService: formFromUrl.selectedElectricalService ?? "",
            selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService ?? "",
            selectedCashLessPaymentService: formFromUrl.selectedCashLessPaymentService ?? "",
            selectedTrainingService: formFromUrl.selectedTrainingService ?? "",
            leadStage: formFromUrl.statusStage ?? "Nowy",
          });
          await updateContact(buildUpdatePayloadFromUrlForm(formFromUrl));
          setMessage("Kontakt dodany.");
          const data2 = await getContacts(
            emailParam,
            pageSize,
            0,
            false,
            apiFilters,
            { debug: debugLeads, signal: ac.signal },
            phoneParam
          );
          if (requestId !== contactsRequestIdRef.current || ac.signal.aborted) return;
          setContacts(data2.contacts || []);
          applyAttachmentFlagsFromContacts(data2.contacts || []);
          setHasMoreContacts(!!data2.has_more);
          setContactsNextOffset(
            typeof data2.next_offset === "number" ? data2.next_offset : (data2.contacts || []).length
          );
          const newPrimary = (data2.contacts || []).find(
            (c) => c.email && c.email.toLowerCase().trim() === emailParam.toLowerCase()
          );
          if (newPrimary) setPrimaryContactSid(newPrimary.sid);
          const url = new URL(window.location.href);
          url.searchParams.set("page", "leads");
          url.searchParams.set("mail", emailParam);
          url.searchParams.set("sync", "1");
          window.history.replaceState({}, "", url.toString());
        } catch (err) {
          if (err?.name === "AbortError") return;
          setError(`Błąd zapisu kontaktu: ${err.message}`);
          console.error(err);
        } finally {
          setSaving(false);
        }
      };

      const openUnsavedDraftFromUrlForm = (formFromUrl) => {
        openNewContactDraft(
          formFromUrl.email || "",
          formFromUrl.phone || "",
          normalizeNipDigits(params.get("nip") || ""),
          {
            name_first: formFromUrl.name_first,
            name_last: formFromUrl.name_last,
            city: formFromUrl.city,
            streetBuildingNumber: formFromUrl.streetBuildingNumber,
            zipCode: formFromUrl.zipCode,
            selectedTypeOfBuilding: formFromUrl.selectedTypeOfBuilding,
            selectedNumberOfStoreys: formFromUrl.selectedNumberOfStoreys,
            selectednumberofsquaremetersofthebuilding: formFromUrl.selectednumberofsquaremetersofthebuilding,
            priceForElectricalInspection: formFromUrl.priceForElectricalInspection,
            selectedHasPhotovoltaics: formFromUrl.selectedHasPhotovoltaics,
            dateContactCustomer: formFromUrl.dateContactCustomer,
            placeRecommendedTerminal: formFromUrl.placeRecommendedTerminal,
            selectedElectricalService: formFromUrl.selectedElectricalService,
            selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService,
            statusStage: formFromUrl.statusStage,
            leadStage: formFromUrl.leadStage || formFromUrl.statusStage,
          }
        );
        requestAnimationFrame(() => {
          newContactDraftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      };

      const promptAndAddContactFromUrl = async () => {
        const formFromUrl = buildFormFromUrlParams(params);
        const msg = "Brak kontaktu. Czy dodać?" + urlParamsSummary(params);
        if (!window.confirm(msg)) {
          openUnsavedDraftFromUrlForm(formFromUrl);
          addedNewContactFromUrl = true;
          return;
        }
        addedNewContactFromUrl = true;
        await persistNewContactFromUrl(formFromUrl);
      };

      if (incoming.length > 0) {
        if (emailParam) {
          const emailLower = emailParam.toLowerCase();
          primaryContact = incoming.find(
            (c) => c.email && c.email.toLowerCase().trim() === emailLower
          );
        }
        if (!primaryContact && phoneParam) {
          const phoneNorm = normalizePhone(phoneParam);
          if (phoneNorm) {
            primaryContact = incoming.find(
              (c) => phoneNorm && normalizePhone(c.phone) === phoneNorm
            );
          }
        }
        if (!primaryContact && emailParam) {
          await promptAndAddContactFromUrl();
        } else if (primaryContact) {
          setPrimaryContactSid(primaryContact.sid);
        }
      } else if (emailParam) {
        await promptAndAddContactFromUrl();
      }
      if (!primaryContact && (emailParam || phoneParam) && !addedNewContactFromUrl) {
        const formFromUrl = buildFormFromUrlParams(params);
        setFormData((prev) => ({
          ...prev,
          email: formFromUrl.email || prev.email,
          phone: formFromUrl.phone || prev.phone,
          name_first: formFromUrl.name_first || prev.name_first,
          name_last: formFromUrl.name_last || prev.name_last,
          placeRecommendedTerminal: formFromUrl.placeRecommendedTerminal || prev.placeRecommendedTerminal,
          statusStage: prev.statusStage || formFromUrl.statusStage || "Nowy",
          dateContactCustomer: prev.dateContactCustomer || formFromUrl.dateContactCustomer || toDatetimeLocal(new Date()),
          selectedElectricalService: formFromUrl.selectedElectricalService || prev.selectedElectricalService,
          selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService || prev.selectedPowerCompensationService,
          selectedCashLessPaymentService: formFromUrl.selectedCashLessPaymentService || prev.selectedCashLessPaymentService,
          selectedTrainingService: formFromUrl.selectedTrainingService || prev.selectedTrainingService,
          city: formFromUrl.city || prev.city,
          streetBuildingNumber: formFromUrl.streetBuildingNumber || prev.streetBuildingNumber,
          zipCode: formFromUrl.zipCode || prev.zipCode,
          comments: formFromUrl.comments || prev.comments,
          selectedTypeOfBuilding: formFromUrl.selectedTypeOfBuilding || prev.selectedTypeOfBuilding,
          selectedNumberOfStoreys: formFromUrl.selectedNumberOfStoreys || prev.selectedNumberOfStoreys,
          selectednumberofsquaremetersofthebuilding: formFromUrl.selectednumberofsquaremetersofthebuilding || prev.selectednumberofsquaremetersofthebuilding,
          priceForElectricalInspection: formFromUrl.priceForElectricalInspection || prev.priceForElectricalInspection,
          selectedHasPhotovoltaics: formFromUrl.selectedHasPhotovoltaics || prev.selectedHasPhotovoltaics,
        }));
        if (openNewFromUrl) {
          openNewContactDraft(formFromUrl.email || "", formFromUrl.phone || "", "", {
            name_first: formFromUrl.name_first,
            name_last: formFromUrl.name_last,
            city: formFromUrl.city,
            streetBuildingNumber: formFromUrl.streetBuildingNumber,
            zipCode: formFromUrl.zipCode,
            selectedTypeOfBuilding: formFromUrl.selectedTypeOfBuilding,
            selectedNumberOfStoreys: formFromUrl.selectedNumberOfStoreys,
            selectednumberofsquaremetersofthebuilding: formFromUrl.selectednumberofsquaremetersofthebuilding,
            priceForElectricalInspection: formFromUrl.priceForElectricalInspection,
            selectedHasPhotovoltaics: formFromUrl.selectedHasPhotovoltaics,
            dateContactCustomer: formFromUrl.dateContactCustomer,
            placeRecommendedTerminal: formFromUrl.placeRecommendedTerminal,
            selectedElectricalService: formFromUrl.selectedElectricalService,
            selectedPowerCompensationService: formFromUrl.selectedPowerCompensationService,
            statusStage: formFromUrl.statusStage,
            leadStage: formFromUrl.leadStage || formFromUrl.statusStage,
          });
          requestAnimationFrame(() => {
            newContactDraftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      if (requestId !== contactsRequestIdRef.current) return;
      setError(`Błąd ładowania kontaktów: ${err.message}`);
      console.error(err);
    } finally {
      if (requestId === contactsRequestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  const buildFormDataFromContact = (contact) => {
    const formatDateTime = (dateStr) => {
      if (!dateStr) return "";
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const rawPower = contact?.field_value_354 || "";
    const trimmedPower = rawPower.trim();
    let normalizedPower = "";
    if (trimmedPower.includes("Usługa kompensacji mocy biernej")) {
      normalizedPower = "Usługa kompensacji mocy biernej";
    } else if (trimmedPower.includes("Usługa kompensacji mocy")) {
      normalizedPower = "Usługa kompensacji mocy";
    } else {
      normalizedPower = trimmedPower;
    }

    return {
      name_first: contact?.name_first || "",
      name_last: contact?.name_last || "",
      email: contact?.email || "",
      phone: contact?.phone || "",
      city: contact?.field_value_18 || "",
      streetBuildingNumber: contact?.field_value_52 || "",
      zipCode: contact?.field_value_53 || "",
      companyTaxNumber: contact?.field_value_120 || "",
      companyName: contact?.field_value_147 || "",
      companyStreet: joinStreetAndBuilding(
        joinStreetAndBuilding(contact?.field_value_148, contact?.field_value_149),
        contact?.field_value_150
      ),
      companyZipCode: contact?.field_value_151 || "",
      companyCity: contact?.field_value_152 || "",
      compensationStreet: joinStreetAndBuilding(
        contact?.field_value_364,
        contact?.field_value_365
      ),
      compensationZipCode: contact?.field_value_366 || "",
      compensationCity: contact?.field_value_367 || "",
      inspectionPointName: contact?.field_value_372 || "",
      inspectionPointStreet: joinStreetAndBuilding(
        contact?.field_value_368,
        contact?.field_value_369
      ),
      inspectionPointZipCode: contact?.field_value_370 || "",
      inspectionPointCity: contact?.field_value_371 || "",
      inspectionPointFirstName: contact?.field_value_374 || "",
      inspectionPointLastName: contact?.field_value_375 || "",
      inspectionPointPhone: contact?.field_value_376 || "",
      inspectionPointEmail: contact?.field_value_411 || "",
      inspectionPoint2Name: contact?.field_value_377 || "",
      inspectionPoint2Street: contact?.field_value_378 || "",
      inspectionPoint2ZipCode: contact?.field_value_379 || "",
      inspectionPoint2City: contact?.field_value_380 || "",
      inspectionPoint2FirstName: contact?.field_value_381 || "",
      inspectionPoint2LastName: contact?.field_value_382 || "",
      inspectionPoint2Phone: contact?.field_value_383 || "",
      inspectionPoint2Email: contact?.field_value_412 || "",
      inspectionPoint3Name: contact?.field_value_384 || "",
      inspectionPoint3Street: contact?.field_value_385 || "",
      inspectionPoint3ZipCode: contact?.field_value_386 || "",
      inspectionPoint3City: contact?.field_value_387 || "",
      inspectionPoint3FirstName: contact?.field_value_388 || "",
      inspectionPoint3LastName: contact?.field_value_389 || "",
      inspectionPoint3Phone: contact?.field_value_390 || "",
      inspectionPoint3Email: contact?.field_value_413 || "",
      ...inspectionPointServiceValuesFromContact(contact, toDateInputValue),
      networkMeasurementStartDate: toDatetimeLocalInputValue(contact?.field_value_361 || ""),
      networkMeasurementStopDate: toDatetimeLocalInputValue(contact?.field_value_362 || "", true),
      measurementMeterSerialNumber: contact?.field_value_363 || "",
      customerStatus: contact?.field_value_115 || "",
      dateContactCustomer: formatDateTime(contact?.field_value_171),
      comments: contact?.field_value_116 || "",
      selectedElectricalService: contact?.field_value_339 || "",
      selectedCashLessPaymentService: contact?.field_value_340 || "",
      selectedPowerCompensationService: normalizedPower,
      selectedTrainingService: contact?.field_value_341 || "",
      placeRecommendedTerminal: contact?.field_value_86 || "",
      selectedOptionCompanyOfTerminal: contact?.field_value_112 || "",
      statusStage: contact?.field_value_357 || "",
      earthingSystemType: contact?.field_value_353 || "",
      selectedHasPhotovoltaics: contact?.field_value_350 || "",
      selectedTypeOfBuilding: contact?.field_value_342 || "",
      selectedNumberOfStoreys: contact?.field_value_343 || "",
      selectednumberofsquaremetersofthebuilding: contact?.field_value_344 || "",
      priceForElectricalInspection: contact?.field_value_345 || "",
      electricalInspectionDate1: toDateInputValue(contact?.field_value_360 || ""),
      priceForadditionalElectricalServices: contact?.field_value_349 || "",
      electricalInspectiontime: contact?.field_value_351 || "",
      additionalelectricalservicetime: contact?.field_value_352 || "",
      reactivePowerCompensationPrice: contact?.field_value_358 || "",
      averageMonthlyReactivePowerCost: contact?.field_value_359 || "",
      compensationInvestmentPaybackMonths:
        investmentPaybackMonths(contact?.field_value_358 || "", contact?.field_value_359 || "") ||
        contact?.field_value_373 ||
        "",
      idCompensatorLopi: contact?.field_value_355 || "",
      serialNumberCompensatorLopi: contact?.field_value_356 || "",
      selectedStatusSentOffer: contact?.field_value_234 || "",
      selectedStatusOpenOffer: contact?.field_value_114 || "",
    };
  };

  const populateForm = (contact) => {
    if (String(contact?.sid) === "new") return;
    const base = buildFormDataFromContact(contact);
    const params = new URLSearchParams(window.location.search);
    const urlPlace = params.get("a") || "";
    const urlElectrical = params.get("selectedElectricalService") || "";
    const urlPowerComp = params.get("selectedPowerCompensationService") || "";
    const urlCashless = params.get("selectedCashLessPaymentService") || "";
    const urlTraining = params.get("selectedTrainingService") || "";
    if (urlPlace) base.placeRecommendedTerminal = urlPlace;
    if (urlElectrical) base.selectedElectricalService = /elektryczna/i.test(urlElectrical) ? "Usługa elektryczna" : urlElectrical;
    if (urlPowerComp) base.selectedPowerCompensationService = /kompensacj|mocy biernej/i.test(urlPowerComp) ? "Usługa kompensacji mocy" : urlPowerComp;
    if (urlCashless) base.selectedCashLessPaymentService = urlCashless;
    if (urlTraining) base.selectedTrainingService = urlTraining;
    setFormData((prev) => {
      const sameContact =
        String(contact?.sid) !== "new" &&
        String(expandedContactSid) === String(contact.sid);
      if (!sameContact) return base;
      const next = { ...base };
      Object.keys(prev).forEach((key) => {
        const prevVal = prev[key];
        if (prevVal != null && String(prevVal).trim() !== "") {
          next[key] = prevVal;
        }
      });
      return next;
    });
  };

  const rememberFilledCardSource = useCallback((kind, pointId = 1) => {
    lastFilledCardSourceRef.current = { kind, pointId };
    setSelectedDriveTarget(kind);
    if (kind === "inspection") setSelectedInspectionPoint(pointId);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const source = sourceKindFromFormField(name);
    if (source) rememberFilledCardSource(source.kind, source.pointId);
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "reactivePowerCompensationPrice" || name === "averageMonthlyReactivePowerCost") {
        next.compensationInvestmentPaybackMonths = investmentPaybackMonths(
          next.reactivePowerCompensationPrice,
          next.averageMonthlyReactivePowerCost
        );
      }
      return next;
    });
  };

  /** Komentarz z karty: najpierw ref (wpisywanie/dyktowanie), potem draft w state. */
  const getLiveCardComment = useCallback(
    (sid, fallback) => {
      const key = String(sid ?? "");
      if (cardCommentsDraftRef.current.has(key)) return cardCommentsDraftRef.current.get(key);
      if (cardCommentsDraft.has(key)) return cardCommentsDraft.get(key);
      return fallback;
    },
    [cardCommentsDraft]
  );

  const commitCardCommentDraft = useCallback((sid, val, baseline = "") => {
    const key = String(sid ?? "");
    const v = val ?? "";
    const base = baseline ?? "";
    if (v === base) cardCommentsDraftRef.current.delete(key);
    else cardCommentsDraftRef.current.set(key, v);
    setCardCommentsDraft((prev) => {
      const cur = prev.has(key) ? prev.get(key) : undefined;
      if (v === base) {
        if (!prev.has(key)) return prev;
        const next = new Map(prev);
        next.delete(key);
        return next;
      }
      if (cur === v) return prev;
      const next = new Map(prev);
      next.set(key, v);
      return next;
    });
    if (key === "new") {
      setFormData((prev) => (prev.comments === v ? prev : { ...prev, comments: v }));
    }
  }, []);

  const openContactCard = (contact) => {
    if (!contact?.sid) return;
    setContacts((prev) => {
      if (prev.some((c) => String(c.sid) === String(contact.sid))) return prev;
      return [contact, ...prev];
    });
    setPrimaryContactSid(contact.sid);
    setExpandedContactSid(contact.sid);
    setEditingContact(contact);
    setSelectedDriveTarget("contact");
    setSelectedInspectionPoint(1);
    lastFilledCardSourceRef.current = { kind: "contact", pointId: 1 };
    populateForm(contact);
    void refreshCallSummariesForContact(contact);
    const newParams = new URLSearchParams(window.location.search);
    applyLeadCardUrlParams(newParams, contact);
    const newUrl = window.location.pathname + (newParams.toString() ? `?${newParams.toString()}` : "");
    window.history.pushState({}, "", newUrl);
    window.setTimeout(() => {
      const el = document.querySelector(`[data-contact-sid="${String(contact.sid)}"]`);
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
    }, 80);
  };

  const handleOpenBookedClient = async (item) => {
    const normalizePhone = (s) => String(s || "").replace(/\D/g, "").slice(-9);
    const phone = normalizePhone(item?.phone);
    const firstName = String(item?.title || "").trim().split(/\s+/)[0] || "";
    let match = null;
    if (phone) {
      match = contacts.find((c) => normalizePhone(c.phone) === phone) || null;
    }
    if (!match && firstName.length > 1) {
      const loc = `${item?.location || ""} ${(item?.details || []).join(" ")}`.toLowerCase();
      const sameName = contacts.filter((c) =>
        String(c.name_first || "").trim().toLowerCase() === firstName.toLowerCase()
      );
      match = sameName.find((c) => {
        const street = String(c.field_value_52 || "").trim().toLowerCase();
        return street && loc.includes(street.split(/\s+/)[0]);
      }) || (sameName.length === 1 ? sameName[0] : null);
    }
    if (!match && phone) {
      try {
        const res = await searchContacts("", phone);
        match = Array.isArray(res?.contacts) ? res.contacts[0] : null;
      } catch (e) {
        console.warn("[LeadsPage] searchContacts z kafelka kalendarza:", e);
      }
    }
    if (!match) {
      setMessage("Nie znaleziono karty klienta dla tego terminu.");
      window.setTimeout(() => setMessage(""), 8000);
      return;
    }
    openContactCard(match);
  };

  const handleContactClick = (contact) => {
    // Toggle expand/collapse
    if (expandedContactSid === contact.sid) {
      if (contact?.sid === "new") {
        persistLocalNewContactDraft(formData);
      }
      setExpandedContactSid(null);
      setEditingContact(null);
      // Parametry URL pozostają bez zmian
      // primaryContactSid pozostaje ustawiony - kontakt z URL zawsze na górze
    } else {
      setExpandedContactSid(contact.sid);
      setEditingContact(contact);
      setSelectedDriveTarget("contact");
      setSelectedInspectionPoint(1);
      lastFilledCardSourceRef.current = { kind: "contact", pointId: 1 };
      if (contact?.sid !== "new") {
      populateForm(contact);
      void refreshCallSummariesForContact(contact);
      }
      // Aktualizuj URL: mail/phone + sid + nip
      const newParams = new URLSearchParams(window.location.search);
      applyLeadCardUrlParams(newParams, contact);
      const newUrl = window.location.pathname + (newParams.toString() ? `?${newParams.toString()}` : "");
      window.history.pushState({}, "", newUrl);
      
      // Jeśli kontakt ma email w URL (lub właśnie go dodaliśmy), ustaw jako primary
      const currentEmailParam = newParams.get("mail") || "";
      if (currentEmailParam && contact.email && contact.email.toLowerCase() === currentEmailParam.toLowerCase()) {
        setPrimaryContactSid(contact.sid);
      } else if (contact?.sid && contact.sid !== "new") {
        setPrimaryContactSid(contact.sid);
      }
    }
  };

  const closeSummaryForContact = (contactSid, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const sid = String(contactSid ?? "");
    if (!sid) return;
    setSummaryMap((prev) => {
      const next = new Map(prev);
      next.delete(sid);
      return next;
    });
  };

  const closeMailForContact = (contactSid, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const sid = String(contactSid ?? "");
    if (!sid) return;
    // Tylko zamknij widok historii maili, nie usuwaj danych z mailMap
    setOpenMailThreads((prev) => {
      const next = new Map(prev);
      next.set(sid, false);
      return next;
    });
  };

  // Helper functions for mail formatting
  const escapeHtml = (s) =>
    (s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const sanitizeEmailHtml = (unsafeHtml) => {
    if (!unsafeHtml) return "";

    const parser = new DOMParser();
    const doc = parser.parseFromString(String(unsafeHtml), "text/html");

    // Usuń potencjalnie niebezpieczne tagi
    doc.querySelectorAll("script, style, iframe, object, embed, link, meta").forEach((n) => n.remove());

    // Usuń event handlery i javascript: w href/src
    doc.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = String(attr.value || "").trim();

        if (name.startsWith("on")) {
          el.removeAttribute(attr.name);
          return;
        }

        if ((name === "href" || name === "src") && /^javascript:/i.test(val)) {
          el.removeAttribute(attr.name);
          return;
        }

        // usuń style inline (żeby mail nie „rozjeżdżał” layoutu CRM)
        if (name === "style") el.removeAttribute("style");
      });

      if (el.tagName === "A") {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    });

    return doc.body.innerHTML || "";
  };

  const htmlToText = (html) => {
    if (!html) return "";
    const doc = new DOMParser().parseFromString(String(html), "text/html");
    return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
  };

  const formatMailDate = (raw) => {
    if (!raw) return "";
    const d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    return d.toLocaleString("pl-PL", {
      timeZone: "Europe/Warsaw",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Funkcja pomocnicza do zapisywania mailMap do sessionStorage
  const saveMailMapToStorage = (sid, items) => {
    if (!items || !Array.isArray(items) || items.length === 0) return;
    try {
      const stored = window.sessionStorage.getItem("leadsMailMap") || "{}";
      const parsed = JSON.parse(stored);
      parsed[sid] = { items };
      window.sessionStorage.setItem("leadsMailMap", JSON.stringify(parsed));
    } catch (e) {
      console.warn("Nie udało się zapisać mailMap do sessionStorage:", e);
    }
  };

  const patchMailMapForSid = (sid, patch) => {
    setMailMap((prev) => {
      const next = new Map(prev);
      const cur = next.get(sid) || {};
      next.set(sid, { ...cur, ...patch });
      return next;
    });
    setMailMapUpdateCounter((c) => c + 1);
  };

  const renderTauronSearchStatus = (mail) => {
    const t = mail?.tauronSearch;
    if (!t) return null;
    let className = "contact-mail-thread__tauron";
    let text = "";
    if (t.loading) {
      text = "⏳ Szukam odpowiedzi TAURON o typ sieci (to nie jest mail do klienta)…";
    } else if (t.found && t.earthing_system) {
      className += " contact-mail-thread__tauron--ok";
      text = `Typ sieci z TAURON: ${t.earthing_system}`;
    } else {
      className += " contact-mail-thread__tauron--warn";
      text = t.message || "Nie znaleziono odpowiedzi TAURON o typ sieci dla tego adresu.";
    }
    return (
      <div className={className} role="status">
        {text}
      </div>
    );
  };

  const searchTauronEarthingAtAddress = async (city, streetBuildingNumber, zipCode) => {
    let tauronResult = await getTauronEarthingByAddress(city, streetBuildingNumber, zipCode);
    const tauronIncomplete = (r) => !r?.ok || !r?.found || !r?.earthing_system;
    if (tauronIncomplete(tauronResult)) {
      await syncImapToJson({
        folder: "MAILBOX",
        matchSubject: `dla ${city}, ${streetBuildingNumber}`,
        max: 20,
        repairEmpty: 0,
      });
      tauronResult = await getTauronEarthingByAddress(city, streetBuildingNumber, zipCode);
    }
    const caseIdSync = String(tauronResult?.case_id || "").trim();
    if (tauronIncomplete(tauronResult) && caseIdSync) {
      await syncImapToJson({
        folder: "MAILBOX",
        matchSubject: caseIdSync,
        max: 20,
        repairEmpty: 0,
      });
      tauronResult = await getTauronEarthingByAddress(city, streetBuildingNumber, zipCode);
    }
    return tauronResult;
  };

  const tauronSearchReasonHint = (tauronResult) => {
    const reason = tauronResult?.error || tauronResult?.reason || "";
    if (reason === "no_mails_json") return " Brak zsynchronizowanych maili TAURON w skrzynce.";
    if (reason === "no_tauron_reply_in_thread" || reason === "no_tauron_reply_in_fallback") {
      return " Nie ma jeszcze odpowiedzi TAURON dla tego adresu.";
    }
    if (reason === "only_ticket_ack") {
      return " Jest tylko potwierdzenie zgłoszenia TAURON — brak jeszcze treści z typem sieci.";
    }
    if (reason === "no_match_in_candidates") {
      return " Jest mail TAURON, ale nie dało się odczytać typu sieci (TT / TN-C / TN-S).";
    }
    if (tauronResult?.error) return ` ${tauronResult.error}`;
    return "";
  };

  const checkInspectionPointNetwork = async (contact, pointId) => {
    const area = getInspectionPointArea(pointId);
    const folder = pickInspectionFolderFields(area, formData, contact, true);
    const city = String(folder.city || "").trim();
    const streetBuildingNumber = String(folder.streetBuildingNumber || "").trim();
    const zipCode = String(folder.zipCode || "").trim();
    if (!city || !streetBuildingNumber) {
      alert(`Brak miasta lub ulicy w ${area.title}. Uzupełnij adres punktu, żeby sprawdzić sieć.`);
      return;
    }
    setNetworkCheckStatus({ pointId, loading: true });
    try {
      const tauronResult = await searchTauronEarthingAtAddress(city, streetBuildingNumber, zipCode);
      if (tauronResult?.ok && tauronResult?.found && tauronResult?.earthing_system) {
        const quoteRaw = (tauronResult.quote || "").trim();
        const quote = quoteRaw.length > 420 ? quoteRaw.slice(0, 420) + "…" : quoteRaw;
        const date = (tauronResult.date || "").trim();
        const caseId = (tauronResult.case_id || "").trim();
        const newEarthing = tauronResult.earthing_system;
        const confirmFill = window.confirm(
          `Znaleziono odpowiedź z TAURON dla adresu:\n` +
            `${city} ${streetBuildingNumber}${zipCode ? `, ${zipCode}` : ""}\n\n` +
            `Typ sieci: ${newEarthing}\n` +
            `${caseId ? `Numer sprawy: ${caseId}\n` : ""}` +
            `${date ? `Data maila: ${date}\n` : ""}` +
            `\nFragment maila:\n` +
            (quote ? quote : "(brak cytatu – odpowiedź była zbyt krótka lub nietypowa)") +
            `\n\nCzy uzupełnić typ uziemienia w ${area.title} i zapisać w CRM?`
        );
        if (confirmFill) {
          const earthingField = INSPECTION_POINT_SERVICE_FIELD_DEFS.find(
            (item) => item.canonicalTemplateKey === "earthingSystemType"
          );
          const formKey = earthingField ? earthingField.keys[pointId] : "earthingSystemType";
          const fid = earthingField ? earthingField.fids[pointId] : 353;
          await updateContact({
            email: contact.email || formData.email,
            earthingSystemType: newEarthing,
            onlyEarthing: true,
            earthingFid: fid,
          });
          setFormData((prev) => ({ ...prev, [formKey]: newEarthing }));
          setContacts((prev) =>
            prev.map((c) =>
              c.sid === contact.sid ? { ...c, [`field_value_${fid}`]: newEarthing } : c
            )
          );
          setEditingContact((prev) =>
            prev && String(prev.sid) === String(contact.sid)
              ? { ...prev, [`field_value_${fid}`]: newEarthing }
              : prev
          );
        }
        setNetworkCheckStatus({
          pointId,
          loading: false,
          found: true,
          earthing: newEarthing,
        });
        return;
      }
      const message =
        `Nie znaleziono typu sieci w mailach TAURON dla: ${city} ${streetBuildingNumber}.` +
        tauronSearchReasonHint(tauronResult);
      setNetworkCheckStatus({ pointId, loading: false, found: false, message });
      alert(message);
    } catch (err) {
      const message = `Błąd wyszukiwania TAURON: ${err?.message || err}`;
      setNetworkCheckStatus({ pointId, loading: false, found: false, message });
      alert(message);
    }
  };

  const loadMailThreadForContact = async (contact, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const sid = String(contact?.sid ?? "");
    const email = (contact?.email ?? "").trim();
    if (!sid || !email) return;

    setOpenMailThreads((prev) => {
      const next = new Map(prev);
      next.set(sid, true);
      return next;
    });

    setMailMap((prev) => {
      const next = new Map(prev);
      next.set(sid, { loading: true, syncing: true, items: null, error: null, syncError: null });
      return next;
    });

    const isExpandedEarly = String(expandedContactSid) === sid;
    const earthingValue = String(
      (isExpandedEarly ? formData.earthingSystemType : "") ||
        contact?.field_value_353 ||
        contact?.earthingSystemType ||
        ""
    ).trim();
    const city = String(
      (isExpandedEarly ? formData.city : "") || contact?.field_value_18 || ""
    ).trim();
    const streetBuildingNumber = String(
      (isExpandedEarly ? formData.streetBuildingNumber : "") ||
        contact?.field_value_52 ||
        contact?.field_value_19 ||
        ""
    ).trim();
    const zipCode = String(
      (isExpandedEarly ? formData.zipCode : "") || contact?.field_value_53 || ""
    ).trim();
    const shouldSearchTauron = earthingValue === "W trakcie weryfikacji-Typ sieci";
    const tauronJsonPromise =
      shouldSearchTauron && city && streetBuildingNumber
        ? getTauronEarthingByAddress(city, streetBuildingNumber, zipCode)
        : null;

    // 1) Dociągnij z IMAP maile FROM/TO tego adresu
    await syncImapToJson({
      folder: "MAILBOX",
      matchEmail: email,
      max: 50,
      repairEmpty: 5,
    });

    // 2) Pokaż historię z JSON (filtr From/To/Cc po stronie PHP) – to maile do/od klienta
    const mailResult = await getMailThread(email, 60);
    const items = mailResult.ok ? (mailResult.items ?? []) : [];

    setMailMap((prev) => {
      const next = new Map(prev);
      next.set(sid, {
        loading: false,
        syncing: false,
        items,
        error: mailResult.ok ? null : (mailResult.error ?? "Błąd pobierania historii maili."),
        syncError: null,
        tauronSearch: shouldSearchTauron ? { loading: true } : null,
      });
      return next;
    });
    if (mailResult.ok) {
      saveMailMapToStorage(sid, items);
    }
    setMailMapUpdateCounter((c) => c + 1);

    // Typ sieci „W trakcie weryfikacji” → szukaj odpowiedzi TAURON po adresie (nie w historii maili klienta)
    if (!shouldSearchTauron) return;

    if (!city || !streetBuildingNumber) {
      patchMailMapForSid(sid, {
        tauronSearch: {
          loading: false,
          found: false,
          skipped: true,
          message:
            "Typ sieci jest „W trakcie weryfikacji”, ale brakuje miasta lub ulicy — nie mogę wyszukać odpowiedzi TAURON.",
        },
      });
      return;
    }

    try {
      // Najpierw JSON (szybko, jeśli mail już jest). IMAP tylko po temacie, gdy brak wyniku —
      // nie zaciągaj całej korespondencji FROM tauron-dystrybucja.pl.
      let tauronResult = tauronJsonPromise ? await tauronJsonPromise : null;
      const tauronIncomplete = (r) => !r?.ok || !r?.found || !r?.earthing_system;
      if (tauronIncomplete(tauronResult)) {
        tauronResult = await searchTauronEarthingAtAddress(city, streetBuildingNumber, zipCode);
      }
        if (tauronResult?.ok && tauronResult?.found && tauronResult?.earthing_system) {
        patchMailMapForSid(sid, {
          tauronSearch: {
            loading: false,
            found: true,
            earthing_system: tauronResult.earthing_system,
          },
        });
          const quoteRaw = (tauronResult.quote || "").trim();
          const quote = quoteRaw.length > 420 ? quoteRaw.slice(0, 420) + "…" : quoteRaw;
          const date = (tauronResult.date || "").trim();
          const caseId = (tauronResult.case_id || "").trim();
          const msg =
            `Znaleziono odpowiedź z TAURON dla adresu:\n` +
            `${city} ${streetBuildingNumber}${zipCode ? `, ${zipCode}` : ""}\n\n` +
            `Typ sieci: ${tauronResult.earthing_system}\n` +
            `${caseId ? `Numer sprawy: ${caseId}\n` : ""}` +
            `${date ? `Data maila: ${date}\n` : ""}` +
            `\nFragment maila:\n` +
            (quote ? quote : "(brak cytatu – odpowiedź była zbyt krótka lub nietypowa)") +
            `\n\nCzy uzupełnić pole i zapisać w CRM?`;
          const confirmFill = window.confirm(msg);
          if (confirmFill) {
            await updateContact({
              email: contact.email,
              earthingSystemType: tauronResult.earthing_system,
              onlyEarthing: true,
            });
            const newEarthing = tauronResult.earthing_system;
            setContacts((prev) =>
              prev.map((c) =>
                c.sid === contact.sid ? { ...c, field_value_353: newEarthing } : c
              )
            );
            // Select „Typ uziemienia sieci” jest powiązany z formData – bez tego po OK nadal widać „W trakcie weryfikacji…”
            const sidStr = String(contact.sid ?? "");
            if (sidStr && String(expandedContactSid) === sidStr) {
              setFormData((prev) => ({ ...prev, earthingSystemType: newEarthing }));
            }
            setEditingContact((prev) =>
              prev && String(prev.sid) === sidStr
                ? { ...prev, field_value_353: newEarthing }
                : prev
            );
          }
        return;
      }

      patchMailMapForSid(sid, {
        tauronSearch: {
          loading: false,
          found: false,
          message:
            `Nie znaleziono typu sieci w mailach TAURON dla: ${city} ${streetBuildingNumber}.` +
            tauronSearchReasonHint(tauronResult),
        },
      });
      } catch (err) {
        console.error("tryUpdateEarthingFromTauron error:", err);
      patchMailMapForSid(sid, {
        tauronSearch: {
          loading: false,
          found: false,
          message: `Błąd wyszukiwania TAURON: ${err?.message || err}`,
        },
      });
    }
  };

  const loadSummaryForContact = async (contact, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const sid = String(contact?.sid ?? "");
    const phone = (contact?.phone ?? "").trim();
    if (!sid || !phone) return;

    setSummaryMap((prev) => {
      const next = new Map(prev);
      next.set(sid, { loading: true, text: null, error: null });
      return next;
    });

    const result = await getCentralkaSummary(phone);
    
    // Jeśli brak JSON, automatycznie uruchom Centralkę V2 (TX + analiza)
    if (!result.ok && result.error === "Brak pliku JSON z transkrypcjami dla tego numeru.") {
      setSummaryMap((prev) => {
        const next = new Map(prev);
        next.set(sid, { loading: true, text: null, error: null, transcribing: true });
        return next;
      });

      const transcribeResult = await transcribeCentralkaForPhone(phone);
      
      if (!transcribeResult.ok) {
        setSummaryMap((prev) => {
          const next = new Map(prev);
          next.set(sid, {
            loading: false,
            text: null,
            error: `Błąd Centralki V2: ${transcribeResult.error}`,
            transcribing: false,
          });
          return next;
        });
        return;
      }

      setSummaryMap((prev) => {
        const next = new Map(prev);
        next.set(sid, { loading: true, text: null, error: null, transcribing: false, waiting: true });
        return next;
      });

      const retryResult = await pollCentralkaSummary(phone, { attempts: 12, delayMs: 5000 });
      setSummaryMap((prev) => {
        const next = new Map(prev);
        next.set(sid, {
          loading: false,
          text: retryResult.ok ? retryResult.summary : null,
          error: retryResult.ok ? null : (retryResult.error ?? "Błąd pobierania podsumowania po TX V2."),
          waiting: false,
        });
        return next;
      });
      if (retryResult.ok) patchActivityCalls(sid, retryResult.callCount, retryResult.color);
      return;
    }

    // Jeśli JSON istnieje, sprawdź czy są nowe nagrania do dogrania
    if (result.ok && result.lastTimestamp) {
      const lastDate = new Date(result.lastTimestamp);
      const now = new Date();
      
      if (!isNaN(lastDate.getTime())) {
        const diffMinutes = (now.getTime() - lastDate.getTime()) / (60 * 1000);
        
        // Jeśli od ostatniego nagrania minęło więcej niż 5 minut → dograj nowe nagrania
        if (diffMinutes >= 5) {
          const pad = (n) => String(n).padStart(2, "0");
          const fmt = (d) =>
            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
            `${pad(d.getHours())}:${pad(d.getMinutes())}`;
          
          // Od ostatniego timestampu - 1 minuta zapasu
          const fromDate = new Date(lastDate.getTime() - 60 * 1000);
          
          setSummaryMap((prev) => {
            const next = new Map(prev);
            next.set(sid, { loading: true, text: result.summary, error: null, fetchingNew: true });
            return next;
          });

          const transcribeResult = await transcribeCentralkaForPhone(phone, fmt(fromDate), fmt(now));
          
          if (transcribeResult.ok) {
            setSummaryMap((prev) => {
              const next = new Map(prev);
              next.set(sid, { loading: true, text: result.summary, error: null, fetchingNew: false, waiting: true });
              return next;
            });

            const updatedResult = await pollCentralkaSummary(phone, { attempts: 10, delayMs: 4000 });
            setSummaryMap((prev) => {
              const next = new Map(prev);
              next.set(sid, {
                loading: false,
                text: updatedResult.ok ? updatedResult.summary : result.summary,
                error: updatedResult.ok ? null : (updatedResult.error ?? null),
                waiting: false,
              });
              return next;
            });
            if (updatedResult.ok) patchActivityCalls(sid, updatedResult.callCount, updatedResult.color);
            return;
          } else {
            // Błąd dogrywania - pokaż istniejące podsumowanie (+ komunikat jeśli legacy)
            setSummaryMap((prev) => {
              const next = new Map(prev);
              next.set(sid, {
                loading: false,
                text: result.summary,
                error: transcribeResult.legacy ? transcribeResult.error : null,
                fetchingNew: false,
              });
              return next;
            });
            return;
          }
        }
      }
    }

    // Normalny przypadek - podsumowanie istnieje lub inny błąd
    setSummaryMap((prev) => {
      const next = new Map(prev);
      next.set(sid, {
        loading: false,
        text: result.ok ? result.summary : null,
        error: result.ok ? null : (result.error ?? "Błąd pobierania podsumowania."),
      });
      return next;
    });
    if (result.ok) patchActivityCalls(sid, result.callCount, result.color);
  };

  // Mapowanie kluczy form_fields z JSON centralki na klucze formData i etykiety (jak w crm.js applyCentralkaFormFieldsToRow)
  const CENTRALKA_FIELD_MAP = {
    selectedTypeOfBuilding: { formDataKey: "selectedTypeOfBuilding", label: "Rodzaj budynku" },
    selectednumberofstoreys: { formDataKey: "selectedNumberOfStoreys", label: "Liczba kondygnacji" },
    selectednumberofsquaremetersofthebuilding: { formDataKey: "selectednumberofsquaremetersofthebuilding", label: "Powierzchnia" },
    city: { formDataKey: "city", label: "Miasto" },
    streetBuildingNumber: { formDataKey: "streetBuildingNumber", label: "Ulica i numer" },
    zipCode: { formDataKey: "zipCode", label: "Kod pocztowy" },
    priceForElectricalInspection: { formDataKey: "priceForElectricalInspection", label: "Cena przeglądu" },
    selectedHasPhotovoltaics: { formDataKey: "selectedHasPhotovoltaics", label: "Fotowoltaika" },
    nameFirst: { formDataKey: "name_first", label: "Imię" },
    nameLast: { formDataKey: "name_last", label: "Nazwisko" },
    email: { formDataKey: "email", label: "E-mail" },
    phone: { formDataKey: "phone", label: "Telefon" },
    dateContactCustomer: { formDataKey: "dateContactCustomer", label: "Data kontaktu" },
    service: { formDataKey: "selectedElectricalService", label: "Usługa" },
    selectedElectricalService: { formDataKey: "selectedElectricalService", label: "Usługa elektryczna" },
    selectedPowerCompensationService: { formDataKey: "selectedPowerCompensationService", label: "Kompensacja mocy" },
    placeRecommendedTerminal: { formDataKey: "placeRecommendedTerminal", label: "Miejsce pozyskania" },
  };

  const loadCentralkaFormFieldsForContact = async (contact, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const sid = String(contact?.sid ?? "");
    const phone = (contact?.phone ?? "").trim();
    if (!sid || !phone) return;

    setCentralkaFormFieldsBySid((prev) => {
      const next = new Map(prev);
      next.set(sid, { formFields: null, loading: true, error: null, hiddenKeys: new Set() });
      return next;
    });

    const result = await getCentralkaFormFields(phone);

    setCentralkaFormFieldsBySid((prev) => {
      const next = new Map(prev);
      if (result.ok) {
        next.set(sid, {
          formFields: result.formFields,
          loading: false,
          error: null,
          hiddenKeys: new Set(),
        });
      } else {
        next.set(sid, {
          formFields: null,
          loading: false,
          error: result.error ?? "Błąd ładowania danych z transkrypcji.",
          hiddenKeys: new Set(),
        });
      }
      return next;
    });
  };

  const acceptCentralkaField = (contactSid, apiKey, suggestedValue) => {
    const mapping = CENTRALKA_FIELD_MAP[apiKey];
    if (!mapping) return;
    const formDataKey = mapping.formDataKey;
    const isEditingThisContact = String(editingContact?.sid) === String(contactSid) || String(primaryContactSid) === String(contactSid);
    if (isEditingThisContact) {
      let value = suggestedValue;
      if (typeof value === "string") value = value.trim();
      if (formDataKey === "dateContactCustomer" && value && value.includes(" ") && !value.includes("T")) {
        value = value.replace(" ", "T");
      }
      if (apiKey === "service") {
        const blob = String(value || "").toLowerCase();
        setFormData((prev) => ({
          ...prev,
          selectedElectricalService: /elektryczn|przegl/.test(blob) ? "Usługa elektryczna" : prev.selectedElectricalService,
          selectedPowerCompensationService: /kompensacj|biernej/.test(blob) ? "Usługa kompensacji mocy" : prev.selectedPowerCompensationService,
        }));
      } else {
        if (formDataKey === "selectedElectricalService" && /elektryczn/i.test(value)) {
          value = "Usługa elektryczna";
        }
        if (formDataKey === "selectedPowerCompensationService" && /kompensacj|biernej/i.test(value)) {
          value = "Usługa kompensacji mocy";
      }
      setFormData((prev) => ({ ...prev, [formDataKey]: value ?? "" }));
      }
    }
    setCentralkaFormFieldsBySid((prev) => {
      const next = new Map(prev);
      const entry = next.get(contactSid);
      if (!entry) return next;
      const newHidden = new Set(entry.hiddenKeys || []);
      newHidden.add(apiKey);
      next.set(contactSid, { ...entry, hiddenKeys: newHidden });
      return next;
    });
  };

  const rejectCentralkaField = (contactSid, apiKey) => {
    setCentralkaFormFieldsBySid((prev) => {
      const next = new Map(prev);
      const entry = next.get(contactSid);
      if (!entry) return next;
      const newHidden = new Set(entry.hiddenKeys || []);
      newHidden.add(apiKey);
      next.set(contactSid, { ...entry, hiddenKeys: newHidden });
      return next;
    });
  };

  const closeCentralkaFormFields = (contactSid, e) => {
    if (e) e.stopPropagation();
    setCentralkaFormFieldsBySid((prev) => {
      const next = new Map(prev);
      next.delete(contactSid);
      return next;
    });
  };

  const renderCentralkaFormFieldsPanel = (contact) => {
    const contactSid = String(contact.sid || "");
    const centralkaData = centralkaFormFieldsBySid.get(contactSid);
    if (!centralkaData) return null;
    if (centralkaData.loading) {
      return (
        <div className="contact-centralka-form-fields contact-centralka-form-fields--loading" onClick={(e) => e.stopPropagation()}>
          <div className="contact-centralka-form-fields__title">Dane z transkrypcji (centralka)</div>
          <div className="contact-centralka-form-fields__body">Ładowanie…</div>
        </div>
      );
    }
    if (centralkaData.error) {
      return (
        <div className="contact-centralka-form-fields contact-centralka-form-fields--error" onClick={(e) => e.stopPropagation()}>
          <div className="contact-centralka-form-fields__title">
            <span>Dane z transkrypcji (centralka)</span>
            <button type="button" className="contact-centralka-form-fields__close" onClick={(e) => closeCentralkaFormFields(contactSid, e)} aria-label="Zamknij">×</button>
          </div>
          <div className="contact-centralka-form-fields__body">{centralkaData.error}</div>
        </div>
      );
    }
    const formFields = centralkaData.formFields || {};
    const hiddenKeys = centralkaData.hiddenKeys || new Set();
    const isEditingThisContact = String(editingContact?.sid) === contactSid || String(primaryContactSid) === contactSid;
    const getCurrentValue = (formDataKey) => {
      if (isEditingThisContact) return formData[formDataKey] ?? "";
      if (formDataKey === "city") return contact.field_value_18 ?? "";
      if (formDataKey === "selectedTypeOfBuilding") return contact.field_value_342 ?? "";
      return contact[formDataKey] ?? "";
    };
    const normalizeForCompare = (val, formDataKey) => {
      const s = (val ?? "").toString().trim();
      if (formDataKey === "dateContactCustomer" && s) return s.replace(" ", "T");
      return s;
    };
    const entries = Object.entries(CENTRALKA_FIELD_MAP).filter(([apiKey]) => {
      const val = formFields[apiKey];
      if (val == null || String(val).trim() === "" || hiddenKeys.has(apiKey)) return false;
      const mapping = CENTRALKA_FIELD_MAP[apiKey];
      const current = normalizeForCompare(getCurrentValue(mapping.formDataKey), mapping.formDataKey);
      const suggested = normalizeForCompare(val, mapping.formDataKey);
      return current !== suggested;
    });
    if (entries.length === 0) {
      return (
        <div className="contact-centralka-form-fields" onClick={(e) => e.stopPropagation()}>
          <div className="contact-centralka-form-fields__title">
            <span>Dane z transkrypcji (centralka)</span>
            <button type="button" className="contact-centralka-form-fields__close" onClick={(e) => closeCentralkaFormFields(contactSid, e)} aria-label="Zamknij">×</button>
          </div>
          <div className="contact-centralka-form-fields__body">Brak nowych wartości do zaakceptowania (wszystkie odrzucone lub puste).</div>
        </div>
      );
    }
    return (
      <div className="contact-centralka-form-fields" onClick={(e) => e.stopPropagation()}>
        <div className="contact-centralka-form-fields__title">
          <span>Dane z transkrypcji (centralka)</span>
          <button type="button" className="contact-centralka-form-fields__close" onClick={(e) => closeCentralkaFormFields(contactSid, e)} aria-label="Zamknij">×</button>
        </div>
        <div className="contact-centralka-form-fields__body">
          <p className="contact-centralka-form-fields__hint">Zaakceptuj wartość z transkrypcji lub odrzuć. Zaakceptowane trafią do formularza (jeśli ten kontakt jest edytowany).</p>
          <ul className="contact-centralka-form-fields__list">
            {entries.map(([apiKey, { formDataKey, label }]) => {
              const suggested = (formFields[apiKey] ?? "").toString().trim();
              const current = getCurrentValue(formDataKey) ?? "";
              return (
                <li key={apiKey} className="contact-centralka-form-fields__item">
                  <span className="contact-centralka-form-fields__label">{label}:</span>
                  <span className="contact-centralka-form-fields__current">{current || "—"}</span>
                  <span className="contact-centralka-form-fields__arrow">→</span>
                  <span className="contact-centralka-form-fields__suggested">{suggested}</span>
                  <span className="contact-centralka-form-fields__actions">
                    <button type="button" className="contact-centralka-form-fields__btn contact-centralka-form-fields__btn--accept" onClick={() => acceptCentralkaField(contactSid, apiKey, suggested)}>Zaakceptuj</button>
                    <button type="button" className="contact-centralka-form-fields__btn contact-centralka-form-fields__btn--reject" onClick={() => rejectCentralkaField(contactSid, apiKey)}>Odrzuć</button>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  };

  // Mail compose helper functions
  const normalizeReSubject = (subj) => {
    subj = (subj || "").trim();
    if (!subj) return "Re: (bez tematu)";
    return /^re:/i.test(subj) ? subj : `Re: ${subj}`;
  };

  const normalizeFwdSubject = (subj) => {
    subj = (subj || "").trim();
    if (!subj) return "Fwd: (bez tematu)";
    return /^(fwd:|fw:)/i.test(subj) ? subj : `Fwd: ${subj}`;
  };

  /** Czyści treść cytowanego maila: usuwa literalne <mailto:...>, wstawia nowe linie przed nagłówkami (From/Sent/To/Subject, Od/Wysłane/Do). */
  const cleanBodyForQuote = (text) => {
    if (!text) return "";
    return String(text)
      .replace(/<mailto:([^>]*)>/gi, "$1")
      .replace(/\s+From:\s/gi, "\nFrom: ")
      .replace(/\s+Sent:\s/gi, "\nSent: ")
      .replace(/\s+To:\s/gi, "\nTo: ")
      .replace(/\s+Subject:\s/gi, "\nSubject: ")
      .replace(/\s+Reply-To:\s/gi, "\nReply-To: ")
      .replace(/\s+Od:\s/g, "\nOd: ")
      .replace(/\s+Wysłane:\s/g, "\nWysłane: ")
      .replace(/\s+Do:\s/g, "\nDo: ")
      .replace(/\s+Odp:\s/g, "\nOdp: ")
      .replace(/\s+DW:\s/g, "\nDW: ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  };

  const buildQuotedBlock = ({ from, date, body }) => {
    const normalized = cleanBodyForQuote(body);
    const cleanBody = normalized
      .replace(/\s+$/g, "")
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");

    return (
      `\n\n` +
      `— — — — — — — — — — — — — —\n` +
      `W dniu ${date} ${from} napisał(a):\n` +
      `${cleanBody}\n`
    );
  };

  const collectTemplateDataFromContact = (contact, formDataOverrides) => {
    const c = contact || {};
    const f = formDataOverrides || {};
    return {
      email: f.email ?? c.email ?? "",
      nameFirst: f.name_first ?? c.name_first ?? "",
      phone: f.phone ?? c.phone ?? "",
      city: f.city ?? c.field_value_18 ?? "",
      streetBuildingNumber: f.streetBuildingNumber ?? c.streetBuildingNumber ?? c.field_value_52 ?? c.field_value_19 ?? "",
      zipCode: f.zipCode ?? c.zipCode ?? c.field_value_53 ?? c.field_value_20 ?? "",
      companyName: f.companyName ?? c.companyName ?? c.field_value_147 ?? "",
      companyStreet: joinStreetAndBuilding(
        joinStreetAndBuilding(
          f.companyStreet ?? c.companyStreet ?? c.field_value_148,
          f.companyStreetNumber ?? c.companyStreetNumber ?? c.field_value_149
        ),
        f.companyPremisesNumber ?? c.companyPremisesNumber ?? c.field_value_150
      ),
      companyZipCode: f.companyZipCode ?? c.companyZipCode ?? c.field_value_151 ?? "",
      companyCity: f.companyCity ?? c.companyCity ?? c.field_value_152 ?? "",
      nazwafirmy: f.companyName ?? c.field_value_147 ?? "",
      nazwaulicyfirma: joinStreetAndBuilding(
        joinStreetAndBuilding(
          f.companyStreet ?? c.field_value_148,
          f.companyStreetNumber ?? c.field_value_149
        ),
        f.companyPremisesNumber ?? c.field_value_150
      ),
      numerulicafirma: "",
      numerlokalufirma: "",
      kodmiastafirma: f.companyZipCode ?? c.field_value_151 ?? "",
      miastofirmy: f.companyCity ?? c.field_value_152 ?? "",
      compensationStreet: joinStreetAndBuilding(
        f.compensationStreet ?? c.compensationStreet ?? c.field_value_364,
        f.compensationBuildingAndPremisesNumber ??
          c.compensationBuildingAndPremisesNumber ??
          c.field_value_365
      ),
      compensationZipCode: f.compensationZipCode ?? c.compensationZipCode ?? c.field_value_366 ?? "",
      compensationCity: f.compensationCity ?? c.compensationCity ?? c.field_value_367 ?? "",
      inspectionPointName: f.inspectionPointName ?? c.inspectionPointName ?? c.field_value_372 ?? "",
      inspectionPointStreet: joinStreetAndBuilding(
        f.inspectionPointStreet ?? c.inspectionPointStreet ?? c.field_value_368,
        f.inspectionPointBuildingAndPremisesNumber ??
          c.inspectionPointBuildingAndPremisesNumber ??
          c.field_value_369
      ),
      inspectionPointZipCode: f.inspectionPointZipCode ?? c.inspectionPointZipCode ?? c.field_value_370 ?? "",
      inspectionPointCity: f.inspectionPointCity ?? c.inspectionPointCity ?? c.field_value_371 ?? "",
      inspectionPointFirstName: f.inspectionPointFirstName ?? c.inspectionPointFirstName ?? c.field_value_374 ?? "",
      inspectionPointLastName: f.inspectionPointLastName ?? c.inspectionPointLastName ?? c.field_value_375 ?? "",
      inspectionPointPhone: f.inspectionPointPhone ?? c.inspectionPointPhone ?? c.field_value_376 ?? "",
      inspectionPointEmail: f.inspectionPointEmail ?? c.inspectionPointEmail ?? c.field_value_411 ?? "",
      inspectionPoint2Name: f.inspectionPoint2Name ?? c.inspectionPoint2Name ?? c.field_value_377 ?? "",
      inspectionPoint2Street: f.inspectionPoint2Street ?? c.inspectionPoint2Street ?? c.field_value_378 ?? "",
      inspectionPoint2ZipCode: f.inspectionPoint2ZipCode ?? c.inspectionPoint2ZipCode ?? c.field_value_379 ?? "",
      inspectionPoint2City: f.inspectionPoint2City ?? c.inspectionPoint2City ?? c.field_value_380 ?? "",
      inspectionPoint2FirstName: f.inspectionPoint2FirstName ?? c.inspectionPoint2FirstName ?? c.field_value_381 ?? "",
      inspectionPoint2LastName: f.inspectionPoint2LastName ?? c.inspectionPoint2LastName ?? c.field_value_382 ?? "",
      inspectionPoint2Phone: f.inspectionPoint2Phone ?? c.inspectionPoint2Phone ?? c.field_value_383 ?? "",
      inspectionPoint2Email: f.inspectionPoint2Email ?? c.inspectionPoint2Email ?? c.field_value_412 ?? "",
      inspectionPoint3Name: f.inspectionPoint3Name ?? c.inspectionPoint3Name ?? c.field_value_384 ?? "",
      inspectionPoint3Street: f.inspectionPoint3Street ?? c.inspectionPoint3Street ?? c.field_value_385 ?? "",
      inspectionPoint3ZipCode: f.inspectionPoint3ZipCode ?? c.inspectionPoint3ZipCode ?? c.field_value_386 ?? "",
      inspectionPoint3City: f.inspectionPoint3City ?? c.inspectionPoint3City ?? c.field_value_387 ?? "",
      inspectionPoint3FirstName: f.inspectionPoint3FirstName ?? c.inspectionPoint3FirstName ?? c.field_value_388 ?? "",
      inspectionPoint3LastName: f.inspectionPoint3LastName ?? c.inspectionPoint3LastName ?? c.field_value_389 ?? "",
      inspectionPoint3Phone: f.inspectionPoint3Phone ?? c.inspectionPoint3Phone ?? c.field_value_390 ?? "",
      inspectionPoint3Email: f.inspectionPoint3Email ?? c.inspectionPoint3Email ?? c.field_value_413 ?? "",
      ...inspectionPointServiceValuesFromContact(c, null, f),
      networkMeasurementStartDate:
        f.networkMeasurementStartDate ?? c.networkMeasurementStartDate ?? c.field_value_361 ?? "",
      networkMeasurementStopDate:
        f.networkMeasurementStopDate ?? c.networkMeasurementStopDate ?? c.field_value_362 ?? "",
      measurementMeterSerialNumber:
        f.measurementMeterSerialNumber ?? c.measurementMeterSerialNumber ?? c.field_value_363 ?? "",
      priceForElectricalInspection: f.priceForElectricalInspection ?? c.priceForElectricalInspection ?? c.field_value_345 ?? "",
      electricalInspectionDate1:
        f.electricalInspectionDate1 ??
        c.electricalInspectionDate1 ??
        c.field_value_360 ??
        "",
      reactivePowerCompensationPrice:
        f.reactivePowerCompensationPrice ??
        c.reactivePowerCompensationPrice ??
        c.field_value_358 ??
        "",
      averageMonthlyReactivePowerCost:
        f.averageMonthlyReactivePowerCost ??
        c.averageMonthlyReactivePowerCost ??
        c.field_value_359 ??
        "",
      yearlyReactivePowerCost: yearlyReactivePowerCostFromMonthly(
        f.averageMonthlyReactivePowerCost ??
          c.averageMonthlyReactivePowerCost ??
          c.field_value_359 ??
          ""
      ),
      investmentPaybackMonths: investmentPaybackMonths(
        f.reactivePowerCompensationPrice ??
          c.reactivePowerCompensationPrice ??
          c.field_value_358 ??
          "",
        f.averageMonthlyReactivePowerCost ??
          c.averageMonthlyReactivePowerCost ??
          c.field_value_359 ??
          ""
      ),
      compensationInvestmentPaybackMonths: investmentPaybackMonths(
        f.reactivePowerCompensationPrice ??
          c.reactivePowerCompensationPrice ??
          c.field_value_358 ??
          "",
        f.averageMonthlyReactivePowerCost ??
          c.averageMonthlyReactivePowerCost ??
          c.field_value_359 ??
          ""
      ),
      compensationinvestmentpaybackmonths: investmentPaybackMonths(
        f.reactivePowerCompensationPrice ??
          c.reactivePowerCompensationPrice ??
          c.field_value_358 ??
          "",
        f.averageMonthlyReactivePowerCost ??
          c.averageMonthlyReactivePowerCost ??
          c.field_value_359 ??
          ""
      ),
      idCompensatorLopi: f.idCompensatorLopi ?? c.idCompensatorLopi ?? c.field_value_355 ?? "",
      serialNumberCompensatorLopi: f.serialNumberCompensatorLopi ?? c.serialNumberCompensatorLopi ?? c.field_value_356 ?? "",
    };
  };

  const collectMailTemplateData = (contact, formDataOverrides, templateId, templateName) => {
    const data = collectTemplateDataFromContact(contact, formDataOverrides);
    if (!isElectricalReportByIdOrName(templateId, templateName)) return data;
    return applySelectedInspectionPointToTemplateData(data, selectedInspectionPoint);
  };

  // Funkcje kalendarza
  const generateCalendarLink = (contact) => {
    const nameFirst = contact?.name_first || "";
    const phone = contact?.phone || "";
    const email = contact?.email || "";
    const customerStatus = contact?.field_value_115 || "";
    const dateContactCustomer = contact?.field_value_171 || "";

    if (!nameFirst || (!phone && !email)) {
      alert("Brakuje wymaganych danych: imię oraz telefon lub e-mail.");
      return;
    }

    // Jeśli nie ma daty kontaktu, użyj daty za godzinę od teraz
    let startDate;
    if (dateContactCustomer) {
      startDate = new Date(dateContactCustomer);
    } else {
      startDate = new Date();
      startDate.setHours(startDate.getHours() + 1);
    }

    // Oblicz zakończenie wydarzenia (startDate + 15 minut)
    const endDate = new Date(startDate.getTime() + 15 * 60 * 1000);

    // Funkcja formatowania daty w formacie YYYYMMDDTHHMMSS
    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hour = String(date.getHours()).padStart(2, "0");
      const minute = String(date.getMinutes()).padStart(2, "0");
      return `${year}${month}${day}T${hour}${minute}00`;
    };

    const startDateStr = formatDate(startDate);
    const endDateStr = formatDate(endDate);

    const crmReactLink = buildCrmReactLeadsLink(email, contact?.sid, {
      name_first: contact?.name_first,
      name_last: contact?.name_last,
      city: contact?.field_value_18,
      streetBuildingNumber: contact?.field_value_52,
      zipCode: contact?.field_value_53,
      nip: contact?.field_value_120,
    });
    // Generowanie linku do kalendarza Google (details encodeURIComponent – ampersandy w URL CRM)
    const calendarLink =
      `https://calendar.google.com/calendar/r/eventedit?text=${encodeURIComponent(`${nameFirst} ${phone} ${customerStatus}`.trim())}` +
      `&details=${encodeURIComponent(crmReactLink)}` +
      `&dates=${startDateStr}/${endDateStr}&color=%23B1365F`;

    window.open(calendarLink, "_blank");
  };

  const createIcsAndSave = (contact) => {
    const useExpandedFormData = contact?.sid != null && String(expandedContactSid) === String(contact.sid);
    const source = pickActiveCardSource({
      formData,
      contact,
      useExpandedFormData,
      selectedDriveTarget: useExpandedFormData ? selectedDriveTarget : "contact",
      selectedInspectionPoint,
    });
    const nameFirst = source.nameFirst || "";
    const phone = source.phone || "";
    const email = source.email || "";
    const customerStatus = contact?.field_value_115 || "";
    const dateContactCustomer =
      (useExpandedFormData && formData.dateContactCustomer) || contact?.field_value_171 || "";
    const city = source.city || "";
    const streetBuildingNumber = source.streetBuildingNumber || "";
    const zipCode = source.zipCode || "";

    if (!nameFirst || (!phone && !email)) {
      alert("Brakuje wymaganych danych: imię oraz telefon lub e-mail.");
      return;
    }

    // Jeśli nie ma daty kontaktu, użyj daty za godzinę od teraz
    let startDateLocal;
    if (dateContactCustomer) {
      startDateLocal = new Date(dateContactCustomer);
    } else {
      startDateLocal = new Date();
      startDateLocal.setHours(startDateLocal.getHours() + 1);
    }

    // Czas trwania: 300 minut dla "42% Umówione spotkanie", 15 minut dla innych
    const durationMinutes = customerStatus === "42% Umówione spotkanie" ? 300 : 15;
    const endDateLocal = new Date(startDateLocal.getTime() + durationMinutes * 60 * 1000);

    const formatICSUTC = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const startUTC = formatICSUTC(startDateLocal);
    const endUTC = formatICSUTC(endDateLocal);

    const humanDate = startDateLocal.toLocaleString("pl-PL", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Europe/Warsaw",
    });

    const confirmationMessage =
      `Witam, przypominam o przeglądzie ${humanDate}.\n` +
      `Adres: ${streetBuildingNumber}, ${zipCode} ${city}\n` +
      `Proszę o odpowiedź: "Potwierdzam" lub "Nieaktualne".\n` +
      `Zmiana terminu: https://calendar.app.google/4DsCQcVVYko4BSgX6\n` +
      `Elektryk tel: 503311790`;

    const summary = `${nameFirst} ${phone ? phone : ""} ${customerStatus}`.trim();
    const locationText = `${streetBuildingNumber}, ${zipCode} ${city}`.trim();

    const crmReactLinkIcs = buildCrmReactLeadsLink(email, contact?.sid, {
      name_first: nameFirst,
      name_last: contact?.name_last,
      city,
      streetBuildingNumber,
      zipCode,
      nip: contact?.field_value_120,
    });
    const detailsBlock =
      `Status klienta: ${customerStatus}\n` +
      `Imię: ${nameFirst}\n` +
      (phone ? `Telefon: ${phone}\n` : "") +
      (email ? `E-mail: ${email}\n` : "") +
      (locationText ? `Adres: ${locationText}\n` : "") +
      (crmReactLinkIcs ? `Link do karty klienta: ${crmReactLinkIcs}\n\n` : "\n") +
      confirmationMessage;

    const uid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}@yourdomain.com`;
    const escapeICS = (text) =>
      String(text)
        .replace(/\\n/g, "\\n")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Your Company//CRM//PL",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${startUTC}`,
      `DTSTART:${startUTC}`,
      `DTEND:${endUTC}`,
      `SUMMARY:${escapeICS(summary)}`,
      `DESCRIPTION:${escapeICS(detailsBlock)}`,
      locationText ? `LOCATION:${escapeICS(locationText)}` : "",
      "ORGANIZER;CN=Korneliusz Rduch:mailto:korneliusz.rduch@gmail.com",
      "CATEGORIES:Przegląd elektryczny",
      "BEGIN:VALARM",
      "TRIGGER:-PT5M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Przypomnienie",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].filter(Boolean);

    const icsContent = icsLines.join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `wydarzenie-${nameFirst}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 200);

    const gcalBase = "https://calendar.google.com/calendar/render?action=TEMPLATE";
    const gcalParams = new URLSearchParams({
      text: summary,
      dates: `${formatICSUTC(startDateLocal)}/${formatICSUTC(endDateLocal)}`,
      details: detailsBlock,
      location: locationText,
      ctz: "Europe/Warsaw",
      sf: "true",
      output: "xml",
    });

    const googleCalendarLink = `${gcalBase}&${gcalParams.toString()}`;
    window.open(googleCalendarLink, "_blank");
  };

  // Load templates list on mount and when contacts change
  useEffect(() => {
    const loadTemplates = async () => {
      console.log("Ładowanie szablonów...");
      const result = await getTemplatesList();
      if (result.ok) {
        const templates = result.templates || [];
        console.log("Załadowano szablony:", templates.length, templates);
        if (templates.length > 0) {
          setTemplatesList(templates);
        } else {
          console.warn("Brak szablonów w odpowiedzi API");
          setTemplatesList([]);
        }
      } else {
        console.error("Błąd ładowania szablonów:", result.error);
        setTemplatesList([]);
      }
    };
    loadTemplates();
  }, []);

  // Handle ESC key to close mail compose modal
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key !== "Escape") return;
      if (driveFilesModal && !driveFilesModal.sending) {
        setDriveFilesModal(null);
        return;
      }
      if (mailCompose) {
        closeMailCompose();
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [mailCompose, driveFilesModal]);

  // Folder na Dysku: kontakt główny, przegląd albo kompensacja — z aktualnie zaznaczonego bloku
  const createInspectionDriveFolder = async (contact = null) => {
    const isCompensation = selectedDriveTarget === "compensation";
    const isMainContact = selectedDriveTarget === "contact";
    const confirmMsg = isCompensation
      ? "Kliknąłeś kompensację. Czy tam będziemy tworzyć katalog i wysyłać pliki?"
      : isMainContact
        ? "Kliknąłeś dane kontaktu głównego. Czy stamtąd brać adres do katalogu i plików?"
        : `Kliknąłeś przegląd elektryczny punkt ${selectedInspectionPoint}. Czy tam będziemy tworzyć katalog i wysyłać pliki?`;
    if (!window.confirm(confirmMsg)) return;

    const useExpandedFormData = contact?.sid != null && String(expandedContactSid) === String(contact.sid);
    const source = pickActiveCardSource({
      formData,
      contact,
      useExpandedFormData,
      selectedDriveTarget,
      selectedInspectionPoint,
    });
    const city = source.city;
    const streetBuildingNumber = source.streetBuildingNumber;
    const phone = source.phone;
    const person = {
      firstName: source.nameFirst,
      lastName: source.nameLast,
      email: source.email,
      phone,
    };
    const areaTitle = source.title;

    const missing = [];
    if (!city) missing.push("Miasto");
    if (!streetBuildingNumber) missing.push("Ulica i numer");
    if (!phone) missing.push("Telefon");
    if (missing.length > 0) {
      alert(
        `Brak danych do nazwy folderu (${areaTitle}):\n\n${missing.join("\n")}\n\n` +
          (isCompensation
            ? "Uzupełnij adres kompensacji i telefon kontaktu."
            : isMainContact
              ? "Uzupełnij miasto, ulicę i telefon na karcie głównej."
              : "Uzupełnij wybrany punkt przeglądu.")
      );
      return;
    }

    const folderName = `${city} ${streetBuildingNumber}`.replace(/\s+/g, " ").trim();
    const kind = isCompensation ? "compensation" : "inspection";

    setCreatingDriveFolder(true);
    try {
      const res = await createGoogleDriveInspectionFolder({
        city,
        streetBuildingNumber,
        phone,
        kind,
      });
      if (!res?.ok) {
        alert(res?.error || "Nie udało się utworzyć folderu na Dysku Google.");
        return;
      }
      const name = res.folder?.name || folderName;
      setDriveFilesModal({
        city,
        streetBuildingNumber,
        phone,
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        kind,
        folderName: name,
        folderLink: res.folder?.webViewLink || res.clientFolder?.webViewLink || "",
        created: !!res.created,
        areaTitle,
        files: [],
        sending: false,
        selectedSubfolder: "",
        createdSubfolders: [],
        busySubfolder: "",
      });
    } catch (e) {
      alert(e?.message || "Nie udało się utworzyć folderu na Dysku Google.");
    } finally {
      setCreatingDriveFolder(false);
    }
  };

  const addDriveModalFiles = (pickedFiles) => {
    const incoming = Array.isArray(pickedFiles) ? pickedFiles : Array.from(pickedFiles || []);
    setDriveFilesModal((prev) => {
      if (!prev || prev.sending) return prev;
      const next = prev.files.slice();
      incoming.forEach((file) => {
        if (!file) return;
        if (next.length >= 10) return;
        if (file.size > 25 * 1024 * 1024) {
          alert(`Za duży plik (max 25 MB): ${file.name}`);
          return;
        }
        const dup = next.some((x) => {
          const existing = x?.file || x;
          return existing?.name === file.name && existing?.size === file.size;
        });
        if (!dup) next.push({ file, caption: "" });
      });
      return { ...prev, files: next };
    });
  };

  const createDriveIssueSubfolder = async (subfolderId) => {
    if (!driveFilesModal || driveFilesModal.sending || driveFilesModal.busySubfolder) return;
    const name = String(subfolderId || "").trim();
    if (!DRIVE_ISSUE_SUBFOLDERS.some((item) => item.id === name)) return;
    setDriveFilesModal((prev) => (prev ? { ...prev, busySubfolder: name } : prev));
    try {
      const res = await createGoogleDriveInspectionFolder({
        city: driveFilesModal.city,
        streetBuildingNumber: driveFilesModal.streetBuildingNumber,
        phone: driveFilesModal.phone,
        kind: driveFilesModal.kind === "compensation" ? "compensation" : "inspection",
        subfolder: name,
        firstName: driveFilesModal.firstName || "",
        lastName: driveFilesModal.lastName || "",
        email: driveFilesModal.email || "",
      });
      if (!res?.ok) {
        alert(res?.error || `Nie udało się utworzyć podfolderu ${name}.`);
        setDriveFilesModal((prev) => (prev ? { ...prev, busySubfolder: "" } : prev));
        return;
      }
      setDriveFilesModal((prev) => {
        if (!prev) return prev;
        const already = prev.createdSubfolders || [];
        return {
          ...prev,
          busySubfolder: "",
          selectedSubfolder: name,
          createdSubfolders: already.includes(name) ? already : already.concat(name),
        };
      });
    } catch (e) {
      alert(e?.message || `Nie udało się utworzyć podfolderu ${name}.`);
      setDriveFilesModal((prev) => (prev ? { ...prev, busySubfolder: "" } : prev));
    }
  };

  const sendDriveModalFiles = async () => {
    if (!driveFilesModal || driveFilesModal.sending) return;
    if (driveFilesModal.files.length === 0) {
      alert("Dodaj zdjęcie, żeby zapisać je razem z opisem w folderze.");
      return;
    }
    setDriveFilesModal((prev) => (prev ? { ...prev, sending: true } : prev));
    try {
      const kind = driveFilesModal.kind === "compensation" ? "compensation" : "inspection";
      const sourceContact =
        contacts.find((c) => String(c.sid) === String(expandedContactSid)) || null;
      const reviewFields = collectFilledInspectionWindowFields(
        formData,
        kind,
        selectedInspectionPoint,
        sourceContact,
        true
      );
      const driveRes = await uploadGoogleDriveInspectionFiles({
        city: driveFilesModal.city,
        streetBuildingNumber: driveFilesModal.streetBuildingNumber,
        phone: driveFilesModal.phone,
        kind,
        firstName: driveFilesModal.firstName || "",
        lastName: driveFilesModal.lastName || "",
        email: driveFilesModal.email || "",
        subfolder: driveFilesModal.selectedSubfolder || "",
        reviewTitle: kind === "compensation" ? "Dane z kompensacji:" : "Dane z przeglądu:",
        reviewFields,
        files: driveFilesModal.files,
      });
      if (!driveRes?.ok) {
        alert(driveRes?.error || "Nie udało się wysłać plików na Dysk Google.");
        setDriveFilesModal((prev) => (prev ? { ...prev, sending: false } : prev));
        return;
      }
      const n = Number(driveRes.accepted) || (Array.isArray(driveRes.uploaded) ? driveRes.uploaded.length : driveFilesModal.files.length);
      let msg = driveRes.background
        ? `Przyjęto ${n} plik(ów) na serwer.\nWysyłka na Dysk Google trwa w tle — możesz zamknąć kartę.\nFolder: ${driveRes.folder?.name || driveFilesModal.folderName}`
        : `Wysłano ${n} plik(ów) do folderu:\n${driveRes.folder?.name || driveFilesModal.folderName}`;
      if (Array.isArray(driveRes.errors) && driveRes.errors.length > 0) {
        msg += `\nCzęść plików nie weszła: ${driveRes.errors.join("; ")}`;
      }
      alert(msg);
      setDriveFilesModal(null);
    } catch (e) {
      alert(e?.message || "Nie udało się wysłać plików na Dysk Google.");
      setDriveFilesModal((prev) => (prev ? { ...prev, sending: false } : prev));
    }
  };

  // Funkcja do aktualizacji daty kontaktu
  // Funkcja do wysyłania oferty przegląd elektryczny (zapis do netsendo bez tworzenia wydarzenia)
  const handleSendOffer = async (contact = null) => {
    // Pobierz dane z formData (jeśli formularz jest wypełniony) lub z kontaktu
    const nameFirst = formData.name_first || contact?.name_first || "";
    const email = formData.email || contact?.email || "";
    const phone = formData.phone || contact?.phone || "";
    const city = formData.city || contact?.field_value_18 || "";
    const streetBuildingNumber = formData.streetBuildingNumber || contact?.streetBuildingNumber || "";
    const zipCode = formData.zipCode || contact?.zipCode || "";
    const dateContactCustomer = formData.dateContactCustomer || contact?.field_value_171 || "";
    const priceForElectricalInspection = formData.priceForElectricalInspection || contact?.field_value_345 || "";
    const earthingSystemType = formData.earthingSystemType || contact?.field_value_353 || "";
    const currentStatusStage = formData.statusStage || contact?.field_value_357 || "";
    const cardCommentDraft =
      contact?.sid != null
        ? getLiveCardComment(contact.sid, undefined)
        : undefined;
    const formComment = typeof formData.comments === "string" ? formData.comments : "";
    const existingComment = typeof contact?.field_value_116 === "string" ? contact.field_value_116 : "";
    const commentsToSave =
      cardCommentDraft !== undefined
        ? String(cardCommentDraft)
        : (formComment.trim() !== "" ? formComment : existingComment);

    if (!email) {
      alert("Brak adresu email. Wypełnij pole 'Email' w formularzu lub sprawdź dane kontaktu.");
      return;
    }

    // Sprawdź czy cena za przegląd jest wypełniona
    if (!priceForElectricalInspection || priceForElectricalInspection.trim() === "") {
      alert(`Brak ceny za przegląd elektryczny.\n\nEmail: ${email}\nCena za przegląd: (nie wypełnione)\n\nWypełnij pole 'Cena za przegląd elektryczny' przed wysłaniem oferty.`);
      return;
    }

    // Sprawdź aktualny etap leada i zapytaj o zmianę na "Oferta wysłana"
    const targetStage = "Oferta wysłana";
    let shouldChangeStage = false;
    let finalStatusStage = currentStatusStage; // Status, który zostanie użyty
    
    // Jeśli statusStage jest inny niż "Oferta wysłana", zapytaj o zmianę
    if (!currentStatusStage || currentStatusStage.trim() !== targetStage) {
      const changeStage = window.confirm(
        `Aktualny etap (Status Stage) to: "${currentStatusStage || "brak"}".\n\n` +
        `Czy chcesz zmienić etap na: "${targetStage}"?`
      );
      if (changeStage) {
        shouldChangeStage = true;
        finalStatusStage = targetStage;
        setFormData((prev) => ({ ...prev, statusStage: targetStage }));
      }
      // Jeśli użytkownik kliknie "nie", shouldChangeStage pozostaje false
      // i finalStatusStage pozostaje jako currentStatusStage - oferta zostanie wysłana bez zmiany statusu
    }

    // Zapytaj użytkownika o potwierdzenie z ceną i mailem (jak w crm.js)
    const confirmed = window.confirm(
      `Czy na pewno chcesz wysłać ofertę na przegląd elektryczny?\n\nEmail: ${email}\nCena za przegląd: ${priceForElectricalInspection}`
    );
    
    if (!confirmed) {
      return;
    }

    try {
      // 1. Wyślij do netsendo (subscribe.php) - jak w crm.js
      console.log("📤 [handleSendOffer] Wysyłam do netsendo (subscribe.php)...");
      const netsendoFormData = new FormData();
      netsendoFormData.append("email", email);
      netsendoFormData.append("mlid", "308");
      netsendoFormData.append("req", "email");
      netsendoFormData.append("token", "e90f827f21f86689739b4ee276e1771c01e72747");
      netsendoFormData.append("fields[122]", "OFERTA PRZEGLĄD ELEKTRYCZNY");
      
      // Dodaj wszystkie pola z formularza (jak w formDateContact)
      if (nameFirst) netsendoFormData.append("fname", nameFirst);
      if (phone) netsendoFormData.append("phone", phone);
      if (city) netsendoFormData.append("fields[18]", city);
      if (streetBuildingNumber) netsendoFormData.append("fields[19]", streetBuildingNumber);
      if (zipCode) netsendoFormData.append("fields[20]", zipCode);
      if (dateContactCustomer) netsendoFormData.append("fields[171]", dateContactCustomer);
      if (priceForElectricalInspection) netsendoFormData.append("fields[345]", priceForElectricalInspection);
      if (earthingSystemType) netsendoFormData.append("fields[353]", earthingSystemType);
      netsendoFormData.append("fields[234]", "Ofertę wysłano");
      netsendoFormData.append("fields[115]", "40% Wysłano maila z ofertą");

      const netsendoResponse = await fetch("https://mail.korneliuszrduch.pl/subscribe.php", {
        method: "POST",
        mode: "no-cors", // netsendo może nie mieć CORS, więc używamy no-cors
        body: netsendoFormData,
      });

      console.log("✅ [handleSendOffer] Wysłano do netsendo");

      // 2. Po wysłaniu oferty: zmień status klienta na "40% Wysłano maila z ofertą" i zapisz do bazy
      setFormData((prev) => ({
        ...prev,
        selectedStatusSentOffer: "Ofertę wysłano",
        customerStatus: "40% Wysłano maila z ofertą",
        statusStage: finalStatusStage,
        comments: commentsToSave,
      }));
      console.log("💾 [handleSendOffer] Zapisuję statusy do bazy...");
      await updateContact({
        ...formData,
        email: email || formData.email,
        selectedStatusSentOffer: "Ofertę wysłano",
        customerStatus: "40% Wysłano maila z ofertą",
        statusStage: finalStatusStage,
        comments: commentsToSave,
      });

      // 3. Zaktualizuj status klienta w UI (karta + formularz)
      const contactSid = contact?.sid;
      if (contactSid) {
        setContacts((prev) =>
          prev.map((c) => {
            if (String(c.sid) !== String(contactSid)) return c;
            return {
              ...c,
              field_value_115: "40% Wysłano maila z ofertą",
              field_value_234: "Ofertę wysłano",
              field_value_116: commentsToSave,
            };
          })
        );
        setCardStatusDraft((prev) => {
          const next = new Map(prev);
          next.delete(String(contactSid));
          return next;
        });
        setCardCommentsDraft((prev) => {
          const next = new Map(prev);
          next.set(String(contactSid), commentsToSave);
          return next;
        });
      }

      // Netsendo automatycznie wysyła email, więc nie trzeba wysyłać osobno przez sent_offer_electrical_inspection.php
      setMessage("✅ Oferta została wysłana pomyślnie i zapisana do netsendo!");
      setTimeout(() => setMessage(""), 5000);

      // Zapytaj czy ukryć kontakt na jeden dzień
      const wantHideContact = window.confirm("Czy ukryć kontakt na jeden dzień?");
      if (wantHideContact && contactSid) {
        const newDateContact = toDatetimeLocal(new Date(Date.now() + 24 * 60 * 60 * 1000));
        try {
          // tylko data – nie nadpisuj statusów (formData ma stare wartości w closure)
          await updateContact({
            onlyStatus: true,
            email: email || formData.email,
            dateContactCustomer: newDateContact,
            customerStatus: "40% Wysłano maila z ofertą",
            statusStage: finalStatusStage,
          });
          setFormData((prev) => ({ ...prev, dateContactCustomer: newDateContact }));
          setContacts((prev) =>
            prev.map((c) =>
              String(c.sid) === String(contactSid) ? { ...c, field_value_171: newDateContact } : c
            )
          );
          setMessage("✅ Oferta wysłana. Data kontaktu ustawiona na jutro.");
          setTimeout(() => setMessage(""), 5000);
        } catch (e) {
          console.warn("[handleSendOffer] Błąd ustawienia daty kontaktu:", e);
        }
      }
      
      // Odśwież listę kontaktów z serwera
      await loadContacts();
    } catch (error) {
      console.error("❌ [handleSendOffer] Exception:", error);
      alert("Błąd podczas wysyłania oferty: " + (error?.message || "Nieznany błąd"));
    }
  };

  // Funkcja do wysyłania maila z prośbą o dane do wyceny kompensatora mocy biernej
  const handleSendMailDataForValuationPowerCompensators = async (contact = null) => {
    // Pobierz dane z formData (jeśli formularz jest wypełniony) lub z kontaktu
    const nameFirst = formData.name_first || contact?.name_first || "";
    const nameLast = formData.name_last || contact?.name_last || "";
    const email = formData.email || contact?.email || "";
    const phone = formData.phone || contact?.phone || "";
    const priceForElectricalInspection = formData.priceForElectricalInspection || contact?.field_value_345 || "";
    const currentStatusStage = formData.statusStage || contact?.field_value_357 || "";
    const cardCommentDraft =
      contact?.sid != null
        ? getLiveCardComment(contact.sid, undefined)
        : undefined;
    const formComment = typeof formData.comments === "string" ? formData.comments : "";
    const existingComment = typeof contact?.field_value_116 === "string" ? contact.field_value_116 : "";
    const commentsToSave =
      cardCommentDraft !== undefined
        ? String(cardCommentDraft)
        : (formComment.trim() !== "" ? formComment : existingComment);

    if (!email) {
      alert("Brak adresu email. Wypełnij pole 'Email' w formularzu lub sprawdź dane kontaktu.");
      return;
    }

    // Sprawdź aktualny etap leada i zapytaj o zmianę na "Czekanie na dokumenty"
    const targetStage = "Czekanie na dokumenty";
    let shouldChangeStage = false;
    let finalStatusStage = currentStatusStage; // Status, który zostanie użyty
    
    // Jeśli statusStage jest inny niż "Czekanie na dokumenty", zapytaj o zmianę
    if (!currentStatusStage || currentStatusStage.trim() !== targetStage) {
      const changeStage = window.confirm(
        `Aktualny etap (Status Stage) to: "${currentStatusStage || "brak"}".\n\n` +
        `Czy chcesz zmienić etap na: "${targetStage}"?`
      );
      if (changeStage) {
        shouldChangeStage = true;
        finalStatusStage = targetStage;
        setFormData((prev) => ({ ...prev, statusStage: targetStage }));
      }
      // Jeśli użytkownik kliknie "nie", shouldChangeStage pozostaje false
      // i finalStatusStage pozostaje jako currentStatusStage - mail zostanie wysłany bez zmiany statusu
    }

    // Przygotuj informacje o odbiorcy
    const fullName = `${nameFirst || ""} ${nameLast || ""}`.trim() || "brak";
    const recipientInfo = `\n\nOdbiorca: ${fullName}\nEmail: ${email}`;

    // Zapytaj użytkownika o potwierdzenie wysłania maila
    const confirmed = window.confirm(
      "Czy na pewno chcesz wysłać prośbę o dane do wyceny kompensatora mocy biernej?" + recipientInfo
    );
    
    if (!confirmed) {
      return;
    }

    try {
      // 1. Ustaw statusy (jak w crm.js)
      setFormData((prev) => ({
        ...prev,
        selectedStatusSentOffer: "Oferta w trakcie przygotowywania",
        customerStatus: "7% Wysłany mail ws. danych do przygotowania oferty",
        statusStage: finalStatusStage, // Użyj finalStatusStage (zmieniony lub oryginalny)
        comments: commentsToSave,
      }));

      // 2. Zapisz statusy do bazy
      console.log("💾 [handleSendMailDataForValuationPowerCompensators] Zapisuję statusy do bazy...");
      await updateContact({
        ...formData,
        email: email || formData.email,
        selectedStatusSentOffer: "Oferta w trakcie przygotowywania",
        customerStatus: "7% Wysłany mail ws. danych do przygotowania oferty",
        statusStage: finalStatusStage, // Użyj finalStatusStage (zmieniony lub oryginalny)
        comments: commentsToSave,
      });

      // 3. Wyślij mail do PHP endpoint
      console.log("📧 [handleSendMailDataForValuationPowerCompensators] Wysyłanie maila...", {
        email,
        nameFirst,
        phone,
        priceForElectricalInspection,
      });

      const formDataToSend = new FormData();
      formDataToSend.append("email", email);
      formDataToSend.append("name_first", nameFirst);
      formDataToSend.append("phone", phone);
      formDataToSend.append("priceForElectricalInspection", priceForElectricalInspection);

      const response = await fetch(
        "/php/sent_mail_data_for_valuation._power_compensators.php",
        { method: "POST", body: formDataToSend }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ [handleSendMailDataForValuationPowerCompensators] Błąd HTTP:", response.status, errorText);
        throw new Error(`Błąd serwera (${response.status}): ${errorText}`);
      }

      const result = await response.json();
      console.log("📥 [handleSendMailDataForValuationPowerCompensators] Odpowiedź serwera:", result);

      // Wyświetl logi w konsoli, jeśli są dostępne
      if (result.logs && Array.isArray(result.logs) && result.logs.length > 0) {
        console.group("📋 Logi serwera - Kompensator mocy (TRACE: " + (result.trace || "N/A") + ")");
        result.logs.forEach((logLine, index) => {
          if (logLine.includes("ERROR") || logLine.includes("SENT_FAIL")) {
            console.error(`[${index + 1}]`, logLine);
          } else if (logLine.includes("SENT_OK") || logLine.includes("SENDING")) {
            console.log(`[${index + 1}]`, logLine);
          } else if (logLine.includes("SMTP")) {
            console.debug(`[${index + 1}]`, logLine);
          } else {
            console.info(`[${index + 1}]`, logLine);
          }
        });
        console.groupEnd();
      }

      if (result.success) {
        console.log("✅ [handleSendMailDataForValuationPowerCompensators] Mail wysłany pomyślnie", result.trace ? `(TRACE: ${result.trace})` : "");
        // Netsendo mlid 311 – lista „PROŚBA O FAKTURĘ PRAD”; minimum: email, mlid, req, token
        try {
          const netsendoList311 = new FormData();
          netsendoList311.append("email", email);
          netsendoList311.append("mlid", "311");
          netsendoList311.append("req", "email");
          netsendoList311.append("token", "da945ba7449d1e092316ba46f044f0b134483b6b");
          await fetch("https://mail.korneliuszrduch.pl/subscribe.php", {
            method: "POST",
            mode: "no-cors",
            body: netsendoList311,
          });
        } catch (netsendoErr) {
          console.warn(
            "[handleSendMailDataForValuationPowerCompensators] Zapis Netsendo (PROŚBA O FAKTURĘ PRAD, mlid 311):",
            netsendoErr
          );
        }
        // Najpierw odśwież listę (setLoading ukrywa główny widok – komunikat pokazujemy dopiero po zakończeniu,
        // żeby nie znikał w trakcie „Ładowanie…” i żeby timer nie kończył się w tle)
        await loadContacts();
        setMessage(
          "✅ Mail z prośbą o dane do wyceny kompensatora mocy wysłany; zapis na listę „PROŚBA O FAKTURĘ PRAD”."
        );
        setTimeout(() => setMessage(""), 15000);
      } else {
        const errorMsg = result.error || "Wystąpił błąd podczas wysyłania maila.";
        const traceInfo = result.trace ? `\n\nID śledzenia: ${result.trace}` : "";
        const hint = result.hint ? `\n\nWskazówka: ${result.hint}` : "";
        console.error("❌ [handleSendMailDataForValuationPowerCompensators] Błąd wysyłki:", result);
        alert(errorMsg + traceInfo + hint);
      }
    } catch (error) {
      console.error("❌ [handleSendMailDataForValuationPowerCompensators] Exception:", error);
      let errorMessage = "Wystąpił błąd podczas wysyłania maila.";
      if (error.message) {
        errorMessage += `\n\nSzczegóły: ${error.message}`;
      }
      alert(errorMessage);
    }
  };

  const updateContactDate = async (contact, selectedDate) => {
    if (!contact || !selectedDate || isNaN(selectedDate.getTime())) {
      return;
    }

    // Formatuj datę do formatu datetime-local (YYYY-MM-DDTHH:mm)
    const pad = (n) => String(n).padStart(2, "0");
    const formattedDate = `${selectedDate.getFullYear()}-${pad(selectedDate.getMonth() + 1)}-${pad(selectedDate.getDate())}T${pad(selectedDate.getHours())}:${pad(selectedDate.getMinutes())}`;
    
    try {
      await updateContact({
        sid: contact.sid,
        email: contact.email,
        dateContactCustomer: formattedDate,
      });

      // Zaktualizuj lokalny stan kontaktu
      setContacts((prev) =>
        prev.map((c) =>
          c.sid === contact.sid
            ? { ...c, field_value_171: formattedDate }
            : c
        )
      );

      setMessage(`Zaktualizowano datę kontaktu na ${selectedDate.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" })}`);
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      console.error("Błąd aktualizacji daty kontaktu:", error);
      setError("Nie udało się zaktualizować daty kontaktu");
      setTimeout(() => setError(""), 3000);
    }
  };



  const buildReservationSavePayload = ({
    contact: c,
    formData: fd,
    useExpandedFormData: useForm,
    visibleValues,
    reservationFields,
    sourceKind,
    selectedPoint,
  }) => {
    const contactEmail = visibleValues.email || c?.email || "";
    if (!useForm) {
      return {
        onlyStatus: true,
        email: contactEmail,
        ...reservationFields,
      };
    }

    const payload = {
      ...fd,
      email: contactEmail,
      ...reservationFields,
    };

    if (sourceKind === "contact") {
      payload.name_first = visibleValues.nameFirst;
      payload.name_last = visibleValues.nameLast;
      payload.nameFirst = visibleValues.nameFirst;
      payload.nameLast = visibleValues.nameLast;
      payload.phone = visibleValues.phone;
      payload.city = visibleValues.city;
      payload.streetBuildingNumber = visibleValues.streetBuildingNumber;
      payload.zipCode = visibleValues.zipCode;
      if (visibleValues.priceForElectricalInspection != null) {
        payload.priceForElectricalInspection = visibleValues.priceForElectricalInspection;
      }
    }

    if (sourceKind === "inspection") {
      const priceField = INSPECTION_POINT_SERVICE_FIELD_DEFS.find(
        (item) => item.canonicalTemplateKey === "priceForElectricalInspection"
      );
      const priceKey = priceField && priceField.keys[selectedPoint];
      if (priceKey && visibleValues.priceForElectricalInspection != null) {
        payload[priceKey] = visibleValues.priceForElectricalInspection;
      }
    }

    if (sourceKind === "compensation" && visibleValues.priceForElectricalInspection != null) {
      payload.reactivePowerCompensationPrice = visibleValues.priceForElectricalInspection;
    }

    return payload;
  };

  const closeReservationKindPrompt = useCallback((choice) => {
    const resolve = reservationKindResolveRef.current;
    reservationKindResolveRef.current = null;
    setReservationKindPrompt(null);
    if (resolve) resolve(choice);
  }, []);

  const askReservationKind = useCallback((email) => {
    return new Promise((resolve) => {
      if (reservationKindResolveRef.current) {
        reservationKindResolveRef.current(null);
      }
      reservationKindResolveRef.current = resolve;
      setReservationKindPrompt({ email: String(email || "").trim() });
    });
  }, []);

  const closeReservationLocationPrompt = useCallback((choice) => {
    const resolve = reservationLocationResolveRef.current;
    reservationLocationResolveRef.current = null;
    setReservationLocationPrompt(null);
    if (resolve) resolve(choice);
  }, []);

  const askReservationLocation = useCallback((active) => {
    return new Promise((resolve) => {
      if (reservationLocationResolveRef.current) {
        reservationLocationResolveRef.current(null);
      }
      reservationLocationResolveRef.current = resolve;
      setReservationLocationPrompt({
        open: true,
        activeKind: active?.kind || "contact",
        activePointId: active?.pointId || 1,
      });
    });
  }, []);

  useEffect(() => {
    if (!reservationKindPrompt && !reservationLocationPrompt) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Enter" && reservationLocationPrompt) {
        event.preventDefault();
        closeReservationLocationPrompt({
          kind: reservationLocationPrompt.activeKind || "contact",
          pointId: reservationLocationPrompt.activePointId || 1,
        });
        return;
      }
      if (event.key !== "Escape") return;
      if (reservationLocationPrompt) closeReservationLocationPrompt(null);
      else closeReservationKindPrompt(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reservationKindPrompt, reservationLocationPrompt, closeReservationKindPrompt, closeReservationLocationPrompt]);

  // Tworzenie rezerwacji w Google Calendar na podstawie danych z formularza lub kontaktu
  const createReservation = async (contact = null) => {
    const useExpandedFormData = contact?.sid != null && String(expandedContactSid) === String(contact.sid);
    const dateDraftByCard = contact?.sid != null ? cardDateDraft.get(String(contact.sid)) : undefined;
    const dateFromContactField = (() => {
      const d = parseContactDate(contact?.field_value_171);
      return d ? toDatetimeLocal(d) : "";
    })();
    const dateContactCustomer = dateDraftByCard !== undefined
      ? dateDraftByCard
      : (formData.dateContactCustomer || dateFromContactField || "");

    if (!dateContactCustomer) {
      alert("Brak daty kontaktu. Wypełnij pole 'Data kontaktu' w formularzu.");
      return;
    }

    const kindEmail = String(
      (useExpandedFormData && formData.email) || contact?.email || formData.email || ""
    ).trim();
    const kind = await askReservationKind(kindEmail);
    if (!kind) return;
    const isMeeting = kind === "meeting";

    let selectedTarget = useExpandedFormData ? selectedDriveTarget : "contact";
    let selectedPoint = selectedInspectionPoint;
    const filled = lastFilledCardSourceRef.current || {};
    const loc = await askReservationLocation({
      kind: useExpandedFormData ? (filled.kind || selectedDriveTarget) : "contact",
      pointId: filled.pointId || selectedInspectionPoint,
    });
    if (!loc) return;
    selectedTarget = loc.kind;
    selectedPoint = loc.pointId || 1;
    lastFilledCardSourceRef.current = { kind: selectedTarget, pointId: selectedPoint };
    setSelectedDriveTarget(loc.kind);
    if (loc.kind === "inspection") {
      setSelectedInspectionPoint(selectedPoint);
      if (selectedPoint > 1) {
        setRevealedInspectionPoints((prev) => ({ ...prev, [selectedPoint]: true }));
      }
    }

    const source = pickActiveCardSource({
      formData,
      contact,
      useExpandedFormData,
      selectedDriveTarget: selectedTarget,
      selectedInspectionPoint: selectedPoint,
    });
    const nameFirst = source.nameFirst;
    const nameLast = source.nameLast;
    const email = source.email;
    const phone = source.phone;
    const city = source.city;
    const streetBuildingNumber = source.streetBuildingNumber;
    const zipCode = source.zipCode;

    console.log("📅 [createReservation] START", {
      nameFirst,
      nameLast,
      email,
      phone,
      city,
      streetBuildingNumber,
      zipCode,
      dateContactCustomer,
      source: source.title,
      hasFormData: !!formData.name_first,
      hasContact: !!contact,
      contactSid: contact?.sid,
    });

    const missingLabels = [];
    if (isMeeting) {
      if (!nameFirst) missingLabels.push("Imię");
      if (!nameLast) missingLabels.push("Nazwisko");
      if (!email) missingLabels.push("Email");
      if (!city) missingLabels.push("Miasto");
      if (!streetBuildingNumber) missingLabels.push("Ulica i numer");
      if (!zipCode) missingLabels.push("Kod pocztowy");
    } else if (!nameFirst) {
      missingLabels.push("Imię");
    }

    if (missingLabels.length > 0) {
      const gapFields = missingLabels
        .map((label) => reservationGapInputName(source.kind, selectedPoint, label))
        .filter(Boolean);
      const sid = contact?.sid != null ? contact.sid : expandedContactSid;
      if (sid != null) {
        const alreadyEditing = String(expandedContactSid) === String(sid);
        setExpandedContactSid(sid);
        if (contact) setEditingContact(contact);
        if (contact && contact.sid !== "new" && !alreadyEditing) {
          populateForm(contact);
        }
        setEditContactFoldOpen(true);
        setReservationHighlightSid(String(sid));
        setReservationGapFields(gapFields);
        const opensMainContact = gapFields.some((name) =>
          name === "name_first" || name === "name_last" || name === "email" ||
          name === "city" || name === "streetBuildingNumber" || name === "zipCode"
        );
        if (selectedTarget === "contact" || opensMainContact) {
          setMainContactBlockOpen(true);
        }
        if (selectedTarget === "inspection" && selectedPoint > 1) {
          setRevealedInspectionPoints((prev) => ({
            ...prev,
            2: true,
            ...(selectedPoint >= 3 ? { 3: true } : {}),
          }));
        }
      }
      alert(reservationGapMessage(source, missingLabels));
      await waitForNextPaint();
      await new Promise((resolve) => window.setTimeout(resolve, 80));
      const card = sid != null
        ? document.querySelector(`.contact-card[data-contact-sid="${String(sid)}"]`)
        : document.querySelector(".contact-card-expanded")?.closest(".contact-card");
      focusReservationGapInCard(card, source.kind, selectedPoint, missingLabels);
      return;
    }

    setReservationGapFields(null);

    if (isMeeting && contact?.sid != null) {
      const alreadyEditing = String(expandedContactSid) === String(contact.sid);
      setExpandedContactSid(contact.sid);
      setEditingContact(contact);
      // Nie nadpisuj ręcznie wpisanych pól starym kontaktem (puste inputy po 2. rezerwacji).
      if (contact.sid !== "new" && !alreadyEditing) {
        populateForm(contact);
      }
      if (source.kind === "contact") {
        setFormData((prev) => ({
          ...prev,
          name_first: nameFirst || prev.name_first,
          name_last: nameLast || prev.name_last,
          email: email || prev.email,
          phone: phone || prev.phone,
          city: city || prev.city,
          streetBuildingNumber: streetBuildingNumber || prev.streetBuildingNumber,
          zipCode: zipCode || prev.zipCode,
          dateContactCustomer: dateContactCustomer || prev.dateContactCustomer,
        }));
      }
      setReservationHighlightSid(String(contact.sid));
      await new Promise((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const point =
              source.kind === "compensation"
                ? "compensation"
                : source.kind === "inspection"
                  ? String(selectedPoint)
                  : "contact";
            const el = document.querySelector(
              `.contact-card[data-contact-sid="${String(contact.sid)}"] [data-point="${point}"]`
            ) || document.querySelector(
              `.contact-card[data-contact-sid="${String(contact.sid)}"] .contact-card-expanded`
            );
            if (el && typeof el.scrollIntoView === "function") {
              el.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }
            window.setTimeout(resolve, 80);
          });
        });
      });
    }

    // Formatuj datę do wyświetlenia
    let displayDate = "";
    try {
      const dateObj = new Date(dateContactCustomer);
      if (!isNaN(dateObj.getTime())) {
        displayDate = dateObj.toLocaleString("pl-PL", { 
          dateStyle: "long", 
          timeStyle: "short" 
        });
      } else {
        displayDate = dateContactCustomer; // Jeśli nie można sparsować, pokaż surową wartość
      }
    } catch (e) {
      displayDate = dateContactCustomer; // W razie błędu, pokaż surową wartość
    }

    // Zapytaj użytkownika o potwierdzenie rezerwacji z datą
    const displayName = [nameFirst, nameLast].filter(Boolean).join(" ") || "—";
    const confirmed = window.confirm(
      isMeeting
        ? `Czy zarezerwować termin z tą datą?\n\nŹródło danych: ${source.title}\nAdres mailowy: ${email || "—"}\nImię: ${displayName}\nMiasto: ${city || "—"}\nUlica i numer: ${streetBuildingNumber || "—"}\nData kontaktu: ${displayDate}`
        : `Czy zarezerwować rozmowę telefoniczną z tą datą?\n\nŹródło danych: ${source.title}\nAdres mailowy: ${email || "—"}\nImię: ${nameFirst || "—"}\nTelefon: ${phone || "—"}\nData kontaktu: ${displayDate}`
    );

    if (!confirmed) {
      return; // Użytkownik anulował
    }

    const currentStatusStage = (useExpandedFormData ? formData.statusStage : contact?.field_value_357 || "").trim() || (contact?.field_value_357 || "").trim();
    let finalStatusStage;
    let statusAfterReservation;
    let customerStatusForEvent;

    if (isMeeting) {
      // Umówione spotkanie: 42% status, Spotkanie umówione, wydarzenie 5 h
      statusAfterReservation = "42% Umówione spotkanie";
      customerStatusForEvent = "42% Umówione spotkanie";
      if (currentStatusStage !== "Spotkanie umówione") {
        const ok = window.confirm(
          `Obecny statusStage to „${currentStatusStage || "(pusty)"}”. Czy zmienić na Spotkanie umówione?`
        );
        finalStatusStage = ok ? "Spotkanie umówione" : currentStatusStage || "";
      } else {
        finalStatusStage = "Spotkanie umówione";
      }
    } else {
      // Rozmowa telefoniczna: 4% status, Umówiona rozmowa telefoniczna, wydarzenie 15 min
      statusAfterReservation = "4% Umówiona rozmowa telefoniczna";
      customerStatusForEvent = "4% Umówiona rozmowa telefoniczna";
      if (currentStatusStage !== "Umówiona rozmowa telefoniczna") {
        const ok = window.confirm(
          `Obecny statusStage to „${currentStatusStage || "(pusty)"}”. Czy zmienić na Umówiona rozmowa telefoniczna?`
        );
        finalStatusStage = ok ? "Umówiona rozmowa telefoniczna" : currentStatusStage || "";
      } else {
        finalStatusStage = "Umówiona rozmowa telefoniczna";
      }
    }

    const commentDraftByCard =
      contact?.sid != null ? getLiveCardComment(contact.sid, undefined) : undefined;
    // Nie nadpisuj komentarza pustym stringiem: użyj draftu z karty, albo niepustego z formularza, albo istniejącego z bazy.
    const formCommentForReservation = useExpandedFormData && typeof formData.comments === "string" ? formData.comments : "";
    const existingCommentForReservation = typeof contact?.field_value_116 === "string" ? contact.field_value_116 : "";
    const rawCommentForReservation =
      commentDraftByCard !== undefined
        ? String(commentDraftByCard)
        : (formCommentForReservation.trim() !== "" ? formCommentForReservation : existingCommentForReservation);
    const commentTextForReservation = String(rawCommentForReservation).trim();
    const savedCommentForReservation = String(contact?.field_value_116 ?? "").trim();
    const commentChangedForReservation = commentTextForReservation !== savedCommentForReservation;
    const commentDateStr = new Date().toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
    const commentsToSaveForReservation = commentChangedForReservation && commentTextForReservation
      ? `${commentTextForReservation} [zapis: ${commentDateStr}]`
      : commentTextForReservation;

    // Ustaw loading state
    setCreatingReservation(true);
    
    try {
      if (useExpandedFormData) {
        setFormData((prev) => ({ ...prev, statusStage: finalStatusStage, comments: commentsToSaveForReservation }));
      }

      const contactEmail =
        source.kind === "contact"
          ? email || contact?.email || formData.email
          : contact?.email || formData.email || email;

      // 1. Zapis do bazy przed wydarzeniem — ten sam pełny formularz, z kalendarzem i bez
      if (contactEmail) {
        try {
          const savePayload = buildReservationSavePayload({
            contact,
            formData,
            useExpandedFormData,
            visibleValues: {
              nameFirst,
              nameLast,
              email: contactEmail,
              phone,
              city,
              streetBuildingNumber,
              zipCode,
              priceForElectricalInspection: source.priceForElectricalInspection,
            },
            reservationFields: {
              dateContactCustomer,
              statusStage: finalStatusStage,
              customerStatus: statusAfterReservation,
              comments: commentsToSaveForReservation,
            },
            sourceKind: source.kind,
            selectedPoint,
          });
          console.log("💾 [createReservation] Zapisuję dane do bazy (PRZED tworzeniem wydarzenia)...", {
            email: contactEmail,
            onlyStatus: Boolean(savePayload.onlyStatus),
            customerStatus: statusAfterReservation,
            statusStage: finalStatusStage,
            dateContactCustomer,
          });
          await updateContact(savePayload);
          console.log("✅ [createReservation] Dane zapisane do bazy");
        } catch (saveError) {
          console.error("⚠️ [createReservation] Błąd zapisu do bazy:", saveError);
          setCreatingReservation(false);
          alert("Błąd zapisu danych do bazy: " + (saveError?.message || "nieznany błąd"));
          return;
        }
      }

      // Odśwież stan lokalny po zapisie do bazy
      if (contact?.sid) {
        setContacts((prev) =>
          prev.map((c) =>
            c.sid === contact.sid
              ? {
                  ...c,
                  name_first: source.kind === "contact" ? nameFirst : c.name_first,
                  name_last: source.kind === "contact" ? nameLast : c.name_last,
                  field_value_18: source.kind === "contact" ? city : c.field_value_18,
                  field_value_52: source.kind === "contact" ? streetBuildingNumber : c.field_value_52,
                  field_value_53: source.kind === "contact" ? zipCode : c.field_value_53,
                  field_value_115: statusAfterReservation,
                  field_value_357: finalStatusStage,
                  field_value_171: dateContactCustomer || c.field_value_171,
                  field_value_116: commentsToSaveForReservation,
                  field_value_345:
                    source.kind === "inspection" && Number(selectedPoint) === 1
                      ? source.priceForElectricalInspection || c.field_value_345
                      : formData.priceForElectricalInspection ?? c.field_value_345,
                  field_value_396:
                    source.kind === "inspection" && Number(selectedPoint) === 2
                      ? source.priceForElectricalInspection || c.field_value_396
                      : formData.inspectionPoint2PriceForElectricalInspection ?? c.field_value_396,
                  field_value_406:
                    source.kind === "inspection" && Number(selectedPoint) === 3
                      ? source.priceForElectricalInspection || c.field_value_406
                      : formData.inspectionPoint3PriceForElectricalInspection ?? c.field_value_406,
                  field_value_358:
                    source.kind === "compensation"
                      ? source.priceForElectricalInspection || c.field_value_358
                      : formData.reactivePowerCompensationPrice ?? c.field_value_358,
                }
              : c
          )
        );
        setCardStatusDraft((prev) => {
          const next = new Map(prev);
          next.set(String(contact.sid), statusAfterReservation);
          return next;
        });
        setCardCommentsDraft((prev) => {
          const next = new Map(prev);
          next.set(String(contact.sid), commentsToSaveForReservation);
          return next;
        });
        setCardDateDraft((prev) => {
          const next = new Map(prev);
          next.delete(String(contact.sid));
          return next;
        });
      }

      // 2. Twórz wydarzenie w kalendarzu
      console.log("📡 [createReservation] Wywołuję createGoogleCalendarEvent...", {
        type: isMeeting ? "spotkanie" : "rozmowa",
        statusAfterReservation,
        finalStatusStage,
      });

      const companyTaxNumber = formData.companyTaxNumber || contact?.field_value_120 || "";
      const selectedTypeOfBuilding = source.selectedTypeOfBuilding;
      const selectedNumberOfStoreys = source.selectedNumberOfStoreys;
      const selectedArea = source.selectedArea;
      const priceForElectricalInspection = source.priceForElectricalInspection;

      // statusStage dla API musi odpowiadać typowi wydarzenia (określa czas trwania: 15 min / 5 h)
      const eventStatusStage = isMeeting ? "Spotkanie umówione" : "Umówiona rozmowa telefoniczna";
      const res = await createGoogleCalendarEvent({
        name_first: nameFirst,
        name_last: nameLast,
        email: email,
        phone: phone,
        sid: contact?.sid != null ? String(contact.sid) : "",
        city: city,
        streetBuildingNumber: streetBuildingNumber,
        zipCode: zipCode,
        dateContactCustomer: dateContactCustomer,
        statusStage: eventStatusStage,
        customerStatus: customerStatusForEvent,
        companyTaxNumber: companyTaxNumber,
        selectedTypeOfBuilding: selectedTypeOfBuilding,
        selectedNumberOfStoreys: selectedNumberOfStoreys,
        selectedArea: selectedArea,
        priceForElectricalInspection: priceForElectricalInspection,
      });

      if (!res?.ok) {
        console.error("❌ [createReservation] Błąd tworzenia rezerwacji:", {
          ok: res?.ok,
          error: res?.error,
          token_error: res?.token_error,
          httpStatus: res?.httpStatus,
          fullResponse: res,
        });
        
        let errorMsg = res?.error || "Nieznany błąd";
        if (res?.token_error) {
          errorMsg += "\n\nSzczegóły: " + res.token_error;
        }
        if (res?.httpStatus === 403) {
          errorMsg += "\n\nTo błąd uprawnień OAuth. Sprawdź czy refresh_token ma scope do zapisu w kalendarzu.";
        }
        
        alert("Błąd tworzenia rezerwacji:\n\n" + errorMsg);
        return;
      }

      console.log("✅ [createReservation] SUKCES - Utworzono rezerwację:", {
        event: res.event,
        htmlLink: res.event?.htmlLink,
        contactSid: contact?.sid,
      });

      // Zaktualizuj formData tylko gdy rozwinięty edytor tego kontaktu
      if (useExpandedFormData) {
        setFormData((prev) => ({
          ...prev,
          customerStatus: statusAfterReservation,
          statusStage: finalStatusStage,
          dateContactCustomer: dateContactCustomer || prev.dateContactCustomer,
          comments: commentsToSaveForReservation,
        }));
      }

      // Zapisz informację o utworzonym wydarzeniu dla tego kontaktu
      if (contact?.sid && res.event) {
        setCreatedEventMap((prev) => {
          const next = new Map(prev);
          next.set(String(contact.sid), {
            summary: res.event.summary,
            htmlLink: res.event.htmlLink,
            start: res.event.start,
            end: res.event.end,
            createdAt: new Date().toISOString(),
          });
          return next;
        });
        setCalendarRefreshKey((k) => k + 1);
      }

      // Pokaż komunikat sukcesu
      const eventDate = res.event?.start ? new Date(res.event.start) : null;
      const eventDateStr = eventDate && !isNaN(eventDate.getTime())
        ? eventDate.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" })
        : "";
      
      const successMessage = `✅ Rezerwacja utworzona: ${res.event?.summary || "Wydarzenie"}${eventDateStr ? ` (${eventDateStr})` : ""}`;
      setMessage(successMessage);
      setTimeout(() => setMessage(""), 8000);

      // Odśwież iframe kalendarza, żeby pokazać nowe wydarzenie
      if (contact?.sid) {
        const contactSid = String(contact.sid);
        const iframeId = `calendar-iframe-${contactSid}`;
        const iframe = document.getElementById(iframeId);
        if (iframe) {
          // Odśwież iframe przez zmianę src (dodanie timestamp żeby wymusić reload)
          const currentSrc = iframe.src;
          const url = new URL(currentSrc);
          url.searchParams.set('_refresh', Date.now().toString());
          iframe.src = url.toString();
          console.log("🔄 [createReservation] Odświeżono iframe kalendarza");
        }
      }

      // Po sukcesie rezerwacji - zapytaj o ofertę i Taurona tylko dla Umówionego spotkania (nie dla Rozmowy telefonicznej)
      if (isMeeting) {
      const offerPrice = String(priceForElectricalInspection || "").trim();
      const hasPrice = offerPrice !== "";
      const priceLine = `Cena za przegląd (${source.title}): ${hasPrice ? offerPrice : "(brak)"}`;
      const priceWarning = hasPrice ? "" : `\n\n⚠️ Nie podano ceny w bloku „${source.title}”. Wypełnij cenę w tym bloku przed wysłaniem oferty (lub oferta zostanie wysłana bez ceny).`;
      const wantOffer = window.confirm(
        `Czy wysłać OFERTĘ na przegląd elektryczny do: ${email}\n z terminem umówionego przeglądu: ${dateContactCustomer || "(brak)"}\n${priceLine} ?${priceWarning}`
      );

      if (wantOffer) {
        const earthingSystemType = source.earthingSystemType || "";

        console.log("📧 [createReservation] Wysyłanie oferty do klienta...", {
          email,
          nameFirst,
          dateContactCustomer,
        });

        const offerResult = await sendOfferElectricalInspection({
          email,
          name_first: nameFirst,
          phone,
          priceForElectricalInspection: offerPrice,
          dateContactCustomer,
          city,
          street_building_number: streetBuildingNumber,
          zip_code: zipCode,
          earthingSystemType,
        });

        // Wyświetl logi w konsoli, jeśli są dostępne
        if (offerResult.logs && Array.isArray(offerResult.logs) && offerResult.logs.length > 0) {
          console.group("📋 Logi serwera - Oferta (TRACE: " + (offerResult.trace || "N/A") + ")");
          offerResult.logs.forEach((logLine, index) => {
            if (logLine.includes("ERROR") || logLine.includes("SENT_FAIL")) {
              console.error(`[${index + 1}]`, logLine);
            } else if (logLine.includes("SENT_OK") || logLine.includes("SENDING")) {
              console.log(`[${index + 1}]`, logLine);
            } else if (logLine.includes("SMTP")) {
              console.debug(`[${index + 1}]`, logLine);
            } else {
              console.info(`[${index + 1}]`, logLine);
            }
          });
          console.groupEnd();
        }

        if (offerResult.ok && offerResult.success) {
          console.log("✅ [createReservation] Oferta wysłana pomyślnie", offerResult.trace ? `(TRACE: ${offerResult.trace})` : "");
          // Aktualizuj status wysłania oferty w formularzu
          setFormData((prev) => ({ ...prev, selectedStatusSentOffer: "Ofertę wysłano" }));
        } else {
          const msg = offerResult?.error || `Błąd wysyłki oferty (status ${offerResult?.httpStatus || "N/A"}).`;
          const traceInfo = offerResult?.trace ? `\n\nID śledzenia: ${offerResult.trace}` : "";
          console.error("❌ [createReservation] Błąd wysyłki oferty:", offerResult);
          alert(msg + traceInfo);
        }
      }

      const wantTauron = window.confirm(
        `Czy wysłać maila do Taurona o typ sieci dla adresu: ${city || "(miasto?)"} ${streetBuildingNumber || "(ulica/nr?)"} ?`
      );

      if (wantTauron) {
        if (!city || !streetBuildingNumber || !zipCode) {
          alert("Do wysłania maila do Taurona wymagane są: miasto, kod pocztowy, ulica/numer budynku.");
        } else {
          const earthingSystemType = formData.earthingSystemType || contact?.field_value_353 || "";
          
          // Ustaw typ uziemienia na "W trakcie weryfikacji-Typ sieci"
          if (earthingSystemType !== "W trakcie weryfikacji-Typ sieci") {
            setFormData((prev) => ({ ...prev, earthingSystemType: "W trakcie weryfikacji-Typ sieci" }));
          }

          console.log("📧 [createReservation] Wysyłanie maila do Taurona...", {
            city,
            streetBuildingNumber,
            zipCode,
          });

          const tauronResult = await sendMailToTauron({
            email,
            name_first: nameFirst,
            phone,
            city,
            street_building_number: streetBuildingNumber,
            zip_code: zipCode,
            earthingSystemType: "W trakcie weryfikacji-Typ sieci",
          });

          if (!(tauronResult.ok && tauronResult.success)) {
            const msg = tauronResult?.error || `Błąd wysyłki do Taurona (status ${tauronResult?.httpStatus || "N/A"}).`;
            console.error("❌ [createReservation] Błąd wysyłki do Taurona:", tauronResult);
            alert(msg);
          } else {
            console.log("✅ [createReservation] Mail do Taurona wysłany pomyślnie");
            // Zapisz typ uziemienia w bazie (jak w crm.php – saveToDataBase po ustawieniu)
            try {
              await updateContact({
                email: contact?.email ?? email,
                earthingSystemType: "W trakcie weryfikacji-Typ sieci",
                onlyEarthing: true,
              });
              setContacts((prev) =>
                prev.map((c) =>
                  c.sid === contact?.sid ? { ...c, field_value_353: "W trakcie weryfikacji-Typ sieci" } : c
                )
              );
            } catch (saveErr) {
              console.warn("⚠️ [createReservation] Błąd zapisu typ sieci do bazy:", saveErr);
            }
          }
        }
      }
      } // koniec if (isMeeting) – oferta i Tauron tylko dla Umówionego spotkania
    } catch (e) {
      console.error("❌ [createReservation] EXCEPTION:", {
        error: e,
        message: e?.message,
        stack: e?.stack,
      });
      alert("Błąd tworzenia rezerwacji: " + (e?.message || "Nieznany błąd"));
    } finally {
      // Zawsze wyłącz loading, nawet przy błędzie
      setCreatingReservation(false);
    }
  };

  const openMailCompose = (opts) => {
    setMailCompose({
      mode: opts.mode || "new",
      to: opts.to || "",
      subject: opts.subject || "",
      cc: opts.cc || "",
      bcc: opts.bcc || "",
      body: opts.body || "",
      bodyHtml: opts.bodyHtml || "",
      templateId: opts.templateId || "",
      template: opts.template || null,
      original: opts.original || null,
      contact: opts.contact || null,
      files: opts.files || [],
    });
  };

  const closeMailCompose = () => {
    setMailCompose(null);
  };

  /** Przy zapisie z Podglądu: zamienia wartości z danego kontaktu z powrotem na placeholdery {{key}}, żeby szablon działał dla każdego subskrybenta. */
  const revertRenderedToPlaceholders = (text, contact) => {
    if (!text || !contact) return text;
    const data = collectTemplateDataFromContact(contact);
    const entries = Object.entries(data)
      .filter(([, v]) => v != null && String(v).trim() !== "")
      .map(([k, v]) => [k, String(v).trim()])
      .sort((a, b) => b[1].length - a[1].length);
    let out = text;
    for (const [key, value] of entries) {
      out = out.split(value).join(`{{${key}}}`);
    }
    return out;
  };

  const handleSaveTemplateFromCompose = async () => {
    if (!mailCompose?.templateId || !mailCompose?.template) {
      alert("Brak danych szablonu do zapisu.");
      return;
    }
    if (!window.confirm("Zapisać bieżącą treść do szablonu? Nadpisze szablon w bazie.")) {
      return;
    }
    const tpl = mailCompose.template;
    const id = String(mailCompose.templateId || "").trim();
    const name = String(tpl.name || tpl.id || id || "").trim() || id;
    // Zachowaj oryginalne "to" z szablonu (np. {{email}}), żeby dla innego kontaktu podstawiał się jego adres
    const to = String(tpl.to ?? "").trim() || String(mailCompose.to || "").trim();
    // Temat i treść: zamień wartości z bieżącego kontaktu z powrotem na placeholdery ({{nameFirst}}, {{phone}}, {{city}} itd.)
    const subject = revertRenderedToPlaceholders(String(mailCompose.subject || "").trim(), mailCompose.contact);
    const body = revertRenderedToPlaceholders(String(mailCompose.body || "").trim(), mailCompose.contact);
    const hasHtml = isHtmlContent(body);
    const cc = parseCsvEmails(mailCompose.cc).map((email) =>
      revertRenderedToPlaceholders(email, mailCompose.contact)
    );
    const bcc = parseCsvEmails(mailCompose.bcc).map((email) =>
      revertRenderedToPlaceholders(email, mailCompose.contact)
    );
    const template = {
      id,
      name,
      to,
      subject,
      body_text: hasHtml ? "" : body,
      body_html: hasHtml ? body : "",
      cc,
      bcc,
    };
    setTemplatePreviewSaving(true);
    try {
      const result = await saveTemplate(template);
      if (result.ok) {
        const templatesResult = await getTemplatesList();
        if (templatesResult.ok) setTemplatesList(templatesResult.templates || []);
        alert("Zapisano szablon: " + id);
        closeMailCompose();
      } else {
        alert("Błąd zapisu szablonu: " + (result.error || "nieznany błąd"));
      }
    } catch (err) {
      console.error(err);
      alert("Błąd zapisu szablonu: " + (err?.message || "nieznany błąd"));
    } finally {
      setTemplatePreviewSaving(false);
    }
  };

  const handleMailReply = (mailCard, contact) => {
    const from = mailCard.dataset.from || "";
    const to = mailCard.dataset.to || "";
    const subject = mailCard.dataset.subject || "";
    const date = mailCard.dataset.date || "";
    const msgId = mailCard.dataset.msgid || "";

    let body = "";
    try {
      body = decodeURIComponent(mailCard.dataset.bodyText || "");
    } catch (_) {
      body = mailCard.dataset.bodyText || "";
    }

    const subjectValue = normalizeReSubject(subject);
    const quoted = buildQuotedBlock({ from, date, body });
    const bodyValue = `Dzień dobry,\n\n${quoted}`;

    openMailCompose({
      mode: "reply",
      to: contact?.email || "",
      subject: subjectValue,
      body: bodyValue,
      original: { msgId, from, to, subject, date },
      contact,
    });
  };

  const handleMailForward = (mailCard, contact) => {
    const from = mailCard.dataset.from || "";
    const to = mailCard.dataset.to || "";
    const subject = mailCard.dataset.subject || "";
    const date = mailCard.dataset.date || "";
    const msgId = mailCard.dataset.msgid || "";

    let body = "";
    try {
      body = decodeURIComponent(mailCard.dataset.bodyText || "");
    } catch (_) {
      body = mailCard.dataset.bodyText || "";
    }

    const subjectValue = normalizeFwdSubject(subject);
    const quoted = buildQuotedBlock({ from, date, body });
    const bodyValue = `Dzień dobry,\n\nPrzekazuję dalej.\n${quoted}`;

    openMailCompose({
      mode: "forward",
      to: "",
      subject: subjectValue,
      body: bodyValue,
      original: { msgId, from, to, subject, date },
      contact,
    });
  };

  const handleMailNew = (contact) => {
    openMailCompose({
      mode: "new",
      to: contact?.email || "",
      subject: "",
      body: "Dzień dobry,\n\n",
      contact,
    });
  };

  /** Analiza załączników maila (jak w crm.php – Zrób analizę załączników). */
  const handleMailAnalyzeAttachments = async (folder, uid, contact) => {
    if (!folder || !uid) {
      alert("Brak folder/uid dla tego maila (prawdopodobnie brak załączników).");
      return;
    }
    const key = `${String(contact?.sid || "")}-${uid}`;
    setAnalyzingMailKey(key);
    try {
      const zip = String(contact?.field_value_53 ?? "").trim();
      const city = String(contact?.field_value_18 ?? "").trim();
      const street = String(contact?.field_value_19 ?? "").trim();
      const crmAddress = [zip, city, street].filter(Boolean).join(" ").trim();
      const companyName = [contact?.name_first, contact?.name_last].filter(Boolean).join(" ").trim() || "";
      const data = await analyzeInvoiceMailAttachments({
        folder,
        uid,
        sid: contact?.sid ? String(contact.sid) : undefined,
        companyName,
        companyAddress: "",
        crmAddress,
        raw: analyzeFullData,
      });
      const invoiceCount = data?.invoices?.length ?? 0;
      const sourceCount = data?.sources?.length ?? 0;
      alert(`Analiza gotowa. Znaleziono ${invoiceCount} faktur z ${sourceCount} plików.`);
    } catch (e) {
      console.error(e);
      alert("Błąd analizy: " + (e?.message || String(e)));
    } finally {
      setAnalyzingMailKey(null);
    }
  };

  /** Otwiera wyniki analizy w nowej karcie (jak w crm.php – Pokaż wyniki analizy). */
  const handleMailShowAnalysis = (folder, uid, contact) => {
    if (!folder || !uid) return;
    const leadStage = String(contact?.field_value_357 ?? "").trim();
    const sid = contact?.sid ? String(contact.sid) : "";
    const mail = (contact?.email ?? "").trim();
    const params = new URLSearchParams({ folder, uid });
    if (leadStage) params.set("leadStage", leadStage);
    if (sid) params.set("sid", sid);
    if (mail) params.set("mail", mail);
    const url = `${window.location.origin}${window.location.pathname.replace(/\/?$/, "")}?${params.toString()}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleApplyTemplate = async () => {
    if (!mailCompose?.templateId || !mailCompose?.contact) return;

    const result = await getTemplateById(mailCompose.templateId);
    if (!result.ok || !result.template) {
      alert("Nie udało się pobrać szablonu.");
      return;
    }

    const tpl = result.template;
    const data = collectMailTemplateData(mailCompose.contact, expandedContactSid === mailCompose.contact?.sid ? formData : null, mailCompose.templateId, tpl.name);

    if (Array.isArray(tpl.required_fields) && tpl.required_fields.length) {
      const missing = tpl.required_fields.filter((k) => {
        const v = data && Object.prototype.hasOwnProperty.call(data, k) ? String(data[k] ?? "").trim() : "";
        return !v;
      });
      if (missing.length) {
        alert("Brak wymaganych danych do szablonu: " + missing.join(", "));
        return;
      }
    }

    const renderedTo = renderTemplateString(tpl.to || "", data).trim();
    const renderedSubject = renderTemplateString(tpl.subject || "", data).trim();
    const renderedHtml = tpl.body_html ? renderTemplateString(tpl.body_html, data) : "";
    const renderedText = tpl.body_text ? renderTemplateString(tpl.body_text, data) : "";
    const renderEmailCsv = (list) =>
      Array.isArray(list)
        ? list
            .map((x) => renderTemplateString(String(x || ""), data).trim())
            .filter(Boolean)
            .join(", ")
        : "";
    const composeBody =
      renderedHtml && renderedHtml.trim()
        ? renderedHtml
        : (renderedText || "");

    setMailCompose((prev) => ({
      ...prev,
      to: renderedTo || prev.to,
      subject: renderedSubject || prev.subject,
      cc: renderEmailCsv(tpl.cc),
      bcc: renderEmailCsv(tpl.bcc),
      body: composeBody || prev.body,
      bodyHtml: renderedHtml || "",
      template: tpl,
    }));
  };

  const handleDraftMailWithAi = async () => {
    if (!mailCompose?.template) {
      window.alert("Najpierw załaduj szablon.");
      return;
    }
    const contact = mailCompose.contact;
    const phone = String(
      (expandedContactSid === contact?.sid ? formData.phone : null) ?? contact?.phone ?? ""
    ).trim();
    const email = String(mailCompose.to || contact?.email || "").trim();
    const templateName =
      mailCompose.template?.name ||
      templatesList.find((t) => String(t.id || t.name || "") === String(mailCompose.templateId || ""))?.name ||
      mailCompose.templateId ||
      "";
    const cardForm =
      expandedContactSid === contact?.sid ? { ...formData } : buildFormDataFromContact(contact);
    if (expandedContactSid === contact?.sid) {
      cardForm.reactivePowerCompensationPrice = String(formData.reactivePowerCompensationPrice ?? "").trim();
      cardForm.averageMonthlyReactivePowerCost = String(formData.averageMonthlyReactivePowerCost ?? "").trim();
    }
    const servicePrice = String(cardForm.reactivePowerCompensationPrice || "").trim();
    const isCompensationOffer = isReactivePowerCompensationMail({
      subject: mailCompose.subject,
      templateName,
      templateId: mailCompose.templateId,
    });
    if (isCompensationOffer && !servicePrice) {
      window.alert(
        "Brak ceny usługi kompensacji mocy.\n\nUzupełnij pole „Cena usługi kompensacji mocy” na karcie, potem kliknij ponownie „Zredaguj za pomocą AI”."
      );
      return;
    }
    setAiDrafting(true);
    try {
      const profile = cardFormToAiProfile(cardForm);
      profile["Cena usługi kompensacji mocy (z pola na karcie)"] = servicePrice || "BRAK — nie wymyślaj ceny";
      const result = await draftMailWithAi({
        phone: phone || String(cardForm.phone || "").trim(),
        email: email || String(cardForm.email || "").trim(),
        subject: mailCompose.subject || "",
        body: mailCompose.body || "",
        templateName,
        servicePrice,
        contact: profile,
      });
      if (!result.ok) {
        window.alert("Nie udało się zredagować maila: " + (result.error || "nieznany błąd"));
        return;
      }
      setMailCompose((prev) => ({
        ...prev,
        subject: result.subject || prev.subject,
        body: result.body || prev.body,
      }));
    } catch (err) {
      console.error(err);
      window.alert("Błąd AI: " + (err?.message || "nieznany błąd"));
    } finally {
      setAiDrafting(false);
    }
  };

  // Funkcja pomocnicza do odświeżania historii maili dla kontaktu
  const refreshMailThreadForContact = async (contact) => {
    if (!contact) return;
    
    const sid = String(contact.sid || "");
    const email = (contact.email || "").trim();
    
    if (!sid || !email) return;
    
    // Oznacz jako ładowanie
    setMailMap((prev) => {
      const next = new Map(prev);
      next.set(sid, { loading: true, items: null, error: null });
      return next;
    });
    
    try {
      // Synchronizuj IMAP -> JSON (odebrane + wysłane ze skrzynki)
      await syncImapToJson({ folder: "MAILBOX", repairEmpty: 0, max: 300 });
      
      // Pobierz zaktualizowaną historię maili
      const mailResult = await getMailThread(email, 60);
      
      setMailMap((prev) => {
        const next = new Map(prev);
        const mailData = {
          loading: false,
          items: mailResult.ok ? mailResult.items : null,
          error: mailResult.ok ? null : (mailResult.error ?? "Błąd pobierania historii maili."),
        };
        next.set(sid, mailData);
        
        // Zapisz do sessionStorage jeśli items są załadowane
        if (mailResult.ok && mailResult.items) {
          saveMailMapToStorage(sid, mailResult.items);
        }
        
        return next;
      });
      
      // Zwiększ licznik, żeby wymusić re-render komponentów
      setMailMapUpdateCounter(prev => prev + 1);
      
      // Otwórz widok historii maili, aby użytkownik mógł zobaczyć wysłany mail
      setOpenMailThreads((prev) => {
        const next = new Map(prev);
        next.set(sid, true);
        return next;
      });
    } catch (err) {
      console.error("Błąd podczas odświeżania historii maili:", err);
      setMailMap((prev) => {
        const next = new Map(prev);
        next.set(sid, {
          loading: false,
          items: null,
          error: err?.message || "Błąd odświeżania historii maili",
        });
        return next;
      });
    }
  };

  /** Czy wybrany szablon to "raport z przeglądu elektrycznego" (jak js-sent-raport-electrical-inspection-button w crm.php) */
  const isElectricalReportTemplate = () =>
    isElectricalReportByIdOrName(mailCompose?.templateId, templatesList.find((t) => String(t.id || t.name || "") === String(mailCompose?.templateId || ""))?.name);

  /**
   * Po wysłaniu maila z tematem „Kompensacja mocy biernej” — zapytaj i zapisz na listę Netsendo 312
   * (email + fields[358] kwota kompensacji + fields[359] średni koszt mocy biernej).
   */
  const maybeSubscribeToReactivePowerOfferList = async (contact, formOverrides = null) => {
    const f = formOverrides || {};
    const useForm = expandedContactSid === contact?.sid;
    const email = String(
      f.email ??
        (useForm ? formData.email : null) ??
        contact?.email ??
        ""
    ).trim();
    if (!email) {
      alert("Brak adresu e-mail do zapisu na listę Netsendo.");
      return false;
    }

    const compensationPrice = String(
      f.reactivePowerCompensationPrice ??
        (useForm ? formData.reactivePowerCompensationPrice : null) ??
        contact?.reactivePowerCompensationPrice ??
        contact?.field_value_358 ??
        ""
    ).trim();
    const avgReactiveCost = String(
      f.averageMonthlyReactivePowerCost ??
        (useForm ? formData.averageMonthlyReactivePowerCost : null) ??
        contact?.averageMonthlyReactivePowerCost ??
        contact?.field_value_359 ??
        ""
    ).trim();
    const paybackMonths = String(
      f.compensationInvestmentPaybackMonths ??
        (useForm ? formData.compensationInvestmentPaybackMonths : null) ??
        contact?.compensationInvestmentPaybackMonths ??
        contact?.field_value_373 ??
        investmentPaybackMonths(compensationPrice, avgReactiveCost)
    ).trim();

    const saveToList = window.confirm(
      `${f.mailWasSent === false ? "" : "Wiadomość wysłana.\n\n"}` +
        `Czy zapisać subskrybenta na listę Netsendo „${REACTIVE_POWER_OFFER_LIST.label}”?\n\n` +
        `Email: ${email}\n` +
        `Cena usługi kompensacji mocy: ${compensationPrice || "(puste)"}\n` +
        `Średni miesięczny koszt mocy biernej: ${avgReactiveCost || "(puste)"}\n` +
        `Okres zwrotu inwestycji kompensacji: ${paybackMonths || "(puste)"} miesięcy`
    );
    if (!saveToList) return false;

    try {
      const nameFirst = String(
        f.name_first ?? f.nameFirst ?? (useForm ? formData.name_first : null) ?? contact?.name_first ?? ""
      ).trim();
      const phone = String(
        f.phone ?? (useForm ? formData.phone : null) ?? contact?.phone ?? ""
      ).trim();
      const city = String(
        f.city ?? (useForm ? formData.city : null) ?? contact?.field_value_18 ?? ""
      ).trim();
      const streetBuildingNumber = String(
        f.streetBuildingNumber ??
          (useForm ? formData.streetBuildingNumber : null) ??
          contact?.field_value_52 ??
          contact?.field_value_19 ??
          ""
      ).trim();
      const zipCode = String(
        f.zipCode ??
          (useForm ? formData.zipCode : null) ??
          contact?.field_value_53 ??
          contact?.field_value_20 ??
          ""
      ).trim();

      const netsendoFormData = new FormData();
      netsendoFormData.append("email", email);
      netsendoFormData.append("mlid", REACTIVE_POWER_OFFER_LIST.mlid);
      netsendoFormData.append("req", "email");
      netsendoFormData.append("token", REACTIVE_POWER_OFFER_LIST.token);
      netsendoFormData.append("fields[122]", REACTIVE_POWER_OFFER_LIST.fields122);
      if (nameFirst) netsendoFormData.append("fname", nameFirst);
      if (phone) netsendoFormData.append("phone", phone);
      if (city) netsendoFormData.append("fields[18]", city);
      if (streetBuildingNumber) netsendoFormData.append("fields[19]", streetBuildingNumber);
      if (zipCode) netsendoFormData.append("fields[20]", zipCode);
      if (compensationPrice) netsendoFormData.append("fields[358]", compensationPrice);
      if (avgReactiveCost) netsendoFormData.append("fields[359]", avgReactiveCost);
      if (paybackMonths) netsendoFormData.append("fields[373]", paybackMonths);

      await fetch("https://mail.korneliuszrduch.pl/subscribe.php", {
        method: "POST",
        mode: "no-cors",
        body: netsendoFormData,
      });
      setMessage(`✅ Zapisano na listę Netsendo „${REACTIVE_POWER_OFFER_LIST.label}”.`);
      setTimeout(() => setMessage(""), 5000);
      alert(`Zapisano na listę Netsendo „${REACTIVE_POWER_OFFER_LIST.label}”.`);
      return true;
    } catch (e) {
      console.warn("[maybeSubscribeToReactivePowerOfferList]", e);
      alert("Nie udało się zapisać na listę Netsendo: " + (e?.message || "błąd sieci"));
      return false;
    }
  };

  const handleSendMail = async () => {
    if (!mailCompose?.to?.trim()) {
      alert("Podaj adres w polu Do.");
      return;
    }

    const to = mailCompose.to.trim();
    const contact = mailCompose.contact;
    // Przy onlyStatus starszy backend mógł zerować pole 116, jeśli nie wysłano komentarza – zawsze podaj aktualną treść.
    const mailFlowCommentPreserve = (() => {
      if (!contact?.sid) return "";
      const draft = getLiveCardComment(contact.sid, undefined);
      if (draft !== undefined) return String(draft);
      if (expandedContactSid === contact.sid) {
        const formC = typeof formData.comments === "string" ? formData.comments : "";
        if (formC.trim() !== "") return formC;
      }
      return typeof contact.field_value_116 === "string" ? contact.field_value_116 : "";
    })();
    const cityFromCard = (expandedContactSid === contact?.sid ? formData.city : null) ?? contact?.field_value_18 ?? "";
    const streetFromCard = (expandedContactSid === contact?.sid ? formData.streetBuildingNumber : null) ?? contact?.streetBuildingNumber ?? contact?.field_value_52 ?? contact?.field_value_19 ?? "";
    let city = cityFromCard;
    let street = streetFromCard;
    if (isElectricalReportTemplate()) {
      const area = getInspectionPointArea(selectedInspectionPoint);
      const picked = pickInspectionFolderFields(
        area,
        formData,
        contact,
        expandedContactSid === contact?.sid
      );
      city = picked.city;
      street = picked.streetBuildingNumber;
    }
    const addrLine = [city, street].filter(Boolean).join(", ");
    const confirmMsg = addrLine
      ? `Czy na pewno wysłać do ${to}?\n\nAdres: ${addrLine}`
      : `Czy na pewno wysłać do ${to}?`;
    const confirmed = window.confirm(confirmMsg);

    const sentTemplateNameEarly =
      mailCompose.template?.name ||
      templatesList.find(
        (t) => String(t.id || t.name || "") === String(mailCompose.templateId || "")
      )?.name ||
      "";
    const isReactivePowerOfferMail = isReactivePowerCompensationMail({
      subject: mailCompose.subject,
      templateName: sentTemplateNameEarly,
      templateId: mailCompose.templateId,
    });

    // Anulowanie wysyłki: i tak zapytaj o zapis na listę kompensacji
    if (!confirmed) {
      if (isReactivePowerOfferMail) {
        await maybeSubscribeToReactivePowerOfferList(contact, {
          email: to,
          mailWasSent: false,
        });
      }
      return;
    }

    const isElectricalReport = isElectricalReportTemplate();
    let electricalReportDateContact = null; // zaktualizowana data przy raporcie elektrycznym

    // Szablon raportu elektrycznego wymaga załącznika
    if (isElectricalReport && (!mailCompose.files || mailCompose.files.length === 0)) {
      alert("Szablon „raport z przeglądu elektrycznego” wymaga załącznika. Dodaj plik (np. raport PDF) przed wysłaniem.");
      return;
    }

    // Szablon "raport z przeglądu elektrycznego" – jak js-sent-raport-electrical-inspection-button (crm.php)
    if (contact?.email && isElectricalReport) {
      const currentStage = (formData.statusStage || contact.field_value_357 || "").trim();
      if (currentStage !== "Wygrany") {
        const changeStage = window.confirm(
          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Wygrany?`
        );
        if (changeStage) {
          try {
            await updateContact({
              onlyStatus: true,
              email: contact.email,
              statusStage: "Wygrany",
              customerStatus: "100% 1-Przeglad elektryczny + raport wysłany",
              comments: mailFlowCommentPreserve,
            });
            setContacts((prev) =>
              prev.map((c) =>
                String(c.sid) === String(contact.sid)
                  ? { ...c, field_value_357: "Wygrany", field_value_115: "100% 1-Przeglad elektryczny + raport wysłany" }
                  : c
              )
            );
            if (expandedContactSid === contact.sid) {
              setFormData((prev) => ({
                ...prev,
                statusStage: "Wygrany",
                customerStatus: "100% 1-Przeglad elektryczny + raport wysłany",
              }));
            }
          } catch (e) {
            console.warn("[handleSendMail] Błąd aktualizacji statusStage (raport elektryczny):", e);
          }
        }
      }

      // Szablon raportu elektrycznego: zapytaj czy zmienić datę kontaktu na dzisiaj + 4 lata 11 miesięcy
      const nextInspectionDate = new Date();
      nextInspectionDate.setMonth(nextInspectionDate.getMonth() + 4 * 12 + 11); // +4 lata 11 miesięcy
      const nextInspectionStr = nextInspectionDate.toLocaleDateString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const changeDate = window.confirm(
        `Czy zmienić datę kontaktu na następny przegląd: ${nextInspectionStr} (dzisiaj + 4 lata 11 miesięcy)?`
      );
      if (changeDate && contact?.email) {
        const newDateContact = toDatetimeLocal(nextInspectionDate);
        electricalReportDateContact = newDateContact;
        try {
          await updateContact({
            onlyStatus: true,
            email: contact.email,
            dateContactCustomer: newDateContact,
          });
          setContacts((prev) =>
            prev.map((c) =>
              String(c.sid) === String(contact.sid) ? { ...c, field_value_171: newDateContact } : c
            )
          );
          if (expandedContactSid === contact.sid) {
            setFormData((prev) => ({ ...prev, dateContactCustomer: newDateContact }));
          }
        } catch (e) {
          console.warn("[handleSendMail] Błąd aktualizacji daty kontaktu (raport elektryczny):", e);
        }
      }
    }
    // Domyślnie: zapytaj o statusStage "Oferta wysłana" (tylko gdy NIE jest szablon raportu)
    else if (contact?.email) {
      const currentStage = (contact.field_value_357 || "").trim();
      if (currentStage !== "Oferta wysłana") {
        const changeStage = window.confirm(
          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Oferta wysłana?`
        );
        if (changeStage) {
          try {
            await updateContact({
              onlyStatus: true,
              email: contact.email,
              statusStage: "Oferta wysłana",
              customerStatus: "40% Wysłano maila z ofertą",
              comments: mailFlowCommentPreserve,
            });
            setContacts((prev) =>
              prev.map((c) =>
                String(c.sid) === String(contact.sid)
                  ? { ...c, field_value_357: "Oferta wysłana", field_value_115: "40% Wysłano maila z ofertą" }
                  : c
              )
            );
            if (expandedContactSid === contact.sid) {
              setFormData((prev) => ({
                ...prev,
                statusStage: "Oferta wysłana",
                customerStatus: "40% Wysłano maila z ofertą",
              }));
            }
          } catch (e) {
            console.warn("[handleSendMail] Błąd aktualizacji statusStage:", e);
          }
        }
      }
    }

    const effectiveMode = mailCompose.mode === "preview" ? "new" : mailCompose.mode;
    const body = mailCompose.body || "";
    const hasHtml = isHtmlContent(body);

    const filesToSave = Array.from(mailCompose.files || []);

    const result = await sendMail({
      mode: effectiveMode,
      to: mailCompose.to.trim(),
      subject: mailCompose.subject || "",
      cc: mailCompose.cc || "",
      bcc: mailCompose.bcc || "",
      body: hasHtml ? "" : body,
      body_html: hasHtml ? body : "",
      original: mailCompose.original,
      customer_email: mailCompose.contact?.email || "",
      files: filesToSave,
    });

    if (result.ok) {
      // Raport elektryczny: usuń subskrybenta z listy Netsendo 308 (jak crm.php js-sent-raport-electrical-inspection-button)
      if (isElectricalReport && contact?.sid) {
        try {
          const delResult = await deleteSubscriberFromList(contact.sid, 308);
          if (delResult?.success) {
            console.log("✅ Subskrybent usunięty z listy 308 (raport elektryczny).");
          } else {
            console.warn("[handleSendMail] Usunięcie z listy 308:", delResult?.message);
          }
        } catch (e) {
          console.warn("[handleSendMail] Błąd usuwania z listy 308:", e);
        }
      }

      let driveUploadNote = "";
      if (isElectricalReport) {
        const area = getInspectionPointArea(selectedInspectionPoint);
        const picked = pickInspectionFolderFields(
          area,
          formData,
          contact,
          expandedContactSid === contact?.sid
        );
        if (!picked.city || !picked.streetBuildingNumber || !picked.phone) {
          driveUploadNote =
            "Nie zapisano załączników na Dysku Google — brak miasta, ulicy lub telefonu zaznaczonego przeglądu.";
        } else if (filesToSave.length === 0) {
          driveUploadNote = "Nie zapisano załączników na Dysku Google — brak plików w wysyłce.";
        } else {
          try {
            const useForm = expandedContactSid === contact?.sid;
            const person = pickInspectionPersonFields(area, formData, contact, useForm);
            const reviewFields = collectFilledInspectionWindowFields(
              formData,
              "inspection",
              selectedInspectionPoint,
              contact,
              useForm
            );
            const reviewCaption = formatReviewFieldsCaption(reviewFields);
            const driveRes = await uploadGoogleDriveInspectionFiles({
              city: picked.city,
              streetBuildingNumber: picked.streetBuildingNumber,
              phone: picked.phone,
              firstName: person.firstName,
              lastName: person.lastName,
              email: person.email,
              reviewTitle: "Dane z przeglądu:",
              reviewFields,
              files: filesToSave.map((file) => ({
                file,
                caption: reviewCaption,
              })),
            });
            if (driveRes?.ok) {
              const folderName = driveRes.folder?.name || `${picked.city} ${picked.streetBuildingNumber} ${picked.phone}`;
              const n = Number(driveRes.accepted) || (Array.isArray(driveRes.uploaded) ? driveRes.uploaded.length : filesToSave.length);
              driveUploadNote = driveRes.background
                ? `Załączniki (${n}) przyjęte na serwer. Wysyłka na Dysk trwa w tle — możesz zamknąć kartę.\nFolder: ${folderName}`
                : `Załączniki (${n}) zapisane na Dysku w folderze:\n${folderName}`;
              if (Array.isArray(driveRes.errors) && driveRes.errors.length > 0) {
                driveUploadNote += `\nCzęść plików nie weszła: ${driveRes.errors.join("; ")}`;
              }
            } else {
              driveUploadNote =
                "Nie udało się zapisać załączników na Dysku Google: " +
                (driveRes?.error || "nieznany błąd");
            }
          } catch (e) {
            console.warn("[handleSendMail] Błąd zapisu załączników na Dysku:", e);
            driveUploadNote =
              "Nie udało się zapisać załączników na Dysku Google: " + (e?.message || "błąd sieci");
          }
        }
      }

      // Temat / nazwa szablonu „Kompensacja mocy biernej” → lista 312
      const sentSubject = String(mailCompose.subject || "");
      const sentTemplateName =
        mailCompose.template?.name ||
        templatesList.find(
          (t) => String(t.id || t.name || "") === String(mailCompose.templateId || "")
        )?.name ||
        "";
      const shouldAskReactivePowerList = isReactivePowerCompensationMail({
        subject: sentSubject,
        templateName: sentTemplateName,
        templateId: mailCompose.templateId,
      });

      // Przy kompensacji pytanie o listę już zawiera „Wiadomość wysłana” (mniej dialogów / mniej ryzyka blokady przeglądarki)
      if (!shouldAskReactivePowerList) {
        alert(driveUploadNote ? `Wiadomość wysłana.\n\n${driveUploadNote}` : "Wiadomość wysłana.");
      } else if (driveUploadNote) {
        alert(driveUploadNote);
      }

      // Szablon raportu elektrycznego – zapytaj czy zapisać do Netsendo "PO PRZEGLĄDZIE ELEKTRYCZNYM" (jak crm.js sentRaportElectricalInspection)
      if (isElectricalReport && contact?.email) {
        const saveToNetsendo = window.confirm(
          "Czy zapisać mail do listy Netsendo „PO PRZEGLĄDZIE ELEKTRYCZNYM”?"
        );
        if (saveToNetsendo) {
          try {
            const email = contact.email;
            const nameFirst = formData.name_first || contact.name_first || "";
            const phone = formData.phone || contact.phone || "";
            const city = formData.city || contact.field_value_18 || "";
            const streetBuildingNumber = formData.streetBuildingNumber || contact.field_value_52 || contact.field_value_19 || "";
            const zipCode = formData.zipCode || contact.field_value_53 || contact.field_value_20 || "";
            const dateContactCustomer = electricalReportDateContact ?? formData.dateContactCustomer ?? contact.field_value_171 ?? "";

            const netsendoFormData = new FormData();
            netsendoFormData.append("email", email);
            netsendoFormData.append("mlid", "309");
            netsendoFormData.append("req", "email");
            netsendoFormData.append("token", "e90f827f21f86689739b4ee276e1771c01e72747");
            netsendoFormData.append("fields[122]", "PO PRZEGLĄDZIE ELEKTRYCZNYM");
            netsendoFormData.append("fields[234]", "Raport wysłano");
            netsendoFormData.append("fields[115]", "100% 1-Przeglad elektryczny + raport wysłany");
            if (nameFirst) netsendoFormData.append("fname", nameFirst);
            if (phone) netsendoFormData.append("phone", phone);
            if (city) netsendoFormData.append("fields[18]", city);
            if (streetBuildingNumber) netsendoFormData.append("fields[19]", streetBuildingNumber);
            if (zipCode) netsendoFormData.append("fields[20]", zipCode);
            if (dateContactCustomer) netsendoFormData.append("fields[171]", dateContactCustomer);

            await fetch("https://mail.korneliuszrduch.pl/subscribe.php", {
              method: "POST",
              mode: "no-cors",
              body: netsendoFormData,
            });
            setMessage("✅ Mail zapisany do listy Netsendo PO PRZEGLĄDZIE ELEKTRYCZNYM.");
            setTimeout(() => setMessage(""), 5000);
            alert("Zapisano do listy Netsendo „PO PRZEGLĄDZIE ELEKTRYCZNYM”.");
          } catch (e) {
            console.warn("[handleSendMail] Błąd zapisu do Netsendo:", e);
            alert("Nie udało się zapisać do Netsendo: " + (e?.message || "błąd sieci"));
          }
        }
      }

      if (shouldAskReactivePowerList) {
        await maybeSubscribeToReactivePowerOfferList(contact, {
          email: to,
          mailWasSent: true,
        });
      }

      closeMailCompose();

      // Odśwież historię maili dla kontaktu, jeśli jest dostępny
      await refreshMailThreadForContact(mailCompose.contact);
    } else {
      alert(`Błąd wysyłki: ${result.error}`);
    }
  };

  const handleSaveFromCard = async (contactSid, options = {}) => {
    const skipNavigation = Boolean(options.skipNavigation);
    const data =
      contactSid === "new" && options.formOverride && typeof options.formOverride === "object"
        ? options.formOverride
        : formData;
    const emailVal = (data.email ?? "").trim();
    const phoneVal = (data.phone ?? "").trim();

    if (contactSid === "new") {
      if (!emailVal && !phoneVal) {
        persistLocalNewContactDraft(data, { onSaveButton: true });
        return false;
      }
      try {
        setSaving(true);
        setError("");
        setMessage("");
        setFoundRelatedContacts(null);
        const searchResult = await searchContacts(emailVal, phoneVal);
        const found = searchResult?.contacts || [];
        if (found.length > 0) {
          persistLocalNewContactDraft(data);
          setFoundRelatedContacts(found);
          const byWhat = emailVal && phoneVal
            ? "po adresie e-mail i numerze telefonu"
            : emailVal
            ? "po adresie e-mail"
            : "po numerze telefonu";
          const msg = `Znaleziono dopasowania: ${found.length} powiązany(ch) kontakt(ów) ${byWhat}. Wybierz kontakt z listy poniżej, aby go otworzyć, lub wpisz inne dane, aby dodać nowy.`;
          setMessage(msg);
          setTimeout(() => setMessage(""), 5000);
          window.alert(msg);
          return false;
        }
        const baseMsg = emailVal && phoneVal
          ? "Brak powiązanych kontaktów. Czy stworzyć nowy kontakt z podanym mailem i telefonem?"
          : emailVal
          ? "Brak powiązanych kontaktów. Czy stworzyć nowy kontakt z podanym mailem?"
          : "Brak powiązanych kontaktów. Czy stworzyć nowy kontakt z podanym telefonem?";
        const formParts = buildNewContactConfirmLines(data);
        const confirmMsg = baseMsg + (formParts.length ? "\n\nDane do dodania:\n" + formParts.join("\n") : "");
        const ok = window.confirm(confirmMsg);
        if (!ok) {
          persistLocalNewContactDraft(data);
          return false;
        }
        if (!confirmSaveIfStageEmpty(data.statusStage)) {
          persistLocalNewContactDraft(data);
          return false;
        }
        const reg = await registerContact({
          name_first: data.name_first ?? "",
          name_last: data.name_last ?? "",
          email: data.email?.trim() ?? "",
          phone: data.phone ?? "",
          placeOfAcquiringTheCustomer: data.placeRecommendedTerminal ?? "",
          selectedElectricalService: data.selectedElectricalService ?? "",
          selectedPowerCompensationService: data.selectedPowerCompensationService ?? "",
          selectedCashLessPaymentService: data.selectedCashLessPaymentService ?? "",
          selectedTrainingService: data.selectedTrainingService ?? "",
          leadStage: data.statusStage ?? "Nowy",
        });
        const savedEmail = String(reg?.email || emailVal || "").trim();
        const savedPhone = String(reg?.phone || phoneVal || "").trim();
        // Zapisz wszystkie pola z formularza „Edytuj kontakt” (adres, NIP, usługi, ceny, komentarze itd.)
        const updatePayload = {
          email: savedEmail,
          name_first: data.name_first ?? "",
          name_last: data.name_last ?? "",
          phone: savedPhone,
          city: data.city ?? "",
          streetBuildingNumber: data.streetBuildingNumber ?? "",
          zipCode: data.zipCode ?? "",
          companyTaxNumber: data.companyTaxNumber ?? "",
          companyName: data.companyName ?? "",
          companyStreet: data.companyStreet ?? "",
          companyStreetNumber: "",
          companyPremisesNumber: "",
          companyZipCode: data.companyZipCode ?? "",
          companyCity: data.companyCity ?? "",
          compensationStreet: data.compensationStreet ?? "",
          compensationBuildingAndPremisesNumber: "",
          compensationZipCode: data.compensationZipCode ?? "",
          compensationCity: data.compensationCity ?? "",
          inspectionPointName: data.inspectionPointName ?? "",
          inspectionPointStreet: data.inspectionPointStreet ?? "",
          inspectionPointBuildingAndPremisesNumber: "",
          inspectionPointZipCode: data.inspectionPointZipCode ?? "",
          inspectionPointCity: data.inspectionPointCity ?? "",
          inspectionPointFirstName: data.inspectionPointFirstName ?? "",
          inspectionPointLastName: data.inspectionPointLastName ?? "",
          inspectionPointPhone: data.inspectionPointPhone ?? "",
          inspectionPointEmail: data.inspectionPointEmail ?? "",
          inspectionPoint2Name: data.inspectionPoint2Name ?? "",
          inspectionPoint2Street: data.inspectionPoint2Street ?? "",
          inspectionPoint2ZipCode: data.inspectionPoint2ZipCode ?? "",
          inspectionPoint2City: data.inspectionPoint2City ?? "",
          inspectionPoint2FirstName: data.inspectionPoint2FirstName ?? "",
          inspectionPoint2LastName: data.inspectionPoint2LastName ?? "",
          inspectionPoint2Phone: data.inspectionPoint2Phone ?? "",
          inspectionPoint2Email: data.inspectionPoint2Email ?? "",
          inspectionPoint3Name: data.inspectionPoint3Name ?? "",
          inspectionPoint3Street: data.inspectionPoint3Street ?? "",
          inspectionPoint3ZipCode: data.inspectionPoint3ZipCode ?? "",
          inspectionPoint3City: data.inspectionPoint3City ?? "",
          inspectionPoint3FirstName: data.inspectionPoint3FirstName ?? "",
          inspectionPoint3LastName: data.inspectionPoint3LastName ?? "",
          inspectionPoint3Phone: data.inspectionPoint3Phone ?? "",
          inspectionPoint3Email: data.inspectionPoint3Email ?? "",
          selectedOptionCompanyOfTerminal: data.selectedOptionCompanyOfTerminal ?? "",
          selectedElectricalService: data.selectedElectricalService ?? "",
          selectedCashLessPaymentService: data.selectedCashLessPaymentService ?? "",
          selectedPowerCompensationService: data.selectedPowerCompensationService ?? "",
          selectedTrainingService: data.selectedTrainingService ?? "",
          statusStage: data.statusStage ?? "Nowy",
          customerStatus: data.customerStatus ?? "",
          dateContactCustomer: data.dateContactCustomer ?? "",
          comments: data.comments ?? "",
          selectedStatusSentOffer: data.selectedStatusSentOffer ?? "",
          selectedStatusOpenOffer: data.selectedStatusOpenOffer ?? "",
          earthingSystemType: data.earthingSystemType ?? "",
          selectedHasPhotovoltaics: data.selectedHasPhotovoltaics ?? "",
          selectedTypeOfBuilding: data.selectedTypeOfBuilding ?? "",
          selectedNumberOfStoreys: data.selectedNumberOfStoreys ?? "",
          selectednumberofsquaremetersofthebuilding: data.selectednumberofsquaremetersofthebuilding ?? "",
          priceForElectricalInspection: data.priceForElectricalInspection ?? "",
          electricalInspectionDate1: data.electricalInspectionDate1 ?? "",
          electricalInspectiontime: data.electricalInspectiontime ?? "",
          priceForadditionalElectricalServices: data.priceForadditionalElectricalServices ?? "",
          additionalelectricalservicetime: data.additionalelectricalservicetime ?? "",
          reactivePowerCompensationPrice: data.reactivePowerCompensationPrice ?? "",
          averageMonthlyReactivePowerCost: data.averageMonthlyReactivePowerCost ?? "",
          compensationInvestmentPaybackMonths:
            data.compensationInvestmentPaybackMonths ||
            investmentPaybackMonths(
              data.reactivePowerCompensationPrice,
              data.averageMonthlyReactivePowerCost
            ),
          idCompensatorLopi: data.idCompensatorLopi ?? "",
          serialNumberCompensatorLopi: data.serialNumberCompensatorLopi ?? "",
        };
        await updateContact(updatePayload);
        setMessage(reg?.created === false ? "Kontakt już istniał – zaktualizowano dane." : "Kontakt dodany.");
        setNewContactDraft(null);
        setEditingContact(null);
        clearNewContactDraftStorage();
        setLocalNewContactDraft(null);
        const url = new URL(window.location.href);
        url.searchParams.set("page", "leads");
        url.searchParams.delete("new");
        if (savedEmail && !savedEmail.endsWith("@lead.local")) {
          url.searchParams.set("mail", savedEmail);
          url.searchParams.set("sync", "1");
          url.searchParams.delete("phone");
          url.searchParams.delete("email");
        } else if (savedPhone) {
          url.searchParams.set("phone", savedPhone);
          url.searchParams.set("sync", "1");
          url.searchParams.delete("mail");
          url.searchParams.delete("email");
        } else if (savedEmail) {
          url.searchParams.set("mail", savedEmail);
          url.searchParams.set("sync", "1");
        }
        if (skipNavigation) {
          return true;
        }
        window.location.href = url.toString();
        return true;
      } catch (e) {
        setError(`Błąd dodawania kontaktu: ${e.message}`);
        return false;
      } finally {
        setSaving(false);
      }
    }

    const contact = contacts.find((c) => c.sid === contactSid);
    const currentEmail = (contact?.email ?? "").trim().toLowerCase();
    const newEmail = (formData.email ?? "").trim().toLowerCase();
    const emailChanged = !!currentEmail && !!newEmail && currentEmail !== newEmail;

    if (emailChanged) {
      const ok = window.confirm(
        `Email został zmieniony (${contact?.email ?? ""} → ${formData.email ?? ""}). Utworzyć nowy kontakt z tym emailem?\n\nOK = Tak, kontynuuj\nAnuluj = Nie, anuluj zapis`
      );
      if (!ok) {
        return false;
      }
      const withFormData = window.confirm(
        `Jak utworzyć nowy kontakt?\n\nOK = Nowy kontakt z danymi z formularza\nAnuluj = Całkowicie nowy (pusty) kontakt`
      );
      try {
        setSaving(true);
        setError("");
        setMessage("");
        if (withFormData) {
          const newEmailVal = formData.email?.trim() ?? "";
          await updateContact({
            onlyStatus: true,
            email: contact?.email ?? "",
            customerStatus: "0% Klient podał inny mail",
            statusStage: "Klient podał inny mail",
            comments: `Klient podał nowy mail: ${newEmailVal}`,
          });
          await registerContact({
            name_first: formData.name_first ?? "",
            email: newEmailVal,
            phone: formData.phone ?? "",
            placeOfAcquiringTheCustomer: formData.placeRecommendedTerminal ?? "",
            selectedCashLessPaymentService: formData.selectedCashLessPaymentService ?? "",
            selectedElectricalService: formData.selectedElectricalService ?? "",
            selectedPowerCompensationService: formData.selectedPowerCompensationService ?? "",
            selectedTrainingService: formData.selectedTrainingService ?? "",
            leadStage: "Nowy",
          });
          const payload = {
            ...formData,
            email: newEmailVal,
            nameFirst: formData.name_first,
            nameLast: formData.name_last,
            statusStage: "Nowy",
            customerStatus: "",
          };
          await updateContact(payload);
        } else {
          const newEmailVal = formData.email?.trim() ?? "";
          await registerContact({
            name_first: "",
            email: newEmailVal,
            phone: "",
          });
        }
        setMessage("Nowy kontakt utworzony.");
        const newEmail = (formData.email ?? "").trim();
        const url = new URL(window.location.href);
        url.searchParams.set("mail", newEmail);
        url.searchParams.delete("email");
        url.searchParams.set("sync", "1");
        if (skipNavigation) {
          return true;
        }
        window.location.href = url.toString();
        return true;
      } catch (err) {
        setError(`Błąd tworzenia kontaktu: ${err.message}`);
        console.error(err);
        return false;
      } finally {
        setSaving(false);
      }
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const sidKey = String(contactSid);
      const cardData = { ...formData };
      if (cardCommentsDraftRef.current.has(sidKey) || cardCommentsDraft.has(sidKey)) {
        cardData.comments = getLiveCardComment(contactSid, cardData.comments || "") ?? "";
      }
      if (cardStatusDraft.has(sidKey)) cardData.customerStatus = cardStatusDraft.get(sidKey) ?? "";
      if (cardDateDraft.has(sidKey)) cardData.dateContactCustomer = cardDateDraft.get(sidKey) ?? "";
      if (cardStageDraft.has(sidKey)) cardData.statusStage = cardStageDraft.get(sidKey) ?? "";
      const payload = { ...cardData };
      payload.nameFirst = payload.name_first ?? "";
      payload.nameLast = payload.name_last ?? "";
      payload.compensationInvestmentPaybackMonths =
        investmentPaybackMonths(
          payload.reactivePowerCompensationPrice,
          payload.averageMonthlyReactivePowerCost
        ) || payload.compensationInvestmentPaybackMonths || "";
      const commentText = (payload.comments || "").trim();
      const savedComment = (contacts.find((c) => c.sid === contactSid)?.field_value_116 || "").trim();
      const commentChanged = commentText !== savedComment;
      if (commentChanged && commentText) {
        const now = new Date();
        const dateStr = now.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
        payload.comments = `${commentText} [zapis: ${dateStr}]`;
      }
      if (payload.customerStatus === "0% 6 Brak kontaktu") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Brak kontaktu") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Brak kontaktu?`
          );
          if (ok) payload.statusStage = "Brak kontaktu";
        }
      }
      if (payload.customerStatus === "0% Teren lub usługa nieobsługiwana") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Niekwalifikowany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
          );
          if (ok) payload.statusStage = "Niekwalifikowany";
        }
      }
      if (payload.customerStatus === "0% Pomyłka") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Niekwalifikowany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
          );
          if (ok) payload.statusStage = "Niekwalifikowany";
        }
      }
      if (payload.customerStatus === "0% Niekwalifikowany") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Niekwalifikowany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
          );
          if (ok) payload.statusStage = "Niekwalifikowany";
        }
      }
      if (payload.customerStatus === "0% 1 Podpisał z konkurencja") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Przegrany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Przegrany?`
          );
          if (ok) payload.statusStage = "Przegrany";
        }
      }
      if (payload.customerStatus === "40% Wysłano maila z ofertą") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Oferta wysłana") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Oferta wysłana?`
          );
          if (ok) payload.statusStage = "Oferta wysłana";
        }
      }
      if (payload.customerStatus === "42% Umówione spotkanie") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Spotkanie umówione") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Spotkanie umówione?`
          );
          if (ok) payload.statusStage = "Spotkanie umówione";
        }
      }
      if (payload.customerStatus === "100% 1-Przegląd elektryczny + raport wysłany") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Wygrany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Wygrany?`
          );
          if (ok) payload.statusStage = "Wygrany";
        }
      }
      if (payload.customerStatus === "100% Kompensator zainstalowany") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Wygrany") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Wygrany?`
          );
          if (ok) payload.statusStage = "Wygrany";
        }
      }
      if (payload.customerStatus === "70% Czas na decyzję") {
        const currentStage = (payload.statusStage || (contacts.find((c) => c.sid === contactSid)?.field_value_357) || "").trim();
        if (currentStage !== "Decyzja") {
          const ok = window.confirm(
            `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Decyzja?`
          );
          if (ok) payload.statusStage = "Decyzja";
        }
      }
      // Przy "Ukryj kontakt do jutra" nie zmieniamy Etap (statusStage) – zostaje taki jak był
      if (!confirmSaveIfStageEmpty(payload.statusStage)) {
        return false;
      }
      let newDateContact = null;
      if (payload.customerStatus && STATUSES_TO_SHIFT_DATE.has(payload.customerStatus)) {
        newDateContact = toDatetimeLocal(new Date(Date.now() + 20 * 60 * 60 * 1000));
        payload.dateContactCustomer = newDateContact;
      }

      await updateContact(payload);

      const savedMessage = newDateContact
        ? "Zapis poprawny. Data kontaktu ustawiona na jutro."
        : "Zapis poprawny.";
      setMessage(savedMessage);

      if (saveMessageTimeoutRef.current) clearTimeout(saveMessageTimeoutRef.current);
      saveMessageTimeoutRef.current = setTimeout(() => setMessage(""), 5000);

      // Synchronizuj z Google Contacts w tle (nie blokuje zapisu) – backend wymaga email LUB telefon
      const contact = contacts.find((c) => c.sid === contactSid);
      const emailForSync = (payload.email ?? "").trim() || (contact?.email ?? "").trim();
      const phoneForSync = (payload.phone ?? "").trim() || (contact?.phone ?? "").trim();
      const googleContactPayload = {
        name_first: payload.name_first ?? contact?.name_first ?? "",
        name_last: payload.name_last ?? contact?.name_last ?? "",
        email: emailForSync,
        phone: phoneForSync,
        city: payload.city ?? contact?.field_value_18 ?? "",
        streetBuildingNumber: payload.streetBuildingNumber ?? contact?.field_value_52 ?? "",
        zipCode: payload.zipCode ?? contact?.field_value_53 ?? "",
        companyName: String(payload.companyName || formData.companyName || contact?.field_value_147 || "").trim(),
        companyTaxNumber: String(
          payload.companyTaxNumber || formData.companyTaxNumber || contact?.field_value_120 || ""
        ).trim(),
        nip: String(
          payload.companyTaxNumber || formData.companyTaxNumber || contact?.field_value_120 || ""
        ).trim(),
        sid: contactSid,
        comments: payload.comments ?? contact?.field_value_116 ?? "",
      };
      if (!googleContactPayload.email && !googleContactPayload.phone) {
        if (saveMessageTimeoutRef.current) clearTimeout(saveMessageTimeoutRef.current);
        setMessage((m) => (m ? `${m} Sync Google pominięty (brak email i telefonu).` : "Zapis poprawny. Sync Google pominięty (brak email i telefonu)."));
        saveMessageTimeoutRef.current = setTimeout(() => setMessage(""), 5000);
      } else {
        syncGoogleContact(googleContactPayload).then((res) => {
          if (saveMessageTimeoutRef.current) {
            clearTimeout(saveMessageTimeoutRef.current);
            saveMessageTimeoutRef.current = null;
          }
          if (res?.ok) {
            const name = [googleContactPayload.name_first, googleContactPayload.name_last].filter(Boolean).join(" ") || "–";
            const mail = googleContactPayload.email || "–";
            const phone = googleContactPayload.phone || "–";
            const syncInfo = `${name} | ${mail} | ${phone} – zsynchronizowane w Google.`;
            setMessage((m) => (m ? `${m} ${syncInfo}` : syncInfo));
          } else {
            const errMsg = res?.error || "Nieznany błąd";
            console.warn("[handleSaveFromCard] Google sync:", errMsg);
            setMessage((m) => (m ? `${m} Sync Google: ${errMsg}` : `Zapis poprawny. Sync Google: ${errMsg}`));
          }
          saveMessageTimeoutRef.current = setTimeout(() => setMessage(""), 5000);
        }).catch((e) => {
          console.warn("[handleSaveFromCard] Google sync error:", e);
          if (saveMessageTimeoutRef.current) {
            clearTimeout(saveMessageTimeoutRef.current);
            saveMessageTimeoutRef.current = null;
          }
          const errText = e?.message || "Błąd sieci lub CORS.";
          setMessage((m) => (m ? `${m} Sync Google: ${errText}` : `Zapis poprawny. Sync Google: ${errText}`));
          saveMessageTimeoutRef.current = setTimeout(() => setMessage(""), 5000);
        });
      }

      setFormData((prev) => ({
        ...prev,
        customerStatus: payload.customerStatus,
        dateContactCustomer: payload.dateContactCustomer ?? prev.dateContactCustomer,
        ...(payload.statusStage !== undefined && { statusStage: payload.statusStage }),
        ...(payload.comments !== undefined && { comments: payload.comments }),
      }));

      setContacts((prev) =>
        prev.map((c) => {
          if (c.sid !== contactSid) return c;
          const updated = { ...c, field_value_115: payload.customerStatus };
          if (payload.name_first !== undefined) updated.name_first = payload.name_first;
          if (payload.name_last !== undefined) updated.name_last = payload.name_last;
          if (payload.phone !== undefined) updated.phone = payload.phone;
          if (payload.email !== undefined) updated.email = payload.email;
          if (payload.city !== undefined) updated.field_value_18 = payload.city;
          if (payload.streetBuildingNumber !== undefined) updated.field_value_52 = payload.streetBuildingNumber;
          if (payload.zipCode !== undefined) updated.field_value_53 = payload.zipCode;
          if (payload.dateContactCustomer != null) updated.field_value_171 = payload.dateContactCustomer;
          if (payload.priceForElectricalInspection !== undefined) updated.field_value_345 = payload.priceForElectricalInspection;
          if (payload.electricalInspectionDate1 !== undefined) updated.field_value_360 = payload.electricalInspectionDate1;
          if (payload.statusStage !== undefined) updated.field_value_357 = payload.statusStage;
          if (payload.selectedOptionCompanyOfTerminal !== undefined) updated.field_value_112 = payload.selectedOptionCompanyOfTerminal;
          if (payload.comments !== undefined) updated.field_value_116 = payload.comments;
          return updated;
        })
      );
      setCardStatusDraft((prev) => {
        const next = new Map(prev);
        next.delete(sidKey);
        return next;
      });
      setCardStageDraft((prev) => {
        const next = new Map(prev);
        next.delete(sidKey);
        return next;
      });
      setCardCommentsDraft((prev) => {
        const next = new Map(prev);
        next.delete(sidKey);
        return next;
      });
      cardCommentsDraftRef.current.delete(sidKey);
      setCardDateDraft((prev) => {
        const next = new Map(prev);
        next.delete(sidKey);
        return next;
      });

      await loadContacts();
      setExpandedContactSid(contactSid);
      return true;
    } catch (err) {
      setError(`Błąd zapisu: ${err.message}`);
      console.error(err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleViewMeasurements = async (contactSid) => {
    const meterSerial = String(formData.measurementMeterSerialNumber || "").trim();
    const startDate = formData.networkMeasurementStartDate;
    const stopDate = formData.networkMeasurementStopDate;
    if (!meterSerial) {
      window.alert("Uzupełnij licznik serial pomiarowy, żeby zobaczyć pomiary.");
      return;
    }
    const hasDates =
      Boolean(String(startDate || "").trim()) || Boolean(String(stopDate || "").trim());
    const shouldSave = hasDates
      ? window.confirm("Zapisać kartę przed otwarciem pomiarów?")
      : true;
    if (shouldSave) {
      const saved = await handleSaveFromCard(contactSid, { skipNavigation: true });
      if (!saved) return;
    }
    openEnergyMeasurements({
      meterSerial,
      startDate,
      stopDate,
      compensationStreet: formData.compensationStreet,
      compensationZipCode: formData.compensationZipCode,
      compensationCity: formData.compensationCity,
      email: formData.email,
      phone: formData.phone,
    });
  };

  const getContactHeaderAddress = () => {
    const street = String(formData.streetBuildingNumber || "").trim();
    const zip = String(formData.zipCode || "").trim();
    const city = String(formData.city || "").trim();
    const company = String(formData.companyName || "").trim();
    const personName = [formData.name_first, formData.name_last]
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .join(" ");
    return { street, zip, city, company, personName };
  };

  const startNewContactFromInspectionPoint = async (pointId, sourceContact) => {
    const area = getInspectionPointArea(pointId);
    const snapshot = buildNewContactFormFromInspectionPoint(formData, area.id, sourceContact);
    snapshot.dateContactCustomer = toDatetimeLocal(new Date());
    const hasPersonOrAddress = Boolean(
      snapshot.name_first ||
      snapshot.name_last ||
      snapshot.email ||
      snapshot.phone ||
      snapshot.city ||
      snapshot.streetBuildingNumber ||
      snapshot.inspectionPointName
    );
    if (!hasPersonOrAddress) {
      window.alert(`Uzupełnij dane w ${area.title}, żeby utworzyć nowy kontakt.`);
      return;
    }
    if (!snapshot.email && !snapshot.phone) {
      window.alert(`Uzupełnij telefon albo email w ${area.title}, żeby utworzyć osobny kontakt.`);
      return;
    }
    openNewContactDraft(snapshot.email, snapshot.phone, "", {
      name_first: snapshot.name_first,
      name_last: snapshot.name_last,
      city: snapshot.city,
      streetBuildingNumber: snapshot.streetBuildingNumber,
      zipCode: snapshot.zipCode,
      selectedElectricalService: snapshot.selectedElectricalService,
      statusStage: snapshot.statusStage,
      dateContactCustomer: snapshot.dateContactCustomer,
      placeRecommendedTerminal: snapshot.placeRecommendedTerminal,
      selectedTypeOfBuilding: snapshot.selectedTypeOfBuilding,
      selectedNumberOfStoreys: snapshot.selectedNumberOfStoreys,
      selectednumberofsquaremetersofthebuilding: snapshot.selectednumberofsquaremetersofthebuilding,
      priceForElectricalInspection: snapshot.priceForElectricalInspection,
      selectedHasPhotovoltaics: snapshot.selectedHasPhotovoltaics,
      formSnapshot: snapshot,
    });
    persistLocalNewContactDraft(snapshot, { onSaveButton: false });
    requestAnimationFrame(() => {
      newContactDraftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    await handleSaveFromCard("new", { formOverride: snapshot });
  };

  const copyContactAddressToInspectionPoint = (pointId = 1) => {
    const area = getInspectionPointArea(pointId);
    const { street, zip, city, company, personName } = getContactHeaderAddress();
    const firstName = String(formData.name_first || "").trim();
    const lastName = String(formData.name_last || "").trim();
    const phone = String(formData.phone || "").trim();
    const email = String(formData.email || "").trim();
    if (!street && !zip && !city && !company && !personName && !firstName && !lastName && !phone && !email) {
      window.alert("Uzupełnij imię, nazwisko, email, telefon lub adres przy karcie kontaktu, żeby skopiować dane.");
      return;
    }
    rememberFilledCardSource("inspection", area.id);
    setFormData((prev) => ({
      ...prev,
      [area.nameKey]: company || personName || prev[area.nameKey],
      [area.streetKey]: street || prev[area.streetKey],
      [area.zipKey]: zip || prev[area.zipKey],
      [area.cityKey]: city || prev[area.cityKey],
      [area.firstNameKey]: firstName || prev[area.firstNameKey],
      [area.lastNameKey]: lastName || prev[area.lastNameKey],
      [area.phoneKey]: phone || prev[area.phoneKey],
      [area.emailKey]: email || prev[area.emailKey],
    }));
  };

  const copyContactAddressToCompensation = () => {
    const { street, zip, city } = getContactHeaderAddress();
    if (!street && !zip && !city) {
      window.alert("Uzupełnij adres przy karcie kontaktu, żeby skopiować dane.");
      return;
    }
    rememberFilledCardSource("compensation", 1);
    setFormData((prev) => ({
      ...prev,
      compensationStreet: street || prev.compensationStreet,
      compensationZipCode: zip || prev.compensationZipCode,
      compensationCity: city || prev.compensationCity,
    }));
  };

  const copyInspectionPointToMainContact = (pointId = 1) => {
    const area = getInspectionPointArea(pointId);
    const firstName = String(formData[area.firstNameKey] || "").trim();
    const lastName = String(formData[area.lastNameKey] || "").trim();
    const phone = String(formData[area.phoneKey] || "").trim();
    const email = String(formData[area.emailKey] || "").trim();
    const street = String(formData[area.streetKey] || "").trim();
    const zip = String(formData[area.zipKey] || "").trim();
    const city = String(formData[area.cityKey] || "").trim();
    if (!firstName && !lastName && !phone && !email && !street && !zip && !city) {
      window.alert("Uzupełnij dane na karcie przeglądu, żeby wysłać je na kartę główną.");
      return;
    }
    rememberFilledCardSource("contact", 1);
    setSelectedDriveTarget("contact");
    setMainContactBlockOpen(true);
    setFormData((prev) => ({
      ...prev,
      name_first: firstName || prev.name_first,
      name_last: lastName || prev.name_last,
      phone: phone || prev.phone,
      email: email || prev.email,
      streetBuildingNumber: street || prev.streetBuildingNumber,
      zipCode: zip || prev.zipCode,
      city: city || prev.city,
    }));
    setMessage("Dane z przeglądu skopiowane na kartę główną.");
    window.setTimeout(() => setMessage(""), 4000);
  };

  const copyCompensationToMainContact = () => {
    const street = String(formData.compensationStreet || "").trim();
    const zip = String(formData.compensationZipCode || "").trim();
    const city = String(formData.compensationCity || "").trim();
    if (!street && !zip && !city) {
      window.alert("Uzupełnij adres na karcie kompensacji, żeby wysłać go na kartę główną.");
      return;
    }
    rememberFilledCardSource("contact", 1);
    setSelectedDriveTarget("contact");
    setMainContactBlockOpen(true);
    setFormData((prev) => ({
      ...prev,
      streetBuildingNumber: street || prev.streetBuildingNumber,
      zipCode: zip || prev.zipCode,
      city: city || prev.city,
    }));
    setMessage("Adres z kompensacji skopiowany na kartę główną.");
    window.setTimeout(() => setMessage(""), 4000);
  };

  const copyContactAddressToCompany = () => {
    const { street, zip, city, personName } = getContactHeaderAddress();
    if (!street && !zip && !city && !personName) {
      window.alert("Uzupełnij imię, nazwisko lub adres przy karcie kontaktu, żeby skopiować dane.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      companyName: prev.companyName || personName || prev.companyName,
      companyStreet: street || prev.companyStreet,
      companyZipCode: zip || prev.companyZipCode,
      companyCity: city || prev.companyCity,
    }));
  };

  const fetchCompanyFromGus = async () => {
    const nip = String(formData.companyTaxNumber || "").trim();
    if (!nip.replace(/\D/g, "")) {
      window.alert("Wpisz NIP firmy, żeby pobrać dane z GUS.");
      return;
    }
    setGusLoading(true);
    try {
      const result = await getGusCompanyByNip(nip);
      if (!result.ok) {
        window.alert(result.error || "Nie udało się pobrać danych z GUS.");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        companyName: result.name || prev.companyName,
        companyStreet: result.street || prev.companyStreet,
        companyZipCode: result.zip || prev.companyZipCode,
        companyCity: result.city || prev.companyCity,
        companyTaxNumber: result.nip || prev.companyTaxNumber,
      }));
      const bits = [result.name, result.street, result.zip, result.city].filter(Boolean);
      setMessage(bits.length ? `Pobrano z GUS: ${bits.join(", ")}` : "Pobrano dane z GUS.");
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setGusLoading(false);
    }
  };

  // Lista widoczna: filtry serwerowe już zastosowane; tu search + verifiedReports + soft safety
  const visibleContacts = useMemo(() => {
    let result = Array.isArray(contacts) ? [...contacts] : [];

    // Soft client filters (serwer też filtruje te same pola – bezpieczeństwo przy starych odpowiedziach)
    if (filters.electrical === "with") {
      result = result.filter((c) => (c.field_value_339 || "").trim() === "Usługa elektryczna");
    }
    if (filters.powerComp === "with") {
      result = result.filter((c) => {
        const raw = c.field_value_354 || "";
        return raw.includes("Usługa kompensacji mocy") || raw.trim().includes("Usługa kompensacji mocy");
      });
    }
    if (filters.cashless === "with") {
      result = result.filter((c) => (c.field_value_340 || "").trim() === "Usługa płatności bezgotówkowe");
    }
    if (filters.offerStatus) {
      result = result.filter((c) => {
        const val = (c.field_value_234 || "").trim();
        if (filters.offerStatus === "Oferta w trakcie przygotowywania") {
          return val === "Oferta w trakcie przygotowywania" || val === "Oferta w trakcie przygotowania";
        }
        return val === filters.offerStatus;
      });
    }
    if (filters.hasAttachments === "with") {
      result = result.filter((c) =>
        c.has_attachments === true || attachmentsMap[String(c.sid || "")] === true
      );
    }
    if (filters.verifiedReports === "with") {
      result = result.filter((c) => {
        const reports = verifiedReportsMap.get(String(c.sid || ""));
        return Array.isArray(reports) && reports.length > 0;
      });
    }

    if (filters.statusStage && filters.statusStage !== "all") {
      const stageFilter = String(filters.statusStage).trim();
      result = result.filter((c) => (c.field_value_357 || "").trim() === stageFilter);
    }

    const q = searchQuery.trim();
    if (q) {
      result = result.filter((c) => contactMatchesSearch(c, q));
    }

    // Kontakt główny (email w URL) zawsze widoczny niezależnie od filtrów – na początku listy
    if (emailParam) {
      const emailLower = String(emailParam).toLowerCase().trim();
      const primaryByEmail = contacts.find((c) => c.email && String(c.email).toLowerCase().trim() === emailLower);
      if (primaryByEmail && !result.some((c) => c.sid === primaryByEmail.sid)) {
        result = [primaryByEmail, ...result];
      }
    }

    return result;
  }, [contacts, filters.statusStage, filters.electrical, filters.powerComp, filters.cashless, filters.offerStatus, filters.hasAttachments, filters.verifiedReports, searchQuery, attachmentsMap, verifiedReportsMap, emailParam]);

  const STATUS_STAGE_VALUES = useMemo(() => ([
    "Nowy",
    "Brak kontaktu",
    "Niekwalifikowany",
    "Czekanie na dokumenty",
    "Dokumenty otrzymane",
    "Dokumenty zweryfikowane",
    "Oferta w przygotowaniu",
    "Do umówienia spotkanie",
    "Umówiona rozmowa telefoniczna",
    "Spotkanie umówione",
    "Oferta wysłana",
    "Decyzja",
    "Wygrany",
    "Przegrany",
    "Klient podał inny mail",
    "Przekazano lead partnerowi",
    "Partner biznesowy",
  ]), []);

  const matchLeadStage = (raw) => {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (/^all|wszyscy$/i.test(s)) return "all";
    const exact = STATUS_STAGE_VALUES.find((st) => st.toLowerCase() === s.toLowerCase());
    if (exact) return exact;
    const part = STATUS_STAGE_VALUES.find(
      (st) => st.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(st.toLowerCase())
    );
    return part || "";
  };

  const findLeadLocally = ({ sid, email, phone, nip, name, query }) => {
    const list = [...(visibleContacts || []), ...(contacts || [])];
    const sidS = String(sid || "").trim();
    if (sidS) {
      const hit = list.find((c) => String(c.sid) === sidS);
      if (hit) return hit;
    }
    const mail = String(email || "").trim().toLowerCase();
    if (mail) {
      const hit = list.find((c) => String(c.email || "").trim().toLowerCase() === mail);
      if (hit) return hit;
    }
    const last9 = String(phone || "").replace(/\D/g, "").slice(-9);
    if (last9.length === 9) {
      const hit = list.find((c) => String(c.phone || "").replace(/\D/g, "").slice(-9) === last9);
      if (hit) return hit;
    }
    const nipD = String(nip || "").replace(/\D/g, "");
    if (nipD) {
      const hit = list.find((c) => String(c.field_value_120 || "").replace(/\D/g, "") === nipD);
      if (hit) return hit;
    }
    const q = String(name || query || "").trim().toLowerCase();
    if (q) {
      return (
        list.find((c) => {
          const blob = [c.name_first, c.name_last, c.email, c.field_value_18]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return blob.includes(q);
        }) || null
      );
    }
    return null;
  };

  todaySourceRef.current = { contacts, visibleContacts, mailMap };

  const refreshTodayHits = useCallback(async (phpItems = []) => {
    setTodayHitsBusy(true);
    try {
      const src = todaySourceRef.current || {};
      const hits = await fetchLeadsTodayAttention({
        getContactsFn: getContacts,
        localContacts: [...(src.visibleContacts || []), ...(src.contacts || [])],
        mailMap: src.mailMap,
        phpItems,
      });
      setTodayHits(hits);
      setTodayHitsPage(0);
      return hits;
    } catch {
      return [];
    } finally {
      setTodayHitsBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!leadsUnlocked || !filtersInitialized) return undefined;
    void refreshTodayHits();
    return undefined;
  }, [leadsUnlocked, filtersInitialized, mailMapUpdateCounter, refreshTodayHits]);

  useEffect(() => {
    if (!leadsUnlocked || !filtersInitialized) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await sendVoiceCommand({
          text: "ważne na dziś",
          context: { page: "leads" },
          history: [],
        });
        const phpAct = (Array.isArray(res.actions) ? res.actions : []).find((a) => a && a.type === "show_today_attention");
        if (!cancelled && Array.isArray(phpAct?.items) && phpAct.items.length) {
          await refreshTodayHits(phpAct.items);
        }
      } catch {
        /* lista z Leadów już jest */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [leadsUnlocked, filtersInitialized, refreshTodayHits]);

  const openTodayHit = useCallback(
    (hit) => {
      const local = findLeadLocally(hit || {});
      if (local) {
        openContactCard(local);
        return;
      }
      if (hit?.email || hit?.phone) {
        void (async () => {
          try {
            const res = await searchContacts(hit.email || "", String(hit.phone || "").replace(/\D/g, "").slice(-9), "");
            const raw = Array.isArray(res?.contacts) ? res.contacts : [];
            if (raw[0]) openContactCard(raw[0]);
          } catch {
            /* ignore */
          }
        })();
      }
    },
    [findLeadLocally]
  );

  const voiceContext = useMemo(() => {
    const phone = String(formData?.phone || editingContact?.phone || "").replace(/\D/g, "");
    let msisdn = "";
    if (phone.length === 9) msisdn = `48${phone}`;
    else if (phone.length >= 11) msisdn = phone;
    const name = [formData?.name_first, formData?.name_last].filter(Boolean).join(" ");
    return {
      page: "leads",
      selectedMsisdn: msisdn,
      selectedName: name,
      inCrm: !!(editingContact?.sid && String(editingContact.sid) !== "new"),
      searchQuery,
      selectedInspectionPoint,
      selectedDriveTarget,
      selectedComments: String(formData?.comments || "").trim().slice(0, 400),
      selectedStage: String(formData?.statusStage || formData?.leadStage || "").trim(),
      selectedDate: String(formData?.dateContactCustomer || "").trim().slice(0, 24),
      filters: {
        statusStage: filters.statusStage,
        electrical: filters.electrical,
        powerComp: filters.powerComp,
        cashless: filters.cashless,
        offerStatus: filters.offerStatus,
        hasAttachments: filters.hasAttachments,
        verifiedReports: filters.verifiedReports,
      },
      clients: (visibleContacts || []).slice(0, 15).map((c) => ({
        msisdn: String(c.phone || "").replace(/\D/g, "").length === 9
          ? `48${String(c.phone).replace(/\D/g, "").slice(-9)}`
          : String(c.phone || "").replace(/\D/g, ""),
        name: [c.name_first, c.name_last].filter(Boolean).join(" "),
        needsAdd: false,
        inCrm: true,
        callCount: 0,
        sid: c.sid,
        city: c.field_value_18 || "",
        stage: c.field_value_357 || "",
      })),
    };
  }, [
    formData?.phone,
    formData?.name_first,
    formData?.name_last,
    formData?.comments,
    formData?.statusStage,
    formData?.leadStage,
    formData?.dateContactCustomer,
    editingContact,
    searchQuery,
    selectedInspectionPoint,
    selectedDriveTarget,
    filters,
    visibleContacts,
  ]);

  const voiceHandlers = {
    fill_form_field: async (action) => {
      const field = String(action.field || "").trim();
      const value = String(action.value ?? "").trim();
      if (!field || !value) return { ok: false, message: "Nie wiem które pole albo jaka wartość." };
      const sid = expandedContactSid || editingContact?.sid;
      if (!sid) {
        return { ok: false, message: "Otwórz kartę kontaktu, potem powiedz np. „dodaj cenę za przegląd 829 zł”." };
      }
      if (String(expandedContactSid) !== String(sid) && editingContact?.sid) {
        openContactCard(editingContact);
      }
      setFormData((prev) => {
        const next = { ...prev, [field]: value };
        if (field === "reactivePowerCompensationPrice" || field === "averageMonthlyReactivePowerCost") {
          next.compensationInvestmentPaybackMonths = investmentPaybackMonths(
            next.reactivePowerCompensationPrice,
            next.averageMonthlyReactivePowerCost
          );
        }
        return next;
      });
      const source = sourceKindFromFormField(field);
      if (source) rememberFilledCardSource(source.kind, source.pointId);
      const pointId = Number(action.pointId || source?.pointId) || 1;
      if (action.section === "inspection" && pointId >= 2) {
        setRevealedInspectionPoints((prev) => ({ ...prev, 2: true, ...(pointId >= 3 ? { 3: true } : {}) }));
      }
      window.setTimeout(() => {
        const card = document.querySelector(`[data-contact-sid="${String(sid)}"]`);
        openCardFollowSection(
          card,
          action.section === "compensation" ? "compensation" : action.section === "calendar" ? "calendar" : "inspection"
        );
        const input = card?.querySelector(`[name="${field}"]`);
        if (input) {
          input.focus();
          input.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      }, 140);
      const label = action.label || field;
      return { ok: true, message: `Wpisuję ${label}: ${value}.` };
    },
    open_card_section: async (action) => {
      const section = String(action.section || "inspection");
      const pointId = Number(action.pointId) || 1;
      const sid = expandedContactSid || editingContact?.sid;
      if (!sid || String(sid) === "new") {
        return { ok: false, message: "Najpierw otwórz kartę kontaktu, potem powiedz „przejdź do przeglądu”." };
      }
      if (String(expandedContactSid) !== String(sid) && editingContact?.sid) {
        openContactCard(editingContact);
      }
      if (section === "inspection") {
        rememberFilledCardSource("inspection", pointId);
        if (pointId >= 2) {
          setRevealedInspectionPoints((prev) => ({ ...prev, 2: true, ...(pointId >= 3 ? { 3: true } : {}) }));
        }
      }
      if (section === "compensation") {
        rememberFilledCardSource("compensation", 1);
      }
      window.setTimeout(() => {
        const card = document.querySelector(`[data-contact-sid="${String(sid)}"]`);
        const opened = openCardFollowSection(card, section === "compensation" ? "compensation" : section);
        if (section === "inspection" && card) {
          const point = card.querySelector(`[data-point="${pointId}"]`);
          point?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        if (section === "compensation" && card) {
          card.querySelector('[data-point="compensation"]')?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        if (!opened && section !== "calendar") {
          openCardFollowSection(card, "inspection");
        }
      }, 120);
      if (section === "compensation") return { ok: true, message: "Otwieram kompensację." };
      if (section === "calendar") return { ok: true, message: "Otwieram kalendarz." };
      return { ok: true, message: pointId > 1 ? `Otwieram przegląd ${pointId}.` : "Otwieram przegląd elektryczny." };
    },
    add_contact: async (action) => {
      const draft = mapVoiceFieldsToLeadsDraft(action.fields, action.msisdn);
      openNewContactDraft(draft.email, draft.phone, draft.companyTaxNumber, draft);
      return { ok: true, message: "Otwieram nowy kontakt." };
    },
    open_client: async (action) => {
      const phone = phoneForLeadsUrl(action.msisdn);
      if (!phone) return { ok: false, message: "Brak numeru." };
      const local = findLeadLocally({ phone });
      if (local) {
        openContactCard(local);
        return { ok: true, message: `Otwieram kartę: ${[local.name_first, local.name_last].filter(Boolean).join(" ") || phone}.` };
      }
      try {
        const searchResult = await searchContacts("", phone);
        const raw = Array.isArray(searchResult?.contacts) ? searchResult.contacts : [];
        const last9 = phone.slice(-9);
        const match = raw.find((c) => String(c.phone || "").replace(/\D/g, "").slice(-9) === last9);
        if (match) {
          openContactCard(match);
          return { ok: true, message: `Otwieram kartę: ${[match.name_first, match.name_last].filter(Boolean).join(" ") || phone}.` };
        }
      } catch {
        /* fall through */
      }
      openNewContactDraft("", phone, "", {});
      return { ok: true, message: `Nie ma tego numeru w Leadach — otwieram nowy kontakt ${phone}.` };
    },
    show_today_attention: async (action) => {
      const today = String(action.date || todayYmd());
      const hits = await refreshTodayHits(action.items || []);
      return { ok: true, message: formatTodayAttentionMessage(hits, today), hits };
    },
    apply_leads_filters: async (action) => {
      const incoming = action.filters && typeof action.filters === "object" ? action.filters : action;
      const notes = [];
      let nextSnapshot = null;
      setFilters((prev) => {
        const next = { ...prev };
        if (incoming.statusStage) {
          const st = matchLeadStage(incoming.statusStage);
          if (st) {
            next.statusStage = st;
            notes.push(st === "all" ? "wszystkie etapy" : `etap ${st}`);
          }
        }
        ["electrical", "powerComp", "cashless", "hasAttachments", "verifiedReports"].forEach((k) => {
          if (incoming[k] !== "all" && incoming[k] !== "with") return;
          next[k] = incoming[k];
          if (incoming[k] === "with") {
            const labels = {
              electrical: "przegląd elektryczny",
              powerComp: "kompensacja",
              cashless: "płatność bezgotówkowa",
              hasAttachments: "załączniki w mailu",
              verifiedReports: "raporty zweryfikowane",
            };
            notes.push(labels[k]);
          } else {
            notes.push(`${k}: wszyscy`);
          }
        });
        if (Object.prototype.hasOwnProperty.call(incoming, "offerStatus")) {
          next.offerStatus = incoming.offerStatus || "";
          if (incoming.offerStatus) notes.push(`oferta: ${incoming.offerStatus}`);
        }
        if (incoming.dateFilter !== undefined) {
          next.dateFilter = incoming.dateFilter || getTodayDateString();
          notes.push(incoming.dateFilter ? `data do ${incoming.dateFilter}` : "data: dziś");
        }
        if (incoming.sortBy) next.sortBy = incoming.sortBy;
        nextSnapshot = next;
        return next;
      });
      if (nextSnapshot) {
        setFilterDraft(nextSnapshot);
      }
      setFiltersPanelOpen(true);
      if (incoming.search != null) {
        const q = String(incoming.search).trim();
        setSearchQuery(q);
        setDebouncedSearchQuery(q);
        if (q) notes.push(`szukaj „${q}”`);
        else notes.push("wyczyszczone wyszukiwanie");
      }
      return { ok: true, message: notes.length ? `Ustawiam filtry: ${notes.join(", ")}.` : "Filtry bez zmian." };
    },
    clear_leads_filters: async () => {
      const next = { ...defaultFilters, dateFilter: getTodayDateString() };
      setSearchQuery("");
      setDebouncedSearchQuery("");
      setFilterDraft(next);
      setFilters({ ...next });
      setFiltersPanelOpen(true);
      return { ok: true, message: "Filtry i wyszukiwanie wyczyszczone." };
    },
    search_leads: async (action) => {
      const query = String(action.query || "").trim();
      const email = String(action.email || "").trim();
      const phone = String(action.phone || "").replace(/\D/g, "");
      const nip = String(action.nip || "").replace(/\D/g, "");
      const openIfOne = action.openIfOne !== false;
      let hits = [];
      if (email || phone || nip) {
        try {
          const res = await searchContacts(email, phone.length >= 9 ? phone.slice(-9) : phone, nip);
          hits = Array.isArray(res?.contacts) ? res.contacts : [];
        } catch {
          hits = [];
        }
      }
      if (query) {
        setSearchQuery(query);
        setDebouncedSearchQuery(query);
        setFiltersPanelOpen(true);
        try {
          const data = await getContacts("", clampPageSize(filters.limit), 0, false, {
            ...buildApiFilters(),
            search: query,
          });
          const incoming = Array.isArray(data?.contacts) ? data.contacts : [];
          if (incoming.length) {
            setContacts(incoming);
            hits = incoming;
          }
        } catch {
          /* keep previous hits */
        }
        if (!hits.length) {
          const q = query.toLowerCase();
          hits = (contacts || []).filter((c) =>
            [c.name_first, c.name_last, c.email, c.phone, c.field_value_18, c.field_value_357]
              .filter(Boolean)
              .some((v) => String(v).toLowerCase().includes(q))
          );
        }
      }
      if (!hits.length && !query && !email && !phone && !nip) {
        return { ok: false, message: "Podaj nazwisko, miasto, e-mail, telefon albo NIP." };
      }
      if (!hits.length) {
        return { ok: true, message: `Nic nie znalazłem dla: ${query || email || phone || nip}.` };
      }
      if (hits.length === 1 && openIfOne) {
        openContactCard(hits[0]);
        return {
          ok: true,
          message: `Jeden wynik — otwieram: ${summarizeLeadHits(hits, 1)}.`,
        };
      }
      return {
        ok: true,
        message: `Znalazłem ${hits.length}: ${summarizeLeadHits(hits)}${hits.length > 8 ? "…" : ""}.`,
      };
    },
    open_lead: async (action) => {
      const local = findLeadLocally(action || {});
      if (local) {
        openContactCard(local);
        return { ok: true, message: `Otwieram ${[local.name_first, local.name_last].filter(Boolean).join(" ") || local.email || local.phone}.` };
      }
      const email = String(action.email || "").trim();
      const phone = String(action.phone || "").replace(/\D/g, "");
      const nip = String(action.nip || "").replace(/\D/g, "");
      const query = String(action.name || action.query || "").trim();
      if (email || phone || nip) {
        try {
          const res = await searchContacts(email, phone.length >= 9 ? phone.slice(-9) : "", nip);
          const raw = Array.isArray(res?.contacts) ? res.contacts : [];
          if (raw[0]) {
            openContactCard(raw[0]);
            return { ok: true, message: `Otwieram ${[raw[0].name_first, raw[0].name_last].filter(Boolean).join(" ") || raw[0].email}.` };
          }
        } catch {
          /* ignore */
        }
      }
      if (query) {
        setSearchQuery(query);
        setDebouncedSearchQuery(query);
        return { ok: true, message: `Nie mam pewnej karty — szukam „${query}” na liście.` };
      }
      return { ok: false, message: "Nie wiem którą kartę otworzyć. Podaj nazwisko, mail albo telefon." };
    },
  };

  const statusStageStats = useMemo(() => {
    // Preferuj pełne statystyki z API (wszystkie dopasowania filtrów), nie tylko załadowaną stronę.
    if (stageStatsRemote && typeof stageStatsRemote.total === "number") {
      const counts = new Map();
      Object.entries(stageStatsRemote.by_stage || {}).forEach(([stage, cnt]) => {
        if (stage === "(bez etapu)") return;
        counts.set(stage, Number(cnt) || 0);
      });
      const total = stageStatsRemote.total;
      const rows = STATUS_STAGE_VALUES.map((stage) => {
        const count = counts.get(stage) || 0;
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        return { stage, count, percent };
      });
      const known = new Set(STATUS_STAGE_VALUES);
      let otherCount = Number(stageStatsRemote.by_stage?.["(bez etapu)"]) || 0;
      Object.entries(stageStatsRemote.by_stage || {}).forEach(([stage, cnt]) => {
        if (stage === "(bez etapu)") return;
        if (!known.has(stage)) otherCount += Number(cnt) || 0;
      });
      if (otherCount > 0) {
        rows.push({
          stage: "Inne / bez etapu",
          count: otherCount,
          percent: total > 0 ? Math.round((otherCount / total) * 100) : 0,
        });
      }
      return { total, rows, source: "all" };
    }

    const base = Array.isArray(visibleContacts) ? [...visibleContacts] : [];
    if (newContactDraft) {
      base.push({ field_value_357: (formData.statusStage || "Nowy").trim() });
    }

    const total = base.length;
    const counts = new Map();
    for (const c of base) {
      const stage = String(c?.field_value_357 ?? "").trim();
      if (!stage) continue;
      counts.set(stage, (counts.get(stage) || 0) + 1);
    }

    const rows = STATUS_STAGE_VALUES.map((stage) => {
      const count = counts.get(stage) || 0;
      const percent = total > 0 ? Math.round((count / total) * 100) : 0;
      return { stage, count, percent };
    });

    const otherCount = Array.from(counts.keys()).reduce((sum, stage) => {
      if (STATUS_STAGE_VALUES.includes(stage)) return sum;
      return sum + (counts.get(stage) || 0);
    }, 0);
    if (otherCount > 0) {
      const percent = total > 0 ? Math.round((otherCount / total) * 100) : 0;
      rows.push({ stage: "Inne", count: otherCount, percent });
    }

    return { total, rows, source: "loaded" };
  }, [STATUS_STAGE_VALUES, visibleContacts, newContactDraft, formData.statusStage, stageStatsRemote]);

  const getDaysSinceContact = (dateStr) => {
    if (!dateStr) return null;
    const contactDate = new Date(dateStr);
    if (Number.isNaN(contactDate.getTime())) return null;
    const now = new Date();
    const diffMs = now.getTime() - contactDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : null;
  };

  const renderNipSiblingsPanel = (mainContact) => {
    if (!mainContact || mainContact.sid === "new") return null;
    const nipDigits =
      normalizeNipDigits(mainContact.field_value_120) ||
      normalizeNipDigits(formData.companyTaxNumber) ||
      nipParam;
    if (!nipDigits) return null;
    const show =
      nipSiblingsLoading ||
      nipSiblingContacts.length > 0 ||
      String(expandedContactSid) === String(mainContact.sid);
    if (!show) return null;
    return (
      <div
        className="leads-nip-siblings"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="leads-nip-siblings__title">
          {nipSiblingsLoading
            ? `Szukam innych kontaktów z NIP ${nipDigits}…`
            : nipSiblingContacts.length > 0
              ? `Inne kontakty z NIP ${nipDigits} (${nipSiblingContacts.length})`
              : `Brak innych kontaktów z NIP ${nipDigits}`}
        </p>
        {!nipSiblingsLoading && nipSiblingContacts.length > 0 ? (
          <ul className="leads-nip-siblings__list">
            {nipSiblingContacts.map((c) => (
              <li key={c.sid}>
                <button
                  type="button"
                  className="leads-nip-siblings__link"
                  onClick={() => openContactCard(c)}
                >
                  {[c.name_first, c.name_last].filter(Boolean).join(" ") ||
                    "(bez imienia)"}{" "}
                  – {c.email || "–"} – {c.phone || "–"}
                  {c.sid ? ` – SID ${c.sid}` : ""}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  };

  const renderContactCard = (contact, idx, isExpanded, isFullWidth = false) => {
    const isActive = editingContact?.sid === contact.sid;
    const isCurrentEmail =
      emailParam &&
      contact.email &&
      String(contact.email).toLowerCase().trim() ===
        String(emailParam).toLowerCase().trim();
    // Link z kontaktów/maila (sid|mail|phone w URL) → przycisk InstalCRM od razu przy etapie.
    const isUrlSubscriber =
      primaryContactSid != null &&
      String(primaryContactSid) === String(contact.sid || "");
    const instalCrmContact = isExpanded
      ? contactForInstalCrm(contact, formData)
      : contact;

    const cardClasses = [
      "contact-card",
      isCurrentEmail ? "highlight-mail" : "",
      isActive ? "highlight-selected" : "",
      isExpanded ? "expanded" : "",
      isFullWidth ? "full-width" : "",
      isUrlSubscriber ? "contact-card--url-subscriber" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const sid = String(contact.sid || "");
    
    // Sprawdź załączniki z localStorage (uproszczone - z contacts_index.json)
    const hasAttachments = getHasAttachmentsFromLocalStorage(sid);
    
    return (
      <div
        key={String(contact.sid || idx)}
        className={cardClasses}
        data-contact-sid={String(contact.sid || "")}
      >
        {isExpanded ? (
          <div
            className="contact-follow-tools"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="contact-follow-tools__btn"
              onClick={(e) => openContactFollowPanel(e, "calendar")}
            >
              Pokaż kalendarz
            </button>
            <button
              type="button"
              className="contact-follow-tools__btn"
              onClick={(e) => {
                rememberFilledCardSource("inspection", 1);
                setRevealedInspectionPoints({ 2: false, 3: false });
                openContactFollowPanel(e, "inspection");
              }}
            >
              Przegląd elektryczny
            </button>
            <button
              type="button"
              className="contact-follow-tools__btn"
              onClick={(e) => {
                rememberFilledCardSource("compensation", 1);
                openContactFollowPanel(e, "compensation");
              }}
            >
              Kompensacja
            </button>
          </div>
        ) : null}
        <div 
          className="contact-card-header"
          onClick={() => handleContactClick(contact)}
        >
          {(() => {
            const days = getDaysSinceContact(contact.field_value_171);
            const hasDays = days !== null;
            const hasStage = !!(contact.field_value_357 && String(contact.field_value_357).trim());
            const stats = activityCounts.get(String(contact.sid || ""));
            const hasStats = !!stats;
            if (!hasDays && !hasStage && !hasStats && !isUrlSubscriber) return null;
            return (
              <div className="contact-card-top-row">
                {isUrlSubscriber ? (
                  <div
                    className="contact-card-instalcrm-top"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InstalCrmSend contact={instalCrmContact} />
                  </div>
                ) : null}
                {hasStage ? (
                  <div className="contact-stage-inline">
                    Etap: {contact.field_value_357}
                  </div>
                ) : null}
                {hasDays || hasStats ? (
                <div className="contact-card-metrics">
                {hasDays ? (
                  <div className="contact-days-badge contact-days-badge--inline">
                    {days} dni
                    </div>
                  ) : null}
                  {hasStats && stats.calls != null ? (
                    <div
                      className="contact-metric-badge"
                      title="Rozmowy z transkrypcją ≥ 0,5 min (centralka)"
                    >
                      <span className="contact-metric-label contact-metric-label--full">
                        {formatRozmowyLabel(stats.calls)}
                      </span>
                      <span className="contact-metric-label contact-metric-label--short">
                        {stats.calls} rozm.
                      </span>
                    </div>
                  ) : null}
                  {hasStats ? (
                    <div
                      className="contact-metric-badge contact-metric-badge--mail"
                      title="Maile wysłane do klienta"
                    >
                      {stats.sent} wysł.
                    </div>
                  ) : null}
                  {hasStats ? (
                    <div
                      className="contact-metric-badge contact-metric-badge--mail"
                      title="Maile odebrane od klienta"
                    >
                      {stats.received} odb.
                    </div>
                  ) : null}
                  {stats?.color?.color ? (
                    <div
                      className={`contact-metric-badge contact-metric-badge--client-color contact-metric-badge--${clientColorModifier(stats.color.color)}`}
                      title={clientColorTitle(stats.color)}
                    >
                      {stats.color.color}
                    </div>
                  ) : null}
                  </div>
                ) : null}
              </div>
            );
          })()}
          {isExpanded ? (() => {
            const colorInfo = activityCounts.get(String(contact.sid || ""))?.color;
            if (!colorInfo?.color) return null;
            return (
              <details
                className={`contact-client-color contact-client-color--${clientColorModifier(colorInfo.color)}`}
                onClick={(e) => e.stopPropagation()}
              >
                <summary className="contact-client-color__title">
                  Kolor: {colorInfo.color}
                  {colorInfo.label ? ` (${colorInfo.label})` : ""}
                  {colorInfo.how_to_speak ? " — jak mówić" : ""}
                </summary>
                {colorInfo.why ? (
                  <div className="contact-client-color__why">{colorInfo.why}</div>
                ) : null}
                {colorInfo.how_to_speak ? (
                  <div className="contact-client-color__how">
                    Jak mówić: {colorInfo.how_to_speak}
                  </div>
                ) : null}
              </details>
            );
          })() : null}
          {/* Usługi klienta – tylko gdy któraś wybrana */}
          {(() => {
            const electrical = (contact.field_value_339 || "").trim();
            const powerComp = (contact.field_value_354 || "").trim();
            const cashless = (contact.field_value_340 || "").trim();
            const hasElectrical = electrical === "Usługa elektryczna";
            const hasPowerComp = powerComp.includes("Usługa kompensacji mocy");
            const hasCashless = cashless === "Usługa płatności bezgotówkowe";
            if (!hasElectrical && !hasPowerComp && !hasCashless) return null;
            const parts = [];
            if (hasElectrical) parts.push(electrical);
            if (hasPowerComp) parts.push(powerComp.trim());
            if (hasCashless) parts.push(cashless);
            return (
              <div className="contact-service-inline" style={{ marginTop: "4px", fontSize: "13px", color: "#495057" }}>
                Usługa: {parts.join(" · ")}
              </div>
            );
          })()}
          {(() => {
            const price = String(contact.field_value_345 || contact.priceForElectricalInspection || "").trim();
            if (!price) return null;
            return (
              <div className="contact-price-inline" style={{ marginTop: "4px", fontSize: "13px", color: "#495057" }}>
                Cena za przegląd: {price}
              </div>
            );
          })()}
          {isExpanded ? (() => {
            const typSieci = String(contact.field_value_353 || contact.earthingSystemType || "").trim();
            if (!typSieci) return null;
            return (
              <div className="contact-earthing-inline" style={{ marginTop: "4px", fontSize: "13px", color: "#495057" }}>
                Typ sieci: {typSieci}
              </div>
            );
          })() : null}
          <div className="contact-name">
            {contact.name_first || contact.name_last
              ? `${contact.name_first || ""} ${contact.name_last || ""}`.trim()
              : "Brak imienia"}
          </div>
          {contact.phone && (
            <div className="contact-phone">
              <a
                href={`tel:${contact.phone}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isExpanded) {
                    openContactCard(contact);
                  }
                }}
              >
                📞 {contact.phone}
              </a>
            </div>
          )}
          <div className="contact-email">
            {contact.email ? (
              <a
                href={`mailto:${contact.email}`}
                onClick={(e) => e.stopPropagation()}
              >
                {contact.email}
              </a>
            ) : (
              "Brak email"
            )}
          </div>
          {(contact.field_value_18 || contact.field_value_52) && (
            <div className="contact-city">
              {[contact.field_value_18, contact.field_value_52].filter(Boolean).join(", ")}
            </div>
          )}
          {contact.field_value_18 && (
            <ContactCompanyDistance
              city={contact.field_value_18}
              zip={contact.field_value_53}
              street={contact.field_value_52}
              enabled={!!isExpanded}
            />
          )}
          {(() => {
            if (!isExpanded) return null;
            const extraCities = collectExtraContactCities(
              contact,
              formData,
              String(expandedContactSid) === String(contact.sid)
            );
            if (!extraCities.length) return null;
            return (
              <details className="contact-extra-cities" onClick={(e) => e.stopPropagation()}>
                <summary>Inne adresy ({extraCities.length})</summary>
                {extraCities.map((row) => (
                  <div key={row.key} className="contact-extra-city">
                    <div className="contact-city">
                      {row.label}: {[row.city, row.street].filter(Boolean).join(", ")}
                    </div>
                    <ContactCompanyDistance
                      city={row.city}
                      zip={row.zip}
                      street={row.street}
                      enabled
                    />
                  </div>
                ))}
              </details>
            );
          })()}
          {hasAttachments && (
            <div className="contact-attachments" style={{ 
              marginTop: '4px', 
              fontSize: '12px', 
              color: '#51cf66',
              fontWeight: 500 
            }}>
              📎 Załączniki w mailu
            </div>
          )}
          {isExpanded ? (
            <ContactCardLastCalls
              items={activityCounts.get(String(contact.sid || ""))?.lastCallSummaries}
            />
          ) : null}
          <div className="contact-card-status-and-comments" onClick={(e) => e.stopPropagation()}>
            <div className="contact-card-status-label">Status i notatki</div>
            {isExpanded ? (
              <>
                <label htmlFor={`stage-${contact.sid}`} className="contact-card-status-label">
                  Etap
                </label>
                <select
                  id={`stage-${contact.sid}`}
                  name="statusStage"
                  className="contact-card-status-select-input"
                  value={
                    cardStageDraft.has(String(contact.sid))
                      ? cardStageDraft.get(String(contact.sid))
                      : String(expandedContactSid) === String(contact.sid)
                        ? (formData.statusStage || contact.field_value_357 || "")
                        : (contact.field_value_357 || "")
                  }
                  onChange={(e) => {
                    const newValue = e.target.value;
                    setCardStageDraft((prev) => {
                      const next = new Map(prev);
                      if (newValue === (contact.field_value_357 || "")) next.delete(String(contact.sid));
                      else next.set(String(contact.sid), newValue);
                      return next;
                    });
                    if (String(expandedContactSid) === String(contact.sid) || contact.sid === "new") {
                      setFormData((prev) => ({ ...prev, statusStage: newValue }));
                    }
                  }}
                >
                  <option value="">- Wybierz etap -</option>
                  <option value="Nowy">Nowy</option>
                  <option value="Brak kontaktu">Brak kontaktu</option>
                  <option value="Niekwalifikowany">Niekwalifikowany</option>
                  <option value="Czekanie na dokumenty">Czekanie na dokumenty</option>
                  <option value="Dokumenty otrzymane">Dokumenty otrzymane</option>
                  <option value="Dokumenty zweryfikowane">Dokumenty zweryfikowane</option>
                  <option value="Oferta w przygotowaniu">Oferta w przygotowaniu</option>
                  <option value="Do umówienia spotkanie">Do umówienia spotkanie</option>
                  <option value="Umówiona rozmowa telefoniczna">Umówiona rozmowa telefoniczna</option>
                  <option value="Spotkanie umówione">Spotkanie umówione</option>
                  <option value="Oferta wysłana">Oferta wysłana</option>
                  <option value="Decyzja">Decyzja</option>
                  <option value="Wygrany">Wygrany</option>
                  <option value="Przegrany">Przegrany</option>
                  <option value="Klient podał inny mail">Klient podał inny mail</option>
                  <option value="Przekazano lead partnerowi">Przekazano lead partnerowi</option>
                  <option value="Partner biznesowy">Partner biznesowy</option>
                </select>
              </>
            ) : null}
            <label htmlFor={`status-${contact.sid}`} className="contact-card-status-label">
              Status klienta
            </label>
            <div className="contact-card-status-row">
              <select
                id={`status-${contact.sid}`}
                name="customerStatus"
                className="contact-card-status-select-input"
                value={cardStatusDraft.has(String(contact.sid)) ? cardStatusDraft.get(String(contact.sid)) : (contact.sid === "new" ? (formData.customerStatus || "") : (contact.field_value_115 || ""))}
                onChange={(e) => {
                  const newValue = e.target.value;
                  setCardStatusDraft((prev) => {
                    const next = new Map(prev);
                    if (newValue === (contact.field_value_115 || "")) {
                      next.delete(String(contact.sid));
                    } else {
                      next.set(String(contact.sid), newValue);
                    }
                    return next;
                  });
                  if (contact.sid === "new") {
                    setFormData((prev) => ({ ...prev, customerStatus: newValue }));
                  }
                  if (newValue === "4% Umówiona rozmowa telefoniczna") {
                    const contactSid = String(contact.sid || "");
                    setShowCallendaryMap((prev) => {
                      const next = new Map(prev);
                      next.set(contactSid, true);
                      return next;
                    });
                    setExpandedContactSid(contact.sid);
                    setEditingContact(contact);
                    const alreadyEditing = String(expandedContactSid) === String(contact.sid);
                    if (contact.sid !== "new" && !alreadyEditing) {
                    populateForm(contact);
                    }
                  }
                }}
              >
                <option value="">- Wybierz status -</option>
                <option value="Ukryj kontakt do jutra">Ukryj kontakt do jutra</option>
                <option value="0% Teren lub usługa nieobsługiwana">0% Teren lub usługa nieobsługiwana</option>
                <option value="0% Niekwalifikowany">0% Niekwalifikowany</option>
                <option value="0% Pomyłka">0% Pomyłka</option>
                <option value="0% 1 Brak kontaktu">0% 1 Brak kontaktu</option>
                <option value="0% 2 Brak kontaktu">0% 2 Brak kontaktu</option>
                <option value="0% 3 Brak kontaktu">0% 3 Brak kontaktu</option>
                <option value="0% 4 Brak kontaktu">0% 4 Brak kontaktu</option>
                <option value="0% 5 Wysłałem SMS">0% 5 Wysłałem SMS</option>
                <option value="0% 6 Brak kontaktu">0% 6 Brak kontaktu</option>
                <option value="0% 1 Podpisał z konkurencja">0% 1 Podpisał z konkurencja</option>
                <option value="0% 1 Niezainteresowany">0% 1 Niezainteresowany</option>
               
                <option value="1% Odebrał i miał oddzwonić">1% Odebrał i miał oddzwonić</option>
                <option value="2% Ma wysłać mi nowego maila">2% Ma wysłać mi nowego maila</option>
                <option value="3% Ma przekazać info innej osobie">3% Ma przekazać info innej osobie</option>
                <option value="4% Umówiona rozmowa telefoniczna">4% Umówiona rozmowa telefoniczna</option>
                <option value="10% Omówić potrzeby">10% Omówić potrzeby</option>
                <option value="14% Przygotować ofertę">14% Przygotować ofertę</option>
                <option value="18% Przedstawić ofertę">18% Przedstawić ofertę</option>
                <option value="40% Wysłano maila z ofertą">40% Wysłano maila z ofertą</option>
                <option value="42% Umówione spotkanie">42% Umówione spotkanie</option>
                <option value="70% Czas na decyzję">70% Czas na decyzję</option>
                <option value="80% Chce usługę - termin nie ustalony">80% Chce usługę - termin nie ustalony</option>
                <option value="100% 1-Przegląd elektryczny + raport wysłany">100% 1-Przegląd elektryczny + raport wysłany</option>
                <option value="100% Kompensator zainstalowany">100% Kompensator zainstalowany</option>
                <option value="100% Dokumenty Podpisane przez klienta">100% Dokumenty Podpisane przez klienta</option>
                {(() => {
                  const currentStatus = cardStatusDraft.get(String(contact.sid)) ?? contact.field_value_115 ?? "";
                  const standardStatuses = [
                    "Ukryj kontakt do jutra", "0% Teren lub usługa nieobsługiwana", "0% Niekwalifikowany", "0% Pomyłka", "0% 1 Brak kontaktu", "0% 2 Brak kontaktu",
                    "0% 3 Brak kontaktu", "0% 4 Brak kontaktu", "0% 5 Wysłałem SMS","0% 6 Brak kontaktu",
                    "0% 1 Podpisał z konkurencja", "0% 1 Niezainteresowany",
                    "1% Odebrał i miał oddzwonić", "2% Ma wysłać mi nowego maila", "3% Ma przekazać info innej osobie", "4% Umówiona rozmowa telefoniczna", "10% Omówić potrzeby", "14% Przygotować ofertę",
                    "18% Przedstawić ofertę", "40% Wysłano maila z ofertą", "42% Umówione spotkanie", "70% Czas na decyzję",
                    "80% Chce usługę - termin nie ustalony", "100% 1-Przegląd elektryczny + raport wysłany",
                    "100% Kompensator zainstalowany", "100% Dokumenty Podpisane przez klienta",
                  ];
                  if (currentStatus && !standardStatuses.includes(currentStatus)) {
                    return <option value={currentStatus}>{currentStatus}</option>;
                  }
                  return null;
                })()}
              </select>

              {/* Komentarz – lokalny state (bez lagów przy dyktowaniu na telefonie) */}
              <ContactCardCommentsField
                contactSid={contact.sid}
                baselineValue={
                  cardCommentsDraft.has(String(contact.sid))
                    ? cardCommentsDraft.get(String(contact.sid))
                    : contact.sid === "new"
                      ? formData.comments || ""
                      : contact.field_value_116 || ""
                }
                draftValuesRef={cardCommentsDraftRef}
                onDraftCommit={commitCardCommentDraft}
              />

              {/* Data kontaktu – do wyboru na karcie */}
              <div className="contact-card-date-contact">
                <label htmlFor={`date-contact-${contact.sid}`}>Data kontaktu</label>
                <div className="contact-card-date-row">
                  <input
                    id={`date-contact-${contact.sid}`}
                    name="dateContactCustomer"
                    type="datetime-local"
                    className="contact-card-date-input"
                    value={cardDateDraft.has(String(contact.sid)) ? cardDateDraft.get(String(contact.sid)) : (contact.sid === "new" ? (formData.dateContactCustomer || "") : (() => {
                      const d = parseContactDate(contact.field_value_171);
                      return d ? toDatetimeLocal(d) : "";
                    })())}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCardDateDraft((prev) => {
                        const next = new Map(prev);
                        const d = parseContactDate(contact.field_value_171);
                        const currentForInput = d ? toDatetimeLocal(d) : "";
                        if (val === currentForInput) next.delete(String(contact.sid));
                        else next.set(String(contact.sid), val);
                        return next;
                      });
                      if (contact.sid === "new") {
                        setFormData((prev) => ({ ...prev, dateContactCustomer: val }));
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button
                    type="button"
                    className="contact-card-date-picker-btn"
                    title="Wybierz datę i godzinę"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const input = e.currentTarget.previousElementSibling;
                      if (input && typeof input.showPicker === "function") input.showPicker();
                    }}
                  >
                    📅
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`btn btn--secondary contact-card-status-save-btn${saveBtnLocalStoreMsg && contact.sid === "new" ? " contact-card-save-local-store" : ""}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (String(expandedContactSid) === String(contact.sid)) {
                    const saved = await handleSaveFromCard(contact.sid);
                    if (saved) {
                      setStatusSavedContactSid(contact.sid);
                      setTimeout(() => setStatusSavedContactSid(null), 3000);
                    }
                    return;
                  }
                  const valueToSave = cardStatusDraft.get(String(contact.sid)) ?? contact.field_value_115 ?? "";
                  if (!contact.email) {
                    if (contact.sid === "new") {
                      persistLocalNewContactDraft(formData, { onSaveButton: true });
                    }
                    return;
                  }
                  try {
                    const commentText = (
                      getLiveCardComment(
                        contact.sid,
                        contact.sid === "new" ? formData.comments || "" : contact.field_value_116 || ""
                      ) || ""
                    ).trim();
                    const savedComment = (contact.field_value_116 || "").trim();
                    const commentChanged = commentText !== savedComment;
                    const now = new Date();
                    const dateStr = now.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
                    const commentsToSave = commentChanged && commentText
                      ? `${commentText} [zapis: ${dateStr}]`
                      : commentText;
                    const payload = {
                      email: contact.email,
                      customerStatus: valueToSave,
                      comments: commentsToSave,
                      onlyStatus: true,
                    };
                    if (valueToSave === "0% 6 Brak kontaktu") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Brak kontaktu") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Brak kontaktu?`
                        );
                        if (ok) payload.statusStage = "Brak kontaktu";
                      }
                    }
                    if (valueToSave === "0% Teren lub usługa nieobsługiwana") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Niekwalifikowany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
                        );
                        if (ok) payload.statusStage = "Niekwalifikowany";
                      }
                    }
                    if (valueToSave === "0% Pomyłka") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Niekwalifikowany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
                        );
                        if (ok) payload.statusStage = "Niekwalifikowany";
                      }
                    }
                    if (valueToSave === "0% Niekwalifikowany") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Niekwalifikowany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Niekwalifikowany?`
                        );
                        if (ok) payload.statusStage = "Niekwalifikowany";
                      }
                    }
                    if (valueToSave === "0% 1 Podpisał z konkurencja") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Przegrany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Przegrany?`
                        );
                        if (ok) payload.statusStage = "Przegrany";
                      }
                    }
                    if (valueToSave === "0% 1 Niezainteresowany") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Przegrany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Przegrany?`
                        );
                        if (ok) payload.statusStage = "Przegrany";
                      }
                    }
                    if (valueToSave === "42% Umówione spotkanie") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Spotkanie umówione") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Spotkanie umówione?`
                        );
                        if (ok) payload.statusStage = "Spotkanie umówione";
                      }
                    }
                    if (valueToSave === "70% Czas na decyzję") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Decyzja") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Decyzja?`
                        );
                        if (ok) payload.statusStage = "Decyzja";
                      }
                    }
                    if (valueToSave === "100% Kompensator zainstalowany") {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Wygrany") {
                        const ok = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Wygrany?`
                        );
                        if (ok) payload.statusStage = "Wygrany";
                      }
                    }
                    if (payload.statusStage == null) {
                      const stageDraft = cardStageDraft.has(String(contact.sid))
                        ? cardStageDraft.get(String(contact.sid))
                        : String(expandedContactSid) === String(contact.sid)
                          ? formData.statusStage
                          : "";
                      if (String(stageDraft || "").trim()) {
                        payload.statusStage = String(stageDraft).trim();
                      }
                    }
                    const stageAfterPrompts = String(
                      payload.statusStage ?? contact.field_value_357 ?? "",
                    ).trim();
                    if (!confirmSaveIfStageEmpty(stageAfterPrompts)) {
                      return;
                    }
                    // Data kontaktu z karty (wybór użytkownika) lub z logiki statusu
                    const dateFromCard = cardDateDraft.get(String(contact.sid)) ?? (() => {
                      const d = parseContactDate(contact.field_value_171);
                      return d ? toDatetimeLocal(d) : "";
                    })();
                    let newDateContact = null;
                    if (STATUSES_TO_SHIFT_DATE.has(valueToSave)) {
                      newDateContact = toDatetimeLocal(new Date(Date.now() + 20 * 60 * 60 * 1000));
                      payload.dateContactCustomer = newDateContact;
                    } else if (dateFromCard) {
                      payload.dateContactCustomer = dateFromCard;
                      newDateContact = dateFromCard;
                    }
                    const result = await updateContact(payload);
                    if (result?.error) {
                      setMessage("");
                      setError(result.error);
                      return;
                    }
                    setContacts((prev) =>
                      prev.map((c) => {
                        if (c.sid !== contact.sid) return c;
                        const updated = { ...c, field_value_115: valueToSave, field_value_116: commentsToSave };
                        if (newDateContact != null) updated.field_value_171 = newDateContact;
                        if (payload.statusStage != null) updated.field_value_357 = payload.statusStage;
                        return updated;
                      })
                    );
                    setCardStatusDraft((prev) => {
                      const next = new Map(prev);
                      next.delete(String(contact.sid));
                      return next;
                    });
                    setCardStageDraft((prev) => {
                      const next = new Map(prev);
                      next.delete(String(contact.sid));
                      return next;
                    });
                    setCardCommentsDraft((prev) => {
                      const next = new Map(prev);
                      next.delete(String(contact.sid));
                      return next;
                    });
                    cardCommentsDraftRef.current.delete(String(contact.sid));
                    setCardDateDraft((prev) => {
                      const next = new Map(prev);
                      next.delete(String(contact.sid));
                      return next;
                    });
                    if (expandedContactSid === contact.sid) {
                      setFormData((prev) => ({
                        ...prev,
                        customerStatus: valueToSave,
                        comments: commentsToSave,
                        ...(newDateContact != null && { dateContactCustomer: newDateContact }),
                        ...(payload.statusStage != null && { statusStage: payload.statusStage }),
                      }));
                    }
                    setError("");
                    const savedMsg = newDateContact ? "Zapis poprawny. Data kontaktu ustawiona na jutro." : "Zapis poprawny.";
                    setMessage(savedMsg);
                    setStatusSavedContactSid(contact.sid);
                    setTimeout(() => setStatusSavedContactSid(null), 3000);

                    // Synchronizuj z Google Contacts w tle (ten sam flow co przy „Zapisz zmiany”)
                    const emailForSync = (contact.email ?? "").trim();
                    const phoneForSync = (contact.phone ?? "").trim();
                    if (emailForSync || phoneForSync) {
                      const googlePayload = {
                        name_first: contact.name_first ?? "",
                        name_last: contact.name_last ?? "",
                        email: emailForSync,
                        phone: phoneForSync,
                        city: contact.field_value_18 ?? "",
                        streetBuildingNumber: contact.field_value_52 ?? "",
                        zipCode: contact.field_value_53 ?? "",
                        companyName: String(
                          (expandedContactSid === contact.sid ? formData.companyName : "") ||
                            contact.field_value_147 ||
                            ""
                        ).trim(),
                        companyTaxNumber: String(
                          (expandedContactSid === contact.sid ? formData.companyTaxNumber : "") ||
                            contact.field_value_120 ||
                            ""
                        ).trim(),
                        nip: String(
                          (expandedContactSid === contact.sid ? formData.companyTaxNumber : "") ||
                            contact.field_value_120 ||
                            ""
                        ).trim(),
                        sid: contact.sid,
                        comments: commentsToSave,
                      };
                      syncGoogleContact(googlePayload).then((res) => {
                        if (res?.ok) {
                          setMessage((m) => (m ? `${m} Zsynchronizowano z Google.` : "Zapis poprawny. Zsynchronizowano z Google."));
                        } else if (res?.error) {
                          setMessage((m) => (m ? `${m} Sync Google: ${res.error}` : `Zapis poprawny. Sync Google: ${res.error}`));
                        }
                        setTimeout(() => setMessage(""), 5000);
                      }).catch((e) => {
                        setMessage((m) => (m ? `${m} Sync Google: ${e?.message || "Błąd sieci."}` : "Zapis poprawny. Sync Google: Błąd sieci."));
                        setTimeout(() => setMessage(""), 5000);
                      });
                    } else {
                      setTimeout(() => setMessage(""), 3000);
                    }
                  } catch (err) {
                    setMessage("");
                    setError(err?.message || "Błąd zapisu statusu.");
                  }
                }}
              >
                {saveBtnLocalStoreMsg && contact.sid === "new"
                  ? "Zapisano do local store"
                  : "Zapisz"}
              </button>
              {statusSavedContactSid === contact.sid && (
                <span className="contact-card-status-saved-msg" style={{ marginLeft: "8px", fontSize: "13px", color: "#2f9e44", fontWeight: 500 }}>
                  Zapisano
                </span>
              )}
            </div>
          </div>

          {/* Badge tylko dla wybranych etapów leada */}
          {(() => {
            const stage = String(contact.field_value_357 || "").trim();

            if (
              stage === "Czekamy na dokumenty" ||
              stage === "Czekanie na dokumenty"
            ) {
              return (
                <div className="verify-badge verify-needed">
                  Czekamy na dokumenty
                </div>
              );
            }

            if (stage === "Dokumenty otrzymane") {
              return (
                <div className="verify-badge verify-needed">
                  Dokumenty otrzymane
                </div>
              );
            }

            if (stage === "Dokumenty zweryfikowane") {
              return (
                <div className="verify-badge verified">
                  Dokumenty zweryfikowane
                </div>
              );
            }

            if (stage === "Wygrany") {
              return (
                <div className="verify-badge verified">
                  Wygrany
                </div>
              );
            }

            // Dla wszystkich innych etapów – brak badge
            return null;
          })()}

          <div className="contact-card-toolbar" onClick={(e) => e.stopPropagation()}>
          <details className="contact-card-more-tools">
            <summary className="contact-card-more-tools__summary">
              CRM, centralka i ściągi
            </summary>
            <div className="contact-card-more-tools__body">
          {contact.sid ? (
            <div className="contact-card-sid">SID: {contact.sid}</div>
          ) : null}
          {(contact.email || contact.phone) && (
            <div className="contact-crm-link">
              <a
                href={`https://terminal.terminaleservice.pl/crm.php?mail=${encodeURIComponent(
                  contact.email || ""
                )}&phone=${encodeURIComponent(contact.phone || "")}&fname=${encodeURIComponent(
                  contact.name_first || ""
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                Otwórz w CRM (php)
              </a>
            </div>
          )}

          {contact.phone && buildCentralkaHrefForContact(contact) ? (
            <div className="contact-centralka-link">
              <a
                href={buildCentralkaHrefForContact(contact)}
                className="js-link-open-centralka"
                onClick={(e) => e.stopPropagation()}
              >
                Centralka
              </a>
            </div>
          ) : null}

          {/* Przykładowa rozmowa – ściąga po ofercie na przegląd + warianty kolorów */}
          <details
            className="contact-sample-call"
            onClick={(e) => e.stopPropagation()}
          >
            <summary className="contact-sample-call__summary">
              <span className="contact-sample-call__summary-text">
              Przykładowa rozmowa
              </span>
              <span className="contact-sample-call__fold">Zwiń</span>
            </summary>
            <SampleCallCloseButton />
            <details className="contact-sample-call-future" open>
              <summary className="contact-sample-call-future__summary">
                1. Pierwszy kontakt — zostawił dane
              </summary>
              <PrzegladPierwszyKontaktSheet
                suggestedColor={
                  activityCounts.get(String(contact.sid || ""))?.color?.color
                }
                contact={{
                  ...contact,
                  priceForElectricalInspection:
                    (formData?.email && formData.email === contact.email
                      ? formData.priceForElectricalInspection
                      : "") ||
                    contact.field_value_345 ||
                    contact.priceForElectricalInspection ||
                    "",
                }}
              />
            </details>
            <details className="contact-sample-call-future">
              <summary className="contact-sample-call-future__summary">
                2. Drugi telefon — po ofercie, nie zdecydował
              </summary>
              <PrzegladDrugiTelefonSheet
                suggestedColor={
                  activityCounts.get(String(contact.sid || ""))?.color?.color
                }
                contact={{
                  ...contact,
                  priceForElectricalInspection:
                    (formData?.email && formData.email === contact.email
                      ? formData.priceForElectricalInspection
                      : "") ||
                    contact.field_value_345 ||
                    contact.priceForElectricalInspection ||
                    "",
                }}
              />
            </details>
            <details className="contact-sample-call-future" id="rozmowa-sekretariat">
              <summary className="contact-sample-call-future__summary">
                3. Rozmowa sekretariat — gatekeeper
              </summary>
              <p className="contact-sample-call__hint">
                Cel: osoba odpowiedzialna → połączenie albo konkretny kontakt → follow-up.
                Nie prezentuj całej oferty na wejściu. Kolor = jak mówić; odpowiedź = o czym.
              </p>
              <pre className="contact-sample-call__body contact-sample-call-future__body">
                {fillSampleCallSekretariat(contact)}
            </pre>
              <GatekeeperObiekcjeSheet contact={contact} />
              {CLIENT_COLOR_ORDER.map((colorKey) => (
                <details
                  key={`sekretariat-${colorKey}`}
                  className={`contact-sample-call-color contact-sample-call-color--${clientColorModifier(colorKey)}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <summary className="contact-sample-call-color__summary">
                    Sekretariat: {colorKey} (
                    {colorKey === "czerwony"
                      ? "asystentka decyzyjna"
                      : colorKey === "niebieski"
                        ? "strażnik proceduralny"
                        : colorKey === "zielony"
                          ? "recepcja wielozadaniowa"
                          : "rodzinny"}
                    )
                  </summary>
                  <pre className="contact-sample-call__body contact-sample-call-color__body">
                    {fillSekretariatColorSheet(contact, colorKey)}
                  </pre>
                </details>
              ))}
            </details>
            {CLIENT_COLOR_ORDER.map((colorKey) => (
              <details
                key={colorKey}
                className={`contact-sample-call-color contact-sample-call-color--${clientColorModifier(colorKey)}`}
                onClick={(e) => e.stopPropagation()}
              >
                <summary className="contact-sample-call-color__summary">
                  Ściąga: {colorKey} ({CLIENT_COLOR_META[colorKey].label})
                </summary>
                <pre className="contact-sample-call__body contact-sample-call-color__body">
                  {fillColorCheatSheet(contact, colorKey)}
                </pre>
              </details>
            ))}
            <details className="contact-sample-call-future">
              <summary className="contact-sample-call-future__summary">
                Materiał na przyszłość – struktura
              </summary>
              <pre className="contact-sample-call__body contact-sample-call-future__body">
                {fillSampleCallStructureMaterial(contact)}
              </pre>
            </details>
          </details>

          {(() => {
            const colorInfo = activityCounts.get(String(contact.sid || ""))?.color;
            const known = !!colorInfo?.color;
            return (
              <details
                className={`contact-sample-call contact-individual-call${known ? ` contact-individual-call--${clientColorModifier(colorInfo.color)}` : ""}`}
                onClick={(e) => e.stopPropagation()}
              >
                <summary className="contact-sample-call__summary contact-individual-call__summary">
                  <span className="contact-sample-call__summary-text">
                    {known
                      ? `Indywidualna rozmowa dla klienta — ${colorInfo.color}`
                      : "Indywidualna rozmowa dla klienta"}
                  </span>
                  <span className="contact-sample-call__fold">Zwiń</span>
                </summary>
                <SampleCallCloseButton />
                <pre className="contact-sample-call__body contact-individual-call__body">
                  {fillIndividualCallScript(contact, colorInfo || null)}
                </pre>
              </details>
            );
          })()}
            </div>
          </details>

          <div className="contact-card-quick-actions">
          {isExpanded && !isUrlSubscriber ? (
            <InstalCrmSend contact={instalCrmContact} />
          ) : null}
          {contact.phone && deepLinkFromContact(contact) ? (
            <div className="contact-summary-link">
              <a
                href="#"
                className="js-link-show-summary"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCentralkaEmbedContact(contact);
                  setExpandedContactSid(contact.sid);
                }}
                title="Otwórz Centralkę połączeń pod przyciskiem"
              >
                Centralka w panelu
              </a>
              {centralkaEmbedContact &&
              String(centralkaEmbedContact.sid || "") === String(contact.sid || "") ? (
                <div
                  className="contact-centralka-summary contact-centralka-summary--embed"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="contact-centralka-summary__title">
                    <span>Centralka połączeń</span>
                    <button
                      type="button"
                      className="contact-centralka-summary__close"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setCentralkaEmbedContact(null);
                      }}
                      aria-label="Zamknij"
                    >
                      ×
                    </button>
                  </div>
                  <div className="contact-centralka-summary__embed-body">
                    <Suspense
                      fallback={
                        <div className="contact-centralka-summary__body">Ładowanie Centraliki…</div>
                      }
                    >
                      <CentralkaEmbedPage
                        embedded
                        deepLink={deepLinkFromContact(centralkaEmbedContact)}
                        onClose={() => setCentralkaEmbedContact(null)}
                      />
                    </Suspense>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {contact.email && (
            <div className="contact-mail-link">
              <button
                type="button"
                className="js-fetch-mail-thread-button"
                onClick={(e) => loadMailThreadForContact(contact, e)}
              >
                Pokaż historię maili
              </button>
              {mailMap.get(String(contact.sid || ""))?.loading ? (
                <div className="contact-mail-sync-status" aria-live="polite">
                  ⏳ Synchronizuję skrzynkę i ładuję maile…
                </div>
              ) : null}
              {renderTauronSearchStatus(mailMap.get(String(contact.sid || "")))}
            </div>
          )}
          </div>

          {/* Linki do kalendarza — także przy nowym kontakcie (pusty draft) */}
          <div className="contact-calendar-actions">
              <div className="contact-calendar-link">
                <button
                  type="button"
                  className="js-create-event-calendar"
                  onClick={(e) => {
                    e.stopPropagation();
                    createReservation(contact);
                  }}
                >
                  📅 Dodaj do kalendarza
                </button>
              </div>
              {(() => {
                    const contactSid = String(contact.sid || "");
                const showCallendary = !!showCallendaryMap.get(contactSid);
                const calendarUrl =
                  "https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ2t_FM-bXLzPEfvgexpL9hIh0fAwY-_OL3CsQXyq4-sE5hh-KXS7Uzxe5Gpf5xheXLJV10Ili6d";
                const createdEvent = createdEventMap.get(contactSid);
                const eventDate = createdEvent?.start ? new Date(createdEvent.start) : null;
                const eventDateStr =
                  eventDate && !Number.isNaN(eventDate.getTime())
                    ? eventDate.toLocaleString("pl-PL", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : "";
                return (
                  <details
                    className="contact-sample-call contact-calendar-panel"
                    open={showCallendary}
                    onClick={(e) => e.stopPropagation()}
                    onToggle={(e) => {
                      const willOpen = e.currentTarget.open;
                    setShowCallendaryMap((prev) => {
                      const next = new Map(prev);
                        next.set(contactSid, willOpen);
                      return next;
                    });
                      if (willOpen) {
                      setExpandedContactSid(contact.sid);
                      setEditingContact(contact);
                        const alreadyEditing = String(expandedContactSid) === String(contact.sid);
                        if (contact.sid !== "new" && !alreadyEditing) {
                      populateForm(contact);
                        }
                      }
                    }}
                  >
                    <summary className="contact-sample-call__summary">
                      <span className="contact-sample-call__summary-text">
                        Pokaż kalendarz
                      </span>
                      <span className="contact-sample-call__fold">Zwiń</span>
                    </summary>
                    <SampleCallCloseButton
                      onClose={() => {
                        setShowCallendaryMap((prev) => {
                          const next = new Map(prev);
                          next.set(contactSid, false);
                          return next;
                        });
                      }}
                    >
                      Zamknij kalendarz
                    </SampleCallCloseButton>
                    <div className="js-section-with-callendary contact-calendar-panel__body">
              <button
                type="button"
                        className="contact-calendar-panel__close"
                onClick={(e) => {
                          e.preventDefault();
                  e.stopPropagation();
                  setShowCallendaryMap((prev) => {
                    const next = new Map(prev);
                    next.set(contactSid, false);
                    return next;
                  });
                }}
                      >
                        Zamknij kalendarz
              </button>
                      <KjAvailabilityCalendar
                        selectedValue={formData.dateContactCustomer}
                        refreshKey={calendarRefreshKey}
                        pendingEvent={createdEvent}
                        onOpenBooked={handleOpenBookedClient}
                        onSelectSlot={(value) => {
                          setFormData((prev) => ({ ...prev, dateContactCustomer: value }));
                          setCardDateDraft((prev) => {
                            const next = new Map(prev);
                            next.set(contactSid, value);
                            return next;
                          });
                        }}
                      />
                      <a
                        className="contact-calendar-panel__google-link"
                        href={calendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Otwórz kalendarz Google Appointments
                      </a>
                      <div className="contact-calendar-panel__reserve">
                        <label>
                  Data kontaktu:
                  <input
                    type="datetime-local"
                    name="dateContactCustomer"
                    value={formData.dateContactCustomer}
                    onChange={handleInputChange}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => createReservation(contact)}
                  disabled={creatingReservation}
                        >
                          {creatingReservation ? "Tworzenie..." : "📆 Zarezerwuj termin"}
                </button>
                        <span>
                          <strong>Zarezerwuj termin:</strong> tworzy wydarzenie w
                          Google Calendar na podstawie danych z formularza.
                </span>
              </div>
                      {createdEvent ? (
                        <div className="contact-calendar-panel__created">
                          <div>✅ Ostatnio utworzona rezerwacja:</div>
                      <strong>{createdEvent.summary || "Wydarzenie"}</strong>
                          {eventDateStr ? <div>📅 {eventDateStr}</div> : null}
                          {createdEvent.htmlLink ? (
                      <a
                        href={createdEvent.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        🔗 Otwórz w Google Calendar
                      </a>
                          ) : null}
                  </div>
                      ) : null}
                    </div>
                  </details>
                );
              })()}
            </div>
          </div>

          {!isExpanded && contact.field_value_171 && (
            <div className="contact-date">
              Ostatni kontakt:{" "}
              {new Date(contact.field_value_171).toLocaleDateString("pl-PL")}
            </div>
          )}
        </div>

        {isExpanded ? renderNipSiblingsPanel(contact) : null}

        {/* Linki do zweryfikowanych raportów - poza headerem, aby były zawsze widoczne */}
        {(() => {
          // Użyj sid jako klucza - upewnij się, że to string (tak jak w mapie)
          const contactSid = String(contact.sid || '');
          const reports = verifiedReportsMap.get(contactSid);
          
          // Jeśli raporty dla tego kontaktu są w trakcie ładowania, pokaż wskaźnik (spinner tylko na tej karcie)
          if (loadingReportsForSids.has(contactSid)) {
            return (
              <div className="contact-verified-reports" style={{ 
                padding: "8px", 
                marginTop: "8px", 
                backgroundColor: "#f0f9ff", 
                border: "1px solid #e0e0e0",
                borderRadius: "4px"
              }}>
                <div style={{ fontSize: "13px", color: "#666", fontStyle: "italic" }}>
                  ⏳ Ładowanie raportów...
                </div>
              </div>
            );
          }
          if (!reports || !Array.isArray(reports) || reports.length === 0) {
            return null;
          }
          return (
            <div className="contact-verified-reports" onClick={(e) => e.stopPropagation()} style={{ 
              padding: "8px", 
              marginTop: "8px", 
              backgroundColor: "#f0f9ff", 
              border: "1px solid #51cf66",
              borderRadius: "4px"
            }}>
              <div style={{ fontSize: "13px", fontWeight: 600, opacity: 0.9, marginBottom: "6px", color: "#1a1a1a" }}>
                📋 Raporty zweryfikowane ({reports.length}):
              </div>
              {reports.map((report, idx) => {
                if (!report?.uid || !report?.folder) return null;
                const q = new URLSearchParams({
                  uid: report.uid,
                  folder: report.folder,
                });
                if (contactSid) q.set("sid", contactSid);
                const stage = String(contact?.field_value_357 || "").trim();
                if (stage) q.set("leadStage", stage);
                const reportUrl = `?${q.toString()}`;
                return (
                  <div key={`${report.uid}-${idx}`} style={{ marginTop: "4px", marginBottom: "4px" }}>
                    <a
                      href={reportUrl}
                      onClick={(e) => {
                        e.stopPropagation();
                        window.location.href = reportUrl;
                      }}
                      style={{
                        color: "#51cf66",
                        textDecoration: "none",
                        fontSize: "13px",
                        fontWeight: 600,
                        display: "inline-block",
                        padding: "4px 8px",
                        backgroundColor: "#ffffff",
                        border: "1px solid #51cf66",
                        borderRadius: "3px",
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.textDecoration = "underline";
                        e.target.style.backgroundColor = "#51cf66";
                        e.target.style.color = "#ffffff";
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.textDecoration = "none";
                        e.target.style.backgroundColor = "#ffffff";
                        e.target.style.color = "#51cf66";
                      }}
                    >
                      📄 {report.subject || `Raport ${idx + 1}`}
                      {report.verified_at && (
                        <span style={{ opacity: 0.7, fontSize: "11px", marginLeft: "6px" }}>
                          ({new Date(report.verified_at).toLocaleDateString("pl-PL")})
                        </span>
                      )}
                    </a>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Historia maili – po kliknięciu „Pokaż historię maili” */}
        {(() => {
          const contactSid = String(contact.sid || "");
          const mail = mailMap.get(contactSid);
          const isOpen = openMailThreads.get(contactSid);
          // Wyświetl historię maili tylko jeśli jest otwarta (isOpen === true)
          if (!mail || !isOpen) return null;

          if (mail.loading) {
            return (
              <div key={`mail-thread-${contactSid}-${mailMapUpdateCounter}`} className="contact-mail-thread" onClick={(e) => e.stopPropagation()}>
                <div className="contact-mail-thread__title">
                  <span>Historia maili</span>
                  <button
                    type="button"
                    className="contact-mail-thread__close"
                    onClick={(e) => closeMailForContact(contactSid, e)}
                    aria-label="Zamknij"
                  >
                    ×
                  </button>
                </div>
                <div className="contact-mail-thread__body">⏳ Ładuję historię maili…</div>
              </div>
            );
          }

          if (mail.error) {
            return (
              <div key={`mail-thread-${contactSid}-${mailMapUpdateCounter}`} className="contact-mail-thread contact-mail-thread--error" onClick={(e) => e.stopPropagation()}>
                <div className="contact-mail-thread__title">
                  <span>Historia maili</span>
                  <button
                    type="button"
                    className="contact-mail-thread__close"
                    onClick={(e) => closeMailForContact(contactSid, e)}
                    aria-label="Zamknij"
                  >
                    ×
                  </button>
                </div>
                <div className="contact-mail-thread__body">{mail.error}</div>
              </div>
            );
          }

          const items = Array.isArray(mail.items) ? mail.items : [];
          
          if (items.length === 0) {
            return (
              <div key={`mail-thread-${contactSid}-${mailMapUpdateCounter}`} className="contact-mail-thread" onClick={(e) => e.stopPropagation()}>
                <div className="contact-mail-thread__title">
                  <span>Historia maili</span>
                  <button
                    type="button"
                    className="contact-mail-thread__close"
                    onClick={(e) => closeMailForContact(contactSid, e)}
                    aria-label="Zamknij"
                  >
                    ×
                  </button>
                </div>
                <div className="contact-mail-thread__count">Znaleziono: 0</div>
                {renderTauronSearchStatus(mail)}
                {mail.syncing && (
                  <div className="contact-mail-thread__body" style={{ marginTop: "6px", fontSize: "12px", opacity: 0.85 }}>
                    ⏳ Szukam maili w skrzynce (FROM/TO)…
                  </div>
                )}
                {mail.syncError && !mail.syncing && (
                  <div className="contact-mail-thread__body" style={{ marginTop: "6px", fontSize: "12px", color: "#a33" }}>
                    {mail.syncError}
                  </div>
                )}
                
                {/* Przyciski kalendarza */}
                <div style={{ marginTop: "10px", marginBottom: "10px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="mail-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      createReservation(contact);
                    }}
                    style={{ fontSize: "12px", padding: "6px 12px" }}
                  >
                    📅 Dodaj do kalendarza
                  </button>
                  <button
                    type="button"
                    className="mail-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      createIcsAndSave(contact);
                    }}
                    style={{ fontSize: "12px", padding: "6px 12px" }}
                  >
                    📥 Dodaj do kalendarza (ICS)
                  </button>
                </div>
                
                <div className="mail-card mail-card--empty">
                  <div className="mail-subject"><strong>(brak maili)</strong></div>
                  <div className="mail-meta">
                    <div><strong>From:</strong> —</div>
                    <div><strong>To:</strong> {escapeHtml(contact.email || "")}</div>
                  </div>
                  <div className="mail-actions">
                    <button
                      type="button"
                      className="mail-btn js-mail-new"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMailNew(contact);
                      }}
                    >
                      Nowy mail
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={`mail-thread-${contactSid}-${mailMapUpdateCounter}`} className="contact-mail-thread" onClick={(e) => e.stopPropagation()}>
              <div className="contact-mail-thread__title">
                <span>Historia maili</span>
                <button
                  type="button"
                  className="contact-mail-thread__close"
                  onClick={(e) => closeMailForContact(contactSid, e)}
                  aria-label="Zamknij"
                >
                  ×
                </button>
              </div>
              <div className="contact-mail-thread__count">Znaleziono: {items.length}</div>
              {renderTauronSearchStatus(mail)}
              {mail.syncing && (
                <div className="contact-mail-thread__body" style={{ marginTop: "6px", fontSize: "12px", opacity: 0.85 }}>
                  ⏳ Odświeżam skrzynkę w tle…
                </div>
              )}
              {mail.syncError && !mail.syncing && (
                <div className="contact-mail-thread__body" style={{ marginTop: "6px", fontSize: "12px", color: "#a33" }}>
                  Sync IMAP: {mail.syncError}
                </div>
              )}
              
              {/* Przyciski kalendarza */}
              <div style={{ marginTop: "10px", marginBottom: "10px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="mail-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    createReservation(contact);
                  }}
                  style={{ fontSize: "12px", padding: "6px 12px" }}
                >
                  📅 Dodaj do kalendarza
                </button>
              </div>
              {items.map((m, idx) => {
                const fromRaw = m.from || "";
                const toRaw = m.to || "";
                const subjectRaw = m.subject || "(bez tematu)";
                const dateRaw = m.date || "";

                const from = escapeHtml(fromRaw);
                const to = escapeHtml(toRaw);
                const subject = escapeHtml(subjectRaw);
                const date = formatMailDate(dateRaw);

                const rawHtml = (m.html || m.body_html || "").trim();
                const rawText = (m.text || m.body_text || "").trim();

                console.log(`[MAIL ${idx}] KROK 1 - Dane surowe:`, {
                  rawHtml: rawHtml ? `[${rawHtml.length} znaków] ${rawHtml.slice(0, 50)}...` : "BRAK",
                  rawText: rawText ? `[${rawText.length} znaków] ${rawText.slice(0, 50)}...` : "BRAK",
                  m_html: m.html ? `[${String(m.html).length} znaków]` : "BRAK",
                  m_body_html: m.body_html ? `[${String(m.body_html).length} znaków]` : "BRAK",
                  m_text: m.text ? `[${String(m.text).length} znaków]` : "BRAK",
                  m_body_text: m.body_text ? `[${String(m.body_text).length} znaków]` : "BRAK"
                });

                const safeHtml = rawHtml ? sanitizeEmailHtml(rawHtml) : "";
                
                console.log(`[MAIL ${idx}] KROK 2 - safeHtml:`, {
                  hasRawHtml: !!rawHtml,
                  safeHtmlLength: safeHtml.length,
                  safeHtmlPreview: safeHtml ? safeHtml.slice(0, 100) : "BRAK"
                });

                const previewText = rawText ? rawText : rawHtml ? htmlToText(rawHtml) : "";
                
                console.log(`[MAIL ${idx}] KROK 3 - previewText:`, {
                  source: rawText ? "rawText" : (rawHtml ? "htmlToText(rawHtml)" : "BRAK"),
                  previewTextLength: previewText.length,
                  previewTextValue: previewText ? previewText.slice(0, 200) : "BRAK",
                  previewTextTrimmed: previewText ? previewText.trim().slice(0, 200) : "BRAK",
                  previewTextTruthy: !!previewText,
                  previewTextTrimmedTruthy: !!(previewText && previewText.trim())
                });

                const previewShort = previewText && previewText.trim() 
                  ? (previewText.length > 350 ? previewText.slice(0, 350) + "…" : previewText)
                  : "";
                
                console.log(`[MAIL ${idx}] KROK 4 - previewShort:`, {
                  condition1: !!previewText,
                  condition2: !!(previewText && previewText.trim()),
                  previewTextLength: previewText.length,
                  previewShortLength: previewShort.length,
                  previewShortValue: previewShort,
                  previewShortType: typeof previewShort,
                  previewShortTruthy: !!previewShort,
                  willShowInUI: previewShort || "(brak treści)"
                });
                
                // Zapisz wartości do zmiennych, które będą dostępne w closure
                const previewShortForToggle = previewShort;
                const previewTextForToggle = previewText;
                const rawTextForToggle = rawText;
                const rawHtmlForToggle = rawHtml;
                const safeHtmlForToggle = safeHtml;

                const msgId = String(m.message_id || m.messageId || m.id || idx);

                const attachments = Array.isArray(m.attachments) ? m.attachments : [];
                
                const parseFolderUidFromSavedAs = (savedAs) => {
                  const s = String(savedAs || "");
                  const m = s.match(/^attachments\/([^\/]+)\/(\d+)\//);
                  if (!m) return { folder: "", uid: "" };
                  return { folder: m[1] || "", uid: m[2] || "" };
                };

                let derivedFolder = "";
                let derivedUid = "";
                if (attachments.length && attachments[0]?.saved_as) {
                  const parsed = parseFolderUidFromSavedAs(attachments[0].saved_as);
                  derivedFolder = parsed.folder;
                  derivedUid = parsed.uid;
                }

                const bodyForQuoteEncoded = encodeURIComponent(previewText || "");

                return (
                  <div
                    key={msgId}
                    className="mail-card"
                    data-folder={derivedFolder}
                    data-uid={derivedUid}
                    data-msgid={msgId}
                    data-from={fromRaw}
                    data-to={toRaw}
                    data-subject={subjectRaw}
                    data-date={date}
                    data-body-text={bodyForQuoteEncoded}
                  >
                    <div className="mail-date">{date}</div>
                    <div className="mail-meta">
                      <div><strong>Temat:</strong> {subject}</div>
                      <div><strong>From:</strong> {from}</div>
                      <div><strong>To:</strong> {to}</div>
                      {attachments.length > 0 && (
                        <div className="mail-attachments">
                          <div className="mail-attachments__label"><strong>Załączniki:</strong></div>
                          <ul className="mail-attachments__list">
                            {attachments.map((a, aidx) => {
                              const fn = escapeHtml(a?.filename || "plik");
                              const mime = escapeHtml(a?.mime || "");
                              const size = a?.size ? ` (${Math.round(a.size / 1024)} KB)` : "";
                              const savedAs = String(a?.saved_as || "");
                              const href = savedAs ? `/php/attachment_download.php?path=${encodeURIComponent(savedAs)}` : "#";
                              return (
                                <li key={aidx} className="mail-attachments__item">
                                  <a className="mail-attachments__link" href={href} target="_blank" rel="noopener">{fn}</a>
                                  <span className="mail-attachments__meta">{mime}{size}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                    <div className="mail-actions">
                      <button
                        type="button"
                        className="mail-btn js-mail-reply"
                        onClick={(e) => {
                          e.stopPropagation();
                          const card = e.target.closest(".mail-card");
                          if (card) handleMailReply(card, contact);
                        }}
                      >
                        Odpowiedz
                      </button>
                      <button
                        type="button"
                        className="mail-btn js-mail-forward"
                        onClick={(e) => {
                          e.stopPropagation();
                          const card = e.target.closest(".mail-card");
                          if (card) handleMailForward(card, contact);
                        }}
                      >
                        Przekaż dalej
                      </button>
                      <button
                        type="button"
                        className="mail-btn js-mail-new"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMailNew(contact);
                        }}
                      >
                        Nowy mail
                      </button>
                      <button
                        type="button"
                        className="mail-btn js-mail-analyze"
                        disabled={!derivedFolder || !derivedUid || analyzingMailKey === `${contact.sid}-${derivedUid}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMailAnalyzeAttachments(derivedFolder, derivedUid, contact);
                        }}
                      >
                        {analyzingMailKey === `${contact.sid}-${derivedUid}` ? "Analizuję..." : "Zrób analizę załączników"}
                      </button>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: "5px", marginLeft: "10px", fontSize: "12px" }}>
                        <input
                          type="checkbox"
                          checked={analyzeFullData}
                          onChange={(e) => setAnalyzeFullData(!!e.target.checked)}
                          style={{ margin: 0 }}
                        />
                        Pełne dane
                      </label>
                      <button
                        type="button"
                        className="mail-btn js-mail-show-analysis"
                        disabled={!derivedFolder || !derivedUid}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMailShowAnalysis(derivedFolder, derivedUid, contact);
                        }}
                      >
                        Pokaż wyniki analizy
                      </button>
                    </div>
                    <details
                      data-preview-short={previewShortForToggle}
                      data-preview-text={previewTextForToggle}
                      data-msg-id={msgId}
                      onToggle={(e) => {
                        const isOpen = e.target.open;
                        const preElement = e.target.querySelector("pre");
                        const preContent = preElement ? preElement.textContent : null;
                        const preInnerHTML = preElement ? preElement.innerHTML : null;
                        const preChildren = preElement ? preElement.childNodes.length : 0;
                        
                        // Pobierz wartości z data attributes jako fallback
                        const dataPreviewShort = e.target.getAttribute("data-preview-short") || "";
                        const dataPreviewText = e.target.getAttribute("data-preview-text") || "";
                        const dataMsgId = e.target.getAttribute("data-msg-id") || "";
                        
                        console.log("=== PODGLĄD KLIKNIĘTY ===", {
                          isOpen,
                          msgId: msgId || dataMsgId,
                          "1. DANE SUROWE (z closure)": {
                            rawHtml: rawHtmlForToggle ? `[${rawHtmlForToggle.length} znaków]` : "BRAK",
                            rawText: rawTextForToggle ? `[${rawTextForToggle.length} znaków] ${rawTextForToggle.slice(0, 100)}` : "BRAK",
                            "closure-dostepne": typeof rawHtmlForToggle !== "undefined" ? "TAK" : "NIE"
                          },
                          "2. PRZETWORZONE (z closure)": {
                            safeHtml: safeHtmlForToggle ? `[${safeHtmlForToggle.length} znaków]` : "BRAK",
                            previewText: previewTextForToggle ? `[${previewTextForToggle.length} znaków] ${previewTextForToggle.slice(0, 100)}` : "BRAK",
                            previewShort: previewShortForToggle ? `[${previewShortForToggle.length} znaków] ${previewShortForToggle.slice(0, 100)}` : "BRAK",
                            "closure-dostepne": typeof previewShortForToggle !== "undefined" ? "TAK" : "NIE"
                          },
                          "3. Z DATA ATTRIBUTES": {
                            dataPreviewShort: dataPreviewShort ? `[${dataPreviewShort.length} znaków] ${dataPreviewShort.slice(0, 100)}` : "BRAK",
                            dataPreviewText: dataPreviewText ? `[${dataPreviewText.length} znaków] ${dataPreviewText.slice(0, 100)}` : "BRAK",
                            "data-attributes-dostepne": dataPreviewShort ? "TAK" : "NIE"
                          },
                          "4. DOM ELEMENT": {
                            preElementExists: !!preElement,
                            preChildren: preChildren,
                            preTextContent: preContent,
                            preTextContentLength: preContent ? preContent.length : 0,
                            preInnerHTML: preInnerHTML,
                            preInnerHTMLLength: preInnerHTML ? preInnerHTML.length : 0,
                            preComputedStyle: preElement ? window.getComputedStyle(preElement).display : "BRAK",
                            preVisibility: preElement ? window.getComputedStyle(preElement).visibility : "BRAK",
                            preOpacity: preElement ? window.getComputedStyle(preElement).opacity : "BRAK",
                            preHeight: preElement ? window.getComputedStyle(preElement).height : "BRAK",
                            preWidth: preElement ? window.getComputedStyle(preElement).width : "BRAK",
                            preColor: preElement ? window.getComputedStyle(preElement).color : "BRAK",
                            preBackground: preElement ? window.getComputedStyle(preElement).backgroundColor : "BRAK",
                            preFontSize: preElement ? window.getComputedStyle(preElement).fontSize : "BRAK",
                            preLineHeight: preElement ? window.getComputedStyle(preElement).lineHeight : "BRAK",
                            preParentDisplay: preElement?.parentElement ? window.getComputedStyle(preElement.parentElement).display : "BRAK",
                            preParentHeight: preElement?.parentElement ? window.getComputedStyle(preElement.parentElement).height : "BRAK"
                          },
                          "5. MAIL INFO": {
                            from: fromRaw,
                            to: toRaw,
                            subject: subjectRaw,
                            date: dateRaw
                          }
                        });
                      }}
                    >
                      <summary>Podgląd</summary>
                      <pre 
                        ref={(el) => {
                          if (el) {
                            // Loguj dla wszystkich maili, nie tylko pierwszego
                            const hasContent = el.textContent && el.textContent.trim().length > 0;
                            if (!hasContent && previewShortForToggle && previewShortForToggle.trim().length > 0) {
                              console.error(`[MAIL ${idx}] PROBLEM - element <pre> jest pusty mimo że previewShortForToggle ma wartość!`, {
                                previewShortForToggle: previewShortForToggle.slice(0, 100),
                                previewShortLength: previewShortForToggle.length,
                                elTextContent: el.textContent,
                                elTextContentLength: el.textContent ? el.textContent.length : 0,
                                elInnerHTML: el.innerHTML,
                                elChildren: el.childNodes.length,
                                computedStyle: window.getComputedStyle(el).display,
                                height: window.getComputedStyle(el).height,
                                visibility: window.getComputedStyle(el).visibility,
                                opacity: window.getComputedStyle(el).opacity,
                                color: window.getComputedStyle(el).color,
                                backgroundColor: window.getComputedStyle(el).backgroundColor
                              });
                            }
                            if (idx === 0) {
                              console.log(`[MAIL ${idx}] PRE REF - element:`, {
                                exists: !!el,
                                textContent: el.textContent,
                                textContentLength: el.textContent ? el.textContent.length : 0,
                                innerHTML: el.innerHTML,
                                innerHTMLLength: el.innerHTML ? el.innerHTML.length : 0,
                                children: el.childNodes.length,
                                computedStyle: window.getComputedStyle(el).display,
                                height: window.getComputedStyle(el).height,
                                visibility: window.getComputedStyle(el).visibility,
                                hasContent: hasContent,
                                previewShortAvailable: !!(previewShortForToggle && previewShortForToggle.trim().length > 0)
                              });
                            }
                          }
                        }}
                        style={{ 
                          whiteSpace: "pre-wrap", 
                          wordWrap: "break-word", 
                          minHeight: "20px",
                          display: "block",
                          visibility: "visible",
                          opacity: 1
                        }}
                        data-debug-preview-short={previewShortForToggle}
                      >
                        {previewShortForToggle && previewShortForToggle.trim() ? previewShortForToggle : "(brak treści)"}
                      </pre>
                    </details>
                    <details className="mail-full">
                      <summary>Treść</summary>
                      <div className="mail-body" dangerouslySetInnerHTML={{ __html: safeHtml || `<pre>${escapeHtml(rawText || "(brak treści)")}</pre>` }} />
                    </details>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Expanded edit form */}
        {isExpanded && (() => {
          const contactSid = String(contact.sid || "");
          const isCalendarOpen = false;
          const hasVal = formHasValue;
          const reservationHl = String(reservationHighlightSid || "") === contactSid;
          const reservationMark = (value, active, fieldName) => {
            if (!reservationHl || !active) return "";
            if (reservationGapFields && fieldName && reservationGapFields.indexOf(fieldName) === -1) return "";
            return String(value || "").trim()
              ? " form-group--reservation-ok"
              : " form-group--reservation-missing";
          };
          const reservationFieldClass = (value, fieldName) =>
            reservationMark(value, selectedDriveTarget === "contact", fieldName);
          const reservationPersonClass = (value, fieldName) =>
            reservationMark(
              value,
              selectedDriveTarget === "contact" || selectedDriveTarget === "compensation",
              fieldName
            );
          
          return (
            <div
              className={`contact-card-expanded${reservationHl ? " contact-card-expanded--reservation-focus" : ""}`}
              onClick={(e) => e.stopPropagation()}
            >
              <details
                className="edit-contact-fold"
                open={editContactFoldOpen}
                onToggle={(e) => setEditContactFoldOpen(e.currentTarget.open)}
              >
              <summary className="edit-contact-fold__summary">
                <span className={`expanded-title${reservationHl ? " expanded-title--reservation-focus" : ""}`}>Edytuj kontakt</span>
                {contact.sid !== "new" ? (
                  <div className="expanded-title-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className={`btn btn-secondary contact-save-to-local${saveBtnLocalStoreMsg ? " contact-card-save-local-store" : ""}`}
                      onClick={() => persistLocalNewContactDraft(formData, {
                        contactSid: contact.sid,
                        onSaveButton: true,
                        force: true,
                      })}
                    >
                      {saveBtnLocalStoreMsg ? "Zapisano do local store" : "Zapisz do local store"}
                    </button>
                    {localNewContactDraft && newContactDraftHasContent(localNewContactDraft) ? (
                      <button
                        type="button"
                        className="btn btn-secondary contact-fill-from-local"
                        onClick={() => fillExistingContactFromLocalStore(contact.sid)}
                      >
                        Wypełnij inputy z local store
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </summary>
              <div className="expanded-form-grid">
                <div
                  className={`inspection-point-area contact-main-source${selectedDriveTarget === "contact" ? " is-selected" : ""}${mainContactBlockOpen ? "" : " is-collapsed"}${reservationHl && reservationGapFields && reservationGapFields.length && (selectedDriveTarget === "contact" || reservationGapFields.some((name) => name === "name_first" || name === "name_last" || name === "email" || name === "city" || name === "streetBuildingNumber" || name === "zipCode")) ? " inspection-point-area--reservation-focus" : ""}`}
                  data-point="contact"
                  onClick={() => setSelectedDriveTarget("contact")}
                  onFocusCapture={() => setSelectedDriveTarget("contact")}
                >
                  <div
                    className="inspection-point-area__head"
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDriveTarget("contact");
                      setMainContactBlockOpen((open) => !open);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedDriveTarget("contact");
                        setMainContactBlockOpen((open) => !open);
                      }
                    }}
                  >
                    <span className="inspection-point-area__badge">G</span>
                    <div className="inspection-point-area__titles">
                      <strong>Kontakt główny</strong>
                      <span className="inspection-point-area__hint">
                        {!mainContactBlockOpen
                          ? "Kliknij, aby rozwinąć dane karty"
                          : selectedDriveTarget === "contact"
                            ? "Wybrany — kalendarz, katalog i raport z danych karty"
                            : "Kliknij, aby brać dane z karty głównej"}
                      </span>
                    </div>
                    <span className="inspection-point-area__chevron" aria-hidden="true">
                      {mainContactBlockOpen ? "▼" : "▶"}
                    </span>
                  </div>
                  {mainContactBlockOpen ? (
                  <div className="inspection-point-area__grid">
                {/* Imię - zawsze widoczne */}
                <div className={`form-group${reservationPersonClass(formData.name_first, "name_first")}`}>
                  <label>Imię *</label>
                  <input
                    type="text"
                    name="name_first"
                    value={formData.name_first}
                    onChange={handleInputChange}
                    placeholder="Imię"
                  />
                </div>

                {/* Nazwisko - zawsze widoczne */}
                <div className={`form-group${reservationPersonClass(formData.name_last, "name_last")}`}>
                  <label>Nazwisko *</label>
                  <input
                    type="text"
                    name="name_last"
                    value={formData.name_last}
                    onChange={handleInputChange}
                    placeholder="Nazwisko"
                  />
                </div>

                {/* Email - zawsze widoczny (także przy Pokaż kalendarz) */}
                <div className={`form-group${reservationPersonClass(formData.email, "email")}`}>
                  <label>Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="email@example.com"
                  />
                </div>

                {/* Telefon - zawsze widoczny (także przy Pokaż kalendarz) */}
                  <div className="form-group">
                    <label>Telefon</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+48 123 456 789"
                    />
                  </div>

                <div className={`form-group${reservationFieldClass(formData.city, "city")}`}>
                  <label>Miasto</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="Miasto"
                  />
                </div>

                <div className={`form-group${reservationFieldClass(formData.streetBuildingNumber, "streetBuildingNumber")}`}>
                  <label>Ulica i numer</label>
                  <input
                    type="text"
                    name="streetBuildingNumber"
                    value={formData.streetBuildingNumber}
                    onChange={handleInputChange}
                    placeholder="Ulica i numer"
                  />
                </div>

                <div className={`form-group${reservationFieldClass(formData.zipCode, "zipCode")}`}>
                  <label>Kod pocztowy</label>
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    placeholder="00-000"
                  />
                  <SuggestedZipHint
                    city={formData.city}
                    street={formData.streetBuildingNumber}
                    zipCode={formData.zipCode}
                    onApply={(zip) =>
                      setFormData((prev) => ({ ...prev, zipCode: zip }))
                    }
                  />
                </div>
                  </div>
                  ) : null}
                </div>

                <EditFormSection
                  title="Oferta i źródło"
                  hidden={!!isCalendarOpen}
                  filled={hasVal(
                    formData.placeRecommendedTerminal,
                    formData.selectedStatusSentOffer,
                    formData.selectedStatusOpenOffer
                  )}
                >
                  <div className="form-group">
                    <label>Miejsce pozyskania</label>
                    <input
                      type="text"
                      name="placeRecommendedTerminal"
                      value={formData.placeRecommendedTerminal}
                      onChange={handleInputChange}
                      placeholder="Miejsce pozyskania kontaktu"
                    />
                  </div>
                  <div className="form-group">
                    <label>Status wysłania oferty</label>
                    <select
                      name="selectedStatusSentOffer"
                      value={formData.selectedStatusSentOffer}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz status oferty -</option>
                      <option value="Oferta w trakcie przygotowywania">
                        Oferta w trakcie przygotowywania
                      </option>
                      <option value="Oferta przygotowana do wysłania">
                        Oferta przygotowana do wysłania
                      </option>
                      <option value="Ofertę wysłano">Ofertę wysłano</option>
                      <option value="Nie wysyłaj oferty">Nie wysyłaj oferty</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status otwarcia oferty</label>
                    <select
                      name="selectedStatusOpenOffer"
                      value={formData.selectedStatusOpenOffer}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz status otwarcia oferty -</option>
                      <option value="Kliknął w ofertę lub dokument">
                        Kliknął w ofertę lub dokument
                      </option>
                    </select>
                  </div>
                </EditFormSection>

                <EditFormSection
                  title="Dane firmy"
                  hidden={!!isCalendarOpen}
                  filled={hasVal(
                    formData.companyName,
                    formData.companyStreet,
                    formData.companyZipCode,
                    formData.companyCity,
                    formData.companyTaxNumber
                  )}
                >
                <div className="form-group edit-section__action">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={copyContactAddressToCompany}
                  >
                    Pobierz dane z kontaktu
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={fetchCompanyFromGus}
                    disabled={gusLoading}
                  >
                    {gusLoading ? "Pobieram z GUS…" : "Pobierz dane z GUS"}
                  </button>
                </div>
                <div className="form-group">
                  <label>Nazwa firmy</label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName || ""}
                    onChange={handleInputChange}
                    placeholder="Nazwa firmy"
                  />
                </div>
                <div className="form-group">
                  <label>Ulica i numer firmy</label>
                  <input
                    type="text"
                    name="companyStreet"
                    value={formData.companyStreet || ""}
                    onChange={handleInputChange}
                    placeholder="Ulica i numer"
                  />
                </div>
                <div className="form-group">
                  <label>Kod pocztowy firmy</label>
                  <input
                    type="text"
                    name="companyZipCode"
                    value={formData.companyZipCode || ""}
                    onChange={handleInputChange}
                    placeholder="00-000"
                  />
                </div>
                <div className="form-group">
                  <label>Miasto firmy</label>
                  <input
                    type="text"
                    name="companyCity"
                    value={formData.companyCity || ""}
                    onChange={handleInputChange}
                    placeholder="Miasto firmy"
                  />
                </div>
                  <div className="form-group">
                    <label>NIP</label>
                    <input
                      type="text"
                      name="companyTaxNumber"
                      value={formData.companyTaxNumber}
                      onChange={handleInputChange}
                      placeholder="NIP firmy"
                    />
                  </div>
                </EditFormSection>

                <EditFormSection
                  title="Terminale i inne usługi"
                  hidden={!!isCalendarOpen}
                  filled={hasVal(
                    formData.selectedOptionCompanyOfTerminal,
                    formData.selectedCashLessPaymentService,
                    formData.selectedTrainingService
                  )}
                >
                  <div className="form-group">
                    <label>Obecny operator terminali</label>
                    <select
                      className="js-select-option-company-of-terminal"
                      name="selectedOptionCompanyOfTerminal"
                      value={formData.selectedOptionCompanyOfTerminal}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz obecnego operatora terminali -</option>
                      <option value="Brak">Brak</option>
                      <option value="Elavon">Elavon</option>
                      <option value="Ecard">Ecard</option>
                      <option value="eService">eService</option>
                      <option value="Hiltech">Hiltech</option>
                      <option value="IT Cart">IT Cart</option>
                      <option value="ING">ING</option>
                      <option value="Kartel">Kartel</option>
                      <option value="Kolporter">Kolporter</option>
                      <option value="Paymento">Paymento</option>
                      <option value="Paysquare">Paysquare</option>
                      <option value="Paytel">Paytel</option>
                      <option value="Pekao SA">Pekao SA</option>
                      <option value="Pep">Pep</option>
                      <option value="Planet Pay">Planet Pay</option>
                      <option value="Polcard">Polcard</option>
                      <option value="SumUp">SumUp</option>
                      <option value="Six payment">Six payment</option>
                      <option value="Topcard">Topcard</option>
                      <option value="Wordline">Wordline</option>
                      <option value="Brak informacji o operatorze">Brak informacji o operatorze</option>
                      <option value="Inny">Inny</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Usługa płatności bezgotówkowe</label>
                    <select
                      name="selectedCashLessPaymentService"
                      value={formData.selectedCashLessPaymentService}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz -</option>
                      <option value="Usługa płatności bezgotówkowe">Usługa płatności bezgotówkowe</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Usługa szkoleniowa</label>
                    <select
                      name="selectedTrainingService"
                      value={formData.selectedTrainingService}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz -</option>
                      <option value="Usługa szkoleniowa">Usługa szkoleniowa</option>
                    </select>
                  </div>
                </EditFormSection>

                <EditFormSection
                  title="Przegląd elektryczny"
                  follow
                  sectionId="przeglad"
                  filled={hasVal(
                    formData.selectedElectricalService,
                    formData.earthingSystemType,
                    formData.selectedHasPhotovoltaics,
                    formData.selectedTypeOfBuilding,
                    formData.selectedNumberOfStoreys,
                    formData.selectednumberofsquaremetersofthebuilding,
                    formData.priceForElectricalInspection,
                    formData.electricalInspectionDate1,
                    formData.electricalInspectiontime,
                    formData.priceForadditionalElectricalServices,
                    formData.additionalelectricalservicetime,
                    formData.inspectionPointName,
                    formData.inspectionPointStreet,
                    formData.inspectionPointZipCode,
                    formData.inspectionPointCity,
                    formData.inspectionPointFirstName,
                    formData.inspectionPointLastName,
                    formData.inspectionPointPhone,
                    formData.inspectionPointEmail,
                    formData.inspectionPoint2Name,
                    formData.inspectionPoint2Street,
                    formData.inspectionPoint2ZipCode,
                    formData.inspectionPoint2City,
                    formData.inspectionPoint2FirstName,
                    formData.inspectionPoint2LastName,
                    formData.inspectionPoint2Phone,
                    formData.inspectionPoint2Email,
                    formData.inspectionPoint3Name,
                    formData.inspectionPoint3Street,
                    formData.inspectionPoint3ZipCode,
                    formData.inspectionPoint3City,
                    formData.inspectionPoint3FirstName,
                    formData.inspectionPoint3LastName,
                    formData.inspectionPoint3Phone,
                    formData.inspectionPoint3Email,
                    ...listInspectionPointServiceKeys([2, 3]).map((key) => formData[key])
                  )}
                >
                  {contact.phone ? (
                    <div className="contact-centralka-load-json contact-centralka-load-json--przeglad">
                      <button
                        type="button"
                        className="js-load-from-centralka-json"
                        onClick={(e) => loadCentralkaFormFieldsForContact(contact, e)}
                        disabled={centralkaFormFieldsBySid.get(String(contact.sid))?.loading}
                      >
                        {centralkaFormFieldsBySid.get(String(contact.sid))?.loading
                          ? "Ładowanie…"
                          : "Załaduj dane z JSON (centralka)"}
                      </button>
                      {renderCentralkaFormFieldsPanel(contact)}
                  </div>
                  ) : null}
                  <p className="inspection-point-areas__legend">
                    Kalendarz, katalog Google i raport biorą dane z zaznaczonego bloku: kontakt główny, punkt przeglądu albo kompensacja.
                  </p>
                  {INSPECTION_POINT_AREAS.map((area) => {
                    if (area.id > 1 && !revealedInspectionPoints[area.id]) return null;
                    const revealNext =
                      area.id === 1 && !revealedInspectionPoints[2]
                        ? 2
                        : area.id === 2 && !revealedInspectionPoints[3]
                          ? 3
                          : null;
                    return (
                      <Fragment key={area.id}>
                        <InspectionPointArea
                          area={area}
                          selected={selectedDriveTarget === "inspection" && selectedInspectionPoint === area.id}
                          onSelect={() => rememberFilledCardSource("inspection", area.id)}
                          formData={formData}
                          onChange={handleInputChange}
                          reservationHighlight={
                            reservationHl &&
                            selectedDriveTarget === "inspection" &&
                            selectedInspectionPoint === area.id
                          }
                          gapFieldNames={
                            reservationHl &&
                            selectedDriveTarget === "inspection" &&
                            selectedInspectionPoint === area.id
                              ? reservationGapFields
                              : null
                          }
                          extraAction={(
                            <div className="inspection-point-area__actions" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => copyContactAddressToInspectionPoint(area.id)}
                              >
                                Pobierz dane z kontaktu
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => copyInspectionPointToMainContact(area.id)}
                              >
                                Wyślij dane na kartę główną
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={saving}
                                onClick={() => startNewContactFromInspectionPoint(area.id, contact)}
                              >
                                {saving ? "Tworzenie…" : "Utwórz nowy kontakt"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={networkCheckStatus?.loading}
                                onClick={() => checkInspectionPointNetwork(contact, area.id)}
                              >
                                {networkCheckStatus?.loading && networkCheckStatus.pointId === area.id
                                  ? "Szukam sieci…"
                                  : "Sprawdź sieć"}
                              </button>
                            </div>
                          )}
                        >
                          <InspectionPointServiceFields
                            pointId={area.id}
                            formData={formData}
                            onChange={handleInputChange}
                            isCalendarOpen={!!isCalendarOpen}
                            includeElectricalService={area.id === 1}
                            toDateValue={toDateInputValue}
                          />
                        </InspectionPointArea>
                        <p className="inspection-point-calendar-row">
                          <button
                            type="button"
                            className="btn btn-primary btn-action-reserve"
                            disabled={creatingReservation}
                            onClick={(e) => {
                              e.stopPropagation();
                              rememberFilledCardSource("inspection", area.id);
                              createReservation(contact);
                            }}
                          >
                            {creatingReservation ? "Tworzenie..." : "📆 Zarezerwuj termin"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              rememberFilledCardSource("inspection", area.id);
                              openContactFollowPanel(e, "calendar");
                            }}
                          >
                            Pokaż kalendarz
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={networkCheckStatus?.loading}
                            onClick={(e) => {
                              e.stopPropagation();
                              rememberFilledCardSource("inspection", area.id);
                              checkInspectionPointNetwork(contact, area.id);
                            }}
                          >
                            {networkCheckStatus?.loading && networkCheckStatus.pointId === area.id
                              ? "Szukam sieci…"
                              : "Sprawdź sieć"}
                          </button>
                          {networkCheckStatus?.pointId === area.id && !networkCheckStatus.loading ? (
                            <span className="inspection-point-network-status">
                              {networkCheckStatus.found
                                ? `Typ sieci: ${networkCheckStatus.earthing}`
                                : networkCheckStatus.message}
                            </span>
                          ) : null}
                        </p>
                        {revealNext ? (
                          <p className="inspection-point-reveal">
                            <button
                              type="button"
                              className="inspection-point-reveal__link"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRevealedInspectionPoints((prev) => ({ ...prev, [revealNext]: true }));
                                rememberFilledCardSource("inspection", revealNext);
                              }}
                            >
                              {`Dane punktu przegląd ${revealNext}`}
                            </button>
                          </p>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </EditFormSection>

                <EditFormSection
                  title="Kompensacja"
                  follow
                  sectionId="kompensacja"
                  hidden={!!isCalendarOpen}
                  filled={hasVal(
                    formData.selectedPowerCompensationService,
                    formData.reactivePowerCompensationPrice,
                    formData.averageMonthlyReactivePowerCost,
                    formData.compensationInvestmentPaybackMonths,
                    formData.idCompensatorLopi,
                    formData.serialNumberCompensatorLopi,
                    formData.compensationStreet,
                    formData.compensationZipCode,
                    formData.compensationCity,
                    formData.networkMeasurementStartDate,
                    formData.networkMeasurementStopDate,
                    formData.measurementMeterSerialNumber
                  )}
                >
                  <div
                    className={`inspection-point-area compensation-drive-target${selectedDriveTarget === "compensation" ? " is-selected" : ""}${reservationHl && selectedDriveTarget === "compensation" && reservationGapFields && reservationGapFields.length ? " inspection-point-area--reservation-focus" : ""}`}
                    data-point="compensation"
                    onClick={() => rememberFilledCardSource("compensation", 1)}
                    onFocusCapture={() => rememberFilledCardSource("compensation", 1)}
                  >
                    <div className="inspection-point-area__head">
                      <span className="inspection-point-area__badge">K</span>
                      <div className="inspection-point-area__titles">
                        <strong>Kompensacja</strong>
                        <span className="inspection-point-area__hint">
                          {selectedDriveTarget === "compensation"
                            ? "Wybrana — kalendarz, katalog i pliki z danych kompensacji"
                            : "Kliknij, aby brać dane z kompensacji"}
                        </span>
                      </div>
                    </div>
                    <div className="inspection-point-area__grid">
                  <div className="form-group">
                    <label>Usługa kompensacji mocy</label>
                    <select
                      name="selectedPowerCompensationService"
                      value={formData.selectedPowerCompensationService}
                      onChange={handleInputChange}
                    >
                      <option value="">- Wybierz -</option>
                      <option value="Usługa kompensacji mocy">Usługa kompensacji mocy</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Cena usługi kompensacji mocy</label>
                    <input
                      type="text"
                      name="reactivePowerCompensationPrice"
                      value={formData.reactivePowerCompensationPrice}
                      onChange={handleInputChange}
                      placeholder="Cena usługi kompensacji mocy"
                    />
                  </div>
                  <div className="form-group">
                    <label>Średni miesięczny koszt mocy biernej</label>
                    <input
                      type="text"
                      name="averageMonthlyReactivePowerCost"
                      value={formData.averageMonthlyReactivePowerCost}
                      onChange={handleInputChange}
                      placeholder="Średni miesięczny koszt mocy biernej"
                    />
                  </div>
                  <div className="form-group">
                    <label>Okres zwrotu inwestycji kompensacji (miesiące)</label>
                    <input
                      type="text"
                      name="compensationInvestmentPaybackMonths"
                      value={formData.compensationInvestmentPaybackMonths || ""}
                      readOnly
                      placeholder="Wyliczane z ceny usługi i kosztu mocy biernej"
                    />
                  </div>
                  <div className="form-group">
                    <label>ID kompensatora Lopi</label>
                    <input
                      type="text"
                      name="idCompensatorLopi"
                      value={formData.idCompensatorLopi}
                      onChange={handleInputChange}
                      placeholder="ID kompensatora Lopi"
                    />
                  </div>
                  <div className="form-group">
                    <label>Numer seryjny kompensatora Lopi</label>
                    <input
                      type="text"
                      name="serialNumberCompensatorLopi"
                      value={formData.serialNumberCompensatorLopi}
                      onChange={handleInputChange}
                      placeholder="Numer seryjny kompensatora Lopi"
                    />
                  </div>
                  <div className="form-group edit-section__action">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={copyContactAddressToCompensation}
                    >
                      Pobierz dane z kontaktu
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={copyCompensationToMainContact}
                    >
                      Wyślij dane na kartę główną
                    </button>
                  </div>
                  <div className={`form-group${reservationMark(formData.compensationStreet, selectedDriveTarget === "compensation", "compensationStreet")}`}>
                    <label>Ulica i numer kompensacji</label>
                    <input
                      type="text"
                      name="compensationStreet"
                      value={formData.compensationStreet || ""}
                      onChange={handleInputChange}
                      placeholder="Ulica i numer"
                    />
                  </div>
                  <div className={`form-group${reservationMark(formData.compensationZipCode, selectedDriveTarget === "compensation", "compensationZipCode")}`}>
                    <label>Kod pocztowy kompensacji</label>
                    <input
                      type="text"
                      name="compensationZipCode"
                      value={formData.compensationZipCode || ""}
                    onChange={handleInputChange}
                      placeholder="00-000"
                    />
                    <SuggestedZipHint
                      city={formData.compensationCity}
                      street={formData.compensationStreet}
                      zipCode={formData.compensationZipCode}
                      onApply={(zip) =>
                        handleInputChange({ target: { name: "compensationZipCode", value: zip } })
                      }
                    />
                </div>
                <div className={`form-group${reservationMark(formData.compensationCity, selectedDriveTarget === "compensation", "compensationCity")}`}>
                    <label>Miasto kompensacji</label>
                    <input
                      type="text"
                      name="compensationCity"
                      value={formData.compensationCity || ""}
                      onChange={handleInputChange}
                      placeholder="Miasto kompensacji"
                    />
                  </div>
                  <div className="form-group">
                    <label>Data i godzina start pomiaru</label>
                  <input
                    type="datetime-local"
                      step="60"
                      name="networkMeasurementStartDate"
                      value={toDatetimeLocalInputValue(formData.networkMeasurementStartDate)}
                    onChange={handleInputChange}
                  />
                </div>
                  <div className="form-group">
                    <label>Data i godzina stop pomiaru</label>
                    <input
                      type="datetime-local"
                      step="60"
                      name="networkMeasurementStopDate"
                      value={toDatetimeLocalInputValue(formData.networkMeasurementStopDate, true)}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>Licznik serial pomiarowy</label>
                    <select
                      name="measurementMeterSerialNumber"
                      value={formData.measurementMeterSerialNumber || ""}
                      onChange={handleInputChange}
                      disabled={energyDevicesLoading}
                    >
                      <option value="">
                        {energyDevicesLoading ? "Ładowanie liczników…" : "- Wybierz licznik -"}
                      </option>
                      {energyMeterSelectOptions(
                        energyDevices,
                        formData.measurementMeterSerialNumber
                      ).map((opt) => (
                        <option key={opt.serial} value={opt.serial}>
                          {opt.latestLabel
                            ? `${opt.serial} · ost. pomiar ${opt.latestLabel}`
                            : opt.serial}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group edit-section__action">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={saving}
                      onClick={() => handleViewMeasurements(contact.sid)}
                    >
                      {saving ? "Zapisywanie..." : "Zobacz pomiary"}
                    </button>
                  </div>
                  <div className="form-group edit-section__action inspection-point-calendar-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-action-reserve"
                      disabled={creatingReservation}
                      onClick={(e) => {
                        e.stopPropagation();
                        rememberFilledCardSource("compensation", 1);
                        createReservation(contact);
                      }}
                    >
                      {creatingReservation ? "Tworzenie..." : "📆 Zarezerwuj termin"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        rememberFilledCardSource("compensation", 1);
                        openContactFollowPanel(e, "calendar");
                      }}
                    >
                      Pokaż kalendarz
                    </button>
                  </div>
                    </div>
                  </div>
                </EditFormSection>

              </div>

              {/* Szablon maila - ukryj gdy kalendarz otwarty */}
              {!isCalendarOpen && (
                <div className="form-group full-width mail-template-bar">
                  <div className="mail-template-bar__title">Szablon maila</div>
                  <div className="mail-template-bar__row">
                <select
                  className="js-template-select mail-template-bar__select"
                  onChange={(e) => {
                    const sid = String(contact.sid || "");
                    if (!templateSelectsLoaded.has(sid)) {
                      setTemplateSelectsLoaded((prev) => new Set(prev).add(sid));
                    }
                  }}
                >
                  <option value="">— wybierz szablon —</option>
                  {templatesList.length === 0 ? (
                    <option value="" disabled>Ładowanie szablonów...</option>
                  ) : (
                    templatesList.map((t) => (
                      <option key={t.id || t.name} value={t.id || t.name}>
                        {t.name || t.id || "(bez nazwy)"}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary js-send-template-mail-button"
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const select = e.target.parentElement.querySelector(".js-template-select");
                    const templateId = select?.value || "";
                    if (!templateId) {
                      alert("Wybierz szablon maila.");
                      return;
                    }

                    const result = await getTemplateById(templateId);
                    if (!result.ok || !result.template) {
                      alert("Nie udało się pobrać szablonu.");
                      return;
                    }

                    const tpl = result.template;
                    const data = collectMailTemplateData(contact, expandedContactSid === contact.sid ? formData : null, templateId, tpl.name);

                    if (Array.isArray(tpl.required_fields) && tpl.required_fields.length) {
                      const missing = tpl.required_fields.filter((k) => {
                        const v = data && Object.prototype.hasOwnProperty.call(data, k) ? String(data[k] ?? "").trim() : "";
                        return !v;
                      });
                      if (missing.length) {
                        alert("Brak wymaganych danych do szablonu: " + missing.join(", "));
                        return;
                      }
                    }

                    const renderedTo = renderTemplateString(tpl.to || "", data).trim();
                    const renderedSubject = renderTemplateString(tpl.subject || "", data).trim();
                    const renderedHtml = tpl.body_html ? renderTemplateString(tpl.body_html, data) : "";
                    let renderedText = tpl.body_text ? renderTemplateString(tpl.body_text, data) : "";
                    if ((!renderedText || !renderedText.trim()) && renderedHtml && renderedHtml.trim()) {
                      renderedText = htmlToText(renderedHtml);
                    }

                    const subjectDisplay = renderedSubject || "(bez tematu)";
                    const toEmail = renderedTo || contact.email || "";
                    if (!window.confirm(`Czy na pewno wysłać mail do ${toEmail}?\n\nTemat: ${subjectDisplay}`)) {
                      if (
                        isReactivePowerCompensationMail({
                          subject: renderedSubject,
                          templateName: tpl.name,
                          templateId,
                        })
                      ) {
                        await maybeSubscribeToReactivePowerOfferList(contact, {
                          email: toEmail || contact?.email || "",
                          mailWasSent: false,
                        });
                      }
                      openMailCompose({
                        mode: "preview",
                        to: toEmail,
                        subject: renderedSubject,
                        body: (renderedHtml && renderedHtml.trim()) ? renderedHtml : renderedText,
                        contact,
                        templateId,
                        template: tpl,
                      });
                      return;
                    }

                    // Zapytaj o zmianę statusStage i customerStatus (jak w handleSendMail)
                    if (contact?.email) {
                      const currentStage = (contact.field_value_357 || "").trim();
                      if (currentStage !== "Oferta wysłana") {
                        const changeStage = window.confirm(
                          `Obecny statusStage to „${currentStage || "(pusty)"}”. Czy zmienić na Oferta wysłana?`
                        );
                        if (changeStage) {
                          try {
                            await updateContact({
                              onlyStatus: true,
                              email: contact.email,
                              statusStage: "Oferta wysłana",
                              customerStatus: "40% Wysłano maila z ofertą",
                            });
                            setContacts((prev) =>
                              prev.map((c) =>
                                String(c.sid) === String(contact.sid)
                                  ? { ...c, field_value_357: "Oferta wysłana", field_value_115: "40% Wysłano maila z ofertą" }
                                  : c
                              )
                            );
                            if (expandedContactSid === contact.sid) {
                              setFormData((prev) => ({
                                ...prev,
                                statusStage: "Oferta wysłana",
                                customerStatus: "40% Wysłano maila z ofertą",
                              }));
                            }
                          } catch (err) {
                            console.warn("[Wyślij z szablonu] Błąd aktualizacji statusStage:", err);
                          }
                        }
                      }
                    }

                    const sendResult = await sendMail({
                      mode: "new",
                      to: toEmail,
                      subject: renderedSubject,
                      body: renderedText,
                      customer_email: contact.email || "",
                    });

                    if (sendResult.ok) {
                      alert("Mail wysłany ze szablonu.");
                      if (
                        isReactivePowerCompensationMail({
                          subject: renderedSubject,
                          templateName: tpl.name,
                          templateId,
                        })
                      ) {
                        await maybeSubscribeToReactivePowerOfferList(contact, {
                          email: toEmail || contact?.email || "",
                          mailWasSent: true,
                        });
                      }
                      // Odśwież historię maili dla kontaktu
                      await refreshMailThreadForContact(contact);
                    } else {
                      alert(`Błąd wysyłki: ${sendResult.error}`);
                    }
                  }}
                >
                  Wyślij z szablonu
                </button>
                <button
                  type="button"
                  className="btn btn-secondary js-preview-template-mail-button"
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const select = e.target.parentElement.querySelector(".js-template-select");
                    const templateId = select?.value || "";
                    if (!templateId) {
                      alert("Wybierz szablon maila.");
                      return;
                    }

                    const result = await getTemplateById(templateId);
                    if (!result.ok || !result.template) {
                      alert("Nie udało się pobrać szablonu.");
                      return;
                    }

                    const tpl = result.template;
                    const data = collectMailTemplateData(contact, expandedContactSid === contact.sid ? formData : null, templateId, tpl.name);

                    const to = renderTemplateString(tpl.to || "", data);
                    const subject = renderTemplateString(tpl.subject || "", data);
                    const renderedHtml = tpl.body_html ? renderTemplateString(tpl.body_html, data) : "";
                    const renderedText = tpl.body_text ? renderTemplateString(tpl.body_text, data) : "";
                    const body = (renderedHtml && renderedHtml.trim()) ? renderedHtml : renderedText;

                    openMailCompose({
                      mode: "preview",
                      to,
                      subject,
                      body,
                      contact,
                      templateId,
                      template: tpl,
                    });
                  }}
                >
                    Podgląd
                  </button>
                  </div>
                </div>
              )}
              </details>

            {/* Przyciski akcji - zawsze widoczne */}
            <div className="expanded-form-actions">
              <button
                onClick={() => handleSaveFromCard(contact.sid)}
                disabled={saving}
                className={`btn btn-primary${saveBtnLocalStoreMsg && contact.sid === "new" ? " contact-card-save-local-store" : ""}`}
              >
                {saving
                  ? "Zapisywanie..."
                  : saveBtnLocalStoreMsg && contact.sid === "new"
                    ? "Zapisano do local store"
                    : "💾 Zapisz zmiany"}
              </button>
              <button
                onClick={() => handleSendOffer(contact)}
                className="btn btn-primary btn-action-offer"
              >
                📧 Wyślij ofertę przegląd elektryczny netsendo
              </button>
              <button
                type="button"
                className="btn btn-primary btn-action-report"
                disabled={saving}
                onClick={async () => {
                  const saved = await handleSaveFromCard(contact.sid, { skipNavigation: true });
                  if (!saved) return;
                  const dateField = INSPECTION_POINT_SERVICE_FIELD_DEFS.find(
                    (field) => field.canonicalTemplateKey === "electricalInspectionDate1"
                  );
                  const dateKey = dateField.keys[selectedInspectionPoint];
                  const dateFid = dateField.fids[selectedInspectionPoint];
                  const inspectionDate = toDateInputValue(
                    expandedContactSid === contact.sid
                      ? formData[dateKey]
                      : contact[`field_value_${dateFid}`]
                  );
                  if (!inspectionDate) {
                    alert(`Data przeglądu ${selectedInspectionPoint} jest pusta. Wpisz datę, zanim wyślesz raport.`);
                    return;
                  }
                  const elecReportTpl = templatesList.find((t) =>
                    isElectricalReportByIdOrName(t.id, t.name)
                  );
                  const templateId = elecReportTpl ? String(elecReportTpl.id || elecReportTpl.name || "") : "";
                  if (!templateId) {
                    alert("Nie znaleziono szablonu „raport z przeglądu elektrycznego” na liście. Dodaj szablon lub wybierz go ręcznie.");
                    return;
                  }
                  const result = await getTemplateById(templateId);
                  if (!result.ok || !result.template) {
                    alert("Nie udało się pobrać szablonu.");
                    return;
                  }
                    const tpl = result.template;
                    const data = collectMailTemplateData(contact, expandedContactSid === contact.sid ? formData : null, templateId, tpl.name);
                    const to = renderTemplateString(tpl.to || "", data);
                    const subject = renderTemplateString(tpl.subject || "", data);
                    const renderedHtml = tpl.body_html ? renderTemplateString(tpl.body_html, data) : "";
                    const renderedText = tpl.body_text ? renderTemplateString(tpl.body_text, data) : "";
                    const body = (renderedHtml && renderedHtml.trim()) ? renderedHtml : renderedText;
                    openMailCompose({
                      mode: "preview",
                      to,
                      subject,
                      body,
                      contact,
                      templateId,
                      template: tpl,
                    });
                  }}
                >
                {saving
                  ? "Zapisywanie..."
                  : `📄 Wyślij raport z przeglądu ${selectedInspectionPoint}`}
              </button>
              <button
                onClick={() => handleSendMailDataForValuationPowerCompensators(contact)}
                className="btn btn-primary btn-action-valuation"
              >
                📨 Wyślij mail z prośbą o dane do wyceny kompensatora mocy
              </button>
              <button
                type="button"
                className="btn btn-primary btn-action-drive-folder"
                disabled={creatingDriveFolder}
                onClick={() => createInspectionDriveFolder(contact)}
              >
                {creatingDriveFolder
                  ? "Tworzenie folderu..."
                  : "📁 Wyślij pliki"}
              </button>
              <button
                type="button"
                onClick={() => createReservation(contact)}
                disabled={creatingReservation}
                className="btn btn-primary btn-action-reserve"
                style={{
                  backgroundColor: creatingReservation ? "#94a3b8" : undefined,
                }}
              >
                {creatingReservation ? (
                  <>
                    <span
                      style={{
                        display: "inline-block",
                        width: "14px",
                        height: "14px",
                        border: "2px solid #ffffff",
                        borderTop: "2px solid transparent",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                        marginRight: "6px",
                      }}
                    />
                    Tworzenie...
                  </>
                ) : (
                  "📆 Zarezerwuj termin"
                )}
              </button>
              {contact.sid !== "new" ? (
                <button
                  type="button"
                  className={`btn btn-secondary contact-save-to-local${saveBtnLocalStoreMsg ? " contact-card-save-local-store" : ""}`}
                  onClick={() => persistLocalNewContactDraft(formData, {
                    contactSid: contact.sid,
                    onSaveButton: true,
                    force: true,
                  })}
                >
                  {saveBtnLocalStoreMsg ? "Zapisano do local store" : "Zapisz do local store"}
                </button>
              ) : null}
              {contact.sid !== "new" && localNewContactDraft && newContactDraftHasContent(localNewContactDraft) ? (
                <button
                  type="button"
                  className="btn btn-secondary contact-fill-from-local"
                  onClick={() => fillExistingContactFromLocalStore(contact.sid)}
                >
                  Wypełnij inputy z local store
                </button>
              ) : null}
              {contact?.sid && contact.sid !== "new" && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("Czy na pewno usunąć tego subskrybenta?")) return;
                      try {
                        const result = await deleteSubscriber(contact.sid);
                        if (result?.success) {
                          setContacts((prev) => prev.filter((c) => String(c.sid) !== String(contact.sid)));
                          setExpandedContactSid(null);
                          setEditingContact(null);
                          setMessage("Subskrybent został usunięty.");
                          setTimeout(() => setMessage(""), 4000);
                        } else {
                          alert(result?.message || "Nie udało się usunąć subskrybenta.");
                        }
                      } catch (e) {
                        console.error(e);
                        alert("Błąd podczas usuwania: " + (e?.message || "Nieznany błąd"));
                      }
                    }}
                    className="btn btn-secondary btn-action-delete"
                  >
                    🗑 Usuń subskrybenta
                  </button>
                  <div className="mailing-list-remove">
                    <select
                      value={removeFromListMlid}
                      onChange={(e) => setRemoveFromListMlid(e.target.value)}
                      aria-label="Lista mailingowa do usunięcia powiązania"
                      className="mailing-list-remove__select"
                    >
                      <option value="">— wybierz listę —</option>
                      {MAILING_LIST_REMOVE_OPTIONS.map((opt) => (
                        <option key={opt.mlid} value={String(opt.mlid)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={removingFromMailingList}
                      onClick={async () => {
                        const mlid = parseInt(removeFromListMlid, 10);
                        if (!mlid) {
                          alert("Wybierz listę mailingową przed usunięciem.");
                          return;
                        }
                        if (
                          !window.confirm(
                            "Czy na pewno chcesz usunąć tego subskrybenta z wybranej listy mailingowej?"
                          )
                        ) {
                          return;
                        }
                        setRemovingFromMailingList(true);
                        try {
                          const result = await deleteSubscriberFromList(contact.sid, mlid);
                          if (result?.success) {
                            setMessage(
                              (result.message && String(result.message).trim()) ||
                                "Subskrybent został usunięty z listy."
                            );
                            setTimeout(() => setMessage(""), 5000);
                          } else {
                            alert(result?.message || "Nie udało się usunąć subskrybenta z listy.");
                          }
                        } catch (e) {
                          console.error(e);
                          alert("Błąd podczas usuwania z listy: " + (e?.message || "Nieznany błąd"));
                        } finally {
                          setRemovingFromMailingList(false);
                        }
                      }}
                      className="btn btn-secondary mailing-list-remove__btn"
                      style={{
                        backgroundColor: removingFromMailingList ? "#94a3b8" : "#fd7e14",
                        color: "#fff",
                        borderColor: "#f76707",
                      }}
                    >
                      {removingFromMailingList ? "Usuwanie…" : "📋 Usuń z listy mailingowej"}
                    </button>
                  </div>
                </>
              )}
              <button
                onClick={() => {
                  setExpandedContactSid(null);
                  setEditingContact(null);
                  if (contact?.sid === "new") {
                    persistLocalNewContactDraft(formData, { onSaveButton: false, banner: true });
                    setNewContactDraft(null);
                    setFoundRelatedContacts(null);
                  }
                }}
                className="btn btn-secondary"
              >
                Zamknij
              </button>
            </div>
          </div>
          );
        })()}
      </div>
    );
  };

  if (leadsAuthChecking || (leadsAuthConfigured === true && !leadsUnlocked)) {
    if (leadsAuthChecking) {
      return (
        <div className="leads-container leads-password-gate">
          <div className="leads-password-gate__box">
            <p className="leads-password-gate__hint">Sprawdzanie dostępu...</p>
          </div>
        </div>
      );
    }
    return (
      <div className="leads-container leads-password-gate">
        <div className="leads-password-gate__box">
          <h1>Dostęp do Leadów</h1>
          <p className="leads-password-gate__hint">Podaj hasło, aby wejść na stronę.</p>
          <p className="leads-password-gate__hint">
            Właściciel: samo hasło Leadów. Elektryk: e-mail i swoje hasło.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setLeadsPasswordError("");
              const res = await verifyLeadsPassword(leadsPasswordInput, leadsEmailInput);
              if (res.ok) {
                applyCrmLoginResult(res, leadsPasswordInput);
                if (res.user) setCrmUser(res.user);
                setLeadsUnlocked(true);
                setLeadsPasswordInput("");
              } else {
                setLeadsPasswordError(res.error || "Nieprawidłowe hasło.");
              }
            }}
          >
            <input
              type="email"
              value={leadsEmailInput}
              onChange={(e) => setLeadsEmailInput(e.target.value)}
              placeholder="E-mail (elektryk)"
              autoComplete="username"
              className="leads-password-gate__input"
            />
            <input
              type="password"
              value={leadsPasswordInput}
              onChange={(e) => setLeadsPasswordInput(e.target.value)}
              placeholder="Hasło"
              autoFocus
              autoComplete="current-password"
              className="leads-password-gate__input"
            />
            <button type="submit" className="btn btn--primary leads-password-gate__btn">
              Zaloguj
            </button>
          </form>
          {leadsPasswordError && (
            <p className="leads-password-gate__error">{leadsPasswordError}</p>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="leads-container">
        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}
        <div className="loading">Ładowanie...</div>
      </div>
    );
  }

  return (
    <div className="leads-container">
      <header className="leads-header">
        <div className="leads-header__row">
          <div className="leads-header__start">
            <div className="leads-header__add-contact">
              <div className="leads-add-contact-links">
              <a
                href="/crm-react/?page=leads&new=1"
                className="leads-add-contact-link"
              >
                ➕ Dodaj nowy kontakt
              </a>
                <button
                  type="button"
                  className="leads-add-contact-link leads-training-open"
                  onClick={() => setObjectionTrainingOpen(true)}
                >
                  Trening obiekcji
                </button>
                <a
                  href={
                    (() => {
                      const active =
                        (primaryContactSid != null &&
                          contacts.find((c) => String(c.sid) === String(primaryContactSid))) ||
                        null;
                      return buildCentralkaHrefForContact(active) || "/crm-react/?page=centralka";
                    })()
                  }
                  className="leads-add-contact-link"
                >
                  Centralka
                </a>
                <a href="/crm-react/?page=integracje" className="leads-add-contact-link">
                  Integracje
                </a>
                <a href="/crm-react/?page=firma" className="leads-add-contact-link">
                  Firma
                </a>
                {localNewContactDraft && newContactDraftHasContent(localNewContactDraft) && !newContactDraft ? (
                  <span className="leads-add-contact-local-wrap">
                    <button
                      type="button"
                      className="leads-add-contact-link leads-add-contact-local"
                      onClick={restoreNewContactDraftFromLocal}
                    >
                      💾 Dodaj nowy kontakt z local store
                      <span className="leads-add-contact-local__hint">
                        ({newContactDraftPreview(localNewContactDraft)})
                      </span>
                    </button>
                    <button
                      type="button"
                      className="leads-add-contact-local-clear"
                      title="Usuń zapisany szkic"
                      aria-label="Usuń zapisany szkic"
                      onClick={() => {
                        clearNewContactDraftStorage();
                        setLocalNewContactDraft(null);
                      }}
                    >
                      ×
                    </button>
                  </span>
                ) : null}
              </div>
              <div className="leads-verify-email">
                <input
                  type="email"
                  value={verifyEmailInput}
                  onChange={(e) => {
                    setVerifyEmailInput(e.target.value);
                    setVerifyEmailStatus(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleVerifyEmail();
                    }
                  }}
                  placeholder="Adres e-mail"
                  className="leads-verify-email__input"
                  aria-label="Adres e-mail do weryfikacji"
                />
                <input
                  type="tel"
                  value={verifyPhoneInput}
                  onChange={(e) => {
                    setVerifyPhoneInput(e.target.value);
                    setVerifyEmailStatus(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleVerifyEmail();
                    }
                  }}
                  placeholder="Numer telefonu"
                  className="leads-verify-email__input leads-verify-email__input--phone"
                  aria-label="Numer telefonu do weryfikacji"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={verifyNipInput}
                  onChange={(e) => {
                    setVerifyNipInput(e.target.value);
                    setVerifyEmailStatus(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleVerifyEmail();
                    }
                  }}
                  placeholder="NIP"
                  className="leads-verify-email__input leads-verify-email__input--nip"
                  aria-label="NIP do weryfikacji"
                />
                <button
                  type="button"
                  className="btn btn--secondary leads-verify-email__btn"
                  onClick={handleVerifyEmail}
                  disabled={verifyEmailLoading}
                >
                  {verifyEmailLoading ? "Sprawdzam…" : "Zweryfikuj"}
                </button>
              </div>
              {verifyEmailStatus?.found?.length > 0 && (
                <div className="leads-verify-email__result">
                  <p className="leads-verify-email__match">Znaleziono dopasowanie</p>
                  <ul className="leads-verify-email__matches">
                    {verifyEmailStatus.found.map((c) => (
                      <li key={c.sid}>
                        <button
                          type="button"
                          className="leads-verify-email__match-link"
                          onClick={() => {
                            const url = new URL(window.location.href);
                            url.searchParams.set("page", "leads");
                            const mail = (c.email || "").trim();
                            const phone = (c.phone || "").trim();
                            if (mail) {
                              url.searchParams.set("mail", mail);
                              url.searchParams.delete("phone");
                            } else if (phone) {
                              url.searchParams.set("phone", phone);
                              url.searchParams.delete("mail");
                            }
                            if (c.sid) url.searchParams.set("sid", String(c.sid));
                            const nipDigits = normalizeNipDigits(c.field_value_120);
                            if (nipDigits) url.searchParams.set("nip", nipDigits);
                            else url.searchParams.delete("nip");
                            url.searchParams.delete("new");
                            if (c.email) url.searchParams.delete("email");
                            window.location.href = url.toString();
                          }}
                        >
                          {[c.name_first, c.name_last].filter(Boolean).join(" ") || "(bez imienia)"} – {c.email || "–"} – {c.phone || "–"}
                          {c.field_value_120 ? ` – NIP ${c.field_value_120}` : ""}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="leads-header__title-row">
              <h1>Zarządzanie Leadami</h1>
              {emailParam && (
                <p className="subtitle">Subskrybent: {emailParam}</p>
              )}
              {nipParam && (
                <p className="subtitle">NIP: {nipParam}</p>
              )}
            </div>
          </div>
          {leadsAuthConfigured && (
            <div className="leads-header__account">
              {crmUser ? (
                <p className="leads-header__who">
                  {crmUser.name || "Właściciel"}
                  {crmUser.company ? ` · ${crmUser.company}` : ""}
                  <span className="leads-header__who-meta">użytkownik #{crmUser.id}</span>
                </p>
              ) : null}
              <button
                type="button"
                className="leads-header__logout"
                onClick={() => {
                  setLeadsPageUnlocked(false);
                  setLeadsAuthPassword("");
                  setLeadsAuthUser(null);
                  setCrmSessionToken("");
                  setCrmUser(null);
                  setLeadsUnlocked(false);
                }}
              >
                Wyloguj
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Filtry – zwijany panel, stan w localStorage */}
      <section className={`leads-filters ${!filtersPanelOpen ? "leads-filters--collapsed" : ""}`}>
        <div
          className="leads-filters__header"
          onClick={() => {
            setFiltersPanelOpen((prev) => {
              const next = !prev;
              try {
                window.localStorage.setItem("leadsFiltersPanelOpen", JSON.stringify(next));
              } catch (e) {}
              return next;
            });
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFiltersPanelOpen((prev) => {
                const next = !prev;
                try {
                  window.localStorage.setItem("leadsFiltersPanelOpen", JSON.stringify(next));
                } catch (e) {}
                return next;
              });
            }
          }}
          aria-expanded={filtersPanelOpen}
          aria-label={filtersPanelOpen ? "Zwiń panel filtrów" : "Rozwiń panel filtrów"}
        >
          <h2 className="leads-filters__title">
            Filtry i sortowanie
            <span className="leads-filters__chevron" aria-hidden="true">
              {filtersPanelOpen ? " ▼" : " ▶"}
            </span>
          </h2>
          {filtersPanelOpen && (
            <div className="filters-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={loadAllMails}
                disabled={loadingAllMails}
                title="Załaduj maile dla wszystkich kontaktów"
              >
                {loadingAllMails ? "⏳ Ładowanie..." : "📧 Załaduj pocztę"}
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => window.dispatchEvent(new Event("forceReloadReports"))}
                title="Przeładuj raporty zweryfikowane"
              >
                🔄 Odśwież raporty
              </button>
            </div>
          )}
        </div>
        {filtersPanelOpen && (
        <div className="filters-grid">
          <div className="filter-group">
            <label htmlFor="filter-electrical">Usługa elektryczna</label>
            <select
              id="filter-electrical"
              name="electrical"
              value={filterDraft.electrical}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, electrical: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="with">Tylko z usługą elektryczną</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-powerComp">Usługa kompensacji mocy</label>
            <select
              id="filter-powerComp"
              name="powerComp"
              value={filterDraft.powerComp}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, powerComp: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="with">Tylko z kompensacją mocy</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-cashless">Usługa płatności bezgotówkowe</label>
            <select
              id="filter-cashless"
              name="cashless"
              value={filterDraft.cashless ?? "all"}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, cashless: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="with">Tylko z płatnościami bezgotówkowymi</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-offerStatus">Status wysłania oferty</label>
            <select
              id="filter-offerStatus"
              name="offerStatus"
              value={filterDraft.offerStatus}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, offerStatus: e.target.value }))
              }
            >
              <option value="">Wszyscy</option>
              <option value="Oferta w trakcie przygotowywania">
                Oferta w trakcie przygotowywania
              </option>
              <option value="Oferta przygotowana do wysłania">
                Oferta przygotowana do wysłania
              </option>
              <option value="Ofertę wysłano">Ofertę wysłano</option>
              <option value="Nie wysyłaj oferty">Nie wysyłaj oferty</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-statusStage">Etap (statusStage)</label>
            <select
              id="filter-statusStage"
              name="statusStage"
              value={filterDraft.statusStage}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, statusStage: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="Nowy">Nowy</option>
              <option value="Brak kontaktu">Brak kontaktu</option>
              <option value="Niekwalifikowany">Niekwalifikowany</option>
    
              <option value="Czekanie na dokumenty">Czekanie na dokumenty</option>
              <option value="Dokumenty otrzymane">Dokumenty otrzymane</option>
              <option value="Dokumenty zweryfikowane">Dokumenty zweryfikowane</option>
              <option value="Oferta w przygotowaniu">Oferta w przygotowaniu</option>
              <option value="Do umówienia spotkanie">Do umówienia spotkanie</option>
              <option value="Umówiona rozmowa telefoniczna">Umówiona rozmowa telefoniczna</option>
              <option value="Spotkanie umówione">Spotkanie umówione</option>
              <option value="Oferta wysłana">Oferta wysłana</option>
              <option value="Decyzja">Decyzja</option>
              <option value="Wygrany">Wygrany</option>
              <option value="Przegrany">Przegrany</option>
              <option value="Klient podał inny mail">Klient podał inny mail</option>
              <option value="Przekazano lead partnerowi">Przekazano lead partnerowi</option>
              <option value="Partner biznesowy">Partner biznesowy</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-hasAttachments">Załączniki w mailu</label>
            <select
              id="filter-hasAttachments"
              name="hasAttachments"
              value={filterDraft.hasAttachments}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, hasAttachments: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="with">Tylko z załącznikami w mailach</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-verifiedReports">Raporty zweryfikowano</label>
            <select
              id="filter-verifiedReports"
              name="verifiedReports"
              value={filterDraft.verifiedReports ?? "all"}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, verifiedReports: e.target.value }))
              }
            >
              <option value="all">Wszyscy</option>
              <option value="with">Tylko z raportami zweryfikowanymi</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-sortBy">Sortowanie</label>
            <select
              id="filter-sortBy"
              name="sortBy"
              value={filterDraft.sortBy}
              onChange={(e) =>
                setFilterDraft((f) => ({ ...f, sortBy: e.target.value }))
              }
            >
              <option value="sid_desc">
                SID: najnowsze → najstarsze (domyślnie)
              </option>
              <option value="date_desc">
                Data kontaktu: najnowsze → najstarsze
              </option>
              <option value="date_asc">
                Data kontaktu: najstarsze → najnowsze
              </option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-limit">Kontaktów na stronę</label>
            <select
              id="filter-limit"
              name="limit"
              value={String(clampPageSize(filterDraft.limit))}
              onChange={(e) =>
                setFilterDraft((f) => ({
                  ...f,
                  limit: clampPageSize(e.target.value),
                }))
              }
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="30">30</option>
              <option value="40">40</option>
              <option value="50">50</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-searchQuery">Wyszukiwanie po treści</label>
            <input
              id="filter-searchQuery"
              name="searchQuery"
              type="text"
              placeholder="Imię, nazwisko — wystarczy zbliżona pisownia"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyDraftFilters();
                }
              }}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filter-dateFilter">Data kontaktu do</label>
            <input
              id="filter-dateFilter"
              name="dateFilter"
              type="date"
              value={filterDraft.dateFilter}
              onChange={(e) =>
                setFilterDraft((f) => ({
                  ...f,
                  dateFilter: e.target.value,
                }))
              }
            />
            {filterDraft.dateFilter && (
              <button
                type="button"
                className="btn btn--ghost btn--inline"
                onClick={() => {
                  const today = new Date();
                  const year = today.getFullYear();
                  const month = String(today.getMonth() + 1).padStart(2, "0");
                  const day = String(today.getDate()).padStart(2, "0");
                  const todayString = `${year}-${month}-${day}`;
                  setFilterDraft((f) => ({
                    ...f,
                    dateFilter: todayString,
                  }));
                }}
              >
                Wyczyść
              </button>
            )}
            <button
              type="button"
              className="btn btn--primary"
              style={{ marginLeft: "8px" }}
              onClick={applyDraftFilters}
              title="Zastosuj filtry i załaduj listę kontaktów"
            >
              Załaduj
            </button>
          </div>
        </div>
        )}
      </section>

      {/* Panel debugowania get_contacts (widoczny gdy w URL jest ?debug=1) */}
      {params.get("debug") === "1" && leadsDebugInfo && (
        <section className="section" style={{ marginTop: "0.75rem", marginBottom: "1rem", background: "#1a1a2e", color: "#e0e0e0", padding: "12px 16px", borderRadius: "8px", fontSize: "0.85rem" }}>
          <div style={{ fontWeight: 600, marginBottom: "8px" }}>🔍 Debug get_contacts.php</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 16px", fontFamily: "monospace" }}>
            <span>Parametry GET:</span>
            <span>{JSON.stringify(leadsDebugInfo.get_params || {}, null, 0)}</span>
            <span>Warunki HAVING:</span>
            <span>{leadsDebugInfo.having_count ?? "—"}</span>
            <span>limit_other:</span>
            <span>{leadsDebugInfo.limit_other ?? "—"}</span>
            <span>Primary (z email w URL):</span>
            <span>{leadsDebugInfo.primary_count ?? "—"}</span>
            <span>Pozostali (zapytanie z filtrami):</span>
            <span>{leadsDebugInfo.others_count ?? "—"}</span>
            <span>Łącznie kontaktów:</span>
            <span><strong>{leadsDebugInfo.total_contacts ?? "—"}</strong></span>
          </div>
          <div style={{ marginTop: "8px", fontSize: "0.8rem", opacity: 0.9 }}>Szczegóły także w konsoli przeglądarki (F12) oraz w logu PHP (error_log) na serwerze.</div>
        </section>
      )}

      {/* Sekcja zarządzania szablonami maili */}
      <section className="section section--mail mail-panel mail-template-admin leads-filters-sibling" style={{ marginTop: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <div className="section__span" style={{ fontWeight: 600, fontSize: "0.95rem" }}>Szablony maili</div>
          <button
            type="button"
            className="btn btn--secondary mail-btn"
            onClick={() => setTemplateAdminOpen(!templateAdminOpen)}
          >
            {templateAdminOpen ? "Ukryj" : "Edytuj"}
          </button>
        </div>

        {templateAdminOpen && (
          <div style={{ marginTop: "15px" }}>
            <div style={{ display: "flex", gap: "10px", marginBottom: "15px", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontWeight: 600 }}>Wybierz szablon:</span>
              <select
                className="js-template-admin-select mail-template-admin-select"
                value={templateAdminData.selectedId || ""}
                onChange={async (e) => {
                  const id = e.target.value;
                  if (!id) {
                    setTemplateAdminData({
                      id: "",
                      name: "",
                      to: "{{email}}",
                      subject: "",
                      body_text: "",
                      body_html: "",
                      cc: "",
                      bcc: "",
                      useHtml: false,
                      selectedId: "",
                    });
                    return;
                  }
                  const result = await getTemplateById(id);
                  if (result.ok && result.template) {
                    const tpl = result.template;
                    setTemplateAdminData({
                      id: tpl.id || "",
                      name: tpl.name || "",
                      to: tpl.to || "{{email}}",
                      subject: tpl.subject || "",
                      body_text: tpl.body_text || "",
                      body_html: tpl.body_html || "",
                      cc: Array.isArray(tpl.cc) ? tpl.cc.join(", ") : "",
                      bcc: Array.isArray(tpl.bcc) ? tpl.bcc.join(", ") : "",
                      useHtml: Boolean(tpl.body_html && String(tpl.body_html).trim()),
                      selectedId: id,
                    });
                  }
                }}
              >
                <option value="">— wybierz —</option>
                {templatesList.map((t) => {
                  const templateId = String(t.id || t.name || "");
                  const templateName = String(t.name || t.id || "(bez nazwy)");
                  if (!templateId) return null;
                  return (
                    <option key={templateId} value={templateId}>
                      {templateName}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                className="mail-btn"
                onClick={() => {
                  setTemplateAdminData({
                    id: "",
                    name: "",
                    to: "{{email}}",
                    subject: "",
                    body_text: "",
                    body_html: "",
                    cc: "",
                    bcc: "",
                    useHtml: false,
                    selectedId: "",
                  });
                }}
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                }}
              >
                Nowy
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>ID:</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.id}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, id: e.target.value }))}
                  placeholder="np. offer_electrical_inspection"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>Nazwa:</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.name}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Nazwa w CRM"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>DO (to):</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.to}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, to: e.target.value }))}
                  placeholder="{{email}}"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>CC (po przecinku):</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.cc}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, cc: e.target.value }))}
                  placeholder="a@b.pl, c@d.pl"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>BCC (po przecinku):</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.bcc}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, bcc: e.target.value }))}
                  placeholder="kopia@b.pl"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px" }}>Temat:</label>
                <input
                  type="text"
                  className="mail-template-admin-input"
                  value={templateAdminData.subject}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, subject: e.target.value }))}
                  placeholder="Temat {{nameFirst}}"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px", paddingTop: "8px" }}>Treść (TEXT):</label>
                <textarea
                  className="mail-template-admin-textarea"
                  value={templateAdminData.body_text}
                  onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, body_text: e.target.value }))}
                  placeholder="Wersja tekstowa..."
                  rows={10}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="mail-template-admin-label" style={{ minWidth: "100px" }}>
                  <input
                    type="checkbox"
                    checked={templateAdminData.useHtml}
                    onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, useHtml: e.target.checked }))}
                    style={{ marginRight: "8px" }}
                  />
                  Użyj HTML (opcjonalnie)
                </label>
              </div>

              <div className="mail-template-admin-vars" style={{ marginTop: "12px", padding: "10px 12px", background: "#f0f4f8", borderRadius: "6px", fontSize: "13px", color: "#1a1a1a" }}>
                <div style={{ fontWeight: 600, marginBottom: "6px", color: "#1a1a1a" }}>Zmienne do użycia w mailu (DO, Temat, Treść):</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", color: "#1a1a1a" }}>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="email kontaktu">{"{{email}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="imię">{"{{nameFirst}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="telefon">{"{{phone}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto">{"{{city}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica i nr">{"{{streetBuildingNumber}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod pocztowy">{"{{zipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwa firmy">{"{{companyName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica i numer firmy">{"{{companyStreet}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod pocztowy firmy">{"{{companyZipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto firmy">{"{{companyCity}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica i numer kompensacji">{"{{compensationStreet}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod pocztowy kompensacji">{"{{compensationZipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto kompensacji">{"{{compensationCity}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="data i godzina start pomiaru">{"{{networkMeasurementStartDate}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="data i godzina stop pomiaru">{"{{networkMeasurementStopDate}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="licznik serial pomiarowy">{"{{measurementMeterSerialNumber}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="cena przeglądu">{"{{priceForElectricalInspection}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="data przeglądu elektrycznego 1">{"{{electricalInspectionDate1}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwa punktu przeglądu">{"{{inspectionPointName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica i numer punktu przeglądu">{"{{inspectionPointStreet}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod pocztowy punktu przeglądu">{"{{inspectionPointZipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto punktu przeglądu">{"{{inspectionPointCity}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="imię punktu 1">{"{{inspectionPointFirstName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwisko punktu 1">{"{{inspectionPointLastName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="telefon punktu 1">{"{{inspectionPointPhone}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="email punktu 1">{"{{inspectionPointEmail}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwisko punktu 2">{"{{inspectionPoint2LastName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="telefon punktu 2">{"{{inspectionPoint2Phone}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwa punktu 3">{"{{inspectionPoint3Name}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica punktu 3">{"{{inspectionPoint3Street}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod punktu 3">{"{{inspectionPoint3ZipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto punktu 3">{"{{inspectionPoint3City}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="imię punktu 3">{"{{inspectionPoint3FirstName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="email punktu 2">{"{{inspectionPoint2Email}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwa punktu 3">{"{{inspectionPoint3Name}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ulica punktu 3">{"{{inspectionPoint3Street}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="kod punktu 3">{"{{inspectionPoint3ZipCode}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="miasto punktu 3">{"{{inspectionPoint3City}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="imię punktu 3">{"{{inspectionPoint3FirstName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nazwisko punktu 3">{"{{inspectionPoint3LastName}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="telefon punktu 3">{"{{inspectionPoint3Phone}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="email punktu 3">{"{{inspectionPoint3Email}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="cena przeglądu 3">{"{{inspectionPoint3PriceForElectricalInspection}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="cena usługi kompensacji mocy">{"{{reactivePowerCompensationPrice}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="średni miesięczny koszt mocy biernej">{"{{averageMonthlyReactivePowerCost}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="okres zwrotu inwestycji kompensacji w miesiącach">{"{{compensationInvestmentPaybackMonths}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="koszt mocy biernej × 12">{"{{yearlyReactivePowerCost}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="cena usługi / miesięczny koszt mocy biernej">{"{{investmentPaybackMonths}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="ID kompensatora Lopi">{"{{idCompensatorLopi}}"}</code>
                  <code style={{ color: "#1a1a1a", background: "#e2e8f0", padding: "2px 6px", borderRadius: "4px" }} title="nr seryjny kompensatora Lopi">{"{{serialNumberCompensatorLopi}}"}</code>
                </div>
              </div>

              {templateAdminData.useHtml && (
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <label className="mail-template-admin-label" style={{ fontWeight: 600, minWidth: "100px", paddingTop: "8px" }}>Treść (HTML):</label>
                  <textarea
                    className="mail-template-admin-textarea"
                    value={templateAdminData.body_html}
                    onChange={(e) => setTemplateAdminData((prev) => ({ ...prev, body_html: e.target.value }))}
                    placeholder="<p>Wersja HTML...</p>"
                    rows={10}
                  />
                </div>
              )}

              <div style={{ marginTop: "10px" }}>
                <button
                  type="button"
                  className="mail-btn primary"
                  onClick={async () => {
                    const id = (templateAdminData.id || "").trim();
                    if (!id) {
                      alert("ID szablonu jest wymagane.");
                      return;
                    }
                    if (!/^[a-zA-Z0-9_\-]+$/.test(id)) {
                      alert("ID może zawierać tylko: a-z A-Z 0-9 _ -");
                      return;
                    }

                    setTemplateAdminSaving(true);
                    try {
                      const parseCsvEmails = (csv) => {
                        return String(csv || "")
                          .split(",")
                          .map((x) => x.trim())
                          .filter(Boolean);
                      };

                      const template = {
                        id,
                        name: (templateAdminData.name || "").trim() || id,
                        to: (templateAdminData.to || "").trim(),
                        subject: templateAdminData.subject || "",
                        body_text: templateAdminData.body_text || "",
                        cc: parseCsvEmails(templateAdminData.cc),
                        bcc: parseCsvEmails(templateAdminData.bcc),
                      };

                      if (templateAdminData.useHtml) {
                        template.body_html = templateAdminData.body_html || "";
                      }

                      const result = await saveTemplate(template);
                      if (!result.ok) {
                        alert("Błąd zapisu szablonu: " + (result.error || "nieznany błąd"));
                        return;
                      }

                      // Odśwież listę szablonów
                      const templatesResult = await getTemplatesList();
                      if (templatesResult.ok) {
                        setTemplatesList(templatesResult.templates || []);
                      }

                      alert("Zapisano szablon: " + id);
                    } catch (error) {
                      console.error("Błąd zapisu szablonu:", error);
                      alert("Błąd zapisu szablonu: " + (error?.message || "nieznany błąd"));
                    } finally {
                      setTemplateAdminSaving(false);
                    }
                  }}
                  disabled={templateAdminSaving}
                >
                  {templateAdminSaving ? "Zapisywanie..." : "Zapisz szablon"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Kalendarz */}
      <details 
        className="calendar-section" 
        open={calendarOpen}
        style={{ marginBottom: '20px', border: '1px solid #ccc', borderRadius: '4px' }}
        id="calendar-section"
      >
        <summary 
          style={{ padding: '10px', cursor: 'pointer', fontWeight: 'bold', backgroundColor: '#f5f5f5' }}
          onClick={() => setCalendarOpen(!calendarOpen)}
        >
          KALENDARZ
        </summary>
        <div style={{ padding: '10px' }}>
          <iframe
            src="https://calendar.google.com/calendar/embed?height=600&wkst=2&ctz=Europe%2FWarsaw&bgcolor=%23ffffff&showPrint=0&mode=WEEK&src=a29ybmVsaXVzei5yZHVjaEBnbWFpbC5jb20&color=%23039BE5"
            style={{ width: '100%', height: '600px', border: 'solid 1px #777' }}
            frameBorder="0"
            scrolling="no"
            title="Kalendarz Google"
            onError={(e) => {
              console.warn('Błąd ładowania kalendarza Google - może wymagać logowania:', e);
            }}
          ></iframe>
          <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
            Uwaga: Kalendarz Google może wymagać logowania. Jeśli widzisz błąd 401, zaloguj się do konta Google.
          </p>
        </div>
      </details>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      {/* Statystyki etapów */}      
      {statusStageStats.total > 0 && (
        <section
          className="section"
          style={{
            marginTop: "1rem",
            marginBottom: "1rem",
            background: "#0b1220",
            color: "#e5e7eb",
            padding: "12px 16px",
            borderRadius: "10px",
            border: "1px solid rgba(148, 163, 184, 0.25)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setStatsPanelOpen((prev) => {
                const next = !prev;
                try {
                  window.localStorage.setItem("leadsStatsPanelOpen", JSON.stringify(next));
                } catch (e) {}
                return next;
              });
            }}
            aria-expanded={statsPanelOpen}
            aria-label={statsPanelOpen ? "Zwiń statystyki etapów" : "Rozwiń statystyki etapów"}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: "12px",
              flexWrap: "wrap",
              background: "transparent",
              border: "none",
              color: "inherit",
              padding: 0,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap" }}>
              <div style={{ fontWeight: 700 }}>Statystyki (Etap)</div>
              <div style={{ fontSize: "12px", opacity: 0.85 }}>{statsPanelOpen ? "▼" : "▶"}</div>
            </div>
            <div style={{ fontSize: "12px", opacity: 0.9 }}>
              Łącznie: {statusStageStats.total}
              {stageStatsLoading ? " …" : ""}
              {statusStageStats.source === "all" ? (
                <span style={{ opacity: 0.75 }}> (wszystkie dopasowania filtrów)</span>
              ) : (
                <span style={{ opacity: 0.75 }}> (tylko załadowane)</span>
              )}
            </div>
          </button>

          {statsPanelOpen && (
            <>
              <div style={{ marginTop: "12px" }}>
                <div style={{ fontSize: "12px", opacity: 0.9, marginBottom: "8px" }}>Wykres słupkowy (Etap)</div>
                {(() => {
                  const maxCount = Math.max(1, ...statusStageStats.rows.map((r) => r.count));
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {statusStageStats.rows.map((r) => {
                        const barWidth = Math.max(2, Math.round((r.count / maxCount) * 100));
                        return (
                          <div key={`bar-${r.stage}`} style={{ display: "grid", gridTemplateColumns: "170px 1fr 70px", gap: "8px", alignItems: "center" }}>
                            <div style={{ fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={r.stage}>
                              {r.stage}
                            </div>
                            <div
                              style={{
                                height: "12px",
                                background: "rgba(148, 163, 184, 0.2)",
                                borderRadius: "999px",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${barWidth}%`,
                                  height: "100%",
                                  background: "linear-gradient(90deg, #38bdf8 0%, #3b82f6 100%)",
                                  borderRadius: "999px",
                                }}
                                title={`${r.stage}: ${r.count} (${r.percent}%)`}
                              />
                            </div>
                            <div style={{ fontSize: "12px", textAlign: "right", opacity: 0.95 }}>{r.count} | {r.percent}%</div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </>
          )}
        </section>
      )}

      <section className={`today-attention ${todayHitsOpen ? "" : "today-attention--collapsed"}`} aria-label="Ważne na dziś">
        <button
          type="button"
          className="today-attention__header"
          onClick={() => {
            setTodayHitsOpen((prev) => {
              const next = !prev;
              try {
                window.localStorage.setItem("leadsTodayAttentionOpen", JSON.stringify(next));
              } catch (e) {}
              return next;
            });
          }}
          aria-expanded={todayHitsOpen}
          aria-label={todayHitsOpen ? "Zwiń Ważne na dziś" : "Rozwiń Ważne na dziś"}
        >
          <h2>
            Ważne na dziś
            {todayHitsBusy ? "…" : ` (${todayHits.length})`}
            <span className="today-attention__chevron" aria-hidden="true">
              {todayHitsOpen ? " ▼" : " ▶"}
            </span>
          </h2>
        </button>
        {todayHitsOpen ? (
        todayHits.length === 0 && !todayHitsBusy ? (
          <p className="today-attention__empty">
            Brak: umówiona rozmowa telefoniczna albo oferta w przygotowaniu (data od dziś wstecz).
          </p>
        ) : (
          <>
            <ul className="today-attention__list">
              {todayHits
                .slice(todayHitsPage * TODAY_HITS_PAGE_SIZE, todayHitsPage * TODAY_HITS_PAGE_SIZE + TODAY_HITS_PAGE_SIZE)
                .map((hit) => (
                <li key={hit.sid || hit.email || hit.phone || hit.name}>
                  <button type="button" className="today-attention__hit" onClick={() => openTodayHit(hit)}>
                    <strong>{hit.name || hit.phone || hit.email || "Kontakt"}</strong>
                    {hit.date ? <span> · {hit.date}</span> : null}
                    {hit.city ? <span> · {hit.city}</span> : null}
                    {hit.phone ? <span> · {hit.phone}</span> : null}
                    {!hit.phone && hit.email ? <span> · {hit.email}</span> : null}
                    <em>{(hit.reasons && hit.reasons[0]) || ""}</em>
                  </button>
                </li>
              ))}
            </ul>
            {todayHits.length > TODAY_HITS_PAGE_SIZE ? (
              <div className="today-attention__pager">
                <button
                  type="button"
                  className="today-attention__arrow"
                  disabled={todayHitsPage <= 0}
                  onClick={() => setTodayHitsPage((p) => Math.max(0, p - 1))}
                  aria-label="Poprzednie 10"
                >
                  ←
                </button>
                <span>
                  {todayHitsPage * TODAY_HITS_PAGE_SIZE + 1}–
                  {Math.min(todayHits.length, (todayHitsPage + 1) * TODAY_HITS_PAGE_SIZE)}
                  {" z "}
                  {todayHits.length}
                </span>
                <button
                  type="button"
                  className="today-attention__arrow"
                  disabled={(todayHitsPage + 1) * TODAY_HITS_PAGE_SIZE >= todayHits.length}
                  onClick={() => setTodayHitsPage((p) => p + 1)}
                  aria-label="Następne 10"
                >
                  →
                </button>
                {(todayHitsPage + 1) * TODAY_HITS_PAGE_SIZE < todayHits.length ? (
                  <button
                    type="button"
                    className="today-attention__more"
                    onClick={() => setTodayHitsPage((p) => p + 1)}
                  >
                    Więcej
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        )
        ) : null}
      </section>

      {/* Lista kontaktów */}
      {(visibleContacts.length > 0 || newContactDraft) && (
        <section className="contacts-list">
          <h2>Kontakty ({visibleContacts.length + (newContactDraft ? 1 : 0)})</h2>
          
          {/* Nowy kontakt z URL – dane w inputach, użytkownik decyduje czy zapisać */}
          {newContactDraft && (
            <div ref={newContactDraftRef} className="expanded-contact-container" style={{ marginBottom: "16px" }}>
              <p style={{ marginBottom: "8px", color: "#94a3b8", fontSize: "13px" }}>
                Nowy kontakt – uzupełnij dane i kliknij „Zapisz zmiany”, aby wyszukać lub dodać
              </p>
              {renderContactCard(newContactDraft, -1, true, true)}
              {foundRelatedContacts && foundRelatedContacts.length > 0 && (
                <div style={{ marginTop: "12px", padding: "12px", background: "#f0f9ff", borderRadius: "8px", border: "1px solid #bae6fd" }}>
                  <p style={{ marginBottom: "8px", fontWeight: 600, color: "#0369a1" }}>
                    {(() => {
                      const e = (formData.email ?? "").trim();
                      const p = (formData.phone ?? "").trim();
                      const byWhat = e && p ? "po adresie e-mail i numerze telefonu" : e ? "po adresie e-mail" : "po numerze telefonu";
                      return `Znaleziono dopasowania: ${foundRelatedContacts.length} powiązany(ch) kontakt(ów) ${byWhat}. Wybierz kontakt z listy poniżej lub wpisz inne dane, aby dodać nowy.`;
                    })()}
                  </p>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {foundRelatedContacts.map((c) => (
                      <li key={c.sid} style={{ marginBottom: "6px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            const url = new URL(window.location.href);
                            url.searchParams.set("page", "leads");
                            url.searchParams.set("mail", (c.email || "").trim());
                            url.searchParams.delete("phone");
                            if (c.sid) url.searchParams.set("sid", String(c.sid));
                            const nipDigits = normalizeNipDigits(c.field_value_120);
                            if (nipDigits) url.searchParams.set("nip", nipDigits);
                            else url.searchParams.delete("nip");
                            url.searchParams.delete("new");
                            if (c.email) url.searchParams.delete("email");
                            window.location.href = url.toString();
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            padding: "6px 0",
                            cursor: "pointer",
                            textAlign: "left",
                            color: "#0284c7",
                            textDecoration: "underline",
                            fontSize: "14px",
                          }}
                        >
                          {[c.name_first, c.name_last].filter(Boolean).join(" ") || "(bez imienia)"} – {c.email || "–"} – {c.phone || "–"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          
          {/* Kontakt z mailem w URL - zawsze na górze w pełnej szerokości */}
          {primaryContactSid && (() => {
            // Szukaj kontaktu z URL w pełnej liście kontaktów,
            // niezależnie od aktywnych filtrów – zawsze ma być na górze.
            const primaryContact = contacts.find(c => c.sid === primaryContactSid);
            if (!primaryContact) return null;
            
            const isExpanded = expandedContactSid === primaryContactSid;
            return (
              <div key={`primary-${primaryContactSid}`} className="expanded-contact-container" style={{ marginBottom: '16px' }}>
                {renderContactCard(primaryContact, 0, isExpanded, true)}
              </div>
            );
          })()}

          {/* Pozostałe kontakty: otwarty ma ten sam pełny rząd co pierwszy, reszta w siatce */}
          {(() => {
            const rest = visibleContacts.filter((contact) => contact.sid !== primaryContactSid);
            const nodes = [];
            let batch = [];
            const flushBatch = (key) => {
              if (!batch.length) return;
              const items = batch;
              batch = [];
              nodes.push(
                <div className="contacts-grid" key={key}>
                  {items.map(({ contact, idx }) => renderContactCard(contact, idx, false, false))}
                </div>
              );
            };
            rest.forEach((contact, idx) => {
              const isExpanded = expandedContactSid === contact.sid;
              if (isExpanded) {
                flushBatch(`grid-before-${String(contact.sid || idx)}`);
                nodes.push(
                  <div
                    key={`expanded-${String(contact.sid || idx)}`}
                    className="expanded-contact-container"
                  >
                    {renderContactCard(contact, idx, true, true)}
                  </div>
                );
                return;
              }
              batch.push({ contact, idx });
            });
            flushBatch("grid-rest");
            return nodes;
          })()}
          {hasMoreContacts && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 16, marginBottom: 8 }}>
              <button
                type="button"
                className="btn"
                disabled={loadingMore || loading}
                onClick={() => loadContacts({ append: true })}
              >
                {loadingMore ? "Ładowanie…" : "Załaduj więcej kontaktów"}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Mail Compose Modal */}
      {mailCompose && (
        <div
          className="mail-compose-backdrop"
        >
          <div className="mail-compose" role="dialog" aria-modal="true">
            <h3 className="js-compose-title">
              {mailCompose.mode === "preview"
                ? "Podgląd szablonu maila"
                : mailCompose.mode === "forward"
                ? "Przekaż dalej"
                : mailCompose.mode === "reply"
                ? "Odpowiedz"
                : "Nowa wiadomość"}
            </h3>

            <div className="row">
              <label>Do</label>
              <input
                type="text"
                className="js-compose-to"
                placeholder="adres@domena.pl"
                value={mailCompose.to}
                onChange={(e) =>
                  setMailCompose((prev) => ({ ...prev, to: e.target.value }))
                }
              />
            </div>

            <div className="row">
              <label>DW</label>
              <input
                type="text"
                className="js-compose-cc"
                placeholder="adres@domena.pl, kolejny@…"
                value={mailCompose.cc || ""}
                onChange={(e) =>
                  setMailCompose((prev) => ({ ...prev, cc: e.target.value }))
                }
              />
            </div>

            <div className="row">
              <label>UDW</label>
              <input
                type="text"
                className="js-compose-bcc"
                placeholder="adres@domena.pl, kolejny@…"
                value={mailCompose.bcc || ""}
                onChange={(e) =>
                  setMailCompose((prev) => ({ ...prev, bcc: e.target.value }))
                }
              />
            </div>

            <div className="row">
              <label>Temat</label>
              <input
                type="text"
                className="js-compose-subject"
                placeholder="Temat"
                value={mailCompose.subject}
                onChange={(e) =>
                  setMailCompose((prev) => ({ ...prev, subject: e.target.value }))
                }
              />
            </div>

            {mailCompose.mode === "new" && (
              <div className="row mail-compose__row">
                <label>Szablon</label>
                <div className="mail-compose__template-wrap">
                  <select
                    className="js-compose-template mail-compose__template-select"
                    value={mailCompose.templateId || ""}
                    onChange={(e) =>
                      setMailCompose((prev) => ({ ...prev, templateId: e.target.value }))
                    }
                  >
                    <option value="">— wybierz szablon —</option>
                    {templatesList.length === 0 ? (
                      <option value="" disabled>Brak szablonów</option>
                    ) : (
                      templatesList.map((t) => {
                        const templateId = String(t.id || t.name || "");
                        const templateName = String(t.name || t.id || "(bez nazwy)");
                        if (!templateId) return null;
                        return (
                          <option key={templateId} value={templateId}>
                            {templateName}
                          </option>
                        );
                      }).filter(Boolean)
                    )}
                  </select>
                  <button
                    type="button"
                    className="mail-btn js-compose-apply-template"
                    title="Załaduj szablon do pól Do/Temat/Treść"
                    onClick={handleApplyTemplate}
                    disabled={aiDrafting}
                  >
                    Załaduj
                  </button>
                  {mailCompose.template && (
                    <button
                      type="button"
                      className="mail-btn mail-btn--ai js-compose-ai-draft"
                      title="Zredaguj treść na podstawie transkrypcji i maili subskrybenta"
                      onClick={handleDraftMailWithAi}
                      disabled={aiDrafting}
                    >
                      {aiDrafting ? "Redaguję…" : "Zredaguj za pomocą AI"}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="row mail-compose__row--editor">
              <label>Treść</label>
              <MailComposeEditor
                className="mail-compose__editor"
                value={mailCompose.body}
                onChange={(html) =>
                  setMailCompose((prev) => ({ ...prev, body: html }))
                }
              />
            </div>

            <div className="row">
              <label>Załączniki</label>
              <div className="mail-compose__attachments-wrap">
                <input
                  type="file"
                  className="js-compose-attachments"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setMailCompose((prev) => ({ ...prev, files }));
                  }}
                />
                <div className="js-compose-attachments-list mail-compose__attachments-list">
                  {mailCompose.files && mailCompose.files.length > 0 && (
                    <div>
                      {mailCompose.files.map((f, idx) => (
                        <div key={idx} className="mail-compose__attachment">
                          {f.name} ({Math.round((f.size || 0) / 1024)} KB)
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="actions">
              <button
                type="button"
                className="mail-btn js-compose-cancel"
                onClick={closeMailCompose}
                disabled={aiDrafting}
              >
                {mailCompose.mode === "preview" ? "Zamknij" : "Anuluj"}
              </button>
              {mailCompose.templateId && mailCompose.template && (
                <button
                  type="button"
                  className="mail-btn js-compose-save-template"
                  onClick={handleSaveTemplateFromCompose}
                  disabled={templatePreviewSaving || aiDrafting}
                >
                  {templatePreviewSaving ? "Zapisywanie..." : "Zapisz do szablonu"}
                </button>
              )}
              <button
                type="button"
                className="mail-btn primary js-compose-send"
                onClick={handleSendMail}
                disabled={aiDrafting}
              >
                Wyślij
              </button>
            </div>
          </div>
        </div>
      )}
      {driveFilesModal && (
        <div className="mail-compose-backdrop">
          <div className="mail-compose drive-files-modal" role="dialog" aria-modal="true">
            <h3>
              {driveFilesModal.kind === "compensation"
                ? "Wyślij pliki do kompensacji"
                : "Wyślij pliki do Przeglądy"}
            </h3>
            <p className="drive-files-modal__folder">
              {driveFilesModal.areaTitle ? `${driveFilesModal.areaTitle} — ` : ""}
              {driveFilesModal.created ? "utworzono folder: " : "folder już istnieje: "}
              {driveFilesModal.folderLink ? (
                <a href={driveFilesModal.folderLink} target="_blank" rel="noopener noreferrer">
                  {driveFilesModal.folderName}
                </a>
              ) : (
                <strong>{driveFilesModal.folderName}</strong>
              )}
            </p>
            <p className="drive-files-modal__hint">
              Kliknij wadę, żeby dodać podfolder w katalogu adresu. Bez kliknięcia pliki idą do folderu adresu.
              W wybranym folderze (np. brakpe) powstanie opis.txt z imieniem, nazwiskiem, telefonem, mailem, adresem
              i numerowaną listą zdjęć. Kolejne wysyłki dopisują nowe zdjęcia i nie kasują poprzednich notatek.
            </p>
            <div className="drive-files-modal__issues">
              {DRIVE_ISSUE_SUBFOLDERS.map((item) => {
                const created = (driveFilesModal.createdSubfolders || []).includes(item.id);
                const selected = driveFilesModal.selectedSubfolder === item.id;
                const busy = driveFilesModal.busySubfolder === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`drive-files-modal__issue${selected ? " is-selected" : ""}${created ? " is-created" : ""}`}
                    disabled={driveFilesModal.sending || !!driveFilesModal.busySubfolder}
                    onClick={() => createDriveIssueSubfolder(item.id)}
                  >
                    {busy ? "Tworzenie…" : created ? `${item.label} ✓` : item.label}
                  </button>
                );
              })}
            </div>
            <div className="row">
              <label>Zdjęcia</label>
              <div className="mail-compose__attachments-wrap">
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
                  disabled={driveFilesModal.sending}
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []);
                    e.target.value = "";
                    addDriveModalFiles(picked);
                  }}
                />
                <div className="mail-compose__attachments-list">
                  {driveFilesModal.files.length > 0 && (
                    <div>
                      {driveFilesModal.files.map((item, idx) => {
                        const f = item?.file || item;
                        return (
                          <div
                            key={`${f?.name || "plik"}-${f?.size || 0}-${idx}`}
                            className="mail-compose__attachment drive-files-modal__file"
                          >
                            <div className="drive-files-modal__file-head">
                              <span>
                                {idx + 1}. {f?.name} ({Math.round((f?.size || 0) / 1024)} KB)
                              </span>
                              <button
                                type="button"
                                className="drive-files-modal__remove"
                                disabled={driveFilesModal.sending}
                                onClick={() =>
                                  setDriveFilesModal((prev) =>
                                    prev
                                      ? { ...prev, files: prev.files.filter((_, i) => i !== idx) }
                                      : prev
                                  )
                                }
                              >
                                Usuń
                              </button>
                            </div>
                            <textarea
                              className="drive-files-modal__caption"
                              rows={2}
                              placeholder="Opis do tego zdjęcia"
                              disabled={driveFilesModal.sending}
                              value={item?.caption || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setDriveFilesModal((prev) => {
                                  if (!prev) return prev;
                                  const files = prev.files.slice();
                                  const current = files[idx] || {};
                                  files[idx] = {
                                    file: current.file || current,
                                    caption: value,
                                  };
                                  return { ...prev, files };
                                });
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="actions">
              <button
                type="button"
                className="mail-btn"
                onClick={() => setDriveFilesModal(null)}
                disabled={driveFilesModal.sending}
              >
                Anuluj
              </button>
              <button
                type="button"
                className="mail-btn primary"
                onClick={sendDriveModalFiles}
                disabled={driveFilesModal.sending || driveFilesModal.files.length === 0}
              >
                {driveFilesModal.sending ? "Wysyłanie..." : "Wyślij"}
              </button>
            </div>
          </div>
        </div>
      )}
      {objectionTrainingOpen ? (
        <Suspense fallback={null}>
          <ObjectionTraining
            onClose={() => setObjectionTrainingOpen(false)}
            nameFirst={formData.name_first || ""}
          />
        </Suspense>
      ) : null}
      {reservationLocationPrompt ? (
        <div
          className="reservation-kind-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reservation-location-title"
        >
          <button
            type="button"
            className="reservation-kind-modal__backdrop"
            aria-label="Zamknij"
            onClick={() => closeReservationLocationPrompt(null)}
          />
          <div className="reservation-kind-modal__box">
            <h2 id="reservation-location-title">Wybierz lokalizację</h2>
            <p className="reservation-kind-modal__hint">
              Domyślnie są dane z pola, które uzupełniałeś. Możesz je potwierdzić albo wybrać inną lokalizację.
            </p>
            <div className="reservation-kind-modal__actions">
              {(() => {
                const options = [
                  { kind: "contact", pointId: 1, label: "Kontakt główny" },
                  { kind: "inspection", pointId: 1, label: "Przegląd 1" },
                  { kind: "inspection", pointId: 2, label: "Przegląd 2" },
                  { kind: "inspection", pointId: 3, label: "Przegląd 3" },
                  { kind: "compensation", pointId: 1, label: "Kompensacja" },
                ];
                const activeKind = reservationLocationPrompt.activeKind || "contact";
                const activePointId = Number(reservationLocationPrompt.activePointId || 1);
                const isActiveOpt = (opt) =>
                  opt.kind === activeKind &&
                  (opt.kind !== "inspection" || opt.pointId === activePointId);
                const ordered = [
                  ...options.filter(isActiveOpt),
                  ...options.filter((opt) => !isActiveOpt(opt)),
                ];
                const activePreview = pickActiveCardSource({
                  formData,
                  contact:
                    contacts.find((c) => String(c.sid) === String(expandedContactSid)) ||
                    editingContact ||
                    null,
                  useExpandedFormData: true,
                  selectedDriveTarget: activeKind,
                  selectedInspectionPoint: activePointId,
                });
                const activeAddr = [activePreview.city, activePreview.streetBuildingNumber]
                  .filter(Boolean)
                  .join(", ");
                return [
                  <button
                    key="use-active"
                    type="button"
                    className="reservation-kind-modal__btn reservation-kind-modal__btn--meeting reservation-kind-modal__btn--use-active"
                    onClick={() => closeReservationLocationPrompt({ kind: activeKind, pointId: activePointId })}
                  >
                    <strong>Użyj aktywnego: {reservationLocationLabel(activeKind, activePointId)}</strong>
                    {activeAddr ? <span>{activeAddr}</span> : <span>Dane z pola, które uzupełniałeś</span>}
                  </button>,
                  ...ordered.map((opt) => {
                  const preview = pickActiveCardSource({
                    formData,
                    contact:
                      contacts.find((c) => String(c.sid) === String(expandedContactSid)) ||
                      editingContact ||
                      null,
                    useExpandedFormData: true,
                    selectedDriveTarget: opt.kind,
                    selectedInspectionPoint: opt.pointId,
                  });
                  const addr = [preview.city, preview.streetBuildingNumber].filter(Boolean).join(", ");
                  const active = isActiveOpt(opt);
                  return (
                    <button
                      key={`${opt.kind}-${opt.pointId}-${opt.label}`}
                      type="button"
                      className={`reservation-kind-modal__btn reservation-kind-modal__btn--location reservation-kind-modal__btn--${opt.kind}${active ? " is-active" : ""}`}
                      onClick={() => closeReservationLocationPrompt({ kind: opt.kind, pointId: opt.pointId })}
                    >
                      <strong>
                        {opt.label}
                        {active ? " — aktywne pole" : ""}
                      </strong>
                      {addr ? <span>{addr}</span> : <span>Brak adresu w tym bloku</span>}
                    </button>
                  );
                }),
                ];
              })()}
            </div>
            <button
              type="button"
              className="reservation-kind-modal__cancel"
              onClick={() => closeReservationLocationPrompt(null)}
            >
              Anuluj
            </button>
          </div>
        </div>
      ) : null}
      {reservationKindPrompt ? (
        <div
          className="reservation-kind-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reservation-kind-title"
        >
          <button
            type="button"
            className="reservation-kind-modal__backdrop"
            aria-label="Zamknij"
            onClick={() => closeReservationKindPrompt(null)}
          />
          <div className="reservation-kind-modal__box">
            <h2 id="reservation-kind-title">Rodzaj rezerwacji</h2>
            {reservationKindPrompt.email ? (
              <p className="reservation-kind-modal__email">
                Adres mailowy: {reservationKindPrompt.email}
              </p>
            ) : null}
            <p className="reservation-kind-modal__hint">Wybierz, co chcesz umówić:</p>
            <div className="reservation-kind-modal__actions">
              <button
                type="button"
                className="reservation-kind-modal__btn reservation-kind-modal__btn--phone"
                onClick={() => closeReservationKindPrompt("phone")}
              >
                Umów rozmowę telefoniczną
              </button>
              <button
                type="button"
                className="reservation-kind-modal__btn reservation-kind-modal__btn--meeting"
                onClick={() => closeReservationKindPrompt("meeting")}
              >
                Umów spotkanie (wizytę)
              </button>
            </div>
            <button
              type="button"
              className="reservation-kind-modal__cancel"
              onClick={() => closeReservationKindPrompt(null)}
            >
              Anuluj
            </button>
          </div>
        </div>
      ) : null}
      <VoiceCommandPanel context={voiceContext} actionHandlers={voiceHandlers} />
    </div>
  );
}
