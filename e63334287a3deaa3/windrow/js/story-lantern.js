/* Leaf Sweep: the story "Lantern Night" (id `lantern`). Ashby Green, a small village, on the evening of its lantern
   walk. Four areas are cleared in turn while the light goes: the Churchyard (a small start under one old chestnut),
   Fair Field (stalls packing up: striped awnings, bunting, hay and pumpkins), the Old Orchard (apple trees still
   shedding) and Bandstand Green (lime trees round a bandstand, where the walk ends).
   Built only through the story hooks (see the story notes):
   - Trees hold some of their area's leaves (holders 100 and up). Those leaves count toward the area from the start,
     drift down a few at a time while the area is open, and all come down when the player holds Use at the trunk (a
     shake: a rustle and a creak, the crown shivers, the view jolts). Every crown is one mesh; a shader shrinks each
     lump of leaves away as its tree empties, so a tree with nothing left is bare.
   - Leaves lie on the four stall awnings (holders 200 and up) until an awning is tipped into the aisle.
   - The leaf vacuum (key 4, bought in the shed): sucks leaves from a narrow cone into its own hopper (holder 9000),
     which fills fast and is emptied at a bin.
   - The light follows progress, not a clock: golden hour, blue hour, night. Lamps and lantern strings come on as each
     area is cleared: bulbs, soft halos and pools of light painted into one small light map that lit surfaces read.
     Only the bandstand has a real light. The shadow map is drawn again only when the sun or moon moves, a crown
     thins or an awning tips.
   - When the last leaf goes: the bell, the bandstand lit, the lych gate opens and the lantern walk comes up through
     the village to the bandstand, where a small band plays a waltz written for this story.
   Everything is worked out from the save (held leaves, cleared and opened areas, how much is cleared), so a reload
   puts back the same light, lamps, bare trees, tipped awnings and hopper. state.story keeps nothing that matters. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};

  /* ---------- the layout ---------- */
  var GRASS = 0, FIELD = 1, MEADOW = 2, FLAG = 3, GRAVEL = 4;
  var YARD = 0, FAIR = 1, ORCH = 2, GREEN = 3;
  var AREAS = [
    { id: 'yard', name: 'Churchyard', x0: -4.5, x1: 4.5, z0: 7, z1: 16.5, ground: GRASS, leaves: 380, units: 150, cost: 0, need: null, bonus: 60, dense: 1.3, open: 1, opens: FAIR,
      reward: 'sprint', rewardName: "The verger's old boots", rewardText: 'Hold Shift to sprint', pal: ['#d9a43a', '#c98a2c', '#b8702a', '#e6c25a', '#8f5a2a'] },
    { id: 'fair', name: 'Fair Field', x0: -7, x1: 8, z0: -9, z1: 7, ground: FIELD, leaves: 1000, units: 500, cost: 0, need: null, bonus: 150,
      reward: 'magnet', rewardName: 'Drawing grates', rewardText: 'Grates pull in leaves that come near', pal: ['#e0b43c', '#d08a2c', '#c4552d', '#e8c860', '#a8442a'] },
    { id: 'orchard', name: 'Old Orchard', x0: -22, x1: -7, z0: -9, z1: 7, ground: MEADOW, leaves: 1050, units: 900, cost: 160, need: [FAIR, 0.5], bonus: 250,
      reward: 'crouch', rewardName: 'Kneeling mat', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#c9b24a', '#b89a3a', '#d6a03a', '#a8a040', '#c27a2e'] },
    { id: 'green', name: 'Bandstand Green', x0: -22, x1: 8, z0: -24, z1: -9, ground: GRASS, leaves: 2500, units: 1600, cost: 380, need: [ORCH, 0.5], bonus: 500,
      reward: 'lanterns', rewardName: 'The lantern walk', rewardText: 'Ashby Green is ready for the lanterns', pal: ['#e3c24a', '#d4a83a', '#b8803a', '#e9d27a', '#9a6a30'] }
  ];
  var TOTAL_W = AREAS.reduce(function (s, a) { return s + a.leaves; }, 0);
  var GATES = [
    { area: FAIR, axis: 'x', x: 0, z: 7, from: -1, reach: 2.8, text: 'Clear the churchyard and this gate opens' },
    { area: ORCH, axis: 'z', x: -7, z: -1, from: FAIR },
    { area: GREEN, axis: 'x', x: 0.5, z: -9, from: FAIR },
    { area: GREEN, axis: 'x', x: -14.5, z: -9, from: ORCH }
  ];
  // bins flush against a wall (a slot behind a bin would trap leaves)
  var BINS = [{ area: YARD, x: 3.55, z: 15.55 }, { area: FAIR, x: 7.05, z: -1 }, { area: ORCH, x: -7.95, z: 3.6 }, { area: GREEN, x: 7.05, z: -16.6 }, { area: GREEN, x: -21.05, z: -16.6 }];
  var CHUTES = [{ area: YARD, x: -3, z: 14.8 }, { area: FAIR, x: 0.5, z: 0.5 }, { area: FAIR, x: -5.4, z: -7.4 }, { area: ORCH, x: -12.75, z: 1.25 }, { area: ORCH, x: -17.25, z: -3.25 },
    { area: GREEN, x: 3.0, z: -14.5 }, { area: GREEN, x: -17.0, z: -14.5 }, { area: GREEN, x: -2.0, z: -21.6 }, { area: GREEN, x: -12.0, z: -21.6 }];
  var BENCHES = [[3.95, 11.5, 1], [-3.0, -11.0, 0], [-11.0, -11.0, 0]];
  var BAND = { x: -7, z: -16.5, r: 3.1 };
  var TOWER = { x: 6.7, z: 11.5 }, ORGAN = { x: 7.15, z: 2.4 };   // the organ's cart stands against the fair's east wall
  // gravel: the bandstand paths (a ring round it is set cell by cell in solids)
  var PATHS = [[-0.4, 1.4, -17.4, -9], [-1.6, 1.4, -17.4, -15.6], [-15.4, -13.6, -17.4, -9], [-15.4, -12.4, -17.4, -15.6]];
  var FLAGS = [[-0.8, 0.8, 7, 16.5]];

  /* The trees that hold leaves: each takes `share` of its area's leaves at the start (holder 100 + its index). Their
     trunks are solid discs of radius tr. KINDS: trunk height H to the crown, crown radius R and height ratio ry,
     how many lumps of leaves, bark colour, limbs, the crown's colours. Sizes are multiplied by s. */
  var KINDS = {
    chestnut: { H: 2.9, R: 2.55, ry: 0.78, lumps: 26, bark: '#4a3a2c', limbs: 5, crown: ['#d99a2e', '#c67a28', '#e0b040', '#b5652a'], say: 'Shake the chestnut' },
    sycamore: { H: 3.1, R: 2.3, ry: 0.82, lumps: 24, bark: '#6b5f52', limbs: 4, crown: ['#e3bf3e', '#d4a332', '#c9a83a', '#e8cd5a'], say: 'Shake the sycamore' },
    maple: { H: 2.7, R: 2.15, ry: 0.86, lumps: 22, bark: '#55463a', limbs: 4, crown: ['#d2452a', '#e0642c', '#b8322a', '#e98a32'], say: 'Shake the maple' },
    apple: { H: 1.55, R: 2.0, ry: 0.6, lumps: 16, bark: '#5a4a3c', limbs: 4, crown: ['#a9a83e', '#c7b64a', '#8f9a3a', '#d0a640'], say: 'Shake the apple tree' },
    lime: { H: 3.5, R: 2.15, ry: 1.3, lumps: 30, bark: '#4c4038', limbs: 6, crown: ['#e6c84a', '#d9b23e', '#c8a238', '#efd875'], say: 'Shake the lime tree' }
  };
  var TREES = [
    { kind: 'chestnut', x: -2.3, z: 10.4, s: 1.12, area: YARD, share: 0.30 },
    { kind: 'sycamore', x: -5.75, z: 5.65, s: 1.0, area: FAIR, share: 0.11 },   // the two fair trees stand well into their
    { kind: 'maple', x: 6.95, z: -8.0, s: 0.9, area: FAIR, share: 0.09 }        // corners, so no narrow gap leads past them
  ];
  [[-19.5, -5.5], [-10.5, -5.5], [-19.5, -1], [-15, -1], [-19.5, 3.5], [-15, 3.5], [-10.5, 3.5]].forEach(function (q) { TREES.push({ kind: 'apple', x: q[0], z: q[1], s: 0.85, area: ORCH, share: 0.06 }); });
  [[-18.6, -20.6], [4.4, -20.6], [-18.6, -12.6], [4.4, -12.4]].forEach(function (q) { TREES.push({ kind: 'lime', x: q[0], z: q[1], s: 1.25, area: GREEN, share: 0.08 }); });
  TREES.forEach(function (t, k) { var K = KINDS[t.kind]; t.k = k; t.h = 100 + k; t.tr = 0.36 * t.s + 0.06; t.R = K.R * t.s; t.RY = t.R * K.ry; t.H = K.H * t.s; t.cy = t.H + t.RY * 0.62; });

  /* Stalls in Fair Field: a table (solid) under a striped awning that slopes down from its back edge (xb, 2.55 m up)
     to its front edge over the aisle (xf, 2.05 m up); `side` is the way it slopes. Leaves lie on each awning until it
     is tipped (holder 200 + its index, AWN_SHARE of the field's leaves each). */
  // (they stand 2 m clear of the north and south walls, so the way round each one is wide)
  var STALLS = [
    { t: [-3.7, -2.7, 1.75, 4.35], xb: -4.0, xf: -1.9, z0: 1.6, z1: 4.5, side: 1, col: '#c23b30', goods: 0 },
    { t: [-3.7, -2.7, -6.35, -3.75], xb: -4.0, xf: -1.9, z0: -6.5, z1: -3.6, side: 1, col: '#2f6e9c', goods: 1 },
    { t: [3.7, 4.7, 1.75, 4.35], xb: 5.0, xf: 2.9, z0: 1.6, z1: 4.5, side: -1, col: '#3d7a46', goods: 2 },
    { t: [3.7, 4.7, -6.35, -3.75], xb: 5.0, xf: 2.9, z0: -6.5, z1: -3.6, side: -1, col: '#d9a32e', goods: 3 }
  ];
  STALLS.forEach(function (s, k) { s.h = 200 + k; s.zc = (s.z0 + s.z1) / 2; });
  var AWN_SHARE = 0.025, AWN_HI = 2.55, AWN_LO = 2.05;
  // tall poles at the fair's two gates (lamps on top, bunting and a banner between each pair); the lantern strings
  // zig-zag between them and masts on four awning posts
  // (the poles stand against the walls either side of each gate: nothing for a leaf to hide behind)
  var POLES = [[-2.0, 6.45], [2.0, 6.45], [-1.6, -8.4], [2.6, -8.4]];
  var MASTS = [[STALLS[0].xf, STALLS[0].z1], [STALLS[2].xf, STALLS[2].z0], [STALLS[1].xf, STALLS[1].z1], [STALLS[3].xf, STALLS[3].z0]];
  var CROOKS = [[-1, 8.8], [1, 8.8], [-1, 11.1], [1, 11.1], [-1, 13.4], [1, 13.4]];   // lanterns on iron crooks by the churchyard path
  var STONES = [[-4.1, 8.9], [-4.1, 12.9], [3.95, 8.7], [3.95, 9.8]];                   // headstones (thin in x), against the side walls
  var CROSS = { x: 2.2, z: 9.9 };                                                       // a stone cross with a ring, on open grass
  // the chest tomb (its middle, and its size across x and along z), set right against the east wall: a gap between it
  // and the wall made a slot no one could step into, with three cells of it out of reach even by hand
  var TOMB = { x: 3.67, z: 13.4, w: 1.12, d: 1.92 };
  var GLAMP = [[2.4, 7.6, 'gate1'], [-6.5, 1.6, 'gate2'], [-16.6, -8.5, 'gate3']];      // a lamp by each gate (the green's other gate uses a fair pole)
  var PARK = []; [30, 90, 150, 210, 270, 330].forEach(function (d) { var a = d * Math.PI / 180; PARK.push([BAND.x + Math.cos(a) * 6.8, BAND.z + Math.sin(a) * 6.8]); });
  // pumpkins against the walls (the carved one first). Not in a corner: one there left a pocket behind it where a few
  // leaves could only be picked up from one awkward spot, and a scripted player at High never got them.
  var PUMPKINS = [[7.3, 5.0, 0.45], [-6.3, -4.6, 0.4]];

  /* holders and the vacuum */
  var VAC = 9000, HOP_CAP = [40, 64, 96], VAC_RATE = [10, 15, 22], VAC_R = [3.0, 3.8, 4.6], VAC_H = 0.26;
  var DRIFT = 0.025 / 60;   // the share of a tree's starting leaves that drifts down each second

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  var sndSeed = 7;   // variation for sounds (nothing saved depends on it)
  function srnd() { sndSeed = (sndSeed * 1103515245 + 12345) & 0x7fffffff; return sndSeed / 0x7fffffff; }
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  function disp(c) { return new THREE.Color(c); }   // a screen colour kept as it is (fog, sky, halos are mixed after tone mapping)
  function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // draw something that may cross the edge of a repeating texture at every place it shows
  function wrap(n, x, y, r, fn) { for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) { var X2 = x + ox * n, Y2 = y + oy * n; if (X2 + r < 0 || X2 - r > n || Y2 + r < 0 || Y2 - r > n) continue; fn(X2, Y2); } }
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- ground and wall textures, drawn in code ---------- */
  function texField(kit) { var r = kit.rng(611); return kit.canvas(512, function (g, n) {
    g.fillStyle = '#7b8d4e'; g.fillRect(0, 0, n, n);
    kit.speckle(g, n, 14000, ['#6f8147', '#879a56', '#66783f', '#93a35d', '#7a8a4a', '#8c8a52'], 1, 3, r);
    for (var k = 0; k < 30; k++) { var x = r() * n, y = r() * n, rx = 16 + r() * 46, ry = 9 + r() * 24, a = r() * 3.1, al = 0.12 + r() * 0.14, c = r() < 0.55 ? '#a39a63' : '#7d6f48';
      wrap(n, x, y, rx, function (X2, Y2) { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.ellipse(X2, Y2, rx, ry, a, 0, 6.3); g.fill(); }); }
    g.globalAlpha = 1; g.lineWidth = 1.3;
    for (k = 0; k < 1100; k++) { var sx = r() * n, sy = r() * n, an = r() * 6.28, l = 3 + r() * 8; g.globalAlpha = 0.45 + r() * 0.45; g.strokeStyle = ['#dcc77e', '#c9ad60', '#e8d898', '#b39550'][k & 3]; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l); g.stroke(); }
    g.globalAlpha = 1;
  }); }
  function texMeadow(kit) { var r = kit.rng(612); return kit.canvas(512, function (g, n) {
    g.fillStyle = '#62803f'; g.fillRect(0, 0, n, n);
    for (var k = 0; k < 40; k++) { var x = r() * n, y = r() * n, rx = 10 + r() * 34, ry = 8 + r() * 22, a = r() * 3.1, al = 0.14 + r() * 0.16, c = r() < 0.6 ? '#4d6a30' : '#7c9a4e';
      wrap(n, x, y, rx, function (X2, Y2) { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.ellipse(X2, Y2, rx, ry, a, 0, 6.3); g.fill(); }); }
    g.globalAlpha = 1; kit.speckle(g, n, 12000, ['#58773a', '#6e8d47', '#4d6a32', '#7d9a50', '#5f7a3c'], 1, 3, r);
    g.lineWidth = 1.1;
    for (k = 0; k < 2600; k++) { var sx = r() * n, sy = r() * n, an = -1.57 + (r() - .5) * 1.4, l = 4 + r() * 9; g.globalAlpha = 0.5 + r() * 0.4; g.strokeStyle = ['#7fa055', '#53702f', '#8fae62', '#476328'][k & 3]; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l); g.stroke(); }
    for (k = 0; k < 80; k++) { var cx = r() * n, cy = r() * n, cc = r() < 0.7 ? '#e9e6d8' : '#d8a4b8'; g.globalAlpha = 0.8; g.fillStyle = cc; for (var q = 0; q < 5; q++) g.fillRect(cx + (r() - .5) * 5, cy + (r() - .5) * 5, 2, 2); }
    g.globalAlpha = 1;
  }); }
  function texFlag(kit) { var r = kit.rng(613); return kit.canvas(512, function (g, n) {
    g.fillStyle = '#5c564c'; g.fillRect(0, 0, n, n);
    var rows = 4, h = n / rows, j, k;
    for (j = 0; j < rows; j++) {
      var cnt = 3 + ((r() * 3) | 0), ws = [], sum = 0; for (k = 0; k < cnt; k++) { var w = 0.7 + r() * 0.8; ws.push(w); sum += w; }
      var x = r() * n;
      for (k = 0; k < cnt; k++) { var ww = ws[k] / sum * n, c = ['#a49c8b', '#9b9483', '#aea696', '#948c7b', '#b3ab9a', '#8f897b'][(r() * 6) | 0];
        for (var o = -1; o <= 1; o++) { g.fillStyle = c; rrect(g, x + o * n + 3, j * h + 3, ww - 6, h - 6, 5); g.fill(); g.fillStyle = 'rgba(255,250,240,.10)'; g.fillRect(x + o * n + 6, j * h + 4, ww - 12, 4); }
        x += ww; } }
    kit.speckle(g, n, 5000, ['rgba(70,64,54,.3)', 'rgba(220,214,200,.22)', 'rgba(120,112,98,.3)'], 1, 3, r);
    g.fillStyle = 'rgba(86,108,58,.5)'; for (k = 0; k < 500; k++) { var mx = r() * n, my = Math.round(r() * rows) * h; g.fillRect(mx, my - 2 + (r() - .5) * 3, 2 + r() * 5, 2 + r() * 2); }
  }); }
  var STONE = ['#b3a58c', '#a8997f', '#bdb197', '#9c8f78', '#c2b59a', '#a39783', '#b0a48a'];
  function texRubble(kit) { var r = kit.rng(617); return kit.canvas(512, function (g, n) {
    g.fillStyle = '#7a7163'; g.fillRect(0, 0, n, n);
    var rows = 8, h = n / rows, j, k;
    for (j = 0; j < rows; j++) {
      var cnt = 4 + ((r() * 3) | 0), ws = [], sum = 0; for (k = 0; k < cnt; k++) { var w = 0.6 + r(); ws.push(w); sum += w; }
      var x = r() * n;
      for (k = 0; k < cnt; k++) { var ww = ws[k] / sum * n, c = STONE[(r() * STONE.length) | 0], ins = 2 + r() * 2.5;
        for (var o = -1; o <= 1; o++) { var x0 = x + o * n; g.fillStyle = c; rrect(g, x0 + ins, j * h + ins, ww - ins * 2, h - ins * 2, 8); g.fill();
          g.fillStyle = 'rgba(255,250,235,.13)'; g.fillRect(x0 + ins + 4, j * h + ins, ww - ins * 2 - 8, 3);
          g.fillStyle = 'rgba(30,25,20,.2)'; g.fillRect(x0 + ins + 4, j * h + h - ins - 3, ww - ins * 2 - 8, 3); }
        x += ww; } }
    kit.speckle(g, n, 6000, ['rgba(60,55,48,.25)', 'rgba(230,225,210,.16)', 'rgba(120,128,90,.22)'], 1, 2, r);
    for (k = 0; k < 26; k++) { var lx = r() * n, ly = r() * n, lr = 4 + r() * 10; wrap(n, lx, ly, lr, function (X2, Y2) { g.fillStyle = 'rgba(176,180,120,.35)'; g.beginPath(); g.ellipse(X2, Y2, lr, lr * 0.6, 0, 0, 6.3); g.fill(); }); }
  }); }

  /* ---------- lights that come on: bulbs (with a halo) and pools of light, in named groups ---------- */
  var BULBS = [], GROUPS = {}, WARM = '#ffbe72', CANDLE = '#ffa85a', PALE = '#ffe3b0';
  function group(name) { return GROUPS[name] || (GROUPS[name] = { name: name, on: false, t: 0, bulbs: [], pools: [], max: 0, level: 0, done: true }); }
  // a bulb: big ones are lantern and lamp globes; d is its delay (s) when the group comes on; flick: a candle
  function bulb(x, y, z, big, g, col, o) {
    o = o || {}; var c = lin(col), d2 = disp(col), k = o.k || 1.7;
    var b = { x: x, y: y, z: z, big: !!big, s: o.s || (big ? 0.085 : 0.042), on: [c.r * k, c.g * k, c.b * k], dc: [d2.r, d2.g, d2.b], g: g, d: o.d || 0, flick: !!o.flick,
      halo: o.halo != null ? o.halo : !!big, hs: o.hs || (big ? 0.8 : 0.3), lv: -1, idx: -1, hidx: -1, seed: BULBS.length, lamp: !!o.lamp };
    BULBS.push(b); var G = group(g); G.bulbs.push(b); if (b.d > G.max) G.max = b.d; return b;
  }
  function pool(x, z, R, col, k, g) { var c = lin(col); group(g).pools.push({ x: x, z: z, R: R, r: c.r * k, gg: c.g * k, b: c.b * k }); }
  var WIRES = [];   // line segments for every wire and string: [x, y, z, x, y, z, ...]
  // a hanging string from a to b: a sagging curve, with a bulb every `every` m (none if 0)
  function string(ax, ay, az, bx, by, bz, sag, every, g, cols, d0, speed) {
    var len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(len / 0.25)), px = ax, py = ay, pz = az, q;
    function at(t) { return [lerp(ax, bx, t), lerp(ay, by, t) - sag * 4 * t * (1 - t), lerp(az, bz, t)]; }
    for (q = 1; q <= n; q++) { var p = at(q / n); WIRES.push(px, py, pz, p[0], p[1], p[2]); px = p[0]; py = p[1]; pz = p[2]; }
    if (every > 0) { var nb = Math.max(1, Math.round(len / every)); for (q = 0; q < nb; q++) { var t = (q + 0.5) / nb, p2 = at(t); bulb(p2[0], p2[1] - 0.06, p2[2], false, g, cols[q % cols.length], { d: (d0 || 0) + t * len / (speed || 7), halo: true, hs: 0.3 }); } }
    return at;
  }

  /* ---------- trees: wood in the props mesh, every crown in one mesh of its own ---------- */
  var UPV = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3(), tq = new THREE.Quaternion();
  // a tapered limb from a (radius r0) to b (radius r1)
  function limb(B, ax, ay, az, bx, by, bz, r0, r1, col, n) {
    tv.set(bx - ax, by - ay, bz - az); var len = tv.length(); if (len < 1e-3) return;
    var g = new THREE.CylinderGeometry(r1, r0, len, n || 7); g.translate(0, len / 2, 0); tq.setFromUnitVectors(UPV, tv.multiplyScalar(1 / len)); g.applyQuaternion(tq); g.translate(ax, ay, az);
    B.add(g, col, 0, 0, 0, 0);
  }
  function lumpsOf(t) {
    var K = KINDS[t.kind], r = WR.rng(5000 + t.k * 131), n = K.lumps, L = [], i;
    for (i = 0; i < n; i++) {
      var u = (i + 0.5) / n, y = 1 - 2 * u, phi = i * 2.39996 + r() * 0.6, rad = Math.sqrt(Math.max(0, 1 - y * y)), d = 0.42 + r() * 0.26;
      var ly = y * 0.92 * d + 0.06; if (t.kind === 'apple' && ly < -0.28) ly = -0.28 + (ly + 0.28) * 0.3;
      L.push({ x: t.x + Math.cos(phi) * rad * d * t.R, y: t.cy + ly * t.RY, z: t.z + Math.sin(phi) * rad * d * t.R, r: (0.36 + r() * 0.17) * t.R, w: 0.04 + 0.9 * r(), c: K.crown[(r() * K.crown.length) | 0] });
    }
    // a few small tufts that never fall: a bare tree keeps a handful of leaves
    for (i = 0; i < 5; i++) { var a = r() * 6.283, rr = 0.5 + r() * 0.35, yy = (r() - 0.3) * 0.7;
      L.push({ x: t.x + Math.cos(a) * rr * t.R, y: t.cy + yy * t.RY, z: t.z + Math.sin(a) * rr * t.R, r: (0.1 + r() * 0.06) * t.R, w: -1, c: K.crown[i % K.crown.length] }); }
    return L;
  }
  function treeWood(B, t) {
    var K = KINDS[t.kind], r = WR.rng(7000 + t.k * 53), tr = t.tr, bark = K.bark, top = t.H + t.RY * 0.3;
    var tx = t.x + (r() - .5) * 0.3 * t.s, tz = t.z + (r() - .5) * 0.3 * t.s, k;
    limb(B, t.x, -0.05, t.z, tx, top, tz, tr, tr * 0.42, bark, 10);
    for (k = 0; k < 5; k++) { var a = k / 5 * 6.283 + r() * 0.7, d = tr * (1.6 + r() * 0.5); limb(B, t.x, 0.42 * t.s, t.z, t.x + Math.cos(a) * d, -0.02, t.z + Math.sin(a) * d, tr * 0.42, tr * 0.12, bark, 6); }
    var big = t.lumps.filter(function (L) { return L.w >= 0; }).sort(function (a2, b2) { return b2.r - a2.r; }).slice(0, K.limbs), ends = [];
    big.forEach(function (L, i) {
      var f = 0.55 + (i / Math.max(1, big.length - 1)) * 0.35, oy = t.H * f, fr = oy / top, ox = lerp(t.x, tx, fr), oz = lerp(t.z, tz, fr);
      var ex = lerp(ox, L.x, 0.8), ey = lerp(oy, L.y, 0.8), ez = lerp(oz, L.z, 0.8);
      limb(B, ox, oy, oz, ex, ey, ez, tr * 0.48, tr * 0.18, bark, 7);
      for (var q = 0; q < 3; q++) { var a2 = r() * 6.283, qx = ex + Math.cos(a2) * L.r * 0.75, qy = ey + (0.15 + r() * 0.5) * L.r, qz = ez + Math.sin(a2) * L.r * 0.75;
        limb(B, ex, ey, ez, qx, qy, qz, tr * 0.17, tr * 0.05, bark, 5); ends.push([qx, qy, qz]); }
    });
    // the tufts that never fall hang on twig ends, so a bare tree's last leaves are on its branches, not in the air
    var tufts = t.lumps.filter(function (L) { return L.w < 0; });
    tufts.forEach(function (L, i) { var e = ends[Math.floor((i + 0.5) / tufts.length * ends.length)]; if (e) { L.x = e[0]; L.y = e[1]; L.z = e[2]; } });
  }
  var ICO = null;   // a unit icosphere (detail 1) as shared corners and triangles
  function ico() {
    if (ICO) return ICO;
    var g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position.array, map = {}, V = [], I = [];
    for (var i = 0; i < P.length; i += 3) { var key = Math.round(P[i] * 1e4) + ',' + Math.round(P[i + 1] * 1e4) + ',' + Math.round(P[i + 2] * 1e4), id = map[key];
      if (id === undefined) { id = map[key] = V.length / 3; V.push(P[i], P[i + 1], P[i + 2]); } I.push(id); }
    g.dispose(); ICO = { V: V, I: I }; return ICO;
  }
  // every crown in one indexed mesh. Each corner knows its lump's middle and the fullness at which the lump goes
  // (aLump.w) and its tree (aTree), so the shader can shrink a lump to nothing as its tree empties.
  function crownGeometry() {
    var S = ico(), nV = S.V.length / 3, pos = [], nor = [], col = [], lump = [], tree = [], idx = [], base = 0;
    TREES.forEach(function (t) {
      t.lumps.forEach(function (L, li) {
        var lc = lin(L.c), seed = t.k * 97 + li * 13;
        for (var v = 0; v < nV; v++) {
          var ux = S.V[v * 3], uy = S.V[v * 3 + 1], uz = S.V[v * 3 + 2], k = 0.8 + hash(seed * 64 + v) * 0.38;
          var x = L.x + ux * L.r * k, y = L.y + uy * L.r * k * 0.86, z = L.z + uz * L.r * k;
          pos.push(x, y, z);
          // shade the crown as one soft volume: normals lean out from its middle, the inside and underside are darker
          var rx = x - t.x, ry = (y - t.cy) * (t.R / t.RY), rz = z - t.z, rl = Math.hypot(rx, ry, rz) || 1;
          var nx = rx / rl * 0.55 + ux * 0.45, ny = ry / rl * 0.55 + uy * 0.45, nz = rz / rl * 0.55 + uz * 0.45, nl = Math.hypot(nx, ny, nz) || 1;
          nor.push(nx / nl, ny / nl, nz / nl);
          var depth = clamp(rl / t.R, 0, 1.15), up = clamp(ry / t.R * 0.5 + 0.5, 0, 1), sh = (0.48 + 0.52 * depth) * (0.8 + 0.3 * up) * (0.9 + hash(seed * 7 + v) * 0.2);
          col.push(lc.r * sh, lc.g * sh, lc.b * sh); lump.push(L.x, L.y, L.z, L.w); tree.push(t.k);
        }
        for (var q = 0; q < S.I.length; q++) idx.push(base + S.I[q]);
        base += nV;
      });
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aLump', new THREE.Float32BufferAttribute(lump, 4)); g.setAttribute('aTree', new THREE.Float32BufferAttribute(tree, 1)); g.setIndex(idx); g.computeBoundingSphere();
    return g;
  }
  // apples: a few in every apple tree; they fall when it is shaken (to spots worked out from the tree's number)
  var APPLES = [];
  function makeApples() { APPLES.length = 0; TREES.forEach(function (t) { if (t.kind !== 'apple') return; var r = WR.rng(8100 + t.k * 7);
    for (var q = 0; q < 6; q++) { var a = r() * 6.283, rr = (0.45 + r() * 0.4) * t.R, ga = a + (r() - .5) * 0.6, gr = t.tr + 0.35 + r() * 0.9;
      APPLES.push({ t: t, x: t.x + Math.cos(a) * rr, y: t.cy - t.RY * (0.1 + r() * 0.45), z: t.z + Math.sin(a) * rr, gx: t.x + Math.cos(ga) * gr, gz: t.z + Math.sin(ga) * gr, red: r() < 0.6, st: 0, ft: 0 }); } }); }

  /* ---------- buildings ---------- */
  // a pitched roof along x over (x0..x1, z0..z1), from eave to ridge, with an overhang
  // (the slope runs through the top of the wall at the eave, so the gable meets it with no gap)
  function roofX(B, x0, x1, z0, z1, eave, ridge, col, over) {
    over = over == null ? 0.3 : over; var w = x1 - x0 + over * 2, hw0 = (z1 - z0) / 2, hd = hw0 + over, cz = (z0 + z1) / 2, cx = (x0 + x1) / 2;
    var low = eave - (ridge - eave) / hw0 * over, rise = ridge - low, ang = Math.atan2(rise, hd), sl = Math.hypot(hd, rise) + 0.04;
    var g1 = new THREE.BoxGeometry(w, 0.16, sl); g1.rotateX(-ang); B.add(g1, col, cx, low + rise / 2 + 0.08, cz - hd / 2);
    var g2 = new THREE.BoxGeometry(w, 0.16, sl); g2.rotateX(ang); B.add(g2, col, cx, low + rise / 2 + 0.08, cz + hd / 2);
    B.box(cx, ridge + 0.14, cz, w, 0.1, 0.18, col);
  }
  // the triangle of wall under a roof's end at x (sgn: which way it faces)
  function gableX(B, x, z0, z1, eave, ridge, col, sgn) {
    var c = lin(col), cz = (z0 + z1) / 2, A = [x, eave, z0], Bv = [x, eave, z1], C = [x, ridge, cz], tri = sgn < 0 ? [A, Bv, C] : [Bv, A, C], P = [], N = [], Cc = [];
    tri.forEach(function (v) { P.push(v[0], v[1], v[2]); N.push(sgn, 0, 0); Cc.push(c.r, c.g, c.b); }); B.raw(P, N, Cc);
  }
  // a window on a wall at z = zf facing f (-1: toward -z, 1: toward +z): frame and bars in B, the pane in W (lit at night)
  function windowZ(B, W, x, y, zf, f, w, h, trim, pane) {
    B.box(x, y, zf + f * 0.03, w + 0.16, h + 0.16, 0.06, trim); W.box(x, y, zf + f * 0.065, w, h, 0.02, pane);
    B.box(x, y, zf + f * 0.08, 0.05, h, 0.02, trim); B.box(x, y + h * 0.05, zf + f * 0.08, w, 0.05, 0.02, trim);
    B.box(x, y - h / 2 - 0.1, zf + f * 0.08, w + 0.24, 0.07, 0.14, trim);
  }
  var PANES = ['#ffd9a0', '#ffc878', '#ffe4bc', '#f6b870', '#ffd090'];
  // a two-storey cottage built facing -z, then turned (face: 0 -z, 1 +x, 2 +z, 3 -x) and put at (cx, cz)
  function cottage(B, WB, c, k) {
    var cx = c[0], cz = c[1], w = c[2], d = c[3], face = c[4], st = COT_STYLE[c[5]], r = WR.rng(9300 + k * 17), L = new WR.Builder(), LW = new WR.Builder(), hw = w / 2, hd = d / 2, eave = 4.1, ridge = 6.2 + r() * 0.5;
    L.box(0, eave / 2, 0, w, eave, d, st.wall); L.box(0, 0.18, 0, w + 0.08, 0.36, d + 0.08, st.base);
    roofX(L, -hw, hw, -hd, hd, eave, ridge, st.roof, 0.32);
    gableX(L, -hw, -hd, hd, eave, ridge, st.wall, -1); gableX(L, hw, -hd, hd, eave, ridge, st.wall, 1);
    var chx = (r() < 0.5 ? -1 : 1) * hw * 0.62; L.box(chx, ridge - 0.2, 0.3, 0.6, 1.9, 0.6, st.chim); L.box(chx, ridge + 0.8, 0.3, 0.72, 0.12, 0.72, '#5d4034');
    L.cyl(chx - 0.12, ridge + 0.95, 0.3, 0.09, 0.09, 0.22, '#7a4a36', 6); L.cyl(chx + 0.14, ridge + 0.95, 0.3, 0.09, 0.09, 0.22, '#7a4a36', 6);
    var dx = (r() - .5) * w * 0.25;
    L.box(dx, 1.02, -hd - 0.04, 0.95, 2.04, 0.08, st.door); L.box(dx, 2.12, -hd - 0.06, 1.2, 0.14, 0.14, st.trim); L.box(dx, 0.08, -hd - 0.32, 1.15, 0.16, 0.55, '#8d8576');
    LW.box(dx, 1.72, -hd - 0.09, 0.5, 0.26, 0.02, PANES[k % PANES.length]);   // the fanlight over the door
    var xs = [-hw * 0.6, hw * 0.6];
    xs.forEach(function (x, i) { if (Math.abs(x - dx) > 0.9) windowZ(L, LW, x, 1.55, -hd, -1, 0.82, 0.95, st.trim, PANES[(k + i) % 5]); windowZ(L, LW, x, 3.15, -hd, -1, 0.78, 0.85, st.trim, r() < 0.2 ? '#4a4038' : PANES[(k + i + 2) % 5]); });
    windowZ(L, LW, 0, 1.55, hd, 1, 0.82, 0.95, st.trim, PANES[(k + 3) % 5]); windowZ(L, LW, -hw * 0.5, 3.15, hd, 1, 0.78, 0.85, st.trim, PANES[(k + 1) % 5]);
    var ry = [0, -Math.PI / 2, Math.PI, Math.PI / 2][face], cs = Math.cos(ry), sn = Math.sin(ry);
    function put(src, dst) { var P = src.p, N = src.n, P2 = new Array(P.length), N2 = new Array(N.length);
      for (var i = 0; i < P.length; i += 3) { var x = P[i], z = P[i + 2], nx = N[i], nz = N[i + 2]; P2[i] = cx + x * cs + z * sn; P2[i + 1] = P[i + 1]; P2[i + 2] = cz - x * sn + z * cs; N2[i] = nx * cs + nz * sn; N2[i + 1] = N[i + 1]; N2[i + 2] = -nx * sn + nz * cs; }
      dst.raw(P2, N2, src.c); }
    put(L, B); put(LW, WB);
  }
  var COT_STYLE = [
    { wall: '#e8dfcc', base: '#7a7062', roof: '#5a4a44', chim: '#8a5a44', door: '#3e5a4a', trim: '#f4efe2' },
    { wall: '#b98a6a', base: '#6e6558', roof: '#4f4a52', chim: '#9a6248', door: '#6a2e2a', trim: '#efe6d2' },
    { wall: '#c9b68e', base: '#7a6e5c', roof: '#6b4f3a', chim: '#8d6a52', door: '#2f4a66', trim: '#f2ead8' }
  ];
  // [x, z, width, depth, facing, style]: round the walls of the green, the fair and the orchard, and on the lane
  var COTS = [[-9, 11, 4.6, 4.2, 1, 0], [-16.5, 11.6, 5.2, 4.2, 0, 1], [-7, 22.6, 5, 4.2, 0, 2], [5.2, 23, 5.4, 4.2, 0, 1], [12, 22.4, 4.6, 4.0, 0, 0],
    [-17, -29.6, 5.4, 4.4, 2, 2], [-9, -30, 4.8, 4.2, 2, 0], [-1, -29.6, 5.2, 4.4, 2, 1], [6.6, -30, 4.6, 4.2, 2, 2],
    [-28.2, -17, 5, 4.2, 1, 1], [-28.6, -6, 4.6, 4.2, 1, 0], [-27.8, 4, 5, 4.2, 1, 2], [13.2, -4, 4.8, 4.2, 3, 0], [13.6, -15, 5.2, 4.4, 3, 1]];

  // the church behind the churchyard's east wall: tower (clock and west window facing the churchyard), nave, porch, chancel
  function church(B, CW) {
    var st = '#a99f8c', st2 = '#968c7b', slate = '#4b4f5a', dark = '#2c2622', x = TOWER.x, z = TOWER.z, q, s;
    B.box(x, 5.5, z, 3, 11, 3, st); B.box(x, 0.3, z, 3.3, 0.6, 3.3, st2); B.box(x, 7.4, z, 3.12, 0.18, 3.12, st2); B.box(x, 11.05, z, 3.24, 0.25, 3.24, st2);
    for (s = -1; s <= 1; s += 2) for (q = -1; q <= 1; q++) { B.box(x + q * 1.05, 11.55, z + s * 1.45, 0.55, 0.75, 0.32, st); B.box(x + s * 1.45, 11.55, z + q * 1.05, 0.32, 0.75, 0.55, st); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { B.box(x + c[0] * 1.45, 12.0, z + c[1] * 1.45, 0.4, 1.3, 0.4, st2); B.cyl(x + c[0] * 1.45, 12.95, z + c[1] * 1.45, 0.02, 0.2, 0.6, st2, 6); });
    B.box(5.17, 1.25, z, 0.1, 2.5, 1.2, '#4a3426'); B.box(5.15, 2.6, z, 0.12, 0.3, 1.5, st2);
    CW.box(5.165, 5.1, z, 0.04, 2.0, 0.72, '#ffc770'); B.box(5.14, 5.1, z, 0.03, 2.0, 0.05, dark); B.box(5.14, 5.4, z, 0.03, 0.05, 0.72, dark);
    [[5.16, z, 0], [8.24, z, 0], [x, 9.96, 1], [x, 13.04, 1]].forEach(function (f) { for (var k = 0; k < 4; k++) B.box(f[0], 8.3 + k * 0.22, f[1], f[2] ? 0.8 : 0.06, 0.08, f[2] ? 0.06 : 0.8, dark); });
    var clock = new THREE.CylinderGeometry(0.62, 0.62, 0.05, 28); clock.rotateZ(Math.PI / 2); CW.add(clock, '#fff1d2', 5.17, 9.8, z, 0);
    var rim = new THREE.CylinderGeometry(0.7, 0.7, 0.04, 28); rim.rotateZ(Math.PI / 2); B.add(rim, '#3a3430', 5.19, 9.8, z, 0);
    B.box(5.135, 9.97, z, 0.02, 0.36, 0.05, dark); B.box(5.13, 9.8, z + 0.13, 0.02, 0.05, 0.28, dark);
    // nave with lancet windows both sides
    B.box(13.1, 2.75, 11.5, 9.8, 5.5, 4.4, st); B.box(13.1, 0.25, 11.5, 9.9, 0.5, 4.5, st2);
    roofX(B, 8.2, 18, 9.3, 13.7, 5.5, 8.7, slate, 0.35); gableX(B, 18, 9.3, 13.7, 5.5, 8.7, st, 1);
    [10, 12.4, 14.8, 17.2].forEach(function (wx, i) { var c1 = ['#ffb860', '#e07a5a', '#ffd27a', '#c8a0e0'][i];
      CW.box(wx, 3.0, 13.725, 0.72, 2.3, 0.03, c1); CW.box(wx, 3.0, 9.275, 0.72, 2.3, 0.03, ['#ffd27a', '#ffb860', '#9ad0a8', '#e07a5a'][i]);
      [13.73, 9.27].forEach(function (zz) { B.box(wx, 3.0, zz + (zz > 11 ? 0.02 : -0.02), 0.05, 2.3, 0.02, dark); B.box(wx, 4.25, zz, 0.86, 0.22, 0.1, st2); B.box(wx, 1.8, zz + (zz > 11 ? 0.06 : -0.06), 0.9, 0.08, 0.14, st2); }); });
    // the porch on the north side
    B.box(11, 1.5, 8.75, 2.2, 3.0, 1.1, st); roofX(B, 9.9, 12.1, 8.2, 9.3, 3.0, 3.9, slate, 0.2);
    B.box(11, 1.1, 8.18, 0.95, 2.2, 0.06, '#4a3426');
    // the chancel, lower, to the east, with its east window
    B.box(20, 2.3, 11.5, 4, 4.6, 3.4, st); roofX(B, 18, 22, 9.8, 13.2, 4.6, 7.0, slate, 0.3); gableX(B, 22, 9.8, 13.2, 4.6, 7.0, st, 1);
    CW.box(22.03, 3.0, 11.5, 0.03, 2.0, 1.1, '#ffcf80');
  }

  /* ---------- lamps ---------- */
  // a Victorian lamp post (dark green iron, an open lantern head): the bulb comes on with group g
  function parkLamp(B, x, z, g, h) {
    var iron = '#26382e'; h = h || 3.0;
    B.cyl(x, 0.22, z, 0.12, 0.17, 0.44, iron, 8); B.cyl(x, 0.5, z, 0.08, 0.11, 0.2, iron, 8); B.cyl(x, h / 2 + 0.3, z, 0.045, 0.06, h - 0.6, iron, 8);
    B.cyl(x, h - 0.28, z, 0.09, 0.05, 0.12, iron, 8); B.box(x, h - 0.2, z, 0.5, 0.04, 0.04, iron); B.box(x, h - 0.2, z, 0.04, 0.04, 0.5, iron);
    for (var k = 0; k < 4; k++) { var a = k / 4 * 6.283 + 0.785; B.box(x + Math.cos(a) * 0.15, h + 0.06, z + Math.sin(a) * 0.15, 0.025, 0.46, 0.025, iron); }
    B.cyl(x, h - 0.16, z, 0.2, 0.14, 0.05, iron, 4); B.cyl(x, h + 0.34, z, 0.03, 0.27, 0.18, iron, 4); B.ball(x, h + 0.47, z, 0.045, 0.06, 0.045, iron, 6);
    bulb(x, h + 0.06, z, true, g, WARM, { s: 0.1, hs: 1.1, lamp: true });
  }
  // a shepherd's crook post with a small lantern hanging from it (a candle)
  function crook(B, x, z, f, g, d) {
    var iron = '#2b2a28', h = 1.35, hx = x + f * 0.32;
    B.cyl(x, h / 2, z, 0.022, 0.03, h, iron, 6);
    var prev = [x, h, z]; for (var k = 1; k <= 5; k++) { var a = k / 5 * Math.PI; var p = [x + f * (0.16 - Math.cos(a) * 0.16), h + Math.sin(a) * 0.15, z]; limb(B, prev[0], prev[1], prev[2], p[0], p[1], p[2], 0.016, 0.016, iron, 4); prev = p; }
    B.cyl(hx, h - 0.12, z, 0.006, 0.006, 0.2, iron, 3); B.box(hx, h - 0.25, z, 0.13, 0.02, 0.13, iron); B.box(hx, h - 0.45, z, 0.13, 0.02, 0.13, iron);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { B.box(hx + c[0] * 0.058, h - 0.35, z + c[1] * 0.058, 0.015, 0.2, 0.015, iron); });
    B.cyl(hx, h - 0.2, z, 0.01, 0.08, 0.08, iron, 4);
    bulb(hx, h - 0.35, z, true, g, CANDLE, { s: 0.045, flick: true, hs: 0.55, d: d });
  }

  /* ---------- the fair ---------- */
  var CLOTH = ['#f0e6d0', '#d8e0e8', '#e8dcc8', '#f2e2c0'];
  function stallGoods(B, s, cx, cz) {
    var k, q;
    if (s.goods === 0) for (k = 0; k < 2; k++) for (q = 0; q < 7; q++) { var jx = cx + (k - .5) * 0.34, jz = s.t[2] + 0.35 + q * 0.32; B.cyl(jx, 0.88, jz, 0.055, 0.055, 0.14, ['#8a1f2a', '#c8702a', '#6a2a5a'][(k + q) % 3], 8); B.cyl(jx, 0.965, jz, 0.06, 0.06, 0.03, q % 2 ? '#d8b25a' : '#e8e0d0', 8); }
    if (s.goods === 1) for (k = 0; k < 2; k++) for (q = 0; q < 6; q++) B.ball(cx + (k - .5) * 0.36, 0.88, s.t[2] + 0.35 + q * 0.38, 0.15, 0.08, 0.1, ['#c88a4a', '#b07438', '#d9a060'][(k + q) % 3], 8);
    if (s.goods === 2) for (q = 0; q < 4; q++) { var bz = s.t[2] + 0.45 + q * 0.58; B.cyl(cx, 0.9, bz, 0.22, 0.17, 0.18, '#a8804a', 10); for (k = 0; k < 7; k++) { var a = k * 0.9; B.ball(cx + Math.cos(a) * 0.1, 1.0 + (k % 2) * 0.03, bz + Math.sin(a) * 0.1, 0.055, 0.052, 0.055, k % 3 ? '#b8302a' : '#9aa83a', 7); } }
    if (s.goods === 3) for (q = 0; q < 3; q++) { var cz2 = s.t[2] + 0.5 + q * 0.8; B.cyl(cx, 0.86, cz2, 0.05, 0.08, 0.12, '#e8e0d0', 8); B.cyl(cx, 0.93, cz2, 0.22, 0.22, 0.02, '#e8e0d0', 14); B.cyl(cx, 1.0, cz2, 0.17, 0.17, 0.12, ['#e8c890', '#8a5030', '#f0d8d0'][q], 14); B.cyl(cx, 1.07, cz2, 0.17, 0.15, 0.02, '#f8f0e8', 14); }
  }
  function fairProps(B) {
    STALLS.forEach(function (s, k) {
      var cx = (s.t[0] + s.t[1]) / 2, cz = s.zc, wood = '#7a5634';
      B.box(cx, 0.78, cz, 1.0, 0.05, 2.6, wood);
      [[s.t[0] + 0.07, s.t[2] + 0.07], [s.t[1] - 0.07, s.t[2] + 0.07], [s.t[0] + 0.07, s.t[3] - 0.07], [s.t[1] - 0.07, s.t[3] - 0.07]].forEach(function (p) { B.box(p[0], 0.39, p[1], 0.06, 0.78, 0.06, '#5e4228'); });
      B.box(cx - s.side * 0.0, 0.62, cz, 1.05, 0.34, 2.64, CLOTH[k]); B.box(cx + s.side * 0.53, 0.5, cz, 0.02, 0.56, 2.64, CLOTH[k]);
      stallGoods(B, s, cx, cz);
      [[s.xb, s.z0, AWN_HI], [s.xb, s.z1, AWN_HI], [s.xf, s.z0, AWN_LO], [s.xf, s.z1, AWN_LO]].forEach(function (p) { B.cyl(p[0], p[2] / 2, p[1], 0.045, 0.055, p[2], '#6b4e32', 6); });
      B.box(s.xb, 1.2, cz, 0.04, 0.6, s.z1 - s.z0, '#d8ccb0');   // a back cloth
    });
    MASTS.forEach(function (m) { B.cyl(m[0], (AWN_LO + 3.05) / 2, m[1], 0.03, 0.04, 3.05 - AWN_LO, '#6b4e32', 5); B.ball(m[0], 3.07, m[1], 0.055, 0.055, 0.055, '#c9a24a', 6); });
    POLES.forEach(function (p) { B.cyl(p[0], 1.65, p[1], 0.06, 0.09, 3.3, '#3a4a3c', 7); B.cyl(p[0], 0.12, p[1], 0.18, 0.2, 0.24, '#3a4a3c', 8); B.ball(p[0], 3.36, p[1], 0.07, 0.07, 0.07, '#c9a24a', 6);
      B.box(p[0], 3.1, p[1], 0.36, 0.04, 0.04, '#3a4a3c'); bulb(p[0], 3.22, p[1], true, p[1] > 0 ? 'fair' : 'gate3fair', WARM, { s: 0.1, hs: 1.0, lamp: true }); });
    // hay bales against the north wall, pumpkins (one carved, with a candle), the fair organ on its cart
    [[-3.2, 0.25], [-2.4, 0.25], [-2.8, 0.75]].forEach(function (h, i) { B.box(h[0], h[1], -8.35, 0.78, 0.5, 0.76, i === 2 ? '#cfb45e' : '#d8bd6a'); B.box(h[0], h[1], -8.35 + 0.39, 0.8, 0.03, 0.02, '#8a6a3a'); B.box(h[0] - 0.2, h[1], -8.35, 0.02, 0.52, 0.78, '#8a6a3a'); B.box(h[0] + 0.2, h[1], -8.35, 0.02, 0.52, 0.78, '#8a6a3a'); });
    PUMPKINS.forEach(function (pk, i) { var r = WR.rng(830 + i), x = pk[0], z = pk[1];
      B.ball(x, 0.2, z, 0.3, 0.21, 0.3, '#e07a22', 12); B.cyl(x, 0.44, z, 0.025, 0.03, 0.1, '#5a6a2a', 5);
      for (var q = 0; q < 3; q++) { var a = q * 2.1 + r(), px = x + Math.cos(a) * 0.3, pz = z + Math.sin(a) * 0.3, rr = 0.11 + r() * 0.06; B.ball(px, rr * 0.75, pz, rr, rr * 0.72, rr, ['#e8902a', '#d86a1e', '#efa83a'][q], 10); B.cyl(px, rr * 1.45, pz, 0.015, 0.02, 0.06, '#5a6a2a', 4); }
      if (i === 0) bulb(x, 0.24, z - 0.05, true, 'fair', CANDLE, { s: 0.05, flick: true, hs: 0.6 }); });
    var ox = ORGAN.x, oz = ORGAN.z;
    B.box(ox, 0.55, oz, 1.2, 0.42, 1.06, '#7a2420'); B.box(ox, 1.15, oz, 1.0, 0.78, 0.95, '#b8342c'); B.box(ox, 1.6, oz, 1.12, 0.1, 1.05, '#d9b24a'); B.box(ox, 0.79, oz, 1.1, 0.06, 1.02, '#d9b24a');
    for (var q = 0; q < 6; q++) { var ph = 0.32 + 0.06 * (3 - Math.abs(q - 2.5)); B.cyl(ox - 0.52, 1.12 + ph / 2, oz - 0.35 + q * 0.14, 0.035, 0.035, ph, '#e6c868', 8); }
    [[-0.4, -0.5], [0.4, -0.5], [-0.4, 0.5], [0.4, 0.5]].forEach(function (w) { var g = new THREE.CylinderGeometry(0.27, 0.27, 0.05, 14); g.rotateX(Math.PI / 2); B.add(g, '#5a3a20', ox + w[0], 0.28, oz + w[1] * 1.0); });
    B.box(ox, 1.98, oz, 1.2, 0.06, 1.12, '#2f5a8a'); [[-0.55, -0.5], [0.55, -0.5], [-0.55, 0.5], [0.55, 0.5]].forEach(function (c) { B.cyl(ox + c[0], 1.78, oz + c[1], 0.02, 0.02, 0.36, '#d9b24a', 4); });
    for (q = 0; q < 5; q++) bulb(ox - 0.6, 1.94, oz - 0.44 + q * 0.22, false, 'fair', ['#ffd27a', '#ff8a6a', '#9ad0ff', '#b0f0a0'][q % 4], { d: 0.4 + q * 0.08 });
  }
  // the lantern strings: zig-zag from pole to masts to pole down the aisle, and bunting between each pair of poles
  function fairStrings(B) {
    var cols = [PALE, '#ffb46a', '#ff8f7a', '#c8f0a0', PALE, '#ffd36a'], P = [[POLES[1][0], 3.2, POLES[1][1]]].concat(MASTS.map(function (m) { return [m[0], 2.98, m[1]]; }), [[POLES[2][0], 3.2, POLES[2][1]]]), d0 = 0.8, k;
    for (k = 0; k < P.length - 1; k++) { var a = P[k], b = P[k + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      string(a[0], a[1], a[2], b[0], b[1], b[2], 0.06 * len, 0.5, 'fair', cols, d0, 6);
      for (var q = 1; q < 3; q++) { var t = q / 3; pool(lerp(a[0], b[0], t), lerp(a[2], b[2], t), 2.6, PALE, 0.2, 'fair'); }
      d0 += len / 6; }
    [[POLES[0], POLES[1]], [POLES[2], POLES[3]]].forEach(function (pr, j) {
      var at = string(pr[0][0], 2.95, pr[0][1], pr[1][0], 2.95, pr[1][1], 0.22, 0, 'fair'), n = 13, flags = ['#c23b30', '#efe6d2', '#2f6e9c', '#d9a32e', '#3d7a46'];
      for (var q = 0; q < n; q++) { var t0 = (q + 0.15) / n, t1 = (q + 0.85) / n, p0 = at(t0), p1 = at(t1), pm = at((t0 + t1) / 2), c = lin(flags[q % 5]);
        B.raw([p0[0], p0[1], p0[2], pm[0], pm[1] - 0.24, pm[2], p1[0], p1[1], p1[2]], [0, 0, 1, 0, 0, 1, 0, 0, 1], [c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b]); }
    });
    POLES.forEach(function (p) { pool(p[0], p[1], 3.6, WARM, 0.45, p[1] > 0 ? 'fair' : 'gate3fair'); });
    pool(PUMPKINS[0][0], PUMPKINS[0][1], 1.4, CANDLE, 0.25, 'fair'); pool(ORGAN.x - 0.8, ORGAN.z, 2.2, '#ffd8a0', 0.2, 'fair');
  }
  // a striped awning on a pivot at its back edge, so it can be tipped (the leaves lying on it are cards drawn later)
  function awning(scene, s) {
    var b = new WR.Builder(), len = Math.abs(s.xf - s.xb), drop = AWN_HI - AWN_LO, sl = Math.hypot(len, drop) + 0.06, w = s.z1 - s.z0 + 0.14, n = 8, q;
    for (q = 0; q < n; q++) b.box(sl / 2, 0, -w / 2 + (q + 0.5) * w / n, sl, 0.03, w / n + 0.002, q % 2 ? '#efe6d2' : s.col);
    for (q = 0; q < n * 2; q++) { var z2 = -w / 2 + (q + 0.5) * w / (n * 2); b.box(sl + 0.01, -0.11, z2, 0.02, 0.2, w / (n * 2) - 0.025, (q >> 1) % 2 ? '#efe6d2' : s.col); }
    b.box(0, 0.02, 0, 0.06, 0.06, w, '#6b4e32');
    var m = b.mesh(); m.castShadow = true; m.receiveShadow = true;
    var outer = new THREE.Group(), tilt = new THREE.Group(); outer.position.set(s.xb, AWN_HI, s.zc); outer.rotation.y = s.side > 0 ? 0 : Math.PI;
    s.slope = Math.atan2(drop, len); tilt.rotation.z = -s.slope; tilt.add(m); outer.add(tilt); scene.add(outer);
    s.tilt = tilt; s.sl = sl; s.w = w; s.tip = -1; outer.updateMatrixWorld(true);
  }

  /* ---------- the bandstand ---------- */
  var BANDM = null;   // the band (shown for the lantern walk)
  function bandstand(scene, B) {
    var x = BAND.x, z = BAND.z, brick = '#8a4a36', cap = '#d8cfbd', iron = '#2f4a3c', cream = '#efe6d2', green = '#3d6b4f', gold = '#d9b24a', k, q;
    B.add(new THREE.CylinderGeometry(3.02, 3.1, 0.72, 8), brick, x, 0.36, z, Math.PI / 8);
    B.add(new THREE.CylinderGeometry(3.16, 3.16, 0.1, 8), cap, x, 0.76, z, Math.PI / 8);
    B.add(new THREE.CylinderGeometry(2.96, 2.96, 0.04, 8), '#7a5a40', x, 0.83, z, Math.PI / 8);
    var cols = [];
    for (k = 0; k < 8; k++) { var a = k * Math.PI / 4 + Math.PI / 8; cols.push([x + Math.sin(a) * 2.78, z + Math.cos(a) * 2.78]); }
    cols.forEach(function (c) { B.cyl(c[0], 2.27, c[1], 0.06, 0.075, 2.9, iron, 8); B.box(c[0], 3.68, c[1], 0.2, 0.1, 0.2, iron); B.cyl(c[0], 0.95, c[1], 0.1, 0.1, 0.2, iron, 8); });
    for (k = 0; k < 8; k++) { var c1 = cols[k], c2 = cols[(k + 1) % 8];
      limb(B, c1[0], 1.75, c1[1], c2[0], 1.75, c2[1], 0.03, 0.03, iron, 5); limb(B, c1[0], 1.0, c1[1], c2[0], 1.0, c2[1], 0.025, 0.025, iron, 5);
      for (q = 1; q < 6; q++) { var t = q / 6; B.cyl(lerp(c1[0], c2[0], t), 1.37, lerp(c1[1], c2[1], t), 0.013, 0.013, 0.74, iron, 4); }
      // the scalloped valance under the eaves
      limb(B, c1[0], 3.6, c1[1], c2[0], 3.6, c2[1], 0.04, 0.04, cream, 5); }
    // roof: sixteen striped sections rising to a finial
    var P = [], N = [], C = [], top = [x, 5.55, z], R = 3.45, ey = 3.72, cc = [lin(cream), lin(green)];
    for (k = 0; k < 16; k++) { var a0 = k / 16 * 6.283, a1 = (k + 1) / 16 * 6.283, p0 = [x + Math.sin(a0) * R, ey, z + Math.cos(a0) * R], p1 = [x + Math.sin(a1) * R, ey, z + Math.cos(a1) * R];
      var ux = p1[0] - p0[0], uy = 0, uz = p1[2] - p0[2], vx = top[0] - p0[0], vy = top[1] - p0[1], vz = top[2] - p0[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      var tri = ny * 1 > 0 ? [p1, p0, top] : [p0, p1, top], cl = cc[k % 2];
      tri.forEach(function (v) { P.push(v[0], v[1], v[2]); N.push(nx / nl, ny / nl, nz / nl); C.push(cl.r, cl.g, cl.b); }); }
    B.raw(P, N, C);
    B.ball(x, 5.62, z, 0.14, 0.14, 0.14, gold, 8); B.cyl(x, 5.95, z, 0.01, 0.04, 0.6, gold, 5);
    // 24 bulbs under the eaves; strings out to the six lamps round the green
    for (k = 0; k < 24; k++) { var ab = k / 24 * 6.283; bulb(x + Math.sin(ab) * 3.38, ey - 0.12, z + Math.cos(ab) * 3.38, false, 'band', k % 3 ? PALE : '#ffcf80', { d: 0.2 + (k % 12) * 0.06, halo: true, hs: 0.34 }); }
    PARK.forEach(function (l, i) { var dx = l[0] - x, dz = l[1] - z, dl = Math.hypot(dx, dz); string(x + dx / dl * 3.4, ey, z + dz / dl * 3.4, l[0] - dx / dl * 0.2, 2.86, l[1] - dz / dl * 0.2, 0.25, 0.5, 'band', [PALE, '#ffc070', '#ff9f80', PALE], 1.2 + i * 0.15, 5); });
    pool(x, z, 7.5, '#ffd8a0', 0.32, 'band');
    // the band: five players in navy and gold, on the boards, shown for the walk
    var bb = new WR.Builder();
    for (k = 0; k < 5; k++) { var ang = (k - 2) * 0.55 + Math.PI, bx = x + Math.sin(ang) * 1.5, bz = z + Math.cos(ang) * 1.5, fy = 0.85;
      bb.cyl(bx, fy + 0.5, bz, 0.15, 0.2, 1.0, '#1f2d4a', 8); bb.ball(bx, fy + 1.13, bz, 0.12, 0.13, 0.12, ['#e8c0a0', '#c89070', '#a87050'][k % 3], 8);
      bb.cyl(bx, fy + 1.27, bz, 0.12, 0.13, 0.08, '#1f2d4a', 8); bb.cyl(bx, fy + 1.24, bz, 0.15, 0.15, 0.02, '#1f2d4a', 8); bb.box(bx, fy + 0.7, bz, 0.42, 0.06, 0.06, gold);
      var fx = bx - Math.sin(ang) * 0.25, fz = bz - Math.cos(ang) * 0.25; bb.cyl(fx, fy + 0.75, fz, 0.06 + (k % 2) * 0.06, 0.04, 0.36, gold, 8); }
    bb.box(x, 1.25, z + 0.3, 0.05, 0.9, 0.05, '#2a2a2a'); bb.box(x, 1.7, z + 0.3, 0.4, 0.28, 0.02, '#f0e8d8');
    BANDM = bb.mesh(); BANDM.visible = false; scene.add(BANDM);
  }

  /* ---------- the lych gate, the notice board, the fair's banner ---------- */
  var LYCH = [];   // the two door pivots (they swing out for the lantern walk)
  function lychGate(scene, B) {
    var oak = '#6a4a30', oak2 = '#5a3e28', tile = '#5a4038';
    [[-1.62, 16.32], [1.62, 16.32], [-1.62, 16.68], [1.62, 16.68]].forEach(function (p) { B.box(p[0], 1.25, p[1], 0.2, 2.5, 0.2, oak); B.box(p[0], 0.08, p[1], 0.3, 0.16, 0.3, '#8d8576'); });
    [16.32, 16.68].forEach(function (z) { B.box(0, 2.42, z, 3.6, 0.16, 0.18, oak2); });
    [-1.62, 1.62].forEach(function (x) { B.box(x, 2.42, 16.5, 0.16, 0.16, 0.6, oak2); limb(B, x, 2.0, 16.32, x * 0.8, 2.36, 16.32, 0.04, 0.04, oak2, 4); limb(B, x, 2.0, 16.68, x * 0.8, 2.36, 16.68, 0.04, 0.04, oak2, 4); });
    roofX(B, -2.05, 2.05, 16.05, 16.95, 2.5, 3.2, tile, 0.3);
    gableX(B, -2.05, 16.05, 16.95, 2.5, 3.2, oak, -1); gableX(B, 2.05, 16.05, 16.95, 2.5, 3.2, oak, 1);
    B.box(0, 2.42, 16.5, 0.14, 0.1, 0.36, oak2); B.cyl(0, 2.3, 16.5, 0.006, 0.006, 0.18, '#2b2a28', 3);
    B.box(0, 2.18, 16.5, 0.16, 0.03, 0.16, '#2b2a28'); B.box(0, 1.98, 16.5, 0.16, 0.03, 0.16, '#2b2a28');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { B.box(c[0] * 0.07, 2.08, 16.5 + c[1] * 0.07, 0.016, 0.2, 0.016, '#2b2a28'); });
    bulb(0, 2.08, 16.5, true, 'church', CANDLE, { s: 0.05, flick: true, hs: 0.7, d: 0.2 });
    pool(0, 16.0, 2.4, CANDLE, 0.32, 'church');
    // the doors: low slatted gates, hung on the posts, swinging out toward the lane
    [-1, 1].forEach(function (sd) {
      var b = new WR.Builder(), w = 1.4;
      for (var q = 0; q < 6; q++) b.box(-sd * (0.12 + q * 0.235), 0.66, 0, 0.13, 1.06 + (sd < 0 ? q : q) * 0.012, 0.05, q % 2 ? oak : oak2);
      b.box(-sd * w / 2, 0.36, 0.04, w, 0.09, 0.05, oak2); b.box(-sd * w / 2, 1.02, 0.04, w, 0.09, 0.05, oak2); limb(b, -sd * 0.08, 0.36, 0.04, -sd * (w - 0.08), 1.02, 0.04, 0.025, 0.025, oak2, 4);
      var m = b.mesh(); m.castShadow = true; var piv = new THREE.Group(); piv.position.set(sd * 1.45, 0, 16.5); piv.add(m); scene.add(piv); LYCH.push({ piv: piv, side: sd });
    });
  }
  // a canvas sign with a title and lines, in the game's words (drawn again when the language changes). A wide sign
  // (a banner) gets a thin frame, a big title and its line under it.
  function signCanvas(c, title, lines, bg, ink) {
    var g = c.getContext('2d'), w = c.width, h = c.height, T = WR.T || function (s) { return s; }, wide = w > h * 3, m = wide ? 6 : 14;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    var r = WR.rng(77); for (var k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 2); }
    g.strokeStyle = ink; g.lineWidth = wide ? 3 : 6; g.strokeRect(m, m, w - m * 2, h - m * 2);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    function fit(s, f, wt) { g.font = wt + ' ' + f + 'px Nunito, Georgia, serif'; while (g.measureText(s).width > w - 60 && f > 10) { f -= 2; g.font = wt + ' ' + f + 'px Nunito, Georgia, serif'; } }
    var tt = T(title); fit(tt, Math.round(h * (wide ? 0.4 : 0.15)), '800'); g.fillText(tt, w / 2, h * (wide ? 0.37 : 0.2));
    lines.forEach(function (l, i) { var s = T(l); fit(s, Math.round(h * (wide ? 0.22 : 0.1)), '600'); g.fillText(s, w / 2, h * (wide ? 0.74 + i * 0.2 : 0.42 + i * 0.16)); });
  }
  var SIGNS = [];
  function sign(scene, x, y, z, w, h, ry, title, lines, bg, ink, both) {
    var c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); signCanvas(c, title, lines, bg, ink);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    // a sign seen from both sides is printed on both (one double-sided face showed its words backwards from behind)
    if (both) { var back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; m.add(back); }
    SIGNS.push({ c: c, t: t, title: title, lines: lines, bg: bg, ink: ink }); return m;
  }
  function redrawSigns() { SIGNS.forEach(function (s) { signCanvas(s.c, s.title, s.lines, s.bg, s.ink); s.t.needsUpdate = true; }); }

  /* ---------- the churchyard ---------- */
  function churchyard(scene, B) {
    var st = '#a39a88', st2 = '#8e8676', moss = '#6f7a4a';
    // the chest tomb
    var tx = TOMB.x, tz = TOMB.z;
    B.box(tx, 0.42, tz, 0.96, 0.84, 1.76, st); B.box(tx, 0.88, tz, 1.1, 0.1, 1.9, st2); B.box(tx, 0.08, tz, 1.12, 0.16, 1.92, st2);
    B.box(tx - 0.49, 0.45, tz, 0.03, 0.36, 0.9, '#958c7a'); B.box(tx, 0.45, tz + 0.89, 0.5, 0.36, 0.03, '#958c7a');   // panels on the side facing the path and the south end
    // headstones: rounded tops, leaning a little, moss at the foot
    STONES.forEach(function (s, i) {
      var r = WR.rng(1200 + i), h = 0.75 + r() * 0.35, lean = (r() - .5) * 0.12, c = [st, '#9a9282', '#aaa294', '#8f897b'][i % 4];
      var g = new THREE.BoxGeometry(0.14, h, 0.6); g.translate(0, h / 2, 0); g.rotateZ(lean); B.add(g, c, s[0], 0, s[1]);
      var top = new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12, 1, false, 0, Math.PI); top.rotateZ(Math.PI / 2); top.rotateZ(lean); B.add(top, c, s[0] - Math.sin(lean) * h, Math.cos(lean) * h, s[1]);
      B.box(s[0], 0.03, s[1], 0.3, 0.06, 0.7, moss);
    });
    // a stone cross with a ring
    var cx = CROSS.x, cz = CROSS.z;
    B.box(cx, 0.15, cz, 0.5, 0.3, 0.5, st2); B.box(cx, 1.0, cz, 0.16, 1.5, 0.12, st); B.box(cx, 1.45, cz, 0.62, 0.14, 0.12, st);
    var ring = new THREE.TorusGeometry(0.2, 0.035, 6, 20); B.add(ring, st, cx, 1.45, cz);
    // six lanterns on iron crooks either side of the flagged path; the porch light and the lych lantern join them
    CROOKS.forEach(function (c, i) { crook(B, c[0], c[1], c[0] < 0 ? 1 : -1, 'church', 0.45 + (2 - Math.floor(i / 2)) * 0.3); pool(c[0] + (c[0] < 0 ? 0.32 : -0.32), c[1], 1.9, CANDLE, 0.32, 'church'); });
    bulb(11, 2.75, 8.08, true, 'church', WARM, { s: 0.09, hs: 0.9, lamp: true, d: 0.1 }); B.box(11, 2.75, 8.14, 0.16, 0.24, 0.1, '#2b2a28');
    pool(11, 7.6, 3.2, WARM, 0.3, 'church');
    // the notice board by the gate to the fair
    B.box(-3.1, 0.95, 7.6, 0.08, 1.9, 0.08, '#5e4228'); B.box(-2.1, 0.95, 7.6, 0.08, 1.9, 0.08, '#5e4228'); B.box(-2.6, 1.95, 7.62, 1.3, 0.08, 0.3, '#4a3424');
    B.box(-2.6, 1.42, 7.6, 1.06, 0.8, 0.04, '#5e4228');
    sign(scene, -2.6, 1.42, 7.63, 0.98, 0.72, 0, 'Lantern Walk tonight', ['Meet at the lych gate at dusk', 'Lanterns lit at the bandstand', 'Band, cocoa and a waltz'], '#e9dfc6', '#3a2a1a');
  }

  /* ---------- the orchard ---------- */
  function orchard(B) {
    var wood = '#9a7448', wood2 = '#7e5c38';
    // apple crates stacked against the wall, a wheelbarrow, a ladder against a tree
    [[-18.85, 6.4, 0.3, 0], [-18.15, 6.4, 0.3, 1], [-18.5, 6.4, 0.82, 2]].forEach(function (c) {
      var x = c[0], z = c[1], y = c[2];
      for (var q = 0; q < 3; q++) { B.box(x, y - 0.18 + q * 0.16, z - 0.3, 0.66, 0.09, 0.03, q % 2 ? wood : wood2); B.box(x, y - 0.18 + q * 0.16, z + 0.3, 0.66, 0.09, 0.03, q % 2 ? wood : wood2); B.box(x - 0.32, y - 0.18 + q * 0.16, z, 0.03, 0.09, 0.62, wood2); B.box(x + 0.32, y - 0.18 + q * 0.16, z, 0.03, 0.09, 0.62, wood2); }
      B.box(x, y - 0.24, z, 0.64, 0.02, 0.6, wood2);
      if (c[3] !== 1) for (var k = 0; k < 6; k++) B.ball(x - 0.18 + (k % 3) * 0.18, y + 0.1, z - 0.12 + ((k / 3) | 0) * 0.24, 0.075, 0.07, 0.075, k % 2 ? '#b8302a' : '#c8a83a', 7);
    });
    var wx = -11.1, wz = -7.9;
    B.box(wx, 0.52, wz, 0.62, 0.36, 0.9, '#5a6a72'); B.box(wx, 0.72, wz, 0.66, 0.05, 0.94, '#4a5860');
    var wh = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14); wh.rotateZ(Math.PI / 2); B.add(wh, '#2b2a28', wx, 0.2, wz - 0.52);
    [-0.25, 0.25].forEach(function (s) { limb(B, wx + s, 0.4, wz - 0.4, wx + s * 1.3, 0.62, wz + 0.48, 0.022, 0.022, wood2, 5); B.box(wx + s * 1.05, 0.2, wz + 0.25, 0.04, 0.4, 0.04, wood2); });
    for (var k = 0; k < 7; k++) B.ball(wx - 0.18 + (k % 3) * 0.18, 0.78, wz - 0.25 + ((k / 3) | 0) * 0.25, 0.08, 0.07, 0.08, k % 3 ? '#c8a83a' : '#b8302a', 7);
    // the ladder against the middle apple tree
    var t = TREES.filter(function (q) { return q.kind === 'apple'; })[3];
    [-0.2, 0.2].forEach(function (s) { limb(B, t.x + 1.25, 0, t.z + s, t.x + 0.4, 2.3, t.z + s, 0.03, 0.03, wood, 5); });
    for (var q2 = 1; q2 < 7; q2++) { var f = q2 / 7.5; B.box(lerp(t.x + 1.25, t.x + 0.4, f), 2.3 * f, t.z, 0.03, 0.03, 0.42, wood); }
    // two lanterns hung in every apple tree
    TREES.forEach(function (tr, i) {
      if (tr.kind !== 'apple') return;
      for (var q = 0; q < 2; q++) {
        var a = (i * 1.7 + q * 3.1) % 6.283, x = tr.x + Math.cos(a) * tr.R * 0.62, z = tr.z + Math.sin(a) * tr.R * 0.62, y = tr.cy - tr.RY * 0.62;
        WIRES.push(x, y + 0.5, z, x, y + 0.14, z);
        B.box(x, y + 0.12, z, 0.12, 0.02, 0.12, '#2b2a28'); B.box(x, y - 0.1, z, 0.12, 0.02, 0.12, '#2b2a28');
        bulb(x, y, z, true, 'orchard', CANDLE, { s: 0.05, flick: true, hs: 0.65, d: 0.25 + ((i * 2 + q) % 5) * 0.22 });
        pool(x, z, 2.2, CANDLE, 0.3, 'orchard');
      }
    });
  }

  /* ---------- round the walls: lanes, yews, the far hills ---------- */
  function beyond(B) {
    var r = WR.rng(4400), k;
    // yews by the church and along the lane, dark and round
    [[5.6, 15.8, 1.3], [9.5, 15.6, 1.1], [-5.8, 17.8, 1.0], [6.2, 7.9, 0.9], [19.5, 15.2, 1.2], [-25.4, -10.5, 1.1], [10.6, -23, 1.2]].forEach(function (y, i) {
      B.cyl(y[0], 0.5, y[1], 0.16, 0.22, 1.0, '#4a3026', 6);
      B.blob(y[0], 1.3 * y[2] + 0.5, y[1], 1.3 * y[2], '#2c4c33', 1.15, 300 + i); B.blob(y[0] + 0.3, 2.1 * y[2] + 0.5, y[1] - 0.2, 0.9 * y[2], '#34573b', 1.1, 310 + i);
    });
    // a ring of tree clumps and low hills, far off (the fog melts them into the sky)
    for (k = 0; k < 34; k++) {
      var a = k / 34 * 6.283 + r() * 0.12, d = 55 + r() * 30, x = -7 + Math.cos(a) * d, z = -4 + Math.sin(a) * d, s = 3.5 + r() * 3.5, c = ['#3c4a2a', '#5a5a2c', '#6a4a26', '#47502c', '#7a5a2a'][k % 5];
      B.cyl(x, s * 0.4, z, s * 0.08, s * 0.1, s * 0.8, '#3a2c22', 5); B.blob(x, s * 1.25, z, s, c, 0.8, 500 + k);
      if (k % 2) B.blob(x + s * 0.8, s * 0.95, z + s * 0.3, s * 0.75, c, 0.8, 600 + k);
    }
    for (k = 0; k < 9; k++) { var a2 = k / 9 * 6.283 + 0.3, d2 = 125 + (k % 3) * 25, hx = -7 + Math.cos(a2) * d2, hz = -4 + Math.sin(a2) * d2;
      var hg = new THREE.SphereGeometry(1, 16, 6, 0, 6.283, 0, Math.PI / 2); hg.scale(48 + (k % 4) * 14, 14 + (k % 3) * 7, 36); B.add(hg, ['#4d5a34', '#5d6236', '#46532f'][k % 3], hx, -2, hz, a2); }
    // the lane outside the churchyard gate and along the green, with a low verge
    B.box(0.5, 0.004, 18.5, 46, 0.008, 2.6, '#8e8270');
  }

  /* ---------- the windows that light up as the evening comes on ---------- */
  // glass: dark in daylight; its own colour shines (uLit) once the lamps go on inside
  function glassMat(key) {
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(0.2, 0.2, 0.22) });
    m.userData.lit = { value: 0 };
    m.onBeforeCompile = function (sh) { sh.uniforms.uLit = m.userData.lit; sh.fragmentShader = 'uniform float uLit;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * uLit;'); };
    m.customProgramCacheKey = function () { return 'lnglass'; };
    return m;
  }
  var GLASS = [];   // [cottages in three sets, the church]

  /* ---------- soft dark patches under the trees (Low only: no shadow map) ---------- */
  var BLOBS = null;
  function blobs(scene) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(20,16,8,.5)'); gr.addColorStop(1, 'rgba(20,16,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var geo = new THREE.PlaneGeometry(2, 2), mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    BLOBS = new THREE.Group();
    TREES.forEach(function (t) { var m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(t.x + 0.5, 0.021, t.z + 0.3); m.scale.set(t.R * 1.25, t.R * 1.1, 1); BLOBS.add(m); });
    scene.add(BLOBS);
  }

  /* ---------- everything, from plan.draw ---------- */
  var crownMesh = null, crownMat = null, appleMesh = null, BANNER = null;
  var CROWN = { uFull: { value: new Float32Array(16).fill(1) }, uShiv: { value: new Float32Array(16) }, uT: { value: 0 } };
  function drawAll(ctx) {
    var B = ctx.B, scene = ctx.scene;
    lmMake();
    // the trees: wood in the props, every crown in one mesh, apples in another
    TREES.forEach(function (t) { t.lumps = lumpsOf(t); treeWood(B, t); }); makeApples();
    crownMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    crownMesh = new THREE.Mesh(crownGeometry(), crownMat); crownMesh.castShadow = crownMesh.receiveShadow = true;
    crownMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    crownPatch(crownMat, crownMesh.customDepthMaterial);
    scene.add(crownMesh);
    var ag = new THREE.IcosahedronGeometry(0.07, 1); appleMesh = new THREE.InstancedMesh(ag, new THREE.MeshLambertMaterial(), APPLES.length);
    var col = new THREE.Color(); APPLES.forEach(function (a, i) { appleMesh.setColorAt(i, col.copy(lin(a.red ? '#b8302a' : '#a8b03a'))); });
    appleMesh.castShadow = false; appleMesh.receiveShadow = true; scene.add(appleMesh); applesAll();
    // buildings, with their windows in their own meshes
    var WB = [new WR.Builder(), new WR.Builder(), new WR.Builder()], CW = new WR.Builder();
    COTS.forEach(function (c, k) { cottage(B, WB[k % 3], c, k); });
    church(B, CW);
    WB.concat([CW]).forEach(function (b, i) { var m = b.mesh(glassMat()); scene.add(m); GLASS[i] = m.material; });
    lychGate(scene, B); churchyard(scene, B);
    // the gate lamps
    GLAMP.forEach(function (g) { parkLamp(B, g[0], g[1], g[2], 3.0); pool(g[0], g[1], 3.4, WARM, 0.42, g[2]); });
    // the fair: stalls, awnings, lantern strings, bunting, a banner over the gate from the churchyard
    fairProps(B); fairStrings(B); STALLS.forEach(function (s) { awning(scene, s); });
    BANNER = sign(scene, (POLES[0][0] + POLES[1][0]) / 2, 2.42, POLES[0][1], 3.6, 0.56, 0, 'Harvest Fair', ['Lantern Walk tonight'], '#f2e6c8', '#8a2a20', true);
    B.box((POLES[0][0] + POLES[1][0]) / 2, 2.72, POLES[0][1], POLES[1][0] - POLES[0][0] - 0.12, 0.04, 0.04, '#6b4e32');
    orchard(B);
    // the green: the bandstand and the six lamps round it
    bandstand(scene, B);
    PARK.forEach(function (l, i) { parkLamp(B, l[0], l[1], 'park', 3.0); var G2 = group('park'); G2.bulbs[G2.bulbs.length - 1].d = i * 0.35; pool(l[0], l[1], 3.6, WARM, 0.45, 'park'); });
    beyond(B); blobs(scene);
    lights(scene);   // bulbs, halos and wires (part C)
  }

  /* ---------- the light map: pools of lamplight painted into one small texture that lit surfaces read ----------
     It covers x -26..12, z -28..21 at 0.25 m a texel. Each pool is (1 - d²/R²)² of its colour, times its group's
     level; the texture keeps the square root (more steps in the dim parts) and the shaders square it back. */
  var LM = { x0: -26, z0: -28, w: 38, h: 49 }, LM_W = 152, LM_H = 196, LMAX = 1.6;
  var lmData = new Uint8Array(LM_W * LM_H * 4), lmAcc = new Float32Array(LM_W * LM_H * 3), lmTex = null, lmDirty = true, lmT = 0;
  var LMU = { uLm: { value: null }, uLmR: { value: new THREE.Vector4(LM.x0, LM.z0, 1 / LM.w, 1 / LM.h) }, uLmK: { value: 0 }, uLmH: { value: 0.16 } };
  function lmMake() {
    lmTex = new THREE.DataTexture(lmData, LM_W, LM_H, THREE.RGBAFormat); lmTex.magFilter = lmTex.minFilter = THREE.LinearFilter; lmTex.needsUpdate = true; LMU.uLm.value = lmTex;
  }
  function stamp(P, L) {
    var R = P.R, i0 = Math.max(0, Math.floor((P.x - R - LM.x0) * 4)), i1 = Math.min(LM_W - 1, Math.ceil((P.x + R - LM.x0) * 4)), j0 = Math.max(0, Math.floor((P.z - R - LM.z0) * 4)), j1 = Math.min(LM_H - 1, Math.ceil((P.z + R - LM.z0) * 4)), iR = 1 / (R * R);
    for (var j = j0; j <= j1; j++) { var dz = LM.z0 + (j + 0.5) * 0.25 - P.z; for (var i = i0; i <= i1; i++) { var dx = LM.x0 + (i + 0.5) * 0.25 - P.x, q = 1 - (dx * dx + dz * dz) * iR; if (q <= 0) continue; q *= q * L; var o = (j * LM_W + i) * 3; lmAcc[o] += P.r * q; lmAcc[o + 1] += P.gg * q; lmAcc[o + 2] += P.b * q; } }
  }
  function lmPaint() {
    lmAcc.fill(0);
    for (var name in GROUPS) { var G = GROUPS[name]; if (G.level <= 0) continue; for (var k = 0; k < G.pools.length; k++) stamp(G.pools[k], G.level); }
    for (var e = 0; e < FIN.np; e++) stamp(FIN.pools[e], 1);
    for (var n = 0, m = 0; n < lmAcc.length; n += 3, m += 4) { lmData[m] = Math.min(255, Math.sqrt(lmAcc[n] / LMAX) * 255 + 0.5); lmData[m + 1] = Math.min(255, Math.sqrt(lmAcc[n + 1] / LMAX) * 255 + 0.5); lmData[m + 2] = Math.min(255, Math.sqrt(lmAcc[n + 2] / LMAX) * 255 + 0.5); lmData[m + 3] = 255; }
    if (lmTex) lmTex.needsUpdate = true; lmDirty = false;
  }
  // the lamplight at a spot (linear rgb, before the darkness gain): for the hands and tools in front of the camera
  function lmAt(x, z) { var i = Math.floor((x - LM.x0) * 4), j = Math.floor((z - LM.z0) * 4); if (i < 0 || j < 0 || i >= LM_W || j >= LM_H) return null; var o = (j * LM_W + i) * 3; return [lmAcc[o], lmAcc[o + 1], lmAcc[o + 2]]; }

  // any Lambert material: add the light map (by world position, fading out with height) to what it already shows
  var LM_VERT = '#include <project_vertex>\n\t{ vec4 lmw = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\tlmw = instanceMatrix * lmw;\n#endif\n\tvLmW = ( modelMatrix * lmw ).xyz; }\n';
  var LM_FRAG = '{ vec2 lmU = vec2( ( vLmW.x - uLmR.x ) * uLmR.z, ( vLmW.z - uLmR.y ) * uLmR.w ); vec3 lmT = texture2D( uLm, lmU ).rgb;\n\tfloat lmIn = step( 0.0, lmU.x ) * step( lmU.x, 1.0 ) * step( 0.0, lmU.y ) * step( lmU.y, 1.0 );\n\toutgoingLight += diffuseColor.rgb * lmT * lmT * ( uLmK * lmIn ) * clamp( 1.0 - vLmW.y * uLmH, 0.0, 1.0 ); }\n\t#include <envmap_fragment>';
  function lmApply(sh) {
    sh.uniforms.uLm = LMU.uLm; sh.uniforms.uLmR = LMU.uLmR; sh.uniforms.uLmK = LMU.uLmK; sh.uniforms.uLmH = LMU.uLmH;
    sh.vertexShader = 'varying vec3 vLmW;\n' + sh.vertexShader.replace('#include <project_vertex>', LM_VERT);
    sh.fragmentShader = 'uniform sampler2D uLm;\nuniform vec4 uLmR;\nuniform float uLmK;\nuniform float uLmH;\nvarying vec3 vLmW;\n' + sh.fragmentShader.replace('#include <envmap_fragment>', LM_FRAG);
  }
  function lmPatch(m) {
    if (!m || !m.isMeshLambertMaterial || m.userData.lnLm) return; m.userData.lnLm = true;
    var prev = m.hasOwnProperty('onBeforeCompile') ? m.onBeforeCompile : null, k0 = m.hasOwnProperty('customProgramCacheKey') ? m.customProgramCacheKey.call(m) : '';
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); lmApply(sh); };
    m.customProgramCacheKey = function () { return k0 + '|lnlm'; };
    m.needsUpdate = true;
  }
  function lmPatchAll(root) { root.traverse(function (o) { if (!o.isMesh || o.userData.lnSkip) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(lmPatch); }); }

  /* the crowns: each lump of leaves shrinks to its middle as its tree empties (aLump.w is the fullness at which it goes),
     sways a little, shivers when shaken, and glows warm when the sun is behind it. Lumps right in front of the camera
     fold away, so you never see a crown from inside. The shadow pass gets the same shrinking. */
  var CROWN_PARS = 'attribute vec4 aLump;\nattribute float aTree;\nuniform float uFull[ 16 ];\nuniform float uShiv[ 16 ];\nuniform float uT;\n';
  var CROWN_VERT = '#include <begin_vertex>\n\t{ int ti = int( aTree + 0.5 ); float sv = uShiv[ ti ];\n' +
    '\tfloat kk = aLump.w < 0.0 ? 1.0 : smoothstep( aLump.w - 0.07, aLump.w + 0.07, uFull[ ti ] );\n' +
    '#ifndef LN_DEPTH\n\tkk *= smoothstep( 0.8, 1.7, distance( cameraPosition, aLump.xyz ) );\n#endif\n' +
    '\ttransformed = aLump.xyz + ( transformed - aLump.xyz ) * kk;\n' +
    '\tfloat hh = max( 0.0, transformed.y - 1.2 ), ph = aTree * 1.73;\n' +
    '\tvec2 sw = vec2( sin( uT * 0.8 + ph + transformed.x * 0.15 ), cos( uT * 0.63 + ph * 1.3 + transformed.z * 0.15 ) ) * 0.016 * hh;\n' +
    '\tsw += vec2( sin( uT * 29.0 + aLump.x * 4.0 + aLump.y * 3.0 ), cos( uT * 23.0 + aLump.z * 4.0 ) ) * 0.12 * sv;\n' +
    '\ttransformed.xz += sw; transformed.y += sv * 0.05 * sin( uT * 17.0 + aLump.y * 5.0 ); }\n';
  var CROWN_BACK = '#include <aomap_fragment>\n#if NUM_DIR_LIGHTS > 0\n\t{ float bl = pow( max( 0.0, - dot( normalize( vViewPosition ), directionalLights[ 0 ].direction ) ), 4.0 );\n\treflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * bl * 0.55; }\n#endif';
  function crownPatch(mat, depth) {
    var U = CROWN;
    mat.onBeforeCompile = function (sh) { sh.uniforms.uFull = U.uFull; sh.uniforms.uShiv = U.uShiv; sh.uniforms.uT = U.uT;
      sh.vertexShader = CROWN_PARS + sh.vertexShader.replace('#include <begin_vertex>', CROWN_VERT); sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', CROWN_BACK); };
    mat.customProgramCacheKey = function () { return 'lncrown'; };
    depth.onBeforeCompile = function (sh) { sh.uniforms.uFull = U.uFull; sh.uniforms.uShiv = U.uShiv; sh.uniforms.uT = U.uT;
      sh.vertexShader = '#define LN_DEPTH\n' + CROWN_PARS + sh.vertexShader.replace('#include <begin_vertex>', CROWN_VERT); };
    depth.customProgramCacheKey = function () { return 'lncrowndepth'; };
  }

  /* ---------- bulbs, halos and wires ---------- */
  var BULBM = [null, null], HALOM = null, HALOU = { uGain: { value: 1 } }, OFF = lin('#3b342c'), mtx = new THREE.Matrix4();
  var HALO_V = 'varying vec2 vQ;\nvarying vec3 vC;\nvoid main() {\n\tvec4 c = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );\n\tfloat s = length( instanceMatrix[ 0 ].xyz );\n\tc.xyz += normalize( - c.xyz ) * min( s * 0.6, 0.3 );\n\tc.xy += position.xy * s;\n\tvQ = position.xy; vC = instanceColor;\n\tgl_Position = projectionMatrix * c;\n}';
  var HALO_F = 'uniform float uGain;\nvarying vec2 vQ;\nvarying vec3 vC;\nvoid main() {\n\tfloat d = length( vQ ); if ( d > 1.0 ) discard;\n\tfloat a = exp( - d * d * 5.0 ) * ( 1.0 - d ) * uGain;\n\tgl_FragColor = vec4( vC * a, 1.0 );\n}';
  function lights(scene) {
    var sets = [BULBS.filter(function (b) { return !b.big; }), BULBS.filter(function (b) { return b.big; })], geos = [new THREE.OctahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)];
    sets.forEach(function (list, k) {
      if (!list.length) return;
      var m = new THREE.InstancedMesh(geos[k], new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), list.length); m.userData.lnSkip = true;
      list.forEach(function (b, i) { b.mesh = k; b.idx = i; mtx.makeScale(b.s, b.s * (b.big ? 1.3 : 1), b.s); mtx.setPosition(b.x, b.y, b.z); m.setMatrixAt(i, mtx); m.setColorAt(i, OFF); });
      m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); scene.add(m); BULBM[k] = m;
    });
    var hl = BULBS.filter(function (b) { return b.halo; });
    HALOM = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: HALOU, vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hl.length);
    var zero = new THREE.Color(0, 0, 0);
    hl.forEach(function (b, i) { b.hidx = i; mtx.makeScale(b.hs, b.hs, b.hs); mtx.setPosition(b.x, b.y, b.z); HALOM.setMatrixAt(i, mtx); HALOM.setColorAt(i, zero); });
    HALOM.instanceMatrix.needsUpdate = true; HALOM.computeBoundingSphere(); HALOM.renderOrder = 5; HALOM.userData.lnSkip = true; scene.add(HALOM);
    var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WIRES, 3));
    var wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: lin('#26211d') })); scene.add(wire);
  }
  // a bulb's brightness 0..1 (lv): its colour and its halo
  function setBulb(b, lv) {
    if (b.lv === lv) return; b.lv = lv;
    var m = BULBM[b.mesh], c = m.instanceColor.array, o = b.idx * 3;
    c[o] = OFF.r + (b.on[0] - OFF.r) * lv; c[o + 1] = OFF.g + (b.on[1] - OFF.g) * lv; c[o + 2] = OFF.b + (b.on[2] - OFF.b) * lv; m.instanceColor.needsUpdate = true;
    if (b.hidx >= 0) { var h = HALOM.instanceColor.array, q = b.hidx * 3; h[q] = b.dc[0] * lv; h[q + 1] = b.dc[1] * lv; h[q + 2] = b.dc[2] * lv; HALOM.instanceColor.needsUpdate = true; }
  }
  // how a bulb comes on, t seconds after its turn: a lamp stutters, a candle catches
  function catchOn(b, t) {
    if (t <= 0) return 0;
    if (b.flick) return t > 0.5 ? 1 : sstep(0, 0.5, t) * (0.7 + 0.3 * Math.sin(t * 40));
    return t > 0.42 ? 1 : t < 0.05 ? 0.9 : t < 0.1 ? 0.15 : t < 0.15 ? 1 : t < 0.22 ? 0.3 : sstep(0.22, 0.42, t);
  }
  var tinkT = 0;
  // a group comes on (once): bulbs one after another, pools fading up. Instant: as it was when the game was saved.
  function groupOn(name, instant) {
    var G = GROUPS[name]; if (!G || G.on) return; G.on = true; G.done = false; G.t = instant ? G.max + 5 : 0; G.quiet = !!instant; lmDirty = true;
  }
  function lightsTick(dt, ctx) {
    var any = false, now = CROWN.uT.value, A = ctx.Audio;
    for (var name in GROUPS) { var G = GROUPS[name]; if (!G.on || G.done) continue; any = true; G.t += dt;
      G.level = clamp(G.t / (G.max + 0.8), 0, 1);
      for (var k = 0; k < G.bulbs.length; k++) { var b = G.bulbs[k], t = G.t - b.d, was = b.lv;
        setBulb(b, b.flick && t > 0.5 && b.lv > 0 ? b.lv : catchOn(b, t));
        if (!G.quiet && was <= 0 && b.lv > 0 && A.ready && tinkT <= 0) { tinkT = 0.07; A.tone('sine', (b.flick ? 1800 : 2600) + srnd() * 900, 1500, 0.07, 0.012); } }
      if (G.t > G.max + 0.8) { G.done = true; G.level = 1; for (k = 0; k < G.bulbs.length; k++) if (!G.bulbs[k].flick) setBulb(G.bulbs[k], 1); lmDirty = true; } }
    tinkT -= dt;
    // candles and lantern flames: a soft, uneven flicker
    for (var i = 0; i < BULBS.length; i++) { var c = BULBS[i]; if (!c.flick || c.lv <= 0 || !GROUPS[c.g].on) continue; var gt = GROUPS[c.g].t - c.d; if (gt < 0.5) continue;
      var s = c.seed * 1.37; setBulb(c, Math.round((0.84 + 0.1 * Math.sin(now * 7.3 + s) + 0.06 * Math.sin(now * 17.1 + s * 2.1) * Math.sin(now * 2.3 + s)) * 64) / 64); }
    if (any) { lmT += dt; if (lmT > 0.1) { lmT = 0; lmDirty = true; } }
    if (lmDirty) lmPaint();
  }

  /* ---------- the sky: a gradient, the sun's glow, soft clouds, stars and the moon, all in one small shader ---------- */
  var SKY_V = 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
  var SKY_F = [
    'uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGlow; uniform vec3 uCloud; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uSunCol;',
    'uniform float uCloudAmt; uniform float uStars; uniform float uMoon; uniform float uT; uniform float uSunVis;',
    'varying vec3 vDir;',
    'float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }',
    'float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }',
    'float fbm( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < 4; i ++ ) { s += a * vn( p ); p = p * 2.03 + vec2( 17.1, 9.2 ); a *= 0.5; } return s; }',
    'void main() {',
    '  vec3 d = normalize( vDir ); float h = max( d.y, 0.0 );',
    '  vec3 col = mix( uHor, uZen, pow( h, 0.5 ) );',
    '  vec2 sa = normalize( uSunDir.xz + 1e-5 ), da = normalize( d.xz + 1e-5 );',
    '  float band = pow( dot( sa, da ) * 0.5 + 0.5, 3.0 ) * exp( - h * 6.0 );',
    '  col = mix( col, uGlow, band * 0.6 );',
    '  float sd = max( dot( d, uSunDir ), 0.0 );',
    '  col += uGlow * ( pow( sd, 6.0 ) * 0.3 + pow( sd, 48.0 ) * 0.55 ) * uSunVis;',
    '  float cov = 0.0;',
    '  if ( d.y > 0.0 ) {',
    '    vec2 cp = d.xz / ( d.y + 0.18 ) * 1.7 + vec2( uT * 0.004, uT * 0.0016 );',
    '    cov = smoothstep( 0.55 - uCloudAmt * 0.25, 0.88, fbm( cp ) ) * smoothstep( 0.0, 0.16, d.y );',
    '    col = mix( col, uCloud * ( 0.85 + 0.35 * pow( sd, 4.0 ) * uSunVis ), cov * 0.85 );',
    '    vec3 ad = abs( d ); float fc; vec2 uv;',
    '    if ( ad.x >= ad.y && ad.x >= ad.z ) { fc = d.x > 0.0 ? 0.0 : 1.0; uv = d.yz / ad.x; }',
    '    else if ( ad.y >= ad.z ) { fc = 2.0; uv = d.xz / ad.y; } else { fc = d.z > 0.0 ? 4.0 : 5.0; uv = d.xy / ad.z; }',
    '    vec2 g = ( uv * 0.5 + 0.5 ) * 90.0, ci = floor( g ), f = fract( g ); float r = h21( ci + fc * 131.0 );',
    '    if ( r > 0.985 && uStars > 0.0 ) { vec2 sp = vec2( h21( ci + 7.1 + fc ), h21( ci + 3.3 + fc ) ) * 0.6 + 0.2;',
    '      float b = smoothstep( 0.17, 0.0, length( f - sp ) ) * ( 0.65 + 0.35 * sin( uT * ( 1.3 + r * 30.0 ) + r * 400.0 ) ) * ( 0.5 + 33.0 * ( r - 0.985 ) );',
    '      col += vec3( 0.86, 0.9, 1.0 ) * b * uStars * ( 1.0 - cov ) * smoothstep( 0.03, 0.25, d.y ); }',
    '  }',
    '  float md = dot( d, uMoonDir );',
    '  col += vec3( 0.86, 0.9, 1.0 ) * smoothstep( 0.99955, 0.99972, md ) * uMoon * ( 1.0 - cov * 0.7 );',
    '  col += vec3( 0.25, 0.3, 0.45 ) * pow( max( md, 0.0 ), 120.0 ) * uMoon * 0.5;',
    '  col += uSunCol * smoothstep( 0.99935, 0.9996, sd ) * uSunVis;',
    '  col += ( h21( gl_FragCoord.xy ) - 0.5 ) / 255.0;',
    '  gl_FragColor = vec4( col, 1.0 );',
    '}'].join('\n');
  var SKYU = null;
  function skyMake(world) {
    SKYU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
      uSunDir: { value: new THREE.Vector3(0, 0.2, 1) }, uMoonDir: { value: new THREE.Vector3() }, uCloudAmt: { value: 0.5 }, uStars: { value: 0 }, uMoon: { value: 0 }, uT: { value: 0 }, uSunVis: { value: 1 } };
    var old = world.sky.material;
    world.sky.material = new THREE.ShaderMaterial({ uniforms: SKYU, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false });
    if (old.map) old.map.dispose(); old.dispose();
    world.sky.userData.lnSkip = true;
  }

  /* ---------- the evening: everything the light does, as one value D (0 golden hour, 0.5 blue hour, 1 night) ----------
     D follows how much of the village is clear, not the clock: each area cleared moves it on a step (P below). */
  var KD = [0, 0.25, 0.5, 0.75, 1];
  var KEYS = {
    hemiSky: ['#a9c0dc', '#a4a8c8', '#8a86b2', '#4c5e98', '#3a4e8c'], hemiGround: ['#8a6c4a', '#7a5c42', '#5a4238', '#3a3242', '#302c3a'], hemiI: [0.62, 0.56, 0.5, 0.47, 0.5],
    fog: ['#e9cda6', '#e7b98e', '#c6907c', '#3e4c7a', '#1e2849'], near: [45, 44, 40, 36, 30], far: [210, 200, 180, 160, 140], exposure: [1.0, 1.02, 1.1, 1.24, 1.36],
    zen: ['#4a7cbc', '#3e64a6', '#2c407e', '#17244e', '#070c22'], hor: ['#f2d6aa', '#f4ba84', '#ea8e66', '#4f619c', '#202c56'], glow: ['#ffd99c', '#ffc27a', '#ff9a5c', '#a0607a', '#402848'],
    cloud: ['#fff2dc', '#ffe2c4', '#e0a0a0', '#4a5478', '#262e4c'], cloudAmt: [0.55, 0.55, 0.5, 0.42, 0.35], sunEl: [16, 9, 1.5, -4, -12]
  };
  var SUN_K = [[0, 1.25], [0.25, 1.05], [0.5, 0.55], [0.6, 0]], SUN_C = ['#ffd29a', '#ffb170', '#ff8a52'], SUN_AZ = 245 * Math.PI / 180, MOON_AZ = 120 * Math.PI / 180, MOON_EL = 30 * Math.PI / 180;
  var LIN = {}, DSP = {};
  ['hemiSky', 'hemiGround'].forEach(function (k) { LIN[k] = KEYS[k].map(lin); });
  ['fog', 'zen', 'hor', 'glow', 'cloud'].forEach(function (k) { DSP[k] = KEYS[k].map(disp); });
  var SUNL = SUN_C.map(lin), MOONL = lin('#a8bcff');
  function seg(D) { var k = 0; while (k < 3 && D > KD[k + 1]) k++; return [k, clamp((D - KD[k]) / (KD[k + 1] - KD[k]), 0, 1)]; }
  function kv(arr, s) { return lerp(arr[s[0]], arr[s[0] + 1], s[1]); }
  function kc(out, arr, s) { var a = arr[s[0]], b = arr[s[0] + 1]; out.setRGB(lerp(a.r, b.r, s[1]), lerp(a.g, b.g, s[1]), lerp(a.b, b.b, s[1])); return out; }
  function piece(K, D) { if (D <= K[0][0]) return K[0][1]; for (var i = 1; i < K.length; i++) if (D <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (D - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; }
  // how dark it is from how much is clear: golden hour while the churchyard is swept, blue hour by the end of the
  // fair, night by the end of the orchard and full night halfway through the green
  var C0 = AREAS[0].leaves / TOTAL_W, C1 = (AREAS[0].leaves + AREAS[1].leaves) / TOTAL_W, C2 = (AREAS[0].leaves + AREAS[1].leaves + AREAS[2].leaves) / TOTAL_W;
  var D_K = [[0, 0], [C0, 0.22], [C1, 0.5], [C2, 0.76], [C2 + 0.5 * (1 - C2), 1], [1, 1]];
  function progress(ctx) { var L = ctx.leaves, s = 0; for (var i = 0; i < AREAS.length; i++) s += (ctx.state.done[i] ? 1 : L.share(i)) * AREAS[i].leaves; return s / TOTAL_W; }
  function darkOf(P) { return piece(D_K, P); }

  var LOOK = { D: -1, shadowDir: new THREE.Vector3(), sd: new THREE.Vector3(), at: new THREE.Vector3(-7, 0, -4), vmL: null, tc: new THREE.Color(), tc2: new THREE.Color(), boost: [0, 0, 0] };
  function applyLook(ctx, D) {
    var W = ctx.world, s = seg(D), c = LOOK.tc;
    LOOK.D = D;
    kc(W.hemi.color, LIN.hemiSky, s); kc(W.hemi.groundColor, LIN.hemiGround, s); W.hemi.intensity = kv(KEYS.hemiI, s);
    kc(ctx.scene.fog.color, DSP.fog, s); ctx.scene.fog.near = kv(KEYS.near, s); ctx.scene.fog.far = kv(KEYS.far, s);
    ctx.renderer.toneMappingExposure = kv(KEYS.exposure, s);
    // the sun, low in the west-south-west, sets; then the moon (east-south-east) takes over the same light
    var el = kv(KEYS.sunEl, s) * Math.PI / 180, sun = D < 0.6, lightEl = sun ? Math.max(6 * Math.PI / 180, el) : MOON_EL, az = sun ? SUN_AZ : MOON_AZ;
    LOOK.sd.set(Math.sin(az) * Math.cos(lightEl), Math.sin(lightEl), -Math.cos(az) * Math.cos(lightEl));
    W.sun.position.copy(LOOK.at).addScaledVector(LOOK.sd, 80); W.sun.target.position.copy(LOOK.at); W.sun.target.updateMatrixWorld();
    if (sun) { var cs = D < 0.25 ? [0, D / 0.25] : [1, clamp((D - 0.25) / 0.25, 0, 1)]; kc(W.sun.color, SUNL, cs); W.sun.intensity = piece(SUN_K, D); }
    else { W.sun.color.copy(MOONL); W.sun.intensity = 0.26 * sstep(0.6, 0.9, D); }
    if (W.sunDir) W.sunDir.copy(LOOK.sd);
    if (LOOK.sd.dot(LOOK.shadowDir) < 0.99985) { LOOK.shadowDir.copy(LOOK.sd); W.sun.shadow.needsUpdate = true; }
    // the sky
    if (SKYU) {
      kc(SKYU.uZen.value, DSP.zen, s); kc(SKYU.uHor.value, DSP.hor, s); kc(SKYU.uGlow.value, DSP.glow, s); kc(SKYU.uCloud.value, DSP.cloud, s); SKYU.uCloudAmt.value = kv(KEYS.cloudAmt, s);
      SKYU.uSunDir.value.set(Math.sin(SUN_AZ) * Math.cos(el), Math.sin(el), -Math.cos(SUN_AZ) * Math.cos(el)); SKYU.uSunVis.value = sstep(-0.06, 0.04, Math.sin(el));
      SKYU.uMoonDir.value.set(Math.sin(MOON_AZ) * Math.cos(MOON_EL), Math.sin(MOON_EL), -Math.cos(MOON_AZ) * Math.cos(MOON_EL)); SKYU.uMoon.value = sstep(0.55, 0.85, D); SKYU.uStars.value = sstep(0.62, 0.95, D);
      SKYU.uSunCol.value.copy(disp(D < 0.25 ? '#fff0c8' : '#ffc890'));
    }
    // pools of lamplight show as it gets dark; windows light up in three waves, the church when its lamps are on
    LMU.uLmK.value = LMAX * 2.6 * sstep(0.12, 0.8, D);
    HALOU.uGain.value = 0.35 + 0.65 * sstep(0.25, 0.8, D);
    if (GLASS.length) { GLASS[0].userData.lit.value = 1.6 * sstep(0.3, 0.6, D); GLASS[1].userData.lit.value = 1.6 * sstep(0.42, 0.72, D); GLASS[2].userData.lit.value = 1.6 * sstep(0.55, 0.85, D);
      GLASS[3].userData.lit.value = 1.5 * GROUPS.church.level * (0.25 + 0.75 * sstep(0.2, 0.6, D)); }
    vmLight(ctx, D, true);
  }
  // the hands and tools in front of the camera: dimmer and bluer at night, warm near a lamp
  function vmLight(ctx, D, force) {
    var V = LOOK.vmL;
    if (!V) { V = LOOK.vmL = { h: null, d: null }; ctx.vm.scene.children.forEach(function (o) { if (o.isHemisphereLight && !V.h) V.h = { l: o, c: o.color.clone(), g: o.groundColor.clone(), i: o.intensity }; if (o.isDirectionalLight && !V.d) V.d = { l: o, c: o.color.clone(), i: o.intensity }; }); }
    var p = ctx.p, a = lmAt(p.x, p.z), k = LMU.uLmK.value, b = LOOK.boost;
    var tb = a ? [a[0] * k * 0.35, a[1] * k * 0.35, a[2] * k * 0.35] : [0, 0, 0];
    for (var i = 0; i < 3; i++) b[i] += (tb[i] - b[i]) * (force ? 1 : 0.1);
    var n = sstep(0.3, 1, D);
    if (V.h) { V.h.l.color.setRGB(lerp(V.h.c.r, 0.18, n) + b[0], lerp(V.h.c.g, 0.24, n) + b[1], lerp(V.h.c.b, 0.42, n) + b[2]); V.h.l.groundColor.copy(V.h.g).multiplyScalar(1 - 0.7 * n); V.h.l.intensity = V.h.i * (1 - 0.35 * n); }
    if (V.d) { V.d.l.intensity = V.d.i * (1 - 0.8 * n); }
  }

  /* ---------- held leaves: who holds what (rebuilt from the leaves themselves after every new leaf set) ---------- */
  var HL = {}, VBY = [0, 0, 0, 0], vac = { fill: 0, on: false, budget: 0, lastBag: 0, view: null, bag: null, nozzle: null, snd: null, t: 0 };
  function held(h) { var l = HL[h]; return l ? l.length : 0; }
  function holdersOf(ai) {
    var hs = []; TREES.forEach(function (t) { if (t.area === ai) hs.push({ h: t.h, share: t.share }); });
    if (ai === FAIR) STALLS.forEach(function (s) { hs.push({ h: s.h, share: AWN_SHARE }); });
    return hs;
  }
  // an untouched area: some of its leaves start up in its trees and on the awnings (the same ones every load)
  function leafStart(ai, X) {
    var hs = holdersOf(ai); if (!hs.length) return;
    var cnt = X.counts[ai], f0 = X.firstOf[ai], P = cnt % 7919 ? 7919 : 7907, j = 0;
    hs.forEach(function (H) { var n = Math.round(H.share * cnt); while (n > 0 && j < cnt) { var i = f0 + (j * P + 13) % cnt; j++; if (X.st[i] === X.SLEEP && X.hold(i, H.h)) n--; } });
  }
  var SHAKE = [];
  function rescan(ctx) {
    var X = ctx.X, L = ctx.leaves; HL = {}; vac.fill = 0; VBY = [0, 0, 0, 0]; SHAKE.length = 0;
    for (var i = 0; i < X.N; i++) if (X.st[i] === X.HELD) { var h = X.holder[i]; (HL[h] || (HL[h] = [])).push(i); if (h === VAC) { vac.fill += L.fill[X.area[i]]; VBY[X.area[i]]++; } }
    TREES.forEach(function (t) { t.init = Math.max(held(t.h), Math.round(t.share * X.counts[t.area]), 1); t.shaking = false; t.acc = 0; });
    STALLS.forEach(function (s) { s.init = Math.max(held(s.h), Math.round(AWN_SHARE * X.counts[FAIR]), 1); s.tip = held(s.h) > 0 ? -1 : 9; s.drop = null; });
  }
  // where a tree's leaves may come down: its own area's open ground under its crown
  function treeSpots() {
    TREES.forEach(function (t) { t.spots = [];
      WR.discCells(t.x, t.z, t.R * 0.95).forEach(function (c) { if (c >= 0 && !WR.solid[c] && WR.areaOf[c] === t.area && !WR.gateCell[c] && WR.inlet[c] < 0) t.spots.push(c); });
      if (!t.spots.length) WR.discCells(t.x, t.z, t.tr + 1).forEach(function (c) { if (c >= 0 && !WR.solid[c] && WR.areaOf[c] === t.area) t.spots.push(c); }); });
  }
  // one leaf lets go of a tree: from somewhere in the crown, over a spot of open ground, drifting a little outward
  function dropLeaf(ctx, t, i, shaken) {
    var X = ctx.X, n = t.dropN = (t.dropN || 0) + 1, sp = t.spots, c = sp[(hash(n * 7 + t.k * 131 + i) * sp.length) | 0];
    var x = WR.cellX(c) + (hash(i + n) - 0.5) * 0.2, z = WR.cellZ(c) + (hash(i * 3 + n) - 0.5) * 0.2, dx = x - t.x, dz = z - t.z, dl = Math.hypot(dx, dz) || 1;
    var y = t.cy - t.RY * 0.3 + hash(i * 5 + n) * t.RY * 0.6, v = shaken ? 0.25 + hash(i * 11) * 0.45 : 0.06;
    X.release(i, x, y, z, dx / dl * v, shaken ? 0.3 + hash(i * 13) * 0.5 : 0, dz / dl * v);
  }
  function drift(dt, ctx) {
    for (var k = 0; k < TREES.length; k++) { var t = TREES[k], l = HL[t.h]; if (!l || !l.length || t.shaking || !ctx.isOpen(t.area)) continue;
      t.acc += t.init * DRIFT * dt; while (t.acc >= 1 && l.length) { t.acc -= 1; dropLeaf(ctx, t, l.pop(), false); } }
  }
  // hold Use by the trunk: everything still up comes down over about a second and a half
  var TRAUMA = { v: 0, t: 0 };
  function shake(ctx, t) {
    var l = HL[t.h]; if (!l || !l.length) return;
    for (var q = 0; q < l.length; q++) SHAKE.push({ i: l[q], at: q / l.length * 1.3 + hash(l[q] * 3) * 0.15, t: t });
    l.length = 0; t.shaking = true; t.shiver = 1; if (!reduced) TRAUMA.v = Math.min(1, TRAUMA.v + 0.35);
    ctx.state.story.shook = 1; ctx.changed();
    var A = ctx.Audio; if (A.ready) { A.noise(2600, 0.6, 1.1, 0.08); A.noise(5200, 0.9, 1.4, 0.05, 0.12); A.noise(900, 0.7, 0.5, 0.05, 0.05); creak(A); }
    APPLES.forEach(function (a, i) { if (a.t === t && !a.st) { a.st = 1; a.ft = -0.15 - (i % 6) * 0.11; } });
  }
  function shakeTick(dt, ctx) {
    var X = ctx.X;
    for (var k = SHAKE.length - 1; k >= 0; k--) { var s = SHAKE[k]; s.at -= dt; if (s.at > 0) continue;
      if (X.st[s.i] === X.HELD && X.holder[s.i] === s.t.h) dropLeaf(ctx, s.t, s.i, true);
      SHAKE[k] = SHAKE[SHAKE.length - 1]; SHAKE.pop(); }
    TREES.forEach(function (t) { if (t.shaking && !SHAKE.some(function (s) { return s.t === t; })) t.shaking = false; });
  }

  /* ---------- the awnings: tip one and its leaves slide off into the aisle ---------- */
  var CARDS = null, CARD_N = 36;
  function awningCards(ctx) {
    if (CARDS) return;
    var src = ctx.leaves.meshes[0], geo = src.geometry.clone(), mat = new THREE.MeshLambertMaterial({ map: src.material.map, alphaTest: 0.45, side: THREE.DoubleSide });
    CARDS = new THREE.InstancedMesh(geo, mat, STALLS.length * CARD_N); CARDS.receiveShadow = true;
    var r = WR.rng(2600), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), pal = AREAS[FAIR].pal;
    STALLS.forEach(function (s, k) {
      s.tilt.updateMatrixWorld(true); s.cards = [];
      for (var n = 0; n < CARD_N; n++) {
        var u = 0.15 + r() * (s.sl - 0.35), w = (r() - 0.5) * (s.w - 0.3), z2 = 0.03 + r() * 0.012, sz = 0.2 + r() * 0.09;
        e.set((r() - .5) * 0.3, r() * 6.283, (r() - .5) * 0.3); q.setFromEuler(e); v.set(u, z2, w); sc.set(sz, sz, sz); m.compose(v, q, sc); m.premultiply(s.tilt.matrixWorld);
        s.cards.push(m.clone()); CARDS.setMatrixAt(k * CARD_N + n, m); CARDS.setColorAt(k * CARD_N + n, col.set(pal[(r() * pal.length) | 0]).convertSRGBToLinear().multiplyScalar(0.8 + r() * 0.35));
      }
    });
    CARDS.instanceMatrix.needsUpdate = true; CARDS.computeBoundingSphere(); ctx.scene.add(CARDS); lmPatch(mat);
  }
  var ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function showCards(s, k) { for (var n = 0; n < CARD_N; n++) CARDS.setMatrixAt(k * CARD_N + n, s.tip < 0 ? s.cards[n] : ZERO); CARDS.instanceMatrix.needsUpdate = true; }
  function tip(ctx, s) {
    var l = HL[s.h]; if (s.tip >= 0 || !l || !l.length) return;
    s.drop = l.slice(); l.length = 0; s.tip = 0; s.dropped = 0; showCards(s, STALLS.indexOf(s));
    var A = ctx.Audio; if (A.ready) { A.noise(700, 0.5, 0.35, 0.07); A.noise(3200, 0.8, 0.9, 0.06, 0.32); A.tone('sine', 210, 120, 0.25, 0.03, 0.3); }
    ctx.changed();
  }
  function awningTick(dt, ctx) {
    var X = ctx.X;
    STALLS.forEach(function (s) {
      if (s.tip < 0 || s.tip >= 9) return; s.tip += dt;
      if (s.drop) { var want = Math.ceil(s.drop.length * clamp((s.tip - 0.35) / 0.55, 0, 1));
        while (s.dropped < want) { var i = s.drop[s.dropped++], hz = hash(i * 7); if (X.st[i] !== X.HELD || X.holder[i] !== s.h) continue;
          X.release(i, s.xf + s.side * (0.05 + hash(i) * 0.25), AWN_LO - 0.1, s.z0 + 0.3 + hz * (s.z1 - s.z0 - 0.6), s.side * (0.6 + hash(i * 3) * 0.8), -0.2, (hash(i * 5) - 0.5) * 0.4); }
        if (s.dropped >= s.drop.length) s.drop = null; }
      if (s.tip > 1.4) { s.tip = 9; ctx.world.sun.shadow.needsUpdate = true; }
    });
  }
  // the awning's angle: a lift (anticipation), a swing down past its rest, then it hangs steep
  function awningAngle(s) {
    if (s.tip < 0) return -s.slope; var t = s.tip, x;
    if (t < 0.3) x = -0.06 * sstep(0, 0.3, t);
    else if (t < 1.2) { var u = clamp((t - 0.3) / 0.6, 0, 1), c1 = 1.9, b = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); x = lerp(-0.06, 0.72, b); }
    else x = 0.72;
    return -(s.slope + x);
  }

  /* ---------- the leaf vacuum: a narrow cone of suction in front of you, into its own hopper ---------- */
  var RAYS = new Float32Array(9);
  function hopCap(st) { return HOP_CAP[st.up.hopper || 0]; }
  // full when one more leaf of the area you are in would not fit (the fill is a sum of whole leaves, so it stops a
  // little short of the cap; testing against the cap itself left a hopper that took nothing and never said it was full)
  function hopFull(ctx) { var st = ctx.state, per = ctx.leaves.fill[ctx.area] || 0.2; return !!st.up.vacuum && Math.floor((hopCap(st) - vac.fill) / per + 1e-6) < 1; }
  function vacUse(dt, ctx, holdOn, how) {
    var st = ctx.state, X = ctx.X, L = ctx.leaves, p = ctx.p, lv = st.up.suction || 0, cap = hopCap(st), full = hopFull(ctx);
    vac.on = holdOn && !full; vac.t += dt;
    if (holdOn && full && how.press) { ctx.Audio.full(); ctx.say(ctx.T('The hopper is full: empty it at a bin'), 4); }
    vacSound(ctx, vac.on, holdOn && full);
    if (!vac.on) { vac.budget = 0; return null; }
    var ax = how.ahead.x, az = how.ahead.z, R = VAC_R[lv], half = 0.42, cosH = Math.cos(half);
    var fd = X.freeDist(p.x, p.z, ax, az, 1.2), md = clamp(fd - 0.15, 0.3, 0.95), mx = p.x + ax * md, mz = p.z + az * md;
    for (var r = 0; r < 9; r++) { var a = (r / 8 - 0.5) * 2 * half, ca = Math.cos(a), sa = Math.sin(a); RAYS[r] = X.freeDist(mx, mz, ax * ca - az * sa, az * ca + ax * sa, R); }
    var per = L.fill[ctx.area] || 0.2, rate = VAC_RATE[lv];
    vac.budget = Math.min(vac.budget + rate * dt / per, Math.max(1, rate * 0.25 / per));
    var room = Math.floor((cap - vac.fill) / per + 1e-6), hits = 0, pull = 26 * (1 + lv * 0.15), list = HL[VAC] || (HL[VAC] = []);
    var x0 = Math.min(mx, mx + ax * R) - R * 0.45, x1 = Math.max(mx, mx + ax * R) + R * 0.45, z0 = Math.min(mz, mz + az * R) - R * 0.45, z1 = Math.max(mz, mz + az * R) + R * 0.45;
    X.eachIn(x0, z0, x1, z1, function (i) {
      var dx = X.px[i] - mx, dz = X.pz[i] - mz, d = Math.hypot(dx, dz); if (d > R) return;
      var fwd = (dx * ax + dz * az) / (d || 1); if (d > 0.5 && fwd < cosH) return;
      if (d > 0.5) { var side = (ax * dz - az * dx) / d, bin = Math.round((Math.asin(clamp(side, -1, 1)) / half * 0.5 + 0.5) * 8); if (d > RAYS[clamp(bin, 0, 8)]) return; }
      hits++;
      if (d < 0.42 && vac.budget >= 1 && room > 0) { var ar = X.area[i]; if (X.hold(i, VAC)) { list.push(i); vac.fill += L.fill[ar]; VBY[ar]++; vac.budget -= 1; room--; } return; }
      if (!X.isAwake(i)) X.wake(i);
      var k = pull * (1 - 0.6 * d / R) * dt / (d || 1); X.vx[i] -= dx * k; X.vz[i] -= dz * k; if (d < 1.3) X.vy[i] += 5 * dt; X.spin[i] += 6 * dt;
    });
    if (hopFull(ctx)) { ctx.Audio.full(); ctx.say(ctx.T('The hopper is full: empty it at a bin'), 5); }
    return { hits: hits, scrape: false, blow: false };
  }
  function vacSound(ctx, on, clog) {
    var A = ctx.Audio, S = vac.snd; if (!A.ready || !S) return; var t = A.ctx().currentTime, hg = S.hiss.g.gain, og = S.g.gain;
    hg.cancelScheduledValues(t); hg.setTargetAtTime(on ? 0.11 : 0, t, on ? 0.08 : 0.15); hg.setTargetAtTime(0, t + 0.25, 0.12);
    og.cancelScheduledValues(t); og.setTargetAtTime(on ? 0.05 : clog ? 0.02 : 0, t, 0.12); og.setTargetAtTime(0, t + 0.25, 0.12);
    S.hiss.f.frequency.setTargetAtTime(on ? 2100 + Math.sin(vac.t * 9) * 150 : 1400, t, 0.1); S.o.frequency.setTargetAtTime(on ? 118 : clog ? 150 : 70, t, 0.2);
  }
  // the model: a long nozzle held low in front, a canister on your hip and the hopper bag, which swells as it fills
  function vacModel(kit) {
    var g = new THREE.Group(), b = new kit.Builder();
    b.ball(0, 0, 0.05, 0.075, 0.085, 0.13, '#3f7a5a', 12); b.ball(0, -0.01, 0.15, 0.06, 0.07, 0.05, '#2f2f33', 10); b.box(0, 0.115, 0.05, 0.026, 0.026, 0.18, '#2f2f33'); b.box(0, 0.08, -0.03, 0.026, 0.07, 0.026, '#2f2f33'); b.box(0, 0.08, 0.13, 0.026, 0.07, 0.026, '#2f2f33');
    kit.tube(b, 0, -0.01, -0.02, 0.05, 0.045, 0.06, '#e0b53a');
    var body = b.mesh(); g.add(body);
    var nb = new kit.Builder(); kit.tube(nb, 0, 0, 0, 0.045, 0.06, 0.95, '#3b3b40'); kit.tube(nb, 0, 0, 0.95, 0.07, 0.085, 0.07, '#e0b53a');
    var noz = nb.mesh(); noz.rotation.set(Math.PI - 0.2, 0, 0); noz.position.set(0, -0.02, -0.06); g.add(noz); vac.nozzle = noz;
    var f = kit.fist(1); f.position.set(0, 0.14, 0.05); f.rotation.set(0, 0, -0.2); f.scale.setScalar(0.8); g.add(f);
    var ab = new kit.Builder(); kit.tube(ab, 0, 0, 0, 0.036, 0.048, 0.42, kit.SLEEVE); var arm = ab.mesh(); arm.position.set(0.005, 0.14, 0.085); arm.rotation.set(0.5, 0.3, 0); arm.scale.set(0.85, 0.85, 1); g.add(arm);
    var hb = new kit.Builder(); hb.ball(0, 0, 0, 0.13, 0.15, 0.13, '#c9b48a', 12); hb.ball(0, 0.03, 0, 0.11, 0.1, 0.11, '#a8672b', 10); hb.cyl(0, 0.15, 0, 0.05, 0.08, 0.06, '#8f7447', 10);
    var bag = hb.mesh(); bag.position.set(-0.34, -0.2, 0.12); g.add(bag); vac.bag = bag;
    var hose = new kit.Builder(); kit.tube(hose, 0, 0, 0, 0.022, 0.022, 0.42, '#3b3b40'); var hm = hose.mesh(); hm.position.set(-0.3, -0.08, 0.1); hm.rotation.set(0.2, 1.25, 0); g.add(hm);
    g.position.set(0.22, -0.3, -0.5); g.rotation.set(-0.22, 0.18, 0); vac.view = g;
    return g;
  }
  function vacAnimate(dt, ctx) {
    if (!vac.view || !vac.view.visible) return;
    var cap = hopCap(ctx.state), f = clamp(vac.fill / cap, 0, 1), s = 0.55 + 0.6 * f, j = vac.on ? 0.004 : 0;
    vac.bag.scale.set(s, 0.6 + 0.55 * f, s);
    vac.view.position.set(0.22 + Math.sin(vac.t * 41) * j, -0.3 + Math.cos(vac.t * 37) * j, -0.5);
  }
  // empty the hopper at a bin: every leaf in it is paid for (a fifth more when it is nearly full)
  function emptyHopper(ctx, bi) {
    var X = ctx.X, l = HL[VAC], st = ctx.state; if (!l || !l.length) return;
    var full = vac.fill >= hopCap(st) * 0.95, before = st.acorns, units = 0, b = WR.BINS[bi], pal = AREAS[ctx.area].pal, n = Math.min(36, Math.round(l.length / 6) + 6);
    l.slice().forEach(function (i) { if (X.st[i] === X.HELD && X.holder[i] === VAC) { units += X.w[X.area[i]]; X.collect(i, 'hopper'); } });
    l.length = 0; if (full) ctx.pay(units * 0.2);
    st.binFill = Math.min(1, (st.binFill || 0) + vac.fill / 2500); ctx.world.bins.forEach(function (B) { B.heap.scale.y = 0.3 + st.binFill * 0.9; });
    vac.fill = 0; VBY = [0, 0, 0, 0];
    for (var k = 0; k < n; k++) ctx.fx.spawn(b.x + (hash(k * 3) - .5) * 0.8, 1.5 + hash(k * 5) * 0.8, b.z + (hash(k * 7) - .5) * 0.8, (hash(k * 11) - .5), -0.5 - hash(k * 13), (hash(k * 17) - .5), 1.1 + hash(k) * 0.5, pal[k % pal.length], 0.22, 0.5);
    ctx.Audio.bin(); ctx.Audio.coin();
    ctx.toast(ctx.T('+{n} acorns', { n: Math.round(st.acorns - before) }) + (full ? ' · ' + ctx.T('full hopper bonus') : ''));
    ctx.changed(); ctx.save();
  }
  function nearBin(p) { for (var k = 0; k < WR.BINS.length; k++) { var b = WR.BINS[k]; if (Math.hypot(b.x - p.x, b.z - p.z) < 3.2) return k; } return -1; }

  /* ---------- sound: the fair organ, the bell, the band's waltz, birds by day and an owl and crickets by night ---------- */
  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // one note through a soft filter (a reed, a horn, a bass)
  function voice(A, f, t, dur, vol, type, cut, att) {
    var ac = A.ctx(), o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(vol * 0.55, t + att, dur * 0.5); g.gain.setTargetAtTime(0.0001, t + dur, 0.07);
    o.connect(fl); fl.connect(g); g.connect(A.master()); o.start(t); o.stop(t + dur + 0.6);
  }
  function creak(A) { var t = A.ctx().currentTime; voice(A, 72, t, 0.55, 0.05, 'sawtooth', 320, 0.06); voice(A, 58, t + 0.25, 0.5, 0.035, 'sawtooth', 260, 0.08); }
  function bell(A, t, f0, vol) {
    var ac = A.ctx(), out = A.master();
    [[0.5, 0.5, 4.5], [1, 1, 3.4], [1.2, 0.5, 2.4], [1.5, 0.32, 1.8], [2, 0.3, 1.4], [2.5, 0.16, 1.0], [3, 0.1, 0.8]].forEach(function (q) {
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * q[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * q[1], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + q[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.05); });
  }
  // the fair organ: a bright tune in C, eighth notes, with an oom-pah under it
  var ORGAN_N = [67, 72, 76, 72, 79, 76, 72, 76, 77, 74, 71, 74, 79, 77, 76, 74, 76, 72, 67, 72, 81, 79, 77, 76, 74, 79, 77, 74, 72, 0, 0, 0, 0, 0, 0, 0];
  var ORGAN_B = [48, 48, 43, 43, 48, 41, 43, 48, 0];
  // the band's waltz in F (3/4): melody [midi, beats], one chord a bar
  var WALTZ = [[69, 2], [72, 1], [77, 2], [76, 1], [74, 2], [72, 1], [67, 3], [70, 2], [74, 1], [72, 2], [69, 1], [67, 1], [69, 1], [70, 1], [69, 3],
    [69, 2], [72, 1], [74, 2], [77, 1], [76, 2], [74, 1], [72, 3], [69, 1], [72, 1], [77, 1], [74, 2], [70, 1], [69, 1], [67, 1], [64, 1], [65, 3]];
  var CHORDS = { F: [41, [57, 60, 65]], C: [48, [55, 60, 64]], Bb: [46, [58, 62, 65]], Dm: [50, [57, 62, 65]], Gm: [43, [58, 62, 67]] };
  var BARS = ['F', 'F', 'C', 'C', 'Bb', 'F', 'C', 'F', 'F', 'Dm', 'Gm', 'C', 'F', 'Bb', 'C', 'F'];
  var MEL_AT = {}; (function () { var b = 0; WALTZ.forEach(function (n) { MEL_AT[b] = n; b += n[1]; }); })();
  var SEQ = { org: { on: false, next: 0, i: 0 }, wz: { on: false, next: 0, b: 0, rest: 0 } };
  function seqTick(ctx) {
    var A = ctx.Audio; if (!A.ready) return; var now = A.ctx().currentTime, p = ctx.p, st = ctx.state, O = SEQ.org, W = SEQ.wz;
    var dO = Math.hypot(p.x - ORGAN.x, p.z - ORGAN.z), wantO = !st.done[FAIR] && LOOK.D < 0.5 && dO < 40 && ctx.playing;
    if (wantO) { if (!O.on) { O.on = true; O.next = now + 0.1; O.i = 0; }
      var gO = Math.pow(clamp(1 - dO / 40, 0, 1), 1.5) * 0.05;
      while (O.next < now + 0.3) { var n = ORGAN_N[O.i % ORGAN_N.length], bar = Math.floor((O.i % ORGAN_N.length) / 4);
        if (n) { voice(A, mf(n), O.next, 0.17, gO, 'square', 2400, 0.004); voice(A, mf(n - 12), O.next, 0.17, gO * 0.5, 'triangle', 1800, 0.004); }
        if (O.i % 2 === 0 && ORGAN_B[bar]) voice(A, mf(ORGAN_B[bar] + (O.i % 4 ? 7 : 0)), O.next, 0.16, gO * 0.9, 'triangle', 700, 0.005);
        O.i++; O.next += 0.2; } }
    else O.on = false;
    if (FIN.music && ctx.playing) {
      var beat = 60 / 132, dW = Math.hypot(p.x - BAND.x, p.z - BAND.z), gW = (0.3 + 0.7 * clamp(1 - dW / 45, 0, 1)) * 0.06;
      if (!W.on) { W.on = true; W.next = now + 0.2; W.b = 0; W.rest = 0; }
      while (W.next < now + 0.3) {
        if (W.rest > 0) { W.rest--; W.next += beat; continue; }
        var lb = W.b % 48, ch = CHORDS[BARS[Math.floor(lb / 3)]], m = MEL_AT[lb], round = Math.floor(W.b / 48);
        if (lb % 3 === 0) voice(A, mf(ch[0]), W.next, beat * 0.9, gW * 1.3, 'sawtooth', 420, 0.03);
        else ch[1].forEach(function (c) { voice(A, mf(c), W.next, beat * 0.45, gW * 0.32, 'sawtooth', 900, 0.02); });
        if (m) { voice(A, mf(m[0] + (round % 2 ? 12 : 0)), W.next, m[1] * beat * 0.92, gW * (round % 2 ? 0.55 : 0.8), 'sawtooth', 1500, 0.035); if (!(round % 2)) voice(A, mf(m[0] - 12), W.next, m[1] * beat * 0.9, gW * 0.3, 'triangle', 900, 0.03); }
        W.b++; W.next += beat; if (W.b % 192 === 0) W.rest = 24; }
    } else W.on = false;
  }
  var AMB = { owl: 14, cr: 2, loops: null };
  function ambTick(dt, ctx) {
    var A = ctx.Audio, D = LOOK.D; if (!A.ready) return;
    A.amb.birds = Math.max(0, 1 - 1.5 * D); A.amb.wind = 0.7 + 0.3 * D;
    AMB.owl -= dt; if (AMB.owl <= 0) { AMB.owl = 18 + srnd() * 26; if (D > 0.72) { A.tone('sine', 415, 385, 0.32, 0.03); A.tone('sine', 405, 360, 0.6, 0.026, 0.55); A.tone('sine', 400, 350, 0.25, 0.016, 1.3); } }
    AMB.cr -= dt; if (AMB.cr <= 0) { AMB.cr = 0.8 + srnd() * 0.7; if (D > 0.75) { var f = 4200 + srnd() * 300; for (var k = 0; k < 3; k++) A.tone('sine', f, f * 0.99, 0.022, 0.0045, k * 0.05); } }
    var L = AMB.loops; if (L && L.crowd) { var p = ctx.p, d = Math.hypot(p.x - 0.5, p.z + 1), t = A.ctx().currentTime, cg = L.crowd.g.gain;
      cg.cancelScheduledValues(t); cg.setTargetAtTime(!ctx.state.done[FAIR] && D < 0.6 ? 0.035 * clamp(1 - d / 32, 0, 1) : 0, t, 0.5); cg.setTargetAtTime(0, t + 0.4, 0.3); }
  }
  function birdCall(A) {
    var v = 0.02 * A.amb.birds, t = 0, k, f, d; if (v <= 0.001) return;
    if (LOOK.D < 0.4) { var n = 4 + ((srnd() * 4) | 0); for (k = 0; k < n; k++) { f = 1300 + srnd() * 1200; d = 0.08 + srnd() * 0.14; A.tone('sine', f, f * (0.85 + srnd() * 0.35), d, v, t); t += d + 0.02 + srnd() * 0.05; } }
    else { var n2 = 6 + ((srnd() * 6) | 0); for (k = 0; k < n2; k++) { f = 2800 + srnd() * 2400; d = 0.04 + srnd() * 0.06; A.tone('sine', f, f * (0.7 + srnd() * 0.6), d, v * 0.8, t); t += d + 0.015; } }
  }

  /* ---------- the lantern walk ---------- */
  var FIN = { on: false, t: 0, bells: 0, music: false, arrived: false, light: null, W: null, said: 0, settled: 0, lmT: 0, pools: [], np: 0 };
  // in along the lane from the east, through the lych gate, down the flagged path, across the fair, down the green's
  // path, then round the bandstand to their places. They set off once the lych gate is open (WALK_T0 s after the bell).
  var ROUTE = [[12, 18.5], [0, 18.5], [0, 16.8], [0, 7.4], [0.5, -8.6], [0.5, -15.5], [-2.04, -15.84]], RLEN = [0], WALK_N = 24, WALK_V = 1.6, WALK_GAP = 1.5, RING = 5, WALK_T0 = 4.2;
  (function () { for (var k = 1; k < ROUTE.length; k++) RLEN.push(RLEN[k - 1] + Math.hypot(ROUTE[k][0] - ROUTE[k - 1][0], ROUTE[k][1] - ROUTE[k - 1][1])); })();
  var RING_A0 = Math.atan2(ROUTE[ROUTE.length - 1][1] - BAND.z, ROUTE[ROUTE.length - 1][0] - BAND.x);
  for (var fp = 0; fp < WALK_N; fp++) FIN.pools.push({ x: 0, z: 0, R: 1.9, r: 0, gg: 0, b: 0 });
  function walkers(scene) {
    var parts = [
      { g: new THREE.CylinderGeometry(0.17, 0.27, 1.05, 10), y: 0.6, m: new THREE.MeshLambertMaterial() },
      { g: new THREE.SphereGeometry(0.125, 10, 8), y: 1.27, m: new THREE.MeshLambertMaterial() },
      { g: new THREE.CylinderGeometry(0.12, 0.15, 0.13, 10), y: 1.39, m: new THREE.MeshLambertMaterial() },
      { g: new THREE.CylinderGeometry(0.011, 0.011, 0.9, 4), y: 0, m: new THREE.MeshLambertMaterial({ color: lin('#4a3424') }) },
      { g: new THREE.IcosahedronGeometry(0.06, 1), y: 0, m: new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }) },
      { g: new THREE.CylinderGeometry(0.045, 0.055, 1, 6), y: 0, m: new THREE.MeshLambertMaterial() }];   // the sleeve of the arm that holds the pole
    var coats = ['#4a5a6a', '#7a3a2a', '#3a5a3a', '#6a5a3a', '#2f3a52', '#8a6a4a', '#5a3a4a', '#3f4f3f'], skins = ['#e8c0a0', '#c89070', '#a87050', '#f0d0b0', '#8a5a3a'], hats = ['#c23b30', '#2f6e9c', '#d9a32e', '#efe6d2', '#3d7a46'];
    var W = FIN.W = { parts: parts, list: [], halo: null }, col = new THREE.Color(), r = WR.rng(9900);
    parts.forEach(function (P) { P.mesh = new THREE.InstancedMesh(P.g, P.m, WALK_N); P.mesh.visible = false; P.mesh.frustumCulled = false; P.mesh.userData.lnSkip = P.m.isMeshBasicMaterial; scene.add(P.mesh); });
    for (var k = 0; k < WALK_N; k++) {
      var kid = r() < 0.28, w = { k: k, s: kid ? 0.72 : 0.92 + r() * 0.16, hat: r() < 0.6, ph: r() * 6.283, lv: 0, c: lin(['#ffb860', '#ffc878', '#ff9a50', '#ffd090'][k % 4]) };
      parts[0].mesh.setColorAt(k, col.copy(lin(coats[k % coats.length]))); parts[1].mesh.setColorAt(k, col.copy(lin(skins[(k * 3) % skins.length])));
      parts[2].mesh.setColorAt(k, col.copy(lin(hats[(k * 7) % hats.length]))); parts[3].mesh.setColorAt(k, col.setRGB(1, 1, 1)); parts[4].mesh.setColorAt(k, col.setRGB(0, 0, 0));
      parts[5].mesh.setColorAt(k, col.copy(lin(coats[k % coats.length])).multiplyScalar(0.85));
      W.list.push(w);
    }
    W.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), HALOM.material, WALK_N); W.halo.visible = false; W.halo.frustumCulled = false; W.halo.renderOrder = 5; W.halo.userData.lnSkip = true;
    for (k = 0; k < WALK_N; k++) W.halo.setColorAt(k, col.setRGB(0, 0, 0)); scene.add(W.halo);
  }
  var wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), wv = new THREE.Vector3(), ws = new THREE.Vector3(), TV = new THREE.Vector3(), TQ = new THREE.Quaternion(), UPY = new THREE.Vector3(0, 1, 0), WHALO = disp('#ffb870');
  var WAT = { x: 0, z: 0, yaw: 0, moving: false, started: false };
  // where walker k is at time t (since they set off): along the route, then round the ring to its place, facing the bandstand
  function walkerAt(k, t, o) {
    var s0 = t - k * WALK_GAP / WALK_V, s = Math.max(0, s0) * WALK_V, last = RLEN[RLEN.length - 1]; o.started = s0 > 0;
    if (s < last) { var i = 1; while (i < RLEN.length - 1 && RLEN[i] < s) i++; var a = ROUTE[i - 1], b = ROUTE[i], f = (s - RLEN[i - 1]) / (RLEN[i] - RLEN[i - 1]);
      o.x = lerp(a[0], b[0], f); o.z = lerp(a[1], b[1], f); o.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); o.moving = true; return o; }
    var arc = (WALK_N - k) / WALK_N * 6.283 * 0.94, gone = Math.min(arc, (s - last) / RING), ang = RING_A0 + gone;
    o.moving = gone < arc; o.x = BAND.x + Math.cos(ang) * RING; o.z = BAND.z + Math.sin(ang) * RING;
    o.yaw = o.moving ? Math.atan2(Math.sin(ang), -Math.cos(ang)) : Math.atan2(o.x - BAND.x, o.z - BAND.z); return o;
  }
  function walkersTick(dt) {
    var W = FIN.W; if (!W || !FIN.on) return; var T0 = FIN.t - WALK_T0, P = W.parts, all = true, n2;
    FIN.np = 0;
    for (var k = 0; k < WALK_N; k++) {
      var w = W.list[k], at = walkerAt(k, T0, WAT);
      if (!at.started) {   // not set off yet: not shown
        for (n2 = 0; n2 < P.length; n2++) P[n2].mesh.setMatrixAt(k, ZERO); W.halo.setMatrixAt(k, ZERO); all = false; continue; }
      var bob = at.moving ? Math.abs(Math.sin(T0 * 5.2 + w.ph)) * 0.05 : 0, sway = at.moving ? Math.sin(T0 * 2.6 + w.ph) * 0.05 : Math.sin(T0 * 1.1 + w.ph) * 0.02;
      if (at.moving) all = false;
      wq.setFromAxisAngle(UPY, at.yaw);
      for (n2 = 0; n2 < 3; n2++) { wv.set(0, P[n2].y * w.s + bob, 0).applyQuaternion(wq); wv.x += at.x; wv.z += at.z; wm.compose(wv, wq, n2 === 2 && !w.hat ? ws.set(0, 0, 0) : ws.set(w.s, w.s, w.s)); P[n2].mesh.setMatrixAt(k, wm); }
      // the pole from the hand to the lantern, held out in front
      var hx = 0.2 * w.s, hy = 1.0 * w.s + bob, hz = -0.25 * w.s, lx = 0.28 * w.s + sway, ly = 1.45 * w.s + bob, lz = -0.72 * w.s;
      wv.set((hx + lx) / 2, (hy + ly) / 2, (hz + lz) / 2).applyQuaternion(wq); wv.x += at.x; wv.z += at.z;
      TV.set(lx - hx, ly - hy, lz - hz); var len = TV.length(); TV.multiplyScalar(1 / len).applyQuaternion(wq); TQ.setFromUnitVectors(UPY, TV); wm.compose(wv, TQ, ws.set(1, len / 0.9, 1)); P[3].mesh.setMatrixAt(k, wm);
      // the arm: a sleeve from the shoulder to the hand on the pole
      var sx = 0.15 * w.s, sy = 1.07 * w.s + bob, sz = -0.02 * w.s;
      wv.set((sx + hx) / 2, (sy + hy) / 2, (sz + hz) / 2).applyQuaternion(wq); wv.x += at.x; wv.z += at.z;
      TV.set(hx - sx, hy - sy, hz - sz); len = TV.length(); TV.multiplyScalar(1 / len).applyQuaternion(wq); TQ.setFromUnitVectors(UPY, TV); wm.compose(wv, TQ, ws.set(w.s, len + 0.04, w.s)); P[5].mesh.setMatrixAt(k, wm);
      wv.set(lx, ly - 0.1, lz).applyQuaternion(wq); wv.x += at.x; wv.z += at.z;
      wm.makeScale(w.s, w.s * 1.25, w.s); wm.setPosition(wv); P[4].mesh.setMatrixAt(k, wm);
      var age = T0 - k * WALK_GAP / WALK_V, lv = Math.min(1, age * 2) * (0.85 + 0.1 * Math.sin(T0 * 7.7 + w.ph * 5) + 0.05 * Math.sin(T0 * 19 + w.ph));
      P[4].mesh.instanceColor.setXYZ(k, OFF.r + (w.c.r * 1.7 - OFF.r) * lv, OFF.g + (w.c.g * 1.7 - OFF.g) * lv, OFF.b + (w.c.b * 1.7 - OFF.b) * lv);
      wm.makeScale(0.55, 0.55, 0.55); wm.setPosition(wv); W.halo.setMatrixAt(k, wm); W.halo.instanceColor.setXYZ(k, WHALO.r * lv, WHALO.g * lv, WHALO.b * lv);
      var pl = FIN.pools[FIN.np++]; pl.x = wv.x; pl.z = wv.z; pl.r = w.c.r * 0.22 * lv; pl.gg = w.c.g * 0.22 * lv; pl.b = w.c.b * 0.22 * lv;
    }
    for (n2 = 0; n2 < P.length; n2++) { P[n2].mesh.instanceMatrix.needsUpdate = true; if (P[n2].mesh.instanceColor) P[n2].mesh.instanceColor.needsUpdate = true; }
    W.halo.instanceMatrix.needsUpdate = true; W.halo.instanceColor.needsUpdate = true;
    if (all && !FIN.arrived) { FIN.arrived = true; FIN.settled = 0; }
    return all;
  }
  function startFinale(ctx, instant) {
    if (FIN.on) return; FIN.on = true; FIN.t = instant ? 1e4 : 0; FIN.bells = instant ? 8 : 0; FIN.music = !!instant; FIN.arrived = false; FIN.said = instant ? 9 : 0;
    groupOn('band', instant); groupOn('park', instant);
    BANDM.visible = true; FIN.W.parts.forEach(function (P) { P.mesh.visible = true; }); FIN.W.halo.visible = true;
    if (instant) { FIN.light.intensity = 6; LYCH.forEach(function (d) { d.piv.rotation.y = d.side * 1.65; }); walkersTick(0); lmDirty = true; }
    else { ctx.say(ctx.T('Listen: the church bell. The lantern walk is on its way'), 10); }
  }
  function finaleTick(dt, ctx) {
    if (!FIN.on) return; var A = ctx.Audio;
    FIN.t += dt;
    if (FIN.bells < 8 && FIN.t > 0.6 + FIN.bells * 1.7) { if (A.ready) bell(A, A.ctx().currentTime + 0.02, 330, 0.09); FIN.bells++; }
    if (!FIN.music && FIN.t > 14) FIN.music = true;
    if (FIN.light.intensity < 6) FIN.light.intensity = Math.min(6, FIN.light.intensity + dt * 2);
    var open = clamp((FIN.t - 3) / 2.5, 0, 1); LYCH.forEach(function (d) { d.piv.rotation.y = d.side * 1.65 * sstep(0, 1, open); });
    if (FIN.said < 1 && FIN.t > 4) { FIN.said = 1; ctx.say(ctx.T('The lych gate is open: here they come, up through the village'), 10); }
    if (FIN.arrived && FIN.said < 2) { FIN.said = 2; ctx.toast(ctx.T('The lantern walk has reached the bandstand') + '<small>' + ctx.T('Ashby Green is swept and lit. Thank you') + '</small>', true, 9); if (A.ready) A.fanfare(); }
  }

  /* ---------- apples: on the tree (st 0), falling (1; ft is the time since they let go, below 0 a wait), on the grass (2) ---------- */
  var am = new THREE.Matrix4(), AQ = new THREE.Quaternion(), AV = new THREE.Vector3(), AS = new THREE.Vector3(1, 1, 1);
  function applePut(i) {
    var a = APPLES[i];
    if (a.st === 2) AV.set(a.gx, 0.06, a.gz);
    else if (a.st === 1 && a.ft > 0) { var u = Math.min(1, a.ft / 0.55); AV.set(lerp(a.x, a.gx, u), lerp(a.y, 0.06, u * u), lerp(a.z, a.gz, u)); }
    else AV.set(a.x, a.y, a.z);
    am.compose(AV, AQ, AS); appleMesh.setMatrixAt(i, am);
  }
  function applesAll() { for (var i = 0; i < APPLES.length; i++) applePut(i); appleMesh.instanceMatrix.needsUpdate = true; }
  function applesTick(dt, ctx) {
    var any = false, p = ctx.p, A = ctx.Audio;
    for (var i = 0; i < APPLES.length; i++) {
      var a = APPLES[i];
      // a tree that has emptied by itself (leaves drift down) lets its apples go too, one by one
      if (a.st === 0 && !a.t.shaking && held(a.t.h) === 0) { a.st = 1; a.ft = -0.3 - (i % 6) * 0.7; }
      if (a.st !== 1) continue;
      a.ft += dt; any = true;
      if (a.ft >= 0.55) { a.st = 2; if (A.ready && ctx.playing && Math.hypot(a.gx - p.x, a.gz - p.z) < 14) A.thud(0.12); }
      applePut(i);
    }
    if (any) appleMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- which lamps are on: all from the save (cleared and opened areas, how dark it is) ---------- */
  function allDone(st) { for (var i = 0; i < AREAS.length; i++) if (!st.done[i]) return false; return true; }
  function syncGroups(ctx, instant) {
    var st = ctx.state, U = st.unlocked, Dn = st.done;
    if (Dn[YARD]) groupOn('church', instant);
    if (U[FAIR]) groupOn('gate1', instant);
    if (U[ORCH]) groupOn('gate2', instant);
    if (U[GREEN]) groupOn('gate3', instant);
    if (U[GREEN] || Dn[FAIR]) groupOn('gate3fair', instant);
    if (Dn[FAIR]) groupOn('fair', instant);
    if (Dn[ORCH]) groupOn('orchard', instant);
    if (LOOK.Dt > 0.68 || Dn[GREEN]) groupOn('park', instant);
  }
  // leaves still up (trees, and in the fair the awnings) in an area
  function upIn(ai) { var n = 0, k; for (k = 0; k < TREES.length; k++) if (TREES[k].area === ai) n += held(TREES[k].h); if (ai === FAIR) for (k = 0; k < STALLS.length; k++) n += held(STALLS[k].h); return n; }
  function awnUp() { var n = 0; for (var k = 0; k < STALLS.length; k++) n += held(STALLS[k].h); return n; }

  /* ---------- the walk's light, the shake's jolt, the evening ---------- */
  var READY = false, syncT = 0;
  function onLoad(ctx) {
    var st = ctx.state, A = ctx.Audio;
    skyMake(ctx.world);
    treeSpots();
    FIN.light = new THREE.PointLight(lin('#ffcf90'), 0, 16, 2); FIN.light.position.set(BAND.x, 2.6, BAND.z); ctx.scene.add(FIN.light);   // always there (at 0), so nothing recompiles when it comes on
    walkers(ctx.scene);
    lmPatchAll(ctx.scene);
    // the trees, apples and awnings as the save left them
    TREES.forEach(function (t) { t.fShow = t.fShadow = clamp(held(t.h) / t.init, 0, 1); t.shiver = 0; CROWN.uFull.value[t.k] = t.fShow; CROWN.uShiv.value[t.k] = 0; });
    APPLES.forEach(function (a) { a.st = held(a.t.h) > 0 ? 0 : 2; a.ft = 0; }); applesAll();
    STALLS.forEach(function (s) { s.tilt.rotation.z = awningAngle(s); });
    // the light, the lamps and (if everything is clear) the walk, at once
    LOOK.Dt = LOOK.Dl = darkOf(progress(ctx)); applyLook(ctx, LOOK.Dl);
    syncGroups(ctx, true);
    if (allDone(st)) startFinale(ctx, true);
    lightsTick(0, ctx);
    vac.lastBag = st.bagFill;
    ctx.world.sun.shadow.needsUpdate = true;
    // sound: the story's birds, the fair's murmur, the vacuum (a hiss and a motor, silent until used)
    A.bird = function () { birdCall(A); };
    A.onInit(function (A2) {
      AMB.loops = { crowd: A2.loop('bandpass', 650, 0.6) };
      var ac = A2.ctx(), o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 70; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(A2.master()); o.start();
      vac.snd = { hiss: A2.loop('bandpass', 1400, 0.9), o: o, g: g };
    });
    document.addEventListener('backroom:lang', redrawSigns);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawSigns);
    READY = true;
  }
  function onLeaves(ctx) {
    rescan(ctx);
    awningCards(ctx); STALLS.forEach(function (s, k) { showCards(s, k); });
    lmPatchAll(ctx.scene);   // the new leaves' materials
    if (BLOBS) BLOBS.visible = ctx.state.set.q === 'low';
    if (READY) { TREES.forEach(function (t) { t.fShadow = -1; }); STALLS.forEach(function (s) { s.tilt.rotation.z = awningAngle(s); }); }
  }
  function tick(dt, ctx) {
    if (!READY) return;
    var st = ctx.state;
    drift(dt, ctx); shakeTick(dt, ctx); awningTick(dt, ctx);
    // the sack was just emptied at a bin: the hopper goes in with it
    if (st.bagFill < vac.lastBag - 0.01 && vac.fill > 0) { var bi = nearBin(ctx.p); if (bi >= 0) emptyHopper(ctx, bi); }
    vac.lastBag = st.bagFill;
    if (ctx.tool !== 3 && vac.on) { vac.on = false; vacSound(ctx, false, false); }
    finaleTick(dt, ctx); seqTick(ctx); ambTick(dt, ctx);
    syncT -= dt; if (syncT <= 0) { syncT = 0.25; LOOK.Dt = darkOf(progress(ctx)); syncGroups(ctx, false); }
  }
  // the vacuum's slot label: a long word (the Spanish, ASPIRADORA) runs past its slot into the rake's, so it is set
  // tighter and, if it still does not fit, a little smaller. Checked once a second, and redone only when the word or
  // the slot's width changes (the touch layouts have narrower slots).
  var FIT = { t: 0, key: '' };
  function fitSlot(dt) {
    FIT.t -= dt; if (FIT.t > 0) return; FIT.t = 1;
    var b = document.querySelector('.slot[data-tool="3"]'), s = b && b.querySelector('span'); if (!s || b.hidden || !b.clientWidth) return;
    var key = s.textContent + '|' + b.clientWidth; if (key === FIT.key) return; FIT.key = key;
    s.style.fontSize = ''; s.style.letterSpacing = '';
    var room = b.clientWidth - 4; if (s.offsetWidth <= room) return;
    s.style.letterSpacing = '0'; if (s.offsetWidth <= room) return;
    var size = parseFloat(getComputedStyle(s).fontSize); s.style.fontSize = Math.max(8, Math.floor(size * room / s.offsetWidth * 2) / 2) + 'px';
  }
  function animate(dt, ctx) {
    if (!READY) return;
    fitSlot(dt);
    CROWN.uT.value += dt; if (SKYU) SKYU.uT.value += dt;
    // crowns: ease toward how full each tree is (a bare tree has nothing left); shiver after a shake
    var shadow = false;
    for (var k = 0; k < TREES.length; k++) {
      var t = TREES[k], f = clamp(held(t.h) / t.init, 0, 1);
      t.fShow += (f - t.fShow) * Math.min(1, dt * 3); if (Math.abs(f - t.fShow) < 0.002) t.fShow = f;
      CROWN.uFull.value[k] = t.fShow;
      if (t.shiver > 0) t.shiver = Math.max(0, t.shiver - dt * 0.8);
      CROWN.uShiv.value[k] = reduced ? 0 : t.shiver * t.shiver;
      // the shadow map is drawn again once a crown has settled a step thinner (or bare)
      if (t.fShow === f && t.fShadow !== f && (Math.abs(f - t.fShadow) >= 0.125 || f === 0 || t.fShadow < 0)) { t.fShadow = f; shadow = true; }
    }
    if (shadow) ctx.world.sun.shadow.needsUpdate = true;
    for (k = 0; k < STALLS.length; k++) { var s = STALLS[k]; if (s.tip >= 0 && s.tip < 9) s.tilt.rotation.z = awningAngle(s); }
    applesTick(dt, ctx);
    // the evening follows what is clear
    if (LOOK.Dl !== LOOK.Dt) { LOOK.Dl += (LOOK.Dt - LOOK.Dl) * Math.min(1, dt * 0.35); if (Math.abs(LOOK.Dt - LOOK.Dl) < 0.001) LOOK.Dl = LOOK.Dt; }
    if (Math.abs(LOOK.Dl - LOOK.D) > 0.0015) applyLook(ctx, LOOK.Dl); else vmLight(ctx, LOOK.D, false);
    // the walk: walkers, their lanterns and the pools of light they carry (the light map is painted 10 times a second
    // while they move, then left alone)
    if (FIN.on) { walkersTick(dt); if (FIN.arrived) FIN.settled += dt;
      if (!FIN.arrived || FIN.settled < 2) { FIN.lmT += dt; if (FIN.lmT > 0.1) { FIN.lmT = 0; lmDirty = true; } } }
    lightsTick(dt, ctx);
    // the jolt of a shake: a few hundredths of a degree of roll and pitch, gone in under a second
    if (TRAUMA.v > 0 && ctx.playing) {
      TRAUMA.v = Math.max(0, TRAUMA.v - dt * 1.2); TRAUMA.t += dt * 30; var q = TRAUMA.v * TRAUMA.v, cam = ctx.camera;
      cam.rotation.z += 0.1 * q * Math.sin(TRAUMA.t * 1.1); cam.rotation.x += 0.06 * q * Math.sin(TRAUMA.t * 1.7); cam.position.y += 0.03 * q * Math.sin(TRAUMA.t * 2.3);
    }
    vacAnimate(dt, ctx);
  }

  /* ---------- prompts, the HUD line, hints ---------- */
  function prompts(ctx) {
    var T = ctx.T, st = ctx.state, p = ctx.p, list = [], k;
    for (k = 0; k < TREES.length; k++) { var t = TREES[k]; if (t.shaking || !held(t.h) || !ctx.isOpen(t.area) || Math.abs(t.x - p.x) > 6 || Math.abs(t.z - p.z) > 6) continue;
      list.push({ id: 'tree' + k, x: t.x, z: t.z, r: t.tr + 1.6, hold: 1.0, text: T(KINDS[t.kind].say), act: shaker(t) }); }
    if (ctx.isOpen(FAIR)) for (k = 0; k < STALLS.length; k++) { var s = STALLS[k]; if (s.tip >= 0 || !held(s.h)) continue;
      list.push({ id: 'awn' + k, x: s.xf + s.side * 0.6, z: s.zc, r: 1.9, hold: 0.6, text: T('Tip the awning'), act: tipper(s) }); }
    // the hopper at a bin (with leaves in the sack the bin's own prompt shows, and emptying the sack empties both)
    if (vac.fill > 0 && st.bagFill <= 0.01) { var bi = nearBin(p); if (bi >= 0) { var b = WR.BINS[bi];
      list.push({ id: 'hopper', x: b.x + (p.x - b.x) * 0.02, z: b.z + (p.z - b.z) * 0.02, r: 3.2, text: T('Empty the hopper'), act: function (c) { emptyHopper(c, bi); } }); } }
    return list;
  }
  function shaker(t) { return t.act || (t.act = function (c) { shake(c, t); }); }
  function tipper(s) { return s.act || (s.act = function (c) { tip(c, s); }); }
  function widget(ctx) {
    var T = ctx.T, st = ctx.state, up = ctx.isOpen(ctx.area) && !st.done[ctx.area] ? upIn(ctx.area) : 0, out = '';
    if (up > 0) out = '<b>' + T('Still up') + '</b> ' + up;
    if (st.up.vacuum) out += (out ? ' · ' : '') + '<b>' + T('Hopper') + '</b> ' + (hopFull(ctx) ? hopCap(st) : Math.min(hopCap(st), Math.ceil(vac.fill - 0.05))) + '/' + hopCap(st);
    return out || null;
  }
  function hint(ctx) {
    var T = ctx.T, st = ctx.state, a = ctx.area;
    if (hopFull(ctx)) return T('The hopper is full: empty it at a bin');
    if (FIN.on) return FIN.arrived ? T('Ashby Green is swept and lit. Thank you') : T('Here comes the lantern walk');
    if (!ctx.isOpen(a) || st.done[a]) return null;
    if (!st.story.shook && a === YARD && held(TREES[0].h) > 0) return T('Leaves keep falling from the chestnut: stand by its trunk to shake it');
    var up = upIn(a), ground = ctx.leaves.alive[a] - up - VBY[a];
    if (ground > 0) return null;
    if (a === FAIR && up > 0 && up === awnUp()) return T('The rest are on the awnings: tip them into the aisle');
    if (up > 0) return T('The ground is clear, but leaves are still up in the trees: stand by a trunk to shake it');
    if (VBY[a] > 0) return T('The last leaves are in your hopper: empty it at a bin');
    return null;
  }
  // What is said when an area is cleared. In the usual order the line says what opens next. An area bought early can
  // be cleared out of order (the orchard before the fair, the green before the orchard), and then it says what is left.
  var CLEAR_SAY = ['The churchyard lanterns are lit. The fair is open next door', 'The fair is packed away, its lights strung over the aisle. The orchard gate is open', 'The orchard lanterns glow between the trees. Only the green is left'];
  var CLEAR_LIT = [null, 'The fair is packed away, its lights strung over the aisle', 'The orchard lanterns glow between the trees', 'The park lamps are lit on the green'];
  var ONLY = [null, 'Only the fair is left', 'Only the orchard is left', 'Only the green is left'];
  function clearSay(ai, st) {
    var left = []; for (var i = 0; i < AREAS.length; i++) if (!st.done[i]) left.push(i);
    if (CLEAR_SAY[ai] && left.length === AREAS.length - 1 - ai && left[0] === ai + 1) return [CLEAR_SAY[ai]];
    return [CLEAR_LIT[ai], left.length === 1 ? ONLY[left[0]] : ai === ORCH ? 'The green is open, and the fair still has leaves' : 'The fair and the orchard still have leaves'];
  }
  function onClear(ai, ctx) {
    var st = ctx.state;
    if (ai === FAIR && !st.unlocked[ORCH]) ctx.open(ORCH);
    if (ai === ORCH && !st.unlocked[GREEN]) ctx.open(GREEN);
    LOOK.Dt = darkOf(progress(ctx)); syncGroups(ctx, false);
    if (allDone(st)) startFinale(ctx, false);
    else ctx.say(clearSay(ai, st).map(function (s) { return ctx.T(s); }).join('. '), 10);
    ctx.changed();
  }

  /* ---------- the walls, solid things and the gravel ring ---------- */
  function walls(W) {
    W.x(-24, -22.25, 8.25, null, 1.9); W.z(-22, -23.75, 7.25, null, 1.9); W.z(8, -23.75, 7.25, null, 1.9); W.x(7, -21.75, -7, null, 1.9);   // round the outside
    W.x(7, -7, 7.75, [0], W.LOW);                                               // the churchyard and the fair (the fair's gate)
    W.z(-4.5, 7.25, 16.75, null, W.LOW); W.z(4.5, 7.25, 16.75, null, W.LOW); W.x(16.5, -4.25, 4.25, [0], W.LOW);   // the churchyard (the lych gate)
    W.z(-7, -8.75, 6.75, [-1], W.LOW);                                          // the fair and the orchard
    W.x(-9, -21.75, 7.75, [-14.5, 0.5], W.LOW);                                 // the green's two gates
  }
  function post(G, x, z, r) { G.both(x - r, x + r, z - r, z + r); }   // a thin post: at least one cell, whatever the rounding
  function solids(G) {
    G.both(-1.5, 1.5, 16.25, 16.5);                     // the lych gate's doors (the walk comes in here at the end)
    TREES.forEach(function (t) { G.bothDisc(t.x, t.z, t.tr); });
    G.both(TOMB.x - TOMB.w / 2, TOMB.x + TOMB.w / 2, TOMB.z - TOMB.d / 2, TOMB.z + TOMB.d / 2);   // the chest tomb
    STONES.forEach(function (s) { G.both(s[0] - 0.1, s[0] + 0.1, s[1] - 0.32, s[1] + 0.32); });
    G.both(CROSS.x - 0.25, CROSS.x + 0.25, CROSS.z - 0.25, CROSS.z + 0.25);   // the cross
    CROOKS.forEach(function (c) { post(G, c[0], c[1], 0.08); });
    G.both(-3.2, -2.0, 7.25, 7.7);                      // the notice board, against the wall
    GLAMP.forEach(function (g) { post(G, g[0], g[1], 0.15); });
    // each stall: the table and its two back posts as one block (a back post standing just off the table's corner
    // made a nook a leaf could only be picked out of from one side), and the two front posts on their own
    STALLS.forEach(function (s) { G.both(Math.min(s.t[0], s.xb - 0.08), Math.max(s.t[1], s.xb + 0.08), Math.min(s.t[2], s.z0 - 0.08), Math.max(s.t[3], s.z1 + 0.08));
      [[s.xf, s.z0], [s.xf, s.z1]].forEach(function (q) { post(G, q[0], q[1], 0.08); }); });
    G.both(-3.6, -2.0, -8.75, -7.95);                   // hay bales
    POLES.forEach(function (q) { post(G, q[0], q[1], 0.15); });
    PUMPKINS.forEach(function (q) { G.bothDisc(q[0], q[1], q[2]); });
    G.both(ORGAN.x - 0.6, ORGAN.x + 0.6, ORGAN.z - 0.55, ORGAN.z + 0.55);   // the fair organ
    G.both(-19.2, -17.8, 6.05, 6.75);                   // apple crates
    G.both(-11.6, -10.6, -8.75, -7.4);                  // the wheelbarrow, its wheel to the wall (no slot behind it)
    var lad = TREES.filter(function (q) { return q.kind === 'apple'; })[3]; G.both(lad.x + 1.1, lad.x + 1.4, lad.z - 0.3, lad.z + 0.3);   // the ladder's feet
    G.bothDisc(BAND.x, BAND.z, 3.2);
    PARK.forEach(function (l) { post(G, l[0], l[1], 0.15); });
    // the gravel ring round the bandstand
    for (var z = BAND.z - 5.75; z <= BAND.z + 5.75; z += 0.25) for (var x = BAND.x - 5.75; x <= BAND.x + 5.75; x += 0.25) {
      var c = G.cellOf(x, z), d = Math.hypot(x - BAND.x, z - BAND.z); if (c >= 0 && d >= 4.4 && d <= 5.6 && G.areaOf[c] === GREEN) G.gtype[c] = GRAVEL; }
  }
  function gravelRing(ctx) {
    var sc = ctx.plan.grounds[GRAVEL].scale, P = [], N = [], U = [], n = 80, ri = 4.4, ro = 5.6, y = 0.01;
    function v(r, a) { var x = BAND.x + Math.cos(a) * r, z = BAND.z + Math.sin(a) * r; P.push(x, y, z); N.push(0, 1, 0); U.push(x * sc, z * sc); }
    for (var k = 0; k < n; k++) { var a0 = k / n * 6.28319, a1 = (k + 1) / n * 6.28319; v(ri, a0); v(ro, a1); v(ro, a0); v(ri, a0); v(ri, a1); v(ro, a1); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    var m = new THREE.Mesh(g, ctx.out.groundMats[GRAVEL]); m.receiveShadow = true; ctx.scene.add(m);
  }
  function mapDraw(g, X, Z, s) {
    g.fillStyle = '#b8b0a0'; FLAGS.forEach(function (r) { g.fillRect(X(r[0]), Z(r[2]), (r[1] - r[0]) * s, (r[3] - r[2]) * s); });
    g.fillStyle = '#d6c8a4'; PATHS.forEach(function (r) { g.fillRect(X(r[0]), Z(r[2]), (r[1] - r[0]) * s, (r[3] - r[2]) * s); });
    g.strokeStyle = '#d6c8a4'; g.lineWidth = 1.2 * s; g.beginPath(); g.arc(X(BAND.x), Z(BAND.z), 5 * s, 0, 7); g.stroke();
    g.fillStyle = '#8a4a36'; g.beginPath(); for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 + Math.PI / 8, x = X(BAND.x + Math.sin(a) * 3.1), z = Z(BAND.z + Math.cos(a) * 3.1); if (k) g.lineTo(x, z); else g.moveTo(x, z); } g.closePath(); g.fill();
    STALLS.forEach(function (st) { g.fillStyle = st.col; g.fillRect(X(Math.min(st.xb, st.xf)), Z(st.z0), Math.abs(st.xf - st.xb) * s, (st.z1 - st.z0) * s); });
    g.fillStyle = '#9a9282'; g.fillRect(X(TOMB.x - TOMB.w / 2), Z(TOMB.z - TOMB.d / 2), TOMB.w * s, TOMB.d * s);
    TREES.forEach(function (t) { g.fillStyle = KINDS[t.kind].crown[0]; g.globalAlpha = 0.55; g.beginPath(); g.arc(X(t.x), Z(t.z), t.R * 0.8 * s, 0, 7); g.fill(); });
    g.globalAlpha = 1;
  }

  WR.PLANS.lantern = {
    name: 'Lantern Night',
    premise: 'A village on the evening of its lantern walk: a churchyard, a fair packing up, an old orchard and a bandstand green, cleared as the light goes.',
    intro: 'Ashby Green walks with lanterns tonight. Clear the leaves from the churchyard to the bandstand as the evening comes on.',
    card: { color: '#c2702e' },
    grid: { x0: -24, z0: -26, w: 132, h: 176 },
    grounds: [
      { id: 'grass', tex: 'lawn', scale: 0.5, friction: 7.5, map: '#86a85c' },
      { id: 'field', tex: texField, scale: 0.45, friction: 7.0, map: '#9aa060' },
      { id: 'meadow', tex: texMeadow, scale: 0.45, friction: 7.8, map: '#6f9050' },
      { id: 'flags', tex: texFlag, scale: 0.5, friction: 3.4, map: '#b8b0a0' },
      { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#d6c8a4' }
    ],
    areas: AREAS,
    order: [YARD, FAIR, ORCH, GREEN], first: YARD, reveal: FAIR,
    gates: GATES, bins: BINS, chutes: CHUTES, benches: BENCHES,
    overlays: [{ ground: FLAG, rects: FLAGS, y: 0.012 }, { ground: GRAVEL, rects: PATHS, y: 0.009, gates: true }],
    gateGround: GRAVEL,
    spawn: { x: 0.3, z: 15.85, yaw: 0.2 },
    walls: walls, solids: solids,
    look: {
      exposure: 1.0,
      sun: { pos: [-60, 22, 30], at: [-7, 0, -4], color: '#ffd29a', intensity: 1.25, shadow: 32, near: 5, far: 160 },
      hemi: { sky: '#a9c0dc', ground: '#8a6c4a', intensity: 0.62 }, ambient: 0.05,
      fog: { color: '#e9cda6', near: 45, far: 210 }, far: '#6f7d48',
      sky: { stops: [[0, '#4a7cbc'], [1, '#f2d6aa']], clouds: 0, glow: false }
    },
    wallStyle: { tex: texRubble, scale: 0.5, cap: '#cfc6b4', piers: false },
    titleCam: { x: -1.8, y: 3.4, z: 19.8, sx: 0.6, sz: 0.3, at: [0.5, 2.0, 9.0], speed: 0.00004 },   // from the lane, over the lych gate
    mapDraw: mapDraw,
    draw: function (ctx) { drawAll(ctx); gravelRing(ctx); },
    start: { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } },
    upgrades: [
      { id: 'vacuum', name: 'Leaf vacuum', text: 'Sucks up leaves in front of you into its own hopper. Empty it at a bin', costs: [220],
        show: function (st, isOpen) { return isOpen(FAIR); },
        bought: function (ctx) { ctx.say(ctx.T('Bought the leaf vacuum: hold to suck up leaves, then empty the hopper at a bin'), 12); } },
      { id: 'hopper', name: 'Bigger hopper', text: 'The vacuum holds more before it must be emptied', costs: [140, 380], needs: 'vacuum' },
      { id: 'suction', name: 'Stronger suction', text: 'The vacuum pulls harder and reaches farther', costs: [160, 420], needs: 'vacuum' }
    ],
    // the blower comes later here: once the orchard is open
    shedShows: function (u, st, isOpen) { return u.id === 'blower' ? !!isOpen(ORCH) : null; },
    tools: [{
      id: 'vacuum', name: 'Vacuum', verb: 'Suck', upgrade: 'vacuum', locked: 'Buy the leaf vacuum in the shed first',
      icon: '<circle cx="7.5" cy="15.5" r="5" fill="currentColor"/><path d="M11 12L18.5 4.5M16 3l5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
      model: vacModel, use: vacUse
    }],
    leafStart: leafStart,
    onLeaves: onLeaves, onLoad: onLoad, tick: tick, animate: animate,
    prompts: prompts, widget: widget, hint: hint, onClear: onClear,
    // for test scripts only (nothing in the game calls it): the story's own state, read without changing anything
    peek: function () {
      var g = {}, c = WR.ctx; for (var n in GROUPS) g[n] = GROUPS[n].on ? Math.round(GROUPS[n].level * 1000) / 1000 : -1;
      return { D: LOOK.Dl, Dt: LOOK.Dt, groups: g, lit: BULBS.filter(function (b) { return b.lv > 0; }).length, bulbs: BULBS.length,
        held: TREES.map(function (t) { return held(t.h); }), crowns: TREES.map(function (t) { return Math.round(t.fShow * 1000) / 1000; }),
        awnings: STALLS.map(function (s) { return held(s.h); }), tips: STALLS.map(function (s) { return s.tip; }), hopper: held(VAC), hopFill: vac.fill, hopCap: c ? hopCap(c.state) : 0, hopFull: c ? hopFull(c) : false,
        apples: APPLES.map(function (a) { return a.st; }).join(''), trees: TREES.map(function (t) { return [t.x, t.z, t.tr, t.area]; }),
        stalls: STALLS.map(function (s) { return [s.xf + s.side * 0.6, s.zc]; }), fin: { on: FIN.on, t: FIN.t, arrived: FIN.arrived, light: FIN.light ? FIN.light.intensity : 0, np: FIN.np },
        spots: TREES.map(function (t) { return t.spots ? [t.spots.length, t.spots.filter(function (q) { return WR.solid[q] || WR.areaOf[q] !== t.area; }).length] : null; }) };
    }
  };

  // the story's own words in Spanish
  if (window.BackRoomLang) BackRoomLang.add({
    'Lantern Night': 'Noche de faroles',
    'A village on the evening of its lantern walk: a churchyard, a fair packing up, an old orchard and a bandstand green, cleared as the light goes.': 'Un pueblo en la tarde de su desfile de faroles: un camposanto, una feria que recoge sus puestos, un huerto viejo y una plaza con kiosco, que vas limpiando mientras se va la luz.',
    'Ashby Green walks with lanterns tonight. Clear the leaves from the churchyard to the bandstand as the evening comes on.': 'Esta noche Ashby Green sale a caminar con faroles. Limpia las hojas desde el camposanto hasta el kiosco mientras cae la tarde.',
    'Churchyard': 'Camposanto', 'Fair Field': 'Campo de la feria', 'Old Orchard': 'Huerto viejo', 'Bandstand Green': 'Plaza del kiosco',
    "The verger's old boots": 'Las botas viejas del sacristán', 'Drawing grates': 'Rejillas que atraen', 'Grates pull in leaves that come near': 'Las rejillas jalan las hojas que pasan cerca',
    'Kneeling mat': 'Tapete para arrodillarse', 'The lantern walk': 'El desfile de faroles', 'Ashby Green is ready for the lanterns': 'Ashby Green está lista para los faroles',
    'Clear the churchyard and this gate opens': 'Limpia el camposanto y esta reja se abre',
    'Vacuum': 'Aspiradora', 'Suck': 'Aspirar', 'Buy the leaf vacuum in the shed first': 'Primero compra la aspiradora de hojas en el cobertizo',
    'Leaf vacuum': 'Aspiradora de hojas', 'Sucks up leaves in front of you into its own hopper. Empty it at a bin': 'Aspira las hojas que tienes enfrente a su propio depósito. Vacíalo en una compostera',
    'Bigger hopper': 'Depósito más grande', 'The vacuum holds more before it must be emptied': 'La aspiradora guarda más antes de que haya que vaciarla',
    'Stronger suction': 'Más succión', 'The vacuum pulls harder and reaches farther': 'La aspiradora jala más fuerte y llega más lejos',
    'Bought the leaf vacuum: hold to suck up leaves, then empty the hopper at a bin': 'Compraste la aspiradora de hojas: mantén presionado para aspirar hojas y luego vacía el depósito en una compostera',
    'Shake the chestnut': 'Sacudir el castaño', 'Shake the sycamore': 'Sacudir el sicomoro', 'Shake the maple': 'Sacudir el arce', 'Shake the apple tree': 'Sacudir el manzano', 'Shake the lime tree': 'Sacudir el tilo',
    'Tip the awning': 'Inclinar el toldo', 'Empty the hopper': 'Vaciar el depósito', 'Still up': 'Aún arriba', 'Hopper': 'Depósito',
    'The hopper is full: empty it at a bin': 'El depósito está lleno: vacíalo en una compostera', 'full hopper bonus': 'premio por depósito lleno',
    'Here comes the lantern walk': 'Ahí viene el desfile de faroles', 'Ashby Green is swept and lit. Thank you': 'Ashby Green está barrida e iluminada. Gracias',
    'Leaves keep falling from the chestnut: stand by its trunk to shake it': 'Siguen cayendo hojas del castaño: párate junto al tronco para sacudirlo',
    'The rest are on the awnings: tip them into the aisle': 'Las demás están sobre los toldos: inclínalos hacia el pasillo',
    'The ground is clear, but leaves are still up in the trees: stand by a trunk to shake it': 'El suelo está limpio, pero todavía hay hojas en los árboles: párate junto a un tronco para sacudirlo',
    'The last leaves are in your hopper: empty it at a bin': 'Las últimas hojas están en tu depósito: vacíalo en una compostera',
    'The churchyard lanterns are lit. The fair is open next door': 'Los faroles del camposanto están encendidos. La feria de al lado ya está abierta',
    'The fair is packed away, its lights strung over the aisle. The orchard gate is open': 'La feria está recogida y sus luces cuelgan sobre el pasillo. La reja del huerto está abierta',
    'The orchard lanterns glow between the trees. Only the green is left': 'Los faroles del huerto brillan entre los árboles. Solo falta la plaza',
    'The fair is packed away, its lights strung over the aisle': 'La feria está recogida y sus luces cuelgan sobre el pasillo',
    'The orchard lanterns glow between the trees': 'Los faroles del huerto brillan entre los árboles',
    'The park lamps are lit on the green': 'Las farolas de la plaza están encendidas',
    'Only the fair is left': 'Solo falta la feria', 'Only the orchard is left': 'Solo falta el huerto', 'Only the green is left': 'Solo falta la plaza',
    'The green is open, and the fair still has leaves': 'La plaza ya está abierta, y en la feria todavía hay hojas',
    'The fair and the orchard still have leaves': 'Todavía hay hojas en la feria y en el huerto',
    'Listen: the church bell. The lantern walk is on its way': 'Escucha: la campana de la iglesia. El desfile de faroles ya viene',
    'The lych gate is open: here they come, up through the village': 'El pórtico del camposanto está abierto: ahí vienen, cruzando el pueblo',
    'The lantern walk has reached the bandstand': 'El desfile de faroles llegó al kiosco',
    'Lantern Walk tonight': 'Desfile de faroles esta noche', 'Meet at the lych gate at dusk': 'Nos vemos en el pórtico al atardecer',
    'Lanterns lit at the bandstand': 'Faroles encendidos en el kiosco', 'Band, cocoa and a waltz': 'Banda, chocolate caliente y un vals', 'Harvest Fair': 'Feria de la cosecha'
  });
})();
