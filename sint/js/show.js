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
  // tekst → losse letters (zodat ze één voor één verschijnen), met JOOP in eigen letter
  function letters(text) {
    let html = '', n = 0;
    const parts = text.split(/(\bjoop\b)/i);
    for (const part of parts) {
      if (/^joop$/i.test(part)) { html += '<span class="joop">' + 'JOOP'.split('').map(c => `<span class="c" data-i="${n++}">${c}</span>`).join('') + '</span>'; }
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
      while (!skip && Date.now() - t0 < hold) await w(sleep(50));
    } finally { if (a) a.talk = 0; skipLine = null; if (!o.keep) d.classList.add('hidden'); }
  }
  async function lines(arr, o) { for (const [who, t] of arr) await say(who, t, o); }
  function titel(t) { const el = $('#titel'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; setTimeout(() => el.classList.add('hidden'), 4000); }
  const fadeTo = (v, ms = 900) => w(E.tween(E, { fade: v }, ms));

  // ------------------------------------------------------------ helpers voor scènes
  // een kant-en-klare achtergrond (480x270) iets groter en ver weg, zodat de camera kan bewegen
  const bgImg = (img, p = .2) => ({ img, p, x: -60, y: -34, w: 600, h: 338 });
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
  // Ozosnel (het paard van de Sint) met Coco erop en Pieture achterop. Geen slee: dit is geen kerstman.
  function paardActors(x, y, h = 92) {
    const rijden = E.has('rijden');
    const sl = E.actor('paard', { img: rijden ? 'rijden' : 'paard', x, y, h, p: 1, z: 10, shadow: false, bob: 1.2, bobSpeed: 2.6, hideMissing: true });
    const co = E.actor('coco', { h: 80, p: 1, z: 11, alpha: 0 }), pi = E.actor('pieture', { h: 66, p: 1, z: 11, alpha: 0 });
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
  // van het paard af: rijdend paard wordt een staand paard, Coco en Pieture springen eraf
  function afstijgen(sl, co, pi) {
    sl.img = E.has('paard_staand') ? 'paard_staand' : sl.img; sl.h = 74; sl.bob = 0; sl.fps = undefined;
    [co, pi].forEach(a => Object.assign(a, { inSlee: false, clip: null, seat: null, shadow: true, idle: undefined, alpha: 1, z: 11, flip: false }));
    co.h = 80; pi.h = 66; co.x = sl.x + 18; co.y = sl.y; pi.x = sl.x - 8; pi.y = sl.y + 1;
    co.sq = .14; pi.sq = .18; E.tween(co, { sq: 0 }, 420, 'back'); E.tween(pi, { sq: 0 }, 420, 'back');
    E.flash = .18; E.tween(E, { flash: 0 }, 500); SND.ting(1760);
  }
  // opstijgen: duo loopt naar het paard en verdwijnt erop
  async function opstijgen(sl, co, pi) {
    walkTo(co, [sl.x + 14, sl.y], 1500); await walkTo(pi, [sl.x - 6, sl.y + 1], 1600);
    if (E.has('rijden')) { co.alpha = pi.alpha = 0; sl.img = 'rijden'; sl.h = 112; }
    else { co.seat = [-.15, -.25, .6]; pi.seat = [-.36, -.22, .55]; co.h = sl.h * .9; pi.h = sl.h * .75; sl.img = 'paard'; }
    co.inSlee = pi.inSlee = true; co.shadow = pi.shadow = false;
    E.flash = .18; E.tween(E, { flash: 0 }, 500); SND.ting(1568);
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
    return { layers, glow: glowFrom([['far', .25, -150, 10, .5]]) };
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
    // lichtbundels
    const beams = [[-40, 0], [120, 1.3], [330, 2.1], [520, 3.7], [700, 4.4], [880, 5.3]];
    const beamCol = ['255,240,200', '160,220,255', '255,150,230', '255,240,200', '150,255,220', '255,200,150'];
    const over = (g, t, view) => {
      view(.45); g.globalCompositeOperation = 'lighter';
      beams.forEach(([bx, ph], i) => {
        const ang = Math.sin(t * .5 + ph) * .45, x0 = bx + 40, y0 = 230, len = 380;
        const x1 = x0 + Math.sin(ang) * len, y1 = y0 - Math.cos(ang) * len, wdt = 34;
        const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${beamCol[i]},.38)`); gr.addColorStop(1, `rgba(${beamCol[i]},0)`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 2, y0); g.lineTo(x1 - wdt * Math.cos(ang), y1 - wdt * Math.sin(ang)); g.lineTo(x1 + wdt * Math.cos(ang), y1 + wdt * Math.sin(ang)); g.lineTo(x0 + 2, y0); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    };
    return { layers, over: E.img.bg_studios ? null : over, glow: glowFrom([['mid', .45, -150, 10, .8], ['far', .2, -200, 8, .4]]) };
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
    return { layers, glow: glowFrom([['far', .25, -200, 0, .45], ['mid', .55, -150, 0, .6], ['binding', .55, -150, 0, .9], ['near', 1.5, -300, 0, .7]]) };
  }
  // huis 42: achtergrond-afbeelding (344x192 of eigen art) over de hele wereld
  const HUIS = { x: -24, y: -14, w: 528, h: 297 };
  function huisRect(ix, iy, iw, ih) { // rechthoek in plaatjes-coördinaten (344x192) → wereld
    const im = E.img.bg_huis, sx = HUIS.w / (im ? im.width : 344), sy = HUIS.h / (im ? im.height : 192);
    return [HUIS.x + ix * sx, HUIS.y + iy * sy, iw * sx, ih * sy];
  }
  // posities in het huis (plaatjes-coördinaten van huis42_1_frontaal.png; art/film/film.js mag ze overschrijven)
  const OUDHUIS = { raamBeneden: [134, 104, 56, 36], zolderRaam: [152, 26, 40, 11], deur: [208, 108, 18, 42], stoep: 168, lamp: [77, 58] };
  const NIEUWHUIS = { raamBeneden: [238, 113, 54, 63], zolderRaam: [222, 16, 25, 36], deur: [182, 128, 20, 60], stoep: 222, lamp: [117, 80] };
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
    const glow = glowFrom([['huis', .9, 0, 0, .55]]);
    return { layers, glow, tick: famTick };
  }
  // familie achter het raam: niet iedereen tegelijk. Oma (Ada) staat er vast, op de tweede plek wisselen
  // Bobby, Mark en Storm elkaar af (zakken weg en komen weer omhoog). Jopie naait op zolder, Macho bij de deur.
  const FAM = { on: true, next: 0, pool: ['bobby', 'mark', 'storm'], i: 0, busy: false };
  function familieInRaam() {
    const r = huisRect(...HP.raamBeneden), z = huisRect(...HP.zolderRaam);
    const base = r[1] + r[3] + 6, tint = 'rgba(255,170,80,.12)';
    FAM.r = r; FAM.base = base; FAM.on = true; FAM.next = E.t + 5; FAM.busy = false;
    E.actor('vera', { x: r[0] + r[2] * .3, y: base, h: r[3] * 1.05, p: .9, z: 1, clip: r, tint, ph: 0 });
    E.actor('raam2', { img: 'bobby', x: r[0] + r[2] * .72, y: base, h: r[3] * 1.08, p: .9, z: 2, clip: r, tint, ph: 2 });
    E.actor('jopie', { img: 'jopie_naai', x: z[0] + z[2] * .5, y: z[1] + z[3] * 1.5, h: z[3] * 1.35, p: .9, z: 6, clip: z, tint: 'rgba(255,190,110,.12)', bob: .4, bobSpeed: 5 });
    const d = huisRect(...HP.deur);
    E.actor('macho', { x: d[0] + d[2] * .5 + 16, y: d[1] + d[3] + 4, h: 24, p: .9, z: 7 });
  }
  async function famWissel(naar) {
    const a = E.get('raam2'); if (!a || FAM.busy) return; FAM.busy = true;
    const hs = { bobby: 1.08, mark: 1.18, storm: 1.22 };
    await E.tween(a, { y: FAM.base + FAM.r[3] * .9 }, 450, 'in');
    a.img = naar; a.h = FAM.r[3] * (hs[naar] || 1.1); a.flip = Math.random() < .5;
    await E.tween(a, { y: FAM.base + 4 }, 380, 'out'); await E.tween(a, { y: FAM.base }, 250, 'io');
    FAM.busy = false;
  }
  function famTick(t) {
    if (!FAM.on || !E.get('raam2') || t < FAM.next) return;
    FAM.next = t + 6 + Math.random() * 5;
    FAM.i = (FAM.i + 1) % FAM.pool.length; famWissel(FAM.pool[FAM.i]);
  }
  // Coco en Pieture op de stoep, rechts van de deur. Groot genoeg naast het huis (deur ≈ 75 px).
  const STAAN = () => { const y = huisRect(0, HP.stoep, 1, 1)[1] + 26; return { co: [338, y], pi: [418, y + 2] }; };
  // camera op Coco + Pieture: voeten op ~74% van het beeld, zodat ze boven het tekstvak staan
  const camDuo = (z = 2) => {
    const st = STAAN(); z = Math.min(z, 1.7); const vh = 270 / z;
    let x = (st.co[0] + st.pi[0]) / 2; const half = 240 / z; x = Math.min(x, 500 - half);
    return { x, y: st.co[1] - .17 * vh, z, focus: 1 };
  };

  // ------------------------------------------------------------ het filmpje
  async function film() {
    E.fade = 1; E.letterbox = 1;
    SND.music('muziek_A_speeldoos', .5, 2500);
    const combi = (...f) => t => f.forEach(fn => fn && fn(t));

    // 1. Hoog in de lucht: Coco op Ozosnel, Pieture achterop
    E.clear(); let sc = sceneLucht();
    let { sl, co, pi } = paardActors(-90, 150, 92); const cf = { on: true, dx: 40, dy: 0 };
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc);
    E.camSet({ x: 160, y: 120, z: 1, focus: 1 });
    fadeTo(0, 2500); titel('Coco Sintel & Haute Pieture'); SND.fx('ozosnel_hoeven_dak', .35);
    E.tween(sl, { x: 330 }, 9000, 'out');
    await ws(3500);
    E.camTo({ z: 1.6 }, 2500);
    await lines(TXT.s1);
    cf.dx = 0; E.tween(sl, { x: 900, y: 100 }, 4000, 'in'); E.camTo({ z: 1.2 }, 3000);
    SND.fx('fx_overgang_whoosh', .5); await ws(1800); await fadeTo(1, 700);

    // 2. Langs de studio's
    E.clear(); sc = sceneStudios(); ({ sl, co, pi } = paardActors(-70, E.img.bg_studios ? 150 : 190, 88)); cf.on = true; cf.dx = 30;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 100, y: 110, z: 1.25, focus: 1 });
    E.tween(sl, { x: 360 }, 8000, 'out'); fadeTo(0, 900);
    await ws(1600);
    E.flash = .3; E.tween(E, { flash: 0 }, 900); SND.ting(2093);
    E.camTo({ z: 1.65 }, 2000);
    await say(...TXT.s2[0]); await say(...TXT.s2[1]);
    E.flash = .22; E.tween(E, { flash: 0 }, 700);
    await say(...TXT.s2[2]); await say(...TXT.s2[3]);
    E.tween(sl, { x: 900 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1600); await fadeTo(1, 700);

    // 3. Over het dorp
    E.clear(); sc = sceneDorp(); ({ sl, co, pi } = paardActors(-70, 135, 88)); cf.dx = 30; cf.dy = 10;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 120, y: 120, z: 1.2, focus: 1 });
    E.tween(sl, { x: 420 }, 9000, 'out'); fadeTo(0, 900);
    await ws(2500);
    await say(...TXT.s3[0]);
    SND.ting(1760); sl.sq = .06; E.tween(sl, { sq: 0 }, 400); await say(...TXT.s3[1]);
    for (const l of TXT.s3.slice(2)) await say(...l);
    E.tween(sl, { x: 1000, y: 180 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1700); await fadeTo(1, 700);

    // 4. De Gozewijnstraat: Ozosnel landt, het duo springt eraf en loopt naar de stoep
    E.clear(); sc = sceneHuis(); familieInRaam(); FAM.next = E.t + 9;
    ({ sl, co, pi } = paardActors(-110, 40, 112)); cf.on = false;
    sc.tick = combi(followSlee(sl, co, pi, cf), famTick); E.setScene(sc); E.camSet({ x: 240, y: 135, z: 1, focus: .95 });
    fadeTo(0, 1200);
    const st = STAAN(), stoepY = st.co[1];
    SND.fx('ozosnel_hoeven_dak', .55);
    await wn(E.tween(sl, { x: 78, y: stoepY + 1 }, 3600, 'out'));
    sl.x = 78; sl.y = stoepY + 1;
    SND.fx('ozosnel_hoeven_straat', .6); E.shake(250); SND.fx('ozosnel_snuiven', .6);
    afstijgen(sl, co, pi);
    await ws(500);
    walkTo(co, st.co, 2300); await ws(250); walkTo(pi, st.pi, 2500);
    E.camTo(camDuo(1.8), 2600);
    await ws(2600); co.flip = false; pi.flip = true;
    await say(...TXT.s4[0]); pi.flip = false;
    await say(...TXT.s4[1]); const uk = pose(pi, 'pieture_klap'); await say(...TXT.s4[2]); uk(); await say(...TXT.s4[3]);

    // 5. Oma
    co.img = 'coco_boek'; SND.fx('fx_klop_klop', 0); await say(...TXT.s5a[0]);
    for (const l of TXT.s5a.slice(1)) await say(...l);
    co.img = 'coco';
    // oma achter het raam, armen over elkaar
    FAM.on = false;
    const rb = huisRect(...HP.raamBeneden);
    const vera = E.get('vera'), r2 = E.get('raam2'); vera.img = 'vera_boos'; E.tween(vera, { x: rb[0] + rb[2] * .5, h: rb[3] * 1.4 }, 400);
    if (r2) E.tween(r2, { alpha: 0 }, 300);
    E.camTo({ x: rb[0] + rb[2] / 2, y: rb[1] + rb[3] / 2, z: 3.4, focus: .9 }, 900, 'out'); SND.fx('fx_code_fout', .35);
    await ws(2600);
    E.camTo(camDuo(2), 500, 'out'); E.shake(200); co.flip = true;
    await say(...TXT.s5b[0]); co.flip = false; const us = pose(co, 'coco_schrik');
    vera.img = E.has('vera_plaag') ? 'vera_plaag' : 'vera';
    E.camTo({ x: rb[0] + rb[2] / 2, y: rb[1] + rb[3] / 2, z: 3.4, focus: .9 }, 500, 'out'); await ws(1800);
    us(); E.tween(vera, { x: rb[0] + rb[2] * .3, h: rb[3] * 1.05 }, 600); vera.img = 'vera'; if (r2) E.tween(r2, { alpha: 1 }, 600);
    FAM.on = true; FAM.next = E.t + 3;

    // 6. Jopie
    const zr = huisRect(...HP.zolderRaam);
    SND.musicVolume(.35, 2000);
    await wn(E.camTo({ x: zr[0] + zr[2] / 2, y: zr[1] + zr[3] / 2 + 4, z: 3.2, focus: .9 }, 5000));
    await say(...TXT.s6[0]); await say(...TXT.s6[1]);
    await wn(E.camTo({ x: 300, y: 165, z: 1.5, focus: .9 }, 2600));
    await say(...TXT.s6[2]);
    pi.img = 'pieture_blij'; await say(...TXT.s6[3]); pi.img = 'pieture';
    const macho = E.get('macho'); E.camTo({ x: macho.x, y: macho.y - 12, z: 3, focus: .9 }, 700, 'out'); await ws(800);
    SND.woef(); macho.sq = .15; E.tween(macho, { sq: 0 }, 300); await ws(1400);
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
    E.actor('paard', { img: E.has('paard_staand') ? 'paard_staand' : 'paard', x: 78, y: st.co[1] + 1, h: 74, p: 1, z: 10, shadow: false, hideMissing: true });
    E.actor('coco', { x: st.co[0], y: st.co[1], h: 80, z: 11 }); E.actor('pieture', { x: st.pi[0], y: st.pi[1], h: 66, z: 11 });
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
    E.letterbox = 0; E.camTo({ x: 300, y: 160, z: 1.32, focus: 1 }, 2200);
    SND.music('muziek_C_puzzel_loop', .4, 3000);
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
      if (Date.now() - lastTalk < 26000) { if (Math.random() < .25) rondkuieren(); return; }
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
    SND.music('muziek_A_speeldoos', .5, 2000);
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
    async oma(co, pi, L) { const v = E.get('vera'); co.flip = true; const u = pose(co, 'coco_zwaai'); await say(...L[0]); if (v) v.img = E.has('vera_plaag') ? 'vera_plaag' : 'vera_boos';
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
    if (skipNu) { puzzelExtra = null; E.fade = 0; return; }
    const f = document.createElement('iframe'); f.src = 'naaigame.html'; f.allow = 'autoplay'; $('#gameWrap').innerHTML = ''; $('#gameWrap').appendChild(f); show('#gameWrap');
    phone('naai', {});
    await new Promise(res => {
      const on = e => {
        const d = e.data || {};
        if (d.type === 'naaigame-tril') tril(d.ms || 120);
        if (d.type === 'naaigame-klaar') { window.removeEventListener('message', on); res(); }
      };
      window.addEventListener('message', on);
      puzzelExtra = { skipGame: () => { try { f.contentWindow.postMessage({ type: 'naaigame-skip' }, '*'); } catch (e) {} setTimeout(res, 400); } };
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
    SND.music('muziek_A_speeldoos', .5, 1500);
    phone('tekst', { tekst: 'Kijk naar de tv! 📺' });
    await sleep(900);
    pi.img = 'pieture_blij'; await say(...TXT.naGame[0]); pi.img = 'pieture';
    co.img = 'coco_zwaai'; SND.ting(2093); await say(...TXT.naGame[1]); co.img = 'coco';
    await say(...TXT.naGame[2]); const uo = pose(pi, 'pieture_oogrol'); await say(...TXT.naGame[3]); uo(); const us2 = pose(co, 'coco_schrik'); await ws(900); us2();
    // slotgrap: het Joop-jasje
    E.flash = .9; E.tween(E, { flash: 0 }, 1200); co.img = 'coco_joop'; co.sq = .12; E.tween(co, { sq: 0 }, 700); SND.ting(1568); setTimeout(() => SND.ting(2093), 180); setTimeout(() => SND.ting(2637), 360);
    E.camTo({ x: co.x, y: co.y - 52, z: 2.6, focus: 1 }, 1200, 'out');
    await say(...TXT.joop[0]); const uk2 = pose(pi, E.has('pieture_klap') ? 'pieture_klap' : 'pieture_blij'); await say(...TXT.joop[1]); uk2(); await say(...TXT.joop[2]);
    E.camTo(camDuo(1.6), 1500);
    await say(...TXT.naGame[4]);
    // weg op Ozosnel
    const sl = E.get('paard');
    E.camTo({ x: 240, y: 150, z: 1.15, focus: 1 }, 2000);
    await opstijgen(sl, co, pi);
    E.scene.tick = t => { followSlee(sl, co, pi, { on: false })(); famTick(t); };
    SND.fx('ozosnel_snuiven', .6); await sleep(500); SND.fx('ozosnel_hoeven_straat', .6);
    sl.bob = 1.2; await E.tween(sl, { x: 640, y: -80 }, 4200, 'in');
    if (E.img.bg_bakboord) { // de voorraadkast op de Bakboord
      await E.tween(E, { fade: 1 }, 700);
      E.clear(); D.lights = [{ x: 245, y: 125, r: 60, c: '255,200,120', layer: 'b' }, { x: 460, y: 120, r: 80, c: '255,180,90', layer: 'b' }];
      E.setScene({ layers: [{ img: 'bg_bakboord', p: 1, x: 0, y: 0, w: 480, h: 270 }], glow: glowFrom([['b', 1, 0, 0, .55]]) });
      E.snowAmt = 0; E.camSet({ x: 240, y: 135, z: 1, focus: 1 }); E.tween(E, { fade: 0 }, 900);
      E.camTo({ x: 245, y: 150, z: 1.5 }, 7000, 'io');
      await sleep(1200);
    }
    // eindkaart
    $('#slotT').textContent = CONFIG.slotTitel; $('#slotP').textContent = CONFIG.slotTekst; show('#slot');
    phone('tekst', { tekst: 'Ga maar snel naar de Bakboord! 📚 Kijk in de voorraadkast.' }); tril(600);
    confetti(9000); SND.fx('fx_code_goed', .7);
    phase = 'einde';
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
    if (!E.get('coco') || E.get('coco').inSlee || !E.get('raam2')) decorPuzzel();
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
  function startYT(ids) {
    return new Promise(res => {
      if (!window.YT || !YT.Player) return res(false);
      let i = 0; show('#yt');
      const tryNext = () => {
        if (i >= ids.length) { hide('#yt'); return res(false); }
        const id = ids[i++];
        if (ytPlayer) { try { ytPlayer.destroy(); } catch (e) {} }
        $('#yt').innerHTML = '<div id="ytp"></div>';
        let done = false; const fin = ok => { if (done) return; done = true; clearTimeout(to); ok ? res(true) : tryNext(); };
        const to = setTimeout(() => fin(false), 9000);
        ytPlayer = new YT.Player('ytp', {
          videoId: id, width: '100%', height: '100%',
          playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1, rel: 0, playsinline: 1, loop: 1, playlist: id, start: 300 + Math.floor(Math.random() * 1500) },
          events: {
            onReady: e => { try { e.target.unMute(); e.target.setVolume(70); e.target.playVideo(); } catch (x) {}
              setTimeout(() => { try { if (!done && e.target.getPlayerState() !== 1) { e.target.mute(); e.target.playVideo(); } } catch (x) {} }, 2500); },
            onStateChange: e => { if (e.data === 1) fin(true); if (e.data === 0) { try { e.target.seekTo(60); e.target.playVideo(); } catch (x) {} } },
            onError: () => fin(false)
          }
        });
      };
      tryNext();
    });
  }
  // wachtstand: haardvuur tot Jopie op Start tikt
  async function klaarzetten() {
    if (phase !== 'start') return;
    SND.init(); fullscreen(); keepAwake();
    phase = 'vuur'; hide('#start'); document.body.style.cursor = 'none';
    phone('keuze', { knoppen: ['▶ Start!'] });
    const eigen = ytIdFrom(($('#ytLink').value || '').trim());
    const ok = await startYT(eigen ? [eigen, ...CONFIG.haardvuurVideos] : CONFIG.haardvuurVideos);
    if (!ok && phase === 'vuur') { const v = $('#vuur'); v.classList.remove('hidden'); v.style.opacity = 1; VUUR.start(v, SND.ctx()); }
  }
  // de grap: het haardvuur hapert, BOE! Coco en Pieture springen in beeld, en Coco duwt het vuur opzij
  const srcV = im => im ? im._src + (window.BUILD ? '?v=' + BUILD : '') : '';
  // een (strip-)plaatje als groot sprite-element op de kaap-laag; speelt de frames af
  function sprite(el, key) {
    clearInterval(el._t); const im = E.img[key]; if (!im) { el.style.backgroundImage = 'none'; return; }
    const n = E.info(key).frames || 1, fw = im.width / n, fps = E.info(key).fps || 8;
    el.style.backgroundImage = `url("${srcV(im)}")`; el.style.backgroundSize = `${n * 100}% 100%`; el.style.aspectRatio = `${fw} / ${im.height}`;
    let f = 0; const set = () => { el.style.backgroundPosition = n > 1 ? `${(f % n) / (n - 1) * 100}% 0` : '0 0'; };
    set(); if (n > 1) el._t = setInterval(() => { f++; if (E.info(key).eenmalig && f >= n) { f = n - 1; clearInterval(el._t); } set(); }, 1000 / fps);
  }
  async function kaap() {
    const yt = $('#yt'), vu = $('#vuur'); const bron = !yt.classList.contains('hidden') ? yt : vu;
    const kc = $('#kaapCoco'), kp = $('#kaapPiet');
    sprite(kc, E.has('coco_duw') ? 'coco_duw' : 'coco'); sprite(kp, E.has('pieture_vogue') ? 'pieture_vogue' : 'pieture_blij');
    show('#kaap'); bron.classList.add('glitch'); $('#ruis').classList.add('aan'); SND.ruis(.9);
    try { ytPlayer && ytPlayer.setVolume(25); } catch (e) {}
    await sleep(900);
    // BOE!
    try { ytPlayer && ytPlayer.pauseVideo(); } catch (e) {}
    $('#ruis').classList.remove('aan'); bron.classList.remove('glitch');
    kc.className = 'scare'; $('#flits').classList.remove('aan'); void $('#flits').offsetWidth; $('#flits').classList.add('aan');
    $('#tv').classList.remove('schok'); void $('#tv').offsetWidth; $('#tv').classList.add('schok'); SND.boe(); tril(400);
    await sleep(650);
    kp.className = 'scare'; SND.boe(.6); $('#tv').classList.remove('schok'); void $('#tv').offsetWidth; $('#tv').classList.add('schok');
    await sleep(900);
    sprite(kc, E.has('coco_lach') ? 'coco_lach' : 'coco'); sprite(kp, E.has('pieture_juich_anim') ? 'pieture_blij_anim' : 'pieture_blij');
    try { await say(...TXT.boe[0]); } catch (e) {}
    // terug naar normaal formaat: Coco duwt het haardvuur opzij
    kc.style.transition = 'none'; kc.className = ''; kp.className = ''; sprite(kc, E.has('coco_duw') ? 'coco_duw' : 'coco');
    void kc.offsetWidth; kc.style.transition = ''; kc.classList.add('in');
    bron.style.transition = 'transform 1.3s cubic-bezier(.5,0,.3,1)'; bron.style.transform = 'translateX(-34%) rotate(-2deg)';
    try { await say(...TXT.boe[1]); } catch (e) {}
    try { await say(...TXT.kaap[0]); sprite(kp, E.has('pieture_oogrol') ? 'pieture_oogrol' : 'pieture_blij'); kp.classList.add('in'); SND.ting(2093); await say(...TXT.kaap[1]); await say(...TXT.kaap[2]); } catch (e) {}
    bron.style.transform = 'translateX(-115%) rotate(-7deg)'; kc.classList.add('weg'); kp.classList.add('weg');
    try { ytPlayer && ytPlayer.setVolume(0); } catch (e) {} VUUR.fadeOut(800);
    await sleep(1400);
    hide('#yt'); hide('#vuur'); hide('#kaap'); try { ytPlayer && ytPlayer.destroy(); } catch (e) {} ytPlayer = null;
  }
  async function begin() {
    if (begun) return; begun = true; beganAt = Date.now(); SND.init(); keepAwake();
    const wasVuur = phase === 'vuur'; phase = 'film'; hide('#start');
    if (!wasVuur) fullscreen();
    phone('tekst', { tekst: 'Kijk naar de tv! 📺' });
    E.fade = 1; E.letterbox = 1;
    if (wasVuur) await kaap();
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
