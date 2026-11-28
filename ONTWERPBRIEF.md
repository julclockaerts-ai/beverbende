# Ontwerpbrief Beverbende

Vastgelegd op 28 november 2026 op verzoek van de gebruiker.

## Doel en distributie

Gratis, eenvoudig te gebruiken iPhone-app die ook met vrienden gedeeld kan worden. Zo weinig mogelijk onderhoud. Gekozen aanpak: VS Code + PWA + GitHub + gratis Cloudflare Pages. Geen Xcode-installatie, App Store-lidmaatschap, accounts voor spelers of betaalde diensten nodig. Eerste stap: lokaal bouwen en testen; daarna GitHub en Cloudflare koppelen.

## Gevraagde schermen

1. Aantal spelers kiezen, namen invoeren, Play.
2. Tabel met bovenaan namen, links ronde 1–6, onderaan de som per speler. Oranje tussenstand; groen zodra het hele spel volledig ingevuld is.
3. Resultaten: ranking, beste individuele ronde en slechtste individuele ronde met speler, ronde en score.

## Invoer

Calculatorachtig cijferpaneel. Enter bevestigt en springt automatisch naar de volgende speler, daarna de volgende ronde. Bestaande scores moeten corrigeerbaar zijn.

## Stijl

De aangeleverde Beverbende-doos is de visuele referentie: luchtblauw, felgeel, oranje, groen; dikke donkere lijnen, speelse grote letters en vrolijke bevers. Gebruik eigen illustraties in deze sfeer.

## Implementatiekeuzes

2–6 spelers. Laagste totaalscore wint. Gelijke scores delen hun plaats. Alle gedeelde beste/slechtste rondes blijven zichtbaar. Namen max. 24 tekens, uniek binnen het spel. Hele scores inclusief negatieve getallen. Geen realtime synchronisatie tussen telefoons. Eén huidig spel lokaal bewaren, met bevestiging bij vervangen. Geen geschiedenis of cloudback-up gevraagd.

## Communicatie

De gebruiker wil een update als het werk langer dan vijf minuten duurt.
