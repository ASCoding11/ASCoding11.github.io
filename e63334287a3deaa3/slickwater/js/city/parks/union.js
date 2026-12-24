/*
 * Union Square: the market's white tents on its west and north sides (Mondays, Wednesdays, Fridays and Saturdays, eight to six), the general on
 * his horse above the south steps, two flights of four (their places from the map; how high they stand is our guess: an eighth of a metre each), the flagstaff on its drum, the pavilion, the round steel-and-glass heads of the subway. Layout: OpenStreetMap and the State's aerial pictures.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, GX = 834.1, GZ = 2397.5, FX = 833.7, FZ = 2328.3, PX = 834.5, PZ = 2262, JX = 797.7, JZ = 2338;
  // is it market day? (day 1 of the game is a Monday)
  K.market = function () { var c = RP.Clock, d = c ? (c.day - 1) % 7 : 0, h = c ? c.h : 12; return [0, 2, 4, 5].indexOf(d) >= 0 && h >= 7.5 && h < 18.5; };
  // The ground is the measured one (assets/parks/union.json, tools/parks/heights.py): a terrace 1.4 to 1.9 m over the sidewalks, held by walls, with steps at
  // the entrances. Only the fan before the general is drawn to a rule: two flights of four steps. Flights: metres from the general where each begins.
  var FL = [19.5, 34.5], TREAD = 0.35, RISE = 0.16, UP = RISE * 8 + 0.02, FAN = 1.152;
  // and behind the pavilion, where seven steps run up the whole width in scallops: x of the first, metres between, z of their foot, z of their head
  var SX = 812, SD = 3, FOOT = [2280.8, 2281.2, 2281.1, 2280.6, 2279.8, 2280.8, 2279.3, 2278.3, 2278.6, 2280.1, 2280.6, 2280.3, 2281.4, 2280.6], HEAD = [2285.6, 2285.2, 2284.9, 2284.7, 2284.6, 2284.4, 2282.9, 2281.9, 2281.9, 2284.2, 2285.1, 2285.2, 2285.6, 2285.6], ST = 7, SH = 1.26;
  function along(A, x) { var u = (x - SX) / SD, i = Math.max(0, Math.min(A.length - 2, Math.floor(u))); return A[i] + (A[i + 1] - A[i]) * (u - i); }
  function soft(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function rise(x, z) {
    var scan = K.own.union.scan, h = scan ? scan(x, z) : 0; if (Math.abs(x - PX) < 16 && Math.abs(z - PZ) < 6.5) return 0; if (x > SX && x < SX + SD * 13 && z > 2276 && z < 2289) { var a = along(FOOT, x), e = along(HEAD, x); return z < a ? Math.min(h, 0.12) : z < e ? 0.1 + (z - a) / (e - a) * (SH - 0.1) : h + (SH - h) * Math.max(0, 1 - (z - e) / 3); } if (z < 2375 || z > 2437) return h; var dx = x - GX, dz = z - GZ, r = Math.hypot(dx, dz), t = soft((Math.abs(Math.atan2(dx, dz)) - FAN) / 0.12), f = UP;
    if (r > 38 || r < 8 && t) return r > 38 ? h : UP; if (t === 1) return h; FL.forEach(function (o) { f -= Math.max(0, Math.min(1, (r - o) / (TREAD * 4))) * RISE * 4; }); return f + (h - f) * t;
  }
  function base(x, z) { return Y + rise(x, z); }
  K.add('union', {
    h: rise, follow: true, fine: function (x, z) { if (x > SX - 2 && x < SX + SD * 13 + 2 && z > 2276 && z < 2289) return x > SX && x < SX + SD * 13 && z > along(FOOT, x) && z < along(HEAD, x) + 0.3 ? 2 : 1; var r = z > 2395 ? Math.hypot(x - GX, z - GZ) : 0; return !r || Math.abs(Math.atan2(x - GX, z - GZ)) > FAN ? 0 : FL.some(function (o) { return r > o && r < o + TREAD * 4; }) ? 2 : FL.some(function (o) { return r > o - 0.8 && r < o + 2.2; }) ? 1 : 0; },
    near: 200, cut: [[834.5, 2262, 5], [866.5, 2262.5, 4], [875.5, 2376, 3]], stone: 'pkGranite',
    ground: [['water', 0.5, K.disc(JX, JZ, 1.7, 20), true], ['water', 0.62, K.disc(792.6, 2422.4, 1.9, 20), true], ['pale', 0.012, K.disc(FX, FZ, 8.2, 40), true]],
    noTree: function (x, z) { return x < 787 && z < 2336 || z < 2256 || Math.hypot(x - FX, z - FZ) < 8.6 || Math.hypot(x - 813.7, z - 2421.7) < 7 || Math.hypot(x - 869, z - 2388) < 7; },
    things: function (S, p, L) {
      var i, j, T = ['pkstall0', 'pkstall1'], H = RP.M.rng(91), tint = RP.Pool.tint, y = Y;
      function stall(x, z, yaw, n) { var s = Math.sin(yaw), c = Math.cos(yaw); S.add('pktent', x, y, z, yaw); S.add(T[n % 2], x + s * 1.0, y, z + c * 1.0, yaw); if (n % 3) S.add(T[(n >> 1) % 2], x + c * 1.35 - s * 0.6, y, z - s * 1.35 - c * 0.6, yaw + Math.PI / 2); K.solid(p, { x: x + s, z: z + c, hx: 1.25, hz: 0.45, yaw: yaw, y0: y, y1: y + 0.95, mat: 'wood' }); }
      if (K.market()) {
        for (i = 0; i < 23; i++) if (i !== 8 && i !== 15) { stall(782.6, 2248 + i * 3.7, -Math.PI / 2, i); if (i % 9 !== 4) stall(774.2, 2249 + i * 3.7, Math.PI / 2, i + 5); }
        for (i = 0; i < 17; i++) if (i !== 6 && i !== 12) stall(795 + i * 4.4, 2240.2, Math.PI, i + 2);
        for (i = 0; i < 26; i++) { var x = 777 + H() * 3, z = 2250 + H() * 80; S.add(H() < 0.6 ? 'bedYellow' : 'bedPink', x > 778.5 ? 781 : 775.6, y, z, H() * 6, 0.5); }
      }
      // tables under the plane trees by the pavilion and on the two seating corners; chess players keep the south-west corner
      K.scatter(p, S, ['pkset0', 'pkset2', 'pkset1'], 796, 2350, 804, 2362, 2.6, 0.6, null, [[JX, JZ, 6]]); K.scatter(p, S, ['pkset2', 'pkset1'], 818, 2250, 851, 2255, 2.6, 0.7);
      for (i = 0; i < 7; i++) { y = p.y(808 + i * 2.4, 2440.6 + (i % 2) * 1.2); S.add('pkchess', 808 + i * 2.4, y, 2440.6 + (i % 2) * 1.2, 0.2 * i); K.solid(p, { x: 808 + i * 2.4, z: 2440.6 + (i % 2) * 1.2, hx: 0.45, hz: 0.45, y0: y, y1: y + 0.75, mat: 'stone' }); }
      [[812, 2389], [856, 2389], [815, 2345], [853, 2345], [800, 2290], [866, 2292], [837, 2446.6], [802.5, 2443]].forEach(function (q) { y = p.y(q[0], q[1]); S.add('basket', q[0], y, q[1], 0); K.solid(p, { x: q[0], z: q[1], hx: 0.28, hz: 0.28, y0: y, y1: y + 0.86, mat: 'metal' }); });
      for (j = 0; j < 4; j++) S.add('pkumb', 799 + j * 1.2, p.y(799 + j * 1.2, 2352 + j * 3.1), 2352 + j * 3.1, j, 1, 1, tint(0.9, 0.88, 0.8));
    },
    build: [general, flagstaff, figures, pavilion, domes, stairs],
    here: function (p) { var J = [], i; for (i = 0; i < 4; i++) { var a = i * TAU / 4; J.push([JX + Math.sin(a) * 0.6, 1.45, JZ + Math.cos(a) * 0.6, 0.02, 0.5, a, 0.02, 14, 0.9]); } K.jets(p, J); }, gone: K.jetsOff
  });
  function general(k) {
    var i, Y = 0.15 + UP, y = K.plinth(k, GX, GZ, 0, [[4.6, 7.0, 0.35], [3.9, 6.2, 0.3], [2.7, 4.9, 0.4]], Y, 'pkGranite'); k.at(GX, GZ, 0, y); k.box(0, 0, 2.35, 4.5, 0, 2.9, 'pkGranite', { plain: true }); k.cornice([-1.17, -2.25, 1.17, -2.25, 1.17, 2.25, -1.17, 2.25], 2.75, [[0, 0], [0.08, 0], [0.24, 0.16], [0.24, 0.28], [0, 0.34]], 'pkGranite'); k.box(0, 0, 1.75, 4.0, 3.0, 3.35, 'pkBronze', { plain: true });
    k.box(0, 2.27, 1.5, 0.05, 1.0, 1.9, 'pkBronzeD', { plain: true }); k.at(); k.solid(GX, GZ, 1.4, 2.4, y, y + 3.2); K.horse(k, GX, y + 3.35, GZ, 0, 4.1, 'pkBronze', { rider: { arm: [3, 5], hat: 'cocked', cape: true, coat: true } });
    for (i = 0; i < 16; i++) { var a = i / 16 * TAU, b = (i + 1) / 16 * TAU, A = [GX + Math.sin(a) * 4.4, GZ + Math.cos(a) * 5.2], B = [GX + Math.sin(b) * 4.4, GZ + Math.cos(b) * 5.2]; k.lathe(A[0], A[1], [[0.09, Y], [0.07, Y + 0.8], [0.11, Y + 0.86], [0, Y + 0.98]], 6, 'pkIron'); k.tube([[A[0], Y + 0.78, A[1]], [(A[0] + B[0]) / 2, Y + 0.55, (A[1] + B[1]) / 2], [B[0], Y + 0.78, B[1]]], 0.02, 4, 'pkIron'); }
  }
  // the staff stands on a drum eleven metres across with a frieze of people in bronze round it
  function flagstaff(k) {
    var Y = base(FX, FZ);
    k.steps && k.lathe(FX, FZ, [[7.2, Y - 0.1], [7.2, Y + 0.16], [6.7, Y + 0.16], [6.7, Y + 0.32], [6.2, Y + 0.32], [6.2, Y + 0.48], [5.6, Y + 0.48], [5.6, Y + 0.95], [5.45, Y + 1.0]], 48, 'pkGranite'); k.lathe(FX, FZ, [[5.4, Y + 1.0], [5.4, Y + 2.5]], 48, 'pkBronze'); k.lathe(FX, FZ, [[5.45, Y + 2.5], [5.75, Y + 2.62], [5.75, Y + 2.8], [0, Y + 2.95]], 48, 'pkGranite');
    for (var i = 0; i < 40; i++) { var a = i / 40 * TAU; if (i % 10 === 0) k.box(FX + Math.sin(a) * 5.42, FZ + Math.cos(a) * 5.42, 0.7, 0.12, Y + 1.0, Y + 2.5, 'pkBronzeD', { yaw: a, plain: true }); else K.man(k, FX + Math.sin(a) * 5.36, Y + 1.04, FZ + Math.cos(a) * 5.36, a + (i % 3 - 1) * 0.7, 1.22 + (i * 7 % 5) * 0.03, 'pkBronze', { robe: i % 3 === 0, arm: [i % 5, (i * 3) % 5] }); }
    k.lathe(FX, FZ, [[0.95, Y + 2.9], [0.95, Y + 3.5], [0.6, Y + 3.9], [0.42, Y + 4.6], [0.3, Y + 7], [0.2, Y + 22], [0.1, Y + 38], [0.28, Y + 38.2], [0, Y + 38.7]], 14, 'pkBronze'); k.flagpole ? flag(k, FX, Y + 35, FZ) : 0; k.solid(FX, FZ, 4.1, 4.1, Y, Y + 2.9); k.solid(FX, FZ, 4.1, 4.1, Y, Y + 2.9, Math.PI / 4); k.solid(FX, FZ, 5.1, 5.1, Y - 0.2, Y + 0.45, 0.39);
  }
  // a flag hanging out a little: thirteen stripes and a blue corner
  function flag(k, x, y, z) { var i, w = 5.2, h = 3.0, F = function (u) { return Math.sin(u * 3.1) * 0.35 * u; }; for (i = 0; i < 13; i++) for (var j = 0; j < 4; j++) { var a = j / 4, b = (j + 1) / 4, t = y + h - h * i / 13, u = y + h - h * (i + 1) / 13; K.face(k, [[x + 0.15 + w * a, t - a * 0.5, z + F(a)], [x + 0.15 + w * b, t - b * 0.5, z + F(b)], [x + 0.15 + w * b, u - b * 0.5, z + F(b)], [x + 0.15 + w * a, u - a * 0.5, z + F(a)]], i < 7 && j < 2 ? 'pkBlue' : i % 2 ? 'pkWhite' : 'pkRed', [0, 0, 1], true); } }
  K.flag = flag;
  function figures(k) {
    var y = K.plinth(k, 833.7, 2287.4, 0, [[2.6, 2.6, 0.3], [1.9, 1.9, 0.35], [1.4, 1.4, 1.7], [1.6, 1.6, 0.22]], base(833.7, 2287.4), 'pkGranite'); K.man(k, 833.7, y, 2287.4, 0, 2.75, 'pkBronze', { coat: true, cape: true, beard: true, arm: [4, 0] });              // the president
    y = K.plinth(k, 869.3, 2338.0, Math.PI / 2, [[2.8, 2.8, 0.3], [2.0, 2.0, 0.3], [1.45, 1.45, 1.7], [1.7, 1.7, 0.25]], base(869.3, 2338.0), 'pkGranite'); K.man(k, 869.3, y, 2338.0, Math.PI / 2, 2.6, 'pkBronze', { coat: true, arm: [2, 4] });                      // the young marquis
    y = K.plinth(k, 778.1, 2406.2, 0, [[1.8, 1.8, 0.35], [1.1, 1.1, 0.4]], base(778.1, 2406.2), 'pkGraniteP'); K.man(k, 778.1, y, 2406.2, 0, 2.3, 'pkBronzeD', { robe: true, cape: true, arm: [2, 0], staff: 1 });                                                       // a walker with a staff, in his garden
    // the mother and her children over the drinking fountain
    var Y = base(JX, JZ);
    k.lathe(JX, JZ, [[3.0, Y - 0.1], [3.0, Y + 0.15], [2.6, Y + 0.15], [2.6, Y + 0.3], [2.05, Y + 0.3], [2.05, Y + 0.62], [1.75, Y + 0.62], [1.7, Y + 0.3]], 24, 'pkGranite'); y = K.plinth(k, JX, JZ, Math.PI / 4, [[1.4, 1.4, 0.9], [1.0, 1.0, 0.7], [1.3, 1.3, 0.2]], Y, 'pkGranite'); K.man(k, JX, y, JZ, -Math.PI / 2, 2.3, 'pkBronze', { robe: true, arm: [4, 2] }); K.man(k, JX - 0.5, y, JZ + 0.45, -1.2, 1.15, 'pkBronze', { robe: true, arm: [3, 0] }); k.solid(JX, JZ, 1.75, 1.75, Y, Y + 0.62); k.solid(JX, JZ, 1.75, 1.75, Y, Y + 0.62, Math.PI / 4);
    Y = base(792.6, 2422.4);
    k.lathe(792.6, 2422.4, [[2.35, Y - 0.1], [2.35, Y + 0.72], [1.95, Y + 0.72], [1.9, Y + 0.2]], 24, 'pkGranite'); k.solid(792.6, 2422.4, 2, 2, Y, Y + 0.72); k.solid(792.6, 2422.4, 2, 2, Y, Y + 0.72, Math.PI / 4);   // the garden's pool
    Y = base(877.3, 2367.5); K.basin(k, 877.3, 2367.5, 1.2, Y, 0.55, 0.3, 'pkGranite'); K.bowl(k, 877.3, Y + 0.3, 2367.5, 0.7, 0.8, 'pkGranite');
  }
  // the pavilion at 17th Street: an open colonnade of limestone between two brick ends, a loggia above
  function pavilion(k) {
    var s = 'limeP', w = 29, d = 10, i; k.at(PX, PZ, Math.PI, Y); k.box(0, 0, w, d, -0.2, 0.5, s, { plain: true }); [-1, 1].forEach(function (e) { k.box(e * (w / 2 - 3.5), 0, 7, d, 0.5, 5.6, 'pkBrick', { plain: true, top: null }); k.box(e * (w / 2 - 3.5), d / 2 + 0.05, 2.4, 0.14, 0.9, 3.9, 'pkGlass', { e: 0 }); k.box(e * (w / 2 - 3.5), -d / 2 - 0.05, 2.4, 0.14, 0.9, 3.9, 'pkGlass', { e: 0 }); });
    k.box(0, 0, 15, d - 4.5, 0.5, 5.2, 'pkGlass', { e: 0, top: null }); for (i = 0; i < 6; i++) [-1, 1].forEach(function (e) { k.column(-6.6 + i * 2.64, e * (d / 2 - 0.55), 0.32, 0.5, 5.0, s, { order: 1 }); });
    k.box(0, 0, w + 0.3, d + 0.3, 5.0, 5.8, s, { plain: true, under: true, top: 'pkSlate' }); k.cornice([-w / 2, -d / 2, w / 2, -d / 2, w / 2, d / 2, -w / 2, d / 2], 5.4, [[0, 0], [0.15, 0], [0.42, 0.25], [0.42, 0.4], [0, 0.45]], s); k.balustrade(-w / 2, w / 2, d / 2 - 0.1, 5.85, 0.9, s); k.balustrade(-w / 2, w / 2, -d / 2 + 0.1, 5.85, 0.9, s);
    k.box(0, 0, 13, 6, 5.8, 9.0, 'pkBrick', { plain: true, top: null }); for (i = 0; i < 5; i++) [-1, 1].forEach(function (e) { k.box(-4.8 + i * 2.4, e * 3.03, 1.5, 0.1, 6.5, 8.6, 'pkGlass', { e: 0 }); }); var W = 7.1, D = 3.6, R = [[-4, 11, 0], [4, 11, 0]], c = [[-W, 9, -D], [W, 9, -D], [W, 9, D], [-W, 9, D]]; K.face(k, [c[3], c[2], R[1], R[0]], 'pkRed', [0, 1, 1]); K.face(k, [c[1], c[0], R[0], R[1]], 'pkRed', [0, 1, -1]); K.face(k, [c[2], c[1], R[1]], 'pkRed', [1, 1, 0]); K.face(k, [c[0], c[3], R[0]], 'pkRed', [-1, 1, 0]); k.box(0, 0, 14.2, 7.2, 8.85, 9.02, s, { plain: true, under: true });
    k.at(); k.solid(PX, PZ, w / 2, d / 2, 0, 9); K.shed(k, 875.5, 2376, -Math.PI / 2, 4.6, 4.2, 3.0, base(875.5, 2376), { roof: 'hip', wall: 'pkGreen', awn: 'pkCream', counter: true });
  }
  // the subway's two round heads: a drum of steel and glass under a shallow dome
  function domes(k) {
    [[813.7, 2421.7], [869, 2388]].forEach(function (q) {
      var x = q[0], z = q[1], r = 4.4, i, Y = 0.15 + rise(x, z); k.lathe(x, z, [[r, Y - 0.7], [r, Y + 0.7]], 24, 'pkGranite'); for (i = 0; i < 16; i++) { var a = i / 16 * TAU, b = (i + 1) / 16 * TAU, m = (a + b) / 2, P = function (t, h, R) { return [x + Math.sin(t) * R, h, z + Math.cos(t) * R]; }; k.tube([P(a, Y + 0.6, r), P(a, Y + 3.0, r)], 0.06, 6, 'pkGreen'); if (i % 8 !== 3) k.box(x + Math.sin(m) * (r - 0.08), z + Math.cos(m) * (r - 0.08), r * TAU / 16 - 0.1, 0.05, Y + 0.7, Y + 2.7, 'pkGlass', { yaw: m, e: 0 }); }
      k.lathe(x, z, [[r - 0.3, Y + 2.95], [r + 0.9, Y + 2.9], [r + 0.95, Y + 3.05], [r * 0.86, Y + 3.8], [r * 0.55, Y + 4.5], [r * 0.25, Y + 4.85], [0, Y + 4.95]], 32, 'pkSteel'); k.lathe(x, z, [[0.3, Y + 4.85], [0.22, Y + 5.3], [0, Y + 5.6]], 10, 'pkGreen'); k.solid(x, z, r * 0.8, r * 0.8, 0, Y + 3); k.solid(x, z, r * 0.8, r * 0.8, 0, Y + 3, Math.PI / 4);
    });
  }
  // the broad steps that fan out before the general: people sit on them all day
  function stairs(k, p) {
    var g = 'pkGranite', D = SH / ST, u, n; for (u = 0; u < 26; u++) for (n = 0; n < ST; n++) {   // the scalloped ones
      var x0 = SX + u * 1.5, x1 = x0 + 1.5, zz = function (x, m) { return along(FOOT, x) + (along(HEAD, x) - along(FOOT, x)) * m / ST; }, a0 = zz(x0, n), a1 = zz(x1, n), b0 = zz(x0, n + 1), b1 = zz(x1, n + 1), yy = Y + 0.03 + D * (n + 1); if (n === ST - 1) { b0 += 0.3; b1 += 0.3; }
      K.face(k, [[x0, yy, a0], [x1, yy, a1], [x1, yy, b1], [x0, yy, b0]], g, [0, 1, 0]); K.face(k, [[x0, yy - D - 0.05, a0], [x1, yy - D - 0.05, a1], [x1, yy, a1], [x0, yy, a0]], g, [0, 0, -1]);
    }
    FL.forEach(function (r, f) {
      var P = [], top = Y + UP - f * RISE * 4, i, a; for (i = 3; i >= 0; i--) P.push([r + TREAD * (i + 1), top - RISE * (i + 1) - 0.02], [r + TREAD * (i + 1), top - RISE * i + 0.012], [r + TREAD * i, top - RISE * i + 0.012]);
      k.lathe(GX, GZ, P, f ? 64 : 44, 'pkGranite', { a0: -FAN, a1: FAN, flat: true });
      [-0.62, -0.12, 0.42, 0.95].forEach(function (a) { var A = [GX + Math.sin(a) * (r - 0.2), top, GZ + Math.cos(a) * (r - 0.2)], B = [GX + Math.sin(a) * (r + 1.6), top - RISE * 4, GZ + Math.cos(a) * (r + 1.6)]; k.tube([A, [A[0], A[1] + 0.9, A[2]], [B[0], B[1] + 0.9, B[2]], B], 0.03, 6, 'pkSteel'); });
      for (i = 0; i < 9 + f * 8; i++) { a = -1.02 + i * 2.04 / (8 + f * 8); p.kitSeats.push([GX + Math.sin(a) * (r + 0.5), top - RISE - 0.33, GZ + Math.cos(a) * (r + 0.5), a]); }
    });
  }
})();
