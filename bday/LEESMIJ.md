# Codechecker voor Q's bday (18 dec)

**Live:** https://quintentorre-png.github.io/bday/

- Teams typen een code in en drukken op **CHECK $** (of Enter). Goed = groene stempel GOEDGEKEURD + geldregen. Fout = rode stempel AFGEKEURD.
- Hoofdletters, spaties, streepjes en accenten maken niet uit (`top bankier` = `TOPBANKIER`).
- De codes staan niet leesbaar in de bron, alleen als SHA-256-vingerafdruk.

## Code toevoegen
1. Open `https://quintentorre-png.github.io/bday/?maak=JOUWCODE`
2. Onder de knop staat dan een regel. Plak die in `index.html` in het blok `const CODES = { ... }`.
3. De tekst achter de dubbele punt is wat er onder de stempel verschijnt; die mag je aanpassen.

Huidige codes: 1 (de rebus-oplossing, staat in de projectchat, niet hier).

Het vallende geld en de munten zijn zelf getekend (SVG in de pagina), dus geen externe plaatjes of licenties.
