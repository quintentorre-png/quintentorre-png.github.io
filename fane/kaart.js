// =====================================================================
//  DE KRONKELS VAN UBTAO — het doolhof onder de ritueelkamer van de Fane
//  Dit is het enige bestand dat je hoeft aan te passen.
//
//  Het doolhof is getekend met tekens, één teken per vak (1 vak = 5 voet):
//    #  rots          .  gang          S  startpunt (als je geen startHal gebruikt)
//    een HOOFDLETTER  een hal (alle vakken met dezelfde letter vormen samen één hal)
//  Je kunt gangen bijtekenen of dichtzetten door tekens te veranderen.
//
//  De spelers zien deze kaart (zonder de verborgen hallen), nooit waar ze zijn.
//  De app loopt zelf door een gang tot de volgende splitsing, hal of doodlopend eind,
//  en rekent links/rechtdoor/rechts uit vanuit de looprichting. Zelf bijhouden = de puzzel.
//  De gebeitelde slangenkop bij elke splitsing wijst altijd de kortste weg naar de uitgang
//  (de weg van Ras Nsi). Wie tegen de slang in loopt, vindt de verborgen hallen.
// =====================================================================

window.KAART = {
  titel: 'De Kronkels van Ubtao',
  ondertitel: 'onder de bloedpoel van de Fane',
  startHal: 'Z',                 // waar de groep binnenkomt (of zet een S in het doolhof)
  startKijkrichting: 'zuid',     // noord, oost, zuid of west
  uitgang: 'E',                  // de hal waar het doolhof eindigt
  klokMax: 9,                    // ritueelklok (segmenten), telt af
  spelers: ['Mel', 'Billy', 'Ozzy', 'Doris'],

  doolhof: [
    '###########################',
    '#.......#..ZZZZZ......#...#',
    '###.###.#.#ZZZZZ###.#.#.#.#',
    '#...#.#...#ZZZZZ....#.#.#.#',
    '#.###.#.#############.###.#',
    '#...#.......#.............#',
    '#.#.#####.#.#############.#',
    '#.#FFFFF#.#.......#GGGGG..#',
    '###FFFFF#########.#GGGGG###',
    '#..FFFFF#.......#..GGGGG..#',
    '#.#.###.#.#.#####.#####.#.#',
    '#.#...#.....#...#.....#...#',
    '#.###.#######.#.###.#.#.#.#',
    '#.............#.....#.#...#',
    '#.###################.#.###',
    '#.....#...#EEEEE#...#.#...#',
    '#.###.#.#.#EEEEE#.#.#.###.#',
    '#..DDD..#.#EEEEE..#.#HHH#.#',
    '###DDD###.#EEEEE###.#HHH#.#',
    '#.#DDD#...#EEEEE#...#HHH..#',
    '#.###.#.###.###.###.#.###.#',
    '#...#.#...#.#.#.#.#...#...#',
    '#.###.###.#.#.#.#.###.#.###',
    '#.......#.#.#...#.....#.#.#',
    '#.#######.#.#####.#####.#.#',
    '#.#.#.....#.#......CCCCC..#',
    '#.#.#.#####.#.#.###CCCCC#.#',
    '#.#BBBBB..#.#.#...#CCCCC#.#',
    '#.#BBBBB#.#.#.###.#.#####.#',
    '#.#BBBBB#.#.....#.#.#...#.#',
    '#####.###.#.#####.###.#.#.#',
    '#.#.#.###.#AAAAA#...#.#.#.#',
    '#.#.#.###.#AAAAA###.#.#.#.#',
    '#...#.###.#AAAAA#...#.#.#.#',
    '#.###.###.#.###.#.#.#.#.#.#',
    '#.....###...#...#.....#...#',
    '###########################'
  ],

  hallen: {
    A: { naam: 'De Kronkelhal', spelerNaam: 'Kronkelhal',
      voorlezen: 'Een lage hal met een plafond van ineengedraaide stenen slangen. Zes gangen kijken je aan als zes open bekken.',
      dm: 'Eerste hal. Laat ze hier de kaart goed bekijken. Wie de slangen op het plafond volgt, ziet dat ze allemaal één kant op kronkelen.' },
    B: { naam: 'De Verzonken Vaten', verborgen: true,
      voorlezen: 'Groene vaten, manshoog, vol troebel vocht. In elk vat drijft iets kleins met grote oren. Eén ervan opent zijn ogen. Gele ogen. Half schubben.',
      dm: 'De 50 gekidnapte goblins, half veranderd in slangvolk. Bevrijden kost 1 segment van de ritueelklok. Ze vechten later mee. (Staat niet op hun kaart.)' },
    C: { naam: 'De Maskerhal', spelerNaam: 'Dienershal',
      voorlezen: 'Tientallen grauwe Omuanen poetsen in stilte een leeg gouden masker. Als jullie binnenkomen, buigen ze allemaal. Naar Billy.',
      dm: 'Het masker is het gezicht van Artesimber. "De meester lijkt op hem." Grote hint. Mel kan het masker stelen (Sleight of Hand DC 13).' },
    D: { naam: 'De Gevallen Wachtpost', spelerNaam: 'Wachtpost',
      voorlezen: 'Omgegooide tafels, een half opgegeten maaltijd, en twee wachters die elkaar tegelijk lijken te hebben doodgestoken.',
      dm: 'De opstand: wachters doodden wachters. Op een lijk een briefje van Fenthaza: "Laat ze erdoor. Hij verwacht ze."' },
    F: { naam: 'De Stille Bron', verborgen: true,
      voorlezen: 'Een ronde bron, helder als glas. Kettingen lopen het water in. Daaronder beweegt iets met een snavel, heel langzaam, heel moe.',
      dm: 'Aquabeak, geketend. Ras Nsi tapt zijn water af voor het hart van Dendar. Vrijlaten = vierde wezen, fusie mogelijk. (Staat niet op hun kaart.)' },
    G: { naam: 'De Fluisterhal', spelerNaam: 'Echohal',
      voorlezen: 'Elk geluid dat je maakt komt terug. Maar niet als jouw stem. Als een andere stem. Een vriendelijke.',
      dm: 'De muren fluisteren tegen Billy, met de stem van Artesimber: "Billy... je bent er bijna. Volg de slang." Opbouw voor de onthulling.' },
    H: { naam: 'De Schalenkrypte', spelerNaam: 'Krypte',
      voorlezen: 'Stalen gestalten staan roerloos in een rij, elk met een lege schaal in de handen. Hun holle gezichten kijken allemaal dezelfde kant op.',
      dm: 'Godzoekers. Ze laten de party door, tenzij iemand ze aanraakt. Ze kijken richting het ei: een hint voor wie goed oplet.' },
    Z: { naam: 'Onder de Bloedpoel', spelerNaam: 'Bloedval',
      voorlezen: 'Jullie vallen door warm, rood water en landen op natte steen. Boven je sluit de poel zich als een oog. Overal om je heen: gangen.',
      dm: 'Startpunt. Ras Nsi dook hier vóór hen in. Laat ze de kaart bekijken: de rode cirkel in het midden is het ei.' },
    E: { naam: 'Het Ei van Dendar', spelerNaam: 'Het Hart', finale: true,
      voorlezen: 'Een ronde zaal. In het midden, op een sokkel van zwarte schubben: een ei zo groot als een kar. Binnenin beweegt blauw licht. Ras Nsi staat ernaast, en wacht.',
      dm: 'Einde van het doolhof en plek van de finale. Zie het finale-doc.' },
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
