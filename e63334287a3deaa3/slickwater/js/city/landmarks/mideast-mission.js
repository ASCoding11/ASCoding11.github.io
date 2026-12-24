/*
 * The American mission to the United Nations, First Avenue at 45th Street (2011): a pale tower of cast concrete with no window up to its eighth floor, a slot in its
 * east side with a round bay of steel shingles in it that comes out over the roof, and folded walls of grey stone round its foot.
 * Outline and heights are from the City's laser scan of 2017 (tools/photos/scan.py); rows, spacing and size of the windows, joints, the slope of the stone and what
 * it is all made of from an open street photo, measured from the spot where it was taken (credits/mideast.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, P0 = { plain: true };
  S('umC', { kind: 1, bay: 3.17, fh: 4.125, w: 1.24, h: 1.68, sill: 1.24, n: 1, dep: 0.24, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#b9b5a4', mu: '#8d9296', gl: '#b4c8da', f0: 0.2, jw: 1.585, jh: 2.0625, cast: 2, bl: 0.12, lit: 0.6, rough: 0.86, grit: 0.45, e: 0 }); S('umP', { kind: 0 }, 'umC');
  S('umTop', { fh: 8.25, w: 2.2, h: 3.8, sill: 3.1, px: 4, py: 4, fr: 0.05 }, 'umC'); S('umSlit', { bay: 1.1, w: 0.46, h: 0.5, sill: 0.56 }, 'umC');
  S('umBay', { kind: 1, bay: 1.05, fh: 4.125, w: 1, h: 0.92, sill: 1.6, n: 1, dep: 0.08, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#6f7883', mu: '#c8cccd', gl: '#8a969e', jw: 0.42, jh: 0.3, bl: 0.2, metal: 0, rough: 0.8, grit: 0.35, e: 0 }); S('umShin', { kind: 0 }, 'umBay'); S('umSteel', { jw: 0, jh: 0, wall: '#75808d', metal: 0, rough: 0.7 }, 'umShin');
  S('umStone', { kind: 0, tex: 'stone', wall: '#848e8d', jw: 2.9, jh: 1.45, rough: 0.72, grit: 1, e: 0 }); S('umEdge', { kind: 0, tex: 'stucco', wall: '#b3bab8', rough: 0.6, grit: 0.3, e: 0 }); S('umRoof', { kind: 0, tex: 'tar', wall: '#8d8b84', rough: 0.9, e: 0 });
  S('umGlass', { kind: 1, bay: 1.3, fh: 5.2, w: 1.24, h: 5, sill: 0.08, n: 1, dep: 0.06, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#5b6266', mu: '#6c7478', gl: '#cfdbe0', bl: 0, lit: 4, metal: 0.4, rough: 0.35, grit: 0.1, e: 0 }); S('umWords', { kind: 0, tex: 'stucco', wall: '#d9dad6', metal: 0.4, rough: 0.35, grit: 0.1, e: 0 });
  var CX = 1616.6, CZ = 21, RR = 7.6, RAD = Math.PI / 180, bay = [60, 52, 44, 36, 28.3].reduce(function (a, d) { a.push(CX + Math.sin(d * RAD) * RR, CZ + Math.cos(d * RAD) * RR); return a; }, []);
  // clockwise from the north-west corner. Its sides: 0 north, 1 the avenue, 3 to 6 the round bay, 7 the narrow slab beside it, 9 the last one with its slits
  var T = [1601.5, 9.6, 1628.3, 9.6, 1628.3, 24.8].concat(bay, [1620.2, 31.2, 1610.4, 31.2, 1610.4, 32.3, 1603.3, 32.3, 1603.3, 24.8, 1601.2, 24.8, 1600.3, 22, 1599.6, 19, 1599.5, 16, 1600.1, 12.8]);
  function up(k, P, s) { var a = 0, i, j; for (i = 0; i < P.length; i++) { j = (i + 1) % P.length; a += P[i][2] * P[j][0] - P[i][0] * P[j][2]; } k.poly(a > 0 ? P : P.slice().reverse(), s, P0); }
  L.add('usMission', {
    x: 1616, z: 21, near: 170, high: 60, local: true, cut: [[1616.9, 21, 3]],
    shell: function (k) {
      var round = function (i) { return i >= 3 && i <= 6; }, NO = { plain: true };
      // four windows a floor on the avenue, eight on 45th Street: fourteen rows from 33 m up, a row of tall ones at 96 m, nothing over them
      function side(st) { return function (i) { return round(i) ? { s: st === 'umC' ? 'umBay' : 'umSteel' } : i === 0 ? { n: 8, e: 0.72, u: -0.72 } : i === 1 ? { n: 4, e: 1.26, u: -1.26 } : i === 9 && st === 'umC' ? { s: 'umSlit', n: 1 } : i > 12 ? { n: 1 } : NO; }; }
      k.prism(T, 0, 33, 'umP', { each: function (i) { return round(i) ? { s: 'umShin' } : { u: i === 0 ? -0.72 : i === 1 ? -1.26 : 0 }; } }); k.prism(T, 33, 91.5, 'umC', { fl: 14, each: side('umC') }); k.prism(T, 91.5, 99.75, 'umTop', { fl: 1, each: side('umTop') });
      k.prism(T, 99.75, 111.8, 'umP', { each: function (i) { return round(i) ? { s: 'umSteel' } : { u: i === 0 ? -0.72 : i === 1 ? -1.26 : 0 }; } }); k.cap(T, 111.3, 'umRoof'); k.lathe(CX, CZ, [[RR, 111.3], [RR, 117], [RR - 0.5, 117.3], [0, 117.3]], 28, 'umSteel');
      // the stone round its foot, folded like paper: from 7.9 m at its south corner up to 11.4 and down again
      k.face(1634.6, 31.2, 1634.6, 2.9, 0, [0, 0, 28.3, 0, 28.3, 8.3, 14.2, 11.4, 0, 7.9], null, 'umStone'); k.face(1634.6, 2.9, 1608.5, 1.7, 0, [0, 0, 26.13, 0, 26.13, 8.7, 0, 8.3], null, 'umStone'); k.face(1620.2, 31.2, 1634.6, 31.2, 0, [0, 0, 14.4, 0, 14.4, 7.9, 0, 9.6], null, 'umStone'); k.face(1608.5, 1.7, 1608.5, 9.6, 5.7, [0, 0, 7.9, 0, 7.9, 3.4, 0, 3], null, 'umStone');
      var A = [1634.6, 7.9, 31.2], B = [1634.6, 11.4, 17], C = [1634.6, 8.3, 2.9], F = [1608.5, 8.7, 1.7], a = [1628.3, 11, 9.6], b = [1628.3, 11.4, 24.8], c = [1608.5, 9.1, 9.6], d = [1620.2, 9.6, 31.2], e = [1623.2, 10.6, 24.8], f = [1620.2, 10, 27.7];
      [[A, B, b], [B, a, b], [B, C, a], [C, F, c], [C, c, a], [A, b, e], [A, e, f], [A, f, d]].forEach(function (q) { up(k, q, 'umRoof'); });
      var W = [1597, 1.8, 1608.5, 1.8, 1608.5, 9.6, 1600.6, 9.6, 1599.6, 13, 1599.6, 24.8, 1597, 24.8]; k.prism(W, 0, 5.7, 'umStone', P0); k.cap(W, 5.7, 'umRoof');
      k.solid(1614.9, 17.2, 13.4, 7.6, 0, 111.5); k.solid(1614.6, 26, 5.6, 5.2, 0, 111.5); k.solid(1606.8, 28.5, 3.5, 3.8, 0, 111.5); k.solid(1621.6, 6.3, 13, 3.6, 0, 8.4); k.solid(1631.4, 17, 3.2, 14.1, 0, 9.6); k.solid(1627.4, 28, 7.2, 3.2, 0, 8.6); k.solid(1602.8, 5.7, 5.8, 3.9, 0, 5.7); k.solid(1598.4, 17, 1.4, 7.8, 0, 5.7);
    },
    detail: function (k) {
      // the way in on the avenue: a wedge of glass, the name beside it, the flag over it; the pale edge along the top of the stone
      var G = [1634.6, 9.7, 1637.6, 9.7, 1634.7, 23.4]; k.prism(G, 0, 5.3, 'umGlass', { fl: 1, sides: [0, 1] }); k.cap(G, 5.3, 'umSteel'); k.cornice(L.wound(G), 5.1, [[0, 0], [0.2, 0], [0.2, 0.35], [0, 0.35]], 'umSteel'); k.solid(1635.6, 14.5, 1, 4.6, 0, 5.3);
      k.tube([[1620.2, 9.62, 31.22], [1634.62, 7.92, 31.22], [1634.62, 11.42, 17], [1634.62, 8.32, 2.88], [1608.5, 8.72, 1.68]], 0.07, 4, 'umEdge');
      E.front(k, 'e', 1634.6, 27.2); V.text(k, 'UNITED STATES MISSION', 0, 3.2, 0.34, 0.03, 'umWords', { w: 1.1 }); V.text(k, 'TO THE UNITED NATIONS', 0, 2.6, 0.34, 0.03, 'umWords', { w: 1.1 }); E.front(k, 'e', 1634.6, 6.4); E.flag(k, 0, 6.2, 0.05, 6, 'us'); k.at();
    }
  });
})();
