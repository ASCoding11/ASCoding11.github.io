/*
 * Under the raised roads (js/city/bridges.js draws them: the FDR and West Side viaducts, the ramps round Grand Central, the bridges' approaches).
 *   - their shadow: the landmarks' far meshes throw none, so a plain strip that only the sun's shadow maps see runs along inside each deck
 *   - RP.Under.bays(t): the bays between two pairs of legs whose middle is in tile t, for yards.js, which furnishes them (USE.under)
 */
(function () {
  'use strict';
  var U = RP.Under = {}, Y = RP.Yard, mk = Y.make, box = mk.box, T = THREE, all = null;
  mk.def('underlamp', [function (g) { box(g, 0, 0.1, 0, 0.1, 0.5, 0.1, mk.DARK, 'dull'); box(g, 0, -0.18, 0, 1.3, 0.14, 0.24, mk.GALV, 'galv'); box(g, 0, -0.27, 0, 1.2, 0.05, 0.17, mk.LAMP, 'glow'); }], [170], { rad: 0.8, cy: 0 });

  U.bays = function (t) {
    if (!RP.Bridges || !RP.Bridges.list.length) return []; if (!all) { all = []; RP.Bridges.list.forEach(function (W) {
      if (W.d.style !== 'viaduct') return; var P = RP.Bridges.posts(W, 0, W.len, 22, 3.4), i; for (i = 1; i < P.length; i++) { var l = P[i] - P[i - 1], q = W.at((P[i] + P[i - 1]) / 2); if (l < 32 && q.y > 5 && q.y < 9) all.push({ x: q.x, z: q.z, yaw: q.yaw, y: q.y, l: l, hw: W.hw, run: Math.floor(i / 5) + W.i * 1000, first: i % 5 === 0, last: i % 5 === 4 }); }
    }); }
    return all.filter(function (b) { return b.x >= t.x0 && b.x < t.x0 + 256 && b.z >= t.z0 && b.z < t.z0 + 256; });
  };

  RP.sys.add('under', { order: 40, init: function () {
    // the lamps yards.js hung up (t.under: x, y, z, 2) light the ground: they join the tile's street lamps, which props.js has listed by now
    RP.City.on('tile', function (t) { var l = t.under; if (!l || !l.length) return; var o = t.stLamps || new Float32Array(0), q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q; });
  }, frame: function () {   // (once, when the bridges are there)
    if (U.shade || !(RP.R.q.shadow > 0) || !RP.Bridges || !RP.Bridges.list.length) return; U.shade = []; var mat = new T.MeshBasicMaterial({ side: T.DoubleSide }); mat.shadowSide = T.DoubleSide; mat.name = 'under shade';
    RP.Bridges.list.forEach(function (W) {
      for (var n = Math.max(1, Math.round(W.len / 160)), k = 0; k < n; k++) {
        var A = W.run(W.len * k / n, W.len * (k + 1) / n, 8), p = [], ix = [], h = W.hw - 0.35; A.forEach(function (q, i) { p.push.apply(p, W.p(q, -h, -0.7).concat(W.p(q, h, -0.7))); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2); });
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeBoundingSphere(); var m = new T.Mesh(g, mat); m.castShadow = true; m.matrixAutoUpdate = false; m.layers.set(2); m.layers.enable(1); m.name = 'under shade'; RP.R.scene.add(m); U.shade.push(m);
      }
    });
    if (RP.R.wide) RP.R.wide.shadow.needsUpdate = true;
  } });
})();
