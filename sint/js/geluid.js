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
  // Gewone stukken: <audio loop>. Stukken in LUS (catwalk) gaan via WebAudio: naadloos rond (mp3 heeft anders een gaatje)
  // en ze kunnen precies op de maat in elkaar overlopen.
  const LUS = { muziek_catwalk_v5_lus: 32, muziek_catwalk_v5_sint_lus: 32, muziek_puzzel_v5_deep: 64 * 4 * 60 / 118, muziek_puzzel_v5_lofi: 64 * 4 * 60 / 88 };    // naadloze lus, lengte in seconden
  const INTRO = { muziek_catwalk_v5: [32, 'muziek_catwalk_v5_lus'], muziek_catwalk_v5_sint: [52, 'muziek_catwalk_v5_sint_lus'] };   // _sint: catwalk + overgang + kapoentje 2x, dan (op maat 26, vóór het slot) naadloos de kapoentje-lus   // eerst één keer met opbouw, dan naadloos door in de lus
  const WEB_OK = location.protocol !== 'file:';   // fetch werkt niet vanaf een losse map (file://): dan gewone <audio>
  const MAAT = 2;                                // 120 bpm, 4/4 → 2 s per maat
  const BUF = {};
  function laad(name) {
    if (!BUF[name]) BUF[name] = fetch('geluid/' + name + '.mp3' + (window.BUILD ? '?v=' + window.BUILD : '')).then(r => r.arrayBuffer())
      .then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)));
    return BUF[name];
  }
  S.preload = n => { if (ctx) laad(n).catch(() => {}); };
  function voorloop(buf) { const d = buf.getChannelData(0), n = Math.min(d.length, 6000); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .003) return Math.max(0, (i - 2) / buf.sampleRate); return 0; }
  function webSpeler(name, opt = {}) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
    let src = null, src2 = null;
    const sp = { _name: name, _vol: 0, _v: 0, web: true, stopped: false,
      get volume() { return this._v; }, set volume(v) { this._v = v; g.gain.value = v; },
      pause(when) { this.stopped = true; [src, src2].forEach(x => { try { x && x.stop(when || 0); } catch (e) {} }); } };
    sp.klaar = laad(name).then(buf => {
      if (sp.stopped) return;
      src = ctx.createBufferSource(); src.buffer = buf; src.connect(g);
      const d = voorloop(buf), wanneer = Math.max(ctx.currentTime, opt.om || 0);
      if (LUS[name]) { src.loop = true; src.loopStart = d; src.loopEnd = Math.min(buf.duration, d + LUS[name]); }
      else src.onended = () => { if (!sp.stopped && opt.daarna) S.music(opt.daarna, opt.daarnaVol || S.musicVol, 2500); };
      src.start(wanneer, d); sp.t0 = wanneer;
      if (INTRO[name]) { const [len, lus] = INTRO[name]; src.onended = null;
        laad(lus).then(b2 => { if (sp.stopped) return; src2 = ctx.createBufferSource(); src2.buffer = b2; src2.connect(g);
          const d2 = voorloop(b2); src2.loop = true; src2.loopStart = d2; src2.loopEnd = Math.min(b2.duration, d2 + LUS[lus]);
          src2.start(wanneer + len, d2); try { src.stop(wanneer + len); } catch (e) {} }).catch(() => {}); }
    }).catch(() => {});
    return sp;
  }
  let cur = null;
  S.music = function (name, vol = S.musicVol, fade = 1500, opt = {}) {
    const old = cur;
    if (old && old._name === name) return;
    if (old) { const o = old; fadeTo(o, 0, fade).then(() => { o.pause(); }); }
    if (!name) { cur = null; return; }
    if (ctx && WEB_OK && (LUS[name] || INTRO[name] || opt.web)) { const sp = webSpeler(name, opt); sp._vol = vol; cur = sp; fadeTo(sp, S.muted ? 0 : vol, fade); return; }
    if (INTRO[name]) name = INTRO[name][1];
    const a = new Audio('geluid/' + name + '.mp3'); a.loop = !(opt.daarna); a.volume = 0; a._name = name; a._vol = vol;
    if (opt.daarna) a.onended = () => { if (cur === a) S.music(opt.daarna, opt.daarnaVol || S.musicVol, 2500); };
    a.play().catch(() => {}); cur = a; fadeTo(a, S.muted ? 0 : vol, fade);
  };
  // precies op de eerstvolgende maat overstappen van de catwalk-lus naar een ander stuk (geen crossfade, gewoon door op de beat)
  S.musicOpMaat = async function (name, vol = S.musicVol, opt = {}) {
    const old = cur;
    if (!ctx || !WEB_OK || !old || !old.web || old.t0 === undefined) return S.music(name, vol, 1500, Object.assign({ web: true }, opt));
    await laad(name).catch(() => {});
    const verstreken = ctx.currentTime - old.t0, om = old.t0 + Math.ceil((verstreken + .15) / MAAT) * MAAT;
    const sp = webSpeler(name, Object.assign({}, opt, { om })); sp._vol = vol; sp.volume = S.muted ? 0 : vol;
    old.pause(om); cur = sp;
  };
  S.nu = () => cur && cur._name;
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
  const VOICES = { coco: { f: 150, d: .055, type: 'square', vol: .1 }, pieture: { f: 540, d: .035, type: 'square', vol: .07 }, macho: { f: 110, d: .07, type: 'square', vol: .1 }, verteller: { f: 1900, d: .012, type: 'sine', vol: .05 } };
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
    const gn = ctx.createGain(); const t = ctx.currentTime; gn.gain.setValueAtTime(.55, t); gn.gain.setValueAtTime(.55, t + sec - .1); gn.gain.linearRampToValueAtTime(0, t + sec);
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
  // camcorder-piep (REC): twee korte, hoge piepjes uit een klein speakertje (blokgolf door een bandfilter), mag hard
  S.camPiep = function (vol = .55) {
    if (!ctx || S.muted) return; const t0 = ctx.currentTime + .02;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2900; bp.Q.value = 2.2;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    const g = ctx.createGain(); g.gain.value = vol; bp.connect(lp); lp.connect(g); g.connect(master);
    [0, .26].forEach(dt => { const t = t0 + dt, o = ctx.createOscillator(), e = ctx.createGain();   // 2x zo lang als eerst (Q)
      o.type = 'square'; o.frequency.setValueAtTime(2730, t);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .004); e.gain.setValueAtTime(1, t + .15); e.gain.linearRampToValueAtTime(0, t + .17);
      o.connect(e); e.connect(bp); o.start(t); o.stop(t + .19); });
  };
  // zak: zwiep + doffe plof op de grond
  S.zak = function () {
    if (!ctx || S.muted) return; const t = ctx.currentTime;
    const n = ctx.createBuffer(1, ctx.sampleRate * .35, ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k) * .5; }
    const sb = ctx.createBufferSource(); sb.buffer = n; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(2200, t + .3); bp.Q.value = 1.2;
    sb.connect(bp); bp.connect(master); sb.start(t);
    const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t + .34); o.frequency.exponentialRampToValueAtTime(45, t + .55);
    gn.gain.setValueAtTime(0, t + .34); gn.gain.linearRampToValueAtTime(.6, t + .345); gn.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(gn); gn.connect(master); o.start(t + .33); o.stop(t + .62);
  };
  // olé: korte flamenco-gitaarslag (Karplus-Strong), E-F-E zoals in Spanje
  S.ole = function () {
    if (!ctx || S.muted) return; const t0 = ctx.currentTime + .05, sr = ctx.sampleRate;
    const snaar = (f, t, vol) => {
      const len = Math.floor(sr * 1.4), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / f));
      for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
      for (let i = p; i < len; i++) d[i] = (d[i - p] + d[i - p + 1]) * .4985;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(master); s.start(t);
    };
    const akk = { E: [82.4, 123.5, 164.8, 207.7, 246.9, 329.6], F: [87.3, 130.8, 174.6, 220, 261.6, 349.2] };
    [['F', 0], ['E', .32], ['F', .5], ['E', .68]].forEach(([a, tt], j) => akk[a].forEach((f, i) => snaar(f, t0 + tt + i * .012, j === 3 ? .16 : .11)));
  };
  S.woef = function () {
    if (!ctx || S.muted) return; const t = ctx.currentTime, o = ctx.createOscillator(), gn = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(180, t + .16); lp.type = 'lowpass'; lp.frequency.value = 1200;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.25, t + .01); gn.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(lp); lp.connect(gn); gn.connect(master); o.start(t); o.stop(t + .2);
  };
})();
