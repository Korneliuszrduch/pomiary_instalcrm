<?php

/**
 * Min/max ze surowych pomiarów w zadanym okresie (bez agregacji wykresu).
 */

require_once __DIR__ . '/energy_fields.php';
require_once __DIR__ . '/energy_device_filter.php';

/**
 * @return array<int, string>
 */
function energy_period_stat_columns(array $resolvedColumns)
{
    $wanted = array(
        'kw',
        'kvar',
        'kva',
        'cos_phi',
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
    );
    $out = array();
    foreach ($wanted as $column) {
        if (in_array($column, $resolvedColumns, true)) {
            $out[] = $column;
        }
    }

    return $out;
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param string $column
 * @param string $direction ASC|DESC
 * @return array|null
 */
function energy_fetch_column_extreme_row(PDO $pdo, array $deviceFilter, $from, $to, $column, $direction)
{
    $allowed = energy_all_data_columns();
    if (!in_array($column, $allowed, true)) {
        return null;
    }

    $direction = strtoupper((string) $direction) === 'ASC' ? 'ASC' : 'DESC';
    $where = energy_device_where_clause($deviceFilter);
    $sql = '
        SELECT id, measured_at, ' . $column . ' AS value
        FROM energy_measurements
        WHERE ' . $where['sql'] . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
          AND ' . $column . ' IS NOT NULL
        ORDER BY ' . $column . ' ' . $direction . ', id DESC
        LIMIT 1
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->execute(array_merge($where['params'], array(
        ':from_dt' => $from,
        ':to_dt' => $to,
    )));
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row === false) {
        return null;
    }

    $measuredAt = isset($row['measured_at']) ? (string) $row['measured_at'] : '';
    if (strlen($measuredAt) > 19) {
        $measuredAt = substr($measuredAt, 0, 19);
    }

    return array(
        'id' => isset($row['id']) ? (int) $row['id'] : null,
        'measured_at' => $measuredAt,
        'value' => energy_round_float($row['value'], energy_column_round_decimals($column)),
    );
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param array $resolvedColumns
 * @return array
 */
function energy_fetch_period_stats(PDO $pdo, array $deviceFilter, $from, $to, array $resolvedColumns)
{
    $where = energy_device_where_clause($deviceFilter);
    $countSql = '
        SELECT COUNT(*) AS sample_count
        FROM energy_measurements
        WHERE ' . $where['sql'] . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
    ';
    $stmt = $pdo->prepare($countSql);
    $stmt->execute(array_merge($where['params'], array(
        ':from_dt' => $from,
        ':to_dt' => $to,
    )));
    $countRow = $stmt->fetch(PDO::FETCH_ASSOC);
    $sampleCount = $countRow !== false ? (int) $countRow['sample_count'] : 0;

    $metrics = array();
    foreach (energy_period_stat_columns($resolvedColumns) as $column) {
        $minRow = energy_fetch_column_extreme_row($pdo, $deviceFilter, $from, $to, $column, 'ASC');
        $maxRow = energy_fetch_column_extreme_row($pdo, $deviceFilter, $from, $to, $column, 'DESC');
        $metrics[$column] = array(
            'min' => $minRow,
            'max' => $maxRow,
        );
    }

    return array(
        'sample_count' => $sampleCount,
        'from' => $from,
        'to' => $to,
        'selection' => 'raw_rows',
        'metrics' => $metrics,
    );
}
