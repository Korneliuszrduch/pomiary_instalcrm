<?php

/**
 * Device selection for energy API: by device_id and/or meter_serial.
 */

require_once __DIR__ . '/energy_fields.php';

/**
 * @param PDO $pdo
 * @return bool
 */
function energy_meter_serial_column_exists(PDO $pdo)
{
    if (!energy_table_exists($pdo)) {
        return false;
    }

    return in_array('meter_serial', energy_table_column_names($pdo), true);
}

/**
 * @param mixed $deviceIdRaw
 * @param mixed $meterSerialRaw
 * @return array{device_id: int|null, meter_serial: string|null, error: string|null}
 */
function energy_parse_device_params($deviceIdRaw, $meterSerialRaw)
{
    $meterSerial = trim((string) $meterSerialRaw);
    if ($meterSerial !== '') {
        $meterSerial = substr($meterSerial, 0, 32);
    } else {
        $meterSerial = null;
    }

    $deviceId = null;
    if ($deviceIdRaw !== '' && $deviceIdRaw !== null
        && filter_var($deviceIdRaw, FILTER_VALIDATE_INT, array('options' => array('min_range' => 1))) !== false) {
        $deviceId = (int) $deviceIdRaw;
    }

    if ($meterSerial === null && $deviceId === null) {
        return array(
            'device_id' => null,
            'meter_serial' => null,
            'error' => 'Podaj device_id lub meter_serial',
        );
    }

    return array(
        'device_id' => $deviceId,
        'meter_serial' => $meterSerial,
        'error' => null,
    );
}

/**
 * Prefer meter_serial when set — unikalny identyfikator fizycznego licznika.
 *
 * @param array{device_id: int|null, meter_serial: string|null} $filter
 * @return array{sql: string, params: array<string, mixed>}
 */
function energy_device_where_clause(array $filter)
{
    if ($filter['meter_serial'] !== null) {
        return array(
            'sql' => 'meter_serial = :meter_serial',
            'params' => array(':meter_serial' => $filter['meter_serial']),
        );
    }

    return array(
        'sql' => 'device_id = :device_id',
        'params' => array(':device_id' => (int) $filter['device_id']),
    );
}

/**
 * @param array{device_id: int|null, meter_serial: string|null} $filter
 * @return array<string, mixed>
 */
function energy_device_response_meta(array $filter)
{
    $meta = array();
    if ($filter['device_id'] !== null) {
        $meta['device_id'] = $filter['device_id'];
    }
    if ($filter['meter_serial'] !== null) {
        $meta['meter_serial'] = $filter['meter_serial'];
    }

    return $meta;
}
