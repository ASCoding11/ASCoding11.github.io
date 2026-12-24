/*
 * Explore, the Colosseum: the inside. The broken walls that once carried the seats run in towards the arena, two to every arch; the
 * first floor makes a full circle on top of them, with a railing on the side of the arena; four of the bays hold the stairs. Then the
 * wall round the arena, the few rows of marble seats put back in the 1930s, the wooden floor at the east end and, open to the sky, the
 * maze of walls that used to be under it (see explore/ in README.md).
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, X = L.extra, P = EX.parts, K = G.ASKit, R = L.ROMA, PI = Math.PI, lerp = K.lerp, at = R.at;
  const RING = 24.4, RIM = 32.7, STAIRS = R.STAIRS = [10, 30, 50, 70], GATE = u => ((u % 20) + 20) % 20 === 0;
  const inBay = (u, k) => Math.abs(((u - k) % 80 + 120) % 80 - 40) < 0.01;

  /* ---------- the walls under the seats ---------- */
  // how high they still stand, d metres in: the upper seats, then a drop at the inner corridor, then the lower ones
  const north = u => K.sstep(23, 30, u) * (1 - K.sstep(50, 58, u));
  R.upper = (u, d) => { const n = K.vnoise(u * 1.7 + 9, d * 0.35), t = (d - 16.2) / 8.2; return lerp(20.6, 13.4, t) + north(u) * lerp(8.5, 1.5, t) + (n - 0.5) * 5 - (1 - north(u)) * 1.6 * K.vnoise(u * 0.4, 7.7); };
  R.lower = (u, d) => { const t = (d - R.RB[0]) / (R.RB[1] - R.RB[0]), n = K.vnoise(u * 1.3 + 3, d * 0.4); return lerp(9.7, 4.0, t) + (n - 0.5) * 1.7 * (1 - t * 0.7) - 0.9 * K.vnoise(u * 0.21, 3.1); };
  function upper(T, i) {
    const u = i + 0.5, b = R.cell(T, i, 'in'), rnd = K.RNG(40 + i * 17), d0 = R.RA[0], d1 = R.RA[1], len = d1 - d0, t = 1.25, high = RING - d0;
    // below the floor: dark tufa between piers of travertine
    R.standRay(b, u, d0); b.move(0, 0, t / 2); (i % 5 === 2 ? R.brick : R.tufa)(b, 0.70); R.wall(b, len, R.F0, [[0, 11.0], [len, 11.0]], t, []); R.trav(b, 0.66); for (const x of [0, 5.6, len - 1.5]) b.box(x, R.F0, -t - 0.05, x + 1.5, 10.9, 0.05, 'yYxX');
    // above it: brick over concrete, in steps, with a doorway through most of them
    const top = R.broken(0, high, x => R.upper(u, d0 + x), rnd, 1.5, 0.85), door = i % 3 && !STAIRS.some(k => inBay(k, i) || inBay(k, i + 1)); (i % 4 === 1 ? R.tufa : R.brick)(b, 0.9 + 0.12 * rnd()); R.wall(b, high, 11.0, top, t, door ? [{ x: 5.2, y: R.F1, w: 1.5, h: 2.7 }] : [], { dim: 0.7 }); if (rnd() < 0.7) { R.trav(b, 0.82); b.box(0, 11, -t - 0.04, 1.3, Math.min(17.5, R.upper(u, d0) - 0.6), 0.04, 'yx'); }
    if (b.detail) for (const f of [0, 1]) { b.push(); if (f) { b.move(high, 0, -t); b.turn(PI); } R.patches(b, high, 11.6, 19, 4, rnd, (x, y, rx, ry) => { const e = f ? high - x : x; return y + ry > R.upper(u, d0 + e + rx) - 1.6 || y - ry < 14.6 && Math.abs(e - 5.2) < 1 + rx || e < 1.4 + rx; }); b.pop(); }
    b.pop();
    const g = t / 2 / (Math.hypot(at(u + 0.5, d0).x - at(u - 0.5, d0).x, at(u + 0.5, d0).y - at(u - 0.5, d0).y)), door0 = d0 + 4.45, door1 = d0 + 5.95; for (const s of [-g, g]) { R.solid(T, u + s, d0, u + s, d1, -1, 10.6); if (door) { R.solid(T, u + s, d0, u + s, door0, 10.6, 60); R.solid(T, u + s, door1, u + s, RING, 10.6, 60); } else R.solid(T, u + s, d0, u + s, RING, 10.6, 60); } for (const d of [d0, RING]) R.solid(T, u - g, d, u + g, d, d === d0 ? -1 : 10.6, 60); R.solid(T, u - g, d1, u + g, d1, -1, 10.6); if (door) for (const d of [door0, door1]) R.solid(T, u - g, d, u + g, d, 10.6, 60);
  }
  function lower(T, i) {
    const u = i + 0.5, b = R.cell(T, i, 'in'), rnd = K.RNG(80 + i * 19), d0 = R.RB[0] - 0.1, len = R.RB[1] - d0 + 0.05, t = 0.95, v = 0.86 + 0.16 * rnd(); R.standRay(b, u, d0); b.move(0, 0, t / 2); const top = R.broken(0, len, x => R.lower(u, d0 + x), rnd, 0.9, 0.9); (rnd() < 0.62 ? R.brick : R.tufa)(b, v); R.wall(b, len, R.F0, top, t, []); if (rnd() < 0.5) { R.trav(b, 0.8); b.box(0, R.F0, -t - 0.04, 1.1, R.lower(u, d0) - 0.8, 0.04, 'yx'); } b.pop();
    if (GATE(i) || GATE(i + 1)) for (const s of [-0.13, 0.13]) R.solid(T, u + s, R.RB[0], u + s, R.RB[1], -1, 9);
  }
  // what is left of the slopes the seats stood on: slabs of concrete from wall to wall, ragged at the end
  function slopes(T, k) {
    const b = R.cell(T, k, 'in'), rnd = K.RNG(200 + k * 23), slab = (dA, dB, f, th, key, v) => { const n = 7, S = []; for (let j = 0; j <= n; j++) { const d = lerp(dA, dB, j / n), row = []; for (let m = 0; m <= 3; m++) { const u = k - 0.42 + 0.84 * m / 3, p = at(u, d + (j === 0 || j === n ? (rnd() - 0.5) * 1.2 : 0)); row.push([p.x, f(d) + (rnd() - 0.5) * 0.34, -p.y]); } S.push(row); } key(b, v); const dn = (p, q) => [p[0], p[1] - q, p[2]]; for (let j = 0; j < n; j++) for (let m = 0; m < 3; m++) { const A = S[j][m], B = S[j][m + 1], C = S[j + 1][m + 1], D = S[j + 1][m]; b.quad(...A, ...B, ...C, ...D); b.cr *= 0.6; b.cg *= 0.6; b.cb *= 0.6; b.quad(...dn(D, th), ...dn(C, th), ...dn(B, th), ...dn(A, th)); b.cr /= 0.6; b.cg /= 0.6; b.cb /= 0.6; } for (let m = 0; m < 3; m++) { b.quad(...dn(S[n][m], th), ...dn(S[n][m + 1], th), ...S[n][m + 1], ...S[n][m]); b.quad(...dn(S[0][m + 1], th), ...dn(S[0][m], th), ...S[0][m], ...S[0][m + 1]); } };
    const seats = k >= 21 && k <= 24, N = north(k), stair = STAIRS.includes(k);
    if (!GATE(k) && !seats && rnd() < 0.62) { const a = R.RB[0] + (rnd() < 0.5 ? 0.3 : 3 + 3 * rnd()), z = R.RB[1] - (rnd() < 0.55 ? 0.3 : 3 + 4 * rnd()); slab(a, z, d => R.lower(k, d) - 0.55, 0.9, rnd() < 0.7 ? R.rough : R.brick, 0.86); }
    if (N > 0.4 && !stair && rnd() < 0.66) slab(R.RA[0] + 0.2, RING - 0.8 - 2.5 * rnd(), d => lerp(26.8, 15.6, (d - 16.2) / 8.2), 1.0, R.rough, 0.92);
  }

  /* ---------- floors: the ground floor's inner corridor, the first floor, the stairs ---------- */
  function floors(T) {
    const D = T.decks, ring = (d, n) => R.line(d, n || 160), hole = k => [[k + 0.02, 16.3], [k + 0.36, 16.3], [k + 0.36, 23.2], [k + 0.02, 23.2]].map(([u, d]) => { const p = at(u, d); return [p.x, p.y]; });
    const edge = []; for (let i = 0; i < 320; i++) { const u = i / 4, p = at(u, u >= 23.5 && u <= 56.5 ? 0.9 : R.W3[0] + 0.1); edge.push([p.x, p.y]); } D.push({ p: [edge, ring(RIM + 0.35), ...STAIRS.map(hole)], h: R.F1 });
    for (let k = 0; k < 80; k++) {
      const b = R.cell(T, k, 'low2'), st = STAIRS.includes(k), n = b.detail > 1 ? 8 : 5, c = R.cell(T, k, 'mid'); R.slabs(b, 0.74);
      if (!st) R.floor(b, k - 0.5, k + 0.5, R.W3[0], 23.2, R.F1); else { R.floor(b, k - 0.5, k + 0.02, R.W3[0], 23.2, R.F1); R.floor(b, k + 0.36, k + 0.5, R.W3[0], 23.2, R.F1); R.floor(b, k + 0.02, k + 0.36, R.W3[0], 16.3, R.F1); }
      R.floor(b, k - 0.5, k + 0.5, 23.2, RIM + 0.4, R.F1); const e = at(k - 0.5, RIM + 0.4), f = at(k + 0.5, RIM + 0.4); R.trav(b, 0.8); b.quad(e.x, 10.6, -e.y, f.x, 10.6, -f.y, f.x, R.F1, -f.y, e.x, R.F1, -e.y);
      // the vaults that carry it: one over each way in between two walls, one over the inner corridor
      R.rough(c, 0.6); if (!st) { const a = at(k - 0.5, 16.2), z = at(k + 0.5, 16.2), g = at(k - 0.5, 29.6), h = at(k + 0.5, 29.6), pt = (e2, q) => { const t = 0.5 - 0.5 * Math.cos(q * PI), w = 0.12 + 0.76 * t, A = e2 ? g : a, B = e2 ? h : z; return [lerp(A.x, B.x, w), 8.6 + 2.0 * Math.sin(q * PI), -lerp(A.y, B.y, w)]; }; for (let i = 0; i < n; i++) { const m = 1 - 0.3 * Math.sin((i + 0.5) / n * PI); R.rough(c, 0.62 * m); c.quad(...pt(0, i / n), ...pt(1, i / n), ...pt(1, (i + 1) / n), ...pt(0, (i + 1) / n)); } }
      R.rough(c, 0.62); R.vault(c, k - 0.5, k + 0.5, 29.5, 33.1, 9.0, 1.6, n, 0.3);
    }
    // the wall between the inner corridor and the lower seats, open only at the four ends
    for (let k = 0; k < 80; k++) {
      const b = R.cell(T, k, 'in'), g = GATE(k), f = R.standRing(b, k - 0.5, k + 0.5, R.W4[0]), W = f.L; R.brick(b, 0.66); R.wall(b, W, R.F0, [[0, 10.7], [W, 10.7]], 1.1, g ? [{ x: W / 2, y: R.F0, w: W - 1.1, h: 5.6 }] : [{ x: W / 2, y: R.F0, w: 1.3, h: 2.6 }], { inner: q => R.brick(q, 0.90), dim: 0.6 });
      if (!g) { b.set('iron'); b.tint(0.7); for (let i = 0; i < 6; i++) b.box(W / 2 - 0.62 + i * 0.24, R.F0, -0.5, W / 2 - 0.59 + i * 0.24, R.F0 + 2.4, -0.47, 'yY'); b.box(W / 2 - 0.66, R.F0 + 1.1, -0.51, W / 2 + 0.66, R.F0 + 1.16, -0.46); } b.pop(); if (!g) { R.solid(T, k - 0.5, R.W4[0], k + 0.5, R.W4[0], -1, 10.6); R.solid(T, k - 0.5, R.W4[1], k + 0.5, R.W4[1], -1, 10.6); } else for (const s of [-1, 1]) { const w = 0.5 - 0.55 / W; R.solid(T, k + s * w, R.W4[0], k + s * w, R.W4[1], -1, 10.6); R.solid(T, k + s * w, R.W4[0], k + s * 0.5, R.W4[0], -1, 10.6); R.solid(T, k + s * w, R.W4[1], k + s * 0.5, R.W4[1], -1, 10.6); }
    }
    // the railing round the hole in the middle, at the first floor
    for (let i = 0; i < 40; i++) R.rail(T, R.line(RIM, 5, i * 2, i * 2 + 2), R.F1, { b: R.cell(T, i * 2, 'in'), gap: 2.2 });
    // and where the two outer corridors break off, by the brick supports
    for (const u of [23.56, 56.44]) for (const [d0, d1] of [[0.9, 7.8], [7.8, 14.3]]) { const p = at(u, d0), q = at(u, d1); R.rail(T, [[p.x, p.y], [q.x, q.y]], R.F1, { b: R.cell(T, u, 'in') }); }
    // the stairs: in at the third wall, up towards the arena, round a landing and back up to the first floor
    STAIRS.forEach(k => {
      const b = R.cell(T, k, 'in'), c = at(k, 16.2), inward = R.az(c.nx, c.ny) + 180, side = at(k + 0.5, 16.2), F = P.frame(c.x, c.y, inward), W = 1.66; void side; R.wood; const o = { key: 'travertine', tint: [0.72, 0.70, 0.66], tread: [0.80, 0.78, 0.74], deep: 0.5, rise: 0.17 };
      P.flight(T, b, c.x, c.y, inward, 0.12, 0.12 + W, [[-0.2, R.F0], [1.2, R.F0], [10.6, 5.9], [13.2, 5.9]], o); P.flight(T, b, c.x, c.y, inward, -0.12 - W, -0.12, [[0, R.F1], [1.2, R.F1], [10.6, 5.9], [13.2, 5.9]], o); P.deck(T, c.x, c.y, inward, -0.2, 0.2, 10.7, 13.2, 5.9, 5.9); P.stand(b, c.x, c.y, 0, inward); R.trav(b, 0.72); b.box(-0.13, 5.4, 10.6, 0.13, 5.9, 13.2, 'y');
      // a wall up the middle, and one that closes the back
      R.brick(b, 0.72); b.push(); b.move(0.12, 0, 0); b.turn(-PI / 2); b.extrude([[1.2, R.F0], [10.6, R.F0], [10.6, 6.8], [1.2, 1.4]], [], 0, 0.24, { back: true }); b.pop(); b.box(-1.95, R.F0, 13.2, 1.95, 11.0, 13.5, 'yY'); b.box(-0.12 - W, R.F0, 0.0, -0.02, 11, 0.2, 'yY'); b.pop(); const w = (a, z, lo, hi) => { const p = F(...a), q = F(...z); T.solidWalls.push([p[0], p[1], q[0], q[1], lo, hi]); };
      w([0, 0.9], [0, 10.6], -1, 5.3); w([0, 0.9], [0, 10.6], 5.3, 10.3); w([-1.95, 13.1], [1.95, 13.1], -1, 10.6); w([-1.9, 0.1], [0, 0.1], -1, 9.5);
      const q = (u, d) => { const p = at(u, d); return [p.x, p.y]; }; R.rail(T, [q(k + 0.01, 17.4), q(k + 0.01, 23.25), q(k + 0.40, 23.25)], R.F1, { b });
    });
  }

  /* ---------- round the arena ---------- */
  function arena(T) {
    // the brick wall behind the edge of the arena, with a row of niches, and what is left of the marble in front of the first seats
    for (let k = 0; k < 80; k++) {
      const b = R.cell(T, k, 'pit'), g = GATE(k), rnd = K.RNG(610 + k), f = R.ring(k + 0.5, k - 0.5, R.W5[1]), W = f.L, top = R.broken(0, W, () => 3.5 + 0.6 * K.vnoise(k * 0.3, 2), rnd, 0.35, 0.8), holes = g ? [{ x: W / 2, y: R.F0, w: W - 0.7, h: 3.0 }] : k % 2 ? [{ x: W / 2, y: 1.0, w: 1.15, h: 1.7 }] : []; P.stand(b, f.x, f.y, 0, f.deg); R.brick(b, 0.96); if (g) R.wall(b, W, R.F0, [[0, 4.3], [W, 4.3]], 1.0, holes, { dim: 0.7 }); else { R.wall(b, W, R.F0, top, 1.0, holes, { dim: 0.72 }); if (holes.length) { const x = W / 2; R.brick(b, 0.30); b.box(x - 0.6, 0.9, -1.02, x + 0.6, 2.8, -0.96, 'xXyYz'); R.iron(b, 0.8); for (let i = -2; i < 3; i++) b.box(x + i * 0.2 - 0.012, 1.0, -0.42, x + i * 0.2 + 0.012, 2.68 - Math.abs(i) * 0.09, -0.39, 'yY'); for (const y of [1.35, 1.95]) b.box(x - 0.57, y, -0.43, x + 0.57, y + 0.04, -0.38, 'xX'); } } b.pop();
      if (!g) R.solid(T, k - 0.5, R.W5[1], k + 0.5, R.W5[1], -1, 3); else for (const s of [-1, 1]) { const w = 0.5 - 0.35 / W; R.solid(T, k + s * w, R.W5[0], k + s * w, R.W5[1], -1, 3.4); R.solid(T, k + s * w, R.W5[1], k + s * 0.5, R.W5[1], -1, 3.4); }
      // the side of the pit, with a cell in every other bay
      const p = R.ring(k + 0.5, k - 0.5, R.EDGE), w = p.L; P.stand(b, p.x, p.y, 0, p.deg); R.tufa(b, 0.84); R.wall(b, w, R.PIT - 0.4, [[0, 0.1], [w, 0.1]], 0.8, k % 2 ? [{ x: w / 2, y: R.PIT, w: 1.45, h: 3.1 }] : [], { back: false, dim: 0.5 }); if (k % 2) { b.set('black'); b.tint(0.07, 0.06, 0.05); b.box(w / 2 - 0.75, R.PIT, -0.79, w / 2 + 0.75, R.PIT + 3.1, -0.78, 'zxXyY'); } R.trav(b, 0.86); b.box(-0.02, 0.08, -0.6, w + 0.02, R.F0, 0.12, 'y'); b.pop(); R.solid(T, k - 0.5, R.EDGE + 0.05, k + 0.5, R.EDGE + 0.05, -8, -0.4);
    }
    // the seats put back in white marble by the east door, to show what they were like
    for (let k = 21; k <= 24; k++) { const b = R.cell(T, k, 'pit'), rnd = K.RNG(33 + k); for (let i = 0; i < 9; i++) { const d1 = 48.9 - i * 0.92, y = 4.0 + i * 0.52; for (let j = 0; j < 2; j++) { const u0 = k - 0.5 + j / 2 + 0.006, u1 = u0 + 0.488; if (rnd() < 0.07 && i > 5) continue; R.white(b, 0.92 + 0.14 * rnd()); const p = at(u0, d1), q = at(u1, d1), r = at(u1, d1 - 1.0), s = at(u0, d1 - 1.0); b.quad(q.x, y, -q.y, p.x, y, -p.y, p.x, y + 0.5, -p.y, q.x, y + 0.5, -q.y); b.quad(p.x, y + 0.5, -p.y, s.x, y + 0.5, -s.y, r.x, y + 0.5, -r.y, q.x, y + 0.5, -q.y); b.quad(p.x, y, -p.y, s.x, y, -s.y, s.x, y + 0.5, -s.y, p.x, y + 0.5, -p.y); b.quad(r.x, y, -r.y, q.x, y, -q.y, q.x, y + 0.5, -q.y, r.x, y + 0.5, -r.y); } } const a = at(k - 0.5, 49.2), c = at(k + 0.5, 49.2); R.brick(b, 0.9); b.quad(a.x, R.F0, -a.y, c.x, R.F0, -c.y, c.x, 4.05, -c.y, a.x, 4.05, -a.y); }
    // the ledge's railing, all the way round but for the wooden floor and the head of the stairs
    const F = x => Math.abs(R.angle(x)); void F; const pts = R.line(R.EDGE - 0.12, 320), runs = []; let cur = []; pts.concat(pts.slice(0, 60)).forEach((p, i) => { const off = p[0] > R.STAGE || p[0] > 12.4 && p[0] < 14.4 && p[1] > 0; if (off) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); if (i >= 380 - 1 && cur.length > 1) runs.push(cur); }); runs.slice(0, 3).forEach(r => { for (let i = 0; i < r.length - 1; i += 10) R.rail(T, r.slice(i, i + 11), R.F0, { b: R.cell(T, 0, 'rail') }); });
  }
  R.STAGE = 21.3;

  /* ---------- the wooden floor and the maze below it ---------- */
  function stage(T) {
    const b = R.cell(T, 20, 'stage'), x0 = R.STAGE, half = at(20, 0) && (x => { let lo = 0, hi = 30; const I = R.line(R.EDGE - 0.02, 400); lo = 0; for (let i = 0; i < I.length; i++) { const p = I[i], q = I[(i + 1) % I.length]; if (p[1] > 0 && (p[0] - x) * (q[0] - x) <= 0) hi = p[1]; } return hi - lo; }), n = 24, up = [], dn = []; for (let i = 0; i <= n; i++) { const x = lerp(x0, 41.46, Math.sin(i / n * PI / 2)), y = i === n ? 0 : half(x); up.push([x, y]); dn.push([x, -y]); } const ring = dn.concat(up.slice(0, n).reverse());
    R.wood(b, 1); b.push(); b.move(0, R.F0 + 0.02, 0); b.pitch(-PI / 2); b.extrude(ring, [], -0.34, 0, { back: true }); b.pop(); T.decks.push({ p: [ring.map(([x, y]) => [x > x0 + 0.1 ? x0 + (x - x0) * 1.03 : x, y * 1.03])], h: R.F0 + 0.02 });
    b.set('iron'); b.tint(0.45); for (let i = 0; i < 9; i++) { const y = -20 + i * 5; b.box(x0 + 0.1, -0.5, -y - 0.09, 40 * Math.sqrt(Math.max(0, 1 - y * y / 625)), 0.02, -y + 0.09, 'y'); } for (const x of [22, 28, 34]) for (const y of [-14.6, -5.2, 5.2, 14.6]) if (Math.abs(y) < half(x) - 1) b.box(x - 0.1, R.PIT, -y - 0.1, x + 0.1, 0, -y + 0.1, 'yY');
    R.rail(T, [[x0 + 0.1, -half(x0)], [x0 + 0.1, half(x0)]], R.F0 + 0.02, { b });
    // the way down: a steel stair on the north side
    const s = R.cell(T, 40, 'stage'); P.flight(T, s, 13.4, 22.45, 270, -0.7, 0.7, [[-0.9, R.F0], [0.9, R.F0], [11.6, R.PIT]], { key: 'boards', tint: [0.42, 0.42, 0.44], tread: [0.66, 0.64, 0.60], deep: 0.25, rise: 0.18 }); P.deck(T, 13.4, 22.45, 270, -2.1, 0.7, -0.9, 0.9, R.F0, R.F0); R.wood(s, 0.7); s.box(12.5, R.F0 - 0.12, -24.6, 14.3, R.F0, -21.75, 'y'); s.set('iron'); s.tint(0.5); for (const [x, y] of [[12.7, 21.9], [14.2, 21.9]]) s.box(x - 0.07, R.PIT, -y - 0.07, x + 0.07, R.F0 - 0.1, -y + 0.07, 'yY');
    const slope = p => p.x > 12.5 ? R.F0 : lerp(R.F0, R.PIT, (12.5 - p.x) / 10.7); for (const y of [21.72, 23.18]) R.rail(T, [[y > 22 ? 12.5 : 14.3, y], [1.9, y]], slope, { b: s, gap: 1.5 }); R.rail(T, [[14.3, 21.72], [14.3, 24.0]], R.F0, { b: s }); R.rail(T, [[14.3, 23.9], [15.5, 23.3]], R.F0, { b: s }); R.rail(T, [[12.5, 23.18], [12.5, 24.25], [11.6, 24.6]], R.F0, { b: s });
  }
  function maze(T, pl) {
    (pl.hypo || []).forEach((rings, no) => { const b = R.cell(T, 40, 'maze'), rnd = K.RNG(700 + no), A = Math.abs(rings[0].reduce((s, p, i) => { const q = rings[0][(i + 1) % rings[0].length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, h = -0.15 - 0.5 * rnd() - (A < 6 ? 2.2 * rnd() : 0), key = no % 3 === 1 ? R.tufa : R.brick;
      R.mass(T, b, rings, R.PIT - 0.3, h, rnd, key, 0.92, { lo: -8, hi: h - 0.4 }); });
    // blocks and stumps of columns lying about on the floor of it, and the timber lift rebuilt in 2015, which could raise an animal to a trapdoor
    const b = R.cell(T, 40, 'maze'), rnd = K.RNG(5); for (let i = 0; i < 46; i++) { const x = -33 + 60 * rnd(), y = (rnd() - 0.5) * 34; if (Math.abs(y) > 21 * Math.sqrt(1 - (x / 40) ** 2) || Math.abs(y) > 1.2 && Math.abs(y) < 3) continue; b.push(); b.move(x, R.PIT, -y); b.turn(rnd() * 6); if (i % 4) { R.trav(b, 0.8); b.box(-0.35, -0.1, -0.25, 0.35, 0.25 + 0.3 * rnd(), 0.25, 'y'); } else { R.white(b, 0.9); b.cyl(0.26, 0.25, 0, 0.5 + rnd(), 12); } b.pop(); }
  }

  /* ---------- the cross on the north side of the arena ---------- */
  function cross(T) { const p = at(40, 51.0), b = R.cell(T, 40, 'pit'); P.stand(b, p.x, p.y, R.F0, R.az(-p.nx, -p.ny)); R.trav(b, 0.85); b.box(-1.1, 0, -0.55, 1.1, 0.5, 0.55, 'y'); b.box(-0.6, 0.5, -0.35, 0.6, 1.1, 0.35, 'y'); b.set('boards'); b.tint(0.20, 0.17, 0.15); b.box(-0.13, 1.1, -0.13, 0.13, 5.6, 0.13, 'y'); b.box(-1.25, 4.2, -0.11, 1.25, 4.45, 0.11); b.pop(); [[-1.1, -0.6, 1.1, -0.6], [-1.1, 0.6, 1.1, 0.6], [-1.1, -0.6, -1.1, 0.6], [1.1, -0.6, 1.1, 0.6]].forEach(q => T.solidWalls.push([p.x + q[0], p.y + q[1], p.x + q[2], p.y + q[3], -1, 3])); }

  X.push((T, pl) => { floors(T); for (let i = 0; i < 80; i++) { upper(T, i); if (!(i >= 20 && i <= 24)) lower(T, i); else if (i === 20 || i === 24) lower(T, i); slopes(T, i); } arena(T); stage(T); maze(T, pl); cross(T); });
})(typeof self !== 'undefined' ? self : this);
