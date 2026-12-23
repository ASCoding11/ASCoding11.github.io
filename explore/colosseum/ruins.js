/*
 * Explore, the Colosseum: everything else that is left lying about. The outlines on the map of some 250 pieces of ancient walling, the
 * garden walls, fences and hedges of the hills, the place where the Colossus stood, the fountain in front of the building, and the
 * school of the gladiators (see explore/ in README.md).
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, X = L.extra, P = EX.parts, K = G.ASKit, R = L.ROMA, PI = Math.PI, own = R.own;
  const inside = (x, y, b) => x > b[0] && x < b[1] && y > b[2] && y < b[3], area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, tile = (T, x, y, id) => own(T, id + Math.floor(x / 60) + '_' + Math.floor(y / 60));

  function masses(T) {
    (T.place.ruins || []).forEach((m, i) => {
      const r = m.p[0], cx = r.reduce((s, p) => s + p[0], 0) / r.length, cy = r.reduce((s, p) => s + p[1], 0) / r.length, A = area(r), rnd = K.RNG(300 + i * 7);
      if (inside(cx, cy, [-262, -168, 36, 42]) || inside(cx, cy, [-240, -168, -58, -46])) return;      // the temple's columns: temple.js has them
      let lo = 1e9, hi = -1e9; r.forEach(p => { const g = T.ground(p[0], p[1]); lo = Math.min(lo, g); hi = Math.max(hi, g); }); const b = tile(T, cx, cy, 'ruin'), lud = inside(cx, cy, [150, 262, 38, 84]), k = i % 6; if (lud) { lo = -2.7; hi = -2.6; }
      const h = lud ? 1.0 + 1.1 * rnd() : m.h; if (A < 3 && !lud) { R.trav(b, 0.75); b.push(); b.move(cx, lo, -cy); b.turn(rnd() * 3); b.box(-0.5, -0.2, -0.4, 0.5, 0.4 + 0.5 * rnd(), 0.4, 'y'); b.pop(); return; }
      R.mass(T, b, m.p, lo - 0.5, (lud ? hi : lo + (hi - lo) * 0.6) + h, rnd, k === 1 ? R.tufa : k === 4 ? R.rough : R.brick, 0.84 + 0.14 * rnd(), { wear: Math.min(1.6, h * 0.45) });
    });
    // blocks and drums set out along the walks
    const rnd = K.RNG(8); T.place.ways.forEach((w, n) => { const a = w[4], x = a[0][0], y = a[0][1]; if (w[1] !== 3 && w[1] !== 4 || n % 2 || y > 60 || x > -137) return; P.along(a, 7).forEach((p, i) => { if (rnd() < 0.62 || !i) return; const s = rnd() < 0.5 ? 1 : -1, d = w[2] / 2 + 0.8 + rnd(), qx = p.x + p.nx * s * d, qy = p.y + p.ny * s * d; if (T.place.buildings.some(q => EX.inside(qx, qy, q.p)) || inside(qx, qy, [-318, -297, -70, -49])) return; const b = tile(T, qx, qy, 'ruin'), g = T.ground(qx, qy); b.push(); b.move(qx, g - 0.1, -qy); b.turn(Math.atan2(p.ny, p.nx) + 0.4 * rnd()); const t = rnd(); if (t < 0.55) { (t < 0.3 ? R.trav : R.white)(b, 0.8); b.box(-0.35 - 0.3 * rnd(), 0, -0.3, 0.5 + 0.4 * rnd(), 0.45 + 0.35 * rnd(), 0.3, 'y'); } else if (t < 0.8) { b.set('oldmarble'); b.tint(0.52, 0.51, 0.50); b.push(); b.move(0, 0.42, 0); b.pitch(PI / 2); b.cyl(0.40, 0.38, -0.7 - rnd(), 0.8 + rnd(), 14); b.pop(); } else { b.set('oldmarble'); b.tint(0.7, 0.68, 0.63); b.lathe([[0.46, 0], [0.46, 0.3], [0.40, 0.45], [0.42, 0.6], [0.36, 0.7], [0.001, 0.71]], 14); } b.pop(); }); });
  }

  function edges(T) {
    const G2 = (p, d) => T.ground(p.x + p.nx * d, p.y + p.ny * d), H = 6, near = new Map(), key2 = (x, y) => Math.floor(x / H) * 4096 + Math.floor(y / H);
    // walls and fences stop wherever a walk or a street goes through them
    T.place.ways.forEach(w => P.along(w[4], 3).forEach(p => { const k = key2(p.x, p.y); if (!near.has(k)) near.set(k, []); near.get(k).push([p.x, p.y, w[2] / 2 + 0.7]); })); const open = (x, y) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of near.get(key2(x + i * H, y + j * H)) || []) if (Math.hypot(q[0] - x, q[1] - y) < Math.max(1.7, q[2])) return true; return false; };
    const runs = pts => { const o = []; let cur = []; P.along(pts, 1.5).forEach(p => { if (open(p.x, p.y)) { if (cur.length > 1) o.push(cur); cur = []; } else cur.push([p.x, p.y]); }); if (cur.length > 1) o.push(cur); return o.map(r => r.filter((p, i) => { if (!i || i === r.length - 1) return true; const a = r[i - 1], c = r[i + 1]; return Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) > 0.02; })); };
    const split = list => [].concat(...(list || []).map(q => Array.isArray(q[0]) ? runs(q) : runs(q[1]).map(r => [q[0], r])));
    split(T.place.walls).forEach(([k, pts], i) => {
      const rnd = K.RNG(i * 3 + 5), key = i % 3 === 0 ? R.tufa : R.brick, v = 0.84 + 0.1 * rnd(), cells = pts.length > 30 ? 6 : 4; if (k === 'r') P.polywall(T, pts, { step: cells, w: 0.7, h0: p => Math.min(G2(p, 1.5), G2(p, -1.5)) - 0.6, h1: p => Math.max(G2(p, 1.8), G2(p, -1.8)) + 0.45 + 0.15 * K.vnoise(p.s * 0.3, i), paint: b => key(b, v) });
      else if (pts.every(p => p[0] > -292 && p[0] < -138 && p[1] > -62 && p[1] < 52)) P.polywall(T, pts, { step: cells, w: 1.1, h0: p => T.ground(p.x, p.y) - 0.3, h1: p => T.ground(p.x, p.y) + 0.28 + 0.2 * K.vnoise(p.s * 0.4, i), open: true, paint: b => R.trav(b, 0.74) });
      else { P.polywall(T, pts, { step: cells, w: 0.45, h0: p => T.ground(p.x, p.y) - 0.6, h1: p => T.ground(p.x, p.y) + 1.9 + 0.5 * K.vnoise(p.s * 0.2, i), paint: b => key(b, v) }); }
    });
    split(T.place.fences).forEach((pts, i) => { const A = P.along(pts, 2.6); A.forEach((p, j) => { const b = tile(T, p.x, p.y, 'fence'), g = T.ground(p.x, p.y); R.iron(b, 0.9); b.box(p.x - 0.03, g - 0.2, -p.y - 0.03, p.x + 0.03, g + 1.25, -p.y + 0.03, 'y'); if (!j) return; const q = A[j - 1], h = T.ground(q.x, q.y), len = Math.hypot(p.x - q.x, p.y - q.y); if (len > 4) return; for (const y of [0.25, 1.15]) { b.push(); b.move(q.x, h + y, -q.y); b.turn(Math.atan2(p.y - q.y, p.x - q.x)); b.roll(Math.atan2(g - h, len)); b.box(0, -0.018, -0.018, len, 0.018, 0.018, 'xX'); b.pop(); } if (T.detail > 1) for (let m = 1; m < 6; m++) { const t = m / 6, x = q.x + (p.x - q.x) * t, y = q.y + (p.y - q.y) * t, e = h + (g - h) * t; b.box(x - 0.009, e + 0.25, -y - 0.009, x + 0.009, e + 1.15, -y + 0.009, 'yY'); } }); void i; });
  }

  // the ring of the Meta Sudans, a cone of a fountain where the gladiators washed, taken down in 1936: only its outline in the paving is left
  function square(T) {
    const b = own(T, 'square'), g = -0.22, x = -120, y = -59; R.trav(b, 0.62); for (const [r0, r1, h] of [[7.6, 8.4, 0.14], [2.3, 3.1, 0.16]]) { b.push(); b.move(x, g, -y); b.lathe([[r1, 0], [r1, h], [r0, h], [r0, 0]], 48); b.pop(); } R.slabs(b, 0.5); b.push(); b.move(x, g, -y); b.lathe([[7.6, 0.03], [0.001, 0.05]], 48); b.pop();
    // the foot of the Colossus: a gilded bronze Nero, later the Sun, over thirty metres high. Blocks of tufa mark where it stood, with holm oaks on them
    const c = own(T, 'colossus'), rnd = K.RNG(6), q = [[-135.6, 21.3], [-119.2, 21.3], [-119.2, 35], [-135.6, 35]]; R.mass(T, c, [q], -0.5, 1.15, rnd, R.tufa, 0.95, { wear: 0.5 }); R.earth(c, 0.55); c.box(-134.6, 0.9, -34.2, -120.2, 1.0, -22.2, 'xXzZy');
    // stone posts and chains that keep cars off the square
    const post = own(T, 'posts'); for (let i = 0; i < 46; i++) { const a = -0.62 + i / 45 * (PI + 0.35), px = Math.cos(a) * 116.5, py = Math.sin(a) * 100.5; const h = T.ground(px, py); R.trav(post, 0.7); post.push(); post.move(px, h, -py); post.lathe([[0.19, 0], [0.17, 0.62], [0.20, 0.66], [0.17, 0.78], [0.001, 0.86]], 10); post.pop(); T.solidWalls.push([px - 0.1, py, px + 0.1, py]); }
    // the gladiators' school: the wall that holds up the street round its yard
    const l = own(T, 'ludus'), w = [[153, 41], [261, 41], [261, 81], [153, 81]]; w.forEach((p, i) => { const n = w[(i + 1) % 4], A = P.along([p, n], 6); for (let j = 1; j < A.length; j++) { const s = A[j - 1], e = A[j], o = i === 0 ? [0, -3.6] : i === 1 ? [3.6, 0] : i === 2 ? [0, 1.6] : [-1.6, 0], gs = T.ground(s.x + o[0], s.y + o[1]), ge = T.ground(e.x + o[0], e.y + o[1]); (j % 4 === 1 ? R.tufa : R.brick)(l, 0.8); l.quad(e.x, -3, -e.y, s.x, -3, -s.y, s.x, gs + 0.1, -s.y, e.x, ge + 0.1, -e.y); R.trav(l, 0.7); P.quad(l, [e.x, e.y, ge + 0.12], [s.x, s.y, gs + 0.12], [s.x + o[0], s.y + o[1], gs + 0.06], [e.x + o[0], e.y + o[1], ge + 0.06]); T.solidWalls.push([s.x, s.y, e.x, e.y]); } R.rail(T, A.map(q => [q.x, q.y]), q => T.ground(q.x + (i === 1 ? 3.6 : i === 3 ? -1.6 : 0), q.y + (i === 0 ? -3.6 : i === 2 ? 1.6 : 0)) + 0.1, { b: l, gap: 3 }); });
    P.furnish(T, { box: [-470, 322, -292, 284], gap: 30, bench: 3, skip: (px, py) => EX.inside(px, py, [T.place.via]) || Math.hypot(px + 342, py + 6) < 9 || (px / 112) ** 2 + (py / 96) ** 2 < 1 || inside(px, py, [-140, -84, -112, -84]) || inside(px, py, [-335, -137, -76, -48]) || inside(px, py, [-289, -140, -62, 50]) });
  }

  X.push(T => { masses(T); edges(T); square(T); });
})(typeof self !== 'undefined' ? self : this);
