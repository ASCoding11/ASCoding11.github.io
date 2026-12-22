/*
 * The world of Bed Battles as you see it: sky, cloud sea, far islands, grass and vines on the blocks, beds, stalls, forges.
 * Drawing only; what is solid is decided by the `world` array in index.html, never from here.
 *   const I = BBIsles({ THREE, MK, PAL, TEAMS, SL, hi, env, scene, renderer, sun, atlas, GY, B, get, WX, WZ, gemPix })
 *                                   gemPix: the moonstone as 16 rows of 16 pixels (tones '0'-'4', '.' empty), as in the HUD
 *   I.blockMat                      material of the blocks: soft bevels on open edges, sun shadow, patches of warmer grass
 *   I.EDGE(...)                     see buildChunk(): which sides of a face are open edges
 *   I.detail(x0, x1, z0, z1)        a mesh of grass, flowers, vines, leaf tufts, crystal shards and hanging rock for a chunk (or null)
 *   I.bed(t), I.stall(t), I.forge(gn), I.banner(t)   groups, already in place
 *   I.coins                         geometry and material of a copper ingot, a silver ingot and a moonstone (pixel-art voxels;
 *                                   origin at the middle of the bottom): what drops out of a forge
 *   I.ember, I.seed, I.arrow        geometry of thrown things (I.mat, or I.glow for the ember)
 *   I.relight()                     something solid changed: draw the sun's shadows again (they are still, so they cost nothing between)
 *   I.tick(t, camera)               every frame: sky follows the camera, clouds drift, grass sways, forges turn
 */
(function () {
  'use strict';
  window.BBIsles = function (X) {
    const { THREE, MK, PAL, TEAMS, SL, hi, env, scene, renderer, sun, atlas, GY, B, get, WX, WZ, gemPix } = X;
    const PI = Math.PI, TAU = PI * 2, { lerp, clamp } = MK, CX = WX / 2, CZ = WZ / 2, CREAM = '#fff4e2', WOOD = '#a06a42', WOODD = '#74472e', INK = '#241d42';
    const rgb = (h) => new THREE.Color(h), P = (g, c, o) => MK.paint(g, c, o || { r: 0.85 }), ball = (rx, ry, rz, s) => MK.ball(rx, ry, rz, s || (hi ? 12 : 8)), noUv = (g) => { g.deleteAttribute('uv'); return g; };
    const turn = (p, s, o) => MK.turn(p[0][1] > p[p.length - 1][1] ? p.slice().reverse() : p, s, o);   // outlines may be written from the top down
    const U = { uT: { value: 0 }, uSun: { value: new THREE.Vector3(-0.6, 0.55, -0.45).normalize() } };
    const mat = MK.mat({ low: !hi, rim: 0.25, rimColor: '#ffd9c4', env: 0.4, more: env && hi ? { envMap: env } : null });
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    const solid = (m, get) => { m.castShadow = hi; m.receiveShadow = hi; return m; };

    // =====================================================================
    //  Light
    // =====================================================================
    if (hi) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
      sun.castShadow = true; sun.target.position.set(CX, GY - 2, CZ); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, 110); scene.add(sun.target);
      const c = sun.shadow.camera; c.left = -66; c.right = 66; c.top = 56; c.bottom = -52; c.near = 20; c.far = 210; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;
    }
    let stale = false, lastSun = -9; const relight = () => { stale = hi; };

    // =====================================================================
    //  Sky, clouds, far islands
    // =====================================================================
    const noise = (() => {   // soft noise that repeats, in one small picture: four sizes in the four channels
      const N = 128, D = new Uint8Array(N * N * 4), R = MK.rand(41), grid = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = R(); return (x, y) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (p, r) => g[(r % n) * n + p % n]; return lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t); }; };
      const a = grid(4), b = grid(8), c = grid(16), d = grid(32), e = grid(64);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, f = 0.5 * a(x, y) + 0.25 * b(x, y) + 0.13 * c(x, y) + 0.08 * d(x, y) + 0.04 * e(x, y); D[i] = f * 255; D[i + 1] = (0.55 * b(x, y) + 0.27 * c(x, y) + 0.18 * d(x, y)) * 255; D[i + 2] = c(x, y) * 255; D[i + 3] = (0.6 * d(x, y) + 0.4 * e(x, y)) * 255; }
      const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
    })();
    const C3 = (h) => { const c = rgb(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
    const HAZE = '#e2a79c';   // what far things fade into, and the sky where it meets the clouds
    scene.fog.color.set(HAZE); scene.fog.near = 55; scene.fog.far = 210;
    const skyMat = (vertexShader) => new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT, tN: { value: noise } }, vertexShader,
      fragmentShader: `varying vec3 vD; uniform float uT; uniform sampler2D tN;
        float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main(){ vec3 d = normalize(vD); float h = d.y; vec3 S = normalize(vec3(-0.6, 0.13, -0.45)), M = normalize(vec3(0.52, 0.5, 0.69));
          vec3 c = mix(${C3(HAZE)}, ${C3('#f6a987')}, smoothstep(-0.02, 0.07, h)); c = mix(c, ${C3('#c77f9f')}, smoothstep(0.05, 0.24, h)); c = mix(c, ${C3('#7a5aa8')}, smoothstep(0.18, 0.46, h)); c = mix(c, ${C3('#383279')}, smoothstep(0.4, 0.78, h)); c = mix(c, ${C3('#20204f')}, smoothstep(0.7, 1.0, h));
          float s = max(dot(d, S), 0.0); c += ${C3('#ffb36b')} * (pow(s, 5.0) * 0.3 + pow(s, 40.0) * 0.35) * smoothstep(-0.06, 0.05, h); c = mix(c, vec3(1.0, 0.93, 0.74), smoothstep(0.9985, 0.9991, s) * smoothstep(-0.02, 0.03, h));
          // high streaks and heaps of cloud, lit from under by the sun
          vec2 q = d.xz / (max(h, 0.0) + 0.16); float n = texture2D(tN, q * 0.11 + vec2(uT * 0.0007, 0.0)).r, n2 = texture2D(tN, q * vec2(0.4, 0.27) - uT * 0.001).g, cl = smoothstep(0.5, 0.74, n + (n2 - 0.5) * 0.34) * smoothstep(0.03, 0.16, h) * (1.0 - smoothstep(0.55, 0.95, h) * 0.7);
          float lit = clamp(0.35 + 0.65 * s + (0.55 - texture2D(tN, q * 0.11 + S.xz * 0.03 + vec2(uT * 0.0007, 0.0)).r) * 1.6, 0.0, 1.0); c = mix(c, mix(${C3('#9a6fa6')}, ${C3('#ffd0ae')}, lit), cl * 0.72);
          // stars, then the moon with its craters
          vec3 g = floor(d * 90.0), f = fract(d * 90.0) - 0.5; float r = h31(g), st = step(0.988, r) * (1.0 - smoothstep(0.02, 0.24, length(f))) * smoothstep(0.32, 0.7, h) * (0.6 + 0.4 * sin(uT * 2.0 + r * 900.0)) * (1.0 - cl); c += st * vec3(1.0, 0.96, 0.86);
          float m = dot(d, M), a = acos(clamp(m, -1.0, 1.0)); vec3 mx = normalize(cross(M, vec3(0.0, 1.0, 0.0))), my = cross(mx, M); vec2 mp = vec2(dot(d, mx), dot(d, my)) / 0.085; float cr = 0.0;
          cr += (1.0 - smoothstep(0.2, 0.26, length(mp - vec2(-0.3, 0.25)))) + (1.0 - smoothstep(0.12, 0.17, length(mp - vec2(0.32, -0.12)))) + (1.0 - smoothstep(0.09, 0.13, length(mp - vec2(-0.15, -0.42)))) + (1.0 - smoothstep(0.06, 0.1, length(mp - vec2(0.2, 0.46))));
          c += vec3(1.0, 0.9, 0.78) * exp(-a * 9.0) * 0.22; vec3 mc = vec3(1.0, 0.97, 0.9) - cr * vec3(0.09, 0.1, 0.09) - 0.07 * smoothstep(0.3, 1.0, length(mp + vec2(0.4, -0.3)) * 0.8); c = mix(c, mc, (1.0 - smoothstep(0.0845, 0.087, a)) * (1.0 - cl * 0.3));
          gl_FragColor = vec4(c, 1.0); }`
    });
    const dome = new THREE.SphereGeometry(300, 32, 20), sky = new THREE.Mesh(dome, hi ? skyMat('varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }') : (() => {
      // phones and Fast: the same sky worked out once, as a picture laid out the way the dome's own coordinates run
      const t = new THREE.WebGLRenderTarget(2048, 1024, { depthBuffer: false }), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), m = skyMat('varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }');
      m.side = THREE.DoubleSide; m.depthTest = false; m.fragmentShader = m.fragmentShader.replace('varying vec3 vD;', 'varying vec2 vU;').replace('vec3 d = normalize(vD);', 'float ph = vU.x * 6.2831853, th = (1.0 - vU.y) * 3.1415927; vec3 d = vec3(-cos(ph) * sin(th), cos(th), sin(ph) * sin(th));');
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); renderer.setRenderTarget(t); renderer.render(s, cam); renderer.setRenderTarget(null); m.dispose();
      return new THREE.MeshBasicMaterial({ map: t.texture, side: THREE.BackSide, depthWrite: false, fog: false });
    })());
    sky.renderOrder = 9; sky.frustumCulled = false;   // drawn after everything solid, at the far end of the depth range, so only the sky you can see is worked out
    scene.add(sky);
    // the sea of cloud: a soft moving floor with heaps of puffs standing in it
    const SEA = -9, sea = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.ShaderMaterial({
      fog: false, uniforms: { uT: U.uT, tN: { value: noise } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; uniform float uT; uniform sampler2D tN; void main(){ vec2 p = vW.xz; float a = texture2D(tN, p * 0.0052 + uT * 0.0006).r, b = texture2D(tN, p * 0.017 - vec2(uT * 0.0011, 0.0)).g, a2 = ${hi ? 'texture2D(tN, (p + vec2(5.0, 4.0)) * 0.0052 + uT * 0.0006).r' : 'mix(a, 0.5, 0.12)'}, h = a * 0.7 + b * 0.3; float li = clamp(0.5 + (h - 0.5) * 1.5 + (a - a2) * 6.0, 0.0, 1.0); vec3 c = mix(${C3('#a97bb0')}, ${C3('#ffdccb')}, li); float d = distance(vW, cameraPosition); gl_FragColor = vec4(mix(c, ${C3(HAZE)}, smoothstep(70.0, 260.0, d)), 1.0); }`
    }));
    sea.rotation.x = -PI / 2; sea.position.set(CX, SEA, CZ); sea.renderOrder = 8; scene.add(sea);
    const puffs = (() => {
      const lumps = [[0, 0.2, 0, 1], [0.95, 0.02, 0.2, 0.72], [-0.9, 0.04, -0.15, 0.78], [0.3, 0.05, 0.75, 0.66], [-0.25, 0.08, -0.72, 0.7], [1.55, -0.12, 0.05, 0.45], [-1.5, -0.12, 0.2, 0.48], [0.45, 0.62, -0.1, 0.62], [-0.42, 0.5, 0.18, 0.6]];
      const heap = (nu, nv) => { const g = MK.join(lumps.map(([x, y, z, r], i) => MK.at(MK.blob(nu, nv, (d) => { const k = r * (1 + 0.1 * Math.sin(d[0] * 7 + i) * Math.sin(d[1] * 6 + i * 2) + 0.07 * Math.sin(d[2] * 11 + d[0] * 5 + i)); return [d[0] * k, d[1] * k * 0.86, d[2] * k]; }), x, y, z))), p = g.attributes.position.array, ix = []; const I = g.index.array; for (let i = 0; i < I.length; i += 3) if (Math.max(p[I[i] * 3 + 1], p[I[i + 1] * 3 + 1], p[I[i + 2] * 3 + 1]) > -0.3) ix.push(I[i], I[i + 1], I[i + 2]); g.setIndex(ix); return g; }; const N = hi ? 120 : 44, R = MK.rand(9);
      const near = hi ? 34 : 0, mt = new THREE.ShaderMaterial({ fog: false, uniforms: { uSun: U.uSun, uT: U.uT, tN: { value: noise } }, vertexShader: 'varying vec3 vN, vW, vL; void main(){ vec3 p = position; vL = p; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `varying vec3 vN, vW, vL; uniform vec3 uSun; uniform sampler2D tN; void main(){ vec3 n = normalize(mix(normalize(vN), normalize(vL * vec3(0.8, 1.7, 0.8) + vec3(0.0, 0.25, 0.0)), 0.62)), v = normalize(cameraPosition - vW); float f = ${hi ? 'texture2D(tN, vW.xz * 0.021 + vW.y * vec2(0.013, 0.031)).g' : '0.5'}; float l = clamp(dot(n, uSun) * 0.55 + 0.45, 0.0, 1.0), up = clamp(vL.y * 0.55 + 0.5, 0.0, 1.0), rim = pow(1.0 - max(dot(n, v), 0.0), 1.6); vec3 c = mix(${C3('#8f6aa8')}, ${C3('#ffe6d2')}, clamp(l * (0.4 + 0.6 * up) + (f - 0.5) * 0.7, 0.0, 1.0)); c = mix(c, ${C3('#dfb0bd')}, rim * 0.4); float d = distance(vW, cameraPosition); c = mix(${C3('#c592b3')}, c, smoothstep(${(SEA - 0.5).toFixed(1)}, ${(SEA + 5).toFixed(1)}, vW.y)); gl_FragColor = vec4(mix(c, ${C3(HAZE)}, smoothstep(60.0, 250.0, d) * 0.92), 1.0); }` }), group = new THREE.Group(), A = near ? new THREE.InstancedMesh(heap(16, 10), mt, near) : null, F = new THREE.InstancedMesh(heap(8, 5), mt, N - near);
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < N; i++) { const a = i * 2.39996, far = i / N, r = 10 + Math.sqrt(far) * 215 + R() * 12, k = lerp(4, 17, Math.pow(far, 0.8)) * (0.75 + R() * 0.6), top = r < 74 ? 0.5 : 1 + (r - 74) * 0.085 * R(), hgt = Math.min(k * 0.55, (top - SEA) / 1.15); e.set(0, R() * TAU, 0); M.compose(p.set(Math.cos(a) * r, SEA + hgt * 0.12, Math.sin(a) * r), q.setFromEuler(e), s.set(k, hgt, k * (0.8 + R() * 0.3))); if (i < near) A.setMatrixAt(i, M); else F.setMatrixAt(i - near, M); }
      for (const m of [A, F]) if (m) { m.frustumCulled = false; m.renderOrder = 7; group.add(m); }
      group.position.set(CX, 0, CZ); scene.add(group); return group;
    })();
    // islands out of reach, in blocks like the near ones: a cottage with a light on, a mill, pines
    const far = new THREE.Group(); scene.add(far);
    const hazy = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.72);\n #endif'); }; m.customProgramCacheKey = () => 'hazy'; return m; };
    const farMat = hazy(new THREE.MeshLambertMaterial({ vertexColors: true })); let sails = null;
    const balloons = [];
    (() => {
      const pos = [], nor = [], col = [], idx = [], R = MK.rand(77);
      const isle = (ox, oy, oz, r, kind) => {
        const V = new Map(), key = (x, y, z) => (x + 40) + (y + 60) * 100 + (z + 40) * 10000, put = (x, y, z, c) => V.set(key(x, y, z), [x, y, z, c]), h2 = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7 + ox) * 43758.5; return v - Math.floor(v); };
        for (let x = -r - 1; x <= r + 1; x++) for (let z = -r - 1; z <= r + 1; z++) { const d = Math.hypot(x, z), a = Math.atan2(z, x), rr = r + Math.sin(a * 3 + ox) * 0.9; if (d > rr) continue; put(x, 0, z, h2(x, z) > 0.5 ? '#86bf58' : '#79b04e'); const dep = 2 + Math.floor(Math.pow(1 - d / (rr + 0.5), 0.75) * (r + 2) + h2(z, x) * 1.6); for (let j = 1; j <= dep; j++) put(x, -j, z, j < 3 ? '#8a5f3e' : j % 3 ? '#77738f' : '#6a6684'); }
        const pine = (x, z, h) => { for (let y = 1; y < h; y++) put(x, y, z, '#6a4a33'); for (let y = 2; y <= h + 1; y++) { const w = y > h ? 0 : ((h + 1 - y) % 2 ? 1 : 2) * (y > h - 1 ? 0.5 : 1); for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (Math.abs(i) + Math.abs(k) <= w + 0.5 && (i || k || y >= h)) put(x + i, y, z + k, (i + k + y) % 2 ? '#3f7a4c' : '#4a8a55'); } };
        for (let i = 0; i < r * 0.7; i++) { const a = R() * TAU, d = r * (0.45 + R() * 0.35); pine(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 5 + (R() * 4 | 0)); }
        if (kind === 'house') { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 1; z++) for (let y = 1; y <= 3; y++) put(x, y, z, Math.abs(x) === 2 || z === -2 || z === 1 ? (y === 2 && (x === 0 || (Math.abs(x) === 2 && z === 0)) ? '#ffe39a' : '#e8d5b8') : '#a5804b'); for (let k = 0; k < 3; k++) for (let x = -3 + k; x <= 3 - k; x++) for (let z = -3; z <= 2; z++) put(x, 4 + k, z, k % 2 ? '#b4543f' : '#c4614a'); put(1, 7, -1, '#8a8a92'); put(1, 6, -1, '#8a8a92'); }
        if (kind === 'mill') { for (let y = 1; y <= 7; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(x, y, z, y > 6 ? '#b4543f' : y === 4 && !x ? '#ffe39a' : '#e8dcc8'); put(0, 8, 0, '#c4614a'); }
        const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], shade = [0.86, 0.86, 1, 0.5, 0.78, 0.78];
        for (const [x, y, z, c] of V.values()) { const rgbC = MK.rgb(c), lampy = c === '#ffe39a'; F.forEach((f, k) => { if (V.has(key(x + f[0], y + f[1], z + f[2]))) return; const b = pos.length / 3, u = f[0] ? [0, 1, 0] : f[1] ? [0, 0, 1] : [1, 0, 0], v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], s = lampy ? 1.5 : shade[k] * (y < 0 ? clamp(1 + y * 0.045, 0.45, 1) : 1) * (0.95 + h2(x + y, z - y) * 0.1); for (const [p, q] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { pos.push(ox + x + f[0] * 0.5 + u[0] * p + v[0] * q, oy + y + f[1] * 0.5 + u[1] * p + v[1] * q, oz + z + f[2] * 0.5 + u[2] * p + v[2] * q); nor.push(f[0], f[1], f[2]); col.push(rgbC[0] * s, rgbC[1] * s, rgbC[2] * s); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }); }
      };
      const at = (deg, r) => [Math.round(CX + Math.cos(deg * PI / 180) * r), Math.round(CZ + Math.sin(deg * PI / 180) * r)];
      for (const [deg, r, y, size, kind] of (hi ? (a) => a : (a) => a.filter((q) => q[4]))([[24, 92, 24, 7, 'house'], [68, 118, 12, 9, ''], [118, 96, 28, 5, 'mill'], [158, 124, 17, 8, 'house'], [205, 98, 11, 6, ''], [246, 112, 27, 8, 'mill'], [292, 94, 20, 5, ''], [334, 126, 30, 9, '']])) { const [x, z] = at(deg, r); isle(x, y, z, size, kind); if (kind === 'mill') balloons.push([x, y, z]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); far.add(new THREE.Mesh(g, farMat));
      // the mills' sails
      const S = []; for (let i = 0; i < 4; i++) { const b = [MK.at(MK.cube(0.16, 5.4, 0.16, 0), 0, 2.7, 0), P(MK.at(MK.cube(1.3, 4, 0.06, 0), 0.72, 3.1, 0), '#fff1dc')]; P(b[0], '#6a4a33'); for (const q of b) S.push(MK.at(q, 0, 0, 0, 0, 0, i * PI / 2)); }
      const sg = MK.join(S); sails = balloons.map(([x, y, z]) => { const m = new THREE.Mesh(sg, farMat); const a = Math.atan2(CX - x, CZ - z); m.position.set(x + Math.sin(a) * 1.9, y + 6, z + Math.cos(a) * 1.9); m.rotation.order = 'YXZ'; m.rotation.y = a; far.add(m); return m; }); balloons.length = 0;
      // two sleepy balloons with a bed for a basket
      const stripes = (g, f) => { const n = g.toNonIndexed(), p = n.attributes.position.array, q = n.attributes.color.array; for (let i = 0; i < p.length; i += 9) { const k = MK.rgb(f(p[i] + p[i + 3] + p[i + 6], p[i + 2] + p[i + 5] + p[i + 8])); for (let j = 0; j < 9; j++) q[i + j] = k[j % 3]; } return n; };
      for (const [c, d, deg, r, y] of [['#ff8a78', CREAM, 44, 84, 40], ['#8f7bf0', '#ffe0a0', 226, 92, 46]]) {
        const G = [P(MK.loft([{ y: 0, w: 0.9 }, { y: 1.4, w: 2.3 }, { y: 3.6, w: 3.9 }, { y: 6, w: 4 }, { y: 8, w: 2.6 }, { y: 8.8, w: 0.6 }].map((q) => Object.assign(q, { f: q.w })), { seg: 24, sub: hi ? 2 : 1 }), '#ffffff')]; G[0] = stripes(G[0], (x, z) => (Math.floor((Math.atan2(z, x) / TAU + 1) * 12) % 2) ? c : d);
        for (const [x, z] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) G.push(P(MK.tube([[x * 0.9, 0.2, z * 1.2], [x, -2.2, z]], 0.035, 4), '#6a4a33'));
        G.push(P(MK.at(MK.cube(1.9, 0.5, 1.05, 0.08), 0, -2.5, 0), WOOD), P(MK.at(MK.cube(1.8, 0.24, 0.98, 0.08), 0, -2.18, 0), CREAM), P(MK.at(MK.cube(1.15, 0.12, 1.06, 0.05), -0.32, -2.05, 0), c), P(MK.at(ball(0.26, 0.13, 0.4), 0.66, -2.0, 0), '#ffffff'));
        const m = new THREE.Mesh(MK.join(G), farMat), [x, z] = at(deg, r); m.position.set(x, y, z); m.userData.y = y; far.add(m); balloons.push(m);
      }
    })();

    // =====================================================================
    //  Blocks
    // =====================================================================
    // edge: for each face, which of its four sides is an open edge (so the light can roll over it); cell: where on the face
    const blockMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true });
    blockMat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: U.uT, tN: { value: noise }, uSun: U.uSun });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 edge; attribute vec2 cell; attribute float kind; varying vec4 vEdge; varying vec2 vCell; varying float vKind; varying vec3 vWp, vWn, vTb, vTc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vTb = normalMatrix * (abs(normal.x) > 0.5 ? vec3(0.0, 1.0, 0.0) : abs(normal.y) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)); vTc = normalMatrix * (abs(normal.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : abs(normal.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)); vEdge = edge; vCell = cell; vKind = kind; vWp = position; vWn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEdge; varying vec2 vCell; varying float vKind; varying vec3 vWp, vWn, vTb, vTc; uniform float uT; uniform sampler2D tN; uniform vec3 uSun;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec4 e = vEdge * (1.0 - smoothstep(vec4(0.0), vec4(0.075), vec4(vCell.x, 1.0 - vCell.x, vCell.y, 1.0 - vCell.y)));
            normal = normalize(normal + vTb * (e.y - e.x) * 0.85 + vTc * (e.w - e.z) * 0.85); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec4 q = ${hi ? 'texture2D(tN, vWp.xz * 0.045)' : 'vec4(0.5 + 0.22 * sin(vWp.x * 0.23 + 1.3 * sin(vWp.z * 0.17)))'}; if (vKind > 0.5 && vKind < 1.5) diffuseColor.rgb *= mix(vec3(0.86, 0.96, 0.9), vec3(1.16, 1.07, 0.86), smoothstep(0.3, 0.7, q.r)); else if (vKind > 1.5 && vKind < 2.5) diffuseColor.rgb *= 1.18; else diffuseColor.rgb *= 0.95 + 0.1 * q.g;
            if (vKind > 3.5) { vec4 g = vEdge * (1.0 - smoothstep(vec4(0.0), vec4(0.05), vec4(vCell.x, 1.0 - vCell.x, vCell.y, 1.0 - vCell.y))); diffuseColor.rgb *= 1.0 - 0.3 * max(max(g.x, g.y), max(g.z, g.w)) * step(max(max(vEdge.x, vEdge.y), max(vEdge.z, vEdge.w)), 1.0); } }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (vKind > 2.5 && vKind < 3.5) { float tw = 0.5 + 0.5 * sin(uT * 1.7 + dot(floor(vWp), vec3(1.7, 2.3, 3.1))); vec3 v = normalize(cameraPosition - vWp); float fr = pow(1.0 - max(dot(v, vWn), 0.0), 2.0); totalEmissiveRadiance += diffuseColor.rgb * (0.22 + 0.16 * tw) + vec3(0.35, 0.8, 0.75) * fr * 0.35; }
          else if (vKind > 1.5 && vKind < 2.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(0.24, 0.26, 0.1);`);   // leaves let some sun through
    };
    blockMat.customProgramCacheKey = () => 'bbblock';
    const kindOf = (t) => t === B.TURF ? 1 : t === B.LEAF ? 2 : t === B.CRYSTAL ? 3 : t >= B.FELT && t <= B.BASALT ? 4 : 0;   // 4: blocks players build with; each keeps its own soft edges, so you can count them on a bridge

    // ---------- small things growing on the blocks ----------
    const detMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    detMat.onBeforeCompile = (s) => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sway; uniform float uT; varying float vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float w = uT * 1.6 + position.x * 0.7 + position.z * 0.5; transformed.x += sin(w) * sway.x; transformed.z += cos(w * 0.8 + position.y) * sway.x * 0.7; vGl = sway.y; }');
      // both sides of a blade are lit the same way, so grass has the ground's own brightness
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGl;'); };
    detMat.customProgramCacheKey = () => 'bbdetail';
    // a stamp: triangles with colour and sway, ready to be copied to many places. sway(x, y, z) is how far it moves in the wind
    const stamp = (g, sway, gl, up) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position.array, c = n.attributes.color.array, N = n.attributes.normal.array, sw = new Float32Array(p.length / 3 * 2); for (let i = 0; i < p.length / 3; i++) { sw[i * 2] = sway ? sway(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) : 0; sw[i * 2 + 1] = gl || 0; if (up) { N[i * 3] *= 0.3; N[i * 3 + 1] = 1; N[i * 3 + 2] *= 0.3; } } return { p, c, n: N, s: sw }; };
    const STAMP = (() => {
      const R = MK.rand(5), S = { tuft: [], flower: [], vine: [], leaf: [], rock: [], gem: [], shroom: null };
      const blade = (x, z, h, w, a, lean, c) => { const g = new THREE.BufferGeometry(), dx = Math.cos(a) * w, dz = Math.sin(a) * w, lx = Math.cos(a + 1.3) * lean, lz = Math.sin(a + 1.3) * lean; g.setAttribute('position', new THREE.Float32BufferAttribute([x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx * 0.4 + dx * 0.6, h * 0.6, z + lz * 0.4 + dz * 0.6, x - dx, 0, z - dz, x + lx * 0.4 + dx * 0.6, h * 0.6, z + lz * 0.4 + dz * 0.6, x + lx * 0.4 - dx * 0.6, h * 0.6, z + lz * 0.4 - dz * 0.6, x + lx * 0.4 - dx * 0.6, h * 0.6, z + lz * 0.4 - dz * 0.6, x + lx * 0.4 + dx * 0.6, h * 0.6, z + lz * 0.4 + dz * 0.6, x + lx, h, z + lz], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(27).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return P(g, (px, y) => MK.mix(c[0], c[1], clamp(y / 0.26, 0, 1))); };
      const flat = (L) => { let n = 0; for (const s of L) n += s.p.length / 3; const o = { p: new Float32Array(n * 3), c: new Float32Array(n * 3), n: new Float32Array(n * 3), s: new Float32Array(n * 2) }; let k = 0; for (const s of L) { o.p.set(s.p, k * 3); o.c.set(s.c, k * 3); o.n.set(s.n, k * 3); o.s.set(s.s, k * 2); k += s.p.length / 3; } return o; };
      const sw = (x, y) => y * y * 0.35;
      for (let k = 0; k < 5; k++) { const L = [], n = hi ? 7 : 3; for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), r = 0.04 + R() * 0.2; L.push(stamp(blade(Math.cos(a) * r, Math.sin(a) * r, 0.13 + R() * 0.17, 0.02 + R() * 0.012, R() * TAU, 0.05 + R() * 0.07, ['#5b9038', '#a9d66e']), sw, 0.05, true)); } S.tuft.push(flat(L)); }
      for (const [c, e] of [['#fff6ea', '#ffc23f'], ['#f2a6c8', '#fff1b8'], ['#b9a2ff', '#fff1b8'], ['#ffd76a', '#c4713a']]) { const L = []; for (let j = 0; j < 2; j++) { const x = (j ? 0.12 : -0.08) + R() * 0.06, z = (j ? -0.1 : 0.07), h = 0.2 + R() * 0.14; L.push(stamp(P(MK.at(MK.cube(0.018, h, 0.018, 0), x, h / 2, z), '#5b9038'), sw, 0, true)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push(stamp(P(MK.at(MK.cube(0.062, 0.016, 0.05, 0), x + Math.cos(a) * 0.045, h, z + Math.sin(a) * 0.045, 0, -a, 0.25), c), sw, 0.18, true)); } L.push(stamp(P(MK.at(MK.cube(0.04, 0.034, 0.04, 0.01), x, h + 0.012, z), e), sw, 0.2, true)); } S.flower.push(flat(L)); }
      S.shroom = flat([stamp(P(MK.at(turn([[0, 0], [0.045, 0], [0.036, 0.13], [0, 0.13]], 7), 0.05, 0, 0), '#fff1dc')), stamp(P(MK.at(MK.blob(9, 6, (d) => [d[0] * 0.12, Math.max(d[1], -0.1) * 0.1, d[2] * 0.12]), 0.05, 0.14, 0), (x, y, z) => Math.sin(x * 70) * Math.sin(z * 70) > 0.5 && y > 0.16 ? '#fff6ea' : '#e2604f')), stamp(P(MK.at(MK.blob(8, 5, (d) => [d[0] * 0.07, Math.max(d[1], -0.1) * 0.06, d[2] * 0.07]), -0.09, 0.08, 0.07), '#e2604f')), stamp(P(MK.at(turn([[0, 0], [0.026, 0], [0.02, 0.08], [0, 0.08]], 6), -0.09, 0, 0.07), '#fff1dc'))]);
      // hanging on the +x side of a block, down from its top
      for (let len = 1; len <= 3; len++) { const L = []; for (let j = 0; j < (hi ? 2 : 1); j++) { const z = (j ? 0.18 : -0.2) + R() * 0.1, n = len * (hi ? 5 : 3) - j * 2; for (let i = 0; i < n; i++) { const y = -0.07 - i * len / n * 0.92, s = 0.085 * (1 - i / n * 0.45); L.push(stamp(P(MK.at(new THREE.BufferGeometry().copy(MK.cube(0.02, s * 1.5, s * 1.2, 0)), 0.035 + R() * 0.03, y, z + Math.sin(i * 2.1 + j) * 0.045, (R() - 0.5) * 0.9, (R() - 0.5) * 0.5, 0.18), i % 2 ? '#4f8f3c' : '#6fae4c'), (x, yy) => clamp(-yy, 0, 3) * 0.012, 0.03)); } } S.vine.push(flat(L)); }
      // leaves standing off the +y side of a leaf block
      for (let k = 0; k < 4; k++) { const L = []; for (let i = 0; i < (hi ? 11 : 3); i++) { const g = new THREE.PlaneGeometry(hi ? 0.17 : 0.24, hi ? 0.14 : 0.2); g.deleteAttribute('uv'); const edge = i % 3 ? 1 : 0, s = R() * 4 | 0, u = R() - 0.5, v = edge ? 0.47 : R() - 0.5, [x, z] = [[u, v], [v, u], [u, -v], [-v, u]][s]; L.push(stamp(P(MK.at(g, x, 0.02 + R() * 0.05, z, -PI / 2 + (R() - 0.5) * 1.3, (R() - 0.5) * 1.2, R() * TAU), ['#4a7f33', '#5b9140', '#3f702b', '#6aa04a'][(k + i) % 4]), () => 0.012, 0.1, true)); } S.leaf.push(flat(L)); }
      for (let k = 0; k < 3; k++) { const h = 0.6 + k * 0.5, w = 0.32 + k * 0.06, g = MK.blob(6, 5, (d) => [d[0] * w * (d[1] < 0 ? 1 - Math.pow(-d[1], 1.5) * 0.5 : 1), d[1] < 0 ? d[1] * h : d[1] * 0.1, d[2] * w * (d[1] < 0 ? 1 - Math.pow(-d[1], 1.5) * 0.5 : 1)]).toNonIndexed(); g.computeVertexNormals(); S.rock.push(stamp(P(g, (x, y) => MK.mix('#6f6b88', '#3f3b5c', clamp(-y / h, 0, 1))))); }
      for (let k = 0; k < 3; k++) { const L = []; for (let i = 0; i < 4; i++) { const h = [0.52, 0.34, 0.26, 0.2][i] * (0.85 + R() * 0.3), w = 0.065 + h * 0.07, a = i * 2.1 + k, r = i ? 0.17 : 0.02, g = MK.at(turn([[0, 0], [w, 0], [w * 0.94, h * 0.7], [0, h]], 6, { crease: 1 }).toNonIndexed(), Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * r * 1.6, 0, -Math.cos(a) * r * 1.6); g.computeVertexNormals(); L.push(stamp(P(g, (x, y) => MK.mix('#46c4b6', '#e2fffa', clamp(y / 0.45, 0, 1))), null, 0.4)); } S.gem.push(flat(L)); }
      return S;
    })();
    const h2 = (x, z) => { let h = (x * 374761393 + z * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    // nothing grows where furniture stands
    const bare = new Set(); const keepBare = (x, z, r) => { for (let i = Math.floor(x - r); i <= x + r; i++) for (let k = Math.floor(z - r); k <= z + r; k++) if (Math.hypot(i + 0.5 - x, k + 0.5 - z) < r) bare.add(i + ',' + k); };
    function detail(x0, x1, z0, z1) {
      const put = []; let n = 0; const add = (s, x, y, z, rot, side) => { put.push([s, x, y, z, rot, side || 0]); n += s.p.length / 3; };
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) for (let y = 1; y < GY + 12; y++) {
        const t = get(x, y, z); if (t === 0 || t > 4 && t !== B.LEAF || t === B.LOAM) continue; if (get(x, y + 1, z) && get(x, y - 1, z) && get(x + 1, y, z) && get(x - 1, y, z) && get(x, y, z + 1) && get(x, y, z - 1)) continue; const h = h2(x * 5 + y, z * 7 - y), h3 = h2(z * 3 + 11, x * 9 + y);
        if (t === B.TURF) {
          if (get(x, y + 1, z) === 0 && !bare.has(x + ',' + z)) { const px = x + 0.5 + (h3 - 0.5) * 0.4, pz = z + 0.5 + (h - 0.5) * 0.4, a = h * 40; if (h < (hi ? 0.34 : 0.22)) add(STAMP.tuft[(h3 * 5) | 0], px, y + 1, pz, a); else if (h > 0.4 && h < (hi ? 0.49 : 0.45)) add(STAMP.flower[(h3 * 4) | 0], px, y + 1, pz, a); else if (h > 0.98) add(STAMP.shroom, px, y + 1, pz, a); }
          for (let k = 0; k < 4; k++) { const dx = [1, 0, -1, 0][k], dz = [0, 1, 0, -1][k]; if (h2(x * 3 + k * 17, z * 5 + k) > 0.24 || get(x + dx, y, z + dz) || get(x + dx, y + 1, z + dz)) continue; let len = 1 + (h3 * 3 | 0); while (len > 1 && (get(x + dx, y - len + 1, z + dz) || !get(x, y - len + 1, z))) len--; add(STAMP.vine[len - 1], x + 0.5 + dx * 0.5, y + 1, z + 0.5 + dz * 0.5, -k * PI / 2); }
        } else if (t === B.LEAF) { for (let k = 0; k < 6; k++) { const f = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]][k]; if (get(x + f[0], y + f[1], z + f[2]) ) continue; add(STAMP.leaf[(h3 * 4 + k) & 3], x + 0.5 + f[0] * 0.5, y + 0.5 + f[1] * 0.5, z + 0.5 + f[2] * 0.5, 0, k); } }
        else if (t === B.ROCK) { if (h < 0.2 && get(x, y - 1, z) === 0 && y > 2) add(STAMP.rock[(h3 * 3) | 0], x + 0.5, y, z + 0.5, h * 30); }
        else if (t === B.CRYSTAL && get(x, y + 1, z) === 0) add(STAMP.gem[(h3 * 3) | 0], x + 0.5, y + 1, z + 0.5, h * 20);
      }
      if (!n) return null;
      const p = new Float32Array(n * 3), N = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 2); let q = 0;
      for (const [S, X0, Y0, Z0, r, side] of put) {
        const co = Math.cos(r), si = Math.sin(r), m = S.p.length / 3;
        for (let i = 0; i < m; i++) { const k = i * 3, o = (q + i) * 3; for (const [src, dst, w] of [[S.p, p, 1], [S.n, N, 0]]) { let x = src[k], y = src[k + 1], z = src[k + 2]; if (side) { const a = x, b = y; if (side === 1) { x = b; y = -a; } else if (side === 3) { x = -b; y = a; } else if (side === 2) { const d = z; z = b; y = -d; } else if (side === 4) { const d = z; z = -b; y = d; } else { y = -b; } if (!w) { y = y * 0.5 + 0.6; } } else { const d = x * co + z * si; z = z * co - x * si; x = d; } dst[o] = x + w * X0; dst[o + 1] = y + w * Y0; dst[o + 2] = z + w * Z0; } }
        c.set(S.c, q * 3); s.set(S.s, q * 2); q += m;
      }
      const g = new THREE.BufferGeometry(), A = (n2, a, k) => g.setAttribute(n2, new THREE.BufferAttribute(a, k)); A('position', p, 3); A('normal', N, 3); A('color', c, 3); A('sway', s, 2); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, detMat); m.receiveShadow = hi; return m;
    }

    // =====================================================================
    //  Furniture
    // =====================================================================
    const clothMat = SL.mats, flatUv = (g) => { const n = g.attributes.position.count; g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.05), 2)); return g; };
    const joinCloth = (L) => { for (const g of L) if (!g.attributes.uv) flatUv(g); return MK.join(L); };
    // a sheet of nu x nv cells: fn(u, v) -> [x, y, z], wearing the team's cloth at true size
    function sheet(nu, nv, fn, uv, col, o) { const pos = [], idx = [], U2 = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...fn(i / nu, j / nv)); U2.push(...(uv ? uv(i / nu, j / nv) : [0.05, 0.05])); if (i < nu && j < nv) { const a = i * (nv + 1) + j; idx.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(idx); g.computeVertexNormals(); return P(g, col || '#ffffff', o || { r: 0.92 }); }
    const wood = (c) => (x, y, z) => { const g = Math.sin(x * 9 + Math.sin(y * 23 + z * 31) * 1.3) * 0.5 + 0.5; return MK.mix(c, WOODD, 0.12 + g * 0.22); };
    // the bed lies along x, foot at -1, head at +1, inside its two cells
    function bedGeo(t) {
      const T = TEAMS[t], G = [], n = hi ? 1 : 0, post = (h) => [[0, 0], [0.075, 0], [0.08, 0.03], [0.05, 0.07], [0.055, h * 0.42], [0.075, h * 0.46], [0.075, h * 0.52], [0.05, h * 0.56], [0.045, h - 0.17], [0.07, h - 0.15], [0.03, h - 0.12], [0.03, h - 0.1], [0, h - 0.1]];
      for (const [x, h] of [[-0.9, 0.62], [0.9, 0.96]]) for (const z of [-0.42, 0.42]) G.push(P(MK.at(turn(post(h), hi ? 12 : 7), x, 0, z), wood(WOOD), { r: 0.55 }), P(MK.at(ball(0.066, 0.066, 0.066, hi ? 12 : 8), x, h - 0.055, z), T.dark, { r: 0.4 }));
      for (const z of [-0.43, 0.43]) G.push(P(MK.at(MK.box(1.72, 0.17, 0.07, 0.025, 1), 0, 0.26, z), wood(WOOD), { r: 0.55 }));
      // head and foot boards: an arch with an inset panel, and the team's icon carved on the outside and the inside
      const board = (x, w, y0, y1, arch, icon) => { const out = [[-w, y0], [w, y0]], m = 10; for (let i = 0; i <= m; i++) { const u = 1 - i / m * 2; out.push([w * u, y1 + arch * Math.cos(u * PI / 2)]); } const inn = out.map(([a, b]) => [a * 0.8, lerp((y0 + y1) / 2 + arch * 0.3, b, 0.72)]); G.push(P(MK.at(MK.slab(out, 0.07, 0.018), x, 0, 0, 0, PI / 2), wood(WOOD), { r: 0.55 }), P(MK.at(MK.slab(inn, 0.084, 0.008), x, 0, 0, 0, PI / 2), T.dark, { r: 0.6 })); if (icon) G.push(P(MK.at(MK.slab(SL.iconShape('circle', 0.165), 0.1, 0.012), x, icon, 0, 0, PI / 2), CREAM), P(MK.at(MK.slab(SL.iconShape(T.icon, 0.1), 0.118, 0.012), x, icon, 0, 0, PI / 2), T.col)); };
      board(0.91, 0.4, 0.2, 0.66, 0.2, 0.62); board(-0.91, 0.4, 0.2, 0.38, 0.09, 0);
      G.push(P(MK.at(MK.box(1.74, 0.2, 0.83, 0.07, hi ? 2 : 1), 0, 0.4, 0), (x, y) => Math.abs(y - 0.4) > 0.075 && Math.abs(y - 0.4) < 0.088 ? '#d9b8c9' : '#fff6ea'));
      // the quilt: puffed squares, hanging over both sides, the pattern at the size it has on the pajamas
      const X0 = -0.83, X1 = 0.3, side = 0.2, W2 = 0.44, over = W2 * 2 + side * 2, nx = hi ? 30 : 12, nz = hi ? 34 : 14;
      G.push(sheet(nx, nz, (u, v) => { const s = (v - 0.5) * over, a = Math.abs(s), sg = Math.sign(s), puff = 0.035 * Math.pow(Math.abs(Math.sin(u * PI * 4) * Math.sin(v * PI * 5)), 0.5), r = 0.05; let y, z; if (a < W2 - r) { z = s; y = 0.515 + puff + 0.012; } else { const k = clamp((a - W2 + r) / (r * 1.6), 0, 1), an = k * PI / 2, dn = Math.max(0, a - W2 + r - r * 1.6); z = sg * (W2 - r + Math.sin(an) * r + puff * Math.sin(an) * 0.6 + 0.01 * Math.sin(u * 26) * dn * 8); y = 0.527 - r + Math.cos(an) * r - dn + puff * Math.cos(an); } return [lerp(X0, X1, u), y, z]; }, (u, v) => [u * (X1 - X0) / 1.6 * 1.5, 0.12 + v * 0.86], (x, y, z) => { const u = (x - X0) / (X1 - X0), k = 0.8 + 0.2 * Math.pow(Math.abs(Math.sin(u * PI * 4)), 0.4); return [k, k, k]; }));
      G.push(sheet(6, nz, (u, v) => { const s = (v - 0.5) * (over - 0.04), a = Math.abs(s), sg = Math.sign(s), bul = 0.03 * Math.sin(u * PI); return a < W2 - 0.03 ? [lerp(0.27, 0.45, u), 0.545 + bul, s] : [lerp(0.27, 0.45, u), 0.545 + bul - (a - W2 + 0.03), sg * (W2 + 0.012 + bul * 0.5)]; }, null, CREAM));
      // pillow, a small cushion in the team's colour and a bear tucked in beside it
      const cushion = (w, h, d, c) => P(MK.blob(hi ? 22 : 12, hi ? 12 : 8, (q) => { const e = 0.62, sx = Math.sign(q[0]) * Math.pow(Math.abs(q[0]), e), sz = Math.sign(q[2]) * Math.pow(Math.abs(q[2]), e), pinch = 1 - 0.16 * Math.pow(Math.abs(sx * sz), 0.8); return [sx * w * pinch, q[1] * h * (1 - 0.55 * Math.pow(Math.max(Math.abs(sx), Math.abs(sz)), 5)), sz * d * pinch]; }), c);
      G.push(MK.at(cushion(0.21, 0.13, 0.36, '#ffffff'), 0.65, 0.6, 0, 0, 0, 0.18), MK.at(cushion(0.12, 0.075, 0.14, T.col), 0.52, 0.69, -0.15, 0.1, 0.3, 0.75));
      const bear = '#b98455', bx = 0.5, bz = 0.17; G.push(P(MK.at(ball(0.085, 0.08, 0.085), bx + 0.03, 0.7, bz), bear), P(MK.at(ball(0.035, 0.028, 0.04, 8), bx - 0.045, 0.685, bz), '#e8c79c'), P(MK.at(ball(0.012, 0.011, 0.014, 6), bx - 0.078, 0.697, bz), INK, { r: 0.3 }), P(MK.at(ball(0.085, 0.05, 0.09), bx - 0.02, 0.6, bz), bear)); for (const q of [-1, 1]) G.push(P(MK.at(ball(0.03, 0.032, 0.02, 8), bx + 0.045, 0.77, bz + q * 0.062), bear), P(MK.at(ball(0.01, 0.012, 0.01, 6), bx - 0.042, 0.72, bz + q * 0.034), INK, { r: 0.2 }), P(MK.at(ball(0.05, 0.026, 0.028, 8), bx - 0.075, 0.6, bz + q * 0.075), bear));
      return joinCloth(G);
    }
    const ringGeo = new THREE.RingGeometry(1.6, 1.85, 40);
    function bed(t) {
      const T = TEAMS[t], g = new THREE.Group(), m = solid(new THREE.Mesh(bedGeo(t), clothMat[t])); m.rotation.y = Math.atan2(-T.sz, T.sx); g.add(m); keepBare((T.bed[0] + T.bed2[0]) / 2 + 0.5, (T.bed[1] + T.bed2[1]) / 2 + 0.5, 1.3);
      g.position.set((T.bed[0] + T.bed2[0]) / 2 + 0.5, GY, (T.bed[1] + T.bed2[1]) / 2 + 0.5);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: rgb(PAL.danger), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));   // the alarm ring shown when an enemy is close to it
      ring.rotation.x = -PI / 2; ring.position.y = 0.05; g.add(ring); g.userData.ring = ring; return g;
    }
    const halos = [], pools = [], spins = [], keepers = [];   // lamp glows, light on the ground, things that turn, shopkeepers
    // the market stall: its front is +z
    function stallGeo(t) {
      const T = TEAMS[t], G = [], n = 7;
      for (let i = 0; i < n; i++) G.push(P(MK.at(MK.cube(1.62 / n - 0.012, 0.78, 0.05, 0.012), -0.81 + (i + 0.5) * 1.62 / n, 0.45, 0.33), wood(i % 2 ? WOOD : '#8f5c38'), { r: 0.7 }));
      for (const s of [-1, 1]) G.push(P(MK.at(MK.cube(0.05, 0.78, 0.68, 0.012), s * 0.8, 0.45, 0), wood('#8f5c38'), { r: 0.7 }));
      G.push(P(MK.at(MK.box(1.74, 0.09, 0.02 + 0.06, 0.02, 1), 0, 0.12, 0.35), WOODD), P(MK.at(MK.box(1.82, 0.075, 0.96, 0.025, 1), 0, 0.9, 0.02), wood('#c08a58'), { r: 0.5 }));
      // a runner in the team's cloth over the counter, with its icon on the front
      G.push(sheet(10, 10, (u, v) => { const z = v * 1.32, x = lerp(-0.3, 0.3, u); return z < 0.92 ? [x, 0.945, lerp(-0.42, 0.5, z / 0.92)] : [x, 0.945 - (z - 0.92) - 0.02 * Math.cos(u * PI * 3) * (z - 0.92), 0.512 + 0.012 * Math.sin(u * PI * 4)]; }, (u, v) => [u * 0.4, 0.12 + v * 0.8]));
      G.push(P(MK.at(MK.slab(SL.iconShape('circle', 0.13), 0.02, 0.006), 0, 0.68, 0.53), CREAM), P(MK.at(MK.slab(SL.iconShape(T.icon, 0.08), 0.03, 0.006), 0, 0.68, 0.533), T.dark));
      for (const x of [-0.82, 0.82]) for (const z of [-0.4, 0.42]) G.push(P(MK.at(turn([[0, 0], [0.065, 0], [0.065, 0.05], [0.04, 0.09], [0.04, 0.95], [0.055, 1], [0.04, 1.05], [0.036, 1.98], [0, 1.98]], hi ? 10 : 6), x, 0, z), wood(WOOD), { r: 0.6 }));
      // striped awning that sags between its poles, with a scalloped edge
      const N = 9, wA = 2.06; for (let i = 0; i < N; i++) { const a = -wA / 2 + i * wA / N, b = a + wA / N, c = i % 2 ? CREAM : T.col, y = (v) => 2.24 - v * 0.42 - 0.07 * Math.sin(v * PI), z = (v) => lerp(-0.56, 0.78, v); G.push(sheet(1, hi ? 8 : 5, (u, v) => [lerp(a, b, u), y(v), z(v)], null, c), sheet(1, hi ? 8 : 5, (u, v) => [lerp(b, a, u), y(v) - 0.012, z(v)], null, MK.mix(c, '#7a4a6a', 0.35))); const m = (a + b) / 2, r = wA / N / 2, out = [[-r, 0.02], [-r, -0.05]]; for (let k = 0; k <= 7; k++) { const q = PI + k / 7 * PI; out.push([Math.cos(q) * r, -0.05 + Math.sin(q) * r * 0.9]); } out.push([r, 0.02]); G.push(P(MK.at(MK.slab(out.reverse(), 0.022, 0), m, y(1), z(1), 0.1), c)); }
      G.push(P(MK.at(MK.at(MK.tube([[-1.05, 0, 0], [1.05, 0, 0]], 0.03, 8), 0, 0, 0), 0, 1.83, 0.77), wood(WOOD)));
      // what's for sale: rolls of felt, a crate of buns, a jar with an ember in it, a moonstone on a cushion, a blade on a stand
      for (const [x, y, k] of [[-0.68, 1.02, 0], [-0.52, 1.02, 1], [-0.6, 1.15, 2]]) { const c = [T.col, CREAM, T.dark][k]; G.push(P(MK.at(turn([[0, -0.2], [0.078, -0.2], [0.078, 0.2], [0, 0.2]], hi ? 14 : 8), x, y, 0.02, PI / 2), (a, b, z) => Math.abs(z - 0.02) > 0.195 && Math.hypot(a - x, b - y) < 0.05 ? WOODD : c)); }
      G.push(P(MK.at(MK.box(0.3, 0.05, 0.24, 0.02, 1), 0.46, 0.96, -0.2), wood('#c89a68'))); for (const [x, z, y] of [[0.4, -0.24, 1.02], [0.52, -0.23, 1.02], [0.46, -0.14, 1.02], [0.46, -0.2, 1.09]]) G.push(P(MK.at(MK.blob(hi ? 10 : 7, 6, (d) => [d[0] * 0.066, Math.max(d[1], -0.5) * 0.05, d[2] * 0.058]), x, y, z), (a, b) => MK.mix('#c98a3e', '#f0c27a', clamp((b - y) * 14 + 0.4, 0, 1)), { r: 0.45 }));
      G.push(P(MK.at(ball(0.11, 0.045, 0.11), 0.62, 0.975, 0.22), T.dark), P(MK.at(turn([[0, 0], [0.03, 0.015], [0.07, 0.09], [0.045, 0.14], [0, 0.15]], 7, { crease: 1 }), 0.62, 1.0, 0.22), '#a5fff1', { r: 0.1, e: 0.5 }));
      return joinCloth(G);
    }
    // the shopkeeper: a sleepy sheep in a nightcap, elbows on the counter
    const keeperGeo = (t) => { const T = TEAMS[t], G = [], wool = (rx, ry, rz, x, y, z) => P(MK.at(MK.blob(hi ? 20 : 10, hi ? 14 : 8, (d) => { const k = 1 + 0.07 * Math.sin(d[0] * 11) * Math.sin(d[1] * 10 + 1) * Math.sin(d[2] * 11 + 2); return [d[0] * rx * k, d[1] * ry * k, d[2] * rz * k]; }), x, y, z), (a, b, c) => MK.mix('#fff8ec', '#d9bfd0', clamp((y - b) * 2.2, 0, 0.5)), { r: 0.95 }), face = '#5a4a6e';
      G.push(wool(0.33, 0.4, 0.28, 0, 0.78, 0), wool(0.2, 0.13, 0.18, 0, 1.41, -0.02), P(MK.at(ball(0.155, 0.17, 0.165), 0, 1.28, 0.06), face, { r: 0.7 }), P(MK.at(ball(0.09, 0.07, 0.07), 0, 1.215, 0.17), MK.mix(face, '#fff4e2', 0.18), { r: 0.6 }));
      for (const s of [-1, 1]) G.push(P(MK.at(ball(0.1, 0.04, 0.055), s * 0.2, 1.31, 0.02, 0, 0, s * -0.45), face), P(MK.tube([[s * 0.09, 1.31, 0.198], [s * 0.062, 1.297, 0.216], [s * 0.034, 1.308, 0.219]], 0.007, 5), '#fff4e2'), P(MK.at(ball(0.012, 0.009, 0.008, 6), s * 0.025, 1.232, 0.238), INK), P(MK.loft([{ x: s * 0.27, y: 0.96, z: 0.02, w: 0.085, f: 0.085 }, { x: s * 0.33, y: 0.9, z: 0.2, w: 0.07, f: 0.07 }, { x: s * 0.24, y: 0.965, z: 0.34, w: 0.06, f: 0.055 }], { seg: 9 }), '#fff1e2'), P(MK.at(ball(0.06, 0.045, 0.07), s * 0.2, 0.985, 0.4), face));
      G.push(P(MK.tube([[0, 1.47, -0.02], [0.02, 1.57, -0.05], [0.09, 1.65, -0.08], [0.19, 1.62, -0.1], [0.24, 1.53, -0.1]], [0.15, 0.125, 0.085, 0.055, 0.035], hi ? 14 : 8), '#46439a'), P(MK.at(noUv(new THREE.TorusGeometry(0.148, 0.034, 8, hi ? 20 : 12)), 0, 1.47, -0.02, PI / 2 + 0.1), CREAM), P(MK.at(ball(0.052, 0.052, 0.052), 0.25, 1.49, -0.1), T.col));
      return MK.join(G); };
    const lampGeo = MK.join([P(MK.tube([[0, 0.2, 0], [0, 0.13, 0]], 0.008, 4), '#4a3428'), P(MK.at(turn([[0, 0.13], [0.03, 0.12], [0.075, 0.085], [0.07, 0.075], [0, 0.075]], 8), 0, 0, 0), '#4a3428', { r: 0.4, m: 0.2 }), P(turn([[0, 0.078], [0.05, 0.075], [0.068, 0.02], [0.06, -0.05], [0.04, -0.075], [0, -0.075]], hi ? 12 : 8), '#ffd27a', { e: 1.1 }), P(MK.at(turn([[0, -0.07], [0.05, -0.072], [0.03, -0.1], [0, -0.1]], 8), 0, 0, 0), '#4a3428', { r: 0.4, m: 0.2 })]);
    const at2 = (g, x, z) => { const a = g.rotation.y; return [g.position.x + x * Math.cos(a) + z * Math.sin(a), g.position.z - x * Math.sin(a) + z * Math.cos(a)]; };
    const lamp = (g, x, y, z, r) => { const m = new THREE.Mesh(lampGeo, mat); m.position.set(x, y, z); g.add(m); const [wx, wz] = at2(g, x, z); halos.push([wx, g.position.y + y, wz, 1.5, '#ffbf70']); pools.push([wx, g.position.y + 0.015, wz, r || 2.4, '#ffb45e', 0.42]); };
    function stall(t) {
      const T = TEAMS[t], g = new THREE.Group(); g.position.set(T.stall[0], GY, T.stall[1]); g.rotation.y = Math.atan2(-T.sx, -T.sz);   // counter faces the island centre
      g.add(solid(new THREE.Mesh(stallGeo(t), clothMat[t]))); const k = solid(new THREE.Mesh(keeperGeo(t), mat)); k.position.z = -0.62; g.add(k); keepers.push([k, t]); keepBare(T.stall[0], T.stall[1], 1.5); { const [x, z] = at2(g, 0, -0.62); keepBare(x, z, 0.7); }
      lamp(g, -0.72, 1.6, 0.6, 2.6); lamp(g, 0.72, 1.6, 0.6, 2.6); return g;
    }
    // ---------- forges ----------
    // ---------- currency: chunky pixel-art ingots and a cut gem, made of little cubes (one voxel = 1/32 block) ----------
    // Each visible face of each voxel is one flat colour, so they read as pixel art up close and as a solid bar of metal from
    // further away. Origin: the middle of the bottom, so a dropped one sits on the ground.
    const VX = 1 / 32, DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const hash = (x, y, z, d) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + d * 11.13) * 43758.5453; return v - Math.floor(v); };
    function vox(cells, paint, s, vx) {   // cells [[x, y, z]]; paint(x, y, z, d) -> '#hex' for the face toward DIRS[d]; s [roughness, metal, glow]; vx: voxel size
      const has = new Set(cells.map((c) => c.join())), pos = [], nor = [], col = [], srf = [], ix = [], VX = vx || 1 / 32;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, oy = 1e9; for (const [x, y, z] of cells) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); z0 = Math.min(z0, z); z1 = Math.max(z1, z + 1); oy = Math.min(oy, y); }
      const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2;
      for (const [x, y, z] of cells) for (let d = 0; d < 6; d++) {
        const n = DIRS[d]; if (has.has((x + n[0]) + ',' + (y + n[1]) + ',' + (z + n[2]))) continue;
        const a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3, c = [x, y, z], q = MK.rgb(paint(x, y, z, d)), b = pos.length / 3; if (n[a] > 0) c[a] += 1;
        for (const [du, dv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = c.slice(); p[u] += du; p[v] += dv; pos.push((p[0] - ox) * VX, (p[1] - oy) * VX, (p[2] - oz) * VX); nor.push(n[0], n[1], n[2]); col.push(q[0], q[1], q[2]); srf.push(s[0], hi ? s[1] : 0, s[2]); }
        if (n[a] > 0) ix.push(b, b + 1, b + 2, b, b + 2, b + 3); else ix.push(b, b + 2, b + 1, b, b + 3, b + 2);
      }
      const g = new THREE.BufferGeometry(), put = (k, arr, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(arr, m));
      put('position', pos, 3); put('normal', nor, 3); put('color', col, 3); put('surf', srf, 3); g.setIndex(ix); g.computeBoundingSphere(); return g;
    }
    // an ingot: 10 x 5 voxels, two layers and a narrower top, lit from the -x/-z side like everything else
    function ingot(T) {
      const cells = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 10; x++) for (let z = 0; z < 5; z++) if (y < 2 || (x > 0 && x < 9 && z > 0 && z < 4)) cells.push([x, y, z]);
      return vox(cells, (x, y, z, d) => {
        const r = hash(x, y, z, d);
        if (d === 3) return T[0];
        if (d === 2) {
          if (y < 2) return r < 0.2 ? T[4] : T[3];                                   // the step round the top
          if (x === 1 || z === 1) return r < 0.75 ? T[4] : T[3];                     // the lit rim
          if (x === 8 || z === 3) return r < 0.7 ? T[2] : T[3];
          return r < 0.08 ? T[4] : r < 0.16 ? T[2] : T[3];
        }
        let k = y === 2 ? 3 : 2; if (d === 0 || d === 4) k -= y ? 1 : 2;             // faces away from the light are darker
        if (r < 0.07) k = Math.max(0, k - 1); else if (r > 0.95) k = Math.min(4, k + 1);
        return T[k];
      }, [0.4, 0.2, 0]);
    }
    // the moonstone: the same 16 x 16 picture as in the HUD, two voxels thick with a dark rim, the way a block game shows a
    // dropped item; it stands up and turns. Its edges take the darker tone of the pixel next to them.
    function gem() {
      const T = ['#17646b', '#2a9c9c', '#4fd6c6', '#9df3e6', '#f0fffc'], INK = '#0d3438', on = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && gemPix[y][x] !== '.', cells = [], tone = {};
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const t = on(x, y) ? T[+gemPix[y][x]] : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? INK : null; if (!t) continue;
        for (let z = 0; z < 2; z++) { cells.push([x, 15 - y, z]); tone[x + ',' + (15 - y)] = t; }
      }
      return vox(cells, (x, y, z, d) => { const t = tone[x + ',' + y]; if (d >= 4 || t === INK) return t; const i = T.indexOf(t); return T[Math.max(0, i - 1)]; }, [0.12, 0, 0.3], 1 / 44);
    }
    const COPPER = ['#7a3b1c', '#b2602e', '#e08a4c', '#f6ad6c', '#ffd8a6'], SILVER = ['#4f535c', '#7b808a', '#a9aeb8', '#d4d8df', '#f7f9fc'];
    const coins = { geo: { cu: ingot(COPPER), ag: ingot(SILVER), mo: gem() }, mat: { cu: mat, ag: mat, mo: mat } };
    // what turns above a forge: a copper ingot with a silver one across it, or a big moonstone
    const spinGeo = { cu: MK.join([MK.at(ingot(COPPER), 0, 0, 0, 0, 0, 0, 2.4), MK.at(ingot(SILVER), 0, 3 * VX * 2.4, 0, 0, PI / 2, 0, 2.4)]), mo: MK.at(gem(), 0, 0, 0, 0, 0, 0, 2.6) };
    const padGeo = new Map();
    function forge(gn) {
      const moon = gn.kind === 'mo', c = moon ? PAL.moon : gn.team >= 0 ? TEAMS[gn.team].col : PAL.copper, g = new THREE.Group(); g.position.set(gn.x, gn.y, gn.z); keepBare(gn.x, gn.z, 1.25);
      if (!padGeo.has(c)) { const G = [P(turn([[0, 0.085], [0.6, 0.085], [0.64, 0.12], [0.84, 0.12], [0.9, 0.08], [0.92, 0], [0, 0]], 8, { crease: 20 }), (x, y, z) => { const r = Math.hypot(x, z); return r < 0.62 ? '#3f3a58' : MK.mix('#7d7899', '#5a5578', Math.abs(Math.sin(Math.atan2(z, x) * 4)) > 0.96 ? 1 : 0.1); }, { r: 0.7 })];
        for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; G.push(P(MK.at(MK.cube(0.2, 0.08, 0.12, 0.03), Math.cos(a) * 0.79, 0.12, Math.sin(a) * 0.79, 0, -a + PI / 2), i % 2 ? '#8d88a8' : '#767195'), P(MK.at(MK.cube(0.07, 0.03, 0.05, 0.01), Math.cos(a) * 0.79, 0.165, Math.sin(a) * 0.79, 0, -a + PI / 2), c, { e: 0.8 })); }
        G.push(P(MK.at(noUv(new THREE.TorusGeometry(0.46, 0.028, 6, hi ? 32 : 18)), 0, 0.09, 0, PI / 2), c, { e: 0.8 })); for (let i = 0; i < 4; i++) { const a = i * PI / 2; G.push(P(MK.at(MK.cube(0.2, 0.03, 0.05, 0.01), Math.cos(a) * 0.28, 0.085, Math.sin(a) * 0.28, 0, -a), c, { e: 0.8 })); } G.push(P(MK.at(MK.slab(gn.team >= 0 ? SL.iconShape(TEAMS[gn.team].icon, 0.12) : SL.iconShape('diamond', 0.12), 0.03, 0.006), 0, 0.09, 0, -PI / 2), c, { e: 0.8 })); padGeo.set(c, MK.join(G)); }
      const p = new THREE.Mesh(padGeo.get(c), mat); p.receiveShadow = hi; g.add(p);
      const s = new THREE.Mesh(moon ? spinGeo.mo : spinGeo.cu, mat); s.position.y = moon ? 2.75 : 2.6; g.add(s); spins.push([s, s.position.y, gn.x]); if (moon) halos.push([gn.x, gn.y + s.position.y, gn.z, 2.4, '#7af5e2']);
      pools.push([gn.x, gn.y + 0.012, gn.z, 1.9, c, 0.5]); return g;
    }
    // a flag at the back of each home island, so you can tell from far away whose it is
    function banner(t) {
      const T = TEAMS[t], g = new THREE.Group(), x = T.cx + 0.5 + T.sx * 3.4 + T.ox * 4.4, z = T.cz + 0.5 + T.sz * 3.4 + T.oz * 4.4, G = []; g.position.set(x, GY, z); g.rotation.y = Math.atan2(-T.ox, -T.oz); keepBare(x, z, 0.6);
      G.push(P(turn([[0, 0], [0.16, 0], [0.17, 0.06], [0.1, 0.14], [0.055, 0.16], [0.045, 4.2], [0, 4.2]], hi ? 10 : 6), wood(WOOD)), P(MK.at(ball(0.1, 0.1, 0.1), 0, 4.26, 0), '#ffd27a', { r: 0.3, m: hi ? 0.35 : 0 }), P(MK.tube([[-0.62, 3.95, 0.05], [0.62, 3.95, 0.05]], 0.03, 6), wood(WOOD)));
      const fn = (u, v) => { const a = lerp(-0.54, 0.54, u), d = v * 1.75 - (v > 0.8 ? Math.abs(u - 0.5) * (v - 0.8) * 3.4 : 0); return [a, 3.94 - d, 0.09 + 0.07 * Math.sin(v * 5 + u * 2) * v]; };
      G.push(sheet(8, 12, fn, (u, v) => [u * 0.625, 0.12 + v * 0.86]), sheet(8, 12, (u, v) => { const q = fn(1 - u, v); q[2] -= 0.014; return q; }, (u, v) => [u * 0.625, 0.12 + v * 0.86]));
      for (const s of [1, -1]) G.push(P(MK.at(MK.slab(SL.iconShape('circle', 0.33), 0.03, 0.008), 0, 3.2, 0.13 - (s < 0 ? 0.03 : 0)), CREAM), P(MK.at(MK.slab(SL.iconShape(T.icon, 0.2), 0.024, 0.006), 0, 3.2, s > 0 ? 0.153 : 0.077), T.dark));
      g.add(solid(new THREE.Mesh(joinCloth(G), clothMat[t]))); return g;
    }
    // ---------- light that isn't there: a glow round each lamp and a warm patch on the ground under it ----------
    const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    let lights = null;
    function lightUp(parent) {   // call once everything above is in place
      const g = new THREE.Group(), pos = [], uv = [], col = [], idx = [];
      for (const [x, y, z, r, c, k] of pools) { const b = pos.length / 3, q = MK.rgb(c); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(x + (u * 2 - 1) * r, y + 0.01, z - (v * 2 - 1) * r); uv.push(u, v); col.push(q[0] * k, q[1] * k, q[2] * k); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.setIndex(idx);
      const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); pm.renderOrder = 2; g.add(pm);
      for (const [x, y, z, s, c] of halos) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: rgb(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); }
      if (hi) { // fireflies
        const N = 90, R = MK.rand(3), fp = new Float32Array(N * 3), fs = new Float32Array(N); for (let i = 0; i < N; i++) { const isle = i % 9, q = isle < 4 ? [TEAMS[isle].cx, TEAMS[isle].cz, 7] : isle < 8 ? [[76, 76, 36, 36][isle - 4], [36, 76, 76, 36][isle - 4], 4] : [CX, CZ, 8], a = R() * TAU, r = Math.sqrt(R()) * q[2]; fp[i * 3] = q[0] + Math.cos(a) * r; fp[i * 3 + 1] = GY + 0.4 + R() * 2.4; fp[i * 3 + 2] = q[1] + Math.sin(a) * r; fs[i] = R() * 100; }
        const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('seed', new THREE.BufferAttribute(fs, 1));
        const fm = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: U.uT, tS: { value: soft } }, vertexShader: 'attribute float seed; uniform float uT; varying float vA; void main(){ vec3 p = position + vec3(sin(uT * 0.5 + seed) * 0.9, sin(uT * 0.8 + seed * 2.0) * 0.4, cos(uT * 0.4 + seed * 1.3) * 0.9); vA = pow(0.5 + 0.5 * sin(uT * 1.3 + seed * 3.0), 3.0); vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(130.0 / -m.z, 1.5, 14.0); }', fragmentShader: 'uniform sampler2D tS; varying float vA; void main(){ gl_FragColor = vec4(vec3(1.0, 0.92, 0.5) * texture2D(tS, gl_PointCoord).a * vA, 1.0); }' })); fm.frustumCulled = false; g.add(fm);
      }
      parent.add(g); lights = g; relight(); return g;
    }
    function clear() { halos.length = pools.length = spins.length = keepers.length = 0; bare.clear(); lights = null; }

    // ---------- thrown things ----------
    const ember = P(MK.blob(hi ? 16 : 9, hi ? 14 : 8, (d) => { const u = (d[1] + 1) / 2, r = 0.175 * Math.pow(Math.sin(PI * Math.pow(u, 0.62)), 0.8) * (1 + 0.14 * Math.sin(Math.atan2(d[2], d[0]) * 3 + u * 5)), l = Math.hypot(d[0], d[2]) || 1, w = u * u * 0.07; return [d[0] / l * r + w * Math.sin(u * 5), u * 0.44 - 0.17, d[2] / l * r + w * Math.cos(u * 4)]; }), (x, y, z) => MK.mix('#fff6cc', '#ff5f26', clamp((y + 0.1) * 2.6 + Math.sin(x * 40) * Math.sin(z * 40) * 0.12, 0, 1)));
    const seed = MK.join([P(MK.blob(hi ? 14 : 8, hi ? 10 : 7, (d) => [d[0] * 0.15 * (1 - d[1] * 0.18), d[1] * 0.18, d[2] * 0.15 * (1 - d[1] * 0.18)]), (x, y, z) => Math.sin(Math.atan2(z, x) * 5) > 0.3 ? '#a6e8a0' : '#63bd76', { r: 0.45 }), P(MK.tube([[0, 0.17, 0], [0.02, 0.24, 0], [0.05, 0.28, 0]], [0.02, 0.014], 5), '#4a7d3c'), P(MK.at(ball(0.075, 0.012, 0.038, 8), 0.1, 0.27, 0, 0, 0, -0.3), '#7ccf5a')]);
    const arrow = (() => { const G = [P(MK.at(MK.cube(0.03, 0.03, 0.66, 0.006), 0, 0, 0), '#c99a63'), P(MK.at(turn([[0, 0], [0.045, 0.02], [0.038, 0.03], [0, 0.13]], 6), 0, 0, 0.32, PI / 2), '#e8eef8', { r: 0.3, m: hi ? 0.3 : 0 })]; for (let i = 0; i < 3; i++) G.push(P(MK.at(MK.at(MK.cube(0.008, 0.055, 0.14, 0), 0, 0.034, -0.265), 0, 0, 0, 0, 0, i * TAU / 3), i ? '#fff1dc' : '#ff6f5e')); return MK.join(G); })();

    function tick(t, camera) {
      if (stale && Math.abs(t - lastSun) > 0.2) { stale = false; lastSun = t; renderer.shadowMap.needsUpdate = true; }   // at most five times a second
      U.uT.value = t % 3600; sky.position.copy(camera.position); puffs.rotation.y = t * 0.0011; sea.position.x = camera.position.x; sea.position.z = camera.position.z;
      for (const s of sails) s.rotation.z = t * 0.35; balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.3 + i * 2) * 0.8; b.rotation.y = t * 0.03 + i; });
      for (const [m, y, k] of spins) { m.rotation.y = t * 1.1 + k; m.position.y = y + Math.sin(t * 1.5 + k) * 0.09; }
      for (const [m, i] of keepers) { m.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.035 + 0.03; m.scale.y = 1 + Math.sin(t * 1.8 + i) * 0.008; }
    }
    return { blockMat, kindOf, detail, bed, stall, forge, banner, coins, lightUp, clear, relight, tick, ember, seed, arrow, mat, glow, sky, far };
  };
})();
