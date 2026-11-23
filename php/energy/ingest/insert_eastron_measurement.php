<?php

/**
 * POST – zapis pomiaru z agenta Raspberry Pi (Eastron SDM630MCT-TCP / inne Modbus).
 *
 * Body JSON: { "token": "...", "device_id": 2, "kw": 12.3, "kvar": 4.1, ... }
 * Nagłówek alternatywny: X-Agent-Token
 */

require __DIR__ . '/../shared/cors.php';
require __DIR__ . '/../shared/energy_compat.php';
require __DIR__ . '/../shared/database.php';
require __DIR__ . '/../shared/energy_fields.php';
require __DIR__ . '/energy_insert_measurement.php';
require __DIR__ . '/../shared/energy_agent_auth.php';

energy_send_cors_headers(true);

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';
if ($method !== 'POST') {
    energy_json_error('Method not allowed. Use POST.', 405);
}

$raw = file_get_contents('php://input');
$body = json_decode($raw, true);
if (!is_array($body)) {
    energy_json_error('Invalid JSON body');
}

if (!energy_agent_validate_request($body)) {
    energy_json_error('Unauthorized', 401);
}

$deviceIdRaw = isset($body['device_id']) ? $body['device_id'] : '';
if ($deviceIdRaw === '' || filter_var($deviceIdRaw, FILTER_VALIDATE_INT, array('options' => array('min_range' => 1))) === false) {
    energy_json_error('Invalid device_id');
}
$deviceId = (int) $deviceIdRaw;

$allowed = energy_all_data_columns();
$values = array();
foreach ($allowed as $col) {
    if (!array_key_exists($col, $body)) {
        continue;
    }
    if ($body[$col] === null || $body[$col] === '') {
        continue;
    }
    if (!is_numeric($body[$col])) {
        energy_json_error('Invalid numeric value for ' . $col);
    }
    $values[$col] = (float) $body[$col];
}

if (isset($body['measured_at']) && is_string($body['measured_at']) && $body['measured_at'] !== '') {
    $ts = strtotime($body['measured_at']);
    if ($ts === false) {
        energy_json_error('Invalid measured_at');
    }
    $values['measured_at'] = date('Y-m-d H:i:s', $ts);
}

$serial = '';
if (isset($body['meter_serial']) && is_string($body['meter_serial'])) {
    $serial = trim($body['meter_serial']);
} elseif (isset($body['meter_identity']['serial_number'])) {
    $serial = trim((string) $body['meter_identity']['serial_number']);
}
if ($serial !== '') {
    $values['meter_serial'] = substr($serial, 0, 32);
}

$rawMeta = array(
    'source' => 'eastron_agent',
);
if (isset($body['meter_type']) && is_string($body['meter_type'])) {
    $rawMeta['meter_type'] = $body['meter_type'];
}
if (isset($body['raw']) && is_array($body['raw'])) {
    $rawMeta['raw'] = $body['raw'];
}
if (isset($body['meter_identity']) && is_array($body['meter_identity'])) {
    $rawMeta['meter_identity'] = $body['meter_identity'];
}

try {
    $pdo = energy_pdo();
    $inserted = energy_insert_measurement($pdo, $deviceId, $values, $rawMeta);

    $payload = array(
        'device_id' => $deviceId,
        'inserted' => $inserted,
    );
    if (!empty($inserted['table_created'])) {
        $payload['table_created'] = true;
        $payload['message'] = 'Utworzono tabelę energy_measurements w bazie.';
    }

    energy_json_success($payload);
} catch (Exception $e) {
    error_log('insert_eastron_measurement: ' . $e->getMessage());
    energy_json_error($e->getMessage(), 500);
}
