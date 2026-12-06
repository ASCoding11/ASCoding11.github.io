/* Leaf Sweep: the story 'gull', Gull Point.
   A lighthouse keeper's garden on a windy headland: a cobbled yard by the cottage, a walled kitchen garden, the Signal
   Lawn round the flagstaff and the Lookout round the lighthouse at the tip, with the sea all round below the cliffs.

   What is new here is the wind. It comes in gusts: a calm spell, a build with a rising whoosh, a hold, a fade. In a gust,
   loose leaves on open ground skitter and hop downwind and heap up against whatever stops them; leaves in the lee of
   the walls, beds, hut and lighthouse stay where they are, and only the top few leaves of a heap are lifted, so piles
   wear away slowly instead of vanishing. To stay cheap:
   - shelter is a grid, worked out once for each wind direction (spread over a few frames while the air is calm) and
     again near a hurdle when one is set down or lifted: for each cell, how open it is and which way the wind runs there
     (turned along nearby walls). The push on a moving leaf (WR.leafHooks.force) is then a lookup and a few sums;
   - a gust front crosses the garden at GUSTV m/s: a ring buffer of the gust's strength, read with each cell's delay;
   - only leaves near the player on open cells are woken, a batch a frame, up to a cap that depends on the quality
     (and comes down while moving the leaves takes too long a frame, on a slow machine);
   - grass, the hawthorns, the flag, pennants, windsocks, washing and both vanes all read the same wind.
   The gusts follow a schedule made from a seed and saved (state.story.wk/wt/wc), so a reload carries on with the same
   wind. Out at the Lookout the wind swings round the compass every two gusts.
   Hurdles (woven panels from the shed, tool 4) are set down where you look and lifted again (WR.block). They block
   leaves and the player and make shelter; one that would shut in any ground (WR.strands) is refused. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};

  /* ---------- the place (metres: x east, z south; the point and its lighthouse are to the north) ---------- */
  var COBBLE = 0, GRAVEL = 1, TURF = 2, PAVE = 3;
  var YARD = 0, KITCHEN = 1, SIGNAL = 2, LOOKOUT = 3;
  var HOUSE = { x0: -4.5, x1: 4.5, z0: 14.25, z1: 19.6 };
  var LIGHT = { x: 0, z: -31, r: 2.6 }, DOOR = { x: 0, z: -27.6 };
  var STAFF = { x: 0, z: -13.5, r: 0.7 }, ARM = 7.4, MAST = 10.6;
  var PEGS = [[6.125, -9.625], [-6.125, -17.375]];
  var HUT = [-12.75, -9.4, -20.75, -17.9];
  var BEDS = [[-8.6, -1.4, -3.5, -2.3], [1.4, 8.6, -3.5, -2.3], [-8.6, -1.4, 0.3, 1.5], [1.4, 8.6, 0.3, 1.5]];
  var LK = { x0: -13, x1: 13, z0: -39, z1: -21, cz: -32, cx: 6, r: 7 };
  var WTREES = [[-3.3, 6.6, 0.75], [-9.0, -4.6, 0.7], [-8.8, 3.3, 0.65]];
  var SOCKS = [[4.125, 5.875, 3.6], [12.125, -20.125, 4.4]];
  var LINE = [[-4.375, 9.625], [-4.375, 13.125]];
  var SCOPE = { x: 4.625, z: -37.625 };
  var HEAP = { x: -1.4, z: 8.6 };
  var SEA_Y = -22;
  // how far (x, z) lies inside the Lookout's rounded edge; the outermost 0.25 m is the cliff fence
  function lookIn(x, z) {
    var L = LK, d = Math.min(x - L.x0, L.x1 - x, z - L.z0);
    if (z < L.cz && Math.abs(x) > L.cx) d = Math.min(d, L.r - Math.hypot(Math.abs(x) - L.cx, z - L.cz));
    return d;
  }
  // A new area's leaves as the west wind has left them: most of them heaped against the windward face of walls, beds
  // and trees, tucked in their lee, or lying in long windrows across the open ground, with thin cover in between.
  // Seeded, so every new game lies the same.
  function drifts(ai, X) {
    var r = WR.rng(5101 + ai * 77), first = X.firstOf[ai], n = X.counts[ai], C = WR.CELL, sol = WR.solid, cells = [], acc = [], tot = 0, c, k;
    function ray(x, z, dx, dz, max) { for (var d = C; d <= max; d += C) { var q = WR.cellOf(x + dx * d, z + dz * d); if (q < 0 || sol[q]) return d; } return 99; }
    for (c = 0; c < WR.GW * WR.GH; c++) {
      if (WR.areaOf[c] !== ai || sol[c] || WR.inlet[c] >= 0 || (WR.gateCell && WR.gateCell[c])) continue;
      var x = WR.cellX(c), z = WR.cellZ(c), w = 0, dn = ray(x, z, 1, 0, 1.25), up = ray(x, z, -1, 0, 2.5), side = Math.min(ray(x, z, 0, 1, 0.6), ray(x, z, 0, -1, 0.6));
      if (dn < 1.25) w += (1.25 - dn) * 4;            // banked against whatever stops them
      if (up < 2.5) w += (2.5 - up) * 1.4;            // in its lee
      if (side < 0.6) w += 0.5;                       // along a wall that runs with the wind
      var band = Math.cos(x * 1.5 + Math.sin(z * 0.33 + ai) * 1.7);   // windrows about 4 m apart, wavering
      if (band > 0.72) w += (band - 0.72) * 9;
      if (w <= 0) continue; tot += w; cells.push(c); acc.push(tot);
    }
    if (!cells.length) return;
    for (k = first; k < first + n; k++) {
      if (X.st[k] !== X.SLEEP || r() > 0.68) continue;
      for (var tr = 0; tr < 6; tr++) {
        var u = r() * tot, lo = 0, hi = cells.length - 1; while (lo < hi) { var mid = (lo + hi) >> 1; if (acc[mid] < u) lo = mid + 1; else hi = mid; }
        var cc = cells[lo]; if (X.cnt[cc] >= 18) continue;
        if (X.move(k, WR.cellX(cc) + (r() - 0.5) * C * 0.9, WR.cellZ(cc) + (r() - 0.5) * C * 0.9)) break;
      }
    }
  }

  /* ---------- the wind: tuning ----------
     g is a gust's strength (about 1 at its height; the very first gust is 1.6). On open ground a resting leaf is pushed
     at GAG m/s² for each unit of wind (by ground: cobble, gravel, turf, paving), in the air at GAIR. An obstacle h m
     tall shelters LEE x h m downwind (at most LMAX): just behind it the air turns back a little (EDDY, EDDYF), then the
     wind returns (FADE: how slowly). MULT: how open each area is. */
  var MULT = [0.6, 0.8, 1, 1], GAG = [7.5, 8.5, 10, 6], GAIR = 4.2, LEE = 2.4, LMAX = 7, FADE = 1.6, EDDY = 0.45, EDDYF = -0.2;
  var GUSTV = 12, REACH = 16, CAPS = { low: 800, medium: 1150, high: 1600 }, HOPPY = 0.5;
  var WTL = [1, .85, .32, 1.1, .9, .45, 1, .75, 1.05, .28, .95, .8, 1, .55, .9, 1.15];   // how much wind each leaf catches (by index)
  // the schedule, by how far the story has got (the last area open): calm spells, strengths, how much the direction wanders
  var CALM = [[16, 26], [14, 23], [12, 21], [12, 19]], STR = [[.8, 1.05], [.75, 1.05], [.8, 1.15], [.85, 1.2]], JIT = [8, 15, 25, 10];
  // at the Lookout the wind swings round every two gusts (degrees: the way it blows; 0 = toward the east)
  var SEQ = [0, -45, -90, -135, 180, -135, -90, -45];
  var FROM = { '0': 'west', '-45': 'south-west', '-90': 'south', '-135': 'south-east', '180': 'east' };
  var HMAX = [0, 3, 5, 8];   // hurdles you can set down, by upgrade level

  /* ---------- the wind: state ---------- */
  var GW = 0, GH = 0, NC = 0, SOL = null, GT = null;
  var FX = null, FZ = null, LAG = null, FX2 = null, FZ2 = null, LAG2 = null, HT = null, HH = null;
  var GB = new Float32Array(256), gs = 0, gAcc = 0;   // the gust's strength 20 times a second (a ring), read with each cell's delay
  var wind = { g: 0, ph: 0, th: 0, fth: 0, P0: 0, show: false, credit: 0, sumPen: 0, nets0: null, hereG: 0, ready: false };
  var SHOW = false, HOPM = 63, hopN = 0, CAP = 1800, fb = null, scan = { on: false, wait: 0 }, openA = [1, 0, 0, 0];
  var HS = [], PEN = [];   // hurdles set down: { x, z, a, cells, h, t }; the cells next to them (to count what they catch)

  function makeCycle(k, reg, lk) {
    if (k === 0) return { k: 0, c: 18, b: 3, h: 3.6, f: 2.8, S: 1.6, d: 0, show: 1 };
    var r = WR.rng(7001 + k * 131 + reg * 977), C = CALM[reg], S = STR[reg];
    var c = C[0] + r() * (C[1] - C[0]), b = 2.2 + r(), h = 2.6 + r() * 2, f = 2 + r(), s = S[0] + r() * (S[1] - S[0]);
    var base = reg === 3 && lk >= 0 ? SEQ[Math.floor(Math.max(0, k - lk) / 2) % 8] : 0;
    return { k: k, c: +c.toFixed(2), b: +b.toFixed(2), h: +h.toFixed(2), f: +f.toFixed(2), S: +s.toFixed(3), d: Math.round(base + (r() * 2 - 1) * JIT[reg]), show: 0 };
  }
  function cycLen(cy) { return cy.c + cy.b + cy.h + cy.f; }
  // the gust's strength t seconds into its cycle, and which part of it that is (0 calm, 1 rising, 2 gusting, 3 dropping)
  function envG(cy, t) {
    if (t < cy.c) return 0; t -= cy.c;
    if (t < cy.b) { var u = t / cy.b; return cy.S * u * u * (3 - 2 * u); } t -= cy.b;
    if (t < cy.h) return cy.S * (1 + 0.1 * Math.sin(t * 5.1 + cy.k) * Math.sin(t * 1.7));
    t -= cy.h; if (t < cy.f) { var v = t / cy.f; return cy.S * (1 - v * v * (3 - 2 * v)); }
    return 0;
  }
  function phaseOf(cy, t) { return t < cy.c ? 0 : t < cy.c + cy.b ? 1 : t < cy.c + cy.b + cy.h ? 2 : t < cycLen(cy) ? 3 : 0; }
  function regime(st) { for (var i = 3; i > 0; i--) if (st.unlocked[i]) return i; return 0; }
  function projMin(wx, wz) { var x0 = WR.X0, z0 = WR.Z0, x1 = x0 + GW * WR.CELL, z1 = z0 + GH * WR.CELL; return Math.min(x0 * wx + z0 * wz, x1 * wx + z0 * wz, x0 * wx + z1 * wz, x1 * wx + z1 * wz); }

  // how tall what stands on each cell is, for shelter (walls, the cottage, the lighthouse, beds, hut, bins, the fence)
  function buildHeights() {
    var H = new Float32Array(NC), rect = WR.rect, disc = WR.disc, k;
    WR.WALLS.forEach(function (w) { rect(H, w[0], w[1], w[2], w[3], w[4]); });
    rect(H, HOUSE.x0, HOUSE.x1, HOUSE.z0, HOUSE.z1, 5);
    disc(H, LIGHT.x, LIGHT.z, LIGHT.r, 14); disc(H, STAFF.x, STAFF.z, STAFF.r, 0.6);
    rect(H, HUT[0], HUT[1], HUT[2], HUT[3], 2.8);
    BEDS.forEach(function (b) { rect(H, b[0], b[1], b[2], b[3], 0.45); });
    WTREES.forEach(function (t) { disc(H, t[0], t[1], 1.5 * t[2], 1.6); });
    WR.BINS.forEach(function (b) { rect(H, b.x - .7, b.x + .7, b.z - .7, b.z + .7, 1.2); });
    WR.BENCHES.forEach(function (b) { if (b[2]) rect(H, b[0] - .3, b[0] + .3, b[1] - .9, b[1] + .9, .45); else rect(H, b[0] - .9, b[0] + .9, b[1] - .3, b[1] + .3, .45); });
    for (k = 0; k < NC; k++) if (WR.areaOf[k] === LOOKOUT && SOL[k] && !H[k] && lookIn(WR.cellX(k), WR.cellZ(k)) >= 0) H[k] = 0.7;
    return H;
  }
  /* The wind field for direction th over cells [i0, i1) x [j0, j1): for each open cell, march upwind up to LMAX and take
     the most shelter any obstacle gives; then turn the wind along nearby walls (most of the part blowing into a wall is
     taken away, so leaves slide along it and gather in corners and against it); times how open the area is. */
  function fieldRows(th, i0, i1, j0, j1, fx, fz, lag, p0) {
    var wx = Math.cos(th), wz = Math.sin(th), X0 = WR.X0, Z0 = WR.Z0, C = WR.CELL, area = WR.areaOf, S = Math.round(LMAX / C), sx = -wx * C, sz = -wz * C;
    var i, j, c, s, di, dj;
    for (j = j0; j < j1; j++) for (i = i0; i < i1; i++) {
      c = i + j * GW; var x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C, a = area[c];
      lag[c] = Math.min(255, Math.max(0, Math.round((x * wx + z * wz - p0) / GUSTV * 20)));
      if (a < 0 || SOL[c]) { fx[c] = fz[c] = 0; continue; }
      var E = 1, px = x, pz = z;
      for (s = 1; s <= S; s++) {
        px += sx; pz += sz; var ci = Math.floor((px - X0) / C), cj = Math.floor((pz - Z0) / C);
        if (ci < 0 || cj < 0 || ci >= GW || cj >= GH) break;
        var cc = ci + cj * GW, h = HT[cc]; if (HH[cc] && h < 1.1) h = 1.1; if (h <= 0) continue;
        var L = LEE * h; if (L > LMAX) L = LMAX; var d = s * C; if (d >= L) continue;
        var t = d / L, e = t < EDDY ? EDDYF * Math.sin(Math.PI * t / EDDY) : Math.pow((t - EDDY) / (1 - EDDY), FADE);
        if (e < E) E = e;
      }
      var nx = 0, nz = 0;
      for (dj = -2; dj <= 2; dj++) for (di = -2; di <= 2; di++) {
        if (!di && !dj) continue; var ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH || !SOL[ni + nj * GW]) continue;
        var dd = di * di + dj * dj, wg = (dd === 1 ? 1 : dd === 2 ? .8 : dd === 4 ? .5 : dd === 5 ? .4 : .3) / Math.sqrt(dd);
        nx -= di * wg; nz -= dj * wg;
      }
      var dx = wx, dz = wz, nl = Math.hypot(nx, nz);
      if (nl > 0.05) { var ux = nx / nl, uz = nz / nl, dot = wx * ux + wz * uz; if (dot < 0) { var kk = 0.75 * Math.min(1, nl / 2); dx -= ux * dot * kk; dz -= uz * dot * kk; } }
      var m = E * MULT[a]; fx[c] = m * dx; fz[c] = m * dz;
    }
  }
  function buildField(th) { var p0 = projMin(Math.cos(th), Math.sin(th)); fieldRows(th, 0, GW, 0, GH, FX, FZ, LAG, p0); wind.fth = th; wind.P0 = p0; fb = null; }
  // a new direction is worked out a band of rows a frame while the air is calm, then swapped in
  function startRebuild(th) { fb = { th: th, j: 0, p0: projMin(Math.cos(th), Math.sin(th)) }; }
  function stepRebuild(rows) {
    if (!fb) return; var j1 = Math.min(GH, fb.j + rows); fieldRows(fb.th, 0, GW, fb.j, j1, FX2, FZ2, LAG2, fb.p0); fb.j = j1;
    if (fb.j >= GH) { var t = FX; FX = FX2; FX2 = t; t = FZ; FZ = FZ2; FZ2 = t; t = LAG; LAG = LAG2; LAG2 = t; wind.fth = fb.th; wind.P0 = fb.p0; fb = null; }
  }
  // after a hurdle goes down or comes up: the field again round it (and a direction being worked out starts again)
  function refieldNear(x, z) {
    var C = WR.CELL, R = LMAX + 1.8, i0 = Math.max(0, Math.floor((x - R - WR.X0) / C)), i1 = Math.min(GW, Math.ceil((x + R - WR.X0) / C)), j0 = Math.max(0, Math.floor((z - R - WR.Z0) / C)), j1 = Math.min(GH, Math.ceil((z + R - WR.Z0) / C));
    fieldRows(wind.fth, i0, i1, j0, j1, FX, FZ, LAG, wind.P0); if (fb) fb.j = 0;
  }

  /* The push on every moving leaf (WR.leafHooks.force): a lookup and a few sums. A leaf low in a heap is sheltered by
     the ones on top; one resting against something it cannot pass is left alone, so it settles and sleeps. Some leaves
     on the ground hop when the gust is strong (all of them, in the first gust). */
  function force(i, dt, X) {
    var c = X.lcell[i]; if (c < 0) return;
    var fx = FX[c], fz = FZ[c]; if (fx === 0 && fz === 0) return;
    var g = GB[(gs - LAG[c]) & 255]; if (g < 0.02) return;
    var k = g * WTL[i & 15];
    if (X.vy[i] === 0) {
      var cnt = X.cnt, cov = cnt[c] - 1 - X.rank[i], d1, d2, n0 = cnt[c];
      if (!SHOW && cov > 2) k *= 2 / cov;
      if (fx * fx >= fz * fz) { d1 = c + (fx > 0 ? 1 : -1); if (SOL[d1] || cnt[d1] >= 26 && cnt[d1] >= n0) { if (fz * fz < 0.09 * fx * fx) return; d2 = c + (fz > 0 ? GW : -GW); if (SOL[d2] || cnt[d2] >= 26 && cnt[d2] >= n0) return; } }
      else { d1 = c + (fz > 0 ? GW : -GW); if (SOL[d1] || cnt[d1] >= 26 && cnt[d1] >= n0) { if (fx * fx < 0.09 * fz * fz) return; d2 = c + (fx > 0 ? 1 : -1); if (SOL[d2] || cnt[d2] >= 26 && cnt[d2] >= n0) return; } }
      k *= GAG[GT[c]] * dt; X.vx[i] += fx * k; X.vz[i] += fz * k;
      if (g > HOPPY && ((i + hopN) & HOPM) === 0 && (cov <= 2 || SHOW)) X.vy[i] += 0.45 + g * 0.75 * WTL[(i >> 4) & 15];
    } else { k *= GAIR * dt; X.vx[i] += fx * k; X.vz[i] += fz * k; X.spin[i] += (fx - fz) * k * 3; }
  }
  // is the way downwind of cell c blocked (a wall, a full heap)?
  function blockedDown(c, fx, fz, cnt) {
    var d1, d2, n0 = cnt[c];
    if (fx * fx >= fz * fz) { d1 = c + (fx > 0 ? 1 : -1); if (!(SOL[d1] || cnt[d1] >= 26 && cnt[d1] >= n0)) return false; if (fz * fz < 0.09 * fx * fx) return true; d2 = c + (fz > 0 ? GW : -GW); return !!(SOL[d2] || cnt[d2] >= 26 && cnt[d2] >= n0); }
    d1 = c + (fz > 0 ? GW : -GW); if (!(SOL[d1] || cnt[d1] >= 26 && cnt[d1] >= n0)) return false; if (fx * fx < 0.09 * fz * fz) return true; d2 = c + (fx > 0 ? 1 : -1); return !!(SOL[d2] || cnt[d2] >= 26 && cnt[d2] >= n0);
  }
  /* Waking: sweep the cells within REACH of the player, a slice a frame, and wake the top few leaves of every open,
     gusty stack (all of them in the first gust) that has somewhere to go; then rest half a second and sweep again. */
  function wakeScan(dt, ctx) {
    var X = ctx.X; if (!X || X.awakeCount() >= CAP) return;
    if (!scan.on) {
      if (scan.wait > 0) { scan.wait -= dt; return; }
      var p = ctx.p, C = WR.CELL; scan.i0 = Math.max(1, Math.floor((p.x - REACH - WR.X0) / C)); scan.i1 = Math.min(GW - 2, Math.floor((p.x + REACH - WR.X0) / C));
      scan.j0 = Math.max(1, Math.floor((p.z - REACH - WR.Z0) / C)); scan.j1 = Math.min(GH - 2, Math.floor((p.z + REACH - WR.Z0) / C)); scan.i = scan.i0; scan.j = scan.j0; scan.on = true;
    }
    var cnt = X.cnt, head = X.head, next = X.next, rank = X.rank, st = X.st, area = WR.areaOf, budget = SHOW ? 400 : 150, room = CAP - X.awakeCount(), woke = 0, cells = 0, l;
    if (budget > room) budget = room;
    while (scan.j <= scan.j1 && cells < 2600 && woke < budget) {
      var c = scan.i + scan.j * GW; cells++;
      if (cnt[c]) {
        var fx = FX[c], fz = FZ[c];
        if (fx * fx + fz * fz > 0.04 && openA[area[c]] && GB[(gs - LAG[c]) & 255] > 0.15 && (SHOW || !blockedDown(c, fx, fz, cnt))) {
          var top = SHOW ? 0 : cnt[c] - 4;
          for (l = head[c]; l >= 0; l = next[l]) if (st[l] === 1 && rank[l] >= top) { X.wake(l); X.touched[X.area[l]] = true; woke++; }
        }
      }
      if (++scan.i > scan.i1) { scan.i = scan.i0; scan.j++; }
    }
    if (scan.j > scan.j1) { scan.on = false; scan.wait = 0.5; }
  }

  /* ---------- hurdles ---------- */
  var A4 = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4];
  var HICON = 'M5 4v17M10 4v17M15 4v17M20 4v17M3 8h19M3 12.5h19M3 17h19';   // the hurdle's picture (tool slot, HUD count)
  // the cells a 2 m hurdle covers, centred on (x, z) at angle a4 (0: along x ... 3: 135 degrees); diagonal steps are
  // filled in so no leaf slips between two cells that only touch at a corner
  function hurdleCells(x, z, a4) {
    var dx = Math.cos(A4[a4]), dz = Math.sin(A4[a4]), out = [], seen = {}, prev = -1, t, c;
    for (t = -1; t <= 1.0001; t += 0.125) {
      c = WR.cellOf(x + dx * t, z + dz * t); if (c < 0) return null;
      if (prev >= 0 && c !== prev) { var pi = prev % GW, pj = (prev / GW) | 0, ci = c % GW, cj = (c / GW) | 0;
        if (pi !== ci && pj !== cj) { var f = ci + pj * GW; if (!seen[f]) { seen[f] = 1; out.push(f); } } }
      if (!seen[c]) { seen[c] = 1; out.push(c); } prev = c;
    }
    return out;
  }
  function snapCell(v, o) { return o + (Math.floor((v - o) / WR.CELL) + 0.5) * WR.CELL; }
  /* A phone held upright: a bar of four tools, centred, reaches under the Kneel and Lift buttons on the right. While
     this story is on (choosing a story reloads the page) a bar of four or more keeps 96 px clear of the right edge
     instead, with narrower slots on the narrowest phones, and the wind line (a row of its own, under the sack) may
     use the width of the screen. Shorter bars, laptops and phones held sideways are untouched. */
  function phoneHud() {
    if (document.getElementById('gullHud')) return;
    var el = document.createElement('style'), v = '.slot:not([hidden])', four = 'body.touch #hTools:has(' + v + '~' + v + '~' + v + '~' + v + ')';
    el.id = 'gullHud';
    el.textContent = '@media (orientation:portrait){' + four + '{left:auto;right:calc(96px + var(--sr));transform:none}' +
      'body.touch #hStory{max-width:calc(100vw - 24px - var(--sl) - var(--sr))}}' +
      '@media (orientation:portrait) and (max-width:370px){' + four + '{gap:5px}' + four + ' .slot{width:50px}}';
    document.head.appendChild(el);
  }
  // where the player is aiming on the ground (as the hands do), and the angle that puts the hurdle broadside to them
  function aimAt(p, fwd, out) {
    var d = 2.6, hl = Math.hypot(fwd.x, fwd.z) || 1;
    if (fwd.y < -0.05) d = Math.min(3.4, Math.max(1.5, (p.y + p.eye) / -fwd.y * hl));
    out.x = snapCell(p.x + fwd.x / hl * d, WR.X0); out.z = snapCell(p.z + fwd.z / hl * d, WR.Z0);
    var a = Math.atan2(fwd.x / hl, -fwd.z / hl); out.a = ((Math.round(a / (Math.PI / 4)) % 4) + 4) % 4;
    return out;
  }
  // can a hurdle go here? 0: yes; 1: not on open ground; 2: too close to the player (strands is checked on the click)
  function hurdleWhy(x, z, a4, ctx, cells) {
    if (!cells) return 1;
    for (var k = 0; k < cells.length; k++) { var c = cells[k], ar = WR.areaOf[c]; if (SOL[c] || WR.pblock[c] || WR.inlet[c] >= 0 || WR.gateCell[c] || ar < 0 || !ctx.isOpen(ar)) return 1; }
    var p = ctx.p, dx = Math.cos(A4[a4]), dz = Math.sin(A4[a4]), qx = p.x - x, qz = p.z - z, t = Math.max(-1, Math.min(1, qx * dx + qz * dz)), ex = qx - dx * t, ez = qz - dz * t;
    return ex * ex + ez * ez < 0.36 ? 2 : 0;
  }
  function penCells() {
    PEN.length = 0; var seen = {};
    HS.forEach(function (h) { h.cells.forEach(function (c) { for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) { var d = c + di + dj * GW; if (d >= 0 && d < NC && !seen[d] && !SOL[d]) { seen[d] = 1; PEN.push(d); } } }); });
  }
  function penSum(X) { var s = 0; if (X) for (var k = 0; k < PEN.length; k++) s += X.cnt[PEN[k]]; return s; }
  function putHurdle(x, z, a, cells, ctx, quiet) {
    var h = WR.block(cells, { seal: false });
    for (var k = 0; k < cells.length; k++) HH[cells[k]]++;
    HS.push({ x: x, z: z, a: a, cells: cells, h: h, t: quiet ? 1 : 0 });
    if (FX) refieldNear(x, z); penCells(); hurdleDraw(); if (ctx.world) ctx.world.sun.shadow.needsUpdate = true;
  }
  function liftHurdle(n, ctx) {
    var H = HS[n]; WR.unblock(H.h); for (var k = 0; k < H.cells.length; k++) if (HH[H.cells[k]]) HH[H.cells[k]]--;
    HS.splice(n, 1); refieldNear(H.x, H.z); penCells(); hurdleDraw(); ctx.world.sun.shadow.needsUpdate = true;
    return H;
  }
  function saveHurdles(ctx) { ctx.state.story.hs = HS.map(function (h) { return [h.x, h.z, h.a]; }); ctx.changed(); }
  // put back what was saved: all at once if together they shut nothing in, else one by one, dropping any that would
  function restoreHurdles(ctx) {
    var list = (ctx.state.story.hs || []).filter(function (q) { return Array.isArray(q) && q.length === 3 && q[2] >= 0 && q[2] < 4; }).slice(0, 8), ok = [], all = [], k;
    list.forEach(function (q) { var cells = hurdleCells(q[0], q[1], q[2]); if (cells && hurdleWhyStatic(cells, ctx) && !cells.some(function (c) { return all.indexOf(c) >= 0; })) { ok.push([q, cells]); all = all.concat(cells); } });
    if (ok.length && WR.strands(all).length) {
      var keep = [], acc = [];
      for (k = 0; k < ok.length; k++) { var t = acc.concat(ok[k][1]); if (!WR.strands(t).length) { keep.push(ok[k]); acc = t; } }
      ok = keep;
    }
    ok.forEach(function (e) { putHurdle(e[0][0], e[0][1], e[0][2], e[1], ctx, true); });
    if (ok.length !== list.length) saveHurdles(ctx);
  }
  function hurdleWhyStatic(cells, ctx) { for (var k = 0; k < cells.length; k++) { var c = cells[k], ar = WR.areaOf[c]; if (SOL[c] || WR.inlet[c] >= 0 || WR.gateCell[c] || ar < 0 || !ctx.isOpen(ar)) return false; } return true; }

  /* ---------- what you see: shared wind for the plants and cloth ---------- */
  var V = { t: 0, gv: 0.3, hv: 0, tr: null, lamp: 0, lampOn: false, roll: 0, arrowA: null, arrowEl: null, reduce: false, hurdleGeo: null, look: 'day', sea: null, q: '', t0: 0, work: 0, capK: 1 };
  var U = { uWind: { value: new THREE.Vector3(1, 0, 0.3) }, uTime: { value: 0 }, uG: { value: new Float32Array(32) }, uP0: { value: 0 } };
  // bend a plant material's vertices with the wind (height above the ground squared), the same gust as the leaves feel
  function windify(mat, amp, flut) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = U.uWind; sh.uniforms.uTime = U.uTime; sh.uniforms.uG = U.uG; sh.uniforms.uP0 = U.uP0;
      sh.vertexShader = 'uniform vec3 uWind;\nuniform float uTime;\nuniform float uG[32];\nuniform float uP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'float gk = clamp((dot(position.xz, uWind.xy) - uP0) * 0.6667, 0.0, 30.0);',
        'int gi = int(gk);',
        'float gw = mix(uG[gi], uG[gi + 1], gk - float(gi)) + 0.12;',
        'float hh = max(position.y, 0.0);',
        'float ph = uTime * 2.3 + position.x * 0.71 + position.z * 0.53;',
        'float bend = ' + amp.toFixed(3) + ' * hh * hh * gw;',
        'float flut = ' + flut.toFixed(3) + ' * hh * (0.3 + gw) * sin(ph * (1.0 + 0.8 * gw));',
        'transformed.x += uWind.x * bend + uWind.y * flut;',
        'transformed.z += uWind.y * bend - uWind.x * flut;',
        'transformed.y -= min(bend * bend * 0.6 / max(hh, 0.05), hh * 0.5);'].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'gullwind' + amp + '_' + flut; };
    return mat;
  }

  /* ---------- textures made in code ---------- */
  function texDryStone(kit) {
    var r = kit.rng(611);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = '#3e3b35'; g.fillRect(0, 0, n, n);
      var rows = [], sum = 0, k; while (sum < n - 30) { var hr = 26 + r() * 30; rows.push(hr); sum += hr; } rows = rows.map(function (h) { return h * n / sum; });
      var cols = ['#8d897f', '#9a958a', '#7f7b72', '#a39d90', '#86837a', '#958f80', '#7a776f'], y = 0;
      rows.forEach(function (hr) {
        var x = -r() * 50;
        while (x < n) {
          var w = 36 + r() * 74, c = cols[(r() * cols.length) | 0], sk = (r() - .5) * 6, inset = 2 + r() * 2.5;
          [0, -n].forEach(function (o) { var x0 = x + o + inset, y0 = y + inset, ww = w - inset * 2, hh = hr - inset * 2;
            g.fillStyle = c; g.beginPath(); g.moveTo(x0 + 4, y0 + sk * .3); g.lineTo(x0 + ww - 3, y0 - sk * .3); g.quadraticCurveTo(x0 + ww + 1, y0 + hh * .5, x0 + ww - 2, y0 + hh); g.lineTo(x0 + 3, y0 + hh + sk * .2); g.quadraticCurveTo(x0 - 2, y0 + hh * .5, x0 + 4, y0 + sk * .3); g.fill();
            g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x0 + 3, y0, ww - 6, 3); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x0 + 3, y0 + hh - 3, ww - 6, 3); });
          x += w;
        }
        y += hr;
      });
      for (k = 0; k < 900; k++) { g.fillStyle = ['rgba(196,170,90,.55)', 'rgba(150,160,90,.45)', 'rgba(220,214,190,.4)', 'rgba(60,60,50,.18)'][(r() * 4) | 0]; var lx = r() * n, ly = r() * n, s = 1 + r() * 4; g.beginPath(); g.ellipse(lx, ly, s, s * .7, 0, 0, 6.3); g.fill(); }
    });
  }
  function texCobble(kit) {
    var r = kit.rng(612);
    return kit.canvas(512, function (g, n) {
      g.fillStyle = '#4b4842'; g.fillRect(0, 0, n, n);
      var rowsN = 14, rh = n / rowsN, cols = ['#8c887f', '#7d7a73', '#9a948a', '#857f73', '#77736a', '#a09a8e', '#8a8378'];
      for (var j = 0; j < rowsN; j++) {
        var x = -r() * 40;
        while (x < n) { var w = 30 + r() * 22, c = cols[(r() * cols.length) | 0], y0 = j * rh;
          [0, -n].forEach(function (o) { var cx = x + o + w / 2, cy = y0 + rh / 2; var gr = g.createRadialGradient(cx - w * .12, cy - rh * .18, 2, cx, cy, w * .6); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)');
            g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, w / 2 - 2.5, rh / 2 - 2.5, 0, 0, 6.3); g.fill(); g.fillStyle = gr; g.fill(); });
          x += w; }
      }
      for (var k = 0; k < 500; k++) { g.fillStyle = ['rgba(90,110,60,.5)', 'rgba(70,90,50,.45)', 'rgba(0,0,0,.12)', 'rgba(255,255,255,.08)'][(r() * 4) | 0]; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 3); }
    });
  }
  function texTurf(kit) {
    var c = kit.textures.lawn(), g = c.getContext('2d'), r = kit.rng(613), n = c.width;
    g.fillStyle = 'rgba(176,164,92,.2)'; g.fillRect(0, 0, n, n);
    for (var k = 0; k < 2200; k++) { g.strokeStyle = ['rgba(196,186,110,.45)', 'rgba(120,130,70,.4)', 'rgba(150,150,80,.35)'][(r() * 3) | 0]; var x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - 4 - r() * 6); g.stroke(); }
    return c;
  }
  function texHeath(kit) {
    var r = kit.rng(5303);
    return kit.canvas(256, function (g, n) {
      g.fillStyle = '#6c7444'; g.fillRect(0, 0, n, n);
      var cols = ['rgba(128,134,74,.55)', 'rgba(86,96,50,.55)', 'rgba(156,146,86,.45)', 'rgba(112,86,62,.35)', 'rgba(126,92,118,.3)', 'rgba(58,76,42,.5)'], k;
      for (k = 0; k < 520; k++) { g.fillStyle = cols[(r() * cols.length) | 0]; var x = r() * n, y = r() * n, rx = 3 + r() * 11, ry = 2 + r() * 6, ro = r() * 3;
        for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) { g.beginPath(); g.ellipse(x + ox * n, y + oy * n, rx, ry, ro, 0, 6.3); g.fill(); } }
      g.lineWidth = 1.2; for (k = 0; k < 2600; k++) { g.strokeStyle = ['rgba(170,170,96,.5)', 'rgba(70,90,44,.5)', 'rgba(196,184,120,.35)'][(r() * 3) | 0]; var sx = r() * n, sy = r() * n; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - .5) * 4, sy - 3 - r() * 5); g.stroke(); }
    });
  }
  function canvasOf(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }

  /* ---------- the coast: the cliff edge, west to east round the point ---------- */
  var COAST = null, LAND = null;
  function coast() {
    if (COAST) return COAST;
    var K = [[-420, 64], [-260, 58], [-150, 54], [-90, 50], [-58, 46], [-40, 41], [-29, 35], [-23.5, 27], [-21.5, 19], [-20.2, 11], [-19.6, 3], [-19.2, -5], [-18.6, -12], [-18.2, -19], [-16.2, -24], [-15.9, -28.2], [-15.9, -32]];
    var a, k; for (k = 1; k <= 4; k++) { a = Math.PI + k * Math.PI / 10; K.push([-6 + 9.9 * Math.cos(a), -32 + 9.9 * Math.sin(a)]); }
    K.push([-4, -41.9], [0, -42.4], [4, -41.9]);
    for (k = 1; k <= 4; k++) { a = 1.5 * Math.PI + k * Math.PI / 10; K.push([6 + 9.9 * Math.cos(a), -32 + 9.9 * Math.sin(a)]); }
    K.push([15.9, -32], [15.9, -28.2], [16.3, -24], [18.4, -19], [18.9, -12], [19.3, -5], [19.8, 3], [20.4, 11], [21.8, 19], [24, 27], [29.5, 35], [41, 41], [60, 46], [92, 50], [155, 54], [265, 58], [420, 64]);
    var r = WR.rng(3301), out = [];
    for (k = 0; k < K.length - 1; k++) {
      var p = K[k], q = K[k + 1], near = Math.abs(p[0]) < 70 && Math.abs(q[0]) < 70, len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(len / (near ? 2.1 : 14))), nx = -(q[1] - p[1]) / len, nz = (q[0] - p[0]) / len;
      for (var s = 0; s < n; s++) { var t = s / n, j = s === 0 ? (near ? (r() - .5) * .4 : 0) : (r() - .5) * (near ? 0.7 : 6); out.push([p[0] + (q[0] - p[0]) * t + nx * j, p[1] + (q[1] - p[1]) * t + nz * j]); }
    }
    out.push(K[K.length - 1]);
    COAST = out; LAND = out.concat([[420, 520], [-420, 520]]);
    return COAST;
  }
  function inLand(x, z) {
    var P = LAND, inside = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; }
    return inside;
  }
  function coastDist(x, z) {
    var best = 1e9, P = COAST; for (var i = 0; i < P.length - 1; i++) { var ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)), dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz; if (d < best) best = d; }
    return Math.sqrt(best);
  }
  // somewhere on the heath: on land, away from the cliff edge, the gardens and the cottage
  function heathOk(x, z, edge) {
    if (!inLand(x, z) || coastDist(x, z) < edge) return false;
    var A = WR.PLANS.gull.areas; for (var k = 0; k < A.length; k++) { var a = A[k]; if (x > a.x0 - .9 && x < a.x1 + .9 && z > a.z0 - .9 && z < a.z1 + .9) return false; }
    return !(x > HOUSE.x0 - 1.2 && x < HOUSE.x1 + 4.2 && z > HOUSE.z0 - 1.5 && z < HOUSE.z1 + 1.2);
  }
  // the outward (seaward) direction at each coast point
  function coastNormals(P) {
    var N = [];
    for (var i = 0; i < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, nx = tz / l, nz = -tx / l;
      if (inLand(P[i][0] + nx * 0.6, P[i][1] + nz * 0.6)) { nx = -nx; nz = -nz; } N.push([nx, nz]); }
    return N;
  }

  /* ---------- the scenery ---------- */
  // bands down the cliff: depth, how far out, how rough, colour
  var BANDS = [[-0.02, 0, 0, '#4b4632'], [-1.1, 0.3, 0.25, '#5d5747'], [-4.6, 0.75, 0.8, '#8a877e'], [-10, 0.5, 1.1, '#7c7970'], [-15.5, 1.1, 1.2, '#8b8576'], [-20.4, 1.7, 1.3, '#5c5a54'], [-23.4, 2.6, 1.4, '#393b3b'], [-27, 5.2, 2.0, '#47463f']];
  function drawCliffs(B, lin) {
    var P = coast(), NRM = coastNormals(P), r = WR.rng(4402), V3 = [], i, b, nb = BANDS.length, lich = lin('#b09a5c'), col = new THREE.Color();
    for (i = 0; i < P.length; i++) { var row = [], tx = -NRM[i][1], tz = NRM[i][0];
      for (b = 0; b < nb; b++) { var B0 = BANDS[b], o = B0[1] + (b ? (r() - .4) * B0[2] : 0), sl = b && b < nb - 1 ? (r() - .5) * 0.7 : 0, y = B0[0] + (b && b < nb - 1 ? (r() - .5) * 0.9 : 0);
        col.copy(lin(B0[3])).multiplyScalar(0.82 + r() * 0.34); if (b >= 2 && b <= 4 && r() < 0.2) col.lerp(lich, 0.6);
        row.push([P[i][0] + NRM[i][0] * o + tx * sl, y, P[i][1] + NRM[i][1] * o + tz * sl, col.r, col.g, col.b]); }
      V3.push(row); }
    var pos = [], nor = [], cc = [], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
    function tri(a, c, d, ox, oz) {
      e1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); nn.crossVectors(e1, e2).normalize(); if (nn.x * ox + nn.z * oz < 0) nn.negate();
      [a, c, d].forEach(function (v) { pos.push(v[0], v[1], v[2]); nor.push(nn.x, nn.y, nn.z); cc.push(v[3], v[4], v[5]); });
    }
    for (i = 0; i < P.length - 1; i++) for (b = 0; b < nb - 1; b++) { var ox = NRM[i][0], oz = NRM[i][1]; tri(V3[i][b], V3[i + 1][b], V3[i + 1][b + 1], ox, oz); tri(V3[i][b], V3[i + 1][b + 1], V3[i][b + 1], ox, oz); }
    B.raw(pos, nor, cc);
  }
  // the sea: one big plane with moving ripples that mirrors the sky (a copy of the sky picture, flipped to match)
  function seaEnv(skyCanvas) {
    var c = canvasOf(512, 256, function (g, w, h) { g.translate(w, 0); g.scale(-1, 1); g.drawImage(skyCanvas, 0, 0, w, h); });
    var t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; return t;
  }
  function seaNormals() {
    var n = 256, hgt = new Float32Array(n * n), i, j, k, W = [[1, 2, .9, 1.3], [3, -1, .5, 4.1], [-2, 3, .45, 2.2], [5, 2, .25, .7], [-4, -5, .2, 5.3], [7, -3, .14, 3.1], [2, 9, .1, 1.9], [-9, 4, .08, .4]];
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var h = 0; for (k = 0; k < W.length; k++) h += W[k][2] * Math.sin((W[k][0] * i + W[k][1] * j) / n * 6.2832 + W[k][3]); hgt[i + j * n] = h; }
    var c = canvasOf(n, n, function (g) { var im = g.createImageData(n, n), d = im.data;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var hx = hgt[((i + 1) % n) + j * n] - hgt[((i + n - 1) % n) + j * n], hz = hgt[i + ((j + 1) % n) * n] - hgt[i + ((j + n - 1) % n) * n], nx = -hx * 2.2, nz = -hz * 2.2, l = Math.sqrt(nx * nx + nz * nz + 1), o = (i + j * n) * 4;
        d[o] = (nx / l * .5 + .5) * 255; d[o + 1] = (nz / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = 255; }
      g.putImageData(im, 0, 0); });
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(130, 130); t.anisotropy = 4; return t;
  }
  function drawSea(ctx, skyMap) {
    var lin = ctx.lin, geo = new THREE.PlaneGeometry(1600, 1600, 1, 1); geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshStandardMaterial({ color: lin('#174352'), roughness: 0.2, metalness: 0, normalMap: seaNormals(), normalScale: new THREE.Vector2(0.4, 0.4), envMap: seaEnv(skyMap.image), envMapIntensity: 0.85 });
    // two samples of the ripples at different sizes and angles, so the repeat does not show; calmer far away
    var A1 = 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', chunk = THREE.ShaderChunk && THREE.ShaderChunk.normal_fragment_maps;
    if (chunk && chunk.indexOf(A1) >= 0) {
      mat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', chunk.replace(A1, A1 +
        ' vec3 mapN2 = texture2D( normalMap, mat2( 0.8, 0.6, -0.6, 0.8 ) * vNormalMapUv * 0.29 + vec2( 0.37, 0.11 ) ).xyz * 2.0 - 1.0;' +
        ' mapN.xy = ( mapN.xy * 0.55 + mapN2.xy ) * clamp( 1.2 - length( vViewPosition ) / 240.0, 0.18, 1.0 );')); };
      mat.customProgramCacheKey = function () { return 'gullsea'; };
    }
    var sea = new THREE.Mesh(geo, mat); sea.position.y = SEA_Y; sea.renderOrder = -5; ctx.scene.add(sea); V.sea = sea;
    // surf along the foot of the cliffs round the point
    var P = coast(), NRM = coastNormals(P), pos = [], uv = [], idx = [], dist = 0, i, n = 0;
    for (i = 0; i < P.length; i++) {
      if (i) dist += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (Math.abs(P[i][0]) > 90 || P[i][1] > 70) continue;
      var x = P[i][0], z = P[i][1], nx = NRM[i][0], nz = NRM[i][1];
      pos.push(x + nx * 1.8, SEA_Y + .06, z + nz * 1.8, x + nx * 8.5, SEA_Y + .06, z + nz * 8.5); uv.push(dist / 9, 0, dist / 9, 1);
      if (n) { var a0 = (n - 1) * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); } n++;
    }
    var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
    var r = WR.rng(818), foamC = canvasOf(256, 128, function (g, w, h) {
      for (var k = 0; k < 700; k++) { var y = Math.pow(r(), 1.9) * h, x = r() * w, rad = 2.5 + r() * 9 * (1 - y / h), a = 0.85 * (1 - y / h) + 0.08; g.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; [0, -w, w].forEach(function (o) { g.beginPath(); g.ellipse(x + o, y, rad * 1.8, rad * .7, 0, 0, 6.3); g.fill(); }); }
    });
    var ft = new THREE.CanvasTexture(foamC); ft.wrapS = THREE.RepeatWrapping; ft.wrapT = THREE.ClampToEdgeWrapping; ft.encoding = THREE.sRGBEncoding;
    var foam = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: lin('#ffffff'), map: ft, transparent: true, depthWrite: false, opacity: 0.85 })); foam.renderOrder = -4; ctx.scene.add(foam); V.foam = foam;
  }
  function drawHeath(ctx) {
    var P = LAND, shape = new THREE.Shape(P.map(function (p) { return new THREE.Vector2(p[0], -p[1]); })), geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
    var t = ctx.tex(texHeath(ctx), 1); t.repeat.set(0.24, 0.24);
    var m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t })); m.position.y = -0.02; m.receiveShadow = true; ctx.scene.add(m);
  }
  // a small eight-sided bead (flowers, berries): far cheaper than a ball
  function dot(r) { return new THREE.OctahedronGeometry(r, 0); }
  // a sea stack: a rough tapering column of the cliff rock, darker and wet at the foot, with grass on top
  function seaStack(B, x, z, r, h, seed) {
    var g = new THREE.CylinderGeometry(r * 0.7, r, h + 4, 9, 5), P = g.attributes.position, rr = WR.rng(seed), cache = {}, i;
    for (i = 0; i < P.count; i++) { var key = P.getX(i).toFixed(2) + P.getY(i).toFixed(2) + P.getZ(i).toFixed(2), k = cache[key] || (cache[key] = [0.78 + rr() * 0.4, (rr() - .5) * 0.5]);
      P.setXYZ(i, P.getX(i) * k[0], P.getY(i) + (Math.abs(P.getY(i)) < (h + 4) / 2 - 0.01 ? k[1] : 0), P.getZ(i) * k[0]); }
    g.computeVertexNormals(); B.add(g, seed % 2 ? '#7c786f' : '#86817a', x, SEA_Y + (h + 4) / 2 - 4, z, 0, 0.12);
    B.cyl(x, SEA_Y + 0.4, z, r * 1.02, r * 1.08, 2.2, '#3a3c3b', 9);
    B.blob(x, SEA_Y + h + 0.05, z, r * 0.72, '#5f6a46', 0.22, seed + 1);
  }
  // gorse, sea pinks, rocks and grass on the heath; fields, a farm and hills on the mainland; stacks in the sea
  function drawHeathThings(ctx, B, grass) {
    var r = WR.rng(919), k, n, x, z, tries;
    for (k = 0, tries = 0; k < 46 && tries < 900; tries++) { x = -30 + r() * 60; z = -44 + r() * 80; if (!heathOk(x, z, 2.2)) continue; k++;
      var s = 0.55 + r() * 0.6; for (n = 0; n < 3; n++) B.blob(x + (r() - .5) * s * 1.6, 0.35 * s + n * 0.12, z + (r() - .5) * s * 1.6, 0.55 * s, ['#2f4a26', '#3a5a2c', '#2a4222'][n], 0.75, k * 7 + n);
      for (n = 0; n < 11; n++) B.add(dot(0.075), r() < .7 ? '#e8bf2e' : '#f0d24a', x + (r() - .5) * s * 1.9, 0.45 * s + r() * 0.5 * s, z + (r() - .5) * s * 1.9, r() * 3); }
    for (k = 0, tries = 0; k < 90 && tries < 2400; tries++) { x = -26 + r() * 52; z = -46 + r() * 74; if (!inLand(x, z)) continue; var cd = coastDist(x, z); if (cd > 2.6 || cd < 0.35 || !heathOk(x, z, 0.35)) continue; k++;
      B.ball(x, 0.05, z, 0.22 + r() * 0.12, 0.08, 0.22 + r() * 0.12, '#6f8060', 5); for (n = 0; n < 5; n++) B.add(dot(0.065), r() < .5 ? '#e78aa8' : '#f2a6bf', x + (r() - .5) * .32, 0.15 + r() * .06, z + (r() - .5) * .32, r() * 3); }
    for (k = 0, tries = 0; k < 18 && tries < 600; tries++) { x = -26 + r() * 52; z = -44 + r() * 70; if (!heathOk(x, z, 1.4)) continue; k++; B.blob(x, 0.1, z, 0.4 + r() * 0.7, ['#8a877e', '#7b786f', '#96907f'][k % 3], 0.5, 300 + k); }
    // the mainland: stone field walls, a farm, low hills, wind-bent trees
    for (k = 0; k < 7; k++) { var fz = 52 + k * 26 + r() * 8; B.box(-60 + r() * 20, 0.5, fz, 70 + r() * 60, 1.0, 0.6, '#7d786c'); }
    B.box(-38, 1.6, 74, 9, 3.2, 5, '#e9e4d8'); B.box(-38, 3.8, 74, 9.4, 1.4, 5.4, '#4f5761'); B.box(-31, 1.2, 76, 5, 2.4, 4, '#d8d2c2'); B.box(-31, 2.8, 76, 5.3, 1, 4.3, '#5a5248');
    for (k = 0; k < 9; k++) { var ha = k / 9 * 3.1 + 0.02; B.ball(Math.cos(ha) * 260, -6, 150 + Math.sin(ha) * 160, 70 + r() * 40, 22 + r() * 16, 50 + r() * 30, k % 2 ? '#6f7a48' : '#7a8250', 10); }
    for (k = 0; k < 14; k++) { x = -70 + r() * 140; z = 40 + r() * 90; if (!heathOk(x, z, 5) || Math.abs(x) < 9 && z < 60) continue; var ts = 0.9 + r() * 0.8;
      B.cyl(x, 1.1 * ts, z, 0.12 * ts, 0.22 * ts, 2.2 * ts, '#4a3a2c', 6); B.blob(x + 0.8 * ts, 2.6 * ts, z, 1.4 * ts, ['#5b6a34', '#6b5a2c', '#7a4a26'][k % 3], 0.6, 500 + k); }
    // sea stacks off the point and a far headland across the water
    [[-17, -61, 4.2, 17], [8, -70, 3.2, 12], [27, -55, 3.8, 10], [-33, -40, 2.4, 6], [31, -60, 1.8, 5]].forEach(function (q, i) { seaStack(B, q[0], q[1], q[2], q[3], 700 + i * 11); });
    B.ball(-330, SEA_Y - 4, -260, 120, 26, 60, '#6f775a', 12); B.ball(300, SEA_Y - 6, -330, 160, 30, 70, '#727a5e', 12);
    // grass: tufts of thin blades along the walls and over the heath; they bend with the wind
    var gp = [], gn = [], gc = [], base = ctx.lin('#5a6a34'), tipA = ctx.lin('#b9b26a'), tipB = ctx.lin('#8a9a4a');
    function tuft(x, z, s) {
      for (var b = 0; b < 5; b++) { var a = r() * 6.28, h = (0.13 + r() * 0.24) * s, lx = Math.cos(a) * 0.05, lz = Math.sin(a) * 0.05, w = 0.016, tip = r() < .5 ? tipA : tipB;
        var ox = (r() - .5) * 0.12, oz = (r() - .5) * 0.12; gp.push(x + ox - lz * w * 20, 0, z + oz + lx * w * 20, x + ox + lz * w * 20, 0, z + oz - lx * w * 20, x + ox + lx * 2.6, h, z + oz + lz * 2.6); gn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); gc.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b); }
    }
    for (k = 0, tries = 0; k < 2200 && tries < 12000; tries++) { x = -24 + r() * 48; z = -46 + r() * 78; if (!heathOk(x, z, 0.4)) continue; k++; tuft(x, z, 0.8 + r() * 0.6); }
    // along the inside foot of the walls on the lawns, and round the lighthouse
    WR.WALLS.forEach(function (w) { var along = (w[1] - w[0]) > (w[3] - w[2]), len = along ? w[1] - w[0] : w[3] - w[2];
      for (var q = 0; q < len / 0.7; q++) { var t = (q + r()) / (len / 0.7), sd = r() < .5 ? -1 : 1, px = along ? w[0] + t * len : (w[0] + w[1]) / 2 + sd * (0.34 + r() * 0.1), pz = along ? (w[2] + w[3]) / 2 + sd * (0.34 + r() * 0.1) : w[2] + t * len, c = WR.cellOf(px, pz);
        if (c >= 0 && (WR.gtype[c] === TURF || WR.areaOf[c] < 0) && !WR.solid[c]) tuft(px, pz, 0.7 + r() * 0.4); } });
    for (k = 0; k < 60; k++) { var ga = r() * 6.28, gr = LIGHT.r + 0.12 + r() * 0.25; tuft(LIGHT.x + Math.cos(ga) * gr, LIGHT.z + Math.sin(ga) * gr, 0.8); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    var gm = new THREE.Mesh(geo, windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.1, 0.06)); gm.receiveShadow = true; gm.frustumCulled = false; ctx.scene.add(gm); V.grass = gm;
  }
  function drawWalls(B) {
    var r = WR.rng(1212), cols = ['#8d897f', '#7f7b72', '#9a958a', '#86837a', '#a39d90'];
    WR.WALLS.forEach(function (w) {
      var along = (w[1] - w[0]) > (w[3] - w[2]), a0 = along ? w[0] : w[2], a1 = along ? w[1] : w[3], h = w[4], at = a0 + 0.05;
      while (at < a1 - 0.08) { var th = 0.15 + r() * 0.12, sh = 0.2 + r() * 0.13, c = cols[(r() * cols.length) | 0];
        if (along) B.box(at + th / 2, h + sh / 2 - 0.02, (w[2] + w[3]) / 2, th, sh, 0.5, c); else B.box((w[0] + w[1]) / 2, h + sh / 2 - 0.02, at + th / 2, 0.5, sh, th, c);
        at += th + 0.015 + r() * 0.03; }
    });
    WR.GATES.forEach(function (g) { var h = 2.2; [-1, 1].forEach(function (s) { var px = g.axis === 'x' ? g.x + s * 1.75 : g.x, pz = g.axis === 'x' ? g.z : g.z + s * 1.75;
      B.box(px, h / 2, pz, 0.62, h, 0.62, '#8a867c'); B.box(px, h + 0.08, pz, 0.74, 0.16, 0.74, '#9c978b'); B.ball(px, h + 0.3, pz, 0.2, 0.2, 0.2, '#a5a093', 8); }); });
  }
  // the lighthouse: white with two red bands, a gallery, the lantern room, a red cap and a vane; door to the south
  function drawLighthouse(ctx, B, glow) {
    var x = LIGHT.x, z = LIGHT.z, k, y0 = 0.55, H = 14.2, r0 = 2.5, r1 = 1.78, segs = [[0, 3.6, '#f4f2ec'], [3.6, 5.2, '#b8342a'], [5.2, 9.0, '#f4f2ec'], [9.0, 10.6, '#b8342a'], [10.6, 14.2, '#f4f2ec']];
    for (k = 0; k < 8; k++) { var a = k / 8 * 6.283; B.box(x + Math.cos(a) * 2.7, 0.28, z + Math.sin(a) * 2.7, 2.2, 0.56, 0.4, '#9a958a', -a + Math.PI / 2); }
    B.cyl(x, 0.28, z, 2.72, 2.85, 0.56, '#a39d90', 24);
    segs.forEach(function (s) { var ra = r0 + (r1 - r0) * s[0] / H, rb = r0 + (r1 - r0) * s[1] / H; B.cyl(x, y0 + (s[0] + s[1]) / 2, z, rb, ra, s[1] - s[0], s[2], 32); });
    var top = y0 + H; B.cyl(x, top + 0.12, z, 2.45, 2.2, 0.24, '#3b3f42', 28);
    for (k = 0; k < 24; k++) { var a2 = k / 24 * 6.283; B.box(x + Math.cos(a2) * 2.32, top + 0.62, z + Math.sin(a2) * 2.32, 0.05, 0.8, 0.05, '#2c2f31'); }
    var tor = new THREE.TorusGeometry(2.32, 0.04, 5, 40); tor.rotateX(Math.PI / 2); B.add(tor, '#2c2f31', x, top + 1.02, z);
    B.cyl(x, top + 0.45, z, 1.42, 1.42, 0.5, '#e9e6de', 20);
    B.cyl(x, top + 1.65, z, 1.3, 1.3, 1.9, '#30454e', 16);
    for (k = 0; k < 8; k++) { var a3 = k / 8 * 6.283 + 0.2; B.box(x + Math.cos(a3) * 1.32, top + 1.65, z + Math.sin(a3) * 1.32, 0.07, 1.9, 0.07, '#e9e6de'); }
    B.cyl(x, top + 2.66, z, 1.45, 1.45, 0.12, '#7a2a22', 20); B.cyl(x, top + 3.3, z, 0.18, 1.5, 1.2, '#8c2f26', 20); B.ball(x, top + 3.98, z, 0.2, 0.2, 0.2, '#2c2f31', 10);
    // the door, its step and lamp, two small windows
    var dz = z + 2.42; B.box(x, 1.25, dz, 1.3, 2.3, 0.3, '#e9e6de'); B.box(x, 1.18, dz + 0.1, 0.95, 2.0, 0.16, '#2e5446'); B.box(x, 0.12, dz + 0.55, 1.6, 0.24, 0.7, '#9a958a'); B.box(x, 2.52, dz + 0.22, 1.5, 0.08, 0.5, '#2c2f31');
    glow.ball(x + 0.85, 2.15, dz + 0.24, 0.08, 0.11, 0.08, '#ffe9b0');
    [[5.8, 0.4], [10.2, -0.4]].forEach(function (w) { var rr = r0 + (r1 - r0) * (w[0] - y0) / H, a = Math.PI / 2 + w[1]; B.box(x + Math.cos(a) * rr, w[0], z + Math.sin(a) * rr, 0.5, 0.75, 0.12, '#263238', -a + Math.PI / 2); });
    // the lamp (lit at the end) and its beam
    var lampM = new THREE.Mesh(new THREE.CylinderGeometry(1.305, 1.305, 1.86, 16), new THREE.MeshBasicMaterial({ color: ctx.lin('#ffe6a6'), toneMapped: false })); lampM.position.set(x, top + 1.65, z); lampM.visible = false; ctx.scene.add(lampM); V.lampM = lampM;
    var bg = new THREE.ConeGeometry(7.5, 70, 18, 1, true); bg.translate(0, -35, 0); bg.rotateZ(Math.PI / 2);
    var bg2 = bg.clone(); bg2.rotateY(Math.PI); var pos = bg.attributes.position, cols = [], i;
    function shade(g) { cols = []; var P = g.attributes.position; for (i = 0; i < P.count; i++) { var f = Math.max(0, 1 - Math.abs(P.getX(i)) / 70); f = Math.pow(f, 1.6); cols.push(f, f * .93, f * .75); } g.setAttribute('bc', new THREE.Float32BufferAttribute(cols, 3)); }
    shade(bg); shade(bg2); void pos;
    // a shaft of light, not a solid cone: bright where the cone's surface faces the eye, nothing at its outline
    var bm = new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 bc; varying vec3 vC; varying float vF; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); vC = bc; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uO; varying vec3 vC; varying float vF; void main() { float k = vF * vF * vF; gl_FragColor = vec4(vC * uO * k, 1.0); }' });
    var beam = new THREE.Group();
    beam.add(new THREE.Mesh(bg, bm)); beam.add(new THREE.Mesh(bg2, bm)); beam.position.set(x, top + 1.6, z); beam.visible = false; ctx.scene.add(beam); V.beam = beam; V.beamM = bm;
    // the vane on top (points into the wind)
    V.vaneL = vane(ctx, x, top + 4.25, z, 1.25);
  }
  function vane(ctx, x, y, z, s) {
    var b = new WR.Builder(); b.box(0.1, 0, 0, 1.3, 0.05, 0.05, '#2a2a2a'); b.box(0.82, 0, 0, 0.18, 0.18, 0.04, '#2a2a2a', 0);
    var head = new THREE.ConeGeometry(0.12, 0.3, 4); head.rotateZ(-Math.PI / 2); b.add(head, '#2a2a2a', 0.86, 0, 0);
    var tail = new THREE.BoxGeometry(0.34, 0.3, 0.025); b.add(tail, '#2a2a2a', -0.48, 0.05, 0);
    var m = b.mesh(); m.scale.setScalar(s); m.position.set(x, y, z); m.castShadow = false; ctx.scene.add(m);
    var fix = new WR.Builder(); fix.cyl(0, -0.4 * s, 0, 0.025 * s, 0.03 * s, 0.8 * s, '#2a2a2a', 6); fix.box(0, -0.25 * s, 0, 1.1 * s, 0.03 * s, 0.03 * s, '#2a2a2a'); fix.box(0, -0.25 * s, 0, 0.03 * s, 0.03 * s, 1.1 * s, '#2a2a2a');
    var fm = fix.mesh(); fm.position.set(x, y, z); ctx.scene.add(fm);
    return m;
  }
  function drawGarden(ctx, B, glow) {
    var lin = ctx.lin, r = WR.rng(1313), k;
    // the cottage, whitewashed with a slate roof, and a vane on its ridge
    ctx.house(B, glow, HOUSE, [[-1.3, 13.8], [1.3, 13.8]], { wall: '#f2efe8', trim: '#ffffff', roof: '#56606c', roof2: '#4a5360', door: '#2f5d7a' });
    V.vaneH = vane(ctx, -2.6, 5.75, (HOUSE.z0 + HOUSE.z1) / 2, 0.8);
    // washing line in the yard
    LINE.forEach(function (q) { B.cyl(q[0], 1.05, q[1], 0.045, 0.06, 2.1, '#7a6a52', 6); B.box(q[0], 2.05, q[1], 0.06, 0.06, 0.5, '#7a6a52'); });
    B.box(LINE[0][0], 1.98, (LINE[0][1] + LINE[1][1]) / 2, 0.012, 0.012, LINE[1][1] - LINE[0][1], '#d8d2c4');
    V.cloth = [[9.95, 10.95, '#f3f1ea'], [11.1, 11.75, '#7aa3c8'], [11.9, 12.85, '#e9d7b8']].map(function (q) { return cloth(ctx, q[0], q[1], q[2]); });
    // windsocks
    V.socks = SOCKS.map(function (s) { B.cyl(s[0], s[2] / 2, s[1], 0.045, 0.07, s[2], '#e9e6de', 6); return sock(ctx, s[0], s[2], s[1]); });
    // the hawthorns, bent by years of wind toward the east; their crowns sway
    var CB = new WR.Builder();
    WTREES.forEach(function (t, n) {
      var x = t[0], z = t[1], s = t[2] / 0.7, lean = 0.55 * s;
      for (var q = 0; q < 4; q++) { var y0 = q * 0.6 * s, g = new THREE.CylinderGeometry(0.13 * s * (1 - q * .15), 0.17 * s * (1 - q * .15), 0.7 * s, 7); g.rotateZ(-0.32 - q * 0.07); B.add(g, '#4c3b2b', x + lean * q * 0.3, y0 + 0.35 * s, z); }
      var cx = x + lean * 1.25, cy = 2.4 * s, cols = ['#a8452a', '#c4682c', '#8e3a26', '#d08a34', '#9a5a2a'];
      [[0, 0, 0, 1.25], [0.9, -0.15, 0.3, 0.95], [-0.6, 0.15, -0.4, 0.9], [0.4, 0.35, -0.7, 0.8], [0.2, -0.3, 0.8, 0.85]].forEach(function (L, li) { CB.blob(cx + L[0] * s, cy + L[1] * s, z + L[2] * s, L[3] * s, cols[(n + li) % cols.length], 0.62, 40 + n * 9 + li); });
      for (q = 0; q < 16; q++) CB.add(dot(0.07), '#b3122a', cx + (r() - .5) * 2.2 * s, cy + (r() - .3) * 0.9 * s, z + (r() - .5) * 1.8 * s);
    });
    var crowns = CB.mesh(windify(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.012, 0.03)); crowns.castShadow = true; crowns.receiveShadow = true; ctx.scene.add(crowns); V.crowns = crowns;
    // kitchen beds: timber edges, dark soil, the last cabbages and leeks, two bean wigwams
    BEDS.forEach(function (b, n) {
      var cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
      B.box(cx, 0.21, b[2] + 0.04, w, 0.42, 0.08, '#7a5a3a'); B.box(cx, 0.21, b[3] - 0.04, w, 0.42, 0.08, '#7a5a3a'); B.box(b[0] + 0.04, 0.21, cz, 0.08, 0.42, d - 0.16, '#6e5034'); B.box(b[1] - 0.04, 0.21, cz, 0.08, 0.42, d - 0.16, '#6e5034');
      B.box(cx, 0.36, cz, w - 0.16, 0.06, d - 0.16, '#3e2c1e');
      for (var q = 0; q < 9; q++) { var px = b[0] + 0.5 + q * (w - 1) / 8; if (n % 2) { B.ball(px, 0.5, cz, 0.2, 0.16, 0.2, '#5f7f6a', 8); B.ball(px, 0.58, cz, 0.1, 0.08, 0.1, '#9db08a', 6); } else { B.cyl(px, 0.62, cz - 0.2, 0.025, 0.03, 0.5, '#e8ecd8', 5); B.cyl(px, 0.95, cz - 0.2, 0.01, 0.06, 0.3, '#4f7a46', 5); B.cyl(px + 0.2, 0.62, cz + 0.2, 0.025, 0.03, 0.5, '#e8ecd8', 5); } }
      if (n < 2) { var wx = n ? b[1] - 1.1 : b[0] + 1.1; for (q = 0; q < 6; q++) { var a = q / 6 * 6.283, g2 = new THREE.CylinderGeometry(0.012, 0.016, 2.1, 4); g2.rotateZ(0.32); g2.rotateY(a); B.add(g2, '#b59a6a', wx + Math.cos(a) * 0.17, 1.38, cz + Math.sin(a) * 0.17); B.blob(wx + Math.cos(a) * 0.22, 0.8 + (q % 3) * 0.35, cz + Math.sin(a) * 0.22, 0.12, '#7a6a3a', 1, 900 + q + n * 7); } }
    });
    // water butts outside the kitchen wall
    [[-11.8, -4.4], [11.8, 2.6]].forEach(function (q) { B.cyl(q[0], 0.5, q[1], 0.42, 0.38, 1.0, '#2f4a3a', 14); B.cyl(q[0], 1.02, q[1], 0.44, 0.44, 0.05, '#243a2e', 14); });
    // the signal hut: whitewashed, slate roof, door to the lawn, a barometer by the door
    var hx = (HUT[0] + HUT[1]) / 2, hz = (HUT[2] + HUT[3]) / 2, hw = HUT[1] - HUT[0], hd = HUT[3] - HUT[2];
    B.box(hx, 1.25, hz, hw, 2.5, hd, '#efece4'); B.box(hx, 0.15, hz, hw + 0.1, 0.3, hd + 0.1, '#8a867c');
    var rl = Math.hypot(hd / 2 + 0.3, 0.9), ra = Math.atan2(0.9, hd / 2 + 0.3), g1 = new THREE.BoxGeometry(hw + 0.5, 0.12, rl); g1.rotateX(-ra); B.add(g1, '#4f5964', hx, 2.95, hz - (hd / 2 + 0.3) / 2);
    var g3 = new THREE.BoxGeometry(hw + 0.5, 0.12, rl); g3.rotateX(ra); B.add(g3, '#47505a', hx, 2.95, hz + (hd / 2 + 0.3) / 2);
    var hp = [], hn = [], hc = [], wc = lin('#efece4'); [-1, 1].forEach(function (sd) { var X = hx + sd * hw / 2 + sd * 0.01, P = [[HUT[2], 2.5], [HUT[3], 2.5], [hz, 3.4]]; P.forEach(function (p2) { hp.push(X, p2[1], p2[0]); hn.push(sd, 0, 0); hc.push(wc.r, wc.g, wc.b); }); }); B.raw(hp, hn, hc);
    B.box(HUT[1] + 0.02, 1.05, hz + 0.3, 0.08, 2.0, 0.9, '#2f5d7a'); glow.box(HUT[1] + 0.02, 1.6, hz - 0.75, 0.06, 0.6, 0.7, '#d9ecf0'); B.box(HUT[1] + 0.04, 1.6, hz - 0.75, 0.04, 0.72, 0.82, '#ffffff');
    B.cyl(HUT[1] + 0.06, 1.5, hz + 1.0, 0.16, 0.16, 0.05, '#b8892e', 16); V.glassAt = { x: HUT[1] + 0.12, y: 1.5, z: hz + 1.0 };
    B.box(hx + 0.6, 3.5, hz + 0.6, 0.4, 0.8, 0.4, '#8a867c');
    // the flagstaff: a granite plinth, a white mast with a yard, pegs for the pennant lines
    B.cyl(STAFF.x, 0.3, STAFF.z, STAFF.r, STAFF.r + 0.06, 0.6, '#9a958a', 18); B.cyl(STAFF.x, 0.63, STAFF.z, STAFF.r - 0.08, STAFF.r, 0.06, '#aaa597', 18);
    B.cyl(STAFF.x, (0.6 + MAST) / 2, STAFF.z, 0.06, 0.11, MAST - 0.6, '#f4f2ec', 10); B.ball(STAFF.x, MAST + 0.08, STAFF.z, 0.12, 0.12, 0.12, '#e0b53a', 8);
    B.box(STAFF.x, ARM, STAFF.z, 3.2, 0.08, 0.08, '#f4f2ec');
    PEGS.forEach(function (q) { B.cyl(q[0], 0.12, q[1], 0.04, 0.05, 0.25, '#6a5236', 5); });
    V.flag = flag(ctx); V.pennants = pennants(ctx);
    // the Lookout: fence posts with a rail and wire netting along the cliff, a lifebuoy, a telescope
    var F = fencePath(), postsAt = [], acc = 0;
    for (k = 0; k < F.length; k++) { if (k) acc += Math.hypot(F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1]); if (k === 0 || acc >= 1.55 || k === F.length - 1) { postsAt.push(F[k]); acc = 0; } }
    postsAt.forEach(function (q) { B.box(q[0], 0.6, q[1], 0.09, 1.2, 0.09, '#6a5a44'); });
    for (k = 1; k < postsAt.length; k++) { var a0 = postsAt[k - 1], a1 = postsAt[k], mx = (a0[0] + a1[0]) / 2, mz = (a0[1] + a1[1]) / 2, ln = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), ry = Math.atan2(-(a1[1] - a0[1]), a1[0] - a0[0]); B.box(mx, 1.14, mz, ln, 0.05, 0.07, '#7a6a52', ry); }
    fenceNet(ctx, F);
    var tr = new THREE.TorusGeometry(0.32, 0.075, 6, 16); for (k = 0; k < 4; k++) { var piece = new THREE.TorusGeometry(0.32, 0.078, 6, 4, Math.PI / 2); piece.rotateZ(k * Math.PI / 2); B.add(piece, k % 2 ? '#f2f0ea' : '#d2402e', -3.0, 0.82, -38.82); } void tr;
    B.cyl(SCOPE.x, 0.55, SCOPE.z, 0.05, 0.09, 1.1, '#3b3f42', 8); var sg = new THREE.CylinderGeometry(0.07, 0.09, 0.7, 10); sg.rotateX(Math.PI / 2 - 0.25); B.add(sg, '#8c6a2e', SCOPE.x, 1.18, SCOPE.z - 0.1);
    // gulls over the cliffs
    V.gulls = gulls(ctx);
  }
  // the line along the middle of the Lookout's fence (0.125 m in from the edge), from the wall round the point and back
  function fencePath() {
    var P = [], k, a, x = LK.x1 - 0.125, r = LK.r - 0.125;
    for (k = 0; k <= 11; k++) P.push([-x, -21 - k]);
    for (k = 1; k <= 12; k++) { a = Math.PI + k / 12 * Math.PI / 2; P.push([-LK.cx + r * Math.cos(a), LK.cz + r * Math.sin(a)]); }
    for (k = 1; k <= 11; k++) P.push([-LK.cx + k * (2 * LK.cx) / 12, LK.z0 + 0.125]);
    for (k = 0; k <= 12; k++) { a = 1.5 * Math.PI + k / 12 * Math.PI / 2; P.push([LK.cx + r * Math.cos(a), LK.cz + r * Math.sin(a)]); }
    for (k = 1; k <= 11; k++) P.push([x, -32 + k]);
    return P;
  }
  function fenceNet(ctx, F) {
    var c = canvasOf(64, 64, function (g, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(70,74,72,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    var pos = [], uv = [], idx = [], acc = 0, k;
    for (k = 0; k < F.length; k++) { if (k) acc += Math.hypot(F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1]); pos.push(F[k][0], 0.06, F[k][1], F[k][0], 1.1, F[k][1]); uv.push(acc / 0.16, 0, acc / 0.16, 1.04 / 0.16); if (k) { var a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.75 })); ctx.scene.add(m);
  }
  // cloth that hangs from a line along z and billows with the wind (a sheet, a shirt)
  function cloth(ctx, z0, z1, color) {
    var nu = 7, nv = 5, g = new THREE.PlaneGeometry(1, 1, nu, nv), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: ctx.lin(color), side: THREE.DoubleSide }));
    g.attributes.position.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; ctx.scene.add(m);
    return { m: m, g: g, nu: nu, nv: nv, z0: z0, z1: z1, H: 0.8 + (z1 - z0) * 0.15, ph: z0 * 3.1 };
  }
  function clothStep(C, wxv, gv, t) {
    var P = C.g.attributes.position, k = 0, x0 = LINE[0][0], sw = Math.atan(gv * 1.6 * wxv) * 0.95, cs = Math.cos(sw), sn = Math.sin(sw);
    for (var j = 0; j <= C.nv; j++) for (var i = 0; i <= C.nu; i++, k++) { var u = i / C.nu, v = j / C.nv, fl = Math.sin(u * 5.5 - t * (5 + 7 * gv) + C.ph) * (0.02 + 0.07 * gv) * v;
      P.setXYZ(k, x0 + sn * v * C.H + fl, 1.97 - cs * v * C.H + Math.abs(fl) * 0.3, C.z0 + u * (C.z1 - C.z0)); }
    P.needsUpdate = true; C.g.computeVertexNormals();
  }
  function sock(ctx, x, y, z) {
    var g = new THREE.CylinderGeometry(0.22, 0.1, 1.3, 12, 5, true); g.rotateZ(Math.PI / 2); g.translate(0.7, 0, 0);
    var P = g.attributes.position, cols = [], i, w = ctx.lin('#f4f2ec'), rd = ctx.lin('#e0562e'); for (i = 0; i < P.count; i++) { var band = Math.floor((P.getX(i) - 0.05) / 1.3 * 5 + 0.001), c = band % 2 ? w : rd; cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    var grp = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); grp.add(m);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 4, 14), new THREE.MeshLambertMaterial({ color: ctx.lin('#2a2a2a') })); ring.rotation.y = Math.PI / 2; ring.position.x = 0.05; grp.add(ring);
    grp.position.set(x, y, z); ctx.scene.add(grp); return { grp: grp, m: m, droop: 1.1, yaw: 0 };
  }
  function flag(ctx) {
    var c = canvasOf(256, 160, function (g, w, h) {
      g.fillStyle = '#2f5f8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 26, h);
      g.strokeStyle = '#f4f2ec'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(92, 92); g.quadraticCurveTo(122, 52, 148, 84); g.quadraticCurveTo(176, 52, 206, 92); g.stroke();
      g.fillStyle = '#e0b53a'; g.beginPath(); g.arc(148, 86, 6, 0, 6.3); g.fill();
    });
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    var g = new THREE.PlaneGeometry(1, 1, 12, 6); g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.frustumCulled = false;
    var grp = new THREE.Group(); grp.position.set(STAFF.x, MAST - 0.15, STAFF.z); grp.add(m); ctx.scene.add(grp);
    return { grp: grp, g: g, L: 1.7, H: 1.05 };
  }
  function flagStep(F, gv, t) {
    var P = F.g.attributes.position, k = 0, lift = Math.min(1, 0.12 + gv * 1.05), sc = 0.4 + 0.6 * lift;
    for (var j = 0; j <= 6; j++) for (var i = 0; i <= 12; i++, k++) { var u = i / 12, v = j / 6, wv = Math.sin(u * 7 - t * (4.5 + 9 * gv)) * (0.05 + 0.13 * gv) * u;
      P.setXYZ(k, 0.08 + u * F.L * sc, -v * F.H - (1 - lift) * u * F.L * 0.85, wv); }
    P.needsUpdate = true; F.g.computeVertexNormals();
  }
  // two strings of signal pennants from the yard's ends down to pegs in the lawn
  function pennants(ctx) {
    var n = 10, SEG = 14, S = [[[1.55, ARM, STAFF.z], [PEGS[0][0], 0.24, PEGS[0][1]]], [[-1.55, ARM, STAFF.z], [PEGS[1][0], 0.24, PEGS[1][1]]]], cols = ['#d2402e', '#f2d24a', '#2f5f8a', '#f4f2ec', '#2f7a4a', '#e07a2e'];
    var pos = new Float32Array(S.length * n * 9), col = [], nor = [], s, k, c;
    for (s = 0; s < S.length; s++) for (k = 0; k < n; k++) { c = ctx.lin(cols[(k + s * 2) % cols.length]); for (var q = 0; q < 3; q++) { col.push(c.r, c.g, c.b); nor.push(0, 1, 0); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; ctx.scene.add(m);
    // the lines they hang from
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.length * SEG * 6), 3).setUsage(THREE.DynamicDrawUsage));
    var ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: ctx.lin('#3a3530') })); ln.frustumCulled = false; ctx.scene.add(ln);
    return { g: g, lg: lg, S: S, n: n, SEG: SEG };
  }
  // a point t (0..1) along string s: straight from the yard to the peg, sagging, and blown sideways by the wind
  function strAt(Pn, s, t, wx, wz, gv, out) {
    var a = Pn.S[s][0], b = Pn.S[s][1], bow = Math.sin(t * Math.PI), sag = bow * (0.5 - 0.28 * gv);
    out[0] = a[0] + (b[0] - a[0]) * t + wx * gv * 0.45 * bow; out[1] = a[1] + (b[1] - a[1]) * t - sag; out[2] = a[2] + (b[2] - a[2]) * t + wz * gv * 0.45 * bow;
    return out;
  }
  var SP0 = [0, 0, 0], SP1 = [0, 0, 0];
  function pennantStep(Pn, wx, wz, gv, t) {
    var P = Pn.g.attributes.position.array, L = Pn.lg.attributes.position.array, o = 0, s, k;
    for (s = 0; s < Pn.S.length; s++) {
      for (k = 0; k < Pn.SEG; k++) { strAt(Pn, s, k / Pn.SEG, wx, wz, gv, SP0); strAt(Pn, s, (k + 1) / Pn.SEG, wx, wz, gv, SP1); var lo = (s * Pn.SEG + k) * 6; L[lo] = SP0[0]; L[lo + 1] = SP0[1]; L[lo + 2] = SP0[2]; L[lo + 3] = SP1[0]; L[lo + 4] = SP1[1]; L[lo + 5] = SP1[2]; }
      for (k = 0; k < Pn.n; k++) {
        var t0 = (k + 0.6) / (Pn.n + 0.6), t1 = t0 + 0.5 / (Pn.n + 1);
        strAt(Pn, s, t0, wx, wz, gv, SP0); strAt(Pn, s, t1, wx, wz, gv, SP1);
        var sw = Math.min(1.35, 0.12 + gv * 1.25) + Math.sin(t * (6 + 6 * gv) + k * 1.7 + s) * (0.08 + 0.2 * gv), Lp = 0.4;
        P[o++] = SP0[0]; P[o++] = SP0[1]; P[o++] = SP0[2]; P[o++] = SP1[0]; P[o++] = SP1[1]; P[o++] = SP1[2];
        P[o++] = (SP0[0] + SP1[0]) / 2 + wx * Math.sin(sw) * Lp; P[o++] = (SP0[1] + SP1[1]) / 2 - Math.cos(sw) * Lp; P[o++] = (SP0[2] + SP1[2]) / 2 + wz * Math.sin(sw) * Lp;
      }
    }
    Pn.g.attributes.position.needsUpdate = true; Pn.lg.attributes.position.needsUpdate = true;
  }
  // gulls wheeling along the cliffs: one small mesh for all of them, its corners moved every frame
  var GULLS = [[-24, -8, 9, 5, .21, 0], [21, -30, 13, 8, -.17, 2], [0, -54, 17, 2, .13, 4], [-14, -46, 8, 11, -.25, 1], [30, 5, 15, 3, .15, 3]];
  function gulls(ctx) {
    var n = GULLS.length * 6 * 3, pos = new Float32Array(n * 3), col = [], nor = [], w = ctx.lin('#f6f6f2'), gr = ctx.lin('#b9bec2'), bk = ctx.lin('#2a2c2e'), i, q;
    for (i = 0; i < GULLS.length; i++) [w, w, gr, gr, bk, bk].forEach(function (c) { for (q = 0; q < 3; q++) { col.push(c.r, c.g, c.b); nor.push(0, 1, 0); } });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; ctx.scene.add(m);
    return { g: g };
  }
  function gullStep(Gl, t) {
    var P = Gl.g.attributes.position.array, o = 0;
    function put(x, y, z) { P[o++] = x; P[o++] = y; P[o++] = z; }
    for (var i = 0; i < GULLS.length; i++) {
      var G = GULLS[i], a = t * G[4] + G[5], cx = G[0] + Math.cos(a) * G[2], cz = G[1] + Math.sin(a) * G[2], cy = G[3] + Math.sin(t * 0.31 + i) * 1.6;
      var fx = -Math.sin(a) * Math.sign(G[4]), fz = Math.cos(a) * Math.sign(G[4]), rx = -fz, rz = fx, bank = 0.35 * Math.sign(G[4]);
      var flap = Math.sin(t * 0.5 + i * 2.1) > 0.55 ? Math.sin(t * 7.5 + i) : 0.15, up1 = 0.18 + flap * 0.22, up2 = 0.3 + flap * 0.5;
      var sx = 1.0, ux = rx * Math.sin(bank), uy = Math.cos(bank), uz = rz * Math.sin(bank);
      function pt(f, rr, u) { return [cx + fx * f * sx + rx * rr * Math.cos(bank) + ux * u * 0 , cy + u * uy + rr * Math.sin(bank) * (rr > 0 ? -1 : 1) * 0.0 + rr * -Math.sin(bank) * 0, cz + fz * f * sx + rz * rr * Math.cos(bank)]; }
      void ux; void uz;
      var nose = pt(0.36, 0, 0), tail = pt(-0.34, 0, 0.02), sl = pt(0.02, -0.07, 0), sr = pt(0.02, 0.07, 0);
      var el = pt(-0.04, -0.5, up1 - Math.sin(bank) * 0.5), er = pt(-0.04, 0.5, up1 + Math.sin(bank) * 0.5), tl = pt(-0.22, -0.98, up2 - Math.sin(bank) * 0.98), trr = pt(-0.22, 0.98, up2 + Math.sin(bank) * 0.98);
      var lf = pt(0.12, -0.08, 0.02), lb = pt(-0.1, -0.08, 0.02), rf = pt(0.12, 0.08, 0.02), rb = pt(-0.1, 0.08, 0.02);
      put(nose[0], nose[1], nose[2]); put(sl[0], sl[1], sl[2]); put(sr[0], sr[1], sr[2]);
      put(tail[0], tail[1], tail[2]); put(sr[0], sr[1], sr[2]); put(sl[0], sl[1], sl[2]);
      put(lf[0], lf[1], lf[2]); put(el[0], el[1], el[2]); put(lb[0], lb[1], lb[2]);
      put(rf[0], rf[1], rf[2]); put(er[0], er[1], er[2]); put(rb[0], rb[1], rb[2]);
      put(el[0], el[1], el[2]); put(tl[0], tl[1], tl[2]); put(lb[0] * 0.5 + el[0] * 0.5, lb[1] * 0.5 + el[1] * 0.5, lb[2] * 0.5 + el[2] * 0.5);
      put(er[0], er[1], er[2]); put(trr[0], trr[1], trr[2]); put(rb[0] * 0.5 + er[0] * 0.5, rb[1] * 0.5 + er[1] * 0.5, rb[2] * 0.5 + er[2] * 0.5);
    }
    Gl.g.attributes.position.needsUpdate = true;
  }
  // a hurdle: hazel stakes with rods woven in and out between them, 2 m long and 1.1 m tall, along x
  function hurdleBuilder() {
    var b = new WR.Builder(), k, row;
    for (k = 0; k < 7; k++) b.cyl(-0.96 + k * 0.32, 0.6, 0, 0.024, 0.03, 1.22, k % 2 ? '#6a5236' : '#5d4730', 5);
    for (row = 0; row < 9; row++) for (k = 0; k < 6; k++) b.box(-0.8 + k * 0.32, 0.13 + row * 0.11, ((k + row) % 2 ? 1 : -1) * 0.022, 0.35, 0.078, 0.03, row % 3 === 1 ? '#9a7a4e' : row % 3 ? '#8a6c44' : '#a8875a');
    b.box(0, 1.1, 0, 1.98, 0.06, 0.06, '#7b5f3c');
    return b;
  }
  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), YAX = new THREE.Vector3(0, 1, 0);
  function hurdleDraw() {
    var M = V.hurdles; if (!M) return;
    for (var k = 0; k < HS.length; k++) { var h = HS[k], u = Math.min(1, h.t / 0.35), e = u >= 1 ? 1 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
      tmpQ.setFromAxisAngle(YAX, -A4[h.a]); tmpS.set(1, Math.max(0.05, e), 1); tmpP.set(h.x, 0, h.z); tmpM.compose(tmpP, tmpQ, tmpS); M.setMatrixAt(k, tmpM); }
    M.count = HS.length; M.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the light: day, gold after the Signal Lawn, dusk once the Lookout is clear ---------- */
  // low heaped clouds sitting on the sea horizon, each drawn on its own small canvas (flat grey base, bright top)
  function cumulus(top, base, count, lo) {
    var a0 = top.replace(/[\d.]+\)$/, '0)'), aMid = top.replace(/[\d.]+\)$/, '0.6)'), b0 = base.replace(/[\d.]+\)$/, '0)');
    return function (g, w, h, rnd) {
      var tmp = document.createElement('canvas'); tmp.width = 160; tmp.height = 64; var t = tmp.getContext('2d');
      for (var i = 0; i < count; i++) {
        var cx = rnd() * w, by = h * (lo + rnd() * 0.03), wd = 14 + rnd() * 34, ht = 7 + rnd() * 14, n = 5 + (rnd() * 7 | 0), k;
        t.clearRect(0, 0, 160, 64);
        for (k = 0; k < n; k++) { var px = 80 + (rnd() - .5) * wd * 1.6, pr = (0.45 + rnd() * 0.55) * ht * (1 - 0.6 * Math.abs(px - 80) / wd), py = 52 - pr * (0.35 + rnd() * 0.45);
          var gr = t.createRadialGradient(px - pr * .25, py - pr * .35, 1, px, py, pr + 3); gr.addColorStop(0, top); gr.addColorStop(0.72, aMid); gr.addColorStop(1, a0); t.fillStyle = gr; t.beginPath(); t.arc(px, py, pr + 3, 0, 6.3); t.fill(); }
        t.globalCompositeOperation = 'source-atop'; var bg = t.createLinearGradient(0, 52 - ht * 0.7, 0, 52); bg.addColorStop(0, b0); bg.addColorStop(1, base); t.fillStyle = bg; t.fillRect(0, 0, 160, 64); t.globalCompositeOperation = 'source-over';
        t.clearRect(0, 52, 160, 12);
        for (var o = -1; o <= 1; o++) g.drawImage(tmp, cx + o * w - 80, by - 52);
      }
    };
  }
  function stars(g, w, h, rnd) { for (var i = 0; i < 220; i++) { var y = Math.pow(rnd(), 1.4) * h * 0.36, a = (0.25 + rnd() * 0.75) * (1 - y / (h * 0.4)); g.fillStyle = 'rgba(255,250,235,' + a.toFixed(2) + ')'; g.fillRect(rnd() * w, y, rnd() < .1 ? 2 : 1, rnd() < .1 ? 2 : 1); } }
  var LOOKS = {
    day: { exposure: 1.0, sun: { pos: [-42, 36, 14], color: '#fff0d8', intensity: 1.05 }, hemi: { sky: '#cfe2f4', ground: '#8c8a66', intensity: 0.66 }, fog: { color: '#d3dfe6' },
      sky: { stops: [[0, '#2a62ad'], [0.22, '#4785c6'], [0.38, '#86b4df'], [0.47, '#bcd3e6'], [0.5, '#d3dfe6'], [1, '#d3dfe6']], clouds: 9, cloud: 'rgba(255,255,255,.5)', sunY: 0.3, glowR: 240, seed: 41,
        glow: [[0, 'rgba(255,250,232,.95)'], [0.06, 'rgba(255,246,220,.6)'], [0.3, 'rgba(255,236,200,.16)'], [1, 'rgba(255,236,200,0)']], paint: cumulus('rgba(255,255,255,.96)', 'rgba(156,170,190,.9)', 24, 0.455) } },
    golden: { exposure: 0.98, sun: { pos: [-60, 16, 2], color: '#ffc585', intensity: 1.15 }, hemi: { sky: '#e6cdb2', ground: '#8a7458', intensity: 0.56 }, fog: { color: '#efcba4' },
      sky: { stops: [[0, '#38599a'], [0.24, '#6b84b8'], [0.38, '#c4a8a4'], [0.46, '#efc49c'], [0.5, '#efcba4'], [1, '#efcba4']], clouds: 8, cloud: 'rgba(255,232,204,.5)', sunY: 0.42, glowR: 300, seed: 43,
        glow: [[0, 'rgba(255,240,200,.95)'], [0.07, 'rgba(255,214,150,.7)'], [0.35, 'rgba(255,190,120,.25)'], [1, 'rgba(255,190,120,0)']], paint: cumulus('rgba(255,234,210,.96)', 'rgba(176,134,126,.85)', 20, 0.455) } },
    dusk: { exposure: 0.92, sun: { pos: [-70, 6, 4], color: '#ff9a6a', intensity: 0.55 }, hemi: { sky: '#7d7aa8', ground: '#4a3d30', intensity: 0.52 }, fog: { color: '#9a88a2' },
      sky: { stops: [[0, '#151a42'], [0.22, '#2e3470'], [0.36, '#6e5488'], [0.44, '#d07c6c'], [0.485, '#f0a26a'], [0.5, '#9a88a2'], [1, '#9a88a2']], clouds: 6, cloud: 'rgba(230,170,170,.35)', sunY: 0.47, glowR: 330, seed: 47,
        glow: [[0, 'rgba(255,214,160,.95)'], [0.08, 'rgba(255,160,110,.7)'], [0.4, 'rgba(230,120,100,.22)'], [1, 'rgba(230,120,100,0)']], paint: function (g, w, h, rnd) { stars(g, w, h, rnd); cumulus('rgba(250,172,150,.92)', 'rgba(92,72,112,.9)', 14, 0.458)(g, w, h, rnd); } } }
  };
  var SUN_AT = [0, 0, -12];
  function lookName(st) { return st.done[LOOKOUT] ? 'dusk' : st.done[SIGNAL] ? 'golden' : 'day'; }
  function azOf(pos) { var sx = pos[0] - SUN_AT[0], sz = pos[2] - SUN_AT[2], l = Math.hypot(sx, pos[1], sz), a = Math.atan2(sz / l, -sx / l) / (Math.PI * 2); return a < 0 ? a + 1 : a; }
  function lookNow(ctx, name) {
    var L = LOOKS[name]; V.look = name;
    ctx.setLook({ exposure: L.exposure, sun: { pos: L.sun.pos, at: SUN_AT, color: L.sun.color, intensity: L.sun.intensity }, hemi: L.hemi, fog: L.fog, sky: L.sky });
    if (V.sea) setSeaEnv(ctx.world.sky.material.map.image);
  }
  function setSeaEnv(img) { var m = V.sea.material, old = m.envMap; m.envMap = seaEnv(img); m.needsUpdate = true; if (old) old.dispose(); }
  // a slow change of light: colours ease over `secs`, the new sky fades in over the old, the sun moves in four steps
  function lookTo(ctx, name, secs) {
    var L = LOOKS[name], w = ctx.world, sky = w.sky, lin = WR.lin;
    var tex = ctx.kit.skyTexture(azOf(L.sun.pos), L.sky);
    if (!V.fader) { V.fader = new THREE.Mesh(sky.geometry, new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false, transparent: true, opacity: 0 })); V.fader.renderOrder = -9; ctx.scene.add(V.fader); }
    if (V.fader.material.map && V.fader.material.map !== sky.material.map) V.fader.material.map.dispose();
    V.fader.material.map = tex; V.fader.material.opacity = 0; V.fader.material.needsUpdate = true; V.fader.visible = true;
    V.tr = { t: 0, T: secs, name: name, tex: tex, step: 0, sunP0: w.sun.position.toArray(), sunP1: L.sun.pos,
      a: { sc: w.sun.color.clone(), si: w.sun.intensity, hs: w.hemi.color.clone(), hg: w.hemi.groundColor.clone(), hi: w.hemi.intensity, fc: ctx.scene.fog.color.clone(), ex: ctx.renderer.toneMappingExposure },
      b: { sc: lin(L.sun.color), si: L.sun.intensity, hs: lin(L.hemi.sky), hg: lin(L.hemi.ground), hi: L.hemi.intensity, fc: lin(L.fog.color), ex: L.exposure } };
  }
  function lookStep(dt, ctx) {
    var T = V.tr; if (!T) return; T.t += dt; var u = Math.min(1, T.t / T.T), e = u * u * (3 - 2 * u), w = ctx.world, a = T.a, b = T.b;
    w.sun.color.lerpColors(a.sc, b.sc, e); w.sun.intensity = a.si + (b.si - a.si) * e; w.hemi.color.lerpColors(a.hs, b.hs, e); w.hemi.groundColor.lerpColors(a.hg, b.hg, e); w.hemi.intensity = a.hi + (b.hi - a.hi) * e;
    ctx.scene.fog.color.lerpColors(a.fc, b.fc, e); ctx.renderer.toneMappingExposure = a.ex + (b.ex - a.ex) * e; V.fader.material.opacity = e;
    var st = Math.floor(u * 4); if (st > T.step) { T.step = st; var p = T.sunP0.map(function (v, i) { return v + (T.sunP1[i] - v) * Math.min(1, st / 4); }); ctx.setLook({ sun: { pos: p, at: SUN_AT } }); }
    if (u >= 1) { var old = w.sky.material.map; w.sky.material.map = T.tex; w.sky.material.needsUpdate = true; if (old && old !== T.tex) old.dispose(); V.fader.material.map = null; V.fader.visible = false; setSeaEnv(T.tex.image); V.look = T.name; V.tr = null; }
  }

  /* ---------- sound: the wind's whoosh and whistle, the sea, gulls ---------- */
  var snd = null, surfT = 4, gustOn = false;
  function soundInit(A) { snd = { gust: A.loop('bandpass', 420, 0.8), whistle: A.loop('bandpass', 1850, 9), rumble: A.loop('lowpass', 150, 0.5), surf: A.loop('lowpass', 380, 0.45) }; }
  function soundFrame(dt, ctx, A) {
    if (!snd || !snd.gust) return; var c = A.ctx(), t = c.currentTime, on = ctx.playing, g = on ? wind.hereG : 0.15, p = ctx.p;
    var near = Math.max(0, Math.min(1, (-p.z - 4) / 26)), edge = Math.max(0, Math.min(1, 1 - (coastDist(p.x, p.z) - 2) / 14));
    snd.gust.g.gain.setTargetAtTime((on ? 0.018 : 0.008) + 0.12 * g, t, g > 0.2 ? 0.35 : 0.6); snd.gust.f.frequency.setTargetAtTime(360 + 950 * Math.min(1.4, g), t, 0.4);
    snd.whistle.g.gain.setTargetAtTime(on ? 0.016 * Math.max(0, g - 0.55) : 0, t, 0.5); snd.whistle.f.frequency.setTargetAtTime(1700 + 500 * g, t, 0.6);
    snd.rumble.g.gain.setTargetAtTime((on ? 0.03 : 0.012) + 0.05 * g, t, 0.5);
    snd.surf.g.gain.setTargetAtTime((on ? 0.02 + 0.03 * Math.max(near, edge) : 0.01) * (0.7 + 0.3 * Math.sin(t * 0.37)), t, 0.8);
    surfT -= dt; if (surfT <= 0 && on) { surfT = 5 + Math.random() * 7; var v = 0.02 + 0.05 * Math.max(near, edge); A.noise(420, 0.5, 2.4, v); A.noise(1400, 0.6, 1.4, v * 0.5, 0.15); }
  }
  function gullCall() { var A = WR.Audio, k = A.amb.birds, f = 1450 + Math.random() * 450; A.tone('sawtooth', f, f * 0.6, 0.3, 0.008 * k); A.tone('triangle', f * 1.01, f * 0.66, 0.34, 0.022 * k, 0.01); if (Math.random() < 0.6) { A.tone('triangle', f * 1.05, f * 0.7, 0.22, 0.018 * k, 0.42); A.tone('triangle', f, f * 0.72, 0.2, 0.014 * k, 0.7); } }

  /* ---------- the plan ---------- */
  var LATER = [];   // lines to say after a while: [seconds to wait, text, how long to show it]
  function sayLater(text, secs, wait) { LATER.push([wait, text, secs]); }
  var said = function (ctx, key) { var s = ctx.state.story; s.said = s.said || {}; if (s.said[key]) return true; s.said[key] = 1; return false; };
  function T(ctx, s, v) { return ctx.T(s, v); }
  function openNow(ctx) { for (var i = 0; i < 4; i++) openA[i] = ctx.isOpen(i) ? 1 : 0; }

  WR.PLANS.gull = {
    name: 'Gull Point',
    premise: 'A lighthouse keeper\'s garden on a windy headland, where the gusts move the leaves too.',
    intro: 'The garden at Gull Point opens to visitors next week. The wind has other plans.',
    introDo: function (touch) { return touch ? 'Hold Rake to drag the leaves. Now and then the wind lends a hand.' : 'Hold the left mouse button to rake. Now and then the wind lends a hand.'; },
    card: { color: '#2f6f8f' },
    grid: { x0: -16, z0: -44, w: 128, h: 236 },
    grounds: [
      { id: 'cobble', tex: texCobble, scale: 0.7, friction: 4.6, map: '#a9a69c' },
      { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#d6c8a4' },
      { id: 'turf', tex: texTurf, scale: 0.5, friction: 7.5, map: '#8fa65c' },
      { id: 'pave', tex: 'pave', scale: 0.5, friction: 3.2, map: '#c9c2b0' }
    ],
    areas: [
      { id: 'yard', name: 'Keeper\'s Yard', x0: -5, x1: 5, z0: 5, z1: 14, ground: COBBLE, leaves: 300, units: 120, cost: 0, need: null, bonus: 40, dense: 1.2,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', pal: ['#d9a23a', '#c9822c', '#b8692a', '#e3bd55', '#8f5a2a'] },
      { id: 'kitchen', name: 'Kitchen Garden', x0: -11, x1: 11, z0: -6, z1: 5, ground: GRAVEL, leaves: 750, units: 380, cost: 60, need: [0, 0.5], bonus: 100,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#d4a83a', '#b8862c', '#9c6a2a', '#e0c060', '#a8762e'] },
      { id: 'signal', name: 'Signal Lawn', x0: -13, x1: 13, z0: -21, z1: -6, ground: TURF, leaves: 1300, units: 800, cost: 240, need: [1, 0.5], bonus: 200,
        reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#c8602a', '#b04a26', '#d98a3a', '#9a3c22', '#e0a050'] },
      { id: 'lookout', name: 'The Lookout', x0: -13, x1: 13, z0: -39, z1: -21, ground: TURF, leaves: 1400, units: 1300, cost: 500, need: [2, 0.5], bonus: 400,
        reward: 'lamp', rewardName: 'The lamp', rewardText: 'Light the lamp at the lighthouse door', pal: ['#a8402c', '#8e2f3a', '#c25a2e', '#d9a23a', '#7a3a24'] }
    ],
    reveal: KITCHEN,
    gates: [{ area: KITCHEN, axis: 'x', x: 0, z: 5 }, { area: SIGNAL, axis: 'x', x: 0, z: -6, from: KITCHEN }, { area: LOOKOUT, axis: 'x', x: 0, z: -21, from: SIGNAL }],
    bins: [{ area: YARD, x: 4.05, z: 13.2 }, { area: KITCHEN, x: -10.05, z: 4.05 }, { area: SIGNAL, x: -12.05, z: -6.95 }, { area: LOOKOUT, x: 3.0, z: -21.95 }],
    chutes: [
      { area: YARD, x: 4.0, z: 8.2 },
      { area: KITCHEN, x: 10.0, z: -4.6 }, { area: KITCHEN, x: 10.0, z: -1.0 }, { area: KITCHEN, x: 10.0, z: 3.1 },
      { area: SIGNAL, kind: 'net', x: 11.95, z: -17.5, cap: 120, axis: 'z' }, { area: SIGNAL, kind: 'net', x: 11.95, z: -10.5, cap: 120, axis: 'z' }, { area: SIGNAL, x: 5.5, z: -20.0 },
      { area: LOOKOUT, x: -9.5, z: -28.0 }, { area: LOOKOUT, x: 9.5, z: -28.0 }, { area: LOOKOUT, x: 0, z: -37.4 }
    ],
    benches: [[-12.45, -13.0, 1], [-5.5, -35.4, 0]],
    overlays: [{ ground: PAVE, rects: [[-0.9, 0.9, 5, 14], [-0.9, 0.9, -27, -21]], y: 0.012 }, { ground: PAVE, rects: [[-4, 4, -35, -27]], y: 0.01 }],
    gateGround: PAVE,
    spawn: { x: 0, z: 12.6, yaw: 0 },
    look: {
      exposure: 1.0,
      sun: { pos: LOOKS.day.sun.pos, at: SUN_AT, color: LOOKS.day.sun.color, intensity: LOOKS.day.sun.intensity, shadow: 42, near: 5, far: 170 },
      hemi: LOOKS.day.hemi, ambient: 0.05, fog: { color: LOOKS.day.fog.color, near: 70, far: 420 }, far: null, sky: LOOKS.day.sky
    },
    wallStyle: { tex: texDryStone, scale: 0.5, cap: null, piers: false },
    titleCam: function (now, cam) { var a = now * 0.00004; cam.position.set(-24.5 + Math.sin(a) * 1.2, 6.5 + Math.sin(a * 0.7) * 0.5, 5 + Math.cos(a) * 2.5); cam.lookAt(-19.5, 2.2, -26); },
    map: { x: -38, z: -45, s: 10 },
    mapDraw: function (g, X, Z, s, ctx) {
      var c = g.canvas, k, P = coast();
      g.fillStyle = '#4b7d92'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#7f8a52'; g.beginPath(); LAND.forEach(function (p, i) { if (i) g.lineTo(X(p[0]), Z(p[1])); else g.moveTo(X(p[0]), Z(p[1])); }); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(245,240,225,.55)'; g.lineWidth = 2.5; g.beginPath(); P.forEach(function (p, i) { if (i) g.lineTo(X(p[0]), Z(p[1])); else g.moveTo(X(p[0]), Z(p[1])); }); g.stroke();
      ctx.plan.areas.forEach(function (a, i) { g.fillStyle = ctx.plan.grounds[a.ground].map; if (i !== LOOKOUT) { g.fillRect(X(a.x0), Z(a.z0), (a.x1 - a.x0) * s, (a.z1 - a.z0) * s); return; }
        g.beginPath(); g.moveTo(X(LK.x0), Z(LK.z1)); g.lineTo(X(LK.x0), Z(LK.cz)); g.arc(X(-LK.cx), Z(LK.cz), LK.r * s, Math.PI, 1.5 * Math.PI); g.lineTo(X(LK.cx), Z(LK.z0)); g.arc(X(LK.cx), Z(LK.cz), LK.r * s, 1.5 * Math.PI, 2 * Math.PI); g.lineTo(X(LK.x1), Z(LK.z1)); g.closePath(); g.fill(); });
      g.fillStyle = '#6b665c'; WR.WALLS.forEach(function (w) { g.fillRect(X(w[0]), Z(w[2]), (w[1] - w[0]) * s, (w[3] - w[2]) * s); });
      g.fillStyle = '#56606c'; g.fillRect(X(HOUSE.x0), Z(HOUSE.z0), (HOUSE.x1 - HOUSE.x0) * s, (HOUSE.z1 - HOUSE.z0) * s);
      g.fillStyle = '#56606c'; g.fillRect(X(HUT[0]), Z(HUT[2]), (HUT[1] - HUT[0]) * s, (HUT[3] - HUT[2]) * s);
      g.fillStyle = '#7a5a3a'; BEDS.forEach(function (b) { g.fillRect(X(b[0]), Z(b[2]), (b[1] - b[0]) * s, (b[3] - b[2]) * s); });
      g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(X(LIGHT.x), Z(LIGHT.z), LIGHT.r * s, 0, 7); g.fill(); g.strokeStyle = '#b8342a'; g.lineWidth = 4; g.beginPath(); g.arc(X(LIGHT.x), Z(LIGHT.z), LIGHT.r * s * 0.62, 0, 7); g.stroke();
      g.fillStyle = '#9a958a'; g.beginPath(); g.arc(X(STAFF.x), Z(STAFF.z), STAFF.r * s, 0, 7); g.fill();
      g.strokeStyle = '#6a5236'; g.lineWidth = 3; HS.forEach(function (h) { var dx = Math.cos(A4[h.a]), dz = Math.sin(A4[h.a]); g.beginPath(); g.moveTo(X(h.x - dx), Z(h.z - dz)); g.lineTo(X(h.x + dx), Z(h.z + dz)); g.stroke(); });
      g.setLineDash([3, 4]); g.strokeStyle = 'rgba(70,60,50,.8)'; g.lineWidth = 2; g.beginPath(); fencePath().forEach(function (p, i) { if (i) g.lineTo(X(p[0]), Z(p[1])); else g.moveTo(X(p[0]), Z(p[1])); }); g.stroke(); g.setLineDash([]);
      // which way the wind is blowing, in the corner
      var cx = 52, cy = 52, th = wind.fth; g.fillStyle = 'rgba(246,236,212,.92)'; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); g.strokeStyle = '#2e2416'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#2e2416'; g.font = '800 13px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(ctx.T('N'), cx, cy - 20);
      g.save(); g.translate(cx, cy); g.rotate(th); g.strokeStyle = '#2f6f8f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-18, 0); g.lineTo(16, 0); g.stroke(); g.fillStyle = '#2f6f8f'; g.beginPath(); g.moveTo(22, 0); g.lineTo(10, -8); g.lineTo(10, 8); g.closePath(); g.fill(); g.restore();
      for (k = 0; k < 0; k++) void k;
    },
    walls: function (W) {
      W.z(-5, 4.75, 14.25, null, W.LOW); W.z(5, 4.75, 14.25, null, W.TALL);
      W.x(5, -11.25, 11.25, [0], W.LOW);
      W.z(-11, -6, 5.25, null, 2.6); W.z(11, -6, 5.25, null, 2.2);
      W.x(-6, -13.25, 13.25, [0], W.LOW);
      W.z(-13, -21, -6, null, W.LOW); W.z(13, -21, -6, null, W.LOW);
      W.x(-21, -13.25, 13.25, [0], 2.2);
    },
    solids: function (G) {
      var c, x, z;
      // the Lookout's cliff fence and the ground beyond it
      for (c = 0; c < G.GW * G.GH; c++) { if (G.areaOf[c] !== LOOKOUT) continue; x = G.X0 + (c % G.GW + 0.5) * G.CELL; z = G.Z0 + (((c / G.GW) | 0) + 0.5) * G.CELL;
        if (lookIn(x, z) < 0.25) { G.solid[c] = 1; G.pblock[c] = 1; } }
      G.bothDisc(LIGHT.x, LIGHT.z, LIGHT.r); G.bothDisc(STAFF.x, STAFF.z, STAFF.r);
      G.both(HUT[0], HUT[1], HUT[2], HUT[3]);
      BEDS.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      WTREES.forEach(function (t) { G.bothDisc(t[0], t[1], 0.38 * t[2]); });
      SOCKS.forEach(function (s) { G.bothDisc(s[0], s[1], 0.13); });
      LINE.concat(PEGS).forEach(function (q) { G.bothDisc(q[0], q[1], 0.12); });
      G.bothDisc(SCOPE.x, SCOPE.z, 0.2);
    },
    // first visit: the rake in hand (it can push and pull), the tutorial lines already seen
    start: { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } },
    upgrades: [
      { id: 'hurdles', name: 'Hurdles', text: 'Woven panels to set down against the wind: more with each level', costs: [80, 180, 360], show: function (st, isOpen) { return isOpen(SIGNAL); },
        bought: function (ctx, lv) { if (lv === 1) ctx.say(ctx.T(ctx.touch ? 'Tap Set to put a hurdle down where you look; Lift picks it up. Leaves pile up against them.' : 'Click to set a hurdle down where you look; right-click lifts it. Leaves pile up against them.'), 12); else ctx.toast(ctx.T('You can set {n} hurdles now', { n: HMAX[lv] })); } },
      { id: 'glass', name: 'Barometer', text: 'Shows on your HUD when the next gust is due', costs: [45], show: function (st, isOpen) { return isOpen(KITCHEN); },
        bought: function (ctx) { ctx.toast(ctx.T('The barometer shows when the next gust is due')); } }
    ],
    shedShows: function (u, st, isOpen) { if (u.id === 'blower') return isOpen(KITCHEN); return null; },
    tools: [{
      id: 'hurdle', name: 'Hurdles', verb: 'Set', upgrade: 'hurdles', altName: 'Lift', altText: 'Hurdle: lift the one you look at', locked: 'Buy hurdles in the shed first',
      icon: '<path d="' + HICON + '" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
      model: function (kit, vm) {
        var grp = new THREE.Group(), hb = hurdleBuilder(), m = hb.mesh(); m.scale.setScalar(0.24); m.position.set(0.06, -0.2, 0); m.rotation.set(0.08, -0.8, 0.05); grp.add(m);
        var f = kit.fist(1); f.position.set(0.0, 0.07, 0.02); f.rotation.set(0.4, 0, 0); grp.add(f);
        grp.position.set(0.3, -0.4, -0.62); return grp;
      },
      use: function (dt, ctx, held, how) {
        var s = ctx.state.story, aim = aimAt(ctx.p, how.fwd, V.aim || (V.aim = {})), cells = hurdleCells(aim.x, aim.z, aim.a), why = hurdleWhy(aim.x, aim.z, aim.a, ctx, cells), max = HMAX[ctx.state.up.hurdles || 0];
        var gh = V.ghost; if (gh) { gh.visible = true; gh.position.set(aim.x, 0, aim.z); gh.rotation.y = -A4[aim.a]; gh.material.color.copy(why || HS.length >= max ? V.bad : V.good); gh.material.opacity = why || HS.length >= max ? 0.28 : 0.38; }
        if (how.alt) {
          var best = -1, bd = 1e9; HS.forEach(function (h, n) { var d = Math.hypot(h.x - aim.x, h.z - aim.z); if (d < bd) { bd = d; best = n; } });
          if (best < 0 || bd > 1.9) { HS.forEach(function (h, n) { var d = Math.hypot(h.x - ctx.p.x, h.z - ctx.p.z); if (d < 2.6 && d < bd) { bd = d; best = n; } }); }
          if (best < 0 || bd > 2.6) { ctx.say(ctx.T('No hurdle there to lift'), 2.5); ctx.Audio.no(); return null; }
          var H = liftHurdle(best, ctx); saveHurdles(ctx); ctx.Audio.tone('sawtooth', 300, 430, 0.16, 0.025); ctx.Audio.noise(2600, 0.9, 0.25, 0.05);
          for (var q = 0; q < 6; q++) ctx.fx.spawn(H.x + (Math.random() - .5) * 1.6, 0.6 + Math.random() * 0.5, H.z + (Math.random() - .5) * 1.6, (Math.random() - .5), 1 + Math.random(), (Math.random() - .5), 0.8, '#9a7a4e', 0.12, 0.02);
          return { hits: 1 };
        }
        if (!how.press) return null;
        if (HS.length >= max) { ctx.say(ctx.T(ctx.touch ? 'All your hurdles are out: tap Lift to pick one up' : 'All your hurdles are out: right-click one to lift it'), 3); ctx.Audio.no(); return null; }
        if (why) { ctx.say(ctx.T(why === 2 ? 'Too close: step back a little' : 'Set it down on open ground'), 2.5); ctx.Audio.no(); return null; }
        if (WR.strands(cells).length) { ctx.say(ctx.T('That would shut some leaves in'), 3); ctx.Audio.no(); return null; }
        putHurdle(aim.x, aim.z, aim.a, cells, ctx, false); saveHurdles(ctx); s.said = s.said || {}; s.said.hset = 1;
        ctx.Audio.tone('triangle', 190, 85, 0.14, 0.11); ctx.Audio.noise(700, 0.8, 0.12, 0.08); ctx.Audio.noise(3000, 1.2, 0.2, 0.03, 0.04);
        return { hits: 1 };
      }
    }],
    // the yard's first visit: a heap of leaves that the first gust lifts and carries to the grate
    leafStart: function (ai, X) {
      if (ai !== YARD) { drifts(ai, X); return; }
      var r = WR.rng(4711), n = Math.round(X.counts[YARD] * 0.36), first = X.firstOf[YARD], k, moved = 0;
      for (k = first + X.counts[YARD] - 1; k >= first && moved < n; k--) {
        if (X.st[k] !== X.SLEEP) continue;
        for (var tr = 0; tr < 8; tr++) { var rad = Math.sqrt(-2 * Math.log(1 - r() * 0.98)) * 0.46, a = r() * 6.283, x = HEAP.x + Math.cos(a) * rad * 1.25, z = HEAP.z + Math.sin(a) * rad, c = X.cellOf(x, z);
          if (c < 0 || X.cnt[c] >= 26) continue; if (X.move(k, x, z)) { moved++; break; } }
      }
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow;
      GW = WR.GW; GH = WR.GH; NC = GW * GH; phoneHud();
      coast(); drawHeath(ctx); drawCliffs(B, ctx.lin); drawWalls(B); drawLighthouse(ctx, B, glow); drawGarden(ctx, B, glow); drawHeathThings(ctx, B);
      drawSea(ctx, ctx.skyTexture(azOf(LOOKS.day.sun.pos), LOOKS.day.sky));
      // hurdles (up to eight, one draw call) and the see-through one that shows where the next would go
      var hb = hurdleBuilder(), hm = hb.mesh(); V.hurdleGeo = hm.geometry;
      var IM = new THREE.InstancedMesh(V.hurdleGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), 8); IM.count = 0; IM.castShadow = IM.receiveShadow = true; IM.frustumCulled = false; ctx.scene.add(IM); V.hurdles = IM;
      V.good = ctx.lin('#8fe08a'); V.bad = ctx.lin('#e8704e');
      var gh = new THREE.Mesh(V.hurdleGeo, new THREE.MeshBasicMaterial({ color: V.good.clone(), transparent: true, opacity: 0.38, depthWrite: false })); gh.visible = false; gh.renderOrder = 3; ctx.scene.add(gh); V.ghost = gh;
    },
    onLeaves: function (ctx) {
      // count the leaves the wind delivers to a grate or a net (for the lines after a gust)
      var L = ctx.leaves, og = L.onGone; if (!og || og.gull) return;
      var w = function (ar, wv, how, idx) { og(ar, wv, how, idx); if ((how === 'chute' || how === 'net') && wind.g > 0.2) wind.credit++; };
      w.gull = 1; L.onGone = w;
    },
    onLoad: function (ctx) {
      var s = ctx.state.story, st = ctx.state;
      GW = WR.GW; GH = WR.GH; NC = GW * GH; SOL = WR.solid; GT = WR.gtype;
      if (s.v !== 1) { s.v = 1; s.wk = 0; s.wt = 0; s.wc = null; s.lk = -1; s.rest = 0; s.still = 0; s.hs = []; s.lit = 0; s.said = {}; }
      if (st.unlocked[LOOKOUT] && !(s.lk >= 0)) s.lk = s.wk;
      if (!s.wc || typeof s.wc.c !== 'number') s.wc = makeCycle(s.wk, regime(st), s.lk);
      HT = buildHeights(); HH = new Uint8Array(NC);
      FX = new Float32Array(NC); FZ = new Float32Array(NC); LAG = new Uint8Array(NC); FX2 = new Float32Array(NC); FZ2 = new Float32Array(NC); LAG2 = new Uint8Array(NC);
      wind.th = s.wc.d * Math.PI / 180; buildField(wind.th);
      wind.g = s.still ? 0 : envG(s.wc, s.wt); wind.ph = phaseOf(s.wc, s.wt); GB.fill(wind.g); wind.ready = true;
      V.hv = wind.th; V.gv = 0.3;
      HS.length = 0; restoreHurdles(ctx);
      WR.leafHooks.force = force;
      V.reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      // the light the story has reached, and the lamp if it is lit
      var ln = lookName(st); if (ln !== 'day') lookNow(ctx, ln); else V.look = 'day';
      if (s.lit) { V.lampOn = true; V.lamp = 1; }
      // sound: the wind and sea are this story's own; the gardens' breeze is turned down, gulls replace the songbirds
      var A = ctx.Audio; A.amb.wind = 0.45; A.amb.birds = 0.8; A.bird = gullCall; A.onInit(soundInit);
      var of = A.frame; if (!of.gull) { var nf = function (dt, moved, scrape, blow, lv) { of.call(A, dt, moved * (wind.g > 0.1 ? 0.4 : 1), scrape, blow, lv); if (A.ready) soundFrame(dt, ctx, A); }; nf.gull = 1; A.frame = nf; }
      CAP = CAPS[st.set.q] || 1150;
    },
    tick: function (dt, ctx) {
      if (!wind.ready) return;
      var s = ctx.state.story, st = ctx.state, cy = s.wc; openNow(ctx); CAP = (CAPS[st.set.q] || 1150) * V.capK; hopN = (hopN + 1) & 1023;
      V.t0 = performance.now();   // the leaves move next; animate() times them (see there)
      for (var q = LATER.length - 1; q >= 0; q--) { LATER[q][0] -= dt; if (LATER[q][0] <= 0) { ctx.say(LATER[q][1], LATER[q][2]); LATER.splice(q, 1); } }
      // the clock runs once work has started; after the Signal Lawn a calm spell, and after the Lookout no more wind
      if (st.seen.intro) {
        var hold = (s.rest > 0 || s.still) && s.wt < cy.c;
        if (hold) { if (s.rest > 0) s.rest = Math.max(0, s.rest - dt); }
        else {
          s.wt += dt;
          while (s.wt >= cycLen(cy)) {
            s.wt -= cycLen(cy); wind.last = cy; s.wk++; s.wc = cy = makeCycle(s.wk, regime(st), s.lk);
            var th = cy.d * Math.PI / 180; wind.th = th; if (Math.abs(Math.atan2(Math.sin(th - wind.fth), Math.cos(th - wind.fth))) > 0.03) startRebuild(th);
          }
        }
        wind.g = envG(cy, s.wt);
      } else wind.g = 0;
      SHOW = !!cy.show && wind.g > 0; HOPM = SHOW ? 7 : 63;
      // the phase changed: a line to say, a count to take
      var ph = phaseOf(cy, s.wt); if (ph !== wind.ph) { var was = wind.ph; wind.ph = ph; onPhase(was, ph, cy, ctx); }
      gAcc += dt; while (gAcc >= 0.05) { gAcc -= 0.05; gs = (gs + 1) & 255; GB[gs] = wind.g; }
      if (fb) stepRebuild(24);
      var maxG = Math.max(wind.g, GB[(gs - 100) & 255], GB[(gs - 50) & 255]);
      if (maxG > 0.15) wakeScan(dt, ctx); else { scan.on = false; scan.wait = 0; }
      // the wind where the player stands (for the sound and the camera)
      var pc = WR.cellOf(ctx.p.x, ctx.p.z), here = pc >= 0 ? GB[(gs - LAG[pc]) & 255] : 0, ex = pc >= 0 ? Math.min(1, Math.hypot(FX[pc], FZ[pc]) * 1.2) : 1;
      wind.hereG = here * (0.35 + 0.65 * ex);
      // leaves torn off the hawthorns in a gust (only for show)
      if (wind.g > 0.45 && Math.random() < dt * 4 * wind.g) { var t = WTREES[(Math.random() * WTREES.length) | 0], s2 = t[2] / 0.7; if (Math.abs(t[0] - ctx.p.x) < 26 && Math.abs(t[1] - ctx.p.z) < 26) ctx.fx.spawn(t[0] + 0.7 * s2 + (Math.random() - .5) * 2 * s2, 2.3 * s2 + Math.random() * s2, t[1] + (Math.random() - .5) * 1.8 * s2, Math.cos(wind.th) * (2 + wind.g * 2), 0.3, Math.sin(wind.th) * (2 + wind.g * 2), 3, ['#a8452a', '#c4682c', '#d08a34'][(Math.random() * 3) | 0], 0.2, 0.03); }
    },
    animate: function (dt, ctx) {
      V.t += dt; var t = V.t, playing = ctx.playing, s = ctx.state.story, k;
      // a slow machine: while moving the leaves takes over 5 ms a frame, the wind wakes fewer at once (down to under
      // half); once it is quick again (under 3 ms) the full number comes back. Fast machines never see a change.
      if (playing && V.t0) { V.work += (performance.now() - V.t0 - V.work) * Math.min(1, dt * 3); V.t0 = 0;
        if (V.work > 5) V.capK = Math.max(0.45, V.capK - dt * 0.3); else if (V.work < 3) V.capK = Math.min(1, V.capK + dt * 0.1); }
      // the wind the plants and cloth show: the gust in play, a gentle breeze behind the title
      var gT = playing && wind.ready ? Math.max(wind.hereG, wind.g * 0.85) : 0.32 + 0.2 * Math.sin(t * 0.37);
      V.gv += (gT - V.gv) * Math.min(1, dt * 2.2);
      var dth = Math.atan2(Math.sin(wind.th - V.hv), Math.cos(wind.th - V.hv)); V.hv += dth * Math.min(1, dt * 0.9);
      var wx = Math.cos(V.hv), wz = Math.sin(V.hv), gv = V.gv;
      U.uTime.value = t; U.uWind.value.set(Math.cos(wind.fth), Math.sin(wind.fth), gv); U.uP0.value = wind.P0;
      var ug = U.uG.value; if (playing && wind.ready) { for (k = 0; k < 32; k++) ug[k] = GB[(gs - Math.round(k * 2.5)) & 255] * 0.85; } else ug.fill(gv);
      if (V.flag) { V.flag.grp.rotation.y = -V.hv; flagStep(V.flag, gv, t); }
      if (V.pennants) pennantStep(V.pennants, wx, wz, gv, t);
      if (V.cloth) V.cloth.forEach(function (C) { clothStep(C, wx, gv, t); });
      if (V.socks) V.socks.forEach(function (S, i) { S.grp.rotation.y = -V.hv + Math.sin(t * 1.3 + i) * 0.05 * (1 + gv); var dr = 1.25 * (1 - Math.min(1, gv * 1.15)) + Math.sin(t * 2.1 + i * 2) * 0.06; S.droop += (dr - S.droop) * Math.min(1, dt * 3); S.grp.rotation.z = -S.droop; });
      if (V.vaneL) V.vaneL.rotation.y = -(V.hv + Math.PI) + Math.sin(t * 1.7) * 0.04 * gv;
      if (V.vaneH) V.vaneH.rotation.y = -(V.hv + Math.PI) + Math.sin(t * 1.9 + 1) * 0.05 * gv;
      if (V.gulls) gullStep(V.gulls, t);
      if (V.sea) { var nm = V.sea.material.normalMap; nm.offset.x += dt * 0.006 * (0.4 + gv) * wx; nm.offset.y -= dt * 0.006 * (0.4 + gv) * wz; V.sea.material.normalScale.setScalar(0.32 + 0.22 * gv); }
      if (V.foam) { V.foam.material.map.offset.y = Math.sin(t * 0.45) * 0.07; V.foam.material.map.offset.x += dt * 0.01; V.foam.material.opacity = 0.62 + 0.22 * Math.sin(t * 0.37 + 1); }
      if (V.grass) V.grass.visible = ctx.state.set.q !== 'low';
      lookStep(dt, ctx);
      // the lamp and its turning beam
      if (V.lampOn) { V.lamp = Math.min(1, V.lamp + dt * 0.5); V.lampM.visible = V.beam.visible = true; V.beamM.uniforms.uO.value = 0.34 * V.lamp; V.beam.rotation.y += dt * 0.55; V.lampM.material.color.setRGB(1, 0.86 + 0.05 * Math.sin(t * 3), 0.6); }
      // hurdles rising as they are set down; the ghost only while they are in hand
      var pop = false; HS.forEach(function (h) { if (h.t < 1) { h.t += dt; pop = true; } }); if (pop) { hurdleDraw(); ctx.world.sun.shadow.needsUpdate = true; }
      if (V.ghost && (ctx.tool !== 3 || !playing)) V.ghost.visible = false;
      if (!playing) return;
      // the HUD arrow turns with the wind and with you
      var el = V.arrowEl && V.arrowEl.isConnected ? V.arrowEl : (V.arrowEl = document.getElementById('gwA'));
      if (el) { var p = ctx.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), ww = wind.th, f = Math.cos(ww) * fx + Math.sin(ww) * fz, r = Math.cos(ww) * rx + Math.sin(ww) * rz, deg = Math.round(Math.atan2(-f, r) * 180 / Math.PI);
        if (deg !== V.arrowA || el.dataset.d !== String(deg)) { el.style.transform = 'rotate(' + deg + 'deg)'; el.dataset.d = String(deg); V.arrowA = deg; } }
      // a gentle buffet of the camera when a strong gust catches you in the open
      if (!V.reduce) { var amp = 0.0075 * Math.max(0, wind.hereG - 0.35) * Math.max(0, wind.hereG - 0.35) * 2.2; V.roll += ((Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.3 + 1) * 0.4) * amp - V.roll) * Math.min(1, dt * 6); if (Math.abs(V.roll) > 1e-5) ctx.camera.rotation.z = V.roll; }
      void s;
    },
    prompts: function (ctx) {
      var st = ctx.state, s = st.story;
      if (st.done[LOOKOUT] && !s.lit) return [{ id: 'lamp', x: DOOR.x, z: DOOR.z, r: 2.4, hold: 1.5, text: ctx.T('Light the lamp'), act: lightLamp }];
      return null;
    },
    widget: function (ctx) {
      if (!wind.ready) return null;
      var s = ctx.state.story, cy = s.wc, ph = wind.ph, txt, st = ctx.state;
      if (s.still) txt = ctx.T('still');
      else if (ph === 1) txt = ctx.T('rising'); else if (ph === 2) txt = ctx.T('gusting'); else if (ph === 3) txt = ctx.T('dropping');
      else if (st.up.glass && st.seen.intro && !(s.rest > 0)) txt = ctx.T('gust in {n} s', { n: Math.max(1, Math.ceil(cy.c - s.wt)) });
      else txt = ctx.T('calm');
      // one flex item after the arrow (the chip spaces its items 7 px apart), so the line fits a phone held upright
      var h = '<span id="gwA" style="display:inline-block;width:18px;height:18px;line-height:0"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 12h14M12 6l7 6-7 6" stroke="#2f6f8f" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>' + ctx.T('Wind') + '</b> ' + txt;
      // hurdles in hand: how many more can go down, as the tool's own picture and a count (red at none)
      if (ctx.tool === 3) { var left = Math.max(0, HMAX[st.up.hurdles || 0] - HS.length);
        h += ' · <span title="' + ctx.T('Hurdles left: {n}', { n: left }) + '"' + (left ? '' : ' style="color:#b4532a"') + '><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-2px;margin-right:2px"><path d="' + HICON + '" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg><b>×' + left + '</b></span>'; }
      return h + '</span>';
    },
    hint: function (ctx) {
      var st = ctx.state, s = st.story;
      if (st.done[LOOKOUT] && !s.lit) return ctx.T('Light the lamp at the lighthouse door');
      if (st.up.hurdles && !(s.said && s.said.hset) && !st.done[ctx.area] && (ctx.area === SIGNAL || ctx.area === LOOKOUT)) return ctx.T(ctx.touch ? 'Tap the hurdles, then Set to put one down where you look' : 'Pick the hurdles from the tool bar, then click to set one where you look');
      return null;
    },
    onClear: function (ai, ctx) {
      var st = ctx.state, s = st.story, fresh = ai < LOOKOUT && !st.unlocked[ai + 1];
      if (ai === SIGNAL) { s.rest = 40; if (!st.done[LOOKOUT]) lookTo(ctx, 'golden', 7); }
      if (fresh) ctx.open(ai + 1);   // clearing an area opens the next gate for free (it can also be bought earlier)
      if (ai === SIGNAL) { ctx.say(ctx.T('The wind drops. For a while the point is still, and the light turns gold.'), 8); if (fresh) sayLater(ctx.T('Out on the point the wind swings round. Watch the vane on the lighthouse.'), 10, 8.5); }
      if (ai === LOOKOUT) { s.still = 1; lookTo(ctx, 'dusk', 9); ctx.say(ctx.T('Dusk. One job left: light the lamp.'), 12); }
      ctx.changed();
    },
    onUnlock: function (ai, ctx) {
      var s = ctx.state.story;
      if (ai === KITCHEN) ctx.say(ctx.T('The kitchen walls keep the worst of the wind off. Out on the open gravel it pushes leaves east, toward the grates.'), 11);
      if (ai === SIGNAL) ctx.say(ctx.T('The Signal Lawn is wide open to the wind. The shed sells hurdles to stop it.'), 11);
      // (opened by clearing the Signal Lawn, the line waits for the one about the light: see onClear)
      if (ai === LOOKOUT) { s.lk = s.wk + 1; if (!ctx.state.done[SIGNAL]) ctx.say(ctx.T('Out on the point the wind swings round. Watch the vane on the lighthouse.'), 11); }
      ctx.changed();
    }
  };

  // the phase of the gust changed: warn of the first gust, take counts, say what the wind did
  function onPhase(was, ph, cy, ctx) {
    var s = ctx.state.story, st = ctx.state, X = ctx.X;
    if (ph === 1) {
      wind.credit = 0; wind.sumPen = penSum(X); wind.nets0 = st.nets.map(function (n) { return n ? n.n : 0; });
      if (cy.show && !said(ctx, 'g0')) ctx.say(ctx.T('A gust is coming in off the sea. Watch the leaves.'), 6);
      if (regime(st) === 3 && s.lk >= 0) { var base = SEQ[Math.floor(Math.max(0, cy.k - s.lk) / 2) % 8]; if (s.dir !== base && cy.k > s.lk) { s.dir = base; if (ctx.area === LOOKOUT) ctx.say(ctx.T('The wind has swung round: now it comes from the {d}', { d: ctx.T(FROM[String(base)]) }), 6); } else s.dir = base; }
    }
    if (ph === 0 && was === 3) {
      var ended = wind.last || cy;
      if (ended.show) { if (!said(ctx, 'g0r')) ctx.say(wind.credit >= 5 ? ctx.T('That gust blew {n} leaves into the grate. Gusts come and go: let them help.', { n: wind.credit }) : ctx.T('Gusts come and go. Loose leaves blow downwind; leaves behind a wall stay put.'), 10); }
      else {
        var caught = penSum(X) - wind.sumPen, netN = 0; if (wind.nets0) st.nets.forEach(function (n, i) { if (n) netN = Math.max(netN, n.n - (wind.nets0[i] || 0)); });
        if (HS.length && caught >= 12) { s.pens = (s.pens || 0) + 1; if (s.pens <= 3 || s.pens % 4 === 0) ctx.say(ctx.T('Your hurdles caught {n} leaves in that gust', { n: caught }), 6); }
        else if (netN >= 10 && !said(ctx, 'net')) ctx.say(ctx.T('The wind is filling the net by the wall. Empty it when it is full.'), 8);
      }
      ctx.changed();
    }
  }
  function lightLamp(ctx) {
    var s = ctx.state.story; if (s.lit) return; s.lit = 1; V.lampOn = true; V.lamp = 0;
    var A = ctx.Audio; [659, 988, 1319, 1976].forEach(function (f, i) { A.tone('sine', f, f, 2.4 - i * 0.3, 0.05, i * 0.16); }); A.tone('triangle', 330, 330, 2.8, 0.03, 0.05);
    ctx.toast(ctx.T('The lamp is lit') + '<small>' + ctx.T('Gull Point is ready for visitors.') + '</small>', true, 8);
    ctx.save();
  }

  // for test scripts only (nothing in the game calls these)
  WR.gull = { wind: wind, HS: HS, cells: hurdleCells, field: function (x, z) { var c = WR.cellOf(x, z); return c < 0 ? null : [FX[c], FZ[c], LAG[c], HT[c]]; }, rebuilding: function () { return !!fb; }, makeCycle: makeCycle, lookIn: lookIn, scan: scan, V: V };

  // the story's own words in Spanish (lang.js translates what the game passes through T)
  if (window.BackRoomLang) BackRoomLang.add({
    'A lighthouse keeper\'s garden on a windy headland, where the gusts move the leaves too.': 'El jardín del farero en un cabo ventoso, donde las ráfagas también mueven las hojas.',
    'The garden at Gull Point opens to visitors next week. The wind has other plans.': 'El jardín de Gull Point abre a los visitantes la semana que viene. El viento tiene otros planes.',
    'Hold Rake to drag the leaves. Now and then the wind lends a hand.': 'Mantén Rastrillo para arrastrar las hojas. De vez en cuando el viento te echa una mano.',
    'Hold the left mouse button to rake. Now and then the wind lends a hand.': 'Mantén el botón izquierdo del mouse para rastrillar. De vez en cuando el viento te echa una mano.',
    'Keeper\'s Yard': 'Patio del farero', 'Kitchen Garden': 'Huerta', 'Signal Lawn': 'Prado de señales', 'The Lookout': 'El Mirador',
    'The lamp': 'La lámpara', 'Light the lamp at the lighthouse door': 'Enciende la lámpara en la puerta del faro',
    'Hurdles': 'Vallas', 'Set': 'Poner', 'Lift': 'Quitar', 'Hurdle: lift the one you look at': 'Valla: quita la que miras', 'Buy hurdles in the shed first': 'Primero compra vallas en el cobertizo',
    'Woven panels to set down against the wind: more with each level': 'Paneles tejidos que se ponen contra el viento: más con cada nivel',
    'Barometer': 'Barómetro', 'Shows on your HUD when the next gust is due': 'Muestra en pantalla cuándo llega la próxima ráfaga',
    'The barometer shows when the next gust is due': 'El barómetro muestra cuándo llega la próxima ráfaga',
    'Tap Set to put a hurdle down where you look; Lift picks it up. Leaves pile up against them.': 'Toca Poner para dejar una valla donde miras; Quitar la recoge. Las hojas se amontonan contra ellas.',
    'Click to set a hurdle down where you look; right-click lifts it. Leaves pile up against them.': 'Haz clic para poner una valla donde miras; con el clic derecho la quitas. Las hojas se amontonan contra ellas.',
    'You can set {n} hurdles now': 'Ahora puedes poner {n} vallas',
    'Wind': 'Viento', 'calm': 'calma', 'rising': 'arrecia', 'gusting': 'sopla fuerte', 'dropping': 'amaina', 'still': 'quieto', 'gust in {n} s': 'ráfaga en {n} s', 'Hurdles left: {n}': 'Vallas libres: {n}', 'N': 'N',
    'A gust is coming in off the sea. Watch the leaves.': 'Llega una ráfaga del mar. Mira las hojas.',
    'That gust blew {n} leaves into the grate. Gusts come and go: let them help.': 'Esa ráfaga metió {n} hojas en la rejilla. Las ráfagas van y vienen: deja que te ayuden.',
    'Gusts come and go. Loose leaves blow downwind; leaves behind a wall stay put.': 'Las ráfagas van y vienen. Las hojas sueltas vuelan con el viento; las que están detrás de un muro se quedan quietas.',
    'Your hurdles caught {n} leaves in that gust': 'Tus vallas atraparon {n} hojas en esa ráfaga',
    'The wind is filling the net by the wall. Empty it when it is full.': 'El viento está llenando la red junto al muro. Vacíala cuando esté llena.',
    'The wind has swung round: now it comes from the {d}': 'El viento cambió: ahora viene del {d}',
    'west': 'oeste', 'south-west': 'suroeste', 'south': 'sur', 'south-east': 'sureste', 'east': 'este',
    'The kitchen walls keep the worst of the wind off. Out on the open gravel it pushes leaves east, toward the grates.': 'Los muros de la huerta frenan lo peor del viento. En la grava abierta empuja las hojas hacia el este, hacia las rejillas.',
    'The Signal Lawn is wide open to the wind. The shed sells hurdles to stop it.': 'El Prado de señales está abierto al viento. En el cobertizo venden vallas para frenarlo.',
    'Out on the point the wind swings round. Watch the vane on the lighthouse.': 'En la punta el viento cambia de dirección. Mira la veleta del faro.',
    'No hurdle there to lift': 'Ahí no hay ninguna valla', 'All your hurdles are out: tap Lift to pick one up': 'Todas tus vallas están puestas: toca Quitar para recoger una',
    'All your hurdles are out: right-click one to lift it': 'Todas tus vallas están puestas: quita una con el clic derecho', 'Too close: step back a little': 'Demasiado cerca: retrocede un poco',
    'Set it down on open ground': 'Ponla en terreno despejado', 'That would shut some leaves in': 'Eso dejaría hojas encerradas',
    'Tap the hurdles, then Set to put one down where you look': 'Toca las vallas y luego Poner para dejar una donde miras',
    'Pick the hurdles from the tool bar, then click to set one where you look': 'Elige las vallas en la barra de herramientas y haz clic para poner una donde miras',
    'The wind drops. For a while the point is still, and the light turns gold.': 'El viento amaina. Por un rato el cabo queda en calma y la luz se vuelve dorada.',
    'Dusk. One job left: light the lamp.': 'Anochece. Queda una tarea: encender la lámpara.',
    'Light the lamp': 'Encender la lámpara', 'The lamp is lit': 'La lámpara está encendida', 'Gull Point is ready for visitors.': 'Gull Point está listo para los visitantes.'
  });
})();
