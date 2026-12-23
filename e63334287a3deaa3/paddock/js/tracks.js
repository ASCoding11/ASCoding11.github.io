/*
 * Full Paddock: the circuits as numbers, and the maths that turns a short list of corners into a road. No drawing and no
 * DOM, so the tests run it in node. How each place looks is in world.js, under the same id.
 *
 * A circuit is a loop of points [x, z, corner radius, height, half width, banking degrees]. The road runs straight between
 * points and round each one at its radius, then the joins are eased. Everything else (kerbs, gravel, barriers, braking
 * boards, the racing line) is worked out from the shape. All layouts and names are our own.
 *
 * FP.track(id) gives arrays with one value every `ds` metres: px py pz the middle of the road, tx tz its direction,
 * k bend (+ left), hw half width, bk sideways slope (+ left side higher), wl wr distance to the barrier on each side,
 * gl gr what lies between road and barrier (0 grass, 1 gravel, 2 tarmac), kl kr kerb (0 or 1), ln the racing line's offset.
 * Left is (tz, -tx). Offsets to the side are positive to the left.
 */
(function (root) {
  'use strict';
  const FP = root.FP = root.FP || {}, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const TRACKS = [
    { id: 'larkfield', n: 'Larkfield', where: 'Club circuit', hw: 5.2, wall: 15, start: 0.02, ease: 9, laps: 3, about: 'Short, technical and friendly. Every kind of corner in two kilometres, and room to get it wrong.',
      pts: [[-60, -190, 0, 0], [250, -190, 34, 0], [268, -95, 26, 1], [150, -60, 30, 3], [165, 40, 45, 5], [290, 70, 38, 5], [262, 190, 40, 3], [90, 172, 60, 2], [20, 60, 26, 4], [-70, 70, 22, 5], [-95, 190, 40, 4], [-250, 160, 45, 1], [-262, -20, 90, 0], [-215, -190, 48, 0]] },
    { id: 'aldermoor', n: 'Aldermoor', where: 'Grand Prix circuit', hw: 6.6, wall: 20, start: 0.02, ease: 16, laps: 3, about: 'Fast, flowing and up hill and down. Most of it is taken in a gear higher than you dare.',
      pts: [[-300, -420, 0, 8], [330, -420, 95, 6], [470, -250, 130, 2], [400, -60, 90, -4], [560, 90, 75, -6], [700, 330, 160, 4], [520, 520, 110, 14], [260, 400, 120, 20], [150, 520, 55, 22], [-60, 500, 48, 20], [-80, 260, 140, 12], [-330, 180, 170, 14], [-420, 400, 85, 22], [-650, 380, 62, 24], [-690, 60, 200, 14], [-560, -140, 130, 8], [-660, -330, 90, 9], [-560, -430, 70, 9]] },
    { id: 'copperhead', n: 'Copperhead Speedway', where: 'Banked oval', hw: 9.5, wall: 12, start: 0.06, ease: 60, laps: 6, oval: true, about: 'Two and a half kilometres of left turn, banked at twenty-two degrees. Lift late, or not at all.',
      pts: [[0, -262, 420, 0, 9.5, 9], [-360, -225, 205, 0, 9.5, 22], [-395, 215, 210, 0, 9.5, 22], [395, 215, 210, 0, 9.5, 22], [360, -225, 205, 0, 9.5, 22]] },
    { id: 'corvo', n: 'Passo Corvo', where: 'Mountain road', hw: 4.3, wall: 7, street: 1, start: 0.035, ease: 8, laps: 2, about: 'A pass with hairpins going up and nerve needed coming down. Stone walls, no run-off.',
      pts: [[-420, -330, 0, 0], [-120, -352, 90, 4], [60, -270, 60, 12], [270, -300, 13, 24], [130, -215, 13, 34], [330, -190, 13, 45], [190, -110, 14, 55], [420, -70, 40, 66], [500, 80, 60, 74], [400, 200, 45, 80], [470, 330, 38, 84], [300, 400, 55, 84], [180, 300, 40, 80], [40, 390, 34, 74], [-60, 270, 28, 66], [-190, 350, 13, 57], [-215, 215, 13, 48], [-330, 300, 13, 39], [-380, 130, 45, 29], [-280, 10, 38, 21], [-420, -80, 32, 14], [-540, -190, 60, 6], [-530, -320, 35, 1]] },
    { id: 'selvo', n: 'Porto Selvo', where: 'Harbour streets', hw: 4.9, wall: 6.6, street: 2, start: 0.06, ease: 6, laps: 3, about: 'Barriers on both sides, a harbour on one of them. Be patient, be tidy, breathe out.',
      pts: [[-230, -140, 0, 2], [180, -140, 22, 2], [195, -30, 60, 8], [310, 70, 24, 18], [250, 190, 40, 24], [90, 175, 20, 22], [110, 90, 11, 16], [40, 78, 13, 13], [20, 160, 16, 14], [-90, 190, 60, 12], [-210, 110, 16, 7], [-180, 60, 15, 5], [-330, 20, 30, 2], [-345, -120, 24, 2]] },
    { id: 'tern', n: 'Cape Tern', where: 'Coast circuit', hw: 6.0, wall: 17, start: 0.03, ease: 14, laps: 3, about: 'Dunes, a lighthouse and a wind off the sea. Long corners that ask you to wait before the throttle.',
      pts: [[-350, -250, 0, 3], [230, -250, 60, 3], [330, -120, 42, 5], [210, 0, 70, 8], [330, 130, 85, 6], [560, 120, 52, 4], [600, 300, 70, 5], [330, 420, 170, 9], [60, 330, 38, 11], [40, 200, 40, 9], [-150, 180, 90, 6], [-260, 330, 60, 8], [-480, 300, 62, 6], [-500, 60, 220, 3], [-540, -190, 85, 3]] },
    { id: 'momiji', n: 'Momiji Hills', where: 'Forest circuit', hw: 5.6, wall: 14, start: 0.02, ease: 11, laps: 3, about: 'Esses through red maples, down into the valley and back up again. When it rains, and it does, take care.',
      pts: [[-200, -300, 0, 12], [200, -300, 70, 10], [330, -180, 60, 14], [240, -80, 55, 20], [330, 20, 55, 26], [240, 120, 50, 30], [340, 240, 36, 32], [180, 330, 34, 26], [80, 210, 26, 16], [-60, 260, 80, 8], [-120, 400, 45, 6], [-330, 380, 65, 8], [-350, 180, 40, 14], [-210, 90, 34, 17], [-250, -40, 90, 14], [-420, -120, 95, 11], [-390, -290, 60, 12]] },
    { id: 'quay', n: 'Meridian Quay', where: 'City at night', hw: 6.2, wall: 8.6, street: 2, start: 0.03, ease: 8, laps: 3, about: 'Floodlights, wide boulevards and right-angle corners. Brake hard, turn once, go.',
      pts: [[-380, -260, 0, 1], [320, -260, 26, 1], [330, -130, 24, 1], [170, -120, 26, 1], [165, 20, 30, 2], [420, 40, 30, 3], [440, 250, 80, 3], [250, 330, 30, 2], [240, 210, 24, 2], [40, 200, 70, 2], [-120, 300, 60, 1], [-330, 280, 24, 1], [-320, 90, 30, 1], [-180, 60, 26, 1], [-190, -90, 28, 1], [-440, -100, 26, 1], [-460, -250, 30, 1]] }
  ];
  const TBY = {}; for (const t of TRACKS) TBY[t.id] = t;

  // ---------- from corners to a road ----------
  function centre(def) {
    const P = def.pts, n = P.length, out = [], keys = [];
    const V = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), u = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], v = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2], ang = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); return { p, u, v, ang, l1, l2, t: p[2] ? p[2] * Math.tan(Math.abs(ang) / 2) : 0 }; });
    // corners that don't fit between their neighbours get a smaller radius
    for (let q = 0; q < 4; q++) V.forEach((c, i) => { const d = V[(i + 1) % n], s = c.t + d.t, m = c.l2 * 0.985; if (s > m) { const k = m / s; c.t *= k; d.t *= k; } });
    for (let i = 0; i < n; i++) {
      const c = V[i], d = V[(i + 1) % n], R = Math.abs(c.ang) > 1e-3 && c.t ? c.t / Math.tan(Math.abs(c.ang) / 2) : 0, sg = Math.sign(c.ang);
      if (R) { const m = Math.max(2, Math.round(R * Math.abs(c.ang))), sx = c.p[0] - c.u[0] * c.t, sz = c.p[1] - c.u[1] * c.t, ox = sx - c.u[1] * R * sg, oz = sz + c.u[0] * R * sg; keys.push(out.length + (m >> 1)); for (let j = 0; j < m; j++) { const a = c.ang * j / m, ca = Math.cos(a), sa = Math.sin(a), rx = sx - ox, rz = sz - oz; out.push([ox + rx * ca - rz * sa, oz + rx * sa + rz * ca]); } }
      else keys.push(out.length);
      const x0 = c.p[0] + c.v[0] * c.t, z0 = c.p[1] + c.v[1] * c.t, x1 = d.p[0] - d.u[0] * d.t, z1 = d.p[1] - d.u[1] * d.t, L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(L));
      for (let j = 0; j < m; j++) out.push([lerp(x0, x1, j / m), lerp(z0, z1, j / m)]);
    }
    return { out, keys };
  }
  const blur = (a, r) => { const n = a.length, o = new Float64Array(n), w = 2 * r + 1; let s = 0; for (let i = -r; i <= r; i++) s += a[(i + n * 4) % n]; for (let i = 0; i < n; i++) { o[i] = s / w; s += a[(i + r + 1) % n] - a[(i - r + n * 4) % n]; } return o; };
  const minFilter = (a, r) => { const n = a.length, o = new Float64Array(n); for (let i = 0; i < n; i++) { let m = 1e9; for (let j = -r; j <= r; j++) m = Math.min(m, a[(i + j + n * 2) % n]); o[i] = m; } return o; };

  function build(def) {
    const { out, keys } = centre(def), m = out.length, e = Math.max(1, Math.round((def.ease || 10) / 2));
    let X = blur(blur(out.map((p) => p[0]), e), e), Z = blur(blur(out.map((p) => p[1]), e), e);
    // even spacing
    const S = new Float64Array(m + 1); for (let i = 0; i < m; i++) { const j = (i + 1) % m; S[i + 1] = S[i] + Math.hypot(X[j] - X[i], Z[j] - Z[i]); }
    const L = S[m], n = Math.round(L / 2), ds = L / n, F = () => new Float32Array(n), t = { id: def.id, def, n, ds, L, px: F(), py: F(), pz: F(), tx: F(), tz: F(), k: F(), g: F(), hw: F(), bk: F(), wl: F(), wr: F(), gl: new Uint8Array(n), gr: new Uint8Array(n), kl: new Uint8Array(n), kr: new Uint8Array(n), ln: F(), lk: F() };
    const off = Math.round((def.start || 0) * n); let q = 0; const at = new Float64Array(m);
    for (let i = 0; i < n; i++) { const s = i * ds; while (S[q + 1] < s) q++; const u = (s - S[q]) / (S[q + 1] - S[q] || 1), a = q % m, b = (q + 1) % m, j = (i - off + n) % n; t.px[j] = lerp(X[a], X[b], u); t.pz[j] = lerp(Z[a], Z[b], u); }
    for (let i = 0; i < m; i++) at[i] = S[i] / ds - off;
    // height, width and banking run smoothly from corner to corner
    const col = (c, d0) => { const N = def.pts.length, a = new Float64Array(n); for (let i = 0; i < N; i++) { const j = (i + 1) % N, i0 = at[keys[i] % m]; let i1 = at[keys[j] % m]; if (i1 <= i0) i1 += n; const v0 = def.pts[i][c] == null ? d0 : def.pts[i][c], v1 = def.pts[j][c] == null ? d0 : def.pts[j][c]; for (let s = Math.ceil(i0); s < i1; s++) { const u = (s - i0) / (i1 - i0); a[((s % n) + n) % n] = lerp(v0, v1, u * u * (3 - 2 * u)); } } return a; };
    const smoothH = Math.round(24 / ds), H = blur(blur(col(3, 0), smoothH), smoothH), W = blur(col(4, def.hw), 6), B = blur(col(5, null == def.bank ? 3 : def.bank), 8);
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, dx = t.px[b] - t.px[a], dz = t.pz[b] - t.pz[a], l = Math.hypot(dx, dz); t.tx[i] = dx / l; t.tz[i] = dz / l; t.py[i] = H[i]; t.hw[i] = W[i]; }
    const K = new Float64Array(n); for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; K[i] = -(t.tx[a] * t.tz[b] - t.tz[a] * t.tx[b]) / (2 * ds); } // + bends left
    const KS = blur(K, 2); for (let i = 0; i < n; i++) { t.k[i] = KS[i]; t.g[i] = (t.py[(i + 1) % n] - t.py[(i + n - 1) % n]) / (2 * ds); }
    const kb = blur(blur(K, Math.round((def.oval ? 60 : 12) / ds)), Math.round((def.oval ? 40 : 10) / ds)); for (let i = 0; i < n; i++) t.bk[i] = def.oval ? -Math.tan(B[i] * PI / 180) : -clamp(kb[i] * 90, -1, 1) * Math.tan(B[i] * PI / 180);
    // ---------- corners ----------
    const C = []; { const hot = (i) => Math.abs(KS[(i + n) % n]) > 1 / 260; let i0 = 0; while (hot(i0) && i0 < n) i0++; if (!def.oval) for (let s = 0; s < n;) { const i = (i0 + s) % n; if (!hot(i)) { s++; continue; } const sg = Math.sign(KS[i]); let e2 = s, best = s; while (e2 < n && hot(i0 + e2) && Math.sign(KS[(i0 + e2) % n]) === sg) { if (Math.abs(KS[(i0 + e2) % n]) > Math.abs(KS[(i0 + best) % n])) best = e2; e2++; } let turn = 0; for (let j = s; j < e2; j++) turn += KS[(i0 + j) % n] * ds; if (Math.abs(turn) > 0.22) C.push({ a: i, m: (i0 + best) % n, b: (i0 + e2 - 1) % n, sg, R: 1 / Math.abs(KS[(i0 + best) % n]), turn }); s = e2; } C.sort((p, r) => p.m - r.m); }
    t.corners = C;
    // ---------- barriers: as far out as the plan says, never into another part of the circuit ----------
    const cell = 24, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell); for (let i = 0; i < n; i += 2) { const q2 = key(t.px[i], t.pz[i]); let l = grid.get(q2); if (!l) grid.set(q2, l = []); l.push(i); }
    for (const side of [1, -1]) {
      const w = new Float64Array(n), base = def.wall;
      for (let i = 0; i < n; i++) { let d = base + (t.hw[i] - def.hw); if (def.oval) d = side > 0 ? 26 : t.hw[i] + 1.0; w[i] = d; }
      if (!def.oval && !def.street) for (const c of C) { if (c.R > 160 || c.sg === side) continue; const len = (c.b - c.a + n) % n + 34, ex = clamp(900 / c.R, 4, 15); for (let j = -14; j < len; j++) { const i = (c.a + j + n) % n, u = Math.sin(clamp((j + 14) / (len + 14), 0, 1) * PI); w[i] = Math.max(w[i], base + ex * Math.sqrt(u)); } }
      for (let i = 0; i < n; i++) {
        const sx = side * t.tz[i], sz = -side * t.tx[i], x = t.px[i], z = t.pz[i]; let lim = w[i];
        const kk = K[i] * side; if (kk > 0) lim = Math.min(lim, Math.max(t.hw[i] + 1.1, 0.8 / kk));
        for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) { const l = grid.get((Math.floor(x / cell) + gx) + ',' + (Math.floor(z / cell) + gz)); if (l) for (const j of l) { const gap = Math.min((i - j + n) % n, (j - i + n) % n); if (gap * ds < 60) continue; const dx = t.px[j] - x, dz = t.pz[j] - z, d = dx * sx + dz * sz, o = Math.abs(dx * sz - dz * sx); if (d > 0 && o < d * 1.2 + 3) lim = Math.min(lim, Math.max(t.hw[i] + 1.1, Math.hypot(dx, dz) / 2 - 0.8)); } }
        w[i] = lim;
      }
      const s2 = blur(minFilter(w, 4), 4), arr = side > 0 ? t.wl : t.wr; for (let i = 0; i < n; i++) arr[i] = Math.max(t.hw[i] + 0.9, s2[i]);
    }
    // ---------- kerbs and what lies beside the road ----------
    const mark = (arr, a, b, v) => { for (let j = a; j <= b; j++) arr[((j % n) + n) % n] = v; };
    for (const c of C) if (c.R < 240) { const len = (c.b - c.a + n) % n, inn = c.sg > 0 ? t.kl : t.kr, o = c.sg > 0 ? t.kr : t.kl, go = c.sg > 0 ? t.gr : t.gl, ex = Math.round(18 / ds); if (def.street !== 1) { mark(inn, c.a + 2, c.a + len - 2, 1); mark(o, c.a + Math.round(len * 0.72), c.a + len + ex, 1); if (!def.street) mark(o, c.a - Math.round(24 / ds), c.a - Math.round(4 / ds), 1); }
      if (def.street) { mark(go, c.a - 20, c.a + len + 20, 2); } else if (c.R < 130) mark(go, c.a - Math.round(12 / ds), c.a + len + Math.round(34 / ds), c.R < 34 ? 2 : 1); }
    if (def.street) { t.gl.fill(2); t.gr.fill(2); } if (def.oval) { t.gr.fill(2); }
    if (def.street === 1) { t.gl.fill(0); t.gr.fill(0); }
    // ---------- the racing line ----------
    line(t);
    t.y = (i, u, lat) => { const j = (i + 1) % n, w = t.hw[i] + 1.2; return lerp(t.py[i], t.py[j], u) + lerp(t.bk[i], t.bk[j], u) * clamp(lat, -w, w); };
    return t;
  }

  /* The racing line: start in the middle, and over and over move each point to where the bend matches the bends on
   * either side of it, first for points far apart and then closer and closer. This is a well-known way to make a path
   * with as little curvature as the road allows. */
  function line(t) {
    const st = 2, N = Math.floor(t.n / st), x = new Float64Array(N), z = new Float64Array(N), o = new Float64Array(N), nx = new Float64Array(N), nz = new Float64Array(N), cx = new Float64Array(N), cz = new Float64Array(N), hi = new Float64Array(N), lo = new Float64Array(N);
    for (let i = 0; i < N; i++) { const j = i * st; cx[i] = t.px[j]; cz[i] = t.pz[j]; nx[i] = t.tz[j]; nz[i] = -t.tx[j]; const m = t.def.street ? 1.25 : 1.05; hi[i] = t.hw[j] - m + (t.kl[j] ? 0.45 : 0); lo[i] = -(t.hw[j] - m) - (t.kr[j] ? 0.45 : 0); if (t.def.oval) { lo[i] = -(t.hw[j] - 2.2); hi[i] = t.hw[j] - 1.7; } x[i] = cx[i]; z[i] = cz[i]; }
    const crv = (ax, az, bx, bz, qx, qz) => { const a = bx - ax, b = bz - az, c = qx - bx, d = qz - bz, e = qx - ax, f = qz - az, cr = a * d - b * c, l = Math.sqrt((a * a + b * b) * (c * c + d * d) * (e * e + f * f)); return l < 1e-9 ? 0 : -2 * cr / l; };
    const put = (i, v) => { o[i] = clamp(v, lo[i], hi[i]); x[i] = cx[i] + nx[i] * o[i]; z[i] = cz[i] + nz[i] * o[i]; };
    const adjust = (p, i, q, tar) => { // move point i sideways until the bend there is `tar`
      const vx = x[q] - x[p], vz = z[q] - z[p], ex = cx[i] - x[p], ez = cz[i] - z[p], den = vx * nz[i] - vz * nx[i]; if (Math.abs(den) < 1e-9) return; const s = (vz * ex - vx * ez) / den; // on the straight between its neighbours
      put(i, s); const base = s, dl = 0.0002, x0 = cx[i] + nx[i] * (base + dl), z0 = cz[i] + nz[i] * (base + dl), k = crv(x[p], z[p], x0, z0, x[q], z[q]); if (Math.abs(k) > 1e-12) put(i, base + dl * tar / k);
    };
    let top = 1; while (top * 4 < N / 6) top *= 2;
    for (let step = top; step >= 1; step >>= 1) {
      const it = Math.round(60 * Math.sqrt(step)), M = Math.floor(N / step); for (let q = 0; q < it; q++) for (let j = 0; j < M; j++) { const f = (a) => (((a % M) + M) % M) * step, i = f(j), p = f(j - 1), pp = f(j - 2), nn = f(j + 1), n2 = f(j + 2), k0 = crv(x[pp], z[pp], x[p], z[p], x[i], z[i]), k1 = crv(x[i], z[i], x[nn], z[nn], x[n2], z[n2]), l0 = Math.hypot(x[i] - x[p], z[i] - z[p]), l1 = Math.hypot(x[nn] - x[i], z[nn] - z[i]); adjust(p, i, nn, (l1 * k0 + l0 * k1) / (l0 + l1 || 1)); }
      if (step > 1) for (let j = 0; j < M; j++) { const a = j * step, b = j + 1 < M ? (j + 1) * step : N, bi = b % N; for (let i = a + 1; i < b; i++) put(i, lerp(o[a], o[bi], (i - a) / (b - a))); }
    }
    const n = t.n, raw = new Float64Array(n); for (let i = 0; i < n; i++) { const a = Math.min(N - 1, Math.floor(i / st)), b = (a + 1) % N; raw[i] = lerp(o[a], o[b], clamp(i / st - a, 0, 1)); }
    const sm = blur(raw, 3); for (let i = 0; i < n; i++) t.ln[i] = sm[i];
    const X = [], Z = []; for (let i = 0; i < n; i++) { X.push(t.px[i] + t.tz[i] * t.ln[i]); Z.push(t.pz[i] - t.tx[i] * t.ln[i]); }
    const w = 3, k = new Float64Array(n); for (let i = 0; i < n; i++) { const a = (i + n - w) % n, b = (i + w) % n; k[i] = crv(X[a], Z[a], X[i], Z[i], X[b], Z[b]); } const kk = blur(k, 2); for (let i = 0; i < n; i++) t.lk[i] = kk[i];
  }
  const cache = {}; FP.track = (id) => cache[id] || (cache[id] = build(TBY[id] || TRACKS[0]));
  FP.trackFrom = build; FP.TRACKS = TRACKS; FP.trackOf = (id) => TBY[id] || TRACKS[0]; FP.blur = blur;
  if (typeof module !== 'undefined') module.exports = FP;
})(typeof window !== 'undefined' ? window : globalThis);
