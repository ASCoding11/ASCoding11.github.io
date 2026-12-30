/*
 * What you bump into in the city (RP.Collide): feeds the tiles to RP.W (world.js).
 *   the ground     City.floor: road, kerbs, lots, lakes to wade, the river bed · the roofs: the height picture (City.height)
 *   the walls      a thin box for each wall of the tiles near the player (230 m), put in a few at a time and taken out again; parapets
 *                  included, so a roof has an edge to hide behind. Further off, shots and sight lines stop at the height picture
 *   the bridges    a sloping box for each stretch of deck, with its rails, there from the start
 * RP.Collide.ready(x, z): the walls round a place are in (wait for it before you put anybody there).
 */
(function () {
  'use strict';
  var C = RP.City, W = RP.W, K = RP.Collide = { n: 0 }, NEAR = 230, FAR = 330, jobs = [], free = [], gone = [];

  function base(x, z) { return C.floor(x, z); }
  function roof(x, z) { var h = C.height(x, z); return h > 0.3 ? h : -99; }   // (0 is no roof at all: over the river it was a floor to walk on)
  function fine(x, z) { var t = C.at(x, z); return !!(t && t.near); }
  var MAT = ['stone', 'stone', 'stone', 'stone', 'dirt', 'stone', 'stone', 'stone', 'dirt', 'wood', 'stone', 'dirt', 'dirt', 'stone', 'water', 'water', 'stone', 'wood'];
  function mat(x, z) { var k = C.kind(x, z); return k < 18 ? MAT[k] : k === 255 ? 'water' : 'stone'; }
  var GLASS = {};   // styles that are glass from top to bottom

  // ------------------------------------------------------------------ walls
  // (the street is on the (dz, -dx) side of a wall's direction. The box is turned so that its -z side faces it)
  function walls(t, job, end) {
    var I = job.I || (job.I = new Int16Array(t.wallBuf)), U = job.U || (job.U = new Uint16Array(t.wallBuf)), B = job.B || (job.B = new Uint8Array(t.wallBuf)), ox = t.x0 + 128, oz = t.z0 + 128, n = I.length / 16;
    for (; job.i < n; job.i++) {
      if ((job.i & 31) === 31 && performance.now() > end) return false;
      var o = job.i * 16, e = job.i * 32, x0 = I[o] / 64, z0 = I[o + 1] / 64, dx = I[o + 2] / 64 - x0, dz = I[o + 3] / 64 - z0, L = Math.sqrt(dx * dx + dz * dz); if (L < 0.06) continue;
      var y0 = U[o + 4] / 64, y1 = U[o + 5] / 64 + B[e + 28] / 10, low = y0 < 0.6; if (y1 - y0 < 0.3) continue;
      var nx = dz / L, nz = -dx / L, b = free.pop() || {};
      b.x = ox + x0 + dx / 2 - nx * 0.12; b.z = oz + z0 + dz / 2 - nz * 0.12; b.hx = L / 2; b.hz = 0.12; b.y0 = low ? -1 : y0; b.y1 = y1; b.yaw = Math.atan2(-nx, -nz); b.mat = GLASS[B[e + 16]] ? 'glass' : 'stone'; b.kind = 'building'; b.face = true;
      // (which end of the box is the wall's start: its +x runs (cos yaw, -sin yaw))
      var flip = Math.cos(b.yaw) * dx - Math.sin(b.yaw) * dz < 0, ends = B[e + 29]; b.ends = flip ? (ends & 1) << 1 | (ends & 2) >> 1 : ends & 3; b.cover = low && y1 > 1.7 && L > 0.9 && b.ends ? 'ends' : false; b._cv = null;
      job.b.push(W.addBox(b));
    }
    return true;
  }
  function add(t) { t.near = t.here = 0; t.boxes = []; jobs.push({ t: t, i: 0, b: t.boxes }); }
  function del(t) {
    if (!t.boxes) return; for (var i = 0; i < jobs.length; i++) if (jobs[i].t === t) { jobs.splice(i, 1); break; }
    if (t.near) C.tell('far', t);
    for (i = 0; i < t.boxes.length; i++) gone.push(t.boxes[i]); K.n -= t.near ? t.boxes.length : 0; t.boxes = null; t.near = t.here = 0;
  }
  // the walls of tiles left behind go a few at a time too
  function clear(ms) { for (var end = performance.now() + ms, b; gone.length; ) { W.drop(b = gone.pop()); if (free.length < 6000) free.push(b); if (!(gone.length & 31) && performance.now() > end) return; } }
  function work(ms) {
    var end = performance.now() + ms;
    while (jobs.length && performance.now() < end) {
      var j = jobs[0]; if (!j.tell) { if (!walls(j.t, j, end)) return; K.n += j.b.length; j.t.near = 1; j.tell = C.teller('near', j.t); continue; }
      // (then what stands in it, one list after the other: street furniture, shop fronts, yards. t.here: all of it is in)
      if (!j.tell()) continue; jobs.shift(); j.t.here = 1; if (W.nav && Math.abs(j.t.x0 + 128 - W.nav.x0 - 84) < 214 && Math.abs(j.t.z0 + 128 - W.nav.z0 - 84) < 214) W.navStale = true;
    }
  }

  // ------------------------------------------------------------------ bridges and viaducts
  // what is left of a parapet from s0 to s1 beside the gaps on that side of the deck
  function whole(gap, side, s0, s1) { var R = [[s0, s1]]; (gap || []).forEach(function (g) { if (g[0] !== side) return; var N = []; R.forEach(function (r) { if (g[2] <= r[0] || g[1] >= r[1]) return N.push(r); if (g[1] > r[0]) N.push([r[0], g[1]]); if (g[2] < r[1]) N.push([g[2], r[1]]); }); R = N; }); return R.filter(function (r) { return r[1] - r[0] > 0.3; }); }
  // a ramp: its edges lie where d.w says, so every box has its own width and its rails run from one edge point to the next
  function slip(d, e) {
    var R = RP.Roads, P = e.P, Y = e.Y, n = Y.length, i, j, C = [], turn = function (i) { var a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), x = P[b * 2] - P[a * 2], z = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    for (i = 0; i < n; i++) { var u = turn(i), w = R.span(d, e.S[i]); C.push([w[0], w[1]].map(function (o) { return [P[i * 2] - u[1] * o, P[i * 2 + 1] + u[0] * o]; })); }
    for (i = 0; i < n - 1; i++) {
      var A = C[i], B = C[i + 1], l = Math.hypot(P[i * 2 + 2] - P[i * 2], P[i * 2 + 3] - P[i * 2 + 1]); if (l < 0.05) continue; if (Math.hypot(A[0][0] - A[1][0], A[0][1] - A[1][1]) < 0.05 && Math.hypot(B[0][0] - B[1][0], B[0][1] - B[1][1]) < 0.05) continue;
      var ux = (P[i * 2 + 2] - P[i * 2]) / l, uz = (P[i * 2 + 3] - P[i * 2 + 1]) / l, al = [], of = [], lo = Math.min(Y[i], Y[i + 1]), g = (Y[i + 1] - Y[i]) / l; [A[0], A[1], B[0], B[1]].forEach(function (c) { var x = c[0] - P[i * 2], z = c[1] - P[i * 2 + 1]; al.push(x * ux + z * uz); of.push(-x * uz + z * ux); });
      var a0 = Math.min(al[0], al[1]), a1 = Math.max(al[2], al[3]), o0 = Math.min(of[0], of[2]), o1 = Math.max(of[1], of[3]), am = (a0 + a1) / 2, om = (o0 + o1) / 2, ya = Y[i] + g * a0, yb = Y[i] + g * a1;
      K.decks.push(W.addBox({ own: d.style, x: P[i * 2] + ux * am - uz * om, z: P[i * 2 + 1] + uz * am + ux * om, hx: (o1 - o0) / 2, hz: (a1 - a0) / 2, y0: lo < 3.2 ? -1 : lo - 1.1, y1: Math.max(ya, yb), ramp: [ya, yb], yaw: Math.atan2(ux, uz), mat: 'stone', deck: true, kind: 'deck' }));
      if (d.rail) for (j = 0; j < 2; j++) whole(d.gap, j ? 1 : -1, e.S[i], e.S[i + 1]).forEach(function (q) {
        var t0 = (q[0] - e.S[i]) / l, t1 = (q[1] - e.S[i]) / l, x0 = A[j][0] + (B[j][0] - A[j][0]) * t0, z0 = A[j][1] + (B[j][1] - A[j][1]) * t0, x1 = A[j][0] + (B[j][0] - A[j][0]) * t1, z1 = A[j][1] + (B[j][1] - A[j][1]) * t1, v = Y[i] + (Y[i + 1] - Y[i]) * t0, w = Y[i] + (Y[i + 1] - Y[i]) * t1, m = Math.hypot(x1 - x0, z1 - z0) || 1, s = j ? 1 : -1, nx = (z1 - z0) / m * s, nz = -(x1 - x0) / m * s;   // (n: from the edge inward)
        K.decks.push(W.addBox({ own: d.style, x: (x0 + x1) / 2 + nx * 0.15, z: (z0 + z1) / 2 + nz * 0.15, hx: 0.15, hz: m / 2 + 0.03, y0: Math.min(v, w) - 0.4, y1: Math.max(v, w) + 1.05, ramp: [v + 1.05, w + 1.05], yaw: Math.atan2(x1 - x0, z1 - z0), mat: 'metal', see: true, kind: 'rail' }));
      });
    }
  }
  function decks() {
    var R = RP.Roads; K.decks = [];
    R.decks.forEach(function (d) {
      if (d.e == null) return; var e = R.line(d); if (!e.Y) return; var P = e.P, Y = e.Y, n = Y.length; if (d.w) return slip(d, e);
      for (var i = 0; i < n - 1; i++) {
        var x = P[i * 2], z = P[i * 2 + 1], dx = P[i * 2 + 2] - x, dz = P[i * 2 + 3] - z, L = Math.sqrt(dx * dx + dz * dz); if (L < 0.05) continue;
        var bend = function (k) { if (k < 0 || k > n - 2) return 0.1; var ax = P[k * 2 + 2] - P[k * 2], az = P[k * 2 + 3] - P[k * 2 + 1], l = Math.sqrt(ax * ax + az * az) || 1; return Math.min(3, d.hw * Math.abs(ax * dz - az * dx) / l / L * 0.55 + 0.05); };
        var a = bend(i - 1), c = bend(i + 1), g = (Y[i + 1] - Y[i]) / L, ya = Y[i] - g * a, yb = Y[i + 1] + g * c, hz = (L + a + c) / 2, m = (c - a) / 2, ux = dx / L, uz = dz / L, cx = x + dx / 2 + ux * m, cz = z + dz / 2 + uz * m, yaw = Math.atan2(ux, uz), lo = Math.min(ya, yb);
        K.decks.push(W.addBox({ own: d.style, x: cx, z: cz, hx: d.hw, hz: hz, y0: lo < 3.2 ? -1 : lo - 1.1, y1: Math.max(ya, yb), ramp: [ya, yb], yaw: yaw, mat: 'stone', deck: true, kind: 'deck' }));
        if (d.rail) for (var s = -1; s <= 1; s += 2) whole(d.gap, -s, e.S[i] - a, e.S[i + 1] + c).forEach(function (q) { var u = (q[0] + q[1]) / 2 - e.S[i], v = Y[i] + g * (q[0] - e.S[i]), w = Y[i] + g * (q[1] - e.S[i]); K.decks.push(W.addBox({ own: d.style, x: x + ux * u + uz * s * (d.hw - 0.15), z: z + uz * u - ux * s * (d.hw - 0.15), hx: 0.15, hz: (q[1] - q[0]) / 2, y0: Math.min(v, w) - 0.4, y1: Math.max(v, w) + 1.05, ramp: [v + 1.05, w + 1.05], yaw: yaw, mat: 'metal', see: true, kind: 'rail' })); });
      }
    });
  }

  K.init = function () {
    W.reset({ x0: -2300, z0: -5376, x1: 4864, z1: 7168 }); W.base = base; W.roofAt = roof; W.fine = fine; W.surfaceMat = mat; W.water = C.SEA; jobs = []; free = []; gone = [];
    (RP.Facade.STYLES || []).forEach(function (s, i) { if (s.metal > 0.5 || s.type === 5) GLASS[i] = 1; });
    decks(); C.on('drop', del);
  };
  K.ready = function (x, z) { for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var X = x + i * 60, Z = z + j * 60, t = C.at(X, Z); if (C.listed(X, Z) && !(t && t.here)) return false; } return true; };
  function build(ms) { if (gone.length) clear(ms || 0.7); if (jobs.length > 1) jobs.sort(function (a, b) { return (b.i > 0) - (a.i > 0) || a.t.d - b.t.d; }); if (jobs.length) work(ms || 1.5); }
  K.frame = function (ms) {
    for (var k in C.tiles) { var t = C.tiles[k]; if (!t.boxes) { if (t.d < NEAR && t.told !== false) add(t); } else if (t.d > FAR) del(t); }
    if (ms) build(ms); else if (gone.length || jobs.length) RP.sys.bit('walls', build);
    var f = RP.G.focus; if (f && C.at(f.x, f.z) && Math.abs(f.vx || 0) + Math.abs(f.vz || 0) < 16) W.navFocus(f.x, f.z, f.y || 0);
  };
  RP.sys.add('collide', { order: 11, init: K.init, frame: function () { K.frame(RP.G.loading ? 40 : 0); } });
})();
