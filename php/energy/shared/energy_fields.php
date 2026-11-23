<?php

require_once __DIR__ . '/energy_compat.php';

/** Kolumny tekstowe (identyfikacja licznika) – nie są float. */
function energy_metadata_columns()
{
    return array(
        'meter_serial',
    );
}

/** Wszystkie kolumny pomiarowe (pełny schemat). */
function energy_all_data_columns()
{
    return array(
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
}

/** Minimalny zestaw – działa na starej tabeli bez kolumn per faza. */
function energy_legacy_data_columns()
{
    return array(
        'kw',
        'kvar',
        'kva',
        'cos_phi',
        'voltage_l1',
        'voltage_l2',
        'voltage_l3',
        'current_l1',
        'current_l2',
        'current_l3',
    );
}

function energy_reset_columns_cache()
{
    $GLOBALS['energy_columns_cache'] = null;
}

/**
 * @param PDO $pdo
 * @param bool $forceRefresh
 * @return array
 */
function energy_resolve_data_columns(PDO $pdo, $forceRefresh = false)
{
    if ($forceRefresh) {
        energy_reset_columns_cache();
    }

    if (isset($GLOBALS['energy_columns_cache']) && $GLOBALS['energy_columns_cache'] !== null && !$forceRefresh) {
        return $GLOBALS['energy_columns_cache'];
    }

    if (!energy_table_exists($pdo)) {
        $GLOBALS['energy_columns_cache'] = array();
        return $GLOBALS['energy_columns_cache'];
    }

    $stmt = $pdo->query('SHOW COLUMNS FROM energy_measurements');
    $existing = array();
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $existing[$row['Field']] = true;
    }

    $wanted = array_merge(energy_all_data_columns(), energy_metadata_columns());
    $resolved = array();
    foreach ($wanted as $column) {
        if (isset($existing[$column])) {
            $resolved[] = $column;
        }
    }

    if ($resolved === array()) {
        foreach (energy_legacy_data_columns() as $column) {
            if (isset($existing[$column])) {
                $resolved[] = $column;
            }
        }
    }

    $GLOBALS['energy_columns_cache'] = $resolved;
    return $resolved;
}

/**
 * @param PDO $pdo
 * @return bool
 */
function energy_table_exists(PDO $pdo)
{
    $stmt = $pdo->prepare(
        'SELECT 1 FROM information_schema.tables
         WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1'
    );
    $stmt->execute(array('energy_measurements'));

    return (bool) $stmt->fetchColumn();
}

/**
 * @param PDO $pdo
 * @return array<int, string>
 */
function energy_table_column_names(PDO $pdo)
{
    $stmt = $pdo->query('SHOW COLUMNS FROM energy_measurements');
    $names = array();
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $names[] = $row['Field'];
    }

    return $names;
}

/**
 * @param string $column
 * @return int
 */
function energy_column_is_metadata($column)
{
    return in_array($column, energy_metadata_columns(), true);
}

/**
 * @param string $column
 * @param mixed  $value
 * @return mixed
 */
function energy_bind_column_value($column, $value)
{
    if (energy_column_is_metadata($column)) {
        return substr(trim((string) $value), 0, 32);
    }

    return $value;
}

function energy_column_round_decimals($column)
{
    if (energy_str_starts_with($column, 'cos_phi')) {
        return 3;
    }
    if (energy_str_starts_with($column, 'tg_phi')) {
        return 4;
    }
    if (energy_str_starts_with($column, 'voltage_')) {
        return 1;
    }
    if (energy_str_starts_with($column, 'thdu_') || energy_str_starts_with($column, 'thdi_')) {
        return 2;
    }

    return 2;
}

/**
 * @param array $columns
 * @param bool $aggregated
 * @return string
 */
function energy_select_columns_sql(array $columns, $aggregated = false)
{
    $parts = array();
    if (!$aggregated) {
        $parts[] = 'measured_at';
    }
    foreach ($columns as $column) {
        $parts[] = $aggregated
            ? 'AVG(' . $column . ') AS ' . $column
            : $column;
    }

    return implode(",\n                ", $parts);
}

/**
 * @param string $interval
 * @return int
 */
function energy_bucket_seconds($interval)
{
    switch ($interval) {
        case '1min':
            return 60;
        case '5min':
            return 300;
        case '15min':
            return 900;
        default:
            return 60;
    }
}
