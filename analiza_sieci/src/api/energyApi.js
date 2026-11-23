import { getJSON } from "./http.js";
import { formatApiDateUtc } from "../utils/energyMeasuredAt.js";

export const ENERGY_API_BASE = (
  import.meta.env.VITE_API_BASE ?? "/php"
).replace(/\/$/, "");

export const TEST_METER_INTERVAL_MS = 5000;

export function energyInsertTestUrl() {
  return `${ENERGY_API_BASE}/energy/dev/insert_test_measurement.php`;
}

export function energyGetMeasurementsUrl(queryString) {
  return `${ENERGY_API_BASE}/energy/api/get_measurements.php?${queryString}`;
}

export function energyGetDevicesUrl() {
  return `${ENERGY_API_BASE}/energy/api/get_devices.php`;
}

function buildDeviceQueryParams({ deviceId, meterSerial }) {
  const params = {};
  if (meterSerial) {
    params.meter_serial = String(meterSerial);
  }
  if (deviceId != null && deviceId >= 1) {
    params.device_id = String(deviceId);
  }
  return params;
}

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const text = await res.text();
  if (!res.ok) {
    try {
      const errJson = JSON.parse(text);
      if (errJson?.error) {
        throw new Error(String(errJson.error));
      }
    } catch (parseErr) {
      if (parseErr instanceof Error && parseErr.message && !parseErr.message.startsWith("Unexpected")) {
        throw parseErr;
      }
    }
    const snippet = text.trim().slice(0, 200);
    throw new Error(
      `HTTP ${res.status} – zapis testowy nie powiódł się${snippet ? ` (${snippet})` : ""}`
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Odpowiedź serwera nie jest poprawnym JSON");
  }
}

/** Zakres API: measured_at w DB = UTC (agent Eastron). */
function formatApiDate(date) {
  return formatApiDateUtc(date);
}

/** @deprecated use WINDOW_AVG_INTERVAL_BY_MINUTES[15] */
export const TAURON_INTERVAL = "avg15";
export const EXTREMES_INTERVAL = "extremes";

/** Clock-aligned average windows (API interval keys). */
export const WINDOW_AVG_INTERVAL_BY_MINUTES = {
  10: "avg10",
  15: "avg15",
};

export const WINDOW_AVG_INTERVALS = new Set([
  "avg10",
  "avg15",
  "tauron15", // legacy alias of avg15
]);

export function isWindowAvgInterval(interval) {
  return WINDOW_AVG_INTERVALS.has(interval);
}

export function windowMinutesFromInterval(interval) {
  if (interval === "avg10") return 10;
  if (interval === "avg15" || interval === "tauron15") return 15;
  return null;
}

export const RANGE_PRESETS = {
  "1h": { label: "Ostatnia godzina", hours: 1, interval: "raw" },
  "12h": { label: "Ostatnie 12 h", hours: 12, interval: "1min" },
  "24h": { label: "Ostatnie 24 h", hours: 24, interval: "1min" },
  "7d": { label: "Ostatnie 7 dni", hours: 24 * 7, interval: "15min" },
};

/** Poniżej tej liczby punktów backend może przełączyć na interval=raw */
export const SPARSE_CHART_THRESHOLD = 20;

export function rangeToQuery(rangeKey) {
  const preset = RANGE_PRESETS[rangeKey] ?? RANGE_PRESETS["24h"];
  const now = new Date();
  const from = new Date(now.getTime() - preset.hours * 60 * 60 * 1000);
  const to = new Date(now.getTime() + 2 * 60 * 1000);
  return {
    from: formatApiDate(from),
    to: formatApiDate(to),
    interval: preset.interval,
    spanHours: preset.hours,
  };
}

/** Wartość dla input type="datetime-local" */
export function toDatetimeLocalValue(date) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

/**
 * Parse URL date (`YYYY-MM-DD` or datetime-local) to datetime-local.
 * @param {string} raw
 * @param {boolean} [endOfDay]
 */
export function dateParamToDatetimeLocal(raw, endOfDay = false) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const datetimeMatch = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (datetimeMatch) {
    return `${datetimeMatch[1]}T${datetimeMatch[2]}`;
  }
  const dateMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) {
    return `${dateMatch[1]}T${endOfDay ? "23:59" : "00:00"}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  if (endOfDay) {
    d.setHours(23, 59, 0, 0);
  }
  return toDatetimeLocalValue(d);
}

/** Custom chart range from Energy page `from` / `to` query params. */
export function customRangeFromUrlParams(fromRaw, toRaw) {
  const fromParsed = dateParamToDatetimeLocal(fromRaw, false);
  const toParsed = dateParamToDatetimeLocal(toRaw, true);
  if (fromParsed && toParsed) {
    return { customFrom: fromParsed, customTo: toParsed, isCustom: true };
  }
  if (fromParsed) {
    return {
      customFrom: fromParsed,
      customTo: toDatetimeLocalValue(new Date()),
      isCustom: true,
    };
  }
  if (toParsed) {
    const startOfToDay = dateParamToDatetimeLocal(toRaw, false);
    return {
      customFrom: startOfToDay || toParsed,
      customTo: toParsed,
      isCustom: true,
    };
  }
  return {
    customFrom: toDatetimeLocalValue(new Date(Date.now() - 24 * 60 * 60 * 1000)),
    customTo: toDatetimeLocalValue(new Date()),
    isCustom: false,
  };
}

export function datetimeLocalToApi(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return formatApiDate(d);
}

/** Dobór agregacji wg długości okresu (własny zakres dat). */
export function intervalForSpanHours(hours) {
  if (hours <= 1) return "raw";
  if (hours <= 24) return "1min";
  if (hours <= 72) return "5min";
  return "15min";
}

/**
 * @param {string} rangeKey preset lub "custom"
 * @param {string} customFrom datetime-local
 * @param {string} customTo datetime-local
 * @param {{ windowAvgMinutes?: 10|15|null, tauronMode?: boolean }} [options]
 *        tauronMode: legacy alias for windowAvgMinutes === 15
 */
export function buildMeasurementQuery(
  rangeKey,
  customFrom = "",
  customTo = "",
  options = {}
) {
  let windowAvgMinutes = options.windowAvgMinutes ?? null;
  if (windowAvgMinutes == null && options.tauronMode) {
    windowAvgMinutes = 15;
  }
  let query;
  if (rangeKey === "custom") {
    const from = datetimeLocalToApi(customFrom);
    const to = datetimeLocalToApi(customTo);
    if (!from || !to) {
      throw new Error("Podaj datę i godzinę „od” oraz „do”.");
    }
    const fromD = new Date(customFrom);
    const toD = new Date(customTo);
    if (Number.isNaN(fromD.getTime()) || Number.isNaN(toD.getTime())) {
      throw new Error("Nieprawidłowy format daty.");
    }
    if (fromD >= toD) {
      throw new Error("Data „od” musi być wcześniejsza niż „do”.");
    }
    const spanHours = (toD.getTime() - fromD.getTime()) / (60 * 60 * 1000);
    query = {
      from,
      to,
      interval: intervalForSpanHours(spanHours),
      spanHours,
    };
  } else {
    query = rangeToQuery(rangeKey);
  }
  if (windowAvgMinutes === 10 || windowAvgMinutes === 15) {
    query.interval = WINDOW_AVG_INTERVAL_BY_MINUTES[windowAvgMinutes];
  }
  return query;
}

export async function fetchEnergyDevices() {
  return getJSON(energyGetDevicesUrl());
}

export async function fetchEnergyMeasurements({ deviceId, meterSerial, from, to, interval }) {
  const params = new URLSearchParams({
    ...buildDeviceQueryParams({ deviceId, meterSerial }),
    from,
    to,
    interval,
  });

  return getJSON(energyGetMeasurementsUrl(params.toString()));
}

/** Najnowszy wiersz (MAX id)) dla urządzenia — osobne zapytanie, bez zakresu wykresu. */
export async function fetchLatestMeasurement({ deviceId, meterSerial } = {}) {
  const params = new URLSearchParams({
    ...buildDeviceQueryParams({ deviceId, meterSerial }),
    latest_only: "1",
  });

  return getJSON(energyGetMeasurementsUrl(params.toString()));
}

/** Min/max ze surowych wierszy w okresie (bez agregacji wykresu). */
export async function fetchPeriodStats({ deviceId, meterSerial, from, to }) {
  const params = new URLSearchParams({
    ...buildDeviceQueryParams({ deviceId, meterSerial }),
    from,
    to,
    stats_only: "1",
  });

  return getJSON(energyGetMeasurementsUrl(params.toString()));
}

/** Jeden symulowany pomiar licznika → INSERT do energy_measurements */
export async function insertTestMeasurement({ deviceId, tick }) {
  const url = energyInsertTestUrl();
  try {
    return await postJSON(url, { device_id: deviceId, tick });
  } catch (e) {
    const msg = e?.message || String(e);
    throw new Error(`${msg} → ${url}`);
  }
}
