<?php
/**
 * PHP 7.x compatibility helpers for energy module.
 */

if (function_exists('date_default_timezone_set')) {
    date_default_timezone_set('Europe/Warsaw');
}

if (!function_exists('energy_str_starts_with')) {
    function energy_str_starts_with($haystack, $needle)
    {
        if ($needle === '') {
            return true;
        }

        return strncmp((string) $haystack, (string) $needle, strlen((string) $needle)) === 0;
    }
}

if (!function_exists('str_starts_with')) {
    function str_starts_with($haystack, $needle)
    {
        return energy_str_starts_with($haystack, $needle);
    }
}
