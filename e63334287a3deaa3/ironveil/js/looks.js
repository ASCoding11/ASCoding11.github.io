/* WWII: Frontline and WWII Frontline: Warzone: THE LOOKS. Everything a player can wear in the Locker (locker.js), listed
   and drawn here: weapon camos, charms, sleeves and tracers (seen in your own hands, in both games) and, in Warzone,
   outfits, calling cards and emblems (seen by everyone in the room).

   LOADED ONLY WHEN NEEDED (index.html): for a player who may open the Locker, or in Warzone when someone in the room
   arrives wearing something. For everyone else this file is never fetched and the game draws exactly what it drew before.

   LOOKS ONLY. Nothing here is read by movement, shooting, spread, recoil, hits, sight or the enemy. In detail:
   - a camo, sleeves or a charm is drawn by the gun's own camera, in your own view only, and nothing may stand over the
     sights: the charm hangs below them on the left, and is hidden while you aim;
   - a tracer changes the colour of the one round in three of yours that already showed;
   Warzone's own looks (outfits, calling cards, emblems: the ones other players see) are in looks-mp.js.

   THE LIST. L.ITEMS holds every item. The sold ones must match shop/catalog/ironveil.js (and warzone.js) exactly (the same
   names, order and rarity: their `no` counts from 1 in catalogue order); the earned ones are never sold, are not in the
   catalogue, and count from 20. tests/locker.js fails if the two lists differ. To add a look: add it at the END of its slot
   here and in the catalogue (numbers and ids never move once a game's shop is open), and draw it below. */
(function () {
  'use strict';
  const MO = window.MO, PI = Math.PI, L = MO.looks = { tracer: null, worn: {} };
  if (!MO.gunModel) return;

  /* ------------------------------------------------------------------ the list */
  const I = L.ITEMS = [], BY = L.byId = {}, slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const PRE = { ironveil: 'iv', warzone: 'wz' };
  const add = (game, slot, rows, from) => rows.forEach((r, i) => { const it = { game: game, slot: slot, no: from + i, id: PRE[game] + '-' + slot + '-' + slug(r[0]), name: r[0], rarity: r[1], desc: r[2] };
    if (r.length > 4) { it.earn = r[3]; it.how = r[4]; } it.look = r[r.length - 1]; I.push(it); BY[it.id] = it; });
  const C = 'common', U = 'uncommon', R = 'rare', E = 'epic', G = 'legendary', EN = 'earned';
  L.SLOTS = [['camo', 'Camos'], ['charm', 'Charms'], ['sleeve', 'Sleeves'], ['tracer', 'Tracers']];

  /* what the save says you have done (an earned item asks one of these: [how far, out of]) */
  const recs = () => { const M = MO.save.missions || {}; return MO.missions.list.map((d) => M[d.id] || {}); };
  const count = (f, n) => [Math.min(n, recs().filter(f).length), n];
  L.progress = (it) => (it.earn ? it.earn() : null);
  L.earned = (it) => { const p = L.progress(it); return !!p && p[0] >= p[1]; };

  /* ------------------------------------------------------------------ patterns: small tiling paintings, made the first time one is seen */
  const hex = (h) => '#' + (h >>> 0).toString(16).padStart(6, '0');
  function board(n, bg) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); if (bg !== undefined) { g.fillStyle = hex(bg); g.fillRect(0, 0, n, n); } return g; }
  // draw f so it wraps round the edges: at every one of the nine places a shape near an edge can show
  const wrap = (g, n, x, y, r, f) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = x + i * n, Y = y + j * n; if (X + r < 0 || X - r > n || Y + r < 0 || Y - r > n) continue; g.save(); g.translate(X, Y); f(g); g.restore(); } };
  // a blotch: a rounded, lumpy patch
  function blotch(g, n, rnd, col, r, stretch, soft) { const x = rnd() * n, y = rnd() * n, k = 9, pts = [], a0 = rnd() * 6.28; for (let i = 0; i < k; i++) pts.push(r * (0.55 + rnd() * 0.6));
    const turn = stretch ? (rnd() - 0.5) * 0.7 : 0;
    wrap(g, n, x, y, r * 2.4 * (stretch || 1), (q) => { q.rotate(turn); q.scale(stretch || 1, 1); q.fillStyle = hex(col); if (soft) q.filter = 'blur(' + soft + 'px)'; q.beginPath();
      for (let i = 0; i <= k; i++) { const p = (j) => { const a = a0 + (j % k) / k * 6.283; return [Math.cos(a) * pts[j % k], Math.sin(a) * pts[j % k]]; }, A = p(i), B = p(i + 1), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if (!i) q.moveTo(mx, my); else q.quadraticCurveTo(A[0], A[1], mx, my); }
      q.fill(); }); }
  // a brush stroke along the gun: dry bristles, ragged ends
  function brush(g, n, rnd, col, len, w, ang, a) { const x = rnd() * n, y = rnd() * n, B = Math.round(w / 2.2), rows = []; for (let i = 0; i < B; i++) rows.push([rnd() * 0.22, 1 - rnd() * 0.3, rnd()]);
    wrap(g, n, x, y, len, (q) => { q.rotate(ang); q.fillStyle = hex(col); rows.forEach((r, i) => { if (r[2] < 0.12) return; q.globalAlpha = (a || 0.95) * (0.6 + 0.4 * r[2]); q.fillRect((r[0] - 0.5) * len, (i / B - 0.5) * w, (r[1] - r[0]) * len, w / B + 0.6); }); q.globalAlpha = 1; }); }
  function leaf(g, n, rnd, col, l) { const x = rnd() * n, y = rnd() * n, a = rnd() * 6.28; wrap(g, n, x, y, l, (q) => { q.rotate(a); q.fillStyle = hex(col); q.beginPath(); q.moveTo(-l / 2, 0); q.quadraticCurveTo(-l * 0.1, -l * 0.34, l / 2, 0); q.quadraticCurveTo(-l * 0.1, l * 0.34, -l / 2, 0); q.fill();
    q.strokeStyle = 'rgba(0,0,0,.28)'; q.lineWidth = Math.max(1, l * 0.025); q.beginPath(); q.moveTo(-l * 0.62, 0); q.lineTo(l * 0.4, 0); q.stroke(); }); }
  // a scroll of engraving: a stem that curls in, with leaves off it
  function scroll(g, x, y, r, dir, w) { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = dir * (t * 9.2), q = r * (1 - t * 0.86); const X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (!i) g.moveTo(X, Y); else g.lineTo(X, Y); } g.stroke();
    for (let i = 0; i < 9; i++) { const t = i / 11, a = dir * (t * 9.2), q = r * (1 - t * 0.86), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; g.beginPath(); g.ellipse(X + Math.cos(a) * r * 0.13, Y + Math.sin(a) * r * 0.13, r * 0.17 * (1 - t * 0.5), r * 0.06, a + dir * 0.9, 0, 6.3); g.fill(); } }
  const texs = {};
  function tex(key, paint) { if (texs[key]) return texs[key]; const low = MO.R.Q.name === 'low', n = low ? 512 : 1024, g = paint(n, MO.rng(91 + key.length * 7 + key.charCodeAt(0)), n / 512), t = new THREE.CanvasTexture(g.canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 2 : 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return (texs[key] = t); }
  const flat = (key, c) => tex('flat' + key, () => { const g = board(8, c); return g; });
  const speckle = (g, n, rnd, k, col, a) => { g.fillStyle = hex(col); for (let i = 0; i < k; i++) { g.globalAlpha = a * rnd(); g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 2, 1 + rnd() * 2); } g.globalAlpha = 1; };

  /* ------------------------------------------------------------------ camos. What each part gets: all (every part alike), or metal,
     small (the dark small parts), wood and bolt: { tex, span (metres a tile), r, m, wear, bare, tint, over, rough, env } */
  const clear = () => tex('clear', () => board(8));
  const blot = (key, bg, cols, r, o) => { o = o || {}; return () => tex(key, (n, rnd, k) => { const g = board(n, bg); cols.forEach((c) => { for (let i = 0; i < c[1]; i++) blotch(g, n, rnd, c[0], r * k * (0.6 + rnd() * 0.8), o.st, o.soft && o.soft * k); }); speckle(g, n, rnd, 900, 0x000000, 0.16); return g; }); };
  const paintAll = (t, o) => () => { const q = Object.assign({ tex: t(), span: 0.26, r: 0.72, m: 0, wear: 0.8 }, o || {}); return { gun_blue: q, gun_dark: q, gun_wood: q }; };
  const GREEN = [0.5, 0.46, 0.5];
  const CAMO = {
    olive: paintAll(() => tex('olive', (n, rnd, k) => { const g = board(n, 0x565b34); for (let i = 0; i < 26; i++) blotch(g, n, rnd, i % 2 ? 0x5d623a : 0x4f542f, 60 * k, 1, 12 * k); speckle(g, n, rnd, 1500, 0x1c1e10, 0.3); return g; }), { wear: 1.1, lit: GREEN }),
    dune: paintAll(() => tex('dune', (n, rnd, k) => { const g = board(n, 0xb79a68); for (let i = 0; i < 15; i++) { const y = i / 15 * n + rnd() * 12 * k, c = i % 3 === 0 ? 0x7f6238 : i % 3 === 1 ? 0xcdb383 : 0x9a7b4b; for (const oy of [-n, 0, n]) { g.strokeStyle = hex(c); g.lineWidth = (7 + (i % 4) * 4) * k; g.beginPath(); for (let x = -8; x <= n + 8; x += 8) { const Y = y + oy + Math.sin(x / n * 6.283 * 2 + i * 1.7) * 13 * k + Math.sin(x / n * 6.283 * 5 + i) * 4 * k; if (x < 0) g.moveTo(x, Y); else g.lineTo(x, Y); } g.stroke(); } } speckle(g, n, rnd, 1200, 0x2a1f0e, 0.25); return g; })),
    leaf: paintAll(() => tex('leaf', (n, rnd, k) => { const g = board(n, 0x3c4a26); const cs = [0x2a3119, 0x6f7a3a, 0x54381f, 0x4d5c2b, 0x8d8a4a]; for (let i = 0; i < 230; i++) leaf(g, n, rnd, cs[Math.floor(rnd() * cs.length)], (40 + rnd() * 34) * k); return g; }), { span: 0.24, lit: GREEN }),
    white: () => { const t = tex('white', (n, rnd, k) => { const g = board(n); g.clearRect(0, 0, n, n); for (let i = 0; i < 46; i++) brush(g, n, rnd, i % 4 ? 0xdad9d0 : 0xb9bab4, (150 + rnd() * 160) * k, (34 + rnd() * 30) * k, (rnd() - 0.5) * 0.5, 0.9); return g; }), q = { tex: t, span: 0.26, r: 0.85, m: 0, wear: 1.2, bare: 0x4a4c50 }; return { gun_blue: q, gun_dark: q, gun_wood: Object.assign({}, q, { bare: 0x4a3120 }) }; },
    reed: paintAll(() => tex('reed', (n, rnd, k) => { const g = board(n, 0x7e7d4c), cs = [0x3a3f22, 0xb0a566, 0x565a30, 0x5b4325, 0x2b2d19]; for (let i = 0; i < 120; i++) { const x = rnd() * n, y = rnd() * n, l = (110 + rnd() * 150) * k, w = (5 + rnd() * 8) * k, a = (rnd() - 0.5) * 0.35, c = cs[Math.floor(rnd() * cs.length)]; wrap(g, n, x, y, l, (q) => { q.rotate(a); q.fillStyle = hex(c); q.beginPath(); q.moveTo(-w / 2, l / 2); q.quadraticCurveTo(-w * 0.8, 0, w * 0.4, -l / 2); q.quadraticCurveTo(w * 1.1, 0, w / 2, l / 2); q.fill(); }); } return g; }), { span: 0.24, lit: [0.68, 0.62, 0.62] }),
    dusk: paintAll(blot('dusk', 0x7b7691, [[0x474a6e, 22], [0xb08a92, 16], [0x33354f, 14], [0xc9a59a, 7]], 44, { soft: 5 }), { span: 0.26, r: 0.6 }),
    brass: () => ({ gun_blue: { tex: flat('br', 0xc79a45), span: 0.2, r: 0.4, m: 1, wear: 0.9, bare: 0xf0d48a, env: 1 }, gun_dark: { tex: flat('br2', 0x8a6428), span: 0.2, r: 0.45, m: 1, wear: 1, bare: 0xe8c878, env: 1 }, gun_wood: { tex: clear(), span: 1, tint: 0xc8705c, gain: 1.1, over: 0.1 } }),
    navy: () => { const t = tex('navy', (n, rnd, k) => { const g = board(n, 0x16264f); g.fillStyle = hex(0xb9c4d6); for (const y of [0.14, 0.17, 0.64, 0.67]) g.fillRect(0, y * n, n, 5 * k); for (let i = 0; i < 6; i++) { const x = (i + 0.5) / 6 * n; for (const y of [0.4, 0.9]) { g.save(); g.translate(x, y * n); star(g, 13 * k, 5, 0.42); g.restore(); } } return g; }), q = { tex: t, span: 0.18, r: 0.3, m: 0.25, wear: 0.7, bare: 0xc9d0dc, env: 1 }; return { gun_blue: q, gun_dark: { tex: flat('nv', 0xaab4c4), span: 1, r: 0.35, m: 1, wear: 0.4 }, gun_wood: q }; },
    parade: () => { const t = tex('parade', (n, rnd, k) => { const g = board(n, 0x10182b); g.strokeStyle = g.fillStyle = hex(0xe2b850); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) scroll(g, (i + 0.5) / 4 * n, (j + 0.5) / 4 * n, 0.105 * n, (i + j) % 2 ? 1 : -1, 5 * k); g.globalAlpha = 0.9; for (let j = 0; j <= 4; j++) g.fillRect(0, j / 4 * n - 1.5 * k, n, 3 * k); g.globalAlpha = 1; return g; }); return { gun_blue: { tex: t, span: 0.15, r: 0.34, m: 1, wear: 0.5, bare: 0xf2d27a, env: 1.1 }, gun_dark: { tex: flat('pg', 0xd9ab42), span: 1, r: 0.34, m: 1, wear: 0.5, env: 1 }, gun_wood: { tex: clear(), span: 1, tint: 0xe07850, gain: 1.2, over: 0, rough: 0.7 }, gun_bright: { tex: flat('pg', 0xd9ab42), span: 1, r: 0.32, m: 1, wear: 0.3, env: 1 } }; },
    gold: () => { const t = tex('gold', (n, rnd, k) => { const g = board(n, 0xe8b53c); for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) for (const [ox, oy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) { g.save(); g.translate((x + ox) * n, (y + oy) * n); g.fillStyle = hex(0x4a2c06); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, w = 0.12, r = (i % 2 ? 0.24 : 0.33) * n; g.beginPath(); g.moveTo(Math.cos(a - w) * 0.1 * n, Math.sin(a - w) * 0.1 * n); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + w) * 0.1 * n, Math.sin(a + w) * 0.1 * n); g.fill(); } g.strokeStyle = hex(0x4a2c06); g.lineWidth = 0.03 * n; g.beginPath(); g.arc(0, 0, 0.065 * n, 0, 6.3); g.stroke(); g.restore(); } return g; }), q = { tex: t, span: 0.18, r: 0.3, m: 1, wear: 0.6, bare: 0xffefb0, env: 1.2 }; return { gun_blue: q, gun_dark: { tex: flat('go', 0xd39a2a), span: 1, r: 0.32, m: 1, wear: 0.6, bare: 0xffe9a0, env: 1.1 }, gun_bright: { tex: flat('gw', 0xf6efe0), span: 1, r: 0.25, m: 1, wear: 0.2, env: 1 }, gun_wood: q }; },
    march: () => ({ gun_blue: { tex: clear(), span: 1, tint: 0x5d6066, over: 0.75, wear: 1.2, bare: 0xb0b3b8 }, gun_dark: { tex: clear(), span: 1, tint: 0x43464a, over: 0.6, wear: 1.2, bare: 0x9a9da1 }, gun_wood: { tex: tex('march', (n, rnd, k) => { const g = board(n); g.strokeStyle = '#2a1a0e'; g.lineWidth = 7 * k; g.lineCap = 'round'; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = (0.12 + i * 0.045) * n + j * 0.3 * n, y = (0.2 + j * 0.31) * n; g.beginPath(); if (i < 4) { g.moveTo(x, y); g.lineTo(x + 3 * k, y + 0.085 * n); } else { g.moveTo(x - 0.2 * n, y + 0.07 * n); g.lineTo(x - 0.005 * n, y + 0.015 * n); } g.stroke(); } return g; }), span: 0.16, tint: 0xffecd0, gain: 2.2, r: 0.8, over: 0.5 } }),
    veteran: () => { const q = { tex: tex('veteran', (n, rnd, k) => { const g = board(n, 0x17181a); speckle(g, n, rnd, 2600, 0x55585c, 0.4); return g; }), span: 0.2, r: 0.62, m: 0, wear: 0.9, bare: 0xc4c8cc }; return { gun_blue: q, gun_dark: q, gun_wood: { tex: clear(), span: 1, tint: 0xe0402c, gain: 2.4, over: 0.05 } }; },
    casehard: () => ({ gun_blue: { tex: tex('case', (n, rnd, k) => { const g = board(n, 0x5a7aa6); [[0xc48a3c, 26, 50], [0x3a4f9a, 26, 46], [0x7a3f7c, 14, 38], [0xe0b867, 12, 34], [0x4aa0b4, 18, 40], [0x23305e, 14, 30]].forEach((c) => { for (let i = 0; i < c[1]; i++) blotch(g, n, rnd, c[0], c[2] * k * (0.6 + rnd() * 0.7), 1.3, 11 * k); }); return g; }), span: 0.2, r: 0.32, m: 1, wear: 0.5, env: 1.2 }, gun_dark: { tex: flat('ch', 0x3f4f7c), span: 1, r: 0.35, m: 1, wear: 0.6 }, gun_wood: { tex: clear(), span: 1, tint: 0xffcf90, gain: 1.7, over: 0.1, rough: 0.8 } })
  };
  function star(g, r, n, k) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -PI / 2 + i * PI / n, q = i % 2 ? r * k : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }

  /* ------------------------------------------------------------------ sleeves and gloves: the arms' own two materials (wool and leather) in other
     colours, or with a pattern laid over the wool's weave (tex: tiles over `span` metres) */
  const plaid = () => tex('plaid', (n, rnd, k) => { const g = board(n, 0xa52a22); g.globalAlpha = 0.72; g.fillStyle = hex(0x17120f); for (let i = 0; i < 4; i++) { g.fillRect(i * n / 4, 0, n / 8, n); g.fillRect(0, i * n / 4, n, n / 8); } g.globalAlpha = 0.5; g.fillStyle = hex(0xe8d9a8); for (let i = 0; i < 4; i++) { g.fillRect((i + 0.75) * n / 4, 0, 4 * k, n); g.fillRect(0, (i + 0.75) * n / 4, n, 4 * k); } g.globalAlpha = 1; return g; });
  const knit = () => tex('knit', (n, rnd, k) => { const g = board(n, 0xe9e2cf), w = n / 8; g.strokeStyle = 'rgba(70,58,38,.8)'; g.lineWidth = 9 * k; for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) { const x = (i + 0.5) * w, y = j * n / 8; g.beginPath(); if (i % 2) { g.moveTo(x - w * 0.36, y - w * 0.3); g.lineTo(x, y + w * 0.2); g.lineTo(x + w * 0.36, y - w * 0.3); } else { g.moveTo(x - w * 0.1, y - w * 0.5); g.lineTo(x - w * 0.1, y + w * 0.5); } g.stroke(); } return g; });
  const jump = () => blot('jump', 0x8c8457, [[0x4f5a30, 26], [0x5d4327, 18], [0x2f331d, 12]], 34)();
  const SLEEVE = {
    khaki: { wool: { c: 0xa08a5c }, glove: { c: 0xc09a62 } },
    flannel: { wool: { tex: plaid, span: 0.15 }, glove: { c: 0x2f241c } },
    navy: { wool: { c: 0x1f2c50 }, glove: { c: 0xbdb5a2 } },
    aran: { wool: { tex: knit, span: 0.1 }, glove: { c: 0x7a3f1c } },
    snow: { wool: { c: 0xbabdbc }, glove: { c: 0x8f938f } },
    airborne: { wool: { tex: jump, span: 0.24 }, glove: { c: 0x4c3521 } }
  };

  /* ------------------------------------------------------------------ tracers: colour (brighter than 1 glows) and how big the streak is */
  const TRACER = { green: { r: 0.5, g: 3.0, b: 0.7, size: 0.42 }, red: { r: 3.4, g: 0.35, b: 0.25, size: 0.42 }, blue: { r: 0.6, g: 1.7, b: 3.8, size: 0.44 }, comet: { r: 5.4, g: 3.6, b: 0.9, size: 0.72 }, violet: { r: 2.4, g: 0.7, b: 3.8, size: 0.46 } };

  /* ------------------------------------------------------------------ charms: a small thing on a short chain, off a ring on the left of the
     gun. Metres, hanging down -y from (0, 0, 0); about 3 cm, so it reads at arm's length. */
  const mats = {}, mat = (k, c, r, m, e) => mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: MO.lin(c), roughness: r, metalness: m, emissive: e ? MO.lin(e, 2.2) : new THREE.Color(0), side: THREE.DoubleSide, fog: false }));
  const BR = () => mat('brass', 0xd9a848, 0.32, 1), GO = () => mat('gold', 0xffc850, 0.24, 1), SI = () => mat('silver', 0xd4d9e0, 0.28, 1), WD = () => mat('wood', 0x9a6234, 0.6, 0), DK = () => mat('dark', 0x22201c, 0.5, 0.2), PA = () => mat('paper', 0xd8cfb8, 0.95, 0), RD = () => mat('red', 0xc03226, 0.6, 0), IV = () => mat('ivory', 0xcac0a6, 0.6, 0), GR = () => mat('green', 0x3f8a3c, 0.45, 0);
  const M4 = (x, y, z, rx, ry, rz, s) => { const o = new THREE.Object3D(); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.scale.setScalar(s || 1); return o; };
  const put = (g, geo, m, x, y, z, rx, ry, rz) => { const o = M4(x, y, z, rx, ry, rz), q = new THREE.Mesh(geo, m); q.position.copy(o.position); q.rotation.copy(o.rotation); g.add(q); return q; };
  const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 24), ball = (r) => new THREE.SphereGeometry(r, 16, 12), tor = (r, t, a) => new THREE.TorusGeometry(r, t, 8, 28, a || 6.2832), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const ext = (pts, d) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * 0.25, bevelThickness: d * 0.25, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -d / 2); return g; };
  const tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; };
  // y = 0 is the ring; every charm is turned so its face looks out to the left (-x), toward you
  const CHARM = {
    button(g) { put(g, cyl(0.0145, 0.0145, 0.003), BR(), 0, -0.0165, 0, 0, 0, PI / 2); put(g, tor(0.0128, 0.0014), BR(), -0.0018, -0.0165, 0, 0, PI / 2); put(g, ext([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = PI / 2 + i * PI / 5, q = i % 2 ? 0.0036 : 0.0088; return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.0016), mat('recess', 0x5a3d14, 0.5, 0.8), -0.0024, -0.0165, 0, 0, PI / 2); },
    whistle(g) { put(g, cyl(0.0098, 0.0098, 0.013), WD(), 0, -0.02, 0.004, 0, 0, PI / 2); put(g, bx(0.0125, 0.0075, 0.021), WD(), 0, -0.0135, -0.0115); put(g, bx(0.0085, 0.0012, 0.006), DK(), 0, -0.0095, -0.006); put(g, tor(0.0045, 0.001), BR(), 0, -0.0075, 0.007, 0, PI / 2); put(g, cyl(0.0106, 0.0106, 0.0022), BR(), 0.0045, -0.02, 0.004, 0, 0, PI / 2); put(g, cyl(0.0106, 0.0106, 0.0022), BR(), -0.0045, -0.02, 0.004, 0, 0, PI / 2); },
    crane(g) { const P = PA(), P2 = mat('paper2', 0x9fb0b8, 0.95, 0), T = (m, a, b, c) => put(g, tri(a, b, c), m);      // seen from the side, as a folded crane is known: neck, tail, two raised wings
      for (const s of [-1, 1]) { const x = s * 0.0035;
        T(P, [x * 2.4, -0.003, s * 0.004 - 0.003], [x, -0.0225, 0.009], [x, -0.0215, 0.0005]); T(P2, [x * 2.4, -0.003, s * 0.004 - 0.003], [x, -0.0215, 0.0005], [x, -0.0225, -0.009]);      // a wing, light and shaded halves
        T(P2, [x, -0.0225, 0.009], [x, -0.0225, -0.009], [0, -0.0315, 0]); T(P, [x * 0.9, -0.0195, 0.006], [0, -0.0305, 0.003], [0, -0.0065, 0.0195]); T(P2, [x * 0.9, -0.0195, -0.006], [0, -0.0305, -0.003], [0, -0.0085, -0.0225]); }
      T(P, [0, -0.0065, 0.0195], [0.0004, -0.0098, 0.0265], [0, -0.0115, 0.017]); },
    compass(g) { put(g, cyl(0.0148, 0.0148, 0.0055), SI(), 0, -0.018, 0, 0, 0, PI / 2); put(g, cyl(0.0125, 0.0125, 0.0008), IV(), -0.0031, -0.018, 0, 0, 0, PI / 2); put(g, tor(0.0135, 0.0014), SI(), -0.003, -0.018, 0, 0, PI / 2); const a = 0.7; put(g, ext([[0, 0.0105], [0.0026, 0], [-0.0026, 0]], 0.0008), RD(), -0.0042, -0.018, 0, 0, PI / 2, 0).rotateZ(a); put(g, ext([[0, -0.0105], [0.0026, 0], [-0.0026, 0]], 0.0008), DK(), -0.0042, -0.018, 0, 0, PI / 2, 0).rotateZ(a); for (let i = 0; i < 4; i++) { const q = i * PI / 2; put(g, bx(0.0008, 0.0026, 0.0011), DK(), -0.0036, -0.018 + Math.cos(q) * 0.0105, Math.sin(q) * 0.0105, q, 0, 0); } },
    watch(g) { put(g, cyl(0.015, 0.015, 0.006, 32), GO(), 0, -0.0205, 0, 0, 0, PI / 2); put(g, cyl(0.0126, 0.0126, 0.0008, 32), IV(), -0.0034, -0.0205, 0, 0, 0, PI / 2); put(g, tor(0.0138, 0.0013), GO(), -0.0032, -0.0205, 0, 0, PI / 2); put(g, cyl(0.0024, 0.0028, 0.005), GO(), 0, -0.004, 0); for (let i = 0; i < 12; i++) { const q = i * PI / 6; put(g, bx(0.0007, i % 3 ? 0.0014 : 0.0028, 0.0009), DK(), -0.004, -0.0205 + Math.cos(q) * 0.0108, Math.sin(q) * 0.0108, q, 0, 0); } put(g, bx(0.0008, 0.0088, 0.001), DK(), -0.0042, -0.0168, 0.0016, 0.42, 0, 0); put(g, bx(0.0008, 0.0062, 0.0013), DK(), -0.0043, -0.0192, -0.0026, -1.1, 0, 0); },
    lantern(g) { const gl = mat('glow', 0xffc060, 0.5, 0, 0xffa030); put(g, tor(0.0062, 0.0008, PI), BR(), 0, -0.006, 0, 0, PI / 2); put(g, cyl(0.003, 0.0085, 0.005), BR(), 0, -0.0085, 0); put(g, cyl(0.0062, 0.0062, 0.0135), gl, 0, -0.0178, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; put(g, cyl(0.0008, 0.0008, 0.014, 8), BR(), Math.cos(a) * 0.0078, -0.0178, Math.sin(a) * 0.0078); } put(g, cyl(0.009, 0.01, 0.0042), BR(), 0, -0.0268, 0); put(g, tor(0.0079, 0.0007), BR(), 0, -0.0178, 0, PI / 2); g.scale.setScalar(1.12); },
    horseshoe(g) { const t = put(g, tor(0.0125, 0.0027, PI * 1.45), GO(), 0, -0.021, 0, 0, PI / 2, 0); t.rotateZ(-PI * 0.225 + PI); t.scale.z = 0.7; for (let i = 0; i < 7; i++) { const a = PI / 2 + PI + (i - 3) * 0.55; put(g, ball(0.0009), DK(), -0.0021, -0.021 + Math.sin(a) * 0.0125, Math.cos(a) * 0.0125); } for (const s of [-1, 1]) put(g, ball(0.0034), GO(), 0, -0.0115, s * 0.0083); put(g, cyl(0.0009, 0.0009, 0.0166, 8), GO(), 0, -0.0095, 0, PI / 2); },
    clover(g) { const G1 = GR(); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; for (const s of [-1, 1]) put(g, ball(0.0052), G1, 0, -0.017 + Math.cos(a + s * 0.36) * 0.0082, Math.sin(a + s * 0.36) * 0.0082).scale.set(0.34, 1, 1); } put(g, cyl(0.001, 0.0013, 0.012, 8), G1, 0, -0.027, 0.002, 0.25); put(g, ball(0.002), GO(), -0.0016, -0.017, 0).scale.x = 0.5; },
    dove(g) { const S = SI(); put(g, ball(0.0065), S, 0, -0.018, 0).scale.set(0.42, 0.62, 1.45); put(g, ball(0.0038), S, 0, -0.0135, 0.0095).scale.set(0.6, 0.9, 1); put(g, new THREE.ConeGeometry(0.0011, 0.004, 8), GO(), 0, -0.0135, 0.0145, PI / 2); put(g, ext([[0.001, 0.001], [-0.004, 0.0165], [-0.0125, 0.0185], [-0.0095, 0.0125], [-0.0155, 0.011], [-0.0105, 0.0065], [-0.0145, 0.004], [-0.0055, -0.001]], 0.0014), S, 0, -0.0175, 0.003, 0, -PI / 2, 0); put(g, ext([[0, 0.0025], [-0.0115, 0.0055], [-0.0105, 0.0005], [-0.0115, -0.0045], [0, -0.002]], 0.0014), S, 0, -0.018, -0.007, 0, -PI / 2, 0); g.scale.setScalar(1.15); }
  };
  L.charmModel = (look) => { const g = new THREE.Group(), body = new THREE.Group(); if (!CHARM[look]) return g; CHARM[look](body);      // the chain: five links from the gun's ring down to the charm's own
    for (let i = 0; i < 5; i++) put(g, tor(0.0021, 0.00055), SI(), 0, -0.0022 - i * 0.0031, 0, 0, i % 2 ? PI / 2 : 0, 0).scale.y = 1.35; put(g, cyl(0.0012, 0.0012, 0.02, 8), SI(), 0.01, 0, 0, 0, 0, Math.PI / 2); put(g, ball(0.0021), SI(), 0, 0, 0); body.position.y = -0.0165; body.rotation.y = 0.95; body.scale.multiplyScalar(1.15);      // (turned back toward your eye, so you see its face past the gun's side)
     put(body, tor(0.0026, 0.0007), SI(), 0, -0.0005, 0, 0, PI / 2); g.add(body);
    g.traverse((o) => { if (o.isMesh) { o.layers.set(1); o.frustumCulled = false; } }); return g; };

  /* ------------------------------------------------------------------ the rows: name, rarity, what it is, (earned: how far, how to), the key of its drawing above */
  add('ironveil', 'camo', [
    ['Olive Drab', C, 'Flat olive paint over steel and wood, rubbed bright at the edges.', 'olive'],
    ['Sand Dune', C, 'Sprayed bands of tan and brown, end to end.', 'dune'],
    ['Forest Leaf', U, 'Hand-stencilled leaves in green, brown and straw.', 'leaf'],
    ['Winter Whitewash', U, 'Whitewash slapped on with a dry brush. The steel still shows.', 'white'],
    ['Marsh Reed', R, 'Tall reeds in straw and dark green.', 'reed'],
    ['Dusk Mottle', R, 'Soft clouds of violet, slate and rose, like the sky after sunset.', 'dusk'],
    ['Burnished Brass', E, 'Polished brass metal on dark red walnut.', 'brass'],
    ['Midnight Navy', E, 'Glossy navy enamel with silver lines and stars.', 'navy'],
    ['Gilded Parade', G, 'Blued steel inlaid with gold scrollwork, gold fittings and red-brown wood.', 'parade'],
    ['Sunburst Gold', G, 'Gold all over, engraved with rising suns.', 'gold']], 1);
  add('ironveil', 'camo', [
    ['Long March', EN, 'Bluing worn away to bare steel, and a tally cut into pale wood.', () => count((r) => r.done, 8), 'Finish all eight missions.', 'march'],
    ['Case Hardened', EN, 'Steel in swirls of blue, straw and purple, on honey-coloured wood.', () => count((r) => (r.best | 0) >= 4, 5), 'Reach grade Sharp or better on five missions.', 'casehard'],
    ['Veteran Black', EN, 'Black lacquer on steel, deep red wood.', () => count((r) => r.vet, 8), 'Finish all eight missions on Veteran.', 'veteran']], 20);
  add('ironveil', 'charm', [
    ['Brass Button', C, 'A tunic button with a star.', 'button'],
    ['Wooden Whistle', C, 'A carved whistle with brass bands.', 'whistle'],
    ['Paper Crane', U, 'Folded from the corner of a map.', 'crane'],
    ['Silver Compass', R, 'A pocket compass with a red needle.', 'compass'],
    ['Pocket Watch', R, 'A gold watch, stopped at ten to two.', 'watch'],
    ['Brass Lantern', E, 'A tiny storm lantern that glows.', 'lantern'],
    ['Golden Horseshoe', G, 'For luck, in gold.', 'horseshoe']], 1);
  add('ironveil', 'charm', [
    ['Clover Leaf', EN, 'Four green leaves with a gold heart.', () => count((r) => r.done, 4), 'Finish four missions.', 'clover'],
    ['Silver Dove', EN, 'A silver dove with a gold beak.', () => count((r) => (r.best | 0) >= 5, 1), 'Reach grade Textbook on any mission.', 'dove']], 20);
  add('ironveil', 'sleeve', [
    ['Khaki Drill', C, 'Pale khaki sleeves and tan leather gloves.', 'khaki'],
    ['Red Flannel', U, 'A red checked shirt and dark brown gloves.', 'flannel'],
    ['Navy Wool', U, 'Deep blue sleeves and cream gloves.', 'navy'],
    ['Cable Knit', R, 'A cream cable-knit jumper and russet gloves.', 'aran']], 1);
  add('ironveil', 'sleeve', [
    ['Snow Smock', EN, 'A white smock and grey gloves.', () => { const m = (MO.save.missions || {}).radiomast || {}; return [m.done && (m.best | 0) >= 3 ? 1 : 0, 1]; }, 'Finish The Radio Mast at grade Clean or better.', 'snow'],
    ['Airborne Camouflage', EN, 'A blotched jump smock and dark gloves.', () => count((r) => (r.best | 0) >= 3, 6), 'Reach grade Clean or better on six missions.', 'airborne']], 20);
  add('ironveil', 'tracer', [
    ['Green Line', C, 'Your tracer rounds burn green.', 'green'],
    ['Red Line', U, 'Your tracer rounds burn red.', 'red'],
    ['Ice Blue', R, 'Your tracer rounds burn pale blue.', 'blue'],
    ['Golden Comet', E, 'Your tracer rounds burn gold, bigger and brighter.', 'comet']], 1);
  add('ironveil', 'tracer', [['Violet Line', EN, 'Your tracer rounds burn violet.', () => count((r) => r.vet, 3), 'Finish three missions on Veteran.', 'violet']], 20);
  L.add = add; L.star = star;
  L.of = (slot) => I.filter((i) => i.slot === slot);
  L.byNo = (slot, no) => I.find((i) => i.slot === slot && i.no === no) || null;

  /* ------------------------------------------------------------------ putting it on. L.worn is {slot: item} (locker.js decides it); dress() draws it on
     everything in your hands: each mesh keeps the material it was built with, so taking a look off gives back exactly that */
  let camoOf = null, camoMats = null, slOf = null, slMats = null, charm = null, charmLook = '';
  function camoSet(look) { if (look === camoOf) return camoMats; if (camoMats) for (const k in camoMats) camoMats[k].dispose(); camoOf = look; camoMats = null; if (!look || !CAMO[look]) return null;
    const S = CAMO[look](); camoMats = {}; for (const k in S) camoMats[k] = MO.gunModel.skinMat(k, S[k]); return camoMats; }
  // a sleeve or glove: the same weave or leather, its colour changed, or a pattern printed on it
  function clothMat(base, o) { const b = MO.mat(base), p = o.tex ? o.tex() : null, m = new THREE.MeshStandardMaterial({ map: b.map, normalMap: b.normalMap, aoMap: b.aoMap, roughnessMap: b.roughnessMap, metalnessMap: b.metalnessMap, color: MO.lin(o.c === undefined ? 0xffffff : o.c), roughness: b.roughness, metalness: 1, vertexColors: true, envMapIntensity: b.envMapIntensity });
    MO.patchStd(m, { wet: base === 'glove' ? 0.4 : 0.35, macro: 0.2, key: p ? 'sleevep' : 'std', fpars: p ? 'uniform sampler2D uPr; uniform float uPrT;' : '', fmap: p ? 'vec4 pr = texture2D(uPr, vMapUv * uPrT); diffuseColor.rgb = pr.rgb * pr.rgb * clamp(dot(alb, vec3(0.3333)) * 3.0, 0.45, 1.25) * 0.55;' : '', uniforms: p ? { uPr: { value: p }, uPrT: { value: 1 / ((base === 'glove' ? 2.6 : 1.8) * o.span) } } : {} }); m.name = base; return m; }
  function sleeveSet(look) { if (look === slOf) return slMats; if (slMats) for (const k in slMats) slMats[k].dispose(); slOf = look; slMats = null; const S = SLEEVE[look]; if (!S) return null; slMats = { wool_olive: clothMat('wool_olive', S.wool), glove: clothMat('glove', S.glove) }; return slMats; }
  const look = (slot) => (L.worn[slot] ? L.worn[slot].look : '');
  L.dress = () => { const cam = MO.R.camera; if (!cam || !MO.weapon || !MO.weapon.models) return;
    const cm = camoSet(look('camo')), sm = sleeveSet(look('sleeve')), wool = MO.mat('wool_olive'), glove = MO.mat('glove'); L.tracer = TRACER[look('tracer')] || null;
    cam.traverse((o) => { if (!o.isMesh || !o.material) return; const b = o.userData.lkBase || o.material, n = b === wool ? 'wool_olive' : b === glove ? 'glove' : b.userData && b.userData.gun ? b.name : ''; if (!n) return;
      const w = n === 'wool_olive' || n === 'glove' ? sm && sm[n] : cm && cm[n]; if (w) { o.userData.lkBase = b; o.material = w; } else if (o.userData.lkBase) { o.material = b; delete o.userData.lkBase; } });
    const ch = look('charm'); if (ch !== charmLook) { if (charm) { if (charm.parent) charm.parent.remove(charm); charm.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); charm = null; } charmLook = ch; if (ch) charm = L.charmModel(ch); }
    hang(); };
  /* the charm on the gun in the hands: a ring low on the left of the receiver, behind the left hand and under the sights. It swings on two
     springs, pushed by how the gun moves and turns. Gone while you aim, so nothing is ever beside the sights. */
  const HANG = [[-0.037, -0.002, -0.145], [-0.036, 0.0, -0.12], [-0.036, 0.0, -0.12]];      // Thompson, M1, M1903, in the gun's frame
  const sx = MO.spring(75, 3.2), sz = MO.spring(75, 3.2), wp = new THREE.Vector3(), lp = new THREE.Vector3(), lv = new THREE.Vector3(), nv = new THREE.Vector3(), ac = new THREE.Vector3(), iq = new THREE.Quaternion(), up = new THREE.Vector3(); let hasP = false;
  function hang() { if (!charm) return; const m = MO.weapon.model; if (!m || !m.gun) return; if (charm.parent !== m.gun) { m.gun.add(charm); hasP = false; } const h = HANG[m.id || 0] || HANG[0]; charm.position.set(h[0], h[1], h[2]); }
  L.swing = (dt) => { if (!charm) return; hang(); const P = MO.player; charm.visible = L.stage || !(P && P.aimK > 0.35); if (!(dt > 0)) return;
    charm.getWorldPosition(wp); if (hasP) { nv.subVectors(wp, lp).divideScalar(dt); ac.subVectors(nv, lv).divideScalar(dt); if (ac.length() > 60) ac.setLength(60); lv.copy(nv); } else { lv.set(0, 0, 0); ac.set(0, 0, 0); hasP = true; } lp.copy(wp);
    charm.parent.getWorldQuaternion(iq).invert(); up.set(-ac.x, -9.8 - ac.y, -ac.z).applyQuaternion(iq);      // which way "down" is for it now, in the gun's frame
    const tx = MO.clamp(Math.atan2(-up.z, -up.y), -1.2, 1.2), tz = MO.clamp(Math.atan2(up.x, -up.y), -1.3, 0.12);      // (never into the gun's side)
    MO.springStep(sx, tx, dt); MO.springStep(sz, tz, dt); charm.rotation.set(MO.clamp(sx.x, -1.4, 1.4), 0, MO.clamp(sz.x, -1.5, 0.1)); };
  MO.R.hooks.push((r, t, dt) => L.swing(dt));
  /* a small picture of an item for the Locker's list: a canvas */
  L.swatch = (it) => { const c = document.createElement('canvas'); c.width = 216; c.height = 112; const g = c.getContext('2d'), lay = (t, x, y, w, h, k) => { const s = t.image, q = s.width * (k || 0.6); g.drawImage(s, 0, 0, q, q * h / w, x, y, w, h); };
    if (it.slot === 'camo') { const S = CAMO[it.look](), wd = S.gun_wood, bl = S.gun_blue, stain = (o) => { const k = MO.lin(o.tint, o.gain || 1).multiply(MO.lin(0x9a6a42)); return '#' + k.getHexString(THREE.SRGBColorSpace); }, part = (o, base, x, w) => { g.fillStyle = x && o.tint !== undefined ? stain(o) : hex(o.tint === undefined ? o.bare && o.tex.format && !o.r ? o.bare : base : o.tint); g.fillRect(x, 0, w, 112); lay(o.tex, x, 0, w, 112, w / 216 * 0.7); };
      if (bl === wd) part(bl, bl.bare || 0x55585c, 0, 216); else { part(bl, bl.bare && !bl.m ? bl.bare : 0x55585c, 0, 128); part(wd, wd.bare || 0x7a5232, 128, 88); }
      if (bl.m) { const q = g.createLinearGradient(0, 0, 216, 112); q.addColorStop(0.1, 'rgba(255,255,255,0)'); q.addColorStop(0.3, 'rgba(255,255,255,.4)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = q; g.fillRect(0, 0, 216, 112); } }
    else if (it.slot === 'sleeve') { const S = SLEEVE[it.look]; if (S.wool.tex) lay(S.wool.tex(), 0, 0, 150, 112, 0.6); else { g.fillStyle = hex(S.wool.c); g.fillRect(0, 0, 150, 112); } g.fillStyle = hex(S.glove.c); g.fillRect(150, 0, 66, 112); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(148, 0, 3, 112); }
    else if (it.slot === 'tracer') { const k = TRACER[it.look], m = Math.max(k.r, k.g, k.b), rgb = (a, w) => 'rgba(' + [k.r, k.g, k.b].map((v) => Math.round(255 * Math.min(1, v / m + w))).join(',') + ',' + a + ')'; g.fillStyle = '#0d1014'; g.fillRect(0, 0, 216, 112); const b = k.size > 0.6 ? 9 : 5; for (const [y, x] of [[34, 20], [62, 70], [88, 0]]) { const q = g.createLinearGradient(x, 0, x + 130, 0); q.addColorStop(0, rgb(0, 0)); q.addColorStop(0.85, rgb(1, 0.1)); q.addColorStop(1, rgb(1, 0.6)); g.fillStyle = q; g.beginPath(); g.ellipse(x + 70, y, 66, b, 0, 0, 6.3); g.fill(); } }
    else if (it.slot === 'charm') shot(L.charmModel(it.look), c, [0, -0.032, 0], 0.046, -0.45);
    else if (L.swatchMp) L.swatchMp(it, c, g); return c; };
  /* draw a small 3D thing into canvas c: centred on `at`, `h` metres high, turned by `ry` */
  function shot(o, c, at, h, ry) { const r = MO.R.renderer, W = c.width, H = c.height, rt = new THREE.WebGLRenderTarget(W * 2, H * 2), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 0.01, 50), d = h / 2 / Math.tan(Math.PI / 18), px = new Uint8Array(W * H * 16); S.add(o); o.traverse((q) => q.layers.enable(0));
    const l = new THREE.DirectionalLight(0xffffff, 2.6); l.position.set(-0.4, 0.8, 1); S.add(l); S.add(new THREE.HemisphereLight(0xdfe8f2, 0x5a5046, 1.6)); if (MO.locker && MO.locker.studio) { S.environment = MO.locker.studio(); S.environmentIntensity = 1; }
    o.rotation.y = -ry; cam.position.set(at[0], at[1], at[2] + d); const old = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); r.setClearColor(0x000000, 0); r.setRenderTarget(rt); const ac = r.autoClear; r.autoClear = true; r.clear(); r.render(S, cam); r.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px); r.setRenderTarget(old); r.setClearColor(cc, ca); r.autoClear = ac; rt.dispose(); S.remove(o);
    const t = document.createElement('canvas'); t.width = W * 2; t.height = H * 2; const g = t.getContext('2d'), im = g.createImageData(W * 2, H * 2); for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) { const i = (y * W * 2 + x) * 4, j = ((H * 2 - 1 - y) * W * 2 + x) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = 255 * Math.pow(px[j + k] / 255, 1 / 2.2); im.data[i + 3] = px[j + 3]; } g.putImageData(im, 0, 0); c.getContext('2d').drawImage(t, 0, 0, W, H); }
  L.shot = shot;

  L.set = (worn) => { L.worn = worn || {}; L.dress(); };

})();
