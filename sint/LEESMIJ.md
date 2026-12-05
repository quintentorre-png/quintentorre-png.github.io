# Zet mij aan! — de Sint-show voor Jopie

**Live:** https://quintentorre-png.github.io/sint/

## Draaiboek voor de avond
**Vooraf (Lou of jij):**
1. Print `print/qr_jopie.pdf` (A4, twee kaartjes; één reserve). Leg het kaartje onder de surprise.
2. Laptop aan de tv via HDMI, geluid van de tv aan, laptop aan de oplader.
3. Open in Chrome https://quintentorre-png.github.io/sint/ en klik op **🔥 Haardvuur aan**. De laptop gaat op volledig scherm en speelt een gewone YouTube-haardvuurvideo (8-10 uur). Wil je een ander filmpje, plak dan eerst de YouTube-link in het vakje. Geen internet of YouTube doet raar: dan komt er vanzelf een zelfgemaakt haardvuur.
4. Laat de laptop zo staan, niet dichtklappen. Het scherm blijft aan.

**Wat Jopie doet:**
1. Ze vindt het kaartje onder de surprise en scant de QR-code met haar telefoon.
2. Op haar telefoon staat **Start?** Eén tik: de telefoon gaat schermvullend (op Android volledig scherm, op iPhone zo goed als het gaat). Op de tv hapert het haardvuur, ruis, en dan duwt Coco Sintel het filmpje opzij: "Pardon, schat, dit kanaal is gekaapt. Door mode."
3. De show begint: filmpje (± 3 min) → puzzel met het gedicht (15 min, datum intypen op de telefoon) → keuze → naaigame (sturen met de telefoon) → slot: het cadeau ligt op de Bakboord in de voorraadkast.

**Als er iets misgaat:**
- Telefoon verbindt niet (wifi/netwerk): druk op de laptop op **Spatie** om te starten. De datum kan ook op de laptop getypt worden (zwarte balk + Enter), knoppen kun je aanklikken.
- Iets hangt: **Shift+N** slaat de stap over.
- Pagina per ongeluk dicht: opnieuw openen, Haardvuur aan, of **▶ Meteen starten**.
- De koppelcode staat vast (`jopie-gzw42`), dus de geprinte QR werkt altijd, ook na herladen.

## Spelleider-toetsen (druk ? voor dit lijstje op het scherm)
- Spatie / → : volgende zin
- Shift+N : hele stap overslaan
- Shift+H : hint nu tonen · Shift+M : timer −1 minuut · Shift+C : code goed rekenen
- M : geluid aan/uit · F : volledig scherm

## Aanpassen
Alle teksten, de code (23-11-2025), het gedicht en de tijd staan bovenaan `index.html` (CONFIG en TXT).
Nieuwe QR nodig (andere code)? Pas `linkKey` aan en draai `python3 print/maak_qr.py`.
Testen per stuk: `index.html?fase=puzzel`, `?fase=game`, `?fase=slot`.

## Wat is wat
- `js/` filmmotor (camera, diepte, sneeuw), decor, geluid, het verloop van de show
- `art/film` achtergronden, `art/cast` figuren (Pixellab, stijl A), `art/naaigame` art van de naaigame
- `geluid/` muziek (Sinterklaas kapoentje: speeldoos, 8-bit, rustige puzzel-loop), Ozosnel, effecten. Zelf gemaakt met `geluid/synth.py`.
- `naaigame.html` de naaigame, `jopie-link.js` + `lib/` de telefoonkoppeling (telefoonpagina: /sint-controller/)
