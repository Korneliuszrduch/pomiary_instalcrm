<?php

/**
 * PDO for energy monitoring.
 * Credentials: ENERGY_DB_* in .htpasswords/.env (same file as ENERGY_AGENT_TOKEN).
 */

function energy_db_load_env()
{
    static $loaded = false;
    if ($loaded) {
        return;
    }
    $loaded = true;

    $envPhp = dirname(__DIR__, 2) . '/env.php';
    if (is_file($envPhp)) {
        require_once $envPhp;
    }

    if (function_exists('load_env_from_htpasswords')) {
        load_env_from_htpasswords(dirname(__DIR__, 2));
    }

    // Dodatkowe ścieżki (jak energy_agent_auth) – serwer / lokalnie
    if (!function_exists('load_env_file')) {
        return;
    }
    $candidates = array(
        dirname(__DIR__, 4) . '/.htpasswords/.env',
        dirname(__DIR__, 3) . '/.htpasswords/.env',
        dirname(__DIR__, 5) . '/.htpasswords/.env',
        dirname(__DIR__, 2) . '/.htpasswords/.env',
    );
    foreach ($candidates as $path) {
        if (is_readable($path)) {
            load_env_file($path);
            return;
        }
    }
}

function energy_pdo()
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (!class_exists('PDO')) {
        throw new Exception('PDO extension is not enabled on this server');
    }

    energy_db_load_env();

    $host = getenv('ENERGY_DB_HOST');
    $dbname = getenv('ENERGY_DB_NAME');
    $username = getenv('ENERGY_DB_USER');
    $password = getenv('ENERGY_DB_PASS');

    $host = ($host !== false && $host !== '') ? (string) $host : 'localhost';
    $dbname = ($dbname !== false) ? (string) $dbname : '';
    $username = ($username !== false) ? (string) $username : '';
    $password = ($password !== false) ? (string) $password : '';

    if ($dbname === '' || $username === '') {
        throw new Exception(
            'Brak ENERGY_DB_NAME / ENERGY_DB_USER w .htpasswords/.env'
        );
    }

    $dsn = 'mysql:host=' . $host . ';dbname=' . $dbname . ';charset=utf8mb4';

    $pdo = new PDO($dsn, $username, $password, array(
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ));

    return $pdo;
}
