# Co-opkaart

Eén kaart van de Amsterdamse gemeenschapseconomie, gemaakt door MeentCoop. Partners zetten hem met een paar regels code op hun eigen website.

## Wat zit erin

| Bestand | Wat het doet |
|---|---|
| `index.html` | De kaart zelf (volledige pagina) |
| `embed.html` | Compacte kaart voor op andere websites (`?thema=wonen&wijk=Zuidoost`) |
| `plugin.js` | Het stukje code dat partners plakken; zet `embed.html` als venster op hun site |
| `plugin.html` | Uitlegpagina voor partners, met codegenerator |
| `beheer.html` | Beheer: toevoegen, wijzigen, verwijderen, foto's, aanmeldingen en meldingen |
| `js/config.js` | Instellingen: naam, mailadres, ondergrond (eigen vectorkaart of OpenStreetMap), thema's en kleuren |
| `js/coopkaart.js` | Gedeelde kaartcode |
| `data/initiatieven.json` | De dataset (wordt maandelijks opnieuw gebouwd) |
| `data/basiskaart.json` | Stadsdeelgrenzen zonder water, voor de eigen ondergrond |
| `data/handmatig.json` | Handmatige toevoegingen die bij elke update meegaan |
| `data/nog_te_plaatsen.csv` | Initiatieven zonder bruikbaar adres; aanvullen in `handmatig.json` |
| `scripts/bouw_dataset.py` | Maandelijkse update |

## Maandelijkse update

```
pip install openpyxl
python3 scripts/bouw_dataset.py
```

Het script haalt alles opnieuw op uit dezelfde bronnen als de Monitor Gemeenschapseconomie (AmsterDOEN / O&S, 2025), zet adressen om naar coördinaten via PDOK Locatieserver, bepaalt het stadsdeel, ontdubbelt en schrijft `data/initiatieven.json`. Wijzigingen uit het beheer staan los opgeslagen en blijven dus staan.

## Bronnen nu

- Gemeente Amsterdam open data: Voedselinitiatieven, Stadslandbouw, Buurtcompost, stadsdeel- en postcodegrenzen
- Repair Cafés Amsterdam (repaircafe.amsterdam)
- Buurtplatforms (Google My Maps uit de Monitor)
- Netwerk Amsterdamse Stadsdorpen
- Lokale Energie Monitor 2023 (HIER): energie- en zon-coöperaties, geplaatst op postcodegebied
- Platform Wooncoöperaties Amsterdam (namenlijst; adressen nog aanvullen)

## Nog toe te voegen (stonden ook in de Monitor)

Minibiebs, kringloopwinkels, broodfondsen, kinderboerderijen-overzicht, Amsterdam Alternative, 02025, deelvervoer, buurtzorgteams, ouderparticipatiecrèches.

## Op een eigen website zetten

Alle bestanden zijn statisch: zet de map op elke webserver (bijvoorbeeld GitHub Pages of de hosting van meentcoop.nl). Zet in `js/config.js` `ondergrond: "tegels"` voor een straatkaart. Bij veel bezoekers: gebruik een eigen of betaalde tegeldienst in plaats van tile.openstreetmap.org (zie hun tile usage policy). Het beheer met database werkt in de Claude-versie; op een eigen server is daarvoor een kleine backend nodig (of het beheer exporteert de dataset als JSON).
