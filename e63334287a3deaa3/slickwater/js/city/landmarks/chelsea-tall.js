/*
 * Three tall houses of the Seventies and the Twenties that were still the City's plain model: the dark glass tower on Madison Square's north-east side, the pale ribbed one at Park Avenue South and
 * 32nd Street, and the big loft block at Seventh Avenue and 24th Street. Outlines, setbacks and heights are the City's (measured by the laser scan of 2017), colour and bays from the government's
 * aerial photos (tools/photos/air.py), what stands at the pavement from general knowledge.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, V = RP.Villages;
  // ------------------------------------------------------------------ 41 Madison Avenue (Emery Roth & Sons, 1974): forty-two floors of bronze glass and dark metal, a lower wing towards 26th Street
  S('tmD', { kind: 1, bay: 1.55, fh: 3.95, w: 1.36, h: 2.5, sill: 0.75, n: 1, px: 1, py: 1, dep: 0.12, tex: 'stucco', wall: '#3b3833', mu: '#2b2926', gl: '#6d675c', f0: 0.2, bl: 0.2, lit: 1.2, e: 0, rough: 0.4, metal: 0.4, grit: 0.2 });
  S('tmP', { kind: 0, tex: 'stucco', wall: '#35322e', rough: 0.45, metal: 0.35, grit: 0.2 }); S('tmG', { kind: 1, bay: 6.2, fh: 8, w: 5.7, h: 7.2, sill: 0.2, n: 4, mw: 0.1, py: 2, dep: 0.4, lit: 2.6, bl: 0 }, 'tmD');
  V.bigStack('bronze41', { near: 170, x: 783, z: 1539.4, high: 165, T: [
    [0, 40.9, [755.9, 1549.9, 799.3, 1549.9, 812.3, 1549.8, 812.3, 1531, 799.3, 1531, 799.2, 1524.8, 763.4, 1524.8, 763.4, 1531, 755.9, 1531], [[0, 8, 'tmG', 1], [8, 40.9, 'tmD', 8]]],
    [40.9, 168, [755.9, 1549.9, 812.3, 1549.8, 812.3, 1531, 755.9, 1531], [[40.9, 160, 'tmD', 30], [160, 168, 'tmP']]],
    [168, 174.2, [773.4, 1533.1, 773.4, 1543.5, 806.9, 1543.5, 806.9, 1533.1], [[168, 174.2, 'tmP']]], [174.2, 179.2, [781.9, 1543.6, 781.9, 1549.6, 796.6, 1549.6, 796.6, 1543.6], [[168, 179.2, 'tmP']]]],
    bands: [[0, 7.6, 'tmP', 0.25], [0, 40.4, 'tmP', 0.2], [1, 160.2, 'tmP', 0.2], [1, 167.4, 'tmP', 0.25]],
    more: function (k) {
      V.bigShops(k, [755.9, 1531], [755.9, 1549.9], [null, '*', null], 7.4, 'tmP'); V.bigShops(k, [799.2, 1524.8], [763.4, 1524.8], ['FORK & FABLE TABLEWARE', null, null, 'SAUCER RESCUE', null], 7.4, 'tmP');
      [[[755.9, 1531], [755.9, 1549.9], 0, 160], [[812.3, 1549.8], [812.3, 1531], 8, 160], [[755.9, 1549.9], [812.3, 1549.8], 8, 160], [[812.3, 1531], [755.9, 1531], 41, 160]].forEach(function (f) { var l = V.front(k, f[0], f[1]), n = Math.round(l / 6.2), j; for (j = 0; j <= n; j++) { var x = Math.max(0.3, Math.min(l - 0.3, j * l / n)); V.slab(k, x - 0.3, x + 0.3, Math.max(8, f[2]), f[3], 0.3, 'tmP'); } k.at(); });
    } });
  // ------------------------------------------------------------------ 475 Park Avenue South (Shreve, Lamb & Harmon, 1969): narrow ribs of pale metal from the pavement to the roof, dark glass between
  S('trR', { kind: 1, bay: 1.62, fh: 3.62, w: 1.02, h: 2.5, sill: 0.7, n: 1, px: 1, py: 1, dep: 0.4, span: 1, tex: 'stucco', wall: '#a9b0b0', sp: '#5a6264', mu: '#4c5354', gl: '#5f6c70', bl: 0.3, lit: 1.1, e: 0, rough: 0.5, metal: 0.25, grit: 0.25 });
  S('trP', { kind: 0, tex: 'stucco', wall: '#b4baba', rough: 0.5, metal: 0.25, grit: 0.25 }); S('trG', { kind: 1, bay: 4.86, fh: 7.2, w: 4.3, h: 6.3, sill: 0.25, n: 3, mw: 0.1, py: 2, dep: 0.5, span: 0, lit: 2.6, bl: 0 }, 'trR');
  var a = [917.4, 1097.9, 933.4, 1098, 933.5, 1087.2, 939.8, 1087.3, 939.8, 1079, 942.2, 1076.9, 942.2, 1074.2], T0 = a.slice(0, 10).concat([958.4, 1079.1, 958.5, 1053.8, 919.6, 1053.6, 917.6, 1055.6]);
  V.bigStack('ribs475', { near: 170, x: 936.9, z: 1073.7, high: 110, T: [
    [0, 7.6, T0, [[0, 7.6, 'trG', 1]]], [7.6, 43.1, a.concat([958.4, 1074.2, 958.5, 1053.8, 919.6, 1053.6, 917.6, 1055.6]), [[7.6, 43.1, 'trR', 10]]],
    [43.1, 66.5, a.concat([958.4, 1074.2, 958.5, 1060, 917.6, 1060]), [[43.1, 66.5, 'trR', 6]]], [66.5, 115.7, [917.4, 1097.9, 933.4, 1098, 933.5, 1087.2, 939.8, 1087.3, 939.8, 1079, 942.2, 1076.9, 942.2, 1060, 917.6, 1060], [[66.5, 111, 'trR', 12], [111, 115.7, 'trP']]],
    [115.7, 119.5, [921.8, 1064.6, 921.8, 1095.1, 929.4, 1095.1, 929.4, 1084.5, 931.2, 1078.2, 931.2, 1064.6], [[115.7, 119.5, 'trP']]], [119.5, 123.5, [932.8, 1072.7, 932.8, 1078.2, 937.8, 1078.2, 937.8, 1072.7], [[115.7, 123.5, 'trP']]]],
    bands: [[0, 7.1, 'trP', 0.3], [1, 42.6, 'trP', 0.25], [2, 66, 'trP', 0.25], [3, 110.8, 'trP', 0.2], [3, 115.2, 'trP', 0.3]],
    more: function (k) { V.bigShops(k, [917.6, 1055.6], [917.4, 1097.9], ['RIB CITY', null, null, '*', null, null, 'THE LONG LUNCH', null, null], 6.9, 'trP'); V.bigShops(k, [958.5, 1053.8], [919.6, 1053.6], [null, 'PAPER JAM COPIES', null, null, null, null, null, null], 6.9, 'trP'); } });
  // ------------------------------------------------------------------ Seventh Avenue from 24th to 25th Street, west side: a 1920s loft block of pale brick, a white pier between every pair of windows, a two-storey crown; its middle wing stops at the thirteenth floor
  S('tlB', { kind: 1, bay: 6, fh: 3.95, w: 5.1, h: 2.5, sill: 0.8, n: 3, mw: 0.16, px: 1, py: 2, dep: 0.35, tex: 'brickbuff', wall: '#c3b590', mu: '#4c5148', bl: 0.35, lit: 1, e: 0.4 }); S('tlP', { kind: 0, tex: 'stone', wall: '#d6cdb6' }); S('tlQ', { kind: 0, tex: 'brickbuff', wall: '#c3b590' });
  S('tlG', { kind: 1, bay: 6, fh: 5.6, w: 5.2, h: 4.5, sill: 0.4, n: 3, mw: 0.12, px: 1, py: 1, dep: 0.4, tex: 'stone', wall: '#d6cdb6', mu: '#33383a', bl: 0, lit: 2.8 }); S('tlT', { kind: 5, fh: 8.6, h: 7.4, sill: 0.4, w: 4.9, py: 3, dep: 0.5 }, 'tlG'); S('tlN', { bay: 4.4, w: 1.6, n: 1, mw: 0 }, 'tlB');
  var E = [-17.4, 1658.6, -17.4, 1598.8, -93.4, 1598.9, -93.4, 1621.3, -65.5, 1621.3, -57, 1627.8], tall = [-41.7, 1658.7].concat(E, [-40.6, 1627.8, -40.6, 1638.3, -44.4, 1639.2, -44.4, 1650.2, -41.7, 1650.2]), mid = [-93.4, 1658.7, -41.7, 1658.7, -41.7, 1650.2, -44.4, 1650.2, -44.4, 1639.2, -40.6, 1638.3, -40.6, 1632.5, -93.4, 1632.5, -93.4, 1644.3, -85.3, 1644.2, -93.4, 1650.8];
  V.bigStack('seventhLofts', { near: 160, x: -54, z: 1628.2, high: 62, T: [
    [0, 5.6, [-93.4, 1658.7, -17.4, 1658.6, -17.4, 1598.8, -93.4, 1598.9], [[0, 5.6, 'tlG', 1]]],
    [5.6, 65.4, tall, [[5.6, 9.7, 'tlB', 1], [9.7, 56.6, 'tlB', 12], [56.6, 65.4, 'tlT', 1]]], [5.6, 49.6, mid, [[5.6, 9.7, 'tlB', 1], [9.7, 49.6, 'tlB', 10]]],
    [65.4, 70.5, [-33.3, 1639.2, -33.3, 1647.1, -31, 1647.1, -30.1, 1653.6, -23.3, 1653.6, -23.3, 1639.2], [[65.4, 70.5, 'tlN', 1]]], [65.4, 70.5, [-90, 1604, -90, 1619.5, -40, 1619.5, -40, 1604], [[65.4, 70.5, 'tlN', 1]]], [65.4, 73.4, [-31.1, 1606.3, -31.1, 1624.2, -23.3, 1624.2, -23.3, 1606.3], [[65.4, 73.4, 'tlQ']]], [70.5, 77.6, [-92.6, 1612.2, -92.6, 1621.2, -82.1, 1621.2, -82.1, 1612.2], [[65.4, 77.6, 'tlQ']]]],
    pick: function (s, nx, nz, n, l, i) { return (i === 1 || i === 2) && (nx < -0.9 || n < 12) && s !== 'tlG' ? 'tlQ' : null; },
    bands: [[0, 5.2, 'tlP', 0.35], [1, 9.4, 'tlP', 0.35], [2, 9.4, 'tlP', 0.35], [1, 56.2, 'tlP', 0.5], [2, 48.9, 'tlP', 0.4]], crowns: [[1, 64.5, 'tlP', 1]], roof: function (k) { D.tank(k, -66, 1645, 49.6, 2.6); D.tank(k, -60, 1611, 70.5, 2.4); },
    more: function (k) {
      V.bigShops(k, [-17.4, 1658.6], [-17.4, 1598.8], ['DRESS REHEARSAL', null, 'BAGEL OF RIGHTS', null, '*', null, 'FUR REAL VINTAGE', null, 'THREAD COUNT', null], 5.2, 'tlP'); V.bigShops(k, [-93.4, 1658.7], [-17.4, 1658.6], [null, null, 'FREIGHT EXPECTATIONS', null, null, '*', null, null, 'LUNCH BY THE POUND', null, null, null, 'DRESS REHEARSAL'], 5.2, 'tlP');
      [[[-17.4, 1658.6], [-17.4, 1598.8], 65], [[-41.7, 1658.7], [-17.4, 1658.6], 65], [[-93.4, 1658.7], [-41.7, 1658.7], 49], [[-17.4, 1598.8], [-93.4, 1598.9], 65]].forEach(function (f) { var l = V.front(k, f[0], f[1]), n = Math.round(l / 6), j; for (j = 0; j <= n; j++) { var x = Math.max(0.42, Math.min(l - 0.42, j * l / n)); V.slab(k, x - 0.42, x + 0.42, 9.9, f[2] > 60 ? 56 : f[2] - 0.6, 0.3, 'tlP'); if (f[2] > 60) V.slab(k, x - 0.42, x + 0.42, 56.8, 64.4, 0.34, 'tlP'); } k.at(); });
    } });
})();
