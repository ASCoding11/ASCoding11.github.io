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
      var B = ctx.B, glow = ctx.glow, r = ctx.rng(23), tone = ctx.tone, fine = WR.fine, k;
      ctx.house(B, glow, HUT, POTS, { wall: '#dfe6d6', trim: '#f4f4ee', roof: '#4e5f46', roof2: '#43523c', door: '#a8402c' });
      // the society's store: a long timber building with a felt roof and lit windows high up on the Gate Plots' side
      var sf = ctx.shed(B, STORE[0] + 0.05, STORE[1] - 0.05, STORE[2], STORE[3], { h: 3.4, rise: 1.15, axis: 'z', color: '#7b6650', roof: '#46494a', over: 0.2 })[3];
      [1.6, 4.1, 6.6].forEach(function (u) { sf.pane(u, 2.92, 1.2, 0.34, 0.035, u * 0.13, 0.9, 0); B.as('paint'); [[-0.06, -0.06, 0, 0.40], [1.2, -0.06, 1.26, 0.40], [0, 0.34, 1.2, 0.40], [0, -0.06, 1.2, 0], [0.585, 0, 0.615, 0.34]].forEach(function (q) { sf.box(u + q[0], 2.92 + q[1], u + q[2], 2.92 + q[3], 0.01, 0.07, '#efeade'); }); B.as(); });
      // bean rows: pairs of canes leaning together, tied at the top, with the last of the runner beans climbing them
      var vine = ['#5e7f3d', '#7f8f3a', '#6d8a40', '#9a9440', '#a8803a'].map(ctx.col);
      CANES.forEach(function (c) {
        var cx = (c[0] + c[1]) / 2, z, q; B.as('timber'); for (z = c[2] + 0.3; z < c[3]; z += 0.55) { [-1, 1].forEach(function (s) { B.rod(cx + s * 0.23, 0, z, cx - s * 0.05, 2.34, z + 0.02 * s, 0.014, 0.010, '#b39a66', 6); }); B.as('cloth').ball(cx, 2.13, z, 0.035, 0.03, 0.035, '#c9b98e', 6).as('timber'); } B.rod(cx, 2.17, c[2] + 0.1, cx, 2.17, c[3] - 0.1, 0.014, 0.014, '#b39a66', 6).as();
        if (!B.leaf) return; for (z = c[2] + 0.3; z < c[3]; z += 0.55) { var top = 1.2 + r() * 0.95, n = fine ? 34 : 9; for (k = 0; k < n; k++) { var t = Math.pow(r(), 0.8), y = t * top, s = r() < 0.5 ? 1 : -1, px = cx + s * (0.22 * (1 - y / 2.3)) + (r() - 0.5) * 0.12; B.leaf.card(px, y, z + (r() - 0.5) * 0.5, s, 0.4, (r() - 0.5), (fine ? 0.20 : 0.36) * (0.8 + 0.5 * r()), tone(vine[(r() * 5) | 0], 0.6 + 0.6 * r()), r() < 0.75 ? 'ivy' : 'broad', r, false, 0.9); }
          if (fine) { B.as('paint'); for (q = 0; q < 3; q++) if (r() < 0.6) { var bx = cx + (r() - 0.5) * 0.3, by = 0.6 + r() * 1.1, bz = z + (r() - 0.5) * 0.4; B.rod(bx, by, bz, bx + 0.015, by - 0.17 - r() * 0.08, bz + 0.02, 0.012, 0.006, r() < 0.7 ? '#7c9a4a' : '#c2a868', 5); } B.as(); } }
      });
      // sheds, each with its own colour and a water butt
      SHEDS.forEach(function (b, i) { var d = b[3] - b[2]; ctx.shed(B, b[0] + 0.04, b[1] - 0.02, b[2] + 0.03, b[3] - 0.03, { h: 2.05, rise: 0.55, axis: 'x', color: SHED_COL[i], roof: ['#565b60', '#6b5148', '#4e5650', '#57524a'][i], side: 3, door: d * 0.32, win: d * 0.76, doorColor: tone(SHED_COL[i], 0.72), over: 0.16 }); ctx.barrel(B, b[0] - 0.55, b[3] - 0.45, 0.31, 0.78, i % 2 ? '#8a6440' : '#3d4a52', i % 2 === 0); });
      // three compost bays with their heaps
      HEAPS.forEach(function (h) { B.as('timber'); for (k = 0; k <= 3; k++) { var z = h[2] + 0.05 + (h[3] - h[2] - 0.1) * k / 3; for (var q = 0; q < 6; q++) B.bar(h[0], 0.04 + q * 0.18, z - 0.025, h[1] - (q > 3 ? 0.25 : 0), 0.18 + q * 0.18, z + 0.025, tone('#7d5d3e', 0.75 + 0.45 * r())); B.bar(h[1] - 0.12, 0, z - 0.06, h[1], 0.95, z + 0.06, '#6e5236').bar(h[0], 0, z - 0.06, h[0] + 0.12, 1.2, z + 0.06, '#6e5236'); if (k < 3) for (q = 0; q < 6; q++) B.bar(h[0], 0.04 + q * 0.18, z, h[0] + 0.04, 0.18 + q * 0.18, z + (h[3] - h[2]) / 3, tone('#7d5d3e', 0.75 + 0.45 * r())); if (k < 3) for (q = 0; q < 3; q++) B.bar(h[1] - 0.06, 0.04 + q * 0.18, z, h[1] - 0.02, 0.18 + q * 0.18, z + (h[3] - h[2]) / 3, tone('#8a6a46', 0.75 + 0.45 * r())); }
        [0.92, 0.6, 0.78].forEach(function (y, i) { var cx = (h[0] + h[1]) / 2, cz = h[2] + (h[3] - h[2]) * (i + 0.5) / 3, L = (h[3] - h[2]) / 6 - 0.06; B.as('soil').ball(cx, 0.1, cz, 1.1, y, L * 1.05, ['#4a3526', '#5b4632', '#3f2e20'][i], 14).as(); if (B.leaf) B.leaf.clump(cx, 0.1, cz, 1.1, y, L, fine ? 90 : 24, fine ? 0.26 : 0.5, [['#8a5a2a', '#a8763a', '#6f4a26', '#b88a3c'], ['#6d7a3a', '#8a8a3c', '#7a5a2e', '#55602c'], ['#5a4026', '#7a5630', '#8a6a3a', '#4a3422']][i].map(ctx.col), i === 1 ? 'grass' : 'broad', r); }); });
      // pumpkins on their vines
      PUMPKINS.forEach(function (q, i) { ctx.pumpkin(B, q[0], 0, q[1], q[2] * 0.98, i % 3 ? '#d9772a' : '#e69a3a', i + 2); if (!B.leaf) return; var a0 = r() * 6.28, px = q[0], pz = q[1], P = [[px, 0.05, pz]]; for (k = 1; k < 9; k++) { a0 += (r() - 0.5) * 1.1; px += Math.cos(a0) * 0.27; pz += Math.sin(a0) * 0.27; P.push([px, 0.05 + 0.03 * (k % 2), pz]); if (r() < 0.9) { var h = 0.14 + r() * 0.16; B.leaf.card(px, h, pz, (r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7, 0.34 + r() * 0.2, tone('#6b8a40', 0.7 + 0.6 * r(), '#a89a44', r() * 0.6), 'petal', r, false, 0.35); } } B.as('paint').pipe(P, 0.014, '#7c8f48', 5).as(); });
      BUTTS.forEach(function (q) { ctx.barrel(B, q[0], q[1], 0.40, 1.0, '#2f4a3a', true); });
      // the Top Field's beds: leeks, cabbages or bare earth
      var greens = ['#4d7d3a', '#5f8f4a', '#6d8f6a'];
      BEDS.forEach(function (b, bi) { ctx.bed(B, b, 0.36, bi % 3 === 2 ? 0 : bi % 3 ? 11 : 5, function (x, z, i, y, q) { (bi % 3 ? [-0.45, 0, 0.45] : [-0.36, 0.36]).forEach(function (dx) { if (bi % 3) ctx.leek(B, x + dx, y - 0.02, z + (q() - 0.5) * 0.06, 0.5 + q() * 0.16, q); else ctx.cabbage(B, x + dx, y - 0.02, z + (q() - 0.5) * 0.1, 0.22 + q() * 0.07, greens[(bi / 3 + i) % 3 | 0], q); }); }); });
      var panes = new ctx.Builder(); ctx.glasshouse(B, panes, GLASS[0], GLASS[1], GLASS[2], GLASS[3], { foot: 0.5, h: 2.1, rise: 0.95, seed: 61 }); ctx.scene.add(panes.mesh(ctx.surf.glass()));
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
