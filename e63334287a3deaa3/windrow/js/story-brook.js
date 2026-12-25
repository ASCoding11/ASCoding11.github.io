/* Leaf Sweep: the story 'brook', Millbrook. An old mill's water garden that opens again at the weekend, its brook and
   ponds choked with leaves. Four areas, each opened from the last: the Mill Yard (cobbles, the mill race in a stone
   channel and the water wheel: the start, where the water first carries leaves away for you), Willow Bank (a lawn with
   the brook winding under weeping willows, a footbridge and stepping stones; its net is choked when you get there), the
   Lily Ponds (two still ponds joined by a cut: nothing moves until the sluice by the lower pond is opened, then the
   whole pond drifts to its net) and The Weir (the big lawn where the tailrace from the mill and the sluice stream meet
   in a pool, with the big net in front of the weir: the finale).
   Moving water is this story's conveyor. Every area's water runs into its own net (a `kind: 'net'` chute); a net holds
   so much (more with the Deeper nets upgrade), then blocks, and the leaves raft up behind it until it is emptied at its
   posts for acorns. The currents are worked out here on the grid: channels follow smoothed centre lines (faster in the
   middle, nudged off the banks), ponds drain along the shortest way through the water to their net. The story's own
   tool is a long-handled net (fish leaves off the water from the bank, or push them into the current).
   Everything is drawn in code: the water is one mesh with one shader (ripples that run with the current, sky
   reflections, foam), the willows hang swaying strands, the wheel turns with the race and stalls when its net is full.
   This file only defines the plan and its Spanish (see the story notes). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};

  /* ---------- the place ---------- */
  var COBBLE = 0, LAWN = 1, FLAG = 2, WATER = 3, GRAVEL = 4, BOARD = 5;
  var MY = 0, WB = 1, LP = 2, WEIR = 3;

  /* The water. Channels are centre lines (smoothed, then cut into 0.2 m steps) with a width and a speed (m/s in the
     middle); ponds are wobbly ellipses [cx, cz, rx, rz]. kind 1: still until the sluice is opened. Order matters: the
     head of a channel marked `head` (its first 1.2 m) wins over a pond, ponds win over other channels. */
  var BODIES = [
    { id: 'pool', ai: WEIR, pond: [15.7, 8.0, 2.4, 2.05], s: 0.4, kind: 0, y: 0.013, seed: 3, natural: 1 },
    { id: 'river', ai: WEIR, w: 2.2, s: 0.46, kind: 0, y: 0.010, natural: 1, pts: [[-2.4, 9.3], [-0.2, 9.5], [2.0, 9.4], [4.0, 8.7], [6.0, 8.2], [8.0, 8.1], [10.0, 8.6], [12.0, 8.5], [14.2, 8.1]] },
    { id: 'trib', ai: WEIR, w: 1.2, s: 0.42, kind: 1, y: 0.008, natural: 1, pts: [[12.8, -0.1], [12.8, 1.6], [12.5, 3.4], [12.7, 5.2], [13.2, 6.5], [14.2, 7.3]] },
    { id: 'pondL', ai: LP, pond: [12.0, -7.0, 4.0, 2.9], s: 0.36, kind: 1, y: 0.013, seed: 5, lily: 1 },
    { id: 'pondU', ai: LP, pond: [3.0, -9.4, 3.3, 2.5], s: 0.36, kind: 1, y: 0.013, seed: 7, lily: 1 },
    { id: 'cut', ai: LP, w: 1.2, s: 0.36, kind: 1, head: 1, y: 0.010, stone: 1, pts: [[5.4, -8.95], [6.4, -8.55], [7.4, -8.0], [8.8, -7.3]] },
    { id: 'sluice', ai: LP, w: 1.2, s: 0.5, kind: 1, head: 1, y: 0.010, stone: 1, pts: [[12.8, -5.0], [12.8, -3.0], [12.8, 0.1]] },
    { id: 'brook', ai: WB, w: 1.8, s: 0.42, kind: 0, y: 0.010, natural: 1, pts: [[-6.0, -14.4], [-6.0, -12.6], [-6.6, -11.0], [-8.0, -9.7], [-9.8, -9.1], [-12.2, -8.9], [-14.2, -7.8], [-14.9, -6.4], [-14.3, -4.9], [-13.9, -3.6], [-14.6, -2.5], [-15.0, -1.6], [-15.0, 0.1]] },
    { id: 'race', ai: MY, w: 1.6, s: 0.56, kind: 0, y: 0.010, stone: 1, pts: [[-15.0, -0.1], [-15.0, 1.6], [-14.7, 2.9], [-13.6, 3.6], [-11.6, 3.6], [-10.2, 3.9], [-9.1, 4.8], [-8.8, 5.8], [-8.8, 9.6], [-8.3, 10.3], [-7.4, 10.4]] }
  ];
  // water beyond the weir, for the eye only (outside the grid)
  var OUTFLOW = { id: 'out', w: 2.6, s: 0.6, kind: 0, y: 0.004, natural: 1, pts: [[17.9, 8.0], [21.0, 8.3], [25.0, 9.5], [31.0, 12.0], [40.0, 14.0]] };
  // where the water froths: [x, z, radius, strength, needs the sluice open]
  var FOAM = [[-15.0, 0.4, 1.2, 0.6, 0], [-8.8, 9.0, 2.0, 1.0, 0], [-6.0, -13.7, 1.2, 0.5, 0], [-1.9, 9.3, 1.8, 0.9, 0], [17.6, 8.0, 1.7, 1.0, 0],
    [19.6, 8.2, 2.6, 0.8, 0], [12.8, -3.4, 1.4, 0.9, 1], [1.6, -10.6, 0.9, 0.3, 0], [6.9, -8.4, 0.8, 0.3, 1], [12.8, -0.4, 1.0, 0.4, 1], [12.8, 0.4, 1.0, 0.5, 1]];
  /* The nets: one an area, at the end of its water. capU: how much it holds, in sack units (so the same at every
     quality); the panel is drawn at its downstream edge. */
  var NETS = [
    { area: MY, x: -8.8, z: 6.6, half: 0.8, axis: 'x', capU: 45, reach: 2.8, name: 'Mill net', panel: [-9.75, 7.35, -7.95, 7.35] },
    { area: WB, x: -15.0, z: -1.15, half: 0.9, axis: 'x', capU: 40, reach: 2.8, name: 'Brook net', panel: [-16.0, -0.33, -14.0, -0.33] },
    { area: LP, x: 12.8, z: -1.05, half: 0.8, axis: 'x', capU: 110, reach: 2.8, name: 'Pond net', panel: [12.0, -0.33, 13.6, -0.33] },
    { area: WEIR, x: 16.5, z: 8.0, half: 1.25, axis: 'z', capU: 140, reach: 3.4, name: 'Weir net', panel: [17.62, 6.5, 17.62, 9.5] }
  ];
  // weeping willows [x, z, size] (drawn here; the trunks are solid)
  var WILLOWS = [[-17.4, 6.4, 1.0], [-8.6, -6.2, 1.15], [-17.2, -9.4, 1.05], [-9.4, -3.4, 0.85], [7.6, -12.3, 0.95], [17.0, -10.6, 0.9], [1.2, 5.0, 1.1], [10.6, 11.9, 1.0]];
  // mossy rocks on the banks [x, z, r] (any that would sit in the water are left out)
  var ROCKS = [[-16.1, 1.2, 0.35], [-10.3, 5.5, 0.3], [-14.2, 5.2, 0.28], [-6.9, -13.0, 0.4], [-7.6, -11.6, 0.3], [-13.0, -10.0, 0.35], [-16.0, -7.3, 0.3], [-12.8, -4.6, 0.28],
    [7.2, -11.2, 0.4], [-0.7, -8.6, 0.38], [9.4, -4.5, 0.32], [0.3, 11.0, 0.4], [6.9, 9.8, 0.3], [13.9, 5.0, 0.35], [11.0, 7.1, 0.3], [14.6, 10.7, 0.32]];
  /* Ways over the water: the player may stand on their water cells, leaves float on underneath. kind: 'bridge' (timber,
     arched), 'slab' (one flat stone), 'stones' (stepping stones), 'walk' (the planks by the sluice). */
  var WALKS = [
    { x0: -13.0, x1: -11.75, z0: 2.3, z1: 4.9, kind: 'slab', along: 'z' },
    { x0: -11.5, x1: -10.25, z0: -10.5, z1: -7.5, kind: 'bridge', along: 'z' },
    { x0: -16.0, x1: -13.2, z0: -6.25, z1: -5.0, kind: 'stones', along: 'x' },
    { x0: 6.5, x1: 7.75, z0: -9.6, z1: -6.8, kind: 'bridge', along: 'z' },
    { x0: 11.5, x1: 14.25, z0: -3.5, z1: -2.25, kind: 'walk', along: 'x' },
    { x0: 2.5, x1: 3.75, z0: 7.1, z1: 10.9, kind: 'bridge', along: 'z' },
    { x0: 8.5, x1: 9.75, z0: 6.6, z1: 10.0, kind: 'stones', along: 'z' },
    { x0: 11.5, x1: 14.0, z0: 2.0, z1: 3.25, kind: 'bridge', along: 'x' }
  ];
  var LANTERNS = [[-13.6, 5.4], [-12.1, -11.1], [11.0, -2.0], [2.0, 6.6], [14.4, 10.9], [-3.2, -0.9]];
  var RAFT = 6, RAFT_MAX = 14;   // leaves a cell before floating leaves queue behind it (a raft, not a tower): behind a stopped crowd, and behind any
  var LOOKS = [
    null,
    { exposure: 0.98, sun: { pos: [-38, 17, 28], color: '#ffc27a', intensity: 1.0 }, hemi: { sky: '#d2cbb8', ground: '#8a7a50', intensity: 0.58 }, fog: { color: '#ead2a2' },
      sky: { stops: [[0, '#3f689f'], [0.26, '#7b9cc0'], [0.4, '#c9c3b0'], [0.47, '#efd3a2'], [0.5, '#ead2a2'], [1, '#ead2a2']], clouds: 9, cloud: 'rgba(255,238,210,.5)' } },
    { exposure: 0.9, sun: { pos: [-40, 9, 20], color: '#ff9a5a', intensity: 0.85 }, hemi: { sky: '#b4b0cc', ground: '#76664a', intensity: 0.55 }, fog: { color: '#dcb48c', near: 34, far: 170 },
      sky: { stops: [[0, '#39457c'], [0.24, '#6c6a99'], [0.38, '#bf8f92'], [0.46, '#f0aa78'], [0.5, '#dcb48c'], [1, '#dcb48c']], clouds: 8, cloud: 'rgba(255,214,186,.5)' } }
  ];

  /* ---------- grid data worked out in solids() ---------- */
  var GW = 0, GH = 0, X0 = 0, Z0 = 0, CELL = 0.25;
  var WAT = null, BX = null, BZ = null, KIND1 = null, DT = null, DISTF = null, OPEN_M2 = null, WCELLS = [], FLOWC = [];
  var TRACE = null, DN = null;   // DN: distance through the water to the area's net, in cells
  var built = false;

  function cellOf(x, z) { var i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return (i < 0 || j < 0 || i >= GW || j >= GH) ? -1 : i + j * GW; }
  function cx(c) { return X0 + (c % GW + 0.5) * CELL; }
  function cz(c) { return Z0 + (((c / GW) | 0) + 0.5) * CELL; }
  function inNet(k, x, z) { var n = NETS[k]; return Math.abs(x - n.x) < n.half && Math.abs(z - n.z) < n.half; }
  function netOfArea(ai) { for (var k = 0; k < NETS.length; k++) if (NETS[k].area === ai) return k; return -1; }

  /* ---------- centre lines ---------- */
  function chaikin(pts, n) {
    for (var it = 0; it < n; it++) {
      var out = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  }
  function resample(pts, step) {
    var out = [[pts[0][0], pts[0][1]]], carry = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = step - carry;
      if (L < 1e-6) continue;
      while (t <= L) { out.push([a[0] + dx * t / L, a[1] + dz * t / L]); t += step; }
      carry = L - (t - step);
    }
    var last = pts[pts.length - 1], lp = out[out.length - 1];
    if (Math.hypot(last[0] - lp[0], last[1] - lp[1]) > step * 0.35) out.push([last[0], last[1]]); else out[out.length - 1] = [last[0], last[1]];
    return out;
  }
  function prep(b) {
    if (b.P || b.pond) { if (b.pond && b.ph1 == null) { var r = WR.rng(b.seed * 131 + 7); b.ph1 = r() * 6.283; b.ph2 = r() * 6.283; } return; }
    var P = resample(chaikin(b.pts, 3), 0.2), n = P.length, T = [], S = [0], i;
    for (i = 0; i < n; i++) { var a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; T.push([dx / l, dz / l]); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    b.P = P; b.T = T; b.S = S;
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    b.box = [x0 - b.w, x1 + b.w, z0 - b.w, z1 + b.w];
  }
  // the nearest point of a centre line: [distance, sideways offset (+ = left of the flow), tangent x, tangent z, distance along]
  var NR = [0, 0, 0, 0, 0];
  function near(b, x, z) {
    var P = b.P, best = 1e18, bi = 0, bt = 0, i;
    for (i = 0; i < P.length - 1; i++) {
      var ax = P[i][0], az = P[i][1], ex = P[i + 1][0] - ax, ez = P[i + 1][1] - az, l2 = ex * ex + ez * ez || 1e-9, t = ((x - ax) * ex + (z - az) * ez) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t; var qx = ax + ex * t - x, qz = az + ez * t - z, d2 = qx * qx + qz * qz;
      if (d2 < best) { best = d2; bi = i; bt = t; }
    }
    var T0 = b.T[bi], T1 = b.T[bi + 1], tx = T0[0] + (T1[0] - T0[0]) * bt, tz = T0[1] + (T1[1] - T0[1]) * bt, tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    var px = P[bi][0] + (P[bi + 1][0] - P[bi][0]) * bt, pz = P[bi][1] + (P[bi + 1][1] - P[bi][1]) * bt;
    NR[0] = Math.sqrt(best); NR[1] = (x - px) * -tz + (z - pz) * tx; NR[2] = tx; NR[3] = tz; NR[4] = b.S[bi] + (b.S[bi + 1] - b.S[bi]) * bt;
    return NR;
  }
  function pondR(b, th) { return 1 + 0.05 * Math.sin(3 * th + b.ph1) + 0.035 * Math.sin(5 * th + b.ph2); }
  function inPond(b, x, z) { var P = b.pond, ex = (x - P[0]) / P[2], ez = (z - P[1]) / P[3]; return Math.hypot(ex, ez) <= pondR(b, Math.atan2(ez, ex)); }

  /* ---------- painting the water into the grid (from solids) ---------- */
  function paintWater(G, rocksOut) {
    GW = G.GW; GH = G.GH; X0 = G.X0; Z0 = G.Z0; CELL = G.CELL;
    var n = GW * GH, k, c;
    WAT = new Uint8Array(n); BX = new Float32Array(n); BZ = new Float32Array(n); KIND1 = new Uint8Array(n);
    BODIES.forEach(prep);
    function claim(b, bi, headOnly) {
      var bb = b.pond ? [b.pond[0] - b.pond[2] * 1.2, b.pond[0] + b.pond[2] * 1.2, b.pond[1] - b.pond[3] * 1.2, b.pond[1] + b.pond[3] * 1.2] : b.box;
      var i0 = Math.max(0, Math.floor((bb[0] - X0) / CELL)), i1 = Math.min(GW - 1, Math.floor((bb[1] - X0) / CELL)), j0 = Math.max(0, Math.floor((bb[2] - Z0) / CELL)), j1 = Math.min(GH - 1, Math.floor((bb[3] - Z0) / CELL));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
        var c2 = i + j * GW, x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
        if (WAT[c2] || G.solid[c2] || G.areaOf[c2] !== b.ai) continue;
        if (b.pond) { if (inPond(b, x, z)) WAT[c2] = bi + 1; continue; }
        var r = near(b, x, z); if (r[0] > b.w / 2) continue; if (headOnly && r[4] > 1.2) continue;
        WAT[c2] = bi + 1; var u = Math.max(-1, Math.min(1, r[1] / (b.w / 2))), sp = b.s * (1 - 0.35 * u * u), kk = 0.12 * b.s;
        BX[c2] = r[2] * sp + r[3] * u * kk; BZ[c2] = r[3] * sp - r[2] * u * kk;
      }
    }
    BODIES.forEach(function (b, bi) { if (b.head) claim(b, bi, true); });
    BODIES.forEach(function (b, bi) { if (b.pond) claim(b, bi); });
    BODIES.forEach(function (b, bi) { if (!b.pond) claim(b, bi); });
    // rocks only where they stay clear of the water
    ROCKS.forEach(function (r) {
      var cells = WR.discCells(r[0], r[1], r[2] + 0.13), ok = true;
      for (var q = 0; q < cells.length; q++) if (WAT[cells[q]]) ok = false;
      if (ok) { G.bothDisc(r[0], r[1], r[2]); rocksOut.push(r); }
    });
    for (c = 0; c < n; c++) {
      if (!WAT[c]) continue;
      var b = BODIES[WAT[c] - 1]; if (b.kind === 1) KIND1[c] = 1;
      G.pblock[c] = 1; G.gtype[c] = WATER;
    }
    pondFields(G); bankFix();
    WCELLS = []; for (c = 0; c < n; c++) if (WAT[c]) WCELLS.push(c);
    // moving water as it is before the sluice is opened (onLeaves sets it from the save)
    for (k = 0; k < WCELLS.length; k++) { c = WCELLS[k]; if (KIND1[c]) continue; G.flow[c] = 1; G.curX[c] = BX[c]; G.curZ[c] = BZ[c]; }
    // ways over the water
    WALKS.forEach(function (w) {
      var cells = WR.rectCells(w.x0, w.x1, w.z0, w.z1);
      for (var q = 0; q < cells.length; q++) { var c3 = cells[q]; if (!WAT[c3]) continue; G.pblock[c3] = 0; if (w.kind === 'bridge' || w.kind === 'walk') G.gtype[c3] = BOARD; }
    });
    distWater();
  }
  /* Ponds drain along the shortest way through the water to their area's net: a distance over the water cells from the
     net (8 neighbours, never cutting a bank corner), then each pond cell flows down it, smoothed. */
  function pondFields(G) {
    var n = GW * GH, D = DN = new Float64Array(n).fill(1e9), hp = [], c, k;
    function push(d, c2) { hp.push([d, c2]); var i = hp.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; var t = hp[p]; hp[p] = hp[i]; hp[i] = t; i = p; } }
    function pop() { var top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; var i = 0; for (;;) { var l = i * 2 + 1, r = l + 1, m = i; if (l < hp.length && hp[l][0] < hp[m][0]) m = l; if (r < hp.length && hp[r][0] < hp[m][0]) m = r; if (m === i) break; var t = hp[m]; hp[m] = hp[i]; hp[i] = t; i = m; } } return top; }
    for (c = 0; c < n; c++) if (WAT[c]) { var ai = G.areaOf[c], nk = netOfArea(ai); if (nk >= 0 && inNet(nk, cx(c), cz(c))) { D[c] = 0; push(0, c); } }
    var DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
    while (hp.length) {
      var top = pop(), d = top[0]; c = top[1]; if (d > D[c]) continue;
      var i0 = c % GW, j0 = (c / GW) | 0;
      for (k = 0; k < 8; k++) {
        var ni = i0 + DI[k], nj = j0 + DJ[k]; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        var e = ni + nj * GW; if (!WAT[e] || G.areaOf[e] !== G.areaOf[c]) continue;
        if (k >= 4 && (!WAT[i0 + DI[k] + j0 * GW] || !WAT[i0 + (j0 + DJ[k]) * GW])) continue;
        var nd = d + (k >= 4 ? 1.4142 : 1); if (nd < D[e]) { D[e] = nd; push(nd, e); }
      }
    }
    // raw directions: down the distance (steepest neighbour, blended with the gradient)
    var RX = new Float32Array(n), RZ = new Float32Array(n), SX = new Float32Array(n), SZ = new Float32Array(n);
    for (c = 0; c < n; c++) {
      if (!WAT[c] || !BODIES[WAT[c] - 1].pond || D[c] >= 1e9) continue;
      var i1 = c % GW, j1 = (c / GW) | 0, best = D[c], bx = 0, bz = 0;
      for (k = 0; k < 8; k++) {
        var mi = i1 + DI[k], mj = j1 + DJ[k]; if (mi < 0 || mj < 0 || mi >= GW || mj >= GH) continue;
        var f = mi + mj * GW; if (!WAT[f] || D[f] >= best) continue;
        if (k >= 4 && (!WAT[i1 + DI[k] + j1 * GW] || !WAT[i1 + (j1 + DJ[k]) * GW])) continue;
        best = D[f]; bx = DI[k]; bz = DJ[k];
      }
      var bl = Math.hypot(bx, bz) || 1; SX[c] = bx / bl; SZ[c] = bz / bl;
      var dl = WAT[c - 1] && D[c - 1] < 1e9, dr = WAT[c + 1] && D[c + 1] < 1e9, du = WAT[c - GW] && D[c - GW] < 1e9, dd = WAT[c + GW] && D[c + GW] < 1e9;
      var gx = dl && dr ? (D[c + 1] - D[c - 1]) / 2 : dr ? D[c + 1] - D[c] : dl ? D[c] - D[c - 1] : 0;
      var gz = du && dd ? (D[c + GW] - D[c - GW]) / 2 : dd ? D[c + GW] - D[c] : du ? D[c] - D[c - GW] : 0;
      var gl = Math.hypot(gx, gz) || 1; RX[c] = -gx / gl * 0.6 + SX[c] * 0.4; RZ[c] = -gz / gl * 0.6 + SZ[c] * 0.4;
    }
    for (c = 0; c < n; c++) {
      if (!WAT[c] || !BODIES[WAT[c] - 1].pond || D[c] >= 1e9) continue;
      var b = BODIES[WAT[c] - 1], i2 = c % GW, j2 = (c / GW) | 0, ax = 0, az = 0;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { var g = (i2 + di) + (j2 + dj) * GW; if (g >= 0 && g < n && WAT[g] && (RX[g] || RZ[g])) { ax += RX[g]; az += RZ[g]; } }
      var al = Math.hypot(ax, az); if (al < 1e-4) { ax = SX[c]; az = SZ[c]; al = 1; } ax /= al; az /= al;
      // never point straight into a bank: then follow the steepest neighbour
      var tc = cellOf(cx(c) + ax * CELL, cz(c) + az * CELL); if (tc < 0 || !WAT[tc]) { ax = SX[c]; az = SZ[c]; }
      var R = (b.pond[2] + b.pond[3]) / 2, clos = 1 - Math.min(1, D[c] * CELL / (2 * R + 2)), sp = b.s * (0.55 + 0.45 * clos);
      BX[c] = ax * sp; BZ[c] = az * sp;
    }
  }
  /* Water never runs straight into a bank: at the edge the part of the current that points onto dry ground turns along
     the bank instead, at the same speed (so a leaf there keeps moving and never falls asleep in a corner); where both
     ways are dry it runs down the distance to the net. */
  function bankFix() {
    var n = GW * GH, c, D = DN;
    for (c = 0; c < n; c++) {
      if (!WAT[c]) continue;
      var vx = BX[c], vz = BZ[c], m = Math.hypot(vx, vz); if (m < 1e-6) continue;
      if (vx > 0 && !WAT[c + 1]) vx = 0; else if (vx < 0 && !WAT[c - 1]) vx = 0;
      if (vz > 0 && !WAT[c + GW]) vz = 0; else if (vz < 0 && !WAT[c - GW]) vz = 0;
      var m2 = Math.hypot(vx, vz);
      if (m2 < 0.25 * m) {
        var best = D[c], bx = 0, bz = 0, nb = [1, -1, GW, -GW], k;
        for (k = 0; k < 4; k++) { var e = c + nb[k]; if (WAT[e] && D[e] < best) { best = D[e]; bx = k === 0 ? 1 : k === 1 ? -1 : 0; bz = k === 2 ? 1 : k === 3 ? -1 : 0; } }
        if (bx || bz) { vx = bx; vz = bz; m2 = 1; } else continue;
      }
      BX[c] = vx / m2 * m; BZ[c] = vz / m2 * m;
    }
  }
  // how deep into the water each water cell is (metres to the nearest dry cell): the shader's banks and depth
  function distWater() {
    var n = GW * GH, c, i, j; DT = new Float32Array(n);
    for (c = 0; c < n; c++) DT[c] = WAT[c] ? 1e6 : 0;
    for (j = 0; j < GH; j++) for (i = 0; i < GW; i++) { c = i + j * GW; if (!DT[c]) continue; var v = DT[c];
      if (i > 0) v = Math.min(v, DT[c - 1] + 3); if (j > 0) { v = Math.min(v, DT[c - GW] + 3); if (i > 0) v = Math.min(v, DT[c - GW - 1] + 4); if (i < GW - 1) v = Math.min(v, DT[c - GW + 1] + 4); } DT[c] = v; }
    for (j = GH - 1; j >= 0; j--) for (i = GW - 1; i >= 0; i--) { c = i + j * GW; if (!DT[c]) continue; var w = DT[c];
      if (i < GW - 1) w = Math.min(w, DT[c + 1] + 3); if (j < GH - 1) { w = Math.min(w, DT[c + GW] + 3); if (i < GW - 1) w = Math.min(w, DT[c + GW + 1] + 4); if (i > 0) w = Math.min(w, DT[c + GW - 1] + 4); } DT[c] = w; }
    for (c = 0; c < n; c++) DT[c] = DT[c] * CELL / 3;
  }
  // metres from every cell to the nearest moving water (for the sound of the brook)
  function distFlow() {
    var n = GW * GH, c, i, j; DISTF = DISTF || new Float32Array(n);
    for (c = 0; c < n; c++) DISTF[c] = 1e6;
    for (var k = 0; k < FLOWC.length; k++) DISTF[FLOWC[k]] = 0;
    for (j = 0; j < GH; j++) for (i = 0; i < GW; i++) { c = i + j * GW; var v = DISTF[c];
      if (i > 0) v = Math.min(v, DISTF[c - 1] + 3); if (j > 0) { v = Math.min(v, DISTF[c - GW] + 3); if (i > 0) v = Math.min(v, DISTF[c - GW - 1] + 4); if (i < GW - 1) v = Math.min(v, DISTF[c - GW + 1] + 4); } DISTF[c] = v; }
    for (j = GH - 1; j >= 0; j--) for (i = GW - 1; i >= 0; i--) { c = i + j * GW; var w = DISTF[c];
      if (i < GW - 1) w = Math.min(w, DISTF[c + 1] + 3); if (j < GH - 1) { w = Math.min(w, DISTF[c + GW] + 3); if (i < GW - 1) w = Math.min(w, DISTF[c + GW + 1] + 4); if (i > 0) w = Math.min(w, DISTF[c + GW - 1] + 4); } DISTF[c] = w; }
  }
  /* The seal's question for a water cell too far out for the hands: does the current carry a leaf from here into a net?
     Followed in 12 cm steps along the current (stopped at banks the way floating leaves are); once a cell is proven,
     any path that reaches it is too. Kind 1 water counts with the sluice open (it can always be opened). */
  function traceOk(c) {
    if (!WAT || !WAT[c]) return false;
    if (!TRACE) TRACE = new Uint8Array(GW * GH);
    if (TRACE[c]) return TRACE[c] === 1;
    var ai = WR.areaOf[c], k = netOfArea(ai), x = cx(c), z = cz(c), path = [], ok = false;
    if (k < 0) { TRACE[c] = 2; return false; }
    for (var s = 0; s < 900; s++) {
      if (inNet(k, x, z)) { ok = true; break; }
      var cc = cellOf(x, z); if (cc < 0) break;
      if (TRACE[cc] === 1) { ok = true; break; }
      if (path[path.length - 1] !== cc) path.push(cc);
      var vx = BX[cc], vz = BZ[cc], sp = Math.hypot(vx, vz); if (sp < 1e-4) break;
      var dx = vx / sp * 0.12, dz = vz / sp * 0.12, e1 = cellOf(x + dx, z);
      if (e1 < 0 || (!WAT[e1] && !inNet(k, x + dx, z))) dx = 0;
      var e2 = cellOf(x + dx, z + dz); if (e2 < 0 || (!WAT[e2] && !inNet(k, x + dx, z + dz))) dz = 0;
      if (!dx && !dz) break;
      x += dx; z += dz;
    }
    if (ok) for (var q = 0; q < path.length; q++) TRACE[path[q]] = 1; else TRACE[c] = 2;
    return ok;
  }
  // which water cells may get leaves at the start: still water all of it, moving water some (by a fixed hash)
  var SHARE = { race: 0.3, brook: 0.85, river: 0.3, pool: 0.2 };
  function scatterOk(c) {
    if (!WAT || !WAT[c]) return true;
    var b = BODIES[WAT[c] - 1]; if (b.kind === 1) return true;
    var h = ((c * 2654435761) >>> 0) / 4294967296; return h < (SHARE[b.id] || 0.25);
  }
  // open ground of each area, the engine's own rule (for how many leaves an area has, so the nets' size in leaves)
  function openM2() {
    if (OPEN_M2) return OPEN_M2;
    var A = WR.AREAS, out = A.map(function () { return 0; }), n = GW * GH;
    for (var c = 0; c < n; c++) if ((!WR.solid[c] || WR.runtimeSolid(c)) && WR.areaOf[c] >= 0 && WR.inlet[c] < 0 && !WR.gateCell[c] && scatterOk(c)) out[WR.areaOf[c]] += CELL * CELL;
    return (OPEN_M2 = out);
  }
  var capKey = '', capV = [];
  function capOf(k) {
    var ctx = WR.ctx, st = ctx && ctx.state; if (!st || !WR.AREAS || !WR.solid) return 0;
    var mul = WR.QUALITY[st.set && st.set.q] || 24, dl = Math.min(2, (st.up && st.up.deep) || 0), key = mul + ':' + dl;
    if (key !== capKey) { capKey = key; capV = []; }
    if (capV[k] == null) { var ai = NETS[k].area, a = WR.AREAS[ai], cnt = Math.max(40, Math.round(openM2()[ai] * mul * (a.dense || 1))); capV[k] = Math.max(12, Math.round(NETS[k].capU * [1, 1.5, 2][dl] * cnt / a.leaves)); }
    return capV[k];
  }
  function netFill(k, st) { var nt = st.nets && st.nets[k], cap = capOf(k); return nt && cap ? Math.min(1, nt.n / cap) : 0; }

  /* ---------- moving water during play ---------- */
  var swiftMul = 1;
  function applyFlow(ctx) {
    var st = ctx.state, open = !!(st.story && st.story.sluice), k, c;
    swiftMul = st.rewards && st.rewards.swift ? 1.3 : 1;
    FLOWC.length = 0;
    for (k = 0; k < WCELLS.length; k++) {
      c = WCELLS[k];
      if (!KIND1[c] || open) { WR.flow[c] = 1; WR.curX[c] = BX[c] * swiftMul; WR.curZ[c] = BZ[c] * swiftMul; FLOWC.push(c); }
      else { WR.flow[c] = 0; WR.curX[c] = 0; WR.curZ[c] = 0; }
    }
    WR.flowOn = FLOWC.length > 0;
    var X = ctx.X; if (X) for (k = 0; k < FLOWC.length; k++) { c = FLOWC[k]; if (!X.cnt[c]) continue; for (var l = X.head[c]; l >= 0; l = X.next[l]) if (X.st[l] === X.SLEEP) X.wake(l); }
    distFlow();
    if (waterU) waterU.uSwift.value = swiftMul;
  }
  /* A floating leaf: the current may not push it up onto a bank (a raked or blown one, going fast, may), and it waits
     behind a cell that already holds a raft's worth, so leaves queue up the stream instead of stacking into a tower. */
  function force(i, dt, X) {
    var c = X.lcell[i]; if (c < 0 || !WAT[c] || X.py[i] > 0.15) return;
    var vx = X.vx[i], vz = X.vz[i], s2 = vx * vx + vz * vz;
    // the water catches what lands on it: a leaf raked or blown onto it skids a hand's breadth and stops, then floats
    if (s2 > 1) { var dmp = 1 / (1 + 12 * dt); X.vx[i] = vx *= dmp; X.vz[i] = vz *= dmp; s2 *= dmp * dmp; }
    if (s2 > 2.25) return;
    var e, inl = WR.inlet;
    if (vx > 0.001) { e = c + 1; if (!WAT[e] && inl[e] < 0) X.vx[i] = vx = 0; } else if (vx < -0.001) { e = c - 1; if (!WAT[e] && inl[e] < 0) X.vx[i] = vx = 0; }
    if (vz > 0.001) { e = c + GW; if (!WAT[e] && inl[e] < 0) X.vz[i] = vz = 0; } else if (vz < -0.001) { e = c - GW; if (!WAT[e] && inl[e] < 0) X.vz[i] = vz = 0; }
    s2 = vx * vx + vz * vz;
    if (s2 < 1 && s2 > 1e-6) {
      var sp = Math.sqrt(s2), c2 = X.cellOf(X.px[i] + vx / sp * 0.16, X.pz[i] + vz / sp * 0.16), n2 = c2 >= 0 ? X.cnt[c2] : 0;
      if (c2 !== c && n2 >= RAFT && n2 >= X.cnt[c]) {
        // a crowd that is still moving may bunch up a little; one that has stopped (a full net, a corner) makes a raft
        var jam = n2 >= RAFT_MAX; if (!jam) for (var l = X.head[c2]; l >= 0; l = X.next[l]) if (X.st[l] === X.SLEEP) { jam = true; break; }
        if (jam) { X.vx[i] = 0; X.vz[i] = 0; }
      }
    }
  }
  // now and then, leaves asleep on moving water whose way on is free again start off (a raft that was held, a corner)
  var wkSlice = 0, wkT = 0;
  function wakeWater(dt, ctx) {
    wkT += dt; if (wkT < 0.25) return; wkT = 0;
    var X = ctx.X, n = FLOWC.length, from = (wkSlice * n / 8) | 0, to = ((wkSlice + 1) * n / 8) | 0, solid = WR.solid, inl = WR.inlet; wkSlice = (wkSlice + 1) & 7;
    for (var k = from; k < to; k++) {
      var c = FLOWC[k]; if (!X.cnt[c]) continue;
      var vx = WR.curX[c], vz = WR.curZ[c], sp = Math.hypot(vx, vz); if (sp < 1e-4) continue;
      var d = cellOf(cx(c) + vx / sp * CELL, cz(c) + vz / sp * CELL);
      if (d < 0 || d === c || solid[d] || X.cnt[d] >= RAFT || (!WAT[d] && inl[d] < 0)) continue;
      for (var l = X.head[c]; l >= 0; l = X.next[l]) if (X.st[l] === X.SLEEP) X.wake(l);
    }
  }

  /* ---------- scenery ---------- */
  var waterU = null, waterMesh = null, wheel = null, wheelAng = 0, wheelSpin = 0, sluiceBoard = null, sluiceWheel = null, sluiceT = 0;
  var netVis = [], ducks = null, duckData = [], duskMesh = null, pondEase = 0, rocksUsed = [], clock = 0;

  function geoFrom(P, N, C, extra) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, C.length / (P.length / 3)));
    for (var k in extra || {}) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1]));
    return g;
  }
  var UPV = new THREE.Vector3(0, 1, 0);

  function foamAt(x, z, out) {
    var a = 0, b = 0;
    for (var k = 0; k < FOAM.length; k++) { var f = FOAM[k], d = Math.hypot(x - f[0], z - f[1]); if (d >= f[2]) continue; var t = 1 - d / f[2], v = f[3] * t * t * (3 - 2 * t); if (f[4]) b = Math.max(b, v); else a = Math.max(a, v); }
    out[0] = a; out[1] = b; return out;
  }
  function dtAt(x, z) {
    var fi = (x - X0) / CELL - 0.5, fj = (z - Z0) / CELL - 0.5, i0 = Math.floor(fi), j0 = Math.floor(fj), tx = fi - i0, tz = fj - j0, s = 0;
    for (var q = 0; q < 4; q++) { var i = i0 + (q & 1), j = j0 + (q >> 1), w = ((q & 1) ? tx : 1 - tx) * ((q >> 1) ? tz : 1 - tz); if (i < 0 || j < 0 || i >= GW || j >= GH) continue; s += DT[i + j * GW] * w; }
    return s;
  }
  function fieldAt(x, z, b) {
    var c = cellOf(x, z);
    if (c >= 0 && WAT[c] && (BX[c] || BZ[c])) return [BX[c], BZ[c]];
    var best = null, bd = 1e9, i0 = Math.floor((x - X0) / CELL), j0 = Math.floor((z - Z0) / CELL);
    for (var dj = -3; dj <= 3; dj++) for (var di = -3; di <= 3; di++) { var i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= GW || j >= GH) continue; var e = i + j * GW; if (!WAT[e] || BODIES[WAT[e] - 1] !== b || !(BX[e] || BZ[e])) continue; var d = di * di + dj * dj; if (d < bd) { bd = d; best = [BX[e], BZ[e]]; } }
    return best || [0, 0];
  }

  /* The water: every body as one flat mesh (ribbons along the channels, rings in the ponds) with one material. Each
     point knows the current (aFlow: direction, speed, still until the sluice opens), how far it is from the bank and how
     much it froths (aMisc), and which way the nearest bank lies (aBank: direction, distance, width; 100 more for a
     channel lined with stone). The surface is flat, but the eye's line is followed down through it, bent as water bends
     it, to a bed of gravel or the side of the channel, so the streams look as deep as they should. Ripples run with the
     current in two layers half a beat apart, so they never jump; the sky and the trees lie over it at a low angle. */
  function buildWater(ctx) {
    var S = WR.surf, P = [], N = [], F = [], M = [], BK = [], I = [], fo = [0, 0];
    function vert(x, y, z, dx, dz, sp, kind, edge, nx, nz, e0, W) { foamAt(x, z, fo); P.push(x, y, z); N.push(0, 1, 0); F.push(dx, dz, sp, kind); M.push(edge, fo[0], fo[1]); BK.push(nx, nz, e0, W); return P.length / 3 - 1; }
    BODIES.concat([OUTFLOW]).forEach(function (b) {
      prep(b); var lined = b.stone || b.lily ? 100 : 0;
      if (b.pond) {
        var pd = b.pond, RINGS = 9, SEG = 48, base = P.length / 3, k, j;
        var f0 = fieldAt(pd[0], pd[1], b), s0 = Math.hypot(f0[0], f0[1]) || 1, dm = dtAt(pd[0], pd[1]);
        vert(pd[0], b.y, pd[1], f0[0] / s0, f0[1] / s0, s0, b.kind, Math.min(1, dm / 0.9), 0, 0, dm, 60 + lined);
        for (k = 1; k <= RINGS; k++) for (j = 0; j < SEG; j++) {
          var th = j / SEG * 6.2832, rr = (k === RINGS ? 1.04 : k / RINGS) * pondR(b, th), x = pd[0] + Math.cos(th) * pd[2] * rr, z = pd[1] + Math.sin(th) * pd[3] * rr, f = fieldAt(x, z, b), s = Math.hypot(f[0], f[1]), dd = dtAt(x, z);
          vert(x, b.y, z, s ? f[0] / s : 0, s ? f[1] / s : 0, s, b.kind, Math.min(1, dd / 0.9), Math.cos(th), Math.sin(th), dd, 60 + lined);
        }
        for (j = 0; j < SEG; j++) I.push(base, base + 1 + (j + 1) % SEG, base + 1 + j);
        for (k = 1; k < RINGS; k++) for (j = 0; j < SEG; j++) { var a = base + 1 + (k - 1) * SEG + j, b2 = base + 1 + (k - 1) * SEG + (j + 1) % SEG, c = a + SEG, d = b2 + SEG; I.push(a, b2, c, b2, d, c); }
        return;
      }
      var Pp = b.P, T = b.T, n = Pp.length, h0 = b.w / 2, hw = h0 + 0.04, U = [-1, -0.5, 0, 0.5, 1], base2 = P.length / 3, i, u;
      for (i = 0; i < n; i++) for (u = 0; u < 5; u++) {
        var tx = T[i][0], tz = T[i][1], x2 = Pp[i][0] - tz * U[u] * hw, z2 = Pp[i][1] + tx * U[u] * hw, sp = b.s * (1 - 0.35 * U[u] * U[u]);
        var edge = b === OUTFLOW ? 1 - Math.abs(U[u]) : Math.min(1, dtAt(x2, z2) / 0.9);
        vert(x2, b.y, z2, tx, tz, sp, b.kind, edge, -tz, tx, h0 - U[u] * hw, b.w + lined);
      }
      for (i = 0; i < n - 1; i++) for (u = 0; u < 4; u++) { var a2 = base2 + i * 5 + u, b3 = a2 + 1, c2 = a2 + 5, d2 = c2 + 1; I.push(a2, b3, c2, b3, d2, c2); }
    });
    var g = geoFrom(P, N, null, { aFlow: [F, 4], aMisc: [M, 3], aBank: [BK, 4] }); g.setIndex(I);
    waterU = { uWt: { value: 0 }, uPond: { value: 0 }, uSwift: { value: 1 } };
    var L = S.LAY, mat = S.patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'brookwater', function (sh) {
      for (var k in waterU) sh.uniforms[k] = waterU[k];
      sh.vertexShader = S.swap(sh.vertexShader, ['#include <common>', 'attribute vec4 aFlow,aBank;attribute vec3 aMisc;varying vec4 vFl,vBk;varying vec3 vMs,vWs;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvFl=aFlow;vMs=aMisc;vBk=aBank;vWs=(modelMatrix*vec4(transformed,1.0)).xyz;']);
      sh.fragmentShader = S.swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform float uClk,uWt,uPond,uSwift,uHiS;uniform vec3 uHorC,uZenC,uSunD,uSunC;varying vec4 vFl,vBk;varying vec3 vMs,vWs;\n' +
        'vec4 cl_(vec2 p){return texture(tS,vec3(p,' + L.cloud.toFixed(1) + '));}\n#include <common>',
        '#include <color_fragment>', '#include <color_fragment>\nvec2 pw_=vWs.xz;vec3 v_=vWs-cameraPosition;float ds_=length(v_);v_/=ds_;' +
        'float sp_=vFl.z*mix(1.0,uPond,step(0.5,vFl.w))*uSwift,ph_=uWt*0.32,p0_=fract(ph_),p1_=fract(ph_+0.5),wa_=1.0-abs(1.0-2.0*p0_);vec2 ad_=vFl.xy*sp_*3.125;' +
        // two layers of ripples carried by the current, a finer pair on top, and a slow breath of wind on still water
        'vec4 r1_=mix(cl_((pw_-ad_*p1_)*0.46+vec2(0.37,0.61)),cl_((pw_-ad_*p0_)*0.46),wa_),r2_=mix(cl_((pw_-ad_*p1_).yx*1.35+0.2),cl_((pw_-ad_*p0_).yx*1.35+0.7),wa_),r3_=cl_(pw_*0.31+vec2(uClk*0.012,uClk*0.007)),r4_=cl_(pw_.yx*0.37-vec2(uClk*0.010,-uClk*0.013));' +
        'float ru_=clamp(sp_*2.4,0.0,1.3);vec2 sl_=(r1_.ba-0.5)*(0.05+0.36*ru_)+(r2_.ba-0.5)*(0.03+0.24*ru_)*smoothstep(26.0,5.0,ds_)+vec2(r3_.b-r4_.b,r3_.a-r4_.a)*0.10;vec3 wn_=normalize(vec3(sl_.x,1.0,sl_.y));' +
        // down through the water to the bed, or the bank's side
        'float st_=step(99.0,vBk.w),wd_=vBk.w-100.0*st_,big_=step(50.0,wd_),dp_=mix(mix(0.40,0.50,st_),0.74,big_);vec3 q_=refract(v_,wn_,0.752);q_.y=min(q_.y,-0.30);vec2 tn_=q_.xz/-q_.y;float sh_=-dot(tn_,vBk.xy),n3_=cl_(pw_*0.23).a,h_=0.0,e_;' +
        '\n#define PROF(d) (dp_*mix(smoothstep(-0.05,0.52,d)*(0.72+0.5*n3_),smoothstep(-0.03,0.03,d),st_))\n' +
        'if(uHiS>0.5){float b_=dp_*1.2;for(int i_=1;i_<=7;i_++){float t_=dp_*1.2*float(i_)/7.0;e_=vBk.z+sh_*t_;if(PROF(min(e_,wd_-e_))<t_){b_=t_;break;}h_=t_;}for(int i_=0;i_<4;i_++){float t_=(h_+b_)*0.5;e_=vBk.z+sh_*t_;if(PROF(min(e_,wd_-e_))<t_)b_=t_;else h_=t_;}}else{h_=PROF(min(vBk.z,wd_-vBk.z));}' +
        'vec2 bp_=pw_+tn_*h_;float wl_=st_*(1.0-smoothstep(dp_*0.93,dp_*0.99,h_));vec4 g1_=texture(tS,vec3(bp_*0.80,' + L.gravel.toFixed(1) + ')),g2_=cl_(bp_*0.19+0.3);float lg_=g1_.b*2.1;lg_*=lg_;' +
        'vec3 bd_=mix(vec3(0.34,0.28,0.17),vec3(0.17,0.19,0.10),smoothstep(0.35,0.65,g2_.b))*mix(vec3(0.85,0.95,1.0),vec3(1.2,1.0,0.75),g1_.a)*lg_;bd_=mix(bd_,vec3(0.105,0.085,0.045)*(0.6+0.8*n3_),(1.0-st_)*smoothstep(0.22,0.02,h_));' +
        'if(wl_>0.0){vec2 wu_=vec2(dot(bp_,vec2(-vBk.y,vBk.x)),h_)*vec2(0.5,0.9);vec4 w_=texture(tS,vec3(wu_,' + L.rubble.toFixed(1) + '));float lw_=w_.b*2.0;bd_=mix(bd_,mix(vec3(0.33,0.29,0.21),vec3(0.10,0.15,0.05),smoothstep(0.02,0.30,h_+0.2*n3_))*lw_*lw_,wl_);}' +
        // light nets on the bed, and the water's own green the deeper it goes
        'float ca_=1.0-abs(cl_(bp_*0.62+vec2(uClk*0.028,0.0)-ad_*0.1).b-cl_(bp_.yx*0.55-vec2(0.0,uClk*0.024)).b)*4.0;ca_=max(0.0,ca_);ca_*=ca_*ca_;float pl_=h_/max(0.35,-q_.y);bd_*=1.0+1.5*ca_*smoothstep(0.03,0.16,h_)*(0.35+0.65*exp(-pl_));' +
        'vec3 bo_=bd_*exp(-pl_*vec3(1.7,1.0,1.7))+vec3(0.034,0.056,0.028)*(1.0-exp(-pl_*2.0));' +
        // froth where the water falls or runs fast against the side
        'float fr_=clamp(vMs.y+vMs.z*uPond,0.0,1.0),ed_=min(vBk.z,wd_-vBk.z);fr_+=smoothstep(0.22,0.0,ed_)*0.34*min(sp_*2.2,1.0);float ft_=r2_.b*0.45+r1_.a*0.25+cl_(pw_.yx*2.3-ad_.yx*0.35+r1_.ba*0.35).b*0.30;fr_=smoothstep(0.70-0.33*fr_,0.84-0.24*fr_,ft_)*min(1.0,fr_*1.9);' +
        'diffuseColor.rgb=mix(bo_,vec3(0.70,0.73,0.70)*(0.62+0.62*ft_),fr_*0.90);',
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float co_=max(0.0,-dot(v_,wn_)),f_=(0.025+0.95*pow(1.0-co_,4.0))*(1.0-0.9*fr_);vec3 r_=reflect(v_,wn_);r_.y=abs(r_.y)+0.01;vec3 sk_=mix(uHorC,uZenC,clamp(r_.y*1.35,0.0,1.0));' +
        'vec2 c_=r_.xz/(r_.y+0.20)*0.36;vec4 c1_=cl_(c_),c2_=cl_(c_*2.7+0.31);sk_=mix(sk_,mix(uHorC,vec3(1.0),0.4)*clamp(dot(uSunC,vec3(0.34))+0.15,0.0,1.0),smoothstep(0.50,0.72,c1_.b*0.8+c2_.a*0.28)*0.7);' +
        // the line of trees and walls round the garden, upside down
        'float az_=atan(r_.z,r_.x),tl_=0.20+0.22*cl_(vec2(az_*0.318,0.4)).b+0.05*cl_(vec2(az_*1.27,0.7)).a;vec3 tr_=mix(vec3(0.060,0.075,0.022),vec3(0.19,0.11,0.025),smoothstep(0.4,0.6,cl_(vec2(az_*0.637,0.2)).a))*(0.5+0.9*r_.y/tl_)*clamp(dot(uSunC,vec3(0.4))+0.1,0.1,1.2);' +
        'sk_=mix(sk_,tr_,smoothstep(tl_+0.05,tl_-0.05,r_.y));totalEmissiveRadiance+=sk_*f_+uSunC*(1.0-fr_)*pow(max(0.0,dot(r_,uSunD)),220.0)*1.6;diffuseColor.rgb*=1.0-f_;}\n']);
    });
    waterMesh = new THREE.Mesh(g, mat); waterMesh.receiveShadow = true; ctx.scene.add(waterMesh);
  }
  // damp, trodden earth along the natural banks: a band that fades out over the grass
  function buildBanks(ctx) {
    var P = [], N = [], C = [], W2 = 0.55, S = WR.surf;
    function quad(ax, az, bx, bz, cx2, cz2, dx, dz, a0, a1) {
      [[ax, az, a0], [cx2, cz2, a1], [bx, bz, a0], [bx, bz, a0], [cx2, cz2, a1], [dx, dz, a1]].forEach(function (v) { P.push(v[0], 0.003, v[1]); N.push(0, 1, 0); C.push(1, 1, 1, v[2]); });
    }
    BODIES.concat([OUTFLOW]).forEach(function (b) {
      if (!b.natural) return; prep(b);
      if (b.pond) {
        var pd = b.pond, Sg = 64;
        for (var j = 0; j < Sg; j++) {
          var t0 = j / Sg * 6.2832, t1 = (j + 1) / Sg * 6.2832, r0 = pondR(b, t0), r1 = pondR(b, t1);
          var ax = pd[0] + Math.cos(t0) * pd[2] * r0 * 0.97, az = pd[1] + Math.sin(t0) * pd[3] * r0 * 0.97, bx = pd[0] + Math.cos(t1) * pd[2] * r1 * 0.97, bz = pd[1] + Math.sin(t1) * pd[3] * r1 * 0.97;
          var ox = pd[0] + Math.cos(t0) * (pd[2] * r0 + W2), oz = pd[1] + Math.sin(t0) * (pd[3] * r0 + W2), px = pd[0] + Math.cos(t1) * (pd[2] * r1 + W2), pz = pd[1] + Math.sin(t1) * (pd[3] * r1 + W2);
          quad(bx, bz, ax, az, px, pz, ox, oz, 1, 0);
        }
        return;
      }
      var Pp = b.P, T = b.T, hw = b.w / 2 - 0.06;
      for (var i = 0; i < Pp.length - 1; i++) [-1, 1].forEach(function (sd) {
        var t0 = T[i], t1 = T[i + 1], p0 = Pp[i], p1 = Pp[i + 1];
        var ax = p0[0] - t0[1] * sd * hw, az = p0[1] + t0[0] * sd * hw, bx = p1[0] - t1[1] * sd * hw, bz = p1[1] + t1[0] * sd * hw;
        var ox = p0[0] - t0[1] * sd * (hw + W2), oz = p0[1] + t0[0] * sd * (hw + W2), qx = p1[0] - t1[1] * sd * (hw + W2), qz = p1[1] + t1[0] * sd * (hw + W2);
        if (sd > 0) quad(ax, az, bx, bz, ox, oz, qx, qz, 1, 0); else quad(bx, bz, ax, az, qx, qz, ox, oz, 1, 0);
      });
    });
    var mat = S.patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'brookbank', function (sh) {
      sh.vertexShader = S.swap(sh.vertexShader, ['#include <common>', 'varying vec3 vWs;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;']);
      sh.fragmentShader = S.swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;varying vec3 vWs;\n#include <common>', '#include <color_fragment>', '#include <color_fragment>\n{vec4 a_=texture(tS,vec3(vWs.xz*0.55,' + S.LAY.soil.toFixed(1) + ')),b_=texture(tS,vec3(vWs.xz*0.42,' + S.LAY.cloud.toFixed(1) + '));float l_=a_.b*2.1,q_=diffuseColor.a;diffuseColor.rgb=mix(vec3(0.115,0.082,0.045),vec3(0.055,0.043,0.024),smoothstep(0.55,1.0,q_))*l_*l_;diffuseColor.a=smoothstep(0.42,0.60,q_*0.85+(b_.b-0.5)*0.75+(a_.b-0.5)*0.4)*0.94;}\n']);
    });
    var m = new THREE.Mesh(geoFrom(P, N, C), mat); m.receiveShadow = true; m.renderOrder = -1; ctx.scene.add(m);
  }
  // may something that grows or lies on the bank stand here?
  function dry(x, z, clear) {
    var c = cellOf(x, z); if (c < 0 || WR.solid[c] || WAT[c] || WR.gateCell[c]) return false;
    if (WALKS.some(function (w) { return x > w.x0 - clear && x < w.x1 + clear && z > w.z0 - clear && z < w.z1 + clear; })) return false;
    return !NETS.some(function (nt) { return Math.hypot(x - nt.x, z - nt.z) < nt.half + 0.4 + clear; });
  }
  // along both sides of every natural bank: fn(x, z, how far along)
  function alongBanks(step, off, fn) {
    BODIES.forEach(function (b) {
      if (!b.natural) return; prep(b); var k;
      if (b.pond) { var pd = b.pond, n = Math.round((pd[2] + pd[3]) * 3.14 / step); for (k = 0; k < n; k++) { var th = k / n * 6.2832, rr = pondR(b, th), o = off(); fn(pd[0] + Math.cos(th) * (pd[2] * rr + o), pd[1] + Math.sin(th) * (pd[3] * rr + o), b); } return; }
      var Pp = b.P, T = b.T, sk = Math.max(1, Math.round(step / 0.2)); [-1, 1].forEach(function (sd) { for (k = 1; k < Pp.length - 1; k += sk) { var o2 = b.w / 2 + off(); fn(Pp[k][0] - T[k][1] * sd * o2, Pp[k][1] + T[k][0] * sd * o2, b); } });
    });
  }
  // dressed kerb stones along the stone channels, coping round the lily ponds, pebbles and stones on the natural banks
  function buildStones(ctx) {
    var B = ctx.B, r = ctx.rng(211), cols = ['#a9a08c', '#9d9480', '#b4ab96', '#928a78', '#a39883'], fine = WR.fine; B.as('stone');
    BODIES.forEach(function (b) {
      if (!b.stone) return; prep(b);
      var Pp = b.P, T = b.T, step = 3;
      for (var i = 1; i < Pp.length; i += step) [-1, 1].forEach(function (sd) {
        var t = T[i], x = Pp[i][0] - t[1] * sd * (b.w / 2 + 0.17), z = Pp[i][1] + t[0] * sd * (b.w / 2 + 0.17), c = cellOf(x, z), l = 0.585 + (r() - 0.5) * 0.03;
        if (c < 0 || WR.solid[c] || WAT[c] || WR.gateCell[c]) return;
        if (WALKS.some(function (w) { return x > w.x0 - 0.1 && x < w.x1 + 0.1 && z > w.z0 - 0.1 && z < w.z1 + 0.1; })) return;
        B.box(x, 0.006 + r() * 0.006, z, l, 0.085, 0.34, cols[(r() * cols.length) | 0], Math.atan2(-t[1], t[0]) + (r() - 0.5) * 0.02);
      });
    });
    BODIES.forEach(function (b) {
      if (!b.lily) return; prep(b);
      var pd = b.pond, S = 40;
      for (var j = 0; j < S; j++) {
        var th = (j + 0.5) / S * 6.2832, rr = pondR(b, th), x = pd[0] + Math.cos(th) * (pd[2] * rr + 0.17), z = pd[1] + Math.sin(th) * (pd[3] * rr + 0.17), c = cellOf(x, z);
        if (c < 0 || WR.solid[c] || WAT[c]) continue;
        // each stone lies along the edge between its neighbours
        var ta = th - 0.05, tb = th + 0.05, ra = pondR(b, ta), rb = pondR(b, tb), ex = Math.cos(tb) * pd[2] * rb - Math.cos(ta) * pd[2] * ra, ez = Math.sin(tb) * pd[3] * rb - Math.sin(ta) * pd[3] * ra, ln = Math.hypot(ex, ez) / 0.1 * 6.2832 / S;
        B.box(x, 0.010 + r() * 0.006, z, ln * 0.985, 0.09, 0.40, cols[(r() * cols.length) | 0], Math.atan2(-ez, ex) + (r() - 0.5) * 0.03);
      }
    });
    var pc = ['#8d887a', '#a29a86', '#77746a', '#b3a88e', '#8a7c66'], k = 0;
    alongBanks(fine ? 0.4 : 1.2, function () { return -0.16 + r() * 0.34; }, function (x, z) {
      x += (r() - 0.5) * 0.3; z += (r() - 0.5) * 0.3; if (r() < 0.35) return; var c = cellOf(x, z); if (c < 0 || WR.solid[c] || WALKS.some(function (w) { return x > w.x0 - 0.1 && x < w.x1 + 0.1 && z > w.z0 - 0.1 && z < w.z1 + 0.1; })) return;
      var q = 0.05 + r() * r() * 0.15; B.ball(x, q * 0.12, z, q * (1.0 + 0.5 * r()), q * 0.55, q, pc[k++ % 5], 7);
    });
    B.as();
  }
  // lily pads on the still ponds (leaves drift over them), a few late flowers
  function buildLilies(ctx) {
    var B = ctx.B, K = WR.kit, r = ctx.rng(223), cols = ['#5e7a34', '#6f8a3c', '#7c8a3a', '#8a7a34', '#9a5a2e', '#566f30'], fine = WR.fine;
    BODIES.forEach(function (b) {
      if (!b.lily) return;
      var pd = b.pond, n = Math.round(pd[2] * pd[3] * 2.4), placed = 0, tries = 0;
      while (placed < n && tries++ < n * 8) {
        var a = r() * 6.2832, d = Math.sqrt(r()) * 0.86, x = pd[0] + Math.cos(a) * pd[2] * d, z = pd[1] + Math.sin(a) * pd[3] * d, c = cellOf(x, z);
        if (c < 0 || !WAT[c] || BODIES[WAT[c] - 1] !== b || DT[c] < 0.4) continue;
        if (WALKS.some(function (w) { return x > w.x0 - 0.4 && x < w.x1 + 0.4 && z > w.z0 - 0.4 && z < w.z1 + 0.4; })) continue;
        // a pad: notched, veined from the middle, its rim just lifting off the water
        var rad = 0.14 + r() * 0.2, col = K.tone(cols[(r() * cols.length) | 0], 0.95), rot = r() * 6.2832, SEG = fine ? 22 : 12, notch = (r() * SEG) | 0, y = 0.017 + r() * 0.003, ly = K.LAY.cloth, up = r() < 0.4 ? 0.022 : 0.006;
        for (var s = 0; s < SEG; s++) {
          if (s === notch) continue;
          var t0 = rot + s / SEG * 6.2832, t1 = rot + (s + 1) / SEG * 6.2832, sh = 0.86 + (s % 2) * 0.13, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1), m = 0.8, h0 = up * (0.4 + 0.6 * Math.sin(t0 * 2 + rot)), h1 = up * (0.4 + 0.6 * Math.sin(t1 * 2 + rot));
          [[0, 0, y, 1.1], [c1 * m, s1 * m, y, 1], [c0 * m, s0 * m, y, 1], [c0 * m, s0 * m, y, 1], [c1 * m, s1 * m, y, 1], [c1, s1, y + h1, 0.86], [c0 * m, s0 * m, y, 1], [c1, s1, y + h1, 0.86], [c0, s0, y + h0, 0.86]].forEach(function (q) { B.put(x + q[0] * rad, q[2], z + q[1] * rad, q[0] * -0.12, 1, q[1] * -0.12, col, sh * q[3], (x + q[0] * rad) * 1.5, (z + q[1] * rad) * 1.5, ly); });
        }
        if (r() < 0.10) { var fx = x + rad * 0.35, fz = z + rad * 0.2, w = r() < 0.5; for (var q2 = 0; q2 < 3; q2++) K.bloom(B, fx, 0.05 + q2 * 0.022, fz, 0.105 - q2 * 0.024, q2 === 2 ? '#f0cf5a' : w ? '#f6f1e6' : '#eab6c6', r); }
        placed++;
      }
    });
  }
  // what grows on the banks: long grass hanging over the edge, clumps of rushes with bulrushes in them, ferns and late flowers
  function buildReeds(ctx) {
    var B = ctx.B, K = WR.kit, L = B.leaf, r = ctx.rng(229), fine = WR.fine, blade = ['#7d8f3e', '#94994a', '#a9a25a', '#c2b06a', '#6f7f36', '#b49a52'], grass = K.tone('#7f9a46', 1); if (!L) return;
    function clump(x, z, n, h0) {
      if (!dry(x, z, 0.6)) return;
      for (var k = 0; k < (fine ? n : Math.ceil(n / 3)); k++) { var h = h0 * (0.65 + r() * 0.6); L.card(x + (r() - 0.5) * 0.42, -0.02, z + (r() - 0.5) * 0.42, 0, 1, 0, h, K.tone(blade[(r() * 6) | 0], 0.7 + 0.45 * r()), 'grass', r, true); }
      if (fine) for (k = 0; k < 4; k++) { if (r() < 0.45) continue; var a = r() * 6.283, lx = Math.cos(a) * 0.12, lz = Math.sin(a) * 0.12, bx = x + (r() - 0.5) * 0.3, bz = z + (r() - 0.5) * 0.3, hh = h0 * (0.95 + 0.35 * r()); B.as('paint').rod(bx, 0, bz, bx + lx, hh, bz + lz, 0.008, 0.005, '#8c8a4a', 4).as('cloth').turn([[0, 0], [0.018, 0.012], [0.021, 0.05], [0.021, 0.15], [0.015, 0.175], [0.004, 0.185], [0.003, 0.24], [0, 0.245]], bx + lx * 0.92, hh * 0.92, bz + lz * 0.92, '#5b3a20', 7).as(); }
    }
    BODIES.forEach(function (b) {
      if (!b.natural) return; prep(b);
      if (b.pond) { var pd = b.pond; for (var j = 0; j < 14; j++) { var th = r() * 6.2832, rr = pondR(b, th); clump(pd[0] + Math.cos(th) * (pd[2] * rr + 0.25), pd[1] + Math.sin(th) * (pd[3] * rr + 0.25), 8 + ((r() * 7) | 0), 1.1); } return; }
      var Pp = b.P, T = b.T;
      for (var i = 3; i < Pp.length - 3; i += 6 + ((r() * 5) | 0)) { var sd = r() < 0.5 ? -1 : 1, off = b.w / 2 + 0.18 + r() * 0.15; clump(Pp[i][0] - T[i][1] * sd * off, Pp[i][1] + T[i][0] * sd * off, 7 + ((r() * 8) | 0), 0.8 + r() * 0.6); }
    });
    BODIES.forEach(function (b) { if (!b.lily) return; var pd = b.pond; for (var j = 0; j < 7; j++) { var th = r() * 6.2832, rr = pondR(b, th); clump(pd[0] + Math.cos(th) * (pd[2] * rr + 0.45), pd[1] + Math.sin(th) * (pd[3] * rr + 0.45), 9 + ((r() * 6) | 0), 1.2); } });
    alongBanks(fine ? 0.2 : 0.6, function () { return 0.05 + r() * 0.3; }, function (x, z) {
      if (!dry(x, z, 0.05) || r() < 0.18) return; K.tuft(B, x, z, 0.24 + r() * 0.26, r, grass);
      if (fine && r() < 0.09 && dry(x, z, 0.4)) { for (var k = 0; k < 5; k++) L.card(x + (r() - 0.5) * 0.3, 0, z + (r() - 0.5) * 0.3, 0, 1, 0, 0.42 + r() * 0.22, K.tone(['#6d8a3a', '#a3843c', '#7f8f3e'][(r() * 3) | 0], 0.8 + 0.4 * r()), 'fern', r, true); }
      else if (fine && r() < 0.07) { var fc = ['#c9a0d8', '#f0d060', '#f3efe4'][(r() * 3) | 0]; for (k = 0; k < 6; k++) K.bloom(B, x + (r() - 0.5) * 0.4, 0.16 + r() * 0.16, z + (r() - 0.5) * 0.4, 0.05 + r() * 0.02, fc, r); }
    });
  }
  /* Weeping willows: a leaning trunk with spreading roots, limbs arching out, and curtains of hanging strands. Each strand
     card leaves the crown near its middle, arches over and falls; they are grey pictures of narrow leaves, tinted card by
     card, dark inside the crown and light at the tips, and they sway from where they hang. */
  var strandT = null;
  function strandTexture() {
    if (strandT) return strandT;
    var W = 256, H = 1024, c = document.createElement('canvas'), r = WR.rng(131), s, y; c.width = W; c.height = H; var g = c.getContext('2d', { willReadFrequently: true });
    for (s = 0; s < 7; s++) {
      var x0 = 18 + s * 36 + (r() - 0.5) * 14, len = 640 + r() * 370, sw = (r() - 0.5) * 26, n = 0; function at(t) { return x0 + sw * 2 * t * (1 - t) + sw * 0.4 * t * t; }
      g.strokeStyle = 'rgb(120,112,96)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(at(0), 0); for (y = 20; y < len; y += 20) g.lineTo(at(y / len), y); g.stroke();
      for (y = 6; y < len; y += 9 + r() * 7) {
        var t = y / len, side = n++ % 2 ? 1 : -1, an = 1.571 - side * (0.28 + r() * 0.42), l = (32 + r() * 20) * (1 - 0.35 * t), w = 3.4 + r() * 2, v = 118 + r() * 125 | 0;
        g.save(); g.translate(at(t), y); g.rotate(an); var gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, 'rgb(' + [v * .78, v * .78, v * .78].map(Math.round) + ')'); gr.addColorStop(0.5, 'rgb(' + [v, v, v] + ')'); gr.addColorStop(1, 'rgb(' + [v * .84, v * .84, v * .84].map(Math.round) + ')'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.35, -w * 1.5, l, 0); g.quadraticCurveTo(l * 0.35, w * 1.5, 0, 0); g.fill(); g.restore();
      }
    }
    var d = g.getImageData(0, 0, W, H).data, out = new Uint8Array(d.length), k; for (k = 0; k < d.length; k += 4) { var on = d[k + 3] > 8; out[k] = out[k + 1] = out[k + 2] = on ? d[k] : 165; out[k + 3] = d[k + 3]; }
    strandT = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); strandT.generateMipmaps = true; strandT.minFilter = THREE.LinearMipmapLinearFilter; strandT.magFilter = THREE.LinearFilter; strandT.anisotropy = 4; strandT.needsUpdate = true; return strandT;
  }
  function buildWillows(ctx) {
    var B = ctx.B, K = WR.kit, S = WR.surf, fine = WR.fine, r = ctx.rng(301), P = [], N = [], C = [], UV = [], SW = [], bark = '#6a5b48', tints = ['#c3c253', '#d2c04c', '#a9b044', '#dcc25a', '#b7ac48', '#98a540', '#cfa942'];
    WILLOWS.forEach(function (w, wi) {
      var x = w[0], z = w[1], s = w[2], H = 2.4 * s, la = r() * 6.2832, lean = 0.25 * s, tx = x + Math.cos(la) * lean, tz = z + Math.sin(la) * lean, q, seg = fine ? 13 : 7, cyc = 3.6 * s, R = 2.55 * s;
      K.limb(B, [[x, -0.12, z, 0.56 * s], [x, 0.06, z, 0.49 * s], [x + (tx - x) * 0.06, 0.30 * s, z + (tz - z) * 0.06, 0.385 * s], [x + (tx - x) * 0.3, H * 0.36, z + (tz - z) * 0.3, 0.33 * s], [x + (tx - x) * 0.8, H * 0.75, z + (tz - z) * 0.8, 0.30 * s], [tx, H, tz, 0.29 * s]], 0, 0, bark, seg);
      for (q = 0; q < (fine ? 6 : 3); q++) { var ra = q / 6 * 6.2832 + r() * 0.6, rl = (0.62 + r() * 0.3) * s; K.limb(B, [[x + Math.cos(ra) * 0.2 * s, 0.34 * s, z + Math.sin(ra) * 0.2 * s, 0.17 * s], [x + Math.cos(ra) * 0.44 * s, 0.12 * s, z + Math.sin(ra) * 0.44 * s, 0.12 * s], [x + Math.cos(ra) * rl * 1.25, -0.04, z + Math.sin(ra) * rl * 1.25, 0.04 * s]], 0, 0, bark, 7); }
      for (q = 0; q < 7; q++) {
        var a = q / 7 * 6.2832 + r() * 0.6, o1 = (0.55 + r() * 0.3) * s, o2 = (1.3 + r() * 0.3) * s, o3 = (1.95 + r() * 0.3) * s, tw = (r() - 0.5) * 0.5;
        K.limb(B, [[tx, H * 0.9, tz, 0.17 * s], [tx + Math.cos(a) * o1, H + (0.75 + r() * 0.3) * s, tz + Math.sin(a) * o1, 0.12 * s], [tx + Math.cos(a + tw) * o2, cyc + (0.75 + r() * 0.25) * s, tz + Math.sin(a + tw) * o2, 0.075 * s], [tx + Math.cos(a + tw * 1.6) * o3, cyc + 0.62 * s, tz + Math.sin(a + tw * 1.6) * o3, 0.026 * s]], 0, 0, bark, fine ? 7 : 4);
      }
      B.leaf.clump(tx, cyc + 0.72 * s, tz, 1.75 * s, 0.62 * s, 1.75 * s, fine ? 64 : 18, (fine ? 0.7 : 1.2) * s, tints.slice(0, 5).map(function (c) { return K.tone(c, 0.8); }), 'twig', r);
      // the strands: from the middle outwards, longer and longer
      [[0.75, 14, 1.9], [1.25, 20, 1.5], [1.75, 28, 1.05], [2.15, 38, 0.75], [2.5, 46, 0.55]].forEach(function (ring, ri) {
        var cnt = Math.round(ring[1] * (0.8 + s * 0.2) * (fine ? 1 : 0.55));
        for (var k = 0; k < cnt; k++) {
          var th = (k + r() * 0.9) / cnt * 6.2832, re = (ring[0] + (r() - 0.5) * 0.34) * s, ox = Math.cos(th), oz = Math.sin(th), topY = cyc + (1.42 - 0.17 * ring[0] * ring[0] * 1.0) * s + (r() - 0.5) * 0.3 * s;
          var bottom = Math.max(0.35, ring[2] * (0.65 + r() * 0.9)) * (0.75 + 0.25 * s), wd = (0.52 + r() * 0.3) * s * (fine ? 1 : 1.7), ya = th + (r() - 0.5) * 0.9, px2 = -Math.sin(ya) * wd / 2, pz2 = Math.cos(ya) * wd / 2, phase = r() * 6.2832, tint = K.tone(tints[(r() * 7) | 0], (0.72 + 0.4 * r()) * (0.7 + 0.12 * ri)), fl = (0.05 + r() * 0.22) * s;
          var pts = [[re * 0.42, topY + 0.02 * s, 0], [re * 0.80, topY - 0.02 * s, 0], [re, topY - 0.42 * s, 0], [re + fl * 0.5, (topY + bottom) * 0.48, 0], [re + fl, bottom, 0]], len = 0, i, V = [];
          for (i = 1; i < 5; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i][2] = len; }
          var vs = Math.min(1, len / (3.6 * s)) * 0.98;   // short strands use the lower, fuller end of the picture
          pts.forEach(function (p) { var t = p[2] / len, hang = Math.max(0, topY - p[1]), sh = 0.50 + 0.58 * t, nx = ox, ny = 0.35 + 1.4 * (1 - t) * (1 - t), nz = oz, nl = Math.hypot(nx, ny, nz);
            [-1, 1].forEach(function (sd) { V.push([tx + ox * p[0] + px2 * sd * (i = Math.min(1, 0.45 + t * 2)), p[1], tz + oz * p[0] + pz2 * sd * i, nx / nl, ny / nl, nz / nl, sh, sd < 0 ? 0 : 1, 1 - vs + vs * t, hang * hang * 0.16]); }); });
          for (i = 0; i < 4; i++) [[0, 2, 1], [1, 2, 3]].forEach(function (tri) { tri.forEach(function (vi) { var v = V[i * 2 + vi]; P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); C.push(tint.r * v[6], tint.g * v[6], tint.b * v[6]); UV.push(v[7], v[8]); SW.push(phase, v[9]); }); });
        }
      });
    });
    var mt = S.leafBase(fine); mt.map = strandTexture();
    S.patch(mt, 'strand', function (sh) {
      sh.vertexShader = S.swap(sh.vertexShader, ['#include <common>', 'attribute vec2 aSw;uniform float uClk;\n#include <common>', '#include <begin_vertex>', '#include <begin_vertex>\nfloat sw_=uClk+aSw.x*0.35+position.x*0.25,gu_=0.55+0.45*sin(uClk*0.31+position.z*0.12);transformed.x+=(sin(sw_*1.1)*0.7+sin(sw_*2.3+aSw.x)*0.3)*0.10*aSw.y*gu_;transformed.z+=(cos(sw_*0.9)*0.7+sin(sw_*1.9+aSw.x)*0.3)*0.08*aSw.y*gu_;']);
      sh.fragmentShader = S.leafFrag(sh.fragmentShader);
    });
    var m = new THREE.Mesh(geoFrom(P, N, C, { uv: [UV, 2], aSw: [SW, 2] }), mt); m.castShadow = true; m.receiveShadow = true; ctx.scene.add(m);
  }
  // a boulder with moss on its back and a stone or two at its foot
  function rockAt(B, x, z, rad, seed) {
    B.as('stone').blob(x, rad * 0.22, z, rad, '#8b8576', 0.62, seed).blob(x + rad * 1.05, rad * 0.05, z + rad * 0.45, rad * 0.36, '#9a9382', 0.6, seed + 5).as('grass').blob(x - rad * 0.10, rad * 0.44, z - rad * 0.08, rad * 0.74, '#6b7f38', 0.42, seed + 1).as();
  }
  // bridges, the slab, stepping stones, the sluice walkway
  function buildCrossings(ctx) {
    var B = ctx.B, r = ctx.rng(331), fine = WR.fine, tone = WR.kit.tone, M = new THREE.Matrix4();
    WALKS.forEach(function (w) {
      var alongZ = w.along === 'z', L = alongZ ? w.z1 - w.z0 : w.x1 - w.x0, Wd = alongZ ? w.x1 - w.x0 : w.z1 - w.z0, mx = (w.x0 + w.x1) / 2, mz = (w.z0 + w.z1) / 2, k;
      function at(u, y, v) { return alongZ ? [mx + v, y, mz + u] : [mx + u, y, mz + v]; }
      function bx(u, y, v, lu, h, lv, c, cut) { var p = at(u, y, v); B.box(p[0], p[1], p[2], alongZ ? lv : lu, h, alongZ ? lu : lv, c, 0, cut); }
      if (w.kind === 'stones') {
        var n = Math.max(3, Math.round(L / 0.72));
        for (k = 0; k < n; k++) { var u = -L / 2 + (k + 0.5) * L / n, p = at(u, 0, (r() - 0.5) * 0.18), q = 0.37 + r() * 0.05, a0 = r() * 6; B.as('stone');
          // a flat-topped stone with an uneven edge
          M.makeRotationY(a0).scale(new THREE.Vector3(1 + r() * 0.14, 1, 0.86 + r() * 0.1)).setPosition(p[0], -0.10, p[2]); B.turn([[0, 0], [q * 1.04, 0], [q * 1.06, 0.08], [q, 0.135], [q * 0.90, 0.158], [q * 0.4, 0.168], [0, 0.165]], p[0], 0, p[2], k % 2 ? '#a19a87' : '#938c7b', fine ? 11 : 8, M); B.as('grass').blob(p[0] - 0.2, 0.0, p[2] + 0.12, 0.13, '#6a7a3a', 0.5, 120 + k).as(); }
        return;
      }
      if (w.kind === 'slab') {
        // three long flagstones side by side on two sills
        B.as('stone'); for (k = 0; k < 3; k++) bx(0.02 * (k - 1), 0.085 + 0.004 * k, (k - 1) * (Wd + 0.1) / 3, L - 0.02 * k, 0.13, (Wd + 0.1) / 3 - 0.012, ['#a39b88', '#ada590', '#999280'][k]);
        [-1, 1].forEach(function (e) { bx(e * (L / 2 - 0.22), 0.0, 0, 0.44, 0.10, Wd + 0.34, '#8f8875'); }); B.as();
        return;
      }
      // timber: a deck of planks (arched over the water for bridges) on two bowed beams, with rails
      var planks = Math.round(L / 0.155), bridge = w.kind === 'bridge', arch = bridge ? 0.22 : 0.05; B.as('timber');
      function rise(u2) { return arch * Math.sin((u2 / L + 0.5) * Math.PI); }
      for (k = 0; k < planks; k++) { var t = (k + 0.5) / planks, uu = -L / 2 + t * L, y = 0.1 + rise(uu), pp = at(uu, y, (r() - 0.5) * 0.02), tilt = Math.cos(t * Math.PI) * arch * Math.PI / L;
        var g = new THREE.BoxGeometry(alongZ ? Wd + 0.2 : 0.143, 0.05, alongZ ? 0.143 : Wd + 0.2); if (alongZ) M.makeRotationX(-tilt); else M.makeRotationZ(tilt); M.setPosition(pp[0], pp[1], pp[2]); B.geo(g, M, tone('#94714c', 0.78 + 0.4 * r())); g.dispose(); }
      function rail(off, h, ry, rz, c, ends) { [-1, 1].forEach(function (sd) { var n2 = bridge ? 10 : 1; for (k = 0; k < n2; k++) { var ua = -L / 2 + ends + k / n2 * (L - 2 * ends), ub = -L / 2 + ends + (k + 1) / n2 * (L - 2 * ends), qa = at(ua, h + rise(ua), sd * off), qb = at(ub, h + rise(ub), sd * off), l = Math.hypot(ub - ua, rise(ub) - rise(ua)) + 0.01, g2 = new THREE.BoxGeometry(alongZ ? rz : l, ry, alongZ ? l : rz), an = Math.atan2(rise(ub) - rise(ua), ub - ua); if (alongZ) M.makeRotationX(-an); else M.makeRotationZ(an); M.setPosition((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2, (qa[2] + qb[2]) / 2); B.geo(g2, M, c); g2.dispose(); } }); }
      rail(Wd / 2 - 0.06, 0.0, 0.16, 0.09, '#5f4630', 0.0);
      if (bridge) {
        var pn = Math.max(2, Math.round(L / 0.85)); [-1, 1].forEach(function (sd) {
          for (k = 0; k <= pn; k++) { var u3 = -L / 2 + 0.12 + k / pn * (L - 0.24), y3 = rise(u3), end = k === 0 || k === pn, h3 = end ? 1.12 : 0.92, q3 = at(u3, 0, sd * (Wd / 2 + 0.06)); B.box(q3[0], y3 + h3 / 2, q3[2], end ? 0.10 : 0.065, h3, end ? 0.10 : 0.065, '#6f5237'); if (end) B.turn([[0.075, 0], [0.075, 0.02], [0.045, 0.05], [0.052, 0.09], [0, 0.13]], q3[0], y3 + h3, q3[2], '#7d5f41', fine ? 12 : 6); }
        });
        rail(Wd / 2 + 0.06, 0.94, 0.055, 0.105, '#8a6b49', 0.10); rail(Wd / 2 + 0.06, 0.52, 0.06, 0.03, '#7a5c3e', 0.12);
        [-1, 1].forEach(function (e) { B.as('stone'); bx(e * (L / 2 + 0.12), 0.0, 0, 0.36, 0.13, Wd + 0.3, '#a0987f'); B.as('timber'); });
      } else {
        rail(Wd / 2 + 0.04, 0.62, 0.06, 0.07, '#7a5c3e', 0); [-1, 1].forEach(function (sd) { for (k = 0; k < 3; k++) { var q5 = at(-L / 2 + 0.1 + k * (L - 0.2) / 2, 0.32, sd * (Wd / 2 + 0.04)); B.box(q5[0], q5[1], q5[2], 0.075, 0.64, 0.075, '#6b4f36'); } });
      }
      B.as();
    });
  }
  // where a stream goes under a wall: a dark half-round mouth with a ring of cut stones, on one face of the wall
  function culvert(B, x, z, nx, nz, w, h) {
    var ry = Math.atan2(nx, nz), n = WR.fine ? 9 : 5, k, g = new THREE.CircleGeometry(1, WR.fine ? 18 : 10, 0, Math.PI), M = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationY(ry); g.scale(w / 2 + 0.02, h, 1);
    M.copy(R).setPosition(x + nx * 0.008, -0.01, z + nz * 0.008); B.as('paint').geo(g, M, '#0b0d0a'); g.dispose(); B.as('stone');
    for (k = 0; k < n; k++) { var a = (k + 0.5) / n * Math.PI, cx2 = Math.cos(a) * (w / 2 + 0.10), cy = Math.sin(a) * (h + 0.10), l = Math.PI / n * (Math.abs(Math.sin(a)) * (w / 2 + 0.1) + Math.abs(Math.cos(a)) * (h + 0.1)) - 0.012, key = k === (n - 1) / 2, b = new THREE.BoxGeometry(key ? 0.27 : 0.21, l, 0.11); b.rotateZ(Math.atan2(cy * (w / 2 + 0.1) * (w / 2 + 0.1), cx2 * (h + 0.1) * (h + 0.1))); b.translate(cx2, cy, key ? 0.02 : 0); M.copy(R).setPosition(x, 0, z); B.geo(b, M, ['#b4a98e', '#a59b83', '#bdb297'][k % 3]); b.dispose(); }
    B.as();
  }
  /* The mill: two storeys of warm rubble stone and a loft under a slate roof. Its wheel stands on the yard side (turning
     with the race, stalling when the net is full) beside a door with the garden's name over it; a boarded hoist hangs out
     over the weir side, above the low arch the river comes out of. */
  function buildMill(ctx) {
    var B = ctx.B, K = WR.kit, fine = WR.fine, tone = K.tone, x0 = -8, x1 = -2, z0 = 0, z1 = 11, Hw = 6.0, ridge = 8.6, xc = (x0 + x1) / 2, k, wall = '#b5a585', cut = '#cfc3a4', roofC = '#5a6068', F = K.faces(B, x0, x1, z0, z1), IRON = K.IRON;
    var ww = 0.92, wh = 1.18, W = [[[3.0, 4.3], [1.4, 1.8]], [[9.4, 4.3], [3.8, 4.3], [8.7, 1.8], [4.5, 1.8]], [[3.0, 4.3], [1.6, 1.8]], [[3.2, 4.3], [6.0, 4.3], [8.4, 4.3], [4.2, 1.8]]];
    var door = [1.07, 0.14, 2.13, 2.26], store = [5.35, 0.12, 6.65, 2.32], arch = [0.45, 0, 2.95, 1.62];
    F.forEach(function (f, i) {
      var holes = W[i].map(function (q) { return [q[0] - ww / 2, q[1] - wh / 2, q[0] + ww / 2, q[1] + wh / 2]; }); if (i === 3) holes.push(door); if (i === 1) holes.push(store, arch);
      B.as('rubble'); f.wall(0, 0, f.len, Hw, holes, 0.24, wall);
      W[i].forEach(function (q, j) { var u = q[0] - ww / 2, y = q[1] - wh / 2; B.as('stone'); f.box(u - 0.2, y + wh, u + ww + 0.2, y + wh + 0.24, -0.02, 0.035, tone(cut, 0.95 + (j % 2) * 0.08)); [0, 1, 2].forEach(function (m) { var o = m % 2 ? 0.10 : 0.19, a = y + m * wh / 3 + 0.004, b = a + wh / 3 - 0.008; f.box(u - o, a, u, b, -0.02, 0.022, tone(cut, 0.86 + 0.09 * ((m + j) % 3))); f.box(u + ww, a, u + ww + o, b, -0.02, 0.022, tone(cut, 0.86 + 0.09 * ((m + j + 1) % 3))); });
        f.window(u, y, ww, wh, { frame: '#ece6d6', depth: 0.17, bars: 2, rails: 3, sill: tone(cut, 1.02), lit: 0.72, kind: q[1] > 3 ? 1 : 0.5, seed: 0.13 + i * 0.29 + j * 0.17 }); });
      // a damp foot, a band of cut stone between the floors
      var gaps = i === 3 ? [[-0.05, door[0] - 0.12], [door[2] + 0.12, 7.0], [11.0, 11.05]] : i === 1 ? [[2.95, store[0] - 0.12], [store[2] + 0.12, 11.05]] : [[-0.05, f.len + 0.05]]; B.as('stone'); gaps.forEach(function (q) { if (q[1] - q[0] > 0.2) f.box(q[0], 0, q[1], 0.32, -0.05, 0.06, '#8d8871'); }); f.box(0, 3.16, f.len, 3.29, -0.05, 0.05, tone(cut, 0.94)); B.as();
    });
    [[x0, z0, 1, 1], [x1, z0, -1, 1], [x0, z1, 1, -1], [x1, z1, -1, -1]].forEach(function (q) { K.quoins(B, q[0], q[1], q[2], q[3], 0.05, Hw - 0.02, cut); });
    K.roof(B, x0 - 0.4, z0 - 0.35, x1 + 0.4, z1 + 0.35, Hw, ridge - Hw, 'z', { color: roofC, color2: '#555b62', board: '#7a6a54', ridge: '#7b7466', gable: { color: wall, surf: 'rubble', x0: x0, x1: x1, z0: z0, z1: z1 } });
    if (fine) { B.as('grass'); [[0.62, 1.6, 0.5], [0.30, 4.9, 0.36], [0.78, 7.7, 0.42], [0.18, 9.6, 0.3]].forEach(function (m, i) { var h = m[0], s = i % 2 ? 1 : -1; B.blob(xc + s * 3.4 * (1 - h), Hw + 2.6 * h + 0.06, m[1], m[2], '#6f7c3c', 0.14, 7 + i); }); B.as(); }
    K.chimney(B, -3.3, 9.4, 7.0, ridge + 1.7, 0.86, 0.8, '#a89a7c', 2, 'rubble');
    // little windows high in the gables, and a round one over the weir
    [[F[0], 3.0], [F[2], 3.0]].forEach(function (q, i) { var f = q[0], u = q[1] - 0.36, y = 6.55; B.as('stone'); f.box(u - 0.12, y - 0.1, u + 0.84, y + 0.98, -0.02, 0.035, cut); f.window(u, y, 0.72, 0.88, { frame: '#ece6d6', depth: -0.045, bars: 1, rails: 2, sill: tone(cut, 1.02), lit: 0.5, kind: 1, seed: 0.7 + i * 0.1 }); });
    // the yard door, its step, a lamp, and the garden's name on a board
    var f3 = F[3], f1 = F[1]; B.as('stone'); f3.box(door[0] - 0.24, door[3], door[2] + 0.24, door[3] + 0.26, -0.02, 0.05, tone(cut, 1.04)); [0, 1, 2, 3].forEach(function (m) { var o = m % 2 ? 0.13 : 0.22, a = 0.14 + m * 0.53, b = a + 0.522; f3.box(door[0] - o, a, door[0] - 0.06, b, -0.02, 0.03, tone(cut, 0.88 + 0.08 * (m % 3))); f3.box(door[2] + 0.06, a, door[2] + o, b, -0.02, 0.03, tone(cut, 0.96 - 0.06 * (m % 3))); });
    f3.door(door[0] + 0.05, 0.14, door[2] - door[0] - 0.10, 2.04, '#3f6a68', { planks: 1, frame: '#dcd4bf' }); B.as('stone').bar(x0 - 0.62, 0, 0.86, x0 + 0.1, 0.12, 2.34, '#aba28d').as();
    K.lantern(B, ctx.glow, x0 - 0.30, 2.18, 0.62, 0.8); B.as('metal').rod(x0, 2.44, 0.62, x0 - 0.30, 2.42, 0.62, 0.012, 0.012, IRON, 6).as();
    B.as('timber').box(x0 - 0.05, 3.05, 1.6, 0.06, 0.96, 2.06, '#6f5236').as();
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshLambertMaterial({ map: ctx.signTexture([ctx.T('Millbrook'), ctx.T('Water garden')]), transparent: true, alphaTest: 0.1 }));
    sign.position.set(x0 - 0.092, 3.05, 1.6); sign.rotation.y = -Math.PI / 2; ctx.scene.add(sign);
    // worn millstones leaning on the wall
    [[5.55, 0.56, 0.16, '#a79f8d'], [5.02, 0.44, 0.15, '#98917f']].forEach(function (q, i) { var an = 0.16, cy = q[1] * Math.cos(an) + 0.02, cx2 = x0 - 0.14 - q[1] * Math.sin(an) - i * 0.12, dx = -Math.cos(an), dy = Math.sin(an); B.as('stone').disc(cx2, cy, q[0], dx, dy, 0, q[1], q[2], q[3], fine ? 26 : 12).as('paint').disc(cx2 + dx * (q[2] / 2 + 0.002), cy + dy * (q[2] / 2 + 0.002), q[0], dx, dy, 0, 0.085, 0.012, '#14120f', 12).as('metal'); if (fine) for (k = 0; k < 10; k++) { var a = k / 10 * 6.283, u = [Math.cos(a), Math.sin(a)], r0 = 0.14, r1 = q[1] * 0.92, o = q[2] / 2 + 0.003; function pt(r2) { return [cx2 + dx * o + dy * u[1] * r2, cy + dy * o - dx * u[1] * r2, q[0] + u[0] * r2]; } var A = pt(r0), D = pt(r1); B.rod(A[0], A[1], A[2], D[0], D[1], D[2], 0.009, 0.009, '#5e584c', 4); } B.as(); });
    // the weir side: the store door, and over it the boarded hoist with its chain and a sack of flour
    B.as('stone'); f1.box(store[0] - 0.2, store[3], store[2] + 0.2, store[3] + 0.26, -0.02, 0.05, cut); f1.box(store[0] - 0.1, 0, store[2] + 0.1, 0.12, -0.05, 0.42, '#aba28d'); B.as(); f1.door(store[0] + 0.02, 0.12, store[2] - store[0] - 0.04, 2.14, '#5d6b58', { planks: 1, frame: '#8a7a60' });
    var hz = 5.0, bx0 = x1 - 0.05, bx1 = x1 + 1.15, by0 = 4.42, by1 = 5.98, brd = '#96805f'; B.as('board').bar(bx0, by0, hz - 0.9, bx1, by1, hz + 0.9, brd, 0).as('timber'); [[bx1 + 0.012, hz - 0.9], [bx1 + 0.012, hz + 0.9]].forEach(function (q) { B.box(q[0] - 0.03, (by0 + by1) / 2, q[1], 0.09, by1 - by0, 0.09, '#6b5236'); }); B.bar(bx0, by0 - 0.09, hz - 0.96, bx1 + 0.05, by0, hz + 0.96, '#6b5236'); [-0.75, 0.75].forEach(function (d) { B.rod(x1, 3.5, hz + d, bx1 - 0.12, by0 - 0.06, hz + d, 0.055, 0.055, '#6b5236', 6); });
    B.as('paint').bar(bx1 - 0.005, 4.72, hz - 0.42, bx1 + 0.02, 5.62, hz + 0.42, '#2a2119', 0).as('timber'); for (k = 0; k < 5; k++) B.bar(bx1 + 0.012, 4.72, hz - 0.42 + k * 0.168 + 0.006, bx1 + 0.045, 5.62, hz - 0.42 + (k + 1) * 0.168 - 0.006, tone('#7f8a72', 0.86 + 0.22 * ((k * 3) % 5) / 5)); B.as();
    K.roof(B, x1 - 0.75, hz - 1.08, bx1 + 0.22, hz + 1.08, by1, 0.78, 'x', { color: roofC, t: 0.06, board: '#7a6a54', ridge: '#7b7466', gable: { color: brd, surf: 'board', x0: x1, x1: bx1, z0: hz - 0.9, z1: hz + 0.9 } });
    B.as('timber').bar(bx1 - 0.1, 6.28, hz - 0.06, bx1 + 0.62, 6.42, hz + 0.06, '#5f4830').as('metal').disc(bx1 + 0.48, 6.18, hz, 0, 0, 1, 0.12, 0.05, IRON, 14).rod(bx1 + 0.60, 6.18, hz, bx1 + 0.60, 3.02, hz, 0.011, 0.011, '#4a4640', 5).as('cloth').turn([[0, 0], [0.20, 0.0], [0.27, 0.08], [0.28, 0.30], [0.22, 0.50], [0.07, 0.60], [0.06, 0.63], [0.12, 0.72], [0.09, 0.73], [0, 0.66]], bx1 + 0.60, 2.36, hz, '#cbb98f', fine ? 16 : 8).as();
    // the tailrace: the river comes out under a low arch
    B.as('paint').bar(x1 - 0.9, -0.05, 7.95, x1 - 0.24, 1.75, 10.65, '#0c0e0c', 0).as(); K.arch(B, x1 - 0.20, 10.55, x1 - 0.20, 8.05, 0.55, 1.62, 0.40, 0.14, wall, 'rubble');
    B.as('stone'); var nv = 13; for (k = 0; k < nv; k++) { var a4 = (k + 0.5) / nv * Math.PI, ra = 1.23, rb = 0.98, vy = 0.55 + Math.sin(a4) * rb, vz = 9.3 + Math.cos(a4) * ra, key = k === (nv - 1) / 2, vg = new THREE.BoxGeometry(0.10, Math.PI / nv * 1.10 - 0.012, key ? 0.34 : 0.25); vg.rotateX(-Math.atan2(Math.sin(a4) * ra, Math.cos(a4) * rb)); B.add(vg, tone(cut, 0.88 + 0.1 * (k % 3)), x1 + 0.03, vy, vz); } [8.06, 10.54].forEach(function (z) { B.box(x1 + 0.03, 0.27, z, 0.10, 0.56, 0.30, tone(cut, 0.9)); }); B.as();
    culvert(B, x0, 10.4, -1, 0, 1.15, 0.52);
    /* the wheel: two rims of curved timbers with iron straps, eight arms a side, sixteen floats, an oak shaft bound with
       iron; it turns about x */
    var wb = new WR.Builder(), R = 1.5, nP = 16, oak = '#5b4936', M = new THREE.Matrix4(), sg = fine ? 48 : 24, ax = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
    wb.as('timber'); [-0.55, 0.55].forEach(function (ox) {
      var m = ax.clone().setPosition(ox, 0, 0); wb.turn([[1.29, -0.045], [1.50, -0.045], [1.50, 0.045], [1.29, 0.045], [1.29, -0.045]], ox, 0, 0, oak, sg, m); if (fine) wb.turn([[0.62, -0.03], [0.72, -0.03], [0.72, 0.03], [0.62, 0.03], [0.62, -0.03]], ox, 0, 0, tone(oak, 0.9), 32, m);
      for (k = 0; k < 8; k++) { var a2 = k / 8 * 6.2832 + 0.2, g2 = new THREE.BoxGeometry(0.085, R - 0.12, 0.115); g2.translate(0, (R - 0.12) / 2, 0); g2.rotateX(-a2); g2.translate(ox * 0.97, 0, 0); wb.geo(g2, M.identity(), tone(oak, 0.86 + 0.06 * (k % 4)), 0, false, 1); g2.dispose(); }
      wb.as('metal'); for (k = 0; k < 8; k++) { var a5 = k / 8 * 6.2832 + 0.2 + Math.PI / 8, g5 = new THREE.BoxGeometry(0.02, 0.07, 0.30); g5.translate(0, 1.395, 0); g5.rotateX(-a5); g5.translate(ox + (ox > 0 ? 0.052 : -0.052), 0, 0); wb.geo(g5, M.identity(), '#3b3937'); g5.dispose(); } wb.as('timber');
    });
    for (k = 0; k < nP; k++) { var a3 = k / nP * 6.2832; [[0, 1.27, 0.50, 0.035, 0], [0.09, 1.08, 0.24, 0.03, 0.75]].forEach(function (q, i) { if (i && !fine) return; var g3 = new THREE.BoxGeometry(1.03, q[2], q[3]); if (q[4]) g3.rotateX(q[4]); g3.translate(0, q[1], q[0]); g3.rotateX(-a3); wb.geo(g3, M.identity(), tone(k % 2 ? '#6d6040' : '#5f5a38', 0.95), 0, false, 0); g3.dispose(); }); }
    wb.rod(-0.82, 0, 0, 0.82, 0, 0, 0.19, 0.19, tone(oak, 0.8), fine ? 16 : 10).as('metal'); [-0.72, -0.34, 0.34, 0.72].forEach(function (x) { wb.disc(x, 0, 0, 1, 0, 0, 0.205, 0.07, '#383634', 18); }); wb.rod(-1.0, 0, 0, 1.0, 0, 0, 0.055, 0.055, '#4a4744', 10).as();
    wheel = wb.mesh(); wheel.position.set(-8.85, 1.35, 9.3); wheel.receiveShadow = true; ctx.scene.add(wheel);
    // the wheel pit's stone sides, with the bearing blocks the shaft rests on
    B.as('rubble').bar(-9.84, -0.05, 7.40, -9.60, 0.42, 11.05, '#8a816c').bar(-9.8, -0.05, 11.02, -7.95, 0.5, 11.2, '#8a816c').as('stone'); for (k = 0; k < 6; k++) B.box(-9.72, 0.455, 7.40 + (k + 0.5) * 0.625, 0.36, 0.075, 0.615, tone('#aca28c', 0.9 + 0.05 * (k % 4)));
    B.bar(-9.92, 0.4, 9.02, -9.56, 1.12, 9.58, '#a19781').bar(-9.96, 1.12, 8.98, -9.52, 1.19, 9.62, '#b3a98f').bar(-8.12, 0.95, 9.0, -7.95, 1.20, 9.6, '#a19781').as('metal').bar(-9.86, 1.19, 9.13, -9.66, 1.29, 9.47, '#34332f').turn([[0, -0.1], [0.115, -0.1], [0.115, 0.1], [0, 0.1]], 0, 0, 0, '#34332f', 14, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(-9.76, 1.35, 9.3)).as();
  }
  /* The sluice: two stone piers with capstones, a timber frame, a board that slides up between them on two toothed irons,
     and a handwheel that spins while it does. */
  function buildSluice(ctx) {
    var B = ctx.B, K = WR.kit, fine = WR.fine, k;
    [[12.0, -3.75], [13.75, -3.75]].forEach(function (p, i) { B.as('stone').box(p[0], 0.06, p[1], 0.62, 0.20, 0.62, '#8d8671');
      for (var q = 0; q < 4; q++) B.box(p[0], 0.265 + q * 0.21, p[1], 0.50 + (q % 2) * 0.02, 0.204, 0.50 + ((q + 1) % 2) * 0.02, ['#aca28b', '#9f957f', '#b4a992', '#a69c85'][(q + i) % 4]);
      B.box(p[0], 1.105, p[1], 0.64, 0.08, 0.64, '#c0b59b').box(p[0], 1.165, p[1], 0.44, 0.04, 0.44, '#b7ac93').as(); });
    B.as('timber'); [12.0, 13.75].forEach(function (x) { B.box(x, 1.52, -3.75, 0.15, 0.70, 0.15, '#76573a'); }); B.box(12.875, 1.80, -3.75, 2.2, 0.17, 0.20, '#7f5f40').box(12.875, 1.50, -3.75, 1.6, 0.09, 0.10, '#6b4f35'); [12.27, 13.48].forEach(function (x, i) { B.rod(x - (i ? -0.18 : 0.18), 1.52, -3.75, x + (i ? -0.1 : 0.1), 1.74, -3.75, 0.035, 0.035, '#6b4f35', 6); });
    B.as('metal').bar(12.72, 1.885, -3.87, 13.03, 1.92, -3.63, '#33322f').turn([[0, 0], [0.075, 0], [0.06, 0.05], [0.035, 0.08], [0.035, 0.22], [0, 0.22]], 12.875, 1.90, -3.75, '#33322f', 12).as();
    var bb = new WR.Builder(); bb.as('timber'); for (k = 0; k < 5; k++) bb.box(0, -0.4 + k * 0.19, 0, 1.3, 0.183, 0.07, K.tone('#7a6244', 0.82 + 0.1 * (k % 3))); [-0.45, 0.45].forEach(function (x) { bb.box(x, 0.0, 0.05, 0.10, 0.94, 0.04, '#5a4630'); }); bb.as('metal'); [-0.12, 0.12].forEach(function (x) { bb.box(x, 0.42, 0.055, 0.045, 1.72, 0.03, '#454340'); if (fine) for (k = 0; k < 18; k++) bb.box(x, 0.46 + k * 0.045, 0.078, 0.045, 0.02, 0.018, '#5a5752', 0, 0); }); bb.as();
    sluiceBoard = bb.mesh(); sluiceBoard.position.set(12.875, 0.42, -3.75); sluiceBoard.castShadow = false; ctx.scene.add(sluiceBoard);
    var wb = new WR.Builder(), M = new THREE.Matrix4(), g = new THREE.TorusGeometry(0.32, 0.026, fine ? 9 : 6, fine ? 36 : 20); g.rotateX(Math.PI / 2); wb.as('paint').geo(g, M.identity(), '#a03426', 0, true); g.dispose();
    for (k = 0; k < 5; k++) { var a = k / 5 * 6.2832; wb.pipe([[0, 0, 0], [Math.cos(a + 0.12) * 0.17, 0.018, Math.sin(a + 0.12) * 0.17], [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32]], 0.018, '#a03426', 6); } wb.turn([[0, -0.05], [0.06, -0.05], [0.06, 0.03], [0.03, 0.05], [0, 0.05]], 0, 0, 0, '#8a2b20', 12).as('timber').turn([[0, 0], [0.02, 0], [0.026, 0.05], [0.018, 0.12], [0, 0.125]], 0.32, 0.02, 0, '#8a6844', 9).as();
    sluiceWheel = wb.mesh(); sluiceWheel.position.set(12.875, 2.13, -3.75); ctx.scene.add(sluiceWheel);
  }
  // the nets across the ends of the water: a frame, a mesh bag that bellies out as it fills, and a heap of leaves in it
  function buildNets(ctx) {
    NETS.forEach(function (nt, k) {
      var p = nt.panel, len = Math.hypot(p[2] - p[0], p[3] - p[1]), alongX = Math.abs(p[2] - p[0]) > Math.abs(p[3] - p[1]);
      var v = WR.kit.net(ctx.B, ctx.scene, (p[0] + p[2]) / 2, (p[1] + p[3]) / 2, len / 2 - 0.07, !alongX);
      v.heap.position.set(alongX ? nt.x : p[0] - 0.5, 0.0, alongX ? p[1] - 0.45 : nt.z); v.heap.scale.set(alongX ? len * 0.8 : 0.85, 0.2, alongX ? 0.85 : len * 0.8);
      netVis[k] = { panel: v.panel, heap: v.heap, fill: 0 };
    });
  }
  // the weir: cut stones the water slides over, between two piers, and boulders in the froth below it
  function buildWeir(ctx) {
    var B = ctx.B, r = ctx.rng(341), k; B.as('stone'); for (k = 0; k < 4; k++) B.box(18.0 + (r() - 0.5) * 0.02, -0.035, 6.95 + k * 0.7, 0.62, 0.10, 0.68, ['#a59c88', '#989078', '#aca38d', '#9f967f'][k]);
    [6.38, 9.62].forEach(function (z) { B.box(18.0, 0.42, z, 0.68, 0.95, 0.42, '#a89e87').box(18.0, 0.93, z, 0.78, 0.09, 0.52, '#bdb298'); });
    [[19.2, 7.2, 0.3], [19.7, 9.3, 0.42], [21.2, 7.0, 0.5], [22.6, 10.2, 0.45], [20.6, 9.9, 0.28], [24.0, 7.9, 0.4]].forEach(function (q, i) { B.blob(q[0], 0.03, q[1], q[2], i % 2 ? '#8b8576' : '#97907e', 0.6, 720 + i); }); B.as();
    // where the streams slip under the walls
    culvert(B, -6.0, -13.75, 0, 1, 1.8, 0.62); [-1, 1].forEach(function (s) { culvert(B, -15.0, s * 0.25, 0, s, 1.6, 0.55); culvert(B, 12.8, s * 0.25, 0, s, 1.2, 0.5); });
  }
  // lanterns on iron posts; at dusk each has a glow round it and a pool of light under it
  function buildLanterns(ctx) {
    var glow = new THREE.Group(), tex = new THREE.CanvasTexture(WR.kit.canvas(128, function (g, n) { var h = n / 2, q = g.createRadialGradient(h, h, 1, h, h, h); q.addColorStop(0, 'rgba(255,236,190,1)'); q.addColorStop(0.14, 'rgba(255,214,140,.55)'); q.addColorStop(0.45, 'rgba(255,186,96,.15)'); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); })); tex.encoding = THREE.sRGBEncoding;
    var sm = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }), pm = new THREE.MeshBasicMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), pg = new THREE.PlaneGeometry(5.2, 5.2); pg.rotateX(-Math.PI / 2);
    LANTERNS.concat([[-8.3, 0.62, 2.18]]).forEach(function (l) { var h = l[2] || 2.05, s; if (!l[2]) WR.kit.lampPost(ctx.B, ctx.glow, l[0], l[1], h - 0.19); s = new THREE.Sprite(sm); s.scale.set(1.9, 1.9, 1); s.position.set(l[0], h, l[1]); glow.add(s); s = new THREE.Mesh(pg, pm); s.position.set(l[0], 0.03, l[1]); glow.add(s); });
    glow.visible = false; ctx.scene.add(glow); duskMesh = glow;
  }
  // beyond the walls: autumn trees on every side, hills in the haze, and the river running off through the fields
  function buildDistance(ctx) {
    function clear(x, z) { return x > 16 && Math.abs(z - (x < 31 ? 8 + (x - 18) * 0.30 : 12 + (x - 31) * 0.22)) < 4.5; }
    WR.kit.country(ctx, { x: -1, z: 0.5, rx: 33, rz: 28, n: 40, spread: 0.55, seed: 401, skip: clear });
    var B = ctx.B, K = WR.kit, r = ctx.rng(407), k, g = K.tone('#8a9a4c', 1); if (B.leaf) for (k = 0; k < (WR.fine ? 90 : 30); k++) { var x = 19.5 + r() * 18, s = r() < 0.5 ? -1 : 1, z = (x < 21 ? 8 + (x - 18) * 0.1 : x < 25 ? 8.3 + (x - 21) * 0.3 : x < 31 ? 9.5 + (x - 25) * 0.42 : 12 + (x - 31) * 0.22) + s * (1.5 + r() * 0.7); if (r() < 0.3) K.rushes(B, x, z, 0.9 + r() * 0.5, r); else K.tuft(B, x, z, 0.4 + r() * 0.3, r, g); }
  }
  // mallards: three drakes and three ducks, each kind one draw call
  function buildDucks(ctx) {
    function duck(drake) {
      var b = new WR.Builder(), M = new THREE.Matrix4().makeRotationX(Math.PI / 2), body = drake ? '#b9b3a4' : '#8f7350', back = drake ? '#7b6a55' : '#6e553a'; b.as('cloth');
      // the body lies along z, breast forward (-z), its tail turned up behind
      function hull(prof, x, y, z, sx, sy, c) { b.turn(prof, x, y, z, c, 14, M.clone().scale(new THREE.Vector3(sx, 1, sy)).setPosition(x, y, z)); }
      hull([[0, -0.165], [0.045, -0.155], [0.085, -0.11], [0.102, -0.03], [0.098, 0.05], [0.072, 0.12], [0.036, 0.175], [0, 0.20]], 0, 0.055, 0.02, 1, 0.76, body);
      b.ball(0, 0.066, -0.095, 0.082, 0.066, 0.075, drake ? '#5a3524' : '#8a6c48', 12); [-1, 1].forEach(function (s) { b.ball(s * 0.072, 0.082, 0.045, 0.034, 0.046, 0.125, back, 10).as('paint').box(s * 0.105, 0.078, 0.085, 0.008, 0.026, 0.05, '#2f5fa8', 0, 0).as('cloth'); });
      b.ball(0, 0.10, 0.19, 0.036, 0.018, 0.055, drake ? '#23221f' : '#7a6042', 8); if (drake) b.pipe([[0, 0.112, 0.185], [0, 0.135, 0.20], [0, 0.142, 0.182]], 0.008, '#1c1b19', 5);
      var head = drake ? '#1f5a3c' : '#8a6e4b'; b.rod(0, 0.08, -0.115, 0, 0.185, -0.15, 0.044, 0.036, head, 10); if (drake) b.turn([[0.045, 0], [0.0455, 0.012], [0.043, 0.014]], 0, 0.118, -0.128, '#f2efe6', 12); b.ball(0, 0.200, -0.158, 0.043, 0.046, 0.054, head, 12);
      b.as('paint').ball(0, 0.186, -0.222, 0.021, 0.009, 0.042, drake ? '#d9b63a' : '#b8813c', 8); [-1, 1].forEach(function (s) { b.ball(s * 0.037, 0.210, -0.176, 0.007, 0.008, 0.008, '#0c0b0a', 6); }); b.as(); return b.mesh().geometry;
    }
    var mt = WR.surf.skin(), D = [duck(true), duck(false)].map(function (g) { var m = new THREE.InstancedMesh(g, mt, 3); m.visible = false; m.frustumCulled = false; m.castShadow = true; ctx.scene.add(m); return m; });
    ducks = { visible: false, count: 4, kinds: D, show: function (on, n) { this.visible = on; this.count = n; D.forEach(function (m) { m.visible = on; m.count = n / 2; }); } };
    var r = ctx.rng(433), ponds = [[12.0, -7.0, 2.4, 1.6], [12.0, -7.0, 1.6, 1.1], [3.0, -9.4, 1.9, 1.3], [3.0, -9.4, 1.2, 0.9], [15.6, 8.0, 1.1, 1.0], [15.6, 8.0, 0.7, 0.6]];
    for (var k = 0; k < 6; k++) duckData.push({ p: ponds[k], a: r() * 6.28, w: (0.06 + r() * 0.05) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, weir: k >= 4 });
  }

  /* ---------- the long-handled net (the story's tool) ---------- */
  var pole = null, poleDip = 0, poleT = 0, poleSweep = 0, poleCatch = 0;
  function poleModel(kit, vm, scene) {
    var K = WR.kit, grp = new THREE.Group(), skin = kit.out, b = new WR.Builder(), k; b.as('timber').rod(0, 0, 0, 0, 0, 1, 0.017, 0.015, '#c49a5e', 10); [0.24, 0.5, 0.76].forEach(function (z) { b.disc(0, 0, z, 0, 0, 1, 0.0195, 0.006, '#9a7440', 10); }); b.as();
    var shaft = b.mesh(skin); grp.add(shaft);
    var hoop = new THREE.Group(), h = new WR.Builder(), M = new THREE.Matrix4(), tor = new THREE.TorusGeometry(0.27, 0.012, 7, 36); tor.rotateX(Math.PI / 2); h.as('metal').geo(tor, M, '#4a4640', 0, true); tor.dispose(); h.as('cloth'); for (k = 0; k < 22; k++) { var a = k / 22 * 6.2832; h.disc(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27, -Math.sin(a), 0, Math.cos(a), 0.017, 0.016, '#d8cfae', 7); } h.as(); hoop.add(h.mesh(skin));
    var prof = [[0.268, 0], [0.262, -0.08], [0.235, -0.18], [0.18, -0.27], [0.10, -0.325], [0.0, -0.345]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), bagG = new THREE.LatheGeometry(prof, 24), uv = bagG.attributes.uv; for (k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 14, uv.getY(k) * 5);
    var tx = new THREE.CanvasTexture(K.canvas(64, function (c, n) { c.clearRect(0, 0, n, n); c.strokeStyle = '#efe6cc'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(n, n); c.moveTo(n, 0); c.lineTo(0, n); c.stroke(); c.fillStyle = '#fff8e4'; [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill(); }); })); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; tx.encoding = THREE.sRGBEncoding;
    var bag = new THREE.Mesh(bagG, new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: kit.lin('#e0d7ba') })); hoop.add(bag);
    var catchM = K.heap(WR.rng(77)); catchM.scale.set(0.34, 0.42, 0.34); catchM.position.y = -0.24; catchM.visible = false; hoop.add(catchM);
    grp.add(hoop);
    var fists = [1, -1].map(function (sd) { var f = kit.fist(sd, kit.out), arm = kit.arm(1, kit.out); grp.add(f); grp.add(arm); return { fist: f, arm: arm, side: sd }; });
    scene.add(grp); grp.visible = false;
    pole = { grp: grp, shaft: shaft, hoop: hoop, catchM: catchM, fists: fists };
    return grp;
  }
  var PA = new THREE.Vector3(), PB = new THREE.Vector3(), PQ = new THREE.Vector3(), PQ2 = new THREE.Vector3(), PT = new THREE.Vector3();
  function poseNet(ctx, tx, tz, y, rx, rz, raise) {
    if (!pole) return; var p = ctx.p, eye = ctx.camera.position;
    PA.set(p.x + rx * 0.26 + Math.sin(-p.yaw) * 0.15, p.y + p.eye - 0.45 - (1 - raise) * 0.4, p.z + rz * 0.26 + -Math.cos(p.yaw) * 0.15);
    PB.set(tx, y + 0.02, tz);
    var dl = PA.distanceTo(PB), dx = (PB.x - PA.x) / dl, dy = (PB.y - PA.y) / dl, dz = (PB.z - PA.z) / dl;
    PQ.set(PA.x - dx * 0.35, PA.y - dy * 0.35, PA.z - dz * 0.35);
    pole.shaft.position.copy(PQ); pole.shaft.lookAt(PB); pole.shaft.scale.z = PQ.distanceTo(PB) - 0.25;
    pole.hoop.position.set(tx - dx * 0.0, y + 0.02, tz); pole.hoop.rotation.set(0, -p.yaw, 0);
    pole.fists.forEach(function (G, n) {
      PQ2.set(PA.x + dx * (n ? 0.5 : 0.02), PA.y + dy * (n ? 0.5 : 0.02), PA.z + dz * (n ? 0.5 : 0.02));
      PQ.set(eye.x + rx * (n ? -0.30 : 0.36) - dx * 0.05, eye.y - (n ? 0.44 : 0.40), eye.z + rz * (n ? -0.30 : 0.36) - dz * 0.05); WR.vmKit.hold(G.fist, G.side, PQ2, PT.set(-dx, -dy, -dz), PQ, G.arm, true);
    });
  }
  function useNet(dt, ctx, held, how) {
    var s = ctx.state.story, p = ctx.p, X = ctx.X, L = ctx.leaves, T = ctx.T;
    if (how.alt) { s.poleMode = s.poleMode === 'push' ? 'skim' : 'push'; ctx.refresh(); ctx.Audio.click(); ctx.changed(); }
    var ax = how.ahead.x, az = how.ahead.z, rx = how.right.x, rz = how.right.z, fwd = how.fwd, d = 3.0;
    if (fwd.y < -0.03) d = (p.y + p.eye) / -fwd.y * Math.hypot(fwd.x, fwd.z);
    d = Math.max(1.4, Math.min(4.2, d));
    var free = L.freeDist(p.x, p.z, ax, az, d + 0.2) - 0.2; if (d > free) d = Math.max(0.7, free);
    poleDip += ((held ? 1 : 0) - poleDip) * Math.min(1, dt * 8);
    poleSweep += dt * (held ? 5.2 : 0);
    var sw = Math.sin(poleSweep) * 0.35 * poleDip, tx = p.x + ax * d + rx * sw, tz = p.z + az * d + rz * sw, c = cellOf(tx, tz), onW = c >= 0 && WAT[c];
    var y = (onW ? 0.02 : 0.08) + (1 - poleDip) * 0.4;
    poleCatch = Math.max(0, poleCatch - dt * 0.8); if (pole) pole.catchM.visible = poleCatch > 0.05;
    poseNet(ctx, tx, tz, y, rx, rz, how.raise);
    var vm = ctx.vm; if (vm && vm.ring) { vm.ring.visible = true; vm.ring.position.set(tx, 0.045, tz); vm.setRing(0.55); }
    if (!held) { poleT = 0; return null; }
    poleT -= dt; if (poleT > 0) return { hits: 0, scrape: false };
    poleT = 0.3;
    var ai = ctx.area, n = 0;
    if (s.poleMode === 'push') {
      X.eachIn(tx - 0.7, tz - 0.7, tx + 0.7, tz + 0.7, function (i) { if (X.st[i] > X.AWAKE || X.py[i] > 0.4) return; var qx = X.px[i] - tx, qz = X.pz[i] - tz; if (qx * qx + qz * qz > 0.49) return; X.wake(i); X.vx[i] = ax * 0.95 + qx * 0.3; X.vz[i] = az * 0.95 + qz * 0.3; n++; });
      if (n) ctx.Audio.noise(900, 0.9, 0.18, 0.02);
    } else {
      var room = ctx.room(), max = Math.min(room, 16);
      if (max <= 0) { if (!s.fullSaid) { ctx.say(T('The sack is full: empty it in a bin')); s.fullSaid = 1; } ctx.Audio.full(); return { hits: 0 }; }
      s.fullSaid = 0;
      X.eachIn(tx - 0.6, tz - 0.6, tx + 0.6, tz + 0.6, function (i) {
        if (n >= max || X.st[i] > X.AWAKE || X.area[i] !== ai) return; var lc = X.lcell[i]; if (lc < 0 || !WAT[lc]) return;
        var qx = X.px[i] - tx, qz = X.pz[i] - tz; if (qx * qx + qz * qz > 0.36) return; if (X.toBag(i)) n++;
      });
      if (n) { ctx.Audio.grab(Math.min(1, n / 12)); ctx.Audio.noise(1100, 0.8, 0.16, 0.025); poleCatch = 1; }
      else if (onW) ctx.Audio.noise(700, 1.2, 0.12, 0.012);
    }
    return { hits: n, scrape: n > 0 };
  }

  /* ---------- sound ---------- */
  var snd = null, sndT = 0, babF = 1150, quackT = 6, lastPaddle = 0;
  function initSound(A) {
    snd = { brook: A.loop('bandpass', 1150, 0.9), roar: A.loop('lowpass', 420, 0.7), hiss: A.loop('highpass', 3200, 0.5) };
  }
  function soundTick(dt, ctx) {
    sndT += dt; if (sndT < 0.1 || !snd || !snd.brook) return; var step = sndT; sndT = 0;
    var A = ctx.Audio, ac = A.ctx(); if (!ac) return; var t = ac.currentTime, p = ctx.p, c = cellOf(p.x, p.z), df = c >= 0 && DISTF ? DISTF[c] * CELL / 3 : 20;
    var near = Math.max(0, 1 - df / 9), on = ctx.playing ? 1 : 0.6;
    babF += (Math.random() - 0.5) * 240 * step * 4; babF = Math.max(850, Math.min(1550, babF + (1150 - babF) * 0.05));
    snd.brook.f.frequency.setTargetAtTime(babF, t, 0.08); snd.brook.g.gain.setTargetAtTime(0.05 * near * near * on, t, 0.3);
    var st = ctx.state, srcs = [[-8.85, 9.3, 1], [17.8, 8.0, 1.2]]; if (st.story.sluice) srcs.push([12.85, -3.6, 0.9]);
    var roar = 0; srcs.forEach(function (q) { var d = Math.hypot(p.x - q[0], p.z - q[1]); roar = Math.max(roar, q[2] * Math.max(0, 1 - d / 13)); });
    snd.roar.g.gain.setTargetAtTime(0.06 * roar * roar * on, t, 0.4); snd.hiss.g.gain.setTargetAtTime(0.012 * roar * roar * on, t, 0.4);
    if (ducks && ducks.visible) { quackT -= step; if (quackT <= 0) { quackT = 5 + Math.random() * 10; var dd = 1e9; duckData.forEach(function (q) { if (!q.weir || ducks.count > 4) dd = Math.min(dd, Math.hypot(p.x - q.x, p.z - q.z)); });
      if (dd < 22) { var v = 0.028 * Math.max(0.2, 1 - dd / 22), f0 = 560 + Math.random() * 80; A.tone('sawtooth', f0, f0 * 0.72, 0.11, v); A.tone('sawtooth', f0 * 0.96, f0 * 0.7, 0.12, v * 0.9, 0.16); } } }
  }

  /* ---------- the look, saved in state.story.look ---------- */
  function applyLook(ctx, n) {
    if (n > 0 && LOOKS[n]) ctx.setLook(LOOKS[n]);
    if (duskMesh) duskMesh.visible = n >= 2;
    if (ducks) ducks.show(n >= 1, n >= 2 ? 6 : 4);
  }

  /* ---------- the plan ---------- */
  var plan = WR.PLANS.brook = {
    name: 'Millbrook',
    premise: 'An old mill\'s water garden: let the brook carry the leaves to its nets.',
    intro: 'The old mill garden opens at the weekend, and its brook is choked with leaves.',
    introDo: function (touch, pad) { return pad ? 'Hold {k} to push leaves into the race: the water carries them to the mill net' : touch ? 'Hold Rake to push leaves into the race: the water carries them to the mill net' : 'Hold the left mouse button to push leaves into the race: the water carries them to the mill net'; },
    card: { color: '#3f6b6a' },
    grid: { x0: -21, z0: -15, w: 160, h: 124 },
    grounds: [
      { id: 'cobble', surf: 'cobble', friction: 3.6, map: '#9d9585' },
      { id: 'lawn', surf: 'lawn', friction: 7.5, map: '#7fa456' },
      { id: 'flag', surf: 'flag', friction: 3.2, map: '#bdb29c' },
      { id: 'water', surf: 'water', friction: 0.6, map: '#4f8a9a' },
      { id: 'gravel', surf: 'gravel', friction: 6.0, map: '#cdbf9c' },
      { id: 'board', surf: 'board', friction: 0.6, map: '#4f8a9a', step: 'wood' }
    ],
    areas: [
      { id: 'yard', name: 'Mill Yard', x0: -20, x1: -8, z0: 0, z1: 11, ground: COBBLE, leaves: 260, units: 220, cost: 0, need: null, bonus: 50, dense: 1.2, open: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', pal: ['#d9a23a', '#c9822c', '#b8692a', '#e3bd55', '#8f5a2a'] },
      { id: 'willow', name: 'Willow Bank', x0: -20, x1: -2, z0: -14, z1: 0, ground: LAWN, leaves: 600, units: 600, cost: 120, need: [MY, 0.5], bonus: 140,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#d8c24a', '#c9a83a', '#b9b04a', '#e6cf6a', '#9c8a32'] },
      { id: 'ponds', name: 'Lily Ponds', x0: -2, x1: 18, z0: -14, z1: 0, ground: FLAG, leaves: 800, units: 1100, cost: 380, need: [WB, 0.5], bonus: 260,
        reward: 'swift', rewardName: 'Clear channels', rewardText: 'Every current runs 30% faster', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'weir', name: 'The Weir', x0: -2, x1: 18, z0: 0, z1: 15, ground: LAWN, leaves: 1000, units: 1900, cost: 800, need: [LP, 0.5], bonus: 500,
        reward: 'crown', rewardName: 'Keeper of the mill', rewardText: 'Millbrook is ready for the weekend', pal: ['#b07a3c', '#96602c', '#c79a52', '#d9a23a', '#7d5630'] }
    ],
    first: MY, reveal: WB,
    gates: [{ area: WB, axis: 'x', x: -11.5, z: 0 }, { area: LP, axis: 'z', x: -2, z: -5, from: WB }, { area: WEIR, axis: 'x', x: 5, z: 0, from: LP }],
    bins: [{ area: MY, x: -19.05, z: 10.05 }, { area: WB, x: -8.7, z: -0.95 }, { area: LP, x: 8.5, z: -0.95 }, { area: WEIR, x: -1.3, z: 0.95 }, { area: WEIR, x: 6.5, z: 14.05 }],
    chutes: NETS.map(function (nt, k) { var c = { area: nt.area, x: nt.x, z: nt.z, kind: 'net', name: nt.name, half: nt.half, reach: nt.reach, axis: nt.axis, draw: false }; Object.defineProperty(c, 'cap', { get: function () { return capOf(k); }, enumerable: true }); return c; }),
    trees: [[-18.3, 2.2, 0.9], [-18.4, -12.4, 0.95], [-3.6, -1.8, 0.85], [-4.2, -12.2, 0.8], [12.6, -12.7, 0.8], [3.2, -2.4, 0.8], [5.2, 12.6, 1.0], [16.0, 12.8, 0.9], [9.6, 3.6, 0.75]],
    benches: [[-17.6, -4.0, 1], [6.8, -2.2, 0], [13.4, 12.8, 0]],
    canopy: ['#c9a23a', '#d98a2b', '#a9ad3d', '#b8642a', '#e2b53c', '#8fa040', '#cf6f2a'],
    overlays: [{ ground: GRAVEL, y: 0.012, gates: true, rects: [[-12.0, -10.75, -7.5, -0.25], [-12.0, -10.75, -13.75, -10.5], [-1.75, 11.5, -3.9, -3.0], [4.4, 5.6, -3.0, -0.25], [4.4, 5.6, 0.25, 4.0], [2.5, 5.6, 4.0, 5.0], [2.5, 3.75, 5.0, 7.1], [2.5, 3.75, 10.9, 12.0], [3.75, 5.9, 11.2, 12.0]] }],
    gateGround: GRAVEL,
    spawn: { x: -14.5, z: 8.8, yaw: -1.05 },
    walls: function (W) {
      W.z(-20, -14.25, 11.25); W.x(-14, -20.25, 18.25); W.z(18, -14.25, 15.25, [8]); W.x(11, -20.25, -8); W.x(15, -2.25, 18.25); W.z(-2, 11.25, 15.25);
      W.x(0, -20.25, -8, [-11.5]); W.x(0, -2, 18.25, [5]); W.z(-2, -14.25, 0.25, [-5]);
    },
    solids: function (G) {
      G.both(-9.75, -8, 7.4, 11.25);                  // the wheel pit
      G.both(17.75, 18.25, 6.5, 9.5);                // the weir sill (its gap in the wall)
      G.both(11.75, 12.25, -4.0, -3.5); G.both(13.5, 14.0, -4.0, -3.5);   // the sluice piers
      WILLOWS.forEach(function (w) { G.bothDisc(w[0], w[1], 0.38 * w[2]); });
      LANTERNS.forEach(function (l) { G.bothDisc(l[0], l[1], 0.16); });
      NETS.forEach(function (nt) { var p = nt.panel; [[p[0], p[1]], [p[2], p[3]]].forEach(function (q) { G.bothDisc(q[0], q[1], 0.16); }); });
      rocksUsed = []; paintWater(G, rocksUsed); TRACE = null; OPEN_M2 = null; capKey = '';
    },
    sealKeep: function (c) { return traceOk(c); },
    scatterOk: scatterOk,
    look: {
      exposure: 1.02,
      sun: { pos: [-30, 26, 36], at: [-1, 0, 1], color: '#ffd9a0', intensity: 1.05, shadow: 26, near: 5, far: 150 },
      hemi: { sky: '#c4dbe8', ground: '#8a8a55', intensity: 0.6 }, ambient: 0.05,
      fog: { color: '#e6dcb0', near: 40, far: 190 },
      far: '#6f8f45',
      sky: { stops: [[0, '#4a7fb8'], [0.3, '#7fb0d8'], [0.43, '#b4d2e2'], [0.485, '#e4ead8'], [0.5, '#f2e2b4'], [1, '#e8d8a8']], clouds: 9 }
    },
    wallStyle: { surf: 'rubble', color: '#ac9f84', cap: '#cbc0a6', piers: true },
    titleCam: { x: -15.0, y: 6.0, z: 1.6, sx: 0.5, sz: 0.3, at: [-6.8, 0.9, 5.3], speed: 0.00005 },
    start: { up: { rake: 1, rakePush: 1 }, tool: 1, rakeMode: 'push', seen: { grab: 1, bin: 1, chute: 1, shop: 1 }, story: { poleMode: 'skim' } },
    upgrades: [
      { id: 'pole', name: 'Long-handled net', text: 'Fish leaves off the water from the bank', costs: [150], show: function (st, isOpen) { return isOpen(WB); } },
      { id: 'deep', name: 'Deeper nets', text: 'The nets hold more before they fill', costs: [160, 400], show: function (st, isOpen) { return isOpen(WB); },
        bought: function (ctx, lv) { capKey = ''; var st = ctx.state; NETS.forEach(function (nt, k) { var n2 = st.nets && st.nets[k]; if (n2 && n2.n < capOf(k)) ctx.leaves.emptyNet(k); }); ctx.toast(ctx.T('Deeper nets') + ' ✓<small>' + ctx.T('The nets hold more before they fill') + '</small>'); } }
    ],
    tools: [{
      id: 'pole', name: 'Long net', verb: 'Dip', upgrade: 'pole', locked: 'Buy the long-handled net in the shed first', overlay: false,
      altName: function (st) { return st.story && st.story.poleMode === 'push' ? 'Skim' : 'Push'; },
      altText: function (st) { return st.story && st.story.poleMode === 'push' ? 'Net pushes' : 'Net skims'; },
      icon: '<path d="M3.5 20.5L13 11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><ellipse cx="16.5" cy="7.5" rx="4.6" ry="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13.6 9.6l5.6-4.4M14.2 5.6l4.8 4.2" stroke="currentColor" stroke-width="1.1" fill="none"/>',
      model: poleModel,
      use: useNet
    }],
    leafStart: function (ai, X) {
      var r = WR.rng(7001 + ai * 31), f = X.firstOf[ai], n = X.counts[ai], k, moved = 0, i, a, d, x, z;
      if (ai === MY) {
        // the first raft: a heap on the cobbles beside the race, waiting to be pushed in
        var want = Math.round(n * 0.12);
        for (k = f; k < f + n && moved < want; k++) {
          if (X.st[k] !== X.SLEEP) continue; var c = X.lcell[k]; if (c >= 0 && WAT[c]) continue;
          for (var t = 0; t < 6; t++) { a = r() * 6.2832; d = Math.sqrt(r()) * 0.85; x = -12.2 + Math.cos(a) * d * 1.25; z = 5.05 + Math.sin(a) * d * 0.8; var c2 = cellOf(x, z); if (c2 < 0 || WAT[c2]) continue; if (X.move(k, x, z)) { moved++; break; } }
        }
      }
      // drifts round the willows' feet
      WILLOWS.forEach(function (w, wi) {
        if (WR.areaOf[cellOf(w[0], w[1])] !== ai) return;
        var want2 = Math.round(n * 0.025), got = 0;
        for (i = f + n - 1 - wi * 97; i >= f && got < want2; i -= 3) {
          if (X.st[i] !== X.SLEEP) continue; var lc = X.lcell[i]; if (lc >= 0 && WAT[lc]) continue;
          a = r() * 6.2832; d = (0.55 + Math.pow(r(), 0.7) * 1.9) * w[2]; x = w[0] + Math.cos(a) * d; z = w[1] + Math.sin(a) * d; var c3 = cellOf(x, z);
          if (c3 < 0 || WAT[c3] || WR.areaOf[c3] !== ai) continue; if (X.move(i, x, z)) got++;
        }
      });
    },
    draw: function (ctx) {
      buildWater(ctx); buildBanks(ctx); buildStones(ctx); buildLilies(ctx); buildReeds(ctx); buildWillows(ctx);
      rocksUsed.forEach(function (r2, k) { rockAt(ctx.B, r2[0], r2[1], r2[2], 300 + k * 3); });
      buildCrossings(ctx); buildMill(ctx); buildSluice(ctx); buildNets(ctx); buildWeir(ctx); buildLanterns(ctx); buildDistance(ctx); buildDucks(ctx);
      built = true;
    },
    onLeaves: function (ctx) { capKey = ''; applyFlow(ctx); },
    onLoad: function (ctx) {
      WR.leafHooks.force = force;
      var s = ctx.state.story;
      if (s.poleMode !== 'push') s.poleMode = 'skim';
      sluiceT = s.sluice ? 1 : 0; pondEase = sluiceT; if (waterU) waterU.uPond.value = pondEase;
      applyLook(ctx, s.look || 0);
      ctx.Audio.amb.birds = 0.85; ctx.Audio.amb.wind = 0.6;
      ctx.Audio.onInit(initSound);
    },
    tick: function (dt, ctx) {
      wakeWater(dt, ctx); soundTick(dt, ctx);
      var st = ctx.state, s = st.story;
      // the first raft reaches the mill net
      if (!s.raft && st.nets && st.nets[0] && st.nets[0].n > 0 && ctx.area === MY) { s.raft = 1; ctx.say(ctx.T('The race carries the leaves down to the mill net'), 9); ctx.changed(); }
      // a net that has just filled says so once
      s.full = s.full || 0;
      for (var k = 0; k < NETS.length; k++) { var f = netFill(k, st) >= 1, bit = 1 << k; if (f && !(s.full & bit)) { s.full |= bit; if (ctx.isOpen(NETS[k].area) && ctx.area === NETS[k].area) { ctx.say(ctx.T('{net} is full: empty it at its posts', { net: ctx.T(NETS[k].name) }), 9); ctx.Audio.full(); } } else if (!f && (s.full & bit)) s.full &= ~bit; }
      // never stuck: the keeper's rule (every open area clear, the next gate out of reach) is in game.js, for every story
    },
    animate: function (dt, ctx) {
      var st = ctx.state, s = st.story, k;
      clock += dt;
      if (waterU) { waterU.uWt.value += dt; var want = s.sluice ? 1 : 0; pondEase += (want - pondEase) * Math.min(1, dt * 0.45); if (Math.abs(want - pondEase) < 0.002) pondEase = want; waterU.uPond.value = pondEase; }
      // the wheel runs with the race and stalls as the mill net fills
      var f0 = netFill(0, st), target = 0.56 * swiftMul / 1.5 * (1 - f0 * f0);
      wheelSpin += (target - wheelSpin) * Math.min(1, dt * 0.8); wheelAng -= wheelSpin * dt; if (wheel) wheel.rotation.x = wheelAng;
      var paddle = Math.floor(-wheelAng / (6.2832 / 16));
      if (paddle !== lastPaddle) { lastPaddle = paddle; var p = ctx.p, dW = Math.hypot(p.x + 8.85, p.z - 9.3); if (ctx.playing && dW < 14 && wheelSpin > 0.05) { var v = Math.max(0, 1 - dW / 14); ctx.Audio.noise(600 + Math.random() * 200, 1.3, 0.14, 0.016 * v); if (paddle % 16 === 0) ctx.Audio.tone('sawtooth', 112, 84, 0.3, 0.006 * v); } }
      // the sluice board rises, its handwheel turns
      var sw = s.sluice ? 1 : 0; if (sluiceT !== sw) { sluiceT += (sw - sluiceT) * Math.min(1, dt * 0.9); if (Math.abs(sw - sluiceT) < 0.003) sluiceT = sw; if (sluiceWheel) sluiceWheel.rotation.y += dt * 4 * (sw - sluiceT > 0 ? 1 : 0); }
      if (sluiceBoard) sluiceBoard.position.y = 0.42 + sluiceT * 0.85;
      // nets belly out as they fill, a heap of leaves shows in them
      for (k = 0; k < netVis.length; k++) { var nv = netVis[k], fl = netFill(k, st); nv.fill += (fl - nv.fill) * Math.min(1, dt * 3); nv.panel.scale.z = 0.25 + nv.fill * 1.1; nv.heap.visible = nv.fill > 0.02; nv.heap.scale.y = 0.08 + nv.fill * 0.6; }
      // ducks paddle round the ponds once they are clear
      if (ducks && ducks.visible) {
        var m4 = TM4, tt = clock;
        for (k = 0; k < ducks.count; k++) { var q = duckData[k]; q.a += q.w * dt; var x = q.p[0] + Math.cos(q.a) * q.p[2], z = q.p[1] + Math.sin(q.a) * q.p[3]; q.x = x; q.z = z;
          var sg = q.w < 0 ? -1 : 1, yaw = Math.atan2(Math.sin(q.a) * q.p[2] * sg, -Math.cos(q.a) * q.p[3] * sg); TQ2.setFromAxisAngle(UPV, yaw); TS.set(1, 1, 1); TP.set(x, 0.0 + Math.sin(tt * 2 + q.ph) * 0.008, z); m4.compose(TP, TQ2, TS); ducks.kinds[k & 1].setMatrixAt(k >> 1, m4); }
        ducks.kinds[0].instanceMatrix.needsUpdate = ducks.kinds[1].instanceMatrix.needsUpdate = true;
      }
    },
    prompts: function (ctx) {
      var s = ctx.state.story; if (s.sluice || !ctx.isOpen(LP)) return [];
      return [{ id: 'sluice', x: 13.75, z: -3.0, r: 2.4, hold: 1.4, text: ctx.T('Open the sluice'), act: openSluice }];
    },
    widget: function (ctx) {
      var st = ctx.state, ai = ctx.area, k = netOfArea(ai); if (k < 0 || !ctx.isOpen(ai) || !st.earned && ai === MY && !(st.nets && st.nets[0] && st.nets[0].n)) return null;
      var f = netFill(k, st), T = ctx.T, txt = '<b>' + T(NETS[k].name) + '</b> ' + (f >= 1 ? T('full') : Math.round(f * 100) + '%');
      if (ai === LP && !st.story.sluice) txt += ' · ' + T('still water');
      return txt;
    },
    hint: function (ctx) {
      var st = ctx.state, ai = ctx.area, k = netOfArea(ai), T = ctx.T;
      if (k >= 0 && ctx.isOpen(ai) && netFill(k, st) >= 1) return T('{net} is full: empty it at its posts', { net: T(NETS[k].name) });
      if (ai === LP && ctx.isOpen(LP) && !st.story.sluice) return T('The ponds lie still: the sluice is by the lower pond');
      if (ai === MY && !st.done[MY] && !st.earned) return T('Push leaves into the race: the water carries them to the mill net');
      return null;
    },
    onUnlock: function (ai, ctx) {
      var T = ctx.T;
      if (ai === WB) ctx.say(T('The brook is choked: empty the brook net and let it run'), 10);
      else if (ai === LP) ctx.say(T('The ponds lie still: find the sluice by the lower pond'), 10);
      else if (ai === WEIR) ctx.say(T('The tailrace and the sluice stream both run down to the big net at the weir'), 10);
    },
    onClear: function (ai, ctx) {
      var T = ctx.T, s = ctx.state.story;
      if (ai === MY) ctx.say(T('The yard is clear. Through the gate the brook is choked with leaves'), 10);
      else if (ai === WB) ctx.say(T('Willow Bank is clear. The lily ponds are next'), 10);
      else if (ai === LP) { s.look = Math.max(s.look || 0, 1); applyLook(ctx, s.look); applyFlow(ctx); ctx.say(T('The ducks are back on the ponds. Rest a moment: the weir is the last stretch'), 12); ctx.save(); }
      else if (ai === WEIR) { s.look = 2; applyLook(ctx, 2); ctx.say(T('Millbrook is ready for the weekend. Listen to the water'), 14); ctx.save(); }
    },
    onNet: function (k, ctx) { var nt = NETS[k]; ctx.Audio.noise(1000, 0.8, 0.4, 0.07); ctx.Audio.noise(420, 0.7, 0.5, 0.05, 0.08); },
    mapDraw: function (g, X, Z, s, ctx) {
      g.fillStyle = '#8f877a'; g.fillRect(X(-8), Z(0), 6 * s, 11 * s); g.fillStyle = '#5a5f66'; g.fillRect(X(-7.6), Z(0.4), 5.2 * s, 10.2 * s);
      g.lineCap = 'round'; g.lineJoin = 'round';
      BODIES.forEach(function (b) {
        g.fillStyle = g.strokeStyle = '#5f93a0';
        if (b.pond) { var pd = b.pond; g.beginPath(); g.ellipse(X(pd[0]), Z(pd[1]), pd[2] * s, pd[3] * s, 0, 0, 6.3); g.fill(); return; }
        g.lineWidth = b.w * s; g.beginPath(); b.pts.forEach(function (q, i) { if (i) g.lineTo(X(q[0]), Z(q[1])); else g.moveTo(X(q[0]), Z(q[1])); }); g.stroke();
      });
      g.fillStyle = '#8a6640'; WALKS.forEach(function (w) { g.fillRect(X(w.x0), Z(w.z0), (w.x1 - w.x0) * s, (w.z1 - w.z0) * s); });
      g.fillStyle = 'rgba(190,180,70,.55)'; WILLOWS.forEach(function (w) { g.beginPath(); g.arc(X(w[0]), Z(w[1]), 2.4 * w[2] * s, 0, 7); g.fill(); });
      g.fillStyle = '#3a3226'; g.beginPath(); g.arc(X(-8.85), Z(9.3), 0.6 * s, 0, 7); g.fill();
    }
  };
  var valveT = 0, TM4 = new THREE.Matrix4(), TQ2 = new THREE.Quaternion(), TS = new THREE.Vector3(), TP = new THREE.Vector3();
  function openSluice(ctx) {
    var s = ctx.state.story; if (s.sluice) return; s.sluice = 1;
    applyFlow(ctx);
    var A = ctx.Audio; A.tone('sawtooth', 92, 58, 1.1, 0.02); A.noise(220, 0.8, 0.5, 0.06, 0.9); A.noise(700, 0.5, 1.6, 0.05, 1.0);
    ctx.say(ctx.T('The sluice is open: the ponds start to drain toward the net'), 10); ctx.save();
  }

  // the story's own words in Spanish (the engine translates names, tools, upgrades; the rest goes through ctx.T here)
  if (window.BackRoomLang) BackRoomLang.add({
    'Millbrook': 'Arroyo del Molino', 'Water garden': 'Jardín de agua',
    'An old mill\'s water garden: let the brook carry the leaves to its nets.': 'El jardín de agua de un viejo molino: deja que el arroyo lleve las hojas hasta sus redes.',
    'The old mill garden opens at the weekend, and its brook is choked with leaves.': 'El jardín del viejo molino abre el fin de semana, y su arroyo está tapado de hojas.',
    'Hold the left mouse button to push leaves into the race: the water carries them to the mill net': 'Mantén el botón izquierdo del mouse para empujar hojas al canal: el agua las lleva hasta la red del molino',
    'Hold {k} to push leaves into the race: the water carries them to the mill net': 'Mantén {k} para empujar hojas al canal: el agua las lleva hasta la red del molino',
    'Hold Rake to push leaves into the race: the water carries them to the mill net': 'Mantén Rastrillo para empujar hojas al canal: el agua las lleva hasta la red del molino',
    'Mill Yard': 'Patio del molino', 'Willow Bank': 'Orilla de los sauces', 'Lily Ponds': 'Estanques de nenúfares', 'The Weir': 'La presa',
    'Clear channels': 'Canales despejados', 'Every current runs 30% faster': 'Todas las corrientes van un 30% más rápido',
    'Keeper of the mill': 'Guardián del molino', 'Millbrook is ready for the weekend': 'El Arroyo del Molino está listo para el fin de semana',
    'Long-handled net': 'Red de mango largo', 'Fish leaves off the water from the bank': 'Saca hojas del agua desde la orilla',
    'Deeper nets': 'Redes más hondas', 'The nets hold more before they fill': 'Las redes aguantan más antes de llenarse',
    'Long net': 'Red larga', 'Dip': 'Meter', 'Buy the long-handled net in the shed first': 'Primero compra la red de mango largo en el cobertizo',
    'Skim': 'Recoger', 'Push': 'Empujar', 'Net skims': 'La red recoge', 'Net pushes': 'La red empuja',
    'Mill net': 'Red del molino', 'Brook net': 'Red del arroyo', 'Pond net': 'Red de los estanques', 'Weir net': 'Red de la presa',
    'full': 'llena', 'still water': 'agua quieta',
    '{net} is full: empty it at its posts': '{net} está llena: vacíala junto a sus postes',
    'The ponds lie still: the sluice is by the lower pond': 'Los estanques están quietos: la compuerta está junto al estanque de abajo',
    'Push leaves into the race: the water carries them to the mill net': 'Empuja hojas al canal: el agua las lleva hasta la red del molino',
    'The race carries the leaves down to the mill net': 'El canal lleva las hojas hasta la red del molino',
    'The brook is choked: empty the brook net and let it run': 'El arroyo está tapado: vacía la red del arroyo y déjalo correr',
    'The ponds lie still: find the sluice by the lower pond': 'Los estanques están quietos: busca la compuerta junto al estanque de abajo',
    'The tailrace and the sluice stream both run down to the big net at the weir': 'El canal del molino y el arroyo de la compuerta bajan los dos hasta la red grande de la presa',
    'The yard is clear. Through the gate the brook is choked with leaves': 'El patio está limpio. Al otro lado del portón el arroyo está tapado de hojas',
    'Willow Bank is clear. The lily ponds are next': 'La orilla de los sauces está limpia. Ahora siguen los estanques',
    'The ducks are back on the ponds. Rest a moment: the weir is the last stretch': 'Los patos volvieron a los estanques. Descansa un momento: la presa es el último tramo',
    'Millbrook is ready for the weekend. Listen to the water': 'El Arroyo del Molino está listo para el fin de semana. Escucha el agua',
    'Open the sluice': 'Abrir la compuerta', 'The sluice is open: the ponds start to drain toward the net': 'La compuerta está abierta: los estanques empiezan a vaciarse hacia la red',
    'The keeper has left the gate to {a} open for you': 'El guardián te dejó abierto el portón de {a}',
    'The sack is full: empty it in a bin': 'La bolsa está llena: vacíala en un contenedor'
  });
})();
