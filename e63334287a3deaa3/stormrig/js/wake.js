/*
 * What somebody fast leaves in the sea (SR.Wake): the hero skimming it, the launch, the gunboats, the lifeboat.
 *   - two sheets of water torn up on either side. They burst out, hang and fall back; their shape is worked out from how long ago each stretch was
 *     passed, so they are as whole at any speed, and there is one draw for all of them
 *   - a white trail. It does not lie on the sea but is in it: drawn from above into a small picture of the water round the camera, which the sea reads as
 *     foam of its own (water.js, tWake). So it rides the waves, tears like all other foam and never cuts through a crest
 *
 *   var w = SR.Wake({ half: .5, high: 2, wide: 3, w0: 1, w1: 4, life: 3 })   metres: half its width, how high and how far out the sheets go, the trail's
 *                                 half width at first and at last; seconds the trail lasts. high 0: only a trail
 *   w.at(x, z, ux, uz, k)         once a drawn frame: where it is now, which way it goes (a unit vector), how strong it is (0 nothing; it may come and go)
 *   w.end()                       no more of it. What is in the water already dies away
 *   SR.Wake.boat(long, half, top) the same for a boat: how long she is, half how wide, at how many m/s it is all there
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, F = SR.FX, H = SR.Water, MAX = 900, S = 24, FALL = 1.05, list = [], D, buf, sheetG, sheet, flatG, flat, scn, cam, rt, clear = new T.Color(), size, dirty = true, up = false;
  // i0, i1: two places it passed, and when · i2, i3: which way it went there, how strong, how far along · i4: half, high, wide, life · i5: trail at first and at last, how white, a number of its own
  var DECL = 'attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3; attribute vec4 i4; attribute vec4 i5; uniform float uT;\n';

  function strips(v, ix) { var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); for (var i = 0; i < 6; i++) g.setAttribute('i' + i, new T.InterleavedBufferAttribute(buf, 4, i * 4)); g.instanceCount = 0; return g; }
  function build() {
    if (sheet) return; D = new Float32Array(MAX * S); buf = new T.InstancedInterleavedBuffer(D, S); buf.setUsage(T.DynamicDrawUsage); var v = [], ix = [], i, j, o, K = 5;
    for (var s = -1; s < 2; s += 2) for (j = 0; j <= K; j++) { o = v.length / 3; v.push(0, j / K, s, 1, j / K, s); if (j < K) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    sheetG = strips(v, ix);
    sheet = new T.Mesh(sheetG, F.kit.blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: F.kit.uni({ uT: F.time, uSun: F.kit.sun, uAmb: F.kit.amb, uTall: { value: 0 } }),
      vertexShader: [DECL + 'uniform sampler2D tNoise; varying vec4 vS; varying vec3 vD; varying float vH;',
        'void main(){ float a = position.x, h = position.y, g = position.z; vec4 p = mix(i0, i1, a), d = mix(i2, i3, a); float t = max(0.0, uT - p.w); vec2 u = d.xy / max(length(d.xy), 0.01), n = vec2(u.y, -u.x) * g;',
        // out in a burst, held back by the air, down again: what was thrown least comes down first
        ' float r = texture2D(tNoise, vec2(d.w * 0.027 + g * 0.37 + i5.w, 0.21 + g * 0.1)).g, k = d.z * (0.50 + 0.95 * r), y = h * i4.y * k * (1.0 - exp(-t * 13.0)) - 3.1 * t * t, l = i4.x + i4.z * min(d.z, 0.85 + 0.15 * d.z) * (0.22 + 0.78 * h) * (1.0 - exp(-t * 8.0)) + h * t * 1.2;',
        ' vec3 q = vec3(p.x + n.x * l, p.y + max(y, -0.15), p.z + n.y * l); q.xz += u * h * k * 1.6 * (1.0 - exp(-t * 6.0)); vS = vec4(d.w + g * 31.0 + i5.w * 90.0, h, t, d.z); vH = i4.y * d.z; vD = q - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); if (t > ' + FALL + ') gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'].join('\n'),
      fragmentShader: ['uniform float uT; uniform float uTall; uniform sampler2D tNoise; uniform vec3 uSun; uniform vec3 uAmb; varying vec4 vS; varying vec3 vD; varying float vH;', F.HAZE, F.kit.SEE,
        'void main(){ float x = vS.x, h = clamp(vS.y, 0.0, 1.0), t = vS.z, m = h * vH; float s1 = texture2D(tNoise, vec2(x * 0.050, m * 0.055 - t * 0.12)).r, s2 = texture2D(tNoise, vec2((x - m * 0.55) * 0.170 + 0.3, m * 0.115 - t * 0.28)).g, s3 = texture2D(tNoise, vec2((x - m * 0.75) * 0.41 + 0.1, m * 0.235 - t * 0.55)).g, s4 = texture2D(tNoise, vec2(x * 0.93 + 0.6, m * 0.55 - t * 0.9)).r, d = s1 * 0.32 + s2 * 0.38 + s3 * 0.32 + s4 * 0.16;',
        ' float th = 0.24 + 0.36 * h * h + t * 0.24 + (1.0 - vS.w) * 0.22, st = smoothstep(th, th + 0.36, d), a = st * (1.0 - smoothstep(0.70, 1.0, h)) * (1.0 - smoothstep(0.55, 1.0, t)); a *= smoothstep(0.0, 0.17, h + (s2 - 0.52) * 0.42) * 0.94 * mix(0.30, 1.0, smoothstep(1.5, 6.0, length(vD))) * smoothstep(0.4, 1.2, length(vD)); a *= mix(1.0, 0.12 + 0.88 * smoothstep(3.0, 9.0, length(vD)), uTall); if (a < 0.004) discard;',
        ' float w = clamp(0.20 + 0.90 * s3 * st + 0.35 * (s4 - 0.3) + 0.22 * h, 0.0, 1.0); vec3 c = mix(vec3(0.20, 0.31, 0.34), vec3(0.88, 0.95, 0.98), w) * (uAmb * 1.2 + uSun * (0.25 + 0.45 * w)); a *= clamp((solid() - 1.0 / gl_FragCoord.w) * 2.5 + 0.15, 0.0, 1.0);',
        ' gl_FragColor = vec4(mix(c, hazeC(vD), hazeF(vD)) * a, a);', F.kit.OUT, '}'].join('\n') })));
    sheet.frustumCulled = false; sheet.renderOrder = 18; sheet.visible = false;
    // the trail, seen from above
    var C = [-1, -.8, -.5, 0, .5, .8, 1]; v = []; ix = []; C.forEach(function (s, j) { o = v.length / 3; v.push(0, s, 0, 1, s, 0); if (j < C.length - 1) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); });
    flatG = strips(v, ix); flat = new T.Mesh(flatG, new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { uT: F.time, uWake: H.wake.at },
      vertexShader: DECL + 'uniform vec4 uWake; varying vec4 vK; void main(){ float a = position.x, s = position.y; vec4 p = mix(i0, i1, a), d = mix(i2, i3, a); float t = max(0.0, uT - p.w), f = t / i4.w; vec2 u = d.xy / max(length(d.xy), 0.01); float w = mix(i5.x, i5.y, sqrt(min(f, 1.0))) * (0.6 + 0.4 * d.z); vec2 q = p.xz + vec2(u.y, -u.x) * s * w; vK = vec4(s, t, f, d.z * i5.z); gl_Position = vec4((q - uWake.xy) / uWake.z * 2.0, 0.0, 1.0); if (f > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
      // churned white in the middle at first, two lines that run apart, and thin foam between them that stays longest
      fragmentShader: 'varying vec4 vK; void main(){ float s = abs(vK.x), m = exp(-s * s * 5.0) * exp(-vK.z * 3.2) * 1.1, e = smoothstep(0.40, 0.80, s) * (1.0 - smoothstep(0.84, 1.0, s)) * exp(-vK.z * 1.9) * 0.82, b = 0.50 * (1.0 - s * s) * exp(-vK.z * 1.2); gl_FragColor = vec4(vec3(max(m, max(e, b)) * vK.w * (1.0 - smoothstep(0.55, 1.0, vK.z))), 1.0); }' }));
    flat.frustumCulled = false; scn = new T.Scene(); scn.add(flat); cam = new T.Camera(); size = R.q.sea ? 512 : 256; rt = new T.WebGLRenderTarget(size, size, { depthBuffer: false }); H.wake.tex.value = rt.texture;
  }
  function pass() { var r = R.renderer, was = r.getRenderTarget(), a = r.getClearAlpha(); r.getClearColor(clear); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(scn, cam); r.setRenderTarget(was); r.setClearColor(clear, a); }
  R.later.push(function (L, add) { if (!H.on) return; build(); add(new T.Mesh(sheetG, sheet.material)); flatG.instanceCount = 1; pass(); flatG.instanceCount = 0; dirty = true; });

  function put(n, a, b, w) {
    var o = n * S; D[o] = a.x; D[o + 1] = a.y; D[o + 2] = a.z; D[o + 3] = a.t; D[o + 4] = b.x; D[o + 5] = b.y; D[o + 6] = b.z; D[o + 7] = b.t; D[o + 8] = a.ux; D[o + 9] = a.uz; D[o + 10] = a.k; D[o + 11] = a.d; D[o + 12] = b.ux; D[o + 13] = b.uz; D[o + 14] = b.k; D[o + 15] = b.d;
    D[o + 16] = w.half; D[o + 17] = w.high; D[o + 18] = w.wide; D[o + 19] = w.life; D[o + 20] = w.w0; D[o + 21] = w.w1; D[o + 22] = w.foam; D[o + 23] = w.seed;
  }
  SR.Wake = function (o) {
    build(); var w = { half: .5, high: 2, wide: 3, w0: 1, w1: 4, life: 3, foam: 1, gap: 1.2, q: [], d: 0, head: null, over: false, seed: Math.random() }; for (var k in o) w[k] = o[k];
    w.at = function (x, z, ux, uz, k) {
      var t = F.time.value, h = w.head, l = w.q[w.q.length - 1]; if (k < .02 && (!h || h.k < .02)) { w.head = null; return; }
      if (h && t - h.t > .3) h = w.head = null; var m = h ? Math.hypot(x - h.x, z - h.z) : 0; if (m > 30) { h = w.head = null; m = 0; } w.d += m;
      var s = { x: x, y: H.on ? H.height(x, z) : 0, z: z, t: t, ux: ux, uz: uz, k: k, d: w.d, cut: !h }; if (!h || !l) { w.q.push(s); w.head = Object.assign({}, s, { cut: false }); return; }
      if (s.d - l.d >= Math.max(w.gap, m / Math.max(t - h.t, .001) * .04)) { s.cut = false; w.q.push(s); w.head = Object.assign({}, s); } else { s.cut = false; w.head = s; }
    };
    w.end = function () { w.over = true; }; list.push(w); return w;
  };
  // a boat's: sheets off her stem and the two lines that run out from it, and churned water behind her. b.at(x, z, yaw, speed) once a drawn frame
  SR.Wake.boat = function (long, half, top) {
    var g = Math.max(1, long / 6), bow = SR.Wake({ half: half * .3, high: 1.1 + long * .05, wide: half * 1.2 + 1, w0: half * .6, w1: half * 2.8 + 2.5, life: 6, foam: .95, gap: g }), aft = SR.Wake({ high: 0, w0: half * .95, w1: half * 1.7 + 1, life: 9, foam: 1.05, gap: g });
    var up = 0, was = -9, slam = 0, wet = 0;
    return { at: function (x, z, yaw, v) {
      var s = Math.sin(yaw), c = Math.cos(yaw), bx = x + s * long * .42, bz = z + c * long * .42, t = F.time.value, dt = t - was, y = H.on ? H.height(bx, bz) : 0, u = H.on ? y - H.height(x, z) : 0;
      // she puts her bow into a wave: the faster the sea comes up at it, the more she throws
      if (dt > 0 && dt < .3) { var hit = M.sat(((u - up) / dt * Math.min(1, 11 / v) - .5) / 1.1) * M.sat(v / 5); if (hit > .5 && t > wet) { wet = t + .9; F.spray(bx, y + .3, bz, s * Math.min(6, v * .45), 3.2 + 3 * hit, c * Math.min(6, v * .45), .7 + half * .3, 4); } slam = Math.max(slam * Math.exp(-dt * 3), hit); }
      up = u; was = t; bow.at(bx, bz, s, c, M.sat((v - 1) / (top || 9)) * (.72 + 1.4 * slam)); aft.at(x - s * long * .47, z - c * long * .47, s, c, M.sat((v - .5) / 5));
    }, end: function () { bow.end(); aft.end(); } };
  };
  // once a drawn frame, when everybody has said where they are. What is still in the air keeps to the sea as it is now, not as it was: a storm lifts it by metres
  SR.on('ribbons', function () {
    if (!sheet || !H.on) return; var t = F.time.value, n = 0, y = 0, i, j, w, q, pas; for (i = list.length - 1; i >= 0; i--) { w = list[i]; q = w.q; while (q.length && t - q[0].t > w.life && (!q[1] || t - q[1].t > w.life)) q.shift(); if (w.over && !q.length) list.splice(i, 1); }
    for (pas = 0; pas < 2; pas++) { for (i = 0; i < list.length; i++) { w = list[i]; q = w.q; for (j = q.length; j > 0 && n < MAX; j--) { var a = q[j - 1], b = j === q.length ? w.head : q[j]; if (!b || b.cut || b.t < a.t || b.d - a.d < .02) continue; var young = w.high > 0 && t - b.t < FALL; if (young !== !pas) continue; if (young) { a.y = H.height(a.x, a.z); if (j === q.length) b.y = H.height(b.x, b.z); } put(n++, a, b, w); } } if (!pas) y = n; }
    if (sheet.parent !== R.scene) R.scene.add(sheet); sheet.visible = y > 0 && !H.hide; sheet.material.uniforms.uTall.value = R.camera.aspect < 1 ? 1 : 0;   // (an upright picture is half filled with what lies right under the eye)
    sheetG.instanceCount = y; flatG.instanceCount = n; H.wake.at.value.w = n ? 1 : 0; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * S); buf.needsUpdate = true; }
    if (!n) return; var c = R.camera, f = c.matrixWorld.elements, L = Math.hypot(f[8], f[10]) || 1; up = c.position.y > (up ? 62 : 74); var m = (size > 256 ? 280 : 220) * (up ? 2 : 1), px = m / size;   // (from high up one sees farther, and less closely)
    H.wake.at.value.set(Math.round((c.position.x - f[8] / L * m * .36) / px) * px, Math.round((c.position.z - f[10] / L * m * .36) / px) * px, m, 1); pass();
  });
  SR.on('levelClear', function () { list.length = 0; H.wake.at.value.w = 0; if (sheet) { sheet.visible = false; sheetG.instanceCount = flatG.instanceCount = 0; sheet.removeFromParent(); } });
})();
