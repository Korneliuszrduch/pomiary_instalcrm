import { fillPrzegladSheet, COLOR_SPEAK_RULE } from "./przegladPierwszyKontaktData.js";
import { PRZEGLAD_OBJECTIONS, PRZEGLAD_OBJECTION_RULE } from "./przegladObiekcjeData.js";

/**
 * Źródło prawdy UI: 2. Drugi telefon — po ofercie, nie zdecydował.
 * Używane przez PrzegladDrugiTelefonSheet.
 */

export const SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON = {
  goal:
    "Cel: przypomnieć kontakt i ofertę → 2–3 min → co z tematem → co zatrzymało decyzję → odpowiedź na przyczynę → termin lub konkretny follow-up. Bez ankiety od zera.",
  flow:
    "Dzień dobry i pauza → przedstawienie → przypomnienie oferty → kontrakt 2–3 min → co z tematem → co zatrzymało → tylko brakujące dane → parafraza → jeden argument → następny krok",
  note:
    "Był mail i wyjaśnienie. Nie discovery od zera. Nie czytaj oferty na głos. Znajdź, co zatrzymało decyzję.",
  colorRule: COLOR_SPEAK_RULE,
  steps: [
    {
      n: 1,
      title: "Otwarcie — pauza i kontrakt",
      hint: "Najpierw dzień dobry i pauza. Potem przypomnienie + 2–3 minuty. Nie tłumacz znowu całego maila.",
      say: ["Dzień dobry."],
      cisza: true,
      ciszaLabel: "CISZA — czekaj na odpowiedź",
      forks: [
        {
          when: "Dzień dobry / słucham",
          say:
            "Korneliusz Rduch z tej strony. Rozmawialiśmy o przeglądzie instalacji w [MIEJSCOWOŚĆ] i wysłałem ofertę. Dzwonię w konkretnym temacie — czy znajdziemy teraz 2–3 minuty?",
        },
        {
          when: "O co chodzi?",
          say:
            "Wracam do przesłanej oferty dotyczącej przeglądu. Czy znajdziemy teraz 2–3 minuty, żeby omówić Pana decyzję i ewentualne pytania?",
          dontSay: "W pięciu sekundach nie odtworzę całego maila.",
        },
        {
          when: "Nie mam czasu / zły moment",
          say:
            "Rozumiem. Potrzebuję około 2–3 minut. Jeżeli teraz to zły moment, ustalmy konkretnie, kiedy mogę oddzwonić. Wygodniej dzisiaj po 16 czy jutro przed południem?",
          dontSay: "Gdyby Pan ten czas miał, nie zadzwoniłbym.",
        },
        {
          when: "Miękka odmowa",
          say:
            "Rozumiem. Czy temat przeglądu jest już załatwiony, czy po prostu odłożył Pan decyzję?",
        },
        {
          when: "Twarda odmowa (proszę nie dzwonić / kończymy)",
          say: "Rozumiem. Dziękuję za informację. Życzę dobrego dnia.",
          dontSay: "Obiecaliśmy sobie chwilę.",
        },
      ],
      after: "→ TAK. Potem: co się stało z tematem — nie oferta od nowa.",
    },
    {
      n: 2,
      title: "Co się stało z tematem",
      say: [
        "Dziękuję. Jak ostatecznie został u Pana ten temat: przegląd został wykonany czy nadal jest otwarty?",
      ],
      cisza: true,
      forks: [
        {
          when: "Wykonany / inny elektryk",
          say: "Rozumiem. W takim razie temat jest załatwiony. Dziękuję za informację.",
        },
        {
          when: "Otwarty / nic z tym nie zrobiłem",
          say: "Rozumiem. To dopytam tylko o jedną rzecz.",
        },
      ],
    },
    {
      n: 3,
      title: "Co zatrzymało decyzję",
      hint: "To jest sedno 2. telefonu. Nie broń od razu oferty.",
      say: [
        "Co przede wszystkim zatrzymało decyzję: zakres, koszt, termin czy coś innego?",
      ],
      cisza: true,
      ifShort: "Czy mógłby Pan powiedzieć coś więcej?",
      motives: [
        "cena",
        "brak czasu",
        "muszę pomyśleć",
        "porównuję oferty",
        "nic się nie dzieje",
        "rodzina / współdecyzja",
        "protokół / ubezpieczenie",
        "zakup / sprzedaż domu",
      ],
    },
    {
      n: 4,
      title: "Max 1–2 pytania (opcjonalnie)",
      hint: "Nie zadawaj wszystkich. Tylko jeśli potrzeba jest niejasna.",
      optionalSay: true,
      say: [
        "Co wtedy było głównym powodem zainteresowania przeglądem?",
        "Czy od tamtej rozmowy coś się zmieniło — w instalacji albo w decyzji?",
      ],
    },
    {
      n: 5,
      title: "Tylko brakujące informacje",
      hint:
        "Najpierw sprawdź kartę oraz wcześniejszą ofertę. Dopytaj tylko o informację, której brakuje albo która mogła się zmienić. Nie odtwarzaj pełnej listy miasto → budynek → metry → PV → uziemienie.",
      scopeCollect: true,
      scopeRest: [
        "Czy coś zmieniło się w obiekcie od oferty — powierzchnia, kondygnacje, fotowoltaika, magazyn?",
        "Czy przy budynku jest uziemienie albo odgromowa? Jeśli Pan nie wie, sprawdzę na miejscu.",
      ],
      internalNote:
        "Układ sieciowy zweryfikuję na miejscu lub z dokumentacji. Nie pytaj klienta o symbole układów sieciowych.",
      cisza: true,
      after: "Nie pytaj o dane niezwiązane z powodem niezdecydowania.",
    },
    {
      n: 6,
      title: "Parafraza",
      hint: "Powtórz własnymi słowami to, co zatrzymało — nie placeholdery z CRM.",
      say: [
        "Powtórz własnymi słowami:",
        "„Czyli jeżeli dobrze Pana rozumiem, zależy Panu na [POWTÓRZ POTRZEBĘ WŁASNYMI SŁOWAMI], a zatrzymało [POWTÓRZ POWÓD WŁASNYMI SŁOWAMI]. Dobrze rozumiem?”",
      ],
      after: "→ TAK. Dopiero teraz jeden argument. Nie cały mail.",
    },
    {
      n: 7,
      title: "Jeden argument (język koloru)",
      hint: "Treść z tego, co zatrzymało. Kolor = jak mówić.",
      showArguments: true,
      showColorArguments: true,
      cisza: true,
      ciszaLabel: "CISZA — nie dodawaj kolejnych argumentów",
    },
    {
      n: 8,
      title: "Usługa / oferta",
      say: [
        "Oferta jest w mailu: przegląd pomiarowy, protokół i informacja, co jest w porządku, a co wymaga poprawy.",
      ],
      hint:
        "Nie recytuj zakresu jeszcze raz. Protokół = dokument na dzień badania, nie gwarancja braku awarii. Czas wizyty — realny przedział dla obiektu, bez jednego stałego czasu dla wszystkich.",
    },
    {
      n: 9,
      title: "Cena",
      say: ["W ofercie zostaje [CENA] zł brutto."],
      cisza: true,
      hint: "Po cenie CISZA. Nie tłumacz. Teraz obiekcja.",
    },
    {
      n: 10,
      title: "Obiekcja",
      hint: "4U → upewnienie → dopiero termin.",
      say: [
        "Dobrze, że Pan o tym mówi. Niech mi Pan opowie więcej — skąd ta opinia, bo chcę lepiej zrozumieć.",
      ],
    },
    {
      n: 11,
      title: "Następny krok",
      hint: "Skoro temat żyje — ustalamy dzień. Przedziały, potem godzina. Formalności bierzesz Ty.",
      say: [
        "Skoro temat nadal jest aktualny — proponuję ustalić termin. Działamy?",
        "Wygodniejszy początek tygodnia czy koniec? Przed południem czy po południu?",
      ],
      follow: [
        "Mam czwartek albo piątek. Który dzień będzie lepszy?",
        "Wygodniej przed południem, po południu, czy po 16?",
        "Dobrze, wpisuję uzgodniony termin i dziś wyślę potwierdzenie.",
      ],
    },
  ],
  arguments: [
    {
      id: "odkladanie",
      label: "Odkłada / pomyśli",
      fakt: "Ofertę Pan już ma. Czekanie samo z siebie nic nie zmienia w instalacji.",
      edukacja: "Dopóki nie ma terminu, temat wraca — przy sprzedaży domu, ubezpieczeniu albo gdy coś się wydarzy.",
      korzysc: "Ustalimy dzień i zamykamy to, co Pan już ma w mailu.",
    },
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
      fakt: "Bez protokołu nie ma Pan dokumentu z pomiarów.",
      edukacja: "To, że prąd działa, nie zastępuje zapisu z przeglądu.",
      korzysc: "Po przeglądzie ma Pan protokół z wynikami na dzień badania.",
    },
    {
      id: "problem",
      label: "Problem / wybijanie",
      fakt: "Wyłączenie korków nie mówi, skąd jest problem.",
      edukacja: "Pomiary pomagają ocenić zakres.",
      korzysc: "Wie Pan, co poprawić — nie zgaduje Pan.",
    },
  ],
  colorArguments: [
    {
      id: "czerwony",
      label: "szybki i konkretny",
      naped: "czas",
      jezyk: "korzyści",
      how: "Krótko i pewnie. Korzyść i cisza. Nie czytaj maila.",
      defaultNeedId: "odkladanie",
      defaultNeedLabel: "Odkłada",
      closeLabel: "Korzyść",
      fakt: "Powiem wprost: ofertę Pan już ma. Czekanie nic nie zmienia w instalacji.",
      edukacja: "Dopóki nie ma terminu, temat wisi i wraca przy następnym telefonie.",
      close: "Ustalimy dzień — przychodzę, mierzę, Pan dostaje protokół.",
      ifNeed: [
        {
          id: "cena",
          label: "Cena",
          fakt: "Cenę Pan już zna z oferty.",
          edukacja: "Porównujmy zakres: pomiary i protokół, nie samą liczbę.",
          close: "Jeśli zakres jest jasny — domykamy termin.",
        },
      ],
    },
    {
      id: "żółty",
      label: "energiczny i relacyjny",
      naped: "relacja",
      jezyk: "historia / obraz",
      how: "Ciepło, krótko. Bez recytowania maila.",
      defaultNeedId: "odkladanie",
      defaultNeedLabel: "Odkłada",
      closeLabel: "Korzyść",
      fakt: "Oferta leży, a temat wraca przy każdej rozmowie.",
      edukacja: "Ludzie odkładają, a potem stresują się brakiem papierów.",
      close: "Ustalimy dzień i ma Pan to z głowy.",
      ifNeed: [],
    },
    {
      id: "niebieski",
      label: "spokojny i analityczny",
      naped: "informacja",
      jezyk: "fakt",
      how: "Spokojnie, z pauzami. Fakt, potem wniosek.",
      defaultNeedId: "odkladanie",
      defaultNeedLabel: "Odkłada",
      closeLabel: "Ryzyko",
      fakt: "Oferta jest. Brak terminu = brak dokumentu z pomiarów.",
      edukacja: "Protokół opisuje wyniki na dzień badania — nie gwarantuje przyszłości.",
      close: "Ustalenie dnia zamyka otwartą decyzję.",
      ifNeed: [],
    },
    {
      id: "zielony",
      label: "spokojny, nastawiony na zaufanie",
      naped: "zaufanie",
      jezyk: "prosto",
      how: "Miękko, bez presji.",
      defaultNeedId: "odkladanie",
      defaultNeedLabel: "Odkłada",
      closeLabel: "Spokój",
      fakt: "Temat został otwarty — Pan już ma ofertę.",
      edukacja: "Bez terminu zostaje niepewność w domu.",
      close: "Ustalimy spokojny dzień i domkniemy to razem.",
      ifNeed: [],
    },
  ],
  objections: PRZEGLAD_OBJECTIONS,
  objectionRule: PRZEGLAD_OBJECTION_RULE,
  remember: [
    "Najpierw dzień dobry, pauza, potem oferta + 2–3 minuty.",
    "Sedno: co zatrzymało decyzję — nie ankieta od zera.",
    "Dopytaj tylko brakujące lub zmienione dane z karty / oferty.",
    "Bez pytań o symbole układów sieciowych. Bez jednego stałego czasu przeglądu. Bez „lead”.",
    "Miękka odmowa = jedno pytanie. Twarda = pożegnanie.",
    "Kolor = jak mówić. Odpowiedź klienta = o czym.",
    "Po cenie: CISZA. Potem 4U → następny krok.",
  ],
};

export function fillSampleCallPrzegladDrugiTelefon(contact) {
  return fillPrzegladSheet(SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON, contact);
}

export const DRUGI_TELEFON_FORBIDDEN = [
  "kontakt z leada",
  "TN-C",
  "TN-S",
  "90 minut",
  "OBOWIĄZKOWE — zawsze pytaj po kolei o wszystko",
  "Panie Tomasz",
  "[POTRZEBA KLIENTA]",
  "[CEL KLIENTA]",
];
