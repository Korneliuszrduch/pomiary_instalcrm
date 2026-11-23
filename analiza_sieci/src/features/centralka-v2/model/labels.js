/** Human-readable labels — never show raw JSON keys in main UI. */

export const OUTCOME_LABELS = {
  BOOKED: "Umówione",
  FOLLOW_UP: "Follow-up",
  LOST: "Utrata",
  INFO_ONLY: "Tylko informacja",
  NO_DECISION: "Brak decyzji",
  OTHER: "Inne",
  FOLLOW_UP_CONFIRMED: "Follow-up potwierdzony",
  FOLLOW_UP_APPROXIMATE: "Follow-up przybliżony",
  OFFER_TO_SEND: "Oferta do wysłania",
  WAITING_FOR_CUSTOMER: "Oczekiwanie na klienta",
  COMPLETED_BY_OTHER_PROVIDER: "Wykonane u kogoś innego",
  CHOSEN_OTHER_PROVIDER_NOT_COMPLETED: "Wybrano konkurencję",
  LOST_TO_OTHER_PROVIDER: "Utrata na rzecz konkurencji",
  LOST_DUE_TO_MISSED_FOLLOW_UP: "Utrata przez spóźniony follow-up",
  NO_CURRENT_NEED: "Brak bieżącej potrzeby",
  DO_NOT_CONTACT: "Nie kontaktować",
  WRONG_NUMBER: "Zły numer",
  AUTOMATED_CALL: "Połączenie automatyczne",
  VOICEMAIL: "Poczta głosowa",
  NO_ANSWER: "Brak odpowiedzi",
  CALLBACK_REQUESTED: "Prośba o oddzwonienie",
  TECHNICAL_FAILURE: "Awaria techniczna",
  UNKNOWN_OUTCOME: "Wynik nieznany",
  won: "Wygrana",
  lost: "Utrata",
  follow_up: "Follow-up",
};

export const FIELD_LABELS = {
  city: "Miasto",
  zipCode: "Kod pocztowy",
  street: "Ulica",
  streetBuildingNumber: "Ulica i numer",
  buildingNumber: "Numer budynku",
  email: "E-mail",
  phone: "Telefon",
  nameFirst: "Imię",
  nameLast: "Nazwisko",
  dateContactCustomer: "Data kontaktu / umówiony termin",
  selectedTypeOfBuilding: "Rodzaj budynku",
  selectedElectricalService: "Usługa",
  selectedService: "Usługa",
  selectednumberofstoreys: "Kondygnacje",
  selectedNumberOfStoreys: "Kondygnacje",
  selectednumberofsquaremetersofthebuilding: "Powierzchnia",
  priceForElectricalInspection: "Cena przeglądu",
  selectedHasPhotovoltaics: "Fotowoltaika",
  selectedPowerCompensationService: "Kompensacja mocy",
  selectedCashLessPaymentService: "Płatność bezgotówkowa",
  selectedTrainingService: "Szkolenie",
  earthingSystemType: "Typ uziemienia",
  placeRecommendedTerminal: "Miejsce pozyskania",
  leadStage: "Etap leada",
  selectedStatus: "Status CRM",
  nip: "NIP",
  companyName: "Firma",
  firstName: "Imię",
  lastName: "Nazwisko",
  notes: "Notatki",
  comments: "Komentarz",
  comment: "Komentarz",
};

export const FACT_STATUS = {
  confirmed: { label: "Potwierdzone", tone: "ok" },
  inferred: { label: "Przypuszczenie", tone: "warn" },
  unknown: { label: "Brak danych", tone: "muted" },
  conflicting: { label: "Sprzeczność", tone: "danger" },
};

/**
 * Legacy helper — prefer approvalBadge() for CRM proposal UI.
 * Conversation-confirmed = indexed evidence (CRM match unrelated).
 */
export function proposalFactStatus(change) {
  if (!change || typeof change !== "object") return "unknown";
  if (change.status === "conflicting") return "conflicting";
  if (change.manualOverride || change.source === "manual_operator" || change.humanEdited) {
    return "inferred";
  }
  const hasEvidence = Array.isArray(change.evidence)
    ? change.evidence.some(
        (e) =>
          e &&
          e.dialogueIndex != null &&
          e.dialogueIndex !== "" &&
          String(e.text || "").trim() !== ""
      )
    : false;
  if (change.status === "confirmed" || hasEvidence) return "confirmed";
  if (change.status === "inferred") return "inferred";
  return "unknown";
}

export const CRM_WRITE_STATUS = {
  applied: "Zapisano na podstawie rozmowy",
  applied_manual_override: "Zapisano na podstawie ręcznej decyzji operatora",
  already_current: "Wartość była już aktualna",
  conflict_oldValue: "Dane zmieniły się w CRM — nie nadpisano",
  skipped_unconfirmed: "Pominięto — brak potwierdzenia rozmową",
  skipped_no_evidence: "Pominięto — brak dowodu",
  skipped_evidence_value_mismatch: "Pominięto — wartość niezgodna z cytatem",
  skipped_not_accepted: "Pominięto — niezatwierdzone",
  skipped_not_human_approved: "Pominięto — brak zatwierdzenia operatora",
  skipped_missing_approval_mode: "Pominięto — brak trybu zatwierdzenia",
  skipped_not_writable: "Pominięto — pole niezapisywalne",
  skipped_diarization: "Pominięto — niepewna diarizacja",
  skipped_human_decision_required: "Pominięto — wymaga decyzji",
  skipped_compare_mode: "Pominięto — tryb porównania",
  invalid_value: "Błędna wartość",
  failed: "Błąd zapisu",
  nothing_applied: "Nic nie zapisano",
  unknown_field: "Nieznane pole",
  completed: "Zapisano",
  partial: "Zapis częściowy",
};

export function fieldLabel(field) {
  if (!field) return "—";
  return FIELD_LABELS[field] || String(field).replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}

export function outcomeLabel(code) {
  if (!code) return "—";
  return OUTCOME_LABELS[code] || String(code);
}

export function directionLabel(dir) {
  const d = String(dir || "").toUpperCase();
  if (d === "MT" || d === "IN" || d === "INBOUND") return "Przychodząca";
  if (d === "MO" || d === "OUT" || d === "OUTBOUND") return "Wychodząca";
  return dir ? String(dir) : "—";
}

export function formatDuration(sec) {
  if (sec == null || sec === "" || Number.isNaN(Number(sec))) return "—";
  const s = Math.max(0, Math.round(Number(sec)));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function formatDateTime(raw) {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString("pl-PL", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function displayName(call) {
  const name = (call?.crmName || call?.clientName || "").trim();
  return name || "Nieznany klient";
}

export function factStatusLabel(status) {
  return FACT_STATUS[status]?.label || status || "—";
}

export function factStatusTone(status) {
  return FACT_STATUS[status]?.tone || "muted";
}

export function crmWriteLabel(status) {
  return CRM_WRITE_STATUS[status] || status || "—";
}

/** Badge tone for pipeline statuses */
export function pipelineTone(kind, status) {
  const s = String(status || "").toLowerCase();
  if (!s || s === "pending" || s === "none" || s === "—") return "muted";
  if (["failed", "invalid", "error"].includes(s)) return "danger";
  if (["partial", "warn", "ready", "inferred", "conflicting"].includes(s)) return "warn";
  if (["processing", "transcribing", "analyzing", "queued"].includes(s)) return "info";
  if (["completed", "ok", "applied", "applied_manual_override", "accepted"].includes(s)) return "ok";
  if (kind === "transcript" && s === "completed") return "ok";
  return "muted";
}

export function transcriptStatusLabel(status, hasTranscript) {
  if (hasTranscript || status === "completed") return "Transkrypcja gotowa";
  if (status === "processing" || status === "transcribing") return "Transkrypcja w toku";
  if (status === "failed") return "Błąd transkrypcji";
  if (status === "partial") return "Transkrypcja częściowa";
  return "Brak transkrypcji";
}

export function analysisStatusLabel(status, hasAnalysis) {
  if (hasAnalysis || status === "completed") return "Analiza gotowa";
  if (status === "processing") return "Analiza w toku";
  if (status === "partial") return "Analiza częściowa";
  if (status === "failed" || status === "invalid") return "Błąd analizy";
  return "Brak analizy";
}

/** CRM Leads stores inspection price as "847 zł". */
export function formatInspectionPrice(value) {
  if (value == null || value === "") return value ?? "";
  const s = String(value).trim();
  if (s === "") return s;
  const num = s.replace(/[^\d.,]/g, "").replace(",", ".");
  if (num === "" || Number.isNaN(Number(num))) return s;
  return `${Math.round(Number(num))} zł`;
}

/** CRM Leads datetime-local: YYYY-MM-DDTHH:MM. Does not invent 00:00. */
export function formatContactDatetime(value) {
  if (value == null || value === "") return value ?? "";
  const s = String(value).trim().replace(" ", "T");
  if (/^(null|none|n\/a)$/i.test(s)) return "";
  const dm = s.match(/^(\d{4}-\d{2}-\d{2})/);
  const tm = s.match(/T(\d{1,2}):(\d{2})/);
  if (dm && tm) {
    const h = Number(tm[1]);
    const min = Number(tm[2]);
    if (h === 0 && min === 0) return dm[1];
    return `${dm[1]}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  return dm ? dm[1] : s;
}

export function looksLikeDatetimeLocal(value) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(value || "").trim());
}

export function crmDisplayValue(field, value) {
  if (value == null) return "";
  const s = String(value).trim();
  if (s === "" || /^(null|none|n\/a)$/i.test(s)) return "";
  if (field === "priceForElectricalInspection") {
    return formatInspectionPrice(s);
  }
  if (field === "dateContactCustomer") {
    return formatContactDatetime(s);
  }
  return value ?? "";
}

export function crmStatusLabel(status) {
  const map = {
    none: "Brak propozycji",
    pending: "Propozycje do decyzji",
    ready: "Gotowe do zapisu",
    applied: "Zapisano w CRM",
    completed: "Zapisano w CRM",
    partial: "Zapis częściowy",
    failed: "Błąd zapisu CRM",
  };
  return map[status] || crmWriteLabel(status);
}

export function transcriptionLoopNotice(item) {
  const tx = item?.transcription || {};
  const warnings = [
    ...(Array.isArray(tx.warnings) ? tx.warnings : []),
    ...(Array.isArray(tx.segmentation?.segmentationWarnings) ? tx.segmentation.segmentationWarnings : []),
  ].map(String);
  const switched = warnings.find((w) => w.startsWith("whisper_loop_fallback:"));
  const failed = warnings.includes("whisper_loop_fallback_failed");
  const looped =
    warnings.includes("whisper_trailing_repetition") ||
    !!switched ||
    failed ||
    (tx.fallbackUsed && tx.fallbackReason === "whisper_trailing_repetition");
  if (!looped) return null;
  if (switched) {
    const alt = switched.slice("whisper_loop_fallback:".length);
    return `Whisper zapętlił się (np. literowanie maila). Przełączono transkrypcję na model ${alt}.`;
  }
  if (failed) {
    return "Whisper zapętlił się (np. literowanie maila). Drugi model nie zadziałał — koniec rozmowy może być ucięty.";
  }
  return "Whisper zapętlił się (np. literowanie maila). Transkrypcja może nie zawierać końca rozmowy.";
}
