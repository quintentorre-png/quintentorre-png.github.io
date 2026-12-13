# Codechecker voor Q's bday (18 dec)

**Live:** https://quintentorre-png.github.io/bday/

- Teams typen een code in en drukken op **CHECK** (of Enter). Goed = groene stempel GOEDGEKEURD + extra geldregen. Fout = rode stempel AFGEKEURD.
- Hoofdletters, spaties, streepjes en accenten maken niet uit (`tijd is geld` = `TIJDISGELD`).
- De codes staan niet leesbaar in de bron, alleen als SHA-256-vingerafdruk.

## Code toevoegen
1. Open `https://quintentorre-png.github.io/bday/?maak=JOUWCODE`
2. Onder de knop staat dan een regel. Plak die in `index.html` in het blok `const CODES = { ... }`.
3. De tekst achter de dubbele punt is wat er onder de stempel verschijnt; die mag je aanpassen.

Huidige codes: 5 (de rebus-oplossingen, staan in de projectchat, niet hier).

Achtergrondmuziek: `muziek.mp3` (nummer van Q), loopt de hele tijd behalve tijdens de animaties. Browsers starten geluid pas na de eerste tik; knop MUZIEK AAN/UIT rechtsonder.

Bij een foute code speelt `fout.mp4` ("Helaas..."), bij een goede `goed.mp4` ("Opgelost!") en daarna het antwoord (stempel, of bij AANDEELHOUDER de onthulling). Tikken of Esc slaat de animatie over. Beide video's zijn van Q.

Het vallende geld is `geld.mp4`: de stockvideo die Q aanleverde (Pixabay, greenscreen), met ffmpeg op wit gezet via het meegeleverde zwart-wit-masker en naadloos geloopt (13,5 s, 2,5 MB). Achter het kader speelt hij gewoon, ervoor nog een keer groter en gespiegeld met "multiply", zodat er ook biljetten over het kader vallen. Bij een goede code versnelt de geldregen even.
