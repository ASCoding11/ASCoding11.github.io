/*
 * The advertising on New York's roofs (RP.Boards): steel frames with a painted board, 3 : 1, on the low houses of the wide streets that lead to the bridges
 * and tunnels, and the same posters painted on blank walls that look out over a lower neighbor. Pictures: js/roofads.js (Screens).
 *
 * rooftops.js asks for each roof it furnishes (RP.Boards.roof), before anything else stands there; the walls of a tile are gone through once it is done.
 * Where: WHERE below, by the name of the street a house fronts on. Which house, how wide and which poster comes from the place itself, so it never changes.
 * What is drawn: one mesh with every poster and one with every plain frame, for all tiles that are in (two draw calls, seen from as far as the houses are);
 * catwalk, braces and lamps belong to the roof's own Lot and are drawn near by only.
 *   RP.Boards.list   [{ k: its tile, x, y (foot), z, yaw, w, i: which poster, wall: true if painted }]
 */
(function () {
  'use strict';
  var T = THREE, Y = RP.Yard, mk = Y.make, C = RP.City, box = mk.box, bar = mk.bar, PI = Math.PI, HP = PI / 2, B = RP.Boards = { list: [] }, mesh = null, back = null, dirty = false, wait = 0, IR = [0.06, 0.065, 0.065];
  // [the street's name, z from, z to, how many of the houses that could]
  var WHERE = [[/^Canal St/, -9e3, 9e3, 0.4], [/^[EW] Houston St/, -9e3, 9e3, 0.34], [/^Delancey St/, -9e3, 9e3, 0.4], [/^Kenmare St/, -9e3, 9e3, 0.2], [/^(10|11) Av$/, -1200, 1300, 0.32], [/^12 Av$/, -1200, 1700, 0.35], [/^(Lincoln|Holland) Tunnel/, -9e3, 9e3, 0.55], [/^7 Av S$/, -9e3, 9e3, 0.55], [/^West St$/, 2400, 5200, 0.3], [/^(1|2) Av$/, -1500, -380, 0.32], [/^Bowery$/, 3500, 4900, 0.14], [/^Varick St$/, -9e3, 9e3, 0.25]];
  function hash(a, b) { var s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }
  function street(x, z, r) { var L = RP.Roads.near(x, z, r), i, j; for (i = 0; i < L.length; i++) { if (L[i].e.deck) continue; for (j = 0; j < WHERE.length; j++) if (WHERE[j][0].test(L[i].e.name || '') && z > WHERE[j][1] && z < WHERE[j][2]) return { h: L[i], p: WHERE[j][3], at: RP.Roads.at(L[i].e, L[i].s, 0, {}) }; if (L[i].d > 14 && i > 2) break; } return null; }
  function crowded(x, z, r) { return B.list.some(function (b) { return Math.hypot(b.x - x, b.z - z) < r; }); }

  // the frame, for a board of 12 by 4 m whose foot is 3.5 m over the roof (y = 0 is 1.1 m up); the board looks to +z
  mk.def('adframe', [function (g) {
    var x, i; [-5.2, -1.75, 1.75, 5.2].forEach(function (x) { bar(g, [x, -1.1, -3.1], [x, 5.4, -0.45], 0.06, 5, IR, 'dull'); bar(g, [x, 2.3, -0.45], [x, 1.7, -2.25], 0.04, 4, IR, 'dull'); bar(g, [x, 2.2, -0.4], [x, 2.2, 1.35], 0.04, 4, IR, 'dull'); bar(g, [x, 1.3, -0.3], [x, 2.2, 1.0], 0.03, 4, IR, 'dull'); box(g, x, -1.04, -0.4, 0.5, 0.12, 0.5, mk.CONC, 'stone'); box(g, x, -1.04, -3.1, 0.5, 0.12, 0.5, mk.CONC, 'stone'); });
    for (i = 0; i < 3; i++) { x = -5.2 + i * 3.47; bar(g, [x, -0.7, -0.42], [x + 3.45, 2.2, -0.42], 0.03, 4, IR, 'dull'); bar(g, [x + 3.45, -0.7, -0.42], [x, 2.2, -0.42], 0.03, 4, IR, 'dull'); } [2.7, 4.4, 6.1].forEach(function (y) { box(g, 0, y, -0.26, 11.9, 0.1, 0.1, IR, 'dull'); });
    box(g, 0, 2.2, 0.85, 12.1, 0.04, 0.75, [0.13, 0.13, 0.125], 'galv'); [0.5, 1.0].forEach(function (y) { bar(g, [-6, 2.2 + y, 1.24], [6, 2.2 + y, 1.24], 0.018, 4, mk.GALV, 'galv'); }); for (i = 0; i <= 6; i++) bar(g, [-6 + i * 2, 2.2, 1.24], [-6 + i * 2, 3.2, 1.24], 0.018, 4, mk.GALV, 'galv');
    for (i = 0; i < 5; i++) { x = -4.8 + i * 2.4; bar(g, [x, 2.2, 1.2], [x, 2.35, 2.0], 0.022, 4, IR, 'dull'); box(g, x, 2.42, 2.05, 0.62, 0.16, 0.24, IR, 'dull'); box(g, x, 2.51, 2.02, 0.54, 0.02, 0.18, mk.LAMP, 'glow'); }
    bar(g, [6.2, -1.1, -0.3], [6.2, 6.4, -0.3], 0.025, 4, mk.GALV, 'galv'); bar(g, [6.55, -1.1, -0.3], [6.55, 6.4, -0.3], 0.025, 4, mk.GALV, 'galv'); for (i = 0; i < 19; i++) bar(g, [6.2, -0.8 + i * 0.4, -0.3], [6.55, -0.8 + i * 0.4, -0.3], 0.014, 4, mk.GALV, 'galv');
  }], [230], { rad: 7, cy: 3.2, cast: 0 }, { hx: 5.4, hz: 0.25, cz: -0.4, h: 6.4, see: true });

  // a roof: a frame along the side that looks at the street. f: rooftops.js, Roof; true if it stands
  B.roof = function (o, f) {
    var i;
    if (f.h < 6 || f.h > 27 || f.w < 8.5 && f.d < 8.5) return false; var q = street(f.x, f.z, Math.hypot(f.w, f.d) / 2 + 24); if (!q || hash(f.x * 1.3, f.z * 0.7) > q.p) return false;
    var dx = q.at.x - f.x, dz = q.at.z - f.z, u = dx * f.c - dz * f.s, v = dx * f.s + dz * f.c, ry = Math.abs(Math.sin(q.at.yaw - f.yaw)), turn = ry > 0.7 ? (v > 0 ? 0 : 2) : (u > 0 ? 1 : 3), wide = turn & 1 ? f.d : f.w, deep = turn & 1 ? f.w : f.d;   // (the street runs along the roof's x: its long side; else a short side)
    var w = Math.min(wide - 0.6, 9 + hash(f.z, f.x) * 7), s = w / 12, e = deep / 2 - 1.35 * s; if (w < 8 || deep < 5.2 * s) return false; var lx = turn === 1 ? e : turn === 3 ? -e : 0, lz = turn === 0 ? e : turn === 2 ? -e : 0, x = f.x + lx * f.c + lz * f.s, z = f.z + lz * f.c - lx * f.s; if (crowded(x, z, 26)) return false; var sn = Math.sin(f.yaw + turn * HP), cs = Math.cos(f.yaw + turn * HP); for (i = -1; i < 2; i++) for (var j = 5; j < 16; j += 5) if (C.height(x + sn * j + cs * i * w * 0.4, z + cs * j - sn * i * w * 0.4) > f.y + 3) return false;   // (a taller house in front)
    var dir = turn === 0 ? [0, 1] : turn === 2 ? [0, -1] : turn === 1 ? [1, 0] : [-1, 0], bx = lx - dir[0] * 1.0 * s, bz = lz - dir[1] * 1.0 * s, A = turn & 1 ? 2.3 * s : w / 2, D = turn & 1 ? w / 2 : 2.3 * s; for (i = 0; i < f.O.length; i += 4) if (Math.abs(f.O[i] - bx) < f.O[i + 2] + A && Math.abs(f.O[i + 1] - bz) < f.O[i + 3] + D) return false;
    f.O.push(bx, bz, A, D); f.K.push(['add', 'adframe', lx, lz, turn * HP, { s: s, y: 1.1 * s }]); B.list.push({ k: o.t.k, x: x, y: f.y + 3.5 * s, z: z, yaw: f.yaw + turn * HP, w: w, i: Math.floor(hash(x, z) * 12), roof: f.y }); dirty = true; return true;
  };
  // the blank walls of a tile, on the line to a lower neighbor
  B.walls = function (t) {
    if (!t.wallBuf || !t.wallBuf.byteLength) return; var I = new Int16Array(t.wallBuf), V = new Uint16Array(t.wallBuf), b = new Uint8Array(t.wallBuf), ox = t.x0 + 128, oz = t.z0 + 128;
    for (var o = 0; o < I.length; o += 16) {
      var e = o * 2, st = RP.Facade.STYLES[b[e + 16]]; if ((b[e + 23] & 3) !== 0 || !st || st.all || RP.Fronts.h11(b[e + 31] + RP.Facade.seed(b[e + 16], b[e + 18], b[e + 19])) >= 0.5) continue;   // (blank for certain: the rule of the walls' own shader, facade.js)
      var y0 = V[o + 4] / 64, y1 = V[o + 5] / 64, dx = (I[o + 2] - I[o]) / 64, dz = (I[o + 3] - I[o + 1]) / 64, L = Math.hypot(dx, dz); if (y1 > 40 || y1 - y0 < 4 || L < 8.5) continue; dx /= L; dz /= L;
      var x = I[o] / 64 + ox + dx * L / 2, z = I[o + 1] / 64 + oz + dz * L / 2, nx = dz, nz = -dx, q = street(x, z, 34); if (!q || hash(x, z) > q.p * 2) continue;
      var w = Math.min(L - 1, (y1 - y0 - 1.4) * 3, 15); if (w < 7) continue; var h = w / 3, y = y1 - 0.9 - h, clear = true, i, j; for (i = -1; i < 2 && clear; i++) for (j = 1; j < 13; j += 2.8) { var X = x + dx * i * w * 0.45 + nx * j, Z = z + dz * i * w * 0.45 + nz * j; if (C.floor(X, Z) + C.height(X, Z) > y - 0.3 || C.height(X, Z) > y - 0.3) clear = false; } if (!clear || crowded(x, z, 26)) continue;
      B.list.push({ k: t.k, x: x + nx * 0.07, y: y, z: z + nz * 0.07, yaw: Math.atan2(nx, nz), w: w, i: Math.floor(hash(z, x) * 12), wall: true }); dirty = true;
    }
  };
  B.drop = function (k) { var n = B.list.length; B.list = B.list.filter(function (b) { return b.k !== k; }); if (B.list.length !== n) dirty = true; };

  function build() {
    dirty = false; if (!mesh) { mesh = new T.Mesh(new T.BufferGeometry(), RP.RoofAds.material()); back = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ color: 0x3a3d3d })); [mesh, back].forEach(function (m) { m.frustumCulled = false; m.matrixAutoUpdate = false; RP.R.scene.add(m); }); }
    var P = [], N = [], U = [], X = [], p = [], n = [], ix = [];
    function quad(P, N, X, b, a, u, v, w, nn, U, uv) { var c = Math.cos(b.yaw), s = Math.sin(b.yaw), k = P.length / 3; [a, u, v, w].forEach(function (q) { P.push(b.x + q[0] * c + q[2] * s, b.y + q[1], b.z + q[2] * c - q[0] * s); N.push(nn[0] * c + nn[2] * s, nn[1], nn[2] * c - nn[0] * s); }); X.push(k, k + 1, k + 2, k, k + 2, k + 3); if (uv) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); }
    function solid(b, x0, x1, y0, y1, z0, z1) { quad(p, n, ix, b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]); quad(p, n, ix, b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); quad(p, n, ix, b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); quad(p, n, ix, b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); quad(p, n, ix, b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]); }
    B.list.forEach(function (b) { var w = b.w / 2, h = b.w / 3, s = b.w / 12, z = b.wall ? 0 : 0.03; quad(P, N, X, b, [-w, 0, z], [w, 0, z], [w, h, z], [-w, h, z], [0, 0, 1], U, RP.RoofAds.uv(b.i)); if (b.wall) return; solid(b, -w - 0.12, w + 0.12, -0.12, h + 0.12, -0.2, 0); [-5.2, -1.75, 1.75, 5.2].forEach(function (x) { solid(b, x * s - 0.09, x * s + 0.09, b.roof - b.y, h, -0.42, -0.24); }); });
    [[mesh, P, N, X, U], [back, p, n, ix]].forEach(function (q) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q[1], 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q[2], 3)); if (q[4]) g.setAttribute('uv', new T.Float32BufferAttribute(q[4], 2)); g.setIndex(q[3]); q[0].geometry.dispose(); q[0].geometry = g; q[0].visible = q[1].length > 0; });
  }
  RP.sys.add('boards', { order: 43, frame: function (dt) { if (!dirty || !RP.RoofAds || (wait += dt || 0.016) < 0.4) return; wait = 0; build(); } });
  C.on('drop', function (t) { B.drop(t.k); });
})();
