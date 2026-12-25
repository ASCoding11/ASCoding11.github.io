/*
 * The rest of New York (RP.Far): every real building beyond the tiles near you, so there is a city at the end of each street and across
 * the water. assets/city/far.bin (tools/city/far.py) has them in squares of 1,024 m, in the same wall format as the tiles but with a
 * fifth of the walls, and the same materials draw them, so nothing changes its look when the real tile takes over. A building is left
 * out while its own tile is there, while a hand-made one stands in for it (RP.City.cut), or when it's too low to be seen from so far.
 * Squares more than JOIN m away are drawn together, in blocks of SIDE by SIDE squares (up Manhattan there are sixty of them in view, and each
 * is two draws from up high): put() writes what is left of them into the block's one mesh, places in 1/16 m.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, C = RP.City, X = RP.Far = { list: [], ready: false, walls: 0, joined: true, blocks: [] }, SQ = 1024, VERSION = 10, asked = false, alone = 0, LOW, high = 0, JOIN = 1100, SIDE = 3, HALF = SIDE * SQ / 2, blocks = {}, B = X.blocks, clock = 0;
  // the lowest building still drawn (m) in a square that begins so far away (m)
  var LOWS = { low: [[1100, 15], [2200, 28], [4500, 45], [1e9, 62]], medium: [[1700, 8], [3200, 18], [5500, 32], [1e9, 46]], high: [[2600, 0], [5000, 14], [1e9, 28]] };
  function lowest(d) { for (var i = 0; ; i++) if (d < LOW[i][0]) return Math.round(LOW[i][1] * (1 - 0.7 * high)); }

  function add(m) {
    if (m.error) { console.warn('skyline', m.error); return; } if (m.end) { X.ready = true; join(); return; }
    var s = { x: (m.x + 0.5) * SQ, z: (m.z + 0.5) * SQ, tx: m.x * 4, tz: m.z * 4, n: m.nb, src: new Uint32Array(m.walls), bC: m.bC, rn: m.rn, bH: m.bH, bK: m.bK, bX: m.bX, all: m.roofs.i.slice(), on: new Uint8Array(m.nb).fill(2), rv: m.roofs.v.slice(0), min: -1, now: true, far: false, want: false }, top = 4, i;
    for (i = 0; i < m.nb; i++) top = Math.max(top, m.bH[i * 2 + 1] / 64);
    var g = s.group = new T.Group(), box = new T.Box3(new T.Vector3(-560, 0, -560), new T.Vector3(560, top + 2, 560)); g.position.set(s.x, 0, s.z); g.updateMatrix(); g.matrixAutoUpdate = false; g.name = 'far ' + m.x + '_' + m.z;
    s.top = top + 2; s.box = box; s.roofs = RP.Ground.roofs(m.roofs, box); s.roofs.castShadow = s.roofs.receiveShadow = false; g.add(s.roofs); stand(s);
    C.root.add(g); g.updateMatrixWorld(true); X.list.push(s);
  }
  // a square's own walls: there while it is drawn by itself (all of them twice would be 8 MB)
  function stand(s) { s.walls = RP.Facade.mesh(new ArrayBuffer(s.src.length * 4), s.box); s.walls.castShadow = s.walls.receiveShadow = false; s.group.add(s.walls); s.walls.updateMatrixWorld(true); s.dirty = true; }
  function lift(s) { var g = s.walls.geometry; s.group.remove(s.walls); g.index = null; g.deleteAttribute('position'); g.dispose(); s.walls = null; }   // (those two belong to every wall in the city)
  // which of its buildings to draw now; true when that is not what it was
  function pick(s) {
    var here = [], b, k, c, q, cut = [], n = 0, ni = 0, ch = false;
    for (k = 0; k < 16; k++) here[k] = !!C.tiles[(s.tx + (k & 3)) + '_' + (s.tz + (k >> 2))];
    for (b = C.plain(), k = 0; k < b.length; k++) { c = b[k]; if (c.k) { q = c.k.split('_'); var i = +q[0] - s.tx, j = +q[1] - s.tz; if (i >= 0 && j >= 0 && i < 4 && j < 4) cut.push({ b: (j * 4 + i) * 4096 + c.b }); } else if (Math.abs(c.x - s.x) < SQ * 0.6 + c.r && Math.abs(c.z - s.z) < SQ * 0.6 + c.r) cut.push({ b: -1, x: (c.x - s.x) * 32, z: (c.z - s.z) * 32, r: c.r * 32 }); }
    for (b = 0; b < s.n; b++) {
      var on = !here[s.bK[b] >> 12] && s.bH[b * 2 + 1] >= s.min * 64 ? 1 : 0;
      for (k = 0; on && k < cut.length; k++) { c = cut[k]; if (c.b < 0 ? Math.hypot(c.x - s.bX[b * 2], c.z - s.bX[b * 2 + 1]) < c.r : c.b === s.bK[b]) on = 0; }
      if (on !== s.on[b]) { s.on[b] = on; ch = true; } if (on) { n += s.bC[b * 2]; ni += s.rn[b]; }
    }
    s.nw = n; s.ni = ni; s.now = false; return ch;
  }
  // its walls and roofs behind the n and ni that are there; its corners begin at the v-th
  function write(s, dst, n, out, ni, v) {
    for (var b = 0, w = 0, r = 0, k; b < s.n; b++) { var nw = s.bC[b * 2], nr = s.rn[b]; if (s.on[b]) { dst.set(s.src.subarray(w * 8, (w + nw) * 8), n * 8); n += nw; for (k = 0; k < nr; k++) out[ni++] = s.all[r + k] + v; } w += nw; r += nr; }
  }
  function sent(walls, roofs, nw, ni) { var W = walls.geometry; W.instanceCount = nw; ['aSeg', 'aY', 'aS'].forEach(function (a) { W.getAttribute(a).data.needsUpdate = true; }); roofs.geometry.index.needsUpdate = true; roofs.geometry.setDrawRange(0, ni); }
  function fill(s) { write(s, new Uint32Array(s.walls.geometry.getAttribute('aSeg').data.array.buffer), 0, s.roofs.geometry.index.array, 0, 0); sent(s.walls, s.roofs, s.nw, s.ni); s.dirty = false; }

  // ---- the blocks: made once every square is there
  function join() {
    X.list.forEach(function (s) { var x = Math.floor(s.tx / 4 / SIDE), z = Math.floor(s.tz / 4 / SIDE), k = x + '_' + z, b = blocks[k]; if (!b) B.push(b = blocks[k] = { x: (x + 0.5) * SIDE * SQ, z: (z + 0.5) * SIDE * SQ, list: [], t: 0, nw: 0, ni: 0 }); b.list.push(s); s.b = b; });
  }
  function build(b) {
    var n = 0, v = 0, ni = 0, g = b.group = new T.Group(), q = HALF + 48; b.list.forEach(function (s) { n += s.src.length / 8; s.v0 = v; v += s.rv.byteLength / 12; ni += s.all.length; });
    var V = new Uint8Array(v * 12), P = new Int16Array(V.buffer); b.list.forEach(function (s) { V.set(new Uint8Array(s.rv), s.v0 * 12); var ox = (s.x - b.x) * 16, oz = (s.z - b.z) * 16; for (var i = s.v0 * 6, e = i + s.rv.byteLength / 2; i < e; i += 6) { P[i] = (P[i] >> 1) + ox; P[i + 2] = (P[i + 2] >> 1) + oz; } s.rv = null; });
    b.box = new T.Box3(new T.Vector3(-q, 0, -q), new T.Vector3(q, 10, q)); g.position.set(b.x, 0, b.z); g.updateMatrix(); g.matrixAutoUpdate = false; g.name = 'far block ' + b.x + '_' + b.z;
    b.walls = RP.Facade.mesh(new ArrayBuffer(n * 32), b.box); b.roofs = RP.Ground.roofs({ v: V.buffer, i: new Uint32Array(ni), n: v }, b.box.clone()); RP.upOnly(b.roofs.geometry, ['index', 'position'] /* (every roof shares its position list) */); b.roofs.scale.set(2, 1, 2); b.roofs.updateMatrix();   // (a far roof's corners count in 1/32 m, these in 1/16)
    [b.walls, b.roofs].forEach(function (o) { o.castShadow = o.receiveShadow = o.visible = false; g.add(o); }); C.root.add(g); g.updateMatrixWorld(true);
  }
  // the far ones among its squares into the block, the others back into their own meshes: all in the same frame, so that nothing is ever missing
  function put(b) {
    if (!b.walls) build(b); var A = b.walls.geometry.getAttribute('aSeg').data.array, dst = new Uint32Array(A.buffer), i16 = new Int16Array(A.buffer), u8 = new Uint8Array(A.buffer), I = b.roofs.geometry.index.array, n = 0, ni = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = 4;
    b.list.forEach(function (s) {
      s.far = s.want; if (!s.far) { if (!s.walls) stand(s); if (s.dirty) fill(s); return; } if (s.walls) lift(s); s.fresh = s.soon = false; if (!s.nw) return; write(s, dst, n, I, ni, s.v0);
      for (var i = n, ox = (s.x - b.x) * 16, oz = (s.z - b.z) * 16; i < n + s.nw; i++) { var o = i * 16; i16[o] = (i16[o] >> 1) + ox; i16[o + 1] = (i16[o + 1] >> 1) + oz; i16[o + 2] = (i16[o + 2] >> 1) + ox; i16[o + 3] = (i16[o + 3] >> 1) + oz; u8[i * 32 + 29] |= 8; }
      n += s.nw; ni += s.ni; x0 = Math.min(x0, s.x - b.x - 560); x1 = Math.max(x1, s.x - b.x + 560); z0 = Math.min(z0, s.z - b.z - 560); z1 = Math.max(z1, s.z - b.z + 560); y1 = Math.max(y1, s.top);
    });
    b.nw = n; b.ni = ni; b.t = clock; if (n) { b.box.min.set(x0, 0, z0); b.box.max.set(x1, y1, z1); b.box.getBoundingSphere(b.walls.geometry.boundingSphere); var R2 = b.roofs.geometry; R2.boundingBox.min.set(x0 / 2, 0, z0 / 2); R2.boundingBox.max.set(x1 / 2, y1, z1 / 2); R2.boundingBox.getBoundingSphere(R2.boundingSphere); } sent(b.walls, b.roofs, n, ni);
  }
  function at(tx, tz) { for (var i = 0; i < X.list.length; i++) { var s = X.list[i]; if (tx >= s.tx && tz >= s.tz && tx < s.tx + 4 && tz < s.tz + 4) return s; } return null; }
  function changed(t) { var s = at(t.tx, t.tz); if (s) s.now = s.soon = true; }
  X.tile = changed;   // (js/city/city.js calls it the moment a tile stands, before all the rest is told: else its houses are there twice meanwhile)
  X.again = function () { X.list.forEach(function (s) { s.now = true; }); };   // (a building was cut)

  var cutKey = -1;
  RP.sys.add('far', {
    order: 13,
    init: function () { LOW = LOWS[R.qname] || LOWS.medium; C.on('drop', changed); },
    frame: function (dt) {
      var c = R.camera.position, i, s, n = 0, k; if (!asked) { if (C.count && !C.missing || !C.missing && (alone += dt || 0) > 4) {   // (out on the water there are no tiles to wait for)
        asked = true; C.work({ far: new URL('assets/city/far.bin?v=' + VERSION, document.baseURI).href, seen: C.seen }, add); } return; }
      high = Math.min(1, Math.max(0, (c.y - 40) / 160)); high = Math.round(high * 4) / 4;
      if (C.cutN !== cutKey) { cutKey = C.cutN; X.again(); }
      X.walls = 0; clock += dt || 0;
      for (i = 0; i < X.list.length; i++) {
        s = X.list[i]; var d = Math.hypot(Math.max(0, Math.abs(c.x - s.x) - SQ / 2), Math.max(0, Math.abs(c.z - s.z) - SQ / 2)), m = lowest(d);
        if (s.now || (m !== s.min && n < 2)) { s.min = m; if (pick(s)) s.dirty = s.fresh = true; n++; }
        s.want = X.joined && d > (s.far ? JOIN - 150 : JOIN); if (!s.far && s.dirty && !s.want) fill(s);
        X.walls += s.nw;
      }
      // one block a frame: first where a square comes or goes, then where something in it changed (at most every other second; four times a second where a tile came or went)
      var best = null, one; for (i = 0; i < B.length; i++) { var b = B[i], l = b.list, w = 0; for (k = 0; k < l.length; k++) { one = l[k]; if (one.want !== one.far) w = 3; else if (one.far && one.fresh && w < 2) w = Math.max(w, clock - b.t > (one.soon ? 0.25 : 2) ? 2 : 0); } if (w && (!best || w > best.w)) { best = b; b.w = w; } } if (best) put(best);
      for (i = 0; i < X.list.length; i++) { s = X.list[i]; if (!s.far && s.dirty) fill(s); if (s.walls) s.walls.visible = s.nw > 0; s.roofs.visible = !s.far && c.y > 9 && s.ni > 0; }
      for (i = 0; i < B.length; i++) if (B[i].walls) { B[i].walls.visible = B[i].nw > 0; B[i].roofs.visible = c.y > 9 && B[i].ni > 0; }
    }
  });
})();
