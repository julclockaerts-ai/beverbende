# Controle — 28 november 2026

- 6 geautomatiseerde tests geslaagd (`npm test`): scores, null versus nul, rangschikking en gelijke plaatsen, gedeelde ronderecords, validatie van bewaarde spellen, automatisch volgend vak, en offline-cache.
- Browsercontrole op 390 px breedte: startformulier, cijferpaneel, 2 en 6 spelers, volledige wedstrijd van 6 rondes, resultaat, finale groene totalen en wijzigen van een score.
- Hardware-Enter bevestigt de score en focust het volgende invoerpaneel.
- Herladen bewaart namen en bevestigde scores.
- Lokale HTTP-server uitgezet: herladen en vervolgens scores ingeven bleef werken via de service worker.
- Met 6 spelers schuift alleen de tabel horizontaal; de rondekolom blijft zichtbaar.
- Eigen PNG-iconen aanwezig in 180, 192 en 512 px; manifest en alle vooraf te cachen bestanden gecontroleerd.

Nog niet uitgevoerd: installatie op een fysieke iPhone via de toekomstige HTTPS-productielink; publicatie op GitHub/Cloudflare. Er is geen publieke deployment aangemaakt.
