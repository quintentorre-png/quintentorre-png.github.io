{
const B = window.BASIS;
let H = window.HINTS || null;
const app = document.getElementById('app');
const zoom = document.getElementById('zoom');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'kp26-hints';
let seen = {};
try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { seen = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} };
const nums = Array.from({length: 32}, (_, i) => i + 1);
const kleur = {opgelost: 'var(--green)', deels: 'var(--gold)', voorlopig: 'var(--gold)'};
const label = {opgelost: 'Opgelost', deels: 'Deels opgelost', voorlopig: 'Voorlopig'};
const prof = 'Professor Hilde Sleutel';

const praat = [
  'Elk raadsel heeft een oplossing, beste puzzelaar. Soms moet je alleen even een kopje thee zetten.',
  'Een echte puzzelaar vraagt pas om hulp als het écht niet meer gaat. Maar daarvoor zijn mijn hintkaartjes er natuurlijk wel.',
  'Kijk nog eens naar de woordkeuze. Bij de AIVD staat er nooit iets zomaar.',
  'Hmm, interessant. Ik zie al een spoor... jij ook?',
  'Een goede hint is als een lantaarn in de mist: hij wijst de weg, maar lopen doe je zelf.'
];


// ---- "Opgelost!"-animatie met eigen jingle ----
const FAAL_LIVE = false;
let geluid = {};
function speel(naam) {
  try {
    const g = geluid[naam] = geluid[naam] || new Audio('img/opgelost/' + naam + '.mp3');
    g.currentTime = 0;
    const p = g.play(); if (p) p.catch(() => {});
  } catch (e) {}
}
function feest(i, faal) {
  const red = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ov = document.createElement('div');
  ov.className = 'feest' + (faal ? ' faal' : '');
  const fotos = faal ? [1, 2, 5, 6] : [1, 2, 3, 4];
  ov.innerHTML = `${fotos.map((n, k) => `<img class="f f${k + 1}" src="img/opgelost/${n}.jpg" alt="">`).join('')}
    <div class="flits"></div>
    <div class="stempel"><span>${faal ? 'Helaas...' : 'Opgelost!'}</span></div>
    <p class="weg">Klik om verder te puzzelen</p>`;
  document.body.appendChild(ov);
  if (red) ov.classList.add('stil');
  requestAnimationFrame(() => ov.classList.add('go'));
  const naam = faal ? 'faal' : 'opgelost';
  speel(naam);
  const sluit = () => { ov.remove(); try { geluid[naam].pause(); } catch (e) {} document.removeEventListener('keydown', esc2); };
  const esc2 = e => { if (e.key === 'Escape' || e.key === 'Enter') sluit(); };
  ov.onclick = sluit; document.addEventListener('keydown', esc2);
}
window.feest = feest;

function overzicht() {
  const n = Object.keys(H).length;
  const heel = Object.values(H).filter(h => h.status === 'opgelost').length;
  const gezien = Object.values(seen).reduce((a, b) => a + b, 0);
  app.innerHTML = `
  <header class="hero">
    <img class="bg" src="img/art/studeerkamer.png" alt="">
    <div class="in">
      <img class="prof px" src="img/art/oma.png" alt="${prof} met een vergrootglas">
      <div>
        <h1>Het kerstpuzzel-hintboek</h1>
        <p>AIVD-kerstpuzzel 2026, opgave 1 tot en met 32</p>
        <div class="bubble"><b>${prof}:</b> Welkom in mijn studeerkamer! Kies een raadsel. Per raadsel heb ik vijf hintkaartjes, en het laatste verklapt eigenlijk alles. Geen muntjes nodig, alleen een beetje zelfbeheersing.</div>
      </div>
    </div>
  </header>
  <main class="wrap">
    <div class="stats">
      <span><strong>${n}</strong> van 32 raadsels met hints</span>
      <span><strong>${heel}</strong> helemaal gekraakt</span>
      <span><strong>${gezien}</strong> hintkaartjes door jou geopend</span>
    </div>
    <div class="legend">
      <span style="--c:var(--green)">opgelost</span>
      <span style="--c:var(--gold)">deels opgelost</span>
      <span style="--c:#9b8a74">nog niet gekraakt (nog geen hints)</span>
    </div>
    <div class="grid">${nums.map(tegel).join('')}</div>
    <footer>Hints worden bijgewerkt zodra er nieuwe antwoorden zijn. Spelregel van de AIVD: deel geen antwoorden of duidelijke hints openbaar vóór 13 januari 2027.</footer>
  </main>`;
  app.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { location.hash = 'opgave-' + b.dataset.n; }));
  document.title = 'Kerstpuzzel 2026 hintboek';
}

function tegel(i) {
  const h = H[i], b = B[i];
  const open = seen[i] || 0;
  if (!h) return `<button class="card open" data-n="${i}" aria-label="Opgave ${i}, nog niet gekraakt">
      <span class="no">${i}</span><span class="t">${esc(b.titel)}</span><span class="st">nog niet gekraakt</span></button>`;
  return `<button class="card" data-n="${i}" aria-label="Opgave ${i}, ${label[h.status]}">
      <span class="seal" style="--c:${kleur[h.status]}">${h.status === 'opgelost' ? '✓' : '½'}</span>
      <span class="no">${i}</span><span class="t">${esc(b.titel)}</span>
      <span class="st"><span class="pips">${[0,1,2,3,4].map(k => `<i class="${k < open ? 'on' : ''}"></i>`).join('')}</span> ${open}/5</span></button>`;
}

function opgave(i) {
  const h = H[i], b = B[i];
  const vraag = h ? h.vraag : "";
  app.innerHTML = `
  <div class="top"><div class="wrap">
    <button id="terug">← Overzicht</button>
    <h2>Opgave ${i}</h2>
    <div class="nav"><button id="vorige" aria-label="Vorige opgave" ${i <= 1 ? 'disabled' : ''}>‹</button><button id="volgende" aria-label="Volgende opgave" ${i >= 32 ? 'disabled' : ''}>›</button></div>
  </div></div>
  <main class="wrap puz">
    <section class="sheet">
      <div class="meta">${esc(b.titel)} · ${esc(b.punten)} punt(en)${h ? ' · ' + label[h.status] : ''}</div>
      <div class="q">${esc(vraag)}</div>
      <div class="imgs">${b.afbeeldingen.map(f => `<img src="img/opgaven/${esc(f)}" alt="Puzzelpagina ${esc(f)}" loading="lazy">`).join('')}</div>
    </section>
    <aside class="side" id="side"></aside>
  </main>`;
  app.querySelector('#terug').onclick = () => { location.hash = ''; };
  app.querySelector('#vorige').onclick = () => { location.hash = 'opgave-' + (i - 1); };
  app.querySelector('#volgende').onclick = () => { location.hash = 'opgave-' + (i + 1); };
  app.querySelectorAll('.imgs img').forEach(im => im.onclick = () => { zoom.querySelector('img').src = im.src; zoom.classList.add('on'); });
  zijkant(i);
  document.title = `Opgave ${i} · Kerstpuzzel 2026 hintboek`;
  window.scrollTo(0, 0);
}

function zijkant(i, vraagSuper) {
  const h = H[i], side = document.getElementById('side');
  if (!h) {
    side.innerHTML = `<div class="coach"><img class="px" src="img/art/oma2.png" alt="${prof}">
      <div class="bubble locked"><b>${prof}:</b> Dit raadsel heb ik zelf nog niet gekraakt! Zodra ik het antwoord heb, leg ik hier mijn hintkaartjes neer.</div></div>`;
    return;
  }
  const open = seen[i] || 0;
  const zin = open >= 5 ? 'Zo, nu weet je alles. Een echte detective legt natuurlijk nog wel even uit waaróm het klopt.'
    : open === 0 ? praat[i % praat.length]
    : open === 4 ? 'Nog één kaartje over... maar dat verklapt het antwoord. Weet je het zeker?'
    : 'Komt het al een beetje? Er liggen nog ' + (5 - open) + ' kaartjes.';
  side.innerHTML = `
    <div class="coach"><img class="px" src="img/art/oma2.png" alt="${prof}"><div class="bubble"><b>${prof}:</b> ${esc(zin)}</div></div>
    ${h.open ? `<div class="note">${h.status === 'deels' ? 'Deels opgelost: ' : 'Let op: '}${esc(h.open)}</div>` : ''}
    ${h.extra ? `<a class="note" style="display:block;color:inherit" href="${esc(h.extra.url)}">${esc(h.extra.tekst)} →</a>` : ''}
    <div class="hints">${h.hints.map((t, k) => kaart(i, t, k, open, vraagSuper)).join('')}</div>
    <button class="opl" id="opl">Ik heb hem opgelost!</button>
    ${open ? '<button class="reset" id="reset">Kaartjes weer dichtdoen</button>' : ''}`;
  side.querySelector('#opl').onclick = () => feest(i);
  side.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => {
    const k = +btn.dataset.k;
    if (k !== open) return;
    if (k === 4 && !vraagSuper) return zijkant(i, true);
    seen[i] = k + 1; save(); zijkant(i);
  });
  const ja = side.querySelector('#ja'), nee = side.querySelector('#nee');
  if (ja) { ja.onclick = () => { seen[i] = 5; save(); zijkant(i); feest(i, FAAL_LIVE); }; nee.onclick = () => zijkant(i); ja.focus(); }
  const r = side.querySelector('#reset');
  if (r) r.onclick = () => { seen[i] = 0; save(); zijkant(i); };
}

function kaart(i, tekst, k, open, vraagSuper) {
  const sup = k === 4;
  const naam = sup ? 'Superhint' : 'Hint ' + (k + 1);
  const cls = 'hint' + (sup ? ' super' : '');
  if (k < open) return `<div class="${cls}"><button disabled style="filter:none;cursor:default"><span class="ico">${sup ? '★' : k + 1}</span><span class="lab">${naam}</span></button><div class="body">${esc(tekst)}</div></div>`;
  if (sup && k === open && vraagSuper) return `<div class="${cls}"><div class="confirm"><span>De superhint geeft het antwoord vrijwel helemaal weg. Toch openen?</span>
      <div><button class="go" id="ja">Ja, verklap het maar</button><button id="nee">Nee, ik puzzel nog even</button></div></div></div>`;
  return `<div class="${cls}"><button data-k="${k}" ${k === open ? '' : 'disabled'}><span class="ico">${sup ? '★' : k + 1}</span><span class="lab">${naam}</span><span>${k === open ? 'Openen' : 'op slot'}</span></button></div>`;
}

zoom.onclick = () => zoom.classList.remove('on');
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (zoom.classList.contains('on')) zoom.classList.remove('on'); else if (location.hash) location.hash = ''; }
  const m = location.hash.match(/^#opgave-(\d+)$/);
  if (m && !zoom.classList.contains('on')) {
    const i = +m[1];
    if (e.key === 'ArrowLeft' && i > 1) location.hash = 'opgave-' + (i - 1);
    if (e.key === 'ArrowRight' && i < 32) location.hash = 'opgave-' + (i + 1);
  }
});
function route() {
  const m = location.hash.match(/^#opgave-(\d+)$/);
  const i = m ? +m[1] : 0;
  if (i >= 1 && i <= 32) opgave(i); else overzicht();
}
async function ontsleutel(pw) {
  const E = window.HINTS_ENC, u = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: u(E.salt), iterations: 200000, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: u(E.iv)}, key, u(E.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
function slot(fout) {
  app.innerHTML = `
  <header class="hero">
    <img class="bg" src="img/art/studeerkamer.png" alt="">
    <div class="in">
      <img class="prof px" src="img/art/oma.png" alt="${prof} met een vergrootglas">
      <div>
        <h1>Het kerstpuzzel-hintboek</h1>
        <div class="bubble"><b>${prof}:</b> ${fout ? 'Hmm, dat is niet het juiste wachtwoord. Probeer het nog eens.' : 'Ah, een bezoeker! Mijn hintboek zit op slot. Wat is het wachtwoord?'}
          <form id="pwf" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <input id="pw" type="password" autocomplete="current-password" aria-label="Wachtwoord" style="font:16px Kalam,cursive;padding:8px 12px;min-height:44px;border:2px solid var(--wood);border-radius:8px;background:var(--paper2);color:var(--ink);flex:1">
            <button style="min-height:44px;padding:6px 16px;border-radius:8px;border:2px solid var(--wood);background:var(--red);color:#fff">Open het boek</button>
          </form>
        </div>
      </div>
    </div>
  </header>`;
  const f = app.querySelector('#pwf'), inp = app.querySelector('#pw');
  inp.focus();
  f.onsubmit = async e => {
    e.preventDefault();
    try { H = await ontsleutel(inp.value); try { localStorage.setItem('kp26-pw', inp.value); } catch (x) {} start(); }
    catch (x) { slot(true); }
  };
}
async function start() {
  if (!H) {
    let pw = null;
    try { pw = localStorage.getItem('kp26-pw'); } catch (e) {}
    if (pw) { try { H = await ontsleutel(pw); } catch (e) { H = null; } }
    if (!H) return slot(false);
  }
  window.addEventListener('hashchange', route);
  route();
}
start();
}
