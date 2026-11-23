<?php

require_once __DIR__ . '/../shared/energy_fields.php';

/**
 * Tworzy tabelę energy_measurements jeśli nie istnieje (pierwsze uruchomienie symulatora).
 */

/**
 * @param PDO $pdo
 * @return bool true gdy tabela została właśnie utworzona
 */
function energy_ensure_measurements_table(PDO $pdo)
{
    if (energy_table_exists($pdo)) {
        return false;
    }

    $sql = <<<'SQL'
CREATE TABLE IF NOT EXISTS energy_measurements (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    device_id INT UNSIGNED NOT NULL,
    meter_serial VARCHAR(32) NULL,
    measured_at DATETIME NOT NULL,
    kw DECIMAL(12, 4) NULL,
    kvar DECIMAL(12, 4) NULL,
    kva DECIMAL(12, 4) NULL,
    cos_phi DECIMAL(6, 4) NULL,
    tg_phi DECIMAL(8, 4) NULL,
    kw_l1 DECIMAL(12, 4) NULL,
    kw_l2 DECIMAL(12, 4) NULL,
    kw_l3 DECIMAL(12, 4) NULL,
    kvar_l1 DECIMAL(12, 4) NULL,
    kvar_l2 DECIMAL(12, 4) NULL,
    kvar_l3 DECIMAL(12, 4) NULL,
    kva_l1 DECIMAL(12, 4) NULL,
    kva_l2 DECIMAL(12, 4) NULL,
    kva_l3 DECIMAL(12, 4) NULL,
    cos_phi_l1 DECIMAL(6, 4) NULL,
    cos_phi_l2 DECIMAL(6, 4) NULL,
    cos_phi_l3 DECIMAL(6, 4) NULL,
    tg_phi_l1 DECIMAL(8, 4) NULL,
    tg_phi_l2 DECIMAL(8, 4) NULL,
    tg_phi_l3 DECIMAL(8, 4) NULL,
    voltage_l1 DECIMAL(8, 2) NULL,
    voltage_l2 DECIMAL(8, 2) NULL,
    voltage_l3 DECIMAL(8, 2) NULL,
    current_l1 DECIMAL(10, 3) NULL,
    current_l2 DECIMAL(10, 3) NULL,
    current_l3 DECIMAL(10, 3) NULL,
    thdu_l1 DECIMAL(6, 2) NULL,
    thdu_l2 DECIMAL(6, 2) NULL,
    thdu_l3 DECIMAL(6, 2) NULL,
    thdi_l1 DECIMAL(6, 2) NULL,
    thdi_l2 DECIMAL(6, 2) NULL,
    thdi_l3 DECIMAL(6, 2) NULL,
    raw_json JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_device_measured (device_id, measured_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL;

    $pdo->exec($sql);

    if (!energy_table_exists($pdo)) {
        throw new Exception('Nie udało się utworzyć tabeli energy_measurements');
    }

    return true;
}
