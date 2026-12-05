/* decor.js — getekende (procedurele) pixel-decors in de stijl van de show.
   Worden gebruikt zolang de art-thread geen eigen achtergrond levert (art/film/*.png). */
(function () {
  const D = window.DECOR = {};
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  D.lights = []; // lichtpunten voor de gloed: {x,y,r,c,p}

  D.sky = function (w = 960, h = 270, seed = 3) {
    const [c, x] = cnv(w, h), r = rnd(seed);
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#060b22'); gr.addColorStop(.45, '#11204a'); gr.addColorStop(.8, '#2b3466'); gr.addColorStop(1, '#4a3f6b');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w * .35; i++) { const a = r(); x.fillStyle = `rgba(255,255,${200 + r() * 55 | 0},${.25 + a * .7})`; x.fillRect(r() * w | 0, r() * h * .65 | 0, a > .93 ? 2 : 1, a > .93 ? 2 : 1); }
    // maan
    const mx = w * .78 | 0, my = 46;
    const mg = x.createRadialGradient(mx, my, 4, mx, my, 70); mg.addColorStop(0, 'rgba(255,245,220,.35)'); mg.addColorStop(1, 'rgba(255,245,220,0)');
    x.fillStyle = mg; x.fillRect(mx - 80, my - 80, 160, 160);
    x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(mx, my, 13, 0, 7); x.fill();
    x.fillStyle = '#e8dcb8'; x.fillRect(mx - 5, my - 3, 3, 3); x.fillRect(mx + 3, my + 4, 4, 3);
    // wolkenslierten
    x.fillStyle = 'rgba(160,170,220,.08)';
    for (let i = 0; i < 9; i++) { const cy = 40 + r() * 120, cx = r() * w; for (let j = 0; j < 30; j++) x.fillRect(cx + j * 6, cy + Math.sin(j * .5) * 3, 10, 3); }
    return c;
  };

  // huizenrij-silhouet met verlichte ramen
  D.town = function (w, h, base, opt = {}) {
    const [c, x] = cnv(w, h), r = rnd(opt.seed || 7);
    const col = opt.col || '#141a33', roof = opt.roof || '#1b2244', snow = opt.snow || '#c9d3ef';
    let px = -10;
    while (px < w) {
      const bw = 18 + r() * 26 | 0, bh = (opt.min || 16) + r() * (opt.var || 22) | 0, top = base - bh;
      x.fillStyle = col; x.fillRect(px, top, bw, h - top);
      // zadeldak
      const rh = bw * .55 | 0;
      x.fillStyle = roof; for (let i = 0; i < rh; i++) x.fillRect(px + i * bw / (2 * rh), top - i, bw - i * bw / rh, 1);
      x.fillStyle = snow; for (let i = 0; i < rh; i++) { x.fillRect(px + i * bw / (2 * rh) - 1, top - i - 1, 2, 1); x.fillRect(px + bw - i * bw / (2 * rh) - 1, top - i - 1, 2, 1); }
      if (r() < .4) { x.fillStyle = col; x.fillRect(px + bw * .7, top - rh * .8, 3, 6); x.fillStyle = snow; x.fillRect(px + bw * .7, top - rh * .8 - 1, 3, 1); }
      // ramen
      for (let wy = top + 4; wy < base - 4; wy += 8) for (let wx = px + 3; wx < px + bw - 4; wx += 7) {
        if (r() < (opt.lit || .35)) { const warm = r() < .85; x.fillStyle = warm ? '#ffc86a' : '#9fd0ff'; x.fillRect(wx, wy, 3, 4); if (opt.glow !== false) D.lights.push({ x: wx + 1.5, y: wy + 2, r: 6, c: warm ? '255,190,100' : '160,200,255', layer: opt.layer }); }
        else { x.fillStyle = '#0c1026'; x.fillRect(wx, wy, 3, 4); }
      }
      px += bw + (r() * 3 | 0);
    }
    x.fillStyle = snow; x.fillRect(0, base, w, 2);
    x.fillStyle = col; x.fillRect(0, base + 2, w, h);
    return c;
  };

  D.churchAndTower = function (x, bx, base, col) {
    x.fillStyle = col;
    // kerk met spits
    x.fillRect(bx, base - 26, 34, 26); x.fillRect(bx + 26, base - 48, 10, 48);
    for (let i = 0; i < 22; i++) x.fillRect(bx + 31 - i * .22, base - 48 - i, Math.max(1, 10 - i * .45), 1);
    x.fillStyle = '#ffd27a'; x.fillRect(bx + 30, base - 40, 2, 3); x.fillRect(bx + 6, base - 18, 2, 5); x.fillRect(bx + 14, base - 18, 2, 5);
  };
  D.watertoren = function (x, bx, base, col, light) {
    x.fillStyle = col;
    x.fillRect(bx + 4, base - 70, 10, 70);       // schacht
    x.fillRect(bx - 2, base - 88, 22, 18);       // reservoir
    x.fillRect(bx, base - 92, 18, 4); x.fillRect(bx + 4, base - 96, 10, 4); x.fillRect(bx + 8, base - 100, 2, 4);
    x.fillStyle = '#c9d3ef'; x.fillRect(bx, base - 93, 18, 1); x.fillRect(bx + 4, base - 97, 10, 1);
    x.fillStyle = light || '#ffcf7a'; for (let i = 0; i < 4; i++) x.fillRect(bx + i * 5, base - 80, 2, 3);
    x.fillRect(bx + 8, base - 50, 2, 3); x.fillRect(bx + 8, base - 30, 2, 3);
    D.lights.push({ x: bx + 9, y: base - 79, r: 14, c: '255,200,110', layer: 'far' });
  };
  D.water = function (w, h, top) {
    const [c, x] = cnv(w, h), r = rnd(11);
    const gr = x.createLinearGradient(0, top, 0, h); gr.addColorStop(0, '#1e2a55'); gr.addColorStop(1, '#0a1030');
    x.fillStyle = gr; x.fillRect(0, top, w, h - top);
    for (let i = 0; i < w * .5; i++) { x.fillStyle = `rgba(255,210,140,${r() * .35})`; x.fillRect(r() * w | 0, top + 2 + r() * (h - top) | 0, 3 + r() * 8 | 0, 1); }
    for (let i = 0; i < w * .3; i++) { x.fillStyle = `rgba(190,210,255,${r() * .2})`; x.fillRect(r() * w | 0, top + 2 + r() * (h - top) | 0, 4 + r() * 10 | 0, 1); }
    return c;
  };
  D.studios = function (w, h, base) {
    const [c, x] = cnv(w, h), r = rnd(23);
    // grote hallen
    const halls = [[60, 70, 54], [150, 90, 70], [260, 70, 60], [360, 110, 50], [500, 80, 64], [610, 100, 56]];
    halls.forEach(([hx, hw, hh]) => {
      x.fillStyle = '#161b36'; x.fillRect(hx, base - hh, hw, hh);
      x.fillStyle = '#1e2548'; for (let i = 0; i < 10; i++) x.fillRect(hx + i, base - hh - i * .6, hw - i * 2, 1);
      x.fillStyle = '#c9d3ef'; x.fillRect(hx, base - hh - 1, hw, 1);
      for (let i = 0; i < hw / 10; i++) { x.fillStyle = r() < .5 ? '#ff8ad8' : '#7ad8ff'; if (r() < .45) { x.fillRect(hx + 4 + i * 10, base - hh + 10, 5, 2); D.lights.push({ x: hx + 6 + i * 10, y: base - hh + 11, r: 7, c: x.fillStyle === '#ff8ad8' ? '255,120,220' : '120,210,255', layer: 'mid' }); } }
      x.fillStyle = '#0d1126'; x.fillRect(hx + hw * .4, base - 16, hw * .2, 16);
    });
    x.fillStyle = '#c9d3ef'; x.fillRect(0, base, w, 2); x.fillStyle = '#141a33'; x.fillRect(0, base + 2, w, h);
    return c;
  };
  D.binding = function (x, bx, base) {
    x.fillStyle = '#231a2e'; x.fillRect(bx, base - 44, 80, 44);
    x.fillStyle = '#2d2140'; for (let i = 0; i < 14; i++) x.fillRect(bx - 2 + i * 3, base - 44 - i, 84 - i * 6, 1);
    x.fillStyle = '#d8def5'; for (let i = 0; i < 14; i++) x.fillRect(bx - 2 + i * 3, base - 45 - i, 3, 1);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) { x.fillStyle = '#ffcf7a'; x.fillRect(bx + 6 + i * 12, base - 36 + row * 16, 8, 10); x.fillStyle = '#e0a050'; x.fillRect(bx + 9 + i * 12, base - 36 + row * 16, 1, 10); D.lights.push({ x: bx + 10 + i * 12, y: base - 31 + row * 16, r: 12, c: '255,195,110', layer: 'binding' }); }
    x.fillStyle = '#ffcf7a'; x.fillRect(bx + 34, base - 10, 12, 10);
  };
  D.roofsNear = function (w, h, base, seed) {
    const [c, x] = cnv(w, h), r = rnd(seed || 41); let px = -20;
    while (px < w) {
      const bw = 60 + r() * 50 | 0, top = base - (r() * 20 | 0);
      const rh = bw * .45 | 0;
      for (let i = 0; i < rh; i++) { x.fillStyle = i % 3 === 0 ? '#1a1630' : '#231d3d'; x.fillRect(px + i, top - i, bw - i * 2, 1); }
      x.fillStyle = '#e6ecff'; for (let i = 0; i < rh; i++) { x.fillRect(px + i - 1, top - i - 2, 3, 2); x.fillRect(px + bw - i - 2, top - i - 2, 3, 2); }
      x.fillStyle = '#dfe6fb'; x.fillRect(px + 10, top - rh * .5, bw - 20, 3);
      x.fillStyle = '#2a1f2e'; x.fillRect(px + bw * .3, top - rh * .7 - 10, 6, 12); x.fillStyle = '#e6ecff'; x.fillRect(px + bw * .3 - 1, top - rh * .7 - 11, 8, 2);
      x.fillStyle = '#2a2140'; x.fillRect(px, top, bw, h - top);
      if (r() < .7) { x.fillStyle = '#ffc86a'; x.fillRect(px + bw * .5 - 4, top + 8, 8, 9); D.lights.push({ x: px + bw * .5, y: top + 12, r: 14, c: '255,190,100', layer: 'near' }); }
      px += bw + 4;
    }
    return c;
  };
  // sneeuwbult voorgrond
  D.snowFront = function (w, h, top) {
    const [c, x] = cnv(w, h), r = rnd(5);
    x.fillStyle = '#dfe7fb';
    for (let px = 0; px < w; px++) { const y = top + Math.sin(px / 23) * 4 + Math.sin(px / 7) * 1.5; x.fillRect(px, y | 0, 1, h); }
    x.fillStyle = '#b9c4e6'; for (let px = 0; px < w; px++) { const y = top + Math.sin(px / 23) * 4 + Math.sin(px / 7) * 1.5; x.fillRect(px, (y | 0) + 4, 1, 1); }
    return c;
  };

  // eenvoudige slee + paard als er nog geen art is (zijaanzicht, naar rechts)
  D.drawSlee = function (g, w, h, t) {
    const s = h / 40; g.save(); g.scale(s, s); g.translate(-48, -40);
    const leg = Math.sin(t * 14);
    // paard (Ozosnel, wit)
    g.fillStyle = '#f2f2f7';
    g.fillRect(56, 12, 26, 11); g.fillRect(78, 4, 7, 12); g.fillRect(82, 2, 9, 6);
    g.fillRect(58 + leg * 3, 23, 3, 10); g.fillRect(64 - leg * 3, 23, 3, 10); g.fillRect(74 + leg * 3, 23, 3, 10); g.fillRect(79 - leg * 3, 23, 3, 10);
    g.fillStyle = '#c9c9d8'; g.fillRect(52, 13, 5, 3); g.fillRect(77, 4, 3, 8);
    g.fillStyle = '#222'; g.fillRect(87, 4, 1, 1);
    g.fillStyle = '#b3121f'; g.fillRect(66, 12, 4, 11);
    g.fillStyle = '#f3d27a'; g.fillRect(66, 16, 4, 1);
    // tuig
    g.fillStyle = '#7a4a1f'; g.fillRect(40, 18, 18, 1);
    // slee
    g.fillStyle = '#9e1420'; g.fillRect(4, 16, 38, 14); g.fillRect(0, 8, 8, 22);
    g.fillStyle = '#c51a2a'; g.fillRect(6, 18, 34, 3);
    g.fillStyle = '#f3d27a'; g.fillRect(4, 15, 38, 2); g.fillRect(0, 34, 46, 2); g.fillRect(44, 30, 2, 4); g.fillRect(2, 30, 2, 4); g.fillRect(36, 30, 2, 4);
    g.fillStyle = '#5c3a1a'; g.fillRect(12, 8, 26, 8); // pakjes
    g.fillStyle = '#3fa36a'; g.fillRect(14, 6, 8, 8); g.fillStyle = '#e04f8a'; g.fillRect(24, 4, 10, 10); g.fillStyle = '#f3d27a'; g.fillRect(28, 4, 2, 10);
    g.restore();
  };
})();
