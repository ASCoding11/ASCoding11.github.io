/*
 * Road Rascals: every shape in the game, made in code from soft-edged blocks (window.RHModels). Nothing is downloaded.
 *
 * STYLE: a painted wooden toy set on a shelf. Mood: sunny, cheeky, tidy. Shapes: chunky blocks with soft edges, big
 * heads on small bodies. Light: one warm sun, soft sky fill, flat colours (no textures). The interface borrows from
 * road signs (index.html). Each world has one palette in WORLDS below; colours for models are in C.
 *
 * A model is a list of blocks: b(w, h, d, x, y, z, colour, o), y being the bottom of the block. o: ry, rx, rz (turn, in
 * radians), tx, tz (how much the top narrows, 1 = not at all), t: 1 (takes the instance's own colour), g (glows, 0-1),
 * r (edge softness). mesh(list) joins them into one geometry with 44 triangles a block, so a whole model is one draw
 * call however many copies are on screen. Vehicles face +x; characters face -z (away from the camera).
 */
(function () {
  'use strict';
  var T = window.THREE, PI = Math.PI;
  var C = { ink: '#262335', dark: '#3a3850', tyre: '#2b2a38', glass: '#a9dcee', white: '#fbf7ee', cream: '#f4e6c8', grey: '#a9aebd', steel: '#8a90a5', red: '#e2483d', orange: '#f28a2e',
    yellow: '#ffc93c', green: '#4fae5a', teal: '#27a79a', blue: '#3b7dd8', navy: '#2c3f7c', purple: '#7d5bc7', pink: '#f283a5', brown: '#8b5a3c', bark: '#7a5136', wood: '#c08a55', tan: '#dcb27c',
    leaf: '#5fb24a', leaf2: '#4a9a45', pine: '#2f7d62', pine2: '#3a9273', rock: '#9a98a8', lamp: '#ffe9a0', stop: '#ff3b30', go: '#46e07a', gold: '#ffc21f' };

  function b(w, h, d, x, y, z, c, o) { return { s: [w, h, d], p: [x || 0, y || 0, z || 0], c: c || C.white, o: o || {} }; }
  var SG = [-1, 1];
  function mesh(list) {
    var n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = new Float32Array(n * 72), aux = new Float32Array(n * 48), idx = [], vi = 0, cc = new T.Color(), e = new T.Euler(), m = new T.Matrix4(), v = new T.Vector3(), nn = new T.Vector3();
    list.forEach(function (q) {
      var h = [q.s[0] / 2, q.s[1] / 2, q.s[2] / 2], o = q.o, flat = Math.min(h[0], h[1], h[2]) < 0.056 || o.r < 0.012, r = flat ? 0 : Math.min(o.r == null ? 0.045 : o.r, Math.min(h[0], h[1], h[2]) * 0.6), base = vi, at = {}, a, k;
      e.set(o.rx || 0, o.ry || 0, o.rz || 0); m.makeRotationFromEuler(e); cc.set(q.c);
      SG.forEach(function (sx) { SG.forEach(function (sy) { SG.forEach(function (sz) {
        var s = [sx, sy, sz];
        for (a = 0; a < 3; a++) {
          var p = [0, 0, 0]; for (k = 0; k < 3; k++) p[k] = s[k] * (k === a ? h[k] : h[k] - r);
          if (sy > 0) { p[0] *= o.tx == null ? 1 : o.tx; p[2] *= o.tz == null ? 1 : o.tz; }
          v.set(p[0], p[1], p[2]).applyMatrix4(m); nn.set(a === 0 ? sx : 0, a === 1 ? sy : 0, a === 2 ? sz : 0).applyMatrix4(m);
          pos.set([v.x + q.p[0], v.y + q.p[1] + h[1], v.z + q.p[2]], vi * 3); nor.set([nn.x, nn.y, nn.z], vi * 3); col.set([cc.r, cc.g, cc.b], vi * 3); aux.set([o.t ? 1 : 0, o.g || 0], vi * 2);
          at[a + ':' + sx + sy + sz] = vi++;
        }
      }); }); });
      function tri(i, j, k2, dir) {        // wound so it faces the way of dir
        var P = function (i) { return [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; }, A = P(i), B = P(j), D = P(k2), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = D[0] - A[0], wy = D[1] - A[1], wz = D[2] - A[2];
        v.set(dir[0], dir[1], dir[2]).applyMatrix4(m);
        if ((uy * wz - uz * wy) * v.x + (uz * wx - ux * wz) * v.y + (ux * wy - uy * wx) * v.z >= 0) idx.push(i, j, k2); else idx.push(i, k2, j);
      }
      var g = function (a, s) { return at[a + ':' + s[0] + s[1] + s[2]]; };
      for (a = 0; a < 3; a++) {
        var B = (a + 1) % 3, D = (a + 2) % 3;
        SG.forEach(function (sa) {          // the face, then the soft edges between this axis and the next
          var S = function (x, y) { var s = [0, 0, 0]; s[a] = sa; s[B] = x; s[D] = y; return s; }, dir = [0, 0, 0]; dir[a] = sa;
          tri(g(a, S(-1, -1)), g(a, S(1, -1)), g(a, S(1, 1)), dir); tri(g(a, S(-1, -1)), g(a, S(1, 1)), g(a, S(-1, 1)), dir);
          if (!flat) SG.forEach(function (sb) { var d2 = [0, 0, 0]; d2[a] = sa; d2[B] = sb; tri(g(a, S(sb, -1)), g(B, S(sb, -1)), g(B, S(sb, 1)), d2); tri(g(a, S(sb, -1)), g(B, S(sb, 1)), g(a, S(sb, 1)), d2); });
        });
      }
      if (!flat) SG.forEach(function (x) { SG.forEach(function (y) { SG.forEach(function (z) { var s = [x, y, z]; tri(g(0, s), g(1, s), g(2, s), s); }); }); });
    });
    var G = new T.BufferGeometry();
    G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setAttribute('aux', new T.BufferAttribute(aux, 2));
    G.setIndex(idx); G.computeBoundingSphere(); return G;
  }

  // ---------------- The worlds ----------------
  // a, a2: the ground's two shades; out: past the edges; road, water, sky (also the haze), sun and fill light; paint: vehicle colours.
  var WORLDS = [
    { id: 'town', n: 'Maple Row', sky: '#f6dfc0', a: '#d9c4a0', a2: '#d0b992', out: '#bfa67c', edge: '#94754e', road: '#566080', water: '#3aa7a3', deep: '#2b8f90', sun: '#fff0cf', si: 0.7, fill: '#dcecff', low: '#dccdb0', fi: 0.62, dark: 0, paint: ['#e2483d', '#3b7dd8', '#ffc93c', '#f7f1e3', '#27a79a', '#f28a2e', '#7d5bc7', '#f283a5'] },
    { id: 'snow', n: 'Snowdrop', sky: '#d9ebfa', a: '#d3def0', a2: '#c8d5ea', out: '#b3c4e2', edge: '#93abd3', road: '#7b86a0', water: '#3c8fcb', deep: '#2c74b0', sun: '#fff3e2', si: 0.55, fill: '#dbe6ff', low: '#c9d3ec', fi: 0.6, dark: 0, paint: ['#d9434a', '#2f6fc4', '#f2a93b', '#fbf7ee', '#2b9d8f', '#8653b8', '#e8683f', '#3c4a78'] },
    { id: 'desert', n: 'Dusty Mile', sky: '#ffe2b4', a: '#f3cb80', a2: '#ecc072', out: '#dcaa5c', edge: '#c18b45', road: '#80695f', water: '#38b8ad', deep: '#249a92', sun: '#ffe3ab', si: 0.74, fill: '#ffeedb', low: '#e6bd8c', fi: 0.56, dark: 0, paint: ['#d9532f', '#2a9d9a', '#f7e3b5', '#e8a02c', '#a63d2f', '#4a7fb0', '#fbf7ee', '#87a04a'] },
    { id: 'harbour', n: 'Lantern Quay', sky: '#26305f', a: '#9a93b8', a2: '#8f88ae', out: '#6f6a96', edge: '#514d7a', road: '#4a4d6e', water: '#22559a', deep: '#1a417d', sun: '#d3d6ff', si: 0.5, fill: '#a9b2f0', low: '#7a7fc0', fi: 0.62, dark: 1, paint: ['#e2483d', '#ffb02e', '#3fc1c9', '#f4e6c8', '#ff7b54', '#6c8cff', '#57c785', '#d86bb3'] },
    { id: 'space', n: 'Orbit Nine', sky: '#33205c', a: '#c3bfe4', a2: '#b6b1db', out: '#938cc4', edge: '#6d64a4', road: '#51497a', water: '#150f35', deep: '#0c0824', sun: '#ffe6fb', si: 0.62, fill: '#b9a8ff', low: '#a08fdc', fi: 0.6, dark: 0.55, paint: ['#ff6f91', '#37d5d6', '#ffd23f', '#f6f3ff', '#ff8c42', '#8e7bff', '#57e389', '#ff5db1'] }
  ];

  // ---------------- Vehicles (face +x) ----------------
  function wheels(l, xs, w, r) { xs.forEach(function (x) { l.push(b(r || 0.26, r || 0.26, w || 0.82, x, 0, 0, C.tyre), b((r || 0.26) * 0.45, (r || 0.26) * 0.45, (w || 0.82) + 0.03, x, (r || 0.26) * 0.27, 0, C.grey)); }); }
  function lights(l, n, y) { l.push(b(0.06, 0.12, 0.16, n / 2 - 0.02, y, 0.24, C.lamp, { g: 0.9 }), b(0.06, 0.12, 0.16, n / 2 - 0.02, y, -0.24, C.lamp, { g: 0.9 }), b(0.05, 0.1, 0.14, -n / 2 + 0.02, y, 0.25, C.red, { g: 0.6 }), b(0.05, 0.1, 0.14, -n / 2 + 0.02, y, -0.25, C.red, { g: 0.6 })); }
  var P = '#ffffff', t1 = { t: 1 };
  function car(n, o) {           // a small car; o: cab, roof extras
    var l = []; wheels(l, [-n / 2 + 0.34, n / 2 - 0.34]);
    l.push(b(n, 0.3, 0.78, 0, 0.14, 0, P, t1), b(n * 0.56, 0.3, 0.68, -n * 0.06, 0.42, 0, C.glass, { tx: 0.8, tz: 0.88 }), b(n * 0.46, 0.07, 0.62, -n * 0.06, 0.71, 0, P, t1), b(0.08, 0.1, 0.8, n / 2 - 0.02, 0.16, 0, C.dark), b(0.08, 0.1, 0.8, -n / 2 + 0.02, 0.16, 0, C.dark));
    lights(l, n, 0.28); if (o) o(l, n); return l;
  }
  function truck(n, box, o) {      // a cab in front, `box` behind
    var l = [], xs = [n / 2 - 0.42, -n / 2 + 0.4]; if (n > 3) xs.push(-n / 2 + 0.75); if (n > 5) xs.push(0.6, 0.2);
    wheels(l, xs, 0.86, 0.28);
    l.push(b(n - 0.1, 0.12, 0.7, 0, 0.18, 0, C.dark), b(0.78, 0.62, 0.82, n / 2 - 0.41, 0.24, 0, P, t1), b(0.3, 0.26, 0.74, n / 2 - 0.12, 0.54, 0, C.glass), b(0.72, 0.1, 0.78, n / 2 - 0.46, 0.86, 0, P, t1));
    lights(l, n, 0.3); box(l, n - 0.9, -0.44, n); if (o) o(l, n); return l;
  }
  var box = function (c, stripe, h) { return function (l, w, x) { l.push(b(w, h || 0.92, 0.86, x, 0.3, 0, c, c === P ? t1 : null)); if (stripe) l.push(b(w + 0.01, 0.16, 0.88, x, 0.62, 0, stripe, stripe === P ? t1 : null)); }; };
  function bus(n) {
    var l = [], i, k = Math.floor(n / 0.62); wheels(l, [-n / 2 + 0.6, n / 2 - 0.6], 0.9, 0.28);
    l.push(b(n, 0.95, 0.88, 0, 0.18, 0, P, t1), b(n - 0.12, 0.07, 0.76, 0, 1.13, 0, C.white));
    for (i = 0; i < k; i++) l.push(b(0.42, 0.34, 0.9, -n / 2 + 0.42 + i * (n - 0.8) / (k - 1), 0.6, 0, C.glass)); l.push(b(0.05, 0.5, 0.74, n / 2 - 0.01, 0.52, 0, C.glass)); lights(l, n, 0.28); return l;
  }
  function pod(n) {                // hovers
    var l = [b(n, 0.26, 0.78, 0, 0.26, 0, P, { t: 1, tx: 0.9 }), b(n * 0.86, 0.1, 0.6, 0, 0.16, 0, '#6ff0ff', { g: 0.9 }), b(n * 0.5, 0.32, 0.56, 0.05, 0.5, 0, C.glass, { tx: 0.65, tz: 0.7 }), b(0.3, 0.42, 0.08, -n / 2 + 0.2, 0.44, 0.3, P, t1), b(0.3, 0.42, 0.08, -n / 2 + 0.2, 0.44, -0.3, P, t1)];
    lights(l, n, 0.34); return l;
  }
  function tug(n, kind) {          // a hover tug and its trailers
    var l = [b(0.9, 0.42, 0.78, n / 2 - 0.45, 0.24, 0, P, t1), b(0.5, 0.3, 0.6, n / 2 - 0.5, 0.64, 0, C.glass, { tx: 0.8 }), b(0.8, 0.09, 0.6, n / 2 - 0.45, 0.14, 0, '#6ff0ff', { g: 0.9 })], w = n - 1.05, k = n > 4 ? 3 : 1, i, s = w / k;
    for (i = 0; i < k; i++) { var x = -n / 2 + s * (i + 0.5); l.push(b(s - 0.12, 0.12, 0.8, x, 0.26, 0, C.dark), b(s - 0.3, 0.07, 0.6, x, 0.16, 0, '#6ff0ff', { g: 0.9 })); if (kind) l.push(b(s - 0.2, 0.6, 0.62, x, 0.38, 0, C.white, { tz: 0.75 }), b(0.16, 0.62, 0.66, x, 0.38, 0, C.orange, { tz: 0.75 })); else l.push(b(s * 0.38, 0.44, 0.5, x - s * 0.2, 0.38, 0.05, C.orange), b(s * 0.34, 0.6, 0.46, x + s * 0.2, 0.38, -0.06, C.purple), b(s * 0.3, 0.26, 0.4, x - s * 0.2, 0.82, 0, C.teal)); }
    lights(l, n, 0.36); return l;
  }
  function slats(l, w, x, c) { var k = Math.round(w / 0.5), i; for (i = 0; i < k; i++) l.push(b(0.1, 0.62, 0.9, x - w / 2 + (i + 0.5) * w / k, 0.34, 0, c)); }
  function logsLoad(l, w, x) { l.push(b(w, 0.3, 0.3, x, 0.3, 0.24, C.wood), b(w, 0.3, 0.3, x, 0.3, -0.24, C.wood), b(w - 0.1, 0.3, 0.3, x, 0.58, 0, C.tan)); [-1, 1].forEach(function (s) { l.push(b(0.08, 0.7, 0.86, x + s * w * 0.32, 0.26, 0, C.dark)); }); }
  var V = {
    town: [[car(1.5), car(1.5, function (l) { l.push(b(0.3, 0.12, 0.3, -0.1, 0.77, 0, C.lamp, { g: 0.7 }), b(1.52, 0.08, 0.8, 0, 0.3, 0, C.dark)); })],
      [truck(2.1, box(C.white, P)), car(2.1, function (l) { l.push(b(1, 0.05, 0.6, -0.12, 0.78, 0, C.wood), b(0.5, 0.2, 0.34, -0.3, 0.83, 0.05, C.brown), b(0.3, 0.16, 0.3, 0.15, 0.83, -0.05, C.teal)); })],
      [bus(3.6), truck(3.6, box(P, C.white, 1.02))], [truck(6.2, function (l, w, x) { l.push(b(w, 1.05, 0.88, x, 0.3, 0, C.white), b(w + 0.01, 0.3, 0.9, x, 0.6, 0, P, t1), b(0.5, 0.5, 0.91, x, 0.5, 0, C.yellow)); })]],
    snow: [[(function () { var l = [b(1.4, 0.1, 0.16, 0, 0, 0.26, C.dark), b(1.4, 0.1, 0.16, 0, 0, -0.26, C.dark), b(1.2, 0.3, 0.5, -0.05, 0.14, 0, P, t1), b(0.5, 0.12, 0.36, -0.3, 0.44, 0, C.dark), b(0.08, 0.3, 0.5, 0.28, 0.4, 0, C.glass, { rz: 0.4 })]; lights(l, 1.3, 0.24); return l; })(), car(1.5, function (l) { l.push(b(0.8, 0.1, 0.6, -0.1, 0.77, 0, C.white)); })],
      [truck(2.1, box(P, C.white), function (l, n) { l.push(b(0.16, 0.42, 0.98, n / 2 + 0.02, 0.04, 0, C.yellow, { rz: 0.2 })); }), car(2.1, function (l) { l.push(b(1.6, 0.06, 0.08, 0, 0.8, 0.16, C.red), b(1.6, 0.06, 0.08, 0, 0.8, -0.05, C.teal), b(0.6, 0.12, 0.5, -0.4, 0.42, 0, C.white)); })],
      [truck(3.6, logsLoad), bus(3.6)], [truck(6.2, logsLoad)]],
    desert: [[(function () { var l = []; wheels(l, [-0.5, 0.5], 0.92, 0.36); l.push(b(1.2, 0.2, 0.56, 0, 0.26, 0, P, t1), b(0.4, 0.2, 0.44, -0.16, 0.44, 0, C.dark)); [[-0.42, 0], [0.22, 0]].forEach(function (q) { l.push(b(0.07, 0.46, 0.6, q[0], 0.42, 0, C.yellow)); }); l.push(b(0.72, 0.07, 0.6, -0.1, 0.86, 0, C.yellow)); lights(l, 1.25, 0.3); return l; })(), car(1.5)],
      [truck(2.1, function (l, w, x) { l.push(b(w, 0.26, 0.86, x, 0.3, 0, P, t1), b(w - 0.2, 0.26, 0.6, x, 0.44, 0, C.tan)); }), car(2.1, function (l) { l.push(b(0.9, 0.22, 0.6, -0.15, 0.78, 0, C.cream)); })],
      [truck(3.6, function (l, w, x) { l.push(b(w, 1, 0.88, x, 0.3, 0, C.cream), b(w + 0.01, 0.2, 0.9, x, 0.44, 0, P, t1), b(0.5, 0.36, 0.9, x + 0.4, 0.78, 0, C.glass), b(0.5, 0.36, 0.9, x - 0.6, 0.78, 0, C.glass)); }), truck(3.6, function (l, w, x) { l.push(b(w, 0.7, 0.76, x, 0.32, 0, C.grey, { tz: 0.8 }), b(0.14, 0.74, 0.8, x + 0.6, 0.32, 0, P, { t: 1, tz: 0.82 }), b(0.14, 0.74, 0.8, x - 0.6, 0.32, 0, P, { t: 1, tz: 0.82 })); })],
      [truck(6.2, function (l, w, x) { l.push(b(w / 2 - 0.1, 0.9, 0.88, x + w / 4, 0.3, 0, P, t1), b(w / 2 - 0.1, 0.9, 0.88, x - w / 4, 0.3, 0, P, t1), b(w / 2 - 0.3, 0.1, 0.7, x + w / 4, 1.18, 0, C.cream), b(w / 2 - 0.3, 0.1, 0.7, x - w / 4, 1.18, 0, C.cream)); })]],
    harbour: [[(function () { var l = []; wheels(l, [-0.4, 0.34]); l.push(b(1.05, 0.4, 0.72, -0.15, 0.14, 0, P, t1), b(0.5, 0.06, 0.66, -0.1, 1, 0, C.dark), b(0.06, 0.5, 0.6, 0.12, 0.5, 0, C.dark), b(0.06, 0.5, 0.6, -0.32, 0.5, 0, C.dark), b(0.08, 1, 0.5, 0.42, 0.1, 0, C.steel), b(0.34, 0.06, 0.5, 0.6, 0.12, 0, C.steel)); lights(l, 0.95, 0.3); return l; })(), car(1.5)],
      [truck(2.1, box(C.white, P)), truck(2.1, function (l, w, x) { l.push(b(w, 0.3, 0.86, x, 0.3, 0, C.steel), b(0.4, 0.34, 0.4, x - 0.28, 0.5, 0.18, C.wood), b(0.4, 0.34, 0.4, x + 0.2, 0.5, -0.15, C.tan)); })],
      [truck(3.6, function (l, w, x) { l.push(b(w, 0.95, 0.88, x, 0.3, 0, P, t1)); for (var i = 0; i < 6; i++) l.push(b(0.07, 0.86, 0.92, x - w / 2 + 0.25 + i * (w - 0.5) / 5, 0.34, 0, P, t1)); })],
      [truck(6.2, function (l, w, x) { [-1, 1].forEach(function (s) { l.push(b(w / 2 - 0.08, 1, 0.88, x + s * w / 4, 0.3, 0, s > 0 ? P : C.teal, s > 0 ? t1 : null)); for (var i = 0; i < 5; i++) l.push(b(0.07, 0.9, 0.92, x + s * w / 4 - 1 + i * 0.5, 0.34, 0, s > 0 ? P : C.teal, s > 0 ? t1 : null)); }); })]],
    space: [[pod(1.5)], [pod(2.1), tug(2.1, 1)], [tug(3.6, 1), tug(3.6, 0)], [tug(6.2, 0)]],
    snack: [[(function () { var l = [b(1.3, 0.26, 0.82, 0, 0.12, 0, C.tan), b(1.36, 0.1, 0.88, 0, 0.36, 0, C.leaf), b(1.3, 0.16, 0.84, 0, 0.44, 0, C.brown), b(1.36, 0.06, 0.9, 0, 0.6, 0, C.yellow), b(1.3, 0.34, 0.82, 0, 0.66, 0, C.tan, { tx: 0.75, tz: 0.7 })]; wheels(l, [-0.4, 0.4], 0.9, 0.2); lights(l, 1.32, 0.16); return l; })()],
      [(function () { var l = [b(2, 0.3, 0.8, 0, 0.14, 0, C.tan), b(2.12, 0.28, 0.34, 0, 0.36, 0, C.red), b(0.9, 0.05, 0.12, -0.4, 0.63, 0.04, C.yellow), b(0.8, 0.05, 0.12, 0.45, 0.63, -0.04, C.yellow)]; wheels(l, [-0.6, 0.6], 0.86, 0.22); lights(l, 2.06, 0.18); return l; })()],
      [(function () { var l = [b(3.4, 0.7, 0.86, 0, 0.18, 0, C.pink), b(3.5, 0.24, 0.92, 0, 0.8, 0, C.white)], i; for (i = 0; i < 6; i++) l.push(b(0.2, 0.2, 0.2, -1.4 + i * 0.56, 1.03, i % 2 ? 0.18 : -0.18, [C.red, C.teal, C.yellow][i % 3])); wheels(l, [-1.1, 1.1], 0.92, 0.26); lights(l, 3.5, 0.24); return l; })()],
      [(function () { var l = [b(6, 0.5, 0.84, 0, 0.16, 0, C.tan, { r: 0.12 }), b(5.8, 0.18, 0.7, 0, 0.62, 0, C.cream)], i; for (i = 0; i < 9; i++) l.push(b(0.12, 0.1, 0.86, -2.4 + i * 0.6, 0.62, 0, C.wood, { ry: 0.5 })); wheels(l, [-2.2, 0, 2.2], 0.9, 0.24); lights(l, 6.1, 0.24); return l; })()]],
    bath: [[(function () { var l = [b(1.3, 0.4, 0.8, 0, 0.04, 0, C.yellow, { r: 0.12 }), b(0.62, 0.5, 0.56, 0.3, 0.42, 0, C.yellow, { r: 0.12 }), b(0.26, 0.12, 0.34, 0.7, 0.54, 0, C.orange), b(0.06, 0.12, 0.6, 0.44, 0.7, 0, C.ink), b(0.3, 0.2, 0.5, -0.62, 0.34, 0, C.yellow)]; return l; })()],
      [(function () { return [b(2, 0.36, 0.8, 0, 0.04, 0, P, { t: 1, tx: 1.04 }), b(1.9, 0.08, 0.7, 0, 0.4, 0, C.white), b(0.7, 0.4, 0.5, -0.2, 0.46, 0, C.white), b(0.24, 0.4, 0.24, -0.35, 0.84, 0, C.red)]; })()],
      [(function () { return [b(3.5, 0.62, 0.84, 0, 0.06, 0, '#8ee6d0', { r: 0.12 }), b(3, 0.05, 0.6, 0, 0.67, 0, '#c8fbef'), b(1.4, 0.03, 0.4, 0.2, 0.71, 0, C.white)]; })()],
      [(function () { var l = [b(5.4, 0.2, 0.7, -0.4, 0.2, 0, C.blue, { r: 0.08 }), b(0.9, 0.34, 0.86, 2.6, 0.16, 0, C.blue, { r: 0.1 })], i; for (i = 0; i < 8; i++) l.push(b(0.07, 0.32, 0.8, 2.26 + i * 0.1, 0.44, 0, C.white)); return l; })()]]
  };

  // ---------------- Trains: an engine and carriages, four long each ----------------
  function trainOf(w, part) {
    var l = [], i, eng = part === 'eng';
    if (w === 4) { l = [b(3.9, 0.9, 0.86, 0, 0.3, 0, C.white, eng ? { tx: 0.86 } : null), b(3.92, 0.14, 0.9, 0, 0.6, 0, '#ff5db1', { g: 0.7 }), b(3.6, 0.1, 0.6, 0, 0.16, 0, '#6ff0ff', { g: 1 })]; if (eng) l.push(b(0.8, 0.3, 0.7, 1.4, 0.82, 0, C.ink)); }
    else {
      var c = [C.red, C.navy, C.orange, C.teal][w], c2 = [C.cream, C.white, C.cream, C.yellow][w];
      wheels(l, [-1.3, -0.8, 0.8, 1.3], 0.8, 0.24);
      if (w === 2 && !eng) { l.push(b(3.8, 0.7, 0.86, 0, 0.3, 0, C.brown), b(3.6, 0.26, 0.7, 0, 0.86, 0, C.dark)); slats(l, 3.6, 0, '#a5714c'); }
      else {
        l.push(b(3.86, 1.05, 0.88, 0, 0.24, 0, c), b(3.88, 0.12, 0.9, 0, 0.42, 0, c2), b(3.7, 0.12, 0.74, 0, 1.29, 0, w === 1 ? C.white : c2));
        for (i = 0; i < 4; i++) l.push(b(0.6, 0.34, 0.9, -1.3 + i * 0.84, 0.76, 0, eng && i === 3 ? c : C.lamp, { g: eng && i === 3 ? 0 : 0.35 }));
        if (eng) { l.push(b(0.06, 0.44, 0.74, 1.93, 0.7, 0, C.glass), b(0.08, 0.2, 0.2, 1.93, 0.36, 0, C.lamp, { g: 1 }), b(0.4, 0.26, 0.92, 1.86, 0.04, 0, w === 1 ? C.yellow : C.dark, { rz: 0.15 })); if (w === 2) l.push(b(0.34, 0.4, 0.34, 1.1, 1.38, 0, C.dark), b(0.42, 0.1, 0.42, 1.1, 1.72, 0, C.dark)); }
      }
    }
    return l;
  }

  // ---------------- What floats ----------------
  function logOf(w, n) {
    var l = [], i, W = n - 0.12;
    if (w === 0) {       // a canal boat: painted hull, flat deck to stand on, a pointed bow and stern, a row of brass portholes
      var hull = ['#1f6f63', '#b23a3a', '#2f558f'][n % 3]; l.push(b(W - 0.24, 0.34, 0.8, 0, -0.26, 0, hull, { r: 0.08 }), b(W - 0.3, 0.05, 0.66, 0, 0.05, 0, '#e9c98f'));
      SG.forEach(function (q) { l.push(b(0.5, 0.3, 0.5, q * (W / 2 - 0.26), -0.24, 0, hull, { ry: Math.PI / 4, r: 0.05 }), b(0.12, 0.1, 0.12, q * (W / 2 - 0.1), 0.05, 0, C.gold), b(W - 0.5, 0.06, 0.05, 0, 0.06, q * 0.37, C.cream)); });
      for (i = 0; i < n; i++) l.push(b(0.14, 0.12, 0.03, i - (n - 1) / 2, -0.1, 0.4, C.gold), b(0.03, 0.012, 0.6, i - (n - 1) / 2 + 0.5 - 0.02, 0.097, 0, '#c79f62'));
    }
    else if (w === 1) { l.push(b(W, 0.26, 0.84, 0, -0.18, 0, '#a9d8f2', { r: 0.1 }), b(W - 0.24, 0.06, 0.62, 0, 0.07, 0, '#dcebf8'), b(W * 0.8, 0.14, 0.6, 0, -0.3, 0, '#9fd2f0')); }
    else if (w === 2) { for (i = 0; i < n * 2; i++) l.push(b(0.4, 0.14, 0.84, -W / 2 + 0.22 + i * (W - 0.4) / (n * 2 - 1), -0.04, 0, i % 2 ? C.wood : C.tan)); l.push(b(W - 0.1, 0.2, 0.2, 0, -0.22, 0.26, C.red), b(W - 0.1, 0.2, 0.2, 0, -0.22, -0.26, C.red)); }
    else if (w === 3) { l.push(b(W, 0.3, 0.86, 0, -0.24, 0, C.red, { tx: 1.02 }), b(W - 0.1, 0.06, 0.78, 0, 0.04, 0, C.wood), b(0.1, 0.12, 0.86, W / 2 - 0.05, 0.04, 0, C.white), b(0.1, 0.12, 0.86, -W / 2 + 0.05, 0.04, 0, C.white), b(0.12, 0.14, 0.12, W / 2 - 0.12, 0.14, 0.32, C.lamp, { g: 1 }), b(0.12, 0.14, 0.12, -W / 2 + 0.12, 0.14, -0.32, C.stop, { g: 1 })); }
    else { l.push(b(W, 0.16, 0.84, 0, -0.06, 0, C.white), b(W - 0.3, 0.02, 0.6, 0, 0.1, 0, '#b9b3e6'), b(W * 0.8, 0.12, 0.5, 0, -0.18, 0, '#6ff0ff', { g: 1 })); for (i = 0; i < n; i++) l.push(b(0.3, 0.02, 0.1, -W / 2 + 0.5 + i, 0.115, 0, C.orange)); }
    return l;
  }
  function padOf(w) {
    if (w === 0) {       // a huge fallen maple leaf: five pointed lobes and a stalk
      var L = [b(0.5, 0.07, 0.5, 0, 0, 0, '#d9512c', { ry: 0.78 })]; [[0, 0.4, 0.4], [1.15, 0.38, 0.34], [-1.15, 0.38, 0.34], [2.2, 0.3, 0.26], [-2.2, 0.3, 0.26]].forEach(function (q) { L.push(b(q[2], 0.06, q[2], Math.sin(q[0]) * q[1] * 0.78, 0.005, -Math.cos(q[0]) * q[1] * 0.78, '#e8713a', { ry: q[0] + 0.78 }), b(0.05, 0.02, q[1] * 1.1, Math.sin(q[0]) * q[1] * 0.45, 0.065, -Math.cos(q[0]) * q[1] * 0.45, '#ffc45e', { ry: -q[0], r: 0.004 })); });
      L.push(b(0.06, 0.05, 0.4, 0.04, 0.02, 0.38, '#8e3a22', { ry: 0.2 })); return L;
    }
    if (w === 1) return [b(0.84, 0.24, 0.8, 0, -0.14, 0, '#dff2ff', { ry: 0.2, tx: 0.92, tz: 0.92 }), b(0.6, 0.04, 0.56, 0, 0.09, 0, C.white, { ry: 0.5 })];
    if (w === 4) return [b(0.82, 0.1, 0.82, 0, -0.02, 0, C.grey), b(0.58, 0.04, 0.58, 0, 0.07, 0, C.white), b(0.4, 0.14, 0.4, 0, -0.14, 0, '#6ff0ff', { g: 1 })];
    return [b(0.82, 0.16, 0.82, 0, -0.08, 0, C.wood), b(0.7, 0.03, 0.7, 0, 0.07, 0, C.tan)];
  }
  var FLOAT = [b(0.9, 0.18, 0.9, 0, -0.12, 0, C.wood), b(0.9, 0.05, 0.22, 0, 0.05, 0.32, C.tan), b(0.9, 0.05, 0.22, 0, 0.05, 0, C.tan), b(0.9, 0.05, 0.22, 0, 0.05, -0.32, C.tan), b(0.14, 0.16, 0.14, 0.38, 0.06, 0.38, C.orange), b(0.14, 0.16, 0.14, -0.38, 0.06, -0.38, C.orange), b(0.7, 0.14, 0.7, 0, -0.24, 0, C.teal)];

  // ---------------- Things in the way (six to a world), and bigger scenery past the edges ----------------
  function tree(h, a, a2) { return [b(0.2, 0.4, 0.2, 0, 0, 0, C.bark), b(0.78, h * 0.55, 0.78, 0, 0.34, 0, a, { r: 0.12 }), b(0.56, h * 0.4, 0.56, 0.02, 0.34 + h * 0.5, 0, a2, { r: 0.1 })]; }
  function pine(k, snow) { var l = [b(0.18, 0.3, 0.18, 0, 0, 0, C.bark)], i; for (i = 0; i < k; i++) { var w = 0.86 - i * 0.2; l.push(b(w, 0.4, w, 0, 0.24 + i * 0.34, 0, i % 2 ? C.pine2 : C.pine, { tx: 0.6, tz: 0.6 })); if (snow) l.push(b(w * 0.62, 0.07, w * 0.62, 0, 0.61 + i * 0.34, 0, C.white)); } return l; }
  function cactus(h) { return [b(0.32, h, 0.32, 0, 0, 0, C.green, { r: 0.08 }), b(0.3, 0.18, 0.2, 0.28, h * 0.4, 0, C.green), b(0.18, 0.36, 0.18, 0.36, h * 0.42, 0, C.green), b(0.26, 0.16, 0.2, -0.26, h * 0.55, 0, C.green), b(0.18, 0.26, 0.18, -0.32, h * 0.56, 0, C.green), b(0.14, 0.09, 0.14, 0, h, 0, C.pink)]; }
  function rock(s, a, a2) { return [b(0.8 * s, 0.4 * s, 0.7 * s, 0, 0, 0, a, { tx: 0.72, tz: 0.7, r: 0.08 }), b(0.4 * s, 0.36 * s, 0.4 * s, 0.12, 0.26 * s, -0.05, a2, { tx: 0.7, tz: 0.7, ry: 0.5 })]; }
  function lampPost(c) { return [b(0.24, 0.12, 0.24, 0, 0, 0, c), b(0.09, 1.2, 0.09, 0, 0.1, 0, c), b(0.26, 0.28, 0.26, 0, 1.24, 0, C.lamp, { g: 1 }), b(0.32, 0.08, 0.32, 0, 1.52, 0, c)]; }
  function crate(c, d) { return [b(0.76, 0.7, 0.76, 0, 0, 0, c), b(0.8, 0.1, 0.8, 0, 0, 0, d), b(0.8, 0.1, 0.8, 0, 0.62, 0, d), b(0.1, 0.72, 0.8, -0.32, 0, 0, d), b(0.1, 0.72, 0.8, 0.32, 0, 0, d)]; }
  // a maple in autumn: a loose heap of turned blocks, so it never reads as a clipped bush
  function maple(h, c, c2) { return [b(0.18, 0.6 + h * 0.3, 0.18, 0, 0, 0, '#6b4433'), b(0.8, 0.5 * h + 0.16, 0.8, 0, 0.4 + h * 0.18, 0, c, { ry: 0.5, r: 0.1 }), b(0.6, 0.42 * h + 0.1, 0.6, 0.08, 0.5 + h * 0.6, -0.04, c2, { ry: 0.1, r: 0.1 }), b(0.3, 0.3, 0.3, -0.38, 0.5 + h * 0.3, 0.24, c2, { ry: 0.9 }), b(0.26, 0.26, 0.26, 0.36, 0.42 + h * 0.3, 0.22, c, { ry: 0.3 }), b(0.2, 0.02, 0.2, 0.42, 0, 0.34, c2, { ry: 0.6, r: 0.004 }), b(0.16, 0.02, 0.16, -0.4, 0, 0.4, c, { ry: 1.1, r: 0.004 })]; }
  var PROPS = [
    [maple(0.9, '#e8713a', '#f6a13c'), maple(1.35, '#c8402f', '#e2603a'), [b(0.8, 0.34, 0.8, 0, 0, 0, '#a8573f', { r: 0.06 }), b(0.66, 0.16, 0.66, 0, 0.28, 0, '#5d8f4e', { r: 0.06 }), b(0.2, 0.18, 0.2, 0.16, 0.42, 0.14, '#8a55c9'), b(0.2, 0.18, 0.2, -0.16, 0.42, -0.12, C.yellow), b(0.2, 0.18, 0.2, -0.14, 0.42, 0.18, C.pink), b(0.2, 0.18, 0.2, 0.18, 0.42, -0.16, C.white)],
      [b(0.44, 0.9, 0.4, 0, 0.06, 0, C.teal, { r: 0.08 }), b(0.54, 0.12, 0.5, 0, 0.94, 0, C.gold), b(0.54, 0.1, 0.5, 0, 0, 0, C.dark), b(0.3, 0.05, 0.06, 0, 0.72, 0.2, C.ink), b(0.24, 0.2, 0.02, 0, 0.42, 0.21, C.white)],
      [b(0.1, 0.5, 0.1, 0, 0, 0, C.dark), b(0.6, 0.07, 0.6, 0, 0.46, 0, C.cream, { ry: 0.4 }), b(0.06, 0.8, 0.06, 0, 0.5, 0, C.wood), b(1, 0.2, 1, 0, 1.15, 0, '#d8483a', { tx: 0.12, tz: 0.12 }), b(0.12, 0.13, 0.12, 0.16, 0.53, 0.12, C.white)],
      [b(0.7, 0.42, 0.42, 0, 0, 0, '#d9902f', { r: 0.12 }), b(0.44, 0.4, 0.44, 0.05, 0.36, 0, '#e8713a', { r: 0.14 }), b(0.3, 0.26, 0.3, 0.02, 0.7, 0, '#f6b04a', { r: 0.1 })]],
    [pine(3, 1), pine(4, 1), [b(0.66, 0.5, 0.66, 0, 0, 0, C.white, { r: 0.16 }), b(0.48, 0.4, 0.48, 0, 0.46, 0, C.white, { r: 0.12 }), b(0.08, 0.08, 0.22, 0, 0.6, 0.3, C.orange), b(0.52, 0.1, 0.52, 0, 0.44, 0, C.red), b(0.34, 0.2, 0.34, 0, 0.86, 0, C.ink), b(0.5, 0.05, 0.5, 0, 0.84, 0, C.ink)], rock(0.95, '#8fa3c2', C.white), [b(0.5, 0.36, 0.5, 0, 0, 0, C.bark), b(0.58, 0.12, 0.58, 0, 0.34, 0, C.white)], crate(C.teal, C.white)],
    [cactus(1), cactus(1.35), rock(1, '#c47a4a', '#d8935e'), [b(0.7, 0.3, 0.5, 0, 0, 0, C.cream, { r: 0.1 }), b(0.12, 0.14, 0.02, -0.14, 0.12, 0.26, C.ink), b(0.12, 0.14, 0.02, 0.14, 0.12, 0.26, C.ink), b(0.5, 0.12, 0.14, -0.5, 0.22, 0, C.cream, { rz: -0.5 }), b(0.5, 0.12, 0.14, 0.5, 0.22, 0, C.cream, { rz: 0.5 })],
      [b(0.1, 0.8, 0.1, 0, 0, 0, C.wood), b(0.8, 0.3, 0.08, 0.06, 0.62, 0, C.tan, { rz: 0.06 }), b(0.56, 0.24, 0.08, -0.08, 0.3, 0, C.tan, { rz: -0.08 })], [b(0.6, 0.7, 0.6, 0, 0, 0, C.orange, { r: 0.08 }), b(0.64, 0.08, 0.64, 0, 0.16, 0, C.dark), b(0.64, 0.08, 0.64, 0, 0.48, 0, C.dark)]],
    [lampPost(C.dark), crate(C.wood, C.tan), [b(0.56, 0.76, 0.56, 0, 0, 0, C.navy, { r: 0.08 }), b(0.6, 0.08, 0.6, 0, 0.14, 0, C.steel), b(0.6, 0.08, 0.6, 0, 0.54, 0, C.steel)], [b(0.5, 0.2, 0.5, 0, 0, 0, C.dark), b(0.3, 0.46, 0.3, 0, 0.16, 0, C.yellow), b(0.44, 0.16, 0.44, 0, 0.56, 0, C.dark)], [b(0.7, 0.16, 0.7, 0, 0, 0, C.tan, { r: 0.06 }), b(0.6, 0.16, 0.6, 0, 0.14, 0, C.wood, { r: 0.06 }), b(0.5, 0.16, 0.5, 0, 0.28, 0, C.tan, { r: 0.06 })], [b(0.86, 0.6, 0.8, 0, 0, 0, C.teal), b(0.86, 0.5, 0.76, 0, 0.62, 0, C.red)]],
    [[b(0.4, 0.5, 0.4, 0, 0, 0, '#7ef0e0', { tx: 0.5, tz: 0.5, g: 0.35 }), b(0.28, 0.9, 0.28, -0.14, 0, 0.1, '#a6fff2', { tx: 0.3, tz: 0.3, rz: 0.15, g: 0.35 }), b(0.24, 0.6, 0.24, 0.2, 0, -0.12, '#5fd9d0', { tx: 0.3, tz: 0.3, rz: -0.25, g: 0.35 })], crate('#5a4f94', '#ffd23f'), [b(0.5, 0.14, 0.5, 0, 0, 0, C.dark), b(0.12, 0.5, 0.12, 0, 0.12, 0, C.grey), b(0.8, 0.1, 0.8, 0, 0.62, 0, C.white, { rx: 0.5 }), b(0.12, 0.3, 0.12, 0, 0.7, 0.12, C.orange, { rx: 0.5 })], [b(0.7, 0.24, 0.7, 0, 0, 0, C.white), b(0.6, 0.06, 0.6, 0, 0.22, 0, C.brown), b(0.16, 0.6, 0.16, 0, 0.26, 0, C.purple), b(0.6, 0.3, 0.6, 0, 0.76, 0, C.pink, { r: 0.12 })], [b(0.6, 0.86, 0.5, 0, 0, 0, C.white), b(0.44, 0.3, 0.04, 0, 0.48, 0.25, '#37d5d6', { g: 0.7 }), b(0.44, 0.1, 0.04, 0, 0.28, 0.25, C.orange)], rock(0.95, '#6d64a4', '#8b82c4')]
  ];
  // a tall canal house: stepped gable, rows of windows
  function gable(c, t) { var l = [b(2.2, 2.6, 1.7, 0, 0, 0, c), b(2.3, 0.14, 1.8, 0, 2.56, 0, t), b(1.6, 0.5, 1.7, 0, 2.66, 0, c), b(1.7, 0.1, 1.8, 0, 3.12, 0, t), b(0.9, 0.5, 1.7, 0, 3.2, 0, c), b(1, 0.12, 1.8, 0, 3.66, 0, t), b(0.5, 0.95, 0.06, -0.6, 0, 0.86, '#2f5d4f')], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) if (i || j) l.push(b(0.42, 0.56, 0.05, i * 0.66 - 0.66, 0.3 + j * 1.2, 0.86, C.lamp, { g: 0.2 }), b(0.52, 0.08, 0.1, i * 0.66 - 0.66, 0.22 + j * 1.2, 0.88, t)); return l; }
  function house(c, r, o) { return [b(2.4, 1.7, 1.7, 0, 0, 0, c), b(2.7, 0.8, 2, 0, 1.7, 0, r, { tx: 0.5, tz: 0.7 }), b(0.5, 0.9, 0.05, -0.5, 0, 0.86, C.wood), b(0.6, 0.5, 0.05, 0.5, 0.7, 0.86, C.lamp, { g: o || 0.15 }), b(0.05, 0.5, 0.6, -1.21, 0.7, 0, C.lamp, { g: o || 0.15 }), b(0.05, 0.5, 0.6, 1.21, 0.7, 0, C.lamp, { g: o || 0.15 }), b(0.34, 0.8, 0.34, 0.6, 2, 0.1, C.brown)]; }
  var DECO = [
    [maple(1.8, '#d9512c', '#f08a3c'), maple(1.25, '#e79a2c', '#f9c24e'), gable('#b5533f', C.cream), gable('#33596b', C.cream)],
    [pine(4, 1), pine(5, 1), house('#c98f62', '#f4f8ff', 0.6), rock(1.8, '#8fa3c2', C.white)],
    [cactus(1.8), rock(2, '#c97f4d', '#dd9c66'), [b(2.6, 1.6, 2, 0, 0, 0, '#c4744a', { tx: 0.86, tz: 0.86 }), b(2.1, 0.7, 1.5, 0, 1.6, 0, '#d98f5e', { tx: 0.86, tz: 0.86 }), b(1.7, 0.4, 1.1, 0, 2.3, 0, '#e8ab74')], [b(0.12, 2.4, 0.12, -0.3, 0, 0, C.wood), b(0.12, 2.4, 0.12, 0.3, 0, 0, C.wood), b(1.5, 0.3, 0.3, 0, 2.2, 0, C.white, { rz: 0.5 }), b(0.3, 1.5, 0.3, 0, 1.6, 0.02, C.white, { rz: 0.5 })]],
    [[b(2.6, 1, 1, 0, 0, 0, C.red), b(2.6, 1, 1, 0.2, 1.02, 0, C.teal), b(2.6, 1, 1, -0.1, 2.04, 0, C.orange)], lampPost(C.dark).map(function (q) { return b(q.s[0] * 1.3, q.s[1] * 1.7, q.s[2] * 1.3, q.p[0], q.p[1] * 1.7, q.p[2], q.c, q.o); }), house('#5a6296', '#3a4170', 0.9), [b(0.3, 4, 0.3, -0.7, 0, 0, C.yellow), b(0.3, 4, 0.3, 0.7, 0, 0, C.yellow), b(4, 0.3, 0.5, -0.8, 4, 0, C.yellow), b(0.06, 1.6, 0.06, -2.3, 2.4, 0, C.dark), b(0.5, 0.4, 0.5, -2.3, 2, 0, C.orange), b(0.2, 0.2, 0.2, 1, 4.3, 0, C.stop, { g: 1 })]],
    [[b(2.2, 0.5, 2.2, 0, 0, 0, C.white), b(1.9, 1, 1.9, 0, 0.5, 0, '#8fe6f0', { tx: 0.6, tz: 0.6, g: 0.3, r: 0.2 }), b(0.6, 0.6, 0.2, 0, 0, 1.12, C.purple)], [b(0.9, 0.4, 0.9, 0, 0, 0, C.dark), b(0.16, 2.6, 0.16, 0, 0.3, 0, C.grey), b(0.3, 0.3, 0.3, 0, 2.9, 0, C.stop, { g: 1 })], [b(0.9, 2.4, 0.9, 0, 0.4, 0, C.white, { r: 0.2 }), b(0.7, 0.8, 0.7, 0, 2.8, 0, C.pink, { tx: 0.2, tz: 0.2 }), b(1.7, 0.7, 0.12, 0, 0.1, 0, C.pink, { tx: 0.5 }), b(0.12, 0.7, 1.7, 0, 0.1, 0, C.pink, { tz: 0.5 }), b(0.4, 0.4, 0.05, 0, 2, 0.44, C.glass)], rock(1.8, '#6d64a4', '#8b82c4')]
  ];

  // ---------------- Bits of the course ----------------
  var BITS = {
    coin: [b(0.36, 0.36, 0.1, 0, 0.12, 0, C.gold, { r: 0.05 }), b(0.2, 0.2, 0.13, 0, 0.2, 0, '#ffe27a', { g: 0.3 })],
    gem: [b(0.44, 0.44, 0.44, 0, 0.12, 0, C.red, { r: 0.05 }), b(0.46, 0.46, 0.1, 0, 0.11, 0, C.gold), b(0.1, 0.46, 0.46, 0, 0.11, 0, C.gold), b(0.24, 0.12, 0.1, 0, 0.56, 0, C.gold)],
    snowtile: [b(0.94, 0.1, 0.94, 0, -0.1, 0, '#d9e3f3')],
    quick: [b(0.92, 0.03, 0.92, 0, -0.02, 0, '#d59c4c', { r: 0.01 }), b(0.62, 0.03, 0.62, 0, 0, 0, '#c78a3d', { r: 0.01, ry: 0.4 }), b(0.3, 0.03, 0.3, 0, 0.02, 0, '#b27730', { r: 0.01, ry: 0.9 })],
    firm: [b(0.86, 0.1, 0.86, 0, -0.05, 0, '#cfa38a', { r: 0.04 }), b(0.4, 0.02, 0.3, 0.1, 0.05, 0, '#e0bba4')],
    launch: [b(0.92, 0.12, 0.92, 0, -0.02, 0, C.dark), b(0.74, 0.08, 0.74, 0, 0.08, 0, '#57e389', { g: 0.8 }), b(0.14, 0.03, 0.4, 0.12, 0.16, 0, C.white, { ry: 0.7, g: 0.4 }), b(0.14, 0.03, 0.4, -0.12, 0.16, 0, C.white, { ry: -0.7, g: 0.4 })],
    chev: [b(0.1, 0.02, 0.5, 0, 0, 0.17, '#ffd23f', { ry: 0.6, r: 0.005, g: 0.35 }), b(0.1, 0.02, 0.5, 0, 0, -0.17, '#ffd23f', { ry: -0.6, r: 0.005, g: 0.35 })],
    post: [b(0.26, 0.12, 0.26, 0, 0, 0, C.dark), b(0.1, 1.5, 0.1, 0, 0, 0, C.dark), b(0.34, 0.96, 0.26, 0, 1.2, 0, C.ink)],
    lampR: [b(0.2, 0.2, 0.06, 0, 1.88, 0.13, C.stop, { g: 1 }), b(0.2, 0.2, 0.06, 0, 1.88, -0.13, C.stop, { g: 1 })],
    lampY: [b(0.2, 0.2, 0.06, 0, 1.58, 0.13, C.yellow, { g: 1 }), b(0.2, 0.2, 0.06, 0, 1.58, -0.13, C.yellow, { g: 1 })],
    lampG: [b(0.2, 0.2, 0.06, 0, 1.28, 0.13, C.go, { g: 1 }), b(0.2, 0.2, 0.06, 0, 1.28, -0.13, C.go, { g: 1 })],
    signal: [b(0.26, 0.12, 0.26, 0, 0, 0, C.dark), b(0.1, 1.3, 0.1, 0, 0, 0, C.white), b(0.9, 0.14, 0.06, 0, 1.36, 0, C.white, { rz: 0.7 }), b(0.9, 0.14, 0.07, 0, 1.36, 0, C.red, { rz: -0.7 }), b(0.66, 0.24, 0.16, 0, 0.88, 0, C.ink)],
    flashA: [b(0.18, 0.18, 0.2, -0.2, 0.91, 0, C.stop, { g: 1 })], flashB: [b(0.18, 0.18, 0.2, 0.2, 0.91, 0, C.stop, { g: 1 })],
    flag: [b(0.06, 1.1, 0.06, 0, 0, 0, C.white), b(0.5, 0.32, 0.05, 0.27, 0.76, 0, P, t1)],
    line: [b(13, 0.02, 0.1, 0, 0, 0, P, { t: 1, r: 0.004 })],
    // the way into the next world: posts with short arms at the sides and a painted band to hop over, never a beam across, which would hide the rows behind it
    gate: (function () { var l = [], i; SG.forEach(function (q) { l.push(b(0.5, 2.5, 0.5, q * 7, 0, 0, P, t1), b(1.7, 0.6, 0.3, q * 6.6, 2.5, 0, P, t1), b(1.9, 0.12, 0.42, q * 6.6, 3.1, 0, C.white), b(0.62, 0.16, 0.62, q * 7, 0, 0, C.white)); }); for (i = 0; i < 13; i++) l.push(b(0.5, 0.02, 0.34, i - 6.25, 0, 0.17, P, { t: 1, r: 0.004 }), b(0.5, 0.02, 0.34, i - 5.75, 0, 0.17, C.white, { r: 0.004 }), b(0.5, 0.02, 0.34, i - 6.25, 0, -0.17, C.white, { r: 0.004 }), b(0.5, 0.02, 0.34, i - 5.75, 0, -0.17, P, { t: 1, r: 0.004 })); return l; })(),
    finish: (function () { var l = [b(0.5, 2.6, 0.5, -7, 0, 0, C.ink), b(0.5, 2.6, 0.5, 7, 0, 0, C.ink), b(14.6, 0.9, 0.3, 0, 2.6, 0, C.white)], i, j; for (i = 0; i < 24; i++) for (j = 0; j < 2; j++) if ((i + j) % 2) l.push(b(0.6, 0.45, 0.34, -6.9 + i * 0.6, 2.6 + j * 0.45, 0, C.ink, { r: 0.01 })); for (i = 0; i < 26; i++) for (j = 0; j < 2; j++) l.push(b(0.5, 0.02, 0.5, -6.25 + i * 0.5, 0, j * 0.5 - 0.25, (i + j) % 2 ? C.ink : C.white, { r: 0.004 })); return l; })(),
    beam: null
  };
  // The sweeper: a street-cleaning machine as wide as the road, with a brush roller along the front (which way it's going: -z)
  var SWEEP = (function () {
    var l = [b(14.4, 0.9, 1.9, 0, 0.5, 1.2, C.yellow, { r: 0.1 }), b(14.5, 0.24, 2, 0, 0.62, 1.2, C.ink), b(14.4, 0.2, 0.5, 0, 0.9, 0.1, C.orange), b(3, 1.3, 1.5, 0, 1.4, 1.3, C.yellow, { r: 0.1 }), b(2.7, 0.7, 0.1, 0, 1.8, 0.52, C.glass), b(3.2, 0.16, 1.7, 0, 2.7, 1.3, C.orange), b(0.4, 0.3, 0.4, 0, 2.86, 1.3, C.orange, { g: 1 })], i;
    for (i = 0; i < 14; i++) l.push(b(0.5, 0.26, 0.05, -6.5 + i, 0.98, 0.22, i % 2 ? C.ink : C.white, { rz: 0.5 }));
    [-4.4, 4.4].forEach(function (x) { l.push(b(1.6, 1.1, 1.3, x, 1.4, 1.3, C.orange, { r: 0.1 }), b(0.5, 0.5, 0.12, x, 1, 0.12, C.lamp, { g: 1 }), b(0.24, 1, 0.24, x, 2.4, 1.6, C.steel)); });
    // a cheerful, slightly worrying face
    l.push(b(0.34, 0.34, 0.08, -0.5, 1.98, 0.46, C.white), b(0.34, 0.34, 0.08, 0.5, 1.98, 0.46, C.white), b(0.16, 0.16, 0.1, -0.44, 2.0, 0.44, C.ink), b(0.16, 0.16, 0.1, 0.44, 2.0, 0.44, C.ink), b(1.2, 0.12, 0.08, 0, 1.52, 0.48, C.ink));
    return l;
  })();
  var BRUSH = (function () { var l = [b(14.2, 0.3, 0.3, 0, -0.15, 0, C.steel)], i, a; for (i = 0; i < 28; i++) { a = i * 0.9; l.push(b(0.42, 1, 0.16, -6.75 + i * 0.5, -0.5, 0, i % 2 ? C.teal : '#7be0d2', { rx: a }), b(0.42, 1, 0.16, -6.75 + i * 0.5, -0.5, 0, i % 2 ? '#7be0d2' : C.teal, { rx: a + PI / 2 })); } return l; })();

  // ---------------- Ground: one strip a row, 64 long ----------------
  function strip(y, h, c, o) { return b(64, h, 1.001, 0, y - h, 0, c, Object.assign({ r: 0.002 }, o)); }
  var GROUND = {
    grass: [b(13.2, 0.6, 1.001, 0, -0.6, 0, P, { t: 1, r: 0.002 }), b(25.4, 0.6, 1.001, -19.3, -0.52, 0, '#d8dfd0', { t: 1, r: 0.002 }), b(25.4, 0.6, 1.001, 19.3, -0.52, 0, '#d8dfd0', { t: 1, r: 0.002 })],
    road: [strip(-0.06, 0.5, P, t1)],
    dash: (function () { var l = [], i; for (i = -10; i <= 10; i++) l.push(b(0.9, 0.02, 0.09, i * 2.2, -0.062, -0.5, '#f1ead8', { r: 0.004 })); return l; })(),
    kerb: [b(64, 0.12, 0.1, 0, -0.12, 0, P, { t: 1, r: 0.02 })],
    rail: (function () { var l = [strip(-0.08, 0.5, '#b8ab9c', t1)], i; for (i = -28; i <= 28; i++) l.push(b(0.3, 0.06, 0.86, i * 0.8, -0.1, 0, C.brown, { r: 0.01 })); l.push(b(64, 0.09, 0.08, 0, -0.06, 0.28, C.grey, { r: 0.01 }), b(64, 0.09, 0.08, 0, -0.06, -0.28, C.grey, { r: 0.01 })); return l; })(),
    ice: [b(13.2, 0.5, 1.001, 0, -0.56, 0, '#a5dcf4', { r: 0.002 }), b(25.4, 0.6, 1.001, -19.3, -0.52, 0, '#d8dfe8', { t: 1, r: 0.002 }), b(25.4, 0.6, 1.001, 19.3, -0.52, 0, '#d8dfe8', { t: 1, r: 0.002 }), b(1.6, 0.01, 0.07, -3, -0.06, 0.1, '#e8f8ff', { ry: 0.3, r: 0.002 }), b(1, 0.01, 0.06, 1.4, -0.06, -0.2, '#e8f8ff', { ry: 0.3, r: 0.002 }), b(1.8, 0.01, 0.07, 4.4, -0.06, 0.2, '#e8f8ff', { ry: 0.3, r: 0.002 })],
    belt: [strip(-0.06, 0.5, '#453d6e'), b(64, 0.1, 0.1, 0, -0.08, 0.46, C.grey, { r: 0.01 }), b(64, 0.1, 0.1, 0, -0.08, -0.46, C.grey, { r: 0.01 })]
  };

  window.RHModels = { b: b, mesh: mesh, C: C, WORLDS: WORLDS, V: V, trainOf: trainOf, logOf: logOf, padOf: padOf, FLOAT: FLOAT, PROPS: PROPS, DECO: DECO, BITS: BITS, SWEEP: SWEEP, BRUSH: BRUSH, GROUND: GROUND, pine: pine, tree: tree };
})();
