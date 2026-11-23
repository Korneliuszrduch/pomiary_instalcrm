/**
 * Ściągi rozmowy po ofercie na przegląd — jeden wariant na kolor (kod sprzedaży).
 * Placeholders: [IMIĘ], [MIEJSCOWOŚĆ].
 */

export const CLIENT_COLOR_ORDER = ["czerwony", "żółty", "niebieski", "zielony"];

export const CLIENT_COLOR_META = {
  czerwony: { label: "wojownik", naped: "czas", jezyk: "korzyści" },
  żółty: { label: "klaun", naped: "marzenia", jezyk: "storytelling" },
  niebieski: { label: "profesor", naped: "informacja", jezyk: "strat" },
  zielony: { label: "romantyk", naped: "pomoc i zaufanie", jezyk: "straight line" },
};

const CZERWONY = `# ŚCIĄGA — CZERWONY (WOJOWNIK)

Napęd: CZAS. Język: KORZYŚCI.
Styl: krótko, pewnie, opadająca intonacja. Strzał → korzyść → cisza.
Nie: story, „może Pan rozważyć”, wahanie, długi wstęp.

---

## 1. OTWARCIE

Dzień dobry, Panie [IMIĘ], Korneliusz Rduch.

Dzwonię w konkretnym temacie — przegląd instalacji w [MIEJSCOWOŚĆ].
Mam 2 minuty. Zostajemy przy telefonie?

[CISZA]

→ TAK

Wysłałem ofertę. Minęło trochę czasu. Chcę wiedzieć jedno: temat załatwiony, czy nadal otwarty?

[CISZA]

---

## 2. POTRZEBA — SZYBKO

Co jest dla Pana teraz najważniejsze: czas, pewność, czy dokument na wypadek szkody?

[CISZA]

A kiedy instalacja była ostatnio mierzona?

[CISZA]

---

## 3. ARGUMENT (fakt → edukacja → korzyść)

Powiem wprost: bez protokołu nie ma twardego dowodu, że instalacja jest sprawna.

Co to znaczy dla Pana? Że jak coś się wydarzy, nie ma Pan dokumentu po swojej stronie.

Dzięki temu oszczędza Pan czas: jeden zjazd, pomiary, protokół, temat zamknięty.

[CISZA – NIE DOKLEJAJ CZWARTEGO ZDANIA]

---

## 4. ZAMKNIĘCIE

Nie pytaj, czy jest zainteresowany.

Panie [IMIĘ], skoro temat jest otwarty — działamy? Ustalamy termin.
Początek czy druga połowa przyszłego tygodnia?

→ dzień → 16:15 / 17:40 (nie pełna godzina) → wpisz i dziś potwierdź SMS/mailem.

Jeśli poda późny dzień: a czy dałby Pan radę dzień wcześniej o 15:40?

[CISZA – po pytaniu nic nie doklejaj]

---

## OBIEKCJA: „NIE MAM CZASU” / „DROGO” / „POMYŚLĘ”

4U: uszanuj → uściślij (BO chcę zrozumieć) → minus→plus → po 1/2/3 w tym kolorze → „choć 20%?” → TAK → która opcja bliższa, ta czy ta. Nie „co robimy?”.
Na otwarciu „nie mam czasu”: nigdy nie zawracałbym — kontrakt 2–3 min. Po prezentacji: właśnie że Pan nie ma czasu — to najlepsza informacja.
Elektryk: nie zamieniasz; jedna mała rzecz + zaplecze. Opinie: Pan sam oceni na obiekcie.

Nie kłóć się. Nie tłumacz się na jego terenie. Najpierw garda, potem trzy strzały + pytanie.

1. 90 minut na miejscu — temat z głowy w jeden dzień.
2. Protokół i konkret: co OK, co poprawić. Decyzja na faktach.
3. Nie wraca Pan do tego dwa razy.

To 90 minut na miejscu. Czy choć w części — choć w 20% — udało mi się odpowiedzieć?
[CISZA – czekasz na TAK]
Termin Pan wybiera. Czwartek 16:15 czy piątek 17:40?
`;

const ZOLTY = `# ŚCIĄGA — ŻÓŁTY (KLAUN)

Napęd: MARZENIA. Język: STORYTELLING.
Styl: ciepło, energia, uśmiech w głosie. Obraz w głowie, potem konkret.
Historia: kontekst → co pękło → co groziło → rezultat → puenta. Bez konfliktu to nie storytelling.
Nie: sucha lista, protokół na starcie, monotonny ton.

---

## 1. OTWARCIE

Dzień dobry, Panie [IMIĘ], Korneliusz Rduch z tej strony.

Dzwonię, bo wracam do tematu, o którym rozmawialiśmy — przegląd w [MIEJSCOWOŚĆ].
Kojarzy Pan tę rozmowę?

[CISZA]

→ TAK

Wysłałem wtedy ofertę. Minęło trochę czasu i ciekaw jestem, jak to u Pana dalej potoczyło się z tym tematem.

[CISZA – NIE PODPOWIADAJ]

---

## 2. POTRZEBA — NIECH OPOWIADA

Panie [IMIĘ], co było wtedy dla Pana najważniejsze, kiedy wybierał Pan, czy w ogóle iść w ten przegląd?

[CISZA]

Czy może Pan powiedzieć coś więcej — jak to u Pana wygląda, ten dom, ta instalacja?

[CISZA]

---

## 3. ARGUMENT (obraz → korzyść)

Wyobraź Pan sobie taką sytuację: coś się dzieje z instalacją, a Pan ma protokół i konkretną informację, co jest sprawne, a co wymaga poprawy.

Jest taka historia z klientami: odkładają temat, a potem stresują się, gdy trzeba coś udowodnić ubezpieczycielowi albo zarządcy.

Dzięki temu ma Pan spokój i jasny obraz — nie zgadywanie.

[CISZA]

---

## 4. ZAMKNIĘCIE

Panie [IMIĘ], skoro ten temat nadal u Pana żyje, dajmy mu konkretny dzień, żeby nie wracał w kółko.

Wygodniej początek czy druga połowa przyszłego tygodnia?

→ dzień → 16:15 / 17:40 → „wpisuję i dziś wysyłam potwierdzenie, żeby Pan miał to z głowy”.

Jeśli poda późny dzień: a czy dałby Pan radę dzień wcześniej o 15:40?

[CISZA]

---

## OBIEKCJA: „POMYŚLĘ” / „NIE TERAZ”

4U: uszanuj → uściślij (BO chcę zrozumieć) → minus→plus → trzy obrazy w tym kolorze → „choć 20%?” → TAK → która opcja bliższa, ta czy ta. Nie „co robimy?”.
Na otwarciu „nie mam czasu”: nigdy nie zawracałbym — kontrakt. Po prezentacji: właśnie że nie ma czasu = plus.

Nie sucha lista. Najpierw garda, potem trzy obrazy + pytanie.

1. Wyobraź Pan sobie dokument i spokój, zamiast tematu w powietrzu.
2. Znam obiekt: „świeciło się”, a jak poszło ubezpieczenie — nie było protokołu.
3. Dlatego dzwonię teraz, zanim ten moment nastąpi.

Rozumiem. Często właśnie to „pomyślę” zostawia temat w powietrzu i wraca w najmniej przyjemnym momencie.

Żebym wiedział, czy w ogóle wracać — to „nie” na teraz, czy na ten temat?
`;

const NIEBIESKI = `# ŚCIĄGA — NIEBIESKI (PROFESOR)

Napęd: INFORMACJA. Język: STRAT / OCHRONY.
Styl: spokojnie, precyzyjnie, pauzy. Fakt → mechanizm → co chroni.
Nie: hype, pośpiech, „zaufaj mi”, presja na decyzję.

---

## 1. OTWARCIE

Dzień dobry, Panie [IMIĘ], Korneliusz Rduch.

Kontaktowaliśmy się w sprawie przeglądu instalacji elektrycznej w [MIEJSCOWOŚĆ].
Potrzebuję 2–3 minuty. Jeżeli nie ma Pan teraz tego czasu — rozumiem, zadzwonię kiedy indziej.

[CISZA]

→ TAK

Wysłałem ofertę. Minęło trochę czasu. Chciałem sprawdzić, czy przegląd został w międzyczasie wykonany, czy temat został odłożony.

[CISZA]

---

## 2. POTRZEBA — DANE I WARUNKI

Proszę powiedzieć: kiedy mniej więcej instalacja była ostatnio sprawdzana pomiarami?

[CISZA]

Czy od tego czasu były zmiany: fotowoltaika, pompa ciepła, nowa rozdzielnica, dodatkowe obwody?

[CISZA]

Co jest dla Pana najważniejsze przy takim rozwiązaniu — zakres pomiarów, protokół, czy warunki wykonania?

[CISZA]

---

## 3. ARGUMENT (fakt → edukacja → strata)

Fakty są takie, że bez protokołu z przeglądu nie ma twardego dowodu, że instalacja jest sprawna.

Co to znaczy dla Pana? Że w razie zdarzenia ryzyko i brak dokumentu zostają po Pańskiej stronie.

Osoby, które mają przegląd, mają pewniejszą wypłatę, gdyby się coś wydarzyło.
Zabezpiecza Pana przed sytuacją, w której trzeba tłumaczyć stan instalacji bez pomiarów.

[CISZA – NIE PRZYSPIESZAJ]

---

## 4. ZAMKNIĘCIE

Nie „trzeba zdecydować teraz”.

Panie [IMIĘ], jeśli te warunki są dla Pana jasne, możemy ustalić termin, żebym zarezerwował dojazd i zestaw pomiarowy.

Wygodniejszy byłby początek czy druga połowa przyszłego tygodnia?

→ dzień → 16:15 / 17:40 (nie pełna godzina) → dziś potwierdzenie.

Jeśli poda późny dzień: a czy dałby Pan radę dzień wcześniej o 15:40?

[CISZA]

---

## OBIEKCJA: „MUSZĘ TO PRZEANALIZOWAĆ” / „PRZEŚLIJ JESZCZE RAZ”

4U: uszanuj → uściślij (BO chcę zrozumieć) → minus→plus → trzy fakty w tym kolorze → „choć 20%?” → TAK → która opcja bliższa, ta czy ta. Nie „co robimy?”.
Na otwarciu „nie mam czasu”: nigdy nie zawracałbym — kontrakt. Po prezentacji: właśnie że nie ma czasu = plus.

Nie hype. Najpierw garda, potem trzy zabezpieczenia, zapytaj.

1. Bez aktualnego protokołu nie ma twardego dowodu.
2. Jak coś się wydarzy — ryzyko zostaje po Pańskiej stronie.
3. Przegląd to pomiary i dokument, nie opinia.

Rozumiem. Oferta jest w mailu — zakres, pomiary, protokół.
Żebym wiedział, czy wracać: brakuje informacji merytorycznej, czy raczej czasu na decyzję?

Jeśli brakuje danych — odpowiadasz na JEDNO pytanie. Nie doklejasz całej oferty.
`;

const ZIELONY = `# ŚCIĄGA — ZIELONY (ROMANTYK)

Napęd: POMOC I ZAUFANIE. Język: STRAIGHT LINE.
Styl: miękko, wolniej, życzliwie. Najpierw wysłuchaj.
Kolejność: ethos → logos → patos → kairos (moment dopiero na końcu, nigdy na starcie).
Nie: dominacja, „trzeba zdecydować teraz”, gadanie zamiast słuchania.

---

## 1. OTWARCIE

Dzień dobry, Panie [IMIĘ], Korneliusz Rduch z tej strony.

Dzwonię, bo wcześniej rozmawialiśmy o przeglądzie instalacji w [MIEJSCOWOŚĆ].
Czy znaleźlibyśmy 2–3 minuty? Jeśli teraz jest niewygodnie — powiedz Pan, kiedy mogę oddzwonić.

[CISZA]

→ TAK

Wysłałem wtedy ofertę. Nie chcę Pana poganiać. Chciałem tylko usłyszeć, jak Pan to teraz widzi.

[CISZA]

---

## 2. POTRZEBA — PRZESTRZEŃ

Panie [IMIĘ], mam prośbę: co było dla Pana wtedy najważniejsze w tym temacie?

[CISZA]

Jak Pan myśli — co byłoby teraz najbardziej pomocne: pewność, że instalacja jest sprawna, dokument na później, czy po prostu spokój, że to sprawdzone?

[CISZA]

Czy ktoś jeszcze w domu / w firmie też na tym polega — rodzina, pracownicy, najemcy?

[CISZA]

---

## 3. ARGUMENT (zaufanie → pomoc → otoczenie)

To nie jest tylko Pan temat. Protokół i pomiary dają spokój też ludziom wokół Pana.

Bez przeglądu, gdyby coś się wydarzyło, trudniej pokazać, że instalacja była sprawdzona.
Z przeglądem ma Pan konkretną informację i dokument — i nie zostaje Pan z tym sam.

[CISZA]

---

## 4. ZAMKNIĘCIE

Bez presji. Propozycja + wybór.

Panie [IMIĘ], jeśli to ma Panu pomóc, możemy po prostu znaleźć spokojny termin.
Wygodniej początek czy druga połowa przyszłego tygodnia?

→ dzień → 16:15 / 17:40 → dziś potwierdzenie, bez presji.

Jeśli poda późny dzień: a czy dałby Pan radę dzień wcześniej o 15:40?

[CISZA]

---

## OBIEKCJA: „NIE WIEM” / „MUSZĘ POMÓWIĆ Z…”

4U: uszanuj → uściślij (BO chcę zrozumieć) → minus→plus → trzy punkty pomocy → „choć 20%?” → TAK → która opcja bliższa, ta czy ta. Nie „co robimy?”.
„Muszę pomówić z…”: trójkąt — nie licz, że sprzeda za Ciebie. Czy na linii są wszyscy decydenci?

Nie dominuj. Najpierw garda, trzy punkty pomocy, potem jedno pytanie.

1. Nie chcę Panu nic wciskać — od lat robię pomiary w takich obiektach.
2. Chodzi o jasność, co z instalacją, dokument na papierze.
3. Spokój też dla ludzi wokół Pana, nie tylko Pana temat.

Rozumiem. To ważna decyzja i dobrze, że Pan o tym rozmawia z bliskimi.

Czy na tej rozmowie są wszyscy, którzy decydują? Jeśli nie — umówmy wspólny telefon, żeby [żona / mąż] usłyszał to samo, nie skrót. Wtorek 10:15 czy czwartek 15:40?

Nie: „to Pan powie i oddzwoni”.
`;

export const SAMPLE_CALL_BY_COLOR = {
  czerwony: CZERWONY,
  żółty: ZOLTY,
  niebieski: NIEBIESKI,
  zielony: ZIELONY,
};

function fillPlaceholders(text, contact) {
  const name = String(contact?.name_first || "").trim() || "Tomaszu";
  const city =
    String(contact?.field_value_18 || contact?.city || "").trim() || "[MIEJSCOWOŚĆ]";
  return String(text || "")
    .replace(/\[IMIĘ\]/g, name)
    .replace(/\[MIEJSCOWOŚĆ\]/g, city);
}

export function fillColorCheatSheet(contact, color) {
  const key = color === "zolty" ? "żółty" : color;
  const src = SAMPLE_CALL_BY_COLOR[key];
  if (!src) return "";
  return fillPlaceholders(src, contact);
}

/**
 * Skrypt pod zdiagnozowany kolor klienta (z transkrypcji).
 * @param {object} contact
 * @param {{ color?: string, label?: string, second?: string, second_label?: string, why?: string, how_to_speak?: string }|null} colorInfo
 */
export function fillIndividualCallScript(contact, colorInfo) {
  const color = colorInfo?.color === "zolty" ? "żółty" : colorInfo?.color;
  const meta = CLIENT_COLOR_META[color];
  if (!color || !meta) {
    return fillPlaceholders(
      `# INDYWIDUALNA ROZMOWA DLA KLIENTA

Kolor klienta jeszcze nieznany.

Najpierw posłuchaj pierwszych 20 sekund (tempo, czy przerywa, długość zdań).
Albo poczekaj, aż transkrypcja zapisze kolor na karcie.

Pytanie testowe:
„Co jest dla Pana najważniejsze, gdy wybiera Pan takie rozwiązanie?”

- czas, wynik, konkret → CZERWONY (ściąga w „Przykładowa rozmowa”)
- ludzie, wrażenia, opowieść → ŻÓŁTY
- dane, warunki, ryzyko → NIEBIESKI
- zaufanie, wsparcie, spokój → ZIELONY

Dopiero potem otwórz właściwą ściągę i prowadź.
`,
      contact
    );
  }

  const second = colorInfo.second && colorInfo.second !== color ? colorInfo.second : "";
  const secondMeta = second ? CLIENT_COLOR_META[second] : null;
  const header = [
    `# INDYWIDUALNA ROZMOWA — ${color.toUpperCase()} (${meta.label.toUpperCase()})`,
    "",
    `Napęd: ${meta.naped}. Język: ${meta.jezyk}.`,
    colorInfo.why ? `Diagnoza z transkrypcji: ${colorInfo.why}` : "",
    colorInfo.how_to_speak ? `Jak mówić: ${colorInfo.how_to_speak}` : "",
    secondMeta
      ? `Drugi kolor: ${second} (${secondMeta.label}). Po głównej ścieżce jedno zdanie w jego języku — bez mieszania całego skryptu.`
      : "",
    "",
    "Poniżej ściąga dopasowana do tego klienta. Czytaj, nie recytuj.",
    "",
    "==============================",
    "",
  ]
    .filter((line, i, arr) => line !== "" || (arr[i - 1] !== "" && i !== 0))
    .join("\n");

  return fillPlaceholders(header + fillColorCheatSheet(contact, color), contact);
}
