/**
 * measured_at z agenta Eastron jest w UTC (Y-m-d H:i:s bez strefy).
 * Wykresy i filtry API muszą to uwzględniać — inaczej etykiety są ~2 h wstecz (CEST).
 */

/** Strefa wyświetlania w panelu (niezależna od TZ przeglądarki / systemu). */
export const ENERGY_DISPLAY_TIMEZONE = "Europe/Warsaw";

const PL_LOCALE = "pl-PL";

/** @param {string} value */
function hasExplicitTimezone(value) {
  return /[Zz]$|[+-]\d{2}:?\d{2}$/.test(String(value).trim());
}

/**
 * @param {string|Date|null|undefined} value
 * @returns {Date|null}
 */
export function parseEnergyMeasuredAt(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const raw = String(value).trim();
  if (!raw) return null;

  if (hasExplicitTimezone(raw)) {
    const iso = raw.includes("T") ? raw : raw.replace(" ", "T");
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const isoUtc = raw.replace(" ", "T") + "Z";
  const d = new Date(isoUtc);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Czas lokalny (przeglądarka, zwykle Europe/Warsaw) do zapytań API — kolumna measured_at w DB = UTC.
 * @param {Date} date
 */
export function formatApiDateUtc(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
    `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
  );
}

/**
 * @param {Date} date
 * @param {Intl.DateTimeFormatOptions} options
 */
function formatInTimezone(date, timeZone, options) {
  return date.toLocaleString(PL_LOCALE, { ...options, timeZone });
}

/**
 * @param {string|Date|null|undefined} value
 * @param {string} rangeKey
 * @param {{ pointCount?: number, spanHours?: number }} [opts]
 */
export function formatEnergyChartTime(value, rangeKey, { pointCount = 0, spanHours = 24 } = {}) {
  const d = parseEnergyMeasuredAt(value);
  if (!d) return value ?? "";

  const options = {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  };
  if (pointCount <= 24) {
    options.second = "2-digit";
  }
  return formatInTimezone(d, ENERGY_DISPLAY_TIMEZONE, options);
}

/** Pełna etykieta czasu w Europe/Warsaw (tooltip, nagłówki). */
export function formatEnergyMeasuredAtDisplay(value) {
  const d = parseEnergyMeasuredAt(value);
  if (!d) return value ?? "";
  return formatInTimezone(d, ENERGY_DISPLAY_TIMEZONE, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Etykieta measured_at jak w kolumnie DB (UTC). */
export function formatEnergyMeasuredAtUtc(value) {
  const d = parseEnergyMeasuredAt(value);
  if (!d) return "";
  return formatInTimezone(d, "UTC", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
