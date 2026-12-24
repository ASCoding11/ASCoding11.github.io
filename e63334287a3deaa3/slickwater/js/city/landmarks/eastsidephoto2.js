/*
 * Small public buildings of the East Side, 18th to 34th Street, built again after open photographs (Wikimedia Commons, looked at only; files named in credits/eastside.md): the Epiphany library on 23rd,
 * the Armenian cathedral on 27th, the white wooden house and the firehouse on 29th, the chapel and P.S. 116 on 33rd, the Estonian House on 34th.
 * Outlines are the City's (RP.EastData). Each replaces what eastside.js drew: O.more[id].body is the shell, .detail comes on top. Must load after eastside-own.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, M = O.more, PI = Math.PI, P0 = { plain: true }, U = { under: true }, YAW = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };
  function tex(n, t, wall, o) { S(n, Object.assign({ kind: 0, tex: t, wall: wall, rough: 0.85 }, o || {})); }
  tex('ehStone', 'stone', '#8f8678', { jw: 1.4, jh: 0.7 }); tex('ehStoneT', 'stone', '#a0978a'); tex('ehOrange', 'brick', '#8a5a43'); tex('ehRedT', 'stucco', '#70352f'); tex('ehIvory', 'stucco', '#c9c5b9', { rough: 0.6 }); tex('ehGlazed', 'brickbuff', '#aeb0b0', { rough: 0.45 }); tex('ehConc', 'concrete', '#a5a49f'); tex('ehFire', 'stucco', '#9c2623', { rough: 0.45 });
  S('ehClap', { kind: 2, bay: 0, fh: 0.17, h: 0.025, mw: 0, wall: '#c6c5bf', sp: '#85857f', tex: 'stucco', grit: 0.3, e: 0, rough: 0.75 }); tex('ehShut', 'stucco', '#1f2d29'); tex('ehTin', 'stucco', '#8b8f92', { metal: 0.3, rough: 0.5 }); tex('ehBase', 'brick', '#6e4538'); tex('ehPanel', 'stucco', '#60493d', { metal: 0.25, rough: 0.5, jw: 1.6, jh: 0.5 }); tex('ehTan', 'brickbuff', '#9b8a72');
  tex('ehGranite', 'stucco', '#262423', { rough: 0.2, grit: 0.6 }); tex('ehSchool', 'brickbuff', '#94714f'); tex('ehPale', 'stone', '#9f978a', { jw: 1.2, jh: 0.6, rough: 0.75 }); tex('ehBlue', 'stucco', '#5c7580', { rough: 0.5 }); tex('ehGreenDr', 'stucco', '#26443f', { rough: 0.5 }); tex('ehCopper', 'stucco', '#64897b', { rough: 0.7, grit: 0.8 });
  S('ehBlock', { kind: 1, bay: 0.62, fh: 0.8, w: 0.54, h: 0.7, sill: 0.05, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#8d8f8d', mu: '#8d8f8d', bl: 0.1, e: 0, lit: 1 });

  function at(k, f, x, z) { k.at(x, z, YAW[f]); }
  function rect(k, x0, x1, y0, y1, z, s, win) { k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], s, win ? { win: true } : s === 'vPane' ? { u: 0 } : P0); }
  function half(k, x, y, w, z, s) { var P = [], i; for (i = 0; i <= 10; i++) P.push([x + Math.cos(PI * i / 10) * w / 2, y + Math.sin(PI * i / 10) * w / 2, z]); k.poly(P, s, { n: [0, 0, 1] }); }
  // a window or door: x middle, y foot, w, h (to the springing when round); o: t trim, g glass, d a door in this style, round, hood, shut, bars across and up, z
  function hole(k, near, x, y, w, h, o) {
    var z = o.z || 0, g = o.d || o.g || 'vSash', a = x - w / 2, b = x + w / 2, i; rect(k, a, b, y, y + h, z + 0.03, g, !o.d && g !== 'vPane'); if (o.round) half(k, x, y + h, w, z + 0.03, o.d ? 'vPane' : 'esDark'); if (!near) return;
    if (o.t) { [a - 0.16, b].forEach(function (q) { V.slab(k, q, q + 0.16, y, y + h, z + 0.12, o.t); }); if (o.round) V.ring(k, x, y + h, w, 0.18, z + 0.14, o.t, { n: 8, key: true }); else V.slab(k, a - 0.18, b + 0.18, y + h, y + h + 0.24, z + 0.15, o.t, U); if (!o.d) V.slab(k, a - 0.2, b + 0.2, y - 0.16, y, z + 0.22, o.t, U); }
    if (o.hood) { V.slab(k, a - 0.3, b + 0.3, y + h + 0.45, y + h + 0.72, z + 0.5, o.t, U); [a - 0.12, b + 0.12].forEach(function (q) { V.slab(k, q - 0.12, q + 0.12, y + h, y + h + 0.45, z + 0.32, o.t, U); }); }
    if (o.shut) [a - 0.48, b + 0.06].forEach(function (q) { V.slab(k, q, q + 0.42, y - 0.02, y + h + 0.02, z + 0.08, 'ehShut'); });
    if (o.bars) { for (i = 1; i < o.bars[0]; i++) V.stroke(k, a + w * i / o.bars[0], y, a + w * i / o.bars[0], y + h + (o.round ? w * 0.42 : 0), 0.07, z + 0.09, 'esDark'); for (i = 1; i <= o.bars[1]; i++) V.stroke(k, a, y + h * i / o.bars[1], b, y + h * i / o.bars[1], 0.08, z + 0.09, 'esDark'); }
  }
  function walls(k, d, s, roof) { d.t.forEach(function (t) { k.prism(L.wound(t[2]), t[0], t[1], s, { top: roof || 'gravel' }); }); k.at(); E.solid(k, d.t, 185); }

  O.photo = { at: at, rect: rect, half: half, hole: hole, walls: walls, tex: tex };   // (eastsidephoto3.js uses them too)

  // ------------------------------------------------------------------ the Epiphany library, 228 East 23rd Street: brownish limestone, four round arches, four tall windows under hoods, four square ones
  function library(k, d, near) {
    at(k, 'n', 1330.7, 1768); [-5.6, -1.87, 1.87, 5.6].forEach(function (x) { hole(k, near, x, 1.2, 2.3, 3.1, { round: 1, t: 'ehStoneT', g: 'vPane', bars: [3, 3] }); hole(k, near, x, 7.2, 2.1, 3.6, { t: 'ehStoneT', g: 'vPane', bars: [3, 2], hood: 1 }); hole(k, near, x, 12.7, 1.75, 2, { t: 'ehStoneT', g: 'vPane', bars: [2, 2] }); });
    if (!near) { V.slab(k, -7.5, 7.5, 0, 0.8, 0.25, 'ehStone'); V.slab(k, -7.5, 7.5, 5.9, 6.7, 0.22, 'ehStoneT', U); V.slab(k, -7.5, 7.5, 6.55, 6.8, 0.42, 'ehStoneT', U); V.slab(k, -7.5, 7.5, 17, 17.6, 0.75, 'ehStoneT', U); [-7.1, -3.73, 0, 3.73, 7.1].forEach(function (x) { V.slab(k, x - 0.38, x + 0.38, 6.8, 15.4, 0.12, 'ehStone'); }); at(k, 'n', 1319.3, 1768); rect(k, -1.4, 1.4, 0.1, 5, 0.05, 'vPane'); half(k, 0, 5, 2.8, 0.05, 'vPane'); }
    else { V.text(k, 'NEW YORK PUBLIC LIBRARY', 0, 15.9, 0.52, 0.06, 'esBronze', { w: 1.15, sp: 2 }); for (var x = -7.3; x < 7.3; x += 0.42) V.slab(k, x, x + 0.22, 16.7, 17, 0.4, 'ehStoneT', { under: true, top: false }); V.lantern(k, 7.05, 3.4, 0.4, 0.8); k.poly([[7, 7.4, 1.6], [7, 4.4, 1.6], [7.02, 4.4, 0.7], [7.02, 7.4, 0.7]], 'esBlue', { two: true }); V.slab(k, 6.98, 7.04, 7.3, 7.4, 1.7, 'vIron'); at(k, 'n', 1319.3, 1768); [-1.4, 0, 1.4].forEach(function (q) { V.slab(k, q - 0.05, q + 0.05, 0.1, 5, 0.12, 'steel'); }); V.slab(k, -1.4, 1.4, 2.6, 2.72, 0.12, 'steel'); }
  }
  M.es23e226 = { door: 1, body: function (k, d) { d.t.forEach(function (t, i) { k.prism(L.wound(t[2]), t[0], i ? 17.6 : t[1], 'ehStone', { top: 'gravel' }); }); k.at(); E.solid(k, d.t, 185); library(k, d, false); }, detail: function (k, d) { library(k, d, true); } };

  // ------------------------------------------------------------------ St. Illuminator's Armenian cathedral, 221 East 27th: a plain brick hall of the 1840s with a low white pediment, two tall narrow windows, a brick porch
  function armenian(k, near) {
    at(k, 's', 1307.05, 1424.2); var w = 7.9, e = 11.2, r = 3; [-4.85, 4.85].forEach(function (x) { hole(k, near, x, 5.2, 1.5, 4.9, { t: 'ehRedT', g: 'esStain' }); hole(k, near, x, 1.2, 1, 1.4, { t: 'ehRedT', g: 'vPane' }); });
    if (!near) {
      k.box(0, -11.2, w * 2, 22.4, 0, e, 'ehOrange', P0); k.poly([[-w, e, 0.02], [w, e, 0.02], [0, e + r, 0.02]], 'ehOrange', { n: [0, 0, 1] }); k.poly([[w, e, -22.4], [-w, e, -22.4], [0, e + r, -22.4]], 'ehOrange', { n: [0, 0, -1] }); k.quad([w + 0.3, e, 0.5], [w + 0.3, e, -22.5], [0, e + r + 0.1, -22.5], [0, e + r + 0.1, 0.5], 'esSlate', P0); k.quad([-w - 0.3, e, -22.5], [-w - 0.3, e, 0.5], [0, e + r + 0.1, 0.5], [0, e + r + 0.1, -22.5], 'esSlate', P0);
      V.slab(k, -w - 0.2, w + 0.2, e - 0.35, e + 0.15, 0.55, 'ehIvory', U); [-1, 1].forEach(function (s) { k.quad([s > 0 ? 0 : -w - 0.3, s > 0 ? e + r - 0.35 : e - 0.2, 0.55], [s > 0 ? w + 0.3 : 0, s > 0 ? e - 0.2 : e + r - 0.35, 0.55], [s > 0 ? w + 0.3 : 0, s > 0 ? e + 0.25 : e + r + 0.15, 0.55], [s > 0 ? 0 : -w - 0.3, s > 0 ? e + r + 0.15 : e + 0.25, 0.55], 'ehIvory', P0); V.slab(k, s * 7.4 - 0.5, s * 7.4 + 0.5, 0, e - 0.35, 0.2, 'ehOrange'); V.slab(k, s * 2.6 - 0.45, s * 2.6 + 0.45, 0, e - 0.35, 0.2, 'ehOrange'); });
      half(k, 0, e + 0.75, 2.1, 0.08, 'ehIvory'); V.slab(k, -1.7, 1.7, 0, 4.1, 0.9, 'ehBase'); V.slab(k, -1.85, 1.85, 4.1, 4.5, 1.05, 'ehRedT', U); V.slab(k, -1.6, 1.6, 7, 7.5, 0.12, 'ehRedT'); rect(k, -0.95, 0.95, 0.35, 3, 0.93, 'esOak'); V.solid(k, -w, w, -22.4, 0, 0, e); V.solid(k, -1.7, 1.7, 0, 0.9, 0, 4.1); k.at(); at(k, 'n', 1307.05, 1401.8); k.at();
    } else { V.sign(k, -1.5, 1.5, 3.25, 3.85, 0.98, 'esBronze', 'ST ILLUMINATOR', 'esStone', { h: 0.26 }); for (var x = -w; x < w; x += 0.4) V.slab(k, x, x + 0.2, e - 0.6, e - 0.35, 0.36, 'ehOrange', { under: true, top: false }); [-1.25, 1.25].forEach(function (q) { V.lantern(k, q, 2.5, 1.0, 0.6); }); V.slab(k, -0.03, 0.03, 0.35, 3, 0.97, 'esDark'); V.fence(k, -w, 2.1, -1.4, 2.1, 0.12, 1.3, { gap: 0.18 }); V.fence(k, 1.4, 2.1, w, 2.1, 0.12, 1.3, { gap: 0.18 }); }
    if (!near) [['e', 1315], ['w', 1299.15]].forEach(function (f) { at(k, f[0], f[1], 1413); [-7.5, -2.5, 2.5, 7.5].forEach(function (x) { hole(k, false, x, 4.6, 1.3, 4.8, { g: 'esStain' }); }); }); k.at();
  }
  M.es27e221 = { door: 1, body: function (k) { armenian(k, false); }, detail: function (k) { armenian(k, true); } };

  // ------------------------------------------------------------------ Engine 16 and Ladder 7, 234 East 29th: white glazed brick, one red gate, a red strip of windows, a concrete shaft with glass blocks
  function engine(k, near) {
    at(k, 'n', 1367.2, 1285.6); if (!near) {
      V.slab(k, -0.9, 6.5, 4.55, 8.3, 0.45, 'ehGlazed', U); V.slab(k, -4.5, -1.3, 0, 10.3, 0.55, 'ehConc', { z0: -2.6 }); rect(k, -4.3, -1.5, 2.1, 5.2, 0.58, 'ehBlock', true); V.slab(k, -4.5, -1.3, 1.1, 1.9, 0.58, 'ehFire'); rect(k, 0, 5.4, 0.05, 3.9, 0.04, 'ehFire'); rect(k, 0.4, 5, 2.35, 2.7, 0.06, 'vPane'); rect(k, 0.4, 5.6, 5.9, 7.2, 0.48, 'vPane'); [[0.4, 5.6, 5.75, 5.9], [0.4, 5.6, 7.2, 7.35], [0.4, 5.6, 6.5, 6.58]].forEach(function (q) { V.slab(k, q[0], q[1], q[2], q[3], 0.52, 'ehFire'); }); [0.4, 2.1, 3.85, 5.55].forEach(function (x) { V.slab(k, x - 0.06, x + 0.06, 5.75, 7.35, 0.53, 'ehFire'); }); V.slab(k, -6.5, 6.5, 8.05, 8.4, 0.55, 'ehConc', U);
    } else {
      V.text(k, 'ENGINE CO 16', 1, 4.12, 0.28, 0.1, 'esDark', { w: 0.95 }); V.text(k, 'LADDER CO 7', 4.5, 4.12, 0.28, 0.1, 'esDark', { w: 0.95 }); for (var i = 1; i < 7; i++) V.slab(k, 0, 5.4, i * 0.56, i * 0.56 + 0.03, 0.07, 'esDark'); for (i = 0; i < 6; i++) V.slab(k, 0.3 + i * 0.86, 0.42 + i * 0.86, 2.35, 2.7, 0.09, 'ehFire'); [-0.5, 5.9].forEach(function (x) { V.lantern(k, x, 2.8, 0.25, 0.55); V.slab(k, x - 0.13, x + 0.13, 0.1, 0.95, 0.9, 'esSunDoor', { z0: 0.62 }); }); E.flag(k, 6, 6, 0.5, 3, 'us'); V.rails(k, -1, 6.4, 0.2, 8.4, 0.95, { s: 'steel', gap: 1.2 }); V.rails(k, -6.4, -4.6, 0.2, 8.4, 0.95, { s: 'steel', gap: 1.2 });
    } k.at();
  }
  M.es29e238 = { door: 1, body: function (k, d) { walls(k, d, 'ehGlazed'); engine(k, false); }, detail: function (k) { engine(k, true); } };

  // ------------------------------------------------------------------ 203 East 29th Street: a farmhouse of about 1800, white boards, dark shutters, its side to a yard, on a brick foot; next to it a brick carriage house (201)
  function wooden(k, near) {
    var x0 = 1247.8, x1 = 1254.4, z0 = 1258.8, z1 = 1266.3, b = 2.4, e = 9.9, h = 12.5, o = { t: 'ehIvory', shut: 1 };
    if (!near) {
      k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, b, 'ehBase', P0); k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, b, e, 'ehClap', P0); at(k, 's', 1251.1, z1); k.poly([[-3.3, e, 0], [3.3, e, 0], [1.5, 11.9, 0], [0, h, 0], [-1.5, 11.9, 0]], 'ehClap', { n: [0, 0, 1] }); at(k, 'n', 1251.1, z0); k.poly([[-3.3, e, 0], [3.3, e, 0], [1.5, 11.9, 0], [0, h, 0], [-1.5, 11.9, 0]], 'ehClap', { n: [0, 0, 1] });
      at(k, 's', 1251.1, z1); var d = -(z1 - z0) - 0.15; [[3.5, e - 0.08, 1.5, 11.95], [1.5, 11.95, 0, h + 0.06]].forEach(function (q) { k.quad([q[0], q[1], 0.18], [q[0], q[1], d], [q[2], q[3], d], [q[2], q[3], 0.18], 'ehTin', P0); k.quad([-q[0], q[1], d], [-q[0], q[1], 0.18], [-q[2], q[3], 0.18], [-q[2], q[3], d], 'ehTin', P0); }); k.box(1.4, -6.6, 1, 0.8, 11.6, 13.8, 'ehBase', P0); k.at(); V.solid(k, x0, x1, z0, z1, 0, h);
    }
    at(k, 's', 1251.1, z1); [-1.35, 1.35].forEach(function (x) { hole(k, near, x, 3.3, 0.95, 1.75, o); hole(k, near, x, 6.4, 0.95, 1.5, o); hole(k, near, x, 9.1, 0.85, 1.3, o); hole(k, near, x, 0.5, 0.8, 1.3, { g: 'vPane' }); });
    at(k, 'w', x0, 1262.55); [-2.7, -0.9, 1.9].forEach(function (x) { hole(k, near, x, 6.2, 0.9, 1.4, o); hole(k, near, x, 8.35, 0.9, 1.1, o); }); [-2.7].forEach(function (x) { hole(k, near, x, 3.3, 0.9, 1.6, o); }); hole(k, near, 1, 2.65, 1, 2.1, { round: 1, d: 'ehIvory', t: 'ehIvory' });
    if (near) { V.slab(k, -1.2, 3, 2.3, 2.5, 1.25, 'ehIvory', U); V.rails(k, -1.2, 3, 1.15, 2.5, 0.9, { s: 'ehIvory', gap: 0.18 }); [-1.1, 2.9].forEach(function (x) { V.slab(k, x - 0.08, x + 0.08, 0.1, 3.5, 1.2, 'ehIvory', { z0: 1.05 }); }); at(k, 's', 1245.85, 1266.1); V.slab(k, -1.9, 1.9, 0, 2.1, 0.15, 'ehBase', { z0: -0.2 }); rect(k, -0.5, 0.5, 0.1, 1.9, 0.18, 'vDoor'); for (var i = 0; i < 6; i++) V.half(k, -1.6 + i * 0.64, 0, 0.27, 1.3 + (i % 3) * 0.2, 'vIvy1', { z: -0.5, y0: 2, n: 5 }); } k.at();
  }
  M.es29e203 = { door: 1, body: function (k) { wooden(k, false); }, detail: function (k) { wooden(k, true); } };
  function carriage(k, near) { at(k, 's', 1241.3, 1266.7); if (!near) { V.slab(k, -2.6, 2.6, 5.9, 6.3, 0.3, 'esDark', U); } hole(k, near, -1.2, 3.3, 0.95, 1.7, { t: 'ehBase' }); hole(k, near, 1.2, 3.3, 0.95, 1.7, { t: 'ehBase' }); hole(k, near, -1.65, 0.3, 0.85, 2.2, { d: 'ehGreenDr', t: 'ehGreenDr' }); hole(k, near, 0.7, 0.05, 2.5, 2.45, { d: 'ehGreenDr', t: 'ehGreenDr' }); if (near) { [0.08, 1.32].forEach(function (x) { half(k, x, 1.75, 0.95, 0.07, 'vPane'); }); V.slab(k, 0.67, 0.73, 0.05, 2.5, 0.09, 'esDark'); for (var i = 0; i < 5; i++) { V.stroke(k, -0.5, 0.2 + i * 0.28, 0.62, 0.55 + i * 0.28, 0.03, 0.07, 'esDark'); V.stroke(k, 0.78, 0.55 + i * 0.28, 1.9, 0.2 + i * 0.28, 0.03, 0.07, 'esDark'); } } k.at(); }
  M.ep29e201 = { door: 1, body: function (k, d) { d.t[0][1] = 6.1; walls(k, d, 'ehBase'); carriage(k, false); }, detail: function (k) { carriage(k, true); } };

  // ------------------------------------------------------------------ the chapel of the Sacred Hearts, 325 East 33rd (2009): a shaft of copper-brown panels with a thin cross, a low glass hall in a court, tan brick
  function chapel(k, near) {
    if (!near) { at(k, 's', 1532.7, 951.7); V.slab(k, -2.1, 2.1, 0, 18.4, 0.5, 'ehPanel', { z0: -3.4 }); V.slab(k, -0.12, 0.12, 9.6, 14.6, 0.58, 'esDark'); V.slab(k, -1.2, 1.2, 12.7, 12.94, 0.58, 'esDark'); at(k, 's', 1526.85, 940.6); rect(k, -3.4, 3.2, 0.9, 5.2, 0.06, 'vPane'); V.slab(k, -3.7, 3.7, 0, 0.9, 5.6, 'ehTan'); at(k, 'w', 1530.6, 946.2); [-3.4, -1, 1.4].forEach(function (x) { rect(k, x - 0.3, x + 0.3, 6, 7.8, 0.04, 'vPane'); rect(k, x - 0.3, x + 0.3, 2, 3.8, 0.04, 'vPane'); }); at(k, 's', 1538.6, 951.7); [2.4, 6.2, 9.8].forEach(function (y) { rect(k, 1, 2.6, y, y + 1.9, 0.04, 'vPane'); }); }
    else { at(k, 's', 1526.85, 940.6); V.text(k, 'SOURCE OF ALL CONSOLATION', 0, 6.4, 0.46, 0.08, 'vGold', { w: 0.95 }); [-3.4, -1.75, -0.1, 1.55, 3.2].forEach(function (x) { V.slab(k, x - 0.05, x + 0.05, 0.9, 5.2, 0.14, 'steel'); }); V.slab(k, -3.4, 3.2, 3.4, 3.55, 1.1, 'steel', U); V.rails(k, -3.7, -1.6, 5.5, 0.9, 0.9, { s: 'steel' }); V.rails(k, 1.6, 3.7, 5.5, 0.9, 0.9, { s: 'steel' }); for (var i = 0; i < 4; i++) V.slab(k, -1.6, 1.6, 0, 0.9 - i * 0.22, 5.9 + i * 0.32, 'ehTan', { z0: 5.5 }); at(k, 's', 1532.7, 951.7); V.text(k, 'CHAPEL OF THE', 0, 3.7, 0.3, 0.56, 'vGold', { w: 1.05 }); V.text(k, 'SACRED HEARTS', 0, 3.2, 0.3, 0.56, 'vGold', { w: 1.05 }); }
    k.at();
  }
  M.ep33e325 = { door: 1, body: function (k, d) { walls(k, d, 'ehTan'); chapel(k, false); }, detail: function (k) { chapel(k, true); } };

  // ------------------------------------------------------------------ P.S. 116, 210 East 33rd: the long new wing with a street floor of black granite, a thin canopy, two bands of white windows in orange-tan brick
  function school(k, near) {
    at(k, 'n', 1310.3, 970.9); var w = 18.2, i, x; if (!near) { V.slab(k, -w, w, 0, 4.2, 0.12, 'ehGranite'); V.slab(k, -w, w, 4.6, 11.3, 0.1, 'ehSchool'); V.slab(k, -w, w, 4.2, 4.6, 1.5, 'ehConc', U); for (i = 0; i < 8; i++) { x = -w + 2.3 + i * 4.5; if (i < 7) { rect(k, x - 1, x + 1, 1.4, 3.7, 0.15, 'vSash', true); } [5.5, 8.6].forEach(function (y) { rect(k, x - 2, x + 2, y, y + 2, 0.13, 'vPane'); }); } rect(k, w - 3.4, w - 0.8, 0.1, 3.4, 0.15, 'ehFire'); }
    else { V.text(k, 'MARY LINDLEY MURRAY SCHOOL', 6, 4.72, 0.42, 1.3, 'ehIvory', { w: 1 }); for (i = 0; i < 8; i++) { x = -w + 2.3 + i * 4.5; [5.5, 8.6].forEach(function (y) { [-2, -1, 0, 1, 2].forEach(function (q) { V.slab(k, x + q - 0.06, x + q + 0.06, y, y + 2, 0.2, 'ehIvory'); }); [0, 0.65, 1.3, 2].forEach(function (q) { V.slab(k, x - 2, x + 2, y + q - 0.04, y + q + 0.04, 0.19, 'ehIvory'); }); }); if (i < 7) { [-1, 0, 1].forEach(function (q) { V.slab(k, x + q - 0.06, x + q + 0.06, 1.4, 3.7, 0.22, 'ehIvory'); }); [1.4, 2.5, 3.7].forEach(function (y) { V.slab(k, x - 1, x + 1, y - 0.05, y + 0.05, 0.22, 'ehIvory'); }); } } V.slab(k, w - 2.13, w - 2.07, 0.1, 3.4, 0.2, 'esDark'); E.flag(k, w - 5, 6.6, 0.2, 3.4, 'us'); }
    k.at();
  }
  M.es32e209 = { shell: function (k) { school(k, false); }, detail: function (k) { school(k, true); } };

  // ------------------------------------------------------------------ the Estonian House (the Civic Club of 1899), 243 East 34th: pale stone, three arches, a bowed first floor under a balustrade, a green copper mansard with a tall dormer
  function estonian(k, near) {
    at(k, 's', 1379.7, 862); var w = 3.5, i, y, st = 'ehPale', P, B = [[-1.75, 0], [-1.35, 0.55], [-0.7, 0.85], [0, 0.95], [0.7, 0.85], [1.35, 0.55], [1.75, 0]];
    if (!near) {
      k.box(0, -14, 7, 28, 0, 13.6, st, { plain: true, top: 'gravel' }); for (i = 0; i < 6; i++) k.quad([B[i][0], 4.6, B[i][1]], [B[i + 1][0], 4.6, B[i + 1][1]], [B[i + 1][0], 9.2, B[i + 1][1]], [B[i][0], 9.2, B[i][1]], st, P0); k.poly(B.map(function (p) { return [p[0], 9.2, p[1]]; }), st, { n: [0, 1, 0] }); k.poly(B.map(function (p) { return [p[0], 4.6, p[1]]; }).reverse(), st, { n: [0, -1, 0] });
      V.slab(k, -w, w, 4.25, 4.6, 0.4, st, U); V.slab(k, -w, w, 9, 9.25, 0.35, st, U); V.slab(k, -w, w, 13.2, 13.7, 0.85, st, U);
      k.quad([-w, 13.7, 0.1], [w, 13.7, 0.1], [w, 16.9, -1.1], [-w, 16.9, -1.1], 'ehCopper', P0); k.box(0, -5.6, 7, 9, 13.6, 16.9, 'ehCopper', { plain: true, top: 'ehCopper' }); [-1, 1].forEach(function (s) { V.slab(k, s * 3.3 - 0.2, s * 3.3 + 0.2, 13.7, 17.4, 0.3, st, { z0: -9 }); V.disc(k, s * 2.15, 14.9, 0.45, -0.22, 'esDark', 14); });
      V.slab(k, -1, 1, 13.7, 16.5, 0.35, st, { z0: -1.5 }); rect(k, -0.6, 0.6, 14, 15.9, 0.38, 'vSash', true); half(k, 0, 16.5, 2, 0.36, st); V.solid(k, -w, w, -28, 0, 0, 16);
    }
    hole(k, near, -2.25, 0.75, 1.15, 2.4, { round: 1, d: 'ehBlue', t: st }); [0, 2.25].forEach(function (x) { hole(k, near, x, 1.2, x ? 1 : 1.3, 1.9, { round: 1, t: st }); }); [-2.6, 2.6].forEach(function (x) { hole(k, near, x, 5.3, 1, 2.5, { t: st }); }); hole(k, near, 0, 5.3, 1.35, 2.5, { z: 0.93, g: 'vSash' }); [-2.4, 0, 2.4].forEach(function (x) { hole(k, near, x, 10.1, 1.05, 2.2, { t: st }); });
    if (near) {
      for (y = 0.5; y < 4.2; y += 0.62) [[-3.5, -2.95], [-1.55, -0.8], [0.8, 1.6], [2.9, 3.5]].forEach(function (q) { V.slab(k, q[0], q[1], y, y + 0.54, 0.09, st, U); }); for (i = 0; i < 7; i++) { var a = i / 6 * 6, j = Math.min(5, Math.floor(a)); k.lathe(B[i][0], B[i][1] - 0.05, [[0.08, 9.25], [0.12, 9.5], [0.06, 9.85]], 6, st); } for (i = 0; i < 6; i++) k.tube([[B[i][0], 9.93, B[i][1] - 0.05], [B[i + 1][0], 9.93, B[i + 1][1] - 0.05]], 0.1, 4, st); [-3.3, -2.9, -2.5, -2.1, 2.1, 2.5, 2.9, 3.3].forEach(function (x) { k.lathe(x, 0.25, [[0.08, 9.25], [0.12, 9.5], [0.06, 9.85]], 6, st); }); V.slab(k, -w, -1.75, 9.85, 10, 0.36, st, { z0: 0.14, under: true }); V.slab(k, 1.75, w, 9.85, 10, 0.36, st, { z0: 0.14, under: true });
      for (i = 0; i < 15; i++) V.slab(k, -3.35 + i * 0.46, -3.13 + i * 0.46, 12.7, 13.2, 0.55, st, { under: true, top: false }); V.text(k, 'CIVIC CLUB', 0, 8.35, 0.3, 0.97, 'esBronze', { w: 0.9 }); V.text(k, '243', -2.25, 3.3, 0.24, 0.08, 'vGold', {}); V.slab(k, -0.8, 0.8, 4.95, 5.25, 1.35, 'vIvy1', { z0: 0.98 }); V.rails(k, -0.85, 0.85, 1.38, 4.7, 0.6, {}); for (i = 0; i < 4; i++) V.slab(k, -3.2, -1.3, 0, 0.75 - i * 0.18, 0.7 + i * 0.32, st); V.rails(k, -1, w, 1.5, 0.12, 1, {});
      E.flag(k, -2.2, 6, 0.3, 2.6, 'us'); E.flag(k, 2.2, 6, 0.3, 2.6, ['esBlue', 'esDark', 'esWhite']);
    } k.at();
  }
  var H = L.by.e34_243; if (H) { H.shell = function (k) { estonian(k, false); }; H.detail = function (k) { estonian(k, true); }; }
})();
