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
  const ws = ms => w(sleep(ms));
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
  if (LINK) {
    show('#qrwrap'); $('#qr').appendChild(LINK.qrCanvas(330));
    phone('keuze', { knoppen: ['▶ Start!'] });
    H.knop = () => { if (phase === 'start' || phase === 'vuur') begin(); };
  }

  // ------------------------------------------------------------ tekstvak
  let skipLine = null;
  async function say(who, text, o = {}) {
    const d = $('#dlg'); d.className = (who || '') + (o.cls ? ' ' + o.cls : '');
    void d.offsetWidth; d.classList.add('in');
    const nm = d.querySelector('.name'); nm.textContent = NAMEN[who] || ''; nm.style.display = NAMEN[who] ? '' : 'none';
    const tx = d.querySelector('.txt'); tx.textContent = '';
    const a = E.get(who); if (a) a.talk = 1;
    phone('tekst', { tekst: (NAMEN[who] ? NAMEN[who] + ': ' : '') + text });
    let skip = false; skipLine = () => { skip = true; };
    const cps = CONFIG.tekstSnelheid; let i = 0;
    try {
      while (i < text.length && !skip) {
        i++; tx.textContent = text.slice(0, i); const ch = text[i - 1];
        if (i % 2 === 0 && /[a-zà-ü]/i.test(ch)) SND.blip(who, ch);
        await ws(/[,.?!…]/.test(ch) && text[i] === ' ' ? 1000 / cps * 6 : 1000 / cps);
      }
      tx.textContent = text; if (a) a.talk = 0; d.classList.add('klaar');
      skip = false; const hold = (CONFIG.leesTijd + text.length * (CONFIG.leesPerLetter ?? .035)) * 1000, t0 = Date.now();
      while (!skip && Date.now() - t0 < hold) await ws(50);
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
  // slee met Coco en Pieture erin
  function sleeActors(x, y, h = 40) {
    const echt = !!E.img.slee; if (echt) h *= 1.45;
    const sl = E.actor('slee', { x, y, h, p: 1, z: 10, shadow: false, bob: 2, bobSpeed: 2.6, placeholder: D.drawSlee });
    const inf = E.info('slee'), seats = echt ? inf.zitplaatsen : [[-.78, -.22], [-.38, -.22]];
    const co = E.actor('coco', { h: h * (echt ? inf.coco : 1.05), p: 1, z: 5, shadow: false });
    const pi = E.actor('pieture', { h: h * (echt ? inf.pieture : .85), p: 1, z: 6, shadow: false });
    co.seat = seats[0]; pi.seat = seats[1]; co.inSlee = pi.inSlee = true;
    return { sl, co, pi };
  }
  function followSlee(sl, co, pi, camFollow) {
    return () => {
      const bob = Math.sin(E.t * 2.6) * 2;
      [co, pi].forEach(a => { if (a.inSlee) { a.x = sl.x + a.seat[0] * sl.h; a.y = sl.y + a.seat[1] * sl.h + bob; a.flip = false; } });
      if (camFollow.on) E.cam.x += (sl.x + camFollow.dx - E.cam.x) * .06, E.cam.y += (sl.y - 20 + camFollow.dy - E.cam.y) * .04;
    };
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
    return { layers, glow };
  }
  // familie achter het raam
  function familieInRaam() {
    const r = huisRect(...HP.raamBeneden), z = huisRect(...HP.zolderRaam);
    const base = r[1] + r[3] + 10, tint = 'rgba(255,170,80,.16)';
    const fam = [['mark', .18, 1.15], ['storm', .4, 1.25], ['bobby', .62, 1.1], ['vera', .84, 1.0]];
    fam.forEach(([n, fx, hs], i) => E.actor(n, { x: r[0] + r[2] * fx, y: base, h: r[3] * hs, p: .9, z: 1 + i, clip: r, tint, bob: .6, bobSpeed: 1 + i * .3, ph: i }));
    E.actor('jopie', { img: 'jopie_naai', x: z[0] + z[2] * .5, y: z[1] + z[3] * 1.5, h: z[3] * 1.35, p: .9, z: 6, clip: z, tint: 'rgba(255,190,110,.14)' });
    const d = huisRect(...HP.deur);
    E.actor('macho', { x: d[0] + d[2] * .5 + 14, y: d[1] + d[3] + 4, h: 18, p: .9, z: 7, bob: .5, bobSpeed: 4 });
  }
  // camera op Coco + Pieture, zo dat ze boven het tekstvak staan
  const camDuo = (z = 2.2) => { const st = STAAN(); const x = (st.co[0] + st.pi[0]) / 2, y = st.co[1]; return { x, y: y - 0.2 * 270 / z - 8, z, focus: 1 }; };
  const STAAN = () => { const y = huisRect(0, HP.stoep, 1, 1)[1] + 22; return { co: [352, y], pi: [392, y + 2] }; };

  // ------------------------------------------------------------ het filmpje
  async function film() {
    E.fade = 1; E.letterbox = 1;
    SND.music('muziek_A_speeldoos', .5, 2500);

    // 1. Hoog in de lucht
    E.clear(); let sc = sceneLucht();
    let { sl, co, pi } = sleeActors(-80, 128, 42); const cf = { on: true, dx: 40, dy: 0 };
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc);
    E.camSet({ x: 160, y: 120, z: 1, focus: 1 });
    fadeTo(0, 2500); titel('Coco Sintel & Haute Pieture');
    E.tween(sl, { x: 330 }, 9000, 'out');
    await ws(3500);
    E.camTo({ z: 1.7 }, 2500);
    await lines(TXT.s1);
    cf.dx = 0; E.tween(sl, { x: 900, y: 90 }, 4000, 'in'); E.camTo({ z: 1.2 }, 3000);
    SND.fx('fx_overgang_whoosh', .5); await ws(1800); await fadeTo(1, 700);

    // 2. Langs de studio's
    E.clear(); sc = sceneStudios(); ({ sl, co, pi } = sleeActors(-60, E.img.bg_studios ? 120 : 175, 40)); cf.on = true; cf.dx = 30;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 100, y: 110, z: 1.25, focus: 1 });
    E.tween(sl, { x: 360 }, 8000, 'out'); fadeTo(0, 900);
    await ws(1600);
    E.flash = .3; E.tween(E, { flash: 0 }, 900); SND.ting(2093);
    E.camTo({ z: 1.75 }, 2000);
    await say(...TXT.s2[0]); await say(...TXT.s2[1]);
    E.flash = .22; E.tween(E, { flash: 0 }, 700);
    await say(...TXT.s2[2]); await say(...TXT.s2[3]);
    E.tween(sl, { x: 900 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1600); await fadeTo(1, 700);

    // 3. Over het dorp
    E.clear(); sc = sceneDorp(); ({ sl, co, pi } = sleeActors(-60, 110, 40)); cf.dx = 30; cf.dy = 10;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 120, y: 120, z: 1.2, focus: 1 });
    E.tween(sl, { x: 420 }, 9000, 'out'); fadeTo(0, 900);
    await ws(2500);
    await say(...TXT.s3[0]);
    co.img = 'coco_zwaai'; SND.ting(1760); await say(...TXT.s3[1]); co.img = 'coco';
    for (const l of TXT.s3.slice(2)) await say(...l);
    E.tween(sl, { x: 1000, y: 160 }, 3500, 'in'); SND.fx('fx_overgang_whoosh', .5); await ws(1700); await fadeTo(1, 700);

    // 4. De Gozewijnstraat
    E.clear(); sc = sceneHuis(); familieInRaam();
    ({ sl, co, pi } = sleeActors(-90, 40, 40)); cf.on = false;
    sc.tick = followSlee(sl, co, pi, cf); E.setScene(sc); E.camSet({ x: 240, y: 135, z: 1, focus: .95 });
    fadeTo(0, 1200);
    const st = STAAN(), stoepY = st.co[1];
    SND.fx('ozosnel_hoeven_dak', .55);
    await w(E.tween(sl, { x: 95, y: stoepY + 2 }, 3600, 'out'));
    SND.fx('ozosnel_hoeven_straat', .6); E.shake(250); SND.fx('ozosnel_snuiven', .6);
    sl.bob = 0; sl.fps = .0001;
    // uitstappen
    co.inSlee = pi.inSlee = false; co.shadow = pi.shadow = true; co.h = 56; pi.h = 44;
    E.tween(co, { x: st.co[0], y: st.co[1] }, 2200); await ws(300); E.tween(pi, { x: st.pi[0], y: st.pi[1] }, 2200);
    E.camTo(camDuo(1.9), 2600);
    await ws(2400);
    await lines(TXT.s4);

    // 5. Oma
    co.img = 'coco_boek'; SND.fx('fx_klop_klop', 0); await say(...TXT.s5a[0]);
    for (const l of TXT.s5a.slice(1)) await say(...l);
    co.img = 'coco';
    // oma achter het raam, armen over elkaar
    const rb = huisRect(...HP.raamBeneden);
    const vera = E.get('vera'); vera.img = 'vera_boos'; E.tween(vera, { x: rb[0] + rb[2] * .5, h: rb[3] * 1.5 }, 400);
    ['mark', 'storm', 'bobby'].forEach(n => E.tween(E.get(n), { alpha: .25 }, 400));
    E.camTo({ x: rb[0] + rb[2] / 2, y: rb[1] + rb[3] / 2, z: 3.4, focus: .9 }, 900, 'out'); SND.fx('fx_code_fout', .35);
    await ws(2600);
    E.camTo(camDuo(2.4), 500, 'out'); E.shake(200); co.flip = true;
    await say(...TXT.s5b[0]); co.flip = false;
    E.tween(vera, { x: rb[0] + rb[2] * .84, h: rb[3] * 1.0 }, 600); vera.img = 'vera'; ['mark', 'storm', 'bobby'].forEach(n => E.tween(E.get(n), { alpha: 1 }, 600));

    // 6. Jopie
    const zr = huisRect(...HP.zolderRaam);
    SND.musicVolume(.35, 2000);
    await w(E.camTo({ x: zr[0] + zr[2] / 2, y: zr[1] + zr[3] / 2 + 4, z: 3.2, focus: .9 }, 5000));
    await say(...TXT.s6[0]); await say(...TXT.s6[1]);
    await w(E.camTo({ x: 300, y: 150, z: 1.5, focus: .9 }, 2600));
    await say(...TXT.s6[2]); await say(...TXT.s6[3]);
    const macho = E.get('macho'); E.camTo({ x: macho.x, y: macho.y - 10, z: 3, focus: .9 }, 700, 'out'); await ws(800);
    SND.woef(); macho.sq = .15; E.tween(macho, { sq: 0 }, 300); await ws(1400);
    SND.musicVolume(.5, 1500);

    // 7. Het probleem
    co.flip = false; E.camTo(camDuo(2.3), 1400); await ws(1400);
    await say(...TXT.s7[0]);
    pi.img = 'pieture_blij'; await say(...TXT.s7[1]); pi.img = 'pieture';
    E.shake(200); await say(...TXT.s7[2]);
    await say(...TXT.s7[3]);
  }

  // puzzel-decor opbouwen (ook als het filmpje is overgeslagen)
  function decorPuzzel() {
    E.clear(); const sc = sceneHuis(); familieInRaam(); E.setScene(sc);
    const st = STAAN();
    E.actor('slee', { x: 95, y: st.co[1] + 2, h: E.img.slee ? 58 : 40, p: 1, z: 10, shadow: false, placeholder: D.drawSlee, fps: 0.0001 });
    E.actor('coco', { x: st.co[0], y: st.co[1], h: 56 }); E.actor('pieture', { x: st.pi[0], y: st.pi[1], h: 44 });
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

  async function puzzel() {
    phase = 'code';
    $('#stage').classList.add('blur'); E.letterbox = 0; E.camTo({ x: 260, y: 150, z: 1.15, focus: 1 }, 2000);
    SND.music('muziek_C_puzzel_loop', .45, 3000);
    $('#clues').innerHTML = CONFIG.gedicht.map(a => a ? a.replace(/</g, '&lt;') : '').join('<br>');
    show('#code'); const inp = $('#inp'); inp.value = '';
    phone('code', { hint: 'DD MM JJJJ', lengte: 8 });
    let left = CONFIG.minuten * 60, hintI = 0, foutI = 0, idleI = 0, lastTalk = Date.now(), busy = false, klaar;
    const done = new Promise(r => { klaar = r; });
    const talk = async (who, t, o = {}) => { busy = true; try { await say(who, t, Object.assign({ cls: 'side' }, o)); } catch (e) {} busy = false; lastTalk = Date.now(); };
    const showHint = async () => {
      if (hintI >= TXT.hint.length) return; const [who, t] = TXT.hint[hintI++];
      const h = $('#hint'); h.textContent = '💡 ' + t; h.classList.remove('hidden'); melding('💡 ' + t);
      await talk(who, t);
    };
    const submit = async v => {
      if (phase !== 'code' || !v) return;
      inp.value = fmt(v);
      if (isGood(v)) { $('#bar').classList.add('goed'); klaar('goed'); return; }
      $('#bar').classList.remove('schud'); void $('#bar').offsetWidth; $('#bar').classList.add('schud');
      SND.fx('fx_code_fout', .6); tril(300); melding('Nee hoor! Probeer het nog eens.');
      const [who, t] = TXT.fout[foutI++ % TXT.fout.length]; await talk(who, t);
      inp.value = '';
    };
    H.code = submit;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit(inp.value); } };
    puzzelExtra = { hint: showHint, min: () => { left = Math.max(5, left - 60); }, goed: () => klaar('goed') };
    // leven op de achtergrond
    let wander = setInterval(() => {
      if (phase !== 'code') return;
      const co = E.get('coco'), pi = E.get('pieture'); if (!co || !pi) return;
      const nx = 300 + R(0, 120); E.tween(pi, { x: nx }, 2500); pi.flip = nx < pi.x;
      if (Math.random() < .35) { const cx = 320 + R(0, 90); co.flip = cx < co.x; E.tween(co, { x: cx }, 3200); }
      if (Math.random() < .2) machoRen();
    }, 6500);
    const tick = setInterval(() => {
      if (phase !== 'code') return;
      left--; const m = Math.floor(Math.max(0, left) / 60), s = Math.max(0, left) % 60;
      const tm = $('#timer'); tm.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      tm.classList.toggle('laat', left <= 60);
      if (left <= 60 && left > 0 && left % 2 === 0) SND.fx('fx_klok_tik', .25);
      const elapsedMin = (CONFIG.minuten * 60 - left) / 60;
      if (hintI < CONFIG.hintsNaMinuten.length && elapsedMin >= CONFIG.hintsNaMinuten[hintI] && !busy) showHint();
      else if (!busy && Date.now() - lastTalk > 70000) { const [who, t] = TXT.idle[idleI++ % TXT.idle.length]; talk(who, t); }
      if (left <= 0) klaar('tijd');
    }, 1000);
    const how = await done;
    clearInterval(tick); clearInterval(wander); H.code = null; puzzelExtra = null; phase = 'na-code';
    if (skipLine) skipLine();
    hide('#hint');
    SND.fx('fx_code_goed', .8); tril(500); melding('🎉 Goed zo!');
    if (how === 'tijd') { inp.value = `${String(CONFIG.code.d).padStart(2, '0')}-${String(CONFIG.code.m).padStart(2, '0')}-${CONFIG.code.y}`; await say(...TXT.timeout[0], { cls: 'side' }).catch(() => {}); }
    await sleep(1600);
    hide('#code'); $('#bar').classList.remove('goed'); $('#stage').classList.remove('blur'); E.letterbox = 1;
    SND.music('muziek_A_speeldoos', .5, 2000);
  }
  function machoRen() {
    if (E.get('macho_r')) return;
    const m = E.actor('macho_r', { img: 'macho_ren', x: -30, y: 262, h: 22, p: 1.05, z: 20, fps: 14 });
    const pi = E.actor('piet2', { img: 'pieture', x: -70, y: 262, h: 40, p: 1.05, z: 19, alpha: .9 });
    E.tween(pi, { x: 560 }, 4200, 'lin'); E.tween(m, { x: 540 }, 4300, 'lin').then(() => { E.remove('macho_r'); E.remove('piet2'); });
  }

  // ------------------------------------------------------------ gekraakt → keuze → naaigame
  async function naGekraakt() {
    const co = E.get('coco'), pi = E.get('pieture'); const st = STAAN();
    E.tween(co, { x: st.co[0], y: st.co[1] }, 900); E.tween(pi, { x: st.pi[0], y: st.pi[1] }, 900); co.flip = pi.flip = false;
    E.camTo(camDuo(2.2), 1600);
    co.img = 'coco_zwaai'; co.sq = .1; E.tween(co, { sq: 0 }, 500); SND.ting(2093);
    await say(...TXT.goed[0]); co.img = 'coco';
    await say(...TXT.goed[1]); await say(...TXT.goed[2], { keep: true });
    // keuze
    phase = 'keuze';
    $('#k1').textContent = CONFIG.knoppen[0]; $('#k2').textContent = CONFIG.knoppen[1]; show('#keuze');
    phone('keuze', { knoppen: CONFIG.knoppen });
    await w(new Promise(res => { H.knop = res; $('#k1').onclick = () => res(0); $('#k2').onclick = () => res(1); }));
    H.knop = null; hide('#keuze'); hide('#dlg'); SND.ting(1568); tril(150);
  }
  async function naaigame() {
    phase = 'game';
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
    await say(...TXT.naGame[2]); await say(...TXT.naGame[3]);
    // slotgrap: het Joop-jasje
    E.flash = .9; E.tween(E, { flash: 0 }, 1200); co.img = 'coco_joop'; co.sq = .12; E.tween(co, { sq: 0 }, 700); SND.ting(1568); setTimeout(() => SND.ting(2093), 180); setTimeout(() => SND.ting(2637), 360);
    E.camTo({ x: co.x, y: co.y - 0.2 * 90 - 22, z: 3, focus: 1 }, 1200, 'out');
    await say(...TXT.joop[0]); await say(...TXT.joop[1]); await say(...TXT.joop[2]);
    E.camTo(camDuo(1.6), 1500);
    await say(...TXT.naGame[4]);
    // wegvliegen
    const sl = E.get('slee'); const inf = E.info('slee'), echt = !!E.img.slee, seats = echt ? inf.zitplaatsen : [[-.78, -.22], [-.38, -.22]];
    E.tween(co, { x: sl.x + seats[0][0] * sl.h, y: sl.y + seats[0][1] * sl.h, h: sl.h * (echt ? inf.coco : 1.05) }, 1200); E.tween(pi, { x: sl.x + seats[1][0] * sl.h, y: sl.y + seats[1][1] * sl.h, h: sl.h * (echt ? inf.pieture : .85) }, 1300);
    await sleep(1400); co.shadow = pi.shadow = false;
    co.seat = seats[0]; pi.seat = seats[1]; co.inSlee = pi.inSlee = true;
    E.scene.tick = followSlee(sl, co, pi, { on: false });
    SND.fx('ozosnel_snuiven', .6); await sleep(500); SND.fx('ozosnel_hoeven_straat', .6);
    E.camTo({ x: 260, y: 130, z: 1, focus: 1 }, 2500);
    sl.bob = 2; sl.fps = 9; await E.tween(sl, { x: 620, y: -60 }, 4200, 'in');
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
    if (!E.get('coco') || E.get('coco').inSlee || !E.get('mark')) decorPuzzel();
    const co = E.get('coco'); if (co) { co.img = 'coco'; co.flip = false; } const pi = E.get('pieture'); if (pi) pi.img = 'pieture';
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
  // de grap: het haardvuur hapert, Coco duwt het beeld opzij
  async function kaap() {
    const yt = $('#yt'), vu = $('#vuur'); const bron = !yt.classList.contains('hidden') ? yt : vu;
    show('#kaap'); bron.classList.add('glitch'); $('#ruis').classList.add('aan'); SND.ruis(1.3);
    try { ytPlayer && ytPlayer.pauseVideo(); } catch (e) {}
    await sleep(1300); $('#ruis').classList.remove('aan'); bron.classList.remove('glitch');
    const kc = $('#kaapCoco'), kp = $('#kaapPiet');
    kc.src = (E.img.coco_duw || E.img.coco || {})._src || ''; kp.src = (E.img.pieture_blij || E.img.pieture || {})._src || '';
    kc.classList.add('in'); SND.fx('fx_overgang_whoosh', .5);
    bron.style.transition = 'transform 1.3s cubic-bezier(.5,0,.3,1)'; bron.style.transform = 'translateX(-34%) rotate(-2deg)';
    await sleep(900);
    try { await say(...TXT.kaap[0]); kp.classList.add('in'); SND.ting(2093); await say(...TXT.kaap[1]); await say(...TXT.kaap[2]); } catch (e) {}
    bron.style.transform = 'translateX(-115%) rotate(-7deg)'; kc.classList.add('weg'); kp.classList.add('weg');
    try { ytPlayer && ytPlayer.setVolume(0); } catch (e) {} VUUR.fadeOut(800);
    await sleep(1400);
    hide('#yt'); hide('#vuur'); hide('#kaap'); try { ytPlayer && ytPlayer.destroy(); } catch (e) {} ytPlayer = null;
  }
  async function begin() {
    if (begun) return; begun = true; SND.init(); keepAwake();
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
    if (e.shiftKey && e.key === 'N') { if (phase === 'code' && puzzelExtra) puzzelExtra.goed(); else if (phase === 'game' && puzzelExtra) puzzelExtra.skipGame(); else { if (skipLine) skipLine(); skipStep(); } return; }
    if (e.shiftKey && e.key === 'H') { if (puzzelExtra && puzzelExtra.hint) puzzelExtra.hint(); return; }
    if (e.shiftKey && e.key === 'M') { if (puzzelExtra && puzzelExtra.min) puzzelExtra.min(); return; }
    if (e.shiftKey && e.key === 'C') { if (puzzelExtra && puzzelExtra.goed) puzzelExtra.goed(); return; }
    if (e.key === 'm' || e.key === 'M') { SND.toggleMute(); return; }
    if (e.key === 'f' || e.key === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { if (phase === 'vuur') { begin(); return; } if (skipLine) { e.preventDefault(); skipLine(); } }
  });
  $('#dlg').addEventListener('click', () => skipLine && skipLine());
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
