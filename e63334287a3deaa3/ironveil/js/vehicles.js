/* WWII: Frontline: the vehicles that stand about its maps (December 2026): the army truck, the staff car and the saloon, our
   tank, the crashed glider, and the burnt-out truck, car and tank. props.js keeps the rest (carts, trains, guns). Until then each
   was a dozen bevelled boxes.

   Everything is shaped from two pieces. shell() is bodywork: rounded sections joined along the vehicle, with a crease wherever
   one run of sections ends and the next begins (a bonnet, a cab, a cast turret). sheet() is a grid of points with a thickness:
   mudguards, canvas, a torn skin. A wreck is the same vehicle with its glass, tyres, canvas and seats gone and its metal
   burnt, let down on its rims. Every vehicle's nose is toward local +Z (our tank's group: +X, as it always was).

   The colliders are the ones each vehicle had, to the centimetre (you can climb on a truck's bonnet and shoot through a burnt
   car's windows), and nothing here draws from the props' shared random stream, so nothing built after a vehicle moves: what
   varies comes from own(), seeded by where it stands. On Low there are fewer sides and the smallest parts are left out. No
   vehicle carries a national, unit or maker's mark. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI, xf = MO.xf, lerp = MO.lerp, sat = MO.sat, V3 = THREE.Vector3;
  const low = () => MO.R.Q.name === 'low';
  /* their hundred small boxes take the plainer bevel (geo.js) on every quality: what is big and round is lofted */
  const plainly = (fn) => (...a) => { const k = MO.lightBoxes; MO.lightBoxes = true; try { return fn(...a); } finally { MO.lightBoxes = k; } };
  const own = (x, z, k) => MO.rng((Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ k) >>> 0);
  const geo = (P, N, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
  /* mud thrown up from the road: a colour for a point y above it */
  const MUD = (y) => { const k = sat((0.95 - y) / 0.75) * 0.75; return [1 + 0.1 * k, 1 - 0.04 * k, 1 - 0.22 * k]; };

  /* bodywork. runs: a list of runs, each a list of sections {z, w, y0, y1, r, rb, t, x}: w its half width, y0 to y1 its height,
     r the radius of its upper corners, rb of its lower ones, t the half width at the top if the sides lean in, x its middle.
     o.cap: [first end, last end] closed; o.shade(x, y, z) a brightness or colour. section() is one section's points, [x, y, z, the way out], from its lower
     right corner up, over and down to its lower left one */
  const section = (s, n) => { const out = [], t = s.t === undefined ? s.w : s.t, r = s.r || 0.02, rb = s.rb === undefined ? r : s.rb;
    for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { const q = sy > 0 ? r : rb;
      for (let i = 0; i <= n; i++) { const u = i / n * PI / 2, an = sx > 0 ? (sy < 0 ? -PI / 2 + u : u) : (sy > 0 ? PI / 2 + u : PI + u), nx = Math.cos(an), ny = Math.sin(an), y = (sy > 0 ? s.y1 - q : s.y0 + q) + ny * q, w = lerp(s.w, t, (y - s.y0) / Math.max(0.01, s.y1 - s.y0));
        out.push([(s.x || 0) + sx * (w - q) + nx * q, y, s.z, nx, ny]); } }
    return out; };
  function shell(runs, o) {
    o = o || {}; const n = o.n || (low() ? 2 : 4), P = [], N = [], C = [], I = [], a = new V3(), b = new V3(), c = new V3();
    const put = (p, nn) => { P.push(p[0], p[1], p[2]); N.push(nn.x, nn.y, nn.z); const k = o.shade ? o.shade(p[0], p[1], p[2]) : 1; if (k.length) C.push(k[0], k[1], k[2]); else C.push(k, k, k); return P.length / 3 - 1; };
    runs.forEach((run, ri) => { const R = run.map((s) => section(s, n)), m = R[0].length, base = P.length / 3, dir = Math.sign(run[run.length - 1].z - run[0].z) || 1;
      for (let i = 0; i < R.length; i++) for (let j = 0; j < m; j++) { const p = R[i][j], A = R[Math.max(0, i - 1)][j], B = R[Math.min(R.length - 1, i + 1)][j]; a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
        b.set(p[3], p[4], 0); b.addScaledVector(a, -b.dot(a)).normalize(); put(p, b); }
      for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const j1 = (j + 1) % m, q = [base + i * m + j, base + i * m + j1, base + (i + 1) * m + j1, base + (i + 1) * m + j]; if (dir > 0) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
      for (const e of [0, 1]) if (o.cap && o.cap[e] && ri === (e ? runs.length - 1 : 0)) { const L = R[e ? R.length - 1 : 0], z = (e ? 1 : -1) * dir; c.set(0, 0, z); const b0 = P.length / 3; for (const p of L) put(p, c);
        for (let j = 1; j < m - 1; j++) if (z > 0) I.push(b0, b0 + j, b0 + j + 1); else I.push(b0, b0 + j + 1, b0 + j); } });
    return geo(P, N, C, I);
  }
  /* a sheet: G[i][j] the points of a grid, facing the way (i direction) x (j direction) (o.flip: the other way), o.th thick (its
     back is o.back as bright), smooth all over; o.shade(x, y, z) */
  function sheet(G, o) {
    o = o || {}; const P = [], N = [], C = [], I = [], n = G.length, m = G[0].length, a = new V3(), b = new V3(), s = o.flip ? -1 : 1, nn = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = G[Math.max(0, i - 1)][j], B = G[Math.min(n - 1, i + 1)][j], D = G[i][Math.max(0, j - 1)], E = G[i][Math.min(m - 1, j + 1)];
      a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(E[0] - D[0], E[1] - D[1], E[2] - D[2]); a.cross(b).normalize().multiplyScalar(s); nn.push([a.x, a.y, a.z]); }
    const put = (p, q, sg, th, k) => { P.push(p[0] - q[0] * th, p[1] - q[1] * th, p[2] - q[2] * th); N.push(q[0] * sg, q[1] * sg, q[2] * sg); let c = o.shade ? o.shade(p[0], p[1], p[2]) : 1; if (!c.length) c = [c, c, c]; C.push(c[0] * k, c[1] * k, c[2] * k); };
    const quad = (x, y, z, w, f) => { if (f) I.push(x, y, z, x, z, w); else I.push(x, z, y, x, w, z); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) put(G[i][j], nn[i * m + j], 1, 0, 1);
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) quad(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1, s > 0);
    if (o.th) { const k0 = n * m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) put(G[i][j], nn[i * m + j], -1, o.th, o.back === undefined ? 0.6 : o.back);
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) quad(k0 + i * m + j, (k0 + (i + 1) * m + j), k0 + (i + 1) * m + j + 1, k0 + i * m + j + 1, s < 0);
      const E = []; for (let i = 0; i < n - 1; i++) E.push([i * m, (i + 1) * m, 1], [i * m + m - 1, (i + 1) * m + m - 1, 0]); if (!o.loop) for (let j = 0; j < m - 1; j++) E.push([j, j + 1, 0], [(n - 1) * m + j, (n - 1) * m + j + 1, 1]);
      for (const [p, q, f] of E) quad(p, q, k0 + q, k0 + p, (f ? 1 : 0) === (s > 0 ? 0 : 1)); }
    return geo(P, N, C, I);
  }
  const along = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2] || 0)), false, 'centripetal'), out = []; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); out.push([v.x, v.y, v.z]); } return out; };
  /* a mudguard (s: which side) along a path of [z, y], from x0 out to x1, its outer edge turned down by lip */
  const guard = (b, mat, s, path, x0, x1, lip, col, n) => { const L = along(path, n || (low() ? 9 : 22)), pr = low() ? [[0, 0], [0.8, 0.01], [1, -lip]] : [[0, -0.01], [0.35, 0.012], [0.7, 0.012], [0.9, -0.004], [0.975, -0.4 * lip], [1, -lip]];
    b.add(sheet(L.map(([z, y]) => pr.map(([u, d]) => [s * lerp(x0, x1, u), y + d, z])), { th: 0.018, flip: s < 0, back: 0.45, shade: (x, y) => MUD(y) }), mat, null, col); };

  // ---- parts they share
  /* a wheel on an axle along x: a tyre with its lugs, a dished steel wheel with hand holes and nuts. out: which side its face is */
  const wheels = {};
  function wheel(b, m, r, wd, mat, out, o) {
    const lo = low(), key = r + ',' + wd + (lo ? 'L' : ''), W = o && o.burnt;
    if (!wheels[key]) { const T = new MO.Builder(), D = new MO.Builder(), h = wd / 2, sg = lo ? 12 : 22, zr = xf(0, 0, 0, 0, 0, PI / 2);
      T.add(MO.lathe([[r * 0.6, -h * 0.75], [r * 0.7, -h], [r * 0.86, -h * 0.98], [r * 0.955, -h * 0.8], [r * 0.975, -h * 0.5], [r * 0.975, h * 0.5], [r * 0.955, h * 0.8], [r * 0.86, h * 0.98], [r * 0.7, h], [r * 0.6, h * 0.75]], sg), 'x', zr);
      if (!lo) for (let i = 0; i < 24; i++) for (const e of [-1, 1]) { const a = (i + (e > 0 ? 0.5 : 0)) / 24 * 2 * PI; T.add(new THREE.BoxGeometry(wd * 0.46, 0.032, 0.05), 'x', xf(0, 0, 0, a, 0, 0).multiply(xf(e * wd * 0.23, r * 0.985, 0, 0, e * 0.42, 0))); }
      D.add(MO.lathe([[0, h * 0.62], [r * 0.16, h * 0.62], [r * 0.2, h * 0.5], [r * 0.22, h * 0.15], [r * 0.42, h * 0.05], [r * 0.5, h * 0.3], [r * 0.55, h * 0.72], [r * 0.62, h * 0.8], [r * 0.63, h * 0.6], [r * 0.6, -h * 0.6], [r * 0.62, -h * 0.8], [r * 0.5, -h * 0.6], [0, -h * 0.5]].reverse(), sg), 'x', zr.clone().multiply(xf(0, 0, 0, PI, 0, 0)));
      wheels[key] = [T.merged('x', false), D.merged('x', false)]; for (const g of wheels[key]) g.deleteAttribute('color'); }
    const M = m.clone().multiply(xf(0, 0, 0, 0, out < 0 ? PI : 0, 0)), [T, D] = wheels[key];
    if (!W) b.add(T, 'rubber', M, [1.25, 1.12, 0.95]); b.add(D, mat, M, W ? 0.7 : 0.8);
    if (lo || (o && o.inner)) return; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; b.add(new THREE.CircleGeometry(r * 0.07, 8), 'void', M.clone().multiply(xf(wd * 0.11, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 0, PI / 2, 0))); b.add(new THREE.CylinderGeometry(r * 0.03, r * 0.03, 0.03, 6), 'steel_dark', M.clone().multiply(xf(wd * 0.12, Math.cos(a + 0.5) * r * 0.28, Math.sin(a + 0.5) * r * 0.28, 0, 0, PI / 2)), 1.4); }
  }
  /* a pane in its frame: w wide, h high, at matrix m, facing its +z; burnt: the frame alone, dark behind it */
  function pane(b, m, w, h, mat, o) { o = o || {}; const f = o.f || 0.035; b.add(new THREE.BoxGeometry(w, h, 0.012), o.burnt ? 'void' : 'glass', m);
    for (const s of [-1, 1]) { b.add(MO.chamferBox(f, h + f, 0.03, 0.006), mat, m.clone().multiply(xf(s * w / 2, 0, 0.006)), o.col || 0.85); b.add(MO.chamferBox(w + f, f, 0.03, 0.006), mat, m.clone().multiply(xf(0, s * h / 2, 0.006)), o.col || 0.85); } }
  /* a headlamp facing +z, its glass covered but for a slit */
  const lamp = (b, x, y, z, r, mat) => { b.add(MO.lathe([[0, -r * 1.1], [r * 0.5, -r * 1.0], [r * 0.9, -r * 0.45], [r, 0], [r * 1.08, 0.004], [r * 1.08, 0.024], [r * 0.94, 0.028]], low() ? 9 : 16), mat, xf(x, y, z, PI / 2, 0, 0), 0.9); b.cyl('steel_dark', r * 0.95, r * 0.95, 0.012, x, y, z + 0.016, { rx: PI / 2, seg: 14, col: 0.7 }); b.box('glass', r * 1.1, r * 0.22, 0.008, x, y - r * 0.05, z + 0.026, { ch: 0 }); b.box('steel_dark', r * 1.3, 0.012, r * 0.5, x, y + r * 0.16, z + 0.05, { ch: 0, rx: 0.2 }); };
  const rod = (b, mat, pts, r, col, seg) => b.add(MO.tube(pts, r, seg || (low() ? 4 : 6)), mat, null, col);
  const can = (b, x, y, z, ry, mat) => { b.box(mat, 0.17, 0.4, 0.33, x, y + 0.2, z, { ry: ry, ch: 0.035 }); if (!low()) { const m = xf(x, y, z, 0, ry, 0); for (const e of [-1, 1]) for (const k of [-0.7, 0.7]) b.add(new THREE.BoxGeometry(0.008, 0.36, 0.022), mat, m.clone().multiply(xf(e * 0.087, 0.2, 0, k, 0, 0)), 0.8); for (const k of [-0.05, 0, 0.05]) b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), 'steel_dark', m.clone().multiply(xf(k, 0.435, 0.0, PI / 2, 0, 0))); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), 'steel_dark', m.clone().multiply(xf(0, 0.42, 0.12, 0.5, 0, 0))); } };
  /* a burnt tyre's wires, hanging on its rim */
  const wires = (b, q, m, r) => { if (q() < 0.55) b.add(new THREE.TorusGeometry(r * 0.72, 0.035, 5, 14, PI * (0.6 + q())), 'rubber', m.clone().multiply(xf(0, 0, 0, 0, PI / 2, q() * 6)), 0.55); };

  // ---- the three-ton truck
  /* its parts, nose to +z, standing on y 0. mat its paint; w: burnt out (w.q its stream): no glass, tyres or canvas, the bonnet
     sprung, the bed's boards charred through; open: the canvas rolled up at the back */
  const truck = plainly((b, mat, w, open) => {
    const lo = low(), q = w && w.q, S = 'steel_dark', DK = w ? 'wreck' : S, bd = w ? 'charcoal' : 'planks', mud = (x, y) => MUD(y);
    // the frame: two rails and their cross members, axles, springs, the prop shaft, the exhaust
    for (const s of [-1, 1]) { b.box(DK, 0.08, 0.17, 6.5, s * 0.42, 0.76, -0.28, { ch: 0.012, col: 0.9 });
      if (!lo) for (const az of [2.0, -1.9]) for (let k = 0; k < 3; k++) { const l = 0.62 - k * 0.15, P = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; P.push([az + u * l, 0.53 + 0.12 * u * u * (l / 0.62) * (l / 0.62) - k * 0.018]); } b.add(sheet(P.map(([z, y]) => [[s * 0.52, y, z], [s * 0.6, y, z]]), { th: 0.014, flip: s < 0 }), S, null, 1.2); } }
    for (const z of [2.75, 1.0, -0.6, -2.6, -3.45]) b.box(DK, 0.8, 0.12, 0.08, 0, 0.75, z, { ch: 0 });
    b.cyl(DK, 0.05, 0.05, 1.7, 0, 0.46, 2.0, { rz: PI / 2, seg: 8 }); b.cyl(DK, 0.075, 0.075, 1.9, 0, 0.46, -1.9, { rz: PI / 2, seg: 8 }); b.sph(DK, 0.2, 0, 0.46, -1.9, { sx: 1, sy: 1, sz: 1.15, seg: 12, seg2: 8 }); b.cyl(DK, 0.035, 0.035, 2.6, 0, 0.58, -0.45, { rx: PI / 2 - 0.05, seg: 6 });
    if (!lo) { b.cyl(DK, 0.09, 0.09, 0.8, 0.62, 0.66, -0.55, { rx: PI / 2, seg: 10 }); rod(b, DK, [[0.45, 0.8, 0.9], [0.62, 0.66, 0.2], [0.62, 0.66, -1.2], [0.7, 0.68, -2.6], [0.95, 0.62, -3.0]], 0.032, 1.2); }
    // wheels: one at each front corner, two at each back one
    for (const s of [-1, 1]) for (const [x, z, gone] of [[0.92, 2.0, q && s > 0 && q() < 0.4], [0.82, -1.9], [1.07, -1.9]]) { if (gone) { b.cyl('wreck', 0.13, 0.16, 0.14, s * 0.86, 0.46, z, { rz: PI / 2, seg: 10 }); continue; }
      const m = xf(s * x, 0.46, z); wheel(b, m, 0.46, 0.24, mat, z > 0 || x > 1 ? s : -s, { burnt: w, inner: x < 0.9 }); if (w) wires(b, q, m, 0.46); }
    // the front mudguards, running down into the steps; the bumper and its hooks; mud flaps at the back
    for (const s of [-1, 1]) { guard(b, mat, s, [[2.6, 0.68], [2.57, 0.88], [2.4, 1.05], [2.05, 1.13], [1.7, 1.08], [1.42, 0.9], [1.22, 0.7], [1.0, 0.62], [0.5, 0.61], [-0.1, 0.61]], 0.5, 1.1, 0.075);
      if (!lo) for (let i = 0; i < 6; i++) b.box(S, 0.46, 0.012, 0.03, s * 0.84, 0.628, 0.86 - i * 0.17, { ch: 0, col: 1.5 });
      b.box(w ? 'charcoal' : 'rubber', 0.52, 0.42, 0.02, s * 0.95, 0.72, -2.52, { ch: 0, rx: 0.06 }); rod(b, S, [[s * 0.42, 0.74, 3.05], [s * 0.42, 0.78, 3.17], [s * 0.42, 0.7, 3.2], [s * 0.42, 0.65, 3.12]], 0.02, 1.2); }
    { const P = along([[-1.06, 0.72, 2.94], [-0.98, 0.72, 3.04], [-0.7, 0.72, 3.08], [0, 0.72, 3.09], [0.7, 0.72, 3.08], [0.98, 0.72, 3.04], [1.06, 0.72, 2.94]], lo ? 8 : 16);
      b.add(sheet(P.map((p) => [[p[0], 0.64, p[2] - 0.05], [p[0], 0.645, p[2]], [p[0], 0.72, p[2] + 0.012], [p[0], 0.795, p[2]], [p[0], 0.8, p[2] - 0.05]]), { th: 0.012 }), mat, null, 0.85); }
    // the bonnet: tapering to the radiator, a rib down the middle, louvres in its sides; its shell and slats; the guard over them
    const hood = [[{ z: 1.12, w: 0.6, t: 0.55, y0: 0.98, y1: 1.79, r: 0.17, rb: 0.03 }, { z: 1.6, w: 0.54, t: 0.49, y0: 0.96, y1: 1.765, r: 0.17, rb: 0.03 }, { z: 2.3, w: 0.47, t: 0.43, y0: 0.94, y1: 1.72, r: 0.16, rb: 0.03 }, { z: 2.86, w: 0.42, t: 0.39, y0: 0.92, y1: 1.665, r: 0.15, rb: 0.03 }]];
    b.add(shell(hood, { cap: [0, 1], shade: mud }), mat);
    b.add(shell([[{ z: 2.85, w: 0.445, t: 0.415, y0: 0.88, y1: 1.7, r: 0.15, rb: 0.05 }, { z: 2.95, w: 0.445, t: 0.415, y0: 0.88, y1: 1.7, r: 0.15, rb: 0.05 }]], { cap: [0, 1], shade: mud }), mat, null, 0.95);
    b.box('void', 0.72, 0.62, 0.01, 0, 1.27, 2.952, { ch: 0 }); for (let i = 0, n = lo ? 7 : 13; i < n; i++) b.box(S, 0.022, 0.64, 0.03, -0.34 + i * 0.68 / (n - 1), 1.27, 2.96, { ch: 0, col: 1.3 });
    for (const y of [1.02, 1.27, 1.52]) b.box(mat, 0.98, 0.03, 0.02, 0, y, 3.0, { ch: 0.006 }); for (const x of [-0.48, -0.16, 0.16, 0.48]) b.box(mat, 0.03, 0.72, 0.02, x, 1.22, 2.995, { ch: 0.006 });
    b.box(S, 0.03, 0.02, 1.7, 0, 1.735, 1.98, { ch: 0, rx: 0.052 });
    if (!lo) for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { const z = 1.42 + i * 0.105, x = lerp(0.545, 0.445, (z - 1.12) / 1.74); b.box(mat, 0.02, 0.32, 0.05, s * x, 1.34, z, { ry: s * -0.5, ch: 0.005, rz: s * 0.06 }); } for (const z of [1.45, 2.55]) b.box(S, 0.03, 0.09, 0.05, s * lerp(0.6, 0.45, (z - 1.12) / 1.74), 1.04, z, { ch: 0.008, col: 1.3 }); }
    if (w) b.add(sheet([0, 1, 2, 3].map((i) => [0, 1, 2, 3, 4].map((j) => [-0.5 + j * 0.22, 1.78 + i * 0.11 + 0.02 * Math.sin(j * 2 + i), 1.35 + i * 0.32 - 0.14 * i * i * 0.3 + j * 0.02])), { th: 0.012, flip: true }), mat, null, 0.8);      // half the bonnet, sprung up by the heat
    for (const s of [-1, 1]) { lamp(b, s * 0.66, 1.2, 2.72, 0.12, w ? 'wreck' : mat); b.cyl(S, 0.018, 0.018, 0.14, s * 0.66, 1.06, 2.68, { seg: 5 }); }
    // the cab: its scuttle, doors with their hinges and handles, a split windscreen under a peak, a rounded roof
    b.add(shell([[{ z: 1.24, w: 0.62, t: 0.58, y0: 0.96, y1: 1.8, r: 0.17, rb: 0.03 }, { z: 1.12, w: 0.9, t: 0.88, y0: 0.94, y1: 1.84, r: 0.12, rb: 0.03 }]], { cap: [0, 0], shade: mud }), mat);
    b.add(shell([[{ z: 1.17, w: 0.985, t: 0.915, y0: 0.93, y1: 2.42, r: 0.13, rb: 0.03 }, { z: 1.0, w: 1.0, t: 0.93, y0: 0.93, y1: 2.485, r: 0.17, rb: 0.03 }, { z: 0.3, w: 1.0, t: 0.93, y0: 0.93, y1: 2.5, r: 0.18, rb: 0.03 }, { z: -0.04, w: 1.0, t: 0.92, y0: 0.93, y1: 2.47, r: 0.17, rb: 0.03 }, { z: -0.13, w: 0.97, t: 0.89, y0: 0.93, y1: 2.42, r: 0.15, rb: 0.03 }]], { cap: [1, 1], shade: mud }), mat);
    const lean = Math.atan2(0.07, 1.5);
    for (const s of [-1, 1]) { pane(b, xf(s * 0.41, 2.1, 1.178, -0.04, 0, 0), 0.74, 0.42, mat, { burnt: w }); if (!lo && !w) rod(b, S, [[s * 0.41, 1.87, 1.2], [s * 0.36, 2.08, 1.205]], 0.007, 1);
      const m = xf(s * 0.985, 1.62, 0.52, 0, s * PI / 2, 0).multiply(xf(0, 0, 0, -lean, 0, 0));      // a frame on the door: +z out of the cab, y up it
      b.add(MO.chamferBox(0.96, 1.3, 0.022, 0.008), mat, m.clone().multiply(xf(0, -0.02, 0.006)), 1.03); pane(b, m.clone().multiply(xf(0.0, 0.42, 0.02)), 0.74, 0.42, mat, { burnt: w, f: 0.045 });
      b.add(MO.chamferBox(0.13, 0.025, 0.03, 0.008), S, m.clone().multiply(xf(s * 0.36, 0.06, 0.035)), 1.4);
      if (!lo) { for (const y of [-0.5, 0.05]) b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6), S, m.clone().multiply(xf(-s * 0.485, y, 0.022)), 1.2); rod(b, S, [[s * 0.95, 1.95, 1.12], [s * 1.12, 2.0, 1.2], [s * 1.14, 2.08, 1.2]], 0.009, 1); b.box(S, 0.12, 0.17, 0.02, s * 1.14, 2.14, 1.2, { ch: 0.008, ry: s * 0.2 }); } }
    b.add(sheet([[-0.86, 0], [-0.4, 0.012], [0.4, 0.012], [0.86, 0]].map(([x, d]) => [[x, 2.4 + d, 1.16], [x, 2.38 + d, 1.27], [x, 2.35 + d, 1.33]]), { th: 0.012, flip: true }), mat, null, 0.9);
    pane(b, xf(0, 2.08, -0.135, 0, PI, 0), 0.7, 0.26, mat, { burnt: w });
    if (w) b.box('charcoal', 1.8, 0.5, 0.5, 0, 1.25, 0.4, { ch: 0.05 });
    // between the cab and the back wheels: the fuel tank and cans one side, the spare wheel the other
    b.add(shell([[{ z: -0.28, w: 0.17, x: -0.86, y0: 0.5, y1: 0.98, r: 0.08 }, { z: -1.2, w: 0.17, x: -0.86, y0: 0.5, y1: 0.98, r: 0.08 }]], { cap: [1, 1], shade: mud }), mat, null, 0.85); for (const z of [-0.45, -1.03]) b.box(S, 0.36, 0.5, 0.035, -0.86, 0.74, z, { ch: 0 }); b.cyl(S, 0.045, 0.045, 0.05, -0.96, 1.0, -0.4, { seg: 8 });
    if (!w) wheel(b, xf(0.94, 0.66, -0.78), 0.42, 0.22, mat, 1);
    // the bed: bearers, boards with gaps between them, sides of three planks held by irons, a tailboard on chains
    for (let i = 0; i < (lo ? 3 : 6); i++) b.box(w ? 'charcoal' : 'planks_dark', 2.1, 0.09, 0.09, 0, 1.08, -0.45 - i * (lo ? 1.5 : 0.62), { ch: 0, col: 0.6 });
    for (let i = 0, n = lo ? 5 : 9; i < n; i++) { if (w && q() < 0.3) continue; const wd = 2.16 / n, l = w ? 3.55 - q() * 1.4 : 3.55; b.box(w && q() < 0.4 ? 'planks_dark' : bd, wd - 0.018, 0.045, l, -1.08 + wd * (i + 0.5), 1.175, -2.0 + (w ? (q() - 0.5) * (3.55 - l) : 0), { ch: 0, rx: w ? (q() - 0.5) * 0.06 : 0, col: w ? 0.7 : 0.66 + 0.16 * ((i * 7) % 5) / 4 }); }
    const rows = lo ? 1 : 3, bh = 0.5 / rows;
    for (let k = 0; k < rows; k++) { const y = 1.23 + bh * (k + 0.5); if (w && k > 0 && q() < 0.6) continue;
      for (const s of [-1, 1]) if (!w || k === 0 || q() < 0.7) b.box(bd, 0.045, bh - 0.014, 3.56, s * 1.09, y, -2.0, { ch: 0.006, col: 0.74 + 0.1 * ((k * 3 + (s > 0 ? 1 : 0)) % 3) });
      for (const z of [-3.78, -0.22]) if (!(open && z < -1) && (!w || q() < 0.6)) b.box(bd, 2.16, bh - 0.014, 0.045, 0, y, z, { ch: 0.006, col: 0.76 + 0.07 * k }); }
    if (open) for (let k = 0; k < rows; k++) b.box(bd, 2.12, bh - 0.014, 0.04, 0, 1.08 - bh * (k + 0.5), -3.83, { ch: 0.006, col: 0.76 });      // the tailboard hangs down
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(w ? 'wreck' : mat, 0.022, 0.62, 0.06, s * 1.125, 1.44, -3.7 + i * 0.85, { ch: 0.006, col: 0.85 });
    if (!lo && !w) for (const s of [-1, 1]) rod(b, S, open ? [[s * 1.06, 1.7, -3.78], [s * 1.07, 1.2, -3.86], [s * 1.0, 0.72, -3.87]] : [[s * 1.1, 1.66, -3.7], [s * 1.08, 1.5, -3.8], [s * 0.96, 1.6, -3.82]], 0.009, 1.4);
    for (const s of [-1, 1]) if (!lo) { b.cyl('paint_red', 0.035, 0.035, 0.02, s * 0.9, 0.98, -3.8, { rx: PI / 2, seg: 8, col: w ? 0.2 : 0.8 }); b.box(S, 0.14, 0.08, 0.03, s * 0.9, 0.98, -3.785, { ch: 0 }); }
    // the canvas over its hoops: it sags between them, hangs to the boards and is lashed down
    const hoop = (z, k, sag) => { const p = []; for (let i = 0, n = lo ? 8 : 16; i <= n; i++) { const a = i / n * PI, c = Math.cos(a), sn = Math.sin(a), sx = Math.sign(c) * Math.pow(Math.abs(c), 0.62), sy = Math.pow(sn, 0.72); p.push([sx * 1.12 * k * (1 - sag * 0.5), 1.62 + (0.62 + 0.8 * sy) * (i === 0 || i === n ? 0 : 1) * k - sag * sy, z]); } return p; };
    if (w) for (let i = 0; i < 5; i++) { if (q() < 0.2) continue; const bend = (q() - 0.5) * 0.5, p = hoop(-3.7 + i * 0.85, 0.98, 0).filter((e, j) => lo || j % 2 === 0).map((e) => [e[0], e[1], e[2] + bend * sat(e[1] - 1.7)]); rod(b, 'wreck', p, 0.021, 1, 4); }
    else { const G = [], n = lo ? 8 : 24, z0 = open ? -3.68 : -3.8; for (let i = 0; i <= n; i++) { const u = i / n, z = lerp(z0, -0.2, u), h = Math.abs(Math.sin((z + 3.7) / 0.85 * PI)); G.push(hoop(z, 1, 0.045 * h).map((p, j, L) => { const e = Math.min(j, L.length - 1 - j); return e === 0 ? [p[0] * 1.012, 1.6 + 0.035 * h, z] : p; })); }
      b.add(sheet(G, { th: 0.02, back: 0.35, shade: (x, y, z) => (0.84 + 0.16 * Math.abs(Math.cos((z + 3.7) / 0.85 * PI))) * (0.86 + 0.16 * sat((y - 1.6) / 1.2)) }), 'canvas');
      if (!lo) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -3.6 + i * 0.41; rod(b, 'burlap', [[s * 1.14, 1.68, z], [s * 1.15, 1.58, z + 0.03], [s * 1.135, 1.42, z + 0.12]], 0.007, 0.8, 4); }
      const end = (z, f, h0) => { const P = [], m = lo ? 5 : 11; for (let i = 0; i <= m; i++) { const x = lerp(-1.1, 1.1, i / m), top = 1.62 + 0.62 + 0.8 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 1.12, 3.2)), 0.6) - 0.03, r = []; for (let j = 0; j <= 4; j++) r.push([x, lerp(h0, Math.max(top, h0 + 0.1), j / 4), z + (lo ? 0 : 0.028 * Math.sin(i * 2.6) * (1 - j / 4) * (f ? -1 : 1))]); P.push(r); } b.add(sheet(P, { th: 0.015, flip: f, back: 0.4, shade: (x, y) => 0.8 + 0.12 * Math.sin(x * 14) }), 'canvas'); };
      end(-0.21, false, 1.6);
      if (open) { b.cyl('canvas', 0.09, 0.09, 1.56, 0, 2.9, -3.7, { rz: PI / 2, seg: lo ? 7 : 12, col: 0.7 }); for (const x of [-0.6, 0.6]) b.cyl('leather_dark', 0.096, 0.096, 0.04, x, 2.9, -3.7, { rz: PI / 2, seg: 10 });      // rolled up: benches along both sides inside
        for (const s of [-1, 1]) { b.box('planks', 0.34, 0.04, 3.2, s * 0.86, 1.55, -2.0, { ch: 0.006, col: 0.55 }); for (const z of [-3.3, -2.0, -0.6]) b.box(S, 0.04, 0.32, 0.04, s * 0.72, 1.37, z, { ch: 0 }); } b.box('void', 2.1, 0.02, 0.01, 0, 1.2, -0.3, { ch: 0 }); }
      else { end(-3.8, true, 1.68); if (!lo) { b.box('leather_dark', 0.03, 1.0, 0.012, 0.02, 2.2, -3.835, { ch: 0 }); for (const y of [1.9, 2.2, 2.5]) b.box(S, 0.09, 0.02, 0.015, 0.02, y, -3.84, { ch: 0, col: 1.5 }); } } }
  });
  /* a three-ton army truck, nose toward local +Z. o.open: the canvas rolled up at the back (a truck you climb into) */
  PR.truck = (b, x, z, ry, mat, o) => {
    b.at(x, 0, z, ry); truck(b, mat || 'paint_field', null, o && o.open);
    /* colliders fitted to it (until December 2026 two boxes 2.6 and 3.1 m tall over the whole cab and bonnet, and the
       bed): the front (wheels, wings, bumper), the bonnet, the cab, the bed to the top of its sides, the canvas in two */
    b.col(0, 0.57, 2.19, 2.2, 1.14, 1.88, 'metal'); b.col(0, 1.45, 2.08, 1.1, 0.62, 1.78, 'metal'); b.col(0, 1.25, 0.55, 2.1, 2.5, 1.4, 'metal');
    b.col(0, 0.8875, -2.0, 2.3, 1.775, 3.6, 'wood'); b.col(0, 2.1875, -2.0, 2.24, 0.825, 3.5, 'cloth'); b.col(0, 2.85, -2.0, 1.6, 0.5, 3.5, 'cloth');
    b.at();
  };
  /* let a vehicle down on its rims: what is drawn until the returned function is called sits d lower and rolled by tilt */
  const sunk = (b, d, tilt, pitch) => { const keep = b.base; b.base = keep.clone().multiply(xf(0, -d, 0, pitch || 0, 0, tilt)); return () => { b.base = keep; }; };
  /* bits that fell off it */
  const bits = (b, q, n, w, d) => { for (let i = 0; i < (low() ? n >> 1 : n); i++) b.box(q() < 0.5 ? 'charcoal' : 'wreck', 0.12 + q() * 0.45, 0.03, 0.08 + q() * 0.26, (q() - 0.5) * w, 0.03 + q() * 0.02, (q() - 0.5) * d, { ch: 0, ry: q() * 3, rx: (q() - 0.5) * 0.2, rz: (q() - 0.5) * 0.2 }); };
  /* a truck burnt out on its frame: the cab a shell with no glass, the bonnet sprung, the canvas gone from its hoops, the
     bed's planks charred through, tyres burnt off the rims, sometimes one wheel gone. Nose toward local +Z.
     o.fire: still burning; o.mat: what is left of its paint (wreck, wreck_olive) */
  PR.wreckTruck = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0x6a09e667), tilt = (q() < 0.5 ? -1 : 1) * (0.03 + q() * 0.045);
    b.at(x, 0, z, ry); const up = sunk(b, 0.16, tilt, 0.012); truck(b, o.mat || 'wreck', { q: q }); up(); bits(b, q, 9, 4, 7);
    b.col(0, 0.55, 2.19, 2.2, 1.1, 1.88, 'metal'); b.col(0, 1.36, 2.08, 1.1, 0.52, 1.78, 'metal'); b.col(0, 1.225, 0.55, 2.1, 2.45, 1.4, 'metal');      // the front, the bonnet, the cab
    b.col(0, 0.605, -2.0, 2.24, 1.21, 3.6, 'metal'); for (const s of [-1, 1]) b.col(s * 1.08, 1.4, -2.0, 0.12, 0.4, 3.5, 'wood');      // the bed and what is left of its sides
    const c = new V3(0, 0, -0.6).applyMatrix4(b.base), f = new V3(0.1, 1.2, o.fire === 'cab' ? 1.2 : -1.4).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, f.x, f.y, f.z, o.fs || 1.5, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 3.4);
  };

  // ---- cars
  /* a big touring car of the time: long bonnet between flowing wings, running boards, a tub with two rows of seats and its
     hood folded behind them; or, closed, a saloon. w: burnt out, a saloon with its roof sagging. Nose to +z */
  const car = plainly((b, mat, closed, w) => {
    const lo = low(), S = 'steel_dark', q = w && w.q, DK = w ? 'wreck' : S, sh = (x, y) => MUD(y);
    for (const s of [-1, 1]) { b.box(DK, 0.07, 0.12, 4.3, s * 0.38, 0.46, -0.1, { ch: 0.01 });
      for (const wz of [1.45, -1.4]) { const m = xf(s * 0.76, 0.38, wz); wheel(b, m, 0.38, 0.19, w ? 'wreck' : mat, s, { burnt: w }); if (w) wires(b, q, m, 0.38); }
      guard(b, mat, s, [[1.98, 0.46], [1.97, 0.62], [1.84, 0.79], [1.6, 0.87], [1.35, 0.855], [1.08, 0.73], [0.85, 0.57], [0.6, 0.49], [0.2, 0.48], [-0.4, 0.48], [-0.78, 0.5], [-0.98, 0.64], [-1.16, 0.79], [-1.42, 0.86], [-1.7, 0.78], [-1.88, 0.62], [-1.97, 0.44]], 0.46, 0.94, 0.09, 1, lo ? 16 : 40);
      if (!lo && !w) for (let i = 0; i < 3; i++) b.box('rubber', 0.02, 0.01, 1.0, s * (0.68 + i * 0.09), 0.505, -0.05, { ch: 0, col: 1.6 });
      lamp(b, s * 0.48, 1.05, 2.1, 0.12, w ? 'wreck' : mat); b.cyl(S, 0.016, 0.016, 0.2, s * 0.48, 0.92, 2.06, { seg: 5 }); }
    for (const z of [1.45, -1.4]) b.cyl(DK, 0.04, 0.04, 1.4, 0, 0.38, z, { rz: PI / 2, seg: 6 }); b.cyl(S, 0.012, 0.012, 0.96, 0, 1.0, 2.05, { rz: PI / 2, seg: 5 });
    // the bonnet and radiator
    b.add(shell([[{ z: 0.78, w: 0.6, t: 0.55, y0: 0.6, y1: 1.16, r: 0.17, rb: 0.03 }, { z: 1.2, w: 0.5, t: 0.45, y0: 0.6, y1: 1.155, r: 0.17, rb: 0.03 }, { z: 1.8, w: 0.41, t: 0.36, y0: 0.6, y1: 1.14, r: 0.15, rb: 0.03 }, { z: 2.14, w: 0.36, t: 0.32, y0: 0.6, y1: 1.12, r: 0.14, rb: 0.03 }]], { cap: [0, 1], shade: sh }), mat);
    b.add(shell([[{ z: 2.13, w: 0.385, t: 0.34, y0: 0.56, y1: 1.15, r: 0.14, rb: 0.05 }, { z: 2.21, w: 0.385, t: 0.34, y0: 0.56, y1: 1.15, r: 0.14, rb: 0.05 }]], { cap: [0, 1] }), w ? 'wreck' : mat, null, 1.05);
    b.box('void', 0.58, 0.46, 0.01, 0, 0.84, 2.212, { ch: 0 }); for (let i = 0, n = lo ? 6 : 13; i < n; i++) b.box(w ? S : 'steel', 0.012, 0.46, 0.015, -0.27 + i * 0.54 / (n - 1), 0.84, 2.218, { ch: 0, col: 1.1 });
    b.cyl(w ? S : 'steel', 0.035, 0.04, 0.05, 0, 1.17, 2.17, { seg: 8, col: 0.6 }); b.box(S, 0.02, 0.014, 1.34, 0, 1.152, 1.46, { ch: 0, rx: 0.018 });
    if (!lo) for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const z = 1.0 + i * 0.068, x = lerp(0.56, 0.36, (z - 0.78) / 1.36) - 0.012; b.box(mat, 0.014, 0.22, 0.032, s * x, 0.88, z, { ry: s * -0.5, rz: s * 0.09, ch: 0.004 }); }
    for (const [z, x1] of [[2.3, 0.92], [-2.42, 0.86]]) { const f = z > 0 ? 1 : -1, P = along([[-x1, 0.45, z - f * 0.12], [-x1 * 0.75, 0.45, z - f * 0.01], [0, 0.45, z + f * 0.02], [x1 * 0.75, 0.45, z - f * 0.01], [x1, 0.45, z - f * 0.12]], lo ? 6 : 14); b.add(sheet(P.map((p) => [[p[0], 0.4, p[2] - f * 0.02], [p[0], 0.42, p[2]], [p[0], 0.48, p[2]], [p[0], 0.5, p[2] - f * 0.02]]), { th: 0.012, flip: f < 0 }), w ? 'wreck' : S, null, 1.2); for (const s of [-1, 1]) b.box(S, 0.04, 0.04, 0.3, s * 0.4, 0.45, z - f * 0.15, { ch: 0 }); }
    // the tub: the scuttle, the sides with their doors, the rounded tail; the floor
    b.add(shell([[{ z: 0.8, w: 0.61, t: 0.56, y0: 0.52, y1: 1.165, r: 0.17, rb: 0.04 }, { z: 0.68, w: 0.76, t: 0.7, y0: 0.5, y1: 1.18, r: 0.15, rb: 0.04 }, { z: 0.5, w: 0.8, t: 0.74, y0: 0.5, y1: 1.17, r: 0.12, rb: 0.04 }]], { cap: [0, 1], shade: sh }), mat);
    const SB = (z) => (z > -1.4 ? 0.81 : lerp(0.81, 0.6, Math.pow((-1.4 - z) / 0.9, 2))), top = (z) => 1.06 - 0.035 * Math.sin(sat((0.5 - z) / 1.9) * PI);
    for (const s of [-1, 1]) { const G = []; for (let i = 0, n = lo ? 7 : 16; i <= n; i++) { const z = lerp(0.52, -1.75, i / n), w0 = SB(z), t = top(z); G.push([[s * (w0 - 0.07), 0.5, z], [s * (w0 - 0.015), 0.56, z], [s * w0, 0.72, z], [s * (w0 - 0.01), 0.9, z], [s * (w0 - 0.035), t - 0.03, z], [s * (w0 - 0.055), t, z], [s * (w0 - 0.085), t - 0.01, z]]); }
      b.add(sheet(G, { th: 0.025, flip: s > 0, back: 0.4, shade: sh }), mat);
      for (const [z0, z1] of [[0.4, -0.42], [-0.5, -1.22]]) { for (const z of [z0, z1]) b.box('void', 0.008, 0.44, 0.012, s * (SB(z) + 0.0), 0.8, z, { ch: 0 }); b.box('void', 0.008, 0.012, z0 - z1, s * (SB(z0) - 0.012), 0.58, (z0 + z1) / 2, { ch: 0 }); if (!lo) b.box(w ? S : 'steel', 0.03, 0.02, 0.1, s * 0.825, 0.95, z1 + 0.12, { ch: 0.006, col: 0.6 }); } }
    b.add(shell([[{ z: -1.62, w: 0.79, t: 0.72, y0: 0.5, y1: 1.03, r: 0.12, rb: 0.06 }, { z: -1.95, w: 0.7, t: 0.63, y0: 0.5, y1: 1.0, r: 0.16, rb: 0.08 }, { z: -2.2, w: 0.6, t: 0.52, y0: 0.52, y1: 0.9, r: 0.18, rb: 0.1 }, { z: -2.32, w: 0.5, t: 0.42, y0: 0.56, y1: 0.78, r: 0.1, rb: 0.08 }]], { cap: [1, 1], shade: sh }), mat);
    b.box(w ? 'charcoal' : S, 1.5, 0.03, 2.2, 0, 0.56, -0.55, { ch: 0, col: 0.6 });
    // seats: a cushion and a back each, pleated
    for (const z of [-0.02, -1.02]) { const m = w ? 'charcoal' : 'leather_dark'; b.box(m, 1.34, 0.2, 0.56, 0, 0.82, z, { ch: 0.07, col: 1.2 }); b.box(m, 1.36, w ? 0.3 : 0.5, 0.15, 0, w ? 0.98 : 1.18, z - 0.32, { ch: 0.06, rx: -0.14, col: 1.2 }); if (!lo && !w) for (let i = 0; i < 9; i++) b.box(m, 0.012, 0.42, 0.02, -0.56 + i * 0.14, 1.19, z - 0.235, { ch: 0, rx: -0.14, col: 0.5 }); }
    if (!w) { b.add(new THREE.TorusGeometry(0.19, 0.013, 5, lo ? 12 : 20), S, xf(-0.36, 1.17, 0.3, -0.75, 0, 0)); rod(b, S, [[-0.36, 1.17, 0.3], [-0.36, 0.95, 0.52]], 0.014, 1); for (const a of [0, 2.1, 4.2]) b.add(new THREE.BoxGeometry(0.012, 0.18, 0.012), S, xf(-0.36, 1.17, 0.3, -0.75, 0, 0).multiply(xf(Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0, 0, 0, -a))); }
    const gl = xf(0, 1.35, 0.66, -0.2, 0, 0);
    if (!closed && !w) { for (const s of [-1, 1]) pane(b, gl.clone().multiply(xf(s * 0.355, 0, 0)), 0.68, 0.36, S, { f: 0.025, col: 1.2 });
      b.add(shell([[{ z: -1.48, w: 0.72, y0: 1.0, y1: 1.16, r: 0.07 }, { z: -1.58, w: 0.76, y0: 0.99, y1: 1.29, r: 0.12 }, { z: -1.72, w: 0.77, y0: 0.99, y1: 1.31, r: 0.13 }, { z: -1.78, w: 0.755, y0: 1.0, y1: 1.285, r: 0.13 }, { z: -1.86, w: 0.77, y0: 0.99, y1: 1.31, r: 0.13 }, { z: -2.0, w: 0.765, y0: 1.0, y1: 1.28, r: 0.13 }, { z: -2.06, w: 0.75, y0: 1.01, y1: 1.24, r: 0.11 }, { z: -2.15, w: 0.74, y0: 1.02, y1: 1.21, r: 0.09 }, { z: -2.22, w: 0.68, y0: 1.05, y1: 1.15, r: 0.05 }]], { cap: [1, 1], shade: (x, y, z) => 0.85 + 0.12 * Math.sin(z * 26) }), 'canvas_dark'); if (!lo) for (const x of [-0.42, 0.42]) rod(b, 'leather_dark', [[x, 1.1, -1.46], [x, 1.3, -1.57], [x, 1.33, -1.75], [x, 1.32, -1.95], [x, 1.22, -2.15], [x, 1.08, -2.24]], 0.016, 1.3); for (const s of [-1, 1]) rod(b, S, [[s * 0.76, 1.03, -1.35], [s * 0.77, 1.26, -1.6], [s * 0.76, 1.33, -2.05]], 0.013, 1.2);      // the hood, folded
      b.cyl(S, 0.006, 0.01, 0.75, 0.66, 1.5, 0.75, { seg: 4, rx: 0.12 }); }
    else if (!w) { // the saloon's cabin, its windows and their pillars
      b.add(shell([[{ z: 0.64, w: 0.75, t: 0.7, y0: 1.02, y1: 1.18, r: 0.06, rb: 0.02 }, { z: 0.46, w: 0.765, t: 0.665, y0: 1.02, y1: 1.6, r: 0.13, rb: 0.02 }], [{ z: 0.46, w: 0.765, t: 0.665, y0: 1.02, y1: 1.6, r: 0.13, rb: 0.02 }, { z: 0.2, w: 0.77, t: 0.67, y0: 1.02, y1: 1.655, r: 0.15, rb: 0.02 }, { z: -0.6, w: 0.77, t: 0.665, y0: 1.02, y1: 1.67, r: 0.17, rb: 0.02 }, { z: -1.3, w: 0.74, t: 0.62, y0: 1.02, y1: 1.62, r: 0.18, rb: 0.02 }, { z: -1.62, w: 0.69, t: 0.55, y0: 1.0, y1: 1.45, r: 0.18, rb: 0.02 }, { z: -1.74, w: 0.64, t: 0.5, y0: 1.0, y1: 1.24, r: 0.12, rb: 0.02 }]], { cap: [1, 1] }), mat);
      for (const s of [-1, 1]) { pane(b, xf(s * 0.33, 1.37, 0.565, -0.4, 0, 0), 0.58, 0.32, mat, { f: 0.03 }); const m = xf(s * 0.735, 1.35, 0, 0, s * PI / 2, 0).multiply(xf(0, 0, 0, -0.17, 0, 0)); for (const [z, l] of [[0.02, 0.62], [-0.72, 0.62]]) pane(b, m.clone().multiply(xf(-s * z, 0, 0.004)), l, 0.3, mat, { f: 0.03 }); }
      pane(b, xf(0, 1.34, -1.655, 0, PI, 0).multiply(xf(0, 0, 0, -0.5, 0, 0)), 0.62, 0.2, mat, { f: 0.03 }); }
    if (!w) { wheel(b, xf(0, 0.78, -2.47, 0, PI / 2, 0), 0.36, 0.17, mat, 1); b.box(S, 0.1, 0.1, 0.22, 0, 0.78, -2.34, { ch: 0 }); }
  });
  /* an open staff car, or (closed) a black saloon, nose toward local +z. The map gives it its colliders */
  PR.staffCar = (b, mat, closed) => car(b, mat, closed, null);
  /* a car burnt out: down on its rims, the roof sagging, no glass, the seats burnt to their springs. Nose toward local +Z */
  PR.wreckCar = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0x3c6ef372), M = o.mat || 'wreck', tilt = (q() - 0.5) * 0.07;
    b.at(x, 0, z, ry); const up = sunk(b, 0.13, tilt, (q() - 0.5) * 0.02); car(b, M, true, { q: q }); up();
    for (const [px, pz, lz] of [[0.74, 0.55, 0.14], [-0.74, 0.55, 0.14], [0.76, -0.95, -0.05], [-0.76, -0.95, -0.05]]) b.box(M, 0.055, 0.56, 0.06, px * 0.98, 1.17, pz + lz * 0.3, { ch: 0.01, rx: -lz * 1.6, rz: Math.sign(px) * 0.1 + (q() - 0.5) * 0.06 });      // the pillars
    { const s0 = q() * 9, G = []; for (let i = 0; i <= 6; i++) { const r = [], u = i / 6; for (let j = 0; j <= 8; j++) { const v = j / 4 - 1, dent = 0.1 * Math.sin(u * PI) * (1 - v * v) + 0.025 * Math.sin(u * 9 + v * 5 + s0); r.push([v * 0.79, 1.47 - 0.05 * Math.pow(Math.abs(v), 4) - dent, lerp(0.62, -1.02, u)]); } G.push(r); } b.add(sheet(G, { th: 0.03, flip: true, back: 0.5 }), M); }      // the roof, sagging
    bits(b, q, 6, 3, 5);
    /* colliders fitted to it: the body, the bonnet, the seats, the sagging roof on its four pillars, so a round through
       the empty windows goes through and you can climb onto the bonnet or the roof */
    b.col(0, 0.45, 0, 1.92, 0.9, 4.4, 'metal'); b.col(0, 0.975, 1.25, 1.6, 0.15, 1.6, 'metal'); b.col(0, 0.99, -0.75, 1.4, 0.18, 1.4, 'cloth');
    b.col(0, 1.42, -0.2, 1.64, 0.1, 1.68, 'metal'); for (const [px, pz] of [[0.78, 0.55], [-0.78, 0.55], [0.78, -0.95], [-0.78, -0.95]]) b.col(px, 1.15, pz, 0.1, 0.5, 0.1, 'metal');
    const c = new V3(0, 1.0, -0.3).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, c.x, c.y, c.z, o.fs || 1.1, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 2.6);
  };

  // ---- tanks
  /* a medium tank with a cast turret and wheels in pairs on bogies, nose to +z. M its armour; w: knocked out and burnt (w.q its
     stream, w.broken: the left track off its wheels, w.ta the turret's heading, w.tt its lean, w.el the gun's fall) */
  const tank = plainly((b, M, w) => {
    const lo = low(), S = 'steel_dark', TX = 1.31, G = w ? M : S, mud = (x, y) => MUD(y * 0.8), dir = (z, y) => [z, y];
    // the lower hull with its rounded nose, the upper hull over the tracks: the glacis, the deck, the engine deck falling away
    b.add(shell([[{ z: 2.35, w: 0.98, y0: 0.44, y1: 1.12, r: 0.1, rb: 0.16 }, { z: -2.6, w: 0.98, y0: 0.42, y1: 1.12, r: 0.1, rb: 0.08 }]], { cap: [1, 1], shade: mud }), M, null, 0.85);
    b.cyl(M, 0.37, 0.37, 1.92, 0, 0.8, 2.42, { rz: PI / 2, seg: lo ? 12 : 22, col: 0.92 }); for (const x of [-0.33, 0.33]) b.cyl(M, 0.392, 0.392, 0.05, x, 0.8, 2.42, { rz: PI / 2, seg: lo ? 12 : 22, col: 0.85 });
    b.add(shell([[{ z: 2.66, w: 1.2, y0: 1.0, y1: 1.12, r: 0.04 }, { z: 1.72, w: 1.24, y0: 1.0, y1: 1.79, r: 0.06, rb: 0.02 }], [{ z: 1.72, w: 1.24, y0: 1.0, y1: 1.79, r: 0.06, rb: 0.02 }, { z: -1.35, w: 1.24, y0: 1.0, y1: 1.79, r: 0.06, rb: 0.02 }], [{ z: -1.35, w: 1.24, y0: 1.0, y1: 1.79, r: 0.06, rb: 0.02 }, { z: -2.72, w: 1.22, y0: 1.0, y1: 1.6, r: 0.06, rb: 0.02 }]], { cap: [1, 1], shade: (x, y) => 0.92 + 0.08 * sat(y - 1) }), M);
    const GA = Math.atan2(0.67, 0.94), gp = (u) => [lerp(2.66, 1.72, u), lerp(1.12, 1.79, u)], FX = -GA + PI / 2;      // a point up the glacis; a box laid on it leans by FX - PI/2
    // the glacis: the drivers' hoods, the hull machine gun in its ball, spare links, lamps in their guards
    for (const s of [-1, 1]) { let p = gp(0.8); b.box(M, 0.5, 0.34, 0.34, s * 0.52, p[1] + 0.06, p[0] - 0.02, { ch: 0.07 }); b.box('void', 0.24, 0.05, 0.01, s * 0.52, p[1] + 0.14, p[0] + 0.155, { ch: 0 }); b.cyl(M, 0.2, 0.2, 0.04, s * 0.52, 1.83, 1.5, { seg: lo ? 10 : 16 }); b.box(S, 0.1, 0.06, 0.07, s * 0.52, 1.87, 1.62, { ch: 0.01 });
      lamp(b, s * 0.98, 1.36, 2.42, 0.075, w ? 'wreck' : M); if (!lo) for (const e of [-0.1, 0, 0.1]) rod(b, S, [[s * 0.98 + e, 1.26, 2.5], [s * 0.98 + e, 1.42, 2.54], [s * 0.98 + e, 1.5, 2.36], [s * 0.98 + e, 1.42, 2.24]], 0.007, 1.2, 4);
      rod(b, S, [[s * 0.7, 0.62, 2.72], [s * 0.7, 0.6, 2.86], [s * 0.7, 0.72, 2.88], [s * 0.7, 0.76, 2.76]], 0.03, 1.2);
      b.box(M, 0.62, 0.02, 5.5, s * TX, 1.02, 0.0, { ch: 0.006, col: 0.9 }); }
    { const p = gp(0.42); b.sph(M, 0.15, -0.55, p[1] + 0.03, p[0] + 0.02, { seg: 14, seg2: 9 }); b.cyl(S, 0.02, 0.024, 0.42, -0.55, p[1] + 0.06, p[0] + 0.28, { rx: PI / 2, seg: 7 }); const t = gp(0.17); for (let i = 0; i < 5; i++) b.box(S, 0.36, 0.045, 0.14, -0.72 + i * 0.37, t[1] + 0.03, t[0] + 0.02, { rx: PI / 2 - FX, ch: 0.01, col: 1.5 }); }
    // the running gear: three bogies a side (two wheels under a spring housing), rollers over them, the sprocket and idler
    const SP = [2.42, 0.8, 0.31], ID = [-2.6, 0.62, 0.29], WR = 0.255, WY = 0.325, BZ = [1.35, -0.1, -1.55];
    const disc = (x, y, z, r, wd, mt, tyre) => { const h = wd / 2; if (tyre && !w) b.add(MO.lathe([[r * 0.7, -h], [r * 0.95, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.95, h], [r * 0.7, h]], lo ? 12 : 20), 'rubber', xf(x, y, z, 0, 0, PI / 2), 1.2); const rr = tyre ? r * 0.76 : r; b.add(MO.lathe([[0, -h * 0.9], [rr * 0.35, -h * 0.9], [rr * 0.45, -h * 0.4], [rr * 0.8, -h * 0.4], [rr, -h * 0.9], [rr, h * 0.9], [rr * 0.8, h * 0.4], [rr * 0.45, h * 0.4], [rr * 0.35, h * 0.9], [0, h * 0.9]], lo ? 12 : 20), mt, xf(x, y, z, 0, 0, PI / 2), 0.85); };
    for (const s of [-1, 1]) { const X = s * TX;
      for (const z of BZ) { for (const e of [-0.32, 0.32]) disc(X, WY, z + e, WR, 0.2, M, true);
        b.add(MO.extrude([[-0.2, 0.44], [0.2, 0.44], [0.26, 0.62], [0.17, 0.84], [-0.17, 0.84], [-0.26, 0.62]], 0.24, null, 0.015), M, xf(s * 1.13, 0, z, 0, PI / 2, 0), 0.85); for (const e of [-1, 1]) b.box(M, 0.07, 0.09, 0.42, s * 1.17, 0.42, z + e * 0.18, { rx: e * 0.38, ch: 0.015, col: 0.8 }); disc(X, 0.9, z, 0.09, 0.22, M); if (!lo) for (const e of [-0.1, 0.1]) b.cyl(S, 0.02, 0.02, 0.02, s * 1.265, 0.72, z + e, { rz: PI / 2, seg: 6, col: 1.4 }); }
      disc(X, SP[1], SP[0], SP[2] - 0.04, 0.26, M); for (const o of [-0.13, 0.13]) for (let i = 0; i < (lo ? 0 : 13); i++) { const a = i / 13 * 2 * PI; b.box(S, 0.04, 0.08, 0.07, X + o, SP[1] + Math.cos(a) * 0.29, SP[0] + Math.sin(a) * 0.29, { rx: a, ch: 0, col: 1.3 }); }
      disc(X, ID[1], ID[0], ID[2], 0.22, M);
      /* the track: shoes round the sprocket, back along the top with a sag between the rollers, round the idler, forward on the ground */
      const path = [], arc = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); path.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } }, off = w && w.broken && s > 0;
      arc(SP, SP[2] + 0.02, -0.95, PI / 2, 8); if (!off) { for (const [z, y] of [[1.95, 1.05], [1.35, 1.0], [0.62, 0.955], [-0.1, 0.995], [-0.85, 0.945], [-1.55, 0.99], [-2.1, 0.935]]) path.push(dir(z, y)); arc(ID, ID[2] + 0.02, PI / 2, PI * 1.32, 8); path.push([-1.95, 0.045]); } else path.push([1.95, 1.05], [1.4, 1.0], [0.9, 0.9], [0.65, 0.62]);
      if (off) { path.length = 0; path.push([2.95, 0.03], [2.1, 0.045], [1, 0.045], [-1, 0.045], [-2.4, 0.04], [-3.2, 0.035], [-4.4, 0.03], [-5.9, 0.03]); } else path.push([-1.0, 0.045], [0, 0.045], [1.0, 0.045], [1.72, 0.045]);
      const cv = new THREE.CatmullRomCurve3(path.map((p) => new V3(0, p[1], p[0])), !off, 'centripetal'), LN = cv.getLength(), n = Math.round(LN / (lo ? 0.3 : 0.152)), pt = LN / n; cv.arcLengthDivisions = 400; cv.updateArcLengths(); const bow = off ? (z) => 0.35 * Math.pow(sat((-2.6 - z) / 3.3), 2) : () => 0;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = cv.getPointAt(u), t = cv.getTangentAt(u), a = Math.atan2(-t.y, t.z), m = xf(X + s * bow(p.z), p.y, p.z, a, 0, 0); b.add(new THREE.BoxGeometry(0.42, 0.036, pt * 0.86), S, m, w ? [1.5, 1.05, 0.8] : [1.3, 1.2, 1.05]);
        if (!lo) { b.add(new THREE.BoxGeometry(0.4, 0.02, 0.03), S, m.clone().multiply(xf(0, off ? 0.026 : -0.026, 0)), 0.9); for (const o of [-0.215, 0.215]) b.add(new THREE.BoxGeometry(0.035, 0.045, pt * 0.55), S, m.clone().multiply(xf(o, 0, pt * 0.5)), 1.6); } } }
    // the engine deck: grilles, filler caps, stowage lashed on the back, tools and a tow cable along the sides
    const deck = (z) => (z > -1.35 ? 1.79 : lerp(1.79, 1.6, (-1.35 - z) / 1.37)), dr = Math.atan2(0.19, 1.37);
    for (const s of [-1, 1]) { b.box(S, 0.8, 0.02, 0.95, s * 0.46, deck(-1.95) + 0.006, -1.95, { ch: 0, rx: -dr, col: 0.8 }); for (let i = 0; i < (lo ? 4 : 10); i++) { const z = -1.53 - i * (lo ? 0.27 : 0.093); b.box(M, 0.78, 0.03, 0.028, s * 0.46, deck(z) + 0.022, z, { ch: 0, rx: -dr - 0.5 }); } b.cyl(M, 0.09, 0.09, 0.04, s * 0.85, 1.8, -1.12, { seg: 10 }); if (!lo) b.box(M, 0.3, 0.05, 0.36, s * 0.92, 1.8, -0.78, { ch: 0.012, col: 0.9 }); }
    if (!w) { b.cyl('canvas', 0.17, 0.17, 1.5, 0.1, 1.77, -2.5, { rz: PI / 2, seg: lo ? 8 : 14 }); for (const x of [-0.4, 0.5]) b.cyl('leather_dark', 0.176, 0.176, 0.045, x, 1.77, -2.5, { rz: PI / 2, seg: 12 }); can(b, -0.92, 1.66, -2.5, 0.05, 'paint_olive'); can(b, -1.12, 1.66, -2.5, -0.04, 'paint_olive'); b.box('planks', 0.4, 0.26, 0.3, 1.02, 1.76, -2.48, { ch: 0.015, ry: 0.1 }); }
    if (!lo) { rod(b, 'steel', [[1.26, 1.52, 1.2], [1.275, 1.44, 0.4], [1.275, 1.47, -0.6], [1.275, 1.42, -1.6], [1.26, 1.5, -2.3]], 0.016, 0.6); for (const z of [1.1, 0.3, -0.7, -1.9]) b.box(S, 0.03, 0.09, 0.03, 1.265, 1.46, z, { ch: 0 });
      b.box(w ? 'charcoal' : 'planks', 0.03, 0.035, 1.05, -1.262, 1.5, 0.2, { ch: 0 }); b.box('steel', 0.02, 0.15, 0.22, -1.262, 1.5, 0.83, { ch: 0.006, col: 0.35 }); b.box(w ? 'charcoal' : 'planks', 0.03, 0.035, 0.85, -1.262, 1.32, -0.9, { ch: 0 }); b.box(S, 0.03, 0.05, 0.2, -1.262, 1.32, -1.36, { ch: 0.006, col: 1.7 }); }
    b.box(M, 0.5, 0.42, 0.1, 0.45, 1.22, -2.75, { ch: 0.02, col: 0.9 }); b.box(M, 0.5, 0.42, 0.1, -0.45, 1.22, -2.75, { ch: 0.02, col: 0.9 }); for (const s of [-1, 1]) rod(b, S, [[s * 0.85, 1.05, -2.68], [s * 0.85, 1.12, -2.85], [s * 0.85, 1.24, -2.88]], 0.045, [1.5, 1.1, 0.9]);
    // the turret, cast in one rounded piece: its ring, the mantlet and gun, the cupola and hatches, an aerial, a machine gun on a post
    const keep = b.base, T = xf(0, 1.79, 0.25, w ? w.tt : 0, w ? w.ta : 0, w ? w.tt * 0.6 : 0); b.base = keep ? keep.clone().multiply(T) : T;
    b.cyl(S, 0.96, 1.0, 0.06, 0, 0.02, 0, { seg: lo ? 14 : 28 });
    b.add(shell([[{ z: 1.02, w: 0.46, t: 0.42, y0: 0.14, y1: 0.58, r: 0.16, rb: 0.1 }, { z: 0.92, w: 0.66, t: 0.58, y0: 0.08, y1: 0.64, r: 0.22, rb: 0.12 }, { z: 0.7, w: 0.84, t: 0.72, y0: 0.05, y1: 0.7, r: 0.27, rb: 0.12 }, { z: 0.35, w: 0.97, t: 0.82, y0: 0.04, y1: 0.75, r: 0.31, rb: 0.12 }, { z: -0.1, w: 1.0, t: 0.84, y0: 0.04, y1: 0.77, r: 0.32, rb: 0.12 }, { z: -0.55, w: 0.93, t: 0.78, y0: 0.06, y1: 0.76, r: 0.31, rb: 0.13 }, { z: -0.92, w: 0.78, t: 0.66, y0: 0.14, y1: 0.72, r: 0.27, rb: 0.14 }, { z: -1.2, w: 0.6, t: 0.5, y0: 0.22, y1: 0.66, r: 0.2, rb: 0.14 }, { z: -1.32, w: 0.42, t: 0.34, y0: 0.3, y1: 0.58, r: 0.12, rb: 0.12 }]], { cap: [1, 1], n: lo ? 3 : 6, shade: (x, y) => 0.88 + 0.14 * sat(y / 0.7) }), M);
    b.add(shell([[{ z: 1.0, w: 0.46, y0: 0.12, y1: 0.6, r: 0.13 }, { z: 1.12, w: 0.46, y0: 0.11, y1: 0.61, r: 0.16 }, { z: 1.22, w: 0.4, y0: 0.16, y1: 0.56, r: 0.17 }]], { cap: [0, 1], n: lo ? 2 : 5 }), M, null, 0.96);
    { const el = w ? w.el : 0.02, g0 = b.base; b.base = g0.clone().multiply(xf(0, 0.36, 1.15, -el, 0, 0)); b.add(MO.lathe([[0.17, 0], [0.165, 0.1], [0.12, 0.2], [0.1, 0.5], [0.088, 0.52], [0.075, 1.9], [0.07, 2.35], [0.088, 2.36], [0.09, 2.5], [0.078, 2.52], [0.05, 2.52], [0.045, 2.3]], lo ? 9 : 16), M, xf(0, 0, 0, PI / 2, 0, 0), 0.95); b.cyl(S, 0.02, 0.02, 0.24, 0.26, 0.02, 0.14, { rx: PI / 2, seg: 6 }); b.cyl('void', 0.045, 0.045, 0.01, 0, 0, 2.49, { rx: PI / 2, seg: 10 }); b.base = g0; }
    b.add(MO.lathe([[0.35, 0], [0.36, 0.05], [0.34, 0.12], [0.3, 0.15], [0.26, 0.15]], lo ? 12 : 22), M, xf(0.36, 0.72, -0.2)); if (!lo) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.box('glass', 0.13, 0.045, 0.02, 0.36 + Math.sin(a) * 0.352, 0.79, -0.2 + Math.cos(a) * 0.352, { ry: a, ch: 0 }); }
    if (w) { b.cyl('void', 0.26, 0.26, 0.01, 0.36, 0.865, -0.2, { seg: 14 }); b.cyl(M, 0.27, 0.27, 0.05, 0.36, 1.06, -0.5, { rx: -1.15, seg: 14 }); }      // the hatch, blown open
    else { b.sph(M, 0.27, 0.36, 0.85, -0.2, { sy: 0.24, seg: lo ? 10 : 16, seg2: 6 }); b.box(S, 0.12, 0.03, 0.03, 0.36, 0.93, -0.08, { ch: 0 }); b.box(S, 0.09, 0.07, 0.08, 0.36, 0.93, -0.28, { ch: 0.01 }); }
    b.cyl(M, 0.24, 0.24, 0.05, -0.4, 0.775, -0.12, { seg: lo ? 10 : 18, col: 0.95 }); b.box(S, 0.14, 0.02, 0.025, -0.4, 0.81, 0.0, { ch: 0 }); b.box(S, 0.09, 0.08, 0.07, -0.34, 0.8, 0.36, { ch: 0.012 });
    b.cyl(M, 0.05, 0.06, 0.08, -0.5, 0.74, -0.72, { seg: 8 }); if (!w) b.cyl(S, 0.005, 0.009, 1.9, -0.5, 1.7, -0.74, { seg: 4, rx: -0.05 });
    for (const [x, y, z] of [[0.62, 0.62, 0.62], [-0.62, 0.62, 0.62], [0.55, 0.66, -0.92], [-0.55, 0.66, -0.92]]) if (!lo) b.add(new THREE.TorusGeometry(0.045, 0.014, 5, 10), S, xf(x, y, z, 0, 0.6, 0), 1.2);
    if (!w) { const p = [0.36, 0.92, 0.12]; rod(b, 'steel', [[p[0], 0.8, p[2]], [p[0], 1.09, p[2]]], 0.032, 0.4); b.box(M, 0.12, 0.07, 0.2, p[0], 1.08, p[2], { ch: 0.012 }); b.box('steel', 0.09, 0.11, 0.36, p[0], 1.16, p[2] + 0.02, { ch: 0.015, col: 0.4 }); b.cyl('steel', 0.026, 0.026, 0.3, p[0], 1.18, p[2] + 0.34, { rx: PI / 2, seg: 8, col: 0.4 }); b.cyl('steel', 0.012, 0.012, 0.4, p[0], 1.18, p[2] + 0.66, { rx: PI / 2, seg: 6, col: 0.35 }); b.box('paint_olive', 0.13, 0.16, 0.22, p[0] + 0.12, 1.13, p[2] + 0.03, { ch: 0.012 }); b.box('steel', 0.12, 0.02, 0.02, p[0], 1.16, p[2] - 0.2, { ch: 0, col: 0.35 });
      b.add(shell([[{ z: -1.28, w: 0.52, y0: 0.24, y1: 0.6, r: 0.06 }, { z: -1.62, w: 0.5, y0: 0.24, y1: 0.58, r: 0.07 }]], { cap: [1, 1] }), 'canvas', null, 0.95); for (const x of [-0.3, 0.3]) b.box('leather_dark', 0.04, 0.38, 0.38, x, 0.42, -1.45, { ch: 0.01 }); }
    b.base = keep;
  });
  /* one of ours, as a group (mission 2: it comes over the bridge at the end). Its nose toward +X */
  PR.tank = () => { const g = new THREE.Group(), b = new MO.Builder(); b.at(0, 0, 0, PI / 2); tank(b, 'paint_olive', null); b.at(); b.build(g, { dynamic: true }); return g; };
  /* a tank knocked out and burnt: its turret knocked askew and the gun drooping, one track broken and lying out behind it
     (o.broken), a hatch blown open. Plain, no markings. Nose toward local +Z */
  PR.wreckTank = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0xbb67ae85), ta = (q() - 0.5) * 1.4 + (o.turn || 0), tt = (q() - 0.5) * 0.12;
    b.at(x, 0, z, ry); tank(b, o.mat || 'wreck', { q: q, broken: o.broken, ta: ta, tt: tt, el: -0.1 - q() * 0.1 }); bits(b, q, 6, 4, 7);
    b.col(0, 0.665, 0, 3.16, 1.33, 5.9, 'metal'); b.col(0, 1.0, 3.25, 2.5, 0.9, 0.7, 'metal'); b.col(0, 1.555, -0.3, 3.1, 0.45, 4.2, 'metal');      // the tracks and hull, the glacis, the upper hull
    b.col(0, 1.89, -2.0, 2.4, 0.22, 1.6, 'metal'); b.col(0.15, 2.21, 0.2, 1.7, 0.86, 1.7, 'metal');      // the engine deck, the turret (until December 2026 one 2 m box: the turret stopped nothing)
    const c = new V3(0.1, 1.9, -0.6).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, c.x, c.y, c.z, o.fs || 1.6, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 4);
  };

  // ---- the crashed glider's shape, in the frame b.at set (props.js: PR.glider has its colliders, planks and fire)
  /* a fabric and plywood fuselage broken in two, frames showing at the break, a glazed nose; two wings, their ribs showing
     through the fabric, three pale bands round one; the tail knocked over */
  PR.gliderShape = (b) => {
    const lo = low(), O = 'paint_olive', keep = b.base, n = lo ? 3 : 6;
    const fus = (m, S, tear) => { b.base = keep.clone().multiply(m); b.add(shell([S.map(([z, w, y0, y1, r]) => ({ z: z, w: w, t: w * 0.93, y0: y0, y1: y1, r: r, rb: r * 0.8 }))], { cap: [1, 1], n: n, shade: (x, y, z) => (0.8 + 0.2 * Math.abs(Math.cos(z * 3.7))) * (0.75 + 0.25 * sat((y + 0.9) / 1.2)) }), O, null, 0.85);
      const [z, w, y0, y1] = tear; b.box('void', w * 1.7, (y1 - y0) * 0.86, 0.02, 0, (y0 + y1) / 2, z + tear[4] * 0.012, { ch: 0 });      // the break: dark inside, frames and strips of skin sticking out of it
      for (let k = 0; k < 2; k++) { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 2 * PI; p.push([Math.sin(a) * w * (0.93 - 0.05 * k), (y0 + y1) / 2 + Math.cos(a) * (y1 - y0) * (0.47 - 0.03 * k) - k * 0.05, z + tear[4] * (0.12 + 0.3 * k)]); } rod(b, 'planks_dark', p, 0.028, 0.7, 4); }
      for (let i = 0; i < (lo ? 5 : 12); i++) { const a = i / 12 * 6.28 * (lo ? 2.4 : 1) + 0.2, l = 0.3 + 0.45 * Math.abs(Math.sin(i * 2.3)), X = Math.sin(a) * w * 0.95, Y = (y0 + y1) / 2 + Math.cos(a) * (y1 - y0) * 0.48; b.add(sheet([[[X, Y, z], [X + Math.cos(a) * 0.2, Y - Math.sin(a) * 0.2, z]], [[X * 1.03, Y * 1.02, z + tear[4] * l * 0.6], [X * 1.03 + Math.cos(a) * 0.14, Y - Math.sin(a) * 0.14, z + tear[4] * l * 0.6]], [[X * 1.12, Y - 0.03, z + tear[4] * l], [X * 1.12 + Math.cos(a) * 0.05, Y - 0.05, z + tear[4] * l]]], { th: 0.015, flip: tear[4] > 0 }), O, null, 0.7); }
      b.base = keep; };
    const NOSE = [[2.5, 1.02, -0.98, 0.98, 0.5], [2.95, 0.96, -0.95, 0.66, 0.44], [3.3, 0.84, -0.87, 0.26, 0.36], [3.55, 0.68, -0.74, -0.04, 0.26], [3.68, 0.5, -0.6, -0.2, 0.18], [3.72, 0.3, -0.5, -0.3, 0.08]];
    fus(xf(0, 1.0, 2.5, 0.05, 0, 0.25), NOSE.slice().reverse().concat([[2.2, 1.04, -1.0, 1.0, 0.5], [0.5, 1.06, -1.0, 1.04, 0.52], [-1.5, 1.04, -0.98, 1.02, 0.52], [-3.4, 1.0, -0.94, 0.98, 0.5]]), [-3.4, 1.0, -0.94, 0.98, -1]);
    { b.base = keep.clone().multiply(xf(0, 1.0, 2.5, 0.05, 0, 0.25)); const G = NOSE.slice(0, 4).map(([z, w, y0, y1, r]) => { const R = section({ z: z, w: w, t: w * 0.93, y0: y0, y1: y1, r: r, rb: r * 0.8 }, n), a = R.slice(n + 2, 2 * n + 2), c = R.slice(2 * n + 2, 3 * n + 2); return a.concat([[0, a[n - 1][1], z, 0, 1]], c.slice(0, n)).map((p) => [p[0] + p[3] * 0.014, p[1] + p[4] * 0.014, z + 0.012]); }), m = G[0].length;
      b.add(sheet(G, { flip: true }), 'glass'); for (const g of G) rod(b, O, g, 0.022, 0.7, 5); for (const k of [0, n - 1, n, n + 1, m - 1]) rod(b, O, G.map((g) => g[k]), 0.022, 0.7, 5);      // the glazed nose: its frames
      for (const s of [-1, 1]) for (const z of [1.7, 0.6, -0.6]) b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, lo ? 8 : 14), 'glass', xf(s * 1.04, 0.35, z, 0, 0, PI / 2 + s * 0.05)); b.box('void', 0.01, 1.3, 0.9, 1.045, -0.1, -1.9, { ch: 0 }); b.base = keep; }
    fus(xf(0, 1.0, -5.2, -0.12, 0, -0.4), [[2.7, 0.98, -0.92, 0.94, 0.5], [1.0, 0.86, -0.72, 0.9, 0.46], [-1.0, 0.6, -0.4, 0.8, 0.36], [-2.4, 0.34, -0.05, 0.68, 0.22], [-2.95, 0.12, 0.2, 0.6, 0.08]], [2.7, 0.98, -0.92, 0.94, 1]);
    /* a wing: len along x, chord along z, a flat-bottomed aerofoil 0.3 thick (the slab its collider follows), the fabric
       dipping between the ribs; torn: the end where it broke off, its spars sticking out */
    const wing = (len, chord, cx, cy, cz, rz, ry, rx, torn, k, band) => { const m = xf(cx, cy, cz, rx, ry, rz), G = [], r = lo ? 10 : Math.round(len / 0.16), pr = [[-0.5, 0.0], [-0.44, 0.09], [-0.3, 0.145], [-0.05, 0.15], [0.25, 0.09], [0.5, -0.03], [0.25, -0.12], [-0.1, -0.15], [-0.4, -0.12], [-0.5, 0.0]];
      for (let i = 0; i <= r; i++) { const u = i / r - 0.5, rib = Math.abs(Math.sin(i * PI / 4)), end = 1 - 0.16 * Math.pow(Math.abs(u) * 2, 6), dip = lo ? 0 : 0.012 * rib, tw = torn && torn * u > 0.44 ? 0.12 * Math.sin(i * 5) : 0; G.push(pr.map(([p, y]) => [u * len + tw * p, y * end * (1 - 0) - Math.sign(y) * dip, -p * chord * end])); }
      b.add(sheet(G, { flip: true, shade: (x, y, z) => 0.8 + 0.2 * Math.abs(Math.cos(x * 4.9)) }), O, m, k);
      if (band) for (const [x, c] of [[-2.0, 2.4], [-1.45, 0.25], [-0.9, 2.4]]) b.add(sheet([x - 0.27, x + 0.27].map((X) => pr.slice(0, 9).map(([p, y]) => [X, y + Math.sign(y || 1) * 0.012, -p * (chord + 0.03)])), { flip: true }), 'concrete', m, c);
      if (torn) for (const p of [-0.22, 0.12]) b.add(new THREE.BoxGeometry(0.9, 0.12, 0.07), 'planks_dark', m.clone().multiply(xf(torn * (len / 2 + 0.2), 0, -p * chord, 0, p, p)), 0.7);
      for (const u of [-0.5, 0.5]) if (Math.sign(u) !== torn) b.add(new THREE.CylinderGeometry(0.12, 0.12, chord * 0.7, 6), O, m.clone().multiply(xf(u * len * 0.995, 0, 0.1, PI / 2, 0, 0, 0.5, 1, 1)), k); };
    wing(12, 2.6, 5.2, 1.6, 2.2, -0.22, 0.15, 0, 0, 0.85, true); wing(8, 2.5, -3.6, 0.7, 2.6, 0.16, -0.3, 0, 1, 0.75);
    // the tail: a fin with its rudder and one tailplane
    b.add(MO.extrude([[-0.95, -1.2], [0.75, -1.2], [0.9, -0.2], [0.55, 0.95], [0.1, 1.2], [-0.55, 1.05], [-0.95, 0.2]], 0.09, null, 0.03), O, xf(0.6, 1.9, -7.6, 0, 0, -0.5).multiply(xf(0, 0, 0, 0, PI / 2, 0)), 0.8); b.box('void', 0.17, 2.0, 0.015, 0.6, 1.9, -7.85, { ch: 0, rz: -0.5 });
    b.add(MO.extrude([[-1.7, -0.45], [1.7, -0.45], [1.6, 0.35], [0.5, 0.62], [-0.5, 0.62], [-1.6, 0.35]], 0.07, null, 0.03), O, xf(0.3, 1.4, -7.7, 0, 0, -0.45).multiply(xf(0, 0, 0, -PI / 2, 0, 0)), 0.8);
  };
})();
