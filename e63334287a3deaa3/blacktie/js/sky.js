/*
 * The sky (RP.Sky): a photograph of the whole sky for each time of day (assets/sky, packed by tools/sky; Poly Haven,
 * CC0). Everything that depends on the sky reads the same picture, so it all agrees:
 *
 *   the dome     S.dome, drawn behind everything
 *   the light    S.env, the reflection map: what every standard material is lit by in the shade, and mirrors. Plants
 *                and other Lambert materials take the sky's average light from the hemisphere light instead (R.hemi)
 *   the haze     distant things fade into the sky's own colour in that direction (warm toward the sun, blue away from
 *                it). three's fog chunks are replaced once, before any material compiles, so every material gets it
 *   the sea      mirrors it through skyAt() (sea.js)
 *
 * The pictures hold the sky above the horizon only: once round from left to right with the sun in the middle, from the
 * horizon up to straight overhead, more rows near the horizon. tools/sky/pack.py describes how light is stored and
 * prints S.PIC. R.ATMOS (render.js) says which picture goes with which time of day, and how strong it is.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, S = RP.Sky = {};
  var DIR = 'assets/sky/', VERSION = 1;
  // printed by tools/sky/pack.py: up, the sky's average light on level ground; ring, its colour all the way round at two
  // heights (2 to 7 and 18 to 32 degrees), each as sixteen colours from left to right with the sun at number 8
  S.PIC = {
    afternoon: { up: [0.343, 0.402, 0.593], ring: [   // sun at 45.6 degrees
      0.273, 0.276, 0.346, 0.275, 0.282, 0.348, 0.3, 0.302, 0.367, 0.273, 0.295, 0.378, 0.302, 0.326, 0.409, 0.4, 0.434, 0.532, 0.537, 0.588, 0.71, 0.704, 0.778, 0.938, 0.727, 0.824, 1.014, 0.647, 0.714, 0.854, 0.518, 0.573, 0.686, 0.414, 0.439, 0.529, 0.316, 0.336, 0.411, 0.297, 0.302, 0.356, 0.267, 0.268, 0.323, 0.254, 0.261, 0.33,
      0.099, 0.141, 0.289, 0.113, 0.157, 0.305, 0.208, 0.246, 0.381, 0.209, 0.248, 0.389, 0.165, 0.215, 0.373, 0.362, 0.425, 0.611, 0.357, 0.458, 0.724, 0.566, 0.697, 1.072, 0.553, 0.727, 1.172, 0.407, 0.523, 0.842, 0.236, 0.35, 0.637, 0.282, 0.345, 0.532, 0.311, 0.348, 0.485, 0.111, 0.156, 0.303, 0.134, 0.171, 0.306, 0.14, 0.175, 0.308] },
    golden: { up: [0.222, 0.274, 0.357], ring: [   // sun at 8.9 degrees
      0.299, 0.294, 0.291, 0.248, 0.253, 0.264, 0.164, 0.18, 0.214, 0.171, 0.178, 0.2, 0.201, 0.194, 0.196, 0.331, 0.281, 0.232, 0.519, 0.406, 0.283, 0.831, 0.513, 0.282, 1.119, 0.56, 0.247, 0.505, 0.347, 0.242, 0.378, 0.296, 0.231, 0.165, 0.157, 0.168, 0.121, 0.14, 0.175, 0.139, 0.156, 0.189, 0.191, 0.206, 0.234, 0.256, 0.265, 0.275,
      0.233, 0.346, 0.5, 0.228, 0.337, 0.485, 0.202, 0.299, 0.434, 0.196, 0.266, 0.369, 0.213, 0.264, 0.342, 0.32, 0.341, 0.372, 0.526, 0.536, 0.523, 1.045, 1.095, 1.046, 0.759, 0.819, 0.854, 0.41, 0.511, 0.619, 0.346, 0.441, 0.546, 0.251, 0.301, 0.371, 0.184, 0.25, 0.346, 0.178, 0.256, 0.37, 0.202, 0.298, 0.435, 0.225, 0.33, 0.476] },
    dusk: { up: [0.301, 0.278, 0.364], ring: [   // sun at 4.8 degrees
      0.072, 0.069, 0.09, 0.053, 0.051, 0.068, 0.046, 0.047, 0.065, 0.05, 0.049, 0.066, 0.064, 0.059, 0.074, 0.118, 0.099, 0.111, 0.421, 0.285, 0.204, 3.117, 1.809, 0.698, 4, 3.896, 1.457, 3.988, 2.991, 1.077, 2.413, 1.291, 0.558, 0.99, 0.552, 0.326, 0.364, 0.239, 0.21, 0.201, 0.165, 0.177, 0.135, 0.134, 0.16, 0.098, 0.097, 0.12,
      0.155, 0.144, 0.197, 0.155, 0.141, 0.188, 0.148, 0.139, 0.187, 0.151, 0.143, 0.193, 0.143, 0.135, 0.181, 0.171, 0.156, 0.201, 0.212, 0.188, 0.232, 0.333, 0.28, 0.331, 0.748, 0.505, 0.534, 1.302, 1.11, 1.19, 0.953, 0.861, 0.992, 0.531, 0.496, 0.619, 0.338, 0.319, 0.419, 0.27, 0.25, 0.335, 0.242, 0.219, 0.299, 0.214, 0.193, 0.262] }
  };
  var pics = {};
  // uSky: the sun's direction round the compass (in turns), strength, the brightest light kept, 1: the ground below
  S.U = { tSky: { value: null }, uSky: { value: new T.Vector4(0, 1, 14, 0) }, uAfter: { value: new T.Color(0, 0, 0) }, uGround: { value: new T.Color() }, uHazeRing: { value: null }, uGrade: null };
  // uAfter: light low in the sky across from the sun (a.after): the picture of dusk was nearly black there, over the eastern sea
  // skyAt(direction, lod): the sky's light; a higher lod is a softer picture (rough reflections)
  S.GLSL = [
    'uniform sampler2D tSky; uniform vec4 uSky; uniform vec3 uGround, uAfter;',
    'vec3 skyAt(vec3 d, float lod){',
    '  float e = asin(clamp(d.y, 0.0, 1.0)) * 0.63662;',
    '  float a = atan(d.z, d.x) * 0.1591549 - uSky.x, f = 0.5 - 0.5 * cos(a * 6.28318);',
    '  vec2 uv = vec2(0.5 + a, (sqrt(0.3025 + 1.8 * e) - 0.55) / 0.9);',
    '  vec3 s = pow(textureLod(tSky, uv, lod).rgb, vec3(2.2));',
    '  return (min(s / (1.004 - s), vec3(uSky.z)) + uAfter * f * f * exp(-5.0 * e)) * uSky.y;',
    '}'
  ].join('\n');

  S.load = function () {
    var low = R.qname === 'low';
    return Promise.all(Object.keys(S.PIC).map(function (k) {
      return new Promise(function (res, rej) {
        var im = new Image();
        im.onerror = function () { rej(new Error('sky ' + k)); };
        im.onload = function () {
          var t = pics[k] = new T.Texture(im);   // plain numbers, not a colour picture: the shader undoes its own curve
          t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true;
          t.needsUpdate = true; R.renderer.initTexture(t); res();
        };
        im.src = DIR + k + (low ? '.low' : '') + '.webp?v=' + VERSION;
      });
    }));
  };

  // ------------------------------------------------------------------ the haze
  // S.fogU, 34 vec3s: [0..15] the lower ring and [16..31] the upper one, sixteen colours round the compass joined by a
  // smooth curve, [32] (how dense, 1 / the height over which it thins, how much of it lies over the sky's own picture,
  // which has some already), [33] the sun's direction in turns. It thins with height, so hilltops stay clear above a hazy sea
  S.fogU = S.U.uHazeRing = { value: new Float32Array(102) };
  S.HAZE_GLSL = [
    'uniform vec3 uHazeRing[34];',
    'vec3 hazeAt(vec3 d){',
    '  float t = (atan(d.z, d.x) * 0.1591549 - uHazeRing[33].x + 2.5) * 16.0, f = fract(t), g = 1.0 - f; int n = int(t) + 15;',
    '  vec4 w = vec4(g * g * g, 3.0 * f * f * f - 6.0 * f * f + 4.0, 3.0 * g * g * g - 6.0 * g * g + 4.0, f * f * f) / 6.0;',
    '  int a = n & 15, b = (n + 1) & 15, c = (n + 2) & 15, e = (n + 3) & 15;',
    '  vec3 lo = uHazeRing[a] * w.x + uHazeRing[b] * w.y + uHazeRing[c] * w.z + uHazeRing[e] * w.w;',
    '  vec3 hi = uHazeRing[a + 16] * w.x + uHazeRing[b + 16] * w.y + uHazeRing[c + 16] * w.z + uHazeRing[e + 16] * w.w;',
    '  return mix(lo, hi, smoothstep(0.0, 0.42, d.y));',
    '}',
    'float hazeOver(vec3 v){',   // how much of what lies at v (from the camera) the haze hides
    '  float dy = v.y * uHazeRing[32].y, k = abs(dy) > 0.002 ? (1.0 - exp(-dy)) / dy : 1.0;',
    '  return 1.0 - exp(-uHazeRing[32].x * length(v) * min(1.6, exp(-cameraPosition.y * uHazeRing[32].y)) * k);',
    '}'
  ].join('\n');
  S.patchFog = function () {
    var SC = T.ShaderChunk;
    SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n#endif\n#define fogDepth vFogDepth\n';
    SC.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogDir = mvPosition.xyz * mat3( viewMatrix );\n#endif';
    SC.fog_pars_fragment = '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogDir;\n' + S.HAZE_GLSL + '\n' + S.ROOM_GLSL + '\n' + RP.SunMap.GLSL + '\n' + RP.Shades.GLSL + '\n' + RP.Searchlight.GLSL + '\n' + RP.Lamps.GLSL + '\n#endif\n#define fogDepth vFogDepth\n';
    SC.lights_fragment_begin = '#ifdef USE_FOG\n\tfloat roomK = roomLight( cameraPosition + vFogDir );\n#endif\n' + SC.lights_fragment_begin;   // (1 outdoors; the sun on Low asks for it too, see patchSun)
    SC.lights_fragment_maps += [
      '', '#ifdef USE_FOG', R.q.post ? '' : '\t#if defined( TONE_MAPPING )\n\t\ttoneCool = mix( 0.25, 1.0, roomSun( roomK ) );\n\t#endif',
      '\t#if defined( RE_IndirectDiffuse )', '\t\tirradiance = irradiance * roomK + roomLamps( cameraPosition + vFogDir, inverseTransformDirection( geometryNormal, viewMatrix ) ); iblIrradiance *= roomK;', '\t#endif', '\t#if defined( RE_IndirectSpecular )', '\t\tradiance *= roomK;', '\t#endif', '#endif', RP.Lamps.lit(R.q.post), RP.Searchlight.LIT].join('\n');
    // (before the picture's curve, not after it as three does: on Low that runs in here, on Medium and High in the final pass)
    SC.tonemapping_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, hazeAt( normalize( vFogDir ) ), hazeOver( vFogDir ) );\n#endif\n' + SC.tonemapping_fragment; SC.fog_fragment = '';
    for (var k in T.ShaderLib) if (T.ShaderLib[k].uniforms && T.ShaderLib[k].uniforms.fogColor) { T.ShaderLib[k].uniforms.uHazeRing = S.fogU; T.ShaderLib[k].uniforms.uRooms = S.roomU; T.ShaderLib[k].uniforms.uBeam = RP.Searchlight.U; T.ShaderLib[k].uniforms.uLamps = RP.Lamps.U; T.ShaderLib[k].uniforms.tLamps = { value: RP.Lamps.tex() }; sun(T.ShaderLib[k].uniforms); }
    T.UniformsLib.fog.uHazeRing = S.fogU; T.UniformsLib.fog.uRooms = S.roomU; T.UniformsLib.fog.uBeam = RP.Searchlight.U; T.UniformsLib.fog.uLamps = RP.Lamps.U; T.UniformsLib.fog.tLamps = { value: RP.Lamps.tex() }; sun(T.UniformsLib.fog);
    function sun(u) { u.uSunMap = RP.SunMap.U; u.tSunNear = RP.SunMap.near; u.tSunFar = RP.SunMap.far; u.uGrade = R.gradeU; u.uShade = RP.Shades.U; u.tShade = RP.Shades.tex; }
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
  S.roomU = { value: new Float32Array(64) }; S.inside = S.within = 0;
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
    '}',
    'float roomSun(float k){ return uRooms[14].x < 0.5 ? 1.0 : smoothstep(0.55, 1.0, (k - uRooms[14].y) / (1.0 - uRooms[14].y)); }'   // from roomLight's answer: 1 outdoors and in a doorway, 0 a few steps further in
  ].join('\n').replace('LAMP_K', '46.0');
  function roomLight(p) {   // the same sum, for the eye of the camera
    var U = S.roomU.value, i, j; if (U[56] < 0.5) return 1;
    for (i = 0; i < 32; i += 8) { var dx = p.x - U[i], dz = p.z - U[i + 1]; if (Math.abs(dx * U[i + 2] - dz * U[i + 3]) < U[i + 4] && Math.abs(dx * U[i + 3] + dz * U[i + 2]) < U[i + 5] && p.y > U[i + 6] && p.y < U[i + 7]) {
      var g = 0; for (j = 32; j < 56; j += 4) { var ex = p.x - U[j], ey = p.y - U[j + 1], ez = p.z - U[j + 2], q = Math.max(0, 1 - (ex * ex + ey * ey + ez * ez) / (U[j + 3] * U[j + 3])); g += q * q; } return U[57] + (1 - U[57]) * Math.min(1, g); } }
    return 1;
  }
  S.rooms = function (cam, dt) {
    var U = S.roomU.value, L = (RP.map && RP.map.rooms) || [], near = [], doors = [], i; S.lit = RP.Lamps.U.value[3] > 0;
    for (i = 0; i < L.length; i++) { var r = L[i], d = Math.hypot(r.x - cam.x, r.z - cam.z) - Math.max(r.hx, r.hz); if (d < (r.lamp ? 130 : 70)) near.push([d, r]); }
    U[56] = near.length ? 1 : 0; U[58] = 0;
    if (near.length) {
      near.sort(function (a, b) { return a[0] - b[0]; }); near.length = Math.min(4, near.length); U[57] = near[0][1].dark * (S.lit && !near[0][1].lamp ? 0.35 : 1);   // (by lamplight the evening outside counts for little)
      for (i = 0; i < 4; i++) { var q = near[i] && near[i][1], o = i * 8; U[60 + i] = q ? q.lamp : 0; if (!q) { U[o + 4] = U[o + 5] = -1; continue; } if (q.lamp) U[58] = 1; U[o] = q.x; U[o + 1] = q.z; U[o + 2] = q.c; U[o + 3] = q.s; U[o + 4] = q.hx; U[o + 5] = q.hz + (q.lamp ? 0.35 : 0); U[o + 6] = q.y0; U[o + 7] = q.y1; q.doors.forEach(function (D) { if (doors.indexOf(D) < 0) doors.push(D); }); }
      doors.sort(function (a, b) { return Math.hypot(a[0] - cam.x, a[2] - cam.z) - Math.hypot(b[0] - cam.x, b[2] - cam.z); });
      for (i = 0; i < 6; i++) { var D = doors[i]; o = 32 + i * 4; if (D) { U[o] = D[0]; U[o + 1] = D[1]; U[o + 2] = D[2]; U[o + 3] = D[3]; } else { U[o + 1] = -1e4; U[o + 3] = 1; } }
    }
    var in_ = 1 - roomLight(cam), lamps = S.lit && U[58] < 0.5, k = dt > 0.2 ? 1 : 1 - Math.exp(-dt * 2.2);   // the eye takes a moment to get used to it
    S.inside += (in_ * (lamps ? 0.45 : 1) - S.inside) * k; S.within += (in_ - S.within) * k;
  };

  // ------------------------------------------------------------------ the dome and the reflection map
  S.build = function () {
    S.U.uGrade = R.gradeU;
    var mat = S.mat = new T.ShaderMaterial({
      uniforms: S.U, side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: S.GLSL + '\n' + S.HAZE_GLSL + '\nvarying vec3 vD;\nvoid main(){ vec3 d = normalize(vD); vec3 c = skyAt(d, 0.0);\n c = mix(c, hazeAt(d), (1.0 - uSky.w) * (1.0 - exp(-uHazeRing[32].z * uHazeRing[32].x / (uHazeRing[32].y * max(d.y, 0.004)))));\n c = mix(c, uGround, uSky.w * smoothstep(0.03, -0.09, d.y));\n gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    S.dome = new T.Mesh(new T.SphereGeometry(1, 32, 16), mat);
    S.dome.scale.setScalar(1000); S.dome.frustumCulled = false; S.dome.renderOrder = 0.5;   // (after all that is solid: it fills what is left)
    R.scene.add(S.dome);
    S.pmrem = new T.PMREMGenerator(R.renderer);
  };
  S.repaint = function () { S.pmrem = new T.PMREMGenerator(R.renderer); S.rt = null; };   // (R.repaint: R.setAtmos then paints the reflections again)
  // the ring of a time of day as it is seen: with the light across from the sun (uAfter), at the middle of its two heights
  function ringOf(p, a, i) {
    if (!a.after) return p.ring[i]; var f = 0.5 - 0.5 * Math.cos(((i / 3 | 0) % 16 - 8) / 8 * Math.PI);
    return p.ring[i] + a.after[i % 3] * f * f * Math.exp(-5 * (i < 48 ? 0.05 : 0.28));
  }
  // the time of day: a is an R.ATMOS entry. The sun's own light is R.sun; this sets everything the sky gives
  S.set = function (name, a) {
    var p = S.PIC[name], sun = R.sunDir, turn = Math.atan2(sun.z, sun.x), u = S.U, k = a.sky, i, c;
    u.tSky.value = pics[name]; u.uSky.value.set(turn / (2 * Math.PI), k, 14, 0); u.uGround.value.setRGB(a.bounce[0], a.bounce[1], a.bounce[2]); u.uAfter.value.fromArray(a.after || [0, 0, 0]);
    var f = S.fogU.value, mean = [0, 0, 0];
    for (i = 0; i < 96; i++) { f[i] = ringOf(p, a, i) * k * a.haze; if (i < 48) mean[i % 3] += f[i] / 16; }
    f[96] = a.fogD; f[97] = 1 / a.fogH; f[98] = a.veil == null ? 0.55 : a.veil; f[99] = turn / (2 * Math.PI);
    R.fog.color.setRGB(mean[0], mean[1], mean[2]); R.fog.density = a.fogD;
    R.hemi.color.setRGB(p.up[0] * k, p.up[1] * k, p.up[2] * k); R.hemi.groundColor.copy(u.uGround.value); R.hemi.intensity = a.fill * (a.amb || 1);
    R.rimU.value.copy(R.hemi.color).multiplyScalar(0.34);
    // the reflection map: the same dome with the sun's glare held down (its light is R.sun's; twice would be too much)
    // and the ground below
    var em = S.mat.clone(), scene = new T.Scene(), m2 = new T.Mesh(S.dome.geometry, em);
    em.uniforms = { tSky: u.tSky, uGround: u.uGround, uAfter: u.uAfter, uHazeRing: S.fogU, uSky: { value: new T.Vector4(u.uSky.value.x, k, 3, 1) } };
    m2.scale.setScalar(100); scene.add(m2);
    if (S.rt) S.rt.dispose();
    S.rt = S.pmrem.fromScene(scene, 0);
    em.dispose();
    R.scene.environment = S.rt.texture; R.scene.environmentIntensity = a.amb || 1;
  };
  // evening falls: k 0 is the hour as set, 1 the sun long gone and only a blue rest of light on everything; lit: how many of the
  // rooms are lit and how brightly the lamps glow, 1 as at dusk. R.setAtmos undoes it (the last shot of mission 5, js/story.js)
  S.evening = function (k, lit, lamps) {
    var a = R.atmos, p = S.PIC[a.pic || R.atmosName], d = 1 - 0.56 * k, B = [1 - 0.42 * k, 1 - 0.22 * k, 1], f = S.fogU.value, i;
    for (i = 0; i < 96; i++) f[i] = ringOf(p, a, i) * a.sky * a.haze * d * B[i % 3];
    R.sun.intensity = a.sunI * Math.pow(1 - k, 2); S.U.uSky.value.y = a.sky * d; R.scene.environmentIntensity = (a.amb || 1) * d;
    R.hemi.color.setRGB(p.up[0] * a.sky * B[0], p.up[1] * a.sky * B[1], p.up[2] * a.sky); R.hemi.intensity = a.fill * (a.amb || 1) * d;
    RP.Sea.atmos(); RP.MapTex.glowU.value = a.win * lamps; RP.Open.U.uLit.value = lit;
  };
})();
