/* geluid.js — muziek (mp3-loops), effecten en tekstgeluid (blips, live gesynthetiseerd). */
(function () {
  const S = window.SND = { muted: false, musicVol: .55 };
  let ctx = null, master = null;
  S.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination); } catch (e) { ctx = null; }
  };
  S.ctx = () => ctx;
  // ---- muziek met crossfade
  let cur = null;
  S.music = function (name, vol = S.musicVol, fade = 1500) {
    const old = cur;
    if (old && old._name === name) return;
    if (old) { const o = old; fadeTo(o, 0, fade).then(() => { o.pause(); }); }
    if (!name) { cur = null; return; }
    const a = new Audio('geluid/' + name + '.mp3'); a.loop = true; a.volume = 0; a._name = name; a._vol = vol;
    a.play().catch(() => {}); cur = a; fadeTo(a, S.muted ? 0 : vol, fade);
  };
  S.musicVolume = function (v, ms = 800) { if (cur) { cur._vol = v; fadeTo(cur, S.muted ? 0 : v, ms); } };
  function fadeTo(a, v, ms) {
    return new Promise(res => {
      const from = a.volume, t0 = performance.now();
      clearInterval(a._fi);
      a._fi = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (v - from) * k)); if (k >= 1) { clearInterval(a._fi); res(); } }, 30);
    });
  }
  S.toggleMute = function () { S.muted = !S.muted; if (cur) cur.volume = S.muted ? 0 : cur._vol; if (master) master.gain.value = S.muted ? 0 : .5; return S.muted; };
  // ---- effecten
  S.fx = function (name, vol = .8) { if (S.muted) return null; const a = new Audio('geluid/' + name + '.mp3'); a.volume = vol; a.play().catch(() => {}); return a; };
  // ---- tekstgeluid: per letter een klein 'brabbeltje', laag voor Coco, hoog voor Pieture
  const VOICES = { coco: { f: 150, d: .055, type: 'square', vol: .1 }, pieture: { f: 540, d: .035, type: 'square', vol: .07 }, verteller: { f: 1900, d: .012, type: 'sine', vol: .05 } };
  S.blip = function (who, ch) {
    if (!ctx || S.muted) return; const v = VOICES[who] || VOICES.verteller;
    const vowel = /[aeiouyáéíóú]/i.test(ch);
    const f = v.f * (vowel ? 1.25 : 1) * (0.94 + Math.random() * .14);
    const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), gn = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = v.type; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = who === 'coco' ? 900 : 3000;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v.vol, t + .004); gn.gain.exponentialRampToValueAtTime(.0005, t + v.d);
    o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(master); o.start(t); o2.start(t); o.stop(t + v.d + .02); o2.stop(t + v.d + .02);
  };
  // tv-ruis (voor de 'kaping' van het haardvuur)
  S.ruis = function (sec = 1.2) {
    if (!ctx || S.muted) return; const n = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 1 : .5);
    const s = ctx.createBufferSource(); s.buffer = n; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = .5;
    const gn = ctx.createGain(); const t = ctx.currentTime; gn.gain.setValueAtTime(.35, t); gn.gain.setValueAtTime(.35, t + sec - .1); gn.gain.linearRampToValueAtTime(0, t + sec);
    s.connect(bp); bp.connect(gn); gn.connect(master); s.start();
  };
  // klein glinster-belletje (sparkles)
  S.ting = function (f = 1568) {
    if (!ctx || S.muted) return; const t = ctx.currentTime;
    [1, 2.01, 3].forEach((m, i) => { const o = ctx.createOscillator(), gn = ctx.createGain(); o.frequency.value = f * m; gn.gain.setValueAtTime(.08 / (i + 1), t); gn.gain.exponentialRampToValueAtTime(.0005, t + 1.2); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 1.3); });
  };
  // jumpscare-klap: diepe orkestklap + ruis + hoog gilletje
  S.boe = function (vol = 1) {
    if (!ctx || S.muted) return; const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = .55 * vol; out.connect(master);
    [55, 82.4, 110, 164.8, 233].forEach((f, i) => { const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = i < 2 ? 'sawtooth' : 'square'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f, t + .08);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.22 / (1 + i * .4), t + .008); gn.gain.exponentialRampToValueAtTime(.0008, t + .9); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 1); });
    const n = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const s = ctx.createBufferSource(); s.buffer = n; const gn = ctx.createGain(); gn.gain.value = .5; s.connect(gn); gn.connect(out); s.start(t);
    const o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t + .05); o.frequency.exponentialRampToValueAtTime(1900, t + .35);
    g2.gain.setValueAtTime(0, t + .05); g2.gain.linearRampToValueAtTime(.12, t + .1); g2.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g2); g2.connect(out); o.start(t + .05); o.stop(t + .55);
  };
  // tik tegen de lens: doffe 'tok' met een plastic klikje
  S.tik = function () {
    if (!ctx || S.muted) return; const t = ctx.currentTime, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + .09);
    gn.gain.setValueAtTime(.5, t); gn.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + .14);
    const n = ctx.createBuffer(1, ctx.sampleRate * .03, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const sb = ctx.createBufferSource(); sb.buffer = n; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; const g2 = ctx.createGain(); g2.gain.value = .25;
    sb.connect(hp); hp.connect(g2); g2.connect(master); sb.start(t);
  };
  // één piepje: camera/opname gaat aan
  S.piep = function () {
    if (!ctx || S.muted) return; const t = ctx.currentTime + .02, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(2050, t);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.16, t + .01); gn.gain.setValueAtTime(.16, t + .16); gn.gain.linearRampToValueAtTime(0, t + .2);
    o.connect(gn); gn.connect(master); o.start(t); o.stop(t + .22);
  };
  S.woef = function () {
    if (!ctx || S.muted) return; const t = ctx.currentTime, o = ctx.createOscillator(), gn = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(180, t + .16); lp.type = 'lowpass'; lp.frequency.value = 1200;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.25, t + .01); gn.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(lp); lp.connect(gn); gn.connect(master); o.start(t); o.stop(t + .2);
  };
})();
