/*
 * The shapes everyone and everything on Gullrock Isle is made from (index.html loads this before its own script).
 *
 *   const S = window.DZShapes({ THREE, hi });      hi false: phones and Fast graphics, the same shapes in fewer triangles
 *   S.box(a, b, c, o)     a unit box with truly rounded sides and smooth shading, cut into a x b x c squares. It has the size the old
 *                         rounded box had (0.548 from the middle to the middle of a face), so every outfit's pieces still sit where
 *                         they did. o: p how square it is seen from above (2 a ball, 4 a soft box), q the same up and down, along: 'y'
 *                         or 'z' which way "up and down" runs, top: q for the upper half, tight: squares gathered toward the edges.
 *                         userData.raw keeps the plain box's points and userData.seg the squares, for parts painted square by square.
 *   S.round, S.small      the everyday rounded box, and the one for little things
 *   S.torso(a, b, c)      a body with straight sides, painted in a x b x c squares (really cut finer)
 *   S.kinds, S.surf      hats, belts, helmets, beards and the rest, and where their surface is
 *   S.arm, S.leg          a sleeve (along z) and a trouser leg (down y, painted in 4 x 10 x 4 squares)
 *   S.head, S.headZ(x, y) a bare head round (0, 0, 0), and how far forward its front is
 *   S.neck, S.ear, S.nose, S.eye, S.glint, S.brow, S.smile, S.hand(side), S.boot, S.locks(top)
 *
 *   S.plain, S.patch, S.cap, S.roll      a flat-sided box cut into squares, the face opening of a costume head, a round shoulder, a rolled blanket
 *
 *   S.pine(v), S.oak(v), S.bush(v)       trees and bushes, a few of each (v)
 *   S.rock(moss, fine), S.crystal(), S.log(), S.stump(), S.bale(), S.car(), S.tractor(), S.wheel(lugs, side), S.wing()
 *                         the rest of the island and the glider's wing. Where one of these gives back several shapes, each is a colour of its own.
 *
 * All of them are plain triangles in pairs (every six points are one square), without colours, for bagAdd().
 */
window.DZShapes = function (X) {
  'use strict';
  const { THREE, hi } = X;
  const V = THREE.Vector3, PI = Math.PI, HALF = 0.548, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());

  function box(a, b, c, o) {
    o = o || {}; const p = o.p || 4, q0 = o.q || p, qt = o.top || q0, al = o.along === 'z' ? 2 : 1, u = al === 2 ? 1 : 2;
    return once(['box', a, b, c, p, q0, qt, al, o.tight || 0].join(), () => {
      const g = new THREE.BoxGeometry(1, 1, 1, a, b, c).toNonIndexed(), P = g.attributes.position.array, N = g.attributes.normal.array, raw = new Float32Array(P), t = [0, 0, 0], n = [0, 0, 0];
      for (let i = 0; i < P.length; i += 3) {
        for (let k = 0; k < 3; k++) { let v = P[i + k] * 2; if (o.tight) v = Math.sign(v) * Math.pow(Math.abs(v), o.tight); t[k] = v; }
        const q = t[al] > 0 ? qt : q0, m = Math.pow(Math.abs(t[0]), p) + Math.pow(Math.abs(t[u]), p), W = Math.pow(m, q / p) + Math.pow(Math.abs(t[al]), q), s = HALF / Math.pow(W, 1 / q), f = m > 1e-9 ? Math.pow(m, q / p - 1) : 0;
        for (let k = 0; k < 3; k++) { P[i + k] = t[k] * s; n[k] = Math.sign(t[k]) * (k === al ? Math.pow(Math.abs(t[k]), q - 1) : Math.pow(Math.abs(t[k]), p - 1) * f); }
        const l = Math.hypot(n[0], n[1], n[2]) || 1; N[i] = n[0] / l; N[i + 1] = n[1] / l; N[i + 2] = n[2] / l;
      }
      g.deleteAttribute('uv'); g.userData = { raw, seg: [a, b, c] }; return g;
    });
  }
  // several placed pieces as one: [geometry, x, y, z, sx, sy, sz, rx, ry, rz]
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Matrix3(), _v = new V();
  function join(list) {
    const P = [], N = [];
    for (const [g, x, y, z, sx, sy, sz, rx, ry, rz] of list) {
      _m.compose(new V(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), new V(sx, sy, sz)); _n.getNormalMatrix(_m); const a = g.attributes.position, b = g.attributes.normal, flip = _m.determinant() < 0;
      for (let i = 0; i < a.count; i++) { const k = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; _v.fromBufferAttribute(a, k).applyMatrix4(_m); P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(b, k).applyMatrix3(_n).normalize(); N.push(_v.x, _v.y, _v.z); }
    }
    return make(P, N);
  }
  function make(P, N) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }
  // a grid of points (rows of the same length) as squares, shaded smooth; wrap: the last point of a row joins the first
  function grid(rows, wrap, flip) {
    const R = rows.length, C = rows[0].length, nor = rows.map((r) => r.map(() => new V())), at = (i, j) => rows[i][wrap ? (j + C) % C : j], P = [], N = [], a = new V(), b = new V();
    const quads = []; for (let i = 0; i < R - 1; i++) for (let j = 0; j < (wrap ? C : C - 1); j++) quads.push([[i, j], [i, (j + 1) % C], [i + 1, (j + 1) % C], [i + 1, j]]);
    for (const k of quads) { const [A, B, D, E] = k.map(([i, j]) => rows[i][j]); a.set(D[0] - A[0], D[1] - A[1], D[2] - A[2]); b.set(E[0] - B[0], E[1] - B[1], E[2] - B[2]); a.cross(b); if (flip) a.negate(); for (const [i, j] of k) nor[i][j].add(a); }
    for (const k of quads) for (const w of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const [i, j] = k[w], p = at(i, j), n = _v.copy(nor[i][j]).normalize(); P.push(p[0], p[1], p[2]); N.push(n.x, n.y, n.z); }
    return make(P, N);
  }
  // a turned shape: [radius, height] from the bottom up
  const turn = (prof, seg) => grid(prof.map(([r, y]) => Array.from({ length: seg }, (_, i) => { const t = (i / seg) * PI * 2; return [Math.sin(t) * r, y, Math.cos(t) * r]; })), true);

  const plain = (a, b, c) => once(['plain', a, b, c].join(), () => { const g = new THREE.BoxGeometry(1, 1, 1, a, b, c).toNonIndexed(); g.deleteAttribute('uv'); return g; });   // a flat-sided box cut into squares
  const round = hi ? box(5, 5, 5, { tight: 0.72 }) : box(4, 4, 4), small = hi ? box(3, 3, 3, { tight: 0.5 }) : box(2, 2, 2);
  const torso = (a, b, c) => once(['torso', a, b, c].join(), () => { const T = hi ? [8, 14, 5] : [4, 7, 3], k = [a, b, c].map((n, i) => Math.max(1, Math.round(T[i] / n))), g = box(a * k[0], b * k[1], c * k[2], { p: 3.4, q: 6, top: 3.4 }), Q = g.attributes.position.array; for (let i = 0; i < Q.length; i += 3) { const s = 1 - 0.03 * clamp((-0.12 - Q[i + 1]) / 0.16, 0, 1); Q[i] *= s; Q[i + 2] *= s; }   // (a little narrower at the hips, so a belt stands proud)
    const h = make(g.attributes.position.array, g.attributes.normal.array); h.userData = { raw: g.userData.raw, seg: [a, b, c] }; return h; });
  // what the pieces of an outfit are made from, by what they are for (pieceKind in index.html picks one). p, q and qt say how square each is
  // (see box), so that anything pinned to it can lie on its surface (S.surf)
  const kind = (hs, ls, p, q, qt) => ({ geo: box(...(hi ? hs : ls), { p, q, top: qt }), p, q, qt: qt || q });
  const kinds = {
    round: { geo: round, p: 4, q: 4, qt: 4 }, small: { geo: small, p: 4, q: 4, qt: 4 }, torso: { p: 3.4, q: 6, qt: 3.4 }, head: { p: 2.75, q: 2.75, qt: 2.75 }, flat: { flat: true },
    strap: kind([8, 2, 5], [4, 2, 3], 3.4, 9), skirt: kind([8, 6, 5], [4, 3, 3], 3.4, 11),          // belts and coat skirts, cut like the torso so that they lie on it evenly
    crown: kind([6, 5, 6], [4, 3, 4], 2.6, 7, 2.7), tall: kind([6, 4, 6], [4, 2, 4], 2.4, 9, 6), band: kind([6, 2, 6], [4, 2, 4], 2.6, 9),   // caps and domed hats, top hats, hat bands
    brim: kind([7, 2, 7], [4, 2, 4], 2.15, 4), helmet: kind([7, 7, 7], [4, 4, 4], 2.9, 2.9), beard: kind([5, 5, 4], [3, 3, 2], 2.5, 2.4),
  };
  // how far out the surface of such a piece is (1: the middle of its side) at (u, v) across it (-1 to 1). up: the top or bottom, not a side
  const surf = (k, u, v, up) => {
    if (k.flat) return 1; u = Math.min(0.96, Math.abs(u)); const q = up || v > 0 ? k.qt : k.q; v = Math.min(k.q > 7 && !up && !(v > 0 && k.qt < 7) ? 0.6 : 0.96, Math.abs(v));   // (a flat band is flat right to its edge)
    return up ? Math.pow(Math.max(0.02, 1 - Math.pow(Math.pow(u, k.p) + Math.pow(v, k.p), q / k.p)), 1 / q) : Math.pow(Math.max(0.02, Math.pow(1 - Math.pow(v, q), k.p / q) - Math.pow(u, k.p)), 1 / k.p);
  };
  const patch = hi ? box(6, 6, 1, { p: 3, q: 3 }) : box(3, 3, 1, { p: 3, q: 3 });   // the skin showing in the face opening of a costume head
  const cap = hi ? box(5, 5, 5, { p: 2.25 }) : box(3, 3, 3, { p: 2.25 });   // a shoulder
  const arm = hi ? box(3, 3, 14, { p: 2.3, q: 8, along: 'z' }) : box(2, 2, 8, { p: 2.3, q: 8, along: 'z' });
  const leg = (() => { const g = hi ? box(4, 20, 4, { p: 2.6, q: 14 }) : box(2, 10, 2, { p: 2.6, q: 14 }), h = make(g.attributes.position.array, g.attributes.normal.array); h.userData = { raw: g.userData.raw, seg: [4, 10, 4] }; return h; })();

  // ---- the head: a soft skull, 0.57 wide, 0.62 tall and 0.59 deep (the jaw is drawn in later, with everything on it, by bodyRig)
  const HX = 0.285, HY = 0.31, HZ = 0.2946, HP = 2.75, k = 1 / HALF;
  const head = (() => { const g = hi ? box(8, 9, 8, { p: HP }) : box(4, 5, 4, { p: HP }); return join([[g, 0, 0, 0, HX * k, HY * k, HZ * k]]); })();
  const headZ = (x, y) => -HZ * Math.pow(Math.max(0.05, 1 - Math.pow(Math.abs(x) / HX, HP) - Math.pow(Math.abs(y) / HY, HP)), 1 / HP);
  const neck = turn([[0.25, 1.44], [0.19, 1.5], [0.142, 1.55], [0.122, 1.61], [0.124, 1.74]], hi ? 14 : 8);
  const ball = (seg, rows) => turn(Array.from({ length: rows + 1 }, (_, i) => [Math.sin((i / rows) * PI) || 1e-4, -Math.cos((i / rows) * PI)]), seg), B8 = ball(hi ? 10 : 6, hi ? 6 : 4), B6 = ball(6, 4);
  const ear = join([[B8, 0, 0, 0, 0.032, 0.068, 0.05, 0, 0.35, 0]]);
  const nose = join([[B8, 0, -0.012, 0, 0.038, 0.034, 0.04], [B6, 0, 0.028, 0.012, 0.022, 0.05, 0.028, 0.25, 0, 0]]);
  const eye = join([[B8, 0, 0, 0, 0.039, 0.06, 0.022]]), glint = join([[B6, 0, 0, 0, 0.0125, 0.016, 0.008]]);
  // a bar bent along a path, the same width all the way with thin ends
  const bar = (pts, r, seg) => grid(pts.map((p, i) => { const e = i === 0 || i === pts.length - 1 ? 0.25 : 1; return Array.from({ length: seg }, (_, j) => { const t = (j / seg) * PI * 2; return [p[0], p[1] + Math.cos(t) * r * e, p[2] + Math.sin(t) * r * 0.8 * e]; }); }), true, true);
  const brow = bar([[-0.048, -0.008, 0.008], [-0.02, 0.006, 0], [0.02, 0.006, 0], [0.048, -0.004, 0.008]], 0.0125, 4);
  const smile = bar(Array.from({ length: 7 }, (_, i) => { const x = lerp(-0.075, 0.075, i / 6); return [x, x * x * 4.6, headZ(x, -0.15 + x * x * 4.6) - headZ(0, -0.15)]; }), 0.0085, 4);

  // a rolled blanket on top of a backpack, lying across it
  const roll = join([[turn([[0.001, -0.232], [0.05, -0.232], [0.062, -0.222], [0.062, -0.115], [0.056, -0.108], [0.056, -0.092], [0.062, -0.085], [0.062, 0.085], [0.056, 0.092], [0.056, 0.108], [0.062, 0.115], [0.062, 0.222], [0.05, 0.232], [0.001, 0.232]], hi ? 12 : 7), 0, 0, 0, 1, 1, 1, 0, 0, PI / 2]]);

  // ---- a fist round a grip: the back of the hand, four fingers one above the other, a thumb on the inside (side 1: the right hand)
  const hand = (side) => once('hand' + side, () => { const L = hi ? box(3, 2, 3, { tight: 0.6, p: 3 }) : small;
    return hi ? join([[small, 0.008 * side, 0, 0.03, 0.125, 0.145, 0.12]].concat([0.053, 0.0175, -0.018, -0.052].map((y, i) => [L, 0.002 * side, y, -0.036 + (i === 3 ? 0.006 : i === 0 ? 0.002 : 0), 0.132 - (i === 3 ? 0.012 : 0), 0.042, 0.088]), [[L, -0.056 * side, 0.036, -0.004, 0.05, 0.052, 0.12, -0.25, side * 0.3, 0]]))
      : join([[small, 0, 0, 0, 0.14, 0.157, 0.168], [small, -0.053 * side, 0.03, -0.012, 0.056, 0.062, 0.095]]); });

  // ---- a boot at the end of a leg (the leg's own space: the ground at -0.862). part: which points are the sole (they are drawn lighter)
  const boot = (() => {
    const A = [], sole = [], put = (g, s, x, y, z, sx, sy, sz, rx) => { const j = join([[g, x, y, z, sx, sy, sz, rx || 0]]); A.push(j); for (let i = 0; i < j.attributes.position.count; i++) sole.push(s); };
    const up = hi ? box(4, 4, 4, { p: 2.6, q: 6 }) : box(2, 2, 2, { p: 2.6, q: 6 }), toe = hi ? box(4, 3, 5, { p: 3 }) : box(2, 2, 2, { p: 3 }), slab = hi ? box(4, 1, 6, { p: 3, q: 20 }) : box(2, 1, 3, { p: 3, q: 20 });
    put(up, 0, 0, -0.735, 0.008, 0.245, 0.2, 0.25); put(toe, 0, 0, -0.785, -0.115, 0.255, 0.155, 0.31, 0.1); put(slab, 1, 0, -0.842, -0.055, 0.274, 0.042, 0.44);
    if (hi) { put(slab, 1, 0, -0.822, 0.085, 0.27, 0.05, 0.15); put(small, 2, 0, -0.722, -0.08, 0.13, 0.09, 0.16, 0.62); const lace = box(3, 1, 1, { p: 5, q: 3 }); for (const z of [-0.075, -0.118, -0.158]) put(lace, 1, 0, -0.69 - (z + 0.075) * -0.72, z, 0.12, 0.018, 0.02, 0.62); }
    const P = [], N = []; for (const j of A) { P.push(...j.attributes.position.array); N.push(...j.attributes.normal.array); } return { pos: P, nor: N, part: sole };
  })();

  // ---- hair: a cap over the back and sides of the head whose lower edge falls in locks. top: over the crown and forehead too (a bare head)
  const locks = (top) => once('locks' + !!top, () => {
    const nu = hi ? 28 : 12, nv = hi ? 9 : 5, rows = [], back = (t) => 0.5 + 0.5 * Math.cos(t);   // t = 0 at the nape, PI at the forehead
    for (let i = 0; i <= nv; i++) rows.push(Array.from({ length: nu }, (_, j) => {
      const t = (j / nu) * PI * 2, b = back(t), side = Math.abs(Math.sin(t)), tuft = (j % 2 ? 0.022 : 0) + 0.012 * Math.sin(j * 2.6);
      const low = b > 0.42 ? lerp(-0.035, -0.17, clamp((b - 0.42) / 0.4, 0, 1)) : top ? lerp(-0.02, 0.165, clamp((0.42 - b) / 0.22, 0, 1)) : lerp(-0.02, 0.2, clamp((0.42 - b) / 0.12, 0, 1)), hiY = top ? HY * 0.998 : HY * 0.72;
      const v = i / nv, y = lerp(hiY, low - tuft, Math.pow(v, top ? 1.35 : 1)), h = clamp(1 - Math.pow(Math.abs(y) / HY, HP), 0, 1), r = Math.pow(h, 1 / HP), cx = Math.sin(t), cz = Math.cos(t), m = Math.pow(Math.pow(Math.abs(cx), HP) + Math.pow(Math.abs(cz), HP), -1 / HP);
      const puff = (i === nv ? -0.006 : 0.03 + 0.012 * Math.sin(v * PI) + (j % 2 ? 0.006 : 0)) + (top ? 0.012 * (1 - v) : 0) - (top ? 0 : 0.026 * clamp((0.45 - b) / 0.2, 0, 1));   // (flatter over the forehead, where a hat sits)
      return [cx * m * (r * HX + puff), y + (top && i === 0 ? 0.035 : top ? 0.03 * (1 - v) : 0), cz * m * (r * HZ + puff)];
    }));
    const g = [grid(rows, true, true)];
    if (top) { const f = Array.from({ length: hi ? 6 : 4 }, (_, i, n = hi ? 6 : 4) => { const x = lerp(-0.17, 0.17, i / (n - 1)), y = 0.2 - 0.3 * x * x; return [small, x, y, headZ(x, y) - 0.012, 0.085, 0.11, 0.055, 0.35, 0, 0.35 + x * 1.2]; }); g.push(join(f)); }
    return join(g.map((q) => [q, 0, 0, 0, 1, 1, 1]));
  });
  /* ---- the island's trees, rocks, bushes and cars ----
   * Each is one geometry in metres for a thing of size 1, with userData.k: how much lighter or darker (red, green, blue) each corner is
   * than the colour it is painted, for the shade under a branch, moss on a stone or the shine along a car's shoulder. */
  const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, S3 = (t) => t * t * (3 - 2 * t);
  const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = S3(x - i), b = S3(y - j), c = S3(z - k), f = (q, w, e) => hash(i + q, j + w, k + e);
    return lerp(lerp(lerp(f(0, 0, 0), f(1, 0, 0), a), lerp(f(0, 1, 0), f(1, 1, 0), a), b), lerp(lerp(f(0, 0, 1), f(1, 0, 1), a), lerp(f(0, 1, 1), f(1, 1, 1), a), b), c) * 2 - 1; };
  const rnd = (seed) => { let s = seed * 7919 + 13; return () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff; };
  // puts pieces together with their shades: [geometry, shade(x, y, z, nx, ny, nz) -> [r, g, b] or one number]
  function shaded(list) {
    const P = [], N = [], K = [];
    for (const [g, fn] of list) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { const k = fn ? fn(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]) : 1; P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); if (k.length) K.push(k[0], k[1], k[2]); else K.push(k, k, k); } }
    const g = make(P, N); g.userData.k = new Float32Array(K); return g;
  }
  const tree = (wood, green) => { const g = shaded(wood.concat(green)); g.userData.wood = wood.reduce((n, [q]) => n + q.attributes.position.count, 0); return g; };
  // a lump: a ball pushed in and out by f(direction) -> [x, y, z], shaded smooth
  function lump(detail, f) {
    const g = new THREE.IcosahedronGeometry(1, detail), q = g.index ? g.toNonIndexed() : g, a = q.attributes.position.array, P = new Float32Array(a.length), N = new Float32Array(a.length), m = new Map(), key = (i) => Math.round(a[i] * 4096) + ',' + Math.round(a[i + 1] * 4096) + ',' + Math.round(a[i + 2] * 4096);
    for (let i = 0; i < a.length; i += 3) { const k = key(i); let v = m.get(k); if (!v) m.set(k, (v = { p: f(a[i], a[i + 1], a[i + 2]), n: new V() })); P.set(v.p, i); }
    const u = new V(), w = new V(); for (let i = 0; i < a.length; i += 9) { u.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); w.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); u.cross(w); for (let k = 0; k < 9; k += 3) m.get(key(i + k)).n.add(u); }
    for (let i = 0; i < a.length; i += 3) { const n = u.copy(m.get(key(i)).n).normalize(); N[i] = n.x; N[i + 1] = n.y; N[i + 2] = n.z; }
    return make(P, N);
  }
  const trunk = (prof) => [turn(prof, hi ? 9 : 6), (x, y) => lerp(0.72, 1.06, clamp(y / 1.2, 0, 1)) * (y > 1.9 ? 0.72 : 1)];

  // a fir: tiers of drooping branches with ragged edges, dark underneath
  const pine = (v) => once('pine' + v, () => {
    const R = rnd(v + 3), L = [], T = hi ? [[2.0, 5.1, 2.35], [3.3, 6.0, 2.0], [4.5, 6.9, 1.6], [5.65, 7.65, 1.18], [6.7, 8.25, 0.74]] : [[2.1, 5.6, 2.3], [4.2, 7.0, 1.7], [6.0, 8.25, 1.05]], n = hi ? 14 : 8;
    T.forEach(([y0, y1, w], t) => {
      const tw = R() * 6.283, lx = (R() - 0.5) * 0.12, lz = (R() - 0.5) * 0.12, jag = Array.from({ length: n }, (_, j) => (j % 2 ? 0.78 : 1.02) + (R() - 0.5) * 0.14), ring = (f, y, j0) => Array.from({ length: n }, (_, j) => { const a = tw + (j / n) * PI * 2, q = w * f * (j0 ? jag[j] : lerp(1, jag[j], 0.35)); return [lx + Math.sin(a) * q, y - (j0 && !(j % 2) ? 0.16 * w * 0.5 : 0), lz + Math.cos(a) * q]; });
      const tip = ring(0.03, y1), rim = ring(1, y0, 1), rows = hi ? [rim, ring(0.6, lerp(y0, y1, 0.36)), tip] : [rim, tip];
      const up = 0.86 + 0.07 * t * (5 / T.length);
      L.push([grid(rows, true), (x, y) => { const h = clamp((y - y0) / (y1 - y0), 0, 1), k = up * (h < 0.1 ? 1.2 : h < 0.5 ? 0.98 : t === T.length - 1 ? 1.12 : 0.66); return [k * (h < 0.1 ? 1.08 : 1), k * 1.02, k * 0.92]; }]);
      L.push([grid([ring(0.22, y0 + 0.5), rim], true), () => [0.46, 0.54, 0.58]]);
    });
    return tree([trunk([[0.46, -0.3], [0.38, 0.12], [0.3, 0.5], [0.26, 2.7]])], L);
  });
  // lumps of leaves: [x, y, z, rx, ry, rz]; what is buried inside another lump is left out
  function leaves(blobs, detail, seed, low, high) {
    const inside = (x, y, z, i) => blobs.some((b, j) => j !== i && Math.hypot((x - b[0]) / b[3], (y - b[1]) / b[4], (z - b[2]) / b[5]) < 0.9), out = [];
    blobs.forEach((b, i) => {
      const g = lump(detail, (x, y, z) => { const q = 1 + 0.17 * noise(x * 2.3 + seed * 5 + i * 3, y * 2.3 + 9, z * 2.3 + i) + 0.07 * noise(x * 5 + i, y * 5, z * 5 + seed); return [b[0] + x * b[3] * q, b[1] + y * b[4] * q * (y < 0 ? 0.86 : 1), b[2] + z * b[5] * q]; }), p = g.attributes.position.array, n = g.attributes.normal.array, P = [], N = [];
      for (let k = 0; k < p.length; k += 9) { if (inside(p[k], p[k + 1], p[k + 2], i) && inside(p[k + 3], p[k + 4], p[k + 5], i) && inside(p[k + 6], p[k + 7], p[k + 8], i)) continue; if (Math.max(p[k + 1], p[k + 4], p[k + 7]) < 0) continue; for (let e = k; e < k + 9; e++) { P.push(p[e]); N.push(n[e]); } }
      out.push([make(P, N), (x, y, z, nx, ny) => { const h = clamp((y - low) / (high - low), 0, 1), k = lerp(0.5, 1.2, S3(clamp(ny * 0.55 + 0.5, 0, 1))) * lerp(0.74, 1.08, h); return [k * lerp(0.9, 1.12, h), k, k * lerp(1.05, 0.82, h)]; }]);
    });
    return out;
  }
  const oak = (v) => once('oak' + v, () => {
    const R = rnd(v + 11), n = hi ? 6 : 3, B = [[0, 4.35, 0, 1.95, 1.75, 1.95]], a0 = R() * 6;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * PI * 2 + (R() - 0.5) * 0.5, q = 1.2 + R() * 0.25, s = 1.15 + R() * 0.35; B.push([Math.sin(a) * q, 3.75 + (i % 2) * 0.75 + R() * 0.3, Math.cos(a) * q, s, s * 0.88, s]); }
    B.push([0.45, 5.6, -0.25, 1.4, 1.15, 1.4]);
    const W = [trunk([[0.62, -0.3], [0.48, 0.1], [0.37, 0.55], [0.32, 1.8], [0.4, 3.2]])];
    if (hi) for (const s of [-1, 1]) W.push([join([[turn([[0.17, 0], [0.1, 1.7]], 5), 0, 1.75, 0, 1, 1, 1, 0.25 * s, 0, 0.75 * s]]), () => 0.8]);
    return tree(W, leaves(B, hi ? 2 : 1, v, 2.5, 6.6));
  });
  const bush = (v) => once('bush' + v, () => { const R = rnd(v + 29), a = R() * 6, B = [[0, 0.5, 0, 0.72, 0.72, 0.72]]; for (let i = 0; i < (hi ? 3 : 2); i++) { const t = a + i * (hi ? 2.1 : 2.8) + R() * 0.4, s = 0.5 + R() * 0.16; B.push([Math.sin(t) * 0.52, 0.36 + R() * 0.14, Math.cos(t) * 0.52, s, s * 0.95, s]); } return shaded(leaves(B, hi ? 2 : 1, v + 40, -0.1, 1.2)); });

  // a boulder: the twelve-sided stone its solid is cut from (index.html, hullBoxes), its edges worn round and pale, dark at the foot,
  // with moss on top (moss 1). fine: for the big ones
  const rock = (moss, fine) => once('rock' + moss + fine, () => {
    let src = new THREE.DodecahedronGeometry(1, 0); src = src.index ? src.toNonIndexed() : src; let T = []; const a = src.attributes.position.array, faces = [];
    for (let i = 0; i < a.length; i += 9) { const p = [0, 3, 6].map((k) => new V(a[i + k], a[i + k + 1], a[i + k + 2])); T.push(p); const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); if (!faces.some((f) => f.dot(n) > 0.99)) faces.push(n); }
    const h = faces[0].dot(T[0][0]), lv = fine < 0 ? 0 : hi ? (fine ? 2 : 1) : 0; for (let l = 0; l < lv; l++) { const U = []; for (const [p, q, s] of T) { const m = (x, y) => x.clone().add(y).multiplyScalar(0.5), pq = m(p, q), qs = m(q, s), sp = m(s, p); U.push([p, pq, sp], [pq, q, qs], [sp, qs, s], [pq, qs, sp]); } T = U; }
    const P = [], N = [], K = [], w = new V();
    for (const f of T) for (const p of f) {
      const d = p.clone().normalize(); let s = 0, top = 0, sec = 0; w.set(0, 0, 0); for (const n of faces) { const c = n.dot(d) / h; if (c <= 0) continue; s += Math.pow(c, 20); w.addScaledVector(n, Math.pow(c, hi ? 13 : 40)); if (c > top) { sec = top; top = c; } else if (c > sec) sec = c; }
      const q = Math.pow(s, -1 / 20) * 1.012 * (1 - 0.035 * (0.5 + 0.5 * noise(d.x * 2.4 + 5, d.y * 2.4, d.z * 2.4))); w.normalize(); P.push(d.x * q, d.y * q, d.z * q); N.push(w.x, w.y, w.z);
      const edge = clamp((sec / top - 0.86) / 0.14, 0, 1), y = d.y * q; let k = lerp(0.62, 1.04, clamp((y + 0.75) / 0.7, 0, 1)) * (1 + 0.13 * edge) * (0.97 + 0.05 * w.y); const m = moss ? S3(clamp((w.y - 0.45) / 0.3 + 0.7 * noise(d.x * 3 + 2, d.y * 3, d.z * 3 + 7), 0, 1)) * 0.85 : 0;
      K.push(lerp(k, 0.68, m), lerp(k, 0.92, m), lerp(k, 0.42, m));
    }
    const g = make(P, N); g.userData.k = new Float32Array(K); return g;
  });

  // a tyre on its rim, lying flat (its axle is y), 1 in radius and 1 wide: { tyre, rim }. lugs: a tractor's
  // side: 1 or -1 leaves out the half nobody sees, tucked under a car
  const wheel = (lugs, side) => once('wheel' + lugs + side, () => {
    const n = side ? (hi ? 16 : 9) : hi ? 20 : 10, L = [[turn(side > 0 ? [[0.97, -0.5], [0.97, 0.36], [0.86, 0.5], [0.58, 0.46]] : side ? [[0.58, -0.46], [0.86, -0.5], [0.97, -0.36], [0.97, 0.5]] : [[0.55, -0.42], [0.62, -0.5], [0.86, -0.5], [0.97, -0.36], [0.97, 0.36], [0.86, 0.5], [0.62, 0.5], [0.55, 0.42]], n), (x, y, z) => (Math.hypot(x, z) > 0.9 ? 0.9 : 1.2)]];
    if (lugs && hi) { const g = new THREE.BoxGeometry(0.09, 0.5, 0.1).toNonIndexed(), P = []; g.deleteAttribute('uv'); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, s = i % 2 ? 1 : -1; P.push([g, Math.sin(a) * 0.985, s * 0.23, Math.cos(a) * 0.985, 1, 1, 1, 0, a + PI / 2, 0]); } L.push([join(P), () => 1.35]); }
    return { tyre: shaded(L), rim: shaded((side ? [side] : [-1, 1]).map((s) => { const p = [[0.001, s * 0.34], [0.16, s * 0.34], [0.2, s * 0.2], [0.44, s * 0.24], [0.56, s * 0.46], [0.6, s * 0.44]]; return [turn(s > 0 ? p.reverse() : p, n), (x, y, z) => { const d = Math.hypot(x, z); return d < 0.17 ? 0.8 : d < 0.3 ? 0.7 : 1.05; }]; })) };
  });

  /* a parked car, nose to +x, 4.3 m long, fitted round the car's solid boxes: { paint, glass, dark, metal, lamp, tail } */
  const car = () => once('car', () => {
    const top = [[-2.12, 0.86], [-2.02, 0.98], [-1.5, 1.05], [-0.4, 1.06], [0.75, 1.05], [1.5, 0.99], [1.98, 0.88], [2.12, 0.74]], wide = [[-2.12, 0.74], [-2.0, 0.88], [-1.4, 0.95], [0, 0.96], [1.4, 0.95], [1.95, 0.87], [2.12, 0.7]];
    const tab = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0] || i === T.length - 1) { const [a, b] = [T[i - 1], T[i]]; return lerp(a[1], b[1], S3(clamp((x - a[0]) / (b[0] - a[0]), 0, 1)) * 0.5 + 0.5 * clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); } };
    const xs = hi ? [-2.14, -2.1, -1.98, -1.75, -1.4, -0.9, -0.3, 0.3, 0.9, 1.4, 1.75, 1.98, 2.1, 2.14] : [-2.12, -1.98, -1.4, 0, 1.4, 1.98, 2.12];
    const sec = (x, i) => { const end = i === 0 || i === xs.length - 1, t = tab(top, x) - (end ? 0.08 : 0), w = tab(wide, x) * (end ? 0.9 : 1), b = 0.3 + (end ? 0.08 : Math.abs(x) > 1.9 ? 0.03 : 0), half = [[w * 0.86, b], [w * 0.97, b + 0.07], [w, lerp(b, t, 0.5)], [w * 0.985, lerp(b, t, 0.7)], [w * 0.93, t - 0.06], [w * 0.8, t], [w * 0.4, t + 0.025]]; return half.map(([v, y]) => [x, y, v]).concat(half.slice().reverse().map(([v, y]) => [x, y, -v])); };
    const rows = xs.map(sec), body = grid(rows, false, true), cap = (row, f) => grid([row.slice(0, 7), row.slice(7).reverse()], false, f);
    const shine = (x, y, z, nx, ny) => 0.7 + 0.34 * clamp((y - 0.3) / 0.6, 0, 1) + (ny > 0.35 && ny < 0.9 ? 0.16 : 0);
    // the cabin: windows all round, under a roof on four pillars
    const base = [-1.62, 1.0], roof = [-1.06, 0.28], y0 = 1.03, y1 = 1.74, w0 = 0.83, w1 = 0.66, ringAt = (u) => { const a = lerp(base[0], roof[0], u), b = lerp(base[1], roof[1], u), w = lerp(w0, w1, u), y = lerp(y0, y1, u), c = 0.1, R = []; for (const [x, z] of [[a + c, w], [b - c * 1.4, w], [b, w - c * 1.4], [b, -w + c * 1.4], [b - c * 1.4, -w], [a + c, -w], [a, -w + c], [a, w - c]]) R.push([x, y, z]); return R; };
    const glass = grid([ringAt(0), ringAt(1)], true, false), post = (x0, z0, x1, z1, r) => { const d = new V(x1 - x0, y1 - y0, z1 - z0), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q), g = new THREE.BoxGeometry(r, l, 0.05).toNonIndexed(); g.deleteAttribute('uv'); return [g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 1, 1, 1, e.x, e.y, e.z]; };
    const slab = hi ? box(6, 2, 5, { p: 5, q: 3 }) : box(3, 1, 3, { p: 5, q: 3 }), posts = []; for (const s of [-1, 1]) posts.push(post(0.96, s * 0.78, 0.25, s * 0.62, 0.08), post(-1.56, s * 0.77, -1.03, s * 0.61, 0.13), post(-0.3, s * 0.84, -0.32, s * 0.67, 0.07));
    const paint = [[body, shine], [cap(rows[0], false), () => 0.86], [cap(rows[rows.length - 1], true), () => 0.9], [join([[slab, -0.39, 1.77, 0, 1.52 / 1.096, 0.13 / 1.096, 1.42 / 1.096]].concat(posts)), (x, y, z, nx, ny) => 0.86 + 0.24 * clamp(ny, 0, 1)]];
    if (hi) for (const s of [-1, 1]) paint.push([join([[small, 0.72, 1.12, s * 0.97, 0.13, 0.12, 0.16]]), () => 1]);   // mirrors
    // dark parts: the arches the wheels stand in, tyres, bumpers, grille, door lines, handles
    const dark = [], arch = (r, w, n, z, x, y) => { const s = z < 0 ? -1 : 1, A = [], C = []; for (let i = 0; i <= n; i++) { const a = lerp(-0.12, PI + 0.12, i / n); A.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); C.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z - s * w]); } const mid = A.map(() => [x, y, z]); return [grid([mid, A], false, s > 0), grid([A, C], false, s > 0)]; };
    const flat = (g) => { const p = g.attributes.position.array, n = g.attributes.normal.array; return make(Array.from(p), Array.from(n)); }, n = hi ? 14 : 8, metal = [];
    for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) {
      for (const g of arch(0.47, 0.1, n, s * 0.968, x, 0.4)) dark.push([flat(g), () => 0.55]);
      const W = wheel(0, s), on = (g) => join([[g, x, 0.375, s * 0.865, 0.375, 0.25, 0.375, PI / 2]]);
      dark.push([on(W.tyre), (a, b) => (Math.hypot(a - x, b - 0.375) > 0.34 ? 1 : 1.35)]);
      metal.push([on(W.rim), (a, b) => { const d = Math.hypot(a - x, b - 0.375); return d < 0.065 ? 0.9 : d < 0.12 ? 0.6 : 1.02; }]);
    }
    const bar3 = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.deleteAttribute('uv'); return [g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 1, 1, 1]; }, bump = hi ? box(2, 3, 4, { p: 4, q: 4 }) : small;
    // a line down the body's side, where a door shuts
    const seam = (x, w) => { const L = []; for (const s of [-1, 1]) { const h = (q) => sec(q, 1).slice(1, 6).map(([a, b, c]) => [a, b, s * (c + 0.006)]); L.push([grid([h(x - w), h(x + w)], false, s < 0), 0, 0, 0, 1, 1, 1]); } return L; };
    dark.push([join([[bump, 2.1, 0.43, 0, 0.17, 0.17, 1.56], [bump, -2.1, 0.45, 0, 0.17, 0.17, 1.6], bar3(-1.2, 0.27, -0.9, 1.2, 0.34, 0.9), bar3(2.1, 0.6, -0.42, 2.155, 0.74, 0.42)]), () => 1.5]);
    if (hi) dark.push([join([-0.32, 0.8, -1.06].reduce((L, x) => L.concat(seam(x, 0.011)), [])), () => 0.9]);
    if (hi) metal.push([join([bar3(-0.52, 0.84, -0.985, -0.38, 0.87, 0.985), bar3(0.58, 0.84, -0.985, 0.72, 0.87, 0.985), bar3(2.15, 0.655, -0.4, 2.165, 0.685, 0.4)]), () => 1.1]);
    const lampAt = (x, y, z, w) => [small, x, y, z, 0.1, 0.16, w];
    return { paint: shaded(paint), glass: shaded([[glass, (x, y) => lerp(0.8, 1.7, clamp((y - y0) / (y1 - y0), 0, 1))]]), dark: shaded(dark), metal: shaded(metal), lamp: join([lampAt(2.06, 0.72, 0.58, 0.28), lampAt(2.06, 0.72, -0.58, 0.28)]), tail: join([lampAt(-2.07, 0.78, 0.6, 0.26), lampAt(-2.07, 0.78, -0.6, 0.26)]) };
  });

  // a six-sided crystal, 1 from its middle to its tips, darker at the root
  const crystal = () => once('crystal', () => {
    const P = [], N = [], prof = [[0, -1], [0.52, -0.62], [0.62, 0.38], [0, 1]], at = (i, k) => { const a = (k / 6) * PI * 2 + 0.2, q = prof[i]; return new V(Math.sin(a) * q[0], q[1] + (i === 2 ? 0.16 * Math.sin(k * 2.4) : 0), Math.cos(a) * q[0]); };
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k + 1), d = at(i + 1, k); for (const T of i === 0 ? [[a, c, d]] : i === 2 ? [[a, b, d]] : [[a, b, c], [a, c, d]]) { const n = T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0])).normalize(); for (const p of T) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); } } }
    return shaded([[make(P, N), (x, y, z, nx, ny, nz) => lerp(0.55, 1.3, clamp((y + 1) / 1.7, 0, 1)) * (0.94 + 0.12 * Math.sin(nx * 5 + nz * 7))]]);
  });
  // a log on its side is a turned round of bark (y along it) with a pale sawn face at each end: { bark, end }
  const log = () => once('log', () => { const n = hi ? 28 : 10, m = hi ? 8 : 2; return { bark: shaded([[grid(Array.from({ length: m + 1 }, (_, k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2, q = (k === 0 || k === m ? 0.97 : 1) + (hi ? (i % 2 ? -0.035 : 0.01) + 0.05 * noise(Math.sin(a) * 2, k * 0.7, Math.cos(a) * 2) : 0); return [Math.sin(a) * q, k / m - 0.5, Math.cos(a) * q]; })), true), (x, y, z) => (hi ? lerp(0.62, 1.06, clamp((Math.hypot(x, z) - 0.93) / 0.09, 0, 1)) : 0.95) + 0.1 * noise(x * 2, y * 9, z * 2)]]), end: shaded([-1, 1].map((s) => { const rings = [0.001, 0.2, 0.22, 0.42, 0.44, 0.62, 0.64, 0.8, 0.82, 0.96], p = rings.map((q) => [q, s * 0.505]); return [turn(s > 0 ? p.reverse() : p, n), (x, y, z) => { const i = rings.findIndex((q) => Math.hypot(x, z) < q + 0.012); return i > 7 ? 0.84 : [1.02, 1.02, 0.84, 0.86, 1, 1, 0.85, 0.87][i]; }]; })) }; });
  // a bale of straw, 1 each way: worn corners, pinched a little where the twine goes round
  const bale = () => once('bale', () => { const g = box(hi ? 9 : 5, hi ? 4 : 2, hi ? 5 : 3, { p: 9, q: 9 }), p = g.attributes.position.array, q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const d = Math.min(Math.abs(p[i] - 0.2), Math.abs(p[i] + 0.2)), s = (1 - 0.045 * clamp(1 - d / 0.09, 0, 1)) / 1.096; q[i] = p[i] / 1.096; q[i + 1] = p[i + 1] * s; q[i + 2] = p[i + 2] * s; } return shaded([[make(q, g.attributes.normal.array), (x, y) => lerp(0.78, 1.05, clamp(y + 0.5, 0, 1))]]); });
  const stump = () => once('stump', () => shaded([[turn([[1.5, -0.6], [1.22, 0.05], [1.05, 0.4], [1, 1]], hi ? 16 : 10), (x, y) => lerp(0.72, 1, clamp(y, 0, 1))]]));
  /* the farm's tractor, nose to -x, its middle at 0,0: { paint, dark, glass, lamp } (its wheels are put on by the page) */
  const tractor = () => once('tractor', () => {
    const b = hi ? box(6, 5, 7, { p: 4.5, q: 4.5 }) : small, S = (x0, y0, z0, x1, y1, z1, g) => [g || b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 1.096, (y1 - y0) / 1.096, (z1 - z0) / 1.096], bar = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.deleteAttribute('uv'); return [g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 1, 1, 1]; };
    const wing = (z0, z1) => { const n = hi ? 12 : 7, at = (r, z) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(-0.1, PI * 0.93, i / n); return [1.6 + Math.cos(a) * r, 0.85 + Math.sin(a) * r, z]; }), rows = [at(0.93, z0), at(0.98, z0), at(0.98, z1), at(0.93, z1), at(0.93, z0)]; return [grid(rows, false, false), 0, 0, 0, 1, 1, 1]; };
    const top = (x, y, z, nx, ny) => 0.8 + 0.24 * clamp((y - 0.5) / 1.1, 0, 1) + (ny > 0.5 ? 0.06 : 0);
    const paint = [[join([S(-2.5, 0.78, -0.5, -0.45, 1.5, 0.5), S(-0.7, 0.7, -0.68, 2.9, 1.3, 0.68), wing(0.72, 1.32), wing(-1.32, -0.72), S(-0.72, 2.44, -0.88, 1.24, 2.64, 0.88, hi ? box(6, 3, 6, { p: 8, q: 4 }) : small)]), top]];
    for (const [x0, x1] of [[-0.42, -0.34], [0.98, 0.98]]) for (const s of [-1, 1]) paint.push([join([bar(x0 - 0.04, 1.2, s * 0.68 - 0.04, x1 + 0.04, 2.54, s * 0.68 + 0.04)]), () => 0.92]);
    const dark = [[join([bar(-2.44, 0.5, -0.3, 2.7, 0.8, 0.3), bar(-2.53, 0.86, -0.36, -2.46, 1.38, 0.36), bar(-1.98, 0.48, -1.05, -1.9, 0.6, 1.05), bar(1.54, 0.79, -1.05, 1.66, 0.91, 1.05), [turn([[0.06, 0], [0.06, 1.0], [0.045, 1.02]], 8), -1.1, 1.45, 0.3, 1, 1, 1], [turn([[0.09, 0], [0.09, 0.5]], 8), -1.1, 1.62, 0.3, 1, 1, 1], bar(2.85, 0.6, -0.12, 3.05, 0.7, 0.12)]), () => 1]];
    if (hi) { const v = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) v.push(bar(-2.05 + i * 0.3, 0.98, s * 0.502 - 0.012, -1.87 + i * 0.3, 1.3, s * 0.502 + 0.012)); dark.push([join(v), () => 1]); }
    return { paint: shaded(paint), dark: shaded(dark), glass: shaded([[join([S(-0.38, 1.25, -0.64, 0.98, 2.5, 0.64, hi ? box(4, 3, 4, { p: 7, q: 7 }) : small)]), (x, y) => lerp(0.8, 1.6, clamp((y - 1.2) / 1.3, 0, 1))]]), lamp: join([[small, -2.5, 1.28, 0.27, 0.12, 0.17, 0.2], [small, -2.5, 1.28, -0.27, 0.12, 0.17, 0.2]]) };
  });
  /* the glider's wing, its middle at y 0, front to -z: a stretched cloth over a dark front tube and four ribs, turned up at the ends, its
   * back edge scalloped between the ribs. { mid, left, right, stripe, frame }, each a colour of its own */
  const wing = () => once('wing', () => {
    const U = 1.93, up = (u) => 0.27 * Math.pow(clamp((Math.abs(u) - 0.35) / 1.58, 0, 1), 1.5), front = (u) => -0.6 + 0.16 * Math.pow(Math.abs(u) / U, 2.4), rib = [0, 0.7, 1.34, U], back = (u) => { const a = Math.abs(u), i = a < rib[1] ? 0 : a < rib[2] ? 1 : 2, q = (a - rib[i]) / (rib[i + 1] - rib[i]); return 0.58 - 0.13 * Math.sin(PI * clamp(q, 0, 1)) - 0.24 * Math.pow(a / U, 3); };
    const n = hi ? 7 : 4, sec = (u, off) => { const z0 = front(u), z1 = back(u), T = [], D = []; for (let j = 0; j <= n; j++) { const q = j / n, z = lerp(z0, z1, q), c = up(u) + 0.075 * Math.sin(PI * Math.pow(q, 0.7)), h = 0.045 * Math.sqrt(1 - q) * (0.4 + q * 1.4) + 0.008 + (off || 0); T.push([u, c + h, z]); if (!off) D.push([u, c - h * 0.7, z]); } return off ? T : T.concat(D.reverse()); };
    const span = (a, b, m) => grid(Array.from({ length: m + 1 }, (_, i) => sec(lerp(a, b, i / m))), true, true), lit = (x, y, z, nx, ny) => (ny > 0 ? lerp(0.92, 1.06, clamp(ny, 0, 1)) : 0.74) * (1 - 0.12 * Math.pow(Math.abs(Math.cos((PI * clamp(Math.abs(x) - 0.06, 0, 9)) / 0.66)), 14)), m = hi ? 1 : 0.5, side = (s) => shaded([[s < 0 ? span(-U, -0.7, 10 * m) : span(0.7, U, 10 * m), lit]]);
    const along = (list, r) => grid(list.map(([x, y, z]) => Array.from({ length: hi ? 7 : 4 }, (_, i, k = hi ? 7 : 4) => { const a = (i / k) * PI * 2; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; })), true, false), under = (u) => { const S = sec(u), D = S.slice(n + 1).reverse(), w = 0.02; return grid([D.map(([x, y, z]) => [x - w, y + 0.01, z]), D.map(([x, y, z]) => [x - w, y - 0.03, z]), D.map(([x, y, z]) => [x + w, y - 0.03, z]), D.map(([x, y, z]) => [x + w, y + 0.01, z])], false, true); };
    const edge = Array.from({ length: hi ? 21 : 11 }, (_, i, k = hi ? 20 : 10) => { const u = lerp(-U, U, i / k); return [u, up(u) + 0.012, front(u) + 0.01]; }), F = [[along(edge, 0.052), () => 1]];
    for (const u of [-1.34, -0.7, 0.7, 1.34]) F.push([under(u), () => 1]);
    for (const s of [-1, 1]) F.push([box(1, 2, hi ? 6 : 3, { p: 6, q: 3 }), 0, s]);
    const tips = F.splice(-2).map(([g, , s]) => [join([[g, s * U, up(U) + 0.045, (front(U) + back(U)) / 2, 0.05, 0.12, (back(U) - front(U) + 0.08) / 1.05]]), () => 1.1]);
    return { mid: shaded([[span(-0.7, 0.7, 10 * m), lit]]), left: side(-1), right: side(1), stripe: shaded([[grid([sec(-0.07, 0.006), sec(0.07, 0.006)], false, true), lit]]), frame: shaded(F.concat(tips)) };
  });
  return { box, plain, round, small, torso, kinds, surf, patch, cap, arm, leg, head, headZ, HEAD: [HX, HY, HZ], neck, ear, nose, eye, glint, brow, smile, hand, boot, locks, roll, noise, pine, oak, bush, rock, car, wheel, crystal, wing, log, stump, bale, tractor, grid, turn, join, make };
};
