/* Leaf Sweep: the story "Weekly Garden" (id `weekly`, save `windrow:v1:weekly`). A new garden every week, the same for
   every player: the layout is made from the week's number, so nobody has to build a level by hand. A week starts on
   Monday at 00:00 UTC (WEEK0 below is the first Monday counted).

   How a week's garden is made (all from one seeded random stream, never Math.random):
   - a site of 3 x 2 or 2 x 3 walled plots, each 11 to 15 m a side;
   - a path through five of the plots (one of every simple path of five, picked by the seed): those are the five areas,
     in order, each with a gate into the next placed somewhere along the wall they share; the sixth plot is a cottage
     behind its walls (solid, no leaves);
   - each area's ground, leaf colours, name, one bin in a corner, chutes, trees, benches, maybe a hedge and one pond;
   - one of four lights (morning, overcast, golden, bright) and the week's place name from PLACES (a new one each week,
     all 16 before any repeats).
   Clearing the first area opens the second free; the others are bought, as in the other plain stories (story-kit.js
   also opens the next gate by itself if the player could otherwise get stuck).

   The save: when the page loads and the weekly save is from another week, it is removed before the engine reads it,
   so every week starts fresh (the week is kept in state.story.week). The time taken to clear the whole garden (play
   seconds, state.secs) is kept for the week in localStorage 'windrow:weekly' ({ w: week, t: seconds, n: weeks cleared,
   last: week of the last clear }) and shown on the HUD chip and the opening card.
   Testing: ?wk=<n> on localhost or in an automated browser plays week n instead (its save is wiped like any other week). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  if (!WR.storyKit) return;

  var DAY = 86400000, WEEK0 = Date.UTC(2026, 0, 5), KEY = 'windrow:v1:weekly', REC = 'windrow:weekly';
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;

  function weekNow() {
    var m = /[?&]wk=(\d{1,4})(?:&|$)/.exec(location.search), local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || navigator.webdriver;
    if (m && local) return +m[1];
    return Math.floor((Date.now() - WEEK0) / (7 * DAY));
  }
  var WEEK = weekNow(), ENDS = WEEK0 + (WEEK + 1) * 7 * DAY;

  // a new week: forget last week's garden before world.js loads the save
  try {
    var old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old && !(old.story && old.story.week === WEEK)) localStorage.removeItem(KEY);
  } catch (e) { try { localStorage.removeItem(KEY); } catch (e2) {} }

  function rng(seed) {   // mulberry32
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var r = rng(Math.imul(WEEK + 1, 2654435761) ^ 0x5eed);
  function pick(a) { return a[Math.floor(r() * a.length)]; }
  function range(a, b) { return a + r() * (b - a); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var PLACES = [
    ['Rectory Gardens', 'Jardines de la Rectoría'], ['Millpond Lane', 'Callejón del Molino'], ['Larkspur Court', 'Patio de las Espuelas'],
    ['Hazel Row', 'Hilera de los Avellanos'], ['Quarry Cottage', 'Casita de la Cantera'], ['Bramble End', 'Rincón de las Zarzas'],
    ['Heron Close', 'Pasaje de la Garza'], ['Willow Bank', 'Orilla de los Sauces'], ['Foxglove Yard', 'Patio de las Dedaleras'],
    ['Station House', 'Casa de la Estación'], ['Orchard Lodge', 'Casona del Huerto'], ['Copper Beech', 'El Haya Cobriza'],
    ['Tanner\'s Green', 'Prado del Curtidor'], ['Kestrel Farm', 'Granja del Cernícalo'], ['Lamplight Row', 'Hilera de los Faroles'],
    ['Chapel Garth', 'Huerto de la Capilla']
  ];
  var PLACE = PLACES[((WEEK * 7) % 16 + 16) % 16];   // 7 and 16 share no factor: every place once in 16 weeks

  var NAMES = {};
  NAMES[LAWN] = ['Front Lawn', 'Orchard', 'Long Border', 'Rose Walk', 'Back Paddock', 'Woodland Corner'];
  NAMES[PAVE] = ['Courtyard', 'Stable Yard'];
  NAMES[DECK] = ['Terrace', 'Boardwalk'];
  NAMES[GRAVEL] = ['Herb Garden', 'Kitchen Garden'];
  var PALS = shuffle([
    ['#d9a23a', '#cf7a2a', '#b8552a', '#e6c04e', '#9a5a2a'], ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'],
    ['#e6c84a', '#d4b13a', '#b9c248', '#e9d77a', '#a89a3c'], ['#b07a3c', '#96602c', '#c79a52', '#7d5630', '#d4ae6a'],
    ['#8e2f3a', '#a8402c', '#6f2a3a', '#c25a2e', '#7a3a24'], ['#e08a32', '#d9772a', '#c25a2e', '#e6a84a', '#a8402c'],
    ['#b9c248', '#d4b13a', '#a89a3c', '#e6c84a', '#8f8a34']
  ]);
  var LOOKS = [
    { exposure: 1.02, sun: { pos: [42, 26, 18], at: [0, 0, 0], color: '#fff0d0', intensity: 1.0, shadow: 34 }, hemi: { sky: '#c4dcf2', ground: '#94845e', intensity: 0.64 },
      fog: { color: '#e9e4cf', near: 45, far: 210 }, far: '#7d9a4e', sky: { stops: [[0, '#4a86c6'], [0.32, '#86b6e2'], [0.45, '#c3dcef'], [0.49, '#eef0e4'], [0.5, '#f3e7c8'], [1, '#e8dcb5']], clouds: 9 } },
    { exposure: 1.04, sun: { pos: [-20, 40, 30], at: [0, 0, 0], color: '#fff2da', intensity: 0.9, shadow: 36 }, hemi: { sky: '#cdd8e2', ground: '#8f8466', intensity: 0.72 },
      fog: { color: '#e4e0d4', near: 40, far: 200 }, far: '#7a8f52', sky: { stops: [[0, '#6f8fb0'], [0.3, '#9db4c9'], [0.45, '#cfd9df'], [0.49, '#e9e9e2'], [0.5, '#ece3cc'], [1, '#ddd2b6']], clouds: 16, cloud: 'rgba(250,250,248,.42)' } },
    { exposure: 0.98, sun: { pos: [-40, 20, 30], at: [0, 0, 0], color: '#ffd29a', intensity: 1.05, shadow: 38 }, hemi: { sky: '#b9cce6', ground: '#9a8060', intensity: 0.58 },
      fog: { color: '#efcf9e', near: 45, far: 210 }, far: '#6f8a48', sky: { stops: [[0, '#3c6aad'], [0.3, '#7aa2d4'], [0.44, '#c9c9d6'], [0.485, '#f0d6b0'], [0.5, '#f6c88e'], [1, '#e8b57e']], clouds: 10 } },
    { exposure: 1.0, sun: { pos: [36, 18, 30], at: [0, 0, 0], color: '#ffe6c2', intensity: 1.0, shadow: 40 }, hemi: { sky: '#b6cbe4', ground: '#8a7d66', intensity: 0.6 },
      fog: { color: '#d9dde0', near: 45, far: 220 }, far: '#6d8250', sky: { stops: [[0, '#2f5f9e'], [0.3, '#6c98c8'], [0.44, '#b6cbe0'], [0.49, '#e4e6e4'], [0.5, '#ecdfc6'], [1, '#d8ccb4']], clouds: 8 } }
  ];
  var LOOK = pick(LOOKS);

  // ---- the site: plots in a grid, centred on 0, 0
  var COLS = r() < 0.5 ? 3 : 2, ROWS = 5 - COLS, xs = [0], zs = [0], i, j, k;
  for (i = 0; i < COLS; i++) xs.push(xs[i] + Math.round(range(11, 15) * 2) / 2);
  for (i = 0; i < ROWS; i++) zs.push(zs[i] + Math.round(range(11, 15) * 2) / 2);
  var SW = xs[COLS], SH = zs[ROWS], ox = -Math.round(SW), oz = -Math.round(SH);
  ox = ox / 2; oz = oz / 2;
  xs = xs.map(function (v) { return v + ox; }); zs = zs.map(function (v) { return v + oz; });
  function cell(n) { var c = n % COLS, w = Math.floor(n / COLS); return { c: c, w: w, x0: xs[c], x1: xs[c + 1], z0: zs[w], z1: zs[w + 1] }; }
  function adj(a, b) { var A = cell(a), B = cell(b); return Math.abs(A.c - B.c) + Math.abs(A.w - B.w) === 1; }

  // every simple path through five of the six plots, then one of them
  var paths = [];
  (function walk(p) {
    if (p.length === 5) { paths.push(p.slice()); return; }
    for (var n = 0; n < COLS * ROWS; n++) if (p.indexOf(n) < 0 && (!p.length || adj(p[p.length - 1], n))) { p.push(n); walk(p); p.pop(); }
  })([]);
  var PATH = pick(paths), SPARE = -1;
  for (i = 0; i < COLS * ROWS; i++) if (PATH.indexOf(i) < 0) SPARE = i;
  var spare = cell(SPARE);

  // gates: on the wall each area shares with the next, 4.5 m or more from either end
  var gates = [], gateAt = {};   // gateAt['x:<z>:<x0>'] = [gap x...] for a wall piece along x at z starting at x0
  for (i = 0; i < 4; i++) {
    var A = cell(PATH[i]), B = cell(PATH[i + 1]), g;
    if (A.c === B.c) {   // one above the other: the wall runs along x
      var zw = A.w < B.w ? A.z1 : A.z0, gx = Math.round(range(A.x0 + 4.5, A.x1 - 4.5) * 2) / 2;
      g = { area: i + 1, axis: 'x', x: gx, z: zw, from: i }; (gateAt['x:' + zw + ':' + A.x0] = gateAt['x:' + zw + ':' + A.x0] || []).push(gx);
    } else {
      var xw = A.c < B.c ? A.x1 : A.x0, gz = Math.round(range(A.z0 + 4.5, A.z1 - 4.5) * 2) / 2;
      g = { area: i + 1, axis: 'z', x: xw, z: gz, from: i }; (gateAt['z:' + xw + ':' + A.z0] = gateAt['z:' + xw + ':' + A.z0] || []).push(gz);
    }
    gates.push(g);
  }

  // walls: the outside, then every inside edge in pieces one plot long (gaps where a gate is)
  var wallList = [['x', zs[0], xs[0] - 0.25, xs[COLS] + 0.25], ['x', zs[ROWS], xs[0] - 0.25, xs[COLS] + 0.25], ['z', xs[0], zs[0], zs[ROWS]], ['z', xs[COLS], zs[0], zs[ROWS]]];
  for (j = 1; j < ROWS; j++) for (i = 0; i < COLS; i++) wallList.push(['x', zs[j], xs[i] - 0.25, xs[i + 1] + 0.25, gateAt['x:' + zs[j] + ':' + xs[i]] || null]);
  for (i = 1; i < COLS; i++) for (j = 0; j < ROWS; j++) wallList.push(['z', xs[i], zs[j], zs[j + 1], gateAt['z:' + xs[i] + ':' + zs[j]] || null]);

  // the areas
  var REWARDS = [
    { reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', rewardTouch: 'Tap Run to sprint' },
    { reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', rewardTouch: 'Tap Kneel: hands gather twice as fast' },
    { reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again' },
    { reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away' },
    { reward: 'weeklyDone', rewardName: 'Garden of the week', rewardText: 'Every leaf is gone. A new garden comes on Monday' }
  ];
  var RATE = [1.3, 1.9, 2.6, 3.2, 4.4], COST = [0, 0, 180, 380, 700], used = {}, pondArea = 1 + Math.floor(r() * 4);
  var areas = PATH.map(function (n, ai) {
    var C = cell(n), m2 = (C.x1 - C.x0) * (C.z1 - C.z0);
    var ground = ai === 0 ? LAWN : pick([LAWN, LAWN, LAWN, PAVE, DECK, GRAVEL]);
    var list = ai === pondArea ? ['Pond Garden'] : NAMES[ground].filter(function (s) { return !used[s]; });
    if (!list.length) list = NAMES[LAWN].filter(function (s) { return !used[s]; });
    var name = list[0] === 'Pond Garden' ? list[0] : pick(list); used[name] = 1;
    var a = { id: 'a' + ai, name: name, x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1, ground: ground,
      leaves: Math.round(m2 * 2.9 / 10) * 10, units: Math.round(m2 * RATE[ai] / 10) * 10, cost: COST[ai], need: ai > 1 ? [ai - 1, 0.5] : null,
      bonus: Math.round(m2 * RATE[ai] * 0.25 / 10) * 10, dense: ai === 0 ? 1.15 : Math.round(range(1, 1.3) * 100) / 100, pal: PALS[ai % PALS.length] };
    if (ai === 0) { a.open = 1; a.opens = 1; }
    var w = REWARDS[ai]; for (var f in w) a[f] = w[f];
    return a;
  });

  // things in the areas: one bin in a corner, chutes, trees, benches, a hedge, the pond
  var taken = [], bins = [], chutes = [], trees = [], benches = [], hedges = [], POND = null;
  function free(x, z, rad) { for (var q = 0; q < taken.length; q++) { var t = taken[q]; if (Math.hypot(t[0] - x, t[1] - z) < t[2] + rad) return false; } return true; }
  function place(a, rad, margin) {
    for (var tries = 0; tries < 60; tries++) {
      var x = range(a.x0 + margin, a.x1 - margin), z = range(a.z0 + margin, a.z1 - margin);
      if (free(x, z, rad)) { x = Math.round(x * 4) / 4; z = Math.round(z * 4) / 4; taken.push([x, z, rad]); return [x, z]; }
    }
    return null;
  }
  gates.forEach(function (g) { taken.push([g.x, g.z, 3.6]); });
  var A0 = areas[0], SPAWN = { x: (A0.x0 + A0.x1) / 2, z: (A0.z0 + A0.z1) / 2 };
  taken.push([SPAWN.x, SPAWN.z, 3]);
  (function () {   // the pond first, so it always finds room
    var a = areas[pondArea], pr = Math.round(range(2.2, 2.9) * 10) / 10, pp = place(a, pr + 0.9, pr + 1.6);
    if (!pp) { pr = 1.8; pp = place(a, 2.4, 3.2); }
    if (pp) POND = { x: pp[0], z: pp[1], r: pr };
  })();
  areas.forEach(function (a, ai) {
    var corners = shuffle([[a.x0 + 0.95, a.z0 + 0.95], [a.x1 - 0.95, a.z0 + 0.95], [a.x0 + 0.95, a.z1 - 0.95], [a.x1 - 0.95, a.z1 - 0.95]]);
    for (k = 0; k < 4; k++) if (free(corners[k][0], corners[k][1], 1.2)) break;
    var cb = corners[Math.min(k, 3)]; bins.push({ area: ai, x: Math.round(cb[0] * 100) / 100, z: Math.round(cb[1] * 100) / 100 }); taken.push([cb[0], cb[1], 2.2]);
        var m2 = (a.x1 - a.x0) * (a.z1 - a.z0), nc = ai === 0 ? 0 : m2 > 170 ? 2 : 1;
    if (ai > 0 && m2 > 150 && r() < 0.5) {
      var len = Math.round(range(3, 4.5) * 2) / 2, h = place(a, len / 2 + 0.5, len / 2 + 2.4);
      if (h) hedges.push(r() < 0.5 ? [h[0] - len / 2, h[0] + len / 2, h[1] - 0.45, h[1] + 0.45] : [h[0] - 0.45, h[0] + 0.45, h[1] - len / 2, h[1] + len / 2]);
    }
    for (k = 0; k < nc; k++) { var c = place(a, 1.6, 3) || place(a, 1.2, 2.2); if (c) chutes.push({ area: ai, x: c[0], z: c[1] }); }
    var nt = 1 + Math.floor(r() * 3);
    for (k = 0; k < nt; k++) { var t = place(a, 1.8, 2.4); if (t) trees.push([t[0], t[1], Math.round(range(0.75, 1.05) * 100) / 100, ai === 0]); }
    if (r() < 0.7) { var b = place(a, 1.5, 2.6); if (b) benches.push([b[0], b[1], r() < 0.5 ? 1 : 0]); }
  });

  // the cottage in the spare plot, facing the middle of the site
  var CW = Math.min(9, spare.x1 - spare.x0 - 3), CD = 5.2, ccx = (spare.x0 + spare.x1) / 2, ccz = (spare.z0 + spare.z1) / 2;
  var HOUSE = { x0: ccx - CW / 2, x1: ccx + CW / 2, z0: ccz - CD / 2, z1: ccz + CD / 2 };

  // the opening view looks from the start toward the area after it
  var G1 = gates[0], yaw = Math.atan2(-(G1.x - SPAWN.x), -(G1.z - SPAWN.z));
  var LAST = areas[4], far = [(LAST.x0 + LAST.x1) / 2, 1.2, (LAST.z0 + LAST.z1) / 2];

  // this week's record
  function rec() { try { var o = JSON.parse(localStorage.getItem(REC) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function clock(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (q < 10 ? '0' : '') + q; }
  function left() { var ms = Math.max(0, ENDS - Date.now()), d = Math.floor(ms / DAY), h = Math.floor(ms / 3600000) % 24; return d ? d + 'd ' + h + 'h' : Math.max(1, h) + 'h'; }
  function allClear(st) { for (var q = 0; q < areas.length; q++) if (!st.done[q]) return false; return true; }

  var premise = 'A new garden every Monday, the same for everyone. This week: ' + PLACE[0] + '.';
  WR.weekly = { week: WEEK, place: PLACE[0], ends: ENDS, path: PATH, cols: COLS };

  WR.PLANS.weekly = WR.storyKit.plan({
    name: 'Weekly Garden',
    premise: premise,
    intro: 'This week\'s garden: ' + PLACE[0] + '. Clear all five areas before Monday brings a new one.',
    card: { color: '#3d6f5c' },
    grid: { x0: xs[0] - 1.5, z0: zs[0] - 1.5, w: Math.ceil((SW + 3) * 4), h: Math.ceil((SH + 3) * 4) },
    areas: areas,
    reveal: 1,
    gates: gates,
    wallList: wallList,
    bins: bins, chutes: chutes, trees: trees, benches: benches, hedges: hedges,
    canopy: shuffle(['#d98a2b', '#c8502a', '#e2b53c', '#b83e25', '#d9a13a', '#a9ad3d', '#cf6f2a']),
    gateGround: GRAVEL,
    spawn: { x: SPAWN.x, z: SPAWN.z, yaw: yaw },
    solids: function (G) {
      G.both(spare.x0 + 0.25, spare.x1 - 0.25, spare.z0 + 0.25, spare.z1 - 0.25);
      if (POND) G.bothDisc(POND.x, POND.z, POND.r);
    },
    look: LOOK,
    titleCam: { x: SPAWN.x, y: 4.6, z: SPAWN.z, sx: 1.2, sz: 0.8, at: far, speed: 0.00004 },
    ring: { x: 0, z: 0, rx: SW / 2 + 26, rz: SH / 2 + 24, n: 36, seed: 7 + WEEK % 50 },
    mapDraw: function (g, X, Z, s) {
      g.fillStyle = '#6f8a52'; g.fillRect(X(spare.x0), Z(spare.z0), (spare.x1 - spare.x0) * s, (spare.z1 - spare.z0) * s);
      g.fillStyle = '#a4543a'; g.fillRect(X(HOUSE.x0), Z(HOUSE.z0), CW * s, CD * s);
      if (POND) { g.fillStyle = '#5f93a0'; g.beginPath(); g.arc(X(POND.x), Z(POND.z), POND.r * s, 0, 7); g.fill(); }
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow, q = ctx.rng(31 + WEEK % 97), n;
      // the cottage plot: grass, the house, a few trees round it
      B.box(ccx, 0.02, ccz, spare.x1 - spare.x0 - 0.5, 0.04, spare.z1 - spare.z0 - 0.5, '#7f9a52');
      ctx.house(B, glow, HOUSE, [], pick([{ wall: '#efe4cc', roof: '#6d6f74', roof2: '#5d5f63', door: '#7a2f2a' }, { wall: '#e8d6b8', roof: '#a4543a', roof2: '#93482f', door: '#35604a' }, { wall: '#f2ece0', roof: '#4f5a63', roof2: '#434d55', door: '#2f4f6e' }]));
      var canopy = ctx.plan.canopy;
      [[spare.x0 + 1.6, spare.z0 + 1.6], [spare.x1 - 1.6, spare.z1 - 1.6], [spare.x0 + 1.6, spare.z1 - 1.6]].forEach(function (p, ti) {
        var s = 0.8 + q() * 0.3;
        B.cyl(p[0], 1.6 * s, p[1], 0.2 * s, 0.32 * s, 3.2 * s, '#5a4634', 5);
        B.ball(p[0], 4.2 * s, p[1], 2 * s, 1.8 * s, 2 * s, canopy[ti % canopy.length], 8);
      });
      if (POND) {
        B.cyl(POND.x, 0.16, POND.z, POND.r, POND.r + 0.12, 0.32, '#a69e8e', 30);
        var water = new THREE.Mesh(new THREE.CircleGeometry(POND.r - 0.1, 28), new THREE.MeshLambertMaterial({ color: ctx.lin('#4f8a92'), emissive: ctx.lin('#1c3d45') }));
        water.rotation.x = -Math.PI / 2; water.position.set(POND.x, 0.27, POND.z); ctx.scene.add(water);
        for (n = 0; n < 8; n++) { var pa = q() * 6.28, pr = q() * (POND.r - 0.7); B.cyl(POND.x + Math.cos(pa) * pr, 0.285, POND.z + Math.sin(pa) * pr, 0.24 + q() * 0.18, 0.24, 0.02, '#4f8a3a', 9); }
      }
    },
    onLoad: function (ctx) {
      if (ctx.state.story.week !== WEEK) { ctx.state.story.week = WEEK; ctx.changed(); }
    },
    onClear: function (ai, ctx) {
      var st = ctx.state; if (!allClear(st) || st.story.clearT) return;
      st.story.clearT = Math.round(st.secs); ctx.save();
      var o = rec();
      if (o.w !== WEEK || !(o.t <= st.story.clearT)) { if (o.last !== WEEK) o.n = (o.n | 0) + 1; o.w = WEEK; o.t = st.story.clearT; o.last = WEEK; }
      try { localStorage.setItem(REC, JSON.stringify(o)); } catch (e) {}
      ctx.toast('<b>' + ctx.T('{p} is clear in {t}', { p: ctx.T(PLACE[0]), t: clock(st.story.clearT) }) + '</b><br><small>' + ctx.T('A new garden comes in {d}', { d: left() }) + '</small>', true, 7);
    },
    widget: function (ctx) {
      var st = ctx.state;
      if (st.story.clearT) return '<b>' + ctx.T('Cleared') + '</b> ' + clock(st.story.clearT) + ' · ' + ctx.T('new in {d}', { d: left() });
      return '<b>' + ctx.T('Weekly') + '</b> ' + clock(st.secs) + ' · ' + ctx.T('new in {d}', { d: left() });
    }
  });

  if (window.BackRoomLang) {
    var es = {
      'Weekly Garden': 'Jardín de la semana', 'Weekly': 'Semanal', 'Cleared': 'Limpio',
      'new in {d}': 'nuevo en {d}', '{p} is clear in {t}': '{p} quedó limpio en {t}', 'A new garden comes in {d}': 'Un jardín nuevo llega en {d}',
      'Garden of the week': 'Jardín de la semana', 'Every leaf is gone. A new garden comes on Monday': 'No queda ni una hoja. El lunes llega un jardín nuevo',
      'Front Lawn': 'Césped delantero', 'Orchard': 'Huerto de frutales', 'Long Border': 'Arriate largo', 'Rose Walk': 'Paseo de las rosas',
      'Back Paddock': 'Potrero del fondo', 'Woodland Corner': 'Rincón del bosque', 'Courtyard': 'Patio', 'Stable Yard': 'Patio de los establos',
      'Terrace': 'Terraza', 'Boardwalk': 'Pasarela', 'Herb Garden': 'Jardín de hierbas', 'Kitchen Garden': 'Huerta', 'Pond Garden': 'Jardín del estanque'
    };
    es[PLACE[0]] = PLACE[1];
    es[premise] = 'Un jardín nuevo cada lunes, el mismo para todos. Esta semana: ' + PLACE[1] + '.';
    es['This week\'s garden: ' + PLACE[0] + '. Clear all five areas before Monday brings a new one.'] = 'El jardín de esta semana: ' + PLACE[1] + '. Limpia las cinco zonas antes de que el lunes traiga uno nuevo.';
    BackRoomLang.add(es);
  }
})();
