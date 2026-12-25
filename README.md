# 🇵🇱 ⇄ 🇳🇴 ⇄ 🇬🇧 Tłumacz (styl czatu Gemini „Tłumacz”)

Mobilna aplikacja **PWA na iPhone'a (iPhone 18 Pro / iOS)** odwzorowująca dokładny styl Twojego czatu **„Tłumacz”** na modelu **Gemini Helium** — bardzo naturalne, żywe tłumaczenia bez sztywnych kalek, z zachowaniem emocji, humoru i emoji, zaprojektowane pod błyskawiczne kopiowanie i wklejanie.

---

## ✨ Co potrafi aplikacja?

1. **Styl Twojego czatu „Tłumacz” (Gemini Helium)**:
   - Automatycznie rozpoznaje, czy piszesz po **polsku**, **norwesku (Bokmål)** czy **angielsku**, i od razu zwraca **dwa pozostałe języki** (np. wpisujesz po polsku → dostajesz kartę **Norweski** i pod nią **Angielski**).
   - Tłumaczy naturalnie (sens, ciepło wypowiedzi, idiomy), po cichu poprawia literówki i interpunkcję oraz zachowuje emoji (`😍`, `🎄`) w odpowiednich miejscach.
2. **Kopiowanie czystego tekstu 1 stuknięciem**:
   - Przycisk **„Kopiuj NO” / „Kopiuj EN” / „Kopiuj PL”** (oraz samo stuknięcie w tekst) kopiuje **wyłącznie czyste zdanie gotowe do wklejenia** w SMS / iMessage / WhatsApp / Messenger / Mail — bez nagłówków typu `Norweski:` i bez nawiasów z komentarzami.
   - Ewentualne wskazówki przy wieloznacznościach (np. *persille* vs *persillerot*) pokazują się w osobnej ramce pod spodem wraz z osobnym przyciskiem **„Kopiuj wariant”**.
   - Przycisk **Udostępnij** otwiera natywne menu wysyłania iOS, a ikona głośnika odczytuje wymowę po norwesku/angielsku/polsku.
3. **Doprecyzowanie jak w czacie Gemini**:
   - Pod wynikiem masz pole *„Popraw jak w czacie (np. bardziej oficjalnie, liczba pojedyncza)”* korzystające z kontekstu rozmowy (`previous_interaction_id` w Gemini Interactions API).
   - Szybkie przełączniki tonu: **✨ Naturalny**, **💼 Praca / Oficjalny**, **💬 Luźny SMS**.
4. **Pełna historia tłumaczeń + Ulubione ★**:
   - Zapisywana lokalnie w pamięci iPhone'a (działa również offline).
   - Błyskawiczna wyszukiwarka po polsku, norwesku i angielsku, oznaczanie ulubionych zwrotów `★` oraz eksport/import kopii zapasowej JSON.

---

## 🌐 Bezpośredni adres aplikacji (iPhone 18 Pro):

👉 **[https://bdfphoto.github.io/tlumacz/](https://bdfphoto.github.io/tlumacz/)**

---

## 📱 Jak uruchomić i dodać na ekran główny iPhone'a 18 Pro?

1. Otwórz na iPhonie w **Safari** link: **https://bdfphoto.github.io/tlumacz/**
2. Stuknij na dole ikonę **Udostępnij** (`⎋`) → wybierz **„Do ekranu początkowego”** (*Add to Home Screen*) → **Dodaj**.
3. Otwórz aplikację **Tłumacz** z pulpitu iPhone'a, stuknij ikonę koła zębatego ⚙️ w prawym górnym rogu i wklej swój klucz z [Google AI Studio](https://aistudio.google.com/apikey) (klucz zapisuje się wyłącznie lokalnie w Twoim telefonie).

---

## 💻 Uruchomienie lokalne (np. podgląd na Macu / w sieci Wi-Fi)

```bash
cd /Users/bdf_photo/.gemini/antigravity/scratch/tlumacz-pl-no-en
python3 -m http.server 8090
```
