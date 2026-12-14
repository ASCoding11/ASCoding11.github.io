/* WWII: Ironwing frame. One path for every quality tier, in light that is still unclamped (half-float targets), with the
   tone map and the grade applied once, at the very end:
     1. clouds     the cloud layer marched for this camera into its own small target (clouds.js)
     2. the world  sky, sea, islands, ships and aircraft into the scene target (anti-aliased by tier). Every surface
                   fades itself into the haze and takes its own share of the cloud in front of it (world.js puts both
                   into three's materials), so an aircraft's edge against a cloud is as clean as against the sky
     3. depth      the scene's depth, copied out as plain distances
     4. effects    smoke, spray, fire and tracers (layer 1) over the same target: they fade where they meet a surface
                   (that is what the copied depth is for) and sink into the cloud like everything else
     5. bloom      what is brighter than white, blurred down a chain of half sizes and added back up
     6. the look   exposure, the mood's grade, the film curve, vignette, grain, and the screen's own encoding
   The targets follow the drawing buffer's size every frame, so the automatic resolution (../autores.js) just works. */
(function () {
  'use strict';
  const W = IW.world, R = IW.R = {}, V2 = THREE.Vector2, V4 = THREE.Vector4;
  const EXPOSE = 0.45;          // how much of the scene's light reaches the film at a grade exposure of 1
  R.bright = 1; R.w = R.h = 0; R.sceneInfo = { calls: 0, triangles: 0 };
  let renderer, quad, qscene, qcam, hdr = null, lin = null, linMat, preMat, downMat, upMat, finalMat, chain = [], G = null;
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
    R.ok = X.has('EXT_color_buffer_float') || X.has('EXT_color_buffer_half_float');
    if (!R.ok) IW.err && IW.err('This browser cannot draw ' + IW.GAME_NAME + ' (it has no high-range colour buffers). Try an up-to-date Chrome, Edge, Firefox or Safari.');
    renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
    renderer.shadowMap.enabled = q.shadow > 0; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
    renderer.setSize(innerWidth, innerHeight, false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    quad = new THREE.Mesh(g, null); quad.frustumCulled = false; qscene = new THREE.Scene(); qscene.add(quad); qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // the scene's depth as distances along the view (m), split over two channels so a half-float keeps centimetres
    linMat = R.pass(`uniform sampler2D tDepth; uniform vec2 uNF; varying vec2 vUv;
      void main(){ float d = texture2D(tDepth, vUv).x, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), k = z / 32.0; gl_FragColor = vec4(floor(k), fract(k), 0.0, 1.0); }`,
      { tDepth: { value: null }, uNF: { value: new V2(3, 40000) } }, true);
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
    if (hdr) { hdr.depthTexture && hdr.depthTexture.dispose(); hdr.dispose(); lin.dispose(); chain.forEach(t => t.dispose()); }
    hdr = R.hdr = new THREE.WebGLRenderTarget(w, h, Object.assign({}, HF, { depthBuffer: true, samples: q.msaa, depthTexture: new THREE.DepthTexture(w, h) }));
    // (a phone's own multisampled render-to-texture would throw the samples away between passes 2 and 4: use the plain kind)
    renderer.properties.get(hdr).__useRenderToTexture = false;
    lin = R.lin = new THREE.WebGLRenderTarget(w, h, Object.assign({}, HF, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    W.U.tLin.value = lin.texture; W.U.uView.value.x = 1 / w; W.U.uView.value.y = 1 / h;
    chain = []; let bw = w, bh = h;
    for (let i = 0; i < q.bloom; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); chain.push(new THREE.WebGLRenderTarget(bw, bh, HF)); }
  }
  R.resize = function () { renderer.setSize(innerWidth, innerHeight, false); };
  R.setScale = function (pr) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pr)); };
  // the mood's grade: { exp, con, sat, lo, hi, vig, bloom }
  R.grade = function (g) { G = g; };

  // ---------------------------------------------------------------- the frame
  const size = new V2();
  R.render = function (dt) {
    if (!R.ok) return;
    const r = renderer, cam = W.camera, U = W.U;
    r.getDrawingBufferSize(size); if (size.x !== R.w || size.y !== R.h || !hdr) alloc(size.x, size.y);
    r.info.reset(); cam.updateMatrixWorld();
    // 1. the cloud layer, for this camera
    let passes = 1;
    if (IW.clouds.on) { const t = IW.clouds.render(R, cam, R.w, R.h); U.tCloud.value = t.textures[0]; U.tCloudI.value = t.textures[1]; passes += 2; }
    else U.uView.value.z = 0;
    // 2. the world
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(hdr); r.clear(true, true, false);
    cam.layers.set(0); r.render(W.scene, cam);
    // 3. its depth, as distances
    linMat.uniforms.tDepth.value = hdr.depthTexture; linMat.uniforms.uNF.value.set(cam.near, cam.far);
    R.blit(linMat, lin);
    // 4. the effects
    cam.layers.set(1); r.setRenderTarget(hdr); r.render(W.scene, cam); cam.layers.set(0);
    R.sceneInfo.calls = r.info.render.calls - passes; R.sceneInfo.triangles = r.info.render.triangles - passes;
    // 5. bloom
    const g = G || { exp: 1, con: 1, sat: 1, lo: [1, 1, 1], hi: [1, 1, 1], vig: 0.3, bloom: 0.08 }, ex = EXPOSE * g.exp * R.bright * (1 + (R.flash || 0));      // (flash: a near lightning strike, weather.js)
    preMat.uniforms.tMap.value = hdr.texture; preMat.uniforms.uPx.value.set(1 / R.w, 1 / R.h); preMat.uniforms.uExp.value = ex;
    R.blit(preMat, chain[0]);
    for (let i = 1; i < chain.length; i++) { downMat.uniforms.tMap.value = chain[i - 1].texture; downMat.uniforms.uPx.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height); R.blit(downMat, chain[i]); }
    for (let i = chain.length - 2; i >= 0; i--) { upMat.uniforms.tMap.value = chain[i + 1].texture; upMat.uniforms.uPx.value.set(0.5 / chain[i + 1].width, 0.5 / chain[i + 1].height); R.blit(upMat, chain[i]); }
    // 6. the look, onto the screen
    const f = finalMat.uniforms;
    f.tScene.value = hdr.texture; f.tBloom.value = chain[0].texture; f.uBpx.value.set(1 / chain[0].width, 1 / chain[0].height);
    f.uA.value.set(ex, g.con, g.sat, IW.S && IW.S.motion ? g.vig * 0.6 : g.vig); f.uB.value.set(g.bloom, 0.014, W.time, R.w / R.h);
    f.uLo.value.fromArray(g.lo); f.uHi.value.fromArray(g.hi);
    R.blit(finalMat, null);
  };
  // build every shader now: compile what the scene holds (seen or not), then draw one whole frame
  R.warm = function () {
    if (!R.ok) return;
    renderer.getDrawingBufferSize(size); if (size.x !== R.w || size.y !== R.h || !hdr) alloc(size.x, size.y);
    renderer.setRenderTarget(hdr); renderer.compile(W.scene, W.camera); renderer.setRenderTarget(null);
    R.render(0);
  };
})();
