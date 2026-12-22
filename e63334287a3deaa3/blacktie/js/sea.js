/*
 * The sea (RP.Sea): a grid that follows the camera with a slow swell in the vertex shader (Medium and High; S.height
 * gives the same swell to floating things), and one shader:
 *
 *   waves     three scales of one tiling picture of wind waves, drawn once at start-up: slopes, and slopes squared.
 *             Shrunk into the distance the slopes average away, and what they averaged (their spread) roughens the
 *             water instead: far water mirrors a higher, bluer part of the sky and the sun widens into a glitter path
 *   mirror    the photographed sky (RP.Sky), and near a coast the coast: the reflected ray is walked over the land's
 *             heights, so cliffs darken the water below them (Medium and High)
 *   body      sunlight that went in and came back: pale turquoise over a shallow bottom, deep blue offshore, by the
 *             depth from the land's heights
 *   foam      where the swell meets the shore and the rocks
 *
 * RP.Sea.update runs every frame, so it also drives the map's chunk streaming (RP.B.stream, RP.Flora.stream).
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, M = RP.M;
  var S = RP.Sea = {};
  var WAVES = [   // the swell: direction x, z, wavelength m, amplitude m
    [0.8, 0.6, 38, 0.22], [0.3, 0.95, 21, 0.13], [-0.5, 0.86, 13, 0.07], [0.95, -0.3, 8, 0.035]
  ];
  S.height = function (x, z, t) {
    if (!R.q || R.q.sea === 0) return 0;
    var y = 0;
    for (var i = 0; i < WAVES.length; i++) {
      var w = WAVES[i], k = 2 * Math.PI / w[2], c = Math.sqrt(9.8 / k), l = Math.hypot(w[0], w[1]);
      y += w[3] * Math.sin(k * ((w[0] * x + w[1] * z) / l) - c * k * t * 0.25);
    }
    return y;
  };

  // the tiling picture of wind waves: sixty waves that all fit the tile a whole number of times, most of them running
  // with the wind, longer ones higher. red, green: slope along x and z; blue: slope squared; alpha: height (0..1)
  function wavePicture(N) {
    var r = M.rng(77), w = [], i, a, k, kx, ky;
    while (w.length < 60) {
      k = 2 + 34 * Math.pow(r(), 1.7); a = 0.95 + (r() + r() + r() - 1.5) * 1.5;
      kx = Math.round(Math.cos(a) * k); ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue;
      w.push([kx, ky, r() * 6.283, Math.pow(Math.hypot(kx, ky), -1.75)]);
    }
    var sum = 0; for (i = 0; i < 60; i++) { k = Math.hypot(w[i][0], w[i][1]); sum += Math.pow(k * w[i][3], 2) / 2; }   // so the slopes' spread is 1 and the caller scales it
    var s = 1 / Math.sqrt(sum), rt = new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, R.aniso || 4) });
    var m = new T.ShaderMaterial({
      uniforms: { w: { value: w.map(function (v) { return new T.Vector4(v[0], v[1], v[2], v[3] * s); }) } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform vec4 w[60]; void main(){ vec2 g = vec2(0.0); float h = 0.0; for (int i = 0; i < 60; i++) { float p = 6.2831853 * dot(w[i].xy, vUv) + w[i].z; g += w[i].xy * w[i].w * cos(p); h += w[i].w * sin(p); } gl_FragColor = vec4(g, dot(g, g), 0.5 + h * 1.2); }'
    });
    var q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(), cam = new T.Camera(); q.frustumCulled = false; sc.add(q);
    var was = R.renderer.getRenderTarget(); R.renderer.setRenderTarget(rt); R.renderer.render(sc, cam); R.renderer.setRenderTarget(was);
    q.geometry.dispose(); m.dispose();
    return rt.texture;
  }

  // hf: the land's heights; reef: rocks standing in the water, [x, z, half size, top] four numbers each
  S.build = function (hf, reef) {
    var q = R.q.sea, seg = q === 2 ? 220 : q === 1 ? 150 : 80;
    // a square grid that is fine under the camera and stretches out past the horizon (16 km across)
    var g = new T.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2);
    var gp = g.attributes.position, INNER = 420, OUTER = 8000;
    for (var gi = 0; gi < gp.count; gi++) {
      var ux = gp.getX(gi), uz = gp.getZ(gi);
      gp.setX(gi, ux * INNER + Math.pow(Math.abs(ux), 4) * ux * (OUTER - INNER)); gp.setZ(gi, uz * INNER + Math.pow(Math.abs(uz), 4) * uz * (OUTER - INNER));
    }
    // the land's heights, for the water's depth and the coast it mirrors (half floats: phones can't smooth full ones)
    var data = new Uint16Array(hf.nx * hf.nz);
    for (var i = 0; i < data.length; i++) data[i] = T.DataUtils.toHalfFloat(hf.h[i]);
    for (i = 0; reef && i < reef.length; i += 4) {
      var rx = (reef[i] - hf.x0) / hf.cell, rz = (reef[i + 1] - hf.z0) / hf.cell, rr = reef[i + 2] / hf.cell * 0.9 + 0.35;
      for (var jz = Math.max(0, Math.ceil(rz - rr)); jz <= Math.min(hf.nz - 1, rz + rr); jz++) for (var jx = Math.max(0, Math.ceil(rx - rr)); jx <= Math.min(hf.nx - 1, rx + rr); jx++) { var o = jz * hf.nx + jx; data[o] = T.DataUtils.toHalfFloat(Math.max(hf.h[o], Math.min(reef[i + 3], 0.3))); }
    }
    var tex = new T.DataTexture(data, hf.nx, hf.nz, T.RedFormat, T.HalfFloatType);
    tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
    var u = Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), {
      uTime: { value: 0 }, tLand: { value: tex }, uHF: { value: new T.Vector4(hf.x0 - hf.cell / 2, hf.z0 - hf.cell / 2, hf.nx * hf.cell, hf.nz * hf.cell) },
      tWave: { value: wavePicture(q ? 512 : 256) }, uSwell: { value: q > 0 ? 1 : 0 }, uSunDir: { value: R.sunDir }, uSun: { value: new T.Color() }, uFill: { value: new T.Color() }
    });
    u.uHazeRing = RP.Sky.fogU; for (var k in RP.Sky.U) u[k] = RP.Sky.U[k];
    var wv = WAVES.map(function (w) { return 'vec4(' + w.map(function (n) { return n.toFixed(3); }).join(',') + ')'; });
    var mat = S.mat = new T.ShaderMaterial({
      uniforms: u, fog: true, transparent: true, depthWrite: true, defines: q > 0 ? { SEA_FINE: '' } : {},
      vertexShader: [
        'uniform float uTime; uniform float uSwell; varying vec3 vW; varying float vH;',
        '#include <fog_pars_vertex>',
        'const vec4 WV[4] = vec4[4](' + wv.join(',') + ');',
        'void main(){',
        '  vec4 w = modelMatrix * vec4(position, 1.0); vec3 p = w.xyz; float h = 0.0;',
        '  for (int i = 0; i < 4; i++) { vec4 q = WV[i]; float k = 6.2831/q.z; float c = sqrt(9.8/k);',
        '    float ph = k*dot(normalize(q.xy), p.xz) - c*k*uTime*0.25; h += q.w*sin(ph); }',
        '  h *= uSwell * (1.0 - smoothstep(150.0, 400.0, length(p.xz - cameraPosition.xz)));',   // (the grid is too coarse for it further out)
        '  w.y += h; vW = w.xyz; vH = h;',
        '  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        RP.Sky.GLSL,
        'uniform float uTime; uniform sampler2D tLand; uniform sampler2D tWave; uniform vec4 uHF; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uFill; varying vec3 vW; varying float vH;',
        '#include <fog_pars_fragment>',
        'float land(vec2 p){ vec2 uv = (p - uHF.xy) / uHF.zw; vec2 o = step(vec2(0.0), uv) * step(uv, vec2(1.0)); return mix(-40.0, texture2D(tLand, uv).r, o.x * o.y); }',
        'void main(){',
        '  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;',
        // the waves: slope, and the spread of the slopes this pixel is too large to show
        '  vec2 p = vW.xz; float spread = 0.0016; vec2 sl = vec2(0.0); vec4 w;',
        '  w = texture2D(tWave, p * 0.0117 + uTime * vec2(-0.0052, -0.0071)); sl += w.xy * 0.055; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0030; float crest = w.a;',
        '  w = texture2D(tWave, vec2(p.y, -p.x) * 0.043 + uTime * vec2(-0.021, 0.009)); sl += vec2(-w.y, w.x) * 0.075; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0056;',
        '  #ifdef SEA_FINE',
        '  w = texture2D(tWave, p.yx * 0.19 + uTime * vec2(-0.047, -0.061)); sl += w.yx * 0.085; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0072;',
        '  #else',
        '  spread += 0.0072;',
        '  #endif',
        '  vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)); float rough = sqrt(spread);',
        '  float depth = max(0.0, vH - land(p));',
        // the mirror: seen from low down the wave sides turned toward us are what shows, so the ray goes up by the spread
        '  vec3 Nv = normalize(N + vec3(V.x, 0.0, V.z) * rough * 1.1 * (1.0 - V.y)); float cv = max(dot(Nv, V), 0.02);',
        '  float fres = 0.02 + 0.98 * pow(1.0 - cv, 5.0 * exp(-2.0 * rough)) / (1.0 + 16.0 * pow(rough, 1.5));',
        '  vec3 rf = reflect(-V, Nv); rf.y = abs(rf.y) + 0.01; rf = normalize(rf);',
        '  vec3 refl = skyAt(rf, 1.5 + rough * 22.0);',
        '  #ifdef SEA_FINE',
        '  { float hit = 0.0, top = 0.0, t = 5.0; for (int i = 0; i < 6; i++) { vec3 s = vW + rf * t; float h = land(s.xz); float k = clamp((h - s.y) * 0.25 + 0.5, 0.0, 1.0) * step(1.0, h); if (k > hit) { hit = k; top = h; } t *= 2.1; }',
        '    vec3 coast = (uSun * 0.35 + uFill) * mix(vec3(0.20, 0.185, 0.15), vec3(0.085, 0.10, 0.05), smoothstep(14.0, 70.0, top)); refl = mix(refl, coast, hit * 0.85); }',
        '  #endif',
        // what comes back out of the water: the bottom through it (red goes first), and the blue of the water itself
        '  vec3 lit = uSun * max(uSunDir.y, 0.0) + uFill;',
        '  vec3 body = lit * (vec3(0.30, 0.285, 0.24) * exp(-vec3(0.62, 0.125, 0.10) * depth * 1.9) * smoothstep(0.0, 0.5, depth + 0.35) + vec3(0.004, 0.030, 0.056) * (1.0 - exp(-depth * 0.22)));',
        '  body += lit * vec3(0.004, 0.045, 0.045) * smoothstep(0.45, 0.95, crest) * (1.0 - smoothstep(40.0, 260.0, dist));',   // light through the crests
        '  vec3 col = mix(body, refl, fres);',
        // the sun: how many of the little slopes in this pixel face just the right way
        '  vec3 H = normalize(uSunDir + V); vec2 hs = -H.xz / max(H.y, 0.05) - sl; float s2 = spread * 0.5 + 0.0009;',
        '  float gl = exp(-0.5 * dot(hs, hs) / s2) / (6.2832 * s2) * (0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0)) / (4.0 * pow(max(H.y, 0.2), 4.0) * max(V.y, 0.06));',
        '  col += uSun * min(gl * 0.55, 9.0);',
        // foam: a ragged edge that comes and goes with the swell, and a second, thinner line behind it
        '  float reach = 0.55 + 0.4 * sin(uTime * 0.9 + dot(p, vec2(0.21, 0.13)));',
        '  if (depth < 2.2) { float f1 = texture2D(tWave, p * 0.31 + uTime * 0.02).a, f2 = texture2D(tWave, p.yx * 0.83 - uTime * 0.03).a, lace = smoothstep(0.36, 0.62, f1 * 0.55 + f2 * 0.45);',
        '    float foam = (1.0 - smoothstep(0.0, reach, depth)) * (0.35 + 0.65 * lace) + (1.0 - smoothstep(0.0, 0.22, abs(depth - reach - 0.75))) * lace * 0.55;',
        '    col = mix(col, lit * 0.62, clamp(foam, 0.0, 0.92)); }',
        '  float alpha = mix(0.35, 1.0, smoothstep(0.0, 1.8, depth)); alpha = max(alpha, fres);',
        '  gl_FragColor = vec4(col, alpha);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '  #include <fog_fragment>',
        '}'
      ].join('\n')
    });
    S.step = INNER * 2 / seg;
    var m = S.mesh = new T.Mesh(g, mat);
    m.frustumCulled = false; m.renderOrder = 2;
    R.scene.add(m);
    S.atmos();
    return m;
  };
  // a still pool (the villa's): a glassy, see-through teal surface over a tiled basin built by the map
  S.pool = function (x, y, z, w, d) {
    var g = new T.PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2);
    var m = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: RP.col('#3f9aa0'), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.62,
      envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }));
    m.position.set(x, y, z); m.renderOrder = 2; m.receiveShadow = true;
    R.scene.add(m); return m;
  };
  // the time of day changed: the light on the water; street lamps and lit windows glow at dusk, barely by day
  S.atmos = function () {
    if (RP.MapTex) RP.MapTex.glowU.value = R.atmosName === 'dusk' ? 1 : R.atmosName === 'golden' ? 0.3 : 0.015;
    if (S.mat) { var u = S.mat.uniforms; u.uSun.value.copy(R.sun.color).multiplyScalar(R.sun.intensity); u.uFill.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity); }
  };
  S.update = function (t, cam) {
    if (RP.B && RP.B.stream) RP.B.stream(cam);   // the map's chunks follow the camera too (see build.js)
    RP.Flora.stream(cam);                        // and so do the plants (flora.js)
    if (!S.mesh) return;
    S.mat.uniforms.uTime.value = t;
    var st = S.step;
    S.mesh.position.set(Math.round(cam.position.x / st) * st, 0, Math.round(cam.position.z / st) * st);
  };
})();
