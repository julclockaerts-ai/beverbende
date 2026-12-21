# Beverbende · Het scorebord

[Spelen](https://beverbende.pages.dev/#spelen) · [Ranglijst en profielen](https://beverbende.pages.dev/#ranglijst)

Nederlandstalige iPhone-webapp voor 2–6 spelers en 6 rondes. De laagste totaalscore wint. Open de link in Safari en kies **Deel → Zet op beginscherm → Voeg toe**. Na de eerste online start kun je ook offline spelen. Onder **?** zie je of de app daarvoor klaar is.

## Spelen

1. Kies het aantal spelers. Tik op bestaande profielen of vul een unieke voornaam of bijnaam in van maximaal 24 tekens. `Amelie` en `Amélie` verwijzen naar hetzelfde profiel.
2. Laat **Meetellen voor de ranglijst** aan voor een gedeeld spel. Schakel dit uit als alle namen en scores van dit potje op je eigen toestel moeten blijven.
3. Tik op **Play** en houd de scores op één toestel bij. Tik op een vakje en bevestig met Enter. Het toetsenbord gaat door naar de volgende speler of ronde. Nul telt als score. Een leeg vakje telt nog niet mee.
4. De oranje tussenstand wordt groen zodra alle scores ingevuld zijn. De uitslag toont de eindstand en de beste en slechtste individuele ronde. Via **Bekijk scorebord** kun je nog corrigeren. Een correctie vervangt dezelfde uitslag.
5. **Nog een potje** start meteen met dezelfde spelers en dezelfde keuze voor de ranglijst. Via **Nieuw spel** kun je andere spelers kiezen. Zodra je begint, vervalt het vorige lokale scoreblad zonder bevestiging.

## Gedeelde ranglijst

Iedereen met de link kan profielen en resultaten zien en toevoegen zonder account. Gebruik bijnamen als je je naam niet openbaar wilt delen. Er is geen controle van de identiteit van spelers. Houd elk potje op één toestel bij om dubbele uitslagen te vermijden.

Met **+ Profiel** maak je vooraf een speler aan. Een nieuwe naam bij een gedeeld spel maakt ook een profiel aan. De ranglijst toont gespeelde spellen, gewonnen spellen, winpercentage en Elo. Tik op een speler of kies twee namen bij **Onderlinge stand**. Bij wedstrijden met meer spelers vergelijkt de app voor elk duo de twee totaalscores.

- Je begint met 1.000 Elo. Bij gelijke sterkte levert een overwinning 16 punten op. Bij winst tegen iemand die 200 punten hoger staat, krijg je ongeveer 24 punten. Bij verlies worden punten afgetrokken. Bij meer spelers wordt de verandering gemiddeld over de afzonderlijke tegenstanders.
- Het winpercentage telt alleen ongedeelde eerste plaatsen als winst. Gelijke scores tellen voor Elo als een half punt per speler.
- De acht eerdere partijen van Jul en Amélie zijn als één periode verwerkt, met 3 overwinningen voor Jul en 5 voor Amélie. De volgorde en individuele scores zijn onbekend. Hun eerste Elo-standen zijn 968 en 1.032.

## Hosting

De HTML, CSS, JavaScript en illustraties staan in `public/`. De Pages Function in `functions/api/league.js` leest en schrijft de gedeelde gegevens via Cloudflare D1. De openbare API geeft profielnamen en gespeelde wedstrijden met eindscores terug. De individuele ronden blijven alleen op het toestel beschikbaar. De app stuurt bij het delen de scores naar de functie om de totalen te berekenen. De database bewaart de totalen, spelcodes en versienummers voor correcties.

Het bestaande Pages-project publiceert na een push naar `main`. Voor een eigen installatie koppel je de GitHub-repository aan Cloudflare Pages.

| Instelling | Waarde |
| --- | --- |
| Framework preset | None |
| Production branch | main |
| Build command | leeg laten |
| Build output directory | public |
| Root directory | leeg, als deze map de repositoryroot is |
| D1-binding | `DB` gekoppeld aan `beverbende-scores` |

Maak bij een nieuwe installatie een D1-database aan, koppel die onder **Settings → Bindings** aan de productieomgeving en publiceer opnieuw. De eerste aanvraag naar `/api/league` maakt de tabellen en de eerste twee profielen aan. Test lokale wijzigingen met een aparte database. Je hoeft geen sleutels in de browser of repository te zetten.

[Pages met GitHub](https://developers.cloudflare.com/pages/get-started/git-integration/) · [D1 koppelen](https://developers.cloudflare.com/pages/functions/bindings/) · [Gratis limieten voor Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) · [D1-limieten](https://developers.cloudflare.com/d1/platform/pricing/)

## Offline en updates

De app bewaart het actieve scoreblad en de laatste ranglijst in de browser. Gedeelde uitslagen zonder verbinding worden opnieuw verzonden bij terugkeer in de app met internet. Wissen van browsergegevens kan nog niet gedeelde uitslagen en het actieve scoreblad verwijderen. Wacht bij twijfel op **Ranglijst bijgewerkt**. De ranglijst ververst ook bij openen en elke 45 seconden zolang ze zichtbaar is.

Verhoog bij wijzigingen aan de app `VERSION` in `public/sw.js`, commit en push. Sluit na het downloaden van de update alle oude appvensters en open de app opnieuw. De scores staan los van de offlinecache. Er is geen eigen server om te onderhouden. De gratis limieten en browserondersteuning kunnen veranderen.

## Lokaal ontwikkelen en testen

Open de projectmap in VS Code en gebruik Node.js 22.13 of nieuwer. Er zijn geen externe pakketten nodig.

```sh
npm test
npm start
```

Open http://127.0.0.1:4173. De lokale server gebruikt `beverbende.local.sqlite` en dezelfde SQL als de Pages Function. Met `BEVER_DB=:memory: npm start` blijven testuitslagen alleen beschikbaar tot de server stopt. De lokale tests hebben geen invloed op de gepubliceerde ranglijst.

Onofficieel scorebord met eigen illustraties, onafhankelijk van de uitgever van het spel.
