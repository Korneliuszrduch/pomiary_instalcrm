import { PRZEGLAD_OBJECTIONS, PRZEGLAD_OBJECTION_RULE } from "./przegladObiekcjeData.js";

/**
 * Źródło prawdy UI: 1. Pierwszy kontakt — zostawił dane.
 * Używane przez PrzegladPierwszyKontaktSheet (karta leada → Przykładowa rozmowa).
 * Placeholders: [MIEJSCOWOŚĆ], [CENA].
 * Markery rozmowy (nie z CRM): [POWTÓRZ POTRZEBĘ WŁASNYMI SŁOWAMI], [POWTÓRZ CEL KLIENTA]
 */

export const COLOR_SPEAK_RULE =
  "Kolor podpowiada, jak mówić (tempo, długość, ilość szczegółów). Odpowiedzi klienta pokazują, o czym mówić. Nie przypisuj potrzeb wyłącznie na podstawie koloru.";

export const SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT = {
  goal:
    "Cel: zgoda na 2–3 min → powód kontaktu → główna potrzeba → tylko brakujące dane do zakresu → krótko usługa → konkretny następny krok (termin lub follow-up).",
  flow:
    "Cel telefonu → Dzień dobry i pauza → przedstawienie → źródło kontaktu → konkretny temat → kontrakt 2–3 min → zgoda → temat telefonu → potrzeba + obecna sytuacja → przeszłe doświadczenia → oczekiwany rezultat → parafraza → rozwiązanie → następny krok",
  note:
    "Klient sam zostawił dane pod reklamą FB. To nie cold call. Pierwsze 30 s: dzień dobry i pauza. Tematu przeglądu nie wykładasz przed TAK na czas. Nie zamieniaj rozmowy w ankietę.",
  colorRule: COLOR_SPEAK_RULE,
  steps: [
    {
      n: 1,
      title: "Otwarcie — dzień dobry, pauza, kontrakt",
      hint:
        "Tylko „Dzień dobry” i CZEKAJ. Nie zrzucaj imienia, źródła i przeglądu w jednym tchu. Tematu nie ukrywaj — ale najpierw czas.",
      say: ["Dzień dobry."],
      cisza: true,
      ciszaLabel: "CISZA — czekaj na dzień dobry / słucham",
      forks: [
        {
          when: "Cisza / nikt nie odpowiada",
          say: "Czy ktoś tam jest?",
        },
        {
          when: "Dzień dobry / słucham / jestem",
          say:
            "Korneliusz Rduch z tej strony. Wypełnił Pan formularz pod naszą reklamą na Facebooku. Dzwonię w konkretnym temacie — czy znaleźlibyśmy teraz dla siebie 2–3 minuty na rozmowę?",
        },
        {
          when: "O co chodzi?",
          say:
            "Chodzi o przegląd instalacji elektrycznej, w którego sprawie zostawił Pan dane. Jeżeli mamy teraz 2–3 minuty, zadam dwa krótkie pytania i od razu ustalimy, czy możemy pomóc. Jeżeli nie, ustalmy dogodny termin.",
          dontSay: "W pięciu sekundach nie wytłumaczę sensu telefonu.",
        },
        {
          when: "Nie mam czasu / zły moment",
          say:
            "Rozumiem. Potrzebuję około 2–3 minut. Jeżeli teraz to zły moment, ustalmy konkretnie, kiedy mogę oddzwonić. Wygodniej dzisiaj po 16 czy jutro przed południem?",
          dontSay: "Gdyby Pan ten czas miał, nie zadzwoniłbym.",
        },
        {
          when: "Miękka odmowa (raczej nie / nie wiem czy potrzebuję / wszystko działa)",
          say:
            "Rozumiem. Czy bardziej chodzi o to, że wszystko obecnie działa, czy temat przeglądu został już załatwiony?",
        },
        {
          when: "Twarda odmowa (proszę nie dzwonić / nie chcę rozmawiać / kończymy)",
          say: "Rozumiem. Dziękuję za informację. Życzę dobrego dnia.",
          dontSay: "Obiecaliśmy sobie chwilę.",
        },
        {
          when: "Odbiera sekretariat / gatekeeper",
          say:
            "Nie prowadź skryptu 1. kontaktu. Otwórz: 3. Rozmowa sekretariat — i ściągę koloru osoby na wejściu.",
        },
      ],
      after:
        "→ TAK na czas. Ciepły FB: na „o co chodzi?” nazwij przegląd i domknij 2–3 min (D01). Potem pytania, nie oferta.",
    },
    {
      n: 2,
      title: "Po TAK — temat i powód kontaktu",
      say: [
        "Dziękuję. Chodzi o przegląd instalacji elektrycznej. Co skłoniło Pana do pozostawienia kontaktu?",
      ],
      cisza: true,
      ciszaLabel: "CISZA — słuchaj, nie wykładaj zakresu ani ceny",
      ifShort: "Czy mógłby Pan powiedzieć coś więcej?",
      after: "Nie przedstawiaj od razu całego zakresu, ceny, listy pomiarów ani terminu.",
    },
    {
      n: 3,
      title: "Obecna sytuacja i potrzeba",
      say: ["A co jest dla Pana najważniejsze przy takim przeglądzie?"],
      cisza: true,
      ifShort: "Na co jeszcze? Co Pan przez to rozumie?",
      motives: [
        "bezpieczeństwo",
        "stan instalacji",
        "protokół / dokumentacja",
        "konkretny problem",
        "spokój",
        "termin / konkret",
        "koszt",
        "ubezpieczenie",
        "zakup / sprzedaż domu",
      ],
      hint: "Kolor = JAK mówisz. Potrzeba = O CZYM. Klientowi nie mówisz o kolorach.",
    },
    {
      n: 4,
      title: "Przeszłe doświadczenia",
      hint: "Jedno pytanie, cisza. Potem tylko brakujące dane z karty.",
      say: [
        "Kiedy mniej więcej instalacja była ostatnio sprawdzana pomiarami?",
        "Czy od tego czasu były jakieś zmiany: pompa ciepła, remont, nowa rozdzielnica albo dodatkowe obwody?",
      ],
    },
    {
      n: 5,
      title: "Zakres do karty — tylko brakujące informacje",
      hint:
        "Sprawdź kartę kontaktu i pytaj wyłącznie o informacje, których brakuje. Jedno pytanie na raz. Jeśli klient zgłosi pytanie lub obiekcję, odpowiedź na nią przed powrotem do zbierania danych.",
      scopeCollect: true,
      scopeRest: [
        "Jaki to typ budynku — dom, szeregowiec, hala, biurowiec, mieszkanie w bloku czy kamienica?",
        "Jaka mniej więcej powierzchnia — do 100, do 200, czy powyżej 240 metrów?",
        "Ile to kondygnacji — parter, dwie, trzy, więcej?",
        "Czy jest fotowoltaika — brak, sama instalacja, czy z magazynem energii?",
        "Czy przy budynku jest wykonane uziemienie albo instalacja odgromowa? Jeśli Pan nie wie, sprawdzę to na miejscu.",
      ],
      internalNote:
        "Układ sieciowy i sposób wykonania uziemienia zweryfikuję na miejscu lub na podstawie dokumentacji. Nie pytaj klienta o symbole układów sieciowych.",
      cisza: true,
      after: "Bez podstawowych danych nie podajesz ceny. Nie rób pełnej ankiety, jeśli CRM już ma odpowiedzi.",
    },
    {
      n: 6,
      title: "Parafraza — powtórz własnymi słowami",
      hint:
        "Potrzeba i cel powstają w rozmowie — nie podstawiaj ich z CRM. Powtórz to, co usłyszałeś.",
      say: [
        "Powtórz własnymi słowami potrzebę i cel klienta:",
        "„Czyli jeżeli dobrze Pana rozumiem, zależy Panu przede wszystkim na [POWTÓRZ POTRZEBĘ WŁASNYMI SŁOWAMI] i chce Pan mieć pewność, że [POWTÓRZ CEL KLIENTA]. Dobrze rozumiem?”",
      ],
      after: "→ TAK. Dopiero teraz krótki argument / usługa.",
    },
    {
      n: 7,
      title: "Fakt → edukacja → korzyść",
      hint:
        "Jeden argument z potrzeby. Potem język koloru (jak mówić). Klientowi nie mówisz o kolorach.",
      showArguments: true,
      showColorArguments: true,
      cisza: true,
      ciszaLabel: "CISZA — nie dodawaj kolejnych argumentów",
    },
    {
      n: 8,
      title: "Usługa",
      say: [
        "Przegląd wykonuję pomiarowo, a nie tylko wizualnie. Sprawdzam stan techniczny instalacji i zabezpieczeń, wykonuję wymagane pomiary, a wyniki dokumentuję w protokole. Klient otrzymuje informację, co jest w porządku, a co wymaga poprawy.",
      ],
      hint:
        "Protokół dokumentuje zakres kontroli i wyniki pomiarów na dzień badania. Nie jest gwarancją, że w przyszłości nie wystąpi żadna awaria. Czas przeglądu podaj po zebraniu danych o obiekcie — bez jednego stałego czasu dla wszystkich.",
    },
    {
      n: 9,
      title: "Cena",
      say: ["Przy takim zakresie koszt wynosi [CENA] zł brutto."],
      cisza: true,
      hint: "Po cenie CISZA. Nie tłumacz od razu. Teraz często pada obiekcja.",
    },
    {
      n: 10,
      title: "Obiekcja po cenie",
      hint: "4U. Uznanie → uściślenie → ustosunkowanie → upewnienie. Dopiero potem termin.",
      say: [
        "Dobrze, że Pan o tym mówi. Niech mi Pan opowie więcej — skąd ta opinia, bo chcę lepiej zrozumieć.",
      ],
    },
    {
      n: 11,
      title: "Następny krok",
      hint:
        "Dzień + przedział, potem dokładna godzina. Nie wpisuj na sztywno godzin spoza kalendarza. Formalności bierzesz Ty.",
      say: [
        "W takim razie proponuję ustalić termin. Działamy?",
        "Wygodniejszy byłby początek tygodnia czy koniec? Przed południem czy po południu?",
      ],
      follow: [
        "Mam czwartek albo piątek. Który dzień będzie lepszy?",
        "Wygodniej przed południem, po południu, czy po 16?",
        "Dobrze, wpisuję uzgodniony dzień i godzinę i dziś wyślę potwierdzenie: adres, godzina, kto przychodzi.",
      ],
    },
  ],
  arguments: [
    {
      id: "bezpieczenstwo",
      label: "Bezpieczeństwo",
      fakt: "To, że wszystko działa, nie znaczy jeszcze, że instalacja jest bezpieczna.",
      edukacja: "Części rzeczy nie widać na co dzień. Wychodzą dopiero przy pomiarach.",
      korzysc: "Po przeglądzie wie Pan, co jest w porządku, a co warto poprawić.",
    },
    {
      id: "dokumentacja",
      label: "Dokumentacja",
      fakt: "Bez protokołu nie ma Pan dokumentu z pomiarów instalacji.",
      edukacja: "To, że prąd działa, nie zastępuje zapisu z przeglądu.",
      korzysc: "Po przeglądzie ma Pan protokół z zakresem i wynikami na dzień badania.",
    },
    {
      id: "problem",
      label: "Problem / wybijanie",
      fakt: "Wyłączenie korków nie mówi, skąd jest problem.",
      edukacja: "Pomiary pomagają ocenić, czy to cała instalacja, zabezpieczenie, czy jeden obwód.",
      korzysc: "Wie Pan, co poprawić — nie zgaduje Pan.",
    },
  ],
  colorArguments: [
    {
      id: "czerwony",
      label: "szybki i konkretny",
      naped: "czas",
      jezyk: "korzyści",
      how: "Krótko i pewnie. Korzyść i cisza. Bez opowiadania.",
      closeLabel: "Korzyść",
      fakt: "Powiem wprost: bez protokołu nie ma Pan dokumentu z pomiarów.",
      edukacja: "Przy zdarzeniu trudniej oprzeć się na samym „działało”.",
      close: "Przyjeżdżam raz, robię pomiary, Pan dostaje protokół i temat jest domknięty.",
      ifNeed: [
        {
          id: "bezpieczenstwo",
          label: "Bezpieczeństwo",
          fakt: "To, że wszystko działa, nie znaczy jeszcze, że instalacja jest bezpieczna.",
          edukacja: "Części rzeczy nie widać na co dzień. Wychodzą dopiero przy pomiarach.",
          close: "Po przeglądzie wie Pan, co jest w porządku, a co warto poprawić.",
        },
        {
          id: "problem",
          label: "Problem",
          fakt: "Wyłączenie korków nie mówi, skąd jest problem.",
          edukacja: "Pomiary pomagają ocenić zakres usterki.",
          close: "Wie Pan, co poprawić — nie zgaduje Pan i nie traci czasu.",
        },
      ],
    },
    {
      id: "żółty",
      label: "energiczny i relacyjny",
      naped: "relacja",
      jezyk: "historia / obraz",
      how: "Ciepło, z energią. Krótka historia z puentą. Bez konfliktu dla konfliktu.",
      closeLabel: "Korzyść",
      fakt: "Wyobraź Pan sobie: coś się dzieje z instalacją, a Pan ma protokół i wie, co sprawdzono.",
      edukacja: "Ludzie odkładają ten temat, a potem stresują się, gdy brakuje papierów.",
      close: "Ma Pan spokój — wie Pan, jak jest na dzień badania, a nie zgaduje.",
      ifNeed: [
        {
          id: "bezpieczenstwo",
          label: "Bezpieczeństwo",
          fakt: "Wyobraź Pan sobie, że wie Pan, które obwody są w porządku — a nie zgaduje Pan.",
          edukacja: "Na co dzień tego nie widać. Wychodzi dopiero przy pomiarach.",
          close: "Ma Pan spokój w głowie: wie Pan, jak jest z instalacją.",
        },
        {
          id: "problem",
          label: "Problem",
          fakt: "Wyobraź Pan sobie: korki znowu wybijają, a Pan nadal nie wie, skąd to idzie.",
          edukacja: "Reset nic nie mówi. Pomiary dają obraz.",
          close: "Ma Pan kierunek naprawy — nie walka z wybijaniem w kółko.",
        },
      ],
    },
    {
      id: "niebieski",
      label: "spokojny i analityczny",
      naped: "informacja",
      jezyk: "fakt / ryzyko",
      how: "Spokojnie, z pauzami. Fakt, potem co to znaczy. Bez pośpiechu.",
      closeLabel: "Ryzyko",
      fakt: "Bez protokołu z przeglądu nie ma dokumentu, że instalacja była sprawdzona pomiarami.",
      edukacja: "Protokół opisuje zakres i wyniki na dzień badania — nie gwarantuje braku awarii w przyszłości.",
      close: "Przegląd daje Panu mierzalny obraz stanu, zamiast domysłów.",
      ifNeed: [
        {
          id: "bezpieczenstwo",
          label: "Bezpieczeństwo",
          fakt: "To, że instalacja działa, nie znaczy, że jest bezpieczna.",
          edukacja: "Bez pomiarów trudniej ocenić, czy ochrona działa jak trzeba.",
          close: "Bez przeglądu zostaje niepewność po Pana stronie.",
        },
        {
          id: "problem",
          label: "Problem",
          fakt: "Sama wymiana korków nie usuwa przyczyny.",
          edukacja: "Bez pomiarów nie wiadomo, czy to instalacja, zabezpieczenie, czy jeden obwód.",
          close: "Bez tego problem często wraca — a przyczyna zostaje.",
        },
      ],
    },
    {
      id: "zielony",
      label: "spokojny, nastawiony na zaufanie",
      naped: "zaufanie",
      jezyk: "prosto i spokojnie",
      how: "Miękko, bez presji. Najpierw zrozumienie, potem konkret i dokument.",
      closeLabel: "Spokój",
      fakt: "To nie tylko Pan temat. Protokół daje spokój też ludziom w domu.",
      edukacja: "Bez przeglądu trudniej pokazać, że instalacja była sprawdzona.",
      close: "Po przeglądzie ma Pan konkret i dokument — i nie zostaje Pan z tym sam.",
      ifNeed: [
        {
          id: "bezpieczenstwo",
          label: "Bezpieczeństwo",
          fakt: "Chodzi też o spokój ludzi w domu, nie tylko o samą instalację.",
          edukacja: "Bez pomiarów zostaje niepewność, czy wszystko jest w porządku.",
          close: "Po przeglądzie wie Pan, jak jest — i nie zostaje Pan z tym sam.",
        },
        {
          id: "problem",
          label: "Problem",
          fakt: "Wybijanie wraca i nikt w domu nie wie, skąd to idzie.",
          edukacja: "Pomiary pomagają znaleźć przyczynę, zamiast zgadywać i resetować.",
          close: "Żeby w domu nie wracało to samo.",
        },
      ],
    },
  ],
  objections: PRZEGLAD_OBJECTIONS,
  objectionRule: PRZEGLAD_OBJECTION_RULE,
  remember: [
    "Dzień dobry i pauza. Potem przedstawienie + formularz FB + 2–3 minuty. Po TAK — temat przeglądu.",
    "Bez słowa „lead” do klienta.",
    "Miękka odmowa = jedno pytanie. Twarda = pożegnanie, zero nacisku.",
    "Pytaj tylko o brakujące dane z karty. Jedno pytanie na raz.",
    "Nie pytaj o symbole układów sieciowych. Uziemienie / odgrom — językiem klienta albo na miejscu.",
    "Parafraza: powtórz potrzebę własnymi słowami — nie placeholdery z CRM.",
    "Protokół = dokument na dzień badania, nie gwarancja braku awarii.",
    "Czas przeglądu: realny przedział po danych o obiekcie — bez jednego stałego czasu dla wszystkich.",
    "Kolor = jak mówić. Odpowiedź klienta = o czym.",
    "Po pytaniu / cenie / obiekcji: CISZA.",
  ],
};

/** Bezpieczna forma do „pan X” (mianownik). Wołacz tylko jeśli zapisany w CRM. */
export function contactFirstName(contact) {
  return String(contact?.name_first || "").trim();
}

export function contactVocative(contact) {
  return String(
    contact?.name_vocative ||
      contact?.nameVocative ||
      contact?.field_value_name_vocative ||
      contact?.vocative ||
      ""
  ).trim();
}

export function fillText(text, vars) {
  let out = String(text || "");
  const nominative = vars.name || "";
  const vocative = String(vars.vocative || "").trim();
  // „Panie [IMIĘ]” wymaga wołacza; bez niego usuwamy konstrukcję (nie „Panie Tomasz”).
  if (vocative) {
    out = out.replace(/\bPanie\s+\[IMIĘ\]/gi, `Panie ${vocative}`);
  } else {
    out = out.replace(/\bPanie\s+\[IMIĘ\][,!]?\s*/gi, "");
  }
  out = out
    .replace(/\[IMIĘ\]/g, nominative)
    .replace(/\[MIEJSCOWOŚĆ\]/g, vars.city)
    .replace(/\[CENA\]/g, vars.price)
    .replace(/\[POWÓD\]/g, "[POWTÓRZ POWÓD WŁASNYMI SŁOWAMI]")
    .replace(/\[POTRZEBA KLIENTA\]/g, "[POWTÓRZ POTRZEBĘ WŁASNYMI SŁOWAMI]")
    .replace(/\[CEL KLIENTA\]/g, "[POWTÓRZ CEL KLIENTA]");
  if (!vocative) {
    out = out
      .replace(/\bPanie\s+[A-Za-zÀ-žąćęłńóśźżĄĆĘŁŃÓŚŹŻ'-]+\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    out = out.replace(/^,\s*/, "").replace(/\s+,/g, ",");
  }
  return out;
}

function fillValue(value, vars) {
  if (typeof value === "string") return fillText(value, vars);
  if (Array.isArray(value)) return value.map((v) => fillValue(v, vars));
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) {
      out[key] = fillValue(value[key], vars);
    }
    return out;
  }
  return value;
}

function applyScopeCollect(sheet, vars) {
  const steps = (sheet.steps || []).map((step) => {
    if (!step.scopeCollect) return step;
    const rest = step.scopeRest || [];
    const cityLine = vars.cityKnown
      ? `Widzę, że obiekt jest w ${vars.city} — zgadza się?`
      : "Z jakiego miasta Pan jest?";
    return {
      ...step,
      say: [cityLine, ...rest],
    };
  });
  return { ...sheet, steps };
}

export function fillPrzegladSheet(sheet, contact) {
  const vocative = contactVocative(contact);
  const first = contactFirstName(contact);
  // [IMIĘ] zawsze mianownik (np. „to pan Tomasz”). Wołacz tylko w „Panie …”.
  const name = first || "Tomasz";
  const cityRaw = String(contact?.field_value_18 || contact?.city || "").trim();
  const cityKnown = cityRaw !== "";
  const city = cityKnown ? cityRaw : "[MIEJSCOWOŚĆ]";
  const priceRaw = String(
    contact?.priceForElectricalInspection || contact?.field_value_345 || ""
  ).trim();
  const price = priceRaw.replace(/\s*zł.*$/i, "").trim() || "[CENA]";
  const vars = { name, vocative, city, cityKnown, price };
  const filled = fillValue(sheet, vars);
  return applyScopeCollect(filled, vars);
}

export function fillSampleCallPrzegladPierwszyKontakt(contact) {
  return fillPrzegladSheet(SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT, contact);
}

/** Helper testów / audytu: tekst ściągi nie powinien zawierać tych fraz. */
export const PIERWSZY_KONTAKT_FORBIDDEN = [
  "kontakt z leada",
  "z leada",
  "W pięciu sekundach nie wytłumaczę",
  "gdyby Pan ten czas miał, nie zadzwoniłbym",
  "TN-C",
  "TN-S",
  "90 minut",
  "Panie Tomasz",
  "[POTRZEBA KLIENTA]",
  "[CEL KLIENTA]",
  "klaun",
  "romantyk",
  "wojownik",
];
