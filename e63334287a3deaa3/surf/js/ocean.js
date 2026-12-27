/*
 * Greenroom: the water. One surface from the flats in front, up the face, over the lip and out to the horizon, bent into shape on the graphics card from
 * the same table the physics reads (SF.TAB), so the water you see is the water you ride. Then the white: spray, the foam ball, and the board's own wake.
 *
 *   const o = new SF.Ocean(scene, q);  o.wave(W);  o.update(S, t, dt, camera, at, surfer);  o.burst(kind, S, at)
 */
(function () {
  'use strict';
  const SF = window.SF, T = window.THREE, { clamp, lerp, smooth, rng, NV, NB } = SF, TAU = Math.PI * 2;

  // the wave, in shader code: the twin of stage(), prof() and point() in core.js. Change one, change both (tests/wave.test.js compares them)
  const WAVE = `
    uniform highp sampler2D uTab, uDat; uniform float uWT, uDN, uDir, uSpd;
    vec4 datAt(float x) { float u = clamp(x + ${SF.X0.toFixed(1)}, 0.0, uDN - 1.001); int i = int(u); return mix(texelFetch(uDat, ivec2(i, 0), 0), texelFetch(uDat, ivec2(i + 1, 0), 0), fract(u)); } // tb, H, hol, off
    float opAt(float x) { float u = clamp(x + ${SF.X0.toFixed(1)}, 0.0, uDN - 1.001); int i = int(u); return mix(texelFetch(uDat, ivec2(i, 1), 0).x, texelFetch(uDat, ivec2(i + 1, 1), 0).x, fract(u)); } // how long the tube stays open
    float stageAt(float tau, float H, float O) {
      if (tau <= -9.0) return 0.0; if (tau < -2.7) return (tau + 9.0) / 6.3; if (tau < -0.75) return 1.0 + (tau + 2.7) / 1.95; if (tau < 0.0) return 2.0 + (tau + 0.75) / 0.75;
      float R = sqrt(H / 3.3); if (tau < 0.36 * R) return 3.0 + tau / (0.36 * R); if (tau < 0.72 * R) return 4.0 + (tau - 0.36 * R) / (0.36 * R); if (tau < O) return 5.0 + (tau - 0.72 * R) / (O - 0.72 * R);
      tau -= O; if (tau < 0.5) return 6.0 + tau / 0.5; if (tau < 4.0) return 7.0 + (tau - 0.5) / 3.5; return min(9.0, 8.0 + (tau - 4.0) / 11.0); }
    vec4 profAt(float v, float b, float hol) {
      float u = clamp(v, 0.0, 1.0) * ${(NV - 1).toFixed(1)}; int i = min(${NV - 2}, int(u)); float f = u - float(i), w = clamp(b, 0.0, 9.0) * ${SF.SB.toFixed(1)}; int j = min(${NB - 2}, int(w)); float g = w - float(j);
      vec4 a = mix(mix(texelFetch(uTab, ivec2(i, j), 0), texelFetch(uTab, ivec2(i + 1, j), 0), f), mix(texelFetch(uTab, ivec2(i, j + 1), 0), texelFetch(uTab, ivec2(i + 1, j + 1), 0), f), g); if (hol <= 0.0) return a; j += ${NB};
      return mix(a, mix(mix(texelFetch(uTab, ivec2(i, j), 0), texelFetch(uTab, ivec2(i + 1, j), 0), f), mix(texelFetch(uTab, ivec2(i, j + 1), 0), texelFetch(uTab, ivec2(i + 1, j + 1), 0), f), g), hol); }
  `;
  SF.WAVE_GLSL = WAVE;
  let tabTex = null;
  const fl = (a, w, h) => { const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };

  SF.Ocean = class {
    constructor(scene, q) {
      this.scene = scene; this.q = q; const U = SF.U, u = this.u = SF.std(); for (const k of ['uNoise', 'uFoamT', 'uRip', 'uSkT', 'uSkM', 'uSkOn', 'uPlank']) u[k] = U[k];
      tabTex = tabTex || fl(SF.TAB, NV, NB * 2); Object.assign(u, { uTab: { value: tabTex }, uDat: { value: null }, uWT: { value: 0 }, uDN: { value: 100 }, uDir: { value: 1 }, uSpd: { value: 7 }, uRX: { value: 0 }, uWind: { value: 0.5 }, uBoard: { value: new T.Vector4() }, uBoardF: { value: new T.Vector3(0, 0, -1) }, uCut: { value: new T.Vector4() } });
      // columns close together round the rider, far apart down the line and behind; rows close together where the wave bends
      const X = [], V = [], E = []; { const n = q > 1 ? 1 : q > 0 ? 1.35 : 2; let x = 0, d = 0.26 * n; const a = [], b = []; while (x < 3200) { a.push(x); x += d; if (x > 16) d *= 1.045; else if (x > 60) d *= 1.08; } x = -0.26 * n; d = 0.26 * n; while (x > -3200) { b.push(x); x -= d; if (x < -12) d *= 1.06; } X.push(...b.reverse(), ...a); }
      const row = (v, e) => { V.push(v); E.push(e); }; { const f = []; let e = 1.2, d = 1.2; while (e < 3400) { f.push(e); d *= q > 0 ? 1.13 : 1.24; e += d; } f.reverse().forEach((k) => row(0, k)); const at = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], per = [3, 4, 5, 6, 7, 7, 7, 7, 7, 8, 8, 6, 5, 5, 4, 4], k = q > 1 ? 1 : q > 0 ? 0.72 : 0.5; for (let i = 0; i < 16; i++) { const m = Math.max(2, Math.round(per[i] * k)); for (let j = 0; j < m; j++) row((at[i] + j / m) / 16, 0); } row(1, 0); e = 1.5; d = 1.5; while (e < 3400) { row(1, -e); d *= e < 150 ? (q > 0 ? 1.03 : 1.09) : 1.16; e += d; } }
      const nx = X.length, nr = V.length, p = new Float32Array(nx * nr * 3), ix = []; let o = 0; for (let j = 0; j < nr; j++) for (let i = 0; i < nx; i++) { p[o++] = X[i]; p[o++] = V[j]; p[o++] = E[j]; } for (let j = 0; j < nr - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; ix.push(a, b, c, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(nx * nr > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); this.tris = ix.length / 3;
      this.mat = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, defines: SF.lowDef({ HI: q > 1 ? 1 : 0 }), vertexShader: VS, fragmentShader: FS }); const m = this.mesh = new T.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
      this.spray = new Spray(scene, q); this.wake = new Wake(scene, u, q);
    }
    wave(W) {
      this.W = W; const a = new Float32Array(W.N * 8); for (let i = 0; i < W.N; i++) { a[i * 4] = W.tb[i]; a[i * 4 + 1] = W.H[i]; a[i * 4 + 2] = W.hol[i]; a[i * 4 + 3] = W.off[i]; a[(W.N + i) * 4] = W.op[i]; }
      if (this.u.uDat.value) this.u.uDat.value.dispose(); this.u.uDat.value = fl(a, W.N, 2); this.u.uDN.value = W.N; this.u.uDir.value = W.dir; this.u.uSpd.value = W.c; this.u.uWind.value = SF.LIGHT[W.place].wind; this.spray.clear(); this.wake.clear();
    }
    update(S, t, dt, cam, at, x) { const u = this.u; u.uWT.value = t; u.uRX.value = x; this.t = t; this.spray.update(S, this.W, t, dt, cam, at, x); this.wake.update(S, this.W, t, dt); }
    burst(k, S, at, n) { this.spray.burst(k, S, this.W, this.t, at, n); }
    dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); if (this.u.uDat.value) this.u.uDat.value.dispose(); this.spray.dispose(); this.wake.dispose(); this.scene.remove(this.mesh); }
  };

  // broken water boils: rounded puffs with sharp creases between them, in two sizes that slide past each other (one tumbling down the front, one left behind)
  const BOIL = `
    float puff(float n) { return min(1.0, abs(n - 0.5) * 3.4); }
    float boil(vec2 p, float t, float g) { return 0.60 * puff(textureLod(uNoise, vec2(p.x + 0.3 * t, p.y + 1.7 * t) * 0.082, 0.0).r) + 0.40 * puff(textureLod(uNoise, vec2(p.x - 0.4 * t, p.y - 0.6 * g) * 0.118 + 0.37, 0.0).g); }`;
  const VS = WAVE + `
    uniform sampler2D uNoise; uniform float uRX, uT; varying vec3 vW, vN; varying vec4 vA, vB; varying vec2 vU, vG; varying float vR;` + BOIL + `
    // past the ends of the wave: open water, with the next waves of the set lined up behind and one that has already broken in front
    float swell(float s, float x) { float y = 0.0; for (int i = 1; i < 5; i++) { float d = s + 74.0 * float(i) - 9.0 * sin(x * 0.011 + float(i)); d /= d > 0.0 ? 7.5 : 14.0; y += exp(-d * d) * (1.55 - 0.18 * float(i)); } return y; }
    vec3 pos(float x, float v, float e, out vec4 d, out vec4 p, out float b, out float a) {
      d = datAt(x); b = stageAt(uWT - d.x, d.y, opAt(x)); p = profAt(v, b, d.z); float s = p.x * d.y + d.w, y = p.y * d.y; a = p.z * d.y;
      if (e != 0.0) { s += e; a = e > 0.0 ? -e : a - e; float k = smoothstep(0.0, 30.0, abs(e)), g = s - uSpd * uWT * 0.75; y += k * 0.22 * (sin(g * 0.31 + x * 0.10 + uT * 0.4) * 0.6 + sin(x * 0.23 - g * 0.12 - uT * 0.9)) * exp(-abs(e) / 220.0); if (e < 0.0) y += swell(s, x) * k; else { float f = (e - 72.0 - 6.0 * sin(x * 0.03)) / (e > 72.0 ? 4.0 : 11.0); y += 0.75 * exp(-f * f); p.w = 0.95 * exp(-f * f) + (e < 72.0 ? 0.62 * smoothstep(20.0, 70.0, e) : 0.0); } }
      return vec3(x, s, y); }
    void main() {
      float x = uRX + position.x, v = position.y, e = position.z, b, a, b1, a1; vec4 d, p, d1, p1; vec3 P = pos(x, v, e, d, p, b, a);
      float ev = 0.006, ee = e == 0.0 ? 0.0 : max(0.5, abs(e) * 0.06), ex = max(0.35, abs(position.x) * 0.02);
      vec3 A, B; if (e != 0.0) { A = pos(x, v, e + ee, d1, p1, b1, a1); B = pos(x, v, e - ee, d1, p1, b1, a1); if (abs(e) - ee < 0.0) B = P; } else { A = pos(x, max(0.0, v - ev), 0.0, d1, p1, b1, a1); B = pos(x, min(1.0, v + ev), 0.0, d1, p1, b1, a1); }
      vec3 tv = B - A, tx = pos(x + ex, v, e, d1, p1, b1, a1) - pos(x - ex, v, e, d1, p1, b1, a1);
      vec3 n = normalize(vec3(tx.y * tv.z - tx.z * tv.y, tx.z * tv.x - tx.x * tv.z, tx.x * tv.y - tx.y * tv.x));   // (x, s, y) order: out of the water
      float w = p.w, g = uSpd * uWT, hv = smoothstep(5.3, 7.2, b) * w * (e == 0.0 ? 1.0 : 0.3);
      vR = a; if (hv > 0.01) P += n * (boil(vec2(x, a), uT, g) - 0.42) * hv * 0.50 * sqrt(d.y / 3.3) * smoothstep(75.0, 22.0, abs(position.x));
      vW = vec3(-uDir * P.y, P.z, -P.x); vN = vec3(-uDir * n.y, n.z, -n.x); vA = vec4(b, v, w, e); vB = vec4(uWT - d.x, d.y, d.z, P.y - d.w); vG = vec2(x, P.y + g); vU = vec2(x, a - g);
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`;

  const FS = SF_FS();
  function SF_FS() { return SF.GLSL + `
    uniform sampler2D uNoise, uFoamT, uRip, uSkT; uniform mat4 uSkM; uniform float uSkOn, uPlank, uDir, uSpd, uWind; uniform vec4 uBoard, uCut; uniform vec3 uBoardF; varying vec3 vW, vN; varying vec4 vA, vB; varying vec2 vU, vG;
    varying float vR;` + BOIL + `
    // how the whitewater billows, in metres (Low: the big billows only)
    #ifdef LOW
    float lump(vec2 p) { return texture2D(uNoise, p * 0.17 + vec2(0.0, uT * 0.06)).r * 0.74; }
    #define LUMP0 (z1.r * 0.74)
    #define ROLL1 0.6
    #define LUMPK smoothstep(0.6, 0.4, roll)
    #else
    float lump(vec2 p) { return texture2D(uNoise, p * 0.17 + vec2(0.0, uT * 0.06)).r * 0.62 + texture2D(uNoise, p * 0.62 + vec2(uT * 0.09, 0.3)).g * 0.17; }
    #define LUMP0 (z1.r * 0.62 + z2.g * 0.17)
    #define ROLL1 0.99
    #define LUMPK 1.0
    #endif
    void main() {
      vec3 V = cameraPosition - vW; float cd = length(V); V /= cd; vec3 N = normalize(vN); float b = vA.x, v = vA.y, e = vA.w, tau = vB.x, H = vB.y, hol = vB.z, q = (v * 16.0 - 3.0) / 5.0;
      float torn = 0.0; if (e == 0.0 && b > 3.0 && b < 6.6 && q > 0.95 && q < 1.85) { float g = texture2D(uNoise, vU * vec2(0.42, 0.10)).g * 0.60 + texture2D(uNoise, vU * vec2(1.10, 0.30) + 0.3).b * 0.40, k = abs(q - 1.4) / 0.30 - clamp((g - 0.42) * 2.6, 0.0, 1.0) * smoothstep(3.0, 4.4, b); if (k < 0.0) discard; torn = smoothstep(0.55, 0.05, k) * smoothstep(3.0, 4.2, b); }   // the edge of the falling lip is never a clean line: it frays into fingers
      float face = e == 0.0 ? smoothstep(-0.25, 0.25, q) * smoothstep(1.9, 1.2, q) : 0.0, back = e < 0.0 ? 1.0 : smoothstep(1.7, 2.2, q), front = 1.0 - back;
      // the falling lip never hides the surfer: where it comes between them and the camera it tears open, with a ragged white edge like any lip that is stretched too thin
      float rim = 0.0; if (uCut.w > 0.0 && e == 0.0 && q > 0.90 && b > 2.9) { vec3 ab = uCut.xyz - cameraPosition; float L = length(ab); ab /= L; float al = dot(-V, ab) * cd; if (al < L - 0.15) { float gap = length(-V * cd - ab * al) / (mix(0.6, 1.75, clamp(al / L, 0.0, 1.0)) * uCut.w) + smoothstep(3.7, 2.9, b) + smoothstep(1.06, 0.90, q), g = texture2D(uNoise, vU * vec2(0.55, 0.22)).g * 0.62 + texture2D(uNoise, vU * vec2(0.70, 0.40) + 0.3).b * 0.38, k = smoothstep(0.60, 1.35, gap) - clamp((g - 0.5) * 2.2 + 0.5, 0.03, 0.97); if (k < 0.0) discard; rim = smoothstep(0.13, 0.0, k) * smoothstep(1.35, 1.0, gap); } }
      // how much of the lip is over this bit of water
      float cov = e == 0.0 ? smoothstep(0.45, 0.8, hol) * smoothstep(3.6, 5.0, b) * smoothstep(6.9, 6.0, b) * smoothstep(1.95, 1.4, q) * smoothstep(-0.5, -0.1, q) : 0.0;
      // small waves. The face is drawn up into long streaks; the flats are choppier
      vec3 tx = normalize(vec3(0.0, 0.0, -1.0) - N * dot(N, vec3(0.0, 0.0, -1.0))), ty = cross(N, tx) * uDir; vec2 u = mix(vU, vG * vec2(1.0, -1.0), back); float far = 1.0 / (1.0 + cd * 0.022);
      vec2 r = (texture2D(uRip, u * vec2(0.060, 0.052) + vec2(0.011, 0.02) * uT * 0.4).xy - 0.5) * mix(0.95 * mix(1.0, far, 0.7), 0.42, face);
      r += (texture2D(uRip, u.yx * vec2(0.17, 0.23) + vec2(0.03, -0.02) * uT).yx - 0.5) * mix(0.85, 0.22, face) * far;
      vec2 st = texture2D(uRip, u * vec2(0.36, 0.045) + 0.37).xy - 0.5; r.x += st.x * 0.75 * face * far; r.y += st.y * 0.2 * face;
      #if HI
      r += (texture2D(uRip, u * vec2(0.83, 0.55) + vec2(-0.05, 0.03) * uT).xy - 0.5) * mix(0.7, 0.3, face) * far * far;
      #endif
      r *= mix(0.45 + 1.0 * texture2D(uNoise, u * 0.011 + 0.4).g, 1.0, face);
      vec3 n = normalize(N + (tx * r.x + ty * r.y) * mix(0.34, 0.50, face)); float nv = max(dot(n, V), 0.0); if (dot(N, V) < 0.0) nv = abs(dot(n, V));
      // sun: the wave keeps it off the flats in front when it is behind the wave
      float sea = -uSun.x * -uDir, rise = uSun.y / max(0.05, sea), crest = H * mix(0.8, 0.95, smoothstep(0.5, 2.0, b)) * (1.0 - 0.4 * smoothstep(6.0, 8.0, b)), under = crest - (vW.y + max(0.0, vB.w) * rise);
      float shw = sea > 0.05 && e >= 0.0 ? smoothstep(-0.15, 0.55, under) * (e > 0.0 ? 1.0 : smoothstep(1.25, 0.55, q)) : 0.0, sun = (1.0 - shw) * (1.0 - cov * 0.9);
      #ifndef LOW
      if (uSkOn > 0.5 && dot(vW - uBoard.xyz, uSun) < 1.5 * max(dot(N, uSun), 0.0) - 0.05) { vec4 k = uSkM * vec4(vW, 1.0); vec2 z = k.xy / k.w * 0.5 + 0.5; if (z.x > 0.0 && z.x < 1.0 && z.y > 0.0 && z.y < 1.0) sun *= 1.0 - 0.8 * texture2D(uSkT, z).r; }
      #endif
      // the water itself: how much of it the light has to come through. The top of the wall and the lip are thin
      float th = (e != 0.0 ? 2.2 : q < 1.0 ? mix(2.4, 0.16, smoothstep(0.0, 1.02, q + 0.10 * (H - 3.2))) : q < 1.95 ? 0.13 : mix(0.13, 2.0, smoothstep(1.95, 2.5, q))) * mix(1.0, H / 3.4, 0.6);
      vec3 body = mix(uDeep, mix(uDeep, uThin, 0.85), exp(-th * 1.15)); body = mix(body, uBed, (1.0 - face) * 0.30 * pow(abs(dot(N, V)), 2.0) * front);
      float nl = dot(n, uSun), up = N.y * 0.5 + 0.5; vec3 amb = mix(uShade * 0.42 + uThin * uShade * 0.35, uShade, up) * (1.0 - cov * mix(0.25, 0.55, smoothstep(0.2, 1.8, tau)));
      float look = max(dot(-V, uSun), 0.0), thru = exp(-th * 1.5) * smoothstep(0.35, -0.5, dot(N, uSun)) * (0.30 + 0.95 * look * look) * (1.0 - 0.25 * cov); // the sun coming through the wave from behind
      vec3 col = body * (amb * 0.95 + uSunC * max(nl, 0.0) * 0.42 * sun) + uThin * uSunC * thru * 0.72; col += uThin * (uShade * face * (0.20 * exp(-th * 0.7) + 0.055) + (uShade + uSunC * 0.35) * cov * 0.075);
      // what it mirrors. The streaks up the face are too fine for the mesh, but each one catches some sky
      vec3 R = reflect(-V, n); float dn = smoothstep(0.12, -0.28, R.y), fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0); fr *= mix(1.0, 0.72, smoothstep(20.0, 260.0, cd)); fr += 0.075 * face * smoothstep(-0.16, 0.26, r.x + 0.5 * r.y) * (1.0 - fr); vec3 low = mix(uDeep * 1.4, uFarC * 0.5, 0.18) * (uShade + 0.25 * uSunC);
      vec3 rf = mix(skyCol(vec3(R.x, max(R.y, 0.02), R.z)), low, dn); rf = mix(rf, (uDeep * 0.6 + uThin * 0.30) * (uShade + uSunC * 0.30), cov * 0.88); col = mix(col, rf, clamp(fr, 0.0, 1.0));
      float sp = max(dot(R, uSun), 0.0), gl = mix(900.0, 90.0, smoothstep(6.0, 160.0, cd)); col += uSunC * (pow(sp, gl) * mix(5.0, 0.9, smoothstep(6.0, 160.0, cd)) + pow(sp, 24.0) * 0.05) * sun * mix(1.0, 0.35, uPlank);
      // the white: where it's breaking, and the lace left on the water from the waves before
      float br = vA.z, big = texture2D(uFoamT, u * 0.019 + 0.2).b, past = smoothstep(0.52, 0.76, big) * (e > 0.0 ? 0.60 : e < 0.0 ? 0.30 : mix(0.56, 0.26, face)) * smoothstep(260.0, 60.0, cd) * (1.0 - 0.5 * cov);
      past = max(past, smoothstep(-1.4, 0.4, tau) * smoothstep(0.42, 0.75, big) * 0.52 * front * (1.0 - smoothstep(0.2, 0.75, q)));
      br = max(br, e == 0.0 ? smoothstep(3.1, 4.2, b) * smoothstep(1.15, 1.5, q) * smoothstep(2.1, 1.7, q) * 0.33 : 0.0);
      float lipf = e == 0.0 ? smoothstep(1.1, 1.45, q) * smoothstep(6.6, 5.4, b) : 0.0; br = mix(br, min(br, 0.24 + 0.24 * big + 0.36 * smoothstep(4.4, 6.2, b)), lipf);
      float bk = smoothstep(4.4, 6.2, b) * smoothstep(0.04, 0.3, br), g = vR - vU.y, h = 0.5; vec2 bp = vec2(vU.x, vR); if (bk > 0.01) { h = boil(bp, uT, g); br = clamp(br + (h - 0.40) * 3.2 * br * (1.0 - br) * bk, 0.0, 1.0); }
      float roll = smoothstep(4.4, 6.6, b) * smoothstep(0.35, 0.85, br) * (e == 0.0 ? 1.0 : 0.7), fo = clamp(max(br, past), 0.0, 1.0); vec2 fp = u;
      rim = max(rim, torn); float w = 0.0, lumps = 0.5; vec4 f1 = vec4(0.4), f2 = f1, z1 = f1, z2 = f1, z3 = f1;
      // most of the sea has no foam on it, so it skips all of this. Reads inside an if can pick the wrong mip along its edge, which doesn't show: foam has faded to nothing there
      if (fo > 0.08 || rim > 0.0) { vec2 wu = u + (texture2D(uNoise, u * 0.23).rg - 0.5) * 2.2;
      #ifndef LOW
      wu += (texture2D(uNoise, u * 0.9 + 0.4).gb - 0.5) * 0.5;
      #endif
      float ff = max(face, lipf); f1 = vec4(0.0); if (ff < 0.99) f1 += texture2D(uFoamT, wu * 0.21) * (1.0 - ff); if (ff > 0.01) f1 += texture2D(uFoamT, wu * vec2(0.34, 0.11) + 0.4) * ff;
      f2 = texture2D(uFoamT, wu * vec2(0.62, 0.40) + 0.3); z1 = texture2D(uNoise, fp * 0.17 + vec2(0.0, uT * 0.06)); z2 = texture2D(uNoise, fp * 0.62 + vec2(uT * 0.09, 0.3)); z3 = texture2D(uFoamT, fp * 0.9 + vec2(0.0, uT * 0.12));
      lumps = z1.r * 0.62 + z2.g * 0.27 + z3.a * 0.11; float lace = max(f1.r, f2.r * 0.70) * 0.74 + f1.b * 0.26 + f2.g * 0.10, solid = 0.30 + 0.85 * lumps;
      w = smoothstep(1.02 - fo, 1.40 - fo, mix(lace, solid, smoothstep(0.55, 0.95, br) * mix(0.35, 1.0, roll))) * smoothstep(0.02, 0.2, fo); float thin = smoothstep(0.75, 0.40, br); w *= 1.0 - thin * (0.38 + 0.62 * smoothstep(0.66, 0.30, z3.a * 0.7 + f2.a * 0.3)); w = max(max(w, rim * smoothstep(0.25, 0.60, z3.a * 0.6 + f2.a * 0.4)), roll * smoothstep(0.75, 1.0, br) * mix(0.10, 1.0, smoothstep(0.14, 0.40, h * 0.58 + 0.34 * max(f1.r, f2.r * 0.9) + 0.55 * (z3.a - 0.45)))); }
      vec3 fn = N; if (w > 0.004 && roll < ROLL1) { float k = max(mix(0.18, 1.0, roll), 0.55 * lipf) * smoothstep(160.0, 12.0, cd) * LUMPK, a0 = LUMP0; fn = normalize(N - (tx * (lump(fp + vec2(0.10, 0.0)) - a0) + ty * (lump(fp + vec2(0.0, 0.10)) - a0)) * 14.0 * k + (tx * (z3.a - 0.5) + ty * (z3.g - 0.4)) * 0.35 * k); }
      float fz = 0.5, fr2 = 0.5; if (roll > 0.01 && w > 0.004) { // up close: smaller puffs on the big ones, down to froth
        vec2 e1 = vec2(0.09, 0.0), s1 = vec2(bp.x + 0.7 * uT, bp.y + 2.3 * uT) * 0.150, s2 = vec2(bp.x - 0.5 * uT, bp.y - 0.5 * g) * 0.46; float near = smoothstep(70.0, 8.0, cd), m = 0.72 * sqrt(H / 3.3);
        #ifdef LOW
        float gx = (boil(bp + e1, uT, g) - h) * m, gy = (boil(bp + e1.yx, uT, g) - h) * m; fz = 0.122; /* Low: the big puffs only, their fine fuzz is ten more texture reads */
        #else
        #define FZ(o) (0.15 * puff(texture2D(uNoise, s1 + (o) * 0.150).b) + 0.10 * puff(texture2D(uNoise, s2 + (o) * 0.46).b))
        fz = FZ(vec2(0.0)); float gx = (boil(bp + e1, uT, g) - h) * m + (FZ(e1) - fz) * near, gy = (boil(bp + e1.yx, uT, g) - h) * m + (FZ(e1.yx) - fz) * near;
        #endif
        fn = normalize(mix(fn, normalize(N - (tx * gx + ty * gy) * (0.85 / 0.09) + (tx * (z3.a - 0.5) + ty * (z3.g - 0.4)) * 0.30 * near), roll)); fz = mix(0.5, fz * 4.1, near);
        #ifndef LOW
        vec4 q1 = texture2D(uFoamT, bp * vec2(1.7, 1.1) + vec2(0.0, uT * 0.9)), q2 = texture2D(uFoamT, vec2(bp.x + 0.2 * uT, bp.y - g * 0.4) * 0.74 + 0.31); fr2 = mix(0.5, clamp((q1.a * 0.55 + q2.a * 0.25 + q1.g * 0.30 - 0.5) * 2.1 + 0.5, 0.0, 1.0), smoothstep(30.0, 6.0, cd));
        #else
        fr2 = mix(0.5, clamp((z3.a * 0.62 + z2.g * 0.40 - 0.5) * 2.1 + 0.5, 0.0, 1.0), smoothstep(30.0, 6.0, cd));
        #endif
      }
      if (w > 0.004) {
        float d = dot(fn, uSun), wr = mix(smoothstep(-0.30, 0.95, d), 0.80 * smoothstep(-0.15, 1.05, d), roll), ao = mix(0.92, smoothstep(0.26, 0.66, lumps) * 0.70 + 0.36, max(max(roll, 0.25), 0.35 * lipf)); ao = mix(ao, (0.34 + 0.66 * smoothstep(0.02, 0.46, h)) * (0.62 + 0.38 * smoothstep(0.05, 0.60, fz)) * (0.58 + 0.66 * fr2), roll);
        vec3 fc = (mix(uShade, vec3(dot(uShade, vec3(0.3, 0.5, 0.2))), 0.35) * mix(0.52, 1.02, fn.y * 0.5 + 0.5) * (1.0 + 0.50 * roll) * (1.0 - cov * 0.5) * ao + uSunC * wr * 0.74 * sun * mix(1.0, ao, 0.7) + uSunC * (0.10 + 0.05 * roll * (1.0 - cov) + look * look * 0.30) * mix(0.4 + 0.6 * ao, ao, roll)) * vec3(0.93, 0.97, 0.98); fc *= mix(vec3(0.40, 0.78, 0.92), vec3(1.0), mix(1.0, smoothstep(0.10, 0.75, ao), roll)) * mix(vec3(0.86, 0.96, 1.0), vec3(1.0), sun) * (0.80 + 0.34 * mix(f2.r, z3.a, 0.4)); fc = mix(fc, fc * (0.45 + 0.9 * uThin), (1.0 - w) * 0.55); if (lipf > 0.01) { float st = smoothstep(0.22, 0.62, f1.r * 0.5 + f2.r * 0.25 + z3.a * 0.35); fc = mix(fc, mix((uThin * 0.55 + uDeep * 0.2) * (uShade * 0.9 + uSunC * 0.3 * sun) + fc * 0.25, fc * 1.12, st), 0.85 * lipf); }
        col = mix(mix(col, (uThin * 0.72 + uDeep * 0.25) * (uShade * 0.75 + uSunC * 0.34 * sun), roll * 0.75), fc, w * mix(0.94, 0.82, lipf)); }
      col += vec3(0.01, 0.20, 0.42) * uPlank * br * br * (0.08 + 0.50 * f1.r * f1.r) * (1.0 - 0.6 * cov);
      // the board sits in the water: a dark line under it
      vec3 bd = vW - uBoard.xyz; float al = dot(bd, uBoardF), ac = length(bd - uBoardF * al); col *= 1.0 - uBoard.w * 0.62 * smoothstep(0.42, 0.08, ac) * smoothstep(1.02, 0.7, abs(al));
      gl_FragColor = vec4(finish(haze(col, vW, 0.0)), 1.0);
    }`; }

  // ---------- drops and mist: one cloud of points, moved here ----------
  class Spray {
    constructor(scene, q) {
      const n = this.n = q > 1 ? 5200 : q > 0 ? 2600 : 1000, g = this.g = new T.BufferGeometry(); this.p = new Float32Array(n * 3); this.d = new Float32Array(n * 4); this.v = new Float32Array(n * 3); this.k = new Float32Array(n * 4); this.i = 0; this.q = q; this.rate = q > 1 ? 1 : q > 0 ? 0.55 : 0.22; this.R = rng(77); this.acc = {};
      g.setAttribute('position', this.ap = new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('d', this.ad = new T.BufferAttribute(this.d, 4).setUsage(T.DynamicDrawUsage)); const u = SF.std(); u.uFoamT = SF.U.uFoamT; u.uNoise = SF.U.uNoise; u.uPx = SF.U.uPx; u.uPlank = SF.U.uPlank; u.uCv = { value: this.cv = new T.Vector3() }; g.setAttribute('e', this.ae = new T.BufferAttribute(this.v, 3).setUsage(T.DynamicDrawUsage));
      this.m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, defines: SF.lowDef(q > 0 ? { SIZE: '1.0', THIN: '0.004' } : { SIZE: '0.8', THIN: '0.03' }), blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        // Drops are never drawn as one round blob. Each point is a small patch of many fine drops, every one drawn out along the way it moves across the
        // picture (vS: that way, how much of the patch it fills across, how far it is drawn out), over a torn thin veil.
        vertexShader: `attribute vec4 d; attribute vec3 e; uniform float uPx, uIn; uniform vec3 uCv; varying vec4 vD, vS; varying vec2 vN; varying vec3 vW;
          void main() { vD = d; vW = position; vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float z = max(0.25, -m.z), w = d.x;
            vec3 q = mat3(viewMatrix) * (e - uCv); vec2 go = q.xy + m.xy / z * q.z; float l = min(length(go) * 0.016, 0.26 * SIZE) * step(d.z, 0.5), full = w * SIZE + l; vS = vec4(l > 0.001 ? vec2(go.x, -go.y) / max(1e-4, length(go)) : vec2(1.0, 0.0), w * SIZE / full, l);
            float dr = clamp(w * SIZE * 0.055, 0.008, 0.026), s = full * uPx / z; vN = vec2(full / ((dr + l) * 1.5), full / (dr * 1.7)); // how many drops fit along and across
            vD.y *= (d.z > 0.5 ? smoothstep(2.0, 8.0, z) * (1.0 - 0.85 * uIn) : smoothstep(0.5, 1.8, z)) * min(1.0, s * 0.4) * smoothstep(520.0, 160.0, s); gl_PointSize = d.y < THIN ? 0.0 : clamp(s, 1.0, 512.0); vS.w = clamp(s / vN.y * 0.5 - 0.35, 0.0, 1.0); }`,
        fragmentShader: SF.GLSL + `uniform sampler2D uFoamT, uNoise; uniform float uPlank; varying vec4 vD, vS; varying vec2 vN; varying vec3 vW; // size, how solid, mist or drops, which look
          vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
          float bits(vec2 p, float full) { vec2 i = floor(p); vec3 h = h3(i); float r = 0.16 + 0.30 * h.z * h.z; vec2 f = p - i - 0.5 - (h.xy - 0.5) * (1.0 - 2.0 * r); return smoothstep(r, r * 0.35, length(f)) * clamp((full - fract(h.z * 17.3 + h.x)) * 9.0, 0.0, 1.0) * (0.35 + 0.65 * fract(h.y * 9.1 + h.z)); }
          void main() { vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard; vec2 o = vec2(vD.w, vD.w * 7.31); float a;
            if (vD.z > 0.5) { vec4 t = texture2D(uFoamT, c * 0.17 + o); a = (1.0 - r * r) * smoothstep(0.24, 0.92, t.b * 0.75 + t.a * 0.40 + 0.10 - r * 0.45) * vD.y; }
            else { vec2 d = vec2(dot(c, vS.xy), dot(c, vec2(-vS.y, vS.x))); float e = length(vec2(d.x, d.y / vS.z)) * 2.0; if (e > 1.0) discard; vec2 k = d * vN + o * 91.0;
              vec4 n = texture2D(uNoise, vec2(d.x * 0.10, d.y * 0.34) * (0.6 + vD.x) + o); float full = clamp((1.0 - e) * 4.0, 0.0, 1.0) * smoothstep(0.02, 0.62, 1.0 - e + (n.b - 0.5) * 1.5) * smoothstep(0.30, 0.62, n.g + 0.20 * (1.0 - e)); /* a ragged edge, never a circle */ if (full < 0.02) discard;
              float live = full * smoothstep(0.0, 1.0, vD.y); /* as it thins, drops go one by one */
              float dots = bits(k, live * 0.9);
              #ifndef LOW
              dots = max(dots, bits(k * 1.83 + 17.0, live * 0.75) * 0.8);
              #endif
              float veil = full * (1.0 - e) * vD.y; /* the wet haze between drops: thickest in the middle, gone well before the edge */ a = mix(veil * 0.55, dots * min(1.0, 0.25 + 0.85 * vD.y), vS.w) + veil * vD.y * 0.20; }
            if (a < 0.004) discard; vec3 V = normalize(vW - cameraPosition); float s = max(dot(V, uSun), 0.0); vec3 col = uShade * (0.66 - c.y * 0.26) + uSunC * (0.15 - c.y * 0.14 + 0.40 * s * s + mix(0.9, 0.35, vD.z) * pow(s, 14.0) * (1.0 - a * 0.5)); col *= mix(1.0, 0.55, uIn * 0.7); col += vec3(0.01, 0.14, 0.3) * uPlank; gl_FragColor = vec4(finish(haze(col, vW, 0.0)) * a, a); }` });
      this.o = new T.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 30; scene.add(this.o); this.scene = scene; this.clear();
    }
    clear() { this.k.fill(0); this.d.fill(0); this.ad.needsUpdate = true; this.acc = {}; }
    // (x, s, y) and how fast in the same directions, as the wave sees it; size, life, how solid, mist 0..1, weight (1 falls, 0 hangs), drag
    put(x, s, y, vx, vs, vy, z, life, a, mist, g, dr) { const i = this.i = (this.i + 1) % this.n, D = this.D, o = i * 3, h = i * 4; this.p[o] = -D * s; this.p[o + 1] = y; this.p[o + 2] = -x; this.v[o] = -D * vs; this.v[o + 1] = vy; this.v[o + 2] = -vx; const on = this.R() * (this.dt || 0); this.p[o] += this.v[o] * on; this.p[o + 1] += vy * on; this.p[o + 2] += this.v[o + 2] * on; this.k[h] = life; this.k[h + 1] = life; this.k[h + 2] = g; this.k[h + 3] = dr; this.d[h] = z; this.d[h + 1] = 0; this.d[h + 2] = mist; this.d[h + 3] = this.R(); (this.al = this.al || new Float32Array(this.n))[i] = a; }
    many(k, rate, dt) { const a = (this.acc[k] || 0) + rate * this.rate * dt, n = Math.floor(a); this.acc[k] = a - n; return Math.min(n, 60); }
    update(S, W, t, dt, cam, at, rx) {
      this.D = W.dir; this.dt = dt; if (dt > 0) { const w = cam.position, c = this.cw = this.cw || w.clone(), g = 1 / dt; if (c.distanceTo(w) * g < 30) this.cv.set((w.x - c.x) * g, (w.y - c.y) * g, (w.z - c.z) * g); c.copy(w); }
      const R = this.R, H = this, P = [0, 0, 0], r = (a, b) => a + (b - a) * R(), wind = SF.LIGHT[W.place].wind, cx = W.curl(t), near = clamp(cx, rx - 26, rx + 60);
      if (dt > 0) {
        // all along the breaking part: wind lifting the top off, the lip dropping, its splash and the foam behind
        const pick = (lo, hi) => { const T0 = r(lo, hi), x = W.curl(t - T0); return [x, T0]; }, emit = (k, rate, lo, hi, f) => { for (let n = H.many(k, rate, dt); n > 0; n--) { const [x, T0] = pick(lo, hi), d = x - rx; if (d < -30 || d > 75 || x > W.len + 12) continue; const h = W.at(W.H, x), hol = W.at(W.hol, x), b = SF.stage(T0, h, hol, W.at(W.op, x)); f(x, h, hol, b); } };
        emit('lip', 150 * wind, -0.7, 0.9, (x, h, hol, b) => { SF.point(W, t, x, r(9.4, 11.8) / 16, P); const g = r(0.2, 1); H.put(x, P[1], P[2] + 0.03, r(-0.6, 0.8), r(-3.5, 1) - 2 * g, r(0.8, 3.2) * g, r(0.14, 0.42), r(0.5, 1.2), 0.9, 0, 0.55, 1.6); if (R() < 0.42) H.put(x, P[1], P[2] + 0.05, r(-0.5, 0.5), r(-5, -1.5), r(0.5, 1.8), r(0.5, 1.3), r(0.8, 1.7), 0.13, 1, 0.05, 1.2); });
        emit('fall', 210, 0.12, 0.8, (x, h, hol, b) => { SF.point(W, t, x, r(9.5, 11) / 16, P); H.put(x, P[1] + 0.05, P[2], r(-0.4, 0.6), r(0.5, 2.4), r(-3, 0.6), r(0.15, 0.45), r(0.3, 0.6), 0.95, 0, 1, 0.5); });
        emit('splash', 330, 0.55, 1.7, (x, h, hol, b) => { if (b < 4.8) return; SF.point(W, t, x, r(9.2, 10.4) / 16, P); const e = r(0.3, 1), k = hol > 0.55 ? 1 : 0.62; H.put(x + r(-0.6, 0.6), P[1] + r(-0.1, 0.5), Math.max(0.05, P[2]), r(-0.8, 1.2), r(0.5, 4) * k, r(1.5, 5.4) * e * k, r(0.2, 0.75), r(0.5, 1.0), 0.95, 0, 1, 0.7); if (R() < 0.5) H.put(x, P[1] + 0.3, Math.max(0.2, P[2]) + 0.2, r(-0.5, 0.8), r(-1, 2), r(0.8, 3.0) * k, r(0.8, 2.2), r(0.7, 1.5), 0.20, 1, 0.12, 1.3); });
        emit('boil', 300, 1.5, 4.5, (x, h, hol, b) => { if (b < 6) return; SF.point(W, t, x, r(3.5, 11) / 16, P); H.put(x + r(-0.5, 0.5), P[1], P[2] + 0.1, r(-1, 1), r(-1.5, 2.5), r(0.8, 3.6), r(0.2, 0.8), r(0.4, 0.9), 0.95, 0, 0.9, 0.8); if (R() < 0.35) H.put(x, P[1], P[2] + 0.4, r(-0.5, 0.5), r(-2, 1), r(0.5, 1.6), r(1.2, 2.8), r(0.8, 1.6), 0.13, 1, 0.05, 1); });
        this.board(S, W, t, dt, at);
      }
      // move them all
      const p = this.p, v = this.v, k = this.k, d = this.d, al = this.al, wx = this.D * (W.c * 0.35 + 3.5 * wind); if (al) for (let i = 0; i < this.n; i++) { const h = i * 4; if (k[h] <= 0) continue; const o = i * 3; k[h] -= dt; if (k[h] <= 0) { d[h + 1] = 0; continue; } const f = Math.exp(-k[h + 3] * dt); v[o] = wx + (v[o] - wx) * (1 - (1 - f) * (d[h + 2] > 0.5 ? 1 : 0.6)); v[o + 1] = v[o + 1] * f - 9.8 * k[h + 2] * dt; v[o + 2] *= f; p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += v[o + 2] * dt; const a = k[h] / k[h + 1]; d[h + 1] = al[i] * Math.min(1, a * 2.2) * Math.min(1, (1 - a) * 9 + 0.25); d[h] += dt * (d[h + 2] > 0.5 ? 1.1 : 0.3); if (p[o + 1] < -0.3) { k[h] = 0; d[h + 1] = 0; } }
      this.ap.needsUpdate = this.ad.needsUpdate = this.ae.needsUpdate = true;
    }
    // what the board throws: a fan off the edge that bites, and the thin line off the tail
    board(S, W, t, dt, at) {
      if (S.over || S.mode === 'air' || S.mode === 'paddle') return; const R = this.R, r = (a, b) => a + (b - a) * R(), D = this.D, e = Math.abs(S.edge), sg = S.edge > 0 ? 1 : -1, v = S.v, hard = e * smooth(4, 11, v), c = Math.cos(S.yaw || 0), y0 = [-at.p[2], -D * at.p[0], at.p[1]], f = [-at.f[2], -D * at.f[0], at.f[1]], n = [-at.n[2], -D * at.n[0], at.n[1]], side = [f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]]; // the wave's way round: x, s, y
      // the inside rail digs in and the water leaves off the outside of the turn, up and out
      const o = [0, 1, 2].map((i) => side[i] * (sg > 0 ? 1 : -1)); const go = (N, hv, z, a, spread) => { for (let i = 0; i < N; i++) { const b = r(-0.95, 0.15), q = r(0.72, 1) * (0.62 + 0.38 * Math.sin(t * 31 + b * 7) * Math.sin(t * 12.7 - b * 3.1)), w = hv * q; this.put(y0[0] + f[0] * b + o[0] * 0.2, y0[1] + f[1] * b + o[1] * 0.2, y0[2] + f[2] * b + o[2] * 0.2 + 0.03, f[0] * v * 0.45 + o[0] * w + n[0] * w * spread + r(-0.5, 0.5), f[1] * v * 0.45 + o[1] * w + n[1] * w * spread + r(-0.5, 0.5), f[2] * v * 0.35 + o[2] * w + Math.abs(n[2]) * w * spread + r(0, 0.7), r(z * 0.45, z * 1.7), r(0.4, 1.05), a, 0, 1, 0.75); } };
      const top = S.q > 0.6 ? 1.5 : 1; go(this.many('rail', hard * 1500 * top, dt), 2.2 + 6.6 * hard * top, 0.34, 1, 0.55); go(this.many('tail', 70 + 12 * v, dt), 1.0, 0.13, 0.8, 0.8); if (S.stall > 0.3) go(this.many('stall', 260 * S.stall, dt), 1.8, 0.22, 0.95, 1); if (hard > 0.45) for (let i = this.many('fan', hard * 170 * top, dt); i > 0; i--) this.put(y0[0] - f[0] * 0.6, y0[1] - f[1] * 0.6, y0[2] + 0.2, f[0] * v * 0.4 + o[0] * r(1.5, 6), f[1] * v * 0.4 + o[1] * r(1.5, 6), r(0.8, 4) * hard, r(0.35, 1.0), r(0.45, 0.95), 0.24, 1, 0.5, 1.2);
    }
    burst(k, S, W, t, at, amt) {
      const R = this.R, r = (a, b) => a + (b - a) * R(), y = [-at.p[2], -this.D * at.p[0], at.p[1]], N = (n) => Math.round(n * (this.rate * 0.75 + 0.25) * (amt || 1));
      if (k === 'fall') { /* the board lets go: a few uneven sheets of water off its edge, not a cloud; the big splash comes when the body lands ('body') */ for (let j = 0; j < 4; j++) { const a = r(0, TAU), n = r(12, 26), up = r(0.8, 3.2), out = r(0.6, 2.6); for (let i = N(n); i > 0; i--) { const e = r(0.3, 1), q = a + r(-0.35, 0.35); this.put(y[0] + Math.cos(q) * r(0.1, 0.6), y[1] + Math.sin(q) * r(0.1, 0.6), y[2] + 0.04, Math.cos(q) * out * e + S.v * 0.6, Math.sin(q) * out * e, up * e, r(0.1, 0.38), r(0.35, 0.8), 0.9, 0, 1, 0.7); } } }
      if (k === 'splash') { const big = 1; for (let i = N(170 * big); i > 0; i--) { const a = r(0, TAU), h = r(0.5, 3.4) * big; this.put(y[0] + Math.cos(a) * 0.3, y[1] + Math.sin(a) * 0.3, y[2] + 0.05, Math.cos(a) * h * 0.8 + S.v * 0.35, Math.sin(a) * h * 0.8, r(1, 4.4) * big, r(0.15, 0.6) * big, r(0.4, 1.0), 1, 0, 1, 0.7); } for (let i = N(26 * big); i > 0; i--) this.put(y[0] + r(-0.5, 0.5), y[1] + r(-0.5, 0.5), y[2] + 0.2, S.v * 0.3 + r(-1, 1), r(-1, 1), r(0.4, 2.2), r(0.6, 1.5) * big, r(0.5, 1.2), 0.3, 1, 0.15, 1.3); }
      // where somebody lands: a ragged crown thrown out and up, then a column that follows it
      if (k === 'body') { const f = 0.55 + 0.45 * amt; for (let i = N(150); i > 0; i--) { const a = r(0, TAU), h = r(0.6, 1), o = 1 + 0.7 * Math.sin(a * 3 + S.t * 9) * Math.sin(a * 5 + 2); this.put(y[0] + Math.cos(a) * 0.45, y[1] + Math.sin(a) * 0.35, y[2] + 0.03, Math.cos(a) * h * 2.6 * f * o + S.v * 0.25, Math.sin(a) * h * 2.4 * f * o, r(1.6, 5.2) * h * f * o, r(0.10, 0.42) * f, r(0.5, 1.1), 1, 0, 1, 0.7); } for (let i = N(40); i > 0; i--) this.put(y[0] + r(-0.25, 0.25), y[1] + r(-0.25, 0.25), y[2] + 0.1, S.v * 0.2 + r(-0.6, 0.6), r(-0.6, 0.6), r(3, 7) * f, r(0.12, 0.5) * f, r(0.6, 1.2), 0.9, 0, 1, 0.8); }
      if (k === 'lip') for (let i = N(150); i > 0; i--) { const h = r(0.3, 1); this.put(y[0] + r(-0.8, 0.5), y[1] + r(-0.2, 0.3), y[2] + r(0, 0.3), S.v * 0.4 + r(-1.5, 1), r(-4.5, 0.5) * h, r(1.5, 6) * h, r(0.18, 0.65), r(0.5, 1.1), 1, 0, 0.9, 0.7); if (i % 6 === 0) this.put(y[0] + r(-1.2, 1.2), y[1] + r(-0.8, 0.3), y[2] + r(-0.2, 0.7), S.v * 0.3, r(-3, -0.5), r(1, 3), r(0.7, 1.6), r(0.6, 1.2), 0.15, 1, 0.15, 1.2); }
      if (k === 'spit') for (let i = N(210); i > 0; i--) { const a = r(0, TAU), q = r(0.2, 1); this.put(y[0] - r(1, 4), y[1] + Math.cos(a) * q * 0.9 + 0.4, y[2] + 0.7 + Math.sin(a) * q * 0.7, r(9, 19), r(0, 2.4), r(-0.4, 1.4), i % 3 ? r(0.15, 0.4) : r(0.6, 1.6), r(0.5, 1.3), i % 3 ? 0.7 : 0.22, i % 3 ? 0 : 1, 0.25, 0.9); }
    }
    dispose() { this.g.dispose(); this.m.dispose(); this.scene.remove(this.o); }
  }

  // ---------- the wake: a white line laid on the water, which the wave then draws up its face and over ----------
  class Wake {
    constructor(scene, ou, q) {
      const n = this.n = q > 0 ? 56 : 32; this.scene = scene; const g = this.g = new T.BufferGeometry(); this.p = new Float32Array(n * 2 * 3); this.a = new Float32Array(n * 2 * 3); const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
      g.setAttribute('position', this.ap = new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('a', this.aa = new T.BufferAttribute(this.a, 3).setUsage(T.DynamicDrawUsage)); const u = SF.std(); u.uFoamT = SF.U.uFoamT; u.uPlank = SF.U.uPlank;
      this.m = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, defines: SF.lowDef({}), vertexShader: 'attribute vec3 a; varying vec3 vA, vW; void main() { vA = a; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        fragmentShader: SF.GLSL + 'uniform sampler2D uFoamT; uniform float uPlank; varying vec3 vA, vW; void main() { vec4 t = texture2D(uFoamT, vec2(vA.x * 0.12, vA.y * 0.30)); float e = abs(vA.x), a = smoothstep(0.66, 1.12, max(t.r, t.g * 0.7) * 0.66 + t.a * 0.42 + 0.16 * smoothstep(0.3, 0.7, e) + 0.60 * vA.z - 0.85 * smoothstep(0.45, 1.0, e)) * smoothstep(0.0, 0.45, vA.z); vec3 c = uShade * 0.95 + uSunC * 0.42 + vec3(0.02, 0.4, 0.8) * uPlank * 0.6; gl_FragColor = vec4(finish(haze(c * (1.0 - 0.4 * uIn), vW, 0.0)), a * 0.72); }' });
      this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 8; scene.add(this.o); this.clear();
    }
    clear() { this.t = []; this.pt = []; this.g.setDrawRange(0, 0); this.last = 0; }
    update(S, W, t, dt) {
      const L = this.t, q = [0, 0, 0, 0], D = W.dir; const on = (S.mode === 'ride' || S.mode === 'pop' || S.mode === 'out') && !S.over;
      if (dt > 0 && on) { const H = W.at(W.H, S.x), hol = W.at(W.hol, S.x); SF.prof(S.vv, W.b(t, S.x), hol, q); const T0 = q[2] * H - W.c * t; const p = L[0]; if (!p || Math.hypot(S.x - p.x, (T0 - p.T)) > 0.22) L.unshift({ x: S.x, T: T0, t, w: 0.10 + 0.13 * Math.abs(S.edge), k: 0.46 + 0.42 * Math.abs(S.edge), y: S.yaw || 0, d: (this.last += 0.22) }); if (L.length > this.n) L.pop(); }
      while (L.length && t - L[L.length - 1].t > 1.6) L.pop(); let c = 0; const P = [0, 0, 0], K = {};
      for (let i = 0; i < L.length; i++) { const e = L[i], age = t - e.t, H = W.at(W.H, e.x), hol = W.at(W.hol, e.x), b = W.b(t, e.x), a = (e.T + W.c * t) / H; let lo = 0, hi = 13 / 16; SF.prof(hi, b, hol, q); const gone = q[2] < a; if (gone) { if (c > 1) break; continue; } for (let j = 0; j < 11; j++) { const m = (lo + hi) / 2; SF.prof(m, b, hol, q); if (q[2] < a) lo = m; else hi = m; } SF.surf(W, t, e.x, lo, K); SF.point(W, t, e.x, lo, P); const Q = this.pt[c] = this.pt[c] || { p: [0, 0, 0], n: [0, 0, 0], w: 0, A: 0, d: 0 };
        for (let z = 0; z < 3; z++) { Q.p[z] = P[z] + K.n[z] * 0.035; Q.n[z] = K.n[z]; } Q.w = (e.w + age * 0.5) * 1.2; Q.A = e.k * Math.min(1, age * 8 + 0.2) * smooth(0.85, 0.05, age) * smooth(6, 5, b); Q.d = e.d; c++; }
      // its width goes across the way the line runs, not the way the board points, and narrows where the line bends tighter than it is wide, so it never folds over itself
      for (let i = 0; i < c; i++) { const Q = this.pt[i], a = this.pt[Math.max(0, i - 1)].p, b = this.pt[Math.min(c - 1, i + 1)].p, h = [0, 1, 2].map((z) => a[z] - b[z]), n = Q.n, x = [h[1] * n[2] - h[2] * n[1], h[2] * n[0] - h[0] * n[2], h[0] * n[1] - h[1] * n[0]], l = Math.hypot(...x) || 1; for (let z = 0; z < 3; z++) x[z] /= l;
        let k = 1; if (i > 0 && i < c - 1) { const u = [0, 1, 2].map((z) => a[z] - Q.p[z]), v = [0, 1, 2].map((z) => Q.p[z] - b[z]), lu = Math.hypot(...u) || 1e-3, lv = Math.hypot(...v) || 1e-3, co = clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv), -1, 1), R0 = (lu + lv) / 2 / Math.max(0.01, Math.acos(co)); k = clamp(R0 * 0.8 / Q.w, 0.25, 1); }
        for (let z = 0; z < 2; z++) { const g = z ? 1 : -1, o = i * 6 + z * 3, w = Q.w * k * g; this.p[o] = -D * (Q.p[1] + x[1] * w); this.p[o + 1] = Q.p[2] + x[2] * w; this.p[o + 2] = -(Q.p[0] + x[0] * w); this.a[o] = g; this.a[o + 1] = Q.d; this.a[o + 2] = Q.A * lerp(0.5, 1, k); } }
      this.g.setDrawRange(0, Math.max(0, c - 1) * 6); this.ap.needsUpdate = this.aa.needsUpdate = true;
    }
    dispose() { this.g.dispose(); this.m.dispose(); this.scene.remove(this.o); }
  }
})();
