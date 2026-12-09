# De Kronkels van Ubtao (interactieve doolhofkaart)

**Spelers:** https://quintentorre-png.github.io/fane/  (de DM-pagina geeft een link met code en een QR-code)
**DM:** https://quintentorre-png.github.io/fane/dm.html

## Zo werkt het aan tafel
1. Open `dm.html` op je laptop. Klik **QR-code** en laat iedereen scannen. Spelers kiezen hun naam.
2. Spelers zien de kaart van het doolhof (zonder de verborgen hallen), nooit waar ze zijn.
3. **Vraag: welke kant op?** Hun telefoon toont wat ze voor zich zien (gang of hal) en de keuzes: links, rechtdoor, rechts, terug. Jij ziet live wie wat kiest. **Ga: …** volgt de meerderheid.
4. De app loopt zelf door de gang tot de volgende splitsing, hal of doodlopend eind, en stuurt (als je dat aanvinkt) de route naar de telefoons: "De gang buigt naar links, dan naar rechts. Een splitsing." Zelf bijhouden waar ze zijn is de puzzel.
5. De gebeitelde slangenkop wijst altijd de kortste weg naar het ei. Knop **🐍 Weg van de slang** laat jou die weg zien.
6. **Eigen vraag** voor geheime keuzes ("Huilt Billy?"). **Ritueelklok** (9 segmenten), **berichten**, **stap terug**. Tik op een vak op de kaart om de groep te verplaatsen.

## Het doolhof aanpassen
Alles staat in `kaart.js`. Het doolhof is getekend met tekens: `#` rots, `.` gang, een hoofdletter is een hal. Bij `hallen` staan namen, voorleestekst, DM-notities en `verborgen`.

## Techniek
- Zelfde telefoonkoppeling als de Sint-show: publieke MQTT-broker (HiveMQ). Geen accounts nodig.
- Je echte positie wordt nooit verstuurd; alleen de vraag, het spoor, de klok en berichten.
- De indeling staat in `kaart.js` op een publieke site: wie de broncode leest, kan spieken.
- Testen in één browser: `dm.html?lokaal=1` en `index.html?lokaal=1` in twee tabbladen.
