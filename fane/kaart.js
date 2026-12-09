// =====================================================================
//  DE ADER VAN DE NACHTSLANG — de weg naar het Hart van de Slang
//  Dit is het enige bestand dat je hoeft aan te passen voor een andere indeling.
//  (Indeling volgt het doc "Finale: Het Hart van de Slang", sectie "De weg erheen".)
//
//  Coördinaten: het vel is 1000 breed en 1500 hoog, (0,0) is linksboven.
//  De spelers zien alleen hun kaart (Fenthaza's kaart, eigenlijk door Ras Nsi gemaakt),
//  nooit waar ze zijn. Links/rechts/rechtdoor rekent de app zelf uit, vanuit de
//  richting waarin de groep binnenkwam. Dat is de puzzel: zelf bijhouden waar je bent.
// =====================================================================

window.KAART = {
  titel: 'De Ader van de Nachtslang',
  ondertitel: 'kaart, meegegeven door Fenthaza',
  spreuk: '“Volg de slang, en je komt thuis.”',
  breed: 1000,
  hoog: 1500,
  startKijkrichting: 'noord',   // de groep loopt de poort in, de kaart op
  klokMax: 9,                   // ritueelklok (segmenten), telt af

  spelers: ['Mel', 'Billy', 'Ozzy', 'Doris'],

  // ------------------------------------------------------------------
  // KAMERS
  //   nr          nummer uit het doc          spelerNaam  wat op de kaart van de spelers staat
  //   verborgen   staat NIET op hun kaart     splitsing   klein kruispunt
  //   label       waar de naam staat: 'onder' (standaard), 'boven', 'links', 'rechts'
  //   slangWijst  id van de kamer waar de gebeitelde slangenkop naar kijkt (= wat Ras Nsi wil)
  //   voorlezen   tekst om voor te lezen      dm          jouw geheime notities
  // ------------------------------------------------------------------
  kamers: [
    { id: 'poort', nr: 1, naam: 'De Schubbenpoort', spelerNaam: 'Schubbenpoort', x: 500, y: 1395, r: 48, start: true, label: 'links',
      voorlezen: 'Twee stenen slangenkoppen sperren hun bek open. Tussen hun giftanden door loopt een trap omlaag, de warmte in. Verderop liggen wachters in Ras Nsi\'s uniform. Dood.',
      dm: 'Fenthaza\'s opstandige wachters "vangen" de party, zoals afgesproken. Niemand doorzoekt Billy: verdacht. Insight DC 14: de wachters hebben dit geoefend. Geef hier de kaart.' },

    { id: 'kronkel', nr: 2, naam: 'De Kronkelgang', spelerNaam: 'Kronkelgang', x: 500, y: 1190, r: 50, slangWijst: 'ziel',
      voorlezen: 'De gang splitst. Boven de splitsing kronkelt een gebeitelde slang langs het plafond, haar kop naar één kant gedraaid. Uit de muren fluistert iets.',
      dm: 'Eerste splitsing. De muren fluisteren in Billy\'s richting, met de stem van Artesimber: "Billy... je bent er bijna." Opbouw voor de onthulling.' },

    { id: 'wachtpost', naam: 'De Gevallen Wachtpost', spelerNaam: 'Wachtpost', x: 470, y: 950, r: 40,
      voorlezen: 'Een wachtkamer. Omgegooide tafels, een half opgegeten maaltijd, en twee wachters die elkaar tegelijk lijken te hebben doodgestoken.',
      dm: 'Dood spoor (staat wel op hun kaart). Hier zie je de opstand: wachters doodden wachters. Wie de lijken doorzoekt, vindt een briefje van Fenthaza: "Laat ze erdoor. Hij verwacht ze."' },

    { id: 'ziel', nr: 3, naam: 'Kamer van de Ziellozen', spelerNaam: 'Dienerszaal', x: 820, y: 880, r: 54,
      voorlezen: 'Tientallen grauwe Omuanen poetsen in stilte een leeg gouden masker. Als jullie binnenkomen, buigen ze allemaal. Naar Billy.',
      dm: 'Het masker is het gezicht van Artesimber. Ze buigen voor Billy, want "de meester lijkt op hem". Grote hint. Mel kan het masker stelen (Sleight of Hand DC 13).' },

    { id: 'trap', naam: 'De Slangentrap', spelerNaam: 'Trap', x: 760, y: 640, r: 30, splitsing: true, slangWijst: 'ogen', label: 'rechts',
      voorlezen: 'Een wenteltrap omhoog, en een smalle gang die verder het donker in kruipt. Weer een gebeitelde slang, weer kijkt hij één kant op.',
      dm: 'Tweede splitsing. Met de slang mee: naar de Ogenkruising en het Hart. Tegen de slang in: de Schaalgalerij (Godzoekers).' },

    { id: 'ogen', naam: 'De Ogenkruising', spelerNaam: 'Kruising', x: 430, y: 470, r: 30, splitsing: true, slangWijst: 'hart', label: 'links',
      voorlezen: 'Een kruising waar honderden kleine slangenogen in de muur gebeiteld zijn. Ze lijken jullie te volgen. Eén slang is groter dan de rest.',
      dm: 'Derde splitsing. Met de slang mee: rechtstreeks de troonzaal in, via de hoofdingang (iedereen ziet ze binnenkomen). Tegen de slang in: de Stille Bron (Aquabeak). Je hoort hier water druppelen: hint.' },

    { id: 'broed', nr: 4, naam: 'De Broedvaten', spelerNaam: '???', x: 200, y: 1010, r: 52, verborgen: true,
      voorlezen: 'Groene vaten, manshoog, vol troebel vocht. In elk vat drijft iets kleins met grote oren. Eén ervan opent zijn ogen. Gele ogen. Half schubben.',
      dm: 'De 50 gekidnapte goblins, half veranderd in slangvolk. Bevrijden kost 1 segment van de ritueelklok. Ze vechten later mee.' },

    { id: 'bron', nr: 5, naam: 'De Stille Bron', spelerNaam: '???', x: 190, y: 640, r: 52, verborgen: true,
      voorlezen: 'Een ronde bron, helder als glas. Kettingen lopen het water in. Daaronder beweegt iets met een snavel, heel langzaam, heel moe.',
      dm: 'Aquabeak, geketend. Ras Nsi tapt zijn water af om het hart van Dendar te voeden. Vrijlaten = het vierde wezen, fusie mogelijk, en Ras Nsi regenereert niet meer. Ozzy\'s gebed tot Eldath kalmeert hem.' },

    { id: 'schaal', nr: 6, naam: 'De Schaalgalerij', spelerNaam: '???', x: 850, y: 380, r: 50, verborgen: true,
      voorlezen: 'Een lange galerij. Stalen gestalten staan roerloos in een rij, elk met een lege schaal in de handen. Hun holle gezichten kijken allemaal dezelfde kant op: naar het hart.',
      dm: 'Godzoekers. Ze laten de party door, tenzij iemand ze aanraakt. Waarschuwing voor later (bij klok 5 komen ze binnen).' },

    { id: 'hart', nr: 7, naam: 'Het Hart van de Slang', spelerNaam: 'Troonzaal', x: 500, y: 200, r: 80, finale: true, label: 'boven',
      voorlezen: 'Een ronde kuil vol tribunes, vol yuan-ti. In het midden een doolhof van lage muren rond een put. In de put klopt iets. Op een troon aan de rand zit Ras Nsi, met een gouden masker naast zich.',
      dm: 'FINALE. Audiëntie eerst, dan de dolk, dan start de ritueelklok. Zie het doc.' },
  ],

  // ------------------------------------------------------------------
  // GANGEN
  //   bocht   [dx,dy]: hoe ver de gang uitbuigt (0,0 = recht)
  //   geheim  bestaat wel, maar staat niet op hun kaart
  //   stomp   bij een geheime gang: op hun kaart staat een stukje gang dat ophoudt (hint!)
  //   nep     staat op hun kaart, maar bestaat niet
  // ------------------------------------------------------------------
  gangen: [
    { a: 'poort', b: 'kronkel' },
    { a: 'kronkel', b: 'wachtpost' },
    { a: 'kronkel', b: 'ziel', bocht: [30, 40] },
    { a: 'kronkel', b: 'broed', bocht: [-30, 40], geheim: true, stomp: true },
    { a: 'ziel', b: 'trap', bocht: [30, 0] },
    { a: 'trap', b: 'ogen', bocht: [0, 40] },
    { a: 'ogen', b: 'hart' },
    { a: 'ogen', b: 'bron', bocht: [0, 30], geheim: true, stomp: true },
    { a: 'trap', b: 'schaal', bocht: [40, 0], geheim: true, stomp: true },
    { a: 'schaal', b: 'hart', bocht: [20, -40], geheim: true },
    { a: 'broed', b: 'bron', bocht: [-30, 0], geheim: true },
    { a: 'bron', b: 'hart', bocht: [-40, -40], geheim: true },
  ],
};
