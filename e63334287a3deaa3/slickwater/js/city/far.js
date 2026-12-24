/*
 * The rest of New York (RP.Far): every real building beyond the tiles near you, so there is a city at the end of each street and across
 * the water. assets/city/far.bin (tools/city/far.py) has them in squares of 1,024 m, in the same wall format as the tiles but with a
 * fifth of the walls, and the same materials draw them, so nothing changes its look when the real tile takes over. A building is left
 * out while its own tile is there, while a hand-made one stands in for it (RP.City.cut), or when it's too low to be seen from so far.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, C = RP.City, X = RP.Far = { list: [], ready: false, walls: 0 }, SQ = 1024, VERSION = 10, asked = false, alone = 0, LOW, high = 0;
  // the lowest building still drawn (m) in a square that begins so far away (m)
  var LOWS = { low: [[1100, 15], [2200, 28], [4500, 45], [1e9, 62]], medium: [[1700, 8], [3200, 18], [5500, 32], [1e9, 46]], high: [[2600, 0], [5000, 14], [1e9, 28]] };
  function lowest(d) { for (var i = 0; ; i++) if (d < LOW[i][0]) return Math.round(LOW[i][1] * (1 - 0.7 * high)); }

  function add(m) {
    if (m.error) { console.warn('skyline', m.error); return; } if (m.end) { X.ready = true; return; }
    var s = { x: (m.x + 0.5) * SQ, z: (m.z + 0.5) * SQ, tx: m.x * 4, tz: m.z * 4, n: m.nb, src: new Uint32Array(m.walls), bC: m.bC, rn: m.rn, bH: m.bH, bK: m.bK, bX: m.bX, all: m.roofs.i.slice(), min: -1, now: true }, top = 4, i;
    for (i = 0; i < m.nb; i++) top = Math.max(top, m.bH[i * 2 + 1] / 64);
    var g = s.group = new T.Group(), box = new T.Box3(new T.Vector3(-560, 0, -560), new T.Vector3(560, top + 2, 560)); g.position.set(s.x, 0, s.z); g.updateMatrix(); g.matrixAutoUpdate = false; g.name = 'far ' + m.x + '_' + m.z;
    s.walls = RP.Facade.mesh(m.walls.slice(0), box); s.roofs = RP.Ground.roofs(m.roofs, box); [s.walls, s.roofs].forEach(function (o) { o.castShadow = o.receiveShadow = false; g.add(o); });
    C.root.add(g); g.updateMatrixWorld(true); X.list.push(s);
  }
  // which of its buildings to draw now
  function fill(s) {
    var W = s.walls.geometry, seg = W.getAttribute('aSeg').data, y = W.getAttribute('aY').data, st = W.getAttribute('aS').data, dst = new Uint32Array(seg.array.buffer), I = s.roofs.geometry.index, out = I.array, n = 0, ni = 0, w = 0, r = 0, here = [], b, k, c, q, cut = [];
    for (k = 0; k < 16; k++) here[k] = !!C.tiles[(s.tx + (k & 3)) + '_' + (s.tz + (k >> 2))];
    for (k in C.cuts) { c = C.cuts[k]; if (c.local) continue; if (c.k) { q = c.k.split('_'); var i = +q[0] - s.tx, j = +q[1] - s.tz; if (i >= 0 && j >= 0 && i < 4 && j < 4) cut.push({ b: (j * 4 + i) * 4096 + c.b }); } else if (Math.abs(c.x - s.x) < SQ * 0.6 + c.r && Math.abs(c.z - s.z) < SQ * 0.6 + c.r) cut.push({ b: -1, x: (c.x - s.x) * 32, z: (c.z - s.z) * 32, r: c.r * 32 }); }
    for (b = 0; b < s.n; b++) {
      var nw = s.bC[b * 2], nr = s.rn[b], on = !here[s.bK[b] >> 12] && s.bH[b * 2 + 1] >= s.min * 64;
      for (k = 0; on && k < cut.length; k++) { c = cut[k]; if (c.b < 0 ? Math.hypot(c.x - s.bX[b * 2], c.z - s.bX[b * 2 + 1]) < c.r : c.b === s.bK[b]) on = false; }
      if (on) { dst.set(s.src.subarray(w * 8, (w + nw) * 8), n * 8); n += nw; for (k = 0; k < nr; k++) out[ni++] = s.all[r + k]; }
      w += nw; r += nr;
    }
    W.instanceCount = n; seg.needsUpdate = y.needsUpdate = st.needsUpdate = true; I.needsUpdate = true; s.roofs.geometry.setDrawRange(0, ni); s.nw = n; s.ni = ni; s.now = false;
  }
  function at(tx, tz) { for (var i = 0; i < X.list.length; i++) { var s = X.list[i]; if (tx >= s.tx && tz >= s.tz && tx < s.tx + 4 && tz < s.tz + 4) return s; } return null; }
  function changed(t) { var s = at(t.tx, t.tz); if (s) s.now = true; }
  X.again = function () { X.list.forEach(function (s) { s.now = true; }); };   // (a building was cut)

  var cutKey = '';
  RP.sys.add('far', {
    order: 13,
    init: function () { LOW = LOWS[R.qname] || LOWS.medium; C.on('tile', changed); C.on('drop', changed); },
    frame: function (dt) {
      var c = R.camera.position, i, s, n = 0, k; if (!asked) { if (C.count && !C.missing || !C.missing && (alone += dt || 0) > 4) {   // (out on the water there are no tiles to wait for)
        asked = true; C.work({ far: new URL('assets/city/far.bin?v=' + VERSION, document.baseURI).href, seen: C.seen }, add); } return; }
      high = Math.min(1, Math.max(0, (c.y - 40) / 160)); high = Math.round(high * 4) / 4;
      k = Object.keys(C.cuts).length + ''; if (k !== cutKey) { cutKey = k; X.again(); }
      X.walls = 0;
      for (i = 0; i < X.list.length; i++) {
        s = X.list[i]; var d = Math.hypot(Math.max(0, Math.abs(c.x - s.x) - SQ / 2), Math.max(0, Math.abs(c.z - s.z) - SQ / 2)), m = lowest(d);
        if (s.now || (m !== s.min && n < 2)) { s.min = m; fill(s); n++; }
        s.walls.visible = s.nw > 0; s.roofs.visible = c.y > 9 && s.ni > 0; X.walls += s.nw;
      }
    }
  });
})();
