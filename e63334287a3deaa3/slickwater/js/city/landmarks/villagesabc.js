// Alphabet City, the three places on Avenues B and C everyone there gives directions by, made as houses of their own (villagehouse.js): outlines and heights from the City's records;
// the fronts from general knowledge, without a photograph. The cafe, the bar and the mural are ours, the museum keeps its name.
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages;
  var S = function (n, c) { L.style(n, { kind: 0, tex: 'stucco', wall: c, rough: 0.92, grit: 0.3 }); }; S('abInk', '#23262b'); S('abSun', '#d29a3a'); S('abRose', '#b8483f'); S('abSea', '#2f7f8a'); S('abSand', '#d8c39c'); S('abPlum', '#5d3d66');

  // the poets' cafe, East 3rd Street between B and C: four floors of brick, the street floor painted black, a microphone in a painted sun beside the door
  V.houses('abcPoets', [2232.4, 3347.6, 2239.7, 3347.6, 2239.9, 3323.4, 2232.6, 3323.3], 17.4, { a: [2239.9, 3323.4], b: [2232.6, 3323.3], n: 3, st: 4, c: 'red', t: 'ten', bh: 0, door: 2, esc: true, tr: 'black' }, { cut: [[2236.2, 3335.5, 1]], near: 95, detail: [function (k) {
    var len = V.front(k, [2239.9, 3323.4], [2232.6, 3323.3]), i, x = 2.35, y = 2.0, z = 0.33; V.slab(k, 0.02, len - 0.02, 0, 3.75, 0.3, 'abInk'); k.quad([0.3, 0.45, z - 0.02], [4.4, 0.45, z - 0.02], [4.4, 3.0, z - 0.02], [0.3, 3.0, z - 0.02], 'abSea');
    for (i = 0; i < 15; i++) { var a = Math.PI * i / 14, c = Math.cos(a), s = Math.sin(a); V.stroke(k, x + c * 0.8, 1.35 + s * 0.8, x + c * (i % 2 ? 1.75 : 1.45), 1.35 + s * (i % 2 ? 1.6 : 1.35), 0.14, z, i % 2 ? 'abRose' : 'abSun'); }
    V.disc(k, x, 1.35, 0.74, z + 0.005, 'abSun', 24); V.stroke(k, x, 0.5, x, 1.3, 0.09, z + 0.01, 'abInk'); V.stroke(k, x - 0.35, 0.5, x + 0.35, 0.5, 0.09, z + 0.01, 'abInk'); V.disc(k, x, 1.58, 0.24, z + 0.012, 'abInk', 16); [-0.1, 0, 0.1].forEach(function (d) { V.stroke(k, x - 0.2, 1.58 + d, x + 0.2, 1.58 + d, 0.025, z + 0.02, 'abSand'); });
    k.quad([5.0, 0.15, z], [6.6, 0.15, z], [6.6, 2.6, z], [5.0, 2.6, z], 'vRed'); V.stroke(k, 5.8, 0.2, 5.8, 2.55, 0.05, z + 0.01, 'abInk'); V.slab(k, 4.75, 6.85, 2.7, 2.85, 1.0, 'vIron', { under: true }); V.text(k, 'POETS CAFE', len / 2, 3.17, 0.42, z, 'abSand', { w: 1.5 }); V.text(k, 'TONIGHT', 0.95, 2.62, 0.2, z, 'abSand', {}); } ] });

  // the squat that became a museum, Avenue C between 9th and 10th: five floors of old brick, fire stairs, a painted shutter, bicycles on the front
  V.houses('abcSquat', [2283.7, 2832.9, 2305, 2832.9, 2305.4, 2826, 2283.7, 2825.9], 20.4, { a: [2305, 2832.9], b: [2305.4, 2826], n: 3, st: 5, c: 'deep', t: 'ten', bh: 0, door: 2, esc: true, tr: 'black', shop: { c: 'black', name: 'MUSEUM', half: 0.68 } }, { cut: [[2298.2, 2829, 1]], near: 95, detail: [function (k) {
    var len = V.front(k, [2305, 2832.9], [2305.4, 2826]), i, x; V.text(k, 'RECLAIMED URBAN SPACE', len * 0.34, 3.98, 0.2, 0.2, 'abSand', { w: 1.2 });
    [[1.3, 'abRose'], [3.1, 'abSea']].forEach(function (b, n) { x = b[0]; var y = 0.5, z = 0.75; [-0.5, 0.5].forEach(function (d) { for (var j = 0; j < 14; j++) { var e = j * Math.PI / 7, g = e + Math.PI / 7; V.stroke(k, x + d + Math.cos(e) * 0.33, y + Math.sin(e) * 0.33, x + d + Math.cos(g) * 0.33, y + Math.sin(g) * 0.33, 0.04, z, 'vIron'); } }); V.stroke(k, x - 0.5, y, x - 0.15, y + 0.5, 0.04, z, b[1]); V.stroke(k, x - 0.15, y + 0.5, x + 0.38, y + 0.5, 0.04, z, b[1]); V.stroke(k, x - 0.05, y - 0.02, x - 0.18, y + 0.62, 0.04, z, b[1]); V.stroke(k, x - 0.05, y - 0.02, x + 0.38, y + 0.5, 0.04, z, b[1]); V.stroke(k, x - 0.5, y, x - 0.05, y - 0.02, 0.04, z, b[1]); V.stroke(k, x + 0.5, y, x + 0.34, y + 0.66, 0.04, z, b[1]); V.stroke(k, x - 0.3, y + 0.63, x - 0.08, y + 0.63, 0.06, z, 'vIron'); V.stroke(k, x + 0.26, y + 0.67, x + 0.44, y + 0.67, 0.04, z, 'vIron'); });
    ['abSun', 'abPlum', 'abSea', 'abRose'].forEach(function (s, j) { V.slab(k, len * 0.68 + 0.12, len * 0.68 + 0.42, 0.4 + j * 0.62, 0.95 + j * 0.62, 0.06, s); }); } ] });

  // the corner bar at 7th Street and Avenue B, across from Tompkins Square: dark brick over a red front (after a photograph),  big windows round the corner, red neon, the name on an upright sign
  V.houses('abcBar', [2063.2, 3017.9, 2063.2, 3027.2, 2081.5, 3027.1, 2081.5, 3017.9], 18, [{ a: [2081.5, 3027.1], b: [2081.5, 3017.9], n: 4, st: 4, c: 'plum', t: 'ital', bh: 0, door: 0, esc: true, tr: 'black', shop: { c: 'red', name: 'SEVENTH & B', ink: 'abSand' } },
    { a: [2081.5, 3017.9], b: [2063.2, 3017.9], n: 7, st: 4, c: 'plum', t: 'ital', bh: 0, door: 0, side: true, tr: 'black' }], { cut: [[2069.3, 3021, 1]], near: 100, detail: [function (k) {
    var len = V.front(k, [2081.5, 3027.1], [2081.5, 3017.9]); V.text(k, 'BAR', len - 1.6, 2.2, 0.4, 0.12, 'neonRed', { neon: 0.025 }); V.text(k, 'COLD BEER', 1.9, 2.2, 0.24, 0.12, 'neonBlue', { neon: 0.02 }); V.slab(k, len - 0.5, len - 0.26, 5.2, 9.4, 1.25, 'abInk', { z0: 0.25, under: true }); V.blade2(k, len - 0.25, len - 0.51, 0.75, 5.35, 3.9, 'TAVERN', 'neonRed', true);
    // the same front round the corner on 7th Street
    V.front(k, [2081.5, 3017.9], [2063.2, 3017.9]); V.slab(k, 0, 9.2, 0, 3.7, 0.2, 'vRed'); V.slab(k, 0, 9.2, 3.55, 3.75, 0.42, 'vRed', { under: true }); for (var i = 0; i < 4; i++) { var x = 0.3 + i * 2.2; k.quad([x, 0.85, 0.22], [x + 1.95, 0.85, 0.22], [x + 1.95, 2.85, 0.22], [x, 2.85, 0.22], 'vPane'); V.slab(k, x, x + 1.95, 0.2, 0.7, 0.25, 'abInk'); }
    V.text(k, 'SEVENTH & B', 4.6, 3.02, 0.36, 0.22, 'abSand', {}); V.text(k, 'BAR', 1.3, 1.9, 0.4, 0.27, 'neonRed', { neon: 0.025 }); V.text(k, 'OPEN LATE', 7.8, 2.1, 0.24, 0.27, 'neonWarm', { neon: 0.02 }); }] });
})();
