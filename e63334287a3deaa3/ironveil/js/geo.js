/* WWII: Frontline: geometry. Everything is built from a "part list": make a primitive, bake its transform and a vertex
   colour into it, drop it in a bucket per material, and merge each bucket into one mesh at the end, so draw calls
   follow the number of materials, not the number of objects. UVs are projected in metres after the transform, so
   texel density is the same on every part and textures line up across parts. */
(function () {
  'use strict';
  const MO = window.MO, V = new THREE.Vector3(), N = new THREE.Vector3(), M3 = new THREE.Matrix3();
  const E = new THREE.Euler(), Q = new THREE.Quaternion();
  const OBB_MIN = 0.004;      // |cos * sin| of a heading under which a collider is kept axis-aligned (within about a quarter of a degree)

  MO.xf = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0),
    Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0, 'YXZ')).clone(), new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));

  // a box whose 12 edges are bevelled: the bevel strip shares vertices with the two faces, so normals blend across it
  // and edges catch a highlight without extra geometry
  MO.chamferBox = (w, h, d, c) => {
    c = Math.min(c === undefined ? 0.02 : c, w / 2, h / 2, d / 2);
    if (MO.lightBoxes) { const lg = lightBox(w, h, d, c); lg.userData.sh = [w, h, d, c]; return lg; }
    const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, hx = w / 2 - c, hy = h / 2 - c, hz = d / 2 - c;
    // project every vertex onto a rounded box of radius c around the inner core
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.abs(x) < w * 0.4) x = Math.sign(x) * hx; if (Math.abs(y) < h * 0.4) y = Math.sign(y) * hy; if (Math.abs(z) < d * 0.4) z = Math.sign(z) * hz;   // inner ring out to the bevel line
      p.setXYZ(i, x, y, z);
      const cx = MO.clamp(x, -hx, hx), cy = MO.clamp(y, -hy, hy), cz = MO.clamp(z, -hz, hz);
      V.set(x - cx, y - cy, z - cz); const l = V.length();
      if (l > 1e-6) { V.multiplyScalar(c / l); p.setXYZ(i, cx + V.x, cy + V.y, cz + V.z); }
    }
    g.computeVertexNormals();
    g.userData.sh = [w, h, d, c];      // its size, for the plainer stand-in the shadow copy draws (see shadowStand)
    return g;
  };
  /* what a bevelled box puts in the shadow copy (see Builder.build) in its place: a plain box when the bevel is small (up
     to 6 cm, so the box's outline differs by at most 2.5 cm at a corner, a third of a shadow texel on High), else the
     light bevel. The shadow pass draws the back faces of what casts, so a caster a little bigger than what you see never
     darkens its own edges, and one a little smaller (the light bevel's flat cut lies inside the round one) changes
     nothing either. On High a bevelled box is 108 triangles; this is 12 (or 44). Returns the positions, unindexed. */
  function shadowStand(s) {
    const g = (s[3] <= 0.06 ? new THREE.BoxGeometry(s[0], s[1], s[2]) : lightBox(s[0], s[1], s[2], s[3])).toNonIndexed(), p = g.attributes.position.array;
    g.dispose(); return p;
  }

  /* a filled sandbag, its length along z: a belly that is flat underneath and full on top, ends drawn in to a flat seam that
     hangs a little low, no two quite alike (`seed`). The colour it carries darkens the seams and the underside, so a row
     reads as bags and not as one roll. 108 triangles, 42 on Low: no more than the bevelled box that stood here. */
  const BAG = [[1, -0.15], [0.93, 0.55], [0.56, 0.95], [0, 1.06], [-0.56, 0.95], [-0.93, 0.55], [-1, -0.15], [-0.74, -0.94], [0.74, -0.94]];
  const BAG_LO = [[1, -0.1], [0.72, 0.88], [0, 1.08], [-0.72, 0.88], [-1, -0.1], [-0.72, -0.94], [0.72, -0.94]];
  //               how far along, width, height, shade
  const BAG_Z = [[-1, 0.66, 0.1, 0.16], [-0.9, 0.8, 0.5, 0.42], [-0.62, 0.98, 0.93, 0.96], [0, 1, 1, 1], [0.62, 0.98, 0.93, 0.96], [0.9, 0.8, 0.5, 0.42], [1, 0.66, 0.1, 0.16]];
  const BAG_ZLO = [[-1, 0.68, 0.16, 0.2], [-0.72, 0.96, 0.88, 0.9], [0.72, 0.96, 0.88, 0.9], [1, 0.68, 0.16, 0.2]];
  MO.sandbag = (w, h, d, seed) => {
    const lo = MO.lightBoxes, C = lo ? BAG_LO : BAG, Z = lo ? BAG_ZLO : BAG_Z, m = C.length, P = [], K = [], I = [];
    const q = (k) => { const v = Math.sin((seed || 0) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
    Z.forEach((r, i) => {
      const end = 1 - r[2], hw = w / 2 * r[1] * (1 + q(i) * 0.09), hh = h / 2 * r[2] * (1 + q(i + 9) * 0.1), x0 = q(i + 20) * 0.03, y0 = -h * 0.16 * end + q(i + 30) * 0.05 * end, tip = q(i + 40) * 0.5 * end;
      C.forEach((c, j) => {
        const x = c[0] * hw, y = c[1] * hh;
        P.push(x0 + x, y0 + y + x * tip, r[0] * d / 2 - (i === 0 ? -1 : i === Z.length - 1 ? 1 : 0) * 0.02 * (1 - c[0] * c[0]));      // the seam's corners stand out like ears
        const s = r[3] * (c[1] < -0.5 ? 0.55 : c[1] < 0 ? 0.85 : 1); K.push(s, s, s);
      });
    });
    for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
    const g = new THREE.BufferGeometry(); g.setIndex(I);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.computeVertexNormals(); g.userData.sh = [w * 0.98, h * 0.98, d * 0.97, 0.09];
    return g;
  };

  /* the same box with a single flat bevel: 44 triangles in place of 108. The level builder uses it on Low quality
     (MO.lightBoxes is set while a mission's world is built), where a sandbag wall is hundreds of these; the shape and the
     shared, blended normals are the same, only the roundness of the edge is less. The weapon and the figures keep the round one. */
  function lightBox(w, h, d, c) {
    const hx = w / 2 - c, hy = h / 2 - c, hz = d / 2 - c, P = [], I = [], id = (sx, sy, sz, f) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + f;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) P.push(sx * w / 2, sy * hy, sz * hz, sx * hx, sy * h / 2, sz * hz, sx * hx, sy * hy, sz * d / 2);      // each corner: its point on the x, y and z face
    const tri = (a, b, e) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[e * 3] - ax, vy = P[e * 3 + 1] - ay, vz = P[e * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, gx = ax + (ux + vx) / 3, gy = ay + (uy + vy) / 3, gz = az + (uz + vz) / 3;
      if (nx * gx + ny * gy + nz * gz >= 0) I.push(a, b, e); else I.push(a, e, b); }, quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };      // (wound to face outward: the box is convex about its centre)
    for (const s of [-1, 1]) { quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0)); quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1)); quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2)); }      // faces
    for (const a of [-1, 1]) for (const e of [-1, 1]) { quad(id(-1, a, e, 1), id(1, a, e, 1), id(1, a, e, 2), id(-1, a, e, 2)); quad(id(a, -1, e, 0), id(a, 1, e, 0), id(a, 1, e, 2), id(a, -1, e, 2)); quad(id(a, e, -1, 0), id(a, e, 1, 0), id(a, e, 1, 1), id(a, e, -1, 1)); }      // bevels
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(id(sx, sy, sz, 0), id(sx, sy, sz, 1), id(sx, sy, sz, 2));      // corners
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // lathe with a list of [radius, y] points
  MO.lathe = (pts, seg) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[0], q[1])), seg || 16);
  // extrude a 2D outline (array of [x,y]) along z by depth, optional holes (arrays of [x,y])
  MO.extrude = (pts, depth, holes, bevel) => {
    const s = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
    (holes || []).forEach((h) => s.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(q[0], q[1])))));
    const g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -depth / 2); return g;
  };
  // a tube along 3D points
  MO.tube = (pts, r, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), Math.max(4, pts.length * 4), r, seg || 5, false);

  // a lumpy mass of foliage: a subdivided ball pushed in and out by noise, a few shapes cached and reused
  const blobs = [];
  MO.blob = (i) => {
    i = i % 6; if (blobs[i]) return blobs[i];
    const g = new THREE.IcosahedronGeometry(1, MO.R && MO.R.Q.name === 'low' ? 1 : 2), p = g.attributes.position, nn = g.attributes.normal;
    for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k);
      const n = MO.fbm(V.x * 1.6 + i * 9.1 + 20, V.y * 1.6 + V.z * 1.3 + i * 3.7 + 20, 3), n2 = MO.fbm(V.x * 4.5 + V.z * 3.1 + 50, V.y * 4.5 - V.z * 2.0 + i * 5 + 50, 2);
      V.multiplyScalar(0.62 + 0.62 * n + 0.28 * (n2 - 0.5)); p.setXYZ(k, V.x, V.y, V.z); V.normalize(); nn.setXYZ(k, V.x, V.y, V.z); }
    return (blobs[i] = g);
  };

  const cardGeo = new THREE.PlaneGeometry(1, 1);
  class Builder {
    constructor() { this.b = {}; this.colliders = []; this.base = null; }
    /* at(x, y, z, ry): everything added after this is placed relative to that point and heading (colliders too) */
    at(x, y, z, ry) { this.base = (x === undefined) ? null : MO.xf(x, y, z, 0, ry || 0, 0); return this; }
    /* add(geometry, material name, matrix, colour multiplier [r,g,b] or number, uvScale) */
    add(g, mat, m, col, o) {
      const sh = g.userData.sh;      // a bevelled box: the shadow copy gets its stand-in (see shadowStand)
      if (g.index) g = g.toNonIndexed();
      if (this.base) m = m ? this.base.clone().multiply(m) : this.base;
      const p = g.attributes.position, n = g.attributes.normal, cnt = p.count, src = g.attributes.color;
      const P = new Float32Array(cnt * 3), Nn = new Float32Array(cnt * 3), U = new Float32Array(cnt * 2), C = new Float32Array(cnt * 3);
      if (m) M3.getNormalMatrix(m);
      const cr = col === undefined ? 1 : (col.length ? col[0] : col), cg = col === undefined ? 1 : (col.length ? col[1] : col), cb = col === undefined ? 1 : (col.length ? col[2] : col);
      const flip = m && m.determinant() < 0, keepUV = o && o.keepUV, us = (o && o.uv) || 1;
      for (let i = 0; i < cnt; i++) {
        V.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i);
        if (m) { V.applyMatrix4(m); N.applyMatrix3(M3).normalize(); }
        if (o && o.normal) N.set(o.normal[0], o.normal[1], o.normal[2]);
        const j = flip ? (i - (i % 3)) + (2 - (i % 3)) : i;
        P[j * 3] = V.x; P[j * 3 + 1] = V.y; P[j * 3 + 2] = V.z; Nn[j * 3] = N.x; Nn[j * 3 + 1] = N.y; Nn[j * 3 + 2] = N.z;
        if (keepUV) { U[j * 2] = g.attributes.uv.getX(i) * us; U[j * 2 + 1] = g.attributes.uv.getY(i) * us; }
        else {   // box projection in metres along the dominant normal axis
          const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
          if (ay >= ax && ay >= az) { U[j * 2] = V.x * us; U[j * 2 + 1] = V.z * us; }
          else if (ax >= az) { U[j * 2] = V.z * us; U[j * 2 + 1] = V.y * us; }
          else { U[j * 2] = V.x * us; U[j * 2 + 1] = V.y * us; }
        }
        C[j * 3] = cr * (src ? src.getX(i) : 1); C[j * 3 + 1] = cg * (src ? src.getY(i) : 1); C[j * 3 + 2] = cb * (src ? src.getZ(i) : 1);
      }
      let S = null;
      if (sh) { const sp = shadowStand(sh), sn = sp.length / 3; S = new Float32Array(sn * 3);
        for (let i = 0; i < sn; i++) { V.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2]); if (m) V.applyMatrix4(m);
          const j = flip ? (i - (i % 3)) + (2 - (i % 3)) : i; S[j * 3] = V.x; S[j * 3 + 1] = V.y; S[j * 3 + 2] = V.z; } }
      (this.b[mat] = this.b[mat] || []).push({ P: P, N: Nn, U: U, C: C, bone: this.bone || 0, S: S });
      return this;
    }
    box(mat, w, h, d, x, y, z, o) { o = o || {}; return this.add(o.ch === 0 ? new THREE.BoxGeometry(w, h, d) : MO.chamferBox(w, h, d, o.ch), mat, MO.xf(x, y, z, o.rx, o.ry, o.rz), o.col, o); }
    cyl(mat, r1, r2, h, x, y, z, o) { o = o || {}; return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 12, 1, !!o.open), mat, MO.xf(x, y, z, o.rx, o.ry, o.rz), o.col, o); }
    blob(mat, r, x, y, z, o) { o = o || {}; return this.add(MO.blob(o.i || 0), mat, MO.xf(x, y, z, o.rx, o.ry, o.rz, r, r * (o.sy || 1), r), o.col, o); }
    /* a leaf card: a small alpha-cut quad, turned at random, lit as if it faced (nx, ny, nz) */
    card(mat, s, x, y, z, nx, ny, nz, col) { const l = Math.hypot(nx, ny, nz) || 1; return this.add(cardGeo, mat, MO.xf(x, y, z, Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28, s), col, { keepUV: true, normal: [nx / l, ny / l + 0.25, nz / l] }); }
    sph(mat, r, x, y, z, o) { o = o || {}; return this.add(new THREE.SphereGeometry(r, o.seg || 10, o.seg2 || 8), mat, MO.xf(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz), o.col, o); }
    /* a collider: centre and size. tag marks what it is ('wood', 'stone', 'metal', 'dirt', 'cloth') for impact effects;
       soft: hedges and foliage (bullets pass at close range). Under a turned at() it is turned with it: an oriented box
       (see colR), so a car or a hut parked at an angle stops you, bullets and sight at its own sides. Until December 2026
       it was the axis-aligned box round the turned box, up to half as wide again: shots up close hit air round a car. */
    col(x, y, z, w, h, d, tag, soft) {
      let minX = x - w / 2, maxX = x + w / 2, minZ = z - d / 2, maxZ = z + d / 2, minY = y - h / 2, maxY = y + h / 2;
      if (this.base) {
        const e = this.base.elements; if (Math.abs(e[0] * e[8]) > OBB_MIN) return this.colR(0, x, y, z, w, h, d, tag, soft);
        let a = 1e9, b = -1e9, c = 1e9, f = -1e9;     // (turned a whole number of right angles: the box itself, as before)
        for (let i = 0; i < 4; i++) { V.set(i & 1 ? maxX : minX, 0, i & 2 ? maxZ : minZ).applyMatrix4(this.base); a = Math.min(a, V.x); b = Math.max(b, V.x); c = Math.min(c, V.z); f = Math.max(f, V.z); }
        V.set(0, 0, 0).applyMatrix4(this.base); minX = a; maxX = b; minZ = c; maxZ = f; minY += V.y; maxY += V.y;
      }
      this.colliders.push({ minX: minX, maxX: maxX, minY: minY, maxY: maxY, minZ: minZ, maxZ: maxZ, tag: tag || 'stone', soft: !!soft }); return this; }
    /* a collider turned ry about its centre (on top of the at() heading): an oriented box. phys.js keeps its axis-aligned
       bounds (minX..maxZ, for the grid) and, with ob set, ox/oz its centre, oc/os the cosine and sine of its heading and hx/hz
       its half width (local x) and half length (local z); movement, ray casts, the path grid, the map and falling bodies
       all test the turned box itself. Within a fraction of a degree of a right angle it is stored as a plain box. */
    colR(ry, x, y, z, w, h, d, tag, soft) {
      let a = ry || 0; V.set(x, y, z); if (this.base) { const e = this.base.elements; a += Math.atan2(e[8], e[0]); V.applyMatrix4(this.base); }
      const c = Math.cos(a), s = Math.sin(a), hx = w / 2, hz = d / 2, ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
      const o = { minX: V.x - ex, maxX: V.x + ex, minY: V.y - h / 2, maxY: V.y + h / 2, minZ: V.z - ez, maxZ: V.z + ez, tag: tag || 'stone', soft: !!soft };
      if (Math.abs(c * s) > OBB_MIN) { o.ob = true; o.ox = V.x; o.oz = V.z; o.oc = c; o.os = s; o.hx = hx; o.hz = hz; }
      this.colliders.push(o); return this; }
    /* a wall-like collider between two points (world space, or base space): one turned box t thick along it (until
       December 2026 a staircase of short axis-aligned boxes, each as wide as its slice plus t, so a wall at 45 degrees
       stopped you and bullets well short of its face) */
    colSeg(x1, z1, x2, z2, t, y0, y1, tag, soft) {
      const len = Math.hypot(x2 - x1, z2 - z1), ax = Math.abs(x2 - x1) < 0.01 || Math.abs(z2 - z1) < 0.01;
      if (ax) return this.col((x1 + x2) / 2, (y0 + y1) / 2, (z1 + z2) / 2, Math.abs(x2 - x1) + t, y1 - y0, Math.abs(z2 - z1) + t, tag, soft);
      return this.colR(Math.atan2(x2 - x1, z2 - z1), (x1 + x2) / 2, (y0 + y1) / 2, (z1 + z2) / 2, t, y1 - y0, len + t, tag, soft); }
    merged(mat, ao, list) {
      const L = list || this.b[mat]; let n = 0; L.forEach((q) => { n += q.P.length / 3; });
      const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let o = 0;
      L.forEach((q) => { P.set(q.P, o * 3); Nn.set(q.N, o * 3); U.set(q.U, o * 2); C.set(q.C, o * 3); o += q.P.length / 3; });
      if (ao !== false) {     // cheap baked shading: sky-facing brighter, a darker damp band along the ground, blotchy dirt
        for (let i = 0; i < n; i++) {
          const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ny = Nn[i * 3 + 1];
          const m = MO.vnoise(x * 0.9 + y * 0.6, z * 0.9 - y * 0.4), a = MO.vnoise(x * 3.1, z * 3.1 + y * 2.7);
          let k = (0.84 + 0.16 * m) * (0.93 + 0.07 * a) * (0.78 + 0.22 * MO.sat(ny * 0.6 + 0.62));
          const band = MO.sat(1 - y / 0.25); k *= 1 - 0.38 * band * band * (0.55 + 0.45 * a);
          C[i * 3] *= k; C[i * 3 + 1] *= k; C[i * 3 + 2] *= k;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
    /* build(parent, {cast, receive, ao, layer}) -> array of meshes, one per material */
    /* build(parent, {cast, receive, ao, layer, dynamic, chunk}) -> meshes, one per material (per material and grid
       cell when chunk is a cell size in metres, so the camera can skip what is behind it; but a material marked whole,
       the spruces' needles, stays one mesh: it has few triangles for the ground it covers, so drawing all of it in one
       call costs less than a call in every cell) */
    build(parent, o) {
      o = o || {}; const out = [];
      for (const mat in this.b) {
        let groups = [this.b[mat]];
        if (o.chunk && !MO.matInfo(mat).whole) { const cells = {};
          for (const q of this.b[mat]) { let x = 0, z = 0; const n = q.P.length / 3, st = Math.max(1, Math.floor(n / 6));
            let c = 0; for (let i = 0; i < n; i += st) { x += q.P[i * 3]; z += q.P[i * 3 + 2]; c++; }
            const k = Math.floor(x / c / o.chunk) + ',' + Math.floor(z / c / o.chunk); (cells[k] = cells[k] || []).push(q); }
          groups = Object.keys(cells).map((k) => cells[k]); }
        for (const list of groups) {
          const mesh = new THREE.Mesh(this.merged(mat, o.ao, list), MO.mat(mat));
          mesh.castShadow = !o.chunk && o.cast !== false && !MO.matInfo(mat).noCast; mesh.receiveShadow = o.receive !== false;
          if (o.layer) mesh.layers.set(o.layer);
          mesh.matrixAutoUpdate = !!o.dynamic; mesh.updateMatrix();
          if (parent) parent.add(mesh); out.push(mesh);
        }
      }
      if (o.chunk && o.cast !== false) {    // one merged copy of every shadow caster, seen only by the shadow pass (layer 2)
        let n = 0; for (const mat in this.b) if (!MO.matInfo(mat).noCast) for (const q of this.b[mat]) n += (q.S || q.P).length;
        const P = new Float32Array(n); let k = 0;
        for (const mat in this.b) if (!MO.matInfo(mat).noCast) for (const q of this.b[mat]) { const qp = q.S || q.P; P.set(qp, k); k += qp.length; }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.computeBoundingSphere();
        const sm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sm.castShadow = true; sm.layers.set(2); sm.matrixAutoUpdate = false; sm.frustumCulled = false;
        if (parent) parent.add(sm); out.shadow = sm;
      }
      return out;
    }
  }
  MO.Builder = Builder;
})();
