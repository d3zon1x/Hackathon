# CommerceHub – AI asystent zarządzania stanami magazynowymi

> Projekt zaliczeniowy z przedmiotu **„Tworzenie stron internetowych”**

System typu **full‑stack** (backend + frontend) integrujący się ze sklepem **Shopify**. 
Aplikacja pobiera dane o produktach, zamówieniach i stanach magazynowych, przetwarza je w **pipeline ETL + ML**, a następnie prezentuje sprzedawcy **rekomendacje oparte na danych** (stockouty, nadwyżki, trendy, sezonowość).

---

## 👨‍💻 Zespół

**Backend**
- Dmytro Shostak – 56108  
- Kostiantyn Kovalchuk – 56032

**Frontend**
- Andrii Derypapa – 56180  
- Rostyslav Bohomolov – 55977

---

## 🎯 Główna idea projektu

Sklepy e‑commerce mają problem z:
- częstymi **brakami towaru (stockout)**,
- **nadmiernymi stanami magazynowymi**, które blokują gotówkę,
- podejmowaniem decyzji „na czuja”, bez analizy danych,
- brakiem jednego miejsca, gdzie widać pełny obraz.

**CommerceHub** rozwiązuje ten problem przez:

1. **Automatyczny import danych z Shopify** – produkty, zamówienia, stany magazynowe.
2. **Pipeline ETL + Machine Learning** – obliczanie prędkości sprzedaży, trendów, anomalii, sezonowości.
3. **Silnik rekomendacji** – generuje konkretne akcje, np.:
   - „Za 5 dni skończy się produkt X – zamów min. 30 sztuk”.
   - „Produkt Y praktycznie się nie sprzedaje – rozważ promocję / bundling”.
4. **Personalizację dzięki pamiętaniu decyzji użytkownika** – 
   - odrzucone rekomendacje nie są bezmyślnie powtarzane, 
   - system stara się zaproponować **alternatywne strategie**.
5. **Dashboard webowy** – wygodny interfejs do podglądu danych, rekomendacji i zarządzania integracją z Shopify.

---

## 🏗 Struktura repozytorium

Repozytorium składa się z dwóch głównych części:

- `hackathon-api/` – backend (FastAPI + ML + integracja Shopify)
- `hackathon-web/` – frontend (React + Vite + Tailwind)

### Backend – `hackathon-api/`

Najważniejsze katalogi:

- `main.py` – główny plik FastAPI (rejestracja routerów, CORS, lifecycle, healthcheck).
- `config.py` – konfiguracja aplikacji, odczyt zmiennych środowiskowych (m.in. CORS, ustawienia Shopify).
- `db/` + `database.py` – konfiguracja SQLAlchemy, połączenie z bazą (SQLite), `SessionLocal`.
- `models/` – warstwa ORM:
  - `catalog.py` – produkty, stany magazynowe, snapshoty,
  - `finance.py` – dane finansowe (zamówienia, płatności),
  - `preference.py` – preferencje użytkownika (m.in. odrzucone rekomendacje),
  - `recommendation.py` – zapisane rekomendacje,
  - `user.py` – użytkownicy systemu.
- `api/`
  - `routes/auth.py` – logowanie/rejestracja, JWT, autoryzacja,
  - `routes/shopify.py` – endpointy do konfiguracji integracji, webhooki, test połączenia,
  - `shopify/` – klient GraphQL + zapytania + utilsy do pobierania danych z Shopify (`client.py`, `queries.py`, `utils.py`).
- `app/`
  - `ml/` – logika data science / ML:
    - `feature_engineering.py` – obliczanie metryk (velocity, stock‑to‑sales, itp.),
    - `anomaly_detection.py` – wykrywanie trendów / slow‑moverów,
    - `forecasting.py` – prognozowanie popytu / stockoutów,
    - `models.py` – wewnętrzne modele Pydantic, typu `StockMetrics`, `TrendSignal`, `Recommendation`,
    - `recommendation_engine.py` – główny silnik rekomendacji (łączenie feature engineering, forecastingu, preferencji użytkownika).
  - `services/` – warstwa serwisów (logika biznesowa):
    - `shopify_sync_service.py` – synchronizacja danych z Shopify → baza lokalna,
    - `shopify_settings_service.py` – zarządzanie ustawieniami integracji (shop URL, token, API version),
    - `inventory_service.py`, `order_service.py` – operacje na katalogu i zamówieniach,
    - `recommendation_service.py` – udostępnianie rekomendacji przez API,
    - `preference_learning_service.py` – uczenie preferencji użytkownika na podstawie odrzuconych rekomendacji,
    - `event_publisher.py` – publikacja zdarzeń do warstwy realtime.
  - `tasks/scheduled.py` – planowane zadania (np. okresowa synchronizacja Shopify).
  - `websocket/` – obsługa WebSocket/SSE, autoryzacja i zarządzanie połączeniami.
  - `utils/webhook_verification.py` – weryfikacja podpisów HMAC z webhooków Shopify.
- `data/`
  - `hackathon.db` – lokalna baza danych SQLite,
  - `shopify_settings.json` – zapis konfiguracji sklepu Shopify.
- `tests/`
  - `test_recommendation_engine.py` – testy jednostkowe silnika rekomendacji,
  - `test_shopify_queries.py` – testy integracji z API Shopify.

### Frontend – `hackathon-web/`

- `src/main.jsx` – punkt wejścia, konfiguracja React Routera.
- `src/App.jsx` – definicja tras aplikacji, lazy loading stron, `RequireAuth` i layout.
- `src/pages/`
  - `Home.jsx` – strona lądowania,
  - `Login.jsx`, `Register.jsx` – logowanie/rejestracja,
  - `Dashboard.jsx` – główny dashboard z wykresami i KPI,
  - `Products.jsx` – lista produktów + stany,
  - `Orders.jsx` – lista zamówień,
  - `MLSuggestions.jsx` – ekran z rekomendacjami AI (wyniki silnika ML),
  - `Management.jsx`, `Settings.jsx`, `Export.jsx`, `NotFound.jsx` – dodatkowe ekrany.
- `src/components/`
  - `layout/DashboardLayout.jsx` – wspólny layout panelu,
  - `charts/InventoryStockChart.jsx`, `charts/RevenueTrendChart.jsx`, `charts/OrderStatusChart.jsx` – wizualizacja danych,
  - `LoadingSpinner`, `LogoLoader` – obsługa globalnego stanu ładowania,
  - `ErrorBoundary.jsx`, `UpdateIndicator.jsx`, `RefreshButton.jsx` – UX i obsługa błędów.
- `src/api/`
  - `client.js` – instancja Axios z bazowym URL API,
  - `auth.js` – logowanie/rejestracja, tokeny,
  - `services/` – serwisy do komunikacji z backendem: 
    - `dashboardService.js`, `productService.js`, `orderService.js`, `analyticsService.js`, `recommendationService.js`, `shopifySettingsService.js`.
- `src/adapters/`
  - `productAdapter.js`, `orderAdapter.js` – mapowanie surowych danych z API na format używany przez komponenty.
- `src/styles/`, `src/assets/` – style (Tailwind, custom CSS) i grafiki (np. ikony technologii).

---

## 🧬 Tech stack

### Backend
- **Język:** Python 3.12+
- **Framework webowy:** FastAPI (ASGI, oparty na Starlette)
- **Serwer:** Uvicorn
- **HTTP client:** `httpx` (integracja z Shopify GraphQL/REST)
- **Baza danych:** SQLite (SQLAlchemy 2.x ORM)
- **Modele danych/konfiguracja:** Pydantic v2
- **Autoryzacja:** JWT (`python-jose`, `passlib[bcrypt]`, `python-multipart`)
- **Background jobs:** APScheduler
- **ML / Data Science:**
  - NumPy, Pandas – przetwarzanie danych,
  - scikit-learn – m.in. `IsolationForest` do wykrywania anomalii,
  - statsmodels – prognozowanie szeregów czasowych (np. ARIMA),
  - niestandardowe klasy `FeatureEngineer`, `TrendDetector`, `DemandForecaster`, `RecommendationEngine`.
- **Inne:** websockets, SSE/WebSocket, pytest/pytest-asyncio.

### Frontend
- **Język:** JavaScript (ESNext)
- **Framework:** React 18 (SPA)
- **Bundler:** Vite
- **Routing:** React Router DOM
- **Stylowanie:** Tailwind CSS + własne komponenty CSS
- **HTTP:** Axios
- **Zarządzanie danymi / cache:** @tanstack/react-query (+ Devtools)
- **Wykresy:** Recharts
- **Ikony:** lucide-react

---

## 🔄 Pipeline ETL + ML (jak płyną dane)

Poniżej pełny przepływ danych od Shopify do panelu użytkownika.

### 1. Extract – pobieranie danych

Za pobieranie danych ze sklepu Shopify odpowiadają:
- `api/shopify/client.py` – klient GraphQL (konfiguracja URL, token, API version),
- `api/shopify/queries.py` – zestaw zapytań GraphQL do pobierania:
  - produktów (id, SKU, nazwa, typ, tagi, cena),
  - zamówień (line items, kwoty, waluta, statusy),
  - stanów magazynowych (inventory levels, lokalizacje).
- `api/shopify/utils.py` + `fetch_all_pages` – iterowanie po stronach (paginacja kursorem) aż do pobrania całych danych.

Proces uruchamiany jest z poziomu:
- `app/services/shopify_sync_service.py` – metody `sync_products`, `sync_orders`, `sync_inventory`,
- oraz akcji z UI (np. przycisk „Sync now”) lub automatycznie przy starcie serwera (w `main.py` – jeśli są skonfigurowane ustawienia sklepu).

### 2. Transform – przetwarzanie / feature engineering

Surowe dane są transformowane do postaci użytecznej dla ML i rekomendacji:

- `app/ml/feature_engineering.py`:
  - `calculate_sales_velocity(sku)` – oblicza średnią dzienną sprzedaż w ostatnich 7 i 30 dniach, odchylenie, trend,
  - `calculate_stock_metrics(sku)` – łączy dane o sprzedaży + stanach magazynowych w strukturę `StockMetrics`:
    - `current_stock`, `safety_stock`, `lead_time_days`,
    - `avg_daily_sales_7d`, `avg_daily_sales_30d`,
    - `days_until_stockout`, `holding_cost_per_day`,
  - `build_trend_signal(sku)` – buduje `TrendSignal` z informacją o trendzie, slow‑moverach, dniach od ostatniej sprzedaży.

- `app/ml/anomaly_detection.py`:
  - **TrendDetector** używa m.in. `IsolationForest` i reguł progowych,
  - wykrywa **trending products** (dynamiczny wzrost sprzedaży),
  - wykrywa **slow movers** (mała sprzedaż, duży stan magazynowy, długi czas bez sprzedaży).

- `app/ml/forecasting.py`:
  - **DemandForecaster** – prognozuje przyszłe zapotrzebowanie na podstawie historii,
  - może wykorzystywać modele ARIMA / klasyczne modele szeregów czasowych,
  - przewiduje m.in. **dni do wyczerpania stanu** (stockout) oraz sezonowe skoki popytu.

### 3. Load – zapis do bazy

W `app/services/shopify_sync_service.py`:

- `_upsert_product` – aktualizuje lub tworzy rekord w `models.catalog.Product`,
- `_upsert_order` – zapisuje zamówienia i `OrderItem`,
- `_upsert_inventory_snapshot` – tworzy `InventorySnapshot` (historyczne snapshoty stanu magazynowego),
- `_update_product_stock` – utrzymuje `Product.current_stock` na poziomie bieżącym.

W efekcie baza SQLite (`data/hackathon.db`) zawiera:
- normalizowane tabele produktów, zamówień, pozycji, snapshotów,
- dane gotowe do szybkiego odpytywania przez ML i API.

### 4. ML + rekomendacje

W `app/ml/recommendation_engine.py` – klasa `RecommendationEngine`:

1. Łączy:
   - `FeatureEngineer`,
   - `DemandForecaster`,
   - `TrendDetector`,
   - `PreferenceLearningService` (z `app/services/preference_learning_service.py`).
2. Dla każdego produktu generuje potencjalne rekomendacje:
   - **URGENT_RESTOCK** – pilne uzupełnienie stanów (wyliczane m.in. z `days_until_stockout` i prognozy popytu),
   - **TRENDING** – produkt szybko rosnący (wzrost 7d vs 30d),
   - **SLOW_MOVER** – produkt zalegający na magazynie,
   - **SEASONAL** – spodziewany wzrost sezonowy,
   - **OPPORTUNITY / OPTIMIZATION** – produkty o dobrej sprzedaży, gdzie warto zwiększyć stan,
   - **NEW_PRODUCT** – nowości bez historii sprzedaży,
   - **LOW_STOCK_ALERT** – ogólne ostrzeżenia o niskim stanie.
3. Korzysta z preferencji użytkownika:
   - sprawdza listę wcześniej odrzuconych rekomendacji (`get_excluded_recommendations`),
   - dla odrzuconych typów próbuje wygenerować **alternatywną rekomendację** (`_try_alternative`).
4. Sortuje wyniki wg priorytetu (`RecommendationPriority`) i `confidence`.

Wyniki są zwracane jako lista `Recommendation` i udostępniane przez endpointy API (np. w routerze rekomendacji z `app/api/routes/recommendations.py`) i wykorzystywane w UI na stronie `MLSuggestions`.

### 5. Serwowanie i realtime

- FastAPI wystawia endpointy REST (np. `/api/v1/...`) oraz WebSocket/SSE.
- `app/tasks/scheduled.py` uruchamia background joby, które co jakiś czas synchronizują dane i odświeżają rekomendacje.
- Webhooki Shopify są weryfikowane w `app/utils/webhook_verification.py`, a następnie przetwarzane i publikowane jako zdarzenia do systemu (np. odświeżenia dashboardu).
- Frontend subskrybuje API i – zależnie od implementacji – może odświeżać dane w reakcji na zdarzenia (np. odświeżenie zakładki z rekomendacjami).

---

## ▶️ Jak uruchomić projekt lokalnie

### 1. Backend – `hackathon-api/`

#### Wymagania
- Python **3.12+**
- Wirtualne środowisko (np. `venv`)
- Dostęp do sklepu Shopify (testowego lub produkcyjnego) oraz **Private App / Custom App** z tokenem API

#### Instalacja i start (macOS / Linux, shell: zsh)

```bash
cd hackathon-api

python -m venv .venv
source .venv/bin/activate

pip install --upgrade pip
pip install -r requirements.txt

# uruchomienie serwera deweloperskiego
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Aplikacja backendowa będzie dostępna pod adresem:  
http://localhost:8000

Dokumentacja OpenAPI (Swagger UI) – zazwyczaj pod:  
http://localhost:8000/docs

#### Konfiguracja Shopify

1. Utwórz aplikację prywatną / customową w panelu Shopify.
2. Odczytaj:
   - `SHOP_URL` – np. `twoj-sklep.myshopify.com`,
   - `SHOPIFY_ACCESS_TOKEN` – token dostępu,
   - `SHOPIFY_API_VERSION` – np. `2024-04`.
3. Skonfiguruj backend:
   - albo przez plik `.env` w katalogu `hackathon-api/`,
   - albo przez endpoint konfiguracyjny (z poziomu panelu frontendowego, który zapisze dane do `shopify_settings.json`).

Przykładowy `.env` (jeśli używany):

```env
SHOP_URL=twoj-sklep.myshopify.com
SHOPIFY_ACCESS_TOKEN=sekretny_token
SHOPIFY_API_VERSION=2024-04
CORS_ORIGINS=["http://localhost:5173"]
```

Po poprawnej konfiguracji i restarcie aplikacji:
- przy starcie (`lifespan` w `main.py`) wykona się **początkowa synchronizacja** produktów, zamówień i stanów magazynowych,
- można odpalić testy:

```bash
pytest -q
```

### 2. Frontend – `hackathon-web/`

#### Wymagania
- Node.js (zalecana wersja 18+)
- npm lub pnpm/yarn (poniżej używamy npm)

#### Instalacja i start

```bash
cd hackathon-web

npm install

# środowisko deweloperskie Vite
npm run dev
```

Domyślnie aplikacja frontendowa dostępna będzie pod adresem:  
http://localhost:5173

Front komunikuje się z backendem pod adresem `http://localhost:8000` (konfiguracja w `src/api/client.js` – baza URL, ewentualne proxy).

#### Typowy flow w aplikacji

1. Wejdź na `http://localhost:5173`.
2. Zarejestruj nowe konto lub zaloguj się.
3. Skonfiguruj Shopify (zakładka **Settings** / **Integrations**): podaj `shop_url`, `access_token`, `api_version`.
4. Wykonaj synchronizację danych (np. przycisk „Sync now”).
5. Przejdź do zakładki **Dashboard** – zobaczysz sprzedaż, stany i podstawowe KPI.
6. Przejdź do **ML Suggestions** – zobaczysz wygenerowane rekomendacje:
   - pilne restocki,
   - slow-movers,
   - trendy,
   - sugestie optymalizacyjne.
7. Odrzucaj rekomendacje, które Ci nie pasują – system będzie się uczył Twoich preferencji i nie będzie ich powtarzał w identycznej formie.

---

## ✅ Podsumowanie – co pokazuje projekt w kontekście przedmiotu

- **Tworzenie stron internetowych (full stack):**
  - nowoczesny frontend SPA (React + Vite + Tailwind),
  - backend REST/real‑time (FastAPI + WebSocket/SSE),
  - integracja z zewnętrznym API (Shopify GraphQL/REST),
  - bezpieczeństwo (JWT, weryfikacja webhooków, CORS),
  - warstwa bazy danych, ORM, testy jednostkowe.
- **Zaawansowana logika biznesowa i ML:**
  - pipeline ETL (Extract–Transform–Load),
  - feature engineering, anomaly detection, forecasting,
  - silnik rekomendacji uczący się preferencji użytkownika.

Projekt demonstruje nie tylko klasyczny CRUD, ale również **podejmowanie decyzji na podstawie danych**, co jest kluczowe we współczesnych aplikacjach webowych dla e‑commerce.
