/* Leaf Sweep: the story "Ashcombe Castle" (id `castle`, save `windrow:v1:castle`), the last and hardest of the four
   plain stories. Thick leaves, a knot garden of low box hedges with no chute in it at all, a rose walk, and a keep
   terrace round the old tower. Five areas: Gatehouse Passage (the start; clearing it opens the Outer Bailey), Outer
   Bailey, Knot Garden, Rose Walk and the Keep Terrace. Built with WR.storyKit. Never reorder `areas` (saves are by
   index). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;
  var KEEP = [-5, 5, -19, -11], WELL = { x: -8, z: 2, r: 1.1 }, CART = [7, 9.6, 3.4, 4.8];
  // the knot garden: low box hedges in a pattern of beds round a centre, all well spaced for a rake
  var KNOT = [
    [18.5, 21.5, -17, -16], [24.5, 27.5, -17, -16], [18.5, 21.5, 4, 5], [24.5, 27.5, 4, 5],
    [18, 19, -14, -9], [27, 28, -14, -9], [18, 19, -3, 2], [27, 28, -3, 2],
    [21.5, 24.5, -11, -10], [21.5, 24.5, -2, -1], [20.5, 21.5, -8, -5], [24.5, 25.5, -8, -5]
  ];
  var ROSES = [[-27, -26, -16, -7], [-20, -19, -16, -7], [-27, -26, -3, 5], [-20, -19, -3, 5], [-24, -22.5, -12, -11], [-24, -22.5, 1, 2]];
  var ARCHES = [[-23.25, -14], [-23.25, -5], [-23.25, 3.5]];

  WR.PLANS.castle = WR.storyKit.plan({
    name: 'Ashcombe Castle',
    premise: 'The gardens inside an old castle\'s walls: thick leaves, a knot garden with no chutes, and the keep. The hardest of the new stories.',
    intro: 'The castle opens for the winter fair in a week. Clear every garden inside the walls.',
    card: { color: '#5e5a54' },
    grid: { x0: -31, z0: -25, w: 248, h: 176 },
    areas: [
      { id: 'passage', name: 'Gatehouse Passage', x0: -4, x1: 4, z0: 8, z1: 18, ground: PAVE, leaves: 400, units: 260, cost: 0, need: null, bonus: 70, dense: 1.5, open: 1, opens: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', rewardTouch: 'Tap Run to sprint', pal: ['#c8452a', '#b8552a', '#d9a23a', '#9a5a2a', '#e08a32'] },
      { id: 'bailey', name: 'Outer Bailey', x0: -16, x1: 16, z0: -6, z1: 8, ground: GRAVEL, leaves: 1500, units: 1600, cost: 0, need: null, bonus: 350, dense: 1.2,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', rewardTouch: 'Tap Kneel: hands gather twice as fast', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'knot', name: 'Knot Garden', x0: 16, x1: 30, z0: -20, z1: 8, ground: GRAVEL, leaves: 1300, units: 2200, cost: 400, need: [1, 0.5], bonus: 500, dense: 1.2,
        reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again', pal: ['#e6c84a', '#d4b13a', '#b9c248', '#e9d77a', '#a89a3c'] },
      { id: 'roses', name: 'Rose Walk', x0: -30, x1: -16, z0: -20, z1: 8, ground: LAWN, leaves: 1300, units: 2200, cost: 800, need: [1, 0.5], bonus: 500, dense: 1.2,
        reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#8e2f3a', '#b5301f', '#6f2a3a', '#c25a2e', '#a8402c'] },
      { id: 'keep', name: 'Keep Terrace', x0: -16, x1: 16, z0: -24, z1: -6, ground: PAVE, leaves: 2200, units: 5000, cost: 1800, need: [2, 0.5], bonus: 1200, dense: 1.3,
        reward: 'castleDone', rewardName: 'Keeper of the castle', rewardText: 'Ashcombe Castle is ready for the winter fair', pal: ['#7a3a24', '#8e2f3a', '#a8402c', '#5e2a2a', '#c25a2e'] }
    ],
    reveal: 1,
    gates: [
      { area: 1, axis: 'x', x: 0, z: 8 },
      { area: 2, axis: 'z', x: 16, z: 1, from: 1 },
      { area: 3, axis: 'z', x: -16, z: 1, from: 1 },
      { area: 4, axis: 'x', x: 0, z: -6, from: 1 }
    ],
    wallList: [
      ['x', -24, -16.25, 16.25, null, 3.4], ['x', -20, -30.25, -15.75, null, 3.4], ['x', -20, 15.75, 30.25, null, 3.4],
      ['z', -30, -20, 8, null, 3.4], ['z', 30, -20, 8, null, 3.4], ['x', 8, -30.25, 30.25, [0], 3.4],
      ['z', -4, 8, 18], ['z', 4, 8, 18], ['x', 18, -4.25, 4.25],
      ['z', 16, -24, 8, [1]], ['z', -16, -24, 8, [1]], ['x', -6, -16, 16, [0]]
    ],
    wallStyle: { surf: 'rubble', color: '#938c7f', cap: '#a59f93', piers: 'gates' },
    hedgeStyle: { h: 0.9, color: '#456f38' },
    hedges: KNOT.concat(ROSES),
    bins: [{ area: 0, x: 3.05, z: 8.95 }, { area: 1, x: 15.05, z: 7.05 }, { area: 1, x: -15.05, z: -5.05 }, { area: 2, x: 29.05, z: 7.05 }, { area: 2, x: 29.05, z: -19.05 },
      { area: 3, x: -29.05, z: 7.05 }, { area: 3, x: -17.05, z: -19.05 }, { area: 4, x: 15.05, z: -23.05 }, { area: 4, x: -15.05, z: -23.05 }, { area: 4, x: -15.05, z: -6.95 }],
    chutes: [{ area: 1, x: 6, z: -2.5 }, { area: 3, x: -23.25, z: -9.5 }, { area: 4, x: 10, z: -15 }],
    trees: [[-12, 5, 0.9], [12, -2.5, 0.85], [-23.2, -18, 0.75], [-11, -20.5, 1.05], [11, -20.5, 1], [10.5, -9.5, 0.8], [-11, -11, 0.85]],
    benches: [[23, -18.9, 0], [-29.3, -3, 1], [-8, -23.3, 0], [8, -23.3, 0]],
    canopy: ['#c8502a', '#b83e25', '#d98a2b', '#e2b53c', '#9c3a22', '#cf6f2a', '#a9ad3d'],
    overlays: [{ ground: PAVE, rects: [[-24, -22.5, -20, 8]], y: 0.012 }, { ground: PAVE, rects: [[-1, 1, 8, 18]], y: 0.012 }],
    gateGround: PAVE,
    spawn: { x: 0, z: 16, yaw: 0 },
    solids: function (G) {
      G.both(KEEP[0], KEEP[1], KEEP[2], KEEP[3]);
      G.both(CART[0], CART[1], CART[2], CART[3]);
      G.bothDisc(WELL.x, WELL.z, WELL.r);
      G.bothDisc(-4, 18.6, 1.8); G.bothDisc(4, 18.6, 1.8);   // the gatehouse's drum towers
      ARCHES.forEach(function (a) { G.bothDisc(a[0] - 1.05, a[1], 0.15); G.bothDisc(a[0] + 1.05, a[1], 0.15); });
    },
    // a cold, clear late-autumn day; long shadows from a low sun
    look: {
      exposure: 1.0,
      sun: { pos: [36, 18, 30], at: [0, 0, -6], color: '#ffe6c2', intensity: 1.0, shadow: 40 },
      hemi: { sky: '#b6cbe4', ground: '#8a7d66', intensity: 0.6 },
      fog: { color: '#d9dde0', near: 45, far: 220 },
      far: '#6d8250',
      sky: { stops: [[0, '#2f5f9e'], [0.3, '#6c98c8'], [0.44, '#b6cbe0'], [0.49, '#e4e6e4'], [0.5, '#ecdfc6'], [1, '#d8ccb4']], clouds: 8 }
    },
    titleCam: { x: 0, y: 4.0, z: 12.4, sx: 1.0, sz: 0.6, at: [0, 2.2, 19], speed: 0.00004 },
    ring: { x: 0, z: -6, rx: 52, rz: 44, n: 36, hill: ['#7a8a58', '#6f7f52'], skip: function (x, z) { return Math.abs(x) < 8 && z > 17 && z < 32; } },
    mapDraw: function (g, X, Z, s) {
      g.fillStyle = '#6e6a62'; g.fillRect(X(KEEP[0]), Z(KEEP[2]), (KEEP[1] - KEEP[0]) * s, (KEEP[3] - KEEP[2]) * s);
      g.fillStyle = '#5f93a0'; g.beginPath(); g.arc(X(WELL.x), Z(WELL.z), WELL.r * s, 0, 7); g.fill();
      g.fillStyle = '#8a6a46'; g.fillRect(X(CART[0]), Z(CART[2]), (CART[1] - CART[0]) * s, (CART[3] - CART[2]) * s);
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(41), tone = ctx.tone, k, stone = '#969084', dark = '#6e6a62', trim = '#aaa396', iron = '#2d2b2a';
      // the keep: a square tower with round corner turrets, a corbelled parapet, a great door and narrow lit windows
      var x0 = KEEP[0], x1 = KEEP[1], z0 = KEEP[2], z1 = KEEP[3], w = x1 - x0, m = w / 2, H = 13, F = ctx.faces(B, x0, x1, z0, z1), f = F[2], holes = [[m - 1.05, 0, m + 1.05, 3.3]];
      for (k = 0; k < 3; k++) holes.push([m - 3.24 + k * 3, 6.8, m - 2.76 + k * 3, 8.2], [m - 3.24 + k * 3, 9.9, m - 2.76 + k * 3, 11.1]);
      B.as('ashlar'); f.wall(0, 0, w, H, holes, 0.34, stone); [0, 1, 3].forEach(function (i) { F[i].quad(0, 0, F[i].len, H, 0, stone); }); B.as();
      holes.slice(1).forEach(function (h, i) { f.lancet(h[0], h[1], h[2] - h[0], h[3] - h[1], { color: stone, trim: trim, lit: 1, kind: 0.5, deep: 0.30, seed: i * 0.21 + 0.1 }); }); [0, 1, 3].forEach(function (i) { [0.3, 0.5, 0.7].forEach(function (t) { ctx.loop(B, F[i], F[i].len * t, 7, 1.2); ctx.loop(B, F[i], F[i].len * t, 10.2, 1.0); }); });
      F.forEach(function (g, i) { B.as('ashlar'); if (i === 2) { g.box(-0.18, 0, m - 1.25, 0.8, -0.1, 0.18, dark, 0); g.box(m + 1.25, 0, w + 0.18, 0.8, -0.1, 0.18, dark, 0); } else g.box(-0.18, 0, g.len + 0.18, 0.8, -0.1, 0.18, dark, 0); B.as('stone'); [5.6, 9.1].forEach(function (y) { g.box(0, y, g.len, y + 0.14, -0.05, 0.07, trim); }); for (k = 0; k < g.len / 0.55; k++) g.box(0.12 + k * 0.55, H - 0.55, 0.34 + k * 0.55, H - 0.18, 0, 0.22, trim); g.box(0, H - 0.2, g.len, H, -0.1, 0.26, trim); B.as(); });
      B.as('stone').bar(x0, H - 0.05, z0, x1, H + 0.02, z1, dark, 0).as(); [[x0, z0 - 0.02, x1, z0 - 0.02], [x0, z1 + 0.02, x1, z1 + 0.02], [x0 - 0.02, z0, x0 - 0.02, z1], [x1 + 0.02, z0, x1 + 0.02, z1]].forEach(function (e) { B.as('ashlar').bar(e[0] - 0.18, H, e[1] - 0.18, e[2] + 0.18, H + 0.45, e[3] + 0.18, stone, 0).as(); ctx.battlements(B, e[0], e[1], e[2], e[3], H + 0.45, 0.62, 0.36, 0.62, 1.15, stone); });
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (c) { ctx.tower(B, c[0], c[1], 1.0, H + 2, tone(stone, 0.98), 2.6); });
      // its door: a pointed arch round heavy planks, iron straps and two steps
      f.lancetFill(m - 1.05, 0, 2.1, 3.3, 0.34, stone, trim); B.as('timber'); for (k = 0; k < 9; k++) f.box(m - 1.03 + k * 0.229, 0.1, m - 1.03 + (k + 1) * 0.229 - 0.008, 3.2, -0.3, -0.24, tone('#5e432c', 0.78 + 0.42 * ((k * 5) % 7) / 7)); B.as('metal'); [0.6, 1.4, 2.1].forEach(function (y) { f.box(m - 1.0, y, m + 1.0, y + 0.09, -0.245, -0.215, iron); for (k = 0; k < 8; k++) { var p = f.at(m - 0.9 + k * 0.257, y + 0.045, -0.21); B.ball(p[0], p[1], p[2], 0.024, 0.024, 0.015, '#4a4845', 6); } }); B.turn([[0.09, 0], [0.115, 0], [0.115, 0.02], [0.09, 0.02]], 0, 0, 0, iron, 16, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition((x0 + x1) / 2 + 0.55, 1.15, z1 - 0.2)); B.as();
      // the gatehouse behind the start: two drum towers and the shut portcullis under an arch
      [-4, 4].forEach(function (x) { ctx.tower(B, x, 18.6, 1.62, 8, stone, 3.0); [0.7, Math.PI - 0.7].forEach(function (a) { [3.4, 5.8].forEach(function (y) { var px = x + Math.cos(-a) * 1.63, pz = 18.6 + Math.sin(-a) * 1.63, g = new THREE.BoxGeometry(0.09, 0.9, 0.05); B.as('paint').geo(g, new THREE.Matrix4().makeRotationY(a - Math.PI / 2 + Math.PI).setPosition(px, y, pz), '#0d0c0b').as(); }); }); });
      B.as('ashlar').bar(-3.3, 4.2, 17.85, 3.3, 6.6, 19.1, stone, 0).as('stone').bar(-3.3, 6.5, 17.78, 3.3, 6.66, 19.15, trim).as(); ctx.battlements(B, -2.6, 17.95, 2.6, 17.95, 6.66, 0.6, 0.36, 0.6, 1.1, stone); ctx.arch(B, -1.95, 18.1, 1.95, 18.1, 2.9, 4.5, 0.5, 0.2, stone); B.as('ashlar').bar(-2.4, 0, 17.85, -1.75, 4.3, 18.4, stone, 0).bar(1.75, 0, 17.85, 2.4, 4.3, 18.4, stone, 0);
      B.as('metal'); for (k = 0; k < 9; k++) { var px = -1.6 + k * 0.4; B.bar(px - 0.035, 0.16, 18.02, px + 0.035, 4.3, 18.09, iron).turn([[0, 0], [0.05, 0.14], [0.03, 0.2]], px, 0.0, 18.055, iron, 4); } for (k = 0; k < 9; k++) B.bar(-1.75, 0.42 + k * 0.46, 18.0, 1.75, 0.48 + k * 0.46, 18.03, iron); B.as();
      for (k = 0; k < 3; k++) { var lx = -1.3 + k * 1.3; B.as('paint').bar(lx - 0.05, 5.0, 17.82, lx + 0.05, 5.9, 17.86, '#0d0c0b', 0).as(); }
      [-2.35, 2.35].forEach(function (x) { B.as('cloth'); var n = 6, P = []; for (k = 0; k <= n; k++) P.push(17.74 - 0.03 * Math.sin(k * 1.3)); for (k = 0; k < n; k++) { var y1 = 6.35 - k * 0.4, y2 = y1 - 0.4; [1, -1].forEach(function (s) { B.face([x - 0.34, y2, P[k + 1]], [x + 0.34, y2, P[k + 1]], [x + 0.34, y1, P[k]], [x - 0.34, y1, P[k]], 0, 0, s, k === 2 || k === 3 ? '#d8b24a' : '#7e2430'); }); } B.tri([x - 0.34, 3.95, P[n]], [x + 0.34, 3.95, P[n]], [x, 3.6, P[n]], 0, 0, -1, '#7e2430').as('metal').rod(x - 0.42, 6.38, 17.74, x + 0.42, 6.38, 17.74, 0.02, 0.02, iron, 6).as(); });
      // battlements along the curtain walls
      function clear(x, z) { return z === 8 && Math.abs(x) < 2; } [[-30, -20, -30, 8], [30, -20, 30, 8], [-16, -24, 16, -24], [-30, 8, 30, 8]].forEach(function (e) { ctx.battlements(B, e[0], e[1], e[2], e[3], 3.5, 0.52, 0.5, 0.72, 1.6, stone, 'rubble', clear); });
      // the well: a stone ring, a winding post with its rope and bucket, and a small slate roof
      var wx = WELL.x, wz = WELL.z, R = WELL.r; B.as('rubble').turn([[R + 0.03, 0], [R, 0.80], [R - 0.26, 0.80], [R - 0.26, 0.2], [0, 0.2]], wx, 0, wz, stone, 28).as('stone').turn([[R + 0.06, 0], [R + 0.08, 0.03], [R + 0.08, 0.10], [R + 0.03, 0.14], [R - 0.28, 0.14], [R - 0.32, 0.10], [R - 0.32, 0], [R + 0.06, 0]], wx, 0.80, wz, trim, 28).as(); ctx.pool(ctx.scene, wx, 0.34, wz, R - 0.27);
      B.as('timber'); [-1, 1].forEach(function (s) { B.box(wx + s * 0.92, 1.42, wz, 0.13, 2.1, 0.13, '#5a4532').rod(wx + s * 0.92, 2.0, wz, wx + s * 0.92, 2.4, wz - 0.42, 0.035, 0.035, '#5a4532', 4).rod(wx + s * 0.92, 2.0, wz, wx + s * 0.92, 2.4, wz + 0.42, 0.035, 0.035, '#5a4532', 4); }); B.rod(wx - 0.95, 1.62, wz, wx + 1.12, 1.62, wz, 0.085, 0.085, '#7b5d40', 12).as('metal').pipe([[wx + 1.1, 1.62, wz], [wx + 1.2, 1.62, wz], [wx + 1.2, 1.32, wz + 0.05], [wx + 1.34, 1.3, wz + 0.05]], 0.016, iron, 6).as('cloth'); for (k = 0; k < 7; k++) B.turn([[0.088, -0.014], [0.104, 0], [0.088, 0.014]], 0, 0, 0, '#b9a67e', 10, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(wx - 0.1 + k * 0.03, 1.62, wz)); B.rod(wx, 1.6, wz + 0.09, wx, 1.2, wz + 0.09, 0.011, 0.011, '#b9a67e', 5).as();
      ctx.pail(B, wx, 0.86, wz + 0.09, 0.15, 0.25); ctx.roof(B, wx - 1.25, wz - 0.75, wx + 1.25, wz + 0.75, 2.42, 0.62, 'x', { color: '#5b5f66', board: '#5a4532', ridge: '#6b665d', t: 0.05, gable: { color: '#6b5440', surf: 'board', x0: wx - 1.0, x1: wx + 1.0, z0: wz - 0.62, z1: wz + 0.62 } });
      ctx.cart(B, CART);
      // the knot garden's centre: a stone urn full of flowers
      B.as('stone').box(23, 0.09, -6.5, 1.16, 0.18, 1.16, trim).box(23, 0.42, -6.5, 0.84, 0.5, 0.84, stone).box(23, 0.71, -6.5, 1.0, 0.09, 1.0, trim).turn([[0.24, 0], [0.24, 0.04], [0.12, 0.09], [0.10, 0.16], [0.20, 0.22], [0.36, 0.36], [0.42, 0.52], [0.40, 0.60], [0.50, 0.66], [0.50, 0.70], [0.42, 0.70], [0.36, 0.62], [0, 0.62]], 23, 0.755, -6.5, stone, 28).as(); ctx.flowers(B, 23, 1.6, -6.5, 0.48, 0.38, 0.48, ['#c0283a', '#e8a0b0', '#f0dcc0'], 34); if (B.leaf) for (k = 0; k < 18; k++) { var ua = k / 18 * 6.28; B.leaf.card(23 + Math.cos(ua) * 0.5, 1.3 - r() * 0.18, -6.5 + Math.sin(ua) * 0.5, Math.cos(ua), 0.2, Math.sin(ua), 0.26, tone('#4c7a38', 0.7 + 0.6 * r()), 'ivy', r, false, 0.5); }
      // late roses all along their beds
      ROSES.forEach(function (h) { var n = Math.round((h[1] - h[0]) * (h[3] - h[2]) * (WR.fine ? 7 : 3)), pal = ['#c0283a', '#e8a0b0', '#a81f30', '#f0d8c8']; for (k = 0; k < n; k++) { var x = h[0] + 0.06 + r() * (h[1] - h[0] - 0.12), z = h[2] + 0.06 + r() * (h[3] - h[2] - 0.12), sd = r(); if (sd < 0.35) x = r() < 0.5 ? h[0] - 0.03 : h[1] + 0.03; ctx.bloom(B, x, sd < 0.35 ? 0.3 + r() * 0.55 : 0.93 + r() * 0.05, z, 0.055 + r() * 0.03, pal[(r() * 4) | 0], r); } });
      // three iron arches over the walk, with roses grown up them
      ARCHES.forEach(function (a) {
        [-0.16, 0.16].forEach(function (d) { var P = [[a[0] - 1.05, 0, a[1] + d], [a[0] - 1.05, 1.2, a[1] + d]]; for (k = 0; k <= 8; k++) { var t = Math.PI - k / 8 * Math.PI; P.push([a[0] + Math.cos(t) * 1.05, 2.4 + Math.sin(t) * 1.05, a[1] + d]); } P.push([a[0] + 1.05, 1.2, a[1] + d], [a[0] + 1.05, 0, a[1] + d]); B.as('metal').pipe(P, 0.02, iron, 6); });
        for (k = 0; k < 15; k++) { var u = k / 14 * 8.1, s = u < 2.4 ? [-1.05, u] : u > 5.7 ? [1.05, 8.1 - u] : [Math.cos(Math.PI - (u - 2.4) / 3.3 * Math.PI) * 1.05, 2.4 + Math.sin((u - 2.4) / 3.3 * Math.PI) * 1.05]; B.rod(a[0] + s[0], s[1] + 0.05, a[1] - 0.16, a[0] + s[0], s[1] + 0.05, a[1] + 0.16, 0.012, 0.012, iron, 5); } B.as();
        if (!B.leaf) return; var n = WR.fine ? 230 : 60; for (k = 0; k < n; k++) { var v = Math.pow(r(), 0.8) * 4.05, sd2 = r() < 0.5 ? -1 : 1, q = v < 2.4 ? [sd2 * 1.05, v] : [sd2 * Math.cos((v - 2.4) / 1.65 * Math.PI / 2) * 1.05, 2.4 + Math.sin((v - 2.4) / 1.65 * Math.PI / 2) * 1.05], nx = sd2 * (v < 2.4 ? 1 : 0.6), out = 0.02 + r() * 0.13; if (r() > 1.15 - v * 0.12) continue; B.leaf.card(a[0] + q[0] + nx * out, q[1] + (v > 2.4 ? out : 0), a[1] + (r() - 0.5) * 0.44, nx, v > 2.4 ? 0.8 : 0.2, (r() - 0.5) * 1.4, (WR.fine ? 0.21 : 0.4) * (0.8 + 0.4 * r()), tone(r() < 0.8 ? '#4c7a38' : '#86903c', 0.6 + 0.6 * r()), 'ivy', r, false, 0.7); if (k % 7 === 0) ctx.bloom(B, a[0] + q[0] + nx * (out + 0.05), q[1] + 0.03, a[1] + (r() - 0.5) * 0.5, 0.05 + r() * 0.03, r() < 0.65 ? '#c0283a' : '#e8a0b0', r); }
      });
      // torches by the gates: an iron bracket and basket with a flame in it
      [[-2.2, 8.34], [2.2, 8.34], [-2.2, -5.66], [2.2, -5.66]].forEach(function (l) { var tz2 = l[1] + 0.18; B.as('metal').bar(l[0] - 0.05, 1.75, l[1] - 0.1, l[0] + 0.05, 2.1, l[1], iron).rod(l[0], 1.85, l[1], l[0], 2.12, tz2, 0.018, 0.018, iron, 6).turn([[0.03, 0], [0.09, 0.05], [0.12, 0.2], [0.10, 0.2], [0.07, 0.06], [0, 0.04]], l[0], 2.08, tz2, iron, 10); for (k = 0; k < 6; k++) { var a2 = k / 6 * 6.28; B.rod(l[0] + Math.cos(a2) * 0.11, 2.26, tz2 + Math.sin(a2) * 0.11, l[0] + Math.cos(a2) * 0.13, 2.38, tz2 + Math.sin(a2) * 0.13, 0.009, 0.006, iron, 4); } B.as(); glow.ball(l[0], 2.32, tz2, 0.085, 0.11, 0.085, '#ff9a3c', 9).ball(l[0] + 0.01, 2.42, tz2, 0.05, 0.14, 0.05, '#ffc05a', 8).ball(l[0], 2.31, tz2, 0.055, 0.07, 0.055, '#fff0b8', 7); });
    }
  });

  if (window.BackRoomLang) BackRoomLang.add({
    'Ashcombe Castle': 'Castillo de Ashcombe',
    'The gardens inside an old castle\'s walls: thick leaves, a knot garden with no chutes, and the keep. The hardest of the new stories.': 'Los jardines dentro de las murallas de un castillo antiguo: hojas espesas, un jardín de nudos sin rejillas y la torre del homenaje. La más difícil de las historias nuevas.',
    'The castle opens for the winter fair in a week. Clear every garden inside the walls.': 'El castillo abre para la feria de invierno en una semana. Limpia todos los jardines dentro de las murallas.',
    'Gatehouse Passage': 'Pasaje del portón', 'Outer Bailey': 'Patio exterior', 'Knot Garden': 'Jardín de nudos', 'Rose Walk': 'Paseo de las rosas', 'Keep Terrace': 'Terraza de la torre',
    'Keeper of the castle': 'Guardián del castillo', 'Ashcombe Castle is ready for the winter fair': 'El Castillo de Ashcombe está listo para la feria de invierno'
  });
})();
