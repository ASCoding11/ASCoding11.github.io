/* Crosswind sky and air (adapted from Ironwing's). The light of a moment is a "mood": where the sun or moon stands and how
   strong it is, how clear the air is, the sea's colours, the cloud layer and the grade. It comes from the hour and the
   weather (S.mood), so any time and weather have one. Setting it bakes the sky (Rayleigh, Mie, ozone) into a small
   texture, sets the haze every surface fades into, the sun and fill lights, and the reflection map. */
(function () {
  'use strict';
  const W = CW.World, S = CW.Sky = {}, V3 = THREE.Vector3, deg = CW.DEG, lin = CW.lin;
  const LW = 256, LH = 96;      // the baked sky: across is the bearing from the sun's, up is sqrt(height)

  // ---------------------------------------------------------------- shared shader text: the sky and the haze
  W.GLSL.atmo = `
    uniform sampler2D tSky;
    uniform vec4 uSkyP;      // x: the sun's bearing (radians), y: sky brightness, z: stars, w: high cloud
    uniform vec4 uFogP;      // x: haze at sea level (per metre), y: 1 / its scale height, z: glow toward the sun
    uniform vec3 uFogK;      // how much of each colour the haze scatters
    uniform vec3 uSunDir, uSunCol;
    vec3 cwSky(vec3 d){
      float a = atan(d.x, d.z) - uSkyP.x;
      return texture2D(tSky, vec2(a * 0.15915494, sqrt(clamp(d.y, 0.0, 1.0)))).rgb * uSkyP.y;
    }
    // how much haze lies along a ray: from height y0, climbing dy per metre, for t metres (the haze thins with height)
    float cwHazeOD(float y0, float dy, float t){
      float e = clamp(uFogP.y * dy * t, -30.0, 30.0);
      float f = abs(e) > 0.002 ? (1.0 - exp(-e)) / e : 1.0 - 0.5 * e;
      return uFogP.x * exp(-uFogP.y * max(y0, 0.0)) * t * f;
    }
    vec3 cwHazeCol(vec3 rd){
      vec3 h = cwSky(normalize(vec3(rd.x, max(rd.y, 0.0) * 0.6 + 0.035, rd.z)));
      float mu = max(dot(rd, uSunDir), 0.0);
      return h + uSunCol * (uFogP.z * 0.25 * mu * mu * mu * mu * mu * mu);
    }
    vec3 cwHaze(vec3 col, vec3 ro, vec3 p){
      vec3 v = p - ro; float t = length(v); vec3 rd = v / max(t, 0.001);
      vec3 T = exp(-cwHazeOD(ro.y, rd.y, t) * uFogK);
      return col * T + cwHazeCol(rd) * (1.0 - T);
    }
    float cwHazeT(vec3 ro, vec3 p){ vec3 v = p - ro; float t = length(v); return exp(-cwHazeOD(ro.y, v.y / max(t, 0.001), t)); }`;
  // the light on something white, matt and facing up (foam, spray): sun (vis: 0 in shadow .. 1) and sky
  W.GLSL.light = `
    uniform vec3 uZen, uHor, uAmb;
    vec3 cwFlatLight(float vis){ return uSunCol * ((max(uSunDir.y, 0.0) * 0.8 + 0.08) * vis) + uAmb; }`;

  // ---------------------------------------------------------------- baking the sky
  const BAKE = `precision highp float; varying vec2 vUv;
    uniform vec3 uSunL;       // the sun in the bake's own frame: bearing 0, so (0, sin el, cos el)
    uniform vec4 uAtm;        // x: haze (Mie) amount, y: ozone, z: the sun's strength, w: how much light scattered more than once
    uniform vec4 uLook;       // x: grey (0 the real blue .. 1 a flat grey), y: dim, zw unused
    uniform vec3 uFloor;      // light the sky never falls below (airglow, at night)
    const float RE = 6360e3, RA = 6420e3, HR = 7994.0, HM = 1200.0, PI = 3.14159265;
    const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6), BO = vec3(0.65e-6, 1.881e-6, 0.085e-6); const float BM = 21e-6;
    vec2 sph(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd), c = dot(ro, ro) - r * r, h = b * b - c; if (h < 0.0) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
    float ozone(float h){ return max(0.0, 1.0 - abs(h - 25e3) / 15e3); }
    void main(){
      float y = vUv.y * vUv.y, a = vUv.x * 6.28318531, c = sqrt(max(0.0, 1.0 - y * y));
      vec3 rd = vec3(c * sin(a), y, c * cos(a)), ro = vec3(0.0, RE + 300.0, 0.0);
      float tmax = sph(ro, rd, RA).y, prev = 0.0, odR = 0.0, odM = 0.0, odO = 0.0; vec3 sR = vec3(0.0), sM = vec3(0.0);
      for (int i = 0; i < 28; i++) {
        float f = float(i + 1) / 28.0, t1 = tmax * f * f, dt = t1 - prev, tm = 0.5 * (t1 + prev); prev = t1;      // short steps low down, where the air is
        vec3 p = ro + rd * tm; float h = length(p) - RE;
        float dR = exp(-h / HR) * dt, dM = exp(-h / HM) * dt, dO = ozone(h) * dt; odR += dR; odM += dM; odO += dO;
        vec2 tg = sph(p, uSunL, RE); if (tg.x > 0.0 && tg.y > 0.0) continue;      // the earth's own shadow
        float sl = sph(p, uSunL, RA).y / 8.0, lR = 0.0, lM = 0.0, lO = 0.0;
        for (int j = 0; j < 8; j++) { vec3 q = p + uSunL * ((float(j) + 0.5) * sl); float hq = length(q) - RE; lR += exp(-hq / HR) * sl; lM += exp(-hq / HM) * sl; lO += ozone(hq) * sl; }
        vec3 att = exp(-(BR * (odR + lR) + BM * 1.1 * uAtm.x * (odM + lM) + BO * uAtm.y * (odO + lO)));
        sR += dR * att; sM += dM * att;
      }
      float mu = dot(rd, uSunL), g = 0.76;
      float pR = 3.0 / (16.0 * PI) * (1.0 + mu * mu);
      float pM = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + mu * mu)) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
      vec3 L = uAtm.z * (sR * BR * pR + sM * BM * uAtm.x * pM);
      // light scattered more than once. The high air stands in clearer sunlight than the low air a setting sun has to
      // cross, and what it scatters down fills the whole sky: the blue overhead at dusk, the grey-pink opposite the sun
      vec3 ph = vec3(0.0, RE + 14000.0, 0.0); vec2 tgh = sph(ph, uSunL, RE);
      if (!(tgh.x > 0.0 && tgh.y > 0.0)) {
        float sl = sph(ph, uSunL, RA).y / 8.0, hR = 0.0, hO = 0.0;
        for (int j = 0; j < 8; j++) { vec3 q = ph + uSunL * ((float(j) + 0.5) * sl); float hq = length(q) - RE; hR += exp(-hq / HR) * sl; hO += ozone(hq) * sl; }
        L += uAtm.z * uAtm.w * exp(-(BR * hR + BO * uAtm.y * hO)) * (1.0 - exp(-BR * odR)) * exp(-BM * uAtm.x * odM * 0.25);
      }
      float l = dot(L, vec3(0.2126, 0.7152, 0.0722));
      L = mix(L, vec3(l) * vec3(0.94, 1.0, 1.08), uLook.x) * uLook.y + uFloor;
      gl_FragColor = vec4(L, 1.0);
    }`;
  let lut = null, bakeMat = null, data = null;
  const E0 = 21;      // the sun's strength in the bake, set so a clear noon sky reads about a tenth of a white card in the sun
  function bake(m) {
    const R = CW.Render, el = m.el, a = m;
    if (!lut) {
      lut = new THREE.WebGLRenderTarget(LW, LH, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
      bakeMat = R.pass(BAKE, { uSunL: { value: new V3() }, uAtm: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector4() }, uFloor: { value: new V3() } }, true);
      W.U.tSky.value = lut.texture;
    }
    const u = bakeMat.uniforms; u.uSunL.value.set(0, Math.sin(el), Math.cos(el));
    u.uAtm.value.set(a.mie, a.ozone == null ? 1 : a.ozone, E0 * a.sky, a.fill == null ? 0.02 : a.fill); u.uLook.value.set(a.grey || 0, a.dim == null ? 1 : a.dim, 0, 0);
    const fl = a.floor || [0, 0, 0]; u.uFloor.value.set(fl[0], fl[1], fl[2]);
    R.blit(bakeMat, lut);
    // read it back once, so JS can ask the sky's colour (fill light, spray and smoke tints, the far sea)
    const raw = new Uint16Array(LW * LH * 4); R.renderer.readRenderTargetPixels(lut, 0, 0, LW, LH, raw);
    data = new Float32Array(LW * LH * 3); const hf = THREE.DataUtils.fromHalfFloat;
    for (let i = 0, j = 0; i < raw.length; i += 4, j += 3) { data[j] = hf(raw[i]); data[j + 1] = hf(raw[i + 1]); data[j + 2] = hf(raw[i + 2]); }
    R.renderer.setRenderTarget(null);
  }
  // the graphics card was reset and the baked pictures went with it: bake this mood's again
  S.rebake = function () { bake(W.mood); S.env(); };
  // the baked sky's colour in a direction (unit vector), bilinear; out: a THREE.Color
  S.at = function (d, out) {
    out = out || new THREE.Color(); if (!data) return out.setRGB(0.3, 0.4, 0.6);
    let u = (Math.atan2(d.x, d.z) - W.U.uSkyP.value.x) / (2 * Math.PI); u -= Math.floor(u);
    const v = Math.sqrt(CW.clamp(d.y, 0, 1)), fx = u * LW - 0.5, fy = CW.clamp(v * LH - 0.5, 0, LH - 1);
    const x0 = Math.floor(fx), y0 = Math.min(LH - 2, Math.floor(fy)), tx = fx - x0, ty = fy - y0, xa = ((x0 % LW) + LW) % LW, xb = (xa + 1) % LW;
    const k = W.U.uSkyP.value.y, P = (x, y, c) => data[(y * LW + x) * 3 + c];
    const ch = c => (P(xa, y0, c) * (1 - tx) + P(xb, y0, c) * tx) * (1 - ty) + (P(xa, y0 + 1, c) * (1 - tx) + P(xb, y0 + 1, c) * tx) * ty;
    return out.setRGB(ch(0) * k, ch(1) * k, ch(2) * k);
  };
  const rc = new THREE.Color(), rd = new V3();
  // the sky's average over a cone of bearings at one height (for the fill light and the clouds' own ambient)
  function ring(y, out) { const c = rc, d = rd, r = Math.sqrt(1 - y * y); out.setRGB(0, 0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; S.at(d.set(Math.sin(a) * r, y, Math.cos(a) * r), c); out.r += c.r / 12; out.g += c.g / 12; out.b += c.b / 12; } return out; }

  // ---------------------------------------------------------------- the sky itself: one triangle behind everything
  const SKY_FS = () => `varying vec3 vRay;
    uniform vec4 uDisc;       // x: cos of the sun disc's radius, y: its brightness, z: glare, w: 1 = this light is the moon
    uniform vec3 uSeaFar; uniform float uTime; uniform sampler2D tCirrus; uniform vec4 uCir;      // uCir: xy drift, z: 1 / tile, w: height
    ${W.GLSL.atmo}
    ${W.GLSL.over}
    float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(h13(vec3(i, 1.0)), h13(vec3(i + vec2(1.0, 0.0), 1.0)), u.x), mix(h13(vec3(i + vec2(0.0, 1.0), 1.0)), h13(vec3(i + vec2(1.0, 1.0), 1.0)), u.x), u.y); }
    vec3 stars(vec3 rd){
      vec3 p = rd * 190.0, c = floor(p), f = p - c, h = h33(c);
      float on = step(0.9, h13(c + 7.1)), b = pow(h13(c + 3.3), 7.0) * 5.0 + 0.12, d = length(f - (0.2 + 0.6 * h));
      float tw = 0.8 + 0.2 * sin(uTime * (2.0 + 5.0 * h.x) + h.y * 40.0);
      return vec3(0.95 + 0.1 * h.z, 0.95, 0.9 + 0.25 * h.x) * (on * b * tw * smoothstep(0.2, 0.0, d));
    }
    void main(){
      vec3 rd = normalize(vRay), col; float mu = dot(rd, uSunDir);
      if (rd.y >= 0.0) {
        col = cwSky(rd);
        if (uSkyP.z > 0.0) col += stars(rd) * (uSkyP.z * 0.02 * smoothstep(0.02, 0.3, rd.y));
        // the light itself: a disc with a darker limb, and the glare round it
        float disc = smoothstep(uDisc.x, uDisc.x + (1.0 - uDisc.x) * 0.12, mu);
        if (uDisc.w > 0.5) {      // the moon: grey seas on a pale disc
          vec3 e1 = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0))), e2 = cross(e1, uSunDir); vec2 q = vec2(dot(rd, e1), dot(rd, e2)) / sqrt(max(1e-6, 1.0 - uDisc.x * uDisc.x));
          float seas = smoothstep(0.42, 0.62, vn(q * 2.3 + 3.7) * 0.6 + vn(q * 5.1) * 0.4);
          col = mix(col, uSunCol * uDisc.y * (1.0 - 0.38 * seas) * (0.75 + 0.25 * sqrt(max(0.0, 1.0 - dot(q, q)))), disc);
          col += uSunCol * uDisc.z * (pow(max(mu, 0.0), 3000.0) * 1.2 + pow(max(mu, 0.0), 180.0) * 0.1);
        } else {
          float limb = sqrt(clamp((mu - uDisc.x) / (1.0 - uDisc.x), 0.0, 1.0));
          col += uSunCol * uDisc.y * disc * (0.55 + 0.45 * limb);
          col += uSunCol * uDisc.z * (pow(max(mu, 0.0), 1400.0) * 2.2 + pow(max(mu, 0.0), 120.0) * 0.22 + pow(max(mu, 0.0), 12.0) * 0.03);
        }
        // a thin sheet of high cloud, far above the layer the aircraft fly in
        if (uSkyP.w > 0.0) {
          vec2 q = (cameraPosition.xz + rd.xz * ((uCir.w - cameraPosition.y) / max(rd.y, 0.03))) * uCir.z + uCir.xy;
          float c = texture2D(tCirrus, q).r * 0.75 + texture2D(tCirrus, q * 2.7 + 0.31).r * 0.25;
          float thr = 0.8 - 0.42 * uSkyP.w, a = smoothstep(thr, thr + 0.3, c) * smoothstep(0.02, 0.2, rd.y);      // streaks with clear sky between them
          vec3 lit = uSunCol * (0.22 + 0.5 * pow(max(mu, 0.0), 5.0) + 1.2 * pow(max(mu, 0.0), 40.0)) + cwSky(vec3(0.0, 1.0, 0.0)) * 0.55;
          col = mix(col, lit, a * 0.75);
        }
        // in thick air the sky at the horizon is as deep in the murk as the ground far off: without this a dark line stands there
        float thick = smoothstep(0.00007, 0.00015, uFogP.x);
        if (thick > 0.0) col = mix(col, cwHaze(col, cameraPosition, cameraPosition + rd * 9.0e4), thick);
      } else {
        // the sea beyond the drawn one: a flat plane to the horizon, reflecting the sky and sinking into the haze
        float t = cameraPosition.y / max(-rd.y, 1e-4);
        float F = 0.02 + 0.98 * pow(1.0 - max(-rd.y, 0.0), 5.0);
        col = mix(uSeaFar, cwSky(vec3(rd.x, -rd.y, rd.z)), F * 0.85);
        col = cwHaze(col, cameraPosition, cameraPosition + rd * min(t, 3.0e5));
      }
      gl_FragColor = vec4(cwCloudOver(col, 1.0e7), 1.0);      // the whole of the cloud layer lies in front of the sky
    }`;
  function cirrusTex() {
    // wisps drawn out along one direction: stretched noise, bent by a slower noise, with a soft cut
    const N = 256, d = new Uint8Array(N * N);
    const pn = (x, y, P, Q, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (i, j) => W.hash(((i % P) + P) % P, ((j % Q) + Q) % Q, s);
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, wx = pn(u * 4, v * 4, 4, 4, 61) - 0.5, wy = pn(u * 4, v * 4, 4, 4, 67) - 0.5;
      let n = 0, a = 0.5, t = 0; for (let o = 0; o < 4; o++) { const P = 3 << o; n += a * pn((u + wx * 0.16) * P, (v + wy * 0.16) * P * 4, P, P * 4, 71 + o * 13); t += a; a *= 0.55; }      // (four times finer across than along)
      const big = pn(u * 3, v * 3, 3, 3, 83);
      d[y * N + x] = CW.clamp((n / t) * 0.75 + big * 0.45 - 0.1, 0, 1) * 255;
    }
    const tx = new THREE.DataTexture(d, N, N, THREE.RedFormat); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true; return tx;
  }
  S.init = function () {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const m = new THREE.ShaderMaterial({
      uniforms: W.shared({ uDisc: { value: new THREE.Vector4(0.99994, 40, 1, 0) }, uSeaFar: { value: new THREE.Color() }, tCirrus: { value: cirrusTex() }, uCir: { value: new THREE.Vector4(0, 0, 1 / 60000, 9000) },
        uCamR: { value: new V3() }, uCamU: { value: new V3() }, uCamF: { value: new V3() } }),
      vertexShader: `uniform vec3 uCamR, uCamU, uCamF; varying vec3 vRay; void main(){ vRay = uCamF + uCamR * position.x + uCamU * position.y; gl_Position = vec4(position.xy, 0.9999995, 1.0); }`,
      fragmentShader: SKY_FS(), depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: false
    });
    m.userData.linear = true;
    S.mesh = new THREE.Mesh(g, m); S.mesh.frustumCulled = false; S.mesh.renderOrder = 1000;      // after everything solid, so it only fills what is left
    S.mesh.onBeforeRender = function (rr, sc, c) {      // the view's corners, for whichever camera is drawing
      const t = Math.tan(c.fov * deg / 2), U = m.uniforms;
      U.uCamR.value.setFromMatrixColumn(c.matrixWorld, 0).multiplyScalar(t * c.aspect); U.uCamU.value.setFromMatrixColumn(c.matrixWorld, 1).multiplyScalar(t); U.uCamF.value.setFromMatrixColumn(c.matrixWorld, 2).negate();
    };
    S.mesh.name = 'sky'; W.scene.add(S.mesh); W.sky = S.mesh;
  };

  // ---------------------------------------------------------------- the mood of an hour and a weather
  // keys by the sun's height in degrees: what a clear day looks like then
  const KEYS = [
    { el: 2,  col: '#ff8a48', i: 1.8, sky: 1.4,  ozone: 0.7, fill: 0.065, glow: 1.0, k: [0.76, 1, 1.32], hemi: 0.5, exp: 1.34, con: 1.08, sat: 1.1,  lo: [0.95, 0.98, 1.09], hi: [1.07, 1.0, 0.91], vig: 0.3, bloom: 0.1,  cirrus: 0.8 },
    { el: 6,  col: '#ffb277', i: 2.3, sky: 1.25, ozone: 0.7, fill: 0.055, glow: 0.75, k: [0.78, 1, 1.3], hemi: 0.5, exp: 1.22, con: 1.07, sat: 1.08, lo: [0.96, 0.99, 1.07], hi: [1.06, 1.0, 0.93], vig: 0.28, bloom: 0.09, cirrus: 0.65 },
    { el: 20, col: '#ffe9cc', i: 2.6, sky: 1.05, ozone: 1,   fill: 0.025, glow: 0.3, k: [0.8, 1, 1.27],  hemi: 0.46,  exp: 0.92, con: 1.06, sat: 0.99, lo: [0.98, 1.0, 1.04], hi: [1.03, 1.0, 0.96], vig: 0.22, bloom: 0.06, cirrus: 0.35 },
    { el: 48, col: '#fff4e3', i: 2.9, sky: 1,    ozone: 1,   fill: 0.02,  glow: 0.15, k: [0.82, 1, 1.25], hemi: 0.45, exp: 0.88, con: 1.06, sat: 0.98, lo: [0.99, 1.0, 1.03], hi: [1.02, 1.0, 0.97], vig: 0.2, bloom: 0.05, cirrus: 0.25 }
  ];
  const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  const sunAt = {}, ca = new THREE.Color(), cb = new THREE.Color();
  // w: { hour, cover, vis, base, top, rain, storm, wind }; above: 0 under the cloud deck .. 1 over it
  S.mood = function (w, above) {
    const s = CW.sunAt(w.hour, sunAt.dir ? sunAt : Object.assign(sunAt, { dir: {} })), eld = s.el / deg;
    const grey = CW.smooth(0.55, 0.97, w.cover) * (1 - above), storm = w.storm * (1 - above);
    const az = Math.atan2(s.dir.x, s.dir.z);
    let m;
    if (s.moon) {
      m = { el: s.el, az, col: '#a9bedd', i: 0.09, moon: true, stars: 1, sky: 0.034, ozone: 1, fill: 0.02, floor: [0.0022, 0.0028, 0.0045], glow: 0.3, k: [0.9, 1, 1.15], hemi: 0.2, exp: 6.8, con: 1.05, sat: 0.62, lo: [0.92, 0.98, 1.14], hi: [0.99, 1.0, 1.04], vig: 0.34, bloom: 0.11, cirrus: 0.25, night: 1 };
    } else {
      let a = KEYS[0], b = KEYS[0], t = 0;
      for (let i = 1; i < KEYS.length; i++) if (eld > KEYS[i - 1].el) { a = KEYS[i - 1]; b = KEYS[i]; t = CW.clamp((eld - a.el) / (b.el - a.el), 0, 1); }
      m = {}; for (const k in a) m[k] = k === 'col' ? '#' + ca.set(a.col).lerp(cb.set(b.col), t).getHexString() : mix(a[k], b[k], t);
      m.el = s.el; m.az = az; m.night = CW.smooth(7, 1.5, eld) * 0.55;      // lamps come on as the sun goes
    }
    m.grey = grey * (m.moon ? 0.3 : 0.82); m.mie = CW.lerp(CW.clamp(35000 / w.vis, 0.75, 1.8), 2.4, grey);
    if (grey > 0) {
      m.i *= 1 - 0.62 * grey - 0.18 * storm; m.sky *= 1 - 0.12 * grey - 0.33 * storm; m.hemi += 0.22 * grey; m.exp *= 1 + 0.18 * grey + 0.14 * storm;
      m.sat *= 1 - 0.18 * grey; m.glow *= 1 - 0.9 * grey; m.k = mix(m.k, [0.96, 1, 1.07], grey); m.hi = mix(m.hi, [1, 1, 1.01], grey); m.lo = mix(m.lo, [0.97, 1, 1.04], grey);
    }
    m.dim = 1 - 0.25 * storm;
    // haze: its strength from the visibility, its depth thinner when it is thick, so that there is clear air on top
    m.fogD = (1.5 + 1.2 * CW.smooth(30000, 5000, w.vis)) / w.vis; m.fogH = CW.clamp(w.vis / 24 + 200, 320, 1500);
    if (w.vis < 9000) m.fogH = Math.max(320, w.top * 0.45);
    m.clouds = { cover: w.cover, type: w.storm > 0.5 ? 0.95 : w.cover > 0.85 ? 0.3 : 0.62, base: w.base, top: w.top, cirrus: w.cover < 0.8 ? m.cirrus : 0, dark: w.storm * 0.6, rain: w.rain, sigma: w.storm > 0.5 ? 0.06 : 0.045 };
    return m;
  };
  const cA = new THREE.Color(), cB = new THREE.Color(), cC = new THREE.Color(), up = new V3(0, 1, 0);
  S.set = function (m) {
    const U = W.U, el = m.el, az = m.az;
    W.mood = m;
    W.sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
    U.uSunDir.value.copy(W.sunDir); U.uSkyP.value.set(az, 1, (m.stars || 0) * (1 - CW.smooth(0.3, 0.8, m.clouds.cover)), m.clouds.cirrus || 0);
    const sc = lin(m.col); U.uSunCol.value.copy(sc).multiplyScalar(m.i);
    U.uFogP.value.set(m.fogD, 1 / m.fogH, m.glow, 0); U.uFogK.value.fromArray(m.k);
    bake(m);
    S.at(up, U.uZen.value); ring(0.03, U.uHor.value);
    const vis = 1 - 0.7 * CW.smooth(0.45, 0.9, m.clouds.cover), sunK = (Math.max(Math.sin(el), 0) * 0.8 + 0.08) * vis * 0.5;
    cC.copy(U.uSunCol.value).multiplyScalar(sunK); cC.r += U.uZen.value.r * 0.4 + U.uHor.value.r * 0.25; cC.g += U.uZen.value.g * 0.4 + U.uHor.value.g * 0.25; cC.b += U.uZen.value.b * 0.4 + U.uHor.value.b * 0.25;
    U.uGround.value.copy(lin('#10374c')).add(cA.copy(lin('#1d6a74')).multiplyScalar(0.12)).multiply(cC);
    const su = S.mesh.material.uniforms; su.uSeaFar.value.copy(U.uGround.value);
    su.uDisc.value.set(m.moon ? Math.cos(1.0 * deg) : Math.cos(0.55 * deg), m.moon ? 6 : 42 * (1 - (m.grey || 0)), (m.moon ? 1.4 : 0.5 + 0.5 * CW.smooth(3 * deg, 20 * deg, el)) * (1 - (m.grey || 0)), m.moon ? 1 : 0);
    W.sun.color.copy(sc); W.sun.intensity = m.i; W.innerSun.color.copy(sc); W.innerSun.intensity = m.i;
    ring(0.5, cB);
    // a low sun leaves flat ground nearly unlit and the bare sky fill is dim and blue: the eye still sees warm fields
    const low = m.moon ? 0 : 1 - CW.smooth(7 * deg, 18 * deg, el); cB.lerp(cA.copy(U.uSunCol.value).multiplyScalar(0.4), 0.45 * low);
    { const y = cB.r * 0.2126 + cB.g * 0.7152 + cB.b * 0.0722; cB.lerp(cA.setRGB(y, y, y), 0.6); }
    W.hemi.color.copy(cB); // what comes back up is from sunlit grass and soil, so the shade is filled warm from below (at night, the sea's blue)
    if (m.moon) W.hemi.groundColor.copy(U.uGround.value).multiplyScalar(1.6);
    else W.hemi.groundColor.copy(lin('#7c7452')).multiply(cA.copy(U.uSunCol.value).multiplyScalar((Math.max(Math.sin(el), 0) * 0.8 + 0.12) * vis).add(cC.copy(U.uZen.value).multiplyScalar(0.6))).multiplyScalar(1.5); W.hemi.intensity = m.hemi + 0.55 * low;
    W.innerHemi.color.copy(cB); W.innerHemi.groundColor.copy(W.hemi.groundColor); W.innerHemi.intensity = W.hemi.intensity;
    U.uCloudTop.value.copy(cB).lerp(U.uZen.value, 0.5); U.uCloudBot.value.copy(U.uHor.value).multiplyScalar(0.68).add(cC.copy(U.uGround.value).multiplyScalar(0.8));
    { const cov = CW.clamp((m.clouds.cover - 0.45) * 1.8, 0, 0.95), A = U.uAmb.value.setRGB(0, 0, 0); let ws = 0;
      for (const h of [0.15, 0.4, 0.65, 0.9]) { ring(h, cA); A.r += cA.r * h; A.g += cA.g * h; A.b += cA.b * h; ws += h; }
      A.multiplyScalar((1 - cov) / ws);
      cA.copy(U.uCloudBot.value).add(U.uCloudTop.value).multiplyScalar(0.55 * cov); A.add(cA); cA.copy(U.uSunCol.value).multiplyScalar(0.1 * (1 - cov) * cov); A.add(cA);
      cA.copy(W.hemi.color).multiplyScalar(W.hemi.intensity); A.add(cA); }
    CW.Render.grade(m);
    U.uEmis.value = 2.6 / Math.pow(m.exp, 0.72);
    U.uNight.value = m.night;
  };
  // what metal and glass reflect and what lights the shade: the baked sky above (greyed by the cloud cover), the sea below
  let envRT = null, envScene = null, envMat = null;
  S.env = function () {
    if (!envScene) {
      envMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: W.shared({ uSeaFar: S.mesh.material.uniforms.uSeaFar, uLand: { value: W.hemi.groundColor }, uCover: { value: 0 } }),
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vD; uniform vec3 uSeaFar, uLand, uCloudBot, uCloudTop; uniform float uCover; ${W.GLSL.atmo}
          void main(){ vec3 d = normalize(vD); vec3 c = cwSky(vec3(d.x, abs(d.y), d.z));
            vec3 cl = (uCloudBot + uCloudTop) * 0.55 + uSunCol * 0.1 * (1.0 - uCover);
            c = mix(c, cl, uCover * smoothstep(0.0, 0.25, d.y));
            c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.5);      // what lights the shade is greyer than the sky looks
            c += uSunCol * (pow(max(dot(d, uSunDir), 0.0), 600.0) * 6.0 * (1.0 - uCover));
            if (d.y < 0.0) c = mix(mix(uSeaFar * 1.6, uLand, 0.75), c * 0.6, pow(1.0 + d.y, 6.0));
            gl_FragColor = vec4(c, 1.0); }` });
      envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), envMat));
    }
    const c = W.mood.clouds; envMat.uniforms.uCover.value = CW.clamp((c.cover - 0.45) * 1.8, 0, 0.95);
    const pm = new THREE.PMREMGenerator(W.renderer); if (envRT) envRT.dispose();
    envRT = pm.fromScene(envScene, 0, 1, 1000); W.scene.environment = envRT.texture; W.inner.environment = envRT.texture; pm.dispose(); W.renderer.setRenderTarget(null);
  };
  S.frame = function (dt, cam) { const m = S.mesh.material.uniforms; m.uCir.value.x = W.time * 0.0000035; m.uCir.value.y = W.time * 0.0000012; };
})();
