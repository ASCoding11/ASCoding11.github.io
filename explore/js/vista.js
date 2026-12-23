/*
 * Explore: what a place needs when you can see a long way from it, or into its water (see explore/ in README.md): the city
 * and the river beyond the edge of the survey, a true mirror in still water, carved and painted lettering, flags in the
 * wind, and fountains. A place asks for these in its place.js (far, mirror) or its landmarks.js (T.labels, T.flags,
 * T.jets), and its page loads this file before world.js. Places that don't, don't load it.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, D = G.document;

  EX.Vista = function (W, P) {
    const T = G.THREE, V = this, S = EX.surf, U = S.U, Q = W.quality, R = W.renderer; let F = null, H = null;

    /* ---------- the land beyond the edge ---------- */
    // far.json (made by far.py): the ground every 50 m, buildings, trees and open water; far.webp: streets and paving from above
    V.load = async (dir, v) => {
      if (P.art && P.art.ready) await P.art.ready;      // pictures that come from a file
      if (!P.far) return null; const img = fetch(dir + 'far.webp' + v).then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' })); F = V.far = await (await fetch(dir + 'far.json' + v)).json();
      const [nx, ny] = F.grid; H = new Float32Array(nx * ny); for (let j = 0, k = 0; j < ny; j++) { let h = 0; for (let i = 0; i < nx; i++, k++) { h += F.ground[k]; H[k] = h / 10; } }
      const t = new T.Texture(await img); t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
      const [x0, x1, y0, y1] = F.box; S.farwood = !!P.woods; S.farland = { uFarMap: { value: t }, uFarBox: { value: new T.Vector4(x0, -y1, 1 / (x1 - x0), 1 / (y1 - y0)) } }; return F;
    };
    V.height = (x, y) => { const [nx, ny, s] = F.grid; let i = (x - F.box[0]) / s, j = (F.box[3] - y) / s; i = Math.max(0, Math.min(nx - 1.001, i)); j = Math.max(0, Math.min(ny - 1.001, j)); const a = i | 0, b = j | 0, u = i - a, v = j - b, o = b * nx + a; return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + nx] * (1 - u) + H[o + nx + 1] * u) * v; };
    // rings round the survey, each further out than the last
    V.land = (mat, box) => {
      const [X0, X1, Y0, Y1] = box, n = Q > 0 ? 90 : 60, per = [], pos = [], nr = [], ix = [], ring = [0, 10, 24, 42, 66, 96, 132, 176, 228, 290, 362, 446, 544, 658, 790, 942, 1116, 1316, 1544, 1804, 2100, 2440, 3100], cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, end = Math.max(X0 - F.box[0], F.box[1] - X1, Y0 - F.box[2], F.box[3] - Y1); while (ring[ring.length - 1] < end * 0.9) ring.push(ring[ring.length - 1] * 1.17);
      for (let i = 0; i < n; i++) per.push([X0 + (X1 - X0) * i / n, Y1]); for (let i = 0; i < n; i++) per.push([X1, Y1 - (Y1 - Y0) * i / n]); for (let i = 0; i < n; i++) per.push([X1 - (X1 - X0) * i / n, Y0]); for (let i = 0; i < n; i++) per.push([X0, Y0 + (Y1 - Y0) * i / n]);
      ring.forEach((d, r) => per.forEach(p => { const dx = p[0] - cx, dy = p[1] - cy, f = 1 + d / Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx * f, y = cy + dy * f, t = Math.min(1, d / 42); pos.push(x, W.ground(p[0], p[1]) * (1 - t) + V.height(x, y) * t - (r ? 0 : 0.02), -y); nr.push(0, 1, 0); }));
      const m = per.length; for (let r = 0; r < ring.length - 1; r++) for (let i = 0; i < m; i++) { const a = r * m + i, b = r * m + (i + 1) % m, c = a + m, d = b + m; ix.push(a, b, c, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setIndex(ix); g.computeVertexNormals(); const e = new T.Mesh(g, mat); e.matrixAutoUpdate = false; e.frustumCulled = false; W.scene.add(e);
    };

    /* ---------- a mirror for still water ---------- */
    // Once a frame the place is drawn again from under the water, into a smaller picture that the water then looks up. There
    // is one mirror, so it stands at the level of whichever big sheet of water is nearest; the others are off by a hand's width.
    const pools = V.pools = []; let rt = null, on = false;
    V.mirror = { uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uMirOn: { value: 0 }, uMirP: { value: new T.Vector4() } };
    V.pool = (ring, y) => { if (!P.mirror || Q < 1) return; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; ring.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); pools.push({ y, a, b, c, d, box: new T.Box3(new T.Vector3(a, y - 0.1, -d), new T.Vector3(b, y + 0.1, -c)) }); };
    V.size = (w, h) => { V.h = h; if (!pools.length) return; if (rt) { rt.dispose(); } const k = Q > 1 ? 0.6 : 0.4; rt = new T.WebGLRenderTarget(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(h * k)), { type: T.HalfFloatType, samples: Q > 1 ? 4 : 0, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); };
    const mc = new T.PerspectiveCamera(), fr = new T.Frustum(), pm = new T.Matrix4(), pl = new T.Plane(), cp = new T.Vector4(), q = new T.Vector4(), v = new T.Vector3(), look = new T.Vector3(), N = new T.Vector3(0, 1, 0);
    V.reflect = (cam, hide) => {
      on = false; V.mirror.uMirOn.value = 0; V.mirror.uMirP.value.z = 2 * Math.tan(cam.fov * Math.PI / 360) / (V.h || 720); if (!rt) return; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      let best = null, bd = 1e9; const e = cam.position; pools.forEach(p => { if (e.y < p.y + 0.05 || !fr.intersectsBox(p.box)) return; const d = Math.hypot(Math.max(p.a - e.x, 0, e.x - p.b), Math.max(p.c + e.z, 0, -e.z - p.d)); if (d < bd) { bd = d; best = p; } }); if (!best || bd > 1500) return;
      const y = best.y; v.set(0, 0, -1).transformDirection(cam.matrixWorld); look.copy(e).add(v); mc.position.set(e.x, 2 * y - e.y, e.z); mc.up.set(0, 1, 0).transformDirection(cam.matrixWorld); mc.up.y *= -1; mc.up.negate(); mc.lookAt(look.x, 2 * y - look.y, look.z);
      mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix); mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
      V.mirror.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      // cut off everything under the water: the near side of the view is tilted until it lies along the surface
      pl.setFromNormalAndCoplanarPoint(N, v.set(0, y - 0.03, 0)).applyMatrix4(mc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const m = mc.projectionMatrix.elements; q.set((Math.sign(cp.x) + m[8]) / m[0], (Math.sign(cp.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cp.multiplyScalar(2 / cp.dot(q)); m[2] = cp.x; m[6] = cp.y; m[10] = cp.z + 1; m[14] = cp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
      const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); V.mirror.uMir.value = null; R.setRenderTarget(rt); R.clear(); R.render(W.scene, mc); R.setRenderTarget(null); hide.forEach((o, i) => { o.visible = was[i]; });
      on = true; V.mirror.uMir.value = rt.texture; V.mirror.uMirOn.value = 1; V.mirror.uMirP.value.set(1 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect), 1 / (2 * Math.tan(cam.fov * Math.PI / 360)), V.mirror.uMirP.value.z, 0);
    };

    /* ---------- lettering ---------- */
    // each: { t: lines, at: [x, y, z] in the world, r, u: which way is right and up, w, h: metres, px: dots to a metre, size: letter height, col, font, gap: space between letters, lead, align, just }
    V.labels = list => {
      if (!list || !list.length) return; const SZ = Q > 1 ? 4096 : 2048, kq = Q > 1 ? 1 : 0.5, c = D.createElement('canvas'); c.width = c.height = SZ; const g = c.getContext('2d'); let x = 0, y = 0, row = 0; const pos = [], nr = [], uv = [], ix = [], sh = []; list = list.slice().sort((a, b) => b.h * b.px - a.h * a.px);
      const seen = {}; list.forEach(o => {
        const w = Math.ceil(o.w * o.px * kq), h = Math.ceil(o.h * o.px * kq), id = o.art && !o.t.length ? o.art + w + '_' + h : 0; let sx = x, sy = y; if (id && seen[id]) [sx, sy] = seen[id]; else { if (x + w + 2 > SZ) { x = 0; y += row + 2; row = 0; } if (y + h > SZ) return; row = Math.max(row, h); sx = x; sy = y; if (id) seen[id] = [x, y];
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const k = o.px * kq; g.scale(k, k); const s = o.size || o.h * 0.7, lead = o.lead || s * 1.5, n = o.t.length, f = 100; g.fillStyle = o.col || '#2a2724'; g.textBaseline = 'alphabetic'; g.scale(s / f, s / f); g.font = (o.font || '500 100px Cinzel, "Trajan Pro", Optima, Georgia, serif'); if ('letterSpacing' in g) g.letterSpacing = (o.gap || 0) * f + 'px';
        const W0 = o.w * f / s, y0 = (o.h - lead * (n - 1)) / 2 * f / s + f * 0.35; if (o.art && P.art) P.art[o.art](g, W0, o.h * f / s); o.t.forEach((t, i) => { const yy = y0 + i * lead * f / s, tw = g.measureText(t).width, a = o.align || 'center', max = W0 * 0.985, sq = tw > max ? max / tw : 1; g.save(); g.translate(a === 'left' ? W0 * 0.007 : (W0 - tw * sq) / 2, yy); g.scale(sq, 1); g.fillText(t, 0, 0); g.restore(); }); g.restore(); x += w + 2; }
        const O = o.at, r = o.r, u = o.u, m = pos.length / 3, nx = r[1] * u[2] - r[2] * u[1], ny = r[2] * u[0] - r[0] * u[2], nz = r[0] * u[1] - r[1] * u[0]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(e => { const a = e[0] * o.w / 2, b = e[1] * o.h / 2; pos.push(O[0] + r[0] * a + u[0] * b, O[1] + r[1] * a + u[1] * b, O[2] + r[2] * a + u[2] * b); nr.push(nx, ny, nz); sh.push(...(o.dim ? [].concat(o.dim, o.dim, o.dim).slice(0, 3) : [1, 1, 1])); uv.push((sx + ((e[0] > 0) !== !!o.mir ? w : 0)) / SZ, (sy + (e[1] > 0 ? 0 : h)) / SZ); }); ix.push(m, m + 1, m + 2, m, m + 2, m + 3);
      });
      const t = new T.CanvasTexture(c); t.flipY = false; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(Q > 1 ? 8 : 4, R.capabilities.getMaxAnisotropy()); R.initTexture(t); c.width = c.height = 1;
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); b.setIndex(ix); const dim = sh.some(v => v !== 1); if (dim) b.setAttribute('color', new T.Float32BufferAttribute(sh, 3));      // dim: how much light reaches it, in a room whose light is worked out beforehand
      const m = new T.Mesh(b, S.patch(new T.MeshStandardMaterial({ map: t, vertexColors: dim, roughness: 0.7, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), { key: 'label', spec: 0.3 })); m.renderOrder = 5; m.matrixAutoUpdate = false; m.frustumCulled = false; W.scene.add(m);
    };

    /* ---------- flags ---------- */
    // each [x, y, height of the top of the cloth above sea level, how long the cloth is]
    V.flags = list => {
      if (!list || !list.length) return; const c = D.createElement('canvas'); c.width = 570; c.height = 300; const g = c.getContext('2d'), s = 300 / 13; for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fbfaf6' : '#b0323f'; g.fillRect(0, i * s, 570, s + 1); } g.fillStyle = '#39406b'; g.fillRect(0, 0, 228, 7 * s); g.fillStyle = '#fbfaf6';
      for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { const x = 228 * ((r % 2 ? 2 : 1) + k * 2) / 12, y = 7 * s * (r + 1) / 10; g.beginPath(); for (let n = 0; n < 10; n++) { const a = -Math.PI / 2 + n * Math.PI / 5, l = n % 2 ? 3.6 : 9.2; g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } g.fill(); }
      const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; const p = new T.PlaneGeometry(1, 1, 16, 5), n = list.length, a = new Float32Array(n * 4); p.translate(0.5, -0.5, 0); { const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); } list.forEach((f, i) => a.set([f[0], f[2], -f[1], f[3]], i * 4));
      const b = new T.InstancedBufferGeometry(); b.index = p.index; ['position', 'normal', 'uv'].forEach(k => b.setAttribute(k, p.attributes[k])); b.setAttribute('iF', new T.InstancedBufferAttribute(a, 4)); b.instanceCount = n;
      const m = S.patch(new T.MeshStandardMaterial({ map: t, color: 0x8c8c8c, roughness: 0.75, metalness: 0, side: T.DoubleSide }), { key: 'flag', crown: 0.16, worldN: 'fN',
        vert: ['attribute vec4 iF; vec3 fN;\n', 'float ph = dot(iF.xz, vec2(0.37, 0.21)), gu = texture2D(uNoise, vec2(uTime * 0.011 + ph * 0.02, ph * 0.013)).r, sag = mix(0.55, 0.12, gu), an = 0.9 + 0.5 * texture2D(uNoise, vec2(uTime * 0.004, 0.3)).g, u0 = position.x; vec2 wd = vec2(cos(an), sin(an)); float wv = u0 * (6.5 + gu * 2.0) - uTime * (3.2 + gu * 2.4) + ph * 7.0 - position.y * 0.9, am = 0.095 * u0 * (0.6 + gu); vec3 o3 = vec3(wd.x, -sag * u0, wd.y) * u0 * (1.0 - 0.16 * sag) + vec3(-wd.y, 0.0, wd.x) * sin(wv) * am + vec3(0.0, position.y * 0.55, 0.0) + vec3(wd.x, 0.0, wd.y) * (-position.y - 0.5) * 0.10 * u0; transformed = iF.xyz + o3 * iF.w; float dz = cos(wv) * am * 6.5; fN = normalize(vec3(-wd.y, 0.0, wd.x) - vec3(wd.x, 0.0, wd.y) * dz);\n'],
        normal: 'normal = normalize((viewMatrix * vec4(gWN, 0.0)).xyz) * (gl_FrontFacing ? 1.0 : -1.0);' });
      const e = new T.Mesh(b, m); e.frustumCulled = false; e.matrixAutoUpdate = false; W.scene.add(e);
    };

    /* ---------- fountains ---------- */
    // each [x, y, height of the nozzle, how high it throws, and how far east and north the water lands]; a throw below 0 is a fall of that many metres, from a lip
    V.jets = list => {
      if (!list || !list.length) return; const per = Q > 1 ? 90 : Q > 0 ? 54 : 26, n = list.length * per, A = new Float32Array(n * 4), B = new Float32Array(n * 4), rn = EX.kit.RNG(3); let k = 0;
      list.forEach(j => { for (let i = 0; i < per; i++, k++) { const w = 0.045 + 0.02 * Math.abs(j[3]); const sp = j[3] < 0 ? 0.7 : 0.06; A.set([j[0] + (rn() - 0.5) * sp, j[2], -j[1] + (rn() - 0.5) * sp, (i + rn() * 0.7) / per], k * 4); B.set([j[4] + (rn() - 0.5) * w * 9, -(j[5] + (rn() - 0.5) * w * 9), j[3] * (0.86 + rn() * 0.18), rn()], k * 4); } });
      const p = new T.PlaneGeometry(1, 1), b = new T.InstancedBufferGeometry(); b.index = p.index; ['position', 'normal', 'uv'].forEach(q => b.setAttribute(q, p.attributes[q])); b.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); b.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); b.instanceCount = n;
      const m = S.patch(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, side: T.DoubleSide }), { key: 'jet', crown: 0.9, spec: 0.3, worldN: 'vec3(0.0, 1.0, 0.0)',
        vert: ['attribute vec4 iA; attribute vec4 iB; varying vec3 vJ;\n', 'float fl = step(iB.z, 0.0), T0 = (2.0 - fl) * sqrt(2.0 * abs(iB.z) / 9.8), t = fract(iA.w + uTime / T0), tt = t * T0, vy = (1.0 - fl) * sqrt(2.0 * 9.8 * abs(iB.z)); vec3 c = iA.xyz + vec3(iB.x * t, vy * tt - 4.9 * tt * tt, iB.y * t), ve = vec3(iB.x / T0, vy - 9.8 * tt, iB.y / T0), e = normalize(cameraPosition - c), ax = normalize(ve + vec3(0.0, 0.001, 0.0)), sd = normalize(cross(ax, e)); float sz = (0.02 + 0.055 * t) * (0.7 + 0.6 * iB.w), ln = 0.10 + 0.045 * length(ve); transformed = c + sd * position.x * sz * 2.0 + ax * position.y * ln * 2.0; vJ = vec3(uv, 1.0 - 0.6 * t);\n'],
        frag: ['varying vec3 vJ;', 'vec2 jq = vJ.xy * 2.0 - 1.0; float ja = exp(-dot(jq, jq) * 3.2) * vJ.z; if (ja < 0.02) discard; diffuseColor = vec4(vec3(0.50, 0.55, 0.6), ja * 0.5);'] });
      const e = new T.Mesh(b, m); e.frustumCulled = false; e.matrixAutoUpdate = false; e.renderOrder = 8; W.scene.add(e); V.spray = e;
    };
    V.dispose = () => { if (rt) rt.dispose(); };
  };
})(window);
