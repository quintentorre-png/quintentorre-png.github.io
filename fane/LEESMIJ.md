# De Kronkels van Ubtao

Drie links:
- **A, de kaart:** https://quintentorre-png.github.io/fane/kaart.html (gedraaid, geen noorden, op een paar plekken verscheurd)
- **B, zelf lopen:** https://quintentorre-png.github.io/fane/loop.html (donkere gang met fakkel; knoppen alleen bij splitsingen; iedereen start op dezelfde dropplek)
- **C, de DM:** https://quintentorre-png.github.io/fane/dm.html (waar iedereen loopt, met spoor; per hal alle info; "Terug naar de dropplek" zet iedereen terug)

Extra: `index.html` is de oude stemversie (spelers stemmen, de DM loopt), `print.html` de spelerskaart op A4.

## Aanpassen (alles in `kaart.js`)
- `doolhof`: tekenraster, `#` rots, `.` gang, hoofdletter = hal.
- `drop`: waar link B begint. `spelerDraai`: hoe de kaart gedraaid is. `scheuren`: waar de kaart verscheurd is ([x, y, grootte]).
- `hallen`: per hal zien/horen/ruiken, voorleestekst (die ziet de loper ook bij binnenkomst), wat er is, wie er is, checks, buit, DM-notities.

## Techniek
Koppeling via de publieke MQTT-broker van HiveMQ (zoals de Sint-show), standaardcode `ubtao` (andere code: `?k=...` op alle links). Testen zonder internet: `?lokaal=1`.

## Valstrikken
`vallen` in kaart.js: `[x, y, soort]` in tekenraster-coördinaten, `valSoorten` beschrijft save, schade en tekst. De X staat op de spelerskaart (link A), niet in de gang (link B). Loop je erop, dan volgt een jumpscare en een kaartje met de save; de DM ziet op link C wie in welke val liep. Elke val gaat per loper één keer af. Houd altijd een route zonder X naar het Hart open.

## Achtervolgers
`wezens` in kaart.js: `[x, y, soort, wacht]`. Ze bewegen in real time (`secPerVak` per soort), via de kortste weg naar de speler. `wacht` = seconden voordat ze gaan volgen; na een respawn gaan ze meteen. Raken ze je, dan volgt een aanvalsanimatie en staat het wezen `stilNaAanval` seconden stil. De klok pauzeert tijdens valstrikken, aanvallen en als de app op de achtergrond staat. De DM doodt ze op link C met ☠ (topic `dood`). Plaatjes: brute.png, muurwezen.jpg.

## Retro-look (link B)
loop.html rendert op lage resolutie (200 of 320 pixels breed) met pixel-texturen uit `pix/` (steen, slangenreliëf, Dendar-fresco, offernis, gloeiende glyphs, vloer, plafond) en licht dat in 16 banden wegzakt. Brute: `pix/brute_loop.png` (8 frames) en `pix/brute_aanval.png` (9 frames), gemaakt met Pixellab op basis van Q's plaatje. Muurvreter: `pix/muurvreter.png`. De muurvreter is onpasseerbaar; zit je klem in een doodlopend stuk, dan perst hij je erdoorheen (grote aanval).
