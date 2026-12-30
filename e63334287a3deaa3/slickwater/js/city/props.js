/*
 * Street furniture and what stands on the roofs (RP.Props): where everything is, what it does, and what happens when you hit it.
 * The shapes are in furniture.js, the drawing in pool.js.
 *
 *   from the tiles   t.props (worker.js): hydrants, lamps, baskets, newsstands, shelters, subway stairs, mailboxes, bags, news boxes,
 *                    meters, racks, benches, planters, wifi towers, signs; on the roofs tanks, cooling towers, vents, chimneys, dishes
 *   from RP.Roads    traffic signals that show what R.signal and R.walk say, stop signs, one way signs, street names on every corner
 *   worked out here  bicycles, food carts, steam stacks
 *
 *   RP.Props.hit(x, z, r, speed, dx, dz, y)  something of radius r passes x, z at speed (m/s) going dx, dz: what gives way flies, falls
 *                     or bursts. Returns null, or { drag: how much of the speed it takes (0 to 1), mat, solid: true when it stays }
 *                     and emits 'broke' { kind, pos, by, mat }. y: a bullet at that height; by: who did it.
 *                     Every step the cars in RP.Vehicles.list are tried by themselves (v.v, v.yaw, v.pos, v.ty; a car with v.props = true
 *                     does it on its own). A box of ours in RP.W has box.shot(x, y, z, dx, dz, by), to be called when a bullet strikes it
 *   RP.Props.lamps(t)  the street lamps of a tile: Float32Array of x, y, z, kind (0 cobra head, 1 crook, 2 a park's, 3 cobra head on an avenue) — y is the light itself
 *   RP.Props.corners(n)  the corners of junction n (a number): [{ x, z, i, j: its two streets (index in n.e), dx, dz: outward }]
 *   RP.Props.fx.puff(...)  steam, water, dust (see below)
 */
(function () {
  'use strict';
  var P = RP.Pool, M = RP.M, B = RP.Props = {}, F = RP.Furniture, TAU = Math.PI * 2, N = P.N, hh;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ------------------------------------------------------------------ the models: name, builder, argument, where levels change (m), radius, middle, shadow
  B.jobs = function () {
    var q = RP.R.qname, k = q === 'high' ? 1.5 : q === 'low' ? 0.55 : 1, J = F.make, L = (RP.Dining ? RP.Dining.models : []).concat(RP.Drive && RP.Drive.models || [], [
      ['hydrant', 'hydrant', 0, [8, 24, 85], 0.6, 0.45, 1], ['guardpipe', 'guardpipe', 0, [14, 70], 0.5, 0.45, 1], ['lamp', 'lamp', 0, [22, 75, 330], 5.2, 4.6, 1], ['lampTop', 'lampTop', 0, [22, 75, 330], 5.2, 5, 1], ['crook', 'crook', 0, [20, 65, 300], 4.4, 4, 1], ['scroll0', 'scroll', 0, [22, 75, 330], 5.2, 4.8, 1], ['scroll1', 'scroll', 1, [22, 75, 330], 5.2, 4.8, 1], ['stonewall', 'stonewall', 0, [22, 60, 260], 2.5, 0.2, 1], ['ballpost', 'ballpost', 0, [16, 90], 0.55, 0.5, 1], ['walkslab', 'walkslab', 0, [180], 1.9, 0, 0], ['bell', 'bell', 0, [12, 40, 150], 0.5, 0.3, 1], ['lowwall', 'lowwall', 0, [22, 60, 260], 1.3, 0.2, 1], ['nosepave0', 'nosepave', 0, [200], 1.3, 0, 0], ['nosepave1', 'nosepave', 1, [200], 0.7, 0, 0], ['nosepave2', 'nosepave', 2, [200], 0.4, 0, 0], ['nosepave3', 'nosepave', 3, [200], 0.3, 0, 0], ['hangname', 'hangname', 0, [30, 170], 0.85, 0.1, -1], ['blade2', 'blade2', 0, [30, 130], 1.1, 0.1, -1], ['sigpost0g', 'sigpostg', 0, [22, 70, 300], 6.5, 3.5, 1], ['sigpost1g', 'sigpostg', 1, [22, 70, 300], 5.4, 3.5, 1], ['shortpostg', 'shortpost', 1, [18, 110], 1.8, 1.6, 1], ['sigheadg', 'sighead', 1, [18, 60, 330], 0.8, 0, 1],
      ['basket', 'basket', 0, [9, 28, 95], 0.6, 0.45, 1], ['mailbox', 'mailbox', 0, [12, 36, 130], 0.8, 0.65, 1], ['bag1', 'bag1', 0, [9, 32, 110], 0.5, 0.3, 1], ['bags0', 'bags', 0, [9, 32, 110], 1.1, 0.4, 1], ['bags1', 'bags', 1, [9, 32, 110], 1.4, 0.5, 1], ['bags2', 'bags', 2, [9, 32, 110], 1.4, 0.4, 1],
      ['news0', 'news', 0, [10, 34, 120], 0.8, 0.6, 1], ['news1', 'news', 1, [10, 34, 120], 1, 0.6, 1], ['news2', 'news', 2, [10, 34, 120], 1.3, 0.6, 1], ['cabinet', 'cabinet', 0, [12, 40, 150], 0.9, 0.75, 1], ['meter', 'meter', 0, [16, 90], 1, 0.8, 1], ['rack', 'rack', 0, [12, 70], 0.7, 0.5, 1], ['bike', 'bike', 0, [8, 22, 75], 1, 0.5, 1],
      ['bench', 'bench', 0, [12, 90], 1.2, 0.5, 1], ['parkbench', 'parkbench', 0, [12, 100], 1.3, 0.5, 1], ['planter0', 'planter', 0, [15, 90], 0.8, 0.3, 1], ['planter1', 'planter', 1, [15, 90], 0.8, 0.3, 1], ['planter2', 'planter', 2, [15, 90], 0.8, 0.3, 1],
      ['link', 'link', 0, [14, 45, 220], 1.7, 1.45, 1], ['signpole0', 'signpole', 0, [20, 110], 1.6, 1.5, 1], ['signpole1', 'signpole', 1, [20, 110], 1.6, 1.5, 1], ['signpole2', 'signpole', 2, [20, 110], 1.6, 1.5, 1], ['stop', 'stop', 0, [25, 130], 1.7, 1.6, 1],
      ['shelter', 'shelter', 0, [16, 50, 230], 2.8, 1.3, 1], ['shelterBare', 'shelter', 1, [16, 50, 230], 2.8, 1.3, 1], ['newsstand', 'newsstand', 0, [16, 50, 230], 2.9, 1.3, 1], ].concat([0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return ['subway' + i, 'subway', i, [16, 48, 190], 3.4, 1.2, 1]; }), [['subglobe0', 'subglobe', 0, [16, 60, 260], 1.4, 2, 1], ['subglobe1', 'subglobe', 1, [16, 60, 260], 1.4, 2, 1], ['subsign0', 'subsign', 0, [30, 170], 1, 0.7, -1], ['subsign1', 'subsign', 1, [30, 170], 1, 0.5, -1], ['subad', 'subad', 0, [16, 60, 260], 1.1, 1.7, 1], ['lift', 'lift', 0, [16, 50, 220], 2.2, 1.6, 1], ['subdoor', 'subdoor', 0, [16, 60, 220], 2.2, 1.6, -1], ['kiosk', 'kiosk', 0, [22, 70, 320], 5.2, 2, 1], ['vault', 'vault', 0, [20, 60, 260], 4.8, 1.6, 1], ['grate1', 'grate', 1, [55], 1, 0, -1], ['grate4', 'grate', 4, [55], 3.1, 0, -1], ['hatch', 'hatch', 0, [60], 1.4, 0, -1],
      ['sigpost0', 'sigpost', 0, [22, 70, 300], 6.5, 3.5, 1], ['sigpost1', 'sigpost', 1, [22, 70, 300], 5.4, 3.5, 1], ['flex', 'flex', 0, [14, 90], 0.55, 0.5, -1], ['shortpost', 'shortpost', 0, [18, 110], 1.8, 1.6, 1], ['sighead', 'sighead', 0, [18, 60, 330], 0.8, 0, 1], ['pedhead', 'pedhead', 0, [16, 110], 0.4, 0.2, -1], ['blade', 'blade', 0, [30, 130], 1.1, 0.1, -1], ['oneway0', 'oneway', 0, [30, 110], 0.6, 0.2, -1], ['oneway1', 'oneway', 1, [30, 110], 0.6, 0.2, -1],
      ['bistro0', 'bistro', 0, [9, 26, 90], 1, 0.4, 1], ['bistro1', 'bistro', 1, [9, 26, 90], 1, 0.4, 1], ['bistro2', 'bistro', 2, [11, 34, 140], 1.5, 1.2, 1], ['bistro3', 'bistro', 3, [11, 34, 140], 1.5, 1.2, 1], ['granite', 'granite', 0, [14, 110], 0.7, 0.25, 1], ['dock', 'dock', 0, [12, 80], 0.6, 0.4, 1], ['dockpost', 'dockpost', 0, [16, 130], 1.2, 1, 1],
      ['boulder', 'boulder', 0, [13, 40, 160], 0.75, 0.3, 1], ['cartboard', 'cartboard', 0, [14, 80], 0.65, 0.5, 1], ['bistro4', 'bistro', 4, [11, 34, 140], 1.5, 1.2, 1], ['bistro5', 'bistro', 5, [11, 34, 140], 1.5, 1.2, 1], ['ebike0', 'ebike', 0, [10, 32, 120], 1.1, 0.6, 1], ['ebike1', 'ebike', 1, [10, 32, 120], 1.1, 0.6, 1], ['moped0', 'moped', 0, [11, 34, 130], 1.2, 0.65, 1], ['moped1', 'moped', 1, [11, 34, 130], 1.2, 0.65, 1], ['cargobike', 'cargobike', 0, [14, 45, 180], 1.9, 1, 1], ['skip0', 'skip', 0, [18, 55, 260], 2.9, 0.8, 1], ['skip1', 'skip', 1, [18, 55, 260], 2.9, 0.8, 1], ['busstop', 'busstop', 0, [14, 45, 210], 1.6, 1.55, 1], ['busfare', 'busfare', 0, [14, 45, 170], 0.95, 0.85, 1], ['callbox', 'callbox', 0, [12, 40, 150], 1.15, 1.15, 1], ['gasvent', 'gasvent', 0, [12, 40, 150], 1.2, 1.2, 1], ['steelpost', 'steelpost', 0, [18, 110], 0.6, 0.6, 1], ['steamstack', 'steamstack', 0, [14, 45, 260], 1.7, 1.4, 1], ['cone', 'cone', 0, [12, 70], 0.4, 0.35, 1], ['shed', 'shed', 0, [22, 70, 280], 2.9, 2, 1], ['shedend0', 'shedend', 0, [22, 70, 280], 2.4, 2, 1], ['shedend1', 'shedend', 1, [22, 70, 280], 2.4, 2, 1],
      ['tank', 'tank', 0, [45, 120, 700], 4.2, 3.7, 1], ['cool', 'cool', 0, [30, 90, 420], 0.95, 0.5, 1], ['vent', 'vent', 0, [35, 200], 0.6, 0.5, -1], ['pipe', 'pipe', 0, [35, 160], 0.7, 0.6, -1], ['stack', 'stack', 0, [45, 320], 1.3, 1.1, 1], ['dish', 'dish', 0, [30, 170], 0.8, 0.8, -1], ['hvac', 'hvac', 0, [35, 320], 1.4, 0.7, 1]]));
    return [F.prints].concat(L.map(function (d) { return function () { P.model(d[0], { levels: J[d[1]](d[2]), lines: d[3].map(function (v) { return v * k; }), rad: d[4], cy: d[5], cast: q === 'low' ? -1 : d[6] }); }; }), [function () { P.print('carts', RP.Carts.sheet); }], RP.Carts.models.map(function (m) { return function () { m(k, q === 'low'); }; }), function () { fxMake(); });
  };

  // ------------------------------------------------------------------ which part of town: old districts have old lamps and brown street signs
  // (the City's historic districts, tools/streets/districts.py; [x, z, radius]: two across the river, which that file leaves out)
  var OLD = [[2350, 6250, 560], [2650, 5450, 300]], DIST = [];
  B.load = function () { return fetch('assets/streets/old.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { DIST = d.P.map(function (p) { var b = [1e9, 1e9, -1e9, -1e9], i; for (i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return { p: p, b: b }; }); }).catch(function (e) { console.warn('Streets: no historic districts (' + e.message + '), all signs green'); }); };
  // old lamps outside the historic districts (the signs there are green), as street photographs show them: West 40th Street west of Seventh Avenue, Greenwich Street at Chambers
  var IRONS = [[-540, 380, -20, 432], [195, 4990, 275, 5240]];
  B.old = function (x, z) {
    var i, j, o; for (i = 0; i < OLD.length; i++) { o = OLD[i]; if (Math.hypot(x - o[0], z - o[1]) < o[2]) return true; }
    for (i = 0; i < DIST.length; i++) { var b = DIST[i].b, p = DIST[i].p, n = p.length, inn = false; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue; for (j = 0, o = n - 2; j < n; o = j, j += 2) if ((p[j + 1] > z) !== (p[o + 1] > z) && x < (p[o] - p[j]) * (z - p[j + 1]) / (p[o + 1] - p[j + 1]) + p[j]) inn = !inn; if (inn) return true; }
    return false;
  };

  // the colour of the street signs: black Downtown, dark blue round 34th Street and Grand Central, where the neighbourhood's own association puts them up, brown in the old districts, else green (seen in
  // photographs at Broadway and Fulton, Broadway and Wall, Broad and Wall; Sixth and 34th, Madison and 42nd, Lexington and 53rd. How far each goes is our guess between those)
  // Chinatown's signs in two languages: the names as the City writes them itself in its Chinese report on the neighbourhood (credits/streets.md), on two signs in three, as many as are left
  var ZH = { 'Canal St': '堅尼街', 'Mott St': '勿街', 'Bayard St': '擺也街', 'Pell St': '披露街', 'Doyers St': '宰也街', 'Bowery': '包厘街', 'Elizabeth St': '伊利沙白街', 'Hester St': '喜士打街', 'Grand St': '格蘭街', 'Division St': '地威臣街', 'E Broadway': '東百老匯', 'Henry St': '顯利街', 'Mulberry St': '摩比利街', 'Baxter St': '巴士特街', 'Centre St': '中央街', 'Lafayette St': '拉菲逸街', 'Walker St': '獲架街', 'White St': '白街', 'Worth St': '窩扶街', 'Chrystie St': '企李士提街', 'Forsyth St': '科西街', 'Eldridge St': '愛烈治街', 'Allen St': '亞倫街', 'Madison St': '麥地遜街' };
  B.chinese = function (n, x, z) { return ZH[n] && x > 1020 && x < 1860 && z > 4300 && z < 4960 && hh(x, z, n.length + 60) < 0.66 ? '%' + n + '|' + ZH[n] : ''; };
  B.tone = function (x, z) { return z > 5420 && x < 1900 ? '#' : z > 680 && z < 1150 && x > -870 && x < 600 || z > -680 && z < 520 && x > 640 && x < 1300 ? '*' : !(z > 5040 && z < 5150 && x > 200 && x < 1150) && B.old(x, z) ? '~' : ''; };

  // ------------------------------------------------------------------ corners
  var _c = {};
  B.corners = function (n) {
    if (_c[n]) return _c[n]; var J = RP.Roads.N[n], A = [], o = [], i, C = RP.City;
    J.e.forEach(function (k, ix) {
      var e = RP.Roads.E[k], out = e.a === n, p, q; if (e.kind === 'highway' || e.kind === 'ramp' || e.kind === 'deck' || (e.a === n && e.b === n)) return;
      p = RP.Roads.at(e, out ? Math.min(12, e.L / 2) : Math.max(e.L - 12, e.L / 2), 0, {}); q = out ? p.yaw : p.yaw + Math.PI; var ux = Math.sin(q), uz = Math.cos(q);
      A.push({ ix: ix, e: e, ux: ux, uz: uz, f: Math.atan2(uz, ux), s: out ? e.sa : e.sb, r: out ? e.wr : e.wl, l: out ? e.wl : e.wr, c: out ? e.ca : e.cb, into: out ? e.r.length : e.f.length, from: out ? e.f.length : e.r.length });
    });
    A.sort(function (a, b) { return a.f - b.f; }); J.arms = A; var full = true;
    if (A.length > 1) for (i = 0; i < A.length; i++) {
      var a = A[i], b = A[(i + 1) % A.length], gap = b.f - a.f; if (gap <= 0) gap += TAU; if (gap < 0.45) continue;   // (right of a, left of b)
      var mx = J.x + (a.ux * a.s - a.uz * a.r + b.ux * b.s + b.uz * b.l) / 2, mz = J.z + (a.uz * a.s + a.ux * a.r + b.uz * b.s - b.ux * b.l) / 2, dx = mx - J.x, dz = mz - J.z, d = Math.hypot(dx, dz) || 1, t, ok = false; dx /= d; dz /= d;
      for (t = Math.max(1, d - 5); t < d + 7; t += 0.3) { var k = C.kind(J.x + dx * t, J.z + dz * t); if (k === 255) full = false; if ((k === 1 || k === 6) && C.kind(J.x + dx * (t + 0.8), J.z + dz * (t + 0.8)) === k) { ok = true; break; } }
      t = ok ? t + 0.75 : d + 0.6; k = C.kind(J.x + dx * t, J.z + dz * t); if (k === 0 || k === 255 && C.at(J.x + dx * t, J.z + dz * t)) continue; o.push({ x: J.x + dx * t, z: J.z + dz * t, i: a, j: b, dx: dx, dz: dz, ok: ok });
    }
    if (full) _c[n] = o; return o;   // (a tile next door was missing: worked out again the next time)
  };
  function named(e) { return e.name && e.name !== 'Alley' && e.name !== 'Unnamed St' && e.name !== 'Connector' && e.name.length < 22; }

  // ------------------------------------------------------------------ a tile's things
  var TX = [''], txId = {}; function word(s) { if (txId[s] == null) { txId[s] = TX.length; TX.push(s); } return txId[s]; } B.word = word;
  var SOLID = { deckrail: [1.5, 0.16, 0.95, 'wood'], deckend: [0.16, 1.27, 0.95, 'wood'], bistro0: [0.33, 0.33, 0.74, 'metal'], bistro1: [0.33, 0.33, 0.74, 'metal'], bistro2: [0.33, 0.33, 0.74, 'metal'], bistro3: [0.33, 0.33, 0.74, 'metal'], granite: [0.6, 0.3, 0.5, 'stone'], dock: [0.4, 0.2, 0.75, 'metal'], dockpost: [0.4, 0.22, 2.1, 'metal'], hydrant: [0.17, 0.17, 0.9, 'metal'], lamp: [0.13, 0.13, 8.5, 'metal'], crook: [0.18, 0.18, 6, 'metal'], basket: [0.3, 0.3, 0.86, 'metal'], mailbox: [0.31, 0.31, 1.27, 'metal'], cabinet: [0.42, 0.26, 1.48, 'metal'], meter: [0.15, 0.12, 1.55, 'metal'], news0: [0.45, 0.2, 1.14, 'metal'], news1: [0.7, 0.2, 1.14, 'metal'], news2: [0.93, 0.2, 1.14, 'metal'],
    bench: [1.05, 0.26, 0.46, 'metal'], parkbench: [1.15, 0.28, 0.46, 'wood'], planter0: [0.45, 0.45, 0.6, 'stone'], planter1: [0.55, 0.25, 0.63, 'metal'], planter2: [0.45, 0.45, 0.6, 'stone'], link: [0.14, 0.43, 2.9, 'metal'], newsstand: [1.85, 0.9, 2.7, 'metal'], scroll0: [0.18, 0.18, 8.2, 'metal'], scroll1: [0.18, 0.18, 8.2, 'metal'], stonewall: [2.4, 0.18, 0.46, 'stone'], lowwall: [1.25, 0.16, 0.46, 'stone'], bell: [0.32, 0.32, 0.58, 'metal'], ballpost: [0.12, 0.12, 0.98, 'metal'], sigpost0g: [0.17, 0.17, 5.8, 'metal'], sigpost1g: [0.17, 0.17, 5.8, 'metal'], shortpostg: [0.1, 0.1, 3.2, 'metal'], sigpost0: [0.17, 0.17, 5.8, 'metal'], sigpost1: [0.17, 0.17, 5.8, 'metal'], shortpost: [0.1, 0.1, 3.2, 'metal'], cart0: [0.95, 0.43, 1, 'metal'], boulder: [0.55, 0.42, 0.62, 'stone'], cart1: [1.5, 0.8, 2.6, 'metal'], cart2: [0.95, 0.43, 1.25, 'metal'], cart3: [1.5, 0.8, 2.6, 'metal'], steamstack: [0.35, 0.35, 2.9, 'metal'], callbox: [0.21, 0.21, 2.1, 'metal'], gasvent: [0.3, 0.17, 2.2, 'metal'], steelpost: [0.15, 0.15, 1.1, 'metal'], busstop: [0.08, 0.08, 3, 'metal'], busfare: [0.21, 0.28, 1.7, 'metal'], moped0: [0.8, 0.22, 1, 'metal'], moped1: [0.85, 0.22, 1.1, 'metal'], cargobike: [0.55, 1.5, 1.85, 'metal'], skip0: [1.12, 2.5, 1.5, 'metal'], skip1: [1.12, 2.5, 1.55, 'metal'], tank: [1.75, 1.75, 6, 'wood'], hvac: [1.05, 0.65, 1.3, 'metal'], stack: [0.48, 0.3, 1.8, 'stone'], cool: [0.5, 0.5, 0.9, 'metal'] };
  // is there a house on this side of the road within a few steps? (garbage bags are put out in front of one, not on a median or a verge)
  function house(x, z) {
    var C = RP.City, k = C.kind(x, z), i, d; if (k !== 1 && k !== 3 && k !== 5 && k !== 6) return false;
    for (i = 0; i < 12; i++) for (d = 1; d < 10; d++) { var X = x + Math.sin(i * TAU / 12) * d, Z = z + Math.cos(i * TAU / 12) * d; k = C.kind(X, Z); if (k === 0) break; if (k === 3 || k === 255 || C.height(X, Z) > 2) return true; } return false;
  }
  // A lane whose cars would run into something here: 1.15 m either side of its middle, on the ground. The City's list puts lamps by the kerbs of its own map; where lanes were laid anew (the FDR Drive and its
  // ramps) some stood right in one. m: another width. B.beside moves a place to the nearest free spot up to 4 m to the side, or gives null (tests/cars-posts.js looks for what is left)
  function lane(x, z, m) { var L = RP.Roads.near(x, z, 16), i, j; for (i = 0; i < L.length; i++) { var h = L[i], e = h.e; if (!e.ok || h.d > Math.abs(h.side) + 0.4 || e.deck && RP.Roads.at(e, h.s, 0, _at).y > 2.5) continue; for (j = 0; j < e.f.length + e.r.length; j++) if (Math.abs(h.side - (j < e.f.length ? e.f[j] : e.r[j - e.f.length])) < (m || 1.15)) return h; } return null; }
  var _at = {}; B.lane = lane; B.beside = function (x, z) {
    var h = lane(x, z), d, s; if (!h) return [x, z]; var a = RP.Roads.at(h.e, h.s, 0, {}).yaw, nx = Math.cos(a), nz = -Math.sin(a); for (d = 0.3; d < 4.1; d += 0.3) for (s = -1; s < 2; s += 2) { var X = x + nx * d * s, Z = z + nz * d * s; if (!lane(X, Z) && RP.City.height(X, Z) < 1) return [X, Z]; } return null;
  };
  B.clear = [];   // places a landmark keeps free of street things: [x, z, half the side]
  B.more = [];    // what a landmark adds of its own: function (tile, set), called while the tile's things are put together
  function tile(t) {
    var S = P.set(), T = t.props, R = M.rng((t.tx * 7919 + t.tz * 104729) & 0xffffff), C = RP.City, i, j, a; hh = RP.Flora.hash; RP.Subway.tile(t); if (RP.Records) { RP.Records.tile(t, free); RP.Paint.free(t); } t.stLamps = []; var lamps = [], busy = [];
    function each(k, fn) { var A = T[k]; if (A) for (var i = 0; i < A.length; i += 6) { if (k > 16 && A[i + 1] > 3 && C.height(A[i], A[i + 2]) < A[i + 1] - 3) continue; if (k > 4 && k < 16 && k !== 7 && k !== 13 && C.kind(A[i], A[i + 2]) === 4 && !taken(A[i], A[i + 2])) continue; if (k > 3 && k < 11 && k !== 7 && RP.Rooms && RP.Rooms.front && RP.Rooms.front(A[i], A[i + 2], 6)) continue; fn(A[i], A[i + 1], A[i + 2], A[i + 3], A[i + 4], A[i + 5]); } }   // (17 and up stand on roofs: gone with a building that a landmark took out)
    var no = B.clear.filter(function (c) { return c[0] > t.x0 - 9 && c[0] < t.x0 + 265 && c[1] > t.z0 - 9 && c[1] < t.z0 + 265; });
    function add(m, x, y, z, yaw, s, sy, tint, slot, way) { if (y < 1 && SOLID[m] && m.indexOf('sigpost') !== 0 && m !== 'lamp' && m !== 'crook' && m.indexOf('scroll') !== 0 && lane(x, z)) return -1; if (bare(x, z)) return -1; if (RP.Highway) m = RP.Highway.swap(m, x, z); if (y < 1 && RP.Bikeway && m.indexOf('sigpost') !== 0 && RP.Bikeway.on(x, z, 0.1)) return -1; return S.add(m, x, y, z, yaw, s, sy, tint, slot, way); }
    function bare(x, z) { for (var i = 0; i < no.length; i++) if (Math.abs(no[i][0] - x) < no[i][2] && Math.abs(no[i][1] - z) < no[i][2]) return true; return false; }
    // the junctions first: their posts carry the lamps that would stand next to them
    var near = [], posts = [];
    return C.parts([function () {   // (in parts, a frame each: js/city/city.js)
    near = RP.Roads.N.length ? junctions(t) : [];
    near.forEach(function (n) { posts = posts.concat(corner(n, add)); });
    }, function () {
    each(2, function (x, y, z, yaw, v) {
      if (bare(x, z)) return;   // (no lamp, no light)
      var dk = RP.Roads.deck(x, z, 13); if (dk != null && dk > 2.5) { t.stLamps.push(x, dk - 1.2, z, v > 0.5 ? 3 : 0); return; }   // (under a raised road the light hangs from it: a post would come up through its lanes, as it did on the FDR Drive at 23rd Street)
      if (RP.Highway && RP.Highway.lamp(x, z, y, v > 0.5 ? 3 : 0, t, add)) { busy.push([x, z]); return; }
      for (var i = 0; i < posts.length; i++) { var p = posts[i], d = Math.hypot(p.x - x, p.z - z); if (d < 7) { if (p.big && !p.lamp) { p.lamp = true; add('lampTop', p.x, 0.15, p.z, yaw); t.stLamps.push(p.x + Math.sin(yaw) * 2.28, 9.2, p.z + Math.cos(yaw) * 2.28, v > 0.5 ? 3 : 0); } if (d < 4.5 || p.big) return; } }
      var at = B.beside(x, z); if (!at) { t.stLamps.push(x, 9.2, z, v > 0.5 ? 3 : 0); return; } x = at[0]; z = at[1]; var old = !v && B.old(x, z) || IRONS.some(function (r) { return x > r[0] && z > r[1] && x < r[2] && z < r[3]; }); add(old ? 'crook' : 'lamp', x, y, z, yaw); t.stLamps.push(x + Math.sin(yaw) * (old ? 1.05 : 2.28), old ? 6.55 : 9.2, z + Math.cos(yaw) * (old ? 1.05 : 2.28), old ? 1 : v > 0.5 ? 3 : 0); busy.push([x, z]);
    });
    }, function () {
    each(1, function (x, y, z, yaw) { for (var A = T[1], n = 0; n < A.length && (A[n] !== x || A[n + 2] !== z); n += 6) if (Math.hypot(A[n] - x, A[n + 2] - z) < 6) return; add('hydrant', x, y, z, yaw); if (hh(x, z, 3) < 0.45) { var s = Math.sin(yaw), c = Math.cos(yaw); [-0.75, 0.75].forEach(function (o) { add('guardpipe', x + c * o + s * 0.1, y, z - s * o + c * 0.1, 0); }); } });
    each(4, function (x, y, z, yaw) { add('basket', x, y, z, yaw + hh(x, z, 1) * 6, 1, 1, P.tint.apply(null, hh(x, z, 2) < 0.7 ? [1, 1, 1] : [0.8, 0.85, 0.9])); });
    each(5, function (x, y, z, yaw) { add('newsstand', x, y, z, yaw, 1, 1, null, Math.floor(hh(x, z, 1) * 8)); });
    each(6, function (x, y, z, yaw) { add('shelter', x, y, z, yaw, 1, 1, null, Math.floor(hh(x, z, 1) * 8)); });
    RP.Subway.put(t, add, word);
    each(8, function (x, y, z, yaw) { add('mailbox', x, y, z, yaw); });
    }, function () {
    each(9, function (x, y, z, yaw, v) { if (!house(x, z)) return; add('bags' + v % 3, x, y, z, yaw, 0.92 + hh(x, z, 1) * 0.2); });
    each(10, function (x, y, z, yaw, v) { add('news' + v % 3, x, y, z, yaw); });
    each(11, function (x, y, z, yaw) { add('meter', x, y, z, yaw); });
    each(12, function (x, y, z, yaw) { add('rack', x, y, z, yaw); var q = hh(x, z, 1); [[0.16, q < 0.62], [-0.18, q < 0.24]].forEach(function (e, i) { if (!e[1]) return; var c = [[0.03, 0.03, 0.035], [0.35, 0.03, 0.03], [0.03, 0.10, 0.28], [0.45, 0.45, 0.43], [0.02, 0.18, 0.12], [0.55, 0.28, 0.02], [0.03, 0.03, 0.035]][Math.floor(hh(x, z, 5 + i) * 7)]; bike(S, x + Math.cos(yaw) * e[0], y, z - Math.sin(yaw) * e[0], yaw + Math.PI / 2 + (i ? Math.PI : 0), c, i ? -0.06 : 0.05); }); });
    each(13, function (x, y, z, yaw) { add('bench', x, y, z, yaw); });
    each(14, function (x, y, z, yaw, v) { v %= 3; add('planter' + v, x, y, z, yaw); var c = Math.cos(yaw), s = Math.sin(yaw), f = ['bedPink', 'bedWhite', 'bedYellow', 'bedRed'][Math.floor(hh(x, z, 2) * 4)]; if (v === 1) { add('box', x - c * 0.27, y + 0.5, z + s * 0.27, 0, 0.62); add('box', x + c * 0.27, y + 0.5, z - s * 0.27, 1, 0.62); } else { add(hh(x, z, 3) < 0.4 ? 'box' : 'bush', x, y + 0.5, z, yaw, 0.55); add(f, x, y + 0.5, z, yaw, 0.72); } });
    each(15, function (x, y, z, yaw) { add('link', x, y, z, yaw, 1, 1, null, Math.floor(hh(x, z, 1) * 8)); });
    each(16, function (x, y, z, yaw, v) { add('signpole' + v % 3, x, y, z, yaw); });
    }, function () {
    each(17, function (x, y, z, yaw, v) { add('tank', x, y, z, yaw, 0.88 + v / 255 * 0.3, null, P.tint(0.8 + hh(x, z, 1) * 0.5, 0.8 + hh(x, z, 1) * 0.42, 0.8 + hh(x, z, 1) * 0.36)); });
    each(18, function (x, y, z, yaw, v1, v2) { var w = Math.max(v1, v2, 8) / 10; if (w > 1.4 && hh(x, z, 1) < 0.35 && roofed(x, y, z, 2.6)) add('hvac', x, y, z, yaw, Math.min(1.3, w / 2)); else add('cool', x, y, z, yaw, w, Math.min(w, 2.6)); });
    each(19, function (x, y, z, yaw) { add(hh(x, z, 1) < 0.5 ? 'vent' : 'pipe', x, y, z, yaw, 0.8 + hh(x, z, 2) * 0.6); });
    each(21, function (x, y, z, yaw) { add('stack', x, y, z, yaw, 0.85 + hh(x, z, 2) * 0.3); });
    each(22, function (x, y, z, yaw) { add('dish', x, y, z, yaw); });
    }, function () {
    extras(t, near, add, R); t.gr = [];
    }, function () {
    plazas(t, add); if (RP.Dining) RP.Dining.put(t, add); near.forEach(function (n) { docks(n, t, S, add); }); CANAL.forEach(function (q) { if (q[1] >= t.x0 && q[1] < t.x0 + 256 && q[2] >= t.z0 && q[2] < t.z0 + 256) add(q[0], q[1], q[4] ? 0.65 : 0.15, q[2], q[3], q[4]); }); if (RP.Paint && RP.Paint.posts) RP.Paint.posts(t, function (x, z) { add('flex', x, 0, z, 0); }); boxes(t, near, S, add);
    }, function () {
    B.more.forEach(function (f) { f(t, S); });
    }, function () {
    P.put('prop ' + t.k, S); RP.Carts.dress(S); if (t.near) solids(t, S, P.sets['tree ' + t.k]); t.stLamps = new Float32Array(RP.Overpass ? RP.Overpass.lamps(t.stLamps) : t.stLamps); nameAt = 0;
    }]);
  }
  function bike(S, x, y, z, yaw, c, lean) { return S.add('bike', x, y, z, yaw, 1, 1, P.tint(c[0], c[1], c[2]), 2000 + lean, yaw); }
  B.lamps = function (t) { return t.stLamps; };
  var grid = null;
  function junctions(t) {
    if (!grid) { grid = {}; RP.Roads.N.forEach(function (n) { var k = Math.floor(n.x / 256) + '_' + Math.floor(n.z / 256); (grid[k] = grid[k] || []).push(n.i); }); }
    return grid[t.k] || [];
  }
  var BIG = /^([EW] )?Houston St$|^Canal St$|^Delancey St$/;   // (where the cross street's name hangs large from the arms, as in photographs)
  // one junction: posts, arms, lights, names. Returns its posts
  function corner(n, add) {
    var J = RP.Roads.N[n], K = B.corners(n), A = J.arms, posts = [], y = 0.15; if (!K.length || A.length < 2) return posts;
    var W = A.map(function (a) { return a.e.name; }).filter(function (v, i, l) { return l.indexOf(v) === i; }); if (W.length < 2 && !J.sig) return posts;
    function post(k, big, yaw, short) { var c = K[k]; if (c.post) { return c.post; } c.post = { x: c.x, z: c.z, big: big, k: k, lamp: false }; add(big ? (short ? 'sigpost1' : 'sigpost0') : 'shortpost', c.x, y, c.z, yaw || 0); posts.push(c.post); return c.post; }
    K.forEach(function (c) { c.post = null; });
    if (J.sig) {
      // for everybody who drives up to it: a light on an arm from the far right corner, another on the post at the far left
      A.forEach(function (a) {
        if (!a.into || a.c !== 1 && a.c !== 2) return; var tx = -a.ux, tz = -a.uz, right = -1, left = -1, br = 0.5, bl = 0.5, face = Math.atan2(a.ux, a.uz), slot = RP.Roads.lamp(J, a.e, a.c);
        K.forEach(function (c, i) { var f = (c.x - J.x) * tx + (c.z - J.z) * tz, r = (c.x - J.x) * -tz + (c.z - J.z) * tx; if (f < 1) return; if (r > br) { br = r; right = i; } if (-r > bl) { bl = -r; left = i; } });
        if (right >= 0 && !(K[right].post && K[right].post.big)) { var yaw = Math.atan2(tz, -tx), short = br < 6.2, l = short ? 3.55 : 5.45, c = K[right]; post(right, true, yaw, short); add('sighead', c.x + Math.sin(yaw) * l + Math.sin(face) * 0.12, y + 5.1, c.z + Math.cos(yaw) * l + Math.cos(face) * 0.12, face, 1, 1, null, slot); if (!short && a.r + a.l > 13) add('sighead', c.x + Math.sin(yaw) * 2.6 + Math.sin(face) * 0.12, y + 4.95, c.z + Math.cos(yaw) * 2.6 + Math.cos(face) * 0.12, face, 1, 1, null, slot); a.done = right;
          if (!short) { var nm = W.filter(function (v) { return v !== a.e.name; }); if (nm.length && W.some(function (v) { return BIG.test(v); }) && named(A.filter(function (q) { return q.e.name === nm[0]; })[0].e)) add('hangname', c.x + Math.sin(yaw) * 4.02 + Math.sin(face) * 0.09, y + 5.22, c.z + Math.cos(yaw) * 4.02 + Math.cos(face) * 0.09, face, 1, 1, null, 0, word(nm[0])); } }
        else left = left >= 0 ? left : right;
        if (left >= 0) (J.more = J.more || []).push([left, face, slot]);
      });
      (J.more || []).forEach(function (q) { var c = K[q[0]]; if (!c.post) post(q[0], true, Math.atan2(-c.dx, -c.dz), true); if (c.post.big) c.post.head = true; if (c.post.big) add('sighead', c.x + Math.sin(q[1]) * 0.3, y + 3.5, c.z + Math.cos(q[1]) * 0.3, q[1], 0.92, 0.92, null, q[2]); }); J.more = null;
      // for people on foot: one faces each crossing from its far side
      K.forEach(function (c, i) { [[c.i, 1], [c.j, -1]].forEach(function (q, h) { var a = q[0], fx = a.uz * q[1], fz = -a.ux * q[1]; if (a.c !== 1 && a.c !== 2) return; post(i, false); add('pedhead', c.x + fx * 0.2, y + 2.35 + (h ? 0.02 : 0), c.z + fz * 0.2, Math.atan2(fx, fz), 1, 1, null, RP.Roads.lamp(J, a.e, a.c)); }); });
    }
    // stop signs: on the right of whoever has to stop
    A.forEach(function (a) { if (a.c !== 3 || !a.into) return; var r = a.l + 0.75, s = a.s + 1.6, x = J.x + a.ux * s + a.uz * r, z = J.z + a.uz * s - a.ux * r, k = RP.City.kind(x, z); if (k !== 1 && k !== 6 && k !== 2) { r += 0.8; x = J.x + a.ux * s + a.uz * r; z = J.z + a.uz * s - a.ux * r; k = RP.City.kind(x, z); if (k !== 1 && k !== 6) return; } add('stop', x, y, z, Math.atan2(a.ux, a.uz)); posts.push({ x: x, z: z }); });
    // names: two blades on two corners across from each other
    var done = 0; K.forEach(function (c, i) {
      if (done > 1 || K.length > 2 && i % 2 !== (K[0].post && K[0].post.big ? 0 : K[1].post && K[1].post.big ? 1 : 0)) return; if (!named(c.i.e) && !named(c.j.e) || c.i.e.name === c.j.e.name) return; done++; var p = post(i, false), h = p.big ? 3.05 : 2.88;
      var up = 0; [c.i, c.j].forEach(function (a) { if (!named(a.e)) return; var zh = B.chinese(a.e.name, c.x, c.z); add(zh ? 'blade2' : 'blade', c.x, y + h + up + (zh ? 0.065 : 0), c.z, Math.atan2(-a.uz, a.ux), 1, 1, null, 0, word(zh || B.tone(c.x, c.z) + a.e.name)); up += zh ? 0.39 : 0.26; });
      if (!J.sig) oneway(c, 2.47, -0.34);
    });
    // one way: along the front of a street that goes one way only; at a signal high on its posts, over the names (or over the light that hangs there)
    function oneway(c, h, step) { [c.i, c.j].forEach(function (a, k) { var e = a.e; if (e.f.length && e.r.length || !e.f.length && !e.r.length || e.kind === 'park') return; var d = a.from ? 1 : -1, ax = a.ux * d, az = a.uz * d, s = k ? 1 : -1, fx = -a.uz * -s, fz = a.ux * -s; if (fx * c.dx + fz * c.dz > 0) { fx = -fx; fz = -fz; } var rx = fz, rz = -fx; add(rx * ax + rz * az > 0 ? 'oneway0' : 'oneway1', c.x + fx * 0.12, y + h + step * k, c.z + fz * 0.12, Math.atan2(fx, fz)); }); }
    if (J.sig) { done = 0; K.forEach(function (c) { if (done < 2 && c.post && c.post.big) { done++; oneway(c, c.post.head ? 4.62 : 3.6, 0.37); } }); }
    return posts;
  }
  // food carts at busy corners, steam stacks over the avenues' steam pipes (below 96th Street in Manhattan)
  function extras(t, near, add, R) {
    near.forEach(function (n) {
      var J = RP.Roads.N[n], K = B.corners(n); if (!J.sig || !K.length || !J.arms) return; var big = J.arms.filter(function (a) { return a.e.w > 14; }), manh = J.x < 1500 && J.z < 6600 && J.z > -3800, q = hh(J.x, J.z, 11);
      if (manh && big.length && J.z < 2600 + 3600 * (q < 0.5 ? 1 : 0) && q < 0.34) { var f0 = Math.floor(q * 97), w = 5.5 + 5 * hh(J.x, J.z, 12), h;
        for (h = 0; h < K.length * 2; h++) {   // (the next corner where the first has no room: a cart stands on the sidewalk with room to walk behind it, never on the road)
          var c = K[(f0 + (h >> 1)) % K.length], a = c.i.e.w > c.j.e.w === !(h & 1) ? c.i : c.j, x = c.x + a.ux * w, z = c.z + a.uz * w, cb = RP.Flora.curb(x, z); if (a.e.L < w + 6 || !cb || cb.d > 3.5) continue; var sn = Math.sin(cb.yaw), cs = Math.cos(cb.yaw), o = 1.25 - cb.d; x -= sn * o; z -= cs * o;
          if (![[0, 0], [1.7, 0], [-1.7, 0], [0, -2.3], [1.7, -2.3], [-1.7, -2.3]].every(function (p) { return WALKS[RP.City.kind(x + cs * p[0] + sn * p[1], z - sn * p[0] + cs * p[1])]; }) || !free(t, x, z, 2.6)) continue;
          var v = hh(J.x, J.z, 15), board = v < 0.45; add(q < 0.17 ? v * 7 % 1 < 0.65 ? 'cart1' : 'cart1b' : ['cart0', 'cart0b', 'cart0c'][v * 7 % 1 < 0.45 ? 0 : v * 7 % 1 < 0.85 ? 1 : 2], x, 0.15, z, cb.yaw);
          if (board) { o = q < 0.17 ? 2.5 : 1.75; x += cs * o - sn * 0.35; z -= sn * o + cs * 0.35; if (WALKS[RP.City.kind(x, z)]) add('cartboard', x, 0.15, z, cb.yaw + 1.2); } break;
        } }
      if (manh && big.length && hh(J.x, J.z, 13) < 0.09) { a = big[0]; var s = a.s + 14, off = (a.r - a.l) / 2 + (hh(J.x, J.z, 14) - 0.5) * 2; if (a.e.L < s + 20) return; x = J.x + a.ux * s - a.uz * off; z = J.z + a.uz * s + a.ux * off; if (RP.City.kind(x, z) !== 0) return; add('steamstack', x, 0, z, 0); [[1.1, 0.4], [-1.1, 0.3], [0.2, 1.3], [-0.1, -1.4]].forEach(function (e, i) { add('cone', x + e[0], 0, z + e[1], i); }); (t.stSteam = t.stSteam || []).push(x, 2.9, z); }
    });
  }
  // Broadway's plazas (Times Square to Union Square): tables and chairs in groups, some under parasols, and granite blocks where they meet the road
  var BWAY = [[-40, -420], [0, 0], [240, 850], [600, 1800], [765, 2330]];
  function broadway(x, z) { for (var i = 1; i < BWAY.length; i++) { var a = BWAY[i - 1], b = BWAY[i]; if (z >= a[1] && z < b[1]) return Math.abs(x - a[0] - (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) < 48; } return false; }
  // what others furnish: the squares of RP.Parks, and the middle of Times Square (landmarks/timessquare.js)
  function taken(x, z) { if (x > -47 && x < -3 && z > -160 && z < -18) return true; var K = RP.Parks && RP.Parks.by; for (var k in K) { var b = K[k].b; if (b && x > b[0] - 1 && x < b[2] + 1 && z > b[1] - 1 && z < b[3] + 1) return true; } return false; }
  function plazas(t, add) {
    if (t.x0 > 800 || t.x0 < -400 || t.z0 > 2330 || t.z0 < -700) return; var K = t.kinds, i, j, tb = []; function kd(x, z) { return K[clamp(Math.floor((z - t.z0) * 2), 0, 511) * 512 + clamp(Math.floor((x - t.x0) * 2), 0, 511)]; }
    function all(x, z, r) { for (var a = 0; a < 8; a++) if (kd(x + Math.sin(a * 0.785) * r, z + Math.cos(a * 0.785) * r) !== 6) return false; return kd(x, z) === 6; }
    for (j = 0; j < 80; j++) for (i = 0; i < 80; i++) {
      var X = t.x0 + i * 3.2, Z = t.z0 + j * 3.2, x = X + 0.5 + hh(X, Z, 91) * 2.2, z = Z + 0.5 + hh(X, Z, 92) * 2.2; if (kd(x, z) !== 6 || !broadway(x, z) || taken(x, z) || Math.min(x - t.x0, z - t.z0, t.x0 + 256 - x, t.z0 + 256 - z) < 1.1) continue;   // (off the tile's edge: the next tile's tables may be there)
      var g = hh(Math.floor(X / 13), Math.floor(Z / 13), 93), q = hh(X, Z, 94), c = hh(Math.floor(X / 40), Math.floor(Z / 40), 95) < 0.6 ? 0 : 1;
      if (g < 0.62 && q < 0.75 && all(x, z, 1.9) && free(t, x, z, 1.6) && !tb.some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < 2.3; }) && tb.push([x, z])) add('bistro' + (c + (q < 0.2 ? 2 : 0)), x, 0.15, z, hh(X, Z, 96) * TAU, 1);
    }
    // along the road: a block every 2.4 m
    for (j = 0; j < 512; j += 5) for (i = 0; i < 512; i += 5) { if (K[j * 512 + i] !== 6) continue; x = t.x0 + i / 2; z = t.z0 + j / 2; if (!broadway(x, z)) continue; var cb = RP.Flora.curb(x, z); if (!cb || cb.d > 2.4 || cb.d < 0.2) continue; x += Math.sin(cb.yaw) * (cb.d - 0.75); z += Math.cos(cb.yaw) * (cb.d - 0.75); if (kd(x, z) !== 6 || taken(x, z) || t.gr.some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < 2.35; }) || !free(t, x, z, 1)) continue; t.gr.push([x, z]); add('granite', x, 0.15, z, cb.yaw, 1); }
  }
  // the triangle where Canal Street meets the Bowery: benches with their backs to the side street, planters towards Canal (our own arrangement)
  var CANAL = []; [11, 15.5, 20, 26, 30.5].forEach(function (d) { CANAL.push(['bench', 1476 + 0.793 * d - 0.609 * 3.4, 4441 + 0.609 * d + 0.793 * 3.4, -0.655]); }); [[1484, 4467.6], [1489, 4467.9], [1494, 4468.3], [1499, 4469]].forEach(function (q, i) { CANAL.push(['planter' + i % 2 * 2, q[0], q[1], 0]); CANAL.push([i % 2 ? 'bush' : 'bedYellow', q[0], q[1], i, 0.55]); }); [[1499, 4463], [1502.6, 4464.6]].forEach(function (q, i) { CANAL.push(['bistro2', q[0], q[1], i]); });
  // Something solid at every corner with signals, waist high or more, as on real ones: where the City's list and the rest leave a corner bare, a cabinet for
  // the signals (one to a junction), a mailbox or a row of news boxes, at the curb just past the crossing. (Also what a player hides behind in a fight.)
  var TALL = /^(mailbox|news\d|link|newsstand|shelter|shelterBare|cabinet|cart1|cart3)$/;
  var WALKS = { 1: 1, 4: 1, 5: 1, 6: 1 }; function stands(t, x, z) { var y = false; P.near(x, z, 1.1, function (s) { if (s.key !== 'prop ' + t.k && s.key !== 'loose') y = true; }); return y; }   // (what others have put there; not our own from the last time this tile was made)
  function boxes(t, near, S, add) {
    var t0 = performance.now(), C = RP.City, i, w, n0 = 0, G = {}, k0; for (i = 0; i < S.n; i++) { w = i * N; if (S.l[w + 4] > 0) { k0 = Math.floor(S.l[w] / 13) * 4096 + Math.floor(S.l[w + 2] / 13); (G[k0] = G[k0] || []).push(w); } }
    near.forEach(function (n) {
      var J = RP.Roads.N[n], K = B.corners(n), cab = false; if (!J.sig || !J.arms || J.x < -1500 || J.x > (J.z < 4600 ? 3200 : 2600) || J.z > 6700 || J.z < -3900) return; if (J.x > 300 && J.x < 600 && J.z > 5480 && J.z < 5790) return;   // (the memorial stays as it is)
      K.forEach(function (c, ci) {
        var L = [], gx = Math.floor(c.x / 13), gz = Math.floor(c.z / 13), a, b; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) if (G[k0 = (gx + a) * 4096 + gz + b]) L = L.concat(G[k0]);
        if (L.some(function (w) { return TALL.test(P.models[S.l[w + 7]].name) && Math.hypot(S.l[w] - c.x, S.l[w + 2] - c.z) < 8; })) return;
        var q = hh(c.x, c.z, 71), arms = q < 0.5 ? [[c.i, 1], [c.j, -1]] : [[c.j, -1], [c.i, 1]];
        for (var h = 0; h < 4; h++) for (var k = h & 1, soft = h > 1, v = soft ? 3.6 : 4.8; v < (soft ? 12 : 9.5); v += 0.6) {   // (the second time round: also on a plaza's paving, on a narrower sidewalk, closer to other things)
         
          var m = arms[k][0]; if (m.e.L < v + 5) break; var x = c.x + m.ux * v, z = c.z + m.uz * v, cb = RP.Flora.curb(x, z); if (!cb || cb.d > 3) continue; x += Math.sin(cb.yaw) * (cb.d - 0.62); z += Math.cos(cb.yaw) * (cb.d - 0.62);
          if (C.kind(x, z) !== 1 && !(soft && C.kind(x, z) === 6) || !WALKS[C.kind(x - Math.sin(cb.yaw) * (soft ? 1.6 : 2.1), z - Math.cos(cb.yaw) * (soft ? 1.6 : 2.1))] || x > -47 && x < -3 && z > -160 && z < -18 || stands(t, x, z) || !free(t, x, z, soft ? 1.1 : 1.5) || L.some(function (w) { return Math.hypot(S.l[w] - x, S.l[w + 2] - z) < (/^(deck|cart|shelter|newsstand|subway|lift|kiosk)/.test(P.models[S.l[w + 7]].name) ? 2.9 : 1.15); })) continue;
          var u = hh(c.z, c.x, 72), what = !cab && u < 0.42 ? 'cabinet' : u > 0.42 && u < 0.62 ? 'mailbox' : u < 0.2 || u > 0.82 ? 'news1' : 'news2'; if (what === 'cabinet') cab = true; add(what, x, 0.15, z, cb.yaw + (what === 'cabinet' ? Math.PI : 0)); n0++; return;
        }
      });
    }); t.stBoxMs = [n0, performance.now() - t0];
  }
  // the bicycle share: a row of docks along the curb of a wide sidewalk, near a big junction
  function docks(n, t, S, add) {
    var J = RP.Roads.N[n], q = hh(J.x, J.z, 21), K = B.corners(n); if (q > 0.42 || !K.length || !J.arms || J.x > 2600 || J.z < -3900) return; var c = K[Math.floor(q * 53) % K.length], a = c.i.e.w > c.j.e.w ? c.i : c.j, w = 13 + 6 * hh(J.x, J.z, 22), m = 8 + Math.floor(q * 28), i, l = [];
    if (a.e.L < w + m * 0.8 + 18) return; for (i = 0; i <= m; i++) { var x = c.x + a.ux * (w + i * 0.8), z = c.z + a.uz * (w + i * 0.8), cb = RP.Flora.curb(x, z); if (!cb || cb.d > 3 || !free(t, x, z, 0.9)) continue; x += Math.sin(cb.yaw) * (cb.d - 0.55); z += Math.cos(cb.yaw) * (cb.d - 0.55); var bx = x - Math.sin(cb.yaw) * 3.6, bz = z - Math.cos(cb.yaw) * 3.6, k = RP.City.kind(bx, bz); if (k !== 1 && k !== 6 || RP.City.kind(x, z) !== 1 || x < t.x0 || z < t.z0 || x > t.x0 + 256 || z > t.z0 + 256) continue; l.push([x, z, cb.yaw]); }
    if (l.length < 6) return; l.forEach(function (d, i) { if (!i) { add('dockpost', d[0], 0.15, d[1], d[2]); return; } add('dock', d[0], 0.15, d[1], d[2]); if (hh(d[0], d[1], 23) < 0.66) bike(S, d[0] - Math.sin(d[2]) * 0.72, 0.15, d[1] - Math.cos(d[2]) * 0.72, d[2], [0.0, 0.16, 0.30], 0); });
  }
  // roof all round, r metres out (nothing big hangs over an edge)
  function roofed(x, y, z, r) { for (var a = 0; a < 8; a++) if (Math.abs(RP.City.height(x + Math.sin(a * 0.785) * r, z + Math.cos(a * 0.785) * r) - y) > 1.2) return false; return true; }
  function free(t, x, z, r) { var ok = true; [1, 4, 5, 6, 7, 8, 9, 10, 15, 2, 0].forEach(function (k) { var A = t.props[k]; if (A && ok) for (var i = 0; i < A.length; i += 6) if (Math.hypot(A[i] - x, A[i + 2] - z) < (k === 7 || k === 6 || k === 5 ? r + 1.6 : k ? r : 1.6)) { ok = false; break; } }); return ok; }

  // ------------------------------------------------------------------ walls to bump into
  // Boxes in RP.W for what is solid, trees' trunks too: while the tile's walls are in as well (collide.js: 'near', 'far')
  function solids(t, S, trees) { for (var g = solidsIn(t, S, trees); !g.next().done; ); }
  function* solidsIn(t, S, trees) {      // (stops now and then: a tile has some hundred of them. Left where it is if the list has been thrown away meanwhile)
    if (t.stBoxes || !S) return; var L = t.stBoxes = [], a, i, w, b0 = 0;
    function box(s, i, x, y, z, hx, hz, h, yaw, mat, o) { var b = RP.W.addBox(Object.assign({ x: x, z: z, y0: y, y1: y + h, hx: hx, hz: hz, yaw: yaw, mat: mat, kind: 'street' }, o || {})); b.st = s; b.sti = i; b.shot = shot; L.push(b); return b; }
    for (var both = [S, P.sets['mid ' + t.k]], e = 0; e < 2; e++) { if (!(S = both[e])) continue; a = S.a; for (i = 0; i < S.n; i++) { if (L.length > b0 + 40) { yield 0; if (t.stBoxes !== L) return; b0 = L.length; } w = i * N; var m = P.models[a[w + 7]].name, q = SOLID[m], s = a[w + 4]; if (a[w + 4] <= 0) continue; if (q) box(S, i, a[w], a[w + 1], a[w + 2], q[0] * s, q[1] * s, q[2] * a[w + 5], a[w + 3], q[3], { cover: q[2] > 1 && q[0] > 0.3, see: q[2] < 1 });
      else if (/^deck\d/.test(m)) { c = Math.cos(a[w + 3]); n = Math.sin(a[w + 3]); box(S, i, a[w] + n * 1.15, 0, a[w + 2] + c * 1.15, 1.5, 1.15, 0.15, a[w + 3], 'wood', { see: true }); [-0.75, 0.75].forEach(function (o) { box(S, i, a[w] + n * 0.95 + c * o, 0.15, a[w + 2] + c * 0.95 - n * o, 0.31, 0.35, 0.75, a[w + 3], 'wood', { see: true }); }); }
      else if (m === 'shelter') { var c = Math.cos(a[w + 3]), n = Math.sin(a[w + 3]); box(S, i, a[w] - n * 0.7, a[w + 1], a[w + 2] - c * 0.7, 2.15, 0.05, 2.5, a[w + 3], 'glass', { see: true }); box(S, i, a[w] + c * 2.15 - n * 0.15, a[w + 1], a[w + 2] - n * 2.15 - c * 0.15, 0.07, 0.6, 2.4, a[w + 3], 'metal'); }
      else if ((q = RP.Subway.solid(m))) box(S, i, a[w] + Math.sin(a[w + 3]) * q[3], a[w + 1], a[w + 2] + Math.cos(a[w + 3]) * q[3], q[0], q[1], q[2], a[w + 3], 'metal', { see: q[2] < 2 }); } }
    if (trees) for (i = 0; i < trees.n; i++) { if (L.length > b0 + 40) { yield 0; if (t.stBoxes !== L) return; b0 = L.length; } w = i * N; m = P.models[trees.a[w + 7]]; if (m.far < 0) continue; var r = Math.max(0.09, m.r * trees.a[w + 4]); box(trees, i, trees.a[w], trees.a[w + 1], trees.a[w + 2], r, r, 5, 0, 'wood'); }
  }
  B.again = function (t) { if (!t.stBoxes) return; far(t); solids(t, P.sets['prop ' + t.k], P.sets['tree ' + t.k]); };   // (what stands in it has changed)
  function far(t) { if (t.stBoxes) RP.W.drop(t.stBoxes); t.stBoxes = null; }
  function drop(t) { far(t); P.drop('prop ' + t.k); }

  // ------------------------------------------------------------------ names: sixty-four at a time, those nearest you
  var nameAt = 0, slotOf = {}, slotBy = new Array(65).fill(''), used = new Array(65).fill(0), turn = 0;
  var isN = null;
  function names(x, z) {
    var L = [], ib = P.id.blade, ch = false; turn++; if (!isN) { isN = {}; P.models.forEach(function (m, i) { if (RP.Subway.worded.test(m.name)) isN[i] = 1; }); isN[ib] = 1; }
    P.near(x, z, 85, function (s, i, d) { var w = i * N, m = s.a[w + 7]; if (isN[m]) L.push([d, s.a, w]); }); L.sort(function (a, b) { return a[0] - b[0]; });
    var made = 0; L.forEach(function (q) { var id = q[1][q[2] + 9], t = TX[id], k = slotOf[t]; if (!t) return; if (!k) { if (made >= 6) { nameAt = 0.05; return; } for (var i = 1, b = 1; i <= 64; i++) { if (!slotBy[i]) { b = i; break; } if (used[i] < used[b]) b = i; } if (used[b] === turn) return; if (slotBy[b]) delete slotOf[slotBy[b]]; slotBy[b] = t; slotOf[t] = k = b; P.word(k, F.word(t)); made++; } used[k] = turn; if (q[1][q[2] + 8] !== k) { q[1][q[2] + 8] = k; ch = true; } });
    if (made) P.word(); if (ch) P.dirty();
    // those that lost their place go blank
    P.near(x, z, 260, function (s, i) { var w = i * N, m = s.a[w + 7]; if (isN[m] && s.a[w + 8] && slotOf[TX[s.a[w + 9]]] !== s.a[w + 8]) s.a[w + 8] = 0; });
  }

  // ------------------------------------------------------------------ steam, water, dust: soft puffs that turn to you, one draw
  var fx = B.fx = {}, FN = 320, fMesh, fA, fB, fC, fi = 0, now = 0;
  function fxMake() {
    var T = THREE, g = new T.InstancedBufferGeometry(); if (RP.R.qname === 'low') FN = 160; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    fA = new T.InstancedBufferAttribute(new Float32Array(FN * 4), 4); fB = new T.InstancedBufferAttribute(new Float32Array(FN * 4), 4); fC = new T.InstancedBufferAttribute(new Float32Array(FN * 4), 4); [fA, fB, fC].forEach(function (a) { a.setUsage(T.DynamicDrawUsage); }); for (var i = 0; i < FN; i++) fA.array[i * 4 + 3] = -99; g.setAttribute('pA', fA); g.setAttribute('pB', fB); g.setAttribute('pC', fC); g.instanceCount = FN;
    var m = fx.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uL: { value: new T.Vector3(1, 1, 1) } }, vertexShader: [
      // pA: place, birth · pB: speed, life · pC: size at first, growth, weight (m/s², down), kind (0 steam, 1 water, 2 dust) + brightness / 2
      'attribute vec4 pA, pB, pC; uniform float uT; varying vec2 vQ; varying vec4 vF; varying float vN;', 'void main(){ float a = uT - pA.w, k = a / pB.w; float kind = floor(pC.w); if (a < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }',
      ' float dr = kind == 1.0 ? 0.15 : 0.9; vec3 p = pA.xyz + pB.xyz * (1.0 - exp(-a * dr)) / dr; p.y -= 0.5 * pC.z * a * a; if (kind == 1.0) p.y = max(p.y, 0.05); float s = pC.x + pC.y * a; vec4 q = modelViewMatrix * vec4(p, 1.0); float r = fract(pA.x * 7.31 + pA.w * 3.7) * 6.28 + a * 0.4;',
      ' vec2 e = position.xy; if (kind == 1.0) { vec3 v = (modelViewMatrix * vec4(pB.xyz - vec3(0.0, pC.z * a, 0.0), 0.0)).xyz; vec2 d = normalize(v.xy + vec2(1e-3)); e = d * e.y * (1.6 + length(v.xy) * 0.42) + vec2(-d.y, d.x) * e.x; } else e = mat2(cos(r), sin(r), -sin(r), cos(r)) * e;',
      ' q.xy += e * s; gl_Position = projectionMatrix * q; vQ = position.xy; vF = vec4(kind, k, fract(pC.w) * 2.0, r); vN = clamp((-q.z - 0.4) / 1.4, 0.0, 1.0); }'].join('\n'), fragmentShader: [
      'uniform vec3 uL; varying vec2 vQ; varying vec4 vF; varying float vN; float h(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.85); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }',
      'void main(){ float d = 1.0 - dot(vQ, vQ); if (d <= 0.0) discard; float w = n(vQ * 2.2 + vF.w * 9.0) * 0.65 + n(vQ * 5.0 + vF.w * 5.0) * 0.35, a; vec3 c; if (vF.x < 0.5) { a = 0.42 * smoothstep(0.1, 0.9, d * (0.35 + w)) * smoothstep(0.0, 0.12, vF.y) * (1.0 - vF.y) * vF.z; c = uL * 0.95; } else if (vF.x < 1.5) { float st = n(vec2(vQ.x * 6.0 + vF.w * 7.0, vQ.y * 1.6 + vF.w * 3.0)) * 0.6 + n(vec2(vQ.x * 11.0 - vF.w * 4.0, vQ.y * 4.0)) * 0.4; a = smoothstep(0.42, 0.75, st * (0.55 + 0.75 * d)) * smoothstep(0.0, 0.25, d) * (0.85 - 0.6 * vF.y); c = uL * vec3(0.92, 0.98, 1.04) * (0.75 + 0.5 * st); } else { a = 0.6 * smoothstep(0.05, 0.8, d * (0.3 + w)) * (1.0 - vF.y); c = uL * vec3(0.55, 0.5, 0.44); }',
      ' gl_FragColor = vec4(c, a * vN); #include <tonemapping_fragment>'.replace(' #include', '\n#include'), '#include <encodings_fragment>'.replace('encodings', 'colorspace'), '}'].join('\n') });
    fMesh = new T.Mesh(g, m); fMesh.frustumCulled = false; fMesh.renderOrder = 8; fMesh.visible = false; RP.R.scene.add(fMesh);
  }
  // kind 0 steam, 1 water, 2 dust; place, speed (m/s), life (s), size (m), growth (m/s), weight, brightness 0 to 1
  fx.mesh = function () { return fMesh; };
  fx.puff = function (kind, x, y, z, vx, vy, vz, life, size, grow, g, k) { if (!fMesh) return; var o = fi * 4; fi = (fi + 1) % FN; fA.array.set([x, y, z, now], o); fB.array.set([vx, vy, vz, life], o); fC.array.set([size, grow, g || 0, kind + clamp(k == null ? 1 : k, 0, 1) * 0.499], o); fA.dirt = true; fx.until = Math.max(fx.until || 0, now + life); };

  // ------------------------------------------------------------------ things that give way
  // how: 'fly' tumbles off, 'fall' goes over where it stands, 'burst' (hydrant), 'glass' loses its panes; from what speed (m/s), what it takes off it
  var BREAK = { flex: ['fly', 0.8, 0.005, 'plastic', 2], bistro0: ['fly', 1.5, 0.03, 'metal', 16], bistro1: ['fly', 1.5, 0.03, 'metal', 16], bistro2: ['fly', 2, 0.05, 'metal', 30], bistro3: ['fly', 2, 0.05, 'metal', 30], bistro4: ['fly', 2, 0.05, 'metal', 30], bistro5: ['fly', 2, 0.05, 'metal', 30], cartboard: ['fly', 1, 0.01, 'metal', 6], dock: ['fly', 7, 0.1, 'metal', 80], dockpost: ['fall', 8, 0.14, 'metal'], basket: ['fly', 2.5, 0.03, 'metal', 14], bags0: ['bags', 1.5, 0.04, 'cloth'], bags1: ['bags', 1.5, 0.07, 'cloth'], bags2: ['bags', 1.5, 0.05, 'cloth'], cone: ['fly', 1, 0.005, 'plastic', 4], news0: ['fly', 5, 0.08, 'metal', 60], news1: ['fly', 6, 0.12, 'metal', 90], news2: ['fly', 7, 0.16, 'metal', 120], mailbox: ['fly', 8, 0.18, 'metal', 110], cabinet: ['fly', 8, 0.18, 'metal', 110], hydrant: ['burst', 6, 0.16, 'metal'], guardpipe: ['fall', 5, 0.05, 'metal'], meter: ['fly', 5, 0.08, 'metal', 60], rack: ['fall', 5, 0.04, 'metal'], bike: ['fly', 2, 0.02, 'metal', 14], ebike0: ['fly', 2, 0.04, 'metal', 34], ebike1: ['fly', 2, 0.04, 'metal', 36], moped0: ['fly', 3, 0.09, 'metal', 110], moped1: ['fly', 3, 0.09, 'metal', 115], cargobike: ['fly', 6, 0.2, 'metal', 190], bench: ['fly', 7, 0.12, 'metal', 80], parkbench: ['fly', 7, 0.14, 'wood', 90],
    planter0: ['fly', 9, 0.25, 'stone', 200], planter1: ['fly', 7, 0.16, 'metal', 110], planter2: ['fly', 9, 0.25, 'stone', 200], signpole0: ['fall', 4, 0.04, 'metal'], signpole1: ['fall', 4, 0.04, 'metal'], signpole2: ['fall', 4, 0.04, 'metal'], stop: ['fall', 4, 0.04, 'metal'], shortpost: ['fall', 6, 0.08, 'metal'], shortpostg: ['fall', 6, 0.08, 'metal'], scroll0: ['fall', 13, 0.38, 'metal'], scroll1: ['fall', 13, 0.38, 'metal'], sigpost0g: ['fall', 12, 0.34, 'metal'], sigpost1g: ['fall', 12, 0.34, 'metal'], lamp: ['fall', 11, 0.3, 'metal'], crook: ['fall', 13, 0.38, 'metal'], sigpost0: ['fall', 12, 0.34, 'metal'], sigpost1: ['fall', 12, 0.34, 'metal'], link: ['fall', 9, 0.28, 'glass'], cart0: ['fly', 5, 0.16, 'metal', 120], cart2: ['fly', 5, 0.16, 'metal', 120], cart1: ['fly', 11, 0.4, 'metal', 420], cart3: ['fly', 11, 0.4, 'metal', 420], busstop: ['fall', 5, 0.06, 'metal'], busfare: ['fly', 7, 0.16, 'metal', 110], callbox: ['fall', 9, 0.3, 'metal'], gasvent: ['fall', 9, 0.3, 'metal'], steamstack: ['fall', 5, 0.08, 'plastic'], shelter: ['glass', 3, 0.1, 'glass'], guard: ['gone', 3, 0.03, 'metal'], guardHoop: ['gone', 3, 0.03, 'metal'] };
  var loose = [], LS = null, LN = 48, water = [];
  function looseSet() { if (LS && P.sets.loose === LS) return; var s = P.set(), i; for (i = 0; i < LN; i++) s.add('cone', 0, -50, 0, 0, 0.0001); P.put('loose', s); LS = s; for (i = 0; i < LN; i++) LS.a[i * N + 4] = 0; LS.free = 0; }
  // a flying copy of a thing: it moves, turns about the upright and tips over (lean, about its foot)
  function throwIt(a, w, vx, vy, vz, spin, tip, model) {
    looseSet(); var i = LS.free++ % LN, o = i * N, k; for (k = 0; k < N; k++) LS.a[o + k] = a[w + k]; if (model != null) LS.a[o + 7] = P.id[model]; var yaw = Math.atan2(vx, vz); LS.a[o + 8] = 2000; LS.a[o + 9] = yaw;
    var L = { o: o, i: i, vx: vx, vy: vy, vz: vz, spin: spin, tip: tip, lean: 0, y0: RP.City.floor(a[w], a[w + 2]), h: P.models[LS.a[o + 7]].cy, rest: 0 }; loose = loose.filter(function (q) { return q.i !== i; }); loose.push(L); LS.cells = [{ b: 0, e: LN, x: a[w], z: a[w + 2], y: 1, hx: 60, hz: 60, r: 90, y0: -1, y1: 4, max: 330 }]; return L;
  }
  function gone(s, i) { s.a[i * N + 4] = 0; P.dirty(); }
  function unbox(s, i) { for (var k in RP.City.tiles) { var t = RP.City.tiles[k]; if (!t.stBoxes) continue; for (var j = t.stBoxes.length - 1; j >= 0; j--) { var b = t.stBoxes[j]; if (b.st === s && b.sti === i) { RP.W.drop(b); t.stBoxes.splice(j, 1); } } } }
  var REACH = { shelter: 2.4, news2: 0.95, news1: 0.7, bench: 1, parkbench: 1.1, cart1: 1.5, cart0: 0.95, cart3: 1.5, cart2: 0.95, bags1: 1, bags2: 0.9, bags0: 0.7, bike: 0.5, ebike0: 0.6, ebike1: 0.6, moped0: 0.7, moped1: 0.7, cargobike: 1.1, guard: 1.1, guardHoop: 1.1, planter1: 0.5, planter0: 0.45, planter2: 0.45, link: 0.4 };
  B.hit = function (x, z, r, speed, dx, dz, y, by) {
    var out = null, L = []; P.near(x, z, r + 2.5, function (s, i, d) { var m = P.models[s.a[i * N + 7]], b = BREAK[m.name]; if (s.key === 'loose' || !b || s.a[i * N + 4] <= 0 || s.a[i * N + 8] > 1900 && m.name !== 'bike') return; if (d > r + (REACH[m.name] || 0.25) || y != null && y > s.a[i * N + 1] + m.cy * 2.1) return; L.push([s, i, m.name, b]); });
    var dl = Math.hypot(dx || 0, dz || 0) || 1; dx = (dx || 0) / dl; dz = (dz || 0) / dl;
    L.forEach(function (q) {
      var s = q[0], i = q[1], b = q[3], a = s.a, w = i * N, X = a[w], Y = a[w + 1], Z = a[w + 2], name = q[2].replace(/^(sigpost\d|shortpost)g$/, '$1'); if (y == null && speed < b[1]) { out = out || { drag: 0, mat: b[3], solid: true }; out.solid = true; return; } if (y != null && b[0] !== 'glass' && b[0] !== 'burst' && b[0] !== 'bags' && name !== 'cone' && name !== 'basket') return;
      var ox = X - x, oz = Z - z, ol = Math.hypot(ox, oz) || 1, h = hh(X, Z, 1) - 0.5, v = Math.min(speed, 24), px = dx * 0.85 + ox / ol * 0.3, pz = dz * 0.85 + oz / ol * 0.3;
      if (b[0] === 'fly') { throwIt(a, w, px * v * 0.85, 1.2 + v * 0.16, pz * v * 0.85, h * 12, 5 + v * 0.3); gone(s, i); }
      else if (b[0] === 'fall') { var lamp = name.indexOf('sigpost') === 0 || name === 'lamp' || name === 'crook' || name.indexOf('scroll') === 0, yaw = Math.atan2(px, pz), rest = 1.5; topple(a, w, yaw, lamp ? 1.1 : 0.55, rest); gone(s, i); if (name.indexOf('sigpost') === 0 || name === 'shortpost') P.near(X, Z, 6.3, function (s2, j, d) { var n = P.models[s2.a[j * N + 7]].name.replace('sigheadg', 'sighead'), w2 = j * N; if (s2.key === 'loose' || s2.a[w2 + 4] <= 0) return; if ((n === 'sighead' || n === 'pedhead' || n === 'blade' || n.indexOf('oneway') === 0 || n === 'lampTop') && (d < 1 || name.indexOf('sigpost') === 0 && n === 'sighead')) { if (n === 'lampTop') topple(s2.a, w2, yaw, 1.1, rest); else throwIt(s2.a, w2, px * 3, 0, pz * 3, h * 5, 3); s2.a[w2 + 4] = 0; } }); }
      else if (b[0] === 'bags') { for (var k = 0; k < 3; k++) throwIt(a, w, (px + (k - 1) * 0.4 * pz) * v * (0.4 + k * 0.12), 1.5 + k * 0.6, (pz - (k - 1) * 0.4 * px) * v * (0.4 + k * 0.12), (k - 1) * 4, 0, 'bag1'); gone(s, i); }
      else if (b[0] === 'burst') { throwIt(a, w, px * v * 0.7, 3 + v * 0.1, pz * v * 0.7, h * 14, 9); gone(s, i); water.push({ x: X, y: Y, z: Z, t: 45, n: 0 }); }
      else if (b[0] === 'glass') { var g = P.id.shelterBare; if (a[w + 7] === g) return; a[w + 7] = g; P.dirty(); for (k = 0; k < 10; k++) fx.puff(1, X + (hh(X, k, 3) - 0.5) * 4, Y + 0.6 + hh(Z, k, 4) * 1.6, Z, dx * 2, 0.4, dz * 2, 0.7, 0.05, 0, 9.8, 1); }
      else gone(s, i);
      unbox(s, i); if (b[3] !== 'cloth') for (k = 0; k < 2; k++) fx.puff(2, X, Y + 0.3, Z, px * 2, 0.6, pz * 2, 0.8, 0.25, 0.7, 0, 1);
      RP.emit('broke', { kind: name, pos: new THREE.Vector3(X, Y, Z), by: by || null, mat: b[3] }); out = out || { drag: 0, mat: b[3], solid: false }; out.drag = Math.min(0.85, out.drag + b[2]); out.mat = b[3];
    });
    return out;
  };
  function topple(a, w, yaw, slow, rest) { var L = throwIt(a, w, 0, 0, 0, 0, 0); L.fall = slow; L.va = 0.5 / slow; L.end = rest; LS.a[L.o + 9] = yaw; L.vx = L.vz = 0; }
  function shot(x, y, z, dx, dz, by) { return B.hit(x, z, 0.12, 30, dx, dz, y, by); }
  // cars: a circle at whichever end goes first, before the car itself bumps into the boxes (cars step after us)
  function cars() {
    var L = RP.Vehicles && RP.Vehicles.list; if (!L) return;
    for (var i = 0; i < L.length; i++) { var v = L[i], q = v.v || 0, sp = Math.abs(q); if (sp < 1.4 || v.props || !v.ty || v.ty.water || v.pos.y > 1.5) continue; var s = Math.sin(v.yaw), c = Math.cos(v.yaw), d = q < 0 ? -1 : 1, e = v.ty.len / 2 - v.ty.wid / 2 + 0.25 + sp / 60, r = B.hit(v.pos.x + s * d * e, v.pos.z + c * d * e, v.ty.wid / 2 + 0.1, sp, s * d, c * d, null, v.driver || null); if (r && r.drag) v.v = q * (1 - r.drag); }
  }
  B.moving = function () { return loose.length; };
  B.step = function (dt) {
    RP.Carts.step();
    var i, k; cars(); var a = LS && LS.a;
    if (loose.length) { P.dirty(); for (i = loose.length - 1; i >= 0; i--) {
      var L = loose[i], o = L.o; if (L.fall) { L.va += Math.sin(Math.max(0.12, L.lean)) * 9 / L.fall * dt; L.lean += L.va * dt; if (L.lean >= L.end) { L.lean = L.end; if (L.va > 0.7) { L.va *= -0.18; } else { a[o + 8] = 2000 + L.lean; loose.splice(i, 1); continue; } } a[o + 8] = 2000 + Math.max(0.02, L.lean); continue; }
      L.vy -= 9.8 * dt; a[o] += L.vx * dt; a[o + 1] += L.vy * dt; a[o + 2] += L.vz * dt; a[o + 3] += L.spin * dt; L.lean += L.tip * dt;
      var f = L.y0 = RP.City.floor(a[o], a[o + 2]), low = f + (L.tip || L.lean ? Math.abs(Math.sin(L.lean)) * 0.28 : 0); if (a[o + 1] < low) { a[o + 1] = low; if (L.vy < 0) L.vy *= -0.28; var q = Math.exp(-dt * 5); L.vx *= q; L.vz *= q; L.spin *= q; var to = Math.round(L.lean / (Math.PI / 2)) * Math.PI / 2; L.tip *= Math.exp(-dt * 6); L.lean += (to - L.lean) * Math.min(1, dt * 6); L.rest += dt; }
      if (RP.W && RP.W.grid) { var b = RP.City.kind(a[o], a[o + 2]); if (b === 255 && L.y0 > -1) { a[o] -= L.vx * dt * 2; a[o + 2] -= L.vz * dt * 2; L.vx *= -0.3; L.vz *= -0.3; } }
      a[o + 8] = 2000 + L.lean; if (L.rest > 1.6) loose.splice(i, 1);
    } }
    for (i = water.length - 1; i >= 0; i--) { var W = water[i]; W.t -= dt; W.n += dt * (RP.R.qname === 'low' ? 34 : 75); while (W.n > 1) { W.n--; var r = Math.random() * TAU, u = Math.random(), p = clamp(W.t / 6, 0.15, 1); fx.puff(1, W.x + Math.cos(r) * 0.06, W.y + 0.1, W.z + Math.sin(r) * 0.06, Math.cos(r) * u * 1.15, (6.6 + Math.random() * 2.2) * p, Math.sin(r) * u * 1.15, 1.5, 0.10, 0.20, 9.8, 1); if (Math.random() < 0.05) fx.puff(0, W.x, W.y + 1.5, W.z, Math.cos(r), 1.5, Math.sin(r), 1.4, 0.4, 0.8, 0, 0.35); } if (W.t < 0) water.splice(i, 1); }
  };

  // ------------------------------------------------------------------ every frame
  var steamAt = 0, _l = new THREE.Vector3();
  B.frame = function (dt, sdt) {
    now += dt; var R = RP.R, e = P.eyeU.value, C = RP.City, k, t, i; nameAt -= dt; if (nameAt <= 0) { nameAt = 0.5; names(e.x, e.z); }
    if ((steamAt -= dt) < 0) { steamAt = 0.22; for (k in C.tiles) { t = C.tiles[k]; if (t.stSteam) for (i = 0; i < t.stSteam.length; i += 3) if (Math.hypot(t.stSteam[i] - e.x, t.stSteam[i + 2] - e.z) < 220) fx.puff(0, t.stSteam[i], t.stSteam[i + 1], t.stSteam[i + 2], 0.5 + Math.random() * 0.5, 1.7 + Math.random() * 0.6, 0.3 + Math.random() * 0.3, 4.2, 0.24, 0.55, -0.05, 0.9); } }
    if (!fMesh) return; fMesh.visible = (fx.until || 0) > now; fx.mat.uniforms.uT.value = now; if (fA.dirt) { fA.dirt = false; fA.needsUpdate = fB.needsUpdate = fC.needsUpdate = true; }
    var s = R.sun, h = R.hemi || R.amb, n = RP.night || 0; _l.set(1, 1, 1).multiplyScalar(0.12 + 0.5 * (1 - n)); if (s && s.color) _l.multiply(new THREE.Vector3(0.6 + s.color.r * 0.4, 0.6 + s.color.g * 0.4, 0.6 + s.color.b * 0.4)); fx.mat.uniforms.uL.value.copy(_l);
  };
  B.init = function () { hh = RP.Flora.hash; RP.City.on('tile', tile); RP.City.on('drop', drop); RP.City.on('near', function (t) { return RP.City.steps(solidsIn(t, P.sets['prop ' + t.k], P.sets['tree ' + t.k])); }); RP.City.on('far', far); };
})();
