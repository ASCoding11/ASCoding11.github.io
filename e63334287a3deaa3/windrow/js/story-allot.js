/* Leaf Sweep: the story "Ferry Street Allotments" (id `allot`, save `windrow:v1:allot`), the second of the four plain
   stories: harder than Hollow Farm. Town allotments crowded with bean rows, sheds, pumpkins and vegetable beds, so
   the leaves catch on far more corners, and there are fewer chutes. Five areas: Gate Plots (the start; clearing it
   opens the Bean Rows), Bean Rows, Shed Row, Pumpkin Patch and the Top Field. Built with WR.storyKit. Never reorder
   `areas` (saves are by index). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var LAWN = 0, PAVE = 1, DECK = 2, GRAVEL = 3;
  var HUT = { x0: -5, x1: 5, z0: 16.25, z1: 21.45 }, POTS = [[-1.3, 15.9], [1.3, 15.9]];
  var STORE = [6.25, 13.75, 6.25, 15.75];   // the society's store between the Gate Plots and Shed Row (outside every area)
  var CANES = [-2, 2, 6, 10].map(function (x) { return [x - 0.2, x + 0.2, -5, 3]; });
  var SHEDS = [[25.25, 27.75, -7.75, -4.2], [25.25, 27.75, -0.8, 2.6], [25.25, 27.75, 5.6, 9], [25.25, 27.75, 12.2, 15.75]];
  var SHED_COL = ['#5a7d8c', '#8c5a4a', '#6b8a52', '#b08a3a'];
  var HEAPS = [[-19.75, -17.4, 2, 8]];
  var PUMPKINS = [[-15, 10, 0.5], [-12.5, 12.5, 0.45], [-10, 9.5, 0.4], [-14, 5, 0.42], [-9.5, 3, 0.5], [-16, -3, 0.45], [-11, -5, 0.4], [-13.5, 0, 0.36]];
  var BEDS = [];
  [-16, -10, -4, 2, 8, 14].forEach(function (x) { BEDS.push([x - 0.8, x + 0.8, -19.5, -15.5]); BEDS.push([x - 0.8, x + 0.8, -12.8, -9.2]); });
  var GLASS = [21.5, 27.75, -21.75, -15.5], BUTTS = [[19.5, -12.5], [-18.5, -12.5]];

  WR.PLANS.allot = WR.storyKit.plan({
    name: 'Ferry Street Allotments',
    premise: 'Town allotments crowded with bean rows, sheds and beds: more corners for leaves to catch on and fewer chutes.',
    intro: 'Every plot on Ferry Street is under leaves. Clear the allotments, row by row.',
    card: { color: '#4f6b3a' },
    grid: { x0: -21, z0: -23, w: 200, h: 160 },
    areas: [
      { id: 'gate', name: 'Gate Plots', x0: -6, x1: 6, z0: 6, z1: 16, ground: LAWN, leaves: 380, units: 180, cost: 0, need: null, bonus: 50, dense: 1.3, open: 1, opens: 1,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint', rewardTouch: 'Tap Run to sprint', pal: ['#d9a23a', '#cf7a2a', '#b8552a', '#e6c04e', '#9a5a2a'] },
      { id: 'beans', name: 'Bean Rows', x0: -6, x1: 14, z0: -8, z1: 6, ground: GRAVEL, leaves: 800, units: 520, cost: 0, need: null, bonus: 130,
        reward: 'crouch', rewardName: 'Knee pads', rewardText: 'Hold C to kneel: hands gather twice as fast', rewardTouch: 'Tap Kneel: hands gather twice as fast', pal: ['#b9c248', '#d4b13a', '#a89a3c', '#e6c84a', '#8f8a34'] },
      { id: 'sheds', name: 'Shed Row', x0: 14, x1: 28, z0: -8, z1: 16, ground: PAVE, leaves: 950, units: 850, cost: 250, need: [1, 0.5], bonus: 200,
        reward: 'spring', rewardName: 'Spring heels', rewardText: 'Jump half as high again', pal: ['#c8452a', '#d96a2b', '#b5301f', '#e08a32', '#9c3a22'] },
      { id: 'pumpkins', name: 'Pumpkin Patch', x0: -20, x1: -6, z0: -8, z1: 16, ground: LAWN, leaves: 950, units: 1000, cost: 500, need: [1, 0.5], bonus: 250,
        reward: 'magnet', rewardName: 'Draught grates', rewardText: 'Chutes pull in leaves from farther away', pal: ['#e08a32', '#d9772a', '#c25a2e', '#e6a84a', '#a8402c'] },
      { id: 'top', name: 'Top Field', x0: -20, x1: 28, z0: -22, z1: -8, ground: LAWN, leaves: 2000, units: 2400, cost: 1000, need: [3, 0.5], bonus: 600,
        reward: 'allotDone', rewardName: 'Best-kept plot', rewardText: 'Ferry Street Allotments are clear', pal: ['#8e2f3a', '#a8402c', '#6f2a3a', '#c25a2e', '#7a3a24'] }
    ],
    reveal: 1,
    gates: [
      { area: 1, axis: 'x', x: 0, z: 6 },
      { area: 2, axis: 'z', x: 14, z: -1, from: 1 },
      { area: 3, axis: 'z', x: -6, z: -1, from: 1 },
      { area: 4, axis: 'x', x: -13, z: -8, from: 3 }
    ],
    wallList: [
      ['x', -22, -20.25, 28.25], ['z', -20, -22, 16], ['z', 28, -22, 16], ['x', 16, -20.25, -6], ['x', 16, 6, 28.25],
      ['x', -8, -20, 28, [-13]], ['x', 6, -6, 14, [0]], ['z', -6, -8, 16, [-1]], ['z', 14, -8, 16, [-1]], ['z', 6, 6, 16]
    ],
    bins: [{ area: 0, x: 5.05, z: 6.95 }, { area: 1, x: 13.05, z: 5.05 }, { area: 1, x: -5.05, z: -7.05 }, { area: 2, x: 15.05, z: 15.05 }, { area: 2, x: 15.05, z: -7.05 },
      { area: 3, x: -19.05, z: 15.05 }, { area: 3, x: -7.05, z: -7.05 }, { area: 4, x: -19.05, z: -21.05 }, { area: 4, x: 27.05, z: -8.95 }, { area: 4, x: 4.5, z: -21.05 }],
    chutes: [{ area: 1, x: 4, z: 4.5 }, { area: 2, x: 20, z: 4 }, { area: 3, x: -13, z: 6 }, { area: 4, x: -7, z: -14 }, { area: 4, x: 17, z: -14 }],
    trees: [[-3.6, 9, 0.7, true], [19.5, -4.5, 0.85], [19.5, 12, 0.8], [-16, 13, 0.9], [-9.5, -4, 0.8], [-1, -14, 0.75], [11, -14.4, 0.8]],
    benches: [[3.6, 14.9, 0], [16, 6, 1]],
    canopy: ['#d9a13a', '#c8502a', '#e2b53c', '#b83e25', '#cf6f2a', '#a9ad3d', '#d98a2b'],
    overlays: [{ ground: GRAVEL, rects: [[-0.9, 0.9, 6, 16]], y: 0.012 }, { ground: LAWN, rects: [[15.5, 23.5, -7.75, 15.75]], y: 0.012 }],
    gateGround: GRAVEL,
    spawn: { x: 0, z: 14.4, yaw: 0 },
    solids: function (G) {
      CANES.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      SHEDS.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      HEAPS.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      BEDS.forEach(function (b) { G.both(b[0], b[1], b[2], b[3]); });
      G.both(GLASS[0], GLASS[1], GLASS[2], GLASS[3]);
      PUMPKINS.forEach(function (q) { G.bothDisc(q[0], q[1], q[2]); });
      BUTTS.forEach(function (q) { G.bothDisc(q[0], q[1], 0.45); });
      POTS.forEach(function (q) { G.bothDisc(q[0], q[1], 0.3); });
    },
    // a soft grey-gold noon under high cloud
    look: {
      exposure: 1.04,
      sun: { pos: [-20, 40, 30], at: [4, 0, -3], color: '#fff2da', intensity: 0.9, shadow: 36 },
      hemi: { sky: '#cdd8e2', ground: '#8f8466', intensity: 0.72 },
      fog: { color: '#e4e0d4', near: 40, far: 200 },
      far: '#7a8f52',
      sky: { stops: [[0, '#6f8fb0'], [0.3, '#9db4c9'], [0.45, '#cfd9df'], [0.49, '#e9e9e2'], [0.5, '#ece3cc'], [1, '#ddd2b6']], clouds: 16, cloud: 'rgba(250,250,248,.42)' }
    },
    titleCam: { x: 0, y: 4.2, z: 11.6, sx: 1.4, sz: 0.7, at: [0, 1.1, 19], speed: 0.00004 },
    ring: { x: 4, z: -3, rx: 48, rz: 40, n: 34, hill: ['#8a8a62', '#7d8a56'], skip: function (x, z) { return Math.abs(x) < 9 && z > 15 && z < 30; } },
    mapDraw: function (g, X, Z, s) {
      function R(b, c) { g.fillStyle = c; g.fillRect(X(b[0]), Z(b[2]), (b[1] - b[0]) * s, (b[3] - b[2]) * s); }
      R([HUT.x0, HUT.x1, HUT.z0, HUT.z1], '#6b8a52'); R(STORE, '#8c6a4a');
      SHEDS.forEach(function (b, i) { R(b, SHED_COL[i]); }); BEDS.forEach(function (b) { R(b, '#6b4a2e'); }); CANES.forEach(function (b) { R(b, '#4d7d3a'); });
      R(GLASS, 'rgba(207,233,238,.9)'); g.fillStyle = '#d9772a'; PUMPKINS.forEach(function (q) { g.beginPath(); g.arc(X(q[0]), Z(q[1]), q[2] * s, 0, 7); g.fill(); });
    },
    draw: function (ctx) {
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(23), k;
      ctx.house(B, glow, HUT, POTS, { wall: '#dfe6d6', trim: '#f4f4ee', roof: '#4e5f46', roof2: '#43523c', door: '#a8402c' });
      // the society's store: a long timber building with a felt roof and a lit window to the Gate Plots
      var sx = (STORE[0] + STORE[1]) / 2, sz = (STORE[2] + STORE[3]) / 2;
      B.box(sx, 1.4, sz, STORE[1] - STORE[0], 2.8, STORE[3] - STORE[2], '#7b6650'); B.box(sx, 2.95, sz, STORE[1] - STORE[0] + 0.5, 0.25, STORE[3] - STORE[2] + 0.5, '#383634');
      glow.box(STORE[0] - 0.03, 1.6, sz, 0.05, 0.9, 1.6, '#ffd88c');
      // bean rows: pairs of canes leaning together, tied at the top, with the last of the runner beans
      CANES.forEach(function (c) {
        var cx = (c[0] + c[1]) / 2;
        for (var z = c[2] + 0.3; z < c[3]; z += 0.55) {
          var g1 = new THREE.CylinderGeometry(0.02, 0.025, 2.2, 4); g1.rotateZ(-0.1); B.add(g1, '#a08a5c', cx - 0.12, 1.08, z);
          var g2 = new THREE.CylinderGeometry(0.02, 0.025, 2.2, 4); g2.rotateZ(0.1); B.add(g2, '#a08a5c', cx + 0.12, 1.08, z);
          for (var q = 0; q < 3; q++) B.ball(cx + (r() - 0.5) * 0.3, 0.4 + q * 0.55 + r() * 0.3, z, 0.13, 0.17, 0.13, r() < 0.5 ? '#5e7f3d' : '#7f8f3a', 5);
        }
        B.box(cx, 2.12, (c[2] + c[3]) / 2, 0.04, 0.04, c[3] - c[2], '#a08a5c');
      });
      // sheds: painted boards, a sloping roof, a door and a small window
      SHEDS.forEach(function (b, i) {
        var cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
        B.box(cx, 1.1, cz, w, 2.2, d, SHED_COL[i]); var rf = new THREE.BoxGeometry(w + 0.5, 0.1, d + 0.4); rf.rotateZ(-0.18); B.add(rf, '#3a3836', cx, 2.42, cz);
        B.box(b[0] - 0.03, 0.95, cz - d * 0.18, 0.06, 1.9, 0.85, '#4a3a2c'); glow.box(b[0] - 0.03, 1.4, cz + d * 0.24, 0.05, 0.5, 0.7, '#e6eef0');
        B.cyl(b[0] - 0.55, 0.35, b[3] - 0.45, 0.32, 0.28, 0.7, '#3d4a52', 10);
      });
      // compost heap bays, pumpkins on their vines, the water butts
      HEAPS.forEach(function (h) { var cx = (h[0] + h[1]) / 2, cz = (h[2] + h[3]) / 2; B.box(cx, 0.55, cz, h[1] - h[0], 1.1, h[3] - h[2], '#6e5236'); B.blob(cx, 1.05, cz, 1.1, '#4a3526', 0.4, 5); B.box(cx, 0.55, cz, h[1] - h[0] + 0.05, 1.1, 0.08, '#8a6a46'); });
      PUMPKINS.forEach(function (q, i) { B.ball(q[0], q[2] * 0.75, q[1], q[2], q[2] * 0.75, q[2], i % 3 ? '#d9772a' : '#e69a3a', 12); B.cyl(q[0], q[2] * 1.5 + 0.06, q[1], 0.04, 0.05, 0.16, '#5a6a32', 5); B.ball(q[0] + q[2] + 0.2, 0.08, q[1] + 0.1, 0.35, 0.06, 0.25, '#5e7f3d', 6); });
      BUTTS.forEach(function (q) { B.cyl(q[0], 0.5, q[1], 0.42, 0.42, 1, '#2f4a3a', 14); B.cyl(q[0], 1.02, q[1], 0.45, 0.45, 0.05, '#25382d', 14); });
      // the Top Field's beds: boards and soil, with leeks, cabbages or bare earth
      BEDS.forEach(function (b, bi) {
        var cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
        B.box(cx, 0.18, cz, w, 0.36, d, '#7d5a3a'); B.box(cx, 0.37, cz, w - 0.14, 0.03, d - 0.14, '#4a3626');
        if (bi % 3 === 2) return;
        for (k = 0; k < 5; k++) { var pz = b[2] + 0.5 + k * (d - 1) / 4; if (bi % 3) B.cyl(cx, 0.62, pz, 0.05, 0.06, 0.5, '#7fa05a', 5); else B.ball(cx, 0.5, pz, 0.24, 0.17, 0.24, '#4d7d3a', 8); }
      });
      // a greenhouse in the corner of the Top Field
      var gx = (GLASS[0] + GLASS[1]) / 2, gz = (GLASS[2] + GLASS[3]) / 2, gw = GLASS[1] - GLASS[0], gd = GLASS[3] - GLASS[2], glassB = new ctx.Builder();
      B.box(gx, 0.25, gz, gw, 0.5, gd, '#9a6a4a');
      for (k = 0; k < 4; k++) { var zz = GLASS[2] + k * gd / 3; B.box(GLASS[0] + 0.06, 1.3, zz, 0.1, 1.6, 0.1, '#f1efe6'); B.box(GLASS[1] - 0.06, 1.3, zz, 0.1, 1.6, 0.1, '#f1efe6'); }
      B.box(gx, 2.9, gz, 0.12, 0.12, gd, '#f1efe6'); glassB.box(gx, 1.3, gz, gw - 0.1, 1.6, gd - 0.1, '#cfe9ee'); glassB.box(gx, 2.4, gz, gw - 0.6, 0.9, gd - 0.1, '#cfe9ee');
      for (k = 0; k < 6; k++) B.ball(GLASS[0] + 0.9 + r() * (gw - 1.8), 0.8 + r() * 0.4, GLASS[2] + 0.9 + r() * (gd - 1.8), 0.45, 0.55, 0.45, k % 2 ? '#3f7d3a' : '#5a9a45', 8);
      ctx.scene.add(glassB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.26, depthWrite: false })));
    }
  });

  if (window.BackRoomLang) BackRoomLang.add({
    'Ferry Street Allotments': 'Huertos de la calle Ferry',
    'Town allotments crowded with bean rows, sheds and beds: more corners for leaves to catch on and fewer chutes.': 'Huertos de la ciudad llenos de hileras de frijoles, casetas y canteros: más rincones donde se atoran las hojas y menos rejillas.',
    'Every plot on Ferry Street is under leaves. Clear the allotments, row by row.': 'Todas las parcelas de la calle Ferry están bajo las hojas. Limpia los huertos, hilera por hilera.',
    'Gate Plots': 'Parcelas de la entrada', 'Bean Rows': 'Hileras de frijoles', 'Shed Row': 'Fila de casetas', 'Pumpkin Patch': 'Campo de calabazas', 'Top Field': 'Campo de arriba',
    'Best-kept plot': 'La parcela mejor cuidada', 'Ferry Street Allotments are clear': 'Los huertos de la calle Ferry están limpios'
  });
})();
