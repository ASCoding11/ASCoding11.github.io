/*
 * The street network (RP.Roads): 10,800 pieces of street between 6,900 junctions, from the City's own centre lines, with their names,
 * directions, lanes, lights and the bridges' decks. Made by tools/city/graph.py (assets/city/roads.json).
 *
 *   RP.Roads.E[i]   a piece of street: { i, a, b: its junctions, P: [x, z, x, z ...] its middle from a to b, Y: [y ...] (decks only),
 *                   S: [metres along it at each point], L: metres, name, wl, wr, w: metres from the middle to the left and right curb
 *                   and between them, f, r: how far to the right of the middle each lane runs, those from a to b and those from b to a
 *                   (nearest the middle first; empty: one-way), park: 1 cars parked on the left of a to b, 2 on the right, 3 both,
 *                   v: speed limit in m/s, da, db: metres at each end that belong to the junction, sa, sb: metres at each end up to
 *                   the far side of the crossing (stop lines are 1.3 m further), ok: true where traffic may go, cut: true when no street leads there,
 *                   kind: 'street' | 'highway' | 'ramp' | 'deck' (bridges, viaducts) | 'park' (Central Park's drives) }
 *   RP.Roads.N[i]   a junction: { i, x, z, y, e: [numbers of its pieces of street], sig: true when it has lights }
 *   RP.Roads.cuts   where the four bridges are shut, over the middle of the East River: [{ name, e, s: metres along it, x, y, z, yaw: the way across, hw: half its width }]
 *   over(x, z)      how many metres past that line a place is (below 0: on Manhattan's side, where the whole game happens). Streets beyond have e.far
 *   RP.Roads.decks  the bridges and viaducts: { name, style, rail, hw: half their width, e: its piece of street }
 *
 *   near(x, z, r)          the pieces of street within r metres, nearest first: [{ e, s: metres along it, d: metres from its middle }]
 *   at(e, s, off, out)     s metres along e and off metres to the right of its middle, facing from a to b: { x, y, z, yaw }
 *   lane(e, dir, n)        how far to the right of the middle lane n runs (0: the one nearest the middle), dir 1: a to b, -1: b to a
 *   next(e, dir)           where you can go on at the end of e: [{ e, dir, turn: -1 left … 0 straight on … 1 right (sine) , back }]
 *   snap(x, z, yaw, r, y)  the lane nearest a place that goes most nearly that way (yaw may be left out): { e, s, dir, n, off, x, y, z, yaw }; y: how high you are, so that the road above or below isn't taken for yours
 *   route(x0, z0, x1, z1, y0, y1, foot)  the way there by car (the heights may be left out), keeping to one-way streets (foot: walking, any way but never along a highway): { P: [x, z ...], L: metres, E: [[e, dir] ...] } or null
 *   name(x, z)             the street you're in: 'Broadway'. corner(x, z): 'Broadway & W 45 St'
 *   ends(e, dir)           what waits at the end of e going dir: 'lights' | 'stop' | '' (nothing: go on, or give way when turning)
 *   signal(n, e, t)        what the lights of junction n show to traffic that comes along e at time t (RP.G.time): 'go' | 'amber' | 'stop',
 *                          or null without lights. walk(n, e, t): may people cross e at n: 'walk' | 'flash' | 'wait'
 *   deck(x, z, y)          the height of the deck there that is at or below y (+ 0.6 m), or null
 */
(function () {
  'use strict';
  var M = RP.M, R = RP.Roads = { E: [], N: [], decks: [] }, CELL = 64, cells = new Map(), deckCells = new Set();
  var sE, sX, sZ, sU, sV, sS, sL, KIND = ['street', 'highway', 'ramp', 'deck', 'park'], VERSION = 35;   // the straight bits: piece, start, direction, metres along, length
  R.load = function () { return fetch('assets/city/roads.json?v=' + VERSION).then(function (r) { return r.json(); }).then(read); };
  function read(D) {
    var i, j, k, n = D.N.length / 4, seg = 0; R.names = D.names; R.decks = D.decks;
    for (i = 0; i < n; i++) R.N.push({ i: i, x: D.N[i * 4] / 10, z: D.N[i * 4 + 1] / 10, y: D.N[i * 4 + 2] / 10, e: [], sig: D.N[i * 4 + 3] > 0, off: (D.N[i * 4 + 3] - 1) / 10 });
    for (i = 0; i < D.E.length; i++) {
      var q = D.E[i], a = R.N[q[0]], b = R.N[q[1]], dk = q[3] === 3, st = dk ? 3 : 2, inner = q[18], m = inner.length / st + 2, P = new Float32Array(m * 2), Y = dk ? new Float32Array(m) : null, S = new Float32Array(m), x = D.N[q[0] * 4], z = D.N[q[0] * 4 + 1], y = D.N[q[0] * 4 + 2];
      P[0] = a.x; P[1] = a.z; if (dk) Y[0] = a.y;
      for (j = 1; j < m - 1; j++) { k = (j - 1) * st; x += inner[k]; z += inner[k + 1]; P[j * 2] = x / 10; P[j * 2 + 1] = z / 10; if (dk) { y += inner[k + 2]; Y[j] = y / 10; } }
      P[m * 2 - 2] = b.x; P[m * 2 - 1] = b.z; if (dk) Y[m - 1] = b.y;
      if (q[19]) { P = P.slice(q[19] & 1 ? 2 : 0, m * 2 - (q[19] & 2 ? 2 : 0)); m = P.length / 2; S = new Float32Array(m); }   // (a ramp that begins (1), ends (2) beside its junction, on the lane of the drive it leaves or joins)
      var up = !dk && q[3] !== 1 && RP.Overpass && RP.Overpass.road(P); if (up) { P = up.P; Y = up.Y; m = Y.length; S = new Float32Array(m); }   // (a street that goes up on its own ground: overpass.js; the drive runs under it)
      for (j = 1; j < m; j++) S[j] = S[j - 1] + Math.hypot(P[j * 2] - P[j * 2 - 2], P[j * 2 + 1] - P[j * 2 - 1]);
      var e = { i: i, a: q[0], b: q[1], name: D.names[q[2]], kind: KIND[q[3]], ok: q[4] === 1, cut: q[4] < 0, wl: q[5] / 100, wr: q[6] / 100, w: (q[5] + q[6]) / 100, park: q[7], v: q[8] * 0.447, ca: q[9], cb: q[10], da: q[11] / 100, db: q[12] / 100, sa: q[13] / 100, sb: q[14] / 100, f: q[16].map(function (v) { return v / 100; }), r: q[17].map(function (v) { return v / 100; }), P: P, Y: Y, S: S, L: S[m - 1], beside: q[19] || 0 };
      if (dk) { var d = e.deck = D.decks[q[15]]; if (!d.es) { d.es = []; d.e = i; d.L = 0; } d.es.push(i); e.ds = d.L; d.L += e.L; }   // (a deck may be cut into pieces where ramps leave it: d.es, in their order; e.ds: metres along the deck where this one begins)
      if (up) { e.over = RP.Overpass.slab(P[(m >> 1) * 2], P[(m >> 1) * 2 + 1]); a.y = Y[0]; b.y = Y[m - 1]; }
      R.E.push(e); a.e.push(i); if (b !== a) b.e.push(i); seg += m - 1;
    }
    sE = new Int32Array(seg); sX = new Float32Array(seg); sZ = new Float32Array(seg); sU = new Float32Array(seg); sV = new Float32Array(seg); sS = new Float32Array(seg); sL = new Float32Array(seg); seg = 0;
    R.E.forEach(function (e) {
      for (var j = 0; j < e.S.length - 1; j++, seg++) {
        var x0 = e.P[j * 2], z0 = e.P[j * 2 + 1], dx = e.P[j * 2 + 2] - x0, dz = e.P[j * 2 + 3] - z0, l = Math.hypot(dx, dz) || 1e-6;
        sE[seg] = e.i; sX[seg] = x0; sZ[seg] = z0; sU[seg] = dx / l; sV[seg] = dz / l; sS[seg] = e.S[j]; sL[seg] = l;
        var pad = e.deck ? e.deck.hw + 1 : 0, gx0 = Math.floor((Math.min(x0, x0 + dx) - pad) / CELL), gx1 = Math.floor((Math.max(x0, x0 + dx) + pad) / CELL), gz0 = Math.floor((Math.min(z0, z0 + dz) - pad) / CELL), gz1 = Math.floor((Math.max(z0, z0 + dz) + pad) / CELL);
        for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) {
          if (!pad && l > CELL) { var cx = (gx + 0.5) * CELL - x0, cz = (gz + 0.5) * CELL - z0; if (Math.abs(cx * dz - cz * dx) / l > CELL * 0.75) continue; }   // (a long slanting bit: only the cells it runs through)
          var key = gx * 65536 + gz, L = cells.get(key); if (!L) cells.set(key, L = []); L.push(seg); if (pad) deckCells.add(key);
        }
      }
    });
    circle();
    SHUT.forEach(function (q) { R.E.forEach(function (e) { var a = R.N[e.a], b = R.N[e.b]; if (Math.hypot(a.x - q[0], a.z - q[1]) < 3 && Math.hypot(b.x - q[2], b.z - q[3]) < 3) e.ok = false; }); });
    ONE.forEach(function (g) { for (var i = 1; i < g.length; i++) { var q = g[i], b = null, m = 5; R.N.forEach(function (n) { var d = Math.hypot(n.x - q[0], n.z - q[1]); if (n.sig && d < m) { m = d; b = n; } }); if (b) b.off = (g[0] + q[2]) % ROUND; } });
    edge();
  }

  // ------------------------------------------------------------------ where the game ends
  // Everything happens on Manhattan. The edge is the middle of the East River (z, x of the line, from uptown to the harbour); the bridges are shut where they cross it, so nobody drives on
  // them (ok is false), nor on the ramps that lead nowhere else, nor beyond. js/city/edges.js puts up what shuts them and turns boats and swimmers round.
  var EDGE = [-5376, 2070, -4992, 2045, -4480, 2055, -4352, 1990, -4224, 1935, -4096, 1950, -3968, 2015, -3840, 2215, -3712, 2270, -3584, 2400, -3328, 2420, -3200, 2345, -2944, 2290, -2688, 2260, -2304, 2230, -1920, 2195, -1536, 2150, -1152, 2100, -768, 2070, -512, 2050,
    -256, 2035, 128, 2030, 512, 2015, 768, 1990, 896, 2005, 1152, 2110, 1408, 2215, 1536, 2295, 1664, 2285, 1920, 2380, 2048, 2485, 2176, 2735, 2304, 2820, 2560, 2925, 2816, 3020, 3072, 3110, 3328, 3190, 3584, 3255, 3840, 3295, 4096, 3335, 4224, 3310, 4352, 3200, 4480, 3085,
    4608, 2925, 4736, 2750, 4864, 2420, 4992, 2270, 5120, 2120, 5248, 1965, 5376, 1880, 5504, 1820, 5632, 1815, 5760, 1880, 5888, 1760, 6016, 1680, 6272, 1600, 6528, 1500, 7168, 1500], RAMPS = [10768, 10769, 10787, 10788];
  R.over = function (x, z) { var i = 0, n = EDGE.length - 4; while (i < n && z > EDGE[i + 2]) i += 2; var t = M.clamp((z - EDGE[i]) / (EDGE[i + 2] - EDGE[i]), 0, 1); return x - EDGE[i + 1] - (EDGE[i + 3] - EDGE[i + 1]) * t; };
  function edge() {
    R.cuts = []; R.E.forEach(function (e) {
      if (e.P[0] < 1450 && e.P[e.P.length - 2] < 1450) return; var a = R.over(e.P[0], e.P[1]), b = R.over(e.P[e.P.length - 2], e.P[e.P.length - 1]); if (a > 0 && b > 0) { e.far = true; e.ok = false; return; }
      if (a <= 0 && b > 0 && e.deck) { var s = 0, p = { x: 0, y: 0, z: 0, yaw: 0 }; while (s < e.L && R.over(R.at(e, s, 0, p).x, p.z) < 0) s += 2; if (/^Manhattan Br/.test(e.name)) R.at(e, s = 846, 0, p); /* the line runs through its tower's gate, too narrow to turn a car in: shut before it */ e.shut = s; e.ok = false; R.cuts.push({ name: e.name, e: e, s: s, x: p.x, y: p.y, z: p.z, yaw: p.yaw, hw: e.deck.hw }); }
    }); RAMPS.forEach(function (i) { R.E[i].ok = false; });
  }

  // all the pieces of a deck as one line, with a piece's own fields (P, Y, S, L and the first one's lanes)
  R.line = function (d) {
    if (d.line) return d.line; var A = d.es.map(function (i) { return R.E[i]; }), P = [], Y = [], S = [], o = {}, k; if (A.length < 2) return d.line = A[0];
    A.forEach(function (e, n) { for (var i = n ? 1 : 0; i < e.S.length; i++) { P.push(e.P[i * 2], e.P[i * 2 + 1]); Y.push(e.Y[i]); S.push(e.ds + e.S[i]); } }); for (k in A[0]) o[k] = A[0][k]; o.b = A[A.length - 1].b; o.P = P; o.Y = Y; o.S = S; o.L = d.L; o.all = A; return d.line = o;
  };
  // the edges of a deck s metres along it: [left, right] of its line. A ramp's change on the way (d.w, tools/city/fdrramps.py)
  R.span = function (d, s) {
    var w = d.w, a = 0, b; if (!w) return [-d.hw, d.hw]; b = w.length - 2; while (a < b) { var m = (a + b + 1) >> 1; if (w[m][0] <= s) a = m; else b = m - 1; }
    var p = w[a], q = w[a + 1], t = M.clamp((s - p[0]) / (q[0] - p[0] || 1e-6), 0, 1); return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  };

  // the nearest point of each piece within r: _hit collects them, one for each piece
  var _best = new Map();
  R.near = function (x, z, r) {
    _best.clear(); r = r || 30; var gx0 = Math.floor((x - r) / CELL), gx1 = Math.floor((x + r) / CELL), gz0 = Math.floor((z - r) / CELL), gz1 = Math.floor((z + r) / CELL), r2 = r * r;
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) {
      var L = cells.get(gx * 65536 + gz); if (!L) continue;
      for (var i = 0; i < L.length; i++) {
        var k = L[i], dx = x - sX[k], dz = z - sZ[k], t = dx * sU[k] + dz * sV[k]; t = t < 0 ? 0 : t > sL[k] ? sL[k] : t; var ex = dx - sU[k] * t, ez = dz - sV[k] * t, d2 = ex * ex + ez * ez; if (d2 > r2) continue;
        var h = _best.get(sE[k]); if (!h) _best.set(sE[k], h = { e: R.E[sE[k]], s: 0, d2: 1e9, side: 0, k: 0 }); if (d2 < h.d2) { h.d2 = d2; h.s = sS[k] + t; h.k = k; h.side = -dx * sV[k] + dz * sU[k]; }   // (side: right of a to b is positive)
      }
    }
    var out = Array.from(_best.values()); out.forEach(function (h) { h.d = Math.sqrt(h.d2); }); return out.sort(function (a, b) { return a.d2 - b.d2; });
  };
  R.at = function (e, s, off, out) {
    out = out || { x: 0, y: 0, z: 0, yaw: 0 }; var S = e.S, a = 0, b = S.length - 2, P = e.P; s = s < 0 ? 0 : s > e.L ? e.L : s;
    while (a < b) { var m = (a + b + 1) >> 1; if (S[m] <= s) a = m; else b = m - 1; }
    var l = S[a + 1] - S[a] || 1e-6, t = (s - S[a]) / l, dx = (P[a * 2 + 2] - P[a * 2]) / l, dz = (P[a * 2 + 3] - P[a * 2 + 1]) / l; off = off || 0;
    out.x = P[a * 2] + dx * l * t - dz * off; out.z = P[a * 2 + 1] + dz * l * t + dx * off; out.y = e.Y ? e.Y[a] + (e.Y[a + 1] - e.Y[a]) * t : 0; out.yaw = Math.atan2(dx, dz); return out;
  };
  R.lane = function (e, dir, n) { var l = dir > 0 ? e.f : e.r; return l.length ? l[Math.max(0, Math.min(l.length - 1, n || 0))] : 0; };
  R.next = function (e, dir) {
    var n = R.N[dir > 0 ? e.b : e.a], p = R.at(e, dir > 0 ? e.L : 0, 0), yaw = dir > 0 ? p.yaw : p.yaw + Math.PI, l = [], i, o, q, w;
    for (i = 0; i < n.e.length; i++) {
      o = R.E[n.e[i]];
      if (o.a === n.i && o.f.length && !(o === e && dir < 0)) { q = R.at(o, Math.min(6, o.L / 2), 0).yaw; w = M.wrap(q - yaw); l.push({ e: o, dir: 1, turn: -Math.sin(w), back: o === e || Math.cos(w) < -0.8 }); }
      if (o.b === n.i && o.r.length && !(o === e && dir > 0)) { q = R.at(o, Math.max(o.L - 6, o.L / 2), 0).yaw + Math.PI; w = M.wrap(q - yaw); l.push({ e: o, dir: -1, turn: -Math.sin(w), back: o === e || Math.cos(w) < -0.8 }); }
    }
    if (!l.some(function (q) { return q.e.ok; }) && (dir > 0 ? e.r : e.f).length) l.push({ e: e, dir: -dir, turn: 0, back: true });   // (a dead end: turn round)
    return l;
  };
  function linked(h) { return !h.e.cut; }
  R.snap = function (x, z, yaw, r, y) {   // (y: how high you are; a road more than 4 m above or below it only counts when there is no other)
    var L = R.near(x, z, r || 45).filter(linked), b = null, bs = 1e9; if (!L.length && !r) L = R.near(x, z, 160).filter(linked); if (!L.length && !r) L = R.near(x, z, 500).filter(linked);
    for (var i = 0; i < L.length; i++) {
      var h = L[i], e = h.e, a = Math.atan2(sU[h.k], sV[h.k]), up = y != null && Math.abs((e.Y ? R.at(e, h.s, 0, _d).y : 0) - y) > 4 ? 60 : 0; if (h.d > bs) break;
      [1, -1].forEach(function (dir) {
        var l = dir > 0 ? e.f : e.r, c = yaw == null ? 1 : Math.cos(yaw - (dir > 0 ? a : a + Math.PI));
        for (var n = 0; n < l.length; n++) { var d = Math.abs(h.side - l[n]) + Math.max(0, h.d - Math.abs(h.side)) + (1 - c) * 9 + (e.kind === 'park' ? 6 : 0) + up; if (d < bs) { bs = d; b = { e: e, s: h.s, dir: dir, n: n, off: l[n] }; } }
      });
    }
    if (!b) return null; R.at(b.e, b.s, b.off, b); if (b.dir < 0) b.yaw += Math.PI; return b;
  };
  function named(h) { return h.e.name && h.e.name !== 'Alley' && h.e.name !== 'Unnamed St'; }
  // (y: how high you are, if it matters: under a bridge you are on the street below it)
  R.name = function (x, z, y) { var L = R.near(x, z, 45), i, b = null, bs = 1e9; for (i = 0; i < L.length; i++) { var h = L[i], s = h.d - h.e.w * 0.5; if (named(h) && s < bs && !(y != null && Math.abs((h.e.Y ? R.at(h.e, h.s, 0, _d).y : 0) - y) > 5)) { bs = s; b = h; } } return b ? b.e.name : ''; };
  R.corner = function (x, z) {
    var a = R.name(x, z), L = R.near(x, z, 160), i, j, b = '', bs = 1e9; if (!a) return '';
    for (i = 0; i < L.length; i++) if (L[i].e.name === a) [L[i].e.a, L[i].e.b].forEach(function (n) { n = R.N[n]; var d = Math.hypot(n.x - x, n.z - z); if (d >= bs) return; for (j = 0; j < n.e.length; j++) { var o = R.E[n.e[j]]; if (o.name && o.name !== a && o.kind !== 'ramp' && named({ e: o })) { bs = d; b = o.name; } } });
    return b ? a + ' & ' + b : a;
  };

  // ------------------------------------------------------------------ the way there: A* over junctions, in seconds of driving
  // Going the wrong way up a one-way street is allowed but costs as much as a kilometre's detour, so there always is a way. A street
  // that cars don't use (closed to them, a dead end, a shut bridge) is only taken when the goal is in it.
  var g, from, stamp, mark = 0, heap = [], hk = [];
  function push(n, f) { var i = heap.length; heap.push(n); hk.push(f); while (i) { var p = (i - 1) >> 1; if (hk[p] <= f) break; heap[i] = heap[p]; hk[i] = hk[p]; i = p; } heap[i] = n; hk[i] = f; }
  function pop() { var n = heap[0], m = heap.pop(), f = hk.pop(), i = 0, l = heap.length; if (l) { for (;;) { var c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && hk[c + 1] < hk[c]) c++; if (hk[c] >= f) break; heap[i] = heap[c]; hk[i] = hk[c]; i = c; } heap[i] = m; hk[i] = f; } return n; }
  var walk = false;   // (a person on foot: any way along a street, through parks, never along a highway)
  function cost(e, dir, part) { if (walk) return (part == null ? 1 : part) * e.L / (e.kind === 'highway' || e.kind === 'ramp' ? 0.4 : 10); var ok = dir > 0 ? e.f.length : e.r.length, v = e.kind === 'highway' || e.kind === 'deck' ? 22 : e.w > 14 ? 14 : 10.5; return (part == null ? 1 : part) * (ok ? e.L / v : e.L / 3) * (e.kind === 'park' || !e.ok ? 4 : 1) + (ok ? 1.5 : 75) + (e.ok || part != null ? 0 : 90); }
  R.route = function (x0, z0, x1, z1, y0, y1, foot) { walk = !!foot;
    var A = R.snap(x0, z0, null, null, y0), B = R.snap(x1, z1, null, null, y1), n = R.N.length, i; if (!A || !B) return null;
    if (!g) { g = new Float32Array(n); from = new Int32Array(n); stamp = new Int32Array(n); }
    if (A.e === B.e && (walk || (B.s >= A.s && A.e.f.length) || (B.s <= A.s && A.e.r.length))) return line([[A.e, B.s >= A.s ? 1 : -1]], A, B);
    mark++; heap.length = hk.length = 0; var T = R.N, bx = B.x, bz = B.z, h = function (k) { return Math.hypot(T[k].x - bx, T[k].z - bz) / 22; };
    var seed = function (k, c, code) { if (stamp[k] !== mark || c < g[k]) { stamp[k] = mark; g[k] = c; from[k] = code; push(k, c + h(k)); } };
    seed(A.e.b, cost(A.e, 1, 1 - A.s / A.e.L), -2 - A.e.i * 2); seed(A.e.a, cost(A.e, -1, A.s / A.e.L), -3 - A.e.i * 2);
    var endB = cost(B.e, 1, B.s / B.e.L), endA = cost(B.e, -1, 1 - B.s / B.e.L), best = 1e9, bn = -1, bd = 1, guard = 0;
    while (heap.length && guard++ < 60000) {
      var f0 = hk[0], k = pop(); if (f0 >= best) break; if (f0 > g[k] + h(k) + 1e-3) continue;
      if (k === B.e.a && g[k] + endB < best) { best = g[k] + endB; bn = k; bd = 1; } if (k === B.e.b && g[k] + endA < best) { best = g[k] + endA; bn = k; bd = -1; }
      var nd = T[k];
      for (i = 0; i < nd.e.length; i++) {
        var e = R.E[nd.e[i]]; if (e.far || e.shut) continue; var dir = e.a === k ? 1 : -1, to = dir > 0 ? e.b : e.a, c = g[k] + cost(e, dir); if (stamp[to] === mark && c >= g[to] - 1e-4) continue;
        stamp[to] = mark; g[to] = c; from[to] = e.i * 2 + (dir > 0 ? 0 : 1); push(to, c + h(to));
      }
    }
    if (bn < 0) return null; var W = [[B.e, bd]], q = bn; guard = 0;
    while (guard++ < 5000) { var w = from[q]; if (w < 0) { w = -w - 2; W.unshift([R.E[w >> 1], w & 1 ? -1 : 1]); break; } e = R.E[w >> 1]; dir = w & 1 ? -1 : 1; W.unshift([e, dir]); q = dir > 0 ? e.a : e.b; }
    return line(W, A, B);
  };
  // the line to follow: the middle of the lanes that go your way, cut short at each junction so corners are clean
  function line(W, A, B) {
    var P = [], L = 0, p = { x: 0, y: 0, z: 0, yaw: 0 }, i, j;
    var put = function (e, s, o) { R.at(e, s, o, p); var n = P.length; if (n) { var d = Math.hypot(p.x - P[n - 2], p.z - P[n - 1]); if (d < 0.5) return; L += d; } P.push(p.x, p.z); };
    for (i = 0; i < W.length; i++) {
      var e = W[i][0], dir = W[i][1], l = dir > 0 ? e.f : e.r, o = 0, s0 = dir > 0 ? Math.min(e.da, e.L / 2) : Math.max(e.L - e.db, e.L / 2), s1 = dir > 0 ? Math.max(e.L - e.db, e.L / 2) : Math.min(e.da, e.L / 2); for (j = 0; j < l.length; j++) o += l[j] / l.length;
      if (i === 0) s0 = A.s; if (i === W.length - 1) s1 = B.s; var room = Math.min(25, Math.abs(s1 - s0) / 2);   // (a ramp that begins or ends beside the drive's middle: the line slants over to it)
      if (i < W.length - 1 && W[i + 1][0].beside & (W[i + 1][1] > 0 ? 1 : 2)) s1 -= dir * room; if (i && W[i - 1][0].beside & (W[i - 1][1] > 0 ? 2 : 1)) s0 += dir * room; put(e, s0, o);
      if (dir > 0) { for (j = 0; j < e.S.length; j++) if (e.S[j] > s0 && e.S[j] < s1) put(e, e.S[j], o); } else for (j = e.S.length - 1; j >= 0; j--) if (e.S[j] < s0 && e.S[j] > s1) put(e, e.S[j], o);
      put(e, s1, o);
    }
    return { P: P, L: L, E: W };
  }

  // ------------------------------------------------------------------ lights
  // A round of 90 s: the main street has 45 s green, 3 amber, 2 all red; the cross street 35, 3, 2. Along a one-way avenue each
  // corner turns green as somebody at 25 miles an hour gets there. ca, cb: 1 on the main street, 2 on the cross street, 3 a stop sign.
  var ROUND = 90;
  // no traffic there, from corner to corner: two bits of the ramps at 96th Street, one that cuts slanting across the lanes next to it, and one
  // that only leads round in a ring (the way on to the drive uptown is closed), so that nobody had room to turn
  var SHUT = [[1735.2, -4128.7, 1741.6, -4134], [1723.3, -4128.6, 1735.2, -4128.7]];
  // corners a car's length apart that are one junction keep one time: [seconds, [x, z, seconds later] ...]. E 96th Street at the FDR Drive: who
  // comes down the drive, and then who comes up it together with 96th Street, whose ways don't cross
  var ONE = [[0, [1722.5, -4141.3, 43], [1723.3, -4128.6, 0], [1735.2, -4128.7, 0], [1734.1, -4141.4, 0], [1741.6, -4134, 0]]];
  // Columbus Circle. One piece of it, 14 m long, is a park road on the map, so the ring was open there and everything beyond it (the north and west side,
  // Central Park West, Broadway uptown) had no traffic, while six lanes of 8th Avenue left by two single ones. Its lanes: metres from the middle of the
  // island, by the corner a piece begins at, as its roadway is on the aerial picture; js/city/paint.js asks again after it has set the lanes
  var RINGS = { x: -278.4, z: -1139.6, at: [[-276, -1098, 37, 40.5, 44, 47.5], [-251, -1108, 37, 40.5, 44, 47.5], [-241, -1121, 36.6, 40.2, 43.8, 47.3], [-238, -1137, 36.5, 40, 43.5], [-241, -1154, 36, 39.5, 43, 46.4], [-252, -1169, 36, 39.5, 43, 46.4], [-265, -1176, 35.5, 39, 42.5, 46],
    [-279, -1179, 35, 38.5], [-293, -1173, 36], [-306, -1165, 36], [-313, -1156, 36], [-317, -1147, 36, 39.5], [-318, -1141, 36, 39.5], [-319, -1135, 36.5, 40, 43.5, 47]] };
  R.ring = function () {
    R.N.forEach(function (n) { if (Math.hypot(n.x - RINGS.x, n.z - RINGS.z) < 150) n.by = true; });   // (n.circ: on the ring, n.by: near it; js/traffic.js has its own rules there)
    R.E.forEach(function (e) {
      if (e.name !== 'Columbus Cir') return; R.N[e.a].circ = R.N[e.b].circ = true; var d = e.r.length ? -1 : 1, n = R.N[d < 0 ? e.b : e.a], b = null, m = 2.5; RINGS.at.forEach(function (q) { var l = Math.hypot(q[0] - n.x, q[1] - n.z); if (l < m) { m = l; b = q; } }); if (!b) return;
      var c = R.at(e, e.L / 2, 0, {}), r = Math.hypot(c.x - RINGS.x, c.z - RINGS.z), p = R.at(e, e.L / 2, 1, {}), out = Math.hypot(p.x - RINGS.x, p.z - RINGS.z) > r ? 1 : -1, L = b.slice(2).map(function (x) { return (x - r) * out; }); if (d < 0) e.r = L; else e.f = L;
      e.wr = Math.max(e.wr, Math.max.apply(null, L) + 1.6); e.wl = Math.max(e.wl, 1.6 - Math.min.apply(null, L));   // (and the curbs lie outside of them)
    });
  };
  function circle() {
    var any = 0; R.E.forEach(function (e) { if (e.name === 'Columbus Cir' && e.kind === 'park') { e.kind = 'street'; any++; } }); if (!any) return; R.ring();
    // what can be reached from the streets that are in use, and leads back to them
    var S = [], B = [], a = new Uint8Array(R.N.length), b = new Uint8Array(R.N.length), i, use = function (e) { return e.kind !== 'park' && !e.cut; }; R.E.forEach(function (e) { if (e.ok) [e.a, e.b].forEach(function (n) { if (!a[n]) { a[n] = b[n] = 1; S.push(n); B.push(n); } }); });
    while (S.length) { i = S.pop(); R.N[i].e.forEach(function (k) { var e = R.E[k], o = e.a === i && e.f.length ? e.b : e.b === i && e.r.length ? e.a : -1; if (o >= 0 && use(e) && !a[o]) { a[o] = 1; S.push(o); } }); }
    while (B.length) { i = B.pop(); R.N[i].e.forEach(function (k) { var e = R.E[k], o = e.b === i && e.f.length ? e.a : e.a === i && e.r.length ? e.b : -1; if (o >= 0 && use(e) && !b[o]) { b[o] = 1; B.push(o); } }); }
    R.E.forEach(function (e) { if (!e.ok && use(e) && Math.hypot(R.N[e.a].x - RINGS.x, R.N[e.a].z - RINGS.z) < 160 && a[e.a] && b[e.a] && a[e.b] && b[e.b]) { e.ok = true; R.opened = (R.opened || []).concat(e.i); } });
  }
  function tau(n, t) { t = (t - n.off) % ROUND; return t < 0 ? t + ROUND : t; }
  function ctl(n, e) { return e.b === n.i ? e.cb : e.ca; }
  R.ends = function (e, dir) { var c = dir > 0 ? e.cb : e.ca; return c === 1 || c === 2 ? 'lights' : c === 3 ? 'stop' : ''; };
  // Lights on a circle. Nobody waits between them (its pieces are 20 m long): they keep one time, and who goes round has 62 s green, 3 amber; who
  // wants in 18, 3. Where as many come from outside as are on it (8th Avenue into Columbus Circle) it is an ordinary corner, but in step
  function ring(n) {
    if (n.ring != null) return n.ring; n.ring = 0; var on = 0, out = 0; if (!n.sig) return 0; n.e.forEach(function (i) { var e = R.E[i], c = (e.b === n.i ? e.f : e.r).length; if (e.name === 'Columbus Cir') on += c; else out += c; });
    if (on) { n.ring = out > 2 ? 1 : 2; n.off = n.ring > 1 ? RING + 4 : RING; } return n.ring;
  }
  var RING = 0;
  R.lamp = function (n, e, c) { var g = ring(n); return (g > 1 ? (e.name === 'Columbus Cir' ? 3 : 4) : c) * 100 + n.off % 90; };   // (for the lamps in js/city/pool.js, which know the rounds below by heart)
  R.signal = function (n, e, t) {
    if (typeof n === 'number') n = R.N[n]; var c = ctl(n, e); if (!n.sig || (c !== 1 && c !== 2)) return null; var g = ring(n), k = tau(n, t);
    if (g > 1) return e.name === 'Columbus Cir' ? (k < 62 ? 'go' : k < 65 ? 'amber' : 'stop') : k >= 67 && k < 85 ? 'go' : k >= 85 && k < 88 ? 'amber' : 'stop';
    return c === 1 ? (k < 45 ? 'go' : k < 48 ? 'amber' : 'stop') : k >= 50 && k < 85 ? 'go' : k >= 85 && k < 88 ? 'amber' : 'stop';
  };
  R.walk = function (n, e, t) {
    if (typeof n === 'number') n = R.N[n]; var c = ctl(n, e); if (!n.sig || (c !== 1 && c !== 2)) return 'walk'; var g = ring(n), k = tau(n, t); if (g > 1) return e.name !== 'Columbus Cir' ? (k < 44 ? 'walk' : k < 62 ? 'flash' : 'wait') : k >= 67 && k < 74 ? 'walk' : k >= 74 && k < 85 ? 'flash' : 'wait';
    return c === 2 ? (k < 27 ? 'walk' : k < 45 ? 'flash' : 'wait') : k >= 50 && k < 62 ? 'walk' : k >= 62 && k < 85 ? 'flash' : 'wait';   // (people cross e while the other street has green)
  };

  // ------------------------------------------------------------------ decks to stand and drive on
  R.deck = function (x, z, y) {
    var key = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL); if (!deckCells.has(key)) return null;
    var L = cells.get(key), b = null; y += 0.6;
    for (var i = 0; i < L.length; i++) {
      var k = L[i], e = R.E[sE[k]]; if (!e.deck) continue; var dx = x - sX[k], dz = z - sZ[k], t = dx * sU[k] + dz * sV[k]; t = t < 0 ? 0 : t > sL[k] ? sL[k] : t; var ex = dx - sU[k] * t, ez = dz - sV[k] * t, d2 = ex * ex + ez * ez; if (d2 > e.deck.hw * e.deck.hw) continue; if (e.deck.w) { var o = Math.sqrt(d2) * (dz * sU[k] < dx * sV[k] ? -1 : 1), q = R.span(e.deck, e.ds + sS[k] + t); if (o < q[0] || o > q[1]) continue; }
      var h = R.at(e, sS[k] + t, 0, _d).y; if (h <= y && (b == null || h > b)) { b = h; R.deckE = e; }
    }
    return b;
  };
  var _d = { x: 0, y: 0, z: 0, yaw: 0 };
  RP.sys.add('roads', { order: 9, load: R.load });
})();
