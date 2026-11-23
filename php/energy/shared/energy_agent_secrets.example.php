<?php

/**
 * Opcja A (zalecane): .htpasswords/.env na serwerze — ENERGY_AGENT_TOKEN=...
 * Opcja B: skopiuj ten plik → energy_agent_secrets.php i ustaw agent_token.
 * Ten sam token w .env agenta na NUC (energy-poll/.env).
 * NIE commituj energy_agent_secrets.php do repozytorium.
 */
return array(
    'agent_token' => '',
);
