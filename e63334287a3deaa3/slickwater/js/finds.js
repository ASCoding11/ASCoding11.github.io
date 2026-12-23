/* Slickwater: things to find. One landmark, four hidden suitcases and a jump or two for each district. A district is one
   row of DISTRICTS below: the rest of the file is written for any number of rows, so another one is mostly data.

     id         a key of SW.DISTRICTS
     mark       the landmark: { name, line (said the first time somebody comes close), x, z, half (m, half its solid square), h,
                shape(B, low) }. Seen from far off: one mesh for all of them, always there, with thinner haze (T.haze)
     cases      four of Barnaby Quill's suitcases: { x, z, yaw, in } (what is in it). Picked up on foot, by walking up to one.
                Never renumber or take one out: the save remembers them by number, from 1
     prize      cash for the fourth, once
     jumps      ramps: { id, name, x, z (the middle of the foot of the ramp), yaw (a quarter turn), len, w, h,
                sign: { x, z } (the arrow board, at the street its run-up starts from) }. Never change an id

   SW.finds = { list, got(id), total(), count, marks(g, X, Y, dp) (hud.js: icons on both maps) }
   SW.jumps = { ramps, best(id), open(v), fly(v, dt), ground(v, dt) }    (vehicle.js: see "The jump" below)
   Events: 'finds:found' (district row, n), 'finds:done' (district row), 'jump' (ramp, m, new best), 'veh:land' (veh, m/s down).

   THE SAVE. SW.save.hints.finds = { got: { id: [n] }, paid: { id: 1 }, met: { id: 1 }, best: { jump id: m } }. It is inside
   'hints' because a copy of the game from before this file keeps everything in there, and drops fields it has never heard of
   at the top: a prize must not be paid twice because somebody opened an old tab. What is not known here is left as it is. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, PI = Math.PI;
  const T = SW.TUNING.finds = {
    haze: 0.32,          // share of the real distance that a landmark's haze is worked out from
    reach: 1.7,          // m from a suitcase that picks it up
    see: 70,             // m, suitcases are drawn within this
    size: 1.25,          // x the shape's own size (0.72 m wide)
    shakeT: 2.6, shakeFor: 0.55, shake: 0.13,      // s between shakes, s one lasts, rad
    meet: 34,            // m from a landmark where its name comes up
    g: 10,               // m/s2, how fast a car in the air falls
    minJump: 8,          // m, shorter hops are not announced
    ease: 5,             // m/s, how fast a car a little to one side is eased on to a ramp
    align: 3.2,          // 1/s, side boards turning a car along the ramp
    tiltK: 14, airTiltK: 2.2      // 1/s, the car's nose following the ramp, and its fall
  };

  // =====================================================================================================
  // the districts
  // =====================================================================================================
  const DISTRICTS = [
    { id: 'oldtown', prize: 250,
      mark: { name: 'The Bent Light', line: 'Three brothers built this lighthouse. None of them were speaking.', x: 89, z: 665, half: 4.4, h: 54, shape: bentLight },
      cases: [
        { x: 83.3, z: 662.6, yaw: -1.9, in: 'Forty socks, all left feet.' },
        { x: 267.2, z: 368.4, yaw: 0.5, in: 'One brick, wrapped with great care.' },
        { x: 154.7, z: 431, yaw: -1.45, in: 'A trombone, and a note that says sorry.' },
        { x: 243.6, z: 841.2, yaw: 3.05, in: 'A smaller suitcase, holding a smaller suitcase.' }
      ],
      jumps: [
        { id: 'old-1', name: 'Kipper Hop', x: 42, z: 564.5, yaw: 0, len: 9.5, w: 5, h: 2, sign: { x: 36.6, z: 498.4 } },
        { id: 'old-2', name: 'Chimney Hop', x: 42, z: 660.5, yaw: 0, len: 9.5, w: 5, h: 2, sign: { x: 47.4, z: 594.4 } }
      ] }
  ];

  // =====================================================================================================
  // shapes: plain arrays in stream.js's stamp layout { p, n, c, s, i, count }, flat faces, blocky with cut corners
  // =====================================================================================================
  function Builder() {
    const B = { p: [], n: [], c: [], s: [], i: [], count: 0 }; let r = 1, g = 1, b = 1, sf = 0;
    B.col = (key, m, surf) => { const c = SW.lin(SW.PAL[key], m); r = c.r; g = c.g; b = c.b; sf = (SW.R.SURF && surf && SW.R.SURF[surf]) || 0; return B; };
    /* A face through 3 or 4 points, wound so that it looks away from the point (ox, oy, oz). */
    B.face = (pts, o) => {
      const a = pts[0], u = pts[1], v = pts[pts.length - 1], e = [u[0] - a[0], u[1] - a[1], u[2] - a[2]], f = [v[0] - a[0], v[1] - a[1], v[2] - a[2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) return B; n = n.map((x) => x / l);
      const flip = n[0] * (a[0] - o[0]) + n[1] * (a[1] - o[1]) + n[2] * (a[2] - o[2]) < 0; if (flip) n = n.map((x) => -x);
      const k = B.count; pts.forEach((q) => { B.p.push(q[0], q[1], q[2]); B.n.push(n[0], n[1], n[2]); B.c.push(r, g, b); B.s.push(sf); B.count++; });
      for (let m = 1; m < pts.length - 1; m++) if (flip) B.i.push(k, k + m + 1, k + m); else B.i.push(k, k + m, k + m + 1);
      return B;
    };
    /* A box; skip names faces to leave out: d (under) u (top) l r b f (-x +x -z +z). */
    B.box = (x0, y0, z0, x1, y1, z1, skip) => {
      const o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], no = skip || 'd', F = { d: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], u: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], l: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], r: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], b: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], f: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] };
      for (const k in F) if (no.indexOf(k) < 0) B.face(F[k], o); return B;
    };
    /* The eight corners of a level octagon round (x, z), flat sides to the streets. */
    B.oct = (x, y, z, rad) => { const o = []; for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4; o.push([x + Math.cos(a) * rad, y, z + Math.sin(a) * rad]); } return o; };
    B.skin = (A, D, o) => { for (let k = 0; k < A.length; k++) { const m = (k + 1) % A.length; B.face([A[k], A[m], D[m], D[k]], o); } return B; };
    B.lid = (A, o) => { for (let k = 1; k < A.length - 2; k += 2) B.face([A[0], A[k], A[k + 1], A[k + 2]], o); return B; };
    return B;
  }

  /* The Bent Light. A lighthouse left in the middle of town: three tall blocks that lean three different ways, in coral and
     cream bands wide enough to count from the far end of the street, a fat dark gallery, the lamp room, a cap and a kipper
     for a weather vane. Above 2.5 m it leans past its solid square, never over the carriageway. */
  function bentLight(B, low) {
    const bands = [];                                        // the middle of the tower at each height, and how fat it is
    const P = [[0, 2.4, 0, 4.15], [2.1, 18, 1.7, 3.6], [-1.9, 33, -1.8, 3.1], [0.5, 44, 0.5, 2.75]];
    B.col('curb', 1.05, 'paving').box(-4.4, 0, -4.4, 4.4, 1.7, 4.4); B.col('curb', 1.2, 'paving');
    const sq = [[4.4, 1.7, -4.4], [4.4, 1.7, 4.4], [-4.4, 1.7, 4.4], [-4.4, 1.7, -4.4]], sq2 = sq.map((q) => [q[0] * 0.93, 2.4, q[2] * 0.93]); B.skin(sq, sq2, [0, 0, 0]).lid(sq2.concat([sq2[0]]).slice(0, 4), [0, 0, 0]);
    let tone = 0;
    for (let s = 0; s < 3; s++) {
      const a = P[s], b = P[s + 1], n = s === 2 ? 2 : 3;
      for (let k = 0; k < n; k++, tone++) {
        const f = (t) => a.map((v, i) => v + (b[i] - v) * t), u = f(k / n), v = f((k + 1) / n), mid = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2];
        if (tone & 1) B.col('wallF', 1, 'plaster'); else B.col('carA', 0.95, 'plaster');
        B.skin(B.oct(u[0], u[1], u[2], u[3]), B.oct(v[0], v[1], v[2], v[3]), mid); bands.push([u, v]);
      }
      if (s < 2) {                                           // the wedge of stone each brother put in to put the last one right
        const r = b[3] + 0.55, A = B.oct(b[0], b[1] - 0.55, b[2], r), D = B.oct(b[0], b[1] + 0.45, b[2], r); B.col('roof', 0.9, 'paving').skin(A, D, [b[0], b[1], b[2]]); if (!low) B.lid(A, [b[0], b[1], b[2]]); B.lid(D, [b[0], b[1], b[2]]);
      }
    }
    const x = P[3][0], z = P[3][2], c = [x, 45, z];
    B.col('ink', 1.6, 'paving').skin(B.oct(x, 42.6, z, 2.9), B.oct(x, 44, z, 4.6), [x, 44, z]).skin(B.oct(x, 44, z, 4.6), B.oct(x, 44.9, z, 4.6), c).lid(B.oct(x, 44.9, z, 4.6), c);
    B.col('amber', 1.25, 'lamp').skin(B.oct(x, 44.9, z, 2.3), B.oct(x, 48.6, z, 2.3), [x, 46, z]);
    B.col('carA', 0.95, 'plain').skin(B.oct(x, 48.4, z, 3.3), B.oct(x, 51.4, z, 0.5), [x, 48.4, z]); B.lid(B.oct(x, 48.4, z, 3.3), [x, 50, z]);
    // the kipper: a flat fish on a pole, the same from both sides, across the corner so that every street sees some of it
    const q = Math.SQRT1_2, F = (u, y) => [x + u * q, y, z - u * q], body = [F(2.1, 53), F(0.6, 53.8), F(-0.9, 53.3), F(-0.9, 52.7), F(0.6, 52.2)], tail = [F(-0.9, 53), F(-2.2, 54), F(-2.2, 52)];
    B.col('ink', 1.4, 'plain'); for (const e of [-1, 1]) { const o = [x + e * 9, 53, z + e * 9]; B.face(body.slice(0, 3).concat([body[3]]), o).face([body[0], body[3], body[4]], o).face(tail, o); }
    B.box(x - 0.09, 51.2, z - 0.09, x + 0.09, 52.5, z + 0.09, 'du');
    if (low) { B.col('ink', 1.5).box(4.4, 0.1, -1, 4.46, 2.3, 1, 'dulbf'); return; }

    // ---- High: what is worth seeing from the pavement
    B.col('curb', 0.8, 'paving'); for (const y of [0.55, 1.1]) B.box(-4.43, y, -4.43, 4.43, y + 0.05, 4.43, '');
    B.col('patrolBand', 1).box(4.4, 0.35, -0.75, 4.52, 2.15, 0.75, 'dl'); B.col('wallF', 1).box(4.4, 0.35, -0.95, 4.5, 2.3, -0.75, 'dl').box(4.4, 0.35, 0.75, 4.5, 2.3, 0.95, 'dl').box(4.4, 2.15, -0.95, 4.5, 2.32, 0.95, 'l');      // the door, on the street side
    B.col('carE', 1).box(4.52, 1.15, 0.45, 4.6, 1.3, 0.56, 'l'); B.col('curb', 1.2, 'paving').box(4.4, 0, -1.2, 5.0, 0.32, 1.2, 'l').box(5.0, 0, -1.2, 5.5, 0.16, 1.2, 'l');
    bands.forEach((w, k) => {                                // a window to every other band, on the flat sides, each hung the way its brother thought was level
      const m = w[0].map((v, i) => (v + w[1][i]) / 2), ap = m[3] * Math.cos(PI / 8), d = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4], e = d[0] ? [0, 1] : [1, 0], lean = (w[1][d[0] ? 2 : 0] - w[0][d[0] ? 2 : 0]) / (w[1][1] - w[0][1]);
      const at = (o, u, y) => [m[0] + d[0] * (ap + o) + e[0] * (u + y * lean), m[1] + y, m[2] + d[1] * (ap + o) + e[1] * (u + y * lean)], o = [m[0], m[1], m[2]];
      B.col('wallF', 0.85).face([at(0.14, -0.75, -1.15), at(0.14, 0.75, -1.15), at(0.1, 0.75, 1.15), at(0.1, -0.75, 1.15)], o); B.col('glass', 0.8, 'window').face([at(0.2, -0.52, -0.92), at(0.2, 0.52, -0.92), at(0.16, 0.52, 0.92), at(0.16, -0.52, 0.92)], o);
      B.col('curb', 1.1, 'paving'); const s0 = at(0.05, -0.95, -1.25), s1 = at(0.45, 0.95, -1.08); B.box(Math.min(s0[0], s1[0]), s0[1], Math.min(s0[2], s1[2]), Math.max(s0[0], s1[0]), s1[1], Math.max(s0[2], s1[2]), '');
    });
    B.col('ink', 1.7);                                       // the gallery's rail and the bars of the lamp room
    const R = B.oct(x, 44.9, z, 4.45), U = B.oct(x, 46.05, z, 4.45), L0 = B.oct(x, 44.9, z, 2.36), L1 = B.oct(x, 48.5, z, 2.36);
    for (let k = 0; k < 8; k++) { const m = (k + 1) % 8, a = R[k], g = L0[k]; B.box(a[0] - 0.07, 44.9, a[2] - 0.07, a[0] + 0.07, 46.1, a[2] + 0.07); B.box(g[0] - 0.09, 44.9, g[2] - 0.09, g[0] + 0.09, 48.5, g[2] + 0.09, 'du');
      for (const y of [0, 0.55]) for (const o of [c, [a[0] * 3 - x * 2, 46, a[2] * 3 - z * 2]]) { const p0 = [U[k][0], U[k][1] - y, U[k][2]], p1 = [U[m][0], U[m][1] - y, U[m][2]]; B.face([p0, p1, [p1[0], p1[1] - 0.09, p1[2]], [p0[0], p0[1] - 0.09, p0[2]]], o); } void L1; }
  }

  /* One of Barnaby Quill's cases: mustard, two straps, a cream label, a handle. Local +Z is the side with the label. */
  function suitcase(B) {
    B.col('carE', 1).box(-0.36, 0.03, -0.13, 0.36, 0.53, 0.13); B.col('brick', 0.75); for (const s of [-1, 1]) B.box(s * 0.2 - 0.045, 0.02, -0.142, s * 0.2 + 0.045, 0.542, 0.142);
    B.col('ink', 1.5); for (const s of [-1, 1]) B.box(s * 0.09 - 0.02, 0.53, -0.025, s * 0.09 + 0.02, 0.62, 0.025, 'du'); B.box(-0.11, 0.6, -0.03, 0.11, 0.645, 0.03, '');
    B.col('paper', 1).box(-0.12, 0.17, 0.13, 0.12, 0.38, 0.15, 'db'); B.col('clothB', 1).box(-0.09, 0.3, 0.15, 0.09, 0.34, 0.153, 'dbulr').box(-0.09, 0.22, 0.15, 0.05, 0.255, 0.153, 'dbulr');
    B.col('carA', 1).box(-0.36, 0.43, -0.145, -0.27, 0.54, 0.145).box(0.27, 0.43, -0.145, 0.36, 0.54, 0.145);
  }

  /* A ramp of planks: local z 0 is its foot and z = len its lip. Coral and cream at the back, where it is a wall; chevrons that
     point the way up it. */
  function ramp(B, j) {
    const w = j.w / 2, L = j.len, H = j.h, y = (s) => H * s / L, o = [0, -5, L / 2], n = 5;
    for (let k = 0; k < n; k++) { const a = L * k / n, b = L * (k + 1) / n; B.col('brick', k & 1 ? 0.42 : 0.55).face([[-w, y(a), a], [w, y(a), a], [w, y(b), b], [-w, y(b), b]], o); }
    /* chevrons, also on the ground before it */ B.col('carE', 1.05); for (const s of [-46, -34, -22, -10, 2.4, 4.8, 7.2]) for (const e of [-1, 1]) { const q = (u, v) => [e * u, v > 0 ? y(v) + 0.03 : 0.13, v]; B.face([q(0, s + 1.3), q(0, s + 0.7), q(1.5, s - 0.4), q(1.5, s + 0.2)], o); }
    for (const e of [-1, 1]) {                               // the sides, with a board along the top that keeps a car on it
      const m = [0, 0.5, L / 2]; B.col('wallB', 0.6).face([[e * w, 0, 0], [e * w, 0, L], [e * w, H + 0.32, L], [e * w, 0.32, 0]], m); B.col('carA', 0.95); const i = e * (w - 0.16);
      B.face([[e * w, 0.32, 0], [e * w, H + 0.32, L], [i, H + 0.32, L], [i, 0.32, 0]], o).face([[i, 0, 0], [i, H, L], [i, H + 0.32, L], [i, 0.32, 0]], [e * 9, 0.5, L / 2]).face([[e * w, 0, 0], [i, 0, 0], [i, 0.32, 0], [e * w, 0.32, 0]], [0, 0, 5]);
    }
    for (const e of [-1, 1]) {                               // a pole and a pennant at each corner of the lip, to be seen from the street
      const x = e * (w - 0.08), a = L - 0.12; B.col('wallF', 1).box(x - 0.07, H, a - 0.07, x + 0.07, H + 3.4, a + 0.07); B.col('carA', 1); for (const o of [-9, 9]) B.face([[x, H + 3.35, a], [x + e * 1.5, H + 2.85, a], [x, H + 2.35, a]], [x, 3, a + o]);
    }
    for (let k = 0; k < 6; k++) { B.col(k & 1 ? 'wallF' : 'carA', 0.95); const a = -w + k * j.w / 6, b = a + j.w / 6; B.face([[a, 0, L], [b, 0, L], [b, H, L], [a, H, L]], [0, 1, 0]); }
  }

  /* The board that shows a jump to somebody driving past the end of its run-up: a fat arrow on a post, side on to the street,
     pointing the way to go (local +z), with a car leaving a ramp on it. The same from both sides. */
  function sign(B) {
    B.col('wallF', 1).box(-0.13, 0, -0.13, 0.13, 3.3, 0.13, 'du'); B.col('carA', 1).box(-0.15, 0.9, -0.15, 0.15, 1.5, 0.15, 'du').box(-0.15, 2.1, -0.15, 0.15, 2.7, 0.15, 'du');
    const arrow = (g, x, o) => { const a = -2.5 - g, b = 1.2, l = 3.2 - g, h = 5.4 + g, m = 4.3, t = 3.1 + g * 1.9; B.face([[x, l, a], [x, l, b], [x, h, b], [x, h, a]], o).face([[x, m - 1.75 - g, b], [x, m, t], [x, m + 1.75 + g, b]], o); };
    for (const e of [-1, 1]) {
      const o = [-e * 9, 4.3, 0], f = (d, pts) => B.face(pts.map((q) => [e * d, q[0], q[1]]), o);
      B.col('ink', 1.3); arrow(0.22, e * 0.05, o); B.col('carE', 1.1); arrow(0, e * 0.09, o); B.col('ink', 1.3); f(0.13, [[3.4, -2.3], [3.4, -0.3], [4.15, -0.3]]);      // the ramp
      B.col('carA', 0.95); f(0.13, [[4.3, -0.1], [4.62, 1.75], [4.98, 1.69], [4.66, -0.16]]); f(0.13, [[4.72, 0.2], [4.88, 1.15], [5.24, 0.9], [5.13, 0.27]]);      // the car
      B.col('ink', 1.3); f(0.15, [[4.13, 0.1], [4.19, 0.46], [4.5, 0.41], [4.44, 0.05]]); f(0.15, [[4.32, 1.15], [4.38, 1.51], [4.69, 1.46], [4.63, 1.1]]);
    }
  }

  // =====================================================================================================
  // the save, and the ground everything stands on (at load, before anything is drawn)
  // =====================================================================================================
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o), H = SW.save.hints, S = H.finds = isObj(H.finds) ? H.finds : {};
  ['got', 'paid', 'met', 'best'].forEach((k) => { if (!isObj(S[k])) S[k] = {}; });
  DISTRICTS.forEach((d) => { const a = S.got[d.id]; S.got[d.id] = Array.isArray(a) ? a.filter((n, i) => Number.isInteger(n) && d.cases[n - 1] && a.indexOf(n) === i) : []; });

  const ramps = [], stamps = [];
  DISTRICTS.forEach((d) => {
    const m = d.mark, solid = (x0, z0, x1, z1, h, more) => { const b = Object.assign({ x0: x0, z0: z0, x1: x1, z1: z1, h: h, kind: 'find', thin: true }, more); C.chunkAt((x0 + x1) / 2, (z0 + z1) / 2).boxes.push(b); return b; };
    if (m) solid(m.x - m.half, m.z - m.half, m.x + m.half, m.z + m.half, m.h);
    (d.jumps || []).forEach((j) => {
      const fx = Math.round(Math.sin(j.yaw)), fz = Math.round(Math.cos(j.yaw)), r = Object.assign({ fx: fx, fz: fz, lx: j.x + fx * j.len, lz: j.z + fz * j.len, slope: j.h / j.len, district: d }, j);
      const ax = j.x + fx * 1.5, az = j.z + fz * 1.5, w = j.w / 2, px = Math.abs(fz) * w, pz = Math.abs(fx) * w;      // solid from where it is 30 cm high
      r.box = solid(Math.min(ax, r.lx) - px, Math.min(az, r.lz) - pz, Math.max(ax, r.lx) + px, Math.max(az, r.lz) + pz, j.h, { open: false }); ramps.push(r);
      const p = { type: 'stamp', x: j.x, z: j.z, yaw: j.yaw, stamp: null }; C.chunkAt(j.x, j.z).props.push(p); stamps.push([p, r, ramp]);
      if (j.sign) { const q = { type: 'stamp', x: j.sign.x, z: j.sign.z, yaw: j.yaw, stamp: null }, c = C.chunkAt(q.x, q.z); c.circles.push({ x: q.x, z: q.z, r: 0.2, post: true }); c.props.push(q); stamps.push([q, r, sign]); }
    });
  });

  // =====================================================================================================
  // the jump
  // =====================================================================================================
  /* Everything else in the game is flat. Here a car has a height (veh.up, m, under its wheels) and, off the ground, a speed
     upward (veh.vy). On a ramp its height is the ramp's; past the lip it keeps the speed it left with and falls at T.g: no
     engine, no grip and no steering until it is down, so how far it goes is the speed it had and nothing else. A ramp is an
     ordinary solid box to everybody, people and sight included, but for a car that is on it or driving on to it from its foot
     (open()). Cars pass over one another when one is higher than the other is tall (vehicle.js). */
  const J = SW.jumps = { ramps: ramps, best: (id) => (S.best[id] > 0 ? +S.best[id] : 0) };
  const along = (r, x, z) => (x - r.x) * r.fx + (z - r.z) * r.fz, across = (r, x, z) => (x - r.x) * -r.fz + (z - r.z) * r.fx;
  const near = (r, v) => Math.abs(v.pos.x - r.lx) + Math.abs(v.pos.z - r.lz) < 40;
  const under = (v) => { for (let i = 0; i < ramps.length; i++) { const r = ramps[i]; if (!near(r, v)) continue; const s = along(r, v.pos.x, v.pos.z); if (s > 0 && s < r.len && Math.abs(across(r, v.pos.x, v.pos.z)) < r.w / 2) return r; } return null; };
  /* Which ramps are not walls just now: for a car's own collision, or for the chase camera (all: it looks over them); null: all shut. */
  J.open = (v, all) => {
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i], b = r.box; b.open = false; if (!v || !near(r, v)) continue; if (all || v.air || v.on === r || v.off === r) { b.open = true; continue; }
      const s = along(r, v.pos.x, v.pos.z), l = Math.abs(across(r, v.pos.x, v.pos.z)); if (l > r.w / 2 || s >= r.len) continue;
      b.open = s > 0 || Math.abs(Math.cos(v.yaw - r.yaw)) > 0.6;
    }
  };
  /* A car in the air: true when this moved it, so its engine and tyres have nothing to say this step. */
  J.fly = (v, dt) => {
    if (!v.air) return false;
    v.vy -= T.g * dt; v.up += v.vy * dt; v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt; v.ax = 0; v.ay = 0; v.yawRate = 0; v.braking = false; v.steerAng = SW.damp(v.steerAng, 0, 4, dt);
    v.speed = v.vel.x * Math.sin(v.yaw) + v.vel.z * Math.cos(v.yaw); return true;
  };
  /* After a car has moved: the height of the ground under it, leaving the lip, coming down. */
  J.ground = (v, dt) => {
    if (!v.air && !v.up) for (let i = 0; i < ramps.length; i++) {      // nearly lined up at the foot of a ramp: eased on to it, not into the end of its side board
      const q = ramps[i]; if (!near(q, v)) continue; const k = along(q, v.pos.x, v.pos.z), l = across(q, v.pos.x, v.pos.z), e = q.w / 2 - v.width / 2 - 0.2;
      if (k > -6 && k < 0.5 && Math.abs(l) > e && Math.abs(l) < q.w / 2 + 1.2 && Math.cos(v.yaw - q.yaw) > 0.85 && v.speed > 2) { const d = -Math.sign(l) * Math.min(Math.abs(l) - e, T.ease * dt); v.pos.x += -q.fz * d; v.pos.z += q.fx * d; v.yaw += SW.angDiff(v.yaw, q.yaw) * (1 - Math.exp(-T.align * dt)); }
    }
    const r = under(v), s = r ? along(r, v.pos.x, v.pos.z) : 0, h = r ? s * r.slope : 0;
    if (!r && !v.up && !v.off && !v.tilt) return;
    const fwd = r ? v.vel.x * r.fx + v.vel.z * r.fz : 0, face = r ? Math.cos(v.yaw - r.yaw) : 0;
    if (v.air) {
      if (v.up > h) { v.tilt = SW.damp(v.tilt, Math.atan2(v.vy, Math.max(8, Math.abs(v.speed))), T.airTiltK, dt); return; }
      const a = v.air, m = a.r ? Math.sqrt(SW.dist2(v.pos.x, v.pos.z, a.r.lx, a.r.lz)) : 0, fell = -v.vy; v.air = null; v.up = h; v.vy = 0;
      for (let i = 0; i < ramps.length; i++) { const q = ramps[i], k = along(q, v.pos.x, v.pos.z); if (!r && near(q, v) && k >= q.len && k < q.len + v.length / 2 + 0.2 && Math.abs(across(q, v.pos.x, v.pos.z)) < q.w / 2) v.off = q; }      // came down with its tail still over the ramp
      if (fell > 2) SW.emit('veh:land', v, fell);
      if (v === SW.player.vehicle && m >= T.minJump) landed(a.r, m);
      return;
    }
    if (r) {
      v.vy = fwd * r.slope; v.up = h; v.on = r; const l = across(r, v.pos.x, v.pos.z), lim = Math.max(0, r.w / 2 - v.width / 2 - 0.2);
      if (Math.abs(l) > lim) {                               // the side boards
        const to = SW.clamp(l, -lim, lim), d = (to - l) * (1 - Math.exp(-12 * dt)); v.pos.x += -r.fz * d; v.pos.z += r.fx * d;
        const c = v.vel.x * -r.fz + v.vel.z * r.fx; if (c * l > 0) { v.vel.x -= -r.fz * c; v.vel.z -= r.fx * c; }
      }
      if (v.sim === 'full' && (Math.abs(v.speed) > 0.3 || v.ctrl.throttle)) v.yaw += SW.angDiff(v.yaw, face < 0 ? r.yaw + PI : r.yaw) * (1 - Math.exp(-T.align * dt));
      v.tilt = SW.damp(v.tilt, Math.atan(r.slope) * face, T.tiltK, dt); return;
    }
    if (v.up > 0.12 && v.on) {                               // over the lip (or over the edge)
      const q = v.on, clean = along(q, v.pos.x, v.pos.z) >= q.len && v.vel.x * q.fx + v.vel.z * q.fz > 6; v.air = { r: clean ? q : null }; v.on = null; return;
    }
    v.on = null; v.up = 0; v.vy = 0; v.tilt = SW.damp(v.tilt, 0, T.tiltK, dt); if (Math.abs(v.tilt) < 0.002) v.tilt = 0;
    if (v.off) { const q = v.off, k = along(q, v.pos.x, v.pos.z); if (k > q.len + v.length / 2 + 0.05 || k < q.len - 0.5 || Math.abs(across(q, v.pos.x, v.pos.z)) > q.w / 2) v.off = null; else { v.pos.x += q.fx * 3 * dt; v.pos.z += q.fz * 3 * dt; } }
  };
  function landed(r, m) {
    m = Math.round(m * 10) / 10; const was = J.best(r.id), best = m > was; if (best) { S.best[r.id] = m; SW.store(); dirty = true; }
    const t = { name: SW.T(r.name), n: m.toFixed(1), b: was.toFixed(1) };
    if (SW.hud) SW.hud.toast(!was ? SW.T('{name}: {n} m!', t) : best ? SW.T('{name}: {n} m! New best', t) : SW.T('{name}: {n} m. Best {b} m', t), 3.6);
    SW.emit('jump', r, m, best);
  }
  SW.on('veh:land', (v, fell) => { if (SW.audio) SW.audio.play('bump', { x: v.pos.x, z: v.pos.z, vol: SW.clamp(fell / 10, 0.3, 1) }); });

  // =====================================================================================================
  // finding things
  // =====================================================================================================
  const F = SW.finds = { list: DISTRICTS, count: DISTRICTS.reduce((a, d) => a + d.cases.length, 0), got: (id) => (S.got[id] || []).length, total: () => DISTRICTS.reduce((a, d) => a + S.got[d.id].length, 0) };
  let mesh = null, marks = null, side = null, dirty = true, wasMap = false, look = 0, view = null, viewM = null, ball = null, m4 = null, qt = null, eu = null, v3 = null, sc = null;
  function found(d, n) {
    const first = F.total() === 0, g = S.got[d.id]; g.push(n); dirty = true; const all = g.length === d.cases.length, pay = all && !S.paid[d.id], where = SW.T(SW.DISTRICTS[d.id].name);
    if (pay) { S.paid[d.id] = 1; SW.save.cash = (SW.save.cash | 0) + d.prize; if (SW.player) SW.player.cash = SW.save.cash; }
    SW.store(); if (SW.audio) SW.audio.play('objective');
    if (SW.hud) {
      SW.hud.toast(SW.T('Lost suitcase: {d} {n} of {m}', { d: where, n: g.length, m: d.cases.length }), 4);
      if (!(SW.mission && SW.mission.active)) {
        SW.hud.say('Barnaby Quill', d.cases[n - 1].in);
        if (first) SW.hud.say('Barnaby Quill', 'The ferry lost twenty of my cases. This is one! I have marked your map with where the others might be.');
        if (all) SW.hud.say('Barnaby Quill', 'That is every case from this part of town. Take this, with my thanks.');
      }
    }
    SW.emit('finds:found', d, n); if (pay) SW.emit('cash', d.prize, SW.save.cash); if (all) SW.emit('finds:done', d);      // all twenty: F.total() === F.count, once the other districts are here
  }

  // ---- the maps: a small tower for a landmark, a wedge for a ramp, and once one case has turned up a ? on the blocks the rest are in
  const tower = (g, x, y, s) => { const P = SW.PAL; g.beginPath(); g.moveTo(x - 4 * s, y + 7 * s); g.lineTo(x + 4 * s, y + 7 * s); g.lineTo(x + 2.4 * s, y - 5 * s); g.lineTo(x, y - 9 * s); g.lineTo(x - 2.4 * s, y - 5 * s); g.closePath(); g.lineWidth = 3 * s; g.strokeStyle = P.ink; g.lineJoin = 'round'; g.stroke(); g.fillStyle = P.wallF; g.fill(); g.fillStyle = P.carA; g.fillRect(x - 3.7 * s, y + 3.6 * s, 7.4 * s, 3.4 * s); g.fillRect(x - 2.9 * s, y - 3 * s, 5.8 * s, 3.4 * s); };
  const wedge = (g, x, y, s) => { const P = SW.PAL; g.beginPath(); g.moveTo(x - 5 * s, y + 3.5 * s); g.lineTo(x + 5 * s, y + 3.5 * s); g.lineTo(x + 5 * s, y - 4 * s); g.closePath(); g.lineWidth = 3 * s; g.strokeStyle = P.ink; g.lineJoin = 'round'; g.stroke(); g.fillStyle = P.carE; g.fill(); };
  F.marks = (g, X, Y, dp, big) => {
    for (const d of DISTRICTS) {
      for (const j of d.jumps || []) wedge(g, X(j.x, j.z), Y(j.x, j.z), dp);
      if (big && S.got[d.id].length) d.cases.forEach((c, i) => { if (S.got[d.id].indexOf(i + 1) >= 0) return; const k = C.chunkAt(c.x, c.z), x = X(k.x + 56, k.z + 56), y = Y(k.x + 56, k.z + 56); g.font = 15 * dp + "px 'Archivo Black','Arial Black',Impact,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4 * dp; g.strokeStyle = SW.PAL.ink; g.strokeText('?', x, y); g.fillStyle = SW.PAL.carE; g.fillText('?', x, y); });
      if (d.mark) tower(g, X(d.mark.x, d.mark.z), Y(d.mark.x, d.mark.z), dp * (big ? 1.1 : 1.2));
    }
  };
  /* The list beside the big map. */
  function panel() {
    const p = document.querySelector('.map-panel'); if (!p) return; side = document.createElement('div'); side.className = 'map-finds'; p.classList.add('with-finds'); p.insertBefore(side, p.querySelector('.map-key'));
  }
  function fill() {
    if (!side) return; dirty = false; const row = (kind, a, b, done) => '<div class="mf' + (done ? ' done' : '') + '"><i class="mf-' + kind + '"></i><span>' + a + '</span><b class="num">' + b + '</b></div>', T2 = SW.T;
    side.innerHTML = '<h3>' + T2('Lost suitcases') + '</h3>' + DISTRICTS.map((d) => row('case', T2(SW.DISTRICTS[d.id].name), T2('{n} of {m}', { n: F.got(d.id), m: d.cases.length }), F.got(d.id) === d.cases.length)).join('') +
      '<h3>' + T2('Jumps') + '</h3>' + ramps.map((r) => row('jump', T2(r.name), J.best(r.id) ? T2('{n} m', { n: J.best(r.id).toFixed(1) }) : '–')).join('') +
      '<h3>' + T2('Landmarks') + '</h3>' + DISTRICTS.filter((d) => d.mark).map((d) => row('mark', T2(d.mark.name), '')).join('');
  }

  // =====================================================================================================
  // drawing
  // =====================================================================================================
  function geometry(B) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(B.s), 1)); g.setIndex(B.i); return g;
  }
  /* The city's own material with thinner haze, so that a tower 400 m off is pale but there. */
  function farMaterial() {
    const from = SW.R.vc, m = from.clone(), own = from.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { own.call(from, sh, r); const s = sh.vertexShader; sh.vertexShader = s.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth *= ' + T.haze.toFixed(2) + ';\n#endif'); if (sh.vertexShader === s) SW.errors.push('finds: haze patch did not apply'); };
    m.customProgramCacheKey = () => 'sw-landmark-1'; return m;
  }
  function init() {
    stamps.forEach((q) => { const B = Builder(); q[2](B, q[1]); q[0].stamp = B; });
    m4 = new THREE.Matrix4(); qt = new THREE.Quaternion(); eu = new THREE.Euler(0, 0, 0, 'YXZ'); v3 = new THREE.Vector3(); sc = new THREE.Vector3(T.size, T.size, T.size); view = new THREE.Frustum(); viewM = new THREE.Matrix4(); ball = new THREE.Sphere();
    // every landmark in one mesh, one after the other; the stretch of them that is in view is what is drawn
    const B = Builder(); marks = [];
    DISTRICTS.forEach((d) => { if (!d.mark) return; const m = d.mark, a = B.i.length, k = B.count; m.shape(B, SW.low); for (let i = k; i < B.count; i++) { B.p[i * 3] += m.x; B.p[i * 3 + 2] += m.z; } marks.push({ x: m.x, z: m.z, h: m.h, a: a, b: B.i.length, tris: (B.i.length - a) / 3 }); });
    F.towers = new THREE.Mesh(geometry(B), farMaterial()); F.towers.name = 'sw-landmarks'; F.towers.matrixAutoUpdate = false; F.towers.frustumCulled = false; F.towers.castShadow = F.towers.receiveShadow = !SW.low; SW.R.scene.add(F.towers); F.marksDrawn = marks;
    const K = Builder(); suitcase(K); mesh = F.mesh = new THREE.InstancedMesh(geometry(K), SW.R.vc, F.count); mesh.name = 'sw-cases'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = !SW.low; mesh.count = 0; mesh.visible = false; SW.R.scene.add(mesh);
    panel();
  }
  function frame() {
    const E = SW.R.camera, c = E.position; E.updateMatrixWorld(); view.setFromProjectionMatrix(viewM.multiplyMatrices(E.projectionMatrix, E.matrixWorldInverse));
    let a = -1, b = 0; for (let i = 0; i < marks.length; i++) { const m = marks[i]; ball.center.set(m.x, m.h / 2, m.z); ball.radius = m.h / 2 + 3; if (!view.intersectsSphere(ball)) continue; if (a < 0) a = m.a; b = m.b; }
    F.towers.visible = a >= 0; if (a >= 0) F.towers.geometry.setDrawRange(a, b - a);
    let n = 0; const calm = SW.settings.reduceMotion;
    for (let i = 0; i < DISTRICTS.length; i++) {
      const d = DISTRICTS[i], g = S.got[d.id];
      for (let k = 0; k < d.cases.length; k++) {
        const q = d.cases[k]; if (SW.dist2(q.x, q.z, c.x, c.z) > T.see * T.see || g.indexOf(k + 1) >= 0) continue; ball.center.set(q.x, 0.4, q.z); ball.radius = 0.8; if (!view.intersectsSphere(ball)) continue;
        const t = (SW.time + k * 0.7) % T.shakeT, w = calm || t > T.shakeFor ? 0 : Math.sin(t * 38) * T.shake * (1 - t / T.shakeFor);      // something inside is in a hurry to be found
        eu.set(0, q.yaw, w); qt.setFromEuler(eu); v3.set(q.x, 0.04 + Math.abs(w) * 0.35, q.z); m4.compose(v3, qt, sc); mesh.setMatrixAt(n++, m4);
      }
    }
    mesh.visible = n > 0; mesh.count = n; if (n) mesh.instanceMatrix.needsUpdate = true;
    const open = !!(SW.hud && SW.hud.mapOpen && SW.hud.mapOpen()); if (side && (open && !wasMap || (open && dirty))) fill(); wasMap = open;
  }
  function step(dt) {
    const P = SW.player; if (!P || !P.pos || (look -= dt) > 0) return; look = 0.1;
    if (SW.vehicles) for (const v of SW.vehicles.list) if (v.up && v.air && v.sim !== 'full') { v.air = null; v.up = 0; v.tilt = 0; }      // taken off full physics in mid air
    for (let i = 0; i < DISTRICTS.length; i++) {
      const d = DISTRICTS[i], m = d.mark;
      if (m && !S.met[d.id] && SW.dist2(P.pos.x, P.pos.z, m.x, m.z) < T.meet * T.meet && !(SW.mission && SW.mission.active) && !(SW.heat && SW.heat.level > 0)) { S.met[d.id] = 1; SW.store(); if (SW.hud) { SW.hud.banner(m.name, m.line, 5); } }
      if (P.mode !== 'foot') continue; const g = S.got[d.id];
      for (let k = 0; k < d.cases.length; k++) if (g.indexOf(k + 1) < 0 && SW.dist2(P.pos.x, P.pos.z, d.cases[k].x, d.cases[k].z) < T.reach * T.reach) found(d, k + 1);
    }
  }
  SW.system({ name: 'finds', order: 82, init: init, reset: () => { look = 0; }, step: step, frame: frame });
})();
