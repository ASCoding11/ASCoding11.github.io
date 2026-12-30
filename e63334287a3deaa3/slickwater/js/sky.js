/*
 * The sky (RP.Sky), worked out from the air itself, so the sun can stand anywhere: blue at noon, gold, red, the blue hour,
 * and a city's own glow at night. Nothing is photographed. Everything that depends on the sky reads the same numbers:
 *
 *   the air      a small table of the clear sky's light in every direction (sunlight scattered by air, haze and ozone, with
 *                the light that bounces on and on in it), worked out in script a few rows a frame
 *   the picture  S.live, once round the compass and from the horizon to overhead: the air with real clouds in it, marched
 *                through on the graphics card a strip a frame. A new one takes about four seconds and is faded in over the
 *                next four, so clouds drift and turn colour without a step. Alpha: how much of the sun comes through there
 *   the dome     S.dome, drawn behind everything: the picture, the sun or moon, a few stars
 *   the light    nine numbers of light by direction (S.sh, in the haze's uniforms) are what every material is lit by in the
 *                shade; mirrors read the picture through skyAt(). There is no reflection map to rebuild. Lambert materials
 *                take the average from the hemisphere light (R.hemi)
 *   the haze     distant things fade into the sky's own colour in that direction. three's fog chunks are replaced once,
 *                before any material compiles, so every material gets it
 *
 * Brightness: from noon to midnight a street loses nine tenths of its light forty times over, and the eye follows.
 * S.X is that eye: the light of the day is multiplied by it, and so is the electric light (S.lampK, 0 by day to 1 at
 * night), so lamps fade in as the sky fades out just as they do in life. S.EYE says how bright a clear sky should look.
 *
 *   S.update(dt)  every frame (clock.js) · S.jump()  the clock was set: be ready at once · S.sunAt(h, out)  where the sun is
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, R = RP.R, S = RP.Sky = {};
  function ss(x, a, b) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  var PI = Math.PI, TAU = PI * 2, RAD = PI / 180;

  // ------------------------------------------------------------------ where the sun is
  // Manhattan (40.75 N), the second week of July, when the sun goes down exactly at the end of the numbered streets. The avenues
  // run 29 degrees east of north. The clock is New York's summer time: noon by the sun is at four minutes to one
  var LAT = 40.75 * RAD, DECL = 22.0 * RAD, TURN = 29 * RAD;
  function place(H, D, out) {   // H: hour angle, D: declination
    var y = Math.sin(LAT) * Math.sin(D) + Math.cos(LAT) * Math.cos(D) * Math.cos(H), e = -Math.cos(D) * Math.sin(H), n = Math.cos(LAT) * Math.sin(D) - Math.sin(LAT) * Math.cos(D) * Math.cos(H);
    return out.set(e * Math.cos(TURN) - n * Math.sin(TURN), y, -(n * Math.cos(TURN) + e * Math.sin(TURN)));   // (up the avenue is -z, east across town +x)
  }
  S.sunAt = function (h, out) { return place((h - 13.02) / 24 * TAU, DECL, out); };
  // a nearly full moon, a good deal higher than it would stand in July, so its light gets into the streets
  S.moonAt = function (h, out) { return place((h - 1.2) / 24 * TAU, 6 * RAD, out); };

  // ------------------------------------------------------------------ the air
  // kilometres; r: from the middle of the earth. Air, haze (more of it over a city) and ozone, for the broad bands of red, green and
  // blue a screen has (the usual three single wavelengths make every dusk purple)
  var RG = 6360, RT = 6440, BR = [0.0085, 0.01356, 0.0275], BM = 0.0062, BMX = 0.0070, BO = [0.0020, 0.0018, 0.00018], HR = 8, HM = 1.2, G = 0.78;
  var NH = 24, NU = 64, TL = new Float32Array(NH * NU * 3), MH = 12, MU = 40, ML = new Float32Array(MH * MU * 3), _t = [0, 0, 0], _m = [0, 0, 0];
  function mu2x(u) { return u < 0 ? 0.5 - 0.5 * Math.sqrt(-u) : 0.5 + 0.5 * Math.sqrt(u); }   // finer round the horizon
  function x2mu(x) { x = x * 2 - 1; return x < 0 ? -x * x : x * x; }
  function look2(A, nh, nu, h, u, o) {
    var y = Math.sqrt(Math.max(0, Math.min(1, h / 80))) * (nh - 1), x = mu2x(Math.max(-1, Math.min(1, u))) * (nu - 1), j = Math.min(nh - 2, y | 0), i = Math.min(nu - 2, x | 0), b = y - j, a = x - i, k = (j * nu + i) * 3, l = k + nu * 3;
    for (var c = 0; c < 3; c++) o[c] = (A[k + c] * (1 - a) + A[k + 3 + c] * a) * (1 - b) + (A[l + c] * (1 - a) + A[l + 3 + c] * a) * b; return o;
  }
  function exitTop(r, u) { return -r * u + Math.sqrt(Math.max(0, r * r * (u * u - 1) + RT * RT)); }
  function hitsGround(r, u) { return u < 0 && r * r * (u * u - 1) + RG * RG >= 0; }
  function tables() {
    var i, j, k, c, s;
    for (j = 0; j < NH; j++) for (i = 0; i < NU; i++) {
      var h = Math.pow(j / (NH - 1), 2) * 80, r = RG + h + 0.001, u = x2mu(i / (NU - 1)), o = (j * NU + i) * 3, dR = 0, dM = 0, dO = 0;
      if (hitsGround(r, u)) continue;
      var L = exitTop(r, u), n = 60, ds = L / n;
      for (s = 0; s < n; s++) { var t = (s + 0.5) * ds, hh = Math.sqrt(r * r + t * t + 2 * r * u * t) - RG; dR += Math.exp(-hh / HR) * ds; dM += Math.exp(-hh / HM) * ds; dO += Math.max(0, 1 - Math.abs(hh - 25) / 15) * ds; }
      for (c = 0; c < 3; c++) TL[o + c] = Math.exp(-(BR[c] * dR + BMX * dM + BO[c] * dO));
    }
    // light that has bounced more than once (after Hillaire 2020): the same from every side, by height and the sun's height
    for (j = 0; j < MH; j++) for (i = 0; i < MU; i++) {
      h = Math.pow(j / (MH - 1), 2) * 80; r = RG + h + 0.01; u = x2mu(i / (MU - 1)); var su = Math.sqrt(1 - u * u), L2 = [0, 0, 0], F = [0, 0, 0], ND = 24;
      for (k = 0; k < ND; k++) {
        var z = 1 - 2 * (k + 0.5) / ND, q = Math.sqrt(1 - z * z), a = k * 2.39996, dx = q * Math.cos(a), g = hitsGround(r, z); L = g ? -r * z - Math.sqrt(r * r * (z * z - 1) + RG * RG) : exitTop(r, z); n = 14; ds = L / n; var tr = [1, 1, 1];
        for (s = 0; s < n; s++) {
          t = (s + 0.5) * ds; var rr = Math.sqrt(r * r + t * t + 2 * r * z * t), hs = rr - RG, us = (r * u + t * (z * u + dx * su)) / rr, eR = Math.exp(-hs / HR), eM = Math.exp(-hs / HM), eO = Math.max(0, 1 - Math.abs(hs - 25) / 15); look2(TL, NH, NU, hs, us, _t);
          for (c = 0; c < 3; c++) { var sc = BR[c] * eR + BM * eM, ex = BR[c] * eR + BMX * eM + BO[c] * eO + 1e-7, st = Math.exp(-ex * ds), w = tr[c] * (1 - st) / ex * sc; L2[c] += w * _t[c] / (4 * PI) / ND; F[c] += w / ND; tr[c] *= st; }
        }
        if (g) { look2(TL, NH, NU, 0, u, _t); for (c = 0; c < 3; c++) L2[c] += tr[c] * _t[c] * Math.max(0, u) * 0.15 / PI / ND; }
      }
      for (c = 0; c < 3; c++) ML[(j * MU + i) * 3 + c] = L2[c] / (1 - Math.min(0.95, F[c]));
    }
  }
  // the clear sky's light in one direction (sunlight outside the air: 1), from 60 m up. el, az: up from the horizon, round from the sun
  var _o = [0, 0, 0];
  function air(el, az, sy, o) {
    var r = RG + 0.06, sp = Math.sqrt(Math.max(0, 1 - sy * sy)), y = Math.sin(el), x = Math.cos(el), nu = y * sy + x * sp * Math.cos(az), L = Math.min(exitTop(r, y), 420), n = 22, T0 = 1, T1 = 1, T2 = 1, s, last = 0;
    var pR = 3 / (16 * PI) * (1 + nu * nu), pM = 3 / (8 * PI) * (1 - G * G) * (1 + nu * nu) / ((2 + G * G) * Math.pow(1 + G * G - 2 * G * nu, 1.5)); o[0] = o[1] = o[2] = 0;
    for (s = 0; s < n; s++) {
      var f = (s + 1) / n, t1 = L * f * f, ds = t1 - last, t = last + ds * 0.5; last = t1;
      var rr = Math.sqrt(r * r + t * t + 2 * r * y * t), h = rr - RG, us = (r * sy + t * nu) / rr, eR = Math.exp(-h / HR), eM = Math.exp(-h / HM), eO = Math.max(0, 1 - Math.abs(h - 25) / 15);
      look2(TL, NH, NU, h, us, _t); look2(ML, MH, MU, h, us, _m);
      var m = BM * eM, x0 = BMX * eM, a0 = Math.exp(-(BR[0] * eR + x0 + BO[0] * eO) * ds), a1 = Math.exp(-(BR[1] * eR + x0 + BO[1] * eO) * ds), a2 = Math.exp(-(BR[2] * eR + x0 + BO[2] * eO) * ds);
      o[0] += T0 * ((BR[0] * eR * pR + m * pM) * _t[0] + (BR[0] * eR + m) * _m[0]) * (1 - a0) / (BR[0] * eR + x0 + BO[0] * eO + 1e-7); T0 *= a0;
      o[1] += T1 * ((BR[1] * eR * pR + m * pM) * _t[1] + (BR[1] * eR + m) * _m[1]) * (1 - a1) / (BR[1] * eR + x0 + BO[1] * eO + 1e-7); T1 *= a1;
      o[2] += T2 * ((BR[2] * eR * pR + m * pM) * _t[2] + (BR[2] * eR + m) * _m[2]) * (1 - a2) / (BR[2] * eR + x0 + BO[2] * eO + 1e-7); T2 *= a2;
    }
    return o;
  }

  // ------------------------------------------------------------------ the numbers of the moment
  // E0: sunlight outside the air, in the game's units (a white wall in full sun comes out near 1.3)
  var E0 = 5.4, NA = 32, NE = 32, sky = new Float32Array(NA * NE * 3), next = new Float32Array(NA * NE * 3), prev = new Float32Array(NA * NE * 3), row = 0, rowSun = 0.9;
  function elOf(v) { var a = v * 0.9 + 0.55; return (a * a - 0.3025) / 1.8 * PI / 2; }
  function vOf(el) { return (Math.sqrt(0.3025 + 1.8 * Math.max(0, el) / (PI / 2)) - 0.55) / 0.9; }
  S.neutral = 0.84; S.sunBlue = 1; S.ready = false; S.X = 1; S.lampK = 0; S.true = new T.Vector3(0, 1, 0); S.moon = new T.Vector3(0, 1, 0); S.elev = 60;
  // how bright a clear sky's light on the ground should look, by the sun's height in degrees. Below about -8 the eye can open no further
  S.EYE = [[-9, 0.05], [-7, 0.085], [-5, 0.13], [-3, 0.19], [-1, 0.25], [2, 0.28], [8, 0.30], [20, 0.32], [40, 0.34], [75, 0.36]]; S.XMAX = 5200;
  function curve(K, x) { if (x <= K[0][0]) return K[0][1]; for (var i = 1; i < K.length; i++) if (x < K[i][0]) { var a = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * a; } return K[K.length - 1][1]; }
  S.curve = curve;

  // uSky: how far the compass is turned (always 0 now), strength, the brightest light kept, 1: the ground below
  S.U = { tSky: { value: null }, uSky: { value: new Float32Array([0, 1, 30, 0]) }, uGround: { value: new T.Color() }, uHazeRing: { value: null } };
  // skyAt(direction, lod): the sky's light; a higher lod is a softer picture (rough reflections)
  S.GLSL = [
    '#ifndef SKY_AT', '#define SKY_AT',
    'uniform sampler2D tSky; uniform vec4 uSky; uniform vec3 uGround;',
    'vec2 skyUV(vec3 d){ return vec2(0.5 + atan(d.z, d.x) * 0.1591549, (sqrt(0.3025 + 1.8 * asin(clamp(d.y, 0.0, 1.0)) * 0.63662) - 0.55) / 0.9); }',
    'vec3 skyAt(vec3 d, float lod){ return min(textureLod(tSky, skyUV(d), lod).rgb, vec3(uSky.z)); }',
    '#endif'
  ].join('\n');

  // ------------------------------------------------------------------ the haze
  // S.fogU, 43 vec3s: [0..15] the lower ring and [16..31] the upper one, sixteen colours round the compass from the sun (number 8) joined by a
  // smooth curve, [32] (how dense, 1 / the height over which it thins, how much of it lies over the sky's own picture,
  // which has some already), [33] the sun's direction in turns, [34..42] the light from every side (S.sh). It thins with height
  S.fogU = S.U.uHazeRing = { value: new Float32Array(129) };
  S.HAZE_GLSL = [
    'uniform vec3 uHazeRing[43];',
    'vec3 hazeAt(vec3 d){',
    '  float t = (atan(d.z, d.x) * 0.1591549 - uHazeRing[33].x + 2.5) * 16.0, f = fract(t), g = 1.0 - f; int n = int(t) + 15;',
    '  vec4 w = vec4(g * g * g, 3.0 * f * f * f - 6.0 * f * f + 4.0, 3.0 * g * g * g - 6.0 * g * g + 4.0, f * f * f) / 6.0;',
    '  int a = n & 15, b = (n + 1) & 15, c = (n + 2) & 15, e = (n + 3) & 15;',
    '  vec3 lo = uHazeRing[a] * w.x + uHazeRing[b] * w.y + uHazeRing[c] * w.z + uHazeRing[e] * w.w;',
    '  vec3 hi = uHazeRing[a + 16] * w.x + uHazeRing[b + 16] * w.y + uHazeRing[c + 16] * w.z + uHazeRing[e + 16] * w.w;',
    '  return mix(lo, hi, smoothstep(0.0, 0.42, d.y));',
    '}',
    // the light that falls on a surface facing n, from the sky and off the ground (spherical harmonics, already spread)
    'vec3 skyLight(vec3 n){ return max(vec3(0.0), uHazeRing[34] + uHazeRing[35] * n.y + uHazeRing[36] * n.z + uHazeRing[37] * n.x + uHazeRing[38] * (n.x * n.y) + uHazeRing[39] * (n.y * n.z) + uHazeRing[40] * (3.0 * n.z * n.z - 1.0) + uHazeRing[41] * (n.x * n.z) + uHazeRing[42] * (n.x * n.x - n.y * n.y)); }',
    'float hazeOver(vec3 v){',   // how much of what lies at v (from the camera) the haze hides
    '  float dy = v.y * uHazeRing[32].y, k = abs(dy) > 0.002 ? (1.0 - exp(-dy)) / dy : 1.0;',
    '  return 1.0 - exp(-uHazeRing[32].x * length(v) * min(1.6, exp(-cameraPosition.y * uHazeRing[32].y)) * k);',
    '}'
  ].join('\n');
  S.patchFog = function () {
    var SC = T.ShaderChunk, ep = SC.envmap_physical_pars_fragment;
    // what lights and mirrors in every standard material: the nine numbers and the sky's picture in place of a reflection map
    // (so it follows the day without ever being rebuilt). Below the horizon it mirrors the ground
    SC.envmap_physical_pars_fragment = '#if defined( USE_ENVMAP ) && defined( USE_FOG )\n' + S.GLSL + '\nvec3 skyLight(vec3 n);\n' + [
      'vec3 getIBLIrradiance( const in vec3 normal ) { return PI * skyLight( inverseTransformDirection( normal, viewMatrix ) ) * envMapIntensity; }',
      'vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {',
      '\tvec3 r = inverseTransformDirection( normalize( mix( reflect( - viewDir, normal ), normal, pow4( roughness ) ) ), viewMatrix );',
      '\tvec3 soft = skyLight( r ); if ( roughness > 0.62 ) return soft * envMapIntensity;',
      '\tvec3 c = mix( uGround, skyAt( r, 1.0 + 9.0 * sqrt( roughness ) ), smoothstep( - 0.06 - roughness * 0.5, 0.05 + roughness * 0.4, r.y ) );',
      '\treturn mix( c, soft, smoothstep( 0.35, 0.62, roughness ) ) * envMapIntensity;',
      '}'].join('\n') + '\n#else\n' + ep + '\n#endif\n';
    SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogDir = mvPosition.xyz * mat3( viewMatrix );\n#endif';
    SC.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n' + S.HAZE_GLSL + '\n' + S.ROOM_GLSL + '\n' + RP.CityLight.GLSL + '\n#endif\n#define fogDepth vFogDepth\n';
    // (bounceK: houses that hide the sky, and the sunlit street itself, send on some of the light that falls on them, so shade is never black, and the ground, which looks up at the sunlit walls, gets the most. Deep in a court little sun gets in to be sent on. blueK: the warm tints make up for a blue sky, so where its light is grey already, by day, they go)
    // (farK: over a sunny city the eye and every camera set themselves for the sunlit walls, and the shaded sides of far towers and the gaps between them go nearly black; near by, in the street, they open up)
    SC.lights_fragment_maps += [
      '', '#ifdef USE_FOG', '\tvec3 roomK = vec3( roomLight( cameraPosition + vFogDir ) ), bounceK; { float cityK = citySky( cameraPosition + vFogDir, inverseTransformDirection( geometryNormal, viewMatrix ) ); float blueK = clamp( ( uSkyC.b - uSkyC.r ) / max( uSkyC.b, 1e-4 ) * 2.5, 0.0, 1.0 ); bounceK = roomK * ( 1.15 - cityK ) * mix( 0.58, 1.0, smoothstep( 0.10, 0.65, cityK ) ) * ( 1.0 + 2.2 * max( inverseTransformDirection( geometryNormal, viewMatrix ).y, 0.0 ) ) * mix( vec3( 0.95, 0.925, 0.90 ), vec3( 1.0, 0.90, 0.74 ), blueK ) * ( uSunC * max( uSunDir.y, 0.0 ) * 0.46 + uSkyC * 0.16 ); roomK *= cityK * mix( mix( vec3( 1.0 ), vec3( 1.22, 1.0, 0.74 ), blueK ), vec3( 1.0 ), cityK );',
      '\t\tfloat farK = 1.0 - mix( 0.62, 0.34, smoothstep( 60.0, 180.0, cameraPosition.y ) ) * smoothstep( 90.0, 420.0, length( vFogDir ) ) * smoothstep( 0.1, 1.0, uSunC.g ) * smoothstep( 0.0, 0.2, uSunDir.y ) * ( 1.0 - 0.8 * max( inverseTransformDirection( geometryNormal, viewMatrix ).y, 0.0 ) ); bounceK *= farK; roomK *= farK; }',
      '\t#if defined( RE_IndirectDiffuse )', '\t\tirradiance = irradiance * roomK + bounceK + cityLamps( cameraPosition + vFogDir, inverseTransformDirection( geometryNormal, viewMatrix ) ) + roomLamps( cameraPosition + vFogDir, inverseTransformDirection( geometryNormal, viewMatrix ) ); iblIrradiance *= roomK;', '\t#endif', '\t#if defined( RE_IndirectSpecular )', '\t\tradiance *= roomK;', '\t#endif', '#endif'].join('\n');
    // rain on everything that doesn't do its own (walls, ground and landmarks do: MIRROR_N): what is rough soaks it up and darkens, all of it shines more, tops more than sides, nothing indoors
    SC.lights_physical_fragment += [
      '', '#if defined( USE_FOG ) && ! defined( MIRROR_N )', '\tif ( uNK.z > 0.0 ) { float up = inverseTransformDirection( normal, viewMatrix ).y, wetK = uNK.z * smoothstep( 0.8, 1.0, roomLight( cameraPosition + vFogDir ) ) * smoothstep( - 0.8, 0.0, up ) * mix( 0.6, 1.0, smoothstep( 0.0, 0.7, up ) );',
      '\t\tfloat soak = 1.0 - 0.42 * wetK * smoothstep( 0.35, 0.8, material.roughness ) * ( 1.0 - material.metalness ); material.diffuseColor *= soak; material.diffuseContribution *= soak; material.roughness = max( 0.045, material.roughness * ( 1.0 - 0.5 * wetK ) ); }', '#endif'].join('\n');
    SC.fog_fragment = [
      '#ifdef USE_FOG',
      '\tvec3 fCol = hazeAt( normalize( vFogDir ) ); fCol *= 1.0 - uHazeRing[33].y * smoothstep( 7000.0, 900.0, length( vFogDir ) );',
      '\t#if defined( TONE_MAPPING )',
      '\t\tfCol = toneMapping( fCol );',
      '\t#endif',
      '\tfCol = linearToOutputTexel( vec4( fCol, 1.0 ) ).rgb;',
      '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fCol, hazeOver( vFogDir ) );',
      '#endif'
    ].join('\n');
    for (var k in T.ShaderLib) if (T.ShaderLib[k].uniforms && T.ShaderLib[k].uniforms.fogColor) { Object.assign(T.ShaderLib[k].uniforms, S.share(), RP.CityLight.U); }
    Object.assign(T.UniformsLib.fog, S.share(), RP.CityLight.U);
    // a material lit by the reflection map takes all its shade light from there: the hemisphere light is for the rest
    var lf = SC.lights_fragment_begin, key = '#if ( NUM_HEMI_LIGHTS > 0 )';
    if (lf.indexOf(key) >= 0) SC.lights_fragment_begin = lf.replace(key, '#if ( NUM_HEMI_LIGHTS > 0 ) && ! ( defined( STANDARD ) && defined( USE_ENVMAP ) )');
  };

  // ------------------------------------------------------------------ rooms
  // Inside a room or a tunnel little of the sky's light arrives, and only near its doors. RP.map.rooms (K.room) lists
  // them; S.rooms, every frame, hands the shaders the four nearest and the six nearest doors. S.roomU, fifteen vec4s:
  // [0..7] four rooms as (x, z, cos, sin), (half width, half depth, bottom, top); [8..13] doors as (x, y, z, how far
  // their light reaches); [14] (1: any at all, how much light there is away from the doors, 1: any with lamps); [15] how
  // far apart the lamps are in each of the four (0: none)
  S.roomU = { value: new Float32Array(64) }; S.inside = 0;
  S.ROOM_GLSL = [
    'uniform vec4 uRooms[16];',
    // the light of the lamp before and the lamp behind, on a face that looks along n (they shine mostly down; the vault round them gets a sixth)
    'vec3 roomLamps(vec3 p, vec3 n){',
    '  if (uRooms[14].z < 0.5) return vec3(0.0);',
    '  for (int i = 0; i < 4; i++) { float sp = uRooms[15][i]; if (sp <= 0.0) continue; vec4 a = uRooms[i * 2], b = uRooms[i * 2 + 1]; vec2 d = p.xz - a.xy; vec2 l = vec2(d.x * a.z - d.y * a.w, d.x * a.w + d.y * a.z);',
    '    if (abs(l.x) < b.x && abs(l.y) < b.y && p.y > b.z && p.y < b.w) {',
    '      vec3 m = vec3(n.x * a.z - n.z * a.w, n.y, n.x * a.w + n.z * a.z); float f = fract((l.y + b.y - 0.4) / sp - 0.5), h = b.w - 0.65 - p.y, e = 0.0;',
    '      for (int j = 0; j < 2; j++) { vec3 L = vec3(-l.x, h, (float(j) - f) * sp); float q = length(L); L /= q; e += (max(0.0, dot(m, L)) + 0.12) * clamp(L.y * 0.9 + 0.5, 0.17, 1.0) / (q * q + 2.0); }',
    '      return vec3(1.0, 0.77, 0.48) * e * LAMP_K; } }',
    '  return vec3(0.0);',
    '}',
    'float roomLight(vec3 p){',
    '  if (uRooms[14].x < 0.5) return 1.0;',
    '  for (int i = 0; i < 8; i += 2) { vec4 a = uRooms[i], b = uRooms[i + 1]; vec2 d = p.xz - a.xy;',
    '    if (abs(d.x * a.z - d.y * a.w) < b.x && abs(d.x * a.w + d.y * a.z) < b.y && p.y > b.z && p.y < b.w) {',
    '      float g = 0.0; for (int j = 8; j < 14; j++) { vec3 e = p - uRooms[j].xyz; float q = max(0.0, 1.0 - dot(e, e) / (uRooms[j].w * uRooms[j].w)); g += q * q; }',
    '      return mix(uRooms[14].y, 1.0, min(1.0, g)); } }',
    '  return 1.0;',
    '}'
  ].join('\n').replace('LAMP_K', '46.0');
  function roomLight(p) {   // the same sum, for the eye of the camera
    var U = S.roomU.value, i, j; if (U[56] < 0.5) return 1;
    for (i = 0; i < 32; i += 8) { var dx = p.x - U[i], dz = p.z - U[i + 1]; if (Math.abs(dx * U[i + 2] - dz * U[i + 3]) < U[i + 4] && Math.abs(dx * U[i + 3] + dz * U[i + 2]) < U[i + 5] && p.y > U[i + 6] && p.y < U[i + 7]) {
      var g = 0; for (j = 32; j < 56; j += 4) { var ex = p.x - U[j], ey = p.y - U[j + 1], ez = p.z - U[j + 2], q = Math.max(0, 1 - (ex * ex + ey * ey + ez * ez) / (U[j + 3] * U[j + 3])); g += q * q; } return U[57] + (1 - U[57]) * Math.min(1, g); } }
    return 1;
  }
  S.rooms = function (cam, dt) {
    var U = S.roomU.value, L = (RP.map && RP.map.rooms) || [], near = [], doors = [], i;
    for (i = 0; i < L.length; i++) { var r = L[i], d = Math.hypot(r.x - cam.x, r.z - cam.z) - Math.max(r.hx, r.hz); if (d < (r.lamp ? 130 : 70)) near.push([d, r]); }
    U[56] = near.length ? 1 : 0; U[58] = 0;
    if (near.length) {
      near.sort(function (a, b) { return a[0] - b[0]; }); near.length = Math.min(4, near.length); U[57] = near[0][1].dark;
      for (i = 0; i < 4; i++) { var q = near[i] && near[i][1], o = i * 8; U[60 + i] = q ? q.lamp : 0; if (!q) { U[o + 4] = U[o + 5] = -1; continue; } if (q.lamp) U[58] = 1; U[o] = q.x; U[o + 1] = q.z; U[o + 2] = q.c; U[o + 3] = q.s; U[o + 4] = q.hx; U[o + 5] = q.hz + (q.lamp ? 0.35 : 0); U[o + 6] = q.y0; U[o + 7] = q.y1; q.doors.forEach(function (D) { if (doors.indexOf(D) < 0) doors.push(D); }); }
      doors.sort(function (a, b) { return Math.hypot(a[0] - cam.x, a[2] - cam.z) - Math.hypot(b[0] - cam.x, b[2] - cam.z); });
      for (i = 0; i < 6; i++) { var D = doors[i]; o = 32 + i * 4; if (D) { U[o] = D[0]; U[o + 1] = D[1]; U[o + 2] = D[2]; U[o + 3] = D[3]; } else { U[o + 1] = -1e4; U[o + 3] = 1; } }
    }
    var to = 1 - roomLight(cam); S.inside += (to - S.inside) * (dt > 0.2 ? 1 : 1 - Math.exp(-dt * 2.2));   // the eye takes a moment to get used to it
  };

  // the uniforms every material with haze gets (cloned per material, so textures and arrays must stay the same objects)
  S.share = function () { return { uHazeRing: S.fogU, uRooms: S.roomU, tSky: S.U.tSky, uSky: S.U.uSky, uGround: { value: S.groundV } }; };

  // ------------------------------------------------------------------ clouds
  // One picture of the sky is drawn strip by strip: uAir (the clear sky from the table), clouds marched between two heights,
  // thin high cloud, a city's glow. cloud: cover 0..1, dense, base (m), thick (m), dark (how heavy), high (thin high cloud)
  S.cloud = { cover: 0.42, dens: 1, base: 1300, thick: 1100, high: 0.35, haze: 1 };
  var CLOUD_FS = [
    'uniform sampler2D tAir; uniform highp sampler3D tN; uniform vec3 uS; uniform float uAz; uniform vec3 uSunCl; uniform vec3 uUp; uniform vec3 uBelow; uniform vec4 uC; uniform vec4 uC2; uniform vec2 uWind; uniform vec3 uGlow; uniform vec3 uDark; uniform float uMoonK; varying vec2 vUv;',
    'float n3(vec3 p){ return texture(tN, p).r; }',
    'float remap(float x, float a, float b){ return clamp((x - a) / (b - a), 0.0, 1.0); }',
    // how thick the cloud is at p (metres; y above the sea)
    'float dens(vec3 p, bool fine){ float h = (p.y - uC.z) / uC.w; if (h < 0.0 || h > 1.0) return 0.0; vec2 q = p.xz + uWind;',
    '  float big = texture(tN, vec3(q / 23000.0, 0.31)).g * 0.62 + texture(tN, vec3(q / 9000.0, 0.72)).g * 0.38, cov = uC.x;',
    '  float c = smoothstep(1.0 - cov - 0.10, 1.0 - cov + 0.22, big); if (c <= 0.16) return 0.0; c = (c - 0.16) / 0.84;',
    '  float shape = smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(0.35 * c + 0.1, 1.0 * c + 0.08, h));',
    '  float d = remap(n3(vec3(q.x, p.y * 1.25, q.y) / 3600.0) * shape, 0.62 - 0.34 * c - 0.42 * uC2.y * c, 1.0) ; if (d <= 0.0) return 0.0;',
    '  if (fine) { float e = n3(vec3(q.x, p.y - uWind.x * 0.2, q.y) / 760.0); float e2 = n3(vec3(q.x, p.y, q.y) / 210.0); d = remap(d, (1.0 - e * 0.72 - e2 * 0.28) * 0.52 * (1.0 - 0.35 * c) * (1.0 - 0.6 * uC2.y), 1.0); }',
    '  return d * uC.y * smoothstep(0.02, 0.30, c); }',
    'float hg(float c, float g){ return (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }',
    'void main(){',
    '  float a = vUv.x * 6.2831853 - 3.1415927, e = ((vUv.y * 0.9 + 0.55) * (vUv.y * 0.9 + 0.55) - 0.3025) / 1.8 * 1.5707963; vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));',
    '  float sa = uAz, ra = abs(mod(a - sa + 3.1415927, 6.2831853) - 3.1415927) / 3.1415927; vec3 bg = texture(tAir, vec2((ra * float(AIR_A - 1) + 0.5) / float(AIR_A), (vUv.y * float(AIR_E - 1) + 0.5) / float(AIR_E))).rgb;',
    '  bg += uDark + uGlow * (0.03 + 1.1 * exp(-max(d.y, 0.0) * 7.0));',      // the city's light in the haze over it
    '  vec3 col = vec3(0.0); float tr = 1.0, mu = dot(d, uS);',
    // thin high cloud
    '  if (uC2.x > 0.0) { float t = 7500.0 / max(d.y + 0.06, 0.03); vec2 q = d.xz * t + uWind * 1.7; float w = texture(tN, vec3(q.x / 31000.0, q.y / 9000.0, 0.1)).r * 0.6 + texture(tN, vec3(q.x / 12000.0 + 0.3, q.y / 3300.0, 0.5)).r * 0.4, m = texture(tN, vec3(q / 61000.0, 0.9)).g; float ci = smoothstep(0.42, 0.95, w) * smoothstep(0.35, 0.7, m) * uC2.x * 0.55 * smoothstep(0.0, 0.10, d.y); vec3 cc = uSunCl * (0.16 + 0.9 * hg(mu, 0.7)) + uUp * 0.55; bg = mix(bg, cc, ci); tr *= 1.0 - ci * 0.6; }',
    '  float open = tr; tr = 1.0;',
    '  if (uC.x > 0.01) {',
    '    float R0 = 6371000.0, b = R0 * d.y, t0 = -b + sqrt(b * b + 2.0 * R0 * uC.z + uC.z * uC.z), hh = uC.z + uC.w, t1 = -b + sqrt(b * b + 2.0 * R0 * hh + hh * hh); t1 = min(t1, t0 + uC.w * 5.0);',
    '    if (t0 < 60000.0) { float ds = (t1 - t0) / float(STEPS), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t = t0 + ds * j, far = 0.0, w = 0.0;',
    '      float ph = mix(hg(mu, 0.75), hg(mu, -0.15), 0.45) * 12.566;',
    '      for (int i = 0; i < STEPS; i++) { vec3 p = d * t; p.y += t * t * (1.0 - d.y * d.y) / (2.0 * R0); float s = dens(p, true);',
    '        if (s > 0.003) { float od = 0.0, l = 60.0; vec3 q = p; for (int k = 0; k < LSTEPS; k++) { q += uS * l; od += dens(q, k < 2) * l; l *= 1.9; }',
    '          float h = clamp((p.y - uC.z) / uC.w, 0.0, 1.0), x = od * 0.030; float beam = exp(-x) * 0.80 + exp(-x * 0.25) * 0.24 + exp(-x * 0.06) * 0.05 * (1.0 - uC2.y); beam *= 1.0 - 0.45 * exp(-s * 18.0);',
    '          vec3 lit = uSunCl * beam * (0.34 + 0.34 * ph) + uUp * (0.30 + 0.62 * h) * (1.0 - 0.5 * uC2.y) + (uBelow + uGlow * 2.2) * (1.0 - h) * 0.55;',
    '          float k = exp(-s * ds * 0.030); col += tr * (1.0 - k) * lit; far += tr * (1.0 - k) * t; w += tr * (1.0 - k); tr *= k; if (tr < 0.015) break; }',
    '        t += ds; }',
    '      if (w > 0.0) { float f = exp(-(far / w) * uC2.z / 26000.0) ; col = mix(bg * w, col, f); tr = min(tr, 1.0); }',
    '    } }',
    '  float thin = smoothstep(0.04, 0.35, 1.0 - tr); gl_FragColor = vec4(mix(bg, bg * tr + col, thin), open * mix(1.0, tr, thin));',
    '}'].join('\n');
  var NOISE_FS = [   // red: billowy 3D noise for the clouds' shape; green: the same at large scale, for where there are any. Both repeat
    'uniform float uZ; varying vec2 vUv;',
    'vec3 h3(vec3 p){ uvec3 q = uvec3(ivec3(p) + 1024) * uvec3(1597334673u, 3812015801u, 2798796415u); q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u); return vec3(q) / 4294967295.0; }',
    'float worley(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i; float m = 1.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), r = o + h3(mod(i + o, n)) - f; m = min(m, dot(r, r)); } return 1.0 - sqrt(m); }',
    'float grad(vec3 i, vec3 f, float n){ vec3 g = h3(mod(i, n) + 77.0) * 2.0 - 1.0; return dot(normalize(g + 1e-4), f); }',
    'float perlin(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float r = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1.0 - u, u, o); r += w.x * w.y * w.z * grad(i + o, f - o, n); } return r; }',
    'void main(){ vec3 p = vec3(vUv, uZ); float w = worley(p, 4.0) * 0.625 + worley(p, 8.0) * 0.25 + worley(p, 16.0) * 0.125, q = (perlin(p, 4.0) + 0.5 * perlin(p, 8.0) + 0.25 * perlin(p, 16.0)) * 0.75 + 0.5;',
    '  float a = clamp((q - (w - 1.0)) / (2.0 - w) , 0.0, 1.0); float g = (perlin(p + 0.37, 3.0) + 0.55 * perlin(p, 6.0) + 0.3 * perlin(p, 12.0)) * 0.95 + 0.5;',
    '  gl_FragColor = vec4(smoothstep(0.25, 0.95, w * 0.62 + a * 0.38), smoothstep(0.12, 0.88, g), 0.0, 1.0); }'].join('\n');
  var A, B, live, airT, quad, scene, cam, cloudM, mixM, strip = -1, STRIPS = 240, fade = 1, wx = 0, wz = 0, _c = new T.Color();
  S.groundV = new Float32Array(3);
  function pass(fs, u, defs) { return new T.ShaderMaterial({ uniforms: u, defines: defs || {}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; precision highp sampler3D;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending }); }

  S.load = function () { tables(); return Promise.resolve(); };
  // (called by R.init before anything compiles)
  S.build = function () {
    var low = R.qname === 'low', high = R.qname === 'high', W = low ? 1024 : high ? 3072 : 2048, H = low ? 320 : high ? 896 : 640, r = R.renderer;
    var o = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    A = new T.WebGLRenderTarget(W, H, o); B = new T.WebGLRenderTarget(W, H, o); live = S.live = new T.WebGLRenderTarget(W, H, Object.assign({}, o, { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }));
    r.initRenderTarget(live); live.texture.isTexture = false; S.U.tSky.value = live.texture; S.U.uGround.value = S.groundV;
    airT = new T.DataTexture(new Uint16Array(NA * NE * 4), NA, NE, T.RGBAFormat, T.HalfFloatType); airT.minFilter = airT.magFilter = T.LinearFilter; airT.generateMipmaps = false;
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    quad = new T.Mesh(g); quad.frustumCulled = false; scene = new T.Scene(); scene.add(quad); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // the noise, once
    var N = 64, nt = new T.WebGL3DRenderTarget(N, N, N, { format: T.RGFormat, type: T.UnsignedByteType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    nt.texture.wrapS = nt.texture.wrapT = nt.texture.wrapR = T.RepeatWrapping; var nm = pass(NOISE_FS, { uZ: { value: 0 } }); quad.material = nm;
    for (var i = 0; i < N; i++) { nm.uniforms.uZ.value = (i + 0.5) / N; r.setRenderTarget(nt, i); r.render(scene, cam); } r.setRenderTarget(null); nm.dispose(); S.noise = nt.texture;
    cloudM = pass(CLOUD_FS, { tAir: { value: airT }, tN: { value: nt.texture }, uS: { value: new T.Vector3(0, 1, 0) }, uAz: { value: 0 }, uSunCl: { value: new T.Vector3() }, uUp: { value: new T.Vector3() }, uBelow: { value: new T.Vector3() }, uC: { value: new T.Vector4() }, uC2: { value: new T.Vector4() }, uWind: { value: new T.Vector2() }, uGlow: { value: new T.Vector3() }, uDark: { value: new T.Vector3() }, uMoonK: { value: 0 } }, { AIR_A: NA, AIR_E: NE, STEPS: low ? 16 : high ? 40 : 28, LSTEPS: low ? 3 : 5 });
    mixM = pass('uniform sampler2D tA; uniform sampler2D tB; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor = mix(texture2D(tA, vUv), texture2D(tB, vUv), uK); }', { tA: { value: null }, tB: { value: null }, uK: { value: 1 } });

    S.domeU = { uSunD: { value: new T.Vector3(0, 1, 0) }, uSunK: { value: new T.Vector3() }, uMoonD: { value: new T.Vector3(0, 1, 0) }, uMoonC: { value: new T.Vector3() }, uStar: { value: 0 }, uFl: { value: 0 }, tN: { value: nt.texture }, uSize: { value: new T.Vector2(W, H) } };
    var mat = S.mat = new T.ShaderMaterial({
      uniforms: Object.assign({}, S.U, S.domeU), side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.999999; }',   // (behind everything as far as 11 km; with one nine less it lay before the city beyond 7 km)
      fragmentShader: 'precision highp sampler3D;\n' + S.GLSL + '\n' + S.HAZE_GLSL + [
        '', 'uniform vec3 uSunD; uniform vec3 uSunK; uniform vec3 uMoonD; uniform vec3 uMoonC; uniform float uStar; uniform float uFl; uniform sampler3D tN; uniform vec2 uSize; varying vec3 vD;',
        'vec4 at(vec2 uv){ vec2 p = uv * uSize - 0.5, i = floor(p), f = p - i; vec2 a = f * f, b = a * f, w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0, w2 = 1.0 - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / uSize, h1 = (i + 1.5 + w3 / g1) / uSize;',
        '  return (textureLod(tSky, vec2(h0.x, h0.y), 0.0) * g0.x + textureLod(tSky, vec2(h1.x, h0.y), 0.0) * g1.x) * g0.y + (textureLod(tSky, vec2(h0.x, h1.y), 0.0) * g0.x + textureLod(tSky, vec2(h1.x, h1.y), 0.0) * g1.x) * g1.y; }',
        'float h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }',
        'void main(){ vec3 d = normalize(vD); vec2 uv = skyUV(d);',
        // the picture is a few times coarser than the screen: small noise pushes its edges about, which reads as wisps
        '  vec4 s = at(uv); if (s.a < 0.985) { vec3 q = d * 9.0; vec2 n = vec2(texture(tN, q).r, texture(tN, q.zxy + 0.4).r) - 0.5, m = vec2(texture(tN, q * 3.1).r, texture(tN, q.yzx * 3.1 + 0.2).r) - 0.5; s = at(uv + (n * 5.0 + m * 2.2) * smoothstep(0.05, 0.6, 1.0 - s.a) / uSize); }',
        '  vec3 c = s.rgb; float a = s.a * s.a;',
        '  float x = dot(d, uSunD), g = max(1.0 - x, 0.0); c += uSunK * a * (smoothstep(0.0000135, 0.0000095, g) * 60.0 + 0.5 * exp(-g * 9000.0) + 0.05 * exp(-g * 700.0));',
        '  float mg = 1.0 - dot(d, uMoonD); if (mg < 0.0004) { vec3 mx = normalize(cross(uMoonD, vec3(0.0, 1.0, 0.0))), my = cross(mx, uMoonD); vec2 q = vec2(dot(d, mx), dot(d, my)) / 0.0052; float r = length(q); float mare = texture(tN, vec3(q * 0.11 + 0.3, 0.4)).r; c += uMoonC * a * (smoothstep(1.0, 0.94, r) * (0.55 + 0.6 * mare) * 9.0 + 0.12 * exp(-r * 0.9)); }',
        '  if (uStar > 0.0 && d.y > 0.05) { vec3 q = d * 190.0, i = floor(q); float k = h(i); if (k > 0.9965) { vec3 o = fract(q) - 0.5; c += vec3(0.9, 0.95, 1.0) * uStar * a * smoothstep(0.055, 0.0, length(o)) * (k - 0.9965) * 240.0 * smoothstep(0.05, 0.4, d.y); } }',
        '  c += uFl * vec3(0.42, 0.48, 0.66) * (0.35 + 0.9 * texture(tN, d * 0.8).r) * (1.0 - s.a);',
        '  c = mix(c, hazeAt(d), 1.0 - exp(-uHazeRing[32].z * uHazeRing[32].x / (uHazeRing[32].y * max(d.y, 0.004))));',
        '  c *= mix(1.0, 0.14, smoothstep(-0.006, -0.03, d.y) * smoothstep(40.0, 12.0, cameraPosition.y));',   // (from the street, what shows below the horizon is a hairline gap between two pieces of ground: as dark as they are)
        '  gl_FragColor = vec4(min(c, vec3(60.0)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'].join('\n')
    });
    mat.customProgramCacheKey = function () { return 'gb-dome'; };
    S.dome = new T.Mesh(new T.SphereGeometry(1, 32, 16), mat);
    S.dome.scale.setScalar(1000); S.dome.frustumCulled = false; S.dome.renderOrder = 20;   // last of the solid things: its shader only runs where nothing stands before the sky
    R.scene.add(S.dome);
    // three only lights a material from the surroundings when it is given a reflection map: a tiny empty one, never read
    var pm = new T.PMREMGenerator(r), es = new T.Scene(); es.background = new T.Color(0); S.rt = pm.fromScene(es, 0, 0.1, 10, { size: 16 }); pm.dispose(); R.scene.environment = S.rt.texture; R.scene.environmentIntensity = 1;
  };

  // ------------------------------------------------------------------ every frame
  var FAR0 = [0.36, 0.29, 0.19], FAR1 = [0.14, 0.10, 0.05];
  var _s = [0, 0, 0], up = [0, 0, 0], sunT = [0, 0, 0], clT = [0, 0, 0], airUp = [0, 0, 0], WB = [1, 1, 1], jump = true, lum = function (c) { return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; };
  // a new table is finished every NE / 2 frames while the sun is low, every NE * 2 when it is high or long gone (the clock runs half a minute a second), and at dusk each is much darker than the last: until the next one, the sky goes over from the one before (prev) to it; go: how far
  var go = 1, half = 0, _p = [0, 0, 0], _q = [0, 0, 0], raw = [0, 0, 0], rawP = [0, 0, 0];
  function tap(t, k, l, a, b, o) { for (var c = 0; c < 3; c++) o[c] = (t[k + c] * (1 - a) + t[k + 3 + c] * a) * (1 - b) + (t[l + c] * (1 - a) + t[l + 3 + c] * a) * b; }
  function clear(el, az, o) {
    var x = Math.abs(((az + PI) % TAU + TAU) % TAU - PI) / PI * (NA - 1), y = vOf(el) * (NE - 1), i = Math.min(NA - 2, x | 0), j = Math.min(NE - 2, y | 0), a = x - i, b = y - j, k = (j * NA + i) * 3, l = k + NA * 3;
    tap(sky, k, l, a, b, _p); if (go < 1) { tap(prev, k, l, a, b, _q); for (var c = 0; c < 3; c++) _p[c] = _q[c] + (_p[c] - _q[c]) * go; } o[0] = _p[0]; o[1] = _p[1]; o[2] = _p[2]; return o;
  }
  function airRows(n) {   // true when a new table is finished
    for (; n > 0; n--) {
      if (row === 0) rowSun = S.true.y;
      for (var i = 0; i < NA; i++) { air(Math.max(0.002, elOf(row / (NE - 1))), i / (NA - 1) * PI, rowSun, _o); var k = (row * NA + i) * 3; next[k] = _o[0] * E0; next[k + 1] = _o[1] * E0; next[k + 2] = _o[2] * E0; }
      if (++row === NE) { var t = prev; prev = sky; sky = next; next = t; row = 0; publish(); return true; }
    }
    return false;
  }
  // What a camera makes of a clear sky. The table above is right for the light that falls from it, but shown as it is it was far too pale: a photograph of the skyline from the Brooklyn Bridge
  // (15 June 2024, 8:38; same place, same hour) has #6189ce where ours had #a4b8d0, and nine other open photographs of clear days lie between #325096 and #79a1d3. Film and phones expose for the
  // sunlit walls and hold the sky back, most of all near the horizon. So what one SEES of a clear sky by day (the dome, its mirror in glass and water, the haze) is darker and bluer than what lights
  // the streets. Not under clouds and not while the sun is low
  S.FILM = [0.47, 0.80, 1.65, 1.35];   // [light left low down, high up, colour, blue low down]
  // (the blue hour: from a quarter of an hour after sunset photographs show a deep even blue, #3273ab from the Empire State Building on 21 May 2024, where ours stayed pale violet with a pink edge)
  function film(o, el) {
    var C = S.cloud, dusk = ss(-S.elev, 2.5, 6.5) * (1 - 0.8 * ss(C.cover, 0.55, 0.95)); if (dusk > 0) { var y = lum(o), low = 1 - 0.35 * (1 - ss(el / RAD, 0, 9)), D = 0.68 * dusk * low; for (var i = 0; i < 3; i++) o[i] = M.lerp(o[i], y * (i === 0 ? 0.40 : i === 1 ? 1.02 : 1.95), D) * (1 - 0.24 * dusk); return o; }
    var k = ss(S.elev, 5, 16) * (1 - ss(C.cover, 0.55, 0.95)) * (1 - Math.min(1, 1.5 * (C.gloom || 0))); if (k <= 0) return o; el /= RAD;
    var F = S.FILM, g = 1 + (M.lerp(F[0], F[1], ss(el, 6, 50)) - 1) * k, q = 1 + (F[2] - 1) * (1 - 0.4 * ss(el, 20, 60)) * k, b = 1 + (F[3] - 1) * (1 - 0.8 * ss(el, 15, 45)) * k, l = lum(o);
    for (var c = 0; c < 3; c++) o[c] = Math.max(0, l + (o[c] - l) * q) * g; o[0] *= 1 - 0.04 * k; o[2] *= b; return o;
  }
  function publish() {   // the table's average light on level ground
    go = 1; for (var c = 0; c < 3; c++) { rawP[c] = raw[c]; raw[c] = 0; }
    for (var j = 0; j < 8; j++) { var el = (j + 0.5) / 8 * PI / 2, w = Math.sin(el) * Math.cos(el) * PI / 8; for (var i = 0; i < 12; i++) { clear(el, i / 12 * TAU, _s); for (c = 0; c < 3; c++) raw[c] += _s[c] * w / 12; } } go = 0;
  }
  S.jump = function () { jump = true; };
  // the grade: R.LOOK (render.js) by the sun's height. w: RP.Weather's numbers of the moment
  S.underU = { value: 0 };
  S.update = function (dt) {
    var h = RP.Clock.h, W = RP.Weather, C = S.cloud, i, j, c, k, first = jump || S.now;
    S.sunAt(h, S.true); S.moonAt(h, S.moon); var el = S.elev = Math.asin(S.true.y) / RAD;
    if (first) { row = 0; airRows(NE); go = 1; } else { half ^= 1; var rows = Math.abs(el) < 14 ? 2 : half; if (rows) airRows(rows); go = Math.min(1, go + (rows || 0) / NE); }
    for (c = 0; c < 3; c++) airUp[c] = rawP[c] + (raw[c] - rawP[c]) * go;
    var X = Math.min(S.XMAX, curve(S.EYE, el) / Math.max(1e-7, lum(airUp))); S.X = X; S.lampK = Math.min(1, X / S.XMAX); S.lampK = Math.pow(S.lampK, M.lerp(0.5, 0.30, ss(-el, -2, 2)));   // (just after sunset a lit window already outshines the sky)
    RP.night = ss(-el, -1, 5);
    look2(TL, NH, NU, 0.03, S.true.y, sunT); look2(TL, NH, NU, 2.2, S.true.y, clT);
    var disc = ss(el, -0.8, 0.9), cov = C.cover, thick = ss(cov, 0.55, 0.95), grey = C.gloom || 0;
    // (a photograph of a street in evening sun is exposed for the sun: its light is held to about three times the shade's)
    var full = E0 / PI * X, hold = 1 / Math.max(1, Math.max(lum(sunT) * full / 1.5, sunT[0] * full / 2.3)), sk = full * hold * disc * (1 - thick);
    // the eye gets used to the colour of the light as well, but only half way: an evening stays warm without everything turning red
    var wl = lum(airUp) * X + lum(sunT) * sk * 0.35 + 1e-6; for (c = 0; c < 3; c++) WB[c] = Math.min(1.6, Math.pow(wl / (airUp[c] * X + sunT[c] * sk * 0.35 + 1e-6), 0.36)); k = 1 / Math.max(1e-3, lum(WB)); for (c = 0; c < 3; c++) { WB[c] *= k; sunT[c] *= WB[c]; clT[c] *= WB[c]; }
    var moonK = ss(-el, 6, 10) * (1 - thick) * ss(S.moon.y, 0.05, 0.25) * 0.065, useMoon = el < -2.5;
    var glow = S.lampK; S.glow = [0.022 * glow * (1 + 0.15 * thick), 0.019 * glow * (1 + 0.35 * thick), 0.018 * glow * (1 + 0.75 * thick)]; var dark = S.dark = [0.0030 * glow, 0.0046 * glow, 0.0095 * glow];   // (a clear night over the city is nearly black in photographs; clouds hang there lit from below)
    // the directional light moves in steps too small to see: shadows keep still between them (and the trees need not be sorted again)
    var D = useMoon ? S.moon : S.true, held = R.sunDir;
    if (first || held.dot(D) < 0.9999985 || S.wasMoon !== useMoon) { held.copy(D); if (held.y < 0.035) { held.y = 0.035; held.normalize(); } R.sunMoved = true; } S.wasMoon = useMoon;
    if (useMoon) { R.sun.color.setRGB(0.62, 0.78, 1.0); R.sun.intensity = moonK; } else { var mx = Math.max(sunT[0], sunT[1], sunT[2], 1e-4); R.sun.color.setRGB(sunT[0] / mx, sunT[1] / mx, sunT[2] / mx); R.sun.intensity = mx * sk; }
    // light from the clouds: they are lit by the sun and the air and hide the blue
    var sunUp = Math.max(0, S.true.y), cl = [0, 0, 0], sc = full * (el > 2 ? hold : 1 / Math.max(1, lum(clT) * full / 1.3)) * ss(el, -4.5, 1), opaq = ss(cov, 0.1, 0.95); 
    var white = 0.6 * (1 - ss(el, 2, 9)), clL = lum(clT);   // (a low sun's red comes down through the cloud half washed out)
    for (c = 0; c < 3; c++) cl[c] = (M.lerp(clT[c], clL, white) * sc * (0.16 + 0.22 * sunUp) * (1 - 0.72 * grey) + airUp[c] * X * WB[c] * 0.75 * (1 - 0.5 * grey) + S.glow[c] * 1.6 + (W.flash || 0) * (0.5 + 0.12 * c));
    // (under a closed sky by day walls are much darker than the clouds: about 1 to 6 in photographs, where all of that light made it 1 to 2; the camera opens a little for it, S.under. Rain has its own numbers)
    var under = thick * ss(el, 0, 12) * (1 - ss(grey, 0.4, 0.75));
    // (seen from a tower the same city is mostly roofs with the whole sky above them, and the eye opens for it: the cut goes and more light comes, 60 to 240 m up)
    var air = ss(R.camera.position.y, 60, 240); S.under = under; S.underU.value = under;   // (render.js: and the camera opens a little; water.js)
    var f = S.fogU.value, amb = 1.12 * (1 + 0.8 * S.lampK) * (1 - 0.45 * under + 1.0 * under * air), sh = [], n = 0, gr = S.groundV, bare = M.lerp(1, 0.75, thick);
    for (i = 0; i < 27; i++) sh.push(0);
    up[0] = up[1] = up[2] = 0;
    var turn = Math.atan2(S.true.z, S.true.x);
    for (j = 0; j < 7; j++) {   // up the sky
      var e2 = (j + 0.5) / 7 * PI / 2, ce = Math.cos(e2), se = Math.sin(e2), dw = ce * (PI / 2 / 7) * (TAU / 12), hide = opaq * M.lerp(0.95, 0.8, se);
      for (i = 0; i < 12; i++) {
        var az = i / 12 * TAU, x = Math.cos(az) * ce, z = Math.sin(az) * ce; clear(e2, az - turn, _s);
        for (c = 0; c < 3; c++) { var v = Math.min(_s[c] * X * WB[c], 6) * (1 - hide) + cl[c] * hide + dark[c] + S.glow[c] * (0.03 + 1.1 * Math.exp(-se * 7)); up[c] += v * se * dw / PI; add(sh, c, x, se, z, v * dw); }
      }
    }
    // A camera (and an eye) takes the colour of the shade for grey: beside photographs of the same corners our shade was granite blue. So by day the light that falls from
    // the sky is most of the way to grey, as bright as before; the sky itself, what mirrors it, dusk and night keep their colours. S.neutral: how much of the way
    var nk = S.neutral * ss(el, 2, 14) * (1 - 0.6 * grey), nl = lum(up), g3 = [1, 1, 1], u0 = up.slice(); if (nk > 0) { for (c = 0; c < 3; c++) g3[c] = Math.pow(nl / Math.max(1e-5, up[c]), nk); k = nl / Math.max(1e-5, lum([up[0] * g3[0], up[1] * g3[1], up[2] * g3[2]])); for (c = 0; c < 3; c++) { g3[c] *= k; up[c] *= g3[c]; } for (i = 0; i < 27; i++) sh[i] *= g3[i % 3]; }
    var lit = useMoon ? moonK : R.sun.intensity, sc3 = R.sun.color;
    // (what lies in the sun has both lights on it and was right before: the sun takes over the blue that the sky gave up)
    if (nk > 0 && !useMoon && lit > 0.02) { k = S.sunBlue * ss(lit, 0.1, 0.6) / (lit * 0.6); var sr = [sc3.r + (u0[0] - up[0]) * k, sc3.g + (u0[1] - up[1]) * k, sc3.b + (u0[2] - up[2]) * k], sl = lum([sc3.r, sc3.g, sc3.b]) / Math.max(1e-4, lum(sr)); sc3.setRGB(Math.max(0, sr[0] * sl), Math.max(0, sr[1] * sl), Math.max(0, sr[2] * sl)); }
    for (c = 0; c < 3; c++) { var alb = c === 0 ? 0.20 : c === 1 ? 0.185 : 0.165; gr[c] = alb * (up[c] + (c === 0 ? sc3.r : c === 1 ? sc3.g : sc3.b) * lit * held.y * 0.55); }
    for (j = 0; j < 4; j++) { e2 = -(j + 0.5) / 4 * PI / 2; ce = Math.cos(e2); for (i = 0; i < 6; i++) { az = i / 6 * TAU; for (c = 0; c < 3; c++) add(sh, c, Math.cos(az) * ce, Math.sin(e2), Math.sin(az) * ce, gr[c] * 1.35 * ce * (PI / 8) * (TAU / 6)); } }
    // (what lies flat looks at all of that sky and keeps more of it than a wall: + (y + y y) / 2 of what the cut took, written in the nine numbers)
    if (under > 0.01) for (c = 0; c < 3; c++) { k = up[c] * 0.30 * under * (1 - 0.5 * air); sh[3 + c] += k * 0.5; sh[c] += k / 6; sh[18 + c] -= k / 12; sh[24 + c] -= k * 0.25; }
    for (i = 0; i < 27; i++) f[102 + i] = sh[i] * amb;
    // the haze: the sky near the horizon and higher up, less bright straight into the sun than the sky itself
    var hz = W.haze, dayK = ss(el, 4, 22) * (1 - 0.8 * grey);   // (FAR: by day the air near the ground is a pale grey-blue in photographs, not white: the far shore stands darker before it)
    for (i = 0; i < 16; i++) for (j = 0; j < 2; j++) {
      clear(j ? 0.42 : 0.10, (i - 8) / 16 * TAU, _s); k = (j * 16 + i) * 3; hide = opaq * (j ? 0.8 : 0.72);
      var sq = 1 / (1 + lum(_s) * X * 0.24); for (c = 0; c < 3; c++) _s[c] *= X * WB[c]; film(_s, j ? 0.42 : 0.10); for (c = 0; c < 3; c++) { v = _s[c] * sq; f[k + c] = (v * (1 - hide) + cl[c] * hide * 0.96) * (j ? 0.97 : 0.94) * (1 - (j ? FAR1 : FAR0)[c] * dayK) + dark[c] + S.glow[c] * (j ? 0.10 : 0.62); }
    }
    f[96] = hz[0]; f[97] = 1 / hz[1]; f[98] = hz[2]; f[99] = turn / TAU; f[100] = 0.55 * ss(-el, -16, -3) * (1 - ss(-el, 4, 9)) * (1 - 0.7 * grey);   // (f[100]: how much darker the haze is in front of what stands near, while the sun is low: towers before a sunset are dark)
    R.fog.density = hz[0]; R.fog.color.setRGB(f[0], f[1], f[2]);
    R.hemi.color.setRGB(up[0], up[1], up[2]); R.hemi.groundColor.setRGB(gr[0], gr[1], gr[2]); R.hemi.intensity = amb; R.rimU.value.copy(R.hemi.color).multiplyScalar(0.34);
    var q = S.domeU; q.uSunD.value.copy(S.true); q.uSunK.value.set(sunT[0], sunT[1], sunT[2]).multiplyScalar(sk * 1.2); q.uMoonD.value.copy(S.moon); q.uMoonC.value.set(0.9, 0.95, 1).multiplyScalar(0.06 + 0.2 * S.lampK).multiplyScalar(ss(S.moon.y, 0, 0.1)); q.uFl.value = W.flash || 0; q.uStar.value = 0.10 * ss(-el, 8, 13);
    RP.CityLight.light(R.sun, up);
    R.grade(el, W, dt);
    // the picture
    wx += dt * 14; wz += dt * 5; S.cl = cl; S.clT = clT; S.sc = sc;
    if (first) { start(); while (strip >= 0) draw1(STRIPS); A.done = B.done; fade = 1; blend(); jump = false; S.ready = true; return; }
    if (strip < 0 && fade >= 1) start();
    if (strip >= 0) draw1(1);
    if (strip < 0 && fade < 1) { fade = Math.min(1, fade + dt / 4); if (fade >= 1 || (R.frame & 3) === 0) blend(); }
  };
  function add(sh, c, x, y, z, v) {   // one more bit of light into the nine numbers (Ramamoorthi and Hanrahan), as white-surface brightness
    var k = v / PI; sh[c] += k * 0.25; sh[3 + c] += k * 0.5 * y; sh[6 + c] += k * 0.5 * z; sh[9 + c] += k * 0.5 * x;
    sh[12 + c] += k * 0.9375 * x * y; sh[15 + c] += k * 0.9375 * y * z; sh[18 + c] += k * 0.078125 * (3 * z * z - 1); sh[21 + c] += k * 0.9375 * x * z; sh[24 + c] += k * 0.234375 * (x * x - y * y);
  }
  function start() {
    var X = S.X, d = airT.image.data, i, u = cloudM.uniforms, C = S.cloud, H = T.DataUtils.toHalfFloat; for (i = 0; i < NA * NE; i++) { for (var c = 0; c < 3; c++) _s[c] = (prev[i * 3 + c] + (sky[i * 3 + c] - prev[i * 3 + c]) * go) * X * WB[c]; film(_s, elOf(Math.floor(i / NA) / (NE - 1))); for (c = 0; c < 3; c++) d[i * 4 + c] = H(Math.min(6000, _s[c])); d[i * 4 + 3] = 15360; } airT.needsUpdate = true;
    u.uS.value.copy(S.true); u.uAz.value = Math.atan2(S.true.z, S.true.x); if (u.uS.value.y < 0.03) { u.uS.value.y = 0.03; u.uS.value.normalize(); }
    // (from a little before the sun is down until a quarter of an hour after, it lights the clouds from below through all of the air: gold, then crimson)
    var k = S.sc * 1.15, el = S.elev, ag = ss(el, -5.5, -1.2) * (1 - ss(el, 0.5, 3)) * (1 - 0.8 * (C.gloom || 0)) * lum(airUp) * X * 3.2, red = ss(-el, -1, 3), T0 = [S.clT[0] * k, S.clT[1] * k, S.clT[2] * k], dim = 1 - 0.6 * (ag > 0 ? ss(-el, -0.5, 1) : 0);
    u.uSunCl.value.set(T0[0] * dim + ag * M.lerp(1.55, 1.75, red), T0[1] * dim + ag * M.lerp(0.72, 0.50, red), T0[2] * dim + ag * M.lerp(0.32, 0.33, red)); u.uUp.value.set(airUp[0] * X * WB[0], airUp[1] * X * WB[1], airUp[2] * X * WB[2]); u.uBelow.value.fromArray(S.groundV); u.uGlow.value.fromArray(S.glow); u.uDark.value.fromArray(S.dark);
    if (S.wasMoon) { u.uS.value.copy(S.moon); if (u.uS.value.y < 0.1) { u.uS.value.y = 0.1; u.uS.value.normalize(); } u.uSunCl.value.addScalar(0.02 * S.lampK); }
    u.uC.value.set(C.cover, C.dens, C.base, C.thick); u.uC2.value.set(C.high, C.gloom || 0, C.haze, 0); u.uWind.value.set(wx, wz); strip = 0;
  }
  function draw1(n) {   // n strips of the new picture
    var r = R.renderer, old = r.getRenderTarget(), ac = r.autoClear, h = B.width / STRIPS; r.autoClear = false;
    B.scissorTest = true; B.scissor.set(Math.floor(strip * h), 0, Math.ceil(h * n) + 1, B.height); quad.material = cloudM; r.setRenderTarget(B); r.render(scene, cam); r.setRenderTarget(old); r.autoClear = ac;
    strip += n; if (strip >= STRIPS) { strip = -1; fade = 0; }
  }
  function blend() {   // A, the picture before, into B, the new one
    var r = R.renderer, old = r.getRenderTarget(), k = fade * fade * (3 - 2 * fade); mixM.uniforms.tA.value = A.texture; mixM.uniforms.tB.value = B.texture; mixM.uniforms.uK.value = k; quad.material = mixM; r.setRenderTarget(live); r.render(scene, cam); r.setRenderTarget(old);
    if (fade >= 1) { var t = A; A = B; B = t; }
  }
})();
