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

  function stoneTex(kit) {
    return kit.canvas(256, function (g, n) {
      var r = kit.rng(9); g.fillStyle = '#7f7a70'; g.fillRect(0, 0, n, n);
      for (var row = 0; row < 6; row++) { var y = row * 43, x = -(r() * 40 | 0);
        while (x < n) { var w = 40 + (r() * 50 | 0), v = 120 + (r() * 40 | 0); g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 12) + ')'; g.fillRect(x + 2, y + 2, w - 4, 39); x += w; } }
      kit.speckle(g, n, 1400, ['rgba(40,40,36,.22)', 'rgba(230,226,214,.14)', 'rgba(90,110,70,.15)'], 1, 3, r);
    });
  }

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
    wallStyle: { tex: stoneTex, scale: 0.36, cap: '#a59f93' },
    hedgeStyle: { h: 0.9, scale: 0.7 },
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
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(41), k, stone = '#8f897e', dark = '#6e6a62';
      // the keep: a square tower with corner turrets and battlements, a door and narrow lit windows
      var kx = (KEEP[0] + KEEP[1]) / 2, kz = (KEEP[2] + KEEP[3]) / 2, kw = KEEP[1] - KEEP[0], kd = KEEP[3] - KEEP[2], H = 13;
      B.box(kx, H / 2, kz, kw, H, kd, stone); B.box(kx, 0.4, kz, kw + 0.3, 0.8, kd + 0.3, dark);
      for (k = 0; k < 10; k++) { var t = k / 9; B.box(KEEP[0] + 0.25 + t * (kw - 0.5), H + 0.45, KEEP[3] - 0.2, 0.5, 0.9, 0.4, stone); B.box(KEEP[0] + 0.25 + t * (kw - 0.5), H + 0.45, KEEP[2] + 0.2, 0.5, 0.9, 0.4, stone); }
      for (k = 0; k < 8; k++) { var u = k / 7; B.box(KEEP[0] + 0.2, H + 0.45, KEEP[2] + 0.25 + u * (kd - 0.5), 0.4, 0.9, 0.5, stone); B.box(KEEP[1] - 0.2, H + 0.45, KEEP[2] + 0.25 + u * (kd - 0.5), 0.4, 0.9, 0.5, stone); }
      [[KEEP[0], KEEP[2]], [KEEP[1], KEEP[2]], [KEEP[0], KEEP[3]], [KEEP[1], KEEP[3]]].forEach(function (c) { B.cyl(c[0], H / 2 + 1, c[1], 1, 1.1, H + 2, stone, 14); B.cyl(c[0], H + 2.6, c[1], 0.05, 1.3, 2, '#4a4642', 14); });
      B.box(kx, 1.6, KEEP[3] + 0.05, 2, 3.2, 0.12, '#4a3626'); B.box(kx, 3.4, KEEP[3] + 0.06, 2.4, 0.4, 0.14, dark);
      for (k = 0; k < 3; k++) { glow.box(kx - 3 + k * 3, 7.5, KEEP[3] + 0.05, 0.4, 1.4, 0.06, '#ffc979'); glow.box(kx - 3 + k * 3, 10.5, KEEP[3] + 0.05, 0.4, 1.2, 0.06, '#ffc979'); }
      // the gatehouse behind the start: two drum towers and the shut portcullis
      [-4, 4].forEach(function (x) { B.cyl(x, 4, 18.6, 1.7, 1.8, 8, stone, 18); B.cyl(x, 8.5, 18.6, 0.05, 2, 2.4, '#4a4642', 18); });
      B.box(0, 5.4, 18.5, 6.6, 2.4, 1.2, stone);
      for (k = 0; k < 7; k++) B.box(-1.5 + k * 0.5, 2.1, 18.05, 0.08, 4.2, 0.08, '#2d2b2a'); for (k = 0; k < 6; k++) B.box(0, 0.4 + k * 0.7, 18.05, 3.4, 0.08, 0.08, '#2d2b2a');
      // battlements along the curtain walls (every other merlon, to keep the batch small)
      var tops = [[-30, -20, 'z', -20, 8], [30, -20, 'z', -20, 8], [-24, 0, 'x', -16, 16], [8, 0, 'x', -30, 30]];
      tops.forEach(function (w) { var a0 = w[3], a1 = w[4], n = Math.round((a1 - a0) / 1.6);
        for (k = 0; k <= n; k++) { var a = a0 + (a1 - a0) * k / n; if (w[2] === 'x' && w[0] === 8 && Math.abs(a) < 2) continue; if (w[2] === 'z') B.box(w[0], 3.65, a, 0.5, 0.5, 0.6, stone); else B.box(a, 3.65, w[0], 0.6, 0.5, 0.5, stone); } });
      // the well and the cart in the bailey
      B.cyl(WELL.x, 0.45, WELL.z, WELL.r, WELL.r + 0.05, 0.9, stone, 18); B.cyl(WELL.x, 0.92, WELL.z, WELL.r + 0.06, WELL.r + 0.06, 0.08, dark, 18);
      B.box(WELL.x - 0.9, 1.4, WELL.z, 0.12, 1.9, 0.12, '#5a4532'); B.box(WELL.x + 0.9, 1.4, WELL.z, 0.12, 1.9, 0.12, '#5a4532'); B.box(WELL.x, 2.3, WELL.z, 2.2, 0.12, 0.12, '#5a4532');
      var wh = new THREE.BoxGeometry(2.6, 0.1, 1.6); wh.rotateZ(0.35); B.add(wh, '#4a3a2c', WELL.x - 0.6, 2.6, WELL.z); var wh2 = new THREE.BoxGeometry(2.6, 0.1, 1.6); wh2.rotateZ(-0.35); B.add(wh2, '#3e3026', WELL.x + 0.6, 2.6, WELL.z);
      var cx = (CART[0] + CART[1]) / 2, cz = (CART[2] + CART[3]) / 2;
      B.box(cx, 0.85, cz, CART[1] - CART[0], 0.5, CART[3] - CART[2], '#8a6a46'); [-1, 1].forEach(function (sd) { var wg = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14); wg.rotateX(Math.PI / 2); B.add(wg, '#4a3626', cx, 0.55, cz + sd * 0.78); });
      B.ball(cx - 0.4, 1.25, cz, 0.35, 0.3, 0.35, '#d9772a', 10); B.ball(cx + 0.5, 1.2, cz, 0.3, 0.26, 0.3, '#e69a3a', 10);
      // the knot garden's centre: a stone urn; rose bushes along the beds with late roses; three iron arches over the path
      B.cyl(23, 0.4, -6.5, 0.5, 0.6, 0.8, stone, 14); B.cyl(23, 1.1, -6.5, 0.55, 0.3, 0.6, stone, 14); B.ball(23, 1.5, -6.5, 0.5, 0.4, 0.5, '#4d7d3a', 9);
      ROSES.forEach(function (h) { var along = (h[3] - h[2]) > (h[1] - h[0]), len = along ? h[3] - h[2] : h[1] - h[0];
        for (k = 0; k < len; k += 1.2) { var x = along ? (h[0] + h[1]) / 2 : h[0] + 0.6 + k, z = along ? h[2] + 0.6 + k : (h[2] + h[3]) / 2; if (r() < 0.6) B.ball(x + (r() - 0.5) * 0.3, 0.98, z, 0.12, 0.1, 0.12, r() < 0.5 ? '#c0283a' : '#e8a0b0', 6); } });
      ARCHES.forEach(function (a) {
        B.cyl(a[0] - 1.05, 1.2, a[1], 0.04, 0.04, 2.4, '#2d2b2a', 5); B.cyl(a[0] + 1.05, 1.2, a[1], 0.04, 0.04, 2.4, '#2d2b2a', 5);
        var tg = new THREE.TorusGeometry(1.05, 0.035, 5, 14, Math.PI); B.add(tg, '#2d2b2a', a[0], 2.4, a[1]);
        for (k = 0; k < 7; k++) { var an = k / 6 * Math.PI; B.ball(a[0] + Math.cos(an) * 1.05, 2.4 + Math.sin(an) * 1.05, a[1], 0.11, 0.11, 0.11, k % 2 ? '#4d7d3a' : '#c0283a', 6); }
      });
      // torches by the gates
      [[-2.2, 8.6], [2.2, 8.6], [-2.2, -5.4], [2.2, -5.4]].forEach(function (l) { B.box(l[0], 2, l[1], 0.1, 0.5, 0.1, '#2d2b2a'); glow.ball(l[0], 2.35, l[1], 0.12, 0.2, 0.12, '#ffb45a', 7); });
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
