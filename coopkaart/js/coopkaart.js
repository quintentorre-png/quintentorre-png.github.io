/* Co-opkaart: gedeelde code voor kaart, plugin en beheer.
   Data = data/initiatieven.json (maandelijkse basis) + wijzigingen uit het beheer (database). */
(function () {
  const CFG = window.COOPKAART_CONFIG, CATS = window.COOPKAART_CATS;

  const ICOON = {
    huis: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    bliksem: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    blad: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l7-7"/>',
    moersleutel: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    mensen: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M13 14.3c.9-.3 2.2-.3 3.5-.3 3.3 0 5.5 2.7 5.5 6"/>'
  };
  function icoonSvg(naam, kleur, maat) {
    return `<svg viewBox="0 0 24 24" width="${maat || 18}" height="${maat || 18}" fill="none" stroke="${kleur || '#fff'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICOON[naam] || ''}</svg>`;
  }
  // Extra iconen per soort initiatief
  Object.assign(ICOON, {
    boek: '<path d="M4 5c2.5-1.2 5-1.2 8 .5 3-1.7 5.5-1.7 8-.5v14c-2.5-1.2-5-1.2-8 .5-3-1.7-5.5-1.7-8-.5zM12 5.5v14"/>',
    kringloop: '<path d="M7 7.5l2.5-4h5L17 7.5M17 16.5l-2.5 4h-5L7 16.5M4 12l2.5-4.5M20 12l-2.5 4.5M9.5 3.5L7 7.5h4M14.5 20.5l2.5-4h-4"/>',
    zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    bord: '<circle cx="12" cy="13" r="6"/><path d="M3 4v6M5 4v6M3 7h2M4 10v10M20 4c-1.5 1.5-1.5 5 0 6.5V20"/>',
    tas: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    boom: '<path d="M12 21v-6M12 15c-4 0-6-2.5-6-5.5S8.5 3 12 3s6 3 6 6.5S16 15 12 15zM9.5 11.5L12 14l2.5-2.5"/>',
    kip: '<path d="M8 20h8M10 20l1-3M14 20l-1-3M6 10a6 6 0 0 0 12 1c1-.5 2-1.5 2-3h-3a4 4 0 0 0-7-2L7 4 6.5 7.5"/>',
    school: '<path d="M3 9l9-5 9 5-9 5zM7 11.5V16c3 2 7 2 10 0v-4.5M21 9v5"/>'
  });
  const SOORT_ICOON = [
    [/minibieb/i, 'boek'], [/compost|wormen/i, 'kringloop'], [/kringloop|tweedehands/i, 'kringloop'],
    [/zon-/i, 'zon'], [/energie/i, 'bliksem'], [/restaurant|maaltijd/i, 'bord'],
    [/uitgifte|voedselbank|hub|verbinding/i, 'tas'], [/voedselbos/i, 'boom'], [/kinderboerderij|stadsboerderij/i, 'kip'],
    [/schooltuin/i, 'school'], [/repair/i, 'moersleutel'], [/woon/i, 'huis']
  ];
  function icoonVoor(it) {
    for (const [re, ic] of SOORT_ICOON) if (re.test(it.soort || '')) return ic;
    return (CATS[it.categorie] || {}).icoon || 'mensen';
  }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function tint(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const t = f > 0 ? 255 : 0, a = Math.abs(f); r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
  // Mini-illustratie voor initiatieven zonder eigen foto: kleur van het thema, icoon van het soort, en per initiatief een eigen compositie
  const phCache = {};
  function placeholder(itOfCat) {
    const it = typeof itOfCat === 'string' ? { categorie: itOfCat, id: itOfCat, soort: '' } : itOfCat;
    const key = (it.id || '') + '|' + it.categorie + '|' + (it.soort || '');
    if (phCache[key]) return phCache[key];
    const c = CATS[it.categorie] || { kleur: '#777777' };
    const ic = icoonVoor(it), h = hash(it.id || it.naam || key), v = h % 4;
    const bg = tint(c.kleur, ((h >> 3) % 5 - 2) * 0.05), licht = tint(c.kleur, 0.82), donker = tint(c.kleur, -0.25);
    let deco = '';
    if (v === 0) { for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) deco += `<g transform="translate(${x * 48 + (y % 2 ? 24 : 0) - 10},${y * 52 - 6}) scale(1.1)" opacity=".15" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICOON[ic]}</g>`; }
    else if (v === 1) { for (let i = 0; i < 7; i++) deco += `<circle cx="${(h >> i) % 400}" cy="${(h >> (i + 5)) % 240}" r="${30 + ((h >> (i * 2)) % 60)}" fill="${i % 2 ? licht : donker}" opacity=".18"/>`; }
    else if (v === 2) { for (let i = -6; i < 14; i++) deco += `<rect x="${i * 34}" y="-40" width="14" height="340" fill="#fff" opacity=".08" transform="rotate(${20 + (h % 30)} 200 120)"/>`; }
    else { deco = `<circle cx="${60 + h % 280}" cy="${200 + (h >> 4) % 60}" r="170" fill="${licht}" opacity=".22"/><circle cx="${340 - h % 120}" cy="20" r="90" fill="${donker}" opacity=".25"/>`; }
    const cx = v === 3 ? 120 + (h >> 6) % 160 : 200, cy = 112;
    const label = String(it.soort || c.naam || '').slice(0, 34).replace(/[&<>"]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><rect width="400" height="240" fill="${bg}"/>${deco}<circle cx="${cx}" cy="${cy}" r="46" fill="#fff" opacity=".96"/><g transform="translate(${cx - 26},${cy - 26}) scale(2.17)" fill="none" stroke="${donker}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICOON[ic]}</g>${label ? `<text x="200" y="214" text-anchor="middle" font-family="IBM Plex Sans,Helvetica,Arial,sans-serif" font-size="15" letter-spacing="1.2" fill="#fff" opacity=".92">${label.toUpperCase()}</text>` : ''}</svg>`;
    return (phCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  }
  function foto(it) { return it.afbeelding || placeholder(it); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function veiligeUrl(u) { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https?:\/\/[^\s"<>]+$/i.test(u) ? u : ''; }

  // ---------------- data ----------------
  const Data = {
    basis: [], wijz: {}, items: [], versie: '', db: null, luisteraars: [], klaar: false,
    async laad() {
      const r = await fetch('data/initiatieven.json');
      const j = await r.json();
      this.basis = j.initiatieven; this.versie = j.versie; this.bronnen = j.bronnen || [];
      this.samen(); this.klaar = true;
      this.koppelDb();
      return this;
    },
    samen() {
      const uit = new Map(this.basis.map(i => [i.id, i]));
      for (const [id, w] of Object.entries(this.wijz)) {
        if (!w) continue;
        if (w.verwijderd) { uit.delete(id); continue; }
        const oud = uit.get(id) || {};
        const nieuw = Object.assign({}, oud, w.velden || {}, { id, gewijzigd: w.datum || '' });
        if (typeof nieuw.lat === 'number' && typeof nieuw.lng === 'number' && nieuw.naam) uit.set(id, nieuw);
      }
      this.items = [...uit.values()];
      this.luisteraars.forEach(f => f(this.items));
    },
    op(f) { this.luisteraars.push(f); if (this.klaar) f(this.items); },
    async koppelDb() {
      if (!window.claude || !window.claude.use) return;
      let db = null;
      try { db = await window.claude.use('db'); } catch (e) { db = null; }
      if (!db) return;
      this.db = db;
      db.collection('wijzigingen').onSnapshot(s => {
        const w = {}; s.docs.forEach(d => { w[d.id] = d.data(); });
        this.wijz = w; this.samen();
      }, e => console.warn('wijzigingen', e));
    },
    async insturen(soort, data) {
      if (!this.db) throw new Error('geen-db');
      return this.db.collection(soort).add(Object.assign({}, data, { datum: new Date().toISOString(), status: 'nieuw' }));
    }
  };

  let basiskaart = null;
  async function laadBasiskaart() {
    if (!basiskaart) basiskaart = fetch('data/basiskaart.json').then(r => r.json());
    return basiskaart;
  }

  // ---------------- modals ----------------
  function modal(html) {
    const m = document.createElement('div');
    m.className = 'modal aan';
    m.innerHTML = `<div class="doos"><button class="dicht" aria-label="Sluiten">×</button>${html}</div>`;
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.dicht')) m.remove(); });
    document.body.appendChild(m);
    return m;
  }
  function mailRegel() {
    return CFG.email ? ` Of mail naar <b>${esc(CFG.email)}</b>.` : '';
  }
  function toonInfo() {
    modal(`<h2>Hoe werkt de ${esc(CFG.naam)}?</h2>
      <p>De ${esc(CFG.naam)} laat zien wat er in jouw wijk gebeurt in de gemeenschapseconomie: wooncoöperaties, energie, voedselinitiatieven, buurtcompost, repaircafés, buurtplatforms en stadsdorpen. Alles op één kaart, voor heel Amsterdam.</p>
      <p>De kaart wordt gemaakt door <b>${esc(CFG.organisatie)}</b>, de vereniging voor de gemeenschapseconomie in Amsterdam. We halen de gegevens ${esc(CFG.updateRitme)} opnieuw op uit open bronnen, zoals de open data van de gemeente Amsterdam en de overzichten van netwerken als Repair Cafés Amsterdam en het Netwerk Amsterdamse Stadsdorpen. Daarna vullen we zelf aan en corrigeren we wat niet klopt.</p>
      <p>Elke organisatie mag de kaart gratis op de eigen website zetten. Zo kijken we allemaal naar dezelfde kaart, en wordt een aanmelding of correctie overal tegelijk zichtbaar.</p>
      <p><b>Mis je iets, of klopt er iets niet?</b> Gebruik de knop "Klopt er iets niet?" bij een initiatief, of meld een nieuw initiatief aan.${mailRegel()}</p>
      <p class="meta" style="color:var(--muted);font-size:13px">Laatst bijgewerkt: ${esc(Data.versie)}. Bronnen: ${esc((Data.bronnen || []).join(', '))}.</p>`);
  }
  function formulier(titel, intro, velden, soort, extra) {
    const m = modal(`<h2>${titel}</h2><p>${intro}</p><form>${velden}<div class="ok"></div><button class="knop" type="submit">Versturen</button></form>`);
    m.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, data = Object.assign({}, extra || {});
      f.querySelectorAll('[name]').forEach(x => data[x.name] = x.value.trim());
      const ok = f.querySelector('.ok');
      if (!data.naam && !data.bericht) { ok.innerHTML = '<div class="melding fout">Vul in ieder geval een naam of bericht in.</div>'; return; }
      f.querySelector('button[type=submit]').disabled = true;
      try { await Data.insturen(soort, data); ok.innerHTML = '<div class="melding">Dank je! We nemen dit mee in de volgende update.</div>'; f.querySelectorAll('[name]').forEach(x => x.value = ''); }
      catch (err) { ok.innerHTML = `<div class="melding fout">Versturen lukt hier nu niet.${mailRegel() || ' Probeer het later nog eens.'}</div>`; }
      f.querySelector('button[type=submit]').disabled = false;
    });
  }
  function aanmelden() {
    const opties = Object.entries(CATS).map(([k, c]) => `<option value="${k}">${esc(c.naam)}</option>`).join('');
    formulier('Initiatief aanmelden', 'Staat jouw initiatief, coöperatie of ophaalpunt er nog niet op? Laat het ons weten. We kijken ernaar en zetten het bij de volgende update op de kaart.',
      `<label class="v">Naam van het initiatief</label><input class="veld" name="naam">
       <label class="v">Thema</label><select class="veld" name="categorie">${opties}</select>
       <label class="v">Adres</label><input class="veld" name="adres" placeholder="Straat en huisnummer">
       <label class="v">Website</label><input class="veld" name="website">
       <label class="v">Wat doen jullie? (kort)</label><textarea class="veld" name="omschrijving"></textarea>
       <label class="v">Jouw e-mail (alleen voor vragen van ons)</label><input class="veld" name="contact" type="email">`, 'aanmeldingen');
  }
  function melden(it) {
    formulier('Klopt er iets niet?', `Over: <b>${esc(it.naam)}</b>. Wat moet er anders? Bijvoorbeeld een nieuw adres, een website, of het bestaat niet meer.`,
      `<label class="v">Wat klopt er niet?</label><textarea class="veld" name="bericht"></textarea>
       <label class="v">Jouw e-mail (niet verplicht)</label><input class="veld" name="contact" type="email">`, 'meldingen', { initiatief: it.id, initiatief_naam: it.naam });
  }

  // ---------------- kaart ----------------
  function maakKaart(el, opts) {
    opts = Object.assign({ compact: false, thema: null, wijk: null, lijst: true }, opts || {});
    const st = { aan: new Set(opts.thema && CATS[opts.thema] ? [opts.thema] : Object.keys(CATS)), zoek: '', wijk: opts.wijk || '', sel: null, toon: 60 };
    el.innerHTML = `<div class="ck${opts.compact ? ' compact' : ''}">
      <div class="ck-balk">
        <input class="ck-zoek" placeholder="Zoek op naam, soort of adres" aria-label="Zoeken">
        <select class="ck-wijk" aria-label="Stadsdeel"><option value="">Heel Amsterdam</option></select>
        <div class="ck-chips">${Object.entries(CATS).map(([k, c]) => `<button class="chip" data-c="${k}"><i style="background:${c.kleur}"></i>${esc(c.naam)} <em></em></button>`).join('')}</div>
      </div>
      <div class="ck-midden">
        <div class="ck-kaart"><div class="lf"></div><div class="ck-detail"></div></div>
        <div class="ck-lijst"></div>
      </div>
      <div class="ck-voet"><span class="tel"></span><span><button class="info">Hoe werkt de ${esc(CFG.naam)}?</button> · <button class="aanm">Initiatief aanmelden</button> · ${esc(CFG.naam)} van <b>${esc(CFG.organisatie)}</b></span></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const map = L.map($('.lf'), { zoomControl: true, attributionControl: true, minZoom: 10, maxZoom: CFG.ondergrond === 'tegels' ? 18 : 16, zoomSnap: 0.5 }).setView(CFG.centrum, CFG.zoom);
    map.attributionControl.setPrefix(false);
    if (CFG.ondergrond === 'tegels') {
      L.tileLayer(CFG.tegelUrl, { attribution: CFG.tegelBron, maxZoom: 19 }).addTo(map);
    } else {
      map.attributionControl.addAttribution('Ondergrond: Gemeente Amsterdam (open data)');
    }
    let wijkGrenzen = {};
    laadBasiskaart().then(g => {
      const laag = L.geoJSON(g, {
        style: () => CFG.ondergrond === 'tegels'
          ? { color: '#7a7466', weight: 1, fill: false, opacity: .5, dashArray: '3 4' }
          : { color: '#d6cfbf', weight: 1, fillColor: '#ede8dc', fillOpacity: 1 },
        interactive: false
      }).addTo(map);
      laag.eachLayer(l => {
        const n = l.feature.properties.naam; wijkGrenzen[n] = l.getBounds();
        if (CFG.ondergrond !== 'tegels') L.tooltip({ permanent: true, direction: 'center', className: 'wijklabel' }).setContent(n).setLatLng(l.getBounds().getCenter()).addTo(map);
        const o = document.createElement('option'); o.value = n; o.textContent = n; $('.ck-wijk').appendChild(o);
      });
      laag.bringToBack();
      if (st.wijk) { $('.ck-wijk').value = st.wijk; zoomWijk(); }
    });
    function zoomWijk() { const b = wijkGrenzen[st.wijk]; if (b) map.fitBounds(b, { padding: [10, 10] }); else map.setView(CFG.centrum, CFG.zoom); }

    const cluster = L.markerClusterGroup({
      showCoverageOnHover: false, maxClusterRadius: 42, spiderfyOnMaxZoom: true, disableClusteringAtZoom: 16,
      iconCreateFunction: c => { const n = c.getChildCount(), s = n < 10 ? 30 : n < 100 ? 36 : 44; return L.divIcon({ html: `<div class="cluster" style="width:${s}px;height:${s}px">${n}</div>`, className: '', iconSize: [s, s] }); }
    }).addTo(map);
    const icons = {};
    function icoon(cat, sel) {
      const k = cat + (sel ? 's' : '');
      if (!icons[k]) { const c = (CATS[cat] || {}).kleur || '#777', s = sel ? 22 : 15; icons[k] = L.divIcon({ className: '', iconSize: [s, s], html: `<span style="display:block;width:${s}px;height:${s}px;border-radius:50%;background:${c};border:2.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.18),0 1px 3px rgba(0,0,0,.2)"></span>` }); }
      return icons[k];
    }
    let markers = new Map(), zichtbaar = [];
    function past(it) {
      if (!st.aan.has(it.categorie)) return false;
      if (st.wijk && it.stadsdeel !== st.wijk) return false;
      if (st.zoek) { const t = (it.naam + ' ' + it.soort + ' ' + it.adres + ' ' + it.stadsdeel + ' ' + (it.omschrijving || '')).toLowerCase(); if (!st.zoek.split(/\s+/).every(w => t.includes(w))) return false; }
      return true;
    }
    function teken() {
      const items = Data.items;
      // tellers per thema
      el.querySelectorAll('.chip').forEach(b => {
        const c = b.dataset.c; b.classList.toggle('uit', !st.aan.has(c));
        b.querySelector('em').textContent = items.filter(i => i.categorie === c && (!st.wijk || i.stadsdeel === st.wijk)).length || '';
      });
      zichtbaar = items.filter(past);
      cluster.clearLayers(); markers = new Map();
      const lagen = zichtbaar.map(it => { const m = L.marker([it.lat, it.lng], { icon: icoon(it.categorie, st.sel === it.id), title: it.naam, keyboard: false }); m.on('click', () => kies(it.id, false)); markers.set(it.id, m); return m; });
      cluster.addLayers(lagen);
      lijst();
    }
    function lijst() {
      if (opts.compact || !opts.lijst) { $('.tel').textContent = `${zichtbaar.length} initiatieven · bijgewerkt ${Data.versie}`; return; }
      const b = map.getBounds();
      const inBeeld = zichtbaar.filter(i => b.contains([i.lat, i.lng])).sort((a, c) => a.naam.localeCompare(c.naam, 'nl'));
      $('.tel').textContent = `${inBeeld.length} in beeld · ${zichtbaar.length} gevonden · bijgewerkt ${Data.versie}`;
      const l = $('.ck-lijst');
      l.innerHTML = inBeeld.slice(0, st.toon).map(i => `<div class="ck-item${st.sel === i.id ? ' sel' : ''}" data-id="${esc(i.id)}"><img src="${esc(foto(i))}" alt="" loading="lazy"><div><b>${esc(i.naam)}</b><span>${esc(i.soort)} · ${esc(i.stadsdeel)}</span></div></div>`).join('')
        + (inBeeld.length > st.toon ? `<div class="ck-meer"><button class="knop licht klein">Toon meer (${inBeeld.length - st.toon})</button></div>` : '')
        + (!inBeeld.length ? `<div class="ck-item"><span>Niets in beeld. Zoom uit, kies een ander thema of <a href="#" class="aanm2">meld een initiatief aan</a>.</span></div>` : '');
    }
    function kies(id, vlieg) {
      st.sel = id; const it = Data.items.find(i => i.id === id); const d = $('.ck-detail');
      markers.forEach((m, k) => m.setIcon(icoon(Data.items.find(i => i.id === k)?.categorie, k === id)));
      if (!it) { d.classList.remove('aan'); return; }
      const c = CATS[it.categorie] || {}; const web = veiligeUrl(it.website);
      d.innerHTML = `<button class="dicht" aria-label="Sluiten">×</button><img class="foto" src="${esc(foto(it))}" alt="">
        <div class="in"><span class="tag" style="background:${c.kleur}">${esc(c.naam)}</span>
        <h3>${esc(it.naam)}</h3><div class="meta">${esc(it.soort)}</div>
        ${it.omschrijving ? `<p>${esc(it.omschrijving)}</p>` : ''}
        <p class="meta">${esc(it.adres || '')}${it.adres ? '<br>' : ''}${esc(it.stadsdeel)}${it.precisie && it.precisie !== 'adres' ? ' · locatie bij benadering' : ''}</p>
        <div class="acties">${web ? `<a class="knop klein" href="${esc(web)}" target="_blank" rel="noopener">Website</a>` : ''}<button class="knop licht klein meld">Klopt er iets niet?</button></div>
        <div class="klein">Bron: ${esc(it.bron || CFG.organisatie)} · bijgewerkt ${esc((it.gewijzigd || it.bijgewerkt || Data.versie).slice(0, 10))}</div></div>`;
      d.classList.add('aan');
      d.querySelector('.dicht').onclick = () => { st.sel = null; d.classList.remove('aan'); markers.forEach((m, k) => m.setIcon(icoon(Data.items.find(i => i.id === k)?.categorie, false))); lijst(); };
      d.querySelector('.meld').onclick = () => melden(it);
      if (vlieg) { const m = markers.get(id); if (m) cluster.zoomToShowLayer(m, () => map.panTo([it.lat, it.lng])); else map.setView([it.lat, it.lng], 15); }
      lijst();
    }
    // bediening
    el.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      const c = b.dataset.c, alle = Object.keys(CATS);
      if (st.aan.size === alle.length) st.aan = new Set([c]);
      else if (st.aan.has(c)) { st.aan.delete(c); if (!st.aan.size) st.aan = new Set(alle); }
      else st.aan.add(c);
      st.toon = 60; teken();
    });
    let t; $('.ck-zoek').oninput = e => { clearTimeout(t); t = setTimeout(() => { st.zoek = e.target.value.trim().toLowerCase(); st.toon = 60; teken(); }, 200); };
    $('.ck-wijk').onchange = e => { st.wijk = e.target.value; zoomWijk(); teken(); };
    $('.ck-lijst').onclick = e => {
      if (e.target.closest('.ck-meer')) { st.toon += 60; lijst(); return; }
      if (e.target.closest('.aanm2')) { e.preventDefault(); aanmelden(); return; }
      const r = e.target.closest('.ck-item[data-id]'); if (r) kies(r.dataset.id, true);
    };
    $('.info').onclick = toonInfo; $('.aanm').onclick = aanmelden;
    map.on('moveend', () => lijst());
    Data.op(() => teken());
    setTimeout(() => map.invalidateSize(), 200);
    return { map, zet(o) { if (o.thema !== undefined) st.aan = new Set(o.thema && CATS[o.thema] ? [o.thema] : Object.keys(CATS)); if (o.wijk !== undefined) { st.wijk = o.wijk; $('.ck-wijk').value = o.wijk; zoomWijk(); } teken(); }, kies };
  }

  window.Coopkaart = { Data, maakKaart, placeholder, foto, esc, icoonSvg, toonInfo, aanmelden, laadBasiskaart, veiligeUrl };
})();
