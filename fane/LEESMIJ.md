# De Ader van de Nachtslang (interactieve puzzelkaart)

**Spelers:** https://quintentorre-png.github.io/fane/  (de DM-pagina geeft een link met code en een QR-code)
**DM:** https://quintentorre-png.github.io/fane/dm.html

## Zo werkt het aan tafel
1. Open `dm.html` op je laptop. Rechtsboven staat de code; klik **QR-code** en laat iedereen scannen.
2. Spelers kiezen hun naam (Mel, Billy, Ozzy, Doris). Ze zien alleen Fenthaza's kaart, nooit waar ze zijn.
3. Bij een splitsing: **Vraag: welke kant op?** Hun telefoons tonen Links / Rechts / Rechtdoor / Terug (automatisch uitgerekend vanuit de richting waarin ze binnenkwamen). Jij ziet live wie wat kiest. Tik **Ga: …** om de meerderheid te volgen, of tik zelf op een uitgang.
4. Vink aan "zeg erbij waar de slangenkop naar kijkt": dan zien ze op hun telefoon welke kant de gebeitelde slang op kijkt (de weg van Ras Nsi).
5. **Eigen vraag** voor geheime keuzes, bijvoorbeeld "Huilt Billy?" met Ja, Nee. Niemand ziet wat een ander kiest.
6. **Ritueelklok** (9 segmenten): − / + per segment, en met "op telefoons" verschijnt de slang bovenin hun scherm.
7. **Bericht naar telefoons** of **Tekst naar telefoons** (de voorleestekst van de kamer).
8. Fout gemaakt? **Stap terug.** Tik op een kamer op de kaart om de groep ergens neer te zetten.

## De kaart aanpassen
Alles staat in `kaart.js`: kamers (naam, positie, voorleestekst, DM-notities, `verborgen`, `slangWijst`) en gangen (`geheim`, `stomp`, `nep`, `bocht`).

## Techniek
- Zelfde telefoonkoppeling als de Sint-show: publieke MQTT-broker (HiveMQ). Geen accounts nodig.
- Je echte positie wordt nooit verstuurd; alleen de vraag, het spoor (links/rechts), de klok en berichten.
- Let op: de indeling staat in `kaart.js` op een publieke site. Een speler die de broncode leest, kan spieken.
- Testen zonder internet, in één browser: `dm.html?lokaal=1` en `index.html?lokaal=1` in twee tabbladen.
- Andere broker: `?mqtt=wss://...` op beide pagina's.
