// =====================================================================
//  DE KRONKELS VAN UBTAO — het doolhof onder de ritueelkamer van de Fane
//  Dit is het enige bestand dat je hoeft aan te passen.
//
//  Het doolhof is getekend met tekens, één teken per vak (1 vak = 5 voet):
//    #  rots          .  gang          S  startpunt (als je geen startHal gebruikt)
//    een HOOFDLETTER  een hal (alle vakken met dezelfde letter vormen samen één hal)
//  Je kunt gangen bijtekenen of dichtzetten door tekens te veranderen.
//
//  De spelers zien deze kaart gedraaid, zonder noordpijl, namen en verborgen hallen. Nooit waar ze zijn.
//  De app loopt zelf door een gang tot de volgende splitsing, hal of doodlopend eind,
//  en rekent links/rechtdoor/rechts uit vanuit de looprichting. Zelf bijhouden = de puzzel.
//  De gebeitelde slangenkop bij elke splitsing wijst altijd de kortste weg naar de uitgang
//  (de weg van Ras Nsi). Wie tegen de slang in loopt, vindt de verborgen hallen.
// =====================================================================

window.KAART = {
  titel: 'De Kronkels van Ubtao',
  ondertitel: '30 · onder de bloedpoel van de Fane',
  spelerTitel: 'Wat Ubtao verbergt',   // titel boven de spelerskaart
  startHal: 'Z',                 // waar de groep binnenkomt (of zet een S in het doolhof)
  startKijkrichting: 'zuid',     // noord, oost, zuid of west
  uitgang: 'E',                  // de hal waar het doolhof eindigt
  klokMax: 9,                    // ritueelklok (segmenten), telt af
  spelers: ['Mel', 'Billy', 'Ozzy', 'Doris'],

  doolhof: [
    '###########################',
    '#.........#ZZZZZ#.....#...#',
    '#.#.#####.#ZZZZZ#.#.#.###.#',
    '#.#...#.#..ZZZZZ..#.#...#.#',
    '#.###.#.#####.#####.###.#.#',
    '#.###.#.............#...#.#',
    '#.#####.#############.###.#',
    '#.#FFFFF#...#......GGGGG#.#',
    '#.#FFFFF#.#.#.#####GGGGG#.#',
    '#.#FFFFF#.#.#.....#GGGGG..#',
    '#.#.#.#.#.#.#.###.#######.#',
    '#...#.#.#.#.#...#.....#...#',
    '###.#.###.#.###.#####.#.###',
    '#...#.....#.###.#...#.#...#',
    '#.#####.###########.#.###.#',
    '#.#...#.#.#EEEEE#...#...#.#',
    '###.#.#.#.#EEEEE#.#.###.#.#',
    '#..DDD#...#EEEEE..#.#HHH#.#',
    '#.#DDD###.#EEEEE###.#HHH#.#',
    '#.#DDD#.#.#EEEEE..#.#HHH#.#',
    '#.#.###.#####.#####.#.#.#.#',
    '#.#...#.......#.....#.#...#',
    '#.#.#.#########.#####.#####',
    '#.#.#.......#...#.........#',
    '#.#####.#.###.###########.#',
    '#...#...#.#...#...#CCCCC..#',
    '###.#.#####.#####.#CCCCC###',
    '#..BBBBB........#..CCCCC#.#',
    '#.#BBBBB#.#####.###.#.###.#',
    '#.#BBBBB#.#...#.....#.###.#',
    '#.#######.#.#.###.#.#.###.#',
    '#.#...###.#AAAAA..#.#...#.#',
    '#.###.#####AAAAA###.###.#.#',
    '#.....#####AAAAA....#.#.#.#',
    '#.###################.#.#.#',
    '#.....#########...........#',
    '###########################'
  ],

  // Per hal: wat je ziet/hoort/ruikt, voorleestekst, wat er staat, wie er is, checks, buit en jouw notities.
  // nr = nummer op de kaart van de Fane (finale-thread). verborgen = staat NIET op de spelerskaart.
  hallen: {
    Z: { nr: '30a', naam: 'Onder de Bloedpoel',
      zien: 'Een ronde kom van natte zwarte steen. Boven je hangt de onderkant van de bloedpoel als een rood, trillend plafond.',
      horen: 'Gedrup. Ver weg, een trommel die heel langzaam slaat, als een hart.',
      ruiken: 'IJzer en slangenhuid.',
      voorlezen: 'Jullie vallen door warm, rood water en landen op natte steen. Boven je sluit de poel zich als een oog. Overal om je heen: gangen.',
      inhoud: ['Het bloedplafond: wie het aanraakt, voelt dat het nu stevig is als vlies. Terug kan niet.', 'Natte voetsporen van één persoon met lange tenen (Ras Nsi), die na een paar meter in alle richtingen tegelijk lijken te gaan.', 'In de vloer gebeiteld: een slang die in zijn eigen staart bijt, met in het midden het teken van Ubtao.'],
      wezens: 'Niemand.',
      checks: ['Survival DC 15: de echte sporen van Ras Nsi gaan naar de gang die de slangenkop aanwijst.', 'Religion DC 12: het teken van Ubtao; zijn doolhoven straffen wie blind volgt.'],
      buit: 'Niets.',
      dm: 'Startpunt. Geef hier de spelerskaart, maar zeg niet hoe hij gedraaid ligt. Het spelersscherm toont hem ook gedraaid en zonder noordpijl.' },

    A: { nr: '30b', naam: 'De Kronkelhal',
      zien: 'Een lage hal met een plafond van ineengedraaide stenen slangen. Zes pilaren, alle zes met een open bek.',
      horen: 'Je eigen stem komt een halve tel te laat terug.',
      ruiken: 'Oud stof en kaarsvet.',
      voorlezen: 'Een lage hal met een plafond van ineengedraaide stenen slangen. Uit elke pilaar kijkt een open bek je aan.',
      inhoud: ['Stenen slangen op het plafond die allemaal één kant op kronkelen (naar het Hart).', 'Een omgevallen offerschaal met verdroogde bloemen van de bosjesmensen.', 'Kaarsstompjes, nog warm: hier is kortgeleden iemand geweest.'],
      wezens: '1d4 yuan-ti broodguards die hier "wacht houden" maar vooral ruziën over de opstand. Ze vallen pas aan als iemand Ras Nsi beledigt.',
      checks: ['Perception DC 13: de plafondslangen wijzen allemaal dezelfde kant op.', 'Persuasion DC 14: de broodguards laten de groep door "voor Fenthaza".'],
      buit: '2 kaarsen van zwart slangenvet (branden 8 uur, ruiken vreselijk).',
      dm: 'Een plek om op adem te komen. De slangen op het plafond zijn een tweede hint naast de gebeitelde slangenkoppen.' },

    B: { nr: '30c', naam: 'De Verzonken Vaten', verborgen: true,
      zien: 'Groene vaten, manshoog, half in de vloer gezakt. Troebel vocht met bubbels.',
      horen: 'Zacht gepiep en getik tegen glas. Heel veel kleine handjes.',
      ruiken: 'Zuur, als bedorven fruit.',
      voorlezen: 'Groene vaten, manshoog, vol troebel vocht. In elk vat drijft iets kleins met grote oren. Eén ervan opent zijn ogen. Gele ogen. Half schubben.',
      inhoud: ['50 vaten met de gekidnapte goblins, half veranderd in slangvolk.', 'Een bedieningspaneel met kranen en slangensymbolen: afvoeren of openbreken.', 'Een logboek in Yuan-ti: "Omvorming dag 9. Nog 2 dagen tot ze vergeten wie ze waren."'],
      wezens: '1 yuan-ti malison (verzorger), bang en alleen. Geeft zich over als het gevecht tegenzit.',
      checks: ['Investigation DC 13 of Arcana DC 12: de kranen in de goede volgorde openen = goblins veilig vrij.', 'Openbreken zonder check kan, maar 1d10 goblins verliezen hun geheugen.'],
      buit: 'Het logboek. De dankbaarheid van 50 goblins (vechten mee in de finale).',
      dm: 'Bevrijden kost 1 segment van de ritueelklok. Staat niet op hun kaart: alleen wie tegen de slang in loopt komt hier.' },

    C: { nr: '30d', naam: 'De Maskerhal',
      zien: 'Tientallen grauwe Omuanen in een kring rond een leeg gouden masker op een sokkel.',
      horen: 'Het zachte geschuur van doekjes op goud. Niemand praat.',
      ruiken: 'Poetsolie en wierook.',
      voorlezen: 'Tientallen grauwe Omuanen poetsen in stilte een leeg gouden masker. Als jullie binnenkomen, buigen ze allemaal. Naar Billy.',
      inhoud: ['Het gouden masker: het gezicht van Artesimber.', 'Ziellozen die blijven poetsen, wat er ook gebeurt.', 'Aan de muur: tekeningen van een held met een vriendelijk gezicht. Op de oudste tekening heeft hij slangenogen.'],
      wezens: '20 ziellozen (ongevaarlijk). Ze beantwoorden elke vraag eerlijk, ook aan Ras Nsi later.',
      checks: ['Sleight of Hand DC 13 (Mel): het masker stelen zonder dat de ziellozen gaan jammeren.', 'Insight DC 12: ze buigen voor Billy omdat "de meester op hem lijkt".', 'History DC 15: Artesimber werd nooit met een masker afgebeeld.'],
      buit: 'Het gouden masker van Artesimber (750 gp, en een enorme hint).',
      dm: 'Grote hint voor de onthulling. Laat Billy het masker vasthouden: het past precies. Te precies.' },

    D: { nr: '30e', naam: 'De Gevallen Wachtpost',
      zien: 'Omgegooide tafels, een half opgegeten maaltijd, en twee wachters die elkaar tegelijk lijken te hebben doodgestoken.',
      horen: 'Een speelkaart die nog ronddraait op tafel. Verder niets.',
      ruiken: 'Bloed en koude rijst.',
      voorlezen: 'Een wachtkamer. Omgegooide tafels, een half opgegeten maaltijd, en twee wachters die elkaar tegelijk hebben doodgestoken.',
      inhoud: ['Twee dode wachters: één met Fenthaza\'s groene armband, één zonder.', 'Een wapenrek met 4 speren en 2 schilden.', 'Een briefje op een van de lijken.'],
      wezens: 'Niemand meer levend. 25% kans: een gewonde wachter onder de tafel die smeekt om genade.',
      checks: ['Investigation DC 10: het briefje van Fenthaza: "Laat ze erdoor. Hij verwacht ze."', 'Medicine DC 12: ze stierven minder dan een uur geleden.'],
      buit: 'Speren, schilden, 23 gp en een sleutelbos (opent niets in het doolhof, wel de cellen boven).',
      dm: 'De opstand is overal. Het briefje laat zien dat Fenthaza meer weet dan ze zegt.' },

    F: { nr: '30f', naam: 'De Stille Bron', verborgen: true,
      zien: 'Een ronde bron, helder als glas. Kettingen lopen het water in. Blauw licht beweegt op de muren.',
      horen: 'Absolute stilte. Zelfs je voetstappen verdwijnen.',
      ruiken: 'Regen. Hier, diep onder de grond.',
      voorlezen: 'Een ronde bron, helder als glas. Kettingen lopen het water in. Daaronder beweegt iets met een snavel, heel langzaam, heel moe.',
      inhoud: ['Aquabeak, geketend op de bodem van de bron.', 'Koperen buizen die het water wegpompen, richting het Hart.', 'Vier kettingsloten met slangenkoppen.'],
      wezens: 'Aquabeak (uitgeput, half HP). 2 yuan-ti purebloods die de pomp bewaken.',
      checks: ['Athletics DC 15 of Thieves\' Tools DC 14 per slot (4 sloten).', 'Ozzy bidt tot Eldath: Aquabeak kalmeert vanzelf.', 'Animal Handling DC 13: anders slaat Aquabeak in paniek om zich heen.'],
      buit: 'Aquabeak, het vierde wezen. Met hem kan de fusie (Primordiale Vierling).',
      dm: 'Vrijlaten = Ras Nsi regenereert niet meer in de finale. Staat niet op hun kaart.' },

    G: { nr: '30g', naam: 'De Fluisterhal',
      zien: 'Een hal met gladde, holle muren. Elk geluid rolt rond als in een schelp.',
      horen: 'Je eigen geluid komt terug, maar als een andere stem. Een vriendelijke.',
      ruiken: 'Niets. Helemaal niets, en dat is eng.',
      voorlezen: 'Elk geluid dat je maakt komt terug. Maar niet als jouw stem. Als een andere stem. Een vriendelijke.',
      inhoud: ['Holle muren die stemmen vervormen.', 'Een stenen bank met een uitgesleten plek, alsof iemand hier vaak zat.', 'Een leeg kistje met een haarlok en een briefje: "Voor de held die komt."'],
      wezens: 'Niemand. Alleen de stem.',
      checks: ['Wisdom save DC 13 (Billy): wie faalt, wil per se de stem volgen (de slang mee).', 'Arcana DC 14: geen illusie, maar een opname. Iemand heeft deze woorden hier ooit ingesproken.'],
      buit: 'De haarlok (van Artesimber, echt) en het briefje.',
      dm: 'De muren fluisteren tegen Billy met de stem van Artesimber: "Billy... je bent er bijna. Volg de slang." Het is Ras Nsi die zijn stem heeft nagedaan.' },

    H: { nr: '30h', naam: 'De Schalenkrypte',
      zien: 'Stalen gestalten in nissen langs de muren, elk met een lege schaal in de handen.',
      horen: 'Heel zacht getik van metaal op metaal, als iets dat ademt.',
      ruiken: 'Olie en koude as.',
      voorlezen: 'Stalen gestalten staan roerloos in nissen, elk met een lege schaal in de handen. Hun holle gezichten kijken allemaal dezelfde kant op.',
      inhoud: ['8 Godzoekers, roerloos.', 'Ze kijken allemaal richting het Hart.', 'Op de grond: een gebroken schaal met een blauwe gloed erin.'],
      wezens: '8 Godzoekers. Ongevaarlijk, tenzij iemand ze aanraakt of de gebroken schaal pakt.',
      checks: ['Stealth DC 12 (groep): erdoorheen zonder dat er één z\'n hoofd draait.', 'Arcana DC 15: de blauwe gloed is goddelijke kracht. Ze wachten op meer.'],
      buit: 'De gebroken schaal (wie hem pakt, heeft 8 boze Godzoekers achter zich aan).',
      dm: 'Waarschuwing voor later: bij klok 5 komen ze de finale binnen. Hun blik wijst naar het Hart: een hint voor wie goed oplet.' },

    E: { nr: '31', naam: 'Het Hart', finale: true,
      zien: 'Een ronde zaal. In het midden, op een sokkel van zwarte schubben: een ei zo groot als een kar, met blauw licht erin.',
      horen: 'Het kloppen van het ei. Duizenden stemmen zingen ergens boven je.',
      ruiken: 'Ozon, als vlak voor onweer.',
      voorlezen: 'Een ronde zaal. In het midden, op een sokkel van zwarte schubben: een ei zo groot als een kar. Binnenin beweegt blauw licht. Ras Nsi staat ernaast, en wacht.',
      inhoud: ['Het ei van Dendar.', 'Ras Nsi met de Tand van de Nachtslang.', 'Salida, al geknield.'],
      wezens: 'Ras Nsi, Salida. Zie het finale-doc.',
      checks: ['Zie het finale-doc.'],
      buit: 'Zie het finale-doc.',
      dm: 'Einde van het doolhof en plek van de finale.' },
  },

  // Tekst bij een gewone splitsing of doodlopende gang (willekeurig gekozen)
  splitsingTekst: [
    'De gang splitst. Boven de splitsing kronkelt een gebeitelde slang.',
    'Een kruising. Uit één van de gangen komt een warme wind.',
    'Weer een splitsing. Ergens druppelt water.',
    'De gang deelt zich. Op de vloer: sleepsporen, de ene kant op.',
  ],
  doodTekst: 'Doodlopend. Alleen steen, en een gebeitelde slang die naar achteren kijkt.',
};
