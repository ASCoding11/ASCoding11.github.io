/*
 * Rendering (TW.R): the renderer and its quality presets, sky, storm and haze, the looks (R.ATMOS) and the frame path:
 *
 *   scene -> one half-float (HDR) target, multisampled on High -> bloom (a Karis-averaged bright pass, five halvings) ->
 *   one final pass: edge smoothing, sharpen, the pull of speed at the edges, bloom, exposure, the ACES curve, the grade
 *
 * Began as Stormrig's (and before that Agent 00X's). Ours: the looks, hour by hour through the five chapters.
 *
 * The page runs three.js r187 through the site's r128 layer: colour management off, so every authored colour goes through
 * TW.col() (sRGB -> linear). One place tone maps: the final pass, or on Low the renderer itself.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M;
  var Q = TW.QUALITY = {
    // pr: pixel-ratio cap · shadow: map size · post: the HDR path · msaa · sea: wave detail · far: draw distance · lod: people's mid and far · half: shadows every other frame · faces: how many of them at full detail at once
    // distances · fx: how many particles · small: half-size textures · rain: drops · lights: moving point lights · coat: clear coat on the suits
    low:    { pr: 0.85, shadow: 0,    post: false, msaa: 0, sea: 0, far: 2600, lod: [5.5, 14],  fx: 0.45, faces: 2, small: true,  rain: 700,  lights: 2, aniso: 2, coat: false, detail: 0 },
    medium: { pr: 1.25, shadow: 1024, post: true,  msaa: 2, sea: 1, far: 3600, lod: [7.5, 17], fx: 0.75, half: true, faces: 3, small: false, rain: 1800, lights: 3, aniso: 6, coat: true,  detail: 1 },
    high:   { pr: 1.5,  shadow: 2048, post: true,  msaa: 4, sea: 2, far: 4600, lod: [15, 42], fx: 1,    faces: 6, small: false, rain: 3200, lights: 4, aniso: 12, coat: true, detail: 2 }
  };
  var R = TW.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), atmos: null, frame: 0, time: 0, stats: { calls: 0, tris: 0 },
    flash: new T.Vector3(), hurt: 0, low: 0, speed: 0, charge: 0, wet: { value: 0 }, bolts: [], lodSwap: [] };

  R.pick = function () {
    var qm = /[?&]q=(low|medium|high)/.exec(location.search), name = qm ? qm[1] : TW.settings.quality;
    return Q[name] ? name : TW.touch ? 'low' : 'medium';
  };
  R.init = function (canvas) {
    var name = R.qname = R.pick(); R.q = Q[name];
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: name === 'low' && !TW.touch, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: TW.test });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, R.q.pr));
    R.aniso = Math.min(r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 4, R.q.aniso);
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
    r.shadowMap.enabled = R.q.shadow > 0; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; var smr = r.shadowMap.render; r.shadowMap.render = function (a, b, c) { if (R.q.half && (R.frame & 1)) return; var n0 = r.info.render.triangles; /* Medium draws the shadows every other frame */ if (TW.Chars) TW.Chars.shadowSwap(true); try { smr.call(r.shadowMap, a, b, c); } finally { if (TW.Chars) TW.Chars.shadowSwap(false); } R.stats.shade = r.info.render.triangles - n0; };
    R.scene = new T.Scene(); R.camera = new T.PerspectiveCamera(TW.TUNING.camFov, 1, 0.12, R.q.far); R.scene.add(R.camera);
    var sun = R.sun = new T.DirectionalLight(0xffffff, 2.4); sun.castShadow = R.q.shadow > 0;
    if (sun.castShadow) { sun.shadow.mapSize.set(R.q.shadow, R.q.shadow); R.shadowSpan(26); sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
    R.scene.add(sun); R.scene.add(sun.target);
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55); R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);
    patchFog(); if (R.q.shadow) patchShadowEdge();
    R.noise = noiseTex(R.q.small ? 256 : 512); buildVolume(); buildSky();
    R.pmrem = new T.PMREMGenerator(r);
    if (R.q.post) buildPost(); else lowToneMapping();
    R.resize();
    var later = function () { R.resize(); setTimeout(R.resize, 150); setTimeout(R.resize, 500); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later); if (window.visualViewport) visualViewport.addEventListener('resize', later);
  };
  R.setQuality = function (name) { TW.settings.quality = name; TW.saveSettings(); location.reload(); };
  R.resize = function () {
    var w = window.innerWidth, h = window.innerHeight; if (w === R.vw && h === R.vh) return;
    R.vw = w; R.vh = h; R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); TW.emit('resize', w, h);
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

  // Low draws straight to the canvas: the final pass's curve and an average grade as three's custom tone mapping
  function lowToneMapping() {
    var tm = ['vec3 CustomToneMapping( vec3 color ) {', '\tvec3 x = color * toneMappingExposure;', '\tfloat l0 = dot( x, vec3( 0.2126, 0.7152, 0.0722 ) );', '\tx *= mix( 1.25, 1.0, smoothstep( 0.012, 0.09, l0 ) );',
      '\tvec3 c = clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );', '\tfloat l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );', '\tc = mix( vec3( l ), c, 1.1 );',
      '\tc += vec3( -0.012, 0.004, 0.024 ) * ( 1.0 - smoothstep( 0.0, 0.35, l ) ) * smoothstep( 0.0, 0.03, l );', '\tc *= mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.92 ), smoothstep( 0.45, 1.0, l ) );', '\treturn clamp( c, 0.0, 1.0 );', '}'].join('\n');
    var tp = T.ShaderChunk.tonemapping_pars_fragment, ti = tp.indexOf('vec3 CustomToneMapping'), te = ti >= 0 ? tp.indexOf('}', ti) : -1;
    if (te > 0) { T.ShaderChunk.tonemapping_pars_fragment = tp.slice(0, ti) + tm + tp.slice(te + 1); R.renderer.toneMapping = T.CustomToneMapping; }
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
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.99999; }',
      fragmentShader: R.SKY_GLSL + '\n' + CLOUD_GLSL + '\nvarying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec4 cl = skyClouds(d);\n vec3 c = mix(skyBase(d), cl.rgb, cl.a) + skyDisc(d) * uDisc * (1.0 - cl.a);\n c = mix(c, uGround, smoothstep(-0.02, -0.3, d.y));\n gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    R.sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat); R.sky.scale.setScalar(1000); R.sky.frustumCulled = false; R.sky.renderOrder = -10; R.scene.add(R.sky);
  }

  // ------------------------------------------------------------------ the looks (sRGB colours)
  // sun: toward it · sunI, hemiI · fogD haze per metre at sea level, fogH the height it thins over · cloud: cov (lower: more), soft, scale, k,
  // lit, dark (HDR) · ceil: height of the cloud, how much the horizon breaks through · rain 0..1 · wet 0..1 · sea: swell (m), deep, shallow, foam ·
  // look: exp exposure, lift, sat, cool (shadows), warm (highlights), con, vig, bloom, glow (how bright a thing must be to bloom)
  R.ATMOS = {
    // a grey day, for trying things out
    yard: { beams: .2, sun: [-0.5, 0.55, 0.4], sunCol: '#ffe9cc', sunI: 2.2, zenith: '#5a7488', horizon: '#c3c9c6', ground: '#454b47', hemiSky: '#b4c4d2', hemiGround: '#6e6a5a', hemiI: 0.95, fog: '#b9c0be', fogD: 0.0009, fogH: 160, haze: 0.8,
      cloud: { cov: 0.34, soft: 0.3, scale: 1.1, k: 1, lit: [1.0, 0.98, 0.94], dark: [0.34, 0.37, 0.42] }, ceil: [520, 0.8], rain: 0, wet: 0, sea: { swell: 0.8, deep: '#12303a', shallow: '#3f7a76', foam: 0.8 }, env: 1,
      look: { exp: 1.0, lift: 1.25, sat: 1.06, cool: [-0.014, 0.002, 0.022], warm: [1.05, 1.0, 0.93], con: 1.08, vig: 0.28, bloom: 0.12, glow: 1.0 } },
    // midsummer night: a green-gold band low in the north, stars, and every light a fire
    feast: { beams: .5, sun: [0.55, 0.16, -0.72], sunCol: '#d8b98a', sunI: 0.75, zenith: '#152238', horizon: '#8a8f78', ground: '#12161a', hemiSky: '#6c86ac', hemiGround: '#2c2a26', hemiI: 0.62, fog: '#4d5a60', fogD: 0.0009, fogH: 150, haze: 0.7,
      cloud: { cov: 0.62, soft: 0.3, scale: 0.9, k: 0.8, lit: [0.52, 0.44, 0.36], dark: [0.05, 0.07, 0.11] }, ceil: [620, 0.7], rain: 0, wet: 0.25, sea: { swell: 0.7, deep: '#071820', shallow: '#1f4a4c', foam: 0.8 }, env: 0.8,
      look: { exp: 1.32, lift: 1.4, sat: 1.1, cool: [-0.018, 0.002, 0.034], warm: [1.1, 1.0, 0.84], con: 1.08, vig: 0.36, bloom: 0.17, glow: 1.0 } },
    // the edge of the world, with thunder on the way to it
    edge: { beams: .6, sun: [0.55, 0.2, -0.7], sunCol: '#b9b8a0', sunI: 0.9, zenith: '#131b2b', horizon: '#6f7a7c', ground: '#0e1318', hemiSky: '#7c93b4', hemiGround: '#2a2f36', hemiI: 0.72, fog: '#4c5a66', fogD: 0.0013, fogH: 190, haze: 0.7,
      cloud: { cov: 0.24, soft: 0.42, scale: 1.2, k: 1, lit: [0.42, 0.45, 0.5], dark: [0.04, 0.055, 0.085] }, ceil: [380, 0.8], rain: 0.55, wet: 1, sea: { swell: 1.8, deep: '#07161d', shallow: '#26484a', foam: 1.3 }, env: 0.85,
      look: { exp: 1.45, lift: 1.4, sat: 1.05, cool: [-0.02, 0.003, 0.038], warm: [1.07, 1.0, 0.88], con: 1.1, vig: 0.36, bloom: 0.17, glow: 0.95 } },
    // Selvik, the morning after: no colour yet
    pewter: { beams: .15, sun: [0.7, 0.3, 0.35], sunCol: '#f0e8dc', sunI: 1.7, zenith: '#7d8e9b', horizon: '#cdd2d1', ground: '#5a5f5e', hemiSky: '#c2ced8', hemiGround: '#7b776c', hemiI: 1.05, fog: '#c2c8c8', fogD: 0.0016, fogH: 130, haze: 0.5,
      cloud: { cov: 0.2, soft: 0.35, scale: 1.0, k: 1, lit: [1.02, 1.02, 1.0], dark: [0.42, 0.45, 0.49] }, ceil: [420, 0.8], rain: 0, wet: 0.5, sea: { swell: 0.42, deep: '#1b3740', shallow: '#4f827e', foam: 0.7 }, env: 1,
      look: { exp: 0.98, lift: 1.25, sat: 0.98, cool: [-0.012, 0.002, 0.018], warm: [1.03, 1.0, 0.95], con: 1.06, vig: 0.26, bloom: 0.1, glow: 1.1 } },
    // Selvik in the evening: low sun down the fjord
    honey: { beams: .2, sun: [-0.72, 0.2, 0.42], sunCol: '#ffc27c', sunI: 3.2, zenith: '#4d6f98', horizon: '#f0c896', ground: '#4b4a40', hemiSky: '#a4b8d0', hemiGround: '#77705c', hemiI: 0.9, fog: '#dcc2a2', fogD: 0.0007, fogH: 170, haze: 1.6,
      cloud: { cov: 0.55, soft: 0.22, scale: 0.9, k: 0.9, lit: [1.6, 1.12, 0.72], dark: [0.3, 0.3, 0.38] }, ceil: [700, 0.9], rain: 0, wet: 0.3, sea: { swell: 0.4, deep: '#123640', shallow: '#3f7f78', foam: 0.7 }, env: 1,
      look: { exp: 1.0, lift: 1.28, sat: 1.1, cool: [-0.014, 0.003, 0.026], warm: [1.07, 1.0, 0.9], con: 1.07, vig: 0.3, bloom: 0.13, glow: 1.1 } },
    // fog off the sea after dark. You see as far as the fire does
    drowned: { beams: 1, sun: [0.3, 0.7, -0.4], sunCol: '#9fb8a8', sunI: 0.35, zenith: '#131c1c', horizon: '#33453f', ground: '#0c1210', hemiSky: '#7d9a8c', hemiGround: '#26302a', hemiI: 0.5, fog: '#2b3b36', fogD: 0.021, fogH: 34, haze: 0.1,
      cloud: { cov: 0.1, soft: 0.4, scale: 1.0, k: 1, lit: [0.12, 0.16, 0.14], dark: [0.04, 0.055, 0.05] }, ceil: [160, 0.6], rain: 0, wet: 0.8, sea: { swell: 0.3, deep: '#08161a', shallow: '#1f3d38', foam: 0.5 }, env: 0.6,
      look: { exp: 1.5, lift: 1.45, sat: 1.02, cool: [-0.012, 0.012, 0.012], warm: [1.1, 1.0, 0.82], con: 1.06, vig: 0.4, bloom: 0.2, glow: 0.95 } },
    // the bottom of the sea: no sky at all, only what the hammer lights
    deep: { still: true, beams: .5, flashK: 0.001, sun: [0.3, 0.9, -0.2], sunCol: '#6fa89c', sunI: 0.5, zenith: '#0a1a1d', horizon: '#0b1e20', ground: '#050a0b', hemiSky: '#5f9a90', hemiGround: '#16241f', hemiI: 0.42, fog: '#0b1e20', fogD: 0.05, fogH: 400, haze: 0, inside: true,
      cloud: { cov: 1, soft: 0.4, scale: 1.0, k: 0, lit: [0, 0, 0], dark: [0, 0, 0] }, ceil: [160, 0.6], rain: 0, wet: 1, sea: { swell: 0.2, deep: '#08161a', shallow: '#1f3d38', foam: 0 }, env: 0.35,
      look: { exp: 1.4, lift: 1.4, sat: 1.05, cool: [-0.012, 0.012, 0.018], warm: [1.0, 1.02, 0.95], con: 1.08, vig: 0.5, bloom: 0.2, glow: 1.0 } },
    // inside Thrym's hill: ember red low down, ice blue high up
    mound: { beams: .9, flashK: .5, sun: [0.2, 0.9, 0.3], sunCol: '#9cc4e6', sunI: 0, zenith: '#04070c', horizon: '#0a1016', ground: '#050304', hemiSky: '#54718c', hemiGround: '#3a2418', hemiI: 0.30, fog: '#141a22', fogD: 0.008, fogH: 60, haze: 0, inside: true,
      cloud: { cov: 0.9, soft: 0.1, scale: 1, k: 0, lit: [0, 0, 0], dark: [0, 0, 0] }, ceil: [600, 1], rain: 0, wet: 0.35, sea: { swell: 0.02, deep: '#06181b', shallow: '#0e3a3a', foam: 0 }, env: 0.6,
      look: { exp: 1.5, lift: 1.5, sat: 1.1, cool: [-0.016, 0.003, 0.034], warm: [1.1, 1.0, 0.84], con: 1.08, vig: 0.4, bloom: 0.18, glow: 0.95 } },
    // outside the mound: night, snow, a big cold moon
    snow: { beams: .5, sun: [-0.4, 0.5, -0.5], sunCol: '#c8d8f4', sunI: 1.15, zenith: '#101a30', horizon: '#42546e', ground: '#39424e', hemiSky: '#7f98c4', hemiGround: '#5a6478', hemiI: 0.6, fog: '#3b4a60', fogD: 0.004, fogH: 100, haze: 0.4,
      cloud: { cov: 0.55, soft: 0.3, scale: 0.9, k: 0.8, lit: [0.36, 0.42, 0.52], dark: [0.05, 0.07, 0.11] }, ceil: [520, 0.7], rain: 0, wet: 0, sea: { swell: 0.2, deep: '#0a1a26', shallow: '#2a4a5a', foam: 0.5 }, env: 0.8,
      look: { exp: 1.3, lift: 1.4, sat: 1.05, cool: [-0.016, 0.002, 0.034], warm: [1.09, 1.0, 0.86], con: 1.08, vig: 0.34, bloom: 0.16, glow: 1.0 } },
    // riding the storm
    squall: { beams: .5, sun: [-0.6, 0.35, 0.4], sunCol: '#d6c7a4', sunI: 1.5, zenith: '#1e2a3a', horizon: '#93998c', ground: '#171e25', hemiSky: '#8ba2bf', hemiGround: '#39424c', hemiI: 0.95, fog: '#66737c', fogD: 0.0011, fogH: 420, haze: 0.9,
      cloud: { cov: 0.26, soft: 0.42, scale: 1.25, k: 1, lit: [0.62, 0.62, 0.6], dark: [0.07, 0.09, 0.125] }, ceil: [420, 0.75], rain: 0.6, wet: 1, sea: { swell: 2.4, deep: '#0a1f29', shallow: '#2f5a5c', foam: 1.4 }, env: 0.9,
      look: { exp: 1.32, lift: 1.35, sat: 1.05, cool: [-0.018, 0.004, 0.036], warm: [1.07, 1.0, 0.88], con: 1.1, vig: 0.32, bloom: 0.15, glow: 0.95 } },
    // up in it: slate overhead, one low band of light a long way off
    thunder: { beams: .5, sun: [-0.75, 0.10, 0.62], sunCol: '#8f775a', sunI: 1.0, zenith: '#070b12', horizon: '#565d5a', ground: '#0e141a', hemiSky: '#7d94b4', hemiGround: '#2c353f', hemiI: 0.95, fog: '#39444f', fogD: 0.0021, fogH: 260, haze: 0.45,
      cloud: { cov: -0.25, soft: 0.55, scale: 2.6, k: 1, lit: [0.075, 0.088, 0.108], dark: [0.010, 0.014, 0.022] }, ceil: [240, 0.55], rain: 0.8, wet: 1, sea: { swell: 2.6, deep: '#07161e', shallow: '#274c50', foam: 0.9 }, env: 0.8,
      look: { exp: 1.4, lift: 1.45, sat: 1.08, cool: [-0.02, 0.003, 0.036], warm: [1.1, 1.0, 0.86], con: 1.1, vig: 0.36, bloom: 0.17, glow: 1.0 } },
    // dawn on the ice
    whiteout: { beams: .1, sun: [0.75, 0.16, 0.45], sunCol: '#ffd9b4', sunI: 2.5, zenith: '#7fa0c0', horizon: '#f2ddcc', ground: '#a8b4be', hemiSky: '#c4d6ea', hemiGround: '#a6b0ba', hemiI: 1.0, fog: '#dcd8d6', fogD: 0.0022, fogH: 120, haze: 1.3,
      cloud: { cov: 0.45, soft: 0.3, scale: 0.8, k: 0.9, lit: [1.4, 1.2, 1.08], dark: [0.56, 0.58, 0.66] }, ceil: [700, 0.9], rain: 0, wet: 0.1, sea: { swell: 0.25, deep: '#12303f', shallow: '#6fa4ac', foam: 0.7 }, env: 1,
      look: { exp: 0.84, lift: 1.2, sat: 1.04, cool: [-0.01, 0.002, 0.02], warm: [1.04, 1.0, 0.95], con: 1.08, vig: 0.26, bloom: 0.1, glow: 1.1 } },
    // black noon: the sun put out, a copper ring round the edge of the sky
    noon: { beams: .7, sun: [0.8, 0.36, 0.42], sunCol: '#8f6a4c', sunI: 2.1, zenith: '#07090e', horizon: '#7c4526', ground: '#0d0f12', hemiSky: '#8094b4', hemiGround: '#3a2c24', hemiI: 0.8, fog: '#3a302c', fogD: 0.0015, fogH: 260, haze: 0.2,
      cloud: { cov: -0.22, soft: 0.5, scale: 2.0, k: 1, lit: [0.12, 0.085, 0.070], dark: [0.010, 0.012, 0.019] }, ceil: [360, 0.6], rain: 0.5, wet: 1, sea: { swell: 1.7, deep: '#08141a', shallow: '#2d4a44', foam: 1.4 }, env: 0.85,
      look: { exp: 1.45, lift: 1.4, sat: 1.06, cool: [-0.018, 0.002, 0.034], warm: [1.1, 0.99, 0.86], con: 1.1, vig: 0.36, bloom: 0.17, glow: 0.95 } },
    // the first plain sunshine in the game
    after: { beams: 0, sun: [0.45, 0.62, 0.35], sunCol: '#fff1d8', sunI: 3.0, zenith: '#4f86bd', horizon: '#cfe0e8', ground: '#5d6a58', hemiSky: '#bcd2ea', hemiGround: '#84806a', hemiI: 0.95, fog: '#c8d8de', fogD: 0.0005, fogH: 200, haze: 0.7,
      cloud: { cov: 0.66, soft: 0.16, scale: 0.8, k: 0.8, lit: [1.5, 1.46, 1.4], dark: [0.6, 0.64, 0.7] }, ceil: [900, 0.95], rain: 0, wet: 0.1, sea: { swell: 0.35, deep: '#0f4358', shallow: '#4aa09a', foam: 0.7 }, env: 1,
      look: { exp: 0.9, lift: 1.2, sat: 1.12, cool: [-0.01, 0.002, 0.018], warm: [1.04, 1.0, 0.95], con: 1.05, vig: 0.22, bloom: 0.09, glow: 1.2 } }
  };
  R.setAtmos = function (name, over) {
    var a = Object.assign({}, R.ATMOS[name] || R.ATMOS.yard, over); R.atmos = a; R.atmosName = name;
    R.sunDir.set(a.sun[0], a.sun[1], a.sun[2]).normalize();
    var u = R.skyU; u.uSunDir.value.copy(R.sunDir); u.uZenith.value.copy(TW.col(a.zenith)); u.uHorizon.value.copy(TW.col(a.horizon)); u.uSunCol.value.copy(TW.col(a.sunCol)); if (a.inside) u.uSunCol.value.setScalar(0); u.uGround.value.copy(TW.col(a.ground)); u.uHaze.value = a.haze;
    var cu = R.cloudU, cl = a.cloud; cu.uCloud.value.set(cl.cov, cl.soft, cl.scale, cl.k); cu.uCloudLit.value.fromArray(cl.lit); cu.uCloudDark.value.fromArray(cl.dark); cu.uCeil.value.set(a.ceil[0], a.ceil[1], 0, 0);
    R.sun.color.copy(TW.col(a.sunCol)); R.sun.intensity = R.sunI = a.sunI; R.sun.visible = a.sunI > 0; R.hemi.color.copy(TW.col(a.hemiSky)); R.hemi.groundColor.copy(TW.col(a.hemiGround)); R.hemi.intensity = R.hemiI = a.hemiI;
    R.fog.color.copy(TW.col(a.fog)); R.fog.density = a.fogD; R.rimU.value.copy(R.hemi.color).multiplyScalar(a.hemiI * 0.34); R.wet.value = a.wet;
    var f = R.fogU.value, z = u.uZenith.value, hz = u.uHorizon.value, sc = u.uSunCol.value;
    f[0] = z.r; f[1] = z.g; f[2] = z.b; f[3] = hz.r; f[4] = hz.g; f[5] = hz.b; f[6] = sc.r * a.haze; f[7] = sc.g * a.haze; f[8] = sc.b * a.haze; f[9] = R.sunDir.x; f[10] = R.sunDir.y; f[11] = R.sunDir.z; f[12] = 0; f[13] = 1 / a.fogH; f[14] = 0;
    R.renderer.toneMappingExposure = a.look.exp * 0.86; if (R.post) R.post.look(a.look); R.sky.visible = !a.inside;
    R.makeEnv(); TW.emit('atmos', a);
  };
  // what shiny things mirror. Outside, the sky; inside, darkness with a few warm lamps in it
  R.makeEnv = function () {
    var a = R.atmos, es = new T.Scene(), junk = [];
    if (a.inside) {
      var g = new T.SphereGeometry(20, 32, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'varying vec3 p; float b(vec3 d, vec3 c, float w){ return smoothstep(w, w + 0.05, dot(d, normalize(c))); }\nvoid main(){ vec3 d = normalize(p); vec3 c = mix(vec3(0.016,0.014,0.011), vec3(0.028,0.042,0.05), smoothstep(-0.4,0.8,d.y));\n c += vec3(5.0,2.9,1.1)*(b(d,vec3(0.7,0.55,0.5),0.965)+b(d,vec3(-0.8,0.4,0.2),0.975)+0.8*b(d,vec3(0.2,0.5,-0.9),0.97)); c += vec3(0.5,0.9,1.0)*0.7*b(d,vec3(-0.2,0.9,-0.4),0.9); gl_FragColor = vec4(c,1.0); }' });
      es.add(new T.Mesh(g, m)); junk.push(g, m);
    } else {
      var em = R.sky.material.clone(); em.uniforms = Object.assign({}, R.skyU, R.cloudU, { uDisc: { value: 0.1 } }); var s2 = new T.Mesh(R.sky.geometry, em); s2.scale.setScalar(100); es.add(s2); junk.push(em);
    }
    var b = R.skyU.uBolt.value.w; R.skyU.uBolt.value.w = 0; if (R.envRT) R.envRT.dispose(); R.envRT = R.pmrem.fromScene(es, 0.02); R.skyU.uBolt.value.w = b; junk.forEach(function (j) { j.dispose(); });
    R.scene.environment = R.envRT.texture; if ('environmentIntensity' in R.scene) R.scene.environmentIntensity = a.env;
  };

  // ------------------------------------------------------------------ lightning: the whole sky flickers, brightest where it struck
  // dir: world direction from the camera (or null for anywhere) · k: strength. The flicker is a real stroke's: a leader, the
  // return stroke, two or three weaker ones after it. With flashes turned down in Settings it only glows
  R.strike = function (dir, k) {
    k = (k || 1) * (TW.settings.flashes ? 1 : 0.22); var d = dir ? dir.clone().normalize() : new T.Vector3(M.rnd(-1, 1), M.rnd(0.15, 0.5), M.rnd(-1, 1)).normalize(); if (d.y < 0.08) { d.y = 0.08; d.normalize(); }
    R.bolts.push({ t: 0, d: d, k: k, s: [0, 0.05, 0.13 + Math.random() * 0.05, 0.24 + Math.random() * 0.1], a: [0.35, 1, 0.55, 0.3 * Math.random() + 0.15] });
  };
  function lightning(dt) {
    var b = R.skyU.uBolt.value, w = 0;
    for (var i = R.bolts.length - 1; i >= 0; i--) { var l = R.bolts[i]; l.t += dt; var v = 0; for (var j = 0; j < 4; j++) { var q = l.t - l.s[j]; if (q >= 0) v += l.a[j] * Math.exp(-q * (TW.settings.flashes ? 13 : 5)); } v *= l.k; if (v > w) { w = v; b.x = l.d.x; b.y = l.d.y; b.z = l.d.z; } if (l.t > 0.9) R.bolts.splice(i, 1); }
    if (R.atmos && R.atmos.still) w = 0;   // no lightning reaches here
    b.w = w; R.fogU.value[12] = w * 0.55; if (R.atmos) { R.hemi.intensity = R.hemiI + w * 1.5; }
    R.boltK = w;
  }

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
    P.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: true, samples: R.q.msaa }); P.bl = []; for (i = 0; i < LEVELS; i++) P.bl.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
    P.pre = pass(['uniform sampler2D tA; uniform vec2 uPx; uniform float uGlow;', 'vec3 s(vec2 o){ return min(max(vec3(0.0), texture2D(tA, vUv + o * uPx).rgb), vec3(60.0)); }', 'float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }',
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
      'vec3 scene(vec2 uv){', '  vec3 raw = texture2D(tA, uv).rgb; if (uAA < 0.5) return raw;', '  vec3 nw = aaT(texture2D(tA, uv + vec2(-1.0, -1.0) * uPx).rgb), ne = aaT(texture2D(tA, uv + vec2(1.0, -1.0) * uPx).rgb);', '  vec3 sw = aaT(texture2D(tA, uv + vec2(-1.0, 1.0) * uPx).rgb), se = aaT(texture2D(tA, uv + vec2(1.0, 1.0) * uPx).rgb);',
      '  float lM = luma(aaT(raw)), lNW = luma(nw), lNE = luma(ne), lSW = luma(sw), lSE = luma(se);', '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));', '  if (lMax - lMin < max(0.02, lMax * 0.11)) return raw;',
      '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));', '  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078)), -8.0, 8.0) * uPx;',
      '  vec3 a = 0.5 * (aaT(texture2D(tA, uv - dir / 6.0).rgb) + aaT(texture2D(tA, uv + dir / 6.0).rgb));', '  vec3 b = a * 0.5 + 0.25 * (aaT(texture2D(tA, uv - dir * 0.5).rgb) + aaT(texture2D(tA, uv + dir * 0.5).rgb));', '  float lB = luma(b); return aaI((lB < lMin || lB > lMax) ? a : b);', '}',
      'void main(){', '  vec2 d = vUv - 0.5; float r2 = dot(d, d);', '  vec3 c = scene(vUv);',
      // speed: the picture is pulled outward from where you are going, only at its edges, and the colours part a little
      '  float sk = uSpeed.z * smoothstep(0.03, 0.42, r2 * 1.5);', '  if (sk > 0.004) { vec2 sv = (vUv - uSpeed.xy) * sk; vec3 acc = c; for (int i = 1; i < 6; i++) { vec2 q = vUv - sv * (float(i) + hash(vUv + uTime) - 0.5) * 0.02; acc += vec3(texture2D(tA, q - sv * 0.012).r, texture2D(tA, q).g, texture2D(tA, q + sv * 0.012).b); } c = acc / 6.0; }',
      '  else { vec3 bl = (texture2D(tA, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tA, vUv - vec2(0.0, uPx.y)).rgb) * 0.25; vec3 dd = c - bl; c = max(c + dd * uSharp * (1.0 - smoothstep(0.05, 0.3, length(dd))), 0.0); }',
      '  c += texture2D(tB, vUv).rgb * uBloom * (1.0 + uCharge * 0.7) + uFlash;', '  c *= uExp * mix(uLift, 1.0, smoothstep(0.012, 0.09, luma(c)));', '  c = mix(vec3(luma(c)), c, uSat);', '  vec3 t = aces(c); float tl = luma(t);', '  t = mix(vec3(tl), t, 1.0 - 0.22 * smoothstep(0.6, 1.0, tl));',
      '  t += uCool * (1.0 - smoothstep(0.0, 0.35, tl));', '  t *= mix(vec3(1.0), uWarm, smoothstep(0.45, 1.0, tl));', '  t = mix(t, vec3(luma(t)) * vec3(1.0, 0.95, 0.92), uLow * 0.5);', '  t *= 1.0 - uHurt * 0.4 * smoothstep(0.2, 0.6, r2 * 1.6);', '  t = mix(t, t * vec3(1.0, 0.36, 0.22) + vec3(0.05, 0.008, 0.0) * uHurt, max(uHurt, uLow * 0.55) * 0.75 * smoothstep(0.15, 0.55, r2 * 1.6));',
      '  t = mix(t, t * vec3(0.78, 0.95, 1.16) + vec3(0.01, 0.03, 0.06), uCharge * smoothstep(0.12, 0.6, r2 * 1.6));',
      '  t = pow(max(t, 0.0), vec3(1.0 / 2.2));', '  t = clamp((t - 0.5) * uCon + 0.5, 0.0, 1.0); t = mix(t, t * t * (3.0 - 2.0 * t), 0.15);', '  t *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, sqrt(r2) * 1.2));',
      '  float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.026 * (1.0 - luma(t)) + 0.008);', '  gl_FragColor = vec4(t * (1.0 - uFade), 1.0);', '}'].join('\n'), {
      tA: { value: null }, tB: { value: null }, uPx: { value: new T.Vector2() }, uAA: { value: 1 }, uSharp: { value: 0.25 }, uExp: { value: 1 }, uLift: { value: 1.3 }, uSat: { value: 1.1 }, uCool: { value: new T.Vector3() }, uWarm: { value: new T.Vector3(1, 1, 1) }, uCon: { value: 1.05 }, uVig: { value: 0.3 }, uBloom: { value: 0.12 },
      uFlash: { value: R.flash }, uHurt: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: new T.Vector3(0.5, 0.5, 0) }, uFade: { value: 0 }, uCharge: { value: 0 } });
    P.look = function (L) { var u = P.fin.uniforms; u.uExp.value = L.exp; u.uLift.value = L.lift; u.uSat.value = L.sat; u.uCool.value.fromArray(L.cool); u.uWarm.value.fromArray(L.warm); u.uCon.value = L.con; u.uVig.value = L.vig; u.uBloom.value = L.bloom; P.pre.uniforms.uGlow.value = 3.2 * L.glow / L.exp; };
    P.size = function (w, h) {
      P.hdr.setSize(w, h); var bw = w, bh = h; for (var i = 0; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); P.bl[i].setSize(bw, bh); } P.w = w; P.h = h; P.fin.uniforms.uPx.value.set(1 / w, 1 / h);
      var css = (R.renderer.domElement.clientWidth || w) * (window.devicePixelRatio || 1); P.fin.uniforms.uSharp.value = 0.25 + (1 - Math.min(1, w / Math.max(1, css))) * 0.6;
    };
    P.blit = function (mat, target) { P.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(P.scene, P.cam); };
  }
  var _bs = new T.Vector2();
  R.draw = function (dt) {
    var r = R.renderer, P = R.post, i; r.info.reset(); R.frame++; R.time += dt; R.flash.multiplyScalar(Math.exp(-dt * 9)); R.cloudU.uCloudT.value += dt; lightning(dt);
    // far rigs and people cast the shadow of their simpler model: R.lodSwap holds functions(before) that swap and swap back
    if (!P) { r.setRenderTarget(null); r.render(R.scene, R.camera); }
    else {
      var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0); if (w !== P.w || h !== P.h) P.size(w, h);
      r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera);
      P.pre.uniforms.tA.value = P.hdr.texture; P.pre.uniforms.uPx.value.set(1 / w, 1 / h); P.blit(P.pre, P.bl[0]);
      for (i = 1; i < LEVELS; i++) { P.down.uniforms.tA.value = P.bl[i - 1].texture; P.down.uniforms.uPx.value.set(1 / P.bl[i - 1].width, 1 / P.bl[i - 1].height); P.blit(P.down, P.bl[i]); }
      r.autoClear = false; for (i = LEVELS - 1; i > 0; i--) { P.up.uniforms.tA.value = P.bl[i].texture; P.up.uniforms.uPx.value.set(1 / P.bl[i].width, 1 / P.bl[i].height); P.blit(P.up, P.bl[i - 1]); } r.autoClear = true;
      var u = P.fin.uniforms; u.tA.value = P.hdr.texture; u.tB.value = P.bl[0].texture; u.uTime.value = (R.frame % 97) / 97; u.uHurt.value = R.hurt; u.uLow.value = R.low; u.uSpeed.value.z = TW.settings.shake ? R.speed : R.speed * 0.3; u.uCharge.value = R.charge; P.blit(P.fin, null);
    }
    R.stats.calls = r.info.render.calls; R.stats.tris = r.info.render.triangles;
  };
  // one frame with every hidden thing shown, so shaders compile behind the loading screen and not mid-fight
  R.warm = function () {
    var hidden = []; R.scene.traverse(function (o) { if (!o.visible && !o.userData.noWarm) { hidden.push(o); o.visible = true; } });
    try { R.renderer.compile(R.scene, R.camera); R.draw(0); } catch (e) { console.warn(e); } hidden.forEach(function (o) { o.visible = false; });
  };
})();
