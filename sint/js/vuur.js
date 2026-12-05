/* vuur.js — haardvuur voor de wachtstand (lijkt op zo'n YouTube-haardvuurfilmpje), met geknisper.
   VUUR.start(canvas) / VUUR.stop() */
(function () {
  const V = window.VUUR = {};
  const FW = 200, FH = 110;           // vuurrooster (wordt zacht opgeschaald)
  let run = false, raf = 0, ctx = null, cv = null, buf = null, pix = null, off = null, offx = null, audio = null;
  // palet: zwart → donkerrood → oranje → geel → bijna wit
  const PAL = []; for (let i = 0; i < 64; i++) {
    const t = Math.max(0, (i - 8) / 55);
    const r = Math.min(255, t * 3.2 * 255), g = Math.max(0, Math.min(255, (t - .3) * 2.1 * 255)), b = Math.max(0, Math.min(255, (t - .75) * 3.5 * 255));
    PAL.push([r | 0, g | 0, b | 0]);
  }
  function seedBottom(tm) {
    for (let x = 0; x < FW; x++) {
      // vuur vooral boven de blokken in het midden
      const d = Math.abs(x - FW / 2) / (FW / 2), base = Math.max(0, 1 - d * d * 2.6) * (.7 + .3 * Math.sin(x * .19 + tm * .7));
      const flick = .75 + .25 * Math.sin(tm * 3 + x * .3) * Math.sin(tm * 1.7 + x * .11);
      buf[(FH - 1) * FW + x] = Math.random() < base * flick ? 63 : (Math.random() * 20 * base) | 0;
    }
  }
  function step(tm) {
    seedBottom(tm);
    const wind = Math.sin(tm * .6) * .6;
    for (let y = 1; y < FH; y++) for (let x = 0; x < FW; x++) {
      const src = y * FW + x, v = buf[src];
      const rnd = (Math.random() * 3) | 0, dx = Math.round(rnd - 1 + wind * Math.random());
      const dst = src - FW + dx;
      if (dst < 0 || dst >= FW * FH) continue;
      buf[dst] = Math.max(0, v - (Math.random() < .68 ? 1 : 0) - (Math.random() < .06 ? 1 : 0));
    }
  }
  function render(tm) {
    const d = pix.data;
    for (let i = 0; i < FW * FH; i++) { const c = PAL[buf[i]], j = i * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
    offx.putImageData(pix, 0, 0);
    const W = cv.width, H = cv.height;
    ctx.globalCompositeOperation = 'source-over';
    // haard: donkere stenen rondom
    ctx.fillStyle = '#0b0604'; ctx.fillRect(0, 0, W, H);
    const fx = W * .17, fy = H * .14, fw = W * .66, fh = H * .76;
    ctx.save(); ctx.filter = 'blur(' + (W / 260).toFixed(1) + 'px) saturate(1.15)'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, 0, 0, FW, FH - 2, fx, fy, fw, fh);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45; ctx.filter = 'blur(' + (W / 60).toFixed(1) + 'px)'; ctx.drawImage(off, 0, 0, FW, FH - 2, fx, fy, fw, fh); ctx.globalAlpha = 1; ctx.restore();
    // gloed
    ctx.globalCompositeOperation = 'lighter';
    const flick = .55 + .1 * Math.sin(tm * 9) + .08 * Math.sin(tm * 23);
    const gr = ctx.createRadialGradient(W / 2, H * .85, H * .05, W / 2, H * .75, H * .9);
    gr.addColorStop(0, `rgba(255,140,40,${.35 * flick})`); gr.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // houtblokken
    const logs = [[.3, .86, .42, -.08], [.5, .9, .5, .05], [.68, .86, .38, .1]];
    logs.forEach(([x, y, w, a]) => {
      ctx.save(); ctx.translate(W * x, H * y); ctx.rotate(a);
      const lw = W * w * .5, lh = H * .07;
      const lg = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2); lg.addColorStop(0, '#2a140a'); lg.addColorStop(.5, '#140904'); lg.addColorStop(1, '#070302');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, 0, lw / 2, lh / 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,${90 + 40 * Math.sin(tm * 5 + x * 9) | 0},20,${.35 + .15 * Math.sin(tm * 4 + y * 7)})`;
      ctx.beginPath(); ctx.ellipse(0, -lh * .3, lw * .4, lh * .12, 0, 0, 7); ctx.fill();
      ctx.restore();
    });
    // vonkjes
    ctx.globalCompositeOperation = 'lighter';
    sparks.forEach(s => { s.y -= s.v; s.x += Math.sin(tm * 3 + s.p) * .6; s.l -= .008; if (s.l <= 0) Object.assign(s, newSpark()); ctx.fillStyle = `rgba(255,${180 + 60 * s.l | 0},80,${s.l})`; ctx.fillRect(s.x * W / 1000, s.y * H / 1000, Math.max(1, W / 700), Math.max(1, W / 700)); });
    ctx.globalCompositeOperation = 'source-over';
    // vignet
    const vg = ctx.createRadialGradient(W / 2, H * .6, H * .3, W / 2, H * .6, W * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  const newSpark = () => ({ x: 380 + Math.random() * 240, y: 820 + Math.random() * 60, v: 1.5 + Math.random() * 3, l: .6 + Math.random() * .4, p: Math.random() * 6 });
  const sparks = Array.from({ length: 26 }, newSpark);
  function loop(now) {
    if (!run) return; const tm = now / 1000;
    step(tm); step(tm); render(tm);
    raf = requestAnimationFrame(loop);
  }
  // ---- geknisper (WebAudio)
  function crackle(actx, out) {
    const nodes = [];
    // zacht, vlak geruis van vlammen: 12 s ruis, naadloos rond (begin en eind in elkaar overgevloeid)
    const SR = actx.sampleRate, L = SR * 12, X = SR * 1, n = actx.createBuffer(1, L, SR), d = n.getChannelData(0);
    const raw = new Float32Array(L + X); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0526; raw[i] = (b0 + b1 + b2 + w * .1848) * .12; }
    for (let i = 0; i < L; i++) { const adem = .8;   // vlak: geen aanzwellen (Q hoorde iets als een zucht)
      d[i] = raw[i] * adem; if (i < X) { const k = i / X; d[i] = (raw[i] * k + raw[L + i] * (1 - k)) * adem; } }
    const src = actx.createBufferSource(); src.buffer = n; src.loop = true;
    const hp0 = actx.createBiquadFilter(); hp0.type = 'highpass'; hp0.frequency.value = 120;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; const gn = actx.createGain(); gn.gain.value = .3;
    src.connect(hp0); hp0.connect(lp); lp.connect(gn); gn.connect(out); src.start(); nodes.push(src);
    // knappen
    let alive = true;
    (function pop() {
      if (!alive) return;
      const t = actx.currentTime, b = actx.createBuffer(1, actx.sampleRate * .02, actx.sampleRate), bd = b.getChannelData(0);
      for (let i = 0; i < bd.length; i++) bd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bd.length * (.03 + Math.random() * .1)));
      const s = actx.createBufferSource(); s.buffer = b; const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 3500;
      const g = actx.createGain(); g.gain.value = .06 + Math.random() * Math.random() * .4; s.connect(hp); hp.connect(g); g.connect(out); s.start(t);
      setTimeout(pop, Math.random() < .2 ? 30 + Math.random() * 60 : 120 + Math.random() * 700);
    })();
    return { stop() { alive = false; nodes.forEach(x => { try { x.stop(); } catch (e) {} }); } };
  }
  V.start = function (canvas, actx) {
    cv = canvas; ctx = cv.getContext('2d');
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    buf = new Uint8Array(FW * FH); off = document.createElement('canvas'); off.width = FW; off.height = FH; offx = off.getContext('2d'); pix = offx.createImageData(FW, FH);
    run = true; raf = requestAnimationFrame(loop);
    if (false && actx && !audio) { V.gain = actx.createGain(); V.gain.gain.value = .6; V.gain.connect(actx.destination); audio = crackle(actx, V.gain); }
  };
  V.fadeOut = function (ms = 2500) {
    if (V.gain) { const t = V.gain.context.currentTime; V.gain.gain.setValueAtTime(V.gain.gain.value, t); V.gain.gain.linearRampToValueAtTime(0, t + ms / 1000); }
    setTimeout(() => V.stop(), ms + 100);
  };
  V.stop = function () { run = false; cancelAnimationFrame(raf); if (audio) { audio.stop(); audio = null; } };
})();
