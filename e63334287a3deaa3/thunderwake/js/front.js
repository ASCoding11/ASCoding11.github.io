/*
 * The storm all round (TW.Front): a wall of thunderheads on the edge of the sea with rain hanging under it, lit by the sun's side of the sky and from
 * inside by its own lightning. One mesh that goes where the camera goes; it hides the ruler line where the sea stops.
 *   Front.set(k)   0 none, 1 the whole wall (fades there)   Front.step(dt)   Front.drift: how fast it goes by   Front.clear()
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, H = TW.Front = { k: 0, to: 0, drift: 0 }, mesh = null, U = null, next = 2, fl = [];
  function build() {
    var n = 64, p = [], ix = [], i; for (i = 0; i <= n; i++) { var a = i / n * 6.28319; p.push(Math.sin(a), 0, Math.cos(a), Math.sin(a), 1, Math.cos(a)); if (i < n) { var k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    U = Object.assign({ tNoise: { value: R.noise }, uT: { value: 0 }, uK: { value: 0 }, uR: { value: 1700 }, uFl: { value: [new T.Vector4(), new T.Vector4()] }, uSkyFog: R.fogU, uFogD: TW.FX.fogD, uAmb: { value: new T.Color() } }, R.skyU);
    var m = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: U,
      vertexShader: 'uniform float uR; varying vec3 vP; void main(){ vP = vec3(position.x, position.y, position.z); vec3 q = vec3(cameraPosition.x + position.x * uR, mix(-30.0, uR * 0.42, position.y), cameraPosition.z + position.z * uR); vP.y = (q.y - cameraPosition.y) / uR; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }',
      fragmentShader: [R.SKY_GLSL, TW.FX.HAZE, 'uniform sampler2D tNoise; uniform float uT; uniform float uK; uniform vec4 uFl[2]; uniform vec3 uAmb; varying vec3 vP;',
        // heaps: round on top, creased between
        'float bil(vec2 p){ vec2 w = (texture2D(tNoise, p * 0.7 + 0.2).rg - 0.5) * 0.10; float a = texture2D(tNoise, p + w).r, b = texture2D(tNoise, p * 2.3 + w * 1.4 + 0.4).r, c = texture2D(tNoise, p * 5.3 + w * 2.0 + 0.8).r; return (1.0 - abs(a * 2.0 - 1.0)) * 0.55 + (1.0 - abs(b * 2.0 - 1.0)) * 0.30 + c * 0.15; }',
        'void main(){ vec3 d = normalize(vP); float a = atan(vP.x, vP.z) / 6.28319, h = vP.y; float s = a + uT;',
        // how high the heads stand here: a few great ones and the low roll between them, heaped
        ' float sx = clamp((uSunDir.x * d.z - uSunDir.z * d.x) * 4.0, -1.0, 1.0); vec2 q = vec2(s * 2.0, h * 0.75); float n = bil(q), nl = bil(q + vec2(sx * 0.010, 0.013));',
        ' float big = texture2D(tNoise, vec2(s + (n - 0.5) * 0.045, 0.13 + h * 0.10)).r, mid = texture2D(tNoise, vec2(s * 3.0 + (n - 0.5) * 0.10, 0.57 + h * 0.2)).g; float top = 0.10 + 0.34 * smoothstep(0.30, 0.66, big) + 0.10 * smoothstep(0.35, 0.7, mid); float edge = top * (0.45 + 0.95 * n) - h; float body = smoothstep(0.0, 0.055, edge);',
        ' float base = 0.050 + 0.045 * mid; float under = smoothstep(base + 0.014, base - 0.014, h);',
        // cloud: bright towards the light, dark in its folds, its feet nearly black
        ' float lit = clamp((n - nl) * 3.2 + 0.40, 0.0, 1.0), sd = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSunDir.x, 0.0001, uSunDir.z))), 0.0), 3.0); vec3 sky = hazeC(vec3(d.x, 0.02, d.z)); vec3 c = mix(uAmb * 0.030, uAmb * 0.26 + uSunCol * sd * 0.50, lit * (0.35 + 0.65 * smoothstep(0.02, 0.28, h))); c = mix(c, sky, 0.30 - 0.18 * smoothstep(0.0, 0.2, h)); c += uSunCol * sd * smoothstep(0.03, 0.0, edge) * 0.35;',
        ' for (int i = 0; i < 2; i++) { float da = abs(fract(a - uFl[i].x + 0.5) - 0.5), dh = h - uFl[i].y; c += vec3(0.62, 0.74, 1.0) * uFl[i].w * exp(-(da * da * 900.0 + dh * dh * 130.0)) * (0.25 + 1.5 * n * lit); }',
        // rain under it, in curtains that lean
        ' float cur = smoothstep(0.38, 0.72, texture2D(tNoise, vec2(s * 5.0 + h * 0.5, 0.37)).r) , st = texture2D(tNoise, vec2(s * 46.0 + h * 4.6, h * 0.5 + uT * 3.0)).g; float rain = under * mix(1.0, (0.45 + 0.55 * cur) * (0.80 + 0.30 * st), smoothstep(-0.004, 0.016, h)); vec3 rc = mix(sky, uAmb * 0.055 + uSunCol * sd * 0.07, (0.22 + 0.72 * cur) * (0.7 + 0.3 * st) * smoothstep(-0.006, 0.034, h));',
        ' float al = max(body * (1.0 - under), rain * step(h, top)); vec3 col = mix(c, rc, under); al *= smoothstep(-0.030, -0.004, h); gl_FragColor = vec4(col, al * uK);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n') });
    mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'front';
  }
  H.set = function (k, now) { H.to = k; if (now) H.k = k; if (k > 0 && !mesh) build(); if (k > 0 && !mesh.parent) R.scene.add(mesh); };
  H.step = function (dt) {
    if (!mesh || !mesh.parent) return; H.k = M.damp(H.k, H.to, .8, dt); if (H.to === 0 && H.k < .01) { mesh.parent.remove(mesh); return; } U.uK.value = H.k; U.uT.value += dt * (.00035 + H.drift * .00004); U.uAmb.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity * .5);
    next -= dt; if (next < 0) { next = M.rnd(1.2, 4.5); var a = M.rnd(-.3, .3); fl.push({ a: a < 0 ? a + 1 : a, h: M.rnd(.05, .20), t: 0, k: M.rnd(.5, 1.3) * (TW.settings.flashes ? 1 : .25), n: M.rnd(6, 11) }); if (fl.length > 2) fl.shift(); if (TW.Audio && Math.random() < .5) TW.Audio.play('thunder' + (1 + Math.floor(Math.random() * 3)), { vol: .16, rate: .8 }); }
    for (var i = 0; i < 2; i++) { var f = fl[i], v = U.uFl.value[i]; if (!f) { v.w = 0; continue; } f.t += dt; var e = Math.exp(-f.t * 5) * f.k * (TW.settings.flashes ? .55 + .45 * Math.sin(f.t * f.n * 6) : 1); v.set(f.a, f.h, 0, Math.max(0, e)); }
  };
  H.clear = function () { if (mesh && mesh.parent) mesh.parent.remove(mesh); H.k = H.to = 0; H.drift = 0; fl.length = 0; };
})();
