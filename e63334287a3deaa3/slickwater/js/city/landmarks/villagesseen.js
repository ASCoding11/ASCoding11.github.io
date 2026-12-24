/*
 * What photographs showed. In December 2026 photographs of 107 of our houses, each by its own address (Wikimedia Commons, tools/photos/commons.py; only looked at), were laid beside
 * pictures of the same houses here. Three things were wrong all over, and are put right for every house of V.ROWS before V.rows() builds them:
 *   · a row house of 5.4 m and more has three windows across, not two     · a Federal house is two floors and a pitched roof with dormers, or with the long window of a painter's studio
 *     let into it, where the City's model gives only the height of the ridge     · painted brick is dark red more often than white, and hardly ever grey (villagesseendata.js, seen.py)
 * Then the houses themselves: SEEN, by address. n windows, st floors, c wall, t kind, bh stoop, door which window it stands under, tr cornice, stone sills and lintels, esc fire stairs (es its
 * colour), shut shutters, dorm dormers, studio, mans a slate roof in the front, vine, arch floors with round heads, balc the floor with a balcony, bay a window built out, home: no shop.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, T = V.REPAINT || {};
  S('snTeal', { kind: 2, bay: 0, fh: 0.09, h: 0.03, mw: 0, wall: '#5b8f90', sp: '#3f6b6c', tex: 'stucco', grit: 0.3, e: 0 }); S('snGreen', { wall: '#2f5a43', sp: '#1e3d2d' }, 'snTeal'); S('snBlue', { kind: 0, tex: 'stucco', wall: '#2450a0', rough: 0.5 }); S('snRed', { wall: '#6b2320' }, 'snBlue'); S('snOak', { wall: '#6a4a2c' }, 'snBlue');
  S('snTeak', { wall: '#3a2a20' }, 'snBlue'); S('snCop', { wall: '#7ba391' }, 'snBlue'); S('snTile', { wall: '#6e4434' }, 'snBlue'); S('snCream', { wall: '#cfc7b4' }, 'snBlue');
  var W = { stone: 'vWhite', tr: 'white' }, B = { stone: 'vBrown', tr: 'black' };
  var SEEN = V.SEEN = {
    // Bleecker, MacDougal and round about
    '77 Bedford': { sc: 'clap' }, '281 Bleecker': { c: 'tan', t: 'ten', esc: true, tr: 'black' }, '125 MacDougal': { c: 'plum', n: 3, door: 2, vine: null, esc: true, tr: 'black', es: 'hplumP' }, '127 MacDougal': { c: 'slate', studio: true }, '177 MacDougal': { c: 'crim', stone: 'hcrimP' },
    '191 Prince': { c: 'cream', home: 1, bh: 0.5 }, '205 Prince': { c: 'sand', home: 1, bh: 0.5, shut: 'snGreen', mans: 1, st: 3 }, '85 Sullivan': { c: 'orange', n: 3 }, '83 Sullivan': { c: 'orange', n: 3 },
    // Bond Street
    '26 Bond': { c: 'crim', home: 1, bh: 1.3, door: 0, dorm: 2, st: 4, esc: true, tr: 'grey' }, '49 Bond': { c: 'crim', shut: false, stone: 'vBrown' }, '51 Bond': { c: 'white', tr: 'black', dorm: 2, st: 3, esc: true },
    // the Charlton, King and Vandam houses
    '35 Charlton': { n: 3, t: 'greek', shut: true, stone: 'tcream', stoop: 'tcream', dc: 'vBlack' }, '15 King': { c: 'red', n: 3, st: 2, dorm: 2, shut: false, stone: 'vBrown', tr: 'brown' }, '17 King': { c: 'red', n: 3, st: 2, dorm: 2, shut: false, stone: 'vBrown', tr: 'brown' }, '20 King': Object.assign({ c: 'crim', n: 3, door: 2, dc: 'vWhite' }, W),
    '9 Vandam': Object.assign({ c: 'red', n: 3, st: 2, studio: true }, W), '15 Vandam': { c: 'grey', home: 1, bh: 1.1, door: 1, st: 4, tr: 'grey', stone: 'tcream' }, '17 Vandam': { c: 'crim', n: 3, shut: false, st: 3, flat: 1, dc: 'snOak', stoop: 'vBrown', stone: 'hcrimP' }, '23 Vandam': Object.assign({ c: 'crim', n: 3, st: 2, dorm: 2 }, W), '25 Vandam': { c: 'crim', n: 3, st: 2, studio: true, home: 1, bh: 0.9, tr: 'black', stone: 'vWhite', dc: 'snRed' },
    // the West Village
    '18 Christopher': { c: 'white', shut: false, st: 2, dorm: 2, vine: [0.8, 1, 0.2, 0.9], tr: 'white' }, '20 Christopher': { c: 'white', shut: false, st: 2, dorm: 2, vine: [0, 0.2, 0.2, 0.9], tr: 'white' },
    '24 Commerce': { st: 2, rise: 2.6, c: 'red', tr: 'red' }, '26 Commerce': { st: 2, rise: 2.6, c: 'red', tr: 'red' }, '28 Commerce': { st: 2, c: 'red', tr: 'red', shut: 'snGreen' }, '753 Greenwich': { c: 'orange', n: 4, st: 3, vine: [0, 1, 0.1, 0.8], tr: 'black' },
    '16 Grove': Object.assign({ c: 'red', n: 3, st: 3, door: 2, dc: 'snOak' }, W), '18 Grove': { c: 'cream', n: 2, st: 3, door: 1, tr: 'green', stone: 'tcream' }, '651 Washington': { c: 'crim', st: 3, dorm: 2 }, '653 Washington': { c: 'crim', dorm: 2, st: 2 }, '655 Washington': { c: 'crim', dorm: 2, st: 2 },
    '46 Morton': Object.assign({ c: 'orange', n: 3, balc: 1 }, B), '48 Morton': Object.assign({ c: 'orange', n: 3, balc: 1 }, B), '50 Morton': Object.assign({ c: 'orange', n: 3, balc: 1 }, B), '52 Morton': Object.assign({ c: 'orange', n: 3, balc: 1 }, B), '58 Morton': { c: 'orange', stone: 'vBrown' }, '59 Morton': { c: 'crim', stone: 'vWhite', arch: [0], vine: [0, 1, 0, 0.3] }, '60 Morton': { c: 'orange', stone: 'vBrown' },
    '183 West 4th': Object.assign({ c: 'orange', t: 'fed', n: 3, st: 2, bh: 0.3, door: 1, shut: true, dc: 'vBlack' }, W),
    '124 Waverly Place': { c: 'yell', tr: 'black' }, '121 Waverly Place': { c: 'white', shut: true, vine: [0.55, 1, 0, 0.95] }, '114 Waverly Place': { c: 'salmon', home: 1, bh: 0.9, door: 0, n: 3, st: 4, t: 'fed', arch: [0], tr: 'pink', stone: 'hsalmonP', stoop: 'hsalmonP' }, '108 Waverly Place': { c: 'rough', t: 'queen', n: 3, st: 3, bh: 0.35, door: 0, dc: 'snBlue', stone: 'hroughP' },
    // 9th to 13th Street
    '10 West 9th': { c: 'red', mans: 1, st: 4, door: 2, tr: 'black', stone: 'vBrown', stoop: 'vBrown' }, '16 West 9th': { c: 'white', n: 3, arch: true }, '18 West 9th': { c: 'brown', arch: [1, 2, 3], mans: 1, st: 4, bay: [0.38, 0.95, 0, 0, 'hbrownP'], door: 0 }, '17 West 9th': { c: 'crim', n: 2, door: 1, bay: [0.08, 0.5, 0, 1, 'tgrey'], vine: [0.5, 0.68, 0.2, 0.95], tr: 'black', stone: 'tgrey' },
    '19 West 9th': { c: 'lilac', n: 3, arch: [1], balc: 1, tr: 'brown', stone: 'hbrownP' }, '21 West 9th': { c: 'lilac', n: 3, arch: [1], balc: 1, tr: 'brown', stone: 'hbrownP' }, '23 West 9th': { c: 'lilac', n: 3, arch: [1], balc: 1, tr: 'brown', stone: 'hbrownP' }, '32 West 9th': { c: 'cream', st: 4, bay: [0.1, 0.9, 1, 1, 'snTeak'] }, '52 West 9th': { c: 'crim', st: 5, stone: 'vWhite' }, '62 West 9th': { c: 'crim', mans: 1, st: 4, stone: 'vBrown', tr: 'black', vine: [0, 1, 0.1, 0.4] },
    '3 East 10th': { c: 'tan', t: 'neo', bay: [0.1, 0.55, 1, 1, 'tgrey'], tr: 'black' }, '5 East 10th': { c: 'tan', t: 'neo', bay: [0.25, 0.9, 1, 1, 'tgrey'], tr: 'black' }, '7 East 10th': { c: 'yell', t: 'neo', n: 3, st: 5, bay: [0.12, 0.88, 1, 1, 'snTeak', 'snTile'], tr: 'black', stone: 'hyellP' }, '9 East 10th': { c: 'tan', t: 'neo', esc: true, balc: 1, tr: 'black', stone: 'vBrown', dc: 'snRed' }, '15 East 10th': { c: 'crim', t: 'ren', stone: 'vMarble', tr: 'white' },
    '317 East 10th': { c: 'cream', t: 'ital', ped: true, tr: 'cream', door: 2 }, '319 East 10th': { c: 'orange', t: 'ital', stone: 'vWhite', tr: 'white', door: 0 },
    '11 West 10th': { c: 'crim', t: 'ital', n: 3, door: 0, stone: 'vBrown', tr: 'black' }, '13 West 10th': { c: 'crim', t: 'ital', n: 3, bay: [0.3, 0.72, 1, 1, 'tgreen'], vine: [0.2, 0.9, 0.3, 0.95], tr: 'black' }, '14 West 10th': { c: 'orange', n: 3, stone: 'vBrown', tr: 'brown' },
    '48 West 10th': { c: 'crim', t: 'ital', n: 3, st: 2, home: 1, bh: 1.3, door: 2, mans: 1, shut: 'snTeal', dc: 'snRed', tr: 'cream' }, '52 West 10th': { c: 'crim', n: 3, st: 2, dorm: 2, tr: 'brown', stone: 'tstone' }, '56 West 10th': { c: 'orange', n: 3, st: 2, dorm: 2, shut: false, door: 2, stone: 'vBrown', tr: 'white', stoop: 'vBrown' }, '58 West 10th': Object.assign({ c: 'crim', n: 3, st: 3, door: 0 }, W),
    '101 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '103 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '105 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '107 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '109 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '111 West 10th': { c: 'plum', n: 3, st: 3, tr: 'red' }, '113 West 10th': { c: 'orange', shop: 1, n: 3, st: 3, tr: 'red', stone: 'vBrown' }, '115 West 10th': { c: 'orange', shop: 1, n: 3, st: 3, tr: 'red', stone: 'vBrown' }, '117 West 10th': { c: 'orange', shop: 1, n: 3, st: 3, tr: 'red', stone: 'vBrown' },
    '12 East 11th': Object.assign({ c: 'crim', t: 'ital', door: 0 }, W), '14 East 11th': { c: 'sage', n: 3, door: 0, tr: 'black', stone: 'hsageP' }, '21 East 11th': { c: 'crim', stone: 'vWhite', dc: 'vWhite', vine: [0.7, 1, 0.1, 0.8] }, '23 East 11th': { c: 'red', stone: 'vBrown' }, '25 East 11th': { c: 'orange', stone: 'vWhite' }, '27 East 11th': { c: 'orange', stone: 'vWhite' },
    '11 West 11th': { c: 'orange', n: 3, t: 'greek', bh: 1.4, st: 4, door: 0, dc: 'vWhite', tr: 'white', stone: 'vBrown' }, '21 West 11th': Object.assign({ c: 'crim', n: 3, t: 'ital', st: 3, mans: 1, door: 0, dc: 'vWhite', stoop: 'vBrown' }, W),
    '35 West 12th': { c: 'orange', shut: false, st: 2, mans: 1, tr: 'black', stone: 'vBrown' }, '41 West 12th': { c: 'red', tr: 'brown', stone: 'vBrown' }, '43 West 12th': { c: 'red', tr: 'brown', stone: 'vBrown' }, '45 West 12th': { c: 'crim', n: 3, st: 2, mans: 1, tr: 'black', stone: 'vBlack', bh: 0.4, door: 2 },
    '42 West 12th': { c: 'lilac', arch: [0], balc: 1 }, '44 West 12th': { c: 'lilac', arch: [0], balc: 1 }, '46 West 12th': { c: 'lilac', arch: [0], balc: 1 }, '48 West 12th': { c: 'lilac', arch: [0], balc: 1, dc: 'vBlack' }, '50 West 12th': { c: 'lilac', arch: [0], balc: 1 }, '52 West 12th': { c: 'lilac', arch: [0], balc: 1 },
    '161 West 13th': { c: 'orange', n: 3, shut: true, stone: 'vWhite', tr: 'white' }, '226 West 13th': { c: 'crim', n: 3, st: 2, studio: true, esc: true, tr: 'red', stone: 'hcrimP' }, '228 West 13th': { c: 'crim', n: 2, esc: true, tr: 'green' }, '239 West 13th': { c: 'crim', n: 3, vine: null, door: 0, stone: 'vBrown', tr: 'brown' }, '245 West 13th': { c: 'crim', n: 3, door: 2, tr: 'black', stone: 'vBrown' }, '247 West 13th': { c: 'orange', n: 3, door: 2, tr: 'brown', stone: 'vBrown' }, '249 West 13th': { c: 'orange', door: 2, tr: 'brown', stone: 'vBrown' },
    // the East Village
    '65 East 2nd': Object.assign({ home: 1, c: 'crim', esc: true, es: 'vWhite', balc: 1, dc: 'vWhite', bh: 0.7, stoop: 'vWhite' }, W), '30 East 3rd': { c: 'orange', st: 3, tr: 'red' }, '32 East 3rd': { c: 'orange', st: 3, tr: 'red', ped: true }, '34 East 3rd': { c: 'orange', st: 3, tr: 'red', esc: true }, '36 East 3rd': { c: 'crim', tr: 'red' }, '38 East 3rd': { c: 'orange', st: 3, tr: 'red', ped: true },
    '224 East 5th': { shut: false }, '246 East 5th': { c: 'white', t: 'ital', tr: 'black', shut: true, home: 1, bh: 0 }, '33 Stuyvesant': { c: 'orange', arch: true, stone: 'vBrown', tr: 'brown' }, '35 Stuyvesant': { c: 'orange', arch: true, stone: 'vBrown', tr: 'brown' }, '37 Stuyvesant': { c: 'orange', arch: true, stone: 'vBrown', tr: 'brown' }
  };
  // Renwick's terrace on 10th Street: ten brownstones as one palace, one iron balcony along all of them, round heads below it, the doors close to the street
  [20, 22, 24, 26, 28, 30, 32, 34, 36, 38].forEach(function (n) { SEEN[n + ' West 10th'] = { c: 'brown', n: 3, arch: [0], balc: 1, tr: 'brown', bh: 0.7, vine: null }; });
  V.wallset('clap', 'planks', '#cfccc2', '#cfccc2'); V.TRIMS.pink = '#ab7f76'; V.TRIMS.crim = '#6c443f'; ['pink', 'crim'].forEach(function (c) { S('t' + c, { kind: 0, tex: 'stucco', wall: V.TRIMS[c], rough: 0.6, grit: 0.6 }); });

  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h >>> 3; }
  // the floors of a house under a pitched roof: the City's height is its ridge
  function pitch(r, how) { var g = r[11] & 1 ? 3.7 : r[9], H = r[4], rise = Math.min(3.3, Math.max(1.8, H - g - 0.4 - 5.4)); r.rise = +rise.toFixed(2); r[4] = +(H - rise).toFixed(2); r[8] = Math.max(1, Math.round((r[4] - g - 0.4) / 3.05)) + (r[11] & 1); r[11] &= ~34; if (how < 2) r[11] |= 2; if (how === 1) (r.see = r.see || {}).studio = true; }
  // what a photograph said about one house, written into its line of the list
  V.seeing = function (r, o) {
    var f = r[11], see = r.see = {}, H = r[4], q; r.seen = true;
    if (o.home) { f &= ~1; r.home = true; } if (o.shop) { f |= 1; r[9] = 0; } if (o.dorm != null || o.studio || o.rise || o.mans || o.flat) f &= ~34; if (o.mans) f |= 32; if (o.vine !== undefined) { f &= ~8; see.vine = o.vine; } if (o.shut != null) { f &= ~16; see.shut = o.shut; } if (o.esc != null) { f &= ~4; see.esc = o.esc; } r[11] = f;
    ['tr', 'stone', 'es', 'dc', 'stoop', 'arch', 'balc', 'bay', 'ped', 'sc'].forEach(function (k) { if (o[k] != null) see[k] = o[k]; }); if (o.c) r[5] = o.c; if (o.t) r[6] = o.t; if (o.n) { q = r[10] >= r[7] - 1; r[7] = o.n; if (o.door == null) r[10] = q && r[10] ? o.n - 1 : Math.min(r[10], o.n - 1); } if (o.bh != null) r[9] = o.bh; if (o.door != null) r[10] = o.door;
    if (o.dorm || o.studio || o.rise) { pitch(r, o.studio ? 1 : o.dorm ? 0 : 2); if (o.rise) { r[4] = H - o.rise; r.rise = o.rise; } if (o.studio) r.see.studio = true; } if (o.st) r[8] = o.st;
  };
  V.wide = 0; V.pitched = 0;
  V.ROWS.forEach(function (G) { G.forEach(function (r) {
    var t = r[6], c = T[r[1] + ',' + r[2]], e = V.side(r[3], r[12][0]), l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); if (c) { r[5] = c; r.seen = true; }
    if (r[7] === 2 && l >= 5.4 && /fed|greek|ital|neo|queen/.test(t)) { r[7] = 3; if (r[10] === 1) r[10] = 2; V.wide++; }
    if (SEEN[r[0]]) return V.seeing(r, SEEN[r[0]]);
    if (t === 'fed' && r[4] > 9 && r[4] < 13.9 && l < 9.5 && !(r[14] || []).length && !(r[11] & 34) && !V.NAMED[r[0]] && !V.CORNERS[r[0]]) { var h = hash(r[0]) % 10; if (h < 7) { pitch(r, h < 5 ? 0 : 1); V.pitched++; } }
  }); });

  // iron fronts that the list of lofts had as stone: the Little Cary Building's blue and gold arches, and two near Bond and 4th Street. (.trim: the paint of columns and arches)
  // (Broadway again: the Mercantile Exchange cream with a green cornice, two green fronts side by side, the white arcades near Bond Street and at 11th Street, one grey-blue with red cornice, one plum)
  V.paint('iteal', '#3c5468'); V.paint('igreen', '#3f6252', '#26332c'); V.paint('isage', '#6e8378', '#26302b'); V.paint('iplum', '#6e5557', '#2c2627'); V.paint('ibluish', '#7b8792', '#26292c'); V.paint('ioxblood', '#6d2730');
  var BW = [
    ['628-630 Broadway', 968.5, 3525.7, [998.6, 3520.7, 997.7, 3535.1, 938.4, 3530.8, 939.4, 3515.6], 28.9, 6, 'c', 'cream', [2, 6], [], [], []],
    ['648 Broadway', 972.4, 3439.8, [978.3, 3436.5, 978.2, 3438.7, 989.7, 3439.6, 989, 3449.6, 943.6, 3443.1, 944.2, 3434.1], 42.4, 10, 'w', 'green', [4, 6], [], [], []],
    ['650 Broadway', 964.1, 3431, [984, 3427.8, 983.2, 3439.1, 978.2, 3438.7, 978.3, 3436.5, 944.2, 3434.1, 944.8, 3425], 21.1, 5, 'v', 'sage', [4, 4], [], [], []],
    ['649-655 Broadway', 910.7, 3413.6, [897.8, 3431.8, 899.8, 3402.8, 905.9, 3403.2, 906, 3400.8, 911.8, 3401.1, 911.7, 3403.5, 921.9, 3404.2, 920, 3433.2], 25.8, 6, 'v', 'white', [6, 14], [], [], [[39.2, [908.8, 3432.5, 897.8, 3431.8, 899.8, 3402.8, 905.9, 3403.2, 910.9, 3403.4, 909.9, 3416.2, 910.6, 3428.7]]]],
    ['657-659 Broadway', 888.2, 3395.2, [861.5, 3400.3, 862.4, 3386.7, 922.8, 3390.7, 921.9, 3404.3, 873.5, 3401.1], 28.1, 6, 'v', 'white', [2, 6], [], [], [[35.1, [878.5, 3401.5, 878.6, 3399, 880.4, 3387.9, 911.2, 3389.9, 910.5, 3401.1]]]],
    ['689 Broadway', 917.5, 3263.5, [904.4, 3251.1, 932.3, 3252.3, 930.8, 3276.2, 905.2, 3274.6], 30.4, 7, 'p', 'bluish', [1, 12], [], [], []],
    ['801 Broadway', 890.4, 2683.6, [865, 2697.2, 865, 2670.3, 890.8, 2670.3, 895.3, 2683.2, 924.7, 2675.3, 932.5, 2697.3], 23.4, 5, 'v', 'white', [4, 6, 5, 17], [], [], [[27.4, [866, 2696.2, 866, 2671.3, 890.2, 2671.3, 894.7, 2684.4, 924, 2676.6, 930.9, 2696.2]], [29.8, [872.2, 2678.1, 911.7, 2684, 915.9, 2687.6, 912.2, 2691.1, 897.1, 2691.9, 872.2, 2689.5]]]],
    ['836-838 Broadway', 952, 2574.2, [939.3, 2557.5, 938, 2553.7, 955.2, 2553.3, 964.3, 2579.9, 956.8, 2582.5, 954.1, 2574.7, 947, 2577.1, 945.6, 2573, 918, 2582.4, 912.6, 2566.6], 27, 6, 'c', 'plum', [8, 6, 1, 6], [], [], [[31.7, [939.8, 2559, 938.8, 2554.6, 954.6, 2554.2, 963.2, 2579.3, 956.9, 2581.3, 954.1, 2573.6, 947, 2576, 945.6, 2572, 918.6, 2581.2, 913.8, 2567.2]]]]
  ].map(function (r) { V.IRON.push([r]); r.g = r[0] === '657-659 Broadway' ? 5.4 : 5; return r; }); BW[0].cap = 'vCopper'; BW[4].esc = BW[5].esc = true; BW[5].cap = 'ioxbloodP'; BW[5].trim = 'icreamP';
  [
    [["620 Broadway", 969, 3558.2, [936.2, 3563.4, 936.8, 3553.7, 991.7, 3556.5, 991.7, 3563.6], 26.3, 6, 'v', 'teal', [0, 4], [], [[22.4, [991.7, 3563.7, 991.7, 3556.4, 998.7, 3556.7, 999.2, 3563.7]]], [[30.7, [962.7, 3559.3, 963, 3555, 971.1, 3555.4, 971, 3558.3, 965.1, 3558, 965.1, 3559.4]]]]],
    [["678 Broadway", 977.6, 3330, [991.2, 3328.1, 990.5, 3336.6, 950.5, 3333.8, 951.1, 3325.2], 24.6, 5, 'p', 'sand', [2, 3], [], [], []]],
    [["734 Broadway", 990.7, 3059.8, [969.2, 3053.2, 1002.2, 3055.3, 1001.7, 3063.2, 968.4, 3061], 23.6, 5, 'c', 'black', [3, 3], [], [], []]]
  ].forEach(function (G) { G[0].g = 5; V.IRON.push(G); }); V.IRON[V.IRON.length - 3][0].trim = 'icreamP'; V.IRON[V.IRON.length - 3][0].esc = V.IRON[V.IRON.length - 1][0].esc = true;

  // two fronts nobody forgets on Waverly Place: the little castle of rough stone, and the pink house with the round gable
  var X = V.EXTRA; X['108 Waverly Place'] = function (k, F) { var l = V.front(k, F[0].a, F[0].b), n = 5, H = F[0].H, w = l / (2 * n - 1), i; for (i = 0; i < n; i++) k.box((i * 2 + 0.5) * w, -0.2, w, 0.5, H - 0.05, H + 0.6, 'hroughP', P0); V.ring(k, l * 0.66, 2.3, 2.6, 0.3, 0.14, 'hroughP', { n: 9, inner: false }); };
  X['114 Waverly Place'] = function (k, F) { var l = V.front(k, F[0].a, F[0].b), H = F[0].H, R = l * 0.36, P = [[l / 2 - R, H - 0.02, 0.06]], i; for (i = 0; i <= 12; i++) { var a = Math.PI * (1 - i / 12); P.push([l / 2 + R * Math.cos(a), H + 0.3 + R * 0.75 * Math.sin(a), 0.06]); } P.push([l / 2 + R, H - 0.02, 0.06]); k.poly(P.slice().reverse(), 'hsalmonP', { n: [0, 0, 1] }); k.poly(P.map(function (p) { return [p[0], p[1], -0.25]; }), 'hsalmonP', { n: [0, 0, -1] }); for (i = 0; i + 1 < P.length; i++) k.quad([P[i][0], P[i][1], 0.06], [P[i + 1][0], P[i + 1][1], 0.06], [P[i + 1][0], P[i + 1][1], -0.25], [P[i][0], P[i][1], -0.25], 'hsalmonP', P0); };
})();
