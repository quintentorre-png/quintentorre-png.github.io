/* show.js — het verloop: start (QR) → filmpje → puzzel (15 min) → keuze → naaigame → slot. */
(function () {
  const $ = s => document.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const D = window.DECOR, R = E.R;
  const show = s => $(s).classList.remove('hidden'), hide = s => $(s).classList.add('hidden');
  let phase = 'start';

  // ------------------------------------------------------------ overslaan (spelleider Shift+N)
  let skipRej = null, skipP = null;
  function armSkip() { skipP = new Promise((_, rej) => { skipRej = rej; }); skipP.catch(() => {}); }
  armSkip();
  const w = p => Promise.race([p, skipP]);          // wachten, maar Shift+N breekt af
  // Spatie / tik op de telefoon: de huidige wachttijd inkorten (zonder de stap af te breken)
  let nudgeRes = [];
  const nudgeP = () => new Promise(r => nudgeRes.push(r));
  function nudge() { const a = nudgeRes; nudgeRes = []; a.forEach(f => f()); }
  const wn = p => w(Promise.race([p, nudgeP()]));
  const ws = ms => wn(sleep(ms));
  function skipStep() { if (skipRej) { const r = skipRej; armSkip(); r('SKIP'); } }

  // ------------------------------------------------------------ telefoon
  let LINK = null, phoneOK = false; const H = { code: null, knop: null };
  try {
    if (window.JopieLink) LINK = JopieLink.host({
      key: CONFIG.linkKey,
      onMessage: m => {
        if (m.t === 'stuur' || m.t === 'voet') { const f = $('#gameWrap iframe'); if (f && f.contentWindow) f.contentWindow.postMessage(Object.assign({ type: 'ctrl' }, m), '*'); return; }
        if (m.t === 'code' && H.code) H.code(String(m.v || ''));
        if (m.t === 'knop' && H.knop) H.knop(m.i | 0);
      },
      onStatus: s => {
        phoneOK = s === 'verbonden';
        $('#qrwrap').classList.toggle('ok', phoneOK);
        $('#qrtxt').innerHTML = phoneOK ? 'Telefoon verbonden ✔<br><small>Tik op de telefoon op Start om te testen, of klik Haardvuur aan.</small>' : 'Telefoon: nog niet verbonden.<br><small>(Dit is dezelfde code als op het briefje.)</small>';
        $('#helpStat').textContent = 'Telefoon: ' + (phoneOK ? 'verbonden ✔' : s);
        $('#phoneStat').classList.toggle('weg', s === 'weg' && phase !== 'start');
      }
    });
  } catch (e) { LINK = null; }
  const phone = (mode, data = {}) => { if (LINK) try { LINK.setMode(mode, data); } catch (e) {} };
  const melding = t => { if (LINK) try { LINK.melding(t); } catch (e) {} };
  const tril = ms => { if (LINK) try { LINK.tril(ms); } catch (e) {} };
  // één knop-afhandeling voor de telefoon: start, verder tikken, keuzes
  let keuzeRes = null, beganAt = 0;
  H.knop = i => {
    if (phase === 'start' || phase === 'vuur') return begin();
    if (phase === 'keuze' && keuzeRes) return keuzeRes(i);
    if (Date.now() - beganAt < 3500) return; // de Start-tik niet laten doorschieten
    if (phase === 'code' || phase === 'game' || phase === 'einde') return;
    verder();
  };
  if (LINK) {
    show('#qrwrap'); $('#qr').appendChild(LINK.qrCanvas(330));
    phone('keuze', { knoppen: ['▶ Start!'] });
  }
  // Spatie of telefoon-tik: zin afmaken / volgende zin / wachten overslaan
  function verder() { if (skipLine) skipLine(); else nudge(); }

  // ------------------------------------------------------------ tekstvak
  let skipLine = null;
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // familienamen krijgen een eigen kleur (Q): woord → klasse
  const NAAMKLEUR = { jopie: 'jopie', jolanda: 'jopie', jo: 'jopie', mark: 'mark', storm: 'storm', bobby: 'bobby', vera: 'oma', ada: 'oma', oma: 'oma', macho: 'macho', nico: 'nico', lou: 'lou' };
  const NAAM_RE = new RegExp('(\\bjoop\\b|(?<![\\wÀ-ÿ])(?:' + Object.keys(NAAMKLEUR).join('|') + ')(?![\\wÀ-ÿ]))', 'i');
  const naamKlasse = w => NAAMKLEUR[String(w).toLowerCase()];
  // tekst → losse letters (zodat ze één voor één verschijnen), met JOOP in eigen letter
  function letters(text) {
    let html = '', n = 0;
    const parts = text.split(NAAM_RE);
    for (const part of parts) {
      if (/^joop$/i.test(part)) { html += '<span class="joop">' + 'JOOP'.split('').map(c => `<span class="c" data-i="${n++}">${c}</span>`).join('') + '</span>'; }
      else if (naamKlasse(part)) { html += `<span class="naam n-${naamKlasse(part)}">` + [...part].map(c => `<span class="c" data-i="${n++}">${esc(c)}</span>`).join('') + '</span>'; }
      else for (const c of part) html += `<span class="c" data-i="${n++}">${c === ' ' ? ' ' : esc(c)}</span>`;
    }
    return { html, n };
  }
  window.joopify = t => esc(t).replace(/\bjoop\b/gi, '<span class="joop">JOOP</span>');
  const phoneTekstModus = () => !['code', 'keuze', 'game', 'einde'].includes(phase);
  async function say(who, text, o = {}) {
    const d = $('#dlg'); d.className = (who || '') + (o.cls ? ' ' + o.cls : '');
    void d.offsetWidth; d.classList.add('in');
    const nm = d.querySelector('.nm'); nm.textContent = NAMEN[who] || ''; d.querySelector('.name').style.display = NAMEN[who] ? '' : 'none';
    const tx = d.querySelector('.txt'); const L = letters(text); tx.innerHTML = L.html;
    const cs = tx.querySelectorAll('.c');
    const a = E.get(who); if (a) a.talk = 1;
    if (phoneTekstModus()) phone('keuze', { knoppen: ['Verder ▶'], tekst: (NAMEN[who] ? NAMEN[who] + ': ' : '') + text });
    let skip = false; skipLine = () => { skip = true; };
    const cps = CONFIG.tekstSnelheid; let i = 0;
    try {
      while (i < cs.length && !skip) {
        cs[i].classList.add('v'); if (cs[i].parentNode.classList.contains('joop')) cs[i].parentNode.classList.add('v'); const ch = cs[i].textContent; i++;
        if (i % 2 === 0 && /[a-zà-ü]/i.test(ch)) SND.blip(who, ch);
        const next = cs[i] ? cs[i].textContent : ' ';
        await w(sleep(/[,.?!…]/.test(ch) && /\s/.test(next) ? 1000 / cps * 6 : 1000 / cps));
      }
      cs.forEach(c => c.classList.add('v')); tx.querySelectorAll('.joop').forEach(j => j.classList.add('v')); if (a) a.talk = 0; d.classList.add('klaar');
      skip = false; const hold = (CONFIG.leesTijd + text.length * (CONFIG.leesPerLetter ?? .035)) * 1000, t0 = Date.now();
      // tekst gaat pas verder als Jopie op Verder drukt (of Spatie); alleen tijdens de puzzel lopen de grapjes op de achtergrond vanzelf door
      const wachtOpDruk = !o.auto && phase !== 'code';
      while (!skip && (wachtOpDruk || Date.now() - t0 < hold)) await w(sleep(50));
    } finally { if (a) a.talk = 0; skipLine = null; if (!o.keep) d.classList.add('hidden'); }
  }
  async function lines(arr, o) { for (const [who, t] of arr) await say(who, t, o); }
  function titel(t) { const el = $('#titel'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; setTimeout(() => el.classList.add('hidden'), 4000); }
  const fadeTo = (v, ms = 900) => w(E.tween(E, { fade: v }, ms));

  // ------------------------------------------------------------ helpers voor scènes
  // een kant-en-klare achtergrond (480x270) iets groter en ver weg, zodat de camera kan bewegen
  const bgImg = (img, p = .2) => ({ img, p, x: -60, y: -34, w: 600, h: 338, blur: 1 }); // foto-platen bijna scherp: de plek moet herkenbaar zijn
  // lichtjes op een foto-plaat: punten in plaatjes-coördinaten (480x270) → wereld (zelfde schaal als bgImg)
  const fotoPt = (px, py) => [-60 + px * 1.25, -34 + py * 1.25];
  function fotoLichten(img, lijst) {
    const im = E.img[img]; if (!im || !/foto_/.test(im._src || im.src || '')) return false;
    lijst.forEach(([px, py, r, c]) => { const [x, y] = fotoPt(px, py); D.lights.push({ x, y, r, c, layer: 'foto' }); });
    return true;
  }
  // HD-2D voorgrond (wazige takken, hekjes, struiken, lantaarn) vlak voor de lens
  const fg = (soort, seed, opt) => { const v = D.voorgrond(soort, seed, opt); return { canvas: v.canvas, x: v.x, y: 0, p: 1.8, scr: true, blur: 5 }; };
  function cnvOf(c) { return c.getContext('2d'); }
  function glowFrom(map) {
    return (gg, t, view) => {
      gg.globalCompositeOperation = 'lighter';
      for (const [layer, p, ox, oy, amp] of map) {
        view(p);
        D.lights.forEach((l, i) => {
          if (l.layer !== layer) return;
          const a = (amp || .55) * (.8 + .2 * Math.sin(t * 1.7 + i));
          const gr = gg.createRadialGradient(l.x + ox, l.y + oy, 0, l.x + ox, l.y + oy, l.r);
          gr.addColorStop(0, `rgba(${l.c},${a})`); gr.addColorStop(1, `rgba(${l.c},0)`);
          gg.fillStyle = gr; gg.fillRect(l.x + ox - l.r, l.y + oy - l.r, l.r * 2, l.r * 2);
        });
      }
      gg.globalCompositeOperation = 'source-over';
    };
  }
  // Maten bij het huis: groot, zodat ze niet verdwijnen tegen de gevel.
  const SZ = { coco: 118, pieture: 98, paard: 128, rijden: 176 };
  // Ozosnel (het paard van de Sint) met Coco erop en Pieture achterop. Geen slee: dit is geen kerstman.
  function paardActors(x, y, h = 92) {
    const rijden = E.has('rijden');
    const sl = E.actor('paard', { img: rijden ? 'rijden' : 'paard', x, y, h, p: 1, z: 10, shadow: false, bob: 1.2, bobSpeed: 2.6, hideMissing: true });
    const co = E.actor('coco', { h: SZ.coco, p: 1, z: 11, alpha: 0 }), pi = E.actor('pieture', { h: SZ.pieture, p: 1, z: 11, alpha: 0 });
    co.inSlee = pi.inSlee = true;
    if (!rijden) { // reserve: los paard, figuren erop gezet (bovenlijf boven de rug)
      Object.assign(co, { alpha: 1, idle: false, z: 9, h: h * .9, seat: [-.15, -.25, .6], shadow: false });
      Object.assign(pi, { alpha: 1, idle: false, z: 8, h: h * .75, seat: [-.36, -.22, .55], shadow: false });
    }
    return { sl, co, pi };
  }
  const sleeActors = paardActors;
  function followSlee(sl, co, pi, camFollow) {
    return () => {
      const bob = Math.sin(E.t * 2.6) * 1.2;
      [co, pi].forEach((a, i) => {
        if (!a.inSlee) return;
        if (!a.seat) { a.x = sl.x; a.y = sl.y; return; }
        a.x = sl.x + a.seat[0] * sl.h; a.y = sl.y + a.seat[1] * sl.h + bob + Math.abs(Math.sin(E.t * 9 + i)) * -1.2; a.flip = false;
        const cut = sl.y - a.seat[2] * sl.h + bob; a.clip = [a.x - 300, cut - 400, 600, 400];
      });
      if (camFollow.on) E.cam.x += (sl.x + camFollow.dx - E.cam.x) * .06, E.cam.y += (sl.y - 40 + camFollow.dy - E.cam.y) * .04;
    };
  }
  // van het paard af: rijdend paard wordt een staand paard (ademt, zwiept met zijn staart), Coco en Pieture springen eraf
  function afstijgen(sl, co, pi) {
    sl.img = E.has('paard_staand') ? 'paard_staand' : sl.img; sl.h = SZ.paard; sl.bob = 0; sl.fps = undefined; sl.idleLoop = true;
    [co, pi].forEach(a => Object.assign(a, { inSlee: false, clip: null, seat: null, shadow: true, idle: undefined, alpha: 1, z: 11, flip: false }));
    co.h = SZ.coco; pi.h = SZ.pieture; co.x = sl.x + 40; co.y = sl.y + 2; pi.x = sl.x + 10; pi.y = sl.y + 4;
    co.sq = .1; pi.sq = .14; E.tween(co, { sq: 0 }, 420, 'back'); E.tween(pi, { sq: 0 }, 420, 'back');
    
  }
  // opstijgen: duo loopt naar het paard en zit erop; paard stapt aan en galoppeert weg
  async function opstijgen(sl, co, pi) {
    walkTo(co, [sl.x + 30, sl.y + 2], 1500); await walkTo(pi, [sl.x + 8, sl.y + 3], 1600);
    if (E.has('rijden')) { co.alpha = pi.alpha = 0; sl.img = E.has('rijden_stil') ? 'rijden_stil' : 'rijden'; sl.h = SZ.rijden; sl.idleLoop = false; }
    else { co.seat = [-.15, -.25, .6]; pi.seat = [-.36, -.22, .55]; co.h = sl.h * .9; pi.h = sl.h * .75; sl.img = 'paard'; }
    co.inSlee = pi.inSlee = true; co.shadow = pi.shadow = false; 
  }
  // lopen met loop-animatie (als die er is)
  async function walkTo(a, [x, y], ms) {
    if (!a) return; a.walking = true; a.flip = x < a.x;
    await E.tween(a, { x, y }, ms, 'lin'); a.walking = false;
  }

  // ------------------------------------------------------------ scènes
  function sceneLucht() {
    D.lights = [];
    const layers = [];
    if (E.img.bg_lucht) layers.push(bgImg('bg_lucht'));
    else {
      layers.push({ canvas: D.sky(1400, 270, 3), p: .05, x: -300, y: 0 });
      const far = D.town(1100, 270, 214, { seed: 9, min: 8, var: 14, lit: .3, layer: 'far', col: '#121834', roof: '#19203f' });
      const fx = cnvOf(far); D.watertoren(fx, 520, 214, '#121834'); D.churchAndTower(fx, 240, 214, '#121834');
      const wat = D.water(1100, 270, 216); fx.drawImage(wat, 0, 0);
      layers.push({ canvas: far, p: .25, x: -150, y: 10 });
    }
    layers.push(fg('lucht', 3));
    fotoLichten('bg_lucht', [[323, 150, 18, '255,190,120'], [12, 186, 10, '255,90,70']]);
    return { layers, glow: glowFrom([['far', .25, -150, 10, .5], ['foto', .2, 0, 0, .5]]) };
  }
  function sceneStudios() {
    D.lights = [];
    const layers = [];
    if (E.img.bg_studios) layers.push(bgImg('bg_studios'));
    else {
      layers.push({ canvas: D.sky(1400, 270, 5), p: .05, x: -300, y: 0 });
      layers.push({ canvas: D.town(1200, 270, 230, { seed: 4, min: 6, var: 10, lit: .2, layer: 'far', col: '#10152e' }), p: .2, x: -200, y: 8 });
      layers.push({ canvas: D.studios(1100, 270, 236), p: .45, x: -150, y: 10 });
    }
    layers.push(fg('straat', 11, { lantaarn: true }));
    const foto = fotoLichten('bg_studios', [[235, 197, 34, '220,235,255'], [295, 128, 16, '255,230,190'], [165, 140, 22, '255,200,140'], [120, 160, 10, '255,200,140'], [420, 150, 12, '255,210,160']]);
    // lichtbundels (Storm en Mark aan het werk): bij de foto vanaf de daken van de studio's
    const beams = foto ? [[fotoPt(110, 40)[0], 0], [fotoPt(200, 50)[0], 1.3], [fotoPt(300, 115)[0], 2.1], [fotoPt(360, 125)[0], 3.7], [fotoPt(430, 140)[0], 4.4]]
                       : [[-40, 0], [120, 1.3], [330, 2.1], [520, 3.7], [700, 4.4], [880, 5.3]];
    const beamY = foto ? [fotoPt(0, 40)[1], fotoPt(0, 50)[1], fotoPt(0, 115)[1], fotoPt(0, 125)[1], fotoPt(0, 140)[1]] : null;
    const beamCol = ['255,240,200', '160,220,255', '255,150,230', '255,240,200', '150,255,220', '255,200,150'];
    const over = (g, t, view) => {
      view(foto ? .2 : .45); g.globalCompositeOperation = 'lighter';
      beams.forEach(([bx, ph], i) => {
        const ang = Math.sin(t * .5 + ph) * .45, x0 = foto ? bx : bx + 40, y0 = foto ? beamY[i] : 230, len = 380;
        const x1 = x0 + Math.sin(ang) * len, y1 = y0 - Math.cos(ang) * len, wdt = 34;
        const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${beamCol[i]},.38)`); gr.addColorStop(1, `rgba(${beamCol[i]},0)`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 2, y0); g.lineTo(x1 - wdt * Math.cos(ang), y1 - wdt * Math.sin(ang)); g.lineTo(x1 + wdt * Math.cos(ang), y1 + wdt * Math.sin(ang)); g.lineTo(x0 + 2, y0); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    };
    return { layers, over: (!E.img.bg_studios || foto) ? over : null, glow: glowFrom([['mid', .45, -150, 10, .8], ['far', .2, -200, 8, .4], ['foto', .2, 0, 0, .7]]) };
  }
  function sceneDorp() {
    D.lights = [];
    const layers = [];
    if (E.img.bg_dorp) layers.push(bgImg('bg_dorp'));
    else {
      layers.push({ canvas: D.sky(1400, 270, 8), p: .05, x: -300, y: 0 });
      const far = D.town(1200, 270, 200, { seed: 13, min: 10, var: 16, lit: .4, layer: 'far' }); D.churchAndTower(cnvOf(far), 610, 200, '#141a33');
      layers.push({ canvas: far, p: .25, x: -200, y: 0 });
      const mid = D.town(1100, 270, 232, { seed: 21, min: 18, var: 20, lit: .45, layer: 'mid', col: '#191f3d', roof: '#232a50' });
      D.binding(cnvOf(mid), 560, 232);
      layers.push({ canvas: mid, p: .55, x: -150, y: 0 });
      layers.push({ canvas: D.roofsNear(1400, 300, 290, 41), p: 1.5, x: -300, y: 0 });
    }
    layers.push(fg('straat', 23, { lantaarn: true }));
    fotoLichten('bg_dorp', [[387, 137, 16, '255,215,150'], [282, 110, 10, '255,200,120'], [235, 212, 9, '255,190,110'], [265, 205, 9, '255,190,110'], [300, 237, 12, '255,180,100'], [120, 250, 8, '255,200,140']]);
    return { layers, glow: glowFrom([['far', .25, -200, 0, .45], ['mid', .55, -150, 0, .6], ['binding', .55, -150, 0, .9], ['near', 1.5, -300, 0, .7], ['foto', .2, 0, 0, .75]]) };
  }
  // huis 42: achtergrond-afbeelding (344x192 of eigen art) over de hele wereld
  const HUIS = { x: -24, y: -14, w: 528, h: 297 };
  function huisRect(ix, iy, iw, ih) { // rechthoek in plaatjes-coördinaten (344x192) → wereld
    const im = E.img.bg_huis, sx = HUIS.w / (im ? im.width : 344), sy = HUIS.h / (im ? im.height : 192);
    return [HUIS.x + ix * sx, HUIS.y + iy * sy, iw * sx, ih * sy];
  }
  // posities in het huis (plaatjes-coördinaten van huis42_1_frontaal.png; art/film/film.js mag ze overschrijven)
  const OUDHUIS = { raamBeneden: [134, 104, 56, 36], zolderRaam: [152, 26, 40, 11], deur: [208, 108, 18, 42], stoep: 168, lamp: [77, 58] };
  const NIEUWHUIS = { raamBeneden: [222, 100, 94, 80], zolderRaam: [222, 16, 25, 36], deur: [182, 128, 20, 60], stoep: 222, lamp: [117, 80] };
  let HP = NIEUWHUIS;
  function kiesHP() { const im = E.img.bg_huis; HP = Object.assign({}, im && im.width === 344 ? OUDHUIS : NIEUWHUIS, (window.FILM_ART && window.FILM_ART.huis) || {}); }
  function sceneHuis() {
    D.lights = [];
    const r = huisRect(...HP.raamBeneden), z = huisRect(...HP.zolderRaam);
    const layers = [
      { img: 'bg_huis', p: .9, x: HUIS.x, y: HUIS.y, w: HUIS.w, h: HUIS.h },
      { canvas: D.snowFront(800, 60, 18), p: 1.3, x: -160, y: 262 }
    ];
    D.lights.push({ x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, r: 55, c: '255,180,90', layer: 'huis' }, { x: z[0] + z[2] / 2, y: z[1] + z[3] / 2, r: 26, c: '255,200,120', layer: 'huis' });
    const lp = huisRect(HP.lamp[0], HP.lamp[1], 1, 1); D.lights.push({ x: lp[0], y: lp[1], r: 40, c: '255,190,100', layer: 'huis' }); // lantaarn
    // groot woonkamerraam: binnenkant achter het gezin, bank/stoel + kozijn ervoor
    const R0 = huisRect(...HP.raamBeneden), rm = maakRaam(HP.raamBeneden[2], HP.raamBeneden[3]);
    layers.push({ paint: (g, t) => { rm.tick(t); g.imageSmoothingEnabled = false; g.drawImage(rm.binnen, R0[0], R0[1], R0[2], R0[3]); }, p: .9 });
    layers.push({ canvas: rm.voor, p: .9 + .0055, x: R0[0], y: R0[1], w: R0[2], h: R0[3] });
    layers.push(fg('straat', 7));
    const glow = glowFrom([['huis', .9, 0, 0, .55]]);
    return { layers, glow, tick: famTick };
  }
  // Het woonkamerraam (in pixels van het huisplaatje, dus pixel-art als het geschaald wordt):
  // warme kamer met slinger, schilderij en staande lamp; ervoor een fauteuil (oma) en een bank (Mark, Storm, Bobby).
  function maakRaam(w, h) {
    // naar de echte woonkamer (foto van Q): saliegroen/grijze muren, wandlampje met licht omhoog en omlaag,
    // schoorsteen met elektrische haard (blauw-rode vlammen) in een witte bank, tv op een houten blok, grote plant.
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const P = (c, x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); };
    const basis = mk(), c = basis.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7f8a80'); gr.addColorStop(.7, '#a3ad9f'); gr.addColorStop(1, '#8d958a');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    P(c, 0, h * .78, w, h * .22, '#b9b3a8');                                   // vloer
    // wandlamp links met lichtbundels
    const lx = w * .2, ly = h * .3;
    c.fillStyle = 'rgba(255,225,170,.35)'; c.beginPath(); c.moveTo(lx - 1, ly); c.lineTo(lx + 2, ly); c.lineTo(lx + 6, ly - 14); c.lineTo(lx - 5, ly - 14); c.fill();
    c.beginPath(); c.moveTo(lx - 1, ly + 3); c.lineTo(lx + 2, ly + 3); c.lineTo(lx + 6, ly + 16); c.lineTo(lx - 5, ly + 16); c.fill();
    P(c, lx - 1, ly - 1, 3, 4, '#6d675f'); P(c, lx, ly + 3, 1, 1, '#fff2c8');
    // schoorsteen: groene platen met naden
    const sx = w * .38, sw = w * .3;
    P(c, sx, 0, sw, h * .56, '#8ea58c'); P(c, sx + sw * .5, 0, 1, h * .56, '#7c9379'); P(c, sx + sw * .25, 0, 1, h * .56, '#98ae95'); P(c, sx + sw - 1, 0, 1, h * .56, '#71856e');
    for (let y = 2; y < h * .55; y += 4) { P(c, sx + 2, y, 1, 1, '#6f826c'); P(c, sx + sw - 3, y, 1, 1, '#6f826c'); }
    // haard-kast (zwart), witte bank eronder
    P(c, sx, h * .56, sw, h * .13, '#121418');
    P(c, sx - 4, h * .69, sw + 8, h * .07, '#eceae4'); P(c, sx - 4, h * .76, sw + 8, 1, '#c9c6bd');
    P(c, sx + sw - 6, h * .64, 5, 4, '#6fb8ff');                               // klokje
    // tv op houten blok links
    P(c, 1, h * .48, w * .2, h * .16, '#0b0b0d'); P(c, 2, h * .49, w * .2 - 2, 1, '#2a2d34');
    P(c, 3, h * .64, w * .1, h * .14, '#8a5a34'); P(c, 3, h * .64, w * .1, 1, '#a56f44');
    // grote plant rechts
    const px = w * .86;
    P(c, px, h * .7, 6, h * .1, '#d9d6cf');
    [[-6, -.22, 7, 3], [2, -.32, 8, 3], [-3, -.42, 6, 3], [4, -.12, 9, 3], [-8, -.05, 8, 2], [0, -.5, 5, 3]].forEach(([dx, dy, ww, hh], i) => { P(c, px + dx, h * (.7 + dy), ww, hh, i % 2 ? '#2f5a33' : '#24482a'); P(c, px + 2, h * (.7 + dy), 1, h * -dy, '#2a4a2c'); });
    // de kamer zelf (met bewegende vlammen), wordt telkens opnieuw getekend
    const bin = mk(), b = bin.getContext('2d');
    const fx = Math.round(sx + 2), fy = Math.round(h * .58), fw = Math.round(sw - 4), fh = Math.round(h * .1);
    let tLast = 0;
    const tekenVuur = t => {
      if (t - tLast < .09) return; tLast = t;
      b.clearRect(0, 0, w, h); b.drawImage(basis, 0, 0);
      for (let x = 0; x < fw; x++) {
        const hh = Math.max(1, Math.round(fh * (.35 + .45 * Math.abs(Math.sin(x * .9 + t * 7 + Math.sin(x * 2.3 + t * 3))))));
        for (let y = 0; y < hh; y++) { const k = y / hh; b.fillStyle = k < .35 ? '#ff4a2a' : k < .6 ? (x % 3 ? '#ff8a3a' : '#5a6bff') : (x % 2 ? '#3d4dff' : '#8a5cff'); b.fillRect(fx + x, fy + fh - 1 - y, 1, 1); }
      }
      b.fillStyle = '#5a1e10'; b.fillRect(fx, fy + fh - 1, fw, 1);
      b.fillStyle = 'rgba(120,120,255,.10)'; b.fillRect(sx - 4, h * .69, sw + 8, 3);
    };
    tekenVuur(1);
    // voorkant: bank (warm grijs) met schapenvacht en kussens, ronde houten bijzettafel, kozijn
    const voor = mk(), v = voor.getContext('2d');
    const sofaTop = Math.round(h * .7), stoelTop = Math.round(h * .68);
    P(v, 2, stoelTop, w * .23, h - stoelTop, '#8a6a4a'); P(v, 3, stoelTop + 1, w * .23 - 2, 2, '#a3805a');      // fauteuil oma (cognac)
    P(v, 1, stoelTop + 5, 4, h, '#6f5238'); P(v, w * .23 - 1, stoelTop + 5, 4, h, '#6f5238');
    P(v, w * .63, sofaTop, w * .36, h - sofaTop, '#7d7872'); P(v, w * .63 + 1, sofaTop + 1, w * .36 - 2, 2, '#948f88');   // bank
    for (let i = 1; i < 3; i++) P(v, w * .63 + w * .36 * i / 3, sofaTop + 3, 1, h, 'rgba(0,0,0,.18)');
    P(v, w * .61, sofaTop + 4, 4, h, '#66615b'); P(v, w * .96, sofaTop + 4, 4, h, '#66615b');
    for (let i = 0; i < 26; i++) P(v, w * .64 + (i * 7 % 9), sofaTop - 2 + (i * 5 % 6), 2, 2, i % 3 ? '#c9bfb2' : '#9e9285');   // schapenvacht
    P(v, w * .77, sofaTop - 3, 5, 4, '#d8c7a8'); P(v, w * .88, sofaTop - 3, 5, 4, '#b9c7b4');                       // kussens
    P(v, w * .3, h * .84, 10, 2, '#a7774a'); P(v, w * .3 + 5, h * .86, 1, h, '#2a2420'); P(v, w * .3 + 2, h * .82, 3, 2, '#e8c9c4');                          // bijzettafel
    v.fillStyle = 'rgba(255,255,255,.06)'; for (let i = -h; i < w; i += 23) { v.beginPath(); v.moveTo(i, h); v.lineTo(i + 6, h); v.lineTo(i + 6 + h * .6, 0); v.lineTo(i + h * .6, 0); v.fill(); }
    P(v, 0, 0, w, 3, '#121212'); P(v, 0, h - 3, w, 3, '#121212'); P(v, 0, 0, 3, h, '#121212'); P(v, w - 3, 0, 3, h, '#121212');
    P(v, 0, h * .17, w, 2, '#121212'); P(v, w / 3, 0, 2, h * .17, '#121212'); P(v, w * 2 / 3, 0, 2, h * .17, '#121212');
    P(v, 3, 3, w - 6, 1, '#2c2c2c'); P(v, -1, h - 3, w + 2, 2, '#e9eef8'); P(v, 0, h - 1, w, 1, '#c4cde0');
    return { binnen: bin, voor, tick: tekenVuur };
  }
  // het gezin in de woonkamer: zitten, af en toe een klein gebaar, naar elkaar kijken, verschuiven
  const FAM = { on: true, next: 0 };
  function familieInRaam() {
    const r = huisRect(...HP.raamBeneden), z = huisRect(...HP.zolderRaam);
    const tint = 'rgba(255,170,80,.10)';
    FAM.r = r; FAM.on = true; FAM.next = E.t + 3;
    const zit = (n, fx, hs, zz, o = {}) => E.actor(n, Object.assign({ x: r[0] + r[2] * fx, y: r[1] + r[3] * (.36 + hs), h: r[3] * hs, p: .9, z: zz, clip: r, tint, ph: zz }, o));
    zit('vera', .13, .56, 1, { flip: true });
    zit('mark', .71, .56, 2, { flip: true });
    zit('storm', .83, .58, 3);
    zit('bobby', .94, .5, 4, { flip: true });
    E.actor('jopie', { img: 'jopie_naai', x: z[0] + z[2] * .5, y: z[1] + z[3] * 1.5, h: z[3] * 1.35, p: .9, z: 7, clip: z, tint: 'rgba(255,190,110,.12)', bob: .4, bobSpeed: 5 });
    const d = huisRect(...HP.deur);
    // Macho zit op de stoep vóór het hek (niet erop), op dezelfde grond als Coco Sintel en Haute Pieture, met schaduw
    const st = STAAN(); E.actor('macho', { x: 292, y: st.co[1] - 3, h: 40, p: 1, z: 10.5, flip: true });
    MA.next = E.t + 3; MA.busy = false;
  }
  // Macho doet af en toe hondendingen: kwispelen, krabben, snuffelen, rondje draaien, blaffen naar het duo
  const MA = { next: 0, busy: false };
  // Macho praat één keer mee: eigen tekstvak (oker/groen), blaffen met animatie en geluid
  async function machoZegt(l) {
    const m = E.get('macho'); if (!m) return say(...l);
    MA.busy = true; const co = E.get('coco'); if (co) m.flip = co.x > m.x;
    const blaf = async () => { m.img = E.has('macho_blaf') ? 'macho_blaf' : 'macho'; SND.woef(); m.sq = .14; E.tween(m, { sq: 0 }, 260, 'back'); await ws(320); m.img = 'macho'; };
    const zin = say(...l); await blaf(); await ws(180); await blaf();
    await zin; m.img = 'macho'; MA.busy = false; MA.next = E.t + 6;
  }
  function machoTick(t) {
    const m = E.get('macho'); if (!m || MA.busy || m.alpha < 1 || t < MA.next) return;
    MA.next = t + 4 + Math.random() * 7; MA.busy = true;
    const dl = ms => new Promise(r => setTimeout(r, ms));
    const doe = [
      async () => { for (let i = 0; i < 10; i++) { m.rot = (i % 2 ? -.06 : .06); await dl(85); } m.rot = 0; },                                    // kwispelen
      async () => { const x0 = m.x; m.rot = .1; for (let i = 0; i < 16; i++) { m.x = x0 + (i % 2 ? 1 : -1); await dl(45); } m.x = x0; m.rot = 0; }, // krabben achter het oor
      async () => { const x0 = m.x, dx = (Math.random() < .5 ? -1 : 1) * (12 + Math.random() * 14); m.flip = dx > 0; m.bob = 2; m.bobSpeed = 18;      // stukje snuffelen
        await E.tween(m, { x: Math.max(250, Math.min(330, x0 + dx)) }, 900, 'lin'); m.bob = 0;
        for (let i = 0; i < 2; i++) { await E.tween(m, { sq: .09 }, 160); await E.tween(m, { sq: 0 }, 200); } },
      async () => { m.sq = .08; m.flip = !m.flip; await dl(200); m.img = 'macho_achter'; await dl(260); m.flip = !m.flip; await dl(200); m.img = 'macho'; m.sq = 0; }, // rondje draaien
      async () => { const co = E.get('coco'); if (co) m.flip = co.x > m.x; for (let i = 0; i < 2; i++) { m.img = E.has('macho_blaf') ? 'macho_blaf' : 'macho'; SND.woef(); m.sq = .12; E.tween(m, { sq: 0 }, 260, 'back'); await dl(380); m.img = 'macho'; await dl(220); } }, // blaffen
      async () => { await dl(1500); }                                                                                                               // gewoon zitten
    ];
    const keus = doe[Math.floor(Math.random() * doe.length)];
    keus().catch(() => {}).then(() => { MA.busy = false; m.img = 'macho'; m.rot = 0; });
  }
  function famTick(t) {
    machoTick(t);
    if (!FAM.on || t < FAM.next) return;
    FAM.next = t + 2.5 + Math.random() * 3.5;
    const wie = ['vera', 'mark', 'storm', 'bobby'][Math.random() * 4 | 0], a = E.get(wie); if (!a || a._bezig) return;
    const keus = Math.random();
    if (keus < .45) a.flip = !a.flip;                                   // draait zich naar een ander
    else if (keus < .8) { a._bezig = true; const x0 = a.x; E.tween(a, { x: x0 + (Math.random() < .5 ? -1.5 : 1.5) }, 900).then(() => E.tween(a, { x: x0 }, 1400)).then(() => { a._bezig = false; }); } // leunt even
    else { a._bezig = true; E.tween(a, { sq: .035 }, 500).then(() => E.tween(a, { sq: 0 }, 700)).then(() => { a._bezig = false; }); } // zakt even onderuit
  }
  // Coco en Pieture op de stoep, rechts van de deur. Groot genoeg naast het huis (deur ≈ 75 px).
  const STAAN = () => { const y = huisRect(0, HP.stoep, 1, 1)[1] + 30; return { co: [352, y], pi: [438, y + 2] }; };
  // camera op Coco + Pieture: voeten op ~74% van het beeld, zodat ze boven het tekstvak staan
  const camDuo = (z = 2) => {
    const st = STAAN(); z = Math.min(z, 1.25); const vh = 270 / z;
    let x = (st.co[0] + st.pi[0]) / 2; const half = 240 / z; x = Math.min(x, 500 - half);
    return { x, y: st.co[1] - .17 * vh, z, focus: 1 };
  };

  // de zak naar Spanje: een jute zak met een zonnig label ploft naast oma neer, olé-gitaar, oma kijkt verontwaardigd
  // pixel-uitroepteken (8x18): wit met rode rand en donkere omlijning
  const UITROEP = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 18; const x = c.getContext('2d');
    x.fillStyle = '#1a0608'; x.fillRect(1, 0, 6, 13); x.fillRect(0, 1, 8, 11); x.fillRect(1, 13, 6, 5);
    x.fillStyle = '#e8283c'; x.fillRect(1, 1, 6, 11); x.fillRect(2, 14, 4, 3);
    x.fillStyle = '#fff6e0'; x.fillRect(2, 2, 4, 9); x.fillRect(3, 15, 2, 1); x.fillStyle = '#ffffff'; x.fillRect(2, 2, 2, 3); return c; })();
  async function zakMoment(l) {
    const vera = E.get('vera'), r = FAM.r || huisRect(...HP.raamBeneden); if (!vera) return say(...l);
    FAM.on = false; vera.img = 'vera';
    const zak = E.actor('zak', { img: 'zak_jute', x: vera.x + 22, y: r[1] - 8, h: vera.h * .52, p: .9, z: 7, clip: r, shadow: true, tint: 'rgba(255,170,80,.10)' });
    E.camTo({ x: vera.x + 14, y: vera.y - vera.h * .52, z: 3.2, focus: .9 }, 700, 'out');
    const zin = say(...l);
    await ws(500); SND.zak && SND.zak();
    await E.tween(zak, { y: vera.y - vera.h * .3 }, 340, 'in');   // ploft op de armleuning naast haar
    zak.sq = .18; E.tween(zak, { sq: 0 }, 420, 'back'); E.shake(150);
    vera.img = 'vera_boos'; vera.sq = .06; E.tween(vera, { sq: 0 }, 380, 'back');      // verontwaardigd
    await ws(250); SND.ole && SND.ole();
    await zin; await ws(600);
    E.camTo(camDuo(1.2), 600, 'out');
    // de zak blijft naast oma staan tot het eind van haar scène
  }

  // ------------------------------------------------------------ het filmpje
  async function film() {
    E.fade = 1; E.letterbox = 1;
    SND.musicOpMaat('muziek_catwalk_v5_sint', .55); SND.preload('muziek_catwalk_v5_sint_lus');   // kapoentje-catwalk, loopt de hele film door
    const combi = (...f) => t => f.forEach(fn => fn && fn(t));

    // 1. Hoog in de lucht: Coco op Ozosnel, Pieture achterop
    E.clear(); let sc = sceneLucht();
    let { sl, co, pi } = paardActors(-90, 150, 92); const cf = { on: true, dx: 40, dy: 0 };
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc);
    E.camSet({ x: 160, y: 120, z: 1, focus: 1 });
    fadeTo(0, 2500); titel('Coco Sintel & Haute Pieture'); SND.fx('ozosnel_hoeven_dak', .35);
    E.tween(sl, { x: E.img.bg_lucht && /foto_/.test(E.img.bg_lucht._src) ? 170 : 330 }, 9000, 'out');
    await ws(3500);
    E.camTo({ z: 1.6 }, 2500);
    await lines(TXT.s1);
    cf.dx = 0; E.tween(sl, { x: 900, y: 100 }, 4000, 'in'); E.camTo({ z: 1.2 }, 3000);
    SND.fx('fx_overgang_whoosh', .5); await ws(1800); await fadeTo(1, 700);

    // 2. Langs de studio's
    E.clear(); sc = sceneStudios(); ({ sl, co, pi } = paardActors(-70, E.img.bg_studios ? 100 : 190, 88)); cf.on = true; cf.dx = 70; cf.dy = 30;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 100, y: 110, z: 1.25, focus: 1 });
    E.tween(sl, { x: 105 }, 8000, 'out'); fadeTo(0, 900);
    await ws(1600);
    E.flash = .3; E.tween(E, { flash: 0 }, 900); SND.ting(2093);
    E.camTo({ z: 1.4 }, 2000);
    await say(...TXT.s2[0]); await say(...TXT.s2[1]);
    E.flash = .22; E.tween(E, { flash: 0 }, 700);
    await say(...TXT.s2[2]); await say(...TXT.s2[3]);
    E.tween(sl, { x: 900 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1600); await fadeTo(1, 700);

    // 3. Over het dorp
    E.clear(); sc = sceneDorp(); ({ sl, co, pi } = paardActors(-70, 112, 88)); cf.dx = 60; cf.dy = 45;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 120, y: 120, z: 1.2, focus: 1 });
    E.tween(sl, { x: 175 }, 9000, 'out'); fadeTo(0, 900);
    await ws(2500);
    await say(...TXT.s3[0]);
    SND.ting(1760); sl.sq = .06; E.tween(sl, { sq: 0 }, 400); await say(...TXT.s3[1]);
    for (const l of TXT.s3.slice(2)) await say(...l);
    E.tween(sl, { x: 1000, y: 180 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1700); await fadeTo(1, 700);

    // 4. De Gozewijnstraat: Ozosnel daalt, landt, draaft uit, staat stil; het duo stapt af en loopt naar de stoep
    E.clear(); sc = sceneHuis(); familieInRaam();
    ({ sl, co, pi } = paardActors(-140, 20, SZ.rijden)); cf.on = false;
    sc.tick = combi(followSlee(sl, co, pi, cf), famTick); E.setScene(sc); E.camSet({ x: 240, y: 135, z: 1, focus: .95 });
    fadeTo(0, 1200);
    const st = STAAN(), stoepY = st.co[1];
    SND.fx('ozosnel_hoeven_dak', .55);
    await wn(E.tween(sl, { x: 30, y: stoepY + 2 }, 3200, 'out'));
    sl.y = stoepY + 2; E.shake(200); SND.fx('ozosnel_hoeven_straat', .6);
    if (E.has('rijden_stap')) { sl.img = 'rijden_stap'; sl.bob = 0; await wn(E.tween(sl, { x: 82 }, 1800, 'out')); sl.x = 82; }
    sl.img = E.has('rijden_stil') ? 'rijden_stil' : sl.img; sl.bob = 0;
    await ws(500);
    afstijgen(sl, co, pi); sl.x = 70;
    await ws(400);
    walkTo(co, st.co, 2400); await ws(300); walkTo(pi, st.pi, 2600);
    E.camTo(camDuo(1.2), 2600);
    await ws(2700); co.flip = false; pi.flip = false;
    await say(...TXT.s4[0]); const uk = pose(pi, 'pieture_klap'); await say(...TXT.s4[1]); uk();
    for (const l of TXT.s4.slice(2)) { if (l[0] === 'macho') await machoZegt(l); else await say(...l); }

    // 5. Oma
    co.img = 'coco_boek'; SND.fx('fx_klop_klop', 0); await say(...TXT.s5a[0]);
    co.img = 'coco';
    for (const l of TXT.s5a.slice(1)) {
      if (/Enkeltje Spanje/.test(l[1])) await zakMoment(l); else await say(...l);
    }
    // oma in haar stoel, armen over elkaar
    FAM.on = false;
    const rb = huisRect(...HP.raamBeneden);
    const vera = E.get('vera'); vera.img = 'vera_boos'; vera.flip = false;
    co.flip = true;   // (middelste zoom op oma eruit, Q)
    await say(...TXT.s5b[0]); co.flip = false;
    vera.img = 'vera_boos'; vera.sq = .05; E.tween(vera, { sq: 0 }, 400, 'back');
    E.camTo({ x: vera.x + 8, y: rb[1] + rb[3] * .45, z: 3.6, focus: .9 }, 500, 'out'); await ws(450);
    // "!" boven oma's hoofd (zoals in games): ze heeft Coco Sintel en Haute Pieture door
    const uit = E.actor('uitroep', { img: 'geen', hideMissing: true, placeholder: pix(UITROEP), x: vera.x + 4, y: vera.y - vera.h * .94, h: vera.h * .3, p: vera.p, z: 9, clip: rb, shadow: false, breathe: false });
    uit.sq = -.5; E.tween(uit, { sq: 0 }, 320, 'back'); SND.ting(1318); setTimeout(() => SND.ting(1976), 90); E.shake(90);
    await ws(1450);
    const us = pose(co, 'coco_schrik'); E.remove('uitroep'); E.camTo(camDuo(1.2), 600); await ws(900); us();
    vera.img = 'vera'; E.remove('zak'); FAM.on = true; FAM.next = E.t + 2;

    // 6. Jopie
    const zr = huisRect(...HP.zolderRaam);
    SND.musicVolume(.35, 2000);
    await wn(E.camTo({ x: zr[0] + zr[2] / 2, y: zr[1] + zr[3] / 2 + 4, z: 3.2, focus: .9 }, 5000));
    await say(...TXT.s6[0]); await say(...TXT.s6[1]);
    await wn(E.camTo(camDuo(1.2), 2600));
    await say(...TXT.s6[2]);
    pi.img = 'pieture_blij'; await say(...TXT.s6[3]); pi.img = 'pieture';
    const macho = E.get('macho'); E.camTo({ x: macho.x, y: macho.y - 12, z: 3, focus: .9 }, 700, 'out'); await ws(800);
    await machoZegt(TXT.s6m ? TXT.s6m[0] : ['macho', 'Woof!']);   // Macho blaft mee, met eigen tekstvak (Q)
    await ws(300);
    SND.musicVolume(.5, 1500);

    // 7. Het probleem
    co.flip = false; E.camTo(camDuo(2), 1400); await ws(1400);
    await say(...TXT.s7[0]);
    pi.img = 'pieture_blij'; await say(...TXT.s7[1]); pi.img = 'pieture';
    E.shake(200); pi.flip = true; await say(...TXT.s7[2]); pi.flip = false;
    for (const l of TXT.s7.slice(3)) await say(...l);
  }

  // puzzel-decor opbouwen (ook als het filmpje is overgeslagen)
  function decorPuzzel() {
    E.clear(); const sc = sceneHuis(); familieInRaam(); E.setScene(sc);
    const st = STAAN();
    E.actor('paard', { img: E.has('paard_staand') ? 'paard_staand' : 'paard', x: 70, y: st.co[1] + 2, h: SZ.paard, p: 1, z: 10, shadow: false, hideMissing: true, idleLoop: true });
    E.actor('coco', { x: st.co[0], y: st.co[1], h: SZ.coco, z: 11 }); E.actor('pieture', { x: st.pi[0], y: st.pi[1], h: SZ.pieture, z: 11 });
    E.camSet({ x: 240, y: 135, z: 1, focus: 1 }); E.letterbox = 1; E.fade = 0;
  }

  // ------------------------------------------------------------ puzzel
  function normalize(str) {
    const maanden = ['jan', 'feb', 'maa', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    let s = str.toLowerCase().replace(/maart/g, 'maa').replace(/oct/g, 'okt').replace(/may/g, 'mei');
    maanden.forEach((m, i) => { s = s.replace(new RegExp(m + '[a-z]*', 'g'), ` ${i + 1} `); });
    let parts = s.split(/[^0-9]+/).filter(Boolean);
    if (parts.length === 1) { const p = parts[0]; if (p.length === 8 || p.length === 6) parts = [p.slice(0, 2), p.slice(2, 4), p.slice(4)]; else if (p.length === 4) parts = [p.slice(0, 2), p.slice(2)]; }
    if (parts.length < 2) return null;
    const d = +parts[0], m = +parts[1]; let y = parts[2] !== undefined ? +parts[2] : null;
    if (y !== null && y < 100) y += 2000;
    return { d, m, y };
  }
  const isGood = str => { const n = normalize(str); return !!n && n.d === CONFIG.code.d && n.m === CONFIG.code.m && (n.y === null || n.y === CONFIG.code.y); };
  const fmt = s => { const d = s.replace(/\D/g, ''); return d.length === 8 ? `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}` : s; };
  let puzzelExtra = null;

  // Puzzel: geen timer en geen gedicht in beeld (dat ligt onder Jopie's stoel). Het huis blijft scherp in beeld
  // en Coco en Pieture doen op de achtergrond hun ding: kletsen, poseren, Macho achterna.
  async function puzzel() {
    phase = 'code';
    E.letterbox = 0; E.camTo(Object.assign(camDuo(1.12), { x: 280 }), 2200);
    SND.music(CONFIG.puzzelMuziek || 'muziek_puzzel_v5_deep', .55, 3000);   // Q koos P1 deep; lofi staat klaar in CONFIG
    show('#code'); const inp = $('#inp'); inp.value = '';
    phone('code', { hint: 'DD MM JJJJ', lengte: 8 });
    const t0 = Date.now(); let hintI = 0, foutI = 0, lastTalk = Date.now(), busy = false, klaar, stoelGezegd = false;
    const done = new Promise(r => { klaar = r; });
    const talk = async (who, t) => { busy = true; try { await say(who, t); } catch (e) {} busy = false; lastTalk = Date.now(); };
    const showHint = async () => {
      if (hintI >= TXT.hint.length || busy) return; const [who, t] = TXT.hint[hintI++];
      melding('💡 ' + t); await talk(who, t);
    };
    const submit = async v => {
      if (phase !== 'code' || !v) return;
      inp.value = fmt(v);
      if (isGood(v)) { $('#bar').classList.add('goed'); klaar('goed'); return; }
      $('#bar').classList.remove('schud'); void $('#bar').offsetWidth; $('#bar').classList.add('schud');
      SND.fx('fx_code_fout', .6); tril(300); melding('Nee hoor! Probeer het nog eens.');
      const co = E.get('coco'); if (co) { co.sq = .1; E.tween(co, { sq: 0 }, 400, 'back'); }
      const [who, t] = TXT.fout[foutI++ % TXT.fout.length]; await talk(who, t);
      inp.value = '';
    };
    H.code = submit;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit(inp.value); } };
    puzzelExtra = { hint: showHint, goed: () => klaar('goed') };
    // gags op de achtergrond, om de beurt
    const gags = Object.keys(GAGS); let gi = Math.floor(Math.random() * gags.length), gagBusy = false;
    const loop = setInterval(async () => {
      if (phase !== 'code' || busy || gagBusy) return;
      const min = (Date.now() - t0) / 60000;
      if (hintI < CONFIG.hintsNaMinuten.length && min >= CONFIG.hintsNaMinuten[hintI]) return showHint();
      if (!stoelGezegd && min > 1.6) { stoelGezegd = true; gagBusy = true; await gagDo('stoel').catch(() => {}); gagBusy = false; lastTalk = Date.now(); return; }
      if (Date.now() - lastTalk < 45000) { if (Math.random() < .05) rondkuieren(); return; }
      gagBusy = true; busy = true;
      const k = gags[gi++ % gags.length];
      try { await gagDo(k); } catch (e) {}
      gagBusy = false; busy = false; lastTalk = Date.now();
    }, 2500);
    const how = await done;
    clearInterval(loop); H.code = null; puzzelExtra = null; phase = 'na-code';
    if (skipLine) skipLine();
    SND.fx('fx_code_goed', .8); tril(500); melding('🎉 Goed zo!');
    await sleep(1600);
    hide('#code'); $('#bar').classList.remove('goed'); E.letterbox = 1;
    SND.music('muziek_catwalk_v5_sint_lus', .5, 2000);
  }
  // terug naar de vaste plek, of een stukje rondlopen
  function rondkuieren() {
    const co = E.get('coco'), pi = E.get('pieture'); if (!co || !pi || co.walking || pi.walking) return;
    const st = STAAN();
    if (Math.random() < .6) walkTo(pi, [Math.max(250, Math.min(450, pi.x + R(-60, 60))), st.pi[1] + R(-3, 3)], 1800);
    else walkTo(co, [Math.max(260, Math.min(400, co.x + R(-40, 40))), st.co[1]], 2200);
  }
  async function terug() { const co = E.get('coco'), pi = E.get('pieture'), st = STAAN(); walkTo(co, st.co, 1200); await walkTo(pi, st.pi, 1200); co.flip = false; pi.flip = false; }
  const pose = (a, img, ms) => { if (!a) return () => {}; const old = a.img; a.img = E.has(img) ? img : old; a.sq = .12; E.tween(a, { sq: 0 }, 450, 'back'); return () => { a.img = old; }; };
  async function gagDo(k) {
    const co = E.get('coco'), pi = E.get('pieture'); if (!co || !pi) return;
    const L = TXT.gag[k] || []; await GAGS[k](co, pi, L);
  }
  const GAGS = {
    async meet(co, pi, L) { await walkTo(pi, [co.x + 34, co.y + 1], 1200); pi.flip = true; const u = pose(pi, 'pieture_meet');
      for (const l of L) await say(...l); u(); await terug(); },
    async spiegel(co, pi, L) { const u = pose(co, E.has('coco_spiegel') ? 'coco_spiegel' : 'coco_boek'); for (const l of L) await say(...l); u(); },
    async selfie(co, pi, L) { await walkTo(pi, [co.x + 30, co.y + 1], 1200); const u = pose(pi, E.has('pieture_selfie') ? 'pieture_selfie' : 'pieture_blij');
      await say(...L[0]); E.flash = .55; E.tween(E, { flash: 0 }, 350); SND.ting(2637); const u2 = pose(co, 'coco_zwaai'); await say(...L[1]); u(); u2(); await terug(); },
    async vogue(co, pi, L) { const u = pose(co, E.has('coco_pose') ? 'coco_pose' : 'coco_zwaai'); const u2 = pose(pi, E.has('pieture_klap') ? 'pieture_klap' : 'pieture_blij'); SND.ting(1568);
      for (const l of L) await say(...l); u(); u2(); },
    async macho(co, pi, L) { machoRen(); await ws(900); await say(...L[0]); },
    async tenen(co, pi, L) { pi.bob = 1.5; pi.bobSpeed = 14; await say(...L[0]); pi.bob = 0; },
    async mijter(co, pi, L) { await walkTo(pi, [co.x + 26, co.y + 1], 1100); pi.flip = true; co.flip = true; co.sq = .08; E.tween(co, { sq: 0 }, 300); await say(...L[0]); await terug(); },
    async oma(co, pi, L) { const v = E.get('vera'); co.flip = true; const u = pose(co, 'coco_zwaai'); await say(...L[0]); if (v) v.img = 'vera_boos';
      u(); const u3 = pose(co, 'coco_schrik'); await say(...L[1]); u3(); co.flip = false; await ws(1500); if (v) v.img = 'vera'; },
    async slim(co, pi, L) { const u = pose(pi, 'pieture_oogrol'); await say(...L[0]); u(); },
    async appen(co, pi, L) { const u = pose(pi, 'pieture_appen'); await ws(1500); const u2 = pose(co, 'coco_oogrol'); await say(...L[0]); await say(...L[1]); u(); u2(); },
    async catwalk(co, pi, L) { const u = pose(pi, 'pieture_vogue'); await say(...L[0]); u(); const st = STAAN(); await walkTo(co, [st.co[0] - 60, st.co[1]], 1300); co.flip = false; const u2 = pose(co, 'coco_pose'); await say(...L[1]); u2(); await terug(); }
  };
  GAGS.stoel = async (co, pi, L) => { const u = pose(pi, E.has('pieture_klap') ? 'pieture_klap' : 'pieture_blij'); await say(...(TXT.gag.stoel[0])); u(); };
  function machoRen() {
    if (E.get('macho_r')) return;
    const thuis = E.get('macho'); if (thuis) thuis.alpha = 0;
    const ren = E.has('macho_ren');
    const m = E.actor('macho_r', { img: ren ? 'macho_ren' : 'macho', idle: false, x: -30, y: 266, h: 28, p: 1.05, z: 20, fps: 14, bob: ren ? 0 : 3, bobSpeed: 22 });
    const echte = E.get('pieture'); if (echte) echte.alpha = 0;
    const pi = E.actor('piet2', { img: 'pieture', x: -90, y: 266, h: 62, p: 1.05, z: 19, walking: true, fps: 16 });
    E.tween(pi, { x: 580 }, 4000, 'lin'); E.tween(m, { x: 540 }, 3800, 'lin').then(() => {
      E.remove('macho_r'); setTimeout(() => { E.remove('piet2'); if (echte) echte.alpha = 1; if (thuis) { thuis.alpha = 1; thuis.sq = .2; E.tween(thuis, { sq: 0 }, 400, 'back'); } }, 300);
    });
  }

  // ------------------------------------------------------------ gekraakt → keuze → naaigame
  async function naGekraakt() {
    const co = E.get('coco'), pi = E.get('pieture'); const st = STAAN();
    const m = E.get('macho_r'); if (m) E.remove('macho_r'); E.remove('piet2'); co.alpha = pi.alpha = 1; const mh = E.get('macho'); if (mh) mh.alpha = 1;
    walkTo(co, st.co, 900); walkTo(pi, st.pi, 900).then(() => { co.flip = pi.flip = false; });
    E.camTo(camDuo(2), 1600);
    co.img = 'coco_zwaai'; co.sq = .1; E.tween(co, { sq: 0 }, 500); pi.img = 'pieture_blij'; SND.ting(2093);
    await say(...TXT.goed[0]); co.img = 'coco'; pi.img = 'pieture';
    await say(...TXT.goed[1]); await say(...TXT.goed[2], { keep: true });
    // keuze
    phase = 'keuze';
    $('#k1').textContent = CONFIG.knoppen[0]; $('#k2').textContent = CONFIG.knoppen[1]; show('#keuze');
    phone('keuze', { knoppen: CONFIG.knoppen });
    await w(new Promise(res => { keuzeRes = res; $('#k1').onclick = () => res(0); $('#k2').onclick = () => res(1); }));
    keuzeRes = null; hide('#keuze'); hide('#dlg'); SND.ting(1568); tril(150);
  }
  async function naaigame() {
    phase = 'game'; let skipNu = false; puzzelExtra = { skipGame: () => { skipNu = true; } };
    const zr = huisRect(...HP.zolderRaam);
    SND.music(null, 0, 1500); SND.fx('fx_overgang_whoosh', .7);
    E.camTo({ x: zr[0] + zr[2] / 2, y: zr[1] + zr[3] / 2, z: 9, focus: .9 }, 2200, 'in');
    await sleep(1700); await E.tween(E, { fade: 1 }, 600);
    if (E.img.bg_zolder) { // even binnen op de zolder: naar de naaimachine
      E.clear(); D.lights = [{ x: 265, y: 130, r: 70, c: '255,190,100', layer: 'z' }];
      E.setScene({ layers: [{ img: 'bg_zolder', p: 1, x: 0, y: 0, w: 480, h: 270 }], glow: glowFrom([['z', 1, 0, 0, .5]]) });
      E.snowAmt = 0; E.bokehAmt = .6; E.camSet({ x: 240, y: 135, z: 1, focus: 1 });
      E.tween(E, { fade: 0 }, 700); SND.fx('fx_klop_klop', 0);
      await E.camTo({ x: 292, y: 158, z: 2.6 }, 3200, 'io');
      await E.tween(E, { fade: 1 }, 500); E.snowAmt = 1; E.bokehAmt = 1;
    }
    const f = document.createElement('iframe'); f.src = 'naaigame.html'; f.allow = 'autoplay'; $('#gameWrap').innerHTML = ''; $('#gameWrap').appendChild(f); show('#gameWrap');
    // Shift+C al tijdens de overgang? Dan wint de game zichzelf zodra hij geladen is, en zie je toch de modeshow
    if (skipNu) f.addEventListener('load', () => { try { f.contentWindow.postMessage({ type: 'naaigame-skip' }, '*'); } catch (e) {} });
    phone('naai', { fase: 'wacht', tekst: 'Kijk naar het scherm 📺' });   // kantelscherm pas als de game 'speel' doorgeeft
    await new Promise(res => {
      const on = e => {
        const d = e.data || {};
        if (d.type === 'naaigame-tril') tril(d.ms || 120);
        if (d.type === 'naaigame-telefoon') phone(d.mode || 'naai', d.data || {});
        if (d.type === 'naaigame-klaar') { window.removeEventListener('message', on); res(); }
      };
      window.addEventListener('message', on);
      // Shift+C: de game wint zichzelf en speelt de modeshow af; we wachten op 'naaigame-klaar' (vangnet 25 s)
      puzzelExtra = { skipGame: () => { try { f.contentWindow.postMessage({ type: 'naaigame-skip' }, '*'); } catch (e) {} setTimeout(res, 25000); } };
    });
    puzzelExtra = null;
    hide('#gameWrap'); $('#gameWrap').innerHTML = '';
  }

  // ------------------------------------------------------------ slot
  async function slot() {
    phase = 'slot';
    decorPuzzel();
    const co = E.get('coco'), pi = E.get('pieture');
    E.camSet(camDuo(2.2)); E.fade = 1; fadeTo(0, 1200);
    SND.music('muziek_catwalk_v5_sint_lus', .5, 1500);
    phone('tekst', { tekst: 'Kijk naar de tv! 📺' });
    await sleep(900);
    await say(...TXT.naGame[0]);
    co.img = 'coco_zwaai'; SND.ting(2093); await say(...TXT.naGame[1]); co.img = 'coco';
    const uo = pose(pi, 'pieture_blij'); await say(...TXT.naGame[2]); uo();
    // (geen outfitwissel meer: Q wil het JOOP-jasje eruit)
    E.camTo(camDuo(1.6), 1200);
    await say(...TXT.naGame[3]);
    // weg op Ozosnel
    const sl = E.get('paard');
    E.camTo({ x: 240, y: 150, z: 1.15, focus: 1 }, 2000);
    await opstijgen(sl, co, pi);
    E.scene.tick = t => { followSlee(sl, co, pi, { on: false })(); famTick(t); };
    await sleep(500); SND.fx('ozosnel_hoeven_straat', .6);
    if (E.has('rijden_stap')) { sl.img = 'rijden_stap'; await E.tween(sl, { x: sl.x + 60 }, 1600, 'in'); }
    sl.img = 'rijden'; sl.bob = 1.2; SND.fx('ozosnel_hoeven_dak', .5); await E.tween(sl, { x: 680, y: -90 }, 3600, 'in');
    if (E.img.bg_bb10) await bakboord10();
    // eindkaart
    $('#slotT').textContent = CONFIG.slotTitel; $('#slotP').textContent = CONFIG.slotTekst; show('#slot');
    phone('tekst', { tekst: 'Ga maar snel kijken! ✉️' }); tril(600);
    confetti(9000); SND.fx('fx_code_goed', .7);
    phase = 'einde';
    document.body.style.cursor = '';
  }

  // Bakboordstraat 10 (echte foto, nacht + sneeuw): eerst de plek, dan landen, aankloppen, pakje door de brievenbus, wegvliegen
  const BB = { deur: [248, 124, 20, 57], bus: [258, 158], straat: 252 };   // hoekhuis nr 10 (foto van Q), deur naast het raam met het gestreepte zonnescherm
  const PAKJE = (() => { const c = document.createElement('canvas'); c.width = 14; c.height = 10; const x = c.getContext('2d');
    x.fillStyle = '#3a0a10'; x.fillRect(0, 0, 14, 10); x.fillStyle = '#c8102e'; x.fillRect(1, 1, 12, 8); x.fillStyle = '#ff4a5a'; x.fillRect(1, 1, 12, 2);
    x.fillStyle = '#f3d27a'; x.fillRect(6, 0, 2, 10); x.fillRect(0, 4, 14, 2); x.fillStyle = '#fff2b0'; x.fillRect(5, 0, 1, 1); x.fillRect(8, 0, 1, 1); return c; })();
  const BUS = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 3; const x = c.getContext('2d');
    x.fillStyle = '#5a4a20'; x.fillRect(0, 0, 8, 3); x.fillStyle = '#d8b44a'; x.fillRect(0, 0, 8, 1); x.fillStyle = '#111'; x.fillRect(1, 1, 6, 1); return c; })();
  const pix = c => (g, w, h) => { const o = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, -w / 2, -h, w, h); g.imageSmoothingEnabled = o; };
  async function bakboord10() {
    await E.tween(E, { fade: 1 }, 700);
    E.clear(); D.lights = [
      { x: 6, y: 58, r: 34, c: '255,200,120', layer: 'bb' }, { x: 192, y: 150, r: 30, c: '255,190,110', layer: 'bb' }, { x: 177, y: 75, r: 24, c: '255,200,130', layer: 'bb' },
      { x: 300, y: 76, r: 22, c: '255,200,130', layer: 'bb' }, { x: 258, y: 140, r: 16, c: '255,220,160', layer: 'bb' }, { x: 21, y: 100, r: 18, c: '255,210,140', layer: 'bb' }];
    E.setScene({ layers: [{ img: 'bg_bb10', p: 1, x: 0, y: 0, w: 480, h: 270 }, { canvas: D.snowFront(800, 60, 18), p: 1.3, x: -160, y: 260 }, fg('straat', 31)],
      glow: glowFrom([['bb', 1, 0, 0, .6]]) });
    E.snowAmt = 1; E.letterbox = 1; E.camSet({ x: 240, y: 135, z: 1, focus: 1 }); E.tween(E, { fade: 0 }, 1200);
    E.actor('bus', { img: 'geen', hideMissing: true, placeholder: pix(BUS), x: BB.bus[0], y: BB.bus[1] + 1.5, h: 3, p: 1, z: 1, shadow: false, breathe: false });
    // eerst de plek zelf: rustig inzoomen op het huis
    await ws(1200); await wn(E.camTo({ x: 230, y: 140, z: 1.3, focus: 1 }, 3800, 'io'));
    // Ozosnel komt aanvliegen en landt op straat
    const { sl, co, pi } = paardActors(-120, 40, 120); sl.bob = 1.2;
    E.scene.tick = followSlee(sl, co, pi, { on: false });
    SND.fx('ozosnel_hoeven_dak', .5);
    await wn(E.tween(sl, { x: 370, y: BB.straat }, 3000, 'out')); sl.y = BB.straat; E.shake(180); SND.fx('ozosnel_hoeven_straat', .6);
    if (E.has('rijden_stap')) { sl.img = 'rijden_stap'; sl.bob = 0; await wn(E.tween(sl, { x: 425 }, 1400, 'out')); }
    sl.img = E.has('rijden_stil') ? 'rijden_stil' : sl.img; await ws(400);
    afstijgen(sl, co, pi); sl.h = 76; co.h = 64; pi.h = 56; co.x = sl.x - 30; pi.x = sl.x + 26; co.y = pi.y = BB.straat;
    E.camTo({ x: 330, y: 175, z: 1.6, focus: 1 }, 1800, 'io');
    // Coco loopt naar de voordeur en klopt aan
    // via het tuinpad bij de containers (gat in de haag) naar de voordeur; verder weg = kleiner
    await walkTo(co, [338, 236], 1200); E.tween(co, { h: 52 }, 900, 'io'); await walkTo(co, [334, 196], 900);
    E.tween(co, { h: 46 }, 1100, 'io'); await walkTo(co, [BB.deur[0] + BB.deur[2] + 18, BB.deur[1] + BB.deur[3] + 2], 1100); co.flip = true;   // naast de deur, zodat je de brievenbus ziet
    E.camTo({ x: BB.deur[0] + 22, y: BB.deur[1] + 30, z: 2.4, focus: 1 }, 1100, 'io');
    await ws(500); SND.fx('fx_klop_klop', .8); co.sq = .04; E.tween(co, { sq: 0 }, 250); await ws(1300);
    // pakje door de brievenbus
    const pk = E.actor('pakje', { img: 'geen', hideMissing: true, placeholder: pix(PAKJE), x: co.x - 18, y: co.y - co.h * .45, h: 9, p: 1, z: 13, shadow: false, breathe: false });
    SND.ting(1760);
    await E.tween(pk, { x: BB.bus[0], y: BB.bus[1] + 4 }, 700, 'io');
    SND.tik(); await E.tween(pk, { sq: .55 }, 260);                       // platdrukken in de gleuf
    SND.zak && SND.zak(); await E.tween(pk, { alpha: 0, y: BB.bus[1] + 3 }, 380, 'in'); E.remove('pakje');
    setTimeout(() => SND.tik(), 420);                                     // klepje valt dicht
    const st = E.get('bus'); st.sq = .3; E.tween(st, { sq: 0 }, 300, 'back');
    co.flip = false; await ws(900);
    const ug = pose(pi, E.has('pieture_klap') ? 'pieture_klap' : 'pieture_blij'); await ws(1200); ug();
    // en weg: opstappen, wegvliegen, en ondertussen de laatste woorden
    E.camTo({ x: 240, y: 150, z: 1.2, focus: 1 }, 1600, 'io');
    await walkTo(co, [334, 196], 900); E.tween(co, { h: 60 }, 1000, 'io'); await walkTo(co, [338, 236], 1000);
    E.tween(co, { h: 64 }, 900, 'io'); await walkTo(co, [sl.x - 30, BB.straat], 900);
    await opstijgen(sl, co, pi); sl.h = 120;
    await ws(400);
    sl.img = 'rijden'; sl.bob = 1.2; SND.fx('ozosnel_hoeven_dak', .5);
    E.tween(sl, { x: 700, y: -80 }, 6500, 'in');
    await say(...TXT.weg[0]); await say(...TXT.weg[1]);
    await ws(800);
  }
  function confetti(ms) {
    const c = $('#confetti'), x = c.getContext('2d'); show('#confetti');
    const cols = ['#f3d27a', '#b3121f', '#ffffff', '#4b2a8a', '#5fd38a', '#ff8ad8'];
    const P = Array.from({ length: 160 }, () => ({ x: Math.random() * 960, y: -Math.random() * 540, vx: R(-1, 1), vy: R(1.5, 4), r: R(0, 6), vr: R(-.2, .2), c: cols[Math.random() * cols.length | 0], s: R(5, 10) }));
    const t0 = performance.now();
    (function fr(now) {
      x.clearRect(0, 0, 960, 540);
      P.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y > 560 && now - t0 < ms) { p.y = -10; p.x = Math.random() * 960; } x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (now - t0 < ms + 4000) requestAnimationFrame(fr); else hide('#confetti');
    })(t0);
  }

  // ------------------------------------------------------------ alles achter elkaar
  async function run() {
    try { await film(); } catch (e) { if (e !== 'SKIP') console.error(e); }
    hide('#dlg'); decorPuzzelIfNeeded();
    try { await puzzel(); } catch (e) { if (e !== 'SKIP') console.error(e); }
    try { await naGekraakt(); } catch (e) { if (e !== 'SKIP') console.error(e); hide('#keuze'); hide('#dlg'); }
    try { await naaigame(); } catch (e) { if (e !== 'SKIP') console.error(e); }
    try { await slot(); } catch (e) { if (e !== 'SKIP') console.error(e); }
  }
  function decorPuzzelIfNeeded() {
    if (!E.get('coco') || E.get('coco').inSlee || !E.get('storm')) decorPuzzel();
    const co = E.get('coco'); if (co) { co.img = 'coco'; co.flip = false; co.alpha = 1; } const pi = E.get('pieture'); if (pi) { pi.img = 'pieture'; pi.alpha = 1; }
    E.fade = 0;
  }
  let begun = false, wakeLock = null;
  async function keepAwake() { try { if (navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); } } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && phase !== 'start') keepAwake(); });
  const fullscreen = () => { try { document.documentElement.requestFullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} };
  // ---------- YouTube-haardvuur (wachtstand)
  let ytPlayer = null;
  if (/^https?:/.test(location.protocol)) { const t = document.createElement('script'); t.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(t); }
  const ytIdFrom = l => { if (!l) return null; const m = l.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : (/^[\w-]{11}$/.test(l) ? l : null); };
  // echt vuurgeluid: YouTube nooit gedempt laten staan. Opnieuw aanzetten zodra het kan (en bij elke klik/toets op de laptop).
  function ytGeluidAan() { try { if (ytPlayer && ytPlayer.isMuted && ytPlayer.isMuted() && phase === 'vuur') { ytPlayer.unMute(); ytPlayer.setVolume(70); } else if (ytPlayer && phase === 'vuur') ytPlayer.setVolume(70); } catch (e) {} }
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, ytGeluidAan, true));
  setInterval(ytGeluidAan, 3000);
  function startYT(ids) {
    return new Promise(res => {
      if (!window.YT || !YT.Player) { const t0 = Date.now(); const wacht = () => { if (window.YT && YT.Player) startYT(ids).then(res); else if (Date.now() - t0 > 15000) res(false); else setTimeout(wacht, 250); }; return wacht(); }   // API nog aan het laden: even wachten i.p.v. meteen het nepvuur
      let i = 0; show('#yt');
      const tryNext = () => {
        if (i >= ids.length) { hide('#yt'); return res(false); }
        const id = ids[i++];
        if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} }
        $('#yt').innerHTML = '<div id="ytp"></div>';
        let done = false; const fin = ok => { if (done) return; done = true; clearTimeout(to); ok ? res(true) : tryNext(); };
        let to = setTimeout(() => fin(false), 20000);   // ruim: naar een willekeurig punt in een lange video springen kan even bufferen
        ytPlayer = new YT.Player('ytp', {
          videoId: id, width: '100%', height: '100%',
          playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1, rel: 0, playsinline: 1, loop: 1, playlist: id, start: 300 + Math.floor(Math.random() * 1500) },
          events: {
            onReady: e => { try { e.target.unMute(); e.target.setVolume(70); e.target.playVideo(); } catch (x) {}
              // alleen dempen als de browser autoplay met geluid echt blokkeert (nog niet gestart); bufferen (3) is géén blokkade
              setTimeout(() => { try { const st = e.target.getPlayerState(); if (!done && (st === -1 || st === 5)) { e.target.mute(); e.target.playVideo(); } } catch (x) {} }, 4000); },
            onStateChange: e => { if (e.data === 1) { fin(true); ytGeluidAan(); } if (e.data === 0) { try { e.target.seekTo(60); e.target.playVideo(); } catch (x) {} } },
            onError: () => fin(false)
          }
        });
      };
      tryNext();
    });
  }
  // eindscherm: knop terug naar het haardvuur (Q). Daarna start Start de show opnieuw vanaf nul (pagina herladen).
  let naEinde = false;
  function terugNaarVuur() {
    SND.music(null, 0, 1200); hide('#slot'); hide('#confetti'); $('#dlg').classList.add('hidden'); E.fade = 1;
    naEinde = true; phase = 'start'; klaarzetten(); phone('tekst', { tekst: 'Fijne pakjesavond! 🔥' });
  }
  $('#terugVuur').addEventListener('click', terugNaarVuur);
  // wachtstand: haardvuur tot Jopie op Start tikt
  async function klaarzetten() {
    if (phase !== 'start') return;
    SND.init(); fullscreen(); keepAwake();
    phase = 'vuur'; hide('#start'); document.body.style.cursor = 'none';
    phone('keuze', { knoppen: ['▶ Start!'] });
    const eigen = ytIdFrom(($('#ytLink').value || '').trim());
    const ok = await startYT(eigen ? [eigen, ...CONFIG.haardvuurVideos] : CONFIG.haardvuurVideos);
    if (!ok && phase === 'vuur') { const v = $('#vuur'); v.classList.remove('hidden'); v.style.opacity = 1; VUUR.start(v, SND.ctx()); }
    // nepvuur is alleen noodoplossing: elke 30 s opnieuw YouTube proberen, en als dat lukt het nepvuur weg
    if (!ok) { const opnieuw = async () => { if (phase !== 'vuur') return; const gelukt = await startYT(eigen ? [eigen, ...CONFIG.haardvuurVideos] : CONFIG.haardvuurVideos);
      if (gelukt && phase === 'vuur') { VUUR.fadeOut && VUUR.fadeOut(600); hide('#vuur'); } else if (gelukt) { try { ytPlayer.destroy(); } catch (e) {} ytPlayer = null; hide('#yt'); } else setTimeout(opnieuw, 30000); }; setTimeout(opnieuw, 30000); }
  }
  // de grap: het haardvuur hapert, BOE! Coco en Pieture springen in beeld, en Coco duwt het vuur opzij
  const srcV = im => im ? im._src + (window.BUILD ? '?v=' + BUILD : '') : '';
  // een (strip-)plaatje als groot sprite-element op de kaap-laag; speelt de frames af
  function sprite(el, key, onFrame, keer = 0) { // keer > 0: zo vaak afspelen en dan stil op het eerste plaatje (niet eindeloos herhalen)
    clearInterval(el._t); const im = E.img[key]; if (!im) { el.style.backgroundImage = 'none'; return; }
    const n = E.info(key).frames || 1, fw = im.width / n, fps = E.info(key).fps || 8;
    el.style.backgroundImage = `url("${srcV(im)}")`; el.style.backgroundSize = `${n * 100}% 100%`; el.style.aspectRatio = `${fw} / ${im.height}`;
    let f = 0; const set = () => { el.style.backgroundPosition = n > 1 ? `${(f % n) / (n - 1) * 100}% 0` : '0 0'; };
    set(); if (n > 1) el._t = setInterval(() => { f++; if (E.info(key).eenmalig && f >= n) { f = n - 1; clearInterval(el._t); } if (keer && f >= n * keer) { f = 0; clearInterval(el._t); set(); return; } set(); if (onFrame) onFrame(f % n, f); }, 1000 / fps);
  }
  // Opening: het haardvuur hapert, en dan staan Coco en Pieture vlak voor de camera. Ze snappen het ding niet,
  // Coco tikt op de lens, het REC-lampje gaat aan, en dan begint "hun filmpje".
  async function kaap() {
    const yt = $('#yt'), vu = $('#vuur'); const bron = !yt.classList.contains('hidden') ? yt : vu;
    const kc = $('#kaapCoco'), kp = $('#kaapPiet'), ui = $('#camui');
    bron.classList.add('glitch'); $('#ruis').classList.add('aan'); show('#kaap'); $('#kaap').classList.add('doorzicht'); SND.ruis(1.6); tril(300);
    try { ytPlayer && ytPlayer.setVolume(20); } catch (e) {}
    await sleep(1600);
    try { ytPlayer && ytPlayer.pauseVideo(); } catch (e) {}
    bron.classList.remove('glitch'); $('#ruis').classList.remove('aan'); $('#kaap').classList.remove('doorzicht'); $('#kaap').classList.add('lens');
    show('#camui'); ui.classList.remove('rec'); $('#camStat').textContent = 'STANDBY';
    const tik = () => { $('#tv').classList.remove('tik'); void $('#tv').offsetWidth; $('#tv').classList.add('tik'); SND.tik(); };
    const coKey = E.has('coco_tik') ? 'coco_tik' : 'coco';
    // Coco tikt één keer (twee tikjes) op de lens en staat dan stil; geen eindeloze herhaling
    SND.music('muziek_catwalk_v5', .6, 250); SND.preload('muziek_catwalk_v5_lus'); SND.preload('muziek_catwalk_v5_sint');   // de catwalk-beat (Q: grappig, als een modeshow)
    kc.className = 'close'; sprite(kc, coKey, (f, tot) => { if (tot < 8 && (f === 3 || f === 5)) tik(); }, 1);
    $('#flits').classList.remove('aan'); void $('#flits').offsetWidth; $('#flits').classList.add('aan'); tril(200);
    SND.camPiep && SND.camPiep(.7);   // jumpscare: harde camcorder-piep (Q)
    await sleep(900);
    try {
      await say(...TXT.lens[0]);
      kp.className = 'close'; sprite(kp, E.has('pieture_tik') ? 'pieture_tik' : 'pieture', null, 1); void kp.offsetWidth; kp.classList.add('in'); SND.fx('fx_overgang_whoosh', .35);
      await say(...TXT.lens[1]);
      await say(...TXT.lens[2]);
      ui.classList.add('rec'); $('#camStat').textContent = 'REC';  { const t0 = Date.now(); clearInterval(ui._t); ui._t = setInterval(() => { const sc = (Date.now() - t0) / 1000 | 0; $('#camTc').textContent = `00:${String(sc / 60 | 0).padStart(2, '0')}:${String(sc % 60).padStart(2, '0')}`; }, 250); } SND.ting(2093);
      await say(...TXT.lens[3]);
      await say(...TXT.lens[4]);
      await say(...TXT.lens[5]);
    } catch (e) {}
    // en... actie: klap naar het filmpje
    SND.fx('fx_overgang_whoosh', .6); $('#flits').classList.remove('aan'); void $('#flits').offsetWidth; $('#flits').classList.add('aan');
    clearInterval(kc._t); clearInterval(kp._t);
    try { ytPlayer && ytPlayer.setVolume(0); } catch (e) {} VUUR.fadeOut(300);
    hide('#yt'); hide('#vuur'); hide('#kaap'); hide('#camui'); clearInterval(ui._t); $('#kaap').classList.remove('lens'); kc.className = ''; kp.className = '';
    try { ytPlayer && ytPlayer.destroy(); } catch (e) {} ytPlayer = null;
  }
  async function begin() {
    if (naEinde) { location.reload(); return; }   // na het eind opnieuw: schone start
    if (begun) return; begun = true; beganAt = Date.now(); SND.init(); keepAwake();
    const wasVuur = phase === 'vuur'; phase = 'film'; hide('#start');
    if (!wasVuur) fullscreen();
    phone('tekst', { tekst: 'Kijk naar de tv! 📺' });
    E.fade = 1; E.letterbox = 1;
    await kaap();
    document.body.style.cursor = 'none';
    run();
  }
  $('#goBtn').onclick = klaarzetten;
  $('#nuBtn').onclick = begin;

  // ------------------------------------------------------------ toetsen
  window.addEventListener('keydown', e => {
    if (e.target === $('#inp') && !e.shiftKey && e.key !== '?') return;
    if (e.key === '?') { $('#help').classList.toggle('hidden'); return; }
    // Shift+C: puzzel oplossen / naaigame overslaan / eerste keuze kiezen
    if (e.shiftKey && (e.key === 'C' || e.key === 'N')) {
      if (phase === 'code' && puzzelExtra) puzzelExtra.goed();
      else if (phase === 'game' && puzzelExtra) puzzelExtra.skipGame();
      else if (phase === 'keuze' && keuzeRes) keuzeRes(0);
      else if (e.key === 'N') { if (skipLine) skipLine(); skipStep(); }
      return;
    }
    if (e.shiftKey && e.key === 'H') { if (puzzelExtra && puzzelExtra.hint) puzzelExtra.hint(); return; }
    if (e.key === 'm' || e.key === 'M') { SND.toggleMute(); return; }
    if (e.key === 'f' || e.key === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      if (phase === 'vuur') { begin(); return; }
      if (phase === 'keuze' && keuzeRes) { keuzeRes(0); return; }
      if (phase === 'game' || phase === 'start') return;
      verder();
    }
  });
  $('#dlg').addEventListener('click', () => verder());
  window.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'naaigame-tril') tril(d.ms || 120); });

  // ------------------------------------------------------------ startscherm: decor alvast laten zien
  (async () => {
    await E.load(); kiesHP();
    const sc = sceneHuis(); E.setScene(sc); familieInRaam();
    E.camSet({ x: 240, y: 135, z: 1.05, focus: 1 }); E.letterbox = 0;
    // test-hulp: ?fase=puzzel|game|slot
    const f = new URLSearchParams(location.search).get('fase');
    if (f) {
      begun = true; SND.init(); hide('#start'); phase = 'x';
      if (f === 'puzzel') { decorPuzzel(); try { await puzzel(); await naGekraakt(); await naaigame(); await slot(); } catch (e) { console.error(e); } }
      if (f === 'game') { decorPuzzel(); await naaigame(); await slot(); }
      if (f === 'slot') { await slot(); }
    }
  })();
  window.SHOW = { get phase() { return phase; }, skipStep, submit: v => H.code && H.code(v), knop: i => H.knop && H.knop(i) };
})();
