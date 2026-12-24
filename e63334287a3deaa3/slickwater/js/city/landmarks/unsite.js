/*
 * The United Nations' edge: the black fence on its granite wall all along First Avenue, three gates for cars and one for visitors, the row of steel posts
 * at the curb. A "park" (parks.js) without ground of its own, like Rockefeller Plaza (plaza.js): that gives railings that thin out with the distance. The
 * buildings are midtown.js. What a gate has comes from open street photos of 2024 (looked at, not copied) and is our own drawing.
 * Every gate keeps people out, but not everybody: its arm can be jumped, and a car that comes fast enough (FAST) breaks it.
 */
(function () {
  'use strict';
  var K = RP.Parks, L = RP.Landmarks, PI = Math.PI, Y = 0.15, B = [1660, -224, 1780, 224], FAST = 8.5; if (!K || !L) return; var S0 = L.style;
  S0('unBlk', { kind: 0, tex: 'stucco', wall: '#17191a', rough: 0.45, grit: 0.15, jw: 0, jh: 0 }); S0('unYel', { wall: '#d9a514', rough: 0.55 }, 'unBlk'); S0('unWhite', { wall: '#d9dad6', rough: 0.5, grit: 0.3 }, 'unBlk'); S0('unEave', { wall: '#7d8688', rough: 0.5 }, 'unBlk');
  S0('unPier', { kind: 0, tex: 'stone', wall: '#8b8d8c', rough: 0.7, jw: 0, jh: 0.75, grit: 0.4 }); S0('unPlinth', { wall: '#a19d94', jw: 1.6, jh: 0 }, 'unPier'); S0('unTent', { wall: '#e4e2da', rough: 0.8 }, 'unBlk'); S0('unPane', { kind: 1, tex: 'stucco', bay: 0.9, fh: 1.5, w: 0.84, h: 1.44, sill: 0.03, n: 1, dep: 0.04, wall: '#4a5450', mu: '#4a5450', gl: '#3f5f56', f0: 0.12, bl: 0, lit: 1.4, jw: 0, jh: 0 });

  // the fence, from point to point; and the gates: [x of the line, z from, z to, [[what, metres], ..] from the north]
  var FENCE = [[1775, -222, 1681.4, -222, 1681.4, -160.4], [1681.4, -144.6, 1681.4, -14.2, 1674, -13.2], [1674, -3.6, 1669.8, 5, 1669.6, 118, 1671.4, 137.4], [1671.8, 154.4, 1672.3, 184.2], [1672.3, 193.2, 1672.3, 213, 1675.2, 213], [1740.7, 199, 1762.8, 199]];
  var GATE = [{ x: 1681.4, z0: -160.4, z1: -144.6, lay: [['wedge', 5.4], ['isle', 1.8], ['arm', 5], ['booth', 3.6]] }, { x: 1674, z0: -13.2, z1: -3.6, lay: [['arm', 4.4], ['isle', 0.8], ['wedge', 4.4]] }, { x: 1671.6, z0: 137.4, z1: 154.4, lay: [['wedge', 5.4], ['booth', 4.2], ['arm', 5.2], ['leaf', 2.2]] }];
  GATE.forEach(function (g) { var z = g.z0; g.lay = g.lay.map(function (q) { var a = z; z += q[1]; return [q[0], a, z]; }); });
  function curb(z) {   // where the steel posts stand: beyond the lamps and boxes at the curb
    var P = z < -83 ? [[-218, 1678.3], [-84, 1678.4]] : z < -14 ? [[-70, 1666.6], [-20, 1666.6]] : [[6, 1662.9], [150, 1662.9], [164, 1663.9], [184, 1664.8], [200, 1666.2], [220, 1667.4]], i; if (z < P[0][0] || z > P[P.length - 1][0]) return null;
    for (i = 1; i < P.length; i++) if (z <= P[i][0]) { var t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; }
  }
  var POSTS = [], z; for (z = -217; z < 220; z += 1.75) { var x = curb(z); if (x == null || GATE.some(function (g) { return z > g.z0 - 0.6 && z < g.z1 + 0.6; }) || z > 170 && z < 177) continue; POSTS.push([x, z]); }

  // a post of brushed steel, for the pool
  var models = K.models; K.models = function () { return models().concat([function () { var X = RP.Furniture.geo, k = RP.R.qname === 'low' ? 0.6 : 1; RP.Pool.model('unpost', { levels: X.lv(3, function (g, l) { RP.Shape.lathe(g, 0, 0, l ? [[0.15, 0], [0.15, 0.96], [0.001, 1.0]] : [[0.15, 0], [0.15, 0.93], [0.14, 0.97], [0.1, 0.995], [0.001, 1.0]], [16, 8, 5][l], [0.55, 0.56, 0.57], 'steel'); }), lines: [12 * k, 40 * k, 170 * k], rad: 0.6, cy: 0.5, cast: RP.R.qname === 'low' ? -1 : 1 }); }]); };

  function box(k, x, z, w, d, y0, y1, s) { k.box(x, z, w, d, y0, y1, s, { plain: true, top: s }); }
  function pier(k, x, z) { box(k, x, z, 0.95, 0.95, 0, 3.05, 'unPier'); box(k, x, z, 1.1, 1.1, 3.05, 3.25, 'unPier'); k.solid(x, z, 0.5, 0.5, 0, 3.25); }
  // stripes that lean, on a face in the kit's own frame (x along, y up, at depth z)
  function stripes(k, x0, x1, y0, y1, z, n) { for (var i = 0, w = (x1 - x0) / n, s = (y1 - y0) * 0.6; i < n; i++) { var a = x0 + i * w, b = a + w, A = Math.min(x1, a + s), C = Math.min(x1, b + s); k.quad([a, y0, z], [b, y0, z], [C, y1, z], [A, y1, z], i % 2 ? 'unBlk' : 'unYel'); if (!i) k.quad([x0, y0, z - 0.004], [x0 + s, y0, z - 0.004], [x0 + s, y1, z - 0.004], [x0, y1, z - 0.004], 'unBlk'); } }
  function camera(k, x, y, z) { k.box(x, z, 0.08, 0.08, y - 0.18, y, 'unWhite', { plain: true }); k.lathe(x, z, [[0, y - 0.42], [0.1, y - 0.38], [0.13, y - 0.28], [0.13, y - 0.18], [0, y - 0.17]], 8, 'unWhite'); }
  var MAKE = {
    // a plate of steel raised out of the road, its high edge to the street, on chains
    wedge: function (k, g, a, b) { var w = (b - a) / 2 - 0.35, h = 0.98; k.at(g.x + 1.2, (a + b) / 2, -PI / 2); k.quad([-w, 0, 0], [w, 0, 0], [w, h - 0.36, 0], [-w, h - 0.36, 0], 'unBlk'); stripes(k, -w, w, h - 0.36, h, 0.02, 11); k.quad([-w, h, 0.02], [w, h, 0.02], [w, Y + 0.03, -2.2], [-w, Y + 0.03, -2.2], 'unEave'); k.poly([[-w, 0, 0], [-w, h, 0], [-w, 0, -2.2]], 'unBlk', { n: [-1, 0, 0] }); k.poly([[w, 0, 0], [w, h, 0], [w, 0, -2.2]], 'unBlk', { n: [1, 0, 0] });
      for (var i = -2; i < 3; i++) k.tube([[i * w * 0.42, h - 0.36, 0.05], [i * w * 0.42 + 0.03, 0.42, 0.12], [i * w * 0.42, Y, 0.04]], 0.022, 4, 'unEave'); k.at(); k.solid(g.x + 1.7, (a + b) / 2, 0.55, w, 0, h); },
    // between two lanes: a white cabinet, posts in stripes
    isle: function (k, g, a, b) { var m = (a + b) / 2, w = b - a; box(k, g.x + 1.6, m, 4.2, w, 0, Y + 0.15, 'unPlinth'); if (w > 1.2) { box(k, g.x + 2.6, m, 1.1, 0.7, Y, 1.55, 'unWhite'); k.solid(g.x + 2.6, m, 0.55, 0.35, 0, 1.55); } k.solid(g.x + 0.7, m, 0.12, w / 2, 0, 1.15); [a + 0.14, b - 0.14].forEach(function (q) { for (var i = 0; i < 6; i++) box(k, g.x - 0.2, q, 0.16, 0.16, i * 0.225, i * 0.225 + 0.225, i % 2 ? 'unBlk' : 'unYel'); k.solid(g.x - 0.2, q, 0.1, 0.1, 0, 1.35); }); box(k, g.x + 0.7, m, 0.24, w, Y, 1.15, 'unWhite'); },
    // the guard's booth: white, dark green panes, a flat roof that stands out, cameras under it
    booth: function (k, g, a, b) { var m = (a + b) / 2, w = (b - a) / 2 - 0.1, d = 1.7, x = g.x + 0.7; box(k, x, m, d * 2, w * 2, 0, 1.2, 'unPlinth'); k.box(x, m, d * 2 - 0.1, w * 2 - 0.1, 1.2, 2.5, 'unPane', { fl: 1 }); [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { box(k, x + i * (d - 0.12), m + j * (w - 0.12), 0.26, 0.26, 1.2, 2.5, 'unWhite'); }); }); box(k, x, m, d * 2, w * 2, 2.5, 2.8, 'unWhite'); k.box(x, m, d * 2 + 1.5, w * 2 + 1.2, 2.8, 3.1, 'unEave', { plain: true, top: 'unEave', under: true }); box(k, x + 0.4, m, 1.1, 0.8, 3.1, 3.75, 'unWhite'); camera(k, x - d - 0.4, 2.8, m - w * 0.7); camera(k, x - d - 0.4, 2.8, m + w * 0.7); k.solid(x, m, d, w, 0, 3.1); },
    arm: function (k, g, a, b) { [a + 0.2, b - 0.2].forEach(function (q, i) { box(k, g.x, q, 0.34, 0.34, 0, i ? 0.88 : 1.3, 'unWhite'); k.solid(g.x, q, 0.17, 0.17, 0, i ? 1 : 1.3); });  },
    leaf: function () {}
  };
  function visitors(k) {   // the visitors' way in beside the library: a tent over the gate, behind it the white house where they are searched
    pier(k, 1672.3, 184.7); pier(k, 1672.3, 192.7); k.box(1683.5, 189.8, 15.6, 11, 0, 4.1, 'unWhite', { plain: true, top: 'gravel' }); k.solid(1683.5, 189.8, 7.8, 5.5, 0, 4.1); k.at(1675.68, 188.7, -PI / 2); k.wall(-2.6, 0, 2.6, 0, 0.2, 3.1, 'unPane', { n: 6, fl: 2 }); k.at();
    var T = [[1671.6, 184.4], [1671.6, 193], [1676.4, 193], [1676.4, 184.4]], top = [1674, 5.3, 188.7]; T.forEach(function (a, i) { var b = T[(i + 1) % 4]; k.poly([[a[0], 3.6, a[1]], [b[0], 3.6, b[1]], top], 'unTent', { up: true }); k.poly([[b[0], 3.6, b[1]], [a[0], 3.6, a[1]], top], 'unTent'); k.quad([a[0], 3.25, a[1]], [b[0], 3.25, b[1]], [b[0], 3.6, b[1]], [a[0], 3.6, a[1]], 'unTent'); k.quad([b[0], 3.25, b[1]], [a[0], 3.25, a[1]], [a[0], 3.6, a[1]], [b[0], 3.6, b[1]], 'unTent'); if (a[0] > 1674) { box(k, a[0] - 0.1, a[1] + (i > 2 ? 0.1 : -0.1), 0.12, 0.12, 0, 3.4, 'unWhite'); } });
    [186.6, 188.9, 191].forEach(function (z) { box(k, 1669.6, z, 0.7, 1.1, Y, 0.85, 'unYel'); k.solid(1669.6, z, 0.35, 0.55, 0, 0.85); });
  }

  // ---- the arms: a pole in yellow and black. Whoever is quick enough in a car goes through
  var ARMS = [], mat = null;
  GATE.forEach(function (g) { g.lay.forEach(function (q) { if (q[0] === 'arm') ARMS.push({ x: g.x, z: (q[1] + q[2]) / 2, l: (q[2] - q[1]) / 2 - 0.3, box: null, mesh: null, fly: null }); }); });
  function material() {
    if (mat) return mat; var c = document.createElement('canvas'), g = c.getContext('2d'), i; c.width = 256; c.height = 16; g.fillStyle = '#d9a514'; g.fillRect(0, 0, 256, 16); g.fillStyle = '#17191a'; for (i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 16); g.lineTo(i * 32 + 16, 16); g.lineTo(i * 32 + 26, 0); g.lineTo(i * 32 + 10, 0); g.fill(); }
    var t = new THREE.CanvasTexture(c); t.colorSpace = 'srgb'; return mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  }
  function shut(a) { a.fly = null; a.box = RP.W.addBox({ x: a.x, z: a.z, hx: 0.07, hz: a.l, y0: 0.8, y1: 1.08, yaw: 0, mat: 'metal', kind: 'street', see: true }); if (!a.mesh) { a.mesh = new THREE.Mesh(new THREE.BoxGeometry(a.l * 2, 0.14, 0.09), material()); a.mesh.castShadow = true; RP.R.scene.add(a.mesh); } a.mesh.position.set(a.x, 0.98, a.z); a.mesh.rotation.set(0, PI / 2, 0); a.mesh.visible = true; }
  function open(a) { if (a.box) { RP.W.drop(a.box); a.box = null; } if (a.mesh) { RP.R.scene.remove(a.mesh); a.mesh.geometry.dispose(); a.mesh = null; } a.fly = null; }
  function snap(a, v) { RP.W.drop(a.box); a.box = null; a.fly = { x: v.vx * 0.7, y: 3.4, z: v.vz * 0.7 + 0.6, w: 5, t: 0 }; if (RP.Sound && RP.Sound.at) try { RP.Sound.at('clang', a.x, 1, a.z); } catch (e) {} }
  function arms(p, t, dt) {
    dt = Math.min(0.05, dt || 0); var list = RP.Vehicles ? RP.Vehicles.list : [], i, v, d;
    ARMS.forEach(function (a) {
      if (a.box) for (i = 0; i < list.length; i++) { v = list[i]; if (!v.pos || Math.abs(v.pos.z - a.z) > a.l + 1.5) continue; d = a.x - v.pos.x; if (Math.abs(v.vx || 0) > FAST && d * v.vx > 0 && Math.abs(d) < 3 + Math.abs(v.vx) * 0.06) { snap(a, v); break; } }
      var f = a.fly, m = a.mesh; if (!f || !m || f.t > 4) return; f.t += dt; f.y -= 9.8 * dt; m.position.x += f.x * dt; m.position.y += f.y * dt; m.position.z += f.z * dt; m.rotation.z += f.w * dt; if (m.position.y < Y + 0.08) { m.position.y = Y + 0.08; m.rotation.z = 0; f.y = Math.abs(f.y) > 1.5 ? -f.y * 0.3 : 0; f.x *= 0.7; f.z *= 0.7; f.w *= 0.3; }
    });
  }

  K.add('unSite', {
    box: B, near: 210, touch: true, J: { b: B, l: [], t: [], e: [], p: {}, n: [], r: [], s: [], g: [['conc', 1.5, [1680.6, -160, 1692.4, -160, 1692.4, -145, 1680.6, -145].map(function (v, i) { return Math.round((v - B[i & 1]) * 100); })]] },
    things: function (S, p) {
      FENCE.forEach(function (q) { for (var i = 0; i + 3 < q.length; i += 2) K.run(p, S, 'iron', q[i], q[i + 1], q[i + 2], q[i + 3], 0.7, 2.05); });
      GATE.forEach(function (g) { g.lay.forEach(function (q) { if (q[0] === 'leaf') K.run(p, S, 'iron', g.x, q[1], g.x, q[2], Y, 2.6); }); }); K.run(p, S, 'iron', 1672.3, 185.2, 1672.3, 192.2, Y, 2.6);
      POSTS.forEach(function (q) { S.add('unpost', q[0], Y, q[1], 0); K.solid(p, { x: q[0], z: q[1], hx: 0.14, hz: 0.14, y0: 0, y1: Y + 1, mat: 'metal' }); });
    },
    build: [function (k) { FENCE.forEach(function (q) { K.wall(k, q, 0, 0.72, 0.22, 'unPlinth', false, 0.04); for (var i = 0; i + 3 < q.length; i += 2) { var dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1]; k.solid(q[i] + dx / 2, q[i + 1] + dz / 2, Math.hypot(dx, dz) / 2, 0.22, 0, 0.72, Math.atan2(-dz, dx)); } }); },
      function (k) { GATE.forEach(function (g) { pier(k, g.x, g.z0 - 0.3); pier(k, g.x, g.z1 + 0.3); g.lay.forEach(function (q) { MAKE[q[0]](k, g, q[1], q[2]); }); }); }, visitors],
    here: function () { ARMS.forEach(function (a) { if (!a.box) shut(a); }); }, gone: function (p) { ARMS.forEach(open); if (K.jetsOff && p.jet) K.jetsOff(p); }, live: arms
  });
  RP.UNSite = { mend: function () { ARMS.forEach(function (a) { if (a.mesh && !a.box) shut(a); }); }, ARMS: ARMS, GATE: GATE, FENCE: FENCE };
})();
