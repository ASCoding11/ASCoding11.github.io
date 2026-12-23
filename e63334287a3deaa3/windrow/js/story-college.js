/* Leaf Sweep: the story "Hollin College" (id `college`, save `windrow:v1:college`), the third of the four plain
   stories: harder again. An old college's courts: paved ground where leaves slide far, a cloister with a ring of
   pillars, a hedged fellows' garden and a wide deer lawn full of trees. Five areas: Porter's Lodge (the start;
   clearing it opens the Old Quad), Old Quad, Cloister, Fellows' Garden and the Deer Lawn (reached only through the
   cloister). Built with WR.storyKit. Never reorder `areas` (saves are by index). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;
  var LODGE = { x0: -5, x1: 5, z0: 17.25, z1: 22.45 }, POTS = [[-1.4, 16.9], [1.4, 16.9]];
  var CHAPEL = [-11.75, -5.25, 8.25, 16.75], LIBRARY = [5.25, 11.75, 8.25, 16.75];
  var SUNDIAL = { x: 0, z: -2, r: 0.55 }, FOUNTAIN = { x: -19, z: 2.5, r: 1.6 };
  // the cloister: pillars round an open garth, under a covered walk
  var GARTH = [16.5, 21.5, -7.5, 3.5], PILLARS = [];
  (function () { var x0 = 15.4, x1 = 22.6, z0 = -8.6, z1 = 4.6, k;
    for (k = 0; k <= 4; k++) { var x = x0 + (x1 - x0) * k / 4; PILLARS.push([x, z0], [x, z1]); }
    for (k = 1; k < 7; k++) { var z = z0 + (z1 - z0) * k / 7; PILLARS.push([x0, z], [x1, z]); } })();
  var HEDGES = [[-24.5, -23.5, -9, -1], [-24.5, -23.5, 6, 13], [-16, -14, -9.5, -8.5], [-22, -16, 9.5, 10.5], [-21, -17, -5.5, -4.5]];
  var TREES = [[-6.5, -8, 0.95], [6.5, -8, 0.9], [-6.5, 4.6, 0.85], [6.5, 4.6, 0.9], [-3, 13.4, 0.6, true],
    [-21, 13.5, 0.9], [-16, -1.5, 0.85], [-24, -21, 1.1], [-15, -16, 1], [-6, -21.5, 1.05], [2, -16, 0.95], [10, -21, 1.1], [18, -17.5, 1], [23.5, -22, 0.9], [-2, -23, 0.8]];

  WR.PLANS.college = WR.storyKit.plan({
    name: 'Hollin College',
    premise: 'An old college\'s stone courts, cloister and deer lawn. Leaves slide far on the paving and pile round every pillar.',
    intro: 'The term is about to start and the courts are buried. Clear the college before the students come back.',
    card: { color: '#5a4a6e' },
    grid: { x0: -27, z0: -27, w: 216, h: 180 },
    areas: [
      { id: 'lodge', name: 'Porter\'s Lodge', x0: -5, x1: 5, z0: 8, z1: 17, ground: PAVE, leaves: 340, units: 220, cost: 0, need: null, bonus: 60, dense: 1.4, open: 1, opens: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', rewardTouch: 'Tap Run to sprint', pal: ['#d9a23a', '#cf7a2a', '#b8552a', '#e6c04e', '#9a5a2a'] },
      { id: 'quad', name: 'Old Quad', x0: -12, x1: 12, z0: -12, z1: 8, ground: PAVE, leaves: 1450, units: 1300, cost: 0, need: null, bonus: 300,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', rewardTouch: 'Tap Kneel: hands gather twice as fast', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'cloister', name: 'Cloister', x0: 12, x1: 26, z0: -12, z1: 8, ground: PAVE, leaves: 850, units: 1100, cost: 300, need: [1, 0.5], bonus: 280,
        reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again', pal: ['#e6c84a', '#d4b13a', '#b9c248', '#e9d77a', '#a89a3c'] },
      { id: 'fellows', name: 'Fellows\' Garden', x0: -26, x1: -12, z0: -12, z1: 17, ground: LAWN, leaves: 1200, units: 1500, cost: 600, need: [1, 0.5], bonus: 350,
        reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#b07a3c', '#96602c', '#c79a52', '#7d5630', '#d4ae6a'] },
      { id: 'deer', name: 'Deer Lawn', x0: -26, x1: 26, z0: -26, z1: -12, ground: LAWN, leaves: 2200, units: 3200, cost: 1300, need: [2, 0.5], bonus: 800,
        reward: 'collegeDone', rewardName: 'Head gardener', rewardText: 'Hollin College is ready for term', pal: ['#8e2f3a', '#a8402c', '#6f2a3a', '#c25a2e', '#7a3a24'] }
    ],
    reveal: 1,
    gates: [
      { area: 1, axis: 'x', x: 0, z: 8 },
      { area: 2, axis: 'z', x: 12, z: -2, from: 1 },
      { area: 3, axis: 'z', x: -12, z: -2, from: 1 },
      { area: 4, axis: 'x', x: 19, z: -12, from: 2 }
    ],
    wallList: [
      ['x', -26, -26.25, 26.25], ['z', -26, -26, 17], ['z', 26, -26, 8], ['x', 17, -26.25, -11.75], ['x', 8, 11.75, 26.25],
      ['x', 8, -12, 12, [0]], ['z', -5, 8, 17], ['z', 5, 8, 17], ['z', 12, -12, 8, [-2]], ['z', -12, -12, 17, [-2]], ['x', -12, -26, 26, [19]]
    ],
    wallStyle: { surf: 'ashlar', color: '#c3b08a', cap: '#d9d0bd' },
    hedgeStyle: { h: 1.2 },
    hedges: HEDGES,
    bins: [{ area: 0, x: 4.05, z: 8.95 }, { area: 1, x: 11.05, z: 7.05 }, { area: 1, x: -11.05, z: -11.05 }, { area: 2, x: 25.05, z: 7.05 }, { area: 2, x: 13.05, z: -11.05 },
      { area: 3, x: -25.05, z: 16.05 }, { area: 3, x: -13.05, z: -11.05 }, { area: 4, x: -25.05, z: -25.05 }, { area: 4, x: 25.05, z: -25.05 }, { area: 4, x: 0, z: -25.05 }],
    chutes: [{ area: 1, x: 0, z: -9.5 }, { area: 2, x: 19, z: -2 }, { area: 3, x: -19, z: -7 }, { area: 4, x: -12, z: -19 }, { area: 4, x: 12, z: -19.5 }],
    trees: TREES,
    benches: [[3.2, 15.9, 0], [-9, -2, 1], [9, -2, 1], [-25.3, 2.5, 1], [-14, 15.9, 0]],
    canopy: ['#d9a13a', '#b83e25', '#e2b53c', '#c8502a', '#cf6f2a', '#a9ad3d', '#d98a2b'],
    overlays: [{ ground: LAWN, rects: [[-9, 9, -9.5, 5.5]], y: 0.012 }, { ground: LAWN, rects: [GARTH], y: 0.012 }, { ground: GRAVEL, rects: [[-1, 1, 5.5, 8]], y: 0.014 }],
    gateGround: PAVE,
    spawn: { x: 0, z: 15.4, yaw: 0 },
    solids: function (G) {
      G.bothDisc(SUNDIAL.x, SUNDIAL.z, SUNDIAL.r); G.bothDisc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r);
      PILLARS.forEach(function (p) { G.bothDisc(p[0], p[1], 0.28); });
      POTS.forEach(function (q) { G.bothDisc(q[0], q[1], 0.3); });
    },
    // late golden afternoon on honey-coloured stone
    look: {
      exposure: 0.98,
      sun: { pos: [-40, 20, 30], at: [0, 0, -4], color: '#ffd29a', intensity: 1.05, shadow: 38 },
      hemi: { sky: '#b9cce6', ground: '#9a8060', intensity: 0.58 },
      fog: { color: '#efcf9e', near: 45, far: 210 },
      far: '#6f8a48',
      sky: { stops: [[0, '#3c6aad'], [0.3, '#7aa2d4'], [0.44, '#c9c9d6'], [0.485, '#f0d6b0'], [0.5, '#f6c88e'], [1, '#e8b57e']], clouds: 10 }
    },
    titleCam: { x: 0, y: 4.4, z: 11.8, sx: 1.2, sz: 0.6, at: [0, 1.5, 20], speed: 0.00004 },
    ring: { x: 0, z: -5, rx: 50, rz: 42, n: 36, skip: function (x, z) { return Math.abs(x) < 10 && z > 16 && z < 34; } },
    mapDraw: function (g, X, Z, s) {
      function R(b, c) { g.fillStyle = c; g.fillRect(X(b[0]), Z(b[2]), (b[1] - b[0]) * s, (b[3] - b[2]) * s); }
      R([LODGE.x0, LODGE.x1, LODGE.z0, LODGE.z1], '#b8ab92'); R(CHAPEL, '#9a8a72'); R(LIBRARY, '#9a8a72');
      g.fillStyle = '#5f93a0'; g.beginPath(); g.arc(X(FOUNTAIN.x), Z(FOUNTAIN.z), FOUNTAIN.r * s, 0, 7); g.fill();
      g.fillStyle = '#6e6252'; PILLARS.forEach(function (p) { g.fillRect(X(p[0]) - 2, Z(p[1]) - 2, 4, 4); });
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow, tone = ctx.tone, k, stone = '#c9b996', dark = '#a8977a', trim = '#e2d6b8';
      ctx.house(B, glow, LODGE, POTS, { wall: '#d2c3a0', trim: '#efe6d0', roof: '#5c5f66', roof2: '#4f5258', door: '#3a2a4a' });
      // the chapel and the library, both outside the courts, with tall lit windows facing the lodge and the quad
      [[CHAPEL, 7.5, 1], [LIBRARY, 6, 3]].forEach(function (b, i) {
        var R = b[0], H = b[1], F = ctx.faces(B, R[0], R[1], R[2], R[3]), wh = H * 0.6, y0 = H * 0.55 - wh / 2 + 0.1, w = R[1] - R[0], d = R[3] - R[2], long = [], end = [], q, o = { color: stone, trim: trim, lit: i ? 0.95 : 0.8, kind: 0.5, deep: 0.24 };
        for (k = 0; k < 3; k++) { var wz = 1.8 + k * 2.6, u = b[2] === 1 ? d - wz : wz; long.push([u - 0.62, y0, u + 0.62, y0 + wh]); } for (k = 0; k < 2; k++) { u = w * (k ? 0.28 : 0.72); end.push([u - 0.58, y0, u + 0.58, y0 + wh]); }
        B.as('ashlar'); F.forEach(function (f, n) { var h = n === b[2] ? long : n === 0 ? end : null; if (h) f.wall(0, 0, f.len, H, h, 0.24, stone); else f.quad(0, 0, f.len, H, 0, stone); }); B.as();
        long.forEach(function (h, n) { F[b[2]].lancet(h[0], h[1], h[2] - h[0], h[3] - h[1], { color: stone, trim: trim, lit: o.lit, kind: 0.5, deep: 0.24, seed: 0.13 + n * 0.29 + i }); }); end.forEach(function (h, n) { F[0].lancet(h[0], h[1], h[2] - h[0], h[3] - h[1], { color: stone, trim: trim, lit: o.lit, kind: 0.5, deep: 0.24, seed: 0.4 + n * 0.23 + i }); });
        // a stepped foot, a band under the windows, a cornice, and buttresses between the windows with sloped tops
        B.as('ashlar'); F.forEach(function (f) { f.box(-0.08, 0, f.len + 0.08, 0.6, -0.05, 0.08, dark, 0); B.as('stone'); f.box(-0.08, 0.6, f.len + 0.08, 0.66, -0.05, 0.08, trim); f.box(-0.05, y0 - 0.24, f.len + 0.05, y0 - 0.15, -0.05, 0.05, trim); f.box(-0.1, H - 0.22, f.len + 0.1, H, -0.05, 0.1, trim); B.as('ashlar'); });
        [0.28, 3.1, 5.7, d - 0.28].forEach(function (z) { q = b[2] === 1 ? d - z : z; var f = F[b[2]]; B.as('ashlar'); f.box(q - 0.24, 0, q + 0.24, H * 0.52, 0, 0.34, tone(stone, 0.96), 0); f.box(q - 0.2, H * 0.52, q + 0.2, H * 0.8, 0, 0.2, tone(stone, 0.96), 0); B.as('stone'); [[H * 0.52, 0.34, 0.2], [H * 0.8, 0.2, 0]].forEach(function (t) { var a = [f.at(q - 0.26, t[0], t[1] + 0.03), f.at(q + 0.26, t[0], t[1] + 0.03), f.at(q + 0.26, t[0] + 0.32, t[2]), f.at(q - 0.26, t[0] + 0.32, t[2])]; B.face(a[0], a[1], a[2], a[3], f.nx, 1, f.nz, trim); [0, 1].forEach(function (e) { var s = e ? 1 : -1, c = f.at(q + s * 0.26, t[0], t[2]); B.tri(a[e], c, a[e ? 2 : 3], -f.nz * s, 0, f.nx * s, trim); }); }); });
        ctx.roof(B, R[0] - 0.3, R[2] - 0.25, R[1] + 0.3, R[3] + 0.25, H, 2.6, 'z', { color: '#5c5f66', color2: '#54575e', board: trim, ridge: '#77746c', gable: { color: stone, surf: 'ashlar', x0: R[0], x1: R[1], z0: R[2], z1: R[3] } });
      });
      // the chapel's bell tower and its spire, over the ridge
      var tx = -8.5, tz = 12.5, T = ctx.faces(B, tx - 0.85, tx + 0.85, tz - 0.85, tz + 0.85); B.as('ashlar'); T.forEach(function (f) { f.wall(0, 8, 1.7, 12, [[0.5, 9.9, 1.2, 11.4]], 0.2, stone); }); B.as();
      T.forEach(function (f) { var n; f.lancet(0.5, 9.9, 0.7, 1.5, { color: stone, trim: trim, lit: 0, kind: 1, deep: 0.2 }); B.as('timber'); for (n = 0; n < 6; n++) f.box(0.5, 9.95 + n * 0.17, 1.2, 10.05 + n * 0.17, -0.16, -0.09, '#6e6250'); B.as('stone'); f.box(-0.08, 11.72, 1.78, 11.86, -0.1, 0.08, trim); f.box(-0.12, 11.86, 1.82, 12.05, -0.1, 0.12, trim); B.as(); });
      B.as('slate').turn([[1.06, 0], [0.62, 0.9], [0.30, 2.1], [0.04, 3.6]], tx, 12.05, tz, '#5c5f66', 4, new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(tx, 12.05, tz)).as('metal').turn([[0.05, 0], [0.09, 0.06], [0.05, 0.12], [0.02, 0.2], [0.016, 1.0], [0, 1.02]], tx, 15.6, tz, '#8a7a4a', 8).rod(tx - 0.4, 16.25, tz, tx + 0.4, 16.25, tz, 0.014, 0.014, '#8a7a4a', 5).as();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { B.as('stone').turn([[0.14, 0], [0.14, 0.32], [0.17, 0.35], [0.12, 0.42], [0, 0.95]], tx + c[0] * 0.82, 12.05, tz + c[1] * 0.82, trim, 4, new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(tx + c[0] * 0.82, 12.05, tz + c[1] * 0.82)).as(); });
      // the sundial: a turned stone post, a bronze plate and its pointer
      var D = SUNDIAL; B.as('stone').turn([[0.46, 0], [0.46, 0.10], [0.36, 0.13], [0.34, 0.20], [0.22, 0.28], [0.17, 0.42], [0.21, 0.60], [0.22, 0.72], [0.15, 0.86], [0.17, 0.92], [0.34, 0.99], [0.36, 1.03], [0.36, 1.07], [0, 1.07]], D.x, 0, D.z, stone, 26).as('metal').turn([[0.27, 0], [0.27, 0.012], [0, 0.014]], D.x, 1.07, D.z, '#7f8f6a', 26); for (k = 0; k < 13; k++) { var a = (k - 6) * 0.26; B.box(D.x + Math.sin(a) * 0.22, 1.086, D.z + Math.cos(a) * 0.22, 0.012, 0.004, 0.06, '#3a4030', a, 0); } B.as('metal'); [-0.008, 0.008].forEach(function (e) { B.tri([D.x + e, 1.08, D.z - 0.20], [D.x + e, 1.08, D.z + 0.12], [D.x + e, 1.34, D.z - 0.20], e, 0, 0, '#7f8f6a'); }); B.as();
      ctx.fountain(B, ctx.scene, FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r - 0.06, stone);
      // the cloister: pillars with a foot and a capital, arches between them, and a slate roof sloping in from the outer walls
      PILLARS.forEach(function (p) { B.as('stone').box(p[0], 0.07, p[1], 0.56, 0.14, 0.56, dark).turn([[0.26, 0], [0.27, 0.05], [0.22, 0.09], [0.24, 0.13], [0.185, 0.18], [0.175, 1.0], [0.165, 1.98], [0.19, 2.0], [0.19, 2.03], [0.17, 2.06], [0.20, 2.16], [0.27, 2.24]], p[0], 0.14, p[1], stone, 18).box(p[0], 2.44, p[1], 0.56, 0.12, 0.56, trim).as(); });
      var x0 = 15.4, x1 = 22.6, z0 = -8.6, z1 = 4.6; for (k = 0; k < 4; k++) [z0, z1].forEach(function (z) { ctx.arch(B, x0 + (x1 - x0) * k / 4, z, x0 + (x1 - x0) * (k + 1) / 4, z, 2.5, 3.32, 0.36, 0.2, stone); }); for (k = 0; k < 7; k++) [x0, x1].forEach(function (x) { ctx.arch(B, x, z0 + (z1 - z0) * k / 7, x, z0 + (z1 - z0) * (k + 1) / 7, 2.5, 3.32, 0.36, 0.2, stone); });
      B.as('stone'); [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(function (e) { B.bar(e[0] - 0.24, 3.32, e[1] - 0.24, e[2] + 0.24, 3.42, e[3] + 0.24, trim); }); B.as();
      var o = [[12.05, -11.95], [25.95, -11.95], [25.95, 7.95], [12.05, 7.95]], n = [[x0 + 0.34, z0 + 0.34], [x1 - 0.34, z0 + 0.34], [x1 - 0.34, z1 - 0.34], [x0 + 0.34, z1 - 0.34]], yo = 4.25, yi = 3.34, N = [[0, 1], [-1, 0], [0, -1], [1, 0]];
      for (k = 0; k < 4; k++) { var A = o[k], C = o[(k + 1) % 4], E = n[(k + 1) % 4], G = n[k], L = Math.hypot(C[0] - A[0], C[1] - A[1]), W2 = Math.hypot(E[0] - G[0], E[1] - G[1]), dp = Math.abs(N[k][0] ? G[0] - A[0] : G[1] - A[1]), sl = Math.hypot(dp, yo - yi), sd = Math.abs(N[k][0] ? G[1] - A[1] : G[0] - A[0]), tt = (yo - yi) / dp;
        B.as('slate').face([A[0], yo + 0.1, A[1]], [C[0], yo + 0.1, C[1]], [E[0], yi + 0.1, E[1]], [G[0], yi + 0.1, G[1]], N[k][0] * tt, 1, N[k][1] * tt, '#5f6268', [[0, sl], [L, sl], [sd + W2, 0], [sd, 0]]).as('board').face([A[0], yo, A[1]], [C[0], yo, C[1]], [E[0], yi, E[1]], [G[0], yi, G[1]], -N[k][0] * tt, -1, -N[k][1] * tt, '#7a6248', [[0, 0], [L, 0], [L, sl], [0, sl]]).as('metal').rod(G[0], yi + 0.03, G[1], E[0], yi + 0.03, E[1], 0.05, 0.05, '#3a3d40', 8).as('stone').rod(A[0], yo + 0.12, A[1], G[0], yi + 0.12, G[1], 0.05, 0.05, '#6d6a64', 6).as();
        // rafters under it
        var m = Math.round(L / 1.35); for (var j = 1; j < m; j++) { var u = L * j / m; if (u < sd || u > sd + W2) continue; var ax = A[0] + (C[0] - A[0]) * u / L, az = A[1] + (C[1] - A[1]) * u / L, bx = ax + N[k][0] * dp * 0.86, bz = az + N[k][1] * dp * 0.86; B.as('timber').rod(ax, yo - 0.05, az, bx, yo - 0.05 - (yo - yi) * 0.86, bz, 0.05, 0.05, '#5e4a36', 4).as(); } }
      [[-9.5, 6.5], [9.5, 6.5], [-9.5, -10.5], [9.5, -10.5], [-13.5, 15.5], [24.5, -24.5], [-24.5, -24.5]].forEach(function (l) { ctx.lampPost(B, glow, l[0], l[1], 3); });
    }
  });

  if (window.BackRoomLang) BackRoomLang.add({
    'Hollin College': 'Colegio Hollin',
    'An old college\'s stone courts, cloister and deer lawn. Leaves slide far on the paving and pile round every pillar.': 'Los patios de piedra, el claustro y el prado de los ciervos de un colegio antiguo. Las hojas se deslizan lejos sobre las losas y se amontonan alrededor de cada columna.',
    'The term is about to start and the courts are buried. Clear the college before the students come back.': 'Está por empezar el trimestre y los patios están enterrados. Limpia el colegio antes de que vuelvan los estudiantes.',
    'Porter\'s Lodge': 'Portería', 'Old Quad': 'Patio viejo', 'Cloister': 'Claustro', 'Fellows\' Garden': 'Jardín de los profesores', 'Deer Lawn': 'Prado de los ciervos',
    'Head gardener': 'Jardinero mayor', 'Hollin College is ready for term': 'El Colegio Hollin está listo para el trimestre'
  });
})();
