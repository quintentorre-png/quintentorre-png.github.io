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
2. Op haar telefoon staat **Start?** Eén tik: de telefoon gaat schermvullend. Op de tv hapert het haardvuur, en dan staan Coco Sintel en Haute Pieture héél groot voor de camera en tikken onhandig op de lens ("Is ie aan? Pieture, is dit ding aan?"). Rood lampje gaat op REC, en hun eigen filmpje begint.
3. De show begint: filmpje (± 3 min, Coco op Ozosnel met Pieture achterop). Jopie tikt met **Verder ▶** op haar telefoon door de zinnen (de tekst staat ook op haar scherm); doet ze niks, dan gaat het vanzelf verder.
4. Puzzel: **geen timer**. Coco en Pieture zeggen dat het gedicht **onder Jopie's stoel** ligt: leg het geprinte gedicht daar vóór de avond! Op de tv staat alleen een smalle invoerbalk; Coco en Pieture doen intussen grapjes op de achtergrond. Na 6, 11 en 16 minuten geven ze een hint. Datum intypen op de telefoon.
5. Keuze → naaigame (sturen met de telefoon) → slot: Coco Sintel roept "Oh! Ik weet het weer!" (verklapt niets), ze vliegen naar Bakboordstraat 10, kloppen aan en duwen een pakje door de brievenbus. **Leg het cadeau + laatste gedicht dus vooraf bij de brievenbus (binnen op de mat) van Bakboordstraat 10.** Bij het wegvliegen: "Ik ga de hele JOOP-collectie opkopen!" / "Ik ook Sint, ik ook!"

**Vooraf ook:** leg het geprinte puzzelgedicht onder Jopie's stoel.

**Als er iets misgaat:**
- Telefoon verbindt niet (wifi/netwerk): druk op de laptop op **Spatie** om te starten (en daarna overal Spatie om verder te gaan). De datum kan ook op de laptop getypt worden (zwarte balk + Enter), knoppen kun je aanklikken.
- Iets hangt: **Shift+N** slaat de stap over.
- Pagina per ongeluk dicht: opnieuw openen, Haardvuur aan, of **▶ Meteen starten**.
- De koppelcode staat vast (`jopie-gzw42`), dus de geprinte QR werkt altijd, ook na herladen.

## Spelleider-toetsen (druk ? voor dit lijstje op het scherm)
- Spatie / → / Enter : verder, overal (zin afmaken, volgende zin, wachten overslaan, bij de keuze de eerste knop)
- Shift+C : puzzel oplossen, en in de naaigame: naaigame overslaan
- Shift+N : hele stap overslaan
- Shift+H : hint nu laten zeggen
- M : geluid aan/uit · F : volledig scherm

## Aanpassen
Alle teksten, de code (23-11-2025), de hint-momenten en de grapjes tijdens de puzzel (TXT.gag) staan bovenaan `index.html` (CONFIG en TXT). Na het wijzigen van bestanden: `python3 js/bump.py` (nieuwe versie-stempel, zodat niemand een oude versie uit de cache ziet) en na nieuwe art `python3 js/maakcrops.py`.
Nieuwe QR nodig (andere code)? Pas `linkKey` aan en draai `python3 print/maak_qr.py`.
Testen per stuk: `index.html?fase=puzzel`, `?fase=game`, `?fase=slot`.

## Wat is wat
- `js/` filmmotor (camera, diepte, sneeuw), decor, geluid, het verloop van de show
- `art/film` achtergronden, `art/cast` figuren (Pixellab, stijl A), `art/naaigame` art van de naaigame
- `geluid/` muziek (Sinterklaas kapoentje: speeldoos, 8-bit, rustige puzzel-loop), Ozosnel, effecten. Zelf gemaakt met `geluid/synth.py`.
- `naaigame.html` de naaigame, `jopie-link.js` + `lib/` de telefoonkoppeling (telefoonpagina: /sint-controller/)

## Vluchtshots en woonkamer (ronde 5 dec ochtend)
- Vluchtshots zijn echte foto's omgezet naar pixel-nacht met sneeuw: art/film/foto_watertoren.png (nachtfoto watertoren + baken), foto_studios.png (STUDIO'S-letters), foto_kerk.png (kerk Sint Jan Kudelstaart). Opnieuw maken: `python3 tools/foto2nacht.py foto.png uit.png --crop x0,y0,x1,y1 [--al-nacht] [--licht 1.5] [--geenlucht x0,y0,x1,y1]` (bronfoto's in foto/referentie/09_vluchtshots/, niet in de publieke repo).
- Woonkamer achter het raam is getekend naar de foto van de echte woonkamer (haard in witte bank, groene schouw, tv op houtblok, schapenvacht); familie zit in fauteuil en bank en beweegt een beetje.
- Tekstvak Coco = rood, Pieture = paars.
