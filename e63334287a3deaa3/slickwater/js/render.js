/*
 * Rendering (RP.R): the renderer and its quality presets, the sun, the grade by the time of day (R.LOOK) and the frame path (the
 * sky, its light and the haze are sky.js). Since December 2026 the frame path works the way Midnight Ops' does (ironveil/js/render.js):
 *
 *   scene -> one half-float (HDR) target, multisampled, with its depth kept as a texture
 *         -> contact shading at half size from that depth: corners, the foot of a wall, under a ledge, between leaves
 *         -> bloom: a Karis-averaged bright pass, a chain of five halvings, each added back into the one above
 *         -> one final pass: edge smoothing, a light sharpen, bloom, exposure with the dark part of the picture lifted
 *            (so shade stays readable without washing out the light), the ACES filmic curve with highlights drawn back
 *            toward neutral, a cool-shadow / warm-highlight grade, contrast, vignette, the hit and low-health edges, grain
 *
 * Every number a look needs is in R.LOOK: change it there, not in the shaders. Low has no post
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
    // pr: dots to a point (js/sharp.js goes below it when pictures come late, and on a phone's Low above it) · shadow: the size of the sun's shadow map close to the player · wide: the one for the whole
    // town (its size, how far it reaches each way in metres) · post: the HDR frame path · msaa: samples in its target · sea: sea detail · far: draw distance (m) ·
    // ao: samples of the contact shading (0: none) · lod: people's mid and far distances (m) · fol: foliage density · decals · particles · aniso: texture sharpness
    low:    { pr: 0.85, shadow: 0,    wide: null, post: false, msaa: 0, ao: 0, sea: 0, far: 12000, lod: [5, 13],  fol: 0.8,  decals: 40,  particles: 0.5, aniso: 4 },
    medium: { pr: 1.25, shadow: 1024, wide: [2048, 190], post: true,  msaa: 2, ao: 9, sea: 1, far: 12000, lod: [10, 28], fol: 1,    decals: 90,  particles: 0.8, aniso: 8 },
    high:   { pr: 1.5,  shadow: 2048, wide: [3072, 220], post: true,  msaa: 4, ao: 15, sea: 2, far: 12000, lod: [14, 40], fol: 1.0,  decals: 160, particles: 1, aniso: 16 }
  };

  var R = RP.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), frame: 0, stats: { calls: 0, tris: 0 },
    flash: new T.Vector3(),   // an added flash of light over the whole picture (explosions); it fades by itself
    hurt: 0, low: 0 };        // the red edge of a hit, and how near death (0..1): hud.js sets them

  // ------------------------------------------------------------------ renderer
  R.init = function (canvas) {
    var name = RP.settings.quality, qm = /[?&]q=(low|medium|high)/.exec(location.search);
    if (qm) name = qm[1];
    if (!Q[name]) name = RP.touch ? 'low' : 'medium';
    R.qname = name; R.q = Q[name];
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !R.q.post, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!RP.test });
    var least = R.q.pr * 0.55; RP.Sharp.init(r, { key: name, plain: R.q.pr, off: RP.test && !/[?&]sharp\b/.test(location.search), least: least, from: name === 'low' && RP.touch ? 1 : R.q.pr, most: name === 'low' ? RP.touch ? 1.7 : 1 : R.q.pr });
    R.aniso = Math.min(r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 4, R.q.aniso);
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.shadowMap.enabled = R.q.shadow > 0;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.info.autoReset = false;
    R.scene = new T.Scene();
    // Before each picture three.js works out where everything stands, and a scene as it comes makes it do so for the walls and streets as well. This one only does what moves
    // (matrixAutoUpdate, or matrixWorldNeedsUpdate set by whoever moved it or added it), and the people waiting out of sight (hundreds of bones) one picture in four:
    // who asks for a bone in between uses getWorldPosition, which works it out itself. tests/placed-check.js looks whether everything stands where it should.
    var add = T.Object3D.prototype.add, turn = 0; R.scene.matrixAutoUpdate = false;
    T.Object3D.prototype.add = function (o) { if (arguments.length === 1 && o) o.matrixWorldNeedsUpdate = true; return add.apply(this, arguments); };
    R.scene.updateMatrixWorld = function (force) {
      var c = this.children, i, o; if (force) return T.Object3D.prototype.updateMatrixWorld.call(this, force);
      for (turn++, i = 0; i < c.length; i++) { o = c[i]; if (o.visible || !o.isGroup || !((turn + i) & 3)) o.updateMatrixWorld(false); }
    };
    R.camera = new T.PerspectiveCamera(RP.TUNING.camFov, 1, 0.08, R.q.far);
    R.scene.add(R.camera);
    var sun = R.sun = new T.DirectionalLight(0xffffff, 2.4);
    sun.castShadow = R.q.shadow > 0;
    if (sun.castShadow) {
      sun.shadow.mapSize.set(R.q.shadow, R.q.shadow);
      var c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 260; c.layers.enable(2);   // (layer 2: light stand-ins that only cast shadows, see cars.js)
      sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035; shadowPicture(sun);
    }
    R.scene.add(sun); R.scene.add(sun.target);
    // the shadows of the whole town: a second light that gives no light. What it draws is on layer 1
    if (R.q.wide) {
      var wide = R.wide = new T.DirectionalLight(0xffffff, 0), wc = wide.shadow.camera;
      wide.castShadow = true; wide.shadow.mapSize.set(R.q.wide[0], R.q.wide[0]); wide.shadow.bias = -0.0002; wide.shadow.normalBias = 0.12;
      wide.shadow.autoUpdate = false; wc.near = 1; wc.far = 1700; wc.layers.set(1); shadowPicture(wide);
      R.scene.add(wide); R.scene.add(wide.target);
    }
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55);
    R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };   // the sky's sheen on cloth and hair (chars.js)
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);   // (turns the haze on in every material; what it looks like is sky.js's)
    RP.CityLight.init();
    RP.Sky.patchFog();
    patchSun();
    RP.Sky.build();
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

  // Low draws straight to the canvas, so the final pass's own steps, with an average of the grades, run inside every
  // material as three's custom tone mapping: a few sums a pixel, no extra pass
  function lowToneMapping() {
    var tm = [
      'vec3 CustomToneMapping( vec3 color ) {',
      '\tfloat pk = floor( toneMappingExposure / 8.0 ); vec3 x = color * ( toneMappingExposure - pk * 8.0 ); pk /= 63.0; float l0 = dot( x, vec3( 0.2126, 0.7152, 0.0722 ) );',
      '\tx *= mix( mix( 1.35, 1.05, pk ), 1.0, smoothstep( 0.012, 0.09, l0 ) ); x = max( mix( vec3( l0 ), x, mix( 1.08, 0.91, pk ) ), 0.0 );',
      '\tfloat m = max( x.r, max( x.g, x.b ) ); vec4 y = vec4( x, m ), k = clamp( ( y * ( 2.51 * y + 0.03 ) ) / ( y * ( 2.43 * y + 0.59 ) + 0.14 ), 0.0, 1.0 );',
      '\tvec3 c = mix( k.rgb, x / max( m, 1e-5 ) * k.a, 0.4 ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );',
      '\tc = mix( vec3( l ), c, 1.0 - 0.22 * smoothstep( 0.6, 1.0, l ) ); c += vec3( -0.003, 0.002, 0.008 ) * ( 1.0 - pk ) * ( 1.0 - smoothstep( 0.0, 0.35, l ) );',
      '\tc *= mix( vec3( 1.0 ), mix( vec3( 1.04, 1.0, 0.95 ), vec3( 1.0 ), pk ), smoothstep( 0.45, 1.0, l ) );',
      '\tc = sqrt( max( c, 0.0 ) ); vec3 f = c * 0.5; c = ( c - 0.5 ) * mix( 1.05, 1.18, pk ) + 0.5; c = clamp( mix( c, 0.5 * ( c + f + sqrt( ( c - f ) * ( c - f ) + 0.0006 ) ), pk ), 0.0, 1.0 ); c *= c;',   // (the contrast, on the picture as seen: a square root stands in for the screen's curve)
      '\treturn clamp( c, 0.0, 1.0 );',
      '}'].join('\n');
    var tp = T.ShaderChunk.tonemapping_pars_fragment, ti = tp.indexOf('vec3 CustomToneMapping'), te = ti >= 0 ? tp.indexOf('}', ti) : -1;
    if (te > 0) { T.ShaderChunk.tonemapping_pars_fragment = tp.slice(0, ti) + tm + tp.slice(te + 1); R.renderer.toneMapping = T.CustomToneMapping; }
  }

  // ------------------------------------------------------------------ the sun
  // Two shadow maps: a sharp one over a square 34 m each way round the player, drawn every frame, and a wide one over
  // the whole neighbourhood (R.q.wide), drawn again only when the player has gone some way: without it the hillside
  // town has no shadows and looks flat. sunShade() reads the sharp one and goes over to the wide one across its last
  // fifth, so no line travels with you. The sun is the only light of its kind, so three's loop over them is replaced;
  // a material may define SUN_SHADE (it has read sunShade() already) and SUN_PART, a share of the sun it works out itself (openings.js)
  // three.js gives every shadow a picture in full colour beside the distances (36 MB for 3072 x 3072) that nobody ever looks at: one byte a point will do
  function shadowPicture(light) {
    var n = light.shadow.mapSize.x, m = light.shadow.map = new T.WebGLRenderTarget(n, n, { format: T.RedFormat, generateMipmaps: false }), d = m.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType);
    d.format = T.DepthFormat; d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; d.name = 'shadows'; light.shadow.camera.updateProjectionMatrix();
    R.renderer.initRenderTarget(m);   // (on the card from the start: the leaves are tried out before the first shadow is drawn)
  }
  function patchSun() {
    var SC = T.ShaderChunk, lf = SC.lights_fragment_begin, a = lf.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = lf.indexOf('#endif', lf.indexOf('#pragma unroll_loop_end', a)) + 6;
    SC.lights_fragment_begin = lf.slice(0, a) + [
      '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
      '\tgetDirectionalLightInfo( directionalLights[ 0 ], directLight );',
      '\t#ifdef SUN_SHADE',
      '\t\tdirectLight.color *= SUN_SHADE;',
      '\t#elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0',
      '\t\tif ( receiveShadow ) directLight.color *= sunShade();',
      '\t#endif',
      '\t#ifdef USE_FOG',
      '\t#ifdef CITY_N',
      '\t\tdirectLight.color *= citySun( cameraPosition + vFogDir, CITY_N );',
      '\t#else',
      '\t\tdirectLight.color *= citySun( cameraPosition + vFogDir, vec3( 0.0 ) );',
      '\t#endif',
      '\t#endif',
      '\t#ifdef SUN_PART',
      '\t\tdirectLight.color *= SUN_PART;',
      '\t#endif',
      '\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
      '#endif'].join('\n') + lf.slice(b);
    var one = function (i) { return 'getShadow( directionalShadowMap[ ' + i + ' ], directionalLightShadows[ ' + i + ' ].shadowMapSize, 1.0, directionalLightShadows[ ' + i + ' ].shadowBias, directionalLightShadows[ ' + i + ' ].shadowRadius, vDirectionalShadowCoord[ ' + i + ' ] )'; };
    SC.shadowmap_pars_fragment += [
      '',
      '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0',
      'float sunShade() {',
      '\tvec2 e = abs( vDirectionalShadowCoord[ 0 ].xy - 0.5 ) * 2.0; float k = smoothstep( 0.8, 1.0, max( e.x, e.y ) ), s = 1.0;',
      '\tif ( k < 1.0 ) s = ' + one(0) + ';',
      '\t#if NUM_DIR_LIGHT_SHADOWS > 1',
      '\tif ( k > 0.0 ) { e = abs( vDirectionalShadowCoord[ 1 ].xy - 0.5 ) * 2.0; float f = smoothstep( 0.86, 1.0, max( e.x, e.y ) ), w = 1.0; if ( f < 1.0 ) w = ' + one(1) + '; s = mix( s, mix( w, 1.0, f ), k ); }',
      '\t#else',
      '\ts = mix( s, 1.0, k );',
      '\t#endif',
      '\treturn s;',
      '}',
      '#endif'].join('\n');
  }

  // ------------------------------------------------------------------ the grade
  // How bright things are is the sky's business (sky.js: the day's light and the eye that follows it). This is the film:
  // R.LOOK, by the height of the sun in degrees. exp exposure, lift how much the dark part of the picture is raised, sat
  // saturation, cool added to the shadows, warm multiplied into the highlights, con contrast, vig vignette, bloom (its
  // strength) and glow (how bright a thing must be, in sunlit white walls, to bloom)
  var K = ['exp', 'lift', 'sat', 'con', 'vig', 'bloom', 'glow', 'hue'];
  R.LOOK = [
    [-9, { exp: 1.05, lift: 1.35, sat: 1.06, cool: [-0.002, 0.002, 0.010], warm: [1.03, 1.0, 0.96], con: 1.08, vig: 0.26, bloom: 0.2, glow: 1.0, hue: 0.45 }],
    [-4, { exp: 1.18, lift: 1.15, sat: 1.08, cool: [-0.004, 0.001, 0.014], warm: [1.04, 1.0, 0.95], con: 1.08, vig: 0.26, bloom: 0.18, glow: 1.1, hue: 0.45 }],
    [1, { exp: 1.08, lift: 1.15, sat: 1.08, cool: [-0.004, 0.002, 0.012], warm: [1.05, 1.0, 0.93], con: 1.08, vig: 0.24, bloom: 0.14, glow: 1.4, hue: 0.45 }],
    [12, { exp: 0.92, lift: 1.3, sat: 1.08, cool: [-0.004, 0.002, 0.010], warm: [1.04, 1.0, 0.95], con: 1.05, vig: 0.22, bloom: 0.12, glow: 1.5, hue: 0.4 }],
    [35, { exp: 0.86, lift: 1.4, sat: 1.08, cool: [-0.002, 0.002, 0.006], warm: [1.0, 1.0, 1.0], con: 1.035, vig: 0.2, bloom: 0.1, glow: 1.6, hue: 0.35 }]
  ];
  var _look = { cool: [0, 0, 0], warm: [1, 1, 1] };
  R.look = _look;
  // Daylight out of doors has more punch than the table says: beside photographs of the same corners (tools/photos/pairs.py tone) ours was milky, its darkest tenth
  // at .41 where theirs is at .32. So by day the lift goes and the contrast grows, but not under rain clouds, not indoors and not in the evening. [lift, contrast]
  // (the contrast goes channel by channel and so makes every colour stronger too: tan walls lost a fifth of their blue. A sixth of the colour goes again)
  R.PUNCH = [0.88, 1.225]; R.punch = 0;
  R.grade = function (el, W) {   // (called by RP.Sky.update)
    var L = R.LOOK, i = 1, j, a, b, k; while (i < L.length - 1 && el > L[i][0]) i++;
    k = Math.max(0, Math.min(1, (el - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); a = L[i - 1][1]; b = L[i][1];
    for (j = 0; j < K.length; j++) _look[K[j]] = a[K[j]] + (b[K[j]] - a[K[j]]) * k;
    for (j = 0; j < 3; j++) { _look.cool[j] = a.cool[j] + (b.cool[j] - a.cool[j]) * k; _look.warm[j] = a.warm[j] + (b.warm[j] - a.warm[j]) * k; }
    if (W && W.grade) W.grade(_look); k = Math.max(0, Math.min(1, (el - 2) / 12)); R.punch = k * k * (3 - 2 * k) * (1 - Math.min(1, 1.45 * RP.Sky.cloud.gloom)); for (j = 0; j < 3; j++) _look.cool[j] *= 1 - R.punch;
    if (R.post) R.post.look(_look);
  };
  // the old names for a time of day, for scenes that ask for one: they set the clock
  var NAMED = { afternoon: 15.5, golden: 19.3, dusk: 20.6, night: 23 };
  R.setAtmos = function (name) { if (RP.Clock && RP.Clock.set) RP.Clock.set(NAMED[name] == null ? NAMED.afternoon : NAMED[name]); };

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
    if (R.wide) wideSun(p);
    RP.Sky.dome.position.copy(R.camera.position);
  };

  // The wide map stays where it is until the player is 45 m from its middle (or the time of day changes). Seen from a low
  // sun level ground is foreshortened, so the map is less tall than wide, with room for the hills (they reach about 150 m)
  var _wp = new T.Vector3(1e9, 0, 0), _wd = new T.Vector3(), _wm = new T.Vector3();
  function wideSun(p) {
    var D = R.sunDir, w = R.wide, dx = p.x - _wp.x, dz = p.z - _wp.z;
    if (dx * dx + dz * dz < 2025 && _wd.dot(D) > 0.99998) return;
    _wp.copy(p); _wd.copy(D);
    var X = R.q.wide[1], Y = X * D.y + 85 * Math.sqrt(1 - D.y * D.y), c = w.shadow.camera, sx = 2 * X / R.q.wide[0], sy = 2 * Y / R.q.wide[0];
    c.left = -X; c.right = X; c.top = Y; c.bottom = -Y; c.updateProjectionMatrix();
    _wm.copy(p); _wm.y += 45;
    _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize();
    var a = Math.round(_wm.dot(_ax) / sx) * sx, b = Math.round(_wm.dot(_ay) / sy) * sy;
    w.target.position.copy(_ax).multiplyScalar(a).addScaledVector(_ay, b).addScaledVector(D, _wm.dot(D));
    w.position.copy(w.target.position).addScaledVector(D, 800);
    w.target.updateMatrixWorld();
    if (RP.Flora && RP.Flora.wideSun) RP.Flora.wideSun(_ax, _ay, a, b, X, Y);
    w.shadow.needsUpdate = true; R.wideDraws = (R.wideDraws || 0) + 1;
  }

  // ------------------------------------------------------------------ the HDR frame path (Medium, High)
  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function pass(frag, uniforms, add) {
    var m = new T.ShaderMaterial({ uniforms: uniforms, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false });
    if (add) { m.blending = T.AdditiveBlending; m.transparent = true; }
    return m;
  }
  // ------------------------------------------------------------------ contact shading
  // How much of the sky each spot can't see because something stands within a metre or two of it, from the depth picture
  // alone (after McGuire's scalable ambient obscurance): a spiral of samples round each pixel, at half size, two blurs
  // that stop at edges, and the final pass spreads the result over the full-size picture along the same edges. It only
  // takes away light from the sky and off the walls, so the final pass lets most of it go again in full sun.
  // uV: half the picture's width and height one metre away · uNF: near, far
  var DEPTH = 'uniform sampler2D tD; uniform vec2 uV; uniform vec2 uNF; float dist(vec2 uv){ return uNF.x * uNF.y / (uNF.y - (uNF.y - uNF.x) * texture2D(tD, uv).x); }\n';
  function buildAO(P, dt) {
    var o = { type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    P.aoA = new T.WebGLRenderTarget(4, 4, o); P.aoB = new T.WebGLRenderTarget(4, 4, o);
    P.aoU = { tD: { value: dt }, uV: { value: new T.Vector2(1, 1) }, uS: { value: new T.Vector2() }, uNF: { value: new T.Vector2(0.08, 650) } };
    P.ao = pass(DEPTH + [
      'uniform vec2 uPx; uniform vec2 uHp; uniform vec2 uR; uniform float uK; uniform vec3 uT;',
      // (from the middle of a depth texel, or a wall seen edge-on speckles)
      'uniform vec2 uS; vec3 pos(vec2 uv){ uv = (floor(uv / uPx) + 0.5) * uPx; float z = dist(uv); return vec3((uv * 2.0 - 1.0 + uS) * uV * z, z); }',
      'void main(){',
      '  vec2 c = vUv + 0.25 * uPx; vec3 p = pos(c); if (p.z > 420.0) { gl_FragColor = vec4(1.0, p.z, 0.0, 1.0); return; }',
      // the surface's own direction, from whichever neighbours lie on it
      '  vec3 l = p - pos(c - vec2(uPx.x, 0.0)), r = pos(c + vec2(uPx.x, 0.0)) - p, d = p - pos(c - vec2(0.0, uPx.y)), u = pos(c + vec2(0.0, uPx.y)) - p;',
      '  vec3 n = normalize(cross(abs(d.z) < abs(u.z) ? d : u, abs(l.z) < abs(r.z) ? l : r));',
      '  float R = uR.x + uR.y * p.z, near = 1.9 / R, rp = min(R / (p.z * 2.0 * uV.y * uHp.y), 90.0), bias = 0.008 + 0.0016 * p.z, sum = 0.0, R2 = R * R;',
      '  float a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));',
      '  for (int i = 0; i < AO_N; i++) {',
      '    float t = (float(i) + 0.6) / float(AO_N), a = a0 + float(i) * 2.39996; vec2 q = c + vec2(cos(a), sin(a)) * (rp * t * sqrt(t) + 1.0) * uHp;',
      '    vec3 v = pos(q) - p; float vv = dot(v, v), f = max(R2 - vv, 0.0) / R2;',
      '    sum += f * f * max((dot(v, n) - bias) / (0.02 + vv), 0.0) * (1.0 - smoothstep(uT.x, uT.y, -v.z * near));',
      '  }',
      '  if (min(min(abs(l.z), abs(r.z)), min(abs(d.z), abs(u.z))) * near > uT.z) sum = 0.0;',
      '  float ao = 1.0 - uK * R * sum / float(AO_N); ao = ao > 0.5 ? ao : 0.5 * exp((ao - 0.5) * 2.0);',   // (never quite black)
      '  gl_FragColor = vec4(mix(ao, 1.0, smoothstep(180.0, 420.0, p.z)), p.z, 0.0, 1.0);',
      '}'
    ].join('\n'), Object.assign({ uPx: { value: new T.Vector2() }, uHp: { value: new T.Vector2() }, uR: { value: new T.Vector2(1.9, 0.016) }, uK: { value: 1.35 }, uT: { value: new T.Vector3(0.3, 1.0, 0.35) } }, P.aoU));
    P.ao.defines = { AO_N: R.q.ao };
    P.aoBlur = pass([
      'uniform sampler2D tA; uniform vec2 uDir;',
      'void main(){ vec2 c = texture2D(tA, vUv).rg; float s = c.r * 0.28, w = 0.28, k = 14.0 / (0.25 + c.g);',
      '  for (int i = 1; i <= 3; i++) { float g = i == 1 ? 0.22 : i == 2 ? 0.14 : 0.07; for (int j = -1; j <= 1; j += 2) { vec2 q = texture2D(tA, vUv + uDir * float(i * j)).rg; float e = g * max(0.0, 1.0 - abs(q.g - c.g) * k); s += q.r * e; w += e; } }',
      '  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }'
    ].join('\n'), { tA: { value: null }, uDir: { value: new T.Vector2() } });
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
    var dt = new T.DepthTexture(4, 4, T.UnsignedIntType); dt.minFilter = dt.magFilter = T.NearestFilter;
    P.hdr = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: true, samples: R.q.msaa, depthTexture: dt });
    buildAO(P, dt);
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
      'uniform float uExp; uniform float uLift; uniform float uSat; uniform vec3 uCool; uniform vec3 uWarm; uniform float uCon; uniform float uVig; uniform float uBloom; uniform float uHue;',
      'uniform vec3 uFlash; uniform float uHurt; uniform float uLow; uniform float uTime;',
      DEPTH, 'uniform sampler2D tAO; uniform vec2 uHp; uniform float uAO;',
      // the half-size shading spread along the edges of the full-size picture: of the four nearest, those at this depth
      'float contact(){ float z = dist(vUv), s = 0.0, w = 0.0, k = 10.0 / (0.25 + z); vec2 p = vUv / uHp - 0.5, i = floor(p), f = p - i;',
      '  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 o = vec2(float(x), float(y)), q = texture2D(tAO, (i + o + 0.5) * uHp).rg, b = mix(1.0 - f, f, o); float e = b.x * b.y * max(0.002, 1.0 - abs(q.g - z) * k) + 1e-5; s += q.r * e; w += e; }',
      '  return s / w; }',
      'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
      'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
      'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
      // edge smoothing (FXAA) on HDR samples blended through a reversible curve, so one very bright texel doesn't
      // swamp its neighbours: canvas antialiasing never reaches a render target, and multisampling misses cut-out leaves
      'vec3 aaT(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }',
      'vec3 aaI(vec3 c){ return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-4); }',
      // it walks along an edge to where it ends and shifts the sample by how far along this pixel is; (a fixed blur along
      // the edge is longer than a far-off window is wide, and turned every lit one into an X)
      'float lumAt(vec2 uv){ return luma(aaT(texture2D(tA, uv).rgb)); }',
      'vec3 scene(vec2 uv){',
      '  vec3 raw = texture2D(tA, uv).rgb; if (uAA < 0.5) return raw;',
      '  float m = luma(aaT(raw)), n = lumAt(uv + vec2(0.0, uPx.y)), s = lumAt(uv - vec2(0.0, uPx.y)), e = lumAt(uv + vec2(uPx.x, 0.0)), w = lumAt(uv - vec2(uPx.x, 0.0));',
      '  float lo = min(m, min(min(n, s), min(e, w))), hi = max(m, max(max(n, s), max(e, w))), ct = hi - lo; if (ct < max(0.012, hi * 0.10)) return raw;',
      '  float ne = lumAt(uv + uPx), sw = lumAt(uv - uPx), nw = lumAt(uv + vec2(-uPx.x, uPx.y)), se = lumAt(uv + vec2(uPx.x, -uPx.y));',
      '  float eh = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e), ev = abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m) + abs(sw + se - 2.0 * s); bool hz = eh >= ev;',
      '  float l1 = hz ? s : w, l2 = hz ? n : e, g1 = abs(l1 - m), g2 = abs(l2 - m), st = hz ? uPx.y : uPx.x, av; if (g1 >= g2) { st = -st; av = 0.5 * (l1 + m); } else av = 0.5 * (l2 + m);',
      '  vec2 c = uv + (hz ? vec2(0.0, st) : vec2(st, 0.0)) * 0.5, o = hz ? vec2(uPx.x, 0.0) : vec2(0.0, uPx.y), p1 = c, p2 = c; float g = max(g1, g2) * 0.25, e1 = 0.0, e2 = 0.0; bool d1 = false, d2 = false;',
      '  for (int i = 0; i < 7; i++) { float k = i < 2 ? 1.0 : i < 5 ? 2.0 : 4.0; if (!d1) { p1 -= o * k; e1 = lumAt(p1) - av; d1 = abs(e1) >= g; } if (!d2) { p2 += o * k; e2 = lumAt(p2) - av; d2 = abs(e2) >= g; } if (d1 && d2) break; }',
      // (an edge that turns the same way at both ends is the side of a box, not a staircase: smoothing it would round the corners)
      '  float a1 = hz ? uv.x - p1.x : uv.y - p1.y, a2 = hz ? p2.x - uv.x : p2.y - uv.y; bool near1 = a1 < a2; bool good = ((near1 ? e1 : e2) < 0.0) != (m < av) && ((e1 < 0.0) != (e2 < 0.0) || a1 + a2 < 3.0 * abs(hz ? uPx.x : uPx.y));',
      '  float off = good ? 0.5 - min(a1, a2) / (a1 + a2) : 0.0, sub = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m) / ct, 0.0, 1.0); sub = smoothstep(0.0, 1.0, sub); off = max(off, sub * sub * 0.5);',
      '  return aaI(aaT(texture2D(tA, uv + (hz ? vec2(0.0, st) : vec2(st, 0.0)) * off).rgb));',
      '}',
      'void main(){',
      '  vec2 d = vUv - 0.5; float r2 = dot(d, d);',
      '  vec3 c = scene(vUv);',
      '  { vec3 bl = (texture2D(tA, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tA, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tA, vUv - vec2(0.0, uPx.y)).rgb) * 0.25;',
      '    vec3 dd = c - bl; c = max(c + dd * uSharp * (1.0 - smoothstep(0.05, 0.3, length(dd))), 0.0); }',   // sharpen the flat parts only
      '  if (uAO > 0.0) { float ao = mix(1.0, contact(), uAO); c *= mix(ao, 1.0, 0.65 * smoothstep(0.25, 1.1, luma(c))); }',
      '  c += texture2D(tB, vUv).rgb * uBloom + uFlash;',
      '  c *= uExp * mix(uLift, 1.0, smoothstep(0.012, 0.09, luma(c)));',   // the dark part of the picture gets more light
      '  c = mix(vec3(luma(c)), c, uSat);',
      '  float mx = max(c.r, max(c.g, c.b)); vec3 t = mix(aces(c), c / max(mx, 1e-5) * aces(vec3(mx)), uHue); float tl = luma(t);',   // (channel by channel an orange evening burns out to lemon yellow)
      '  t = mix(vec3(tl), t, 1.0 - 0.22 * smoothstep(0.6, 1.0, tl));',      // bright lights roll toward white, not neon
      '  t += uCool * (1.0 - smoothstep(0.0, 0.35, tl));',
      '  t *= mix(vec3(1.0), uWarm, smoothstep(0.45, 1.0, tl));',
      '  t = mix(t, vec3(luma(t)) * vec3(1.0, 0.92, 0.9), uLow * 0.55);',      // near death the colour drains away
      '  t *= 1.0 - uHurt * 0.45 * smoothstep(0.2, 0.6, r2 * 1.6);',
      '  t = mix(t, t * vec3(1.0, 0.3, 0.25), max(uHurt, uLow * 0.7) * 0.75 * smoothstep(0.15, 0.55, r2 * 1.6));',
      '  t = pow(max(t, 0.0), vec3(1.0 / 2.2));',
      // (the day's strong contrast would cut everything under .09 to black, dark bronze and wet stone with it: a soft foot keeps half of what they had)
      '  { vec3 a = (t - 0.5) * uCon + 0.5, b = t * 0.5; t = clamp(mix(a, 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.0006)), smoothstep(1.06, 1.2, uCon)), 0.0, 1.0); } t = mix(t, t * t * (3.0 - 2.0 * t), 0.15);',
      '  t *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, sqrt(r2) * 1.2));',
      '  float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.016 * (1.0 - luma(t)) + 0.008);',   // grain, mostly in the darks; also dithers
      '  gl_FragColor = vec4(t, 1.0);',
      '}'
    ].join('\n'), {
      tD: P.aoU.tD, uV: P.aoU.uV, uNF: P.aoU.uNF, tAO: { value: P.aoA.texture }, uHp: { value: new T.Vector2() }, uAO: { value: R.q.ao ? 1 : 0 },
      tA: { value: null }, tB: { value: null }, uPx: { value: new T.Vector2() }, uAA: { value: 1 }, uSharp: { value: 0.25 },
      uExp: { value: 1 }, uLift: { value: 1.3 }, uSat: { value: 1.1 }, uCool: { value: new T.Vector3() }, uWarm: { value: new T.Vector3(1, 1, 1) }, uCon: { value: 1.05 }, uVig: { value: 0.3 }, uBloom: { value: 0.12 }, uHue: { value: 0.35 },
      uFlash: { value: R.flash }, uHurt: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }
    });
    P.look = function (L) {
      var u = P.fin.uniforms;
      u.uExp.value = L.exp; u.uLift.value = L.lift; u.uSat.value = L.sat; u.uCool.value.fromArray(L.cool); u.uWarm.value.fromArray(L.warm);
      u.uHue.value = L.hue == null ? 0.35 : L.hue; u.uCon.value = L.con; u.uVig.value = L.vig; u.uBloom.value = L.bloom;
      P.pre.uniforms.uGlow.value = 1.6 * L.glow / L.exp;   // a sunlit white wall is about 1 before exposure
    };
    P.size = function (w, h) {
      P.hdr.setSize(w, h);
      var bw = w, bh = h;
      for (var i = 0; i < LEVELS; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); P.bl[i].setSize(bw, bh); }
      P.w = w; P.h = h; P.fin.uniforms.uPx.value.set(1 / w, 1 / h);
      var aw = Math.max(2, w >> 1), ah = Math.max(2, h >> 1); P.aoA.setSize(aw, ah); P.aoB.setSize(aw, ah);
      P.ao.uniforms.uPx.value.set(1 / w, 1 / h); P.ao.uniforms.uHp.value.set(1 / aw, 1 / ah); P.fin.uniforms.uHp.value.set(1 / aw, 1 / ah);
      // drawn below the screen's own resolution (a dense screen past the preset's cap, or js/sharp.js stepping down on
      // a slow laptop) the picture is stretched and goes soft: sharpen more the further below it is
      var css = (R.renderer.domElement.clientWidth || w) * (window.devicePixelRatio || 1);
      P.fin.uniforms.uSharp.value = 0.25 + (1 - Math.min(1, w / Math.max(1, css))) * 0.6;
    };
    P.blit = function (mat, target) { P.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(P.scene, P.cam); };
  }

  var _bs = new T.Vector2();
  R.draw = function (dt) {
    var r = R.renderer, P = R.post;
    r.info.reset(); R.stats.wide = !!(R.wide && R.wide.shadow.needsUpdate);   // (this picture also draws the wide shadow map, which happens every 45 m: not what a frame costs)
    R.frame++;
    R.flash.multiplyScalar(Math.exp(-dt * 9));
    RP.Sky.rooms(R.camera.position, dt);
    var ce = R.camera.matrixWorld.elements, eye = (_look.exp || 1) * (1 + 0.55 * RP.Sky.inside) * (1 + 0.22 * (RP.Sky.under || 0) * (1 - RP.Sky.inside)); if (RP.CityLight && RP.CityLight.eye) eye *= 1 + (RP.CityLight.eye(R.camera.position, -ce[8], -ce[10], dt) - 1) * (1 - RP.Sky.inside); eye *= RP.settings.bright || 1; var pk = R.punch * (1 - RP.Sky.inside);   // (bright: Settings > Screen > Brightness)
    if (P) { var fu = P.fin.uniforms; fu.uExp.value = eye; fu.uLift.value = _look.lift + (R.PUNCH[0] - _look.lift) * pk; fu.uCon.value = _look.con + (R.PUNCH[1] - _look.con) * pk; fu.uSat.value = _look.sat * (1 - 0.16 * pk); } else r.toneMappingExposure = Math.min(7.9, eye * 0.9) + 8 * Math.round(pk * 63);   // (Low has no final pass: the punch rides along in whole eights)
    if (!P) { r.setRenderTarget(null); r.render(R.scene, R.camera); }
    else {
      // js/sharp.js changes the drawing size by itself when frames drop: the targets follow it
      var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0);
      if (w !== P.w || h !== P.h) P.size(w, h);
      r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera);
      if (P.fin.uniforms.uAO.value > 0) {
        var cam = R.camera, pe = cam.projectionMatrix.elements; P.aoU.uV.value.set(1 / pe[0], 1 / pe[5]); P.aoU.uS.value.set(pe[8], pe[9]); P.aoU.uNF.value.set(cam.near, cam.far);
        P.blit(P.ao, P.aoA);
        P.aoBlur.uniforms.tA.value = P.aoA.texture; P.aoBlur.uniforms.uDir.value.set(1 / P.aoA.width, 0); P.blit(P.aoBlur, P.aoB);
        P.aoBlur.uniforms.tA.value = P.aoB.texture; P.aoBlur.uniforms.uDir.value.set(0, 1 / P.aoA.height); P.blit(P.aoBlur, P.aoA);
      }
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

  // What loading waits for longest are the card's programs: a big one takes the driver up to a second, and to draw with it is to wait for it, one after the other. So behind the
  // loading screen and the dark they are asked for first and drawn with when they are there: the driver builds several side by side (KHR_parallel_shader_compile; without it nothing changes).
  //   R.ahead(things)   asks for the next of what these need, MANY at a time, and says how many are still being built. null: what the camera sees now
  //   R.brew()          while the title is up: two at a time of all there is, seen or not, so that less is left to wait for after New game (main.js calls it; true while there is something to do)
  var MANY = 16, asked = new Set(), flying = [], _fr = new T.Frustum(), _pm = new T.Matrix4();
  function kind(o, m) { return m.uuid + (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : '') + (o.isBatchedMesh ? 'b' : ''); }
  function needs(o) { return [].concat(o.material).filter(function (m) { return m && !asked.has(kind(o, m)); }); }
  function drawn(o) { return (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material; }
  R.ahead = function (L, most) {
    var r = R.renderer, go = [], i, was; if (R.ahead.off || !r.extensions.has('KHR_parallel_shader_compile')) return 0;
    flying = flying.filter(function (m) { var p = r.properties.get(m).currentProgram; return p && !p.isReady(); }); most = most || MANY; if (flying.length >= most) return flying.length;
    if (!L) { L = []; R.camera.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(R.camera.projectionMatrix, R.camera.matrixWorldInverse)); R.scene.traverseVisible(function (o) { if (drawn(o) && o.layers.test(R.camera.layers) && needs(o).length && (!o.frustumCulled || _fr.intersectsObject(o))) L.push(o); }); }
    for (i = 0; i < L.length && flying.length < most; i++) { var N = needs(L[i]); if (!N.length) continue; N.forEach(function (m) { asked.add(kind(L[i], m)); flying.push(m); }); go.push(L[i]); }
    if (go.length) { was = r.getRenderTarget(); try { r.setRenderTarget(R.post && R.post.hdr || null); r.compile({ traverse: function (f) { go.forEach(f); }, traverseVisible: function () {} }, R.camera, R.scene); } catch (e) { console.warn(e); flying = []; } r.setRenderTarget(was); }
    return flying.length;
  };

  R.brew = function () { var L = []; if (R.ahead.off || !R.renderer.extensions.has('KHR_parallel_shader_compile')) return false; R.scene.traverse(function (o) { if (drawn(o) && needs(o).length) L.push(o); }); return R.ahead(L, 2) > 0 || L.length > 0; };

  // one frame with every hidden thing shown, so shaders compile behind the loading screen and not mid-fight
  // Everything there is to draw is made ready for the card while the picture is dark: a few materials at a time, so that the page goes on living meanwhile
  // (all in one go it stood still for 3 to 10 s). tell(done, all): how far it is. A promise
  R.warm = function (tell) {
    var r = R.renderer, gl = r.getContext(), hidden = [], groups = new Map(), all = [], px = new Uint8Array(4), H = R.post && R.post.hdr || null;
    R.scene.traverse(function (o) {
      if (!drawn(o)) return;
      var k = [].concat(o.material).map(function (m) { return m.uuid; }).join() + (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : '') + (o.isBatchedMesh ? 'b' : ''), g = groups.get(k); if (!g) groups.set(k, g = []); g.push(o); all.push([o, o.layers.mask]);
    });
    if (RP.Night && RP.Night.warm) RP.Night.warm();
    var L = Array.from(groups.values()), n = L.length, i = 0, size = 6, one = L.map(function (g) { return g[0]; }), had = 0, since = performance.now();
    function some() {   // these few alone, drawn for good (the one pixel read back waits until the card is done with them)
      var part = L.slice(i, i += size), t0 = performance.now(); hidden = []; R.scene.traverse(function (o) { if (!o.visible) { hidden.push(o); o.visible = true; } }); all.forEach(function (q) { q[1] = q[0].layers.mask; q[0].layers.mask = 0; });
      part.forEach(function (g) { g.forEach(function (o) { o._warm = true; }); g.cull = g[0].frustumCulled; g[0].frustumCulled = false; });   // (one of each also when it lies outside the picture: else it would be made ready at the first turn of the head)
      all.forEach(function (q) { if (q[0]._warm) { q[0].layers.mask = q[1]; q[0]._warm = undefined; } });
      var was = r.getRenderTarget(); try { r.setRenderTarget(H); r.render(R.scene, R.camera); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } catch (e) { console.warn(e); } r.setRenderTarget(was);
      all.forEach(function (q) { q[0].layers.mask = q[1]; }); part.forEach(function (g) { g[0].frustumCulled = g.cull; }); hidden.forEach(function (o) { o.visible = false; });
      var ms = performance.now() - t0; size = ms > 700 ? Math.max(2, size >> 1) : ms < 200 ? Math.min(24, size * 2) : size;
    }
    return new Promise(function (ok) { (function on() {
      // (first all programs, then a picture of each thing: half the way each. 20 s without a new one: draw all the same)
      if (!i && R.ahead(one)) { var k = one.filter(function (o) { return !needs(o).length; }).length - flying.length, t = performance.now(); if (k > had) { had = k; since = t; } if (tell) tell(Math.max(0, had), n * 2); if (t - since < 20000) return setTimeout(on, 25); }
      if (i < n) { some(); if (tell) tell(n + Math.min(i, n), n * 2); return setTimeout(on, 0); }
      hidden = []; R.scene.traverse(function (o) { if (!o.visible) { hidden.push(o); o.visible = true; } }); try { R.draw(0); RP.CityLight.leafCheck(true); } catch (e) { console.warn(e); } hidden.forEach(function (o) { o.visible = false; }); ok();
    })(); });
  };
})();
