// Gedeelde code voor het spelers- en het DM-scherm: kaart tekenen, richtingen, verbinding.
(function () {
'use strict';
const K = window.KAART;
const kamer = Object.fromEntries(K.kamers.map(k => [k.id, k]));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const deg = r => r * 180 / Math.PI;
const norm = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; };
const RICHTING = { noord: -90, oost: 0, zuid: 90, west: 180 };

// ---------- geometrie van een gang ----------
function geo(g) {
  const A = kamer[g.a], B = kamer[g.b], b = g.bocht || [0, 0];
  const c = { x: (A.x + B.x) / 2 + 2 * b[0], y: (A.y + B.y) / 2 + 2 * b[1] };
  return { A, B, c, d: `M${A.x},${A.y} Q${c.x},${c.y} ${B.x},${B.y}` };
}
// hoek waarmee je een gang in loopt vanuit kamer `van`, en de hoek waarmee je aankomt
function hoeken(g, van) {
  const { A, B, c } = geo(g);
  const [P, Q] = van === g.a ? [A, B] : [B, A];
  return { uit: deg(Math.atan2(c.y - P.y, c.x - P.x)), aan: deg(Math.atan2(Q.y - c.y, Q.x - c.x)), naar: Q.id };
}
function gangOpen(g, klok) { return !g.open || (klok >= g.open.van && klok <= g.open.tot); }

// Alle uitgangen vanuit de huidige positie, met links/rechts relatief aan de kijkrichting.
function uitgangen(st) {
  const lijst = [];
  K.gangen.forEach((g, i) => {
    if (g.nep || (g.a !== st.kamer && g.b !== st.kamer)) return;
    const h = hoeken(g, st.kamer);
    const d = norm(h.uit - st.kijk);
    lijst.push({ i, naar: h.naar, d, aan: h.aan, open: gangOpen(g, st.klok), terug: i === st.via });
  });
  for (const u of lijst) u.label = u.terug ? 'Terug' : woord(u.d);
  // dubbele namen uit elkaar trekken
  const tel = {};
  lijst.forEach(u => (tel[u.label] = (tel[u.label] || 0) + 1));
  for (const naam in tel) if (tel[naam] > 1) {
    const g = lijst.filter(u => u.label === naam).sort((p, q) => p.d - q.d);
    g.forEach((u, j) => (u.label = naam + (g.length === 2 ? (j ? ' (meer rechts)' : ' (meer links)') : ' ' + (j + 1))));
  }
  return lijst.sort((p, q) => p.d - q.d);
}
function woord(d) {
  const a = Math.abs(d), k = d < 0 ? 'links' : 'rechts';
  if (a <= 25) return 'Rechtdoor';
  if (a <= 65) return 'Schuin ' + k;
  if (a <= 140) return k[0].toUpperCase() + k.slice(1);
  if (a <= 172) return 'Scherp ' + k;
  return 'Terug';
}
function pijl(d, maat = 34, kleur = 'currentColor') {
  return `<svg viewBox="-20 -20 40 40" width="${maat}" height="${maat}" aria-hidden="true"><g transform="rotate(${d.toFixed(0)})"><path d="M0,-15 L10,-3 L4,-3 L4,15 L-4,15 L-4,-3 L-10,-3 Z" fill="${kleur}"/></g></svg>`;
}

// ---------- de kaart tekenen ----------
// opt: { dm: bool, st: partijstatus (alleen DM), toonEcht: bool }
function tekenKaart(opt = {}) {
  const dm = !!opt.dm, st = opt.st, W = K.breed, H = K.hoog;
  const klok = st ? st.klok : 0;
  const gelopen = new Set(st ? st.gelopen || [] : []);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="kaart" preserveAspectRatio="xMidYMid meet">
<defs>
  <filter id="perk" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .12  0 0 0 .55 0" result="vlek"/>
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="k"/>
    <feColorMatrix in="k" type="matrix" values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .18 0" result="korrel"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="vlek"/><feMergeNode in="korrel"/></feMerge>
  </filter>
  <filter id="ruw"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
  <filter id="gloed" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14"/></filter>
  <radialGradient id="rand" cx="50%" cy="50%" r="72%"><stop offset="60%" stop-color="#3a220c" stop-opacity="0"/><stop offset="100%" stop-color="#2a1404" stop-opacity=".85"/></radialGradient>
  <radialGradient id="kamervul" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#e9d6a7"/><stop offset="1" stop-color="#c9a870"/></radialGradient>
  <pattern id="arcering" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="9" stroke="#5a3d1e" stroke-width="2.2" opacity=".55"/></pattern>
  <pattern id="schub" width="26" height="18" patternUnits="userSpaceOnUse"><path d="M0,18 Q13,0 26,18" fill="none" stroke="#2d3b1e" stroke-width="2" opacity=".55"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="#dcc394" filter="url(#perk)"/>`;

  // decoratieve slang die door het hele vel kronkelt
  const slang = 'M520,1530 C180,1440 120,1260 330,1150 S930,1020 900,760 S90,760 110,520 S700,420 760,300 S620,190 500,200';
  s += `<g opacity=".23"><path d="${slang}" fill="none" stroke="#2f4220" stroke-width="88" stroke-linecap="round"/>
  <path d="${slang}" fill="none" stroke="url(#schub)" stroke-width="80" stroke-linecap="round"/></g>
`;
  // arcering rond gangen en kamers (rotswand)
  const zichtbaarK = id => dm || !kamer[id].verborgen;
  K.gangen.forEach(g => { if (!dm && g.geheim) return; s += `<path d="${geo(g).d}" fill="none" stroke="url(#arcering)" stroke-width="70" stroke-linecap="round"/>`; });
  K.kamers.forEach(k => { if (zichtbaarK(k.id)) s += `<circle cx="${k.x}" cy="${k.y}" r="${(k.r || 46) + 26}" fill="url(#arcering)"/>`; });

  // gangen
  K.gangen.forEach((g, i) => {
    let { d } = geo(g);
    const dicht = !gangOpen(g, klok);
    if (!dm && g.geheim) {
      if (!g.stomp) return;
      // stukje gang dat ophoudt, vanaf de kamer die ze wel kennen
      const { A, B, c } = geo(g); const [P, Q] = zichtbaarK(g.a) ? [A, B] : [B, A];
      const pt = t => { const u = 1 - t; return [u * u * P.x + 2 * u * t * c.x + t * t * Q.x, u * u * P.y + 2 * u * t * c.y + t * t * Q.y]; };
      const pts = []; for (let t = 0; t <= 0.3001; t += 0.03) pts.push(pt(t).map(n => n.toFixed(1)).join(','));
      const e = pt(0.36);
      s += `<g filter="url(#ruw)"><path d="M${pts.join(' L')}" fill="none" stroke="#3b2814" stroke-width="30" stroke-linecap="butt"/>
        <path d="M${pts.join(' L')}" fill="none" stroke="#d8bd86" stroke-width="18"/></g>
        <text x="${e[0].toFixed(0)}" y="${(e[1] + 9).toFixed(0)}" text-anchor="middle" class="kamernaam" fill="#6b4b26" opacity=".7">?</text>`;
      return;
    }
    if (dm && g.nep) { s += `<path d="${d}" fill="none" stroke="#9b1c1c" stroke-width="7" stroke-dasharray="4 14" stroke-linecap="round" opacity=".8"/>`; return; }
    const buiten = dm && g.geheim ? 'stroke-dasharray="18 10"' : '';
    s += `<g filter="url(#ruw)"><path d="${d}" fill="none" stroke="#3b2814" stroke-width="30" stroke-linecap="round" ${buiten} opacity="${dm && dicht ? .35 : 1}"/>
      <path d="${d}" fill="none" stroke="${dm && g.geheim ? '#b9c59a' : '#d8bd86'}" stroke-width="18" stroke-linecap="round" opacity="${dm && dicht ? .35 : 1}"/></g>`;
    if (dm && gelopen.has(i)) s += `<path d="${d}" fill="none" stroke="#f2b632" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 12" opacity=".95"/>`;
    if (dm && g.open) {
      const { c, A, B } = geo(g); const mx = (A.x + 2 * c.x + B.x) / 4, my = (A.y + 2 * c.y + B.y) / 4;
      s += `<g transform="translate(${mx},${my})"><circle r="17" fill="${dicht ? '#5b1010' : '#25502a'}" stroke="#1a0f06" stroke-width="3"/>
        <text y="6" text-anchor="middle" class="klein" fill="#f4e6c6">${g.open.van}-${g.open.tot > 50 ? '∞' : g.open.tot}</text></g>`;
    }
  });

  // kamers
  for (const k of K.kamers) {
    if (!dm && k.verborgen) continue;
    const r = k.r || 46, klein = !!k.splitsing;
    const hier = dm && st && st.kamer === k.id, bezocht = dm && st && (st.pad || []).includes(k.id);
    s += `<g class="kamer${hier ? ' hier' : ''}" data-id="${esc(k.id)}" transform="translate(${k.x},${k.y})">`;
    if (hier) s += `<circle r="${r + 30}" fill="#ffb12e" opacity=".7" filter="url(#gloed)" class="puls"/>`;
    s += `<g filter="url(#ruw)"><circle r="${r + 6}" fill="#3b2814"/><circle r="${r - 2}" fill="url(#kamervul)"/>
      <circle r="${r - 10}" fill="none" stroke="#6b4b26" stroke-width="2" stroke-dasharray="3 6"/></g>`;
    if (k.finale) s += `<path d="M0,-28 L8,-8 L28,-8 L12,5 L18,26 L0,13 L-18,26 L-12,5 L-28,-8 L-8,-8Z" fill="#7d1414" opacity=".8"/>`;
    if (dm && k.nr) s += `<g transform="translate(${r * .72},${-r * .72})"><circle r="17" fill="#1d3b5c" stroke="#e6d3a5" stroke-width="3"/><text y="7" text-anchor="middle" class="klein" fill="#f4e6c6">${k.nr}</text></g>`;
    if (k.slangWijst && kamer[k.slangWijst]) {
      const z = kamer[k.slangWijst]; const gg = K.gangen.find(q => (q.a === k.id && q.b === z.id) || (q.b === k.id && q.a === z.id));
      if (gg) { const h = hoeken(gg, k.id); s += `<g transform="rotate(${h.uit.toFixed(0)}) scale(1.5)" opacity="${dm ? 1 : .85}"><path d="M-14,0 Q-4,-9 8,-6 L20,0 L8,6 Q-4,9 -14,0Z" fill="#2f4220" stroke="#1a0f06" stroke-width="2"/><circle cx="7" cy="-2.5" r="2" fill="#c0392b"/><circle cx="7" cy="2.5" r="2" fill="#c0392b"/></g>`; }
    }
    if (dm && k.verborgen) s += `<text y="8" text-anchor="middle" class="klein" fill="#7d1414">GEHEIM</text>`;
    if (dm && bezocht && !hier) s += `<circle r="9" fill="#f2b632" stroke="#3b2814" stroke-width="2" cy="${-r + 14}"/>`;
    const naam = dm ? k.naam : (k.spelerNaam || k.naam);
    const plek = k.label || 'onder';
    const [lx, ly, anker] = plek === 'boven' ? [0, -r - 46, 'middle'] : plek === 'links' ? [-r - 18, 9, 'end'] : plek === 'rechts' ? [r + 18, 9, 'start'] : [0, r + 36, 'middle'];
    s += `<text x="${lx}" y="${ly}" text-anchor="${anker}" class="kamernaam" stroke="#e6d3a5" stroke-width="8" paint-order="stroke">${esc(naam)}</text>`;
    if (dm && k.spelerNaam && k.spelerNaam !== k.naam) s += `<text x="${lx}" y="${ly + 24}" text-anchor="${anker}" class="klein" fill="#6b4b26" stroke="#e6d3a5" stroke-width="5" paint-order="stroke">hun kaart: “${esc(k.spelerNaam)}”</text>`;
    s += `</g>`;
  }

  // partij (alleen DM)
  if (dm && st && kamer[st.kamer]) {
    const k = kamer[st.kamer];
    s += `<g transform="translate(${k.x},${k.y}) rotate(${st.kijk + 90})" class="partij"><path d="M0,-40 L14,-14 L-14,-14Z" fill="#b5212a" stroke="#1a0f06" stroke-width="3"/>
      <circle r="14" fill="#b5212a" stroke="#fff3d6" stroke-width="4"/></g>`;
  }

  // windroos + cartouche
  s += `<g transform="translate(100,${H - 270})" opacity=".8"><circle r="58" fill="none" stroke="#3b2814" stroke-width="2"/><circle r="48" fill="none" stroke="#3b2814" stroke-width="1" stroke-dasharray="2 4"/>
    <path d="M0,-70 L10,0 L0,70 L-10,0Z" fill="#3b2814"/><path d="M-70,0 L0,-10 L70,0 L0,10Z" fill="#6b4b26"/>
    <text y="-78" text-anchor="middle" class="klein" fill="#3b2814">N</text></g>
  <g transform="translate(${W - 445},${H - 170})"><path d="M0,0 H394 Q410,0 410,16 V84 Q410,100 394,100 H0 Q14,50 0,0Z" fill="#e8d4a2" stroke="#3b2814" stroke-width="3" filter="url(#ruw)"/>
    <text x="24" y="50" class="titel">${esc(K.titel)}</text><text x="26" y="80" class="klein" fill="#5a3d1e">${esc(K.ondertitel)}</text></g>
  <rect width="${W}" height="${H}" fill="url(#rand)" pointer-events="none"/>`;
  if (K.spreuk) s += `<text x="34" y="44" class="klein" fill="#4a2f15" opacity=".7" font-style="italic">${esc(K.spreuk)}</text>`;
  return s + '</svg>';
}

// ---------- schuiven en zoomen (muis, vinger, knijpen) ----------
function maakZoombaar(svg) {
  const vb0 = svg.viewBox.baseVal, start = [vb0.x, vb0.y, vb0.width, vb0.height];
  let vb = start.slice();
  const zet = () => svg.setAttribute('viewBox', vb.map(n => n.toFixed(1)).join(' '));
  const naarKaart = (cx, cy) => { const r = svg.getBoundingClientRect(); const s = Math.max(vb[2] / r.width, vb[3] / r.height);
    const ox = (r.width * s - vb[2]) / 2, oy = (r.height * s - vb[3]) / 2; return [vb[0] + (cx - r.left) * s - ox, vb[1] + (cy - r.top) * s - oy, s]; };
  const zoom = (f, cx, cy) => { const [px, py] = naarKaart(cx, cy); const nw = Math.min(start[2] * 1.2, Math.max(start[2] / 6, vb[2] * f)); const g = nw / vb[2];
    vb = [px - (px - vb[0]) * g, py - (py - vb[1]) * g, vb[2] * g, vb[3] * g]; zet(); };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  const ptr = new Map(); let laatst = null, tik = 0;
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); laatst = null;
    const nu = Date.now(); if (ptr.size === 1 && nu - tik < 300) { vb = start.slice(); zet(); } tik = nu; });
  svg.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; const oud = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { const [, , s] = naarKaart(0, 0); vb[0] -= (e.clientX - oud[0]) * s; vb[1] -= (e.clientY - oud[1]) * s; zet(); }
    else if (ptr.size === 2) { const [p, q] = [...ptr.values()]; const afst = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (laatst) zoom(laatst / afst, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); laatst = afst; }
  });
  const los = e => { ptr.delete(e.pointerId); laatst = null; };
  svg.addEventListener('pointerup', los); svg.addEventListener('pointercancel', los);
  return { reset() { vb = start.slice(); zet(); }, zoom(f) { const r = svg.getBoundingClientRect(); zoom(f, r.left + r.width / 2, r.top + r.height / 2); }, get vb() { return vb; }, set vb(v) { vb = v; zet(); } };
}

// ---------- verbinding ----------
// Via een gratis publieke MQTT-broker (zelfde als de Sint-show). Met ?lokaal=1 alleen binnen deze browser (testen).
function maakNet(code, opts = {}) {
  const P = new URLSearchParams(location.search);
  const prefix = 'kronkels-dendar/' + code + '/';
  const luisteraars = [];
  let mq = null, bc = null, statusFn = opts.status || (() => {});
  const lever = (t, raw) => { let m = null; try { m = raw && raw.length ? JSON.parse(String(raw)) : null; } catch (e) { return; }
    for (const [pat, fn] of luisteraars) { const r = t.match(pat); if (r) fn(m, r); } };
  const net = {
    on(pat, fn) { luisteraars.push([new RegExp('^' + pat.replace(/\+/g, '([^/]+)') + '$'), fn]); },
    stuur(t, m, behoud = true) {
      const s = m == null ? '' : JSON.stringify(m);
      if (bc) { const opslag = JSON.parse(localStorage.getItem('kd-lokaal') || '{}'); if (behoud) { if (s) opslag[t] = s; else delete opslag[t]; localStorage.setItem('kd-lokaal', JSON.stringify(opslag)); }
        bc.postMessage([t, s]); setTimeout(() => lever(t, s)); return; }
      if (mq && mq.connected) mq.publish(prefix + t, s, { retain: behoud, qos: 1 });
    },
    get verbonden() { return bc ? true : !!(mq && mq.connected); },
  };
  if (P.get('lokaal')) {
    bc = new BroadcastChannel('kd-' + code); bc.onmessage = e => lever(e.data[0], e.data[1]);
    setTimeout(() => { const o = JSON.parse(localStorage.getItem('kd-lokaal') || '{}'); for (const t in o) lever(t, o[t]); statusFn(true); opts.verbonden && opts.verbonden(); });
    return net;
  }
  const url = P.get('mqtt') || 'wss://broker.hivemq.com:8884/mqtt';
  const wil = opts.wil || null;
  mq = mqtt.connect(url, { reconnectPeriod: 2000, connectTimeout: 8000, clean: true,
    will: wil ? { topic: prefix + wil, payload: '', retain: true, qos: 1 } : undefined });
  mq.on('connect', () => { mq.subscribe(prefix + '#', { qos: 1 }); statusFn(true); opts.verbonden && opts.verbonden(); });
  mq.on('close', () => statusFn(false)); mq.on('offline', () => statusFn(false));
  mq.on('message', (t, b) => { if (t.startsWith(prefix)) lever(t.slice(prefix.length), b); });
  return net;
}

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 20) || 'speler';
window.KD = { K, kamer, esc, geo, hoeken, uitgangen, gangOpen, pijl, tekenKaart, maakZoombaar, maakNet, slug, norm, RICHTING };
})();
