# Changelog

Wszystkie istotne zmiany w projekcie Kopertly są opisane w tym pliku.

Format oparty na [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/),
a numeracja wersji na [Semantic Versioning](https://semver.org/lang/pl/).

## [Unreleased]

## [0.2.0] - 2026-12-16

### Added

- Projekt frontendu w Vue 3 (Vite, TypeScript, Vue Router, Pinia, Vitest, ESLint, Prettier).
- CORS w API, żeby frontend mógł wołać backend z przeglądarki (`KOPERTLY_CORS_ORIGINS`). Domyślnie wpuszczany jest `localhost` na dowolnym porcie (`KOPERTLY_CORS_ORIGIN_REGEX`).
- Klient API we frontendzie: typy, funkcje dla kategorii, wydatków i budżetu, jednolity błąd `ApiError`.
- Układ aplikacji z zakładkami Budget, Expenses i Settings (Vue Router), jasny i ciemny motyw. Interfejs jest po angielsku.
- Zarządzanie kategoriami w Settings: lista, dodawanie, edycja nazwy i koloru, usuwanie z przeniesieniem wydatków do innej kategorii.
- Lista wydatków w Expenses: wybór miesiąca, filtr kategorii i suma za miesiąc. Kwoty w polskim zapisie, np. „1 234,50 zł”.
- Formularz dodawania wydatku: kwota (także z przecinkiem), data, kategoria, sklep i opis.
- Edycja i usuwanie wydatków z listy (usuwanie z potwierdzeniem).
- Wykres kołowy wydatków miesiąca według kategorii (Chart.js) z legendą: udział procentowy i kwota.
- Planer budżetu w Budget: przychód i kwota na każdą kopertę, podsumowanie „zaplanowano / zostało do rozplanowania”, kopiowanie planu z poprzedniego miesiąca, usuwanie planu.
- Plan vs wykonanie w Budget: paski postępu dla każdej koperty, ile zostało lub o ile przekroczono plan, wydatki w kopertach bez planu.
- Import arkusza w Settings: podgląd wierszy z podpowiedziami, wybór celu dla każdego wiersza (nowa lub istniejąca kategoria, przychód, pominięcie), podsumowanie i wynik importu.

### Changed

- Komunikaty błędów i ostrzeżenia API są po angielsku, tak jak interfejs. Opis importowanych wydatków zaczyna się teraz od „Imported from spreadsheet: ”.

## [0.1.0] - 2026-11-25

### Added

- README z opisem aplikacji i `.gitignore`
- Zasady wersjonowania i ten plik CHANGELOG
- Backend: projekt FastAPI zarządzany przez uv, endpoint `GET /health`
- Backend: konfiguracja przez pydantic-settings (plik `.env`, zmienne `KOPERTLY_*`)
- Backend: połączenie z bazą SQLite przez SQLModel; `GET /health` sprawdza też bazę
- Backend: model `Category` (koperta): unikalna nazwa i kolor HEX
- Backend: endpointy `/categories` (tworzenie, lista, podgląd, edycja, usuwanie)
- Backend: model `Expense` (kwota, data, kategoria, sklep, opis); włączone klucze obce w SQLite
- Backend: usunięcie kategorii z wydatkami zwraca 409 zamiast błędu serwera
- Backend: `POST /expenses` i `GET /expenses` z filtrami `month` (RRRR-MM) i `category_id`
- Backend: podgląd, edycja i usuwanie wydatku (`GET`, `PATCH`, `DELETE /expenses/{id}`)
- Backend: testy API w pytest (osobna baza w pamięci)
- Backend: modele `MonthlyBudget` (miesiąc, przychód) i `BudgetAllocation` (kwota planu na kategorię)
- Backend: `DELETE /categories/{id}?move_to={id}` przenosi wydatki i kwoty planu do innej kategorii przed usunięciem
- Backend: endpointy `/budgets/{month}` (odczyt, zapis całego planu, usuwanie) i `POST /budgets/{month}/copy-previous`
- Backend: `GET /budgets/{month}/summary`, czyli porównanie planu z wydatkami dla każdej koperty
- Backend: odczyt miesięcznych sum z arkusza .xlsx (arkusz na rok, kolumny to miesiące)
- Backend: `POST /imports/spreadsheet/preview`, czyli podgląd importu arkusza z propozycją przypisania wierszy
- Backend: `POST /imports/spreadsheet`, czyli import miesięcznych sum jako wydatków i przychodów; ponowny import nie dubluje danych
- Backend: linter i formatowanie kodu (ruff)
- Automatyczne tworzenie tagu i GitHub Release po zmianie wersji na `main`

[Unreleased]: https://github.com/kacperborkowski/kopertly/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/kacperborkowski/kopertly/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/kacperborkowski/kopertly/releases/tag/v0.1.0
