/**
 * Źródło prawdy UI: 3. Rozmowa sekretariat — gatekeeper (tekst główny).
 * Obiekcje/tarcze: przegladGatekeeperObiekcjeData.js
 * Warianty koloru: sampleCallSekretariatByColor.js
 * Placeholders: [IMIĘ] (decydent, mianownik), [MIEJSCOWOŚĆ].
 */

function fillPlaceholders(text, contact) {
  const name = String(contact?.name_first || "").trim() || "Tomasz";
  const city =
    String(contact?.field_value_18 || contact?.city || "").trim() || "[MIEJSCOWOŚĆ]";
  return String(text || "")
    .replace(/\[IMIĘ\]/g, name)
    .replace(/\[MIEJSCOWOŚĆ\]/g, city);
}

export const SAMPLE_CALL_SEKRETARIAT = `# ROZMOWA SEKRETARIAT — GATEKEEPER

Cel: ustalić osobę odpowiedzialną → połączenie albo konkretny kontakt → ewentualnie follow-up.
Nie prezentuj całej oferty osobie na wejściu.

Lekcja 3 Arcymistrz. To sojusznik: chroni czas, filtruje wiadomości, ocenia wiarygodność.
Przegrywasz na „w jakiej sprawie?”, jeśli nie masz konkretu.

Kolor podpowiada, jak mówić. Odpowiedzi pokazują, o czym. Nie przypisuj potrzeb wyłącznie z koloru.

10 sekund: jak Cię zatrzymuje = typ. Potem jedna technika, spokojny ton.

---

## 4 TYPY (jak 4 kolory)

1. STRAŻNIK PROCEDURALNY — regulamin, mail, nie łączę bez tematu. → niebieski (spokojny, analityczny)
2. ASYSTENTKA DECYZYJNA — kalendarz szefa, trzeba przekonać merytorycznie. → czerwony (szybki, konkretny)
3. WIELOZADANIOWA RECEPCJA — szybkość i konkret. → zielony (spokojny, zaufanie)
4. RODZINNY — żona / mąż / dziecko. Relacja i docenienie. → żółty (energiczny, relacyjny)

Ściągi kolorów: poniżej w tej samej sekcji.

---

## OTWARCIE — ZAWSZE KONKRET

TY: Dzień dobry, Korneliusz Rduch. Dzwonię w temacie przeglądu instalacji elektrycznej w [MIEJSCOWOŚĆ]. To pan [IMIĘ]?
[CISZA]

SEKRETARIAT: „W jakiej sprawie?”
TY: Chodzi o możliwość wykonania okresowego przeglądu instalacji elektrycznej — pomiary i protokół. To pan [IMIĘ], prawda?
albo: Chodzi konkretnie o pomiary instalacji i protokół z przeglądu. Kto się tym u Państwa zajmuje?

NIE MÓW: „Chciałbym porozmawiać z prezesem.” / „Mam ciekawą ofertę.” / „Przepraszam, że przeszkadzam.” / „Nie dzwonię z ofertą.” / „Wiem, że ten temat jest u Państwa na stole.” (jeśli nie masz takiej informacji)
MÓW: „Chciałbym ustalić, czy ten temat jest obecnie u Państwa aktualny i kto się nim zajmuje.”

---

## JEŚLI ŁĄCZY

TY: Dziękuję. Mogę się powołać, że to Pani wskazała ten kontakt?

Potem skrypt 1. kontaktu — już z decydentem. Nie wykładaj oferty gatekeeperowi.

---

## BANK — typowe zagrywki

### „Proszę wysłać maila.”
TY: Wyślę, oczywiście. Żeby nie trafił do kosza: na co ma być zaadresowany, żeby go otworzył?
albo: Chętnie. Maile w tym temacie często giną. Kiedy pan [IMIĘ] ma dwie minuty?
albo: Wyślę dziś. Czy mogę napisać, że rozmawiałem z Panią i to Pani sugerowała ten kontakt?

### „Nie ma go.”
TY: Rozumiem. O której zwykle bywa przy telefonie?
albo: Kiedy według Pani jest największa szansa, że go złapię?
albo: A czy jest ktoś, kto go w tym temacie zastępuje?

### „Nie łączymy z handlowcami.”
TY: Rozumiem zasadę. Chodzi o możliwość okresowego przeglądu instalacji. Do kogo mogę z tym trafić?
albo: Nie proszę od razu o połączenie. Kto u Państwa odpowiada za instalację / przeglądy?

### „Mamy już elektryka.”
TY: Domyślałem się. Nie po to, żeby go zmieniać — jedna rzecz, której zwykle nie robią przy bieżącej opiece.
albo: To dobrze. A jest coś, co w tej współpracy chcielibyście robić lepiej?

### „Prezes nie rozmawia przez telefon.”
TY: Jak w takim razie do niego trafiają takie tematy? Chcę po Państwa sposobie.
albo: Na jaki adres to wysłać, żeby faktycznie do niego dotarło?

### „Nie jesteśmy zainteresowani.”
TY: Rozumiem. Chciałbym tylko ustalić, czy przegląd instalacji jest u Państwa tematem, czy macie to poukładane.
albo: Jedno zdanie o pomiarach i protokole — i sama Pani oceni, czy to w ogóle temat.

### „BHP / własny dział / przetarg — trzy oferty.”
TY: Rozumiem — nie omijam procedury. Kto u Państwa ogłasza taki temat albo zbiera oferty?
albo: Wystarczy nazwisko albo dział. Kiedy następne trzy oferty — i na kogo to adresować?

---

## 7 TECHNIK — SKRÓT

1. WYSOKI STATUS (duża: działa · mikro: ryzykowne)
   „Rduch. Do pana [IMIĘ], w temacie przeglądu. Czy może mnie Pani połączyć z osobą, która odpowiada za przeglądy instalacji?”
   Nie kłam, że jesteście umówieni.

2. NAZWISKO I SPRAWA (wszędzie)
   „W temacie przeglądu w [MIEJSCOWOŚĆ]. To pan [IMIĘ]?”

3. PYTANIE ZAMIAST PROŚBY (duża: działa)
   Nie proś od razu o połączenie — poproś o informację.
   „Kto odpowiada za instalację? Nie chcę zabierać czasu niewłaściwej osobie.”

4. SOJUSZNIK (wszędzie — najbezpieczniejsza)
   „Pomoże mi Pani? Jak najlepiej skontaktować się z tą osobą w takim temacie?”
   Po pomocy: „Mogę się powołać, że to Pani wskazała?”

5. NIE O TEJ PORZE (mikro: działa)
   Przed 8 / lunch / po 17 / piątek po południu — gdy recepcja nie odbiera.
   „Dzwonię wcześnie, bo po dziewiątej już się nie da.”

6. WIELE KANAŁÓW (wszędzie)
   Telefon zadaje pytanie. Mail przypomina. Nie kopiuj tego samego tekstu.

7. WARTOŚĆ NA START (wszędzie — tylko z konkretem)
   „Przy przeglądzie pomiarowym widać, co jest OK, a co wymaga poprawy — z protokołem. Czy to u Państwa temat?”
   OGÓLNIK NIE DZIAŁA: „mamy ciekawą ofertę dla firm z branży.”

---

## CZERWONE LINIE

X Kłamać o relacji („rozmawialiśmy”), gdy to nieprawda
X Podszywanie się
X Agresja / nacisk po jasnym „nie”
X Ignorować RODO
X Obietnice, żeby tylko przejść
X Zrażać się personalnie

Miernik: połączenie z decydentem albo konkretny follow-up. Nie „zostawię numer”.
`;

export function fillSampleCallSekretariat(contact) {
  return fillPlaceholders(SAMPLE_CALL_SEKRETARIAT, contact);
}

export const SEKRETARIAT_FORBIDDEN = [
  "Łączymy?",
  "Co muszę zrobić, żeby Pani mnie do niego puściła",
  "To konkret, nie śmieć",
  "Nie dzwonię z ofertą",
  "Wiem, że ten temat jest u Państwa na stole",
];
