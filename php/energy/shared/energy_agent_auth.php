<?php

/**
 * Token agenta polowego (NUC / Raspberry).
 * Kolejność: energy_agent_secrets.php → .htpasswords/.env (ENERGY_AGENT_TOKEN) → getenv.
 */

function energy_agent_load_env()
{
    static $loaded = false;
    if ($loaded) {
        return;
    }
    $loaded = true;

    $envPhp = dirname(__DIR__, 2) . '/env.php';
    if (!is_file($envPhp)) {
        return;
    }
    require_once $envPhp;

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

function energy_agent_expected_token()
{
    $secretsFile = __DIR__ . '/energy_agent_secrets.php';
    if (is_file($secretsFile)) {
        $cfg = include $secretsFile;
        if (is_array($cfg) && !empty($cfg['agent_token'])) {
            return (string) $cfg['agent_token'];
        }
    }

    energy_agent_load_env();

    $env = getenv('ENERGY_AGENT_TOKEN');
    if ($env !== false && $env !== '') {
        return (string) $env;
    }

    return '';
}

/**
 * @return bool
 */
function energy_agent_validate_request(array $body)
{
    $expected = energy_agent_expected_token();
    if ($expected === '') {
        return false;
    }

    $headerToken = '';
    if (isset($_SERVER['HTTP_X_AGENT_TOKEN'])) {
        $headerToken = (string) $_SERVER['HTTP_X_AGENT_TOKEN'];
    }

    $bodyToken = isset($body['token']) ? (string) $body['token'] : '';

    return hash_equals($expected, $headerToken) || hash_equals($expected, $bodyToken);
}
