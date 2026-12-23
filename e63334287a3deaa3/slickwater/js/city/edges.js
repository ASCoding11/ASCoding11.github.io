/*
 * The edges of the map (RP.Edges). The land is cut off along three straight lines (north, east, south); everything else ends in water.
 *   the houses across the way   a row of buildings in the city's own fronts along each cut, so no street ends at the horizon (one draw call a chunk for walls, one for roofs)
 *   the closures                every street that leaves is shut 14 m inside the cut, each for a reason: road works, a police line, a burst main, a building site; fences between them.
 *                               None of it can be broken: this is the end
 *   the current                 from the middle of the East River on, and beyond the Hudson's far water, a current carries a swimmer back (E.pull(x, z): one rule for all who swim)
 * The bridges are shut in js/sets/bridges.js.
 * assets/yards/edge.json is made by tools/yards/edge.js (its format is described there); raise ?v= when it changes.
 */
(function () {
  'use strict';
  var T = THREE, C = RP.City, Y = RP.Yard, P = RP.Pool, S = RP.Shape, mk = Y.make, E = RP.Edges = { tiles: {}, chunks: [], busy: 0 }, D = null, PI = Math.PI, CH = 512;
  var LINE = { N: { yaw: 0, at: function (u, v) { return [-1792 + u, -5376 + v]; } }, E: { yaw: -PI / 2, at: function (u, v) { return [4864 - v, -5376 + u]; } }, S: { yaw: PI, at: function (u, v) { return [-1792 + u, 7168 - v]; } } };

  // ------------------------------------------------------------------ models, signs
  var OR = Y.rgb('#e0671c'), WH = Y.rgb('#e9e6de'), BL = Y.rgb('#2b5c9e'), GR = mk.GALV;
  function stripes(g, y, w, h, z, a, b, n) { for (var i = 0; i < n; i++) mk.box(g, -w / 2 + (i + 0.5) * w / n, y, z, w / n, h, 0.03, i % 2 ? b : a, 'paint'); }
  mk.def('barricade', [function (g) { [0.55, 1.0, 1.45].forEach(function (y) { stripes(g, y, 2.4, 0.22, 0, OR, WH, 8); }); mk.box(g, 0, 2.0, 0, 1.96, 0.82, 0.03, GR, 'galv'); [-0.6, 0.6].forEach(function (x) { mk.box(g, x, 1.2, -0.05, 0.05, 1.5, 0.04, GR, 'galv'); }); [-1, 1].forEach(function (x) { mk.box(g, x, 0.8, -0.04, 0.06, 1.6, 0.05, GR, 'galv'); mk.box(g, x, 0.04, 0, 0.07, 0.07, 1.3, GR, 'galv'); [-0.5, 0.5].forEach(function (z) { mk.box(g, x, 0.13, z, 0.34, 0.12, 0.26, mk.DARK, 'dull'); }); }); },
    function (g) { [0.55, 1.0, 1.45].forEach(function (y) { stripes(g, y, 2.4, 0.22, 0, OR, WH, 4); }); mk.box(g, 0, 2.0, 0, 1.96, 0.82, 0.03, GR, 'galv'); }], [26, 200], { rad: 1.7, cy: 1.2 }, { hx: 1.2, hz: 0.12, h: 1.6, mat: 'wood', see: true, brk: { how: 'fall', v: 5, drag: 0.06, kind: 'barrier' } });
  mk.def('sawhorse', [function (g) { stripes(g, 0.92, 2.5, 0.2, 0, BL, BL, 1); [-1.05, 1.05].forEach(function (x) { mk.bar(g, [x, 1.0, 0], [x, 0, -0.34], 0.028, 4, BL); mk.bar(g, [x, 1.0, 0], [x, 0, 0.34], 0.028, 4, BL); }); }], [120], { rad: 1.4, cy: 0.6 }, { hx: 1.25, hz: 0.2, h: 1, mat: 'wood', see: true, brk: { how: 'fall', v: 3, drag: 0.04, kind: 'barrier' } });
  function pic(n, w, h, bg, ink, big, small) { Y.pic(n, w, h, function (c) { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + Math.round(h * (small ? 0.40 : 0.6)) + 'px Arial, sans-serif'; c.fillText(big, w / 2, h * (small ? 0.36 : 0.53), w - 30); if (small) { c.font = '700 ' + Math.round(h * 0.19) + 'px Arial, sans-serif'; c.fillText(small, w / 2, h * 0.73, w - 30); } }); }
  pic('edgeclosed', 320, 130, '#f0eee8', '#161616', 'ROAD CLOSED', ''); pic('edgeworks', 320, 130, '#ee7a22', '#161616', 'ROAD WORK', 'NO WAY THROUGH'); pic('edgemain', 320, 130, '#ee7a22', '#161616', 'WATER MAIN BREAK', 'STREET CLOSED · TURN BACK'); pic('edgesite', 320, 130, '#1f5c8a', '#f2efe6', 'NEW HOMES HERE', 'This end of the street is shut until spring'); pic('edgeline', 480, 40, '#2b5c9e', '#f4f1e8', 'POLICE LINE   DO NOT CROSS', '');

  // ------------------------------------------------------------------ the houses across the way
  function chunk(side, k, list) {
    var L = LINE[side], mid = L.at((k + 0.5) * CH, 0), n = list.length, buf = new ArrayBuffer(n * 3 * 32), I = new Int16Array(buf), U = new Uint16Array(buf), B = new Uint8Array(buf), at = 0, V = new ArrayBuffer(n * 4 * 12), RI = new Int16Array(V), RB = new Uint8Array(V), X = new Uint16Array(n * 6), top = 4, box = new T.Box3(), i, j;
    // a wall from a to b (metres along the cut, metres inside it), its face towards (fu, fv)
    function wall(ua, va, ub, vb, fu, fv, h, d, F, seed, par) {
      var a = L.at(ua, va), b = L.at(ub, vb), o = L.at(0, 0), f = L.at(fu, fv), nx = f[0] - o[0], nz = f[1] - o[1], q; if ((b[0] - a[0]) * -nz + (b[1] - a[1]) * nx < 0) { q = a; a = b; b = q; }
      var e = at * 32, s = at * 16, len = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 64); I[s] = Math.round((a[0] - mid[0]) * 64); I[s + 1] = Math.round((a[1] - mid[1]) * 64); I[s + 2] = Math.round((b[0] - mid[0]) * 64); I[s + 3] = Math.round((b[1] - mid[1]) * 64); U[s + 4] = 0; U[s + 5] = U[s + 6] = U[s + 7] = h * 16;
      B[e + 16] = d[0]; B[e + 17] = d[1]; B[e + 18] = seed; B[e + 19] = d[3]; B[e + 20] = d[4]; B[e + 21] = d[5]; B[e + 22] = d[6]; B[e + 23] = F; U[s + 12] = 0; U[s + 13] = len; B[e + 28] = par; B[e + 29] = 3; B[e + 30] = seed; B[e + 31] = (at * 73 + 41) & 255; at++;
    }
    for (i = 0; i < n; i++) {
      var q = list[i], u = q[0], w = q[1], dp = q[2], h = q[3], d = D.donors[q[4]], seed = (Math.round(u * 7.3) + d[2]) & 255, par = RP.Facade.PAR[d[0]] || 0; top = Math.max(top, h / 4 + 3);
      wall(u, 0.05, u + w, 0.05, 0, 1, h, d, d[8], seed, par); wall(u, 0.05, u, -dp, -1, 0, h, d, 128, seed, par); wall(u + w, 0.05, u + w, -dp, 1, 0, h, d, 128, seed, par);
      [[u, 0.05], [u + w, 0.05], [u + w, -dp], [u, -dp]].forEach(function (c, m) { var p = L.at(c[0], c[1]), v = i * 4 + m; RI[v * 6] = Math.round((p[0] - mid[0]) * 64); RI[v * 6 + 1] = h * 8; RI[v * 6 + 2] = Math.round((p[1] - mid[1]) * 64); var g = [66, 92, 128, 176][seed & 3]; RB[v * 12 + 8] = g; RB[v * 12 + 9] = g - 2; RB[v * 12 + 10] = g - 6; RB[v * 12 + 11] = g > 150 ? 5 : 1; });
      [0, 1, 2, 0, 2, 3].forEach(function (m, t) { X[i * 6 + t] = i * 4 + m; });
    }
    for (j = 0; j < I.length; j += 16) { box.expandByPoint(new T.Vector3(I[j] / 64, 0, I[j + 1] / 64)); box.expandByPoint(new T.Vector3(I[j + 2] / 64, top, I[j + 3] / 64)); }
    var g = new T.Group(); g.position.set(mid[0], 0, mid[1]); g.name = 'edge ' + side + k; var a = RP.Facade.mesh(buf, box), b = RP.Ground.roofs({ v: V, i: X, n: n * 4 }, box); a.castShadow = false; g.add(a); g.add(b); g.updateMatrix(); g.matrixAutoUpdate = false; g.visible = false; C.root.add(g); g.updateMatrixWorld(true);
    E.chunks.push({ g: g, x: mid[0], z: mid[1], hx: side === 'E' ? 20 : CH / 2, hz: side === 'E' ? CH / 2 : 20 });
  }
  function houses() { for (var s in D.houses) { var H = D.houses[s], by = {}; for (var i = 0; i < H.length; i += 5) { var k = Math.floor((H[i] + H[i + 1] / 2) / CH); (by[k] = by[k] || []).push([H[i], H[i + 1], H[i + 2], H[i + 3], H[i + 4]]); } for (k in by) chunk(s, +k, by[k]); } }
  // they are solid, tile by tile, and higher than anybody climbs
  function solid(L, t) {
    for (var s in LINE) { var A = LINE[s], o = A.at(0, 0), e = s === 'E', a0 = e ? t.z0 - o[1] : t.x0 - o[0], H = D.houses[s], run = null; if (e ? t.x0 + 256 !== 4864 : s === 'N' ? t.z0 !== -5376 : t.z0 + 256 !== 7168) continue;
      var end = function () { if (!run) return; var a = Math.max(run[0], a0), b = Math.min(run[1], a0 + 256); if (b - a > 0.5) { var p = A.at((a + b) / 2, -6); L.frame(p[0], p[1], A.yaw); L.y = 0.15; L.solid({ x: 0, z: 0, hx: (b - a) / 2, hz: 6, y0: -3, y1: 70, mat: 'stone' }); L.y = null; } run = null; };
      for (var i = 0; i < H.length; i += 5) { if (H[i] + H[i + 1] < a0 || H[i] > a0 + 256) continue; if (run && H[i] - run[1] > 3.5) end(); if (!run) run = [H[i], H[i] + H[i + 1]]; else run[1] = H[i] + H[i + 1]; } end(); }
  }

  // ------------------------------------------------------------------ what shuts the way
  function row(L, m, n, w, z, o) { for (var i = 0; i < n; i++) L.add(m, -w / 2 + (i + 0.5) * w / n, z + (L.rnd() - 0.5) * 0.12, (L.rnd() - 0.5) * 0.08, o); }
  var WHY = [
    function works(L, w, z) { L.fence([[-w / 2, z], [w / 2, z]], { h: 2.44, brk: false }); L.paint('dirt', 0, z - 5, w * 0.8, 8, 0, { wear: 0.1, c: '#6d5a45' }); L.add('digger', -w * 0.12, z - 6, 0.5); if (w > 9) { L.add('pipes', w * 0.3, z - 4.5, 1.5); L.add('heap', w * 0.32, z - 9, 0); } row(L, 'barrel', Math.max(3, Math.round(w / 1.8)), w, z + 3.4); board(L, 'edgeworks', w, z + 2.1); },
    function police(L, w, z) { L.fence([[-w / 2, z], [w / 2, z]], { h: 2.44, brk: false }); var n = Math.max(1, Math.floor(w / 2.8)), i; for (i = 0; i < n; i++) { var x = -w / 2 + (i + 0.5) * w / n, y = (L.rnd() - 0.5) * 0.24, h = L.add('sawhorse', x, z + 3, y); L.sign('edgeline', x + Math.sin(y) * 0.02, 0.83, z + 3.02, 2.3, 0.19, y); if (h) L.hang(h); } row(L, 'coney', Math.max(3, Math.round(w / 2)), w, z + 4.6); board(L, 'edgeclosed', w, z + 2); if (w > 8) L.add('lighttower', w * 0.28, z - 4, 2.6); },
    function main(L, w, z) { L.fence([[-w / 2, z], [w / 2, z]], { h: 2.44, brk: false, cloth: '#2f5c48' }); row(L, 'waterwall', Math.max(2, Math.floor(w / 2.05)), w, z + 3.2, { tint: '#e2622a' }); L.paint('oil', w * 0.1, z + 6, Math.min(w * 0.7, 7), 5, 0.4, { wear: 0.1 }); board(L, 'edgemain', w, z + 1.9); row(L, 'coney', 3, w * 0.7, z + 5); if (w > 8) L.add('pipes', -w * 0.25, z - 3, 1.5); },
    function site(L, w, z) { var n = Math.max(1, Math.round(w / 2.44)), i, c = L.pick(['#28557a', '#3c6a4a', '#7a3a30']); for (i = 0; i < n; i++) L.add('hoarding', -w / 2 + i * w / n, z, 0, { s: w / n / 2.44, sy: 1, tint: c, brk: false }); L.sign('edgesite', 0, 0.75, z + 0.06, Math.min(3.4, w * 0.6), 0, 0, { wear: 0.15 }); row(L, 'barrel', Math.max(3, Math.round(w / 2.4)), w, z + 2.6); if (w > 9) { L.add('stacker', -w * 0.2, z - 5, 0.3); L.add('skip', w * 0.2, z - 5, 1.4, { tint: '#9a5a22' }); } }
  ];
  function board(L, p, w, z) { var n = w > 13 ? 2 : 1, i; for (i = 0; i < n; i++) { var x = n > 1 ? (i - 0.5) * w * 0.5 : 0, h = L.add('barricade', x, z, 0); L.sign(p, x, 1.62, z + 0.03, 1.9, 0, 0, { wear: 0.12 }); L.hang(h); } }
  function street(L, w, hd) { var z = -hd, n = Math.max(1, Math.ceil(w / 3)); WHY[((Math.round(L.x / 70) * 7 + Math.round(L.z / 70) * 13) % 4 + 4) % 4](L, w, z); for (var i = 0; i < n; i++) L.add('jersey', -w / 2 + (i + 0.5) * w / n, z + 0.75, 0, { s: Math.min(1, w / n / 3 + 0.04) }); L.solid({ x: 0, z: z, hx: w / 2 + 0.3, hz: 0.2, y1: 4.5, mat: 'metal', see: true }); }
  function along(L, w, hd) { var z = -hd - 11.5, n = Math.ceil(w / 3), i; for (i = 0; i < n; i++) L.add('jersey', -w / 2 + (i + 0.5) * w / n, z + 0.6, 0); L.fence([[-w / 2, -hd], [-w / 2, z], [w / 2, z], [w / 2, -hd]], { h: 2.44, brk: false }); L.solid({ x: 0, z: z, hx: w / 2, hz: 0.2, y1: 4.5, mat: 'metal', see: true }); }
  function open(L, w, hd) {
    var z = -hd, a = L.at(0, z), k = C.kind(a.x, a.z), i, n; if (/^(4|5|12|13|6)$/.test(k)) { n = Math.max(1, Math.round(w / 3.05)); L.fence([[-w / 2, z], [w / 2, z]], { h: 2.2, brk: false, tint: '#20352a' }); }
    else if (w > 7 && L.rnd() < 0.35) { n = Math.max(1, Math.round(w / 2.44)); var c = L.pick(['#28557a', '#3c6a4a', '#8a8478']); for (i = 0; i < n; i++) L.add('hoarding', -w / 2 + i * w / n, z, 0, { s: w / n / 2.44, sy: 1, tint: c, brk: false }); if (w > 12) L.sign('bills', L.rnd() * w * 0.4 - w * 0.2, 0.5, z + 0.06, 3.6, 0, 0, { wear: 0.4 }); }
    else L.fence([[-w / 2, z], [w / 2, z]], { h: 2.44, brk: false, cloth: w > 5 && L.rnd() < 0.6 ? L.pick(['#2f5c48', '#26282a', '#35506a']) : null });
    L.solid({ x: 0, z: z, hx: w / 2 + 0.1, hz: 0.15, y1: 4.5, mat: 'metal', see: true });
  }
  function tileIn(t) {
    if (!D || E.tiles[t.k]) return; var a = D.lots[t.k], rim = t.x0 + 256 === 4864 || t.z0 === -5376 || t.z0 + 256 === 7168; if (!a && !rim) return; E.tiles[t.k] = { t: t, a: a || [], i: 0, L: Y.lot('edge ' + t.k, { x: t.x0 + 128, z: t.z0 + 128, passing: true }) };
    // no parked car stands through a fence
    var B = t.props[3], i, m; if (!B) return; for (i = 0, m = []; i < B.length; i += 6) { var v = Math.min(4864 - B[i], B[i + 2] + 5376, 7168 - B[i + 2]); if (v > D.in - 3.5 && v < D.in + 10) continue; for (var j = 0; j < 6; j++) m.push(B[i + j]); } if (m.length < B.length) t.props[3] = new Float32Array(m);
  }
  function frame() {
    var k, o, i, n = 0, c = RP.R.camera.position, far = { low: 700, medium: 1500, high: 2600 }[RP.R.qname] || 1500, end = performance.now() + (RP.Yards.fast ? 60 : 1.5);
    if (!E.built) { if (!RP.Facade.mat || !C.count) return; E.built = true; houses(); }
    for (i = 0; i < E.chunks.length; i++) { o = E.chunks[i]; o.g.visible = Math.hypot(Math.max(0, Math.abs(c.x - o.x) - o.hx), Math.max(0, Math.abs(c.z - o.z) - o.hz)) < far; }
    for (k in E.tiles) { o = E.tiles[k]; if (o.done) continue; n++; while (o.i < o.a.length && performance.now() < end) { var a = o.a, j = o.i; o.L.frame(o.t.x0 + a[j + 1] / 4, o.t.z0 + a[j + 2] / 4, a[j + 3] / 500); (a[j] === 201 ? street : a[j] === 202 ? along : open)(o.L, a[j + 4] / 2, a[j + 5] / 4); o.i += 7; } if (o.i < o.a.length || performance.now() > end) break; solid(o.L, o.t); o.L.done(); o.done = true; if (o.t.near) o.L.near(true); } E.busy = n;
  }
  C.on('tile', tileIn); C.on('drop', function (t) { var o = E.tiles[t.k]; if (o) { if (o.done) o.L.drop(); delete E.tiles[t.k]; } });
  ['near', 'far'].forEach(function (w) { C.on(w, function (t) { var o = E.tiles[t.k]; if (o && o.done) o.L.near(w === 'near'); }); });

  // ------------------------------------------------------------------ the current
  // tiles that are open sea right out to the horizon (a hole in the middle of a river is not one)
  var X0 = -12, Z0 = -26, NX = 36, NZ = 60, SEA = null, said = -99;
  function sea() { SEA = new Uint8Array(NX * NZ); var q = [0], i, x, z; SEA[0] = 1; while (q.length) { i = q.pop(); x = i % NX; z = (i - x) / NX; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = x + d[0], b = z + d[1], k = b * NX + a; if (a < 0 || b < 0 || a >= NX || b >= NZ || SEA[k] || C.listed((a + X0) * 256 + 128, (b + Z0) * 256 + 128)) return; SEA[k] = 1; q.push(k); }); } }
  E.outer = function (x, z) { if (!SEA) sea(); var a = Math.floor(x / 256) - X0, b = Math.floor(z / 256) - Z0; return a < 0 || b < 0 || a >= NX || b >= NZ || SEA[b * NX + a] === 1; };
  // how hard, and which way, the water pulls at (x, z) → { x, z, v }: nothing in the Hudson and on Manhattan's side of the East River, stronger than anybody swims (2.7 m/s) at the end of them
  var _p = { x: 0, z: 0, v: 0 };
  E.pull = function (x, z) {
    // the middle of the East River is the end of the game (RP.Roads.over): it starts 15 m before the line, nobody swims against it 5 m past it, and it runs straight back to Manhattan's side
    var o = RP.Roads && RP.Roads.over ? RP.Roads.over(x, z) : -1e3; if (o > -15) { var gx = RP.Roads.over(x + 4, z) - o, gz = (RP.Roads.over(x, z + 20) - RP.Roads.over(x, z - 20)) / 10, gl = Math.hypot(gx, gz) || 1; _p.x = -gx / gl; _p.z = -gz / gl; _p.v = Math.min(3.8, (o + 15) * 0.14); return _p; }
    var i, out = 0; _p.x = _p.z = _p.v = 0; for (i = 0; i < 8; i++) { var a = i * PI / 4, s = Math.sin(a), c = Math.cos(a); if (E.outer(x + s * 90, z + c * 90)) out++; if (E.outer(x + s * 30, z + c * 30)) out++; } if (!out) return _p;
    // towards the middle of the nearest tile that has city or river in it (its own, when it is in one): that way always leads out of here
    var tx = Math.floor(x / 256), tz = Math.floor(z / 256), best = 1e18, r, j; for (r = 0; r < 14 && best > 1e17; r++) for (i = -r; i <= r; i++) for (j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; var mx = (tx + i) * 256 + 128, mz = (tz + j) * 256 + 128, d = (mx - x) * (mx - x) + (mz - z) * (mz - z); if (d < best && !E.outer(mx, mz)) { best = d; _p.x = mx - x; _p.z = mz - z; } }
    if (best > 1e17) { _p.x = 1500 - x; _p.z = 900 - z; } var l = Math.hypot(_p.x, _p.z) || 1; _p.x /= l; _p.z /= l; _p.v = Math.min(3.8, out * 0.76); return _p;
  };
  function step(dt) {
    var p = RP.G.player; if (!p || p.state !== 'swim' || RP.Shore) return;   /* js/shore.js brings swimmers back to Manhattan: two currents would add up */
    var f = E.pull(p.pos.x, p.pos.z); if (!f.v) return; RP.W.move(p.pos, f.x * f.v * dt, f.z * f.v * dt, p.radius, 1.2, 0.1);
    if (f.v > 1.5 && RP.G.time - said > 25) { said = RP.G.time; RP.emit('callout', 'The current is taking you back'); }
  }
  RP.sys.add('edges', {
    order: 9.5,   // (after the roads, before the traffic reads them)
    load: function () { return fetch('assets/yards/edge.json?v=1').then(function (r) { return r.json(); }).then(function (d) { D = d; }); },
    init: function () { if (RP.Roads && RP.Roads.E) D.block.forEach(function (i) { RP.Roads.E[i].ok = false; }); },
    start: function () { said = -99; for (var k in E.tiles) if (E.tiles[k].done) E.tiles[k].L.reset(); }, step: step, frame: frame
  });
})();
