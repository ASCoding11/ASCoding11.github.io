/* Leaf Sweep: the story "The Walled Gardens" (id `main`), the original garden. Everything about this place lives here
   as a plan, WR.PLANS.main: the areas, gates, bins, chutes, trees, hedges, benches, ground patches, the wall layout,
   what is solid, the spawn, the light and sky, and the scenery (`draw`: the ring of trees and hills beyond the walls,
   the garden house, fountain, pond, glasshouses, potting shed and lamp posts). world.js, leaves.js and game.js read the
   active plan (WR.PLAN) and know nothing about this garden. Its save is localStorage 'windrow:v1', as it always was.
   The other stories are plans of the same shape in js/story-<id>.js (see the story notes); this file is the complete
   worked example. Keep every number here as it is: saved leaves are stored against this exact layout. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;

  /* The five big gardens (the Front Yard, where a new player starts, is added last, further down, so the numbers saved
     for the first five never change). `units` is what all of an area's leaves are worth together before upgrades,
     however many leaves the quality setting draws; `leaves` is the area's size in sack units. `need` = [area, share
     cleared] to be allowed to unlock. */
  var AREAS = [
    { id: 'court', name: 'Gatehouse Court', x0: -12, x1: 12, z0: 0, z1: 20, ground: PAVE, leaves: 1500, units: 500, cost: 0, need: null, bonus: 100,
      reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', pal: ['#d9a23a', '#c9822c', '#b8692a', '#e3bd55', '#8f5a2a'] },
    { id: 'orchard', name: 'Orchard Walk', x0: -12, x1: 12, z0: -30, z1: 0, ground: LAWN, leaves: 2200, units: 1200, cost: 150, need: [0, 0.5], bonus: 250,
      reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
    { id: 'terrace', name: 'Lily Terrace', x0: 12, x1: 36, z0: 0, z1: 20, ground: DECK, leaves: 2000, units: 2200, cost: 450, need: [0, 0.5], bonus: 500,
      reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again', pal: ['#e6c84a', '#d4b13a', '#b9c248', '#e9d77a', '#a89a3c'] },
    { id: 'glass', name: 'Glasshouse Row', x0: 12, x1: 36, z0: -30, z1: 0, ground: PAVE, leaves: 2200, units: 4200, cost: 1200, need: [1, 0.5], bonus: 900,
      reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#b07a3c', '#96602c', '#c79a52', '#7d5630', '#d4ae6a'] },
    { id: 'maze', name: 'Maze Lawn', x0: -40, x1: -12, z0: -30, z1: 20, ground: LAWN, leaves: 3600, units: 9000, cost: 2800, need: [1, 0.5], bonus: 2000,
      reward: 'crown', rewardName: 'Keeper of the gardens', rewardText: 'The gardens are open again', pal: ['#8e2f3a', '#a8402c', '#6f2a3a', '#c25a2e', '#7a3a24'] }
  ];
  // gates: the gap in a wall that opens when `area` is unlocked. axis 'x' = the gap runs along x. `from`: the area that
  // must be open before the gate's sign shows (-1: never).
  var GATES = [
    { area: 1, axis: 'x', x: 0, z: 0, from: 0 },
    { area: 2, axis: 'z', x: 12, z: 10, from: 0 },
    { area: 3, axis: 'z', x: 12, z: -15, from: 1 },
    { area: 4, axis: 'z', x: -12, z: -15, from: 1 }
  ];
  var BINS = [
    { area: 0, x: -9.5, z: 17.6 }, { area: 1, x: 9.6, z: -2.6 }, { area: 2, x: 33.6, z: 17.6 },
    { area: 3, x: 14.4, z: -2.6 }, { area: 4, x: -14.4, z: -18.2 }, { area: 4, x: -37.6, z: 17.6 }
  ];
  var CHUTES = [
    { area: 0, x: 8, z: 4 }, { area: 1, x: -8.5, z: -24 }, { area: 1, x: 9, z: -12 }, { area: 2, x: 15, z: 3 },
    { area: 2, x: 31, z: 11 }, { area: 3, x: 24, z: -27.5 }, { area: 3, x: 24, z: -4 },
    { area: 4, x: -37, z: -11 }, { area: 4, x: -25.5, z: 1 }, { area: 4, x: -37, z: -27 }, { area: 4, x: -19, z: 17 }
  ];
  var TREES = [
    [-7.5, 5, 1.0], [7.5, 12, 1.1], [-10.2, 14.5, 0.8],
    [-7.5, -27, 1], [-7.5, -21, 1.1], [-7.5, -9, 1], [-7.5, -3.2, .9], [7.5, -27, 1.05], [7.5, -21, .95], [7.5, -16.5, 1], [7.5, -7, 1.1], [-4, -15, .8], [4.2, -24.5, .85],
    [15, 17.5, .8], [33.5, 2.5, .85], [14.2, 8, .7],
    [14, -28, .75], [34.6, -5.5, .8], [24, -16, .7],
    [-37, -25, 1.1], [-25, -25.5, 1], [-37, 12, 1.05], [-25, 14, 1], [-18.5, 0, .9], [-26.5, -2.5, .95], [-13.6, 17.5, .8], [-37.5, -2, 1], [-19, -14.5, .85]
  ];
  var HEDGES = [[-34, -18, -21, -20], [-34, -33, -20, -6], [-28, -12.25, -9, -8], [-22, -21, -8, 6], [-40, -28, 4, 5], [-21, -16, 5, 6], [-30, -29, 10, 20], [-16, -15, -2, 14]];
  var LAWNS = [[-10.5, -5, 2, 8], [5, 10.5, 9, 15.5], [-10.8, -8.6, 12, 17]];
  var GRAVELS = [[-1.6, 1.6, -30, 0], [-12, 12, -16.2, -13.8]];
  var FOUNTAIN = { x: 0, z: 9, r: 2.1 }, POND = { x: 24, z: 10, r: 3.8 };
  var GLASS = [[15.5, 21.5, -25, -9], [26.5, 32.5, -25, -9]];
  var BENCHES = [[4, 1.1, 0], [-3.6, 18.9, 0], [18, 1.1, 0], [35, 8, 1], [-11, 9.5, 1], [-0.0, -29, 0], [13, -22, 1], [-39, 8, 1], [-24.5, -29, 0]];
  /* The plan above was drawn at full size and then tightened: every position is multiplied by S, so the gardens are
     smaller and the same leaves lie thicker. Sizes of things (walls, gates, benches, bins, chutes) are not scaled. */
  var S = 0.8;
  AREAS.forEach(function (a) { a.x0 *= S; a.x1 *= S; a.z0 *= S; a.z1 *= S; });
  [GATES, BINS, CHUTES, [FOUNTAIN, POND]].forEach(function (l) { l.forEach(function (o) { o.x *= S; o.z *= S; }); });
  [TREES, BENCHES].forEach(function (l) { l.forEach(function (o) { o[0] *= S; o[1] *= S; }); });
  [HEDGES, LAWNS, GRAVELS, GLASS].forEach(function (l) { l.forEach(function (o) { for (var k = 0; k < 4; k++) o[k] *= S; }); });
  FOUNTAIN.r = 1.8; POND.r = 3.1;
  var SHED = [6.3, 9.3, 14.1, 15.7];
  /* The Front Yard: a small buried lawn with a stone path, between the garden house and Gatehouse Court. Written in
     real metres (not scaled). It is open from the start (`open`), and finishing it opens the gate to the court by
     itself (`opens: 0`). `dense` thickens its leaves. */
  var YARD = { x0: -4, x1: 4, z0: 16, z1: 23 }, HOUSE = { x0: -5, x1: 5, z0: 23.25, z1: 28.45 }, PATHS = [[-0.9, 0.9, 16.25, 23]], POTS = [[-1.3, 22.7], [1.3, 22.7]];
  AREAS.push({ id: 'yard', name: 'Front Yard', x0: YARD.x0, x1: YARD.x1, z0: YARD.z0, z1: YARD.z1, ground: LAWN, leaves: 170, units: 120, cost: 0, need: null, bonus: 30, dense: 1.5,
    reward: 'gate', rewardName: 'The garden gate', rewardText: 'Gatehouse Court is open', pal: ['#d9a23a', '#cf7a2a', '#b8552a', '#e6c04e', '#9a5a2a'], open: 1, opens: 0 });
  // the yard's own gate: no sign, a shorter reach for its message, and its own words
  GATES.push({ area: 0, axis: 'x', x: 0, z: 16, from: -1, reach: 2.3, text: 'Clear every leaf in the yard and this gate opens' });
  BINS.push({ area: 5, x: 2.9, z: 16.95 });   // flush against the wall: a gap behind a bin traps leaves
  TREES.push([-2.9, 18.2, 0.62]);
  TREES.forEach(function (t) { t[3] = t[1] > 16; });   // trees seen up close (the yard's) get finer crowns
  var CANOPY = ['#d98a2b', '#c8502a', '#e2b53c', '#b83e25', '#d9a13a', '#a9ad3d', '#cf6f2a'];

  WR.PLANS.main = {
    id: 'main',
    name: 'The Walled Gardens',
    premise: 'Five old walled gardens behind a garden house, buried in autumn.',
    intro: 'The old gardens are buried in leaves. Clear every last one.',
    card: { color: '#3f6b52' },
    S: S,
    grid: { x0: -33, z0: -25, w: 248, h: 216 },
    // ground types, by gtype index: texture, texture repeats a metre, how fast a leaf stops on it, colour on the map
    grounds: [
      { id: 'lawn', tex: 'lawn', scale: 0.5, friction: 7.5, map: '#86a85c' },
      { id: 'pave', tex: 'pave', scale: 0.5, friction: 3.2, map: '#c9c2b0' },
      { id: 'deck', tex: 'deck', scale: 0.8, friction: 4.2, map: '#c79a62', step: 'wood' },
      { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#d6c8a4' }
    ],
    countGateCells: true,   // this garden's leaf counts include its gate gaps (kept so old saves load: see the notes)
    areas: AREAS, order: [5, 0, 1, 2, 3, 4], first: 5, reveal: 0,
    gates: GATES, bins: BINS, chutes: CHUTES, trees: TREES, hedges: HEDGES, benches: BENCHES, canopy: CANOPY,
    overlays: [{ ground: LAWN, rects: LAWNS, y: 0.012 }, { ground: PAVE, rects: PATHS, y: 0.012 }, { ground: GRAVEL, rects: GRAVELS, y: 0.008, gates: true }],
    gateGround: GRAVEL,
    spawn: { x: 0, z: 21.9, yaw: 0 },
    walls: function (W) {
      var Wx = -40 * S, Ex = 36 * S, Nz = -30 * S, Sz = 20 * S, x1 = -12 * S, x2 = 12 * S;
      W.x(Nz, Wx - .25, Ex + .25); W.z(Wx, Nz, Sz); W.z(Ex, Nz, Sz);
      // the south wall is low where the Front Yard meets it, so the big garden shows over it
      W.x(Sz, Wx - .25, YARD.x0 - .25); W.x(Sz, YARD.x0 - .25, YARD.x1 + .25, [0], W.LOW); W.x(Sz, YARD.x1 + .25, Ex + .25);
      W.z(YARD.x0, Sz + .25, HOUSE.z0, null, W.LOW); W.z(YARD.x1, Sz + .25, HOUSE.z0, null, W.LOW);
      W.z(x1, Nz, Sz, [-15 * S]); W.z(x2, Nz, Sz, [-15 * S, 10 * S]); W.x(0, x1, x2, [0]); W.x(0, x2, Ex);
    },
    // solid things that are this garden's own (walls, gates, hedges, trees, benches and bins are marked by world.js);
    // here everything stops the leaves and the player alike
    solids: function (G) {
      GLASS.forEach(function (h) { G.both(h[0], h[1], h[2], h[3]); });
      G.bothDisc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r); G.bothDisc(POND.x, POND.z, POND.r);
      G.both(SHED[0], SHED[1], SHED[2], SHED[3]);   // potting shed
      POTS.forEach(function (q) { G.bothDisc(q[0], q[1], 0.3); });
    },
    // a low warm sun from the south-west, cool fill from the sky, a painted sky with cloud and a sun glow
    look: {
      exposure: 1.0,
      sun: { pos: [-36, 30, 42], at: [-1.6, 0, 2], color: '#ffe2b4', intensity: 1.0, shadow: 40 },
      hemi: { sky: '#bcd6f2', ground: '#9a8563', intensity: 0.62 }, ambient: 0.05,
      fog: { color: '#f1d9b0', near: 50, far: 230 },
      far: '#74904a',
      sky: { stops: [[0, '#3a74bd'], [0.3, '#6fa6dc'], [0.43, '#a9cbe8'], [0.485, '#dfe6e4'], [0.5, '#f6dfb6'], [1, '#f1d3a2']], clouds: 11 }
    },
    // the slow camera behind the title card
    titleCam: { x: 0, y: 4.6, z: 13.4, sx: 2.6, sz: 1.2, at: [0, 1.1, 21], speed: 0.00004 },
    // the journal map: canvas x = (x - map.x) * map.s
    map: { x: -32, z: -24, s: 12.5 },
    mapDraw: function (g, X, Z, s) {
      var Hs = HOUSE; g.fillStyle = '#a4543a'; g.fillRect(X(Hs.x0), Z(Hs.z0), (Hs.x1 - Hs.x0) * s, (Hs.z1 - Hs.z0) * s); g.fillStyle = '#c9c2b0'; PATHS.forEach(function (h) { g.fillRect(X(h[0]), Z(h[2]), (h[1] - h[0]) * s, (h[3] - h[2]) * s); });
      g.fillStyle = '#5f93a0'; [POND, FOUNTAIN].forEach(function (o) { g.beginPath(); g.arc(X(o.x), Z(o.z), o.r * s, 0, 7); g.fill(); });
      g.fillStyle = 'rgba(207,233,238,.9)'; GLASS.forEach(function (h) { g.fillRect(X(h[0]), Z(h[2]), (h[1] - h[0]) * s, (h[3] - h[2]) * s); });
    },
    // this garden's own scenery, drawn into the shared batches (ctx.B, ctx.glow) after the walls, trees and benches
    draw: function (ctx) {
      var B = ctx.B, glowB = ctx.glow, scene = ctx.scene, lin = ctx.lin, Builder = ctx.Builder, r = ctx.rng(77), k;
      // beyond the walls: a ring of trees and low hills so the horizon is not empty
      for (k = 0; k < 40; k++) { var ang = k / 40 * 6.283 + r() * .1, rad = 56 + r() * 30, tx = -2 + Math.cos(ang) * rad * .95, tz = 2 + Math.sin(ang) * rad * .8, ss = 2 + r() * 1.5;
        if (Math.abs(tx) < 12 && tz > 24 && tz < 44) continue;
        B.cyl(tx, 2 * ss, tz, .25 * ss, .4 * ss, 4 * ss, '#5a4634', 5); B.ball(tx, 5.2 * ss, tz, 2.7 * ss, 2.3 * ss, 2.7 * ss, CANOPY[k % CANOPY.length], 8); B.ball(tx + 1.6 * ss, 4.3 * ss, tz + .6 * ss, 1.8 * ss, 1.5 * ss, 1.8 * ss, CANOPY[(k + 2) % CANOPY.length], 7); }
      for (k = 0; k < 9; k++) { var ha = k / 9 * 6.283 + 0.3; B.ball(Math.cos(ha) * 190, -8, Math.sin(ha) * 170, 80 + r() * 40, 26 + r() * 14, 60 + r() * 30, k % 2 ? '#7f9552' : '#8a9a58', 10); }
      ctx.house(B, glowB, HOUSE, POTS);
      // fountain and pond
      var F = FOUNTAIN, Pd = POND, stone = '#c2baa9';
      B.cyl(F.x, .26, F.z, F.r, F.r + .08, .52, stone, 30); B.cyl(F.x, .55, F.z, F.r + .07, F.r + .07, .08, '#d2cabb', 30);
      B.cyl(F.x, .85, F.z, .2, .36, 1.1, '#b3ab9b', 14); B.cyl(F.x, 1.48, F.z, .86, .26, .2, stone, 20); B.cyl(F.x, 1.6, F.z, .9, .9, .05, '#d2cabb', 20); B.ball(F.x, 1.78, F.z, .16, .2, .16, '#b3ab9b', 9);
      B.cyl(Pd.x, .16, Pd.z, Pd.r, Pd.r + .12, .32, '#b0a898', 30); B.cyl(Pd.x, .34, Pd.z, Pd.r + .1, Pd.r + .1, .06, '#c7bfae', 30);
      var water = new THREE.MeshLambertMaterial({ color: lin('#4d8e9c'), emissive: lin('#1c3d45') });
      var w1 = new THREE.Mesh(new THREE.CircleGeometry(F.r - .12, 28), water); w1.rotation.x = -Math.PI / 2; w1.position.set(F.x, .46, F.z); scene.add(w1);
      var w2 = new THREE.Mesh(new THREE.CircleGeometry(Pd.r - .1, 28), water); w2.rotation.x = -Math.PI / 2; w2.position.set(Pd.x, .27, Pd.z); scene.add(w2);
      for (k = 0; k < 14; k++) { var pa = r() * 6.28, pr = r() * (Pd.r - .9); B.cyl(Pd.x + Math.cos(pa) * pr, .285, Pd.z + Math.sin(pa) * pr, .28 + r() * .2, .28, .02, '#4f8a3a', 9); if (k % 3 === 0) B.ball(Pd.x + Math.cos(pa) * pr, .36, Pd.z + Math.sin(pa) * pr, .12, .09, .12, '#f0a8c0', 7); }
      // glasshouses: white frames, plants inside, glass as a second mesh
      var glassB = new Builder();
      GLASS.forEach(function (g) {
        var cx = (g[0] + g[1]) / 2, cz = (g[2] + g[3]) / 2, w = g[1] - g[0], d = g[3] - g[2];
        B.box(cx, .3, cz, w, .6, d, '#9a6a4a');
        for (var zz = g[2], zi = 0; zi < 5; zi++, zz += d / 4) { B.box(g[0] + .06, 1.5, zz, .12, 1.9, .12, '#f1efe6'); B.box(g[1] - .06, 1.5, zz, .12, 1.9, .12, '#f1efe6'); B.box(cx, 3.35, zz, .1, .1, .1, '#f1efe6'); }
        B.box(cx, 3.42, cz, .14, .14, d, '#f1efe6'); B.box(g[0] + .06, 2.45, cz, .12, .12, d, '#f1efe6'); B.box(g[1] - .06, 2.45, cz, .12, .12, d, '#f1efe6');
        glassB.box(cx, 1.5, cz, w - .1, 1.9, d - .1, '#cfe9ee');
        var rl = Math.sqrt(w * w / 4 + 1), ra = Math.atan2(1, w / 2), g1 = new THREE.BoxGeometry(rl, .04, d); g1.rotateZ(ra); glassB.add(g1, '#cfe9ee', cx - w / 4, 2.95, cz);
        var g2 = new THREE.BoxGeometry(rl, .04, d); g2.rotateZ(-ra); glassB.add(g2, '#cfe9ee', cx + w / 4, 2.95, cz);
        for (var q = 0; q < 9; q++) { var br = .5 + r() * .5; B.ball(g[0] + 1 + r() * (w - 2), .9 + r() * .5, g[2] + 1 + r() * (d - 2), br, br * 1.2, br, ['#3f7d3a', '#5a9a45', '#2f6a3a', '#7fae4a'][q % 4], 8); }
      });
      scene.add(glassB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .26, depthWrite: false })));
      // potting shed in the court
      var shx = (SHED[0] + SHED[1]) / 2, shz = (SHED[2] + SHED[3]) / 2; B.box(shx, 1.15, shz, 3, 2.3, 1.6, '#7c8f6a'); B.box(shx, 2.45, shz, 3.4, .22, 2.1, '#4b3a2c'); B.box(shx - .7, 1.0, SHED[2] - .02, .9, 1.9, .06, '#5a4532'); glowB.box(shx + .8, 1.5, SHED[2] - .02, .8, .7, .05, '#d9ecf0');
      // lamp posts
      [[-11, 1], [11, 1], [-2.6, -1.2], [2.6, -1.2], [13.2, 12.6], [13.2, -12.6], [-13.2, -12.4], [35, 19], [35, -29], [-39, -29], [-39, 19], [-11, -29], [11, -29]].forEach(function (l) {
        B.cyl(l[0] * S, 1.5, l[1] * S, .05, .08, 3, '#2f2f33', 6); B.box(l[0] * S, 3.02, l[1] * S, .3, .04, .3, '#2f2f33'); glowB.ball(l[0] * S, 3.2, l[1] * S, .16, .2, .16, '#fff1c4', 8); B.box(l[0] * S, 3.42, l[1] * S, .34, .05, .34, '#2f2f33');
      });
    }
  };
})();
