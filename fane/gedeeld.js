// Gedeelde code: doolhof-logica, de kaart tekenen, het zicht in de gang, de verbinding.
(function () {
'use strict';
const K = window.KAART;
const G = K.doolhof, H = G.length, W = G[0].length, C = 40;           // C = pixels per vak
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; };
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];                         // 0 noord, 1 oost, 2 zuid, 3 west
const RICHTING = { noord: 0, oost: 1, zuid: 2, west: 3 };
const teken = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : G[y][x];
const open = (x, y) => teken(x, y) !== '#';
const halVan = (x, y) => { const t = teken(x, y); return /[A-RT-Z]/.test(t) ? t : null; };
const key = (x, y) => x + ',' + y;

// ---------- hallen ----------
const hallen = {};
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const h = halVan(x, y); if (!h) continue;
  (hallen[h] = hallen[h] || { id: h, cellen: [] }).cellen.push([x, y]);
}
for (const h of Object.values(hallen)) {
  Object.assign(h, K.hallen[h.id] || { naam: 'Hal ' + h.id });
  h.cx = h.cellen.reduce((s, c) => s + c[0], 0) / h.cellen.length; h.cy = h.cellen.reduce((s, c) => s + c[1], 0) / h.cellen.length;
  h.deuren = [];
  for (const [x, y] of h.cellen) for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (open(nx, ny) && halVan(nx, ny) !== h.id) h.deuren.push({ x: nx, y: ny, dir: d }); }
}
const startHal = K.startHal && hallen[K.startHal] ? hallen[K.startHal] : null;
const startCel = (() => { for (let y = 0; y < H; y++) { const x = G[y].indexOf('S'); if (x >= 0) return [x, y]; }
  return startHal ? [Math.round(startHal.cx), Math.round(startHal.cy)] : [1, 1]; })();

// afstand tot de uitgang (voor de slangenkop)
const afstand = {};
(() => { const q = []; for (const [x, y] of (hallen[K.uitgang] || { cellen: [] }).cellen) { afstand[key(x, y)] = 0; q.push([x, y]); }
  while (q.length) { const [x, y] = q.shift(); for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (open(nx, ny) && afstand[key(nx, ny)] == null) { afstand[key(nx, ny)] = afstand[key(x, y)] + 1; q.push([nx, ny]); } } } })();

// ---------- lopen ----------
// Loop vanaf (x,y) in richting dir door tot een splitsing, hal of doodlopend eind.
function loopDoor(x, y, dir) {
  const cellen = [], bochten = [];
  x += DX[dir]; y += DY[dir]; cellen.push([x, y]);
  for (let n = 0; n < 2000; n++) {
    const h = halVan(x, y); if (h) return { x, y, kijk: dir, hal: h, cellen, bochten };
    const opts = [0, 1, 2, 3].filter(d => d !== (dir + 2) % 4 && open(x + DX[d], y + DY[d]));
    if (opts.length !== 1) return { x, y, kijk: dir, hal: null, cellen, bochten, dood: opts.length === 0 };
    if (opts[0] !== dir) bochten.push((opts[0] - dir + 4) % 4 === 1 ? 'rechts' : 'links');
    dir = opts[0]; x += DX[dir]; y += DY[dir]; cellen.push([x, y]);
  }
  return { x, y, kijk: dir, hal: null, cellen, bochten };
}
function woord(d) {
  const a = Math.abs(d), k = d < 0 ? 'links' : 'rechts';
  if (a <= 22) return 'Rechtdoor';
  if (a <= 62) return 'Schuin ' + k;
  if (a <= 140) return k[0].toUpperCase() + k.slice(1);
  if (a <= 170) return 'Scherp ' + k;
  return 'Achter je';
}
// Alle keuzes vanaf de huidige plek: label, d (graden t.o.v. de kijkrichting), en wat er gebeurt als je doorloopt.
function keuzes(st) {
  const kijkGr = st.kijk * 90, lijst = [];
  if (st.hal) {
    hallen[st.hal].deuren.forEach((dr, i) => {
      const h = hallen[st.hal], hoek = Math.atan2(dr.y - h.cy, dr.x - h.cx) * 180 / Math.PI + 90;  // 0 = noord
      lijst.push({ k: 'd' + i, d: norm(hoek - kijkGr), terug: st.viaDeur === key(dr.x, dr.y), naar: loopDoor(dr.x - DX[dr.dir], dr.y - DY[dr.dir], dr.dir), cel: [dr.x, dr.y] });
    });
  } else {
    for (let dir = 0; dir < 4; dir++) {
      if (!open(st.x + DX[dir], st.y + DY[dir])) continue;
      const rel = (dir - st.kijk + 4) % 4;
      lijst.push({ k: 'r' + dir, d: [0, 90, 180, -90][rel], terug: rel === 2, naar: loopDoor(st.x, st.y, dir), cel: [st.x + DX[dir], st.y + DY[dir]] });
    }
  }
  for (const u of lijst) u.label = u.terug ? 'Terug' : woord(u.d);
  const tel = {}; lijst.forEach(u => (tel[u.label] = (tel[u.label] || 0) + 1));
  for (const naam in tel) if (tel[naam] > 1) {
    const g = lijst.filter(u => u.label === naam);
    if (/links|rechts/i.test(naam)) {   // twee deuren aan dezelfde kant: welke zit het meest vooraan?
      g.sort((p, q) => Math.abs(p.d) - Math.abs(q.d));
      g.forEach((u, j) => (u.label = naam + (g.length === 2 ? (j ? ', achteraan' : ', vooraan') : ' ' + (j + 1))));
    } else { g.sort((p, q) => p.d - q.d); g.forEach((u, j) => (u.label = naam + (g.length === 2 ? (j ? ', rechts' : ', links') : ' ' + (j + 1)))); }
  }
  let best = null; for (const u of lijst) { const a = afstand[key(u.cel[0], u.cel[1])]; u.afstand = a; if (a != null && (!best || a < best.afstand)) best = u; }
  if (best && st.hal !== K.uitgang) best.slang = true;     // de gebeitelde slangenkop: kortste weg naar de uitgang
  return lijst.sort((p, q) => p.d - q.d);
}
function nieuweStaat() {
  return { x: startCel[0], y: startCel[1], kijk: RICHTING[K.startKijkrichting] ?? 2, hal: startHal ? startHal.id : null, viaDeur: null, pad: [startCel.slice()] };
}
function stap(st, u) {
  const n = u.naar, vorige = n.cellen.length > 1 ? n.cellen[n.cellen.length - 2] : (st.hal ? u.cel : [st.x, st.y]);
  return Object.assign({}, st, { x: n.x, y: n.y, kijk: n.kijk, hal: n.hal, viaDeur: n.hal ? key(vorige[0], vorige[1]) : null, pad: st.pad.concat(n.cellen) });
}
function plekNaam(st, dm) {
  if (st.hal) { const h = hallen[st.hal]; return dm ? h.naam : (h.spelerNaam || h.naam); }
  const n = [0, 1, 2, 3].filter(d => open(st.x + DX[d], st.y + DY[d])).length;
  return n <= 1 ? 'Doodlopende gang' : n === 2 ? 'Gang' : 'Splitsing';
}
function routeTekst(u) {
  const n = u.naar, b = n.bochten;
  let t = b.length ? 'De gang buigt naar ' + b.join(', dan naar ') + '. ' : (n.cellen.length > 3 ? 'Een lange, rechte gang. ' : '');
  return t + (n.hal ? 'Jullie komen in een hal.' : n.dood ? 'Doodlopend.' : 'Een splitsing.');
}

// ---------- kaart tekenen (canvas voor de steen, SVG eroverheen) ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const plaatjes = {};
function steen(dm) {
  if (plaatjes[dm]) return plaatjes[dm];
  const cv = document.createElement('canvas'); cv.width = W * C; cv.height = H * C;
  const g = cv.getContext('2d'), R = rng(7);
  const vloer = (x, y) => { if (!open(x, y)) return false; const h = halVan(x, y); return dm || !h || !hallen[h].verborgen; };
  // rots
  g.fillStyle = '#2a2a2d'; g.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 2600; i++) { const r = 2 + R() * 22; g.fillStyle = `rgba(${R() < .5 ? '90,90,96' : '12,12,14'},${.05 + R() * .12})`; g.beginPath(); g.ellipse(R() * cv.width, R() * cv.height, r, r * (.4 + R() * .6), R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 160; i++) { let x = R() * cv.width, y = R() * cv.height; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - .5) * 40; y += (R() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
  // vloer
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!vloer(x, y)) continue;
    const h = halVan(x, y), v = (R() - .5) * 14, b = h ? 196 : 178;
    g.fillStyle = `rgb(${b + v},${b + v - 3},${b + v - 10})`; g.fillRect(x * C, y * C, C, C);
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(80,74,64,${R() * .12})`; g.fillRect(x * C + R() * C, y * C + R() * C, 2 + R() * 6, 2 + R() * 5); }
    if (h && (x + y) % 2) { g.fillStyle = 'rgba(70,64,52,.07)'; g.fillRect(x * C, y * C, C, C); }
    g.strokeStyle = 'rgba(40,40,44,.38)'; g.lineWidth = 1; g.strokeRect(x * C + .5, y * C + .5, C - 1, C - 1);
  }
  // schaduw langs de muren
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!vloer(x, y)) continue;
    for (let d = 0; d < 4; d++) {
      if (vloer(x + DX[d], y + DY[d])) continue;
      const s = 10; let gr;
      if (d === 0) gr = g.createLinearGradient(0, y * C, 0, y * C + s); if (d === 2) gr = g.createLinearGradient(0, (y + 1) * C, 0, (y + 1) * C - s);
      if (d === 3) gr = g.createLinearGradient(x * C, 0, x * C + s, 0); if (d === 1) gr = g.createLinearGradient((x + 1) * C, 0, (x + 1) * C - s, 0);
      gr.addColorStop(0, 'rgba(20,20,24,.55)'); gr.addColorStop(1, 'rgba(20,20,24,0)'); g.fillStyle = gr;
      g.fillRect(d === 1 ? (x + 1) * C - s : x * C, d === 2 ? (y + 1) * C - s : y * C, d % 2 ? s : C, d % 2 ? C : s);
    }
  }
  // muurranden: donkere lijn + blauwe gloed
  const randen = new Path2D();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!vloer(x, y)) continue;
    if (!vloer(x, y - 1)) { randen.moveTo(x * C, y * C); randen.lineTo((x + 1) * C, y * C); }
    if (!vloer(x, y + 1)) { randen.moveTo(x * C, (y + 1) * C); randen.lineTo((x + 1) * C, (y + 1) * C); }
    if (!vloer(x - 1, y)) { randen.moveTo(x * C, y * C); randen.lineTo(x * C, (y + 1) * C); }
    if (!vloer(x + 1, y)) { randen.moveTo((x + 1) * C, y * C); randen.lineTo((x + 1) * C, (y + 1) * C); }
  }
  g.lineCap = 'square'; g.strokeStyle = '#101012'; g.lineWidth = 7; g.stroke(randen);
  g.save(); g.shadowColor = '#5ff0e6'; g.shadowBlur = 16; g.strokeStyle = 'rgba(170,250,244,.9)'; g.lineWidth = 2.2; g.stroke(randen); g.stroke(randen); g.restore();
  // hal-versiering: pilaren, bloedpoel bij de start, ei in de uitgang
  for (const h of Object.values(hallen)) {
    if (!dm && h.verborgen) continue;
    const xs = h.cellen.map(c => c[0]), ys = h.cellen.map(c => c[1]);
    const x0 = Math.min(...xs) * C, y0 = Math.min(...ys) * C, x1 = (Math.max(...xs) + 1) * C, y1 = (Math.max(...ys) + 1) * C, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (x1 - x0 >= 3 * C && y1 - y0 >= 3 * C && !h.finale) for (const [px, py] of [[x0 + 14, y0 + 14], [x1 - 14, y0 + 14], [x0 + 14, y1 - 14], [x1 - 14, y1 - 14]]) {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(px + 2, py + 3, 8, 0, 7); g.fill();
      g.fillStyle = '#8d8a82'; g.beginPath(); g.arc(px, py, 8, 0, 7); g.fill(); g.strokeStyle = '#3a3936'; g.lineWidth = 2; g.stroke();
    }
    if (h.finale) {
      g.save(); g.shadowColor = '#ff3b2f'; g.shadowBlur = 30; g.fillStyle = '#5e0f0c'; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#e8c27a'; g.lineWidth = 3; for (const r of [62, 50]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50); g.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); g.stroke(); }
      const gr = g.createRadialGradient(cx - 6, cy - 10, 2, cx, cy, 30); gr.addColorStop(0, '#9fd8ff'); gr.addColorStop(.35, '#2a4a7a'); gr.addColorStop(1, '#0a0a10');
      g.save(); g.shadowColor = '#4aa3ff'; g.shadowBlur = 26; g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, 24, 32, 0, 0, 7); g.fill(); g.restore();
    }
    if (dm && startHal && h.id === startHal.id) {
      g.save(); g.shadowColor = '#c0201a'; g.shadowBlur = 18; g.fillStyle = 'rgba(140,16,12,.85)'; g.beginPath(); g.ellipse(cx, cy, 34, 22, 0, 0, 7); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,120,100,.35)'; g.beginPath(); g.ellipse(cx - 9, cy - 6, 10, 4, -.3, 0, 7); g.fill();
    }
  }
  return (plaatjes[dm] = cv.toDataURL('image/png'));
}


// ---------- valstrikken: een gekraste X op de kaart ----------
function tekenVallen(dm, lopers) {
  let s = '';
  const geraakt = {};
  (lopers || []).forEach(l => (l.vallen || []).forEach(i => (geraakt[i] = (geraakt[i] || []).concat(l.naam || '?'))));
  (K.vallen || []).forEach(([x, y, soort], i) => {
    const cx = (x + .5) * C, cy = (y + .5) * C, r = C * .34, w = dm ? 5 : 6;
    s += `<g transform="translate(${cx},${cy}) rotate(${(i * 37) % 20 - 10})">
      <path d="M${-r},${-r} L${r},${r} M${r},${-r} L${-r},${r}" stroke="#2a0705" stroke-width="${w + 5}" stroke-linecap="round" opacity=".6"/>
      <path d="M${-r},${-r + 2} Q0,${-1} ${r},${r} M${r - 1},${-r} Q1,0 ${-r},${r - 1}" fill="none" stroke="${geraakt[i] ? '#ff5a3c' : '#b3261e'}" stroke-width="${w}" stroke-linecap="round"/></g>`;
    if (dm) {
      const v = (K.valSoorten || {})[soort] || {};
      s += `<text x="${cx}" y="${cy + C * .9}" text-anchor="middle" class="klein rood" stroke="#111" stroke-width="4" paint-order="stroke">${esc(v.naam || soort)}</text>`;
      if (geraakt[i]) s += `<circle cx="${cx}" cy="${cy}" r="${C * .5}" fill="none" stroke="#ff5a3c" stroke-width="3" stroke-dasharray="4 4"/>`;
    }
  });
  return s;
}
const valOp = (x, y) => (K.vallen || []).findIndex(v => v[0] === x && v[1] === y);

const M = 60, TOP = 130;   // marge rond het doolhof
function tekenKaart(opt = {}) {
  if (!opt.dm && K.spelerAfbeelding) {   // eigen (gescheurde) spelerskaart als plaatje
    const [iw, ih] = K.spelerAfbeeldingMaat || [1000, 1400];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iw} ${ih}" class="kaart" preserveAspectRatio="xMidYMid meet"><image href="${esc(K.spelerAfbeelding)}" width="${iw}" height="${ih}"/></svg>`;
  }
  const dm = !!opt.dm, st = opt.st, BW = W * C, BH = H * C;
  const draai = dm ? 0 : (((opt.draai ?? K.spelerDraai ?? 0)) % 360 + 360) % 360, staand = draai % 180 === 0;
  const KW = staand ? BW : BH, KH = staand ? BH : BW, VW = KW + 2 * M, VH = KH + TOP + M;
  const rot = { 0: '', 90: `translate(${BH},0) rotate(90)`, 180: `translate(${BW},${BH}) rotate(180)`, 270: `translate(0,${BW}) rotate(270)` }[draai];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" class="kaart" preserveAspectRatio="xMidYMid meet">
  <defs><filter id="gloed" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="10"/></filter>
  <linearGradient id="lijst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4a4f"/><stop offset=".5" stop-color="#2b2b2f"/><stop offset="1" stop-color="#3e3e43"/></linearGradient></defs>
  <rect width="${VW}" height="${VH}" fill="url(#lijst)"/>
  <rect x="14" y="14" width="${VW - 28}" height="${VH - 28}" fill="none" stroke="#b9b4a6" stroke-width="2" opacity=".6"/>
  <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="#b9b4a6" stroke-width="1" opacity=".35"/>
  <text x="${VW / 2}" y="78" text-anchor="middle" class="titel">${esc(dm ? K.titel : (K.spelerTitel || K.titel))}</text>
  <text x="${VW / 2}" y="108" text-anchor="middle" class="sub">${dm ? esc(K.ondertitel) + ' · ' : ''}1 vak = 5 voet</text>
  <g transform="translate(${M},${TOP})"><g transform="${rot}">
  <image href="${steen(dm)}" width="${BW}" height="${BH}"/>`;
  s += tekenVallen(dm, opt.lopers);
  ((K.herkenning || {}).cellen || []).forEach(([x, y]) => {
    const cx = (x + .5) * C, cy = (y + .5) * C;
    s += `<g transform="translate(${cx},${cy}) rotate(${-draai}) scale(1.45)"><circle r="20" fill="#5ff0e6" opacity=".45" filter="url(#gloed)"/>
      <path d="M-9,-8 L9,-8 L7,10 L-7,10Z" fill="#1d2a2c" stroke="#d8fffb" stroke-width="2.2"/><path d="M-11,-8 L11,-8 M-6,-8 L0,-15 L6,-8 M-6,10 L6,10" stroke="#d8fffb" stroke-width="2.2" fill="none"/>
      <path d="M0,7 C-5,3 -4,-1 0,-6 C4,-1 5,3 0,7Z" fill="#7ff8ff"/></g>`;
  });
  if (!dm) {
    // verscheurde stukken: gekartelde gaten met een verbrand randje
    const R = rng(42);
    (K.scheuren || []).forEach(([cx, cy, gr]) => {
      const pts = []; const n = 14 + (R() * 6 | 0);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = gr * C * (0.45 + R() * 0.45); pts.push([(cx + .5) * C + Math.cos(a) * r * 1.2, (cy + .5) * C + Math.sin(a) * r]); }
      const d = 'M' + pts.map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' L') + 'Z';
      s += `<path d="${d}" fill="none" stroke="#6b4a22" stroke-width="16" opacity=".55" filter="url(#gloed)"/>
        <path d="${d}" fill="#141416" stroke="#8a6a3a" stroke-width="3"/>`;
    });
    return s + '</g></g></svg>';
  }
  if (!startHal) s += `<g transform="translate(${(startCel[0] + .5) * C},${(startCel[1] + .5) * C})"><circle r="11" fill="none" stroke="#5ff0e6" stroke-width="3"/><text y="${C - 2}" text-anchor="middle" class="klein lab">ingang</text></g>`;
  for (const h of Object.values(hallen)) {
    if (!dm && h.verborgen) continue;
    const ys = h.cellen.map(c => c[1]);
    s += `<text x="${(h.cx + .5) * C}" y="${(Math.max(...ys) + 1) * C - 10}" text-anchor="middle" class="halnaam">${esc((h.nr ? h.nr + ' · ' : '') + h.naam)}</text>`;
    if (h.verborgen) s += `<text x="${(h.cx + .5) * C}" y="${(Math.max(...ys) + 1) * C + 14}" text-anchor="middle" class="klein rood">geheim</text>`;
  }
  if (dm && st) {
    if (opt.slangpad) {   // kortste weg naar de uitgang vanaf hier
      let [x, y] = [st.x, st.y]; const pts = [[x, y]];
      for (let i = 0; i < 500 && afstand[key(x, y)] > 0; i++) { let b = null; for (let d = 0; d < 4; d++) { const a = afstand[key(x + DX[d], y + DY[d])]; if (a != null && a < afstand[key(x, y)]) b = d; } if (b == null) break; x += DX[b]; y += DY[b]; pts.push([x, y]); }
      s += `<polyline points="${pts.map(p => (p[0] + .5) * C + ',' + (p[1] + .5) * C).join(' ')}" fill="none" stroke="#6fcf4a" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round" opacity=".95"/>`;
    }
    const pad = st.pad.slice(-600);
    s += `<polyline points="${pad.map(p => (p[0] + .5) * C + ',' + (p[1] + .5) * C).join(' ')}" fill="none" stroke="#f2b632" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" opacity=".75"/>`;
    const px = st.hal ? (hallen[st.hal].cx + .5) * C : (st.x + .5) * C, py = st.hal ? (hallen[st.hal].cy + .5) * C : (st.y + .5) * C;
    s += `<circle cx="${px}" cy="${py}" r="34" fill="#ffb12e" opacity=".75" filter="url(#gloed)" class="puls"/>
      <g transform="translate(${px},${py}) rotate(${st.kijk * 90})"><path d="M0,-32 L12,-9 L-12,-9Z" fill="#b5212a" stroke="#111" stroke-width="3"/><circle r="13" fill="#b5212a" stroke="#fff3d6" stroke-width="4"/></g>`;
  }
  if (dm && opt.lopers) {
    const kleuren = ['#5ff0e6', '#ff7ad9', '#ffd166', '#8bff7a', '#a78bfa', '#ff8a5c'];
    const WS = K.wezenSoorten || {};
    opt.lopers.forEach(l => (l.wezens || []).forEach(([x, y, stil], j) => {
      const soort = ((K.wezens || [])[j] || [])[2], v = WS[soort] || {}, muur = !!v.muur;
      s += `<g transform="translate(${(x + .5) * C},${(y + .5) * C})" opacity="${stil ? .55 : 1}"><circle r="22" fill="#ff2a1a" opacity=".35" filter="url(#gloed)"/>
        <rect x="-15" y="-15" width="30" height="30" rx="${muur ? 3 : 15}" fill="${muur ? '#6b4a2a' : '#7a1410'}" stroke="#ffb0a0" stroke-width="3"/>
        <text y="6" text-anchor="middle" class="klein" fill="#fff" font-weight="700">${muur ? 'M' : 'B' + (j + 1)}</text></g>`;
    }));
    opt.lopers.forEach((l, i) => {
      const k = kleuren[i % kleuren.length], px = (l.x + .5) * C, py = (l.y + .5) * C;
      if (l.pad && l.pad.length > 1) s += `<polyline points="${l.pad.map(p => (p[0] + .5) * C + ',' + (p[1] + .5) * C).join(' ')}" fill="none" stroke="${k}" stroke-width="5" stroke-linejoin="round" opacity=".55"/>`;
      s += `<g transform="translate(${px},${py})"><circle r="26" fill="${k}" opacity=".35" filter="url(#gloed)"/><g transform="rotate(${(l.dir || 0) * 90})"><path d="M0,-28 L10,-8 L-10,-8Z" fill="${k}" stroke="#111" stroke-width="2"/></g>
        <circle r="11" fill="${k}" stroke="#111" stroke-width="3"/><text y="-34" text-anchor="middle" class="klein" fill="${k}" stroke="#111" stroke-width="4" paint-order="stroke">${esc(l.naam || '?')}</text></g>`;
    });
  }
  s += `</g></g><g transform="translate(${VW - 100},${TOP + KH - 80})" opacity=".85"><circle r="44" fill="rgba(20,20,22,.55)" stroke="#b9b4a6" stroke-width="1.5"/>
    <path d="M0,-52 L8,0 L0,52 L-8,0Z" fill="#d8d3c4"/><path d="M-52,0 L0,-8 L52,0 L0,8Z" fill="#8f8a7c"/><text y="-58" text-anchor="middle" class="klein lab">N</text></g>`;
  return s + '</svg>';
}

// ---------- zicht in de gang (voor de telefoon) ----------
function tekenZicht(lijst, inHal) {
  const vooruit = lijst.filter(u => !u.terug);
  const L = vooruit.some(u => u.d < -30 && u.d > -150), R = vooruit.some(u => u.d > 30 && u.d < 150), V = vooruit.some(u => Math.abs(u.d) <= 30);
  let s = `<svg viewBox="0 0 300 190" class="zicht" xmlns="http://www.w3.org/2000/svg"><defs>
    <radialGradient id="fakkel" cx="50%" cy="90%" r="80%"><stop offset="0" stop-color="#ffb347" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="vl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8e8a80"/><stop offset="1" stop-color="#2d2c2a"/></linearGradient>
    <linearGradient id="mL" x1="0" x2="1"><stop offset="0" stop-color="#5d5b57"/><stop offset="1" stop-color="#262528"/></linearGradient>
    <linearGradient id="mR" x1="1" x2="0"><stop offset="0" stop-color="#5d5b57"/><stop offset="1" stop-color="#262528"/></linearGradient></defs>
    <rect width="300" height="190" fill="#0b0b0d"/>`;
  if (inHal) {
    s += `<polygon points="0,190 300,190 250,120 50,120" fill="url(#vl)"/><rect x="50" y="40" width="200" height="80" fill="#3a3936"/>
      <polygon points="0,0 50,40 50,120 0,190" fill="url(#mL)"/><polygon points="300,0 250,40 250,120 300,190" fill="url(#mR)"/>`;
    for (const x of [62, 238]) s += `<rect x="${x - 6}" y="42" width="12" height="78" fill="#7d7a73"/>`;
    const voor = vooruit.filter(u => Math.abs(u.d) <= 45).sort((a, b) => a.d - b.d);
    voor.forEach(u => { const x = 150 + u.d * 2.2 - 12; s += `<path d="M${x},120 v-34 a12,12 0 0 1 24,0 v34z" fill="#050506" stroke="#5ff0e6" stroke-width="1.2" opacity=".9"/>`; });
    // deuren in de zijmuren: hoe kleiner de hoek, hoe verder naar achteren in de zaal
    vooruit.filter(u => Math.abs(u.d) > 45).forEach(u => {
      const t = Math.min(.85, Math.max(.15, (160 - Math.abs(u.d)) / 100)), x0 = 50 * (t - .1), x1 = 50 * (t + .1);
      const top = x => 40 * x / 50 + (190 - 110 * x / 50) * .3, bot = x => 190 - 70 * x / 50;
      const p = [[x0, bot(x0)], [x0, top(x0)], [x1, top(x1)], [x1, bot(x1)]].map(q => (u.d < 0 ? q[0] : 300 - q[0]) + ',' + q[1].toFixed(1)).join(' ');
      s += `<polygon points="${p}" fill="#050506" stroke="#5ff0e6" stroke-width="1.2" opacity=".9"/>`;
    });
  } else {
    s += `<polygon points="0,190 300,190 195,125 105,125" fill="url(#vl)"/><polygon points="0,0 300,0 195,65 105,65" fill="#18181a"/>
      <polygon points="0,0 105,65 105,125 0,190" fill="url(#mL)"/><polygon points="300,0 195,65 195,125 300,190" fill="url(#mR)"/>`;
    if (L) s += `<polygon points="28,17 78,48 78,142 28,173" fill="#050506"/><polygon points="28,173 78,142 62,142 8,173" fill="#3b3a37" opacity=".7"/><polyline points="28,173 28,17 78,48 78,142" fill="none" stroke="#5ff0e6" stroke-width="1.3" opacity=".8"/>`;
    if (R) s += `<polygon points="272,17 222,48 222,142 272,173" fill="#050506"/><polygon points="272,173 222,142 238,142 292,173" fill="#3b3a37" opacity=".7"/><polyline points="272,173 272,17 222,48 222,142" fill="none" stroke="#5ff0e6" stroke-width="1.3" opacity=".8"/>`;
    if (V) s += `<rect x="105" y="65" width="90" height="60" fill="#070708"/><polygon points="105,125 195,125 172,108 128,108" fill="#2a2927"/><rect x="128" y="82" width="44" height="26" fill="#020203"/>`;
    else s += `<rect x="105" y="65" width="90" height="60" fill="#444340"/><path d="M105,80 h90 M105,95 h90 M105,110 h90 M130,65 v15 M160,80 v15 M140,95 v15 M170,110 v15" stroke="#2c2b29" stroke-width="1.5"/>`;
    s += `<polyline points="105,65 105,125 195,125 195,65 105,65" fill="none" stroke="#5ff0e6" stroke-width="1" opacity=".35"/>`;
  }
  return s + `<rect width="300" height="190" fill="url(#fakkel)"/></svg>`;
}
function pijl(d, maat = 34, kleur = 'currentColor') {
  return `<svg viewBox="-20 -20 40 40" width="${maat}" height="${maat}" aria-hidden="true"><g transform="rotate(${Math.round(d)})"><path d="M0,-15 L10,-3 L4,-3 L4,15 L-4,15 L-4,-3 L-10,-3 Z" fill="${kleur}"/></g></svg>`;
}

// ---------- schuiven en zoomen (muis, vinger, knijpen) ----------
function maakZoombaar(svg) {
  const vb0 = svg.viewBox.baseVal, start = [vb0.x, vb0.y, vb0.width, vb0.height];
  let vb = start.slice();
  const zet = () => svg.setAttribute('viewBox', vb.map(n => n.toFixed(1)).join(' '));
  const naarKaart = (cx, cy) => { const r = svg.getBoundingClientRect(); const s = Math.max(vb[2] / r.width, vb[3] / r.height);
    const ox = (r.width * s - vb[2]) / 2, oy = (r.height * s - vb[3]) / 2; return [vb[0] + (cx - r.left) * s - ox, vb[1] + (cy - r.top) * s - oy, s]; };
  const zoom = (f, cx, cy) => { const [px, py] = naarKaart(cx, cy); const nw = Math.min(start[2] * 1.2, Math.max(start[2] / 8, vb[2] * f)); const g = nw / vb[2];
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
  return { reset() { vb = start.slice(); zet(); }, zoom(f) { const r = svg.getBoundingClientRect(); zoom(f, r.left + r.width / 2, r.top + r.height / 2); },
    get vb() { return vb; }, set vb(v) { vb = v; zet(); }, naarKaart };
}

// ---------- verbinding ----------
// Via een gratis publieke MQTT-broker (zelfde als de Sint-show). Met ?lokaal=1 alleen binnen deze browser (testen).
function maakNet(code, opts = {}) {
  const P = new URLSearchParams(location.search);
  const prefix = 'kronkels-dendar/' + code + '/';
  const luisteraars = [];
  let mq = null, bc = null; const statusFn = opts.status || (() => {});
  const lever = (t, raw) => { let m = null; try { m = raw && raw.length ? JSON.parse(String(raw)) : null; } catch (e) { return; }
    for (const [pat, fn] of luisteraars) { const r = t.match(pat); if (r) fn(m, r); } };
  const net = {
    on(pat, fn) { luisteraars.push([new RegExp('^' + pat.replace(/\+/g, '([^/]+)') + '$'), fn]); },
    stuur(t, m, behoud = true) {
      const s = m == null ? '' : JSON.stringify(m);
      if (bc) { const o = JSON.parse(localStorage.getItem('kd-lokaal') || '{}'); if (behoud) { if (s) o[t] = s; else delete o[t]; localStorage.setItem('kd-lokaal', JSON.stringify(o)); }
        bc.postMessage([t, s]); return; }
      if (mq && mq.connected) mq.publish(prefix + t, s, { retain: behoud, qos: 1 });
    },
  };
  if (P.get('lokaal')) {
    bc = new BroadcastChannel('kd-' + code); bc.onmessage = e => lever(e.data[0], e.data[1]);
    setTimeout(() => { const o = JSON.parse(localStorage.getItem('kd-lokaal') || '{}'); for (const t in o) lever(t, o[t]); statusFn(true); opts.verbonden && opts.verbonden(); });
    return net;
  }
  const url = P.get('mqtt') || 'wss://broker.hivemq.com:8884/mqtt';
  mq = mqtt.connect(url, { reconnectPeriod: 2000, connectTimeout: 8000, clean: true,
    will: opts.wil ? { topic: prefix + opts.wil, payload: '', retain: true, qos: 1 } : undefined });
  mq.on('connect', () => { mq.subscribe(prefix + '#', { qos: 1 }); statusFn(true); opts.verbonden && opts.verbonden(); });
  mq.on('close', () => statusFn(false)); mq.on('offline', () => statusFn(false));
  mq.on('message', (t, b) => { if (t.startsWith(prefix)) lever(t.slice(prefix.length), b); });
  return net;
}

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 20) || 'speler';
window.KD = { K, G, W, H, C, M, TOP, DX, DY, RICHTING, rng, afstand, hallen, startCel, esc, keuzes, stap, nieuweStaat, plekNaam, routeTekst, tekenKaart, tekenZicht, pijl, maakZoombaar, maakNet, slug, key, open, halVan, valOp };
})();
