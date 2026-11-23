/**
 * Obiekcje / tarcze gatekeepera — lekcja 3.
 * Źródło prawdy dla karty leada (GatekeeperObiekcjeSheet) przy sekcji sekretariat.
 */

export const GATEKEEPER_OBJECTION_RULE =
  "Na sekretariacie to tarcza, nie kluczowa obiekcja. Konkret na „w jakiej sprawie”, sojusznik, pytanie o informację — nie pełna oferta. " +
  "Cel: połączenie z decydentem albo konkretny follow-up. Nie „zostawię numer”. " +
  "Kolor = jak mówić. Odpowiedź = o czym.";

export const GATEKEEPER_OBJECTIONS = [
  {
    id: "w-jakiej-sprawie",
    title: "W jakiej sprawie?",
    hears: "„W jakiej sprawie Pan dzwoni?” / „Nie łączę bez tematu.”",
    wrong: "Chciałbym porozmawiać z prezesem. / Mam ciekawą ofertę. / Przepraszam, że przeszkadzam. / Nie dzwonię z ofertą.",
    flip: "W JAKIEJ SPRAWIE → konkret (pomiary i protokół) + nazwisko; nie wykład",
    turns: [
      { who: "ty", text: "Chodzi o możliwość wykonania okresowego przeglądu instalacji elektrycznej — to pan [IMIĘ], prawda?" },
      { who: "sekretariat", text: "„A konkretnie o co chodzi?”" },
      { who: "ty", text: "Chodzi konkretnie o pomiary instalacji i protokół z przeglądu. Kto się tym u Państwa zajmuje?" },
    ],
  },
  {
    id: "prosze-maila-gk",
    title: "Proszę wysłać maila",
    hears: "„Proszę napisać maila.” / „Zostawię wiadomość.”",
    wrong: "OK, wysyłam, jak przeczyta — da znać.",
    flip: "MAIL → wyślesz, ale: adres, temat, powołanie na nią, albo dwie minuty u decydenta",
    turns: [
      { who: "ty", text: "Wyślę, oczywiście. Żeby nie trafił do kosza: na co ma być zaadresowany, żeby go otworzył?" },
      { who: "sekretariat", note: "wariant A", text: "„Na biuro@…”" },
      { who: "ty", text: "Czy mogę napisać, że rozmawiałem z Panią i to Pani sugerowała ten kontakt?" },
      { who: "sekretariat", note: "wariant B", text: "„Nie trzeba dzwonić.”" },
      { who: "ty", text: "Chętnie. Maile w tym temacie często giną. Kiedy pan [IMIĘ] ma dwie minuty?" },
    ],
  },
  {
    id: "nie-ma-go",
    title: "Nie ma go",
    hears: "„Nie ma go.” / „Jest na spotkaniu.” / „Oddzwońcie później.”",
    wrong: "No to zostawię numer. / Dziękuję, do widzenia.",
    flip: "NIE MA GO → kiedy bywa / kto zastępuje — wpisz oddzwonienie",
    turns: [
      { who: "ty", text: "Rozumiem. O której zwykle bywa przy telefonie?" },
      { who: "sekretariat", note: "wariant A", text: "„Rano, przed dziesiątą.”" },
      { who: "ty", text: "Jutro przed południem czy dziś po 16? Wpisuję i nie dzwonię w ciemno." },
      { who: "sekretariat", note: "wariant B", text: "„Nie wiem.”" },
      { who: "ty", text: "A czy jest ktoś, kto go w tym temacie zastępuje? Wystarczy nazwisko." },
    ],
  },
  {
    id: "nie-laczymy-handlowcow",
    title: "Nie łączymy z handlowcami",
    hears: "„Nie łączymy z handlowcami.” / „Nie mogę, bo regulamin.”",
    wrong: "Nie dzwonię z ofertą. / Co by się musiało wydarzyć?",
    flip: "NIE ŁĄCZYMY → nie proś od razu o połączenie; proś o informację",
    turns: [
      { who: "ty", text: "Rozumiem zasadę. Chodzi o możliwość okresowego przeglądu instalacji. Do kogo mogę z tym trafić?" },
      { who: "sekretariat", text: "„Tylko mail.”" },
      { who: "ty", text: "Jasne. Nie proszę od razu o połączenie. Kto u Państwa odpowiada za instalację / przeglądy?" },
    ],
  },
  {
    id: "prezes-nie-rozmawia",
    title: "Prezes nie rozmawia przez telefon",
    hears: "„Prezes nie rozmawia przez telefon.” / „Tylko przez asystentkę.”",
    wrong: "To niech Pan / Pani połączy mimo wszystko.",
    flip: "NIE ROZMAWIA → po Państwa sposobie: kanał, adres, kto przepuszcza",
    turns: [
      { who: "ty", text: "Rozumiem. Jak w takim razie do niego trafiają takie tematy? Chcę po Państwa sposobie." },
      { who: "sekretariat", text: "„Mailem.”" },
      { who: "ty", text: "Na jaki adres, żeby faktycznie do niego dotarło? Napiszę, że to Pani wskazała." },
    ],
  },
  {
    id: "nie-zainteresowani-gk",
    title: "Nie jesteśmy zainteresowani",
    hears: "„Nie jesteśmy zainteresowani.” / „Nie, dziękuję.” (zanim wie, czym)",
    wrong: "Pełne 4U. / Oferta na recepcję. / Wiem, że temat jest u Państwa na stole.",
    flip: "NIE ZAINTERESOWANI (wejście) → czy temat w ogóle aktualny + kto się nim zajmuje",
    turns: [
      { who: "ty", text: "Rozumiem. Chciałbym ustalić, czy ten temat jest obecnie u Państwa aktualny i kto się nim zajmuje." },
      { who: "sekretariat", text: "„No dobrze, krótko.”" },
      { who: "ty", text: "Przegląd pomiarowy i protokół w [MIEJSCOWOŚĆ]. Czy to u Państwa temat, czy macie to poukładane?" },
      { who: "sekretariat", note: "nadal nie", text: "„Nie.”" },
      { who: "ty", text: "W porządku. Kto u Was zamyka taki temat, gdy wróci — pan [IMIĘ]?" },
    ],
  },
  {
    id: "mamy-elektryka-gk",
    title: "Mamy już elektryka (na wejściu)",
    hears: "„Mamy swojego elektryka / dostawcę.” (sekretariat, nie decydent po ofercie)",
    wrong: "Pełne 4U i 20%. / Namawiasz, żeby zmienili elektryka.",
    flip: "MAMY ELEKTRYKA (tarcza) → nie zmieniam; jedna rzecz przy bieżącej opiece — i kto decyduje",
    turns: [
      { who: "ty", text: "Domyślałem się. Nie po to, żeby go zmieniać — jedna rzecz, której zwykle nie robią przy bieżącej opiece." },
      { who: "sekretariat", text: "„Czyli co?”" },
      { who: "ty", text: "Pomiary i protokół obok bieżącej opieki. To pan [IMIĘ] o tym decyduje, prawda?" },
    ],
  },
  {
    id: "to-nie-my",
    title: "To nie my — najemca / właściciel / wspólnota",
    hears: "„To nie nasz temat.” / „Najemca.” / „Wspólnota.” / „Właściciel.”",
    wrong: "No to sorry. / Ciskasz ofertę mimo to.",
    flip: "TO NIE MY → kto odpowiada; sojusznik wskazuje kontakt",
    turns: [
      { who: "ty", text: "Dziękuję, że Pani mówi. Kto u Państwa / po drugiej stronie zamyka przegląd instalacji?" },
      { who: "sekretariat", text: "„Wspólnota / właściciel.”" },
      { who: "ty", text: "Wystarczy nazwisko albo kto odbiera takie telefony. Resztę ogarnę sam — mogę się powołać, że to Pani wskazała?" },
    ],
  },
  {
    id: "bhp-przetarg",
    title: "BHP / własny dział / przetarg — trzy oferty",
    hears: "„Mamy BHP.” / „Własny dział.” / „Idziemy przetargiem.” / „Potrzebujemy trzech ofert.”",
    wrong: "Pełne 4U. / Namawiasz, żeby ominęli przetarg. / Oferta na recepcję.",
    flip: "BHP / PRZETARG → nie omijasz procedury; kto ogłasza / kto zbiera oferty",
    turns: [
      { who: "ty", text: "Rozumiem — nie omijam procedury. Kto u Państwa ogłasza taki temat albo zbiera oferty?" },
      { who: "sekretariat", text: "„Dział BHP / przetargi.”" },
      { who: "ty", text: "Wystarczy nazwisko albo dział. Kiedy następne trzy oferty — i na kogo to adresować?" },
    ],
  },
];

function fillText(text, contact) {
  const name = String(contact?.name_first || "").trim() || "Tomasz";
  const city =
    String(contact?.field_value_18 || contact?.city || "").trim() || "[MIEJSCOWOŚĆ]";
  return String(text || "")
    .replace(/\[IMIĘ\]/g, name)
    .replace(/\[MIEJSCOWOŚĆ\]/g, city);
}

function fillValue(value, contact) {
  if (typeof value === "string") return fillText(value, contact);
  if (Array.isArray(value)) return value.map((v) => fillValue(v, contact));
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) out[key] = fillValue(value[key], contact);
    return out;
  }
  return value;
}

export function fillGatekeeperObjections(contact) {
  return {
    objectionRule: GATEKEEPER_OBJECTION_RULE,
    objections: GATEKEEPER_OBJECTIONS.map((o) => fillValue(o, contact)),
  };
}
