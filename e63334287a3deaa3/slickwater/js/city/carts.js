/*
 * Food carts on the sidewalk (RP.Carts), open and shut. Nobody is in them: who sells and who stands in line is js/outings.js, which
 * looks for things called cart0 and cart1 round the player.
 *
 *   cart0   a pushcart for hot dogs: two umbrellas, a grill, bottles, pictures of food all round (three colours; all three answer to 'cart0')
 *   cart1   a big one one can stand in: a light box on the roof, a window with a counter, running letters at the ends (black or red)
 *   cart2, cart3   the same, shut: umbrellas tied up, a tarpaulin over the grill; steel shutters down, lights off
 *   C.dress(S)   once a tile's things are in: opens and shuts them by the hour, and ties up the parasols of tables (js/city/dining.js) at night
 *
 * The counter is on the -z side (towards the houses), +z is the curb. The food is drawn here (picture 'carts'); no real names.
 */
(function () {
  'use strict';
  var C = RP.Carts = {}, F = RP.Furniture, G = F.geo, S = RP.Shape, P = RP.Pool, U = G.U, flat = G.flat, box = G.box, TAU = Math.PI * 2, W = [1, 1, 1], L = P.LAYER;
  var INOX = [0.5, 0.51, 0.51], RUB = [0.012, 0.012, 0.013], RED = [0.5, 0.022, 0.012], BLUE = [0.015, 0.1, 0.4], YEL = [0.95, 0.55, 0.012], GRN = [0.012, 0.2, 0.06], WHT = [0.8, 0.78, 0.72], BLACK = [0.02, 0.02, 0.022];

  // ------------------------------------------------------------------ the pictures, 512 by 512
  function sheet(c, n) {
    c.scale(n / 512, n / 512); var i, j, R = RP.M.rng(91);
    function rect(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    function say(s, x, y, px, col, max) { c.fillStyle = col; c.font = '900 ' + px + 'px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
    function dabs(k, x, y, rx, ry, cols, a, b) { while (k--) { var t = R() * TAU, r = Math.sqrt(R()); c.fillStyle = pick(cols); c.beginPath(); c.ellipse(x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r, a * (0.6 + R() * 0.8), b * (0.6 + R() * 0.8), R() * 3, 0, TAU); c.fill(); } }
    function wave(x, y, w, h, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (var q = 0; q <= 14; q++) c.lineTo(x - w + q / 14 * w * 2, y + (q % 2 ? h : -h)); c.stroke(); }
    var MEAT = ['#8a4a1c', '#a65f26', '#6b3513', '#c07a35'], RICE = ['#f2c437', '#ffd95c', '#e0a21f'], SALAD = ['#4f9a2c', '#7dc043', '#357a22'];
    var FOOD = {
      plate: function (x, y, r) { c.fillStyle = '#e9e6df'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#eab52c'; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.fill(); dabs(110, x, y, r * 0.8, r * 0.8, RICE, r * 0.08, r * 0.04); dabs(60, x + r * 0.22, y + r * 0.05, r * 0.52, r * 0.56, pick([MEAT, ['#d98a2b', '#b8651c', '#edb04c']]), r * 0.15, r * 0.09); dabs(44, x - r * 0.5, y - r * 0.1, r * 0.3, r * 0.54, SALAD, r * 0.13, r * 0.07); dabs(5, x - r * 0.4, y + r * 0.48, r * 0.22, r * 0.12, ['#d0281a', '#e8452c'], r * 0.12, r * 0.1); wave(x + r * 0.15, y, r * 0.5, r * 0.22, '#fffdf2', r * 0.08); wave(x + r * 0.2, y + r * 0.1, r * 0.4, r * 0.14, '#c8201a', r * 0.035); },
      dog: function (x, y, r) { c.fillStyle = '#d9973f'; c.beginPath(); c.roundRect(x - r, y - r * 0.42, r * 2, r * 0.84, r * 0.4); c.fill(); c.fillStyle = '#f0bd6c'; c.beginPath(); c.roundRect(x - r * 0.94, y - r * 0.38, r * 1.88, r * 0.28, r * 0.14); c.fill(); c.fillStyle = '#9c2f16'; c.beginPath(); c.roundRect(x - r * 1.08, y - r * 0.19, r * 2.16, r * 0.38, r * 0.19); c.fill(); c.fillStyle = 'rgba(255,190,150,.5)'; c.fillRect(x - r * 0.9, y - r * 0.13, r * 1.8, r * 0.06); wave(x, y + r * 0.02, r * 0.88, r * 0.1, '#ffd21f', r * 0.09); },
      gyro: function (x, y, r) { c.fillStyle = '#e8c07c'; c.beginPath(); c.ellipse(x, y + r * 0.12, r, r * 0.72, 0, Math.PI * 0.02, Math.PI * 0.98); c.fill(); dabs(26, x, y, r * 0.8, r * 0.28, SALAD, r * 0.16, r * 0.09); dabs(30, x, y - r * 0.04, r * 0.7, r * 0.22, MEAT, r * 0.17, r * 0.09); dabs(5, x, y - r * 0.05, r * 0.6, r * 0.18, ['#d8301e'], r * 0.12, r * 0.09); wave(x, y, r * 0.6, r * 0.09, '#fffdf2', r * 0.08); },
      burger: function (x, y, r) { c.fillStyle = '#d58a34'; c.beginPath(); c.ellipse(x, y - r * 0.1, r * 0.85, r * 0.62, 0, Math.PI, TAU); c.fill(); dabs(12, x, y - r * 0.4, r * 0.5, r * 0.18, ['#f8e2b0'], r * 0.05, r * 0.03); rect(x - r * 0.92, y - r * 0.12, r * 1.84, r * 0.14, '#66ad35'); rect(x - r * 0.86, y, r * 1.72, r * 0.12, '#ffc52e'); rect(x - r * 0.86, y + r * 0.1, r * 1.72, r * 0.2, '#5a2a12'); c.fillStyle = '#c97e2d'; c.beginPath(); c.roundRect(x - r * 0.84, y + r * 0.3, r * 1.68, r * 0.28, r * 0.12); c.fill(); },
      pretzel: function (x, y, r) { c.strokeStyle = '#8f4a15'; c.lineWidth = r * 0.3; c.lineCap = 'round'; c.beginPath(); c.arc(x - r * 0.4, y - r * 0.12, r * 0.4, Math.PI * 0.7, TAU * 0.97); c.arc(x + r * 0.4, y - r * 0.12, r * 0.4, Math.PI * 1.03, Math.PI * 0.3); c.stroke(); c.beginPath(); c.moveTo(x - r * 0.6, y + r * 0.2); c.quadraticCurveTo(x, y + r * 0.8, x + r * 0.6, y + r * 0.2); c.moveTo(x - r * 0.05, y - r * 0.1); c.lineTo(x + r * 0.35, y + r * 0.5); c.moveTo(x + r * 0.05, y - r * 0.1); c.lineTo(x - r * 0.35, y + r * 0.5); c.stroke(); dabs(26, x, y, r * 0.8, r * 0.5, ['#fff'], r * 0.045, r * 0.03); },
      fries: function (x, y, r) { for (var q = 0; q < 16; q++) { c.save(); c.translate(x + (R() - 0.5) * r * 1.1, y - r * 0.1); c.rotate((R() - 0.5) * 0.7); rect(-r * 0.05, -r * 0.7, r * 0.1, r * 0.9, pick(['#f6c63f', '#e9ab28', '#ffdf74'])); c.restore(); } c.fillStyle = '#c9261b'; c.beginPath(); c.moveTo(x - r * 0.7, y - r * 0.05); c.lineTo(x + r * 0.7, y - r * 0.05); c.lineTo(x + r * 0.5, y + r * 0.75); c.lineTo(x - r * 0.5, y + r * 0.75); c.fill(); }
    };
    // (0, 0) 512 by 64: the light box, eight round plates; (0, 64) 512 by 64: a row of the rest
    var g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#f47a12'); g.addColorStop(1, '#d9480a'); c.fillStyle = g; c.fillRect(0, 0, 512, 64); for (i = 0; i < 8; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(32 + i * 64, 32, 29, 0, TAU); c.fill(); FOOD.plate(32 + i * 64, 32, 26.5); }
    rect(0, 64, 512, 64, '#b3190f'); ['gyro', 'dog', 'burger', 'gyro', 'fries', 'dog', 'gyro', 'pretzel'].forEach(function (k, q) { FOOD[k](32 + q * 64, 94, 24); });
    // (0, 128) and (256, 128), 256 by 64: letters of little red lamps
    ['CHICKEN OVER RICE', 'HOT DOGS'].forEach(function (s, k) { var x = k * 256, q; rect(x, 128, 256, 64, '#070707'); say(s, x + 128, 161, k ? 46 : 40, k ? '#ff4a1c' : '#ff2316', 246); c.fillStyle = '#070707'; for (q = 0; q < 256; q += 4) c.fillRect(x + q, 128, 1.1, 64); for (q = 0; q < 64; q += 4) c.fillRect(x, 128 + q, 256, 1.1); for (q = 2; q < 256; q += 6) { rect(x + q, 129, 3, 2.6, ['#3df06a', '#4a7bff', '#ff3bd0'][q / 6 % 3 | 0]); rect(x + q, 188, 3, 2.6, ['#4a7bff', '#ff3bd0', '#3df06a'][q / 6 % 3 | 0]); } });
    // (0, 192) 256 by 192: a side of the big one, dishes on black with their names
    rect(0, 192, 256, 192, '#0d0d0e'); var N = ['LAMB OVER RICE', 'plate', 'CHICKEN GYRO', 'gyro', 'CHEESE BURGER', 'burger', 'MIXED OVER RICE', 'plate', 'HOT DOG', 'dog', 'FALAFEL PLATE', 'plate', 'FRENCH FRIES', 'fries', 'LAMB GYRO', 'gyro', 'SAUSAGE', 'dog', 'PRETZEL', 'pretzel', 'FISH OVER RICE', 'plate', 'COMBO GYRO', 'gyro'];
    for (i = 0; i < 12; i++) { var x = 32 + i % 4 * 64, y = 192 + Math.floor(i / 4) * 64; say(N[i * 2], x, y + 7, 7, '#f4f1e6', 60); FOOD[N[i * 2 + 1]](x, y + 36, 23); }
    // (256, 192) and (256, 288), 256 by 96: the front of a pushcart, blue and red
    ['#1577b8', '#c4200f'].forEach(function (col, k) { var y = 192 + k * 96; rect(256, y, 256, 96, col); rect(256, y, 256, 4, '#ffd42a'); rect(256, y + 92, 256, 4, '#ffd42a'); ['dog', 'pretzel', 'gyro', 'dog', 'burger', 'gyro', 'fries', 'dog', 'pretzel', 'dog'].forEach(function (f, q) { FOOD[f](256 + 27 + q % 5 * 50.5, y + 27 + Math.floor(q / 5) * 42, 19); }); });
    // (0, 384) 192 by 128: the board on the sidewalk
    rect(0, 384, 192, 128, '#ffcf1e'); rect(0, 384, 192, 26, '#b3190f'); say('TODAY', 96, 398, 19, '#fff'); FOOD.plate(48, 446, 30); FOOD.gyro(144, 442, 30); say('PLATTER $10', 48, 490, 13, '#7a0f08', 90); say('GYRO $8', 144, 490, 14, '#7a0f08', 90);
    // (192, 384) 320 by 40: bottles in a row; (192, 424) 320 by 88: what one sees through the window
    rect(192, 384, 320, 40, '#1b2024'); for (i = 0; i < 26; i++) { x = 194 + i * 12.2; var b = pick(['#dfe9ee', '#dfe9ee', '#c8231b', '#3e9b35', '#f0861a', '#2a1410', '#2f74c4']); c.fillStyle = b; c.beginPath(); c.roundRect(x, 393, 9.5, 31, 3); c.fill(); rect(x + 2.7, 386, 4.2, 8, b); rect(x + 2.5, 385, 4.6, 3, pick(['#fff', '#d22', '#2b6fd0'])); rect(x, 403, 9.5, 9, pick(['#fff', '#e8d23a', '#d8322a', '#2b57a8'])); }
    g = c.createLinearGradient(0, 424, 0, 512); g.addColorStop(0, '#d8dcd8'); g.addColorStop(1, '#6d7170'); c.fillStyle = g; c.fillRect(192, 424, 320, 88); for (i = 0; i < 6; i++) rect(192 + i * 54, 424, 1.5, 88, '#565a5a'); rect(204, 432, 62, 30, '#2a2d2e'); rect(208, 436, 54, 22, '#0f1112'); rect(280, 446, 96, 3, '#3b3e3e'); for (i = 0; i < 9; i++) rect(284 + i * 10, 434, 7, 12, pick(['#e6e2d6', '#c22c1d', '#e4b928', '#a9b2b4'])); rect(396, 430, 40, 52, '#f3efe2'); for (i = 0; i < 6; i++) rect(400, 436 + i * 7, 18 + R() * 14, 2.4, '#8a2a1c'); rect(450, 434, 52, 40, '#8d9290'); rect(192, 488, 320, 24, '#3a3634'); dabs(70, 300, 498, 90, 7, MEAT, 6, 3.5);
  }

  // ------------------------------------------------------------------ the parts
  function brolly(g, l, x, z, a, b, lean) {   // an umbrella of eight cloths with a hem that hangs down
    var n = 8, R = 1.12, H = 2.55, D = 2.14, i, sx = lean || 0; S.tube(g, [[x, 0.98, z], [x, H, z]], 0.019, l ? 3 : 6, INOX, 'steel');
    for (i = 0; i < n; i++) {
      var p = i / n * TAU, q = (i + 1) / n * TAU, m = (p + q) / 2, c = i % 2 ? b : a, A = [x + sx, H, z], B = [x + Math.sin(p) * R, D, z + Math.cos(p) * R], E = [x + Math.sin(q) * R, D, z + Math.cos(q) * R], N = [Math.sin(m) * 0.33, 0.94, Math.cos(m) * 0.33];
      [1, -1].forEach(function (s) { var v = function (t) { return g.v(t[0], t[1], t[2], N[0] * s, N[1] * s, N[2] * s, c, s > 0 ? 1 : 0.4, 0, 0, L.film, 'dull'); }, o = [v(A), v(B), v(E)]; if (s > 0) g.t(o[0], o[1], o[2]); else g.t(o[0], o[2], o[1]); if (l > 1) return;
        var w = function (t, y) { return g.v(t[0], y, t[2], Math.sin(m) * s, 0, Math.cos(m) * s, c, s > 0 ? 0.92 : 0.5, 0, 0, L.film, 'dull'); }, d = D - 0.13, k = [w(B, D), w(E, D), w(E, d), w(B, d)]; if (s > 0) g.q(k[3], k[2], k[1], k[0]); else g.q(k[0], k[1], k[2], k[3]); });
    }
    if (!l) S.lathe(g, x, z, [[0.03, H - 0.01], [0.022, H + 0.05], [0.001, H + 0.07]], 6, a, 'paint');
  }
  function tied(g, l, x, z, a, b, y0, H) {   // the same, tied up: a slim cone round its pole, hem below, a string about it
    H = H || 2.62; y0 = y0 || 1.62; var n = [10, 6, 4][l], i, r = [[0.11, y0], [0.15, y0 + 0.1], [0.085, y0 + 0.3], [0.105, y0 + 0.45], [0.05, H - 0.08], [0.001, H]]; S.tube(g, [[x, 0.9, z], [x, y0 + 0.15, z]], 0.019, l ? 3 : 6, INOX, 'steel'); if (l > 1) r = [[0.13, y0], [0.001, H]];
    for (i = 0; i < 2; i++) { var u = i ? 0.012 : 0; S.lathe(g, x + u, z + u, r.map(function (q) { return [q[0] * (i ? 0.97 : 1), q[1] - (i ? 0.02 : 0)]; }), n, i ? b : a, 'dull', L.film); } if (!l) S.lathe(g, x, z, [[0.096, y0 + 0.28], [0.1, y0 + 0.31], [0.096, y0 + 0.34]], 8, WHT, 'dull');
  }
  C.tied = tied; C.sheet = sheet;
  function wheels(g, l, x, z, r, y) { [[x, z], [-x, z], [x, -z], [-x, -z]].forEach(function (q) { G.wheel(g, q[0], y || r, q[1], r - 0.035, 0.04, l ? 8 : 16, RUB, 'dull'); var n = l ? 6 : 12, a, e = Math.sign(q[1]), o = g.v(q[0], y || r, q[1] + e * 0.03, 0, 0, e, INOX, 0.7, 0, 0, L.paint, 'steel'), p = []; for (a = 0; a < n; a++) p.push(g.v(q[0] + Math.cos(a / n * TAU) * (r - 0.06), (y || r) + Math.sin(a / n * TAU) * (r - 0.06), q[1], 0, 0, e, INOX, 0.35, 0, 0, L.paint, 'steel')); for (a = 0; a < n; a++) if (e > 0) g.t(o, p[a], p[(a + 1) % n]); else g.t(o, p[(a + 1) % n], p[a]); }); }
  function gas(g, l, x, z) { S.lathe(g, x, z, l ? [[0.15, 0.1], [0.15, 0.52], [0.001, 0.56]] : [[0.13, 0.06], [0.15, 0.12], [0.15, 0.42], [0.1, 0.52], [0.05, 0.54], [0.05, 0.62], [0.001, 0.62]], l ? 6 : 12, WHT, 'paint'); }
  function crate(g, l, x, y, z, c) { box(g, x, y, z, 0.33, 0.27, 0.33, c, 'plastic', { skip: 'b' }); if (!l) [0.05, 0.11, 0.17].forEach(function (h) { box(g, x, y + h, z, 0.336, 0.018, 0.336, [c[0] * 0.35, c[1] * 0.35, c[2] * 0.35], 'dark', { skip: 'tb' }); }); }

  // k: 0 red, 1 blue, 2 green and white, with yellow; shut: tied up
  F.make.pushcart = function (k, shut) {
    var a = [RED, BLUE, GRN][k], b = k === 2 ? WHT : YEL, front = k === 1 ? U(256, 192, 256, 96) : U(256, 288, 256, 96);
    return G.lv(3, function (g, l) {
      box(g, 0, 0.3, 0, 1.9, 0.68, 0.82, INOX, 'steel'); flat(g, 0, 0.36, -0.414, 1.82, 0.56, Math.PI, front, L.carts); flat(g, 0, 0.36, 0.414, 1.82, 0.56, 0, front, L.carts); [1, -1].forEach(function (s) { flat(g, s * 0.954, 0.36, 0, 0.72, 0.56, s * Math.PI / 2, U(256 + (s > 0 ? 50 : 0), k === 1 ? 192 : 288, 101, 96), L.carts); });
      if (shut) {   // a tarpaulin over the grill, tied down
        var T = [[0.02, 0.09, 0.28], [0.03, 0.035, 0.035], [0.2, 0.2, 0.19]][k]; box(g, 0.02, 0.92, 0, 1.96, 0.36, 0.9, T, 'dull', { skip: 'b' }, L.film); box(g, -0.2, 1.28, 0, 1.0, 0.14, 0.62, T, 'dull', { skip: 'b' }, L.film); if (!l) [-0.6, 0.1, 0.7].forEach(function (x) { S.tube(g, [[x, 0.6, -0.47], [x, 1.29, -0.455], [x, 1.29, 0.455], [x, 0.6, 0.47]], 0.008, 3, WHT, 'dull'); }); tied(g, l, -0.62, 0.3, a, b, 1.5); tied(g, l, 0.68, 0.3, b, a, 1.5);
      } else {
        brolly(g, l, -0.55, 0.12, a, b); brolly(g, l, 0.75, 0.05, b, a, 0.05);
      }
      if (l > 1) return; wheels(g, l, 0.62, 0.36, 0.2);
      if (!shut) {
        box(g, -0.48, 0.98, 0.05, 0.62, 0.1, 0.62, INOX, 'steel'); box(g, 0.42, 0.98, 0.18, 0.72, 0.36, 0.36, INOX, 'steel'); flat(g, 0.42, 1.0, -0.004, 0.68, 0.3, Math.PI, U(192, 384, 160, 40), L.carts, 'gloss'); flat(g, 0.1, 1.36, 0.36, 1.5, 0.34, Math.PI, U(0, 64, 512, 64), L.carts, 'sign'); flat(g, 0.1, 1.36, 0.364, 1.5, 0.34, 0, U(256, 128, 256, 64), L.carts, 'glow');
        [-0.62, 0.82].forEach(function (x) { S.tube(g, [[x, 0.98, 0.362], [x, 1.7, 0.362]], 0.012, l ? 3 : 5, INOX, 'steel'); });
        if (!l) { for (var i = 0; i < 9; i++) S.lathe(g, -0.02 + i * 0.075, -0.33, [[0.028, 0.98], [0.028, 1.12], [0.012, 1.15], [0.01, 1.2], [0.001, 1.2]], 7, [[0.62, 0.02, 0.012], [0.8, 0.5, 0.01], [0.55, 0.55, 0.5]][i % 3], 'gloss'); for (i = 0; i < 7; i++) S.tube(g, [[-0.72 + i * 0.075, 1.095, -0.18], [-0.72 + i * 0.075, 1.095, 0.02]], 0.017, 5, [0.35, 0.07, 0.02], 'gloss'); [0.1, 0.24].forEach(function (z) { S.tube(g, [[-0.34, 1.13, z], [-0.27, 1.17, z + 0.05], [-0.2, 1.13, z], [-0.27, 1.09, z - 0.04], [-0.34, 1.13, z]], 0.018, 5, [0.38, 0.15, 0.03], 'dull'); }); }
        crate(g, l, 1.2, 0, 0.22, [0.45, 0.02, 0.015]); crate(g, l, 1.21, 0.27, 0.22, [0.02, 0.08, 0.35]); box(g, 1.22, 0, -0.16, 0.36, 0.34, 0.3, [0.55, 0.03, 0.02], 'plastic', { skip: 'b', top: WHT });
      }
      gas(g, l, -1.13, 0.2);
    });
  };
  // k 0 black, 1 red
  F.make.bigcart = function (k, shut) {
    var c = k ? [0.32, 0.014, 0.01] : BLACK, on = shut ? 'sign' : 'glow', dim = shut ? [0.75, 0.75, 0.75] : [0.62, 0.62, 0.62], side = U(0, 192, 256, 192);
    return G.lv(3, function (g, l, h) {
      var x; box(g, 0, 0.36, 0, 3.0, 0.72, 1.55, c, 'paint'); box(g, 0, 2.02, 0, 3.06, 0.1, 1.62, INOX, 'steel'); box(g, 0, 2.12, 0, 3.0, 0.42, 1.55, c, 'paint', { top: INOX }); box(g, 0, 1.08, 0.74, 3.0, 0.94, 0.06, c, 'paint'); [-1.46, 1.46].forEach(function (x) { box(g, x, 1.08, 0, 0.08, 0.94, 1.52, c, 'paint'); });
      flat(g, 0, 2.14, -0.784, 2.94, 0.38, Math.PI, U(0, 0, 512, 64), L.carts, on, dim); flat(g, 0, 2.14, 0.784, 2.94, 0.38, 0, U(0, 0, 512, 64), L.carts, on, dim); [1, -1].forEach(function (s) { flat(g, s * 1.505, 2.14, 0, 1.5, 0.38, s * Math.PI / 2, U(0, 128, 256, 64), L.carts, on, dim); flat(g, s * 1.505, 0.62, 0, 1.44, 1.38, s * Math.PI / 2, side, L.carts, 'sign'); });
      flat(g, 0, 0.44, -0.78, 2.9, 0.6, Math.PI, U(0, 192, 256, 64), L.carts, 'sign'); flat(g, 0, 0.62, 0.776, 2.6, 1.3, 0, side, L.carts, 'sign');
      if (shut) { flat(g, 0, 1.09, -0.7, 2.86, 0.92, Math.PI, [0, 0, 1, 1], L.paint, 'galv', [0.42, 0.42, 0.42]); if (l < 2) { for (x = 0; x < (l ? 5 : 12); x++) box(g, 0, 1.1 + x * (l ? 0.18 : 0.076), -0.705, 2.86, 0.012, 0.02, [0.3, 0.3, 0.3], 'galv'); [-0.7, 0.7].forEach(function (q) { box(g, q, 1.1, -0.72, 0.09, 0.07, 0.03, YEL, 'steel'); }); } }
      else { flat(g, 0, 1.08, 0.7, 2.86, 0.94, Math.PI, U(192, 424, 320, 88), L.carts, 'glow', [0.42, 0.4, 0.36]); if (l > 1) return; flat(g, 0, 1.12, -0.74, 2.0, 0.24, Math.PI, U(192, 384, 320, 40), L.carts, 'gloss'); flat(g, 0, 1.84, -0.77, 2.86, 0.18, Math.PI, U(0, 64, 512, 64), L.carts, 'glow', [0.8, 0.8, 0.8]); S.box(g, 0, 2.01, -0.1, 1.3, 0.012, 0.03, [0.95, 0.97, 1], 'lamp'); S.panel(h, [1.42, 1.36, -0.73], [0.5, 1.36, -0.73], [0.5, 1.84, -0.73], [1.42, 1.84, -0.73], [0.3, 0.35, 0.35], 'glass', L.paint); }
      if (l > 1) return; box(g, 0, 1.06, -0.93, 2.94, 0.035, 0.36, INOX, 'steel'); wheels(g, l, 1.0, 0.72, 0.27); S.tube(g, [[-1.0, 2.5, 0.3], [-1.0, 2.92, 0.3]], 0.09, l ? 5 : 10, INOX, 'steel'); if (!l) { S.lathe(g, -1.0, 0.3, [[0.16, 2.92], [0.001, 3.0]], 10, INOX, 'steel'); [-1.35, 1.35].forEach(function (x) { box(g, x, 0, 0.5, 0.07, 0.36, 0.07, INOX, 'steel'); }); S.tube(g, [[1.5, 0.42, -0.2], [1.95, 0.42, 0], [1.5, 0.42, 0.2]], 0.025, 5, INOX, 'steel'); }
      gas(g, l, -1.72, 0.3); if (!shut) { gas(g, l, -1.72, -0.05); crate(g, l, 1.75, 0, 0.42, [0.02, 0.08, 0.35]); }
    });
  };
  // the board that stands beside it
  F.make.cartboard = function () { return G.lv(2, function (g, l) { [1, -1].forEach(function (s) { var a = [[-0.3, 0.03, s * 0.24], [0.3, 0.03, s * 0.24], [0.3, 0.98, s * 0.03], [-0.3, 0.98, s * 0.03]]; if (s < 0) a = [a[1], a[0], a[3], a[2]]; S.panel(g, a[0], a[1], a[2], a[3], W, 'sign', L.carts, U(0, 384, 192, 128)); var b = a.map(function (p) { return [p[0], p[1], p[2] - s * 0.012]; }); S.panel(g, b[1], b[0], b[3], b[2], BLACK, 'paint', L.paint); if (!l) box(g, 0, 0, s * 0.24, 0.62, 0.03, 0.03, BLACK, 'paint'); }); }); };

  C.models = [['cart0', 'pushcart', 0, 0], ['cart0b', 'pushcart', 1, 0], ['cart0c', 'pushcart', 2, 0], ['cart1', 'bigcart', 0, 0], ['cart1b', 'bigcart', 1, 0], ['cart2', 'pushcart', 0, 1], ['cart2b', 'pushcart', 1, 1], ['cart2c', 'pushcart', 2, 1], ['cart3', 'bigcart', 0, 1], ['cart3b', 'bigcart', 1, 1]].map(function (d) {
    var big = d[1] === 'bigcart'; return function (k, low) { P.model(d[0], { levels: F.make[d[1]](d[2], d[3]), lines: [13, 42, big ? 220 : 190].map(function (v) { return v * k; }), rad: big ? 2.4 : 2, cy: 1.3, cast: low ? -1 : 1 }).name = d[0].replace(/[bc]$/, ''); }; });   // (the colours share one name, so that walls, crashes and customers need to know only one)

  // ------------------------------------------------------------------ open or shut
  var PAIR = null, SHADES = { deck0: 'deck3', deck2: 'deck4', bistro2: 'bistro4', bistro3: 'bistro5' }, seen = -1;
  function pairs() { PAIR = {}; [['cart0', 'cart2'], ['cart0b', 'cart2b'], ['cart0c', 'cart2c'], ['cart1', 'cart3'], ['cart1b', 'cart3b']].forEach(function (q) { PAIR[P.id[q[0]]] = PAIR[P.id[q[1]]] = [P.id[q[0]], P.id[q[1]], q[0].slice(0, 5)]; }); for (var k in SHADES) if (P.id[k] != null && P.id[SHADES[k]] != null) PAIR[P.id[k]] = PAIR[P.id[SHADES[k]]] = [P.id[k], P.id[SHADES[k]], 'shade']; }
  function hour() { return RP.Clock && RP.Clock.h != null ? RP.Clock.h : 13; }
  // a pushcart goes with its man (js/outings.js: 7:30 to 21:00), a big one often stays till late, tables are cleared by eleven; a few carts stay shut all day
  C.shut = function (kind, x, z, h) { var q = RP.Flora.hash(x, z, 311); return kind === 'shade' ? h >= 23 || h < 8 : q < 0.12 || (kind === 'cart0' ? h >= 21 || h < 7.5 : q < 0.6 ? h >= 22 || h < 9 : h >= 3 && h < 10); };
  C.dress = function (s) {
    if (!s || !s.a) return; if (!PAIR) pairs(); var N = P.N, a = s.a, i, h = hour(); if (!s.pairs) { s.pairs = []; for (i = 0; i < s.n; i++) if (PAIR[a[i * N + 7]]) s.pairs.push(i); s.boards = []; for (i = 0; i < s.n; i++) if (a[i * N + 7] === P.id.cartboard) { var by = s.pairs.filter(function (j) { return Math.hypot(a[j * N] - a[i * N], a[j * N + 2] - a[i * N + 2]) < 4; })[0]; if (by != null) s.boards.push([i, by]); } }
    s.pairs.forEach(function (i) { var w = i * N, q = PAIR[a[w + 7]], m = q && q[C.shut(q[2], a[w], a[w + 2], h) ? 1 : 0]; if (q && m !== a[w + 7]) { a[w + 7] = m; P.dirty(); } });
    s.boards.forEach(function (b) { var w = b[0] * N, m = a[b[1] * N + 7], q = PAIR[m]; if (a[w + 4] && q && (m === q[1]) === (a[w + 4] > 0)) { a[w + 4] *= -1; P.dirty(); } });   // (taken in with the cart: less than nothing is not drawn; 0 is one that was run over)
  };
  C.step = function () { var h = Math.floor(hour() * 2); if (h === seen) return; seen = h; for (var k in RP.City.tiles) C.dress(P.sets['prop ' + k]); };   // (looked at every half hour of the game's clock)
})();
