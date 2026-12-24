/*
 * Idle Woodshop Tycoon's far bank (rules: river.js, numbers: data.js D.FAR), made with craft.js: the bridge, the ground over the
 * river with its three plots, the twenty-four giant trees, the log run, and by the customers' bridge the row of shop signs
 * (core.shopSign). M.giant(look) is one giant tree standing at 0, 0; HW.makeBank(scene, core, tools) draws the rest and is
 * asked to move by world.js: { update(dt, t), handle(e), chopAt(i) }. tools: the page's own confetti, rings, chips and so on.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft, D = HW.DATA, F = D.FAR, PI = Math.PI;
  function lite() { return !!HW.lite; }
  function n(few, many) { return lite() ? few : many; }
  var RAIN = ['#ff5a5f', '#ff9f1c', '#ffd23f', '#4cd964', '#3f8cff', '#b28dff'], GREEN = ['#5fd24a', '#86d93a', '#3fbf5a'];

  // ---------------------------------------------------------------- the giant trees, in the order of D.FAR.trees
  function trunk(b, R, h, c, o) { o = o || {}; b.trunk.trunk(R, h, { c: c, seg: n(8, 14), seed: o.seed || 3, flare: 0.8, lobes: 5, root: 8, taper: o.taper || 0.7, wob: o.wob || 0.04 }); }
  function leafy(b, balls, cols, o) { o = o || {}; b.crown.crown(balls, { c: cols[0], seed: o.seed || 4, det: n(1, 2), knobs: 12, bump: 0.17, leaves: n(16, 80), leaf: 0.32, lc: cols }); }
  function hang(b, count, fn) { var sk = b.crown.skin.slice(), r = C.rng(17), i = 0, t = 0; while (i < count && t++ < count * 12) { var q = sk[Math.floor(r() * sk.length)]; if (q[1][1] < -0.35) continue; fn(q[0], q[1], i++, r); } }
  function ringOf(b, R, r, y, c, o) { o = o || {}; var P = [], m = n(12, 22); for (var i = 0; i <= m; i++) { var a = i / m * 2 * PI; P.push([Math.sin(a) * R, y, Math.cos(a) * R, r]); } b.tube(P, n(6, 9), { c: c, open: true, rz: o.rz || 0, x: o.x || 0, z: o.z || 0 }); }
  var ROUND = [[0, 4.5, 0, 1.9], [1.5, 3.9, 0.4, 1.3], [-1.5, 4, -0.3, 1.35], [0.2, 3.8, -1.5, 1.2], [-0.3, 3.7, 1.5, 1.25], [0, 5.7, 0, 1.3]];
  var DRAW = [
    function (b) { trunk(b, 0.55, 3.6, '#8b5530'); leafy(b, ROUND, GREEN); hang(b, n(12, 26), function (p, q) { b.lamp.ball(0.21, 0.2, 0.21, { x: p[0] + q[0] * 0.1, y: p[1] + q[1] * 0.1 - 0.08, z: p[2] + q[2] * 0.1, seg: 8, rows: 6, c: '#ff3b3f' }); }); },
    function (b) { trunk(b, 0.5, 3.6, '#a0703c', { seed: 5 }); leafy(b, ROUND, ['#a8e05a', '#c4ee78', '#86cc3c'], { seed: 7 }); hang(b, n(12, 26), function (p, q) { b.lamp.ball(0.17, 0.25, 0.17, { x: p[0] + q[0] * 0.1, y: p[1] + q[1] * 0.1 - 0.1, z: p[2] + q[2] * 0.1, seg: 8, rows: 6, c: '#ffe23f' }); }); },
    function (b) { trunk(b, 0.42, 5.6, '#8b5530', { taper: 0.5, wob: 0.12 }); [[0, 6.1, 0, 1.25, 0], [1.9, 4.6, 0.3, 1.05, 1], [-1.8, 4.9, -0.2, 1.1, 2], [0.4, 3.6, 1.7, 0.9, 3], [-0.3, 3.8, -1.7, 0.95, 1]].forEach(function (q, i) { if (i) b.trunk.tube([[0, q[1] - 1.4, 0, 0.18], [q[0] * 0.6, q[1] - 0.7, q[2] * 0.6, 0.13], [q[0], q[1], q[2], 0.1]], 6, { c: '#8b5530' }); leafy({ crown: b.crown }, [[q[0], q[1], q[2], q[3], null, 1]], [['#ff8fc4', '#ffc0dd', '#ff6fae', '#ffa8d2'][q[4]], '#ffd6ea'], { seed: 3 + i }); }); },
    function (b) { trunk(b, 0.45, 5, '#a5663a', { taper: 0.6, wob: 0.1, seed: 9 }); leafy(b, [[0, 5.5, 0, 2.6, null, 0.34], [1.7, 5.3, 0.6, 1.5, null, 0.36], [-1.7, 5.35, -0.5, 1.6, null, 0.36], [0, 6, 0, 1.6, null, 0.4]], ['#3fbf7a', '#62d998', '#2fa565']); [1, 3.2, 5.3].forEach(function (a) { b.trunk.tube([[0, 3.6, 0, 0.16], [Math.sin(a) * 0.9, 4.5, Math.cos(a) * 0.9, 0.12], [Math.sin(a) * 1.7, 5.2, Math.cos(a) * 1.7, 0.09]], 6, { c: '#a5663a' }); }); },
    function (b) {
      var P = [], i, j; for (i = 0; i <= 9; i++) P.push([0.055 * i * i * 0.35, i * 0.62, 0, 0.42 - i * 0.022, i % 2 ? 0.84 : 1.06]); b.trunk.tube(P, n(8, 12), { c: '#c79055', open: true }); var X = P[9][0], Y = P[9][1];
      for (i = 0; i < 9; i++) { var a = i * 0.698 + 0.2, L = 2.9, Q = []; for (j = 0; j <= 6; j++) { var u = j / 6; Q.push([X + Math.sin(a) * L * u, Y + 0.95 * u - 2.1 * u * u, Math.cos(a) * L * u, 0.42 * Math.sin(PI * Math.min(1, 0.12 + u * 0.88)) + 0.02]); } b.crown.strap(Q.map(function (q) { return q.slice(0, 3); }), 0.75, 0.06, { c: GREEN[i % 3], ax: [-Math.cos(a), 0, Math.sin(a)] }); }
      [0, 2.1, 4.2].forEach(function (a) { b.trunk.ball(0.26, 0.26, 0.26, { x: X + Math.sin(a) * 0.4, y: Y - 0.25, z: Math.cos(a) * 0.4, seg: 8, rows: 6, c: '#7a4524' }); });
    },
    function (b) { b.trunk.cyl(0.24, 4, n(8, 12), { y: 2, c: '#ffffff' }); b.crown.cyl(2, 0.7, n(18, 34), { y: 5.4, rx: PI / 2, r: 0.2, c: '#ff6fae' }); var P = [], i; for (i = 0; i <= n(30, 54); i++) { var a = i / n(30, 54) * 6 * PI, R = 0.2 + 1.65 * i / n(30, 54); P.push([Math.cos(a) * R, 5.4 + Math.sin(a) * R, 0, 0.13]); } [-1, 1].forEach(function (s) { b.lamp.tube(P, 5, { c: '#ffffff', z: s * 0.36, open: true }); }); b.lamp.ball(0.34, 0.2, 0.2, { x: -0.35, y: 3.4, z: 0.1, seg: 8, rows: 6, c: '#3f8cff' }).ball(0.34, 0.2, 0.2, { x: 0.35, y: 3.4, z: 0.1, seg: 8, rows: 6, c: '#3f8cff' }); },
    function (b) { trunk(b, 0.5, 3.6, '#9fb4d8', { seed: 8 }); leafy(b, ROUND.map(function (q) { return [q[0] * 1.15, q[1], q[2], q[3], null, 0.8]; }), ['#ffffff', '#eaf6ff', '#d3ebff']); b.glow.ball(0.6, 0.6, 0.6, { x: 1.7, y: 6, z: -0.9, seg: 12, rows: 8, c: '#ffd23f' }); if (!lite()) for (var i = 0; i < 8; i++) b.lamp.ball(0.07, 0.16, 0.07, { x: -1.6 + (i % 4) * 1.05, y: 2.1 - (i % 3) * 0.35, z: 0.9 - (i >> 2) * 1.6, seg: 6, rows: 5, c: '#7dc8ff' }); },
    function (b) { trunk(b, 0.5, 6, '#8b5530', { taper: 0.5 }); RAIN.forEach(function (c, i) { var R = 2.1 - i * 0.28; leafy({ crown: b.crown }, [[0, 2.6 + i * 0.78, 0, R, null, 0.36]], [c, c, '#ffffff'], { seed: 5 + i }); }); },
    function (b) { trunk(b, 0.45, 4, '#7a4a28'); [[1.3, 2.3, 1.9], [2.5, 1.9, 1.8], [3.7, 1.45, 1.6], [4.8, 0.95, 1.7]].forEach(function (q, i) { b.crown.boughs(q[0], q[1], q[2], n(9, 12) - i, { c: '#2fa565', seed: i + 2, side: !lite() }); for (var j = 0; j < 8 - i; j++) { var a = j * 6.283 / (8 - i) + i; b.lamp.ball(0.17, 0.19, 0.17, { x: Math.sin(a) * q[1] * 0.92, y: q[0] + 0.12, z: Math.cos(a) * q[1] * 0.92, seg: 7, rows: 5, c: RAIN[(i + j) % 6] }); } }); b.lamp.slab(C.star(5, 0.6, 0.27), 0.2, { y: 6.8, c: '#ffe066', r: 0.05 }); },
    function (b) { trunk(b, 0.6, 3.8, '#8f7a4a', { wob: 0.1 }); leafy(b, [[0, 5, 0, 1.9, null, 0.7], [1, 4.7, 0.5, 1.4, null, 0.7], [-1, 4.7, -0.4, 1.4, null, 0.7]], ['#b7dd55', '#cdeb79', '#97c43c']); var r = C.rng(5); for (var i = 0; i < n(18, 40); i++) { var a = i * 2.4, R = 1.5 + r() * 0.9, y = 4.7 - r() * 0.5, L = 2.2 + r() * 1.4; b.crown.tube([[Math.sin(a) * R * 0.8, y + 0.4, Math.cos(a) * R * 0.8, 0.09], [Math.sin(a) * R * 1.12, y - L * 0.4, Math.cos(a) * R * 1.12, 0.1], [Math.sin(a) * R * 1.15, y - L, Math.cos(a) * R * 1.15, 0.05]], 5, { c: ['#b7dd55', '#cdeb79', '#97c43c'][i % 3] }); } },
    function (b) { b.trunk.lathe([[0.95, 0, 0.8], [0.72, 0.8], [0.62, 2.4], [0.72, 3.9, 0.9], [0, 4]], n(12, 20), { c: '#fff3d6' }).lathe([[0.7, 3.3, 0.9], [1.15, 3.1, 0.9], [1.1, 3.22, 1.05], [0.66, 3.5]], n(12, 20), { c: '#ffe9bd' }); b.crown.lathe([[0.6, 3.7, 0.6, '#ffe9bd'], [2.45, 3.75, 0.75, '#ffe9bd'], [2.6, 4.0], [2.3, 4.9, 1.04], [1.5, 5.7, 1.08], [0.6, 6.05, 1.1], [0, 6.1, 1.1]], n(16, 30), { c: '#ff4f52' }); for (var i = 0; i < 13; i++) { var a = i * 2.4, u = 0.25 + 0.06 * i, R = 2.42 * Math.sin(u * 1.45), y = 3.95 + 2.12 * Math.cos(u * 1.45); b.lamp.ball(0.3, 0.12, 0.3, { x: Math.sin(a) * R, y: y, z: Math.cos(a) * R, rx: Math.cos(a) * u * 1.3, rz: -Math.sin(a) * u * 1.3, seg: 9, rows: 5, c: '#ffffff' }); } },
    function (b) { trunk(b, 0.45, 3.4, '#8b5530'); for (var i = 0; i < 10; i++) { var a = i * 2.4, R = i ? 0.7 + 0.13 * i : 0, x = Math.sin(a) * R, z = Math.cos(a) * R, y = 6.4 - R * 0.75 + (i % 3) * 0.25; b.trunk.tube([[0, 3.2, 0, 0.05], [x * 0.6, 4.4, z * 0.6, 0.03], [x, y - 0.75, z, 0.025]], 4, { c: '#ffffff' }); b.lamp.ball(0.62, 0.74, 0.62, { x: x, y: y, z: z, seg: n(9, 14), rows: n(7, 10), c: RAIN[i % 6], kf: function (p, q) { return 0.82 + 0.24 * q; } }); } },
    function (b) { var P = [[0, 0, 0, 0.6], [0.1, 0.5, 0, 0.45], [1, 1.7, 0, 0.36], [-0.8, 3.1, 0.1, 0.3], [0.8, 4.5, 0, 0.24], [0, 5.7, 0, 0.16]]; b.trunk.tube(P, n(8, 12), { c: '#7d4a2b', open: true }); leafy(b, [[1.7, 2.2, 0, 1.15, null, 0.4], [-1.6, 3.6, 0.1, 1.25, null, 0.4], [1.5, 5, 0, 1.15, null, 0.4], [0, 6.2, 0, 1.3, null, 0.45]], ['#2f9e55', '#4cbf6e', '#25854a']); },
    function (b) { function arm(P, R) { b.trunk.tube(P, n(9, 16), { c: '#4fbf62', rf: function (a) { return 1 + 0.1 * Math.cos(a * 8); }, kf: function (a) { return 0.9 + 0.14 * Math.cos(a * 8); } }); void R; } arm([[0, 0, 0, 0.75], [0, 2, 0, 0.85], [0, 4, 0, 0.82], [0, 5.3, 0, 0.55]]); arm([[0.6, 2, 0, 0.36], [1.7, 2.1, 0, 0.42], [2, 2.9, 0, 0.42], [2, 4.2, 0, 0.32]]); arm([[-0.6, 2.7, 0, 0.32], [-1.6, 2.8, 0, 0.38], [-1.85, 3.5, 0, 0.38], [-1.85, 4.7, 0, 0.28]]); [[0, 5.85, 0, 1.2], [2, 4.6, 0, 0.8], [-1.85, 5.05, 0, 0.75], [0.6, 3.4, 0.55, 0.6]].forEach(function (q, i) { for (var j = 0; j < 7; j++) { var a = j * 0.898; b.lamp.ball(0.24 * q[3], 0.12, 0.24 * q[3], { x: q[0] + Math.sin(a) * 0.28 * q[3], y: q[1] + 0.04, z: q[2] + Math.cos(a) * 0.28 * q[3], seg: 7, rows: 4, c: i % 2 ? '#ffb13b' : '#ff6fae' }); } b.lamp.ball(0.16 * q[3], 0.16, 0.16 * q[3], { x: q[0], y: q[1] + 0.12, z: q[2], seg: 7, rows: 5, c: '#ffe066' }); }); },
    function (b) { trunk(b, 0.45, 6.2, '#c98b4b', { taper: 0.7 }); [[2.9, 1.65, '#ff8fc4'], [4.3, 1.4, '#8a4b2a'], [5.6, 1.1, '#fff0c9']].forEach(function (q, i) { ringOf(b.crown, q[1], 0.62, q[0], '#e0a35a'); ringOf(b.crown, q[1], 0.56, q[0] + 0.17, q[2]); for (var j = 0; j < n(10, 20); j++) { var a = j * 2.4, R = q[1] + ((j % 3) - 1) * 0.24; b.lamp.box(0.26, 0.09, 0.09, { x: Math.sin(a) * R, y: q[0] + 0.72 - Math.abs((j % 3) - 1) * 0.09, z: Math.cos(a) * R, ry: a * 3, r: 0.03, c: RAIN[(i + j) % 6] }); } }); },
    function (b) { trunk(b, 0.45, 3.6, '#a9c3e8', { seed: 6 }); [[0, 5.4, 0, 2, 0], [1.5, 4, 0.5, 1.05, 0.5], [-1.5, 4.1, 0.4, 1.1, 0.3], [0, 7.2, 0, 0.8, 0.2]].forEach(function (q) { [0, PI / 2].forEach(function (ry, k) { b.lamp.slab(C.star(6, q[3], q[3] * 0.42, q[4]), 0.2, { x: q[0], y: q[1], z: q[2], ry: ry, c: k ? '#c9ecfb' : '#ffffff', r: 0.06 }); }); b.crown.ball(q[3] * 0.4, q[3] * 0.4, q[3] * 0.4, { x: q[0], y: q[1], z: q[2], seg: 8, rows: 6, c: '#8fd4f2' }); }); },
    function (b) { trunk(b, 0.5, 3.6, '#4a4f86'); leafy(b, ROUND.map(function (q) { return [q[0], q[1] - 0.2, q[2], q[3] * 0.95]; }), ['#4c59b8', '#6a78d8', '#39449a']); var P = [], i; for (i = 0; i <= 14; i++) { var a = -2.2 + 4.4 * i / 14; P.push([-Math.cos(a) * 1.25 + 0.3, 7.7 + Math.sin(a) * 1.25, 0, 0.04 + 0.36 * Math.sin(PI * i / 14)]); } b.lamp.tube(P, n(6, 10), { c: '#fff0a0' }); hang(b, n(6, 14), function (p, q) { b.lamp.slab(C.star(5, 0.22, 0.1), 0.06, { x: p[0] + q[0] * 0.12, y: p[1] + q[1] * 0.12, z: p[2] + q[2] * 0.12, ry: Math.atan2(q[0], q[2]), c: '#fff3a0' }); }); },
    function (b) { trunk(b, 0.7, 3.8, '#3a2622', { taper: 0.6 }); leafy(b, ROUND, ['#4a2a24', '#5c332a', '#33201c']); hang(b, n(16, 40), function (p, q, i) { b.lamp.ball(0.3, 0.2, 0.3, { x: p[0], y: p[1], z: p[2], seg: 7, rows: 5, c: i % 3 ? '#ff7a3d' : '#ffd23f' }); if (i % 4 === 0) b.lamp.tube([[p[0], p[1], p[2], 0.12], [p[0] + q[0] * 0.15, p[1] - 0.8, p[2] + q[2] * 0.15, 0.1], [p[0] + q[0] * 0.15, p[1] - 1.3, p[2] + q[2] * 0.15, 0.14]], 5, { c: '#ff9f1c' }); }); [0.4, 2.4, 4.4].forEach(function (a) { b.lamp.tube([[Math.sin(a) * 0.95, 0.1, Math.cos(a) * 0.95, 0.08], [Math.sin(a + 0.2) * 0.68, 1.1, Math.cos(a + 0.2) * 0.68, 0.08], [Math.sin(a) * 0.55, 2.2, Math.cos(a) * 0.55, 0.05]], 5, { c: '#ff7a3d' }); }); },
    function (b) { var P = [], i, m = n(22, 34); for (i = 0; i <= m; i++) { var u = i / m; P.push(u < 0.66 ? [0, u / 0.66 * 5, 0, 0.42] : [1.3 - Math.cos((u - 0.66) / 0.34 * 3.5) * 1.3, 5 + Math.sin((u - 0.66) / 0.34 * 3.5) * 1.3, 0, 0.42]); } for (i = 0; i < m; i += 2) { b.trunk.tube(P.slice(i, i + 2), n(8, 12), { c: '#ffffff', open: true }); if (P[i + 2]) b.trunk.tube(P.slice(i + 1, i + 3), n(8, 12), { c: '#ff4f52', open: true }); } b.lamp.ball(0.42, 0.42, 0.42, { x: P[m][0], y: P[m][1], z: 0, seg: 9, rows: 6, c: '#ffffff' }); [-1, 1].forEach(function (s) { b.crown.ball(0.75, 0.42, 0.24, { x: s * 0.7, y: 3.3, z: 0.42, rz: s * 0.3, seg: 10, rows: 7, c: '#2ec46b' }); }); b.crown.ball(0.26, 0.26, 0.26, { y: 3.3, z: 0.5, seg: 8, rows: 6, c: '#7dffa6' }); },
    function (b) { trunk(b, 0.55, 3.6, '#6e4a1c'); leafy(b, ROUND, ['#3fa04c', '#59bb64', '#2f8a3e']); hang(b, n(18, 44), function (p, q) { b.lamp.cyl(0.27, 0.08, n(8, 12), { x: p[0] + q[0] * 0.12, y: p[1] + q[1] * 0.12, z: p[2] + q[2] * 0.12, rx: PI / 2 - q[1], ry: Math.atan2(q[0], q[2]), order: 'YXZ', c: '#ffd23f' }); }); for (var i = 0; i < 9; i++) b.lamp.cyl(0.3, 0.1, 10, { x: Math.sin(i * 2.4) * 1.3, y: 0.06 + (i % 3) * 0.1, z: Math.cos(i * 2.4) * 1.3, c: '#ffc52b' }); },
    function (b) { var r = C.rng(8), i; for (i = 0; i < n(9, 17); i++) { var a = i * 2.4, s = i ? 0.3 + r() * 0.5 : 1, H = 6.6 * s, R = 0.3 + 0.42 * s, d = i ? 0.35 + r() * 0.5 : 0; (i % 3 === 1 ? b.glow : b.crown).lathe([[R * 0.8, 0, 0.7], [R, H * 0.5, 0.95], [R * 0.78, H * 0.82, 1.1], [0, H, 1.15]], 6, { x: Math.sin(a) * d, z: Math.cos(a) * d, rx: Math.cos(a) * d * 0.55, rz: -Math.sin(a) * d * 0.55, c: ['#b28dff', '#7de3ff', '#ff9fd6'][i % 3], hard: 0.3 }); } },
    function (b) { trunk(b, 0.4, 4.2, '#5a4b7a', { taper: 0.5 }); [[0, 5.6, 0, 2.1, '#ffd23f', '#ff5a5f'], [1.6, 3.9, 0.7, 1.15, '#7dffa6', '#3f8cff'], [-1.6, 4.1, -0.3, 1.2, '#ff9fd6', '#b28dff']].forEach(function (q) { C.spots(n(16, 34), C.rng(6)).forEach(function (d, i) { var R = q[3]; b.lamp.tube([[q[0] + d[0] * 0.2, q[1] + d[1] * 0.2, q[2] + d[2] * 0.2, 0.03], [q[0] + d[0] * R, q[1] + d[1] * R, q[2] + d[2] * R, 0.055]], 4, { c: q[4] }).ball(0.15, 0.15, 0.15, { x: q[0] + d[0] * R, y: q[1] + d[1] * R, z: q[2] + d[2] * R, seg: 6, rows: 4, c: i % 2 ? q[5] : '#ffffff' }); }); }); },
    function (b) { trunk(b, 0.5, 3, '#1f7f8a'); b.crown.ball(0.75, 1, 0.7, { y: 3.4, z: 0.2, seg: 12, rows: 8, c: '#1f9ec4' }); for (var i = 0; i < 13; i++) { var a = (i - 6) * 0.235, L = 3.5; b.crown.slab([[-0.12, 0], [0.12, 0], [0.42, L * 0.7], [0.36, L * 0.93], [0, L], [-0.36, L * 0.93], [-0.42, L * 0.7]], 0.07, { x: Math.sin(a) * 0.3, y: 3.2, z: -0.05 - (i % 2) * 0.1, rz: -a, c: i % 2 ? '#2ec48b' : '#27a8a0' }); [[0.3, 0.38, '#ffd23f'], [0.21, 0.26, '#3f5fe0'], [0.1, 0.13, '#101a4a']].forEach(function (q, k) { b.lamp.ball(q[0], q[1], 0.05, { x: Math.sin(a) * 3.1, y: 3.2 + Math.cos(a) * 2.85, z: 0.02 + k * 0.04 - (i % 2) * 0.1, rz: -a, seg: 9, rows: 6, c: q[2] }); }); } },
    function (b) { trunk(b, 0.6, 3.6, '#7a4a28'); leafy(b, ROUND, ['#7b4fd0', '#9a73e6', '#6239b3']); b.lamp.lathe([[1.15, 6.5, 0.85], [1.25, 6.5], [1.25, 6.95, 1.05], [1.15, 6.95, 0.8]], n(14, 26), { c: '#ffc52b' }); for (var i = 0; i < 8; i++) { var a = i * PI / 4; b.lamp.slab([[-0.42, 0], [0.42, 0], [0, 1]], 0.12, { x: Math.sin(a) * 1.2, y: 6.9, z: Math.cos(a) * 1.2, ry: a, c: '#ffd23f' }).ball(0.15, 0.15, 0.15, { x: Math.sin(a) * 1.2, y: 7.95, z: Math.cos(a) * 1.2, seg: 7, rows: 5, c: '#ffffff' }).ball(0.13, 0.17, 0.08, { x: Math.sin(a) * 1.28, y: 6.75, z: Math.cos(a) * 1.28, ry: a, seg: 7, rows: 5, c: ['#ff3b3f', '#3f8cff', '#2ec46b', '#ff5d8f'][i % 4] }); } }
  ];
  var GEO = {};
  function giant(look) {
    var g = new THREE.Group(), q = GEO[look];
    if (!q) { q = GEO[look] = { trunk: C(), crown: C(), glow: C(), lamp: C() }; DRAW[look](q); }
    ['trunk', 'crown', 'glow', 'lamp'].forEach(function (k) { if (q[k].base || q[k].i.length) g.add(q[k].mesh({ geo: q['g' + k] || (q['g' + k] = q[k].geo()), kind: k === 'lamp' ? 'basic' : 'toon', glow: k === 'glow' ? '#5a3a00' : '' })); });
    g.scale.setScalar(0.92); return g;
  }
  // a young tree: the same for every seed, so what it will be stays a surprise
  function young() { var b = C(); b.trunk(0.2, 1.7, { c: '#9a6a3a', seg: n(7, 10), seed: 4, flare: 0.7 }); b.crown([[0, 2.1, 0, 0.85], [0.5, 1.8, 0.2, 0.55], [-0.5, 1.85, -0.15, 0.58]], { c: '#7edb58', seed: 6, det: n(1, 2), knobs: 10, leaves: n(8, 40), leaf: 0.22, lc: ['#a5ec7c', '#5fc94a'] }); return b.mesh(); }

  HW.makeBank = function (scene, core, tools) {
    var X = F.run.x, L = F.run.lanes, all = new THREE.Group(), W = {}, i, back = tools.back; all.visible = false; scene.add(all);
    // ---------------------------------------------------------------- the ground, the bridge, the paths and the fence
    var r = F.rect, cx = (r[0] + r[1]) / 2, gz = 16.7, ground = new THREE.Mesh(new THREE.PlaneGeometry(r[1] - r[0], r[3] - gz), tools.ground(['#a6e36a', '#b2ea78'], r[1] - r[0], r[3] - gz, 41)); ground.rotation.x = -PI / 2; ground.position.set(cx, 0.004, (gz + r[3]) / 2); ground.receiveShadow = true; all.add(ground);
    var bridge = M.bridge(F.walk[1] - F.walk[0] + 0.5, 5.2); bridge.position.set(X, 0, 14.5); all.add(bridge);
    [[(r[0] + r[1]) / 2, r[3], r[1] - r[0], 0], [r[0], (17.2 + r[3]) / 2, r[3] - 17.2, PI / 2], [r[1], (17.2 + r[3]) / 2, r[3] - 17.2, PI / 2]].forEach(function (q) { var f = M.fence(q[2]); f.position.set(q[0], 0, q[1]); f.rotation.y = q[3]; all.add(f); });
    // where to stand to catch: one plate on the bridge for each lane, lit while something is on its way there
    var plates = L.map(function (z) { var p = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.46, 28), M.basic('#ffffff', { transparent: true, opacity: 0.6, depthWrite: false })); p.rotation.x = -PI / 2; p.position.set(X, 0.075, z); p.visible = false; all.add(p); return p; });
    var spots = F.plots.map(function (q) {
      var g = new THREE.Group(), b = C(), k; b.lathe([[1.75, 0, 0.8], [1.7, 0.14], [1.4, 0.2, 0.9], [0, 0.24, 0.95]], n(14, 24), { c: '#8a5a34' });
      for (k = 0; k < n(10, 15); k++) { var a = k / n(10, 15) * 2 * PI; b.ball(0.25, 0.18, 0.22, { x: Math.sin(a) * 1.72, y: 0.1, z: Math.cos(a) * 1.72, ry: a, seg: 7, rows: 5, c: ['#dfe6ef', '#c9d1e0', '#eef2f8'][k % 3] }); }
      g.add(b.mesh()); g.position.set(q[0], 0, q[1]); all.add(g);
      var y = young(), s = { g: g, young: y, tree: null, key: '', pop: 1, sway: 0, wob: 0, fall: null }; y.position.y = 0.15; y.visible = false; g.add(y); return s;
    });
    // the bell you ring to start a log run, up once its pad is paid
    var bell = new THREE.Group(), bb = C(); [-0.55, 0.55].forEach(function (x) { bb.box(0.18, 2.1, 0.18, { x: x, y: 1.05, c: '#e8453c', r: 0.03 }); }); bb.box(1.5, 0.18, 0.24, { y: 2.12, c: '#e8453c', k: 0.92, r: 0.03 }).gable(1.8, 0.9, 2.2, 0.4, { c: '#8b5530', rows: 2, sw: 0.4 }); bell.add(bb.mesh());
    var clap = C(); clap.lathe([[0.4, -0.72, 0.82], [0.38, -0.64], [0.27, -0.36, 1.04], [0.18, -0.08, 1.08], [0, 0, 1.1]], n(10, 18), { c: '#ffc52b' }).ball(0.1, 0.1, 0.1, { y: -0.75, seg: 7, rows: 5, c: '#a5741a' }); var swing = clap.mesh(); swing.position.y = 2; bell.add(swing); bell.position.set(F.run.at[0], 0, F.run.at[1] - 1.35); bell.visible = false; all.add(bell); tools.tall(bell);
    var zone = M.zone('star', '#ff9f1c'); zone.position.set(F.run.at[0], 0, F.run.at[1]); zone.visible = false; all.add(zone); var ringT = 0, bellPop = 1;

    // ---------------------------------------------------------------- what comes down the river
    function shapeOf(k) {
      var b = C(), m = n(9, 14);
      if (k === 'duck') return b.ball(0.42, 0.3, 0.34, { y: 0.2, seg: m, rows: 8, c: '#ffd23f' }).ball(0.22, 0.22, 0.22, { x: -0.3, y: 0.56, seg: m, rows: 7, c: '#ffd23f' }).ball(0.13, 0.05, 0.1, { x: -0.52, y: 0.53, seg: 7, rows: 5, c: '#ff7a1c' }).ball(0.04, 0.04, 0.04, { x: -0.42, y: 0.62, z: 0.14, seg: 5, rows: 4, c: '#1f2a44' }).ball(0.04, 0.04, 0.04, { x: -0.42, y: 0.62, z: -0.14, seg: 5, rows: 4, c: '#1f2a44' }).ball(0.16, 0.12, 0.08, { x: 0.4, y: 0.34, seg: 6, rows: 4, c: '#ffbf1f' }).mesh();
      var bark = k === 'gold' ? '#ffb21f' : '#a8652f', cut = k === 'gold' ? '#fff3a0' : '#f3c98b';
      b.lathe([[0.27, -0.85, 0.9], [0.3, -0.8], [0.31, 0], [0.3, 0.8], [0.27, 0.85, 0.9]], m, { rz: PI / 2, y: 0.14, c: bark, rf: function (a) { return 1 + 0.05 * Math.cos(a * 5); } });
      [-1, 1].forEach(function (s) { b.cyl(0.27, 0.05, m, { x: s * 0.85, y: 0.14, rz: PI / 2, c: cut }); }); b.cyl(0.08, 0.35, 6, { x: 0.25, y: 0.46, rz: 0.4, c: bark });
      return b.mesh(k === 'gold' ? { glow: '#7a5200' } : {});
    }
    var pool = { log: [], gold: [], duck: [] };
    function floating(k, at) { var a = pool[k]; if (!a[at]) { a[at] = shapeOf(k); scene.add(a[at]); } return a[at]; }

    // ---------------------------------------------------------------- the shops' signs, by the customers' bridge
    var SX = [-3.4, -2.1, -0.8, 0.5, 5.3, 6.6, 7.9, 9.2], signs = D.ORDER.who.map(function () { return { lv: 0, g: null, pop: 1 }; }), COL = ['#c98b4b', '#ffffff', '#ffd23f'];
    function sign(i, lv) {
      var g = new THREE.Group(), b = C(), H = 1.05 + lv * 0.18, S = 0.92 + lv * 0.12; b.box(0.13, H, 0.13, { y: H / 2, c: '#8b5530', r: 0.03 }).box(S + 0.16, S + 0.16, 0.12, { y: H + S / 2, c: COL[lv - 1], r: 0.06 }).box(S, S, 0.06, { y: H + S / 2, z: 0.06, c: '#fff8e6', r: 0.03 });
      if (lv > 1) b.box(S + 0.5, 0.1, 0.42, { y: H + S + 0.14, z: 0.06, c: RAIN[i % 6], r: 0.03 }); if (lv > 2) b.slab(C.star(5, 0.26, 0.12), 0.1, { y: H + S + 0.46, z: 0.06, c: '#ffd23f', r: 0.03 });
      if (lv > 1) [-1, 1].forEach(function (s) { b.ball(0.16, 0.13, 0.16, { x: s * 0.3, y: 0.12, z: 0.12, seg: 7, rows: 5, c: ['#ff5d8f', '#ffd23f', '#b28dff'][(i + s + 1) % 3] }); });
      g.add(b.mesh()); var e = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.8, S * 0.8), new THREE.MeshBasicMaterial({ map: M.pict(D.ORDER.ico[i]), transparent: true })); e.position.set(0, H + S / 2, 0.1); g.add(e);
      g.position.set(SX[i], 0, 17.4); g.rotation.x = -0.12; return g;
    }
    function drawSigns(dt) {
      signs.forEach(function (s, i) {
        var lv = core.shopSign(i);
        if (lv !== s.lv) { if (s.g) { scene.remove(s.g); M.drop(s.g); } s.g = lv ? sign(i, lv) : null; if (s.g) scene.add(s.g); s.pop = lv > s.lv && tools.started() ? 0 : 1; s.lv = lv; }
        if (s.g && s.pop < 1) { s.pop = Math.min(1, s.pop + dt * 1.8); s.g.scale.setScalar(Math.max(0.01, back(s.pop))); }
      });
    }

    // ---------------------------------------------------------------- every frame
    var openPop = 1, was = null;
    W.update = function (dt, t) {
      drawSigns(dt);
      var on = core.river.open(), k; if (on && was === false && tools.started()) openPop = 0; was = on;
      all.visible = on; var run = on && core.river.running(), used = { log: 0, gold: 0, duck: 0 };
      if (run) run.list.forEach(function (q) { if (q.st !== 1) return; var m = floating(q.k, used[q.k]++); m.visible = true; m.position.set(q.x, 0.02 + Math.sin(t * 5 + q.t * 3) * 0.05, q.z); m.rotation.set(q.k === 'duck' ? 0 : Math.sin(t * 3 + q.t) * 0.2, q.k === 'duck' ? Math.sin(t * 2 + q.t) * 0.2 : 0, Math.sin(t * 4 + q.t) * 0.05); });
      for (k in pool) for (i = used[k]; i < pool[k].length; i++) pool[k][i].visible = false;
      if (!on) return;
      if (openPop < 1) { openPop = Math.min(1, openPop + dt * 1.4); bridge.scale.set(1, 1, Math.max(0.01, back(openPop))); }
      plates.forEach(function (p, j) {
        p.visible = !!run; if (!run) return; var hot = run.list.some(function (q) { return q.st === 1 && q.k !== 'duck' && q.to === j && q.x > X - 0.6 && q.x < X + run.speed * 1.9; }), cold = !hot && run.list.some(function (q) { return q.st === 1 && q.k === 'duck' && q.l === j && q.x > X - 0.6 && q.x < X + run.speed * 1.9; });
        p.material.color.copy(M.lin(hot ? '#ffd23f' : cold ? '#ff5a5f' : '#ffffff')); p.material.opacity = hot || cold ? 1 : 0.45; p.scale.setScalar(hot ? 1.2 + 0.12 * Math.sin(t * 14) : 1);
      });
      // the bell
      var has = core.river.runs(); if (has && !bell.visible) bellPop = tools.started() ? 0 : 1; bell.visible = has; ringT = Math.max(0, ringT - dt * 0.7);
      if (bellPop < 1) { bellPop = Math.min(1, bellPop + dt * 1.8); bell.scale.setScalar(Math.max(0.01, back(bellPop))); }
      swing.rotation.z = Math.sin(t * 1.4) * 0.04 + Math.sin(t * 16) * 0.6 * ringT; zone.visible = has && core.river.canRun(); if (zone.visible) zone.userData.fill.material.opacity = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 5));
      // the plots
      spots.forEach(function (s, j) {
        var q = core.river.plot(j), ripe = q && !(q.left > 0), key = q ? q.look + (ripe ? 'r' : '') : '';
        if (key !== s.key) {
          if (s.tree) { s.g.remove(s.tree); M.drop(s.tree); s.tree = null; }   // another save, or a tree that is gone
          if (ripe) { s.tree = giant(q.look); s.tree.position.y = 0.15; s.g.add(tools.tall(s.tree)); s.pop = s.key && tools.started() ? 0 : 1; if (!s.pop) tools.burst(s.g.position.x, 2.4, s.g.position.z, tools.lowQ() ? 12 : 30, ['#fff3a0', '#ffffff', '#7edb58'], { speed: 3, up: 4, life: 1, size: 0.16, g: 3 }); }
          s.key = key; if (!ripe) s.sway = 0;
        }
        s.young.visible = !!q && !ripe; if (s.young.visible) { var g = 1 - q.left / q.of; s.young.scale.setScalar(0.35 + 1.35 * g + 0.03 * Math.sin(t * 3 + j)); s.young.rotation.z = Math.sin(t * 1.6 + j) * 0.04; }
        if (s.tree && !s.fall) {
          s.wob += (-80 * s.sway - 9 * s.wob) * dt; s.sway += s.wob * dt; var p = 1; if (s.pop < 1) { s.pop = Math.min(1, s.pop + dt * 1.5); p = Math.max(0.05, back(s.pop)); }
          s.tree.rotation.z = Math.sin(t * 1.1 + j * 2) * 0.012 + s.sway * 0.2; s.tree.scale.setScalar(0.92 * p);
        }
        if (s.fall) {   // it tips over away from you, lands, and is gone in a cloud of leaves
          var f = s.fall; f.t += dt * 1.15; var a = Math.min(1, Math.pow(f.t, 2.6)) * PI / 2; f.g.rotation.set(Math.cos(f.dir) * a, 0, -Math.sin(f.dir) * a);
          if (f.t >= 1 && !f.hit) { f.hit = 1; [1.6, 3.4, 5.2].forEach(function (d) { tools.burst(s.g.position.x + Math.sin(f.dir) * d, 0.5, s.g.position.z + Math.cos(f.dir) * d, tools.lowQ() ? 8 : 20, ['#ffffff', '#d9c7a1', '#7edb58', '#ffd23f'], { speed: 3.4, up: 4, life: 1, size: 0.2 }); }); tools.shake(0.3); if (HW.Audio) HW.Audio.thud(12, 0); }
          if (f.t >= 1.25) { s.g.remove(f.g); M.drop(f.g); s.fall = null; }
        }
      });
    };
    // where the giant tree you are chopping stands: you face it
    W.plotAt = function (j) { return F.plots[j]; };
    W.handle = function (e, P) {
      var A = HW.Audio, q, s, dir;
      switch (e.e) {
        case 'ghit':
          q = F.plots[e.i]; s = spots[e.i]; dir = Math.atan2(q[0] - P.x, q[1] - P.z); s.wob += 1.6;
          tools.burst(q[0] - Math.sin(dir) * F.r, 1, q[1] - Math.cos(dir) * F.r, tools.lowQ() ? 5 : 12, ['#f5cf8e', '#d99a52', '#fff1cc', '#ffffff'], { speed: 3.6, up: 3.4, life: 0.6, size: 0.12 }); tools.flash(q[0] - Math.sin(dir) * F.r, 1, q[1] - Math.cos(dir) * F.r, 0.6); tools.shake(0.05); if (A) A.chop(0);
          break;
        case 'giant':
          q = F.plots[e.i]; s = spots[e.i]; if (s.tree) { s.fall = { g: s.tree, t: 0.001, dir: Math.atan2(q[0] - P.x, q[1] - P.z) }; s.tree = null; }
          if (A) { A.creak(); if (e.fresh) A.tada(); else A.coin(true); } tools.celebrate(e.fresh ? 2 : 1, q[0], q[1]); tools.coins(q[0], q[1], e.fresh ? 10 : 6);
          break;
        case 'seed':
          q = F.plots[e.i]; tools.burst(q[0], 0.4, q[1], tools.lowQ() ? 8 : 18, ['#8a5a34', '#b07a48', '#7edb58'], { speed: 2, up: 3, life: 0.6, size: 0.13 }); if (A) A.drop();
          break;
        case 'run': ringT = 1; if (A) A.toy('bell'); break;
        case 'catch': tools.ring(e.x, e.z, e.k === 'duck' ? '#ff5a5f' : e.k === 'gold' ? '#ffd23f' : '#ffffff', 2, 0.35); tools.burst(e.x, 0.4, e.z, tools.lowQ() ? 5 : 12, e.k === 'gold' ? ['#ffd23f', '#fff3a0'] : ['#8fe2ff', '#ffffff'], { speed: 2.6, up: 3.2, life: 0.5, size: 0.11 }); if (A) { if (e.k === 'duck') A.full(); else A.pop(e.got); } break;
        case 'miss': tools.burst(e.x, 0.2, e.z, 4, ['#8fe2ff', '#ffffff'], { speed: 1.4, up: 1.6, life: 0.4, size: 0.09 }); break;
        case 'runEnd': tools.celebrate(e.good ? 2 : 1, X, 14.6); if (A) { if (e.good) A.tada(); else A.coin(true); } break;
      }
    };
    return W;
  };
  M.giant = giant;
})();
