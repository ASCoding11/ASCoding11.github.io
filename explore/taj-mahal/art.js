/*
 * Explore, the Taj Mahal: what is let into its walls (see explore/ in README.md). The writing is letters.webp, set beforehand by
 * .github/scripts/explore/letters_taj.mjs: real verses of the Quran, in order. The flowers and vines are drawn here by code; they
 * follow the way the inlay on the building is put together, not any one panel. vista.js calls each with a canvas and its size.
 */
(function (G) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, rnd = s => { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return (a & 0xffff) / 65536; }; };
  const ROWS = {"s0":[0,0,2456,116],"s1":[0,1320,1660,116],"s2":[0,120,2456,116],"w0":[0,240,2456,116],"w1":[1664,1320,1660,116],"w2":[0,360,2456,116],"n0":[0,480,2456,116],"n1":[0,1440,1660,116],"n2":[0,600,2456,116],"e0":[0,720,2456,116],"e1":[1664,1440,1660,116],"e2":[0,840,2456,116],"gs0":[0,960,1942,116],"gs1":[2460,0,1437,116],"gs2":[1946,960,1942,116],"gn0":[0,1080,1942,116],"gn1":[2460,120,1437,116],"gn2":[1946,1080,1942,116],"m0":[0,1200,1933,116],"m1":[2460,240,1386,116],"m2":[1937,1200,1933,116],"h0":[2460,360,1235,116],"h1":[2460,480,1235,116],"h2":[2460,600,1235,116],"h3":[2460,720,1235,116],"h4":[2460,840,1235,116],"h5":[0,1560,1235,116],"h6":[1239,1560,1235,116],"h7":[2478,1560,1235,116]};
  const im = new Image(), ready = new Promise(ok => { im.onload = ok; im.onerror = ok; }); im.src = '/explore/taj-mahal/letters.webp?v=1';
  const A = { ready };
  // ink: 1 for black on white marble, 'w' for white let into sandstone
  Object.keys(ROWS).forEach(n => { const [x, y, w, h] = ROWS[n]; A[n] = (g, W, H) => { if (im.width) g.drawImage(im, x, y, w, h, 0, 0, W, H); }; });

  const RED = '#a8412e', RED2 = '#c4654a', GRN = '#46603f', GRN2 = '#6d7f52', OCH = '#b98a45', BLK = '#2e2a29', BLU = '#4c5f7d', PNK = '#c98c7a';
  const leaf = (g, x, y, a, l, w, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.restore(); };
  // a flower seen from the front: petals round a heart, a paler ring inside each
  const flower = (g, x, y, r, n, c, c2, a0) => { for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * TAU; g.fillStyle = c; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.46, r * 1.55 / n + r * 0.06, a, 0, TAU); g.fill(); g.fillStyle = c2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.50, y + Math.sin(a) * r * 0.50, r * 0.24, r * 0.7 / n, a, 0, TAU); g.fill(); } g.fillStyle = OCH; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill(); };
  // a lotus or lily from the side
  const bud = (g, x, y, a, r, c, c2) => { g.save(); g.translate(x, y); g.rotate(a); [[-0.55, 0.95], [0.55, 0.95], [-0.28, 1.1], [0.28, 1.1], [0, 1.2]].forEach(([k, l], i) => leaf(g, 0, 0, k, r * l, r * 0.26, i === 4 ? c2 : c)); g.restore(); };
  // a vine that winds up on itself: from (x, y) along a, turning by s, r across to start with
  function scroll(g, x, y, r, a, s, turns, W, pal, fl) {
    const n = Math.round(turns * 26), cx = x - Math.cos(a) * r, cy = y - Math.sin(a) * r; g.strokeStyle = pal.stem; g.lineWidth = W; g.lineCap = 'round'; g.beginPath(); let px, py; const P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, q = r * Math.pow(1 - t, 0.72) + r * 0.05, b = a + s * t * turns * TAU; px = cx + Math.cos(b) * q; py = cy + Math.sin(b) * q; P.push([px, py, b + s * PI / 2, q]); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke();
    for (let i = 3; i < n - 3; i += 4) { const [u, v, b, q] = P[i], o = i % 8 < 4 ? 1 : -1, L = Math.max(r * 0.16, q * 0.36); leaf(g, u, v, b + o * 0.85, L, L * 0.24, i % 3 ? pal.leaf : pal.leaf2); if (i % 12 === 3) { const e = b + o * 1.2; flower(g, u + Math.cos(e) * L * 1.05, v + Math.sin(e) * L * 1.05, L * 0.34, 5, pal.fl2, pal.fl3, b); } }
    fl ? flower(g, cx, cy, r * 0.34, 8, pal.fl, pal.fl3) : bud(g, cx, cy, a + s * turns * TAU, r * 0.42, pal.fl, pal.fl3);
  }
  const INLAY = { stem: GRN, leaf: GRN, leaf2: GRN2, fl: RED, fl2: OCH, fl3: PNK }, WHITE = { stem: '#ece6da', leaf: '#ece6da', leaf2: '#f4efe6', fl: '#f4efe6', fl2: '#ece6da', fl3: '#c9a48c' };
  // the corner over one side of an arch: the arch's point is near the top on the left, its foot at the bottom right. Nothing is drawn under the
  // arch itself (the same arch as in marble.js; the picture stands 1.14 times as high as the arch rises)
  const AR = G.ASKit && G.ASKit.Arch({ w: 2, h: 2, type: 'four', rise: 1.13, r1: 0.24, phi: 36 });
  const spandrel = pal => (g, W, H) => {
    g.save(); if (AR) { const top = 1.13 * 1.14; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); for (let i = 40; i >= 0; i--) { const x = i / 40; g.lineTo(x * W, H * (1 - (AR.yAt(x) - AR.spring) / top) - H * 0.035); } g.closePath(); g.clip(); }
    const R = H * 0.30, lw = H * 0.013; scroll(g, W * 0.94, H * 0.31, R * 0.86, 0, -1, 1.9, lw * 1.2, pal, true); scroll(g, W * 0.62, H * 0.21, R * 0.56, 0.3, 1, 1.7, lw, pal, true); scroll(g, W * 0.98, H * 0.66, R * 0.44, -1.2, 1, 1.4, lw, pal, true); scroll(g, W * 0.38, H * 0.115, R * 0.34, 0.3, -1, 1.4, lw * 0.9, pal, true); scroll(g, W * 0.99, H * 0.88, R * 0.24, -1.3, -1, 1.2, lw * 0.8, pal, false); scroll(g, W * 0.20, H * 0.07, R * 0.2, 0.3, 1, 1.2, lw * 0.8, pal, false);
    g.strokeStyle = pal.stem; g.lineWidth = lw * 1.1; g.beginPath(); g.moveTo(W * 0.02, H * 0.045); g.bezierCurveTo(W * 0.25, H * 0.02, W * 0.42, H * 0.36, W * 0.62, H * 0.40); g.bezierCurveTo(W * 0.80, H * 0.45, W * 0.86, H * 0.60, W * 0.99, H * 0.97); g.stroke(); g.restore();
  };
  A.spand = spandrel(INLAY); A.spandw = spandrel(WHITE);
  // a running border: a stem that waves along with a flower in every hollow; n waves to its length
  const border = (pal, n, edge) => (g, W, H) => { if (edge) { g.fillStyle = edge; g.fillRect(0, 0, W, H * 0.07); g.fillRect(0, H * 0.93, W, H * 0.07); } const s = W / n; g.strokeStyle = pal.stem; g.lineWidth = H * 0.05; g.beginPath(); for (let i = 0; i <= n * 16; i++) { const x = i / 16 * s, y = H / 2 + Math.sin(i / 16 * TAU) * H * 0.2; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let i = 0; i < n * 2; i++) { const x = (i + 0.5) * s / 2, up = i % 2 ? -1 : 1; flower(g, x, H / 2 - up * H * 0.10, H * 0.20, 6, i % 4 < 2 ? pal.fl : pal.fl2, pal.fl3, i); leaf(g, x - s * 0.10, H / 2 + up * H * 0.2, up * 0.6 + PI, s * 0.16, H * 0.07, pal.leaf); leaf(g, x + s * 0.10, H / 2 + up * H * 0.2, -up * 0.6, s * 0.16, H * 0.07, pal.leaf2); } };
  A.band = border(INLAY, 12, BLK); A.bandw = border(WHITE, 12); A.bandin = border({ stem: GRN, leaf: GRN, leaf2: GRN2, fl: RED2, fl2: OCH, fl3: '#e2c7a6' }, 10, OCH);
  // a flowering plant carved in low relief: light from the upper left, so each leaf has a bright edge and a dark one
  A.plant = (g, W, H) => {
    const r = rnd(5), rel = f => { g.save(); g.translate(W * 0.007, H * 0.007); f('rgba(70,58,44,0.62)'); g.restore(); g.save(); g.translate(-W * 0.004, -H * 0.004); f('rgba(255,253,246,0.95)'); g.restore(); f('rgba(214,205,190,0.98)'); }, stem = (x0, y0, x1, y1, bx, w) => rel(c => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(bx, (y0 + y1) / 2, x1, y1); g.stroke(); }), LF = (x, y, a, l, w) => rel(c => leaf(g, x, y, a, l, w, c)), FL = (x, y, a, s) => { for (const k of [-1.15, 1.15, -0.62, 0.62, 0]) LF(x, y, a + k, s, s * 0.24); };
    const b = H * 0.94; [[0.5, 0.17, 0.5, 1], [0.24, 0.30, 0.36, 0.85], [0.76, 0.30, 0.64, 0.85], [0.10, 0.52, 0.27, 0.7], [0.90, 0.52, 0.73, 0.7]].forEach(([x, y, m, k]) => { stem(W * 0.5, b, W * x, H * y, W * m, W * 0.016); FL(W * x, H * y, -PI / 2 + (x - 0.5) * 1.3, H * 0.115 * k + W * 0.03); for (let i = 1; i < 5; i++) { const t = i / 5, u = (1 - t) * (1 - t) * 0.5 + 2 * t * (1 - t) * m + t * t * x, v = (1 - t) * (1 - t) * b / H + t * (1 - t) * (b / H + y) + t * t * y; LF(W * u, H * v, -PI / 2 + (i % 2 ? 1 : -1) * (0.75 + 0.2 * r()), W * 0.115 * k, W * 0.026); } });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) LF(W * 0.5, b, -PI / 2 + s * (0.5 + i * 0.36), W * (0.36 - i * 0.05), W * 0.035);
  };
  // the sun in the middle of the inner dome, and the net of rays round it
  A.sun = (g, W, H) => { const c = W / 2, R = W / 2; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; leaf(g, c, c, a, R * (i % 2 ? 0.98 : 0.74), R * 0.075, i % 2 ? '#a58a55' : '#8b7a58'); leaf(g, c + Math.cos(a) * R * 0.12, c + Math.sin(a) * R * 0.12, a, R * (i % 2 ? 0.8 : 0.56), R * 0.045, '#e2d8c2'); } flower(g, c, c, R * 0.36, 16, '#a58a55', '#e2d8c2'); };
  // one of the flowers of the cenotaphs, with the leaves about it: laid side by side along their edges
  A.posy = (g, W, H) => { const R = Math.min(W, H) / 2; g.save(); g.translate(W / 2, H / 2); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); scroll(g, R * 0.86, 0, R * 0.30, 0, i % 2 ? 1 : -1, 1.3, R * 0.03, INLAY, false); leaf(g, R * 0.2, R * 0.2, PI / 4, R * 0.7, R * 0.12, GRN); g.restore(); } flower(g, 0, 0, R * 0.34, 9, RED, PNK); g.restore(); };
  // eight-pointed stars of white marble let into red stone, for the borders of the mosque and the gate
  A.starband = (g, W, H) => { const n = Math.round(W / H), s = W / n; for (let i = 0; i < n; i++) { g.save(); g.translate((i + 0.5) * s, H / 2); g.fillStyle = '#ece6da'; for (let k = 0; k < 2; k++) { g.rotate(PI / 4); g.fillRect(-H * 0.27, -H * 0.27, H * 0.54, H * 0.54); } g.fillStyle = '#8f4a35'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, q = k % 2 ? H * 0.13 : H * 0.24; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.fillStyle = '#ece6da'; g.beginPath(); g.arc(0, 0, H * 0.07, 0, TAU); g.fill(); g.restore(); g.fillStyle = '#ece6da'; g.save(); g.translate(i * s, H / 2); g.rotate(PI / 4); g.fillRect(-H * 0.09, -H * 0.09, H * 0.18, H * 0.18); g.restore(); } };
  G.TAJART = A; if (G.EX && G.EX.place) G.EX.place.art = A;
})(window);
