/*
 * Rendering (SR.R): the renderer and its quality presets, sky, storm and haze, the looks (R.ATMOS) and the frame path:
 *
 *   scene -> one half-float (HDR) target, multisampled on High -> bloom (a Karis-averaged bright pass, five halvings) ->
 *   one final pass: edge smoothing, sharpen, the pull of speed at the edges, bloom, exposure, the ACES curve, the grade
 *
 * Made from Agent 00X's (blacktie/js/render.js). New here: a cloud ceiling that slides past as you fly, lightning that lights
 * the clouds from inside (R.strike), rain, a baked light volume for the mine (R.setVolume, lights every material that
 * calls R.light), and shadows drawn from each rig's simpler model.
 *
 * The page runs three.js r187 through the site's r128 layer: colour management off, so every authored colour goes through
 * SR.col() (sRGB -> linear). One place tone maps: the final pass, or on Low the renderer itself.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M;
  var Q = SR.QUALITY = {
    // pr: pixel-ratio cap · shadow: map size · post: the HDR path · msaa · sea: wave detail · far: draw distance · lod: people's mid and far
    // distances · fx: how many particles · small: half-size textures · rain: drops · lights: moving point lights · coat: clear coat on the suits
    low:    { pr: 0.85, shadow: 0,    post: false, msaa: 0, sea: 0, far: 2600, lod: [7, 20],  fx: 0.45, small: true,  rain: 700,  lights: 2, aniso: 2, coat: false, detail: 0 },
    medium: { pr: 1.25, shadow: 1024, post: true,  msaa: 2, sea: 1, far: 3600, lod: [11, 30], fx: 0.75, small: false, rain: 1800, lights: 3, aniso: 6, coat: true,  detail: 1 },
    high:   { pr: 1.5,  shadow: 2048, post: true,  msaa: 4, sea: 2, far: 4600, lod: [15, 42], fx: 1,    small: false, rain: 3200, lights: 4, aniso: 12, coat: true, detail: 2 }
  };
  var R = SR.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), atmos: null, frame: 0, time: 0, stats: { calls: 0, tris: 0 },
    see: { uLid: { value: -1e4 }, tDep: { value: null }, tCol: { value: null }, uDep: { value: new T.Vector4(0, 0, 1, 1) } }, flash: new T.Vector3(), hurt: 0, low: 0, speed: 0, speedK: 1, charge: 0, wet: { value: 0 }, bolts: [] };

  R.pick = function () {
    var qm = /[?&]q=(low|medium|high)/.exec(location.search), name = qm ? qm[1] : SR.settings.quality;
    return Q[name] ? name : SR.touch ? 'low' : 'medium';
  };
  // How many dots to a point of the page. The numbers in the table are for a computer's window; a phone's is so small that .85 of it is a picture 330 dots high, blown
  // up four times over. So on a phone it is a number of dots that is given, not a share: 620 000, still fewer than a small laptop draws. (../autores.js takes from that where it is too much)
  function dots() { var n = Math.max(1, window.innerWidth * window.innerHeight), k = SR.touch && R.qname === 'low' ? M.clamp(Math.sqrt(620000 / n), R.q.pr, 1.6) : R.q.pr; return Math.min(window.devicePixelRatio || 1, k); }
  R.init = function (canvas) {
    var name = R.qname = R.pick(); R.q = Q[name];
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: name === 'low', powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: SR.test });
    r.debug.checkShaderErrors = SR.test;   // asking whether a shader is all right waits until it is built: only the tests want to know
    r.setPixelRatio(dots());
    R.aniso = Math.min(r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 4, R.q.aniso);
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
    r.shadowMap.enabled = R.q.shadow > 0; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false;
    R.scene = new T.Scene(); R.camera = new T.PerspectiveCamera(SR.TUNING.camFov, 1, 0.12, R.q.far); R.scene.add(R.camera);
    var sun = R.sun = new T.DirectionalLight(0xffffff, 2.4); sun.castShadow = R.q.shadow > 0;
    if (sun.castShadow) { sun.shadow.mapSize.set(R.q.shadow, R.q.shadow); R.shadowSpan(26); sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; R.plainShadow(sun); }
    R.scene.add(sun); R.scene.add(sun.target);
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55); R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };
    R.farU = { value: 0 }; R.rainU = { value: 0 }; R.foeU = { value: new T.Vector4(0, 0, 0, 0) };   // people far off at night, paler than what is behind them (ATMOS men), and whoever is under the crosshair (see js/chars.js)
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);
    patchFog(); if (R.q.shadow) patchShadowEdge();
    R.noise = noiseTex(R.q.small ? 256 : 512); clouds(1, new Uint8Array([90, 90, 90, 90]), new Uint8Array([90, 128])); buildVolume(); buildSky();
    // three.js filters what shiny things mirror at 256 pixels a side or more. 128 are plenty for worn metal, and a quarter of the work when the weather turns
    pmrem();
    if (R.q.post) buildPost(); else lowToneMapping();
    R.resize();
    var later = function () { R.resize(); setTimeout(R.resize, 150); setTimeout(R.resize, 500); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later); if (window.visualViewport) visualViewport.addEventListener('resize', later);
  };
  function pmrem() { R.pmrem = new T.PMREMGenerator(R.renderer); R.pmrem._setSize = function () { this._cubeSize = 128; }; }
  // A phone takes the graphics away from a page left in the background, and mostly gives them back. three.js then sends up again what it has a copy of;
  // what was painted on the card itself (what shiny things mirror) has to be painted anew. on(true) as they go, on(false) once they are back
  R.watchLoss = function (canvas, on) {
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R.gone = true; on(true); });
    canvas.addEventListener('webglcontextrestored', function () { R.gone = false; pmrem(); R.envRT = null; if (R.atmos) R.makeEnv(); var go = function () { if (!R.gone) on(false); }; SR.Mat.again().then(go, go); });
  };
  // a quality chosen in the middle of a chapter waits for the title: the page starts again with it there, and nothing played is lost
  R.stale = function () { return R.pick() !== R.qname; };
  R.setQuality = function (name) { SR.settings.quality = name; SR.saveSettings(); if (!SR.G.level) location.reload(); };
  R.resize = function () {
    var w = window.innerWidth, h = window.innerHeight; if (w < 2 || h < 2 || w === R.vw && h === R.vh) return;   // (a window that is put away can have no size at all: 0 divided by 0 would end up in everything)
    R.vw = w; R.vh = h; if (R.renderer.__want == null || R.renderer.__want !== dots()) R.renderer.setPixelRatio(dots()); R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); SR.emit('resize', w, h);
  };

  // ------------------------------------------------------------------ one tiling noise picture used by clouds, sea, smoke and rock
  // R: soft billows (low octaves) · G: fine billows · B: cells (cracks, foam) · A: ridges
  // storm cloud: grown as a real one and lit from six sides beforehand (tools/fx/cloud.py makes assets/fx/cloud.webp), so that light can fall on it from
  // anywhere. tCl1: lit from the right, the left, above, below. tCl2: from behind; how much of it hangs in front of the rest (for rags). It tiles
  R.clU = { tCl1: { value: null }, tCl2: { value: null } };
  function clouds(n, a, b) {
    [a, b].forEach(function (d, i) { var o = R.clU[i ? 'tCl2' : 'tCl1'], t = new T.DataTexture(d, n, n, i ? T.RGFormat : T.RGBAFormat); if (o.value) o.value.dispose(); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = n > 1 ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = n > 1; t.anisotropy = R.aniso; t.unpackAlignment = 1; t.needsUpdate = true; o.value = t; });
  }
  R.cloudPic = function (im) {
    var n = R.q.small ? 256 : 512, S = im.width / 3, cv = document.createElement('canvas'), a = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 2); cv.width = cv.height = n; var cx = cv.getContext('2d', { willReadFrequently: true });
    for (var k = 0; k < 6; k++) { cx.drawImage(im, k % 3 * S, (k / 3 | 0) * S, S, S, 0, 0, n, n); var d = cx.getImageData(0, 0, n, n).data, o = k < 4 ? a : b, st = k < 4 ? 4 : 2, c = k < 4 ? k : k - 4; for (var y = 0; y < n; y++) for (var x = 0, i = (n - 1 - y) * n * 4 + 1, j = y * n * st + c; x < n; x++, i += 4, j += st) o[j] = d[i]; }
    clouds(n, a, b);
  };
  // clLit: how bright it is with the light toward l (one long): x along the picture, y up it, z out of it toward the eye
  R.CLOUD_LIT = 'uniform sampler2D tCl1; uniform sampler2D tCl2;\nfloat clLit(vec4 s, vec2 b, vec3 l){ vec3 q = l * l; return (l.x > 0.0 ? s.r : s.g) * q.x + (l.y > 0.0 ? s.b : s.a) * q.y + (l.z > 0.0 ? dot(s, vec4(0.30)) : b.x) * q.z; }';
  function noiseTex(N) {
    var d = new Uint8Array(N * N * 4), rr = M.rng(9001), P = 64, tab = [], i;
    for (i = 0; i < 4; i++) { var t = new Float32Array(P * P); for (var j = 0; j < t.length; j++) t[j] = rr(); tab.push(t); }
    function vn(k, x, y, per) { var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, t = tab[k]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per, y0 = (((yi % per) + per) % per) * P, y1 = ((((yi + 1) % per) + per) % per) * P, a = t[y0 + x0], b = t[y0 + x1], c = t[y1 + x0], e = t[y1 + x1]; return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; }
    var cells = [], CN = 12; for (i = 0; i < CN * CN; i++) cells.push(rr(), rr());
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var u = x / N, v = y / N, a = 0, b = 0, c = 0, amp = 0.5, f = 4, o;
      for (o = 0; o < 4; o++) { a += amp * vn(0, u * f, v * f, f); amp *= 0.5; f *= 2; }
      amp = 0.5; f = 16; for (o = 0; o < 3; o++) { b += amp * vn(1, u * f + a * 2, v * f, f); amp *= 0.55; f *= 2; }
      amp = 0.5; f = 6; f = 8; for (o = 0; o < 4; o++) { c += amp * (1 - Math.abs(vn(2, u * f, v * f, f) * 2 - 1)); amp *= 0.5; f *= 2; if (f > P) f = P; }
      var cx = u * CN, cy = v * CN, xi = Math.floor(cx), yi = Math.floor(cy), d1 = 9, d2 = 9;
      for (var gy = -1; gy <= 1; gy++) for (var gx = -1; gx <= 1; gx++) { var q = ((((yi + gy) % CN) + CN) % CN) * CN + ((((xi + gx) % CN) + CN) % CN), px = xi + gx + cells[q * 2] - cx, py = yi + gy + cells[q * 2 + 1] - cy, dd = px * px + py * py; if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      var k = (y * N + x) * 4; d[k] = M.sat((a / 0.9375 - 0.2) * 1.65) * 255; d[k + 1] = M.sat((b / 0.926 - 0.2) * 1.65) * 255; d[k + 2] = M.sat((Math.sqrt(d2) - Math.sqrt(d1)) * 1.7) * 255; d[k + 3] = M.sat((c - 0.35) * 1.8) * 255;
    }
    var tx = new T.DataTexture(d, N, N, T.RGBAFormat); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = R.aniso; tx.needsUpdate = true; return tx;
  }

  // Low draws straight to the canvas: the final pass's curve and an average grade as three's custom tone mapping
  function lowToneMapping() {
    var tm = ['vec3 CustomToneMapping( vec3 color ) {', '\tvec3 x = color * toneMappingExposure;', '\tfloat l0 = dot( x, vec3( 0.2126, 0.7152, 0.0722 ) );', '\tx *= mix( 1.25, 1.0, smoothstep( 0.012, 0.09, l0 ) );',
      '\tvec3 c = clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );', '\tfloat l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );', '\tc = mix( vec3( l ), c, 1.1 );',
      '\tc += vec3( -0.012, 0.004, 0.024 ) * ( 1.0 - smoothstep( 0.0, 0.35, l ) ) * smoothstep( 0.0, 0.03, l );', '\tc *= mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.92 ), smoothstep( 0.45, 1.0, l ) );', '\treturn clamp( c, 0.0, 1.0 );', '}'].join('\n');
    var tp = T.ShaderChunk.tonemapping_pars_fragment, ti = tp.indexOf('vec3 CustomToneMapping'), te = ti >= 0 ? tp.indexOf('}', ti) : -1;
    if (te > 0) { T.ShaderChunk.tonemapping_pars_fragment = tp.slice(0, ti) + tm + tp.slice(te + 1); R.renderer.toneMapping = T.CustomToneMapping; }
  }

  // ------------------------------------------------------------------ haze that takes the colour of the sky behind it (all built-in materials)
  // R.fogU: [0] zenith, [1] horizon, [2] sun colour x haze, [3] direction to the sun, [4] (lightning, 1 / scale height, base height), [5] where it struck
  function patchFog() {
    var SC = T.ShaderChunk; R.fogU = { value: new Float32Array(18) };
    SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogDir = mvPosition.xyz * mat3( viewMatrix );\n#endif';
    SC.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n\tuniform vec3 uSkyFog[6];\n\tuniform float fogDensity;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_fragment = ['#ifdef USE_FOG', '\tvec3 fDir = normalize( vFogDir );', '\tfloat fDy = vFogDir.y * uSkyFog[4].y;', '\tfloat fK = abs( fDy ) > 0.002 ? ( 1.0 - exp( - fDy ) ) / fDy : 1.0;',
      '\tfloat fTau = fogDensity * length( vFogDir ) * min( 1.6, exp( ( uSkyFog[4].z - cameraPosition.y ) * uSkyFog[4].y ) ) * fK;', '\tfloat fogFactor = 1.0 - exp( - fTau );',
      '\tvec3 fCol = mix( uSkyFog[0], uSkyFog[1], pow( 1.0 - clamp( fDir.y, 0.0, 1.0 ), 4.0 ) );', '\tfCol += uSkyFog[2] * ( pow( max( dot( fDir, uSkyFog[3] ), 0.0 ), 6.0 ) * 0.28 ) + vec3( 0.55, 0.62, 0.8 ) * uSkyFog[4].x * ( 0.14 + 1.5 * pow( max( dot( fDir, uSkyFog[5] ), 0.0 ), 7.0 ) );',
      '\t#if defined( TONE_MAPPING )', '\t\tfCol = toneMapping( fCol );', '\t#endif', '\tfCol = linearToOutputTexel( vec4( fCol, 1.0 ) ).rgb;', '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fCol, fogFactor );', '#endif'].join('\n');
    // a fire is not a point: from inside its own size on, coming closer no longer makes it brighter (as a point it burnt a white hole into whatever stood next to it)
    SC.lights_pars_begin = SC.lights_pars_begin.replace('getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )', '( pow2( saturate( 1.0 - pow4( lightDistance / max( pointLight.distance, 0.01 ) ) ) ) / ( lightDistance * lightDistance + 0.004 * pointLight.distance * pointLight.distance + 0.01 ) )');
    for (var k in T.ShaderLib) if (T.ShaderLib[k].uniforms && T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uSkyFog = R.fogU;
    T.UniformsLib.fog.uSkyFog = R.fogU;
  }
  // shadows fade out over the last fifth of the square the shadow map covers, so no line of shadow travels with you
  function patchShadowEdge() {
    var c = T.ShaderChunk.shadowmap_pars_fragment, key = 'float getShadow(', ret = 'return mix( 1.0, shadow, shadowIntensity );', out = '', i = 0, j, n = 0;
    while ((j = c.indexOf(key, i)) >= 0) { var r = c.indexOf(ret, j); if (r < 0) break; out += c.slice(i, r) + '{ vec2 sfe = abs( shadowCoord.xy - 0.5 ) * 2.0; shadow = mix( shadow, 1.0, smoothstep( 0.78, 1.0, max( sfe.x, sfe.y ) ) ); } ' + ret; i = r + ret.length; n++; }
    if (n) T.ShaderChunk.shadowmap_pars_fragment = out + c.slice(i);
  }

  // ------------------------------------------------------------------ a room's light, baked: a box of colours and directions
  // Every lamp in the mine, with its shadows and its bounce, worked out beforehand on a coarse 3D grid (tools/world/mine.py). A
  // material that calls R.light(shader) reads it at its own place, so people, suits and rock all sit in the same light, and each
  // pixel gets the strongest direction as one real light (so wet rock and steel glint) without a single point light being paid for.
  function buildVolume() {
    var one = function (v) { var t = new T.Data3DTexture(new Uint8Array(v), 1, 1, 1); t.format = T.RGBAFormat; t.needsUpdate = true; return t; };
    R.vol = { tVolA: { value: one([0, 0, 0, 0]) }, tVolB: { value: one([128, 128, 128, 0]) }, uVolO: { value: new T.Vector4(0, 0, 0, 0) }, uVolS: { value: new T.Vector3(1, 1, 1) }, uVolK: { value: 1 } }; R._vol0 = [R.vol.tVolA.value, R.vol.tVolB.value];
  }
  // v: { a, b: Uint8Array RGBA (colour, square-root coded, 1 = 4 units of light; direction), nx, ny, nz, x, y, z (corner), cell }
  // how bright the baked light is at a point (0 dark .. 1 under a lamp): what the guards see by
  R.lightAt = function (x, y, z) {
    var v = R.volData; if (!v) return 1; var fx = M.clamp((x - v.x) / v.cell - .5, 0, v.nx - 1.001), fy = M.clamp((y - v.y) / v.cell - .5, 0, v.ny - 1.001), fz = M.clamp((z - v.z) / v.cell - .5, 0, v.nz - 1.001), i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, s = 0;
    for (var n = 0; n < 8; n++) { var w = (n & 1 ? a : 1 - a) * (n & 2 ? b : 1 - b) * (n & 4 ? c : 1 - c); if (w < 1e-4) continue; var o = ((k + (n >> 2)) * v.nx * v.ny + (j + (n >> 1 & 1)) * v.nx + i + (n & 1)) * 4, l = v.a[o] * .3 + v.a[o + 1] * .55 + v.a[o + 2] * .15; s += w * l; } return s / 255;
  };
  // its colour there (in units of light), and out of the places round about the side most of it comes from: { d: towards it (level), c: its colour, brightest part 1, l: how bright }
  R.tintAt = function (x, y, z, out) {
    var v = R.volData; if (!v) return out.setRGB(0, 0, 0); var i = M.clamp(Math.round((x - v.x) / v.cell - .5), 0, v.nx - 1), j = M.clamp(Math.round((y - v.y) / v.cell - .5), 0, v.ny - 1), k = M.clamp(Math.round((z - v.z) / v.cell - .5), 0, v.nz - 1), o = (k * v.nx * v.ny + j * v.nx + i) * 4, a = v.a[o] / 255, b = v.a[o + 1] / 255, c = v.a[o + 2] / 255; return out.setRGB(a * a * 4, b * b * 4, c * c * 4);
  };
  var _sc = new T.Color(); R.sideOf = function (x, y, z, out) {
    var i, n, l, sw = 0; out.d.set(0, 0, 0); out.c.setRGB(0, 0, 0); out.l = 0; for (n = 0; n < 3; n++) for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832 + n * .17, r = 1.6 + n * 1.7; R.tintAt(x + Math.sin(a) * r, y, z + Math.cos(a) * r, _sc); l = _sc.r * .3 + _sc.g * .55 + _sc.b * .15; var w = l * l; sw += w; out.d.x += Math.sin(a) * w; out.d.z += Math.cos(a) * w; out.c.r += _sc.r * w; out.c.g += _sc.g * w; out.c.b += _sc.b * w; if (l > out.l) out.l = l; }
    if (sw > 0) { var m = Math.max(out.c.r, out.c.g, out.c.b); if (m > 0) out.c.multiplyScalar(1 / m); } if (out.d.lengthSq() > 1e-12) out.d.normalize(); return out;
  };
  R.setVolume = function (v) {
    R.volData = v || null; var U = R.vol, t = v ? R.volTex(v) : R._vol0; U.tVolA.value = t[0]; U.tVolB.value = t[1]; U.uVolO.value.w = 0;
    if (v) { U.uVolO.value.set(v.x, v.y, v.z, 1); U.uVolS.value.set(1 / (v.nx * v.cell), 1 / (v.ny * v.cell), 1 / (v.nz * v.cell)); }
  };
  // a place has several of these boxes. They stay on the card until it is left, so nothing is sent again at every door
  var vols = []; R.volTex = function (v) {
    if (!v.tex) { vols.push(v); v.tex = [v.a, v.b].map(function (d) { var t = new T.Data3DTexture(d, v.nx, v.ny, v.nz); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }); } return v.tex;
  };
  SR.on('levelClear', function () { R.setVolume(null); vols.forEach(function (v) { v.tex.forEach(function (t) { t.dispose(); }); v.tex = null; }); vols = []; });
  // At the edge of a triangle seen from the side the card reads what the corners carry from far outside it: shade of -40, and with it a row of
  // black specks. For a fragment shader, right after the varying: from there on its name means the value held between 0 and most.
  R.keep = function (name, most) { return '#define ' + name + ' clamp( ' + name + ', 0.0, ' + most.toFixed(1) + ' )\n'; };
  // wire a standard material's shader (inside onBeforeCompile) into the light volume and the wet of the rain
  R.light = function (sh) {
    if (sh.fragmentShader.indexOf('tVolA') >= 0) return;
    for (var k in R.vol) sh.uniforms[k] = R.vol[k];
    if (sh.vertexShader.indexOf('varying vec3 vWp;') < 0) sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 wpq = vec4( transformed, 1.0 );\n #ifdef USE_INSTANCING\n wpq = instanceMatrix * wpq;\n #endif\n vWp = ( modelMatrix * wpq ).xyz; }');
    if (sh.fragmentShader.indexOf('varying vec3 vWp;') < 0) sh.fragmentShader = 'varying vec3 vWp;\n' + sh.fragmentShader;
    sh.fragmentShader = 'uniform highp sampler3D tVolA; uniform highp sampler3D tVolB; uniform vec4 uVolO; uniform vec3 uVolS; uniform float uVolK;\n' + sh.fragmentShader
      .replace('#include <lights_fragment_begin>', ['#include <lights_fragment_begin>',
        'if ( uVolO.w > 0.5 ) { vec3 vwn = inverseTransformDirection( normal, viewMatrix ); vec3 vlp = ( vWp + vwn * 0.3 - uVolO.xyz ) * uVolS;',
        ' vec3 vlc = texture( tVolA, vlp ).rgb; vlc *= vlc * 4.0 * uVolK; vec3 vld = texture( tVolB, vlp ).xyz * 2.0 - 1.0; float vlk = clamp( length( vld ), 0.0, 1.0 );',
        ' IncidentLight vll; vll.visible = true; vll.color = vlc * vlk * 2.2; vll.direction = normalize( ( viewMatrix * vec4( vld + vec3( 0.0, 1e-4, 0.0 ), 0.0 ) ).xyz );',
        ' RE_Direct( vll, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
        ' irradiance += vlc * ( 1.0 - 0.55 * vlk ) * ( 0.8 + 0.2 * vwn.y ) * 1.6;',
        // bare metal needs something to reflect: the light a couple of metres off, the way the reflection points
        '#if defined( RE_IndirectSpecular )\n vec3 vrd = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ); vec3 vrl = texture( tVolA, ( vWp + vrd * 2.2 - uVolO.xyz ) * uVolS ).rgb; vrl *= vrl * 1.5 * uVolK; radiance += vrl;\n#ifdef USE_CLEARCOAT\n clearcoatRadiance += vrl;\n#endif\n#endif\n }'].join('\n'));
  };

  // What stands between the eye and whoever is being played gives way: a hole in a fine pattern of dots, as wide as the hero, wider right in front of
  // the lens, never in the floor. (Posts, loose boards and beams overhead do not stop the camera: js/cam.js.) For a material's onBeforeCompile.
  // R.wayU: the hero's middle seen from the eye, w: how near to it this ends (0: nothing gives way)
  R.wayU = { value: new T.Vector4() }; var wayAt = new T.Vector3();
  R.giveWay = function (sh, k) { // k: how wide, 1 is a hero's width
    sh.uniforms.uWay = R.wayU; sh.fragmentShader = 'uniform vec4 uWay;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', ['#include <clipping_planes_fragment>',
      'if ( uWay.w > 0.0 ) { vec3 sp = - vViewPosition; float sl = length( uWay.xyz ), st = dot( sp, uWay.xyz ) / sl, sf = sl - uWay.w - st; if ( sf > 0.0 && dot( sp - uWay.xyz, viewMatrix[ 1 ].xyz ) > - 0.7 ) {',
      ' float sr = length( sp - uWay.xyz * ( st / sl ) ), sw = ' + (k || 1).toFixed(2) + ' * max( 0.55, st / sl ); if ( ( 1.0 - smoothstep( sw * 0.6, sw, sr ) ) * min( 1.0, sf * 6.0 ) > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; } }'].join('\n'));
  };
  // And with a wall close behind, the hero's own chimneys and helmet, when they come right up to the lens, and anybody thrown past it: they thin out in the same dots, from a metre or so on (gone at a, whole again from b). Not in scenes, which go close on purpose
  R.lensU = { value: 0 };
  R.lens = function (sh, a, b) {
    sh.uniforms.uLens = R.lensU; sh.fragmentShader = 'uniform float uLens;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', ['#include <clipping_planes_fragment>',
      'if ( uLens > 0.0 ) { float ld = length( vViewPosition ); if ( ld < ' + b.toFixed(2) + ' && ( 1.0 - smoothstep( ' + a.toFixed(2) + ', ' + b.toFixed(2) + ', ld ) ) * uLens > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }'].join('\n'));
  };
  // (in the air there is room to look past things; only not in a fight with something whose arm is as long as a house)
  function giant() { var l = SR.G.foes, i = l.length; while (i--) if (l[i].kind === 'breakwater' && l[i].alive) return true; return false; }
  SR.on('drawn', function () {
    var P = SR.G.player, c = R.camera, u = R.wayU.value, l; R.lensU.value = P && !SR.G.cine && !SR.Cam.cine ? P.kind === 'foot' ? .55 : .78 : 0;   // (never quite: who else would one be looking at)
    if (!P || !P.cpos || P.kind === 'bird' && !giant() || SR.G.cine || SR.Cam.cine || P.actor && !P.actor.root.visible) { u.w = 0; return; }
    c.updateMatrixWorld(); wayAt.copy(P.cpos).applyMatrix4(c.matrixWorldInverse); l = wayAt.length(); u.set(wayAt.x, wayAt.y, wayAt.z, Math.max(.2, Math.min(.5, l * .3)));
  });

  // ------------------------------------------------------------------ the sky: a gradient, a break of light at the horizon, a ceiling of cloud
  R.SKY_GLSL = ['uniform vec3 uSunDir; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunCol; uniform vec3 uGround; uniform float uHaze; uniform vec4 uBolt;',
    'vec3 skyBase(vec3 d){', '  float h = pow(1.0 - clamp(d.y, 0.0, 1.0), 4.0);', '  vec3 c = mix(uZenith, uHorizon, h);', '  float sd = max(dot(d, uSunDir), 0.0);',
    '  c += uSunCol * (pow(sd, 6.0) * 0.28 * uHaze + pow(sd, 64.0) * 0.6);', '  c += vec3(0.55, 0.62, 0.8) * uBolt.w * (0.10 + 0.34 * pow(max(dot(d, uBolt.xyz), 0.0), 9.0));', '  return c;', '}',
    'vec3 skyDisc(vec3 d){ return uSunCol * smoothstep(0.9993, 0.99965, max(dot(d, uSunDir), 0.0)) * 14.0; }',
    'vec3 skyCol(vec3 d){ return mix(skyBase(d) + skyDisc(d), uGround, smoothstep(-0.02, -0.3, d.y)); }'].join('\n');
  // the ceiling hangs at a real height (uCeil.x), so it slides past overhead when you fly under it, and swirls round the Eye
  var CLOUD_GLSL = [R.CLOUD_LIT, 'uniform sampler2D tNoise; uniform float uCloudT; uniform vec4 uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform float uDisc; uniform vec4 uCeil; uniform vec4 uEye;',
    'vec4 skyClouds(vec3 d){', '  if (d.y <= 0.004 || uCloud.w <= 0.0) return vec4(0.0);', '  float up = max(uCeil.x - cameraPosition.y, 60.0); vec2 p = cameraPosition.xz + d.xz * (up / (d.y + 0.045)), sl = uSunDir.xz;',
    '  vec2 e = p - uEye.xy; float er = length(e), hole = 1.0;', '  if (uEye.w > 0.0) { float a = uEye.w * 900.0 / (er + 260.0) + uCloudT * 0.02 * uEye.w; float cs = cos(a), sn = sin(a); mat2 tn = mat2(cs, -sn, sn, cs); p = uEye.xy + tn * e; sl = tn * sl; hole = smoothstep(uEye.z * 0.55, uEye.z * 1.15, er); }',
    '  vec2 uv = p * uCloud.z * 0.00055, w = vec2(uCloudT * 0.0011, uCloudT * 0.0004), q1 = uv * 0.71 + w * 1.4, q2 = vec2(uv.x * 0.83 - uv.y * 0.56, uv.x * 0.56 + uv.y * 0.83) * 2.7 + w * 3.6;',
    // where there is any (n1: slowly, from one part of the sky to the next), the heaps, and smaller ones on them
    '  vec4 n1 = texture2D(tNoise, uv * 0.5 + w), c1 = texture2D(tCl1, q1), c2 = texture2D(tCl1, q2); vec2 b1 = texture2D(tCl2, q1).rg; float fine = dot(c2, vec4(0.25));',
    '  float base = n1.r * 0.52 + b1.y * 0.34 + fine * 0.36; float m = smoothstep(uCloud.x, uCloud.x + uCloud.y, base) * hole; if (m <= 0.001) return vec4(0.0);',
    // seen from below: the light comes from behind them, and from the side when it stands low
    '  c1 = c1 * (0.62 + 1.05 * c2) + 0.10 * c2; float sd = max(dot(d, uSunDir), 0.0), thick = smoothstep(0.35, 1.05, base), lit = clLit(c1, vec2(b1.x * (0.7 + 0.8 * fine), 0.0), normalize(vec3(sl, -uSunDir.y - 0.12)));',
    '  vec3 cc = mix(uCloudDark, uCloudLit, clamp(lit * (1.75 - 0.7 * thick), 0.0, 1.15)); cc += uSunCol * pow(sd, 10.0) * (0.22 + 1.1 * b1.x) * (1.0 - thick * 0.7);',
    // lightning lights the cloud from inside: brightest near the strike, showing the folds
    '  float lb = pow(max(dot(d, uBolt.xyz), 0.0), 14.0); cc += vec3(0.50, 0.66, 1.0) * uBolt.w * (0.10 + 1.7 * lb) * (0.15 + 1.2 * b1.x * (0.6 + fine));',
    '  float hz = pow(1.0 - clamp(d.y, 0.0, 1.0), 9.0); return vec4(cc, m * uCloud.w * (1.0 - hz * uCeil.y) * smoothstep(12.0, -70.0, cameraPosition.y - uCeil.x)); }'].join('\n');
  function buildSky() {
    R.skyU = { uSunDir: { value: R.sunDir.clone() }, uZenith: { value: new T.Color() }, uHorizon: { value: new T.Color() }, uSunCol: { value: new T.Color() }, uGround: { value: new T.Color() }, uHaze: { value: 1 }, uBolt: { value: new T.Vector4(0, 1, 0, 0) } };
    R.cloudU = { tNoise: { value: R.noise }, tCl1: R.clU.tCl1, tCl2: R.clU.tCl2, uCloudT: { value: 0 }, uCloud: { value: new T.Vector4(0.5, 0.3, 1, 1) }, uCloudLit: { value: new T.Color() }, uCloudDark: { value: new T.Color() }, uDisc: { value: 1 }, uCeil: { value: new T.Vector4(560, 0.9, 0, 0) }, uEye: { value: new T.Vector4(0, 0, 500, 0) } };
    var mat = new T.ShaderMaterial({
      uniforms: Object.assign({}, R.skyU, R.cloudU, R.highU = { uHighZ: { value: new T.Color() }, uHighH: { value: new T.Color() } }), side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.99999; }',
      fragmentShader: R.SKY_GLSL + '\n' + CLOUD_GLSL + '\nuniform vec3 uHighZ; uniform vec3 uHighH; varying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec4 cl = skyClouds(d);\n vec3 c = mix(skyBase(d), cl.rgb, cl.a) + skyDisc(d) * uDisc * (1.0 - cl.a);\n c = mix(c, uGround, smoothstep(-0.02, -0.3, d.y));\n if (uCeil.z > 0.0) { float sd = max(dot(d, uSunDir), 0.0); vec3 hi = mix(uHighZ, uHighH, pow(1.0 - clamp(d.y, 0.0, 1.0), 5.0)) + uSunCol * (pow(sd, 7.0) * 0.20 + pow(sd, 90.0) * 0.8) + skyDisc(d); c = mix(c, hi, uCeil.z); }\n gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    R.sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat); R.sky.scale.setScalar(1000); R.sky.frustumCulled = false; R.sky.renderOrder = -10; R.scene.add(R.sky);
  }

  // ------------------------------------------------------------------ the looks (sRGB colours)
  // sun: toward it · sunLit: its light on things, where that is to be less coloured than it is itself · rock: how much of its own warm colour the coast's stone keeps, and how light it stays · sunI, hemiI · fogD haze per metre at sea level, fogH the height it thins over · cloud: cov (lower: more), soft, scale, k,
  // lit, dark (HDR) · ceil: height of the cloud, how much the horizon breaks through · high: overhead and at the horizon, seen from on top of it (js/clouds.js) · rain 0..1 · wet 0..1 · sea: swell (m), deep, shallow, foam ·
  // look: exp exposure, lift, sat, cool (shadows), warm (highlights), con, vig, bloom, glow (how bright a thing must be to bloom)
  R.ATMOS = {
    // the evening Kit comes home: the sun low under the edge of the cloud, everything gold on one side and slate on the other
    home: { rock: [1, 1], disc: 1, beams: .15, sun: [-0.66, 0.2, 0.5], sunCol: '#ffc07e', sunI: 3.3, zenith: '#3b5f8f', horizon: '#f2c795', ground: '#37424c', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.95, fog: '#d8bfa4', fogD: 0.00034, fogH: 260, haze: 1.7,
      cloud: { cov: 0.36, soft: 0.5, scale: 0.8, k: 1, lit: [1.2, 0.84, 0.56], dark: [0.16, 0.17, 0.26] }, ceil: [620, 0.95], high: ['#2f619f', '#f1d3bb'], rain: 0, wet: 0.25, sea: { swell: 0.75, deep: '#0d3040', shallow: '#2f7f7c', foam: 0.8 }, env: 1,
      look: { exp: 1.02, lift: 1.3, sat: 1.1, cool: [-0.016, 0.003, 0.028], warm: [1.07, 1.0, 0.9], con: 1.08, vig: 0.3, bloom: 0.12, glow: 1.1 } },
    // the raid: storm at dusk. Slate blue, a sulphur break low in the west, every lamp a warm hole in it
    storm: { disc: 0, men: 1, beams: .6, rock: [.30, .88], sun: [-0.66, 0.24, 0.42], sunCol: '#c99c5c', sunLit: '#c8ab8a', sunI: 1.05, zenith: '#0e1622', horizon: '#74613a', ground: '#0a0f14', hemiSky: '#6a84aa', hemiGround: '#262e38', hemiI: 1.0, fog: '#26313b', fogD: 0.0008, fogH: 220, haze: 0.34,
      cloud: { cov: 0.09, soft: 0.45, scale: 1.25, k: 1, lit: [0.125, 0.14, 0.17], dark: [0.013, 0.019, 0.031] }, ceil: [430, 0.8], high: ['#2b4270', '#dfb491'], rain: 0.85, wet: 1, sea: { swell: 1.9, deep: '#0a1d26', shallow: '#2a4f50', foam: 1.3 }, env: 0.9,
      look: { exp: 1.32, lift: 1.12, sat: 1.08, cool: [-0.018, 0.004, 0.036], warm: [1.08, 1.0, 0.88], con: 1.1, vig: 0.36, bloom: 0.16, glow: 0.9 } },
    // inside the storm: walls of cloud all round and one tall well of pale light down the middle
    eye: { rock: [.62, .95], disc: 0, men: .5, beams: .5, sun: [0.18, 0.93, 0.3], sunCol: '#e8e6c6', sunI: 1.9, zenith: '#56707a', horizon: '#3d4a50', ground: '#10171c', hemiSky: '#9fb6b8', hemiGround: '#2c3a40', hemiI: 0.9, fog: '#5f6f73', fogD: 0.00125, fogH: 300, haze: 0.7,
      cloud: { cov: 0.18, soft: 0.45, scale: 1.1, k: 1, lit: [0.62, 0.66, 0.6], dark: [0.05, 0.065, 0.085] }, ceil: [520, 0.35], rain: 0.02, wet: 0.9, sea: { swell: 1.25, deep: '#08191f', shallow: '#294d55', foam: 0.75 }, env: 0.95,
      look: { exp: 1.3, lift: 1.3, sat: 1.04, cool: [-0.016, 0.008, 0.03], warm: [1.05, 1.01, 0.9], con: 1.1, vig: 0.34, bloom: 0.16, glow: 0.95 } },
    // in the wall of it: nothing to see but the next thing coming at you
    wall: { rock: [.30, .9], disc: 0, beams: 1, sun: [-0.3, 0.8, 0.3], sunCol: '#a9bccb', sunI: 1.15, zenith: '#35424c', horizon: '#4b5b66', ground: '#1d252c', hemiSky: '#93a7ba', hemiGround: '#3c4852', hemiI: 1.1, fog: '#42515b', fogD: 0.0068, fogH: 4000, haze: 0,
      cloud: { cov: 0.9, soft: 0.1, scale: 1, k: 0, lit: [0.1, 0.1, 0.1], dark: [0.05, 0.05, 0.05] }, ceil: [520, 1], high: ['#2b4270', '#dfb491'], rain: 1, wet: 1, sea: { swell: 2.6, deep: '#0a1a20', shallow: '#26474a', foam: 1.4 }, env: 0.8,
      look: { exp: 1.12, lift: 1.15, sat: 1.05, cool: [-0.014, 0.004, 0.03], warm: [1.07, 1.0, 0.9], con: 1.12, vig: 0.4, bloom: 0.17, glow: 0.9 } },
    // the morning after
    dawn: { rock: [1, 1], disc: 1, beams: .15, sun: [0.72, 0.17, 0.5], sunCol: '#ffd3a6', sunI: 3.1, zenith: '#5a86b8', horizon: '#f7d9c0', ground: '#4b5660', hemiSky: '#b7c9de', hemiGround: '#8a8272', hemiI: 1.0, fog: '#ecd6c6', fogD: 0.0003, fogH: 260, haze: 1.6,
      cloud: { cov: 0.42, soft: 0.5, scale: 0.8, k: 1, lit: [1.3, 1.0, 0.86], dark: [0.34, 0.33, 0.45] }, ceil: [900, 0.95], rain: 0, wet: 0.35, sea: { swell: 0.5, deep: '#0f3b4e', shallow: '#3d9a93', foam: 0.7 }, env: 1,
      look: { exp: 0.98, lift: 1.25, sat: 1.1, cool: [-0.012, 0.003, 0.022], warm: [1.05, 1.0, 0.94], con: 1.06, vig: 0.26, bloom: 0.1, glow: 1.2 } },
    // under the sea bed: no sky at all. The lamps are in the light volume; this is only what leaks
    mine: { disc: 0, beams: 1, flashK: .3, fireK: .26, sun: [0.2, 0.9, 0.3], sunCol: '#8fb0c8', sunI: 0, zenith: '#04070a', horizon: '#0a1114', ground: '#020304', hemiSky: '#3c5560', hemiGround: '#1c1712', hemiI: 0.16, fog: '#0b1316', fogD: 0.011, fogH: 60, haze: 0, inside: true,
      cloud: { cov: 0.9, soft: 0.1, scale: 1, k: 0, lit: [0, 0, 0], dark: [0, 0, 0] }, ceil: [600, 1], rain: 0, wet: 0.35, sea: { swell: 0.02, deep: '#06181b', shallow: '#0e3a3a', foam: 0 }, env: 0.5,
      look: { exp: 1.5, lift: 1.5, sat: 1.08, cool: [-0.012, 0.006, 0.026], warm: [1.08, 1.0, 0.86], con: 1.08, vig: 0.42, bloom: 0.17, glow: 0.85 } }
  };
  R.setAtmos = function (name, over) { if (R._wx) { R._wx(); R._wx = null; } R.atmosName = name; wear(Object.assign({}, R.ATMOS[name] || R.ATMOS.home, over)); R.makeEnv(); SR.emit('atmos', R.atmos); };
  // one weather turning into another over some seconds. What shiny things mirror is made again only four times on the way
  function mix(a, b, k) { if (typeof b === 'number') return a + (b - a) * k; if (typeof b === 'string') { var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = function (s) { return Math.round(M.lerp(x >> s & 255, y >> s & 255, k)) << s; }; return '#' + (c(16) + c(8) + c(0) + 16777216).toString(16).slice(1); } if (Array.isArray(b)) return b.map(function (v, i) { return mix(a[i], v, k); }); if (b && typeof b === 'object') { var o = {}; for (var n in b) o[n] = a[n] == null ? b[n] : mix(a[n], b[n], k); return o; } return k < .5 ? a : b; }
  R.weather = function (name, sec, over) { if (R._wx) { R._wx(); R._wx = null; } var A = R.atmos, B = Object.assign({}, R.ATMOS[name], over), t = 0, q = 0, h = { done: false }; R.atmosName = name; R._wx = SR.on('drawn', function (dt) { if (SR.G.paused) return; t += dt; var k = Math.min(1, t / sec), n = Math.floor(k * 4); wear(mix(A, B, M.smooth(k))); SR.emit('atmos', R.atmos); if (n !== q) { q = n; R.makeEnv(); } if (k >= 1) { h.done = true; R._wx(); R._wx = null; } }); return h; };
  function wear(a) {
    R.atmos = a;
    R.sunDir.set(a.sun[0], a.sun[1], a.sun[2]).normalize();
    var u = R.skyU; u.uSunDir.value.copy(R.sunDir); u.uZenith.value.copy(SR.col(a.zenith)); u.uHorizon.value.copy(SR.col(a.horizon)); u.uSunCol.value.copy(SR.col(a.sunCol)); if (a.inside) u.uSunCol.value.setScalar(0); u.uGround.value.copy(SR.col(a.ground)); u.uHaze.value = a.haze;
    var cu = R.cloudU, cl = a.cloud; cu.uCloud.value.set(cl.cov, cl.soft, cl.scale, cl.k); cu.uCloudLit.value.fromArray(cl.lit); cu.uCloudDark.value.fromArray(cl.dark); cu.uCeil.value.set(a.ceil[0], a.ceil[1], cu.uCeil.value.z, 0); R.highU.uHighZ.value.copy(SR.col(a.high ? a.high[0] : a.zenith)); R.highU.uHighH.value.copy(SR.col(a.high ? a.high[1] : a.horizon)); cu.uDisc.value = a.disc;
    R.sun.color.copy(SR.col(a.sunLit || a.sunCol)); R.sun.intensity = R.sunI = a.sunI; R.sun.visible = a.sunI > 0; R.hemi.color.copy(SR.col(a.hemiSky)); R.hemi.groundColor.copy(SR.col(a.hemiGround)); R.hemi.intensity = R.hemiI = a.hemiI;
    R.fog.color.copy(SR.col(a.fog)); R.fog.density = a.fogD; R.rimU.value.copy(R.hemi.color).multiplyScalar(a.hemiI * 0.34); R.farU.value = a.men || 0; R.wet.value = a.wet; R.rainU.value = a.rain;
    var f = R.fogU.value, z = u.uZenith.value, hz = u.uHorizon.value, sc = u.uSunCol.value;
    f[0] = z.r; f[1] = z.g; f[2] = z.b; f[3] = hz.r; f[4] = hz.g; f[5] = hz.b; f[6] = sc.r * a.haze; f[7] = sc.g * a.haze; f[8] = sc.b * a.haze; f[9] = R.sunDir.x; f[10] = R.sunDir.y; f[11] = R.sunDir.z; f[12] = 0; f[13] = 1 / a.fogH; f[14] = 0;
    R.renderer.toneMappingExposure = a.look.exp * 0.86; if (R.post) R.post.look(a.look); R.sky.visible = !a.inside; if (SR.Clouds) SR.Clouds.air();
  }
  // what shiny things mirror. Outside, the sky; inside, darkness with a few warm lamps in it. Both are little scenes that are made once and kept: thrown away
  // each time, their shaders had to be built again at every change of weather
  var envs = [];
  function env(inside) {
    var es = envs[+inside]; if (es) return es; es = envs[+inside] = new T.Scene();
    if (inside) {
      var g = new T.SphereGeometry(20, 32, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'varying vec3 p; float b(vec3 d, vec3 c, float w){ return smoothstep(w, w + 0.05, dot(d, normalize(c))); }\nvoid main(){ vec3 d = normalize(p); vec3 c = mix(vec3(0.016,0.014,0.011), vec3(0.028,0.042,0.05), smoothstep(-0.4,0.8,d.y));\n c += vec3(5.0,2.9,1.1)*(b(d,vec3(0.7,0.55,0.5),0.965)+b(d,vec3(-0.8,0.4,0.2),0.975)+0.8*b(d,vec3(0.2,0.5,-0.9),0.97)); c += vec3(0.5,0.9,1.0)*0.7*b(d,vec3(-0.2,0.9,-0.4),0.9); gl_FragColor = vec4(c,1.0); }' });
      es.add(new T.Mesh(g, m));
    } else {
      var em = R.sky.material.clone(); em.uniforms = Object.assign({}, R.skyU, R.cloudU, R.highU, { uDisc: { value: 0.1 } }); var s2 = new T.Mesh(R.sky.geometry, em); s2.scale.setScalar(100); es.add(s2);
    }
    return es;
  }
  // (without a flash that happens to be in the sky, and always the sky from under the clouds: this stays until the weather changes, wherever they fly meanwhile)
  function mirror(es) { var u = R.skyU.uBolt.value, c = R.cloudU.uCeil.value, b = u.w, z = c.z, t; u.w = c.z = 0; t = R.pmrem.fromScene(es, 0.02); u.w = b; c.z = z; return t; }
  R.makeEnv = function () {
    if (R.envRT) R.envRT.dispose(); R.envRT = mirror(env(!!R.atmos.inside));
    R.scene.environment = R.envRT.texture; if ('environmentIntensity' in R.scene) R.scene.environmentIntensity = R.atmos.env;
  };

  // ------------------------------------------------------------------ lightning: the whole sky flickers, brightest where it struck
  // dir: world direction from the camera (or null for anywhere) · k: strength. The flicker is a real stroke's: a leader, the
  // return stroke, two or three weaker ones after it. With flashes turned down in Settings it only glows
  R.strike = function (dir, k) {
    k = (k || 1) * (SR.settings.flashes ? 1 : 0.22); var d = dir ? dir.clone().normalize() : new T.Vector3(M.rnd(-1, 1), M.rnd(0.15, 0.5), M.rnd(-1, 1)).normalize(); if (d.y < 0.08) { d.y = 0.08; d.normalize(); }
    R.bolts.push({ t: 0, d: d, k: k, s: [0, 0.05, 0.13 + Math.random() * 0.05, 0.24 + Math.random() * 0.1], a: [0.35, 1, 0.55, 0.3 * Math.random() + 0.15] });
  };
  function lightning(dt) {
    var b = R.skyU.uBolt.value, w = 0;
    for (var i = R.bolts.length - 1; i >= 0; i--) { var l = R.bolts[i]; l.t += dt; var v = 0; for (var j = 0; j < 4; j++) { var q = l.t - l.s[j]; if (q >= 0) v += l.a[j] * Math.exp(-q * (SR.settings.flashes ? 13 : 5)); } v *= l.k; if (v > w) { w = v; b.x = l.d.x; b.y = l.d.y; b.z = l.d.z; } if (l.t > 0.9) R.bolts.splice(i, 1); }
    b.w = w; var f = R.fogU.value; f[12] = w * 0.55; f[15] = b.x; f[16] = b.y; f[17] = b.z; if (R.atmos) { R.hemi.intensity = R.hemiI + w * 0.8; }
    R.boltK = w;
  }

  // People near by cast the shadow of their simpler body (a suit does the same by itself, in rig.js). By the time a light looks round for its shadows the
  // picture's own list is made, so who is visible can change for that, and change back when the picture is done
  var swapped = [];
  R.plainShadow = function (l) { var s = l.shadow, was = s.updateMatrices; s.updateMatrices = function () { if (!swapped.length) SR.Chars.live.forEach(function (a) { if (a.lodLevel === 2 || !a.root.visible || !a.root.parent || !a.meshes.some(function (m) { return m.visible && m.castShadow; })) return; a.meshes.forEach(function (m) { if (m.castShadow && m.visible !== !!m.userData.lods[2]) { m.visible = !m.visible; swapped.push(m); } }); }); return was.apply(this, arguments); }; return l; };
  function swapBack() { for (var i = 0; i < swapped.length; i++) swapped[i].visible = !swapped[i].visible; swapped.length = 0; }
  R.casts = function (root, on) { root.traverse(function (o) { if (o.isMesh) o.castShadow = !!on; }); };
  // A lamp that throws shadows: for the mine, where there is no sun to do it. On Low it throws none
  R.lampShadow = function (l) { var s = l.shadow; if (!R.q.shadow) return l; l.castShadow = true; s.mapSize.set(R.q.shadow / 2, R.q.shadow / 2); s.camera.near = .25; s.bias = -.0006; s.normalBias = .03; s.radius = 3.5; return R.plainShadow(l); };

  // ------------------------------------------------------------------ the sun's shadow: a square that follows, snapped to its own texels
  var _ax = new T.Vector3(), _ay = new T.Vector3(), span = 26;
  R.shadowSpan = function (s) { if (!R.sun.castShadow || (R.sun.shadow.camera.right === s)) return; span = s; var c = R.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); R.sun.shadow.normalBias = 0.02 + s * 0.0006; };
  R.followSun = function (p) {
    var s = R.sun, D = R.sunDir;
    if (s.castShadow) { var size = span * 2 / R.q.shadow; _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize(); var a = Math.round(p.dot(_ax) / size) * size, b = Math.round(p.dot(_ay) / size) * size, c = p.dot(D); s.target.position.copy(_ax).multiplyScalar(a).addScaledVector(_ay, b).addScaledVector(D, c); } else s.target.position.copy(p);
    s.position.copy(s.target.position).addScaledVector(D, 200); s.target.updateMatrixWorld(); R.sky.position.copy(R.camera.position);
  };

  // ------------------------------------------------------------------ the HDR frame path (Medium, High)
  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', LEVELS = 5;
  function pass(frag, uniforms, add) { var m = new T.ShaderMaterial({ uniforms: uniforms, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false }); if (add) { m.blending = T.AdditiveBlending; m.transparent = true; } return m; }
  function buildPost() {
    var P = R.post = {}, tri = new T.BufferGeometry(), i;
    tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    P.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); P.quad = new T.Mesh(tri); P.quad.frustumCulled = false; P.scene = new T.Scene(); P.scene.add(P.quad);
    P.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: true, samples: R.q.msaa });
    // How far away everything solid is, copied off just before the see-through things are drawn (the first of those does it): so that a beam ends in what it
    // hits, nobody standing in front of one is lit through, and smoke does not end in a hard line at a wall. SEE in fx.js reads it; uDep.y = 0: there is none
    P.dep = new T.WebGLRenderTarget(4, 4, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); R.see.tDep.value = P.dep.depthTexture;
    var first = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), new T.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false })), tried = 0; first.geometry.setDrawRange(0, 0); first.frustumCulled = false; first.renderOrder = -1e6; R.scene.add(first);
    first.onBeforeRender = function (r, s, cam) {
      var u = R.see.uDep.value; u.y = 0; if (tried < 0 || cam !== R.camera || r.getRenderTarget() !== P.hdr) return; var gl = r.getContext(), a = r.properties.get(P.hdr), from = a.__webglMultisampledFramebuffer || a.__webglFramebuffer, to = r.properties.get(P.dep).__webglFramebuffer; if (!from || !to) return;
      if (!tried) while (gl.getError()); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, P.w, P.h, 0, 0, P.w, P.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, from);
      if (!tried) { tried = gl.getError() ? -1 : 1; if (tried < 0) return; } u.set(cam.near, cam.far, 1 / P.w, 1 / P.h);   // (a machine that will not do it goes without)
    };
    // And what it looks like so far, for a surface that bends the light behind it (js/pool.js): R.glass(true) while there is one in the level, R.behind(r, cam) as that
    // is drawn: false if there is no such picture (Low; or a machine that will not do it)
    var glass = 0, tri2 = 0; R.glass = function (on) { glass = Math.max(0, glass + (on ? 1 : -1)); if (!glass && P.col) { P.col.dispose(); P.col = null; R.see.tCol.value = null; } };
    P.ready = function (r) { if (!glass || tri2 < 0) return; if (!P.col) { P.col = new T.WebGLRenderTarget(P.w, P.h, { type: T.HalfFloatType, depthBuffer: false }); R.see.tCol.value = P.col.texture; } if (P.col.width !== P.w || P.col.height !== P.h) P.col.setSize(P.w, P.h); if (!r.properties.get(P.col).__webglFramebuffer) r.initRenderTarget(P.col); };
    R.behind = function (r, cam) {
      if (!P.col || tri2 < 0 || cam !== R.camera || r.getRenderTarget() !== P.hdr || R.see.uDep.value.y < .5) return false; var gl = r.getContext(), a = r.properties.get(P.hdr), from = a.__webglMultisampledFramebuffer || a.__webglFramebuffer, to = r.properties.get(P.col).__webglFramebuffer; if (!from || !to) return false;
      if (!tri2) while (gl.getError()); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, P.w, P.h, 0, 0, P.w, P.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, from); if (!tri2) tri2 = gl.getError() ? -1 : 1; return tri2 > 0;
    };
    P.bl = []; for (i = 0; i < LEVELS; i++) P.bl.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
    P.pre = pass(['uniform sampler2D tA; uniform vec2 uPx; uniform float uGlow;', 'vec3 s(vec2 o){ vec3 c = texture2D(tA, vUv + o * uPx).rgb; return c.r + c.g + c.b < 1e5 ? clamp(c, 0.0, 16.0) : vec3(0.0); }', 'float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }',
      'void main(){ vec3 a = s(vec2(-1.0, -1.0)), b = s(vec2(1.0, -1.0)), c = s(vec2(-1.0, 1.0)), d = s(vec2(1.0, 1.0));', '  float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d); vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);',
      '  float l = max(col.r, max(col.g, col.b)); gl_FragColor = vec4(col * smoothstep(uGlow * 0.55, uGlow * 1.6, l), 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() }, uGlow: { value: 1.5 } });
    P.down = pass(['uniform sampler2D tA; uniform vec2 uPx;', 'void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0;', '  c += texture2D(tA, vUv + vec2(-1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(-1.0, 1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 1.0) * uPx).rgb;', '  gl_FragColor = vec4(c / 8.0, 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } });
    P.up = pass(['uniform sampler2D tA; uniform vec2 uPx;', 'void main(){ vec3 c = texture2D(tA, vUv + vec2(-1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, 1.0) * uPx).rgb;', '  gl_FragColor = vec4((c * 0.125 + texture2D(tA, vUv).rgb * 0.5) * 0.85, 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } }, true);
    P.fin = pass([
      'uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uPx; uniform float uAA; uniform float uSharp;',
      'uniform float uExp; uniform float uLift; uniform float uSat; uniform vec3 uCool; uniform vec3 uWarm; uniform float uCon; uniform float uVig; uniform float uBloom;',
      'uniform vec3 uFlash; uniform float uHurt; uniform float uLow; uniform float uTime; uniform vec3 uSpeed; uniform float uFade; uniform float uCharge;',
      'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }', 'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
      'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }', 'vec3 aaT(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }', 'vec3 aaI(vec3 c){ return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-4); }',
      'vec3 scene(vec2 uv){', '  vec3 raw = texture2D(tA, uv).rgb; if (!(raw.r + raw.g + raw.b < 1e5)) return vec3(0.0); if (uAA < 0.5) return raw;', '  vec3 nw = aaT(texture2D(tA, uv + vec2(-1.0, -1.0) * uPx).rgb), ne = aaT(texture2D(tA, uv + vec2(1.0, -1.0) * uPx).rgb);', '  vec3 sw = aaT(texture2D(tA, uv + vec2(-1.0, 1.0) * uPx).rgb), se = aaT(texture2D(tA, uv + vec2(1.0, 1.0) * uPx).rgb);',
      '  float lM = luma(aaT(raw)), lNW = luma(nw), lNE = luma(ne), lSW = luma(sw), lSE = luma(se);', '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));', '  if (lMax - lMin < max(0.02, lMax * 0.11)) return raw;',
      '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));', '  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078)), -8.0, 8.0) * uPx;',
      '  vec3 a = 0.5 * (aaT(texture2D(tA, uv - dir / 6.0).rgb) + aaT(texture2D(tA, uv + dir / 6.0).rgb));', '  vec3 b = a * 0.5 + 0.25 * (aaT(texture2D(tA, uv - dir * 0.5).rgb) + aaT(texture2D(tA, uv + dir * 0.5).rgb));', '  float lB = luma(b); return aaI((lB < lMin || lB > lMax) ? a : b);', '}',
      'void main(){', '  vec2 d = vUv - 0.5; float r2 = dot(d, d);', '  vec3 c = scene(vUv);',
      // (a flash overexposes the picture: what is bright burns out, what is dark stays dark. Added on top it would only be fog)
      // speed: the picture is pulled outward from where you are going, only at its edges, and the colours part a little. (What is very bright counts for less, and the steps are
      // broken up in an even pattern: a stroke of lightning at the edge came apart into sand)
      '  float sk = uSpeed.z * smoothstep(0.09, 0.60, r2 * 1.5);', '  if (sk > 0.004) { vec2 sv = (vUv - uSpeed.xy) * sk * 0.115; float ji = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 acc = c, sw = vec3(1.0); for (int i = 0; i < 9; i++) { float st = (float(i) + ji) / 9.0; vec3 s = min(texture2D(tA, vUv - sv * st).rgb, vec3(2.5)), w = vec3(0.6 + 0.8 * st, 1.0, 1.4 - 0.8 * st) / (1.0 + 1.6 * max(luma(s) - 0.35, 0.0)); acc += s * w; sw += w; } c = acc / sw; }',
      '  else { vec3 bl = (texture2D(tA, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tA, vUv - vec2(0.0, uPx.y)).rgb) * 0.25; vec3 dd = c - bl; c = max(c + dd * uSharp * (1.0 - smoothstep(0.05, 0.3, length(dd))), 0.0); }',
      '  c += texture2D(tB, vUv).rgb * uBloom * (1.0 + uCharge * 0.7); c = c * (1.0 + uFlash * 2.0) + uFlash * 0.15;', '  c *= uExp * mix(uLift, 1.0, smoothstep(0.012, 0.09, luma(c)));', '  c = mix(vec3(luma(c)), c, uSat);', '  vec3 t = aces(c); float tl = luma(t);', '  t = mix(vec3(tl), t, 1.0 - 0.22 * smoothstep(0.6, 1.0, tl));',
      '  t += uCool * (1.0 - smoothstep(0.0, 0.35, tl));', '  t *= mix(vec3(1.0), uWarm, smoothstep(0.45, 1.0, tl));', '  t = mix(t, vec3(luma(t)) * vec3(1.0, 0.95, 0.92), uLow * 0.5);', '  t *= 1.0 - uHurt * 0.4 * smoothstep(0.2, 0.6, r2 * 1.6);', '  t = mix(t, t * vec3(1.0, 0.36, 0.22) + vec3(0.05, 0.008, 0.0) * uHurt, max(uHurt, uLow * 0.55) * 0.75 * smoothstep(0.15, 0.55, r2 * 1.6));',
      '  t = mix(t, t * vec3(0.78, 0.95, 1.16) + vec3(0.01, 0.03, 0.06), uCharge * smoothstep(0.12, 0.6, r2 * 1.6));',
      '  t = pow(max(t, 0.0), vec3(1.0 / 2.2));', '  t = clamp((t - 0.5) * uCon + 0.5, 0.0, 1.0); t = mix(t, t * t * (3.0 - 2.0 * t), 0.15);', '  t *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, sqrt(r2) * 1.2));',
      '  float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.026 * (1.0 - luma(t)) + 0.008);', '  gl_FragColor = vec4(t * (1.0 - uFade), 1.0);', '}'].join('\n'), {
      tA: { value: null }, tB: { value: null }, uPx: { value: new T.Vector2() }, uAA: { value: 1 }, uSharp: { value: 0.25 }, uExp: { value: 1 }, uLift: { value: 1.3 }, uSat: { value: 1.1 }, uCool: { value: new T.Vector3() }, uWarm: { value: new T.Vector3(1, 1, 1) }, uCon: { value: 1.05 }, uVig: { value: 0.3 }, uBloom: { value: 0.12 },
      uFlash: { value: R.flash }, uHurt: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: new T.Vector3(0.5, 0.5, 0) }, uFade: { value: 0 }, uCharge: { value: 0 } });
    P.look = function (L) { var u = P.fin.uniforms; u.uExp.value = L.exp; u.uLift.value = L.lift; u.uSat.value = L.sat; u.uCool.value.fromArray(L.cool); u.uWarm.value.fromArray(L.warm); u.uCon.value = L.con; u.uVig.value = L.vig; u.uBloom.value = L.bloom; P.pre.uniforms.uGlow.value = 3.2 * L.glow / L.exp; };
    P.size = function (w, h) {
      P.hdr.setSize(w, h); P.dep.setSize(w, h); var bw = w, bh = h; for (var i = 0; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); P.bl[i].setSize(bw, bh); } P.w = w; P.h = h; P.fin.uniforms.uPx.value.set(1 / w, 1 / h);
      var css = (R.renderer.domElement.clientWidth || w) * (window.devicePixelRatio || 1); P.fin.uniforms.uSharp.value = 0.25 + (1 - Math.min(1, w / Math.max(1, css))) * 0.6;
    };
    P.blit = function (mat, target) { P.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(P.scene, P.cam); };
  }
  var _bs = new T.Vector2();
  // who is under the crosshair, as the eye sees it: a place, and how strongly the edge glows
  var _mk = new T.Vector3(); function marked(dt) { R.farU.value = SR.G.cine ? 0 : R.atmos && R.atmos.men || 0; var f = SR.Combat && SR.Combat.aim.foe, u = R.foeU.value, on = f && f.alive && f.a && f.c && !SR.G.cine; if (on) { R.camera.updateMatrixWorld(); _mk.copy(f.c).applyMatrix4(R.camera.matrixWorldInverse); u.x = _mk.x; u.y = _mk.y; u.z = _mk.z; } u.w = M.approach(u.w, on ? 1 : 0, 9, dt); }
  R.draw = function (dt) {
    var r = R.renderer, P = R.post, i; r.info.reset(); R.frame++; R.time += dt; R.flash.multiplyScalar(Math.exp(-dt * 9)); R.cloudU.uCloudT.value += dt; lightning(dt); marked(dt);
    if (!P) { r.setRenderTarget(null); r.render(R.scene, R.camera); }
    else {
      var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0); if (w !== P.w || h !== P.h) P.size(w, h);
      if (!r.properties.get(P.dep).__webglFramebuffer) r.initRenderTarget(P.dep); P.ready(r); r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera);
      P.pre.uniforms.tA.value = P.hdr.texture; P.pre.uniforms.uPx.value.set(1 / w, 1 / h); P.blit(P.pre, P.bl[0]);
      for (i = 1; i < LEVELS; i++) { P.down.uniforms.tA.value = P.bl[i - 1].texture; P.down.uniforms.uPx.value.set(1 / P.bl[i - 1].width, 1 / P.bl[i - 1].height); P.blit(P.down, P.bl[i]); }
      r.autoClear = false; for (i = LEVELS - 1; i > 0; i--) { P.up.uniforms.tA.value = P.bl[i].texture; P.up.uniforms.uPx.value.set(1 / P.bl[i].width, 1 / P.bl[i].height); P.blit(P.up, P.bl[i - 1]); } r.autoClear = true;
      var u = P.fin.uniforms; u.tA.value = P.hdr.texture; u.tB.value = P.bl[0].texture; u.uTime.value = (R.frame % 97) / 97; u.uHurt.value = R.hurt; u.uLow.value = R.low; u.uSpeed.value.z = R.speed * R.speedK * (SR.settings.shake ? 1 : 0.3); u.uCharge.value = R.charge; P.blit(P.fin, null);
    }
    swapBack(); if (r.info.programs.length !== nKept) keep(); R.stats.calls = r.info.render.calls; R.stats.tris = r.info.render.triangles;
  };
  // ------------------------------------------------------------------ before a chapter begins
  // Everything it can show is drawn once behind the loading screen: what is there, also hidden or out of sight, and one of each thing that comes later
  // (R.later). A shader built in the middle of a fight stops the picture for a tenth of a second or more on a school laptop, and the pictures of one
  // person are eight megabytes. The lamps stay as they will be: with one more or one less every shader is a different one. tests/hitch.js checks it.
  R.later = [];   // functions (level, add) that call add(object, free) for what the level makes as it goes; free is called once it has been drawn
  R.makes = {};   // the same by name, f(add). A level lists what it needs: makes: ['sheet', 'marigold' (or a template of its place), function (add) { ... }]
  R.warm = function (L) {
    [false, true].forEach(function (k) { if (!envs[+k]) mirror(env(k)).dispose(); });
    var r = R.renderer, S = R.scene, more = new T.Group(), free = [], undo = [], lit = new Set(); S.traverseVisible(function (o) { if (o.isLight) lit.add(o); });
    function set(o, k, v) { if (o[k] !== v) { undo.push(o, k, o[k]); o[k] = v; } }
    function add(o, end) { more.add(o); if (end) free.push(end); }
    R.later.forEach(function (f) { f(L, add); }); (L.makes || []).forEach(function (n) { var f = typeof n === 'function' ? n : R.makes[n], t = L.lv && L.lv.tpl; if (f) f(add); else if (t && t[n]) add(t[n]); else console.warn('nothing makes ' + n); }); S.add(more);
    S.traverse(function (o) { if (o.isLight) { if (!lit.has(o)) set(o, 'visible', false); else if (o.castShadow) o.shadow.needsUpdate = true; } else { set(o, 'visible', true); set(o, 'frustumCulled', false); } });
    function end() { for (var i = undo.length - 3; i >= 0; i -= 3) undo[i][undo[i + 1]] = undo[i + 2]; S.remove(more); while (more.children.length) more.remove(more.children[0]); free.forEach(function (f) { f(); }); }
    r.setRenderTarget(R.post ? R.post.hdr : null); var made = r.compileAsync(S, R.camera); r.setRenderTarget(null);   // (what a shader writes to is part of it)
    made = Promise.race([made, new Promise(function (ok) { setTimeout(ok, 25000); })]);   // (it can never answer if the card has given up: the game begins all the same)
    return made.then(function () { R.draw(0); keep(); end(); }, function (e) { console.warn(e); end(); });
  };
  // Three.js throws a shader away with the last thing that wears it: the first machine of every wave had to build the same one again. These stay
  // (those with a number for a name are written for one thing only and may go with it)
  var kept = new WeakSet(), nKept = 0; function keep() { var l = R.renderer.info.programs; nKept = l.length; l.forEach(function (p) { if (!kept.has(p) && !/^\d/.test(p.cacheKey)) { kept.add(p); p.usedTimes++; } }); }
})();
