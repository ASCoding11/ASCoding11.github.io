/*
 * Rendering (RP.R): the renderer and its quality presets, the sun, the times of day (R.ATMOS) and the frame path (the
 * sky, its light and the haze are sky.js). Since December 2026 the frame path works the way Midnight Ops' does (ironveil/js/render.js):
 *
 *   scene -> one half-float (HDR) target, multisampled, with its depth kept as a texture
 *         -> contact shading at half size from that depth: corners, the foot of a wall, under a ledge, between leaves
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
    // pr: pixel-ratio cap · shadow: the size of the sun's sharp shadow map close to the player · sun: the two sheets of
    // the town's own shadows (sunmap.js; dots a side, metres to a dot) · post: the HDR frame path · msaa: samples in its target · sea: sea detail · far: draw distance (m) ·
    // ao: samples of the contact shading (0: none) · lod: people's mid and far distances (m) · full: how many of them at once in full (0: all) · fol: foliage density · decals · particles · aniso: texture sharpness
    low:    { pr: 0.85, shadow: 0,    sun: [2048, 0.125, 1024, 1],   post: false, msaa: 0, ao: 0, sea: 0, far: 420, lod: [5, 13], full: 2,  fol: 0.8,  decals: 40,  particles: 0.5, aniso: 4 },
    medium: { pr: 1.25, shadow: 1024, sun: [2048, 0.125, 2048, 0.5], post: true,  msaa: 2, ao: 9, sea: 1, far: 650, lod: [10, 28], full: 5, fol: 1,    decals: 90,  particles: 0.8, aniso: 8 },
    high:   { pr: 1.5,  shadow: 2048, sun: [3072, 0.125, 2048, 0.5], post: true,  msaa: 4, ao: 15, sea: 2, far: 900, lod: [14, 40], full: 0, fol: 1.0,  decals: 160, particles: 1, aniso: 16 }
  };

  var R = RP.R = { q: null, qname: null, sunDir: new T.Vector3(0.4, 0.6, 0.6).normalize(), atmos: null, frame: 0, stats: { calls: 0, tris: 0 },
    flash: new T.Vector3(),   // an added flash of light over the whole picture (explosions); it fades by itself
    hurt: 0, low: 0 };        // the red edge of a hit, and how near death (0..1): hud.js sets them

  // ------------------------------------------------------------------ renderer
  // ChromeOS, or little memory or few cores by the browser's own account (what it doesn't say counts as enough)
  function weak() {
    var n = navigator, u = n.userAgentData;
    return /\bCrOS\b/.test(n.userAgent) || !!u && /^(Chrome OS|Chromium OS)$/.test(u.platform) || n.deviceMemory <= 4 || n.hardwareConcurrency <= 2;
  }
  // drawn by the processor, with no graphics card at work, or by something that won't say what it is
  function soft(gl) {
    var n = ''; try { var x = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) {}
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n) || /^\s*(webkit webgl|mozilla)?\s*$/i.test(n);
  }
  R.init = function (canvas) {
    var r = R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!RP.test });
    var name = RP.settings.quality, qm = /[?&]q=(low|medium|high)/.exec(location.search);
    if (qm) name = qm[1];
    R.auto = !Q[name];   // (never chosen)
    if (R.auto) name = RP.touch || weak() || soft(r.getContext()) || RP.settings.autoLow ? 'low' : 'medium';
    R.qname = name; R.q = Q[name];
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
      var c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 260; c.layers.enable(2);   // (layer 2: light stand-ins that only cast shadows, see cars.js)
      sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035;
    }
    R.scene.add(sun); R.scene.add(sun.target);
    R.hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7a62, 0.55);
    R.scene.add(R.hemi);
    R.rimU = { value: new T.Color(0.2, 0.24, 0.3) };   // the sky's sheen on cloth and hair (chars.js)
    R.fog = R.scene.fog = new T.FogExp2(0xc9d6e0, 0.0021);   // (turns the haze on in every material; what it looks like is sky.js's)
    RP.SunMap.init(); RP.Shades.init();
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

  // Medium that nobody chose, on a computer too slow for it (called every frame, `on` while a mission is being played):
  // under about 40 frames a second for six seconds with autores.js already at its lowest resolution, or eight frames in a
  // row over a quarter of a second, which autores.js leaves alone. The first seconds of play don't count, nor does one long
  // pause. It is only remembered here: Low needs a reload, which waits for the next natural stop (Run.swap in main.js).
  var wAvg = 16, wSlow = 0, wLong = 0, wPlay = 0;
  R.slow = function () { return R.auto && R.qname === 'medium' && RP.settings.autoLow && !RP.settings.quality; };
  R.watch = function (ms, on) {
    if (!R.auto || R.qname !== 'medium' || RP.settings.quality || RP.settings.autoLow) return false;
    if (!on || !(ms > 0)) { wAvg = 16; wSlow = wLong = wPlay = 0; return false; }
    if ((wPlay += Math.min(ms, 1000)) < 4000) return false;
    if (ms > 250) wLong++;
    else { wLong = 0; wAvg += (ms - wAvg) * 0.05; wSlow = wAvg > 25 && (window.AutoRes ? AutoRes.scale : 0) < 0.55 ? wSlow + ms : Math.max(0, wSlow - ms * 0.5); }
    if (wSlow < 6000 && wLong < 8) return false;
    RP.settings.autoLow = true; RP.saveSettings(); return true;
  };

  // A phone takes the graphics card away from a page left in the background, and mostly gives it back. three.js then sends everything up
  // again that it has a copy of; what was painted on the card once (the sky's light, the town's shadows, the waves) has to be painted anew, and
  // the pictures nobody kept a copy of (walls, ground, leaves) read again, or the whole town stands in the dark. onGone(true) as it goes,
  // onGone(false) once the picture is whole again (main.js stops the game meanwhile)
  R.lost = false;
  R.watchLoss = function (canvas, onGone) {
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R.lost = true; onGone(true); });
    canvas.addEventListener('webglcontextrestored', function () { R.lost = false; R.repaint().then(function () { if (!R.lost) onGone(false); }, function () {}); });
  };
  R.repaint = function () { RP.Sky.repaint(); R.setAtmos(R.atmosName); RP.SunMap.repaint(); RP.Sea.repaint(); return Promise.all([RP.Scans.load(), RP.Flora.load()]); };

  R.resize = function () {
    var w = window.innerWidth, h = window.innerHeight;
    if (w === R.vw && h === R.vh) return;
    R.vw = w; R.vh = h;
    R.renderer.setSize(w, h, false);
    R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  };

  // Low draws straight to the canvas, so the final pass's exposure, curve and grade (further down; without its glow and its contact shading) run
  // inside every material as three's custom tone mapping. R.gradeU: [0] the shadows' tint and how much light the darks get, [1] the
  // highlights' tint and the saturation, [2] contrast, how dark the corners are, 1 / the picture's width and height
  R.gradeU = { value: new Float32Array(12) };
  function lowToneMapping() {
    var tm = [
      'float toneCool = 1.0;',   // (how much blue the shadows get: that is the sky's, so sky.js takes most of it away in rooms)
      'uniform vec4 uGrade[3];',
      'vec3 CustomToneMapping( vec3 color ) {',
      '\tconst vec3 L = vec3( 0.2126, 0.7152, 0.0722 );',
      '\tvec3 x = color * ( toneMappingExposure * mix( uGrade[ 0 ].w, 1.0, smoothstep( 0.012, 0.09, dot( color, L ) ) ) );',
      '\tx = max( mix( vec3( dot( x, L ) ), x, uGrade[ 1 ].w ), 0.0 ); float m = max( x.r, max( x.g, x.b ) );',
      '\tvec3 c = mix( clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ), min( x * ( ( 2.51 * m + 0.03 ) / ( m * ( 2.43 * m + 0.59 ) + 0.14 ) ), 1.0 ), 0.35 );',
      '\tfloat l = dot( c, L );',
      '\tc = mix( vec3( l ), c, 1.0 - 0.22 * smoothstep( 0.6, 1.0, l ) );',
      '\tc += uGrade[ 0 ].rgb * ( toneCool * ( 1.0 - smoothstep( 0.0, 0.35, l ) ) );',
      '\tc *= mix( vec3( 1.0 ), uGrade[ 1 ].rgb, smoothstep( 0.45, 1.0, l ) );',
      '\tc = pow( max( c, 0.0 ), vec3( 0.4545 ) ); c = clamp( ( c - 0.5 ) * uGrade[ 2 ].x + 0.5, 0.0, 1.0 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.15 );',
      '\tc *= mix( 1.0 - uGrade[ 2 ].y, 1.0, smoothstep( 0.95, 0.25, length( gl_FragCoord.xy * uGrade[ 2 ].zw - 0.5 ) * 1.2 ) );',
      '\treturn c * ( c * ( c * 0.305306 + 0.682171 ) + 0.012523 );',   // (back to linear: three turns it into the screen's colours next)
      '}'].join('\n');
    var tp = T.ShaderChunk.tonemapping_pars_fragment, ti = tp.indexOf('vec3 CustomToneMapping'), te = ti >= 0 ? tp.indexOf('}', ti) : -1;
    if (te > 0) { T.ShaderChunk.tonemapping_pars_fragment = tp.slice(0, ti) + tm + tp.slice(te + 1); R.renderer.toneMapping = T.CustomToneMapping; }
  }

  // ------------------------------------------------------------------ the sun
  // Two shadow maps: a sharp one over a square 34 m each way round the player, drawn every frame, with everybody in it (not on Low), and the town's
  // own, kept and never drawn twice (sunmap.js). sunShade() reads the sharp one and goes over to the other across its last fifth, so no line
  // travels with you; what doesn't take the sharp one's shadows still stands in the town's. The sun is the only light of its kind, so three's loop over them is replaced;
  // a material may define SUN_SHADE (it has asked sunShade() already) and SUN_PART, a share of the sun it works out itself (openings.js)
  function patchSun() {
    var SC = T.ShaderChunk, lf = SC.lights_fragment_begin, a = lf.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = lf.indexOf('#endif', lf.indexOf('#pragma unroll_loop_end', a)) + 6;
    SC.lights_fragment_begin = lf.slice(0, a) + [
      '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
      '\tgetDirectionalLightInfo( directionalLights[ 0 ], directLight );',
      '\t#ifdef SUN_SHADE',
      '\t\tdirectLight.color *= SUN_SHADE;',
      '\t#elif defined( USE_FOG )',
      '\t\tdirectLight.color *= sunShade( dot( geometryNormal, viewMatrix[ 1 ].xyz ), dot( geometryNormal, directLight.direction ) );',
      R.q.shadow ? '' : '\t\tdirectLight.color *= roomSun( roomK );',   // (the town's map is coarse: on Low the sun stays out of rooms and tunnels but for the first steps behind their doors)
      '\t#endif',
      '\t#ifdef SUN_PART',
      '\t\tdirectLight.color *= SUN_PART;',
      '\t#endif',
      '\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
      '#endif'].join('\n') + lf.slice(b);
    SC.shadowmap_pars_fragment += [
      '',
      '#ifdef USE_FOG',
      '#ifndef OWN',
      '#define OWN 0.04',
      '#endif',
      'float sunShade( float ny, float nd ) {',   // (how much the surface faces up, and the sun)
      '\tfloat k = 1.0, s = 1.0;',
      '\t#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0',
      '\tif ( receiveShadow ) { vec2 e = abs( vDirectionalShadowCoord[ 0 ].xy - 0.5 ) * 2.0; k = smoothstep( 0.8, 1.0, max( e.x, e.y ) ); }',
      '\tif ( k < 1.0 ) s = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );',
      '\t#endif',
      '\tif ( k > 0.0 ) s = mix( s, sunMap( cameraPosition + vFogDir, ny, nd ), k );',
      R.q.shadow ? '' : '\t#ifndef NO_BODIES\n\tif ( s > 0.02 && nd > 0.0 ) s *= bodyShade( cameraPosition + vFogDir, OWN );\n\t#endif',   // (Low: whoever stands in its way, shades.js)
      '\treturn s;',
      '}',
      '#endif'].join('\n');
  }

  // ------------------------------------------------------------------ times of day
  // Each has its photograph of the sky (RP.Sky.PIC, by the same name). sun: direction toward it (the light may stand a
  // little higher than in the photograph, or everything would be in shadow) · sunCol (sRGB), sunI: its light · sky: the
  // photograph's strength · amb: how much more light it gives than it shows (a street is also lit by the houses across
  // it) · fill: how much of the sky's average light plants get · bounce: light off the ground (linear) ·
  // lit: how many rooms have a light on (0 to 1) · win: how strongly those windows and the street lamps glow · pic: which
  // photograph, if not the one by its own name · haze: how bright it is against the sky · fogD: haze per metre at sea level · fogH: the height over which it thins.
  // Together they are set so that a grey card (18%) in the sun comes out near 165 of 255, a white wall (60%) near 235
  // and a dark leaf (6%) near 85, as in a well exposed photograph.
  // look: the final pass's grade (Midnight Ops' moods in daylight): exp exposure, lift how much the dark part of the
  // picture is raised, sat saturation, cool added to the shadows, warm multiplied into the highlights, con contrast,
  // vig vignette, bloom (its strength) and glow (how bright a thing must be, in sunlit-white-walls, to bloom)
  R.ATMOS = {
    afternoon: { sun: [0.55, 0.66, 0.62], sunCol: '#fff0dc', sunI: 1.27, win: 0.015, sky: 0.95, amb: 1.85, fill: 0.75, bounce: [0.28, 0.235, 0.175], haze: 0.92, fogD: 0.00046, fogH: 200,
      look: { exp: 0.84, lift: 1.05, sat: 1.1, cool: [-0.004, 0.002, 0.01], warm: [1.04, 1.0, 0.95], con: 1.1, vig: 0.2, bloom: 0.1, glow: 1.6 } },
    // market day's: the same clear sky with the sun gone round to the west, so that the lane, the great stair and the court
    // behind the cathedral, where that day ends, have sun on them (from the south-east the church keeps most of it in shade)
    market: { pic: 'afternoon', sun: [-0.74, 0.62, 0.27], sunCol: '#ffecd2', sunI: 1.3, win: 0.015, sky: 0.95, amb: 1.8, fill: 0.75, bounce: [0.28, 0.235, 0.175], haze: 0.92, fogD: 0.00046, fogH: 200,
      look: { exp: 0.85, lift: 1.05, sat: 1.1, cool: [-0.004, 0.002, 0.01], warm: [1.04, 1.0, 0.95], con: 1.1, vig: 0.2, bloom: 0.1, glow: 1.6 } },
    // the square's: the sun still clears the houses on its west side, so the paving lies half in sun, half in shade, and
    // the cathedral and its steps are lit (with golden's low sun the whole square was one even grey)
    late: { pic: 'golden', sun: [-0.75, 0.6, 0.2], sunCol: '#ffdcb4', sunI: 1.32, lit: 0.1, win: 0.12, sky: 1, amb: 1.4, fill: 0.85, bounce: [0.23, 0.18, 0.13], haze: 1, fogD: 0.0006, fogH: 180,
      look: { exp: 0.92, lift: 1.1, sat: 1.07, cool: [-0.005, 0.003, 0.013], warm: [1.05, 1.0, 0.94], con: 1.1, vig: 0.23, bloom: 0.11, glow: 1.55 } },
    golden: { sun: [-0.62, 0.23, 0.56], sunCol: '#ffd3a4', sunI: 1.32, lit: 0.2, win: 0.3, sky: 1, amb: 1.35, fill: 0.9, bounce: [0.20, 0.145, 0.105], haze: 1, fogD: 0.0006, fogH: 180,
      look: { exp: 0.96, lift: 1.12, sat: 1.06, cool: [-0.005, 0.003, 0.013], warm: [1.05, 1.0, 0.94], con: 1.09, vig: 0.24, bloom: 0.12, glow: 1.5 } },
    // dusk: the sun almost in the sea in the west, warm and low, the shade a soft violet blue
    dusk: { sun: [-0.74, 0.18, 0.44], sunCol: '#ffb780', sunI: 1.1, after: [0.25, 0.185, 0.215], lit: 1, win: 1, sky: 0.8, amb: 1.3, fill: 0.95, bounce: [0.12, 0.095, 0.085], haze: 0.6, fogD: 0.00058, fogH: 180,
      look: { exp: 1.26, lift: 1.18, sat: 1.05, cool: [-0.006, 0.002, 0.018], warm: [1.06, 1.0, 0.91], con: 1.08, vig: 0.34, bloom: 0.16, glow: 1.35 } }
  };

  R.setAtmos = function (name) {
    if (!R.ATMOS[name]) name = 'afternoon';
    var a = R.atmos = R.ATMOS[name]; R.atmosName = name;
    R.sunDir.set(a.sun[0], a.sun[1], a.sun[2]).normalize();
    R.sun.color.copy(RP.col(a.sunCol)); R.sun.intensity = a.sunI;
    RP.Sky.set(a.pic || name, a);
    R.renderer.toneMappingExposure = a.look.exp; var g = R.gradeU.value, L = a.look;
    g.set(L.cool, 0); g[3] = L.lift; g.set(L.warm, 4); g[7] = L.sat; g[8] = L.con; g[9] = L.vig;
    if (R.post) R.post.look(a.look);
    if (RP.Open) RP.Open.U.uLit.value = a.lit || 0;
    if (RP.Sea) RP.Sea.atmos();
  };

  // the sun's shadow camera follows a point, snapped to shadow texels in light space so edges don't swim
  var _ax = new T.Vector3(), _ay = new T.Vector3();
  // (mid: the kept map stays round that instead, while a film cuts from place to place)
  R.followSun = function (p, mid) {
    var s = R.sun, D = R.sunDir;
    if (s.castShadow) {
      var size = (s.shadow.camera.right - s.shadow.camera.left) / R.q.shadow;
      _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize();
      var a = Math.round(p.dot(_ax) / size) * size, b = Math.round(p.dot(_ay) / size) * size, c = p.dot(D);
      s.target.position.copy(_ax).multiplyScalar(a).addScaledVector(_ay, b).addScaledVector(D, c);
    } else s.target.position.copy(p);
    s.position.copy(s.target.position).addScaledVector(D, 120);
    s.target.updateMatrixWorld();
    RP.SunMap.follow(mid || p);
    RP.Sky.dome.position.copy(R.camera.position);
  };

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
    P.aoU = { tD: { value: dt }, uV: { value: new T.Vector2(1, 1) }, uNF: { value: new T.Vector2(0.08, 650) } };
    P.ao = pass(DEPTH + [
      'uniform vec2 uPx; uniform vec2 uHp; uniform vec2 uR; uniform float uK;',
      // (from the middle of a depth texel, or a wall seen edge-on speckles)
      'vec3 pos(vec2 uv){ uv = (floor(uv / uPx) + 0.5) * uPx; float z = dist(uv); return vec3((uv * 2.0 - 1.0) * uV * z, z); }',
      'void main(){',
      '  vec2 c = vUv + 0.25 * uPx; vec3 p = pos(c); if (p.z > 420.0) { gl_FragColor = vec4(1.0, p.z, 0.0, 1.0); return; }',
      // the surface's own direction, from whichever neighbours lie on it
      '  vec3 l = p - pos(c - vec2(uPx.x, 0.0)), r = pos(c + vec2(uPx.x, 0.0)) - p, d = p - pos(c - vec2(0.0, uPx.y)), u = pos(c + vec2(0.0, uPx.y)) - p;',
      '  vec3 n = normalize(cross(abs(d.z) < abs(u.z) ? d : u, abs(l.z) < abs(r.z) ? l : r));',
      // (R: how far round it looks, in metres. Close to the camera that would be half the picture, so there it looks less far, and
      // must count with what it looked at: with the full R every corner within 8 m came out up to three times too dark)
      '  float px = p.z * 2.0 * uV.y * uHp.y, R = min(uR.x + uR.y * p.z, min(0.32 / uHp.y, 140.0) * px), rp = R / px, bias = 0.008 + 0.0016 * p.z, sum = 0.0, R2 = R * R;',
      '  float a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));',
      '  for (int i = 0; i < AO_N; i++) {',
      '    float t = (float(i) + 0.6) / float(AO_N), a = a0 + float(i) * 2.39996; vec2 q = c + vec2(cos(a), sin(a)) * (rp * t * sqrt(t) + 1.0) * uHp;',
      '    vec3 v = pos(q) - p; float vv = dot(v, v), f = max(R2 - vv, 0.0) / R2;',
      '    sum += f * f * max((dot(v, n) - bias) / (0.0055 * R2 + vv), 0.0);',
      '  }',
      '  float ao = 1.0 - uK * R * sum / float(AO_N); ao = ao > 0.5 ? ao : 0.5 * exp((ao - 0.5) * 2.0);',   // (never quite black)
      '  gl_FragColor = vec4(mix(ao, 1.0, smoothstep(180.0, 420.0, p.z)), p.z, 0.0, 1.0);',
      '}'
    ].join('\n'), Object.assign({ uPx: { value: new T.Vector2() }, uHp: { value: new T.Vector2() }, uR: { value: new T.Vector2(1.9, 0.016) }, uK: { value: 1.35 } }, P.aoU));
    P.ao.defines = { AO_N: R.q.ao };
    P.aoBlur = pass([
      'uniform sampler2D tA; uniform vec2 uDir;',
      'void main(){ vec2 c = texture2D(tA, vUv).rg; float s = c.r * 0.28, w = 0.28, k = 14.0 / (0.25 + c.g);',
      '  for (int i = 1; i <= 3; i++) { float g = i == 1 ? 0.22 : i == 2 ? 0.14 : 0.07; for (int j = -1; j <= 1; j += 2) { vec2 q = texture2D(tA, vUv + uDir * float(i * j)).rg; float e = g * max(0.0, 1.0 - abs(q.g - c.g) * k); s += q.r * e; w += e; } }',
      '  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }'
    ].join('\n'), { tA: { value: null }, uDir: { value: new T.Vector2() } });
  }

  // ------------------------------------------------------------------ a lens (films only, js/cine.js)
  // R.focus: x how far off the sharp plane is, y how open the lens (1: like a 50 mm at f/2; 0: everything sharp, nothing is
  // drawn for it). Half size, gathering outward in a spiral: a spot counts where its own blur reaches this far, so what is
  // sharp in front doesn't smear over what is soft behind. The final pass takes it in wherever the picture is out of focus
  R.focus = new T.Vector2(0, 0);
  var COC = 'uniform vec3 uFoc; float coc(float z){ return min(uFoc.z, uFoc.y * abs(z - uFoc.x) / (z * uFoc.x)); }\n';   // (in pixels of the full picture; uFoc.y: k * 0.026 * its height)
  function lens(P, w, h) {
    if (!P.lens) {
      P.lens = pass(DEPTH + COC + [
        'uniform sampler2D tA; uniform vec2 uPx;',
        'void main(){ float z = dist(vUv), c = coc(z), r = 1.6, t = 1.0, a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 s = min(texture2D(tA, vUv).rgb, vec3(24.0));',
        '  for (int i = 0; i < 44; i++) { if (r > uFoc.z) break; a += 2.39996; vec2 q = vUv + vec2(cos(a), sin(a)) * r * uPx; float y = dist(q), d = coc(y); if (y > z) d = min(d, c * 2.0);',
        '    s += mix(s / t, min(texture2D(tA, q).rgb, vec3(24.0)), smoothstep(r - 1.2, r + 1.2, d)); t += 1.0; r += 3.2 / r; }',
        '  gl_FragColor = vec4(s / t, 1.0); }'
      ].join('\n'), { tD: P.aoU.tD, uV: P.aoU.uV, uNF: P.aoU.uNF, tA: { value: null }, uPx: { value: new T.Vector2() }, uFoc: { value: new T.Vector3() } });
      P.soft = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
    }
    var sw = Math.max(2, w >> 1), sh = Math.max(2, h >> 1), u = P.lens.uniforms; if (P.soft.width !== sw || P.soft.height !== sh) P.soft.setSize(sw, sh);
    P.aoU.uNF.value.set(R.camera.near, R.camera.far); u.tA.value = P.hdr.texture; u.uPx.value.set(1 / w, 1 / h); u.uFoc.value.set(Math.max(0.3, R.focus.x), R.focus.y * 0.026 * h, h * 0.0145);
    P.blit(P.lens, P.soft); P.fin.uniforms.uFoc.value.copy(u.uFoc.value); P.fin.uniforms.tSoft.value = P.soft.texture;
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
      DEPTH, COC, 'uniform sampler2D tSoft; uniform sampler2D tAO; uniform vec2 uHp; uniform float uAO;',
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
      '  float soft = uFoc.y > 0.0 ? smoothstep(0.7, 2.6, coc(dist(vUv))) : 0.0;',
      '  if (uAO > 0.0) { float ao = mix(1.0, contact(), uAO * (1.0 - 0.7 * soft)); c *= mix(ao, 1.0, 0.65 * smoothstep(0.25, 1.1, luma(c))); }',
      '  if (soft > 0.0) c = mix(c, texture2D(tSoft, vUv).rgb, soft);',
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
      '  t = clamp((t - 0.5) * uCon + 0.5, 0.0, 1.0); t = mix(t, t * t * (3.0 - 2.0 * t), 0.15);',
      '  t *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, sqrt(r2) * 1.2));',
      '  float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.03 * (1.0 - luma(t)) + 0.008);',   // grain, mostly in the darks; also dithers
      '  gl_FragColor = vec4(t, 1.0);',
      '}'
    ].join('\n'), {
      uFoc: { value: new T.Vector3() }, tSoft: { value: null },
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
    RP.SunMap.draw(dt); RP.Shades.frame();
    r.info.reset();
    R.frame++;
    R.flash.multiplyScalar(Math.exp(-dt * 9));
    RP.Sky.rooms(R.camera.position, dt);
    var eye = R.atmos ? R.atmos.look.exp * (1 + 0.55 * RP.Sky.inside) : 1; if (P) { P.fin.uniforms.uExp.value = eye; if (R.atmos) P.fin.uniforms.uCool.value.fromArray(R.atmos.look.cool).multiplyScalar(1 - 0.75 * RP.Sky.within); } else r.toneMappingExposure = eye;
    if (!P) { r.getDrawingBufferSize(_bs); R.gradeU.value[10] = 1 / _bs.x; R.gradeU.value[11] = 1 / _bs.y; r.setRenderTarget(null); r.render(R.scene, R.camera); }
    else {
      // ../autores.js changes the drawing size by itself when frames drop: the targets follow it
      var bs = r.getDrawingBufferSize(_bs), w = Math.max(4, bs.x | 0), h = Math.max(4, bs.y | 0);
      if (w !== P.w || h !== P.h) P.size(w, h);
      r.setRenderTarget(P.hdr); r.clear(); r.render(R.scene, R.camera);
      if (P.fin.uniforms.uAO.value > 0) {
        var cam = R.camera, pe = cam.projectionMatrix.elements; P.aoU.uV.value.set(1 / pe[0], 1 / pe[5]); P.aoU.uNF.value.set(cam.near, cam.far);
        P.blit(P.ao, P.aoA);
        P.aoBlur.uniforms.tA.value = P.aoA.texture; P.aoBlur.uniforms.uDir.value.set(1 / P.aoA.width, 0); P.blit(P.aoBlur, P.aoB);
        P.aoBlur.uniforms.tA.value = P.aoB.texture; P.aoBlur.uniforms.uDir.value.set(0, 1 / P.aoA.height); P.blit(P.aoBlur, P.aoA);
      }
      if (R.focus.y > 0.001) lens(P, w, h); else P.fin.uniforms.uFoc.value.y = 0;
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
