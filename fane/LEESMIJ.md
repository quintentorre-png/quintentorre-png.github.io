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
