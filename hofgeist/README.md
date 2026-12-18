# Return of the Obra Hofgeist

Een first-person wandeling door een huis, in 1-bit stijl (twee tinten, Bayer-dithering, witte lijnen). Gemaakt met Three.js r128, alles in één HTML-bestand.

## Spelen

Open `index.html` in een browser. Werkt ook op de telefoon.

- **Lopen:** WASD of pijltjes (telefoon: joystick links)
- **Kijken:** muis (telefoon: slepen rechts)
- **Spatie:** springen, **F:** deur open/dicht
- **M:** kaart, **T:** naar de tuin
- **1-5:** kleurpaletten, **E:** lijnen aan/uit

## Inhoud

| Map | Wat |
|---|---|
| `index.html` | Het spel (hele huis) |
| `3d-bril/` | Rood/cyaan-versie voor een 3D-bril, plus `maak_3d.py` dat die versie maakt uit `index.html` |
| `gang-test/` | De eerste test: een gang (`v1-verzonnen.html` is de allereerste, verzonnen versie) |
| `bron/` | Losse bronbestanden. `sh bron/mk.sh` bouwt `index.html` opnieuw |
