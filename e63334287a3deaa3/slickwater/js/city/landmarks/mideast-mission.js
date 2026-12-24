/*
 * The American mission to the United Nations, First Avenue at 45th Street (2011): a pale tower of cast concrete with no window up to its eighth floor, a slot in its
 * east side with a round bay of steel shingles in it that comes out over the roof, folded walls of grey stone round its foot,
 * and at the corner a bowed hall of glass behind a long steel roof with the name on it and one thick column.
 * Outline and heights are from the City's laser scan of 2017 (tools/photos/scan.py); rows, spacing and size of the windows, joints, the slope of the stone and what
 * it is all made of from an open street photo, measured from the spot where it was taken (credits/mideast.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, P0 = { plain: true };
  S('umC', { kind: 1, bay: 3.17, fh: 4.125, w: 1.24, h: 1.68, sill: 1.24, n: 1, dep: 0.24, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#bcbaae', mu: '#8d9296', gl: '#b4c8da', f0: 0.2, jw: 1.585, jh: 2.0625, cast: 2, bl: 0.12, lit: 0.6, rough: 0.86, grit: 0.45, e: 0 }); S('umP', { kind: 0 }, 'umC');
  S('umTop', { fh: 8.25, w: 2.2, h: 3.8, sill: 3.1, px: 4, py: 4, fr: 0.05 }, 'umC'); S('umSlit', { bay: 1.1, w: 0.46, h: 0.5, sill: 0.56 }, 'umC');
  S('umBay', { kind: 1, bay: 1.05, fh: 4.125, w: 1, h: 0.92, sill: 1.6, n: 1, dep: 0.08, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#6f7883', mu: '#c8cccd', gl: '#8a969e', jw: 0.42, jh: 0.3, bl: 0.2, metal: 0, rough: 0.8, grit: 0.35, e: 0 }); S('umShin', { kind: 0 }, 'umBay'); S('umSteel', { jw: 0, jh: 0, wall: '#75808d', metal: 0, rough: 0.7 }, 'umShin');
  S('umStone', { kind: 0, tex: 'stone', wall: '#878c94', jw: 2.9, jh: 1.45, rough: 0.72, grit: 1, e: 0 }); S('umEdge', { kind: 0, tex: 'stucco', wall: '#b3bab8', rough: 0.6, grit: 0.3, e: 0 }); S('umRoof', { kind: 0, tex: 'tar', wall: '#8d8b84', rough: 0.9, e: 0 });
  S('umGlass', { kind: 1, bay: 1.3, fh: 5.2, w: 1.24, h: 5, sill: 0.08, n: 1, dep: 0.06, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#5b6266', mu: '#6c7478', gl: '#cfdbe0', bl: 0, lit: 4, metal: 0.4, rough: 0.35, grit: 0.1, e: 0 }); S('umWords', { kind: 0, tex: 'stucco', wall: '#d9dad6', metal: 0.4, rough: 0.35, grit: 0.1, e: 0 });
  var CX = 1616.6, CZ = 21, RR = 7.6, RAD = Math.PI / 180, bay = [60, 52, 44, 36, 28.3].reduce(function (a, d) { a.push(CX + Math.sin(d * RAD) * RR, CZ + Math.cos(d * RAD) * RR); return a; }, []);
  // clockwise from the north-west corner. Its sides: 0 north, 1 the avenue, 3 to 6 the round bay, 7 the narrow slab beside it, 9 the last one with its slits
  var T = [1601.5, 9.6, 1628.3, 9.6, 1628.3, 24.8].concat(bay, [1620.2, 31.2, 1610.4, 31.2, 1610.4, 32.3, 1603.3, 32.3, 1603.3, 24.8, 1601.2, 24.8, 1600.3, 22, 1599.6, 19, 1599.5, 16, 1600.1, 12.8]);
  // the hall at the corner: outlines of its two floors, and of the steel roof between them
  var LOW = [1620, 9.6, 1620, 3.4, 1625, 3.7, 1628.6, 4.7, 1630.9, 6.8, 1632, 10, 1632.4, 15.5, 1632, 21, 1628.3, 21, 1628.3, 9.6], HIGH = [1620, 9.6, 1620, 2.2, 1626, 2.5, 1630, 3.7, 1632.5, 6, 1633.8, 10, 1634.2, 15.5, 1633.6, 21, 1628.3, 21, 1628.3, 9.6], ROOF = [1631, 3.2, 1637.9, 3.2, 1637.9, 22.4, 1634.65, 22.4, 1634.65, 21, 1631, 21];
  S('umBand', { kind: 0, tex: 'stucco', wall: '#aeb6bb', metal: 0.3, rough: 0.45, grit: 0.15, e: 0 }); S('umBlue', { wall: '#93a7b5' }, 'umBand'); S('umDark', { wall: '#4a5157' }, 'umBand');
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
      k.face(1634.6, 31.2, 1634.6, 21, 0, [0, 0, 10.2, 0, 10.2, 10.4, 0, 7.9], null, 'umStone'); k.face(1634.6, 21, 1628.3, 21, 0, [0, 0, 6.3, 0, 6.3, 10.6, 0, 10.4], null, 'umStone'); k.face(1620, 2.3, 1608.5, 1.7, 0, [0, 0, 11.52, 0, 11.52, 8.7, 0, 8.5], null, 'umStone'); k.face(1620.2, 31.2, 1634.6, 31.2, 0, [0, 0, 14.4, 0, 14.4, 7.9, 0, 9.6], null, 'umStone'); k.face(1608.5, 1.7, 1608.5, 9.6, 5.7, [0, 0, 7.9, 0, 7.9, 3.4, 0, 3], null, 'umStone');
      var A = [1634.6, 7.9, 31.2], B = [1634.6, 10.4, 21], C = [1628.3, 10.6, 21], F = [1608.5, 8.7, 1.7], N = [1620, 8.5, 2.3], n = [1620, 9.1, 9.6], b = [1628.3, 11.4, 24.8], c = [1608.5, 9.1, 9.6], d = [1620.2, 9.6, 31.2], e = [1623.2, 10.6, 24.8], f = [1620.2, 10, 27.7];
      [[A, B, b], [B, C, b], [N, F, c], [N, c, n], [A, b, e], [A, e, f], [A, f, d]].forEach(function (q) { up(k, q, 'umRoof'); });
      // the hall of glass: the upper floor bows out over the lower one, the roof of blue-grey metal
      k.prism(HIGH, 5.4, 10.6, 'umGlass', { fl: 1 }); k.prism(LOW, 0, 5.4, 'umGlass', { fl: 1 }); k.cap(HIGH, 5.4, 'umSteel', { down: true }); k.prism(HIGH, 10.6, 11.3, 'umBand', P0); k.cap(HIGH, 11.3, 'umBlue');
      var W = [1597, 1.8, 1608.5, 1.8, 1608.5, 9.6, 1600.6, 9.6, 1599.6, 13, 1599.6, 24.8, 1597, 24.8]; k.prism(W, 0, 5.7, 'umStone', P0); k.cap(W, 5.7, 'umRoof');
      k.solid(1614.9, 17.2, 13.4, 7.6, 0, 111.5); k.solid(1614.6, 26, 5.6, 5.2, 0, 111.5); k.solid(1606.8, 28.5, 3.5, 3.8, 0, 111.5); k.solid(1614.2, 5.7, 5.8, 4, 0, 8.4); k.solid(1625.8, 6.6, 6, 3, 0, 11); k.solid(1630, 14.8, 2.1, 6.2, 0, 11); k.solid(1631.4, 26, 3.2, 5.1, 0, 9.6); k.solid(1627.4, 28, 7.2, 3.2, 0, 8.6); k.solid(1602.8, 5.7, 5.8, 3.9, 0, 5.7); k.solid(1598.4, 17, 1.4, 7.8, 0, 5.7);
    },
    detail: function (k) {
      // the steel roof over the sidewalk with the name on its edge, lamps in it, the thick column; a drum of white panels by the doors
      k.prism(ROOF, 4.55, 5.5, 'umBand', P0); k.cap(ROOF, 5.5, 'umBand'); k.cap(ROOF, 4.55, 'umBand', { down: true }); k.lathe(1634.9, 4.7, [[0.52, 0], [0.52, 11.3]], 20, 'umSteel'); k.solid(1634.9, 4.7, 0.5, 0.5, 0, 11.3);
      for (var i = 0; i < 6; i++) k.poly([[1635.6, 4.53, 5.6 + i * 3], [1636.2, 4.53, 5.6 + i * 3], [1636.2, 4.53, 6.2 + i * 3], [1635.6, 4.53, 6.2 + i * 3]], 'glow', { n: [0, -1, 0] });
      k.lathe(1632.3, 8.6, [[1.45, 0], [1.45, 3.3], [0, 3.3]], 18, 'umBand'); k.solid(1632.3, 8.6, 1.3, 1.3, 0, 3.3); E.front(k, 'e', 1632.42, 15.2); [-1.15, 1.15].forEach(function (x) { E.doors(k, x, 2, 2.7, 'glassDoor', 0.12); k.box(x, 0.1, 2.2, 0.16, 2.7, 2.85, 'umDark', { plain: true }); });
      k.at(); for (i = 0; i < 12; i++) { k.lathe(1640.2, 3.6 + i * 2.3, [[0.16, 0], [0.16, 0.98], [0.1, 1.04], [0, 1.05]], 12, 'chrome'); k.solid(1640.2, 3.6 + i * 2.3, 0.16, 0.16, 0, 1.05); }
      k.tube([[1620.2, 9.62, 31.22], [1634.62, 7.92, 31.22], [1634.62, 10.42, 20.98], [1628.3, 10.62, 20.98]], 0.07, 4, 'umEdge'); k.tube([[1620, 8.52, 2.28], [1608.5, 8.72, 1.68]], 0.07, 4, 'umEdge');
      E.front(k, 'e', 1637.9, 12.8); V.text(k, 'UNITED STATES MISSION TO THE UNITED NATIONS', 0, 4.84, 0.4, 0.03, 'umDark', { w: 1.1 }); E.front(k, 'e', 1634.2, 6); E.flag(k, 0, 7.4, 0.05, 5, 'us'); k.at();
    }
  });
})();
