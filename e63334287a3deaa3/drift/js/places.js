/*
 * Slide Squad: the six places, as numbers only (the look of each is in world.js). See buildEnv in core.js for the format.
 * goals: points for bronze, silver and gold in a two-minute run; chain: one banked chain; clips: markers hit in one run.
 */
(function (root) {
  'use strict';
  const DR = root.DR, { lerp } = DR, L = [];
  const box = (t, x, z, w, d, a, o) => Object.assign({ t, x, z, w, d, a: a || 0 }, o), cyl = (t, x, z, r, o) => Object.assign({ t, x, z, r }, o);

  // ---- 1. an empty superstore car park on a bright morning: where you learn
  L.push({
    id: 'lot', pts2: 0.84, n: 'Overflow Lot', tag: 'Wide open tarmac. Learn the slide here.', open: true, box: [-104, 104, -72, 72], hw: 7, mu: 1, start: 4, clipK: 0.022, goals: [6000, 22000, 55000], chain: 12000, clips: 12,
    pts: [[0, 0], [24, 20], [52, 27], [78, 12], [78, -12], [52, -27], [24, -20], [0, 0], [-24, 20], [-52, 27], [-78, 12], [-78, -12], [-52, -27], [-24, -20]],
    solids: [cyl('tyres', 52, 0, 2.4), cyl('tyres', -52, 0, 2.4), cyl('lamp', 0, 34, 0.7), cyl('lamp', 0, -34, 0.7), cyl('lamp', 95, 38, 0.7), cyl('lamp', -95, 38, 0.7), cyl('lamp', 95, -38, 0.7), cyl('lamp', -95, -38, 0.7),
      box('island', -50, 53, 44, 4), box('island', 50, 53, 44, 4), box('island', -50, -53, 44, 4), box('island', 50, -53, 44, 4), box('trolleys', 0, 60, 9, 4), box('trolleys', 0, -60, 9, 4)]
  });

  // ---- 2. a container dock at sundown
  const cont = (x, z, nx, nz, a, h, s) => box('cont', x, z, nx * 12.4, nz * 2.7, a, { nx, nz, h, s });
  L.push({
    id: 'dock', pts2: 0.89, n: 'Rustwater Dock', tag: 'Tight lanes between the containers. Kiss the steel, don\'t hug it.', open: true, box: [-136, 136, -84, 84], hw: 6.5, mu: 0.98, start: 8, clipK: 0.02, goals: [8000, 28000, 65000], chain: 14000, clips: 12,
    pts: [[-60, -68], [-10, -69], [50, -68], [100, -64], [121, -40], [112, -12], [84, 0], [52, 4], [38, 24], [54, 43], [90, 41], [114, 46], [118, 64], [96, 73], [40, 72], [-4, 66], [-24, 44], [-22, 12], [-40, -8], [-66, 2], [-74, 30], [-92, 52], [-118, 40], [-121, 0], [-116, -46], [-96, -66]],
    solids: [cont(56, -34, 5, 5, 0, 3, 1), cont(-4, -36, 4, 5, 0, 2, 2), cont(-72, -36, 4, 5, 0, 3, 3), cont(8, 30, 2, 9, 0, 3, 4), cont(76, 24, 3, 5, 0, 2, 5), cont(-48, 36, 2, 9, 0, 3, 6), cont(-96, 14, 2, 7, 0, 2, 7), cont(66, 59, 3, 2, 0, 1, 8), cont(-70, 72, 5, 3, 0, 2, 9),
      cyl('crane', 128, -76, 1.6), cyl('crane', 128, 76, 1.6), cyl('crane', 20, 78.5, 1.4), cyl('crane', -20, 78.5, 1.4), cyl('bollard', 86, -20, 0.7), cyl('bollard', 24, 6, 0.7), cyl('bollard', -56, 14, 0.7), box('forklift', -2, 6, 3, 1.8, 0.6)]
  });

  // ---- 3. a purpose-built drift circuit in the afternoon, stands and all
  L.push({
    id: 'ring', pts2: 0.95, n: 'Kettle Ring', tag: 'A proper drift circuit: wide, smooth and every corner links to the next.', hw: 7.5, verge: 7, mu: 1.03, start: 30, clipK: 0.013, goals: [8000, 28000, 65000], chain: 16000, clips: 12,
    pts: [[-40, -92, 0], [20, -94, 0], [78, -90, 0], [122, -72, 1], [134, -32, 3], [112, 0, 4], [72, 4, 4], [44, -14, 3.5], [10, -34, 3], [-24, -20, 3], [-26, 14, 4], [6, 32, 5], [52, 40, 6], [92, 58, 6], [92, 94, 5], [54, 110, 4], [4, 100, 3], [-44, 82, 2.5], [-78, 52, 2], [-78, 14, 1.5], [-98, -18, 1], [-126, -44, 0.5], [-116, -80, 0], [-84, -92, 0]]
  });

  // ---- 4. a mountain road at night, up the hairpins and down the far side
  L.push({
    id: 'pass', pts2: 0.94, n: 'Owl Pass', tag: 'Hairpins, guard rails and a long way down. Lights on.', hw: 5.6, verge: 1.3, mu: 1, start: 24, clipK: 0.02, goals: [7000, 25000, 60000], chain: 14000, clips: 11, night: true,
    pts: [[-150, -96, 0.0], [-96, -104, 0.6], [-40, -92, 1.9], [16, -100, 3.2], [72, -94, 5.1], [106, -72, 6.4], [92, -44, 8.0], [48, -42, 9.6], [2, -50, 11.5], [-44, -38, 13.4], [-56, -10, 15.0], [-28, 8, 16.3], [18, 0, 17.9], [66, 6, 19.8], [92, 28, 21.4], [70, 52, 22.7], [24, 48, 23.7], [-22, 56, 24.3], [-62, 48, 23.7], [-98, 62, 21.8], [-136, 56, 19.2], [-158, 30, 16.0], [-142, 4, 12.8], [-116, -14, 9.9], [-124, -42, 6.4], [-160, -52, 3.2], [-176, -76, 1.0]]
  });

  // ---- 5. four corners of a wet city at night, with a roundabout in the middle
  const B = (x, z, w, d, h, s) => box('tower', x, z, w, d, 0, { h, s });
  L.push({
    id: 'city', n: 'Neon Nine', tag: 'Nine wet blocks and a roundabout, signs on, nobody about.', open: true, box: [-104, 104, -104, 104], hw: 6.5, mu: 0.93, pts2: 1.17, start: 6, clipK: 0.024, goals: [8000, 28000, 65000], chain: 14000, clips: 13, night: true,
    pts: [[-40, -95], [0, -95], [40, -94], [84, -88], [95, -50], [84, -34], [52, -32], [34, -24], [24, -2], [32, 24], [54, 32], [84, 36], [95, 62], [82, 92], [40, 95], [32, 72], [31, 44], [18, 24], [-6, 24], [-26, 30], [-32, 56], [-36, 88], [-66, 95], [-94, 82], [-95, 40], [-86, 32], [-52, 32], [-32, 20], [-26, -6], [-34, -28], [-62, -33], [-90, -40], [-95, -70], [-82, -93]],
    solids: [B(-63, -63, 40, 40, 46, 1), B(0, -63, 40, 40, 30, 2), B(63, -63, 40, 40, 58, 3), B(-63, 0, 40, 40, 34, 4), B(63, 0, 40, 40, 40, 5), B(-63, 63, 40, 40, 62, 6), B(0, 63, 40, 40, 36, 7), B(63, 63, 40, 40, 28, 8), cyl('fountain', 0, 0, 8)]
  });

  // ---- 6. a frozen lake under a low sun: everything is a slide
  L.push({
    id: 'lake', n: 'Glass Lake', tag: 'Ice. Half the grip, twice the slide. Think a corner ahead.', open: true, rim: (a) => 132 + 7 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 5 + 2.2), hw: 6.4, mu: 0.44, pts2: 1.55, start: 6, clipK: 0.011, goals: [6000, 20000, 50000], chain: 14000, clips: 5,
    pts: [[-20, -92], [40, -88], [84, -54], [88, -4], [56, 28], [14, 12], [-18, -26], [-58, -30], [-88, 2], [-74, 50], [-30, 62], [8, 58], [38, 70], [44, 90], [14, 106], [-28, 98], [-84, 72], [-106, 16], [-98, -46], [-68, -82]],
    solids: [cyl('rock', 40, -26, 7), cyl('rock', -46, 14, 6), cyl('hut', 0, -58, 4), cyl('rock', 96, 52, 6), cyl('rock', -14, 80, 3.4), cyl('rock', 70, 60, 3)]
  });

  DR.PLACES.push(...L);
  DR.placeOf = (id) => L.find((p) => p.id === id) || L[0];
  const cache = {}; DR.envOf = (id) => cache[id] || (cache[id] = DR.buildEnv(DR.placeOf(id)));

  /* ---------- race circuits ----------
   * The road places race on their own road. A yard gets a circuit of its own, wider and with longer straights than the
   * drift loop, fenced both sides with barriers that only stand there in a race. Given as corners [x, z, radius], which
   * bend() turns into points; start: metres round the loop to the line. DR.raceOf(id) is that place ready to race on. */
  function bend(C) {
    const n = C.length, out = [], A = C.map((q, i) => {
      const p = C[(i + n - 1) % n], r = C[(i + 1) % n], la = Math.hypot(q[0] - p[0], q[1] - p[1]), lb = Math.hypot(r[0] - q[0], r[1] - q[1]), ax = (q[0] - p[0]) / la, az = (q[1] - p[1]) / la, bx = (r[0] - q[0]) / lb, bz = (r[1] - q[1]) / lb;
      const g = Math.atan2(ax * bz - az * bx, ax * bx + az * bz), t = q[2] * Math.tan(Math.abs(g) / 2), k = Math.sign(g) * q[2], x0 = q[0] - ax * t, z0 = q[1] - az * t, cx = x0 - az * k, cz = z0 + ax * k, m = Math.max(2, Math.ceil(Math.abs(g) * q[2] / 8)), arc = [];
      for (let j = 0; j <= m; j++) { const a = g * j / m, vx = x0 - cx, vz = z0 - cz; arc.push([cx + vx * Math.cos(a) - vz * Math.sin(a), cz + vx * Math.sin(a) + vz * Math.cos(a)]); } return arc;
    });
    A.forEach((a, i) => { const b = A[(i + 1) % n][0], e = a[a.length - 1], m = Math.floor(Math.hypot(b[0] - e[0], b[1] - e[1]) / 8); out.push(...a); for (let k = 1; k < m; k++) out.push([lerp(e[0], b[0], k / m), lerp(e[1], b[1], k / m)]); });
    return out;
  }
  const RACE = {
    lot: { laps: 6, hw: 6.8, start: 72, pts: bend([[-84, -42, 22], [84, -42, 24], [84, 42, 22], [26, 42, 22], [0, 4, 20], [-26, 4, 14], [-50, 22, 14], [-84, 42, 18]]) },
    dock: { laps: 3, hw: 6, start: 84, pts: bend([[-124, -68, 24], [122, -68, 24], [122, 2, 18], [36, 2, 18], [36, 44, 18], [118, 44, 10], [118, 72, 10], [34, 70.4, 14], [-20, 70.4, 16], [-20, 2, 14], [-70, 6, 14], [-70, 53, 14], [-124, 53, 14]]) },
    ring: { laps: 3 }, pass: { laps: 3 },
    city: { laps: 4, hw: 7, start: 76, pts: bend([[-94, -94, 18], [94, -94, 18], [94, -32, 17], [34, -32, 17], [14, 14, 20], [-14, 26, 18], [-32, 40, 18], [-32, 94, 18], [-94, 94, 18]]) },
    lake: { laps: 4, hw: 8.5, start: 88, pts: bend([[-50, -98, 50], [60, -98, 50], [108, -20, 40], [70, 30, 30], [14, 20, 30], [12, 114, 40], [-78, 82, 46], [-112, -20, 60]]) }
  };
  const races = {}; DR.raceOf = (id) => {
    const p = DR.placeOf(id); if (races[p.id]) return races[p.id];
    const q = RACE[p.id], E = DR.buildEnv(Object.assign({}, p, { pts2: 1, clips: false }, q.pts ? { open: false, verge: 3, solids: [], fence: { box: p.box, rim: p.rim, solids: p.solids } } : {}, q)), s0 = E.def.start;
    E.laps = q.laps; E.fence = !!q.pts; E.s0 = s0;
    const spot = (s, l) => { const o = E.at(s, l, {}); o.s = ((s % E.len) + E.len) % E.len; return o; };
    E.gates = [0, 1, 2, 3].map((k) => Object.assign(spot(s0 + E.len * k / 4, 0), { n: k }));                              // 0 is the start and finish line
    E.grid = [0, 1, 2, 3, 4, 5].map((k) => spot(s0 - 6 - k * 6, (k % 2 ? -1 : 1) * Math.min(2.6, E.W[0] - 3)));           // 0 is pole
    // boards on the outside of the sharp bends, pointing the way round
    E.arrows = []; for (let i = 0, last = -99; i < E.n; i++) { const k = E.K[i]; if (Math.abs(k) < 0.028 || (i - last) * E.ds < 9) continue; last = i; const sg = k > 0 ? -1 : 1, o = spot(i * E.ds, sg * ((sg > 0 ? E.VL : E.VR)[i] + 0.5)); o.turn = k > 0 ? 1 : -1; E.arrows.push(o); }
    return races[p.id] = E;
  };
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
