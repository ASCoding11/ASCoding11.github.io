/*
 * The East Side's third list: the east side of Fifth Avenue from 34th to 42nd Street, the south side of 14th, and what the second list left. A line each, read as eastsidetowers.js is (how: top of
 * eastside.js); outlines in eastsidedata3.js. By hand: the library at 40th with its green roof. Colours are from the State's photos from the air where a wall shows; see credits/eastside.md.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, D = RP.EastData, P0 = { plain: true }, PU = { plain: true, under: true };
  Object.assign(RP.EastTanks, { enX415: '641.8,595.1,64,2.7' });
  // the circulating library: the store of 1914, five high floors in pale stone; what stood on its roof in the scan of 2017 has gone, the green roof of 2021 is below
  D.enX453 = { c: [628.4, 430.8], f: 6, y: 1914, a: '455 5 Avenue', t: [[0, 30, [598.7, 409.1, 652.7, 409.1, 652.7, 469.9, 645.1, 469.9, 645.1, 444.1, 598.7, 444.1]]], s: [['n', 625.7, 409.1, 54, -1, 0, 0], ['w', 598.7, 426.6, 35, -1, 0, 0], ['s', 649, 469.9, 7.8, -1, 0, 0]] };
  O.towers({
    enX501: 'l terra V | Show 6 | beaux', enX487: 'b #4c4640 #3a3835 | Black 6 |', enX479: 'l lime W | Show 6 | beaux', enX473: 'l lime V | Show 6 | beaux', en41e8: 'l lime S | Show 5 | beaux', en40e13: 'l ash S | Iron 5 | beaux',
    enX461: 'd #cdc8bc #5f6f76 | Arch 11 | office copper=9', en40e3: 'k cream D | Lime 6 |', enX453: 'l lime V | Show 6.5 | beaux', enX445: 'b #4a4f4f #343a3c | Gran 6 | flats', enLexington331: 'k red SDS | Rust 4.6 | crown=.8 belt=1',
    enX437: 'l cream S | Show 5.4 | beaux', en39e322: 'k red DSD | Rust 4.6 | crown=.8 belt=1', enX435: 'l terra S | Show 5.4 | beaux', enX433: 'l ash W | Iron 5 | plain', en38e24: 'k buff S | Lime 5 | crown=.8 belt=1',
    enX415: 'l lime W | Show 6 | beaux', en37e13: 'l lime S | Show 5 | beaux', enX411: 'l cream V | Show 6 | beaux', enX391: 'l terra S | Show 5.4 | beaux', enX389: 'l tan V | Show 6 | round', en707z700: 'k buff S | Lime 5 | crown=.8 belt=2,-2 f=12',
    enX385: 'l lime V | Show 5.4 | beaux', enSecond655: 'k red S | Rust 4.6 | f=8', en35e1: 'k salmon W | Lime 8 | fresh flats', enX373: 'l lime S | Show 5.4 | beaux', en35e150: 'k cream SDS | Lime 5 | crown=.8 belt=1,-2', enFirst: 'k #978a7c P | Rust 1 | blank bare noshops f=6',
    en644z1332: 'k red SDS | Lime 5 | crown=1 belt=2,-2 f=16', en1240z2481: 'g #8c999f #6d7a80 #cdd9de | Glass 6 | flats f=20', en747z2487: 'k pale DND | Glass 6 | fresh f=16', en1066z2488: 'g #7e8f98 #6a7b84 #c4d6de #b9c3c7 | Glass 7 | office f=21',
    en1475z2490: 'k white WSW | Gran 4.6 | f=14', en1124z2497: 'k #a98a6c WS | Lime 7 | fresh f=19', en1029z2501: 'k salmon DS | Lime 7 | fresh f=18'
  });
  S('esHat', { kind: 0, tex: 'stucco', wall: '#86a89f', metal: 0.3, rough: 0.45, jw: 0.75, jh: 40, grit: 0.2 });
  O.more.enX453 = { shell: function (k) {
    k.at(); k.prism(L.wound([606.5, 415.8, 642.5, 415.4, 636.8, 439, 608, 439]), 30, 34.6, 'esPane'); k.prism(L.wound([604.6, 414, 645, 413.4, 638, 440.4, 606.6, 440.4]), 34.4, 35.1, 'esHat');
    k.loft([[[604.6, 35.1, 414], [645, 35.1, 413.4], [638, 35.1, 440.4], [606.6, 35.1, 440.4]], [[613.5, 46.8, 428], [633, 46.8, 428], [632, 46.8, 432.5], [614.2, 46.8, 432.5]]], 'esHat', { flat: true, close: true, flip: true });
  }, detail: function (k) {
    E.front(k, 'w', 598.7, 426.6); E.doors(k, 0, 5.2, 3, 'glassDoor', 0.16); V.slab(k, -8, 8, 4.7, 6.1, 0.24, 'esBronze', { under: true }); V.text(k, 'STAVROS NIARCHOS FOUNDATION LIBRARY', 0, 5.1, 0.62, 0.27, 'glowwhite', { w: 1 });
    k.at(); [[627.5, 411.4], [633, 411.6], [638.5, 411.4]].forEach(function (p) { k.box(p[0], p[1], 2.2, 1.6, 30, 30.9, 'esBronze', P0); k.box(p[0], p[1], 0.2, 0.2, 30.9, 32.6, 'esBronze', P0); k.box(p[0], p[1], 2.4, 2, 32.3, 34.4, 'esLeaf', PU); k.box(p[0] + 0.2, p[1], 1.6, 1.4, 34.4, 35.2, 'esLeaf', P0); });
  } };
})();
