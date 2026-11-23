<?php

/**
 * Punkty wykresu „Skrajności” — min/max ze surowych pomiarów w kubełkach czasu (SQL).
 */

require_once __DIR__ . '/energy_fields.php';
require_once __DIR__ . '/energy_device_filter.php';

/** Metryki totale — min i max ze znakiem w każdym kubełku. */
function energy_extremes_chart_metrics(array $resolvedColumns)
{
    $wanted = array('kw', 'kvar', 'kva');
    $out = array();
    foreach ($wanted as $col) {
        if (in_array($col, $resolvedColumns, true)) {
            $out[] = $col;
        }
    }

    return $out;
}

/**
 * @param string $fromSql Y-m-d H:i:s
 * @param string $toSql
 * @param int $maxPoints
 * @return int sekundy
 */
function energy_extremes_bucket_seconds($fromSql, $toSql, $maxPoints = 96)
{
    $fromTs = strtotime($fromSql);
    $toTs = strtotime($toSql);
    if ($fromTs === false || $toTs === false || $toTs <= $fromTs) {
        return 60;
    }
    $span = $toTs - $fromTs;
    $picksPerBucket = 6;
    $bucketCount = max(1, (int) floor($maxPoints / $picksPerBucket));

    return max(5, (int) ceil($span / $bucketCount));
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @return int
 */
function energy_count_raw_measurements(PDO $pdo, array $deviceFilter, $from, $to)
{
    $where = energy_device_where_clause($deviceFilter);
    $sql = '
        SELECT COUNT(*) AS sample_count
        FROM energy_measurements
        WHERE ' . $where['sql'] . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
    ';
    $stmt = $pdo->prepare($sql);
    $stmt->execute(array_merge($where['params'], array(
        ':from_dt' => $from,
        ':to_dt' => $to,
    )));
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    return $row !== false ? (int) $row['sample_count'] : 0;
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param array $resolvedColumns
 * @param int $maxPoints
 * @return array{rows: array, bucket_seconds: int, sample_count: int}
 */
function energy_fetch_extremes_chart(PDO $pdo, array $deviceFilter, $from, $to, array $resolvedColumns, $maxPoints = 96)
{
    $metrics = energy_extremes_chart_metrics($resolvedColumns);
    if ($metrics === array()) {
        return array('rows' => array(), 'bucket_seconds' => 0, 'sample_count' => 0);
    }

    $sampleCount = energy_count_raw_measurements($pdo, $deviceFilter, $from, $to);
    if ($sampleCount === 0) {
        return array('rows' => array(), 'bucket_seconds' => 0, 'sample_count' => 0);
    }

    if ($sampleCount <= $maxPoints) {
        $rows = energy_fetch_measurements_raw_helper($pdo, $deviceFilter, $from, $to, $resolvedColumns);

        return array(
            'rows' => $rows,
            'bucket_seconds' => 0,
            'sample_count' => $sampleCount,
        );
    }

    $bucket = energy_extremes_bucket_seconds($from, $to, $maxPoints);
    $where = energy_device_where_clause($deviceFilter);
    $idSelectParts = array();
    foreach ($metrics as $col) {
        $idSelectParts[] = "SUBSTRING_INDEX(GROUP_CONCAT(id ORDER BY {$col} DESC), ',', 1) AS max_{$col}_id";
        $idSelectParts[] = "SUBSTRING_INDEX(GROUP_CONCAT(id ORDER BY {$col} ASC), ',', 1) AS min_{$col}_id";
    }

    $sql = '
        SELECT
            ' . implode(",\n            ", $idSelectParts) . '
        FROM energy_measurements
        WHERE ' . $where['sql'] . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
        GROUP BY FLOOR(UNIX_TIMESTAMP(measured_at) / :bucket)
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':bucket', $bucket, PDO::PARAM_INT);
    foreach ($where['params'] as $key => $value) {
        $stmt->bindValue($key, $value);
    }
    $stmt->bindValue(':from_dt', $from);
    $stmt->bindValue(':to_dt', $to);
    $stmt->execute();

    $idMap = array();
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        foreach ($row as $value) {
            if ($value === null || $value === '') {
                continue;
            }
            $id = (int) $value;
            if ($id > 0) {
                $idMap[$id] = true;
            }
        }
    }

    // Najnowszy surowy punkt w okresie — żeby wykres kończył się „teraz”
    $latestSql = '
        SELECT id
        FROM energy_measurements
        WHERE ' . $where['sql'] . '
          AND measured_at >= :from_dt
          AND measured_at <= :to_dt
        ORDER BY id DESC
        LIMIT 1
    ';
    $latestStmt = $pdo->prepare($latestSql);
    foreach ($where['params'] as $key => $value) {
        $latestStmt->bindValue($key, $value);
    }
    $latestStmt->bindValue(':from_dt', $from);
    $latestStmt->bindValue(':to_dt', $to);
    $latestStmt->execute();
    $latestId = $latestStmt->fetchColumn();
    if ($latestId !== false && (int) $latestId > 0) {
        $idMap[(int) $latestId] = true;
    }

    $idList = array_keys($idMap);
    if ($idList === array()) {
        return array('rows' => array(), 'bucket_seconds' => $bucket, 'sample_count' => $sampleCount);
    }

    if (count($idList) > $maxPoints * 2) {
        sort($idList, SORT_NUMERIC);
        $trimmed = array();
        $step = (int) ceil(count($idList) / $maxPoints);
        for ($i = 0; $i < count($idList); $i += $step) {
            $trimmed[] = $idList[$i];
        }
        $lastId = $idList[count($idList) - 1];
        if ($trimmed[count($trimmed) - 1] !== $lastId) {
            $trimmed[] = $lastId;
        }
        $idList = $trimmed;
    }

    $rows = energy_fetch_measurements_by_ids($pdo, $idList, $resolvedColumns);

    return array(
        'rows' => $rows,
        'bucket_seconds' => $bucket,
        'sample_count' => $sampleCount,
    );
}

/**
 * @param PDO $pdo
 * @param array{device_id: int|null, meter_serial: string|null} $deviceFilter
 * @param string $from
 * @param string $to
 * @param array $columns
 * @return array
 */
function energy_fetch_measurements_raw_helper(PDO $pdo, array $deviceFilter, $from, $to, array $columns)
{
    if ($columns === array()) {
        return array();
    }

    $where = energy_device_where_clause($deviceFilter);
    $select = 'id, ' . energy_select_columns_sql($columns, false);
    $sql = "
        SELECT
            {$select}
        FROM energy_measurements
        WHERE {$where['sql']}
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

/**
 * @param PDO $pdo
 * @param array<int, int> $ids
 * @param array $columns
 * @return array
 */
function energy_fetch_measurements_by_ids(PDO $pdo, array $ids, array $columns)
{
    if ($columns === array() || $ids === array()) {
        return array();
    }

    $placeholders = array();
    $params = array();
    foreach (array_values($ids) as $i => $id) {
        $key = ':id' . $i;
        $placeholders[] = $key;
        $params[$key] = (int) $id;
    }

    $select = 'id, ' . energy_select_columns_sql($columns, false);
    $sql = "
        SELECT
            {$select}
        FROM energy_measurements
        WHERE id IN (" . implode(', ', $placeholders) . ")
        ORDER BY measured_at ASC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}
