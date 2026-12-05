/* engine.js — kleine HD-2D-filmmotor voor de Sint-show.
   Wereld = 480x270 "pixels" (per scène mag de wereld breder zijn). Camera {x,y,z}: midden + zoom.
   Lagen hebben parallax (p): 0 = staat stil (lucht), 1 = beweegt mee met de wereld (figuren), >1 = voorgrond.
   Scherptediepte: lagen/figuren ver van het focusvlak (cam.focus) worden wazig. */
(function () {
  const W = 480, H = 270;
  const E = window.E = {
    W, H, t: 0, scene: null, cam: { x: 240, y: 135, z: 1, focus: 1, shakeT: 0 }, img: {}, ready: Promise.resolve(),
    tweens: [], actors: [], fade: 0, flash: 0, letterbox: 0
  };
  const cv = document.getElementById('cv'), g = cv.getContext('2d');
  const gl = document.getElementById('glowcv'), gg = gl.getContext('2d');
  function resize() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = gl.width = Math.round(r.width * d); cv.height = gl.height = Math.round(r.height * d);
  }
  window.addEventListener('resize', resize); setTimeout(resize, 0);

  // ---------- assets ----------
  // Elke naam probeert eerst art/film/<naam>.png (van de art-thread), dan de fallback.
  const C = n => 'art/cast/' + n + '.png', F = n => 'art/film/' + n + '.png', OUD = 'art/film/oud/';
  const ASSETS = {
    coco: [F('coco'), C('coco_staand'), C('coco_praat'), C('coco_voor'), 'art/sint_staand.png'],
    coco_anim: [C('coco_praat_anim')], coco_zwaai_anim: [C('coco_zwaai_anim')], pieture_anim: [C('pieture_praat_anim')],
    coco_drama: [C('coco_idle')], pieture_idle: [C('pieture_idle')], coco_tik: [C('coco_tik')], pieture_tik: [C('pieture_tik')], coco_lopen: [C('coco_lopen')], pieture_lopen: [C('pieture_lopen')],
    pieture_blij_idle: [C('pieture_juich_anim')], pieture_blij_anim: [C('pieture_juich_anim')],
    coco_zwaai: [F('coco_zwaai'), C('coco_zwaai'), F('coco'), C('coco_voor'), 'art/sint_staand.png'],
    coco_boek: [F('coco_boek'), C('coco_voor'), 'art/sint_staand.png'],
    coco_joop: [F('coco_joop'), C('coco_joop_voor'), C('coco_voor'), 'art/sint_staand.png'],
    coco_duw: [C('coco_duw')],
    // gag-strips voor de puzzel (optioneel, van de art-thread)
    pieture_meet: [C('pieture_meet')], coco_spiegel: [C('coco_spiegel')], pieture_selfie: [C('pieture_selfie')], coco_pose: [C('coco_pose')],
    coco_lach: [C('coco_lach')], coco_oogrol: [C('coco_oogrol')], coco_schrik: [C('coco_schrik')],
    pieture_appen: [C('pieture_appen')], pieture_klap: [C('pieture_klap')], pieture_oogrol: [C('pieture_oogrol')], pieture_vogue: [C('pieture_vogue')], pieture_zij: [C('pieture_zij')],
    pieture: [F('pieture'), C('pieture_voor'), C('pieture'), 'art/piet_staand.png'],
    pieture_blij: [F('pieture_blij'), C('pieture_juich'), C('pieture_voor'), 'art/piet_staand.png'],
    jopie: [F('jopie'), C('jopie_voor'), 'art/jopie.png'], jopie_naai: [F('jopie_naai'), C('jopie_naai'), C('jopie_voor'), 'art/jopie.png'],
    jopie_idle: [C('jopie_idle')], jopie_naai_idle: [C('jopie_naai_idle'), C('jopie_idle')],
    mark: [F('mark'), C('mark_voor'), 'art/mark.png'], storm: [F('storm'), C('storm_voor'), 'art/storm.png'],
    bobby: [F('bobby'), C('bobby_voor'), 'art/bobby.png'], zak_jute: [C('zak_jute')], vera: [C('vera_rustig'), F('vera'), C('vera_voor'), 'art/vera.png'], // rustig, armen over elkaar, klein lachje (geen vingertje)
    mark_idle: [C('mark_idle')], storm_idle: [C('storm_idle')], bobby_idle: [C('bobby_idle')], vera_idle: [C('vera_knipper')], macho_idle: [C('macho_idle')],
    vera_boos: [F('vera_boos'), C('vera_boos'), C('vera_voor'), 'art/vera.png'], vera_plaag: [F('vera_boos'), C('vera_boos')],
    macho: [F('macho'), C('macho_voor'), 'art/macho.png'], macho_ren: [F('macho_ren'), C('macho_ren')], macho_blaf: [C('macho_blaf')], macho_achter: [C('macho_achter')],
    // Ozosnel: liefst met ruiters erop (ozosnel_rijden), anders het paard los (uit de oude slee geknipt)
    rijden: [F('ozosnel_rijden')], rijden_stap: [F('ozosnel_rijden_stap')], rijden_stil: [F('ozosnel_rijden_stil'), F('ozosnel_rijden')],
    paard: [F('ozosnel_galop'), F('ozosnel'), OUD + 'slee_ozosnel_galop.png'],
    paard_staand: [F('ozosnel_staand'), OUD + 'slee_ozosnel.png'], paard_staand_idle: [F('ozosnel_staand_idle')], paard_stap: [F('ozosnel_stap')],
    bg_lucht: [F('foto_watertoren'), F('lucht_watertoren')], bg_studios: [F('foto_studios'), F('studios')], bg_dorp: [F('foto_kerk'), F('dorp_daken')],
    bg_huis: [F('huis42'), 'huisvoorstellen/huis42_1_frontaal.png'], bg_zolder: [F('zolder_binnen'), F('zolder')], bg_bakboord: [F('bakboord_voorraadkast'), F('bakboord')], bg_bb10: [F('foto_bakboord10')]
  };
  // Info over strips: frames/fps/kijkrichting. Strips in art/cast met breedte = n x hoogte worden vanzelf herkend.
  const INFO = { macho_ren: { frames: 8, fps: 12 }, coco_anim: { fps: 8, eenmalig: true }, coco_zwaai_anim: { fps: 7, eenmalig: true }, pieture_anim: { fps: 6, eenmalig: true }, paard_staand_idle: { fps: 4, loop: true },
    pieture_idle: { fps: 4 }, coco_lopen: { fps: 9 }, pieture_lopen: { fps: 10 }, pieture_blij_idle: { fps: 8 }, pieture_blij_anim: { fps: 9 },
    vera_idle: { fps: 9 }, bobby_idle: { fps: 3 }, mark_idle: { fps: 3 }, storm_idle: { fps: 3 }, macho_idle: { fps: 4 }, jopie_idle: { fps: 3 }, jopie_naai_idle: { fps: 4 }, vera_plaag: { fps: 5 },
    rijden: { fps: 10 }, paard: { fps: 10 } };
  const BUILD = window.BUILD || '';
  function loadOne(src) { return new Promise(res => { const i = new Image(); i.onload = () => { i._src = src; res(i); }; i.onerror = () => res(null); i.src = src + (BUILD ? '?v=' + BUILD : ''); }); }
  E.load = async function () {
    const extra = window.FILM_ART || {};
    for (const k in extra) { const v = extra[k]; if (!v) continue;
      if (v.file) { ASSETS[k] = ['art/film/' + v.file, ...(ASSETS[k] || [])]; INFO[k] = Object.assign({}, INFO[k], v); continue; }
      // sleutels als "film/ozosnel_rijden.png": frames/fps overnemen voor het asset dat dat bestand gebruikt
      for (const n in ASSETS) if (ASSETS[n].includes('art/' + k) && (v.frames || v.fps)) INFO[n] = Object.assign({}, INFO[n], v.frames ? { frames: v.frames } : {}, v.fps ? { fps: v.fps } : {}, v.zitplaatsen ? { zitplaatsen: v.zitplaatsen } : {}, v.eenmalig ? { eenmalig: true } : {});
    }
    await Promise.all(Object.keys(ASSETS).map(async k => {
      for (const src of ASSETS[k]) { const im = await loadOne(src); if (im) { E.img[k] = im; break; } }
      const im = E.img[k]; if (!im) return;
      const inf = INFO[k] = Object.assign({}, INFO[k]);
      if (im._src.startsWith(OUD + 'slee_ozosnel_galop')) Object.assign(inf, { frames: 5, cropF: [150, 16, 106, 102] });
      else if (im._src.startsWith(OUD + 'slee_ozosnel.png')) Object.assign(inf, { frames: 1, cropF: [150, 16, 104, 98] });
      if (!inf.frames) { const fr = Math.round(im.width / im.height); inf.frames = (!k.startsWith('bg_') && fr >= 2 && im.width % fr === 0) ? fr : 1; }
      if (!k.startsWith('bg_') && !inf.cropF) im._crop = trim(im, inf.frames);
    }));
  };
  E.info = k => INFO[k] || { frames: 1 };
  // lege randen om een figuur wegsnijden (voeten = onderkant), voor strips over alle frames samen.
  // Werkt via http(s); op file:// uit js/crops.js.
  function trim(im, n = 1) {
    const key = im._src, C0 = window.CROPS && window.CROPS[key]; if (C0 && (n === 1 || C0[4] === n)) return C0.slice(0, 4);
    if (!key.includes('art/cast/') && !key.includes('art/film/')) return null;
    try {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data, fw = Math.floor(im.width / n); let x0 = fw, y0 = im.height, x1 = -1, y1 = -1;
      for (let y = 0; y < im.height; y++) for (let xx = 0; xx < fw * n; xx++) if (d[(y * im.width + xx) * 4 + 3] > 20) { const lx = xx % fw; if (lx < x0) x0 = lx; if (lx > x1) x1 = lx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
    } catch (e) { return null; }
  }

  // ---------- tweens ----------
  const ease = { lin: t => t, io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t,
    back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
  E.tween = function (obj, to, ms, e = 'io') {
    return new Promise(res => {
      const from = {}; for (const k in to) from[k] = obj[k];
      E.tweens = E.tweens.filter(tw => !(tw.obj === obj && Object.keys(to).some(k => k in tw.to)));
      E.tweens.push({ obj, from, to, ms: Math.max(1, ms), t0: performance.now(), e: ease[e] || ease.io, res });
    });
  };
  function stepTweens(now) {
    E.tweens = E.tweens.filter(tw => {
      const k = Math.min(1, (now - tw.t0) / tw.ms), v = tw.e(k);
      for (const p in tw.to) tw.obj[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * v;
      if (k >= 1) { tw.res(); return false; } return true;
    });
  }
  E.camTo = (c, ms = 2000, e = 'io') => E.tween(E.cam, c, ms, e);
  E.camSet = c => Object.assign(E.cam, c);
  E.shake = (ms = 400) => { E.cam.shakeT = performance.now() + ms; };

  // ---------- actoren ----------
  // {img, x, y (voeten), h (hoogte in wereldpixels), p (diepte), flip, bob, alpha, clip:[x,y,w,h], tint}
  E.actor = function (name, o) { const a = Object.assign({ name, img: name, x: 240, y: 230, h: 60, p: 1, flip: false, bob: 0, alpha: 1, rot: 0, z: 0, talk: 0 }, o); E.actors.push(a); return a; };
  E.clear = () => { E.actors = []; E.tweens = E.tweens.filter(t => t.obj === E.cam); };
  E.get = n => E.actors.find(a => a.name === n);
  E.remove = n => { E.actors = E.actors.filter(a => a.name !== n); };

  // ---------- deeltjes ----------
  const R = (a, b) => a + Math.random() * (b - a);
  const snow = [];
  for (let i = 0; i < 220; i++) snow.push({ x: R(0, 1), y: R(0, 1), d: R(.2, .5), s: R(.3, .7), ph: R(0, 6), laag: -1 }); // ver weg: fijn en traag
  for (let i = 0; i < 170; i++) snow.push({ x: R(0, 1), y: R(0, 1), d: R(.6, 1.3), s: R(.5, 1), ph: R(0, 6), laag: 0 });   // midden
  for (let i = 0; i < 46; i++) snow.push({ x: R(0, 1), y: R(0, 1), d: R(1.6, 3.6), s: R(.4, .9), ph: R(0, 6), laag: 1 });   // vlak voor de lens: groot en wazig
  // zachte vlok (voor de voorste laag), één keer voorgetekend
  const vlok = document.createElement('canvas'); vlok.width = vlok.height = 32;
  { const vx = vlok.getContext('2d'), gr = vx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(240,245,255,.6)'); gr.addColorStop(1, 'rgba(230,240,255,0)'); vx.fillStyle = gr; vx.fillRect(0, 0, 32, 32); }
  // nabewerking: bloom (lichte plekken gloeien) en tilt-shift (boven- en onderrand wazig), goedkoop via een kleine kopie
  const pp = document.createElement('canvas'), pg = pp.getContext('2d'), tc = document.createElement('canvas'), tg = tc.getContext('2d');
  E.bloom = 1; E.tilt = 1;
  function post(Wc, Hc) {
    if (E.bloom <= 0 && E.tilt <= 0) return;
    const w = Math.max(60, Wc >> 2), h = Math.max(34, Hc >> 2);
    if (pp.width !== w || pp.height !== h) { pp.width = tc.width = w; pp.height = tc.height = h; }
    pg.globalCompositeOperation = 'copy'; pg.imageSmoothingEnabled = true; pg.drawImage(cv, 0, 0, w, h);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    if (E.tilt > 0) {
      tg.globalCompositeOperation = 'copy'; tg.filter = 'blur(1.6px)'; tg.drawImage(pp, 0, 0); tg.filter = 'none';
      tg.globalCompositeOperation = 'destination-in';
      const gr = tg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.2, 'rgba(0,0,0,0)'); gr.addColorStop(.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      tg.fillStyle = gr; tg.fillRect(0, 0, w, h); tg.globalCompositeOperation = 'source-over';
      g.globalAlpha = .85 * E.tilt; g.drawImage(tc, 0, 0, Wc, Hc);
    }
    if (E.bloom > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3 * E.bloom; g.filter = 'brightness(.72) contrast(2.8) saturate(1.4) blur(2px)'; g.drawImage(pp, 0, 0, Wc, Hc); g.filter = 'none'; }
    g.restore();
  }
  const bokeh = []; for (let i = 0; i < 18; i++) bokeh.push({ x: R(0, 1), y: R(0, 1), r: R(6, 22), d: R(1.4, 2.4), c: ['255,190,110', '255,220,150', '255,160,90', '200,210,255'][i % 4], ph: R(0, 6) });
  E.snowAmt = 1; E.bokehAmt = 1; E.wind = .3;

  // ---------- tekenen ----------
  function blurFor(p) { const d = Math.abs(p - E.cam.focus); return d < .12 ? 0 : Math.min(6, d * 3.2); }
  function draw(now) {
    const s = E.scene; const Wc = cv.width, Hc = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070f'; g.fillRect(0, 0, Wc, Hc);
    gg.setTransform(1, 0, 0, 1, 0, 0); gg.clearRect(0, 0, Wc, Hc);
    if (!s) return;
    const c = E.cam; let sx = 0, sy = 0;
    if (now < c.shakeT) { sx = R(-1.5, 1.5); sy = R(-1.5, 1.5); }
    const k = (Wc / W) * c.z; // schermpixels per wereldpixel
    const view = (p, ctx) => { // transform voor een laag met parallax p
      const cx = 240 + (c.x - 240) * p, cy = 135 + (c.y - 135) * p;
      ctx.setTransform(k, 0, 0, k, Wc / 2 - (cx + sx) * k, Hc / 2 - (cy + sy) * k);
    };
    g.imageSmoothingEnabled = false;
    const items = [];
    (s.layers || []).forEach(L => items.push({ p: L.p, kind: 'L', L }));
    E.actors.forEach(a => items.push({ p: a.p + a.z * .001, kind: 'A', a }));
    items.sort((A, B) => A.p - B.p);
    let snowDrawn = 0, verDrawn = 0;
    for (const it of items) {
      if (!verDrawn && it.p >= .5) { drawSnow(-1, view, k); verDrawn = 1; }
      if (snowDrawn === 0 && it.p >= 1) { drawSnow(0, view, k); snowDrawn = 1; }
      const b = it.kind === 'L' && it.L.blur !== undefined ? it.L.blur : blurFor(it.p);
      g.filter = b > .2 ? `blur(${(b * k / 4).toFixed(1)}px)` : 'none';
      view(it.p, g);
      if (it.kind === 'L' && it.L.scr) { // schermruimte-laag (voorgrond): alleen horizontale parallax, geen zoom
        const k0 = Wc / W, cx = 240 + (c.x - 240) * it.p; g.setTransform(k0, 0, 0, k0, Wc / 2 - (cx + sx) * k0, sy * k0);
      }
      if (it.kind === 'L') drawLayer(it.L, now);
      else drawActor(it.a, now);
      g.filter = 'none';
    }
    if (!verDrawn) drawSnow(-1, view, k);
    if (!snowDrawn) drawSnow(0, view, k);
    drawSnow(1, view, k);
    post(Wc, Hc);
    if (s.glow) { view(1, gg); s.glow(gg, now / 1000, p => view(p, gg)); }
    if (s.over) { view(1, g); s.over(g, now / 1000, p => view(p, g)); }
    // bokeh vooraan
    if (E.bokehAmt > 0) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
      bokeh.forEach(b => {
        const x = ((b.x * Wc - (c.x - 240) * b.d * k * .6) % Wc + Wc) % Wc, y = b.y * Hc;
        const r = b.r * k * .5, a = (.05 + .04 * Math.sin(now / 900 + b.ph)) * E.bokehAmt;
        const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${b.c},${a})`); gr.addColorStop(.7, `rgba(${b.c},${a * .7})`); gr.addColorStop(1, `rgba(${b.c},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    }
    // kleurfilter + vignet
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vg = g.createRadialGradient(Wc / 2, Hc * .55, Hc * .35, Wc / 2, Hc * .55, Wc * .7);
    vg.addColorStop(0, 'rgba(0,0,20,0)'); vg.addColorStop(1, 'rgba(0,0,25,.6)'); g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
    if (E.letterbox > 0) { g.fillStyle = '#000'; const lb = Hc * .11 * E.letterbox; g.fillRect(0, 0, Wc, lb); g.fillRect(0, Hc - lb, Wc, lb); gg.setTransform(1, 0, 0, 1, 0, 0); gg.clearRect(0, 0, Wc, lb); gg.clearRect(0, Hc - lb, Wc, lb); }
    if (E.fade > 0) { gg.setTransform(1, 0, 0, 1, 0, 0); gg.globalAlpha = 1; gg.fillStyle = `rgba(0,0,0,${E.fade})`; gg.globalCompositeOperation = 'destination-out'; gg.fillRect(0, 0, Wc, Hc); gg.globalCompositeOperation = 'source-over'; }
    if (E.flash > 0) { g.fillStyle = `rgba(255,250,235,${E.flash})`; g.fillRect(0, 0, Wc, Hc); }
    if (E.fade > 0) { g.fillStyle = `rgba(0,0,0,${E.fade})`; g.fillRect(0, 0, Wc, Hc); }
  }
  function drawLayer(L, now) {
    if (L.paint) { L.paint(g, now / 1000); return; }
    const im = E.img[L.img] || L.canvas; if (!im) return;
    const w = L.w || im.width * (L.h ? L.h / im.height : 1), h = L.h || im.height * (L.w ? L.w / im.width : 1);
    g.globalAlpha = L.alpha ?? 1; g.drawImage(im, L.x || 0, L.y || 0, w, h); g.globalAlpha = 1;
  }
  // kies welk plaatje een figuur nu laat zien: lopen > praten > eigen strip > idle-strip > stilstaand
  // kies welk plaatje een figuur nu laat zien: lopen > praten > eigen strip > af en toe een idle-gebaar > stilstaand.
  // Idle-strips spelen NIET continu (dat werd druk), maar één keer, om de 6-14 s, tenzij info.loop.
  function pick(a, now) {
    const has = n => !!E.img[n];
    if (a.walking && has(a.img + '_lopen')) return a.img + '_lopen';
    if (a.walking && a.img.startsWith('coco') && has('coco_lopen')) return 'coco_lopen';
    if (a.walking && a.img.startsWith('pieture') && has('pieture_lopen')) return 'pieture_lopen';
    if (a.talk > 0 && has(a.img + '_anim')) return a.img + '_anim';
    if (E.info(a.img).frames > 1) return a.img;
    const ik = a.img + '_idle';
    if (a.idle !== false && has(ik)) {
      const inf = E.info(ik); if (inf.loop || a.idleLoop) return ik;
      const dur = (inf.frames || 1) / (inf.fps || 4) * 1000;
      if (a._nextIdle === undefined) a._nextIdle = now + 2500 + Math.random() * 7000;
      if (now >= a._nextIdle) { a._idleStart = now; a._nextIdle = now + dur + 12000 + Math.random() * 12000; }
      if (a._idleStart !== undefined && now - a._idleStart < dur) return ik;
    }
    return a.img;
  }
  function drawActor(a, now) {
    if (a.alpha <= 0) return;
    const key = pick(a, now), src = E.img[key], inf = E.info(key), sfr = inf.frames || 1;
    const cr = inf.cropF || (src && src._crop);
    const frameW = src ? src.width / sfr : 32;
    const fw = cr ? cr[2] : frameW, fh = cr ? cr[3] : src ? src.height : 48;
    const h = a.h, w = h * fw / fh;
    let bob = a.bob ? Math.sin(now / 1000 * (a.bobSpeed || 2.2) + (a.ph || 0)) * a.bob : 0;
    const animated = sfr > 1;
    if (a.talk > 0 && key === a.img) bob += Math.abs(Math.sin(now / 95)) * -1.2 * a.talk;
    // ademen als er geen animatie is
    const breathe = !animated && a.breathe !== false && !a.clip ? Math.sin(now / 1000 * 2.1 + (a.ph || 0)) * .012 : 0;
    const flip = a.flip !== !!(inf.faceLeft && a.walking);
    g.save(); g.globalAlpha = a.alpha;
    if (a.clip) { g.beginPath(); g.rect(...a.clip); g.clip(); }
    g.translate(a.x, a.y + bob); if (a.rot) g.rotate(a.rot); if (flip) g.scale(-1, 1);
    if (a.sq || breathe) g.scale(1 + (a.sq || 0) - breathe * .5, 1 - (a.sq || 0) + breathe);
    if (a.shadow !== false && !a.clip) { g.fillStyle = 'rgba(0,0,20,.35)'; g.beginPath(); g.ellipse(0, -bob + 1, w * .32, Math.max(2.2, h * .03), 0, 0, 7); g.fill(); }
    if (src) {
      const fps = a.fps || inf.fps || 7;
      if (a._key !== key) { a._key = key; a._t0 = now; }
      const f = !animated ? 0 : a.frame !== undefined ? (a.frame | 0) % sfr : (inf.eenmalig || (key.endsWith('_idle') && !inf.loop && !a.idleLoop)) ? Math.min(sfr - 1, Math.floor((now - a._t0) / 1000 * fps)) : Math.floor(now / 1000 * fps + (a.ph || 0) * 3) % sfr;
      if (cr) g.drawImage(src, f * frameW + cr[0], cr[1], cr[2], cr[3], -w / 2, -h, w, h);
      else g.drawImage(src, f * frameW, 0, fw, fh, -w / 2, -h, w, h);
    } else if (a.placeholder) a.placeholder(g, w, h, now / 1000);
    else if (!a.hideMissing) { g.fillStyle = a.color || '#c33'; g.fillRect(-w / 2, -h, w, h); }
    if (a.tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = a.tint; g.fillRect(-w / 2, -h, w, h); }
    g.restore();
  }
  E.has = n => !!E.img[n];
  function drawSnow(front, view, k) {
    if (E.snowAmt <= 0) return; const Wc = cv.width, Hc = cv.height, c = E.cam, t = E.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff';
    snow.forEach(f => {
      if (f.laag !== front) return;
      const y = ((f.y * (Hc + 60) + t * 28 * f.d * k * .25) % (Hc + 60)) - 30;
      const x = (((f.x * Wc + Math.sin(t * .8 + f.ph) * 6 * k * f.d + t * E.wind * 20 * f.d * k - (c.x - 240) * f.d * k * .5) % Wc) + Wc) % Wc;
      if (front === 1) { const r = f.d * k * 1.6; g.globalAlpha = .38 * f.s * E.snowAmt; g.drawImage(vlok, x - r, y - r, r * 2, r * 2); return; }
      g.globalAlpha = (front < 0 ? .5 : .8) * f.s * E.snowAmt;
      const r = Math.max(1, f.d * k * .42);
      g.fillRect(x, y, r, r);
    });
    g.globalAlpha = 1;
  }
  function loop(now) {
    E.t = now / 1000; stepTweens(now);
    if (E.scene && E.scene.tick) E.scene.tick(now / 1000);
    try { draw(now); } catch (e) { console.error(e); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  E.setScene = s => { E.scene = s; };
  E.R = R;
})();
