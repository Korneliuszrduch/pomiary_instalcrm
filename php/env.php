<?php
if (!function_exists('load_env_file')) {
    /** Ładuje .env – próbuje dirname(__DIR__,2) (serwer) i dirname(__DIR__,1) (lokalnie) */
    function load_env_from_htpasswords(string $phpDir): void {
        $candidates = [
            dirname($phpDir, 2) . '/.htpasswords/.env',  // parent/.htpasswords (serwer)
            dirname($phpDir, 1) . '/.htpasswords/.env',  // terminale/.htpasswords (lokalnie)
        ];
        foreach ($candidates as $p) {
            if (is_readable($p)) {
                load_env_file($p);
                return;
            }
        }
    }
    function load_env_file(string $path): void {
        if (!is_readable($path)) return;
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || $line[0] === '#') continue;

            $pos = strpos($line, '=');
            if ($pos === false) continue;

            $key = trim(substr($line, 0, $pos));
            $val = trim(substr($line, $pos + 1));
            if ($key === '') continue;

            // Usuń otaczające cudzysłowy (działa w PHP 7)
            $len = strlen($val);
            if ($len >= 2) {
                $first = $val[0];
                $last  = $val[$len - 1];
                if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                    $val = substr($val, 1, -1);
                }
            }
            if (getenv($key) === false) {
                putenv("$key=$val");
            }
            $_ENV[$key]    = $val;
            $_SERVER[$key] = $val;
        }
    }
}
