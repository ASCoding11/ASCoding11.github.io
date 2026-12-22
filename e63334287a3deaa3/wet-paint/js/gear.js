/*
 * Wet Paint: things people carry (WP.gear), for the crowd, the computer's thieves and the player alike.
 *
 *   WP.gear.put(f, 'tube', true)     f: a figure (js/figure.js). tube: a cardboard tube on the back; pad: a sketchbook held in
 *                                    front (goes with the 'sketch' move); easel: a little canvas on the floor (goes with 'kneel')
 *   WP.gear.follow(f)                after f.update(): keep the tube and the pad on the body
 *
 * THE TUBE PROVES NOTHING. The gift shop sells posters, so some of the visitors carry the very same tube (js/crowd.js).
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, Fig = WP.Figure, PI = Math.PI, made = {}, INK;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function toon(hex, map) { return new T.MeshToonMaterial({ color: lin(hex), gradientMap: Fig.toonRamp(), map: map || null }); }
  function part(g, geo, mat, x, y, z, rx, rz) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, 0, rz || 0); g.push([m, geo]); return m; }
  // the parts of one thing, made once and shared: [geometry, material, matrix]
  function kit(name) {
    if (made[name]) return made[name]; INK = INK || new T.MeshBasicMaterial({ color: lin('#231b28'), side: T.BackSide }); var g = [], card, c, x, cap;
    if (name === 'tube') { card = toon('#c79f63'); cap = toon('#f3ead6'); part(g, new T.CylinderGeometry(0.055, 0.055, 0.74, 14), card); part(g, new T.CylinderGeometry(0.059, 0.059, 0.05, 14), cap, 0, 0.355); part(g, new T.CylinderGeometry(0.059, 0.059, 0.05, 14), cap, 0, -0.355); part(g, new T.CylinderGeometry(0.069, 0.069, 0.78, 14), INK); }
    if (name === 'pad') { part(g, new T.BoxGeometry(0.25, 0.32, 0.014), toon('#8e2f3a')); part(g, new T.BoxGeometry(0.225, 0.295, 0.01), toon('#f6f0e3'), 0, 0, -0.009); part(g, new T.BoxGeometry(0.272, 0.342, 0.034), INK, 0, 0, -0.002); part(g, new T.CylinderGeometry(0.009, 0.009, 0.15, 6), toon('#e0a72e'), -0.09, 0.03, -0.045, 0.7, 0.5); }
    if (name === 'easel') {
      c = document.createElement('canvas'); c.width = 128; c.height = 104; x = c.getContext('2d'); x.fillStyle = '#f3ead6'; x.fillRect(0, 0, 128, 104); [['#8fb7c9', 0, 0, 128, 46], ['#7d9b62', 0, 46, 96, 30], ['#d8a53a', 62, 20, 26, 24], ['#b5523f', 14, 58, 30, 22]].forEach(function (q) { x.fillStyle = q[0]; x.fillRect(q[1], q[2], q[3], q[4]); });
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; var bare = toon('#dccfae'); part(g, new T.BoxGeometry(0.5, 0.4, 0.022), [bare, bare, bare, bare, bare, toon('#ffffff', t)], 0, 0.3, 0, 0.32);        // the painting on the painter's side only part(g, new T.BoxGeometry(0.53, 0.43, 0.05), INK, 0, 0.3, 0, 0.32);
      [-0.19, 0.19].forEach(function (s) { part(g, new T.CylinderGeometry(0.013, 0.013, 0.52, 6), toon('#8a6239'), s, 0.25, 0.05, 0.3); part(g, new T.CylinderGeometry(0.013, 0.013, 0.5, 6), toon('#8a6239'), s * 0.8, 0.23, 0.17, -0.42); });
    }
    return made[name] = g.map(function (q) { q[0].updateMatrix(); return [q[1], q[0].material, q[0].matrix.clone()]; });
  }
  function build(name) { var g = new T.Group(); kit(name).forEach(function (q) { var m = new T.Mesh(q[0], q[1]); m.matrixAutoUpdate = false; m.matrix.copy(q[2]); g.add(m); }); g.matrixAutoUpdate = false; return g; }
  var E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), V = new T.Vector3();
  function put(f, name, on) {
    var all = f.gear || (f.gear = {}), g = all[name], r, rd, z, y; if (!on) { if (g) g.g.visible = false; return; }
    if (!g) {
      rd = f.def.build.round; r = f.template.rest.chest; g = all[name] = { g: build(name), at: new T.Matrix4(), chest: name !== 'easel' };
      if (name === 'tube') { y = f.height * 0.53; z = -(Fig.roundShape ? Fig.roundShape(rd, y / f.height)[1] : rd.belly * rd.depth) - 0.062; g.at.compose(V.set(-r[0], y - r[1], z - r[2]), Q.setFromEuler(E.set(-0.12, 0, 0.62)), S); }
      else if (name === 'pad') g.at.compose(V.set(0.02 - r[0], f.height * 0.6 - r[1], rd.belly * rd.depth + 0.16 - r[2]), Q.setFromEuler(E.set(-0.75, 0, 0.06)), S);
      else { g.g.matrix.makeTranslation(0, 0.035, rd.belly * rd.depth + 0.42); }
      f.root.add(g.g);
    }
    g.g.visible = true; follow(f);
  }
  function follow(f) { var n, g; for (n in f.gear) { g = f.gear[n]; if (g.chest && g.g.visible) { g.g.matrix.multiplyMatrices(f.bones.chest.matrixWorld, g.at); g.g.matrixWorldNeedsUpdate = true; } } }
  WP.gear = { put: put, follow: follow };
})();
