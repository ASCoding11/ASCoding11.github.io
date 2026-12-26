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
      if (W.d.style !== 'viaduct' || W.d.ramp) return; var P = W.feet || RP.Bridges.posts(W, 0, W.len, 22, 3.4), i;   // (W.feet: the FDR's own columns)
      for (i = 1; i < P.length; i++) { var l = P[i] - P[i - 1], q = W.at((P[i] + P[i - 1]) / 2); if (l < 32 && q.y > 5 && q.y < 11) all.push({ x: q.x, z: q.z, yaw: q.yaw, y: q.y, l: l, hw: W.hw, run: Math.floor(i / 5) + W.i * 1000, first: i % 5 === 0, last: i % 5 === 4 }); }
    }); }
    return all.filter(function (b) { return b.x >= t.x0 && b.x < t.x0 + 256 && b.z >= t.z0 && b.z < t.z0 + 256; });
  };

  RP.sys.add('under', { order: 40, init: function () {
    // the lamps yards.js hung up (t.under: x, y, z, 2) light the ground: they join the tile's street lamps, which props.js has listed by now
    RP.City.on('tile', function (t) { var l = t.under; if (!l || !l.length) return; var o = t.stLamps || new Float32Array(0), q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q; });
  }, frame: function () {   // (once, when the bridges are there)
    if (U.shade || !(RP.R.q.shadow > 0) || !RP.Bridges || !RP.Bridges.list.length) return; U.shade = []; var mat = new T.MeshBasicMaterial({ side: T.DoubleSide }); mat.shadowSide = T.DoubleSide; mat.name = 'under shade';
    RP.Bridges.list.forEach(function (W) {
      function strip(s0, s1, o0, o1, f) {
        for (var n = Math.max(1, Math.round((s1 - s0) / 160)), k = 0; k < n; k++) {
          var A = W.run(s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n, 8), p = [], ix = []; A.forEach(function (q, i) { var h = f(q.s); p.push.apply(p, W.p(q, o0.call ? o0(q.s) : o0, h).concat(W.p(q, o1.call ? o1(q.s) : o1, h))); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2); });
          var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeBoundingSphere(); var m = new T.Mesh(g, mat); m.castShadow = true; m.matrixAutoUpdate = false; m.layers.set(2); m.layers.enable(1); m.name = 'under shade'; RP.R.scene.add(m); U.shade.push(m);
        }
      }
      var h = W.hw - 0.35, w = W.d.w, side = function (i) { return function (s) { var q = RP.Roads.span(W.d, s); return i ? Math.max(q[0], q[1] - 0.35) : Math.min(q[1], q[0] + 0.35); }; }; strip(W.shade || 0, W.len, w ? side(0) : -h, w ? side(1) : h, function () { return -0.7; });   // (W.shade: from where on it is one deck from side to side)
      (W.over || []).forEach(function (r) { strip(r[0], r[1], r[2], r[3], function (s) { return r[4](s) - 0.3; }); });   // what lies over it: upper roads, walks [from, to, left edge, right edge, how high]
    });
    if (RP.R.wide) RP.R.wide.shadow.needsUpdate = true;
  } });
})();
