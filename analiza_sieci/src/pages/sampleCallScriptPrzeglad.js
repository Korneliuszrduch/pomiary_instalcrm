/**
 * Ściąga – telefon do klienta po ofercie na przegląd instalacji elektrycznej.
 * Placeholders: [MIEJSCOWOŚĆ], [IMIĘ] (Panie Tomaszu → Panie [IMIĘ]).
 */
export const SAMPLE_CALL_SCRIPT_PRZEGLAD = `# ŚCIĄGA – TELEFON DO KLIENTA PO OFERCIE NA PRZEGLĄD

## CEL ROZMOWY

Nie sprzedawać przez telefon.

Cel:

1. Przypomnieć wcześniejszy kontakt.
2. Sprawdzić, czy przegląd został wykonany.
3. Odkryć aktualną potrzebę.
4. Pokazać sens wykonania przeglądu.
5. UMÓWIĆ KONKRETNY TERMIN.

---

## 1. OTWARCIE

Dzień dobry, Panie [IMIĘ], Korneliusz Rduch z tej strony.

Kontaktowaliśmy się jakiś czas temu w sprawie przeglądu instalacji elektrycznej w Pańskim domu w [MIEJSCOWOŚĆ]. Kojarzy Pan temat?

→ TAK

Wysłałem wtedy Panu również ofertę. Minęło już trochę czasu, dlatego chciałem sprawdzić, jak ostatecznie rozwiązał Pan temat tego przeglądu.

[CISZA – NIE PODPOWIADAJ ODPOWIEDZI]

---

## 2. JEŻELI: „NIC Z TYM NIE ZROBIŁEM”

Rozumiem. A pamięta Pan, co wtedy było głównym powodem zainteresowania przeglądem?

→ słuchaj

Czy mógłby Pan powiedzieć coś więcej?

→ słuchaj

A kiedy mniej więcej ostatnio instalacja była sprawdzana pomiarami?

→ słuchaj

Czy od tego czasu były jakieś zmiany w instalacji: fotowoltaika, pompa ciepła, nowa rozdzielnica, remont albo dodatkowe obwody?

→ słuchaj

Czy obecnie coś w instalacji Pana niepokoi, czy bardziej chodzi o profilaktyczne sprawdzenie całości?

---

## 3. PARAFRAZA

Czyli jeżeli dobrze Pana rozumiem, zależy Panu przede wszystkim na [POWTÓRZ POTRZEBĘ KLIENTA] i chciałby Pan mieć pewność, że z instalacją wszystko jest w porządku. Zgadza się?

→ TAK

Dopiero teraz przedstaw rozwiązanie.

---

## 4. PREZENTACJA – KRÓTKO

W takim razie właśnie to możemy sprawdzić.

Przegląd wykonuję pomiarowo, a nie tylko wizualnie. Sprawdzam instalację i zabezpieczenia, wykonuję wymagane pomiary, a na końcu otrzymuje Pan protokół oraz konkretną informację, czy wszystko jest prawidłowo i co ewentualnie wymaga poprawy.

---

# 5. ZAMKNIĘCIE

NIE PYTAJ:

„Czy jest Pan zainteresowany?”

„Czy chce się Pan umówić?”

„To może Pan się zastanowi?”

PYTAJ:

Panie [IMIĘ], skoro temat nadal jest aktualny, proponuję po prostu ustalić termin.

Wygodniejszy byłby dla Pana początek czy druga połowa przyszłego tygodnia?

→ „Druga połowa.”

Mam możliwość w czwartek albo piątek. Który dzień będzie lepszy?

→ „Czwartek.”

Dobrze. Wygodniej 16:15 czy 17:40?

→ „16:15.”

Świetnie. W takim razie wpisuję czwartek na 16:15 i dziś wyślę Panu potwierdzenie: adres, godzina, kto przychodzi.

Jeśli poda późny dzień: a czy dałby Pan radę dzień wcześniej o 15:40?

==============================

OBIEKCJE

==============================

## „NIE JESTEM ZAINTERESOWANY”

Rozumiem. A przegląd został już w międzyczasie wykonany przez kogoś innego, czy temat po prostu został odłożony?

### ZOSTAŁ WYKONANY:

Rozumiem. W takim razie temat jest załatwiony.

### NIE ZOSTAŁ:

Rozumiem. A co spowodowało, że temat został wtedy odłożony?

→ SŁUCHAJ

Nie broń od razu swojej oferty.

Najpierw znajdź prawdziwy powód.

---

## „MUSZĘ SIĘ ZASTANOWIĆ”

Panie [IMIĘ], dobrze, że Pan o tym mówi. Fajnie, że możemy o tym porozmawiać. Proszę mi tylko powiedzieć, nad czym konkretnie chciałby się Pan zastanowić — nad ceną, zakresem przeglądu czy nad tym, czy w ogóle jest on teraz potrzebny? Pytam, bo chciałbym dobrze zrozumieć Pana wątpliwość.

→ CENA

Rozumiem. Czyli sam przegląd uważa Pan za potrzebny, tylko kwestia ceny Pana zatrzymuje?

→ TAK

Dopiero teraz 4U na za drogo.

→ ZAKRES

Czy mógłby Pan powiedzieć coś więcej? Co Pan przez to rozumie?

→ CZY W OGÓLE POTRZEBNY

Gdyby znał Pan już wszystkie odpowiedzi i były pozytywne — czy w ogóle chcielibyśmy ten przegląd?

---

## „ZA DROGO”

SŁYSZYSZ: „Za drogo.” / „Za duża kwota.” / „Mam tańszego.”
ŹLE: Jest inaczej. / Cena wynika z… / Za drogie — do czego?
FLIP: ZA DROGO → ATRAKCYJNE

KLIENT: „Za drogo.”
TY: Panie [IMIĘ], dobrze, że Pan o tym mówi. Fajnie, że będziemy mogli o tym pogadać. Niech mi Pan opowie więcej — skąd ta opinia, bo chciałbym to lepiej zrozumieć.
KLIENT (krótko): „Kolega zrobił za 400.”
TY: Czy mógłby Pan powiedzieć coś więcej? Co Pan przez to rozumie?
KLIENT: „No, kolega mówi że ogarnie za 400.” / „Zrobi kolega.”
TY: A wie Pan, co ten kolega konkretnie robił — jak wyglądał ten przegląd? Były pomiary i protokół, czy raczej sam podpis? I ile czasu mu to zajęło?
KLIENT (dopowiada elektryka): „Przyjechał elektryk i ogarnął.”
TY: A wie Pan, co ten elektryk konkretnie robił — jak wyglądał ten przegląd? Były pomiary i protokół, czy raczej sam podpis? I ile czasu mu to zajęło?
KLIENT (A): „Liczyłem na 400, a tu [CENA].”
KLIENT (B): „Inna firma taniej.” / „Sąsiad miał za 400.”
KLIENT (C): „Na sam papier tyle?”
TY: Z jednej strony wydawałoby się, że tak jest — i rozumiem. Z drugiej, na efekt i rezultat, fakty są takie, że to najbardziej atrakcyjna propozycja. I teraz wytłumaczę, dlaczego.
Po pierwsze: 90 minut na miejscu — temat z głowy.
Po drugie: pomiary i protokół, nie PDF z kanapy.
Po trzecie: taniej bez pomiarów to inna usługa. [CENA] jest za zakres, nie za podpis.
Choć w 20%?
KLIENT: „No, w części tak.”
TY: Wtorek 10:15 czy czwartek 15:40? Nie wracaj do prezentacji.
KLIENT: „I tak muszę się zastanowić.”
TY: Gdyby pieniądze nie grały roli — czy w ogóle chcielibyśmy ten przegląd?
KLIENT: „No jasne.”
TY: Nie przekonujmy się, że warto. Znajdźmy rozwiązanie. Początek czy druga połowa tygodnia?
KLIENT: „I tak za drogo.” / „Tamci za 400.”
TY: W porównaniu z czym? Czy po ich wizycie są pomiary, czy tylko podpis? To nie ta sama usługa.

---

## „NIE MAM TERAZ CZASU” — WSTĘPNA (OTWARCIE)

SŁYSZYSZ: „Nie mam czasu.” / „Jadę.” / „Jestem w pracy.”
ŹLE: Pełne 4U. „Każdy nie ma czasu.” Flip „to najlepsza informacja”.
FLIP: właśnie dlatego dzwonię; gdyby Pan ten czas miał, nie zadzwoniłbym

KLIENT: „Nie mam teraz czasu.”
TY: Właśnie dlatego dzwonię: gdyby Pan ten czas miał, nie zadzwoniłbym. Potrzebuję 2–3 minuty i od razu mówię, o co chodzi. A jeśli tego czasu nie ma — to jest OK.
KLIENT: „OK.” / „Dobra.” → idziesz dalej (kontrakt i temat).
KLIENT: „Nie mogę gadać.” / „Naprawdę nie mogę.”
TY: Kiedy mogę zadzwonić — jutro 13:05 czy 14:15?

## „NIE MAM CZASU” — KLUCZOWA (PO PREZENTACJI)

SŁYSZYSZ: „Nie mam czasu na wizytę.” / „Jak ogarnę — wejdę.”
ŹLE: Każdy nie ma. / To tylko 90 minut. / Znajdzie Pan czas.
FLIP: właśnie że Pan nie ma czasu = najlepsza informacja

KLIENT: „Wszystko super, tylko nie mam kiedy.”
TY: Panie [IMIĘ], dobrze, że Pan o tym mówi. Niech mi Pan opowie więcej — skąd ta opinia, bo chciałbym to lepiej zrozumieć.
KLIENT (teoretycznie): „Sezon / trzy tematy / nie wyjmę dnia.”
TY: Z jednej strony wydawałoby się, że tak jest. Z drugiej: właśnie że nie ma Pan czasu — to najlepsza informacja. I teraz dlaczego.
Po 1: kto ogarnia obiekt, nigdy nie ma okna.
Po 2: za miesiąc będzie coś innego — nie znajdzie Pan czasu.
Po 3: za 2–3 miesiące żal, że protokołu nie ma. Potrzebuję zaufania na 90 min.
Choć w 20%?
KLIENT (A): „No, coś w tym jest.”
TY: Która opcja bliższa — wtorek 10:15 czy czwartek 15:40? [CISZA]
KLIENT: „Raczej wtorek.”
TY: 10:15 czy 15:40? Wpisuję i dziś potwierdzam SMS-em.
KLIENT (B): „I tak się zastanowię.”
TY: Gdyby czas nie grał roli — czy w ogóle chcielibyśmy ten przegląd?
KLIENT: „Tak.”
TY: Znajdźmy 90 minut. Początek czy druga połowa tygodnia?

---

## „PROSZĘ WYSŁAĆ OFERTĘ”

SŁYSZYSZ: „Na maila.” / „Jeszcze raz podesłać.”
ŹLE: Wysyłam, jak Pan przeczyta — da znać.

KLIENT: „Proszę wysłać ofertę.”
TY: Oczywiście. Oddzwonić jutro przed 10:15 czy po 17:40?
KLIENT: „Jutro po 17.” → wpisujesz.
KLIENT: „Nie trzeba dzwonić, sam przeczytam.”
TY: Zakres, cena czy terminy?
KLIENT: „Cenę.”
TY: Czyli jeżeli cena będzie OK — termin przy oddzwonieniu?

---

## „MAMY ELEKTRYKA”

SŁYSZYSZ: „Mamy swojego.” / „On ogarnia wszystko.” / „Jemu ufam.”
ŹLE: Nasz jest lepszy. / Niech Pan zmieni.
FLIP: super, że Pan ma; nie ruszam go; przegląd = jedna mała rzecz + zaplecze

KLIENT: „Mamy swojego elektryka.”
TY: Dobrze, że Pan o tym mówi. Jak to u Was działa, bo chcę zrozumieć.
KLIENT: „On robi wszystko, jak coś padnie.”
TY: Fantastycznie. Nie zmieniam go. On bieżące — ja pomiary i protokół. Zaplecze, jak on nie da rady. Czy taki protokół u Was powstał?
KLIENT: „Nie.”
TY: Po 1: pomiary. Po 2: dokument u Pana. Po 3: 90 minut, nie zamiana. Choć w 20%? Początek czy druga połowa tygodnia?
KLIENT: „Nie mam kasy na dwie firmy.”
TY: Nie o dwie firmy. Jedno małe zlecenie, żeby Pan wiedział, komu zaufać.

---

## „MAM KOGOŚ TAŃSZEGO” / BUDŻET / POZA WYTYCZNYMI

SŁYSZYSZ: „Poza budżetem.” / „Inna firma taniej.” / „Wytyczne X zł.”
ŹLE: Bronić ceny. / Jesteśmy lepsi.
FLIP: taniej = inna usługa; budżet = temat realny

KLIENT: „Inna agencja zamyka się w cenie.”
TY: Fajnie, że Pan o tym mówi. Niech mi Pan opowie więcej — skąd ta opinia, bo chciałbym to lepiej zrozumieć.
KLIENT (teoretycznie): „Limit z zakupów.” / „O 30% taniej.”
TY: Taniej bez pomiarów to nie ten sam przegląd. Choć w 20%?
KLIENT: „W części tak, ale limitu nie ruszę.”
TY: Pełny przegląd czy zakres pod wytyczne? Gdyby pieniądze nie grały roli — przegląd?

## „MUSZĘ POMÓWIĆ Z ŻONĄ / SZEFEM”

SŁYSZYSZ: „Muszę z żoną.” / „Szef decyduje, ja przekażę.”
ŹLE: To Pan powie i oddzwoni.

KLIENT: „Muszę to przegadać z żoną.” / „Muszę zapytać żonę.”
TY: Panie [IMIĘ], dobrze, że Pan o tym mówi. Czy na tej rozmowie są wszyscy, którzy decydują?
KLIENT: „Nie, ona teraz nie ma czasu.”
TY: Żeby usłyszała to samo, bez zobowiązania. Wspólny telefon: wtorek 10:15 czy czwartek 15:40?
KLIENT: „Ja jej przekażę.”
TY: Co może sprawić, że nie dostanie tego w pełni? 10 minut we trójkę.

## „ZŁE DOŚWIADCZENIE Z FIRMĄ / ELEKTRYKIEM”

SŁYSZYSZ: „Już raz lipa.” / „Nic nie zmierzyli.”
ŹLE: U nas jest inaczej.
FLIP: tamto już było; ja wiem, czego nie powtórzyć

KLIENT: „Przyjechali, papier i cześć.”
TY: Dobrze, że Pan o tym mówi. Co konkretnie poszło nie tak, bo chcę zrozumieć?
KLIENT (teoretycznie): „20 minut.” / „Obiecali poprawki i zniknęli.”
TY: Biorę na klatę. To najlepsza rzecz, jaka mogła się trafić. Po 1: inni nie mogą tego obiecać. Po 2: Pan pierwszy temat. Po 3: pomiary i protokół. Choć w 20%? Ta czy ta.

## „ZŁE OPINIE W SIECI”

SŁYSZYSZ: „Czytałem opinie.” / „W google słabo.”
ŹLE: To nieprawda. / Tłumaczysz każdą recenzję.
FLIP: najlepsza informacja; Pan sam oceni na obiekcie

KLIENT: „Czytałem, że papier i nic.”
TY: Dobrze, że Pan o tym mówi. Co konkretnie Pan czytał, bo chcę zrozumieć?
TY: To najlepsza informacja — Pan sam oceni. Po 1: pomiary, nie PDF. Po 2: 90 minut, widać czy ktoś mierzy. Po 3: dokument u Pana. Choć w 20%? Ta czy ta.

---

## „NIC SIĘ NIE DZIEJE Z INSTALACJĄ”

SŁYSZYSZ: „Nie potrzebuję.” / „Światło się pali.” / „Mieszkam tu od lat.”
ŹLE: A jednak potrzebuje Pan. / To obowiązek.
FLIP: właśnie dlatego sprawdzić, zanim coś się wydarzy

KLIENT: „Nic się nie dzieje.”
TY: Dobrze, że Pan o tym mówi. Skąd ta opinia, bo chcę zrozumieć?
KLIENT: „Nie wiem / 8 lat / nigdy.”
TY: Właśnie dlatego. Tego nie widać przy użytkowaniu. Pomiary i protokół. Choć w 20%? Ta czy ta.

---

## „MIESZKAM TU OD LAT I WSZYSTKO DZIAŁA”

Rozumiem.

Czyli bardziej chodzi o to, że skoro do tej pory nic się nie wydarzyło, nie widzi Pan obecnie potrzeby wykonywania pomiarów. Dobrze rozumiem?

→ TAK.

Rozumiem. A kiedy ostatnio instalacja była faktycznie sprawdzana pomiarami?

→ DALEJ ANALIZA POTRZEB.

---

## „ODEZWĘ SIĘ”

Jasne.

Tylko żebym wiedział, jak potraktować temat: planuje Pan rzeczywiście wrócić do przeglądu w najbliższym czasie czy na ten moment raczej odkłada Pan go bez konkretnego terminu?

Jeżeli:

„Chcę zrobić.”

→

Dobrze. To zamiast później próbować się złapać telefonicznie, możemy wstępnie ustalić termin. Jeżeli coś się zmieni, przełożymy.

Wygodniejszy byłby początek czy druga połowa przyszłego tygodnia?

---

# 4U – GDY POJAWIA SIĘ OBIEKCJA

Obiekcja to stan psychologiczny. Neutralizujesz (obniżasz kortyzol), nie zbijasz.
3 cele: garda → strach→nadzieja → zamknięcie OD RAZU. Po obiekcji nie wracaj do prezentacji.

1. USZANUJ — Panie [IMIĘ], dobrze, że Pan o tym mówi. Fajnie, że będziemy mogli o tym pogadać. [CISZA] Nie: „jest inaczej”.
2. UŚCIŚLIJ — ten sam tekst do każdej obiekcji:
Niech mi Pan opowie więcej — skąd ta opinia / obawa, bo chciałbym to lepiej zrozumieć.
Słowo „bo” = 2,5×. Nie: „dlaczego?”. Nie od razu: „za drogie do czego?”.
3. UZUPEŁNIJ — transformacja ZA DROGIE → ATRAKCYJNE (nie: „nie jest drogie”):
Z jednej strony wydawałoby się, że tak jest — i rozumiem, że Pan tak myśli. Jak patrzymy na efekt i rezultat, fakty są takie, że to najbardziej atrakcyjna propozycja. I teraz wytłumaczę, dlaczego.
4. UZASADNIJ I UZGODNIJ — po pierwsze / po drugie / po trzecie: trzy z dwunastu w jego kolorze. Potem ZAWSZE: czy choć w części / choć w 20% udało mi się odpowiedzieć? [CISZA] Czekasz na TAK. Potem: która opcja bliższa — ta czy ta? Nie „co robimy?”.

Na pamięć: 8 obiekcji + ze szkolenia: 4 rodzaje, minus→plus, Halla, decydent / trójkąt, elektryk, złe opinie, złe doświadczenie, budżet.

1. Za drogo → atrakcyjne (nie tłumacz ceny)
2. Nie mam czasu — na otwarciu kontrakt; po prezentacji: właśnie że nie ma czasu = plus
3. Muszę przemyśleć / nie teraz
4. Proszę wysłać ofertę
5. Odezwę się / zobaczymy
6. Mamy elektryka — nie zamieniasz; jedna mała rzecz + zaplecze
7. Nie potrzebuję / nic się nie dzieje — właśnie dlatego sprawdzić
8. Muszę pomówić z… — trójkąt, nie licz że sprzeda za Ciebie
9. Złe doświadczenie — biorę na klatę; ja wiem, czego nie powtórzyć
10. Złe opinie w sieci — najlepsza informacja; Pan sam oceni
11. Budżet / tańsza — taniej = inna usługa

Kluczowa PRZED prezentacją: odłóż.
„Zgodnie z ustaleniami — zbierzmy to na koniec, wtedy odpowiem.”
Albo: „z chęcią. Zróbmy na końcu — w trakcie wiele pytań samo się wyjaśni. Czy OK?”
90% struktury ta sama. Różni się tylko argumentacja. Mów krótko.
Obiekcja = obrona przed TAK. Minus pokaż jako plus. Plus — jako minus.

12 argumentów (bierzesz trzy z koloru):
CZERWONY 1–3: jeden dzień · protokół i decyzja · nie wraca dwa razy
ŻÓŁTY 4–6: obraz spokoju · historia bez protokołu · dzwonię teraz
NIEBIESKI 7–9: brak dowodu · ryzyko po jego stronie · pomiary, nie opinia
ZIELONY 10–12: nie wciskam · dokument i jasność · spokój dla ludzi wokół

PRZYKŁAD:

Klient:
„To dla mnie za drogo.”

Ty:
„Panie [IMIĘ], dobrze, że Pan o tym mówi. Fajnie, że będziemy mogli o tym pogadać. Niech mi Pan opowie więcej — skąd ta opinia, bo chciałbym to lepiej zrozumieć.”

[CISZA – on tłumaczy opinię. Garda spada.]

Ty (ZA DROGIE → ATRAKCYJNE, nie „nie jest drogie”):
„Z jednej strony rozumiem, że Pan tak myśli. Jak patrzymy na efekt — to najbardziej atrakcyjna propozycja na rynku. I teraz dlaczego: [trzy z dwunastu w jego kolorze].”

Następnie — ZAWSZE, choćbyś odpowiedział tylko w części / w 20%:

„Czy choć w części udało mi się odpowiedzieć na to, co Pan podnosił?”

[CISZA – czekasz na TAK]

Nie „co robimy?”. Która opcja bliższa — wtorek 10:15 czy czwartek 15:40?

Jeśli odchodzi na „zastanowię się”:
Gdyby [czas / pieniądze / druga osoba] nie grały roli — czy w ogóle chcielibyśmy ten przegląd? TAK → znajdźmy rozwiązanie.

---

# ZASADA 70/30

KLIENT – około 70% rozmowy.

TY – około 30%.

Im więcej klient mówi o swojej sytuacji, tym więcej masz informacji potrzebnych do sprzedaży.

Nie wygłaszaj wykładu o instalacjach elektrycznych.

PYTAJ → SŁUCHAJ → PARAFRAZUJ → DOPYTUJ → DOPASUJ ROZWIĄZANIE → ZAMKNIJ.

---

# 5 PYTAŃ, KTÓRE MASZ ZNAĆ NA PAMIĘĆ

1. Jak ostatecznie rozwiązał Pan temat przeglądu?

2. Co wtedy było głównym powodem zainteresowania przeglądem?

3. Kiedy instalacja była ostatnio sprawdzana pomiarami?

4. Co jest dla Pana najważniejsze przy takim przeglądzie?

5. Wygodniejszy byłby początek czy druga połowa przyszłego tygodnia?

---

# NAJWAŻNIEJSZA SEKWENCJA

NIE:

OFERTA → CENA → „JEST PAN ZAINTERESOWANY?”

TYLKO:

KONTAKT
↓
CO STAŁO SIĘ PRZEZ ROK?
↓
CZY PRZEGLĄD ZOSTAŁ WYKONANY?
↓
DLACZEGO KLIENT WCZEŚNIEJ GO CHCIAŁ?
↓
JAKA JEST SYTUACJA DZISIAJ?
↓
POTRZEBA
↓
PARAFRAZA
↓
ROZWIĄZANIE
↓
KORZYŚĆ
↓
OBIEKCJA → 4U
↓
ALTERNATYWA
↓
DZIEŃ
↓
GODZINA
↓
UMÓWIONA WIZYTA

---

# PRZYKŁAD Z ŻYCIA – CO MOŻNA ZROBIĆ LEPIEJ
(rozmowa follow-up: przegląd odłożony, „człowiek zabiegany”, „zobaczymy”)

## SYTUACJA KLIENTA

- Urządzenia poszły do serwisu (załatwione na szybko).
- Przegląd domu / instalacji – ZAWIESZONY.
- Powód: brak czasu, zabiegany, nie wie kiedy.
- Sygnał potrzeby: „Będę musiał zrobić” — drzwi są otwarte.

## CO POSZŁO OK

- Przypomnienie wcześniejszego kontaktu i pytanie o efekt.
- Uściślenie zakresu (elektryka / urządzenia / dom).
- Luźny ton — klient nie uciekł z rozmowy.

## BŁĘDY (NIE POWTARZAJ)

1. Za wcześnie „Co robimy dalej?” — klient dał obiekcję czasu, nie gotowość do decyzji.
2. Powtórzenie obiekcji („Człowiek zabiegany” → „No, no. Człowiek zabiegany”) — wzmacnia odmowę zamiast ją rozbić.
3. Brak odkrycia potrzeby — nie padły pytania: powód zainteresowania, ostatnie pomiary, co niepokoi vs profilaktyka.
4. Zboczenie z tematu (miasto, który telefon się wyświetlił) tuż przed próbą zamknięcia.
5. Akceptacja „Zobaczymy” + dołożenie własnego „zobaczymy, co wyjdzie”.
6. Oddanie kontroli follow-upu („Zapraszam, niech tak będzie”) bez daty w kalendarzu.

## JAK POWINNO PÓJŚĆ (SKRÓT)

Po: „przegląd domu zawieszony / zabiegany / będę musiał zrobić”:

1. PARAFRAZA
„Czyli urządzenia załatwione, a przegląd domu odłożony przez czas — dobrze rozumiem?”

2. 4U NA „BRAK CZASU / ZABIEGANY”
Uszanuj, dopytaj — nie powtarzaj „człowiek zabiegany”, nie mów „każdy nie ma czasu”.
„Fajnie, że Pan to mówi. Niech mi Pan powie więcej — skąd ta opinia, że teraz nie ma kiedy?”
Potem minus→plus: właśnie że Pan nie ma czasu — to najlepsza informacja. Po 1 / 2 / 3. 20%? Ta czy ta.

3. POTRZEBA (pytania ze ściągi)
- Co wtedy było głównym powodem zainteresowania przeglądem?
- Kiedy instalacja była ostatnio sprawdzana pomiarami?
- Czy coś w instalacji Pana niepokoi, czy bardziej profilaktyka?

4. KRÓTKA WARTOŚĆ (bez wykładu)
Pomiary, protokół, konkretna informacja co jest OK / co wymaga poprawy.

5. ZAMKNIĘCIE — ALTERNATYWA (nie „zobaczymy”)
Wariant A – termin przeglądu:
„Wygodniejszy byłby początek czy druga połowa przyszłego tygodnia?”

Wariant B – gdy naprawdę nie ma czasu na umówienie wizyty:
„Kiedy lepiej wrócić do tematu: za 2 tygodnie czy za miesiąc?
Wtorek przed 10:00 czy czwartek po 17:00?”
→ WPISZ KONKRETNĄ DATĘ CALLBACKU.

## NA „ZOBACZYMY” / „ODEZWĘ SIĘ”

NIE:
„No dobra, zobaczymy.” / „Zapraszam, niech tak będzie.”

TAK:
„Żebym wiedział, jak potraktować temat: planuje Pan wrócić do przeglądu w najbliższym czasie, czy na ten moment odkłada Pan go bez terminu?”

→ Jeśli „chcę zrobić”:
„To zamiast łapać się później telefonicznie, ustalmy wstępny termin. Jak coś się zmieni — przełożymy.
Początek czy druga połowa przyszłego tygodnia?”

## JEDNA ZASADA Z TEJ ROZMÓWY

Klient powiedział „będę musiał zrobić” = potrzeba jest.
Zamiast small talku i „zobaczymy” → DOPRECYZUJ „KIEDY” albo UMÓW CALLBACK Z DATĄ.
`;

/**
 * Struktura / materiał szkoleniowy na przyszłość (terminale, FOP, SPIN, obiekcje, zamykanie).
 * Placeholders: [IMIĘ]
 */
export const SAMPLE_CALL_STRUCTURE_MATERIAL = `# MATERIAŁ NA PRZYSZŁOŚĆ – STRUKTURA ROZMOWY

## 1. Przedstawienie konkretnego celu

- Umówić spotkanie
- Zbudować relacje
- Znaleźć osoby decyzyjne
- Omówić potrzeby

---

## 2. Nie mam czasu, proszę kiedy indziej

Dzień dobry…

Korneliusz Rduch
Pan… prawda?

Dzwonię, Panie [IMIĘ], ponieważ prosił mnie Pan / Pani o kontakt. Zostawił Pan telefon poprzez formularz kontaktowy. Panie [IMIĘ], dzwonię w konkretnym temacie — czy znaleźlibyśmy dla siebie 3–4 minuty?

### TAK, proszę

### NIE

Panie [IMIĘ], potrzebuję 3 minuty, nic więcej, i już mówię, o jakim temacie dzwonię — ale jak nie ma Pan tego czasu, rozumiem i to jest jak najbardziej OK.

A o co chodzi?

Chodzi o czas, Panie [IMIĘ] — czy mamy dla siebie 3–4 minuty? Już mówię, o co chodzi. Jak nie ma Pan tego czasu, jest jak najbardziej OK.

OK, proszę.

---

## IV. Cel rozmowy (terminale)

Chciałbym porozmawiać o płatnościach bezgotówkowych (terminalach) i przygotować dostosowane rozwiązanie „szyte na miarę”. Chciałbym zadać kilka pytań.

---

## V. ANALIZA POTRZEB

9 pytań, 3 struktury:

### I. Teraźniejszość

Jak dzisiaj wygląda temat płatności bezgotówkowych? Kto Pana [IMIĘ] obsługuje? Czy macie integracje? Czy macie wypłatę gotówki?

### II. Opinie / doświadczenie

Pozytywne aspekty, które warto wzmocnić. Co chciałby Pan ulepszyć? Jakie ma Pan odczucia — czy mógłby Pan to rozszerzyć?

### III. Przyszłość

Wyobraźmy sobie, że współpracujemy. Co musiałby Pan ode mnie otrzymać, aby stwierdził Pan, że współpraca jest OK? Czy mógłby Pan coś więcej powiedzieć?

Rozumiem, że gdybym dał Panu to i to — to możemy sobie przybić piątkę.

---

## VI. Prezentacja językiem korzyści

Odnosimy się do korzyści.

1. Co skłoniło Pana do zostawienia kontaktu?
2. Proszę coś więcej powiedzieć na ten temat.
3. Kto obsługuje Pana obecnie? Jak układa się ta współpraca?
4. Czy były jakieś doświadczenia z operatorem, których chciałby Pan uniknąć i co można byłoby poprawić?
   Czy w punkcie będzie WiFi lub internet stacjonarny?
5. Co musiałbym dostarczyć, Panie [IMIĘ], aby chciał Pan z nami współpracować?

---

## MOTYWATORY

1. Bezpieczeństwo
2. Wygoda
3. Pieniądze
4. Nowości
5. Prestige
6. Sympatia – Bo Cię lubię

---

## MATRYCA ZADAWANIA PYTAŃ

9 pytań: 6 otwartych i 3 zamknięte. Parafraza. Znajdź potrzebę.

- Pytanie ogólne, otwarte.
- Pytanie pogłębiające: „Czy mógłby Pan powiedzieć więcej na ten temat?”
- Pytanie o doświadczenie:
  - Jak Pan radził sobie wcześniej?
  - Załóżmy czysto hipotetycznie, że współpracujemy. Jakie musiałby Pan osiągnąć wyniki, żeby uznać to za świetną decyzję?
  - Co musiałoby się wydarzyć, żeby uznał Pan współpracę z nami za świetny wybór? Czy mógłby Pan powiedzieć więcej?

Rozumiem, że jeśli dostarczyłbym to, o czym mówimy, moglibyśmy rozpocząć współpracę. To super! Chciałbym Panu coś pokazać.

---

## Metoda FOP

Fakty, Opinie, Plany

### Fakty

Zanim zaczniesz prezentację produktu, zadaj klientowi kilka pytań:

- Na czym Panu zależy?
- Z jakich produktów korzystał Pan do tej pory?
- Jak Pan robił to do tej pory?
- Czym Pan się kierował przy wyborze?
- Jakie ma Pan doświadczenia z tym produktem?

### Opinie

Dowiedz się, co klient myśli o dotychczasowych rozwiązaniach:

- Co Pan myśli o tych rozwiązaniach?
- Co się Panu podoba?
- Z czego nie jest Pan zadowolony?
- Co Pana zdaniem powinno zostać ulepszone?
- Co myśli Pan o dotychczasowych ofertach?

### Plany

Dowiedz się, na czym klientowi zależy, aby zostało zmienione:

- Co Pana zdaniem powinno zostać zmienione?
- Czego Pan oczekuje w tej usłudze?
- Czego oczekuje Pan ode mnie?
- Na jakiej propozycji Panu zależy?
- Co najbardziej Pana interesuje?

---

## Potencjał, Preferencje, Potrzeby

### Potencjał

Sprecyzuj, jaki potencjał zakupu ma klient:

- Ile sprzedał Pan produktu w poprzednim miesiącu?
- Ile ma Pan jeszcze na stanie tego produktu?
- Ile sprzedał Pan produktu konkurencji?
- Ile klientów dziennie kupuje ten produkt?

### Preferencje

Sprecyzuj stan zadowolenia klienta z dotychczasowej współpracy oraz korzenie podejmowanych wyborów:

- Co wpływa na to, że poleca Pan produkt konkurencji?
- Czym kieruje się Pan w wyborze polecanego produktu?
- Z jakimi informacjami ze strony klientów spotyka się Pan, polecając mój produkt?
- Co w tym produkcie lubi Pan najbardziej?

### Potrzeby

Sprecyzuj, czym klient kieruje się w wyborze produktu oraz co wpływa na jego motywację do polecania:

- Jakiej oferty Pan oczekuje?
- Co motywuje Pana do większych zakupów?
- Jakie znaczenie ma dla Pana jakość produktu?
- Czego oczekują od Pana klienci?
- Jakich produktów szukają u Pana w sklepie?
- Czego oczekuje Pan od dostawcy?

---

## Metoda SPIN

### Sytuacje (S) – pytania sytuacyjne

- Jakie do tej pory rozwiązywał Pan tę sytuację?
- Jaki efekt przynosił Panu ten produkt?
- Jak Pan się czuł, gdy ten produkt Panu pomógł?

### Problemy (P) – pytania problemowe

- Jak Pan reaguje na skarżenie się klienta?
- W jaki sposób rozwiązuje Pan dany problem?

### Implikacja (I) – pytania implikacyjne

- Ile to kosztuje?
- Jak wiele czasu musi Pani na to poświęcać?
- Jak wiele Pani traci?

### Naprowadzenie (N) – pytania naprowadzające

- A co Pan myśli o tym rozwiązaniu?
- Co zyska Pan dzięki temu produktowi?
- Proszę mi powiedzieć, co Pan myśli o tej propozycji?

---

## Czym są obiekcje?

Obiekcje są sygnałem tego, że klient jest zainteresowany zakupem. Gdy klient dzieli się z Tobą swoimi obiekcjami, jest to sygnał, że nadal istnieją szanse na dokonanie transakcji.

### Najczęstsze powody obiekcji (OFERTA / FIRMA)

- CENA – klient nie ma wystarczających środków na zakup.
- DEZORIENTACJA – nadmiar informacji lub oferta zbyt zawiła.
- NIEPEWNOŚĆ – przekonanie, że produkt nie jest potrzebny lub nie zadziała.
- KONKURENCJA – Twoja cena wyższa / jakość niższa niż u konkurencji.
- SFERA BEZPIECZEŃSTWA – klientowi łatwiej nic nie kupić.
- SPRZEDAWCA – klient podświadomie nie akceptuje sprzedawcy (nachalny, niewiarygodny, nie słucha).

### Radzenie sobie z obiekcjami

- Pokonywanie obiekcji ≠ pokonanie klienta — nie rób tego!
- Obiekcji nie „obchodź” — to sygnał, że nie jesteś zainteresowany klientem.
- Rozmawiaj tak, aby klient sam usunął obiekcje lub stały się dla niego mniej istotne.

### Kiedy najczęściej pojawiają się obiekcje?

Otwarcie spotkania → Badanie potrzeb → Prezentacja → Pytanie o opinię → Odpowiedź na obiekcje → Zamknięcie spotkania

### Jak przygotować się do obiekcji?

- Planowanie
- Przewidywanie i uprzedzenie
- Natychmiastowe odpowiadanie
- Pozytywna reakcja
- Wysłuchanie do końca
- Potwierdzenie zrozumienia
- Wytrzymać czas wstępu — nie obalać od razu

### Metoda 4U

Obiekcja to stan psychologiczny. Pierwsze dwa U = opuszczenie gardy.

- 1. Uszanuj — fajnie, że Pan o tym mówi. Konfuzja, nie spór.
- 2. Uściślij — ten sam tekst do każdej: niech mi Pan powie więcej, skąd ta opinia.
- 3. Uzupełnij — łącznik, potem minus→plus. ZA DROGIE → ATRAKCYJNE. NIE MAM CZASU → właśnie że nie ma. Nie tłumacz się na jego terenie.
- 4. Uzasadnij i uzgodnij — po pierwsze / po drugie / po trzecie: 3 z 12 w kolorze. Potem: choć w części / choć 20%? Cisza. TAK → która opcja bliższa, ta czy ta. Nie „co robimy?”.
- Na pamięć: 8 obiekcji + 4 rodzaje. Kluczowa przed prezentacją = odłóż. Decydent: trójkąt, nie „powie żonie”.

Nie: „jest inaczej”. Nie od razu: „za drogie do czego?”.

### Metoda LASER (skrót tej samej kolejności)

- L – Listen (wysłuchaj)
- A – Acknowledge (wyraź zrozumienie)
- S – Specify (uszczegółów, dopytaj)
- E – Explain (odpowiedz na obiekcję)
- R – Response (uzyskaj akceptację)

### Diagnoza powodów obiekcji

- Nieporozumienie – błędne wyobrażenie.
- Obojętność – brak sprecyzowanej potrzeby.
- Sceptycyzm – nieprzekonany / obawy co do intencji.
- Rzeczywiste – wskazuje słabe strony oferty / produktu.

### Główne powody obiekcji

Ukryte · Wybieg · Do firmy · Finansowe · Do produktu · Brak potrzeby

---

## Obiekcja „CENA”

- 3% ludzi kupi droższy / najdroższy produkt.
- 25% wybierze najtańszą ofertę.
- 75% będzie kierować się ceną, jeśli nie masz argumentów broniących wyższej ceny.

Dlatego zadawaj pytania tak, by klient miał przekonanie, że produkt jest wart swojej ceny.

### Zapobiegnij obiekcji wobec ceny (zanim padnie)

Przykład:

Wiem, że nasza cena wydaje się wyższa od cen konkurencji, ale zawiera w sobie wszystkie elementy oferty. Konkurencja daje Panu cenę o 20% niższą, ale dodatkowo płaci Pan za dostawę oraz serwis. W sumie nasza oferta jest tańsza o 15%, bo dysponujemy najnowocześniejszym systemem logistycznym. Finalnie zaoszczędza Pan 15%.

---

## Obiekcja „CZAS”

Klient: potrzebuję więcej czasu / muszę przemyśleć / przespać się z tym… Często to ukryta odmowa.

Zagraj w otwarte karty:

Panie [IMIĘ], jeżeli to nie jest dla Pana dobra oferta, to wolałbym to wiedzieć teraz. Proszę jedynie o szczerość i powiedzieć mi wprost, w którą stronę się Pan teraz skłania?

### Nie pytaj „dlaczego?”

Pytanie „dlaczego?” psuje sprzedaż — klient broni obiekcji zamiast szukać powodów zakupu.

Niepoprawnie:
Klient: „Nie widzę w tej ofercie niczego nadzwyczajnego.”
Sprzedawca: „Dlaczego?”

Poprawnie:
Sprzedawca: „A co według Pana musiałaby zawierać ta oferta, by była nadzwyczajna i spełniała Pana oczekiwania?”

---

## Zasady sprzedaży telefonicznej

### FAKTY CZ.1 – FIRMY

- KONKURENCYJNOŚĆ – coraz więcej firm sprzedających przez telefon
- USŁUGI – wzrost usług sprzedawanych przez telefon
- SPRZEDAWCY – wzrost ilości osób w sprzedaży telefonicznej
- POPYT – szybki wzrost popytu na sprzedawców telefonicznych

### FAKTY CZ.2 – SPRZEDAWCY

- DOŚWIADCZENIE – niższe wymagania rekrutacyjne
- JAKOŚĆ – krótki czas wdrożenia
- SZKOLENIA – słabej jakości lub brak
- SKUTECZNOŚĆ – spadek skuteczności i motywacji
- WYNIKI – spadek wyników sprzedażowych

### FAKTY CZ.3 – KLIENCI

- ZŁY ODBIÓR – telefony „za wszelką cenę”
- ILOŚĆ – wzrost liczby telefonów
- NIEWIEDZA – brak jasnego przedstawienia osoby/firmy
- DEZORIENTACJA – zbyt dużo ofert i informacji
- FRUSTRACJA – bezwartościowe rozmowy

### ZASADY SPRZEDAŻY

- WYRÓŻNIJ SIĘ – postawa, sposób mówienia, treść
- POSTAWA UTRUDNIAJĄCA – nie daj się postrzegać jako telemarketer
- POSTAWA WSPIERAJĄCA – rozmowa jak z równym sobie
- ZMYŚŁ SŁUCHU – jedyny zmysł w telefonie
- PIERWSZE 5 SEKUND – opinia o Tobie powstaje błyskawicznie
- NIE CZYTAJ Z KARTKI – scenariusz pomaga, czytanie zabija zainteresowanie
- TWOIM CELEM JEST POMOC – znasz korzyści i umiesz je przekazać
- NIE PYTAJ, CZY KLIENT MA CZAS – dajesz możliwość odmowy
- NIE SPIESZ SIĘ – pośpiech jest wrogiem sprzedaży
- IM KRÓTSZE ZDANIA, TYM LEPIEJ
- NATURALNOŚĆ I SWOBODA
- BĄDŹ PEWNY SIEBIE
- NIE BĄDŹ AROGANCKI I NACHALNY
- UNIKAJ ZWROTÓW typu „Proszę pana…” / zdrobnień nieprofesjonalnych
- UŻYWAJ KOLOKWIALIZMÓW (z umiarem)
- NIEWAŻNE, CZEGO TY CHCESZ – skup się na kliencie
- JĘZYK KORZYŚCI – nie cechy produktu
- CEL PYTAŃ – zrozumieć potrzeby, nie wymusić zgodę
- UNIKAJ PYTAŃ ZAMKNIĘTYCH
- ZADAWAJ PYTANIA OTWARTE
- SŁUCHAJ ZAMIAST MÓWIĆ
- SŁUCHAJ UWAŻNIE
- NAWIĄZUJ DO ODPOWIEDZI
- UNIKAJ ARGUMENTÓW SIŁOWYCH

---

## Techniki zamykania sprzedaży

Zamykanie = finalizacja (zamówienie, umowa, płatność).

Sygnały gotowości: rozluźnienie, pochylenie do przodu, pytania o warunki/dostawę.

### 5 błędów sprzedawców

1. Postawa pełna słabości
2. Słaba motywacja do działania
3. Oczekiwanie odrzucenia
4. Brak „prowadzenia” klienta do zamknięcia
5. Nieznajomość technik zamykania

### Techniki

1. Prowadzić, a nie popychać
2. Bezpośrednia prośba o zamówienie / zakup
3. Powrót do badania potrzeb
4. Alternatywy
5. Małe kroki
6. Wyczerpanie wątpliwości
7. Małe decyzje / zakończenie przygotowujące
8. Podsumowanie korzyści
9. Wnioski i propozycje / ostatnia szansa
10. Wejście na ambicję
11. Operowanie ciszą

Klient powinien sam mentalnie „kupić” produkt i być przekonany o słuszności wyboru.

### TECHNIKA 1: PROWADZIĆ, NIE POPYCHAĆ

Najważniejsze słowo: prośba. Poproś o decyzję wprost.

- Zapraszam do kasy, przygotuję dla Pana zamówienie.
- Skoro wszystko omówiliśmy, to proszę oto zamówienie.
- Jeżeli jest Pani gotowa, przejdźmy do podpisania umowy.

### TECHNIKA 2: BEZPOŚREDNIA PROŚBA O ZAKUP

Analiza potrzeb jest kluczowa — potem wróć do niej przy finalizacji.

### TECHNIKA 3: POWRÓT DO BADANIA POTRZEB

Przypomnij potrzebę i spiąj z ofertą.

### TECHNIKA 4: ALTERNATYWY

Nie pytaj „czy”, tylko „co / kiedy / który”.

- Wolałby Pan biały czy szary?
- Dostawa do domu czy odbiór?
- Karta czy gotówka?
- Ten tydzień czy przyszły?

### TECHNIKA 5: MAŁE KROKI

Zbieraj mniejsze deklaracje, na końcu potwierdź i przejdź do umowy.

### TECHNIKA 6: WYCZERPANIE WĄTPLIWOŚCI

Skoro nie ma więcej pytań — przejdźmy do szczegółów dostawy / umowy.

### TECHNIKA 7: MAŁE DECYZJE

Rozbij dużą decyzję na mniejsze (termin, godzina, akcesoria…).

### TECHNIKA 8: PODSUMOWANIE

Podsumuj ustalenia i zmierzaj do finalizacji.

### TECHNIKA 9: WNIOSKI I PROPOZYCJE

Spokojnie i z wyczuciem przygotuj klienta do decyzji — wtedy zamknięcie staje się naturalne.
`;

/**
 * Legacy długi tekst struktury (fillSampleCallStructureMaterial).
 * Aktywne krótkie ściągi UI (1. i 2. kontakt) — jedno źródło prawdy:
 *   ./przegladPierwszyKontaktData.js
 *   ./przegladDrugiTelefonData.js
 * Re-eksport poniżej tylko dla kompatybilności importów.
 */
export {
  SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT,
  fillSampleCallPrzegladPierwszyKontakt,
} from "./przegladPierwszyKontaktData.js";

/**
 * 2. telefon — krótka ściąga (UI): ./przegladDrugiTelefonData.js
 */
export {
  SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON,
  fillSampleCallPrzegladDrugiTelefon,
} from "./przegladDrugiTelefonData.js";

function fillPrzegladPlaceholders(text, contact) {
  const name = String(contact?.name_first || "").trim() || "Tomaszu";
  const city =
    String(contact?.field_value_18 || contact?.city || "").trim() || "[MIEJSCOWOŚĆ]";
  return String(text || "")
    .replace(/\[IMIĘ\]/g, name)
    .replace(/\[MIEJSCOWOŚĆ\]/g, city);
}

/** Wypełnia placeholdery imieniem i miejscowością z karty kontaktu. */
export function fillSampleCallScript(contact) {
  return fillPrzegladPlaceholders(SAMPLE_CALL_SCRIPT_PRZEGLAD, contact);
}

/** Wypełnia placeholdery w materiale na przyszłość. */
export function fillSampleCallStructureMaterial(contact) {
  const name = String(contact?.name_first || "").trim() || "Tomaszu";
  return SAMPLE_CALL_STRUCTURE_MATERIAL.replace(/\[IMIĘ\]/g, name);
}
