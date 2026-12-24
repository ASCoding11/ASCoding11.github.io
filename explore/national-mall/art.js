/*
 * Explore: the pictures on the National Mall's walls, painted by code (see explore/ in README.md): the two murals high up in
 * the Lincoln Memorial, the bronze panels at the World War II Memorial and the faces in the Korean War memorial's granite.
 * They follow the idea and the layout of the real ones, not their drawing. vista.js calls each with a canvas and its size.
 */
(function () {
  'use strict';
  const PI = Math.PI, rnd = s => { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return (a & 0xffff) / 65536; }; };
  const blob = (g, x, y, rx, ry, c, a, soft) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, soft === undefined ? 0 : soft, 0, 0, 1); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, PI * 2); g.fill(); g.restore(); };
  const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); };

  /* someone in a long robe, h tall, standing on y; lean and arm: how far the body bends and where the arm reaches */
  function robed(g, x, y, h, col, r, o) {
    o = o || {}; const w = h * 0.15, L = (o.lean || 0) * h, [cr, cg, cb] = col, sh = k => `rgb(${cr * k | 0},${cg * k | 0},${cb * k | 0})`, sk = o.skin || [196, 150, 112], top = y - h * 0.83, dir = o.dir || 1;
    g.fillStyle = sh(0.86); g.beginPath(); g.moveTo(x - w * 1.15, y); g.bezierCurveTo(x - w * 1.0, y - h * 0.4, x - w * 0.75 + L * 0.5, y - h * 0.62, x - w * 0.72 + L, top + h * 0.03); g.quadraticCurveTo(x + L, top - h * 0.03, x + w * 0.72 + L, top + h * 0.03); g.bezierCurveTo(x + w * 0.8 + L * 0.5, y - h * 0.6, x + w * 1.0, y - h * 0.4, x + w * 1.2, y); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * 2 - 1 + (r() - 0.5) * 0.12, dark = i % 2; g.strokeStyle = sh(dark ? 0.55 : 1.16); g.lineWidth = h * (dark ? 0.013 : 0.018); g.beginPath(); g.moveTo(x + u * w * 0.55 + L, top + h * (0.08 + r() * 0.1)); g.quadraticCurveTo(x + u * w * 0.8 + L * 0.4, y - h * 0.4, x + u * w * 1.1, y - h * 0.01); g.stroke(); }
    if (o.sash) { g.strokeStyle = o.sash; g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(x - w * 0.6 + L, top + h * 0.05); g.quadraticCurveTo(x + L * 0.6, y - h * 0.5, x + w * 0.7, y - h * 0.45); g.stroke(); }
    const arm = o.arm || [0.16, -0.5]; g.lineCap = 'round'; g.strokeStyle = sh(0.98); g.lineWidth = h * 0.055; g.beginPath(); g.moveTo(x + dir * w * 0.55 + L, top + h * 0.06); g.quadraticCurveTo(x + dir * h * 0.13 + L * 0.8, y - h * 0.66, x + dir * h * arm[0] * 0.8 + L * 0.7, y + h * arm[1] * 0.98); g.stroke(); g.strokeStyle = `rgb(${sk})`; g.lineWidth = h * 0.028; g.beginPath(); g.moveTo(x + dir * h * arm[0] * 0.8 + L * 0.7, y + h * arm[1]); g.lineTo(x + dir * h * arm[0] * 1.15 + L * 0.7, y + h * arm[1] * 1.03); g.stroke();
    const hx = x + L * 1.12 + dir * h * 0.008, hy = y - h * 0.915; g.fillStyle = `rgb(${sk.map(v => v * 0.8 | 0)})`; g.fillRect(hx - h * 0.018, hy + h * 0.03, h * 0.036, h * 0.05); g.fillStyle = o.hair || '#3a2a1e'; g.beginPath(); g.ellipse(hx - dir * h * 0.008, hy - h * 0.012, h * 0.043, h * 0.052, 0, 0, PI * 2); g.fill(); g.fillStyle = `rgb(${sk})`; g.beginPath(); g.ellipse(hx + dir * h * 0.01, hy + h * 0.004, h * 0.030, h * 0.043, 0, 0, PI * 2); g.fill(); if (o.hood) { g.strokeStyle = sh(0.95); g.lineWidth = h * 0.024; g.beginPath(); g.arc(hx, hy, h * 0.052, PI * 0.8, PI * 2.2); g.stroke(); }
  }
  function mural(g, w, h, free) {
    const r = rnd(free ? 5 : 2), sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5c6f78'); sky.addColorStop(0.55, '#a39f7e'); sky.addColorStop(1, '#6f6242'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) blob(g, r() * w, h * (0.1 + r() * 0.5), h * (0.3 + r() * 0.6), h * (0.05 + r() * 0.1), r() > 0.5 ? '214,190,128' : '70,92,104', 0.20);
    const cyp = (x, k) => { for (let i = 0; i < 5; i++) blob(g, x + (r() - 0.5) * h * 0.05, h * (0.95 - 0.42 * k), h * 0.085 * k, h * 0.62 * k, '34,46,34', 0.5, 0.45); };
    for (let i = 0; i < 26; i++) { const x = (i + 0.5) / 26 * w + (r() - 0.5) * h * 0.2; if (Math.abs(x - w / 2) > h * 0.75) cyp(x, 0.75 + r() * 0.4); } g.fillStyle = '#5b4d33'; g.fillRect(0, h * 0.90, w, h * 0.1); for (let i = 0; i < 40; i++) blob(g, r() * w, h * 0.95, h * 0.4, h * 0.03, r() > 0.5 ? '150,128,80' : '60,48,30', 0.5);
    const C = [[150, 62, 40], [54, 82, 108], [176, 134, 58], [86, 104, 70], [206, 186, 142], [118, 52, 60], [70, 96, 98], [190, 160, 104], [96, 70, 96]], S = [[204, 160, 122], [150, 104, 72], [112, 76, 52], [214, 172, 134]];
    // a crowd in groups on each side, turned toward the middle
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 34; i++) { const u = (i + 0.5 + (r() - 0.5) * 0.5) / 34, x = u * w, d = Math.abs(x - w / 2) / h; if (d < 0.62 || Math.floor(d * 1.15 + 0.25) % 3 === 2 && r() > 0.25) continue; const k = layer ? 0.66 + r() * 0.07 : 0.60 + r() * 0.08, dir = x < w / 2 ? 1 : -1, sit = layer && r() > 0.8; robed(g, x, h * (layer ? 0.965 : 0.925), h * k * (sit ? 0.68 : 1), C[(r() * 9) | 0].map(v => v * (layer ? 1 : 0.78)), r, { dir, lean: dir * (r() - 0.3) * 0.06, arm: [0.12 + r() * 0.14, -0.42 - r() * 0.3], skin: S[(r() * 4) | 0], hood: r() > 0.7, sash: r() > 0.6 ? 'rgba(224,190,110,0.8)' : 0 }); }
    // the angel in the middle, wings up, light all round
    const m = w / 2; blob(g, m, h * 0.42, h * 0.95, h * 0.72, '255,232,168', 0.75); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const a = -0.25 + i * 0.105, L = h * (0.60 - i * 0.018), bx = m + s * h * 0.05, by = h * 0.36; g.strokeStyle = i % 2 ? '#e9dcb4' : '#c3b383'; g.lineWidth = h * 0.030; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + s * L * 0.45, by - h * 0.26 + i * h * 0.012, bx + s * L * Math.cos(a) * 0.86, by - h * 0.20 + L * Math.sin(a) * 0.95); g.stroke(); }
    robed(g, m, h * 0.965, h * 0.88, [232, 220, 180], r, { dir: 1, arm: [0.26, free ? -0.78 : -0.58], skin: [220, 178, 138], hair: '#6b4a24' }); robed(g, m - h * 0.30, h * 0.965, h * 0.66, free ? [150, 104, 64] : [172, 76, 48], r, { dir: 1, arm: [0.20, -0.62], skin: free ? [120, 80, 54] : S[0] }); robed(g, m + h * 0.32, h * 0.965, h * 0.66, free ? [186, 150, 92] : [58, 88, 116], r, { dir: -1, arm: [0.20, -0.62], skin: free ? [104, 70, 48] : S[3] });
    if (free) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.strokeStyle = '#8b8372'; g.lineWidth = h * 0.012; g.beginPath(); g.arc(m + s * h * (0.42 + i * 0.05), h * 0.93, h * 0.022, 0, PI * 2); g.stroke(); }
    // canvas grain, and a gilded border
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,240,200,0.05)' : 'rgba(30,20,10,0.06)'; g.fillRect(r() * w, r() * h, h * 0.05, h * 0.006); } g.strokeStyle = '#a98a48'; g.lineWidth = h * 0.05; g.strokeRect(0, 0, w, h); g.strokeStyle = '#5b4826'; g.lineWidth = h * 0.012; g.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
  }

  /* a face ghosted into polished black granite */
  function ghost(g, x, y, s, r) {
    const tone = 140 + r() * 50 | 0, c = `${tone},${tone},${tone + 6}`, a = 0.14 + r() * 0.20, t = (r() - 0.5) * 0.24, lit = r() > 0.5 ? 1 : -1, hat = (r() * 4) | 0; g.save(); g.translate(x, y); g.scale(s, s); g.rotate(t * 0.6);
    blob(g, 0, 0.92, 0.66, 0.44, c, a * 0.8, 0.1); blob(g, lit * 0.05, 0.02, 0.36, 0.50, c, a * 1.5, 0.45); blob(g, lit * 0.14, -0.05, 0.2, 0.34, '240,240,244', a * 0.55); blob(g, -lit * 0.25, 0.08, 0.17, 0.44, '8,8,10', 0.7); blob(g, 0, 0.56, 0.24, 0.14, '8,8,10', 0.6);
    for (const e of [-1, 1]) { blob(g, e * 0.135 + t * 0.2, -0.045, 0.095, 0.06, '6,6,8', 0.85, 0.2); blob(g, e * 0.135 + t * 0.2, -0.115, 0.10, 0.022, '10,10,12', 0.7); } blob(g, t * 0.3 - lit * 0.045, 0.08, 0.04, 0.13, '10,10,12', 0.6); blob(g, t * 0.3 + lit * 0.012, 0.10, 0.03, 0.12, '245,245,250', a * 0.8); blob(g, t * 0.3, 0.185, 0.07, 0.022, '6,6,8', 0.7); blob(g, t * 0.25, 0.285, 0.115, 0.022, '6,6,8', 0.8, 0.2); blob(g, t * 0.25, 0.335, 0.09, 0.022, '240,240,244', a * 0.4);
    if (hat < 2) { const q = g.createLinearGradient(-0.45, 0, 0.45, 0); q.addColorStop(lit > 0 ? 1 : 0, `rgba(${c},${a * 1.2})`); q.addColorStop(lit > 0 ? 0 : 1, `rgba(20,20,22,0.9)`); g.fillStyle = q; g.beginPath(); g.ellipse(0, -0.17, 0.44, 0.40, 0, PI, PI * 2); g.lineTo(0.47, -0.13); g.quadraticCurveTo(0, -0.24, -0.47, -0.13); g.closePath(); g.fill(); blob(g, 0, -0.13, 0.36, 0.06, '6,6,8', 0.8); }
    else if (hat === 2) { g.fillStyle = `rgba(${c},${a})`; g.beginPath(); g.ellipse(0, -0.26, 0.37, 0.24, 0, PI, PI * 2); g.lineTo(0.38, -0.2); g.quadraticCurveTo(0, -0.27, -0.38, -0.2); g.fill(); poly(g, [[-0.3, -0.2], [0.3, -0.2], [0.24, -0.12], [-0.24, -0.12]], 'rgba(12,12,14,0.85)'); }
    else blob(g, 0, -0.36, 0.34, 0.20, r() > 0.5 ? '12,12,14' : c, 0.8, 0.3);
    g.restore();
  }
  function faces(g, w, h, seed) { const r = rnd(seed); for (let pass = 0; pass < 2; pass++) { const n = pass ? Math.round(w / h * 2.7) : Math.round(w / h * 4.5); for (let i = 0; i < n; i++) ghost(g, (i + 0.5 + (r() - 0.5) * 0.7) / n * w, h * (pass ? 0.30 + r() * 0.42 : 0.14 + r() * 0.6), h * (pass ? 0.24 + r() * 0.16 : 0.10 + r() * 0.07), r); } }

  EX.place.art = {
    unity: (g, w, h) => mural(g, w, h, 0), freedom: (g, w, h) => mural(g, w, h, 1), faces: (g, w, h) => faces(g, w, h, 3), faces2: (g, w, h) => faces(g, w, h, 11),
    relief: (g, w, h) => { const r = rnd(8); blob(g, w / 2, h * 0.3, w * 0.7, h * 0.7, '196,150,96', 0.35); const man = (x, y, k) => { for (const [dx, dy, c] of [[0.02, 0.025, '22,14,8'], [0, 0, '206,164,110']]) { const X = x + dx * h, Y = y + dy * h; g.strokeStyle = g.fillStyle = `rgba(${c},0.85)`; g.lineWidth = k * 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y - k * 0.72); g.lineTo(X + k * 0.05, Y - k * 0.42); g.lineTo(X - k * 0.13, Y); g.moveTo(X + k * 0.05, Y - k * 0.42); g.lineTo(X + k * 0.20, Y - k * 0.02); g.moveTo(X, Y - k * 0.7); g.lineTo(X + k * 0.24, Y - k * 0.52); g.stroke(); g.beginPath(); g.arc(X + k * 0.02, Y - k * 0.9, k * 0.10, 0, PI * 2); g.fill(); g.lineWidth = k * 0.045; g.beginPath(); g.moveTo(X - k * 0.12, Y - k * 0.40); g.lineTo(X + k * 0.42, Y - k * 0.70); g.stroke(); } }; for (let i = 0; i < 6; i++) man(w * (0.44 + i * 0.03), h * 0.6, h * 0.24); for (let i = 0; i < 9; i++) man(w * (0.07 + i * 0.105 + r() * 0.03), h * 0.93, h * (0.58 + r() * 0.12)); g.strokeStyle = 'rgba(214,170,114,0.7)'; g.lineWidth = h * 0.04; g.strokeRect(0, 0, w, h); }
  };
})();
