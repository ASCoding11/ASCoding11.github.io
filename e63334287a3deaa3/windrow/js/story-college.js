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
    wallStyle: { tex: function (kit) {
      return kit.canvas(256, function (g, n) {
        var r = kit.rng(5); g.fillStyle = '#b8ab92'; g.fillRect(0, 0, n, n);
        for (var row = 0; row < 8; row++) for (var col = 0; col < 4; col++) {
          var x = col * 64 + (row % 2 ? 32 : 0), y = row * 32, v = 168 + (r() * 34 | 0);
          g.fillStyle = 'rgb(' + (v + 14) + ',' + (v - 4) + ',' + (v - 40) + ')'; g.fillRect(x + 2, y + 2, 60, 28); g.fillRect(x + 2 - 256, y + 2, 60, 28);
        }
        kit.speckle(g, n, 900, ['rgba(90,80,60,.18)', 'rgba(255,250,235,.15)'], 1, 2.5, r);
      });
    }, scale: 0.42, cap: '#d9d0bd' },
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
      var B = ctx.B, glow = ctx.glow, k, stone = '#c9b996', dark = '#a8977a';
      ctx.house(B, glow, LODGE, POTS, { wall: '#d2c3a0', trim: '#efe6d0', roof: '#5c5f66', roof2: '#4f5258', door: '#3a2a4a' });
      // the chapel and the library, both outside the courts, with tall lit windows facing the lodge and the quad
      [[CHAPEL, 7.5, '#5c5f66'], [LIBRARY, 6, '#5c5f66']].forEach(function (b, i) {
        var R = b[0], H = b[1], cx = (R[0] + R[1]) / 2, cz = (R[2] + R[3]) / 2, w = R[1] - R[0], d = R[3] - R[2];
        B.box(cx, H / 2, cz, w, H, d, stone); B.box(cx, 0.3, cz, w + 0.1, 0.6, d + 0.1, dark);
        var half = w / 2 + 0.3, rise = 2.6, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
        var g1 = new THREE.BoxGeometry(len, 0.16, d + 0.5); g1.rotateZ(ang); B.add(g1, b[2], cx - half / 2, H + rise / 2, cz);
        var g2 = new THREE.BoxGeometry(len, 0.16, d + 0.5); g2.rotateZ(-ang); B.add(g2, b[2], cx + half / 2, H + rise / 2, cz);
        var face = i ? R[0] - 0.03 : R[1] + 0.03;
        for (k = 0; k < 3; k++) { var wz = R[2] + 1.8 + k * 2.6; B.box(face, H * 0.55, wz, 0.08, H * 0.6 + 0.3, 1.3, '#e8dcc0'); glow.box(face + (i ? -0.02 : 0.02), H * 0.55, wz, 0.06, H * 0.6, 1, i ? '#ffd88c' : '#f2c27a'); }
        for (k = 0; k < 2; k++) { var wx = R[0] + w * (k ? 0.72 : 0.28); B.box(wx, H * 0.55, R[2] - 0.03, 1.2, H * 0.6 + 0.3, 0.08, '#e8dcc0'); glow.box(wx, H * 0.55, R[2] - 0.05, 0.9, H * 0.6, 0.06, '#ffd88c'); }
      });
      B.box(-8.5, 10, 12.5, 1.6, 4, 1.6, stone); B.cyl(-8.5, 13.2, 12.5, 0.05, 1.1, 2.4, '#5c5f66', 4);   // the chapel's little spire
      // sundial and the fellows' fountain
      B.cyl(SUNDIAL.x, 0.5, SUNDIAL.z, 0.28, 0.4, 1, stone, 12); B.cyl(SUNDIAL.x, 1.04, SUNDIAL.z, 0.5, 0.5, 0.08, dark, 16); B.box(SUNDIAL.x, 1.2, SUNDIAL.z, 0.02, 0.24, 0.4, '#7a6a3a');
      var F = FOUNTAIN; B.cyl(F.x, 0.25, F.z, F.r, F.r + 0.08, 0.5, stone, 26); B.cyl(F.x, 0.8, F.z, 0.18, 0.28, 1, dark, 12); B.cyl(F.x, 1.35, F.z, 0.7, 0.22, 0.18, stone, 18);
      var water = new THREE.Mesh(new THREE.CircleGeometry(F.r - 0.12, 26), new THREE.MeshLambertMaterial({ color: ctx.lin('#4d8e9c'), emissive: ctx.lin('#1c3d45') }));
      water.rotation.x = -Math.PI / 2; water.position.set(F.x, 0.44, F.z); ctx.scene.add(water);
      // the cloister: pillars with capitals, and a covered walk from the outer walls to the ring of pillars
      PILLARS.forEach(function (p) { B.cyl(p[0], 1.5, p[1], 0.2, 0.24, 3, stone, 10); B.box(p[0], 3.05, p[1], 0.56, 0.16, 0.56, dark); B.box(p[0], 0.1, p[1], 0.56, 0.2, 0.56, dark); });
      [[12.25, 25.75, -11.75, -8.6], [12.25, 25.75, 4.6, 7.75], [12.25, 15.4, -8.6, 4.6], [22.6, 25.75, -8.6, 4.6]].forEach(function (b) {
        B.box((b[0] + b[1]) / 2, 3.25, (b[2] + b[3]) / 2, b[1] - b[0], 0.22, b[3] - b[2], '#6e6a66');
      });
      B.box(15.4, 2.9, -2, 0.3, 0.3, 13.2, dark); B.box(22.6, 2.9, -2, 0.3, 0.3, 13.2, dark); B.box(19, 2.9, -8.6, 7.2, 0.3, 0.3, dark); B.box(19, 2.9, 4.6, 7.2, 0.3, 0.3, dark);
      // lamp posts round the quad
      [[-9.5, 6.5], [9.5, 6.5], [-9.5, -10.5], [9.5, -10.5], [-13.5, 15.5], [24.5, -24.5], [-24.5, -24.5]].forEach(function (l) {
        B.cyl(l[0], 1.5, l[1], 0.05, 0.08, 3, '#2f2f33', 6); B.box(l[0], 3.02, l[1], 0.3, 0.04, 0.3, '#2f2f33'); glow.ball(l[0], 3.2, l[1], 0.16, 0.2, 0.16, '#fff1c4', 8); B.box(l[0], 3.42, l[1], 0.34, 0.05, 0.34, '#2f2f33');
      });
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
