/*
 * What hangs over the city (GB.Abacus): a counting frame the size of a district. black, brass rods, beads that slide when it reckons.
 *   var a = GB.Abacus({ x, y, z, w, rods }) -> { root, tilt, y, step(dt), line(on) }      far off it is only a line across the sky
 */
(function () {
  'use strict';
  var T = THREE, at = GB.Bits.at, BLK = [.030, .028, .045], BLK2 = [.075, .068, .10], BRS = [.62, .40, .13], CHK = [.92, .90, .84];
  function frame() { return GB.Ink.wrap(new T.MeshLambertMaterial({ vertexColors: true }), { stroke: 4, key: 'abacus' }); }
  GB.R.early.push(function () { return new T.Mesh(GB.Bits.geo([[new T.BoxGeometry(1, 1, 1), new T.Matrix4(), BLK]]), frame()); }, function () { return new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), GB.Ink.plain('#2a2338'), 1); });
  GB.Abacus = function (o) {
    var w = o.w || 420, n = o.rods || 11, d = w * .56, th = w * .045, geos = [], bx = function (a, b, c) { return new T.BoxGeometry(a, b, c); }, mat = frame();
    [-1, 1].forEach(function (s) { geos.push([bx(w, th * 1.5, th), at(0, 0, s * d / 2), BLK], [bx(th, th * 1.7, d + th), at(s * w / 2, 0, 0), BLK], [bx(w * .97, th * .16, th * 1.05), at(0, th * .5, s * d / 2), BRS]); }); geos.push([bx(w, th * .8, th * .6), at(0, 0, -d * .2), BLK2], [bx(w * .97, th * .1, th * .16), at(0, -th * .42, -d * .2), BRS]); for (var q = 0; q < 60; q++) geos.push([bx(th * .03, th * .02, th * .16), at((q - 30) * th * .11 + Math.floor(q / 5) * th * .10, -th * .405, -d * .2 + th * (q % 2 ? .19 : .185), 0, q % 5 === 4 ? .9 : 0, 0), CHK]);
    for (var i = 0; i < 40; i++) geos.push([bx(th * .10, th * .7, th * .06), at(-w * .46 + (i % 5) * th * .22 + Math.floor(i / 5) * w * .122, 0, d / 2 + th * .52, 0, 0, i % 5 === 4 ? 1.05 : 0), CHK]);
    for (i = 0; i < n; i++) geos.push([new T.CylinderGeometry(th * .10, th * .10, d, 6), at(-w * .44 + i * w * .88 / (n - 1), 0, 0, Math.PI / 2), BRS]);
    var root = new T.Group(), fr = new T.Mesh(GB.Bits.geo(geos), mat); root.add(fr); var bg = new T.CylinderGeometry(th * .62, th * .62, th * .5, 10); bg.rotateX(Math.PI / 2); var per = 7, beads = new T.InstancedMesh(bg, GB.Ink.plain('#2a2338'), n * per), m = new T.Matrix4(), pos = []; for (i = 0; i < n; i++) for (var k = 0; k < per; k++) pos.push({ x: -w * .44 + i * w * .88 / (n - 1), z: k < 2 ? -d * .45 + k * th * .62 : -d * .1 + k * th * .62, to: 0, r: i, k: k }); beads.frustumCulled = false; root.add(beads);
    root.position.set(o.x || 0, o.y || 0, o.z || 0); (o.parent || GB.G.level.root).add(root); var a = { root: root, w: w, d: d, t: 0, busy: 0, count: 0 };
    a.reckon = function () { for (var i = 0; i < 3; i++) { var r = Math.floor(Math.random() * n), up = Math.random() < .5; pos.forEach(function (p) { if (p.r === r && p.k >= 2) p.to = up ? d * .30 : 0; }); } if (GB.Audio) GB.Audio.play('abacus', { vol: .5 }); };
    a.step = function (dt) { a.t += dt; if (a.busy && (a.next = (a.next || 0) - dt) < 0) { a.next = 1.6 / a.busy; a.reckon(); } pos.forEach(function (p, i) { p.o = GB.M.damp(p.o || 0, p.to, 9, dt); m.makeTranslation(p.x, 0, p.z + p.o); beads.setMatrixAt(i, m); }); beads.instanceMatrix.needsUpdate = true; }; a.step(0); return a;
  };
})();
