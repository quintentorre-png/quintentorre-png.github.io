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
  const C = n => 'art/cast/' + n + '.png', F = n => 'art/film/' + n + '.png';
  const ASSETS = {
    coco: [F('coco'), C('coco_praat'), C('coco_voor'), 'art/sint_staand.png'],
    coco_anim: [C('coco_praat_anim')], coco_zwaai_anim: [C('coco_zwaai_anim')], pieture_anim: [C('pieture_praat_anim')],
    coco_zwaai: [F('coco_zwaai'), C('coco_zwaai'), C('coco_zwaaien'), F('coco'), C('coco_voor'), 'art/sint_staand.png'],
    coco_boek: [F('coco_boek'), C('coco_boek'), C('coco_voor'), 'art/sint_staand.png'],
    coco_joop: [F('coco_joop'), C('coco_joop_voor'), C('coco_voor'), 'art/sint_staand.png'],
    coco_duw: [C('coco_duw')],
    pieture: [F('pieture'), C('pieture_voor'), C('pieture'), 'art/piet_staand.png'],
    pieture_blij: [F('pieture_blij'), C('pieture_juich'), C('pieture_blij'), F('pieture'), C('pieture_voor'), C('pieture'), 'art/piet_staand.png'],
    jopie: [F('jopie'), C('jopie_voor'), 'art/jopie.png'], jopie_naai: [F('jopie_naai'), C('jopie_naai'), C('jopie_voor'), 'art/jopie.png'],
    mark: [F('mark'), C('mark_voor'), 'art/mark.png'], storm: [F('storm'), C('storm_voor'), 'art/storm.png'],
    bobby: [F('bobby'), C('bobby_voor'), 'art/bobby.png'], vera: [F('vera'), C('vera_voor'), 'art/vera.png'],
    vera_boos: [F('vera_boos'), C('vera_boos'), C('vera_armen'), C('vera_voor'), 'art/vera.png'],
    macho: [F('macho'), C('macho_voor'), 'art/macho.png'], macho_ren: [F('macho_ren'), C('macho_ren'), 'art/macho_ren.png'],
    slee: [F('slee_ozosnel_galop'), F('slee_ozosnel'), F('slee')],
    bg_lucht: [F('lucht_watertoren')], bg_studios: [F('studios')], bg_dorp: [F('dorp_daken')],
    bg_huis: [F('huis42'), 'huisvoorstellen/huis42_1_frontaal.png'], bg_zolder: [F('zolder_binnen'), F('zolder')], bg_bakboord: [F('bakboord_voorraadkast'), F('bakboord')]
  };
  // Info over strips: frames/fps. Komt uit art/film/film.js (window.FILM_ART) als die er is.
  const INFO = { macho_ren: { frames: 8, fps: 12 }, coco_anim: { frames: 5, fps: 7 }, coco_zwaai_anim: { frames: 5, fps: 7 }, pieture_anim: { frames: 5, fps: 8 }, slee: { frames: 5, fps: 9, cropF: [0, 14, 250, 104], zitplaatsen: [[-.56, -.36], [-.27, -.33]], coco: .78, pieture: .6 } };
  function loadOne(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
  E.load = async function () {
    const extra = window.FILM_ART || {};
    for (const k in extra) { const v = extra[k]; if (!v || !v.file) continue; ASSETS[k] = ['art/film/' + v.file, ...(ASSETS[k] || [])]; INFO[k] = Object.assign({}, INFO[k], v); }
    await Promise.all(Object.keys(ASSETS).map(async k => {
      for (const src of ASSETS[k]) { const im = await loadOne(src); if (im) { E.img[k] = im; im._src = src; break; } }
      // oude placeholder-strips: alleen eerste frame
      const im = E.img[k]; if (!im) return;
      if (!k.startsWith('bg_')) im._crop = trim(im);
      if (k === 'slee' && !im._src.includes('galop')) INFO.slee.frames = 1;
      if (!INFO[k] || !INFO[k].frames) { const fr = Math.round(im.width / im.height); INFO[k] = Object.assign({}, INFO[k], { frames: im._src.includes('art/film/') ? (INFO[k]?.frames || 1) : (fr >= 2 && k !== 'bg_huis' ? fr : 1) }); }
    }));
  };
  E.info = k => INFO[k] || { frames: 1 };
  // lege randen om een figuur wegsnijden (voeten = onderkant). Werkt via http(s); op file:// uit js/crops.js.
  function trim(im) {
    const key = im._src; if (window.CROPS && window.CROPS[key]) return window.CROPS[key];
    if (!key.includes('art/cast/') && !key.includes('art/film/')) return null;
    try {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data; let x0 = im.width, y0 = im.height, x1 = -1, y1 = -1;
      for (let y = 0; y < im.height; y++) for (let xx = 0; xx < im.width; xx++) if (d[(y * im.width + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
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
  const snow = []; for (let i = 0; i < 260; i++) snow.push({ x: R(0, 1), y: R(0, 1), d: R(.3, 2.2), s: R(.4, 1), ph: R(0, 6) });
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
    let snowDrawn = 0;
    for (const it of items) {
      if (snowDrawn === 0 && it.p >= 1) { drawSnow(0, view, k); snowDrawn = 1; }
      const b = it.kind === 'L' && it.L.blur !== undefined ? it.L.blur : blurFor(it.p);
      g.filter = b > .2 ? `blur(${(b * k / 4).toFixed(1)}px)` : 'none';
      view(it.p, g);
      if (it.kind === 'L') drawLayer(it.L, now);
      else drawActor(it.a, now);
      g.filter = 'none';
    }
    if (!snowDrawn) drawSnow(0, view, k);
    drawSnow(1, view, k);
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
  function drawActor(a, now) {
    const im = E.img[a.img]; if (a.alpha <= 0) return;
    const inf = E.info(a.img); const fr = inf.frames || 1;
    let src = im, sfr = fr, cr = null;
    if (a.talk > 0 && E.img[a.img + '_anim']) { src = E.img[a.img + '_anim']; sfr = E.info(a.img + '_anim').frames || 5; cr = im && im._crop; }
    else cr = inf.cropF || (fr === 1 && im && im._crop);
    const frameW = src ? src.width / sfr : 32;
    const fw = cr ? cr[2] : frameW, fh = cr ? cr[3] : src ? src.height : 48;
    const h = a.h, w = h * fw / fh;
    let bob = a.bob ? Math.sin(now / 1000 * (a.bobSpeed || 2.2) + (a.ph || 0)) * a.bob : 0;
    if (a.talk > 0 && !E.img[a.img + '_anim']) bob += Math.abs(Math.sin(now / 95)) * -1.2 * a.talk;
    g.save(); g.globalAlpha = a.alpha;
    if (a.clip) { g.beginPath(); g.rect(...a.clip); g.clip(); }
    g.translate(a.x, a.y + bob); if (a.rot) g.rotate(a.rot); if (a.flip) g.scale(-1, 1);
    if (a.sq) g.scale(1 + a.sq, 1 - a.sq);
    if (a.shadow !== false && !a.clip) { g.fillStyle = 'rgba(0,0,20,.35)'; g.beginPath(); g.ellipse(0, -bob + 1, w * .32, 2.2, 0, 0, 7); g.fill(); }
    if (src) {
      const f = sfr > 1 ? Math.floor(now / 1000 * (a.fps || (src === im ? inf.fps : 7) || 8) + (a.ph || 0)) % sfr : 0;
      if (cr) g.drawImage(src, f * frameW + cr[0], cr[1], cr[2], cr[3], -w / 2, -h, w, h);
      else g.drawImage(src, f * frameW, 0, fw, fh, -w / 2, -h, w, h);
    } else if (a.placeholder) a.placeholder(g, w, h, now / 1000);
    else { g.fillStyle = a.color || '#c33'; g.fillRect(-w / 2, -h, w, h); }
    if (a.tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = a.tint; g.fillRect(-w / 2, -h, w, h); }
    g.restore();
  }
  function drawSnow(front, view, k) {
    if (E.snowAmt <= 0) return; const Wc = cv.width, Hc = cv.height, c = E.cam, t = E.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff';
    snow.forEach(f => {
      if ((f.d > 1.3) !== !!front) return;
      const y = ((f.y * Hc + t * 28 * f.d * k * .25) % (Hc + 20)) - 10;
      const x = (((f.x * Wc + Math.sin(t * .8 + f.ph) * 6 * k + t * E.wind * 20 * f.d * k - (c.x - 240) * f.d * k * .5) % Wc) + Wc) % Wc;
      g.globalAlpha = (front ? .55 : .75) * f.s * E.snowAmt;
      const r = Math.max(1, f.d * k * .45);
      if (front) { g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill(); } else g.fillRect(x, y, r, r);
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
