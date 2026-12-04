# Pomiary (`pomiary.instalcrm`) — mapa dokumentacji

Aktualizacja: 23.11.2026.

## Zakres tego repo

Pakiet analizy sieci / UI pomiarów (m.in. `analiza_sieci/`), używany jako zależność npm przez Centralikę. **Nie** przechowuje tu:

- sekretów Play / OpenAI (to InstalCRM → Integracje),
- JSON rozmów telefonicznych (`php/rozmowy/{company_id}/` jest na hoście Centraliki),
- kart kontaktu ani kolejki Pracy InstalCRM.

## Gdzie szukać mostu CRM ↔ rozmowy

| Temat | Dokument |
|-------|----------|
| Play, OpenAI per firma, rozmowy spoza CRM, UI Centraliki | `C:\dev\instalcrm\docs\INTEGRACJE_CENTRALKA_I_PLAY.md` |
| Stan InstalCRM | `C:\dev\instalcrm\docs\STAN_PROJEKTU.md` |
| Stan Centraliki (TX, deep-link, magazyn JSON) | `C:\dev\centralka.instalcrm.pl\docs\STAN.md` |

## Utrzymanie

Przy zmianie tylko analizy/pomiarów aktualizuj docs w tym katalogu. Przy zmianie integracji telefonii / TX — dokument właściciela tematu jest w InstalCRM lub Centralice, nie kopiuj tu drugiej kopii reguł.
