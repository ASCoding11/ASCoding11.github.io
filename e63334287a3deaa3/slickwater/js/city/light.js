/*
 * The light of a city (RP.CityLight). Two kilometres of buildings can't all go in a shadow map, so they go in one
 * picture instead: how high the roofs are, seen from straight above, a metre a step on High (2 m on Medium). It is filled
 * tile by tile as the city streams in, and everything that depends on what stands round a spot reads it:
 *
 *   the sun      tCityS: how high the shadow reaches above every spot, and how far off its caster is (so the edge gets softer
 *                with distance, as it does in life). A point is in the sun when it is higher than that. Worked out by the
 *                graphics card in ten passes that each look twice as far toward the sun; only when tiles or the sun change
 *   the shade    citySky(): how much sky a spot sees, from how high the roofs round it are on average: dark at the
 *                bottom of a canyon of towers, open in a square
 *   mirrors      cityMirror(): a few steps along the reflected ray through the same picture tell a window whether it
 *                mirrors the sky or the building across the street
 *   the night    cityLamps(): the street lamps' light, from a second picture drawn from above (night.js)
 *
 * The heights wrap round (a tile always lands on the same spot of the picture); the shadow picture does not, it covers
 * uCity.xy .. + 1 / uCity.z. Every material gets the functions through the haze's shader chunk (sky.js).
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, L = RP.CityLight = {};
  var SPAN = 2048, TILE = 256, NT = SPAN / TILE;
  L.span = SPAN;
  // uCity: the window's corner (x, z), 1 / its size, 1 when there is a city · uCity2: metres a step, softness of the
  // sun's edge, how strongly the canyons darken, how dark it is (night, 0 to 1)
  L.U = { tCityH: { value: null }, tCityS: { value: null }, uCity: { value: new Float32Array([0, 0, 1 / SPAN, 0]) }, uCity2: { value: new Float32Array([1, 0.006, 1, 0]) }, uSunDir: { value: new Float32Array([0, 1, 0]) },
    uSunC: { value: new Float32Array([1, 1, 1]) }, uSkyC: { value: new Float32Array([1, 1, 1]) } };
  L.GLSL = [
    'uniform sampler2D tCityH; uniform sampler2D tCityS; uniform vec4 uCity; uniform vec4 uCity2; uniform vec3 uSunDir; uniform vec3 uSunC; uniform vec3 uSkyC;',
    'float cityH(vec2 xz, float lod){ return textureLod(tCityH, xz * uCity.z, lod).r; }',
    'float citySun(vec3 p, vec3 n){',
    '  if (uCity.w < 0.5) return 1.0;',
    '  p += uSunDir * (uCity2.x * 1.5 / max(length(uSunDir.xz), 0.05)); vec2 uv = (p.xz + n.xz * uCity2.x * 1.5 - uCity.xy) * uCity.z, e = abs(uv - 0.5); float edge = max(e.x, e.y); if (edge > 0.5) return 1.0;',
    '  vec2 s = textureLod(tCityS, uv, 0.0).rg; float w = 0.22 + s.g * uCity2.y;',
    '  return smoothstep(-w, w, p.y + 0.35 - s.r);',
    '}',
    'float citySky(vec3 p, vec3 n){',
    '  if (uCity.w < 0.5) return 1.0;',
    '  vec2 u = (p.xz + n.xz * 7.0) * uCity.z; float l = -log2(uCity2.x);',
    '  float a = textureLod(tCityH, u, 3.0 + l).r - p.y, b = textureLod(tCityH, u, 4.6 + l).r - p.y, c = textureLod(tCityH, u, 6.0 + l).r - p.y;',
    '  return 1.0 / (1.0 + uCity2.z * (max(a, 0.0) * 0.022 + max(b, 0.0) * 0.012 + max(c, 0.0) * 0.006));',
    '}'
  ].join('\n');
  // for materials with windows and other mirrors (needs skyAt, sky.js): the sky, or what stands in the way of it
  L.MIRROR = [
    'vec3 cityMirror(vec3 p, vec3 r, float lod){',
    '  vec3 sky = skyAt(vec3(r.x, max(r.y, 0.015), r.z), lod); sky = mix(sky, hazeAt(r), exp(-max(r.y, 0.0) * 14.0) * 0.85);',
    '  if (uCity.w < 0.5) return sky;',
    '  float hit = 0.0, t = 9.0, near = 1.0; vec3 q = p; float l = -log2(uCity2.x);',
    '  for (int i = 0; i < MIRROR_N; i++) {',
    '    vec3 s = p + r * t; float h = textureLod(tCityH, s.xz * uCity.z, max(0.0, log2(t * 0.09) + l)).r, k = smoothstep(-0.5, 0.5, (h - s.y) / (1.0 + t * 0.045));',
    '    if (k > hit) { q = mix(s, q, hit); near = 1.0 - t / 700.0; hit = k; } t *= MIRROR_K;',
    '  }',
    // what stands there: masonry with rows of dark windows, in the sun or not
    '  float lit = citySun(q - vec3(r.x, 0.0, r.z) * 6.0, vec3(0.0)) * max(0.0, -dot(normalize(r.xz + 1e-4), uSunDir.xz));',
    '  vec3 alb = mix(vec3(0.30, 0.245, 0.20), vec3(0.36, 0.34, 0.31), fract(sin(dot(floor(q.xz / 34.0), vec2(12.9, 78.2))) * 437.5));',
    '  vec3 b = alb * (uSkyC * 0.42 * citySky(q, vec3(0.0)) + uSunC * lit * 0.30); b *= 0.80 + 0.2 * smoothstep(0.35, 0.6, abs(fract(q.y / 3.6) - 0.5) * 2.0);',
    '  if (r.y < 0.0) { vec3 g = vec3(0.09) * (uSkyC * 0.6 * citySky(vec3(p.x, 0.0, p.z) + vec3(r.x, 0.0, r.z) * 8.0, vec3(0.0)) + uSunC * 0.3 * citySun(vec3(p.x + r.x / -r.y * p.y, 0.2, p.z + r.z / -r.y * p.y), vec3(0.0)));',
    '    float gd = p.y / max(-r.y, 0.001); float seen = hit > 0.5 ? step(gd, length(q - p)) : 1.0; b = mix(b, g, seen); hit = max(hit, 1.0 - exp(r.y * 60.0)); }',
    '  return mix(sky, b, hit);',
    '}'
  ].join('\n');

  var own = [], dirty = true, step = -1, cx = 1e9, cz = 1e9, N = 2048, M = 1, HT, A, B, front, quad, scene, cam, first, sweep, copy;
  L.on = false;
  L.init = function () {
    var q = R.qname; if (q === 'low') { L.on = false; return; }
    N = q === 'high' ? 2048 : 1024; M = SPAN / N; L.U.uCity2.value[0] = M;
    HT = L.U.tCityH.value = new T.DataTexture(null, N, N, T.RedFormat, T.HalfFloatType);
    HT.wrapS = HT.wrapT = T.RepeatWrapping; HT.magFilter = T.LinearFilter; HT.minFilter = T.LinearMipmapLinearFilter; HT.generateMipmaps = true;
    HT.isTexture = false;   // so that three hands the same picture to every material instead of a copy of it
    HT.source.dataReady = false; HT.needsUpdate = true; R.renderer.initTexture(HT);   // (allocate only)
    var o = { type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false };
    A = new T.WebGLRenderTarget(N, N, o); B = new T.WebGLRenderTarget(N, N, o);
    front = new T.WebGLRenderTarget(N, N, Object.assign({}, o, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })); R.renderer.initRenderTarget(front);
    front.texture.isTexture = false; L.U.tCityS.value = front.texture;
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    var VS = 'varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    function mat(fs, u) { return new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false }); }
    first = mat('uniform sampler2D tH; uniform vec2 uO; void main(){ float h = textureLod(tH, v + uO, 0.0).r; gl_FragColor = vec4(h > 0.5 ? h : -40.0, 0.0, 0.0, 1.0); }', { tH: { value: null }, uO: { value: new T.Vector2() } });
    sweep = mat('uniform sampler2D tS; uniform vec4 uD; vec2 at(vec2 u){ vec2 f = u * uD.w - 0.5, i = floor(f); f -= i; ivec2 a = ivec2(i), m = ivec2(int(uD.w) - 1); vec2 p = texelFetch(tS, clamp(a, ivec2(0), m), 0).rg, q = texelFetch(tS, clamp(a + ivec2(1, 0), ivec2(0), m), 0).rg, r = texelFetch(tS, clamp(a + ivec2(0, 1), ivec2(0), m), 0).rg, s = texelFetch(tS, clamp(a + 1, ivec2(0), m), 0).rg; float h = mix(mix(p.r, q.r, f.x), mix(r.r, s.r, f.x), f.y); return vec2(h, max(max(p.g, q.g), max(r.g, s.g))); }\n' +
      'uniform float uL; void main(){ vec2 a = texelFetch(tS, ivec2(gl_FragCoord.xy), 0).rg, u = v + uD.xy; if (all(greaterThan(u, vec2(0.0))) && all(lessThan(u, vec2(1.0)))) { vec2 b = at(u); b = vec2(b.r - uD.z, b.g + uL); if (b.r > a.r) a = b; } gl_FragColor = vec4(a, 0.0, 1.0); }', { tS: { value: null }, uD: { value: new T.Vector4() }, uL: { value: 1 } });
    copy = mat('uniform sampler2D tS; void main(){ gl_FragColor = vec4(texelFetch(tS, ivec2(gl_FragCoord.xy), 0).rg, 0.0, 1.0); }', { tS: { value: null } });
    quad = new T.Mesh(g, first); quad.frustumCulled = false; scene = new T.Scene(); scene.add(quad); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (var i = 0; i < NT * NT; i++) own.push(null);
    L.on = true; L.U.uCity.value[3] = 1;
  };
  function mod(a, n) { return ((a % n) + n) % n; }
  function put(tx, tz, data) {   // one tile of the height picture; null: nothing there
    var n = N / NT, px = data || new Uint16Array(n * n), r = R.renderer, gl = r.getContext(), i, j;
    if (data && M > 1) {   // coarser: the higher of the four
      px = new Uint16Array(n * n);
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var o = j * 512 + i * 2; px[j * n + i] = Math.max(data[o], data[o + 1], data[o + 256], data[o + 257]); }
    }
    r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(HT).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, mod(tx, NT) * n, mod(tz, NT) * n, n, n, gl.RED, gl.HALF_FLOAT, px);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); r.state.unbindTexture();
  }
  function mips() {
    var r = R.renderer, gl = r.getContext(); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(HT).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); r.state.unbindTexture();
  }
  L.sun = function () { dirty = true; };   // the sun has moved
  // every frame, with the player's position and the tiles that are in: get(tx, tz) gives a tile's half floats, or null
  L.update = function (p, get) {
    if (!L.on) return;
    var x = Math.round(p.x / TILE) - NT / 2, z = Math.round(p.z / TILE) - NT / 2, i, j, any = false, n = 0;
    if (Math.abs(p.x - (cx + NT / 2) * TILE) > TILE * 0.75 || Math.abs(p.z - (cz + NT / 2) * TILE) > TILE * 0.75) { cx = x; cz = z; dirty = true; }
    for (j = cz; j < cz + NT; j++) for (i = cx; i < cx + NT; i++) {
      var s = mod(j, NT) * NT + mod(i, NT), key = i + ',' + j, d = get(i, j), want = d ? key : '';
      if (own[s] !== want && n < 12) { put(i, j, d); own[s] = want; any = true; n++; }
    }
    if (any) { mips(); dirty = true; }
    if (dirty && step < 0) { step = 0; dirty = false; }
    if (step >= 0) run(L.now ? 99 : 4);
  };
  var sx = 0, sz = 0;
  function run(k) {   // k passes a frame, so a new shadow picture never costs a hitch; the old one stays up until it is ready
    var r = R.renderer, D = R.sunDir, h = Math.hypot(D.x, D.z) || 1e-3, tan = D.y / h, last = N === 2048 ? 10 : 9, old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false;
    for (; k > 0 && step >= 0; k--) {
      if (step === 0) { sx = cx; sz = cz; first.uniforms.tH.value = HT; first.uniforms.uO.value.set(mod(cx, NT) / NT, mod(cz, NT) / NT); quad.material = first; r.setRenderTarget(A); r.render(scene, cam); step = 1; continue; }
      if (step <= last) {
        var m = Math.pow(2, step - 1) * M; sweep.uniforms.tS.value = A.texture; sweep.uniforms.uD.value.set(D.x / h * m / SPAN, D.z / h * m / SPAN, m * tan, N); sweep.uniforms.uL.value = m;
        quad.material = sweep; r.setRenderTarget(B); r.render(scene, cam); var t = A; A = B; B = t; step++; continue;
      }
      copy.uniforms.tS.value = A.texture; quad.material = copy; r.setRenderTarget(front); r.render(scene, cam);
      var U = L.U.uCity.value; U[0] = sx * TILE; U[1] = sz * TILE; step = -1; L.passes = (L.passes || 0) + 1;
    }
    r.setRenderTarget(old); r.autoClear = ac;
  }
  L.atmos = function (a) {   // called by R.setAtmos: the colours the mirrored street is lit with
    var D = R.sunDir, c = R.sun.color, k = R.sun.intensity; L.U.uSunDir.value.set([D.x, D.y, D.z]); L.U.uSunC.value.set([c.r * k, c.g * k, c.b * k]);
    var h = R.hemi.color; L.U.uSkyC.value.set([h.r * (a.amb || 1), h.g * (a.amb || 1), h.b * (a.amb || 1)]); dirty = true;
  };
})();
