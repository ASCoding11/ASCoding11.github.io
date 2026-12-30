/*
 * Idle Woodshop Tycoon's camp, made with craft.js: the sawmill, the workshop, the market truck and its counter, the coffee stand,
 * the greenhouse, the kiln, the carving shed, the Great Lodge, the Makers' House, the Legacy tree, the forklift, the fences and the bridge,
 * and the things you carry: logs, planks, chairs and money. Boarded walls, shingled roofs, real windows and tools.
 *
 * Every model keeps what world.js moves in userData (the saw, the hammer, the belt's texture, the truck, the register,
 * the flag, the mug, the forks and seat, the sprout and gem), at the same places and sizes as always. The parts of a model
 * that stand still are ONE mesh, so a building costs a draw call or two however much is nailed to it.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft, D = HW.DATA, PI = Math.PI;
  function lite() { return !!HW.lite; }
  function dark(c, k) { return '#' + new THREE.Color(c).multiplyScalar(k).getHexString(); }
  function mix(a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }
  // THEMES (looks.js): the colours of the camp's buildings. `lamp` strings little lights along the roofs, `snow` caps them.
  var THEME = { wall1: '#e8453c', roof1: '#ffd23f', door1: '#7a2a22', wall2: '#3f8cff', roof2: '#ff7a45', door2: '#1f4fa8', trim: '#ffffff',
    van: '#ffd23f', vanTrim: '#ff9f1c', cab: '#ff5a5f', stripe: '#ff5a5f', stripe2: '#ff5d8f', wood: '#c98b4b', panel: '#ff9f1c', sign: '#ffd23f', lamp: '', snow: '' };
  function themed(t) { var o = {}, k; for (k in THEME) o[k] = t && t[k] != null ? t[k] : THEME[k]; return o; }
  function group(b, o) { var g = new THREE.Group(); g.add(b.mesh(o)); return g; }
  function lit(g, b) { if (b.i && b.i.length) g.add(b.mesh({ kind: 'basic' })); }

  // ---------------------------------------------------------------- joinery
  // a striped awning: its top edge at y = 0, z = 0, w wide along x, out by d and down by drop, with a scalloped edge
  function awning(b, w, d, drop, n, c1, c2, o) {
    b.put(o || {}, function () {
      var sw = w / n, S = lite() ? 2 : 4;
      for (var i = 0; i < n; i++) {
        var x = -w / 2 + (i + 0.5) * sw, c = i % 2 ? c2 : c1;
        b.grid(1, S, function (u, v) { return [x + (0.5 - u) * sw, -drop * (v * 0.75 + v * v * 0.25), v * d, 1.08 - 0.16 * v]; }, { c: c, two: true, flip: false });
        var e = [[x - sw / 2, -drop, d], [x - sw / 2, -drop - 0.1, d + 0.02]], q = [[x + sw / 2, -drop, d]];
        for (var j = 0; j <= 4; j++) { var a = PI * j / 4; e.push([x - Math.cos(a) * sw / 2, -drop - 0.1 - Math.sin(a) * sw * 0.32, d + 0.02]); }
        for (j = 2; j < e.length - 1; j++) b.face([[x, -drop - 0.05, d + 0.01], e[j], e[j + 1]], c, 0.92);
        b.face([e[0], e[1], [x + sw / 2, -drop - 0.1, d + 0.02], q[0]], c, 0.95);
      }
      b.box(w + 0.06, 0.06, 0.06, { y: 0.0, z: 0.0, c: '#ffffff', r: 0.015 });
    });
  }
  // a window w x h facing +z: frame, bars, glass with a slant of light, a sill, shutters and a flower box if asked
  function pane(b, gl, w, h, o) {
    var c = o.c || '#ffffff', f = 0.07;
    b.put(o, function () { b.box(w + f * 2, f, 0.09, { y: h / 2 + f / 2, c: c, r: 0.015 }).box(w + f * 2.8, f, 0.14, { y: -h / 2 - f / 2, z: 0.02, c: c, r: 0.015 }).box(f, h, 0.09, { x: -w / 2 - f / 2, c: c, r: 0.015 }).box(f, h, 0.09, { x: w / 2 + f / 2, c: c, r: 0.015 }).box(0.035, h, 0.06, { c: c, r: 0 }).box(w, 0.035, 0.06, { c: c, r: 0 });
      if (o.shut) [-1, 1].forEach(function (s) { b.box(w * 0.42, h + 0.06, 0.05, { x: s * (w / 2 + f + w * 0.23), z: 0.01, c: o.shut, r: 0.015 }); for (var i = 0; i < 4; i++) b.box(w * 0.32, 0.03, 0.02, { x: s * (w / 2 + f + w * 0.23), y: -h * 0.36 + i * h * 0.24, z: 0.045, c: o.shut, k: 0.82, r: 0 }); });
      if (o.flowers) { b.box(w + 0.16, 0.15, 0.17, { y: -h / 2 - 0.17, z: 0.1, c: '#8b5530', r: 0.025 }); for (var i = 0; i < 6; i++) { var x = -w / 2 + (i + 0.5) * w / 6; b.ball(0.07, 0.06, 0.07, { x: x, y: -h / 2 - 0.08, z: 0.1, seg: 6, rows: 4, c: '#4cc25c' }).ball(0.05, 0.045, 0.05, { x: x, y: -h / 2 - 0.03 + (i % 2) * 0.03, z: 0.12, seg: 6, rows: 4, c: ['#ff5d8f', '#ffffff', '#ffd23f'][i % 3] }); } }
    });
    gl.put(o, function () { gl.face([[-w / 2, -h / 2, 0.005], [w / 2, -h / 2, 0.005], [w / 2, h / 2, 0.005], [-w / 2, h / 2, 0.005]], o.glass || '#a9e4ff', [0.82, 0.86, 1.05, 1]).face([[-w * 0.3, -h / 2, 0.01], [-w * 0.05, -h / 2, 0.01], [w * 0.28, h / 2, 0.01], [w * 0.03, h / 2, 0.01]], o.glass ? '#fff6cf' : '#e2f7ff'); });
  }
  // a boarded door w x h facing +z, with a Z of braces, strap hinges and a handle
  function door(b, w, h, o) {
    b.put(o, function () {
      b.boards(w, h, Math.max(3, Math.round(w / 0.22)), { c: o.c, seed: 3, d: 0.06 });
      var l = Math.hypot(w * 0.86, h * 0.72), a = Math.atan2(h * 0.72, w * 0.86), t = o.trim || '#ffffff';
      [-0.4, 0.4].forEach(function (y) { b.box(w * 0.94, 0.09, 0.05, { y: y * h, z: 0.08, c: t, r: 0.012 }); }); b.box(l, 0.08, 0.045, { z: 0.078, rz: a * (o.side || 1), c: t, k: 0.96, r: 0.012 });
      b.ball(0.045, 0.045, 0.045, { x: w * 0.38 * (o.side || 1), y: -0.02, z: 0.13, seg: 7, rows: 5, c: '#ffd23f' });
    });
  }
  // the four boarded walls of a shed w x d x h standing on a foot of stones, with posts at the corners
  function walls(b, w, d, h, c, trim, seed) {
    var f = 0.24, n = lite() ? 7 : 11;
    [[0, 0, d / 2, 0, w], [w / 2, 0, 0, PI / 2, d], [0, 0, -d / 2, PI, w], [-w / 2, 0, 0, -PI / 2, d]].forEach(function (q, i) { b.put({ x: q[0], y: f + (h - f) / 2, z: q[2], ry: q[3] }, function () { b.boards(q[4] - 0.1, h - f, Math.round(n * q[4] / 3.6), { c: c, seed: seed + i, d: 0.04, kb: 0.74 }); }); });
    b.box(w - 0.06, h - f, d - 0.06, { y: f + (h - f) / 2, c: c, k: 0.55, r: 0 });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { b.box(0.17, h - f, 0.17, { x: q[0] * w / 2, y: f + (h - f) / 2, z: q[1] * d / 2, c: trim, kb: 0.84, r: 0.025 }); });
    footing(b, w, d, f, seed);
  }
  function footing(b, w, d, h, seed) {
    var r = C.rng(seed + 11), cs = ['#aab4c8', '#c0c9da', '#97a2b8', '#b7bfcf'];
    [[0, d / 2, 0, w], [w / 2, 0, 1, d], [0, -d / 2, 0, w], [-w / 2, 0, 1, d]].forEach(function (q) { for (var at = -q[3] / 2 - 0.06; at < q[3] / 2; ) { var l = 0.26 + r() * 0.26; l = Math.min(l, q[3] / 2 + 0.06 - at + 0.04); var m = at + l / 2, th = 0.2 + r() * 0.06; b.box(q[2] ? th : l - 0.02, h * (0.88 + r() * 0.2), q[2] ? l - 0.02 : th, { x: q[2] ? q[0] : m, y: h * 0.46, z: q[2] ? m : q[1], c: cs[Math.floor(r() * 4)], r: 0.05, kb: 0.78 }); at += l; } });
  }
  // snow over a roof, or lamps strung along its front eave (the shop's camp colours)
  function roofTrim(b, gl, T, w, d, y, h) {
    if (T.snow) {
      b.hip(w * 0.87, d * 0.87, y + h * 0.16, h * 0.9, { c: T.snow, rows: 3, sw: 1.1, k: 1.04, cap: T.snow, seed: 4 });
      for (var i = 0; i < 9; i++) { var L = 0.12 + 0.1 * (i % 3); b.ball(w / 17, 0.09, 0.13, { x: -w / 2 + (i + 0.5) * w / 9, y: y + 0.08, z: d / 2 + 0.02, seg: 7, rows: 4, c: T.snow }).lathe([[0, -L], [0.03, 0]], 5, { x: -w / 2 + (i + 0.5) * w / 9, y: y + 0.03, z: d / 2 + 0.09, c: '#cfeeff' }); }
    }
    if (T.lamp) { var P = []; for (var j = 0; j <= 9; j++) { var x = -w / 2 + j * w / 9, yy = y - 0.12 - 0.1 * (j % 3 ? 1 : 0); P.push([x, yy, d / 2 + 0.1, 0.012]); gl.ball(0.075, 0.095, 0.075, { x: x, y: yy - 0.09, z: d / 2 + 0.1, seg: 7, rows: 5, c: T.lamp }); } b.tube(P, 3, { c: '#3b2a1a', open: true }); }
  }
  function chimney(b, x, y, z, h, c) { var r = C.rng(5), n = Math.round(h / 0.14); for (var j = 0; j < n; j++) [[0.1, 0.09], [-0.1, 0.09], [0.1, -0.09], [-0.1, -0.09]].forEach(function (q) { b.box(0.19, 0.125, 0.17, { x: x + q[0] * (j % 2 ? 1 : 0.98), y: y + j * 0.14, z: z + q[1], c: c, k: 0.86 + r() * 0.24, r: 0.012 }); }); b.box(0.5, 0.09, 0.46, { x: x, y: y + n * 0.14, z: z, c: '#cfd6e4', r: 0.02 }); }

  // ---------------------------------------------------------------- the belt between a machine's two zones
  function stripes(c1, c2) {
    var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; var x = cv.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, 64, 64); x.fillStyle = c2; for (var i = 0; i < 2; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 13, 32); x.lineTo(i * 32, 64); x.lineTo(i * 32 + 9, 64); x.lineTo(i * 32 + 22, 32); x.lineTo(i * 32 + 9, 0); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 64, 4); x.fillRect(0, 60, 64, 4);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t;
  }
  function conveyor(len, b, x, z) {
    var tex = stripes('#3b4252', '#59627a'); tex.repeat.set(len, 1);
    b.put({ x: x, z: z }, function () {
      [-1, 1].forEach(function (s) {
        b.box(len, 0.2, 0.07, { y: 0.47, z: s * 0.52, c: '#5d6b82', r: 0.02, kb: 0.85 }).box(len, 0.05, 0.11, { y: 0.59, z: s * 0.52, c: '#8a97ad', r: 0.015 });
        for (var i = 0; i < Math.round(len / 0.5); i++) b.cyl(0.028, 0.03, 6, { x: -len / 2 + 0.25 + i * 0.5, y: 0.47, z: s * 0.565, rx: PI / 2, r: 0, c: '#ffd23f' });
        for (i = 0; i < 4; i++) { var lx = -len / 2 + 0.3 + i * (len - 0.6) / 3; b.box(0.11, 0.4, 0.09, { x: lx, y: 0.2, z: s * 0.46, c: '#3b4252', r: 0.015 }).box(0.2, 0.05, 0.18, { x: lx, y: 0.025, z: s * 0.46, c: '#2b2d42', r: 0.012 }); }
        if (!lite()) b.box(len - 0.6, 0.05, 0.05, { y: 0.16, z: s * 0.46, c: '#3b4252', r: 0 });
        b.cyl(0.12, 1.0, 10, { x: s * (len / 2), y: 0.46, rx: PI / 2, r: 0.02, c: '#8a97ad' });
      });
      b.box(len - 0.05, 0.1, 0.95, { y: 0.49, c: '#2b2d42', r: 0 });
      // the motor, with its green light
      b.box(0.42, 0.26, 0.2, { x: len / 2 - 0.62, y: 0.27, z: 0.62, c: '#ff9f1c', r: 0.04 }).cyl(0.1, 0.16, 10, { x: len / 2 - 0.62, y: 0.27, z: 0.76, rx: PI / 2, c: '#5d6b82' }).ball(0.035, 0.035, 0.03, { x: len / 2 - 0.48, y: 0.41, z: 0.66, seg: 6, rows: 4, c: '#5be36f' });
    });
    var belt = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.92), new THREE.MeshToonMaterial({ map: tex, gradientMap: HW.grad })); belt.rotation.x = -PI / 2; belt.position.set(x, 0.575, z); belt.receiveShadow = true; belt.userData.once = true;
    return belt;
  }

  // ---------------------------------------------------------------- the sawmill
  function sawmill(sd, theme) {
    var T = themed(theme), g = new THREE.Group(), q = sd.body, cx = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2, w = q[1] - q[0], d = q[3] - q[2], mx = (sd.in[0] + sd.out[0]) / 2, bz = sd.in[1] - 1.25;
    var b = C(), gl = C(), i;
    b.put({ x: cx, z: cz }, function () {
      walls(b, w, d, 2.2, T.wall1, T.trim, 20);
      b.box(w + 0.24, 0.14, d + 0.24, { y: 2.2, c: T.trim, r: 0.03 });
      door(b, 0.72, 1.62, { x: -0.37, y: 0.86, z: d / 2 + 0.04, c: T.door1, trim: T.trim, side: 1 }); door(b, 0.72, 1.62, { x: 0.37, y: 0.86, z: d / 2 + 0.04, c: T.door1, trim: T.trim, side: -1 });
      b.box(1.66, 0.12, 0.13, { y: 1.74, z: d / 2 + 0.07, c: T.trim, r: 0.02 }).box(0.1, 1.68, 0.12, { x: -0.79, y: 0.86, z: d / 2 + 0.06, c: T.trim, r: 0.02 }).box(0.1, 1.68, 0.12, { x: 0.79, y: 0.86, z: d / 2 + 0.06, c: T.trim, r: 0.02 });
      b.hip(w + 0.75, d + 0.75, 2.24, 1.32, { c: T.roof1, rows: lite() ? 5 : 7, sw: lite() ? 0.6 : 0.42, seed: 2 }); roofTrim(b, gl, T, w + 0.75, d + 0.75, 2.24, 1.32);
      // a little turret on top with a saw blade for a weathervane
      b.box(0.62, 0.42, 0.62, { y: 3.52, c: T.wall1, r: 0.02 }).box(0.74, 0.08, 0.74, { y: 3.74, c: T.trim, r: 0.015 }); b.hip(0.86, 0.86, 3.77, 0.42, { c: T.roof1, rows: 2, sw: 0.3, seed: 6 });
      for (i = 0; i < 3; i++) b.box(0.4, 0.05, 0.02, { y: 3.43 + i * 0.1, z: 0.315, c: T.trim, r: 0 });
      b.cyl(0.02, 0.5, 5, { y: 4.36, r: 0, c: '#5d6b82' }); b.slab(teeth(12, 0.2, 0.15), 0.03, { y: 4.62, c: '#e9eef5' });
    });
    [[cx - w * 0.36, 0.62], [cx + w * 0.36, 0.62]].forEach(function (p) { pane(b, gl, p[1] * 0.8, 0.55, { x: p[0], y: 1.35, z: cz + d / 2 + 0.05, c: T.trim }); });
    pane(b, gl, 0.8, 0.6, { x: cx + w / 2 + 0.05, y: 1.35, z: cz, ry: PI / 2, c: T.trim }); pane(b, gl, 0.8, 0.6, { x: cx - w / 2 - 0.05, y: 1.35, z: cz, ry: -PI / 2, c: T.trim });
    // boards stacked against the wall, and a barrel of offcuts
    if (!lite()) { for (i = 0; i < 4; i++) b.box(0.05, 1.7 - 0.12 * (i % 3), 0.24, { x: cx + w / 2 + 0.14 + i * 0.055, y: 0.82, z: cz - 0.85 + i * 0.03, rz: 0.1, c: ['#f2c77e', '#c98b4b', '#f3a96b', '#e9b56c'][i], r: 0.01 }); barrel(b, cx - w / 2 - 0.26, 0, cz + d / 2 - 0.28); }
    var belt = conveyor(sd.out[0] - sd.in[0] - 1.2, b, mx, bz); g.add(belt);
    // the big round saw stands in a slot in the belt, under a striped hood
    var saw = new THREE.Group(); saw.position.set(mx, 0.95, bz); g.add(saw);
    var s = C(); s.slab(teeth(lite() ? 14 : 22, 0.82, 0.71), 0.045, { c: '#e9eef5', r: 0.09 });
    for (i = 0; i < 5; i++) { var a = i / 5 * PI * 2; [-1, 1].forEach(function (f) { s.cyl(0.06, 0.012, 8, { x: Math.cos(a) * 0.46, y: Math.sin(a) * 0.46, z: f * 0.024, rx: PI / 2, r: 0, c: '#8a97ad' }); }); }
    s.cyl(0.2, 0.12, 14, { rx: PI / 2, c: '#ff9f1c' }).cyl(0.09, 0.17, 6, { rx: PI / 2, c: '#5d6b82' }); saw.add(s.mesh({ glow: '#1a1f27' }));
    hood(b, mx, bz);
    g.add(b.mesh()); lit(g, gl);
    g.userData = { saw: saw, belt: belt.material.map, inPt: [sd.in[0] + 0.3, bz], outPt: [sd.out[0] - 0.1, sd.out[1] - 1.1] };
    return g;
  }
  function teeth(n, R, r) { var q = []; for (var i = 0; i < n; i++) { var a = i / n * PI * 2, s = PI * 2 / n; q.push([Math.cos(a) * R, Math.sin(a) * R], [Math.cos(a + s * 0.18) * r, Math.sin(a + s * 0.18) * r], [Math.cos(a + s * 0.72) * (r + (R - r) * 0.35), Math.sin(a + s * 0.72) * (r + (R - r) * 0.35)]); } return q; }
  function hood(b, x, z) {
    b.put({ x: x, y: 0.95, z: z }, function () {
      var n = lite() ? 5 : 8, R = 0.93, i;
      for (i = 0; i < n; i++) { var a0 = PI * (0.24 + 0.52 * i / n), a1 = PI * (0.24 + 0.52 * (i + 1) / n), c = i % 2 ? '#2b2d42' : '#ffd23f', p = function (a, r, zz) { return [Math.cos(a) * r, Math.sin(a) * r, zz]; };
        b.face([p(a0, R, 0.17), p(a0, R, -0.17), p(a1, R, -0.17), p(a1, R, 0.17)], c, 1.05).face([p(a1, R - 0.28, 0.17), p(a0, R - 0.28, 0.17), p(a0, R, 0.17), p(a1, R, 0.17)], c).face([p(a0, R - 0.28, -0.17), p(a1, R - 0.28, -0.17), p(a1, R, -0.17), p(a0, R, -0.17)], c, 0.8).face([p(a1, R - 0.05, 0.16), p(a1, R - 0.05, -0.16), p(a0, R - 0.05, -0.16), p(a0, R - 0.05, 0.16)], c, 0.6); }
      [-1, 1].forEach(function (s) { b.face([[s * 0.68, 0.64, 0.17], [s * 0.68, 0.64, -0.17], [s * 0.5, 0.45, -0.17], [s * 0.5, 0.45, 0.17]].slice(0)[s > 0 ? 'slice' : 'reverse'](0), '#ffd23f', 0.7); });
      b.box(0.14, 1.15, 0.12, { y: 0.2, z: -0.6, c: '#5d6b82', r: 0.02 }).box(0.12, 0.12, 0.5, { y: 0.74, z: -0.36, c: '#5d6b82', r: 0.02 });
    });
  }
  function barrel(b, x, y, z) { b.lathe([[0.19, 0, 0.8], [0.225, 0.2], [0.23, 0.28, 1.04], [0.2, 0.52], [0.17, 0.52, 0.6], [0.17, 0.42, 0.5], [0, 0.42, 0.5]], 10, { x: x, y: y, z: z, c: '#b9743a', kf: function (a) { return 0.9 + 0.13 * Math.cos(a * 5); } }); [0.12, 0.42].forEach(function (yy) { b.lathe([[0.21, yy], [0.232, yy + 0.01], [0.232, yy + 0.05], [0.21, yy + 0.06]], 10, { x: x, y: y, z: z, c: '#5d6b82' }); }); for (var i = 0; i < 4; i++) b.box(0.05, 0.4, 0.05, { x: x + Math.cos(i * 1.7) * 0.07, y: y + 0.6, z: z + Math.sin(i * 1.7) * 0.07, rz: Math.cos(i * 2) * 0.22, rx: Math.sin(i * 2) * 0.22, c: ['#f2c77e', '#c98b4b', '#f3a96b', '#f2c77e'][i], r: 0 }); }

  // ---------------------------------------------------------------- the workshop
  function workshop(sd, theme) {
    var T = themed(theme), g = new THREE.Group(), q = sd.body, cx = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2, w = q[1] - q[0], d = q[3] - q[2], mx = (sd.in[0] + sd.out[0]) / 2, bz = sd.in[1] - 1.25;
    var b = C(), gl = C(), i;
    b.put({ x: cx, z: cz }, function () {
      walls(b, w, d, 2.3, T.wall2, T.trim, 40);
      b.box(w + 0.24, 0.14, d + 0.24, { y: 2.3, c: T.trim, r: 0.03 });
      b.hip(w + 0.75, d + 0.75, 2.34, 1.42, { c: T.roof2, rows: lite() ? 5 : 7, sw: lite() ? 0.6 : 0.42, seed: 8 }); roofTrim(b, gl, T, w + 0.75, d + 0.75, 2.34, 1.42);
      door(b, 1.05, 1.55, { x: 0.05, y: 0.84, z: d / 2 + 0.04, c: T.door2, trim: T.trim }); b.box(1.36, 0.12, 0.13, { x: 0.05, y: 1.68, z: d / 2 + 0.07, c: T.trim, r: 0.02 }); [-0.62, 0.72].forEach(function (x) { b.box(0.11, 1.62, 0.12, { x: x, y: 0.84, z: d / 2 + 0.06, c: T.trim, r: 0.02 }); });
      b.box(1.3, 0.12, 0.42, { x: 0.05, y: 0.06, z: d / 2 + 0.26, c: '#aab4c8', r: 0.03 });
      // the sign on the roof: a hammer across a saw
      b.box(1.3, 0.86, 0.1, { y: 2.98, z: d / 2 + 0.36, c: '#fffaf0', r: 0.04 }).box(1.42, 0.09, 0.14, { y: 3.42, z: d / 2 + 0.36, c: '#8b5530', r: 0.02 }).box(1.42, 0.09, 0.14, { y: 2.54, z: d / 2 + 0.36, c: '#8b5530', r: 0.02 }); [-0.68, 0.68].forEach(function (x) { b.box(0.09, 0.95, 0.14, { x: x, y: 2.98, z: d / 2 + 0.36, c: '#8b5530', r: 0.02 }); });
      b.put({ y: 2.98, z: d / 2 + 0.44 }, function () {
        b.put({ rz: 0.62 }, function () { b.box(0.085, 0.6, 0.05, { y: -0.08, c: '#c98b4b', r: 0.02 }).box(0.36, 0.15, 0.09, { x: 0.02, y: 0.24, c: '#5d6b82', r: 0.03 }).box(0.09, 0.18, 0.1, { x: -0.18, y: 0.24, c: '#3b4252', r: 0.03 }); });
        b.put({ rz: -0.62, z: -0.02 }, function () { b.slab([[-0.36, 0.05], [-0.34, -0.03], [0.26, -0.1], [0.28, 0.08]], 0.03, { c: '#c7cfdb' }).box(0.17, 0.2, 0.06, { x: 0.34, c: '#ff9f1c', r: 0.04 }); });
      });
      chimney(b, -w * 0.3, 2.7, -d * 0.18, 1.0, '#c2593a');
    });
    [[cx - w * 0.36, 1], [cx + w * 0.38, 1]].forEach(function (p) { pane(b, gl, 0.5, 0.55, { x: p[0], y: 1.38, z: cz + d / 2 + 0.05, c: T.trim, flowers: !lite() }); });
    pane(b, gl, 0.9, 0.6, { x: cx + w / 2 + 0.05, y: 1.38, z: cz + 0.2, ry: PI / 2, c: T.trim }); pane(b, gl, 0.9, 0.6, { x: cx - w / 2 - 0.05, y: 1.38, z: cz + 0.2, ry: -PI / 2, c: T.trim });
    var belt = conveyor(sd.out[0] - sd.in[0] - 1.2, b, mx, bz); g.add(belt);
    // a trip hammer that bangs over the belt, in a yellow frame
    [-1, 1].forEach(function (s) { b.box(0.17, 2.3, 0.17, { x: mx, y: 1.15, z: bz + s * 0.72, c: '#ffd23f', r: 0.025, kb: 0.85 }).box(0.34, 0.08, 0.32, { x: mx, y: 0.04, z: bz + s * 0.72, c: '#2b2d42', r: 0.015 }); if (!lite()) for (i = 0; i < 3; i++) b.box(0.178, 0.09, 0.178, { x: mx, y: 0.5 + i * 0.22, z: bz + s * 0.72, c: '#2b2d42', r: 0.02 }); });
    b.box(0.3, 0.22, 1.72, { x: mx, y: 2.32, z: bz, c: '#ffd23f', r: 0.04 }).cyl(0.09, 0.5, 10, { x: mx, y: 2.0, z: bz, rx: PI / 2, c: '#5d6b82' }).box(0.12, 0.3, 0.08, { x: mx, y: 2.13, z: bz + 0.2, c: '#ffd23f', r: 0.015 }).box(0.12, 0.3, 0.08, { x: mx, y: 2.13, z: bz - 0.2, c: '#ffd23f', r: 0.015 });
    var arm = new THREE.Group(); arm.position.set(mx, 2.0, bz); g.add(arm); var hammer = new THREE.Group(), h = C(); arm.add(hammer);
    h.box(0.12, 0.92, 0.12, { y: -0.45, c: '#a8653a', r: 0.03 }).box(0.6, 0.3, 0.3, { y: -1.0, c: '#5d6b82', r: 0.045 }).box(0.1, 0.34, 0.34, { x: -0.27, y: -1.0, c: '#3b4252', r: 0.04 }).box(0.1, 0.34, 0.34, { x: 0.27, y: -1.0, c: '#3b4252', r: 0.04 }).box(0.17, 0.16, 0.36, { y: -1.0, c: '#ffd23f', r: 0.02 }).cyl(0.13, 0.22, 10, { rx: PI / 2, c: '#3b4252' });
    hammer.add(h.mesh()); g.add(b.mesh()); lit(g, gl);
    g.userData = { hammer: hammer, belt: belt.material.map, inPt: [sd.in[0] + 0.3, bz], outPt: [sd.out[0] - 0.1, sd.out[1] - 1.1] };
    return g;
  }

  // ---------------------------------------------------------------- the market truck and its register
  function wheel(b, x, y, z, R, W, o) {
    b.put({ x: x, y: y, z: z, rz: PI / 2 }, function () {
      var n = lite() ? 10 : 16;
      b.lathe([[R * 0.55, -W / 2, 0.8], [R * 0.86, -W / 2, 0.95], [R, -W / 2 + 0.05], [R, W / 2 - 0.05], [R * 0.86, W / 2, 0.95], [R * 0.55, W / 2, 0.8]], n, { c: '#2b2d42', kf: function (a, yy) { return Math.abs(yy) < W / 2 - 0.02 ? 0.9 + 0.2 * (Math.round(a / 6.2832 * n) % 2) : 1; } });
      [-1, 1].forEach(function (s) { b.put({ rx: s < 0 ? PI : 0 }, function () { b.lathe([[R * 0.58, W / 2 - 0.015, 0.85], [R * 0.5, W / 2 - 0.05, 0.85], [R * 0.24, W / 2 - 0.03], [R * 0.2, W / 2 + 0.02, 1.06], [0, W / 2 + 0.03, 1.1]], n, { c: (o && o.hub) || '#cfd8e3' }); if (!lite()) for (var i = 0; i < 5; i++) b.cyl(R * 0.055, 0.02, 5, { x: Math.sin(i * 1.2566) * R * 0.36, y: W / 2 - 0.02, z: Math.cos(i * 1.2566) * R * 0.36, r: 0, c: '#5d6b82' }); }); });
    });
  }
  function market(md, theme) {
    var T = themed(theme), g = new THREE.Group(), q = md.body, cx = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2, w = q[1] - q[0], d = q[3] - q[2];
    var truck = new THREE.Group(); truck.position.set(cx, 0, cz); g.add(truck);
    var b = C(), gl = C(), W = w * 0.85, L = d * 0.72, z0 = -d * 0.12, i;
    // a wooden-railed box truck, its side open towards the camp
    b.box(W, 2.1, L, { x: 0.1, y: 1.62, z: z0, c: T.van, r: 0.14, kb: 0.9 });
    b.box(W + 0.05, 0.2, L + 0.06, { x: 0.1, y: 0.62, z: z0, c: T.vanTrim, r: 0.04 }).box(W + 0.03, 0.1, L + 0.04, { x: 0.1, y: 2.42, z: z0, c: T.vanTrim, r: 0.03 }).box(W * 0.8, 0.2, L + 1.3, { x: 0.1, y: 0.45, z: z0 + 0.7, c: '#2b2d42', r: 0.03 });
    // on the roof: ribs, a hatch, a vent and a rack of timber
    if (T.snow) b.box(W * 0.98, 0.16, L * 0.98, { x: 0.1, y: 2.72, z: z0, c: T.snow, r: 0.07 });
    else for (i = 0; i < 7; i++) b.box(W * 0.9, 0.035, 0.09, { x: 0.1, y: 2.675, z: z0 - L / 2 + 0.4 + i * (L - 0.8) / 6, c: T.van, k: 0.92, r: 0.012 });
    b.box(0.8, 0.14, 0.7, { x: 0.35, y: 2.74, z: z0 + 1.35, c: '#ffffff', r: 0.04 }).box(0.62, 0.04, 0.52, { x: 0.35, y: 2.82, z: z0 + 1.35, c: '#a9e4ff', r: 0.015 });
    b.cyl(0.2, 0.16, 12, { x: -0.35, y: 2.74, z: z0 + 1.45, c: '#cfd8e3' }).lathe([[0.27, 0, 0.8], [0.27, 0.05], [0.1, 0.15, 1.05], [0, 0.16]], 12, { x: -0.35, y: 2.84, z: z0 + 1.45, c: '#cfd8e3' });
    [-0.7, 0.35].forEach(function (z) { b.box(1.5, 0.07, 0.08, { x: 0.15, y: 2.8, z: z0 - 0.75 + z, c: '#5d6b82', r: 0.015 }); [-0.72, 0.72].forEach(function (x) { b.box(0.06, 0.3, 0.08, { x: 0.15 + x, y: 2.86, z: z0 - 0.75 + z, c: '#5d6b82', r: 0.015 }); }); });
    for (i = 0; i < 9; i++) { var row = i < 5 ? 0 : 1, k = row ? i - 5 : i; b.box(0.23, 0.09, 1.9 + 0.12 * (i % 3), { x: -0.35 + k * 0.25 + row * 0.12, y: 2.89 + row * 0.1, z: z0 - 0.92, c: ['#f2c77e', '#c98b4b', '#f3a96b'][i % 3], r: 0.015, k: 0.95 + 0.04 * (i % 2) }); }
    // the hatch: dark inside, shelves of goods, a counter, a striped awning, a string of lamps
    var hx = 0.1 - W / 2 - 0.005, ay = 2.36;
    b.box(0.06, 1.12, L * 0.78, { x: hx, y: 1.68, z: z0, c: '#5a3216', r: 0.01, k: 0.7 }); [[1.1, 0.07], [2.26, 0.07]].forEach(function (y) { b.box(0.12, 0.08, L * 0.82, { x: hx - 0.02, y: y[0], z: z0, c: '#ffffff', r: 0.015 }); }); [-1, 1].forEach(function (s) { b.box(0.12, 1.2, 0.09, { x: hx - 0.02, y: 1.68, z: z0 + s * L * 0.4, c: '#ffffff', r: 0.015 }); });
    b.box(0.2, 0.05, L * 0.74, { x: hx - 0.06, y: 1.66, z: z0, c: T.wood, r: 0.012 });
    for (i = 0; i < 8; i++) { var gz = z0 - L * 0.33 + i * L * 0.094, kk = i % 4; if (kk === 0) b.box(0.13, 0.17, 0.2, { x: hx - 0.07, y: 1.78, z: gz, c: '#f2c77e', r: 0.02 }); else if (kk === 1) b.lathe([[0.07, 0], [0.09, 0.08], [0.05, 0.16], [0.06, 0.2], [0, 0.2]], 8, { x: hx - 0.07, y: 1.69, z: gz, c: '#3f8cff' }); else if (kk === 2) b.ball(0.085, 0.085, 0.085, { x: hx - 0.07, y: 1.775, z: gz, seg: 8, rows: 6, c: '#ff5d8f' }); else b.box(0.1, 0.26, 0.05, { x: hx - 0.07, y: 1.82, z: gz, c: '#2ec46b', r: 0.012 }).box(0.1, 0.2, 0.05, { x: hx - 0.07, y: 1.79, z: gz + 0.06, c: '#ffd23f', r: 0.012 }); }
    b.put({ x: -w / 2 - 0.1, z: z0 }, function () { b.put({ ry: -PI / 2 }, function () { b.boards(L * 0.96, 0.82, lite() ? 8 : 15, { y: 0.45, z: 0.27, c: '#fff6e6', seed: 7 }); b.box(L * 0.96, 0.84, 0.5, { y: 0.44, c: '#e6d6b8', r: 0.01 }).box(L, 0.09, 0.72, { y: 0.91, c: T.wood, r: 0.03 }).box(L * 0.97, 0.09, 0.05, { y: 0.09, z: 0.31, c: T.vanTrim, r: 0.01 }); }); });
    awning(b, L * 1.0, 1.0, 0.42, lite() ? 9 : 13, '#ffffff', T.stripe, { x: hx - 0.02, y: ay + 0.24, z: z0, ry: -PI / 2 });
    for (i = 0; i <= 6; i++) gl.ball(0.05, 0.065, 0.05, { x: hx - 0.97, y: ay - 0.42, z: z0 - L * 0.45 + i * L * 0.15, seg: 6, rows: 5, c: T.lamp || '#fff0a0' });
    // the cab: a rounded nose, a wide windscreen, lamps, a grille, a bumper, mirrors
    var cw = w * 0.8, cl = d * 0.24, cc = d * 0.36;
    b.box(cw, 0.95, cl, { x: 0.1, y: 0.98, z: cc, c: T.cab, r: 0.13, kb: 0.9 }).box(cw * 0.94, 0.85, cl * 0.82, { x: 0.1, y: 1.72, z: cc - 0.1, c: T.cab, r: 0.15 }).box(cw * 0.9, 0.06, cl * 0.72, { x: 0.1, y: 2.15, z: cc - 0.1, c: T.cab, k: 1.08, r: 0.02 });
    b.put({ x: 0.1, y: 1.7, z: cc - 0.1 + cl * 0.41 }, function () { b.box(cw * 0.84, 0.58, 0.05, { c: '#7fd0f5', r: 0.02 }).box(cw * 0.88, 0.05, 0.07, { y: 0.3, c: '#ffffff', r: 0.01 }).box(0.05, 0.6, 0.07, { c: '#ffffff', r: 0.01 }); b.face([[-0.75, -0.28, 0.03], [-0.5, -0.28, 0.03], [-0.2, 0.28, 0.03], [-0.45, 0.28, 0.03]], '#d9f4ff').face([[0.3, -0.28, 0.03], [0.42, -0.28, 0.03], [0.72, 0.28, 0.03], [0.6, 0.28, 0.03]], '#d9f4ff'); [-0.42, 0.42].forEach(function (x) { b.box(0.5, 0.02, 0.02, { x: x, y: -0.2, z: 0.05, rz: 0.3, r: 0, c: '#2b2d42' }); }); });
    [-1, 1].forEach(function (s) { b.box(0.05, 0.46, cl * 0.5, { x: 0.1 + s * cw * 0.465, y: 1.72, z: cc - 0.12, c: '#7fd0f5', r: 0.015 }).box(0.16, 0.24, 0.07, { x: 0.1 + s * (cw * 0.5 + 0.13), y: 1.62, z: cc + 0.4, c: '#2b2d42', r: 0.025 }).box(0.12, 0.04, 0.04, { x: 0.1 + s * (cw * 0.5 + 0.02), y: 1.62, z: cc + 0.4, c: '#2b2d42', r: 0 }).box(0.03, 0.05, 0.2, { x: 0.1 + s * (cw * 0.5 + 0.005), y: 1.2, z: cc - 0.2, c: '#ffffff', r: 0 }); b.cyl(0.17, 0.08, 12, { x: 0.1 + s * cw * 0.35, y: 0.98, z: cc + cl / 2 + 0.01, rx: PI / 2, c: '#cfd8e3' }); gl.cyl(0.125, 0.06, 12, { x: 0.1 + s * cw * 0.35, y: 0.98, z: cc + cl / 2 + 0.04, rx: PI / 2, c: '#fff6c9' }); b.box(0.16, 0.08, 0.05, { x: 0.1 + s * cw * 0.35, y: 0.75, z: cc + cl / 2 + 0.01, c: '#ff9f1c', r: 0.02 }); });
    for (i = 0; i < 4; i++) b.box(0.74, 0.05, 0.05, { x: 0.1, y: 0.8 + i * 0.1, z: cc + cl / 2 + 0.01, c: '#cfd8e3', r: 0.015 });
    b.box(cw * 1.02, 0.18, 0.18, { x: 0.1, y: 0.53, z: cc + cl / 2 + 0.04, c: '#cfd8e3', r: 0.06 }).box(0.44, 0.15, 0.03, { x: 0.1, y: 0.54, z: cc + cl / 2 + 0.145, c: '#ffffff', r: 0.02 }).box(0.3, 0.05, 0.03, { x: 0.1, y: 0.54, z: cc + cl / 2 + 0.155, c: '#3f8cff', r: 0 });
    [[-w * 0.35, d * 0.32], [w * 0.5 - 0.1, d * 0.32], [-w * 0.35, -d * 0.35], [w * 0.5 - 0.1, -d * 0.35]].forEach(function (p) { wheel(b, p[0], 0.42, p[1], 0.42, 0.3); b.lathe([[0.47, -0.17], [0.53, -0.17], [0.53, 0.17], [0.47, 0.17]], 9, { x: p[0], y: 0.42, z: p[1], rz: PI / 2, a0: -PI * 1.0, a1: 0, c: T.vanTrim }); });
    truck.add(b.mesh()); lit(truck, gl);
    // the cash register where money piles up: keys, a drawer, a dial, on a crate
    var reg = new THREE.Group(), r = C(); reg.position.set(md.cash[0] + 1.1, 0, md.cash[1]); g.add(reg);
    r.boards(1.0, 0.42, 5, { lay: false, x: -0.42, y: 0.22, ry: -PI / 2, c: T.wood, seed: 4 }); r.box(0.84, 0.44, 1.04, { y: 0.22, c: T.wood, r: 0.02, k: 0.9 });
    r.box(0.86, 0.34, 1.0, { y: 0.6, c: '#2ec4b6', r: 0.06 }).box(0.06, 0.16, 0.8, { x: -0.43, y: 0.56, c: '#25a89c', r: 0.02 }).box(0.05, 0.05, 0.24, { x: -0.47, y: 0.57, c: '#ffd23f', r: 0.02 }).box(0.88, 0.06, 1.04, { y: 0.8, c: '#ffffff', r: 0.02 });
    r.box(0.86, 0.1, 1.06, { y: 0.88, c: '#ffffff', r: 0.03 }); [-1, 1].forEach(function (s) { r.box(0.8, 0.06, 0.05, { y: 0.95, z: s * 0.5, c: '#ffd23f', r: 0.015 }); }); r.box(0.05, 0.06, 1.0, { x: 0.4, y: 0.95, c: '#ffd23f', r: 0.015 });
    for (i = 0; i < 9; i++) r.box(0.03, 0.06, 0.08, { x: -0.445, y: 0.68 + 0.0 * i, z: -0.36 + i * 0.09, c: i % 3 ? '#ffffff' : '#ff5d8f', r: 0.012 });
    reg.add(r.mesh());
    g.userData = { truck: truck, bed: [cx + 0.1, 2.6, cz - d * 0.12], reg: reg, regTop: [md.cash[0] + 1.1, 0.98, md.cash[1]] };
    return g;
  }

  // the counter customers queue at: a boarded stall with a striped awning and a hanging sign. Faces -x (the line) at rotation 0
  function counter(theme) {
    var T = themed(theme), b = C();
    b.box(0.84, 0.92, 2.54, { y: 0.46, c: T.wood, k: 0.9, r: 0.03 });
    b.put({ x: -0.43, y: 0.5, ry: -PI / 2 }, function () { b.boards(2.46, 0.8, lite() ? 7 : 11, { c: T.panel, seed: 6 }); b.box(2.56, 0.09, 0.08, { y: -0.4, z: 0.03, c: T.wood, r: 0.015 }).box(2.56, 0.09, 0.08, { y: 0.39, z: 0.03, c: T.wood, r: 0.015 }); });
    b.box(1.08, 0.1, 2.78, { y: 1.0, c: '#fff3d6', r: 0.04 }).box(1.02, 0.05, 2.7, { y: 0.93, c: T.wood, r: 0.015 });
    [[0.4, -1.25], [0.4, 1.25]].forEach(function (q) { b.box(0.1, 1.95, 0.1, { x: q[0], y: 1.98, z: q[1], c: '#ffffff', r: 0.025 }); b.strap([[q[0] - 0.02, 2.2, q[1]], [q[0] - 0.42, 2.52, q[1]]], 0.06, 0.05, { ax: [0, 0, 1], c: '#ffffff' }); });
    awning(b, 2.94, 1.5, 0.5, lite() ? 7 : 9, '#ffffff', T.stripe2, { x: 0.78, y: 2.84, ry: -PI / 2 });
    b.box(0.09, 0.62, 1.56, { x: 0.46, y: 3.18, c: T.sign, r: 0.05 }).box(0.11, 0.46, 1.36, { x: 0.46, y: 3.18, c: T.stripe2, r: 0.03 });
    // a chair on the sign, so you know what the queue is for
    [-1, 1].forEach(function (s) { b.put({ x: 0.46 + s * 0.065, y: 3.16, ry: s * PI / 2 }, function () { b.box(0.05, 0.34, 0.02, { x: -0.1, y: 0.0, c: '#ffffff', r: 0 }).box(0.24, 0.05, 0.02, { x: 0.01, y: -0.03, c: '#ffffff', r: 0 }).box(0.05, 0.14, 0.02, { x: 0.11, y: -0.11, c: '#ffffff', r: 0 }); [-0.42, 0.42].forEach(function (x) { b.slab(C.star(5, 0.09, 0.04), 0.02, { x: x, c: '#ffffff' }); }); }); });
    // a brass bell, a jar of coins and a flower in a pot
    b.lathe([[0.11, 0, 0.9], [0.1, 0.03], [0.075, 0.09, 1.05], [0, 0.11, 1.1]], 10, { x: -0.28, y: 1.05, z: 0.72, c: '#ffd23f' }).ball(0.02, 0.02, 0.02, { x: -0.28, y: 1.17, z: 0.72, seg: 6, rows: 4, c: '#5d6b82' });
    b.lathe([[0.085, 0], [0.09, 0.14], [0.07, 0.17], [0.07, 0.2]], 9, { x: 0.28, y: 1.05, z: 1.08, c: '#cfeeff' }).cyl(0.075, 0.1, 9, { x: 0.28, y: 1.11, z: 1.08, r: 0, c: '#ffd23f' });
    pot(b, 0.24, 1.05, -1.08, 0.8, '#ff5d8f');
    return group(b);
  }
  function pot(b, x, y, z, s, c) { b.put({ x: x, y: y, z: z, s: s }, function () { b.lathe([[0.09, 0, 0.85], [0.125, 0.17], [0.145, 0.175, 1.06], [0.145, 0.215, 1.06], [0.12, 0.215, 0.6], [0, 0.19, 0.45]], 9, { c: '#e0683c' }); var r = C.rng(4); b.crown([[0, 0.34, 0, 0.17, 0, 0.9]], { det: 1, knobs: 8, c: '#4cc25c', leaves: 8, leaf: 0.14, seed: 3 }); b.skin.filter(function (q, i) { return i % 5 === 0 && q[1][1] > -0.2; }).forEach(function (q) { M.blossom(b, q[0], q[1], 0.085, c, r); }); }); }

  // ---------------------------------------------------------------- the forklift, coffee stand and bench
  // a little yellow forklift; a seated driver goes in userData.seat, its load on the forks (userData.back). Every
  // forklift looks the same, so its three shapes are made once and shared: the helpers are built again after a new camp
  // or a loaded save, and shapes of their own would pile up on the graphics card.
  var FORK = null;
  function forkShapes() {
    var b = C(), f = C(), li = C();
    b.box(1.06, 0.36, 1.5, { y: 0.46, z: -0.15, c: '#ffc21f', r: 0.08, kb: 0.86 }).box(1.02, 0.22, 0.62, { y: 0.7, z: -0.62, c: '#ffc21f', r: 0.07 }).box(1.04, 0.5, 0.42, { y: 0.56, z: -0.9, c: '#2b2d42', r: 0.12 });
    for (var i = 0; i < 5; i++) b.box(0.13, 0.12, 0.02, { x: -0.4 + i * 0.2, y: 0.5, z: -1.115, rz: 0.5, c: '#ffd23f', r: 0 });
    b.box(0.5, 0.09, 0.46, { y: 0.78, z: -0.22, c: '#3b4252', r: 0.035 }).box(0.5, 0.42, 0.1, { y: 1.0, z: -0.5, rx: -0.14, c: '#3b4252', r: 0.04 }).box(0.7, 0.28, 0.12, { y: 0.78, z: 0.42, c: '#ffc21f', r: 0.03 });
    b.tube([[0, 0.8, 0.4, 0.028], [0, 1.02, 0.27, 0.028]], 6, { c: '#2b2d42', open: true }); var R = []; for (i = 0; i <= 10; i++) R.push([Math.sin(i / 10 * 6.283) * 0.16, 1.04 + Math.cos(i / 10 * 6.283) * 0.08, 0.26 + Math.cos(i / 10 * 6.283) * 0.135, 0.022]); b.tube(R, 5, { c: '#2b2d42', open: true });
    // the cage: four posts and bars overhead, so the driver shows from above
    [[-0.48, -0.62], [0.48, -0.62], [-0.48, 0.34], [0.48, 0.34]].forEach(function (q) { b.tube([[q[0], 0.7, q[1], 0.04], [q[0], 1.4, q[1] * 0.96, 0.04], [q[0] * 0.97, 2.04, q[1] * 0.86, 0.04]], 6, { c: '#2b2d42', open: true }); });
    [-0.46, 0.46].forEach(function (x) { b.box(0.09, 0.08, 1.0, { x: x, y: 2.06, z: -0.12, c: '#ff9f1c', r: 0.025 }); }); [-0.6, 0.36].forEach(function (z) { b.box(1.0, 0.08, 0.09, { y: 2.06, z: z, c: '#ff9f1c', r: 0.025 }); }); for (i = 0; i < 4; i++) b.box(0.05, 0.05, 0.92, { x: -0.27 + i * 0.18, y: 2.06, z: -0.12, c: '#ff9f1c', r: 0.012 });
    [[-0.5, 0.36, 0.3], [0.5, 0.36, 0.3], [-0.5, -0.62, 0.27], [0.5, -0.62, 0.27]].forEach(function (q) { wheel(b, q[0], q[2], q[1], q[2], 0.2, { hub: '#ffc21f' }); });
    // the mast, its chains and the carriage
    [-0.35, 0.35].forEach(function (x) { b.box(0.11, 2.05, 0.13, { x: x, y: 1.1, z: 0.72, c: '#5d6b82', r: 0.02 }).box(0.05, 1.85, 0.04, { x: x * 0.7, y: 1.05, z: 0.74, c: '#8a97ad', r: 0 }); }); [0.18, 1.2, 2.06].forEach(function (y) { b.box(0.8, 0.09, 0.1, { y: y, z: 0.72, c: '#5d6b82', r: 0.02 }); }); b.box(0.74, 0.34, 0.06, { y: 0.32, z: 0.81, c: '#3b4252', r: 0.02 }).cyl(0.045, 1.5, 8, { y: 0.95, z: 0.7, r: 0, c: '#cfd8e3' });
    [-0.36, 0.36].forEach(function (x) { b.cyl(0.075, 0.05, 9, { x: x, y: 0.86, z: 0.5, rx: PI / 2, c: '#fff6c9' }); });
    [-0.25, 0.25].forEach(function (x) { f.box(0.12, 0.05, 0.92, { x: x, y: 0.05, c: '#8a97ad', r: 0.018 }).box(0.12, 0.34, 0.05, { x: x, y: 0.2, z: 0.4, c: '#8a97ad', r: 0.015 }); });
    li.lathe([[0.085, 0, 0.8], [0.085, 0.07], [0.05, 0.13, 1.15], [0, 0.14, 1.2]], 9, { c: '#ff9f1c' });
    return { body: b.geo(), forks: f.geo(), light: li.geo() };
  }
  function forklift() {
    var g = new THREE.Group(), body = new THREE.Group(), back = new THREE.Group(), seat = new THREE.Group(); FORK = FORK || forkShapes(); g.add(body);
    body.add(C().mesh({ geo: FORK.body })); back.position.set(0, 0.05, 1.15); body.add(back); back.add(C().mesh({ geo: FORK.forks }));
    back.rotation.y = PI;   // the stack's "back" faces forward on the forks
    seat.position.set(0, 0.55, -0.2); body.add(seat);
    var light = C().mesh({ geo: FORK.light, kind: 'basic' }); light.position.set(0.3, 2.1, -0.52); body.add(light);
    g.userData = { body: body, back: back, seat: seat, light: light, phase: 0 };
    return g;
  }
  // the coffee stand (helpers take their breaks here)
  function coffeeStand() {
    var b = C(), i;
    b.box(1.54, 0.94, 0.94, { y: 0.47, c: '#8b5530', r: 0.03, k: 0.8 }); b.boards(1.5, 0.8, lite() ? 6 : 9, { y: 0.52, z: 0.46, c: '#a8653a', seed: 8 }); [-1, 1].forEach(function (s) { b.boards(0.9, 0.8, 5, { x: s * 0.76, y: 0.52, ry: s * PI / 2, c: '#a8653a', seed: 9 }); });
    b.box(1.72, 0.1, 1.12, { y: 1.02, c: '#fff6e6', r: 0.035 }).box(1.6, 0.1, 0.98, { y: 0.07, c: '#5a3216', r: 0.015 });
    [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.45], [0.75, 0.45]].forEach(function (q) { b.box(0.085, 1.0 + (q[1] < 0 ? 0.42 : 0.1), 0.085, { x: q[0], y: 1.55 + (q[1] < 0 ? 0.2 : 0.04), z: q[1], c: '#ffffff', r: 0.02 }); });
    awning(b, 1.94, 1.42, 0.44, 8, '#ffffff', '#2ec46b', { y: 2.5, z: -0.52 });
    // an espresso machine with a chrome top, cups, a jar of beans and a menu board
    b.box(0.62, 0.4, 0.4, { x: -0.36, y: 1.3, z: -0.2, c: '#ff5a5f', r: 0.05 }).box(0.66, 0.06, 0.44, { x: -0.36, y: 1.52, z: -0.2, c: '#e9eef5', r: 0.02 }).box(0.56, 0.04, 0.2, { x: -0.36, y: 1.11, z: 0.06, c: '#5d6b82', r: 0.01 }); [-0.5, -0.22].forEach(function (x) { b.cyl(0.045, 0.09, 8, { x: x, y: 1.3, z: 0.04, c: '#cfd8e3' }).tube([[x, 1.27, 0.05, 0.016], [x, 1.25, 0.16, 0.018]], 5, { c: '#2b2d42' }).cyl(0.045, 0.07, 8, { x: x, y: 1.165, z: 0.06, taper: 1.2, c: '#ffffff' }); });
    for (i = 0; i < 5; i++) b.lathe([[0.05, 0], [0.066, 0.1], [0.072, 0.1, 1.05], [0.072, 0.115]], 8, { x: 0.5, y: 1.07 + i * 0.05, z: 0.22, c: i % 2 ? '#ffffff' : '#ffe9d0' });
    b.lathe([[0.085, 0], [0.095, 0.17], [0.07, 0.2]], 9, { x: 0.22, y: 1.07, z: -0.12, c: '#6b3e1f' }).cyl(0.08, 0.05, 9, { x: 0.22, y: 1.29, z: -0.12, c: '#cfd8e3' });
    b.box(0.6, 0.52, 0.04, { y: 0.55, z: 0.53, c: '#c98b4b', r: 0.012 }).box(0.5, 0.42, 0.05, { y: 0.55, z: 0.535, c: '#2b3a36', r: 0.008 }); for (i = 0; i < 4; i++) b.box(0.3 - 0.05 * (i % 2), 0.028, 0.06, { x: -0.04, y: 0.68 - i * 0.085, z: 0.535, c: i ? '#ffffff' : '#ffd23f', r: 0 });
    b.box(0.08, 0.42, 0.08, { y: 2.42, z: -0.25, c: '#ffffff', r: 0.02 });
    var g = group(b), m = C();
    // a big mug for a sign, with a handle, a heart and a curl of steam (it turns)
    m.lathe([[0, -0.24], [0.26, -0.24, 0.85], [0.31, -0.2, 0.9], [0.34, 0.24, 1.05], [0.3, 0.255, 1.1], [0.285, 0.2, 0.7]], 16, { c: '#ff5d8f' }).lathe([[0.29, 0.185, 0.9], [0.17, 0.19, 1.1], [0, 0.19, 1.1]], 14, { c: '#6b3e1f' });
    m.tube([[0.31, 0.14, 0, 0.05], [0.48, 0.14, 0, 0.05], [0.54, 0, 0, 0.05], [0.46, -0.13, 0, 0.05], [0.3, -0.14, 0, 0.05]], 7, { c: '#ff5d8f' });
    m.slab([[0, -0.13], [0.12, 0.0], [0.12, 0.08], [0.06, 0.12], [0, 0.07], [-0.06, 0.12], [-0.12, 0.08], [-0.12, 0]], 0.04, { z: 0.325, c: '#ffffff' }).tube([[0, 0.26, 0, 0.03], [0.07, 0.38, 0, 0.045], [-0.04, 0.5, 0, 0.04], [0.04, 0.62, 0, 0.015]], 6, { c: '#ffffff' });
    var mug = m.mesh(); mug.position.set(0, 2.86, -0.25); g.add(mug);
    g.userData = { mug: mug };
    return g;
  }
  function bench() {
    var b = C();
    [-0.17, 0, 0.17].forEach(function (z, i) { b.box(2.3, 0.06, 0.15, { y: 0.5, z: z, c: '#c98b4b', k: 0.96 + 0.05 * (i % 2), r: 0.02 }); }); [0.7, 0.88].forEach(function (y, i) { b.box(2.3, 0.14, 0.055, { y: y, z: -0.26 - i * 0.03, rx: -0.15, c: '#c98b4b', k: 1 - 0.05 * i, r: 0.02 }); });
    [-0.95, 0.95].forEach(function (x) { b.strap([[x, 0.02, 0.24], [x, 0.3, 0.17], [x, 0.46, 0.2]], 0.09, 0.05, { c: '#3b4252' }).box(0.09, 0.05, 0.48, { x: x, y: 0.455, c: '#3b4252', r: 0.012 }).tube([[x, 0.03, -0.27, 0.035], [x, 0.3, -0.18, 0.035], [x, 0.5, -0.22, 0.035], [x, 0.96, -0.33, 0.03]], 6, { c: '#3b4252' }).tube([[x, 0.0, 0.24, 0.035], [x, 0.3, 0.17, 0.035], [x, 0.46, 0.2, 0.035]], 6, { c: '#3b4252' }).tube([[x, 0.5, 0.2, 0.03], [x, 0.7, 0.18, 0.03], [x, 0.72, -0.05, 0.032], [x, 0.7, -0.24, 0.03]], 6, { c: '#c98b4b' }); });
    return group(b);
  }

  // ---------------------------------------------------------------- the small buildings of the later ladders (data.js D.SHEDS), each w x d
  function greenhouse(w, d) {
    var b = C(), gl = C(), g, i, h = 1.75, rh = 0.8, n = lite() ? 3 : 5;
    footing(b, w, d, 0.2, 60); b.box(w - 0.04, 0.3, d - 0.04, { y: 0.26, c: '#c98b4b', r: 0.03, kb: 0.85 });
    // beds of seedlings inside
    [-0.5, 0.5].forEach(function (s, j) { b.box(w - 0.4, 0.16, 0.62, { y: 0.52, z: s * (d - 0.95), c: '#8b5530', r: 0.03 }).box(w - 0.5, 0.05, 0.52, { y: 0.61, z: s * (d - 0.95), c: '#5a3a22', r: 0.02 }); for (i = 0; i < n * 2; i++) { var x = -w / 2 + 0.4 + i * (w - 0.8) / (n * 2 - 1), H = 0.24 + 0.1 * (i % 3); b.boughs(0.62, 0.14, H, 6, { c: ['#5be36f', '#3fcf5a', '#7ee36a'][i % 3], side: false, seed: i }); move(b, x, s * (d - 0.95)); } void j; });
    // white frames
    [-1, 1].forEach(function (s) { for (i = 0; i <= n; i++) b.box(0.07, h - 0.4, 0.07, { x: -w / 2 + 0.05 + i * (w - 0.1) / n, y: 0.4 + (h - 0.4) / 2, z: s * (d / 2 - 0.05), c: '#ffffff', r: 0.015 }); b.box(w, 0.08, 0.08, { y: h, z: s * (d / 2 - 0.05), c: '#ffffff', r: 0.02 }).box(0.07, h - 0.4, 0.07, { x: s * (w / 2 - 0.05), y: 0.4 + (h - 0.4) / 2, c: '#ffffff', r: 0.015 }).box(0.08, 0.08, d, { x: s * (w / 2 - 0.05), y: h, c: '#ffffff', r: 0.02 });
      var L = Math.hypot(d / 2, rh), a = Math.atan2(rh, d / 2); for (i = 0; i <= n; i++) b.box(0.06, 0.06, L, { x: -w / 2 + 0.05 + i * (w - 0.1) / n, y: h + rh / 2, z: s * d / 4, rx: s * a, c: '#ffffff', r: 0.012 }); });
    b.box(w + 0.06, 0.09, 0.12, { y: h + rh + 0.02, c: '#ffffff', r: 0.02 }); door(b, 0.6, 1.2, { x: 0, y: 1.02, z: d / 2 - 0.02, c: '#5be3a0', trim: '#ffffff' });
    pot(b, -0.95, 0, d / 2 + 0.36, 1.5, '#ff5d8f'); pot(b, 0.62, 0, d / 2 + 0.38, 1.25, '#ffd23f'); pot(b, 1.05, 0, d / 2 + 0.3, 1.6, '#ffffff');
    // the watering can
    b.cyl(0.1, 0.18, 9, { x: -0.52, y: 0.09, z: d / 2 + 0.4, c: '#3f8cff' }).tube([[-0.43, 0.08, d / 2 + 0.4, 0.022], [-0.3, 0.2, d / 2 + 0.4, 0.02]], 5, { c: '#3f8cff' }).tube([[-0.6, 0.15, d / 2 + 0.4, 0.014], [-0.68, 0.17, d / 2 + 0.4, 0.014], [-0.61, 0.05, d / 2 + 0.4, 0.014]], 4, { c: '#3f8cff' });
    [[0, d / 2 - 0.05, 0, w], [w / 2 - 0.05, 0, PI / 2, d], [0, -d / 2 + 0.05, PI, w], [-w / 2 + 0.05, 0, -PI / 2, d]].forEach(function (q) { gl.put({ x: q[0], z: q[1], ry: q[2] }, function () { gl.face([[-q[3] / 2, 0.4, 0], [q[3] / 2, 0.4, 0], [q[3] / 2, h, 0], [-q[3] / 2, h, 0]], '#c9f3ff'); if (q[2] % PI) gl.face([[-q[3] / 2, h, 0], [q[3] / 2, h, 0], [0, h + rh, 0]], '#c9f3ff'); }); });
    gl.face([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h + rh, 0], [-w / 2, h + rh, 0]], '#e6fbff').face([[w / 2, h, -d / 2], [-w / 2, h, -d / 2], [-w / 2, h + rh, 0], [w / 2, h + rh, 0]], '#e6fbff');
    g = group(b); g.add(gl.mesh({ mat: GLASS || (GLASS = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false })), shadow: false }));
    return g;
  }
  var GLASS = null;
  // boughs() always grows round the middle: this carries the last one (8 to 40 faces of it) to its place
  function move(b, x, z) { for (var i = b.p.length - 3; i >= 0 && Math.hypot(b.p[i], b.p[i + 2]) < 0.2 && b.p[i + 1] > 0.6; i -= 3) { b.p[i] += x; b.p[i + 2] += z; } }
  // a wall of bricks w x h facing +z, laid in running bond
  function bricks(b, w, h, bw, bh, c, o) {
    b.put(o, function () { var r = C.rng(o.seed || 3), rows = Math.round(h / bh), n = Math.round(w / bw); bw = w / n; b.face([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], '#e2c3a8', 0.75); for (var j = 0; j < rows; j++) for (var i = 0; i <= n; i++) { var x0 = Math.max(-w / 2, -w / 2 + (i - (j % 2 ? 0.5 : 0)) * bw) + 0.012, x1 = Math.min(w / 2, -w / 2 + (i + 1 - (j % 2 ? 0.5 : 0)) * bw) - 0.012; if (x1 - x0 < 0.05 || (o.skip && o.skip((x0 + x1) / 2, (j + 0.5) * bh))) continue; var y0 = j * bh + 0.012, y1 = (j + 1) * bh - 0.012, k = 0.86 + r() * 0.26, z = 0.045; b.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, k).face([[x0, y1, z], [x1, y1, z], [x1, y1, 0], [x0, y1, 0]], c, k * 1.1); if (!lite()) b.face([[x0, y0, 0], [x0, y0, z], [x0, y1, z], [x0, y1, 0]], c, k * 0.8).face([[x1, y0, z], [x1, y0, 0], [x1, y1, 0], [x1, y1, z]], c, k * 0.8); } });
  }
  function kiln(w, d) {
    var b = C(), gl = C(), H = 1.6, i; footing(b, w, d, 0.2, 70); b.box(w - 0.02, H, d - 0.02, { y: H / 2, c: '#c2593a', k: 0.7, r: 0 });
    var mx = -0.35; bricks(b, w, H, 0.34, 0.16, '#c2593a', { z: d / 2 - 0.01, seed: 5, skip: function (x, y) { return Math.abs(x - mx) < 0.52 && y < 1.0; } }); [[w / 2 - 0.01, PI / 2], [-w / 2 + 0.01, -PI / 2]].forEach(function (q) { bricks(b, d, H, 0.34, 0.16, '#c2593a', { x: q[0], ry: q[1], seed: 6 }); }); bricks(b, w, H, 0.34, 0.16, '#c2593a', { z: -d / 2 + 0.01, ry: PI, seed: 7 });
    b.box(w + 0.18, 0.16, d + 0.18, { y: H + 0.05, c: '#8a3a26', r: 0.03 });
    // the domed top, a ring of bricks at a time
    for (i = 0; i < 4; i++) { var a = i / 4 * 1.35, a2 = (i + 1) / 4 * 1.35; b.lathe([[0.86 * Math.cos(a), 0.62 * Math.sin(a), 0.9], [0.86 * Math.cos(a) + 0.02, 0.62 * Math.sin(a) + 0.02], [0.86 * Math.cos(a2) + 0.03, 0.62 * Math.sin(a2), 1.05], [0.86 * Math.cos(a2) - 0.04, 0.62 * Math.sin(a2) + 0.01, 0.8]], lite() ? 10 : 16, { x: mx, y: H + 0.1, c: '#c2593a', kf: function (an) { return 0.92 + 0.14 * (Math.round(an / 6.283 * 16 + i * 0.5) % 2); } }); } b.cyl(0.2, 0.1, 10, { x: mx, y: H + 0.72, c: '#8a3a26' });
    chimney(b, 0.8, H + 0.18, -0.4, 1.35, '#a84a30'); b.lathe([[0.17, 0, 0.6], [0.15, 0.16], [0.19, 0.17], [0.19, 0.22], [0.12, 0.22, 0.5]], 10, { x: 0.8, y: H + 1.52, z: -0.4, c: '#8a3a26' });
    // the arched mouth with the fire in it, an iron door swung open, a stack of planks to dry
    for (i = 0; i <= 8; i++) { var t = PI * i / 8; b.box(0.15, 0.2, 0.16, { x: mx - Math.cos(t) * 0.52, y: 0.55 + Math.sin(t) * 0.46, z: d / 2 + 0.03, rz: PI / 2 - t, c: '#8a3a26', k: 0.95 + 0.08 * (i % 2), r: 0.02 }); } [-1, 1].forEach(function (s) { [0.17, 0.38].forEach(function (y) { b.box(0.17, 0.19, 0.16, { x: mx + s * 0.52, y: y, z: d / 2 + 0.03, c: '#8a3a26', r: 0.02 }); }); });
    gl.put({ x: mx, y: 0.1, z: d / 2 + 0.005 }, function () { var A = [[-0.44, 0], [0.44, 0], [0.44, 0.45], [0.3, 0.74], [0, 0.88], [-0.3, 0.74], [-0.44, 0.45]]; gl.slab(A, 0.02, { c: '#ff8a2a' }); [[0, 0.62, 0.3], [-0.24, 0.42, 0.18], [0.24, 0.46, 0.18]].forEach(function (f) { gl.slab([[-f[2], 0], [f[2], 0], [f[2] * 0.7, f[1] * 0.5], [0.02, f[1]], [-f[2] * 0.7, f[1] * 0.42]], 0.02, { x: f[0], z: 0.02, c: '#ffcf4a' }).slab([[-f[2] * 0.5, 0], [f[2] * 0.5, 0], [0, f[1] * 0.55]], 0.02, { x: f[0], z: 0.035, c: '#fff4b8' }); }); });
    [-0.2, 0, 0.2].forEach(function (x) { b.cyl(0.055, 0.7, 6, { x: mx + x, y: 0.13, z: d / 2 + 0.2, rx: PI / 2 - 0.1, rz: x, c: '#6b3e1f' }); });
    for (i = 0; i < 4; i++) { b.box(0.78, 0.075, 0.34, { x: 0.86, y: 0.1 + i * 0.13, z: d / 2 + 0.32, c: ['#f2c77e', '#e9b56c'][i % 2], r: 0.012 }); [-0.28, 0.28].forEach(function (x) { b.box(0.06, 0.05, 0.36, { x: 0.86 + x, y: 0.035 + i * 0.13, z: d / 2 + 0.32, c: '#8b5530', r: 0 }); }); }
    var g = group(b); lit(g, gl); g.userData = { top: [0.8, 3.1, -0.4] }; return g;
  }
  function carving(w, d) {
    var b = C(), i, zb = 0.25;
    for (i = 0; i < 4; i++) b.box(w, 0.09, d * 0.145, { y: 0.85, z: zb - d * 0.225 + i * d * 0.15, c: '#c98b4b', k: 0.94 + 0.05 * (i % 2), r: 0.02 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(0.13, 0.82, 0.13, { x: q[0] * (w / 2 - 0.14), y: 0.41, z: zb + q[1] * (d * 0.3 - 0.12), c: '#8b5530', r: 0.025 }); }); b.box(w - 0.3, 0.07, 0.07, { y: 0.28, z: zb + d * 0.3 - 0.12, c: '#8b5530', r: 0.015 });
    // A CARVED POST: an owl over a bear, with painted brows, beaks and spread wings
    var pz = -0.55, n = lite() ? 9 : 14; b.lathe([[0.46, 0, 0.75], [0.42, 0.12], [0.42, 1.36, 1.02], [0.46, 1.4, 1.06], [0.46, 1.5, 0.9], [0.41, 1.54, 0.9], [0.41, 2.62, 1.02], [0.3, 2.94, 1.05], [0, 3.0]], n, { z: pz, c: '#a8653a', rf: function (a) { return 1 + 0.02 * Math.cos(a * 7); } });
    [0.3, 1.46].forEach(function (y, j) { b.lathe([[0.4, y - 0.05], [0.475, y - 0.04], [0.475, y + 0.04], [0.4, y + 0.05]], n, { z: pz, c: j ? '#4fc3ff' : '#ff7a45' }); });
    [[0.86, '#ff7a45', '#5a2f16', 0], [2.1, '#4fc3ff', '#ffb21f', 1]].forEach(function (q) {
      b.put({ y: q[0], z: pz + 0.38 }, function () {
        [-1, 1].forEach(function (s) { b.ball(q[3] ? 0.17 : 0.12, q[3] ? 0.17 : 0.11, 0.08, { x: s * 0.17, y: 0.13, z: 0.0, ry: s * 0.4, seg: 10, rows: 6, c: '#fff3d6' }).ball(0.065, 0.075, 0.05, { x: s * 0.155, y: 0.12, z: 0.065, ry: s * 0.4, seg: 8, rows: 5, c: '#2a2230' }).tube([[s * 0.36, 0.36, -0.12, 0.03], [s * 0.2, 0.31, 0.04, 0.055], [s * 0.02, 0.2, 0.08, 0.03]], 6, { c: q[1] }); if (!q[3]) b.ball(0.13, 0.14, 0.08, { x: s * 0.33, y: 0.5, z: -0.36, seg: 8, rows: 6, c: '#8b5530' }); else b.lathe([[0.1, 0], [0, 0.3]], 5, { x: s * 0.26, y: 0.72, z: -0.32, rz: -s * 0.3, c: '#a8653a' }); });
        if (q[3]) b.lathe([[0.1, 0], [0.07, 0.12], [0, 0.26]], 6, { y: 0.03, z: 0.03, rx: 2.0, c: q[2] }); else { b.ball(0.18, 0.13, 0.13, { y: -0.1, z: 0.04, seg: 10, rows: 6, c: '#d99a52' }).ball(0.065, 0.045, 0.04, { y: -0.04, z: 0.155, seg: 7, rows: 5, c: '#2a2230' }).tube([[-0.13, -0.19, 0.12, 0.018], [0, -0.225, 0.15, 0.022], [0.13, -0.19, 0.12, 0.018]], 5, { c: q[2] }); }
      });
    });
    [-1, 1].forEach(function (s) { for (i = 0; i < 4; i++) b.put({ x: s * 0.38, y: 2.36 - i * 0.13, z: pz + 0.02, rz: s * (0.36 - i * 0.12) }, function () { b.box(0.9 - i * 0.16, 0.13, 0.1, { x: s * (0.42 - i * 0.07), c: ['#ffd23f', '#ff7a45', '#4fc3ff', '#ffffff'][i], r: 0.03 }); }); });
    // on the bench: a chair half finished, chisels in a block, a mallet, curls of shavings
    b.box(0.42, 0.055, 0.4, { x: 0.6, y: 1.2, z: 0.3, c: '#f2c77e', r: 0.02 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.cyl(0.025, 0.3, 6, { x: 0.6 + q[0] * 0.16, y: 1.04, z: 0.3 + q[1] * 0.15, r: 0, c: '#e9b56c' }); }); [-0.14, 0, 0.14].forEach(function (x) { b.box(0.04, 0.36, 0.03, { x: 0.6 + x, y: 1.4, z: 0.13, c: '#e9b56c', r: 0.01 }); }); b.box(0.42, 0.08, 0.04, { x: 0.6, y: 1.57, z: 0.13, c: '#f2c77e', r: 0.015 });
    b.box(0.4, 0.1, 0.14, { x: -0.5, y: 0.94, z: 0.1, c: '#8b5530', r: 0.02 }); for (i = 0; i < 4; i++) b.cyl(0.022, 0.15, 6, { x: -0.64 + i * 0.095, y: 1.06, z: 0.1, c: ['#ff5a5f', '#ffd23f', '#3f8cff', '#2ec46b'][i] }); b.cyl(0.075, 0.2, 9, { x: -0.3, y: 0.97, z: 0.42, rz: PI / 2, c: '#e9b56c' }).cyl(0.022, 0.3, 6, { x: -0.3, y: 0.96, z: 0.6, rx: PI / 2, c: '#8b5530' });
    for (i = 0; i < (lite() ? 4 : 10); i++) b.tube([[0, 0, 0, 0.012], [0.05, 0.03, 0.01, 0.014], [0.09, 0, 0.02, 0.012]], 3, { x: -0.6 + (i * 0.37) % 1.3, y: i % 2 ? 0.91 : 0.02, z: 0.2 + (i * 0.29) % 0.5 + (i % 2 ? 0 : 0.5), ry: i * 1.3, c: '#ffe2ac', pt: true });
    return group(b);
  }
  // what stands on the balcony over room i of the Great Lodge (D.LODGE.rooms, in the same order): w the deck's width, y its top, z near its front
  function balcony(b, i, w, y, z) {
    var x = (i % 2 ? 1 : -1) * w * 0.3, k = i % 8, j;
    b.put({ x: x, y: y, z: z, s: 1.5 }, function () {
      if (k === 0) { b.cyl(0.15, 0.2, 12, { y: 0.12, c: '#ff5a5f' }).cyl(0.17, 0.04, 12, { y: 0.24, c: '#fff3d6' }).ball(0.04, 0.04, 0.04, { y: 0.29, c: '#ffd23f' }); [-1, 1].forEach(function (s) { b.box(0.1, 0.04, 0.05, { x: s * 0.18, y: 0.17, c: '#7d4a22' }); }); }                       // a big pot
      else if (k === 1) for (j = 0; j < 4; j++) b.box(0.36 - j * 0.03, 0.085, 0.24, { x: (j % 2 - 0.5) * 0.05, y: 0.045 + j * 0.088, c: ['#3f8cff', '#ff5a5f', '#ffd23f', '#34c77b'][j] });                                                                  // a pile of books
      else if (k === 2) b.cyl(0.19, 0.24, 14, { y: 0.14, c: '#ff5a5f' }).cyl(0.2, 0.035, 14, { y: 0.03, c: '#fff3d6' }).cyl(0.2, 0.035, 14, { y: 0.26, c: '#fff3d6' }).box(0.03, 0.03, 0.3, { x: 0.05, y: 0.3, ry: 0.7, c: '#7d4a22' });                                       // a drum
      else if (k === 3) b.ball(0.15, 0.16, 0.13, { y: 0.15, c: '#c98a4e' }).ball(0.12, 0.12, 0.11, { y: 0.38, c: '#c98a4e' }).ball(0.05, 0.05, 0.04, { x: -0.09, y: 0.48, c: '#8b5530' }).ball(0.05, 0.05, 0.04, { x: 0.09, y: 0.48, c: '#8b5530' }).ball(0.055, 0.045, 0.04, { y: 0.35, z: 0.1, c: '#fff3d6' });   // a teddy bear
      else if (k === 4) { b.box(0.62, 0.14, 0.18, { y: 0.07, c: '#8b5530' }); for (j = 0; j < 4; j++) b.ball(0.09, 0.09, 0.09, { x: -0.22 + j * 0.147, y: 0.2, c: ['#ff5d8f', '#ffd23f', '#ff5d8f', '#b06bff'][j] }); }                                      // a box of flowers
      else if (k === 5) { for (j = 0; j < 3; j++) b.cyl(0.018, 0.3, 6, { x: Math.sin(j * 2.1) * 0.08, y: 0.14, z: Math.cos(j * 2.1) * 0.08, c: '#7d4a22' }); b.cyl(0.07, 0.42, 10, { y: 0.36, rx: 0.9, c: '#3f8cff' }).cyl(0.085, 0.06, 10, { y: 0.5, z: 0.17, rx: 0.9, c: '#ffd23f' }); }   // a telescope
      else if (k === 6) b.box(0.44, 0.1, 0.15, { y: 0.08, c: '#ff5a5f' }).box(0.3, 0.05, 0.12, { y: 0.15, c: '#fff3d6' }).cyl(0.014, 0.42, 6, { y: 0.36, c: '#7d4a22' }).box(0.2, 0.26, 0.015, { x: 0.12, y: 0.38, c: '#ffffff' });                                                       // a toy boat
      else b.box(0.04, 0.46, 0.05, { x: -0.18, y: 0.23, c: '#7d4a22' }).box(0.04, 0.46, 0.05, { x: 0.18, y: 0.23, c: '#7d4a22' }).box(0.44, 0.05, 0.07, { y: 0.47, c: '#7d4a22' }).lathe([[0.13, 0], [0.09, 0.1], [0.06, 0.18], [0, 0.21]], 12, { y: 0.21, c: '#ffd23f' });                        // a bell
    });
  }
  // THE GREAT LODGE with n parts, three to a floor (data.js D.LODGE): the walls, then the windows, then the balcony's railing with
  // something of the room behind it (balcony()): log storeys on a stone foot, a balcony and lit windows on each, a steep shingled roof with
  // a flag. It grows a storey a floor up to TALL, and from then on trades a storey for a golden one, so it never leaves the screen.
  var TALL = 8;
  function lodge(w, d, n) {
    var b = C(), gl = C(), y = 0.5, P = D.LODGE.parts, t = Math.min(Math.ceil(n / P), TALL), gold = Math.max(0, n / P - TALL), i, j, H = 1.25;
    b.box(w + 0.2, 0.5, d + 0.2, { y: 0.25, c: '#8d98ae', r: 0.02 }); footing(b, w + 0.24, d + 0.24, 0.5, 80);
    for (i = 0; i < t; i++) {
      var k = 1 - i * 0.055, ww = w * k, dd = d * k, go = i + 1 <= gold + 0.01, part = Math.min(P, n - i * P), c = go ? '#ffd23f' : i % 2 ? '#b9743a' : '#a8632e', L = lite() ? 3 : 4, lh = (H - 0.12) / L;
      b.box(ww - 0.08, H, dd - 0.08, { y: y + H / 2, c: c, k: 0.6, r: 0 });
      // round logs, crossing at the corners with their cut ends showing
      for (j = 0; j < L; j++) { var ly = y + 0.06 + lh * (j + 0.5), lc = i + (j + 0.5) / L < gold ? '#ffd23f' : c, sh = 0.94 + 0.1 * ((j * 7 + i * 3) % 3) / 2; [-1, 1].forEach(function (s) { b.cyl(lh * 0.54, ww + 0.26, lite() ? 6 : 8, { rz: PI / 2, y: ly, z: s * (dd / 2 - 0.04), c: lc, k: sh, r: 0 }).cyl(lh * 0.54, dd + 0.26, lite() ? 6 : 8, { rx: PI / 2, y: ly, x: s * (ww / 2 - 0.04), c: lc, k: sh * 0.96, r: 0 }); if (!lite()) [-1, 1].forEach(function (e) { b.cyl(lh * 0.42, 0.02, 7, { rz: PI / 2, x: e * (ww / 2 + 0.135), y: ly, z: s * (dd / 2 - 0.04), r: 0, c: go ? '#fff0a0' : '#f3c98b' }).cyl(lh * 0.42, 0.02, 7, { rx: PI / 2, x: e * (ww / 2 - 0.04), y: ly, z: s * (dd / 2 + 0.135), r: 0, c: go ? '#fff0a0' : '#f3c98b' }); }); }); }
      var nw = i ? 4 : 2; if (part > 1) for (j = 0; j < nw; j++) pane(b, gl, 0.42, 0.5, { x: i ? (j - 1.5) * ww / 4.4 : (j ? 1 : -1) * ww * 0.33, y: y + H * 0.53, z: dd / 2 + 0.11, c: '#fff3d6', glass: '#ffe28a', shut: lite() ? null : go ? '#c98b1a' : '#2f8f5b' });
      if (part > 1) [-1, 1].forEach(function (s) { pane(b, gl, 0.42, 0.5, { x: s * (ww / 2 + 0.11), y: y + H * 0.53, z: 0, ry: s * PI / 2, c: '#fff3d6', glass: '#ffe28a' }); });
      // the balcony: a deck on beams with a railing along the front
      var by = y + H, bw = ww + 0.34, bd = dd + 0.46; b.box(bw, 0.1, bd, { y: by, c: '#fff3d6', r: 0.025 });
      if (part >= P) balcony(b, i, bw, by + 0.05, bd / 2 - 0.13);
      if (i < t - 1) { var rz = bd / 2 - 0.05, m = lite() ? 5 : 9; b.box(bw, 0.05, 0.05, { y: by + 0.3, z: rz, c: '#fff3d6', r: 0.012 }); for (j = 0; j <= m; j++) b.box(0.045, 0.28, 0.045, { x: -bw / 2 + 0.03 + j * (bw - 0.06) / m, y: by + 0.17, z: rz, c: '#fff3d6', r: 0 }); }
      if (!lite()) for (j = 0; j < 4; j++) b.box(0.08, 0.1, 0.26, { x: -ww * 0.42 + j * ww * 0.28, y: by - 0.09, z: dd / 2 + 0.16, c: '#7d4a22', r: 0.012 });
      y += H;
    }
    // the front door under a little porch, with steps and lanterns
    door(b, 0.62, 1.0, { x: -0.31, y: 1.02, z: d / 2 + 0.1, c: '#7d4a22', trim: '#fff3d6', side: 1 }); door(b, 0.62, 1.0, { x: 0.31, y: 1.02, z: d / 2 + 0.1, c: '#7d4a22', trim: '#fff3d6', side: -1 }); [-0.72, 0.72].forEach(function (x) { b.box(0.11, 1.12, 0.11, { x: x, y: 1.06, z: d / 2 + 0.62, c: '#7d4a22', r: 0.02 }); gl.box(0.1, 0.14, 0.1, { x: x, y: 1.3, z: d / 2 + 0.72, c: '#fff0a0', r: 0.02 }); });
    b.box(1.7, 0.16, 0.74, { y: 0.42, z: d / 2 + 0.44, c: '#aab4c8', r: 0.03 }).box(1.5, 0.16, 0.3, { y: 0.24, z: d / 2 + 0.92, c: '#c0c9da', r: 0.03 }).box(1.5, 0.14, 0.3, { y: 0.07, z: d / 2 + 1.16, c: '#aab4c8', r: 0.03 });
    b.put({ y: 0, z: d / 2 + 0.4 }, function () { b.gable(1.75, 1.0, 1.62, 0.3, { c: '#2f8f5b', rows: 2, sw: 0.32 }); });
    var kk = 1 - (t - 1) * 0.055, rw = w * kk + 0.85, rd = d * kk + 0.85; b.hip(rw, rd, y + 0.04, 2.15, { c: '#2f8f5b', rows: lite() ? 5 : 7, sw: lite() ? 0.7 : 0.56, seed: 12 });
    chimney(b, w * kk * 0.3, y + 0.75, -d * kk * 0.12, 1.25, '#aab4c8');
    b.cyl(0.035, 1.5, 7, { y: y + 2.7, r: 0, c: '#ffffff' }).ball(0.075, 0.075, 0.075, { y: y + 3.47, seg: 8, rows: 6, c: '#ffd23f' });
    var g = group(b), f = C(); lit(g, gl);
    f.grid(6, 2, function (u, v) { return [u * 0.92, (v - 0.5) * 0.5, Math.sin(u * 5) * 0.07 * u, 0.96 + 0.1 * Math.cos(u * 5)]; }, { c: '#ff5d8f', two: true }).slab(C.star(5, 0.14, 0.06), 0.03, { x: 0.42, z: 0.06, c: '#ffffff' });
    var flag = f.mesh(); flag.position.set(0.03, y + 3.12, 0); g.add(flag);
    g.userData = { flag: flag, top: y + 3.4 };
    return g;
  }

  // THE MAKERS' HOUSE (data.js D.MAKERS): a floor for each of them, in their colour with their sign on it. A floor that is
  // still waiting for somebody is bare boards with a question mark. rooms: their ids from the ground up, '' for nobody yet.
  var TRADE = {
    carver: ['#ff9f1c', function (b) { b.box(0.34, 0.4, 0.06, { y: 0.14, z: 0.02, c: '#8b5530', r: 0.02 }).box(0.38, 0.08, 0.16, { y: -0.08, z: 0.06, c: '#c98b4b', r: 0.02 }); [-0.14, 0.14].forEach(function (x) { b.box(0.06, 0.24, 0.06, { x: x, y: -0.22, z: 0.05, c: '#8b5530', r: 0.01 }); }); }],
    fiddler: ['#ff5d8f', function (b) { b.put({ rz: -0.6 }, function () { b.ball(0.17, 0.15, 0.06, { y: -0.18, z: 0.03, seg: 10, rows: 5, c: '#a8532a' }).ball(0.13, 0.12, 0.06, { y: 0.02, z: 0.03, seg: 10, rows: 5, c: '#a8532a' }).box(0.05, 0.36, 0.05, { y: 0.24, z: 0.06, c: '#3b2a1a', r: 0.01 }).box(0.09, 0.06, 0.05, { y: 0.42, z: 0.06, c: '#3b2a1a', r: 0.01 }); }); b.put({ rz: 0.85, z: 0.05 }, function () { b.box(0.025, 0.72, 0.025, { c: '#fff3d6', r: 0 }); }); }],
    guard: ['#4a63c8', function (b) { b.box(0.3, 0.36, 0.12, { y: -0.06, z: 0.04, c: '#ffe066', r: 0.03 }).box(0.38, 0.07, 0.16, { y: 0.15, z: 0.04, c: '#2b2d42', r: 0.02 }).box(0.38, 0.07, 0.16, { y: -0.26, z: 0.04, c: '#2b2d42', r: 0.02 }).box(0.04, 0.36, 0.14, { y: -0.06, z: 0.05, c: '#2b2d42', r: 0 }).tube([[-0.1, 0.18, 0.04, 0.02], [0, 0.34, 0.04, 0.02], [0.1, 0.18, 0.04, 0.02]], 5, { c: '#2b2d42' }); }],
    garden: ['#36c46b', function (b) { b.tube([[0, -0.34, 0.03, 0.03], [0.03, -0.1, 0.03, 0.03], [0, 0.1, 0.03, 0.03]], 5, { c: '#1f7a3c' }).ball(0.12, 0.05, 0.03, { x: 0.12, y: -0.18, z: 0.03, rz: 0.5, seg: 7, rows: 4, c: '#2fb64c' }); for (var i = 0; i < 5; i++) b.ball(0.1, 0.1, 0.04, { x: Math.cos(i * 1.257 + 0.3) * 0.14, y: 0.14 + Math.sin(i * 1.257 + 0.3) * 0.14, z: 0.03, seg: 7, rows: 4, c: '#ff5d8f' }); b.ball(0.08, 0.08, 0.05, { y: 0.14, z: 0.06, seg: 7, rows: 4, c: '#ffd23f' }); }],
    clerk: ['#9b7bff', function (b) { b.box(0.42, 0.56, 0.04, { z: 0.02, rz: 0.06, c: '#c9d6ea', r: 0.02 }); for (var i = 0; i < 4; i++) b.box(0.28 - 0.08 * (i % 2), 0.04, 0.02, { x: -0.02, y: 0.17 - i * 0.12, z: 0.045, c: i ? '#4b5675' : '#ff5d8f', r: 0 }); b.put({ x: 0.2, y: -0.14, z: 0.07, rz: -0.5 }, function () { b.cyl(0.035, 0.4, 6, { c: '#ff9f1c', r: 0 }); }); }]
  };
  // what is on their sign, for them to hold as well
  function trade(id) { var b = C(); TRADE[id][1](b); return group(b); }
  function makers(w, d, rooms) {
    var b = C(), gl = C(), y = 0, H = 1.62;
    rooms.forEach(function (id, i) {
      var q = TRADE[id], c = q ? q[0] : '#d9bd8c', h = i ? H : H + 0.24, z = d / 2;
      if (!i) walls(b, w, d, h, c, '#ffffff', 90);
      else {
        [[0, d / 2, 0, w], [w / 2, 0, PI / 2, d], [0, -d / 2, PI, w], [-w / 2, 0, -PI / 2, d]].forEach(function (e, j) { b.put({ x: e[0], y: y + h / 2, z: e[1], ry: e[2] }, function () { b.boards(e[3] - 0.1, h, Math.round((lite() ? 7 : 11) * e[3] / 3.6), { c: c, seed: 91 + i * 4 + j, d: 0.04, kb: 0.74 }); }); });
        b.box(w - 0.06, h, d - 0.06, { y: y + h / 2, c: c, k: 0.55, r: 0 }); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (e) { b.box(0.17, h, 0.17, { x: e[0] * w / 2, y: y + h / 2, z: e[1] * d / 2, c: '#ffffff', kb: 0.84, r: 0.025 }); });
      }
      var my = y + h - 0.76;
      // their sign on the left, a lit window on the right, the door or a window with flowers between them
      b.box(0.94, 0.94, 0.07, { x: -1.4, y: my, z: z + 0.07, c: '#8b5530', r: 0.03 }).box(0.82, 0.82, 0.05, { x: -1.4, y: my, z: z + 0.1, c: '#fffaf0', r: 0.02 });
      b.put({ x: -1.4, y: my, z: z + 0.14 }, function () { if (q) q[1](b); else { b.tube([[-0.14, 0.12, 0.02, 0.045], [-0.08, 0.26, 0.02, 0.045], [0.08, 0.26, 0.02, 0.045], [0.14, 0.12, 0.02, 0.045], [0.02, -0.02, 0.02, 0.045], [0, -0.13, 0.02, 0.045]], 6, { c: '#9b7bff' }).ball(0.055, 0.055, 0.04, { y: -0.27, z: 0.02, seg: 7, rows: 5, c: '#9b7bff' }); } });
      pane(b, gl, 0.6, 0.58, { x: 1.4, y: my, z: z + 0.06, glass: q ? '#ffe28a' : '#7f8aa3', shut: lite() ? null : '#ffffff' });
      if (i) pane(b, gl, 0.74, 0.62, { x: 0, y: my, z: z + 0.06, glass: q ? '#ffe28a' : '#7f8aa3', flowers: !!q });
      else { door(b, 0.8, 1.3, { x: 0, y: 0.72, z: z + 0.04, c: '#3c4b6b', trim: '#ffffff' }); b.box(1.1, 0.12, 0.13, { y: 1.42, z: z + 0.07, c: '#ffffff', r: 0.02 }).box(1.3, 0.12, 0.42, { y: 0.06, z: z + 0.26, c: '#aab4c8', r: 0.03 }); }
      [-1, 1].forEach(function (s) { pane(b, gl, 0.6, 0.58, { x: s * (w / 2 + 0.05), y: my, z: 0, ry: s * PI / 2, glass: q ? '#ffe28a' : '#7f8aa3' }); });
      y += h; b.box(w + 0.26, 0.13, d + 0.26, { y: y, c: '#ffffff', r: 0.03 });
    });
    b.hip(w + 0.75, d + 0.75, y + 0.05, 1.3, { c: '#ff7a45', rows: lite() ? 5 : 7, sw: lite() ? 0.6 : 0.42, seed: 14 }); chimney(b, w * 0.28, y + 0.5, -d * 0.12, 1.1, '#aab4c8');
    var g = group(b); lit(g, gl); return g;
  }

  // ---------------------------------------------------------------- things you carry
  var GLOW = { golden: '#6b4a00', frost: '#0e3a52', ember: '#7a2200', star: '#3b1f8a' }, ITEMS = {};
  // an item in the wood it's made of (sp: a key of HW.DATA.SPECIES). Copies share one shape and are one draw call each.
  function item(kind, sp) { var k = kind + (sp || ''); return (ITEMS[k] || (ITEMS[k] = newItem(kind, sp || 'pine'))).clone(); }
  function newItem(kind, sp) {
    if (kind === 'coin') return coin();
    var b = C(), W = (HW.DATA && HW.DATA.SPECIES[sp]) || { bark: '#a8652f', plank: '#f2c77e' }, wood = W.plank, deep = mix(wood, W.bark, 0.42), glow = GLOW[sp] || null, f = lite(), i;
    if (kind === 'log') {
      b.put({ y: 0.16, rz: PI / 2 }, function () {
        var n = f ? 8 : 11, r = C.rng(sp.length + 3), rid = []; for (i = 0; i <= n; i++) rid.push(0.8 + r() * 0.36); rid[n] = rid[0];
        b.lathe([[0.15, -0.43, 0.95], [0.162, -0.4], [0.158, 0], [0.162, 0.4], [0.15, 0.43, 0.95]], n, { c: W.bark, kf: function (a) { return rid[Math.round(a / 6.2832 * n) % (n + 1)]; } });
        [1, -1].forEach(function (s) { b.put({ rx: s < 0 ? PI : 0 }, function () { b.lathe([[0.152, 0.43], [0.1, 0.434], [0.095, 0.434, 1, deep], [0.074, 0.434, 1, deep], [0.069, 0.434], [0.03, 0.436], [0, 0.436, 1, deep]], n, { c: wood }); }); });
        if (!f) b.tube([[0.13, 0.12, 0.05, 0.045], [0.2, 0.17, 0.08, 0.036]], 6, { c: W.bark, k: 0.9, open: true }).cyl(0.035, 0.012, 6, { x: 0.202, y: 0.172, z: 0.08, rz: -PI / 2 + 0.6, c: wood, r: 0 });
      });
    } else if (kind === 'plank') {
      b.box(0.95, 0.095, 0.32, { y: 0.055, c: wood, r: 0.018 });
      // the grain, a knot and nail heads
      [[-0.09, 0.8, 0], [-0.02, 0.66, 0.08], [0.06, 0.74, -0.06], [0.115, 0.5, 0.12]].forEach(function (q) { b.box(q[1], 0.004, 0.012, { x: q[2], y: 0.1035, z: q[0], c: deep, r: 0 }); }); if (!f) b.cyl(0.032, 0.005, 7, { x: -0.22, y: 0.1035, z: 0.03, sx: 1.5, c: deep, r: 0 });
      [-1, 1].forEach(function (s) { b.box(0.004, 0.03, 0.24, { x: s * 0.4755, y: 0.06, c: deep, r: 0 }); });
    } else {
      // a little chair: a painted red frame, turned legs, a slatted back and a seat in its wood
      var red = '#ff5a5f';
      b.box(0.43, 0.06, 0.41, { y: 0.245, c: wood, r: 0.025 }).box(0.36, 0.008, 0.014, { y: 0.278, z: 0.05, c: deep, r: 0 }).box(0.32, 0.008, 0.014, { y: 0.278, z: -0.06, c: deep, r: 0 });
      [[-0.17, -0.165], [0.17, -0.165], [-0.17, 0.16], [0.17, 0.16]].forEach(function (q) { if (f) b.box(0.05, 0.22, 0.05, { x: q[0], y: 0.11, z: q[1], c: red, r: 0 }); else b.lathe([[0.02, 0], [0.03, 0.07], [0.022, 0.1], [0.034, 0.17], [0.03, 0.22]], 6, { x: q[0], y: 0, z: q[1], c: red }); });
      [-0.18, 0.18].forEach(function (x) { b.box(0.05, 0.38, 0.05, { x: x, y: 0.43, z: -0.18, c: red, r: 0.015 }); }); b.box(0.42, 0.085, 0.055, { y: 0.585, z: -0.18, c: red, r: 0.022 }).box(0.36, 0.05, 0.04, { y: 0.36, z: -0.18, c: red, r: 0.01 }); [-0.09, 0, 0.09].forEach(function (x) { b.box(0.035, 0.2, 0.025, { x: x, y: 0.46, z: -0.18, c: wood, r: 0 }); });
      if (!f) [-0.17, 0.17].forEach(function (x) { b.box(0.022, 0.022, 0.3, { x: x, y: 0.085, c: red, r: 0 }); });
    }
    return b.mesh({ glow: glow && kind !== 'furn' ? glow : null });
  }
  function pallet(w, d, h) { var b = C(), n = Math.max(3, Math.round(d / 0.22)), i; for (i = 0; i < n; i++) b.box(w, h * 0.28, d / n - 0.035, { y: h * 0.86, z: -d / 2 + (i + 0.5) * d / n, c: '#c98b4b', k: 0.92 + 0.1 * (i % 2), r: 0.012 }); [-0.42, 0, 0.42].forEach(function (x) { b.box(0.1, h * 0.72, d * 0.96, { x: x * w, y: h * 0.36, c: '#a8703a', r: 0.012 }); }); return b.mesh(); }
  function coin() { var b = C(); b.lathe([[0, -0.03, 0.9], [0.2, -0.03, 0.9], [0.22, -0.015], [0.22, 0.015], [0.2, 0.03, 1.1], [0.165, 0.03, 1.1], [0.16, 0.018, 0.85], [0, 0.018, 0.95]], lite() ? 10 : 16, { c: '#ffd23f' }).slab(C.star(5, 0.1, 0.045), 0.02, { y: 0.02, rx: -PI / 2, c: '#fff0a0' }); return b.mesh({ glow: '#5a3c00' }); }
  function bills() { var b = C(); for (var i = 0; i < 3; i++) b.box(0.5, 0.03, 0.26, { x: 0.006 * (i - 1), y: 0.016 + i * 0.032, z: 0.004 * (i % 2), c: '#4cd964', k: 0.94 + 0.06 * i, r: 0.006 }); b.box(0.12, 0.105, 0.272, { y: 0.05, c: '#ffffff', r: 0.01 }).cyl(0.05, 0.006, 8, { x: 0.16, y: 0.099, c: '#c9f7d2', r: 0 }).cyl(0.05, 0.006, 8, { x: -0.16, y: 0.099, c: '#c9f7d2', r: 0 }); return b.mesh(); }

  // ---------------------------------------------------------------- round the camp
  function fence(len) {
    var b = C(), n = Math.max(2, Math.round(len / 1.4)), r = C.rng(Math.round(len * 7)), i;
    for (i = 0; i <= n; i++) { var x = -len / 2 + i * len / n; b.box(0.16, 0.86, 0.16, { x: x, y: 0.43, c: '#ffffff', r: 0.025, kb: 0.8 }).box(0.21, 0.05, 0.21, { x: x, y: 0.88, c: '#ffffff', r: 0.02 }); if (!lite()) b.lathe([[0.1, 0], [0.0, 0.09, 1.05]], 4, { x: x, y: 0.9, ry: PI / 4, c: '#ffffff' }); if (i < n) [0.32, 0.66].forEach(function (y) { b.box(len / n - 0.1, 0.12, 0.06, { x: x + len / n / 2, y: y, rz: (r() - 0.5) * 0.025, c: '#ffffff', k: 0.95 + r() * 0.06, r: 0.015 }); }); }
    return group(b);
  }
  // the plank bridge customers come over (it lies flat: people walk on it as on the ground)
  function bridge(w, L) {
    var b = C(), n = Math.round(L / 0.3), r = C.rng(9), i; for (i = 0; i < n; i++) b.box(w * (0.98 + r() * 0.05), 0.07, L / n - 0.03, { y: 0.012, z: -L / 2 + (i + 0.5) * L / n, c: '#c98b4b', k: 0.88 + r() * 0.2, r: 0.015 });
    [-1, 1].forEach(function (s) { b.box(0.13, 0.14, L + 0.1, { x: s * w * 0.46, y: 0.06, c: '#8b5530', r: 0.025 }); for (i = 0; i < 4; i++) b.box(0.14, 0.72, 0.14, { x: s * (w * 0.5 + 0.06), y: 0.33, z: -L / 2 + 0.12 + i * (L - 0.24) / 3, c: '#8b5530', r: 0.03 }).ball(0.09, 0.07, 0.09, { x: s * (w * 0.5 + 0.06), y: 0.71, z: -L / 2 + 0.12 + i * (L - 0.24) / 3, seg: 7, rows: 5, c: '#ffd23f' }); var P = []; for (i = 0; i <= 9; i++) P.push([s * (w * 0.5 + 0.06), 0.57 - 0.1 * Math.sin((i % 3) / 3 * PI), -L / 2 + 0.12 + i * (L - 0.24) / 9, 0.028]); b.tube(P, 5, { c: '#f3d9a4', open: true }); });
    return group(b);
  }
  // the Legacy tree: a great old stump on a ring of stones, with a young golden tree growing out of it and a seed of
  // light turning above (world.js turns `gem`, sways `sprout`)
  function stone() {
    var g, b = C(), r = C.rng(14), i, n = lite() ? 12 : 20, rid = [];
    b.lathe([[1.56, 0, 0.8], [1.52, 0.1], [1.44, 0.17, 1.05], [0, 0.17, 0.85]], n, { c: '#cfd6e4' });
    for (i = 0; i < 13; i++) { var a = i / 13 * 6.283; b.box(0.5 + r() * 0.16, 0.26 + r() * 0.1, 0.36, { x: Math.cos(a) * 1.4, y: 0.15, z: Math.sin(a) * 1.4, ry: -a + PI / 2 + (r() - 0.5) * 0.2, c: ['#aab4c8', '#c9d1e0', '#97a2b8'][i % 3], r: 0.09, kb: 0.8 }); if (i % 2) b.ball(0.13, 0.05, 0.11, { x: Math.cos(a) * 1.36, y: 0.29, z: Math.sin(a) * 1.36, seg: 6, rows: 4, c: '#6cc22c' }); }
    for (i = 0; i <= n; i++) rid.push(0.82 + r() * 0.3); rid[n] = rid[0];
    b.lathe([[1.0, 0.1, 0.7], [0.96, 0.3, 0.85], [0.92, 0.7], [0.94, 0.96, 1.08], [0.88, 1.03, 1.12], [0.83, 1.02, 0.8]], n, { c: '#8b5530', rf: function (an, y) { return 1 + 0.42 * Math.exp(-(y - 0.1) * 4.5) * Math.max(0, Math.cos(an * 3 + 0.6)) + 0.03 * Math.cos(an * 9); }, kf: function (an) { return rid[Math.round(an / 6.2832 * n) % (n + 1)]; } });
    // the cut face, ring upon ring
    var pf = [[0.86, 1.02]]; [0.74, 0.6, 0.47, 0.34].forEach(function (q) { pf.push([q + 0.03, 1.03], [q + 0.02, 1.03, 1, '#d99a52'], [q - 0.02, 1.03, 1, '#d99a52'], [q - 0.03, 1.03]); }); pf.push([0, 1.035]); b.lathe(pf, n, { c: '#f3c98b' });
    b.slab([[0, -0.19], [0.17, 0.0], [0.17, 0.11], [0.09, 0.17], [0, 0.1], [-0.09, 0.17], [-0.17, 0.11], [-0.17, 0]], 0.03, { x: 0, y: 1.045, z: 0.42, rx: -PI / 2, c: '#ff5d8f' });
    [[0.95, 0.35, 2], [-0.4, 0.9, 1], [-0.9, -0.35, 2]].forEach(function (q) { for (i = 0; i < q[2]; i++) b.lathe([[0.03, 0], [0.026, 0.09], [0.075, 0.09, 0.9], [0.06, 0.14], [0, 0.165, 1.1]], 7, { x: q[0] * 1.13 + i * 0.12, y: 0.17, z: q[1] * 1.13 + i * 0.05, s: 1.3 - i * 0.4, cf: function (an, y) { return y < 0.085 ? '#fff3d6' : '#ff5a5f'; } }); });
    g = group(b);
    var sprout = new THREE.Group(), s = C(), l = C(); sprout.position.y = 1.04; g.add(sprout);
    s.tube([[0, -0.05, 0, 0.09, 0.8], [0.03, 0.3, 0.01, 0.065], [-0.02, 0.6, 0, 0.055], [0.01, 0.92, 0, 0.045]], 7, { c: '#6b4a1a' }).tube([[0.01, 0.55, 0, 0.035], [0.2, 0.74, 0.06, 0.028], [0.31, 0.9, 0.09, 0.02]], 5, { c: '#6b4a1a' }).tube([[-0.01, 0.62, 0, 0.035], [-0.2, 0.82, -0.07, 0.028], [-0.29, 0.95, -0.1, 0.02]], 5, { c: '#6b4a1a' }); sprout.add(s.mesh());
    l.crown([[0, 1.18, 0, 0.5], [0.36, 0.95, 0.1, 0.33], [-0.34, 1.0, -0.1, 0.35], [0.02, 0.95, -0.34, 0.3], [-0.04, 0.92, 0.34, 0.3]], { c: '#ffd23f', seed: 5, det: lite() ? 1 : 2, knobs: 10, leaves: lite() ? 12 : 70, leaf: 0.15, lc: ['#fff0a0', '#ffb21f'] }); sprout.add(l.mesh({ glow: '#6b4a00' }));
    var gem = M.mesh(new THREE.OctahedronGeometry(1, 0), M.mat('#c9b6ff', { emissive: '#4a2fb0' }), 0, 3.3, 0, false); gem.scale.set(0.24, 0.36, 0.24); g.add(gem);
    g.userData = { gem: gem, sprout: sprout };
    return g;
  }

  // ---------------------------------------------------------------- pets (looks.js): a small animal that trots after you
  // o: { c, belly, ear: 'round' | 'point', tail: 'flat' | 'bushy' | 'curl' | 'stub', tip, size, long (legs), antlers, glow, teeth }
  function pet(o) {
    var g = new THREE.Group(), body = new THREE.Group(), leg = o.long || 0.22, c = o.c, b2 = o.belly || '#fff3d6', i, dk = dark(c, 0.62), mo = { glow: o.glow || null }, n = lite() ? 9 : 14, b = C(), hoof = !!o.antlers; g.add(body);
    // the body: chest, waist and rump in one, paler underneath, a ruff at the neck
    b.ball(0.25, 0.24, 0.43, { y: leg + 0.24, seg: n, rows: 9, c: c, df: function (x, y, z) { return 1 + 0.62 * z * z * (1 - z * z); }, cf: function (x, y) { return y < -0.5 ? b2 : c; }, kf: function (x, y) { return 0.92 + 0.1 * y; } });
    b.ball(0.185, 0.2, 0.17, { y: leg + 0.25, z: 0.29, seg: n, rows: 7, c: b2, df: function (x, y, z) { return 1 + 0.06 * Math.cos(Math.atan2(x, y) * 8) * (z > 0 ? 1 : 0); } });
    if (hoof) [[0.16, 0.1], [0.19, -0.08], [0.15, -0.24], [-0.16, 0.06], [-0.19, -0.12], [-0.14, -0.27]].forEach(function (q) { b.ball(0.03, 0.015, 0.035, { x: q[0], y: leg + 0.4, z: q[1], rz: -q[0] * 4, seg: 6, rows: 4, c: b2 }); });
    body.add(b.mesh(mo));
    var head = new THREE.Group(), h = C(), ey = C(), pt = o.ear === 'point'; head.position.set(0, leg + 0.52, 0.42); body.add(head);
    h.ball(0.24, 0.22, 0.22, { seg: n, rows: 9, c: c, df: function (x, y, z) { return 1 + (y < 0 && y > -0.7 && z > -0.2 ? 0.07 * Math.abs(x) : 0); } });
    if (!hoof) [-1, 1].forEach(function (s) { h.ball(0.1, 0.085, 0.07, { x: s * 0.13, y: -0.07, z: 0.135, ry: s * 0.7, seg: 8, rows: 6, c: b2 }); });
    h.tube([[0, -0.05, 0.1, 0.11], [0, -0.06, 0.2, 0.09], [0, -0.065, 0.285, hoof ? 0.075 : 0.055]], 9, { c: hoof ? c : b2 });
    [-1, 1].forEach(function (s) {
      if (pt) h.put({ x: s * 0.135, y: 0.12, z: -0.02, rz: s * -0.2 }, function () {   // a cone, thin from front to back, with a dark tip and a pink inside
        var flat = function (a) { return 1 - 0.5 * Math.cos(a) * Math.cos(a); };
        h.lathe([[0.098, 0], [0.085, 0.09], [0.052, 0.19]], 9, { c: c, rf: flat }).lathe([[0.052, 0.19, 0.9], [0.024, 0.255], [0, 0.29]], 9, { c: dk, rf: flat });
        h.slab([[-0.052, 0.03], [0.052, 0.03], [0.034, 0.12], [0, 0.2], [-0.034, 0.12]], 0.012, { z: 0.043, rx: -0.14, c: '#ffc2b8' });
      });
      else if (hoof) h.ball(0.06, 0.13, 0.03, { x: s * 0.27, y: 0.09, z: -0.04, rz: s * -1.05, seg: 8, rows: 6, c: c }).ball(0.034, 0.09, 0.02, { x: s * 0.272, y: 0.09, z: -0.02, rz: s * -1.05, seg: 7, rows: 5, c: '#ffc2b8' });
      else h.ball(0.078, 0.078, 0.05, { x: s * 0.17, y: 0.17, z: -0.02, seg: 9, rows: 6, c: c }).ball(0.045, 0.045, 0.03, { x: s * 0.17, y: 0.17, z: 0.015, seg: 7, rows: 5, c: '#ffc2b8' });
      ey.ball(0.045, 0.058, 0.03, { x: s * 0.1, y: 0.045, z: 0.18, ry: s * 0.4, seg: 9, rows: 6, c: '#2a2230' }).ball(0.015, 0.017, 0.012, { x: s * 0.1 + 0.014, y: 0.065, z: 0.206, seg: 6, rows: 4, c: '#ffffff' });
      if (o.antlers) { var an = o.antlers; h.tube([[s * 0.09, 0.17, -0.03, 0.03], [s * 0.18, 0.36, -0.06, 0.027], [s * 0.32, 0.52, -0.03, 0.022], [s * 0.34, 0.68, 0.0, 0.012]], 6, { c: an }).tube([[s * 0.17, 0.33, -0.05, 0.024], [s * 0.15, 0.46, 0.05, 0.02], [s * 0.16, 0.55, 0.08, 0.01]], 5, { c: an }).tube([[s * 0.26, 0.46, -0.05, 0.022], [s * 0.2, 0.6, -0.07, 0.017], [s * 0.2, 0.7, -0.05, 0.009]], 5, { c: an }).tube([[s * 0.3, 0.5, -0.04, 0.02], [s * 0.43, 0.56, -0.03, 0.016], [s * 0.48, 0.65, 0, 0.009]], 5, { c: an }); }
      if (!lite() && !hoof) [0, 1].forEach(function (w) { ey.tube([[s * 0.06, -0.06 - w * 0.02, 0.28, 0.004], [s * 0.2, -0.045 - w * 0.05, 0.27, 0.003]], 3, { c: '#ffffff', pt: true }); });
    });
    ey.ball(0.045, 0.034, 0.03, { y: -0.03, z: hoof ? 0.335 : 0.32, seg: 8, rows: 5, c: '#2a2230' }); if (!o.teeth) ey.tube([[-0.045, -0.115, 0.265, 0.007], [0, -0.13, 0.285, 0.009], [0.045, -0.115, 0.265, 0.007]], 4, { c: '#6b2f2f', pt: true });
    if (o.teeth) ey.box(0.035, 0.075, 0.018, { x: -0.019, y: -0.15, z: 0.265, c: '#ffffff', r: 0.006 }).box(0.035, 0.075, 0.018, { x: 0.019, y: -0.15, z: 0.265, c: '#ffffff', r: 0.006 });
    head.add(h.mesh(mo), ey.mesh({ kind: 'basic' }));
    var tail = new THREE.Group(), t = C(), tp = o.tip || '#ffffff'; tail.position.set(0, leg + 0.3, -0.38); body.add(tail);
    if (o.tail === 'flat') { tp = o.tip || '#5a3a24'; t.ball(0.15, 0.035, 0.27, { y: -0.04, z: -0.26, seg: n, rows: 7, c: tp }); for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { t.box(0.2, 0.008, 0.014, { y: -0.004 - Math.abs(i - 1.5) * 0.004, z: -0.14 - i * 0.075, ry: s * 0.7, c: tp, k: 0.7, r: 0 }); }); t.tube([[0, 0, 0.04, 0.07], [0, -0.03, -0.08, 0.05]], 6, { c: c }); }
    else if (o.tail === 'curl') { t.tube([[0, -0.06, 0.03, 0.05], [0, 0.06, -0.12, 0.12], [0, 0.3, -0.2, 0.17], [0, 0.52, -0.14, 0.165], [0, 0.64, 0.0, 0.11], [0, 0.6, 0.1, 0.05]], n, { c: c, rf: function (a) { return 1 + 0.07 * Math.cos(a * 6); }, kf: function (a, j) { return 0.9 + 0.05 * j; } }).tube([[0, 0.1, -0.25, 0.03], [0, 0.3, -0.36, 0.05], [0, 0.54, -0.29, 0.045], [0, 0.72, -0.08, 0.02]], 7, { c: b2 }); }
    else if (o.tail === 'stub') t.ball(0.09, 0.12, 0.08, { y: 0.04, z: -0.04, seg: 8, rows: 6, c: b2, rx: -0.5 });
    else t.tube([[0, 0, 0.03, 0.05], [0, 0.03, -0.12, 0.1], [0, 0.07, -0.28, 0.135], [0, 0.11, -0.4, 0.11]], n, { c: c, open: true, rf: function (a) { return 1 + 0.07 * Math.cos(a * 5); } }).tube([[0, 0.105, -0.385, 0.113], [0, 0.14, -0.49, 0.075], [0, 0.18, -0.57, 0.02]], n, { c: tp, open: 1, pt: true, rf: function (a) { return 1 + 0.07 * Math.cos(a * 5); } });
    tail.add(t.mesh(mo));
    // legs swing from the shoulder and the hip: a rounded top that sits in the body, so nothing opens as they swing
    var L = leg + 0.1, gs = [0, 1].map(function (hind) {
      var ll = C(), w = hoof ? 0.8 : 1; ll.ball(0.092 * w, hind ? 0.15 : 0.125, hind ? 0.14 : 0.105, { y: hind ? 0.0 : 0.01, z: hind ? 0.015 : 0, seg: 9, rows: 7, c: c });
      ll.tube([[0, -0.02, hind ? 0.02 : 0, 0.08 * w], [0, -L * 0.5, hind ? -0.025 : 0.01, 0.054 * w], [0, -L + 0.05, 0, 0.046 * w]], 8, { c: c, open: true });
      if (hoof) ll.lathe([[0.056, -L], [0.05, -L + 0.07], [0.036, -L + 0.08]], 8, { c: '#3b2a1a' }); else ll.ball(0.07, 0.048, 0.092, { y: -L + 0.042, z: 0.025, seg: 9, rows: 6, c: o.teeth || pt ? dk : b2 });
      return [ll, ll.geo()];
    }), legs = [[-0.13, 0.22], [0.13, 0.22], [-0.135, -0.25], [0.135, -0.25]].map(function (q, i) { var p = new THREE.Group(), s = gs[i > 1 ? 1 : 0]; p.position.set(q[0], leg + 0.1, q[1]); p.add(s[0].mesh({ geo: s[1], glow: o.glow || null })); body.add(p); return p; });
    g.scale.setScalar(o.size || 1);
    g.userData = { body: body, head: head, tail: tail, legs: legs, ph: 0 };
    return g;
  }
  // a pot of paint for the treehouse: the colour is on its rim, running down its side and in it
  function paintPot(c) {
    var b = C(); b.lathe([[0, 0, 0.8], [0.34, 0, 0.85], [0.36, 0.5], [0.39, 0.52, 1.1], [0.39, 0.57, 1.1], [0.33, 0.57]], 16, { c: '#e9eef5' }).lathe([[0.335, 0.5, 1.05], [0.2, 0.515, 1.1], [0, 0.515, 1.1]], 16, { c: c }).lathe([[0.368, 0.14, 0.92], [0.375, 0.4]], 16, { c: c });
    [[0.3, 0.2], [1.5, 0.28], [2.6, 0.16]].forEach(function (q) { b.ball(0.06, q[1], 0.03, { x: Math.sin(q[0] - 1.4) * 0.385, y: 0.55 - q[1] * 0.5, z: Math.cos(q[0] - 1.4) * 0.385, ry: q[0] - 1.4, seg: 7, rows: 5, c: c }); });
    b.tube([[-0.38, 0.5, 0, 0.018], [-0.3, 0.78, 0, 0.018], [0, 0.9, 0, 0.018], [0.3, 0.78, 0, 0.018], [0.38, 0.5, 0, 0.018]], 5, { c: '#5d6b82' });
    var g = group(b); g.scale.setScalar(1.5); return g;
  }
  // frees a model that was made for one place (a building in old colours, a pet): its shapes leave the graphics card
  function drop(g) { g.traverse(function (o) { if (!o.isMesh) return; if (o.userData.once) { o.material.map.dispose(); o.material.dispose(); } if (o.userData.once || o.geometry.userData.shape) o.geometry.dispose(); }); }

  var put = { sawmill: sawmill, workshop: workshop, market: market, counter: counter, forklift: forklift, coffeeStand: coffeeStand, bench: bench, greenhouse: greenhouse, kiln: kiln, carving: carving, lodge: lodge, makers: makers, trade: trade, paintPot: paintPot, item: item, pallet: pallet, coin: coin, bills: bills, fence: fence, bridge: bridge, stone: stone, pet: pet, drop: drop, pane: pane, door: door };
  for (var k in put) M[k] = put[k];
})();
