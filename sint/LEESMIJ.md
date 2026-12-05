# Zet mij aan! — de Sint-show voor Jopie

**Live:** https://quintentorre-png.github.io/sint/

## Zo gebruik je het op de avond
1. Laptop met Chrome, aangesloten op de tv (HDMI). Geen kabel? Chrome-menu → *Casten…* → *Tabblad casten*.
2. Open de link hierboven, zet het geluid aan en druk op **F** voor volledig scherm.
3. Jopie scant de QR-code met haar telefoon. Haar telefoon is de afstandsbediening: Start, de code intypen, de knoppen en de naaigame.
4. Daarna loopt alles vanzelf: filmpje (± 3 min) → puzzel (15 min) → keuze → naaigame → slot met de Bakboord-voorraadkast.

Werkt de telefoon niet (wifi), dan kan alles ook op de laptop: datum typen in de zwarte balk + Enter, knoppen aanklikken, naaigame met het toetsenbord.

## Spelleider-toetsen (druk ? voor dit lijstje op het scherm)
- Spatie / → : volgende zin
- Shift+N : hele stap overslaan
- Shift+H : hint nu tonen · Shift+M : timer −1 minuut · Shift+C : code goed rekenen
- M : geluid aan/uit · F : volledig scherm

## Aanpassen
Alle teksten, de code (23-11-2025), het gedicht en de tijd staan bovenaan `index.html` (CONFIG en TXT).
Testen per stuk: `index.html?fase=puzzel`, `?fase=game`, `?fase=slot`.

## Wat is wat
- `js/` filmmotor (camera, diepte, sneeuw), decor, geluid, het verloop van de show
- `art/film` achtergronden, `art/cast` figuren (Pixellab, stijl A), `art/naaigame` art van de naaigame
- `geluid/` muziek (Sinterklaas kapoentje: speeldoos, 8-bit, rustige puzzel-loop), Ozosnel, effecten. Zelf gemaakt met `geluid/synth.py`.
- `naaigame.html` de naaigame, `jopie-link.js` + `lib/` de telefoonkoppeling (telefoonpagina: /sint-controller/)
