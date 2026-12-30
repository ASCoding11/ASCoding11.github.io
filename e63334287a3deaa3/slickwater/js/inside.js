/*
 * People find their way in rooms (RP.Inside). The city's walking grid has 1 m cells and stops at every roof; here each room that is in
 * (js/rooms.js) gets one of its own with 25 cm cells, in the room's own directions, and a strip of the street before its doors.
 *
 *   W.path, W.navOk, W.coverNear go on as they are, and now know the rooms: a path leads in and out through the doors, and cover comes
 *   from the furniture (0.8 m high or more) and from both sides of each doorway ({ door } on the point, and its place to look out from)
 *   A door that is not locked is a way through: whoever walks there opens it (guards, the partner, people in a mission)
 *   A room with stairs (def.stairs or def.flights in js/rooms.js) has a grid for every floor, and a path goes up or down them. W.path(ax, az, bx, bz, max, ay, by):
 *   by is how high the end is; left out, it is the height of whoever stands there, or stood there last (the player), or else the floor one is on
 *   RP.Inside.grid(room)   the grid, made when first asked for · RP.Inside.stale(room)  after moving furniture or a lock
 */
(function () {
  'use strict';
  var W = RP.W, M = RP.M, X = RP.Inside = {}, S = 0.25, RAD = 0.28, Y = 0.15, _n = []; _n._raw = true;
  var path0 = W.path, ok0 = W.navOk, near0 = W.coverNear;

  // the slow part, which floor is free, goes a few rows at a time while nobody needs it yet (start, more); make does what is left at once
  function start(r) {
    var g = r.navG = { row: 0, x0: r.vlo[0] - 1.5, z0: Math.min(r.vlo[2], 0) - 3.5, v: (r.navV = (r.navV || 0) + 1) }; g.nx = Math.ceil((r.vhi[0] + 1.5 - g.x0) / S); g.nz = Math.ceil((r.vhi[2] + 2.5 - g.z0) / S);
    var n = g.nx * g.nz; g.ok = new Uint8Array(n); g.G = new Float32Array(n); g.from = new Int32Array(n); g.st = new Uint32Array(n); g.shut = new Uint32Array(n); g.n = 0; return g;
  }
  function more(r, rows) {
    var g = r.navG || start(r), i, j, p, e = Math.min(g.nz, g.row + rows);
    // free floor: the room's own, the step in front of it, or street under the open sky. 2: with room to spare, 1: a tight fit
    for (j = g.row; j < e; j++) for (i = 0; i < g.nx; i++) { p = r.at(g.x0 + (i + 0.5) * S, 0, g.z0 + (j + 0.5) * S); g.ok[j * g.nx + i] = r.has(p.x, p.z, r.fl + 0.5) || Math.abs(g.z0 + (j + 0.5) * S - r.vlo[2] + 0.45) < 0.5 || !r.noWall && !(W.roofAt && W.roofAt(p.x, p.z) > 0.5) ? 2 : 0; if (r.def.nav && !r.def.nav(g.x0 + (i + 0.5) * S, g.z0 + (j + 0.5) * S)) g.ok[j * g.nx + i] = 0; }
    g.row = e; if (e < g.nz) return false; if (!g.levels) floors(r, g);
    // the floors above: wherever there is something to stand on at that height
    for (var l = 1; l < g.levels.length; l++) {
      var u = g.levels[l]; if (u.row === u.nz) continue;
      for (e = Math.min(u.nz, u.row + Math.ceil(rows / 2)), j = u.row; j < e; j++) for (i = 0; i < u.nx; i++) { p = r.at(u.x0 + (i + 0.5) * S, 0, u.z0 + (j + 0.5) * S); u.ok[j * u.nx + i] = r.has(p.x, p.z, u.y + 0.5) && Math.abs(W.ground(p.x, p.z, u.y + 0.2, 0.05, _f).y - u.y) < 0.15 ? 2 : 0; }
      u.row = e; if (e < u.nz) return false;
    }
    return true;
  }
  var _f = {};
  // g.levels: the grids, the ground first; g.ways: the flights between them { L: the line, a, b: which floors }
  function floors(r, g) {
    g.y = r.fl; g.levels = [g]; g.ways = []; var F = (r.def.flights || []).map(function (f) { return { L: f.line.map(function (q) { return r.at(q[0], 0, q[1]); }), y: [f.y[0] + r.fl, f.y[1] + r.fl] }; });
    if (r.def.stairs) { var L = r.stairs(), t = L[L.length - 1], y = W.ground(t.x, t.z, r.fl + r.vhi[1] - 1.9, 0.05, _f).y; if (y > r.fl + 1.8) F.push({ L: L, y: [r.fl, y] }); }
    function floor(y) {
      for (var i = 0; i < g.levels.length; i++) if (Math.abs(g.levels[i].y - y) < 0.2) return i; var n = g.nx * g.nz;
      return g.levels.push({ row: 0, x0: g.x0, z0: g.z0, nx: g.nx, nz: g.nz, y: y, ok: new Uint8Array(n), G: new Float32Array(n), from: new Int32Array(n), st: new Uint32Array(n), shut: new Uint32Array(n), n: 0 }) - 1;
    }
    F.forEach(function (f) { var n = f.L.length - 1; f.L.forEach(function (q, i) { q.y = i === 0 ? f.y[0] : i === n ? f.y[1] : W.ground(q.x, q.z, f.y[1] + 0.2, 0.05, _f).y; }); g.ways.push({ L: f.L, a: floor(f.y[0]), b: floor(f.y[1]) }); });
  }
  function make(r) {
    more(r, 1e9); var g = r.nav = r.navG; r.navG = null; g.levels.forEach(function (l) { fill(r, l); });
    // a door that stands across a flight (at the head of a stoop): locked, there is no way there
    g.ways.forEach(function (w) { w.doors = []; g.levels.forEach(function (l) { l.doors.forEach(function (d) { for (var i = 1; i < w.L.length; i++) { var a = w.L[i - 1], b = w.L[i], u = (a.x - d.x) * d.nx + (a.z - d.z) * d.nz, v = (b.x - d.x) * d.nx + (b.z - d.z) * d.nz, t = u / (u - v); if (u * v < 0 && Math.hypot(a.x + (b.x - a.x) * t - d.x, a.z + (b.z - a.z) * t - d.z) < d.w / 2 + 0.2 && Math.abs(l.y - Math.max(a.y, b.y)) < 1.2) w.doors.push(d.p); } }); }); });
    return g;
  }
  // which floor hangs together: behind a counter without a way in is an area of its own
  function areas(g) {
    var ok = g.ok, i, k, R = g.reg = new Uint8Array(ok.length), Q = [], c1, n = 0; for (i = 0; i < ok.length; i++) if (ok[i] && !R[i]) { n = Math.min(n + 1, 255); R[i] = n; Q.push(i); while (Q.length) { c1 = Q.pop(); k = c1 % g.nx; if (k && ok[c1 - 1] && !R[c1 - 1]) { R[c1 - 1] = n; Q.push(c1 - 1); } if (k < g.nx - 1 && ok[c1 + 1] && !R[c1 + 1]) { R[c1 + 1] = n; Q.push(c1 + 1); } if (ok[c1 - g.nx] && !R[c1 - g.nx]) { R[c1 - g.nx] = n; Q.push(c1 - g.nx); } if (ok[c1 + g.nx] && !R[c1 + g.nx]) { R[c1 + g.nx] = n; Q.push(c1 + g.nx); } } }
    g.areas = n;
  }
  // a way in can be wide enough for somebody and still fall between the squares: the 0.76 m at the end of a shop's counter
  // leaves 0.12 m for their middle, less than a square. Two areas that hang together through such squares are joined by
  // the shortest row of them (js/world.js slides whoever walks there clear of the sides)
  var FIT = 0.325, WAY = 12;
  function fits(r, g, o) {
    var p = pt(r, g, o), l = W.near(p.x, p.z, 0.6, _n), m = W.nearN;
    for (var i = -2; i < 3; i++) for (var j = -2; j < 3; j++) {
      var x = p.x + i * 0.05, z = p.z + j * 0.05, k = 0;
      for (; k < m; k++) { var b = l[k]; if (b.nocol || b.live || b.off || b.part && !b.part.locked || b.y0 > g.y + 1.6 || b.y1 < g.y + 0.4) continue; var dx = x - b.x, dz = z - b.z, cs = Math.cos(b.yaw), sn = Math.sin(b.yaw), u = Math.max(0, Math.abs(dx * cs - dz * sn) - b.hx), w = Math.max(0, Math.abs(dx * sn + dz * cs) - b.hz); if (u * u + w * w < FIT * FIT) break; }
      if (k === m) return true;
    }
    return false;
  }
  function narrow(r, g, near) {
    var ok = g.ok, R = g.reg, N = g.nx, T = new Uint8Array(ok.length), any = false, i, k, D = [1, -1, N, -N];   // T: 1 not looked at yet, 2 fits, 3 doesn't
    if (g.areas < 2) return false; for (i = 0; i < near.length; i++) if (!ok[near[i]]) T[near[i]] = 1;
    for (var a = 1; a <= g.areas; a++) {
      var from = {}, Q = [], end = -1; for (i = 0; i < near.length; i++) if (T[near[i]]) for (k = 0; k < 4; k++) if (R[near[i] + D[k]] === a) { from[near[i]] = -1; Q.push([near[i], 1]); break; }
      for (i = 0; i < Q.length && end < 0; i++) {
        var o = Q[i][0]; if (T[o] === 1) T[o] = fits(r, g, o) ? 2 : 3; if (T[o] === 3) continue;
        for (k = 0; k < 4; k++) { var q = o + D[k]; if (R[q] && R[q] !== a) { end = o; break; } if (T[q] && Q[i][1] < WAY && from[q] === undefined) { from[q] = o; Q.push([q, Q[i][1] + 1]); } }
      }
      for (; end >= 0; end = from[end]) { ok[end] = 1; any = true; }
    }
    return any;
  }
  function fill(r, g) {   // what stands on a floor, its doors, its cover
    var ok = g.ok, near = [], i, j, k;
    var c = r.at(g.x0 + g.nx * S / 2, 0, g.z0 + g.nz * S / 2), l = W.near(c.x, c.z, Math.hypot(g.nx, g.nz) * S / 2, _n), m = W.nearN;
    for (k = 0; k < m; k++) {
      var b = l[k]; if (b.nocol || b.live || b.off || b.part && !b.part.locked || b.y0 > g.y + 1.6 || b.y1 < g.y + 0.4) continue;
      var q = r.loc(b.x, b.z), a = b.yaw - r.yaw, cs = Math.cos(a), sn = Math.sin(a), ex = Math.abs(cs) * b.hx + Math.abs(sn) * b.hz + 0.45, ez = Math.abs(sn) * b.hx + Math.abs(cs) * b.hz + 0.45;
      var i1 = Math.min(g.nx - 1, Math.floor((q.x + ex - g.x0) / S)), j1 = Math.min(g.nz - 1, Math.floor((q.z + ez - g.z0) / S));
      for (j = Math.max(0, Math.floor((q.z - ez - g.z0) / S)); j <= j1; j++) for (i = Math.max(0, Math.floor((q.x - ex - g.x0) / S)); i <= i1; i++) {
        var dx = g.x0 + (i + 0.5) * S - q.x, dz = g.z0 + (j + 0.5) * S - q.z, u = Math.max(0, Math.abs(dx * cs - dz * sn) - b.hx), w = Math.max(0, Math.abs(dx * sn + dz * cs) - b.hz), d = u * u + w * w, o = j * g.nx + i;
        if (d < RAD * RAD) { if (ok[o]) { ok[o] = 0; if (d > 0.02) near.push(o); } } else if (d < 0.18 && ok[o] === 2) ok[o] = 1;
      }
    }
    // the doors: middle, the way through (nx, nz), and which of them lead out
    g.doors = r.partL.filter(function (p) { return p.kind === 'door' && p.boxes.length && Math.abs(p.boxes[0][0].y0 - g.y) < 1.2; }).map(function (p) {
      var s = p.boxes[0][1], at = r.at(s.x, 0, s.z), y = s.yaw + r.yaw, d = { p: p, x: at.x, z: at.z, nx: Math.sin(y), nz: Math.cos(y), w: p.q.w }, A = r.has(d.x + d.nx, d.z + d.nz, g.y + 0.5), B = r.has(d.x - d.nx, d.z - d.nz, g.y + 0.5);
      d.out = A && !B ? -1 : B && !A ? 1 : 0; return d;
    });
    areas(g); for (i = 0; i < 4 && near.length && narrow(r, g, near); i++) areas(g);
    g.pts = cover(r, g);
  }
  X.grid = function (r) { return r.nav || make(r); };
  // which area of the floor at height y somebody stands in (0: none of them); the cover points have theirs in .reg
  X.area = function (r, x, z, y) { var L = X.grid(r).levels, i, b = L[0]; for (i = 1; i < L.length; i++) if (Math.abs(L[i].y - y) < Math.abs(b.y - y)) b = L[i]; if (Math.abs(b.y - y) > 0.5) return 0; i = snap(r, b, x, z, 0.8); return i < 0 ? 0 : b.reg[i]; };
  X.stale = function (r) { r.nav = r.navG = null; };
  function cell(r, g, x, z) { var q = r.loc(x, z), i = Math.floor((q.x - g.x0) / S), j = Math.floor((q.z - g.z0) / S); return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i; }
  function snap(r, g, x, z, R) {
    var c = cell(r, g, x, z), best = -1, bd = 1e9; if (c < 0 || g.ok[c]) return c; var ci = c % g.nx, cj = c / g.nx | 0, n = Math.ceil(R / S);
    for (var j = Math.max(0, cj - n); j <= Math.min(g.nz - 1, cj + n); j++) for (var i = Math.max(0, ci - n); i <= Math.min(g.nx - 1, ci + n); i++) { if (!g.ok[j * g.nx + i]) continue; var d = (i - ci) * (i - ci) + (j - cj) * (j - cj); if (d < bd) { bd = d; best = j * g.nx + i; } }
    return best;
  }
  function pt(r, g, c) { return r.at(g.x0 + (c % g.nx + 0.5) * S, g.y - r.fl, g.z0 + ((c / g.nx | 0) + 0.5) * S); }
  function free(g, a, b) {   // straight from one cell to another
    var ax = a % g.nx, az = a / g.nx | 0, dx = b % g.nx - ax, dz = (b / g.nx | 0) - az, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 2));
    for (var i = 1; i < n; i++) if (!g.ok[Math.round(az + dz * i / n) * g.nx + Math.round(ax + dx * i / n)]) return false; return true;
  }
  var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], H = [];
  function push(f, c) { var i = H.length; H.push([f, c]); while (i > 0) { var p = i - 1 >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; H[i] = [f, c]; } }
  function pop() { var t = H[0], l = H.pop(), i = 0, n = H.length; if (n) { for (;;) { var a = 2 * i + 1, m = i; H[i] = l; if (a < n && H[a][0] < H[m][0]) m = a; if (a + 1 < n && H[a + 1][0] < H[m][0]) m = a + 1; if (m === i) break; H[i] = H[m]; i = m; } } return t; }
  function walk(r, g, ax, az, bx, bz) {
    var s = snap(r, g, ax, az, 1.5), e = snap(r, g, bx, bz, 1.5), N = g.nx; if (s < 0 || e < 0) return null;
    var id = ++g.n, ex = e % N, ez = e / N | 0, h = function (c) { var x = Math.abs(c % N - ex), z = Math.abs((c / N | 0) - ez); return x + z - 0.586 * Math.min(x, z); }, c = -1; H.length = 0; g.G[s] = 0; g.st[s] = id; g.from[s] = -1; push(h(s), s);
    while (H.length) {
      c = pop()[1]; if (g.shut[c] === id) continue; g.shut[c] = id; if (c === e) break; var cx = c % N, cz = c / N | 0;
      for (var k = 0; k < 8; k++) {
        var x = cx + DX[k], z = cz + DZ[k], o = z * N + x; if (x < 0 || z < 0 || x >= N || z >= g.nz || !g.ok[o] || g.shut[o] === id || k > 3 && (!g.ok[cz * N + x] || !g.ok[z * N + cx])) continue;
        var G = g.G[c] + (k > 3 ? 1.414 : 1) * (g.ok[o] === 1 ? 1.6 : 1); if (g.st[o] === id && G >= g.G[o]) continue; g.st[o] = id; g.G[o] = G; g.from[o] = c; push(G + h(o) * 1.25, o);
      }
    }
    if (c !== e) return null;
    var L = [], out = [], a = 0, i; for (; c !== -1; c = g.from[c]) L.push(c); L.reverse(); out.push(pt(r, g, L[0])); for (i = 2; i < L.length; i++) if (!free(g, L[a], L[i])) { a = i - 1; out.push(pt(r, g, L[a])); } out.push(pt(r, g, L[L.length - 1])); return out;
  }
  // how high whoever it is about stands there: the player, or where they were a moment ago, or anybody else
  var trail = [];
  function high(x, z) {
    var p = RP.G.player, E = RP.G.ents, i, t; if (p && Math.abs(p.pos.x - x) < 0.6 && Math.abs(p.pos.z - z) < 0.6) return p.pos.y; for (i = 0; i < E.length; i++) if (Math.abs(E[i].pos.x - x) < 0.05 && Math.abs(E[i].pos.z - z) < 0.05) return E[i].pos.y;
    for (i = trail.length - 1; i >= 0; i--) { t = trail[i]; if (Math.abs(t.x - x) < 0.8 && Math.abs(t.z - z) < 0.8) return t.y; } return null;
  }
  // on which floor somebody is { lv }, or on which flight and how far along it { w, at } (0 at its foot)
  function place(r, g, x, y, z) {
    var c = cell(r, g, x, z), i, l, d, best = null, bd = 1e9; for (i = 0; i < g.levels.length; i++) { l = g.levels[i]; d = Math.abs(y - l.y); if (d < 0.06 || d < 0.5 && l.ok[c]) return { lv: i }; }   // (the lowest steps count as stairs already)
    g.ways.forEach(function (w) { d = along(w, x, y, z); if (d.d < bd) { bd = d.d; best = { w: w, at: d.at }; } }); if (bd < 1.2) return best;
    bd = 1e9; for (i = 0; i < g.levels.length; i++) { d = Math.abs(y - g.levels[i].y); if (d < bd) { bd = d; best = { lv: i }; } } return best;
  }
  function along(w, x, y, z) {   // the nearest place of a flight's line, and how far off
    var L = w.L, i, o = { at: 0, d: 1e9 }; for (i = 0; i < L.length - 1; i++) { var a = L[i], b = L[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = M.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0.01, 0.99), d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z, a.y + (b.y - a.y) * t - y); if (d < o.d) { o.d = d; o.at = i + t; } } return o;
  }
  // which flights lead from one floor to another, fewest first: [[flight, up], ...]
  function chain(g, a, b) {
    var from = {}, Q = [a], i, out = []; from[a] = 0; while (Q.length && !(b in from)) { var l = Q.shift(); for (i = 0; i < g.ways.length; i++) { var w = g.ways[i], o = w.a === l ? w.b : w.b === l ? w.a : -1; if (o < 0 || o in from || w.doors.some(function (p) { return p.locked; })) continue; from[o] = [w, w.a === l, l]; Q.push(o); } }
    if (!(b in from)) return null; for (; from[b]; b = from[b][2]) out.unshift(from[b]); return out;
  }
  function line(P, w, a, b) { var i; if (b > a) for (i = Math.floor(a) + 1; i <= b; i++) P.push(w.L[i]); else for (i = Math.ceil(a) - 1; i >= b; i--) P.push(w.L[i]); }   // the corners after a, as far as b
  function inRoom(r, ax, ay, az, bx, by, bz) {
    var g = X.grid(r); if (!g.ways.length) return walk(r, g, ax, az, bx, bz); if (ay == null) ay = g.y;
    var A = place(r, g, ax, ay, az), B = by != null ? place(r, g, bx, by, bz) : null, P = [], best = null, at = { x: ax, z: az }, q; if (!B) { B = { lv: 0 }; [A.lv].concat(g.levels.map(function (l, i) { return i; })).some(function (i) { if (i != null && snap(r, g.levels[i], bx, bz, 0.8) >= 0) { B.lv = i; return true; } }); }
    if (A.w && A.w === B.w) { P.push({ x: ax, y: ay, z: az }); line(P, A.w, A.at, B.at); P.push({ x: bx, y: by, z: bz }); return P; }
    function ends(o) { return o.w ? [[o.w.a, 0], [o.w.b, o.w.L.length - 1]] : [[o.lv]]; }
    ends(A).forEach(function (a) { ends(B).forEach(function (b) { var c = chain(g, a[0], b[0]); if (c && (!best || c.length < best.c.length)) best = { c: c, a: a, b: b }; }); }); if (!best) return null;
    var way = along_(best); if (way || best.c.length > 1) return way;
    // two flights between the same floors (a stage: from the house, and from the wings), and the first does not lead there: the others; or it is this floor, but up one and down the other (backstage)
    var W2 = g.ways.filter(function (w) { return !w.doors.some(function (p) { return p.locked; }); }), T = [], c0 = best.c[0], lv = best.a[0]; if (W2.length < 2) return null;
    if (c0) W2.forEach(function (w) { if (w !== c0[0] && w.a === c0[0].a && w.b === c0[0].b) T.push([[w, c0[1], c0[2]]]); });
    else W2.forEach(function (u) { var o = u.a === lv ? u.b : u.b === lv ? u.a : -1; if (o >= 0) W2.forEach(function (d) { if (d !== u && (d.a === o && d.b === lv || d.b === o && d.a === lv)) T.push([[u, u.a === lv, lv], [d, d.a === o, o]]); }); });
    for (var j = 0; j < T.length && !way; j++) { P = []; at = { x: ax, z: az }; way = along_({ c: T[j], a: best.a, b: best.b }); } return way;
    function along_(best) {
      function go(l, to) { var Q = walk(r, g.levels[l], at.x, at.z, to.x, to.z); if (!Q) return false; P = P.concat(P.length ? Q.slice(1) : Q); at = to; return true; }
      if (A.w) { P.push({ x: ax, y: ay, z: az }); line(P, A.w, A.at, best.a[1]); at = A.w.L[best.a[1]]; }
      for (var i = 0; i < best.c.length; i++) {
        var c = best.c[i], n = c[0].L.length - 1, u = c[1] ? 0 : n, v = n - u;
        if (!i && !A.w && (q = along(c[0], ax, ay, az)).d < 0.6) { P.push({ x: ax, y: ay, z: az }); u = q.at; } else if (!go(c[2], c[0].L[u])) return null;   // (on its line already: not back to its end first)
        line(P, c[0], u, v); at = c[0].L[v];
      }
      if (B.w) { if (!go(best.b[0], B.w.L[best.b[1]])) return null; line(P, B.w, best.b[1], B.at); P.push({ x: bx, y: by, z: bz }); return P; }
      return go(B.lv, { x: bx, z: bz }) ? P : null;
    }
  }
  function room(x, z, y) { return RP.Rooms ? RP.Rooms.of(x, z, y) : null; }
  // out through the door that makes the shortest way (or in, from the street): [the way in the room, the spot before that door]
  function through(r, x, y, z, tx, tz) {
    var L = X.grid(r).doors.filter(function (d) { return d.out && !d.p.locked; }).map(function (d) { var ox = d.x + d.nx * d.out * 1.1, oz = d.z + d.nz * d.out * 1.1; return { x: ox, z: oz, k: Math.hypot(ox - x, oz - z) + Math.hypot(ox - tx, oz - tz) }; });
    X.grid(r).ways.forEach(function (w) { var f = w.L[0]; if (w.a === 0 && !r.has(f.x, f.z, 0.65)) L.push({ x: f.x, z: f.z, k: Math.hypot(f.x - x, f.z - z) + Math.hypot(f.x - tx, f.z - tz) }); });   // (a stoop is a way out as well)
    L.sort(function (a, b) { return a.k - b.k; });
    for (var i = 0; i < L.length; i++) { var p = inRoom(r, x, y, z, L[i].x, r.fl, L[i].z); if (p) return [p, L[i]]; } return null;
  }
  W.path = function (ax, az, bx, bz, max, ay, by) {
    if (by == null) by = high(bx, bz); if (by == null && ay > 3) { var H = lifted(bx, bz, ay); if (H) by = H.fl; }   // (a room hung over the roofs: they mean a place in it)
    var A = room(ax, az, ay == null ? 0.65 : ay + 0.5), B = room(bx, bz, by == null ? 0.65 : by + 0.5); if (!A && !B) return path0(ax, az, bx, bz, max, ay);
    if (ay > 3 && !A) return path0(ax, az, bx, bz, max, ay); var P, a, b, m; if (A === B) P = inRoom(A, ax, ay, az, bx, by, bz);
    else {
      a = A ? through(A, ax, ay, az, bx, bz) : null; if (A && !a) return null; var sx = a ? a[1].x : ax, sz = a ? a[1].z : az; b = B ? through(B, bx, by, bz, sx, sz) : null; if (B && !b) return null;
      m = path0(sx, sz, b ? b[1].x : bx, b ? b[1].z : bz, max, A ? 0.15 : ay); if (!m) { if (b && Math.hypot(b[1].x - sx, b[1].z - sz) < 3) m = [{ x: sx, y: Y, z: sz }]; else return null; }
      // (the street's grid puts its ends in the middle of 1 m cells: the spots before the doors are the real ones)
      P = (a ? a[0] : m.slice(0, 1)).concat(m.slice(1, b ? -1 : m.length), b ? b[0].reverse() : []);
    }
    if (P) { P.fine = true; P.snapped = false; } return P;
  };
  // the room hung over the roofs (def.lift: a cellar, a station) that has this spot, for somebody at height y
  function lifted(x, z, y) { var L = RP.Rooms ? RP.Rooms.list : [], i, r; for (i = 0; i < L.length; i++) { r = L[i]; if (r.st === 'in' && r.def.lift > 3 && Math.abs(y - r.fl) < 4 && r.has(x, z, r.fl + 0.5)) return r; } return null; }
  W.navOk = function (x, z) { var r = !W.nav || W.nav.y < 2.5 ? room(x, z, 0.65) : lifted(x, z, W.nav.y); if (!r) return ok0(x, z); var g = X.grid(r), c = cell(r, g, x, z); return c >= 0 && g.ok[c] > 0; };

  // ------------------------------------------------------------------ cover
  function cover(r, g) {
    var out = [], F = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function add(x, z, dx, dz, low, edge, box, o) { var c = cell(r, g, x, z); if (c < 0 || !g.ok[c]) return null; var p = { x: x, z: z, y: g.y, dx: dx, dz: dz, low: low, edge: edge, box: box, room: r.has(x, z, g.y + 0.5) ? r.id : null, reg: g.reg[c], taken: null }; for (var k in o) p[k] = o[k]; out.push(p); return p; }
    r.boxes.forEach(function (b) {
      var h = b.y1 - g.y; if (b.kind === 'door' || b.see || b.off || b.y0 > g.y + 0.35 || h < 0.8 || Math.max(b.hx, b.hz) < 0.3 || !b.cover && Math.max(b.hx, b.hz) > 2.5) return; var c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      F.forEach(function (f) { var half = f[0] ? b.hz : b.hx, off = (f[0] ? b.hx : b.hz) + 0.36, n = Math.max(1, Math.floor(half * 2 / 1)); if (half < 0.28) return; for (var i = 0; i <= n; i++) { var u = (half - 0.12) * (2 * i / n - 1), lx = f[0] ? f[0] * off : u, lz = f[1] ? f[1] * off : u; add(b.x + lx * c + lz * s, b.z - lx * s + lz * c, -f[0] * c - f[1] * s, f[0] * s - f[1] * c, h < 1.45, i === 0 || i === n, b); } });
    });
    // beside each doorway, on both sides of the wall: a step across and they look through
    g.doors.forEach(function (d) { if (d.p.locked) return; [-1, 1].forEach(function (n) { [-1, 1].forEach(function (t) {
      var tx = d.nz * t, tz = -d.nx * t, a = d.w / 2 + 0.42, q = d.w / 2 - 0.22, x = d.x + d.nx * n * 0.5, z = d.z + d.nz * n * 0.5, c = cell(r, g, x + tx * q, z + tz * q); if (c < 0 || !g.ok[c]) return;
      add(x + tx * a, z + tz * a, -d.nx * n, -d.nz * n, false, true, d.p.boxes[0][0], { door: d, fix: true, pk: { x: x + tx * q, z: z + tz * q, y: g.y } });
    }); }); });
    return out;
  }
  W.coverNear = function (x, z, R, out) {
    // what stands in the street and is big enough to crouch behind is cover too (stoops, planters, stands, baskets; piers, columns, a monument's foot, the red steps); looked at once each
    var l = W.near(x, z, R + 1, _n), m = W.nearN, q, b; for (q = 0; q < m; q++) { b = l[q]; if (b._cm) continue; b._cm = 1; if (!b.cover && !b.nocol && !b.live && !b.see && !b.thru && !b.deck && b.kind !== 'building' && Math.max(b.hx, b.hz) >= 0.28 && Math.max(b.hx, b.hz) < 8 && b.y1 - b.y0 >= 0.8) b.cover = true; }
    out = near0(x, z, R, out); var L = RP.Rooms ? RP.Rooms.list : []; for (var i = 0; i < L.length; i++) { var r = L[i]; if (r.st !== 'in' || W.nav && W.nav.y > 2.5 && !(r.def.lift > 3 && Math.abs(W.nav.y - r.fl) < 4)) continue; var q = r.loc(x, z); if (q.x < r.vlo[0] - R || q.x > r.vhi[0] + R || q.z < -R || q.z > r.vhi[2] + R) continue; var P = X.grid(r); if (P.levels.length > 1) { var hy = high(x, z); if (hy != null) P = P.levels.slice().sort(function (a, b) { return Math.abs(a.y - hy) - Math.abs(b.y - hy); })[0]; } P = P.pts; for (var k = 0; k < P.length; k++) { var p = P[k], dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < R * R) out.push(p); } }
    return out;
  };

  // ------------------------------------------------------------------ doors: whoever's way leads through one that is shut opens it
  function doors(r, g) {
    var E = RP.G.ents;
    for (var i = 0; i < E.length; i++) {
      var e = E[i]; if (e.team === 'player' && !e.mate || !e.alive || e.ko || e.down || Math.abs(e.pos.y - g.y) > 1.5) continue; var c = e.cover;
      if (c && c.door && e.atCover && !c.door.p.want) { c.door.p.open(1, e.pos); continue; }
      var t = e.path && e.path[e.pathI != null ? e.pathI : e.pi]; if (!t || !(e.speed > 0.2 || e.stuckT > 0.1)) continue;   // an officer counts the steps of the way in `pi`
      for (var k = 0; k < g.doors.length; k++) { var d = g.doors[k]; if (d.p.want || d.p.locked) continue; var ex = e.pos.x - d.x, ez = e.pos.z - d.z; if (ex * ex + ez * ez > 2.6) continue; var a = ex * d.nx + ez * d.nz, b = (t.x - d.x) * d.nx + (t.z - d.z) * d.nz; if (a * b < 0 || Math.abs(b) < 0.15) d.p.open(1, e.pos); }
    }
  }
  var tick = 0;
  if (RP.on) RP.on('roomin', function (id) { var r = RP.Rooms.all[id]; if (r) { r.nav = r.navG = null; r.lk = null; } });
  if (RP.on) RP.on('roomout', function (id) { var r = RP.Rooms.all[id]; if (r) r.nav = r.navG = null; });      // (nobody walks in there now)
  RP.sys.add('inside', { order: 71, step: function () {
    if (++tick % 6 || !RP.Rooms) return; var p = RP.G.player, t = trail[trail.length - 1]; if (p && RP.Rooms.here && (RP.Rooms.here.def.stairs || RP.Rooms.here.def.flights) && (!t || Math.hypot(t.x - p.pos.x, t.z - p.pos.z) > 0.7)) { trail.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z }); if (trail.length > 90) trail.shift(); }
    RP.Rooms.list.forEach(function (r) { if (r.st !== 'in') return; var k = '', i; for (i = 0; i < r.partL.length; i++) if (r.partL[i].kind === 'door') k += r.partL[i].locked ? 1 : 0; if (k !== r.lk) { r.lk = k; r.nav = r.navG = null; } if (r.nav) r.nav.levels.forEach(function (l) { doors(r, l); }); else if (more(r, 6)) make(r); });   // (a lock turned: another way in)
  } });
})();
