/* Crosswind scenery: what stands on the land. Trees streamed in round the camera (woods, hedgerows, gardens), the city and
   the towns (instanced houses and blocks, towers built one by one), farms, the port, ships, the bridge, lighthouses and
   masts. Everything is placed from the same sums the ground is painted with, from fixed seeds. */
(function () {
  'use strict';
  const W = CW.World, T = CW.Terrain, S = CW.Scenery = {}, V3 = THREE.Vector3, { clamp, smooth } = CW, L = CW.LAND;
  const H = (i, j, s) => T.hash(i, j, s);

  // ================================================================ trees
  const CH = 256, STEP = 10.5, HSTEP = 7;
  let NEAR = 500, FAR = 1400;
  const cache = new Map(), kinds = [];      // 0 broadleaf, 1 fir, near; 2, 3 the same far off
  function treeGeo(fir, far, seed) {
    let g;
    if (fir) {
      if (far) g = new THREE.ConeGeometry(3.3, 14, 4, 1, true).translate(0, 7.5, 0);
      else { const a = new THREE.ConeGeometry(3.9, 9, 7, 1, true).translate(0, 6, 0).toNonIndexed(), b = new THREE.ConeGeometry(2.7, 8, 7, 1, true).translate(0, 11, 0).toNonIndexed(); g = join([a, b]); }
    } else {
      g = far ? new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.72) : new THREE.IcosahedronGeometry(1, 0);      // the crown comes down to the ground, so none hovers or stands on a point
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.45 * H(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50 + p.getZ(i) * 90), seed); p.setXYZ(i, p.getX(i) * 4.6 * k, Math.max(0.4, p.getY(i) * 5.2 * k + 4.3), p.getZ(i) * 4.6 * k); }
    }
    if (g.index) g = g.toNonIndexed();
    if (!fir && !far) return leafTree(seed);
    // normals that round the whole crown off, and shade under it
    const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), v = new V3(), base = CW.lin(fir ? '#40593a' : '#5a6f38');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); v.set(p.getX(i), (y - (fir ? 7 : 5)) * (fir ? 0.5 : 1) + 1.2, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
      const k = 0.62 + 0.58 * smooth(0, fir ? 15 : 10, y); col[i * 3] = base.r * k; col[i * 3 + 1] = base.g * k; col[i * 3 + 2] = base.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  // a broadleaf close to: a trunk, a crown of five overlapping clumps, and a patch of shade on the ground under it
  // (flat at y = 0: the shader sets its height). aLeaf marks the crown, whose outline the shader frays into leaves
  const BLOBS = [[0, 6.8, 0, 3.8], [2.5, 5.3, 1.0, 2.7], [-2.6, 5.9, -0.8, 2.7], [0.5, 9.5, -0.7, 2.7], [-0.5, 5.5, 2.5, 2.4]];
  function leafTree(seed) {
    const pos = [], nor = [], col = [], leaf = [], v = new V3(), w = new V3(), base = CW.lin('#5a6f38'), bark = CW.lin('#54432f'), shade = CW.lin('#3c4a26');
    BLOBS.forEach(([cx, cy, cz, r], b) => {
      const s = new THREE.IcosahedronGeometry(1, 0).rotateY(b * 1.3).rotateX(b * 0.7), g = s.index ? s.toNonIndexed() : s, p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize(); const k = r * (0.85 + 0.35 * H(Math.round(v.x * 50) + b * 131, Math.round(v.y * 50 + v.z * 90), seed));
        const x = cx + v.x * k, y = cy + v.y * k * 0.95, z = cz + v.z * k; pos.push(x, y, z);
        w.set(x, y - 6.4, z).normalize().add(v).normalize(); nor.push(w.x, w.y, w.z);      // half the clump's own roundness, half the whole crown's
        const t = 0.5 + 0.85 * smooth(2.8, 11.5, y); col.push(base.r * t, base.g * t, base.b * t); leaf.push(1);
      }
    });
    const stem = new THREE.CylinderGeometry(0.35, 0.6, 4.6, 5, 1, true).translate(0, 2.32, 0).toNonIndexed(), disc = new THREE.CircleGeometry(4.8, 7).rotateX(-Math.PI / 2).translate(0.9, 0, 0.7).toNonIndexed();
    for (const [g, c] of [[stem, bark], [disc, shade]]) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), g === disc ? 0 : p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); leaf.push(0); } }
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('aLeaf', leaf, 1);
    return g;
  }
  function join(list) {
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal']) { const a = []; for (const q of list) a.push(...q.attributes[n].array); g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); }
    return g;
  }
  function treeKinds() {
    const q = CW.S.quality; NEAR = [330, 480, 650][q]; FAR = [850, 1300, 1800][q];
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); m.envMapIntensity = 0.8;
    m.onBeforeCompile = function (sh) {
      THREE.Material.prototype.onBeforeCompile.call(this, sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTree; attribute float aLeaf; varying vec3 vLeaf; varying float vCrown;')
        .replace('#include <begin_vertex>', `float th = fract(aTree.x * 0.1371 + aTree.z * 0.0893), th2 = fract(aTree.x * 0.0517 - aTree.z * 0.1931);
          float ca = cos(th * 6.283), sa = sin(th * 6.283);
          // no two crowns alike: drawn out one way or the other, and leaning its own way
          vec3 tp = position; tp.x *= 1.0 + aLeaf * (th2 - 0.5) * 0.5; tp.z *= 1.0 - aLeaf * (th2 - 0.5) * 0.4;
          tp.xz += aLeaf * (vec2(fract(th * 7.3), fract(th * 13.1)) - 0.5) * max(tp.y - 6.0, 0.0) * 0.6;
          vec3 transformed = vec3(ca * tp.x - sa * tp.z, tp.y * (0.8 + 0.45 * th2), sa * tp.x + ca * tp.z) * aTree.w + aTree.xyz;
          vCrown = aLeaf;
          if (abs(position.y) < 0.01) transformed.y = aTree.y + 0.75;
          vLeaf = position * 1.0 + th * 17.0;
          #ifdef USE_COLOR
            vColor.rgb *= (0.72 + 0.6 * th2) * mix(vec3(1.0), vec3(1.18, 1.07, 0.75), step(0.86, th) * th2);
          #endif`);
      // clumps of leaves: light and dark patches over each crown
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLeaf; varying float vCrown;').replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q = vLeaf * 1.25; float n = sin(q.x * 1.7 + sin(q.y * 1.3)) * sin(q.y * 1.9 + sin(q.z * 1.6)) * sin(q.z * 1.5 + sin(q.x * 1.1));
            float fade = clamp(1.3 - fwidth(vLeaf.x) * 0.9, 0.0, 1.0); diffuseColor.rgb *= 1.0 + n * 0.75 * fade;
            // close to: sprays of leaves, lit at their tips and dark between, and tilted so the crown is not one smooth skin
            if (vCrown > 0.5 && fade > 0.0) { vec3 g = floor(vLeaf * 5.0 + 0.6 * sin(vLeaf.yzx * 9.0)); float r = fract(sin(dot(g, vec3(12.99, 78.23, 37.72))) * 43758.5);
              diffuseColor.rgb *= mix(1.0, 0.5 + r * 1.05, clamp(1.4 - fwidth(vLeaf.x) * 7.0, 0.0, 1.0)); } }`);
    };
    m.customProgramCacheKey = () => 'cw-tree';
    const caps = [[9000, 9000, 9000][q], 6000, [9000, 20000, 34000][q], [5000, 10000, 16000][q]];
    for (let k = 0; k < 4; k++) {
      const src = treeGeo(k & 1, k > 1, 300 + k), g = new THREE.InstancedBufferGeometry();
      for (const n in src.attributes) g.setAttribute(n, src.attributes[n]);
      const a = new THREE.InstancedBufferAttribute(new Float32Array(caps[k] * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTree', a); g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, m); mesh.name = 'trees ' + k; mesh.frustumCulled = false; mesh.receiveShadow = false; W.scene.add(mesh);
      kinds.push({ mesh, a, cap: caps[k], n: 0 });
    }
  }

  // one square of 256 m: its trees as x, y, z, size
  const fo = T.fieldOut;
  function grow(ci, cj) {
    const broad = [], fir = [], far = [[], []], ld = T.land, M = T.LM, cell = (T.N - 1) * T.G / M;
    let lo = 1e9, hi = -1e9;
    const sample = (x, z, c) => { const i = clamp((x - T.X0) / cell - 0.5, 0, M - 2), j = clamp((z - T.Z0) / cell - 0.5, 0, M - 2), a = i | 0, b = j | 0, u = i - a, v = j - b, o = (b * M + a) * 4 + c; return ((ld[o] * (1 - u) + ld[o + 4] * u) * (1 - v) + (ld[o + M * 4] * (1 - u) + ld[o + M * 4 + 4] * u) * v) / 255; };
    const add = (x, z, size, isFir, seedA) => {
      if (T.corridor(x, z) < 0.98) return;
      for (let n = 0; n < 4; n++) if (CW.padAt(CW.FIELDS[CW.FIELD_IDS[n]], x, z) > 0.6) return;
      const h = T.at(x, z); if (h < 1.6 || h > L.tree + 40 || CW.waterAt(x, z, h) > h - 0.3 || T.roadDist(x, z) < 7) return;
      (isFir ? fir : broad).push(x, h - 0.6, z, size); if (h < lo) lo = h; if (h > hi) hi = h;
      if (seedA < 0.5 && size > 0.6) far[isFir ? 1 : 0].push(x, h - 0.8, z, size * 1.3);
    };
    const i0 = Math.ceil(ci * CH / STEP), i1 = Math.ceil((ci + 1) * CH / STEP), j0 = Math.ceil(cj * CH / STEP), j1 = Math.ceil((cj + 1) * CH / STEP);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const x = (i + H(i, j, 11) * 0.9) * STEP, z = (j + H(i, j, 12) * 0.9) * STEP, a = H(i, j, 13), b = H(i, j, 14);
      if (CW.shore(x, z) < 25) continue;
      const forest = sample(x + (a - 0.5) * 60, z + (b - 0.5) * 60, 1);
      if (forest > 0.5) {
        const h = T.at(x, z), sl = Math.abs(T.at(x + 9, z) - h) + Math.abs(T.at(x, z + 9) - h); if (sl > 9) continue;
        if (T.noise(x / 80, z / 80, 88) < 0.24) continue;      // clearings
        add(x, z, 0.8 + 0.55 * a, h + (T.noise(x / 700, z / 700, 87) - 0.5) * 600 > 450, H(i, j, 15));
      } else if (sample(x, z, 2) > 0.5) { if (a < 0.16) add(x, z, 0.45 + 0.35 * b, false, 0.9); }
      else if (a < 0.006) add(x, z, 0.8 + 0.5 * b, false, 0.2);
    }
    // hedgerows
    const k0 = Math.ceil(ci * CH / HSTEP), k1 = Math.ceil((ci + 1) * CH / HSTEP), l0 = Math.ceil(cj * CH / HSTEP), l1 = Math.ceil((cj + 1) * CH / HSTEP);
    if (sample((ci + 0.5) * CH, (cj + 0.5) * CH, 0) + sample(ci * CH, cj * CH, 0) + sample((ci + 1) * CH, (cj + 1) * CH, 0) > 0.3) {
      for (let j = l0; j < l1; j++) for (let i = k0; i < k1; i++) {
        const x = (i + H(i, j, 21) * 0.8) * HSTEP, z = (j + H(i, j, 22) * 0.8) * HSTEP;
        T.field(x, z); if (fo.edge > 3.6 || !fo.hedge || sample(x, z, 0) < 0.5) continue;
        const a = H(i, j, 23); add(x, z, a < 0.1 ? 0.7 + a * 4 : 0.28 + a * 0.18, false, a < 0.1 ? 0.1 : 0.9);
      }
    }
    return { v: [new Float32Array(broad), new Float32Array(fir), new Float32Array(far[0]), new Float32Array(far[1])], lo: lo > hi ? 0 : lo, hi: lo > hi ? 0 : hi + 18, ci, cj };
  }

  const fr = new THREE.Frustum(), fm = new THREE.Matrix4(), box = new THREE.Box3(), vis = [], nearFlag = new Uint8Array(512);
  let lastSig = -1;
  function stream(cam, budget) {
    const cx = cam.position.x, cz = cam.position.z, above = cam.position.y - Math.max(0, T.at(cx, cz));
    fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(fm);
    const R = Math.ceil(FAR / CH), i0 = Math.floor(cx / CH), j0 = Math.floor(cz / CH);
    let nv = 0, sig = 17;
    // nearest squares first, so what is closest is grown first
    for (let ring = 0; ring <= R; ring++) for (let dj = -ring; dj <= ring; dj++) for (let di = -ring; di <= ring; di += (Math.abs(dj) === ring ? 1 : Math.max(1, 2 * ring))) {
      const ci = i0 + di, cj = j0 + dj, dx = (ci + 0.5) * CH - cx, dz = (cj + 0.5) * CH - cz, d = Math.hypot(dx, dz, above); if (d > FAR || nv >= 512) continue;
      const key = (ci + 2048) * 4096 + cj + 2048; let c = cache.get(key);
      if (!c) { if (budget <= 0) continue; budget--; c = grow(ci, cj); cache.set(key, c); }
      box.min.set(ci * CH - 6, c.lo - 2, cj * CH - 6); box.max.set((ci + 1) * CH + 6, c.hi, (cj + 1) * CH + 6);
      if (d > 260 && !fr.intersectsBox(box)) continue;
      const near = d < NEAR ? 1 : 0; vis[nv] = c; nearFlag[nv] = near; nv++;
      sig = (Math.imul(sig, 31) + key * 2 + near) | 0;
    }
    if (sig !== lastSig) {
      lastSig = sig; for (let k = 0; k < 4; k++) kinds[k].n = 0;
      for (let v = 0; v < nv; v++) for (let t = 0; t < 2; t++) {
        const k = nearFlag[v] ? t : t + 2, s = vis[v].v[k], K = kinds[k], room = (K.cap - K.n) * 4;
        if (!s.length || room <= 0) continue;
        if (s.length <= room) { K.a.array.set(s, K.n * 4); K.n += s.length / 4; }
      }
      for (const K of kinds) { K.mesh.geometry.instanceCount = K.n; K.mesh.visible = K.n > 0; K.a.needsUpdate = true; }
    }
    if (cache.size > 900) for (const [key, c] of cache) { if (Math.hypot((c.ci + 0.5) * CH - cx, (c.cj + 0.5) * CH - cz) > FAR * 1.5) cache.delete(key); }
  }

  // ================================================================ buildings
  const col = new THREE.Color(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new V3(), s3 = new V3();
  // a house of 1 x 1 x 1 standing on 0: walls with windows, a gabled roof a little wider than the walls
  function houseGeo() {
    const pos = [], mat = [], tri = (a, b, c, m) => { pos.push(...a, ...b, ...c); mat.push(m, m, m); }, quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
    const x = 0.5, z = 0.5, h = 0.68, r = 1.04, o = 0.55;
    quad([-x, -0.3, z], [x, -0.3, z], [x, h, z], [-x, h, z], 1); quad([x, -0.3, -z], [-x, -0.3, -z], [-x, h, -z], [x, h, -z], 1);
    quad([x, -0.3, z], [x, -0.3, -z], [x, h, -z], [x, h, z], 1); quad([-x, -0.3, -z], [-x, -0.3, z], [-x, h, z], [-x, h, -z], 1);
    tri([x, h, z], [x, h, -z], [x, r, 0], 0); tri([-x, h, -z], [-x, h, z], [-x, r, 0], 0);
    quad([-o, h - 0.03, o], [o, h - 0.03, o], [o, r + 0.02, 0], [-o, r + 0.02, 0], 3); quad([o, h - 0.03, -o], [-o, h - 0.03, -o], [-o, r + 0.02, 0], [o, r + 0.02, 0], 3);
    return finish(pos, mat);
  }
  // a flat-roofed block: walls, a roof inside a pale parapet, and one housing of plant. Thousands stand in the city, so it is 28 triangles
  function blockGeo() {
    const pos = [], mat = [], col = [], quad = (a, b, c, d, m, k) => { const t = CW.lin(k); for (const v of [a, b, c, a, c, d]) { pos.push(...v); mat.push(m); col.push(t.r, t.g, t.b); } };
    const walls = (x0, x1, z0, z1, y0, y1, m, k) => {
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m, k); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m, k);
      quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m, k); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m, k);
    };
    const top = (x0, x1, z0, z1, y, k) => quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0, k);
    walls(-0.5, 0.5, -0.5, 0.5, -0.3, 0.98, 1, '#ffffff'); walls(-0.5, 0.5, -0.5, 0.5, 0.98, 1.02, 0, '#d8d4cc'); top(-0.5, 0.5, -0.5, 0.5, 1.02, '#6d6c69');
    walls(-0.33, -0.07, 0.05, 0.25, 1.02, 1.1, 0, '#9a9a96'); top(-0.33, -0.07, 0.05, 0.25, 1.1, '#b4b2aa');
    return finish(pos, mat, col);
  }
  function finish(pos, mat, col) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 1));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col || new Float32Array(pos.length).fill(1), 3)); g.computeVertexNormals(); return g;
  }
  const HOUSE = ['#d9d3c5', '#cbb89a', '#a8624a', '#b98d6a', '#e4e1d8', '#9aa3a8', '#c9a27a', '#8f5642'], BLOCK = ['#cfc8ba', '#b7ab98', '#9b6a55', '#d8d6d0', '#a7adb2', '#c4b08e'], GLASS = ['#6f8fa6', '#5d7f86', '#8a9aa8', '#4f6478', '#9fb0b8'];
  const lots = { house: new Map(), block: new Map() };
  function put(kind, x, y, z, ry, w, h, d, color) {
    const k = Math.floor(x / 3200) * 1000 + Math.floor(z / 3200); let l = lots[kind].get(k); if (!l) lots[kind].set(k, l = []); l.push(x, y, z, ry, w, h, d, color);
    W.solid(x, z, w / 2, d / 2, ry, y - 3, y + h * (kind === 'house' ? 1.04 : 1.06), 'building');
  }
  function instances() {
    for (const kind of ['house', 'block']) {
      const geo = kind === 'house' ? houseGeo() : blockGeo();
      for (const l of lots[kind].values()) {
        const n = l.length / 8, m = new THREE.InstancedMesh(geo, W.matI, n);
        for (let i = 0; i < n; i++) {
          const o = i * 8; q.setFromEuler(e.set(0, l[o + 3], 0)); mtx.compose(p3.set(l[o], l[o + 1], l[o + 2]), q, s3.set(l[o + 4], l[o + 5], l[o + 6])); m.setMatrixAt(i, mtx);
          m.setColorAt(i, col.copy(CW.lin(l[o + 7])));
        }
        m.name = kind + ' ' + S.far.length; m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); W.scene.add(m); S.far.push(m);
      }
    }
  }
  // is there room to build here
  function free(x, z, r, road) {
    const h = T.at(x, z); if (h < 2 || CW.shore(x, z) < 45 || CW.waterAt(x, z, h) > h - 1.5 || T.roadDist(x, z) < (road || 9) + r * 0.5 || T.corridor(x, z) < 0.99) return -1;
    if (Math.abs(T.at(x + r, z) - h) + Math.abs(T.at(x, z + r) - h) > r * 0.45) return -1;
    for (const id of CW.FIELD_IDS) if (CW.padAt(CW.FIELDS[id], x, z) > 0.5) return -1;
    if (Math.hypot(x - L.port.x, z - L.port.z) < L.port.r + 120) return -1;
    return h;
  }
  function towns(batch) {
    const A = T.BLOCK_A, B = T.BLOCK_B, rnd = CW.rand(515);
    T.TOWN.forEach(({ t, ang }, ti) => {
      const cs = Math.cos(ang), sn = Math.sin(ang), n = Math.ceil(t.r * 1.15 / B);
      // from the street grid's own frame to the world (the shader bends it the same way)
      const at = (lx, lz) => { const x = lx - 14 * Math.sin(lz / 170), z = lz - 10 * Math.sin(lx / 210); return [t.x + x * cs - z * sn, t.z + x * sn + z * cs]; };
      const ry = -ang, city = t.id === 'city';
      for (let j = -n; j <= n; j++) for (let i = -Math.ceil(t.r * 1.15 / A); i <= Math.ceil(t.r * 1.15 / A); i++) {
        const mid = at((i + 0.5) * A, (j + 0.5) * B), d = Math.hypot(mid[0] - t.x, mid[1] - t.z), r = d + (rnd() - 0.5) * t.r * 0.3; if (r > t.r) continue;
        const park = H(i, j, 500 + ti) < 0.07; if (park) continue;
        const core = d < t.core, inner = city && d < t.r * 0.6;
        if (city && core) {
          // the middle: two plots a block, some of them towers
          for (let k = 0; k < 2; k++) {
            const w = at((i + 0.27 + 0.46 * k) * A, (j + 0.5) * B), h = free(w[0], w[1], 20); if (h < 0) continue;
            const tall = rnd() < 0.62 * (1 - d / t.core * 0.7);
            if (tall) tower(batch, w[0], h, w[1], ry, 60 + Math.pow(rnd(), 1.5) * (t.tall - 60) * (1 - 0.45 * d / t.core), rnd);
            else put('block', w[0], h, w[1], ry, 34 + rnd() * 6, 16 + rnd() * 26, 38 + rnd() * 10, BLOCK[rnd() * BLOCK.length | 0]);
          }
        } else if (inner || core) {
          for (let b = 0; b < 2; b++) for (let a = 0; a < 3; a++) {
            const w = at(i * A + 20 + a * 32, j * B + 18 + b * 32); if (rnd() < 0.12) continue; const h = free(w[0], w[1], 12); if (h < 0) continue;
            put('block', w[0], h, w[1], ry, 22 + rnd() * 8, city ? 9 + Math.pow(rnd(), 2) * 16 * (1.4 - d / t.r) : 6 + rnd() * 5, 16 + rnd() * 6, (city ? BLOCK : HOUSE)[rnd() * 6 | 0]);
          }
        } else {
          // houses with gardens along both streets of the block
          const dense = city ? 0.8 : 0.62;
          for (let b = 0; b < 2; b++) for (let a = 0; a < (city ? 4 : 5); a++) {
            if (rnd() > dense * (1 - smooth(0.7, 1.05, r / t.r) * 0.7)) continue;
            const w = at(i * A + 15 + a * (city ? 25 : 19) + rnd() * 4, j * B + (b ? B - 16 : 16) + (rnd() - 0.5) * 4), h = free(w[0], w[1], 8, 6); if (h < 0) continue;
            const long = rnd() < 0.7;
            put('house', w[0], h, w[1], ry + (long ? 0 : Math.PI / 2), 10 + rnd() * 5, 5.5 + rnd() * 2.5, 7 + rnd() * 2, HOUSE[rnd() * HOUSE.length | 0]);
          }
        }
      }
    });
    // farmhouses with their barns, one to a block of fields
    const BL = 1350;
    for (let cz = -16; cz < 17; cz++) for (let cx = -17; cx < 17; cx++) {
      const sx = (cx + 0.12 + 0.76 * T.tab[(((cz & 63) * 64 + (cx & 63)) * 4)] / 255) * BL, sz = (cz + 0.12 + 0.76 * T.tab[(((cz & 63) * 64 + (cx & 63)) * 4) + 1] / 255) * BL;
      let x = sx, z = sz; for (let i = 0; i < 4; i++) { x += sx - T.warpX(x, z); z += sz - T.warpZ(x, z); }
      if (CW.shore(x, z) < 150) continue; const h = free(x, z, 30, 25); if (h < 0 || h > 420) continue;
      const land = T.landAt(x, z, h, 0); if (land.farm < 0.6 || land.urban > 0.2) continue;
      const a = rnd() * CW.TAU, c = Math.cos(a), s = Math.sin(a), rel = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      const house = rel(0, 0); put('house', house[0], h, house[1], a, 14, 7, 8, HOUSE[rnd() * HOUSE.length | 0]);
      const barn = rel(26, 8), bh = free(barn[0], barn[1], 12, 8); if (bh >= 0) put('house', barn[0], bh, barn[1], a + Math.PI / 2, 24 + rnd() * 12, 6.5, 13, rnd() < 0.5 ? '#7c4436' : '#8d9296');
      const shed = rel(8, -24), sh = free(shed[0], shed[1], 10, 8); if (sh >= 0 && rnd() < 0.7) put('block', shed[0], sh, shed[1], a, 20, 4, 12, '#8b9089');
      if (rnd() < 0.5) { const q2 = rel(38, -10); const g = T.at(q2[0], q2[1]); batch.cyl(3, 3, 14, 10, q2[0], g + 6, q2[1], '#b9bcbc').cyl(0.2, 3.1, 2.4, 10, q2[0], g + 14, q2[1], '#8e9296'); W.solid(q2[0], q2[1], 3, 3, 0, g, g + 15, 'silo'); }
    }
  }
  // a tower of two or three steps, no two alike
  function tower(b, x, y, z, ry, h, rnd) {
    const w = 20 + rnd() * 14, d = 20 + rnd() * 14, glass = rnd() < 0.7, c = glass ? GLASS[rnd() * GLASS.length | 0] : BLOCK[rnd() * BLOCK.length | 0], m = glass ? 2 : 1, round = rnd() < 0.16;
    const steps = h > 100 ? 2 + (rnd() < 0.5 ? 1 : 0) : 1 + (rnd() < 0.5 ? 1 : 0);
    b.box(w + 12, 14, d + 10, x, y + 5, z, BLOCK[rnd() * BLOCK.length | 0], 1, ry);
    let y0 = y + 12, k = 1;
    for (let i = 0; i < steps; i++) {
      const part = (h - 12) * (steps === 1 ? 1 : i === 0 ? 0.62 : steps === 2 ? 0.38 : 0.23 - 0.02 * i);
      if (round) b.cyl(w * k * 0.55, w * k * 0.55, part, 16, x, y0 + part / 2, z, c, m, ry); else b.box(w * k, part, d * k, x, y0 + part / 2, z, c, m, ry);
      y0 += part; b.box(w * k * (round ? 0.7 : 1.02), 0.9, d * k * (round ? 0.7 : 1.02), x, y0, z, '#c9c8c4', 0, ry); k *= 0.72 + rnd() * 0.1;
    }
    b.box(w * k * 0.5, 4, d * k * 0.4, x, y0 + 2.4, z, '#8f9092', 0, ry);
    if (rnd() < 0.4) { const spire = 10 + rnd() * 18; b.cyl(0.15, 0.6, spire, 6, x, y0 + spire / 2 + 3, z, '#cfd2d4'); y0 += spire; }
    W.solid(x, z, w / 2, d / 2, ry, y, y0 + 4, 'building');
    if (h > 90) W.lamp(x, y0 + 5, z, '#ff2a1a', 1.6, 1);
  }

  // ================================================================ landmarks
  function bridge(b) {
    const B = L.bridge, ax = B.a[0], az = B.a[1], dx = B.b[0] - ax, dz = B.b[1] - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, ry = -Math.atan2(uz, ux), at = (t, v) => new V3(ax + dx * t - uz * v, 0, az + dz * t + ux * v);
    const deck = B.deck, n = 24;
    // the deck climbs from each shore to its height between the pylons
    const yAt = t => 8 + (deck - 8) * smooth(0, 0.24, t) * smooth(0, 0.24, 1 - t);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, p = at((t0 + t1) / 2, 0), y0 = yAt(t0), y1 = yAt(t1), pitch = Math.atan2(y1 - y0, len / n);
      b.box(len / n + 1, 3.6, B.w, p.x, (y0 + y1) / 2, p.z, '#8e9499', 0, ry, 0, pitch);
      b.box(len / n + 1, 0.4, B.w - 3, p.x, (y0 + y1) / 2 + 2, p.z, '#45474a', 0, ry, 0, pitch);
      for (const v of [-B.w / 2, B.w / 2]) { const r = at((t0 + t1) / 2, v); b.box(len / n + 1, 1.2, 0.6, r.x, (y0 + y1) / 2 + 2.5, r.z, '#d9dbdc', 0, ry, 0, pitch); }
      W.solid(p.x, p.z, len / n / 2, B.w / 2, ry, (y0 + y1) / 2 - 2, (y0 + y1) / 2 + 3, 'bridge');
      if (i % 3 === 1) b.box(6, y0 + 2, 10, p.x, (y0 - 2) / 2, p.z, '#b9bab6', 0, ry);
      const l = at(t0, B.w / 2 - 1), r = at(t0, -B.w / 2 + 1); W.lamp(l.x, y0 + 9, l.z, '#ffc26a', 1.3, 0); W.lamp(r.x, y0 + 9, r.z, '#ffc26a', 1.3, 0);
    }
    for (const t of [0.29, 0.71]) {
      const top = at(t, 0); top.y = B.pylon;
      for (const v of [-1, 1]) {
        const foot = at(t, v * (B.w / 2 + 12)); foot.y = -4; const mid = at(t, v * (B.w / 2 + 2)); mid.y = yAt(t); const high = at(t, v * 3); high.y = B.pylon;
        b.beam(foot, mid, 8, '#e3e2dc').beam(mid, high, 6.5, '#e3e2dc'); W.solid(mid.x, mid.z, 7, 7, 0, 0, B.pylon, 'bridge');
      }
      const c0 = at(t, -B.w / 2 - 6), c1 = at(t, B.w / 2 + 6); c0.y = c1.y = yAt(t) - 5; b.beam(c0, c1, 5, '#dedcd4');
      for (let k = 1; k <= 7; k++) for (const s of [-1, 1]) for (const v of [-1, 1]) {
        const tt = t + s * k * 0.029, deckP = at(tt, v * (B.w / 2 - 0.5)); deckP.y = yAt(tt) + 2; const head = at(t, v * 3); head.y = B.pylon - 6 - (7 - k) * 9; b.beam(head, deckP, 0.8, '#dfe2e4');
      }
      W.lamp(top.x, B.pylon + 4, top.z, '#ff2a1a', 2.2, 1);
    }
  }
  function port(b, wake) {
    const P = L.port, rnd = CW.rand(88), CONT = ['#a4402f', '#2f5f8a', '#3d7a4a', '#c48a2a', '#d8d8d4', '#7a7f86', '#8c3b4f'];
    const shoreX = z => { let x = P.x; while (CW.shore(x, z) > 0 && x > P.x - 2500) x -= 10; return x; };
    for (let i = 0; i < 4; i++) {
      const z = P.z - 420 + i * 260, x = shoreX(z) + 45, y = Math.max(2.5, T.at(x, z));
      // a ship-to-shore crane: two portal legs, a boom out over the water
      for (const dz of [-14, 14]) for (const dx of [-10, 12]) b.box(2.4, 46, 2.4, x + dx, y + 23, z + dz, '#b8452f');
      for (const dz of [-14, 14]) { b.box(26, 3, 2.6, x + 1, y + 46, z + dz, '#b8452f'); b.beam(new V3(x + 12, y + 70, z + dz * 0.3), new V3(x - 62, y + 48, z + dz * 0.3), 1.2, '#d9d5cc'); b.beam(new V3(x + 12, y + 48, z + dz * 0.6), new V3(x + 12, y + 70, z + dz * 0.3), 2, '#b8452f'); }
      b.box(90, 3.4, 6, x - 22, y + 47, z, '#cfc9bd').box(10, 6, 9, x + 14, y + 51, z, '#e2e0da', 1);
      W.solid(x, z, 16, 16, 0, y, y + 72, 'crane'); W.lamp(x + 12, y + 72, z, '#ff2a1a', 1.8, 1); W.lamp(x - 30, y + 44, z, '#ffe2ae', 2.4, 0);
    }
    for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) {
      const z = P.z - 440 + j * 68, x = shoreX(z) + 95 + i * 52; if (CW.shore(x, z) < 40 || rnd() < 0.2) continue; const y = Math.max(2, T.at(x, z));
      const rows = 1 + (rnd() * 3 | 0);
      for (let r = 0; r < 4; r++) { const tall = Math.max(1, rows - (rnd() * 2 | 0)); for (let k = 0; k < tall; k++) b.box(12.2, 2.55, 2.5, x, y + 1.3 + k * 2.6, z + r * 2.9 - 4.4, CONT[rnd() * CONT.length | 0]); }
    }
    for (let i = 0; i < 40; i++) { const z = P.z - 400 + rnd() * 800, x = shoreX(z) + 640 + rnd() * 260, y = T.at(x, z); if (CW.shore(x, z) < 50) continue; b.box(30 + rnd() * 50, 9 + rnd() * 6, 18 + rnd() * 20, x, y + 4, z, rnd() < 0.5 ? '#b7bbbd' : '#c9b9a0', 1); }
    for (const [x, z, hx, hz] of [[P.x - 100, P.z, 700, 700]]) W.lamp(x, 30, z, '#ffe2ae', 3, 0);
    // quay wall
    for (let z = P.z - 480; z < P.z + 500; z += 40) { const x = shoreX(z); b.box(26, 7, 42, x + 14, 0.6, z, '#8d8b84'); }
    // breakwater out into the bay
    for (let t = 0; t <= 1; t += 1 / 40) { const z = P.z + 560 + t * 120, x = shoreX(P.z + 560) + 20 - t * 650; b.box(20, 5.5, 14, x, 0.4, z, t % 0.05 < 0.025 ? '#6f6c66' : '#7b776f', 0, 0.18); }
    ship(b, wake, shoreX(P.z - 250) - 26, P.z - 250, 0.06, 190, rnd, false); ship(b, wake, shoreX(P.z + 210) - 24, P.z + 210, -0.05, 150, rnd, false);
    ship(b, wake, -4300, 17500, 1.35, 210, rnd, true); ship(b, wake, -9800, 20800, -2.2, 160, rnd, true); ship(b, wake, -24000, -3000, 0.3, 230, rnd, true);
    ship(b, wake, 6000, 20200, 1.7, 120, rnd, true); ship(b, wake, -4600, 11200, 0.9, 60, rnd, true);
  }
  // a ship heading along (sin h, -cos h): hull, superstructure aft, deck cargo; under way it leaves a wake
  function ship(b, wake, x, z, h, len, rnd, moving) {
    const s = Math.sin(h), c = -Math.cos(h), ry = -h + Math.PI / 2, w = len * 0.15, at = (u, v) => [x + s * u - c * v, z + c * u + s * v];
    let p = at(-len * 0.08, 0); b.box(len * 0.76, 9, w, p[0], 2.5, p[1], '#38404a', 0, ry).box(len * 0.76, 1.4, w + 0.3, p[0], 0, p[1], '#7d2f27', 0, ry);
    p = at(len * 0.39, 0); b.add(new THREE.CylinderGeometry(0.4, w / 2, len * 0.18, 4).scale(1, 1, 9 / w), p[0], 2.5, p[1], '#38404a', 0, -h, -Math.PI / 2);
    p = at(-len * 0.34, 0); b.box(len * 0.11, 16, w * 0.8, p[0], 15, p[1], '#e6e4de', 1, ry).box(len * 0.05, 6, w * 0.3, p[0], 26, p[1], '#c4542f', 0, ry);
    for (let u = -len * 0.24; u < len * 0.24; u += 14) for (let v = -1; v <= 1; v++) { p = at(u, v * w * 0.28); b.box(12, 2.6 * (1 + (rnd() * 3 | 0)), w * 0.24, p[0], 9, p[1], ['#a4402f', '#2f5f8a', '#c48a2a', '#d8d8d4'][rnd() * 4 | 0], 0, ry); }
    W.solid(x, z, len / 2, w / 2, ry, -2, 28, 'ship'); W.lamp(x, 30, z, '#ffffff', 1.4, 0);
    if (moving) {
      const n = 14, L2 = len * 5;
      for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
        const t0 = i / n, t1 = (i + 1) / n, q4 = (t, inner) => { const half = w * 0.45 + t * L2 * 0.16, a = at(-len * 0.45 - t * L2, side * (half - (inner ? w * 0.1 + t * L2 * 0.025 : 0))); wake.pos.push(a[0], 0.55, a[1]); wake.a.push((1 - t) * (1 - t) * (inner ? 0.06 : 0.6)); };
        q4(t0, false); q4(t1, false); q4(t0, true); q4(t0, true); q4(t1, false); q4(t1, true);
        const q5 = (t, edge) => { const a = at(-len * 0.45 - t * L2 * 0.7, side * edge * w * (0.3 + t * 0.9)); wake.pos.push(a[0], 0.6, a[1]); wake.a.push(edge ? 0.1 : (1 - t) * 0.75); };
        q5(t0, 0); q5(t1, 0); q5(t0, 1); q5(t0, 1); q5(t1, 0); q5(t1, 1);
      }
    }
  }
  function wakeMesh(w) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(w.pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(w.a, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: W.shared(),
      vertexShader: 'attribute float aA; varying float vA; varying vec3 vW; void main(){ vA = aA; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying float vA; varying vec3 vW; ${W.GLSL.atmo}
        ${W.GLSL.over}
        uniform vec3 uAmb;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ vec2 q = vW.xz / 3.0, i = floor(q), f = fract(q); float n = mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y);
          vec3 c = vec3(0.75, 0.8, 0.82) * (uAmb + uSunCol * max(uSunDir.y, 0.0) * 0.8);
          gl_FragColor = vec4(cwCloudOver(cwHaze(c, cameraPosition, vW), distance(cameraPosition, vW)), vA * (0.35 + n)); }` });
    const o = new THREE.Mesh(g, m); o.name = 'wakes'; o.renderOrder = 910; W.scene.add(o);
  }
  function landmarks(b) {
    for (const l of L.lighthouses) {
      const y = Math.max(1, T.at(l.x, l.z));
      b.cyl(3.6, 5, l.h, 14, l.x, y + l.h / 2, l.z, '#eeeae0', 1).cyl(4.6, 4.6, 0.8, 14, l.x, y + l.h, l.z, '#2b2e31').cyl(2.6, 2.6, 3.4, 12, l.x, y + l.h + 2, l.z, '#8fb4c4', 4).cyl(0.2, 3.2, 2.4, 12, l.x, y + l.h + 4.8, l.z, '#a8362a');
      b.box(10, 5, 7, l.x + 9, y + 1.8, l.z, '#e9e5da', 1);
      W.lamp(l.x, y + l.h + 2, l.z, '#ffffff', 5, 3, 0.2); W.solid(l.x, l.z, 5, 5, 0, y, y + l.h + 6, 'lighthouse');
    }
    // things to steer by at Alder Green: the church spire, the silo and the water tower
    const t = L.towns[1], at = (dx, dz) => { const x = t.x + dx, z = t.z + dz; return [x, T.at(x, z), z]; };
    let [x, y, z] = at(10, -20);
    b.box(9, 24, 9, x, y + 11, z, '#a89c86', 1).cyl(0.2, 5.6, 26, 4, x, y + 36, z, '#4b5054', 0, Math.PI / 4).box(28, 11, 14, x + 17, y + 5, z, '#a89c86', 1).add(new THREE.CylinderGeometry(8.4, 8.4, 28.6, 3), x + 17, y + 14.6, z, '#5a3a30', 0, 0, -Math.PI / 2, Math.PI / 2);
    W.solid(x, z, 6, 6, 0, y, y + 49, 'church');
    [x, y, z] = at(180, 140);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) b.box(0.8, 30, 0.8, x + dx, y + 14, z + dz, '#8d9499');
    b.cyl(7, 7, 9, 18, x, y + 32, z, '#dfe3e2').cyl(0.3, 7.2, 3, 18, x, y + 38, z, '#9aa6ab'); W.solid(x, z, 7, 7, 0, y, y + 40, 'water tower');
    [x, y, z] = at(-260, 110);
    for (let k = 0; k < 3; k++) b.cyl(5, 5, 26, 16, x + k * 11, y + 12, z, '#c3c5c2').cyl(0.3, 5.1, 3.4, 16, x + k * 11, y + 26.6, z, '#8f959a');
    b.box(6, 34, 6, x + 38, y + 16, z, '#b2b4b0'); W.solid(x + 16, z, 24, 6, 0, y, y + 34, 'silo');
    // radio masts on the south down
    for (const [mx, mz, mh] of [[17000, 3200, 120], [17150, 3380, 90]]) {
      const g = T.at(mx, mz);
      for (let k = 0; k < mh; k += 12) b.box(1.3, 12, 1.3, mx, g + k + 6, mz, (k / 12) % 2 ? '#e8e6e0' : '#c4432c');
      W.solid(mx, mz, 2, 2, 0, g, g + mh, 'mast'); W.lamp(mx, g + mh + 1, mz, '#ff2a1a', 2, 1);
    }
  }
  function streetLamps() {
    const A = T.BLOCK_A, B = T.BLOCK_B, rnd = CW.rand(321);
    T.TOWN.forEach(({ t, ang }) => {
      const cs = Math.cos(ang), sn = Math.sin(ang);
      for (let j = -Math.ceil(t.r / B); j <= t.r / B; j++) for (let i = -Math.ceil(t.r / A); i <= t.r / A; i++) for (let k = 0; k < 4; k++) {
        const lx = i * A + (k < 2 ? k * A / 2 : 0), lz = j * B + (k < 2 ? 0 : (k - 1) * B / 3), x0 = lx - 14 * Math.sin(lz / 170), z0 = lz - 10 * Math.sin(lx / 210), x = t.x + x0 * cs - z0 * sn, z = t.z + x0 * sn + z0 * cs;
        if (Math.hypot(x - t.x, z - t.z) > t.r * 0.95 || rnd() < 0.45) continue; const h = T.at(x, z); if (h < 2 || CW.shore(x, z) < 30 || T.corridor(x, z) < 0.99) continue;
        W.lamp(x, h + 7, z, rnd() < 0.72 ? '#ffaa45' : '#fff0d8', 0.8 + rnd() * 0.5, 0);
      }
    });
    for (const r of L.roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], c = r.pts[i], len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (r.w < 14) continue; for (let d = 0; d < len; d += 70) { const x = a[0] + (c[0] - a[0]) * d / len, z = a[1] + (c[1] - a[1]) * d / len, h = T.at(x, z); if (h > 2 && CW.shore(x, z) > 30) W.lamp(x, h + 9, z, '#ffb050', 0.8, 0); } }
  }

  // ================================================================
  S.far = [];
  S.build = function () {
    treeKinds();
    const b = W.Batch(), wake = { pos: [], a: [] };
    towns(b); instances();
    bridge(b); port(b, wake); landmarks(b); streetLamps();
    const o = b.mesh(W.mat); o.name = 'landmarks'; o.castShadow = false; W.scene.add(o); wakeMesh(wake);
  };
  // grow everything round a place at once (loading)
  S.prime = function (pos) { if (!kinds.length) return; lastSig = -1; const c = W.readyCam; stream(c, 1e9); };
  S.update = function (dt, cam) {
    stream(cam, 3);
    // houses a long way off are only the streets the ground paints
    for (let i = 0; i < S.far.length; i++) { const m = S.far[i], c = m.boundingSphere.center; m.visible = Math.hypot(c.x - cam.position.x, c.z - cam.position.z) < 9000; }
  };
})();
