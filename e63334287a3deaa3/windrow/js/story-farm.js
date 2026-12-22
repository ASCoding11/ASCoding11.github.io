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
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(17), tone = ctx.tone, k, cols = ['#5e8f45', '#4d7d3a', '#6f9a58'];
      ctx.house(B, glow, HOUSE, POTS, { wall: '#efe4cc', roof: '#6d6f74', roof2: '#5d5f63', door: '#7a2f2a' });
      // the barn: red boards on a stone foot, a slate roof, big braced doors facing the yard, a hay loft and a weather vane
      var x0 = BARN[0], x1 = BARN[1], z0 = BARN[2], z1 = BARN[3], w = x1 - x0, m = w / 2, F = ctx.faces(B, x0, x1, z0, z1), f = F[2], red = '#9c3b2c', cream = '#efe4cf', H = 4;
      B.as('board'); f.wall(0, 0.35, w, H, [[m - 1.5, 0.35, m + 1.5, 3.2]], 0.12, red); F[1].wall(0, 0.35, z1 - z0, H, [[0.9, 1.5, 1.7, 2.3], [3.05, 1.5, 3.85, 2.3]], 0.1, red); [0, 3].forEach(function (i) { F[i].quad(0, 0.35, F[i].len, H, 0, red); });
      B.as('rubble').bar(x0 - 0.06, 0, z0 - 0.06, x1 + 0.06, 0.36, z1 + 0.06, '#8d8478').as(); [0.9, 3.05].forEach(function (u) { F[1].window(u, 1.5, 0.8, 0.8, { frame: cream, lit: 0, kind: 1, bars: 1, rails: 1 }); });
      [-1, 1].forEach(function (sd) {   // the doors: boards, a frame and a brace across each
        var a = sd < 0 ? m - 1.5 : m + 0.012, b = sd < 0 ? m - 0.012 : m + 1.5, y0 = 0.1, y1 = 3.2, n = 9; B.as('timber'); for (k = 0; k < n; k++) f.box(a + (b - a) * k / n + 0.004, y0, a + (b - a) * (k + 1) / n - 0.004, y1, -0.07, -0.02, tone('#8a3226', 0.82 + 0.34 * ((k * 5) % 7) / 7));
        B.as('paint'); [[a, y0, a + 0.14, y1], [b - 0.14, y0, b, y1], [a, y0, b, y0 + 0.16], [a, y1 - 0.16, b, y1], [a, 1.56, b, 1.72]].forEach(function (q) { f.box(q[0], q[1], q[2], q[3], -0.02, 0.015, cream); });
        [[0.26, 1.56], [1.72, 3.04]].forEach(function (q) { var p0 = f.at(sd < 0 ? a + 0.1 : b - 0.1, q[0], 0), p1 = f.at(sd < 0 ? b - 0.1 : a + 0.1, q[1], 0); B.rod(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 0.055, 0.055, cream, 4); });
        B.as('metal'); [0.6, 2.6].forEach(function (y) { f.box(sd < 0 ? a : b - 0.7, y, sd < 0 ? a + 0.7 : b, y + 0.06, 0.012, 0.03, '#2c2e31'); }); f.box(sd < 0 ? b - 0.09 : a + 0.05, 1.35, sd < 0 ? b - 0.05 : a + 0.09, 1.95, 0.01, 0.06, '#2c2e31'); });
      B.as('paint'); f.box(m - 1.64, 0.1, m - 1.5, 3.36, -0.02, 0.05, cream); f.box(m + 1.5, 0.1, m + 1.64, 3.36, -0.02, 0.05, cream); f.box(m - 1.64, 3.2, m + 1.64, 3.36, -0.02, 0.06, cream);
      ctx.roof(B, x0 - 0.32, z0 - 0.3, x1 + 0.32, z1 + 0.3, H, 2, 'z', { color: '#55585e', color2: '#4d5056', board: cream, ridge: '#5b5148', gable: { color: red, surf: 'board', x0: x0, x1: x1, z0: z0, z1: z1 } });
      B.as('timber'); f.box(m - 0.55, 4.02, m + 0.55, 5.02, 0, 0.05, '#7e2c22'); B.as('paint'); [[m - 0.65, 3.94, m - 0.55, 5.1], [m + 0.55, 3.94, m + 0.65, 5.1], [m - 0.65, 5.02, m + 0.65, 5.12], [m - 0.65, 3.9, m + 0.65, 4.02]].forEach(function (q) { f.box(q[0], q[1], q[2], q[3], 0, 0.08, cream); });
      var hx = (x0 + x1) / 2; B.as('timber').bar(hx - 0.07, 5.42, z1 - 0.1, hx + 0.07, 5.57, z1 + 0.9, '#5e4632').as('metal').disc(hx, 5.33, z1 + 0.78, 1, 0, 0, 0.09, 0.05, '#3a3c3f', 12).as('cloth').rod(hx + 0.06, 5.33, z1 + 0.78, hx + 0.06, 2.3, z1 + 0.78, 0.014, 0.014, '#b9a67e', 5);
      var vx = hx, vz = z0 + 0.5, vy = 6.1; B.as('metal').rod(vx, vy, vz, vx, vy + 1.15, vz, 0.022, 0.014, '#2c2e31', 6).rod(vx - 0.32, vy + 0.55, vz, vx + 0.32, vy + 0.55, vz, 0.01, 0.01, '#2c2e31', 5).rod(vx, vy + 0.55, vz - 0.32, vx, vy + 0.55, vz + 0.32, 0.01, 0.01, '#2c2e31', 5).rod(vx - 0.42, vy + 0.95, vz + 0.12, vx + 0.42, vy + 0.95, vz - 0.12, 0.012, 0.012, '#2c2e31', 5).ball(vx + 0.02, vy + 1.12, vz, 0.15, 0.11, 0.03, '#2c2e31', 10).ball(vx + 0.17, vy + 1.25, vz - 0.05, 0.05, 0.07, 0.022, '#2c2e31', 8).ball(vx - 0.19, vy + 1.22, vz + 0.05, 0.075, 0.12, 0.02, '#2c2e31', 8).as();
      // a stone trough with a tap over it
      var T = TROUGH, st = '#a8a195', tz = (T[2] + T[3]) / 2; B.as('stone').bar(T[0], 0.14, T[2], T[1], 0.24, T[3], st).bar(T[0], 0.24, T[2], T[1], 0.7, T[2] + 0.1, st).bar(T[0], 0.24, T[3] - 0.1, T[1], 0.7, T[3], st).bar(T[0], 0.24, T[2] + 0.1, T[0] + 0.12, 0.7, T[3] - 0.1, st).bar(T[1] - 0.12, 0.24, T[2] + 0.1, T[1], 0.7, T[3] - 0.1, st); [-0.8, 0.8].forEach(function (x) { B.bar(x - 0.16, 0, T[2] + 0.05, x + 0.16, 0.14, T[3] - 0.05, tone(st, 0.8)); });
      ctx.sheet(ctx.scene, T[0] + 0.11, T[1] - 0.11, T[2] + 0.09, T[3] - 0.09, 0.6); B.as('metal').pipe([[0.7, 0.2, T[2] - 0.06], [0.7, 1.0, T[2] - 0.06], [0.7, 1.12, T[2] + 0.04], [0.7, 1.08, tz - 0.05], [0.7, 0.98, tz - 0.02]], 0.022, '#8a7a4a', 7).rod(0.63, 1.14, T[2] + 0.12, 0.77, 1.14, T[2] + 0.12, 0.012, 0.012, '#8a7a4a', 6).as();
      BALES.forEach(function (b, i) { ctx.bale(B, b[0], b[1], 0.6, 1.1, i % 2 ? '#d9b65a' : '#cfa94e'); });
      // the paddock's field shelter: boarded at the back and sides, open to the front, with a hay rack
      var S = SHELTER, wood = '#7b5a3a', dz = S[3] - S[2]; B.as('soil').bar(S[0], 0, S[2], S[1], 0.03, S[3], '#5b4633', 0).as('board'); [[S[0], S[2], S[1], S[2] + 0.06, 2.55], [S[0], S[2], S[0] + 0.06, S[3], 2.3], [S[1] - 0.06, S[2], S[1], S[3], 2.3]].forEach(function (q) { B.bar(q[0], 0.05, q[1], q[2], q[4] - 0.3, q[3], wood, 0); }); B.bar(S[0], 2.2, S[2], S[1], 2.62, S[2] + 0.06, wood, 0);
      [S[0], S[1]].forEach(function (x, i) { var a = i ? x : x, n = i ? 1 : -1; B.as('board').face([a, 2.0, S[2]], [a, 2.0, S[3]], [a, 2.2, S[3]], [a, 2.66, S[2]], n, 0, 0, wood); });
      B.as('timber'); [0, 1, 2, 3].forEach(function (i) { var x = S[0] + 0.08 + i * (S[1] - S[0] - 0.16) / 3; B.bar(x - 0.075, 0, S[3] - 0.15, x + 0.075, 2.22, S[3], '#6d4f33'); if (i < 3) { var nx = x + (S[1] - S[0] - 0.16) / 3; B.rod(x, 1.72, S[3] - 0.07, x + 0.42, 2.14, S[3] - 0.07, 0.04, 0.04, '#6d4f33', 4).rod(nx, 1.72, S[3] - 0.07, nx - 0.42, 2.14, S[3] - 0.07, 0.04, 0.04, '#6d4f33', 4); } }); B.bar(S[0], 2.12, S[3] - 0.14, S[1], 2.27, S[3] - 0.01, '#6d4f33');
      ctx.lean(B, S[0] - 0.25, S[1] + 0.25, S[2] - 0.12, S[3] + 0.4, 2.66, 2.18, '+z', '#4c5054', 'slate'); B.as('timber'); for (k = 0; k < 15; k++) { var rx = S[0] + 1.3 + k * 0.17; B.rod(rx, 0.75, S[2] + 0.12, rx, 1.45, S[2] + 0.52, 0.014, 0.014, '#8d6b47', 5); } B.bar(S[0] + 1.2, 1.43, S[2] + 0.48, S[0] + 3.8, 1.49, S[2] + 0.55, '#8d6b47'); B.as('straw').ball(S[0] + 2.5, 1.12, S[2] + 0.28, 1.15, 0.34, 0.18, '#cdb060', 12).as(); ctx.bale(B, S[1] - 0.85, S[2] + 0.95, 0.55, 0.95, '#cfa94e');
      if (B.leaf) for (k = 0; k < 70; k++) B.leaf.card(S[0] + 0.3 + r() * (S[1] - S[0] - 0.6), 0.02, S[2] + 0.3 + r() * (dz - 0.5), (r() - 0.5) * 0.5, 0.35, (r() - 0.5) * 0.5, 0.22 + r() * 0.2, tone('#cdb060', 0.7 + 0.5 * r()), 'grass', r, true, 1.4);
      // raised beds: the last cabbages, and a few pumpkins in the fourth
      BEDS.forEach(function (b, bi) { ctx.bed(B, b, 0.44, 6, function (x, z, i, y, q) { if (bi === 3 && i % 2) ctx.pumpkin(B, x, y - 0.03, z, 0.27 + q() * 0.05, i % 4 === 1 ? '#d9772a' : '#e08f34', bi * 7 + i); else [-0.36, 0.36].forEach(function (dx) { ctx.cabbage(B, x + dx + (q() - 0.5) * 0.1, y - 0.02, z + (q() - 0.5) * 0.12, 0.20 + q() * 0.07, cols[(q() * 3) | 0], q); }); }); });
      ctx.pond(B, ctx.scene, POND.x, POND.z, POND.r, { color: '#a69e8e', seed: 33, lilies: 12, rushes: 5 });
      ctx.lampPost(B, glow, 4.3, 12.6, 3);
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
