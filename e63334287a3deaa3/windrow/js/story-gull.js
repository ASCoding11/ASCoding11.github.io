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
      sh.uniforms.uWind = U.uWind; sh.uniforms.uTime = U.uTime; sh.uniforms.uGw = U.uG; sh.uniforms.uP0 = U.uP0;
      sh.vertexShader = 'uniform vec3 uWind;\nuniform float uTime;\nuniform float uGw[32];\nuniform float uP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'float gk = clamp((dot(position.xz, uWind.xy) - uP0) * 0.6667, 0.0, 30.0);',
        'int gi = int(gk);',
        'float gw = mix(uGw[gi], uGw[gi + 1], gk - float(gi)) + 0.12;',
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
  /* A face of rock from the top edge P (points, with the outward direction N at each) down to the sea bed. It is laid
     down in beds: hard ones stand out, soft ones are cut back, and upright cracks split it into buttresses. o: { top:
     height of the edge, out: how far the foot spreads, seed, k: how strong the shapes are, near(x): split finer here } */
  function rockFace(B, P, N, o) {
    var fine = WR.fine, lin = WR.lin, H = o.top - SEA_Y + 4, rows = Math.max(5, Math.round((fine ? 21 : 9) * Math.min(1, H / 24 + 0.25))), Q = [], i, j, s = 0, S = o.seed || 1, kk = o.k || 1;
    for (i = 0; i < P.length; i++) {
      if (i) { var dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz), n = fine && (!o.near || o.near(P[i][0])) ? Math.max(1, Math.round(l / 1.05)) : 1; for (j = 1; j < n; j++) { var t = j / n; Q.push([P[i - 1][0] + dx * t, P[i - 1][1] + dz * t, N[i - 1][0] + (N[i][0] - N[i - 1][0]) * t, N[i - 1][1] + (N[i][1] - N[i - 1][1]) * t, s + l * t]); } s += l; }
      Q.push([P[i][0], P[i][1], N[i][0], N[i][1], s]);
    }
    function hash(a) { var v = Math.sin(a * 127.1 + S * 11.7) * 43758.5453; return v - Math.floor(v); }
    function noise(a) { var f = Math.floor(a), u = a - f; u = u * u * (3 - 2 * u); return hash(f) + (hash(f + 1) - hash(f)) * u; }
    var beds = [], y0 = 1; while (y0 > -H - 3) { var th = 0.7 + hash(beds.length + 0.5) * 1.5; beds.push([y0, y0 - th, hash(beds.length + 40.3), hash(beds.length + 80.9)]); y0 -= th; }
    var tint = ['#928d80', '#7f7a6f', '#a59b86', '#726f68', '#8d8473'].map(lin), lich = lin('#ab9a58'), wet = lin('#2f322f'), weed = lin('#3d4a26'), soil = lin('#5b4a33'), turf = lin('#7f8048'), C = new THREE.Color(), G = [];
    for (i = 0; i < Q.length; i++) {
      var q = Q[i], sq = q[4], row = [], but = noise(sq * 0.17) * 1.5 + noise(sq * 0.43 + 9) * 0.7 - 1.0, crack = Math.pow(Math.abs(2 * noise(sq * 0.31 + 30) - 1), 0.35), dip = 0.9 * Math.sin(sq * 0.045 + S) + 0.35 * Math.sin(sq * 0.13);
      for (j = 0; j <= rows; j++) {
        var v = j / rows, y = -H * (v < 0.12 ? v * 0.5 : 0.06 + (v - 0.12) * 0.94 / 0.88), yb = y + dip, b = 0; while (b < beds.length - 1 && yb < beds[b][1]) b++; var bd = beds[b], e = Math.min(1, Math.min(bd[0] - yb, yb - bd[1]) / 0.28), top2 = Math.min(1, -y / 2.2);
        var ox = 0.05 + top2 * kk * ((bd[2] - 0.35) * 0.95 * Math.max(0, e) + but * (0.45 + v * 0.7) - (1 - crack) * 0.55 + (noise(sq * 1.3 + bd[3] * 60) - 0.5) * 0.5) + (o.out || 3) * Math.pow(v, 2.1);
        var sd = (noise(sq * 0.9 + j * 3.7) - 0.5) * 0.5 * top2; C.copy(tint[(b * 3) % 5]).multiplyScalar(0.80 + 0.32 * noise(sq * 0.6 + b * 5.1)); if (y > -9 && noise(sq * 0.5 + j * 1.9 + 70) > 0.62) C.lerp(lich, 0.5);
        var Y = o.top + y; if (Y < SEA_Y + 2.6) C.lerp(noise(sq * 0.8 + j) > 0.55 ? weed : wet, Math.min(0.88, (SEA_Y + 2.6 - Y) * 0.55)); if (j < 2) C.lerp(j ? soil : turf, j ? 0.6 : 1);
        row.push([q[0] + q[2] * ox - q[3] * sd, Y, q[1] + q[3] * ox + q[2] * sd, C.r, C.g, C.b, Y * 0.21, sq * 0.075, 0, 0, 0]);
      }
      G.push(row);
    }
    function add(a, b2, c) { var ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; [a, b2, c].forEach(function (w) { w[8] += nx; w[9] += ny; w[10] += nz; }); }
    for (i = 0; i < Q.length - 1; i++) for (j = 0; j < rows; j++) { add(G[i][j], G[i][j + 1], G[i + 1][j + 1]); add(G[i][j], G[i + 1][j + 1], G[i + 1][j]); }
    if (o.loop) for (j = 0; j <= rows; j++) { var A0 = G[0][j], Z = G[Q.length - 1][j]; for (i = 8; i < 11; i++) A0[i] = Z[i] = A0[i] + Z[i]; }
    // which way round the triangles go depends on the way the edge runs: face them out
    var m = Q.length >> 1, mid = G[m][rows >> 1], out = mid[8] * Q[m][2] + mid[10] * Q[m][3] > 0 ? 1 : -1, ly = WR.kit.LAY.bark;   // (bark's long cracks, laid on their side, are just what bedded rock looks like)
    function put(w) { var l2 = (Math.sqrt(w[8] * w[8] + w[9] * w[9] + w[10] * w[10]) || 1) * out; C.setRGB(w[3], w[4], w[5]); B.put(w[0], w[1], w[2], w[8] / l2, w[9] / l2, w[10] / l2, C, 1, w[6], w[7], ly); }
    for (i = 0; i < Q.length - 1; i++) for (j = 0; j < rows; j++) { var a = G[i][j], b3 = G[i][j + 1], c2 = G[i + 1][j + 1], d2 = G[i + 1][j]; (out > 0 ? [a, b3, c2, a, c2, d2] : [a, c2, b3, a, d2, c2]).forEach(put); }
  }
  // stacks of the same rock standing in the sea: [x, z, radius, height]
  var STACKS = [[-17, -61, 4.2, 17], [8, -70, 3.2, 12], [27, -55, 3.8, 10], [-33, -40, 2.4, 6], [31, -60, 1.8, 5]];
  function drawCliffs(ctx, B) {
    var P = coast(); rockFace(B, P, coastNormals(P), { top: -0.02, out: 3.4, seed: 4, near: function (x) { return Math.abs(x) < 64; } });
    STACKS.forEach(function (q, i) {
      var r = WR.rng(700 + i * 11), n = 14, E = [], N = [], k, a, f, wob = []; for (k = 0; k < n; k++) wob.push(0.78 + r() * 0.4);
      for (k = 0; k <= n; k++) { a = -k / n * 6.2832; f = q[2] * 0.72 * wob[k % n]; E.push([q[0] + Math.cos(a) * f, q[1] + Math.sin(a) * f]); N.push([Math.cos(a), Math.sin(a)]); }
      rockFace(B, E, N, { top: SEA_Y + q[3], out: q[2] * 0.55, seed: 20 + i, k: 0.62, loop: true });
      B.as('grass'); for (k = 0; k < n; k++) B.tri([q[0], SEA_Y + q[3] + 0.35, q[1]], [E[k][0], SEA_Y + q[3] + 0.03, E[k][1]], [E[k + 1][0], SEA_Y + q[3] + 0.03, E[k + 1][1]], 0, 1, 0, '#6f7a4a'); B.as();
      for (k = 0; k < 9; k++) { a = r() * 6.28; f = q[2] * 0.6 * Math.sqrt(r()); WR.kit.tuft(B, q[0] + Math.cos(a) * f, q[1] + Math.sin(a) * f, 0.01, r, WR.lin('#8a8a4c')); }
    });
  }

  /* The sea. One big sheet whose waves are worked out for each point of the picture: a long swell, chop from two of the
     close-up cloud pictures running with the wind, the sky in it (more the lower you look), a path of sunlight, paler
     water over the rocks, foam that comes and goes round every foot of cliff, and white horses in a gust. */
  var SW = { uSh: { value: null }, uShB: { value: new THREE.Vector4(-110, -100, 220, 190) }, uSwG: { value: 0.3 }, uSwO: { value: new THREE.Vector2() }, uSwS: { value: new THREE.Vector2() } };
  function drawSea(ctx) {
    // how far each spot is from the nearest rock
    var W = WR.fine ? 176 : 112, H = WR.fine ? 152 : 96, d = new Uint8Array(W * H * 4), b = SW.uShB.value, i, j, k; coast();
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var x = b.x + (i + 0.5) / W * b.z, z = b.y + (j + 0.5) / H * b.w, q = inLand(x, z) ? 0 : coastDist(x, z) - 1.6; STACKS.forEach(function (s) { q = Math.min(q, Math.hypot(x - s[0], z - s[1]) - s[2] * 1.05); }); k = (j * W + i) * 4; d[k] = Math.max(0, Math.min(255, q * 8)); d[k + 3] = 255; }
    var t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; SW.uSh.value = t;
    var S = WR.surf, cl = S.LAY.cloud.toFixed(1), mat = S.patch(new THREE.MeshLambertMaterial({ color: 0x000000 }), 'gullsea', function (sh) {
      for (var n in SW) sh.uniforms[n] = SW[n];
      sh.vertexShader = S.swap(sh.vertexShader, ['#include <common>', 'varying vec3 vWs;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;']);
      sh.fragmentShader = S.swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform sampler2D uSh;uniform vec4 uShB;uniform float uClk,uSwG;uniform vec2 uSwO,uSwS;uniform vec3 uHorC,uZenC,uSunD,uSunC;varying vec3 vWs;\n' +
        'vec4 cl_(vec2 p){return texture(tS,vec3(p,' + cl + '));}\n#include <common>',
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec2 p_=vWs.xz;vec3 v_=vWs-cameraPosition;float ds_=length(v_);v_/=ds_;float sh_=texture(uSh,(p_-uShB.xy)/uShB.zw).r*32.0;' +
        // the swell rolls in from the west, the chop runs with the wind
        'vec4 w1_=cl_(p_*vec2(0.0105,0.0060)+vec2(-uClk*0.0032,0.0)),w2_=cl_(p_*0.034+uSwS+0.3),w3_=cl_(vec2(p_.y,-p_.x)*0.052-uSwO*0.7+0.6),w4_=cl_(p_*0.19+uSwO*2.1),w5_=cl_(p_.yx*0.27-uSwO*2.6+0.2);' +
        'float cp_=0.55+0.75*uSwG;vec2 sl_=(w1_.ba-0.5)*0.12+vec2(w2_.b-w3_.b,w2_.a-w3_.a)*0.30*cp_+vec2(w4_.b-w5_.b,w4_.a-w5_.a)*0.34*cp_*smoothstep(190.0,10.0,ds_);' +
        'vec3 n_=normalize(vec3(sl_.x,1.0,sl_.y));float co_=max(0.0,-dot(v_,n_)),f_=0.02+0.90*pow(1.0-co_,5.0);f_*=mix(1.0,0.62,smoothstep(60.0,420.0,ds_));vec3 r_=reflect(v_,n_);r_.y=abs(r_.y);' +
        'vec3 sky_=mix(uHorC,uZenC,clamp(r_.y*1.5,0.0,1.0));float day_=clamp(dot(uSunC,vec3(0.5))+0.12,0.12,1.0);' +
        'float hg_=w2_.b*0.6+w3_.b*0.4;vec3 dp_=mix(vec3(0.060,0.215,0.205),vec3(0.010,0.062,0.092),smoothstep(0.5,24.0,sh_+(w1_.b-0.5)*16.0));dp_=mix(dp_,vec3(0.07,0.085,0.055),0.5*smoothstep(3.5,0.0,sh_));dp_+=vec3(0.004,0.040,0.036)*smoothstep(0.42,0.85,hg_)*(1.0-smoothstep(40.0,200.0,ds_));' +
        'vec3 o_=mix(dp_*day_*(0.55+0.45*uHorC+0.12),sky_,f_);o_+=uSunC*(pow(max(0.0,dot(r_,uSunD)),140.0)*2.2+pow(max(0.0,dot(r_,uSunD)),14.0)*0.10);' +
        // foam: torn sheets against the rock, lines of it washing back, and crests breaking farther out when it blows
        'float t_=w4_.b*0.55+w5_.a*0.45,su_=sin(uClk*0.55+w1_.b*9.0+p_.x*0.05),fo_=smoothstep(0.40,0.72,t_+0.62*(1.0-sh_/(2.6+1.3*su_)))*step(sh_,9.0);fo_=max(fo_,0.75*smoothstep(0.80,1.0,sin(sh_*1.15-uClk*0.62+w2_.b*7.0))*smoothstep(0.42,0.62,t_)*smoothstep(11.0,3.0,sh_));' +
        'float wh_=smoothstep(0.60,0.80,w2_.b*0.55+w3_.a*0.25+w1_.b*0.35-0.06+0.10*uSwG)*smoothstep(0.50,0.66,t_)*smoothstep(0.12,0.9,uSwG);fo_=clamp(max(fo_,wh_*0.8),0.0,1.0);' +
        'o_=mix(o_,(uHorC*0.55+uSunC*0.42+0.05)*(0.72+0.4*t_),fo_*0.92);totalEmissiveRadiance+=o_;}\n']);
    });
    var geo = new THREE.PlaneGeometry(1600, 1600, 1, 1); geo.rotateX(-Math.PI / 2); var sea = new THREE.Mesh(geo, mat); sea.position.y = SEA_Y; sea.renderOrder = -5; ctx.scene.add(sea); V.sea = sea;
  }
  // the land: rough pasture on the point, fields farther back, and the bare corners outside the Lookout's rounded fence
  function drawHeath(ctx) {
    var mat = WR.surf.ground({ far: true }); mat.color.copy(WR.lin('#8b8a4c'));
    function sheet(pts, y) { var g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], -p[1]); }))); g.rotateX(-Math.PI / 2); var m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; ctx.scene.add(m); return m; }
    ctx.out.far = sheet(LAND, -0.02);
    [-1, 1].forEach(function (s) { var p = [[s * LK.x1, LK.z0]], k, a; for (k = 0; k <= 10; k++) { a = k / 10 * Math.PI / 2; p.push([s * (LK.cx + LK.r * Math.sin(a)), LK.cz - LK.r * Math.cos(a)]); } sheet(p, 0.006); });
  }

  // leaves and grass that bend with the same gusts the loose leaves feel: S's leaf pictures with windify's movement
  function windLeaves(amp, flut) {
    var S = WR.surf, m = windify(S.leafBase(WR.fine), amp, flut), f = m.onBeforeCompile; m.onBeforeCompile = function (sh) { S.wire(sh); f(sh); sh.fragmentShader = S.leafFrag(sh.fragmentShader); }; m.customProgramCacheKey = function () { return 'gullleaf' + amp + '_' + flut; }; return m;
  }
  // gorse, heather, sea pinks, rocks and long grass on the heath; the mainland behind
  function drawHeathThings(ctx, B) {
    var K = WR.kit, lin = WR.lin, tone = K.tone, r = WR.rng(919), fine = WR.fine, L = B.leaf, k, n, x, z, tries, G = new WR.Builder(), cc = new THREE.Color(), blade = ['#7d8a42', '#9a9a50', '#b8ab62', '#6c7d3a'].map(lin);
    // gorse: dark prickly mounds sprinkled with yellow
    for (k = 0, tries = 0; k < 46 && tries < 900; tries++) { x = -30 + r() * 60; z = -44 + r() * 80; if (!heathOk(x, z, 2.2)) continue; k++;
      var s = 0.55 + r() * 0.6; for (n = 0; n < 3; n++) K.bush(B, x + (r() - .5) * s * 1.6, 0.30 * s + n * 0.10, z + (r() - .5) * s * 1.6, 0.62 * s, 0.50 * s, 0.62 * s, lin(['#4c6632', '#58703a', '#43592e'][n]), { tile: 'yew' });
      for (n = 0; n < (fine ? 16 : 6); n++) { var a = r() * 6.28, q = s * (0.35 + 0.75 * r()); L.card(x + Math.cos(a) * q, s * (0.42 + 0.42 * r()), z + Math.sin(a) * q, Math.cos(a), 1, Math.sin(a), 0.13 + r() * 0.10, tone(r() < .7 ? '#f0c82c' : '#f7dc5a', 1), 'petal', r, false, 0.8); } }
    // heather in low purple cushions
    for (k = 0, tries = 0; k < 70 && tries < 1400; tries++) { x = -28 + r() * 56; z = -44 + r() * 78; if (!heathOk(x, z, 1.0)) continue; k++; var hs = 0.4 + r() * 0.5, cs = ['#8a5f86', '#a2719a', '#6f6a45', '#7d5078'].map(lin); L.clump(x, 0.08, z, hs, 0.20, hs, fine ? 11 : 5, fine ? 0.40 : 0.7, cs, 'yew', r); }
    // thrift along the cliff edge
    for (k = 0, tries = 0; k < 90 && tries < 2400; tries++) { x = -26 + r() * 52; z = -46 + r() * 74; if (!inLand(x, z)) continue; var cd = coastDist(x, z); if (cd > 2.6 || cd < 0.35 || !heathOk(x, z, 0.35)) continue; k++;
      L.clump(x, 0.03, z, 0.20, 0.09, 0.20, 4, 0.30, [lin('#6f8a5a'), lin('#86985c')], 'hedge', r); for (n = 0; n < (fine ? 6 : 3); n++) { a = r() * 6.28; q = r() * 0.22; L.card(x + Math.cos(a) * q, 0.17 + r() * .08, z + Math.sin(a) * q, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 0.11, tone(r() < .5 ? '#e98fae' : '#f5b4c8', 1), 'petal', r, false, 0.4); } }
    for (k = 0, tries = 0; k < 24 && tries < 700; tries++) { x = -26 + r() * 52; z = -44 + r() * 70; if (!heathOk(x, z, 1.4)) continue; k++; q = 0.35 + r() * 0.75; B.as('stone').blob(x, 0.05, z, q, ['#8a877e', '#7b786f', '#96907f'][k % 3], 0.5, 300 + k); if (q > 0.7) B.blob(x + q * 0.9, 0.0, z + (r() - 0.5) * q, q * 0.4, '#8f8a7c', 0.6, 340 + k); B.as(); }
    // the mainland: dry stone field walls, a farm, trees and low hills; and land across the water
    B.as('rubble'); for (k = 0; k < 7; k++) { var fz = 52 + k * 26 + r() * 8, x0 = -95 + r() * 20, x1 = x0 + 90 + r() * 60; B.bar(x0, 0, fz - 0.3, x1, 1.05, fz + 0.3, '#8d8678', 0); B.bar(x0 + 20 + r() * 50, 0, fz, x0 + 20.6 + r() * 50, 1.0, fz + 26, '#857e70', 0); } B.as();
    [[-42.5, -33.5, 71.5, 76.5, 3.2, '#e9e4d8', '#4f5761'], [-33.5, -28.5, 74, 78, 2.4, '#cfc6b2', '#5a5248'], [-52, -45, 80, 85, 3.6, '#8d8678', '#5a5f64']].forEach(function (h, i) { B.as(i < 2 ? 'render' : 'rubble').bar(h[0], 0, h[2], h[1], h[4], h[3], h[5], 0); K.roof(B, h[0] - 0.2, h[2] - 0.25, h[1] + 0.2, h[3] + 0.25, h[4], 1.9, 'x', { color: h[6], gable: { color: h[5], surf: i < 2 ? 'render' : 'rubble', x0: h[0], x1: h[1], z0: h[2], z1: h[3] } }); }); K.chimney(B, -34.4, 74, 4.4, 6.1, 0.7, 0.6, '#a5552f', 2);
    B.as('paint'); [-41, -38.2, -35.6].forEach(function (px, i) { B.bar(px, i === 1 ? 0 : 1, 71.42, px + 0.95, 2.1, 71.5, i === 1 ? '#3f6076' : '#2a3238', 0); }); B.as();
    K.country(ctx, { x: 0, z: 78, rx: 46, rz: 36, n: 26, spread: 0.8, seed: 57, skip: function (px, pz) { return pz < 46 || Math.abs(px) < 9 && pz < 60 || !heathOk(px, pz, 9); },
      at: [[-250, 190, 120, 24, 96, 0], [-120, 262, 110, 30, 84, 0], [15, 282, 128, 26, 88, 0], [150, 256, 116, 33, 86, 0], [270, 185, 124, 25, 92, 0], [-318, -250, 150, 30, 74, SEA_Y], [330, -300, 190, 36, 84, SEA_Y], [-60, -520, 210, 24, 60, SEA_Y]] });
    // long grass: over the heath, along the feet of the walls and round the lighthouse
    function tuft(x2, z2, s2) { for (var c = 0; c < (fine ? 2 : 1); c++) { cc.copy(blade[(r() * 4) | 0]).multiplyScalar(0.75 + 0.5 * r()); G.card(x2 + (r() - .5) * .14, -0.02, z2 + (r() - .5) * .14, 0, 1, 0, (0.26 + r() * 0.26) * s2, cc, 'grass', r, true); } }
    for (k = 0, tries = 0; k < (fine ? 1500 : 500) && tries < 12000; tries++) { x = -24 + r() * 48; z = -46 + r() * 78; if (!heathOk(x, z, 0.4)) continue; k++; tuft(x, z, 0.9 + r() * 0.8); }
    // hanging over the edge of the cliff
    var CN = coastNormals(COAST); for (k = 0; k < COAST.length; k++) if (Math.abs(COAST[k][0]) < 40) for (n = 0; n < 3; n++) { q = -0.03 - r() * 0.45; a = (r() - 0.5) * 1.8; tuft(COAST[k][0] + CN[k][0] * q - CN[k][1] * a, COAST[k][1] + CN[k][1] * q + CN[k][0] * a, 1.1); }
    WR.WALLS.forEach(function (w) { var along = (w[1] - w[0]) > (w[3] - w[2]), len = along ? w[1] - w[0] : w[3] - w[2];
      for (var q2 = 0; q2 < len / 0.34; q2++) { var t = (q2 + r()) / (len / 0.34), sd = r() < .5 ? -1 : 1, px = along ? w[0] + t * len : (w[0] + w[1]) / 2 + sd * (0.34 + r() * 0.1), pz = along ? (w[2] + w[3]) / 2 + sd * (0.34 + r() * 0.1) : w[2] + t * len, c = WR.cellOf(px, pz);
        if (c >= 0 && (WR.gtype[c] === TURF || WR.areaOf[c] < 0 || r() < 0.12) && !WR.solid[c]) tuft(px, pz, 0.7 + r() * 0.5); } });
    for (k = 0; k < 90; k++) { var ga = r() * 6.28, gr = LIGHT.r + 0.24 + r() * 0.25; tuft(LIGHT.x + Math.cos(ga) * gr, LIGHT.z + Math.sin(ga) * gr, 0.8); }
    var gm = G.mesh(windLeaves(1.1, 0.06)); gm.receiveShadow = true; gm.frustumCulled = false; ctx.scene.add(gm); V.grass = gm;
  }
  // the copes along the dry stone walls: rough slabs set on edge, and a squared pillar each side of every gate
  function drawWalls(B) {
    var r = WR.rng(1212), cols = ['#98938a', '#8a867c', '#a39e92', '#908c82', '#aaa598'], tone = WR.kit.tone, fine = WR.fine, k; B.as('stone');
    WR.WALLS.forEach(function (w) {
      var along = (w[1] - w[0]) > (w[3] - w[2]), a0 = along ? w[0] : w[2], a1 = along ? w[1] : w[3], h = w[4], at = a0 + 0.05, m = along ? (w[2] + w[3]) / 2 : (w[0] + w[1]) / 2;
      while (at < a1 - 0.08) { var th = (0.13 + r() * 0.13) * (fine ? 1 : 2.4), sh = 0.2 + r() * 0.13, c = tone(cols[(r() * cols.length) | 0], 0.85 + 0.3 * r()), e = 0.045 + r() * 0.03, hw = 0.24 + r() * 0.03, sk = (r() - 0.5) * 0.05, x0 = at, x1 = Math.min(at + th, a1), y0 = h - 0.03, y1 = h + sh;
        // a slab standing on edge: narrower at the top, its corners knocked off
        var P = function (q, y, d) { return along ? [q, y, m + d] : [m + d, y, q]; }, A = [[-hw, y0], [-hw, y1 - 0.09], [-hw + 0.08, y1], [hw - 0.07, y1 - 0.01], [hw, y1 - 0.10], [hw, y0]], F0 = A.map(function (p, i) { return P(x0 + (i > 0 && i < 5 ? e * 0.3 + sk : 0), p[1], p[0]); }), F1 = A.map(function (p, i) { return P(x1 - (i > 0 && i < 5 ? e * 0.3 - sk : 0), p[1], p[0]); });
        [[F0, -1], [F1, 1]].forEach(function (q) { var f = q[0], nx = along ? q[1] : 0, nz = along ? 0 : q[1]; B.face(f[0], f[1], f[4], f[5], nx, 0, nz, tone(c, 0.72)); B.face(f[1], f[2], f[3], f[4], nx, 0.2, nz, tone(c, 0.86)); });
        for (var i = 0; i < 5; i++) { var dn = A[i + 1][1] - A[i][1], dd = A[i + 1][0] - A[i][0]; B.face(F0[i], F1[i], F1[i + 1], F0[i + 1], along ? 0 : -dn, dd, along ? -dn : 0, c); }
        at += th + 0.012 + r() * 0.025; }
    });
    WR.GATES.forEach(function (g) { var h = 2.2; [-1, 1].forEach(function (s) { var px = g.axis === 'x' ? g.x + s * 1.75 : g.x, pz = g.axis === 'x' ? g.z : g.z + s * 1.75;
      for (k = 0; k < 6; k++) B.box(px, 0.19 + k * 0.363, pz, 0.62 + (k ? 0 : 0.06) + (k % 2 ? 0.012 : 0), 0.353, 0.62 + (k ? 0 : 0.06) + (k % 2 ? 0 : 0.012), tone('#98938a', 0.86 + 0.26 * r()));
      B.box(px, h + 0.05, pz, 0.80, 0.11, 0.80, '#a5a094').box(px, h + 0.13, pz, 0.66, 0.06, 0.66, '#aba699').turn([[0.12, 0], [0.13, 0.03], [0.09, 0.06], [0.08, 0.10], [0.16, 0.17], [0.205, 0.27], [0.205, 0.33], [0.165, 0.42], [0.09, 0.48], [0, 0.5]], px, h + 0.16, pz, '#a9a497', fine ? 18 : 9); }); }); B.as();
  }
  // the lighthouse: a tapering painted tower on a granite foot, a corbelled gallery with a railing, the lantern room with
  // its great lens, a red ribbed dome and a vane; the door faces south
  function drawLighthouse(ctx, B, glow) {
    var K = WR.kit, tone = K.tone, fine = WR.fine, sg = fine ? 52 : 22, x = LIGHT.x, z = LIGHT.z, k, y0 = 0.55, H = 14.2, r0 = 2.5, r1 = 1.78, WHITE = '#f1eee5', RED = '#b53a2c', IRON = '#2c2f31', segs = [[0, 3.6, WHITE], [3.6, 5.2, RED], [5.2, 9.0, WHITE], [9.0, 10.6, RED], [10.6, 14.2, WHITE]];
    function R(h) { var u = h / H; return r0 + (r1 - r0) * (u + 0.10 * Math.sin(u * 3.1416) * (1 - u)); }   // it curves in a little on the way up
    B.as('ashlar').turn([[0, 0], [2.86, 0], [2.86, 0.27], [2.80, 0.30], [2.74, 0.30], [2.74, 0.52], [2.66, 0.57], [0, 0.57]], x, 0, z, '#a8a294', sg);
    segs.forEach(function (s) { var P = [], n = 4; for (k = 0; k <= n; k++) { var h = s[0] + (s[1] - s[0]) * k / n; P.push([R(h), y0 + h]); } B.as('render').turn(P, x, 0, z, s[2], sg); });
    var top = y0 + H; B.as('render').turn([[r1 - 0.02, -0.62], [r1 + 0.07, -0.58], [r1 + 0.07, -0.50], [r1, -0.46], [r1 + 0.02, -0.26], [r1 + 0.16, -0.10], [r1 + 0.42, 0.02], [2.42, 0.08], [2.46, 0.12], [2.46, 0.24], [0, 0.24]], x, top, z, '#dcd8cc', sg).as('stone');
    for (k = 0; k < 16; k++) { var a = (k + 0.5) / 16 * 6.2832; B.box(x + Math.cos(a) * 2.02, top - 0.12, z + Math.sin(a) * 2.02, 0.62, 0.26, 0.13, '#cfcabc', -a); }
    // the gallery: a deck, stanchions with three rails
    B.as('metal').turn([[1.3, 0.24], [2.50, 0.24], [2.50, 0.28], [1.3, 0.28]], x, top, z, IRON, sg);
    for (k = 0; k < 20; k++) { var a2 = k / 20 * 6.2832, px = x + Math.cos(a2) * 2.36, pz = z + Math.sin(a2) * 2.36; if (fine) B.turn([[0.045, 0], [0.045, 0.03], [0.018, 0.05], [0.018, 0.36], [0.03, 0.40], [0.018, 0.44], [0.018, 0.86], [0.034, 0.90], [0, 0.95]], px, top + 0.28, pz, IRON, 6); else B.rod(px, top + 0.26, pz, px, top + 1.16, pz, 0.022, 0.022, IRON, 4); }
    [[0.62, 0.014], [0.90, 0.014], [1.18, 0.026]].forEach(function (q) { var t = new THREE.TorusGeometry(2.36, q[1], fine ? 6 : 3, fine ? 60 : 24); t.rotateX(Math.PI / 2); B.add(t, IRON, x, top + q[0], z); });
    // the lantern room: a white wall with vents, slender astragals, the lens on its pedestal behind the glass
    B.as('paint').turn([[1.40, 0.28], [1.42, 0.34], [1.36, 0.38], [1.36, 0.86], [1.44, 0.90], [1.44, 0.97], [1.30, 1.0], [0, 1.0]], x, top, z, '#ece8dd', sg).as('metal'); for (k = 0; k < 8; k++) { a = k / 8 * 6.2832 + 0.39; B.disc(x + Math.cos(a) * 1.365, top + 0.62, z + Math.sin(a) * 1.365, Math.cos(a), 0, Math.sin(a), 0.085, 0.03, '#b08a3a', 10); }
    var g0 = top + 0.98, g1 = top + 2.62, n = fine ? 12 : 8; B.as('paint'); for (k = 0; k < n; k++) { var a3 = k / n * 6.2832 + 0.2, c = Math.cos(a3) * 1.30, s2 = Math.sin(a3) * 1.30; B.rod(x + c, g0, z + s2, x + c, g1, z + s2, 0.032, 0.032, '#e9e5da', fine ? 6 : 4); }
    [1.55, 2.08].forEach(function (h) { var t = new THREE.TorusGeometry(1.30, 0.018, fine ? 5 : 3, fine ? 48 : 20); t.rotateX(Math.PI / 2); B.add(t, '#e9e5da', x, top + h, z); });
    var lens = [[0, 0]], hl = 1.36; for (k = 0; k <= (fine ? 14 : 6); k++) { var u = k / (fine ? 14 : 6), w = 0.36 + 0.24 * Math.sin(u * 3.1416); lens.push([w, u * hl], [w + 0.05, (u + 0.02) * hl]); } lens.push([0, hl + 0.03]);
    B.as('metal').turn([[0, 0], [0.42, 0], [0.42, 0.06], [0.22, 0.12], [0.22, 0.2], [0.5, 0.26], [0.5, 0.3], [0, 0.3]], x, g0 - 0.04, z, '#a8842f', 18).turn(lens, x, g0 + 0.2, z, '#c4ddd2', fine ? 28 : 12); for (k = 0; k < 6; k++) { a = k / 6 * 6.2832; B.pipe([[x + Math.cos(a) * 0.42, g0 + 0.2, z + Math.sin(a) * 0.42], [x + Math.cos(a) * 0.67, g0 + 0.2 + hl / 2, z + Math.sin(a) * 0.67], [x + Math.cos(a) * 0.42, g0 + 0.2 + hl, z + Math.sin(a) * 0.42]], 0.018, '#a8842f', 5); }
    var gl = new THREE.Mesh(new THREE.CylinderGeometry(1.275, 1.275, g1 - g0, sg, 1, true), WR.surf.glass()); gl.position.set(x, (g0 + g1) / 2, z); gl.renderOrder = 1; ctx.scene.add(gl);
    // the dome, its ribs and the ball that lets the heat out
    var D = [[1.60, 0], [1.62, 0.05], [1.56, 0.11], [1.44, 0.14], [1.33, 0.34], [1.08, 0.64], [0.70, 0.88], [0.32, 1.00], [0.24, 1.03]]; B.as('metal').turn([[0, 0]].concat(D, [[0.24, 1.12], [0.31, 1.15], [0.31, 1.19], [0.2, 1.22], [0.22, 1.28], [0.27, 1.36], [0.25, 1.45], [0.14, 1.53], [0.05, 1.56], [0.03, 1.75], [0, 1.76]]), x, g1, z, '#97352a', sg);
    if (fine) for (k = 0; k < 12; k++) { a = k / 12 * 6.2832; B.pipe(D.slice(3).map(function (q) { return [x + Math.cos(a) * (q[0] + 0.01), g1 + q[1] + 0.012, z + Math.sin(a) * (q[0] + 0.01)]; }), 0.02, '#7c2a21', 4); }
    // the porch: a stone surround with a gabled hood, a boarded door, two steps, a lamp and a brass plate
    var fz = z + 2.66, F = K.face(B, x - 0.86, fz, 1, 0), dr = [0.40, 0.26, 1.32, 2.30]; B.as('ashlar'); F.wall(0, 0, 1.72, 2.72, [dr], 0.30, '#e6e2d6'); B.as('ashlar'); [[0, -1], [1.72, 1]].forEach(function (q) { var p = F.at(q[0], 0, 0), p2 = F.at(q[0], 0, -0.7); B.face([p[0], 0, p[2]], [p2[0], 0, p2[2]], [p2[0], 2.72, p2[2]], [p[0], 2.72, p[2]], q[1], 0, 0, '#d8d3c6'); });
    B.as('stone'); [[-0.05, 0.0, 0.30, 0.34], [1.42, 0.0, 1.77, 0.34]].forEach(function (q) { F.box(q[0], q[1], q[2], q[3], -0.02, 0.05, '#a8a294'); }); for (k = 0; k < 5; k++) { var o = k % 2 ? 0.06 : 0.12; F.box(0.40 - o - 0.1, 0.36 + k * 0.40, 0.40, 0.72 + k * 0.40, -0.02, 0.025, '#c9c3b4'); F.box(1.32, 0.36 + k * 0.40, 1.42 + o, 0.72 + k * 0.40, -0.02, 0.025, '#c9c3b4'); } F.box(0.22, 2.32, 1.50, 2.56, -0.02, 0.045, '#cfc9ba'); F.box(0.76, 2.29, 0.96, 2.64, -0.02, 0.08, '#dad4c5');
    K.roof(B, x - 1.0, fz - 0.95, x + 1.0, fz + 0.24, 2.72, 0.52, 'z', { color: '#5a626c', t: 0.05, board: '#e6e2d6', ridge: '#4a525c', gable: { color: '#e6e2d6', surf: 'ashlar', x0: x - 0.86, x1: x + 0.86, z0: fz - 0.8, z1: fz } }); B.as(); F.door(0.40, 0.26, 0.92, 2.02, '#2e5a48', { planks: 1, frame: '#e6e2d6' });
    B.as('stone').bar(x - 0.95, 0, fz - 0.02, x + 0.95, 0.13, fz + 0.66, '#a39c8d').bar(x - 0.72, 0.13, fz - 0.02, x + 0.72, 0.25, fz + 0.36, '#aca596').as('metal'); F.box(0.09, 1.52, 0.27, 1.70, 0.0, 0.015, '#c9a94e', 0.004); B.as(); K.lantern(B, glow, x + 1.12, 2.12, fz + 0.12, 0.85); B.as('metal').rod(x + 0.86, 2.34, fz - 0.04, x + 1.12, 2.36, fz + 0.12, 0.014, 0.014, IRON, 6).as();
    // windows climbing with the stairs inside
    [[3.0, 1.97], [5.9, 1.17], [8.4, 2.2], [11.2, 1.17], [12.3, 4.2]].forEach(function (q, i) { var rr = R(q[0] + 0.4 - y0) + 0.02, a4 = q[1], wx = Math.sin(a4), wz = -Math.cos(a4), W2 = K.face(B, x + Math.cos(a4) * rr - wx * 0.29, z + Math.sin(a4) * rr - wz * 0.29, wx, wz); B.as('stone'); W2.box(-0.10, q[0] - 0.02, 0.68, q[0] + 0.98, -0.3, 0.05, '#d6d1c3'); W2.pane(0.02, q[0] + 0.06, 0.54, 0.82, 0.056, 0.2 + i * 0.17, 0.25, 0); B.as('paint'); W2.box(0.28, q[0] + 0.06, 0.30, q[0] + 0.88, 0.05, 0.075, '#f0ede4', 0); W2.box(0.02, q[0] + 0.45, 0.56, q[0] + 0.475, 0.05, 0.075, '#f0ede4', 0); B.as('stone'); W2.box(-0.14, q[0] - 0.09, 0.72, q[0] + 0.0, -0.3, 0.12, '#c6c0b1'); B.as(); });
    // the lamp (lit at the end): the lens glowing, a halo round it, and its turning beam
    var lampM = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, hl, 20), new THREE.MeshBasicMaterial({ color: ctx.lin('#ffe6a6'), toneMapped: false })); lampM.position.set(x, g0 + 0.2 + hl / 2, z); lampM.visible = false; ctx.scene.add(lampM); V.lampM = lampM;
    var ht = new THREE.CanvasTexture(canvasOf(128, 128, function (g, w2) { var gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.16, 'rgba(255,222,150,.55)'); gr.addColorStop(0.45, 'rgba(255,196,110,.14)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w2, w2); })); ht.encoding = THREE.sRGBEncoding;
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); halo.scale.set(9, 9, 1); lampM.add(halo);
    var bg = new THREE.ConeGeometry(7.5, 70, fine ? 28 : 18, 1, true); bg.translate(0, -35, 0); bg.rotateZ(Math.PI / 2);
    var bg2 = bg.clone(); bg2.rotateY(Math.PI);
    function shade(g) { var cols = [], P = g.attributes.position; for (var i = 0; i < P.count; i++) { var f = Math.max(0, 1 - Math.abs(P.getX(i)) / 70); f = Math.pow(f, 1.6); cols.push(f, f * .93, f * .75); } g.setAttribute('bc', new THREE.Float32BufferAttribute(cols, 3)); }
    shade(bg); shade(bg2);
    // a shaft of light, not a solid cone: bright where the cone's surface faces the eye, nothing at its outline
    var bm = new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 bc; varying vec3 vC; varying float vF; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); vC = bc; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uO; varying vec3 vC; varying float vF; void main() { float k = vF * vF * vF; gl_FragColor = vec4(vC * uO * k, 1.0); }' });
    var beam = new THREE.Group();
    beam.add(new THREE.Mesh(bg, bm)); beam.add(new THREE.Mesh(bg2, bm)); beam.position.set(x, g0 + 0.2 + hl / 2, z); beam.visible = false; ctx.scene.add(beam); V.beam = beam; V.beamM = bm;
    // the vane on top (points into the wind)
    V.vaneL = vane(ctx, x, g1 + 2.02, z, 1.25);
  }
  // a weather vane: an arrow with a scrolled tail that turns on its spindle over the four points of the compass
  function vane(ctx, x, y, z, s) {
    var K = WR.kit, IRON = '#2a2b2c', b = new WR.Builder().as('metal'), k; b.rod(-0.5, 0, 0, 0.78, 0, 0, 0.018, 0.014, IRON, 6); b.tri([0.98, 0, 0], [0.70, 0.11, 0], [0.70, -0.11, 0], 0, 0, 1, IRON).tri([0.98, 0, 0], [0.70, 0.11, 0], [0.70, -0.11, 0], 0, 0, -1, IRON);
    [1, -1].forEach(function (n) { b.face([-0.62, 0.17, 0], [-0.24, 0.14, 0], [-0.24, -0.14, 0], [-0.62, -0.17, 0], 0, 0, n, IRON); b.tri([-0.62, 0.17, 0], [-0.62, -0.17, 0], [-0.50, 0, 0], 0, 0, n, IRON); }); if (WR.fine) b.pipe([[-0.18, 0.02, 0], [-0.05, 0.14, 0], [0.10, 0.13, 0], [0.12, 0.05, 0], [0.05, 0.05, 0]], 0.012, IRON, 5); b.ball(0, 0, 0, 0.05, 0.05, 0.05, '#c9a24a', 8);
    var m = b.mesh(); m.scale.setScalar(s); m.position.set(x, y, z); m.castShadow = false; ctx.scene.add(m);
    var f = new WR.Builder().as('metal'); f.rod(0, -0.9 * s, 0, 0, 0.12 * s, 0, 0.022 * s, 0.014 * s, IRON, 6).turn([[0, 0], [0.05, 0], [0.065, 0.05], [0.04, 0.1], [0, 0.11]].map(function (q) { return [q[0] * s, q[1] * s]; }), 0, -0.34 * s, 0, '#c9a24a', 10); for (k = 0; k < 4; k++) { var a = k * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); f.rod(0, -0.46 * s, 0, c * 0.5 * s, -0.46 * s, n * 0.5 * s, 0.011 * s, 0.011 * s, IRON, 5); f.ball(c * 0.53 * s, -0.46 * s, n * 0.53 * s, 0.035 * s, 0.035 * s, 0.035 * s, IRON, 6); }
    var fm = f.mesh(); fm.position.set(x, y, z); ctx.scene.add(fm); void K;
    return m;
  }
  function drawGarden(ctx, B, glow) {
    var K = WR.kit, lin = WR.lin, tone = K.tone, fine = WR.fine, r = WR.rng(1313), k, q, CW = new WR.Builder();
    // the cottage, whitewashed with a slate roof, and a vane on its ridge
    K.house(B, glow, HOUSE, [[-1.3, 13.8], [1.3, 13.8]], { wall: '#f2efe8', trim: '#ffffff', roof: '#5d6772', roof2: '#535d68', door: '#2f5d7a' });
    V.vaneH = vane(ctx, -2.6, 5.75, (HOUSE.z0 + HOUSE.z1) / 2, 0.8);
    // washing line in the yard: two posts with a crosspiece and a brace, pegs on the line
    LINE.forEach(function (p, i) { var s = i ? -1 : 1; B.as('timber').turn([[0, 0], [0.06, 0], [0.052, 2.05], [0.03, 2.12], [0, 2.13]], p[0], 0, p[1], '#85745a', fine ? 9 : 6).box(p[0], 2.03, p[1], 0.62, 0.06, 0.055, '#8f7d62').rod(p[0] - 0.2, 2.01, p[1], p[0], 1.72, p[1], 0.018, 0.018, '#85745a', 5).rod(p[0] + 0.2, 2.01, p[1], p[0], 1.72, p[1], 0.018, 0.018, '#85745a', 5).as('metal').ball(p[0], 1.985, p[1] + s * 0.03, 0.022, 0.022, 0.022, '#77797a', 6).as(); });
    B.as('cloth'); for (k = 0; k < 6; k++) { var la = LINE[0][1] + (LINE[1][1] - LINE[0][1]) * k / 6, lb = LINE[0][1] + (LINE[1][1] - LINE[0][1]) * (k + 1) / 6; B.rod(LINE[0][0], 1.985, la, LINE[0][0], 1.985, lb, 0.006, 0.006, '#d8d2c4', 4); } B.as();
    var WASH = [[9.95, 10.95, '#f3f1ea', 0], [11.1, 11.75, '#7aa3c8', 1], [11.9, 12.85, '#e9d7b8', 2]]; V.cloth = WASH.map(function (c) { [c[0] + 0.05, (c[0] + c[1]) / 2, c[1] - 0.05].forEach(function (pz) { B.as('timber').box(LINE[0][0], 1.99, pz, 0.022, 0.075, 0.012, '#c9a678', 0, 0); }); return cloth(ctx, c[0], c[1], c[2], c[3]); }); B.as();
    // windsocks
    V.socks = SOCKS.map(function (s) { B.as('paint').turn([[0, 0], [0.12, 0], [0.12, 0.05], [0.07, 0.10], [0.066, s[2] * 0.5], [0.045, s[2] - 0.04], [0.05, s[2]], [0, s[2] + 0.06]], s[0], 0, s[1], '#ece9e1', fine ? 12 : 6).as(); return sock(ctx, s[0], s[2], s[1]); });
    // the hawthorns, bent by years of wind toward the east; their crowns sway
    WTREES.forEach(function (t, n) {
      var x = t[0], z = t[1], s = t[2] / 0.7, bark = ['#6a5a4a', '#5e5044', '#72624f'][n], cx = x + 0.69 * s, cy = 2.4 * s, cols = ['#a8452a', '#c4682c', '#8e3a26', '#d08a34', '#7d7a34'].map(lin), sg = fine ? 9 : 5;
      K.limb(B, [[x - 0.05 * s, -0.1, z, 0.27 * s], [x, 0.12 * s, z, 0.21 * s], [x + 0.07 * s, 0.55 * s, z + 0.04 * s, 0.17 * s], [x + 0.26 * s, 1.05 * s, z - 0.03 * s, 0.155 * s], [x + 0.44 * s, 1.5 * s, z, 0.14 * s]], 0, 0, bark, sg);
      if (fine) for (q = 0; q < 4; q++) { var ra = q * 1.7 + n; K.limb(B, [[x + Math.cos(ra) * 0.10 * s, 0.22 * s, z + Math.sin(ra) * 0.10 * s, 0.09 * s], [x + Math.cos(ra) * 0.24 * s, 0.07, z + Math.sin(ra) * 0.24 * s, 0.07 * s], [x + Math.cos(ra) * 0.5 * s, -0.04, z + Math.sin(ra) * 0.5 * s, 0.03 * s]], 0, 0, bark, 5); }
      [[-0.55, -0.12, -0.55, 0.72], [0.55, 0.12, 0.5, 0.86], [-0.15, 0.22, 0.75, 0.72], [0.95, 0.02, -0.35, 0.80], [0.25, 0.34, -0.72, 0.70], [1.02, -0.14, 0.75, 0.56], [0.35, 0.42, 0.05, 0.82]].forEach(function (L, li) {
        var ex = cx + L[0] * s, ey = cy + L[1] * s, ez = z + L[2] * s; K.limb(B, [[x + 0.42 * s, 1.42 * s, z, 0.085 * s], [x + 0.42 * s + (ex - x - 0.42 * s) * 0.45, 1.42 * s + (ey - 1.42 * s) * (0.35 + 0.15 * r()), z + (ez - z) * 0.5, 0.055 * s], [ex, ey - 0.08 * s, ez, 0.022 * s]], 0, 0, bark, fine ? 6 : 4);
        CW.clump(ex, ey + 0.05, ez, L[3] * s, L[3] * 0.55 * s, L[3] * 0.92 * s, fine ? 52 : 14, (fine ? 0.44 : 0.85) * s, cols, li % 2 ? 'twig' : 'broad', r);
        for (q = 0; q < (fine ? 9 : 3); q++) { var b = r() * 6.28, h = r() * 0.9; CW.card(ex + Math.cos(b) * L[3] * 0.9 * s, ey + (h - 0.35) * L[3] * 0.6 * s, ez + Math.sin(b) * L[3] * 0.85 * s, Math.cos(b), 0.3, Math.sin(b), 0.085, tone('#c0182c', 1), 'petal', r, false, 0.3); } });
    });
    // kitchen beds: boards, heaped soil, the last cabbages and leeks, and two bean wigwams
    BEDS.forEach(function (b, n) {
      var cz = (b[2] + b[3]) / 2, w = b[1] - b[0]; K.bed(B, b, 0.42, 0);
      for (q = 0; q < 9; q++) { var px = b[0] + 0.5 + q * (w - 1) / 8, wig = n < 2 && Math.abs(px - (n ? b[1] - 1.1 : b[0] + 1.1)) < 0.6; if (wig) continue; if (n % 2) K.cabbage(B, px + (r() - 0.5) * 0.08, 0.42, cz + (r() - 0.5) * 0.12, 0.21 + r() * 0.04, q % 3 === 1 ? '#7d6f92' : '#6c9270', r); else { [-0.28, 0.02, 0.3].forEach(function (d) { K.leek(B, px + (r() - 0.5) * 0.1 + (d > 0.1 ? 0.18 : 0), 0.42, cz + d, 0.5 + r() * 0.12, r); }); } }
      if (n < 2) { var wx = n ? b[1] - 1.1 : b[0] + 1.1, vine = ['#8a8a3c', '#a5903e', '#6f7f38', '#9a6a30'].map(lin); for (q = 0; q < 8; q++) { var a = q / 8 * 6.283, bx = wx + Math.cos(a) * 0.44, bz = cz + Math.sin(a) * 0.44; B.as('timber').rod(bx, 0.36, bz, wx - Math.cos(a) * 0.05, 2.46, cz - Math.sin(a) * 0.05, 0.013, 0.009, '#c2a672', 5); for (k = 0; k < (fine ? 7 : 3); k++) { var u = 0.08 + 0.78 * (k + r()) / (fine ? 7 : 3); CW.card(bx + (wx - bx) * u, 0.4 + 2.05 * u, bz + (cz - bz) * u, Math.cos(a), 0.4, Math.sin(a), 0.20 + 0.14 * r(), tone(vine[(r() * 4) | 0], 0.8 + 0.4 * r()), k % 2 ? 'ivy' : 'broad', r, false, 0.8); } } B.as('cloth').turn([[0.07, 0], [0.075, 0.03], [0.06, 0.06]], wx, 2.26, cz, '#b59a6a', 8).as(); }
    });
    var crowns = CW.mesh(windLeaves(0.012, 0.03)); crowns.castShadow = true; crowns.receiveShadow = true; ctx.scene.add(crowns); V.crowns = crowns;
    // water butts outside the kitchen wall
    [[-11.8, -4.4], [11.8, 2.6]].forEach(function (p) { K.barrel(B, p[0], p[1], 0.42, 1.02, '#3b5a47', 1); });
    // the signal hut: whitewashed stone, slate roof, door to the lawn, a barometer by the door
    var hz = (HUT[2] + HUT[3]) / 2, HF = K.faces(B, HUT[0], HUT[1], HUT[2], HUT[3]), HW = '#efece4', hd = HUT[3] - HUT[2]; B.as('stone').bar(HUT[0] - 0.05, 0, HUT[2] - 0.05, HUT[1] + 0.05, 0.28, HUT[3] + 0.05, '#8f8a7e');
    B.as('render'); [0, 2, 3].forEach(function (f) { B.as('render'); HF[f].wall(0, 0.28, HF[f].len, 2.5, [], 0.1, HW); }); var f1 = HF[1], du = HUT[3] - (hz + 0.3), wu = HUT[3] - (hz - 0.75); B.as('render'); f1.wall(0, 0.0, hd, 2.5, [[du - 0.45, 0.06, du + 0.45, 2.06], [wu - 0.35, 1.24, wu + 0.35, 1.94]], 0.16, HW);
    K.roof(B, HUT[0] - 0.24, HUT[2] - 0.30, HUT[1] + 0.24, HUT[3] + 0.30, 2.5, 0.92, 'x', { color: '#5a646f', color2: '#525c66', board: '#e8e4da', gable: { color: HW, surf: 'render', x0: HUT[0], x1: HUT[1], z0: HUT[2], z1: HUT[3] } }); B.as();
    f1.door(du - 0.45, 0.06, 0.90, 2.0, '#2f5d7a', { planks: 1 }); f1.window(wu - 0.35, 1.24, 0.70, 0.70, { lit: 0.75, seed: 0.37 }); B.as('stone'); f1.box(du - 0.62, 0, du + 0.62, 0.07, 0, 0.42, '#a39c8d'); B.as();
    var bu = HUT[3] - (hz + 1.0), bp = f1.at(bu, 1.5, 0.03); B.as('timber').disc(bp[0], 1.5, bp[2], 1, 0, 0, 0.19, 0.05, '#6b4526', 22).as('metal').disc(bp[0] + 0.03, 1.5, bp[2], 1, 0, 0, 0.165, 0.03, '#c49a3c', 22).as('paint').disc(bp[0] + 0.045, 1.5, bp[2], 1, 0, 0, 0.135, 0.02, '#f4efe0', 22).box(bp[0] + 0.058, 1.54, bp[2] + 0.02, 0.006, 0.12, 0.012, '#1d1d1d', 0, 0).as();
    K.chimney(B, (HUT[0] + HUT[1]) / 2 - 0.9, hz, 2.9, 4.1, 0.5, 0.45, '#a5603f', 1);
    // the flagstaff: a stepped granite plinth, a white mast with a yard and its rigging, pegs for the pennant lines
    B.as('ashlar').turn([[0, 0], [STAFF.r + 0.06, 0], [STAFF.r + 0.06, 0.28], [STAFF.r + 0.02, 0.31], [STAFF.r - 0.06, 0.31], [STAFF.r - 0.06, 0.58], [STAFF.r - 0.11, 0.62], [0, 0.62]], STAFF.x, 0, STAFF.z, '#a39d8f', fine ? 32 : 14);
    B.as('metal').turn([[0, 0.6], [0.24, 0.6], [0.24, 0.65], [0.15, 0.68], [0.14, 0.92], [0.115, 0.94]], STAFF.x, 0, STAFF.z, '#3b3f42', 14).as('paint').turn([[0.108, 0.64], [0.10, 4], [0.082, ARM - 0.12], [0.10, ARM - 0.10], [0.10, ARM + 0.12], [0.075, ARM + 0.14], [0.055, MAST], [0, MAST]], STAFF.x, 0, STAFF.z, '#f1eee5', fine ? 14 : 8).as('metal').turn([[0.09, 0], [0.11, 0.02], [0.05, 0.05], [0.12, 0.12], [0.135, 0.20], [0.10, 0.28], [0, 0.33]], STAFF.x, MAST - 0.03, STAFF.z, '#d9b040', 14);
    B.as('paint').rod(STAFF.x - 1.65, ARM, STAFF.z, STAFF.x, ARM, STAFF.z, 0.032, 0.055, '#f1eee5', 8).rod(STAFF.x, ARM, STAFF.z, STAFF.x + 1.65, ARM, STAFF.z, 0.055, 0.032, '#f1eee5', 8).as('metal'); [-1, 1].forEach(function (s) { B.rod(STAFF.x + s * 1.5, ARM + 0.03, STAFF.z, STAFF.x + s * 0.05, ARM + 1.15, STAFF.z, 0.007, 0.007, '#55585a', 4).ball(STAFF.x + s * 1.65, ARM, STAFF.z, 0.05, 0.05, 0.05, '#d9b040', 7); });
    B.as('cloth').rod(STAFF.x + 0.12, 1.25, STAFF.z + 0.03, STAFF.x + 0.075, MAST - 0.12, STAFF.z + 0.02, 0.006, 0.006, '#d8d2c4', 4).rod(STAFF.x + 0.12, 1.25, STAFF.z - 0.03, STAFF.x + 0.075, MAST - 0.12, STAFF.z - 0.02, 0.006, 0.006, '#d8d2c4', 4).as('metal').box(STAFF.x + 0.125, 1.25, STAFF.z, 0.05, 0.2, 0.03, '#77797a').as();
    PEGS.forEach(function (p) { B.as('timber').turn([[0, 0], [0.036, 0], [0.042, 0.2], [0.05, 0.22], [0.05, 0.27], [0, 0.285]], p[0], 0, p[1], '#7d6242', 8).as(); });
    V.flag = flag(ctx); V.pennants = pennants(ctx);
    // the Lookout: chestnut posts with two rails and wire netting along the cliff, a lifebuoy, a telescope
    var F = fencePath(), at = [], acc = 0; for (k = 0; k < F.length; k++) { if (k) acc += Math.hypot(F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1]); if (k === 0 || acc >= 1.55 || k === F.length - 1) { at.push(F[k]); acc = 0; } }
    B.as('timber'); at.forEach(function (p, i) { B.turn([[0, 0], [0.062, 0], [0.056, 1.14], [0.03, 1.22], [0, 1.23]], p[0], 0, p[1], tone('#8a795f', 0.85 + 0.3 * ((i * 7) % 5) / 5), fine ? 9 : 5); });
    for (k = 1; k < at.length; k++) { var A = at[k - 1], C = at[k], c = tone('#93826a', 0.85 + 0.3 * ((k * 3) % 5) / 5); B.rod(A[0], 1.10, A[1], C[0], 1.10 + (k % 2 ? 0.012 : -0.012), C[1], 0.036, 0.034, c, fine ? 7 : 4); if (fine) B.rod(A[0], 0.56, A[1], C[0], 0.56, C[1], 0.028, 0.028, c, 6); } B.as();
    fenceNet(ctx, F);
    B.as('paint').box(-3.0, 0.86, -38.82, 0.92, 0.92, 0.035, '#eceae2'); [-0.4, 0.4].forEach(function (d) { B.as('timber').box(-3.0 + d, 0.62, -38.85, 0.08, 1.32, 0.05, '#7d6a50'); }); B.as('paint'); for (k = 0; k < 8; k++) { var pc = new THREE.TorusGeometry(0.31, 0.082, fine ? 10 : 6, fine ? 7 : 3, Math.PI / 4 * (k % 2 ? 0.62 : 1.38)); pc.scale(1, 1, 0.72); pc.rotateZ((k >> 1) * Math.PI / 2 + (k % 2 ? Math.PI / 4 * 1.38 : 0)); B.add(pc, k % 2 ? '#f2f0ea' : '#d2402e', -3.0, 0.86, -38.74); }
    if (fine) { var rope = [], ra2; for (k = 0; k <= 16; k++) { ra2 = k / 16 * 6.2832; rope.push([-3.0 + Math.cos(ra2) * (0.405 + 0.02 * Math.cos(ra2 * 4)), 0.86 + Math.sin(ra2) * (0.405 + 0.02 * Math.cos(ra2 * 4)), -38.72]); } B.as('cloth').pipe(rope, 0.011, '#d9cfae', 5); } B.as();
    B.as('metal').turn([[0, 0], [0.19, 0], [0.19, 0.04], [0.12, 0.09], [0.07, 0.16], [0.06, 0.88], [0.09, 0.92], [0.09, 0.97], [0.05, 1.0], [0, 1.0]], SCOPE.x, 0, SCOPE.z, '#4a5a56', fine ? 18 : 9).box(SCOPE.x, 1.05, SCOPE.z, 0.045, 0.16, 0.10, '#4a5a56'); [[-1, 0.045], [1, 0.045]].forEach(function (e) { var ex = SCOPE.x + e[0] * 0.062; B.rod(ex, 1.13, SCOPE.z + 0.22, ex, 1.24, SCOPE.z - 0.22, 0.040, 0.056, '#8c6a2e', fine ? 14 : 7).rod(ex, 1.235, SCOPE.z - 0.20, ex, 1.262, SCOPE.z - 0.30, 0.066, 0.068, '#5a4a26', fine ? 14 : 7).rod(ex, 1.13, SCOPE.z + 0.22, ex, 1.12, SCOPE.z + 0.27, 0.03, 0.036, '#1f2020', 10); }); B.box(SCOPE.x, 1.19, SCOPE.z, 0.15, 0.05, 0.12, '#4a5a56').as();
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
  // cloth that hangs from a line along z and billows with the wind: a sheet, a shirt and a striped towel (kind 0, 1, 2)
  function cloth(ctx, z0, z1, color, kind) {
    var fine = WR.fine, nu = fine ? 12 : 7, nv = fine ? 9 : 5, g = new THREE.PlaneGeometry(1, 1, nu, nv), c = canvasOf(128, 128, function (x, w, h) {
      if (kind === 1) { x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(34, 0); x.lineTo(52, 0); x.quadraticCurveTo(64, 12, 76, 0); x.lineTo(94, 0); x.lineTo(128, 46); x.lineTo(108, 62); x.lineTo(98, 48); x.lineTo(98, 128); x.lineTo(30, 128); x.lineTo(30, 48); x.lineTo(20, 62); x.lineTo(0, 46); x.closePath(); x.fill(); x.strokeStyle = 'rgba(30,50,80,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(64, 8); x.lineTo(64, 128); x.stroke(); x.fillStyle = 'rgba(255,255,255,.9)'; for (var b = 0; b < 6; b++) { x.beginPath(); x.arc(67, 20 + b * 19, 1.8, 0, 7); x.fill(); } x.strokeRect(74, 44, 15, 16); x.beginPath(); x.moveTo(30, 48); x.lineTo(34, 18); x.moveTo(98, 48); x.lineTo(94, 18); x.stroke(); }
      else { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); if (kind === 2) { x.fillStyle = '#b8553c'; [[10, 5], [18, 2], [104, 2], [109, 5]].forEach(function (s) { x.fillRect(0, s[0], w, s[1]); }); } x.strokeStyle = 'rgba(60,50,40,.22)'; x.lineWidth = 1; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = 'rgba(60,50,40,.022)'; for (var k = 1; k < 4; k++) { x.fillRect(k * w / 4 - 1, 0, 2, h); x.fillRect(0, k * h / 4 - 1, w, 2); } }
    });
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, color: ctx.lin(color), side: THREE.DoubleSide, alphaTest: 0.5 }));
    g.attributes.position.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; ctx.scene.add(m);
    return { m: m, g: g, nu: nu, nv: nv, z0: z0, z1: z1, H: 0.8 + (z1 - z0) * 0.15, ph: z0 * 3.1 };
  }
  function clothStep(C, wxv, gv, t) {
    var P = C.g.attributes.position, k = 0, x0 = LINE[0][0], sw = Math.atan(gv * 1.6 * wxv) * 0.95;
    for (var j = 0; j <= C.nv; j++) for (var i = 0; i <= C.nu; i++, k++) { var u = i / C.nu, v = j / C.nv, fl = (Math.sin(u * 5.5 - t * (5 + 7 * gv) + C.ph) + 0.5 * Math.sin(u * 11 + v * 4 - t * (7 + 8 * gv))) * (0.02 + 0.06 * gv) * v, a = sw * (0.75 + 0.4 * v);
      P.setXYZ(k, x0 + Math.sin(a) * v * C.H + fl, 1.97 - Math.cos(a) * v * C.H + Math.abs(fl) * 0.3 - 0.018 * Math.sin(u * 6.283) * Math.sin(u * 6.283) * (1 - v), C.z0 + u * (C.z1 - C.z0)); }
    P.needsUpdate = true; C.g.computeVertexNormals();
  }
  function sock(ctx, x, y, z) {
    var fine = WR.fine, sg = fine ? 18 : 10, n = fine ? 15 : 5, g = new THREE.CylinderGeometry(0.22, 0.1, 1.3, sg, n, true); g.rotateZ(Math.PI / 2); g.translate(0.7, 0, 0);
    var P = g.attributes.position, cols = [], i, w = ctx.lin('#f4f2ec'), rd = ctx.lin('#e0562e'), c = new THREE.Color();
    for (i = 0; i < P.count; i++) { var u = Math.max(0, Math.min(0.999, (P.getX(i) - 0.05) / 1.3)); c.copy(Math.floor(u * 5 + 0.001) % 2 ? w : rd).multiplyScalar(0.86 + 0.14 * Math.cos(Math.atan2(P.getZ(i), P.getY(i)) * 6)); cols.push(c.r, c.g, c.b); P.setY(i, P.getY(i) * (1 - 0.12 * Math.sin(u * 15.7) * Math.sin(u * 15.7)) - 0.16 * u * u); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    var grp = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); grp.add(m);
    var b = new WR.Builder().as('metal'), t = new THREE.TorusGeometry(0.225, 0.014, 6, fine ? 24 : 12); t.rotateY(Math.PI / 2); b.add(t, '#2a2a2a', 0.05, 0, 0); b.rod(0, 0, 0, 0.05, 0.22, 0, 0.009, 0.009, '#2a2a2a', 5).rod(0, 0, 0, 0.05, -0.22, 0, 0.009, 0.009, '#2a2a2a', 5).ball(0, 0, 0, 0.035, 0.05, 0.035, '#2a2a2a', 8); grp.add(b.mesh());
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
  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), YAX = new THREE.Vector3(0, 1, 0);
  /* Gulls wheeling along the cliffs: one small mesh for all of them, its corners moved every frame. GT3 is one bird, as
     points [forward, sideways, up, how far along the wing 0..1] in triangles, with a colour for each triangle. */
  var GULLS = [[-24, -8, 9, 5, .21, 0], [21, -30, 13, 8, -.17, 2], [0, -54, 17, 2, .13, 4], [-14, -46, 8, 11, -.25, 1], [30, 5, 15, 3, .15, 3]], GP = [], GC = [];
  function gullBird() {
    if (GP.length) return; var W = '#f7f6f1', GR = '#aab3ba', BK = '#26282b', BE = '#e2a63a', prof = [[0.46, 0.004], [0.40, 0.028], [0.33, 0.052], [0.24, 0.056], [0.12, 0.086], [-0.02, 0.088], [-0.18, 0.056], [-0.30, 0.026]], k, i, n = WR.fine ? 8 : 5;
    function tri(a, b, c, col) { GP.push(a, b, c); GC.push(col); }
    function ring(p, i2) { var a = i2 / n * 6.2832; return [p[0], Math.cos(a) * p[1], Math.sin(a) * p[1] * 0.86 + (p[0] > 0.22 ? 0.02 : 0), 0]; }
    for (k = 0; k < prof.length - 1; k++) for (i = 0; i < n; i++) { var c = k === 0 ? BE : Math.sin((i + 0.5) / n * 6.2832) > 0.3 && k > 3 ? GR : W; tri(ring(prof[k], i), ring(prof[k + 1], i), ring(prof[k + 1], i + 1), c); if (k) tri(ring(prof[k], i), ring(prof[k + 1], i + 1), ring(prof[k], i + 1), c); }
    tri([-0.24, 0, 0.005, 0], [-0.47, 0.09, 0.0, 0], [-0.47, -0.09, 0.0, 0], W);
    // a wing: narrow and swept, grey on top with a black tip
    [1, -1].forEach(function (s) { var E = [[0.17, -0.07, 0.05], [0.21, -0.02, 0.26], [0.20, -0.02, 0.48], [0.10, -0.08, 0.72], [-0.03, -0.14, 0.92], [-0.16, -0.17, 1.06]]; for (k = 0; k < 5; k++) { var a = E[k], b = E[k + 1], u0 = (a[2] - 0.05) / 1.01, u1 = (b[2] - 0.05) / 1.01, p = [a[0], s * a[2], 0.03, u0], q = [b[0], s * b[2], 0.03, u1], q2 = [b[1], s * b[2], 0.02, u1], p2 = [a[1], s * a[2], 0.02, u0], c2 = k > 3 ? BK : k > 2 ? '#7f888f' : GR; tri(p, q, q2, c2); tri(p, q2, p2, k > 3 ? BK : k > 2 ? '#7f888f' : k ? '#c3c9cc' : GR); } });
  }
  function gulls(ctx) {
    gullBird(); var n = GULLS.length * GP.length, col = [], i, q; for (i = 0; i < GULLS.length; i++) GC.forEach(function (c) { var l = ctx.lin(c); for (q = 0; q < 3; q++) col.push(l.r, l.g, l.b); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; ctx.scene.add(m);
    return { g: g };
  }
  function gullStep(Gl, t) {
    var P = Gl.g.attributes.position.array, o = 0, i, k;
    for (i = 0; i < GULLS.length; i++) {
      var G = GULLS[i], a = t * G[4] + G[5], cx = G[0] + Math.cos(a) * G[2], cz = G[1] + Math.sin(a) * G[2], cy = G[3] + Math.sin(t * 0.31 + i) * 1.6, dir = Math.sign(G[4]);
      var fx = -Math.sin(a) * dir, fz = Math.cos(a) * dir, rx = -fz, rz = fx, bank = 0.35 * dir, cb = Math.cos(bank), sb = Math.sin(bank), flap = Math.sin(t * 0.5 + i * 2.1) > 0.55 ? Math.sin(t * 7.5 + i) : 0.15;
      for (k = 0; k < GP.length; k++) { var p = GP[k], w = p[3], up = p[2] + (0.30 * Math.sin(Math.min(1, w * 1.25) * 1.9) + 0.06 * w) * (0.55 + 0.45 * flap) + (w > 0.45 ? (w - 0.45) * 0.42 * (flap - 0.35) : 0), rr = p[1]; P[o++] = cx + fx * p[0] + rx * (rr * cb + up * sb); P[o++] = cy + up * cb - rr * sb; P[o++] = cz + fz * p[0] + rz * (rr * cb + up * sb); }
    }
    Gl.g.attributes.position.needsUpdate = true; Gl.g.computeVertexNormals();
  }
  // a hurdle: hazel stakes with split rods woven in and out between them, 2 m long and 1.1 m tall, along x
  function hurdleBuilder() {
    var b = new WR.Builder().as('timber'), fine = WR.fine, tone = WR.kit.tone, k, row, r = WR.rng(77), nr = fine ? 14 : 8;
    for (k = 0; k < 7; k++) { var x = -0.96 + k * 0.32; b.turn([[0, 0], [0.012, 0], [0.028, 0.07], [0.026, 1.16 + 0.05 * (k % 3)], [0.016, 1.19 + 0.05 * (k % 3)], [0, 1.2 + 0.05 * (k % 3)]], x, 0, 0, k % 2 ? '#7a6044' : '#6b5238', fine ? 8 : 5); }
    for (row = 0; row < nr; row++) { var y = 0.12 + row * 1.02 / nr, P = [], c = tone(['#a8875a', '#8f7148', '#b59564', '#7f6340'][row % 4], 0.85 + 0.3 * r()), wd = 0.44 / nr;
      if (fine) { for (k = 0; k <= 12; k++) P.push([-1.02 + k * 0.17, y + (r() - 0.5) * 0.012, (k % 2 ? 0 : (k / 2 + row) % 2 ? 1 : -1) * 0.040]); var g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), 18, wd, 5); b.geo(g, tmpM.identity(), c, 0, false, 0); g.dispose(); }
      else for (k = 0; k < 6; k++) b.box(-0.8 + k * 0.32, y + 0.03, ((k + row) % 2 ? 1 : -1) * 0.024, 0.36, 0.09, 0.03, c); }
    return b;
  }
  function hurdleDraw() {
    var M = V.hurdles; if (!M) return;
    for (var k = 0; k < HS.length; k++) { var h = HS[k], u = Math.min(1, h.t / 0.35), e = u >= 1 ? 1 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
      tmpQ.setFromAxisAngle(YAX, -A4[h.a]); tmpS.set(1, Math.max(0.05, e), 1); tmpP.set(h.x, 0, h.z); tmpM.compose(tmpP, tmpQ, tmpS); M.setMatrixAt(k, tmpM); }
    M.count = HS.length; M.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the light: day, gold after the Signal Lawn, dusk once the Lookout is clear ---------- */
  function stars(g, w, h, rnd) { for (var i = 0; i < 220; i++) { var y = Math.pow(rnd(), 1.4) * h * 0.36, a = (0.25 + rnd() * 0.75) * (1 - y / (h * 0.4)); g.fillStyle = 'rgba(255,250,235,' + a.toFixed(2) + ')'; g.fillRect(rnd() * w, y, rnd() < .1 ? 2 : 1, rnd() < .1 ? 2 : 1); } }
  var LOOKS = {
    day: { exposure: 1.0, sun: { pos: [-42, 36, 14], color: '#fff0d8', intensity: 1.05 }, hemi: { sky: '#cfe2f4', ground: '#8c8a66', intensity: 0.66 }, fog: { color: '#d3dfe6' },
      sky: { stops: [[0, '#2a62ad'], [0.22, '#4785c6'], [0.38, '#86b4df'], [0.47, '#bcd3e6'], [0.5, '#d3dfe6'], [1, '#d3dfe6']], clouds: 9, cloud: 'rgba(255,255,255,.5)', sunY: 0.3, glowR: 240, seed: 41,
        glow: [[0, 'rgba(255,250,232,.95)'], [0.06, 'rgba(255,246,220,.6)'], [0.3, 'rgba(255,236,200,.16)'], [1, 'rgba(255,236,200,0)']] } },
    golden: { exposure: 0.98, sun: { pos: [-60, 16, 2], color: '#ffc585', intensity: 1.15 }, hemi: { sky: '#e6cdb2', ground: '#8a7458', intensity: 0.56 }, fog: { color: '#efcba4' },
      sky: { stops: [[0, '#38599a'], [0.24, '#6b84b8'], [0.38, '#c4a8a4'], [0.46, '#efc49c'], [0.5, '#efcba4'], [1, '#efcba4']], clouds: 8, cloud: 'rgba(255,232,204,.5)', sunY: 0.42, glowR: 300, seed: 43,
        glow: [[0, 'rgba(255,240,200,.95)'], [0.07, 'rgba(255,214,150,.7)'], [0.35, 'rgba(255,190,120,.25)'], [1, 'rgba(255,190,120,0)']] } },
    dusk: { exposure: 0.92, sun: { pos: [-70, 6, 4], color: '#ff9a6a', intensity: 0.55 }, hemi: { sky: '#7d7aa8', ground: '#4a3d30', intensity: 0.52 }, fog: { color: '#9a88a2' },
      sky: { stops: [[0, '#151a42'], [0.22, '#2e3470'], [0.36, '#6e5488'], [0.44, '#d07c6c'], [0.485, '#f0a26a'], [0.5, '#9a88a2'], [1, '#9a88a2']], clouds: 6, cloud: 'rgba(230,170,170,.35)', sunY: 0.47, glowR: 330, seed: 47,
        glow: [[0, 'rgba(255,214,160,.95)'], [0.08, 'rgba(255,160,110,.7)'], [0.4, 'rgba(230,120,100,.22)'], [1, 'rgba(230,120,100,0)']], paint: stars } }
  };
  var SUN_AT = [0, 0, -12];
  function lookName(st) { return st.done[LOOKOUT] ? 'dusk' : st.done[SIGNAL] ? 'golden' : 'day'; }
  function azOf(pos) { var sx = pos[0] - SUN_AT[0], sz = pos[2] - SUN_AT[2], l = Math.hypot(sx, pos[1], sz), a = Math.atan2(sz / l, -sx / l) / (Math.PI * 2); return a < 0 ? a + 1 : a; }
  function lookNow(ctx, name) {
    var L = LOOKS[name]; V.look = name;
    ctx.setLook({ exposure: L.exposure, sun: { pos: L.sun.pos, at: SUN_AT, color: L.sun.color, intensity: L.sun.intensity }, hemi: L.hemi, fog: L.fog, sky: L.sky });
  }
  // a slow change of light: colours ease over `secs`, the new sky fades in over the old, the sun moves in four steps
  var SKYU = ['uZenC', 'uHorC', 'uSunC', 'uClC', 'uCl'];
  function lookTo(ctx, name, secs) {
    var L = LOOKS[name], w = ctx.world, sky = w.sky, lin = WR.lin;
    var S = WR.surf, U2 = S.U, tex = ctx.kit.skyTexture(azOf(L.sun.pos), Object.assign({}, L.sky, { clouds: 0 }));   // (the sky's material adds the clouds)
    if (!V.fader) { V.fader = new THREE.Mesh(sky.geometry, S.sky(new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false, transparent: true, opacity: 0 }))); V.fader.renderOrder = -9; ctx.scene.add(V.fader); }
    if (V.fader.material.map && V.fader.material.map !== sky.material.map) V.fader.material.map.dispose();
    V.fader.material.map = tex; V.fader.material.opacity = 0; V.fader.material.needsUpdate = true; V.fader.visible = true;
    V.tr = { t: 0, T: secs, name: name, tex: tex, step: 0, sunP0: w.sun.position.toArray(), sunP1: L.sun.pos,
      a: { sc: w.sun.color.clone(), si: w.sun.intensity, hs: w.hemi.color.clone(), hg: w.hemi.groundColor.clone(), hi: w.hemi.intensity, fc: ctx.scene.fog.color.clone(), ex: ctx.renderer.toneMappingExposure },
      b: { sc: lin(L.sun.color), si: L.sun.intensity, hs: lin(L.hemi.sky), hg: lin(L.hemi.ground), hi: L.hemi.intensity, fc: lin(L.fog.color), ex: L.exposure } };
    // the sky's colours as the sea, glass and clouds show them: read what the new light would set, then put the old ones back
    var was = SKYU.map(function (n) { return U2[n].value.clone(); }); S.look(L, null, lin); V.tr.sky = SKYU.map(function (n, i) { var to = U2[n].value.clone(); U2[n].value.copy(was[i]); return [n, was[i], to]; });
  }
  function lookStep(dt, ctx) {
    var T = V.tr; if (!T) return; T.t += dt; var u = Math.min(1, T.t / T.T), e = u * u * (3 - 2 * u), w = ctx.world, a = T.a, b = T.b;
    w.sun.color.lerpColors(a.sc, b.sc, e); w.sun.intensity = a.si + (b.si - a.si) * e; w.hemi.color.lerpColors(a.hs, b.hs, e); w.hemi.groundColor.lerpColors(a.hg, b.hg, e); w.hemi.intensity = a.hi + (b.hi - a.hi) * e;
    ctx.scene.fog.color.lerpColors(a.fc, b.fc, e); ctx.renderer.toneMappingExposure = a.ex + (b.ex - a.ex) * e; V.fader.material.opacity = e;
    var st = Math.floor(u * 4); if (st > T.step) { T.step = st; var p = T.sunP0.map(function (v, i) { return v + (T.sunP1[i] - v) * Math.min(1, st / 4); }); ctx.setLook({ sun: { pos: p, at: SUN_AT } }); }
    T.sky.forEach(function (q) { var v = WR.surf.U[q[0]].value; v.copy(q[1]).lerp(q[2], e); });
    if (u >= 1) { var L = LOOKS[T.name]; V.fader.material.map = null; V.fader.visible = false; ctx.setLook({ sun: { pos: L.sun.pos, at: SUN_AT, color: L.sun.color, intensity: L.sun.intensity }, sky: Object.assign({ map: T.tex }, L.sky) }); V.look = T.name; V.tr = null; }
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
    introDo: function (touch, pad) { return pad ? 'Hold {k} to drag the leaves. Now and then the wind lends a hand.' : touch ? 'Hold Rake to drag the leaves. Now and then the wind lends a hand.' : 'Hold the left mouse button to rake. Now and then the wind lends a hand.'; },
    card: { color: '#2f6f8f' },
    grid: { x0: -16, z0: -44, w: 128, h: 236 },
    grounds: [
      { id: 'cobble', surf: 'cobble', friction: 4.6, map: '#a9a69c' },
      { id: 'gravel', surf: 'gravel', friction: 6.0, map: '#d6c8a4' },
      { id: 'turf', surf: 'turf', friction: 7.5, map: '#8fa65c' },
      { id: 'pave', surf: 'pave', friction: 3.2, map: '#c9c2b0' }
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
    wallStyle: { surf: 'rubble', color: '#9b968b', cap: null, piers: false, foot: false },
    dress: { grass: false, creepers: false }, arches: false,   // the point grows its own grass, which bends with the gusts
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
        bought: function (ctx, lv) { if (lv === 1) ctx.say(ctx.T(ctx.pad ? '{rt} sets a hurdle down where you look; {lt} picks it up. Leaves pile up against them.' : ctx.touch ? 'Tap Set to put a hurdle down where you look; Lift picks it up. Leaves pile up against them.' : 'Click to set a hurdle down where you look; right-click lifts it. Leaves pile up against them.', ctx.pad), 12); else ctx.toast(ctx.T('You can set {n} hurdles now', { n: HMAX[lv] })); } },
      { id: 'glass', name: 'Barometer', text: 'Shows on your HUD when the next gust is due', costs: [45], show: function (st, isOpen) { return isOpen(KITCHEN); },
        bought: function (ctx) { ctx.toast(ctx.T('The barometer shows when the next gust is due')); } }
    ],
    shedShows: function (u, st, isOpen) { if (u.id === 'blower') return isOpen(KITCHEN); return null; },
    tools: [{
      id: 'hurdle', name: 'Hurdles', verb: 'Set', upgrade: 'hurdles', altName: 'Lift', altText: 'Hurdle: lift the one you look at', locked: 'Buy hurdles in the shed first',
      icon: '<path d="' + HICON + '" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
      model: function (kit, vm) {
        var grp = new THREE.Group(), hb = hurdleBuilder(), m = hb.mesh(); m.scale.setScalar(0.24); m.position.set(0.06, -0.2, 0); m.rotation.set(0.08, -0.8, 0.05); grp.add(m);
        var f = kit.fist(1), arm = kit.arm(0.45); arm.position.set(0, 0.010, 0.112); f.add(arm); f.position.set(0.0, 0.07, 0.02); f.rotation.set(0.4, 0, 0); grp.add(f);
        grp.position.set(0.3, -0.35, -0.62); return grp;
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
        if (HS.length >= max) { ctx.say(ctx.T(ctx.pad ? 'All your hurdles are out: {lt} picks one up' : ctx.touch ? 'All your hurdles are out: tap Lift to pick one up' : 'All your hurdles are out: right-click one to lift it', ctx.pad), 3); ctx.Audio.no(); return null; }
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
      GW = WR.GW; GH = WR.GH; NC = GW * GH;
      coast(); drawHeath(ctx); drawCliffs(ctx, B); drawWalls(B); drawLighthouse(ctx, B, glow); drawGarden(ctx, B, glow); drawHeathThings(ctx, B);
      drawSea(ctx);
      // hurdles (up to eight, one draw call) and the see-through one that shows where the next would go
      var hb = hurdleBuilder(), hm = hb.mesh(); V.hurdleGeo = hm.geometry;
      var IM = new THREE.InstancedMesh(V.hurdleGeo, WR.surf.skin(), 8); IM.count = 0; IM.castShadow = IM.receiveShadow = true; IM.frustumCulled = false; ctx.scene.add(IM); V.hurdles = IM;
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
      // a part of a damaged save that is missing or of the wrong kind starts again (saveHurdles' list is checked where it is read)
      if (!(typeof s.wk === 'number' && s.wk >= 0)) s.wk = 0; if (!(typeof s.wt === 'number' && s.wt >= 0)) s.wt = 0; if (typeof s.lk !== 'number') s.lk = -1;
      if (!s.said || typeof s.said !== 'object') s.said = {}; if (!Array.isArray(s.hs)) s.hs = [];
      if (st.unlocked[LOOKOUT] && !(s.lk >= 0)) s.lk = s.wk;
      if (!s.wc || ['k', 'c', 'b', 'h', 'f', 'S', 'd'].some(function (part) { return typeof s.wc[part] !== 'number'; })) s.wc = makeCycle(s.wk, regime(st), s.lk);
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
      // the sea's chop runs with the wind, and whitens in a gust
      SW.uSwG.value = gv; SW.uSwO.value.x -= dt * 0.012 * (0.5 + gv) * wx; SW.uSwO.value.y -= dt * 0.012 * (0.5 + gv) * wz; SW.uSwS.value.x -= dt * 0.0034 * wx; SW.uSwS.value.y -= dt * 0.0034 * wz;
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
      if (st.up.hurdles && !(s.said && s.said.hset) && !st.done[ctx.area] && (ctx.area === SIGNAL || ctx.area === LOOKOUT)) return ctx.T(ctx.pad ? 'Pick the hurdles from the tool bar, then {rt} sets one down where you look' : ctx.touch ? 'Tap the hurdles, then Set to put one down where you look' : 'Pick the hurdles from the tool bar, then click to set one where you look', ctx.pad);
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
    'Hold {k} to drag the leaves. Now and then the wind lends a hand.': 'Mantén {k} para arrastrar las hojas. De vez en cuando el viento te echa una mano.',
    '{rt} sets a hurdle down where you look; {lt} picks it up. Leaves pile up against them.': '{rt} pone una valla donde miras; {lt} la quita. Las hojas se amontonan contra ellas.',
    'All your hurdles are out: {lt} picks one up': 'Todas tus vallas están puestas: {lt} quita una',
    'Pick the hurdles from the tool bar, then {rt} sets one down where you look': 'Elige las vallas en la barra de herramientas y {rt} pone una donde miras',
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
