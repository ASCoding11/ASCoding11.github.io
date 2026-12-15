/*
 * Rendering (RP.R): the renderer and its quality presets, the sky, sun and haze, the times of day (R.ATMOS) and the
 * frame path. Since December 2026 the frame path works the way Midnight Ops' does (ironveil/js/render.js):
 *
 *   scene -> one half-float (HDR) target, multisampled on High
 *         -> bloom: a Karis-averaged bright pass, a chain of five halvings, each added back into the one above
 *         -> one final pass: edge smoothing, a light sharpen, bloom, exposure with the dark part of the picture lifted
 *            (so shade stays readable without washing out the light), the ACES filmic curve with highlights drawn back
 *            toward neutral, a cool-shadow / warm-highlight grade, contrast, vignette, the hit and low-health edges, grain
 *
 * Every number a look needs is in its R.ATMOS entry: change a time of day there, not in the shaders. Low has no post
 * stack: the same curve and an average grade run as the renderer's own tone mapping, and the red edge is the HUD's.
 *
 * The page runs three.js r187 through the site's r128 layer (/lib/three/README.md): colour management off, so every
 * authored hex colour goes through RP.col() (sRGB -> linear), and colour textures are tagged sRGB. Exactly one place
 * tone maps: the final pass on Medium/High (r187 does not tone map into a render target), the renderer on Low.
 */
(function () {
  'use strict';
  var T = THREE;

  var Q = RP.QUALITY = {
    // pr: pixel-ratio cap · shadow: sun shadow map
    // size · post: the HDR frame path · msaa: samples in its target · sea: sea detail · far: draw distance (m) ·
    // lod: people's mid and far distances (m) · fol: foliage density · decals · particles · aniso: texture sharpness
    low:    { pr: 0.85, shadow: 0,    post: false, msaa: 0, sea: 0, far: 420, lod: [8, 22],  fol: 0.8,  decals: 40,  particles: 0.5, aniso: 4 },
    medium: { pr: 1.25, shadow: 1024, post: true,  msaa: 0, sea: 1, far: 650, lod: [10, 28], fol: 1,    decals: 90,  particles: 0.8, aniso: 8 },
    high:   { pr: 1.5,  shadow: 2048, post: true,  msaa: 4, sea: 2, far: 900, lod: [14, 40], fol: 1.0,  decals: 160, particles: 1, aniso: 16 }
  };

  var R = RP.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), atmos: null, frame: 0, stats: { calls: 0, tris: 0 },
    flash: new T.Vector3(),   // an added flash of light over the whole picture (explosions); it fades by itself
    hurt: 0, low: 0 };        // the red edge of a hit, and how near death (0..1): hud.js sets them

  // ------------------------------------------------------------------ renderer
  R.init = function (canvas) {
    var name = RP.settings.quality, qm = /[?&]q=(low|medium|high)/.exec(location.search);
    if (qm) name = qm[1];
    if (!Q[name]) name = RP.touch ? 'low' : 'medium';
    R.qname = name; R.q = Q[name];
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!RP.test });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, R.q.pr));
    R.aniso = Math.min(r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 4, R.q.aniso);
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.shadowMap.enabled = R.q.shadow > 0;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.info.autoReset = false;
    R.scene = new T.Scene();
    R.camera = new T.PerspectiveCamera(RP.TUNING.camFov, 1, 0.08, R.q.far);
    R.scene.add(R.camera);
    var sun = R.sun = new T.DirectionalLight(0xffffff, 2.4);
    sun.castShadow = R.q.shadow > 0;
    if (sun.castShadow) {
      sun.shadow.mapSize.set(R.q.shadow, R.q.shadow);
      var c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 260;
      sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035;
    }
    R.scene.add(sun); R.scene.add(sun.target);
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55);
    R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };   // the sky's sheen on cloth and hair (chars.js)
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);
    patchFog();
    if (R.q.shadow) patchShadowEdge();
    buildSky();
    R.pmrem = new T.PMREMGenerator(r);
    if (R.q.post) buildPost(); else lowToneMapping();
    R.resize();
    // phones send 'resize' before the page has its new size (the toolbar hiding, turning the phone): look again a
    // moment after anything that can change it
    var later = function () { R.resize(); setTimeout(R.resize, 150); setTimeout(R.resize, 500); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', later);
  };

  R.setQuality = function (name) {   // a new preset rebuilds shaders and targets: the page reloads with it
    RP.settings.quality = name; RP.saveSettings();
    location.reload();
  };

  R.resize = function () {
    var w = window.innerWidth, h = window.innerHeight;
    if (w === R.vw && h === R.vh) return;
    R.vw = w; R.vh = h;
    R.renderer.setSize(w, h, false);
    R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  };

  // Low draws straight to the canvas, so the final pass's curve and an average of the grades run inside every
  // material as three's custom tone mapping: a few sums a pixel, no extra pass
  function lowToneMapping() {
    var tm = [
      'vec3 CustomToneMapping( vec3 color ) {',
      '\tvec3 x = color * toneMappingExposure;',
      '\tfloat l0 = dot( x, vec3( 0.2126, 0.7152, 0.0722 ) );',
      '\tx *= mix( 1.2, 1.0, smoothstep( 0.012, 0.09, l0 ) );',
      '\tvec3 c = clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );',
      '\tfloat l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );',
      '\tc = mix( vec3( l ), c, 1.1 );',
      '\tc += vec3( -0.012, 0.003, 0.024 ) * ( 1.0 - smoothstep( 0.0, 0.35, l ) );',
      '\tc *= mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.92 ), smoothstep( 0.45, 1.0, l ) );',
      '\treturn clamp( c, 0.0, 1.0 );',
      '}'].join('\n');
    var tp = T.ShaderChunk.tonemapping_pars_fragment, ti = tp.indexOf('vec3 CustomToneMapping'), te = ti >= 0 ? tp.indexOf('}', ti) : -1;
    if (te > 0) { T.ShaderChunk.tonemapping_pars_fragment = tp.slice(0, ti) + tm + tp.slice(te + 1); R.renderer.toneMapping = T.CustomToneMapping; }
  }

  // ------------------------------------------------------------------ haze that takes the colour of the sky behind it
  // three's fog is one flat colour, so far hills went one beige whatever stood behind them. The built-in fog chunks
  // are replaced once, before any material compiles: the haze thins with height (hilltops stay clear above a hazy
  // sea) and takes the sky's own gradient and sun glow in the direction looked along. Every material with fog gets it;
  // the numbers live in one shared array (R.fogU) that R.setAtmos fills:
  //   [0] zenith, [1] horizon, [2] sun colour x haze, [3] direction to the sun, [4] (unused, 1 / scale height, unused)
  function patchFog() {
    var SC = T.ShaderChunk;
    R.fogU = { value: new Float32Array(15) };
    SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogDir = mvPosition.xyz * mat3( viewMatrix );\n#endif';
    SC.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n\tuniform vec3 uSkyFog[5];\n\tuniform float fogDensity;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_fragment = [
      '#ifdef USE_FOG',
      '\tvec3 fDir = normalize( vFogDir );',
      '\tfloat fDy = vFogDir.y * uSkyFog[4].y;',
      '\tfloat fK = abs( fDy ) > 0.002 ? ( 1.0 - exp( - fDy ) ) / fDy : 1.0;',
      '\tfloat fTau = fogDensity * length( vFogDir ) * min( 1.6, exp( ( uSkyFog[4].z - cameraPosition.y ) * uSkyFog[4].y ) ) * fK;',
      '\tfloat fogFactor = 1.0 - exp( - fTau );',
      '\tvec3 fCol = mix( uSkyFog[0], uSkyFog[1], pow( 1.0 - clamp( fDir.y, 0.0, 1.0 ), 4.0 ) );',
      '\tfCol += uSkyFog[2] * ( pow( max( dot( fDir, uSkyFog[3] ), 0.0 ), 6.0 ) * 0.28 );',
      '\t#if defined( TONE_MAPPING )',
      '\t\tfCol = toneMapping( fCol );',
      '\t#endif',
      '\tfCol = linearToOutputTexel( vec4( fCol, 1.0 ) ).rgb;',
      '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fCol, fogFactor );',
      '#endif'
    ].join('\n');
    for (var k in T.ShaderLib) if (T.ShaderLib[k].uniforms && T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uSkyFog = R.fogU;
    T.UniformsLib.fog.uSkyFog = R.fogU;
  }

  // The sun's shadow map covers a square 34 m each way round the player; each of three's shadow lookups fades its
  // shadow out over the last fifth of it, so no hard line of shadow travels with you across a square
  function patchShadowEdge() {
    var c = T.ShaderChunk.shadowmap_pars_fragment, key = 'float getShadow(', ret = 'return mix( 1.0, shadow, shadowIntensity );', out = '', i = 0, j, n = 0;
    while ((j = c.indexOf(key, i)) >= 0) {
      var r = c.indexOf(ret, j); if (r < 0) break;
      out += c.slice(i, r) + '{ vec2 sfe = abs( shadowCoord.xy - 0.5 ) * 2.0; shadow = mix( shadow, 1.0, smoothstep( 0.78, 1.0, max( sfe.x, sfe.y ) ) ); } ' + ret;
      i = r + ret.length; n++;
    }
    if (n) T.ShaderChunk.shadowmap_pars_fragment = out + c.slice(i);
  }

  // ------------------------------------------------------------------ sky (one GLSL function shared with the sea)
  // skyBase: the gradient and the glow round the sun (what the haze uses too); skyCol adds the sun's disc and the ground
  // below the horizon (the sea reflects that). The dome draws skyBase, then clouds, then the disc.
  R.SKY_GLSL = [
    'uniform vec3 uSunDir; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunCol; uniform vec3 uGround; uniform float uHaze;',
    'vec3 skyBase(vec3 d){',
    '  float h = pow(1.0 - clamp(d.y, 0.0, 1.0), 4.0);',
    '  vec3 c = mix(uZenith, uHorizon, h);',
    '  float sd = max(dot(d, uSunDir), 0.0);',
    '  c += uSunCol * (pow(sd, 6.0) * 0.28 * uHaze + pow(sd, 64.0) * 0.6);',
    '  return c;',
    '}',
    'vec3 skyDisc(vec3 d){ return uSunCol * smoothstep(0.9993, 0.99965, max(dot(d, uSunDir), 0.0)) * 14.0; }',
    'vec3 skyCol(vec3 d){ return mix(skyBase(d) + skyDisc(d), uGround, smoothstep(-0.02, -0.3, d.y)); }'
  ].join('\n');
  // clouds: one layer of warped noise seen from below, lit on the side toward the sun and grey underneath, drifting;
  // they sink into the haze toward the horizon
  var CLOUD_GLSL = [
    'uniform float uCloudT; uniform vec4 uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform float uDisc;',
    'float cH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float cN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(cH(i), cH(i+vec2(1.,0.)), f.x), mix(cH(i+vec2(0.,1.)), cH(i+vec2(1.,1.)), f.x), f.y); }',
    'float cF(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < CLOUD_OCT; i++) { s += a * cN(p); p = p * 2.07 + vec2(13.7, 5.3); a *= 0.5; } return s; }',
    'vec4 skyClouds(vec3 d){',
    '  if (d.y <= 0.004 || uCloud.w <= 0.0) return vec4(0.0);',
    '  vec2 uv = d.xz / (d.y + 0.11) * uCloud.z; vec2 w = vec2(uCloudT * 0.0035, uCloudT * 0.0012);',
    '  float base = cF(uv * 0.6 + w);',
    '  float det = cF(uv * 2.3 + w * 2.2 + base);',
    '  float m = smoothstep(uCloud.x, uCloud.x + uCloud.y, base * 0.75 + det * 0.32);',
    '  if (m <= 0.001) return vec4(0.0);',
    '  vec2 sdir = normalize(uSunDir.xz + vec2(1e-4));',
    '  float shade = clamp((base - cF((uv + sdir * 0.2) * 0.6 + w)) * 3.2 + 0.6, 0.0, 1.0);',
    '  float sd = max(dot(d, uSunDir), 0.0);',
    '  vec3 cc = mix(uCloudDark, uCloudLit, shade * (0.5 + 0.5 * m));',
    '  cc += uSunCol * pow(sd, 12.0) * 0.8 * (1.0 - m * 0.5);',
    '  float hz = pow(1.0 - clamp(d.y, 0.0, 1.0), 5.0);',
    '  return vec4(cc, m * uCloud.w * (1.0 - hz * 0.9));',
    '}'
  ].join('\n');

  function buildSky() {
    R.skyU = { uSunDir: { value: R.sunDir.clone() }, uZenith: { value: new T.Color() }, uHorizon: { value: new T.Color() }, uSunCol: { value: new T.Color() }, uGround: { value: new T.Color() }, uHaze: { value: 1 } };
    R.cloudU = { uCloudT: { value: 0 }, uCloud: { value: new T.Vector4(0.5, 0.3, 1, 1) }, uCloudLit: { value: new T.Color() }, uCloudDark: { value: new T.Color() }, uDisc: { value: 1 } };
    var mat = new T.ShaderMaterial({
      uniforms: Object.assign({}, R.skyU, R.cloudU), side: T.BackSide, depthWrite: false, fog: false, toneMapped: true, defines: { CLOUD_OCT: R.qname === 'low' ? 3 : 5 },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.99999; }',
      fragmentShader: R.SKY_GLSL + '\n' + CLOUD_GLSL + '\nvarying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec4 cl = skyClouds(d);\n vec3 c = mix(skyBase(d), cl.rgb, cl.a) + skyDisc(d) * uDisc * (1.0 - cl.a);\n c = mix(c, uGround, smoothstep(-0.02, -0.3, d.y));\n gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    R.sky = new T.Mesh(new T.SphereGeometry(1, 32, 16), mat);
    R.sky.scale.setScalar(1000); R.sky.frustumCulled = false; R.sky.renderOrder = -10;
    R.scene.add(R.sky);
  }

  // ------------------------------------------------------------------ times of day
  // Colours in sRGB. sun: direction toward it · sunI, hemiI: the sun's and the sky fill's strength · fogD: haze per
  // metre at sea level · fogH: the height over which it thins · haze: the glow round the sun in the haze ·
  // cloud: cov (lower: more sky covered), soft, scale (smaller: bigger clouds), k (opacity), lit and dark sides (HDR) ·
  // look: the final pass's grade (Midnight Ops' moods in daylight): exp exposure, lift how much the dark part of the
  // picture is raised, sat saturation, cool added to the shadows, warm multiplied into the highlights, con contrast,
  // vig vignette, bloom (its strength) and glow (how bright a thing must be, in sunlit-white-walls, to bloom)
  R.ATMOS = {
    afternoon: { sun: [0.55, 0.5, 0.62], sunCol: '#fff1dc', sunI: 3.0, zenith: '#2c66c2', horizon: '#c0d6ea', ground: '#6d7b86',
      hemiSky: '#bcd0ec', hemiGround: '#a18a6c', hemiI: 0.78, fog: '#c3d3e2', fogD: 0.00046, fogH: 200, haze: 1,
      cloud: { cov: 0.55, soft: 0.2, scale: 0.9, k: 0.96, lit: [1.5, 1.46, 1.38], dark: [0.5, 0.57, 0.7] },
      look: { exp: 0.92, lift: 1.25, sat: 1.1, cool: [-0.01, 0.004, 0.02], warm: [1.05, 1.0, 0.94], con: 1.06, vig: 0.26, bloom: 0.1, glow: 1.25 } },
    golden: { sun: [-0.62, 0.24, 0.56], sunCol: '#ffc58a', sunI: 3.1, zenith: '#3f6cb4', horizon: '#efc9a2', ground: '#6b6058',
      hemiSky: '#aebfdc', hemiGround: '#a8805c', hemiI: 0.82, fog: '#e9cfb2', fogD: 0.0006, fogH: 180, haze: 1.5,
      cloud: { cov: 0.55, soft: 0.24, scale: 0.75, k: 0.9, lit: [1.5, 1.14, 0.78], dark: [0.5, 0.46, 0.55] },
      look: { exp: 1.0, lift: 1.3, sat: 1.12, cool: [-0.014, 0.004, 0.026], warm: [1.07, 1.0, 0.9], con: 1.08, vig: 0.3, bloom: 0.12, glow: 1.15 } },
    // dusk: the sun just above the sea in the west, warm and low, the shade a clean blue rather than the lavender wash it
    // used to be (the sky fill was 1.75 strong and lilac, so every wall and cliff came out the same flat pink)
    dusk: { sun: [-0.74, 0.19, 0.44], sunCol: '#ffa868', sunI: 3.2, zenith: '#24407e', horizon: '#eea47a', ground: '#4c4450',
      hemiSky: '#93abc9', hemiGround: '#7d735c', hemiI: 0.95, fog: '#b9a0a0', fogD: 0.00058, fogH: 180, haze: 2,
      cloud: { cov: 0.47, soft: 0.3, scale: 0.6, k: 0.9, lit: [1.3, 0.68, 0.44], dark: [0.17, 0.17, 0.28] },
      look: { exp: 1.32, lift: 1.4, sat: 1.08, cool: [-0.018, 0.002, 0.034], warm: [1.08, 1.0, 0.88], con: 1.1, vig: 0.34, bloom: 0.16, glow: 1.0 } }
  };

  R.setAtmos = function (name) {
    var a = R.ATMOS[name] || R.ATMOS.afternoon; R.atmos = a; R.atmosName = name;
    R.sunDir.set(a.sun[0], a.sun[1], a.sun[2]).normalize();
    var u = R.skyU;
    u.uSunDir.value.copy(R.sunDir);
    u.uZenith.value.copy(RP.col(a.zenith)); u.uHorizon.value.copy(RP.col(a.horizon));
    u.uSunCol.value.copy(RP.col(a.sunCol)); u.uGround.value.copy(RP.col(a.ground)); u.uHaze.value = a.haze;
    var cu = R.cloudU, cl = a.cloud;
    cu.uCloud.value.set(cl.cov, cl.soft, cl.scale, cl.k); cu.uCloudLit.value.fromArray(cl.lit); cu.uCloudDark.value.fromArray(cl.dark);
    R.sun.color.copy(RP.col(a.sunCol)); R.sun.intensity = a.sunI;
    R.hemi.color.copy(RP.col(a.hemiSky)); R.hemi.groundColor.copy(RP.col(a.hemiGround)); R.hemi.intensity = a.hemiI;
    R.fog.color.copy(RP.col(a.fog)); R.fog.density = a.fogD;
    R.rimU.value.copy(R.hemi.color).multiplyScalar(a.hemiI * 0.34);
    var f = R.fogU.value, z = u.uZenith.value, hz = u.uHorizon.value, sc = u.uSunCol.value;
    f[0] = z.r; f[1] = z.g; f[2] = z.b; f[3] = hz.r; f[4] = hz.g; f[5] = hz.b;
    f[6] = sc.r * a.haze; f[7] = sc.g * a.haze; f[8] = sc.b * a.haze;
    f[9] = R.sunDir.x; f[10] = R.sunDir.y; f[11] = R.sunDir.z;
    f[12] = 0; f[13] = 1 / a.fogH; f[14] = 0;
    R.renderer.toneMappingExposure = a.look.exp * 0.8;   // (Low: with no shadows everything stands in full sun)
    if (R.post) R.post.look(a.look);
    // the reflection map, from the sky alone (glass, sea, metal); the sun's disc is dimmed in it, or every window and
    // car roof mirroring it turns into a white bloom
    var envScene = new T.Scene(), em = R.sky.material.clone();
    em.uniforms = Object.assign({}, R.skyU, R.cloudU, { uDisc: { value: 0.1 } });
    var sky2 = new T.Mesh(R.sky.geometry, em); sky2.scale.setScalar(100); envScene.add(sky2);
    if (R.envRT) R.envRT.dispose();
    R.envRT = R.pmrem.fromScene(envScene, 0.02);
    em.dispose();
    R.scene.environment = R.envRT.texture;
    if (RP.Sea) RP.Sea.atmos();
  };

  // the sun's shadow camera follows a point, snapped to shadow texels in light space so edges don't swim
  var _ax = new T.Vector3(), _ay = new T.Vector3();
  R.followSun = function (p) {
    var s = R.sun, D = R.sunDir;
    if (s.castShadow) {
      var size = (s.shadow.camera.right - s.shadow.camera.left) / R.q.shadow;
      _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize();
      var a = Math.round(p.dot(_ax) / size) * size, b = Math.round(p.dot(_ay) / size) * size, c = p.dot(D);
      s.target.position.copy(_ax).multiplyScalar(a).addScaledVector(_ay, b).addScaledVector(D, c);
    } else s.target.position.copy(p);
    s.position.copy(s.target.position).addScaledVector(D, 120);
    s.target.updateMatrixWorld();
    R.sky.position.copy(R.camera.position);
  };

  // ------------------------------------------------------------------ the HDR frame path (Medium, High)
  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function pass(frag, uniforms, add) {
    var m = new T.ShaderMaterial({ uniforms: uniforms, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false });
    if (add) { m.blending = T.AdditiveBlending; m.transparent = true; }
    return m;
  }
  var LEVELS = 5;
  function buildPost() {
    var P = R.post = {};
    var tri = new T.BufferGeometry();   // one triangle that covers the screen
    tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    P.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    P.quad = new T.Mesh(tri); P.quad.frustumCulled = false;
    P.scene = new T.Scene(); P.scene.add(P.quad);
    P.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: true, samples: R.q.msaa });
    P.bl = [];
    for (var i = 0; i < LEVELS; i++) P.bl.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));

    // bright pass: four taps, each weighted down by its own brightness (a Karis average, so one glinting texel can't
    // flicker into a big blob), then a soft knee: only what is brighter than a sunlit white wall counts
    P.pre = pass([
      'uniform sampler2D tA; uniform vec2 uPx; uniform float uGlow;',
      'vec3 s(vec2 o){ return min(texture2D(tA, vUv + o * uPx).rgb, vec3(60.0)); }',
      'float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }',
      'void main(){ vec3 a = s(vec2(-1.0, -1.0)), b = s(vec2(1.0, -1.0)), c = s(vec2(-1.0, 1.0)), d = s(vec2(1.0, 1.0));',
      '  float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d); vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);',
      '  float l = max(col.r, max(col.g, col.b)); gl_FragColor = vec4(col * smoothstep(uGlow * 0.55, uGlow * 1.6, l), 1.0); }'
    ].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() }, uGlow: { value: 1.5 } });
    P.down = pass([
      'uniform sampler2D tA; uniform vec2 uPx;',
      'void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0;',
      '  c += texture2D(tA, vUv + vec2(-1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(-1.0, 1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 1.0) * uPx).rgb;',
      '  gl_FragColor = vec4(c / 8.0, 1.0); }'
    ].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } });
    P.up = pass([   // a tent filter, added into the level above
      'uniform sampler2D tA; uniform vec2 uPx;',
      'void main(){ vec3 c = texture2D(tA, vUv + vec2(-1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, 1.0) * uPx).rgb;',
      '  gl_FragColor = vec4((c * 0.125 + texture2D(tA, vUv).rgb * 0.5) * 0.85, 1.0); }'
    ].join('\n'), { tA: { value: null }, uPx: { value: new T.Vector2() } }, true);

    P.fin = pass([
      'uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uPx; uniform float uAA; uniform float uSharp;',
      'uniform float uExp; uniform float uLift; uniform float uSat; uniform vec3 uCool; uniform vec3 uWarm; uniform float uCon; uniform float uVig; uniform float uBloom;',
      'uniform vec3 uFlash; uniform float uHurt; uniform float uLow; uniform float uTime;',
      'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
      'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
      'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
      // edge smoothing (FXAA) on HDR samples blended through a reversible curve, so one very bright texel doesn't
      // swamp its neighbours: canvas antialiasing never reaches a render target, and multisampling misses cut-out leaves
      'vec3 aaT(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }',
      'vec3 aaI(vec3 c){ return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-4); }',
      'vec3 scene(vec2 uv){',
      '  vec3 raw = texture2D(tA, uv).rgb; if (uAA < 0.5) return raw;',
      '  vec3 nw = aaT(texture2D(tA, uv + vec2(-1.0, -1.0) * uPx).rgb), ne = aaT(texture2D(tA, uv + vec2(1.0, -1.0) * uPx).rgb);',
      '  vec3 sw = aaT(texture2D(tA, uv + vec2(-1.0, 1.0) * uPx).rgb), se = aaT(texture2D(tA, uv + vec2(1.0, 1.0) * uPx).rgb);',
      '  float lM = luma(aaT(raw)), lNW = luma(nw), lNE = luma(ne), lSW = luma(sw), lSE = luma(se);',
      '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));',
      '  if (lMax - lMin < max(0.02, lMax * 0.11)) return raw;',
      '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));',
      '  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078)), -8.0, 8.0) * uPx;',
      '  vec3 a = 0.5 * (aaT(texture2D(tA, uv - dir / 6.0).rgb) + aaT(texture2D(tA, uv + dir / 6.0).rgb));',
      '  vec3 b = a * 0.5 + 0.25 * (aaT(texture2D(tA, uv - dir * 0.5).rgb) + aaT(texture2D(tA, uv + dir * 0.5).rgb));',
      '  float lB = luma(b); return aaI((lB < lMin || lB > lMax) ? a : b);',
      '}',
      'void main(){',
      '  vec2 d = vUv - 0.5; float r2 = dot(d, d);',
      '  vec3 c = scene(vUv);',
      '  { vec3 bl = (texture2D(tA, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tA, vUv - vec2(0.0, uPx.y)).rgb) * 0.25;',
      '    vec3 dd = c - bl; c = max(c + dd * uSharp * (1.0 - smoothstep(0.05, 0.3, length(dd))), 0.0); }',   // sharpen the flat parts only
      '  c += texture2D(tB, vUv).rgb * uBloom + uFlash;',
      '  c *= uExp * mix(uLift, 1.0, smoothstep(0.012, 0.09, luma(c)));',   // the dark part of the picture gets more light
      '  c = mix(vec3(luma(c)), c, uSat);',
      '  vec3 t = aces(c); float tl = luma(t);',
      '  t = mix(vec3(tl), t, 1.0 - 0.22 * smoothstep(0.6, 1.0, tl));',      // bright lights roll toward white, not neon
      '  t += uCool * (1.0 - smoothstep(0.0, 0.35, tl));',
      '  t *= mix(vec3(1.0), uWarm, smoothstep(0.45, 1.0, tl));',
      '  t = mix(t, vec3(luma(t)) * vec3(1.0, 0.92, 0.9), uLow * 0.55);',      // near death the colour drains away
      '  t *= 1.0 - uHurt * 0.45 * smoothstep(0.2, 0.6, r2 * 1.6);',
      '  t = mix(t, t * vec3(1.0, 0.3, 0.25), max(uHurt, uLow * 0.7) * 0.75 * smoothstep(0.15, 0.55, r2 * 1.6));',
      '  t = pow(max(t, 0.0), vec3(1.0 / 2.2));',
      '  t = clamp((t - 0.5) * uCon + 0.5, 0.0, 1.0); t = mix(t, t * t * (3.0 - 2.0 * t), 0.15);',
      '  t *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, sqrt(r2) * 1.2));',
      '  float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.03 * (1.0 - luma(t)) + 0.008);',   // grain, mostly in the darks; also dithers
      '  gl_FragColor = vec4(t, 1.0);',
      '}'
    ].join('\n'), {
      tA: { value: null }, tB: { value: null }, uPx: { value: new T.Vector2() }, uAA: { value: 1 }, uSharp: { value: 0.25 },
      uExp: { value: 1 }, uLift: { value: 1.3 }, uSat: { value: 1.1 }, uCool: { value: new T.Vector3() }, uWarm: { value: new T.Vector3(1, 1, 1) }, uCon: { value: 1.05 }, uVig: { value: 0.3 }, uBloom: { value: 0.12 },
      uFlash: { value: R.flash }, uHurt: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }
    });
    P.look = function (L) {
      var u = P.fin.uniforms;
      u.uExp.value = L.exp; u.uLift.value = L.lift; u.uSat.value = L.sat; u.uCool.value.fromArray(L.cool); u.uWarm.value.fromArray(L.warm);
      u.uCon.value = L.con; u.uVig.value = L.vig; u.uBloom.value = L.bloom;
      P.pre.uniforms.uGlow.value = 3.2 * L.glow / L.exp;   // a sunlit white wall is about 3 before exposure
    };
    P.size = function (w, h) {
      P.hdr.setSize(w, h);
      var bw = w, bh = h;
      for (var i = 0; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); P.bl[i].setSize(bw, bh); }
      P.w = w; P.h = h; P.fin.uniforms.uPx.value.set(1 / w, 1 / h);
      // drawn below the screen's own resolution (a dense screen past the preset's cap, or ../autores.js stepping down on
      // a slow laptop) the picture is stretched and goes soft: sharpen more the further below it is
      var css = (R.renderer.domElement.clientWidth || w) * (window.devicePixelRatio || 1);
      P.fin.uniforms.uSharp.value = 0.25 + (1 - Math.min(1, w / Math.max(1, css))) * 0.6;
    };
    P.blit = function (mat, target) { P.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(P.scene, P.cam); };
  }

  var _bs = new T.Vector2();
  R.draw = function (dt) {
    var r = R.renderer, P = R.post;
    r.info.reset();
    R.frame++;
    R.flash.multiplyScalar(Math.exp(-dt * 9));
    R.cloudU.uCloudT.value += dt;
    if (!P) { r.setRenderTarget(null); r.render(R.scene, R.camera); }
    else {
      // ../autores.js changes the drawing size by itself when frames drop: the targets follow it
      var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0);
      if (w !== P.w || h !== P.h) P.size(w, h);
      r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera);
      P.pre.uniforms.tA.value = P.hdr.texture; P.pre.uniforms.uPx.value.set(1 / w, 1 / h); P.blit(P.pre, P.bl[0]);
      for (var i = 1; i < LEVELS; i++) { P.down.uniforms.tA.value = P.bl[i - 1].texture; P.down.uniforms.uPx.value.set(1 / P.bl[i - 1].width, 1 / P.bl[i - 1].height); P.blit(P.down, P.bl[i]); }
      r.autoClear = false;
      for (i = LEVELS - 1; i > 0; i--) { P.up.uniforms.tA.value = P.bl[i].texture; P.up.uniforms.uPx.value.set(1 / P.bl[i].width, 1 / P.bl[i].height); P.blit(P.up, P.bl[i - 1]); }
      r.autoClear = true;
      var u = P.fin.uniforms;
      u.tA.value = P.hdr.texture; u.tB.value = P.bl[0].texture; u.uTime.value = (R.frame % 97) / 97; u.uHurt.value = R.hurt; u.uLow.value = R.low;
      P.blit(P.fin, null);
    }
    R.stats.calls = r.info.render.calls; R.stats.tris = r.info.render.triangles;
  };

  // one frame with every hidden thing shown, so shaders compile behind the loading screen and not mid-fight
  R.warm = function () {
    var hidden = [];
    R.scene.traverse(function (o) { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { R.renderer.compile(R.scene, R.camera); R.draw(0); } catch (e) { console.warn(e); }
    hidden.forEach(function (o) { o.visible = false; });
  };
})();
