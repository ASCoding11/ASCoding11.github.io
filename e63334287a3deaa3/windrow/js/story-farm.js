/* Leaf Sweep: the story "Hollow Farm" (id `farm`, save `windrow:v1:farm`), the first and gentlest of four plain
   stories (then Ferry Street Allotments, Hollin College, Ashcombe Castle). Five yards of a small hill farm, each a
   little bigger than the last: the Farmhouse Garden (the start; clearing it opens the Barnyard), the Barnyard, the
   Kitchen Plot (raised beds), the Paddock and the Pond Meadow. No mechanics of its own: bins, chutes, gates and the
   shed, as in the Walled Gardens. Built with WR.storyKit (story-kit.js). Never reorder `areas` (saves are by index). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;
  var HOUSE = { x0: -5, x1: 5, z0: 13.25, z1: 18.45 }, POTS = [[-1.3, 12.9], [1.3, 12.9]];
  var BARN = [-11.75, -6.5, -7.75, -3];
  var BEDS = [[7.6, 9.2, -5.5, 1], [12.8, 14.4, -5.5, 1], [7.6, 9.2, 4, 10.5], [12.8, 14.4, 4, 10.5]];
  var POND = { x: -19, z: -10, r: 3.4 }, TROUGH = [-1.2, 1.2, -7.75, -7.05], SHELTER = [8, 13, -23.75, -21.2];
  var BALES = [[-10.5, 1.5], [-9, 1.1], [3.6, -20.5]];

  WR.PLANS.farm = WR.storyKit.plan({
    name: 'Hollow Farm',
    premise: 'A small hill farm at the end of a lane: five yards, each bigger than the last. The gentlest of the new stories.',
    intro: 'The farm is buried in leaves before the winter. Clear all five yards.',
    card: { color: '#7a5a2e' },
    grid: { x0: -27, z0: -25, w: 180, h: 160 },
    areas: [
      { id: 'garden', name: 'Farmhouse Garden', x0: -5, x1: 5, z0: 4, z1: 13, ground: LAWN, leaves: 280, units: 150, cost: 0, need: null, bonus: 40, dense: 1.2, open: 1, opens: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', rewardTouch: 'Tap Run to sprint', pal: ['#d9a23a', '#cf7a2a', '#b8552a', '#e6c04e', '#9a5a2a'] },
      { id: 'barnyard', name: 'Barnyard', x0: -12, x1: 5, z0: -8, z1: 4, ground: PAVE, leaves: 600, units: 420, cost: 0, need: null, bonus: 110,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', rewardTouch: 'Tap Kneel: hands gather twice as fast', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'kitchen', name: 'Kitchen Plot', x0: 5, x1: 17, z0: -8, z1: 13, ground: GRAVEL, leaves: 650, units: 700, cost: 200, need: [1, 0.5], bonus: 170,
        reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again', pal: ['#e6c84a', '#d4b13a', '#b9c248', '#e9d77a', '#a89a3c'] },
      { id: 'paddock', name: 'Paddock', x0: -12, x1: 17, z0: -24, z1: -8, ground: LAWN, leaves: 1300, units: 1150, cost: 420, need: [1, 0.5], bonus: 280,
        reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#b07a3c', '#96602c', '#c79a52', '#7d5630', '#d4ae6a'] },
      { id: 'meadow', name: 'Pond Meadow', x0: -26, x1: -12, z0: -24, z1: 4, ground: LAWN, leaves: 1100, units: 1800, cost: 800, need: [3, 0.5], bonus: 450,
        reward: 'farmDone', rewardName: 'Farmhand of the year', rewardText: 'Hollow Farm is ready for winter', pal: ['#8e2f3a', '#a8402c', '#6f2a3a', '#c25a2e', '#7a3a24'] }
    ],
    reveal: 1,
    gates: [
      { area: 1, axis: 'x', x: 0, z: 4 },
      { area: 2, axis: 'z', x: 5, z: -2, from: 1 },
      { area: 3, axis: 'x', x: -4, z: -8, from: 1 },
      { area: 4, axis: 'z', x: -12, z: -16, from: 3 }
    ],
    wallList: [
      ['x', -24, -26.25, 17.25], ['z', -26, -24, 4], ['z', 17, -24, 13],
      ['x', 4, -26.25, 5, [0]], ['z', -5, 4, 13, null, 'low'], ['z', 5, -8, 13, [-2]], ['x', 13, 5, 17.25],
      ['x', -8, -12, 17, [-4]], ['z', -12, -24, 4, [-16]]
    ],
    bins: [{ area: 0, x: 4.05, z: 4.95 }, { area: 1, x: 4.05, z: 3.05 }, { area: 2, x: 16.05, z: 12.05 }, { area: 3, x: 16.05, z: -23.05 }, { area: 3, x: -11.05, z: -8.95 },
      { area: 4, x: -25.05, z: 3.05 }, { area: 4, x: -13.05, z: -23.05 }],
    chutes: [{ area: 1, x: -1, z: -3 }, { area: 2, x: 11, z: 2.5 }, { area: 3, x: -4, z: -19 }, { area: 3, x: 9, z: -14 }, { area: 4, x: -19, z: -19.5 }, { area: 4, x: -19, z: -1 }],
    trees: [[-3.2, 6.4, 0.7, true], [1.8, -4.6, 0.85], [15.4, -5.8, 0.75], [-8, -19, 1], [2, -21.5, 1.05], [13, -17, 0.95], [5, -12.5, 0.85], [-23, -4, 1], [-15, -21, 0.9], [-23, -20, 1.05], [-15, 1.2, 0.8]],
    benches: [[3.2, 11.9, 0], [-25.3, -10, 1]],
    canopy: ['#d98a2b', '#c8502a', '#e2b53c', '#b83e25', '#d9a13a', '#a9ad3d', '#cf6f2a'],
    overlays: [{ ground: GRAVEL, rects: [[-0.9, 0.9, 4, 13]], y: 0.012 }],
    gateGround: GRAVEL,
    spawn: { x: 0, z: 11.4, yaw: 0 },
    solids: function (G) {
      G.both(BARN[0], BARN[1], BARN[2], BARN[3]);
      G.both(TROUGH[0], TROUGH[1], TROUGH[2], TROUGH[3]);
      G.both(SHELTER[0], SHELTER[1], SHELTER[2], SHELTER[3]);
      BEDS.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      BALES.forEach(function (b) { G.bothDisc(b[0], b[1], 0.6); });
      G.bothDisc(POND.x, POND.z, POND.r);
      POTS.forEach(function (q) { G.bothDisc(q[0], q[1], 0.3); });
    },
    // a fresh morning: the sun low in the east, a pale sky
    look: {
      exposure: 1.02,
      sun: { pos: [42, 26, 18], at: [-4, 0, -6], color: '#fff0d0', intensity: 1.0, shadow: 34 },
      hemi: { sky: '#c4dcf2', ground: '#94845e', intensity: 0.64 },
      fog: { color: '#e9e4cf', near: 45, far: 210 },
      far: '#7d9a4e',
      sky: { stops: [[0, '#4a86c6'], [0.32, '#86b6e2'], [0.45, '#c3dcef'], [0.49, '#eef0e4'], [0.5, '#f3e7c8'], [1, '#e8dcb5']], clouds: 9 }
    },
    titleCam: { x: 0, y: 4.2, z: 8.6, sx: 1.6, sz: 0.8, at: [0, 1.1, 16], speed: 0.00004 },
    ring: { x: -4, z: -4, rx: 46, rz: 40, n: 34, skip: function (x, z) { return Math.abs(x) < 9 && z > 12 && z < 30; } },
    mapDraw: function (g, X, Z, s) {
      g.fillStyle = '#a4543a'; g.fillRect(X(HOUSE.x0), Z(HOUSE.z0), (HOUSE.x1 - HOUSE.x0) * s, (HOUSE.z1 - HOUSE.z0) * s);
      g.fillStyle = '#9c3b2c'; g.fillRect(X(BARN[0]), Z(BARN[2]), (BARN[1] - BARN[0]) * s, (BARN[3] - BARN[2]) * s);
      g.fillStyle = '#6b4a2e'; BEDS.forEach(function (b) { g.fillRect(X(b[0]), Z(b[2]), (b[1] - b[0]) * s, (b[3] - b[2]) * s); });
      g.fillStyle = '#5f93a0'; g.beginPath(); g.arc(X(POND.x), Z(POND.z), POND.r * s, 0, 7); g.fill();
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(17), k;
      ctx.house(B, glow, HOUSE, POTS, { wall: '#efe4cc', roof: '#6d6f74', roof2: '#5d5f63', door: '#7a2f2a' });
      // the barn: red boards, a dark gable roof, big doors facing the yard
      var bx = (BARN[0] + BARN[1]) / 2, bz = (BARN[2] + BARN[3]) / 2, bw = BARN[1] - BARN[0], bd = BARN[3] - BARN[2];
      B.box(bx, 2, bz, bw, 4, bd, '#9c3b2c'); B.box(bx, 0.2, bz, bw + 0.1, 0.4, bd + 0.1, '#6e5a48');
      var half = bw / 2 + 0.3, rise = 2, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
      var r1 = new THREE.BoxGeometry(len, 0.16, bd + 0.6); r1.rotateZ(ang); B.add(r1, '#3d3a38', bx - half / 2, 4 + rise / 2, bz);
      var r2 = new THREE.BoxGeometry(len, 0.16, bd + 0.6); r2.rotateZ(-ang); B.add(r2, '#34312f', bx + half / 2, 4 + rise / 2, bz);
      B.box(bx, 1.6, BARN[3] + 0.03, 3, 3.2, 0.08, '#7e2c22'); B.box(bx, 1.6, BARN[3] + 0.08, 0.12, 3.2, 0.04, '#f0e6d2');
      B.box(bx, 1.6, BARN[3] + 0.08, 2.8, 0.12, 0.04, '#f0e6d2'); B.box(bx, 3.6, BARN[3] + 0.05, 1, 0.7, 0.06, '#3b2a20');
      // a stone trough against the north wall of the yard, hay bales, the paddock's field shelter
      B.box(0, 0.35, (TROUGH[2] + TROUGH[3]) / 2, 2.4, 0.7, 0.7, '#a8a195'); B.box(0, 0.66, (TROUGH[2] + TROUGH[3]) / 2, 2.1, 0.04, 0.45, '#5b8c98');
      BALES.forEach(function (b, i) { B.cyl(b[0], 0.55, b[1], 0.6, 0.6, 1.1, i % 2 ? '#d9b65a' : '#cfa94e', 14); B.cyl(b[0], 1.11, b[1], 0.5, 0.58, 0.04, '#e2c470', 14); });
      var sx = (SHELTER[0] + SHELTER[1]) / 2, sz = (SHELTER[2] + SHELTER[3]) / 2;
      B.box(sx, 1.2, sz, SHELTER[1] - SHELTER[0], 2.4, SHELTER[3] - SHELTER[2], '#7b5a3a'); B.box(sx, 2.5, sz + 0.2, SHELTER[1] - SHELTER[0] + 0.5, 0.15, SHELTER[3] - SHELTER[2] + 0.8, '#4b4642');
      B.box(sx, 1.0, SHELTER[3] + 0.02, SHELTER[1] - SHELTER[0] - 0.6, 1.9, 0.04, '#2e2418');
      // raised beds: boards round dark soil, with the last cabbages and a few pumpkins
      BEDS.forEach(function (b, bi) {
        var cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
        B.box(cx, 0.22, cz, w, 0.44, d, '#8a6440'); B.box(cx, 0.45, cz, w - 0.16, 0.03, d - 0.16, '#4a3626');
        for (k = 0; k < 6; k++) { var pz = b[2] + 0.6 + k * (d - 1.2) / 5; if (bi === 3 && k % 2) B.ball(cx, 0.6, pz, 0.3, 0.24, 0.3, '#d9772a', 10); else B.ball(cx + (r() - 0.5) * 0.3, 0.6, pz, 0.26, 0.18, 0.26, k % 2 ? '#5e8f45' : '#4d7d3a', 8); }
      });
      // the pond, with a stone edge and lily pads
      B.cyl(POND.x, 0.16, POND.z, POND.r, POND.r + 0.12, 0.32, '#a69e8e', 30);
      var water = new THREE.Mesh(new THREE.CircleGeometry(POND.r - 0.1, 28), new THREE.MeshLambertMaterial({ color: ctx.lin('#4f8a92'), emissive: ctx.lin('#1c3d45') }));
      water.rotation.x = -Math.PI / 2; water.position.set(POND.x, 0.27, POND.z); ctx.scene.add(water);
      for (k = 0; k < 10; k++) { var pa = r() * 6.28, pr = r() * (POND.r - 0.8); B.cyl(POND.x + Math.cos(pa) * pr, 0.285, POND.z + Math.sin(pa) * pr, 0.26 + r() * 0.2, 0.26, 0.02, '#4f8a3a', 9); }
      // gate posts of the lane beyond the meadow, and a lamp by the house door
      B.cyl(4.3, 1.5, 12.6, 0.05, 0.08, 3, '#2f2f33', 6); glow.ball(4.3, 3.1, 12.6, 0.16, 0.2, 0.16, '#fff1c4', 8); B.box(4.3, 3.32, 12.6, 0.34, 0.05, 0.34, '#2f2f33');
    }
  });

  if (window.BackRoomLang) BackRoomLang.add({
    'Hollow Farm': 'Granja Hondonada',
    'A small hill farm at the end of a lane: five yards, each bigger than the last. The gentlest of the new stories.': 'Una pequeña granja en la colina al final de un camino: cinco patios, cada uno más grande que el anterior. La más tranquila de las historias nuevas.',
    'The farm is buried in leaves before the winter. Clear all five yards.': 'La granja está cubierta de hojas antes del invierno. Limpia los cinco patios.',
    'Farmhouse Garden': 'Jardín de la casa', 'Barnyard': 'Corral', 'Kitchen Plot': 'Huerto', 'Paddock': 'Potrero', 'Pond Meadow': 'Prado del estanque',
    'Farmhand of the year': 'Peón del año', 'Hollow Farm is ready for winter': 'La Granja Hondonada está lista para el invierno'
  });
})();
