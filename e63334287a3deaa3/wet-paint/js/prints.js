/*
 * Wet Paint: wet footprints (WP.prints). A computer thief who has just taken a picture has walked through its paint, and leaves coloured
 * footprints until it has worn off their shoes; each print fades. Only in a round played alone as the guard (js/rogues.js calls it).
 *
 *   var t = WP.prints(scene)
 *   t.wet(who, colour, far)  this person's shoes are wet from now on, for `far` metres (WET if left out)
 *   t.step(dt)               once a step: new prints for whoever has walked on, and the old ones fade
 *   t.on(who)                still leaving them?
 *   t.list                   [{ x, z, age, who }], oldest first (tests)
 *   t.clear()
 *
 * All of them are one mesh and one draw: two triangles a print, its strength in the fourth part of the corner's colour. A print lies under a foot, inside the
 * space the walker's body has to itself, so it is never on a wall, and nobody walks through a door that is shut.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var T = THREE, WP = window.WP, MAX = 160, FADE = 15, WET = 34, STEP = 0.4, SIDE = 0.1, L = 0.2, W = 0.1, Y = 0.036, BIG = 1.35, BIG_UNDER = 560;      // BIG: on a phone held upright they would be too small to notice
  // one shoe, heel at the bottom: a light middle in the paint's colour and a dark rim, so that it stands out by brightness alone, on a dark floor and on a light one, for somebody who can't tell the colours apart
  function shape() {
    var c = document.createElement('canvas'), g; c.width = 64; c.height = 128; g = c.getContext('2d'); [['#1c1216', 0], ['#ffffff', 10]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.ellipse(32, 42, 28 - q[1], 40 - q[1], 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 106, 21 - q[1], 20 - q[1], 0, 0, 7); g.fill(); }); return new T.CanvasTexture(c);
  }
  WP.prints = function (scene) {
    var list = [], shoes = [], pos = new Float32Array(MAX * 12), col = new Float32Array(MAX * 16), uv = new Float32Array(MAX * 8), idx = [], i, geo = new T.BufferGeometry(), mesh, tex = shape();
    for (i = 0; i < MAX; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('color', new T.BufferAttribute(col, 4).setUsage(T.DynamicDrawUsage)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.setDrawRange(0, 0);
    mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true })); mesh.frustumCulled = false; mesh.renderOrder = 1.6; mesh.visible = false; scene.add(mesh);
    function put(s, p) {
      var a = Math.atan2(p.x - s.x, p.z - s.z), fx = Math.sin(a), fz = Math.cos(a), k = s.foot = -s.foot, x = p.x + fz * SIDE * k, z = p.z - fx * SIDE * k; if (list.length >= MAX) list.shift();
      list.push({ x: x, z: z, fx: fx, fz: fz, age: 0, who: p, c: s.c, k: Math.min(1, s.left / 8) });
    }
    function draw() {
      var n = list.length, i, j, q, a, b, big = window.innerWidth < BIG_UNDER ? BIG : 1; mesh.visible = n > 0; geo.setDrawRange(0, n * 6); if (!n) return;
      for (i = 0; i < n; i++) {
        q = list[i]; for (j = 0; j < 4; j++) { a = (j === 1 || j === 2 ? W : -W) * big; b = (j > 1 ? L : -L) * big; pos[i * 12 + j * 3] = q.x + q.fx * b + q.fz * a; pos[i * 12 + j * 3 + 1] = Y; pos[i * 12 + j * 3 + 2] = q.z + q.fz * b - q.fx * a; col[i * 16 + j * 4] = q.c.r; col[i * 16 + j * 4 + 1] = q.c.g; col[i * 16 + j * 4 + 2] = q.c.b; col[i * 16 + j * 4 + 3] = 0.95 * q.k * Math.min(1, (1 - q.age / FADE) * 1.6); }
      }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    }
    return {
      list: list, mesh: mesh,
      wet: function (p, colour, far) { shoes = shoes.filter(function (s) { return s.p !== p; }); shoes.push({ p: p, x: p.x, z: p.z, foot: 1, left: far || WET, c: new T.Color(colour).convertSRGBToLinear() }); },
      on: function (p) { return shoes.some(function (s) { return s.p === p; }); },
      dry: function (p) { shoes = shoes.filter(function (s) { return s.p !== p; }); },
      step: function (dt) {
        var n = list.length; if (!n && !shoes.length) return; list.forEach(function (q) { q.age += dt; }); while (list.length && list[0].age >= FADE) list.shift();
        shoes.forEach(function (s) { var dx = s.p.x - s.x, dz = s.p.z - s.z, d = Math.sqrt(dx * dx + dz * dz); if (d < STEP) return; if (d < 1.5) put(s, s.p); s.left -= d; s.x = s.p.x; s.z = s.p.z; }); shoes = shoes.filter(function (s) { return s.left > 0 && !s.p.gone && !s.p.jailed; }); draw();
      },
      clear: function () { list.length = 0; shoes = []; draw(); }, free: function () { scene.remove(mesh); geo.dispose(); mesh.material.dispose(); tex.dispose(); }
    };
  };
})();
