/*
 * Rooms you can walk into from the street (RP.Rooms). A room is made and lit beforehand by tools/rooms (its README tells how) and packed as
 * assets/rooms/<id>.bin. Here it comes in when you are near its door and goes when you have left, its walls and furniture stop you
 * through RP.W, and a hole is cut in the building's wall for it: that front is then the room's own, and you can see in from across the street.
 *
 *   RP.Rooms.add({ id: 'diner', pack: 'diner', at: { x, z, yaw }, use: function (r) {}, leave: function (r) {}, step: function (r, dt) {}, frame: function (r, dt) {} })
 *        pack: which .bin (several rooms may share one) · at: its street door, yaw the way you face as you walk in (the pack's own place, if left out)
 *        use(r): it is standing and somebody is near: add your prompts and people here. leave(r): take them away again
 *   RP.Rooms.all[id]     the room: r.st 'far', 'coming', 'in' · r.points.till → { x, y, z, yaw } in the world · r.parts.safe (below) · r.head
 *        def.as: { 'shop.clever': 'fitting' }: what else a point of this room is called (RP.Rooms.spot, the story)
 *        def.stairs: [[x, z], …] the way up, from the foot to the floor above: walk it backwards to come down. r.stairs(down) gives it in the world
 *        def.flights: [{ line: [[x, z], …], y: [0, 1.6] }, …] instead, for a house with more than two floors: each flight's line and the heights it leads between; one that
 *        begins outside is a stoop
 *        r.at(x, y, z)   a place of the room's own (x to the left as you walk in, z inward) in the world, r.loc(x, z) the other way round
 *        r.light(a, b, seconds)   how bright: a the lamps of an open, waking room (1), b what burns when it is shut (0)
 *   RP.Rooms.here        the room the player is in, or null · RP.Rooms.of(x, z, y)  the room that covers a place · RP.Rooms.ready(id)
 *   parts                things that move by themselves: p.turn(angle) about its upright, p.tilt(angle), p.move(x, y, z), p.show(bool). Doors work by themselves:
 *        p.open(0..1), p.lock(true or a line to show, like 'Locked'), p.unlock() and it swings open · the event 'door' (room id, part name, open)
 *   events  RP.emit('room', id, true) when the player walks in, (id, false) out again
 *
 * How it is drawn: S surfaces (light map), V scanned things (light at each corner), K pictures, D dirt that only darkens, O the front in the street's own
 * light, glass; see tools/rooms/bake.py for the format. Each has one material for all rooms. People, cars and loose things in a room get their light
 * from a grid of it (tRmVol), through the same shader chunk as the city's haze, so nobody has to do anything for that.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, M = RP.M, X = RP.Rooms = { all: {}, here: null, list: [] }, DIR = 'assets/rooms/', VERSION = 5, FLOOR = 0.15;
  var NEAR = 100, FAR = 150;          // m from its door: where a room comes in and where it goes
  var VX = 72, VY = 24, VZ = 72;      // the light grid's texture: three of these on top of each other
  X.K = { lamp: 0.85, day: 8 };     // how bright the lamps and the daylight are against the city's sun (at the usual exposure)

  // ------------------------------------------------------------------ the light people and cars get in a room (before sky.js patches the shader chunks)
  // uRm: [0] x, z, cos, sin of the room · [1] its lowest corner, 1 when there is one · [2] its highest corner · [3] the part of the texture it fills, one layer's share · [5] a second street front, in the room's own frame: its outward direction and how far out it lies
  var U = X.U = { uRm: { value: new Float32Array(24) }, tRmVol: { value: null } }, S = RP.Sky;
  S.ROOM_GLSL = S.ROOM_GLSL.replace('float roomLight(vec3 p)', 'float roomLight0(vec3 p)').replace('vec3 roomLamps(vec3 p, vec3 n)', 'vec3 roomLamps0(vec3 p, vec3 n)') + '\n' + [
    'uniform vec4 uRm[6]; uniform highp sampler3D tRmVol;',
    'vec3 rmIn(vec3 p){ vec2 d = p.xz - uRm[0].xy; return vec3(d.x * uRm[0].z - d.y * uRm[0].w, p.y - 0.15 - uRm[5].w, d.x * uRm[0].w + d.y * uRm[0].z); }',
    'bool rmHas(vec3 q){ return uRm[1].w > 0.5 && all(greaterThan(q, uRm[1].xyz - vec3(0.3, 0.6, 0.2))) && all(lessThan(q, uRm[2].xyz + 0.3)) && dot(q.xz, uRm[5].xy) - uRm[5].z < 0.2; }',
    'vec3 rmVol(vec3 q, vec3 n){',
    '  vec3 u = clamp((q - uRm[1].xyz) / (uRm[2].xyz - uRm[1].xyz), 0.0, 1.0) * (uRm[3].xyz - uRm[4].xyz) + 0.5 * uRm[4].xyz, m = vec3(n.x * uRm[0].z - n.z * uRm[0].w, n.y, n.x * uRm[0].w + n.z * uRm[0].z) * 2.0;',
    '  vec4 a = textureLod(tRmVol, u, 0.0), b = textureLod(tRmVol, u + vec3(0.0, 0.0, 1.0 / 3.0), 0.0), c = textureLod(tRmVol, u + vec3(0.0, 0.0, 2.0 / 3.0), 0.0);',
    '  return max(vec3(a.x + dot(a.yzw, m), b.x + dot(b.yzw, m), c.x + dot(c.yzw, m)), vec3(a.x, b.x, c.x) * 0.12); }',
    'float roomLight(vec3 p){ return rmHas(rmIn(p)) ? 0.0 : roomLight0(p); }',
    'vec3 roomLamps(vec3 p, vec3 n){ vec3 q = rmIn(p); return rmHas(q) ? rmVol(q, n) * 3.14159 : roomLamps0(p, n); }',
    'vec3 roomMirror(vec3 p, vec3 r){ vec3 q = rmIn(p); return rmHas(q) ? rmVol(q, r) : vec3(0.0); }'
  ].join('\n');
  var patch0 = S.patchFog;
  S.patchFog = function () {
    patch0(); var C = T.ShaderChunk, k; C.lights_fragment_maps = C.lights_fragment_maps.replace(/\bradiance \*= roomK;/, 'radiance = radiance * roomK + roomMirror( cameraPosition + vFogDir, inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ) );');
    for (k in T.ShaderLib) if (T.ShaderLib[k].uniforms && T.ShaderLib[k].uniforms.fogColor) Object.assign(T.ShaderLib[k].uniforms, U); Object.assign(T.UniformsLib.fog, U);
  };
  var rooms0 = S.rooms, inK = 0;
  S.rooms = function (cam, dt) { rooms0(cam, dt); var to = X.of(cam.x, cam.z, cam.y) ? 1 : 0; inK += (to - inK) * (dt > 0.2 ? 1 : 1 - Math.exp(-dt * 2.2)); if (inK > S.inside) S.inside = inK; };

  // ------------------------------------------------------------------ pictures kept on the graphics card, shared by all rooms: surfaces and the sheets of scanned things
  // (each is a texture array with room for `n`; a room asks for the names it needs, the ones no room uses any more are written over)
  function Pool(kind, n, size, nsize) {
    var P = { n: n, size: size, nsize: nsize, slot: {}, uA: { value: null }, uB: { value: null }, q: [] }, free = [], i, stamp = 0; for (i = n - 1; i >= 0; i--) free.push(i);
    function make(N, srgb) { var t = new T.DataArrayTexture(null, N, N, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.aniso || 4; if (srgb) t.encoding = T.sRGBEncoding; t.source.dataReady = false; t.needsUpdate = true; R.renderer.initTexture(t); t.isTexture = false; return t; }
    // packed where the card can read it (squeeze.js): a quarter of the room, and the smaller sizes come with it
    function packed(N, k) { var a = RP.Squeeze && RP.Squeeze.array(N, N, n, k, { repeat: true, aniso: R.aniso || 4 }); if (a) { a.tex.isTexture = false; a.now = function (f) { return job(f, k === 'c' ? 'picture' : 'relief'); }; } return a; }
    P.init = function () { if (P.uA.value) return; P.A = packed(size, 'c'); P.uA.value = P.A ? P.A.tex : make(size, true); if (nsize) { P.B = packed(nsize, 'd'); P.uB.value = P.B ? P.B.tex : make(nsize, false); } };
    function lay(A, t, i, N, url, nm) { return A ? A.lay(i, { url: url }) : bmp(url).then(function (b) { return job(function () { put(t, i, N, b); }, nm); }); }
    P.take = function (name) {   // → { i: its layer, ok: a promise }
      var s = P.slot[name]; if (!s) {
        if (!free.length) { var old = null, age = function (k) { return P.slot[k].at + (P.slot[k].wait ? 1e9 : 0); }; for (var k in P.slot) if (!P.slot[k].use && (!old || age(k) < age(old))) old = k;   /* (one still on its way last: it would land in the new one's place) */ if (!old) throw new Error('rooms: no room for picture ' + name); free.push(P.slot[old].i); delete P.slot[old]; }
        s = P.slot[name] = { i: free.pop(), use: 0, bad: true };
      }
      if (s.bad) {   // (new, or lost on the way the last time, whoever else is waiting for it)
        var u = DIR + 'tex/' + kind + name + '.'; s.bad = false; s.wait = true;
        s.ok = Promise.all([lay(P.A, P.uA.value, s.i, size, u + size + '.webp?v=' + VERSION, 'picture'), nsize ? lay(P.B, P.uB.value, s.i, nsize, u + nsize + '.nr.webp?v=' + VERSION, 'relief') : 0]); s.ok.then(function () { s.wait = false; }, function () { s.wait = false; s.bad = true; });
      }
      s.use++; s.at = ++stamp; return s;
    };
    P.give = function (name) { var s = P.slot[name]; if (s) s.use--; };
    P.mips = function () { [P.A || P.uA.value, P.B || P.uB.value].forEach(function (t) { if (t && !t.lay) withTex(t, function (gl, k) { gl.generateMipmap(k); }); }); };
    return P;
  }
  function bmp(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }); }
  function withTex(t, fn, kind) { var r = R.renderer, gl = r.getContext(), k = kind || gl.TEXTURE_2D_ARRAY; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(k, r.properties.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); fn(gl, k); r.state.unbindTexture(); }
  function put(t, layer, N, px) { withTex(t, function (gl) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }); if (px.close) px.close(); }
  // work that has to be done on the main thread, a little in each picture
  var jobs = []; function job(fn, nm) { return new Promise(function (ok, no) { jobs.push([fn, ok, no, nm]); }); }   // (X.log: a list that each job's name and time go into, for tests/rooms-cost.js)
  function work(ms) { var end = performance.now() + ms; while (jobs.length) { var j = jobs.shift(), t0 = performance.now(); try { j[1](j[0]()); } catch (e) { j[2](e); } if (X.log) X.log.push([j[3] || '?', performance.now() - t0]); if (performance.now() > end) return; } }

  // ------------------------------------------------------------------ materials
  // uRmL: how bright lamps A, lamps B, daylight (rgb in uRmD) are now · uRmO: the plane of the street front, for the sun that falls in · uSurf: a surface's mean colour and its layer
  var pools = null, mats = {}, E = { uRmL: { value: new T.Vector3(1, 0, 1) }, uRmD: { value: new T.Vector3(1, 1, 1) } }, HEAD = [
    'uniform vec4 uSurf[40]; uniform vec3 uRmL; uniform vec3 uRmD; uniform vec4 uRmO[2]; uniform sampler2D tLm; uniform sampler2D tEnvR; uniform vec4 uBox[3]; flat varying float vLay; varying vec2 vUvR; varying vec3 vTint; varying vec3 vNW;',
    '#ifdef RM_V', 'varying vec3 vLit;', '#else', 'varying vec2 vLm; varying float vGlow; flat varying float vGrp;', '#endif',
    'uniform highp sampler2DArray uRA;', '#ifdef RM_NR', 'uniform highp sampler2DArray uRB;', '#endif', '#ifdef RM_K', 'uniform sampler2D tPrint;', '#endif',
    // the way a picture's two axes run on the surface
    'mat2x3 rmAxes(vec3 P, vec2 uv, vec3 N){ vec3 a = dFdx(P), b = dFdy(P); vec2 s = dFdx(uv), t = dFdy(uv); vec3 u = cross(b, N), v = cross(N, a); vec3 X = u * s.x + v * t.x, Y = u * s.y + v * t.y; float k = inversesqrt(max(max(dot(X, X), dot(Y, Y)), 1e-20)); return mat2x3(X * k, Y * k); }',
    // the room in a mirror: the ray goes on to the room's own walls first, so that lamps stay where they are as you walk
    'vec3 rmEnv(vec3 q, vec3 r, float rough){ vec3 inv = 1.0 / (r + vec3(equal(r, vec3(0.0))) * 1e-5), a = (uBox[0].xyz - q) * inv, b = (uBox[1].xyz - q) * inv, m = max(a, b); float t = max(0.0, min(min(m.x, m.y), m.z)); vec3 d = normalize(q + r * t - uBox[2].xyz);',
    '  return textureLod(tEnvR, vec2(atan(d.z, d.x) * 0.1591549 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.3183099), rough * 5.0).rgb; }'
  ].join('\n');
  function std(name, def, front) {   // the one material of a kind (S, V, K); each room draws with a copy that has its own pictures
    var m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines = Object.assign({ STANDARD: '' }, def); if (pools.s.uB.value) m.defines.RM_NR = 1; if (!R.q.shadow) m.defines.SUN_PART = front ? '1.0' : '0.0'; if (R.qname === 'low') m.defines.RM_LOW = 1;
    m.customProgramCacheKey = function () { return 'gb-room-' + name; }; m.u = {};
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, m.u, E); var V = !!def.RM_V, K = !!def.RM_K;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP; attribute vec4 aN; attribute vec2 aUV; attribute vec4 aT; ' + (V ? 'attribute vec4 aA; attribute vec4 aB; uniform vec3 uRmL; uniform vec3 uRmD; varying vec3 vLit;' : 'attribute vec2 aLm; varying vec2 vLm; varying float vGlow; flat varying float vGrp;') + ' flat varying float vLay; varying vec2 vUvR; varying vec3 vTint; varying vec3 vNW;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(aN.xyz);')
        .replace('#include <begin_vertex>', 'vec3 transformed = aP.xyz; float lg = aP.w < 0.0 ? aP.w + 65536.0 : aP.w; vLay = mod(lg, 256.0); vNW = normalize(mat3(modelMatrix) * objectNormal);' +
          (V ? 'vUvR = aUV; vTint = aT.rgb * 2.008; vLit = aA.rgb * exp2(aA.a * 255.0 - 128.0) * uRmL.x + aB.rgb * exp2(aB.a * 255.0 - 128.0) * uRmL.y + aN.w * aN.w * uRmD * uRmL.z;' : 'vUvR = aUV / ' + (K ? '16384.0' : '1024.0') + '; vTint = aT.rgb * aT.rgb; vLm = aLm; float g = floor(lg / 256.0) / 40.0; vGlow = g * g; vGrp = aT.a;'));
      var L = front ? '' : [
        '#if defined( RE_IndirectDiffuse )',
        V ? 'vec3 rL = vLit * (1.0 + 0.55 * (rmN.y - vNW.y) + 0.0);' : [
          'vec2 lu = vec2(vLm.x, vLm.y * 0.25); vec3 lA = texture2D(tLm, lu).rgb, lB = texture2D(tLm, lu + vec2(0.0, 0.25)).rgb; float lD = texture2D(tLm, lu + vec2(0.0, 0.5)).g;',
          'vec3 rL = lA * lA * lA * (uBox[0].w * uRmL.x) + lB * lB * lB * (uBox[1].w * uRmL.y) + lD * lD * uRmL.z * uRmD;',
          '#ifdef RM_NR', '{ vec2 dd = texture2D(tLm, lu + vec2(0.0, 0.75)).rg * 2.0 - 1.0; float dz = sqrt(max(0.05, 1.0 - dot(dd, dd))); vec3 D = rmLA[0] * dd.x + rmLA[1] * dd.y + vNW * dz; rL *= mix(1.0, clamp(dot(rmN, D) / max(dot(vNW, D), 0.25), 0.3, 2.0), 0.75); }', '#endif'].join('\n'),
        'irradiance = rL * 3.14159; iblIrradiance = vec3(0.0);', '#endif', '#if defined( RE_IndirectSpecular )',
        '{ vec3 rr = reflect(vFogDir / max(length(vFogDir), 1e-4), rmN); vec3 ql = rmIn(cameraPosition + vFogDir), rl = vec3(rr.x * uRm[0].z - rr.z * uRm[0].w, rr.y, rr.x * uRm[0].w + rr.z * uRm[0].z); radiance = rmEnv(ql, rl, material.roughness) * clamp(dot(rL, vec3(0.33)) / max(uBox[2].w, 0.02), 0.12, 1.6); }', '#endif'].join('\n');
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + HEAD)
        .replace('#include <map_fragment>', [
          'vec3 rmN = normalize(vNW); float rmR = 0.6, rmM = 0.0; vec3 rmP = cameraPosition + vFogDir;', V || K ? '' : 'mat2x3 rmLA = mat2x3(0.0);',
          K ? 'diffuseColor.rgb = texture2D(tPrint, vUvR).rgb * vTint; rmR = 0.55;' : [
            'vec4 sf = uSurf[int(vLay + 0.5)]; vec3 tuv = vec3(vUvR, sf.w); vec3 tx = texture(uRA, tuv).rgb; diffuseColor.rgb = ' + (V ? 'tx * vTint;' : 'min(tx / sf.rgb, 2.6) * vTint;'),
            '#ifdef RM_NR', 'vec4 nr = texture(uRB, tuv); rmR = nr.b; rmM = clamp((nr.a * 255.0 - 64.0) / 189.0, 0.0, 1.0); { vec2 n2 = nr.rg * 2.0 - 1.0; mat2x3 ax = rmAxes(vFogDir, vUvR, rmN); rmN = normalize(rmN * sqrt(max(0.02, 1.0 - dot(n2, n2))) + ax[0] * n2.x - ax[1] * n2.y); }',
            '#else', 'rmR = 0.6;', '#endif'].join('\n'),
          V || K || front ? '' : 'rmLA = rmAxes(vFogDir, vLm * 100.0, normalize(vNW));'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rmR, 0.08, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rmM;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(rmN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '');
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 1e4)) outgoingLight = vec3(0.0); outgoingLight = min(outgoingLight, vec3(' + (V ? '4.0' : '12.0') + '));\n#include <opaque_fragment>');
      if (V) return; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow * (vGrp < 0.2 ? 1.0 : vGrp < 0.7 ? uRmL.x : uRmL.y)' + (front ? ' * mix(0.3, 1.0, uSgN)' : '') + ';');
      if (front) { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('roomLight(', 'roomLight0(').replace('roomLamps(', 'roomLamps0(').replace(/ \+ roomMirror\([^;]*;/, ';') + SIGN).replace('#include <common>', '#include <common>\nuniform vec4 uSg[8]; uniform vec3 uSgC; uniform float uSgN;'); return; } fin(s, L);
    };
    if (def.RM_V) { var c0 = m.onBeforeCompile; m.onBeforeCompile = function (s) { c0(s); fin(s, ['#if defined( RE_IndirectDiffuse )', 'vec3 rL = vLit * (1.0 + 0.55 * (rmN.y - normalize(vNW).y));', 'irradiance = rL * 3.14159; iblIrradiance = vec3(0.0);', '#endif', '#if defined( RE_IndirectSpecular )', MIR, '#endif'].join('\n')); }; }
    return m;
  }
  // the lamps over a front (head.signs): they come on as it gets dark and light the front only
  var SIGN = ['', '#if defined( RE_IndirectDiffuse )', 'if (uSgN > 0.01) for (int i = 0; i < 8; i++) { if (uSg[i].w <= 0.0) break; vec3 e = uSg[i].xyz - rmP; float q = dot(e, e); e *= inversesqrt(q); irradiance += uSgC * (uSg[i].w * uSgN * 3.14159 * max(0.0, dot(rmN, e)) * smoothstep(0.05, 0.6, e.y) / (q + 0.05)); }', '#endif', ''].join('\n');
  var MIR = '{ vec3 rr = reflect(vFogDir / max(length(vFogDir), 1e-4), rmN); vec3 ql = rmIn(cameraPosition + vFogDir), rl = vec3(rr.x * uRm[0].z - rr.z * uRm[0].w, rr.y, rr.x * uRm[0].w + rr.z * uRm[0].z); radiance = rmEnv(ql, rl, material.roughness) * clamp(dot(rL, vec3(0.33)) / max(uBox[2].w, 0.02), 0.12, 1.6); }';
  function fin(s, L) {
    // the sun: whether it reaches the street before the window decides (over the room itself the city's own shadow picture only knows the roof)
    var B = T.ShaderChunk.lights_fragment_begin, a = B.indexOf('#ifdef CITY_N'), b = B.indexOf('#endif', a) + 6;
    B = B.slice(0, a) + '{ vec3 sp = cameraPosition + vFogDir; float st = 1e5; for (int i = 0; i < 2; i++) { float so = dot(uSunDir.xz, uRmO[i].xy); if (so > 0.02) st = min(st, (1.2 - (dot(sp.xz, uRmO[i].xy) - uRmO[i].z)) / so); } directLight.color *= st < 9e4 ? citySun(sp + uSunDir * st, vec3(0.0)) : 0.0; }' + B.slice(b);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', B).replace('#include <lights_fragment_maps>', L);
  }
  // window glass: from the street it mirrors the sky and the houses opposite, from inside the room. uVeil: you are in the room and the camera is still outside behind the pane, so it hardly mirrors: you see yourself, not the sky
  function glassMat() {
    return new T.ShaderMaterial({
      uniforms: Object.assign({ uIn: { value: null } }, RP.CityLight.U, S.U, { uRooms: S.roomU }, U, E, { uRmO: { value: null }, tEnvR: { value: null }, uBox: { value: null }, uVeil: { value: 1 } }), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, defines: { MIRROR_N: 0, MIRROR_K: '2.1' },
      vertexShader: 'attribute vec4 aG; varying vec4 vG; varying vec3 vP; varying vec3 vN; varying vec2 vQ; attribute vec2 aQ; void main(){ vG = aG; vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: [S.GLSL, S.HAZE_GLSL, S.ROOM_GLSL, RP.CityLight.GLSL, 'uniform sampler2D tEnvR; uniform float uVeil; uniform vec4 uBox[3]; uniform vec3 uRmL; uniform vec4 uRmO[2]; varying vec4 vG; varying vec3 vP; varying vec3 vN; varying vec2 vQ;',
        'vec3 rmEnv(vec3 q, vec3 r, float rough){ vec3 inv = 1.0 / (r + vec3(equal(r, vec3(0.0))) * 1e-5), a = (uBox[0].xyz - q) * inv, b = (uBox[1].xyz - q) * inv, m = max(a, b); float t = max(0.0, min(min(m.x, m.y), m.z)); vec3 d = normalize(q + r * t - uBox[2].xyz); return textureLod(tEnvR, vec2(atan(d.z, d.x) * 0.1591549 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.3183099), rough * 5.0).rgb; }',
        'float hh(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + 1.0), f.x), f.y); }',
        'void main(){ vec3 v = normalize(vP - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.0) n = -n; float c = abs(dot(n, v)), F = 0.045 + 0.9 * pow(1.0 - c, 5.0); vec3 r = reflect(v, n); vec2 w = (vP + v * 0.01).xz; bool street = false; for (int i = 0; i < 2; i++) street = street || (dot(cameraPosition.xz, uRmO[i].xy) - uRmO[i].z > 0.0 && abs(dot(n.xz, uRmO[i].xy)) > 0.9 && dot(vP.xz, uRmO[i].xy) - uRmO[i].z > -0.6);',
        '  vec3 q = rmIn(vP), rl = vec3(r.x * uRm[0].z - r.z * uRm[0].w, r.y, r.x * uRm[0].w + r.z * uRm[0].z), m; ',
        '  if (street) { vec3 h = vP + r * 20.0; float o = smoothstep(-1.0, 3.0, textureLod(tCityH, (vP + r * 26.0).xz * uCity.z, 1.0).r * uCity.w - vP.y - r.y * 26.0); m = mix(skyAt(vec3(r.x, max(r.y, 0.02), r.z), 2.0), vec3(0.30, 0.26, 0.22) * uSkyC * 0.35, max(o, step(r.y, 0.0))); F *= 1.5 * uVeil; } else m = rmEnv(q, rl, 0.05);',
        '  float a = vG.w * F, k = vG.w; vec3 col = m * F; if (vG.x > 1.5) { col = m * 0.86; a = 1.0; }',            // 2: a mirror
        '  else if (vG.x > 0.5) { float d = (0.10 + 0.24 * ns(vQ * 1.3) * ns(vQ * 5.0 + 3.0) + 0.25 * smoothstep(0.5, 0.0, min(min(vG.y, vG.z), 1.0) * 2.0) * ns(vQ * 9.0)) * (street ? uVeil : 1.0); vec3 l = street ? uSkyC * citySky(vP, n) * 0.55 : rmVol(q, -n) * 0.9 + uSkyC * 0.25; col += vec3(0.62, 0.58, 0.50) * l * d; a += d; }',   // 1: a dirty workshop pane
        '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'].join('\n')
    });
  }
  function mk() {
    var q = R.qname, hi = q === 'high', lo = q === 'low';
    pools = X.pools = { s: Pool('s_', hi ? 40 : 44, hi ? 1024 : lo ? 256 : 512, lo ? 0 : hi ? 512 : 256), p: Pool('p_', 8, hi ? 2048 : lo ? 512 : 1024, lo ? 0 : 1024) }; pools.s.init(); pools.p.init();
    mats.D = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendEquation: T.AddEquation, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }

  // ------------------------------------------------------------------ the hole in the building's wall (its walls: js/city/facade.js; 32 bytes each, js/city/worker.js)
  function findWall(r, h) {   // the wall that front h of the room stands in
    var at = r.at(h.x, 0, h.z), px = at.x, pz = at.z, yaw = r.yaw + h.yaw;
    var C = RP.City, t = C.at(px - Math.sin(yaw) * 0.5, pz - Math.cos(yaw) * 0.5), best = null, k, bd = 0.5; if (!t) return null; var ox, oz, fx = Math.sin(yaw), fz = Math.cos(yaw), try_ = [t];
    [[-20, 0], [20, 0], [0, -20], [0, 20], [-60, 0], [60, 0], [0, -60], [0, 60]].forEach(function (d) { var u = C.at(px + d[0], pz + d[1]); if (u && try_.indexOf(u) < 0) try_.push(u); }); var own = C.building(r.x + r.s * 4, r.z + r.c * 4); if (own && own.t && try_.indexOf(own.t) < 0) try_.push(own.t);   // (a long shed: its walls belong to a tile further off)
   
    try_.forEach(function (t) {
      if (!t.wallBuf) return; var I = new Int16Array(t.wallBuf), Y = new Uint16Array(t.wallBuf), n = I.length / 16; ox = t.x0 + 128; oz = t.z0 + 128;
      for (k = 0; k < n; k++) { var o = k * 16; if (Y[o + 4] > 40) continue; var x0 = ox + I[o] / 64, z0 = oz + I[o + 1] / 64, dx = I[o + 2] / 64 - I[o] / 64, dz = I[o + 3] / 64 - I[o + 1] / 64, L = Math.hypot(dx, dz); if (L < h.w - 0.1) continue; dx /= L; dz /= L; var s = (px - x0) * dx + (pz - z0) * dz, e = Math.abs((px - x0) * dz - (pz - z0) * dx); if (s < 0 || s > L || Math.abs(dx * fx + dz * fz) > 0.02 || e > bd) continue; bd = e; best = { h: h, t: t, k: k, s: s, L: L, x0: x0, z0: z0, dx: dx, dz: dz }; }
    });
    return best;
  }
  // what the floor lies within: [nx, nz, d], nx * x + nz * z < d. A room that isn't square to its street has more of them in its def (`plan`)
  function sides(r) { var lo = r.bbox.min, hi = r.bbox.max, sd = r.side; return [[-1, 0, -lo.x], [1, 0, hi.x], [0, -1, r.def.mid ? -lo.z : -0.25], [0, 1, hi.z]].concat(sd && sd[2] < 1e5 ? [[sd[0], sd[1], sd[2] - 0.25]] : [], r.def.plan || []); }
  X.inside = function (r, x, z, g) { return sides(r).every(function (q) { return x * q[0] + z * q[1] < q[2] - (g || 0); }); };
  // what else of the city's walls stands inside the room (an air shaft, the back of a neighbour): it starts over the ceiling instead. The same cut as a front's
  function inner(r) {
    var C = RP.City, lo = r.bbox.min, hi = r.bbox.max, seen = [], out = [], G = -0.01, P = sides(r);
    [[lo.x, 1], [hi.x, 1], [lo.x, hi.z], [hi.x, hi.z]].forEach(function (q) { var a = r.at(q[0], 0, q[1]), t = C.at(a.x, a.z); if (t && t.wallBuf && seen.indexOf(t) < 0) seen.push(t); });
    seen.forEach(function (t) {
      var I = new Int16Array(t.wallBuf), Y = new Uint16Array(t.wallBuf), n = I.length / 16, k, ox = t.x0 + 128, oz = t.z0 + 128;
      for (k = 0; k < n; k++) {
        var o = k * 16, x0 = ox + I[o] / 64, z0 = oz + I[o + 1] / 64, dx = I[o + 2] / 64 - I[o] / 64, dz = I[o + 3] / 64 - I[o + 1] / 64, L = Math.hypot(dx, dz), h = Math.min(hi.y + 0.1, Y[o + 5] / 64 - FLOOR - 0.1);
        if (L < 0.1 || Y[o + 4] / 64 > h || r.walls.some(function (w) { return w.t === t && w.k === k; })) continue;
        var a = r.loc(x0, z0), b = r.loc(x0 + dx, z0 + dz), s0 = 0, s1 = 1, clip = function (p, q) { if (p < 0 && q < 0) s1 = -1; else if (p < 0) s0 = Math.max(s0, p / (p - q)); else if (q < 0) s1 = Math.min(s1, p / (p - q)); };
        P.forEach(function (q) { clip(q[2] - G - a.x * q[0] - a.z * q[1], q[2] - G - b.x * q[0] - b.z * q[1]); });
        if ((s1 - s0) * L < 0.1) continue; out.push({ h: { w: (s1 - s0) * L, h: h }, t: t, k: k, s: (s0 + s1) / 2 * L, L: L, x0: x0, z0: z0, dx: dx / L, dz: dz / L, inner: true });
      }
    });
    return out;
  }
  function spans(H) { var p = 0; return H.map(function (w) { return [w.s - w.h.w / 2, w.s + w.h.w / 2, w.h.h]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { q[0] = Math.max(p, q[0]); q[1] = p = Math.max(q[0], Math.min(H[0].L, q[1])); return q; }).filter(function (q) { return q[1] - q[0] > 0.05; }); }   // the holes in one wall, along it: from, to, height
  // every tile's walls, with a hole for each room of `X.list` that stands in it
  function cutTile(t) {
    if (!t || !t.wallBuf || !t.walls) return; var L = [], buf = t.wallBuf;
    X.list.forEach(function (r) { if (r.hole) r.walls.forEach(function (w) { if (w.t === t) L.push(w); }); });
    if (L.length) {
      var src = new Uint8Array(t.wallBuf), extra = [], out = new Uint8Array(src.length + L.length * 96), at = src.length; out.set(src);
      var by = {}; L.forEach(function (w) { (by[w.k] = by[w.k] || []).push(w); });
      for (var K in by) (function (H) {
        var w = H[0], k = w.k * 32, base = src.slice(k, k + 32), P = [], p = 0, g = function (from, to, top) { var c = base.slice(), I = new Int16Array(c.buffer), Y = new Uint16Array(c.buffer), q = function (s, i) { return Math.round((i ? w.z0 + w.dz * s - t.z0 - 128 : w.x0 + w.dx * s - t.x0 - 128) * 64); }; if (from > 0) { I[0] = q(from, 0); I[1] = q(from, 1); } if (to < w.L) { I[2] = q(to, 0); I[3] = q(to, 1); } Y[7] = Math.max(Y[7], Math.round(w.L * 64)); Y[6] = Y[6] + Math.round(from * 64); if (top) Y[4] = top; return c; };
        spans(H).forEach(function (q) { if (q[0] - p > 0.05) P.push(g(p, q[0])); P.push(g(q[0], q[1], Math.round((q[2] + FLOOR) * 64))); p = q[1]; }); if (w.L - p > 0.05) P.push(g(p, w.L));
        out.set(P[0], k); for (var i = 1; i < P.length; i++) { out.set(P[i], at); at += 32; }
      })(by[K]);
      buf = out.buffer.slice(0, at);
    }
    var old = t.walls, m = RP.Facade.mesh(buf, old.geometry.boundingBox), i = t.meshes.indexOf(old); t.group.remove(old); t.group.add(m); t.group.updateMatrixWorld(true); t.meshes[i] = m; t.walls = m; m.visible = old.visible; var g0 = old.geometry; g0.deleteAttribute('position'); g0.index = null; g0.dispose();
  }
  // the same in what you bump into: the wall's box becomes the pieces beside and above the hole
  function cutBox(r) { r.walls.forEach(cutBox1); }
  function cutBox1(w) {   // a wall with several rooms in it has one cut, w.cut, that they share
    var t = w.t; if (!t.near || !t.boxes || w.cut) return; var cx = w.x0 + w.dx * w.L / 2, cz = w.z0 + w.dz * w.L / 2, i, b, c = null;
    X.list.forEach(function (r) { r.walls.forEach(function (o) { if (o.cut && o.t === t && o.k === w.k && t.boxes.indexOf(o.cut.n[0]) >= 0) c = o.cut; }); });
    if (!c) { for (i = 0; i < t.boxes.length; i++) { b = t.boxes[i]; if (Math.abs(b.hx - w.L / 2) < 0.05 && Math.hypot(b.x - cx, b.z - cz) < 0.3 && b.y0 < 0.5) break; } if (i === t.boxes.length) return; c = { t: t, b: b, n: [b], H: [], ox: b.x - cx, oz: b.z - cz }; }
    c.H.push(w); w.cut = c; pieces(c);
  }
  function pieces(c) {
    var t = c.t, b = c.b, w = c.H[0], N = [], p = 0, mk_ = function (s0, s1, y0) { N.push(RP.W.addBox({ x: w.x0 + w.dx * (s0 + s1) / 2 + c.ox, z: w.z0 + w.dz * (s0 + s1) / 2 + c.oz, hx: (s1 - s0) / 2, hz: b.hz, y0: y0, y1: b.y1, yaw: b.yaw, mat: b.mat, kind: 'building', face: true })); };
    spans(c.H).forEach(function (q) { if (q[0] - p > 0.05) mk_(p, q[0], b.y0); mk_(q[0], q[1], q[2] + FLOOR); p = q[1]; }); if (w.L - p > 0.05) mk_(p, w.L, b.y0);
    RP.W.drop(c.n); t.boxes = t.boxes.filter(function (o) { return c.n.indexOf(o) < 0; }).concat(N); c.n = N;
  }
  function mendBox(r) { r.walls.forEach(mendBox1); }
  function mendBox1(w) { var c = w.cut; w.cut = null; if (!c) return; c.H = c.H.filter(function (o) { return o !== w; }); if (!c.t.boxes || c.t.boxes.indexOf(c.n[0]) < 0) return; if (c.H.length) return pieces(c); RP.W.drop(c.n); c.t.boxes = c.t.boxes.filter(function (b) { return c.n.indexOf(b) < 0; }); c.t.boxes.push(RP.W.addBox(c.b)); }

  // ------------------------------------------------------------------ a room comes in
  // a big picture goes to the graphics card a strip at a time: each strip is decoded off the main thread, and handing it over is a job of its own
  function strips(r, p, k, srgb, on) {
    var a = p.A[k], u = new Uint8Array(p.buf, a[0], a[1]), d = new DataView(p.buf, a[0]), x = String.fromCharCode(u[12], u[13], u[14], u[15]) === 'VP8X', w = x ? 1 + (u[24] | u[25] << 8 | u[26] << 16) : d.getUint16(26, true) & 16383, h = x ? 1 + (u[27] | u[28] << 8 | u[29] << 16) : d.getUint16(28, true) & 16383, b = new Blob([u], { type: 'image/webp' }), t, n = Math.ceil(w * h / 270000), H = Math.ceil(h / n), L = [];
    return job(function () { on(); t = new T.DataTexture(null, w, h, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = srgb ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = srgb; if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = srgb ? (R.aniso || 4) : 1; t.source.dataReady = false; t.needsUpdate = true; R.renderer.initTexture(t); r.tex.push(t); }, k + ' room').then(function () {
      for (var y = 0; y < h; y += H) L.push(function (y) { return createImageBitmap(b, 0, y, w, Math.min(H, h - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(function (im) { return job(function () { try { on(); } catch (e) { im.close(); throw e; } withTex(t, function (gl) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, im.height, gl.RGBA, gl.UNSIGNED_BYTE, im); }, R.renderer.getContext().TEXTURE_2D); im.close(); }, k + ' strip'); }); }(y));
      return Promise.all(L); }).then(function () { return srgb ? job(function () { on(); withTex(t, function (gl, q) { gl.generateMipmap(q); }, R.renderer.getContext().TEXTURE_2D); }, k + ' mips') : 0; }).then(function () { return t; });
  }
  function half(v) { return T.DataUtils.toHalfFloat(v); }
  // Most arrays lie in the file turned round, a column after the other and each number less the one before it, because that packs far smaller (tools/rooms/packs.py writes it and says what the letters are). Turned back here, a column a job.
  var WIDE = { b: 1, d: 1, s: 2, i: 4 };
  function undo(b, o, h) {
    var u = new Uint8Array(b), out = new ArrayBuffer(b.byteLength), A = {}, L = [];
    h.a.forEach(function (a) {
      var at = o + a[1], n = a[2], how = a[3] ? a[3].split('') : null, row = 0, w = 0; A[a[0]] = [at, n]; if (!how) { new Uint8Array(out, at, n).set(u.subarray(at, at + n)); return; }
      how.forEach(function (c) { row += WIDE[c]; }); how.forEach(function (c) { var k = w; w += WIDE[c]; L.push(job(function () { column(u, at + k * n / row, out, at + k, n / row, row, c); }, 'undo')); });
    });
    return Promise.all(L).then(function () { return { head: h, buf: out, A: A }; });
  }
  function column(u, p, out, at, n, row, c) {   // from u at p, n numbers, to out at at, one every row bytes
    var i, j = 0, v = 0, x, q = p + n, r = q + n, s = r + n, t;
    if (c === 'b') { t = new Uint8Array(out, at); for (i = 0; i < n; i++, j += row) t[j] = u[p + i]; }
    else if (c === 'd') { t = new Uint8Array(out, at); for (i = 0; i < n; i++, j += row) t[j] = v = v + u[p + i] & 255; }
    else if (c === 's') { t = new Int16Array(out, at, out.byteLength - at >> 1); row >>= 1; for (i = 0; i < n; i++, j += row) { x = u[p + i] | u[q + i] << 8; v += x >> 1 ^ -(x & 1); t[j] = v; } }
    else { t = new Int32Array(out, at, out.byteLength - at >> 2); row >>= 2; for (i = 0; i < n; i++, j += row) { x = u[p + i] | u[q + i] << 8 | u[r + i] << 16 | u[s + i] << 24; v = v + (x >>> 1 ^ -(x & 1)) | 0; t[j] = v; } }
  }
  var cache = {};   // packs that are unpacked: pack → { n: rooms using it, p: promise of { head, buf } }
  function pack(name) {
    var c = cache[name]; if (!c) c = cache[name] = { n: 0, p: fetch(DIR + name + '.bin?v=' + VERSION).then(function (r) { if (!r.ok) throw new Error('room ' + name + ': ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) {
      var n = new DataView(b).getUint32(0, true); return undo(b, 4 + n, JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))));
    }) }, c.p.catch(function () { delete cache[name]; }); c.n++; return c.p;
  }
  // a room that stands needs no more of its pack (5 MB, up to 12) than build() has copied out of it: true when nobody else is still reading there
  function letGo(r) { var c = r.packed; r.packed = null; if (c && --c.n <= 0 && cache[r.pack] === c) delete cache[r.pack]; return !!c && c.n <= 0; }
  function spare() { this.array = null; }   // (on the card, and nobody here reads it again. What hangs on glass is looked for among the corners and the index of S, O, P and K: js/scars.js, and 'broke' below)
  function lean(p, k) { return R.qname === 'low' && p.A[k + 'l']; }   // Low draws the shorter list of triangles (tools/rooms/coarse.py)
  // a door, a case, a camera is only drawn while it's in the picture: the ball round it, in its own units
  function ball(b, g, range) { var P = g.attr.aP.array, S = g.attr.aP.itemSize, I = g.idx.array, x = new T.Box3(), v = new T.Vector3(), i; for (i = range[0]; i < range[0] + range[1]; i++) x.expandByPoint(v.set(P[I[i] * S], P[I[i] * S + 1], P[I[i] * S + 2])); b.boundingBox = x; b.boundingSphere = x.getBoundingSphere(new T.Sphere()); }
  // a pane that breaks (js/scars.js) takes along what was stuck on it: posters, stickers, gilt letters. What hangs on a cord behind it stays
  RP.on('broke', function (e) {
    if (!e || !e.room || e.kind !== 'pane' || !e.pos) return; var v = new T.Vector3(), hit = null, bd = 0.1;
    X.list.forEach(function (r) {
      if (r.st !== 'in' || Math.abs(r.x - e.pos.x) + Math.abs(r.z - e.pos.z) > 90) return;
      r.head.glass.forEach(function (g) { var base = g.part ? r.partL[g.part - 1].g : r.root, q = g.p; if (g.k === 'mirror') return; v.set((q[0] + q[6]) / 2, (q[1] + q[7]) / 2, (q[2] + q[8]) / 2).applyMatrix4(base.matrixWorld); var d = v.distanceTo(e.pos); if (d < bd) { bd = d; hit = { r: r, p: q, base: base }; } });
    });
    if (!hit) return; var q = hit.p, o = new T.Vector3(q[0], q[1], q[2]), a = new T.Vector3(q[3], q[4], q[5]).sub(o), b = new T.Vector3(q[9], q[10], q[11]).sub(o), w = a.length(), h = b.length(); a.normalize(); b.normalize(); var n = a.clone().cross(b);
    hit.r.meshes.forEach(function (m) {
      if (m.parent !== hit.base || m.kind !== 'K' && m.kind !== 'P') return; var I = m.geometry.index, P = m.geometry.attributes.aP, D = m.geometry.drawRange, on = function (i) { v.set(P.getX(i), P.getY(i), P.getZ(i)).multiplyScalar(1 / 512).sub(o); var x = v.dot(a), y = v.dot(b); return Math.abs(v.dot(n)) < 0.06 && x > -0.02 && x < w + 0.02 && y > -0.02 && y < h + 0.02; }, any = false;
      for (var i = D.start; i < D.start + D.count; i += 3) if (on(I.array[i]) && on(I.array[i + 1]) && on(I.array[i + 2])) { I.array[i + 1] = I.array[i + 2] = I.array[i]; any = true; } if (any) I.needsUpdate = true;
    });
  });
  // a shadow is always drawn from the shorter list: nobody counts the rings on a tray by their shadow
  function thin() { var g = this.rg[1]; this.geometry.setDrawRange(g[0], g[1]); }
  function whole() { var r = X.all[this.roomId], g = this.rg[r && r.away ? 1 : 0]; this.geometry.setDrawRange(g[0], g[1]); }
  // the others draw that shorter list too while the camera is more than 18 m outside the room, where its few centimetres are two pixels (both lists lie one behind the other in the same index)
  function coarser(r) {
    var c = R.camera.position, q = r.loc(c.x, c.z), b = r.bbox, y = c.y - r.fl, d = Math.hypot(Math.max(b.min.x - q.x, 0, q.x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - q.z, 0, q.z - b.max.z)), a = d > (r.away ? 16.5 : 18); if (a === !!r.away) return;
    r.away = a; r.meshes.forEach(function (m) { if (m.rg) { var g = m.rg[a ? 1 : 0]; m.geometry.setDrawRange(g[0], g[1]); } });
  }
  function far(r) {   // Low: a camera or what lies in a case across a big room is a few dots: left out
    var c = R.camera.position, q = r.loc(c.x, c.z), y = c.y - r.fl, i, P, d; for (i = 0; i < r.partL.length; i++) { P = r.partL[i]; if (P.kind !== 'camera' && P.kind !== 'loot' && P.kind !== 'dial') continue; d = P.q.at; d = Math.hypot(d[0] - q.x, d[1] - y, d[2] - q.z) < (P.far ? 9 : 10); if (d === !P.far) continue; P.far = !d; P.m.forEach(function (m) { m.visible = d; }); }
  }
  function geo(p, k, names, fmt, on) {   // corners laid side by side → one array for each attribute (a word each, position two); a job each, so that no picture waits long
    if (!p.A[k][1]) return Promise.resolve(null); var a = p.A[k], stride = names.length + 1, n = a[1] / (stride * 4), src = new Uint32Array(p.buf, a[0], a[1] / 4), g = { attr: {}, idx: null };
    return Promise.all(names.map(function (nm, q) { return job(function () {
      on(); var d = new Uint32Array(q ? n : n * 2), i, j, f = fmt[nm]; if (!q) for (i = 0, j = 0; i < n; i++, j += stride) { d[i * 2] = src[j]; d[i * 2 + 1] = src[j + 1]; } else for (i = 0, j = q + 1; i < n; i++, j += stride) d[i] = src[j];
      g.attr[nm] = new T.BufferAttribute(new f[0](d.buffer), f[1], f[2]); if (nm !== 'aP' || k === 'V' || k === 'D') g.attr[nm].onUpload(spare); }, 'geo ' + k + ' ' + nm); }).concat(job(function () { on(); var ia = lean(p, k) ? p.A[k + 'l'] : p.A[k + 'i'], idx = new Uint32Array(p.buf, ia[0], ia[1] / 4), ib = !lean(p, k) && p.A[k + 'l']; if (ib) { var two = new Uint32Array(idx.length + ib[1] / 4); two.set(idx); two.set(new Uint32Array(p.buf, ib[0], ib[1] / 4), g.lo = idx.length); idx = two; } g.idx = new T.BufferAttribute(n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 1); if (k === 'V' || k === 'D') g.idx.onUpload(spare); }, 'geo ' + k + ' index'))).then(function () { return g; });
  }
  var FS = { aP: [Int16Array, 4, false], aN: [Int8Array, 4, true], aUV: [Int16Array, 2, false], aLm: [Uint16Array, 2, true], aT: [Uint8Array, 4, true] }, FV = { aP: FS.aP, aN: FS.aN, aUV: FS.aLm, aT: FS.aT, aA: FS.aT, aB: FS.aT };
  // drawn once wherever it is, as soon as it stands (so that the card has it, and not at the first turn of the head), and from then on only while it's in the picture
  function seen() { this.frustumCulled = true; }   // (each time: R.warm, js/render.js, puts back what it found)
  function once(m) { m.frustumCulled = false; m.onAfterRender = seen; }
  // the big halls (library, cathedral, museum) stand in a ball that reaches out over the street: their box itself, against the edges of the picture. Before each picture (js/city/facade.js, before)
  // (not within 32 m where rooms cast shadows: those may still fall into the picture)
  var _fr = new T.Frustum(), _pm = new T.Matrix4();
  X.view = function (cam) {
    var set = false, i, j, k, r; for (i = 0; i < X.list.length; i++) {
      r = X.list[i]; if (r.st !== 'in' || !r.shell || r.sphere.radius < 20) continue; if (!set) { set = true; _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }
      var out = false, b = r.bbox; if (X.cull && !(r.sh && R.q.shadow)) for (j = 0; j < 6 && !out; j++) {   // (wholly on the far side of one edge)
        var n = _fr.planes[j].normal, u = n.x * r.c - n.z * r.s, w = n.x * r.s + n.z * r.c, d = n.x * r.x + n.y * r.fl + n.z * r.z + _fr.planes[j].constant; out = d + Math.max(u * b.min.x, u * b.max.x) + Math.max(n.y * b.min.y, n.y * b.max.y) + Math.max(w * b.min.z, w * b.max.z) < -1; }
      if (out || r.out) for (k = 0; k < r.shell.length; k++) r.shell[k].visible = !out || !r.shell[k].frustumCulled; r.out = out;   // (frustumCulled: it has been drawn once)
    }
  };
  X.cull = true;
  function mesh(r, g, range, mat, name) {
    var b = new T.BufferGeometry(); for (var k in g.attr) b.setAttribute(k, g.attr[k]); b.setAttribute('position', g.attr.aP); b.setIndex(g.idx); b.setDrawRange(range[0], range[1]); b.boundingSphere = r.ball; b.boundingBox = r.bbox; r.geos.push(b);
    var m = new T.Mesh(b, mat); m.name = 'room ' + r.id + ' ' + name; once(m); m.matrixAutoUpdate = false; return m;
  }
  function come(r) {
    r.st = 'coming'; var token = r.token = {}, on = function () { if (r.token !== token) throw 'gone'; }, tP, p, H; if (!pools) mk();
    r.ok = pack(r.pack); r.packed = cache[r.pack]; r.ok = r.ok.then(function (q) {
      on(); p = q; H = r.head = p.head; if (!r.set) { r.x = H.at[0]; r.z = H.at[1]; r.yaw = H.at[2]; r.set = true; } r.c = Math.cos(r.yaw); r.s = Math.sin(r.yaw); r.geos = []; r.mats = []; r.tex = [];
      var su = H.surf.map(function (s) { return pools.s.take(s[0]); }), sh = H.sheets.map(function (s) { return pools.p.take(s); }); r.took = true;
      return Promise.all([strips(r, p, 'lmw', false, on), strips(r, p, 'shw', true, on)].concat(su.map(function (s) { return s.ok; }), sh.map(function (s) { return s.ok; }))).then(function (v) { r.su = su; r.sh = sh; return v; });
    }).then(function (v) {
      on(); r.lm = v[0]; r.print = v[1]; return job(function () { on(); pools.s.mips(); }, 'mips s').then(function () { return job(function () { on(); pools.p.mips(); }, 'mips p'); });
    }).then(function () {
      var kinds = [['S', FS, ['aP', 'aN', 'aUV', 'aLm', 'aT']], ['K', FS], ['O', FS], ['P', FS], ['D', FS], ['V', FV, ['aP', 'aN', 'aUV', 'aT', 'aA', 'aB']]]; r.g = {}; var c = Promise.resolve();
      kinds.forEach(function (k) { c = c.then(function () { return geo(p, k[0], k[2] || kinds[0][2], k[1], on).then(function (g) { on(); r.g[k[0]] = g; }); }); }); return c;
    }).then(function () { return job(function () { on(); build(r, p); }, 'build'); }).then(function () { return Promise.all('01234567'.split('').map(function () { return job(function () { on(); mixLight(r); }, 'mirror'); })); }).then(function () { return job(function () { on(); while (r.mix.at < SL) mixLight(r); stand(r); }, 'stand'); }).catch(function (e) { if (e === 'gone') return; r.st = 'broken'; setTimeout(function () { if (r.st === 'broken' && r.token === token) go(r); }, 20000); r.why = String(e && e.stack || e); if (RP.sys.errors.length < 60) RP.sys.errors.push('room ' + r.id + ': ' + r.why); console.error('[room ' + r.id + ']', e); });
  }
  // The slats of a shut shutter, and the two leaves of a shut lift, stand still in one row: then they are drawn as one thing instead of one by one (every part that can move is a drawing of its own, for each kind of surface).
  // As soon as one of them moves, or is taken away, each is drawn by itself again. Both ways look the same: it is the same geometry.
  function rest(j) {
    var on = j.parts.every(function (p) { return p.g.visible && !p.a && !p.tl && !p.o[0] && !p.o[1] && !p.o[2]; });
    if (on !== j.on) { j.on = on; j.whole.forEach(function (m) { m.visible = on; }); j.own.forEach(function (m) { m.visible = !on; }); }
  }
  function joined(r) {
    var rows = {};
    r.partL.forEach(function (p) { var q = p.q, a = q.at; if (q.kind === 'roll' || q.kind === 'slide') { var k = [q.kind, q.yaw, q.kind === 'roll' ? a[0] : a[1], a[2]].join(' '); (rows[k] = rows[k] || []).push(p); } });
    Object.keys(rows).forEach(function (key) {
      var L = rows[key], q0 = L[0].q, c = Math.cos(q0.yaw), n = Math.sin(q0.yaw), kinds = {}, j = { parts: L, whole: [], own: [], on: null }, base; if (L.length < 2) return;
      base = new T.Group(); base.name = 'room ' + r.id + ' row ' + L[0].name; base.matrixAutoUpdate = false; base.matrix.copy(L[0].g.matrix); r.root.add(base);
      L.forEach(function (p) { p.m.forEach(function (m) { if (m.kind !== 'G') { (kinds[m.kind] = kinds[m.kind] || []).push([p, m]); j.own.push(m); } }); });
      Object.keys(kinds).forEach(function (k) {
        var g = r.g[k], I = g.idx.array, from = [], off = [], idx = [], attr = {}, m0 = kinds[k][0][1], m;
        kinds[k].forEach(function (pm) {
          var a = pm[0].q.at, dx = a[0] - q0.at[0], dz = a[2] - q0.at[2], o = [dx * c - dz * n, a[1] - q0.at[1], dx * n + dz * c].map(function (v) { return v * 512; }), D = pm[1].geometry.drawRange, was = {}, i, v;
          for (i = D.start; i < D.start + D.count; i++) { v = I[i]; if (was[v] === undefined) { was[v] = from.length; from.push(v); off.push(o); } idx.push(was[v]); }
        });
        Object.keys(g.attr).forEach(function (name) {
          var A = g.attr[name], w = A.itemSize, B = new (name === 'aP' ? Float32Array : A.array.constructor)(from.length * w), i, e;     // (places in full: rounded to the 2 mm of the packs, the joints between slats show)
          for (i = 0; i < from.length; i++) for (e = 0; e < w; e++) B[i * w + e] = A.array[from[i] * w + e] + (name === 'aP' && e < 3 ? off[i][e] : 0);
          attr[name] = new T.BufferAttribute(B, w, A.normalized);
        });
        g = { attr: attr, idx: new T.BufferAttribute(new Uint16Array(idx), 1) }; m = mesh(r, g, [0, idx.length], m0.material, k + ' row ' + L[0].name); ball(m.geometry, g, [0, idx.length]); m.frustumCulled = true;
        m.matrix.copy(m0.matrix); m.casts = m0.casts; m.castShadow = m0.castShadow; m.receiveShadow = m0.receiveShadow; m.renderOrder = m0.renderOrder; m.kind = k; base.add(m); r.meshes.push(m); j.whole.push(m);
      });
      L.forEach(function (p) { p.join = j; }); rest(j);
    });
  }
  function build(r, p) {
    var H = r.head, G = r.root = new T.Group(), i, k; r.fronts = H.fronts || [{ x: 0, z: 0, yaw: 0, w: H.hole.w, h: H.hole.h }]; if (r.fronts[1]) { var f1 = r.fronts[1], nx = -Math.sin(f1.yaw), nz = -Math.cos(f1.yaw); r.side = [nx, nz, f1.x * nx + f1.z * nz]; } G.name = 'room ' + r.id; G.matrixAutoUpdate = false; G.matrix.makeRotationY(r.yaw); G.matrix.setPosition(r.x, r.fl + 0.01, r.z);
    var lo = H.box[0], hi = H.box[1]; r.bbox = new T.Box3(new T.Vector3().fromArray(lo), new T.Vector3().fromArray(hi)); r.sphere = r.bbox.getBoundingSphere(new T.Sphere());
    // (a room is only drawn while it is in the picture: 40,000 to 150,000 triangles each, and five may stand round you, or 600 m up like the subway. The ball holds the whole shell, the baked box is at most half a metre short of it; its corners are in 1/512 m)
    r.sphere.radius += 0.6; r.ball = new T.Sphere(r.sphere.center.clone().multiplyScalar(512), r.sphere.radius * 512);
    r.vlo = H.vol.lo; r.vhi = H.vol.hi; var n = H.vol.n, src = new Int8Array(p.buf, p.A.vol[0], p.A.vol[1]).slice(), N = n[0] * n[1] * n[2]; r.vol = src; r.volN = N; r.env = new Uint8Array(p.buf, p.A.env[0], p.A.env[1]).slice();
    var et = r.envT = new T.DataTexture(new Uint16Array(128 * 64 * 4), 128, 64, T.RGBAFormat, T.HalfFloatType); et.wrapS = T.RepeatWrapping; et.magFilter = T.LinearFilter; et.minFilter = T.LinearMipmapLinearFilter; et.generateMipmaps = true; r.tex.push(et);
    var bx = new Float32Array(12); bx.set([r.vlo[0] - 0.1, r.vlo[1], r.vlo[2] - 0.1, H.lmk[0], r.vhi[0] + 0.1, r.vhi[1] + 0.05, r.vhi[2] + 0.1, H.lmk[1], H.env[0], H.env[1], H.env[2], 1]); r.boxU = { value: bx };
    var su = new Float32Array(160), pu = new Float32Array(160); H.surf.forEach(function (s, i) { su.set([s[2], s[3], s[4], r.su[i].i], i * 4); }); H.sheets.forEach(function (s, i) { pu.set([1, 1, 1, r.sh[i].i], i * 4); });
    var sg = new Float32Array(32), sgc = new T.Vector3(1, 0.8, 0.55); (H.signs || []).slice(0, 8).forEach(function (q, i) { var a = r.at(q[0], q[1], q[2]); sg.set([a.x, a.y, a.z, q[3]], i * 4); sgc.set(q[4], q[5], q[6]); });
    var pl = r.plane = { value: [0, 1].map(function (i) { if (r.def.sun === false) return new T.Vector4(0, 0, 0, 0); var q = r.fronts[i] || r.fronts[0], a = r.at(q.x, 0, q.z), y = r.yaw + q.yaw, ox = -Math.sin(y), oz = -Math.cos(y); return new T.Vector4(ox, oz, a.x * ox + a.z * oz, 0); }) }, uni = { tLm: { value: r.lm }, tPrint: { value: r.print }, tEnvR: { value: et }, uBox: r.boxU, uRmO: pl, uSg: { value: sg }, uSgC: { value: sgc }, uSgN: RP.nightU };
    var make = function (nm, def, u, front) { var m = std(nm, def, front); m.u = Object.assign({}, uni, u); r.mats.push(m); return m; }, S_ = { uSurf: { value: su }, uRA: pools.s.uA, uRB: pools.s.uB }, V_ = { uSurf: { value: pu }, uRA: pools.p.uA, uRB: pools.p.uB };
    var MM = { S: make('S', { RM_S: 1 }, S_), V: make('V', { RM_V: 1 }, V_), K: make('K', { RM_K: 1 }, S_), O: make('O', { RM_O: 1 }, S_, true) }; MM.P = make('P', { RM_K: 1, RM_O: 1 }, S_, true); [MM.K, MM.P].forEach(function (m) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1; delete m.defines.RM_NR; });
    MM.D = mats.D.clone(); MM.D.onBeforeCompile = function (s) { s.uniforms.tPrint = uni.tPrint; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUV; varying vec2 vUvR;').replace('#include <begin_vertex>', 'vec3 transformed = position; vUvR = aUV / 16384.0;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tPrint; varying vec2 vUvR;').replace('#include <map_fragment>', 'diffuseColor.rgb = texture2D(tPrint, vUvR).rgb;'); }; MM.D.customProgramCacheKey = function () { return 'gb-room-D'; }; r.mats.push(MM.D);
    r.parts = {}; r.partL = []; r.meshes = []; r.away = false;
    H.parts.forEach(function (q, i) {
      var P = null, base; if (i) { P = r.parts[q.name] = new Part(r, q, i); r.partL.push(P); base = P.g; G.add(base); } else base = G;
      for (k in MM) if (q[k]) { var rg = lean(p, k) && q.lo ? q.lo[k] || [0, 0] : q[k], m = mesh(r, r.g[k], rg, MM[k], k + i); if (r.g[k].lo && q.lo) m.rg = [rg, q.lo[k] ? [r.g[k].lo + q.lo[k][0], q.lo[k][1]] : [0, 0]]; if (m.rg) { m.onBeforeShadow = thin; m.onAfterShadow = whole; m.roomId = r.id; } if (i) { ball(m.geometry, r.g[k], rg); m.frustumCulled = true; } m.matrix.makeScale(1 / 512, 1 / 512, 1 / 512); m.casts = (k === 'S' || k === 'V') && !(P && /^(loot|dial|camera|thing)$/.test(P.kind)); m.castShadow = m.casts; m.receiveShadow = k !== 'D'; if (k === 'O') m.receiveShadow = true; m.renderOrder = k === 'D' ? 2 : 0; m.kind = k; base.add(m); r.meshes.push(m); if (P) P.m.push(m); }
    });
    // glass
    var by = {}; H.glass.forEach(function (g) { (by[g.part] = by[g.part] || []).push(g); }); r.gm = glassMat(); Object.assign(r.gm.uniforms, { tEnvR: uni.tEnvR, uBox: r.boxU, uRmO: pl }); r.mats.push(r.gm);
    for (k in by) {
      var P = [], NN = [], A = [], Q = [], I = []; by[k].forEach(function (g) {
        var v = g.p, o = P.length / 3, e1 = new T.Vector3(v[3] - v[0], v[4] - v[1], v[5] - v[2]), e2 = new T.Vector3(v[9] - v[0], v[10] - v[1], v[11] - v[2]), w = e1.length(), h = e2.length(), n = e1.clone().cross(e2).normalize(), kd = g.k === 'mirror' ? 2 : g.k === 'dirty' || g.k === 'wired' ? 1 : 0;
        for (var c = 0; c < 4; c++) { P.push(v[c * 3], v[c * 3 + 1], v[c * 3 + 2]); NN.push(n.x, n.y, n.z); var s = c === 1 || c === 2 ? 1 : 0, t = c > 1 ? 1 : 0; A.push(kd, 1, 1, 1); Q.push(s * w + o, t * h); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
      var b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); b.setAttribute('aG', new T.Float32BufferAttribute(A, 4)); b.setAttribute('aQ', new T.Float32BufferAttribute(Q, 2)); b.setIndex(I); r.geos.push(b);
      var gm = new T.Mesh(b, r.gm); gm.renderOrder = 5; gm.kind = 'G'; if (!+k) { b.boundingSphere = r.sphere; once(gm); } gm.matrixAutoUpdate = false; if (+k) { r.partL[k - 1].g.add(gm); r.partL[k - 1].m.push(gm); } else G.add(gm); r.meshes.push(gm);
    }
    if (H.roof && R.q.shadow) H.roof.p.forEach(function (q) {   // it only casts a shadow: no sun through the seam between wall and ceiling
      var sg = new T.ShapeGeometry(new T.Shape(q.map(function (v) { return new T.Vector2(v[0], v[1]); }))), m = new T.Mesh(sg, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); sg.rotateX(Math.PI / 2); m.position.y = H.roof.y; m.castShadow = true; m.kind = 'S'; m.renderOrder = -5; r.geos.push(sg); r.mats.push(m.material); r.meshes.push(m); G.add(m); });
    joined(r);
    places(r, H.points); r.out = false; r.shell = r.meshes.filter(function (m) { return m.parent === G && m.onAfterRender === seen; });
    G.visible = false; r.g = null; R.scene.add(G); G.updateMatrixWorld(true); r.mix = null; if (letGo(r)) p.buf = null;
  }
  function tiles(r) { var L = []; r.walls.forEach(function (w) { if (L.indexOf(w.t) < 0) L.push(w.t); }); return L; }
  // each of its fronts in the city's walls. A tile may come after its room (a slow line, a jump across town), so what isn't there yet is looked for again
  // def.landmark: the room is the ground floor of a famous building (js/city/landmarks/), whose front there is one flat piece from side to side: its triangles are folded
  // away while the room is in, and what is solid there, which the kit makes in one block, steps aside (the room's own solids stand in for the rest of the building)
  // def.whole [x0, x1, z0, z1, y1]: a small house that stands by itself: all of it inside that box gives way, and the room brings its own outside, roof and all
  function fold(r, on) {
    var wh = r.def.whole, o = RP.Landmarks && RP.Landmarks.by && RP.Landmarks.by[r.def.landmark], F = r.folds || (r.folds = []), h = r.fronts[0], w = h.w / 2 + 0.2, hl = r.def.hall; if (!o) { r.found = r.fronts.length; return; }
    function one(key, g, X, a, b, done) {
      if (!g || F.some(function (f) { return f.key === key; })) return; var P = X && RP.numbers(g.attributes.position); if (!P) { console.warn('the front of ' + r.def.landmark + ' stays shut'); return; } var L = [], i, k, q, lo, ok;
      if (wh) for (i = a; i < b; i += 3) { if (X[i] === X[i + 1] && X[i] === X[i + 2]) continue; ok = true; for (k = 0; k < 3 && ok; k++) { q = r.loc(P[X[i + k] * 3], P[X[i + k] * 3 + 2]); ok = q.x > wh[0] && q.x < wh[1] && q.z > wh[2] && q.z < wh[3] && P[X[i + k] * 3 + 1] < wh[4]; } if (ok) { L.push([i, X[i + 1], X[i + 2]]); X[i + 1] = X[i + 2] = X[i]; } }
      else for (i = a; i < b; i += 3) { lo = 9; ok = true; for (k = 0; k < 3 && ok; k++) { q = r.loc(P[X[i + k] * 3], P[X[i + k] * 3 + 2]); ok = Math.abs(q.z) < (hl ? 0.8 : 0.16) && Math.abs(q.x) < w && P[X[i + k] * 3 + 1] < h.h + (hl ? 0.12 : 0.7); lo = Math.min(lo, P[X[i + k] * 3 + 1]); } if (ok && (hl || lo < 0.6)) { L.push([i, X[i + 1], X[i + 2]]); X[i + 1] = X[i + 2] = X[i]; } }
      F.push({ key: key, X: X, L: L, done: done }); if (L.length) done();
    }
    if (on) {
      var H = o.home; if (H && o.many) one(H, H.m.geometry, H.all, o.x0, o.x0 + o.many[0], function () { H.dirty = true; });   // (H, not o.home: the building's square may be gone, and its home with it, by the time it is folded back)
      if (o.mesh) { var g = o.mesh.geometry; one(o.mesh, g, g.index.array, 0, g.index.count, function () { g.index.needsUpdate = true; }); }
      r.solid = r.solid || []; if (wh) {
        var m = r.at((wh[0] + wh[1]) / 2, 0, (wh[2] + wh[3]) / 2); RP.W.near(m.x, m.z, 3, []).slice(0, RP.W.nearN).forEach(function (b) { var q = r.loc(b.x, b.z); if (!b.room && !b.off && !b.live && b.kind !== 'car' && b.y1 < wh[4] + 0.5 && q.x > wh[0] && q.x < wh[1] && q.z > wh[2] && q.z < wh[3] && !/^(street|yard|car)$/.test(b.kind)) { b.off = true; r.solid.push(b); if (RP.W.nav) RP.W.navStale = true; } });
        r.found = r.fronts.length; return;
      }
      var c = r.at(0, 0, r.bbox.max.z / 2); RP.W.near(c.x, c.z, 2, []).slice(0, RP.W.nearN).forEach(function (b) { if (!b.room && !b.off && !b.live && b.hx > 6 && b.hz > 6 && b.y0 < r.fl + 1) { b.off = true; r.solid.push(b); if (b.y1 > h.h + 1) r.boxes.push(RP.W.addBox({ x: b.x, z: b.z, y0: h.h, y1: b.y1, hx: b.hx, hz: b.hz, yaw: b.yaw, mat: b.mat, kind: b.kind, room: r.id })); if (RP.W.nav) RP.W.navStale = true; } }); if (r.def.hall) hollow(r); r.found = r.fronts.length;
    } else { F.forEach(function (f) { f.L.forEach(function (t) { f.X[t[0] + 1] = t[1]; f.X[t[0] + 2] = t[2]; }); if (f.L.length) f.done(); }); r.folds = null; (r.solid || []).forEach(function (b) { b.off = false; }); r.solid = null; }
  }
  // def.hall [x0, x1, z1]: the building is a row of solid blocks and the hall runs through several of them: each is put aside and what is left of it round the hall stands in for it
  function hollow(r) {
    var q = r.def.hall, W = RP.W, m = r.at((q[0] + q[1]) / 2, 0, q[2] / 2), C = [[q[0], -0.6], [q[1], -0.6], [q[1], q[2]], [q[0], q[2]]].map(function (c) { return r.at(c[0], 0, c[1]); }), top = r.bbox.max.y + 0.05;
    W.near(m.x, m.z, 34, []).slice(0, W.nearN).forEach(function (b) {
      if (b.room || b.off || b.live || Math.max(b.hx, b.hz) < 6 || b.y0 > r.fl + 1 || b.y1 < r.fl + 4) return; var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      C.forEach(function (c) { var dx = c.x - b.x, dz = c.z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
      if (u0 > b.hx || u1 < -b.hx || v0 > b.hz || v1 < -b.hz) return; b.off = true; r.solid.push(b); u0 = Math.max(u0, -b.hx); u1 = Math.min(u1, b.hx); v0 = Math.max(v0, -b.hz); v1 = Math.min(v1, b.hz);
      [[-b.hx, u0, -b.hz, b.hz, b.y0], [u1, b.hx, -b.hz, b.hz, b.y0], [u0, u1, -b.hz, v0, b.y0], [u0, u1, v1, b.hz, b.y0], [u0, u1, v0, v1, top]].forEach(function (p) {
        if (p[1] - p[0] < 0.05 || p[3] - p[2] < 0.05 || b.y1 - p[4] < 0.1) return; var u = (p[0] + p[1]) / 2, v = (p[2] + p[3]) / 2; r.boxes.push(W.addBox({ x: b.x + b.c * u + b.s * v, z: b.z - b.s * u + b.c * v, hx: (p[1] - p[0]) / 2, hz: (p[3] - p[2]) / 2, y0: p[4], y1: b.y1, yaw: b.yaw, mat: b.mat, kind: b.kind, room: r.id }));
      }); if (W.nav) W.navStale = true;
    });
  }
  function openWall(r) {
    if (r.def.landmark) return fold(r, true); if (r.noWall || r.found === r.fronts.length) return; var n = r.walls.length;
    r.fronts.forEach(function (h) { if (r.walls.some(function (w) { return w.h === h; })) return; var w = findWall(r, h); if (w) { r.walls.push(w); r.found++; } else if (++r.lost === 80) console.warn('room ' + r.id + ': no wall at ' + h.x + ', ' + h.z); });
    if (r.walls.length > n) { r.walls = r.walls.filter(function (w) { return !w.inner || w.cut; }); inner(r).forEach(function (w) { r.walls.push(w); }); r.hole = true; tiles(r).forEach(cutTile); cutBox(r); if (RP.W.nav) RP.W.navStale = true; }
  }
  // the hand-made houses (js/city/landmarks) stand in for the city's own and bring walls of their own, at any time: those get the same hole. A solid block starts over the whole room instead
  var _hn = [];
  function houses(r) {
    if (r.noWall || r.def.landmark) return; var W = RP.W, L = r.house = r.house || [], gone = function (o) { return W.boxes[o.b.id] !== o.b; };
    if (L.some(gone)) { L = r.house = L.filter(function (o) { if (gone(o)) { W.drop(o.n); return false; } return true; }); W.navStale = true; }
    r.fronts.forEach(function (h) {
      var c = r.at(h.x, 0, h.z), n, i; W.near(c.x, c.z, 0.5, _hn); n = W.nearN;
      for (i = 0; i < n; i++) {
        var b = _hn[i]; if (b.kind !== 'building' || b.live || b.room || b.y0 > r.fl + 1 || b.y1 < r.fl + 1) continue;
        var dx = c.x - b.x, dz = c.z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, w = h.w / 2, thick = b.hx > 1 && b.hz > 1, t = Math.abs(Math.sin(r.yaw + h.yaw - b.yaw)), N = []; if (Math.abs(u) > b.hx - 0.02 || Math.abs(v) > b.hz + 0.4 || !thick && t > 0.1) continue;
        var add = function (a, e, y0) { if (e - a > 0.05 && b.y1 - y0 > 0.1) N.push(W.addBox({ x: b.x + b.c * (a + e) / 2, z: b.z - b.s * (a + e) / 2, hx: (e - a) / 2, hz: b.hz, y0: y0, y1: b.y1, yaw: b.yaw, mat: b.mat, kind: 'building', face: b.face, room: r.id })); };
        if (thick) add(-b.hx, b.hx, Math.max(h.h, r.bbox.max.y) + FLOOR); else { add(-b.hx, u - w, b.y0); add(u - w, u + w, h.h + FLOOR); add(u + w, b.hx, b.y0); }
        b.off = true; L.push({ b: b, n: N }); W.navStale = true; if (r.nav) RP.Inside.stale(r);
      }
    });
    // a house cut into strips (js/city/landmarks) has solids with no kind: every strip that stands in the room from the ground up starts over the room instead, or it pushes you out of the wall
    var ux, uz, k; W.near(r.at(0, 0, (r.vlo[2] + r.vhi[2]) / 2).x, r.at(0, 0, (r.vlo[2] + r.vhi[2]) / 2).z, Math.hypot(r.vhi[0], r.vhi[2] / 2), _hn);
    for (k = W.nearN - 1; k >= 0; k--) {
      var o = _hn[k], hit = false; if (o.kind || o.live || o.room || o.off || o.nocol || Math.min(o.hx, o.hz) < 0.8 || o.y0 > r.fl + 1 || o.y1 < r.fl + 2.5) continue;
      for (ux = 0; ux < 7 && !hit; ux++) for (uz = 0; uz < 9 && !hit; uz++) { var e = r.at(r.vlo[0] + 0.3 + (r.vhi[0] - r.vlo[0] - 0.6) * ux / 6, 0, r.vlo[2] + 0.3 + (r.vhi[2] - r.vlo[2] - 0.6) * uz / 8), ex = e.x - o.x, ez = e.z - o.z; hit = Math.abs(ex * o.c - ez * o.s) < o.hx && Math.abs(ex * o.s + ez * o.c) < o.hz; }
      if (!hit) continue; var top = Math.max(r.bbox.max.y, r.vhi[1]) + FLOOR, up = o.y1 - top > 0.1 ? [W.addBox({ x: o.x, z: o.z, hx: o.hx, hz: o.hz, y0: top, y1: o.y1, yaw: o.yaw, mat: o.mat, kind: 'building', room: r.id })] : [];
      o.off = true; L.push({ b: o, n: up }); W.navStale = true; if (r.nav) RP.Inside.stale(r);
    }
    // and its ledges, solid across the whole house, do not run through the floors upstairs (35th Street's threw people out into the street)
    var m = r.at((r.vlo[0] + r.vhi[0]) / 2, 0, (r.vlo[2] + r.vhi[2]) / 2); W.near(m.x, m.z, 0.5, _hn); for (var j = W.nearN - 1; j >= 0; j--) { var q = _hn[j]; if (q.kind === 'building' && !q.live && !q.room && !q.off && Math.min(q.hx, q.hz) > 1 && q.y0 > r.fl + 1 && q.y1 < r.fl + r.vhi[1] - 0.3) { q.off = true; L.push({ b: q, n: [] }); W.navStale = true; if (r.nav) RP.Inside.stale(r); } }
  }
  function shutHouses(r) { (r.house || []).forEach(function (o) { RP.W.drop(o.n); if (RP.W.boxes[o.b.id] === o.b) o.b.off = false; }); r.house = null; }
  function stand(r) {   // the wall opens, and there it is
    r.lost = r.found = 0; r.boxes = []; openWall(r);
    // (their numbers are rounded: a hair wider, or one falls through between the last step and the landing)
    r.root.visible = true; r.head.solids.forEach(function (q) {
      var a = r.at(q.x, 0, q.z), b = { x: a.x, z: a.z, y0: q.y0 + r.fl, y1: q.y1 + r.fl, hx: q.hx + 0.004, hz: q.hz + 0.004, yaw: q.yaw + r.yaw, mat: q.mat, cover: !!q.cover, see: !!q.see, kind: q.kind || 'room', room: r.id }; if (b.y0 < 0.3) b.y0 = -0.5; else if (b.y1 - b.y0 < 0.62) b.deck = true; r.boxes.push(RP.W.addBox(b)); if (q.part) r.partL[q.part - 1].boxes.push([b, q]); });
    r.partL.forEach(function (p) { p.ready(); }); r.st = 'in'; houses(r); if (RP.W.nav) RP.W.navStale = true; if (r.def.use) r.def.use(r); RP.emit('roomin', r.id);
  }
  function go(r) {   // (all its pictures and lists are let go: what a left room still holds adds up, there are 198. tests/rooms-left.js)
    r.token = null; if (r.st === 'in') { r.lost = 0; r.partL.forEach(function (p) { p.gone(); }); if (r.def.leave) r.def.leave(r); if (r.def.landmark) fold(r, false); RP.W.drop(r.boxes); shutHouses(r); r.hole = false; mendBox(r); tiles(r).forEach(cutTile); RP.emit('roomout', r.id); }
    if (r.root) { R.scene.remove(r.root); r.root = null; } (r.geos || []).forEach(function (g) { g.dispose(); }); (r.mats || []).forEach(function (m) { m.dispose(); }); (r.tex || []).forEach(function (t) { t.dispose(); });
    if (r.took) { r.head.surf.forEach(function (s) { pools.s.give(s[0]); }); r.head.sheets.forEach(function (s) { pools.p.give(s); }); r.took = false; }
    letGo(r); r.boxes = []; r.geos = r.mats = r.tex = r.meshes = r.shell = r.gm = r.mix = null; r.vol = r.env = r.envT = null; r.partL = []; r.parts = {}; r.walls = []; r.st = 'far'; if (volOf === r) volOf = null;
  }

  // ------------------------------------------------------------------ how bright it is
  function daylight(o) { var c = RP.CityLight.U.uSkyC.value; o.set(c[0], c[1], c[2]).multiplyScalar(X.K.day); return o; }
  // the mirror picture and the light grid, mixed from the lamps that are on and the daylight there is. The daylight never stands still, so this is done
  // again only when it has moved by a fiftieth or so, and a slice in each picture: nobody sees which one it came in
  var EX = null, SL = 8, ROWS = 8192 / SL;
  X.day = function () { return E.uRmD.value.toArray(); };   // (for the tests)
  function levels(r) { var d = E.uRmD.value; return [r.la * X.K.lamp, r.lb * X.K.lamp, d.x, d.y, d.z]; }
  function moved(a, b) { if (!a) return true; for (var i = 0; i < 5; i++) if (Math.abs(a[i] - b[i]) > 0.004 + 0.02 * Math.max(a[i], b[i])) return true; return false; }
  function mixLight(r, all) {
    var m = r.mix; if (!m || m.at === SL) { var v = levels(r); if (m && !moved(m.v, v)) return false; m = r.mix = { v: v, at: 0, sum: 0, w: 0 }; }
    do {
      var a = m.v[0], b = m.v[1], D = [m.v[2], m.v[3], m.v[4]], e = r.env, out = r.envT.image.data, n = 8192, i, k; if (!EX) { EX = new Float32Array(256); for (i = 0; i < 256; i++) EX[i] = Math.pow(2, i - 128) / 255; }
      for (i = m.at * ROWS; i < (m.at + 1) * ROWS; i++) { var ea = EX[e[i * 4 + 3]] * a, eb = EX[e[(n + i) * 4 + 3]] * b, ed = EX[e[(2 * n + i) * 4 + 3]]; for (k = 0; k < 3; k++) { var c = e[i * 4 + k] * ea + e[(n + i) * 4 + k] * eb + e[(2 * n + i) * 4 + k] * ed * D[k]; out[i * 4 + k] = half(Math.min(c, 60)); if (c < 2) { m.sum += c; m.w++; } } out[i * 4 + 3] = 15360; }
    } while (++m.at < SL && all);
    if (m.at === SL) { r.envT.needsUpdate = true; r.boxU.value[11] = m.sum / Math.max(1, m.w) * 1.9; }   // (about the light on a middling wall, for how much a spot in shade mirrors)
    return true;
  }
  var volOf = null, volB = null, vj = null, volK = null, TOP = 1;
  function sq(v) { return v < 0 ? -v * v : v * v; }
  function useVol(r) {   // the grid of the room that is nearest goes on the graphics card: three colours of four numbers each, one of the twelve in a picture
    var u = U.uRm.value; if (!r) { u[7] = 0; volOf = vj = null; return; }
    var n = r.head.vol.n; if (volOf !== r) {   // (where the room lies, at once: its mirrors need that. u[7]: whether the grid is in, for people)
      volOf = r; vj = null; u.set([r.x, r.z, r.c, r.s, r.vlo[0], r.vlo[1], r.vlo[2], 0, r.vhi[0], r.vhi[1], r.vhi[2], 0, n[0] / VX, n[1] / VY, n[2] / (VZ * 3), 0, 1 / VX, 1 / VY, 1 / (VZ * 3), 0].concat(r.side, r.fl - FLOOR)); }
    if (!vj || vj.at === 12) { var v = levels(r); if (vj && !moved(vj.v, v)) return; vj = { v: v, at: 0 }; }
    var N = r.volN, s = r.vol, m = r.head.vol.m / 16129, a = vj.v[0] * m, b = vj.v[1] * m, ch = vj.at / 4 | 0, q = vj.at % 4, dc = vj.v[2 + ch] * m, oa = (ch * 4 + q) * N, ob = ((ch + 3) * 4 + q) * N, od = (24 + q) * N; if (!volB || volB.length < N * 4) volB = new Uint16Array(N * 4);
    // right under a lamp it is many times as bright as anywhere else in a room, and black hair would be blond there: above TOP it only creeps on (volK: what each place keeps of its light)
    if (!vj.at) { if (!volK || volK.length < N) volK = new Float32Array(N); for (var j = 0; j < N; j++) { var l = 0; for (var c = 0; c < 3; c++) l = Math.max(l, sq(s[c * 4 * N + j]) * a + sq(s[(c + 3) * 4 * N + j]) * b + sq(s[24 * N + j]) * vj.v[2 + c] * m); volK[j] = l > TOP ? (TOP + 0.6 * (1 - Math.exp((TOP - l) / 1.6))) / l : 1; } }
    for (var i = 0; i < N; i++) volB[i * 4 + q] = half((sq(s[oa + i]) * a + sq(s[ob + i]) * b + sq(s[od + i]) * dc) * volK[i]);
    if (q === 3) withTex(U.tRmVol.value, function (gl, k) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.texSubImage3D(k, 0, 0, 0, ch * VZ, n[0], n[1], n[2], gl.RGBA, gl.HALF_FLOAT, volB.subarray(0, N * 4)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }, R.renderer.getContext().TEXTURE_3D);
    if (++vj.at === 12) u[7] = 1; else if (X.now || RP.G.loading) useVol(r);
  }
  function lightInit() {
    var t = new T.Data3DTexture(null, VX, VY, VZ * 3); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.generateMipmaps = false; t.source.dataReady = false; t.needsUpdate = true; R.renderer.initTexture(t); t.isTexture = false; U.tRmVol.value = t;
  }

  // ------------------------------------------------------------------ parts
  function Part(r, q, i) { this.r = r; this.q = q; this.name = q.name; this.kind = q.kind; this.g = new T.Group(); this.g.matrixAutoUpdate = false; this.m = []; this.boxes = []; this.a = 0; this.t = 0; this.o = [0, 0, 0]; this.tl = 0; this.locked = q.lock || false; this.lay(); }
  var _m1 = new T.Matrix4(), _m2 = new T.Matrix4();
  Part.prototype = {
    lay: function () {
      var q = this.q, g = this.g, a = this.a, r = this.r, self = this; g.matrix.makeRotationY(q.yaw + a); if (this.tl) g.matrix.multiply(_m1.makeRotationX(this.tl)); g.matrix.setPosition(q.at[0] + this.o[0], q.at[1] + this.o[1], q.at[2] + this.o[2]); g.updateMatrixWorld(true); g.children.forEach(function (c) { c.matrixWorldNeedsUpdate = true; });
      this.boxes.forEach(function (b) { var s = b[1], dx = s.x - q.at[0], dz = s.z - q.at[2], c = Math.cos(a), n = Math.sin(a), w = r.at(q.at[0] + dx * c + dz * n + self.o[0], 0, q.at[2] - dx * n + dz * c + self.o[2]); RP.W.shift(b[0], w.x, w.z, s.yaw + a + r.yaw, Math.max(b[0].y0, -0.5), b[0].y1); });
      if (this.join) rest(this.join);
    },
    turn: function (a) { this.a = a; this.lay(); }, tilt: function (a) { this.tl = a; this.lay(); }, move: function (x, y, z) { this.o = [x, y, z]; this.lay(); }, show: function (v) { this.g.visible = v; if (this.join) rest(this.join); this.boxes.forEach(function (b) { b[0].off = !v; }); },
    lock: function (v) { if (this.locked === v) return; this.locked = v; if (RP.Inside) RP.Inside.stale(this.r); },   // (people's way through the room changes with it)
    unlock: function () { this.lock(false); this.dir = 1; this.want = 1; },
    open: function (to, by) {
      if (this.kind === 'roll') { this.r.partL.forEach(function (p) { if (p.kind === 'roll' && p.q.link === this.q.link) p.want = to; }, this); } else {
        if (to && by && this.kind === 'door') { var w = this.r.loc(by.x, by.z), dx = w.x - this.q.at[0], dz = w.z - this.q.at[2], nz = dx * Math.sin(this.q.yaw) + dz * Math.cos(this.q.yaw); this.dir = this.q.both === false ? 1 : (nz > 0 ? 1 : -1) * (this.q.side * (this.q.swing || 1.55) > 0 ? -1 : 1); }   // (away from whoever opens it, whichever side it hangs on)
        this.want = to; }
      RP.emit('door', this.r.id, this.name, to);
    },
    ready: function () {
      var p = this, r = this.r, q = this.q; if (p.kind === 'door') {
        var w = q.w, c = Math.cos(q.yaw), s = Math.sin(q.yaw), mid = { x: q.at[0] - q.side * w / 2 * c, z: q.at[2] + q.side * w / 2 * s }, a = r.at(mid.x, 0, mid.z), y = r.fl + q.at[1], b = RP.W.addBox({ x: a.x, z: a.z, y0: y, y1: y + q.h, hx: w / 2, hz: 0.03, yaw: q.yaw + r.yaw, mat: q.mat || 'wood', kind: 'door', room: r.id }); r.boxes.push(b); p.boxes.push([b, { x: mid.x, z: mid.z, yaw: q.yaw }]); b.part = p;
        p.id = 'room.' + r.id + '.' + p.name; if (q.auto === false) return; RP.Use.add({ id: p.id, at: { x: a.x, y: y + 1, z: a.z }, r: 1.6, rank: -1, get label() { return p.want ? RP.t('Close the door') : typeof p.locked === 'string' ? RP.t(p.locked) : RP.t('Open the door'); }, when: function () { return p.locked !== true; }, fn: function (who) { if (p.locked) { RP.emit('locked', r.id, p.name); return; } p.open(p.want ? 0 : 1, who.pos); } });
      } else if (p.kind === 'roll' && q.i === 0) { a = r.at(q.at[0], 0, q.at[2]); b = RP.W.addBox({ x: a.x, z: a.z, y0: r.fl, y1: r.fl + q.h, hx: q.w ? q.w / 2 : 2.1, hz: 0.05, yaw: q.yaw + r.yaw, mat: 'metal', kind: 'door', room: r.id }); r.boxes.push(b); p.gate = b; }
    },
    gone: function () { if (this.id) RP.Use.del(this.id); },
    step: function (dt) {
      var p = this, w = p.want || 0; if (p.t === w) return; var was = p.t, v = p.q.rate || (p.kind === 'roll' ? 0.42 : 2.1); p.t = w > p.t ? Math.min(w, p.t + dt * v) : Math.max(w, p.t - dt * v); var e = p.t * p.t * (3 - 2 * p.t);
      if (p.kind === 'door') { p.turn((p.q.swing || 1.55) * (p.dir || 1) * e); p.boxes.forEach(function (b) { b[0].nocol = p.t > 0.85; }); }   // (wide open, people brush past it: nobody's way through the room knows of an open leaf. Bullets still do)
      else if (p.kind === 'slide') { p.move(p.q.dx * e, 0, 0); if (p.t === w) RP.W.navStale = true; }
      else if (p.kind === 'roll') {   // up the track and along under the ceiling
        var ph = p.q.h / p.q.n, s = p.q.at[1] + p.t * p.q.h, top = p.q.h - 0.16, R0 = 0.42, L = R0 * Math.PI / 2, y, z, a; if (s < top) { y = s; z = 0; a = 0; } else if (s < top + L) { a = (s - top) / R0; y = top + Math.sin(a) * R0; z = (1 - Math.cos(a)) * R0; } else { a = Math.PI / 2; y = top + R0; z = R0 + s - top - L; }
        p.o = [0, y - p.q.at[1], z]; p.tl = a; p.lay(); if (p.gate) { p.gate.y0 = p.r.fl + p.t * p.q.h; p.gate.off = p.t > 0.94; if ((p.t > 0.94) !== (was > 0.94)) RP.W.navStale = true; }
      }
    }
  };

  // ------------------------------------------------------------------ the list
  function Room(o) { this.def = o; this.fl = FLOOR + (o.lift || 0); this.id = o.id; this.pack = o.pack || o.id; this.st = 'far'; this.la = o.a == null ? 1 : o.a; this.lb = o.b == null ? 0 : o.b; this.ta = this.la; this.tb = this.lb; this.partL = []; this.parts = {}; this.points = {}; this.noWall = o.noWall; this.walls = []; this.side = [0, 0, 1]; if (o.at) { this.x = o.at.x; this.z = o.at.z; this.yaw = o.at.yaw; this.set = true; this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw); } }
  Room.prototype = {
    at: function (x, y, z) { return { x: this.x + x * this.c + z * this.s, y: y + this.fl, z: this.z - x * this.s + z * this.c }; },
    stairs: function (down) { var r = this, L = (this.def.stairs || []).map(function (q) { return r.at(q[0], 0, q[1]); }); return down ? L.reverse() : L; },
    loc: function (x, z) { var dx = x - this.x, dz = z - this.z; return { x: dx * this.c - dz * this.s, z: dx * this.s + dz * this.c }; },
    light: function (a, b, sec) { this.ta = a; this.tb = b; this.lv = sec ? 1 / sec : 1e9; },
    has: function (x, z, y) { if (this.st !== 'in') return false; var q = this.loc(x, z); return q.x > this.vlo[0] - 0.1 && q.x < this.vhi[0] + 0.1 && q.z > this.vlo[2] - 0.25 && q.z < this.vhi[2] + 0.1 && q.x * this.side[0] + q.z * this.side[1] < this.side[2] + 0.1 && (y == null || y < this.vhi[1] + 0.25 + this.fl && (!this.def.lift || y > this.fl + Math.min(0, this.vlo[1]) - 1)); }
  };
  var AS = {};
  X.add = function (o) { var r = X.all[o.id] = new Room(o); X.list.push(r); for (var k in o.as || {}) AS[k] = o.id + '.' + o.as[k]; return r; };
  // a room that has no place of its own (the subway, js/rooms/subway.js) stands here from now on; if it was in somewhere else, it goes first
  X.move = function (id, x, z, yaw) { var r = X.all[id]; if (r.st !== 'far') go(r); r.x = x; r.z = z; r.yaw = yaw; r.c = Math.cos(yaw); r.s = Math.sin(yaw); r.asked2 = false; if (r.box) places(r, r.box.points); return r; };
  X.of = function (x, z, y) { for (var i = 0; i < X.list.length; i++) if (X.list[i].st === 'in' && X.list[i].has(x, z, y)) return X.list[i]; return null; };
  // 'garage.plan' -> the point's { x, y, z, yaw, kind } in the world, or null if there is no such room or place
  function places(r, L) { r.points = {}; L.forEach(function (q) { var a = r.at(q.x, q.y, q.z); r.points[q.name] = Object.assign({}, q, { x: a.x, y: a.y, z: a.z, yaw: M.angNorm ? M.angNorm(q.yaw + r.yaw) : q.yaw + r.yaw }); }); }
  // where every room stands and what is where in it (tools/rooms/spots.py): a mission asks for 'jewel.counter' from the other end of the city
  function known() {
    return fetch(DIR + 'spots.json?v=' + VERSION).then(function (r) { if (!r.ok) throw new Error('rooms: spots ' + r.status); return r.json(); }).then(function (S) {
      X.list.forEach(function (r) { var s = S[r.pack]; if (!s) return; if (!r.set) { r.x = s.at[0]; r.z = s.at[1]; r.yaw = s.at[2]; r.c = Math.cos(r.yaw); r.s = Math.sin(r.yaw); r.set = true; } r.box = s; if (r.st !== 'in') places(r, s.points); });
    });
  }
  // is this stretch of a wall a room's own front? Then the street puts no awning, sign or stall there (js/city/)
  // def.lift: its floor is so many metres over the street (a platform over its track) · def.lazy: fn: it is fetched when that says so, or when somebody is put down in it, not whenever you pass
  // def.sun: false: none of the street's sun falls in by its front (a hall whose daylight is all in its light map)
  // def.low: how high the view may stay in this room (m over the floor) while somebody drives in it, or a camera's place in it does. 0: no limit
  X.low = function (p, c) { for (var i = 0; i < X.list.length; i++) { var r = X.list[i], q; if (!r.def.low || r.st !== 'in' || Math.abs(p.x - r.x) + Math.abs(p.z - r.z) > 40) continue; q = r.loc(c.x, c.z); if (r.bbox && q.z > -0.6 && q.z < r.bbox.max.z && q.x > r.bbox.min.x && q.x < r.bbox.max.x) return r.fl + r.def.low; } return 0; };
  X.front = function (x, z, d) { return X.list.some(function (r) { if (r.st === 'none') return false; var L = r.box ? r.box.fronts : r.def.w && [{ x: 0, z: 0, yaw: 0, w: r.def.w }]; if (!L || Math.abs(x - r.x) + Math.abs(z - r.z) > 80) return false; var q = r.loc(x, z); return L.some(function (f) { var c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = q.x - f.x, dz = q.z - f.z; return Math.abs(dx * c - dz * s) < f.w / 2 && Math.abs(dx * s + dz * c) < (d || 1.5); }); }); };
  // ms a frame for bringing rooms in: more as you come up to the door, and all of it if you are already where the floor should be (one long frame beats an empty shell)
  function hurry(f) { var k = 1.5; X.list.forEach(function (r) { if (r.st !== 'coming' || !r.box) return; var q = r.loc(f.x, f.z), b = r.box; if (q.x > b.lo[0] && q.x < b.hi[0] && q.z > -1 && q.z < b.hi[2]) k = 400; else if (r.d < 45 && k < 3) k = 3; }); return k; }
  // may somebody be put down here? Not in a room that is still coming, nor in the street before one (RP.Game.go waits for this, with the picture dark)
  X.settled = function (x, z) { return X.list.every(function (r) { if (!r.set || !r.box || r.st === 'in' || r.st === 'broken' || r.st === 'none') return true; var q = r.loc(x, z), b = r.box; if (r.def.lazy && !r.asked2) { if (r.st === 'coming' || q.x < b.lo[0] || q.x > b.hi[0] || q.z < b.lo[2] || q.z > b.hi[2]) return true; r.asked2 = true; } var w = q.z < 0 && !r.noWall ? 25 : 2; return q.x < b.lo[0] - w || q.x > b.hi[0] + w || q.z < -30 || q.z > b.hi[2] + 2; }); };
  X.spot = function (name) { if (AS[name]) name = AS[name]; var i = String(name).indexOf('.'), r = i > 0 && X.all[name.slice(0, i)]; return r && r.points[name.slice(i + 1)] || null; };
  X.at = function (x, y, z) { return X.of(x, z, y); };   // the room this spot is in, or null
  X.ready = function (id) { return !!X.all[id] && X.all[id].st === 'in'; };
  X.busy = function () { return X.list.some(function (r) { return r.st === 'coming'; }) || jobs.length > 0; };

  // in a room with no window or door on the street (noWall, and not view: true, a flat high up that looks out over the roofs) the whole city is put away while the eye is in it: nobody can see it, and it is most of what is drawn
  var OUT = /^(city|landmarks|beyond|screens|transit|cars|cars glass|cars shade|under shade|shop signs|iron glass|grass|yard-.*|river|streets-.*)$/, away = null;   // (the crowd stays: a band, an audience, people on a platform are part of it)
  // from a flat with a view the backs of the city's walls aren't drawn, or its own house front would stand before the windows (only what the card leaves out changes: nothing is compiled again)
  // (view: 'city': behind a landmark's own face; the landmarks are put away, the streets stay)
  var open_ = false, OWN = /^landmarks/, SMALL = /^(crowd|cars glass|cars shade|under shade|shop signs|iron glass|grass|yard-.*|streets-.*)$/;   // (SMALL: what nobody makes out from nine floors up)
  function outlook(on) { if (on === open_) return; open_ = on; [RP.Facade.mat, RP.Facade.first].forEach(function (m) { if (m) m.side = on ? T.FrontSide : T.DoubleSide; }); }
  function under() {
    var c = RP.R.camera.position, r = null, i; for (i = 0; i < X.list.length; i++) if (X.list[i].noWall && !X.list[i].def.view && X.list[i].st === 'in' && X.list[i].has(c.x, c.z, c.y)) r = X.list[i];
    var up = !r && X.list.find(function (q) { return q.def.view && q.st === 'in' && q.has(c.x, c.z, c.y); }), W = !up ? OUT : up.def.view === 'city' ? OWN : SMALL; if (up) r = up; outlook(!!up);
    if (!r) { if (away) { away.forEach(function (o) { o.visible = true; }); away = null; } return; }
    away = away || []; RP.R.scene.children.forEach(function (o) { if (o.visible && W.test(o.name || o.material && o.material.name || '')) { o.visible = false; if (away.indexOf(o) < 0) away.push(o); } });
  }
  X.under = function () { return !!away; };
  var tick = 0;
  RP.sys.add('rooms', {
    order: 70,
    // (where the rooms' fronts are has to be known before the first tile puts tables and boards out on the pavement)
    load: function () { return known().catch(function (e) { console.warn(e.message); }); },
    init: function () { X.list.forEach(function (r) { var o = r.def.landmark && RP.Landmarks && RP.Landmarks.by[r.def.landmark]; if (o) o.opens = true; });   // (such a building keeps its numbers in the page: fold)
      lightInit(); RP.City.on('drop', function (t) { X.list.forEach(function (r) { if (r.walls.some(function (w) { return w.t === t; })) { r.walls.forEach(function (w) { if (w.t === t) w.cut = null; else mendBox1(w); }); r.walls = []; go(r); } }); }); RP.City.on('far', function (t) { X.list.forEach(function (r) { r.walls.forEach(function (w) { if (w.t === t) w.cut = null; }); }); }); RP.City.on('near', function (t) { X.list.forEach(function (r) { if (r.st === 'in') cutBox(r); }); }); },
    // (a new start takes every prompt away, but the rooms round you stay: theirs come back)
    clear: function () { X.here = null; X.list.forEach(function (r) { r.uses = []; if (r.st === 'in') for (var k in RP.Use.all) if (k.indexOf('room.' + r.id + '.') === 0 || k.indexOf(r.id + '.') === 0) r.uses.push(RP.Use.all[k]); }); },
    start: function () { X.list.forEach(function (r) { if (r.st === 'in') (r.uses || []).forEach(function (u) { if (!RP.Use.all[u.id]) RP.Use.add(u); }); r.uses = []; }); },
    step: function (dt) {
      for (var i = 0; i < X.list.length; i++) { var r = X.list[i]; if (r.st !== 'in') continue; for (var j = 0; j < r.partL.length; j++) r.partL[j].step(dt); if (r.def.step) r.def.step(r, dt); }
      var p = RP.G.player; if (p) { var h = X.of(p.pos.x, p.pos.z, p.pos.y); if (h !== X.here) { X.here = h; p.room = h ? h.id : null; RP.emit('room', p.room); } }
    },
    frame: function (dt, sdt, on) {
      var f = RP.G.focus, i, r, best = null, bd = 60; if (!f) return;
      if (--tick < 0) {
        tick = 12; for (i = 0; i < X.list.length; i++) { r = X.list[i]; if (!r.set) { if (!r.asked) { r.asked = 1; pack(r.pack).then(function (r, p) { r.x = p.head.at[0]; r.z = p.head.at[1]; r.yaw = p.head.at[2]; r.c = Math.cos(r.yaw); r.s = Math.sin(r.yaw); r.set = true; cache[r.pack].n--; }.bind(null, r), function (r) { r.asked = 0; }.bind(null, r)); } continue; } r.d = Math.hypot(f.x - r.x, f.z - r.z); var t = RP.City.at(r.x, r.z); if (t && !t.walls) t = (RP.City.building(r.x + r.s * 4, r.z + r.c * 4) || {}).t || t; if (r.st === 'in') houses(r);   // (its street may lie in a tile without a house)
        if (r.st === 'far' && r.d < NEAR && t && t.walls && r.def.corner && t.own && !RP.City.building(r.x + r.s * 2, r.z + r.c * 2)) r.st = 'none';   // (a hand-made house stands there now: it has a front of its own)
        else if (r.st === 'far' && r.d < NEAR && t && t.walls && (!r.def.lazy || r.asked2 || r.def.lazy())) come(r); else if (r.st === 'in' && r.d < FAR) openWall(r); else if ((r.st === 'in' || r.st === 'coming' || r.st === 'broken') && r.d > FAR) { r.asked2 = false; go(r); } }
      }
      if (jobs.length) work(RP.G.loading || X.now ? 400 : hurry(f)); daylight(E.uRmD.value);
      for (i = 0; i < X.list.length; i++) {
        r = X.list[i]; if (r.st !== 'in') continue; r.d = Math.hypot(f.x - r.x, f.z - r.z); if (r.d < bd && Math.abs((f.y || 0) - r.fl) < 12) { bd = r.d; best = r; }   // (not the lobby's, 94 floors up)
        if (r.la !== r.ta || r.lb !== r.tb) { var k = (r.lv || 1e9) * dt; r.la = M.clamp(r.ta, r.la - k, r.la + k); r.lb = M.clamp(r.tb, r.lb - k, r.lb + k); }
        if (R.qname === 'low') far(r); else coarser(r); mixLight(r); var vl = r.gm.uniforms.uVeil, vt = X.here === r ? 0.12 : 1; if (vl.value !== vt) vl.value = Math.abs(vl.value - vt) < 0.01 ? vt : M.damp(vl.value, vt, 5, dt); var sh = r.d < 32; if (r.sh !== sh) { r.sh = sh; r.meshes.forEach(function (m) { m.castShadow = sh && m.casts !== false && (m.kind === 'S' || m.kind === 'V'); }); } if (r.def.frame) r.def.frame(r, dt);
        if (r.def.lamps && RP.Night.k > 0.02) r.def.lamps.forEach(function (q) { var a = r.at(q[0], 0, q[2]), v = q[4]; RP.Night.spot(a.x, r.fl + q[1], a.z, q[3], v, v * 0.76, v * 0.5); });   // def.lamps: what the lamps over its sign throw on the wall and the pavement: x, y, z, how far, how much
      }
      if (best) { E.uRmL.value.set(best.la * X.K.lamp, best.lb * X.K.lamp, 1); } useVol(best); under();
    }
  });
})();
