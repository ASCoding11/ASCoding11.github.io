/* Crosswind frame (adapted from Ironwing's): clouds, the world in unclamped light, the cockpit over it with its own depth,
   bloom, then one tone-map and grade. */
(function () {
  'use strict';
  const W = CW.World, R = CW.Render = {}, V2 = THREE.Vector2, V4 = THREE.Vector4;
  const EXPOSE = 0.3;          // how much of the scene's light reaches the film at a grade exposure of 1
  R.bright = 1; R.w = R.h = 0; R.sceneInfo = { calls: 0, triangles: 0 };
  let renderer, quad, qscene, qcam, hdr = null, preMat, downMat, upMat, finalMat, chain = [], G = null;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // a full-screen pass: frag gets vUv. plain: its own uniforms only (otherwise the shared ones too)
  R.pass = function (frag, uniforms, plain, extra) {
    const m = new THREE.ShaderMaterial(Object.assign({ uniforms: plain ? (uniforms || {}) : W.shared(uniforms), vertexShader: VS, fragmentShader: frag, depthTest: false, depthWrite: false, fog: false }, extra || {}));
    m.userData.linear = true; return m;
  };
  R.blit = function (mat, target) { quad.material = mat; renderer.setRenderTarget(target || null); renderer.render(qscene, qcam); };

  R.init = function (canvas) {
    const q = W.Q;
    renderer = R.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    const X = renderer.extensions;
    if (!(X.has('EXT_color_buffer_float') || X.has('EXT_color_buffer_half_float'))) CW.err('This browser cannot draw Crosswind (no high-range colour buffers).');
    renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
    renderer.shadowMap.enabled = q.shadow > 0; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
    renderer.setSize(innerWidth, innerHeight, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    quad = new THREE.Mesh(g, null); quad.frustumCulled = false; qscene = new THREE.Scene(); qscene.add(quad); qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // bloom: keep what is brighter than white (after exposure), averaged so one white-hot pixel cannot flicker
    preMat = R.pass(`uniform sampler2D tMap; uniform vec2 uPx; uniform float uExp; varying vec2 vUv;
      vec4 tap(vec2 o){ vec3 c = min(texture2D(tMap, vUv + o * uPx).rgb * uExp, vec3(24.0)); return vec4(c, 1.0) / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
      void main(){ vec4 s = tap(vec2(-0.5, -0.5)) + tap(vec2(0.5, -0.5)) + tap(vec2(-0.5, 0.5)) + tap(vec2(0.5, 0.5)); vec3 c = s.rgb / s.a;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor = vec4(c * smoothstep(1.0, 3.0, l), 1.0); }`,
      { tMap: { value: null }, uPx: { value: new V2() }, uExp: { value: 1 } }, true);
    downMat = R.pass(`uniform sampler2D tMap; uniform vec2 uPx; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tMap, vUv).rgb * 4.0 + texture2D(tMap, vUv + uPx).rgb + texture2D(tMap, vUv - uPx).rgb + texture2D(tMap, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tMap, vUv + vec2(-uPx.x, uPx.y)).rgb;
        gl_FragColor = vec4(c * 0.125, 1.0); }`, { tMap: { value: null }, uPx: { value: new V2() } }, true);
    upMat = R.pass(`uniform sampler2D tMap; uniform vec2 uPx; uniform float uK; varying vec2 vUv;
      void main(){ vec2 p = uPx; vec3 c = texture2D(tMap, vUv + vec2(-p.x * 2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(p.x * 2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(0.0, -p.y * 2.0)).rgb + texture2D(tMap, vUv + vec2(0.0, p.y * 2.0)).rgb
          + (texture2D(tMap, vUv + p).rgb + texture2D(tMap, vUv - p).rgb + texture2D(tMap, vUv + vec2(p.x, -p.y)).rgb + texture2D(tMap, vUv + vec2(-p.x, p.y)).rgb) * 2.0;
        gl_FragColor = vec4(c * (uK / 12.0), 1.0); }`, { tMap: { value: null }, uPx: { value: new V2() }, uK: { value: 0.85 } }, true,
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    finalMat = R.pass(`uniform sampler2D tScene, tBloom; uniform vec4 uA, uB; uniform vec3 uLo, uHi; uniform vec2 uBpx; varying vec2 vUv;
      // uA: exposure, contrast, saturation, vignette. uB: bloom, grain, time, the picture's width / height
      vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      vec3 screen(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb * uA.x;
        vec3 b = texture2D(tBloom, vUv + uBpx * vec2(0.5, 0.5)).rgb + texture2D(tBloom, vUv + uBpx * vec2(-0.5, 0.5)).rgb + texture2D(tBloom, vUv + uBpx * vec2(0.5, -0.5)).rgb + texture2D(tBloom, vUv - uBpx * vec2(0.5, 0.5)).rgb;
        c += b * (0.25 * uB.x);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(mix(vec3(l), c, uA.z), 0.0);
        c = film(c);
        l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c *= mix(uLo, uHi, smoothstep(0.03, 0.75, l));                              // the shadows lean one way, the highlights the other
        vec2 v = (vUv - 0.5) * vec2(min(uB.w, 1.9), 1.0);
        c *= 1.0 - uA.w * smoothstep(0.42, 1.12, length(v));
        c = screen(c);
        c = (c - 0.5) * uA.y + 0.5;
        c += (hash(gl_FragCoord.xy + fract(uB.z) * 91.7) - 0.5) * uB.y;             // grain: it also keeps the sky's slow gradients from banding
        gl_FragColor = vec4(c, 1.0);
      }`, { tScene: { value: null }, tBloom: { value: null }, uA: { value: new V4(1, 1, 1, 0.3) }, uB: { value: new V4(0.08, 0.014, 0, 1.78) }, uLo: { value: new THREE.Vector3(1, 1, 1) }, uHi: { value: new THREE.Vector3(1, 1, 1) }, uBpx: { value: new V2() } }, true);
  };

  // ---------------------------------------------------------------- targets
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
  function alloc(w, h) {
    const q = W.Q; R.w = w; R.h = h;
    if (hdr) { hdr.dispose(); chain.forEach(t => t.dispose()); }
    hdr = R.hdr = new THREE.WebGLRenderTarget(w, h, Object.assign({}, HF, { depthBuffer: true, samples: q.msaa }));
    W.U.uView.value.x = 1 / w; W.U.uView.value.y = 1 / h;
    chain = []; let bw = w, bh = h;
    for (let i = 0; i < q.bloom; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); chain.push(new THREE.WebGLRenderTarget(bw, bh, HF)); }
  }
  R.setScale = function (pr) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pr)); };
  // the mood's grade: { exp, con, sat, lo, hi, vig, bloom }
  R.grade = function (g) { G = g; };

  // ---------------------------------------------------------------- the frame
  const size = new V2(), DEF = { exp: 1, con: 1, sat: 1, lo: [1, 1, 1], hi: [1, 1, 1], vig: 0.2, bloom: 0.06 };
  R.draw = function (cam, inner) {
    const r = renderer, U = W.U;
    r.getDrawingBufferSize(size); if (size.x !== R.w || size.y !== R.h || !hdr) alloc(size.x, size.y);
    r.info.reset(); cam.updateMatrixWorld();
    let passes = 0;
    // 1. the cloud layer, for this camera
    if (CW.Clouds.on) { const t = CW.Clouds.render(R, cam, R.w, R.h); U.tCloud.value = t.textures[0]; U.tCloudI.value = t.textures[1]; passes += 2; }
    else U.uView.value.z = 0;
    // 2. the world, then the cockpit over it with its own depth
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(hdr); r.clear(true, true, false);
    r.render(W.scene, cam);
    if (inner) { r.clearDepth(); r.shadowMap.needsUpdate = true; r.render(W.inner, inner); }
    R.sceneInfo.calls = r.info.render.calls - passes; R.sceneInfo.triangles = r.info.render.triangles - passes;
    // 3. bloom
    const g = G || DEF, ex = EXPOSE * g.exp * R.bright;
    preMat.uniforms.tMap.value = hdr.texture; preMat.uniforms.uPx.value.set(1 / R.w, 1 / R.h); preMat.uniforms.uExp.value = ex;
    R.blit(preMat, chain[0]);
    for (let i = 1; i < chain.length; i++) { downMat.uniforms.tMap.value = chain[i - 1].texture; downMat.uniforms.uPx.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height); R.blit(downMat, chain[i]); }
    for (let i = chain.length - 2; i >= 0; i--) { upMat.uniforms.tMap.value = chain[i + 1].texture; upMat.uniforms.uPx.value.set(0.5 / chain[i + 1].width, 0.5 / chain[i + 1].height); R.blit(upMat, chain[i]); }
    // 4. the look, onto the screen
    const f = finalMat.uniforms;
    f.tScene.value = hdr.texture; f.tBloom.value = chain[0].texture; f.uBpx.value.set(1 / chain[0].width, 1 / chain[0].height);
    f.uA.value.set(ex, g.con, g.sat, g.vig); f.uB.value.set(g.bloom, 0.01, W.time, R.w / R.h);
    f.uLo.value.fromArray(g.lo); f.uHi.value.fromArray(g.hi);
    R.blit(finalMat, null);
  };
})();
