<?php

/**
 * Clock-aligned average windows (e.g. 00:00–00:10 / 00:00–00:15).
 * Read-only aggregation from energy_measurements — nothing is written to DB.
 *
 * Historically named energy_tauron15 (OSD 15-min billing style); also used for avg10.
 */

require_once __DIR__ . '/energy_fields.php';
require_once __DIR__ . '/energy_device_filter.php';

/** Kolumny uśredniane w oknie zegarowym (totale + fazy, gdy są w tabeli). */
function energy_tauron15_avg_columns(array $resolvedColumns)
{
    $wanted = array(
        'kw',
        'kvar',
        'kva',
        'cos_phi',
        'tg_phi',
        'kw_l1',
        'kw_l2',
        'kw_l3',
        'kvar_l1',
        'kvar_l2',
        'kvar_l3',
        'kva_l1',
        'kva_l2',
        'kva_l3',
        'cos_phi_l1',
        'cos_phi_l2',
        'cos_phi_l3',
        'tg_phi_l1',
        'tg_phi_l2',
        'tg_phi_l3',
        'voltage_l1',
        'voltage_l2',
        'voltage_l3',
        'current_l1',
        'current_l2',
        'current_l3',
        'thdu_l1',
        'thdu_l2',
        'thdu_l3',
        'thdi_l1',
        'thdi_l2',
        'thdi_l3',
    );
    $out = array();
    foreach ($wanted as $col) {
        if (in_array($col, $resolvedColumns, true)) {
            $out[] = $col;
        }
    }

    return $out;
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param array $resolvedColumns
 * @param int $windowSeconds clock window length (600 = 10 min, 900 = 15 min)
 * @return array
 */
function energy_fetch_clock_avg_windows(PDO $pdo, array $deviceFilter, $from, $to, array $resolvedColumns, $windowSeconds = 900)
{
    if (!in_array('kw', $resolvedColumns, true) || !in_array('kvar', $resolvedColumns, true)) {
        return array();
    }

    $windowSeconds = (int) $windowSeconds;
    if ($windowSeconds < 60) {
        $windowSeconds = 900;
    }

    $avgCols = energy_tauron15_avg_columns($resolvedColumns);
    $avgParts = array();
    foreach ($avgCols as $col) {
        $avgParts[] = 'AVG(' . $col . ') AS ' . $col;
    }

    $where = energy_device_where_clause($deviceFilter);
    $whereSql = $where['sql'];

    $sql = '
        SELECT
            FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(measured_at) / ' . $windowSeconds . ') * ' . $windowSeconds . ') AS window_start,
            COUNT(*) AS samples_count,
            MAX(id) AS id,
            ' . implode(",\n            ", $avgParts) . '
        FROM energy_measurements
        WHERE ' . $whereSql . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
        GROUP BY FLOOR(UNIX_TIMESTAMP(measured_at) / ' . $windowSeconds . ')
        ORDER BY window_start ASC
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->execute(array_merge($where['params'], array(
        ':from_dt' => $from,
        ':to_dt' => $to,
    )));

    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $data = array();
    foreach ($rows as $row) {
        $data[] = energy_format_tauron15_row($row, $windowSeconds);
    }

    return $data;
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param array $resolvedColumns
 * @return array
 */
function energy_fetch_tauron15_windows(PDO $pdo, array $deviceFilter, $from, $to, array $resolvedColumns)
{
    return energy_fetch_clock_avg_windows($pdo, $deviceFilter, $from, $to, $resolvedColumns, 900);
}

/**
 * Metryki okna zegarowego — Qi/Qc jak ćwiartki 4Q:
 * - P > 0, Q > 0 → Qi przy poborze (Q1) → tg / limit OSD 0,4
 * - P < 0, Q > 0 → Qi przy oddawaniu (Q2)
 * - P > 0, Q < 0 → Qc przy poborze (Q4)
 * - P < 0, Q < 0 → Qc przy oddawaniu (Q3)
 *
 * @param float|null $pAvg średnie kW w oknie
 * @param float|null $qAvg średnie kvar w oknie
 * @param int $windowSeconds długość okna (energia ≈ P × h)
 * @return array
 */
function energy_tauron15_window_energy_metrics($pAvg, $qAvg, $windowSeconds = 900)
{
    $windowSeconds = (int) $windowSeconds;
    if ($windowSeconds < 60) {
        $windowSeconds = 900;
    }
    $hours = $windowSeconds / 3600.0;

    $activeNetKwh = $pAvg !== null ? round($pAvg * $hours, 4) : null;
    $activeImportKwh = ($pAvg !== null && $pAvg > 0.0) ? round($pAvg * $hours, 4) : 0.0;
    $activeExportKwh = ($pAvg !== null && $pAvg < 0.0) ? round(abs($pAvg) * $hours, 4) : 0.0;

    $qiImport = 0.0;
    $qiExport = 0.0;
    $qcImport = 0.0;
    $qcExport = 0.0;

    if ($qAvg !== null) {
        $qEnergy = round(abs($qAvg) * $hours, 4);
        if ($qAvg > 0.0) {
            if ($pAvg !== null && $pAvg > 0.0) {
                $qiImport = $qEnergy;
            } elseif ($pAvg !== null && $pAvg < 0.0) {
                $qiExport = $qEnergy;
            } else {
                $qiExport = $qEnergy;
            }
        } elseif ($qAvg < 0.0) {
            if ($pAvg !== null && $pAvg > 0.0) {
                $qcImport = $qEnergy;
            } elseif ($pAvg !== null && $pAvg < 0.0) {
                $qcExport = $qEnergy;
            } else {
                // P ≈ 0: Qc traktuj jak przy oddawaniu (diagnostyka)
                $qcExport = $qEnergy;
            }
        }
    }

    $reactiveIndKvarh = round($qiImport + $qiExport, 4);
    $reactiveCapKvarh = round($qcImport + $qcExport, 4);

    // Limit / nadwyżka tylko od Qi przy poborze; Qc płatna od pierwszej kvarh
    $limitIndKvarh = $activeImportKwh * 0.4;
    $excessIndKvarh = round(max($qiImport - $limitIndKvarh, 0.0), 4);
    $excessCapKvarh = round($reactiveCapKvarh, 4);

    return array(
        'active_kWh' => $activeImportKwh,
        'active_net_kWh' => $activeNetKwh,
        'active_import_kWh' => $activeImportKwh,
        'active_export_kWh' => $activeExportKwh,
        'reactive_ind_kvarh' => $reactiveIndKvarh,
        'reactive_ind_import_kvarh' => $qiImport,
        'reactive_ind_export_kvarh' => $qiExport,
        'reactive_cap_kvarh' => $reactiveCapKvarh,
        'reactive_cap_import_kvarh' => $qcImport,
        'reactive_cap_export_kvarh' => $qcExport,
        'excess_ind_kvarh' => $excessIndKvarh,
        'excess_cap_kvarh' => $excessCapKvarh,
        'inductive_alarm' => $excessIndKvarh > 0.0,
        'capacitive_alarm' => $excessCapKvarh > 0.0,
    );
}

/**
 * @param array $metrics from energy_tauron15_window_energy_metrics
 * @param string $suffix e.g. '' or '_l1'
 * @return array
 */
function energy_tauron15_apply_metrics_suffix(array $metrics, $suffix)
{
    $out = array();
    foreach ($metrics as $key => $value) {
        $out[$key . $suffix] = $value;
    }

    return $out;
}

/**
 * @param array $row SQL row with window_start, samples_count, AVG columns
 * @param int $windowSeconds
 * @return array
 */
function energy_format_tauron15_row(array $row, $windowSeconds = 900)
{
    $windowSeconds = (int) $windowSeconds;
    if ($windowSeconds < 60) {
        $windowSeconds = 900;
    }
    $windowMinutes = (int) round($windowSeconds / 60);

    $windowStartRaw = isset($row['window_start']) ? $row['window_start'] : null;
    if ($windowStartRaw instanceof DateTimeInterface) {
        $windowStart = $windowStartRaw->format('Y-m-d H:i:s');
    } else {
        $windowStart = substr((string) $windowStartRaw, 0, 19);
    }

    $startDt = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $windowStart);
    $windowEnd = $startDt instanceof DateTimeImmutable
        ? $startDt->modify('+' . $windowMinutes . ' minutes')->format('Y-m-d H:i:s')
        : $windowStart;

    $samplesCount = isset($row['samples_count']) ? (int) $row['samples_count'] : 0;

    $result = array(
        'measured_at' => $windowStart,
        'window_start' => $windowStart,
        'window_end' => $windowEnd,
        'samples_count' => $samplesCount,
        'window_seconds' => $windowSeconds,
        'window_minutes' => $windowMinutes,
    );

    if (isset($row['id']) && $row['id'] !== null && $row['id'] !== '') {
        $result['id'] = (int) $row['id'];
    }

    foreach ($row as $col => $value) {
        if ($col === 'window_start' || $col === 'samples_count' || $col === 'id') {
            continue;
        }
        $v = energy_tauron15_float_or_null($value);
        if ($v !== null) {
            $result[$col] = round($v, 4);
        }
    }

    $tgPairs = array(
        array('kw', 'kvar', 'tg_phi'),
        array('kw_l1', 'kvar_l1', 'tg_phi_l1'),
        array('kw_l2', 'kvar_l2', 'tg_phi_l2'),
        array('kw_l3', 'kvar_l3', 'tg_phi_l3'),
    );
    foreach ($tgPairs as $triple) {
        list($pKey, $qKey, $tgKey) = $triple;
        if (
            (!isset($result[$tgKey]) || $result[$tgKey] === null)
            && isset($result[$pKey], $result[$qKey])
            && $result[$pKey] != 0.0
        ) {
            $result[$tgKey] = round($result[$qKey] / $result[$pKey], 4);
        }
    }

    $pAvg = isset($result['kw']) ? $result['kw'] : null;
    $qAvg = isset($result['kvar']) ? $result['kvar'] : null;

    $windowMetrics = energy_tauron15_window_energy_metrics($pAvg, $qAvg, $windowSeconds);
    $result = array_merge($result, energy_tauron15_apply_metrics_suffix($windowMetrics, ''));

    $phasePairs = array(
        array('kw_l1', 'kvar_l1', '_l1'),
        array('kw_l2', 'kvar_l2', '_l2'),
        array('kw_l3', 'kvar_l3', '_l3'),
    );
    foreach ($phasePairs as $triple) {
        list($pKey, $qKey, $suffix) = $triple;
        if (!isset($result[$pKey]) && !isset($result[$qKey])) {
            continue;
        }
        $phaseMetrics = energy_tauron15_window_energy_metrics(
            isset($result[$pKey]) ? $result[$pKey] : null,
            isset($result[$qKey]) ? $result[$qKey] : null,
            $windowSeconds
        );
        $result = array_merge($result, energy_tauron15_apply_metrics_suffix($phaseMetrics, $suffix));
    }

    return $result;
}

/**
 * @param mixed $value
 * @return float|null
 */
function energy_tauron15_float_or_null($value)
{
    if ($value === null || $value === '') {
        return null;
    }
    if (!is_numeric($value)) {
        return null;
    }

    return (float) $value;
}
