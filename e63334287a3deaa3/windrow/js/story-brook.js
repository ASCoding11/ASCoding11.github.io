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
    { exposure: 0.98, sun: { pos: [-38, 17, 28], color: '#ffc27a', intensity: 1.0 }, hemi: { sky: '#d2cbb8', ground: '#8a7a50', intensity: 0.58 }, fog: { color: '#ead2a2' }, sky: { tint: '#ffe6c4' } },
    { exposure: 0.9, sun: { pos: [-40, 9, 20], color: '#ff9a5a', intensity: 0.85 }, hemi: { sky: '#b4b0cc', ground: '#76664a', intensity: 0.55 }, fog: { color: '#dcb48c', near: 34, far: 170 }, sky: { tint: '#f0bf9c' } }
  ];
  var SKYW = [['#d4e0da', '#79a6cc'], ['#efd8b2', '#8eaac6'], ['#f0b48c', '#7f7fae']];   // horizon and zenith the water reflects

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

  /* ---------- textures made here ---------- */
  function texCobble(kit) {
    var r = kit.rng(41);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = '#5f5a4f'; g.fillRect(0, 0, n, n);
      kit.speckle(g, n, 3400, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.05)', 'rgba(84,110,48,.4)', 'rgba(96,120,52,.3)'], 1, 5, r);
      var rows = 14, h = n / rows, base = [[163, 154, 136], [150, 142, 126], [179, 169, 148], [140, 133, 119], [168, 160, 142], [156, 140, 118], [132, 128, 118]];
      for (var y = 0; y < rows; y++) {
        var cnt = 10 + ((r() * 3) | 0), ws = [], sum = 0, k; for (k = 0; k < cnt; k++) { ws.push(0.75 + r() * 0.6); sum += ws[k]; }
        var x = r() * n, cy = (y + 0.5) * h;
        for (k = 0; k < cnt; k++) {
          var w = ws[k] / sum * n, cxx = x + w / 2, rx = w * 0.45, ry = h * (0.38 + r() * 0.07), t = 0.86 + r() * 0.24, bc = base[(r() * base.length) | 0], dy = (r() - 0.5) * h * 0.08;
          var c1 = 'rgb(' + bc.map(function (v) { return Math.min(255, Math.round(v * t * 1.12)); }).join(',') + ')', c2 = 'rgb(' + bc.map(function (v) { return Math.round(v * t * 0.78); }).join(',') + ')';
          [-n, 0, n].forEach(function (ox) {
            var px = cxx + ox; if (px < -w || px > n + w) return;
            var gr = g.createRadialGradient(px - rx * 0.3, cy + dy - ry * 0.35, 1, px, cy + dy, Math.max(rx, ry) * 1.15); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
            g.fillStyle = 'rgba(30,26,20,.55)'; g.beginPath(); g.ellipse(px + 1.5, cy + dy + 2, rx, ry, 0, 0, 6.3); g.fill();
            g.fillStyle = gr; g.beginPath(); g.ellipse(px, cy + dy, rx, ry, (r() - 0.5) * 0.2, 0, 6.3); g.fill();
          });
          x += w;
        }
      }
      kit.speckle(g, n, 2600, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.05)', 'rgba(110,90,60,.06)'], 1, 3, r);
    });
  }
  function texLawn(kit) {
    var r = kit.rng(43);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = '#67873a'; g.fillRect(0, 0, n, n);
      for (var i = 0; i < 900; i++) { g.fillStyle = ['rgba(92,128,50,.35)', 'rgba(128,158,66,.3)', 'rgba(80,110,44,.3)', 'rgba(150,150,70,.18)'][(r() * 4) | 0]; var x = r() * n, y = r() * n, a = 10 + r() * 26, b = 8 + r() * 18, ro = r() * 3;
        [-n, 0, n].forEach(function (ox) { [-n, 0, n].forEach(function (oy) { if (x + ox < -40 || x + ox > n + 40 || y + oy < -40 || y + oy > n + 40) return; g.beginPath(); g.ellipse(x + ox, y + oy, a, b, ro, 0, 6.3); g.fill(); }); }); }
      g.lineWidth = 1.3; g.lineCap = 'round';
      for (i = 0; i < 9500; i++) { var x2 = r() * n, y2 = r() * n; g.strokeStyle = ['rgba(150,182,82,.6)', 'rgba(58,90,34,.55)', 'rgba(108,146,58,.6)', 'rgba(196,196,104,.45)', 'rgba(170,160,80,.35)'][(r() * 5) | 0]; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + (r() - 0.5) * 5, y2 - 3 - r() * 7); g.stroke(); }
    });
  }
  function texFlag(kit) {
    var r = kit.rng(47);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = '#6d6656'; g.fillRect(0, 0, n, n);
      kit.speckle(g, n, 1800, ['rgba(80,104,46,.45)', 'rgba(0,0,0,.15)'], 1, 4, r);
      var y = 0, rows = [128, 96, 160, 128], cols = [[201, 190, 165], [189, 177, 150], [210, 200, 176], [181, 169, 143], [196, 182, 150]];
      rows.forEach(function (h) {
        var x = r() * 40, end = x + n;
        while (x < end - 8) {
          var w = Math.min(end - x, 90 + r() * 120), c = cols[(r() * cols.length) | 0], t = 0.9 + r() * 0.16;
          [-n, 0].forEach(function (ox) {
            var px = x + ox; g.fillStyle = 'rgb(' + c.map(function (v) { return Math.round(v * t); }).join(',') + ')'; g.fillRect(px + 3, y + 3, w - 6, h - 6);
            g.fillStyle = 'rgba(255,250,230,.12)'; g.fillRect(px + 3, y + 3, w - 6, 3); g.fillStyle = 'rgba(40,30,10,.14)'; g.fillRect(px + 3, y + h - 6, w - 6, 3);
          });
          x += w;
        }
        y += h;
      });
      kit.speckle(g, n, 4200, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.06)', 'rgba(120,100,60,.08)', 'rgba(90,110,50,.08)'], 1, 4, r);
    });
  }
  // rubble stone (the mill and the garden walls)
  function rubble(kit, seed, mortar, cols) {
    var r = kit.rng(seed);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = mortar; g.fillRect(0, 0, n, n);
      var y = 0;
      while (y < n) {
        var h = Math.min(n - y, 22 + r() * 30), x = r() * 30 - 30;
        while (x < n) {
          var w = 30 + r() * 70, c = cols[(r() * cols.length) | 0], t = 0.84 + r() * 0.3, col = 'rgb(' + c.map(function (v) { return Math.min(255, Math.round(v * t)); }).join(',') + ')';
          [0, n].forEach(function (ox) {
            if (x + ox > n + 5 || x + w + ox < -5) return;
            g.fillStyle = col; g.beginPath(); var x0 = x + ox + 2, y0 = y + 2, x1 = x + ox + w - 2, y1 = y + h - 2, rr = 5;
            g.moveTo(x0 + rr, y0); g.lineTo(x1 - rr, y0 + r() * 2); g.quadraticCurveTo(x1, y0, x1, y0 + rr); g.lineTo(x1 - r() * 2, y1 - rr); g.quadraticCurveTo(x1, y1, x1 - rr, y1); g.lineTo(x0 + rr, y1 - r() * 2); g.quadraticCurveTo(x0, y1, x0, y1 - rr); g.lineTo(x0 + r() * 2, y0 + rr); g.quadraticCurveTo(x0, y0, x0 + rr, y0); g.fill();
            g.fillStyle = 'rgba(255,248,230,.13)'; g.fillRect(x0 + 3, y0 + 1, w - 10, 3); g.fillStyle = 'rgba(20,16,8,.18)'; g.fillRect(x0 + 3, y1 - 3, w - 10, 3);
          });
          x += w;
        }
        y += h;
      }
      kit.speckle(g, n, 5000, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.06)', 'rgba(90,110,50,.12)', 'rgba(120,90,50,.08)'], 1, 4, r);
    });
  }
  function texWall(kit) { return rubble(kit, 53, '#a99f8a', [[150, 141, 124], [139, 131, 116], [162, 150, 128], [128, 122, 110], [170, 158, 134], [145, 128, 104]]); }
  function texTiny(col) { return function (kit) { return kit.canvas(8, function (g, n) { g.fillStyle = col; g.fillRect(0, 0, n, n); }); }; }
  // the water's ripples: slopes (R, G), the bed (B) and foam (A), all tiling. Made once.
  function waterTexture() {
    var n = 128, data = new Uint8Array(n * n * 4), r = WR.rng(97), W = [], F = [], Bd = [], k, i, j;
    for (k = 0; k < 26; k++) { var kx = Math.round((r() - 0.5) * 20), kz = Math.round((r() - 0.5) * 20); if (!kx && !kz) kx = 3; var kl = Math.hypot(kx, kz); W.push([kx, kz, 1 / Math.pow(kl, 1.35), r() * 6.283]); }
    for (k = 0; k < 12; k++) { var fx = Math.round((r() - 0.5) * 26), fz = Math.round((r() - 0.5) * 26); if (!fx && !fz) fz = 5; F.push([fx, fz, r() * 6.283]); }
    for (k = 0; k < 7; k++) { var bx = Math.round((r() - 0.5) * 6), bz = Math.round((r() - 0.5) * 6); if (!bx && !bz) bx = 1; Bd.push([bx, bz, r() * 6.283]); }
    var amp = 0; W.forEach(function (w) { amp += w[2] * Math.hypot(w[0], w[1]); });
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var u = i / n * 6.2832, v = j / n * 6.2832, sx = 0, sz = 0, fo = 0, bd = 0;
      for (k = 0; k < W.length; k++) { var w2 = W[k], cs = Math.cos(w2[0] * u + w2[1] * v + w2[3]) * w2[2]; sx += cs * w2[0]; sz += cs * w2[1]; }
      for (k = 0; k < F.length; k++) fo += Math.sin(F[k][0] * u + F[k][1] * v + F[k][2]);
      for (k = 0; k < Bd.length; k++) bd += Math.sin(Bd[k][0] * u + Bd[k][1] * v + Bd[k][2]);
      var o = (i + j * n) * 4;
      data[o] = Math.max(0, Math.min(255, 128 + sx / amp * 300)); data[o + 1] = Math.max(0, Math.min(255, 128 + sz / amp * 300));
      data[o + 2] = Math.max(0, Math.min(255, 128 + bd / Bd.length * 300));
      var ff = fo / F.length * 2.2; data[o + 3] = Math.max(0, Math.min(255, (ff + 0.25) * 230));
    }
    var t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  /* ---------- scenery ---------- */
  var waterU = null, waterMesh = null, wheel = null, wheelAng = 0, wheelSpin = 0, sluiceBoard = null, sluiceWheel = null, sluiceT = 0;
  var netVis = [], ducks = null, duckData = [], dusk = null, duskMesh = null, swayU = { uTime: { value: 0 } }, pondEase = 0, rocksUsed = [];

  function addSway(mat, flip) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = swayU.uTime;
      sh.vertexShader = 'attribute vec2 aSw;\nuniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float swp = uTime + aSw.x;\n  transformed.x += (sin(swp * 1.1) * 0.7 + sin(swp * 2.3 + 1.7) * 0.3) * 0.09 * aSw.y;\n  transformed.z += (cos(swp * 0.9) * 0.7 + sin(swp * 1.9 + 0.4) * 0.3) * 0.07 * aSw.y;');
      if (!flip) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '').replace('normal = normal * faceDirection;', ''));
    };
    mat.customProgramCacheKey = function () { return 'brook-sway' + (flip ? 1 : 0); };
    return mat;
  }
  function geoFrom(P, N, C, extra) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, C.length / (P.length / 3)));
    for (var k in extra || {}) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1]));
    return g;
  }
  // a cylinder from a to b (for limbs, rails), added to a Builder
  var UPV = new THREE.Vector3(0, 1, 0), TV = new THREE.Vector3(), TQ = new THREE.Quaternion();
  function limb(B, ax, ay, az, bx, by, bz, r0, r1, col, seg) {
    TV.set(bx - ax, by - ay, bz - az); var len = TV.length(); if (len < 1e-4) return; TV.multiplyScalar(1 / len);
    var g = new THREE.CylinderGeometry(r1, r0, len, seg || 6); g.translate(0, len / 2, 0); TQ.setFromUnitVectors(UPV, TV); g.applyQuaternion(TQ); B.add(g, col, ax, ay, az);
  }
  function tiltBox(B, x, y, z, w, h, d, col, rz, ry) { var g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); B.add(g, col, x, y, z); }

  /* The water: every body as one mesh (ribbons along the channels, rings in the ponds) with one shader. Per vertex: the
     current (direction, speed, still-until-the-sluice), how far from the bank, and foam. The shader scrolls ripple
     normals along the current (two phases half a cycle apart, so they never jump), reflects a sky that follows the
     look, darkens with depth and froths where the water falls or is fast. */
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
  function buildWater(ctx) {
    var P = [], N = [], F = [], M = [], I = [], fo = [0, 0];
    function vert(x, y, z, dx, dz, sp, kind, edge) { foamAt(x, z, fo); P.push(x, y, z); N.push(0, 1, 0); F.push(dx, dz, sp, kind); M.push(edge, fo[0], fo[1]); return P.length / 3 - 1; }
    BODIES.concat([OUTFLOW]).forEach(function (b) {
      prep(b);
      if (b.pond) {
        var pd = b.pond, RINGS = 8, SEG = 48, base = P.length / 3, k, j;
        var f0 = fieldAt(pd[0], pd[1], b), s0 = Math.hypot(f0[0], f0[1]) || 1;
        vert(pd[0], b.y, pd[1], f0[0] / s0, f0[1] / s0, s0, b.kind, Math.min(1, dtAt(pd[0], pd[1]) / 0.9));
        for (k = 1; k <= RINGS; k++) for (j = 0; j < SEG; j++) {
          var th = j / SEG * 6.2832, rr = (k === RINGS ? 1.04 : k / RINGS) * pondR(b, th), x = pd[0] + Math.cos(th) * pd[2] * rr, z = pd[1] + Math.sin(th) * pd[3] * rr, f = fieldAt(x, z, b), s = Math.hypot(f[0], f[1]);
          vert(x, b.y, z, s ? f[0] / s : 0, s ? f[1] / s : 0, s, b.kind, Math.min(1, dtAt(x, z) / 0.9));
        }
        for (j = 0; j < SEG; j++) I.push(base, base + 1 + (j + 1) % SEG, base + 1 + j);
        for (k = 1; k < RINGS; k++) for (j = 0; j < SEG; j++) { var a = base + 1 + (k - 1) * SEG + j, b2 = base + 1 + (k - 1) * SEG + (j + 1) % SEG, c = a + SEG, d = b2 + SEG; I.push(a, b2, c, b2, d, c); }
        return;
      }
      var Pp = b.P, T = b.T, n = Pp.length, hw = b.w / 2 + 0.04, U = [-1, -0.5, 0, 0.5, 1], base2 = P.length / 3, i, u;
      for (i = 0; i < n; i++) for (u = 0; u < 5; u++) {
        var tx = T[i][0], tz = T[i][1], x2 = Pp[i][0] - tz * U[u] * hw, z2 = Pp[i][1] + tx * U[u] * hw, sp = b.s * (1 - 0.35 * U[u] * U[u]);
        var edge = b === OUTFLOW ? 1 - Math.abs(U[u]) : Math.min(1, dtAt(x2, z2) / 0.9);
        vert(x2, b.y, z2, tx, tz, sp, b.kind, edge);
      }
      for (i = 0; i < n - 1; i++) for (u = 0; u < 4; u++) { var a2 = base2 + i * 5 + u, b3 = a2 + 1, c2 = a2 + 5, d2 = c2 + 1; I.push(a2, b3, c2, b3, d2, c2); }
    });
    var g = geoFrom(P, N, null, { aFlow: [F, 4], aMisc: [M, 3] }); g.setIndex(I);
    var lin = ctx.lin, sk = SKYW[0];
    waterU = {
      uTime: { value: 0 }, uPond: { value: 0 }, uSwift: { value: 1 }, uNrm: { value: waterTexture() },
      uDeep: { value: lin('#173630') }, uShal: { value: lin('#4d5a34') }, uSkyH: { value: lin(sk[0]).multiplyScalar(0.85) }, uSkyZ: { value: lin(sk[1]) },
      uBankR: { value: lin('#33452a') }, uFoamC: { value: lin('#eef0e4') }
    };
    var mat = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: lin('#fff2d6'), shininess: 190 });
    mat.onBeforeCompile = function (sh) {
      for (var k in waterU) sh.uniforms[k] = waterU[k];
      sh.vertexShader = 'attribute vec4 aFlow;\nattribute vec3 aMisc;\nvarying vec4 vFlow;\nvarying vec3 vMisc;\nvarying vec3 vWPos;\n' +
        sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vFlow = aFlow; vMisc = aMisc; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime;\nuniform float uPond;\nuniform float uSwift;\nuniform sampler2D uNrm;\nuniform vec3 uDeep;\nuniform vec3 uShal;\nuniform vec3 uSkyH;\nuniform vec3 uSkyZ;\nuniform vec3 uBankR;\nuniform vec3 uFoamC;\nvarying vec4 vFlow;\nvarying vec3 vMisc;\nvarying vec3 vWPos;\n' +
        sh.fragmentShader
          .replace('#include <color_fragment>', [
            '#include <color_fragment>',
            '  float wspd = vFlow.z * mix(1.0, uPond, step(0.5, vFlow.w)) * uSwift;',
            '  vec2 wdir = vFlow.xy;',
            '  float ph = uTime * 0.32; float p0 = fract(ph); float p1 = fract(ph + 0.5);',
            '  vec2 uvb = vWPos.xz * 0.9; vec2 adv = wdir * wspd * 3.125 * 0.9;',
            '  vec4 nA = texture2D(uNrm, uvb - adv * p0);',
            '  vec4 nB = texture2D(uNrm, uvb - adv * p1 + vec2(0.37, 0.61));',
            '  float wA = 1.0 - abs(1.0 - 2.0 * p0);',
            '  vec4 nf = nA * wA + nB * (1.0 - wA);',
            '  vec4 nw = texture2D(uNrm, vWPos.xz * 2.3 + vec2(uTime * 0.021, uTime * 0.013));',
            '  vec2 sl = (nf.rg - 0.5) * (0.28 + wspd * 1.2) + (nw.rg - 0.5) * 0.2;',
            '  vec3 wN = normalize(vec3(-sl.x, 1.0, -sl.y));',
            '  float wedge = smoothstep(0.0, 1.0, vMisc.x);',
            '  float bed = texture2D(uNrm, vWPos.xz * 0.23).b;',
            '  vec3 body = mix(uShal, uDeep, wedge * (0.55 + 0.45 * bed));',
            '  float foam = clamp(vMisc.y + vMisc.z * uPond, 0.0, 1.0) + (1.0 - wedge) * (1.0 - wedge) * 0.4 * min(wspd * 2.2, 1.0);',
            '  foam = clamp(foam * (0.3 + nf.a * 1.15), 0.0, 1.0);',
            '  diffuseColor.rgb = mix(body, uFoamC, foam);'
          ].join('\n'))
          .replace('#include <normal_fragment_maps>', '  normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);')
          .replace('#include <envmap_fragment>', [
            '#include <envmap_fragment>',
            '  vec3 Vw = normalize(cameraPosition - vWPos);',
            '  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(wN, Vw), 0.0), 5.0);',
            '  vec3 Rw = reflect(-Vw, wN); Rw.y = abs(Rw.y);',
            '  vec3 skyc = mix(uSkyH, uSkyZ, smoothstep(0.0, 0.55, Rw.y));',
            '  skyc = mix(skyc, uBankR, (1.0 - wedge) * 0.6 * (1.0 - smoothstep(0.0, 0.3, Rw.y)));',
            '  outgoingLight = mix(outgoingLight, skyc, clamp(fres * (1.0 - foam) * 0.92, 0.0, 1.0));'
          ].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'brook-water'; };
    waterMesh = new THREE.Mesh(g, mat); waterMesh.receiveShadow = true; ctx.scene.add(waterMesh);
  }
  // dark, damp earth along the natural banks: a band fading out over the grass
  function buildBanks(ctx) {
    var P = [], N = [], C = [], col = ctx.lin('#3a3320'), W2 = 0.5;
    function quad(ax, az, bx, bz, cx2, cz2, dx, dz, a0, a1) {
      [[ax, az, a0], [cx2, cz2, a1], [bx, bz, a0], [bx, bz, a0], [cx2, cz2, a1], [dx, dz, a1]].forEach(function (v) { P.push(v[0], 0.003, v[1]); N.push(0, 1, 0); C.push(col.r, col.g, col.b, v[2]); });
    }
    BODIES.concat([OUTFLOW]).forEach(function (b) {
      if (!b.natural) return; prep(b);
      if (b.pond) {
        var pd = b.pond, S = 64;
        for (var j = 0; j < S; j++) {
          var t0 = j / S * 6.2832, t1 = (j + 1) / S * 6.2832, r0 = pondR(b, t0), r1 = pondR(b, t1);
          var ax = pd[0] + Math.cos(t0) * pd[2] * r0 * 0.97, az = pd[1] + Math.sin(t0) * pd[3] * r0 * 0.97, bx = pd[0] + Math.cos(t1) * pd[2] * r1 * 0.97, bz = pd[1] + Math.sin(t1) * pd[3] * r1 * 0.97;
          var ox = pd[0] + Math.cos(t0) * (pd[2] * r0 + W2), oz = pd[1] + Math.sin(t0) * (pd[3] * r0 + W2), px = pd[0] + Math.cos(t1) * (pd[2] * r1 + W2), pz = pd[1] + Math.sin(t1) * (pd[3] * r1 + W2);
          quad(bx, bz, ax, az, px, pz, ox, oz, 0.55, 0);
        }
        return;
      }
      var Pp = b.P, T = b.T, hw = b.w / 2 - 0.06;
      for (var i = 0; i < Pp.length - 1; i++) [-1, 1].forEach(function (sd) {
        var t0 = T[i], t1 = T[i + 1], p0 = Pp[i], p1 = Pp[i + 1];
        var ax = p0[0] - t0[1] * sd * hw, az = p0[1] + t0[0] * sd * hw, bx = p1[0] - t1[1] * sd * hw, bz = p1[1] + t1[0] * sd * hw;
        var ox = p0[0] - t0[1] * sd * (hw + W2), oz = p0[1] + t0[0] * sd * (hw + W2), qx = p1[0] - t1[1] * sd * (hw + W2), qz = p1[1] + t1[0] * sd * (hw + W2);
        if (sd > 0) quad(ax, az, bx, bz, ox, oz, qx, qz, 0.55, 0); else quad(bx, bz, ax, az, qx, qz, ox, oz, 0.55, 0);
      });
    });
    var m = new THREE.Mesh(geoFrom(P, N, C), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    m.receiveShadow = true; m.renderOrder = -1; ctx.scene.add(m);
  }
  // dressed kerb stones along the stone channels, coping round the lily ponds
  function buildStones(ctx) {
    var B = ctx.B, r = ctx.rng(211), cols = ['#a9a08c', '#9d9480', '#b4ab96', '#928a78', '#a39883'];
    BODIES.forEach(function (b) {
      if (!b.stone) return; prep(b);
      var Pp = b.P, T = b.T, step = 2;
      for (var i = 0; i < Pp.length; i += step) [-1, 1].forEach(function (sd) {
        var t = T[i], x = Pp[i][0] - t[1] * sd * (b.w / 2 + 0.17), z = Pp[i][1] + t[0] * sd * (b.w / 2 + 0.17), c = cellOf(x, z);
        if (c < 0 || WR.solid[c] || WAT[c] || WR.gateCell[c]) return;
        if (WALKS.some(function (w) { return x > w.x0 - 0.1 && x < w.x1 + 0.1 && z > w.z0 - 0.1 && z < w.z1 + 0.1; })) return;
        B.box(x, 0.022, z, 0.4 + r() * 0.06, 0.05, 0.3, cols[(r() * cols.length) | 0], Math.atan2(-t[1], t[0]));
      });
    });
    BODIES.forEach(function (b) {
      if (!b.lily) return; prep(b);
      var pd = b.pond, S = 46;
      for (var j = 0; j < S; j++) {
        var th = (j + 0.5) / S * 6.2832, rr = pondR(b, th), x = pd[0] + Math.cos(th) * (pd[2] * rr + 0.16), z = pd[1] + Math.sin(th) * (pd[3] * rr + 0.16), c = cellOf(x, z);
        if (c < 0 || WR.solid[c] || WAT[c]) continue;
        B.box(x, 0.025, z, 0.42, 0.055, 0.3, cols[(r() * cols.length) | 0], -th + Math.PI / 2 + (r() - 0.5) * 0.12);
      }
    });
  }
  // lily pads on the still ponds (leaves drift over them), a few late flowers
  function buildLilies(ctx) {
    var B = ctx.B, r = ctx.rng(223), cols = ['#5e7a34', '#6f8a3c', '#7c8a3a', '#8a7a34', '#9a5a2e', '#566f30'];
    BODIES.forEach(function (b) {
      if (!b.lily) return;
      var pd = b.pond, n = Math.round(pd[2] * pd[3] * 2.4), placed = 0, tries = 0;
      while (placed < n && tries++ < n * 8) {
        var a = r() * 6.2832, d = Math.sqrt(r()) * 0.86, x = pd[0] + Math.cos(a) * pd[2] * d, z = pd[1] + Math.sin(a) * pd[3] * d, c = cellOf(x, z);
        if (c < 0 || !WAT[c] || BODIES[WAT[c] - 1] !== b || DT[c] < 0.4) continue;
        if (WALKS.some(function (w) { return x > w.x0 - 0.4 && x < w.x1 + 0.4 && z > w.z0 - 0.4 && z < w.z1 + 0.4; })) continue;
        var rad = 0.13 + r() * 0.2, col = WR.lin(cols[(r() * cols.length) | 0]), rot = r() * 6.2832, SEG = 14, P2 = [], N2 = [], C2 = [], notch = (r() * SEG) | 0, y = 0.018 + r() * 0.002;
        for (var s = 0; s < SEG; s++) {
          if (s === notch) continue;
          var t0 = rot + s / SEG * 6.2832, t1 = rot + (s + 1) / SEG * 6.2832, sh = 0.88 + ((s * 7) % 5) * 0.03;
          P2.push(x, y, z, x + Math.cos(t1) * rad, y, z + Math.sin(t1) * rad, x + Math.cos(t0) * rad, y, z + Math.sin(t0) * rad);
          for (var q = 0; q < 3; q++) { N2.push(0, 1, 0); C2.push(col.r * sh, col.g * sh, col.b * sh); }
        }
        B.raw(P2, N2, C2);
        if (r() < 0.08) { B.ball(x + rad * 0.2, 0.05, z, 0.05, 0.035, 0.05, r() < 0.5 ? '#f2ece0' : '#e8b8c4', 7); B.ball(x + rad * 0.2, 0.07, z, 0.018, 0.018, 0.018, '#e6c13a', 5); }
        placed++;
      }
    });
  }
  // reeds and rushes in clumps along the natural banks; they sway
  function buildReeds(ctx) {
    var r = ctx.rng(229), P = [], N = [], C = [], SW = [], cols = ['#7d8f3e', '#94994a', '#a9a25a', '#c2b06a', '#6f7f36', '#b49a52'];
    function clump(x, z, n, h0) {
      var c = cellOf(x, z); if (c < 0 || WR.solid[c] || WAT[c] || WR.gateCell[c]) return;
      if (WALKS.some(function (w) { return x > w.x0 - 0.6 && x < w.x1 + 0.6 && z > w.z0 - 0.6 && z < w.z1 + 0.6; })) return;
      if (NETS.some(function (nt) { return Math.hypot(x - nt.x, z - nt.z) < nt.half + 1.0; })) return;
      for (var k = 0; k < n; k++) {
        var a = r() * 6.2832, d = r() * 0.22, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, h = h0 * (0.6 + r() * 0.6), lean = 0.12 + r() * 0.25, la = a + (r() - 0.5),
          lx = Math.cos(la) * lean, lz = Math.sin(la) * lean, w = 0.018 + r() * 0.012, fa = r() * 6.2832, px2 = -Math.sin(fa) * w, pz2 = Math.cos(fa) * w;
        var col = WR.lin(cols[(r() * cols.length) | 0]), base = WR.lin('#4f5a2a'), ph = r() * 6.2832;
        var rows = [[0, 1], [0.5, 0.65], [1, 0]];
        for (var s = 0; s < 2; s++) {
          var A0 = rows[s], A1 = rows[s + 1], y0 = A0[0] * h, y1 = A1[0] * h, o0 = A0[0] * A0[0], o1 = A1[0] * A1[0];
          var p = [[bx + lx * o0 - px2 * A0[1], y0, bz + lz * o0 - pz2 * A0[1], A0[0]], [bx + lx * o0 + px2 * A0[1], y0, bz + lz * o0 + pz2 * A0[1], A0[0]], [bx + lx * o1 - px2 * A1[1], y1, bz + lz * o1 - pz2 * A1[1], A1[0]], [bx + lx * o1 + px2 * A1[1], y1, bz + lz * o1 + pz2 * A1[1], A1[0]]];
          [0, 2, 1, 1, 2, 3].forEach(function (vi) { var v = p[vi], t = v[3]; P.push(v[0], v[1], v[2]); N.push(lx * 0.4, 1, lz * 0.4); C.push(base.r + (col.r - base.r) * t, base.g + (col.g - base.g) * t, base.b + (col.b - base.b) * t); SW.push(ph, t * t * h * 0.9); });
        }
        if (r() < 0.12) {   // a bulrush head
          var hx = bx + lx, hz = bz + lz, hc = WR.lin('#5b3d24'), hh = 0.16, hw2 = 0.022;
          for (var q = 0; q < 4; q++) { var a0 = q / 4 * 6.2832, a1 = (q + 1) / 4 * 6.2832;
            [[Math.cos(a0) * hw2, h - 0.05, Math.sin(a0) * hw2], [Math.cos(a1) * hw2, h - 0.05, Math.sin(a1) * hw2], [Math.cos(a0) * hw2, h - 0.05 - hh, Math.sin(a0) * hw2], [Math.cos(a1) * hw2, h - 0.05, Math.sin(a1) * hw2], [Math.cos(a1) * hw2, h - 0.05 - hh, Math.sin(a1) * hw2], [Math.cos(a0) * hw2, h - 0.05 - hh, Math.sin(a0) * hw2]].forEach(function (v) {
              P.push(hx + v[0], v[1], hz + v[2]); N.push(v[0] * 30, 0.2, v[2] * 30); C.push(hc.r, hc.g, hc.b); SW.push(ph, h * 0.85); }); }
        }
      }
    }
    BODIES.forEach(function (b) {
      if (!b.natural) return; prep(b);
      if (b.pond) { var pd = b.pond; for (var j = 0; j < 14; j++) { var th = r() * 6.2832, rr = pondR(b, th); clump(pd[0] + Math.cos(th) * (pd[2] * rr + 0.25), pd[1] + Math.sin(th) * (pd[3] * rr + 0.25), 8 + ((r() * 7) | 0), 1.1); } return; }
      var Pp = b.P, T = b.T;
      for (var i = 3; i < Pp.length - 3; i += 6 + ((r() * 5) | 0)) { var sd = r() < 0.5 ? -1 : 1, off = b.w / 2 + 0.18 + r() * 0.15; clump(Pp[i][0] - T[i][1] * sd * off, Pp[i][1] + T[i][0] * sd * off, 7 + ((r() * 8) | 0), 0.8 + r() * 0.6); }
    });
    BODIES.forEach(function (b) { if (!b.lily) return; var pd = b.pond; for (var j = 0; j < 7; j++) { var th = r() * 6.2832, rr = pondR(b, th); clump(pd[0] + Math.cos(th) * (pd[2] * rr + 0.45), pd[1] + Math.sin(th) * (pd[3] * rr + 0.45), 9 + ((r() * 6) | 0), 1.2); } });
    var mat = addSway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    var m = new THREE.Mesh(geoFrom(P, N, C, { aSw: [SW, 2] }), mat); m.castShadow = true; m.receiveShadow = true; ctx.scene.add(m);
  }
  /* Weeping willows: a leaning trunk, limbs arching out, a crown and curtains of hanging strands (cards cut out of a
     strand texture, shaded dark inside the crown and light at the tips, swaying from where they hang). */
  function strandTexture() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 512; var g = c.getContext('2d'), r = WR.rng(131), cols = ['#c8c454', '#b4b848', '#d6c35a', '#9fa83e', '#e0c060', '#aeb04c', '#b8923a'];
    for (var s = 0; s < 7; s++) {
      var x0 = 8 + s * 17 + (r() - 0.5) * 8, len = 330 + r() * 182, sw = (r() - 0.5) * 10;
      g.strokeStyle = 'rgba(120,110,50,0.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + sw, len * 0.5, x0 + sw * 0.4, len); g.stroke();
      for (var y = 4; y < len; y += 7 + r() * 5) {
        var t = y / len, xx = x0 + sw * 2 * t * (1 - t) + sw * 0.4 * t * t, side = (y / 7 | 0) % 2 ? 1 : -1, ang = side * (0.35 + r() * 0.35);
        g.save(); g.translate(xx, y); g.rotate(ang); g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(side * 3, 7, 2.2 + r(), 8 + r() * 4, 0, 0, 6.3); g.fill(); g.restore();
      }
    }
    var t2 = new THREE.CanvasTexture(c); t2.encoding = THREE.sRGBEncoding; t2.anisotropy = 4; return t2;
  }
  function buildWillows(ctx) {
    var B = ctx.B, r = ctx.rng(301), P = [], N = [], C = [], UV = [], SW = [], bark = '#5a4a38', bark2 = '#4b3d2e';
    WILLOWS.forEach(function (w) {
      var x = w[0], z = w[1], s = w[2], H = 2.4 * s, la = r() * 6.2832, lean = 0.25 * s, tx = x + Math.cos(la) * lean, tz = z + Math.sin(la) * lean;
      limb(B, x, 0, z, tx, H, tz, 0.36 * s, 0.22 * s, bark, 9); B.cyl(x, 0.14, z, 0.38 * s, 0.56 * s, 0.28, bark2, 9);
      for (var q = 0; q < 4; q++) { var ra = q / 4 * 6.2832 + r(); limb(B, x, 0.05, z, x + Math.cos(ra) * 0.75 * s, 0.0, z + Math.sin(ra) * 0.75 * s, 0.12 * s, 0.05 * s, bark2, 5); }
      var cyc = 3.6 * s, R = 2.55 * s, Rv = 1.35 * s;
      for (q = 0; q < 6; q++) {
        var a = q / 6 * 6.2832 + r() * 0.6, mx = tx + Math.cos(a) * 1.1 * s, mz = tz + Math.sin(a) * 1.1 * s, my = H + 1.1 * s, ex = tx + Math.cos(a) * 2.1 * s, ez = tz + Math.sin(a) * 2.1 * s, ey = cyc + 0.7 * s;
        limb(B, tx, H * 0.92, tz, mx, my, mz, 0.12 * s, 0.08 * s, bark, 6); limb(B, mx, my, mz, ex, ey, ez, 0.08 * s, 0.04 * s, bark, 5);
      }
      ['#9aa040', '#b2ad4c', '#8c9a3a', '#c2b456'].forEach(function (col, q2) { var a2 = q2 * 1.7 + r(); B.blob(tx + Math.cos(a2) * 0.9 * s, cyc + 0.9 * s + r() * 0.3 * s, tz + Math.sin(a2) * 0.9 * s, 1.15 * s, col, 0.5, 40 + q2 + w[0] * 3); });
      // the strands: rings of cards hanging from the crown's dome
      [[0.5, 9], [0.85, 15], [1.15, 22], [1.38, 28]].forEach(function (ring) {
        var phi = ring[0], cnt = Math.round(ring[1] * (0.8 + s * 0.2));
        for (var k = 0; k < cnt; k++) {
          var th = (k + r() * 0.8) / cnt * 6.2832, ph2 = phi + (r() - 0.5) * 0.12, ox = Math.cos(th), oz = Math.sin(th);
          var ax = tx + ox * R * Math.sin(ph2), az = tz + oz * R * Math.sin(ph2), ay = cyc + Rv * Math.cos(ph2) + 0.2 * s;
          var bottom = 0.35 + r() * 0.5 + (1.4 - ph2) * 0.9 * s, L = ay - bottom, wd = (0.55 + r() * 0.3) * s, flare = (0.25 + r() * 0.35) * s, ya = th + (r() - 0.5) * 0.5;
          var px2 = -Math.sin(ya) * wd / 2, pz2 = Math.cos(ya) * wd / 2, phase = r() * 6.2832, jit = 0.85 + r() * 0.3, outer = 0.75 + 0.25 * Math.sin(ph2);
          var rows = [0, 0.5, 1], V = [];
          rows.forEach(function (v) { var fl = flare * v * v, yy = ay - L * v, sh = (0.5 + 0.5 * v) * outer * jit;
            [-1, 1].forEach(function (sd) { var vx2 = ax + px2 * sd + ox * fl, vz2 = az + pz2 * sd + oz * fl, nx = vx2 - tx, ny = (yy - cyc) * 0.6 + 1.2 * s, nz = vz2 - tz, nl = Math.hypot(nx, ny, nz) || 1;
              V.push([vx2, yy, vz2, nx / nl, ny / nl, nz / nl, sh, sd < 0 ? 0 : 1, 1 - v, v * v * L / 3]); }); });
          [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5]].forEach(function (tri) { tri.forEach(function (vi) { var v = V[vi]; P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); C.push(v[6], v[6], v[6]); UV.push(v[7], v[8]); SW.push(phase, v[9]); }); });
        }
      });
    });
    var tex = strandTexture(), g = geoFrom(P, N, C, { uv: [UV, 2], aSw: [SW, 2] });
    var mat = addSway(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), false);
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42 });
    ctx.scene.add(m);
  }
  function rockAt(B, x, z, rad, seed) { B.blob(x, rad * 0.25, z, rad, '#86806f', 0.55, seed); B.blob(x - rad * 0.12, rad * 0.45, z - rad * 0.1, rad * 0.72, '#5f7a38', 0.32, seed + 1); }
  // bridges, the slab, stepping stones, the sluice walkway
  function buildCrossings(ctx) {
    var B = ctx.B, r = ctx.rng(331);
    WALKS.forEach(function (w) {
      var alongZ = w.along === 'z', L = alongZ ? w.z1 - w.z0 : w.x1 - w.x0, Wd = alongZ ? w.x1 - w.x0 : w.z1 - w.z0, mx = (w.x0 + w.x1) / 2, mz = (w.z0 + w.z1) / 2, k;
      function at(u, y, v) { return alongZ ? [mx + v, y, mz + u] : [mx + u, y, mz + v]; }
      if (w.kind === 'stones') {
        var n = Math.max(3, Math.round(L / 0.72));
        for (k = 0; k < n; k++) { var u = -L / 2 + (k + 0.5) * L / n, p = at(u, 0.03, (r() - 0.5) * 0.18); B.blob(p[0], 0.0, p[2], 0.36 + r() * 0.06, k % 2 ? '#9a9482' : '#8d8776', 0.22, 90 + k); B.blob(p[0] - 0.08, 0.05, p[2] + 0.05, 0.18, '#6a7a3a', 0.12, 120 + k); }
        return;
      }
      if (w.kind === 'slab') {
        var p0 = at(0, 0.07, 0); B.box(p0[0], p0[1], p0[2], alongZ ? Wd + 0.1 : L, 0.14, alongZ ? L : Wd + 0.1, '#a39b88');
        [-1, 1].forEach(function (e) { var q = at(e * (L / 2 - 0.25), 0.1, 0); B.box(q[0], q[1], q[2], alongZ ? Wd + 0.3 : 0.5, 0.2, alongZ ? 0.5 : Wd + 0.3, '#958d7a'); });
        return;
      }
      // timber: a deck of planks (arched over the water for bridges) with rails
      var planks = Math.round(L / 0.16), arch = w.kind === 'bridge' ? 0.22 : 0.05;
      for (k = 0; k < planks; k++) { var t = (k + 0.5) / planks, uu = -L / 2 + t * L, y = 0.1 + arch * Math.sin(t * Math.PI), pp = at(uu, y, 0), tilt = Math.cos(t * Math.PI) * arch * Math.PI / L;
        var g = new THREE.BoxGeometry(alongZ ? Wd + 0.2 : 0.15, 0.06, alongZ ? 0.15 : Wd + 0.2); if (alongZ) g.rotateX(-tilt); else g.rotateZ(tilt); B.add(g, k % 3 ? '#8a6640' : '#7a5836', pp[0], pp[1], pp[2]); }
      if (w.kind === 'bridge') [-1, 1].forEach(function (sd) {
        for (k = 0; k <= 4; k++) { var t3 = k / 4, u3 = -L / 2 + 0.12 + t3 * (L - 0.24), y3 = 0.1 + arch * Math.sin((u3 / L + 0.5) * Math.PI), q3 = at(u3, y3 + 0.45, sd * (Wd / 2 + 0.06)); B.box(q3[0], q3[1], q3[2], 0.08, 0.9, 0.08, '#6a4c30'); }
        for (k = 0; k < 8; k++) { var ta = k / 8, tb = (k + 1) / 8, ua = -L / 2 + 0.12 + ta * (L - 0.24), ub = -L / 2 + 0.12 + tb * (L - 0.24), ya = 0.1 + arch * Math.sin((ua / L + 0.5) * Math.PI) + 0.86, yb = 0.1 + arch * Math.sin((ub / L + 0.5) * Math.PI) + 0.86, qa = at(ua, ya, sd * (Wd / 2 + 0.06)), qb = at(ub, yb, sd * (Wd / 2 + 0.06)); limb(B, qa[0], qa[1], qa[2], qb[0], qb[1], qb[2], 0.04, 0.04, '#7a5a38', 5); }
      });
      if (w.kind === 'walk') [-1, 1].forEach(function (sd) { var q4 = at(0, 0.55, sd * (Wd / 2 + 0.04)); B.box(q4[0], q4[1], q4[2], alongZ ? 0.06 : L, 0.06, alongZ ? L : 0.06, '#6a4c30'); for (k = 0; k < 3; k++) { var q5 = at(-L / 2 + 0.1 + k * (L - 0.2) / 2, 0.3, sd * (Wd / 2 + 0.04)); B.box(q5[0], q5[1], q5[2], 0.07, 0.6, 0.07, '#5d4129'); } });
    });
  }
  /* The mill: a two-storey rubble-stone mill with a slate roof, its wheel on the yard side (turning with the race,
     stalling when the net is full), a door with the garden's sign, a hoist housing on the weir side and the tailrace
     arch the river comes out of. */
  function buildMill(ctx) {
    var B = ctx.B, glow = ctx.glow, x0 = -8, x1 = -2, z0 = 0, z1 = 11, Hw = 6.0, ridge = 8.6, xc = (x0 + x1) / 2, k;
    var stoneTex = ctx.tex(rubble(ctx, 59, '#a49a84', [[148, 138, 118], [136, 128, 112], [160, 148, 126], [126, 118, 104], [168, 156, 132], [140, 124, 100]]), 0);
    var sp = [], sn = [], su = [], sc = 0.42;
    function tri(a, b, c, nx, ny, nz) { [a, b, c].forEach(function (v) { sp.push(v[0], v[1], v[2]); sn.push(nx, ny, nz); su.push(Math.abs(nx) > 0.5 ? v[2] * sc : v[0] * sc, v[1] * sc); }); }
    function face(a, b, c, d, nx, ny, nz) { tri(a, b, c, nx, ny, nz); tri(a, c, d, nx, ny, nz); }
    face([x0, 0, z0], [x0, 0, z1], [x0, Hw, z1], [x0, Hw, z0], -1, 0, 0);
    face([x1, 0, z1], [x1, 0, z0], [x1, Hw, z0], [x1, Hw, z1], 1, 0, 0);
    face([x1, 0, z0], [x0, 0, z0], [x0, Hw, z0], [x1, Hw, z0], 0, 0, -1);
    face([x0, 0, z1], [x1, 0, z1], [x1, Hw, z1], [x0, Hw, z1], 0, 0, 1);
    tri([x1, Hw, z0], [x0, Hw, z0], [xc, ridge, z0], 0, 0, -1); tri([x0, Hw, z1], [x1, Hw, z1], [xc, ridge, z1], 0, 0, 1);
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
    var stone = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ map: stoneTex })); stone.castShadow = stone.receiveShadow = true; ctx.scene.add(stone);
    // damp, mossy foot of the walls and quoins at the corners
    B.box(x0 - 0.025, 0.14, (z0 + z1) / 2, 0.06, 0.28, z1 - z0 + 0.05, '#6d6c55'); B.box(xc, 0.14, z0 - 0.025, x1 - x0 + 0.05, 0.28, 0.06, '#6d6c55'); B.box(x1 + 0.025, 0.12, (z0 + z1) / 2, 0.06, 0.24, z1 - z0 + 0.05, '#737158');
    // quoins: long and short dressed stones in turn on the two faces of each corner, standing a little proud
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (q) { var sx = q[0] < xc ? -1 : 1, sz = q[1] < 5 ? -1 : 1;
      for (k = 0; k < 10; k++) { var y = 0.3 + k * 0.58, lx = k % 2 ? 0.32 : 0.6, lz = k % 2 ? 0.6 : 0.32;
        B.box(q[0] + sx * 0.025 - sx * lx / 2, y, q[1] + sz * 0.025 - sz * lz / 2, lx + 0.05, 0.52, lz + 0.05, k % 3 ? '#c9bfa6' : '#bfb59c'); } });
    // the roof: slate courses down both slopes, eaves, a ridge, a chimney
    var half = (x1 - x0) / 2 + 0.4, rise = ridge - Hw, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half), courses = 9;
    [-1, 1].forEach(function (sd) {
      for (k = 0; k < courses; k++) { var t = (k + 0.5) / courses, sx = xc + sd * half * (1 - t), sy = Hw - 0.05 + rise * t + 0.06;
        tiltBox(B, sx, sy, (z0 + z1) / 2, slope / courses + 0.06, 0.07, z1 - z0 + 0.7, ['#4a5058', '#545b64', '#3f454d'][k % 3], sd * -ang); }
    });
    B.box(xc, ridge + 0.08, (z0 + z1) / 2, 0.3, 0.16, z1 - z0 + 0.75, '#3a3f46');
    B.box(-3.3, ridge + 0.6, 9.4, 0.8, 2.6, 0.8, '#8a7f6c'); B.box(-3.3, ridge + 1.95, 9.4, 0.95, 0.12, 0.95, '#6f665a'); B.cyl(-3.3, ridge + 2.15, 9.4, 0.12, 0.14, 0.3, '#5a3a2a', 8);
    [[0.6, 0.18], [1.6, 0.12], [2.4, 0.2]].forEach(function (m, i) { B.blob(xc - 1.2 + i * 0.8, Hw + rise * m[0] / 3 + 0.12, 1.5 + i * 3.1, 0.5, '#6a7a3a', 0.18, 7 + i); });
    // windows (glass glows at dusk), the door and its sign, the hoist housing, the tailrace arch
    var panes = [];
    function win(x, y, z, nx, nz) { var w = 0.9, h = 1.15; B.box(x + nx * 0.03, y - h / 2 - 0.06, z + nz * 0.03, nx ? 0.14 : w + 0.25, 0.1, nz ? 0.14 : w + 0.25, '#c8bea6'); B.box(x, y, z, nx ? 0.06 : w + 0.12, h + 0.12, nz ? 0.06 : w + 0.12, '#cbc1a8');
      B.box(x + nx * 0.035, y, z + nz * 0.035, nx ? 0.02 : w, h, nz ? 0.02 : w, '#3a4855'); B.box(x + nx * 0.05, y, z + nz * 0.05, nx ? 0.02 : 0.05, h, nz ? 0.02 : 0.05, '#e6dcc4'); B.box(x + nx * 0.05, y, z + nz * 0.05, nx ? 0.02 : w, 0.05, nz ? 0.02 : w, '#e6dcc4');
      panes.push([x + nx * 0.045, y, z + nz * 0.045, nx ? 0.02 : w * 0.96, h * 0.96, nz ? 0.02 : w * 0.96]); }
    [3.2, 6.0, 8.4].forEach(function (z) { win(x0, 4.3, z, -1, 0); }); win(x0, 1.8, 4.2, -1, 0);
    [1.6, 4.4, 7.2].forEach(function (z) { win(x1, 4.3, z, 1, 0); }); win(x1, 1.8, 2.6, 1, 0); win(x1, 1.8, 6.4, 1, 0);
    win(-5.0, 4.3, z0, 0, -1); win(-5.0, 6.9, z0, 0, -1); win(-3.4, 1.8, z0, 0, -1); win(-5.0, 4.3, z1, 0, 1); win(-6.4, 1.8, z1, 0, 1);
    B.box(x0 - 0.03, 1.15, 1.6, 0.08, 2.3, 1.3, '#c8bea6'); B.box(x0 - 0.05, 1.08, 1.6, 0.06, 2.15, 1.1, '#5a3a22'); for (k = 0; k < 4; k++) B.box(x0 - 0.085, 1.08, 1.2 + k * 0.27, 0.02, 2.1, 0.03, '#4a2e1a');
    B.box(x0 - 0.12, 2.38, 1.6, 0.2, 0.14, 1.6, '#b2a890'); B.ball(x0 - 0.1, 1.1, 1.95, 0.04, 0.04, 0.04, '#2d2b2a'); B.box(x0 - 0.3, 0.06, 1.6, 0.6, 0.12, 1.5, '#a39b88');
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshLambertMaterial({ map: ctx.signTexture([ctx.T('Millbrook'), ctx.T('Water garden')]), transparent: true, alphaTest: 0.1 }));
    sign.position.set(x0 - 0.06, 3.05, 1.6); sign.rotation.y = -Math.PI / 2; ctx.scene.add(sign);
    B.box(x1 + 0.55, 5.1, 5.0, 1.1, 1.6, 1.8, '#7a5a3a'); tiltBox(B, x1 + 0.6, 6.05, 5.0, 1.5, 0.08, 2.1, '#3f454d', -0.35); B.box(x1 + 1.08, 4.6, 5.0, 0.04, 0.9, 1.0, '#4a2e1a'); B.cyl(x1 + 1.25, 5.3, 5.0, 0.012, 0.012, 1.2, '#3a3226', 4);
    // the tailrace arch: a dark opening (a rectangle under half an ellipse) ringed by voussoirs
    B.box(x1 + 0.04, 0.5, 9.3, 0.06, 1.0, 2.3, '#141816');
    var cap = new THREE.CircleGeometry(1.15, 18, 0, Math.PI); cap.scale(1, 0.5, 1); cap.rotateY(Math.PI / 2); B.add(cap, '#141816', x1 + 0.045, 1.0, 9.3);
    for (k = 0; k < 11; k++) { var a = k / 10 * Math.PI, vg = new THREE.BoxGeometry(0.12, 0.26, 0.36); vg.rotateX(Math.PI / 2 - Math.atan2(Math.sin(a) / 0.7, Math.cos(a) / 1.3)); B.add(vg, k % 2 ? '#b9ae96' : '#aea38c', x1 + 0.07, 1.0 + Math.sin(a) * 0.7, 9.3 + Math.cos(a) * 1.3); }
    // the wheel's axle and its bearing on the wall
    B.cyl(-8.4, 1.35, 9.3, 0.08, 0.08, 1.0, '#2d2b2a', 8); B.box(-8.06, 1.35, 9.3, 0.12, 0.5, 0.5, '#4a4642');
    var axG = new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8); axG.rotateZ(Math.PI / 2); B.add(axG, '#2d2b2a', -8.85, 1.35, 9.3);
    // dusk: lit panes
    panes.forEach(function (q) { dusk.box(q[0], q[1], q[2], q[3], q[4], q[5], '#ffc477'); });
    // the wheel: two rims, spokes, sixteen paddles, a hub; it turns about x
    var wb = new WR.Builder(), R = 1.5, nP = 16;
    [-0.55, 0.55].forEach(function (ox) {
      for (k = 0; k < 28; k++) { var a1 = k / 28 * 6.2832, g = new THREE.BoxGeometry(0.08, 0.12, 2 * Math.PI * R / 28 + 0.02); g.rotateX(a1); g.translate(ox, Math.cos(a1) * R, Math.sin(a1) * R); wb.add(g, '#4c3b2b', 0, 0, 0); }
      for (k = 0; k < 8; k++) { var a2 = k / 8 * 6.2832 + 0.2, g2 = new THREE.BoxGeometry(0.07, R, 0.08); g2.translate(0, R / 2, 0); g2.rotateX(-a2); g2.translate(ox, 0, 0); wb.add(g2, '#5b4632', 0, 0, 0); }
    });
    for (k = 0; k < nP; k++) { var a3 = k / nP * 6.2832, g3 = new THREE.BoxGeometry(1.24, 0.5, 0.05); g3.translate(0, R - 0.2, 0); g3.rotateX(-a3); wb.add(g3, k % 2 ? '#6a5238' : '#5e4834', 0, 0, 0); }
    var hub = new THREE.CylinderGeometry(0.24, 0.24, 1.3, 12); hub.rotateZ(Math.PI / 2); wb.add(hub, '#3e3226', 0, 0, 0);
    wheel = wb.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); wheel.position.set(-8.85, 1.35, 9.3); wheel.receiveShadow = true; ctx.scene.add(wheel);
    // the wheel pit's stone sides
    B.box(-9.72, 0.2, 9.35, 0.24, 0.4, 3.9, '#6f685a'); B.box(-9.72, 0.43, 9.35, 0.34, 0.07, 3.95, '#a29984'); B.box(-8.85, 0.25, 11.15, 1.9, 0.5, 0.2, '#6f685a'); B.box(-8.85, 0.53, 11.15, 1.95, 0.07, 0.3, '#a29984');
  }
  /* The sluice: two stone piers, a timber board that slides up, a handwheel that spins while it does. */
  function buildSluice(ctx) {
    var B = ctx.B;
    [[12.0, -3.75], [13.75, -3.75]].forEach(function (p) { B.box(p[0], 0.1, p[1], 0.6, 0.2, 0.6, '#6f685a');
      for (var q = 0; q < 4; q++) B.box(p[0], 0.31 + q * 0.21, p[1], 0.5 + (q % 2) * 0.02, 0.2, 0.5 + ((q + 1) % 2) * 0.02, ['#a39a86', '#968d7a', '#aba18c', '#9c937f'][q]);
      B.box(p[0], 1.17, p[1], 0.62, 0.09, 0.62, '#bdb39c'); });
    B.box(12.875, 1.6, -3.75, 2.3, 0.18, 0.22, '#6a4c30'); [12.0, 13.75].forEach(function (x) { B.box(x, 1.4, -3.75, 0.14, 0.5, 0.14, '#6a4c30'); });
    B.cyl(12.875, 1.85, -3.75, 0.035, 0.035, 0.4, '#2d2b2a', 6);
    var bb = new WR.Builder(); for (var k = 0; k < 5; k++) bb.box(0, -0.4 + k * 0.19, 0, 1.3, 0.17, 0.08, k % 2 ? '#6a5036' : '#5e4630'); bb.box(0, 0.08, 0.05, 0.08, 1.0, 0.04, '#3a3226'); bb.box(-0.45, 0.08, 0.05, 0.08, 1.0, 0.04, '#3a3226'); bb.box(0.45, 0.08, 0.05, 0.08, 1.0, 0.04, '#3a3226');
    sluiceBoard = bb.mesh(); sluiceBoard.position.set(12.875, 0.42, -3.75); sluiceBoard.castShadow = false; ctx.scene.add(sluiceBoard);
    var wb = new WR.Builder(), g = new THREE.TorusGeometry(0.32, 0.03, 6, 20); g.rotateX(Math.PI / 2); wb.add(g, '#8a2f22', 0, 0, 0);
    for (k = 0; k < 4; k++) { var g2 = new THREE.BoxGeometry(0.64, 0.03, 0.03); g2.rotateY(k * Math.PI / 4); wb.add(g2, '#8a2f22', 0, 0, 0); }
    sluiceWheel = wb.mesh(); sluiceWheel.position.set(12.875, 2.08, -3.75); ctx.scene.add(sluiceWheel);
  }
  // the nets: posts on the banks, a rail, a sagging mesh panel that bellies out as it fills, and a heap of leaves in it
  function netTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.strokeStyle = '#efe6cf'; g.lineWidth = 2.2;
    for (var k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
  }
  function buildNets(ctx) {
    var B = ctx.B, tex = netTexture();
    NETS.forEach(function (nt, k) {
      var p = nt.panel, len = Math.hypot(p[2] - p[0], p[3] - p[1]), alongX = Math.abs(p[2] - p[0]) > Math.abs(p[3] - p[1]);
      [[p[0], p[1]], [p[2], p[3]]].forEach(function (q) { B.cyl(q[0], 0.62, q[1], 0.06, 0.075, 1.24, '#5e4228', 7); B.ball(q[0], 1.26, q[1], 0.08, 0.05, 0.08, '#4e3620', 7); });
      limb(B, p[0], 1.1, p[1], p[2], 1.1, p[3], 0.035, 0.035, '#6a4c30', 6);
      var g = new THREE.PlaneGeometry(len, 1.05, 10, 5), P = g.attributes.position.array, uv = g.attributes.uv.array;
      for (var i = 0; i < P.length; i += 3) { var u = P[i] / len + 0.5, v = 0.5 - P[i + 1] / 1.05; P[i + 2] = 4 * u * (1 - u) * (0.35 + 0.65 * v); }
      for (i = 0; i < uv.length; i += 2) { uv[i] *= len * 3; uv[i + 1] *= 3; }
      g.computeVertexNormals();
      var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide, color: ctx.lin('#e8dfc6') }));
      // the bag hangs on the downstream side; local +z is downstream after the turn
      m.position.set((p[0] + p[2]) / 2, 0.5, (p[1] + p[3]) / 2);
      if (alongX) m.rotation.y = 0; else m.rotation.y = -Math.PI / 2;
      ctx.scene.add(m);
      var hb = new WR.Builder(), pal = WR.AREAS[nt.area].pal || ['#c8822c', '#a8672b', '#b8552a', '#d9a23a'];
      for (var q = 0; q < 7; q++) { var a = q / 7 * 6.28; hb.blob(Math.cos(a) * 0.35 * (q % 2 ? 1 : 0.6), 0, Math.sin(a) * 0.3 * (q % 2 ? 1 : 0.6), 0.45, pal[q % pal.length], 0.55, 60 + q + k * 9); }
      var heap = hb.mesh(); heap.visible = false; ctx.scene.add(heap);
      var hx = alongX ? nt.x : p[0] - 0.5, hz = alongX ? p[1] - 0.45 : nt.z;
      heap.position.set(hx, 0.02, hz); heap.scale.set(alongX ? len * 0.55 : 0.8, 0.2, alongX ? 0.8 : len * 0.55);
      netVis[k] = { panel: m, heap: heap, fill: 0 };
    });
  }
  // the stone sill of the weir, with the water going over it
  function buildWeir(ctx) {
    var B = ctx.B;
    B.box(18.0, 0.04, 8.0, 0.6, 0.12, 3.1, '#a59c88'); B.box(18.45, -0.05, 8.0, 0.4, 0.1, 3.4, '#8f8775');
    [6.35, 9.65].forEach(function (z) { B.box(18.0, 0.5, z, 0.7, 1.0, 0.45, '#a39a86'); });
  }
  // lanterns: posts here, lamps that glow at dusk
  function buildLanterns(ctx) {
    var B = ctx.B;
    LANTERNS.forEach(function (l) {
      B.cyl(l[0], 0.9, l[1], 0.045, 0.06, 1.8, '#2f2b28', 6); B.box(l[0], 1.83, l[1], 0.26, 0.04, 0.26, '#2f2b28'); B.box(l[0], 2.13, l[1], 0.3, 0.05, 0.3, '#2f2b28');
      B.box(l[0], 1.98, l[1], 0.22, 0.26, 0.22, '#d8d0b0'); dusk.box(l[0], 1.98, l[1], 0.2, 0.24, 0.2, '#ffcf7a');
    });
  }
  // beyond the walls: groves of autumn trees on every side and low hills in the haze
  function buildDistance(ctx) {
    var B = new WR.Builder(), r = ctx.rng(401), cols = ['#9a8a3a', '#b07a32', '#8a8f3c', '#c09a3e', '#7f7a36', '#a5602e', '#6f8a3c'], k;
    for (k = 0; k < 46; k++) {
      var a = k / 46 * 6.2832 + r() * 0.1, d = 34 + r() * 22, x = -1 + Math.cos(a) * d * 1.15, z = 0.5 + Math.sin(a) * d;
      if (x > 19 && Math.abs(z - 9) < 5) continue;
      var n = 2 + ((r() * 3) | 0);
      for (var q = 0; q < n; q++) { var ox = x + (r() - 0.5) * 7, oz = z + (r() - 0.5) * 7, h = 5 + r() * 6, rad = 2.4 + r() * 2.2; B.cyl(ox, h * 0.3, oz, 0.3, 0.45, h * 0.6, '#4e3e2e', 5); B.blob(ox, h * 0.6 + rad * 0.7, oz, rad, cols[(r() * cols.length) | 0], 0.9, 500 + k * 7 + q); }
    }
    for (k = 0; k < 16; k++) { var a2 = k / 16 * 6.2832, d2 = 150 + r() * 60; B.blob(-1 + Math.cos(a2) * d2, -6, 0.5 + Math.sin(a2) * d2, 28 + r() * 22, ['#6f8a5a', '#7a8f62', '#66805a'][k % 3], 0.38, 900 + k); }
    var m = B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = false; m.receiveShadow = false; ctx.scene.add(m);
  }
  function buildDucks(ctx) {
    var b = new WR.Builder();
    b.ball(0, 0.07, 0, 0.11, 0.075, 0.18, '#7a5a3a', 10); b.ball(0, 0.1, -0.04, 0.08, 0.05, 0.11, '#8a6a46', 8); b.ball(0, 0.19, -0.15, 0.06, 0.065, 0.065, '#2f5a3a', 8);
    b.box(0, 0.18, -0.225, 0.04, 0.02, 0.06, '#d9a23a'); b.ball(0, 0.1, 0.17, 0.05, 0.035, 0.07, '#3a3226', 6); b.box(0, 0.13, -0.11, 0.1, 0.02, 0.03, '#e8e0d0');
    var g = b.mesh().geometry;
    ducks = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 6); ducks.visible = false; ducks.frustumCulled = false; ctx.scene.add(ducks);
    var r = ctx.rng(433), ponds = [[12.0, -7.0, 2.4, 1.6], [12.0, -7.0, 1.6, 1.1], [3.0, -9.4, 1.9, 1.3], [3.0, -9.4, 1.2, 0.9], [15.6, 8.0, 1.1, 1.0], [15.6, 8.0, 0.7, 0.6]];
    for (var k = 0; k < 6; k++) duckData.push({ p: ponds[k], a: r() * 6.28, w: (0.06 + r() * 0.05) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, weir: k >= 4 });
  }

  /* ---------- the long-handled net (the story's tool) ---------- */
  var pole = null, poleDip = 0, poleT = 0, poleSweep = 0, poleCatch = 0;
  function poleModel(kit, vm, scene) {
    var grp = new THREE.Group(), b = new kit.Builder();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1, 7), new THREE.MeshLambertMaterial({ color: kit.lin('#b48a52') })); shaft.geometry.rotateX(Math.PI / 2); shaft.geometry.translate(0, 0, 0.5); grp.add(shaft);
    var hoop = new THREE.Group(), tor = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.014, 5, 22), new THREE.MeshLambertMaterial({ color: kit.lin('#3a3226') })); tor.rotation.x = Math.PI / 2; hoop.add(tor);
    var bagG = new THREE.ConeGeometry(0.27, 0.34, 14, 2, true); bagG.rotateX(Math.PI); bagG.translate(0, -0.17, 0);
    var bag = new THREE.Mesh(bagG, new THREE.MeshLambertMaterial({ map: netTexture(), alphaTest: 0.35, side: THREE.DoubleSide, color: kit.lin('#e8dfc6') })); hoop.add(bag);
    b.blob(0, -0.18, 0, 0.13, '#b8692a', 0.5, 3); var catchM = b.mesh(); catchM.visible = false; hoop.add(catchM);
    grp.add(hoop);
    var fists = [1, -1].map(function (sd) { var f = kit.fist(sd), ab = new kit.Builder(); kit.tube(ab, 0, 0, 0, 0.036, 0.046, 1, kit.SLEEVE); var arm = ab.mesh(); grp.add(f); grp.add(arm); return { fist: f, arm: arm, side: sd }; });
    scene.add(grp); grp.visible = false;
    pole = { grp: grp, shaft: shaft, hoop: hoop, catchM: catchM, fists: fists };
    return grp;
  }
  var PA = new THREE.Vector3(), PB = new THREE.Vector3(), PQ = new THREE.Vector3(), PQ2 = new THREE.Vector3();
  function poseNet(ctx, tx, tz, y, rx, rz, raise) {
    if (!pole) return; var p = ctx.p, eye = ctx.camera.position;
    PA.set(p.x + rx * 0.26 + Math.sin(-p.yaw) * 0.15, p.y + p.eye - 0.45 - (1 - raise) * 0.4, p.z + rz * 0.26 + -Math.cos(p.yaw) * 0.15);
    PB.set(tx, y + 0.02, tz);
    var dl = PA.distanceTo(PB), dx = (PB.x - PA.x) / dl, dy = (PB.y - PA.y) / dl, dz = (PB.z - PA.z) / dl;
    PQ.set(PA.x - dx * 0.35, PA.y - dy * 0.35, PA.z - dz * 0.35);
    pole.shaft.position.copy(PQ); pole.shaft.lookAt(PB); pole.shaft.scale.z = PQ.distanceTo(PB) - 0.25;
    pole.hoop.position.set(tx - dx * 0.0, y + 0.02, tz); pole.hoop.rotation.set(0, -p.yaw, 0);
    pole.fists.forEach(function (G, n) {
      PQ2.set(PA.x + dx * (n ? 0.5 : 0.02), PA.y + dy * (n ? 0.5 : 0.02), PA.z + dz * (n ? 0.5 : 0.02)); G.fist.position.copy(PQ2); G.fist.quaternion.copy(pole.shaft.quaternion); G.fist.rotateZ(G.side * 1.2); G.fist.rotateX(-1.2);
      PQ.set(eye.x + rx * (n ? -0.24 : 0.3), eye.y - 0.52, eye.z + rz * (n ? -0.24 : 0.3)); G.arm.position.copy(PQ2); G.arm.lookAt(PQ); G.arm.scale.z = PQ2.distanceTo(PQ);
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
    var sk = SKYW[n] || SKYW[0]; if (waterU) { waterU.uSkyH.value.copy(WR.lin(sk[0])).multiplyScalar(0.85); waterU.uSkyZ.value.copy(WR.lin(sk[1])); }
    if (duskMesh) duskMesh.visible = n >= 2;
    if (ducks) { ducks.visible = n >= 1; ducks.count = n >= 2 ? 6 : 4; }
  }

  /* ---------- the plan ---------- */
  var plan = WR.PLANS.brook = {
    name: 'Millbrook',
    premise: 'An old mill\'s water garden: let the brook carry the leaves to its nets.',
    intro: 'The old mill garden opens at the weekend, and its brook is choked with leaves.',
    introDo: function (touch) { return touch ? 'Hold Rake to push leaves into the race: the water carries them to the mill net' : 'Hold the left mouse button to push leaves into the race: the water carries them to the mill net'; },
    card: { color: '#3f6b6a' },
    grid: { x0: -21, z0: -15, w: 160, h: 124 },
    grounds: [
      { id: 'cobble', tex: texCobble, scale: 0.5, friction: 3.6, map: '#9d9585' },
      { id: 'lawn', tex: texLawn, scale: 0.5, friction: 7.5, map: '#7fa456' },
      { id: 'flag', tex: texFlag, scale: 0.35, friction: 3.2, map: '#bdb29c' },
      { id: 'water', tex: texTiny('#3e6a74'), scale: 1, friction: 0.6, map: '#4f8a9a' },
      { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#cdbf9c' },
      { id: 'board', tex: texTiny('#7a5a3a'), scale: 1, friction: 0.6, map: '#4f8a9a', step: 'wood' }
    ],
    areas: [
      { id: 'yard', name: 'Mill Yard', x0: -20, x1: -8, z0: 0, z1: 11, ground: COBBLE, leaves: 260, units: 220, cost: 0, need: null, bonus: 50, dense: 1.2, open: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', pal: ['#d9a23a', '#c9822c', '#b8692a', '#e3bd55', '#8f5a2a'] },
      { id: 'willow', name: 'Willow Bank', x0: -20, x1: -2, z0: -14, z1: 0, ground: LAWN, leaves: 600, units: 600, cost: 120, need: [MY, 0.5], bonus: 140,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#d8c24a', '#c9a83a', '#b9b04a', '#e6cf6a', '#9c8a32'] },
      { id: 'ponds', name: 'Lily Ponds', x0: -2, x1: 18, z0: -14, z1: 0, ground: FLAG, leaves: 800, units: 1100, cost: 380, need: [WB, 0.5], bonus: 260,
        reward: 'swift', rewardName: 'Clear channels', rewardText: 'Every current runs a third faster', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'weir', name: 'The Weir', x0: -2, x1: 18, z0: 0, z1: 15, ground: LAWN, leaves: 1000, units: 1900, cost: 800, need: [LP, 0.5], bonus: 500,
        reward: 'crown', rewardName: 'Keeper of the mill', rewardText: 'Millbrook is ready for the weekend', pal: ['#b07a3c', '#96602c', '#c79a52', '#d9a23a', '#7d5630'] }
    ],
    first: MY, reveal: WB,
    gates: [{ area: WB, axis: 'x', x: -11.5, z: 0 }, { area: LP, axis: 'z', x: -2, z: -5, from: WB }, { area: WEIR, axis: 'x', x: 5, z: 0, from: LP }],
    bins: [{ area: MY, x: -19.05, z: 10.05 }, { area: WB, x: -8.7, z: -0.95 }, { area: LP, x: 8.5, z: -0.95 }, { area: WEIR, x: -1.3, z: 0.95 }, { area: WEIR, x: 6.5, z: 14.05 }],
    chutes: NETS.map(function (nt, k) { var c = { area: nt.area, x: nt.x, z: nt.z, kind: 'net', half: nt.half, reach: nt.reach, axis: nt.axis, draw: false }; Object.defineProperty(c, 'cap', { get: function () { return capOf(k); }, enumerable: true }); return c; }),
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
    wallStyle: { tex: texWall, scale: 0.42, cap: '#cfc6b0', piers: true },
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
      dusk = new WR.Builder();
      buildWater(ctx); buildBanks(ctx); buildStones(ctx); buildLilies(ctx); buildReeds(ctx); buildWillows(ctx);
      rocksUsed.forEach(function (r2, k) { rockAt(ctx.B, r2[0], r2[1], r2[2], 300 + k * 3); });
      buildCrossings(ctx); buildMill(ctx); buildSluice(ctx); buildNets(ctx); buildWeir(ctx); buildLanterns(ctx); buildDistance(ctx); buildDucks(ctx);
      duskMesh = dusk.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); duskMesh.visible = false; ctx.scene.add(duskMesh);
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
      // never stuck: with every open area clear and the next gate out of reach, the keeper opens it
      valveT += dt; if (valveT > 2) { valveT = 0; var A = WR.AREAS, all = true, i; for (i = 0; i < A.length; i++) if (ctx.isOpen(i) && !st.done[i]) all = false;
        if (all) for (i = 0; i < A.length; i++) if (!ctx.isOpen(i)) { if (A[i].cost > st.acorns) { ctx.open(i); ctx.say(ctx.T('The keeper has left the gate to {a} open for you', { a: ctx.T(A[i].name) }), 10); } break; } }
    },
    animate: function (dt, ctx) {
      var st = ctx.state, s = st.story, k;
      swayU.uTime.value += dt;
      if (waterU) { waterU.uTime.value += dt; var want = s.sluice ? 1 : 0; pondEase += (want - pondEase) * Math.min(1, dt * 0.45); if (Math.abs(want - pondEase) < 0.002) pondEase = want; waterU.uPond.value = pondEase; }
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
        var m4 = TM4, tt = swayU.uTime.value;
        for (k = 0; k < ducks.count; k++) { var q = duckData[k]; q.a += q.w * dt; var x = q.p[0] + Math.cos(q.a) * q.p[2], z = q.p[1] + Math.sin(q.a) * q.p[3]; q.x = x; q.z = z;
          var sg = q.w < 0 ? -1 : 1, yaw = Math.atan2(Math.sin(q.a) * q.p[2] * sg, -Math.cos(q.a) * q.p[3] * sg); TQ2.setFromAxisAngle(UPV, yaw); TS.set(1, 1, 1); TP.set(x, 0.0 + Math.sin(tt * 2 + q.ph) * 0.008, z); m4.compose(TP, TQ2, TS); ducks.setMatrixAt(k, m4); }
        ducks.instanceMatrix.needsUpdate = true;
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
    'Hold Rake to push leaves into the race: the water carries them to the mill net': 'Mantén Rastrillo para empujar hojas al canal: el agua las lleva hasta la red del molino',
    'Mill Yard': 'Patio del molino', 'Willow Bank': 'Orilla de los sauces', 'Lily Ponds': 'Estanques de nenúfares', 'The Weir': 'La presa',
    'Clear channels': 'Canales despejados', 'Every current runs a third faster': 'Todas las corrientes van un tercio más rápido',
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
