/*
 * Explore, Eiffel Tower: the Trocadéro, across the river from it (see explore/ in README.md): the long pool with its water
 * cannons, the terraces and stairs that climb to the viewpoint, the statues along them and the Palais de Chaillot, all as
 * laid out for the exposition of 1937. Heights are above the foot of the tower. Statues are our own figures in the poses
 * and places of the real ones. Runs in the Web Worker after around.js.
 */
(function (G) {
  'use strict';
  const EX = G.EX, K = G.ASKit, P = EX.parts, L = EX.landmarks, X = L.extra, { set, at, stone, dark, white, steel, gold, block } = L.EI, PI = Math.PI;
  const pave = (b, v) => set(b, 'pale', 0.70 * (v || 1), 0.665 * (v || 1), 0.60 * (v || 1)), S2 = [-1, 1], RZ = 0.155;
  // a flat slab x0..x1, y0..y1 whose top is at h, its sides down to low; left out of sides: any of the letters w e s n
  const slab = (T, x0, x1, y0, y1, h, low, o) => { o = o || {}; const b = T.cell((x0 + x1) / 2, (y0 + y1) / 2).b, no = o.no || ''; stone(b, o.v || 0.94); if (!no.includes('w')) b.quad(x0, low, -y1, x0, low, -y0, x0, h, -y0, x0, h, -y1); if (!no.includes('e')) b.quad(x1, low, -y0, x1, low, -y1, x1, h, -y1, x1, h, -y0); if (!no.includes('s')) b.quad(x0, low, -y0, x1, low, -y0, x1, h, -y0, x0, h, -y0); if (!no.includes('n')) b.quad(x1, low, -y1, x0, low, -y1, x0, h, -y1, x1, h, -y1); (o.top || pave)(b); b.quad(x0, h, -y0, x1, h, -y0, x1, h, -y1, x0, h, -y1); (T.decks = T.decks || []); P.deck(T, x0, y0, 0, x0 - x1, 0, 0, y1 - y0, h); };
  // a stone rail: a low solid wall with a coping, along pts, standing on h (a number, or a rule)
  const rail = (T, pts, h, o) => { o = o || {}; const f = typeof h === 'function' ? h : () => h, H = o.h || 0.92; P.polywall(T, pts, { paint: b => stone(b, 0.96), h0: p => f(p) - (o.low || 0.1), h1: p => f(p) + H - 0.14, w: o.w || 0.42, step: o.step || 7 }); P.polywall(T, pts, { paint: b => stone(b, 1.08), h0: p => f(p) + H - 0.14, h1: p => f(p) + H, w: (o.w || 0.42) + 0.16, step: o.step || 7, open: true }); };
  const FL = { key: 'pale', tint: [0.80, 0.745, 0.65], tread: [0.82, 0.78, 0.70], cheek: 0.86, rise: RZ };
  const figure = (T, x, y, h, deg, name, sc, metal, base, w) => { const b = T.cell(x, y).b; P.stand(b, x, y, h, deg); stone(b, 1.0); w = w || 0.62; b.box(-w * 1.18, -0.6, -w * 1.18, w * 1.18, 0.16, w * 1.18, 'y'); b.box(-w, 0.16, -w, w, base - 0.1, w, 'yY'); b.box(-w * 1.1, base - 0.1, -w * 1.1, w * 1.1, base, w * 1.1, ''); at(b, 0, base, 0, _ => { b.scale(sc); if (metal === 'gold') set(b, 'gold', 0.80, 0.67, 0.45); else if (metal === 'bronze') set(b, 'bronze', 0.62, 0.72, 0.64); else stone(b, 1.05); P.mesh(b, name, metal || 'pale'); }); b.pop(); block(T, x, y, w * 1.4, 4, h, h + base + 2); };

  /* ==================== the pools and the cannons ==================== */
  // the outlines of the water, from the map; place.js gives the long pool two levels with them
  const HALF = [[2.3, 402.4], [5.0, 403.2], [7.8, 404.9], [10.1, 407.2], [11.6, 410.2], [12.4, 415.8], [12.3, 504.2]], ARC = [[11.3, 508.5], [10.4, 512.4], [9.1, 514.7], [6.2, 517.7], [3.4, 519.0]];
  const flip = r => r.map(p => [-p[0], p[1]]).reverse();
  X.push(T => {
    const J = T.jets = T.jets || [], q = T.detail > 1 ? 2 : 1, wet = b => set(b, 'pale', 0.50, 0.50, 0.46), rim = (pts, top, low, w) => { P.polywall(T, pts, { paint: b => stone(b, 0.92), h0: () => low, h1: () => top - 0.12, w: w - 0.14, step: 6 }); P.polywall(T, pts, { paint: b => stone(b, 1.08), h0: () => top - 0.12, h1: () => top, w, step: 6, open: true }); };
    rim([...flip(HALF), ...HALF], 2.98, 1.0, 0.8); for (const s of S2) rim([[s * 12.4, 504.0], [s * 29.9, 504.0], [s * 29.9, 508.6]], 2.98, 1.4, 0.7);
    { const b = T.cell(0, 450).b, lid = (r, h) => P.lid(b, EX.ringArea(r) > 0 ? r : r.slice().reverse(), h); set(b, 'concrete', 0.26, 0.34, 0.36); lid([...flip(HALF), ...HALF, [30, 504], [30, 509], ...ARC, ...flip(ARC), [-30, 509], [-30, 504]], 1.95); for (const s of S2) lid([[30, 508.8], [30, 513.2], [15.3, 513.2], [15.3, 519.8], [11.2, 519.8], [11.2, 523.9], [3.4, 523.9], ...ARC.slice().reverse()].map(p => [s * p[0], p[1]]), 3.7); }
    // the ledge with the cannons, its lip a long waterfall, and the wall behind it up to the terrace
    for (const s of S2) { const m = r => r.map(p => [s * p[0], p[1]]); P.polywall(T, m([[30, 508.8], ...ARC, [3.4, 523.8]]), { paint: wet, h0: () => 1.4, h1: () => 4.27, w: 0.8, step: 3 }); P.polywall(T, m([[30.2, 503.6], [30.2, 513.0], [15.3, 513.2], [15.3, 519.8], [11.2, 519.8], [11.2, 523.9], [3.4, 523.9]]), { paint: b => stone(b, 0.9), h0: () => 1.4, h1: () => 8.4, w: 0.5, step: 5 }); rail(T, m([[30.2, 513.3], [15.5, 513.45], [15.5, 520.0], [11.4, 520.0], [11.4, 524.1], [3.4, 524.1]]), 8.4, { h: 0.7 });
      P.along(m([[29.4, 508.3], ...ARC.map(p => [p[0] * 0.965, p[1] - 0.35])]), T.detail > 1 ? 0.42 : 0.8).forEach(p => J.push([p.x, p.y, 4.3, -1.66, (p.nx || 0) * 0, -0.28]));
      [[13.7, 510.9], [17.3, 510.9], [20.8, 510.9], [24.3, 510.9], [27.9, 510.9], [12.9, 514.4], [11.0, 517.2], [8.6, 519.6], [6.2, 521.4], [13.2, 517.4]].forEach(([x, y], i) => { x *= s; const b = T.cell(x, y).b; at(b, x, 3.7, -y, _ => { stone(b, 0.86); b.box(-0.62, 0, -0.95, 0.62, 0.95, 0.9, 'y'); set(b, 'bronze', 0.5, 0.6, 0.55); b.move(0, 0.95, 0.1); b.turn(-s * 0.05 * (i % 5)); b.pitch(PI / 2 - 0.80); b.lathe([[0.36, -0.7], [0.40, -0.3], [0.33, 0.2], [0.27, 1.5], [0.33, 1.56], [0.33, 1.72], [0.22, 1.72], [0.2, 1.2]], 14); }); const far = 44 - (y - 510) * 0.4, lx = -s * (Math.abs(x) - 4.5) * 0.5; for (let k = 0; k < q * 3; k++) J.push([x, y - 1.3, 5.75, 11.5, lx, -far]); }); }
    // water steps down the middle
    { const b = T.cell(0, 522).b, n = 9; for (let i = 0; i < n; i++) { const h0 = 8.15 - i * 0.62, y = 526 - i * 0.78; wet(b); b.box(-3.3, 1.4, -y - 0.6, 3.3, h0 - 0.62, -y + 0.78, 'y'); for (let x = -3; x <= 3; x += T.detail > 1 ? 0.5 : 1) J.push([x, y - 0.8, h0 - 0.55, -0.6, 0, -0.22]); } T.solidWalls.push([-3.4, 526.6, 3.4, 526.6]); }
    // columns of water down both sides of the pool, and arches thrown over it at its foot
    for (let i = 0; i < 12; i++) for (const s of S2) { const y = 417 + i * 7.6; if (i % 2 === 0) for (let k = 0; k < q; k++) J.push([s * 8.6, y, 2.65, 11.5, 0, 0]); J.push([s * 5.8, y + 3.8, 2.65, 3.8, 0, 0]); }
    for (let i = 0; i < 5; i++) for (const s of S2) J.push([s * 11.6, 411 + i * 1.9, 2.7, 2.7, -s * 8.2, 0]);
    // the half-moon pool at its foot
    const hm = T.place.areas.filter(a => a[0] === 'water' && a[2] === 1.35)[0]; if (hm) { const r = hm[1][0]; P.polywall(T, r.concat([r[0]]), { paint: b => stone(b, 1.0), h0: () => 0.2, h1: () => 1.6, w: 0.55, step: 6 }); const b = T.cell(0, 398).b; set(b, 'concrete', 0.26, 0.34, 0.36); P.lid(b, EX.ringArea(r) > 0 ? r : r.slice().reverse(), 1.0); [-14, -7, 0, 7, 14].forEach(x => J.push([x, 397.6 + x * x * 0.035, 1.4, 2.2, 0, 0])); }
  });

  /* ==================== terraces and stairs ==================== */
  X.push(T => {
    // the terrace over the cannons, with a square pool on either side
    const hole = s => [[s * 16.4, 520.4], [s * 22.9, 520.4], [s * 22.9, 531.2], [s * 12.4, 531.2], [s * 12.4, 524.5], [s * 16.4, 524.5]], b = T.cell(0, 530).b, rects = [[-30.3, -22.9, 513.2, 543.4], [22.9, 30.3, 513.2, 543.4], [-22.9, -15.4, 513.2, 520.4], [15.4, 22.9, 513.2, 520.4], [-22.9, 22.9, 531.2, 543.4], [-12.4, 12.4, 526.5, 531.2], [-12.4, -3.4, 524, 526.5], [3.4, 12.4, 524, 526.5]];
    rects.forEach(([x0, x1, y0, y1]) => { pave(b); b.quad(x0, 8.4, -y0, x1, 8.4, -y0, x1, 8.4, -y1, x0, 8.4, -y1); P.deck(T, x0, y0, 0, x0 - x1, 0, 0, y1 - y0, 8.4); });
    for (const s of S2) { const r = hole(s), c = r.concat([r[0]]); P.polywall(T, c, { paint: b => stone(b, 1.05), h0: () => 7.4, h1: () => 8.62, w: 0.5, step: 5 }); set(b, 'concrete', 0.26, 0.34, 0.36); P.lid(b, EX.ringArea(r) > 0 ? r : r.slice().reverse(), 7.75); T.jets.push([s * 19.6, 522.6, 8.2, 1.6, 0, 0], [s * 14.5, 529, 8.2, 1.6, 0, 0], [s * 21, 529.4, 8.2, 1.6, 0, 0]);
      const x = s * 17.6, y = 526.6; P.stand(b, x, y, 0, 180); stone(b, 0.98); b.box(-1.9, 7.6, -1.5, 1.9, 9.3, 1.5, 'y'); b.box(-2.05, 9.3, -1.65, 2.05, 9.5, 1.65, ''); gold(b); if (s < 0) { at(b, -0.75, 9.5, -0.1, _ => { b.scale(1.35); b.turn(0.2); P.mesh(b, 'cattle', 'gold'); }); at(b, 1.0, 9.5, 0.1, _ => { b.scale(1.05); b.turn(-0.25); P.mesh(b, 'cattle', 'gold'); }); } else for (const u of S2) at(b, u * 0.75, 9.5, 0, _ => { b.scale(1.18); b.turn(-u * 0.2); if (u < 0) b.mirror(); P.mesh(b, 'steed', 'gold'); }); b.pop(); }
    P.polywall(T, [[-30.3, 512.9], [-30.3, 543.6]], { paint: b => stone(b, 0.95), h0: () => 7, h1: p => Math.max(8.5, T.ground(-32.6, p.y) + 0.25), w: 0.5, step: 6 }); P.polywall(T, [[30.3, 543.6], [30.3, 512.9]], { paint: b => stone(b, 0.95), h0: () => 7, h1: p => Math.max(8.5, T.ground(32.6, p.y) + 0.25), w: 0.5, step: 6 });
    rail(T, [[-12.4, 524.2], [-3.2, 524.2], [-3.2, 526.7], [3.2, 526.7], [3.2, 524.2], [12.4, 524.2]], 8.4, { h: 0.78 });
    // up to the next terrace, and the walks at either side
    slab(T, -46, 46, 543.4, 572.7, 11.0, 7.8, { no: 'n' }); P.flight(T, T.cell(0, 541).b, 0, 543.5, 180, -9.6, 9.6, [[-0.1, 11.0], [0.2, 11.0], [5.4, 8.4]], Object.assign({ deep: 1.6 }, FL)); for (const s of S2) { rail(T, [[s * 10.1, 543.7], [s * 30.3, 543.7]], 11.0); P.flight(T, T.cell(s * 38, 542).b, s * 38.0, 543.5, 180, -7.65, 7.65, [[-0.1, 11.0], [0.2, 11.0], [1.8, T.ground(38, 541.6)]], Object.assign({}, FL, { cheek: 0 })); }
    // raised walks down both sides, between low walls, with steps at the bottom
    const hi = y => 3.5 + (Math.min(y, 571) - 407) * 0.0528; for (const s of S2) { rail(T, [[s * 46.2, 571.5], [s * 46.2, 406.6]], p => hi(p.y), { low: 2.4, h: 0.8 }); rail(T, [[s * 54.4, 571.5], [s * 54.4, 406.6]], p => hi(p.y), { low: 2.0, h: 0.8 }); P.flight(T, T.cell(s * 50.3, 404).b, s * 50.3, 407, 180, -3.9, 3.9, [[-1, 3.5], [0.3, 3.5], [5.6, T.ground(50, 400.8)]], Object.assign({ deep: 1.4 }, FL)); }
    slab(T, -22.2, 22.2, 572.6, 585.4, 12.0, 10.6, { no: 'nwe' }); P.flight(T, T.cell(0, 572).b, 0, 572.8, 180, -19.6, 19.6, [[-0.1, 12.0], [0.15, 12.0], [2.0, 11.0]], Object.assign({}, FL, { cheek: 0 })); for (const s of S2) rail(T, [[s * 19.9, 572.8], [s * 22.2, 572.8]], 12.0);
    // broad stairs climb outwards to a landing, then turn and climb again to the viewpoint
    for (const s of S2) { P.flight(T, T.cell(s * 32, 578).b, s * 42.2, 578.9, -s * 90, -6.1, 6.1, [[0, 15.5], [2.6, 15.5], [6.6, 13.75], [10.6, 13.75], [14.6, 12.0], [20.2, 12.0]], Object.assign({ deep: 3 }, FL));
      slab(T, Math.min(s * 42.1, s * 56), Math.max(s * 42.1, s * 56), 572.6, 584.9, 15.5, 9.6, {}); rail(T, [[s * 42.1, 572.8], [s * 55.8, 572.8], [s * 55.8, 575.6]], 15.5); rail(T, [[s * 55.8, 581.8], [s * 55.8, 584.9]], 15.5); P.flight(T, T.cell(s * 58, 578.7).b, s * 56, 578.7, s * 90, -2.9, 2.9, [[-0.1, 15.5], [0.4, 15.5], [6.6, T.ground(s * 62.8, 578.7)]], Object.assign({ deep: 1.4 }, FL));
      P.flight(T, T.cell(s * 49, 592).b, s * 49, 599.7, 180, -6.0, 6.0, [[0, 22.3], [1.0, 22.3], [6.4, 18.9], [8.2, 18.9], [13.6, 15.5], [14.9, 15.5]], Object.assign({ deep: 4.5 }, FL)); }
    // the viewpoint. Under its front edge are the tall windows of the theatre
    slab(T, -42.5, 42.5, 585.2, 617.5, 22.3, 12, { no: 'n', v: 0.98 }); for (const s of S2) { slab(T, Math.min(s * 42.5, s * 56), Math.max(s * 42.5, s * 56), 599.5, 617.5, 22.3, 13, { no: 'n' + (s > 0 ? 'w' : 'e') }); rail(T, [[s * 42.6, 585.4], [s * 42.6, 599.6]], 22.3, { h: 1.0 }); rail(T, [[s * 55.8, 599.7], [s * 55.8, 607.2]], 22.3, { h: 1.0 }); rail(T, [[s * 55.8, 612.8], [s * 55.8, 622]], 22.3, { h: 1.0 }); P.flight(T, T.cell(s * 60, 610).b, s * 56, 610, s * 90, -2.6, 2.6, [[-0.1, 22.3], [0.5, 22.3], [4.6, 19.8], [6.0, 19.8], [10.4, T.ground(s * 66.6, 610)]], Object.assign({ deep: 4 }, FL)); }
    rail(T, [[-42.6, 585.45], [42.6, 585.45]], 22.3, { h: 1.0, w: 0.6 });
    const f = T.cell(0, 584).b; at(f, 0, 12.0, -585.2, _ => { const n = 11, g = 74 / n; for (let i = 0; i <= n; i++) { const x = -37 + i * g; stone(f, 1.03); f.box(x - 0.75, 0, -0.2, x + 0.75, 9.1, 0.55, 'y'); if (i === n) break; set(f, 'pane', 0.42, 0.55, 0.66); f.quad(x + 0.75, 0.9, 0.08, x + g - 0.75, 0.9, 0.08, x + g - 0.75, 8.2, 0.08, x + 0.75, 8.2, 0.08); dark(f); for (let k = 1; k < 4; k++) f.box(x + 0.75 + k * (g - 1.5) / 4 - 0.04, 0.9, 0.06, x + 0.75 + k * (g - 1.5) / 4 + 0.04, 8.2, 0.16, 'yY'); for (let k = 0; k < 4; k++) f.box(x + 0.75, 0.86 + k * 2.43, 0.06, x + g - 0.75, 0.94 + k * 2.43, 0.15, 'xX'); } stone(f, 1.06); f.box(-42.5, 9.1, -0.2, 42.5, 10.3, 0.72, ''); });
    // two short flights from the viewpoint to the square, which is paved in pale and darker stone
    for (const s of S2) slab(T, Math.min(s * 27.4, s * 31), Math.max(s * 27.4, s * 31), 617.4, 632.8, 22.3, 20, { no: 'n' });
    slab(T, -27.5, 27.5, 619.3, 630.0, 23.4, 22, { no: 'nwe' }); P.flight(T, T.cell(0, 618).b, 0, 619.4, 180, -27.4, 27.4, [[-0.1, 23.4], [0.1, 23.4], [2.1, 22.3]], Object.assign({}, FL, { cheek: 0 })); P.flight(T, T.cell(0, 631).b, 0, 632.1, 180, -27.4, 27.4, [[-0.1, 24.5], [0.1, 24.5], [2.1, 23.4]], Object.assign({}, FL, { cheek: 0 })); P.deck(T, 0, 617.3, 0, -27.5, 27.5, 0, 0.3, 22.3);
    P.deck(T, 0, 632, 0, -28.6, 28.6, 0, 60, 24.5); const c = T.cell(0, 660).b, xs = [-28.6, -21.2, -20.2, -11.2, -10.2, -0.5, 0.5, 10.2, 11.2, 20.2, 21.2, 28.6], ys = [632]; while (ys[ys.length - 1] < 686) { const y = ys[ys.length - 1]; ys.push(y + 0.9, y + 8.9); } ys.push(692); for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) { const d = i % 2 === 0 || j % 2 === 1; if (d) set(c, 'pale', 0.50, 0.47, 0.43); else pave(c, ((i + j * 3) % 4 < 2 ? 1.05 : 0.98)); c.quad(xs[i - 1], 24.5, -ys[j - 1], xs[i], 24.5, -ys[j - 1], xs[i], 24.5, -ys[j], xs[i - 1], 24.5, -ys[j]); }
  });

  /* ==================== statues ==================== */
  X.push(T => {
    [639, 650, 660.6, 671.4].forEach((y, i) => { for (const s of S2) figure(T, s * 23.4, y, 24.5, -s * 90, 'gilt' + (i * 2 + (s > 0 ? 1 : 0)) % 3, 1.42, 'gold', 1.25, 0.66); });
    figure(T, 50, 606.4, 22.3, 180, 'apollo', 3.05, 'bronze', 2.5, 1.7); figure(T, -50, 606.4, 22.3, 180, 'hercules', 3.15, 'bronze', 2.5, 1.9);
    figure(T, -12.6, 538.6, 8.4, 180, 'homme', 3.7, null, 1.6, 1.3); figure(T, 12.6, 538.6, 8.4, 180, 'femme', 3.65, null, 1.6, 1.3); figure(T, -21, 574.2, 12.0, 180, 'femme', 1.5, null, 1.3, 0.7); figure(T, 21, 574.2, 12.0, 180, 'gilt1', 1.45, null, 1.3, 0.7);
    // two groups cut in stone at the foot of the pool
    [[-25.5, 'homme', 'gilt2'], [26, 'gilt0', 'homme']].forEach(([x, a, c]) => { const y = 415, g = T.ground(x, y), b = T.cell(x, y).b; P.stand(b, x, y, g, 180); stone(b, 0.98); b.box(-1.7, -0.6, -1.2, 1.7, 1.15, 1.2, 'y'); b.box(-1.8, 1.15, -1.3, 1.8, 1.3, 1.3, ''); b.box(-1.3, 1.3, -0.9, 1.3, 2.3, -0.1, 'y'); for (const [u, n] of [[-0.7, a], [0.72, c]]) at(b, u, 1.3, 0.25, _ => { b.scale(1.5); b.turn(-u * 0.4); stone(b, 1.05); P.mesh(b, n, 'pale'); }); b.pop(); block(T, x, y, 1.9, 4); });
    // lamps along the terraces
    [[-40, 588, 22.3], [40, 588, 22.3], [-14, 588, 22.3], [14, 588, 22.3], [-27, 547, 11], [27, 547, 11], [-44, 560, 11], [44, 560, 11], [-28, 516, 8.4], [28, 516, 8.4], [-44, 576, 15.5], [44, 576, 15.5]].forEach(([x, y, h]) => { const b = T.cell(x, y).b; at(b, x, h, -y, _ => { b.scale(1.15); K.lamp(b); }); T.lamps.push([x, y, h + 4.1]); block(T, x, y, 0.12, 4, h, h + 3); });
  });

  /* ==================== the Palais de Chaillot ==================== */
  L.chaillot = (T, B, no) => {
    const r = B.p[0], s = r.reduce((a, p) => a + p[0], 0) > 0 ? 1 : -1, near = r.map(p => Math.abs(p[0]) <= 73.6), cut = [], wing = []; r.forEach((p, i) => (near[i] ? cut : wing).push(p));
    const n = r.length, k0 = r.findIndex((p, i) => !near[i] && near[(i + n - 1) % n]), W = [], V = []; for (let i = 0; i < n; i++) { const j = (k0 + i) % n; (near[j] ? V : W).push(r[j]); }
    T.building(Object.assign({}, B, { p: [V], g: 23.4, h: 20.4, tw: [], bl: [] }), no); W.push([s * 70.3, W[W.length - 1][1]], [s * 70.3, W[0][1]]); T.building(Object.assign({}, B, { p: [W], h: 20.2, tw: [], bl: [] }), no);
    // a plain cornice round the top of each part, and tall bronze doors on the square
    const b = T.cell(s * 50, 655).b, ring = q => EX.ringArea(q) > 0 ? q : q.slice().reverse(), v = ring(V), hull = [[s * 27, 632], [s * 62.6, 632], [s * 62.6, 677.6], [s * 27, 677.6]];
    stone(b, 1.08); for (const [q, h] of [[v, 44.4], [ring(W), B.g + 20.8]]) { P.skin(b, q, h - 0.55, h + 0.25, 0.28); P.ledge(b, q, h + 0.25, -0.5, 0.28); P.ledge(b, q, h - 0.55, -0.1, 0.28, true); } void hull;
    [650, 655, 660].forEach(y => { const x = s * 27.5; P.stand(b, x, y - 0.2, 24.5, -s * 90); set(b, 'bronze', 0.55, 0.5, 0.4); b.box(-1.2, 0, -0.05, 1.2, 4.4, 0.12, 'y'); dark(b); b.box(-0.03, 0, 0.12, 0.03, 4.4, 0.15, 'y'); for (const u of S2) for (let i = 0; i < 4; i++) b.box(u * 0.6 - 0.42, 0.3 + i * 1.02, 0.12, u * 0.6 + 0.42, 1.1 + i * 1.02, 0.15, ''); stone(b, 1.05); b.box(-1.5, 4.4, -0.05, 1.5, 4.8, 0.4, ''); b.pop(); });
  };
})(typeof self !== 'undefined' ? self : this);
