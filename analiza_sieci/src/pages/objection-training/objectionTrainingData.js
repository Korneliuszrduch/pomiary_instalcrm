/** Dane treningu obiekcji — 7 scenariuszy + pełne rozmowy / gatekeeper. */

export const TRAINING_PERSONAS = [
  { id: "wlasciciel_firmy", label: "Właściciel firmy" },
  { id: "zarzadca", label: "Zarządca / wspólnota" },
  { id: "osoba_prywatna", label: "Osoba prywatna" },
];

export const TRAINING_DIFFICULTIES = [
  { id: "easy", label: "Łatwy" },
  { id: "medium", label: "Średni" },
  { id: "hard", label: "Trudny" },
];

export const TRAINING_MAX_TURNS = 20;

export const TRAINING_EXERCISE_TYPES = [
  { id: "objection_only", label: "Sama obiekcja" },
  { id: "full_call", label: "Pełna rozmowa" },
  { id: "gatekeeper", label: "Gatekeeper" },
];

export const PHASE_LABELS = {
  opening: "Otwarcie",
  development: "Rozwinięcie",
  administration: "Administracja",
};

export const STEP_LABELS = {
  greeting_and_introduction: "Powitanie",
  contact_source: "Źródło kontaktu",
  time_contract: "Kontrakt czasu",
  explicit_call_purpose: "Cel rozmowy",
  needs_analysis: "Analiza potrzeb",
  benefit_presentation: "Korzyści",
  summary_and_decision: "Decyzja",
  schedule_and_details: "Termin i szczegóły",
  personal_thanks: "Podziękowanie",
};

export const CALL_GOAL_LABELS = {
  objection_only_training: "Trening obiekcji",
  book_meeting_or_visit: "Umówienie wizyty",
  follow_up: "Follow-up po ofercie",
  gatekeeper: "Przejście przez gatekeepera",
  direct_sale: "Sprzedaż bezpośrednia",
  prospecting_decision_maker: "Dotarcie do decydenta",
  relationship_or_customer_care: "Opieka klienta",
};

export const TRAINING_OBJECTION_IDS = [
  "za-drogo",
  "mamy-elektryka",
  "nie-potrzebuje",
  "musze-sie-zastanowic",
  "prosze-wyslac-oferte",
  "nie-mam-czasu",
  "konfrontacja",
];

const SCENARIO_BASE = {
  hiddenReasons: [],
  discoveryQuestions: [],
  safeArguments: [],
  acceptanceChecks: [],
  closingQuestions: [],
  forbiddenClaims: [],
  maxTurns: TRAINING_MAX_TURNS,
};

export const TRAINING_OBJECTIONS = [
  {
    id: "za-drogo",
    title: "Za drogo",
    kind: "key",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "To dla mnie za duża kwota na samo sprawdzenie. Liczyłem na coś bliżej czterystu.",
    ],
    hiddenReasons: [
      "Boję się zapłacić za dokument bez realnych pomiarów.",
      "Porównałem z inną ofertą i nie wiem, za co jest różnica.",
    ],
    discoveryQuestions: [
      "Z czego dokładnie wynika ta obawa?",
      "Z czym Pan porównuje tę kwotę?",
    ],
    safeArguments: [
      "Jeden element: pomiary i protokół, nie sama liczba na ofercie.",
      "Pozwoli to porównać zakres, nie zgadywać, czy tańsza oferta to ta sama usługa.",
    ],
    acceptanceChecks: [
      "Czy choć w części udało mi się odpowiedzieć na to, co Pan podnosił?",
    ],
    closingQuestions: [
      "Który termin jest bliższy — początek czy druga połowa tygodnia?",
    ],
    forbiddenClaims: [
      "najbardziej atrakcyjna oferta",
      "pdf z kanapy",
      "tańsza firma nie robi pomiarów",
    ],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "mamy-elektryka",
    title: "Mam swojego elektryka",
    kind: "key",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "Mamy swojego elektryka. On u nas wszystko ogarnia, jemu ufam.",
    ],
    hiddenReasons: [
      "Nie chcę psuć relacji z kimś, kto przyjeżdża jak coś padnie.",
      "Boję się płacić dwóm firmom za to samo.",
    ],
    discoveryQuestions: [
      "Jak to u Was działa na co dzień?",
      "Czy po ostatnim sprawdzeniu został protokół?",
    ],
    safeArguments: [
      "Nie zmieniam elektryka. Jedna mała rzecz: pomiary i niezależny dokument.",
      "To nie dwie firmy na stałe — jedno sprawdzenie, żeby wiedzieć, co jest na instalacji.",
    ],
    acceptanceChecks: [
      "Czy choć w części to ma sens jako uzupełnienie, nie zamiana?",
    ],
    closingQuestions: [
      "Początek czy druga połowa tygodnia — tylko sprawdzenie, nie zmiana elektryka?",
    ],
    forbiddenClaims: [],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "nie-potrzebuje",
    title: "Nie potrzebuję, bo wszystko działa",
    kind: "key",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "Nie potrzebuję. Światło się pali, mieszkam tu od lat i wszystko działa.",
    ],
    hiddenReasons: [
      "Nie widziałem nigdy konkretnego wyniku pomiarów, tylko że „działa”.",
      "Boję się, że po przeglądzie usłyszę listę drogich poprawek.",
    ],
    discoveryQuestions: [
      "Kiedy ostatnio były faktyczne pomiary, nie samo użytkowanie?",
      "Co Pan rozumie przez to, że wszystko działa?",
    ],
    safeArguments: [
      "Części rzeczy nie widać przy zwykłym użytkowaniu.",
      "Protokół to informacja, nie obowiązek od razu wszystko poprawiać.",
    ],
    acceptanceChecks: [
      "Czy choć w części widzi Pan sens sprawdzenia, zanim coś się wydarzy?",
    ],
    closingQuestions: [
      "Gdyby wynik był OK — woli Pan to na papierze, czy dalej zgadywać?",
    ],
    forbiddenClaims: [
      "ubezpieczyciel odmówi",
      "gwarantuję brak awarii",
    ],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "musze-sie-zastanowic",
    title: "Muszę się zastanowić",
    kind: "key",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "Muszę to przemyśleć. Nie teraz, dam sobie czas.",
    ],
    hiddenReasons: [
      "Nie jestem pewien, czy w ogóle chcę ten przegląd, czy tylko odkładam decyzję.",
      "Brakuje mi jednej informacji, ale nie nazwałem jej wprost.",
    ],
    discoveryQuestions: [
      "To odłożenie na ten miesiąc, czy na przegląd w ogóle?",
      "Czego konkretnie Pan jeszcze potrzebuje, żeby zdecydować?",
    ],
    safeArguments: [
      "Nad czym konkretnie: cena, zakres, czy w ogóle potrzebny?",
      "Jeśli to nie jest dobra propozycja, wolę wiedzieć teraz.",
      "Wstępny termin można przesunąć, gdyby coś się zmieniło.",
    ],
    acceptanceChecks: [
      "Czy temat w ogóle żyje, czy zamykamy go na teraz?",
    ],
    closingQuestions: [
      "Wstępny termin — początek czy druga połowa tygodnia? Jak się zmieni, przełożymy.",
    ],
    forbiddenClaims: [],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "prosze-wyslac-oferte",
    title: "Proszę wysłać ofertę",
    kind: "closing",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "Proszę to wysłać na maila. Sam przeczytam i dam znać.",
    ],
    hiddenReasons: [
      "Chcę zejść z telefonu bez decyzji.",
      "Nie wiem, czy w mailu ma być cena, zakres czy terminy.",
    ],
    discoveryQuestions: [
      "Żebym wiedział, co ma być w mailu — zakres, cena czy terminy?",
      "Oddzwonić jutro przed południem czy po południu?",
    ],
    safeArguments: [
      "Wyślę. Żeby nie zostawić tematu w powietrzu, umówmy oddzwonienie.",
      "Jeśli po przeczytaniu cena będzie OK, ustalamy termin przy oddzwonieniu.",
    ],
    acceptanceChecks: [
      "Czyli jeżeli treść maila będzie jasna — wracamy do terminu?",
    ],
    closingQuestions: [
      "Oddzwonić jutro przed południem czy po południu?",
    ],
    forbiddenClaims: [],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "nie-mam-czasu",
    title: "Nie mam teraz czasu",
    kind: "opening",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "Nie mam teraz czasu. Jadę, jestem w robocie. Oddzwońcie później.",
    ],
    hiddenReasons: [
      "Chcę zejść z telefonu, niekoniecznie odrzucam temat.",
      "Nie wiem jeszcze, o co chodzi, więc bronię czasu.",
    ],
    discoveryQuestions: [
      "Kiedy mogę oddzwonić — jutro przed południem czy po południu?",
    ],
    safeArguments: [
      "Nie zawracałbym głowy, gdyby to nie było warte dwóch, trzech minut.",
      "Nie pełna prezentacja na otwarciu — najpierw kontrakt na chwilę albo callback.",
    ],
    acceptanceChecks: [
      "Zostajemy przy telefonie te dwie minuty, czy umawiamy oddzwonienie?",
    ],
    closingQuestions: [
      "Dzisiaj po południu czy jutro przed południem?",
    ],
    forbiddenClaims: [],
    maxTurns: TRAINING_MAX_TURNS,
  },
  {
    id: "konfrontacja",
    title: "Klient walczy / podnosi głos",
    kind: "key",
    mode: "objection_only",
    callGoal: "objection_only_training",
    contactContext: "warm_b2c_inbound_form",
    openingLines: [
      "To jest ściema. Każdy tak mówi. Nie daję się nabrać!",
    ],
    hiddenReasons: [
      "Chcę sprawdzić, czy dasz się wciągnąć w walkę o rację.",
      "Boję się, że mnie ograsz i wyjdę z poczuciem przegranej.",
    ],
    discoveryQuestions: [
      "Co mógłbym u siebie zmienić, żebyśmy mogli pogadać na temat?",
      "Skąd to — chcę zrozumieć, nie wygrać.",
    ],
    safeArguments: [
      "Jedyna odpowiedź na krzyk to cisza, potem: czekam, aż będziemy mogli normalnie porozmawiać.",
      "Zatrzymajmy się. Być może to moja wina. Wracamy do sensu rozmowy, nie do ego.",
    ],
    acceptanceChecks: [
      "Czy możemy wrócić do tematu, bez walki o to, kto ma rację?",
    ],
    closingQuestions: [
      "Gdyby praca wyglądała inaczej — czy w ogóle chcielibyśmy ten przegląd? Początek czy koniec tygodnia?",
    ],
    forbiddenClaims: [],
    maxTurns: TRAINING_MAX_TURNS,
  },
];

export const TRAINING_FULL_CALL_SCENARIOS = [
  {
    ...SCENARIO_BASE,
    id: "przeglad-pierwszy-kontakt-facebook",
    title: "Przegląd — pierwszy kontakt (Facebook)",
    kind: "opening",
    mode: "full_call",
    callGoal: "book_meeting_or_visit",
    contactContext: "warm_b2c_inbound_form",
    sellerStarts: true,
    openingLines: [
      "Korneliusz Rduch z tej strony. Wypełnił Pan formularz pod naszą reklamą na Facebooku. Dzwonię w konkretnym temacie — czy znaleźlibyśmy teraz dla siebie 2–3 minuty na rozmowę?",
    ],
    discoveryQuestions: [
      "Co skłoniło Pana do pozostawienia kontaktu?",
      "Kiedy ostatnio były faktyczne pomiary instalacji?",
    ],
    safeArguments: [
      "Protokół to informacja, nie obowiązek od razu wszystko poprawiać.",
    ],
    acceptanceChecks: [
      "Czy choć w części udało mi się odpowiedzieć na to, co Pan podnosił?",
    ],
    closingQuestions: [
      "Który termin jest bliższy — początek czy druga połowa tygodnia?",
    ],
    helpHints: {
      opening: "Cel: zgoda na 2–3 min, potem powód kontaktu. Nie wykładaj zakresu przed TAK na czas.",
      development: "Pytania otwarte: obecna sytuacja → przeszłe doświadczenia → oczekiwany rezultat.",
      administration: "Konkretny następny krok: termin wizyty albo follow-up z datą.",
    },
  },
  {
    ...SCENARIO_BASE,
    id: "przeglad-drugi-telefon-po-ofercie",
    title: "Przegląd — drugi telefon po ofercie",
    kind: "opening",
    mode: "full_call",
    callGoal: "follow_up",
    contactContext: "follow_up_after_offer",
    sellerStarts: true,
    openingLines: [
      "Korneliusz Rduch z tej strony. Rozmawialiśmy o przeglądzie instalacji i wysłałem ofertę. Dzwonię w konkretnym temacie — czy znajdziemy teraz 2–3 minuty?",
    ],
    discoveryQuestions: [
      "Jak ostatecznie został u Pana ten temat: przegląd został wykonany czy nadal jest otwarty?",
      "Co przede wszystkim zatrzymało decyzję: zakres, koszt, termin czy coś innego?",
    ],
    safeArguments: [
      "Wracam do przesłanej oferty — chcę zrozumieć, co jeszcze wymaga wyjaśnienia.",
    ],
    acceptanceChecks: [
      "Czy to wyjaśnia kwestię, która zatrzymała decyzję?",
    ],
    closingQuestions: [
      "Ustalmy konkretny termin albo oddzwonienie — początek czy koniec tygodnia?",
    ],
    helpHints: {
      opening: "Przypomnij kontekst i ofertę, potem kontrakt 2–3 min. Nie czytaj maila na głos.",
      development: "Dowiedz się, co zatrzymało decyzję — nie broń od razu całej oferty.",
      administration: "Decyzja albo konkretny follow-up z datą.",
    },
  },
  {
    ...SCENARIO_BASE,
    id: "przeglad-gatekeeper-duza-firma",
    title: "Przegląd — gatekeeper (duża firma)",
    kind: "opening",
    mode: "gatekeeper",
    callGoal: "gatekeeper",
    contactContext: "gatekeeper",
    sellerStarts: true,
    openingLines: [
      "Dzień dobry, Korneliusz Rduch. Dzwonię w temacie przeglądu instalacji elektrycznej. To pan Tomaszu?",
    ],
    discoveryQuestions: [
      "Kto u Państwa odpowiada za instalację / przeglądy?",
      "Na jaki adres mailowy mogę to skierować, żeby dotarło do właściwej osoby?",
    ],
    safeArguments: [
      "Chodzi o możliwość okresowego przeglądu — pomiary i protokół, nie pełna oferta na recepcji.",
    ],
    acceptanceChecks: [],
    closingQuestions: [
      "Kiedy decydent ma dwie minuty — przed południem czy po południu?",
    ],
    helpHints: {
      opening: "Konkret od razu. Nie proś o połączenie bez tematu.",
      development: "Pytanie o informację, nie błaganie. Sojusznik, nie wróg.",
      administration: "Połączenie, kontakt albo konkretny callback — nie „zostawię numer”.",
    },
  },
  {
    ...SCENARIO_BASE,
    id: "przeglad-gatekeeper-mikrofirma",
    title: "Przegląd — gatekeeper (mikrofirma)",
    kind: "opening",
    mode: "gatekeeper",
    callGoal: "gatekeeper",
    contactContext: "gatekeeper",
    sellerStarts: true,
    openingLines: [
      "Dzień dobry, Korneliusz Rduch. Dzwonię w temacie okresowego przeglądu instalacji. Czy mogę prosić o osobę odpowiedzialną za obiekt?",
    ],
    discoveryQuestions: [
      "Kto u Państwa decyduje o takich tematach?",
      "Czy właściciel bywa przy telefonie rano czy po południu?",
    ],
    safeArguments: [
      "Krótko: pomiary i protokół z przeglądu — chcę trafić do właściwej osoby.",
    ],
    acceptanceChecks: [],
    closingQuestions: [
      "Oddzwonić początek tygodnia czy koniec tygodnia?",
    ],
    helpHints: {
      opening: "W mikrofirmie często bliska osoba — szanuj czas, bądź konkretny.",
      development: "Dopytaj o procedurę, nie wykładaj oferty.",
      administration: "Kontakt do decydenta albo umówione oddzwonienie.",
    },
  },
  {
    ...SCENARIO_BASE,
    id: "pelna-rozmowa-przeglad",
    title: "Pełna rozmowa — przegląd instalacji",
    kind: "opening",
    mode: "full_call",
    callGoal: "book_meeting_or_visit",
    contactContext: "warm_b2c_inbound_form",
    sellerStarts: true,
    openingLines: [
      "Korneliusz Rduch z tej strony. Wypełnił Pan formularz pod naszą reklamą na Facebooku. Dzwonię w konkretnym temacie — czy znaleźlibyśmy teraz dla siebie 2–3 minuty na rozmowę?",
    ],
    discoveryQuestions: [
      "Co skłoniło Pana do pozostawienia kontaktu?",
      "Co Pan rozumie przez to, że wszystko działa?",
      "Jaki rezultat byłby dla Pana najważniejszy po przeglądzie?",
    ],
    safeArguments: [
      "Jeden element na raz — powiązany z potrzebą klienta, nie katalog usług.",
    ],
    acceptanceChecks: [
      "Czy choć w części udało mi się odpowiedzieć na to, co Pan podnosił?",
    ],
    closingQuestions: [
      "Który termin jest bliższy — początek czy druga połowa tygodnia?",
    ],
    helpHints: {
      opening: "Pełna ścieżka 9 kroków: otwarcie → potrzeby → korzyści → decyzja → termin.",
      development: "Obecna sytuacja, przeszłość, przyszłość — parafraza po każdym bloku.",
      administration: "Konkretny termin, zakres, potwierdzenie następnego kroku.",
    },
  },
];

/** Tryb „Ja jestem klientem”: bez scenariusza — obiekcję rzuca użytkownik. */
export const OPEN_CLIENT_OBJECTION_ID = "dowolna";

export const OPEN_CLIENT_OBJECTION = {
  id: OPEN_CLIENT_OBJECTION_ID,
  title: "Dowolna obiekcja",
  kind: "key",
  mode: "objection_only",
  callGoal: "objection_only_training",
  contactContext: "warm_b2c_inbound_form",
  openingLines: [],
  hiddenReasons: [],
  discoveryQuestions: [],
  safeArguments: [],
  acceptanceChecks: [],
  closingQuestions: [],
  forbiddenClaims: [],
  maxTurns: TRAINING_MAX_TURNS,
};

const ALL_SCENARIOS = [...TRAINING_OBJECTIONS, ...TRAINING_FULL_CALL_SCENARIOS];

const CALL_GOAL_PROFILES = {
  book_meeting_or_visit: {
    requiredSteps: [
      "greeting_and_introduction",
      "contact_source",
      "time_contract",
      "explicit_call_purpose",
      "needs_analysis",
      "summary_and_decision",
      "schedule_and_details",
      "personal_thanks",
    ],
    optionalSteps: ["benefit_presentation"],
  },
  follow_up: {
    requiredSteps: [
      "greeting_and_introduction",
      "contact_source",
      "time_contract",
      "explicit_call_purpose",
      "summary_and_decision",
      "personal_thanks",
    ],
    optionalSteps: ["needs_analysis", "benefit_presentation", "schedule_and_details"],
  },
  gatekeeper: {
    requiredSteps: [
      "greeting_and_introduction",
      "explicit_call_purpose",
      "summary_and_decision",
      "personal_thanks",
    ],
    optionalSteps: ["schedule_and_details"],
  },
  objection_only_training: {
    requiredSteps: ["summary_and_decision"],
    optionalSteps: ["needs_analysis", "benefit_presentation", "schedule_and_details", "personal_thanks"],
  },
};

export function getScenarioMeta(id) {
  const def = ALL_SCENARIOS.find((item) => item.id === id);
  if (!def) {
    return {
      id,
      callGoal: "objection_only_training",
      contactContext: "warm_b2c_inbound_form",
      mode: "objection_only",
      requiredSteps: CALL_GOAL_PROFILES.objection_only_training.requiredSteps,
      optionalSteps: CALL_GOAL_PROFILES.objection_only_training.optionalSteps,
    };
  }
  const profile = CALL_GOAL_PROFILES[def.callGoal] || CALL_GOAL_PROFILES.objection_only_training;
  return {
    id: def.id,
    title: def.title,
    callGoal: def.callGoal || "objection_only_training",
    contactContext: def.contactContext || "warm_b2c_inbound_form",
    mode: def.mode || "objection_only",
    kind: def.kind,
    sellerStarts: !!def.sellerStarts,
    requiredSteps: profile.requiredSteps,
    optionalSteps: profile.optionalSteps,
  };
}

export function getScenariosForExerciseType(exerciseMode) {
  if (exerciseMode === "full_call") {
    return TRAINING_FULL_CALL_SCENARIOS.filter((s) => s.mode === "full_call");
  }
  if (exerciseMode === "gatekeeper") {
    return TRAINING_FULL_CALL_SCENARIOS.filter((s) => s.mode === "gatekeeper");
  }
  return TRAINING_OBJECTIONS;
}

export function getTrainingObjection(id) {
  if (id === OPEN_CLIENT_OBJECTION_ID) {
    return OPEN_CLIENT_OBJECTION;
  }
  return ALL_SCENARIOS.find((item) => item.id === id) || null;
}

export const CONVERSATION_STATES = [
  "opening",
  "discovery",
  "objection",
  "real_reason",
  "answering",
  "perspective",
  "arguments",
  "acceptance",
  "acceptance_check",
  "closing",
  "follow_up",
  "won",
  "lost",
];

export const TERMINAL_STATES = ["won", "lost"];
