<?php

/**
 * GET /php/energy/api/get_devices.php
 *
 * Lista liczników (distinct meter_serial) z ostatnim pomiarem.
 */

require __DIR__ . '/../shared/cors.php';
require __DIR__ . '/../shared/energy_compat.php';
require __DIR__ . '/../shared/database.php';
require __DIR__ . '/../shared/energy_fields.php';
require __DIR__ . '/../shared/energy_device_filter.php';

energy_send_cors_headers();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    energy_json_error('Method not allowed', 405);
}

try {
    $pdo = energy_pdo();

    if (!energy_table_exists($pdo)) {
        energy_json_success(array(
            'devices' => array(),
            'warning' => 'Tabela energy_measurements nie istnieje.',
        ));
    }

    $hasSerial = energy_meter_serial_column_exists($pdo);
    $devices = array();

    if ($hasSerial) {
        $sql = '
            SELECT
                meter_serial,
                MAX(device_id) AS device_id,
                MAX(id) AS latest_id,
                MAX(measured_at) AS latest_measured_at,
                COUNT(*) AS measurement_count
            FROM energy_measurements
            WHERE meter_serial IS NOT NULL AND TRIM(meter_serial) <> \'\'
            GROUP BY meter_serial
            ORDER BY meter_serial ASC
        ';
        $stmt = $pdo->query($sql);
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $devices[] = array(
                'meter_serial' => (string) $row['meter_serial'],
                'device_id' => (int) $row['device_id'],
                'latest_id' => (int) $row['latest_id'],
                'latest_measured_at' => (string) $row['latest_measured_at'],
                'measurement_count' => (int) $row['measurement_count'],
            );
        }
    }

    // Liczniki bez numeru seryjnego (stare wpisy / symulator) — po device_id
    $sqlLegacy = '
        SELECT
            device_id,
            MAX(id) AS latest_id,
            MAX(measured_at) AS latest_measured_at,
            COUNT(*) AS measurement_count
        FROM energy_measurements
        WHERE meter_serial IS NULL OR TRIM(meter_serial) = \'\'
        GROUP BY device_id
        ORDER BY device_id ASC
    ';
    if (!$hasSerial) {
        $sqlLegacy = '
            SELECT
                device_id,
                MAX(id) AS latest_id,
                MAX(measured_at) AS latest_measured_at,
                COUNT(*) AS measurement_count
            FROM energy_measurements
            GROUP BY device_id
            ORDER BY device_id ASC
        ';
    }

    $stmtLegacy = $pdo->query($sqlLegacy);
    while ($row = $stmtLegacy->fetch(PDO::FETCH_ASSOC)) {
        $deviceId = (int) $row['device_id'];
        $devices[] = array(
            'meter_serial' => null,
            'device_id' => $deviceId,
            'label' => 'Urządzenie #' . $deviceId,
            'latest_id' => (int) $row['latest_id'],
            'latest_measured_at' => (string) $row['latest_measured_at'],
            'measurement_count' => (int) $row['measurement_count'],
        );
    }

    energy_json_success(array(
        'devices' => $devices,
        'has_meter_serial_column' => $hasSerial,
    ));
} catch (Exception $e) {
    error_log('get_devices: ' . $e->getMessage());
    energy_json_error('Unable to load devices', 500);
}
