/*
 * What photographs of the same address show (tools/photos/byaddress.py), laid over the lists of downtown's old commercial blocks before downtownlofts.js draws them: the lists
 * come from the landmark commission's and the City's records, which often don't know a wall's colour, its arches or its storeys.
 *   'address in the list': { k kind (h house, i iron, b brick, s stone), t look, c colour (a name of downtownlofts.js, villagehouse.js, or a new one: [texture, colour, colour of its window frames]),
 *                            st storeys, n [side, windows ...], arch round windows on the top floor and the first, esc fire stairs, cor its cornice in another style, H height }
 * Numbers after a line: the photographs' year, or what is guessed.
 */
(function () {
  'use strict';
  var V = RP.Villages, L = RP.Landmarks, S = L.style;
  V.NEWWALL = [];
  S('dsCop', { kind: 0, tex: 'stucco', wall: '#50695c', rough: 0.7, jw: 0, jh: 0 }); S('dsBrn', { kind: 0, tex: 'stucco', wall: '#6b4639', rough: 0.7, jw: 0, jh: 0 }); S('dsIron', { kind: 0, tex: 'stucco', wall: '#33373a', rough: 0.6, jw: 0, jh: 0 });
  var W = {
    // ---- Tribeca
    '415-427 Greenwich': { k: 'b', t: 'loft', c: ['brickbuff', '#a39c8d', '#8fa39b'], cor: 'dsCop' },   // pale grey-buff brick, pale green window frames, a broad green copper cornice
    '371-375 Greenwich': { c: 'rust', arch: 1 },   // 2025
    '135 Hudson': { k: 'b', t: 'ware', c: ['brick', '#6f5648', '#2f3231'], n: [1, 2, 2, 9], esc: 1 },   // a plain brown brick warehouse, not iron
    '41 Worth': { k: 'i', t: 'c', c: 'tan', n: [3, 4], esc: 1 },   // 2025: an old iron front with fire stairs
    '85 Leonard': { k: 'i', t: 's', c: 'cream', st: 5, esc: 0 },   // two storeys under each arch, pale
    '55-57 White': { k: 'i', t: 's', c: 'white', st: 5, n: [1, 8] },   // the same, white; its long side is bare red brick
    '359 Broadway': { c: ['stone', '#5c4e45', '#2b2724'], arch: 1 },   // dark brown stone, fire stairs
    '94-100 Lafayette': { t: 'grand', c: ['brick', '#7d6259', '#2c2a2a'], n: [2, 6, 1, 2] },   // rose-brown brick, broad windows under low arches
    '339-343 Greenwich': { c: ['brickbuff', '#98876a', '#3a4240'], arch: 1 },   // 2021: honey-coloured brick
    '25 Hudson': { c: ['brick', '#4f423e', '#a59c8c'], n: [6, 9, 5, 4] },   // 2022: dark purple-brown brick
    '36-38 Hudson': { t: 'grand', c: ['brick', '#8d6a50', '#33302c'], n: [6, 4, 5, 3], esc: 0 },   // 2025: tan brick, tall arches over four storeys
    '159 Duane': { k: 'b', t: 'loft', c: ['brick', '#80503f', '#26302c'], n: [3, 3] },   // 2025: orange-red brick
    '157 Duane': { c: ['stone', '#6f6257', '#2b2b2a'], arch: 1 },   // 2025
    '125-131 Chambers': { k: 'b', t: 'loft', c: ['brick', '#74463c', '#2d3032'], arch: 1 },   // 2022: painted red
    '319 Broadway': { t: 'v', c: 'white', n: [2, 4, 3, 13], esc: 1 },   // every window round, silver-white iron
    '325-333 Broadway': { t: 'neo', c: ['stone', '#bdb6aa', '#34322e'], arch: 1, st: 5, cor: 'dsBrn' },   // pale marble, four storeys over the shops, a red-brown iron cornice
    '299 Broadway': { c: ['stone', '#a59b8a', '#4a4b47'], n: [2, 6, 1, 7] },   // a 1920s photograph, and 277 Broadway's: grey-tan stone
    // ---- south of Chambers Street
    '120 Chambers': { k: 'i', t: 'v', c: 'white', st: 5 },   // white iron, every window round
    '118 Chambers': { c: 'grey', esc: 1 }, '122 Chambers': { c: ['stone', '#857863', '#3a352d'], arch: 1, esc: 0 },   // the photograph of number 120 shows its neighbours
    '112 Chambers': { k: 's', t: 'ital', c: 'grey' }, '114 Chambers': { k: 's', t: 'ital', c: 'grey' }, '110 Chambers': { c: 'sand', esc: 1 },   // brick painted grey
    '33 Warren': { k: 's', t: 'neo', c: ['stone', '#b5a898', '#2f3335'], n: [1, 5, 0, 12, 3, 2] }, '25 Murray': { k: 's', t: 'neo', c: ['brick', '#86443f', '#2f3335'] },   // pale stone corners, the long side painted red
    '25 Park Place': { c: 'white', st: 5, arch: 1, esc: 1 }, '23 Park Place': { c: 'white', st: 5, arch: 1, esc: 1 },   // a pair of white marble fronts
    // ---- Nassau Street
    '63 Nassau': { k: 'i', t: 's', c: 'tan', st: 5, n: [2, 3] },   // weathered tan iron, tall arches
    '90 Nassau': { c: ['brickbuff', '#a5885c', '#43554d'], cor: 'dsIron', esc: 1 },   // honey-yellow brick and stone, green iron in the bays
    '130 Fulton': { c: ['brickbuff', '#ad9670', '#3c4a44'] }, '85 Nassau': { k: 'i', t: 'c', c: 'black', st: 5 },   // tan brick over cream stone (its round corner is not built); a black front beside it
    '102 Fulton': { k: 'i', t: 'w', c: 'white', n: [1, 9], st: 8 },   // pale front, three broad bays of three
    '26 Beaver': { k: 's', t: 'neo', c: ['stone', '#8f887c', '#3f3d3a'], arch: 0 },   // dark grey stone and brick
    '64 Fulton': { k: 'b', t: 'loft', c: ['brickbuff', '#a5815c', '#3a3a36'], st: 11 },   // orange-tan brick (its two lower floors of dark green iron are not built)
    '156 Front': { k: 'b', t: 'loft', c: ['brick', '#5e4038', '#3b3a38'], st: 6 },   // dark red-brown brick, windows in pairs
    '84 William': { k: 's', t: 'neo', c: ['stone', '#b9ae97', '#4a4943'], arch: 0 },   // 2016: cream stone; its cut-stone foot and the round turret on the roof are not built
    '62 William': { k: 'b', t: 'loft', c: ['brickbuff', '#857867', '#4a4a46'], n: [0, 2, 2, 8, 1, 1], st: 9 }   // 2024: the plain brown-grey house on the right
  };
  V.LOFTS.forEach(function (G) { G.forEach(function (r) {
    var o = W[r[0]], n; if (!o || r[2] < 4470) return; o.used = 1; if (o.k) r[5] = o.k; if (o.t) r[6] = o.t; if (o.st) r[8] = o.st; if (o.n) r[10] = o.n; if (o.H) r[4] = o.H; if (o.cor) r.cor = o.cor; if (o.arch != null) r[9] = r[9] & ~2 | (o.arch ? 2 : 0); if (o.esc != null) r[9] = r[9] & ~8 | (o.esc ? 8 : 0);
    if (typeof o.c === 'string') r[7] = o.c; else if (o.c) { n = 'z' + V.NEWWALL.length; V.NEWWALL.push([n, o.c]); r[7] = n; if (r[5] === 'h') V.wallset(n, o.c[0], o.c[1], o.c[2]); }
  }); });
  V.SEENLEFT = Object.keys(W).filter(function (a) { return !W[a].used; });   // (tests/downtown-check.js: a name that is in no list any more)
})();
