/*
 * Times Square (RP.Screens): the animated screens on the real building fronts, One Times Square with its stack of them, news tickers,
 * the theatres' marquees on the side streets and the red steps. Every company, show and slogan is made up (tools/landmarks/ads.html).
 *
 * All screens are one mesh and one shader: each shows a list of its own from the sheet assets/landmarks/ads.webp, moves within a picture,
 * changes to the next in one of four ways and is made of LED dots when you stand close. At night a second mesh lays their light on the ground.
 *
 *   RP.Screens.news(text)          puts a headline (English; its Spanish in js/es/landmarks.js) on the news screens and at the front of the tickers
 *   RP.Screens.say(text, seconds)  one line across all the news screens at once, for a mission
 *   RP.Screens.show(cell | null)   every screen shows one picture of the sheet (0 to 11 wide, 12 to 15 big, 16 to 23 tall), or its own list again
 *
 * Fronts F: x0, z0, x1, z1 (left to right seen from the street), height of the front, height behind it; from tools/landmarks/fronts.py.
 */
(function () {
  'use strict';
  var T = THREE, L = RP.Landmarks, R = RP.R, PI = Math.PI, S = RP.Screens = { list: [] }, cnt = {}, st = L.style, rs = 11; function rnd() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
  var F = [[-107.4,-617.6,-109.1,-634.3,15,15],[-21.4,-618.4,-21.4,-625.8,20,20],[-72.4,-625.4,-71.7,-618.3,51,51],[15.2,-632.9,23.4,-597.9,12,60],[-105.6,-605.6,-106.8,-616.9,60,99],[-21.2,-602.8,-21.4,-618.4,60,99],[-71.7,-618.3,-70.0,-602.5,60,99],[-21.2,-595.3,-21.2,-602.8,20,99],[-70.0,-602.5,-69.2,-594.9,52,99],[-102.2,-572.7,-105.6,-605.6,29,99],[14.5,-589.6,15.1,-584.3,10,99],[-17.6,-572.7,-17.8,-595.3,16,16],[-73.4,-594.9,-71.2,-571.8,33,33],[-69.8,-553.6,-69.3,-541.0,12,15],[13.0,-550.6,13.0,-534.4,27,27],[-69.3,-541.0,-68.6,-523.7,55,65],[16.2,-534.4,16.1,-512.7,27,27],[-17.8,-493.0,-17.9,-553.6,13,58],[-97.3,-492.7,-100.5,-553.6,25,99],[-68.6,-523.7,-68.3,-517.1,15,15],[-68.3,-517.1,-67.3,-492.9,18,18],[13.0,-512.7,12.9,-496.3,27,27],[-65.6,-474.8,-65.2,-461.9,47,51],[-16.9,-457.3,-16.8,-474.7,47,51],[-67.0,-462.1,-65.3,-440.8,14,14],[-17.2,-434.6,-17.5,-457.4,14,14],[13.2,-448.6,13.2,-442.4,12,12],[13.2,-442.4,13.2,-432.4,60,66],[13.2,-432.4,13.2,-426.1,12,12],[-65.3,-440.8,-63.1,-413.0,18,18],[-17.0,-417.4,-17.2,-434.6,13,22],[13.2,-426.1,13.1,-413.4,60,68],[-17.8,-382.3,-17.8,-394.8,13,13],[-92.1,-379.8,-92.8,-394.9,15,15],[-61.3,-394.5,-61.2,-379.6,12,12],[-91.7,-372.0,-92.1,-379.8,10,10],[-17.7,-365.1,-17.8,-382.3,42,99],[-91.2,-362.1,-91.7,-372.0,40,40],[-61.2,-379.6,-60.3,-352.9,22,99],[13.8,-394.5,13.9,-335.4,18,37],[-90.3,-343.7,-91.2,-362.1,44,44],[-17.5,-333.9,-17.7,-365.1,33,99],[-60.3,-352.9,-59.6,-333.7,27,99],[-89.9,-334.0,-90.3,-343.7,40,40],[-17.7,-309.7,-17.7,-315.3,15,15],[-87.9,-303.1,-89.3,-315.0,10,33],[-17.7,-297.8,-17.7,-309.7,12,12],[-57.3,-308.2,-55.8,-298.4,24,24],[12.8,-315.4,12.7,-284.6,60,65],[-86.1,-288.8,-87.9,-303.1,18,99],[-55.8,-298.4,-54.3,-288.3,20,27],[-17.7,-288.3,-17.7,-297.8,13,23],[-92.0,-274.7,-92.0,-287.4,36,99],[-17.7,-256.0,-17.7,-288.3,14,89],[-54.3,-288.3,-49.5,-256.0,14,89],[-82.2,-260.0,-83.6,-272.8,18,33],[12.8,-236.6,12.8,-229.2,17,17],[13.4,-228.4,13.4,-220.3,14,14],[-64.8,-184.4,-75.1,-226.6,19,38],[11.8,-203.0,11.8,-173.5,39,24],[-55.1,-142.9,-58.3,-155.8,19,90],[-53.4,-136.3,-55.1,-142.9,15,15],[13.0,-146.0,13.0,-126.4,21,99],[-48.6,-116.7,-53.4,-136.3,14,14],[12.4,-126.4,12.4,-107.8,57,63],[-46.7,-109.3,-48.6,-116.7,19,19],[13.2,-107.8,11.1,-101.6,17,17],[-43.1,-94.7,-46.7,-109.3,19,19],[11.1,-101.6,14.4,-95.8,17,17],[12.5,-77.6,12.6,-70.1,16,16],[-34.1,-63.2,-37.1,-75.5,9,99],[-42.3,-57.1,-42.3,-63.2,51,64],[12.6,-70.1,13.3,-15.6,18,18],[-42.3,-30.1,-42.3,-35.7,51,64],[-26.1,-18.0,-28.9,-30.1,10,99],[-24.3,10.5,-25.4,2.5,30,36],[17.2,5.6,25.0,53.5,18,18],[-17.2,57.6,-17.5,8.1,27,30],[25.0,53.5,33.0,63.3,18,18],[-25.1,63.5,-24.1,55.7,27,30],[30.2,82.0,37.4,125.2,27,99],[-17.5,142.9,-17.6,81.7,60,99],[44.2,125.1,44.3,134.1,60,99],[44.3,134.1,44.3,143.4,27,27],[-17.1,179.2,-17.1,164.8,60,99],[-20.2,202.5,-20.2,179.2,60,99]];
  // theatres: middle of the front, side it faces (1: downtown), width, height; sign of the sheet (0 to 7), poster (tall picture)
  var TH = [[-216, 63.5, 1, 30.2, 22.5, 0, 2], [-137.6, 63.5, 1, 27.8, 22.4, 4, 5], [-196.4, 82, -1, 37.4, 23.1, 5, 3], [-169.8, -15.8, 1, 29.9, 14.5, 1, 4], [-137.4, 2.6, -1, 28, 15.3, 6, 2], [-158.3, -95.3, 1, 23, 27.2, 1, 4], [-144.1, -76.7, -1, 23.9, 14.5, 3, 5], [-189.3, -76.8, -1, 21.8, 18.1, 7, 3], [-162, -175.1, 1, 30.7, 21.5, 2, 3], [-215.6, -156.1, -1, 30.3, 14.9, 4, 2], [-160.4, -235.6, -1, 27.3, 18.4, 5, 5], [-246.5, 81.8, -1, 29.3, 19.1, 7, 4]];

  st('tsFrame', { kind: 0, tex: 'stucco', wall: '#1b1d20', rough: 0.55, grit: 0.4 }); st('tsPanel', { kind: 0, tex: 'stucco', wall: '#8d9298', rough: 0.45, metal: 0.3, grit: 0.5, jw: 1.5, jh: 3 }); st('redGlass', { kind: 4, tex: 'stucco', wall: '#ff1a12', sp: '#c3130f', glow: 0.3, rough: 0.25, grit: 0.2 }); st('tsGold', { kind: 0, tex: 'stucco', wall: '#b98d3e', rough: 0.4, metal: 0.5 }); st('bulbW', { kind: 4, tex: 'stucco', wall: '#ffdf9a', sp: '#efe2c0', glow: 2.6, grit: 0 });

  // kinds: 0 wide, 1 big, 2 tall, 3 ticker, 4 theatre sign, 5 news, 6 moving pattern
  // a screen: its left and right foot on the wall (seen from the street), bottom, top; out: how far it stands off the wall
  function screen(kind, x0, z0, x1, z1, y0, y1, o) {
    o = o || {}; var l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l, d = o.out == null ? 0.7 : o.out;
    var s = { n: cnt[kind] = (cnt[kind] || 0) + 1, k: kind, x0: x0 + nx * d, z0: z0 + nz * d, x1: x1 + nx * d, z1: z1 + nz * d, y0: y0, y1: y1, w: l, h: y1 - y0, nx: nx, nz: nz, d: d, c: o.cell == null ? 0 : o.cell + 1, seed: rnd(), bare: o.bare }; S.list.push(s); return s;
  }
  // fills a front with screens of different shapes, from a height up; rows until it is full
  function fill(f, p) {
    var l = Math.hypot(f[2] - f[0], f[3] - f[1]), ux = (f[2] - f[0]) / l, uz = (f[3] - f[1]) / l, top = f[4] < 21 ? Math.min(f[4] + 9, 26) : Math.min(f[4] - 2, 52), y = 6.4, a, w, h; if (f[4] < 8) top = 15;
    if (l > 14 && p > 0.6) { screen(3, f[0] + ux * 0.4, f[1] + uz * 0.4, f[2] - ux * 0.4, f[3] - uz * 0.4, 5.35, 6.3, { out: 1.1 }); y = 6.9; }
    for (var row = 0; y + 4 < top && row < 5; row++) {
      var H = Math.min(top - y, l < 9 ? l * 1.9 : 8 + rnd() * 8 + (l > 40 ? 3 : 0) + row * 1.5), at = 0.5; if (top - y - H < 4) H = top - y; if (rnd() > p + 0.12 * (row === 0)) break;
      while (at < l - 3.4) {
        var left = l - 0.5 - at, r = rnd(), k = left < H * 0.75 ? 2 : r < 0.42 && left > H * 1.6 ? 0 : r < 0.68 && left > H * 0.9 ? 1 : r < 0.8 && left > H * 0.9 ? 6 : r < 0.88 && left > H * 1.6 ? 5 : 2;
        w = k === 0 || k === 5 ? H * 2 : k === 1 || k === 6 ? H : H * 0.5; if (left - w < 3.6) w = Math.min(left, w * 1.5); w = Math.min(w, left); h = H; if (w < 2.4) break; if (rnd() < p + 0.15) screen(k, f[0] + ux * at, f[1] + uz * at, f[0] + ux * (at + w), f[1] + uz * (at + w), y, y + h); at += w + 0.55;
      } y += H + 0.7;
    }
  }
  function lay() {
    F.forEach(function (f) { var z = (f[1] + f[3]) / 2, x = (f[0] + f[2]) / 2, p = z > -245 && z < 235 ? 1.05 : z > -400 ? 0.55 : 0.24; if (Math.abs(x) > 80 && z < -200) p *= 0.5; fill(f, p); });
    // the stack behind the red steps, looking down the square
    var q = -30.4, v = -19.2; screen(3, q, -174.9, v, -174.9, 5.2, 6.4, { out: 1.2 }); screen(0, q, -174.9, v, -174.9, 7, 12.6); screen(0, q, -174.9, v, -174.9, 13.2, 18.8); [[1, 19, 12.8], [0, 32.4, 6.4], [1, 39.4, 12.8], [0, 52.8, 6.4], [3, 59.8, 1.4], [6, 61.8, 12.8]].forEach(function (a) { screen(a[0], -31.9, -186.4, -19.1, -187.5, a[1], a[1] + a[2], { out: 0.9 }); });
    // the longest one in the square, along the hotel's front
    screen(0, -26.6, -30, -31.7, -63, 9.9, 26.9, { out: 1 }); screen(3, -26.6, -30, -31.7, -63, 8.1, 9.4, { out: 1.3 });
    // One Times Square: a stack to the top on the end that looks up the square, tall ones round the corners
    var N = [21.4, 180.2, 11.4, 180.2], y = 7; [[0, 5], [1, 10], [5, 5], [2, 20], [1, 10], [0, 5], [1, 10], [2, 20]].forEach(function (s) { var x0 = N[0], x1 = N[2]; if (y + s[1] > 97) return; screen(s[0], x0 - 0.2, N[1], x1 + 0.2, N[3], y, y + s[1], { out: 0.9 }); y += s[1] + 0.6; });
    screen(3, 21.6, 180.2, 11.2, 180.2, 5, 6.4, { out: 1.3 }); screen(3, 11.4, 180.2, 11.4, 223, 5, 6.4, { out: 1 }); screen(3, 31.2, 223.2, 21.4, 180.2, 5, 6.4, { out: 1 });
    [[11.4, 181, 11.4, 191, 8], [11.4, 192, 11.4, 202, 8]].forEach(function (q, i) { screen(2, q[0], q[1], q[2], q[3], q[4], q[4] + 20); screen(1, q[0], q[1], q[2], q[3], 29, 39); if (!i) screen(2, q[0], q[1], q[2], q[3], 40, 60); });
    [[0.02, 0.24], [0.27, 0.49]].forEach(function (t, i) { var a = function (t) { return [21.4 + 9.8 * t, 180.2 + 43 * t]; }, u = a(t[1]), v = a(t[0]); screen(2, u[0], u[1], v[0], v[1], 8, 27); screen(i ? 0 : 1, u[0], u[1], v[0], v[1], 28, i ? 33 : 38); });
  }
  function frames(k, list) {
    list.forEach(function (s) {
      if (s.bare) return; var x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, d = s.d - 0.06; k.at(x - s.nx * (d / 2 + 0.06), z - s.nz * (d / 2 + 0.06), Math.atan2(s.nx, s.nz)); k.box(0, 0, s.w + 0.36, d, s.y0 - 0.18, s.y1 + 0.18, 'tsFrame', { plain: true, under: true }); k.at();
    });
  }

  // ------------------------------------------------------------------ the theatres: a canopy with its lamps, the name on three sides, posters, a blade up the wall
  function theatre(k, t, near) {
    var x = t[0], z = t[1], n = t[2], w = Math.min(16, t[3] * 0.62), h = t[4], yaw = n > 0 ? 0 : PI, i; k.at(x, z, yaw); var y0 = 4.1, y1 = 5.9, d = 3.4;
    if (!near) { k.box(0, d / 2, w, d, y0, y1, 'tsFrame', { plain: true, under: true }); k.box(0, d / 2, w + 0.3, d + 0.3, y1, y1 + 0.16, 'tsGold', { plain: true, under: true }); k.box(0, d / 2, w + 0.3, d + 0.3, y0 - 0.14, y0, 'tsGold', { plain: true, under: true }); k.box(-w / 2 - 1.2, 1.1, 0.5, 1.7, 7, Math.min(h - 0.5, 19), 'tsGold', { plain: true, under: true }); k.at(); return; }
    for (i = 0; i < w * 2; i++) for (var j = 0; j < 6; j++) k.box(-w / 2 + 0.35 + i * 0.5, 0.35 + j * 0.54, 0.11, 0.11, y0 - 0.22, y0 - 0.13, 'bulbW', { plain: true, under: true });
    for (i = 0; i <= w / 0.4; i++) [y0 + 0.02, y1 - 0.02].forEach(function (y) { k.box(-w / 2 + i * w / Math.floor(w / 0.4 + 1), d + 0.17, 0.1, 0.1, y - 0.05, y + 0.05, 'bulbW', { plain: true, under: true }); }); [-w * 0.36, w * 0.36].forEach(function (u) { k.tube([[u, y1, d - 0.4], [u, y1 + 3.4, 0]], 0.04, 4, 'steel'); }); k.at();
  }
  function theatreScreens(t) {
    var x = t[0], z = t[1], n = t[2], w = Math.min(16, t[3] * 0.62), h = t[4], d = 3.4, m = w / 2, y0 = 4.18, y1 = 5.86, top = Math.min(h - 0.7, 18.8), P = function (u, v) { return [x + u * n, z + v * n]; }, a, b; function put(k, u0, v0, u1, v1, y0, y1, o) { a = P(u0, v0); b = P(u1, v1); screen(k, a[0], a[1], b[0], b[1], y0, y1, o); }
    put(4, -m + 0.1, d, m - 0.1, d, y0, y1, { cell: t[5], out: 0.04, bare: true }); put(4, m, d - 0.1, m, 0.1, y0, y1, { cell: t[5], out: 0.04, bare: true }); put(4, -m, 0.1, -m, d - 0.1, y0, y1, { cell: t[5], out: 0.04, bare: true });
    [-m * 0.98, m * 0.72].forEach(function (u, i) { put(2, u, 0, u + 1.3, 0, 0.9, 3.5, { cell: 16 + (i ? t[6] : (t[6] + 1 - 2) % 4 + 2), out: 0.14 }); });
    if (top > 11) { put(7, -m - 0.95, 0.35, -m - 0.95, 1.85, 7.2, top, { cell: t[5], out: 0.03, bare: true }); put(7, -m - 1.45, 1.85, -m - 1.45, 0.35, 7.2, top, { cell: t[5], out: 0.03, bare: true }); if (h > 14) put(0, -m * 0.7, 0, m * 0.9, 0, 7, Math.min(7 + m * 0.8, h - 0.6), {}); }
  }

  // ------------------------------------------------------------------ the red steps, with the ticket windows under them
  function steps(k, near) {
    var x = -20, z0 = -128, n = 24, i, w = 15; k.at(x, z0, 0); if (!near) { for (i = 0; i < n; i++) k.box(0, -i * 0.72 - 0.36, w, 0.74, i ? i * 0.2 - 0.02 : 0, i * 0.2 + 0.2, 'redGlass', { plain: true }); k.box(0, -n * 0.72 - 1.4, w, 2.8, 0, n * 0.2, 'tsFrame', { top: 'redGlass' }); return k.at(); }
    [-1, 1].forEach(function (m) { k.tube([[m * w / 2, 1.0, 0], [m * w / 2, n * 0.2 + 1.0, -n * 0.72]], 0.04, 5, 'steel'); for (i = 0; i < n; i += 3) k.tube([[m * w / 2, i * 0.2 + 0.2, -i * 0.72 - 0.4], [m * w / 2, i * 0.2 + 1.03, -i * 0.72 - 0.4]], 0.03, 4, 'steel'); }); k.tube([[-w / 2, n * 0.2 + 1.0, -n * 0.72 - 2.8], [w / 2, n * 0.2 + 1.0, -n * 0.72 - 2.8]], 0.04, 5, 'steel');
    for (i = 0; i < 6; i++) k.quad([w / 2 - 1.6 - i * 2.4, 1.1, -n * 0.72 - 2.83], [w / 2 - 3.2 - i * 2.4, 1.1, -n * 0.72 - 2.83], [w / 2 - 3.2 - i * 2.4, 2.5, -n * 0.72 - 2.83], [w / 2 - 1.6 - i * 2.4, 2.5, -n * 0.72 - 2.83], 'bulbW'); k.at();
  }

  // ------------------------------------------------------------------ the picture on them
  var uT = { value: 0 }, uShow = { value: -1 }, uReady = { value: 0 }, tAds = { value: null }, tNews = { value: null }, tTick = { value: null }, uSay = { value: 0 };
  var GL = [
    'uniform sampler2D tAds; uniform sampler2D tNews; uniform sampler2D tTick; uniform float uT; uniform float uShow; uniform float uReady; uniform float uSay; varying vec2 vQ; flat varying vec4 vA; flat varying vec2 vW;',
    'float h1(float n){ return fract(sin(n * 91.7) * 47453.5); }',
    'vec4 box(float c){ if (c < 12.0) return vec4(mod(c, 4.0) * 0.25, floor(c / 4.0) * 0.125, 0.25, 0.125); if (c < 16.0) return vec4((c - 12.0) * 0.25, 0.375, 0.25, 0.25); if (c < 24.0) return vec4((c - 16.0) * 0.125, 0.625, 0.125, 0.25); c -= 24.0; return vec4(mod(c, 4.0) * 0.25, 0.875 + floor(c / 4.0) * 0.0625, 0.25, 0.0625); }',
    'vec3 ad(float c, vec2 q, vec2 gx, vec2 gy, float bias){ vec4 b = box(c); q = clamp(q, 0.004, 0.996); return textureGrad(tAds, vec2(b.x + q.x * b.z, 1.0 - b.y - (1.0 - q.y) * b.w), gx * b.zw * bias, gy * b.zw * bias).rgb; }',
    // (neighbours never show the same picture: the lists run at one speed and start three, two or five apart)
    'float item(float k, float n, float o){ return k < 0.5 || k > 4.5 && k < 5.5 ? mod(o * 5.0 + n, 12.0) : k < 1.5 ? 12.0 + mod(o * 2.0 + n, 4.0) : 16.0 + mod(o * 3.0 + n, 8.0); }',
    'vec3 pattern(vec2 q, float asp, float s){ vec2 p = (q - 0.5) * vec2(asp, 1.0); float t = uT, m = floor(mod(t / 9.0 + s * 7.0, 3.0)); vec3 a = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + s + t * 0.05));',
    '  if (m < 0.5) { float r = length(p), k = smoothstep(0.35, 0.65, abs(fract(r * 4.0 - t * 0.6) - 0.5) * 2.0); return mix(a, vec3(0.02, 0.01, 0.06), k); }',
    '  if (m < 1.5) { float c = floor(q.x * 14.0), h = 0.15 + 0.8 * abs(sin(t * (1.6 + h1(c + s) * 2.4) + c)); float on = step(q.y, h) * step(0.12, fract(q.x * 14.0)) * step(0.25, fract(q.y * 18.0)); return mix(vec3(0.01, 0.01, 0.03), mix(vec3(0.1, 0.9, 0.7), vec3(1.0, 0.15, 0.4), q.y), on); }',
    '  float d = p.x + p.y * 0.6 + sin(p.y * 5.0 + t) * 0.12 - t * 0.25; return mix(a, a.brg * vec3(1.0, 0.6, 0.9), smoothstep(-0.2, 0.2, sin(d * 9.0))); }',
    'vec3 screen(vec2 q, vec2 gx, vec2 gy, float bias){',
    '  float k = vA.x, s = vA.y, own = vA.z - 1.0, asp = vW.x / vW.y;',
    '  if (k > 6.5) { vec2 p = vec2(1.0 - q.y, q.x); return ad(24.0 + own, vec2(p.x, p.y), vec2(-gx.y, gx.x), vec2(-gy.y, gy.x), bias) * (0.85 + 0.15 * sin(uT * 5.0 + q.y * 30.0)); }',
    '  if (k > 5.5) return pattern(q, asp, s);',
    '  if (k > 3.5 && k < 4.5) { vec3 c = ad(24.0 + own, q, gx, gy, bias); return c * (0.88 + 0.12 * step(0.5, fract(uT * 1.6 + q.x * 8.0))); }',
    '  if (k > 2.5 && k < 3.5) { float u = q.x * vW.x / (vW.y * 32.0) + uT * 0.055 + s; return textureGrad(tTick, vec2(u, q.y), gx * vec2(vW.x / (vW.y * 32.0), 1.0) * bias, gy * vec2(vW.x / (vW.y * 32.0), 1.0) * bias).rgb; }',
    '  bool news = k > 4.5; float ca = k < 0.5 || news ? 2.0 : k < 1.5 ? 1.0 : 0.5, n = max(1.0, floor(asp / ca + 0.45)); q.x *= n; gx.x *= n; gy.x *= n; q.x = fract(q.x);',
    '  if (uSay > 0.5 && k < 0.5) news = true; if (news) return textureGrad(tNews, q, gx * bias, gy * bias).rgb;',
    '  if (own >= 0.0) return ad(own, q, gx, gy, bias);',
    '  float dur = 9.0, t = uT / dur + s, i = floor(t), f = fract(t) * dur, e = smoothstep(dur - 0.9, dur, f), a = uShow >= 0.0 ? uShow : item(k, i, vA.w), b = uShow >= 0.0 ? uShow : item(k, i + 1.0, vA.w);',
    '  float z = 1.0 - 0.07 * f / dur; vec2 qa = (q - 0.5) * z + 0.5, qb = (q - 0.5) + 0.5; vec3 c; float m = floor(h1(i + s * 9.0) * 3.99);',
    '  if (e <= 0.0) c = ad(a, qa, gx, gy, bias); else if (m < 0.5) { float x = q.x + e; c = x < 1.0 ? ad(a, vec2((x - 0.5) * z + 0.5, qa.y), gx, gy, bias) : ad(b, vec2(x - 1.0, q.y), gx, gy, bias); }',
    '  else { float w = m < 1.5 ? step(q.x * 0.7 + q.y * 0.3, e) : m < 2.5 ? step(h1(floor(q.x * 10.0 * ca) + floor(q.y * 10.0) * 17.0 + i), e) : e; c = mix(ad(a, qa, gx, gy, bias), ad(b, qb, gx, gy, bias), w); }',
    '  float g = q.x + q.y * 0.35 - (fract(uT * 0.11 + s) * 6.0 - 0.6); c += 0.16 * smoothstep(0.09, 0.0, abs(g)); return c;',
    '}',
    'vec3 lin(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }'].join('\n');
  function patch(m, body, blend) {
    m.customProgramCacheKey = function () { return 'gb-screens-' + (blend ? 'w' : 's'); };
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, { uT: uT, uShow: uShow, uReady: uReady, tAds: tAds, tNews: tNews, tTick: tTick, uSay: uSay, uNight: RP.nightU, uFarP: L.uFar });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA; attribute vec2 aW; varying vec2 vQ; flat varying vec4 vA; flat varying vec2 vW; uniform float uFarP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = uv; vA = aA; vW = aW;').replace('#include <project_vertex>', '#include <project_vertex>\n' + L.SQUEEZE);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\n' + GL).replace('#include <map_fragment>', body);
      if (!blend) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += scr;');
    }; return m;
  }
  function meshes() {
    var P = [], N = [], U = [], A = [], W = [], X = [], n = 0, wp = [], wu = [], wa = [], ww = [], wx = [], m = 0;
    S.list.forEach(function (s) {
      [[s.x0, s.y0, s.z0, 0, 0], [s.x1, s.y0, s.z1, 1, 0], [s.x1, s.y1, s.z1, 1, 1], [s.x0, s.y1, s.z0, 0, 1]].forEach(function (v) { P.push(v[0], v[1], v[2]); N.push(s.nx, 0, s.nz); U.push(v[3], v[4]); A.push(s.k, s.seed, s.c, s.n); W.push(s.w, s.h); }); X.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
      if (s.w * s.h > 9 && s.y0 < 24 && s.k !== 7) { var r = 7 + s.h * 1.1, e = 3, tx = (s.x1 - s.x0) / s.w, tz = (s.z1 - s.z0) / s.w; [[-e, 0.2, 0, 0], [s.w + e, 0.2, 1, 0], [s.w + e, r, 1, 1], [-e, r, 0, 1]].forEach(function (v) { wp.push(s.x0 + tx * v[0] + s.nx * v[1], 0.2, s.z0 + tz * v[0] + s.nz * v[1]); wu.push(v[2], v[3]); wa.push(s.k, s.seed, s.c, s.n); ww.push(s.w, s.h); }); wx.push(m, m + 1, m + 2, m, m + 2, m + 3); m += 4; }
    });
    function geo(p, nn, u, a, w, x) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (nn) g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aA', new T.Float32BufferAttribute(a, 4)); g.setAttribute('aW', new T.Float32BufferAttribute(w, 2)); g.setIndex(x); g.computeBoundingSphere(); return g; }
    var mat = patch(new T.MeshStandardMaterial({ color: '#050506', roughness: 0.4, metalness: 0 }), [
      'vec3 scr; { vec2 gx = dFdx(vQ), gy = dFdy(vQ), px = max(vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))) * vW, vec2(1e-5));',
      '  scr = uReady > 0.5 ? lin(screen(vQ, gx, gy, 1.0)) : vec3(0.02);',
      '  float pitch = vA.x > 2.5 && vA.x < 3.5 ? 0.05 : 0.07, led = 1.0 - smoothstep(0.25, 0.6, max(px.x, px.y) / pitch); if (led > 0.0) { vec2 d = fract(vQ * vW / pitch) - 0.5; scr *= mix(1.0, 1.9 * smoothstep(0.5, 0.18, length(d)) + 0.12, led); }',
      '  vec2 c = abs(fract(vQ * vW / 1.0 + 0.5) - 0.5); scr *= 1.0 - 0.18 * smoothstep(0.02, 0.0, min(c.x, c.y)) * (1.0 - smoothstep(0.01, 0.05, px.x));',
      '  scr *= mix(1.15, 1.0, uNight) * (0.94 + 0.12 * h1(vA.y * 7.0)); }'].join('\n'), false);
    var a = new T.Mesh(geo(P, N, U, A, W, X), mat); a.matrixAutoUpdate = false; a.name = 'screens'; R.scene.add(a); S.mesh = a;
    var wm = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }), 'if (uNight < 0.02) discard; { vec2 z = vec2(0.0); vec3 c = lin(screen(vec2(0.5 + (vQ.x - 0.5) * 0.6, 0.5), vec2(0.5, 0.0), vec2(0.0, 0.5), 1.0)); float f = smoothstep(0.0, 0.25, vQ.x) * smoothstep(1.0, 0.75, vQ.x) * pow(1.0 - vQ.y, 1.6) * smoothstep(0.0, 0.08, vQ.y); diffuseColor = vec4(c * f * 0.28 * uNight * uReady, 1.0); }', true);
    var b = new T.Mesh(geo(wp, null, wu, wa, ww, wx), wm); b.matrixAutoUpdate = false; b.name = 'screens light'; b.renderOrder = 3; R.scene.add(b); S.wash = b;
  }

  // ------------------------------------------------------------------ the news, painted here
  var cN, cT, old = [], sayTill = 0;
  var BASE = ['Alternate side parking suspended. Drivers remain suspicious', 'Pigeon rides the 7 train to Flushing, pays full fare', 'Hale Meridian tower "ahead of schedule", says man who owns the schedule', 'Weather: some, later more', 'City Patrol asks public to stop applauding getaways', 'Mayor opens bench. Bench immediately taken', 'Fizzwell recalls one can. It was very good', 'Study: average New Yorker walks faster than study', 'Lost: one trombone, 45th Street. Found: some peace'];
  function wrap(c, s, w) { var L = [], l = ''; s.split(' ').forEach(function (a) { if (l && c.measureText(l + ' ' + a).width > w) { L.push(l); l = a; } else l = l ? l + ' ' + a : a; }); if (l) L.push(l); return L; }
  function paint(big) {
    var c = cN.getContext('2d'), h = RP.t(big || old[0] || BASE[Math.floor(rnd() * BASE.length)]), g = c.createLinearGradient(0, 0, 0, 256), f = 46, l; g.addColorStop(0, '#0b2c6b'); g.addColorStop(1, '#051334'); c.fillStyle = g; c.fillRect(0, 0, 512, 256); c.fillStyle = '#d5152c'; c.fillRect(0, 0, 512, 50); c.fillStyle = '#fff'; c.font = '800 27px Archivo, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(RP.t('CITY DESK'), 18, 27); c.textAlign = 'right'; c.font = '700 20px Archivo, sans-serif'; c.fillText(RP.t(big ? 'BREAKING' : 'LIVE'), 494, 27);
    do { c.font = '700 ' + f + 'px Archivo, sans-serif'; l = wrap(c, h, 470); f -= 3; } while (l.length * (f + 7) > 176 && f > 16); c.textAlign = 'left'; l.forEach(function (s, i) { c.fillText(s, 20, 146 + (i - (l.length - 1) / 2) * (f + 7)); }); c.fillStyle = '#ffd23f'; c.fillRect(0, 246, 512, 10); tNews.value.needsUpdate = true;
  }
  function tick() { var c = cT.getContext('2d'), x = 0, i = 0, J = old.concat(BASE).map(function (s) { return RP.t(s); }); c.fillStyle = '#050302'; c.fillRect(0, 0, 2048, 64); c.font = '700 42px Archivo, sans-serif'; c.textBaseline = 'middle'; while (x < 2048 && i < 40) { var s = J[i % J.length].toUpperCase(), w = c.measureText(s).width; if (x + w > 1990) { if (!i) { c.fillStyle = '#ffab2e'; c.fillText(s, x, 34, 1960); } break; } c.fillStyle = i < old.length ? '#ff5a3c' : '#ffab2e'; c.fillText(s, x, 34); c.fillStyle = '#4fd08a'; c.fillRect(x + w + 26, 24, 16, 16); x += w + 68; i++; } tTick.value.needsUpdate = true; }
  S.news = function (s) { old = [s].concat(old.filter(function (o) { return o !== s; })); old.length = Math.min(old.length, 3); if (cN) { paint(); tick(); } };
  S.last = function () { return old[0] || ''; };
  S.say = function (s, sec) { if (!cN) return; paint(s); uSay.value = 1; sayTill = uT.value + (sec || 8); };
  S.show = function (c) { uShow.value = c == null ? -1 : c; };
// what you did, as the papers have it (js/story/BIBLE.md: one line after each mission); the last three stay on the tickers
  var DID = {
    'borrowed-time': 'Tow pound loses one car. "It was very dusty", says pound',
    'lunch-rush': 'Three offices agree: best soup they never ordered',
    'wedding-cake': 'Wedding off. Bride said to be opening a bakery',
    'slow-tail': 'Bastion van missing. Bastion "would rather not say"',
    'golden-gull': 'Golden gull leaves auction early. Nobody saw it fly',
    'shopping-list': 'Taxi, rubbish truck and armoured van all gone in one day',
    'keep-it-running': 'Accountant resigns through third-floor window. By chair',
    'evidence': 'Police station missing one notebook and one police car',
    'forty-seven': 'The wedding ring robbery: happy couple sought on 47th Street',
    'dust-to-dust': 'Rubbish robbed. City asks why'
  };
  RP.on('mission', function (id, how) { if (how === 'done' && DID[id]) S.news(DID[id]); });

  function load() {
    var low = R.qname === 'low', o = { imageOrientation: 'flipY' }; if (low) { o.resizeWidth = o.resizeHeight = 1024; o.resizeQuality = 'high'; }
    fetch('assets/landmarks/ads.webp?v=1').then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b, o); }).then(function (i) {
      var t = new T.Texture(i); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = R.aniso || 4; t.onUpdate = function () { i.close && i.close(); t.onUpdate = null; }; t.needsUpdate = true; tAds.value = t; uReady.value = 1;
    }).catch(function (e) { console.error('screens', e); S.asked = false; });
  }
  function canvas(w, h, rep) { var c = document.createElement('canvas'); c.width = w; c.height = h; var t = new T.CanvasTexture(c); if (rep) t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return [c, t]; }

  function build() {
    lay(); TH.forEach(theatreScreens); var third = [[], [], [], []]; S.list.forEach(function (s) { third[Math.max(0, Math.min(3, Math.floor(((s.z0 + s.z1) / 2 + 660) / 230)))].push(s); });
    L.add('timesSquare', {
      x: 0, z: -60, near: 0, cut: [[18, 202, 14], [-21.3, -147.6, 3]], group: 'ts', seen: 1800,
      shell: function (k) {
        third.forEach(function (l) { frames(k, l); }); TH.forEach(function (t) { theatre(k, t); }); steps(k);
        var B = [11.4, 180.2, 21.4, 180.2, 31.2, 223.2, 11.4, 223.2]; k.prism(B, 0, 5, 'winBig'); k.prism(B, 5, 98, 'tsPanel'); k.cap(B, 98, 'gravel'); k.cornice(B, 97, [[0, 0], [0.5, 0.4], [0.5, 1.4], [0, 1.6]], 'tsFrame'); k.box(17, 186, 5, 5, 98, 104, 'tsPanel'); k.tube([[17, 104, 186], [17, 126, 186]], [0.35, 0.12], 8, 'steel'); k.solid(19, 202, 7.4, 21.6, 0, 98); k.solid(26, 214, 4, 9, 0, 98);
        TH.forEach(function (t) { k.solid(t[0], t[1] + t[2] * 1.7, Math.min(16, t[3] * 0.62) / 2, 1.75, 4, 6); });
        k.solids.push({ x: -20, z: -128 - 8.64, hx: 7.5, hz: 8.64, y0: 0, y1: 4.8, ramp: [4.8, 0.1], yaw: 0, deck: true, mat: 'glass', kind: 'deck' }); k.solid(-20, -146.7, 7.5, 1.4, 0, 4.8);
        // their railings: across the back, and up both sides in pieces
        k.solid(-20, -148.1, 7.5, 0.06, 0, 5.85); [-27.5, -12.5].forEach(function (x) { for (var i = 0; i < 24; i += 3) k.solid(x, -128 - (i + 1.5) * 0.72, 0.06, 1.08, 0, i * 0.2 + 1.3); k.solid(x, -146.7, 0.06, 1.4, 0, 5.85); });
      }
    });
    L.add('redSteps', { x: -20, z: -137, near: 130, shell: function () {}, detail: function (k) { steps(k, true); } });
    TH.forEach(function (t, i) { L.add('theatre' + i, { x: t[0], z: t[1], near: 90, shell: function () {}, detail: function (k) { theatre(k, t, true); } }); });
    var a = canvas(512, 256), b = canvas(2048, 64, true); cN = a[0]; tNews.value = a[1]; cT = b[0]; tTick.value = b[1]; paint(); tick(); if (document.fonts && document.fonts.load) document.fonts.load('700 40px Archivo').then(function () { paint(); tick(); }, function () {}); meshes();
  }
  L.before = (L.before || []).concat(build);
  document.addEventListener('backroom:lang', function () { if (cN) { paint(); tick(); } });
  var last = 0;
  RP.sys.add('screens', { order: 13, frame: function (dt, sdt) {
    var f = RP.G.focus; if (!S.mesh || !f) return; var d = Math.max(0, Math.hypot(f.x + 40, f.z + 160) - 420); S.mesh.visible = d < 1700; S.wash.visible = d < 200 && RP.nightU.value > 0.02; if (d < 600 && !S.asked) { S.asked = true; load(); }
    if (d < 600 && !S.read && RP.Run && RP.Run.done) { S.read = true; if (!old.length) { old = Object.keys(DID).filter(RP.Run.done).slice(-3).reverse(); tick(); paint(); } }   // (a saved game: its own news)
    if (!S.mesh.visible) return; uT.value += sdt == null ? dt || 0.016 : sdt; if (uSay.value && uT.value > sayTill) { uSay.value = 0; paint(); } if (uT.value - last > 14) { last = uT.value; if (!uSay.value) { var keep = old; if (rnd() < 0.5) old = []; paint(); old = keep; } }
  } });
})();
