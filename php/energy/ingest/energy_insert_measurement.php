<?php

require_once __DIR__ . '/../schema/energy_schema_install.php';

/**
 * Zapis jednego wiersza pomiaru do energy_measurements (kolumny dynamicznie z SHOW COLUMNS).
 *
 * @param PDO   $pdo
 * @param int   $deviceId
 * @param array $values klucze jak kolumny DB (kw, kvar, voltage_l1, …); opcjonalnie measured_at (Y-m-d H:i:s)
 * @param array|null $rawMeta metadane do raw_json (source, meter_type, …)
 * @return array
 */
function energy_insert_measurement(PDO $pdo, $deviceId, array $values, $rawMeta = null)
{
    $tableCreated = energy_ensure_measurements_table($pdo);

    $dbColumns = energy_resolve_data_columns($pdo, $tableCreated);
    if ($dbColumns === array()) {
        throw new Exception('Brak kolumn pomiarowych w tabeli');
    }

    $measuredAt = isset($values['measured_at']) && $values['measured_at'] !== ''
        ? (string) $values['measured_at']
        : date('Y-m-d H:i:s');

    $insertCols = array('device_id', 'measured_at');
    $placeholders = array(':device_id', ':measured_at');
    $params = array(
        ':device_id' => (int) $deviceId,
        ':measured_at' => $measuredAt,
    );

    foreach ($dbColumns as $col) {
        if (!array_key_exists($col, $values) || $values[$col] === null || $values[$col] === '') {
            continue;
        }
        $insertCols[] = $col;
        $ph = ':' . $col;
        $placeholders[] = $ph;
        $params[$ph] = energy_bind_column_value($col, $values[$col]);
    }

    if (in_array('raw_json', energy_table_column_names($pdo), true)) {
        $rawPayload = is_array($rawMeta) ? $rawMeta : array();
        if (!isset($rawPayload['received_at'])) {
            $rawPayload['received_at'] = date('c');
        }
        $insertCols[] = 'raw_json';
        $placeholders[] = ':raw_json';
        $params[':raw_json'] = json_encode($rawPayload, JSON_UNESCAPED_UNICODE);
    }

    $sql = 'INSERT INTO energy_measurements (' . implode(', ', $insertCols) . ') VALUES ('
        . implode(', ', $placeholders) . ')';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return array(
        'id' => (int) $pdo->lastInsertId(),
        'measured_at' => $measuredAt,
        'table_created' => $tableCreated,
    );
}
