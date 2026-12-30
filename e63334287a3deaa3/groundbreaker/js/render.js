/*
 * Rendering (GB.R): the renderer and its quality presets, sky, storm and haze, the looks (R.ATMOS) and the frame path:
 *
 *   scene -> one half-float (HDR) target, multisampled on High -> bloom (a Karis-averaged bright pass, five halvings) ->
 *   one final pass: edge smoothing, sharpen, the pull of speed at the edges, bloom, exposure, the ACES curve, the grade
 *
 * Made from Agent 00X's (blacktie/js/render.js). New here: a cloud ceiling that slides past as you fly, lightning that lights
 * the clouds from inside (R.strike), rain, a baked light volume for the mine (R.setVolume, lights every material that
 * calls R.light), and shadows drawn from each rig's simpler model.
 *
 * The page runs three.js r187 through the site's r128 layer: colour management off, so every authored colour goes through
 * GB.col() (sRGB -> linear). One place tone maps: the final pass, or on Low the renderer itself.
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M;
  var Q = GB.QUALITY = {
    // pr: pixel-ratio cap · shadow: map size · post: the HDR path · msaa · sea: wave detail · far: draw distance · lod: people's mid and far
    // distances · fx: how many particles · small: half-size textures · rain: drops · lights: moving point lights · coat: clear coat on the suits
    low:    { pr: 0.85, shadow: 0,    post: true, bloom: false, msaa: 0, sea: 0, far: 3200, lod: [7, 20],  fx: 0.45, small: true,  rain: 0, lights: 0, aniso: 2, coat: false, detail: 0, chunks: 90, crowd: 10 },
    medium: { pr: 1.25, shadow: 1024, post: true, bloom: true,  msaa: 2, sea: 1, far: 4200, lod: [11, 30], fx: 0.75, small: false, rain: 0, lights: 1, aniso: 6, coat: true,  detail: 1, chunks: 220, crowd: 22 },
    high:   { pr: 1.5,  shadow: 2048, post: true, bloom: true,  msaa: 4, sea: 2, far: 5200, lod: [15, 42], fx: 1,    small: false, rain: 0, lights: 2, aniso: 12, coat: true, detail: 2, chunks: 380, crowd: 34 }
  };
  var R = GB.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), atmos: null, frame: 0, time: 0, stats: { calls: 0, tris: 0 },
    flash: new T.Vector3(), hurt: 0, low: 0, speed: 0, charge: 0, wet: { value: 0 }, bolts: [], lodSwap: [] };

  R.pick = function () {
    var qm = /[?&]q=(low|medium|high)/.exec(location.search), name = qm ? qm[1] : GB.settings.quality;
    return Q[name] ? name : GB.touch ? 'low' : 'medium';
  };
  // How many dots to a point of the page. The table's numbers are for a computer's window; a phone's is so small that .85 of it is a picture 330 dots high, blown up
  // four times over. So there a number of dots is given and not a share: 620 000, still fewer than a small laptop draws. (../autores.js takes from it where it is too much)
  function dots() { var n = Math.max(1, window.innerWidth * window.innerHeight), k = GB.touch && R.qname === 'low' ? M.clamp(Math.sqrt(620000 / n), R.q.pr, 1.6) : R.q.pr; return Math.min(window.devicePixelRatio || 1, k); }
  R.init = function (canvas) {
    var name = R.qname = R.pick(); R.q = Q[name];
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: GB.test });
    r.debug.checkShaderErrors = GB.test;   // asking whether a shader is all right waits until it is built: only the tests want to know
    r.setPixelRatio(dots());
    R.aniso = Math.min(r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 4, R.q.aniso);
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
    r.shadowMap.enabled = R.q.shadow > 0; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false;
    R.scene = new T.Scene(); R.camera = new T.PerspectiveCamera(GB.TUNING.camFov, 1, 0.2, R.q.far); R.scene.add(R.camera);
    var sun = R.sun = new T.DirectionalLight(0xffffff, 2.4); sun.castShadow = R.q.shadow > 0;
    if (sun.castShadow) { sun.shadow.mapSize.set(R.q.shadow, R.q.shadow); R.shadowSpan(26); sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
    R.scene.add(sun); R.scene.add(sun.target);
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55); R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);
    patchFog(); if (R.q.shadow) patchShadowEdge();
    R.noise = noiseTex(R.q.small ? 256 : 512); buildVolume(); buildSky();
    r.toneMapping = T.NoToneMapping; buildPost();
    R.resize();
    var later = function () { R.resize(); setTimeout(R.resize, 150); setTimeout(R.resize, 500); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later); if (window.visualViewport) visualViewport.addEventListener('resize', later);
  };
  R.setQuality = function (name) { GB.settings.quality = name; GB.saveSettings(); if (R.pick() === R.qname) return; GB.Menu.keep(); location.reload(); };   // (needs a fresh page: it comes back to the save point)
  R.resize = function () {
    var w = window.innerWidth, h = window.innerHeight; if (w < 2 || h < 2 || w === R.vw && h === R.vh) return;   // (a window that is put away can have no size at all: 0 divided by 0 would end up in everything)
    var k = dots(); if (Math.abs((R.renderer.__want || k) - k) > .04) R.renderer.setPixelRatio(k);
    R.vw = w; R.vh = h; R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); GB.emit('resize', w, h);
  };

  // ------------------------------------------------------------------ one tiling noise picture used by clouds, sea, smoke and rock
  // R: soft billows (low octaves) · G: fine billows · B: cells (cracks, foam) · A: ridges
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

  // ------------------------------------------------------------------ haze that takes the colour of the sky behind it (all built-in materials)
  // R.fogU: [0] zenith, [1] horizon, [2] sun colour x haze, [3] direction to the sun, [4] (lightning, 1 / scale height, base height)
  function patchFog() {
    var SC = T.ShaderChunk; R.fogU = { value: new Float32Array(15) };
    SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogDir = mvPosition.xyz * mat3( viewMatrix );\n#endif';
    SC.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n\tuniform vec3 uSkyFog[5];\n\tuniform float fogDensity;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_fragment = ['#ifdef USE_FOG', '\tvec3 fDir = normalize( vFogDir );', '\tfloat fDy = vFogDir.y * uSkyFog[4].y;', '\tfloat fK = abs( fDy ) > 0.002 ? ( 1.0 - exp( - fDy ) ) / fDy : 1.0;',
      '\tfloat fTau = fogDensity * length( vFogDir ) * min( 1.6, exp( ( uSkyFog[4].z - cameraPosition.y ) * uSkyFog[4].y ) ) * fK;', '\tfloat fogFactor = 1.0 - exp( - fTau );',
      '\tvec3 fCol = mix( uSkyFog[0], uSkyFog[1], pow( 1.0 - clamp( fDir.y, 0.0, 1.0 ), 4.0 ) );', '\tfCol += uSkyFog[2] * ( pow( max( dot( fDir, uSkyFog[3] ), 0.0 ), 6.0 ) * 0.28 ) + vec3( 0.55, 0.62, 0.8 ) * uSkyFog[4].x;',
      '\t#if defined( TONE_MAPPING )', '\t\tfCol = toneMapping( fCol );', '\t#endif', '\tfCol = linearToOutputTexel( vec4( fCol, 1.0 ) ).rgb;', '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fCol, fogFactor );', '#endif'].join('\n');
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
  R.setVolume = function (v) {
    R.volData = v || null;
    var U = R.vol; if (U.tVolA.value !== R._vol0[0]) { U.tVolA.value.dispose(); U.tVolB.value.dispose(); }
    if (!v) { U.tVolA.value = R._vol0[0]; U.tVolB.value = R._vol0[1]; U.uVolO.value.w = 0; return; }
    [['tVolA', v.a], ['tVolB', v.b]].forEach(function (p) { var t = new T.Data3DTexture(p[1], v.nx, v.ny, v.nz); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U[p[0]].value = t; });
    U.uVolO.value.set(v.x, v.y, v.z, 1); U.uVolS.value.set(1 / (v.nx * v.cell), 1 / (v.ny * v.cell), 1 / (v.nz * v.cell));
  };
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

  // ------------------------------------------------------------------ the sky: a gradient, a break of light at the horizon, a ceiling of cloud
  R.SKY_GLSL = ['uniform vec3 uSunDir; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunCol; uniform vec3 uGround; uniform float uHaze; uniform vec4 uBolt;',
    'vec3 skyBase(vec3 d){', '  float h = pow(1.0 - clamp(d.y, 0.0, 1.0), 4.0);', '  vec3 c = mix(uZenith, uHorizon, h);', '  float sd = max(dot(d, uSunDir), 0.0);',
    '  c += uSunCol * (pow(sd, 6.0) * 0.28 * uHaze + pow(sd, 64.0) * 0.6);', '  c += vec3(0.55, 0.62, 0.8) * uBolt.w * (0.12 + 0.5 * pow(max(dot(d, uBolt.xyz), 0.0), 8.0));', '  return c;', '}',
    'vec3 skyDisc(vec3 d){ return uSunCol * smoothstep(0.9993, 0.99965, max(dot(d, uSunDir), 0.0)) * 14.0; }',
    'vec3 skyCol(vec3 d){ return mix(skyBase(d) + skyDisc(d), uGround, smoothstep(-0.02, -0.3, d.y)); }'].join('\n');
  // the ceiling hangs at a real height (uCeil.x), so it slides past overhead when you fly under it, and swirls round the Eye
  var CLOUD_GLSL = ['uniform sampler2D tNoise; uniform float uCloudT; uniform vec4 uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform float uDisc; uniform vec4 uCeil; uniform vec4 uEye;',
    'vec4 skyClouds(vec3 d){', '  if (d.y <= 0.004 || uCloud.w <= 0.0) return vec4(0.0);', '  float up = max(uCeil.x - cameraPosition.y, 60.0); vec2 p = cameraPosition.xz + d.xz * (up / (d.y + 0.045));',
    '  vec2 e = p - uEye.xy; float er = length(e), hole = 1.0;', '  if (uEye.w > 0.0) { float a = uEye.w * 900.0 / (er + 260.0) + uCloudT * 0.02 * uEye.w; float cs = cos(a), sn = sin(a); p = uEye.xy + mat2(cs, -sn, sn, cs) * e; hole = smoothstep(uEye.z * 0.55, uEye.z * 1.15, er); }',
    '  vec2 uv = p * uCloud.z * 0.00055, w = vec2(uCloudT * 0.0011, uCloudT * 0.0004);',
    '  vec4 n1 = texture2D(tNoise, uv * 0.5 + w); vec4 n2 = texture2D(tNoise, uv * 1.7 - w * 1.6 + n1.r * 0.13); vec4 n3 = texture2D(tNoise, uv * 5.3 + w * 3.0);',
    '  float base = n1.r * 0.62 + n2.r * 0.30 + n3.g * 0.13; float m = smoothstep(uCloud.x, uCloud.x + uCloud.y, base) * hole; if (m <= 0.001) return vec4(0.0);',
    '  vec2 sdir = normalize(uSunDir.xz + vec2(1e-4)); float s1 = texture2D(tNoise, uv * 0.5 + w + sdir * 0.035).r * 0.62 + texture2D(tNoise, uv * 1.7 - w * 1.6 + n1.r * 0.13 + sdir * 0.06).r * 0.30;',
    '  float shade = clamp((n1.r * 0.62 + n2.r * 0.30 - s1) * 3.6 + 0.42 + (n3.g - 0.5) * 0.24, 0.0, 1.0); float sd = max(dot(d, uSunDir), 0.0), thick = smoothstep(0.2, 0.95, base);',
    '  vec3 cc = mix(uCloudDark, uCloudLit, shade * (0.35 + 0.65 * (1.0 - thick * 0.7))); cc += uSunCol * pow(sd, 10.0) * 0.8 * (1.0 - thick * 0.7);',
    // lightning lights the cloud from inside: brightest near the strike, showing the folds
    '  float lb = pow(max(dot(d, uBolt.xyz), 0.0), 14.0); cc += vec3(0.62, 0.72, 1.0) * uBolt.w * (0.10 + 2.6 * lb) * (0.35 + 1.3 * n2.r * n1.r);',
    '  float hz = pow(1.0 - clamp(d.y, 0.0, 1.0), 9.0); return vec4(cc, m * uCloud.w * (1.0 - hz * uCeil.y)); }'].join('\n');
  function buildSky() {
    R.skyU = { uSunDir: { value: R.sunDir.clone() }, uZenith: { value: new T.Color() }, uHorizon: { value: new T.Color() }, uSunCol: { value: new T.Color() }, uGround: { value: new T.Color() }, uHaze: { value: 1 }, uBolt: { value: new T.Vector4(0, 1, 0, 0) } };
    R.cloudU = { tNoise: { value: R.noise }, uCloudT: { value: 0 }, uCloud: { value: new T.Vector4(0.5, 0.3, 1, 1) }, uCloudLit: { value: new T.Color() }, uCloudDark: { value: new T.Color() }, uDisc: { value: 1 }, uCeil: { value: new T.Vector4(560, 0.9, 0, 0) }, uEye: { value: new T.Vector4(0, 0, 500, 0) } };
    var mat = new T.ShaderMaterial({
      uniforms: Object.assign({}, R.skyU, R.cloudU), side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }',
      fragmentShader: R.SKY_GLSL + '\n' + CLOUD_GLSL + '\nvarying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec4 cl = skyClouds(d);\n vec3 c = mix(skyBase(d), cl.rgb, cl.a) + skyDisc(d) * uDisc * (1.0 - cl.a);\n c = mix(c, uGround, smoothstep(-0.02, -0.3, d.y));\n gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    R.sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat); R.sky.scale.setScalar(1000); R.sky.frustumCulled = false; R.sky.renderOrder = 6;   // drawn after everything solid, at the very back, so only the sky that shows is worked out
    R.scene.add(R.sky);
  }

  // ------------------------------------------------------------------ the looks (sRGB colours)
  // sun: toward it · sunI, hemiI · fogD haze per metre at sea level, fogH the height it thins over · cloud: cov (lower: more), soft, scale, k,
  // lit, dark (HDR) · ceil: height of the cloud, how much the horizon breaks through · rain 0..1 · wet 0..1 · sea: swell (m), deep, shallow, foam ·
  // look: exp exposure, lift, sat, cool (shadows), warm (highlights), con, vig, bloom, glow (how bright a thing must be to bloom)
  var DAYL = { exp: 1, sat: 1.06, vig: 0.12, bloom: 0.16, glow: 1.5, paper: [1.0, 0.985, 0.955], ink: '#1d1430', line: 1 };
  function look(o) { return Object.assign({}, DAYL, o || {}); }
  R.ATMOS = {
    // late morning, late summer: hard clean sun, violet shade
    day: { sun: [0.52, 0.72, 0.46], sunCol: '#fff2d8', sunI: 3, zenith: '#2f86d8', horizon: '#cfeef4', ground: '#8fb4c4', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.5, fog: '#cfe8ee', fogD: 0.00030, fogH: 500, haze: 0.5, lit: [1.06, 1.02, 0.94], shade: [0.43, 0.44, 0.72],
      cloud: { cov: 0.56, soft: 0.05, scale: 0.75, k: 1, lit: [1.05, 1.03, 1.0], dark: [0.62, 0.70, 0.90] }, ceil: [760, 0.6], sea: { swell: 0.4, deep: '#136c96', shallow: '#3fc0bd' }, look: look() },
    // the end of the day it all goes wrong: peach sky, long plum shadows
    gold: { sun: [-0.78, 0.36, 0.42], sunCol: '#ffd29a', sunI: 3, zenith: '#5a6fc0', horizon: '#ffd3a0', ground: '#b08a86', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.5, fog: '#f6cfa8', fogD: 0.00042, fogH: 420, haze: 0.9, lit: [1.14, 0.98, 0.78], shade: [0.46, 0.36, 0.62],
      cloud: { cov: 0.52, soft: 0.06, scale: 0.8, k: 1, lit: [1.25, 0.98, 0.78], dark: [0.72, 0.48, 0.66] }, ceil: [820, 0.6], sea: { swell: 0.4, deep: '#3a5a86', shallow: '#e09a7c' }, look: look({ sat: 1.08 }) },
    // smoke over the harbour district
    ash: { sun: [0.35, 0.62, -0.6], sunCol: '#ffe0b8', sunI: 2.6, zenith: '#7f93a8', horizon: '#e8d8c0', ground: '#8c8a88', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.5, fog: '#d8ccbc', fogD: 0.0011, fogH: 260, haze: 0.7, lit: [1.04, 0.97, 0.87], shade: [0.42, 0.39, 0.55],
      cloud: { cov: 0.42, soft: 0.08, scale: 0.9, k: 1, lit: [0.98, 0.93, 0.86], dark: [0.55, 0.55, 0.64] }, ceil: [620, 0.6], sea: { swell: 0.5, deep: '#2f6680', shallow: '#6fb0ae' }, look: look() },
    // the day the Tally comes: the sun is still out; something is in front of it
    tally: { sun: [0.2, 0.55, -0.82], sunCol: '#fff6e4', sunI: 2.8, zenith: '#3d5f92', horizon: '#f0e4c8', ground: '#7c8a98', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.5, fog: '#dfe0d6', fogD: 0.00045, fogH: 420, haze: 0.8, lit: [1.06, 1.02, 0.95], shade: [0.34, 0.35, 0.60],
      cloud: { cov: 0.48, soft: 0.05, scale: 0.7, k: 1, lit: [1.05, 1.02, 0.96], dark: [0.50, 0.54, 0.74] }, ceil: [900, 0.6], sea: { swell: 0.8, deep: '#1b5278', shallow: '#4fa7ac' }, look: look() },
    // the top of the sky
    edge: { sun: [0.6, 0.35, 0.5], sunCol: '#ffffff', sunI: 3, zenith: '#070a22', horizon: '#5aa8ea', ground: '#8fd0ee', hemiSky: '#9db4d2', hemiGround: '#6d6a5a', hemiI: 0.5, fog: '#8cc8ee', fogD: 0.00005, fogH: 900, haze: 0.3, lit: [1.1, 1.08, 1.04], shade: [0.26, 0.30, 0.58],
      cloud: { cov: 0.9, soft: 0.05, scale: 1, k: 0, lit: [1, 1, 1], dark: [0.6, 0.6, 0.8] }, ceil: [900, 0.6], sea: { swell: 0.2, deep: '#2f7fb6', shallow: '#8fd0ee' }, look: look() }
  };
  R.setAtmos = function (name, over) {
    var a = Object.assign({}, R.ATMOS[name] || R.ATMOS.day, over); R.atmos = a; R.atmosName = name;
    R.sunDir.set(a.sun[0], a.sun[1], a.sun[2]).normalize();
    var u = R.skyU; u.uSunDir.value.copy(R.sunDir); u.uZenith.value.copy(GB.col(a.zenith)); u.uHorizon.value.copy(GB.col(a.horizon)); u.uSunCol.value.copy(GB.col(a.sunCol)); if (a.inside) u.uSunCol.value.setScalar(0); u.uGround.value.copy(GB.col(a.ground)); u.uHaze.value = a.haze;
    var cu = R.cloudU, cl = a.cloud; cu.uCloud.value.set(cl.cov, cl.soft, cl.scale, cl.k); cu.uCloudLit.value.fromArray(cl.lit); cu.uCloudDark.value.fromArray(cl.dark); cu.uCeil.value.set(a.ceil[0], a.ceil[1], 0, 0);
    R.sun.color.copy(GB.col(a.sunCol)); R.sun.intensity = R.sunI = a.sunI; R.sun.visible = a.sunI > 0; R.hemi.color.copy(GB.col(a.hemiSky)); R.hemi.groundColor.copy(GB.col(a.hemiGround)); R.hemi.intensity = R.hemiI = a.hemiI;
    R.fog.color.copy(GB.col(a.fog)); R.fog.density = a.fogD;
    var ik = GB.Ink.uni, mc = Math.max(R.sun.color.r, R.sun.color.g, R.sun.color.b); ik.uSunK.value = 1 / Math.max(.01, a.sunI * mc * Math.PI) * (R.q.shadow ? 1 : 1); ik.uLit.value.setRGB(a.lit[0], a.lit[1], a.lit[2]); ik.uShade.value.setRGB(a.shade[0], a.shade[1], a.shade[2]);
    var f = R.fogU.value, z = u.uZenith.value, hz = u.uHorizon.value, sc = u.uSunCol.value;
    f[0] = z.r; f[1] = z.g; f[2] = z.b; f[3] = hz.r; f[4] = hz.g; f[5] = hz.b; f[6] = sc.r * a.haze; f[7] = sc.g * a.haze; f[8] = sc.b * a.haze; f[9] = R.sunDir.x; f[10] = R.sunDir.y; f[11] = R.sunDir.z; f[12] = 0; f[13] = 1 / a.fogH; f[14] = 0; GB.FX && GB.FX.fogD && (GB.FX.fogD.value = a.fogD);
    R.renderer.toneMappingExposure = a.look.exp * 0.86; if (R.post) R.post.look(a.look); 
    GB.emit('atmos', a);
  };
  // ------------------------------------------------------------------ lightning: the whole sky flickers, brightest where it struck
  // dir: world direction from the camera (or null for anywhere) · k: strength. The flicker is a real stroke's: a leader, the
  // return stroke, two or three weaker ones after it. With flashes turned down in Settings it only glows
  R.strike = function (dir, k) {
    k = (k || 1) * (GB.settings.flashes ? 1 : 0.22); var d = dir ? dir.clone().normalize() : new T.Vector3(M.rnd(-1, 1), M.rnd(0.15, 0.5), M.rnd(-1, 1)).normalize(); if (d.y < 0.08) { d.y = 0.08; d.normalize(); }
    R.bolts.push({ t: 0, d: d, k: k, s: [0, 0.05, 0.13 + Math.random() * 0.05, 0.24 + Math.random() * 0.1], a: [0.35, 1, 0.55, 0.3 * Math.random() + 0.15] });
  };
  function lightning(dt) {
    var b = R.skyU.uBolt.value, w = 0;
    for (var i = R.bolts.length - 1; i >= 0; i--) { var l = R.bolts[i]; l.t += dt; var v = 0; for (var j = 0; j < 4; j++) { var q = l.t - l.s[j]; if (q >= 0) v += l.a[j] * Math.exp(-q * (GB.settings.flashes ? 13 : 5)); } v *= l.k; if (v > w) { w = v; b.x = l.d.x; b.y = l.d.y; b.z = l.d.z; } if (l.t > 0.9) R.bolts.splice(i, 1); }
    b.w = w; R.fogU.value[12] = w * 0.55; if (R.atmos) { R.hemi.intensity = R.hemiI + w * 1.5; }
    R.boltK = w;
  }

  // ------------------------------------------------------------------ the sun's shadow: a square that follows, snapped to its own texels
  var _ax = new T.Vector3(), _ay = new T.Vector3(), span = 26;
  R.shadowSpan = function (s) { if (!R.sun.castShadow || (R.sun.shadow.camera.right === s)) return; span = s; var c = R.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); R.sun.shadow.normalBias = 0.02 + s * 0.0016; };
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
    P.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: true, samples: R.q.msaa }); P.hdr.depthTexture = new T.DepthTexture(4, 4, T.FloatType); P.bl = []; for (i = 0; i < LEVELS; i++) P.bl.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
    P.pre = pass(['uniform sampler2D tA; uniform vec2 uPx; uniform float uGlow;', 'vec3 s(vec2 o){ return min(max(vec3(0.0), texture2D(tA, vUv + o * uPx).rgb), vec3(60.0)); }', 'float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }',
      'void main(){ vec3 a = s(vec2(-1.0, -1.0)), b = s(vec2(1.0, -1.0)), c = s(vec2(-1.0, 1.0)), d = s(vec2(1.0, 1.0));', '  float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d); vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);',
      '  float l = max(col.r, max(col.g, col.b)); gl_FragColor = vec4(col * smoothstep(uGlow * 0.55, uGlow * 1.6, l), 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() }, uGlow: { value: 1.5 } });
    P.down = pass(['uniform sampler2D tA; uniform vec2 uPx;', 'void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0;', '  c += texture2D(tA, vUv + vec2(-1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(-1.0, 1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 1.0) * uPx).rgb;', '  gl_FragColor = vec4(c / 8.0, 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } });
    P.up = pass(['uniform sampler2D tA; uniform vec2 uPx;', 'void main(){ vec3 c = texture2D(tA, vUv + vec2(-1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, 1.0) * uPx).rgb;', '  gl_FragColor = vec4((c * 0.125 + texture2D(tA, vUv).rgb * 0.5) * 0.85, 1.0); }'].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } }, true);
    // the last pass: ink from depth, the pull of speed, bloom, a gentle shoulder instead of a film curve (flat colour must stay the colour it was mixed)
    // one over the distance is a straight line across any flat face, so wherever it bends there is an edge or a crease: that is where the pen goes
    P.fin = pass([
      'uniform sampler2D tA; uniform sampler2D tB; uniform highp sampler2D tD; uniform vec2 uPx; uniform float uAA; uniform float uExp; uniform float uSat; uniform float uVig; uniform float uBloom; uniform vec3 uPaper; uniform vec3 uInk; uniform vec4 uLine;',
      'uniform vec3 uFlash; uniform float uHurt; uniform float uLow; uniform float uTime; uniform vec3 uSpeed; uniform vec4 uBurst; uniform float uFade; uniform float uCharge; uniform float uBeat; uniform vec2 uNF; uniform float uAsp; uniform float uInked;',
      'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }', 'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
      'float iz(vec2 uv){ float d = texture2D(tD, uv).r; return (uNF.y - d * (uNF.y - uNF.x)) / (uNF.x * uNF.y); }',
      'float inkAt(vec2 uv){ float c = iz(uv), far = 1.0 / max(c, 1e-6); if (far > uLine.y) { vec2 o = uPx * uLine.x; float m = max(max(iz(uv + vec2(o.x, 0.0)), iz(uv - vec2(o.x, 0.0))), max(iz(uv + vec2(0.0, o.y)), iz(uv - vec2(0.0, o.y)))); return 0.0; }',
      '  float w = uLine.x * mix(1.25, 0.62, smoothstep(6.0, 160.0, far)); vec2 o = uPx * w; float l = iz(uv - vec2(o.x, 0.0)), r = iz(uv + vec2(o.x, 0.0)), u = iz(uv + vec2(0.0, o.y)), d = iz(uv - vec2(0.0, o.y));',
      '  float ex = (2.0 * c - l - r) / c, ey = (2.0 * c - u - d) / c, e = max(ex, ey) + 0.55 * max(0.0, -min(ex, ey)) * step(far, 40.0); float t = mix(0.018, 0.075, smoothstep(5.0, 260.0, far));',
      '  return smoothstep(t, t * 2.4, e) * (1.0 - smoothstep(uLine.y * 0.35, uLine.y, far)); }',
      'vec3 scene(vec2 uv){', '  vec3 raw = texture2D(tA, uv).rgb; if (uAA < 0.5) return raw;', '  vec3 nw = texture2D(tA, uv - uPx).rgb, ne = texture2D(tA, uv + vec2(uPx.x, -uPx.y)).rgb, sw = texture2D(tA, uv + vec2(-uPx.x, uPx.y)).rgb, se = texture2D(tA, uv + uPx).rgb;',
      '  float lM = luma(raw), a = luma(nw), b = luma(ne), c = luma(sw), d = luma(se), lo = min(lM, min(min(a, b), min(c, d))), hi = max(lM, max(max(a, b), max(c, d))); if (hi - lo < max(0.03, hi * 0.12)) return raw;',
      '  vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0) * uPx;',
      '  vec3 x = 0.5 * (texture2D(tA, uv - dir / 6.0).rgb + texture2D(tA, uv + dir / 6.0).rgb), y = x * 0.5 + 0.25 * (texture2D(tA, uv - dir * 0.5).rgb + texture2D(tA, uv + dir * 0.5).rgb); float lB = luma(y); return (lB < lo || lB > hi) ? x : y; }',
      'void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d); vec3 c = scene(vUv); float ink = inkAt(vUv);',
      '  float sk = uSpeed.z * smoothstep(0.03, 0.42, r2 * 1.5);', '  if (sk > 0.004) { vec2 sv = (vUv - uSpeed.xy) * sk; vec3 acc = c; for (int i = 1; i < 6; i++) acc += texture2D(tA, vUv - sv * (float(i) + hash(vUv + uTime) - 0.5) * 0.02).rgb; c = acc / 6.0; ink *= 1.0 - sk * 0.7; }',
      '  c = mix(c, uInk, ink * uLine.z); c += texture2D(tB, vUv).rgb * uBloom + uFlash; c *= uExp;',
      '  if (uInked > 0.5) c = mix(vec3(0.02, 0.012, 0.03), vec3(1.42, 1.28, 0.98), smoothstep(0.30, 0.34, luma(c)));',
      // at full speed the edges of the page are scratched with white strokes that run from where you are going
      // where a blow lands: a drawn burst of long uneven spikes, hollow in the middle so you still see the two of them
      '  if (uBurst.z > 0.01) { vec2 q = vUv - uBurst.xy; q.x *= uAsp; float r = length(q), a = atan(q.y, q.x) / 6.28318 * 15.0, id = floor(a), da = (fract(a) - 0.5) / 15.0 * 6.28318, h = hash(vec2(mod(id + 15.0, 15.0), uBurst.w)), len = uBurst.z * (0.075 + 0.20 * h * h), in0 = uBurst.z * 0.034, t = (r - in0) / (len - in0), w0 = uBurst.z * 0.0125 * (0.6 + h); float d = abs(r * sin(da + (h - 0.5) * 0.12)) - w0 * (1.0 - t); if (t > 0.0 && t < 1.12) c = d < 0.0 ? vec3(1.6, 1.42, 1.08) : d < uBurst.z * 0.0045 ? vec3(0.02, 0.012, 0.03) : c; }',
      '  if (uSpeed.z > 0.35) { vec2 q = vUv - uSpeed.xy; q.x *= uAsp; float an = atan(q.y, q.x) * 46.0, cell = floor(an), h = hash(vec2(cell, floor(uTime * 24.0))); float rr = length(q); float sl = step(0.86, h) * smoothstep(0.5, 0.1, abs(fract(an) - 0.5)) * smoothstep(0.34 + h * 0.2, 0.95, rr); c = mix(c, vec3(1.0), sl * smoothstep(0.35, 0.9, uSpeed.z) * 0.55); }',
      '  float m = max(c.r, max(c.g, c.b)); if (m > 0.8) c *= (0.8 + 0.2 * (1.0 - exp(-(m - 0.8) * 3.0))) / m; c = mix(vec3(luma(c)), c, uSat); c *= uPaper;',
      '  c = mix(c, vec3(luma(c)) * vec3(1.0, 0.93, 0.9), uLow * 0.62); c = mix(c, vec3(0.62, 0.05, 0.05), max(uHurt * 0.75, uLow * (0.35 + 0.2 * uBeat)) * smoothstep(0.12, 0.62, r2 * 1.6));',
      '  c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c *= 1.0 - uVig * smoothstep(0.25, 0.95, sqrt(r2) * 1.2); gl_FragColor = vec4(c * (1.0 - uFade), 1.0); }'].join('\n'), {
      tA: { value: null }, tB: { value: null }, tD: { value: P.hdr.depthTexture }, uPx: { value: new T.Vector2() }, uAA: { value: 1 }, uExp: { value: 1 }, uSat: { value: 1 }, uVig: { value: .1 }, uBloom: { value: 0 }, uPaper: { value: new T.Vector3(1, 1, 1) }, uInk: { value: new T.Color(0, 0, 0) }, uLine: { value: new T.Vector4(1.2, 900, 1, 0) },
      uFlash: { value: R.flash }, uHurt: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: new T.Vector3(0.5, 0.5, 0) }, uBurst: { value: R.burst = new T.Vector4(0.5, 0.5, 0, 1) }, uFade: { value: 0 }, uCharge: { value: 0 }, uBeat: { value: 0 }, uNF: { value: new T.Vector2(.2, 3000) }, uAsp: { value: 1.6 }, uInked: R.inked = { value: 0 } });
    P.look = function (L) { var u = P.fin.uniforms; u.uExp.value = L.exp; u.uSat.value = L.sat; u.uVig.value = L.vig; u.uBloom.value = R.q.bloom ? L.bloom : 0; u.uPaper.value.fromArray(L.paper); u.uInk.value.copy(GB.col(L.ink)); u.uLine.value.z = L.line; P.pre.uniforms.uGlow.value = L.glow; };
    P.size = function (w, h) {
      P.hdr.setSize(w, h); var bw = w, bh = h; for (var i = 0; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); P.bl[i].setSize(bw, bh); } P.w = w; P.h = h; P.fin.uniforms.uPx.value.set(1 / w, 1 / h);
      P.fin.uniforms.uLine.value.x = Math.max(1, Math.min(2.2, h / 760)); P.fin.uniforms.uAsp.value = w / h;
    };
    P.blit = function (mat, target) { P.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(P.scene, P.cam); };
  }
  var _bs = new T.Vector2();
  R.draw = function (dt) {
    if (R.lost) return; var r = R.renderer, P = R.post, i; r.info.reset(); R.frame++; R.time += dt; R.flash.multiplyScalar(Math.exp(-dt * 9)); R.cloudU.uCloudT.value += dt; lightning(dt);
    // far rigs and people cast the shadow of their simpler model: R.lodSwap holds functions(before) that swap and swap back
    var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0); if (w !== P.w || h !== P.h) P.size(w, h);
    r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera); R.stats.scene = r.info.render.calls;
    if (R.q.bloom) {
      P.pre.uniforms.tA.value = P.hdr.texture; P.pre.uniforms.uPx.value.set(1 / w, 1 / h); P.blit(P.pre, P.bl[0]);
      for (i = 1; i < LEVELS; i++) { P.down.uniforms.tA.value = P.bl[i - 1].texture; P.down.uniforms.uPx.value.set(1 / P.bl[i - 1].width, 1 / P.bl[i - 1].height); P.blit(P.down, P.bl[i]); }
      r.autoClear = false; for (i = LEVELS - 1; i > 0; i--) { P.up.uniforms.tA.value = P.bl[i].texture; P.up.uniforms.uPx.value.set(1 / P.bl[i].width, 1 / P.bl[i].height); P.blit(P.up, P.bl[i - 1]); } r.autoClear = true;
    }
    var u = P.fin.uniforms; u.tA.value = P.hdr.texture; u.tB.value = P.bl[0].texture; u.uTime.value = (R.time * 1) % 97; u.uHurt.value = R.hurt; u.uLow.value = R.low; u.uBeat.value = Math.pow(Math.max(0, Math.sin(R.time * 7)), 4); u.uSpeed.value.z = GB.settings.shake ? R.speed : R.speed * 0.3; u.uNF.value.set(R.camera.near, R.camera.far); P.blit(P.fin, null);
    R.stats.calls = r.info.render.calls; R.stats.tris = r.info.render.triangles;
  };
  // one frame with every hidden thing shown, so shaders compile behind the loading screen and not mid-fight. What a chapter only makes
  // later (a foe, a sign, a ring) has a tiny one of its own in R.early. The scene is drawn into P.hdr, so it must be compiled for P.hdr:
  // compiled for the screen, every shader was made twice, and the buildings' own not until the first one stood in view
  R.early = []; var early = null;
  R.warm = function () {
    var hidden = [], r = R.renderer; if (!early) { early = new T.Group(); R.early.forEach(function (f) { var o = f(); o.frustumCulled = false; if (R.sun.castShadow) o.castShadow = true; early.add(o); }); } early.position.copy(R.camera.position); early.scale.setScalar(1e-4); R.scene.add(early);
    R.scene.traverse(function (o) { if (!o.visible && !o.userData.noWarm) { hidden.push(o); o.visible = true; } });
    try { r.setRenderTarget(R.post.hdr); r.compile(R.scene, R.camera); R.draw(0); } catch (e) { console.warn(e); } r.setRenderTarget(null); hidden.forEach(function (o) { o.visible = false; }); R.scene.remove(early);
  };
})();
