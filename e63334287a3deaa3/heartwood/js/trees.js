/*
 * Idle Woodshop Tycoon's woods, made with craft.js: the nine trees you fell, their stumps and logs, the flowers, bushes, rocks,
 * ice and crystals round the camp, and the plainer trees of the forest beyond the fences.
 *
 * M.tree(sp, seed) keeps the parts world.js moves: fell (the whole tree, turning at its foot), crown (sways), stump and
 * stumpTop, notch (the cut) and notchM, plus size, rad, ny and trunkH, the same numbers as always, so the axe lands, the
 * labels float and the logs drop where they did. Trees of one kind come in three shapes, shared by every tree of that kind.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft;
  var LOOK = {
    pine: { trunk: '#9a5b2e', crowns: ['#3fcf5a', '#5be36f', '#2fb64c'], h: 1, size: 1 },
    oak: { trunk: '#8b5530', crowns: ['#86d93a', '#a6ec4c', '#6cc22c'], h: 1.15, size: 1.2 },
    maple: { trunk: '#7d4a2b', crowns: ['#ff7a45', '#ff5d8f', '#ffb13b', '#ff8fb4'], h: 1.25, size: 1.2 },
    redwood: { trunk: '#b8562e', crowns: ['#27b673', '#3ad08a', '#1f9e62'], h: 2.2, size: 2.2 },
    cherry: { trunk: '#5e2b2b', crowns: ['#ff8fb4', '#ffb3c9', '#ff6fa0'], h: 1.15, size: 1.2 },
    golden: { trunk: '#5a4210', crowns: ['#ffd23f', '#ffe066', '#ffbf1f'], h: 1.35, size: 1.2 },
    // the far woods: a snow-laden fir, a charred tree with a crown like flames, a slim tree with a star on top
    frost: { trunk: '#7a8fb0', crowns: ['#3fb0d8', '#57c2e6', '#2f9cc6'], h: 1.45, glow: '#0a2a3d', size: 1.45 },
    ember: { trunk: '#3a2622', crowns: ['#ff7a3d', '#ff5a36', '#ffb13b'], h: 1.4, glow: '#7a2200', size: 1.45 },
    star: { trunk: '#3b2a6b', crowns: ['#b79bff', '#9b7bff', '#d2c1ff'], h: 1.7, glow: '#3b1f8a', size: 1.6 }
  };
  // how thick the trunk is where the axe lands, how high that is, how wide the stump
  var CUT = { redwood: [0.55, 0.95, 0.6], ember: [0.3, 0.55, 0.36], pine: [0.22, 0.55, 0.28], star: [0.22, 0.55, 0.28] };
  function lite() { return !!HW.lite; }

  // ---------------------------------------------------------------- the shapes. b: { trunk, crown, glow (what shines) }
  var DRAW = {
    pine: function (b, sh, r) {
      b.trunk.trunk(0.22, 1.5, { c: '$trunk', seg: lite() ? 7 : 10, seed: sh + 2, flare: 0.75 });
      var n = lite() ? 8 : 10, q = { side: !lite() };
      [[0.55, 1.28, 1.35], [1.12, 1.08, 1.25], [1.68, 0.86, 1.12], [2.2, 0.6, 1.2]].forEach(function (t, i) { b.crown.boughs(t[0], t[1], t[2], n - i, { c: '$leaf', seed: sh * 9 + i, side: q.side, k: 0.9 + i * 0.07 }); });
      // a few cones hanging from the tips
      if (!lite()) for (var i = 0; i < 5; i++) { var a = i * 2.3 + sh, y = 0.62 + (i % 3) * 0.56, R = [1.02, 0.86, 0.68][i % 3]; b.crown.ball(0.055, 0.1, 0.055, { x: Math.sin(a) * R, y: y - 0.02, z: Math.cos(a) * R, seg: 6, rows: 4, c: '#8b5530' }); }
      void r;
    },
    frost: function (b, sh) {
      b.trunk.trunk(0.26, 2, { c: '$trunk', seg: lite() ? 7 : 10, seed: sh + 5, flare: 0.7, root: 14 });
      var n = lite() ? 8 : 10, T = [[0.95, 1.5, 1.5], [1.75, 1.22, 1.4], [2.52, 0.92, 1.35], [3.28, 0.58, 1.4]];
      T.forEach(function (t, i) {
        b.glow.boughs(t[0], t[1], t[2], n - i, { c: '$leaf', seed: sh * 9 + i, side: !lite(), k: 0.9 + i * 0.05 });
        // snow lies thick along each layer, in the shape of the boughs under it
        b.crown.boughs(t[0] + t[2] * 0.3, t[1] * 0.74, t[2] * 0.82, n - i, { c: '#ffffff', seed: sh * 9 + i, side: !lite(), k: 0.96, cut: 0.62, under: false });
      });
      if (!lite()) for (var i = 0; i < 9; i++) { var a = i * 2.4 + sh, R = 1.36, L = 0.16 + (i % 3) * 0.06; b.glow.lathe([[0, -L], [0.028, 0]], 5, { x: Math.sin(a) * R, y: 1.0, z: Math.cos(a) * R, c: '#d8f4ff' }); }
    },
    redwood: function (b, sh) {
      // a tall fluted trunk with a scorched hollow at its foot
      var seg = lite() ? 10 : 18;
      b.trunk.trunk(0.55, 6.4, { c: '$trunk', seg: seg, seed: sh + 4, flare: 0.62, lobes: 6, root: 9, taper: 0.4, ys: [0, 0.03, 0.09, 0.2, 0.42, 0.7, 1], wob: 0.03 });
      if (!lite()) { b.trunk.ball(0.2, 0.42, 0.12, { y: 0.4, z: 0.62, rx: -0.22, seg: 9, rows: 6, c: '#5a2414', k: 0.7 }); [[1.1, 1.7], [2.9, 2.2], [4.6, 1.5], [5.6, 2.6]].forEach(function (q) { b.trunk.ball(0.09, 0.07, 0.07, { x: Math.sin(q[0]) * 0.5, y: q[1], z: Math.cos(q[0]) * 0.5, seg: 6, rows: 4, c: '#8f3d1e' }); }); }
      // flat sprays of green in layers up the trunk
      var balls = [[0, 3.95, 0, 1.45, 0, 0.62], [1.05, 3.75, 0.35, 0.92, 0, 0.62], [-0.95, 3.85, -0.5, 1.0, 0, 0.62], [0.1, 3.7, -1.0, 0.86, 0, 0.6], [-0.2, 3.72, 1.05, 0.86, 0, 0.6], [0, 5.05, 0, 1.3, 0, 0.62], [0.75, 4.95, -0.35, 0.8, 0, 0.62], [-0.7, 4.95, 0.4, 0.82, 0, 0.62], [0.05, 6.0, 0, 1.0, 0, 0.7], [0, 6.8, 0, 0.66, 0, 0.95]];
      b.crown.crown(lite() ? balls.filter(function (q, i) { return i !== 3 && i !== 4 && i !== 6 && i !== 7; }) : balls, { c: '$leaf', seed: sh + 3, det: lite() ? 1 : 2, knobs: 9, leaves: lite() ? 20 : 90, leaf: 0.26, bump: 0.18 });
    },
    ember: function (b, sh) {
      b.trunk.trunk(0.3, 2.1, { c: '$trunk', seg: lite() ? 7 : 10, seed: sh + 6, flare: 0.95, lobes: 4, root: 7, taper: 0.62 });
      [[0.75, 1.9, 0.9, 2.5], [2.9, 1.7, 0.85, 2.45], [4.9, 1.85, 0.8, 2.6]].forEach(function (q) { var x = Math.sin(q[0]), z = Math.cos(q[0]); b.trunk.tube([[x * 0.1, q[1] - 0.35, z * 0.1, 0.13], [x * 0.45, q[1] + 0.05, z * 0.45, 0.09], [x * q[2] * 0.75, q[3], z * q[2] * 0.75, 0.05]], 6, { c: '$trunk' }); });
      // cracks that glow like coals
      [[0.5, 0.3, 0.55], [2.3, 0.5, 0.75], [3.6, 0.25, 0.6], [5.2, 0.6, 0.6]].forEach(function (q, i) {
        var R = 0.33, a = q[0], pts = []; for (var j = 0; j < 4; j++) { var y = q[1] + q[2] * j / 3, rr = R * (1 + 0.95 * Math.exp(-y / 2.1 * 7) * 0.8) * (1 - 0.1 * y) * 0.97; pts.push([Math.sin(a + (j % 2 ? 0.14 : -0.1)) * rr, y, Math.cos(a + (j % 2 ? 0.14 : -0.1)) * rr, j === 0 || j === 3 ? 0.012 : 0.03]); }
        b.lamp.tube(pts, 4, { c: i % 2 ? '#ffb13b' : '#ff7a3d', open: true });
      });
      // a crown of tongues of flame
      var r = C.rng(sh + 21), F = [[0, 2.35, 0, 0.95, 2.5, 0], [0.62, 2.15, 0.28, 0.66, 1.75, 1], [-0.6, 2.2, -0.24, 0.7, 1.9, 2], [0.12, 2.2, -0.66, 0.6, 1.6, 1], [-0.2, 2.1, 0.66, 0.6, 1.5, 2], [0.36, 2.9, 0.16, 0.46, 1.5, 2], [-0.36, 3.0, 0.1, 0.42, 1.35, 1]];
      F.forEach(function (f, i) {
        if (lite() && i > 4) return;
        var bx = (r() - 0.5) * 0.3, bz = (r() - 0.5) * 0.3, R = f[3], H = f[4], seg = lite() ? 7 : 10, cc = ['$leaf', '$leaf2', '$leaf3'][f[5]];
        b.glow.tube([[f[0], f[1] - H * 0.22, f[2], R * 0.35, 0.62], [f[0], f[1], f[2], R * 0.86, 0.78], [f[0], f[1] + H * 0.2, f[2], R, 0.95], [f[0] + bx * 0.4, f[1] + H * 0.42, f[2] + bz * 0.4, R * 0.74, 1.08], [f[0] + bx, f[1] + H * 0.62, f[2] + bz, R * 0.36, 1.25], [f[0] + bx * 0.6, f[1] + H * 0.8, f[2] + bz * 0.6, 0.02, 1.5]], seg, { c: cc, rf: function (a) { return 1 + 0.1 * Math.cos(a * 3 + i); } });
      });
      for (var i = 0; i < (lite() ? 0 : 8); i++) { var a = i * 2.4, R = 1.0 + 0.2 * (i % 3); b.lamp.ball(0.045, 0.07, 0.045, { x: Math.sin(a) * R, y: 1.9 + (i % 4) * 0.55, z: Math.cos(a) * R, seg: 5, rows: 4, c: '#ffe08a' }); }
    },
    star: function (b, sh) {
      // a slim trunk that turns as it climbs
      var pts = [], i; for (i = 0; i <= 6; i++) { var t = i / 6; pts.push([Math.sin(t * 5 + sh) * 0.09 * t, t * 2.7, Math.cos(t * 5 + sh) * 0.09 * t, 0.2 * (1 - 0.35 * t) * (i === 0 ? 1.5 : i === 1 ? 1.08 : 1), 0.8 + 0.3 * t]); }
      b.trunk.tube(pts, lite() ? 7 : 10, { c: '$trunk', open: true, rf: function (a, j) { return 1 + 0.13 * Math.cos(a * 4 + j * 0.9); } });
      b.glow.crown([[0, 3.0, 0, 1.08], [0.68, 2.62, 0.25, 0.7], [-0.62, 2.7, -0.25, 0.74], [0.1, 2.6, -0.7, 0.62], [-0.15, 2.55, 0.68, 0.62]], { c: '$leaf', seed: sh + 8, det: lite() ? 1 : 2, knobs: 10, leaves: lite() ? 14 : 70, leaf: 0.2, lc: ['$leaf3', '#ffffff'] });
      // a gold star on top, and small ones caught in the leaves
      b.lamp.slab(C.star(5, 0.46, 0.2), 0.16, { y: 4.42, c: '#fff3a0', r: 0.05 }); b.lamp.slab(C.star(5, 0.46, 0.2), 0.16, { y: 4.42, ry: Math.PI / 2, c: '#ffe066', r: 0.05 });
      var sk = b.glow.skin, r = C.rng(sh + 31); for (i = 0; i < (lite() ? 4 : 11); i++) { var q = sk[Math.floor(r() * sk.length)]; b.lamp.slab(C.star(5, 0.1, 0.045), 0.03, { x: q[0][0] + q[1][0] * 0.05, y: q[0][1] + q[1][1] * 0.05, z: q[0][2] + q[1][2] * 0.05, ry: Math.atan2(q[1][0], q[1][2]), rx: -Math.asin(Math.max(-1, Math.min(1, q[1][1]))), order: 'YXZ', c: '#fff3a0' }); }
    }
  };
  // the round-headed trees: oak, maple, cherry, golden
  function broad(sp) {
    return function (b, sh) {
      var L = LOOK[sp], H = 1.3 * L.h, tall = sp === 'maple', k = L.h * 0.9, r = C.rng(sh + 13), few = lite();
      b.trunk.trunk(0.26, H * 1.05, { c: '$trunk', seg: few ? 7 : 11, seed: sh + 1, flare: 0.72, lobes: sp === 'cherry' ? 3 : 5, root: 9, wob: sp === 'cherry' ? 0.14 : 0.05, taper: 0.74 });
      // limbs that reach up into the leaves
      (few ? [0.6, 3.6] : [0.6, 2.6, 4.7]).forEach(function (a, i) { var x = Math.sin(a + sh), z = Math.cos(a + sh), R = 0.62 + 0.1 * i; b.trunk.tube([[x * 0.08, H * 0.66, z * 0.08, 0.13], [x * R * 0.55, H * 0.98, z * R * 0.55, 0.1], [x * R, H * 1.32, z * R, 0.06]], few ? 5 : 7, { c: '$trunk' }); });
      if (!few && sp === 'oak') b.trunk.ball(0.1, 0.13, 0.06, { x: 0.05, y: 0.8, z: 0.245, seg: 8, rows: 5, c: '#5e3719', k: 0.75 });
      var B = tall ? [[0, 2.45, 0, 1.2], [0.8, 2.15, 0.25, 0.84], [-0.76, 2.2, -0.2, 0.9], [0.12, 3.2, -0.08, 0.82, '$leaf2'], [0.15, 2.1, -0.85, 0.74], [-0.2, 2.05, 0.86, 0.76]]
        : [[0, 2.2, 0, 1.1], [0.78, 1.92, 0.28, 0.8], [-0.74, 1.98, -0.22, 0.85], [0.06, 2.88, 0.02, 0.76], [0.2, 1.9, -0.82, 0.72], [-0.22, 1.86, 0.84, 0.74]];
      B = B.map(function (q, i) { var w = 1 + (r() - 0.5) * 0.12; return [q[0] + (r() - 0.5) * 0.14, q[1] * k + (r() - 0.5) * 0.1, q[2] + (r() - 0.5) * 0.14, q[3] * w, q[4] || 0, 0.9]; });
      b.crown.crown(few ? B.slice(0, 4) : B, { c: '$leaf', seed: sh * 5 + 2, det: few ? 1 : 2, knobs: sp === 'cherry' ? 13 : 11, bump: 0.17, leaves: few ? 26 : 120, leaf: sp === 'maple' ? 0.27 : 0.22, lc: sp === 'maple' ? ['$leaf2', '$leaf3'] : sp === 'golden' ? ['#fff3a0', '$leaf3'] : ['$leaf3'] });
      if (few || sp === 'oak' || sp === 'maple') {
        if (!few && sp === 'oak') hang(b.crown, 9, r, function (q) { b.crown.ball(0.06, 0.08, 0.06, { x: q[0], y: q[1] - 0.05, z: q[2], seg: 6, rows: 4, c: '#d99a52' }).ball(0.068, 0.045, 0.068, { x: q[0], y: q[1] + 0.005, z: q[2], seg: 6, rows: 3, c: '#7d4a22' }); });
        return;
      }
      if (sp === 'cherry') hang(b.crown, 46, r, function (q, n) { blossom(b.crown, q, n, 0.11 + r() * 0.05, r() < 0.6 ? '#ffffff' : '#ffd6e4', r); });
      if (sp === 'golden') hang(b.crown, 12, r, function (q, n) { b.lamp.ball(0.085, 0.085, 0.085, { x: q[0] + n[0] * 0.05, y: q[1] + n[1] * 0.05 - 0.03, z: q[2] + n[2] * 0.05, seg: 7, rows: 5, c: '#fff0a0', kf: function (x, y) { return 0.86 + 0.24 * y; } }); });
    };
  }
  function hang(b, n, r, fn) { var sk = b.skin.slice(); for (var i = 0, t = 0; i < n && t < n * 9; t++) { var q = sk[Math.floor(r() * sk.length)]; if (q[1][1] < -0.3) continue; fn(q[0], q[1]); i++; } }
  // five petals round a yellow eye, facing n
  function blossom(b, p, n, s, c, r) {
    b.put({ x: p[0] + n[0] * 0.03, y: p[1] + n[1] * 0.03, z: p[2] + n[2] * 0.03, ry: Math.atan2(n[0], n[2]), rx: -Math.asin(Math.max(-1, Math.min(1, n[1]))), order: 'YXZ' }, function () {
      var t = r() * 6.28; for (var i = 0; i < 5; i++) { var a = t + i * 1.2566, u = a - 0.5, w = a + 0.5; b.face([[0, 0, 0], [Math.cos(u) * s * 0.72, Math.sin(u) * s * 0.72, s * 0.3], [Math.cos(a) * s, Math.sin(a) * s, s * 0.38], [Math.cos(w) * s * 0.72, Math.sin(w) * s * 0.72, s * 0.3]], c, [0.82, 1, 1.05, 1]); }
      b.face([[-s * 0.2, -s * 0.2, s * 0.14], [s * 0.2, -s * 0.2, s * 0.14], [0, s * 0.26, s * 0.14]], '#ffd23f');
    });
  }
  ['oak', 'maple', 'cherry', 'golden'].forEach(function (sp) { DRAW[sp] = broad(sp); });

  // ---------------------------------------------------------------- a tree
  var SHAPES = {}, GEOS = {};
  function shapes(sp, sh) {
    var k = sp + sh; if (SHAPES[k]) return SHAPES[k];
    var b = { trunk: C(), crown: C(), glow: C(), lamp: C() }; DRAW[sp](b, sh);
    return (SHAPES[k] = b);
  }
  function part(b, name, key, pal, o) {   // trees that match share one shape on the graphics card
    if (!b[name].base && !b[name].i.length) return null;
    var k = key + name; o = o || {}; o.geo = GEOS[k] || (GEOS[k] = b[name].geo(pal)); return b[name].mesh(o);
  }
  function tree(sp, seed) {
    var L = LOOK[sp], g = new THREE.Group(), r = seed || 0;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var fell = new THREE.Group(), crown = new THREE.Group(); g.add(fell); fell.add(crown);
    var ci = Math.floor(rnd() * L.crowns.length), col = L.crowns[ci], n = L.crowns.length, sh = Math.floor(rnd() * 3), b = shapes(sp, sh), key = sp + sh + ci;
    var pal = { trunk: L.trunk, leaf: col, leaf2: L.crowns[(ci + 1) % n], leaf3: L.crowns[(ci + 2) % n] };
    [['trunk', fell], ['crown', crown], ['glow', crown, { glow: L.glow }], ['lamp', sp === 'ember' ? fell : crown, { kind: 'basic' }]].forEach(function (q) { var m = part(b, q[0], key, pal, q[2]); if (m) q[1].add(m); });
    var cut = CUT[sp] || [0.26, 0.55, 0.28], rad = cut[0], ny = cut[1];
    var st = stumpOf(sp, cut[2], L.trunk); g.add(st[0], st[1]);
    // the notch the axe cuts: a pale wedge on the side facing whoever chops, growing with each hit (world.js turns it)
    var notch = new THREE.Group(); notch.position.y = ny; fell.add(notch);
    var nm = M.mesh(M.G.box, M.mat('#f3c98b'), 0, 0, rad * 0.94, false); nm.scale.set(rad * 1.3, 0.2, 0.12); nm.visible = false; notch.add(nm);
    var nd = M.mesh(M.G.box, M.mat('#6b3e1f'), 0, 0, rad * 0.88, false); nd.scale.set(rad * 0.9, 0.08, 0.1); nd.visible = false; notch.add(nd);
    g.rotation.y = rnd() * 6.28;
    g.userData = { fell: fell, crown: crown, stump: st[0], stumpTop: st[1], size: L.size, color: col, notch: notch, notchM: [nm, nd], rad: rad, ny: ny, trunkH: 1.3 * L.h };
    return g;
  }
  // a stump with roots and a ring of bark, and the pale cut face with its growth rings (world.js shows and hides both)
  var STUMPS = {};
  function stumpOf(sp, R, bark) {
    var s = STUMPS[sp];
    if (!s) {
      var a = C(), t = C(), seg = lite() ? 9 : 13, r = C.rng(7), rid = []; for (var i = 0; i <= seg; i++) rid.push(0.86 + r() * 0.26); rid[seg] = rid[0];
      a.lathe([[R * 1.05, 0, 0.7], [R, 0.1, 0.85], [R * 0.97, 0.27, 1.05], [R * 0.86, 0.31, 1.1], [R * 0.8, 0.3, 0.8]], seg, { c: bark, rf: function (an, y) { return 1 + 0.55 * Math.exp(-y * 16) * (0.5 + 0.5 * Math.cos(an * 5)); }, kf: function (an) { return rid[Math.round(an / 6.2832 * seg) % (seg + 1)]; } });
      t.lathe([[R * 0.86, 0.305], [R * 0.68, 0.312], [R * 0.66, 0.312, 0.8], [R * 0.6, 0.312, 0.8], [R * 0.58, 0.312], [R * 0.4, 0.314], [R * 0.38, 0.314, 0.82], [R * 0.32, 0.314, 0.82], [R * 0.3, 0.314], [R * 0.1, 0.316, 0.86], [0, 0.316, 0.86]], seg, { c: '#f3c98b' });
      s = STUMPS[sp] = [a, t, a.geo(), t.geo()];
    }
    return [s[0].mesh({ geo: s[2] }), s[1].mesh({ geo: s[3], shadow: false })];
  }

  // ---------------------------------------------------------------- round the camp (world.js scatters these; white parts take the colour of the spot)
  function flower() {
    var b = C(), r = C.rng(3); b.tube([[0, 0, 0, 0.016], [0.02, 0.14, 0.01, 0.014], [0, 0.26, 0, 0.012]], 4, { c: '#3aa84a', open: true });
    b.leaf([0.01, 0.06, 0], [0.7, 0.7, 0], 0.16, 0.3, '#4cc25c', 1, r); b.leaf([-0.01, 0.09, 0], [-0.7, 0.7, 0], 0.14, 0.3, '#4cc25c', 1, r);
    return [b.geo(), bloom()];
  }
  function bloom() {
    var b = C(), i; for (i = 0; i < 6; i++) { var a = i * 1.0472, u = a - 0.42, w = a + 0.42, s = 0.13; b.face([[0, 0.255, 0], [Math.sin(u) * s * 0.72, 0.3, Math.cos(u) * s * 0.72], [Math.sin(a) * s, 0.29, Math.cos(a) * s], [Math.sin(w) * s * 0.72, 0.3, Math.cos(w) * s * 0.72]], '#ffffff', [0.8, 1, 1.05, 1]); }
    b.lathe([[0.045, 0.27], [0.035, 0.31], [0, 0.32]], 6, { c: '#fff3c4', k: 1.05 }); return b.geo();
  }
  function bush() { var b = C(), q = [[0, 0.02, 0, 0.5], [0.34, -0.08, 0.12, 0.34], [-0.32, -0.06, -0.1, 0.36], [-0.05, -0.1, 0.34, 0.3]]; b.crown(lite() ? q.slice(0, 2) : q, { c: '#ffffff', seed: 4, det: 1, knobs: 9, leaves: lite() ? 6 : 22, leaf: 0.18, bump: 0.18 }); return b.geo(); }
  // a boulder: flat faces with worn edges, its foot in shade
  function rock(seed, R) {
    var b = C(), r = C.rng(seed || 5), G = C.ico(1), cut = C.spots(9, r).map(function (q) { return [q, 0.72 + r() * 0.2]; });
    var P = G.v.map(function (d) { var m = 1; cut.forEach(function (c) { var e = d[0] * c[0][0] + d[1] * c[0][1] + d[2] * c[0][2]; if (e > 0.05) m = Math.min(m, c[1] / e); }); return [d[0] * m * R * 1.12, d[1] * m * R * 0.86, d[2] * m * R]; });
    for (var i = 0; i < G.f.length; i += 3) { var q = [P[G.f[i]], P[G.f[i + 1]], P[G.f[i + 2]]], y = (q[0][1] + q[1][1] + q[2][1]) / 3 / R; b.face(q, '#ffffff', (0.86 + 0.2 * y) * (0.95 + r() * 0.1)); }
    return b.geo();
  }
  // a cluster of ice or crystal: tall six-sided points leaning out from one root
  function shards(n, h, w, seed) {
    var b = C(), r = C.rng(seed || 2);
    for (var i = 0; i < n; i++) { var a = i / n * 6.283 + r(), s = i ? 0.45 + r() * 0.35 : 1, H = h * s, R = w * (0.6 + 0.4 * s), d = i ? w * 1.1 : 0; b.lathe([[R * 0.9, -h * 0.35, 0.72], [R, H * 0.45 - h * 0.35, 0.95], [R * 0.72, H * 0.78 - h * 0.35, 1.08], [0, H - h * 0.35, 1.2]], 6, { x: Math.sin(a) * d, z: Math.cos(a) * d, rx: i ? Math.cos(a) * 0.42 : 0.06, rz: i ? -Math.sin(a) * 0.42 : 0, c: '#ffffff', hard: 0.01, kf: function (an) { return 0.9 + 0.16 * Math.cos(an * 3); } }); }
    return b.geo();
  }
  function tuft() { var b = C(), r = C.rng(6); for (var i = 0; i < 7; i++) { var a = i * 0.9 + r(), l = 0.17 + r() * 0.12, x = Math.sin(a) * 0.07, z = Math.cos(a) * 0.07, px = Math.cos(a) * 0.028, pz = -Math.sin(a) * 0.028; b.face([[x - px, 0, z - pz], [x + px, 0, z + pz], [x * 2.4, l, z * 2.4]], '#ffffff', [0.8, 0.8, 1.2]).face([[x + px, 0, z + pz], [x - px, 0, z - pz], [x * 2.4, l, z * 2.4]], '#ffffff', [0.8, 0.8, 1.2]); } return b.geo(); }
  function reeds() { var b = C(), r = C.rng(12); for (var i = 0; i < (lite() ? 5 : 9); i++) { var a = i * 2.4, R = 0.05 + 0.03 * i, l = 0.55 + r() * 0.4, x = Math.sin(a) * R, z = Math.cos(a) * R, dx = x * 0.9, dz = z * 0.9; b.strap([[x, 0, z], [x + dx * 0.3, l * 0.55, z + dz * 0.3], [x + dx, l, z + dz]], 0.035, 0.004, { c: '#5cba49', k: 0.85 + r() * 0.3 }); if (i % 3 === 0) b.tube([[x, 0, z, 0.01], [x, l * 0.95, z, 0.01]], 3, { c: '#5cba49', open: true }).tube([[x, l * 0.95, z, 0.034], [x, l * 1.2, z, 0.034]], 5, { c: '#8f5a33', pt: true }); } return b.geo(); }
  function lily() { var b = C(), i, n = 9; for (i = 0; i < n; i++) { var a = 0.35 + i / n * 5.6, a2 = 0.35 + (i + 1) / n * 5.6; b.face([[0, 0, 0], [Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.3], [Math.sin(a2) * 0.3, 0.02, Math.cos(a2) * 0.3]], '#ffffff', [0.8, i % 2 ? 1.05 : 0.95, i % 2 ? 1.05 : 0.95]); } for (i = 0; i < 7; i++) { a = i * 0.8976; b.face([[0.08, 0.02, 0.05], [0.08 + Math.sin(a - 0.3) * 0.07, 0.07, 0.05 + Math.cos(a - 0.3) * 0.07], [0.08 + Math.sin(a) * 0.11, 0.1, 0.05 + Math.cos(a) * 0.11], [0.08 + Math.sin(a + 0.3) * 0.07, 0.07, 0.05 + Math.cos(a + 0.3) * 0.07]], '#ffe3ef'); } b.ball(0.03, 0.025, 0.03, { x: 0.08, y: 0.05, z: 0.05, seg: 5, rows: 3, c: '#ffd23f' }); return b.geo(); }
  // the forest beyond the fences: whole trees in one shape each, plain enough to stand in their hundreds
  function farFir() { var b = C(); (lite() ? [[-1.75, 1.45, 2.4], [-0.4, 0.98, 2.2]] : [[-1.75, 1.5, 1.9], [-0.75, 1.15, 1.6], [0.15, 0.8, 1.7]]).forEach(function (t, i) { b.boughs(t[0], t[1], t[2], (lite() ? 5 : 6) - (i > 1 ? 1 : 0), { c: '#ffffff', seed: i + 2, side: false, k: 0.92 + i * 0.07, under: false }); }); return b.geo(); }
  function farRound() { var b = C(), q = [[0, 0, 0, 1.3], [0.7, -0.35, 0.3, 0.85], [-0.65, -0.3, -0.35, 0.9], [0, 0.75, 0, 0.8]]; b.crown(lite() ? q.slice(0, 2) : q, { c: '#ffffff', seed: 6, det: 1, knobs: 8, leaves: lite() ? 0 : 8, leaf: 0.4, bump: 0.16 }); return b.geo(); }
  function farTrunk() { var b = C(); b.trunk(0.25, 1.4, { seg: 6, c: '#ffffff', y: -0.7, flare: 0.5, ys: [0, 0.25, 1] }); return b.geo(); }

  M.TREE_LOOK = LOOK; M.tree = tree; M.stumpOf = stumpOf; M.blossom = blossom;
  M.wild = { flower: flower, bush: bush, rock: rock, shards: shards, tuft: tuft, reeds: reeds, lily: lily, farFir: farFir, farRound: farRound, farTrunk: farTrunk };
})();
