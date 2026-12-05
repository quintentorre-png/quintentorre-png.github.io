/* jopie-link.js — koppelt de laptop (spelscherm) aan Jopie's telefoon via een QR-code.
   Twee kanalen tegelijk, voor zekerheid: PeerJS (WebRTC, direct en snel) en MQTT (via een publieke broker).
   Berichten gaan over beide; dubbele worden weggefilterd.

   Laptop:
     const link = JopieLink.host({ onMessage(m){}, onStatus(s){} });   // s: 'wacht' | 'verbonden' | 'weg'
     link.qrCanvas(300)  -> <canvas> met QR naar de telefoonpagina
     link.url            -> de link achter de QR
     link.setMode('tekst', {tekst}) | ('code', {hint, lengte}) | ('keuze', {knoppen:[...]}) | ('naai', {})
     link.melding('Fout! Probeer opnieuw')   korte melding op de telefoon
     link.tril(200)                          telefoon laten trillen (ms)
   Telefoon stuurt: {t:'code', v:'14122024'} {t:'knop', i:0} {t:'stuur', v:-1..1} {t:'voet', v:true|false}
*/
(function () {
  const CFG = {
    phoneUrl: 'https://quintentorre-png.github.io/sint-controller/',
    prefix: 'sintjopie-',
    mqttUrl: 'wss://broker.hivemq.com:8884/mqtt',
    peer: {}                       // leeg = gratis PeerJS-cloudserver
  };
  window.JOPIE_LINK_CFG = CFG;

  function makeKey() {
    let k = null;
    try { k = localStorage.getItem('jopieLinkKey'); } catch (e) {}
    if (!k) {
      const a = 'abcdefghjkmnpqrstuvwxyz23456789'; k = '';
      for (let i = 0; i < 8; i++) k += a[Math.floor(Math.random() * a.length)];
      try { localStorage.setItem('jopieLinkKey', k); } catch (e) {}
    }
    return k;
  }

  function host(opts = {}) {
    // sleutel net zo schoonmaken als de telefoon dat doet (alleen a-z en 0-9), anders praten ze langs elkaar heen:
    // 'jopie-gzw42' wordt op de telefoon 'jopiegzw42'. Daarom hier ook.
    const key = String(opts.key || makeKey()).toLowerCase().replace(/[^a-z0-9]/g, '');
    const topicIn = CFG.prefix + key + '/naar-laptop', topicOut = CFG.prefix + key + '/naar-tel';
    let mode = { t: 'mode', mode: 'tekst', data: { tekst: 'Verbonden! Even wachten...' } };
    let conns = [], mq = null, status = 'wacht', lastSeen = 0, peer = null;
    const seen = new Set(), seenQ = [], lastIdByType = {};

    const setStatus = s => { if (s !== status) { status = s; opts.onStatus && opts.onStatus(s); } };
    function recv(raw) {
      let m; try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
      if (!m || !m.t) return;
      lastSeen = Date.now(); setStatus('verbonden');
      if (m.id) {
        if (seen.has(m.id)) return;
        seen.add(m.id); seenQ.push(m.id); if (seenQ.length > 400) seen.delete(seenQ.shift());
        // voor continue waarden: een ouder bericht dat later binnenkomt negeren
        if ((m.t === 'stuur' || m.t === 'voet') && m.n !== undefined) {
          const k = m.s + m.t; if (lastIdByType[k] !== undefined && m.n <= lastIdByType[k]) return; lastIdByType[k] = m.n;
        }
      }
      if (m.t === 'hallo') { send(mode); return; }
      if (m.t === 'ping') return;
      opts.onMessage && opts.onMessage(m);
    }
    function send(obj) {
      const s = JSON.stringify(obj);
      conns.forEach(c => { try { if (c.open) c.send(s); } catch (e) {} });
      if (mq && mq.connected) mq.publish(topicOut, s, { retain: obj.t === 'mode', qos: 0 });
    }

    function startPeer() {
      if (!window.Peer) return;
      try { peer && peer.destroy(); } catch (e) {}
      peer = new Peer(CFG.prefix + key, CFG.peer);
      peer.on('connection', c => {
        c.on('open', () => { conns.push(c); c.send(JSON.stringify(mode)); });
        c.on('data', recv);
        c.on('close', () => { conns = conns.filter(x => x !== c); });
        c.on('error', () => { conns = conns.filter(x => x !== c); });
      });
      peer.on('disconnected', () => { setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
      peer.on('error', e => {
        // id nog bezet door een oude sessie (herladen pagina) of netwerk weg: even later opnieuw
        if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) setTimeout(startPeer, 3000);
      });
    }
    function startMqtt() {
      if (!window.mqtt) return;
      mq = mqtt.connect(CFG.mqttUrl, { reconnectPeriod: 2000, connectTimeout: 8000, clean: true });
      mq.on('connect', () => { mq.subscribe(topicIn); mq.publish(topicOut, JSON.stringify(mode), { retain: true }); });
      mq.on('message', (tp, buf) => recv(buf.toString()));
    }
    startPeer(); startMqtt();
    setInterval(() => { if (status === 'verbonden' && Date.now() - lastSeen > 7000) setStatus('weg'); }, 1000);

    const url = CFG.phoneUrl + '?k=' + key;
    return {
      key, url,
      get status() { return status; },
      setMode(m, data = {}) { mode = { t: 'mode', mode: m, data }; send(mode); },
      melding(tekst) { send({ t: 'melding', tekst }); },
      tril(ms = 150) { send({ t: 'tril', ms }); },
      send,
      qrCanvas(px = 300) {
        const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
        const n = qr.getModuleCount(), q = 4, cell = Math.max(1, Math.floor(px / (n + q * 2)));
        const c = document.createElement('canvas'); c.width = c.height = cell * (n + q * 2);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + q) * cell, (y + q) * cell, cell, cell);
        c.style.imageRendering = 'pixelated';
        return c;
      }
    };
  }
  window.JopieLink = { host, CFG };
})();
