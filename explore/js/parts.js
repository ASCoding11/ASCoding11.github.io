/*
 * Explore: parts for buildings modelled by hand (see explore/ in README.md): towers, temple fronts, iron fences, statues,
 * steps, lamp posts and benches. Runs in the Web Worker after build.js; each place's landmarks.js puts them to use.
 *
 * stand() moves the builder to a spot on the map facing a compass direction, so that x runs to the right of someone
 * looking at the thing, y up, and z out towards them.
 */
(function (G) {
  'use strict';
  const EX = G.EX, K = G.ASKit, PI = Math.PI, RAD = PI / 180, P = EX.parts = {};
  P.stand = (b, x, y, h, deg) => { const s = Math.sin(deg * RAD), c = Math.cos(deg * RAD); b.push(); b.move(x, h, -y); b.turn(Math.atan2(s, -c)); return b; };
  // from that frame back to the map
  P.frame = (ox, oy, deg) => { const s = Math.sin(deg * RAD), c = Math.cos(deg * RAD); return (x, z) => [ox - c * x + s * z, oy + s * x + c * z]; };
  P.block = (T, F, pts) => { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = F(p[0], p[1]), c = F(q[0], q[1]); T.solidWalls.push([a[0], a[1], c[0], c[1]]); }); };
  // somewhere to stand above the ground: in the frame at (ox, oy), from x0 to x1 and z0 to z1, h0 high at z0 and h1 at z1
  P.deck = (T, ox, oy, deg, x0, x1, z0, z1, h0, h1) => { (T.decks = T.decks || []).push([ox, oy, Math.sin(deg * RAD), Math.cos(deg * RAD), x0, x1, z0, z1, h0, h1 === undefined ? h0 : h1, Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) + 1]); };
  // a walk going out along z from the middle of its top edge, x0 to x1 wide: prof [[z, height], ...], steps wherever it drops
  // steeply. o: { key, tint, tread: the steps' own tint, deep: how far its sides go down, cheek: a low wall along each side, this high }
  P.flight = (T, b, ox, oy, deg, x0, x1, prof, o) => {
    o = o || {}; P.stand(b, ox, oy, 0, deg); b.set(o.key || 'granite'); const tn = o.tint || [1, 1, 1], tr = o.tread || tn, dp = o.deep || 0.7;
    for (let i = 1; i < prof.length; i++) { const [z0, h0] = prof[i - 1], [z1, h1] = prof[i], dh = h0 - h1, up = Math.abs(dh) > 0.08 && Math.abs(dh) / (z1 - z0) > 0.12;
      if (up) { const n = Math.max(1, Math.round(Math.abs(dh) / (o.rise || 0.155))); b.tint(...tr); b.push(); if (dh > 0) { b.move(0, h1, z1); b.steps(x0, x1, n, dh / n, (z1 - z0) / n); } else { b.move(0, h0, z0); b.turn(PI); b.steps(-x1, -x0, n, -dh / n, (z1 - z0) / n); } b.pop(); }
      else { b.tint(...tn); b.quad(x0, h1, z1, x1, h1, z1, x1, h0, z0, x0, h0, z0); }
      b.tint(...tn); if (!up) { b.quad(x1, h1 - dp, z1, x1, h0 - dp, z0, x1, h0, z0, x1, h1, z1); b.quad(x0, h0 - dp, z0, x0, h1 - dp, z1, x0, h1, z1, x0, h0, z0); } if (i === prof.length - 1) b.quad(x0, h1 - dp, z1, x1, h1 - dp, z1, x1, h1, z1, x0, h1, z1);
      P.deck(T, ox, oy, deg, x0, x1, z0, z1, h0, h1);
      if (o.cheek) for (const s of [x0 - 0.4, x1]) { b.tint(...tn); const H = o.cheek; b.quad(s, h0 + H, z0, s, h1 + H, z1, s + 0.4, h1 + H, z1, s + 0.4, h0 + H, z0); b.quad(s + 0.4, h1 - dp, z1, s + 0.4, h0 - dp, z0, s + 0.4, h0 + H, z0, s + 0.4, h1 + H, z1); b.quad(s, h0 - dp, z0, s, h1 - dp, z1, s, h1 + H, z1, s, h0 + H, z0); if (i === prof.length - 1) b.quad(s, h1 - dp, z1, s + 0.4, h1 - dp, z1, s + 0.4, h1 + H, z1, s, h1 + H, z1); if (i === 1) b.quad(s + 0.4, h0 - dp, z0, s, h0 - dp, z0, s, h0 + H, z0, s + 0.4, h0 + H, z0); } }
    if (o.cheek) { const F = P.frame(ox, oy, deg), a = prof[0][0], c = prof[prof.length - 1][0]; [x0 - 0.2, x1 + 0.2].forEach(x => P.wall(T, F, [x, a], [x, c])); } b.pop();
  };
  // a column with real flutes, n of them, cut e of its radius deep, from y0 up to y1
  P.fluted = (b, r0, r1, y0, y1, n, e) => {
    const m = b.detail > 1 ? 4 : 2, N = n * m, H = b.detail > 1 ? [0, 0.3, 0.62, 1] : [0, 0.5, 1], z = b.size, R = [], sw = 0.018; e = e || 0.055;
    H.forEach(t => { const r = r0 + (r1 - r0) * t + sw * r0 * Math.sin(PI * t), row = []; for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, u = i / m % 1, d = r * (1 - e * Math.sin(PI * u)), dr = -r * e * PI * n / (2 * PI) * Math.cos(PI * u), s = Math.sin(a), c = Math.cos(a), at = v => { let x = s * d - c * v, w = c * d + s * v; const l = Math.hypot(x, w); return [x / l, w / l]; }; row.push([d * s, y0 + (y1 - y0) * t, d * c, at(u === 0 ? r * e * n / 2 : dr), at(dr), a * r0 / z, (y0 + (y1 - y0) * t) / z]); } R.push(row); });
    for (let j = 1; j < R.length; j++) for (let i = 0; i < N; i++) { const p = R[j - 1][i], q = R[j - 1][i + 1], c = R[j][i + 1], d = R[j][i], v = (k, s) => { const nn = s ? k[3] : k[4]; b.vert(k[0], k[1], k[2], nn[0], 0, nn[1], k[5], k[6]); }; v(p, 0); v(q, 1); v(c, 1); v(p, 0); v(c, 1); v(d, 0); }
  };
  // points along a line on the map at most `step` apart, each with the way to its left (nx, ny) and how far along it is (s)
  P.along = (pts, step) => {
    const o = [], D = pts.slice(1).map((q, i) => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; }); let s = 0;
    pts.forEach((p, i) => { const a = D[Math.max(0, i - 1)], c = D[Math.min(D.length - 1, i)], mx = -(a[1] + c[1]), my = a[0] + c[0], l = Math.hypot(mx, my) || 1, k = 1 / Math.max(0.35, (-a[1] * mx + a[0] * my) / l); o.push({ x: p[0], y: p[1], nx: mx / l * k, ny: my / l * k, s }); if (i < D.length) { const n = Math.ceil(c[2] / step); for (let j = 1; j < n; j++) o.push({ x: p[0] + c[0] * c[2] * j / n, y: p[1] + c[1] * c[2] * j / n, nx: -c[1], ny: c[0], s: s + c[2] * j / n }); s += c[2]; } }); o.len = s; return o;
  };
  const flat4 = (b, a, c, d, e) => b.quad(a[0], a[2], -a[1], c[0], c[2], -c[1], d[0], d[2], -d[1], e[0], e[2], -e[1]);
  // a wall that holds up a bank, along a line whose ground the survey let down (RETAIN in the place's table). side: 1 if the bank is on the
  // left. o: { paint(b), top(p, high): its height, foot(p), cap: { paint, h, w }, bank(b): what grows on top, back, step }
  P.retain = (T, pts, side, o) => {
    const A = P.along(pts, o.step || 3), k = o.back || 3.5, off = (p, d, h) => [p.x + p.nx * side * d, p.y + p.ny * side * d, h]; A.forEach(p => { const u = off(p, k, 0), d = off(p, -1.2, 0); p.hi = T.ground(u[0], u[1]); p.lo = o.foot ? o.foot(p, A.len) : T.ground(d[0], d[1]); }); const sm = o.smooth || 9;   // the top runs smoothly, whatever bushes the survey met
    A.forEach(p => { let t = 0, n = 0; A.forEach(q => { const w = 1 - Math.abs(q.s - p.s) / sm; if (w > 0) { t += w * q.hi; n += w; } }); p.t = o.top ? o.top(p, t / n, A.len) : t / n + 0.12; });
    for (let i = 1; i < A.length; i++) {
      let p = A[i - 1], q = A[i]; if (side < 0) [p, q] = [q, p]; const b = T.cell((p.x + q.x) / 2, (p.y + q.y) / 2).b, tn = o.thick || 0.4; o.paint(b); flat4(b, off(p, 0, p.lo - 0.6), off(q, 0, q.lo - 0.6), off(q, 0, q.t), off(p, 0, p.t));
      if (o.cap) { const c = o.cap; c.paint(b); const w = c.w || 0.5, f = -0.07; flat4(b, off(p, f, p.t), off(q, f, q.t), off(q, f, q.t + c.h), off(p, f, p.t + c.h)); flat4(b, off(q, f, q.t), off(p, f, p.t), off(p, 0, p.t), off(q, 0, q.t)); flat4(b, off(p, f, p.t + c.h), off(q, f, q.t + c.h), off(q, w, q.t + c.h), off(p, w, p.t + c.h)); flat4(b, off(q, w, q.hi - 0.4), off(p, w, p.hi - 0.4), off(p, w, p.t + c.h), off(q, w, q.t + c.h)); }
      if (o.bank) { o.bank(b); const e = o.cap ? 0.1 : 0; flat4(b, off(p, e, Math.min(p.t, p.hi + 0.08)), off(q, e, Math.min(q.t, q.hi + 0.08)), off(q, k, q.hi + 0.02), off(p, k, p.hi + 0.02)); } T.solidWalls.push([p.x, p.y, q.x, q.y]);
      if (i === 1 || i === A.length - 1) { const e = i === 1 ? A[0] : A[A.length - 1], f = i === 1 ? 1 : -1; o.paint(b); const c = [off(e, 0, e.lo - 0.6), off(e, k, Math.min(e.lo, e.hi) - 0.6), off(e, k, e.hi), off(e, 0, Math.min(e.t, e.hi + 0.08))]; if (f * side > 0) c.reverse(); flat4(b, ...c); }
    } return A;
  };
  // a free-standing wall along a line: o { paint(b), h0(p), h1(p): its foot and its top, w: how thick, step, open: no collision }
  P.along3 = P.polywall = (T, pts, o) => { const A = P.along(pts, o.step || 4), w = (o.w || 0.5) / 2, off = (p, d, h) => [p.x + p.nx * d, p.y + p.ny * d, h]; for (let i = 1; i < A.length; i++) { const p = A[i - 1], q = A[i], b = T.cell((p.x + q.x) / 2, (p.y + q.y) / 2).b, a0 = o.h0(p), a1 = o.h1(p), c0 = o.h0(q), c1 = o.h1(q); o.paint(b); flat4(b, off(p, -w, a0), off(q, -w, c0), off(q, -w, c1), off(p, -w, a1)); flat4(b, off(q, w, c0), off(p, w, a0), off(p, w, a1), off(q, w, c1)); flat4(b, off(p, -w, a1), off(q, -w, c1), off(q, w, c1), off(p, w, a1)); if (i === 1) flat4(b, off(p, w, a0), off(p, -w, a0), off(p, -w, a1), off(p, w, a1)); if (i === A.length - 1) flat4(b, off(q, -w, c0), off(q, w, c0), off(q, w, c1), off(q, -w, c1)); if (!o.open) T.solidWalls.push([p.x, p.y, q.x, q.y]); } return A; };
  // a paved way between two lines on the map with the same number of points, h(x, y) high, that you can walk on
  P.ribbon = (T, A, B, h, paint) => { for (let i = 1; i < A.length; i++) { const p = A[i - 1], q = A[i], c = B[i], d = B[i - 1], mx = (p[0] + q[0] + c[0] + d[0]) / 4, my = (p[1] + q[1] + c[1] + d[1]) / 4, b = T.cell(mx, my).b, z = v => [v[0], v[1], h(v[0], v[1])], o = (q[0] - p[0]) * (d[1] - p[1]) - (q[1] - p[1]) * (d[0] - p[0]) > 0; paint(b); if (o) flat4(b, z(p), z(q), z(c), z(d)); else flat4(b, z(q), z(p), z(d), z(c));
    const e0 = [(p[0] + d[0]) / 2, (p[1] + d[1]) / 2], e1 = [(q[0] + c[0]) / 2, (q[1] + c[1]) / 2], L = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), g = Math.atan2(e1[0] - e0[0], e1[1] - e0[1]) / RAD, w = Math.max(Math.hypot(p[0] - d[0], p[1] - d[1]), Math.hypot(q[0] - c[0], q[1] - c[1])) / 2; P.deck(T, e0[0], e0[1], g, -w, w, -0.8, L + 0.8, h(...e0), h(...e1)); } };
  P.quad = flat4;
  P.wall = (T, F, a, c) => { const p = F(a[0], a[1]), q = F(c[0], c[1]); T.solidWalls.push([p[0], p[1], q[0], q[1]]); };
  const gothic = o => K.gothic(Object.assign({ recess: 0.4 }, o));

  /*
   * A square Gothic tower standing on y = 0, h to its roof. o: { key, tint, trim, half, h, foot (how far the walls go on
   * down), win(side) -> openings with x measured from the middle, bands: heights of string courses, turret: { r, h, top,
   * capH } at the corners, pin: { s, shaft, spire } instead, mid: a small pinnacle in the middle of each side,
   * front(side): more to draw on a side }
   */
  P.tower = (b, o) => {
    const H = o.half, W = H * 2, h = o.h, tr = o.trim || [1, 1, 1], col = () => { b.set(o.key); b.tint(...o.tint); }, stone = () => { b.set('trim'); b.tint(...tr); };
    for (let k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(-H, 0, H); col(); const ops = (o.win ? o.win(k) : []).map(q => Object.assign({}, q, { x: q.x + H }));
      if (o.foot) b.quad(0, -o.foot, 0, W, -o.foot, 0, W, 0, 0, 0, 0, 0); b.wall(W, h, 0.9, ops, { sides: false, holeTint: 0.85 });
      stone(); (o.bands || []).forEach(y => b.course(0, W, y, 0.3, 0.13)); if (o.front) o.front(k, b, H, col, stone);
      col(); b.push(); b.move(0, h, 0); b.battlement(W, 0.5, { base: 0.7, merlon: 0.95, mw: 1.05, cw: 0.7 }); b.pop();
      if (o.mid) { b.push(); b.move(H, h + 0.6, -0.25); stone(); b.pinnacle(o.mid.s, o.mid.shaft, o.mid.spire); b.pop(); }
      b.pop();
    }
    b.set('lead'); b.tint(0.8); b.quad(-H, h + 0.05, H, H, h + 0.05, H, H, h + 0.05, -H, -H, h + 0.05, -H);
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(c => {
      b.push(); b.move(c[0] * (H - 0.05), 0, c[1] * (H - 0.05));
      if (o.turret) { col(); if (o.foot) b.prism(8, o.turret.r, o.turret.r, -o.foot, 0, PI / 8, ''); b.turret(o.turret.r, o.turret.h, { bands: (o.bands || []).concat(o.turret.h - 0.3), top: o.turret.top || 'cren', capH: o.turret.capH }); }
      if (o.pin) { col(); const s = o.pin.s; b.box(-s / 2 - 0.25, -(o.foot || 0), -s / 2 - 0.25, s / 2 + 0.25, h * 0.55, s / 2 + 0.25, 'y'); b.box(-s / 2, h * 0.55, -s / 2, s / 2, h, s / 2, 'y'); stone(); b.quad(-s / 2 - 0.25, h * 0.55, s / 2 + 0.25, s / 2 + 0.25, h * 0.55, s / 2 + 0.25, s / 2, h * 0.55 + 0.6, s / 2, -s / 2, h * 0.55 + 0.6, s / 2); b.push(); b.move(0, h, 0); b.pinnacle(s, o.pin.shaft, o.pin.spire); b.pop(); }
      b.pop();
    });
  };
  P.gothic = gothic;

  /* ---------- classical ---------- */
  // a column on y = 0: order 'ionic' or 'doric', r at the foot, h with its capital. Its many flat sides read as flutes.
  P.column = (b, r, h, order) => {
    const n = b.detail > 1 ? 24 : 16, cap = order === 'doric' ? r * 0.9 : r * 1.0, base = order === 'doric' ? 0 : r * 0.62, top = r * 0.84, H = h - cap;
    if (base) { b.box(-r * 1.36, 0, -r * 1.36, r * 1.36, base * 0.35, r * 1.36, 'y'); b.lathe([[r * 1.32, base * 0.35], [r * 1.38, base * 0.5], [r * 1.3, base * 0.66], [r * 1.12, base * 0.74], [r * 1.2, base * 0.88], [r * 1.04, base]], n); }
    b.lathe([[r, base], [r * 0.99, base + (H - base) * 0.33], [r * 0.93, base + (H - base) * 0.68], [top, H]], n, true);
    if (order === 'doric') { b.lathe([[top, H - 0.06], [top * 1.08, H], [r * 1.24, H + cap * 0.5]], n); b.box(-r * 1.28, H + cap * 0.5, -r * 1.28, r * 1.28, h, r * 1.28); return; }
    b.lathe([[top, H], [top * 1.14, H + cap * 0.18], [top * 1.2, H + cap * 0.3]], n); b.box(-r * 1.1, H + cap * 0.3, -r * 1.02, r * 1.1, H + cap * 0.72, r * 1.02, 'y'); b.box(-r * 1.22, H + cap * 0.76, -r * 1.14, r * 1.22, h, r * 1.14);
    for (let k = -1; k <= 1; k += 2) { b.push(); b.move(k * r * 1.06, H + cap * 0.32, -r * 1.06); b.pitch(PI / 2); b.lathe([[0.001, 0], [r * 0.42, 0], [r * 0.42, r * 2.12], [0.001, r * 2.12]], 12); b.pop(); }
  };
  // a temple front: columns between y = 0 and h, the entablature and pediment they carry, its face at z = 0, going back d
  P.portico = (b, o) => {
    const { w, h, d, n, r } = o, e = o.ent || h * 0.22, ph = o.rise || w * 0.19, half = w / 2, x0 = half - r * 1.3, wall = () => { b.set(o.key || 'marble'); b.tint(...(o.tint || [1, 1, 1])); }; wall();
    for (let i = 0; i < n; i++) { b.push(); b.move(-x0 + i * 2 * x0 / (n - 1), 0, -r * 1.3); P.column(b, r, h, o.order || 'ionic'); b.pop(); }
    if (o.returns !== false && d > r * 6) for (let s = -1; s <= 1; s += 2) { const m = Math.max(1, Math.round(d / (2 * x0 / (n - 1))) - 1); for (let i = 1; i <= m; i++) { b.push(); b.move(s * x0, 0, -r * 1.3 - i * (d - r * 1.3) / (m + 1)); P.column(b, r, h, o.order || 'ionic'); b.pop(); } }
    b.box(-half, h, -d, half, h + e * 0.36, 0, 'z'); b.box(-half + 0.04, h + e * 0.36, -d, half - 0.04, h + e * 0.76, -0.05, 'z');
    if ((o.order || '') === 'doric' && b.detail > 0) for (let i = 0; i < n * 2 - 1; i++) { const x = -x0 + i * x0 / (n - 1); b.box(x - r * 0.5, h + e * 0.36, -0.05, x + r * 0.5, h + e * 0.76, 0.03, 'z'); }
    const cor = [[0, h + e * 0.76], [0.1, h + e * 0.76], [0.14, h + e * 0.84], [0.42, h + e * 0.88], [0.46, h + e], [0, h + e]]; b.run(cor, -half - 0.44, half + 0.44); for (let s = -1; s <= 1; s += 2) { b.push(); b.move(s * half, 0, s > 0 ? 0 : -d); b.turn(s * PI / 2); b.run(cor, 0, d); b.pop(); }
    b.extrude([[-half, h + e], [half, h + e], [0, h + e + ph]], [], -0.6, -0.22, { sides: false, back: true }); const l = Math.hypot(half + 0.5, ph + 0.1), a = Math.atan2(ph + 0.1, half + 0.5);
    for (let s = -1; s <= 1; s += 2) { b.push(); b.move(s * (half + 0.5), h + e, 0); if (s > 0) b.mirror(); b.roll(a); b.run([[-0.7, 0], [0.3, 0], [0.44, 0.1], [0.48, 0.26], [-0.7, 0.26]], 0, l + 0.04); b.pop(); }
    b.set(o.roof || 'lead'); b.tint(0.85); const y1 = h + e + 0.27, y2 = h + e + ph + 0.36, z = 0.4, rl = o.roofLen || d; b.quad(half + 0.5, y1, z, half + 0.5, y1, -rl, 0, y2, -rl, 0, y2, z); b.quad(-half - 0.5, y1, -rl, -half - 0.5, y1, z, 0, y2, z, 0, y2, -rl); wall(); b.quad(-half, h, -d, half, h, -d, half, h, 0, -half, h, 0);
    return { ent: h + e, top: y2 };
  };

  /* ---------- walls built up in bands ---------- */
  // Around an outline on the map (its corners in order, anticlockwise), pushed out by d: a wall from y0 to y1, and a level
  // strip at height y from one distance out to another (a ledge or a soffit). The builder must be on the map, not in a stand().
  const ccw = r => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? r.slice().reverse() : r; };
  P.skin = (b, ring, y0, y1, d) => { const r = d ? K.offsetPts(ring, d) : ring; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; b.quad(p[0], y0, -p[1], q[0], y0, -q[1], q[0], y1, -q[1], p[0], y1, -p[1]); }); };
  P.ledge = (b, ring, y, d0, d1, down) => { const o = K.offsetPts(ring, Math.max(d0, d1)), n = K.offsetPts(ring, Math.min(d0, d1)); ring.forEach((_, i) => { const j = (i + 1) % ring.length, e = [o[i], o[j], n[j], n[i]]; if (down) e.reverse(); b.quad(e[0][0], y, -e[0][1], e[1][0], y, -e[1][1], e[2][0], y, -e[2][1], e[3][0], y, -e[3][1]); }); };
  P.lid = (b, ring, y) => { b.push(); b.move(0, y, 0); b.pitch(-PI / 2); b.extrude(ring, [], -0.3, 0, { sides: false }); b.pop(); };
  // bands from the ground up: [y0, y1, paint(b), how far out, glazing bars this far apart]
  P.bands = (b, ring, g, list) => {
    ring = ccw(ring); list.forEach((q, i) => {
      const [y0, y1, paint, d, bar] = q, up = list[i + 1]; paint(b); P.skin(b, ring, g + y0, g + y1, d || 0); if (up && (up[3] || 0) !== (d || 0)) { const out = up[3] || 0; (out > (d || 0) ? up[2] : paint)(b); P.ledge(b, ring, g + y1, d || 0, out, out > (d || 0)); }
      if (bar) { const r = K.offsetPts(ring, (d || 0) + 0.02); b.set('panel'); b.tint(0.42, 0.44, 0.47); r.forEach((p, k) => { const c = r[(k + 1) % r.length], l = Math.hypot(c[0] - p[0], c[1] - p[1]), n = Math.round(l / bar); if (n < 1) return; b.push(); b.move(p[0], g, -p[1]); b.turn(Math.atan2(c[1] - p[1], c[0] - p[0])); for (let m = 0; m < n; m++) b.box(m * l / n - 0.045, y0, -0.05, m * l / n + 0.045, y1, 0.09, 'yYz'); b.pop(); }); }
    });
  };

  /* ---------- figures sculpted beforehand (statues.bin, made by the place's sculpt script) ---------- */
  // the file is packed by .github/scripts/explore/meshpack.py, and any change there needs the same change here: a uint32 (how long the list is), the list
  // [{ n: name, s: metres to a step, v: corners, t: triangles, c: steps, f: far joins }], then for each its steps, far joins, corners, normals and lightness.
  // A figure is told as a walk over its skin: each step adds one triangle across an open edge, so nearly every corner is guessed from the triangle before
  // and only the small miss is in the file. Every figure comes back exactly as it was sculpted.
  EX.readMeshes = buf => {
    const u = new Uint8Array(buf), out = {}; let at = 4 + new DataView(buf).getUint32(0, true);
    for (const m of JSON.parse(new TextDecoder().decode(u.subarray(4, at)))) {
      const V = m.v, M = m.t * 3, F = at + m.c, A = F + 3 * m.f, N = A + 6 * V, S = N + 3 * V; let c = at; at = S + V;
      const p = new Int16Array(V * 3), q = new Int8Array(V * 4), i = new (V > 65535 ? Uint32Array : Uint16Array)(M);
      // the open edges, each a link in a ring round a hole still to fill: from, to, the corner across, the edge before, the edge after, done with
      const from = new Int32Array(M), to = new Int32Array(M), across = new Int32Array(M), before = new Int32Array(M), after = new Int32Array(M), dead = new Uint8Array(M);
      const leaves = new Int32Array(V), todo = [];   // leaves: the open edge that starts at a corner
      let nv = 0, ne = 0, nf = 0, n = 0;
      const edge = (a, b, o) => { from[ne] = a; to[ne] = b; across[ne] = o; return ne++; }, link = (a, b) => { after[a] = b; before[b] = a; };
      const corner = (a, b, o) => {
        for (let k = 0; k < 3; k++) { const z = u[A + 2 * k * V + nv] | u[A + (2 * k + 1) * V + nv] << 8, g = a < 0 ? (nv ? p[nv * 3 - 3 + k] : 0) : p[a * 3 + k] + p[b * 3 + k] - p[o * 3 + k]; p[nv * 3 + k] = g + (z >> 1 ^ -(z & 1)); }
        return nv++;
      };
      while (n < M) {
        let e = -1; while (todo.length && e < 0) { e = todo.pop(); if (dead[e]) e = -1; }
        if (e < 0) {   // a new piece
          const a = corner(-1), b = corner(-1), w = corner(-1), x = edge(a, b, w), y = edge(b, w, a), z = edge(w, a, b);
          link(x, y); link(y, z); link(z, x); leaves[a] = x; leaves[b] = y; leaves[w] = z; todo.push(z, y, x); i[n++] = a; i[n++] = b; i[n++] = w; continue;
        }
        const step = u[c++]; dead[e] = 1; if (step === 4) continue;   // 4: the skin ends here
        const a = from[e], b = to[e], P = before[e], Q = after[e]; let w, x, y;
        if (step === 0 || step === 5) {   // 0: a new corner; 5: one met earlier, further off
          let f = -1; if (step) { w = nv - 1 - (u[F + nf] | u[F + m.f + nf] << 8 | u[F + 2 * m.f + nf] << 16); nf++; f = leaves[w]; } else w = corner(a, b, across[e]);
          x = edge(a, w, b); y = edge(w, b, a); link(P, x); link(y, Q);
          if (f >= 0 && !dead[f] && from[f] === w) { const g = before[f]; link(x, f); link(g, y); } else { link(x, y); leaves[w] = y; }
          leaves[a] = x; todo.push(x, y);
        } else if (step === 3) { w = from[P]; dead[P] = dead[Q] = 1; }   // 3: closes the hole
        else if (step === 1) { w = from[P]; dead[P] = 1; x = edge(w, b, a); link(before[P], x); link(x, Q); leaves[w] = x; todo.push(x); }   // 1: the edge before
        else { w = to[Q]; dead[Q] = 1; x = edge(a, w, b); link(P, x); link(x, after[Q]); leaves[a] = x; todo.push(x); }   // 2: the edge after
        i[n++] = b; i[n++] = a; i[n++] = w;
      }
      const sum = new Float64Array(V * 3);   // the guess for a normal: the way the triangles round the corner face
      for (let t = 0; t < M; t += 3) {
        const a = i[t] * 3, b = i[t + 1] * 3, w = i[t + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[w] - p[a], y2 = p[w + 1] - p[a + 1], z2 = p[w + 2] - p[a + 2];
        const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
        sum[a] += x; sum[a + 1] += y; sum[a + 2] += z; sum[b] += x; sum[b + 1] += y; sum[b + 2] += z; sum[w] += x; sum[w + 1] += y; sum[w + 2] += z;
      }
      for (let j = 0, l = 0; j < V; j++) {
        const x = sum[j * 3], y = sum[j * 3 + 1], z = sum[j * 3 + 2], d = Math.sqrt(x * x + y * y + z * z) || 1;
        for (let k = 0; k < 3; k++) q[j * 4 + k] = Math.floor(sum[j * 3 + k] * 127 / d + .5) + u[N + k * V + j];
        q[j * 4 + 3] = l += u[S + j];
      }
      out[m.n] = { p, q, i, s: m.s };
    }
    return out;
  };
  P.mesh = (b, name, key, skip, paint) => {   // skip(x, y, z, nx, ny, nz): triangles to leave out; paint(x, y, z): a corner's own colour
    const m = EX.meshes && EX.meshes[name]; if (!m) return; const k = m.s, z = K.SIZES[key] || 1, p = m.p, q = m.q; b.set(key); const T0 = [b.cr, b.cg, b.cb];   // a fourth number beside a corner's normal says how light it is there: folds hold the dirt
    for (let t = 0; t < m.i.length; t += 3) { let a = 0, c = 0, d = 0; for (let j = 0; j < 3; j++) { const v = m.i[t + j] * 4; a += q[v]; c += q[v + 1]; d += q[v + 2]; } const ax = Math.abs(a), ay = Math.abs(c), az = Math.abs(d), w = ay > ax && ay > az ? 1 : ax > az ? 0 : 2; if (skip) { const n = Math.hypot(a, c, d) || 1, e = i => (p[m.i[t] * 3 + i] + p[m.i[t + 1] * 3 + i] + p[m.i[t + 2] * 3 + i]) * k / 3; if (skip(e(0), e(1), e(2), a / n, c / n, d / n)) continue; } for (let j = 0; j < 3; j++) { const v = m.i[t + j], x = p[v * 3] * k, y = p[v * 3 + 1] * k, e = p[v * 3 + 2] * k, sh = q[v * 4 + 3], c0 = paint ? paint(x, y, e).map(v => v * 255) : T0; if (sh > 0) { b.cr = c0[0] * sh / 127; b.cg = c0[1] * sh / 127; b.cb = c0[2] * sh / 127; } else if (paint) [b.cr, b.cg, b.cb] = c0; b.vert(x, y, e, q[v * 4] / 127, q[v * 4 + 1] / 127, q[v * 4 + 2] / 127, (w === 0 ? e : x) / z, (w === 1 ? e : y) / z); } } [b.cr, b.cg, b.cb] = T0;
  };
  // carved or painted lettering, in the builder's own frame: the middle of the lines at x, y, z, facing out along z
  P.label = (T, b, x, y, z, w, h, lines, o) => { const m = b.m, d = (i, j, k) => [m[0] * i + m[1] * j + m[2] * k, m[4] * i + m[5] * j + m[6] * k, m[8] * i + m[9] * j + m[10] * k], p = d(x, y, z), r = d(1, 0, 0), u = d(0, 1, 0), s = Math.hypot(...r); (T.labels = T.labels || []).push(Object.assign({ t: lines ? [].concat(lines) : [], at: [p[0] + m[3], p[1] + m[7], p[2] + m[11]], r: r.map(v => v / s), u: u.map(v => v / s), w: w * s, h: h * s, px: 90 }, o)); };

  /* ---------- on the ground ---------- */
  // an iron fence between stone posts along the line from p to q on the map, left open wherever a walk goes through
  P.fence = (T, p, q, o) => {
    o = o || {}; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / (o.bay || 3.2))), s = L / n, tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L, hh = o.h || 1.7, cut = (a, c) => T.place.ways.some(w => { const v = w[4]; for (let i = 1; i < v.length; i++) { const r = v[i - 1], t = v[i], d = (a[0] - c[0]) * (r[1] - t[1]) - (a[1] - c[1]) * (r[0] - t[0]); if (Math.abs(d) < 1e-6) continue; const u = ((a[0] - r[0]) * (r[1] - t[1]) - (a[1] - r[1]) * (r[0] - t[0])) / d, m = ((a[0] - r[0]) * (a[1] - c[1]) - (a[1] - r[1]) * (a[0] - c[0])) / d; if (u > -0.35 && u < 1.35 && m >= 0 && m <= 1) return true; } return false; });
    let was = false; for (let i = 0; i <= n; i++) {
      const x = p[0] + tx * s * i, y = p[1] + ty * s * i, e = [x + tx * s, y + ty * s], open = i === n || cut([x, y], e), c = T.cell(x, y), b = c.b, g = T.ground(x, y);
      if (!open || was) { b.push(); b.move(x, g, -y); b.turn(Math.atan2(ty, tx)); if (i % (o.every || 3) === 0 || open !== !was) { b.set('trim'); b.tint(...(o.tint || [0.9, 0.86, 0.8])); b.box(-0.2, -0.5, -0.2, 0.2, hh + 0.12, 0.2, 'y'); b.box(-0.26, hh + 0.12, -0.26, 0.26, hh + 0.24, 0.26); b.taper(-0.2, hh + 0.24, -0.2, 0.2, hh + 0.42, 0.2, 0.18, 0.18, 'y'); } else { b.set('iron'); b.tint(1); b.box(-0.03, -0.2, -0.03, 0.03, hh + 0.1, 0.03, 'y'); } b.pop(); }
      if (!open) { const g1 = T.ground(e[0], e[1]); b.push(); b.move(x, g, -y); b.turn(Math.atan2(ty, tx)); b.set('iron'); b.tint(1); const r = (y0, y1) => { b.quad(0, y0, 0.02, s, y0 + g1 - g, 0.02, s, y1 + g1 - g, 0.02, 0, y1, 0.02); b.quad(s, y0 + g1 - g, -0.02, 0, y0, -0.02, 0, y1, -0.02, s, y1 + g1 - g, -0.02); b.quad(0, y1, 0.02, s, y1 + g1 - g, 0.02, s, y1 + g1 - g, -0.02, 0, y1, -0.02); }; r(0.14, 0.18); r(hh - 0.24, hh - 0.2);
        const m = Math.round(s / (T.detail > 1 ? 0.14 : 0.2)); for (let k = 1; k < m; k++) { const u = k / m, bx = u * s, by = (g1 - g) * u; b.box(bx - 0.009, by + 0.06, -0.009, bx + 0.009, by + hh, 0.009, 'yY'); if (T.detail > 1) b.taper(bx - 0.018, by + hh, -0.018, bx + 0.018, by + hh + 0.09, 0.018, 0.018, 0.018, 'y'); } b.pop(); T.solidWalls.push([x, y, e[0], e[1]]); }
      was = !open;
    }
  };
  // a flight of steps coming down towards z from the top edge at z = 0, y = top, to the ground at y = 0, with solid cheeks
  P.stairs = (b, half, top, o) => { o = o || {}; const n = Math.max(1, Math.round(top / 0.16)), tr = o.tread || 0.36, len = n * tr; b.push(); b.move(0, 0, len); b.steps(-half, half, n, top / n, tr); b.pop(); if (o.cheek) for (let s = -1; s <= 1; s += 2) { b.push(); if (s < 0) b.mirror(); b.box(half, -1, -0.1, half + o.cheek, top + 0.12, len * 0.6, 'y'); b.box(half, -1, len * 0.6, half + o.cheek, top * 0.5, len + 0.2, 'y'); b.pop(); } return len; };
  // a robed figure in bronze or stone, about 1.9 m tall for scale 1, one arm raised if asked
  P.figure = (b, k, raised) => {
    b.push(); b.scale(k); const n = b.detail > 1 ? 14 : 9;
    b.loft([{ p: [0, 0, 0], r: [0.34, 0.27] }, { p: [0, 0.25, 0.01], r: [0.33, 0.25] }, { p: [0, 0.7, 0.02], r: [0.27, 0.2] }, { p: [0, 1.0, 0.0], r: [0.24, 0.17] }, { p: [0, 1.25, 0.0], r: [0.27, 0.18] }, { p: [0, 1.45, -0.01], r: [0.27, 0.16] }, { p: [0, 1.55, 0], r: [0.13, 0.11] }, { p: [0, 1.6, 0.01], r: [0.075, 0.075] }], n, {});
    b.loft([{ p: [0, 1.57, 0.01], r: 0.07 }, { p: [0, 1.66, 0.02], r: [0.095, 0.11] }, { p: [0, 1.76, 0.02], r: [0.1, 0.125] }, { p: [0, 1.85, 0.0], r: [0.08, 0.1] }, { p: [0, 1.89, 0], r: 0.03 }], n, { capEnd: true });
    b.loft([{ p: [0.24, 1.44, 0], r: 0.09 }, { p: [0.36, 1.2, 0.05], r: 0.085 }, { p: [0.34, 0.98, 0.2], r: 0.075 }, { p: [0.24, 0.98, 0.33], r: 0.055 }], 7, { capEnd: true });
    b.loft(raised ? [{ p: [-0.24, 1.44, 0], r: 0.09 }, { p: [-0.42, 1.42, 0.14], r: 0.085 }, { p: [-0.5, 1.6, 0.34], r: 0.07 }, { p: [-0.48, 1.78, 0.4], r: 0.045 }] : [{ p: [-0.24, 1.44, 0], r: 0.09 }, { p: [-0.35, 1.18, 0], r: 0.085 }, { p: [-0.33, 0.92, 0.12], r: 0.07 }, { p: [-0.29, 0.8, 0.16], r: 0.05 }], 7, { capEnd: true });
    b.pop();
  };
  P.plinth = (b, s, h, key, tint) => { b.set(key || 'granite'); b.tint(...(tint || [0.8, 0.78, 0.76])); b.box(-s * 0.72, -0.5, -s * 0.72, s * 0.72, h * 0.14, s * 0.72, 'y'); b.box(-s / 2, h * 0.14, -s / 2, s / 2, h * 0.9, s / 2, 'yY'); b.box(-s * 0.6, h * 0.9, -s * 0.6, s * 0.6, h, s * 0.6); };
  P.bench = b => { b.set('wood'); b.tint(1.0, 0.9, 0.78); for (let i = 0; i < 4; i++) b.box(-0.9, 0.43, -0.2 + i * 0.12, 0.9, 0.46, -0.1 + i * 0.12); for (let i = 0; i < 3; i++) b.box(-0.9, 0.58 + i * 0.13, -0.27 - i * 0.02, 0.9, 0.68 + i * 0.13, -0.24 - i * 0.02); b.set('iron'); b.tint(1); [-0.8, 0, 0.8].forEach(x => { b.box(x - 0.025, 0, 0.2, x + 0.025, 0.43, 0.25); b.box(x - 0.025, 0, -0.27, x + 0.025, 0.95, -0.22); b.box(x - 0.025, 0.39, -0.25, x + 0.025, 0.43, 0.25); }); };

  // stone kerbs round the fountains and small pools on the map
  P.rims = (T, o) => { o = o || {}; T.place.areas.forEach(q => { if (q[0] !== 'water') return; const r = q[1][0]; let a = 0, x = 0, y = 0, g = 1e9; r.forEach((p, i) => { const c = r[(i + 1) % r.length]; a += p[0] * c[1] - c[0] * p[1]; x += p[0] / r.length; y += p[1] / r.length; g = Math.min(g, T.ground(p[0], p[1])); }); if (Math.abs(a) / 2 > (o.max || 900) || o.skip && o.skip(x, y)) return; const b = T.cell(x, y).b, s = a > 0 ? 1 : -1, w = 0.42, n = r.length, off = (i, d) => { const p = r[(i + n - 1) % n], c = r[i], e = r[(i + 1) % n], l1 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, l2 = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1, u = [(c[1] - p[1]) / l1 * s, -(c[0] - p[0]) / l1 * s], v = [(e[1] - c[1]) / l2 * s, -(e[0] - c[0]) / l2 * s], k = 1 / Math.max(0.4, 1 + u[0] * v[0] + u[1] * v[1]); return [c[0] + (u[0] + v[0]) * k * d, c[1] + (u[1] + v[1]) * k * d]; };
    b.set('trim'); b.tint(0.92, 0.9, 0.87); const top = g + (o.h || 0.42); for (let i = 0; i < n; i++) { const j = (i + 1) % n; let p = r[i], c = r[j], e = off(i, w), f = off(j, w); if (s < 0) { [p, c] = [c, p]; [e, f] = [f, e]; } b.quad(e[0], top, -e[1], f[0], top, -f[1], c[0], top, -c[1], p[0], top, -p[1]); b.quad(e[0], g - 0.6, -e[1], f[0], g - 0.6, -f[1], f[0], top, -f[1], e[0], top, -e[1]); b.quad(c[0], g - 0.6, -c[1], p[0], g - 0.6, -p[1], p[0], top, -p[1], c[0], top, -c[1]); T.solidWalls.push([p[0], p[1], c[0], c[1]]); } }); };
  // a stone wall along the shore of a big sheet of water, with a coping you can walk on: ring is its outline, o { wl: the water, w: how wide the coping is, low, high: the least and most it stands above the water, paint, face, skip(x, y) }. It opens where a way crosses the line, and where there is water on both sides.
  P.shore = (T, ring, o) => {
    const n = ring.length, W = o.w || 1.6, pc = []; let a = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }); const sg = (a > 0 ? 1 : -1) * (o.hole ? -1 : 1);
    const x0 = Math.min(...ring.map(p => p[0])) - 5, x1 = Math.max(...ring.map(p => p[0])) + 5, y0 = Math.min(...ring.map(p => p[1])) - 5, y1 = Math.max(...ring.map(p => p[1])) + 5, cross = [];
    T.place.ways.forEach(w => { for (let k = 1; k < w[4].length; k++) { const p = w[4][k - 1], q = w[4][k]; if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1 || Math.max(p[1], q[1]) < y0 || Math.min(p[1], q[1]) > y1) continue; for (let i = 0; i < n; i++) { const c = ring[i], d = ring[(i + 1) % n], rx = q[0] - p[0], ry = q[1] - p[1], sx = d[0] - c[0], sy = d[1] - c[1], z = rx * sy - ry * sx; if (Math.abs(z) < 1e-6) continue; const t = ((c[0] - p[0]) * sy - (c[1] - p[1]) * sx) / z, u = ((c[0] - p[0]) * ry - (c[1] - p[1]) * rx) / z; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) cross.push([p[0] + rx * t, p[1] + ry * t, w[2] / 2 + 1.2]); } } });
    for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.05) continue; const m = Math.max(1, Math.round(l / (o.step || 7))), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, nx = uy * sg, ny = -ux * sg; for (let k = 0; k < m; k++) pc.push({ x: p[0] + (q[0] - p[0]) * k / m, y: p[1] + (q[1] - p[1]) * k / m, nx, ny, l: l / m, ux, uy }); }
    const N = pc.length, mt = i => pc[(i + N) % N], raw = pc.map(p => K.clamp(T.ground(p.x + p.nx * (W + 1.4), p.y + p.ny * (W + 1.4)) + 0.05, o.wl + (o.low || 0.35), o.wl + (o.high || 1.7)));
    pc.forEach((p, i) => { const r = mt(i - 1), k = 1 / Math.max(0.45, 1 + p.nx * r.nx + p.ny * r.ny); p.h = (raw[(i + N - 1) % N] + 2 * raw[i] + raw[(i + 1) % N]) / 4; p.ox = p.x + (p.nx + r.nx) * k * W; p.oy = p.y + (p.ny + r.ny) * k * W; });
    pc.forEach((p, i) => { const q = mt(i + 1), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; if (o.skip && o.skip(mx, my) || T.ground(mx + p.nx * 3, my + p.ny * 3) < o.wl - 0.25 || cross.some(c => Math.hypot(c[0] - mx, c[1] - my) < c[2] + p.l / 2)) return; const b = T.cell(mx, my).b, Q = (A, B, C, D) => { if (sg > 0) b.quad(A[0], A[2], -A[1], B[0], B[2], -B[1], C[0], C[2], -C[1], D[0], D[2], -D[1]); else b.quad(B[0], B[2], -B[1], A[0], A[2], -A[1], D[0], D[2], -D[1], C[0], C[2], -C[1]); };
      o.paint(b); Q([q.x, q.y, q.h], [p.x, p.y, p.h], [p.ox, p.oy, p.h], [q.ox, q.oy, q.h]); Q([q.x, q.y, q.h - 0.32], [p.x, p.y, p.h - 0.32], [p.x, p.y, p.h], [q.x, q.y, q.h]); Q([p.ox, p.oy, p.h - 0.6], [q.ox, q.oy, q.h - 0.6], [q.ox, q.oy, q.h], [p.ox, p.oy, p.h]); o.face(b); Q([q.x + p.nx * 0.06, q.y + p.ny * 0.06, o.wl - 1.6], [p.x + p.nx * 0.06, p.y + p.ny * 0.06, o.wl - 1.6], [p.x + p.nx * 0.06, p.y + p.ny * 0.06, p.h - 0.3], [q.x + p.nx * 0.06, q.y + p.ny * 0.06, q.h - 0.3]);
      P.deck(T, p.x, p.y, Math.atan2(p.ux, p.uy) / RAD, sg > 0 ? -W : -0.02, sg > 0 ? 0.02 : W, 0, p.l, p.h, q.h); T.solidWalls.push([p.x, p.y, q.x, q.y]); });
  };
  // a road bridge over water, from A to B: o { w: half its width, road: half its roadway, h: [deck height at each end], rise, n: spans, pier: how thick, wl: the water, arch: arches (or level beams), rail: true for a metal rail in place of a stone wall, paint, over: how far it runs on past each end }
  P.bridge = (T, A, B, o) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, th = Math.atan2(uy, ux), W = o.w, R = o.road, wl = o.wl, ov = o.over === undefined ? 5 : o.over, n = o.n || 1, pw = o.pier || 1.6, H = o.h, deck = q => { const t = K.clamp(q / L, 0, 1); return H[0] + (H[1] - H[0]) * t + (o.rise || 0) * 4 * t * (1 - t); };
    const put = (q, f) => { const x = A[0] + ux * q, y = A[1] + uy * q, b = T.cell(x, y).b; b.push(); b.move(x, 0, -y); b.turn(th); f(b); b.pop(); }, at2 = (q, z) => [A[0] + ux * q + uy * z, A[1] + uy * q - ux * z], paint = o.paint, clear = (L - (n - 1) * pw) / n, thick = o.thick || 0.8;
    for (let i = 0; i < n; i++) {
      const s = i * (clear + pw), m = o.arch ? 18 : 6, foot = wl + 0.25, y = u => { const d = deck(s + u * clear) - thick; return o.arch ? foot + (d - foot) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.2)), 0.5) : d; };
      put(s, b => { for (let k = 0; k < m; k++) { const a = k / m * clear, c = (k + 1) / m * clear, y0 = y(k / m), y1 = y((k + 1) / m), d0 = deck(s + a) + 0.1, d1 = deck(s + c) + 0.1; paint(b, 1); b.quad(a, y0, W, c, y1, W, c, d1, W, a, d0, W); b.quad(c, y1, -W, a, y0, -W, a, d0, -W, c, d1, -W); paint(b, 0.82); b.quad(a, y0, W, a, y0, -W, c, y1, -W, c, y1, W);
        if (o.arch) { paint(b, 1.12); const t0 = Math.min(d0, y0 + 0.5), t1 = Math.min(d1, y1 + 0.5); b.quad(a, y0, W + 0.07, c, y1, W + 0.07, c, t1, W + 0.07, a, t0, W + 0.07); b.quad(c, y1, -W - 0.07, a, y0, -W - 0.07, a, t0, -W - 0.07, c, t1, -W - 0.07); } } });
      if (i < n - 1) put(s + clear + pw / 2, b => { paint(b, 1.04); const t = deck(s + clear) - (o.arch ? 0.5 : thick); b.box(-pw / 2, wl - 2.4, -W - 0.05, pw / 2, t, W + 0.05, 'yY'); for (const z of [W, -W]) { b.push(); b.move(0, 0, z); b.prism(10, pw / 2, pw / 2, wl - 2.4, Math.min(t, wl + (o.arch ? 1.1 : 0.7)), 0, 'Y'); b.pop(); } });
    }
    for (const [a, c] of [[-ov, 0], [L, L + ov]]) put(a, b => { paint(b, 1); b.box(0, wl - 2.4, -W, c - a, Math.min(deck(a), deck(c)) - 0.05, W, 'yY'); });
    const step = 8, m = Math.ceil((L + 2 * ov) / step);
    for (let i = 0; i < m; i++) { const q = -ov + i * step, e = Math.min(L + ov, q + step), l = e - q, y0 = deck(q), y1 = deck(e); P.deck(T, ...at2(q, 0), 90 - th / RAD, -W + 0.45, W - 0.45, 0, l, y0 + (R < W - 1 ? 0.06 : 0), y1 + (R < W - 1 ? 0.06 : 0));
      put(q, b => { const strip = (z0, z1, h) => b.quad(0, y0 + h, z1, l, y1 + h, z1, l, y1 + h, z0, 0, y0 + h, z0); b.set(o.top || 'asphalt'); b.tint(1.05); strip(-R, R, 0.02); if (R < W - 1) { b.set('concrete'); b.tint(0.8, 0.79, 0.76); strip(-W, -R, 0.17); strip(R, W, 0.17); b.quad(l, y1, -R, 0, y0, -R, 0, y0 + 0.17, -R, l, y1 + 0.17, -R); b.quad(0, y0, R, l, y1, R, l, y1 + 0.17, R, 0, y0 + 0.17, R); }
        if (o.rail) for (const z of [W - 0.12, -W + 0.12]) { if (o.top === 'wood') paint(b, 0.95); else { b.set('steel'); b.tint(0.62); } const bar = (h, r) => { b.quad(0, y0 + h - r, z + r, l, y1 + h - r, z + r, l, y1 + h + r, z + r, 0, y0 + h + r, z + r); b.quad(l, y1 + h - r, z - r, 0, y0 + h - r, z - r, 0, y0 + h + r, z - r, l, y1 + h + r, z - r); b.quad(0, y0 + h + r, z + r, l, y1 + h + r, z + r, l, y1 + h + r, z - r, 0, y0 + h + r, z - r); }; bar(1.1, 0.055); bar(0.78, 0.03); bar(0.5, 0.03); for (let k = 0; k < 4; k++) { const x = (k + 0.5) * l / 4, h = y0 + (y1 - y0) * (k + 0.5) / 4; b.box(x - 0.05, h + 0.1, z - 0.05, x + 0.05, h + 1.1, z + 0.05, 'yY'); } } }); }
    for (const z of [W - 0.24, -W + 0.24]) { const a = at2(-ov, z), c = at2(L + ov, z); if (o.rail) T.solidWalls.push([a[0], a[1], c[0], c[1]]); else P.polywall(T, [a, c], { paint: b => paint(b, 1.06), h0: p => deck((p.x - A[0]) * ux + (p.y - A[1]) * uy) - 0.02, h1: p => deck((p.x - A[0]) * ux + (p.y - A[1]) * uy) + (o.wall || 0.95), w: 0.48, step: 6 }); }
  };
  // lamp posts and benches along the walks: o { box: [x0, x1, y0, y1], gap, bench (one bench to so many lamps), skip(x, y) }
  P.furnish = (T, o) => {
    const pl = T.place, put = [], near = (x, y, d) => put.some(p => Math.abs(p[0] - x) < d && Math.hypot(p[0] - x, p[1] - y) < d), R = K.RNG(41), B = o.box, hash = {}, H = 10, key = (i, j) => i + '_' + j;
    pl.ways.forEach((w, n) => { for (let i = 1; i < w[4].length; i++) { const p = w[4][i - 1], q = w[4][i], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5)); for (let k = 0; k <= m; k++) { const x = p[0] + (q[0] - p[0]) * k / m, y = p[1] + (q[1] - p[1]) * k / m, id = key(Math.floor(x / H), Math.floor(y / H)); (hash[id] = hash[id] || new Set()).add(n + ':' + i); } } });
    const clear = (x, y) => { for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const id of hash[key(Math.floor(x / H) + a, Math.floor(y / H) + c)] || []) { const [n, i] = id.split(':').map(Number), w = pl.ways[n], p = w[4][i - 1], q = w[4][i], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y) < w[2] / 2 + 0.3) return false; } return true; };
    const solid = pl.buildings.map(b => [EX.box(b.p[0]), b]), free = (x, y) => !solid.some(s => x > s[0][0] - 2 && x < s[0][2] + 2 && y > s[0][1] - 2 && y < s[0][3] + 2 && (EX.inside(x, y, s[1].p) || EX.edgeDist(x, y, s[1].p) < 1.6)); let c = 0; T.lamps = T.lamps || [];
    pl.ways.forEach(w => { if (w[0] !== 'f' || w[3] || w[2] < 2.4) return; const a = w[4]; let s = 6 + R() * 6, L = 0; for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.1) continue; const tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; for (; s < L + l; s += o.gap || 26) { const d = s - L, side = (c & 1) ? 1 : -1, off = w[2] / 2 + 0.7, x = p[0] + tx * d - ty * off * side, y = p[1] + ty * d + tx * off * side; if (x < B[0] || x > B[1] || y < B[2] || y > B[3] || near(x, y, 17) || o.skip && o.skip(x, y) || !clear(x, y) || !free(x, y)) continue; put.push([x, y]); c++;
      const b = T.cell(x, y).b, g = T.ground(x, y); b.push(); b.move(x, g, -y); K.lamp(b); b.pop(); T.lamps.push([x, y, g + 3.6]); T.solidWalls.push([x - 0.05, y, x + 0.05, y]);
      if (c % (o.bench || 3) === 0) { const bx = x + tx * 3.2 - ty * 0.25 * side, by = y + ty * 3.2 + tx * 0.25 * side; if (clear(bx, by) && free(bx, by)) { P.stand(b, bx, by, T.ground(bx, by), Math.atan2(ty * side, -tx * side) / RAD); P.bench(b); b.pop(); } } } L += l; } });
  };
})(typeof self !== 'undefined' ? self : this);
