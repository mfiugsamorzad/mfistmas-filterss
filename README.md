# 🎄 MFIstmas filteRSS

Interaktywne „magiczne lustro”, które reaguje na gesty dłoni. Stajesz przed kamerą, widzisz się na ekranie
jak w lustrze i wystarczy jeden gest: zaczyna padać śnieg, nad głową przelatują sanie Mikołaja, na głowie
pojawia się czapka Mikołaja, a w rogu ekranu rozbłyska choinka. Działa to podobnie do filtrów
na Instagramie, z tą różnicą, że efekty uruchamia ruch ręki, a nie przycisk. Jest też tryb QUIZ
z zadaniami matematycznymi, na które odpowiada się, pokazując wynik na palcach.

---

## ⚠️ Dwie wersje aplikacji – wybierz jedną

Aplikacja istnieje w **dwóch niezależnych wersjach**. Mają te same gesty, efekty, quiz, grafiki
i czcionkę. Różnią się tym, **gdzie działają** i **jak się je uruchamia**. Wystarczy jedna z nich.

| | 🌐 **Wersja przeglądarkowa** | 🐍 **Wersja lokalna (Python)** |
|---|---|---|
| **Jak uruchomić** | otwierasz stronę **https://mfiugsamorzad.github.io/mfistmas-filterss/** | instalujesz Pythona i biblioteki, uruchamiasz `python swiateczne_lustro.py` |
| **Instalacja** | żadna | jednorazowo: Python 3.12 + `pip install -r requirements.txt` |
| **Internet** | potrzebny przy otwieraniu strony | potrzebny tylko przy instalacji, potem działa bez internetu |
| **Na czym działa** | laptop, komputer, tablet, telefon (Chrome, Edge, Firefox) | laptop lub komputer (Windows, macOS, Linux) |
| **Kod w repozytorium** | folder **`web/`** | plik **`swiateczne_lustro.py`** i folder **`lustro/`** |
| **Instrukcja** | [🌐 Wersja przeglądarkowa](#-wersja-przeglądarkowa) | [🐍 Wersja lokalna (Python)](#-wersja-lokalna-python) |

**Którą wybrać?** Na szybki start i do pokazania komuś z linku wystarczy **wersja przeglądarkowa**.
Na stoisko z niepewnym internetem lepsza jest **wersja lokalna**: po instalacji działa bez sieci.

### Co jest gdzie w repozytorium

```
mfistmas-filterss/
│
├── web/                     🌐 WERSJA PRZEGLĄDARKOWA (publikowana na GitHub Pages)
│   ├── index.html, style.css     strona i ekran startowy
│   ├── js/                       gesty, efekty, quiz, główna pętla (JavaScript)
│   └── models/                   modele MediaPipe: dłonie i twarz
│
├── swiateczne_lustro.py     🐍 WERSJA LOKALNA – plik, który uruchamiasz
├── lustro/                  🐍 WERSJA LOKALNA – moduły: gesty, twarz, efekty, quiz, napisy
├── requirements.txt         🐍 WERSJA LOKALNA – lista bibliotek do zainstalowania
│
├── grafiki/                 🎨 WSPÓLNE – logo, sanie, czapka, choinka, śnieżynka (PNG)
├── czcionki/                🎨 WSPÓLNE – czcionka DM Sans
│
└── .github/workflows/       🌐 automatyczna publikacja wersji przeglądarkowej
```

Foldery `web/`, `lustro/`, `grafiki/` i `czcionki/` mają własne pliki `README.md` z opisem zawartości.

---

## Po co powstała ta aplikacja?

Aplikacja powstała na **stoisko Wydziałowej Rady Samorządu Studenckiego (RSS) Wydziału Matematyki,
Fizyki i Informatyki Uniwersytetu Gdańskiego** podczas **wydziałowych Mikołajek naukowych** dla uczniów
szkół podstawowych i ponadpodstawowych.

Chcemy pokazać uczniom, że informatyka i matematyka to nie tylko wzory w zeszycie. Każdy może podejść,
pomachać do kamery i od razu zobaczyć, co potrafi komputer, który „widzi”. Przy okazji łatwo
opowiedzieć, jak to działa: komputer znajduje na obrazie dłoń, zamienia ją na 21 punktów i na podstawie
**odległości między tymi punktami** rozpoznaje gest. To zwykła geometria, ta sama, której uczniowie
uczą się w szkole.

## Gesty i efekty

| Gest | Efekt |
|---|---|
| ✊ **Zaciśnięta pięść** | pada śnieg, a u dołu ekranu rośnie zaspa |
| 🖐️ **Otwarta dłoń** (przytrzymana ~0,6 s) lub **machanie** | przez ekran przelatują sanie Mikołaja (kolejne najwcześniej po 3 s) |
| ✌️ **Znak V** | czapka Mikołaja na głowie przez 8 s (można opuścić rękę i pozować) |
| 👍 **Kciuk w górę** | choinka z mrugającymi lampkami w prawym dolnym rogu (5 s) |

Na dole ekranu stale widać cztery kafelki z gestami, więc nie trzeba ich pamiętać. Kafelek gestu,
który komputer właśnie rozpoznał, podświetla się na czerwono. W prawym górnym rogu jest logo aplikacji.

## 🧮 Tryb QUIZ

Quiz włącza się i wyłącza **w trakcie działania aplikacji**: klawiszem **`m`** albo kliknięciem
(na telefonie: dotknięciem) przycisku **„QUIZ”** w lewym górnym rogu ekranu.

- U góry ekranu pojawia się działanie, np. `7 + 1 = ?`. Odpowiada się, **pokazując wynik na palcach**
  jednej albo dwóch rąk (1–10).
- Odpowiedź zatwierdza się, trzymając tę samą liczbę palców przez ok. 1,2 s. Pasek pod pytaniem pokazuje
  postęp. Dobra odpowiedź daje „Brawo!” i fajerwerki, a co 3. dobra odpowiedź także przelot sań. Po złej
  odpowiedzi pojawia się podpowiedź i można spróbować jeszcze raz.
- Co 2 dobre odpowiedzi rośnie poziom: **1** dodawanie → **2** odejmowanie → **3** mnożenie i dzielenie →
  **4** potęgi, pierwiastki i kolejność działań, np. `√49`, `2³ − 3`, `(5 + 7) : 3`.
- W trybie quizu efekty gestów są wstrzymane, żeby pokazywanie odpowiedzi ich nie uruchamiało.
- Palce są liczone tymi samymi regułami co przy rozpoznawaniu gestów. Najpewniej działa to, gdy dłonie
  są całe w kadrze, wnętrzem do kamery, a palce wyraźnie rozsunięte.

## Jak to działa? (w skrócie, do opowiedzenia przy stoisku)

1. **Kamera** wysyła ok. 30 obrazów na sekundę. Każdy obraz jest odbijany poziomo, żeby ekran
   zachowywał się jak lustro.
2. **Sztuczna inteligencja (MediaPipe Hands)** znajduje na obrazie dłonie i zaznacza na każdej
   **21 punktów**: nadgarstek, stawy i czubki palców.
3. **Geometria rozpoznaje gest.** Program mierzy odległości między punktami, na przykład:
   - palec jest **wyprostowany**, gdy jego czubek leży dalej od nadgarstka niż jego środkowy staw;
   - **pięść** to wszystkie palce zgięte i czubki blisko środka dłoni;
   - **znak V** to wyprostowany palec wskazujący i środkowy, rozchylone w literę V.

   Odległości są dzielone przez wielkość dłoni, więc działa to tak samo z bliska i z daleka.
4. **Druga sieć (MediaPipe Face Detection)** znajduje twarz i oczy. Z położenia oczu wynika, gdzie
   jest czoło, jak duża jest głowa i jak bardzo jest przechylona. Dzięki temu czapka siedzi na głowie
   i przechyla się razem z nią. Twarz osoby stojącej dalej jest szukana w **powiększonym wycinku**
   obrazu: obok dłoni pokazującej znak V, a potem wokół ostatniej pozycji głowy.
5. **Efekty** są nakładane na obraz z kamery z uwzględnieniem przezroczystości, tak jak warstwy
   w programie graficznym.

Klawisz `d` włącza **tryb podglądu**: na ekranie widać szkielet dłoni, nazwę rozpoznanego gestu
i prostokąt wokół twarzy. Najlepiej pokazuje on uczniom, co komputer „widzi”.

**Prywatność (obie wersje):** cała analiza obrazu odbywa się **na miejscu**, na komputerze albo
w przeglądarce. Obraz nie jest nigdzie wysyłany ani zapisywany. Jedyny wyjątek to zdjęcie zapisane
ręcznie klawiszem `s`.

---

## 🌐 Wersja przeglądarkowa

**Adres: https://mfiugsamorzad.github.io/mfistmas-filterss/**

1. Otwórz adres w Chrome, Edge lub Firefoksie, na komputerze albo na telefonie.
2. Poczekaj, aż przycisk **Uruchom kamerę** przestanie być wyszarzony. Strona pobiera wtedy modele.
3. Kliknij przycisk i zezwól na dostęp do kamery.
4. `Enter` albo podwójne kliknięcie włącza pełny ekran.

- **Pierwsze otwarcie** pobiera modele MediaPipe (ok. 20 MB). Otwórz stronę przed stoiskiem, przy dobrym
  internecie. Potem przeglądarka trzyma je w pamięci podręcznej.
- **Telefon:** działa w pionie. Kafelki gestów układają się wtedy w siatkę 2×2, a quiz włącza się
  dotknięciem przycisku „QUIZ”.
- **Zdjęcie** (klawisz `s`) zapisuje się jako pobrany plik PNG.

### Zmiany w wersji przeglądarkowej

- **Kod** jest w folderze `web/` (opis plików: `web/README.md`), a grafiki i czcionki we wspólnych
  folderach `grafiki/` i `czcionki/`.
- **Publikacja jest automatyczna:** po każdej zmianie w `web/`, `grafiki/` lub `czcionki/` na gałęzi
  `main` workflow `.github/workflows/pages.yml` publikuje nową wersję strony. Postęp widać w zakładce
  **Actions** na GitHubie, a publikacja trwa zwykle około minuty.
- **Podgląd zmian przed publikacją:** w głównym folderze repozytorium uruchom `python -m http.server 8000`
  i otwórz http://localhost:8000/web/. Samo otwarcie pliku `index.html` nie wystarczy, bo kamera działa
  tylko przez `https://` albo `localhost`.

---

## 🐍 Wersja lokalna (Python)

### 1. Wymagania

- laptop lub komputer z kamerą internetową (wbudowaną lub na USB),
- **Python 3.12** (działa też 3.9–3.11; **nie działa na 3.13 i nowszych**, bo potrzebna wersja
  MediaPipe nie jest dla nich wydana): https://www.python.org/downloads/.
  Na Windows zaznacz przy instalacji **„Add Python to PATH”**.

### 2. Pobranie kodu

```bash
git clone https://github.com/mfiugsamorzad/mfistmas-filterss.git
cd mfistmas-filterss
```

Bez gita: na stronie repozytorium kliknij **Code → Download ZIP** i rozpakuj archiwum.

Aktualizacja do najnowszej wersji, gdy kod był już wcześniej pobrany przez git:

```bash
git pull
```

Grafiki i czcionki są już w repozytorium. Nic nie trzeba dogrywać.

### 3. Instalacja bibliotek (jednorazowo)

W terminalu, w folderze projektu:

**Windows**
```bash
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

**macOS / Linux**
```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 4. Start

Przy każdym kolejnym uruchomieniu najpierw aktywuj środowisko (`.venv\Scripts\activate` na Windows,
`source .venv/bin/activate` na macOS i Linuksie), a potem:

```bash
python swiateczne_lustro.py --fullscreen
```

Bez `--fullscreen` aplikacja otworzy się w zwykłym oknie.

| Opcja | Działanie |
|---|---|
| `--fullscreen` | pełny ekran (polecane na stoisko) |
| `--camera 1` | inna kamera, np. zewnętrzna na USB (domyślnie `0`) |
| `--width 1280 --height 720` | rozdzielczość obrazu z kamery (domyślnie 960×540) |
| `--no-face` | bez wykrywania twarzy (czapka pojawi się wtedy nad palcami) |

---

## Klawisze w trakcie działania

| Klawisz | 🌐 Przeglądarka | 🐍 Python |
|---|---|---|
| `m` | tryb QUIZ (albo przycisk „QUIZ” na ekranie) | tryb QUIZ (albo przycisk „QUIZ” na ekranie) |
| `d` | tryb podglądu: szkielet dłoni, gest, twarze | tryb podglądu: szkielet dłoni, gest, twarze |
| `s` | zapis zdjęcia (pobrany plik PNG) | zapis zdjęcia (plik `lustro_…png` w folderze, z którego uruchomiono aplikację) |
| `g` | girlanda lampek: wł./wył. | girlanda lampek: wł./wył. |
| `f` | wykrywanie twarzy: wł./wył. | wykrywanie twarzy: wł./wył. |
| `Enter` | pełny ekran (też podwójne kliknięcie) | – (pełny ekran: opcja `--fullscreen`) |
| `q` / `Esc` | – (zamknij kartę przeglądarki) | wyjście z aplikacji |

---

## Wskazówki na stoisko

- **Światło:** twarz i dłonie powinny być dobrze oświetlone. Unikaj okna albo lampy za plecami
  osoby stojącej przed kamerą.
- **Odległość:** najlepiej 0,5–2,5 m od kamery. Dłoń powinna być cała w kadrze i skierowana
  wnętrzem do kamery. Rozpoznawanie dłoni działa do ok. 2–3 m, a czapka trzyma się głowy także
  z większej odległości.
- **Kamera:** na wysokości twarzy, najlepiej nad dużym monitorem lub telewizorem, który pokazuje obraz.
- **Duży ekran:** jeśli kafelki i panel quizu są za duże albo za małe, zmień stałą `UI_SCALE`
  (patrz „Rozwiązywanie problemów”).
- **Kilka osób naraz:** czapkę dostaje każda wykryta twarz, a gesty rozpoznawane są z maksymalnie
  dwóch dłoni.
- **Przed otwarciem stoiska:** uruchom aplikację, sprawdź wszystkie 4 gesty i quiz, a w wersji
  przeglądarkowej otwórz stronę wcześniej, żeby pobrała modele.

## Rozwiązywanie problemów

| Problem | Wersja | Rozwiązanie |
|---|---|---|
| Czarny obraz albo brak kamery | obie | Daj dostęp do kamery: w przeglądarce ikona kamery lub kłódki w pasku adresu; w systemie **Windows:** Ustawienia → Prywatność → Kamera, **macOS:** Ustawienia systemowe → Prywatność i ochrona → Kamera. Zamknij Teams, Zoom itp. Sprawdź zasłonkę kamery. |
| Przycisk „Uruchom kamerę” długo wyszarzony | 🌐 | Strona pobiera modele (ok. 20 MB). Sprawdź internet i odśwież stronę. |
| Strona nie pokazuje najnowszych zmian | 🌐 | Odśwież z pominięciem pamięci podręcznej: **Ctrl+Shift+R** (macOS: **Cmd+Shift+R**). |
| „nie można otworzyć kamery” | 🐍 | Spróbuj `--camera 1`. |
| „nie znaleziono mediapipe.solutions” | 🐍 | Zła wersja Pythona: potrzebny jest 3.12, a środowisko trzeba utworzyć od nowa (krok 3). |
| Gest nie jest rozpoznawany | obie | Włącz `d` i zobacz, czy dłoń ma narysowany szkielet. Popraw oświetlenie i pokaż całą dłoń wnętrzem do kamery. |
| Czapka nie trafia na głowę osoby stojącej daleko | obie | Pokaż znak V wyraźnie, z dłonią blisko głowy: twarz z daleka jest szukana obok tej dłoni. Pomaga dobre oświetlenie twarzy. |
| Czapka źle dopasowana | obie | Zmień stałe `HAT_WIDTH_SCALE` (rozmiar), `HAT_FOREHEAD_UP` (wysokość) i `HAT_ANCHOR_UV` / `HAT_ANCHOR` (punkt obrazka, który trafia w czoło) na początku `swiateczne_lustro.py` albo `web/js/main.js`. |
| Ramki (kafelki, panel quizu, logo) za duże lub za małe | obie | Zmień stałą `UI_SCALE` (domyślnie 0,72) na początku `swiateczne_lustro.py` albo `web/js/main.js`. Mniejsza liczba oznacza mniejsze ramki. |
| Aplikacja się zacina | 🐍 | Uruchom z mniejszą rozdzielczością: `--width 640 --height 360`. |
| Aplikacja się zacina | 🌐 | Zamknij inne karty i programy. Na słabszym komputerze lepiej sprawdzi się wersja lokalna. |
| Prostokąt wokół podmienionej grafiki | obie | Nowy PNG nie ma przezroczystego tła (wersja lokalna wypisze `[uwaga]` w konsoli). |

---

## 🎨 Grafiki i czcionki (wspólne dla obu wersji)

Grafiki i czcionki są już w repozytorium i obie wersje korzystają z tych samych plików. Żeby podmienić
grafikę, zapisz nowy plik **pod tą samą nazwą** w odpowiednim folderze. Nazwy muszą być dokładnie
takie: małe litery, bez spacji.

```
grafiki/
├── logo_filterss.png   logo aplikacji (prawy górny róg obrazu, ekran startowy strony)
├── logo_rss.png        logo samorządu (ekran startowy strony: „przygotowane przez”)
├── santa.png           sanie Mikołaja
├── hat.png             czapka Mikołaja
├── tree.png            choinka
└── snowflake.png       śnieżynka
czcionki/
├── DMSans-Regular.ttf
└── DMSans-SemiBold.ttf
```

| Plik | Na co uważać |
|---|---|
| wszystkie `.png` | **przezroczyste tło**, inaczej grafika będzie miała wokół siebie prostokąt; puste marginesy program przytnie sam |
| `santa.png` | sanie zwrócone **w prawo** (lecą od lewej do prawej), kadr podłużny ~3:1 |
| `hat.png` | biały otok przy **dolnej krawędzi** obrazka |
| `tree.png` | choinka ustawiona pionowo; lampki program dorysuje sam |
| `snowflake.png` | śnieżynka w kwadratowym kadrze |
| czcionka | DM Sans z https://fonts.google.com/specimen/DM+Sans (z folderu `static/`) |

Jeśli którejś grafiki zabraknie, obie wersje się uruchomią i narysują własną grafikę zastępczą.

---

## Dla programistów

**Technologie:**
- 🐍 **wersja lokalna:** Python, OpenCV, MediaPipe (Hands, Face Detection), NumPy, Pillow,
- 🌐 **wersja przeglądarkowa:** czysty JavaScript bez budowania, MediaPipe Tasks Vision 0.10.21
  (Hand Landmarker, Face Detector) ładowany z CDN jsDelivr, rysowanie na `<canvas>`.

```
swiateczne_lustro.py   🐍 pętla główna: kamera, MediaPipe, logika wyzwalania efektów, konfiguracja
lustro/                🐍 moduły
├── gesty.py              rozpoznawanie gestów z 21 punktów dłoni, wygładzanie, cooldown
├── twarz.py              wykrywanie twarzy (też z daleka, na wycinkach), pozycja i przechylenie czapki
├── efekty.py             grafika: śnieg, sanie, czapka, choinka, iskry, girlanda, logo, pasek gestów
├── quiz.py               tryb QUIZ: pytania, liczenie palców, ocena odpowiedzi, panel i przełącznik
└── tekst.py              napisy czcionką DM Sans (Pillow → NumPy/OpenCV)
web/                   🌐 to samo w przeglądarce
├── js/main.js            kamera, MediaPipe, wykrywanie twarzy na wycinkach, pętla główna, konfiguracja
├── js/gesty.js           = lustro/gesty.py
├── js/efekty.js          = lustro/efekty.py
├── js/quiz.js            = lustro/quiz.py
└── models/               modele MediaPipe
```

- **Obie wersje mają tę samą logikę.** Pliki w `web/js/` to przeniesiony 1:1 kod z `lustro/`, z tymi
  samymi progami i stałymi. Zmianę zachowania wprowadzaj w obu miejscach.
- **Stabilność gestów:** gest liczy się dopiero, gdy pojawi się w co najmniej 60% z ostatnich 6 klatek.
  Sanie mają 3 s przerwy między wywołaniami, choinka 2 s.
- **Wydajność:** lżejszy model dłoni, mieszanie przezroczystości tylko w obszarze grafiki, pamięć
  podręczna przeskalowanych grafik i gotowych napisów. Efekty zajmują ok. 10 ms na klatkę.
- **Konfiguracja** (czasy efektów, cooldowny, dopasowanie czapki, `UI_SCALE`) jest w stałych na początku
  `swiateczne_lustro.py` i `web/js/main.js`. Każda ma komentarz.
- Szczegółowe komentarze o rozpoznawaniu gestów są w `lustro/gesty.py`, a o wykrywaniu twarzy
  z daleka w `lustro/twarz.py`.
