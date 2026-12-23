/*
 * People find their way in rooms (RP.Inside). The city's walking grid has 1 m cells and stops at every roof; here each room that is in
 * (js/rooms.js) gets one of its own with 25 cm cells, in the room's own directions, and a strip of the street before its doors.
 *
 *   W.path, W.navOk, W.coverNear go on as they are, and now know the rooms: a path leads in and out through the doors, and cover comes
 *   from the furniture (0.8 m high or more) and from both sides of each doorway ({ door } on the point, and its place to look out from)
 *   A door that is not locked is a way through: whoever walks there opens it (guards, the partner, people in a mission)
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
    var g = r.navG || start(r), i, j, e = Math.min(g.nz, g.row + rows);
    // free floor: the room's own, the step in front of it, or street under the open sky. 2: with room to spare, 1: a tight fit
    for (j = g.row; j < e; j++) for (i = 0; i < g.nx; i++) { var p = r.at(g.x0 + (i + 0.5) * S, 0, g.z0 + (j + 0.5) * S); g.ok[j * g.nx + i] = r.has(p.x, p.z, 0.65) || Math.abs(g.z0 + (j + 0.5) * S - r.vlo[2] + 0.45) < 0.5 || !r.noWall && !(W.roofAt && W.roofAt(p.x, p.z) > 0.5) ? 2 : 0; if (r.def.nav && !r.def.nav(g.x0 + (i + 0.5) * S, g.z0 + (j + 0.5) * S)) g.ok[j * g.nx + i] = 0; }
    g.row = e; return e === g.nz;
  }
  function make(r) {
    more(r, 1e9); var g = r.nav = r.navG, ok = g.ok, i, j, k; r.navG = null;
    var c = r.at(g.x0 + g.nx * S / 2, 0, g.z0 + g.nz * S / 2), l = W.near(c.x, c.z, Math.hypot(g.nx, g.nz) * S / 2, _n), m = W.nearN;
    for (k = 0; k < m; k++) {
      var b = l[k]; if (b.nocol || b.live || b.off || b.part && !b.part.locked || b.y0 > r.fl + 1.6 || b.y1 < r.fl + 0.4) continue;
      var q = r.loc(b.x, b.z), a = b.yaw - r.yaw, cs = Math.cos(a), sn = Math.sin(a), ex = Math.abs(cs) * b.hx + Math.abs(sn) * b.hz + 0.45, ez = Math.abs(sn) * b.hx + Math.abs(cs) * b.hz + 0.45;
      var i1 = Math.min(g.nx - 1, Math.floor((q.x + ex - g.x0) / S)), j1 = Math.min(g.nz - 1, Math.floor((q.z + ez - g.z0) / S));
      for (j = Math.max(0, Math.floor((q.z - ez - g.z0) / S)); j <= j1; j++) for (i = Math.max(0, Math.floor((q.x - ex - g.x0) / S)); i <= i1; i++) {
        var dx = g.x0 + (i + 0.5) * S - q.x, dz = g.z0 + (j + 0.5) * S - q.z, u = Math.max(0, Math.abs(dx * cs - dz * sn) - b.hx), w = Math.max(0, Math.abs(dx * sn + dz * cs) - b.hz), d = u * u + w * w, o = j * g.nx + i;
        if (d < RAD * RAD) ok[o] = 0; else if (d < 0.18 && ok[o] === 2) ok[o] = 1;
      }
    }
    // the doors: middle, the way through (nx, nz), and which of them lead out
    g.doors = r.partL.filter(function (p) { return p.kind === 'door' && p.boxes.length; }).map(function (p) {
      var s = p.boxes[0][1], at = r.at(s.x, 0, s.z), y = s.yaw + r.yaw, d = { p: p, x: at.x, z: at.z, nx: Math.sin(y), nz: Math.cos(y), w: p.q.w }, A = r.has(d.x + d.nx, d.z + d.nz, 0.65), B = r.has(d.x - d.nx, d.z - d.nz, 0.65);
      d.out = A && !B ? -1 : B && !A ? 1 : 0; return d;
    });
    g.pts = cover(r, g); return g;
  }
  X.grid = function (r) { return r.nav || make(r); };
  X.stale = function (r) { r.nav = r.navG = null; };
  function cell(r, g, x, z) { var q = r.loc(x, z), i = Math.floor((q.x - g.x0) / S), j = Math.floor((q.z - g.z0) / S); return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i; }
  function snap(r, g, x, z, R) {
    var c = cell(r, g, x, z), best = -1, bd = 1e9; if (c < 0 || g.ok[c]) return c; var ci = c % g.nx, cj = c / g.nx | 0, n = Math.ceil(R / S);
    for (var j = Math.max(0, cj - n); j <= Math.min(g.nz - 1, cj + n); j++) for (var i = Math.max(0, ci - n); i <= Math.min(g.nx - 1, ci + n); i++) { if (!g.ok[j * g.nx + i]) continue; var d = (i - ci) * (i - ci) + (j - cj) * (j - cj); if (d < bd) { bd = d; best = j * g.nx + i; } }
    return best;
  }
  function pt(r, g, c) { return r.at(g.x0 + (c % g.nx + 0.5) * S, 0, g.z0 + ((c / g.nx | 0) + 0.5) * S); }
  function free(g, a, b) {   // straight from one cell to another
    var ax = a % g.nx, az = a / g.nx | 0, dx = b % g.nx - ax, dz = (b / g.nx | 0) - az, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 2));
    for (var i = 1; i < n; i++) if (!g.ok[Math.round(az + dz * i / n) * g.nx + Math.round(ax + dx * i / n)]) return false; return true;
  }
  var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], H = [];
  function push(f, c) { var i = H.length; H.push([f, c]); while (i > 0) { var p = i - 1 >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; H[i] = [f, c]; } }
  function pop() { var t = H[0], l = H.pop(), i = 0, n = H.length; if (n) { for (;;) { var a = 2 * i + 1, m = i; H[i] = l; if (a < n && H[a][0] < H[m][0]) m = a; if (a + 1 < n && H[a + 1][0] < H[m][0]) m = a + 1; if (m === i) break; H[i] = H[m]; i = m; } } return t; }
  function walk(r, ax, az, bx, bz) {
    var g = X.grid(r), s = snap(r, g, ax, az, 1.5), e = snap(r, g, bx, bz, 1.5), N = g.nx; if (s < 0 || e < 0) return null;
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
  function room(x, z, y) { return RP.Rooms ? RP.Rooms.of(x, z, y) : null; }
  // out through the door that makes the shortest way (or in, from the street): [the way in the room, the spot before that door]
  function through(r, x, z, tx, tz) {
    var L = X.grid(r).doors.filter(function (d) { return d.out && !d.p.locked; }).map(function (d) { var ox = d.x + d.nx * d.out * 1.1, oz = d.z + d.nz * d.out * 1.1; return { x: ox, z: oz, k: Math.hypot(ox - x, oz - z) + Math.hypot(ox - tx, oz - tz) }; }).sort(function (a, b) { return a.k - b.k; });
    for (var i = 0; i < L.length; i++) { var p = walk(r, x, z, L[i].x, L[i].z); if (p) return [p, L[i]]; } return null;
  }
  W.path = function (ax, az, bx, bz, max, ay) {
    var A = room(ax, az, ay == null ? 0.65 : ay + 0.5), B = room(bx, bz, 0.65); if (!A && !B) return path0(ax, az, bx, bz, max, ay);
    if (ay > 3 && !A) return path0(ax, az, bx, bz, max, ay); var P, a, b, m; if (A === B) P = walk(A, ax, az, bx, bz);
    else {
      a = A ? through(A, ax, az, bx, bz) : null; if (A && !a) return null; var sx = a ? a[1].x : ax, sz = a ? a[1].z : az; b = B ? through(B, bx, bz, sx, sz) : null; if (B && !b) return null;
      m = path0(sx, sz, b ? b[1].x : bx, b ? b[1].z : bz, max, A ? 0.15 : ay); if (!m) { if (b && Math.hypot(b[1].x - sx, b[1].z - sz) < 3) m = [{ x: sx, y: Y, z: sz }]; else return null; }
      // (the street's grid puts its ends in the middle of 1 m cells: the spots before the doors are the real ones)
      P = (a ? a[0] : m.slice(0, 1)).concat(m.slice(1, b ? -1 : m.length), b ? b[0].reverse() : []);
    }
    if (P) { P.fine = true; P.snapped = false; } return P;
  };
  W.navOk = function (x, z) { var r = (!W.nav || W.nav.y < 2.5) && room(x, z, 0.65); if (!r) return ok0(x, z); var g = X.grid(r), c = cell(r, g, x, z); return c >= 0 && g.ok[c] > 0; };

  // ------------------------------------------------------------------ cover
  function cover(r, g) {
    var out = [], F = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function add(x, z, dx, dz, low, edge, box, o) { var c = cell(r, g, x, z); if (c < 0 || !g.ok[c]) return null; var p = { x: x, z: z, y: r.fl, dx: dx, dz: dz, low: low, edge: edge, box: box, room: r.has(x, z, 0.65) ? r.id : null, taken: null }; for (var k in o) p[k] = o[k]; out.push(p); return p; }
    r.boxes.forEach(function (b) {
      var h = b.y1 - r.fl; if (b.kind === 'door' || b.see || b.off || b.y0 > r.fl + 0.35 || h < 0.8 || Math.max(b.hx, b.hz) < 0.3 || !b.cover && Math.max(b.hx, b.hz) > 2.5) return; var c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      F.forEach(function (f) { var half = f[0] ? b.hz : b.hx, off = (f[0] ? b.hx : b.hz) + 0.36, n = Math.max(1, Math.floor(half * 2 / 1)); if (half < 0.28) return; for (var i = 0; i <= n; i++) { var u = (half - 0.12) * (2 * i / n - 1), lx = f[0] ? f[0] * off : u, lz = f[1] ? f[1] * off : u; add(b.x + lx * c + lz * s, b.z - lx * s + lz * c, -f[0] * c - f[1] * s, f[0] * s - f[1] * c, h < 1.45, i === 0 || i === n, b); } });
    });
    // beside each doorway, on both sides of the wall: a step across and they look through
    g.doors.forEach(function (d) { if (d.p.locked) return; [-1, 1].forEach(function (n) { [-1, 1].forEach(function (t) {
      var tx = d.nz * t, tz = -d.nx * t, a = d.w / 2 + 0.42, q = d.w / 2 - 0.22, x = d.x + d.nx * n * 0.5, z = d.z + d.nz * n * 0.5, c = cell(r, g, x + tx * q, z + tz * q); if (c < 0 || !g.ok[c]) return;
      add(x + tx * a, z + tz * a, -d.nx * n, -d.nz * n, false, true, d.p.boxes[0][0], { door: d, fix: true, pk: { x: x + tx * q, z: z + tz * q, y: r.fl } });
    }); }); });
    return out;
  }
  W.coverNear = function (x, z, R, out) {
    // what stands in the street and is big enough to crouch behind is cover too (stoops, planters, stands, baskets); looked at once each
    var l = W.near(x, z, R + 1, _n), m = W.nearN, q, b; for (q = 0; q < m; q++) { b = l[q]; if (b._cm) continue; b._cm = 1; if (!b.cover && !b.nocol && !b.live && !b.see && !b.thru && !b.deck && b.kind !== 'building' && Math.max(b.hx, b.hz) >= 0.28 && Math.max(b.hx, b.hz) < 4 && b.y1 - b.y0 >= 0.8 && b.y1 - b.y0 < 3.5) b.cover = true; }
    out = near0(x, z, R, out); var L = RP.Rooms ? RP.Rooms.list : []; for (var i = 0; i < L.length; i++) { var r = L[i]; if (r.st !== 'in' || W.nav && W.nav.y > 2.5) continue; var q = r.loc(x, z); if (q.x < r.vlo[0] - R || q.x > r.vhi[0] + R || q.z < -R || q.z > r.vhi[2] + R) continue; var P = X.grid(r).pts; for (var k = 0; k < P.length; k++) { var p = P[k], dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < R * R) out.push(p); } }
    return out;
  };

  // ------------------------------------------------------------------ doors: whoever's way leads through one that is shut opens it
  function doors(r) {
    var g = X.grid(r), E = RP.G.ents;
    for (var i = 0; i < E.length; i++) {
      var e = E[i]; if (e.team === 'player' && !e.mate || !e.alive || e.ko || e.down || Math.abs(e.pos.y - Y) > 1.5) continue; var c = e.cover;
      if (c && c.door && e.atCover && !c.door.p.want) { c.door.p.open(1, e.pos); continue; }
      var t = e.path && e.path[e.pathI]; if (!t || !(e.speed > 0.2 || e.stuckT > 0.1)) continue;
      for (var k = 0; k < g.doors.length; k++) { var d = g.doors[k]; if (d.p.want || d.p.locked) continue; var ex = e.pos.x - d.x, ez = e.pos.z - d.z; if (ex * ex + ez * ez > 2.6) continue; var a = ex * d.nx + ez * d.nz, b = (t.x - d.x) * d.nx + (t.z - d.z) * d.nz; if (a * b < 0 || Math.abs(b) < 0.15) d.p.open(1, e.pos); }
    }
  }
  var tick = 0;
  if (RP.on) RP.on('roomin', function (id) { var r = RP.Rooms.all[id]; if (r) { r.nav = r.navG = null; r.lk = null; } });
  RP.sys.add('inside', { order: 71, step: function () {
    if (++tick % 6 || !RP.Rooms) return; RP.Rooms.list.forEach(function (r) { if (r.st !== 'in') return; var k = '', i; for (i = 0; i < r.partL.length; i++) if (r.partL[i].kind === 'door') k += r.partL[i].locked ? 1 : 0; if (k !== r.lk) { r.lk = k; r.nav = r.navG = null; } if (r.nav) doors(r); else if (more(r, 6)) make(r); });   // (a lock turned: another way in)
  } });
})();
