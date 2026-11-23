<?php

/**
 * Szybki test: https://terminal.terminaleservice.pl/php/energy/api/ping.php
 * Powinno zwrócić JSON z wersją PHP (bez bazy).
 */

require __DIR__ . '/../shared/cors.php';
require __DIR__ . '/../shared/energy_compat.php';

energy_send_cors_headers();

energy_json_success(array(
    'ok' => true,
    'php_version' => PHP_VERSION,
    'pdo' => class_exists('PDO'),
    'time' => date('Y-m-d H:i:s'),
));
