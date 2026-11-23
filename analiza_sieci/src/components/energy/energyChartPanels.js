/** Kolory jak na referencyjnym dashboardzie (L1 czerwony, L2 niebieski, L3 zielony, suma żółta). */
export const PHASE_COLORS = {
  L1: "#e03131",
  L2: "#1971c2",
  L3: "#2f9e44",
  total: "#f08c00",
};

/**
 * Definicje wykresów 1:1 z układem referencyjnym.
 * `series`: klucze w danych z API (lub wyliczone w enrichRow).
 */
export const ENERGY_CHART_PANELS = [
  {
    id: "active_p",
    title: "Moc Czynna P 50Hz",
    unit: "kW",
    series: [
      { key: "kw_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "kw_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "kw_l3", name: "L3", color: PHASE_COLORS.L3 },
      { key: "kw", name: "Całkowita", color: PHASE_COLORS.total, strokeWidth: 1.25 },
    ],
  },
  {
    id: "reactive_q",
    title: "Moc bierna Q 50Hz",
    unit: "kvar",
    series: [
      { key: "kvar_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "kvar_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "kvar_l3", name: "L3", color: PHASE_COLORS.L3 },
      { key: "kvar", name: "Całkowita", color: PHASE_COLORS.total, strokeWidth: 1.25 },
    ],
  },
  {
    id: "apparent_s",
    title: "Moc pozorna S 50Hz",
    unit: "kVA",
    series: [
      { key: "kva_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "kva_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "kva_l3", name: "L3", color: PHASE_COLORS.L3 },
      { key: "kva", name: "Całkowita", color: PHASE_COLORS.total, strokeWidth: 1.25 },
    ],
  },
  {
    id: "voltage",
    title: "Napięcie U",
    unit: "V",
    series: [
      { key: "voltage_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "voltage_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "voltage_l3", name: "L3", color: PHASE_COLORS.L3 },
    ],
  },
  {
    id: "thdu",
    title: "THDU",
    unit: "%",
    series: [
      { key: "thdu_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "thdu_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "thdu_l3", name: "L3", color: PHASE_COLORS.L3 },
    ],
  },
  {
    id: "current",
    title: "Prąd I",
    unit: "A",
    series: [
      { key: "current_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "current_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "current_l3", name: "L3", color: PHASE_COLORS.L3 },
    ],
  },
  {
    id: "thdi",
    title: "THDI",
    unit: "%",
    series: [
      { key: "thdi_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "thdi_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "thdi_l3", name: "L3", color: PHASE_COLORS.L3 },
    ],
  },
  {
    id: "tg_phi",
    title: "Współczynnik tg(φ)",
    unit: "",
    series: [
      { key: "tg_phi_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "tg_phi_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "tg_phi_l3", name: "L3", color: PHASE_COLORS.L3 },
      { key: "tg_phi", name: "Całkowita", color: PHASE_COLORS.total, strokeWidth: 1.25 },
    ],
  },
  {
    id: "cos_phi",
    title: "Współczynnik cos(φ)",
    unit: "",
    domain: [0.75, 1.02],
    series: [
      { key: "cos_phi_l1", name: "L1", color: PHASE_COLORS.L1 },
      { key: "cos_phi_l2", name: "L2", color: PHASE_COLORS.L2 },
      { key: "cos_phi_l3", name: "L3", color: PHASE_COLORS.L3 },
      { key: "cos_phi", name: "Całkowita", color: PHASE_COLORS.total, strokeWidth: 1.25 },
    ],
  },
];

/** Maks. punktów na wykresach — więcej mocno spowalnia Recharts (szczególnie słupki). */
export const MAX_CHART_POINTS = 96;

/** Grupy metryk — w każdym kubełku czasu zachowujemy osobny szczyt |P|, |Q|, |S|. */
const PEAK_METRIC_GROUPS = [
  ["kw", "kw_l1", "kw_l2", "kw_l3"],
  ["kvar", "kvar_l1", "kvar_l2", "kvar_l3"],
  ["kva", "kva_l1", "kva_l2", "kva_l3"],
];

function maxAbsInRow(row, keys) {
  let best = -Infinity;
  for (const key of keys) {
    const v = Number(row[key]);
    if (Number.isFinite(v)) best = Math.max(best, Math.abs(v));
  }
  return best;
}

function signedExtremeInRow(row, keys, mode) {
  let val = mode === "max" ? -Infinity : Infinity;
  let found = false;
  for (const key of keys) {
    const v = Number(row[key]);
    if (!Number.isFinite(v)) continue;
    found = true;
    val = mode === "max" ? Math.max(val, v) : Math.min(val, v);
  }
  return found ? val : null;
}

function findPeakIndexInRange(rows, start, end, keys) {
  let bestIdx = start;
  let bestVal = -Infinity;
  for (let i = start; i < end; i++) {
    const v = maxAbsInRow(rows[i], keys);
    if (v > bestVal) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return bestVal > -Infinity ? bestIdx : -1;
}

function findSignedExtremeIndexInRange(rows, start, end, keys, mode) {
  let bestIdx = -1;
  let bestVal = mode === "max" ? -Infinity : Infinity;
  for (let i = start; i < end; i++) {
    const v = signedExtremeInRow(rows[i], keys, mode);
    if (v === null) continue;
    if (mode === "max" ? v > bestVal : v < bestVal) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function trimIndices(indices, maxPoints) {
  if (indices.length <= maxPoints) return indices;
  const trimmed = [];
  const step = Math.ceil(indices.length / maxPoints);
  for (let i = 0; i < indices.length; i += step) {
    trimmed.push(indices[i]);
  }
  const lastIdx = indices[indices.length - 1];
  if (trimmed[trimmed.length - 1] !== lastIdx) trimmed.push(lastIdx);
  return trimmed;
}

/**
 * Redukcja liczby punktów na wykresie.
 * @param {object[]} rows
 * @param {number} [maxPoints]
 * @param {{ extremesMode?: boolean }} [options]
 *   extremesMode — min i max (ze znakiem) dla P, Q, S w każdym przedziale
 */
export function downsampleChartRows(rows, maxPoints = MAX_CHART_POINTS, options = {}) {
  if (!rows?.length || rows.length <= maxPoints) return rows;

  const extremesMode = Boolean(options.extremesMode);
  const indexSet = new Set();

  if (extremesMode) {
    const picksPerBucket = PEAK_METRIC_GROUPS.length * 2;
    const bucketCount = Math.max(1, Math.floor((maxPoints - 1) / picksPerBucket));
    const bucketSize = Math.ceil(rows.length / bucketCount);
    for (let start = 0; start < rows.length; start += bucketSize) {
      const end = Math.min(start + bucketSize, rows.length);
      for (const keys of PEAK_METRIC_GROUPS) {
        for (const mode of ["min", "max"]) {
          const idx = findSignedExtremeIndexInRange(rows, start, end, keys, mode);
          if (idx >= 0) indexSet.add(idx);
        }
      }
    }
  } else {
    const picksPerBucket = PEAK_METRIC_GROUPS.length;
    const bucketCount = Math.max(1, Math.floor(maxPoints / picksPerBucket));
    const bucketSize = Math.ceil(rows.length / bucketCount);
    for (let start = 0; start < rows.length; start += bucketSize) {
      const end = Math.min(start + bucketSize, rows.length);
      for (const keys of PEAK_METRIC_GROUPS) {
        const idx = findPeakIndexInRange(rows, start, end, keys);
        if (idx >= 0) indexSet.add(idx);
      }
    }
  }

  indexSet.add(rows.length - 1);

  let indices = trimIndices([...indexSet].sort((a, b) => a - b), maxPoints);

  return indices.map((i) => rows[i]);
}

/** Jedno przejście po wierszach zamiast skanowania przy każdym panelu. */
export function collectPresentNumericKeys(rows) {
  const keys = new Set();
  for (const row of rows) {
    for (const k of Object.keys(row)) {
      const v = row[k];
      if (v != null && !Number.isNaN(Number(v))) keys.add(k);
    }
  }
  return keys;
}

/** Poniżej tej mocy czynnej % Q/P jest niemiarodajny (nocny pobór, szum). */
export const MIN_KW_FOR_Q_TO_P_PCT = 3;

/** Słupki i oś Y — wartości poza zakresem w tooltipie jako „rzecz: …”. */
export const Q_TO_P_PCT_CLAMP = 80;

/** Q/P w procentach: (kvar / |kW|) × 100 — ten sam sens przy imporcie i eksporcie (P ujemne). */
export function qToPPct(kw, kvar) {
  const p = Number(kw);
  const q = Number(kvar);
  if (!Number.isFinite(p) || !Number.isFinite(q) || Math.abs(p) < MIN_KW_FOR_Q_TO_P_PCT) {
    return { display: null, raw: null };
  }
  const raw = (q / Math.abs(p)) * 100;
  const display = Math.max(-Q_TO_P_PCT_CLAMP, Math.min(Q_TO_P_PCT_CLAMP, raw));
  return { display, raw };
}

export const Q_TO_P_BAR_SERIES = [
  { key: "q_to_p_pct_l1", name: "L1", color: PHASE_COLORS.L1 },
  { key: "q_to_p_pct_l2", name: "L2", color: PHASE_COLORS.L2 },
  { key: "q_to_p_pct_l3", name: "L3", color: PHASE_COLORS.L3 },
  { key: "q_to_p_pct", name: "Całkowita", color: PHASE_COLORS.total },
];

/** Wylicza tg(φ) = kvar/kW oraz Q/P [%] gdy brak w bazie. */
export function enrichMeasurementRow(row) {
  const out = { ...row };
  const pairs = [
    ["kw", "kvar", "tg_phi", "q_to_p_pct"],
    ["kw_l1", "kvar_l1", "tg_phi_l1", "q_to_p_pct_l1"],
    ["kw_l2", "kvar_l2", "tg_phi_l2", "q_to_p_pct_l2"],
    ["kw_l3", "kvar_l3", "tg_phi_l3", "q_to_p_pct_l3"],
  ];
  for (const [kwKey, kvarKey, tgKey, pctKey] of pairs) {
    const kw = out[kwKey];
    const kvar = out[kvarKey];
    if (kw == null || kvar == null) continue;
    if (Math.abs(Number(kw)) < MIN_KW_FOR_Q_TO_P_PCT) continue;
    if (out[tgKey] == null) {
      out[tgKey] = Number(kvar) / Number(kw);
    }
    if (out[pctKey] == null) {
      const { display, raw } = qToPPct(kw, kvar);
      if (display != null) {
        out[pctKey] = display;
        if (raw !== display) out[`${pctKey}_raw`] = raw;
      }
    }
  }
  return out;
}

export function hasQtoPChartData(presentKeys) {
  return Q_TO_P_BAR_SERIES.some((s) => presentKeys.has(s.key));
}

export function panelHasData(panel, presentKeys) {
  return panel.series.some((s) => presentKeys.has(s.key));
}
