import { parseTodayAttentionCommand } from "./todayAttention.js";

const STAGES = [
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
];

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

function matchStage(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const f = fold(s);
  if (f === "all" || f === "wszyscy") return "all";
  const exact = STAGES.find((st) => fold(st) === f);
  if (exact) return exact;
  const part = STAGES.find((st) => fold(st).indexOf(f) >= 0 || f.indexOf(fold(st)) >= 0);
  if (part) return part;
  if (f.indexOf("umow") >= 0) {
    if (f.indexOf("rozmow") >= 0 || f.indexOf("telefon") >= 0) return "Umówiona rozmowa telefoniczna";
    return "Spotkanie umówione";
  }
  if (f.indexOf("wygran") >= 0) return "Wygrany";
  if (f.indexOf("przegran") >= 0) return "Przegrany";
  if (f.indexOf("nowy") >= 0 || f === "nowe") return "Nowy";
  return "";
}

const PRICE_KEYS = {
  1: "priceForElectricalInspection",
  2: "inspectionPoint2PriceForElectricalInspection",
  3: "inspectionPoint3PriceForElectricalInspection",
};
const EXTRA_PRICE_KEYS = {
  1: "priceForadditionalElectricalServices",
  2: "inspectionPoint2PriceForAdditionalElectricalServices",
  3: "inspectionPoint3PriceForAdditionalElectricalServices",
};

function extractMoney(raw) {
  const matches = String(raw).match(/(\d+(?:[.,]\d{1,2})?)/g);
  if (!matches || !matches.length) return "";
  const num = matches[matches.length - 1].replace(",", ".");
  const pretty = /\.00$/.test(num) ? num.slice(0, -3) : num.replace(".", ",");
  return `${pretty} zł`;
}

function extractPointId(f) {
  if (/przeglad\s*3|punkt\s*3|przegladzie\s*3/.test(f)) return 3;
  if (/przeglad\s*2|punkt\s*2|przegladzie\s*2/.test(f)) return 2;
  if (/przeglad\s*1|punkt\s*1|przegladzie\s*1/.test(f)) return 1;
  return 0;
}

/**
 * "dodaj cenę za przegląd elektryczny 829 zł" → fill_form_field
 */
export function parseFillFormCommand(text, opts = {}) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const f = fold(raw).replace(/\s+/g, " ");
  if (/dodaj/.test(f) && /kontakt/.test(f) && !/cena/.test(f)) return null;

  const looksFill =
    /(dodaj|wpisz|ustaw|wstaw|uzupelnij|daj)\s/.test(f) ||
    /^cena\s/.test(f) ||
    /cena za przeglad|cene za przeglad|cene przeglad/.test(f);
  if (!looksFill) return null;

  const defaultPoint = Number(opts.selectedInspectionPoint) || 1;
  const spokenPoint = extractPointId(f);
  const pointId = spokenPoint || defaultPoint;

  if (/cena|cene|kwot/.test(f) && /kompensac/.test(f)) {
    const value = extractMoney(raw);
    if (!value) return null;
    return {
      reply: `Wpisuję cenę kompensacji: ${value}.`,
      actions: [
        {
          type: "fill_form_field",
          field: "reactivePowerCompensationPrice",
          value,
          label: "Cena kompensacji",
          section: "compensation",
        },
      ],
    };
  }

  if (/cena|cene|kwot/.test(f) && /(dodatkow|dodatkowe uslug)/.test(f)) {
    const value = extractMoney(raw);
    if (!value) return null;
    const field = EXTRA_PRICE_KEYS[pointId] || EXTRA_PRICE_KEYS[1];
    return {
      reply: `Wpisuję cenę dodatkowych usług${pointId > 1 ? ` (przegląd ${pointId})` : ""}: ${value}.`,
      actions: [
        {
          type: "fill_form_field",
          field,
          value,
          label: "Cena dodatkowych usług",
          section: "inspection",
          pointId,
        },
      ],
    };
  }

  if (/cena|cene|kwot/.test(f) && /przeglad|elektryczn|uslug/.test(f)) {
    const value = extractMoney(raw);
    if (!value) return null;
    const field = PRICE_KEYS[pointId] || PRICE_KEYS[1];
    return {
      reply: `Wpisuję cenę za przegląd${pointId > 1 ? ` ${pointId}` : ""}: ${value}.`,
      actions: [
        {
          type: "fill_form_field",
          field,
          value,
          label: "Cena za przegląd elektryczny",
          section: "inspection",
          pointId,
        },
      ],
    };
  }

  if (/^cena\s/.test(f) || (/(dodaj|wpisz|ustaw)\s+cene/.test(f) && extractMoney(raw))) {
    const value = extractMoney(raw);
    if (!value) return null;
    const field = PRICE_KEYS[pointId] || PRICE_KEYS[1];
    return {
      reply: `Wpisuję cenę: ${value}.`,
      actions: [
        {
          type: "fill_form_field",
          field,
          value,
          label: "Cena za przegląd elektryczny",
          section: "inspection",
          pointId,
        },
      ],
    };
  }

  return null;
}

/**
 * Instant filter/search commands — no model required.
 * @returns {{ actions: object[], reply: string } | null}
 */
export function parseLeadsVoiceCommand(text, opts = {}) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const f = fold(raw).replace(/\s+/g, " ");

  const todayCmd = parseTodayAttentionCommand(raw);
  if (todayCmd) return todayCmd;

  const fill = parseFillFormCommand(raw, opts);
  if (fill) return fill;

  const isClear =
    /(wyczysc|resetuj|usun|skasuj|zeruj).{0,24}(filtr|wyszukiwan)/.test(f) ||
    /(filtr|wyszukiwan).{0,24}(wyczysc|resetuj|usun|skasuj|zeruj)/.test(f) ||
    /^(wyczysc|resetuj) filtry$/.test(f) ||
    /pokaz wszystkich$/.test(f) ||
    /pokaz wszystkich kontakt/.test(f);

  if (isClear) {
    return {
      reply: "Czyszczę filtry i wyszukiwanie.",
      actions: [{ type: "clear_leads_filters" }],
    };
  }

  const wantsGo = /(przejdz|otworz|idz do|wejdz|pokaz)/.test(f);
  const wantsFilterOnly = /(filtr|tylko)/.test(f);
  if (wantsGo && /przeglad/.test(f) && !wantsFilterOnly) {
    let pointId = 1;
    if (/przeglad\s*3|punkt\s*3/.test(f)) pointId = 3;
    else if (/przeglad\s*2|punkt\s*2/.test(f)) pointId = 2;
    return {
      reply: pointId > 1 ? `Otwieram przegląd ${pointId}.` : "Otwieram przegląd elektryczny.",
      actions: [{ type: "open_card_section", section: "inspection", pointId }],
    };
  }
  if (wantsGo && /kompensac/.test(f) && !wantsFilterOnly) {
    return {
      reply: "Otwieram kompensację.",
      actions: [{ type: "open_card_section", section: "compensation" }],
    };
  }
  if (wantsGo && /kalendarz/.test(f)) {
    return {
      reply: "Otwieram kalendarz.",
      actions: [{ type: "open_card_section", section: "calendar" }],
    };
  }

  const filters = {};
  const notes = [];

  if (/(tylko )?(z )?przeglad|elektryczn/.test(f) && /(filtr|tylko|pokaz|ustaw)/.test(f)) {
    filters.electrical = "with";
    notes.push("przegląd elektryczny");
  }
  if (/kompensac/.test(f) && /(filtr|tylko|pokaz|ustaw)/.test(f)) {
    filters.powerComp = "with";
    notes.push("kompensacja");
  }
  if (/(bezgotowk|platnosc bez)/.test(f) && /(filtr|tylko|pokaz|ustaw)/.test(f)) {
    filters.cashless = "with";
    notes.push("płatność bezgotówkowa");
  }
  if (/zalacznik/.test(f) && /(filtr|tylko|pokaz|ustaw)/.test(f)) {
    filters.hasAttachments = "with";
    notes.push("załączniki");
  }

  let stageBit = "";
  const stageRe =
    /(?:filtruj|ustaw filtr|ustaw|pokaz|tylko)\s+(?:etap\s+|status\s+|stage\s+)?(.+)$/i;
  const m = raw.match(stageRe);
  if (m && m[1]) {
    const rest = fold(m[1]);
    if (!/przeglad|kompensac|bezgotowk|zalacznik|elektryczn/.test(rest) || /etap|status/.test(f)) {
      stageBit = m[1];
    }
  }
  if (!stageBit) {
    const et = raw.match(/etap(?:ie)?\s+(.+)$/i);
    if (et && et[1]) stageBit = et[1];
  }
  if (stageBit) {
    const st = matchStage(stageBit.replace(/[.!?]+$/, "").trim());
    if (st) {
      filters.statusStage = st;
      notes.push(st === "all" ? "wszystkie etapy" : `etap ${st}`);
    }
  }

  if (Object.keys(filters).length === 0) return null;
  return {
    reply: `Ustawiam filtry: ${notes.join(", ")}.`,
    actions: [{ type: "apply_leads_filters", filters }],
  };
}
