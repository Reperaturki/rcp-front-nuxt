# Testy · rcp-front-nuxt

## Windows i Docker Desktop

Potrzebujesz Node.js 24 z npm, uruchomionego Docker Desktop w trybie kontenerów Linux oraz Docker Compose v2 lub nowszego. Uruchom polecenia w PowerShellu w katalogu z package.json. Nie trzeba instalować zależności na Windowsie ani przygotowywać lokalnej bazy. Pierwsze budowanie pobiera obrazy i pakiety. Kolejne korzystają z cache Dockera.

Do pełnego przebiegu pobierz **obie** części aplikacji z gałęzi `codex/vitest`. Domyślny układ katalogów wygląda tak

```text
GitHub/
├── rcp-back-node/
└── rcp-front-nuxt/
```

Z dowolnej części uruchom

```powershell
npm run test:all
```

Runner używa bieżących plików obu repozytoriów, także niezacommitowanych. Nie pobiera zmian z Git. Jeśli drugi katalog ma inną nazwę lub lokalizację, wskaż go w tej sesji PowerShella

```powershell
$env:TEST_BACKEND_DIR = 'D:\Moje projekty\rcp-back-node'
npm run test:all
```

## Wybór testów

| Polecenie | Zakres |
|---|---|
| `npm test` | Jednostki i integracje tylko tego repozytorium |
| `npm run test:unit` | test/unit |
| `npm run test:integration` | test/integration bez scenariuszy pary |
| `npm run test:coverage` | Zakres npm test z raportem V8 w coverage/coverage-final.json |
| `npm run test:pair` | Prawdziwy klient HTTP frontendu i skompilowany backend |
| `npm run test:e2e` | Chromium przez Playwright Core i działająca aplikacja |
| `npm run test:all` | Backend, frontend, para HTTP i Chromium, każdy etap raz |

Trzy ostatnie polecenia wymagają obu katalogów. Pozostałe działają z jednym. Przykład zawężenia testów po zmianie kodu

```powershell
npm run test:integration -- correction-recovery.test.mjs
```

Przy błędach sprawdź nazwę etapu, ścieżkę i asercję w wyjściu Vitest. W pełnym przebiegu błędy testów nie zatrzymują pozostałych etapów. Kod wyjścia 1 oznacza, że co najmniej jeden etap nie przeszedł. Brak podsumowania Vitest dla etapu może oznaczać problem z Dockerem, instalacją lub rozruchem. Sprawdź `docker info`, `docker compose version` i dostęp do rejestru. W zestawie są celowo zachowane przypadki regresji, dla których kod aplikacji nie spełnia oczekiwań.

## Izolacja

Każdy etap ma własną, losową nazwę projektu Compose widoczną w terminalu. Runner buduje obrazy ze źródeł i pliku blokady. Nie montuje katalogów roboczych ani hostowego node_modules. Pliki .env i .npmrc są wykluczone. Kod testów działa jako użytkownik node. Kontenery współdzielą wyłącznie izolowany interfejs loopback odpowiedniego etapu, bez publikacji portów. Usługi zewnętrzne i sprzęt są zastąpione atrapami lub poza zakresem.

Testy bazodanowe oraz testy pary i Chromium korzystają z własnego PostgreSQL 16 i Redisa 7 w pamięci. Prisma db push tworzy schemat w pustej bazie. To nie jest test migracji. Serwer testowy tworzy syntetyczne konta, a klient pobiera je z tymczasowego wolumenu sesji. Po zakończeniu runner usuwa własne kontenery i wolumeny, również po błędnych asercjach. Po twardym przerwaniu sprawdź w Docker Desktop dokładny projekt o nazwie vitest-… z terminala. Nie usuwaj zasobów innych projektów.

Testy komponentów używają Vue i jsdom, a scenariusze przeglądarkowe uruchamiają SSR Nuxt. Lato Regular jest instalowany wyłącznie w obrazie testowym. Raport V8 nie obejmuje procesów SSR ani Chromium.

Konfiguracja compose.test.yaml i test/docker służy wyłącznie do testów. Nie uruchamiaj jej jako środowiska produkcyjnego.
