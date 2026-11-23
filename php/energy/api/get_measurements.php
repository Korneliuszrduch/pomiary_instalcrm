<?php

/**
 * GET /php/energy/api/get_measurements.php
 *
 * Query: device_id, from, to, interval (raw|1min|5min|15min|avg10|avg15|tauron15)
 */

require __DIR__ . '/../shared/cors.php';
require __DIR__ . '/../shared/energy_compat.php';
require __DIR__ . '/../shared/database.php';
require __DIR__ . '/../shared/energy_fields.php';
require __DIR__ . '/../shared/energy_device_filter.php';
require __DIR__ . '/../shared/energy_tauron15.php';
require __DIR__ . '/../shared/energy_period_stats.php';
require __DIR__ . '/../shared/energy_extremes_chart.php';

energy_send_cors_headers();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    energy_json_error('Method not allowed', 405);
}

$deviceIdRaw = isset($_GET['device_id']) ? $_GET['device_id'] : '';
$meterSerialRaw = isset($_GET['meter_serial']) ? $_GET['meter_serial'] : '';
if ($meterSerialRaw === '' && isset($_GET['serial'])) {
    $meterSerialRaw = $_GET['serial'];
}

$deviceFilter = energy_parse_device_params($deviceIdRaw, $meterSerialRaw);
if ($deviceFilter['error'] !== null) {
    energy_json_error($deviceFilter['error']);
}
$deviceMeta = energy_device_response_meta($deviceFilter);

$latestOnlyRaw = isset($_GET['latest_only']) ? strtolower(trim((string) $_GET['latest_only'])) : '';
if ($latestOnlyRaw === '1' || $latestOnlyRaw === 'true' || $latestOnlyRaw === 'yes') {
    try {
        $pdo = energy_pdo();

        if (!energy_table_exists($pdo)) {
            energy_json_success(array_merge($deviceMeta, array(
                'latest' => null,
                'selection' => 'max_id',
            )));
        }

        $columns = energy_resolve_data_columns($pdo);
        $latestRow = energy_fetch_latest_measurement($pdo, $deviceFilter, $columns);
        $latest = null;
        if ($latestRow !== null) {
            $latest = energy_format_row($latestRow, $columns);
        }

        energy_json_success(array_merge($deviceMeta, array(
            'latest' => $latest,
            'selection' => 'max_id',
        )));
    } catch (Exception $e) {
        error_log('get_measurements latest_only: ' . $e->getMessage());
        energy_json_error('Unable to load latest measurement', 500);
    }
}

$fromRaw = trim((string) (isset($_GET['from']) ? $_GET['from'] : ''));
$toRaw = trim((string) (isset($_GET['to']) ? $_GET['to'] : ''));

if ($fromRaw === '' || $toRaw === '') {
    energy_json_error('Parameters from and to are required (Y-m-d H:i:s or ISO 8601)');
}

$fromDt = energy_parse_datetime($fromRaw);
$toDt = energy_parse_datetime($toRaw);

if ($fromDt === null || $toDt === null) {
    energy_json_error('Invalid from or to date format');
}

if ($fromDt >= $toDt) {
    energy_json_error('from must be earlier than to');
}

$fromSql = $fromDt->format('Y-m-d H:i:s');
$toSql = $toDt->format('Y-m-d H:i:s');
$toQuerySql = energy_extend_query_to_upper_bound($toSql);

$statsOnlyRaw = isset($_GET['stats_only']) ? strtolower(trim((string) $_GET['stats_only'])) : '';
if ($statsOnlyRaw === '1' || $statsOnlyRaw === 'true' || $statsOnlyRaw === 'yes') {
    try {
        $pdo = energy_pdo();

        if (!energy_table_exists($pdo)) {
            energy_json_success(array_merge($deviceMeta, array(
                'stats' => array(
                    'sample_count' => 0,
                    'from' => $fromSql,
                    'to' => $toSql,
                    'selection' => 'raw_rows',
                    'metrics' => array(),
                ),
            )));
        }

        $columns = energy_resolve_data_columns($pdo);
        $stats = energy_fetch_period_stats($pdo, $deviceFilter, $fromSql, $toQuerySql, $columns);

        energy_json_success(array_merge($deviceMeta, array(
            'stats' => $stats,
        )));
    } catch (Exception $e) {
        error_log('get_measurements stats_only: ' . $e->getMessage());
        energy_json_error('Unable to load period stats', 500);
    }
}

$interval = strtolower(trim((string) (isset($_GET['interval']) ? $_GET['interval'] : 'raw')));
/** Clock-aligned AVG windows: seconds per interval key (tauron15 = alias of avg15). */
$clockAvgSecondsByInterval = array(
    'avg10' => 600,
    'avg15' => 900,
    'tauron15' => 900,
);
$allowedIntervals = array('raw', '1min', '5min', '15min', 'avg10', 'avg15', 'tauron15', 'extremes');
if (!in_array($interval, $allowedIntervals, true)) {
    energy_json_error('Invalid interval. Allowed: raw, 1min, 5min, 15min, avg10, avg15, tauron15, extremes');
}

// fromSql / toSql / toQuerySql — ustawione wyżej (także dla stats_only)

try {
    $pdo = energy_pdo();

    if (!energy_table_exists($pdo)) {
        energy_json_success(array_merge($deviceMeta, array(
            'interval' => $interval,
            'from' => $fromSql,
            'to' => $toSql,
            'data' => array(),
            'warning' => 'Tabela energy_measurements nie istnieje. Uruchom schema_energy_measurements.sql',
        )));
    }

    $columns = energy_resolve_data_columns($pdo);
    $intervalRequested = $interval;
    $sparseFallback = false;
    $extremesMeta = null;

    if (isset($clockAvgSecondsByInterval[$interval])) {
        $data = energy_fetch_clock_avg_windows(
            $pdo,
            $deviceFilter,
            $fromSql,
            $toQuerySql,
            $columns,
            $clockAvgSecondsByInterval[$interval]
        );
    } elseif ($interval === 'extremes') {
        $extremes = energy_fetch_extremes_chart($pdo, $deviceFilter, $fromSql, $toQuerySql, $columns, 96);
        $rows = $extremes['rows'];
        $data = array();
        foreach ($rows as $row) {
            $data[] = energy_format_row($row, $columns);
        }
        if ($extremes['sample_count'] > 0 && count($data) === 0) {
            $sparseFallback = false;
        }
        $extremesMeta = array(
            'sample_count' => $extremes['sample_count'],
            'chart_points' => count($data),
            'bucket_seconds' => $extremes['bucket_seconds'],
        );
    } else {
        $rows = energy_fetch_measurements($pdo, $deviceFilter, $fromSql, $toQuerySql, $interval, $columns);

        // Mało punktów po agregacji → pokaż surowe wpisy (lepsze wykresy przy krótkim teście / rzadkich danych)
        if ($interval !== 'raw' && count($rows) < 20) {
            $rawRows = energy_fetch_measurements($pdo, $deviceFilter, $fromSql, $toQuerySql, 'raw', $columns);
            if (count($rawRows) > count($rows)) {
                $rows = $rawRows;
                $interval = 'raw';
                $sparseFallback = true;
            }
        }

        $data = array();
        foreach ($rows as $row) {
            $data[] = energy_format_row($row, $columns);
        }
    }

    $latest = null;
    if (!isset($clockAvgSecondsByInterval[$interval])) {
        $latestRow = energy_fetch_latest_measurement($pdo, $deviceFilter, $columns);
        if ($latestRow !== null) {
            $latest = energy_format_row($latestRow, $columns);
        }
    }

    $payload = array_merge($deviceMeta, array(
        'interval' => $interval,
        'interval_requested' => $intervalRequested,
        'sparse_fallback' => $sparseFallback,
        'point_count' => count($data),
        'from' => $fromSql,
        'to' => $toSql,
        'columns' => $columns,
        'data' => $data,
        'latest' => $latest,
    ));
    if ($extremesMeta !== null) {
        $payload['extremes_meta'] = $extremesMeta;
    }
    energy_json_success($payload);
} catch (Exception $e) {
    error_log('get_measurements: ' . $e->getMessage());
    energy_json_error('Unable to load measurements', 500);
}

/**
 * @param string $value
 * @return DateTimeImmutable|null
 */
function energy_parse_datetime($value)
{
    $value = trim($value);
    if ($value === '') {
        return null;
    }

    $formats = array(
        'Y-m-d H:i:s',
        'Y-m-d\TH:i:s',
        'Y-m-d\TH:i:sP',
        'Y-m-d',
    );

    foreach ($formats as $format) {
        $dt = DateTimeImmutable::createFromFormat($format, $value);
        if ($dt instanceof DateTimeImmutable) {
            $errors = DateTimeImmutable::getLastErrors();
            if ((isset($errors['warning_count']) ? $errors['warning_count'] : 0) === 0
                && (isset($errors['error_count']) ? $errors['error_count'] : 0) === 0) {
                return $dt;
            }
        }
    }

    $ts = strtotime($value);
    if ($ts === false) {
        return null;
    }

    return (new DateTimeImmutable())->setTimestamp($ts);
}

/**
 * Górny limit czasu w WHERE — margines na UTC vs czas lokalny w measured_at (+3 h).
 *
 * @param string $toSql Y-m-d H:i:s
 * @return string
 */
function energy_extend_query_to_upper_bound($toSql)
{
    $dt = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $toSql);
    if ($dt === false) {
        return $toSql;
    }

    return $dt->modify('+3 hours')->format('Y-m-d H:i:s');
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param string $interval
 * @param array $columns
 * @return array
 */
function energy_fetch_measurements(PDO $pdo, array $deviceFilter, $from, $to, $interval, array $columns)
{
    if ($columns === array()) {
        return array();
    }

    $where = energy_device_where_clause($deviceFilter);
    $whereSql = $where['sql'];

    if ($interval === 'raw') {
        $select = 'id, ' . energy_select_columns_sql($columns, false);
        $sql = "
            SELECT
                {$select}
            FROM energy_measurements
            WHERE {$whereSql}
              AND measured_at >= :from_dt
              AND measured_at <= :to_dt
            ORDER BY measured_at ASC
        ";

        $stmt = $pdo->prepare($sql);
        $stmt->execute(array_merge($where['params'], array(
            ':from_dt' => $from,
            ':to_dt' => $to,
        )));

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    $bucketSeconds = energy_bucket_seconds($interval);
    $select = energy_select_columns_sql($columns, true);
    $sql = "
        SELECT
            FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(measured_at) / :bucket) * :bucket2) AS measured_at,
            MAX(id) AS id,
            {$select}
        FROM energy_measurements
        WHERE {$whereSql}
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
        GROUP BY FLOOR(UNIX_TIMESTAMP(measured_at) / :bucket3)
        ORDER BY measured_at ASC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':bucket', $bucketSeconds, PDO::PARAM_INT);
    $stmt->bindValue(':bucket2', $bucketSeconds, PDO::PARAM_INT);
    $stmt->bindValue(':bucket3', $bucketSeconds, PDO::PARAM_INT);
    foreach ($where['params'] as $key => $value) {
        $stmt->bindValue($key, $value);
    }
    $stmt->bindValue(':from_dt', $from);
    $stmt->bindValue(':to_dt', $to);
    $stmt->execute();

    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

/**
 * Najświeższy surowy pomiar dla urządzenia — ostatni INSERT (max id), nie max measured_at.
 * measured_at z importów może być historyczny przy wysokim id.
 *
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param array $columns
 * @return array|null
 */
function energy_fetch_latest_measurement(PDO $pdo, array $deviceFilter, array $columns)
{
    if ($columns === array()) {
        return null;
    }

    $where = energy_device_where_clause($deviceFilter);
    $whereSql = $where['sql'];
    $bind = $where['params'];

    if ($deviceFilter['meter_serial'] !== null) {
        $subWhereSql = 'meter_serial = :meter_serial_sub';
        $bind[':meter_serial_sub'] = $deviceFilter['meter_serial'];
    } else {
        $subWhereSql = 'device_id = :device_id_sub';
        $bind[':device_id_sub'] = (int) $deviceFilter['device_id'];
    }

    $colParts = array();
    foreach ($columns as $column) {
        $colParts[] = 'm.' . $column;
    }
    $select = implode(",\n            ", $colParts);
    $sql = "
        SELECT
            m.id,
            m.measured_at,
            {$select}
        FROM energy_measurements AS m
        WHERE {$whereSql}
          AND m.id = (
              SELECT MAX(id)
              FROM energy_measurements
              WHERE {$subWhereSql}
          )
        LIMIT 1
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($bind);

    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    return $row !== false ? $row : null;
}

/**
 * @param array $row
 * @param array $columns
 * @return array
 */
function energy_format_row(array $row, array $columns)
{
    $measuredAt = isset($row['measured_at']) ? $row['measured_at'] : null;
    if ($measuredAt instanceof DateTimeInterface) {
        $measuredAt = $measuredAt->format('Y-m-d H:i:s');
    } elseif (is_string($measuredAt) && strlen($measuredAt) > 19) {
        $measuredAt = substr($measuredAt, 0, 19);
    }

    $out = array('measured_at' => (string) $measuredAt);
    if (isset($row['id']) && $row['id'] !== null && $row['id'] !== '') {
        $out['id'] = (int) $row['id'];
    }
    foreach ($columns as $column) {
        $value = isset($row[$column]) ? $row[$column] : null;
        if (energy_column_is_metadata($column)) {
            $out[$column] = $value !== null && $value !== '' ? (string) $value : null;
            continue;
        }
        $out[$column] = energy_round_float($value, energy_column_round_decimals($column));
    }

    return $out;
}

/**
 * @param mixed $value
 * @param int $decimals
 * @return float|null
 */
function energy_round_float($value, $decimals)
{
    if ($value === null || $value === '') {
        return null;
    }
    if (!is_numeric($value)) {
        return null;
    }

    return round((float) $value, $decimals);
}
