/**
 * Rozmowa sekretariat w 4 kolorach.
 * Lekcja 3: 4 typy gatekeepera = 4 sposoby myślenia. Technikę dobierasz do tego, kto odebrał.
 * Placeholders: [IMIĘ], [MIEJSCOWOŚĆ].
 */

import { CLIENT_COLOR_ORDER, CLIENT_COLOR_META } from "./sampleCallByColor.js";

export { CLIENT_COLOR_ORDER, CLIENT_COLOR_META };

const CZERWONY = `# SEKRETARIAT — CZERWONY (ASYSTENTKA DECYZYJNA)

Typ: kalendarz szefa, realny wpływ. Trzeba przekonać merytorycznie.
Napęd: czas i konkret. Język: korzyści. Krótko, pewnie.
Jak mówić: szybko i konkretnie. Kolor ≠ potrzeby klienta.

Nie: długi wstęp, „może Pani rozważyć”, tłumaczenie się.

---

## ROZPOZNAJ (10 s)

Pyta, o co chodzi. Może przepuścić albo zablokować.

---

## ROZMOWA

TY: Dzień dobry, Korneliusz Rduch. Do pana [IMIĘ], temat: przegląd pomiarowy w [MIEJSCOWOŚĆ]. Czy może mnie Pani połączyć z osobą, która odpowiada za przeglądy instalacji?
[CISZA]

SEKRETARIAT: „W jakiej sprawie? Ja ustalam kalendarz.”
TY: Chodzi konkretnie o pomiary instalacji i protokół z przeglądu. Pan [IMIĘ] to zamyka. Jak najlepiej skontaktować się z tą osobą w takim temacie?
[CISZA]

Wariant wartość:
TY: Jedno zdanie: przegląd pomiarowy z protokołem — pan [IMIĘ] oceni w dwie minuty. Co potrzeba, żeby to przeszło przez Panią?

→ ŁĄCZY
TY: Dziękuję. Dwie minuty i oddaję spokój.

→ „Proszę maila.”
TY: Wyślę dziś. Żeby otworzył: na jaki adres i z jakim tematem? Napiszę, że to Pani skierowała.

→ „Nie ma go.”
TY: Kiedy według Pani ma dwie minuty — dziś po 16 czy jutro przed południem?

---

## ŹLE

„Łączymy?”
„Co muszę zrobić, żeby Pani mnie do niego puściła?”
„Chciałbym prosić o chwilę prezesa.”
„Mam ofertę, którą warto zobaczyć.”
`;

const NIEBIESKI = `# SEKRETARIAT — NIEBIESKI (STRAŻNIK PROCEDURALNY)

Typ: duża firma, regulamin. „Nie mogę.” „Proszę maila.” „Nie łączę bez tematu.”
Napęd: informacja i procedura. Język: strat / faktów.
Techniki z lekcji 3: wysoki status + konkret (Dominika — bingo). Pytanie o informację, nie błaganie o połączenie.
W mikro: wysoki status jest ryzykowny — wtedy technika 2 albo 4.

Nie: story, „co by się musiało wydarzyć”, teksty ze średniowiecza sprzedaży.

---

## ROZPOZNAJ (10 s)

Sztywne zasady. Merytoryka oferty go nie rusza. Rusza status i sprawdzalny konkret z researchu.

---

## ROZMOWA

TY: Dzień dobry, Rduch. W temacie przeglądu instalacji w [MIEJSCOWOŚĆ] — do pana [IMIĘ].
[CISZA]

SEKRETARIAT: „Nie łączę bez tematu. Proszę zostawić wiadomość / maila.”
TY: Pani [imię, jeśli padło]: rozumiem, że filtrujecie tematy. Konkret: pomiary i protokół przeglądu. To temat pana [IMIĘ], prawda? Proszę połączyć — albo kto u Państwa za to odpowiada.
[CISZA]

Lekcja 3 (status + konkret):
TY: Chciałbym ustalić, czy ten temat jest obecnie u Państwa aktualny. Dla pana [IMIĘ] to będzie konkretny temat pomiarów i protokołu. Proszę o przekierowanie — albo kto za to odpowiada.

→ „Regulamin — tylko mail.”
TY: Wyślę. Żeby nie trafił do kosza: na kogo zaadresować i co wpisać w temacie, żeby to otworzył?
TY: Mogę napisać, że rozmawiałem z Panią?

→ „Nie łączymy z handlowcami.”
TY: Rozumiem zasadę. Chodzi o możliwość okresowego przeglądu instalacji. Kto odpowiada za instalację / energię? Resztę załatwię sam.

---

## ŹLE

Wysoki status = kłamstwo („jesteśmy umówieni”).
„To konkret, nie śmieć.”
„Wiem, że u Państwa ten temat jest na stole.” (bez podstawy)
„Nie dzwonię z ofertą.”
„Co by się musiało wydarzyć, żebym przeszedł?”
`;

const ZOLTY = `# SEKRETARIAT — ŻÓŁTY (RODZINNY GATEKEEPER)

Typ: żona, mąż, dziecko właściciela. Relacja, nie sprzedaż.
Napęd: docenienie. Firma rodzinna pragnie uznania (lekcja 3).
Techniki: sojusznik + pytanie. Autentyczność.

Nie: status korporacyjny, „łączymy?”, nacisk, oferta.

---

## ROZPOZNAJ (10 s)

Mówi „mąż / tata / u nas w firmie”. Ciepło albo ostrożnie. Nie ma regulaminu — ma lojalność.

---

## ROZMOWA

TY: Dzień dobry, Korneliusz Rduch. Dzwonię w temacie przeglądu instalacji w [MIEJSCOWOŚĆ] — do pana [IMIĘ]. Pomoże mi Pani, żebym nie wpadł jak natręt?
[CISZA]

SEKRETARIAT: „A w jakiej sprawie? To mój mąż / to rodzinna firma.”
TY: Przejrzałem: robicie to u siebie, na swoim. Szacunek — nie chcę strzelać na ślepo. Niech mi Pani podpowie: z kim o przeglądzie pomiarowym rozmawiać i kiedy nie przeszkadzam.
[CISZA]

Sojusznik:
TY: Wolę zapytać Panią, niż zgadywać. Czy to w ogóle temat, którym ktoś u Was się zajmuje?
TY: Gdyby Pani była na moim miejscu — jak by Pani do tego podeszła?

→ POMAGA
TY: Bardzo dziękuję, naprawdę mi Pani pomogła. Mogę się powołać, że to Pani wskazała?

→ „Nie teraz / wyślij maila.”
TY: Zostawię jedno zdanie na mailu i oddzwonię, kiedy Pani powie że spokojniej. Dziś po 16 czy jutro przed południem?

---

## ŹLE

Ton prezesa do żony właściciela.
Sprzedaż przez nią, jakby była handlowcem.
Brak docenienia firmy.
`;

const ZIELONY = `# SEKRETARIAT — ZIELONY (WIELOZADANIOWA RECEPCJA)

Typ: mikrofirma, 10 rzeczy naraz. Chce szybko skończyć i wrócić do swoich.
Napęd: pomoc i zaufanie. Język: straight line, prośba o wskazówkę (lekcja 3: „jak do zielonego”).
Techniki: pytanie zamiast prośby · sojusznik. Szybkość i konkret.

Nie: wykład, status „Rduch. Łączymy?”, długie „wartość na start”.

---

## ROZPOZNAJ (10 s)

Nie wie, czy dostawca, klient czy handlowiec. Przerywa. „Tak? Słucham? W sprawie?”

---

## ROZMOWA

TY: Dzień dobry, Korneliusz Rduch. Przegląd instalacji w [MIEJSCOWOŚĆ] — do pana [IMIĘ]. 20 sekund i Pani wraca do swoich.
[CISZA]

SEKRETARIAT: „A o co chodzi, bo ja tu wszystko biorę.”
TY: Jedna prośba: niech mi Pani podpowie, jak najlepiej skontaktować się z panem [IMIĘ] w sprawie pomiarów i protokołu. Nie chcę zajmować niewłaściwej osoby.
[CISZA]

Albo:
TY: Kto u Was odpowiada za instalację? Nie chcę zgadywać.

→ „Łączę.”
TY: Super, dziękuję. Już nie zatrzymuję.

→ „Nie ma / wyślijcie maila.”
TY: O której go najłatwiej złapać? Wystarczy mi godzina — resztę ogarnę sam.
TY: Albo mail: napiszę, że Pani wskazała. Jaki adres?

→ „Nie wiem.”
TY: To kto by wiedział? Wystarczy nazwisko.

---

## ŹLE

Długi pitch.
„Co by się musiało wydarzyć?”
Trzymanie jej na linii, jakby miała czas.
`;

const BY_COLOR = {
  czerwony: CZERWONY,
  żółty: ZOLTY,
  niebieski: NIEBIESKI,
  zielony: ZIELONY,
};

function fillPlaceholders(text, contact) {
  const name = String(contact?.name_first || "").trim() || "Tomasz";
  const city =
    String(contact?.field_value_18 || contact?.city || "").trim() || "[MIEJSCOWOŚĆ]";
  return String(text || "")
    .replace(/\[IMIĘ\]/g, name)
    .replace(/\[MIEJSCOWOŚĆ\]/g, city);
}

export function fillSekretariatColorSheet(contact, color) {
  const key = color === "zolty" ? "żółty" : color;
  const src = BY_COLOR[key];
  if (!src) return "";
  return fillPlaceholders(src, contact);
}
