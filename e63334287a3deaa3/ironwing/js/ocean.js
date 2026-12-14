/* WWII: Ironwing sea. The surface's height comes from ONE wave function, written twice with the same numbers: W.waveAt in
   JS (ships, wakes, splashes, crashes) and iwWave in the shader (the drawn mesh), so everything floats on the water
   that is drawn. Six swells, set round the mood's wind direction and scaled by its wind strength.
   The mesh is rings round the camera, close together underfoot and stretched to 30 km. The colour is worked out per
   pixel: the swells' own slopes plus three layers of drifting ripples for the normal (each faded out before it would
   shimmer, its lost detail handed to the roughness instead, so far water glitters broadly rather than sparkling);
   the baked sky and the cloud layer mirrored in it, less at a glance than a flat mirror would (a rough sea is darker
   than the sky above it: that is the horizon line); the sun's glitter, broken by the clouds' shadows; light scattered
   back out of the water, green through the crests against the sun; whitecaps when the wind is up; and round an
   island the real depth under the surface: sand showing through, turquoise shallows, a line of surf on the beach. */
(function () {
  'use strict';
  const W = IW.world, O = IW.ocean = {}, lin = IW.lin, V3 = THREE.Vector3, V4 = THREE.Vector4;
  const NW = 6, MAXI = 8, R = 30000;
  // the swells: bearing off the wind (radians), wavelength (m), height (m at wind 1), phase
  const SWELL = [[0.0, 210, 0.62, 0.0], [0.45, 135, 0.42, 1.7], [-0.55, 88, 0.34, 4.1], [1.05, 57, 0.3, 2.6], [-1.2, 36, 0.24, 5.3], [0.2, 23, 0.17, 0.9]];
  const WV = SWELL.map(() => ({ kx: 0, kz: 0, w: 0, A: 0, ph: 0, L: 1 }));
  const uWv = { value: SWELL.map(() => new V4()) }, uWa = { value: SWELL.map(() => new V4()) };
  function setWind(dir) {
    SWELL.forEach(([off, L, A, ph], i) => {
      const k = 2 * Math.PI / L, a = dir + off, v = WV[i];
      v.kx = k * Math.cos(a); v.kz = k * Math.sin(a); v.w = Math.sqrt(IW.TUNING.g * k); v.A = A; v.ph = ph; v.L = L;
      uWv.value[i].set(v.kx, v.kz, v.w, v.ph); uWa.value[i].set(A, L, A * k, 0);
    });
  }
  setWind(0.5);
  W.waveAt = function (x, z, t) {
    t = t == null ? W.time : t; let h = 0;
    for (let i = 0; i < NW; i++) { const v = WV[i]; h += v.A * Math.sin(v.kx * x + v.kz * z - v.w * t + v.ph); }
    return h * W.U.uWaveK.value;
  };
  // near/far: each swell fades out between (near x its wavelength) and (far x its wavelength) from the camera
  W.GLSL.wave = `
    uniform vec4 uWv[${NW}], uWa[${NW}]; uniform float uWaveK, uTime;
    float iwWave(vec2 p, float dist, float near, float far, out vec2 grad){
      float h = 0.0; grad = vec2(0.0);
      for (int i = 0; i < ${NW}; i++) {
        float ph = dot(uWv[i].xy, p) - uWv[i].z * uTime + uWv[i].w, f = 1.0 - smoothstep(uWa[i].y * near, uWa[i].y * far, dist);
        h += uWa[i].x * sin(ph) * f; grad += uWv[i].xy * (uWa[i].x * cos(ph) * f);
      }
      grad *= uWaveK; return h * uWaveK;
    }`;

  // ---------------------------------------------------------------- the ripple map
  /* rg: the slope of a patch of wind-ruffled water (many small waves running mostly one way), b: its height, a: foam
     (a broken, bubbly pattern). It tiles; the shader lays it three times at sizes that never line up. */
  function rippleTex(N) {
    const hgt = new Float32Array(N * N), sx = new Float32Array(N * N), sy = new Float32Array(N * N), rnd = IW.rng(77), d = new Uint8Array(N * N * 4);
    for (let c = 0; c < 72; c++) {
      const a = (rnd() + rnd() + rnd() - 1.5) * 1.5, k = 3 + Math.pow(rnd(), 1.6) * 44, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), kk = Math.hypot(kx, ky); if (kk < 2.5) continue;
      const amp = 1 / Math.pow(kk, 1.55), ph = rnd() * 6.2832, cx = Math.cos(kx * 2 * Math.PI / N), sxn = Math.sin(kx * 2 * Math.PI / N);
      for (let y = 0; y < N; y++) {
        let re = Math.cos(ky * 2 * Math.PI * y / N + ph), im = Math.sin(ky * 2 * Math.PI * y / N + ph); const o = y * N;      // turned a step at a time along the row: no trig inside
        for (let x = 0; x < N; x++) { hgt[o + x] += amp * im; sx[o + x] += amp * kx * re; sy[o + x] += amp * ky * re; const r2 = re * cx - im * sxn; im = im * cx + re * sxn; re = r2; }
      }
    }
    let ms = 0, mh = 0; for (let i = 0; i < N * N; i++) { ms = Math.max(ms, Math.abs(sx[i]), Math.abs(sy[i])); mh = Math.max(mh, Math.abs(hgt[i])); }
    const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (i, j) => IW.hash(((i % P) + P) % P, ((j % P) + P) % P, s);
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, u = x / N, v = y / N;
      let f = 0, a = 0.5; for (let o = 0; o < 5; o++) { const P = 6 << o; f += a * Math.abs(pn(u * P, v * P, P, 201 + o * 7) * 2 - 1); a *= 0.55; }      // cells with bright walls: bubbles
      d[i * 4] = (sx[i] / ms * 0.5 + 0.5) * 255; d[i * 4 + 1] = (sy[i] / ms * 0.5 + 0.5) * 255; d[i * 4 + 2] = (hgt[i] / mh * 0.5 + 0.5) * 255; d[i * 4 + 3] = IW.clamp(1.25 - f * 2.1, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = W.Q.name === 'low' ? 2 : 8; t.needsUpdate = true;
    return t;
  }

  // ---------------------------------------------------------------- the mesh and its shader
  O.init = function () {
    const q = W.Q, rings = q.rings, seg = q.seg, pos = [], idx = [];
    const rad = i => i === 0 ? 0 : 4 * Math.pow(R / 4, i / rings) - 4;      // dense under the camera, stretched toward the horizon
    for (let i = 0; i <= rings; i++) { const r = rad(i); for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    // the islands' sea beds: one small height map each (terrain.js fills them), so the sea knows its depth near land
    const IS = 128, isl = O.islData = new Uint8Array(IS * IS * MAXI), it = O.islTex = new THREE.DataArrayTexture(isl, IS, IS, MAXI);
    it.format = THREE.RedFormat; it.type = THREE.UnsignedByteType; it.minFilter = it.magFilter = THREE.LinearFilter; it.wrapS = it.wrapT = THREE.ClampToEdgeWrapping; it.generateMipmaps = false; it.unpackAlignment = 1; it.needsUpdate = true; O.IS = IS;
    const U = W.shared({ uWv, uWa, uDeep: { value: new THREE.Color() }, uScatter: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, tRip: { value: rippleTex(q.name === 'low' ? 256 : 512) },
      uCam: { value: new V3() }, tIsl: { value: it }, uIsl: { value: Array.from({ length: MAXI }, () => new V4()) }, uSea: { value: new V4(0.5, 0.1, 0, 1) }, uWind: { value: new THREE.Vector2(1, 0) } });
    const m = new THREE.ShaderMaterial({
      uniforms: U, fog: false,
      vertexShader: `uniform vec3 uCam; varying vec3 vW; varying float vDist;
        ${W.GLSL.wave}
        void main(){
          vec3 w = position + vec3(uCam.x, 0.0, uCam.z); float d = length(position.xz); vDist = d;
          vec2 g; w.y = iwWave(w.xz, d, 1.6, 4.8, g);      // the mesh only bends where its rings are close enough to carry the wave
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `precision highp sampler2DArray;
        uniform vec3 uDeep, uScatter, uShallow, uGround, uCloudBot, uCloudTop; uniform sampler2D tRip; uniform sampler2DArray tIsl; uniform vec4 uIsl[${MAXI}];
        uniform vec4 uSea;      // x: wind (wave height), y: foam, z: unused, w: detail
        uniform vec2 uWind;     // the way the wind blows (unit)
        varying vec3 vW; varying float vDist;
        ${W.GLSL.atmo}
        ${W.GLSL.light}
        ${W.GLSL.over}
        ${W.GLSL.shadow}
        ${W.GLSL.wave}
        float seabed(vec2 p){
          float h = -40.0;
          for (int i = 0; i < ${MAXI}; i++) { vec4 I = uIsl[i]; if (I.w < 0.5) continue; vec2 uv = (p - I.xy) * I.z + 0.5;
            if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) h = max(h, textureLod(tIsl, vec3(uv, float(i)), 0.0).r * 50.0 - 40.0); }
          return h;
        }
        void main(){
          vec3 P = vW, v3 = cameraPosition - P; float dist = length(v3); vec3 v = v3 / dist;
          vec2 g; float h = iwWave(P.xz, dist, 22.0, 55.0, g);
          // ripples: three layers of the same map at sizes that never line up, running downwind at their own speeds
          vec2 wd = uWind, wp = vec2(-wd.y, wd.x), q = vec2(dot(P.xz, wd), dot(P.xz, wp));
          vec4 r1 = texture2D(tRip, q / 173.0 - vec2(uTime * 0.021, 0.0));
          vec4 r2 = texture2D(tRip, (mat2(0.966, 0.259, -0.259, 0.966) * q) / 61.0 - vec2(uTime * 0.043, uTime * 0.006));
          vec4 r3 = texture2D(tRip, (mat2(0.94, -0.342, 0.342, 0.94) * q) / 19.0 - vec2(uTime * 0.09, -uTime * 0.01));
          float gust = 0.55 + 0.9 * texture2D(tRip, q / 2900.0 + vec2(uTime * 0.0016, 0.0)).b;      // patches of ruffled and smooth water, a few hundred metres across
          float near = 1.0 - smoothstep(60.0, 700.0, dist);
          vec2 rs = (r1.xy - 0.5) * 1.5 + (r2.xy - 0.5) * 1.1 + (r3.xy - 0.5) * 0.85 * near;
          rs = (wd * rs.x + wp * rs.y) * (0.3 + 0.34 * uSea.x) * gust * uSea.w;
          vec3 n = normalize(vec3(-g.x - rs.x, 1.0, -g.y - rs.y)), nS = normalize(vec3(-g.x - rs.x * 0.35, 1.0, -g.y - rs.y * 0.35));      // nS: a calmer normal for what is mirrored
          float far = smoothstep(150.0, 6000.0, dist);
          // roughness: the slopes too small or too far to draw (Cox and Munk: rougher with the wind)
          float sig2 = (0.004 + 0.022 * uSea.x) * (0.25 + 0.75 * far) * gust, alpha = clamp(sqrt(2.0 * sig2), 0.03, 0.5), sig = sqrt(sig2);
          float ndv = max(dot(nS, v), 0.02);
          float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0 * exp(-2.69 * sig)) / (1.0 + 22.7 * pow(sig, 1.5));
          // what the water mirrors: the sky, and the cloud layer above it
          vec3 rr = reflect(-v, nS); rr.y = abs(rr.y) + 0.02; rr = normalize(rr);
          vec3 refl = iwSky(rr);
          vec2 cq = P.xz + rr.xz * ((uCloudA.x - P.y) / max(rr.y, 0.06));
          float cc = clamp(textureLod(tWeather, (cq - uCloudB.xy) * uCloudA.z + 0.5, 0.0).r + uCloudC.x, 0.0, 1.0);
          float sunVis = iwCloudShadow(P);
          refl = mix(refl, uCloudBot * 1.25 + uCloudTop * 0.35 + uSunCol * 0.2 * (1.0 - uCloudC.y), smoothstep(0.3, 0.85, cc) * 0.8 * smoothstep(0.02, 0.2, rr.y));
          // the water's own colour is what it gives back of the light that reaches it (Ed: sun and sky, 1 on a clear
          // morning), so the same sea is bright turquoise at noon and dark slate at dusk: deep water, or near land the
          // sand showing through and the turquoise over it
          float sunUp = clamp(uSunDir.y * 3.0, 0.0, 1.0), crest = clamp(h / (1.6 * uWaveK + 0.01) * 0.5 + 0.5, 0.0, 1.0);
          vec3 Ed = (uSunCol * (max(uSunDir.y, 0.0) * 0.8 * smoothstep(0.0, 0.3, uSunDir.y) * sunVis) + uZen + uHor * 0.2) * 0.5;      // (a low sun mostly glances off; the light from overhead goes in)
          vec3 body = uDeep * Ed;
          float bed = seabed(P.xz), depth = max(h - bed, 0.0);
          if (bed > -39.0) {
            vec3 sh = vec3(0.56, 0.5, 0.36) * 2.0 * Ed * exp(-depth * vec3(0.5, 0.13, 0.1)) + uShallow * Ed * (1.0 - exp(-depth * 0.3));
            body = mix(sh, body, 1.0 - exp(-depth * 0.085));
          }
          float back = pow(clamp(dot(v.xz, -normalize(uSunDir.xz + 1e-4)) * 0.5 + 0.5, 0.0, 1.0), 3.0);
          body += uScatter * Ed * (0.1 + 0.55 * crest * crest) * (0.5 + 1.3 * back * sunUp) * (1.0 - far * 0.6);
          vec3 col = mix(body, refl, F);
          // the sun's glitter
          vec3 hv = normalize(uSunDir + v); float ndh = max(dot(n, hv), 0.0), ndl = max(dot(n, uSunDir), 0.0), nv = max(dot(n, v), 0.03);
          float a2 = alpha * alpha, dd = ndh * ndh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * dd * dd);
          float Fs = 0.02 + 0.98 * pow(1.0 - max(dot(hv, v), 0.0), 5.0), Vs = 0.5 / mix(2.0 * ndl * nv, ndl + nv, alpha);
          col += min(uSunCol * (3.14159 * D * Fs * Vs * ndl), vec3(90.0)) * sunVis * smoothstep(-0.01, 0.05, uSunDir.y);
          // white water: caps when the wind is up (small flecks, longer across the wind than along it, each trailing
          // a patch of old foam), surf where the sea meets the sand
          float foamTex = r2.a * 0.6 + texture2D(tRip, q / 7.3 + vec2(uTime * 0.03, 0.0)).a * 0.4 * near + 0.4 * (1.0 - near) * r1.a;
          vec2 qc = q / vec2(27.0, 66.0) - vec2(uTime * 0.07, 0.0), qd = mat2(0.891, 0.454, -0.454, 0.891) * q / vec2(17.0, 41.0) - vec2(uTime * 0.09, 0.31);
          float gustP = texture2D(tRip, q / 1310.0 + vec2(0.13, uTime * 0.0011)).b + texture2D(tRip, q / 367.0 - vec2(uTime * 0.004, 0.4)).b - 1.0;      // they come in patches, where the gusts are
          float capN = texture2D(tRip, qc).b * 0.5 + texture2D(tRip, qd).b * 0.5 + (crest - 0.5) * 0.2 + gustP * 0.45;
          float thr = max(0.66, 0.84 - uSea.y * 0.24);
          // how much of a breaking crest is here is a soft patch; the fine foam pattern fills it in from its brightest
          // cells outward, so a cap's edge is lace, not an outline (a hard cut through the big slow patterns shows their texels)
          float capM = smoothstep(thr - 0.07, thr + 0.09, capN), lo = 0.95 - capM * 0.45;
          float caps = pow(capM, 0.7) * smoothstep(lo, lo + 0.3, foamTex + 0.25) + smoothstep(thr - 0.2, thr - 0.03, capN) * smoothstep(0.55, 0.95, foamTex) * 0.2;
          caps = mix(caps, uSea.y * 0.12, smoothstep(2500.0, 9000.0, dist));                       // far off they run together into a paler sea
          float surf = 0.0;
          if (bed > -12.0) {
            float run = sin(depth * 1.15 - uTime * 1.2 + r1.b * 5.0) * 0.5 + 0.5;
            surf = (1.0 - smoothstep(0.0, 1.6, depth)) + smoothstep(0.55, 0.95, run) * (1.0 - smoothstep(1.5, 7.0, depth)) * 0.85;
            surf *= smoothstep(0.2, 0.7, foamTex + 0.35 - depth * 0.03);
          }
          float foam = clamp(max(caps, surf), 0.0, 1.0);
          vec3 white = vec3(0.9, 0.93, 0.95) * iwFlatLight(sunVis);
          col = mix(col, white, foam * (0.6 + 0.3 * foamTex));
          // far out, the same plain sea the sky draws beyond this mesh, so there is no seam at its edge
          vec3 flat3 = mix(uGround, iwSky(normalize(vec3(-v.x, abs(v.y) + 0.02, -v.z))), (0.02 + 0.98 * pow(1.0 - max(v.y, 0.0), 5.0)) * 0.85);
          col = mix(col, flat3, smoothstep(${(R * 0.62).toFixed(1)}, ${(R * 0.97).toFixed(1)}, vDist));
          gl_FragColor = vec4(iwCloudOver(iwHaze(col, cameraPosition, P), dist), 1.0);
        }`
    });
    m.userData.linear = true;
    O.mesh = W.ocean = new THREE.Mesh(g, m); O.mesh.frustumCulled = false; O.mesh.renderOrder = 900;      // after the ships and islands (they hide much of it), before the sky
    W.scene.add(O.mesh);
  };
  O.set = function (m) {
    const s = m.sea, u = O.mesh.material.uniforms;
    setWind(s.dir); W.U.uWaveK.value = s.wind;
    u.uDeep.value.copy(lin(s.deep)); u.uScatter.value.copy(lin(s.scatter)); u.uShallow.value.copy(lin(s.shallow));
    u.uSea.value.set(s.wind, s.foam, 0, 1); u.uWind.value.set(Math.cos(s.dir), Math.sin(s.dir));
  };
  /* terrain.js hands over an island's sea bed: slot i (0..7), its centre and size (m), and height(x, z) */
  O.setIsland = function (i, cx, cz, size, height) {
    if (i >= MAXI) return; const N = O.IS, d = O.islData, o = i * N * N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[o + y * N + x] = IW.clamp((height(cx + (x / (N - 1) - 0.5) * size, cz + (y / (N - 1) - 0.5) * size) + 40) / 50, 0, 1) * 255;
    O.islTex.needsUpdate = true; O.mesh.material.uniforms.uIsl.value[i].set(cx, cz, 1 / size, 1);
  };
  O.clearIslands = function () { for (const v of O.mesh.material.uniforms.uIsl.value) v.set(0, 0, 0, 0); };
  O.frame = function (dt, cam) { O.mesh.material.uniforms.uCam.value.set(cam.x, 0, cam.z); };
})();
