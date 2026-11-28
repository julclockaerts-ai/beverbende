# Beverbende · Het scorebord

Een Nederlandstalige iPhone-webapp voor 2–6 spelers en 6 rondes. Eigen beverillustraties, calculatorinvoer, lokale opslag, eindranking en gedeelde beste/slechtste individuele rondes. De laagste score wint. Geen accounts voor spelers, externe bibliotheken, analytics, betaalde API's of buildstap.

## Lokaal openen

Open deze map in VS Code. Voer in de terminal uit:

```sh
npm start
```

Open http://127.0.0.1:4173. Node.js 20 of nieuwer is alleen nodig voor deze lokale preview en de tests. `npm install` is niet nodig. Open `index.html` niet rechtstreeks als bestand: ES-modules en de offlinefunctie vereisen HTTP of HTTPS.

Alternatief zonder Node: `python3 -m http.server 4173 --directory public`.

## GitHub en gratis Cloudflare Pages

1. Maak op https://github.com/new een repository `beverbende`, eventueel privé. Publiceer **alleen deze map**, niet de bovenliggende map met andere projecten.
2. In VS Code: open deze map → Source Control → Initialize Repository → commit de bestanden → Publish Branch → kies je eigen GitHub-account en repository. Als je nog geen repository maakte, kun je vanuit VS Code rechtstreeks **Publish to GitHub** gebruiken.
3. Open https://dash.cloudflare.com/ → **Workers & Pages** → **Create application** → **Pages** → verbind/importeer je GitHub-repository. Geef Cloudflare bij voorkeur alleen toegang tot deze repository.
4. Gebruik deze instellingen:

| Instelling | Waarde |
| --- | --- |
| Framework preset | None |
| Production branch | main |
| Build command | leeg laten |
| Build output directory | public |
| Root directory | leeg, als deze map de repositoryroot is |
| Environment variables | geen |

5. Kies **Save and Deploy**. Je krijgt een gratis HTTPS-adres op `pages.dev`. Een domeinnaam kopen is niet nodig.
6. Open die link op je iPhone in Safari. Deelknop → **Zet op beginscherm** → **Voeg toe**. Wacht bij de eerste keer openen tot de uitleg achter `?` meldt dat offlinegebruik klaar is.
7. Deel de link met vrienden. Elk toestel houdt een eigen spel bij. Live synchronisatie tussen toestellen is niet ingebouwd.

Een private GitHub-repository maakt de gepubliceerde webapp niet privé: de app-URL is openbaar, maar namen en scores blijven in de browser van elke speler.

Cloudflare-instructies gecontroleerd op 28 november 2026:
- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/framework-guides/deploy-anything/

## Gebruik

- Kies 2–6 spelers en geef iedereen een unieke naam (maximaal 24 tekens).
- Play opent het scorebord. Tik op een leeg of ingevuld vakje.
- Gebruik het cijferpaneel of een fysiek toetsenbord. Enter bevestigt en gaat door naar de volgende speler, daarna de volgende ronde. Nul is een echte score; leeg is niet gespeeld.
- +/- laat negatieve scores toe. Invoer: gehele getallen van -9999 tot 9999. Vak leegmaken maakt een ingevulde score opnieuw leeg.
- De sommen blijven oranje tot **alle** scores ingevuld zijn. Dan worden ze groen en verschijnt het resultatenscherm. Via Bekijk scorebord kun je nog corrigeren.
- Gelijke totaalscores delen hun plaats; na twee eerste plaatsen volgt plaats 3. Alle gedeelde extreme rondes zijn zichtbaar via de uitklapbare lijst.
- Namen en bevestigde scores worden automatisch op het toestel bewaard. Niet-bevestigde calculatorinvoer wordt niet bewaard. Een nieuw spel vraagt bevestiging voordat het vorige vervangen wordt.

## Offline en onderhoud

`sw.js` bewaart de volledige app lokaal. Na de eerste succesvolle online opening werkt de app offline. HTTPS is vereist buiten localhost. Wissen van browsergegevens, verwijderen van de app of opslagopruiming door iOS kan lokaal bewaarde gegevens verwijderen. Er is geen cloudback-up.

Er zijn geen afhankelijkheden of servers om te updaten. Gratis hostingvoorwaarden en iOS kunnen later veranderen; permanent nul onderhoud kan niet gegarandeerd worden.

Bij toekomstige codewijzigingen: verhoog `VERSION` in `public/sw.js`, commit en push. Cloudflare publiceert automatisch. Een nieuwe appversie wordt actief zodra alle oude appvensters gesloten zijn en de app opnieuw opent. Scores staan los van de cache en blijven behouden.

## Verificatie

```sh
npm test
```

Tests voor berekening, gelijke scores, lege versus nulscores, correcties, navigatie en de offline-cache. De app moet daarnaast eenmaal op een echte iPhone via HTTPS gecontroleerd worden, inclusief toevoegen aan het beginscherm en vliegtuigmodus.

## Bestanden

- `public/`: alle bestanden die online gaan.
- `public/model.js`: score- en rankinglogica.
- `public/app.js`: schermen, invoer en lokale opslag.
- `public/style.css`: responsive vormgeving.
- `public/assets/`: zelfgemaakte SVG-illustraties en PNG-appiconen.
- `public/sw.js`, `manifest.webmanifest`: PWA/offline.
- `tests/`: tests met Node's ingebouwde test runner.
- `ONTWERPBRIEF.md`: opgeslagen uitgangspunten voor vervolgwerk.

Onofficieel scorebord. Niet verbonden aan de uitgever van het spel. De geüploade doosafbeelding diende uitsluitend als stijlreferentie; de app bevat eigen illustraties.
