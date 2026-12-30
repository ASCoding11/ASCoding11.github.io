/* Crosswind water (adapted from Ironwing's ocean): the sea round the camera, with swell, wind ripples, the sky and cloud
   it mirrors, the sun's glitter, shallows and surf from the terrain's own heights, whitecaps; and the lakes and river. */
(function () {
  'use strict';
  const W = CW.World, O = CW.Water = {}, V3 = THREE.Vector3, V4 = THREE.Vector4;
  const NW = 6, R = 45000;
  // the swells: bearing off the wind (radians), wavelength (m), height (m at wind 1), phase
  const SWELL = [[0.0, 210, 0.62, 0.0], [0.45, 135, 0.42, 1.7], [-0.55, 88, 0.34, 4.1], [1.05, 57, 0.3, 2.6], [-1.2, 36, 0.24, 5.3], [0.2, 23, 0.17, 0.9]];
  const WV = SWELL.map(() => ({ kx: 0, kz: 0, w: 0, A: 0, ph: 0, L: 1 }));
  const uWv = { value: SWELL.map(() => new V4()) }, uWa = { value: SWELL.map(() => new V4()) };
  function setWind(dir) {
    SWELL.forEach(([off, L, A, ph], i) => {
      const k = 2 * Math.PI / L, a = dir + off, v = WV[i];
      v.kx = k * Math.cos(a); v.kz = k * Math.sin(a); v.w = Math.sqrt(9.81 * k); v.A = A; v.ph = ph; v.L = L;
      uWv.value[i].set(v.kx, v.kz, v.w, v.ph); uWa.value[i].set(A, L, A * k, 0);
    });
  }
  setWind(0.5);
  // near/far: each swell fades out between (near x its wavelength) and (far x its wavelength) from the camera
  W.GLSL.wave = `
    uniform vec4 uWv[${NW}], uWa[${NW}]; uniform float uWaveK, uTime;
    float cwWave(vec2 p, float dist, float near, float far, out vec2 grad){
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
    const hgt = new Float32Array(N * N), sx = new Float32Array(N * N), sy = new Float32Array(N * N), rnd = CW.rand(77), d = new Uint8Array(N * N * 4);
    for (let c = 0; c < 72; c++) {
      const a = (rnd() + rnd() + rnd() - 1.5) * 1.5, k = 3 + Math.pow(rnd(), 1.6) * 44, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), kk = Math.hypot(kx, ky); if (kk < 2.5) continue;
      const amp = 1 / Math.pow(kk, 1.55), ph = rnd() * 6.2832, cx = Math.cos(kx * 2 * Math.PI / N), sxn = Math.sin(kx * 2 * Math.PI / N);
      for (let y = 0; y < N; y++) {
        let re = Math.cos(ky * 2 * Math.PI * y / N + ph), im = Math.sin(ky * 2 * Math.PI * y / N + ph); const o = y * N;      // turned a step at a time along the row: no trig inside
        for (let x = 0; x < N; x++) { hgt[o + x] += amp * im; sx[o + x] += amp * kx * re; sy[o + x] += amp * ky * re; const r2 = re * cx - im * sxn; im = im * cx + re * sxn; re = r2; }
      }
    }
    let ms = 0, mh = 0; for (let i = 0; i < N * N; i++) { ms = Math.max(ms, Math.abs(sx[i]), Math.abs(sy[i])); mh = Math.max(mh, Math.abs(hgt[i])); }
    const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (i, j) => W.hash(((i % P) + P) % P, ((j % P) + P) % P, s);
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, u = x / N, v = y / N;
      let f = 0, a = 0.5; for (let o = 0; o < 5; o++) { const P = 6 << o; f += a * Math.abs(pn(u * P, v * P, P, 201 + o * 7) * 2 - 1); a *= 0.55; }      // cells with bright walls: bubbles
      d[i * 4] = (sx[i] / ms * 0.5 + 0.5) * 255; d[i * 4 + 1] = (sy[i] / ms * 0.5 + 0.5) * 255; d[i * 4 + 2] = (hgt[i] / mh * 0.5 + 0.5) * 255; d[i * 4 + 3] = CW.clamp(1.25 - f * 2.1, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = W.Q.name === 'low' ? 2 : 8; t.needsUpdate = true;
    return t;
  }

  const SEABED = `uniform sampler2D tHeight; uniform vec4 uDom;      // the terrain's own heights: x, z of the first sample, 1 / spacing, samples a side
        float seabed(vec2 p){
          vec2 g = (p - uDom.xy) * uDom.z; if (g.x < 0.0 || g.y < 0.0 || g.x >= uDom.w - 1.0 || g.y >= uDom.w - 1.0) return -40.0;
          ivec2 i = ivec2(g); vec2 f = g - vec2(i);
          float a = texelFetch(tHeight, i, 0).r, b = texelFetch(tHeight, i + ivec2(1, 0), 0).r, c = texelFetch(tHeight, i + ivec2(0, 1), 0).r, d = texelFetch(tHeight, i + ivec2(1, 1), 0).r;
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }`;

  O.init = function () {
    const q = W.Q, rings = q.rings, seg = q.seg, pos = [], idx = [];
    const rad = i => i === 0 ? 0 : 4 * Math.pow(R / 4, i / rings) - 4;
    for (let i = 0; i <= rings; i++) { const r = rad(i); for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const U = W.shared({ uWv, uWa, uDeep: { value: CW.lin('#0c2f45') }, uScatter: { value: CW.lin('#17606e') }, uShallow: { value: CW.lin('#3F8A8C') }, tRip: { value: rippleTex(q.name === 'low' ? 256 : 512) },
      uCam: { value: new V3() }, uSea: { value: new V4(0.5, 0.1, 0, 1) }, uWind: { value: new THREE.Vector2(1, 0) }, tHeight: W.U.tHeight, uDom: W.U.uDom });
    const make = inland => { const m = new THREE.ShaderMaterial({
      uniforms: U, fog: false, defines: inland ? { INLAND: 1 } : {},
      vertexShader: `uniform vec3 uCam; varying vec3 vW; varying float vDist;
        ${W.GLSL.wave}
        ${SEABED}
        void main(){
        #ifdef INLAND
          vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; float d = distance(w.xz, cameraPosition.xz); vDist = 0.0;
        #else
          vec3 w = position + vec3(uCam.x, 0.0, uCam.z); float d = length(position.xz); vDist = d;
          vec2 g; w.y = cwWave(w.xz, d, 1.6, 4.8, g) * smoothstep(-1.0, -12.0, seabed(w.xz));      // no swell into the beach
        #endif
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `        uniform vec3 uDeep, uScatter, uShallow, uGround, uCloudBot, uCloudTop; uniform sampler2D tRip;
        uniform vec4 uSea;      // x: wind (wave height), y: foam, z: unused, w: detail
        uniform vec2 uWind;     // the way the wind blows (unit)
        varying vec3 vW; varying float vDist;
        ${W.GLSL.atmo}
        ${W.GLSL.light}
        ${W.GLSL.over}
        ${W.GLSL.shadow}
        ${W.GLSL.wave}
        ${SEABED}
        void main(){
          vec3 P = vW, v3 = cameraPosition - P; float dist = length(v3); vec3 v = v3 / dist;
          vec2 g; float h = cwWave(P.xz, dist, 22.0, 55.0, g);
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
          vec3 refl = cwSky(rr);
          vec2 cq = P.xz + rr.xz * ((uCloudA.x - P.y) / max(rr.y, 0.06));
          float cc = clamp(textureLod(tWeather, (cq - uCloudB.xy) * uCloudA.z + 0.5, 0.0).r + uCloudC.x, 0.0, 1.0);
          float sunVis = cwCloudShadow(P);
          refl = mix(refl, uCloudBot * 1.25 + uCloudTop * 0.35 + uSunCol * 0.2 * (1.0 - uCloudC.y), smoothstep(0.3, 0.85, cc) * 0.8 * smoothstep(0.02, 0.2, rr.y));
          // the water's own colour is what it gives back of the light that reaches it (Ed: sun and sky, 1 on a clear
          // morning), so the same sea is bright turquoise at noon and dark slate at dusk: deep water, or near land the
          // sand showing through and the turquoise over it
          float sunUp = clamp(uSunDir.y * 3.0, 0.0, 1.0), crest = clamp(h / (1.6 * uWaveK + 0.01) * 0.5 + 0.5, 0.0, 1.0);
          vec3 Ed = (uSunCol * (max(uSunDir.y, 0.0) * 0.8 * smoothstep(0.0, 0.3, uSunDir.y) * sunVis) + uZen + uHor * 0.2) * 0.5;      // (a low sun mostly glances off; the light from overhead goes in)
          vec3 body = uDeep * Ed;
          #ifdef INLAND
          float bed = -40.0, depth = 30.0;
          rs *= 0.45; n = normalize(vec3(-rs.x, 1.0, -rs.y)); nS = normalize(vec3(-rs.x * 0.35, 1.0, -rs.y * 0.35));
        #else
          float bed = seabed(P.xz), depth = max(h - bed, 0.0);
        #endif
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
        #ifdef INLAND
          foam = 0.0;
        #endif
          vec3 white = vec3(0.9, 0.93, 0.95) * cwFlatLight(sunVis);
          col = mix(col, white, foam * (0.6 + 0.3 * foamTex));
          // far out, the same plain sea the sky draws beyond this mesh, so there is no seam at its edge
          vec3 flat3 = mix(uGround, cwSky(normalize(vec3(-v.x, abs(v.y) + 0.02, -v.z))), (0.02 + 0.98 * pow(1.0 - max(v.y, 0.0), 5.0)) * 0.85);
          col = mix(col, flat3, smoothstep(${(R * 0.62).toFixed(1)}, ${(R * 0.97).toFixed(1)}, vDist));
          gl_FragColor = vec4(cwCloudOver(cwHaze(col, cameraPosition, P), dist), 1.0);
        }`
    }); m.userData.linear = true; return m; };
    O.mat = make(false);
    O.mesh = new THREE.Mesh(g, O.mat); O.mesh.frustumCulled = false; O.mesh.renderOrder = 900; O.mesh.name = 'sea'; W.scene.add(O.mesh);
    inland(make(true));
  };
  // lakes: flat ovals at their own height. The river: a ribbon that falls with its bed
  function inland(mat) {
    const pos = [], idx = [];
    for (const k of CW.LAND.lakes) {
      const n = 72, o = pos.length / 3, c = Math.cos(k.rot), s = Math.sin(k.rot);
      pos.push(k.x, k.y, k.z);
      for (let i = 0; i < n; i++) { const a = i / n * CW.TAU, u = Math.cos(a) * k.rx * 1.03, v = Math.sin(a) * k.rz * 1.03; pos.push(k.x + u * c - v * s, k.y, k.z + u * s + v * c); }
      for (let i = 0; i < n; i++) idx.push(o, o + 1 + (i + 1) % n, o + 1 + i);
    }
    const L = CW.LAND.river;
    for (let i = 1; i < L.length; i++) {
      const A = L[i - 1], B = L[i], dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), n = Math.max(2, Math.round(len / 60)), o = pos.length / 3;
      for (let j = 0; j <= n; j++) { const t = j / n, x = A[0] + dx * t, z = A[1] + dz * t, y = A[2] + (B[2] - A[2]) * t + 0.05, w = A[3] + (B[3] - A[3]) * t + 10, nx = -dz / len * w, nz = dx / len * w; pos.push(x + nx, y, z + nz, x - nx, y, z - nz); }
      for (let j = 0; j < n; j++) { const a = o + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    mat.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, mat); m.renderOrder = 890; m.name = 'lakes and river'; W.scene.add(m);
  }
  O.set = function (w) {
    const k = CW.kt(w.wind), wind = CW.clamp(0.25 + k * 0.045, 0.3, 1.8), u = O.mat.uniforms;
    // (the swell's own frame: angle from +x toward +z; the wind blows from w.from)
    setWind(Math.atan2(Math.cos(w.from), -Math.sin(w.from))); W.U.uWaveK.value = wind;
    u.uSea.value.set(wind, CW.smooth(12, 30, k), 0, 1); u.uWind.value.set(-Math.sin(w.from), Math.cos(w.from));
  };
  O.frame = function (dt, cam) { O.mat.uniforms.uCam.value.set(cam.x, 0, cam.z); };
})();
