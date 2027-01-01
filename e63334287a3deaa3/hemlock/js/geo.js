/*
 * Starving Trials: geometry helpers. Everything in the game is modelled in code from simple shapes, coloured per corner
 * (no texture files), then merged so each kind of thing is one draw call.
 */
(function () {
  'use strict';
  const HK = window.HK;
  const G = HK.Geo = {};
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

  // Give a geometry a colour per corner. c is a linear THREE.Color, or a function (x, y, z, nx, ny, nz, out) that fills out.
  G.paint = function (g, c) {
    if (g.index) g = g.toNonIndexed();
    const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (typeof c === 'function') c(pos.getX(i), pos.getY(i), pos.getZ(i), nor ? nor.getX(i) : 0, nor ? nor.getY(i) : 1, nor ? nor.getZ(i) : 0, _c);
      else _c.copy(c);
      arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    return g;
  };

  // Move, turn and scale a geometry in place (angles in radians).
  G.place = function (g, x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    _p.set(x || 0, y || 0, z || 0); _s.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    return g;
  };

  // Join painted geometries (position, normal, colour) into one.
  G.merge = function (list) {
    let total = 0;
    for (const g of list) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let o = 0;
    for (const g of list) {
      const n = g.attributes.position.count * 3;
      pos.set(g.attributes.position.array.subarray(0, n), o);
      nor.set(g.attributes.normal.array.subarray(0, n), o);
      col.set(g.attributes.color.array.subarray(0, n), o);
      o += n;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  };

  // Weld a merged shape's matching corners into one and draw its triangles from a list of them (an index). Painting
  // leaves a shape as loose triangles, so the five or six that meet at a corner each bring their own copy, and the
  // graphics card works the corner out once for each of them every frame; welded, it works each out once. Corners
  // match when every attribute (position, normal, colour, bark) agrees to within 1/10000 (0.1 mm), so the picture
  // is the same. A table of the corners seen so far, found by a hash of the rounded values, keeps it quick.
  G.weld = function (g) {
    if (g.index) g = g.toNonIndexed();
    const names = Object.keys(g.attributes), at = names.map(k => g.attributes[k]), n = at[0].count;
    let w = 0;
    for (const a of at) w += a.itemSize;
    const q = new Int32Array(n * w);
    for (let i = 0, o = 0; i < n; i++) for (const a of at) for (let c = 0; c < a.itemSize; c++) q[o++] = Math.round(a.array[i * a.itemSize + c] * 1e4);
    let size = 2;
    while (size < n * 2) size *= 2;
    const table = new Int32Array(size).fill(-1), remap = new Uint32Array(n), first = [];
    for (let i = 0; i < n; i++) {
      let h = -2128831035;
      for (let c = 0; c < w; c++) h = Math.imul(h ^ q[i * w + c], 16777619);
      for (let s = h & (size - 1); ; s = (s + 1) & (size - 1)) {
        const j = table[s];
        if (j < 0) { table[s] = i; remap[i] = first.length; first.push(i); break; }
        let same = true;
        for (let c = 0; c < w && same; c++) same = q[j * w + c] === q[i * w + c];
        if (same) { remap[i] = remap[j]; break; }
      }
    }
    const m = first.length, out = new THREE.BufferGeometry();
    at.forEach((a, t) => {
      const k = a.itemSize, arr = new Float32Array(m * k);
      for (let v = 0; v < m; v++) for (let c = 0; c < k; c++) arr[v * k + c] = a.array[first[v] * k + c];
      out.setAttribute(names[t], new THREE.BufferAttribute(arr, k));
    });
    out.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(remap) : remap, 1));
    out.computeBoundingSphere();
    return out;
  };

  // Push each corner of a round shape in or out by noise, so rocks and leaves are lumpy rather than perfect balls.
  G.lump = function (g, amount, freq, seed) {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = 1 + amount * (HK.vnoise(x * freq + seed, z * freq - seed + y * freq * 0.7, 91 + (seed | 0)));
      pos.setXYZ(i, x * k, y * k, z * k);
    }
    pos.needsUpdate = true;
    return g;
  };

  // Work out afresh how a shape that has been bent is lit: smoothly, corners in the same place lit together (a ball's
  // triangles come loose from one another, and three.js would light each flat).
  G.smooth = function (g) {
    const p = g.attributes.position, at = new Map(), n = p.count, id = new Int32Array(n), sum = [];
    for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * 1e5) + ',' + Math.round(p.getY(i) * 1e5) + ',' + Math.round(p.getZ(i) * 1e5); let j = at.get(k); if (j === undefined) { j = sum.length; at.set(k, j); sum.push([0, 0, 0]); } id[i] = j; }
    const ix = g.index ? g.index.array : null, m = ix ? ix.length : n, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < m; i += 3) {
      const I = ix ? ix[i] : i, J = ix ? ix[i + 1] : i + 1, K = ix ? ix[i + 2] : i + 2;
      a.fromBufferAttribute(p, I); b.fromBufferAttribute(p, J).sub(a); c.fromBufferAttribute(p, K).sub(a); b.cross(c);
      for (const q of [I, J, K]) { const s = sum[id[q]]; s[0] += b.x; s[1] += b.y; s[2] += b.z; }
    }
    const nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const s = sum[id[i]], l = Math.hypot(s[0], s[1], s[2]) || 1; nor[i * 3] = s[0] / l; nor[i * 3 + 1] = s[1] / l; nor[i * 3 + 2] = s[2] / l; }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return g;
  };
  G.cyl = (rt, rb, h, seg, open) => new THREE.CylinderGeometry(rt, rb, h, seg || 8, 1, !!open);
  // a ball: shaded smoothly even at the lowest detail (three.js gives detail 0 flat faces, which reads as a gem, not a leaf mass)
  G.ball = function (r, detail) {
    const g = new THREE.IcosahedronGeometry(r, detail == null ? 1 : detail), pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), l = Math.hypot(x, y, z) || 1; nor.setXYZ(i, x / l, y / l, z / l); }
    return g;
  };
  // A bent tube through a list of points (THREE.Vector3), with a radius at each, `seg` sides and open ends. Each ring
  // lies across the tube's direction there (the mean of the ways in and out), and is turned on from the last one along
  // the bend rather than set afresh, so the tube never twists; where separate cylinders would kink and gape at a bend,
  // this bends smoothly. (Give the last point a tiny radius to close the tip.)
  const _tq = new THREE.Quaternion(), _tt = new THREE.Vector3(), _tp = new THREE.Vector3(), _tu = new THREE.Vector3(), _tw = new THREE.Vector3(), _ta = new THREE.Vector3();
  G.tube = function (pts, rad, seg) {
    const n = pts.length, pos = [], nor = [], idx = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) _tt.subVectors(pts[1], pts[0]).normalize();
      else if (i === n - 1) _tt.subVectors(pts[i], pts[i - 1]).normalize();
      else _tt.subVectors(pts[i + 1], pts[i]).normalize().add(_ta.subVectors(pts[i], pts[i - 1]).normalize()).normalize();
      if (i === 0) { _tu.set(0, 1, 0); if (Math.abs(_tt.y) > 0.9) _tu.set(1, 0, 0); _tu.cross(_tt).normalize(); }
      else _tu.applyQuaternion(_tq.setFromUnitVectors(_tp, _tt)).normalize();
      _tp.copy(_tt);
      _tw.crossVectors(_tt, _tu);
      for (let k = 0; k < seg; k++) {
        const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const dx = _tu.x * c + _tw.x * s, dy = _tu.y * c + _tw.y * s, dz = _tu.z * c + _tw.z * s;
        pos.push(pts[i].x + dx * rad[i], pts[i].y + dy * rad[i], pts[i].z + dz * rad[i]);
        nor.push(dx, dy, dz);
      }
    }
    // (corner k of ring i, then round to k + 1, then on to ring i + 1: that turns the outside to the front)
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  };
  G.box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  G.cone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg || 8, 1, true);

  // An instance matrix for a limb from point a to point b with radius r (the unit limb is a 1 m cylinder along +Y).
  const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _mid = new THREE.Vector3();
  G.limbMatrix = function (a, b, r, out, r2) {
    _d.subVectors(b, a);
    const len = _d.length();
    if (len < 1e-5) _d.set(0, 1, 0); else _d.multiplyScalar(1 / len);
    _q.setFromUnitVectors(_up, _d);
    _mid.addVectors(a, b).multiplyScalar(0.5);
    _s.set(r, Math.max(len, 1e-4), r2 == null ? r : r2);
    return out.compose(_mid, _q, _s);
  };
})();
