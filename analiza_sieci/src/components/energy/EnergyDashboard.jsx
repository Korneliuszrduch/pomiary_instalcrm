import { useCallback, useEffect, useMemo, useState, memo, useRef } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ReferenceLine,
} from "recharts";
import {
  fetchEnergyMeasurements,
  fetchLatestMeasurement,
  fetchPeriodStats,
  fetchEnergyDevices,
  insertTestMeasurement,
  energyInsertTestUrl,
  buildMeasurementQuery,
  RANGE_PRESETS,
  TEST_METER_INTERVAL_MS,
  toDatetimeLocalValue,
  customRangeFromUrlParams,
  EXTREMES_INTERVAL,
  isWindowAvgInterval,
  windowMinutesFromInterval,
} from "../../api/energyApi.js";
import {
  ENERGY_CHART_PANELS,
  enrichMeasurementRow,
  panelHasData,
  Q_TO_P_BAR_SERIES,
  hasQtoPChartData,
  downsampleChartRows,
  collectPresentNumericKeys,
  MAX_CHART_POINTS,
  MIN_KW_FOR_Q_TO_P_PCT,
  Q_TO_P_PCT_CLAMP,
} from "./energyChartPanels.js";
import {
  formatEnergyChartTime,
  formatEnergyMeasuredAtDisplay,
  formatEnergyMeasuredAtUtc,
} from "../../utils/energyMeasuredAt.js";
import "./EnergyDashboard.css";

const DEFAULT_REFRESH_SEC = 10;
const FAST_LATEST_POLL_SEC = 3;
const MIN_REFRESH_SEC = 3;
const MAX_REFRESH_SEC = 300;
const REFRESH_SEC_STORAGE_KEY = "energy_refresh_sec";
const LEGACY_REFRESH_SEC_STORAGE_KEY = "shelly_energy_refresh_sec";
const EXTREMES_STORAGE_KEY = "energy_chart_extremes";
const LEGACY_MAXIMA_ONLY_STORAGE_KEY = "energy_chart_maxima_only";

function readStoredExtremesMode() {
  try {
    if (localStorage.getItem(EXTREMES_STORAGE_KEY) === "1") return true;
    if (localStorage.getItem(LEGACY_MAXIMA_ONLY_STORAGE_KEY) === "1") return true;
  } catch {
    /* ignore */
  }
  return false;
}

function readStoredRefreshSec() {
  try {
    let raw = localStorage.getItem(REFRESH_SEC_STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(LEGACY_REFRESH_SEC_STORAGE_KEY);
    }
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n >= MIN_REFRESH_SEC && n <= MAX_REFRESH_SEC) return n;
  } catch {
    /* ignore */
  }
  return DEFAULT_REFRESH_SEC;
}

function clampRefreshSec(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_REFRESH_SEC;
  return Math.min(MAX_REFRESH_SEC, Math.max(MIN_REFRESH_SEC, Math.round(n)));
}

function fmtNumber(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("pl-PL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const TAURON_ALARM_PANELS = new Set(["active_p", "reactive_q", "apparent_s"]);

function isTauronCapacitiveWindow(row) {
  return row.kvar != null && Number(row.kvar) < 0;
}

function tauronRowHasAlarmBand(row, panelId) {
  if (!TAURON_ALARM_PANELS.has(panelId)) return false;
  if (row.inductive_alarm || row.capacitive_alarm) return true;
  return isTauronCapacitiveWindow(row);
}

/** Czerwony = nadwyżka Qi (limit tg 0,4). Żółty = Qc (średnie kvar < 0 w oknie). */
function tauronAlarmBandFill(row, panelId) {
  if (!TAURON_ALARM_PANELS.has(panelId)) {
    return "transparent";
  }
  if (isTauronCapacitiveWindow(row)) {
    return "rgba(255, 212, 59, 0.35)";
  }
  if (row.inductive_alarm) {
    return "rgba(224, 49, 49, 0.22)";
  }
  if (row.capacitive_alarm) {
    return "rgba(255, 212, 59, 0.35)";
  }
  return "rgba(255, 212, 59, 0.35)";
}

function sumField(rows, key) {
  return rows.reduce((acc, row) => {
    const v = Number(row[key]);
    return acc + (Number.isFinite(v) ? v : 0);
  }, 0);
}

/** tg = Q / P — tylko gdy P > 0 (pobór) lub osobno dla eksportu. */
function computeTauronTgRatio(reactiveKvarh, activeKWh) {
  const q = Number(reactiveKvarh);
  const p = Number(activeKWh);
  if (!Number.isFinite(q) || !Number.isFinite(p) || p < 1e-9) {
    return null;
  }
  return q / p;
}

function sumPositiveField(rows, key) {
  return rows.reduce((acc, row) => {
    const v = Number(row[key]);
    return acc + (Number.isFinite(v) && v > 0 ? v : 0);
  }, 0);
}

function sumTauronActiveImport(rows, suffix) {
  const importKey = `active_import_kWh${suffix}`;
  const hasImportField = rows.some((r) => r[importKey] != null);
  if (hasImportField) {
    return sumField(rows, importKey);
  }
  return sumPositiveField(rows, `active_kWh${suffix}`);
}

function sumQiImport(rows, suffix) {
  const key = `reactive_ind_import_kvarh${suffix}`;
  if (rows.some((r) => r[key] != null)) {
    return sumField(rows, key);
  }
  // Fallback stare API: cała Qi traktowana jak przy poborze
  return sumField(rows, `reactive_ind_kvarh${suffix}`);
}

function sumQiExport(rows, suffix) {
  const key = `reactive_ind_export_kvarh${suffix}`;
  if (rows.some((r) => r[key] != null)) {
    return sumField(rows, key);
  }
  return 0;
}

function sumQcImport(rows, suffix) {
  const key = `reactive_cap_import_kvarh${suffix}`;
  if (rows.some((r) => r[key] != null)) {
    return sumField(rows, key);
  }
  return 0;
}

function sumQcExport(rows, suffix) {
  const key = `reactive_cap_export_kvarh${suffix}`;
  if (rows.some((r) => r[key] != null)) {
    return sumField(rows, key);
  }
  // Stare API: cała Qc bez podziału
  return sumField(rows, `reactive_cap_kvarh${suffix}`);
}

function computeTauronKpis(rows, phaseId = null) {
  const suffix = phaseId ? `_${phaseId}` : "";
  const total = rows.length;
  const indWindows = rows.filter((r) => r[`inductive_alarm${suffix}`]).length;
  const capWindows = rows.filter((r) => r[`capacitive_alarm${suffix}`]).length;
  const alarmWindows = rows.filter(
    (r) => r[`inductive_alarm${suffix}`] || r[`capacitive_alarm${suffix}`]
  ).length;
  const activeImportKWh = sumTauronActiveImport(rows, suffix);
  const activeExportKWh = sumField(rows, `active_export_kWh${suffix}`);
  const qiImport = sumQiImport(rows, suffix);
  const qiExport = sumQiExport(rows, suffix);
  const qcImport = sumQcImport(rows, suffix);
  const qcExport = sumQcExport(rows, suffix);
  const hasCapSplit = rows.some((r) => r[`reactive_cap_export_kvarh${suffix}`] != null);
  const reactiveIndKvarh = qiImport + qiExport;
  const reactiveCapKvarh = hasCapSplit ? qcImport + qcExport : qcExport;
  return {
    active_kWh: activeImportKWh,
    active_import_kWh: activeImportKWh,
    active_export_kWh: activeExportKWh,
    reactive_ind_kvarh: reactiveIndKvarh,
    reactive_ind_import_kvarh: qiImport,
    reactive_ind_export_kvarh: qiExport,
    reactive_cap_kvarh: reactiveCapKvarh,
    reactive_cap_import_kvarh: hasCapSplit ? qcImport : 0,
    reactive_cap_export_kvarh: hasCapSplit ? qcExport : reactiveCapKvarh,
    tg_qi: computeTauronTgRatio(qiImport, activeImportKWh),
    tg_qi_export: computeTauronTgRatio(qiExport, activeExportKWh),
    tg_qi_all: computeTauronTgRatio(reactiveIndKvarh, activeImportKWh),
    tg_qc: computeTauronTgRatio(reactiveCapKvarh, activeImportKWh),
    tg_qc_export: computeTauronTgRatio(
      hasCapSplit ? qcExport : reactiveCapKvarh,
      activeExportKWh
    ),
    excess_ind_kvarh: sumField(rows, `excess_ind_kvarh${suffix}`),
    excess_cap_kvarh: sumField(rows, `excess_cap_kvarh${suffix}`),
    inductive_alarm_windows: indWindows,
    capacitive_alarm_windows: capWindows,
    alarm_percent: total > 0 ? (alarmWindows / total) * 100 : 0,
  };
}

const ENERGY_PHASE_SUMMARIES = [
  { id: "l1", label: "L1" },
  { id: "l2", label: "L2" },
  { id: "l3", label: "L3" },
  { id: null, label: "Całkowita" },
];

function phaseMetricKeys(phaseId) {
  const suffix = phaseId ? `_${phaseId}` : "";
  return {
    kw: phaseId ? `kw_${phaseId}` : "kw",
    kvar: phaseId ? `kvar_${phaseId}` : "kvar",
    tg_phi: phaseId ? `tg_phi_${phaseId}` : "tg_phi",
    cos_phi: phaseId ? `cos_phi_${phaseId}` : "cos_phi",
  };
}

/** tg na żywo: osobno pobór (Q1) i oddawanie (Q2). */
function liveInstantTgRatios(kw, kvar) {
  const p = Number(kw);
  const q = Number(kvar);
  if (!Number.isFinite(p) || !Number.isFinite(q)) {
    return { tg_qi: null, tg_qi_export: null, tg_qc: null };
  }
  const tg_qi =
    q > 0 && p > MIN_KW_FOR_Q_TO_P_PCT ? q / p : null;
  const tg_qi_export =
    q > 0 && p < -MIN_KW_FOR_Q_TO_P_PCT ? q / Math.abs(p) : null;
  const tg_qc =
    q < 0 && Math.abs(p) > MIN_KW_FOR_Q_TO_P_PCT ? Math.abs(q) / Math.abs(p) : null;
  return { tg_qi, tg_qi_export, tg_qc };
}

function phaseRowHasMetricData(row, phaseId) {
  if (!row) return false;
  const keys = phaseMetricKeys(phaseId);
  return [keys.kw, keys.kvar].some((key) => {
    const v = row[key];
    return v != null && Number.isFinite(Number(v));
  });
}

function phaseHasMetricData(rows, phaseId, row = null) {
  if (row) return phaseRowHasMetricData(row, phaseId);
  return rows.some((r) => phaseRowHasMetricData(r, phaseId));
}

function tauronPhaseHasSummaryData(rows, phaseId) {
  const suffix = phaseId ? `_${phaseId}` : "";
  return rows.some((row) => {
    const active = row[`active_kWh${suffix}`];
    return (
      phaseRowHasMetricData(row, phaseId) ||
      (active != null && Number.isFinite(Number(active)))
    );
  });
}

function sumPhaseKw(row) {
  if (!row) return null;
  const parts = [row.kw_l1, row.kw_l2, row.kw_l3];
  const nums = parts
    .filter((v) => v != null && Number.isFinite(Number(v)))
    .map((v) => Number(v));
  if (nums.length === 0) return null;
  return nums.reduce((acc, v) => acc + v, 0);
}

function liveKwSumMismatch(kw, sumKwPhases) {
  if (kw == null || sumKwPhases == null) return false;
  return Math.abs(Number(kw) - Number(sumKwPhases)) > 0.15;
}

/** Sygnatura serii wykresu — wykrywa nowy punkt lub zmianę w ostatnim kubełku (1 min). */
function rowsChartPollTick(rows) {
  if (!rows?.length) return "empty";
  const first = rows[0];
  const last = rows[rows.length - 1];
  return [
    rows.length,
    first.measured_at ?? "",
    last.measured_at ?? "",
    last.id ?? "",
    last.kw ?? "",
    last.kvar ?? "",
    last.kw_l1 ?? "",
  ].join("|");
}

function maxRowId(rows) {
  if (!rows?.length) return 0;
  return rows.reduce((max, row) => {
    const id = Number(row.id);
    return Number.isFinite(id) && id > max ? id : max;
  }, 0);
}

/** Surowy najnowszy punkt na wykresie — bez czekania na kubełek 1 min z API. */
function mergeLiveLatestIntoChart(chartRows, liveLatest, rangeKey, spanHours) {
  if (!liveLatest?.measured_at) {
    return chartRows;
  }

  const enriched = enrichMeasurementRow(liveLatest);
  const pointCount = chartRows.length > 0 ? chartRows.length + 1 : 1;
  const timeLabel = formatEnergyChartTime(enriched.measured_at, rangeKey, {
    pointCount,
    spanHours,
  });
  const liveRow = { ...enriched, timeLabel };
  const latestId = Number(liveLatest.id);

  if (!chartRows.length) {
    return [liveRow];
  }

  const last = chartRows[chartRows.length - 1];
  const lastId = Number(last.id);

  if (Number.isFinite(latestId) && Number.isFinite(lastId) && latestId === lastId) {
    return [...chartRows.slice(0, -1), { ...liveRow, timeLabel: last.timeLabel }];
  }

  if (Number.isFinite(latestId) && latestId > (Number.isFinite(lastId) ? lastId : 0)) {
    return [...chartRows, liveRow];
  }

  return chartRows;
}

function LiveKpiGrid({ row, phaseId }) {
  const keys = phaseMetricKeys(phaseId);
  const kw = row?.[keys.kw];
  const kvar = row?.[keys.kvar];
  const cosPhi = row?.[keys.cos_phi];
  const { tg_qi, tg_qi_export, tg_qc } = liveInstantTgRatios(kw, kvar);
  const status = computeStatus(kw, kvar, cosPhi);

  let tg_live = null;
  let tg_live_kind = null;
  let tg_live_mode = null;
  if (tg_qi != null) {
    tg_live = tg_qi;
    tg_live_kind = "pobór";
    tg_live_mode = "import";
  } else if (tg_qi_export != null) {
    tg_live = tg_qi_export;
    tg_live_kind = "oddawanie";
    tg_live_mode = "export";
  } else if (tg_qc != null) {
    tg_live = tg_qc;
    tg_live_kind = "Qc";
    tg_live_mode = "cap";
  }

  const kpis = {
    kw,
    kvar,
    tg_live,
    tg_live_kind,
    tg_live_mode,
    cos_phi: cosPhi,
    status,
  };

  return (
    <KpiValuesRow
      items={LIVE_KPI_TOTAL_ITEMS}
      kpis={kpis}
      variant="live"
      getTone={(item, data) => {
        if (item.status) return data.status?.tone ?? "";
        if (item.key === "tg_live") {
          if (data.tg_live_mode === "import" && data.tg_live != null && data.tg_live > 0.4) {
            return "bad";
          }
          if (data.tg_live_mode === "cap") return "warn";
          return "";
        }
        if (item.warnIf?.(data[item.key])) return "warn";
        if (item.badIf?.(data[item.key])) return "bad";
        return "";
      }}
    />
  );
}

function getWindowAvgKpiSections(windowMinutes = 15) {
  return [
    {
      id: "bilans",
      title: "Bilans",
      items: [
        { key: "active_kWh", label: "P pobrana", digits: 2, unit: "kWh" },
        { key: "active_export_kWh", label: "P oddana", digits: 2, unit: "kWh" },
        { key: "reactive_ind_import_kvarh", label: "Qi przy poborze", digits: 2, unit: "kvarh" },
        { key: "reactive_ind_export_kvarh", label: "Qi przy oddawaniu", digits: 2, unit: "kvarh" },
        { key: "reactive_ind_kvarh", label: "Qi łącznie", digits: 2, unit: "kvarh" },
        { key: "reactive_cap_import_kvarh", label: "Qc przy poborze", digits: 2, unit: "kvarh" },
        { key: "reactive_cap_export_kvarh", label: "Qc przy oddawaniu", digits: 2, unit: "kvarh" },
        { key: "reactive_cap_kvarh", label: "Qc łącznie", digits: 2, unit: "kvarh" },
      ],
    },
    {
      id: "tg",
      title: "tg",
      hint: "tg Qi / P pobrana — limit 0,4",
      items: [
        { key: "tg_qi", label: "Qi / P pobrana", digits: 3, badIf: (v) => v != null && v > 0.4 },
        { key: "tg_qi_export", label: "Qi / P oddana", digits: 3 },
        {
          key: "tg_qi_all",
          label: "sumaryczny (cała Qi / P pobrana)",
          digits: 3,
          badIf: (v) => v != null && v > 0.4,
        },
        { key: "tg_qc", label: "Qc / P pobrana", digits: 3, badIf: (v) => v != null && v > 0 },
        { key: "tg_qc_export", label: "Qc / P oddana", digits: 3, badIf: (v) => v != null && v > 0 },
      ],
    },
    {
      id: "alarmy",
      title: `Alarmy (okna ${windowMinutes} min)`,
      items: [
        { key: "excess_ind_kvarh", label: "Nadwyżka Qi", digits: 2, tone: "bad" },
        { key: "excess_cap_kvarh", label: "Nadwyżka Qc", digits: 2, tone: "warn" },
        { key: "inductive_alarm_windows", label: "Okna Qi", digits: 0, integer: true },
        { key: "capacitive_alarm_windows", label: "Okna Qc", digits: 0, integer: true },
        { key: "alarm_percent", label: "% okien", digits: 1, percent: true },
      ],
    },
  ];
}

/** Live: krótka tabela — jeden tg zależnie od znaku P/Q. Pełny podział w trybie średniej okien. */
const LIVE_KPI_TOTAL_ITEMS = [
  { key: "kw", label: "kW", digits: 2 },
  { key: "kvar", label: "kvar", digits: 2, warnIf: (v) => v != null && v < 0 },
  { key: "tg_live", label: "tg Q/P", digits: 3 },
  { key: "cos_phi", label: "cos φ", digits: 3, badIf: (v) => v != null && v < 0.93 },
  { key: "status", label: "Status", status: true },
];

const PERIOD_EXTREME_ITEMS = [
  { key: "kw", label: "kW", digits: 2 },
  { key: "kvar", label: "kvar", digits: 2, minWarn: (v) => v != null && v < 0 },
  { key: "cos_phi", label: "cos φ", digits: 3, minBad: (v) => v != null && v < 0.93 },
];

function metricColumnForPhase(phaseId, metricKey) {
  return phaseId ? `${metricKey}_${phaseId}` : metricKey;
}

function formatExtremeCell(point, digits) {
  if (!point || point.value == null || Number.isNaN(Number(point.value))) return "—";
  const when = point.measured_at
    ? formatEnergyMeasuredAtDisplay(point.measured_at)
    : "";
  return when ? `${fmtNumber(point.value, digits)} · ${when}` : fmtNumber(point.value, digits);
}

function periodPhaseHasExtremeData(stats, phaseId) {
  if (!stats?.metrics) return false;
  return PERIOD_EXTREME_ITEMS.some((item) => {
    const col = metricColumnForPhase(phaseId, item.key);
    const m = stats.metrics[col];
    return m?.min?.value != null || m?.max?.value != null;
  });
}

function PeriodExtremesTable({ stats, phases }) {
  if (!stats?.metrics || stats.sample_count === 0) return null;

  const activePhases = phases.filter((phase) => periodPhaseHasExtremeData(stats, phase.id));
  if (activePhases.length === 0) return null;

  return (
    <div className="energy-period-extremes">
      <p className="energy-kpi-source energy-period-extremes__title">
        Ekstrema okresu (surowe z bazy) · {stats.sample_count.toLocaleString("pl-PL")} pomiarów
      </p>
      <div className="energy-period-extremes__table">
        <div className="energy-period-extremes__row energy-period-extremes__row--head">
          <div className="energy-period-extremes__phase" aria-hidden="true" />
          {PERIOD_EXTREME_ITEMS.map((item) => (
            <div key={item.key} className="energy-period-extremes__metric-head">
              <div className="energy-period-extremes__metric-label">{item.label}</div>
              <div className="energy-period-extremes__minmax-labels">
                <span>Min</span>
                <span>Max</span>
              </div>
            </div>
          ))}
        </div>
        {activePhases.map((phase) => (
          <div key={phase.label} className="energy-period-extremes__row">
            <div className="energy-period-extremes__phase">{phase.label}</div>
            {PERIOD_EXTREME_ITEMS.map((item) => {
              const col = metricColumnForPhase(phase.id, item.key);
              const m = stats.metrics[col];
              const minVal = m?.min?.value;
              const maxVal = m?.max?.value;
              const minTone =
                item.minBad?.(minVal) ? "bad" : item.minWarn?.(minVal) ? "warn" : "";
              const maxTone =
                item.minBad?.(maxVal) ? "bad" : item.minWarn?.(maxVal) ? "warn" : "";
              return (
                <div key={item.key} className="energy-period-extremes__metric">
                  <div className={`energy-period-extremes__value ${minTone}`}>
                    {formatExtremeCell(m?.min, item.digits)}
                  </div>
                  <div className={`energy-period-extremes__value ${maxTone}`}>
                    {formatExtremeCell(m?.max, item.digits)}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function formatKpiValue(kpis, item) {
  if (item.status) return kpis.status?.label ?? "—";
  if (item.integer) return kpis[item.key] ?? "—";
  if (item.percent) return `${fmtNumber(kpis[item.key], item.digits)}%`;
  if (item.key === "tg_live") {
    const v = fmtNumber(kpis.tg_live, item.digits);
    if (v === "—" || !kpis.tg_live_kind) return v;
    return `${v} · ${kpis.tg_live_kind}`;
  }
  const num = fmtNumber(kpis[item.key], item.digits);
  if (num === "—" || !item.unit) return num;
  return `${num} ${item.unit}`;
}

function tauronKpiTone(item, kpis) {
  if (item.badIf?.(kpis[item.key])) return "bad";
  if (item.warnIf?.(kpis[item.key])) return "warn";
  return item.tone ?? "";
}

function KpiHeaderRow({ items, variant }) {
  return (
    <div className={`energy-kpi-row energy-kpi-row--${variant}`}>
      {items.map((item) => (
        <div key={item.key} className="energy-kpi energy-kpi--compact energy-kpi--header">
          <div className="energy-kpi-label">{item.label}</div>
        </div>
      ))}
    </div>
  );
}

function KpiValuesRow({ items, kpis, variant, getTone }) {
  return (
    <div className={`energy-kpi-row energy-kpi-row--${variant}`}>
      {items.map((item) => {
        const tone = getTone?.(item, kpis) ?? item.tone ?? "";
        return (
          <div key={item.key} className={`energy-kpi energy-kpi--compact ${tone}`}>
            <div
              className={`energy-kpi-value${item.status ? " energy-kpi-value--status" : ""}`}
            >
              {formatKpiValue(kpis, item)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PhaseSummariesTable({ phases, variant, items, renderKpis }) {
  return (
    <div className="energy-phase-summaries">
      <div className="energy-phase-summaries__table">
        <div className="energy-phase-summaries__row energy-phase-summaries__row--head">
          <div className="energy-phase-summaries__phase" aria-hidden="true" />
          <KpiHeaderRow items={items} variant={variant} />
        </div>
        {phases.map((phase) => (
          <div key={phase.label} className="energy-phase-summaries__row">
            <div className="energy-phase-summaries__phase">{phase.label}</div>
            {renderKpis(phase)}
          </div>
        ))}
      </div>
    </div>
  );
}

function TauronPhaseCard({ phase, featured = false, windowMinutes = 15 }) {
  const kpis = phase.kpis || {};
  const sections = getWindowAvgKpiSections(windowMinutes);
  return (
    <article
      className={`energy-tauron-card${featured ? " energy-tauron-card--featured" : ""}`}
    >
      <header className="energy-tauron-card__head">
        <h3 className="energy-tauron-card__title">{phase.label}</h3>
        {featured ? (
          <span className="energy-tauron-card__badge">podsumowanie okresu</span>
        ) : null}
      </header>
      {sections.map((section) => (
        <section key={section.id} className="energy-tauron-card__section">
          <div className="energy-tauron-card__section-title">{section.title}</div>
          {section.hint ? (
            <p className="energy-tauron-card__hint">{section.hint}</p>
          ) : null}
          <div className="energy-tauron-card__metrics">
            {section.items.map((item) => {
              const tone = tauronKpiTone(item, kpis);
              return (
                <div
                  key={item.key}
                  className={`energy-tauron-metric${tone ? ` energy-tauron-metric--${tone}` : ""}`}
                >
                  <span className="energy-tauron-metric__label">{item.label}</span>
                  <span className="energy-tauron-metric__value">
                    {formatKpiValue(kpis, item)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </article>
  );
}

function TauronSummariesPanel({ phases, windowMinutes = 15 }) {
  const total = phases.find((p) => p.id == null);
  const legs = phases.filter((p) => p.id != null);
  return (
    <div className="energy-tauron-summaries">
      {total ? (
        <TauronPhaseCard phase={total} featured windowMinutes={windowMinutes} />
      ) : null}
      {legs.map((phase) => (
        <details key={phase.label} className="energy-tauron-phase-fold">
          <summary className="energy-tauron-phase-fold__summary">
            {phase.label}
            <span className="energy-tauron-phase-fold__hint">podsumowanie fazy</span>
          </summary>
          <div className="energy-tauron-phase-fold__body">
            <TauronPhaseCard phase={phase} windowMinutes={windowMinutes} />
          </div>
        </details>
      ))}
    </div>
  );
}

function computeStatus(kw, kvar, cosPhi) {
  if (kvar !== null && kvar < 0) {
    return { label: "Nadkompensacja", tone: "warn" };
  }
  if (cosPhi !== null && cosPhi < 0.93) {
    return { label: "Niski cos φ", tone: "bad" };
  }
  return { label: "OK", tone: "ok" };
}

const EnergyQtoPBarPanel = memo(function EnergyQtoPBarPanel({
  chartData,
  totalPoints,
  isWindowAvgMode = false,
  windowMinutes = 15,
  extremesMode = false,
}) {
  const [hiddenKeys, setHiddenKeys] = useState(() => new Set());

  const activeSeries = Q_TO_P_BAR_SERIES.filter((s) =>
    chartData.some((r) => r[s.key] != null && !Number.isNaN(Number(r[s.key])))
  );

  if (activeSeries.length === 0) return null;

  const toggleSeries = (dataKey) => {
    if (!dataKey) return;
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(dataKey)) next.delete(dataKey);
      else next.add(dataKey);
      return next;
    });
  };

  const visibleCount = activeSeries.filter((s) => !hiddenKeys.has(s.key)).length;
  const n = chartData.length;
  const xInterval = n <= 20 ? 0 : "preserveStartEnd";
  const downsampled = totalPoints > n;
  const maxBarSize = visibleCount <= 1 ? 24 : visibleCount === 2 ? 14 : 10;

  return (
    <div className="energy-chart-panel energy-chart-panel--wide">
      <h3 className="energy-chart-panel__title">Stosunek Q do P</h3>
      <p className="energy-chart-panel__unit">
        [% mocy biernej względem czynnej{isWindowAvgMode ? ` — średnia ${windowMinutes} min` : ""}]
      </p>
      <p className="energy-chart-panel__legend-hint">
        Kliknij L1 / L2 / L3 w legendzie, aby pokazać lub ukryć serię
        {downsampled
          ? ` · wykres: ${n} z ${totalPoints} punktów${extremesMode ? " (skrajności min–max)" : " (szczyty P/Q/S)"}`
          : ""}
        {" · % = kvar / |kW| (także przy eksporcie, |P| ≥ "}
        {MIN_KW_FOR_Q_TO_P_PCT}
        {" kW)"}
      </p>
      <div className="energy-chart-panel__body">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: n > 12 ? 4 : 0 }}>
            <CartesianGrid stroke="#e9ecef" strokeDasharray="3 3" />
            <XAxis
              dataKey="timeLabel"
              tick={{ fill: "#495057", fontSize: 10 }}
              interval={xInterval}
              minTickGap={n <= 20 ? 4 : 24}
              angle={n > 14 ? -35 : 0}
              textAnchor={n > 14 ? "end" : "middle"}
              height={n > 14 ? 52 : 30}
            />
            <YAxis
              domain={[-Q_TO_P_PCT_CLAMP, Q_TO_P_PCT_CLAMP]}
              tick={{ fill: "#495057", fontSize: 10 }}
              width={48}
              tickFormatter={(v) => `${v}%`}
            />
            <ReferenceLine y={40} stroke="#e03131" strokeDasharray="4 4" label={{ value: "40%", fill: "#e03131", fontSize: 10 }} />
            <ReferenceLine y={0} stroke="#868e96" />
            <Tooltip
              contentStyle={{
                background: "#fff",
                border: "1px solid #dee2e6",
                fontSize: 12,
              }}
              labelFormatter={(_, payload) =>
                formatEnergyMeasuredAtDisplay(payload?.[0]?.payload?.measured_at ?? "")
              }
              formatter={(value, name, item) => {
                const dataKey = item?.dataKey;
                const raw = dataKey ? item?.payload?.[`${dataKey}_raw`] : null;
                const shown = value == null || Number.isNaN(Number(value)) ? "—" : `${fmtNumber(value, 1)}%`;
                if (raw != null && Math.abs(Number(raw) - Number(value)) > 0.05) {
                  return [`${shown} (rzecz: ${fmtNumber(raw, 1)}%)`, name];
                }
                return [shown, name];
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 4, cursor: "pointer" }}
              iconType="line"
              onClick={(e) => toggleSeries(e.dataKey)}
              formatter={(value, entry) => {
                const hidden = hiddenKeys.has(entry.dataKey);
                return (
                  <span
                    className={
                      hidden
                        ? "energy-legend-item energy-legend-item--hidden"
                        : "energy-legend-item"
                    }
                    style={{ color: hidden ? "#868e96" : entry.color }}
                  >
                    {value}
                  </span>
                );
              }}
            />
            {activeSeries.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                fill={s.color}
                hide={hiddenKeys.has(s.key)}
                isAnimationActive={false}
                maxBarSize={maxBarSize}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

const EnergyChartPanel = memo(function EnergyChartPanel({
  panel,
  chartData,
  showWindowAlarms = false,
  windowMinutes = 15,
}) {
  const [hiddenKeys, setHiddenKeys] = useState(() => new Set());

  const activeSeries = panel.series.filter((s) =>
    chartData.some((r) => r[s.key] != null && !Number.isNaN(Number(r[s.key])))
  );

  if (activeSeries.length === 0) return null;

  const toggleSeries = (dataKey) => {
    if (!dataKey) return;
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(dataKey)) next.delete(dataKey);
      else next.add(dataKey);
      return next;
    });
  };

  const n = chartData.length;
  const showDots = n <= 24;
  const dotRadius = n <= 8 ? 2.5 : 2;
  const lineType = n <= 2 ? "linear" : "monotone";
  const xInterval = n <= 20 ? 0 : "preserveStartEnd";

  const unitLabel = panel.unit ? `[${panel.unit}]` : "";
  const alarmBands =
    showWindowAlarms && TAURON_ALARM_PANELS.has(panel.id)
      ? chartData
          .map((row, idx) => ({ row, idx, nextLabel: chartData[idx + 1]?.timeLabel }))
          .filter(({ row }) => tauronRowHasAlarmBand(row, panel.id))
      : [];

  return (
    <div className="energy-chart-panel">
      <h3 className="energy-chart-panel__title">{panel.title}</h3>
      {unitLabel ? (
        <p className="energy-chart-panel__unit">
          {unitLabel}
          {showWindowAlarms ? ` — średnia ${windowMinutes} min` : ""}
        </p>
      ) : showWindowAlarms ? (
        <p className="energy-chart-panel__unit">średnia {windowMinutes} min</p>
      ) : null}
      <p className="energy-chart-panel__legend-hint">
        Kliknij L1 / L2 / L3 w legendzie, aby pokazać lub ukryć serię
        {showWindowAlarms && TAURON_ALARM_PANELS.has(panel.id)
          ? " · tło: czerwony = nadwyżka Qi, żółty = Qc (kvar < 0 w oknie)"
          : null}
      </p>
      <div className="energy-chart-panel__body">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: n > 12 ? 4 : 0 }}
          >
            <CartesianGrid stroke="#e9ecef" strokeDasharray="3 3" />
            {alarmBands.map(({ row, idx, nextLabel }) => (
              <ReferenceArea
                key={`alarm-${panel.id}-${idx}`}
                x1={row.timeLabel}
                x2={nextLabel ?? row.timeLabel}
                fill={tauronAlarmBandFill(row, panel.id)}
                strokeOpacity={0}
                ifOverflow="visible"
              />
            ))}
            <XAxis
              dataKey="timeLabel"
              tick={{ fill: "#495057", fontSize: 10 }}
              interval={xInterval}
              minTickGap={n <= 20 ? 4 : 24}
              angle={n > 14 ? -35 : 0}
              textAnchor={n > 14 ? "end" : "middle"}
              height={n > 14 ? 52 : 30}
            />
            <YAxis
              domain={panel.domain ?? ["auto", "auto"]}
              tick={{ fill: "#495057", fontSize: 10 }}
              width={48}
            />
            {panel.id === "tg_phi" ? (
              <ReferenceLine
                y={0.4}
                stroke="#e03131"
                strokeDasharray="4 4"
                label={{ value: "0,4", fill: "#e03131", fontSize: 10 }}
              />
            ) : null}
            {panel.id === "reactive_q" ? (
              <>
                <ReferenceLine
                  y={0}
                  stroke="#868e96"
                  strokeDasharray="4 4"
                  label={{ value: "0 kvar", fill: "#868e96", fontSize: 10 }}
                />
                <ReferenceLine
                  y={5}
                  stroke="#e03131"
                  strokeDasharray="4 4"
                  label={{ value: "5 kvar", fill: "#e03131", fontSize: 10 }}
                />
              </>
            ) : null}
            <Tooltip
              contentStyle={{
                background: "#fff",
                border: "1px solid #dee2e6",
                fontSize: 12,
              }}
              labelFormatter={(_, payload) =>
                formatEnergyMeasuredAtDisplay(
                  payload?.[0]?.payload?.measured_at ?? ""
                )
              }
            />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 4, cursor: "pointer" }}
              iconType="line"
              onClick={(e) => toggleSeries(e.dataKey)}
              formatter={(value, entry) => {
                const hidden = hiddenKeys.has(entry.dataKey);
                return (
                  <span
                    className={
                      hidden
                        ? "energy-legend-item energy-legend-item--hidden"
                        : "energy-legend-item"
                    }
                    style={{ color: hidden ? "#868e96" : entry.color }}
                  >
                    {value}
                  </span>
                );
              }}
            />
            {activeSeries.map((s) => (
              <Line
                key={s.key}
                type={lineType}
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={s.strokeWidth ?? 1}
                dot={showDots ? { r: dotRadius, strokeWidth: 0.75 } : false}
                activeDot={{ r: 3, strokeWidth: 1 }}
                connectNulls
                hide={hiddenKeys.has(s.key)}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

function deviceOptionKey(device) {
  if (device?.meter_serial) return `serial:${device.meter_serial}`;
  return `id:${device.device_id}`;
}

function deviceOptionLabel(device) {
  if (device?.meter_serial) return device.meter_serial;
  return device?.label || `Urządzenie #${device?.device_id ?? "?"}`;
}

function formatCompensationAddressLines(address) {
  if (!address) return [];
  const street = String(address.street || "").trim();
  const building = String(address.building || "").trim();
  const zip = String(address.zip || "").trim();
  const city = String(address.city || "").trim();
  const line1 = [street, building].filter(Boolean).join(" ");
  const line2 = [zip, city].filter(Boolean).join(" ");
  return [line1, line2].filter(Boolean);
}

function buildCrmLeadsReturnUrl({ mail, phone } = {}) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("page", "leads");
  const email = String(mail || "").trim();
  const tel = String(phone || "").trim();
  if (email) url.searchParams.set("mail", email);
  else if (tel) url.searchParams.set("phone", tel);
  return url.toString();
}

function dateParamForUrl(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  const datetimeMatch = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (datetimeMatch) return `${datetimeMatch[1]}T${datetimeMatch[2]}`;
  return s.slice(0, 10);
}

function syncEnergyUrl({ meterSerial, deviceId, from, to }) {
  const url = new URL(window.location.href);
  url.searchParams.set("page", "energy");
  if (meterSerial) {
    url.searchParams.set("meter_serial", meterSerial);
    url.searchParams.delete("device_id");
    url.searchParams.delete("deviceId");
  } else if (deviceId) {
    url.searchParams.set("device_id", String(deviceId));
    url.searchParams.delete("meter_serial");
    url.searchParams.delete("serial");
  }
  const fromVal = from != null ? dateParamForUrl(from) : url.searchParams.get("from");
  const toVal = to != null ? dateParamForUrl(to) : url.searchParams.get("to");
  if (fromVal) url.searchParams.set("from", fromVal);
  if (toVal) url.searchParams.set("to", toVal);
  window.history.replaceState(null, "", url.toString());
}

function EnergyDashboard({
  initialDeviceId = null,
  initialMeterSerial = null,
  initialFrom = null,
  initialTo = null,
  compensationAddress = null,
  crmMail = "",
  crmPhone = "",
}) {
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(true);
  const [devicesError, setDevicesError] = useState(null);
  const [selectedMeterSerial, setSelectedMeterSerial] = useState(initialMeterSerial);
  const [selectedDeviceId, setSelectedDeviceId] = useState(
    initialDeviceId > 0 ? initialDeviceId : null
  );
  const initialRange = customRangeFromUrlParams(initialFrom, initialTo);
  const [rangeKey, setRangeKey] = useState(initialRange.isCustom ? "custom" : "24h");
  const [data, setData] = useState([]);
  const [liveLatest, setLiveLatest] = useState(null);
  const [availableColumns, setAvailableColumns] = useState([]);
  const [warning, setWarning] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [testMeterRunning, setTestMeterRunning] = useState(false);
  const [testMeterTick, setTestMeterTick] = useState(0);
  const [testMeterStatus, setTestMeterStatus] = useState(null);
  const [testMeterError, setTestMeterError] = useState(null);
  const [dataHint, setDataHint] = useState(null);
  const [pointCount, setPointCount] = useState(0);
  const [periodStats, setPeriodStats] = useState(null);
  const [periodStatsLoading, setPeriodStatsLoading] = useState(false);
  const [customFrom, setCustomFrom] = useState(initialRange.customFrom);
  const [customTo, setCustomTo] = useState(initialRange.customTo);
  const [activeSpanHours, setActiveSpanHours] = useState(24);
  const [activeInterval, setActiveInterval] = useState("1min");
  const [windowAvgMinutes, setWindowAvgMinutes] = useState(null);
  const [extremesMode, setExtremesMode] = useState(readStoredExtremesMode);
  const [refreshSec, setRefreshSec] = useState(readStoredRefreshSec);
  const [refreshDraft, setRefreshDraft] = useState(() => String(readStoredRefreshSec()));
  const refreshSecRef = useRef(refreshSec);
  refreshSecRef.current = refreshSec;

  const deviceQuery = useMemo(
    () => ({
      deviceId: selectedDeviceId,
      meterSerial: selectedMeterSerial,
    }),
    [selectedDeviceId, selectedMeterSerial]
  );

  const hasDeviceSelected = Boolean(
    selectedMeterSerial || (selectedDeviceId != null && selectedDeviceId >= 1)
  );

  const selectedDeviceLabel = useMemo(() => {
    if (selectedMeterSerial) return selectedMeterSerial;
    if (selectedDeviceId) return `Urządzenie #${selectedDeviceId}`;
    return "—";
  }, [selectedMeterSerial, selectedDeviceId]);

  const selectedDeviceKey = useMemo(() => {
    if (selectedMeterSerial) return `serial:${selectedMeterSerial}`;
    if (selectedDeviceId) return `id:${selectedDeviceId}`;
    return "";
  }, [selectedMeterSerial, selectedDeviceId]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setDevicesLoading(true);
      try {
        const res = await fetchEnergyDevices();
        if (cancelled) return;
        const list = Array.isArray(res?.devices) ? res.devices : [];
        setDevices(list);
        setDevicesError(null);

        if (initialMeterSerial) {
          const serial = String(initialMeterSerial).trim();
          const match = list.find(
            (d) => String(d.meter_serial || "").trim() === serial
          );
          setSelectedMeterSerial(serial);
          setSelectedDeviceId(match?.device_id ?? (initialDeviceId > 0 ? initialDeviceId : null));
          if (!match) {
            setDevices([{ meter_serial: serial, device_id: null, label: serial }, ...list]);
          }
          return;
        }

        if (initialDeviceId > 0) {
          const match =
            list.find((d) => d.device_id === initialDeviceId && d.meter_serial) ||
            list.find((d) => d.device_id === initialDeviceId);
          if (match?.meter_serial) {
            setSelectedMeterSerial(match.meter_serial);
          }
          setSelectedDeviceId(initialDeviceId);
          return;
        }

        if (list.length > 0) {
          const first = list[0];
          setSelectedMeterSerial(first.meter_serial || null);
          setSelectedDeviceId(first.device_id);
          syncEnergyUrl({
            meterSerial: first.meter_serial || null,
            deviceId: first.device_id,
          });
        }
      } catch (e) {
        if (!cancelled) {
          setDevicesError(e?.message || "Nie udało się pobrać listy liczników");
        }
      } finally {
        if (!cancelled) setDevicesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialDeviceId, initialMeterSerial]);

  const handleDeviceChange = useCallback(
    (event) => {
      const key = event.target.value;
      const device = devices.find((d) => deviceOptionKey(d) === key);
      if (!device) return;
      setSelectedMeterSerial(device.meter_serial || null);
      setSelectedDeviceId(device.device_id);
      syncEnergyUrl({
        meterSerial: device.meter_serial || null,
        deviceId: device.device_id,
      });
    },
    [devices]
  );

  const persistRefreshSec = useCallback((seconds) => {
    const clamped = clampRefreshSec(seconds);
    setRefreshSec(clamped);
    setRefreshDraft(String(clamped));
    try {
      localStorage.setItem(REFRESH_SEC_STORAGE_KEY, String(clamped));
    } catch {
      /* ignore */
    }
    return clamped;
  }, []);

  const handleRefreshSecInput = useCallback(
    (raw) => {
      setRefreshDraft(raw);
      const n = parseInt(String(raw).trim(), 10);
      if (!Number.isFinite(n)) return;
      if (n >= MIN_REFRESH_SEC && n <= MAX_REFRESH_SEC) {
        persistRefreshSec(n);
      }
    },
    [persistRefreshSec]
  );

  const normalizeRefreshSecInput = useCallback(() => {
    persistRefreshSec(parseInt(refreshDraft.trim(), 10));
  }, [persistRefreshSec, refreshDraft]);

  const loadRequestIdRef = useRef(0);
  const prevLoadRef = useRef(null);

  const load = useCallback(async (opts = {}) => {
    if (!hasDeviceSelected) return;

    const requestId = ++loadRequestIdRef.current;
    const showLoading = opts.showLoading ?? false;
    if (showLoading) setLoading(true);
    // Podczas symulatora zawsze ostatnia 1 h — nowe zapisy nie „wypadają” z wąskiego okresu własnego
    const effectiveRangeKey = opts.rangeKey ?? (testMeterRunning ? "1h" : rangeKey);
    const effectiveWindowAvgMinutes =
      opts.windowAvgMinutes !== undefined ? opts.windowAvgMinutes : windowAvgMinutes;
    const effectiveExtremesMode = opts.extremesMode ?? extremesMode;
    let query;
    try {
      query = buildMeasurementQuery(effectiveRangeKey, customFrom, customTo, {
        windowAvgMinutes: effectiveWindowAvgMinutes,
      });
    } catch (e) {
      if (requestId === loadRequestIdRef.current) {
        setError(e?.message || "Nieprawidłowy zakres dat");
        setLoading(false);
      }
      return;
    }
    const { from, to, interval, spanHours } = query;
    const chartInterval =
      effectiveExtremesMode && !effectiveWindowAvgMinutes
        ? EXTREMES_INTERVAL
        : interval;
    const fetchStats = effectiveExtremesMode && (!opts.silentPoll || opts.force);
    if (fetchStats) {
      setPeriodStatsLoading(true);
    }
    try {
      const tasks = [
        fetchEnergyMeasurements({
          ...deviceQuery,
          from,
          to,
          interval: chartInterval,
        }),
        fetchLatestMeasurement(deviceQuery),
      ];
      if (fetchStats) {
        tasks.push(fetchPeriodStats({ ...deviceQuery, from, to }));
      }
      const results = await Promise.all(tasks);
      const res = results[0];
      const latestRes = results[1];
      const statsRes = fetchStats ? results[2] : null;
      if (requestId !== loadRequestIdRef.current) return;

      if (!res?.success) {
        throw new Error(res?.error || "Nie udało się pobrać pomiarów");
      }
      const rows = Array.isArray(res.data) ? res.data : [];
      const nextLatest = latestRes?.latest ?? res.latest ?? null;
      const latestId = Number(nextLatest?.id);
      setActiveSpanHours(spanHours);
      setData((prev) => {
        if (!opts.force && opts.silentPoll && prev.length > 0 && rows.length > 0) {
          const rowsMaxId = maxRowId(rows);
          const prevMaxId = maxRowId(prev);
          const latestNotAhead =
            Number.isFinite(latestId) && latestId <= rowsMaxId && latestId <= prevMaxId;
          if (rowsChartPollTick(prev) === rowsChartPollTick(rows) && latestNotAhead) {
            return prev;
          }
        }
        return rows;
      });
      setPointCount(rows.length);
      setActiveInterval(res.interval ?? chartInterval);
      setAvailableColumns(Array.isArray(res.columns) ? res.columns : []);
      setWarning(res.warning ?? null);
      setLiveLatest(nextLatest);
      if (fetchStats) {
        setPeriodStats(statsRes?.success ? statsRes.stats ?? null : null);
      } else if (!effectiveExtremesMode) {
        setPeriodStats(null);
      }
      if (res.interval === EXTREMES_INTERVAL && res.extremes_meta) {
        const meta = res.extremes_meta;
        setDataHint(
          `Wykres skrajności (surowe z bazy): ${meta.chart_points} punktów z ${Number(meta.sample_count).toLocaleString("pl-PL")} pomiarów w okresie` +
            (meta.bucket_seconds > 0 ? ` · kubełek ~${meta.bucket_seconds} s` : "")
        );
      } else if (res.sparse_fallback) {
        setDataHint(
          `Mało danych w okresie — pokazano ${rows.length} surowych pomiarów (bez uśredniania ${res.interval_requested}).`
        );
      } else if (rows.length > 0 && rows.length < 12) {
        setDataHint(`W bazie jest ${rows.length} punktów w tym zakresie — wykresy pokażą każdy zapis.`);
      } else {
        setDataHint(null);
      }
      setError(null);
      setLastUpdated(new Date());
    } catch (e) {
      if (requestId === loadRequestIdRef.current) {
        setError(e?.message || "Błąd pobierania danych");
      }
    } finally {
      if (requestId === loadRequestIdRef.current) {
        setLoading(false);
        if (fetchStats) {
          setPeriodStatsLoading(false);
        }
      }
    }
  }, [deviceQuery, hasDeviceSelected, rangeKey, customFrom, customTo, testMeterRunning, windowAvgMinutes, extremesMode]);

  useEffect(() => {
    let cancelled = false;
    let timeoutId;
    const isNewQuery = prevLoadRef.current !== load;
    prevLoadRef.current = load;

    const poll = async (withSpinner = false) => {
      if (cancelled) return;
      await load({ showLoading: withSpinner, silentPoll: !withSpinner });
      if (cancelled) return;
      timeoutId = window.setTimeout(() => poll(false), refreshSecRef.current * 1000);
    };

    poll(isNewQuery);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [load, refreshSec]);

  useEffect(() => {
    if (windowAvgMinutes && isWindowAvgInterval(activeInterval)) return undefined;

    let cancelled = false;
    let timeoutId;

    const pollLatestOnly = async () => {
      if (cancelled || !hasDeviceSelected) return;
      try {
        const latestRes = await fetchLatestMeasurement(deviceQuery);
        if (cancelled || !latestRes?.success) return;
        const next = latestRes.latest ?? null;
        if (next) {
          setLiveLatest((prev) => {
            const prevId = Number(prev?.id);
            const nextId = Number(next.id);
            if (prevId === nextId && prev?.measured_at === next.measured_at && prev?.kw === next.kw) {
              return prev;
            }
            return next;
          });
          setLastUpdated(new Date());
        }
      } catch {
        /* ignore — pełny load za chwilę */
      }
      if (!cancelled) {
        timeoutId = window.setTimeout(pollLatestOnly, FAST_LATEST_POLL_SEC * 1000);
      }
    };

    pollLatestOnly();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [deviceQuery, hasDeviceSelected, windowAvgMinutes, activeInterval]);

  const writeTestSample = useCallback(
    async (tick) => {
      const res = await insertTestMeasurement({ deviceId: selectedDeviceId, tick });
      if (!res?.success) {
        throw new Error(res?.error || "Zapis testowy nie powiódł się");
      }
      if (res.table_created) {
        setWarning(null);
      }
      const createdNote = res.table_created
        ? " · utworzono tabelę energy_measurements"
        : "";
      setTestMeterStatus(
        `Zapisano pomiar testowy · kW=${res.inserted?.kw ?? "—"} · ${res.inserted?.measured_at ?? ""}${createdNote}`
      );
      setTestMeterError(null);
      await load({ rangeKey: "1h", force: true });
    },
    [selectedDeviceId, load]
  );

  const startTestMeter = useCallback(async () => {
    if (!window.confirm("Czy na pewno uruchomić dane testowe z licznika?\n\nSymulator będzie zapisywał pomiary testowe do bazy co kilka sekund.")) {
      return;
    }
    setTestMeterError(null);
    setRangeKey("1h");
    const now = new Date();
    setCustomTo(toDatetimeLocalValue(now));
    setCustomFrom(toDatetimeLocalValue(new Date(now.getTime() - 60 * 60 * 1000)));
    try {
      setTestMeterRunning(true);
      setTestMeterTick(0);
      await writeTestSample(0);
    } catch (e) {
      setTestMeterError(e?.message || "Nie udało się uruchomić symulatora");
      setTestMeterRunning(false);
    }
  }, [writeTestSample]);

  const stopTestMeter = useCallback(() => {
    setTestMeterRunning(false);
    setTestMeterStatus("Symulator testowy zatrzymany.");
  }, []);

  useEffect(() => {
    if (!testMeterRunning) return undefined;

    const id = setInterval(() => {
      setTestMeterTick((prev) => {
        const next = prev + 1;
        writeTestSample(next).catch((e) => {
          setTestMeterError(e?.message || "Błąd zapisu testowego");
          setTestMeterRunning(false);
        });
        return next;
      });
    }, TEST_METER_INTERVAL_MS);

    return () => clearInterval(id);
  }, [testMeterRunning, writeTestSample]);

  const baseChartData = useMemo(
    () =>
      data.map((row) => {
        const enriched = enrichMeasurementRow(row);
        return {
          ...enriched,
          timeLabel: formatEnergyChartTime(enriched.measured_at, rangeKey, {
            pointCount: data.length,
            spanHours: activeSpanHours,
          }),
        };
      }),
    [data, rangeKey, activeSpanHours]
  );

  const chartData = useMemo(() => {
    if (windowAvgMinutes && isWindowAvgInterval(activeInterval)) {
      return baseChartData;
    }
    return mergeLiveLatestIntoChart(
      baseChartData,
      liveLatest,
      rangeKey,
      activeSpanHours
    );
  }, [baseChartData, liveLatest, windowAvgMinutes, activeInterval, rangeKey, activeSpanHours]);

  const displayChartData = useMemo(() => {
    if (activeInterval === EXTREMES_INTERVAL) {
      return chartData;
    }
    return downsampleChartRows(chartData, MAX_CHART_POINTS, { extremesMode });
  }, [chartData, extremesMode, activeInterval]);

  const presentKeys = useMemo(
    () => collectPresentNumericKeys(chartData),
    [chartData]
  );

  const applyRangePreset = useCallback(
    (key) => {
      setRangeKey(key);
      load({ rangeKey: key, showLoading: true, force: true });
    },
    [load]
  );

  const applyCustomRange = useCallback(() => {
    setRangeKey("custom");
    syncEnergyUrl({
      meterSerial: selectedMeterSerial,
      deviceId: selectedDeviceId,
      from: customFrom,
      to: customTo,
    });
    load({ rangeKey: "custom", showLoading: true, force: true });
  }, [load, selectedMeterSerial, selectedDeviceId, customFrom, customTo]);

  const selectWindowAvgMinutes = useCallback(
    (minutes) => {
      setWindowAvgMinutes((prev) => {
        const next = prev === minutes ? null : minutes;
        load({ windowAvgMinutes: next, showLoading: true, force: true });
        return next;
      });
    },
    [load]
  );

  const toggleExtremesMode = useCallback(() => {
    setExtremesMode((on) => {
      const next = !on;
      try {
        localStorage.setItem(EXTREMES_STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      if (!next) {
        setPeriodStats(null);
        setPeriodStatsLoading(false);
      } else {
        setPeriodStatsLoading(true);
        load({ force: true });
      }
      return next;
    });
  }, [load]);

  const formatRangeLabel = () => {
    if (rangeKey !== "custom") return null;
    try {
      const q = buildMeasurementQuery("custom", customFrom, customTo);
      const fromD = new Date(customFrom);
      const toD = new Date(customTo);
      return `Okres: ${fromD.toLocaleString("pl-PL")} – ${toD.toLocaleString("pl-PL")}`;
    } catch {
      return "Okres własny";
    }
  };

  const visiblePanels = useMemo(
    () => ENERGY_CHART_PANELS.filter((panel) => panelHasData(panel, presentKeys)),
    [presentKeys]
  );

  const showQtoP = useMemo(() => hasQtoPChartData(presentKeys), [presentKeys]);

  const isWindowAvgMode =
    windowAvgMinutes != null && isWindowAvgInterval(activeInterval);
  const activeWindowMinutes =
    windowMinutesFromInterval(activeInterval) ?? windowAvgMinutes ?? 15;

  const liveKpiRow = useMemo(() => {
    if (isWindowAvgMode || !liveLatest) return null;
    return liveLatest;
  }, [isWindowAvgMode, liveLatest]);

  const tauronLatestRow = useMemo(() => {
    if (!data.length) return null;
    return data[data.length - 1];
  }, [data]);

  const tauronPhaseSummaries = useMemo(() => {
    if (!isWindowAvgMode || !data.length) return [];
    return ENERGY_PHASE_SUMMARIES.filter((phase) =>
      tauronPhaseHasSummaryData(data, phase.id)
    ).map((phase) => ({
      ...phase,
      kpis: computeTauronKpis(data, phase.id),
    }));
  }, [isWindowAvgMode, data]);

  const livePhaseSummaries = useMemo(() => {
    if (isWindowAvgMode || !liveKpiRow) return [];
    return ENERGY_PHASE_SUMMARIES.filter((phase) =>
      phaseHasMetricData(data, phase.id, liveKpiRow)
    );
  }, [isWindowAvgMode, data, liveKpiRow]);

  return (
    <div className="energy-energy-page">
      <header className="energy-energy-header">
        <div>
          <a className="energy-back-to-crm" href={buildCrmLeadsReturnUrl({ mail: crmMail, phone: crmPhone })}>
            ← Powrót do CRM
          </a>
          <h1>Monitoring energii</h1>
          {formatCompensationAddressLines(compensationAddress).length > 0 ? (
            <div className="energy-compensation-address">
              <div className="energy-compensation-address__label">Adres kompensacji</div>
              {formatCompensationAddressLines(compensationAddress).map((line) => (
                <div key={line} className="energy-compensation-address__line">
                  {line}
                </div>
              ))}
            </div>
          ) : null}
          <div className="energy-device-select">
            <label className="energy-device-select__label" htmlFor="energy-meter-serial">
              Licznik (serial)
            </label>
            <select
              id="energy-meter-serial"
              className="energy-device-select__input"
              value={selectedDeviceKey}
              onChange={handleDeviceChange}
              disabled={devicesLoading || testMeterRunning || devices.length === 0}
            >
              {devices.length === 0 ? (
                <option value="">
                  {devicesLoading ? "Ładowanie liczników…" : "Brak liczników w bazie"}
                </option>
              ) : null}
              {devices.map((device) => (
                <option key={deviceOptionKey(device)} value={deviceOptionKey(device)}>
                  {deviceOptionLabel(device)}
                  {device.device_id ? ` · agent #${device.device_id}` : ""}
                </option>
              ))}
            </select>
          </div>
          <p className="sub">
            {selectedDeviceLabel}
            {lastUpdated
              ? ` · odświeżono ${lastUpdated.toLocaleTimeString("pl-PL")}`
              : ""}
            {rangeKey === "custom" && formatRangeLabel() ? (
              <>
                <br />
                <span>{formatRangeLabel()}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="energy-header-actions">
          <div className="energy-range-btns">
            {Object.entries(RANGE_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                className={rangeKey === key ? "active" : ""}
                onClick={() => applyRangePreset(key)}
                disabled={testMeterRunning}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className={`energy-btn-window-avg ${windowAvgMinutes === 10 ? "active" : ""}`}
              onClick={() => selectWindowAvgMinutes(10)}
              disabled={testMeterRunning}
              title="Agregacja 10 min (okna zegarowe)"
            >
              Średnia 10 min
            </button>
            <button
              type="button"
              className={`energy-btn-window-avg ${windowAvgMinutes === 15 ? "active" : ""}`}
              onClick={() => selectWindowAvgMinutes(15)}
              disabled={testMeterRunning}
              title="Agregacja 15 min (okna zegarowe)"
            >
              Średnia 15 min
            </button>
            <button
              type="button"
              className={`energy-btn-extremes ${extremesMode ? "active" : ""}`}
              onClick={toggleExtremesMode}
              disabled={testMeterRunning}
              title="Wykres: min i max P, Q, S w każdym przedziale (szczyty i dołki, m.in. nadkompensacja)"
            >
              Skrajności
            </button>
          </div>
          <div className="energy-custom-range">
            <span className="energy-custom-range__label">Okres od – do:</span>
            <input
              type="datetime-local"
              className="energy-datetime-input"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              disabled={testMeterRunning}
              aria-label="Data od"
            />
            <span className="energy-custom-range__sep">–</span>
            <input
              type="datetime-local"
              className="energy-datetime-input"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              disabled={testMeterRunning}
              aria-label="Data do"
            />
            <button
              type="button"
              className={`energy-btn-apply-range ${rangeKey === "custom" ? "active" : ""}`}
              onClick={applyCustomRange}
              disabled={testMeterRunning}
            >
              Pokaż okres
            </button>
          </div>
          <div className="energy-refresh-setting">
            <label className="energy-refresh-setting__label" htmlFor="energy-refresh-sec">
              Odświeżanie co
            </label>
            <input
              id="energy-refresh-sec"
              type="number"
              className="energy-refresh-input"
              min={MIN_REFRESH_SEC}
              max={MAX_REFRESH_SEC}
              step={1}
              value={refreshDraft}
              onChange={(e) => handleRefreshSecInput(e.target.value)}
              onBlur={normalizeRefreshSecInput}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  normalizeRefreshSecInput();
                  e.currentTarget.blur();
                }
              }}
              disabled={testMeterRunning}
              aria-label="Odświeżanie w sekundach"
            />
            <span className="energy-refresh-setting__unit">s</span>
          </div>
          <div className="energy-test-btns">
            <button
              type="button"
              className="energy-btn-test energy-btn-test--start"
              onClick={startTestMeter}
              disabled={testMeterRunning}
            >
              Uruchom dane testowe z licznika
            </button>
            <button
              type="button"
              className="energy-btn-test energy-btn-test--stop"
              onClick={stopTestMeter}
              disabled={!testMeterRunning}
            >
              Stop dane testowe z licznika
            </button>
          </div>
        </div>
      </header>

      {error ? <div className="energy-alert error">{error}</div> : null}
      {warning && !error ? <div className="energy-alert warn">{warning}</div> : null}
      {dataHint && !error ? <div className="energy-alert energy-alert--info">{dataHint}</div> : null}
      {devicesError ? <div className="energy-alert error">{devicesError}</div> : null}
      {testMeterRunning ? (
        <div className="energy-alert energy-alert--test">
          Symulator licznika <strong>włączony</strong> — zapis do bazy co {TEST_METER_INTERVAL_MS / 1000} s
          (jak MQTT listener).
          <br />
          <span style={{ fontSize: 12, opacity: 0.9 }}>
            POST: <code>{energyInsertTestUrl()}</code>
          </span>
        </div>
      ) : null}
      {testMeterStatus && !testMeterError ? (
        <div className="energy-alert energy-alert--info">{testMeterStatus}</div>
      ) : null}
      {testMeterError ? <div className="energy-alert error">{testMeterError}</div> : null}

      {loading && !data.length ? <p className="energy-footer">Ładowanie pomiarów…</p> : null}

      {!isWindowAvgMode && liveLatest?.id != null ? (
        <p className="energy-kpi-source">
          {selectedDeviceLabel} · najnowszy wpis (max id) — {liveLatest.id}
          · {formatEnergyMeasuredAtDisplay(liveLatest.measured_at)} (PL)
          · {formatEnergyMeasuredAtUtc(liveLatest.measured_at)} UTC
          {activeInterval !== "raw" && activeInterval !== EXTREMES_INTERVAL ? ` · wykres: ${activeInterval}` : null}
          {activeInterval === EXTREMES_INTERVAL ? " · wykres: skrajności (surowe)" : null}
        </p>
      ) : !isWindowAvgMode && !loading ? (
        <p className="energy-kpi-source energy-kpi-source--warn">
          Brak najnowszego pomiaru dla licznika {selectedDeviceLabel} — sprawdź get_measurements.php
          (latest_only).
        </p>
      ) : null}
      {isWindowAvgMode && tauronLatestRow?.id != null ? (
        <p className="energy-kpi-source">
          Ostatnie okno {activeWindowMinutes} min — id {tauronLatestRow.id}
          · {formatEnergyMeasuredAtDisplay(tauronLatestRow.measured_at)}
          {data.length > 0 ? ` · podsumowania: suma ${data.length} okien` : null}
        </p>
      ) : null}

      {isWindowAvgMode && tauronPhaseSummaries.length > 0 ? (
        <TauronSummariesPanel
          phases={tauronPhaseSummaries}
          windowMinutes={activeWindowMinutes}
        />
      ) : !isWindowAvgMode && livePhaseSummaries.length > 0 ? (
        <>
          <PhaseSummariesTable
            phases={livePhaseSummaries}
            variant="live"
            items={LIVE_KPI_TOTAL_ITEMS}
            renderKpis={(phase) => <LiveKpiGrid row={liveKpiRow} phaseId={phase.id} />}
          />
          {extremesMode && periodStatsLoading ? (
            <p className="energy-alert energy-alert--info energy-period-extremes__loading">
              Ładowanie ekstrem okresu (surowe min/max z bazy)…
            </p>
          ) : null}
          {extremesMode && !periodStatsLoading ? (
            <PeriodExtremesTable stats={periodStats} phases={livePhaseSummaries} />
          ) : null}
        </>
      ) : null}

      {!loading && chartData.length === 0 && !error ? (
        <p className="energy-footer">
          Brak pomiarów w wybranym zakresie. Upewnij się, że listener MQTT zapisuje dane do
          tabeli energy_measurements.
        </p>
      ) : null}

      {chartData.length > 0 && (visiblePanels.length > 0 || showQtoP) ? (
        <div className="energy-charts-grid">
          {showQtoP ? (
            <EnergyQtoPBarPanel
              chartData={displayChartData}
              totalPoints={chartData.length}
              isWindowAvgMode={isWindowAvgMode}
              windowMinutes={activeWindowMinutes}
              extremesMode={extremesMode}
            />
          ) : null}
          {visiblePanels.map((panel) => (
            <EnergyChartPanel
              key={panel.id}
              panel={panel}
              chartData={displayChartData}
              showWindowAlarms={isWindowAvgMode}
              windowMinutes={activeWindowMinutes}
            />
          ))}
        </div>
      ) : null}

      {chartData.length > 0 && visiblePanels.length === 0 ? (
        <p className="energy-footer">
          Są wpisy w bazie, ale brak kolumn fazowych. Uruchom schema_energy_measurements_alter.sql
          na serwerze.
        </p>
      ) : null}

      <p className="energy-footer">
        Auto-odświeżanie co {refreshSec} s (wykres) · najnowszy punkt co {FAST_LATEST_POLL_SEC} s
        {isWindowAvgMode
          ? ` · tryb średnia ${activeWindowMinutes} min (okna zegarowe)`
          : ""}
        {pointCount > 0 ? ` · ${pointCount} punktów w bazie` : ""}
        {chartData.length > displayChartData.length && activeInterval !== EXTREMES_INTERVAL
          ? extremesMode
            ? ` · wykresy: max ${MAX_CHART_POINTS} punktów (skrajności min–max)`
            : ` · wykresy: max ${MAX_CHART_POINTS} punktów (szczyty P/Q/S)`
          : ""}
        {activeInterval === EXTREMES_INTERVAL
          ? ` · wykresy: skrajności surowe z bazy (${displayChartData.length} pkt.)`
          : ""}
        {extremesMode && activeInterval !== EXTREMES_INTERVAL && chartData.length <= displayChartData.length
          ? " · wykresy: tryb skrajności (frontend)"
          : ""}
      </p>
    </div>
  );
}

export default EnergyDashboard;
