/*
 * The light of a city (RP.CityLight). Two kilometres of buildings can't all go in a shadow map, so they go in one
 * picture instead: how high the roofs are, seen from straight above, a metre a step on High (2 m on Medium). It is filled
 * tile by tile as the city streams in, and everything that depends on what stands round a spot reads it:
 *
 *   the sun      tCityS: how high the shadow reaches above every spot, and how far off its caster is (so the edge gets softer
 *                with distance, as it does in life). A point is in the sun when it is higher than that. The graphics
 *                card walks from every spot toward the sun, a strip of the picture a frame, whenever tiles or the sun have changed
 *                (about a second and a half for a whole one). The picture holds
 *                the last two answers and fades from one to the next, so shadows creep across the street with the sun
 *                and never tick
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
  // sun's edge, how strongly the canyons darken, how far the fade from the last shadow picture to this one has got
  L.U = { tCityH: { value: null }, tCityS: { value: null }, uCity: { value: new Float32Array([0, 0, 1 / SPAN, 0]) }, uCity2: { value: new Float32Array([1, 0.006, 1, 0]) }, uCityS: { value: 1024 }, uSunDir: { value: new Float32Array([0, 1, 0]) },
    uSunC: { value: new Float32Array([1, 1, 1]) }, uSkyC: { value: new Float32Array([1, 1, 1]) } };
  L.GLSL = [
    'uniform sampler2D tCityH; uniform sampler2D tCityS; uniform vec4 uCity; uniform vec4 uCity2; uniform float uCityS; uniform vec3 uSunDir; uniform vec3 uSunC; uniform vec3 uSkyC;',
    'float cityH(vec2 xz, float lod){ return textureLod(tCityH, xz * uCity.z, lod).r; }',
    'float citySun(vec3 p, vec3 n){',
    '  if (uCity.w < 0.5) return 1.0;',
    '  p += uSunDir * (uCity2.x * 1.5 / max(length(uSunDir.xz), 0.05)); vec2 uv = (p.xz + n.xz * uCity2.x * 1.5 - uCity.xy) * uCity.z, e = abs(uv - 0.5); float edge = max(e.x, e.y); if (edge > 0.5) return p.y < -0.4 ? 1.0 : mix(0.45, 1.0, smoothstep(4.0, 45.0, p.y));',
    '  #ifdef CITY_SOFT',   // (Low: one look; the others compare the four nearest spots first and mix the answers, or every shadow would grow by a step)
    '  vec4 s = textureLod(tCityS, uv, 0.0); vec2 w = 0.22 + s.ga * uCity2.y, k = smoothstep(-w, w, p.y + 0.2 - s.rb);',
    '  #else',
    '  vec2 q = uv * uCityS - 0.5, i = floor(q), f = q - i; ivec2 c = ivec2(i); vec4 a = texelFetch(tCityS, c, 0), b = texelFetch(tCityS, c + ivec2(1, 0), 0), d = texelFetch(tCityS, c + ivec2(0, 1), 0), g = texelFetch(tCityS, c + 1, 0);',
    '  vec4 H = p.y + 0.2 - vec4(a.r, b.r, d.r, g.r), W = 0.22 + vec4(a.g, b.g, d.g, g.g) * uCity2.y, O = p.y + 0.2 - vec4(a.b, b.b, d.b, g.b), V = 0.22 + vec4(a.a, b.a, d.a, g.a) * uCity2.y;',
    '  H = smoothstep(-W, W, H); O = smoothstep(-V, V, O); vec4 m = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y); vec2 k = vec2(dot(H, m), dot(O, m));',
    '  #endif',
    '  return mix(k.y, k.x, uCity2.w);',
    '}',
    'bool cityOut(vec2 xz){ vec2 e = abs((xz - uCity.xy) * uCity.z - 0.5); return max(e.x, e.y) > 0.5; }',   // outside the picture of the heights: the skyline (far.js), where only how high you are counts
    'float citySky(vec3 p, vec3 n){',
    '  if (uCity.w < 0.5) return 1.0; if (cityOut(p.xz)) return p.y < -0.4 ? 1.0 : 1.0 / (1.0 + uCity2.z * max(26.0 - p.y, 0.0) * 0.03);',
    '  vec2 u = (p.xz + n.xz * 7.0) * uCity.z; float l = -log2(uCity2.x);',
    '  float a = textureLod(tCityH, u, 3.0 + l).r - p.y, b = textureLod(tCityH, u, 4.6 + l).r - p.y, c = textureLod(tCityH, u, 6.0 + l).r - p.y;',
    '  return 1.0 / (1.0 + uCity2.z * (max(a, 0.0) * 0.022 + max(b, 0.0) * 0.012 + max(c, 0.0) * 0.006));',
    '}'
  ].join('\n');
  // for materials with windows and other mirrors (needs skyAt, sky.js): the sky, or what stands in the way of it
  L.MIRROR = [
    '#ifndef MIRROR_E', '#define MIRROR_E 1.0', '#endif',   // how soft a rough mirror's edges are
    'float mirrorFar = 1e4;',   // how far off the wall is that the last cityMirror met
    'vec3 cityMirror(vec3 p, vec3 r, float lod){ mirrorFar = 1e4;',
    '  vec3 sky = skyAt(vec3(r.x, max(r.y, 0.015), r.z), lod); sky = mix(sky, hazeAt(r), exp(-max(r.y, 0.0) * 14.0) * 0.85);',
    '  if (uCity.w < 0.5) return sky; if (cityOut(p.xz)) return r.y < 0.0 ? mix(sky, uSkyC * 0.055, 1.0 - exp(r.y * 60.0)) : sky;',
    '  float hit = 0.0, t = 9.0, near = 1.0; vec3 q = p, d = r / max(length(r.xz), 0.3); float l = -log2(uCity2.x);',   // (d: the steps go by the distance over the ground, the same for a ray that climbs, or towers hang down from the sky in the glass)
    '  for (int i = 0; i < MIRROR_N; i++) {',   // (a rough mirror, lod above 0, blurs what stands there: a hard edge would show the heights' contour lines)   // (where the picture says 0 there is open ground or a river, not a wall)
    '    vec3 s = p + d * t; float h = textureLod(tCityH, s.xz * uCity.z, max(0.0, log2(t * 0.09 * (1.0 + lod * MIRROR_E)) + l)).r, k = smoothstep(-0.5, 0.5 + lod * 4.0 * MIRROR_E, (h - s.y) / (1.0 + t * 0.045)) * smoothstep(0.6, 2.4, h);',
    '    if (k > hit) { q = mix(s, q, hit); near = 1.0 - t / 700.0; hit = k; } t *= MIRROR_K;',
    '  }',
    '  if (hit < 0.002 && r.y >= 0.0) return sky;',   // (nothing but sky: most panes, and on Low all of them)
    '  if (hit > 0.5) mirrorFar = length(q - p);',
    // what stands there: masonry with rows of dark windows, in the sun or not
    '  float lit = citySun(q - vec3(r.x, 0.0, r.z) * 6.0, vec3(0.0)) * max(0.0, -dot(normalize(r.xz + 1e-4), uSunDir.xz));',
    '  vec3 alb = mix(vec3(0.30, 0.245, 0.20), vec3(0.36, 0.34, 0.31), fract(sin(dot(floor(q.xz / 34.0), vec2(12.9, 78.2))) * 437.5));',
    '  vec3 b = alb * (uSkyC * 0.42 * max(0.34, citySky(q, vec3(0.0))) + uSunC * lit * 0.30); b *= 0.80 + 0.2 * smoothstep(0.35, 0.6, abs(fract(q.y / 3.6) - 0.5) * 2.0);',
    '  if (uHr.y > 0.03) { vec2 wc = floor(vec2((abs(r.x) > abs(r.z) ? q.z : q.x) / 2.3, q.y / 3.5)); float soft = smoothstep(1.3, 2.2, lod), av = mix(uHr.z * 0.4, 0.8, 1.0 - smoothstep(3.0, 6.5, q.y)), on = mix(q.y < 4.4 ? 0.85 : mix(step(fract(sin(dot(wc, vec2(41.3, 17.7)) + floor(q.x / 60.0)) * 4375.85), uHr.z), uHr.z, smoothstep(40.0, 160.0, length(q - p))) * 0.4, av, soft); float sh = fract(sin(floor((abs(r.x) > abs(r.z) ? q.z : q.x) / 6.2) * 78.233) * 4375.85); vec3 lc = mix(vec3(1.0, 0.70, 0.40), vec3(0.92, 0.94, 1.0), step(0.6, sh) * (1.0 - soft)); lc = mix(lc, 0.72 + 0.11 * cos(6.283 * (sh * 3.0 + vec3(0.0, 0.33, 0.67))), smoothstep(2.9, 3.6, q.y) * smoothstep(4.9, 4.1, q.y) * (1.0 - soft) * smoothstep(60.0, 15.0, length(q - p))); b += (lc * on * 0.34 + cityLamps(q, vec3(0.0)) * alb * 0.25) * uHr.y; }',
    '  if (r.y < 0.0) { vec3 g = vec3(0.09) * (uSkyC * 0.6 * citySky(vec3(p.x, 0.0, p.z) + vec3(r.x, 0.0, r.z) * 8.0, vec3(0.0)) + uSunC * 0.3 * citySun(vec3(p.x + r.x / -r.y * p.y, 0.2, p.z + r.z / -r.y * p.y), vec3(0.0)));',
    '    float gd = p.y / max(-r.y, 0.001); float seen = hit > 0.5 ? step(gd, length(q - p)) : 1.0; b = mix(b, g, seen); hit = max(hit, 1.0 - exp(r.y * 60.0)); }',
    '  return mix(sky, b, hit);',
    '}',
    // what a window pane sends back of it by day: photographs of towers are grey-blue, so most of the sky's blue goes and the evening's gold stays; straight on it is darker, at a flat angle the full sky
    'vec3 paneMirror(vec3 m, float flat1){ float day = 1.0 - min(1.0, uHr.y * 3.0), blue = clamp((m.b - m.r) / max(m.b, 1e-4) * 2.0, 0.0, 1.0) * day; return mix(m, dot(m, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.95, 1.0, 1.07) * mix(0.90, 1.05, flat1), 0.70 * blue); }'
  ].join('\n');

  var own = [], dirty = true, step = -1, cx = 1e9, cz = 1e9, N = 2048, M = 1, NS = 1536, ROWS = 40, HT, A, B, front, quad, scene, cam, march, copy, keep, dir = new T.Vector3(), fade = 1, tall = 60;
  L.on = false;
  L.init = function () {
    var q = R.qname; N = q === 'low' ? 1024 : 2048; NS = q === 'high' ? 2048 : q === 'low' ? 768 : 1536; L.U.uCityS.value = NS; if (q === 'low') L.GLSL = '#define CITY_SOFT\n' + L.GLSL; M = SPAN / N; L.U.uCity2.value[0] = M;
    HT = L.U.tCityH.value = new T.DataTexture(null, N, N, T.RedFormat, T.HalfFloatType);
    HT.wrapS = HT.wrapT = T.RepeatWrapping; HT.magFilter = T.LinearFilter; HT.minFilter = T.LinearMipmapLinearFilter; HT.generateMipmaps = true;
    HT.isTexture = false;   // so that three hands the same picture to every material instead of a copy of it
    HT.source.dataReady = false; HT.needsUpdate = true; R.renderer.initTexture(HT);   // (allocate only)
    var o = { type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false };
    A = new T.WebGLRenderTarget(NS, NS, o); B = new T.WebGLRenderTarget(NS, NS, o);
    front = new T.WebGLRenderTarget(NS, NS, Object.assign({}, o, { format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter })); R.renderer.initRenderTarget(front);
    front.texture.isTexture = false; L.U.tCityS.value = front.texture;
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    var VS = 'varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    function mat(fs, u) { return new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false }); }
    // (a wall is met between two steps: three halvings find where, or every shadow would come out short)
    march = mat('uniform sampler2D tH; uniform vec2 uO; uniform vec4 uD; uniform float uTop; float at(vec2 q){ ivec2 m = textureSize(tH, 0); return texelFetch(tH, ivec2(floor((uO + q / uD.w) * vec2(m))) & (m - 1), 0).r; }\n' +
      'void main(){ float s = -40.0, g = 0.0, t = 0.0, dt = 0.0; vec2 o = v * uD.w; for (int i = 0; i < 420; i++) { vec2 q = o + uD.xy * t; if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(uD.w)))) break; float h = at(q);' +
      ' if (h > 0.5 && h - t * uD.z > s) { float a = t - dt, b = t; if (h - a * uD.z > s) for (int k = 0; k < 3; k++) { float c = (a + b) * 0.5; if (at(o + uD.xy * c) > h - 0.5) b = c; else a = c; } s = h - b * uD.z; g = b; } dt = max(0.9, t * 0.010); t += dt; if (t * uD.z > uTop - max(s, 0.0)) break; } gl_FragColor = vec4(s, g, 0.0, 1.0); }', { tH: { value: null }, uO: { value: new T.Vector2() }, uD: { value: new T.Vector4() }, uTop: { value: 60 } });
    copy = mat('uniform sampler2D tS; uniform sampler2D tO; void main(){ gl_FragColor = vec4(texelFetch(tS, ivec2(gl_FragCoord.xy), 0).rg, texelFetch(tO, ivec2(gl_FragCoord.xy), 0).rg); }', { tS: { value: null }, tO: { value: null } });
    keep = mat('uniform sampler2D tF; uniform vec2 uO; uniform float uK; void main(){ ivec2 p = ivec2(gl_FragCoord.xy) + ivec2(uO), m = textureSize(tF, 0); if (any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, m))) { gl_FragColor = vec4(-40.0, 0.0, 0.0, 1.0); return; } vec4 s = texelFetch(tF, p, 0); gl_FragColor = vec4(uK > 0.5 ? s.rg : s.ba, 0.0, 1.0); }', { tF: { value: null }, uO: { value: new T.Vector2() }, uK: { value: 1 } });
    quad = new T.Mesh(g, march); quad.frustumCulled = false; scene = new T.Scene(); scene.add(quad); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (var i = 0; i < NT * NT; i++) own.push(null);
    L.on = true;   // (uCity.w stays 0, everything in the open, until the first shadow picture is there)
  };

  function mod(a, n) { return ((a % n) + n) % n; }
  function put(tx, tz, data) {   // one tile of the height picture; null: nothing there
    if (data) { var hi = 0, e; for (e = 0; e < data.length; e += 3) if (data[e] > hi) hi = data[e]; hi = T.DataUtils.fromHalfFloat(hi); if (hi > tall) tall = hi; }
    var n = N / NT, px = data || new Uint16Array(n * n), r = R.renderer, gl = r.getContext(), i, j;
    if (data && M > 1) {   // coarser: the highest of them
      px = new Uint16Array(n * n); var a, b, v, o;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) { o = j * M * 256 + i * M; v = 0; for (b = 0; b < M; b++) for (a = 0; a < M; a++) if (data[o + b * 256 + a] > v) v = data[o + b * 256 + a]; px[j * n + i] = v; }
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
  L.update = function (p, get, dt) {
    if (!L.on) return;
    if (fade < 1) fade = L.now ? 1 : Math.min(1, fade + (dt || 0.016) / 1.8); L.U.uCity2.value[3] = fade * fade * (3 - 2 * fade);
    if (step < 0 && fade >= 1 && dir.dot(R.sunDir) < 0.999991) dirty = true;
    var x = Math.round(p.x / TILE) - NT / 2, z = Math.round(p.z / TILE) - NT / 2, i, j, any = false, n = 0;
    if (Math.abs(p.x - (cx + NT / 2) * TILE) > TILE * 0.75 || Math.abs(p.z - (cz + NT / 2) * TILE) > TILE * 0.75) {
      if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > NT / 2) { L.passes = 0; step = -1; L.U.uCity.value[3] = 0; }   // a jump across the city: what we have belongs to another place, so start afresh, all in one go (its picture and its heights would leave the new place dark and streaked for seconds)
      cx = x; cz = z; dirty = true; }
    for (j = cz; j < cz + NT; j++) for (i = cx; i < cx + NT; i++) {
      var s = mod(j, NT) * NT + mod(i, NT), key = i + ',' + j, d = get(i, j), want = d ? key : '';
      if (own[s] !== want && (n < 12 || !L.passes)) { put(i, j, d); own[s] = want; any = true; n++; }
    }
    if (any) { mips(); dirty = true; }
    if (dirty && step < 0 && !((L.now ? RP.City.missing : !L.passes && RP.City.nearMissing))) { step = 0; dirty = false; }   // (the first one waits until the streets round you are in)
    if (step >= 0) run(L.now || !L.passes ? 999 : 1);
  };
  // How far the eye opens in the shade of the houses, as every camera does: 1 on an open square in the sun, more in a street that gets none. The light on the ground
  // at the player and at two places ahead, from the same heights as the shader's citySun and citySky; one of the three a frame
  L.open = 1; var amt = [1, 1, 1], look = 0, seen = 0, RING = [8, 24, 64], RINGK = [0.022, 0.012, 0.006];
  function tall1(x, z) { var t = RP.City.heights(Math.floor(x / TILE), Math.floor(z / TILE)); return t ? T.DataUtils.fromHalfFloat(t[(Math.floor(z) & 255) * 256 + (Math.floor(x) & 255)]) : 0; }
  function light1(x, y, z) {
    var s = 0, i, j, a, h, D = R.sunDir, n = Math.hypot(D.x, D.z) || 1e-3, sun = 1, t; if (D.y < 0.02) sun = 0;
    for (i = 0; i < 3; i++) { for (h = 0, j = 0; j < 8; j++) { a = (j + i * 0.33) * 0.7854; h += Math.max(0, tall1(x + Math.cos(a) * RING[i], z + Math.sin(a) * RING[i]) - y); } s += h / 8 * RINGK[i]; }
    for (t = 3; t < 420 && sun; t *= 1.12) { h = y + t * D.y / n; if (h > tall) break; if (tall1(x + D.x / n * t, z + D.z / n * t) > h) sun = 0; }
    a = L.U.uSkyC.value; h = L.U.uSunC.value; var sky = a[0] * 0.21 + a[1] * 0.72 + a[2] * 0.07, bm = (h[0] * 0.21 + h[1] * 0.72 + h[2] * 0.07) * Math.max(0, D.y); s = 1 / (1 + s);
    return (sky * s + bm * sun + (1 - s) * (bm * 0.46 + sky * 0.16) * 0.6) / Math.max(1e-5, sky + bm);
  }
  L.eye = function (c, fx, fz, dt) {
    var n = L.now ? 3 : 1, k, d; if (!L.on || !L.passes) return L.open = 1;
    for (; n > 0; n--) { look = (look + 1) % 3; d = look * 14; amt[look] = light1(c.x + fx * d, Math.max(1, Math.min(c.y, 60)), c.z + fz * d); }
    k = Math.pow(Math.max(0.08, (amt[0] + amt[1] + amt[2]) / 3), -L.EYE); k = 1 + (Math.min(k, 2.4) - 1) * Math.max(0, 1 - 1.5 * (RP.Sky.lampK || 0)) * Math.max(0, Math.min(1, (90 - c.y) / 55));   // (from a roof or a tower one looks over the sunny city, not into the street below)
    return L.open = L.now || !seen++ ? k : L.open + (k - L.open) * (1 - Math.exp(-(dt || 0.016) * 1.6));
  };
  L.EYE = 0.46;
  var sx = 0, sz = 0;
  function run(k) {   // k strips a frame, so a new shadow picture never costs a hitch; the old one stays up until it is ready
    var r = R.renderer, D = step ? dir : dir.copy(R.sunDir), h = Math.hypot(D.x, D.z) || 1e-3, old = r.getRenderTarget(), ac = r.autoClear, n = NS / ROWS, u = march.uniforms; r.autoClear = false;
    if (step === 0) { sx = cx; sz = cz; u.tH.value = HT; u.uO.value.set(mod(cx, NT) / NT, mod(cz, NT) / NT); u.uD.value.set(D.x / h, D.z / h, D.y / h, SPAN); u.uTop.value = tall + 5; }
    if (step < ROWS) {
      var to = Math.min(ROWS, step + k); quad.material = march; A.scissorTest = true; A.scissor.set(0, Math.floor(step * n), NS, Math.ceil((to - step) * n) + 1); r.setRenderTarget(A); r.render(scene, cam); step = to;
    }
    if (step === ROWS) {
      var U = L.U.uCity.value, f = NS / SPAN; keep.uniforms.tF.value = front.texture; keep.uniforms.uO.value.set((sx * TILE - U[0]) * f, (sz * TILE - U[1]) * f); keep.uniforms.uK.value = fade; quad.material = keep; r.setRenderTarget(B); r.render(scene, cam);
      copy.uniforms.tS.value = A.texture; copy.uniforms.tO.value = B.texture; quad.material = copy; r.setRenderTarget(front); r.render(scene, cam); fade = L.now || !L.passes ? 1 : 0; L.U.uCity2.value[3] = fade;
      U[0] = sx * TILE; U[1] = sz * TILE; U[3] = 1; step = -1; L.passes = (L.passes || 0) + 1;
    }
    r.setRenderTarget(old); r.autoClear = ac;
  }
  // Famous buildings stand in front of one another and of the ordinary ones, and each has a long shader. So those near you are drawn twice, like the
  // walls (facade.js): first only how far away they are, then the picture, once a pixel. At Times Square that is a third of the frame. The screens
  // there come before the walls they hang on. Called once a frame; a landmark that goes takes its twin with it
  var first = null, box = new T.Box3();
  L.first = function () {
    var M = RP.Landmarks, i, m, f, c = R.camera.position; if (!M || !M.root || !M.mat) return;
    if (!first) {
      var own = { uniforms: {}, vertexShader: '', fragmentShader: '' }; M.mat.onBeforeCompile(own);   // (the list of who is seen from near is theirs)
      first = L.firstMat = new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false }); first.side = M.mat.side; first.customProgramCacheKey = function () { return 'gb-landmark-first'; };
      first.onBeforeCompile = function (s) {
        s.uniforms.uNear = own.uniforms.uNear; s.uniforms.uFarP = own.uniforms.uFarP;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; uniform float uFarP; ' + M.NEARS)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + M.HIDE).replace('#include <project_vertex>', '#include <project_vertex>\n' + M.SQUEEZE);
      };
    }
    for (i = 0; i < M.root.children.length; i++) {
      m = M.root.children[i]; if (m.material !== M.mat || m.name === 'landmarks memorial' || m.name.slice(0, 5) === 'park ') continue; f = m.userData.first; var h = m.userData.thin, g = h ? h.near : m.geometry;   // (of a square full of them only those close to you)
        // (the memorial's pit is cut out of the ground first of all: fidi.js; a park's railings and benches hide next to nothing)
      if (!f) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); f = m.userData.first = new T.Mesh(g, first); f.matrixAutoUpdate = false; f.renderOrder = -5; f.name = 'landmarks first'; m.add(f); }
      f.visible = g.drawRange.count > 0 && box.copy(m.geometry.boundingBox).distanceToPoint(c) < (M.twice || 230) - 10;
    }
    if (RP.Screens && RP.Screens.mesh) RP.Screens.mesh.renderOrder = -2;
    leaves();
  };
  // The leaves too: a crown is a dozen layers of cards, and each leaf is lit by the sky, the sun, the lamps and what shines through it. In a street
  // of trees they were more than half the frame on Low. The first pass runs the leaf's own code as far as what is cut out of it (on Low with a plainer
  // look at the picture); the second lights only what lies exactly at that depth and has nothing left to cut, so the card can skip all the rest.
  // That needs both to put a corner at the very same place. tryLeaves() looks once whether this computer does, or all goes back to one pass
  var leafy = null; L.leafFirst = null;
  function leaves() {
    var P = RP.Pool, p = P && P.leaf; if (!p || !p.main || !p.mat) return; if (leafy) { if (L.leafFirst === null && p.main.visible && (L.now || R.frame % 120 === 119)) L.leafCheck(); return; }
    var own = p.mat.onBeforeCompile, soft = p.mat.alphaToCoverage, key = p.mat.customProgramCacheKey(), low = R.qname === 'low';
    var m = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, fog: false }); m.alphaToCoverage = soft; m.name = 'leaves first'; m.customProgramCacheKey = function () { return 'gb-leaf-first'; };
    m.onBeforeCompile = function (s) {
      s.fragmentShader = 'varying vec3 vViewPosition;\nvoid main(){ vec4 diffuseColor = vec4(1.0);\n#include <color_fragment>\n float a = ' + (soft ? 'smoothstep(0.4, 0.4 + fwidth(diffuseColor.a), diffuseColor.a); if (a <= 0.0)' : 'step(0.4, diffuseColor.a); if (a < 0.5)') + ' discard; gl_FragColor = vec4(1.0, 1.0, 1.0, a); }';
      own(s); s.fragmentShader = s.fragmentShader.replace('#define PLANT_N\n', '').replace('else lf = textureGrad(uPA, pUV, pX, pY);', 'else lf = vec4(1.0);');
      if (low) s.fragmentShader = s.fragmentShader.replace(/lf = textureGrad\(uPA, pUV, pX, pY\); (vec2 d = [^;]*; float mp = [^;]*;)/, '$1 lf = textureLod(uPA, pUV, mp);');
      s.vertexShader = 'invariant gl_Position; varying vec3 vViewPosition;\n' + s.vertexShader.replace('getPart(); vec3 objectNormal = gNw;', 'vec3 objectNormal = vec3(0.0);').replace('vec3 transformed = gP;', 'getPart(); vec3 transformed = gP;').replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition = - mvPosition.xyz;');
    };
    p.mat.onBeforeCompile = function (s) { own(s); s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; if (L.leafFirst !== false) s.fragmentShader = s.fragmentShader.replace(/discard;/g, ';'); };
    p.mat.customProgramCacheKey = function () { return key + (L.leafFirst === false ? '1' : '2'); };
    leafy = new T.Mesh(p.main.geometry, m); leafy.name = 'leaves first'; leafy.frustumCulled = false; leafy.matrixAutoUpdate = false; leafy.renderOrder = -5; p.main.add(leafy);
    two(p.mat, true); leafy.back = function () { L.leafFirst = false; two(p.mat, false); p.mat.alphaToCoverage = soft; leafy.visible = false; };
  }
  var asked = false; L.leafCheck = function (dark) { var p = RP.Pool && RP.Pool.leaf; if (leafy && L.leafFirst === null && !asked && p.main.visible) tryLeaves(p.main, p.mat, dark || L.now); };   // (R.warm asks while the picture is still dark)
  function two(m, on) { m.depthWrite = !on; m.depthFunc = on ? T.EqualDepth : T.LessEqualDepth; m.alphaTest = on ? 0 : 0.4; m.alphaToCoverage = false; m.needsUpdate = true; }
  // the leaves in view alone, 128 x 72: how many pixels does the first pass cover, and does the second light them all? In play the answer is fetched
  // a few frames later (at once, everything would wait until the graphics card has drawn all it was given)
  function tryLeaves(main, mat, wait) {
    var r = R.renderer, c = R.camera, N = 128, M = 72, old = r.getRenderTarget(), mask = c.layers.mask, lm = main.layers.mask, sun = R.sun.layers.mask, hm = R.hemi ? R.hemi.layers.mask : 0, bg = R.scene.background, col = new T.Color(), al = r.getClearAlpha(), auto = r.autoClear, tm = r.toneMapping;
    var t = new T.WebGLRenderTarget(N, M, { depthBuffer: true, generateMipmaps: false }), a = new Uint8Array(N * M * 4), b = new Uint8Array(N * M * 4), n = 0, lit = 0, i, sh = r.shadowMap.autoUpdate; r.getClearColor(col);
    r.shadowMap.autoUpdate = false; r.autoClear = true; r.setClearColor(0x000000, 0); R.scene.background = null; c.layers.set(6); R.sun.layers.enable(6); if (R.hemi) R.hemi.layers.enable(6); r.setRenderTarget(t);
    leafy.material.colorWrite = true; leafy.layers.set(6); main.layers.set(7); r.render(R.scene, c); var pa = read(a);
    leafy.material.colorWrite = false; main.layers.set(6); r.render(R.scene, c); var pb = read(b);
    r.setRenderTarget(old); r.setClearColor(col, al); r.autoClear = auto; r.shadowMap.autoUpdate = sh; R.scene.background = bg; c.layers.mask = mask; R.sun.layers.mask = sun; if (R.hemi) R.hemi.layers.mask = hm; main.layers.mask = lm; leafy.layers.mask = lm;
    function read(to) { return wait ? r.readRenderTargetPixels(t, 0, 0, N, M, to) : r.readRenderTargetPixelsAsync(t, 0, 0, N, M, to); }
    if (wait) return judge(); asked = true; Promise.all([pa, pb]).then(judge, function () { t.dispose(); }).then(function () { asked = false; });
    function judge() { t.dispose(); if (L.leafFirst !== null) return;
    for (i = 0; i < a.length; i += 4) if (a[i] > 127) { n++; if (b[i + 3] > 127) lit++; } L.leafTry = [n, lit]; if (n < 150) return;   // (hardly a leaf in view: another time)
    if (lit > n * 0.995) L.leafFirst = true; else { console.info('leaves in one pass', lit, n); leafy.back(); } }
  }
  // The screens of Times Square in the wet street: the flat pieces of the ones nearest you, sixteen at a time, which the ground's shader meets with its
  // mirrored ray. Each shows the picture its screen shows just then, as soft as the road is rough. uSp: four a piece: [middle, brightness]
  // [way it faces x, z, half its width and height] [colour, how much picture] [sheet, x, y, -]
  var SPN = 16, panels = null, slot = [], spT = 0;
  L.spots = { uSp: { value: new Float32Array(SPN * 16) }, uSpN: { value: 0 }, tSp: { value: null } };
  L.SCREENS = ['uniform vec4 uSp[' + SPN * 4 + ']; uniform int uSpN; uniform highp sampler2DArray tSp;',
    'vec4 screensIn(vec3 p, vec3 r, float rough, float far){ vec4 o = vec4(0.0); int n = uWet > 0.02 ? uSpN : 0; for (int i = 0; i < n; i++) { vec4 a = uSp[i * 4], b = uSp[i * 4 + 1]; float dn = dot(r.xz, b.xy); if (dn > -0.02 || a.w <= 0.0) continue; float t = dot(a.xz - p.xz, b.xy) / dn; if (t <= 0.0) continue;',
    '  vec2 h = vec2(dot(p.xz + r.xz * t - a.xz, vec2(b.y, -b.x)), p.y + r.y * t - a.y), s = vec2(0.15, 0.2) + t * vec2(0.012 + 0.13 * rough, 0.03 + 0.95 * rough), e = smoothstep(-s, s, b.zw - abs(h)); float k = e.x * e.y * smoothstep(far * 1.2 + 16.0, far * 1.1 + 4.0, t); if (k < 0.003) continue;',
    '  vec4 c = uSp[i * 4 + 2], d = uSp[i * 4 + 3]; if (c.w > 0.0) { vec2 g = s / b.zw, m = clamp(g * 0.5, 0.03, 0.45), q = clamp(h / b.zw * 0.5 + 0.5, m, 1.0 - m); c.rgb = mix(c.rgb, textureLod(tSp, vec3((d.yz + vec2(q.x, 1.0 - q.y) * 512.0) / 2048.0, d.x), clamp(log2(max(g.x, g.y) * 200.0), 1.0, 6.0)).rgb, c.w); }',
    '  o += vec4(c.rgb * a.w, 1.0) * k * (1.0 - o.a); } return o; }'].join('\n');
  function pieces() {   // out of the mesh itself, so that a screen round a corner or on a curve lies where it does
    var S = RP.Screens, g = S.mesh.geometry, P = g.attributes.position.array, I = g.attributes.aI.array, n = P.length / 12, i, q, last = null, at = 0; panels = [];
    for (q = 0; q < n; q++) {
      i = q * 12; var s = S.list[Math.round(I[q * 4])]; if (!s || s.kind > 5) continue; var dx = P[i + 3] - P[i], dz = P[i + 5] - P[i + 2], l = Math.hypot(dx, dz), h = P[i + 7] - P[i + 1]; if (l < 0.3 || h < 0.8 || Math.abs(P[i + 4] - P[i + 1]) > 0.5) continue; dx /= l; dz /= l;
      if (last && last.s === s && Math.abs(last.x1 - P[i]) + Math.abs(last.z1 - P[i + 2]) < 0.1 && dx * last.dx + dz * last.dz > 0.93) { last.x1 = P[i + 3]; last.z1 = P[i + 5]; } else panels.push(last = { s: s, x0: P[i], z0: P[i + 2], x1: P[i + 3], z1: P[i + 5], dx: dx, dz: dz, y: (P[i + 1] + P[i + 7]) / 2, h: h / 2 });
    }
    panels = panels.filter(function (p) { var ex = p.x1 - p.x0, ez = p.z1 - p.z0, l = Math.hypot(ex, ez), k = p.s.kind; p.w = l / 2; p.x = (p.x0 + p.x1) / 2; p.z = (p.z0 + p.z1) / 2; p.nx = -ez / l; p.nz = ex / l; p.k = k === 0 ? 1 : k === 1 ? 0.5 : k === 4 ? 0.8 : k === 5 ? 0.24 : k === 3 ? 0.5 : 0.3; p.a = l * p.h * 2 * p.k * p.s.k; return p.a > 12; });
    for (i = 0; i < SPN; i++) slot.push({ p: null, k: 0 });
  }
  var _sc = [0, 0, 0];
  L.shine = function (dt) {
    var S = RP.Screens, f = R.camera.position, U = L.spots, V = U.uSp.value, i, j, p; if (!S || !S.mesh || !S.U) return; U.tSp.value = S.U.tSc.value;
    if (!(RP.wetU.value > 0.02) || Math.hypot(f.x, f.z) > 700) { U.uSpN.value = 0; return; }
    if (!panels) pieces(); spT -= dt;
    if (spT <= 0 || L.now) {   // four times a second: which ones
      spT = 0.25; var E = R.camera.matrixWorld.elements; for (i = 0; i < panels.length; i++) { p = panels[i]; var dx = f.x - p.x, dz = f.z - p.z, d2 = dx * dx + dz * dz; p.v = d2 > 202500 || dx * p.nx + dz * p.nz < 0.5 ? 0 : p.a / (d2 + 500) * (p.on ? 1.25 : 1) * (0.12 + Math.max(0, (E[8] * dx + E[10] * dz) / Math.sqrt(d2))); }
      var best = panels.filter(function (q) { return q.v > 0.02; }).sort(function (a, b) { return b.v - a.v; }).slice(0, SPN); panels.forEach(function (q) { q.want = false; }); best.forEach(function (q) { q.want = true; });
      if (L.now) slot.forEach(function (s) { if (s.p && !s.p.want) { s.p.on = false; s.p = null; } });
      best.forEach(function (q) { if (q.on) return; for (var j = 0; j < SPN; j++) if (!slot[j].p) { slot[j].p = q; slot[j].k = 0; q.on = true; break; } });
    }
    var n = 0, night = RP.Facade.U.uNight.value, tw = S.U.uT.value; for (i = 0; i < SPN; i++) {
      var s = slot[i]; j = i * 16; if (!s.p) { V[j + 3] = 0; continue; } p = s.p; s.k += ((p.want ? 1 : 0) - s.k) * (L.now ? 1 : 1 - Math.exp(-dt * 5)); if (!p.want && s.k < 0.02) { p.on = false; s.p = null; V[j + 3] = 0; continue; } n = i + 1;
      var q = p.s, pic = null; S.colour(q, tw, _sc); if (q.kind === 0 && S.U.uHas.value) { var t = tw / q.t + q.seed * 7, A = RP.ScreenMap.ads[q.ads[Math.floor(t) % q.ads.length]]; pic = A && A.pics && RP.ScreenMap.at['p:' + A.pics[0]]; if (pic) { if (!A.rc) A.rc = RP.col(A.c); _sc[0] = A.rc.r; _sc[1] = A.rc.g; _sc[2] = A.rc.b; } }
      V[j] = p.x; V[j + 1] = p.y; V[j + 2] = p.z; V[j + 3] = s.k * q.k * Math.exp(-Math.hypot(p.x - f.x, p.z - f.z) / 420) * (q.kind === 0 ? 0.95 + 0.4 * night : p.k * (q.kind === 5 ? 0.15 + 1.6 * night : 0.6 + 1.2 * night)); V[j + 4] = p.nx; V[j + 5] = p.nz; V[j + 6] = p.w; V[j + 7] = p.h;
      V[j + 8] = _sc[0]; V[j + 9] = _sc[1]; V[j + 10] = _sc[2]; V[j + 11] = pic ? 0.65 : 0; if (pic) { V[j + 12] = pic[0]; V[j + 13] = pic[1]; V[j + 14] = pic[2]; }
    }
    U.uSpN.value = n;
  };
  // the light of the moment, for what the shaders work out themselves (mirrored streets, rooms): called by RP.Sky.update
  L.light = function (sun, up) {
    var D = R.sunDir, c = sun.color, k = sun.intensity, U = L.U, d = U.uSunDir.value, s = U.uSunC.value, u = U.uSkyC.value;
    d[0] = D.x; d[1] = D.y; d[2] = D.z; s[0] = c.r * k; s[1] = c.g * k; s[2] = c.b * k; u[0] = up[0] * 1.25; u[1] = up[1] * 1.25; u[2] = up[2] * 1.25;
  };
})();
