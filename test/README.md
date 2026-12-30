# rcp-front-nuxt · testy Vitest

Node 24.24.0, npm 11.21.3 i Vitest 5.1.2. Pliki w test/unit obejmują testy jednostkowe, w test/integration współpracę modułów. W test/setup znajduje się konfiguracja startowa. Pełny przebieg wykonuj na kopii roboczej z odizolowanymi usługami i danymi syntetycznymi. Nie używaj plików .env aplikacji ani danych rzeczywistych.

| Polecenie | Zakres |
|---|---|
| `npm run test:unit` | Same jednostki bez bazy |
| `npm run test:integration` | Integracje wewnątrz tego projektu |
| `npm test` | Jednostki i lokalne integracje |
| `npm run test:coverage` | Ten sam zestaw z V8, także przy błędach |
| `npm run test:pair` | Klient i API przez prawdziwe HTTP, bez przeglądarki |
| `npm run test:e2e` | Chromium uruchamiane przez Playwright Core wewnątrz Vitest |

Testy lokalne interfejsu korzystają z atrap transportu, komponentów i usług. Część wywołuje bezpośrednio logikę komponentu. Testy par oraz Chromium wymagają osobno zbudowanego backendu, bazy i syntetycznych sesji. Wspólne dane są w test/fixtures, logowanie i przeglądarka w test/helpers. Pliki test/e2e są zbierane tylko w trybie e2e.

Serwer testowy backendu działa na 127.0.0.1:4000, test/setup/web.mjs na 127.0.0.1:5000. Dla każdej próby należy przygotować prywatny kontener bez sieci zewnętrznej. CHROMIUM_PATH może wskazywać zainstalowany chromium-headless-shell. Testy par i Chromium nie powiększają wyniku V8 z npm run test:coverage.

SSR Nuxt uruchomiono na 127.0.0.1:3020 z lokalną bazą adresową API. Offline dostarczono Lato Regular z @fontsource/lato 6.0.1 do kontenera builda. Plik fontu nie jest częścią zmian Git.

## Odtworzenie w przygotowanym labie

W katalogu nadrzędnym kopii znajdują się instrukcja README.md i pomocnicze skrypty infrastruktury VM. Nie wchodzą do kodu aplikacji. Polecenia npm nie tworzą kontenerów ani nie inicjują baz na własną rękę. Brak spełnionych warunków środowiskowych jest błędem konfiguracji. Nie należy zamieniać go na zaliczony lub pominięty test.

Pliki testów, konfiguracja Vitest i zależności deweloperskie służą wyłącznie do weryfikacji. Nie kopiuj katalogów test, coverage, node_modules ani wyników diagnostyki do działającej aplikacji.
