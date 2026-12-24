/*
 * The door that opens when somebody gets into a car or out of it (RP.Doors). Which car, which side and how far: RP.Board.door(v) (js/board.js), which
 * moves the body. For that second the car leaves the pool of js/cars.js and is drawn as two pieces of the same shape, the car without its door and
 * the door on its hinge (cut in the shader along the outline fleet.json gives: tools/cars/doors.mjs), with an inside made here. One car at a time.
 *   RP.Doors.can(v)     this kind has a door that opens      RP.Doors.v, .open     the car it is on just now, 0 to 1
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, C = RP.Cars, X = RP.Doors = { v: null, open: 0, most: 1.08 }, U = null, kit = null, inner = {}, last = null, was = 0, side = 1, out = false;
  X.can = function (v) { return !!(v && !(v.bits >> 14 & 3) && v.h && v.h.K && v.h.K.door && RP.Board); };

  function inside(P, z, y) { var k = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && z < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; }
  // how far out the car's skin is at (z, y) on its left, from the shape itself; 0: nothing there
  function skin(S, W, z, y) {
    var p = S.P, x = S.X, best = 0, i, K = 1 / 4096; for (i = 0; i < x.length; i += 3) {
      var a = x[i] * 3, b = x[i + 1] * 3, c = x[i + 2] * 3; if (p[a] < 1200) continue; var az = p[a + 2] * K, ay = p[a + 1] * K, bz = p[b + 2] * K, by = p[b + 1] * K, cz = p[c + 2] * K, cy = p[c + 1] * K, d = (by - cy) * (az - cz) + (cz - bz) * (ay - cy); if (Math.abs(d) < 1e-7) continue;
      var u = ((by - cy) * (z - cz) + (cz - bz) * (y - cy)) / d, v = ((cy - ay) * (z - cz) + (az - cz) * (y - cy)) / d; if (u < -0.001 || v < -0.001 || u + v > 1.002) continue; var q = (p[a] * u + p[b] * v + p[c] * (1 - u - v)) * K; if (q > best && q < W + 0.01) best = q;
    } return best;
  }
  // a row of such numbers without its gaps (0) and without what stands out of the skin (the mirror)
  function even(A, ring) { var n = A.length, i, j, m = function (R) { return A.map(function (x, i) { var L = []; for (var j = -R; j <= R; j++) { var k = i + j; if (ring) k = (k + n) % n; if (A[k] > 0) L.push(A[k]); } L.sort(function (a, b) { return a - b; }); return L.length ? L[L.length >> 1] : 0; }); }, W = m(5), N = m(1); return A.map(function (x, i) { return !x || Math.abs(x - W[i]) > 0.06 ? W[i] || W.reduce(function (a, b) { return a || b; }, 0) : N[i]; }); }

  // The edge of a door, its inside and the frame of the opening, for the left side (the right one is its mirror)
  function make(K, kind) {
    var S = C.skinOf(kind); if (!S) return null; var P = K.door, W = K.W / 2, lo = 9, hi = -9, bot = 9, top = 0, i, j; P.forEach(function (p) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); bot = Math.min(bot, p[1]); top = Math.max(top, p[1]); });
    var belt = K.belt || K.seat[1] + 0.5, mid = (lo + hi) / 2, L = [], sx = function (z, y) { var d, q; for (d = 0; d < 0.12; d += 0.02) { q = skin(S, W, z + (mid - z) * d, y + ((bot + top) / 2 - y) * d); if (q > 0.35) return q; } return 0; };
    P.forEach(function (a, n) { var b = P[(n + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 0.09)); for (j = 0; j < m; j++) L.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); });
    var area = 0; L.forEach(function (a, n) { var b = L[(n + 1) % L.length]; area += a[0] * b[1] - b[0] * a[1]; }); if (area < 0) L.reverse();
    var Lx = even(L.map(function (a) { return sx(a[0], a[1]); }), true); L.forEach(function (a, i) { a.push(Lx[i] - 0.010, 0.13 - 0.085 * M.smooth(M.clamp((a[1] - belt + 0.10) / 0.16, 0, 1))); });
    function geo() { return { p: [], n: [], c: [], x: [] }; }
    function quad(g, a, b, c, d, col) { var u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]), k = g.p.length / 3; if (l < 1e-7) return; [a, b, c, d].forEach(function (q) { g.p.push(q[0], q[1], q[2]); g.n.push(n[0] / l, n[1] / l, n[2] / l); g.c.push(col, col, col); }); g.x.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    function box(g, x0, x1, y0, y1, z0, z1, col) { quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col); quad(g, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col); quad(g, [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], col); quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); quad(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col); }
    // [paint on the door's edge, the rubber and lining, the frame of the opening]. Outline runs so that outward is (dy, -dz) in (z, y)
    var edge = geo(), lin = geo(), jamb = geo(), cab = geo();
    L.forEach(function (a, n) {
      var b = L[(n + 1) % L.length], A = [a[2], a[1], a[0]], B = [b[2], b[1], b[0]], A2 = [a[2] - a[3], a[1], a[0]], B2 = [b[2] - b[3], b[1], b[0]]; quad(edge, A, B, B2, A2, 1);
      quad(jamb, [a[2] - 0.012, a[1], a[0]], [a[2] - 0.12, a[1], a[0]], [b[2] - 0.12, b[1], b[0]], [b[2] - 0.012, b[1], b[0]], 0.8);
      if (a[1] > belt - 0.02 || b[1] > belt - 0.02) { var f = function (q) { var cz = mid, cy = belt + (top - belt) * 0.45, dz = cz - q[0], dy = cy - q[1], l = Math.hypot(dz, dy) || 1, k = 0.055 / l; return [q[2] - q[3] - 0.004, Math.max(belt, q[1] + dy * k), q[0] + dz * k]; }; quad(lin, A2, f(a), f(b), B2, 0.035); }   // the window's frame
    });
    // the lining below the window: columns from the sill to the belt, lighter in the middle
    var N = 10, rows = [0, 0.10, 0.30, 0.62, 0.82, 1], z0 = lo + 0.012, z1 = hi - 0.012, foot = function (z) { for (var y = bot; y < belt; y += 0.02) if (inside(P, z, y + 0.006)) return y + 0.008; return belt; }, at = [];
    for (i = 0; i <= N; i++) { var z = z0 + (z1 - z0) * i / N, y0 = foot(z), y1 = Math.max(y0, belt); while (y1 > y0 && !inside(P, z, y1 - 0.004)) y1 -= 0.02; at.push(rows.map(function (r) { var y = y0 + (y1 - y0) * r; return [sx(z, y), y, z]; })); }
    rows.forEach(function (r, j) { var X = even(at.map(function (c) { return c[j][0]; })); at.forEach(function (c, i) { c[j][3] = X[i]; c[j][0] = X[i] - 0.14 - (r > 0.2 && r < 0.9 ? 0.02 : 0); }); });
    var tone = [0.014, 0.02, 0.042, 0.042, 0.02]; for (i = 0; i < N; i++) for (j = 0; j < 5; j++) quad(lin, at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1], tone[j]);
    for (i = 0; i < N; i++) { var e0 = at[i][5], e1 = at[i + 1][5]; quad(lin, e0, e1, [e1[3] - 0.012, e1[1] + 0.004, e1[2]], [e0[3] - 0.012, e0[1] + 0.004, e0[2]], 0.02); }   // (its top, where the glass goes in)
    var xi = at[N >> 1][3][3] - 0.16, h = belt - bot; box(lin, xi - 0.075, xi + 0.03, bot + h * 0.60, bot + h * 0.68, lo + 0.12, mid + 0.18, 0.03); box(lin, xi - 0.045, xi + 0.02, bot + h * 0.09, bot + h * 0.24, lo + 0.2, hi - 0.3, 0.018); box(lin, xi - 0.028, xi + 0.02, bot + h * 0.80, bot + h * 0.84, mid + 0.14, mid + 0.27, 0.45);   // armrest, pocket, handle
    // a dark floor, far wall and wall to the engine: the plainer shapes of a car have none, and one looked through it to the road
    var cx = Math.max(0.5, W - 0.17), back = lo - (top - bot > 1.35 ? 0.05 : 0.95), fr = hi + 0.12, y0 = bot + 0.02, yb = belt - 0.03, in1 = at[N >> 1][1][3] - 0.10; quad(cab, [-cx, y0, back], [-cx, y0, fr], [in1, y0, fr], [in1, y0, back], 0.012); quad(cab, [-cx, y0, back], [-cx, yb, back], [-cx, yb - 0.22, fr], [-cx, y0, fr], 0.02); quad(cab, [-cx, y0, fr], [-cx, yb - 0.22, fr], [cx - 0.1, yb - 0.22, fr], [cx - 0.1, y0, fr], 0.02); quad(cab, [cx - 0.1, y0, back], [cx - 0.1, yb, back], [-cx, yb, back], [-cx, y0, back], 0.03);
    function mesh(g, sd) { var q = new T.BufferGeometry(), p = g.p.slice(), n = g.n.slice(), x = g.x.slice(), i; if (sd < 0) { for (i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (i = 0; i < x.length; i += 3) { var t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(g.c, 3)); q.setIndex(x); return q; }
    var low = P.filter(function (p) { return p[1] < belt + 0.02; }), hz = Math.max.apply(null, low.map(function (p) { return p[0]; })) - 0.03, o = { x0: at[N >> 1][4][3] - 0.17, x1: (sx(mid, top - 0.06) || W * 0.7) - 0.07, belt: belt, top: top, W: W, hinge: [at[N >> 1][3][3] - 0.05, hz], P: P };
    [1, -1].forEach(function (sd) { o[sd] = [edge, lin, jamb, cab].map(function (g) { return mesh(g, sd); }); }); return o;
  }

  function init() {
    if (kit || !C.ready) return; var pts = []; for (var i = 0; i < 14; i++) pts.push(new T.Vector2()); U = { uRow: { value: 0 }, uDoorA: { value: new T.Vector4() }, uDoorB: { value: new T.Vector3() }, uDoorP: { value: pts }, uDoorN: { value: 0 } };
    var part = function (n) { return Object.assign({ uPart: { value: n } }, U); }, g = new T.Group(), d = new T.Group(), none = new T.BufferGeometry(), mk = function (m, to, ro) { var q = new T.Mesh(none, m); q.frustumCulled = false; q.receiveShadow = true; q.castShadow = m === paint || m === lining; q.renderOrder = ro || 0; to.add(q); return q; };
    var paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0 }), lining = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }); g.matrixAutoUpdate = d.matrixAutoUpdate = false; g.visible = d.visible = false;
    kit = { g: g, d: d, paint: paint, body: mk(C.stuff(false, part(0)), g), glass: mk(C.stuff(true, part(0)), g, 2), jamb: mk(paint, g), cab: mk(lining, g), door: mk(C.stuff(false, part(1)), d), pane: mk(C.stuff(true, part(1)), d, 2), edge: mk(paint, d), lining: mk(lining, d), key: '' };
    [kit.body, kit.glass, kit.door, kit.pane].forEach(function (m) { m.scale.setScalar(C.SC); m.matrixAutoUpdate = false; m.updateMatrix(); }); RP.R.scene.add(g); RP.R.scene.add(d);
  }
  // (its two programs are made while the game loads, not when the first door is opened)
  RP.sys.later && RP.sys.later('doors', function () { init(); if (!kit) return; var k = Object.keys(C.kinds).find(function (k) { return C.has(k) && C.kinds[k].door; }); if (!k) return; var h = { kind: k, lvl: 1 }, L = [kit.body, kit.glass], s = new T.Scene(); s.fog = RP.R.scene.fog; s.environment = RP.R.scene.environment; L.forEach(function (m, i) { m.geometry = C.piece(h, i === 1); }); kit.g.visible = true; try { RP.R.renderer.compile(kit.g, RP.R.camera, RP.R.scene); } catch (e) { console.warn(e); } kit.g.visible = false; }, 45);

  var _t = new T.Matrix4(), _r = new T.Matrix4();
  function show(v, sd, open) {
    var h = v.h, K = h.K, k = h.kind, o = inner[k] || (inner[k] = make(K, k)); if (!o) return hide(); if (X.v && (X.v !== v || X.h !== h)) hide(); init(); var key = k + sd;
    if (kit.key !== key) { kit.key = key; [['body', 0], ['glass', 1], ['door', 0], ['pane', 1]].forEach(function (q) { var m = kit[q[0]]; m.geometry = C.piece(h, !!q[1]); }); kit.edge.geometry = o[sd][0]; kit.lining.geometry = o[sd][1]; kit.jamb.geometry = o[sd][2]; kit.cab.geometry = o[sd][3]; }
    U.uRow.value = h.i; U.uDoorA.value.set(sd, o.x0, o.x1, o.belt); U.uDoorB.value.set(o.W + 0.02, o.hinge[1], o.top); U.uDoorN.value = Math.min(14, o.P.length); for (var i = 0; i < U.uDoorN.value; i++) U.uDoorP.value[i].set(o.P[i][0], o.P[i][1]);
    var c = RP.col(h.hex || '#888888'); kit.paint.color.copy(c).multiplyScalar(0.72); if (!h.solo) C.solo(h, true); X.v = v; X.h = h; X.open = open; kit.g.visible = kit.d.visible = true;
    kit.g.matrix.copy(h.m); _t.makeTranslation(sd * o.hinge[0], 0, o.hinge[1]); _r.makeRotationY(-sd * X.most * open); kit.d.matrix.copy(h.m).multiply(_t).multiply(_r).multiply(_t.makeTranslation(-sd * o.hinge[0], 0, -o.hinge[1])); kit.g.matrixWorldNeedsUpdate = kit.d.matrixWorldNeedsUpdate = true;
  }
  X.show = show;   // (tests/cars.html?door=0.8,1)
  function hide() { if (X.h) { C.solo(X.h, false); } X.v = X.h = null; X.open = 0; if (kit) kit.g.visible = kit.d.visible = false; }
  function sound(shut, v) { var A = RP.Audio; if (!A) return; if (!A.play || !A.play('door.metal', { pos: v.pos, gain: shut ? 0.5 : 0.22, rate: shut ? 1.15 : 1.7, lp: shut ? 1500 : 2600, ref: 3, vary: 0.06, prio: 2 })) A.mech(shut ? 'close' : 'open', v.pos); }
  // somebody getting out stands where the door has to go: it waits until the player has stepped out of its way (or the car is driven off)
  function inWay(v, sd) { var p = RP.G.player, o = inner[v.h.kind]; if (!o || !p || p.vehicle) return false; var c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z, x = (dx * c - dz * s) * sd - o.hinge[0], z = dx * s + dz * c - o.hinge[1]; return x > -0.4 && z < 0.4 && x * x + z * z < 2.4; }
  function frame(dt) {
    var v = last, live = v && v.h && v.h.i >= 0 && v.h.lvl < 2 && X.can(v) && !v.dead, d = live ? RP.Board.door(v) : null, o = d ? d.open : 0;
    if (d) { side = d.side < 0 ? -1 : 1; out = !v.driver; }
    if (live && out && !v.driver && was > o) { if (o < was && inWay(v, side)) o = was; else o = Math.max(o, was - (dt || 0) * 2.6); }
    if (o > 0.004) { if (was <= 0.004) sound(false, v); show(v, side, o); } else { if (was > 0.004 && X.v) sound(true, X.v); if (X.h) hide(); } was = o > 0.004 ? o : 0;
  }
  RP.on('enter', function (v) { last = v; }); RP.on('leave', function (v) { last = v; });
  RP.sys.add('doors', { order: 30.6, clear: function () { hide(); last = null; was = 0; }, frame: frame });
})();
