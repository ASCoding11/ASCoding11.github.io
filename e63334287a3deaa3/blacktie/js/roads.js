/*
 * Roads (part of RP.Kit): the coast road with its walls, tunnels, bridge, signs and mirrors, the town's streets and
 * lanes, and paved ground. What cars and people stand on is always the land itself (K.makeLand levels it under a road);
 * this file draws what lies on it. A drawn road follows its line with the corners rounded (never more than CORNER metres
 * away from them), a finger above the ground; the land's picture is lowered a little under it (L.bed, see build.js).
 *
 *   K.roads(L, o)       every road of a land: asphalt (its lines, wheel tracks, patches and dust are in maptex.js, by
 *                       metres across and along it), streets, stair lanes; parapets on the seaward side of asphalt
 *   K.parapet, K.retain one straight piece of a wall: what stops people and bullets now, the picture later: pieces that
 *                       meet are drawn as one wall with mitred corners by K.raiseWalls (call it when all else stands)
 *   K.tunnel, K.bridge  a tunnel with its portals; a viaduct
 *   K.pave(kind, box, sd)  paved ground ('setts', 'flags', 'asphalt'): the land shows it (landmat.js) inside a shape,
 *                       sd(x, z) being how far inside its edge a point is; K.sdPoly, K.sdDisc make such shapes
 *   K.roadside(...)     mirrors, signs, kilometre stones, reflector posts on the hill's side
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, B = RP.B, K = RP.Kit, C = K.C, PI = Math.PI, Q = K.mason, frame = Q.frame, lathe = Q.lathe, fp = K.fp, fq = K.fq, fbox = K.fbox;
  var CORNER = 0.5, WHITE = C('#ffffff'), CAP = C('#cbc6ba'), STONE = C('#c9c4b7');
  function V3(x, y, z) { return new T.Vector3(x, y, z); }
  function Cv(hex, k) { return RP.col(hex).multiplyScalar(k); }

  // ------------------------------------------------------------------ lines
  // points [x, z, y] with the corners rounded, about two metres apart: [{x, z, y, k (which stretch)}]
  function curve(pts, dev) {
    var n = pts.length, cut = [0], out = [], i, k, t, m;
    function len(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
    function put(x, z, y, k) { var p = out[out.length - 1]; if (!p || Math.hypot(x - p.x, z - p.z) > 0.12) out.push({ x: x, z: z, y: y, k: k }); }
    for (i = 1; i < n - 1; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1], la = len(a, b), lb = len(b, c), cs = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (la * lb), sh = Math.sqrt(Math.max(0, (1 - cs) / 2));
      cut.push(Math.min(la / 2, lb / 2, sh > 1e-3 ? 2 * dev / sh : 1e9));
    }
    cut.push(0);
    for (i = 0; i < n - 1; i++) {
      a = pts[i]; b = pts[i + 1]; la = len(a, b); var t0 = cut[i] / la, t1 = 1 - cut[i + 1] / la; m = Math.max(1, Math.ceil((t1 - t0) * la / 2.05));
      for (k = 0; k <= m; k++) { t = t0 + (t1 - t0) * k / m; put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, i); }
      if (i < n - 2) {
        c = pts[i + 2]; lb = len(b, c); var u = cut[i + 1] / la, v = cut[i + 1] / lb, A = [0, 1, 2].map(function (j) { return b[j] + (a[j] - b[j]) * u; }), E = [0, 1, 2].map(function (j) { return b[j] + (c[j] - b[j]) * v; });
        m = Math.max(2, Math.ceil(cut[i + 1] * 2 / 1.5)); for (k = 1; k < m; k++) { t = k / m; put.apply(null, [0, 1, 2].map(function (j) { return (1 - t) * (1 - t) * A[j] + 2 * t * (1 - t) * b[j] + t * t * E[j]; }).concat(t < 0.5 ? i : i + 1)); }
      }
    }
    var z = pts[n - 1], q = out[out.length - 1]; q.x = z[0]; q.z = z[1]; q.y = z[2];
    return out;
  }
  K.curve = curve;

  // ------------------------------------------------------------------ the roads
  K.roads = function (L, o) {
    o = o || {};
    L.roads.forEach(function (r) {
      var asph = r.mat === 'asphalt', P = r.pts, k, t;
      if (r.steps) edges(L, r);
      function stair(k) { var a = P[k], b = P[k + 1]; return r.steps && !r.segs[k].bridge && Math.abs(b[2] - a[2]) / Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3; }
      // the strip, in runs: a steep stretch of a stepped lane is a built stair, so no strip under it
      for (var i = 0; i < P.length - 1; i++) {
        if (stair(i)) continue;
        var run = [P[i]]; while (i < P.length - 1 && !stair(i)) run.push(P[++i]); i--;
        var line = curve(run, CORNER), base = P.indexOf(run[0]);
        if (o.stop) {   // it ends where a paved square begins
          var q = null; while (line.length > 1 && o.stop(line[line.length - 1].x, line[line.length - 1].z)) q = line.pop();
          if (q) { var e0 = line[line.length - 1], lo = 0, hi = 1; for (var g = 0; g < 12; g++) { t = (lo + hi) / 2; if (o.stop(e0.x + (q.x - e0.x) * t, e0.z + (q.z - e0.z) * t)) hi = t; else lo = t; } line.push({ x: e0.x + (q.x - e0.x) * lo, z: e0.z + (q.z - e0.z) * lo, y: e0.y + (q.y - e0.y) * lo, k: e0.k }); }
        }
        line.forEach(function (p) { p.tunnel = r.segs[base + p.k].tunnel; if (!r.segs[base + p.k].bridge) { p.own = p.y; p.y = null; } else p.y -= 0.03; });   // (the ground gives the height, but for a bridge)
        if (r.hold) held(r, line); if (r.level) line.forEach(function (p) { p.high = p.own; });   // (level: it never climbs the bank beside it)
        K.STRIPS.push(asph ? B.ribbon('road', line, r.w, { dense: true, cols: [-3.5, -2.5, -1.2, 0, 1.2, 2.5, 3.5].map(function (c) { return c * r.w / 7; }), centre: true, uvs: 4, cls: 'shell', lift: 0.014, skirt: 0.09 })
        : B.ribbon(r.mat, line, r.w + (r.pave || 0), { dense: true, col: C(r.mat === 'basalt' ? '#d9cfc0' : '#d8d0c4'), uvs: r.mat === 'basalt' ? 2.4 : 3, cls: 'shell', lift: r.mat === 'basalt' ? 0.02 : 0.028, skirt: 0.09, ground: under(L, r) }));
      }
      for (k = 0; k < P.length - 1; k++) {
        var a = P[k], b = P[k + 1], sg = r.segs[k], grade = Math.abs(b[2] - a[2]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
        // steep stepped lanes are built stairs (their own ramp to walk on: the 2 m heightfield is too coarse for a
        // narrow path across a steep slope); gentler ones are steps laid on the ground
        if (r.steps && !sg.bridge && grade > 0.3) K.stair(a[0], a[1], a[2] + 0.06, b[0], b[1], b[2] + 0.06, r.w, { sideMat: 'rubble', strings: false });
        else if (r.steps && !sg.bridge && grade > 0.08) K.steps(a[0], a[1], W.terrainH(a[0], a[1]), b[0], b[1], W.terrainH(b[0], b[1]), r.w);
        var oa = (r.rows || P)[k], ob = (r.rows || P)[k + 1];
        if (!r.late) for (t = 0; t <= 1; t += 0.2) K.occMark(oa[0] + (ob[0] - oa[0]) * t, oa[1] + (ob[1] - oa[1]) * t, r.w + 1, r.w + 1, 0, 0, 2);
        if (asph && !sg.tunnel && !sg.bridge && (!o.parapet || o.parapet(r, k, a, b) !== false)) {
          var dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz), sx = -dz / Ln, sz = dx / Ln, off = r.w / 2 + 0.35;
          if (sz < 0) { sx = -sx; sz = -sz; }   // the side toward the sea (+z)
          K.parapet(a[0] + sx * off, a[1] + sz * off, a[2], b[0] + sx * off, b[1] + sz * off, b[2]);
        }
      }
    });
  };

  // Where a street leaves an asphalt road its paving runs in under the asphalt, so the road's edge goes on unbroken
  function under(L, r) {
    var A = L.roads.filter(function (q) { return q !== r && q.mat === 'asphalt'; });
    return function (x, z) {
      var y = W.terrainH(x, z);
      return A.some(function (q) { return q.segs.some(function (g) { return x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && K.segDist(x, z, g.a[0], g.a[1], g.b[0], g.b[1]).d < q.w / 2 - 0.05; }); }) ? y - 0.05 : y;
    };
  }

  // A road is a built thing. Where the ground falls away inside its edge (a street, a stair or a quay cut beside it, a cliff
  // under a tunnel: the land's points are 2 m apart, so a cutting always reaches a little further than it should), its strip
  // keeps to its own level and K.holdRoads builds what carries it. Only in the places a road names (hold: [[x, z, radius]]):
  // elsewhere, in the hairpins above all, a road may lean with the ground
  function held(r, line) {
    var n = line.length, run = null;
    line.forEach(function (p, i) {
      if (p.own == null || !r.hold.some(function (h) { return Math.hypot(p.x - h[0], p.z - h[1]) < h[2]; })) { run = null; return; }
      var o = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)], l = Math.hypot(q.x - o.x, q.z - o.z) || 1; p.rx = -(q.z - o.z) / l; p.rz = (q.x - o.x) / l;   // (to the right of the way)
      p.low = p.own; if (!run) K.HELD.push(run = { P: [], road: r, hw: r.w / 2 }); run.P.push(p);
    });
  }
  // what carries those stretches: solid ground under the lane, a stone edge and a wall down its open side, and a parapet
  // where one could walk off it (not across the mouth of a street or a stair). Once everything else stands: the ground
  // beside a flight of steps is lowered late (K.sinkLand)
  K.holdRoads = function () {
    function gr(p, u) { return W.terrainH(p.x + p.rx * u, p.z + p.rz * u); }
    var all = [];
    K.HELD.forEach(function (H) {
      var hw = H.hw, run = null, D = H.P.map(function (p) { for (var k = -5, d = 0; k <= 5; k++) d = Math.max(d, p.own - gr(p, hw * k / 5)); return d; });
      H.P.forEach(function (p, i) {
        if (Math.max(D[i], D[i - 1] || 0, D[i + 1] || 0) <= 0.05) { run = null; return; }
        if (!run) all.push(run = { P: [], road: H.road, hw: hw }); run.P.push(p);
      });
    });
    K.HELD = all.filter(function (H) { return H.P.length > 1; });
    K.keepDraws(0, function () {
      K.HELD.forEach(function (H) {
        var P = H.P, n = P.length, hw = H.hw, r = H.road, i, k, tun = P.some(function (p) { return p.tunnel; }), out = hw + (tun ? 0.3 : 0.2);
        for (i = 0; i < n - 1; i++) {
          var a = P[i], b = P[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), dir = Math.atan2(b.x - a.x, b.z - a.z), more = 0.04 + hw * Math.tan(Math.acos(M.clamp(a.rx * b.rx + a.rz * b.rz, -1, 1)) / 2), g = (b.own - a.own) / len, lo = 1e9;
          for (k = -4; k <= 4; k++) lo = Math.min(lo, gr(a, out * k / 4), gr(b, out * k / 4));
          W.addBox({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y0: Math.min(lo, a.own - 0.4, b.own - 0.4) - 0.3, y1: Math.max(a.own, b.own) + Math.abs(g) * more, hx: out, hz: len / 2 + more, yaw: dir, mat: 'stone', ramp: [a.own - g * more, b.own + g * more], deck: true, kind: 'road' });
        }
        if (tun) return;   // (its lining closes it in)
        [1, -1].forEach(function (sd) {
          var S = [], deep = 0;
          function lay() {
            if (S.length > 1 && deep > 0.14) {
              var way = S.map(function (p) { return [p.x, p.z, p.own]; });
              [['dressed', [[hw - 0.1, -0.03], [hw + 0.2, -0.03], [hw + 0.2, -0.24]], C('#cfc8ba')], ['rubble', [[hw + 0.16, -0.22], [hw + 0.16, -deep - 0.5]], Cv('#c9c3b6', 0.95)]].forEach(function (q) { var sec = q[1].map(function (e) { return [e[0] * sd, e[1]]; }); if (sd < 0) sec.reverse(); swept(q[0], way, sec, q[2], 2); });
            }
            S = []; deep = 0;
          }
          P.forEach(function (p) { var d = p.own - Math.min(gr(p, sd * hw), gr(p, sd * (hw + 0.8))); if (d > 0.05) { S.push(p); deep = Math.max(deep, d); } else { if (S.length) S.push(p); lay(); if (P.indexOf(p) < n - 1) S.push(p); } }); lay();
          // the parapet
          var run = null;
          function rail() { if (run && run.length > 1) for (k = 0; k < run.length - 1; k++) K.parapet(run[k][0], run[k][1], run[k][2], run[k + 1][0], run[k + 1][1], run[k + 1][2]); run = null; }
          P.forEach(function (p) {
            var u = sd * (hw + 0.35), x = p.x + p.rx * u, z = p.z + p.rz * u, drop = p.own - Math.min(gr(p, sd * (hw + 0.9)), gr(p, sd * (hw + 1.8)));
            var free = drop > 0.7 && !K.land.roads.some(function (q) { return q !== r && q.segs.some(function (g) { return K.segDist(x, z, g.a[0], g.a[1], g.b[0], g.b[1]).d < (q.w + (q.pave || 0)) / 2 + 0.3; }); }) && !W.blocked(x, p.own + 0.1, z, 0.2, 0.8);
            if (!free) return rail(); (run = run || []).push([x, z, p.own]);
          });
          rail();
        });
      });
    });
  };
  // The land is drawn a little under every strip laid on it (L.bed), yet its triangles and the strip's are not the same
  // ones: wherever it would still show through, it is drawn that much lower
  K.clearRoads = function () {
    var L = K.land, hf = L.hf, bed = L.bed, n = 0, turn, i, j, a, b;
    for (turn = 0; turn < 3; turn++) K.STRIPS.forEach(function (R) {
      for (i = 0; i < R.length - 1; i++) for (j = 0; j < R[i].length - 1; j++) {
        var p = R[i][j], q = R[i][j + 1], s = R[i + 1][j], t = R[i + 1][j + 1];
        for (a = 0; a <= 4; a++) for (b = 0; b <= 4; b++) {
          var u = a / 4, v = b / 4, x, z, y;
          if (u > v) { x = p.x + (q.x - p.x) * (u - v) + (t.x - p.x) * v; z = p.z + (q.z - p.z) * (u - v) + (t.z - p.z) * v; y = p.y + (q.y - p.y) * (u - v) + (t.y - p.y) * v; }   // (cut from corner to corner as B.ribbon does)
          else { x = p.x + (s.x - p.x) * (v - u) + (t.x - p.x) * u; z = p.z + (s.z - p.z) * (v - u) + (t.z - p.z) * u; y = p.y + (s.y - p.y) * (v - u) + (t.y - p.y) * u; }
          var up = K.drawnY(x, z) + 0.012 - y; if (up <= 0 || up > 1.6) continue;
          var ci = Math.floor((x - hf.x0) / hf.cell), cj = Math.floor((z - hf.z0) / hf.cell), c = cj * hf.nx + ci; if (ci < 0 || cj < 0 || ci >= hf.nx - 1 || cj >= hf.nz - 1) continue;
          up = Math.ceil(up * 100); n++; [c, c + 1, c + hf.nx, c + hf.nx + 1].forEach(function (e) { bed[e] = Math.min(250, bed[e] + up); });
        }
      }
    });
    K.STRIPS = []; return n;
  };

  // The stone edging up either side of a stair lane, or of any flight of steps: a kerb a hand above the treads that follows
  // their slope and closes their ends (a row of loose slabs from the side, without it). Drawn when all else stands
  // (K.raiseWalls), and only where it doesn't cross another street, a square or a doorstep
  function edges(L, r) {
    var P = r.pts, i, k, run = null;
    function grade(k) { var a = P[k], b = P[k + 1]; return Math.abs(b[2] - a[2]) / Math.hypot(b[0] - a[0], b[1] - a[1]); }
    function y(i) { return (i && grade(i - 1) > 0.3 && !r.segs[i - 1].bridge) || (i < P.length - 1 && grade(i) > 0.3 && !r.segs[i].bridge) ? P[i][2] + 0.06 : W.terrainH(P[i][0], P[i][1]); }
    for (k = 0; k < P.length - 1; k++) {
      if (r.segs[k].bridge || grade(k) <= 0.08) { run = null; continue; }
      if (!run) K.STRINGS.push(run = { P: [[P[k][0], P[k][1], y(k)]], w: r.w, road: r }); run.P.push([P[k + 1][0], P[k + 1][1], y(k + 1)]);
    }
  }
  function string(S) {
    var P = S.P, n = P.length, up = 0.22, hw = S.w / 2 + 0.09, sec = [[-0.13, -0.75], [-0.13, -0.025], [-0.105, 0], [0.105, 0], [0.13, -0.025], [0.13, -0.75]], col = C('#cfc8ba');
    function free(x, z, y) {
      if (!S.road) return true;
      return !K.land.roads.some(function (q) { return q !== S.road && q.segs.some(function (g) { return !g.bridge && x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && K.segDist(x, z, g.a[0], g.a[1], g.b[0], g.b[1]).d < (q.w + (q.pave || 0)) / 2 + 0.2 && Math.abs(W.terrainH(x, z) - y) < 1.2; }); })
        && !K.land.pads.some(function (p) { return !p.cut && p.x0 != null && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && Math.abs(p.y - y) < 0.9; }) && !K.onPaved(x, z, 0) && !W.blocked(x, y + 0.3, z, 0.12, 1);
    }
    (S.sides || [-1, 1]).forEach(function (sd) {
      var E = P.map(function (p, i) {   // the edge: the line moved sideways, its corners mitred
        var a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l0 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l1 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, d0 = i ? [(p[0] - a[0]) / l0, (p[1] - a[1]) / l0] : null, d1 = i < n - 1 ? [(b[0] - p[0]) / l1, (b[1] - p[1]) / l1] : d0; d0 = d0 || d1;
        var mx = -(d0[1] + d1[1]), mz = d0[0] + d1[0], l = Math.hypot(mx, mz), k = 1 / ((mx * -d0[1] + mz * d0[0]) / l); return [p[0] + mx / l * k * hw * sd, p[1] + mz / l * k * hw * sd, p[2] + up];
      }), run = null, last = null, i, k, m, t;
      function end() { if (run && last && Math.hypot(last[0] - run[0][0], last[1] - run[0][1]) > 0.6) { var q = run[run.length - 1]; if (Math.hypot(last[0] - q[0], last[1] - q[1]) > 0.05) run.push(last); else if (run.length > 1) run[run.length - 1] = last; lay(run); } run = last = null; }
      for (i = 0; i < n - 1; i++) {
        var a = E[i], b = E[i + 1]; m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4));
        for (k = i ? 1 : 0; k <= m; k++) { t = k / m; var p = [0, 1, 2].map(function (j) { return a[j] + (b[j] - a[j]) * t; }); if (!free(p[0], p[1], p[2] - up)) { end(); continue; } if (!run) run = [p]; else if (k === m && i < n - 2) run.push(p); last = p; }
      }
      end();
    });
    function lay(R) {
      K.quiet(function () { swept('dressed', R, sec, col, 1.6, 'shell'); });
      [0, R.length - 1].forEach(function (i) {   // its two ends
        var p = R[i], q = R[i ? i - 1 : 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (p[0] - q[0]) / l, uz = (p[1] - q[1]) / l, h = B.bucket('dressed', p[0], p[1], 'shell');
        function v(a, y) { return V3(p[0] - uz * a, p[2] + y, p[1] + ux * a); }   // (a to the right of the way out)
        B.quad(h, v(0.13, -0.75), v(-0.13, -0.75), v(-0.13, -0.01), v(0.13, -0.01), [0, 0, 0.16, 0, 0.16, 0.46, 0, 0.46], col);
      });
    }
  }

  // ------------------------------------------------------------------ walls beside a road
  // a stone parapet between two points that may differ in height. o: h, deep (how far down it goes), nocol
  K.parapet = function (x0, z0, y0, x1, z1, y1, o) {
    o = o || {}; var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 9)), yaw = Math.atan2(x1 - x0, z1 - z0) + PI / 2, h = o.h || 0.95;
    for (var i = 0; i < n && !o.nocol; i++) {
      var ta = i / n, tb = (i + 1) / n, cx = x0 + (x1 - x0) * (ta + tb) / 2, cz = z0 + (z1 - z0) * (ta + tb) / 2, ya = y0 + (y1 - y0) * ta, yb = y0 + (y1 - y0) * tb;
      W.addBox({ x: cx, z: cz, y0: Math.min(ya, yb, W.terrainH(cx, cz)) - (o.deep || 1.6), y1: (ya + yb) / 2 + h, hx: L / n / 2, hz: 0.23, yaw: yaw, mat: 'stone', cover: true, kind: 'parapet' });
    }
    K.RUNS.push({ a: [x0, z0, y0], b: [x1, z1, y1], h: h, deep: o.deep || 1.6, t: 0.46 });
  };
  // the wall that holds the hillside back above a road: a, b two points of the road, (ux, uz) the uphill way, off its
  // middle's distance from the road's line, h how high it stands for people and bullets (its picture follows the slope)
  K.retain = function (a, b, ux, uz, off, h, plain) {   // plain: no gutter at its foot
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]), lo = Math.min(a[2], b[2]) - 0.6, ex = ux * off, ez = uz * off;
    W.addBox({ x: (a[0] + b[0]) / 2 + ex, z: (a[1] + b[1]) / 2 + ez, y0: lo, y1: (a[2] + b[2]) / 2 + h, hx: (L + 0.3) / 2, hz: 0.35, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + PI / 2, mat: 'stone', cover: false, kind: 'wall', see: false, deck: false });
    K.RUNS.push({ a: [a[0] + ex, a[1] + ez, a[2]], b: [b[0] + ex, b[1] + ez, b[2]], h: h, deep: 0.6, t: 0.7, up: [ux, uz], plain: plain });
  };
  // pieces that meet become one line of corners
  function chains(S) {
    var out = [];
    S.forEach(function (s) {
      var best = null, bd = 2.7, how = 0;
      out.forEach(function (c) {
        if (!c.up !== !s.up || !c.hang !== !s.hang || Math.abs(c.h - s.h) > (s.up ? 9 : 0.3)) return;
        var f = c.P[0], l = c.P[c.P.length - 1];
        [[l, s.a, 1], [l, s.b, 2], [f, s.b, 3], [f, s.a, 4]].forEach(function (q) { var d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (d < bd && Math.abs(q[0][2] - q[1][2]) < 1.2) { bd = d; best = c; how = q[2]; } });
      });
      if (!best) { out.push({ P: [s.a, s.b], h: s.h, deep: s.deep, t: s.t, up: s.up, plain: s.plain, hang: s.hang }); return; }
      var P = best.P; if (how > 2) P.reverse(); var e = P.length - 1, p = how === 1 || how === 4 ? s.a : s.b, q = how === 1 || how === 4 ? s.b : s.a;   // continue from e-1 -> e with p -> q
      var ax = P[e][0] - P[e - 1][0], az = P[e][1] - P[e - 1][1], bx = q[0] - p[0], bz = q[1] - p[1], det = ax * bz - az * bx, x = (P[e][0] + p[0]) / 2, z = (P[e][1] + p[1]) / 2;
      if (Math.abs(det) > 0.03 * Math.hypot(ax, az) * Math.hypot(bx, bz)) { var t = ((p[0] - P[e][0]) * bz - (p[1] - P[e][1]) * bx) / det, ix = P[e][0] + ax * t, iz = P[e][1] + az * t; if (Math.hypot(ix - x, iz - z) < 2.6) { x = ix; z = iz; } }
      P[e] = [x, z, (P[e][2] + p[2]) / 2]; P.push(q); best.deep = Math.max(best.deep, s.deep); if (how > 2) P.reverse();
    });
    return out;
  }
  // P: [{x, z, lo, top}]. Both faces of rubble, a coping of long stones, closed ends
  function wallLine(P, t, col, o) {
    o = o || {}; var n = P.length, N = [], V = [], i, s = 0, us = o.uvs || 2, low = col.clone().multiplyScalar(0.72), e = t / 2 + (o.over == null ? 0.05 : o.over), th = o.cap || 0.12, under = CAP.clone().multiplyScalar(0.6);
    for (i = 0; i < n - 1; i++) { var dx = P[i + 1].x - P[i].x, dz = P[i + 1].z - P[i].z, L = Math.hypot(dx, dz) || 1; N.push([-dz / L, dx / L, L]); }
    for (i = 0; i < n; i++) { var a = N[Math.max(0, i - 1)], b = N[Math.min(n - 2, i)], d = Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); V.push([(a[0] + b[0]) / d, (a[1] + b[1]) / d]); }
    function at(i, u, y) { return V3(P[i].x + V[i][0] * u, y, P[i].z + V[i][1] * u); }
    for (i = 0; i < n - 1; i++) {
      var p = P[i], q = P[i + 1], j = i + 1, l = N[i][2], v0 = s / us, v1 = (s + l) / us, mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, bk = B.bucket(o.mat || 'rubble', mx, mz, 'shell'), ck = B.bucket('stone', mx, mz, 'shell'), h = t / 2, pt = p.top - th, qt = q.top - th, c0 = s / 1.5, c1 = (s + l) / 1.5;
      B.quad(bk, at(i, h, p.lo), at(j, h, q.lo), at(j, h, qt), at(i, h, pt), [v0, p.lo / us, v1, q.lo / us, v1, qt / us, v0, pt / us], low, low, col, col);
      B.quad(bk, at(j, -h, q.lo), at(i, -h, p.lo), at(i, -h, pt), at(j, -h, qt), [-v1, q.lo / us, -v0, p.lo / us, -v0, pt / us, -v1, qt / us], low, low, col, col);
      // the coping: its two edges, the top, and its underside where it is seen from below
      B.quad(ck, at(i, e, pt), at(j, e, qt), at(j, e, q.top), at(i, e, p.top), [c0, 0.02, c1, 0.02, c1, 0.1, c0, 0.1], CAP);
      B.quad(ck, at(j, -e, qt), at(i, -e, pt), at(i, -e, p.top), at(j, -e, q.top), [c1, 0.02, c0, 0.02, c0, 0.1, c1, 0.1], CAP);
      B.quad(ck, at(i, e, p.top), at(j, e, q.top), at(j, -e, q.top), at(i, -e, p.top), [c0, 0.02, c1, 0.02, c1, 0.38, c0, 0.38], CAP);
      if (o.tall) { B.quad(ck, at(j, h, qt), at(i, h, pt), at(i, e, pt), at(j, e, qt), [c1, 0, c0, 0, c0, 0.05, c1, 0.05], under); B.quad(ck, at(i, -h, pt), at(j, -h, qt), at(j, -e, qt), at(i, -e, pt), [c0, 0, c1, 0, c1, 0.05, c0, 0.05], under); }
      s += l;
    }
    [[0, 1], [n - 1, -1]].forEach(function (q) {
      var i = q[0], g = q[1], h = t / 2, p = P[i], bk = B.bucket(o.mat || 'rubble', p.x, p.z, 'shell'), ck = B.bucket('stone', p.x, p.z, 'shell');
      B.quad(bk, at(i, -h * g, p.lo), at(i, h * g, p.lo), at(i, h * g, p.top - th), at(i, -h * g, p.top - th), [0, p.lo / us, t / us, p.lo / us, t / us, p.top / us, 0, p.top / us], low, low, col, col);
      B.quad(ck, at(i, -e * g, p.top - th), at(i, e * g, p.top - th), at(i, e * g, p.top), at(i, -e * g, p.top), [0, 0.02, e, 0.02, e, 0.1, 0, 0.1], CAP);
    });
  }
  K.wallLine = wallLine;
  // the stone that ends a parapet
  function endStone(x, z, y, yaw) {
    B.box('dressed', x, y - 0.8, z, 0.62, 1.88, 0.62, yaw, { col: STONE, uvs: 1.6, cls: 'shell', ao: 0.25, noTop: true });
    B.geo('dressed', K.hipGeo(0.76, 0.76, 0.2), x, y + 1.08, z, yaw, 1, 1, 1, CAP, { cls: 'shell', uvs: 1.6 }); B.box('dressed', x, y + 1.0, z, 0.76, 0.09, 0.76, yaw, { col: CAP, uvs: 1.6, cls: 'shell', ao: 0, bottom: true });
  }
  K.raiseWalls = function () {
    K.keepDraws(0, function () { K.STRINGS.forEach(string); K.STRINGS = []; K.raiseLines(); });
    K.keepDraws(0, function () {
      var S = K.RUNS, r = M.rng(77), i, k, m, t, p; K.RUNS = [];
      chains(S).forEach(function (c) {
        var P = [], Z = c.P;
        for (i = 0; i < Z.length - 1; i++) { var a = Z[i], b = Z[i + 1]; m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (c.up ? 3 : 5))); for (k = i ? 1 : 0; k <= m; k++) { t = k / m; P.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t }); } }
        var n = P.length;
        P.forEach(function (p, i) { var q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1; p.nx = -dz / l; p.nz = dx / l; if (c.up && p.nx * c.up[0] + p.nz * c.up[1] < 0) { p.nx = -p.nx; p.nz = -p.nz; } });
        if (c.up) {   // a retaining wall: as high as the slope behind it, evened out
          var H = P.map(function (p) { return M.clamp(W.terrainH(p.x + p.nx * 2.4, p.z + p.nz * 2.4) - p.y + 0.3, 0.75, 4.2); });
          P.forEach(function (p, i) { var s = 0, w = 0; for (k = -2; k < 3; k++) if (H[i + k] != null) { var g = 3 - Math.abs(k); s += H[i + k] * g; w += g; } p.h = s / w; });
          // it comes down to nothing at its two ends, but for one that meets a tunnel's front
          [1, -1].forEach(function (dir) {
            var q = dir > 0 ? P[0] : P[n - 1], d = 0; if (K.MOUTHS.some(function (m) { return Math.hypot(m[0] - q.x, m[1] - q.z) < 12; })) return;
            for (var i = dir > 0 ? 0 : n - 1, o = q; i >= 0 && i < n && d < 12; i += dir) { d += Math.hypot(P[i].x - o.x, P[i].z - o.z); o = P[i]; o.h = Math.min(o.h, 0.3 + d * 0.28); }
          });
          P.forEach(function (p) { p.top = p.y + p.h; p.lo = p.y - 0.6; });
          wallLine(P, c.t, Cv('#c4c0b6', 0.96), { tall: true, over: 0.06, cap: 0.14 });
          if (!c.plain) gutter(P, c.t);
          // holes for the water to come out, and here and there something green hanging over the top
          for (i = 2; i < n - 2; i++) {
            p = P[i]; var F = frame(p.x, p.z, 0, 0, -p.nx, -p.nz), f = c.t / 2;
            if (p.h > 1.7) { B.quad(B.bucket('dark', p.x, p.z, 'flat'), fp(F, -0.05, p.y + 0.5, f + 0.008), fp(F, 0.05, p.y + 0.5, f + 0.008), fp(F, 0.05, p.y + 0.62, f + 0.008), fp(F, -0.05, p.y + 0.62, f + 0.008), [0, 0, 1, 0, 1, 1, 0, 1], WHITE); }
            if (r() < 0.19 && p.h > 1.5) { var g = r(), w = 1.4 + r() * 1.6; K.climbers(K.faceFrame(p.x - p.nx * f, p.z - p.nz * f, 1, 0, 0, 0, -p.nx, -p.nz), w, p.top - 0.5 - g * 1.4, p.top + 0.25, r() < 0.82 ? 'ivy' : 'boug'); }
          }
        } else {
          P.forEach(function (p) { p.top = p.y + c.h; p.lo = (c.hang ? p.y : Math.min(p.y, W.terrainH(p.x, p.z))) - c.deep; });
          wallLine(P, c.t, Cv('#cfcabf', 1));
          [[P[0], P[1]], [P[n - 1], P[n - 2]]].forEach(function (q) { endStone(q[0].x, q[0].z, q[0].y, Math.atan2(q[1].x - q[0].x, q[1].z - q[0].z)); });
        }
      });
    }, 0.53);
  };
  // ------------------------------------------------------------------ terraces
  // Farmed slopes are cut into steps, but a step of the land is a bank two metres wide (its grid is no finer). This stands
  // a dry-stone wall in front of every bank, along the line the slope itself draws, and lays a path of trodden earth over
  // what is left open behind it. o: x0, z0, x1, z1, step the height of a step, where(x, z) how much of a terrace it is there
  // (0..1), clear(x, z) may a wall stand there, solid(x, z) do people get there (then it stops them and holds them up)
  K.terraces = function (L, o) {
    var hf = L.hf, H = hf.h, nx = hf.nx, cs = hf.cell, i0 = Math.floor((o.x0 - hf.x0) / cs), i1 = Math.ceil((o.x1 - hf.x0) / cs), j0 = Math.floor((o.z0 - hf.z0) / cs), j1 = Math.ceil((o.z1 - hf.z0) / cs), lv = {}, r = M.rng(o.seed || 91), made = 0;
    // where each bank is half way up: lines through the cells of the grid
    for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) {
      var x = hf.x0 + i * cs, z = hf.z0 + j * cs, a = H[j * nx + i], b = H[j * nx + i + 1], c = H[(j + 1) * nx + i + 1], d = H[(j + 1) * nx + i]; if (o.where(x + 1, z + 1) < 0.5) continue;
      for (var k = Math.ceil(Math.min(a, b, c, d) / o.step - 0.5); (k + 0.5) * o.step < Math.max(a, b, c, d); k++) {
        var v = (k + 0.5) * o.step, e = [], m = lv[k] || (lv[k] = { P: {}, N: {} });
        [[a, b, 'h' + i + ',' + j, 0, 0, 1, 0], [b, c, 'v' + (i + 1) + ',' + j, 1, 0, 0, 1], [d, c, 'h' + i + ',' + (j + 1), 0, 1, 1, 0], [a, d, 'v' + i + ',' + j, 0, 0, 0, 1]].forEach(function (q) {
          if (q[0] < v === q[1] < v) return; var t = (v - q[0]) / (q[1] - q[0]); m.P[q[2]] = [x + (q[3] + q[5] * t) * cs, z + (q[4] + q[6] * t) * cs]; e.push(q[2]);
        });
        for (var u = 0; u + 1 < e.length; u += 2) { (m.N[e[u]] || (m.N[e[u]] = [])).push(e[u + 1]); (m.N[e[u + 1]] || (m.N[e[u + 1]] = [])).push(e[u]); }
      }
    }
    Object.keys(lv).forEach(function (k) {
      var m = lv[k], seen = {}, keys = Object.keys(m.P); keys.sort(function (p, q) { return m.N[p].length - m.N[q].length; });   // (open lines from their ends first)
      keys.forEach(function (s) {
        if (seen[s]) return; var line = [], at = s; while (at) { seen[at] = 1; line.push(m.P[at]); at = m.N[at].filter(function (q) { return !seen[q]; })[0]; }
        if (line.length > 5) wall(even(line, 2.4));
      });
    });
    return made;
    // the line with its corners taken off, a point every so many metres
    function even(P, gap) {
      var q, i, w, out = [P[0]], acc = 0;
      for (w = 0; w < 5; w++) { q = P.map(function (p, i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); q[0] = P[0]; q[q.length - 1] = P[P.length - 1]; P = q; }
      for (i = 1; i < P.length; i++) { var a = P[i - 1], d = Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); while (acc + d >= gap) { var t = (gap - acc) / d; a = [a[0] + (P[i][0] - a[0]) * t, a[1] + (P[i][1] - a[1]) * t]; out.push(a); d = Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); acc = 0; } acc += d; }
      return out;
    }
    function wall(P) {
      var Q = P.map(function (p, i) {
        var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = -(b[1] - a[1]) / l, uz = (b[0] - a[0]) / l, x = p[0], z = p[1], lo = 1e9, hi = -1e9, d, g = {};
        if (W.terrainH(x + ux * 2, z + uz * 2) < W.terrainH(x - ux * 2, z - uz * 2)) { ux = -ux; uz = -uz; }   // (u: uphill)
        for (d = -4; d <= 3.6; d += 0.4) { var h = W.terrainH(x + ux * d, z + uz * d); g[Math.round(d * 10)] = h; if (d <= 0) lo = Math.min(lo, h); else hi = Math.max(hi, h); }
        var f = 0.4, k = 0.4; while (f < 2.6 && W.terrainH(x - ux * f, z - uz * f) > lo + 0.35) f += 0.2; while (k < 3.2 && W.terrainH(x + ux * k, z + uz * k) < hi - 0.15) k += 0.2;
        return { x: x, z: z, ux: ux, uz: uz, lo: lo, hi: hi, f: f, b: k + 0.5, ok: hi - lo > 1.5 && hi - lo < 6 && hi - W.terrainH(x - ux * f, z - uz * f) > 1.2 && uz < -0.3 && o.where(x, z) > 0.55 && o.clear(x - ux * f, z - uz * f) && o.clear(x + ux * k, z + uz * k) };
      }), run = [], i;
      for (i = 0; i <= Q.length; i++) { if (i < Q.length && Q[i].ok && (!run.length || Q[i].ux * run[run.length - 1].ux + Q[i].uz * run[run.length - 1].uz > 0.2)) run.push(Q[i]); else { if (run.length > 4) build(run); run = i < Q.length && Q[i].ok ? [Q[i]] : []; } }
    }
    // the way the land faces, as its picture has it (landmat.js, D.set): the steeper step of the two beside each point of the grid
    function lie(x, z, out) {
      var u = (x - hf.x0) / cs, v = (z - hf.z0) / cs, i = Math.floor(u), j = Math.floor(v), a, b, nx1 = 0, ny1 = 0, nz1 = 0; u -= i; v -= j;
      for (b = 0; b < 2; b++) for (a = 0; a < 2; a++) {
        var q = (j + b) * nx + i + a, w = (a ? u : 1 - u) * (b ? v : 1 - v), xa = H[q + 1] - H[q], xb = H[q] - H[q - 1], za = H[q + nx] - H[q], zb = H[q] - H[q - nx], hx = Math.abs(xa) > Math.abs(xb) ? xa : xb, hz = Math.abs(za) > Math.abs(zb) ? za : zb, l = Math.hypot(hx, cs, hz);
        nx1 -= hx / l * w; ny1 += cs / l * w; nz1 -= hz / l * w;
      }
      return (out || new T.Vector3()).set(nx1, ny1, nz1).normalize();
    }
    function build(R) {
      var n = R.length, i, k, s = 0, su = 0, way = 1, UP = new T.Vector3(0, 1, 0), col = Cv('#ffffff', 0.9 + r() * 0.1), turf = function (d) { return new T.Color(Math.min(1, Math.max(0, d) / 4), 1, 1); }, cap = Cv('#cfc8b8', 1), under = cap.clone().multiplyScalar(0.55);
      for (k = 0; k < 3; k++) ['f', 'b', 'lo', 'hi', 'ux', 'uz'].forEach(function (key) { var v = R.map(function (p, i) { return (R[Math.max(0, i - 1)][key] + 2 * p[key] + R[Math.min(n - 1, i + 1)][key]) / 4; }); R.forEach(function (p, i) { p[key] = v[i]; }); });
      R.forEach(function (p) {
        var l = Math.hypot(p.ux, p.uz) || 1; p.ux /= l; p.uz /= l; p.top = p.hi + 0.1 + (r() - 0.5) * 0.12; p.b += (r() - 0.4) * 0.7;
        // no two metres of an old wall are the same colour: damp and lichen, patches mended with paler stone
        var t = M.noise2(p.x * 0.17 + 9, p.z * 0.17), t2 = M.noise2(p.x * 0.6, p.z * 0.6 + 40); p.col = col.clone().multiplyScalar(0.74 + 0.2 * t + 0.1 * t2); p.col.b *= 0.94 + 0.12 * t2; p.low = p.col.clone().multiplyScalar(0.62); p.low.g *= 1.05; p.n = lie(p.x + p.ux * p.b, p.z + p.uz * p.b); if (p.n.y < 0.9) p.n.lerp(UP, 0.6).normalize();
        p.at = function (d, y) { return V3(p.x + p.ux * d, y, p.z + p.uz * d); };   // d: metres uphill of the bank's middle
        p.nw = V3(-p.ux, 0.24 / Math.max(0.6, p.top - p.lo + 0.57), -p.uz).normalize();   // the way its face looks
      });
      for (i = 0; i < n - 1; i++) {
        var p = R[i], q = R[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z), v0 = su / 2.5, v1 = (su + way * l) / 2.5, c0 = s / 1.5, c1 = (s + l) / 1.5, mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, th = 0.13, fl = (q.x - p.x) * p.uz - (q.z - p.z) * p.ux < 0;   // fl: the line runs the other way round
        var A = fl ? p : q, B0 = fl ? q : p, a0 = fl ? v0 : v1, a1 = fl ? v1 : v0, wb = B.bucket('drystone', mx, mz, 'shell'), cb = B.bucket('stone', mx, mz, 'shell'), gb = B.bucket('turf', mx, mz, 'shell');
        function rib(P, d, y) { return P.at(-P.f + d, y); }
        // the face, leaning back a little; the flat stones along its top; the path behind them
        // (lit as one curving wall: with a flat face each, whole lengths of it went dark at once)
        B.quadN(wb, [rib(A, -0.24, A.lo - 0.7), rib(B0, -0.24, B0.lo - 0.7), rib(B0, 0, B0.top - th), rib(A, 0, A.top - th)], [A.nw, B0.nw, B0.nw, A.nw], [a0, (A.lo - 0.7) / 2.5, a1, (B0.lo - 0.7) / 2.5, a1, B0.top / 2.5, a0, A.top / 2.5], [A.low, B0.low, B0.col, A.col]);
        B.quad(cb, rib(A, 0, A.top - th), rib(B0, 0, B0.top - th), rib(B0, -0.07, B0.top - th), rib(A, -0.07, A.top - th), [c0, 0, c1, 0, c1, 0.05, c0, 0.05], under);
        B.quad(cb, rib(A, -0.07, A.top - th), rib(B0, -0.07, B0.top - th), rib(B0, -0.07, B0.top), rib(A, -0.07, A.top), [c0, 0.02, c1, 0.02, c1, 0.1, c0, 0.1], cap);
        B.quad(cb, rib(A, -0.07, A.top), rib(B0, -0.07, B0.top), rib(B0, 0.45, B0.top), rib(A, 0.45, A.top), [c0, 0.02, c1, 0.02, c1, 0.36, c0, 0.36], cap);
        var ya = K.drawnY(A.x + A.ux * A.b, A.z + A.uz * A.b) - 0.05, yb = K.drawnY(B0.x + B0.ux * B0.b, B0.z + B0.uz * B0.b) - 0.05;
        var g0 = rib(A, 0.4, A.top - 0.05), g1 = rib(B0, 0.4, B0.top - 0.05), g2 = B0.at(B0.b, yb), g3 = A.at(A.b, ya);
        B.quadN(gb, [g0, g1, g2, g3], [A.n, B0.n, B0.n, A.n], [g0.x, g0.z, g1.x, g1.z, g2.x, g2.z, g3.x, g3.z], [turf(0), turf(0), turf(B0.b + B0.f - 0.4), turf(A.b + A.f - 0.4)]);
        if (o.solid(mx, mz)) {
          var w = (p.f + q.f + p.b + q.b) / 2, dd = ((p.b + q.b) - (p.f + q.f)) / 4, ux = (p.ux + q.ux) / 2, uz = (p.uz + q.uz) / 2, y = Math.min(p.top, q.top);
          W.addBox({ x: mx + ux * dd, z: mz + uz * dd, y0: Math.min(p.lo, q.lo) - 1.5, y1: y, hx: l / 2 + 0.12, hz: w / 2, yaw: Math.atan2(q.x - p.x, q.z - p.z) + PI / 2, mat: 'stone', deck: true, kind: 'terrace' });
        }
        // what grows along the edge, and out of the joints
        if (r() < 0.5) { var g = r(), pt = rib(A, 0.5 + r() * 1.1, 0), sz = 0.5 + r() * 0.5; RP.Flora.plant(g < 0.45 ? 'straw' : g < 0.85 ? 'grass' : 'rosemary', pt.x, A.top - 0.12, pt.z, r() * 6.28, sz, 1, [1, 1, 1]); }
        if (r() < 0.06 && A.hi - A.lo > 2.2) K.climbers(K.faceFrame((A.x + B0.x) / 2 - A.ux * A.f, (A.z + B0.z) / 2 - A.uz * A.f, 1, 0, 0, 0, -A.ux, -A.uz), 1.4 + r() * 1.4, A.top - 1 - r(), A.top + 0.2, 'ivy');
        s += l; su += way * l; if (r() < 0.4) way = -way; made++;   // (the photograph is two and a half metres long: laid back and forth it doesn't line up into a pattern)
      }
      // both ends turn round and run back into the hill
      [[R[0], R[1]], [R[n - 1], R[n - 2]]].forEach(function (q) {
        var p = q[0], tx = p.x - q[1].x, tz = p.z - q[1].z, l = Math.hypot(tx, tz) || 1, w = p.f + p.b, sc, F, i, u = 0; tx /= l; tz /= l;
        function pt(a, d, y) { return V3(p.x + tx * a + p.ux * d, y, p.z + tz * a + p.uz * d); }
        sc = o.clear(p.x + tx * 2.4 - p.ux * p.f, p.z + tz * 2.4 - p.uz * p.f) ? 1 : 0.45;
        F = [[0, 0], [0.9 * sc, 0.15], [1.5 * sc, 0.8], [1.75 * sc, 1.9], [1.8 * sc, w + 0.9]].map(function (c, i) {
          var a = c[0], d = c[1] - p.f, y = p.top, v = pt(a, d, 0), g = W.terrainH(v.x, v.z), ix = 0.2 - a, iz = w * 0.6 - c[1], il = Math.hypot(ix, iz) || 1;
          return { a: a, d: d, lo: Math.min(g, p.lo + (i > 3 ? 3 : 0)) - 0.7, y: y, ia: a + (i ? ix / il * 0.5 : 0), id: d + (i ? iz / il * 0.5 : 0.45), oa: a - (i ? ix / il * 0.07 : 0), od: d - (i ? iz / il * 0.07 : 0.07), ba: a - (i ? ix / il * 0.2 : 0), bd: d - (i ? iz / il * 0.2 : 0.24) };
        });
        var turn = tx * p.uz - tz * p.ux < 0, wb = B.bucket('drystone', p.x, p.z, 'shell'), cb = B.bucket('stone', p.x, p.z, 'shell'), gb = B.bucket('turf', p.x, p.z, 'shell');   // turn: the way round the end is walked
        function quad(b, P, uv, c0, c1) { if (turn) B.quad(b, P[0], P[1], P[2], P[3], uv, c0, c0, c1, c1); else B.quad(b, P[1], P[0], P[3], P[2], [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], c0, c0, c1, c1); }
        for (i = 0; i < 4; i++) {
          var A = F[i], Z = F[i + 1], k = Math.hypot(Z.a - A.a, Z.d - A.d), u0 = u / 2.5, u1 = (u + k) / 2.5, m = p.at(-p.f, p.top), back = p.at(p.b, K.drawnY(p.x + p.ux * p.b, p.z + p.uz * p.b) - 0.05), ga = pt(A.ia, A.id, A.y - 0.05), gz = pt(Z.ia, Z.id, Z.y - 0.05);
          quad(wb, [pt(A.ba, A.bd, A.lo), pt(Z.ba, Z.bd, Z.lo), pt(Z.a, Z.d, Z.y - 0.13), pt(A.a, A.d, A.y - 0.13)], [u0, A.lo / 2.5, u1, Z.lo / 2.5, u1, Z.y / 2.5, u0, A.y / 2.5], p.low, p.col);
          quad(cb, [pt(A.oa, A.od, A.y - 0.13), pt(Z.oa, Z.od, Z.y - 0.13), pt(Z.oa, Z.od, Z.y), pt(A.oa, A.od, A.y)], [u0, 0.02, u1, 0.02, u1, 0.1, u0, 0.1], cap, cap);
          quad(cb, [pt(A.oa, A.od, A.y), pt(Z.oa, Z.od, Z.y), pt(Z.ia, Z.id, Z.y), pt(A.ia, A.id, A.y)], [u0, 0.02, u1, 0.02, u1, 0.36, u0, 0.36], cap, cap);
          var T3 = turn ? [ga, gz, back] : [gz, ga, back]; B.quad(gb, T3[0], T3[1], T3[2], T3[2], [T3[0].x, T3[0].z, T3[1].x, T3[1].z, T3[2].x, T3[2].z, T3[2].x, T3[2].z], turf(0), turf(0), turf(p.b + p.f - 0.4), turf(p.b + p.f - 0.4));
          u += k;
        }
        if (o.solid(p.x, p.z)) W.addBox({ x: p.x + tx * 0.8 * sc + p.ux * ((p.b - p.f) / 2 + 0.25), z: p.z + tz * 0.8 * sc + p.uz * ((p.b - p.f) / 2 + 0.25), y0: p.lo - 1.5, y1: p.top, hx: 0.8 * sc, hz: w / 2 - 0.25, yaw: Math.atan2(tx, tz) + PI / 2, mat: 'stone', deck: true, kind: 'terrace' });
      });
    }
  };

  // a concrete channel at the foot of a retaining wall, from the asphalt to the stone
  function gutter(P, t) {
    var g = Cv('#c8c4ba', 0.9), d = Cv('#a29d92', 0.8), s = 0;
    for (var i = 0; i < P.length - 1; i++) {
      var p = P[i], q = P[i + 1], bk = B.bucket('concrete', (p.x + q.x) / 2, (p.z + q.z) / 2, 'shell'), l = Math.hypot(q.x - p.x, q.z - p.z);
      var row = function (p) { return [[t / 2 - 0.02, 0.05], [t / 2 + 0.34, -0.035], [t / 2 + 0.78, 0.016], [t / 2 + 0.86, -0.06]].map(function (c) { var x = p.x - p.nx * c[0], z = p.z - p.nz * c[0]; return V3(x, W.terrainH(x, z) + c[1], z); }); }, A = row(p), E = row(q);
      var flip = (q.x - p.x) * -p.nz + (q.z - p.z) * p.nx > 0;   // (the wall may run either way along the road)
      for (var j = 0; j < 3; j++) { var c0 = j === 1 ? d : g, c1 = j === 0 ? d : g, uv = [j * 0.15, s / 3, j * 0.15 + 0.15, s / 3, j * 0.15 + 0.15, (s + l) / 3, j * 0.15, (s + l) / 3]; if (flip) B.quad(bk, A[j], A[j + 1], E[j + 1], E[j], uv, c0, c1, c1, c0); else B.quad(bk, A[j + 1], A[j], E[j], E[j + 1], uv, c1, c0, c0, c1); }
      s += l;
    }
  }

  // ------------------------------------------------------------------ paved ground
  var KIND = { setts: 7, flags: 8, asphalt: 9 };
  K.pave = function (kind, b, sd) { K.PAVE.push({ k: KIND[kind], x0: b[0] - 4, z0: b[1] - 4, x1: b[2] + 4, z1: b[3] + 4, sd: sd }); };
  K.sdDisc = function (x, z, r) { return function (px, pz) { return r - Math.hypot(px - x, pz - z); }; };
  K.sdPoly = function (P) {
    return function (x, z) {
      var d = 1e9, inside = false;
      for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; d = Math.min(d, K.segDist(x, z, a[0], a[1], b[0], b[1]).d); if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
      return inside ? d : -d;
    };
  };
  // fills out[7..9] (what landmat.js draws) at a point: a half on an edge, more inside, an eighth to the metre
  // Streets first, then the squares: each takes its ground from whatever lay there before, so its edge is where it was drawn
  function lay(out, k, v) { for (var q = 7; q < 10; q++) out[q] = q === k ? Math.max(out[q], v) : Math.min(out[q], 1 - v); }
  K.pavedInto = function (x, z, out) {
    var L = K.land, hf = L.hf, i = Math.round((x - hf.x0) / hf.cell), j = Math.round((z - hf.z0) / hf.cell), n = j * hf.nx + i;
    if (i >= 0 && j >= 0 && i < hf.nx && j < hf.nz && L.laneK[n]) lay(out, L.laneK[n], L.lane[n] / 255);
    K.PAVE.forEach(function (p) { if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) lay(out, p.k, M.clamp(0.5 + p.sd(x, z) / 8, 0, 1)); });
  };
  // how far a point lies to the seaward side (+z) of a road's middle, less `off`
  K.seaSide = function (road, off) {
    return function (x, z) {
      var best = 1e9, d = 0;
      road.segs.forEach(function (g) { if (x < g.x0 - 20 || x > g.x1 + 20) return; var q = K.segDist(x, z, g.a[0], g.a[1], g.b[0], g.b[1]); if (q.d < best) { var dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], side = dx * (z - g.a[1]) - dz * (x - g.a[0]); best = q.d; d = (side > 0) === (dx > 0) ? q.d : -q.d; } });
      return d - off;
    };
  };
  K.both = function (a, b) { return function (x, z) { return Math.min(a(x, z), b(x, z)); }; };   // where two shapes overlap
  K.less = function (a, b) { return function (x, z) { return Math.min(a(x, z), -b(x, z)); }; };   // one with the other cut out
  // the land drawn at its true height where it is itself the paving
  K.settle = function (L) {
    var hf = L.hf, i, j;
    K.PAVE.forEach(function (p) {
      for (j = Math.max(0, Math.ceil((p.z0 - hf.z0) / hf.cell)); j < hf.nz && hf.z0 + j * hf.cell < p.z1; j++) for (i = Math.max(0, Math.ceil((p.x0 - hf.x0) / hf.cell)); i < hf.nx && hf.x0 + i * hf.cell < p.x1; i++) if (L.bed[j * hf.nx + i] > 1 && p.sd(hf.x0 + i * hf.cell, hf.z0 + j * hf.cell) > -0.5) L.bed[j * hf.nx + i] = 1;
    });
  };
  // draw the land a few centimetres (cm) lower along a path [[x, z], ...] laid on it, out to `w` metres from its middle
  // (and how high the land is as drawn, at its finest: two flat triangles to a square of the grid, see build.js. Where the
  // four corners don't lie in a plane, that is a little off what people stand on)
  K.drawnY = function (x, z) {
    var L = K.land, hf = L.hf, u = (x - hf.x0) / hf.cell, v = (z - hf.z0) / hf.cell, i = M.clamp(Math.floor(u), 0, hf.nx - 2), j = M.clamp(Math.floor(v), 0, hf.nz - 2), k = j * hf.nx + i; u -= i; v -= j;
    function h(q) { return hf.h[q] - L.bed[q] / 100; }
    var a = h(k), b = h(k + 1), c = h(k + hf.nx), d = h(k + hf.nx + 1);
    if (Math.abs(a - d) < Math.abs(b - c)) return v >= u ? a + (c - a) * v + (d - c) * u : a + (b - a) * u + (d - b) * v;
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  K.sinkUnder = function (P, w, cm) {
    var L = K.land, hf = L.hf, i, j, k;
    for (k = 0; k < P.length - 1; k++) {
      var a = P[k], b = P[k + 1], x0 = Math.min(a[0], b[0]) - w, x1 = Math.max(a[0], b[0]) + w, z0 = Math.min(a[1], b[1]) - w, z1 = Math.max(a[1], b[1]) + w;
      for (j = Math.max(0, Math.ceil((z0 - hf.z0) / hf.cell)); j < hf.nz && hf.z0 + j * hf.cell <= z1; j++) for (i = Math.max(0, Math.ceil((x0 - hf.x0) / hf.cell)); i < hf.nx && hf.x0 + i * hf.cell <= x1; i++)
        if (K.segDist(hf.x0 + i * hf.cell, hf.z0 + j * hf.cell, a[0], a[1], b[0], b[1]).d < w) L.bed[j * hf.nx + i] = Math.max(L.bed[j * hf.nx + i], cm);
    }
  };
  // a line of pale stones let into paving: P [[x, z], ...]
  K.inlay = function (P, w, mat, col) { K.keepDraws(0, function () { B.ribbon(mat || 'dressed', P.map(function (p) { return { x: p[0], z: p[1] }; }), w, { cls: 'flat', lift: 0.012, uvs: 1.5, cols: [-w / 2, w / 2], col: col || C('#b9b1a0') }); }); };
  K.onPaved = function (x, z, pad) { return K.PAVE.some(function (p) { return !p.loose && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.sd(x, z) > -pad; }); };

  // ------------------------------------------------------------------ tunnels and bridges
  // A section drawn along a line of points, its corners mitred, seen from inside. P [[x, z, y], ...]; sec: points [u to the
  // right of the way, height above it], from the right foot over the top to the left one; round: shaded as a curve
  function swept(mat, P, sec, col, us, cls, round) {
    var n = P.length, m = sec.length, pos = [], nrm = [], uv = [], idx = [], i, j, q, o = P[n >> 1], dist = 0;
    function dir(i) { var a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
    for (i = 0; i < n; i++) {
      var d0 = dir(Math.max(0, i - 1)), d1 = dir(Math.min(n - 2, i)), mx = -(d0[1] + d1[1]), mz = d0[0] + d1[0], l = Math.hypot(mx, mz), k = 1 / ((mx * -d0[1] + mz * d0[0]) / l), arc = 0; mx /= l; mz /= l;
      if (i) dist += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      for (j = 0; j < m - 1; j++) {
        var p0 = sec[j], p1 = sec[j + 1], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        for (q = 0; q < 2; q++) {
          var p = sec[j + q], A = sec[Math.max(0, j + q - 1)], E = sec[Math.min(m - 1, j + q + 1)], tu = round ? E[0] - A[0] : p1[0] - p0[0], tv = round ? E[1] - A[1] : p1[1] - p0[1], tl = Math.hypot(tu, tv);
          pos.push(P[i][0] + mx * p[0] * k - o[0], P[i][2] + p[1] - o[2], P[i][1] + mz * p[0] * k - o[1]); nrm.push(-mx * tv / tl, tu / tl, -mz * tv / tl); uv.push(dist, arc + q * len);
        }
        arc += len;
      }
    }
    var w = (m - 1) * 2;
    for (i = 0; i < n - 1; i++) for (j = 0; j < m - 1; j++) { var a = i * w + j * 2, b = a + w; idx.push(b, a, a + 1, b, a + 1, b + 1); }
    var g = K.quiet(function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; });
    B.geo(mat, g, o[0], o[2], o[1], 0, 1, 1, 1, col, { cls: cls || 'shell', uvs: us, ao: 0 });
  }
  K.swept = swept;

  // A short rock tunnel on a road (one of the road's `tunnels` ranges [i0, i1], whose bed makeLand cut as a narrow
  // trench): one lining from mouth to mouth, lamps under its crown (sky.js draws their light), a lid of rock with the
  // hill's own shape over the trench, a portal at each mouth.
  K.tunnel = function (L, road, range, opts) {
    opts = opts || {};
    var i0 = range[0], i1 = range[1], w = road.w, clear = opts.clear || 5.2, hw = w / 2 + 0.6, sp = clear - 1.45, mouths = [i0, i1].map(function (i) { var p = road.pts[i]; return [p[0], p[2] + 2.5, p[1], 13]; });
    var way = road.pts.slice(i0, i1 + 1), arch = Q.arc(hw * 2, 1.45, 18).map(function (p) { return [-p[0], sp + p[1]]; });
    [1, -1].forEach(function (sd) {
      function strip(mat, sec, col, us, cls) { sec = sec.map(function (p) { return [p[0] * sd, p[1]]; }); if (sd < 0) sec.reverse(); swept(mat, way, sec, col, us, cls); }
      strip('concrete', [[hw - 0.66, -0.3], [hw - 0.66, 0.17], [hw - 0.62, 0.2], [hw, 0.2]], C('#b3ac9e'), 3);           // a raised kerb
      strip('stucco', [[hw, 0.2], [hw, 1.3]], C('#e4dfd2'), 3); strip('paint', [[hw - 0.004, 1.3], [hw - 0.004, 1.4]], C('#3d4448'), 3, 'detail');   // painted white to the height of a car
      strip('concrete', [[hw, 1.3], [hw, sp + 0.02]], C('#bdb6a8'), 3);
      strip('dressed', [[hw, sp - 0.16], [hw - 0.13, sp - 0.12], [hw - 0.13, sp + 0.06], [hw, sp + 0.1]], C('#b9b2a3'), 2, 'detail');   // the course the vault springs from
      strip('metal', [[hw - 0.02, 2.7], [hw - 0.12, 2.7], [hw - 0.12, 2.86], [hw - 0.02, 2.86]], C('#5d5f60'), 1, 'detail');             // a tray of cables
    });
    swept('concrete', way, arch, C('#b0a999'), 3, 'shell', true);
    // outside: a wall of rough stone down either flank, seen wherever the hill doesn't reach up to the roof
    [1, -1].forEach(function (sd) {
      function strip(mat, sec, col, us) { sec = sec.map(function (p) { return [p[0] * sd, p[1]]; }); if (sd < 0) sec.reverse(); swept(mat, way, sec, col, us, 'shell'); }
      strip('rubble', [[hw + 1.2, clear + 0.12], [hw + 1.2, -9]], Cv('#c4c0b6', 0.96), 2); strip('stone', [[hw + 0.9, clear + 0.42], [hw + 1.32, clear + 0.36], [hw + 1.32, clear + 0.1], [hw + 1.2, clear + 0.1]], CAP, 1.5);
    });
    for (var k = i0; k < i1; k++) {
      var a = road.pts[k], b = road.pts[k + 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[0] - a[0], b[1] - a[1]), nl = Math.max(1, Math.round(Ln / 6));
      var cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, c = Math.cos(dir), s = Math.sin(dir), ym = (a[2] + b[2]) / 2, yl = Math.min(a[2], b[2]);
      K.room(cx, cz, hw + 0.3, Ln / 2 + 0.05, dir, yl - 0.5, Math.max(a[2], b[2]) + clear + 0.2, 0.17, mouths, Ln / nl);
      [-1, 1].forEach(function (sd) { W.addBox({ x: cx + sd * (hw + 0.5) * c, z: cz - sd * (hw + 0.5) * s, y0: yl - 1, y1: ym + clear - 1.4, hx: 0.5, hz: Ln / 2 + 0.2, yaw: dir, mat: 'stone', kind: 'tunnel' }); });
      // lamps along the crown, on a pipe
      B.geo('metal', B.geos.beam, a[0], a[2] + clear - 0.1, a[1], dir, 0.06, 0.05, Math.hypot(Ln, b[2] - a[2]), C('#4a4c4d'), { pitch: -Math.atan2(b[2] - a[2], Ln), cls: 'detail' });
      for (var q = 0; q < nl; q++) {
        var t = (q + 0.5) / nl, lx = a[0] + (b[0] - a[0]) * t, lz = a[1] + (b[1] - a[1]) * t, ly = a[2] + (b[2] - a[2]) * t + clear;
        B.box('metal', lx, ly - 0.24, lz, 0.4, 0.15, 1.5, dir, { col: C('#3b3d3e'), cls: 'detail', ao: 0 }); B.box('lamp', lx, ly - 0.3, lz, 0.32, 0.07, 1.4, dir, { cls: 'flat', ao: 0, bottom: true }); K.light(lx, ly - 0.5, lz, 'tunnel');
      }
      // the lid: the hill as it was before the trench, as a strip of terrain (with a cut face over each mouth), and boxes
      // to stand on and stop bullets
      var half = hw + 4, st = 2, nu = Math.ceil(half * 2 / st), nv = Math.max(1, Math.ceil(Ln / st)), pos = [], nrm = [], idx = [], colA = [], rows = [], j, i;
      if (k === i0) rows.push([0, -1]); for (j = 0; j <= nv; j++) rows.push([j, 0]); if (k === i1 - 1) rows.push([nv, 1]);
      rows.forEach(function (rw) {
        for (i = 0; i <= nu; i++) {
          var lu = -half + (half * 2) * i / nu, lv = -Ln / 2 + Ln * rw[0] / nv, px = cx + lu * c + lv * s, pz = cz - lu * s + lv * c;
          var hh = L.heightAt(px, pz, true), out = hw + 1.2; if (Math.abs(lu) > out && hh < ym + clear + 0.3) { lu = lu < 0 ? -out : out; px = cx + lu * c + lv * s; pz = cz - lu * s + lv * c; hh = 0; }   // (where the hill falls away beside it the roof ends at the tunnel's own outer wall)
          var e = 1.5, hx = L.heightAt(px + e, pz, true) - L.heightAt(px - e, pz, true), hz = L.heightAt(px, pz + e, true) - L.heightAt(px, pz - e, true);
          var nn = rw[1] ? V3(s * rw[1], 0.25, c * rw[1]).normalize() : V3(-hx, 2 * e, -hz).normalize();
          pos.push(px + s * rw[1] * 0.35, rw[1] ? (rw[1] < 0 ? a[2] : b[2]) + clear + 1.6 : Math.max(hh, ym + clear + 0.3), pz + c * rw[1] * 0.35); nrm.push(nn.x * 127, nn.y * 127, nn.z * 127); colA.push(181, 181, 181, 255);
        }
      });
      for (j = 0; j < rows.length - 1; j++) for (i = 0; i < nu; i++) { var v0 = j * (nu + 1) + i; idx.push(v0, v0 + nu + 1, v0 + 1, v0 + 1, v0 + nu + 1, v0 + nu + 2); }
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(nrm), 3, true));
      g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(colA), 4, true));
      g.setIndex(idx); g.computeBoundingSphere();
      var lid = new T.Mesh(g, RP.mat.land); lid.receiveShadow = true; lid.castShadow = true; lid.layers.enable(1); lid.matrixAutoUpdate = false; lid.visible = false;
      RP.R.scene.add(lid); var ch = B.chunkAt(cx, cz); (ch.extra = ch.extra || []).push(lid);
      var nb = Math.max(1, Math.round(Ln / 6));
      for (q = 0; q < nb; q++) {
        var t0 = (q + 0.5) / nb, bx = a[0] + (b[0] - a[0]) * t0, bz = a[1] + (b[1] - a[1]) * t0, top = 1e9;
        for (i = -2; i <= 2; i++) top = Math.min(top, L.heightAt(bx + i * (hw / 2) * c, bz - i * (hw / 2) * s, true));
        W.addBox({ x: bx, z: bz, y0: ym + clear - 1.3, y1: Math.max(top, ym + clear + 0.3), hx: hw + 1.2, hz: Ln / nb / 2 + 0.2, yaw: dir, mat: 'stone', kind: 'tunnel' });
      }
    }
    [[i0, 1], [i1, -1]].forEach(function (m, n) {
      var p = road.pts[m[0]], q = road.pts[m[0] + m[1]], d = Math.atan2(q[0] - p[0], q[1] - p[1]), c2 = Math.cos(d), s2 = Math.sin(d), mx = p[0] - s2 * 0.25, mz = p[1] - c2 * 0.25, yb0 = p[2] + clear + 2.1, topMax = yb0, wing = [5.1, 5.1];
      [-1, 1].forEach(function (sd, si) {
        while (wing[si] > 1.6 && L.heightAt(mx + sd * (hw + wing[si]) * c2 + s2 * 0.6, mz - sd * (hw + wing[si]) * s2 + c2 * 0.6, true) < p[2] - 0.4) wing[si] -= 0.5;
        W.addBox({ x: mx + sd * (hw + 0.55) * c2, z: mz - sd * (hw + 0.55) * s2, y0: p[2] - 1, y1: p[2] + clear - 1.2, hx: 0.55, hz: 0.45, yaw: d, mat: 'stone', cover: true, kind: 'portal', see: false, deck: false });
        var wd = wing[si] + 0.1; W.addBox({ x: mx + sd * (hw + (wd + 1) / 2) * c2, z: mz - sd * (hw + (wd + 1) / 2) * s2, y0: p[2] - 1, y1: p[2] + clear + 2.2, hx: (wd - 1) / 2, hz: 0.35, yaw: d, mat: 'stone', cover: false, kind: 'portal', see: false, deck: false });
      });
      for (var u = -Math.ceil(hw + 4); u <= Math.ceil(hw + 4); u++) { var uu = u * (hw + 4) / Math.ceil(hw + 4); topMax = Math.max(topMax, L.heightAt(mx + s2 * 1.2 + uu * c2, mz + c2 * 1.2 - uu * s2, true) + 0.3); }
      if (topMax > yb0 + 0.5) W.addBox({ x: mx + s2 * 0.5, z: mz + c2 * 0.5, y0: yb0, y1: topMax, hx: hw + 4, hz: 0.6, yaw: d, mat: 'stone', kind: 'portal' });
      W.addBox({ x: mx, z: mz, y0: p[2] + clear - 1.3, y1: p[2] + clear + 2.2, hx: hw + 5, hz: 0.4, yaw: d, mat: 'stone', kind: 'portal' });
      portal(p[0] - s2 * 0.62, p[1] - c2 * 0.62, p[2], -s2, -c2, hw, clear, hw + wing[1], hw + wing[0]); K.MOUTHS.push([p[0], p[1]]);
    });
  };
  // the front of a tunnel: coursed stone with a segmental arch, its ring of long blocks, a cornice and a plate
  // (e0, e1: how far it reaches to either side)
  function portal(x, z, y, nx, nz, hw, clear, e0, e1) {
    var F = frame(x, z, 0, 0, nx, nz), rise = 1.45, ys = y + clear - rise, top = y + clear + 1.75, ends = [e0 || hw + 5.1, e1 || hw + 5.1], a = Cv('#c9c3b6', 1), b = Cv('#c2bbac', 0.95), ring = Cv('#d6d0c2', 1);
    K.courses(F, -ends[0], ends[1], y - 1, top, 0.6, a, b, { mat: 'stone', arch: { u: 0, y: ys, w: hw * 2, rise: rise } });
    [-1, 1].forEach(function (sd, si) {
      var E = ends[si];
      Q.jamb('stone', F, sd * hw, y - 1, ys, -sd, -0.635, 0, b, 'shell', 1.5);   // (as deep as the tunnel's own lining begins, .62 behind: no slit of sky between the two)
      Q.jamb('stone', F, sd * E, y - 1, top, sd, -1.3, 0, b, 'shell', 1.5);
      fbox('dressed', F, sd * (hw + 0.36), y - 1, 0.72, ys - y + 1, 0.14, ring, 'shell', 0, { uvs: 1.5, ao: 0.25 });
      fbox('dressed', F, sd * (hw + 0.33), ys - 0.14, 0.92, 0.28, 0.24, ring, 'shell', 0, { uvs: 1.5, ao: 0, bottom: true });
      fbox('stone', F, sd * (E - 0.55), y - 1, 1.1, top - y + 1, 0.22, a, 'shell', 0, { uvs: 1.5, ao: 0.25 });   // the corners stand forward
      fbox('dressed', F, sd * (E - 0.55), y - 1, 1.24, 1.55, 0.3, ring, 'shell', 0, { uvs: 1.5, ao: 0.25 });
    });
    Q.soffit('dressed', F, 0, ys, Q.arc(hw * 2, rise, 16), -0.635, 0, b, 'shell', 1.5);
    K.rib('dressed', F, 0, ys, hw * 2, rise, 0.7, 0.14, ring, { n: 21, alt: Cv('#bdb5a4', 0.95), cls: 'shell' });
    fbox('dressed', F, 0, ys + rise - 0.1, 0.62, 0.98, 0.26, ring, 'shell', 0, { uvs: 1.5, ao: 0, bottom: true });
    var L = fp(F, -ends[0] - 0.1, 0, 0), R = fp(F, ends[1] + 0.1, 0, 0), up = Q.fit(Q.CORNICE, 0.8);
    K.run('dressed', [[L.x, L.z], [R.x, R.z]], top - 0.02, up, ring, { open: true, cls: 'shell' });
    fbox('stone', F, (ends[1] - ends[0]) / 2, top + 0.55, ends[0] + ends[1] + 0.2, 0.42, 0.62, a, 'shell', -0.6, { uvs: 1.5, ao: 0 });
    fbox('stone', F, (ends[1] - ends[0]) / 2, y + clear + 0.2, ends[0] + ends[1] - 0.1, 2.0, 0.95, b, 'shell', -1.02, { uvs: 1.5, ao: 0.2 });   // the back of it, seen from the hill
    // its name, cut in a slab over the keystone
    fbox('dressed', F, 0, top - 0.78, 2.5, 0.66, 0.1, ring, 'detail', 0, { uvs: 1.5, ao: 0, bottom: true }); K.signFace(F, 0, top - 0.45, 2.3, 0.5, 14, 0.106);
  }

  // the mouth of a tunnel that is shut: its portal, an iron gate across it
  K.deadEnd = function (x, z, y, nx, nz) {
    portal(x, z, y, nx, nz, 4.1, 5.2); var F = frame(x, z, 0, 0, nx, nz);
    RP.Open.add(F, 0, y, 8.2, 5.2, 'grille', { rise: 1.45, edge: 0, deep: 1.6, col: C('#2c2f31'), wall: new T.Color(0.42, 0.39, 0.33) });
  };

  // A tall stone bridge over a gorge: one round arch from cliff to cliff, its haunches opened by smaller arches so the
  // sea and the sky show through. The deck (what cars and people stand on) follows the road's own points; the arch under
  // it is straight. opts: at (metres along the straight line between its ends to the arch's middle), r (the arch's
  // radius), foot (the height it springs from), small ([metres from the middle, width] of the openings on either side)
  K.bridge = function (L, road, opts) {
    var i0 = road.bridge[0], i1 = road.bridge[1], w = road.w, way = road.pts.slice(i0, i1 + 1), A = way[0], E = way[way.length - 1], len = Math.hypot(E[0] - A[0], E[1] - A[1]), ux = (E[0] - A[0]) / len, uz = (E[1] - A[1]) / len;
    var at = opts.at, R = opts.r, ys = opts.foot, top = Math.min(A[2], E[2]) - 1.12, hb = w / 2 + 0.42, mx = A[0] + ux * at, mz = A[1] + uz * at, k, i;
    var wall = Cv('#d2cdc2', 1), pale = Cv('#ddd8cd', 1), dim = wall.clone().multiplyScalar(0.72), tone = ['#ddd8cd', '#cfc9bc', '#d8d1c2', '#c9c5ba'].map(function (h) { return Cv(h, 1); });
    // the deck: what one stands on, and its two parapets
    for (k = i0; k < i1; k++) {
      var a = road.pts[k], b = road.pts[k + 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[0] - a[0], b[1] - a[1]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, c = Math.cos(dir), s = Math.sin(dir), ym = (a[2] + b[2]) / 2;
      W.addBox({ x: cx, z: cz, y0: ym - 1.5, y1: Math.max(a[2], b[2]), hx: w / 2 + 0.8, hz: Ln / 2 + 0.15, yaw: dir, mat: 'stone', ramp: [a[2], b[2]], deck: true, kind: 'bridge' });
      [-1, 1].forEach(function (sd) {
        var ox = sd * (w / 2 + 0.5) * c, oz = -sd * (w / 2 + 0.5) * s, F = frame(cx + ox, cz + oz, 0, 0, sd * c, -sd * s), n = Math.floor(Ln / 1.15);
        W.addBox({ x: cx + ox, z: cz + oz, y0: ym - 1.5, y1: ym + 1.05, hx: 0.25, hz: Ln / 2 + 0.15, yaw: dir, mat: 'stone', cover: true, kind: 'parapet' });
        K.RUNS.push({ a: [a[0] + ox, a[1] + oz, a[2]], b: [b[0] + ox, b[1] + oz, b[2]], h: 0.95, deep: 0.25, t: 0.46, hang: true });
        for (i = 0; i < n; i++) fbox('dressed', F, (i + 0.5) / n * Ln - Ln / 2, ym - 1.0, 0.38, 0.46, 0.46, tone[(i + k) % 4], 'detail', -0.04, { uvs: 1.5, ao: 0.2, bottom: true, noTop: true });   // the stones that carry its edge
      });
    }
    var o = w / 2;   // a course of long stones along either edge
    [1, -1].forEach(function (sd) { var sec = [[o - 0.12, -0.02], [o + 0.98, -0.02], [o + 0.98, -0.2], [o + 1.06, -0.26], [o + 1.06, -0.5], [o + 0.42, -0.56], [o + 0.42, -1.16]].map(function (q) { return [q[0] * sd, q[1]]; }); if (sd < 0) sec.reverse(); swept('dressed', way, sec, pale, 1.5); });

    // the great arch: thinner at its crown than at its feet
    var N = 66, dr = (2.0 * 2.0 + 4 * R - Math.pow(1.3, 2) - 2.6 * R) / (2 * (R + 1.3)), Ro = R + 1.3 + dr, In = [], Ou = [], q;   // (its back is a circle about a point dr lower)
    for (i = 0; i <= N; i++) { q = (i / N - 0.5) * PI; var co = Math.cos(q), r = -dr * co + Math.sqrt(Ro * Ro - dr * dr * (1 - co * co)); In.push([R * Math.sin(q), R * co]); Ou.push([r * Math.sin(q), r * co]); }
    function back(u) { return ys - dr + Math.sqrt(Math.max(0, Ro * Ro - u * u)); }
    var U = frame(mx, mz, 0, 0, -uz, ux);
    Q.soffit('stone', U, 0, ys, In, -hb, hb, dim, 'shell', 1.5);
    var holes = []; opts.small.forEach(function (h) { holes.push([-h[0] - h[1] / 2, -h[0] + h[1] / 2], [h[0] - h[1] / 2, h[0] + h[1] / 2]); }); holes.sort(function (a, b) { return a[0] - b[0]; });
    // the back of the arch, where one sees it through the openings, and each opening's own sides and vault
    var bk = B.bucket('stone', mx, mz, 'shell'), us = 1.5;
    holes.forEach(function (h) {
      var hw = (h[1] - h[0]) / 2, u = (h[0] + h[1]) / 2, sp = top - 1.25 - hw, arc = Q.arc(hw * 2, hw, 12), m = 6;
      for (i = 0; i < m; i++) { var a = h[0] + (h[1] - h[0]) * i / m, b = h[0] + (h[1] - h[0]) * (i + 1) / m; B.quad(bk, fp(U, a, back(a), hb), fp(U, b, back(b), hb), fp(U, b, back(b), -hb), fp(U, a, back(a), -hb), [a / us, 0, b / us, 0, b / us, 2 * hb / us, a / us, 2 * hb / us], wall); }
      Q.soffit('stone', U, u, sp, arc, -hb, hb, dim, 'shell', us);
      [[h[0], 1], [h[1], -1]].forEach(function (e) { var y0 = back(e[0]) - 0.1; Q.jamb('stone', U, e[0], y0, sp, e[1], -hb, hb, wall.clone().multiplyScalar(0.84), 'shell', us); });
    });
    [1, -1].forEach(function (sd) {
      var F = frame(mx, mz, -uz * hb * sd, ux * hb * sd, -uz * sd, ux * sd), P = function (p, z) { return fp(F, p[0], ys + p[1], z); }, dep = 0.14;
      // its ring of cut stones, no two next to each other quite alike
      var rg = B.bucket('dressed', mx, mz, 'shell'), run = 0;
      for (i = 0; i < N; i++) {
        var key = Math.abs(i - (N - 1) / 2) < 1, d = key ? dep + 0.14 : dep, cc = tone[(i * 7 + (sd > 0 ? 0 : 2)) % 4], l = Math.hypot(Ou[i + 1][0] - Ou[i][0], Ou[i + 1][1] - Ou[i][1]), t0 = Math.hypot(Ou[i][0] - In[i][0], Ou[i][1] - In[i][1]);
        var uv = [run / us, 0, (run + l) / us, 0, (run + l) / us, t0 / us, run / us, t0 / us]; run += l + 0.37;
        B.quad(rg, P(In[i], d), P(In[i + 1], d), P(Ou[i + 1], d), P(Ou[i], d), uv, cc);
        B.quad(rg, P(Ou[i], d), P(Ou[i + 1], d), P(Ou[i + 1], -0.02), P(Ou[i], -0.02), uv, cc);
        B.quad(rg, P(In[i], -0.02), P(In[i + 1], -0.02), P(In[i + 1], d), P(In[i], d), uv, cc.clone().multiplyScalar(0.72));
      }
      // the wall between it and the deck, down to the rock at both ends
      var cuts = []; for (i = -44; i <= 44; i++) cuts.push(i * 0.75); holes.forEach(function (h) { for (var j = 0; j < 13; j++) cuts.push((h[0] + h[1]) / 2 + (h[1] - h[0]) / 2 * Math.sin((j / 12 - 0.5) * PI)); });
      var e0 = sd > 0 ? -at - 0.5 : -(len - at) - 0.5, e1 = sd > 0 ? len - at + 0.5 : at + 0.5; cuts = cuts.filter(function (u) { return u > e0 + 0.05 && u < e1 - 0.05; }).concat([e0, e1]).sort(function (a, b) { return a - b; });
      function low(u) {
        if (Math.abs(u) < Ou[N][0] - 0.02) return back(u);
        var g = 1e9; for (var j = -1; j < 2; j++) { var f = fp(F, u + j, 0, 0); g = Math.min(g, W.terrainH(f.x, f.z), W.terrainH(f.x + F.nx * 2, f.z + F.nz * 2)); } return Math.min(top - 0.3, g - 1.5);
      }
      for (i = 0; i < cuts.length - 1; i++) {
        var a = cuts[i], b = cuts[i + 1], m = (a + b) / 2; if (b - a < 0.02) continue;
        var h = holes.filter(function (h) { return m > h[0] && m < h[1]; })[0], la, lb;
        if (h) { var hw = (h[1] - h[0]) / 2, c0 = (h[0] + h[1]) / 2, y = function (u) { return top - 1.25 - hw + Math.sqrt(Math.max(0, hw * hw - (u - c0) * (u - c0))); }; la = y(a); lb = y(b); }
        else { la = low(a); lb = low(b); if ((Math.abs(a) < Ou[N][0] - 0.02) !== (Math.abs(b) < Ou[N][0] - 0.02)) la = lb = Math.min(la, lb); }
        B.quad(bk, fp(F, a, la, 0), fp(F, b, lb, 0), fp(F, b, top, 0), fp(F, a, top, 0), [a / us, la / us, b / us, lb / us, b / us, top / us, a / us, top / us], wall);
      }
      holes.forEach(function (h) { var hw = (h[1] - h[0]) / 2; K.rib('dressed', F, (h[0] + h[1]) / 2, top - 1.25 - hw, hw * 2, hw, 0.42, 0.07, pale, { n: 13, alt: tone[1], cls: 'shell' }); [h[0] - 0.02, h[1] + 0.02].forEach(function (u, j) { fbox('dressed', F, u + (j ? 0.24 : -0.24), top - 1.25 - hw - 0.24, 0.62, 0.24, 0.12, pale, 'detail', 0, { uvs: 1.5, ao: 0, bottom: true }); }); });
      // a broad pier up either side of the arch, on a foot of heavier stones
      [-1, 1].forEach(function (e) {
        var u = e * (Ou[N][0] - 0.1), p = fp(F, u, 0, 0); fbox('stone', F, u, ys - 0.02, 2.2, top - ys + 0.02, 0.34, wall, 'shell', -0.02, { uvs: 1.5, ao: 0, noTop: true });
        fbox('dressed', F, u, top - 0.5, 2.5, 0.5, 0.46, pale, 'shell', -0.02, { uvs: 1.5, ao: 0, bottom: true });
        fbox('dressed', F, u - e * 0.4, ys - 0.5, 3.6, 0.52, 0.6, pale, 'shell', -0.02, { uvs: 1.5, ao: 0, bottom: true });
      });
    });
    // the feet stand on blocks let into the rock
    var yaw = Math.atan2(-uz, ux);
    [-1, 1].forEach(function (e) { var u = e * (R + 2.4), x = mx + ux * u, z = mz + uz * u; B.box('stone', x, -7, z, 5.0, ys + 6.5, hb * 2 + 0.7, yaw, { col: wall, uvs: 1.5, cls: 'shell', collide: 'stone', kind: 'pier', ao: 0.3 }); });
  };

  // ------------------------------------------------------------------ mirrors, signs, stones
  // a picture of the 'roadsigns' sheet (4 by 4; 12 and 14 are two cells wide) on a face: centre u, y, size w by h
  K.signFace = function (F, u, y, w, h, i, out) {
    var c = i % 4, r = Math.floor(i / 4), cw = i > 11 ? 2 : 1, e = 0.004, u0 = c / 4 + e, u1 = (c + cw) / 4 - e, v0 = 1 - (r + 1) / 4 + e, v1 = 1 - r / 4 - e; if (cw > 1) { v0 += 0.0625; v1 -= 0.0625; }
    B.quad(B.bucket('roadsign', F.x, F.z, 'detail'), fp(F, u - w / 2, y - h / 2, out), fp(F, u + w / 2, y - h / 2, out), fp(F, u + w / 2, y + h / 2, out), fp(F, u - w / 2, y + h / 2, out), [u0, v0, u1, v0, u1, v1, u0, v1], WHITE);
  };
  var STEEL = C('#8f9497');
  function pole(x, z, y, h) { B.geo('metal', B.geos.cyl8, x, y - 0.3, z, 0, 0.065, h + 0.3, 0.065, STEEL, { cls: 'detail' }); }
  // kind 0-3 a triangle, 4-6 a disc, 7-11 a plate. (nx, nz): the way it faces
  function sign(x, z, y, nx, nz, i, h) {
    var F = frame(x, z, 0, 0, nx, nz), k, o = 0.05, c = (i % 4 + 0.5) / 4, v = 1 - (Math.floor(i / 4) + 0.5) / 4, yy = y + (h || 2.35), P = [];
    pole(x, z, y, (h || 2.35) + 0.25);
    if (i < 4) P = [[-0.45, -0.3], [0.45, -0.3], [0, 0.48]]; else if (i < 7) for (k = 0; k < 14; k++) P.push([Math.cos(k / 14 * 2 * PI) * 0.31, Math.sin(k / 14 * 2 * PI) * 0.31]); else { k = i === 7 ? 0.36 : 0.3; P = [[-k, -k], [k, -k], [k, k], [-k, k]]; }
    var s = 0.25 / (i < 4 ? 1 : i < 7 ? 0.7 : 2.2 * k);   // (what one cell of the sheet measures: a metre for triangles, 70 cm for discs)
    for (k = 1; k < P.length - 1; k++) {
      var a = P[0], b = P[k], d = P[k + 1], uv = function (p) { return [c + p[0] * s, v + (p[1] - (i < 4 ? 0.09 : 0)) * s]; }, q = [a, b, d].map(uv);
      B.tri(B.bucket('roadsign', x, z, 'detail'), fp(F, a[0], yy + a[1], o), fp(F, b[0], yy + b[1], o), fp(F, d[0], yy + d[1], o), [q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1]], WHITE);
      B.tri(B.bucket('metal', x, z, 'detail'), fp(F, d[0], yy + d[1], o - 0.012), fp(F, b[0], yy + b[1], o - 0.012), fp(F, a[0], yy + a[1], o - 0.012), [0, 0, 1, 0, 1, 1], STEEL);
    }
  }
  // a long plate on two posts (cell 12 of the sheet)
  K.guide = function (x, z, y, nx, nz, i) {
    var F = frame(x, z, 0, 0, nx, nz), h = 1.42; [-0.7, 0.7].forEach(function (u) { var p = fp(F, u, 0, 0); pole(p.x, p.z, y, h + 0.4); });
    fbox('metal', F, 0, y + h - 0.24, 1.9, 0.48, 0.03, STEEL, 'detail', 0.035, { ao: 0, bottom: true }); K.signFace(F, 0, y + h, 1.86, 0.45, i, 0.069);
  };
  // the round kerb of a bed left open in paving
  K.kerb = function (x, z, y, r) { B.geo('dressed', lathe('kerb', [[1.1, -0.2], [1.1, 0.13], [1.08, 0.15], [0.94, 0.15], [0.92, 0.13], [0.92, -0.2]], 22), x, y, z, 0, r, 1, r, STONE, { cls: 'shell', uScale: r * 4, vScale: 0.6, uvs: 1.6 }); };
  // The bed of a tree that stands in paving: a round kerb with earth in it, level, so on a slope its lower side is a small
  // wall. Returns the height of the earth, or null where the ground is too steep for one.
  K.BEDS = [];
  K.treeBed = function (x, z, r, y) {
    var lo = 1e9, hi = -1e9, i, n = 16, h; for (i = 0; i < 8; i++) { h = y == null ? W.terrainH(x + Math.cos(i * PI / 4) * r * 1.1, z + Math.sin(i * PI / 4) * r * 1.1) : y; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 0.8) return null;
    K.quiet(function () { K.kerb(x, z, hi, r); if (hi - lo > 0.12) B.geo('dressed', lathe('kerbwall', [[1.1, -1], [1.1, 0]], 22), x, hi, z, 0, r, 1, r, STONE, { cls: 'shell', uScale: r * 4, vScale: 0.62, uvs: 1.6 }); });
    var bk = B.bucket('earth', x, z, 'detail'), e = hi + 0.09, c = { x: x, y: e + 0.05, z: z }, P = []; for (i = 0; i <= n; i++) P.push({ x: x + Math.cos(i / n * PI * 2) * r * 0.95, y: e - 0.02, z: z + Math.sin(i / n * PI * 2) * r * 0.95 });
    for (i = 0; i < n; i++) { var a = P[i + 1], b = P[i]; B.tri(bk, c, a, b, [c.x / 1.7, c.z / 1.7, a.x / 1.7, a.z / 1.7, b.x / 1.7, b.z / 1.7]); }
    if (hi - lo > 0.2) W.addBox({ x: x, z: z, y0: lo - 0.3, y1: hi + 0.1, hx: r * 0.85, hz: r * 0.85, mat: 'stone', kind: 'bed' });
    K.BEDS.push([x, z, r]); return e;
  };
  // the round mirror on the outside of a blind bend
  function mirror(x, z, y, nx, nz) {
    var yaw = Math.atan2(nx, nz), o = { cls: 'detail', pitch: PI / 2 + 0.12 }; pole(x, z, y, 2.5);
    var px = x + nx * 0.07, pz = z + nz * 0.07;
    B.geo('paint', lathe('mirrorRim', [[0.86, -0.06], [1, -0.02], [1.02, 0.05], [0.95, 0.09], [0.9, 0.05]], 20), px, y + 2.45, pz, yaw, 0.44, 0.7, 0.44, C('#b8321f'), o);
    B.geo('mirror', lathe('mirrorFace', [[0.92, 0.02], [0.8, 0.07], [0.6, 0.115], [0.35, 0.15], [0.001, 0.165]], 20), px, y + 2.45, pz, yaw, 0.44, 0.7, 0.44, C('#dfe6ea'), o);
    B.geo('metal', lathe('mirrorBack', [[0.001, -0.1], [0.6, -0.09], [0.88, -0.05]], 14), px, y + 2.45, pz, yaw, 0.44, 0.7, 0.44, STEEL, o);
  }
  // a road's furniture, by its line. o: from, to (x along the coast), clear(x) leave this place alone
  K.roadside = function (road, o) {
    K.keepDraws(0, function () {
      var P = curve(road.pts, CORNER), n = P.length, i, k, run = 0, w = road.w / 2, km = 0, last = -99, r = M.rng(31);
      for (i = 0; i < n; i++) { var q = P[Math.min(n - 1, i + 1)], p = P[Math.max(0, i - 1)], l = Math.hypot(q.x - p.x, q.z - p.z); P[i].dx = (q.x - p.x) / l; P[i].dz = (q.z - p.z) / l; P[i].s = i ? P[i - 1].s + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) : 0; }
      function ok(p) { var sg = road.segs[p.k]; return p.x > o.from && p.x < o.to && !sg.tunnel && !sg.bridge && !o.clear(p.x); }
      function put(p, side, off) { var sx = -p.dz * side, sz = p.dx * side; return [p.x + sx * (w + off), p.z + sz * (w + off)]; }   // side 1: to the right of someone driving east (the sea)
      function base(q) { return W.terrainH(q[0], q[1]); }
      for (i = 6; i < n - 8; i++) {
        p = P[i]; if (!ok(p)) continue;
        var a = P[i - 6], b = P[i + 6], turn = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz);   // over about 24 m
        // a blind bend: the hill inside it. The mirror stands on the outside
        if (Math.abs(turn) > 0.36 && p.s - last > 55) {
          var g = put(p, turn > 0 ? -1 : 1, turn > 0 ? 0.5 : 0.78), nx = turn > 0 ? -p.dz : p.dz, nz = turn > 0 ? p.dx : -p.dx; last = p.s;
          mirror(g[0], g[1], base(g) > p.y - 1 ? base(g) : p.y, nx, nz);
          // the triangle that warns of it on either side
          [[-22, 1], [22, -1]].forEach(function (e) { var j = M.clamp(i + e[0], 0, n - 1), t = P[j]; if (!ok(t)) return; var h = put(t, e[1], e[1] > 0 ? 0.74 : 0.42); sign(h[0], h[1], t.y, -t.dx * e[1], -t.dz * e[1], 0); });
        }
        // white posts with a reflector along the hill's side, where no wall stands there and the verge is level
        if (Math.floor(p.s / 24) !== Math.floor(P[i - 1].s / 24)) { g = put(p, -1, 0.62); var gy = base(g); if (Math.abs(gy - p.y) < 0.35 && !K.RUNS.some(function (w) { return w.up && K.segDist(g[0], g[1], w.a[0], w.a[1], w.b[0], w.b[1]).d < 1.6; }) && !K.MOUTHS.some(function (m) { return Math.hypot(m[0] - g[0], m[1] - g[1]) < 9; })) post(g[0], g[1], gy, p.dx, p.dz); }
        if (Math.floor(p.s / 500) > km) { km = Math.floor(p.s / 500); g = put(p, -1, 0.4); stone(g[0], g[1], p.y, p.dx, p.dz, 10 + km % 2); }
        else if (Math.floor(p.s / 210) !== Math.floor(P[i - 1].s / 210) && p.s - last > 30) { var e = r() < 0.5 ? 1 : -1; g = put(p, e, e > 0 ? 0.74 : 0.42); sign(g[0], g[1], p.y, -p.dx * e, -p.dz * e, [4, 1, 5, 4, 1][Math.floor(r() * 5)]); }
      }
    }, 0.61);
  };
  function post(x, z, y, dx, dz) {
    var yaw = Math.atan2(dx, dz), o = { cls: 'detail', ao: 0 }; o.col = C('#e4e2da'); B.box('paint', x, y - 0.3, z, 0.12, 1.14, 0.07, yaw, { col: o.col, cls: 'detail', ao: 0.3 });
    B.box('paint', x, y + 0.6, z, 0.126, 0.18, 0.076, yaw, { col: C('#22262a'), cls: 'detail', ao: 0 });
    [-1, 1].forEach(function (e) { B.box('metal', x + dx * e * 0.039, y + 0.64, z + dz * e * 0.039, 0.05, 0.1, 0.006, yaw, { col: C(e > 0 ? '#d8dfe2' : '#e08a2a'), cls: 'detail', ao: 0 }); });
  }
  // a kilometre stone: a white block with a round head
  function stone(x, z, y, dx, dz, i) {
    var yaw = Math.atan2(-dx, -dz); B.box('paint', x, y - 0.4, z, 0.44, 0.98, 0.2, yaw, { col: C('#dcd8cc'), cls: 'detail', ao: 0.25, noTop: true });
    B.geo('paint', lathe('kmHead', [[0, 1], [1, 1], [1, -1], [0, -1]], 18), x, y + 0.58, z, yaw, 0.22, 0.1, 0.22, C('#dcd8cc'), { cls: 'detail', pitch: PI / 2 });
    [[-dx, -dz], [dx, dz]].forEach(function (n) { K.signFace(frame(x, z, 0, 0, n[0], n[1]), 0, y + 0.42, 0.36, 0.36, i, 0.104); });
  }
})();
