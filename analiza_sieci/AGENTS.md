# AGENTS.md — `crm-react` (frontend CRM)

Rozszerza `C:\dev\workspace-instructions\AGENTS.md` (root `C:\dev\AGENTS.md` = wskaźnik). Dotyczy wyłącznie tego repozytorium.

## Rola

Frontend CRM (Vite + React): UI Leadów, ściągi rozmów, trening obiekcji, energia, raporty faktur, kalendarz.

## Najważniejsze katalogi

| Ścieżka | Zawartość |
|---------|-----------|
| `src/App.jsx` | Routing stron |
| `src/pages/LeadsPage.jsx` | Główna karta leada |
| `src/pages/objection-training/` | UI treningu rozmów |
| `src/pages/*Data.js` | Dane ściąg / obiekcji |
| `src/api/` | Klient HTTP do `terminale/php` |
| `dist/` | **Generowany** build — nie edytuj ręcznie |

## Zasady

* Zachowuj istniejący routing w `App.jsx` (query `page=`, lazy load).
* Przed edycją danych / komponentów sprawdź **importy** (kto konsumuje plik).
* Nie twórz drugiego źródła tych samych reguł biznesowych rozmowy — reguły runtime są w backendzie: `terminale/php/config/conversation_framework.json` → `canonicalConversationModel` (opis: `terminale/docs/conversation-model.md`). FE może mieć lustro list wyboru (id/title), nie pełną kopię reguł.
* Przed pracą nad treningiem / ściągami / oceną rozmowy najpierw sprawdź kanoniczny model w `terminale/docs/conversation-model.md`.
* Zachowuj kompatybilność z kontraktem API backendu (stare pola requestu muszą działać).
* Nie zmieniaj nazw statusów / pól CRM bez migracji uzgodnionej z `terminale/`.
* OpenAI wywołuj **tylko** przez PHP — nigdy klucz w bundlu FE.

## Weryfikacja zmian

Stosuj wspólną zasadę weryfikacji proporcjonalnej do zmiany. Polecenia z package.json uruchamiaj w tym repo:
- `npm test -- <ścieżka testu>` dla dotkniętej logiki (Vitest).
- `npx eslint <zmienione pliki>` przy zmianie kodu; nie rozszerzaj poprawki o cały istniejący dług lintowania.
- `npm run build` przy zmianach wpływających na kompilację/importy, konfigurację lub wydanie; nie przy samej dokumentacji.
- Przy zmianie UI sprawdź stan ładowania, błąd, brak danych i właściwe szerokości. Zmiana API wymaga sprawdzenia kontraktu z terminale.

`dist/` jest wynikiem buildu. Nie publikuj go bez polecenia obejmującego wdrożenie.

## Dokumentacja

Dokumentacja starego CRM (nie InstalCRM ani innych produktów): `../workspace-instructions/docs/WAZNE/`
Indeks linków FE/BE: `../workspace-instructions/docs/WAZNE/DOCS_MAP.md`  
Po edycji SoT / AGENTS workspace: `../workspace-instructions/scripts/install-to-workspace.ps1`

* Architektura: `../workspace-instructions/docs/WAZNE/ARCHITEKTURA_CRM.md`
* Trening: `../workspace-instructions/docs/WAZNE/modules/conversation-training.md`
* Ściągi: `../workspace-instructions/docs/WAZNE/modules/lead-cheat-sheets.md`
* Testy: `../workspace-instructions/docs/WAZNE/TESTY.md`
* Deploy: `../workspace-instructions/docs/WAZNE/DEPLOY.md`
* Decyzje: `../workspace-instructions/docs/WAZNE/DECYZJE_ARCHITEKTONICZNE.md`
* Centralka V3: `../workspace-instructions/docs/WAZNE/DOKUMENTACJA_CRM_CENTRALKA.md`

Mapa plików i właścicieli dokumentacji: `../workspace-instructions/docs/CRM_LEGACY_GUIDE.md`. Sugerowaną wiadomość commita przygotuj na prośbę; nie dopisuj automatycznie wpisu po każdej zmianie.
