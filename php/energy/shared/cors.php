<?php

/**
 * CORS headers for energy JSON API (aligned with api/leads_auth.php).
 */
function energy_send_cors_headers($allowPost = false)
{
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');

    $origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
    $allowedOriginFromEnv = getenv('ALLOWED_ORIGIN') ? getenv('ALLOWED_ORIGIN') : '';
    $allowedOrigins = array_values(array_filter(array(
        $allowedOriginFromEnv,
        'https://pomiary.instalcrm.pl',
        'https://mail.korneliuszrduch.pl',
        'https://terminal.terminaleservice.pl',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
    )));

    if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
    }

    header('Vary: Origin');
    $methods = $allowPost ? 'GET, POST, OPTIONS' : 'GET, OPTIONS';
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type');

    $method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';
    if ($method === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

function energy_json_error($message, $code = 400)
{
    http_response_code($code);
    echo json_encode(array(
        'success' => false,
        'error' => $message,
    ), JSON_UNESCAPED_UNICODE);
    exit;
}

function energy_json_success(array $payload)
{
    echo json_encode(array_merge(array('success' => true), $payload), JSON_UNESCAPED_UNICODE);
    exit;
}
