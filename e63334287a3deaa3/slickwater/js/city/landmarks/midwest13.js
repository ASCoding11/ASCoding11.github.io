/*
 * Houses that the City's 3D file lacks and that still stand (tools/landmarks/chelsea-holes.py finds them in the laser scan, the newest flight says whether they are still there): nearly the whole
 * block front on Eleventh Avenue from 45th to 46th Street with the old loft behind it, a workshop on 37th Street, a small house in a yard on 53rd. By hand, in the form of villageblocksdata.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI, P0 = { plain: true };
  function R(x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; }   // sides: 0 uptown, 1 east, 2 downtown, 3 west
  V.CHLOFTS.push(
    [['616 West 46', -1194.9, -61.4, R(-1207, -77.3, -1182.8, -45.5), 25.2, 'red', 'round', 6, [0], [[29, R(-1207, -77.3, -1182.8, -68.5)], [32.6, R(-1207, -77.3, -1202.5, -70)], [32.6, R(-1187.3, -77.3, -1182.8, -70)]]]],
    [['550 West 37', -1041.8, 660.7, R(-1054, 645, -1029.6, 676.6), 8, 'buff', 'plain', 2, [0], []]]
  );
  V.BLOCKS.push(
    [['606 West 46', -1151.2, -70.3, R(-1157.5, -77, -1145.1, -63.6), 9.8, 'tan', 'gar', 3, [0], [], 1925, 0],
      ['623 11 Av', -1129.5, -73.3, R(-1145, -77, -1114, -69.6), 7.2, 'white', 'shop', 2, [0, 1], [], 1920, 0],
      ['617 11 Av', -1129, -57.8, R(-1143.9, -69.5, -1114, -46), 11.2, 'deep', 'gar', 3, [1], [], 1920, 0],
      ['606 West 46 rear', -1151.3, -55.2, R(-1157.5, -63.5, -1145.2, -47.1), 5.2, 'grey', 'gar', 1, [], [], 1925, 0]],
    [['613 11 Av', -1129.7, -38.2, R(-1136.9, -45.9, -1114, -31.1), 5.1, 'white', 'gar', 1, [1], [], 1920, 0],
      ['607 West 45', -1158, -30.8, R(-1162.4, -46.9, -1153.4, -15.2), 6.3, 'red', 'gar', 1, [2], [], 1920, 0],
      ['603 West 45', -1141.2, -27, R(-1145.5, -38.9, -1137.1, -15.2), 17.8, 'orange', 'flat', 5, [2], [], 1900, 1],
      ['601 West 45', -1125.5, -23, R(-1137, -31, -1114, -15.2), 9.6, 'grey', 'shop', 2, [1, 2], [[12.4, R(-1121, -19.5, -1114, -15.2)]], 1900, 4]],
    [['342 West 53 rear', -424, -622.5, R(-429.8, -628.8, -418.2, -616.2), 11.2, 'red', 'flat', 3, [], [], 1900, 0]]
  );

  if (V.split) V.split(V.CHLOFTS, 'lofts');   // the lower wings that tools/landmarks/westshapes.py measured (villagecolours.js has done it for the lists before ours)

  // ------------------------------------------------------------------ the two billboards in a V on the roof of 617 Eleventh Avenue, one for each way the traffic comes
  S('bbSteel', { kind: 0, tex: 'stucco', wall: '#3a3d3e', rough: 0.6, metal: 0.4 }); S('bbBlue', { kind: 0, tex: 'stucco', wall: '#1d4f63', rough: 0.5, grit: 0.15 }); S('bbSun', { kind: 0, tex: 'stucco', wall: '#d59a3a', rough: 0.5, grit: 0.15 }); S('bbCream', { kind: 0, tex: 'stucco', wall: '#d9d0b8', rough: 0.5, grit: 0.15 });
  L.add('billboards617', { local: true, x: -1123.5, z: -57.5, near: 120, high: 20, cut: [],
    shell: function (k) {
      [[-1131, -67, -1115.6, -64.4, 1, 'bbBlue'], [-1130, -47.6, -1115.6, -52.6, -1, 'bbSun']].forEach(function (b) {
        var w = Math.hypot(b[2] - b[0], b[3] - b[1]), x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2, a = Math.atan2(b[2] - b[0], b[3] - b[1]) - PI / 2, i, u; k.at(x, z, b[4] > 0 ? a + PI : a);
        k.box(0, 0, w, 0.35, 13, 18.4, b[5], { plain: true, under: true }); k.box(0, 0.45, w, 0.9, 12.7, 12.85, 'bbSteel', { plain: true, under: true });
        for (i = 0; i < 4; i++) { u = -w / 2 + 1 + i * (w - 2) / 3; k.box(u, -0.4, 0.25, 0.3, 11.2, 18.2, 'bbSteel', P0); k.tube([[u, 17, -0.5], [u, 11.2, -3.2]], 0.1, 4, 'bbSteel'); }
        k.at();
      });
    },
    detail: function (k) {
      [[-1131, -67, -1115.6, -64.4, 1, 'STORE IT HIGH', 'WEST SIDE LOCKERS', 'bbCream', 'bbSun'], [-1130, -47.6, -1115.6, -52.6, -1, 'SAIL AT NOON', 'HARBOR FERRIES', 'bbBlue', 'bbCream']].forEach(function (b) {
        var w = Math.hypot(b[2] - b[0], b[3] - b[1]), a = Math.atan2(b[2] - b[0], b[3] - b[1]) - PI / 2, i; k.at((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[4] > 0 ? a + PI : a);
        k.letters(b[5], 0, 15.7, 0.2, 1.15, b[7], { r: 0.5 }); k.letters(b[6], 0, 13.9, 0.2, 0.8, b[8], { r: 0.5 });
        for (i = 0; i < 4; i++) { k.tube([[-w / 2 + 2 + i * (w - 4) / 3, 12.8, 0.8], [-w / 2 + 2 + i * (w - 4) / 3, 12.6, 1.9]], 0.04, 4, 'bbSteel'); k.box(-w / 2 + 2 + i * (w - 4) / 3, 1.9, 0.6, 0.25, 12.6, 12.85, 'bbSteel', { plain: true, under: true }); }
        k.at();
      });
    } });
})();
