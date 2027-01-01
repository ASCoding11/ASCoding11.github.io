/*
 * Characters (SR.Chars): the people of Stormrig, moved by the motion library (SR.Anim). Made from Agent 00X's character
 * code (blacktie/js/chars.js), which has the long version of how a pose is built; the short one:
 *
 *   1 legs and hips: loops of real walking and running, blended by speed and direction, all on one phase
 *   2 standing still: an idle and small habits      3 whole-body clips, then the upper body, then moves (blows, jumps)
 *   4 LAYERS (a.layers): held or authored poses over all that, for flying and for the suits (poses.js bakes them)
 *   5 the body's tilt in the air (a.tilt), lean, flinch, the aim over spine, neck and head
 *   6 feet planted on the ground by IK   7 the hands: a weapon, or whatever a.handAt asks for   8 fingers
 *
 * Actor (1 unit = 1 m, feet at the origin, facing +Z, +X is the character's left):
 *   a.root  a.drive({speed, dir, strafe, ready, stealth, sprint, turnRate, accel})  a.setIdle(name|null, fade)
 *   a.setUpper('holdRifle'|'sprintRifle'|'aimIdle'|null)  a.playUpper('fire')  a.playFull(clip, {speed, fade, hold, loop})
 *   a.move(name, {speed, side, w})  a.setAim(pitch, yaw)  a.hold(weapon|null)  a.flinch(dx, dz, k) (the way he is pushed)  a.die({...})
 *   a.layer(name) -> { w, to, rate, pose, mask }          a.tilt (Quaternion about the hips)   a.after(dt) last words
 *   a.handAt = { l: {p, w, pole, q}, r: {...} }           world points the hands reach for
 *   a.update(dt)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, A = SR.Anim, D = Math.PI / 180;
  var C = SR.Chars = { info: { loaded: false, errors: [], bytes: 0 }, lod: [12, 30], live: [] }; SR.on('levelClear', function () { C.live.length = 0; });   // live: everybody there is
  var ASSETS = 'assets/people/', VERSION = SR.ASSET_V, ANIM_VERSION = '3';
  var TEMPLATES = {};

  // ------------------------------------------------------------------ who is who (made by tools/people, one file each)
  var BODIES = {
    kit: {}, kitsuit: {}, morwenna: { fem: true }, vane: { fem: true }, tamsin: { fem: true }, denzil: {}, jago: {},
    hand: { foe: true }, lampman: { foe: true }, stoker: { foe: true }, foreman: { foe: true }
  };
  var KINDS = {}; Object.keys(BODIES).forEach(function (k) { KINDS[k] = [k]; });

  // ------------------------------------------------------------------ loading
  function addScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src)); }; document.head.appendChild(s); });
  }
  function loadGLB(name, prog) {
    return new Promise(function (res, rej) {
      var l = new T.GLTFLoader(); if (window.MeshoptDecoder) l.setMeshoptDecoder(window.MeshoptDecoder);
      l.load(ASSETS + name + '.glb?v=' + VERSION, res, function (e) { prog(name, e.loaded, e.total); }, rej);
    });
  }
  // phones take the pictures at half size: a quarter of the memory, and nobody can tell on a screen that small
  function halve(tex) {
    var im = tex && tex.image; if (!im || !window.createImageBitmap || !im.width) return Promise.resolve();
    return createImageBitmap(im, { resizeWidth: im.width >> 1, resizeHeight: im.height >> 1, resizeQuality: 'medium', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      .then(function (b) { if (im.close) im.close(); tex.image = b; tex.needsUpdate = true; }).catch(function () {});
  }
  // C.load(names, progress): the motion library and these people; anyone already here is not fetched again
  var libs = null, waits = {};
  var dec = null; C.decoder = function () { return dec || (dec = (window.MeshoptDecoder ? Promise.resolve() : addScript('assets/lib/meshopt_decoder.js')).then(function () { return window.MeshoptDecoder && MeshoptDecoder.ready; })); };
  C.load = function (names, onProgress) {
    var seen = {}, totals = {}, jobs;
    function prog(n, a, b) { seen[n] = a; if (b) totals[n] = b; var x = 0, y = 0; for (var k in totals) { x += Math.min(seen[k] || 0, totals[k]); y += totals[k]; } if (onProgress) onProgress(y ? x / y : 1); }
    if (!libs) { totals.anim = 8.4e5; libs = C.decoder()
      .then(function () { return A.load('assets/anim/', ANIM_VERSION, function (a, b) { prog('anim', a, b); }); }).then(setupLib); }
    names = (names || []).filter(function (n) { return BODIES[n]; }); names.forEach(function (n) { if (!TEMPLATES[n]) totals[n] = 2.6e5; });
    jobs = libs.then(function () { return Promise.all(names.map(function (n) { return waits[n] || (waits[n] = loadGLB(n, prog).then(function (g) { return template(n, g); })); })); });
    return jobs.then(function () { C.info.loaded = true; if (SR.Poses && !SR.Poses.ready && TEMPLATES.kitsuit) SR.Poses.bake(TEMPLATES.kitsuit); return C; });
  };
  C.template = function (n) { return TEMPLATES[n]; };
  SR.R.later.push(function (L, add) { ['kitsuit'].concat(L.people || []).forEach(function (n) { if (TEMPLATES[n]) add(TEMPLATES[n]); }); });

  // the library was baked on a skeleton whose hips stand 0.896 m up; every body scales its hip motion by its own
  var REF_PELVIS = 0.8961;
  function template(name, g) {
    var root = g.scene, u = root.userData, low = SR.R.q && SR.R.q.small, jobs = [], done = [];
    root.traverse(function (o) {
      if (o.name === 'Armature') { u.h = o.userData.h; u.eyes = o.userData.eyes; u.blink = o.userData.blink; }
      if (o.isBone && o.name === 'pelvis') u.sc = o.position.z / REF_PELVIS;
      if (!o.isMesh) return;
      var hair = o.name === 'Hair', L = /^LOD(\d)/.exec(o.name);
      o.castShadow = !hair; o.receiveShadow = true;
      o.userData.lods = o.name === 'Feet' ? [0, 0, 0] : hair ? [1, 1, 0] : L ? [0, +(L[1] === '1'), +(L[1] === '2')] : [1, 0, 0];
      // three.js culls a skinned mesh by a sphere of its own, measured once from the first pose it is drawn in: a roll
      // then showed a bald head. One sphere that holds any pose does for every mesh.
      o.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.5); o.boundingSphere = o.geometry.boundingSphere.clone();
      var m = o.material; if (done.indexOf(m) >= 0) return; done.push(m);
      if (low) { m.normalMap = null; if (jobs.indexOf(m.map) < 0) jobs.push(m.map); }
      m.map.anisotropy = low ? 2 : 6; m.map.encoding = T.sRGBEncoding; if (m.normalMap) m.normalScale.set(1, 1);
      if (hair) shadeHair(m); else shade(m);
    });
    TEMPLATES[name] = root;
    return Promise.all(jobs.map(halve));
  }

  // How a person is shaded. The mesh carries what each part is made of (`_mat`: skin, gloss, eyeball, cloth that takes a
  // tint). Skin gets a little sheen and a warm edge where the light falls off, so a face does not look like painted
  // plastic; cloth a soft sheen in the sky's colour where it turns away from the eye, so a black suit keeps its shape
  // (lapels, sleeves, the line of the back) instead of being one dark cut-out; shoes, belts and visors their shine.
  // Wet through (a.soak(k), k 0..1: out of the sea) cloth goes dark and shines, skin shines, hair does both (and so does hair painted on the skull: known by its colour, skin is redder); rain alone only puts a shine on things.
  function shade(m) {
    m.metalness = 0; m.roughness = 1; if (!m.userData.tint) m.userData.tint = { value: new T.Color(1, 1, 1) }; m.userData.soak = { value: 0 }; m.userData.edge = { value: new T.Vector4(0, 0, 1, 0) }; m.userData.edgeC = { value: new T.Color(0, 0, 0) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = SR.R.rimU; sh.uniforms.uFar = SR.R.farU; sh.uniforms.uFoe = SR.R.foeU; sh.uniforms.uTint = m.userData.tint; sh.uniforms.uSoak = m.userData.soak; sh.uniforms.uEdge = m.userData.edge; sh.uniforms.uEdgeC = m.userData.edgeC; sh.uniforms.uRainK = SR.R.rainU; SR.R.light(sh); SR.R.lens(sh, .75, 1.2); sh.fragmentShader = sh.fragmentShader.replace('float ld = length( vViewPosition )', 'float ld = length( vViewPosition ) + ( uEdge.w > 0.0 ? 0.2 : 0.0 )');
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = 'uniform vec3 uRim; uniform vec3 uTint; uniform float uFar; uniform vec4 uFoe; uniform vec4 uEdge; uniform vec3 uEdgeC; uniform float uSoak; uniform float uRainK; varying vec4 vMat;\n' + SR.R.keep('vMat', 1) + sh.fragmentShader
        // a lamp behind somebody edges them in its light (the mine's lamps are baked: this is their share of it)
        .replace(' RE_Direct( vll,', ' if ( uEdge.w <= 0.0 ) { float en = saturate( dot( normal, geometryViewDir ) ); reflectedLight.indirectSpecular += min( vlc, vec3( 1.6 ) ) * vlk * pow( 1.0 - en, 3.0 ) * smoothstep( 0.0, 0.25, en ) * saturate( dot( normal, vll.direction ) * 1.5 ) * ( 0.25 + 0.75 * saturate( - dot( geometryViewDir, vll.direction ) * 1.4 ) ) * ( 1.0 - vMat.z ) * 0.8; }\n RE_Direct( vll,')
        .replace('#include <map_fragment>', '#include <map_fragment>\n float inMouth = clamp(2.0 - abs(vMat.z * 4.0 - 2.0), 0.0, 1.0), eyeK = vMat.z * (1.0 - inMouth);\n diffuseColor.rgb *= mix(vec3(1.0), uTint, vMat.w) * (1.0 - 0.13 * vMat.x);\n float dry = max(inMouth, eyeK), soakK = uSoak * (1.0 - dry), wetK = max(soakK, uRainK * 0.42 * (1.0 - dry)); float hairK = smoothstep(1.80, 1.50, diffuseColor.r / max(diffuseColor.g, 0.001)); diffuseColor.rgb *= 1.0 - soakK * mix(mix(mix(0.25, 0.88, hairK), 0.62, vMat.w), mix(0.10, 0.88, hairK), vMat.x);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(0.95, 0.35, vMat.y * (1.0 - vMat.x)), 0.58, vMat.x); roughnessFactor = mix(mix(roughnessFactor, mix(0.50 - 0.12 * soakK, 0.37 - 0.07 * soakK, vMat.x) + 0.10 * diffuseColor.g, wetK), 0.1, eyeK);')
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), cloth = (1.0 - vMat.x) * (1.0 - eyeK);',
          '  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 0.95, 0.9), (1.0 - nv) * 0.6 * vMat.x);',
          '  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.03, 0.98, 0.97), vMat.x);',
          '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
          // (it fades out again at the very edge: at full strength there it drew a one-pixel pale outline round an arm
          // in front of the chest)
          '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * cloth * 0.55;',
          // at night, dark clothes on dark stone: further off the sky catches their edges (a pale coat of light all over turned them into glass). And whoever the crosshair is on has an orange one
          '  reflectedLight.indirectDiffuse += vec3(0.24, 0.29, 0.36) * uFar * smoothstep(5.0, 24.0, length(vViewPosition)) * (0.07 + 0.42 * pow(1.0 - nv, 2.0)) * skyK;',
          '  reflectedLight.indirectSpecular += vec3(1.5, 0.5, 0.08) * pow(1.0 - nv, 2.2) * uFoe.w * (1.0 - smoothstep(1.0, 1.35, distance(-vViewPosition, uFoe.xyz)));',
          // whoever is being played keeps an outline in the dark: a thin edge in the colour of the nearest light on that side, a cold one on the other (a.edge)
          '  if (uEdge.w > 0.0) { float ed = dot(inverseTransformDirection(normal, viewMatrix), uEdge.xyz), eg = pow(1.0 - nv, 4.5) * smoothstep(0.0, 0.22, nv) * uEdge.w * cloth; reflectedLight.indirectSpecular += (uEdgeC * smoothstep(0.0, 0.8, ed) + vec3(0.14, 0.20, 0.28) * smoothstep(0.0, 0.8, -ed)) * eg; }',
          // no sky is seen, or mirrored, from inside a mouth
          '  reflectedLight.indirectSpecular *= 1.0 - inMouth; reflectedLight.directSpecular *= 1.0 - 0.7 * inMouth; reflectedLight.indirectDiffuse *= 1.0 - 0.35 * inMouth; }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(0.25, 1.0, max(max(vMat.x, eyeK), max(vMat.y, wetK * 0.35)));');
    };
    m.customProgramCacheKey = function () { return 'sr-person'; };
  }
  // Hair is a few layers of cut-out cards. They are lit as one round head of hair: the mesh carries normals pointing out
  // of the skull, which must not flip on a card seen from behind. And they cast no shadow, because at a shadow map's
  // resolution each card drew a hard black patch on the next one and on the forehead (the head under them still does).
  function shadeHair(m) {
    m.alphaTest = 0.36; m.roughness = 0.7; m.envMapIntensity = 0.3; m.alphaToCoverage = !!(SR.R.q && SR.R.q.msaa); m.userData.soak = { value: 0 };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uSoak = m.userData.soak; SR.R.light(sh); SR.R.lens(sh, .66, 1.1); sh.fragmentShader = 'uniform float uSoak;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), vec3(0.17, 0.14, 0.125), uSoak);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.42, uSoak);').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35 + 0.25 * uSoak; material.specularF90 = 0.12 + 0.16 * uSoak;');   // (a flat card's glancing sheen is what turned dark hair grey)
    };
    m.customProgramCacheKey = function () { return 'sr-hair'; };
  }
  // ------------------------------------------------------------------ bone helpers
  var _q = new T.Quaternion(), _v = new T.Vector3(), _v2 = new T.Vector3(), _m = new T.Matrix4(), _qI = new T.Quaternion();
  var UP = new T.Vector3(0, 1, 0);
  function worldQuat(o, out) { return o.getWorldQuaternion(out); }
  function worldPos(o, out) { return o.getWorldPosition(out); }
  // rotate a bone by a world-space rotation q (keeps its parent)
  // (own scratch quaternions: callers pass the shared _q as q, which must not be overwritten here)
  var _rw1 = new T.Quaternion(), _rw2 = new T.Quaternion();
  function rotWorld(b, q) {
    var pq = worldQuat(b.parent, _rw2), bw = _rw1.copy(pq).multiply(b.quaternion);
    bw.premultiply(q);
    b.quaternion.copy(pq.invert().multiply(bw));
    b.updateMatrixWorld(true);
  }
  C.rotWorld = rotWorld;
  // give a bone a world rotation
  function setWorldQ(b, q) { worldQuat(b.parent, _rw2); b.quaternion.copy(_rw2.invert().multiply(q)); b.updateMatrixWorld(true); }
  // two-bone IK: put the end of a-b-c on target (world), pole hint (world dir) keeps the elbow/knee plane
  var _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _t = new T.Vector3();
  function twoBone(A, Bn, Cn, target, w, pole) {
    if (w <= 0) return;
    worldPos(A, _a); worldPos(Bn, _b); worldPos(Cn, _c);
    var la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
    _t.copy(target);
    var d = M.clamp(_t.distanceTo(_a), Math.abs(la - lb) + 1e-3, la + lb - 1e-3);
    // current and wanted angle at the middle joint
    var cur = Math.acos(M.clamp(_v.subVectors(_a, _b).normalize().dot(_v2.subVectors(_c, _b).normalize()), -1, 1));
    var want = Math.acos(M.clamp((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1));
    var axis = new T.Vector3().crossVectors(_v.subVectors(_b, _a), _v2.subVectors(_c, _b));
    if (axis.lengthSq() < 1e-8) axis.copy(pole || new T.Vector3(1, 0, 0)); axis.normalize();
    rotWorld(Bn, _q.setFromAxisAngle(axis, (cur - want) * w));
    // swing the root so the end points at the target
    worldPos(Cn, _c); worldPos(A, _a);
    var from = _v.subVectors(_c, _a).normalize(), to = _v2.subVectors(_t, _a).normalize();
    var q = new T.Quaternion().setFromUnitVectors(from, to);
    if (w < 1) q.slerp(new T.Quaternion(), 1 - w);
    rotWorld(A, q);
  }
  C.twoBone = twoBone;
  // Two-bone IK with a pole: the elbow (knee) is placed in the plane through the root, the target and the pole point,
  // then the upper and lower bones are swung onto it (their twist is kept from the animation).
  var _ia = new T.Vector3(), _ib = new T.Vector3(), _ic = new T.Vector3(), _it = new T.Vector3(), _ie = new T.Vector3(), _iu = new T.Vector3(), _iv = new T.Vector3(), _iq = new T.Quaternion(), _iq0 = new T.Quaternion(), _iq1 = new T.Quaternion();
  function ikPole(A, Bn, Cn, target, pole, w) {
    if (w <= 0) return;
    _iq0.copy(A.quaternion); _iq1.copy(Bn.quaternion);
    worldPos(A, _ia); worldPos(Bn, _ib); worldPos(Cn, _ic);
    var la = _ia.distanceTo(_ib), lb = _ib.distanceTo(_ic);
    _it.subVectors(target, _ia); var d = _it.length(); if (d < 1e-4) return;
    d = Math.min(d, (la + lb) * 0.999); _it.normalize();
    var x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
    _iu.subVectors(pole, _ia); _iu.addScaledVector(_it, -_iu.dot(_it));
    if (_iu.lengthSq() < 1e-8) _iu.set(0, -1, 0); _iu.normalize();
    _ie.copy(_ia).addScaledVector(_it, x).addScaledVector(_iu, h);        // wanted elbow
    // swing the upper bone so its end lands on the elbow
    _iv.subVectors(_ib, _ia).normalize(); _iu.subVectors(_ie, _ia).normalize();
    rotWorld(A, _iq.setFromUnitVectors(_iv, _iu));
    // swing the lower bone so the hand lands on the target
    worldPos(Bn, _ib); worldPos(Cn, _ic);
    _iv.subVectors(_ic, _ib).normalize(); _iu.subVectors(_ia.copy(_it).multiplyScalar(d).add(worldPos(A, _ie)), _ib).normalize();
    rotWorld(Bn, _iq.setFromUnitVectors(_iv, _iu));
    if (w < 1) { A.quaternion.copy(_iq0.slerp(A.quaternion, w)); Bn.quaternion.copy(_iq1.slerp(Bn.quaternion, w)); A.updateMatrixWorld(true); }
  }
  C.ikPole = ikPole;
  // Turn a hand to a world rotation after its arm's IK. A forearm turns about its own length between the elbow and the
  // wrist (the two bones of the forearm cross over), so part k of whatever twist that takes about the forearm goes
  // into the forearm and the rest into the wrist; putting it all in the hand bone twisted the skin of the wrist
  // like a sweet wrapper. Rotating the forearm about its own axis leaves the wrist where the IK put it.
  // m: { f, dt } remembers the forearm's part from picture to picture: past half a turn it would spin over in one
  var _tw1 = new T.Quaternion(), _tw2 = new T.Quaternion(), _tw3 = new T.Quaternion(), _twA = new T.Vector3(), _twB = new T.Vector3();
  function setHandWorld(lo, h, want, w, k, m) {
    if (w <= 0.001) return;
    worldQuat(h, _tw1); _tw2.copy(want).multiply(_tw1.invert());
    if (w < 1) _tw2.slerp(_qI, 1 - w);
    if (k > 0 && lo) {
      worldPos(lo, _twA); worldPos(h, _twB); _twB.sub(_twA).normalize();
      if (_tw2.w < 0) _tw2.set(-_tw2.x, -_tw2.y, -_tw2.z, -_tw2.w);
      var d = _tw2.x * _twB.x + _tw2.y * _twB.y + _tw2.z * _twB.z;
      _tw3.set(_twB.x * d, _twB.y * d, _twB.z * d, _tw2.w).normalize();
      if (m) { var f = 2 * Math.atan2(d, _tw2.w) * k; m.f = m.f == null ? f : M.approach(m.f, f, 13, m.dt); _tw3.setFromAxisAngle(_twB, m.f); } else _tw3.slerp(_qI, 1 - k);
      rotWorld(lo, _tw3);
      worldQuat(h, _tw1); _tw2.copy(want).multiply(_tw1.invert());
      if (w < 1) _tw2.slerp(_qI, 1 - w);
    }
    rotWorld(h, _tw2);
  }
  // a gun's world rotation from where its barrel points and roughly which way is up (gun frame: +X its left, +Y up,
  // +Z the barrel)
  var _gx = new T.Vector3(), _gy = new T.Vector3(), _gz = new T.Vector3(), _gm = new T.Matrix4();
  function gunQ(out, fwd, up) {
    _gz.copy(fwd).normalize(); _gx.crossVectors(up, _gz);
    if (_gx.lengthSq() < 1e-6) _gx.set(1, 0, 0); _gx.normalize(); _gy.crossVectors(_gz, _gx);
    return out.setFromRotationMatrix(_gm.makeBasis(_gx, _gy, _gz));
  }

  // ------------------------------------------------------------------ the motion library, set up once loaded
  var NB = 0, MASK = {}, REF = {}, PEL = 0, SP1 = 0;
  var ARMRE = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/;
  function setupLib() {
    NB = A.NB;
    MASK.upper = A.mask(function (n) { return /^(spine_0[123]|neck_01|Head)$/.test(n) || ARMRE.test(n) ? 1 : 0; });
    MASK.lower = A.mask(function (n) { return MASK.upper[A.idx[n]] ? 0 : 1; });
    MASK.arms = A.mask(function (n) { return ARMRE.test(n) ? 1 : 0; });
    PEL = A.idx.pelvis * 4; SP1 = A.idx.spine_01 * 4;
    // the hips' forward in the pelvis joint's own frame (from the standing idle, which faces straight ahead)
    var c0 = A.clips.idle.q, q0 = [-c0[PEL], -c0[PEL + 1], -c0[PEL + 2], c0[PEL + 3]], v = [0, -1, 0];
    var ix = q0[3] * v[0] + q0[1] * v[2] - q0[2] * v[1], iy = q0[3] * v[1] + q0[2] * v[0] - q0[0] * v[2], iz = q0[3] * v[2] + q0[0] * v[1] - q0[1] * v[0], iw = -q0[0] * v[0] - q0[1] * v[1] - q0[2] * v[2];
    AXP = [ix * q0[3] + iw * -q0[0] + iy * -q0[2] - iz * -q0[1], iy * q0[3] + iw * -q0[1] + iz * -q0[0] - ix * -q0[2], iz * q0[3] + iw * -q0[2] + ix * -q0[1] - iy * -q0[0]];
    // the stances' reference poses (each a single held pose in the library)
    ['rifleAim', 'pistolAim', 'guard'].forEach(function (n) { if (A.clips[n]) REF[n] = A.sample(A.clips[n], 0.05, A.pose()); });
    C.clips = Object.keys(A.clips);
  }

  // Upper-body layers are blended in the character's frame, not the hips' (Unreal calls it mesh-space rotation blend):
  // the clip's chest keeps the facing and lean it had in the capture whatever the hips under it are doing. Blended on
  // the spine's own rotations instead, a jab captured over hips leaning into the punch came out pointing at the sky
  // over upright hips. S's lowest spine joint is rewritten so that under P's hips the chest sits as it does under S's.
  // The clip's turn of the hips is left out (the capture's facing is not the game's: the boxer turned 55 degrees toward
  // an opponent off to one side while punching), so the chest keeps its twist and lean over the hips, as captured.
  var AXP = [0, -1, 0];
  function poseHeading(P) {
    var q = P.q, i = PEL, x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], v = AXP;
    var ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    var rx = ix * w + iw * -x + iy * -z - iz * -y, ry = iy * w + iw * -y + iz * -x - ix * -z;
    return Math.atan2(rx, -ry);
  }
  function meshSpace(P, S, yaw) {
    var a = P.q, s = S.q, i = PEL, j = SP1, h = (poseHeading(P) - poseHeading(S) + (yaw || 0)) / 2, yz = Math.sin(h), yw = Math.cos(h);
    var qx = yw * s[i] - yz * s[i + 1], qy = yw * s[i + 1] + yz * s[i], qz = yw * s[i + 2] + yz * s[i + 3], qw = yw * s[i + 3] - yz * s[i + 2];
    var px = -a[i], py = -a[i + 1], pz = -a[i + 2], pw = a[i + 3];
    var mx = pw * qx + px * qw + py * qz - pz * qy, my = pw * qy - px * qz + py * qw + pz * qx, mz = pw * qz + px * qy - py * qx + pz * qw, mw = pw * qw - px * qx - py * qy - pz * qz;
    var rx = s[j], ry = s[j + 1], rz = s[j + 2], rw = s[j + 3];
    s[j] = mw * rx + mx * rw + my * rz - mz * ry; s[j + 1] = mw * ry - mx * rz + my * rw + mz * rx; s[j + 2] = mw * rz + mx * ry - my * rx + mz * rw; s[j + 3] = mw * rw - mx * rx - my * ry - mz * rz;
    return S;
  }
  function mixUpper(P, S, w, tmp, yaw) { if (w > 0.001) A.mix(P, meshSpace(P, tmp ? A.copy(tmp, S) : S, yaw), w, MASK.upper); }

  // ------------------------------------------------------------------ locomotion sets
  // Three sets of legs: at ease (0), weapon up or fists up (1: knees bent, the body quiet over them) and crouched (2);
  // per direction, the clips in order of speed. Women at ease have a walk and a run of their own.
  var GAIT = [
    { F: ['walk', 'aimRun', 'jog', 'sprint'], B: ['walkB'], L: ['aimL', 'aimLr'], R: ['aimR', 'aimRr'] },
    { F: ['aimF', 'aimRun', 'jog', 'sprint'], B: ['aimB', 'aimBr'], L: ['aimL', 'aimLr'], R: ['aimR', 'aimRr'] },
    { F: ['crouchF', 'crouchRun'], B: ['crouchB'], L: ['crouchL'], R: ['crouchR'] }
  ];
  var GAIT_F = { F: ['walkF', 'runF', 'sprint'], B: GAIT[0].B, L: GAIT[0].L, R: GAIT[0].R };
  // Some have a way of walking of their own (tools/moves: MotionKit's captures on this skeleton): at ease, then with a weapon up. The big
  // ones roll from foot to foot and run low and wide; Vane walks as if the quay were hers; and every second Wrecker of a kind strolls and
  // runs upright where the others march and lean, so five of them coming together are five people and not one man five times.
  var WAYS = {
    heavy: [['walkHeavy', 'runHeavy'], ['aimF', 'runHeavy']], easy: [['walkCool', 'aimRun', 'runUp', 'sprint'], ['aimF', 'aimRun', 'runUp', 'sprint']], sure: [['walkSure', 'runF', 'sprint']]
  }, WAY = { stoker: ['heavy'], foreman: ['easy'], hand: [null, 'easy'], lampman: ['easy', null], vane: ['sure'] }, turnOf = {};
  function gaitOf(way, fem) { var w = WAYS[way], g = fem ? [GAIT_F, GAIT[1], GAIT[2]] : GAIT; return w ? g.map(function (s, i) { return w[i] ? { F: w[i], B: s.B, L: s.L, R: s.R } : s; }) : g; }
  // how much faster than captured the feet may go before the steps get longer instead: forward, back and to the sides;
  // and the speed (m/s on the agent) past which sidesteps cannot keep up, standing and crouched
  var RATE = { F: 1.3, B: 1.6, L: 1.5, R: 1.5 }, LAT = [2.6, 2.3];
  // the four directions: centre and half width (degrees, + left)
  var SEC = { F: [0, 50], L: [90, 40], R: [-90, 40], B: [180, 50] }, SECS = ['F', 'L', 'R', 'B'];
  function wrapDeg(a) { a %= 360; if (a > 180) a -= 360; else if (a < -180) a += 360; return a; }
  function inSec(k, a, ext) { return Math.abs(wrapDeg(a - SEC[k][0])) <= SEC[k][1] + ext; }
  // The clips (and weights) that make a speed in one direction. A person walks faster and faster and then breaks into a
  // run; nobody moves half a walk and half a run. So a gait is kept to 1.3 times its own speed, the next one takes over
  // by 0.8 of its own, and the two are mixed only in between.
  function speedBlend(names, s, out) {
    for (var i = names.length - 1; i > 0; i--) {
      var a = A.clips[names[i - 1]], b = A.clips[names[i]], lo = a.speed * 1.3, hi = b.speed * 0.8;
      if (hi < lo + 0.25) { var mid = (lo + hi) / 2; lo = mid - 0.12; hi = mid + 0.12; }
      if (s >= hi) { out.push(b, 1); return; }
      if (s > lo) { var u = M.smooth((s - lo) / (hi - lo)); out.push(a, 1 - u, b, u); return; }
    }
    out.push(A.clips[names[0]], 1);
  }
  // how people stand about: most square and still, the men of STANDS one of these each, in turn (not the lampmen: the lamp goes where the head goes,
  // and in the mine that beam is how anybody can tell what they see); and what each may do
  // now and then while standing with nothing else to do (one-shots that start and end in the plain idle)
  var IDLES = { m: ['idle', 'wait', 'scuff'], f: ['idleF', 'waitF', 'idleF'] };
  var STANDS = { hand: 1, foreman: 1, stoker: 1 };
  var HABITS = { player: ['brush1', 'neck', 'brush2', 'look'], guard: ['look'] };
  // what someone talking, listening or on the phone does (setIdle('chat'))
  var CHAT = { m: ['talk', 'talk2', 'listen', 'phone', 'text'], f: ['talkF', 'talkF2', 'textF'] };

  // ------------------------------------------------------------------ moves
  // dur: length in the move's own time (a.move's speed scales it); hit: the window the combat code lands blows in. A
  // move with a clip plays it time-warped, so that the clip's own moment of contact (its `hit`) comes a frame after the
  // window opens (contactT), when the combat code deals the blow: the wind-up is squeezed or stretched to reach it and
  // the recovery to finish on time. c0/c1: the part of the clip used. mask: 'full' plays over the whole body, 'upper'
  // over the upper body only (the legs keep walking or running), 'strike' over the whole body when standing and the
  // upper body on the move. hand/foot: the striking limb, pulled onto a victim in reach (actor.strikeAt) around the
  // contact. at: when the fist is at its furthest in the clip, where the clip's own mark is late. hips: how much of the clip's own hip turn to keep while the legs walk. keepWeapon: the hands stay on the
  // gun through it. fit: kept above the ground. reach: draw and holster (where the hand goes, see REACH). in/out: fades.
  var MOVES = {
    jab: { dur: 0.42, hit: [0.1, 0.18], clip: 'jab', c0: 0.03, c1: 0.7, mask: 'strike', hand: 'l', fist: true, hips: 0.5, in: 0.05 },
    cross: { dur: 0.5, hit: [0.14, 0.24], clip: 'cross', c0: 0.05, at: 0.27, c1: 0.9, mask: 'strike', hand: 'r', fist: true, hips: 0.5, in: 0.05 },
    hook: { dur: 0.6, hit: [0.2, 0.3], clip: 'hook', c0: 0, at: 0.225, c1: 0.8, mask: 'strike', hand: 'l', fist: true, hips: 0.4 },
    uppercut: { dur: 0.62, hit: [0.22, 0.32], clip: 'uppercut', c0: 0.06, at: 0.405, c1: 0.75, mask: 'strike', hand: 'r', fist: true, hips: 0.4 },
    kick: { dur: 0.72, hit: [0.26, 0.38], clip: 'kick', c0: 0.12, c1: 1.05, mask: 'full', foot: 'r', in: 0.06 },
    runPunch: { dur: 0.55, hit: [0.14, 0.26], push: 1.2, clip: 'hookR', c0: 0, c1: 0.85, mask: 'upper', hand: 'r', fist: true },
    stomp: { dur: 0.7, hit: [0.3, 0.4], proc: 'stomp' },
    gunWhip: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, mask: 'strike', hand: 'r', hips: 0.3 },
    gunButt: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, mask: 'strike', hips: 0.3, butt: true, keepWeapon: true, in: 0.05, out: 0.2 },   // gunWhip with a long gun
    swing: { dur: 0.7, hit: [0.24, 0.36], clip: 'bigSwing', c0: 0.18, c1: 1.0, mask: 'full', hand: 'r', two: true, in: 0.15, out: 0.2 },
    chop: { dur: 0.75, hit: [0.3, 0.4], clip: 'chop', c1: 0.68, mask: 'strike', hand: 'r', two: true, hips: 0.3, in: 0.17, out: 0.2 },
    bigSwing: { dur: 0.95, hit: [0.36, 0.5], clip: 'bigSwing', c0: 0.08, c1: 1.1, mask: 'full', hand: 'r', two: true, in: 0.2, out: 0.25 },
    stab: { dur: 0.48, hit: [0.14, 0.22], clip: 'cross', c0: 0.12, c1: 0.9, mask: 'strike', hand: 'r', hips: 0.4, thrust: true, in: 0.05 },
    _throw: { dur: 1, clip: 'throw', mask: 'strike', hips: 0.4, in: 0.1, out: 0.2 },
    _cast: { dur: 0.6, clip: 'throw', c0: 0.4, c1: 1, mask: 'upper', hips: 0.4, in: 0.1, out: 0.24 },   // the same throw with the arm already back
    dodge: { dur: 0.42, clip: 'dodge', clipL: 'dodgeL', c0: 0.1, c1: 1.1, mask: 'full', keepWeapon: true, fit: true, in: 0.06, out: 0.12 },
    roll: { dur: 0.62, clip: 'roll', c0: 0.05, c1: 1.2, mask: 'full', fit: true, in: 0.05, out: 0.1 },
    jump: { dur: 0.5, hold: true, proc: 'jump', clip: 'leap', keepWeapon: true, in: 0.06 },
    jumpUp: { dur: 0.5, hold: true, proc: 'jump', clip: 'hop', keepWeapon: true, in: 0.06 },
    land: { dur: 0.45, proc: 'land', keepWeapon: true, in: 0 },
    hardLand: { dur: 0.75, clip: 'hardLand', c1: 1.15, mask: 'full', keepWeapon: true, fit: true, in: 0.03 },
    climb: { dur: 0.95, clip: 'climb', mask: 'full', in: 0.08 },
    mantle: { dur: 0.6, clip: 'climb', mask: 'full', in: 0.06 },
    vaultLean: { dur: 1 },
    getUp: { dur: 1.1, proc: 'getUp', in: 0, out: 0.3 },
    drawChest: { dur: 0.45, reach: 'chest', draw: true }, holsterChest: { dur: 0.4, reach: 'chest' },
    drawBack: { dur: 0.55, reach: 'back', draw: true }, holsterBack: { dur: 0.45, reach: 'back' },
    draw: { dur: 0.42, reach: 'hip', draw: true }, holster: { dur: 0.38, reach: 'hip' },
    pickup: { dur: 1.1, clip: 'pickup', c0: 0.15, c1: 1.95, mask: 'pickup', in: 0.12, out: 0.2 },
    dropW: { dur: 0.45, reach: 'drop', bell: true },
    shellLoad: { dur: 0.48 },
    guard: { dur: 1, hold: true, pose: 'guard', fist: true, in: 0.15 },
    stumble: { dur: 0.9, clip: 'stumble', c1: 1.2, mask: 'upper', keepWeapon: true },
    hitBack: { dur: 0.9, clip: 'stumble', c1: 1.2, mask: 'upper', keepWeapon: true, in: 0.3, out: 0.3 },   // (a bolt in the back: chest thrown forward, feet where they are)
    blindFire: { dur: 1, hold: true, proc: 'blind', in: 0.15 },
    swim: { dur: 1.3, loop: true, hold: true, proc: 'swim', in: 0.2 },
    brake: { dur: 0.55, clip: 'brake', c1: 0.7, mask: 'upper', keepWeapon: true }
  };
  C.MOVES = MOVES;
  // where the right hand goes to draw or put away (character frame for a 1.8 m body [x left, y up, z forward]) and
  // which way the weapon points there: the shoulder holster under the left arm, the sling over the right shoulder, the
  // right hip, and out in front to let go of a weapon
  var REACH = {
    chest: { p: [0.12, 1.28, 0.08], d: [0.15, -0.95, 0.25], u: [0, 0, 1] },
    back: { p: [-0.12, 1.55, -0.12], d: [0.35, 0.9, -0.2], u: [0, 0, -1] },
    hip: { p: [-0.2, 0.95, 0.02], d: [0, -1, 0.15], u: [0, 0, 1] },
    drop: { p: [-0.2, 0.95, 0.45], d: [0, -0.6, 0.8], u: [0, 1, 0] }
  };
  // a long gun's bolt worked by the right hand (gun frame, from the grip): up to the handle, back, forward, home
  var BOLT_DUR = 0.7, BOLT = [[0, 0, 0, 0], [0.25, -0.05, 0.05, 0.05], [0.45, -0.05, 0.05, -0.06], [0.62, -0.05, 0.05, 0.05], [0.85, 0, 0, 0]];
  // the get-ups: play speed and the part used (the face-down one ends still bent over)
  var GETUP = { getUpF: { speed: 2.0, end: 2.3 }, getUpB: { speed: 1.25, end: 1.53 } };
  // whole-body clips asked for by another name
  var FULL_ALIAS = {
    sitIdle: function () { return 'drive'; },
    hit: function () { return Math.random() < 0.5 ? 'hitChest' : 'hitHead'; }
  };
  // upper: the upper-body layers (aiming, strikes) still play over it; keep: the hands stay on the gun; wMax: how much
  // of it shows; seat: hips at the height a car seat puts them; over: laid over whatever he is doing (A.over; both jolts begin at the blow and end standing), so that he does not drop his guard
  var FULL_META = { sitIdle: { upper: true, keep: true, seat: true }, hit: { keep: true, wMax: 1.5, over: true }, stagger: { keep: true }, stumble: { keep: true } };

  // Copying a body takes two or three milliseconds, and the Wreckers come five at a time. So a few wait ready (never drawn, never moved), and
  // whenever one is taken another is made some frames later. C.spares({ hand: 5 }) says how many; the kinds a level has nobody of are forgotten
  var spare = {}, want = {}, rest = 0;
  C.spares = function (w) { want = w || {}; for (var n in spare) if (!want[n]) delete spare[n]; for (n in want) while (TEMPLATES[n] && (spare[n] = spare[n] || []).length < want[n]) spare[n].push(T.SkeletonUtils.clone(TEMPLATES[n])); };
  function body(n) { rest = 12; var l = spare[n]; return l && l.length ? l.pop() : T.SkeletonUtils.clone(TEMPLATES[n]); }
  SR.on('drawn', function () { if (--rest > 0) return; for (var n in want) if (spare[n] && spare[n].length < want[n]) { spare[n].push(T.SkeletonUtils.clone(TEMPLATES[n])); rest = 6; return; } rest = 30; });
  SR.R.later.push(function (L) { var w = { hand: 5, lampman: 5, stoker: 2, foreman: 1 }, o = {}; (L.people || []).forEach(function (n) { if (w[n]) o[n] = w[n]; }); C.spares(o); });

  // ------------------------------------------------------------------ the actor
  function Actor(kind, opts) {
    opts = opts || {};
    var list = KINDS[kind] || [kind], name = opts.body || list[Math.floor(Math.random() * list.length)], def = BODIES[name], tpl = TEMPLATES[name];
    this.kind = kind; this.body = name; this.def = def;
    this.root = new T.Group();
    var model = this.model = body(name);
    this.root.add(model);
    var bones = this.bones = {}, meshes = this.meshes = [], mats = {};
    model.traverse(function (o) {
      if (o.isBone) bones[o.name] = o;
      if (!o.isMesh) return;
      meshes.push(o); o.visible = !!o.userData.lods[0];
    });
    C.live.push(this); this.feet = meshes.filter(function (m) { return m.name === 'Feet'; })[0] || null;   // in socks: shown by whoever takes the boots off (SR.Build.statue)
    this.lodLevel = 0;
    this.height = tpl.userData.h; this.hs = this.height / 1.8;
    this.sc = tpl.userData.sc || 1;
    this.jb = A.bones.map(function (n) { return bones[n] || null; });
    this.P = A.pose(); this.T1 = A.pose(); this.T2 = A.pose(); this._was = A.pose(); this._from = A.pose(); this._es = 0; this._esT = 1; A.sample(A.clips.idle, 0, this._was);
    this._seatH = 0.63 * this.hs * 1.04 / this.sc;
    this.st = { speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 };
    var sex = this.sex = def.fem ? 'f' : 'm';
    var ways = WAY[name], nth = turnOf[name] = (turnOf[name] || 0) + 1; this.walkAs(ways ? ways[nth % ways.length] : null);
    this.phase = Math.random(); this._idleN = def.fem ? 'idleF' : STANDS[name] ? IDLES.m[nth % 3] : 'idle'; this._idleT = Math.random() * 15; this._still = 0; this._habitN = 0;
    this._ov = null; this._ovs = []; this._setW = [1, 0, 0];
    this._cw = 0; this._sw = 0; this._rw = 0; this._spw = 0; this._mW = 0; this._sec = 'F'; this._secW = { F: 1, L: 0, R: 0, B: 0 }; this._warp = 0; this._k = 1; this._rate = 1; this._fast = false; this._gl = [];
    this._lean = 0; this._pitchLean = 0; this._breath = Math.random() * 6;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.fulls = []; this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._upperName = null; this._upFade = 0.2;
    this._mode = { shoulder: 0, hip: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1 };
    this._we = { shoulder: 0, hip: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1, reach: 0, butt: 0 };
    this._jx = { x: 0, v: 0 }; this._jz = { x: 0, v: 0 }; this._nx = { x: 0, v: 0 }; this._nz = { x: 0, v: 0 }; this._fl = 0; this._give = { x: 0, v: 0 }; this._pace = 0; this._kickT = 9; this._kickK = 1; this._kick = 0; this._bolt = -1; this._boltSp = 1;
    this.layers = {}; this._ll = []; this.tilt = new T.Quaternion(); this.tiltH = 0.95; this.shift = new T.Vector3(); this.handAt = null; this._rm = { l: {}, r: {} }; this.after = null;
    this.visibleFlag = true; this.rag = null;
    // which way the face looks in the head bone's own frame, from the rest pose (looking along the body's forward)
    if (this.bones.Head) {
      this.root.updateMatrixWorld(true);
      var hq0 = this.bones.Head.getWorldQuaternion(new T.Quaternion()), rq0 = this.root.getWorldQuaternion(new T.Quaternion());
      this._headFwd = new T.Vector3(0, 0, 1).applyQuaternion(rq0).applyQuaternion(hq0.invert()).normalize(); this._headUp = new T.Vector3(0, 1, 0).applyQuaternion(hq0).normalize();
    }
    this.face = SR.Face && SR.Face.has(bones) ? new SR.Face(this) : null;   // (js/face.js)
    this._snap = true; this.update(0); this._snap = false;
    this._lk = null;                    // (made at the origin: the feet take their ground where the actor is put)
    this._fresh = 3;
  }
  var AP = Actor.prototype;
  AP.bone = function (n) { return this.bones[n]; };
  // whose legs these are: 'heavy', 'easy', 'sure', or null for everybody's
  AP.walkAs = function (way) { this._gait = gaitOf(way, this.sex === 'f'); return this; };
  AP.drive = function (st) { for (var k in st) this.st[k] = st[k]; return this; };

  // what the hands do with the weapon (see the header); fade: seconds to change over
  AP.setUpper = function (name, fade) { if (this._upperName === name) return; this._upperName = name; this._upFade = fade == null ? 0.2 : fade; };
  // one-shots over the upper body: a shot's recoil, working a bolt, throwing; returns how long it takes (s)
  AP.playUpper = function (name, o) {
    o = o || {}; var sp = o.speed || 1;
    if (/^fire/.test(name)) { this._kickT = 0; this._kickK = /Pistol/.test(name) ? 1.25 : 1; return 0.2 / sp; }
    if (name === 'boltCycle') { this._bolt = 0; this._boltSp = sp; return BOLT_DUR / sp; }
    if (name === 'throw') { var m = this.move(o.cocked ? '_cast' : '_throw', { stack: true, speed: sp }); return m ? m.dur / sp : 0; }
    return 0;
  };
  AP.playFull = function (name, o) {
    o = o || {};
    var cn = FULL_ALIAS[name] ? FULL_ALIAS[name]() : name, c = A.clips[cn]; if (!c) return 0;
    var fade = o.fade == null ? 0.15 : o.fade, sp = o.speed || 1, meta = FULL_META[name] || {}, wm = (meta.wMax || 1) * (o.w || 1);
    this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / Math.max(0.01, fade); });
    this.fulls.push({ name: name, c: c, t: o.start || 0, speed: sp, w: fade === 0 ? wm : 0, target: wm, rate: wm / Math.max(0.01, fade), hold: !!o.hold, loop: !!o.loop,
      outFade: o.outFade || 0.25, upper: !!meta.upper, keep: !!meta.keep, ph: meta.seat ? this._seatH : null, ref: meta.over ? c.calm || (c.calm = A.sample(c, c.dur, A.pose())) : null });
    this.fullName = name;
    return c.dur / sp;
  };
  // a pose held over the body: { pose: library pose or (T1, layer) => fills T1, w: now, to: wanted, rate: per second, mask,
  // space: 'chest' keeps the chest's own facing (as aiming does) }. Kept in the order they were first asked for.
  AP.layer = function (name, o) {
    var l = this.layers[name]; if (!l) { l = this.layers[name] = { name: name, pose: null, w: 0, to: 0, rate: 6, mask: null, space: null, t: 0 }; this._ll.push(l); }
    if (o) for (var k in o) l[k] = o[k]; return l;
  };
  // the pose is about to be swapped for another (a landing, the next blow): carry the one seen last over into it, for t seconds
  AP.ease = function (t) {
    A.copy(this._from, this._was); this._es = this._esT = t;
  };
  AP.stopFull = function (fade) { this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / (fade || 0.25); }); this.fullName = null; };
  // How this person stands while nothing else moves them: a clip by name ('hide' behind low cover, 'cower', or 'chat'
  // for something to say, hear or read), or null for their own idle. Walking off simply walks.
  AP.setIdle = function (name, fade) {
    if (this._idleAsk === name) return; this._idleAsk = name;
    var n = name === 'chat' ? CHAT[this.sex][Math.floor(Math.random() * CHAT[this.sex].length)] : name;
    this._ovs.forEach(function (o) { o.to = 0; });
    if (n && A.clips[n]) this._ovs.push({ c: A.clips[n], t: name === 'chat' ? Math.random() * A.clips[n].dur : 0, w: fade === 0 ? 1 : 0, to: 1, rate: 1 / Math.max(0.05, fade || 0.35) });
  };
  AP.move = function (name, o) {
    if (name === 'gunWhip' && this.held && !this.held.userData.oneHand && !this.held.userData.oneHandMelee) name = 'gunButt';
    var def = MOVES[name]; if (!def) return null;
    o = o || {};
    if (!o.stack) for (var mi = 0; mi < this.moves.length; mi++) if (!this.moves[mi].hold && this.moves[mi].env > 0.15) { this.ease(0.1); break; }   // one blow out of another
    if (!o.stack) this.moves = this.moves.filter(function (m) { return m.hold && m.name !== name; });
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0, fadeT: 0, dur: def.dur, env: 0, laps: 0 };
    if (def.clip) {
      var sd = Math.sin(this.st.dir || 0), left = def.clipL && (Math.abs(sd) > 0.2 ? sd > 0 : Math.random() < 0.5);
      m.c = A.clips[left ? def.clipL : def.clip]; if (!m.c) return null;
    }
    if (name === 'getUp') { var gu = GETUP[this._getUp] ? this._getUp : 'getUpB'; m.c = A.clips[gu]; m.g = GETUP[gu]; m.dur = m.g.end / m.g.speed; this._getUp = null; }
    this.moves.push(m);
    return m;
  };
  AP.endMove = function (name) { this.moves.forEach(function (m) { if (!name || (name.test ? name.test(m.name) : m.name === name)) { if (!m.fadeOut) m.fadeOut = 0.15; } }); };
  AP.moveOf = function (name) { for (var i = 0; i < this.moves.length; i++) if (this.moves[i].name === name) return this.moves[i]; return null; };
  AP.setAim = function (p, y) { this.aimPT = p; this.aimYT = y; };
  AP.flinch = function (fx, fz, k) {
    // pushed along (fx, fz), in the world: the chest goes with it and swings back, and the head follows a moment later
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    var lx = fx * c - fz * s, lz = fx * s + fz * c;
    var l = Math.hypot(lx, lz); if (l < 1e-4) return; l = Math.min(1.3, k) * 9.5 / l; this._jx.v = M.clamp(this._jx.v + lx * l, -12, 12); this._jz.v = M.clamp(this._jz.v + lz * l, -12, 12); this._fl = 1; if (this.face) this.face.jolt(.5 + .5 * k);
  };
  // struck by something travelling along (dx, dz), in the world. big: enough to take him off his balance, though not off his feet: he goes
  // back on his heels, or on down the way he was facing if it came from behind. Anything less is a jolt on top of whatever he is doing
  AP.struck = function (dx, dz, k, big) {
    var yaw = this.root.rotation.y, f = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (Math.hypot(dx, dz) || 1); this.flinch(dx, dz, big && Math.abs(f) > 0.4 ? k * 0.5 : k);
    if (big && f < -0.4) this.playFull('stagger', { fade: 0.06, speed: 1.2, outFade: 0.22 }); else if (big && f > 0.4) this.playFull('stumble', { fade: 0.06, speed: 1.9, outFade: 0.2 }); else if (f > 0.4) this.move('hitBack', { speed: 1.6, stack: true }); else this.playFull('hit', { fade: 0.05, speed: 1.2, outFade: 0.12, w: f < -0.4 ? 1 : 0.5 });
  };
  // whose eyes are meant: a man, the player (or their pos), a point, or a function giving one of these. false: nobody
  C.headOf = function (t, out) {
    var P = SR.G.player, a, b; if (typeof t === 'function') t = t(); if (!t) return false; a = P && (t === P || t === P.pos) ? P.actor : t.a && t.a.bones ? t.a : null; b = a && (a.bones.eye_l || a.bones.Head); if (b) b.getWorldPosition(out); else out.copy(t.pos || t); return out;
  };
  // how far up and round this body has to turn its head to look at that: [pitch, yaw], for setAim
  var _tw = new T.Vector3(), _th = new T.Vector3(); AP.toward = function (t) {
    if (!C.headOf(t, _tw) || !this.bones.Head) return [0, 0]; this.bones.Head.getWorldPosition(_th); _tw.sub(_th); var y = Math.atan2(_tw.x, _tw.z) - this.root.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); return [Math.max(-.7, Math.min(.7, Math.atan2(_tw.y - .06, Math.hypot(_tw.x, _tw.z)))), Math.max(-1.15, Math.min(1.15, y))];
  };
  // the ragdoll takes over: drop every layer
  AP.resetAnim = function () { this.fulls = []; this.moves = []; this._upperName = undefined; this._blendFrom = null; this._lk = null; this._bolt = -1; this._ovs = []; this._idleAsk = null; };
  // The ragdoll lets go (SR.Rag.release): the get-up clip for how the body lies (face up or face down) is lined up with
  // it, so the clip's first frame lies where the body is (the body's length along the same line, the hips on the
  // hips), and the bones blend from the ragdoll's pose into it. Returns where the feet (root) and facing go.
  var _gp = new T.Vector3(), _gc = new T.Vector3(), _gs = new T.Vector3(), _gf = new T.Vector3();
  AP.fromRagdoll = function (rag) {
    var p = rag.p, snap = {};
    for (var k in this.bones) snap[k] = this.bones[k].quaternion.clone();
    var pb = this.bones.pelvis;
    this._blendPelW = pb.getWorldPosition(new T.Vector3()); this._blendPelQ = pb.getWorldQuaternion(new T.Quaternion());
    _gp.copy(p.pelvis); _gc.subVectors(p.chest, p.pelvis); _gs.subVectors(p.shL, p.shR);
    _gf.crossVectors(_gs, _gc);                                // the chest's front: up when lying on the back
    var clip = _gf.y > 0 ? 'getUpB' : 'getUpF', lie = A.clips[clip].lie;
    var yaw = Math.atan2(_gc.x, _gc.z) - lie[0], c = Math.cos(yaw), s = Math.sin(yaw), x = lie[1] * this.sc, z = lie[2] * this.sc;
    this._getUp = clip;
    var B = this.bones; this._guArm = B.hand_l && B.hand_r && ['l', 'r'].map(function (n) { return [B['lowerarm_' + n].getWorldPosition(new T.Vector3()), B['hand_' + n].getWorldPosition(new T.Vector3()), null, B['upperarm_' + n].getWorldQuaternion(new T.Quaternion()), B['lowerarm_' + n].getWorldQuaternion(new T.Quaternion())]; });   // where the elbows and hands lay
    this._guLeg = B.calf_l && B.foot_l && ['l', 'r'].map(function (n) { var f = B['foot_' + n]; return [B['calf_' + n].getWorldPosition(new T.Vector3()), f.getWorldPosition(new T.Vector3()), f.getWorldQuaternion(new T.Quaternion()), B['thigh_' + n].getWorldQuaternion(new T.Quaternion()), B['calf_' + n].getWorldQuaternion(new T.Quaternion())]; });   // and the knees and feet
    this._blendFrom = snap; this._blendT = this._blendMax = 0.35;
    this.fulls = []; this.moves = []; this._lk = null;
    return { yaw: yaw, x: _gp.x - (x * c + z * s), z: _gp.z - (-x * s + z * c) };
  };

  // ------------------------------------------------------------------ deaths
  // A body falls by its death clip, never by the ragdoll: which clip comes from the way the shot or blow pushed it and
  // how fast it was going, and before it commits it looks along each candidate fall for a wall, a car or a drop (a
  // body does not fold into a wall or hang over a parapet), turning the fall up to 70 degrees to find room. While it
  // goes down the whole body is fitted to the ground under it (tipped to the slope between its feet and head, raised
  // or lowered so the lowest of head, chest, hips, hands, knees and feet just rests on stairs, kerbs and terraces);
  // once it is still the pose is kept and the body costs nothing more.
  // `at`: a body already bent low (behind cover) joins the fall this far into it, one running this far; `still`, `run`,
  // `low`: how well a fall suits someone standing, running or down behind cover. Each clip records where the head ends.
  var FALLS = {
    deathBack:  { still: 0.35, run: -0.8, low: -0.2, at: [0.5, 0.2] },
    deathFront: { still: 0, run: 0.9, low: 0.2, at: [0.4, 0.2] },
    deathSide:  { still: 0.1, run: 0.1, low: 0.5, at: [0.55, 0.25] }
  };
  var DEAD_PTS = [['Head', 0.1], ['spine_03', 0.13], ['pelvis', 0.12], ['hand_l', 0.04], ['hand_r', 0.04], ['calf_l', 0.06], ['calf_r', 0.06], ['foot_l', 0.06], ['foot_r', 0.06]];
  var _dv = new T.Vector3(), _dq = new T.Quaternion(), _dq2 = new T.Quaternion(), _dax = new T.Vector3(), _dup = new T.Vector3(0, 1, 0);
  // room for a fall: no wall at knee or chest height along it, and no drop or step up of more than ~half a metre
  function fallRoom(x, y, z, yaw, hx, hz) {
    var W = SR.W; if (!W || !W.ray) return 1;
    var c = Math.cos(yaw), s = Math.sin(yaw), wx = hx * c + hz * s, wz = -hx * s + hz * c, L = Math.hypot(wx, wz) + 0.35;
    var dx = wx / (L - 0.35), dz = wz / (L - 0.35), score = 1;
    for (var hgt = 0.35; hgt < 1.2; hgt += 0.55) {
      var h = W.ray(x, y + hgt, z, dx, 0, dz, L, { noWater: true });
      if (h && !h.terrain) return 0;
      if (h && h.terrain && h.t < L - 0.2) score = Math.min(score, 0.3);
    }
    for (var t = 0.5; t <= L; t += 0.45) {
      var g = W.ground(x + dx * t, z + dz * t, y + 0.6).y;
      if (g < y - 0.7) score = Math.min(score, 0.15);         // over the edge of a terrace or a sea wall
      else if (g > y + 0.5) score = Math.min(score, 0.25);    // into a stair going up
    }
    return score;
  }
  // o: { dir: world direction the killing hit travelled (or null), speed (m/s), cover (bool), clip (keep the full-body
  // clip already playing, e.g. a takedown), shove (m: an explosion or a car carries the body along dir) }
  AP.die = function (o) {
    o = o || {};
    if (this.dead) return this.dead.clip;
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), p = this.root.position;
    var clip = o.clip, yawOff = 0, at = 0;
    if (!clip) {
      // which way the hit pushes, in the body's frame (x left, z forward); a runner's own way counts for more
      var px = 0, pz = -1, run = (o.speed || 0) > 3.2, how = o.cover ? 'low' : run ? 'run' : 'still';
      if (o.dir && (o.dir.x || o.dir.z)) { var L = Math.hypot(o.dir.x, o.dir.z); px = (o.dir.x * c - o.dir.z * s) / L; pz = (o.dir.x * s + o.dir.z * c) / L; }
      var th = Math.atan2(px, pz), best = null, bs = -1e9, offs = [0, 0.6, -0.6, 1.2, -1.2], names = o.blast && Math.abs(th) > 1.7 ? ['deathBlast'] : Object.keys(FALLS);
      for (var i = 0; i < names.length; i++) {
        var hd = A.clips[names[i]].head, ha = Math.atan2(hd[0], hd[1]), pref = FALLS[names[i]] ? FALLS[names[i]][how] : 0;
        for (var k = 0; k < offs.length; k++) {
          var room = fallRoom(p.x, p.y, p.z, yaw + offs[k], hd[0], hd[1]);
          var sc = pref + Math.cos(M.wrap(th - ha - offs[k])) + room * 2.5 - Math.abs(offs[k]) * 0.2 + (Math.random() - 0.5) * 0.4;
          if (sc > bs) { bs = sc; best = names[i]; yawOff = offs[k]; }
        }
      }
      clip = best || 'deathBack'; at = FALLS[clip] ? FALLS[clip].at[o.cover ? 0 : 1] * (o.cover || run ? 1 : 0) : 0;
    }
    this.setUpper(null, 0.12);
    this.moves = []; this.aimPT = this.aimYT = 0; this.lhWant = 0; this.reloadU = null; this._fl = 0; this._bolt = -1; this._lk = null;
    this.st.speed = 0; this.st.sprint = 0; this.st.turnRate = 0;
    var dur = 2.4, sp = 0.92 + Math.random() * 0.16;
    if (!o.clip) dur = this.playFull(clip, { fade: at ? 0.16 : 0.1, hold: true, speed: sp, start: at }) - at / sp;
    else this.fulls.forEach(function (fl) { if (fl.name === clip) { fl.hold = true; dur = (fl.c.dur - fl.t) / fl.speed; } });
    var sh = new T.Vector3();
    if (o.shove && o.dir) { sh.set(o.dir.x, 0, o.dir.z); if (sh.lengthSq() > 1e-6) sh.normalize().multiplyScalar(o.shove); }
    this.dead = { t: 0, clip: clip, yawOff: yawOff, shove: sh, lift: 0, tilt: 0, rest: false, dur: (dur || 2.4) + 0.5 };
    return clip;
  };
  // after the clip has posed the body: turn, carry, tip to the slope, rest on the ground
  AP._deadFit = function (dt) {
    var d = this.dead, W = SR.W, b = this.bones; d.t += dt;
    var m = this.model, root = this.root, i;
    // how far down the body is (hips from standing to lying)
    var pel = b.pelvis.getWorldPosition(_dv), ry = root.position.y, k = M.clamp((ry + 0.9 - pel.y) / 0.7, 0, 1);
    var yawNow = d.yawOff * M.smooth(Math.min(1, d.t / 0.7));
    _dq.setFromAxisAngle(_dup, yawNow);
    var shK = 1 - Math.pow(1 - Math.min(1, d.t / 0.6), 2);
    // slide along the push, as far as there is room
    if (d.shove.lengthSq() > 0 && d.shoveOk == null && W) {
      var sl = d.shove.length(), hit = W.ray(root.position.x, ry + 0.5, root.position.z, d.shove.x / sl, 0, d.shove.z / sl, sl + 0.4, { noWater: true });
      d.shoveOk = hit ? Math.max(0, hit.t - 0.5) / sl : 1;
    }
    var ic = Math.cos(-root.rotation.y), is = Math.sin(-root.rotation.y), sx = d.shove.x * shK * (d.shoveOk || 0), sz = d.shove.z * shK * (d.shoveOk || 0);
    m.position.set(sx * ic + sz * is, 0, -sx * is + sz * ic);
    m.quaternion.copy(_dq);
    if (W && k > 0.05) {
      root.updateMatrixWorld(true);
      // tip to the slope from the feet to the head
      var hd = b.Head.getWorldPosition(new T.Vector3()), ft = b.foot_l.getWorldPosition(new T.Vector3()).add(b.foot_r.getWorldPosition(_dv)).multiplyScalar(0.5);
      var hx = hd.x - ft.x, hz = hd.z - ft.z, hl = Math.hypot(hx, hz);
      if (hl > 0.5) {
        var gH = W.ground(hd.x, hd.z, ry + 0.8).y, gF = W.ground(ft.x, ft.z, ry + 0.8).y;
        var want = M.clamp(Math.atan2(gH - gF, hl), -0.55, 0.55) * k;
        d.tilt = d.rest ? want : M.damp(d.tilt, want, 10, dt);
        _dax.set(hz, 0, -hx).normalize().applyQuaternion(_dq2.copy(root.quaternion).invert());   // horizontal, across the body (root frame)
        m.quaternion.premultiply(_dq2.setFromAxisAngle(_dax, -d.tilt));
      }
      m.updateMatrixWorld(true);
      // rest the lowest point on the ground (lift out of a step, or down onto a lower one)
      var gap = 1e9;
      for (i = 0; i < DEAD_PTS.length; i++) {
        var bn = b[DEAD_PTS[i][0]]; if (!bn) continue;
        bn.getWorldPosition(_dv);
        var g = W.ground(_dv.x, _dv.z, _dv.y + 0.35).y; g += W.rise(_dv.x, g, _dv.z);
        gap = Math.min(gap, _dv.y - DEAD_PTS[i][1] - g);
      }
      var lw = gap < 0 ? -gap : -Math.min(gap, 0.6);
      d.lift = d.rest ? lw * k : M.damp(d.lift, lw * k, 14, dt);
      m.position.y += d.lift;
      m.updateMatrixWorld(true);
    }
    if (d.t > d.dur && !d.rest) { d.rest = true; this._deadFit(0); }
  };
  AP.isDown = function () { return !!(this.rag || this.dead); };
  // where a fallen body lies (for the shade under it): feet, hips and head in the world
  AP.lying = function (out) {
    out = out || { head: new T.Vector3(), feet: new T.Vector3(), pelvis: new T.Vector3() };
    var b = this.bones;
    b.Head.getWorldPosition(out.head); b.pelvis.getWorldPosition(out.pelvis);
    b.foot_l.getWorldPosition(out.feet).add(b.foot_r.getWorldPosition(_dv)).multiplyScalar(0.5);
    return out;
  };
  // A weapon in the hand. It hangs off the actor's root and is placed every frame (see _hands): where the stance
  // wants it, the right hand reaching for it, or simply in the right hand.
  AP.hold = function (obj) {
    if (this.held && this.held.parent) this.held.parent.remove(this.held);
    this.held = obj;
    if (obj) { obj.userData.oneHandMelee = !!obj.userData.melee; this.root.add(obj); }
  };
  AP.setVisible = function (v) { this.root.visible = v; this.visibleFlag = v; };

  // ------------------------------------------------------------------ per frame
  AP.update = function (dt) {
    // ---- LOD by camera distance (somebody thrown or lying there: where the body is, and a little sooner)
    var cam = SR.R && SR.R.camera, rg = this.rag;
    if (cam) {
      var d = cam.position.distanceTo(rg ? rg.p.pelvis : this.root.position) * (rg ? 1.5 : 1), L = SR.R.q ? SR.R.q.lod : C.lod; this._d = d;
      var lvl = d < L[0] || this.isPlayer ? 0 : d < L[1] ? 1 : 2;
      if (lvl !== this.lodLevel) {
        this.lodLevel = lvl;
        this.meshes.forEach(function (m) { m.visible = !m.userData.off && !!m.userData.lods[lvl]; });   // (off: taken away on purpose, as under a rig on its stand)
        if (this.onLod) this.onLod(lvl);
      }
    }
    if (rg) { this._arms = null; if (!(rg.frozen && rg.posed)) { rg.pose(this); if (this.held) this._handsLimp(); rg.posed = rg.frozen; if (this.face) this.face.step(dt, this.lodLevel); } return; }
    if (cam) {
      // a body that has come to rest keeps its last pose
      if (this.dead && this.dead.rest) return;
      // far actors update every other frame
      this._skip = !this._skip && d > 45 && !this.isPlayer;
      if (this._skip) { this._acc = (this._acc || 0) + dt; return; }
      dt += this._acc || 0; this._acc = 0;
    }
    // a new actor's first few frames go straight to their pose (every weight at its target), so nobody fades in from
    // the bind pose at a mission start
    if (this._es > 0) this._es -= dt;
    var fresh = this._fresh > 0 && !this._snap; if (fresh) { this._fresh--; this._snap = true; }
    this._step(dt);
    this._apply(this._pose());
    // the body turns about its middle in the air
    this.model.quaternion.copy(this.tilt); this.model.position.set(0, -this.tiltH, 0).applyQuaternion(this.tilt); this.model.position.y += this.tiltH; this.model.position.add(this.shift);
    // laid over with the ground under it (a.lie, about the soles, in the root's own frame): a hard landing on a slope
    if (this.lie) { this.model.quaternion.premultiply(this.lie); this.model.position.applyQuaternion(this.lie); this.model.position.x -= this.nudge; this.model.position.z += this.nudgeZ; }
    if (this._blendFrom && !this.moveOf('getUp')) this._ragBlend(dt);   // (a man getting up blends after his pose is made)
    this.root.updateMatrixWorld(true);
    this._post(dt);
    if (this.dead) this._deadFit(dt);
    if (fresh) this._snap = false;
  };

  // ---- 1: times and weights
  function envOf(m) {
    var d = m.def, tin = d.in != null ? d.in : 0.08, tout = d.out != null ? d.out : 0.15, e = m.w;
    if (tin > 0) e *= M.smooth((m.t + m.laps * m.dur) / tin);
    if (!m.hold && tout > 0) e *= 1 - M.smooth((m.t - (m.dur - tout)) / tout);
    if (m.fadeOut > 0) e *= Math.max(0, 1 - m.fadeT / m.fadeOut);
    return e;
  }
  // when a strike connects (move time): a frame after its hit window opens, which is when the game deals the blow
  function contactT(d) { return d.hit[0] + 0.02; }
  // the clip time of a move at move time t: the clip's own contact lands on the contact
  function clipTime(m) {
    var d = m.def, t = Math.min(m.t, m.dur), c0 = d.c0 || 0, c1 = d.c1 != null ? Math.min(d.c1, m.c.dur) : m.c.dur;
    if (d.hit && m.c.hit != null) {
      var hm = contactT(d), at = d.at || m.c.hit;
      return t < hm ? c0 + (at - c0) * t / hm : at + (c1 - at) * (t - hm) / Math.max(1e-3, m.dur - hm);
    }
    return c0 + (c1 - c0) * t / Math.max(1e-3, m.dur);
  }
  var _gl2 = [];
  AP._step = function (dt) {
    var st = this.st, snap = this._snap, i, k;
    // whole-body clips
    var Fb = 0, Fw = 0, F = 0;
    for (i = 0; i < this.fulls.length; i++) {
      var f = this.fulls[i];
      f.t += dt * f.speed;
      if (!f.loop && !f.ended && f.t >= f.c.dur) { f.ended = true; if (!f.hold) { f.target = 0; f.rate = 1 / f.outFade; if (this.fullName === f.name) this.fullName = null; } if (this.onFinished) this.onFinished(f.name); }
      f.w = snap ? f.target : M.approach(f.w, f.target, f.rate, dt);
      F = Math.max(F, f.w); if (!f.upper) Fb = Math.max(Fb, f.w); if (!f.keep) Fw = Math.max(Fw, f.w);
    }
    this.fulls = this.fulls.filter(function (f) { return !(f.w <= 0 && f.target === 0); });
    this._F = F; this._Fb = Fb;
    // moves
    var MF = 0, MN = 0, MW = 0, reachW = 0, reach = null, guardW = 0, fist = 0, strikeW = 0, buttW = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def;
      m.t += dt * m.speed;
      if (m.fadeOut > 0) { m.fadeT += dt; if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (d.loop && m.t >= m.dur) { m.t %= m.dur; m.laps++; }
      if (m.t >= m.dur && !m.hold) { m.done = true; continue; }
      if (d.proc === 'getUp' && m.t > m.dur * 0.6 && (st.speed || 0) > 0.6 && !m.fadeOut) m.fadeOut = 0.25;
      m.env = envOf(m);
      if (d.mask === 'full' || d.proc === 'getUp' || d.proc === 'swim' || (d.proc === 'jump')) { MF = Math.max(MF, m.env); if (!d.hit) MN = Math.max(MN, m.env); if (!d.keepWeapon) MW = Math.max(MW, m.env); }
      if (d.mask === 'pickup' || (d.hand === 'r' && (d.mask === 'upper' || d.mask === 'strike')) || m.name === '_throw') MW = Math.max(MW, m.env);
      if (d.reach) {
        var u = Math.min(1, m.t / m.dur), rw = d.draw ? 1 - M.smooth(u / 0.85) : d.bell ? M.smooth(u / 0.35) * (1 - M.smooth((u - 0.7) / 0.3)) : M.smooth(u / 0.7);
        rw *= m.w * (m.fadeOut > 0 ? Math.max(0, 1 - m.fadeT / m.fadeOut) : 1);
        if (rw > reachW) { reachW = rw; reach = d.reach; }
      }
      if (d.pose === 'guard') guardW = Math.max(guardW, m.env);
      if (d.fist) fist = Math.max(fist, m.env > 0.01 ? 1 : 0);
      if (d.clip && (d.mask === 'upper' || d.mask === 'strike')) strikeW = Math.max(strikeW, m.env);
      if (d.butt) buttW = Math.max(buttW, m.env);
    }
    this.moves = this.moves.filter(function (m) { return !m.done; });
    this._MF = MF; this._MN = MN; this._guardW = guardW; this._fist = fist; this._strikeW = strikeW; this._buttW = buttW;
    for (i = 0; i < this._ll.length; i++) { var ly = this._ll[i]; ly.t += dt; ly.w = snap ? ly.to : M.approach(ly.w, ly.to, ly.rate, dt); }
    // ---- what the hands do with the weapon
    var held = this.held, gun = held && !held.userData.oneHandMelee, pistol = !!(gun && held.userData.oneHand), up = this._upperName || '', md = this._mode;
    this._pistol = pistol;
    var want = { shoulder: 0, hip: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 0 };
    var ru = this.reloadU == null ? -1 : this.reloadU;
    if (!gun || this.dead) want.hand = 1;
    else if (ru >= 0) want.reload = 1;
    else if (this.moveOf('blindFire')) want.blind = 1;
    else if (pistol) { if (/aim|fire|Cover/i.test(up)) want.pAim = 1; else if (/^hold/.test(up)) want.pLow = 1; else want.hand = 1; }
    else { if (/aim|fire|Cover/i.test(up)) want[held.userData.hip ? 'hip' : 'shoulder'] = 1; else if (up === 'holdRifle' || up === 'holdPistol') want.low = 1; else if (up === 'sprintRifle') want.port = 1; else want.hand = 1; }
    var rate = 1 / Math.max(0.06, this._upFade || 0.2);
    for (k in md) md[k] = snap ? want[k] : M.approach(md[k], want[k], k === 'reload' ? 6 : rate, dt);
    var H = Math.max(Fw, MW), we = this._we, keep = (1 - H) * (1 - reachW), tot = 0;
    for (k in md) { we[k] = md[k] * keep; tot += we[k]; }
    we.hand += (1 - reachW) - tot; we.reach = reachW; this._reach = reach;
    we.butt = 0; if (buttW > 0) { for (k in we) we[k] *= 1 - buttW; we.butt = buttW; }
    // the stances' reference poses (over the whole upper body when aimed, over the arms when the gun is carried)
    var nb = 1 - Fb;
    this._refW = { rU: we.shoulder * nb, rA: (we.hip + we.low + we.port + we.reload + we.blind + we.butt) * nb, pU: we.pAim * nb, pA: we.pLow * nb, gU: guardW * nb * (held ? 0 : 1) };
    // the left hand on the gun
    var lt = 0;
    if (gun) { lt = pistol ? we.pAim + we.pLow + we.reload : we.shoulder + we.hip + we.low + we.port + we.reload + we.blind + we.butt; if (this.lhWant != null) lt = this.lhWant; }
    this.lhW = snap ? lt : M.approach(this.lhW, lt, 7, dt);
    // recoil: a quick kick back and up, settling over a tenth of a second
    this._kickT += dt; var kt = this._kickT;
    this._kick = (kt < 0.025 ? kt / 0.025 : Math.exp(-(kt - 0.025) / (this.recoil ? 0.12 : 0.06))) * this._kickK * (this.recoil || 1) * (kt < 0.5 ? 1 : 0);   // (a.recoil: seen from twenty metres off)
    if (this._bolt >= 0) { this._bolt += dt * this._boltSp; if (this._bolt >= BOLT_DUR) this._bolt = -1; }
    // ---- locomotion
    var s = Math.max(0, st.speed || 0), sc = this.sc;
    this._cw = snap ? (st.stealth || 0) : M.approach(this._cw, st.stealth || 0, 4, dt);
    this._sw = snap ? (st.strafe || 0) : M.approach(this._sw, st.strafe || 0, 5, dt);
    this._rw = snap ? (st.ready || 0) : M.approach(this._rw, st.ready || 0, 5, dt);
    this._spw = snap ? (st.sprint || 0) : M.approach(this._spw, st.sprint || 0, 3.5, dt);
    var cw = this._cw, rw2 = this._rw, set = this._setW, pd = wrapDeg((st.dir || 0) / D), sec = this._sec;
    set[0] = (1 - cw) * (1 - rw2); set[1] = (1 - cw) * rw2; set[2] = cw;
    // standing about: the idle, whatever stands in for it (setIdle), and after a while a small habit
    this._idleT += dt; this._idles(dt, s, snap);
    var lat = M.lerp(LAT[0], LAT[1], cw) * sc;
    this._fast = this._fast ? s > lat * 0.95 : s > lat * 1.1;
    if (this._sw < 0.5) sec = 'F';                         // moving freely the body turns to its way
    else if (this._fast) sec = sec === 'B' ? (Math.abs(pd) < 98 ? 'F' : 'B') : (Math.abs(pd) > 112 ? 'B' : 'F');
    else if (!inSec(sec, pd, 12)) for (i = 0; i < 4; i++) if (inSec(SECS[i], pd, 0)) { sec = SECS[i]; break; }
    this._sec = sec;
    var sw = this._secW, warpT = 0;
    for (i = 0; i < 4; i++) { k = SECS[i]; sw[k] = snap ? (k === sec ? 1 : 0) : M.approach(sw[k], k === sec ? 1 : 0, 6, dt); }
    var fl = this._fast ? 80 : 60;
    warpT = sw.F * M.clamp(pd, -fl, fl) + sw.B * M.clamp(wrapDeg(pd - 180), -60, 60) + sw.L * M.clamp(pd - 90, -45, 45) + sw.R * M.clamp(pd + 90, -45, 45);
    var mW = M.smooth(s / (0.45 * sc));
    // the clips, speeds and cycle length of this frame's gait
    var gl = this._gl; gl.length = 0;
    var Ts = 0, Vs = 0, Ws = 0, Rm = 0, gs = this._gs || (this._gs = []);
    for (i = 0; i < gs.length; i++) gs[i].to = 0;
    for (var g = 0; g < 3; g++) {
      var gw = set[g]; if (gw < 0.001) continue;
      for (i = 0; i < 4; i++) {
        k = SECS[i]; if (sw[k] < 0.001) continue;
        _gl2.length = 0; speedBlend(this._gait[g][k], s / sc, _gl2);
        for (var j = 0; j < _gl2.length; j += 2) {
          var c = _gl2[j], ww = gw * sw[k] * _gl2[j + 1]; if (ww < 0.001) continue;
          for (var gi = 0; gi < gs.length && gs[gi].c !== c; gi++); if (gi === gs.length) gs.push({ c: c, w: 0, to: 0, rm: 1 }); gs[gi].to += ww; gs[gi].rm = RATE[k];
        }
      }
    }
    // One gait gives way to the next over an eighth of a second, however fast the speed changes: a hard stop goes through sprint, jog and walk
    // in as many pictures, and the arms used to jump at each of them. (All of them share one phase, so they mix at any moment.)
    for (i = 0; i < gs.length; i++) {
      var ge = gs[i]; ge.w = snap || this._mW < 0.02 ? ge.to : M.damp(ge.w, ge.to, 12, dt); if (ge.w < 0.004) { if (!ge.to) gs.splice(i--, 1); continue; }
      gl.push(ge.c, ge.w); Ts += ge.w * ge.c.dur; Vs += ge.w * ge.c.speed * sc; Ws += ge.w; Rm += ge.w * ge.rm;
    }
    if (Ws > 0) {
      // slower than the clips: shorter steps as well as slower ones (a person strolling does not take marching strides in
      // slow motion), the two in equal parts; faster: quicker steps up to the limit, then longer ones
      var Tb = Ts / Ws, vb = Vs / Ws, r = s / Math.max(0.05, vb), rt = (r < 1 ? Math.max(0.45, Math.sqrt(r)) : Math.min(r, Rm / Ws)) * (this.quick || 1);
      var kk = M.clamp(r / rt, 0.6, 1.6);
      if (this._mW < 0.02 && mW >= 0.02 && !snap) this.phase = 0.55;   // set off on the right foot
      var lp = this.limp || 0, lc = lp ? Math.cos((this.phase - 0.19) * 6.2832) : 0;   // a bad left leg (0..1): quick and low over that one, slow over the other
      this._limp = lp * mW; this._limpC = lc;
      if (s > 0.01) this.phase = (this.phase + dt * rt * (1 + 0.26 * lp * lc) / Tb) % 1;
      this._k = snap ? kk : M.damp(this._k, kk, 8, dt); this._rate = rt;
      this._vb = vb;
    }
    this._mW = snap ? mW : M.approach(this._mW, mW, 6, dt);
    this._warp = snap ? warpT * D : M.dampAngle(this._warp, warpT * D, 10, dt);
    // aim offset
    var ka = snap ? 1 : 1 - Math.exp(-dt * 16);
    this.aimP += (this.aimPT - this.aimP) * ka; this.aimY += (this.aimYT - this.aimY) * ka;
    // lean into turns (roll) and with acceleration (pitch), more when sprinting
    var leanT = M.clamp(-(st.turnRate || 0) * s * 0.035, -0.32, 0.32) * (1 - this._sw * 0.7);
    this._lean = M.damp(this._lean, leanT, 6, dt);
    var pitchT = M.clamp((st.accel || 0) * 0.025 + this._spw * 0.03, -0.18, 0.25);
    this._pitchLean = M.damp(this._pitchLean, pitchT, 5, dt);
    this._breath += dt;
    // pulling up: the weight goes on after the feet have stopped, down into the knees and forward through the chest, and comes back
    // (only real braking, 8 m/s² and more; not the heavy suit, which has springs of its own in kettle.js)
    var lost = (this._pace || 0) - s, gv = this._give; this._pace = s;
    if (dt > 0 && lost > 8 * dt && lost < 6 && !snap && !this.airborne && !this.noGive && !this.noFootIK && this.sink == null && !this.dead) { gv.v = Math.min(3.4, gv.v + lost * 0.48); this._jz.v = Math.min(12, this._jz.v + lost * 0.9); this._fl = 1; }
    for (var gn = Math.ceil(dt * 60), gk = 0; gk < gn; gk++) M.spring(gv, 0, 9, 0.7, dt / gn);
  };

  // the idle's stand-ins: fades, and the small habits of someone standing with nothing to do
  AP._idles = function (dt, s, snap) {
    var L = this._ovs, i, o, n = 0;
    for (i = 0; i < L.length; i++) {
      o = L[i]; o.t += dt; if (o.once && o.t > o.c.dur - 0.3) o.to = 0;
      o.w = snap ? o.to : M.approach(o.w, o.to, o.to ? o.rate : 3.5, dt); if (o.w > 0 || o.to > 0) L[n++] = o;
    }
    L.length = n;
    // (the free right hand of the player; a guard with his gun held low only looks about)
    var list = this.isPlayer ? (this.held ? HABITS.guard : HABITS.player) : this.noHabits ? null : HABITS.guard, at = this._upperName;
    if (!list || s > 0.05 || this._cw > 0.05 || this._rw > 0.05 || this._sw > 0.05 || this._F > 0 || this.moves.length || this.dead || (at && at !== 'holdRifle')) {
      this._still = 0; for (i = 0; i < L.length; i++) if (L[i].once) L[i].to = 0;
      return;
    }
    this._still += dt; if (this._still < (this._habitAt || (this._habitAt = 8 + Math.random() * 8)) || n) return;
    this._still = 0; this._habitAt = 9 + Math.random() * 14;
    o = A.clips[list[this._habitN++ % list.length]]; if (o) L.push({ c: o, t: 0, w: 0, to: 1, rate: 4, once: true });
  };

  // ---- 2: the pose, in the library's arrays
  AP._pose = function () {
    var P = this.P, T1 = this.T1, T2 = this.T2, i, mW = this._mW, set = this._setW, gl = this._gl, ov = this._ovs, ot = 0;
    A.zero(P);
    if (mW < 0.999) {
      for (i = 0; i < ov.length; i++) ot += ov[i].w;
      var iw = (1 - mW) * (1 - Math.min(1, ot));
      if (iw * set[0] > 0.001) A.add(P, A.sample(A.clips[this._idleN] || A.clips.idle, this._idleT, T1), iw * set[0]);
      if (iw * set[1] > 0.001) A.add(P, A.sample(A.clips.aimIdle, this._idleT, T1), iw * set[1]);
      if (iw * set[2] > 0.001) A.add(P, A.sample(A.clips.crouch, this._idleT, T1), iw * set[2]);
      for (i = 0; i < ov.length; i++) A.add(P, A.sample(ov[i].c, ov[i].t, T1), (1 - mW) * ov[i].w / Math.max(1, ot));
    }
    if (mW > 0.001) for (i = 0; i < gl.length; i += 2) A.add(P, A.sample(gl[i], this.phase * gl[i].dur, T1), gl[i + 1] * mW);
    A.norm(P);
    // whole-body clips
    for (i = 0; i < this.fulls.length; i++) {
      var f = this.fulls[i]; if (f.w < 0.001) continue;
      A.sample(f.c, f.t, T1); if (f.ph != null) T1.p[2] = f.ph;
      if (f.ref) A.over(P, T1, f.ref, f.w); else A.mix(P, T1, f.w);
    }
    // the poses of the air and the suits
    for (i = 0; i < this._ll.length; i++) {
      var ly = this._ll[i]; if (ly.w < 0.001 || !ly.pose) continue;
      var src = ly.pose; if (typeof src === 'function') { src(T1, ly, this); src = T1; } else if (src.n) src = A.sample(src, ly.t, T1);
      var lw2 = ly.smooth === false ? ly.w : M.smooth(ly.w);
      if (ly.space === 'chest') mixUpper(P, src, lw2, T2); else A.mix(P, src, lw2, ly.mask);
    }
    // the stances' reference poses
    var rw = this._refW;
    if (REF.rifleAim) { mixUpper(P, REF.rifleAim, rw.rU, T2); if (rw.rA > 0.001) A.mix(P, REF.rifleAim, rw.rA, MASK.arms); }
    if (REF.pistolAim) { mixUpper(P, REF.pistolAim, rw.pU, T2); if (rw.pA > 0.001) A.mix(P, REF.pistolAim, rw.pA, MASK.arms); }
    // moves (a fighter standing still takes the whole stance and throws the whole body into a blow; on the move only the
    // upper body does)
    var nb = 1 - this._Fb, sp = this.st.speed || 0, still = (1 - mW) * (1 - this._cw);
    if (REF.guard && rw.gU > 0.001) { mixUpper(P, REF.guard, rw.gU, T2); A.mix(P, REF.guard, rw.gU * still); }
    this._hipYaw = 0; this._swimW = 0; this._stand = still;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def, w = m.env; if (w < 0.001) continue;
      if (m.c && d.clip && !d.proc) {
        var ct = clipTime(m); A.sample(m.c, ct, T1);
        if (d.mask === 'full') A.mix(P, T1, w);
        else if (d.mask === 'strike') { mixUpper(P, T1, w * nb, T2); A.mix(P, T1, w * nb * still); }
        else if (d.mask === 'pickup') { var lw = w * nb * (1 - M.smooth(sp / 0.8)); A.mix(P, T1, lw, MASK.lower); mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D); }
        else mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D);
        if (d.hips && m.c.hit != null) this._hipYaw += (A.heading(m.c, ct) - A.heading(m.c, m.c.hit)) * d.hips * w * (1 - still);
      } else if (d.proc === 'getUp') {
        // (_getUpPose moves him, after the pose is applied)
      } else if (d.proc === 'jump') {
        // the capture runs from the last foot leaving the ground to the first one back on it: played by how far along its
        // arc the body is (airU: 0 leaving the ground, 0.5 at the top, 1 back down), so it always fits the jump
        A.sample(m.c, M.clamp(this.airU == null ? m.t / 0.7 : this.airU, 0, 1) * m.c.dur, T1); A.mix(P, T1, w);
      } else if (d.proc === 'swim') {
        var pt = M.clamp(m.pitch || 0, 0, 1);
        A.sample(A.clips.swimIdle, m.t * 2.5, T1); A.sample(A.clips.swim, m.t, T2); A.mix(T1, T2, pt);
        A.mix(P, T1, w); this._swimW = w; this._swimP = pt;
      }
    }
    if (this._es > 0) { var eu = this._es / this._esT; A.mix(P, this._from, eu * eu); }
    A.copy(this._was, P);
    return P;
  };
  AP._apply = function (P) {
    var q = P.q, jb = this.jb, k = 0;
    for (var j = 0; j < NB; j++, k += 4) { var b = jb[j]; if (b) b.quaternion.set(q[k], q[k + 1], q[k + 2], q[k + 3]); }
    var pb = this.bones.pelvis, sc = this.sc;
    pb.position.set(P.p[0] * sc, P.p[1] * sc, P.p[2] * sc);
  };
  // out of a ragdoll: from the pose it was left in, into the get-up
  var _rbq = new T.Quaternion(), _rbp = new T.Vector3();
  AP._ragBlend = function (dt) {
    this._blendT -= dt; var bu = M.smooth(Math.max(0, this._blendT / this._blendMax)), b = this.bones;
    var gua = this._guArm && this._guLeg && this.moveOf('getUp');   // (getting up, the arms and legs are reached from where they lay instead: a turn blended joint by joint can flip over)
    for (var k in this._blendFrom) { var bb = b[k]; if (bb && k !== 'pelvis' && !(gua && /^((upper|lower)arm|thigh|calf)_[lr]$/.test(k))) bb.quaternion.slerp(this._blendFrom[k], bu); }
    var pb = b.pelvis;
    if (this._blendPelW) {
      pb.parent.updateWorldMatrix(true, false);
      _rbp.copy(this._blendPelW); pb.parent.worldToLocal(_rbp); pb.position.lerp(_rbp, bu);
      pb.parent.getWorldQuaternion(_rbq).invert().multiply(this._blendPelQ); pb.quaternion.slerp(_rbq, bu);
    }
    if (this._blendT <= 0) { this._blendFrom = null; this._blendPelW = null; }
  };

  // ---- standing alive (a.atRest, the flying suit): breath, the weight going slowly from one boot to the other with the hips up
  // on the loaded side and the shoulders answering, and a slow look about. It comes in over a second of real stillness and
  // goes as soon as anything else wants the body; less motion asked for (the device's setting): the breath alone.
  var LESS = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  AP._atRest = function (dt, free) {
    var h = this._hf; this._hipX = this._hipRoll = 0;
    if (!this.atRest) return;
    var b = this.bones, st = this.st, i, busy = 0;
    for (i = 0; i < this._ll.length; i++) busy += this._ll[i].w;
    var quiet = free > 0.99 && !this.airborne && !this.noFootIK && !this.noGive && !this.dead && this.sink == null && (st.speed || 0) < 0.15 && this._mW < 0.05 && !this.moves.length && this._F < 0.001 && this._rw < 0.05 && this._cw < 0.05 && busy < 0.05;
    if (!h) h = this._hf = { w: 0, t: 0 };
    h.w = this._snap ? 0 : M.approach(h.w, quiet ? 1 : 0, quiet ? 0.9 : 4, dt);
    if (h.w <= 0) { h.t = 0; return; }
    h.t += dt;
    var w = M.smooth(h.w), move = LESS && LESS.matches ? 0 : w, t = h.t;
    var side = Math.tanh(2.5 * Math.sin(t * 0.57)) / 0.987, br = Math.sin(t * 1.65) * w;
    this._hipX = side * 0.05 * move; this._hipRoll = side * 0.055 * move; this._hipDrop = (0.008 + 0.006 * Math.abs(side)) * move;
    var roll = this._hipRoll, look = (Math.sin(t * 0.31) * 0.6 + Math.sin(t * 0.83 + 2) * 0.4) * 0.17 * move, nod = Math.sin(t * 0.47 + 1) * 0.035 * move;
    rotWorld(b.spine_01, _q.setFromAxisAngle(AXF, -roll * 0.9)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXF, -roll * 0.7));
    rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, -0.02 * br)); rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, -0.02 * br));
    if (b.clavicle_l && b.clavicle_r) { rotWorld(b.clavicle_l, _q.setFromAxisAngle(AXF, 0.035 * br)); rotWorld(b.clavicle_r, _q.setFromAxisAngle(AXF, -0.035 * br)); }
    rotWorld(b.neck_01, _q.setFromAxisAngle(AXF, roll * 0.6)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.03 * br + nod * 0.5));
    if (b.Head) { rotWorld(b.Head, _q.setFromAxisAngle(UP, look)); rotWorld(b.Head, _q.setFromAxisAngle(AXL, nod * 0.5)); }
  };

  // ---- 3: on the bones
  var _pv = new T.Vector3(), _hv = new T.Vector3(), _wv = new T.Vector3(), _pq = new T.Quaternion(), _rq = new T.Quaternion();
  var AXL = new T.Vector3(), AXF = new T.Vector3();
  var AY = [['spine_01', 0.18], ['spine_02', 0.22], ['spine_03', 0.3], ['neck_01', 0.12], ['Head', 0.18]];
  var JOLT = [['spine_01', 0.4], ['spine_02', 0.35], ['spine_03', 0.25]];
  var APW = [['spine_01', 0.15], ['spine_02', 0.2], ['spine_03', 0.35], ['neck_01', 0.12], ['Head', 0.18]];
  AP._post = function (dt) {
    var b = this.bones; if (!b.spine_03 || !b.upperarm_r) return;
    var rq = this.root.quaternion, lod = this.lodLevel, F = this._F, Fb = this._Fb, MF = this._MF, mW = this._mW, we = this._we, i, bb;
    AXL.set(1, 0, 0).applyQuaternion(rq); AXF.set(0, 0, 1).applyQuaternion(rq);
    var free = (1 - Fb) * (1 - MF), aimNow = Math.min(1, we.shoulder + we.hip + we.pAim), gd = this._guardW * (1 - this._stand);
    // in the water the head stays just clear of the surface while the body lies down into a stroke (the legs trailing lower
    // than the shoulders) or hangs upright under it
    if (this._swimW > 0.01 && this.waterY != null && b.Head) {
      if (this._swimP > 0.01) rotWorld(b.pelvis, _q.setFromAxisAngle(AXL, -0.24 * this._swimP * this._swimW));
      b.Head.getWorldPosition(_hv); var up = this.waterY + (0.05 - 0.24 * this._swimP) * this.hs - _hv.y;
      this._swimUp = this._swimUp == null || this._snap ? up : M.damp(this._swimUp, up, 9, dt);
      b.pelvis.getWorldPosition(_hv); _hv.y += this._swimUp * this._swimW; b.pelvis.parent.worldToLocal(_hv); b.pelvis.position.copy(_hv); b.pelvis.updateMatrixWorld(true);
    } else this._swimUp = null;
    // the hips turned toward the way of travel (and into a strike)
    var psi = this._warp * mW * free + (this._hipYaw || 0);
    if (Math.abs(psi) > 1e-3 && lod < 2) rotWorld(b.pelvis, _q.setFromAxisAngle(UP, psi));
    // the chest held on the aim while the hips and legs go their own way: square to it with a pistol, turned a little
    // away from it behind a rifle (the left shoulder leading), swung through it with a rifle's butt
    var cs = Math.min(1, Math.max(aimNow, gd, 0.5 * (we.low + we.pLow), this._sw * mW, we.butt)) * free * (1 - this._strikeW);
    if (cs > 0.01 && lod < 2) {
      b.upperarm_l.getWorldPosition(_hv); b.upperarm_r.getWorldPosition(_wv); _hv.sub(_wv);
      var cy = Math.atan2(-_hv.z, _hv.x), blade = (-24 * we.shoulder - 34 * we.hip - 7 * we.pAim - 10 * we.low) * D + this._buttTurn() * we.butt;
      var dy = M.clamp(M.wrap(this.root.rotation.y + blade - cy), -1.4, 1.4) * cs;
      if (Math.abs(dy) > 1e-3) { rotWorld(b.spine_01, _q.setFromAxisAngle(UP, dy * 0.3)); rotWorld(b.spine_02, _q.setFromAxisAngle(UP, dy * 0.35)); rotWorld(b.spine_03, _q.setFromAxisAngle(UP, dy * 0.35)); }
    }
    // the weight behind a weapon that is up: the chest tipped forward over the hips, more so when crouched (sitting back on
    // the heels with the back upright is how nobody shoots)
    if (lod < 2 && aimNow > 0.01) {
      b.pelvis.getWorldPosition(_hv); b.neck_01.getWorldPosition(_wv); _wv.sub(_hv);
      var tilt = Math.atan2(_wv.dot(AXF), _wv.y), dl = M.clamp((7 + 13 * this._cw) * D - tilt, -0.5, 0.6) * aimNow * free;
      if (Math.abs(dl) > 0.004) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, dl * 0.5)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, dl * 0.3)); rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, dl * 0.2)); }
    }
    // creeping (this.deep: how much lower than the clips the hips go): the back bent over, the face still up
    if (this.deep && this._cw > .01) { var dk = this._cw * free; rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, .24 * dk)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, .16 * dk)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, -.20 * dk)); if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(AXL, -.16 * dk)); }
    // lean into turns and with the pace; breathing when still
    if (lod < 2) {
      if (Math.abs(this._lean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXF, this._lean * 0.6 * free));
      if (this._limp > 0.01) { var lm = this._limp * free, lq = this._limpC; rotWorld(b.pelvis, _q.setFromAxisAngle(AXF, (-0.07 * lq + 0.01) * lm)); rotWorld(b.spine_01, _q.setFromAxisAngle(AXF, (-0.15 * lq - 0.05) * lm)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, (0.06 + 0.08 * lq) * lm)); if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(AXF, 0.13 * lq * lm)); }
      if (Math.abs(this._pitchLean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, this._pitchLean * free));
      var bk = (this.brace || 0) * free; if (bk > 0.004) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, -bk * 0.14)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, bk * 0.3)); }   // (braced: rocked back, chin down behind the iron)
      var co = (this.coil || 0) * free; if (Math.abs(co) > 0.004) {   // a throw: the chest turns the arm back and through, the eyes stay on the mark (foot.js)
        rotWorld(b.spine_01, _q.setFromAxisAngle(UP, co * 0.24)); rotWorld(b.spine_02, _q.setFromAxisAngle(UP, co * 0.24)); rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, co > 0 ? -co * 0.09 : -co * 0.3)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(UP, -co * 0.42)); }
      var gl = (this.glance || 0) * free; if (Math.abs(gl) > 0.004) { if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(UP, gl * 0.45)); if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(UP, gl * 0.55)); }   // (a look to one side, the gun staying put: foes.js)
      var gb = this._give.x * free; if (Math.abs(gb) > 0.004) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, gb * 1.3)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, -gb * 0.7)); }   // (pulling up: the back gives over the knees, the face stays up)
      var br = Math.sin(this._breath * 1.6) * 0.012 * (1 - mW) * free * Math.max(aimNow, this._cw);   // (the standing idles breathe on their own)
      if (lod === 0 && Math.abs(br) > 1e-4) rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, -br));
    }
    this._atRest(dt, free * (1 - Math.min(1, aimNow * 20)));
    // a blow still going through him: the whole back takes it, and the head, which weighs what it does, comes after
    if (this._fl > 0) {
      var jx = this._jx, jz = this._jz, nx = this._nx, nz = this._nz, jn = Math.max(1, Math.ceil(dt * 60)), jd = dt / jn;
      if (dt > 0) for (i = 0; i < jn; i++) { M.spring(jx, 0, 14, 0.42, jd); M.spring(jz, 0, 14, 0.42, jd); M.spring(nx, jx.x, 15, 0.38, jd); M.spring(nz, jz.x, 15, 0.38, jd); }
      if (Math.abs(jx.x) + Math.abs(jz.x) + Math.abs(nx.x) + Math.abs(nz.x) + (Math.abs(jx.v) + Math.abs(jz.v)) * 0.05 < 0.004) { this._fl = 0; jx.x = jx.v = jz.x = jz.v = nx.x = nx.v = nz.x = nz.v = 0; }
      for (i = 0; i < JOLT.length; i++) { rotWorld(b[JOLT[i][0]], _q.setFromAxisAngle(AXL, jz.x * JOLT[i][1])); rotWorld(b[JOLT[i][0]], _q.setFromAxisAngle(AXF, -jx.x * JOLT[i][1])); }
      if (b.Head && lod < 2) { var nf = M.clamp(nz.x - jz.x, -0.5, 0.5) * 0.6, ns = M.clamp(nx.x - jx.x, -0.5, 0.5) * 0.6; rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, nf)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXF, -ns)); rotWorld(b.Head, _q.setFromAxisAngle(AXL, nf)); rotWorld(b.Head, _q.setFromAxisAngle(AXF, -ns)); }
    }
    if (this.flex) this.flex(dt);   // (whoever owns this body turns some bones further: how the flyer's limbs swing on, bird.js)
    // aim offset over the spine, neck and head
    var aw = this.aimW * (1 - F * 0.85) * (1 - MF * 0.85);
    if (aw > 0.01 && (Math.abs(this.aimP) > 1e-3 || Math.abs(this.aimY) > 1e-3)) {
      for (i = 0; i < AY.length; i++) { bb = b[AY[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(UP, this.aimY * AY[i][1] * aw)); }
      _wv.copy(AXL).applyAxisAngle(UP, this.aimY * 0.7 * aw);
      for (i = 0; i < APW.length; i++) { bb = b[APW[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(_wv, -this.aimP * APW[i][1] * aw)); }
    }
    // the eyes on the aim: with a weapon up or the fists up the face turns to where the weapon points, wherever the chest
    // is turned; behind a rifle the neck comes forward and the cheek down onto the stock. At ease the clips' own looking
    // about is left alone, unless there is somebody to attend to (a.attend, 0..1)
    // (nor is a man standing easy between shots: the gun is down but he is still watching whoever he shot at)
    var hw = free * Math.max(aimNow, gd, we.blind, this.attend || 0, 0.9 * (this._easyW || 0)) * (1 - this._strikeW * 0.5);
    if (lod < 2 && b.Head && this._headFwd && hw > 0.01) {
      if (we.shoulder > 0.01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.26 * we.shoulder));
      var ya = this.root.rotation.y + this.aimY, wp = this.aimP - 0.04;
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _wv.set(Math.sin(ya) * Math.cos(wp), Math.sin(wp), Math.cos(ya) * Math.cos(wp));
      _q.setFromUnitVectors(_hv, _wv); var ang = 2 * Math.acos(M.clamp(Math.abs(_q.w), 0, 1)), lk = hw * (ang > 1.1 ? 1.1 / ang : 1);
      _rq.identity().slerp(_q, lk * 0.35); rotWorld(b.neck_01, _rq);
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _q.setFromUnitVectors(_hv, _wv); _rq.identity().slerp(_q, lk); rotWorld(b.Head, _rq);
      // somebody listening or talking holds the head nearly level: of a clip's leaning to one side past eight degrees or so only a little is kept
      if (this.attend > .05 && !(aimNow > .3) && this._headUp) {
        b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _pv.copy(this._headUp).applyQuaternion(_pq); _wv.set(_hv.z, 0, -_hv.x).normalize(); var rl = Math.asin(M.clamp(_pv.dot(_wv), -1, 1)), over = Math.abs(rl) - 0.14;
        if (over > 0) rotWorld(b.Head, _q.setFromAxisAngle(_hv, (rl < 0 ? -1 : 1) * over * 0.8 * hw));
      }
      if (lod === 0 && we.shoulder > 0.01) { _wv.y = 0; rotWorld(b.Head, _q.setFromAxisAngle(_wv.normalize(), 0.17 * we.shoulder)); }
    }
    // every shot rocks the shoulders back
    if (this._kick > 0.01) { _wv.copy(AXL).applyAxisAngle(UP, this.aimY); rotWorld(b.spine_03, _q.setFromAxisAngle(_wv, -0.035 * this._kick * (we.shoulder + we.hip + we.pAim))); }
    // cover, firing blind over the top: the head down behind it
    if (we.blind > 0.01 && b.Head) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.15 * we.blind)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.3 * we.blind)); }
    // (a man standing easy has his feet placed further off too, where the quality would leave them to the clip. A second after he is out of
    // the stance they are handed back to the clip, too slowly to see, and nothing more is worked out for him)
    var far = lod === 1 && !(SR.R && SR.R.q && SR.R.q.shadow);
    this._offT = this.easy || this._easyW ? 0 : (this._offT || 0) + dt; this._letLegs = far && !!this._eased && this._offT > 1;
    if (lod === 0 || (lod === 1 && (!far || this.easy || this._eased || this.brace > 0.001))) this._legs(dt, free, this.up == null ? free : (1 - Fb) * (1 - this._MN));   // (on the hills his planted feet keep to the ground through a blow too)
    if (this._eased && this._letLegs && !this._ikw) this._eased = false;
    this._strikes(dt);
    if (lod < 2 || this.held && this._d < 45) this._hands(dt); else this._handsFar();   // (a gun is held as it should be as far as anybody is shot at from)
    if (this.handAt && (lod < 2 || this._d < this.reachTo)) this._reachOut(dt);   // (reachTo: how far off somebody still keeps his hands where they belong, a man at a deck gun)
    var gu = this.moveOf('getUp');
    if (gu) {
      // (on a hill he gets up off the slope he lies on, not off a level floor through the middle of it)
      var pl = this.plane, o = this.root.position;
      if (!pl && this.up != null && SR.W.skin) {   // (read once, as he begins: a slope that was read again each picture would shift his hands under him)
        if (!gu.pl) { var h = SR.W.skin(o.x, o.z, o.y - 0.6, o.y + 0.6); if (h !== null) gu.pl = slope(o.x, o.z, h, new T.Vector2()); }
        this.plane = gu.pl || null;
      }
      this._getUpPose(gu); if (this._blendFrom) this._ragBlend(dt); this._getUpLegs(gu); this._getUpArms(gu); this._palms(); this._soles(); this.plane = pl;
    }
    this._quickest(dt);
    if (lod === 0) this._fingers(dt);
    this._fit();
    if (this.after) this.after(dt);
    if (this.face) this.face.step(dt, lod);
  };

  // ---- 4: feet. The stride stretched or shortened to the speed (stride warping), the feet held still on the ground
  // while standing (turning on the spot takes steps), feet on stairs and slopes with the hips coming down.
  var _fe = [new T.Vector3(), new T.Vector3()];
  var _ft = { l: new T.Vector3(), r: new T.Vector3() }, _fq = { l: new T.Quaternion(), r: new T.Quaternion() }, _fpl = new T.Vector3(), _fk = new T.Vector3(), _fm = new T.Vector3(), _fg = {};
  var FS = ['l', 'r'], _f0 = { l: new T.Vector3(), r: new T.Vector3() }, _f0q = { l: new T.Quaternion(), r: new T.Quaternion() }, _fdq = new T.Quaternion();
  // How the drawn ground slopes under a sole (rise per metre in x and z), from four places 10 cm about it. Over a ledge only the
  // side that is still on the same rock is believed, and no steeper than 35 degrees
  function slope(x, z, g, out) {
    var e = 0.1, i, h = SR.W.skin(x, z, g - 0.6, g + 0.6), a = [0, 0, 0, 0];
    if (h === null || Math.abs(h - g) > 0.02) return out.set(0, 0);   // (a floor or paving is under him, not the rock)
    for (i = 0; i < 4; i++) { h = SR.W.skin(x + (i === 0 ? e : i === 1 ? -e : 0), z + (i === 2 ? e : i === 3 ? -e : 0), g - 0.6, g + 0.6); a[i] = h !== null && Math.abs(h - g) < 0.13 ? (i & 1 ? g - h : h - g) / e : null; }
    out.x = a[0] === null ? a[1] || 0 : a[1] === null ? a[0] : (a[0] + a[1]) / 2; out.y = a[2] === null ? a[3] || 0 : a[3] === null ? a[2] : (a[2] + a[3]) / 2;
    var l = out.length(); if (l > 0.7) out.multiplyScalar(0.7 / l);
    return out;
  }
  var _sl = new T.Vector2(), _sn = new T.Vector3();
  // A step, not a slope, between where the body stands (ax, az, at height y) and a foot at (x, z): going there a fifth of the way at a time,
  // the ground jumps by more than any hill would. A foot past one stays on the level the body stands on. rise: the drawn rock is what counts
  function stepBetween(ax, az, x, z, y, rise) {
    for (var i = 1, last = y; i <= 5; i++) {
      var px = ax + (x - ax) * i / 5, pz = az + (z - az) * i / 5, h = SR.W.ground(px, pz, y + 0.55, 0.05, _fg).y; if (rise) h += SR.W.rise(px, h, pz, true);
      if (Math.abs(h - last) > 0.17) return true; last = h;
    }
    return false;
  }
  // A boot at a step (not a slope): how far to draw it in, so that neither its toe nor its heel is inside the face or out over the
  // empty side. at: the ankle, (dx, dz): the way the toe points, toe and heel: how far they reach, g: the level the boot stands at.
  // Back, forward or in toward him, the least that will do and no more than 32 cm; nothing where nothing will
  var _bh = [0, 0, 0, 0], _bk2 = [-0.07, 0, 0.5, 1];
  function bootClear(a, at, dx, dz, toe, heel, g, ry, rise) {
    var R = a.root.position, rx = R.x - at.x, rz = R.z - at.z, rl = Math.hypot(rx, rz) || 1;
    function bad(ox, oz) {
      var worst = 0, step = false, i;
      for (i = 0; i < 4; i++) {
        var d = i === 0 ? -heel : _bk2[i] * toe, x = at.x + ox + dx * d, z = at.z + oz + dz * d, h = SR.W.ground(x, z, ry + 0.55, 0.05, _fg).y;
        if (rise) h += SR.W.rise(x, h, z, true);
        _bh[i] = h; if (i && Math.abs(h - _bh[i - 1]) > 0.12) step = true;
        worst = Math.max(worst, h - g - 0.05, g - h - 0.11);
      }
      return (step || Math.abs(_bh[1] - g) > 0.12) && worst > 0;
    }
    if (!bad(0, 0)) return null;
    for (var k = 0.04; k < 0.33; k += 0.04) for (var j = 0; j < 3; j++) {
      var ox = (j === 0 ? -dx : j === 1 ? dx : rx / rl) * k, oz = (j === 0 ? -dz : j === 1 ? dz : rz / rl) * k;
      if (!bad(ox, oz)) return _bo.set(ox, oz);
    }
    return null;
  }
  var _bo = new T.Vector2();
  AP.dip = function (v) { this._give.v = Math.min(3.4, this._give.v + v); };   // (coming down off his feet: the knees take it, as in pulling up)
  AP._legs = function (dt, free, gfree) {
    var b = this.bones, R = this.root, ry = R.position.y, i, s;
    // what is done to the legs here comes in and goes out over a tenth of a second (off a quay, down onto one): never from one picture to the next
    var on = !(!SR.W || !b.foot_l || this.noFootIK || gfree < 0.3 || this.airborne || this.moveOf('climb') || this.moveOf('mantle') || this._letLegs), kd = this._ikd;
    this._ikw = this._snap || this._ikw == null ? (on ? 1 : 0) : M.approach(this._ikw, on ? 1 : 0, this._letLegs ? 2 : this._easyW > 0.5 ? 4 : 9, dt); var iw = M.smooth(this._ikw);
    if (!on) {
      this._easeF = 0;
      var lies = !this.tread && !!b.foot_l && !!this.moveOf('getUp');
      this._fd = null; this._ft2 = null; this._lk = null; if (iw < 0.01 || !kd) { if (!(this.tread || lies) || !b.foot_l) return; iw = 0; }
      for (i = 0; i < 2; i++) { s = FS[i]; b['foot_' + s].getWorldPosition(_ft[s]); b['foot_' + s].getWorldQuaternion(_fq[s]); if (iw) { _ft[s].addScaledVector(kd[s], iw); _fq[s].premultiply(_fdq.identity().slerp(kd['q' + s], iw)); } }
      if (!iw) { if (this._above()) this._legsTo(lies ? 0 : null); return; }
      if (this.tread || lies) this._above(); b.pelvis.getWorldPosition(_v).addScaledVector(kd.p, iw); b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true);
      this._legsTo(); return;
    }
    var mW = this._mW, snap = this._snap;
    b.pelvis.getWorldPosition(_fpl);
    for (i = 0; i < 2; i++) { s = FS[i]; b['foot_' + s].getWorldPosition(_ft[s]); b['foot_' + s].getWorldQuaternion(_fq[s]); _f0[s].copy(_ft[s]); _f0q[s].copy(_fq[s]); }
    var drop = this.deep ? -this.deep * this._cw * free : 0, changed = false, hx = 0, hz = 0;
    // standing easy (a.easy, a man who is waiting): left foot a little forward, both turned out, a shoulder's width apart
    var ez = this._easyW = snap || !this.easy && !this._easyW ? this.easy || 0 : M.approach(this._easyW || 0, this.easy || 0, 5, dt), eas;
    // (a blow or a start takes the stance away over a fifth of a second, never from one picture to the next: the feet would jump)
    var ef = free * (1 - M.smooth(mW / 0.3)); ef = this._easeF = snap || this._easeF == null ? ef : M.approach(this._easeF, ef, 5, dt); eas = this.dead ? 0 : ez * ef;
    if (eas > 0.001) {
      this._eased = true;
      // (the places are his own, not the idle clip's: its boots wander and go up on a toe, and a locked foot would keep
      // stepping after them or stay on tiptoe. How his boots sat when he began to stand up is how they stay)
      var F0 = this._flat || (this._flat = {});
      for (i = 0; i < 2; i++) {
        s = FS[i]; var side = i ? -1 : 1; b['ball_' + s].getWorldPosition(_v2).sub(_f0[s]);
        var tip = Math.atan2(_v2.y, Math.hypot(_v2.x, _v2.z)), f = F0[s] || (F0[s] = { tip: tip, y: _f0[s].y - ry });
        _v.copy(R.position).addScaledVector(AXL, side * 0.15).addScaledVector(AXF, i ? -0.07 : 0.09);
        _ft[s].x += (_v.x - _ft[s].x) * eas; _ft[s].z += (_v.z - _ft[s].z) * eas; _ft[s].y += (ry + f.y - _ft[s].y) * eas;
        _fdq.setFromAxisAngle(UP, side * 0.1 * eas); _fq[s].premultiply(_fdq); _v2.applyQuaternion(_fdq);
        _v2.y = 0; _v.crossVectors(_v2.normalize(), UP); _fq[s].premultiply(_fdq.setFromAxisAngle(_v, (f.tip - tip) * eas));
      }
      changed = true;
    } else if (!ez) this._flat = null;
    // stride warping: each foot's reach ahead of or behind the hips along the way of travel, times k
    var k = this._k, sk = (k - 1) * mW * free;
    if (Math.abs(sk) > 0.01) {
      var ya = R.rotation.y + (this.st.dir || 0); _fm.set(Math.sin(ya), 0, Math.cos(ya));
      for (i = 0; i < 2; i++) { s = FS[i]; _ft[s].addScaledVector(_fm, _fm.dot(_v.subVectors(_ft[s], _fpl)) * sk); }
      if (sk > 0) drop -= sk * 0.07;
      changed = true;
    }
    if (this._limp > 0.01) { drop -= 0.075 * this._limp * free * Math.max(0, this._limpC); var ah = 0.10 * this.hs; if (_ft.l.y - ry > ah) _ft.l.y = ry + ah + (_ft.l.y - ry - ah) * (1 - 0.6 * this._limp * free); changed = true; }
    // on the move: a foot that is down stays exactly where it came down until it lifts, whatever the blend of clips, the
    // speed or a turn would do to it (told by the ball of the foot: it is down while it is low and nearly still)
    var FP = this._fp || (this._fp = { l: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false }, r: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false } });
    var moving = M.smooth((mW - 0.3) / 0.4) * free, sp = this.st.speed || 0;
    if (dt > 0) for (i = 0; i < 2; i++) {
      s = FS[i]; var h = FP[s], bl = b['ball_' + s].getWorldPosition(_v2).add(_ft[s]).sub(b['foot_' + s].getWorldPosition(_v));
      var vel = Math.hypot(bl.x - h.a.x, bl.z - h.a.z) / dt; h.a.copy(bl);
      if (moving > 0.05 && !snap && bl.y - ry < 0.075 * this.hs && vel < 0.4 * sp + 0.12) {
        if (!h.on) { h.on = true; h.p.copy(bl).add(h.o); if (this.onStep && this._lastStep !== s) { this._lastStep = s; this.onStep(s, bl, sp); } }
        h.o.subVectors(h.p, bl); h.o.y = 0;
        if (h.o.lengthSq() > 0.032) { h.o.setLength(0.178); h.on = false; }    // left too far behind: let it go
      } else { h.on = false; h.o.multiplyScalar(snap ? 0 : Math.exp(-14 * dt)); }
      if (h.o.lengthSq() > 1e-6) { _ft[s].addScaledVector(h.o, free); changed = true; }
    }
    // standing: the feet stay where they are on the ground; one steps when it has been left 12 cm or 26 degrees out
    var lockW = (1 - M.smooth(mW / 0.3)) * free;
    if (lockW > 0.01 && !this.dead) {
      var L = this._lk, turn = 0.27 * (1 - 0.8 * this._strikeW) * (1 - 0.6 * ez);   // (in a punch the feet may turn on the spot)
      // put somewhere else (a mission start, a car door) or left far behind: take new ground at once
      if (L && (snap || Math.max(_ft.l.distanceToSquared(L.l.p), _ft.r.distanceToSquared(L.r.p)) > 0.4)) L = null;
      if (!L) L = this._lk = { l: { p: _ft.l.clone(), q: _fq.l.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, r: { p: _ft.r.clone(), q: _fq.r.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, cool: 0 };
      L.cool -= dt;
      var stepping = L.l.s >= 0 || L.r.s >= 0;
      var both = stepping && Math.max(L.l.s, L.r.s) > 0.6;
      if ((!stepping || both) && (L.cool <= 0 || both)) {
        var dl = Math.hypot(L.l.p.x - _ft.l.x, L.l.p.z - _ft.l.z) + L.l.q.angleTo(_fq.l) * turn, dr = Math.hypot(L.r.p.x - _ft.r.x, L.r.p.z - _ft.r.z) + L.r.q.angleTo(_fq.r) * turn;
        if (L.l.s >= 0) dl = 0; if (L.r.s >= 0) dr = 0;
        var far = Math.max(dl, dr), go = far > (both ? 0.22 : ez > 0.9 ? 0.06 : 0.12) ? (dl > dr ? 'l' : 'r') : null;   // (left well behind: the second foot follows before the first is down)
        if (go) { L[go].s = 0; L[go].d = M.lerp(0.3, 0.17, M.clamp((far - 0.15) / 0.25, 0, 1)); L[go].p0.copy(L[go].p); L[go].q0.copy(L[go].q); }
      }
      for (i = 0; i < 2; i++) {
        s = FS[i]; var f = L[s], up = M.smooth((_ft[s].y - ry - 0.17 * this.hs) / 0.08);
        _fe[i].copy(_ft[s]);
        if (up > 0.99) { f.s = -1; f.p.copy(_ft[s]); f.q.copy(_fq[s]); }                // the clip has this foot well off the ground (a kick, a stamp): it is free
        else if (f.s >= 0) {
          f.s += dt / (f.d || 0.3); var u = M.smooth(Math.min(1, f.s));
          f.p.lerpVectors(f.p0, _ft[s], u); f.p.y = _ft[s].y + Math.sin(Math.PI * Math.min(1, f.s)) * 0.07; f.q.slerpQuaternions(f.q0, _fq[s], u);
          if (f.s >= 1) { f.p.copy(_ft[s]); f.q.copy(_fq[s]); f.s = -1; L.cool = 0.08; }
        } else {     // only the place and the heading are held. Height and tilt go with the pose, or a foot that was still up when the lock took hold (a landing) would stay up
          f.p.y += (_ft[s].y - f.p.y) * Math.min(1, dt * 18);
          _fdq.copy(_fq[s]).invert().premultiply(f.q); _fdq.x = _fdq.z = 0; if (_fdq.lengthSq() > 1e-4) f.q.slerp(_fdq.normalize().multiply(_fq[s]), Math.min(1, dt * 14));
        }
        _ft[s].lerp(f.p, lockW * (1 - up)); _fq[s].slerp(f.q, lockW * (1 - up));
      }
      // and the weight stays over them: the hips go most of the way with feet that are not yet where the pose has them
      hx = (_ft.l.x - _fe[0].x + _ft.r.x - _fe[1].x) * 0.35; hz = (_ft.l.z - _fe[0].z + _ft.r.z - _fe[1].z) * 0.35;
      changed = true;
    } else this._lk = null;
    // the ground under each foot (stairs, kerbs, slopes): the hips come down at most 26 cm, so on ground falling away
    // faster than a leg can follow the far foot is left a little short rather than the legs folding into a kneel
    var fd = this._fd || (this._fd = { l: 0, r: 0 }), kg = snap ? 1 : Math.min(1, dt * 16);
    var hill = this.up != null && !!SR.W.skin, lean = this.plane, ti = hill ? this._ft2 || (this._ft2 = { l: new T.Vector2(), r: new T.Vector2() }) : (this._ft2 = null);
    // (while he still lies with the hill, a.lie, his feet are most of the way there: only what is left between the lean and the ground is made up here)
    for (i = 0; i < 2; i++) {
      s = FS[i];
      var ly = lean ? lean.x * (_ft[s].x - R.position.x) + lean.y * (_ft[s].z - R.position.z) : 0, lift = _ft[s].y - ry - ly, down = hill ? 1 - M.smooth((lift - 0.13 * this.hs) / 0.1) : 0;
      var g = SR.W.ground(_ft[s].x, _ft[s].z, ry + 0.55, 0.05, _fg).y;
      // (his own feet: all the way onto what is drawn, not by the difference from a second look at what stops him, which on the rocks can be 15 cm out)
      if (this.up != null) g += SR.W.rise(_ft[s].x, g, _ft[s].z, true);
      var lv = ry - (this.sole || 0);   // (at a kerb or a stair the foot goes to it; a ledge or a face further off is not stretched up or down to)
      var off = Math.abs(g - lv);
      if (off > 0.3 || off > 0.22 && stepBetween(R.position.x, R.position.z, _ft[s].x, _ft[s].z, lv, this.up != null)) g = lv;
      var gs = g;
      var bo = this._bo || (this._bo = { l: new T.Vector2(), r: new T.Vector2() }), o = bo[s], want = null;
      if (lift < 0.13 * this.hs) {
        b['ball_' + s].getWorldPosition(_v2).sub(b['foot_' + s].getWorldPosition(_v)); var tl2 = Math.hypot(_v2.x, _v2.z);
        if (tl2 > 0.02) want = bootClear(this, _ft[s], _v2.x / tl2, _v2.z / tl2, tl2 + 0.07 * this.hs, 0.07 * this.hs, gs, ry, this.up != null);
      }
      if (snap) o.set(want ? want.x : 0, want ? want.y : 0);
      else { var ex = (want ? want.x : 0) - o.x, ez2 = (want ? want.y : 0) - o.y, el = Math.hypot(ex, ez2), most = 0.9 * dt; if (el > most) { ex *= most / el; ez2 *= most / el; } o.x += ex; o.y += ez2; }
      if (o.x * o.x + o.y * o.y > 1e-6) { _ft[s].x += o.x * free; _ft[s].z += o.y * free; changed = true; }
      g += this.sole || 0; var dd = M.clamp(g - ry - ly, -0.5, 0.5);
      if (lift > 0.25) dd *= 0.4;                          // a foot swinging high through the air mostly keeps its arc
      fd[s] += (dd - fd[s]) * (Math.abs(dd - fd[s]) > 0.12 ? kg : kg + (1 - kg) * down);   // (a boot that is down on a hill is on it now, not a moment behind him; over an edge it takes a few frames)
      if (!hill) continue;
      // and the sole lies along the slope: the boot turns about the ankle, which goes up by what that takes off its height
      slope(_ft[s].x, _ft[s].z, gs, _sl); if (lean) _sl.sub(lean); _sl.multiplyScalar(down * M.sat(gfree));
      var t = ti[s]; t.lerp(_sl, snap ? 1 : Math.min(1, dt * 16));
      var tl = t.lengthSq();
      if (tl > 1e-5) { _sn.set(-t.x, 1, -t.y).normalize(); _fq[s].premultiply(_fdq.setFromUnitVectors(UP, _sn)); _ft[s].y += 0.085 * this.hs * (Math.sqrt(1 + tl) - 1); changed = true; }
    }
    var po = Math.max(-0.26, Math.min(fd.l, fd.r, 0));
    if (Math.abs(fd.l) > 0.004 || Math.abs(fd.r) > 0.004) { _ft.l.y += fd.l; _ft.r.y += fd.r; changed = true; } else po = 0;
    // a landing dips
    for (i = 0; i < this.moves.length; i++) { var m = this.moves[i]; if (m.def.proc === 'land') { var lt = m.t / m.dur; drop -= 0.2 * m.w * (lt < 0.2 ? M.smooth(lt / 0.2) : 1 - M.smooth((lt - 0.2) / 0.8)) * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); } }
    drop -= this._give.x * free;   // (pulling up, above)
    if (this.sink) drop -= this.sink; if (this.sway) { hx += AXL.x * this.sway * free; hz += AXL.z * this.sway * free; }   // a weight coming down on a leg, and moving over it (kettle.js)
    if (this._fl > 0) { var px = this._jx.x * 0.16 * free, pz = this._jz.x * 0.16 * free; hx += AXL.x * px + AXF.x * pz; hz += AXL.z * px + AXF.z * pz; }   // (knocked: the hips go with the chest, over feet that stay)
    if (this._hipX || this._hipRoll) { hx += AXL.x * this._hipX; hz += AXL.z * this._hipX; drop -= this._hipDrop; }   // (standing at ease, above)
    if (eas > 0.001) { hx -= AXL.x * 0.035 * eas; hz -= AXL.z * 0.035 * eas; drop -= 0.008 * eas; }   // (soft knees, the weight mostly on the back leg)
    // a heavy blow on the door he holds (hatch.js): the knees give, the right foot goes back a short step and takes the weight, and comes up again
    if (this.brace > 0.001) { var br = this.brace * free; drop -= 0.17 * br; hx -= AXF.x * 0.13 * br; hz -= AXF.z * 0.13 * br; _ft.r.x -= AXF.x * 0.24 * br; _ft.r.z -= AXF.z * 0.24 * br; _ft.r.y += 0.2 * br * (1 - br) * free; changed = true; }
    // and under a throw: the throwing side's foot steps back and takes him, and the hips go back over it, then through (foot.js)
    if (this.coilStep > 0.001 || Math.abs(this.coil || 0) > 0.001) { var cs = M.smooth(this.coilStep || 0) * free, cw = (this.coil || 0) * free, ch = cw > 0 ? -0.09 * cw : -0.11 * cw; drop -= 0.07 * cs; hx += AXF.x * ch; hz += AXF.z * ch; _ft.l.x -= AXF.x * 0.3 * cs; _ft.l.z -= AXF.z * 0.3 * cs; _ft.l.y += 0.24 * cs * (1 - cs); changed = true; }
    drop = drop * free + po * gfree; drop = Math.max(-0.45, drop);   // (the hips go down to the lower boot whatever the arms are at)
    if (iw < 0.999) { drop *= iw; hx *= iw; hz *= iw; for (i = 0; i < 2; i++) { s = FS[i]; _ft[s].lerpVectors(_f0[s], _ft[s], iw); _fdq.copy(_f0q[s]).slerp(_fq[s], iw); _fq[s].copy(_fdq); } changed = true; }
    if (!kd) kd = this._ikd = { l: new T.Vector3(), r: new T.Vector3(), p: new T.Vector3(), ql: new T.Quaternion(), qr: new T.Quaternion() };
    kd.l.subVectors(_ft.l, _f0.l); kd.r.subVectors(_ft.r, _f0.r); kd.p.set(hx, drop, hz); kd.ql.copy(_f0q.l).invert().premultiply(_fq.l); kd.qr.copy(_f0q.r).invert().premultiply(_fq.r);
    if (Math.abs(drop) > 0.002 || Math.abs(hx) + Math.abs(hz) > 0.002) { changed = true; _v.copy(_fpl); _v.x += hx; _v.z += hz; _v.y += drop; b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); }
    if (this._hipRoll) { rotWorld(b.pelvis, _q.setFromAxisAngle(AXF, this._hipRoll)); changed = true; }
    if (this._above(true)) changed = true;
    if (changed) this._legsTo();
  };
  // no toe and no heel under the floor, whatever is being mixed (a.tread: also while the pose has the legs to itself, as in a hard landing, and getting up off the ground); true if a foot had to come up
  var _gap = [0, 0];
  AP._above = function (plant) {
    for (var b = this.bones, fd = this._fd, pl = this.plane, o = this.root.position, i = 0, up = false; i < 2; i++) {
      var s = FS[i], ft = b['foot_' + s], bl = b['ball_' + s]; if (!bl) return false;
      ft.getWorldQuaternion(_fdq).invert().premultiply(_fq[s]); var t = this._ft2 && this._ft2[s], kit = this.boots;
      if (kit) {   // (a suit: the lowest point of the boot as it will be drawn, against the ground the sole stands on)
        bl.updateWorldMatrix(true, false); for (var j = 0, need = -9, ank = ft.getWorldPosition(_v2); j < kit[s].length; j++) {
          var c = kit[s][j]; _v.copy(c.p).applyMatrix4(b[c.bone].matrixWorld).sub(ank).applyQuaternion(_fdq);
          var x = _ft[s].x + _v.x, z = _ft[s].z + _v.z, gp = o.y - (this.sole || 0) + (fd ? fd[s] : 0) + (t ? t.x * _v.x + t.y * _v.z : 0) + (pl ? pl.x * (x - o.x) + pl.y * (z - o.z) : 0);
          need = Math.max(need, gp - _ft[s].y - _v.y);
        }
        _gap[i] = -need; if (need > 0.002) { _ft[s].y += need; up = true; }
        continue;
      }
      var toe = bl.getWorldPosition(_v).sub(ft.getWorldPosition(_v2)).applyQuaternion(_fdq), y = toe.y, n = (t ? t.x * toe.x + t.y * toe.z : 0) + o.y + (pl ? pl.x * (_ft[s].x - o.x) + pl.y * (_ft[s].z - o.z) : 0) - (this.rise || 0) + (fd ? fd[s] : 0) - _ft[s].y - Math.min(y - 0.006, -0.055 * this.hs);
      if (n > 0.002) { _ft[s].y += n; up = true; }
    }
    // your own boots on your feet: a clip's walk has both a finger's width off the floor as one foot takes over from the other,
    // so the lower one (and the other if it is nearly as low) is set down. Three to five centimetres and more is a stride's flight
    if (plant && this.plant) {
      var m = Math.min(_gap[0], _gap[1]), c = m * (1 - M.smooth((m - 0.035) / 0.025));
      if (c > 0.001) {
        for (i = 0; i < 2; i++) { var d = c * (1 - M.smooth((_gap[i] - m) / 0.03)); if (d > 0.001) _ft[FS[i]].y -= d; }
        // (the hips come down with it, or a leg already straight would not reach)
        b.pelvis.getWorldPosition(_v); _v.y -= c; b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); up = true;
      }
    }
    return up;
  };
  // Getting up after a knockdown, near to: hands down, a knee under him, a foot planted, then up with his feet as far apart as he
  // stands. Each part has its own times (u: 0 to 1 of the move) and places ([side, height, front] from where he will stand, for a
  // 1.8 m body). A place left as null is wherever standing has it, so the last picture is him on his feet with nothing to jump.
  // A part that keeps one place from one time to the next is planted there: it does not slide. The third number is an arc's height.
  // A foot that is drawn in passes close under the hip, and there a knee that is changing sides whips round in a picture or two: so the
  // knee goes out to the side and round while the hips come up, and the foot only goes through once there is room for the leg.
  var GU = {
    F: {   // face down: push up on both hands and back onto the knees, the right foot through, stand
      pel: [[0, [0, .15, .45]], [.16, [0, .17, .43]], [.23, [0, .3, .38]], [.31, [0, .44, .24]], [.4, [0, .57, -.03]], [.53, [0, .57, -.09]], [.68, [0, .63, -.06]], [.92, null]],
      pitch: [[0, 86], [.16, 80], [.4, 74], [.55, 34], [.68, 24], [.92, 0]], curl: [[0, 0], [.18, -18], [.4, 0], [.55, 10], [.92, 0]],
      ftl: [[0, [.14, .1, -.42]], [.62, [.14, .1, -.42]], [.9, null, .1]], ftr: [[0, [-.14, .1, -.42]], [.34, [-.14, .1, -.42]], [.62, null, .05]],
      toel: [[.62, 72], [.9, 0]], toer: [[.34, 72], [.62, 0]],
      knl: [[0, [0, -1, .35]], [.4, [0, -1, .6]], [.64, [0, -.5, 1]], [.86, [0, .3, 1]]], knr: [[0, [0, -1, .35]], [.32, [0, -1, .6]], [.51, [-.72, .23, 1.04]], [.62, [0, .42, .95]]],
      hdl: [[0, [.27, .065, .66]], [.5, [.27, .065, .66]], [.72, [.22, .66, .14]], [.92, null]], hdr: [[0, [-.27, .065, .66]], [.5, [-.27, .065, .66]], [.72, [-.22, .66, .14]], [.92, null]],
      onl: [[0, 1], [.5, 1], [.64, 0]], onr: [[0, 1], [.5, 1], [.64, 0]], out: 1
    },
    B: {   // face up: sit up on his hands, draw his feet in, the left knee under him, stand
      pel: [[0, [0, .15, -.22]], [.2, [0, .15, -.28]], [.4, [0, .17, -.36]], [.5, [0, .44, -.14]], [.6, [0, .5, -.12]], [.7, [0, .62, -.05]], [.92, null]],
      pitch: [[0, -85], [.2, -42], [.4, 8], [.6, 38], [.7, 26], [.92, 0]], curl: [[0, 0], [.2, 30], [.4, 22], [.6, 8], [.92, 0]],
      ftl: [[0, [.14, .1, .52]], [.14, [.14, .1, .52]], [.34, [.13, .1, .08], .08], [.415, [.13, .1, .08]], [.66, [.14, .1, -.46], .01], [.68, [.14, .1, -.46]], [.92, null, .12]],
      ftr: [[0, [-.14, .1, .52]], [.18, [-.14, .1, .52]], [.42, null, .08]],
      toel: [[.415, 0], [.66, 72], [.68, 72], [.9, 0]], toer: [[0, 0]],
      knl: [[0, [0, 1, .3]], [.375, [0, 1, .6]], [.445, [0, .85, .32]], [.555, [0, -.03, .8]], [.635, [0, -.5, 1]], [.68, [0, -.5, 1]], [.86, [0, .3, 1]]], knr: [[0, [0, 1, .3]], [.3, [0, 1, .6]], [.5, [0, .4, 1]]],
      hdl: [[0, [.32, .065, -.45]], [.56, [.32, .065, -.45]], [.74, [.22, .66, -.02]], [.92, null]], hdr: [[0, [-.32, .065, -.45]], [.56, [-.32, .065, -.45]], [.74, [-.22, .66, -.02]], [.92, null]],
      onl: [[0, 1], [.56, 1], [.7, 0]], onr: [[0, 1], [.56, 1], [.7, 0]], out: -1
    }
  };
  // where a track is at u: the value (nulls read as `base`) and how far up its arc
  function track(k, u, base, out) {
    var i = 0; while (i < k.length - 1 && u >= k[i + 1][0]) i++;
    var a = k[i], b = k[Math.min(i + 1, k.length - 1)], t = b[0] > a[0] ? M.smooth((u - a[0]) / (b[0] - a[0])) : 0;
    var va = a[1] == null ? base : a[1], vb = b[1] == null ? base : b[1];
    if (!out) return va + (vb - va) * t;
    var up = t; if (b[2] && b[0] > a[0]) t = M.smooth(M.clamp(((u - a[0]) / (b[0] - a[0]) - 0.15) / 0.65, 0, 1));   // (a stepping foot leaves the ground, goes, and is set down: it does not skate)
    out.set(0, 0, 0); if (va.isVector3) out.copy(va); else out.fromArray(va); _gu.copy(vb.isVector3 ? vb : _gv.fromArray(vb)); out.lerp(_gu, t); out.y += (b[2] || 0) * Math.sin(Math.PI * up);
    return out;
  }
  var _gu = new T.Vector3(), _gv = new T.Vector3(), _gb = { pel: new T.Vector3(), ftl: new T.Vector3(), ftr: new T.Vector3(), hdl: new T.Vector3(), hdr: new T.Vector3() };
  var _gt = new T.Vector3(), _gk = new T.Vector3(), _gq = new T.Quaternion(), _gfq = [new T.Quaternion(), new T.Quaternion()], _ghq = new T.Quaternion(), _gm0 = new T.Matrix4(), _gm1 = new T.Matrix4();
  var _gx = new T.Vector3(), _gy = new T.Vector3(), _gz = new T.Vector3();
  // a turn of the hand that lays it flat on the ground, fingers along `fwd`; on a hill along the slope `pl`, not level
  function palmDown(b, s, fwd, w, pl) {
    var hd = b['hand_' + s], mid = b['middle_01_' + s], ix = b['index_01_' + s], pk = b['pinky_01_' + s]; if (!mid || !ix || !pk) return;
    hd.getWorldPosition(_gk); mid.getWorldPosition(_gx).sub(_gk).normalize(); ix.getWorldPosition(_gy); _gy.sub(pk.getWorldPosition(_gz)).normalize();
    _gz.crossVectors(_gx, _gy).multiplyScalar(s === 'l' ? 1 : -1).normalize();   // the palm's side
    _gy.crossVectors(_gz, _gx).normalize(); _gm0.makeBasis(_gx, _gy, _gz);
    _gz.set(pl ? pl.x : 0, -1, pl ? pl.y : 0).normalize(); _gx.copy(fwd).setY(0).normalize(); _gx.addScaledVector(_gz, -_gx.dot(_gz)).normalize(); _gy.crossVectors(_gz, _gx); _gm1.makeBasis(_gx, _gy, _gz);
    _gq.setFromRotationMatrix(_gm1.multiply(_gm0.transpose()));
    hd.getWorldQuaternion(_ghq).premultiply(_gq); hd.getWorldQuaternion(_gq); setWorldQ(hd, _gq.slerp(_ghq, w));
  }
  AP._getUpPose = function (m) {
    var b = this.bones, R = this.root, hs = this.hs, pb = b.pelvis, g = GU[m.c.name === 'getUpF' ? 'F' : 'B']; if (!b.foot_l || !b.hand_l || !b.calf_l) return;
    var u = M.clamp(m.t / m.dur, 0, 1), stay = 1 - walksOff(m);
    var pl = this.plane, P0 = R.position;
    function local(o, out) { o.getWorldPosition(out).sub(P0); var x = out.dot(AXL), z = out.dot(AXF); return out.set(x / hs, out.y / hs, z / hs); }
    local(pb, _gb.pel); local(b.foot_l, _gb.ftl); local(b.foot_r, _gb.ftr);
    var iw = pl ? M.smooth(this._ikw || 0) : 0;   // (where the legs have already stood him on the slope, it is not added a second time)
    if (iw) [_gb.pel, _gb.ftl, _gb.ftr].forEach(function (v) { v.y -= iw * (pl.x * (AXL.x * v.x + AXF.x * v.z) + pl.y * (AXL.z * v.x + AXF.z * v.z)); });
    b.foot_l.getWorldQuaternion(_gfq[0]); b.foot_r.getWorldQuaternion(_gfq[1]);
    // the hips: where they are, how far the body leans over them, and the back's own bend
    var pitch = track(g.pitch, u, 0) * D * stay, curl = track(g.curl, u, 0) * D * stay;
    pb.getWorldQuaternion(_gq).premultiply(_ghq.setFromAxisAngle(AXL, pitch)); setWorldQ(pb, _gq);
    guAt(this, track(g.pel, u, _gb.pel, _gt).lerp(_gb.pel, 1 - stay), _gt); pb.parent.worldToLocal(_gt); pb.position.copy(_gt); pb.updateMatrixWorld(true);
    rotWorld(b.spine_01, _gq.setFromAxisAngle(AXL, curl * 0.5)); rotWorld(b.spine_02, _gq.setFromAxisAngle(AXL, curl * 0.5));
    // (he looks where he is going, not at the ground or the sky)
    if (b.neck_01) { var hp = M.clamp(-pitch, -1, 0.6); rotWorld(b.neck_01, _gq.setFromAxisAngle(AXL, hp * 0.4)); rotWorld(b.Head, _gq.setFromAxisAngle(AXL, hp * 0.25)); }
  };
  // How far the get-up has handed him back to his own standing (or walking) pose: over the last fifth of the move, or sooner if he walks off.
  // His hands and knees are still catching up with it then, and would make up the rest in one picture if this just stopped.
  function walksOff(m) { return m.fadeOut ? M.smooth(Math.min(1, m.fadeT / m.fadeOut)) : 0; }
  function handBack(m) { return Math.max(M.smooth(M.clamp((m.t / m.dur - 0.8) / 0.2, 0, 1)), walksOff(m)); }
  var _own = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  function keepOwn(a, b, c) { _own[0].copy(a.quaternion); _own[1].copy(b.quaternion); _own[2].copy(c.quaternion); }
  function toOwn(a, b, c, e) { if (e <= 0) return; a.quaternion.slerp(_own[0], e); b.quaternion.slerp(_own[1], e); c.quaternion.slerp(_own[2], e); a.updateMatrixWorld(true); }
  // a place in the get-up's own measure, out in the world: turned the way he faces, and up or down with the slope he gets up from
  function guAt(a, v, out) {
    var x = v.x, y = v.y, z = v.z, P0 = a.root.position, pl = a.plane, hs = a.hs; out.copy(P0).addScaledVector(AXL, x * hs).addScaledVector(AXF, z * hs); out.y += y * hs;
    if (pl) out.y += pl.x * (out.x - P0.x) + pl.y * (out.z - P0.z); return out;
  }
  // an elbow or a knee on its way round the line from its root `_gv` to its end `to`: it starts where it lay (`was`) and swings towards `pole`
  // at `most` radians a second. Changes `pole` into where it has come to. q: what is kept from one picture to the next
  function swing(q, m, was, to, pole, most) {
    _rd.subVectors(to, _gv).normalize();
    if (!q.u || q.m !== m) { q.m = m; q.t = m.t; q.s = 0; q.u = _rl.copy(was || pole).sub(_gv).clone(); }
    _ru.subVectors(pole, _gv); _ru.addScaledVector(_rd, -_ru.dot(_rd)).normalize(); _rl.copy(q.u).addScaledVector(_rd, -q.u.dot(_rd)).normalize();
    var turn = Math.acos(M.clamp(_rl.dot(_ru), -1, 1)); q.dt = Math.max(0, m.t - q.t); most *= q.dt; q.t = m.t; (q.w || (q.w = new T.Vector3())).copy(_rl);
    if (turn > most) {
      var sg = _v.crossVectors(_rl, _ru).dot(_rd) < 0 ? -1 : 1;
      if (turn > 2 && !q.s) q.s = _v.copy(_rl).applyAxisAngle(_rd, sg * turn / 2).y < 0 ? -sg : sg;   // (nearly opposite: round by the top, not through the ground)
      if (turn > 1.5 && q.s) sg = q.s;
      _ru.copy(_rl).applyAxisAngle(_rd, sg * most);
    }
    q.u.copy(_ru); pole.copy(_gv).add(_ru);
  }
  // A knee that would go into the ground on its way round goes out to the side instead. `pole` is where swing() left it, la and lb how long
  // the thigh and the shin are; only as deep as it lay when he began does it start, and that goes away in a few pictures.
  // The side it goes out to is kept as a direction in the world (q.sv): left and right of the leg's own line change places as the foot
  // passes under the hip. And it never turns faster than 14 radians a second: a knee a little in the ground is not seen, one that whips is.
  function kneeUp(a, q, m, to, pole, la, lb) {
    var P0 = a.root.position, pl = a.plane, hs = a.hs, nx = pl ? -pl.x : 0, nz = pl ? -pl.y : 0;
    _rd.subVectors(to, _gv); var d = Math.min(_rd.length(), (la + lb) * 0.999); if (d < 1e-3) return; _rd.normalize();
    var x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)); _ru.subVectors(pole, _gv); if (h < 1e-3) return;
    _rl.set(nx, 1, nz).cross(_rd); if (_rl.lengthSq() < 1e-4) return; _rl.normalize(); _v.crossVectors(_rd, _rl); var up = _v.x * nx + _v.y + _v.z * nz; if (up < 0) { _v.negate(); up = -up; }
    var c = _ru.dot(_rl), e = _ru.dot(_v), f = _gv.y + _rd.y * x - P0.y + nx * (_gv.x + _rd.x * x - P0.x) + nz * (_gv.z + _rd.z * x - P0.z) - 0.085 * hs;   // (how far over the ground the knee is with no bend to either side)
    if (q.km !== m) { q.km = m; q.lay = Math.max(0, -(f + h * e * up)); q.sv = _rl.clone().multiplyScalar(c < 0 ? -1 : 1); }
    q.lay = M.approach(q.lay, 0, 1.1, q.dt);
    var least = Math.min(1, -(f + q.lay) / (h * up)); if (e >= least) { if (Math.abs(c) > 0.2) q.sv.copy(_rl).multiplyScalar(c < 0 ? -1 : 1); return; }
    c = (_rl.dot(q.sv) < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - least * least)); _ru.copy(_rl).multiplyScalar(c).addScaledVector(_v, least);
    var turn = Math.acos(M.clamp(q.w.dot(_ru), -1, 1)), most = 14 * q.dt; if (turn > most) _ru.copy(q.w).applyAxisAngle(_rd, (_v.crossVectors(q.w, _ru).dot(_rd) < 0 ? -1 : 1) * most);
    q.u.copy(_ru); pole.copy(_gv).add(_ru);
  }
  // A limb lay rolled about its own length some other way than the get-up has it: the thigh (or upper arm) and the shin (or forearm) start
  // with the roll they had and lose it over .45 s. Where the knee and the foot are does not change.
  function rollOf(was, now, ax) { _gq.copy(now).invert().premultiply(was); var w = 2 * Math.atan2(_gq.x * ax.x + _gq.y * ax.y + _gq.z * ax.z, _gq.w); return w > Math.PI ? w - 2 * Math.PI : w < -Math.PI ? w + 2 * Math.PI : w; }
  var _roA = new T.Quaternion(), _roB = new T.Quaternion(), _roC = new T.Quaternion(), _roX = new T.Vector3(), _roY = new T.Vector3();
  function unroll(q, m, was, A, Bn, Cn) {
    var k = 1 - M.smooth(Math.min(1, m.t / 0.45)); if (!was || k <= 0) return;
    A.getWorldQuaternion(_roA); Bn.getWorldQuaternion(_roB); Cn.getWorldQuaternion(_roC);
    worldPos(Bn, _v2); _roX.copy(_v2).sub(worldPos(A, _v)).normalize(); _roY.copy(worldPos(Cn, _v)).sub(_v2).normalize();
    if (q.rm !== m) { q.rm = m; q.ra = rollOf(was[3], _roA, _roX); q.rb = rollOf(was[4], _roB, _roY); }
    setWorldQ(A, _roA.premultiply(_gq.setFromAxisAngle(_roX, q.ra * k))); setWorldQ(Bn, _roB.premultiply(_gq.setFromAxisAngle(_roY, q.rb * k))); setWorldQ(Cn, _roC);
  }
  // a hand or a foot on its way to `to`, from where it lay: 6 m a second at most. Changes `to` into where it has come to
  function carry(q, m, was, to, P0) {
    if (!q.p || q.m !== m) { q.m = m; q.t = m.t; q.p = (was || to).clone().sub(P0); }
    _gv.copy(to).sub(P0).sub(q.p); var far = _gv.length(), step = 6 * Math.max(0, m.t - q.t); if (far > step) _gv.multiplyScalar(step / far); q.p.add(_gv); q.t = m.t; to.copy(q.p).add(P0);
  }
  // the legs, once the hips are where they are: from where the knees and feet lay to where the get-up has them
  AP._getUpLegs = function (m) {
    var b = this.bones, P0 = this.root.position, g = GU[m.c.name === 'getUpF' ? 'F' : 'B'], i, s; if (!b.foot_l || !b.hand_l || !b.calf_l) return;
    var u = M.clamp(m.t / m.dur, 0, 1), was = this._guLeg, bu = was && this._blendFrom ? M.smooth(Math.max(0, this._blendT / this._blendMax)) : 0, end = handBack(m);
    var fs = this._guF || (this._guF = [{}, {}]), ks = this._guK || (this._guK = [{}, {}]);
    for (i = 0; i < 2; i++) {
      s = i ? 'r' : 'l';
      var th = b['thigh_' + s], cf = b['calf_' + s], ft = b['foot_' + s]; keepOwn(th, cf, ft);
      guAt(this, track(g['ft' + s], u, _gb['ft' + s], _gt), _gt); if (bu > 0) _gt.lerp(was[i][1], bu);
      carry(fs[i], m, was && was[i][1], _gt, P0);
      _gfq[i].premultiply(_ghq.setFromAxisAngle(AXL, track(g['toe' + s], u, 0) * D)); if (bu > 0) _gfq[i].slerp(was[i][2], bu);
      track(g['kn' + s], u, null, _gk); th.getWorldPosition(_gv); _gk.set(AXL.x * _gk.x + AXF.x * _gk.z, _gk.y, AXL.z * _gk.x + AXF.z * _gk.z).add(_gv);
      swing(ks[i], m, was && was[i][0], _gt, _gk, 8); kneeUp(this, ks[i], m, _gt, _gk, worldPos(cf, _v2).distanceTo(_gv), _v2.distanceTo(worldPos(ft, _v)));
      ikPole(th, cf, ft, _gt, _gk, 1); setWorldQ(ft, _gfq[i]); unroll(ks[i], m, was && was[i], th, cf, ft); toOwn(th, cf, ft, end);
    }
  };

  AP._getUpArms = function (m) {
    var b = this.bones, R = this.root, hs = this.hs, pl = this.plane, P0 = R.position, g = GU[m.c.name === 'getUpF' ? 'F' : 'B'], i, s; if (!b.foot_l || !b.hand_l) return;
    var u = M.clamp(m.t / m.dur, 0, 1), was = this._guArm, bu = this._blendFrom ? M.smooth(Math.max(0, this._blendT / this._blendMax)) : 0;
    var end = handBack(m);
    b.hand_l.getWorldPosition(_gb.hdl).sub(P0); b.hand_r.getWorldPosition(_gb.hdr).sub(P0);
    [_gb.hdl, _gb.hdr].forEach(function (v) { var x = v.dot(AXL), z = v.dot(AXF); v.set(x / hs, v.y / hs, z / hs); });
    for (i = 0; i < 2; i++) {
      s = i ? 'r' : 'l';
      var up = b['upperarm_' + s], lo = b['lowerarm_' + s], hd = b['hand_' + s], gun = i && this.held, on = track(g['on' + s], u, 0); keepOwn(up, lo, hd);
      var club = gun && this.held.userData.oneHandMelee;   // (a stick lies along the ground with the hand laid flat; a gun is held up off it)
      track(g['hd' + s], u, _gb['hd' + s], _gt); if (gun && !club) _gt.y += 0.14 * on;   // (what he holds does not go into the ground)
      guAt(this, _gt, _gt);
      up.getWorldPosition(_gk).addScaledVector(AXL, i ? -0.5 : 0.5).addScaledVector(AXF, -0.55 * (g.out > 0 ? 1 : 1.4)); _gk.y += 0.15;
      if (was && bu > 0) _gt.lerp(was[i][1], bu);
      carry((this._guH || (this._guH = [{}, {}]))[i], m, was && was[i][1], _gt, P0);   // (and no hand is thrown across)
      // (on his back the elbow simply goes over with the hand; on his face it would flip across the arm, so it swings round)
      if (g.out < 0) { if (was && bu > 0) _gk.lerp(was[i][0], bu); }
      up.getWorldPosition(_gv); swing((this._guE || (this._guE = [{}, {}]))[i], m, was && was[i][0], _gt, _gk, 9);
      ikPole(up, lo, hd, _gt, _gk, 1); unroll(this._guE[i], m, was && was[i], up, lo, hd);
      if (on > 0.01 && (!gun || club)) palmDown(b, s, g.out < 0 ? _gv.copy(AXL).multiplyScalar(i ? -0.8 : 0.8).addScaledVector(AXF, -0.6) : AXF, on, pl);
      toOwn(up, lo, hd, end);
    }
    if (this.held) { var gr = gripOf(this), h = b.hand_r; h.getWorldQuaternion(_gqw); h.getWorldPosition(_gpw).add(_v.copy(gr.p).applyQuaternion(_gqw)); _gqw.multiply(gr.q); this.held.quaternion.copy(_rq.copy(R.quaternion).invert()).multiply(_gqw); this.held.position.copy(R.worldToLocal(_v.copy(_gpw))); this.held.updateMatrixWorld(true); }
  };

  // How far a part is lifted clear of the ground while he gets up. The depth it already lay at goes away over a few pictures, never all at
  // once; any deeper than that it does not go at all, and it is let down again gently.
  function lifted(a, k, need) {
    var m = a.moveOf('getUp'), L = a._guL || (a._guL = {}); need = Math.max(0, need); if (!m) return need; if (L.m !== m) { a._guL = L = { m: m }; }
    var q = L[k] || (L[k] = { v: 0, lay: need, t: m.t }), dt = Math.max(0, m.t - q.t); q.t = m.t;
    q.lay = M.approach(q.lay, 0, 1.1, dt); need = Math.max(0, need - q.lay); q.v = need > q.v ? need : M.approach(q.v, need, 1.1, dt); return q.v;
  }
  // (the blend out of the ragdoll can swing a foot down into the ground on its way: the leg bends to keep it on top)
  AP._soles = function () {
    var b = this.bones, P0 = this.root.position, pl = this.plane, hs = this.hs, pb = b.pelvis;
    function on(p) { return P0.y + (pl ? pl.x * (p.x - P0.x) + pl.y * (p.z - P0.z) : 0); }
    if (b.calf_l && (this._blendFrom || this._guL && this._guL.pel && this._guL.pel.v > 0)) {   // (halfway between the two poses the hips and knees are lifted clear as well)
      var low = 0, k; pb.getWorldPosition(_gt); low = Math.max(0, on(_gt) + 0.15 * hs - _gt.y);
      for (k = 0; k < 2; k++) { b[k ? 'calf_r' : 'calf_l'].getWorldPosition(_gv); low = Math.max(low, on(_gv) + 0.085 * hs - _gv.y); }
      low = lifted(this, 'pel', this._blendFrom ? Math.min(low, 0.09) : 0); if (low > 0.001) { _gt.y += low; pb.parent.worldToLocal(_gt); pb.position.copy(_gt); pb.updateMatrixWorld(true); }
    }
    for (var i = 0; i < 2; i++) {
      var s = i ? 'r' : 'l', th = b['thigh_' + s], cf = b['calf_' + s], ft = b['foot_' + s], ball = b['ball_' + s]; if (!th || !ft || !ball) continue;
      ft.getWorldPosition(_gt); ball.getWorldPosition(_gv); var gy = P0.y + (pl ? pl.x * (_gt.x - P0.x) + pl.y * (_gt.z - P0.z) : 0), need = Math.max(gy + 0.095 * hs - _gt.y, gy + 0.038 * hs - _gv.y);
      need = lifted(this, 'f' + s, need); if (need > 0.001) { _gt.y += need; cf.getWorldPosition(_gk); ft.getWorldQuaternion(_gq); ikPole(th, cf, ft, _gt, _gk, 1); setWorldQ(ft, _gq); }
      var up = b['upperarm_' + s], lo = b['lowerarm_' + s], hd = b['hand_' + s], tip = b['middle_03_' + s]; if (!up || !hd || !tip) continue;
      hd.getWorldPosition(_gt); tip.getWorldPosition(_gv); need = Math.max(on(_gt) + 0.06 * hs - _gt.y, on(_gv) + 0.035 * hs - _gv.y);   // (each against the ground under itself: on a slope the fingers may lie well below the wrist)
      need = lifted(this, 'h' + s, need); if (need > 0.001) { _gt.y += need; lo.getWorldPosition(_gk); hd.getWorldQuaternion(_gq); ikPole(up, lo, hd, _gt, _gk, 1); setWorldQ(hd, _gq); }
    }
  };

  // pushing himself up off the ground: no hand goes into it
  AP._palms = function () {
    for (var b = this.bones, y0 = this.root.position.y, hs = this.hs, i = 0; i < 2; i++) {
      var s = FS[i], up = b['upperarm_' + s], lo = b['lowerarm_' + s], hd = b['hand_' + s], kn = b['middle_01_' + s]; if (!hd) return;
      hd.getWorldPosition(_v2); var pl = this.plane, o = this.root.position, gy = y0 + (pl ? pl.x * (_v2.x - o.x) + pl.y * (_v2.z - o.z) : 0), n = gy + 0.045 * hs - _v2.y; if (kn) { kn.getWorldPosition(_v); n = Math.max(n, y0 + (pl ? pl.x * (_v.x - o.x) + pl.y * (_v.z - o.z) : 0) + 0.025 * hs - _v.y); } n = lifted(this, 'p' + s, n); if (n < 0.001) continue;
      _v2.y += n; hd.getWorldQuaternion(_fdq); lo.getWorldPosition(_fk); _v.subVectors(_fk, up.getWorldPosition(_v)).normalize(); _fk.addScaledVector(_v, 0.3); _fk.y = Math.max(_fk.y, gy + 0.08); ikPole(up, lo, hd, _v2, _fk, 1); setWorldQ(hd, _fdq);
    }
  };
  // both legs bent so that the feet are at _ft, turned as in _fq (fwd: how far the knees are turned to the front; none for somebody on the ground)
  AP._legsTo = function (fwd) {
    if (fwd == null) fwd = 0.35;
    for (var b = this.bones, i = 0, s; i < 2; i++) {
      s = FS[i]; var th = b['thigh_' + s], cf = b['calf_' + s], ft = b['foot_' + s];
      // the knee keeps the way it was bending (out to the side in a wide crouch), turned a little forward
      th.getWorldPosition(_v); ft.getWorldPosition(_v2); _v.add(_v2).multiplyScalar(0.5);
      cf.getWorldPosition(_fk); _v2.subVectors(_fk, _v); if (_v2.lengthSq() < 1e-6) _v2.set(0, 0, 0);
      _v2.normalize().addScaledVector(AXF, fwd).normalize(); _fk.addScaledVector(_v2, 0.5);
      ikPole(th, cf, ft, _ft[s], _fk, 1);
      setWorldQ(ft, _fq[s]);
    }
  };

  // ---- 5: strikes reaching a victim, the stomp, two hands on a bat
  var _sp = new T.Vector3(), _sh = new T.Vector3(), _se = new T.Vector3(), _st = new T.Vector3(), _sq = new T.Quaternion();
  AP._strikes = function (dt) {
    var b = this.bones; this._twoW = 0;
    if (this.dead || !b.upperarm_r) return;
    var hs = this.hs, rq = this.root.quaternion;
    for (var i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def, w = m.env; if (w < 0.01) continue;
      if (d.proc === 'stomp') {
        // knee up, then the heel driven down in front with the weight going onto it (onto a body on the ground when there
        // is one): the hips go down and over it, and the other leg bends to let them
        var u = m.t, k1 = M.smooth(u / 0.2) * (1 - M.smooth((u - 0.5) / 0.2)) * w, dn = M.clamp((u - 0.22) / 0.09, 0, 1); dn *= dn;
        _sp.set(-0.1 * hs, 0.44 * hs, 0.26 * hs).applyQuaternion(rq).add(this.root.position);
        _sh.set(-0.1 * hs, 0.105 * hs, 0.36 * hs).applyQuaternion(rq).add(this.root.position);
        if (this.strikeAt && Math.hypot(this.strikeAt.x - this.root.position.x, this.strikeAt.z - this.root.position.z) < 0.62 * hs) _sh.set(this.strikeAt.x, this.strikeAt.y + 0.2, this.strikeAt.z);
        _sp.lerp(_sh, dn);
        b.foot_l.getWorldPosition(_st); b.foot_l.getWorldQuaternion(_sq); b.calf_l.getWorldPosition(_se).addScaledVector(AXF, 0.5);
        b.pelvis.getWorldPosition(_v).addScaledVector(AXF, 0.15 * hs * dn * k1).addScaledVector(UP, -0.12 * hs * dn * k1);
        b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true);
        ikPole(b.thigh_l, b.calf_l, b.foot_l, _st, _se, 1); setWorldQ(b.foot_l, _sq);
        rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, (0.12 + 0.22 * dn) * k1));
        b.thigh_r.getWorldPosition(_se).addScaledVector(AXF, 1).addScaledVector(UP, 0.4);
        ikPole(b.thigh_r, b.calf_r, b.foot_r, _sp, _se, k1);
        continue;
      }
      // the striking limb onto a victim in reach around the contact
      if (this.strikeAt && d.hit && (d.hand || d.foot)) {
        var hm = contactT(d), rw = M.smooth((m.t - (hm - 0.12)) / 0.12) * (1 - M.smooth((m.t - d.hit[1]) / 0.14)) * w;
        if (rw > 0.01) {
          var side = (d.hand || d.foot) === 'l' ? (m.side < 0 ? 'r' : 'l') : (m.side < 0 ? 'l' : 'r'), leg = !!d.foot;
          _sh.copy(this.strikeAt); if (leg) _sh.y -= 0.35 * hs; if (m.name === 'stab') _sh.y -= 0.25 * hs;
          var end = b[(leg ? 'foot_' : 'hand_') + side]; end.getWorldPosition(_sp);
          var dd = _sp.distanceTo(_sh);
          if (dd < 0.55) {
            var a0 = b[(leg ? 'thigh_' : 'upperarm_') + side], a1 = b[(leg ? 'calf_' : 'lowerarm_') + side];
            b[(leg ? 'calf_' : 'lowerarm_') + side].getWorldPosition(_se);   // keep the elbow / knee's own bend
            _v.subVectors(_se, a0.getWorldPosition(_v2)).normalize(); _se.addScaledVector(_v, 0.3);
            ikPole(a0, a1, end, _sh, _se, rw * M.clamp(1.4 - dd * 1.6, 0, 1));
          }
        }
      }
      if (d.two) this._twoW = Math.max(this._twoW, w);
    }
  };
  // The butt of a long gun swung across from the right (gunButt): where the grip is (from the right shoulder, character
  // frame [x left, y up, z forward], m on a 1.8 m body), where the barrel points and how far the chest is turned
  // (degrees, + left) at each moment: wound up by the hip, across at the contact, through, and back to low ready.
  var BUTT = [[0, 0.03, -0.27, 0.12, 0.45, -0.3, 0.8, -15], [0.13, -0.05, -0.24, 0.02, 0.5, 0.12, 0.85, -34], [0.22, 0.12, -0.03, 0.42, 0.95, 0.06, -0.3, 30], [0.32, 0.22, -0.04, 0.38, 0.85, 0, -0.52, 38], [0.6, 0.05, -0.28, 0.18, 0.45, -0.55, 0.7, -10]], _bk = [];
  function buttAt(t) {
    var j = 0; while (j < BUTT.length - 2 && t > BUTT[j + 1][0]) j++;
    var a = BUTT[j], c = BUTT[j + 1], u = M.clamp((t - a[0]) / (c[0] - a[0]), 0, 1); u = j === 1 ? u * u : M.smooth(u);   // (it lands at full speed)
    for (var i = 1; i < 8; i++) _bk[i] = a[i] + (c[i] - a[i]) * u;
    return _bk;
  }
  AP._buttTurn = function () { var m = this.moveOf('gunButt'); return m ? buttAt(m.t)[7] * D : 0; };
  // ---- 6: the weapon and the hands
  // The weapon in the right hand: its frame (X its left, Y up, Z the barrel, origin at the grip) in the hand bone's
  // own frame, from the shape of the hand: along it (the wrist to the middle knuckle), the knuckle line (pinky to
  // index) and the palm. A pistol grip lies along the knuckle line inside the curled fingers, the barrel along the
  // hand tipped 18 degrees toward the thumb (a pistol's grip angle; 22 for a rifle's); a bat, bar or knife handle
  // runs through the fist and out past the thumb, angled a little toward the fingers. Worked out once per body.
  var GRIPS = {};
  function grips(kind) {
    if (GRIPS[kind]) return GRIPS[kind];
    var g = palmOf(kind, 'r'), fd = g.fd, kn = g.kn, palm = g.palm, len = g.len;
    var centre = fd.clone().multiplyScalar(len * GRIP_AT[0]).addScaledVector(palm, GRIP_AT[1]).addScaledVector(kn, GRIP_AT[2]);
    function frame(z, y) {
      var x = new T.Vector3().crossVectors(y, z).normalize(), yy = new T.Vector3().crossVectors(z, x).normalize();
      var q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, yy, z));
      return { q: q, qi: q.clone().invert(), p: centre.clone() };
    }
    function tilt(a, from, to) { return from.clone().multiplyScalar(Math.cos(a)).addScaledVector(to, Math.sin(a)); }
    return (GRIPS[kind] = {
      pistol: frame(tilt(GRIP_RAKE[0] * D, fd, kn), tilt(GRIP_RAKE[0] * D, kn, fd.clone().negate())),
      long: frame(tilt(GRIP_RAKE[1] * D, fd, kn), tilt(GRIP_RAKE[1] * D, kn, fd.clone().negate())),
      melee: frame(tilt(GRIP_RAKE[2] * D, kn, fd), tilt(GRIP_RAKE[2] * D, fd, kn.clone().negate()))
    });
  }
  var GRIP_AT = [0.8, 0.03, -0.01], GRIP_RAKE = [18, 22, 30];
  C._grips = function () { GRIPS = {}; };   // (tuning: GRIP_AT / GRIP_RAKE edited from the console take effect after this)
  C.GRIP_AT = GRIP_AT; C.GRIP_RAKE = GRIP_RAKE;
  function gripOf(a) { var g = grips(a.body), h = a.held; return !h ? g.long : h.userData.oneHandMelee ? g.melee : h.userData.oneHand ? g.pistol : g.long; }

  var _Sr = new T.Vector3(), _af = new T.Vector3(), _ar = new T.Vector3(), _au = new T.Vector3(), _ro = new T.Vector3();
  var _mp = new T.Vector3(), _mq = new T.Quaternion(), _me = new T.Vector3(), _ap = new T.Vector3(), _aq = new T.Quaternion(), _ae = new T.Vector3();
  var _hp = new T.Vector3(), _hq = new T.Quaternion(), _gpw = new T.Vector3(), _gqw = new T.Quaternion(), _lt = new T.Vector3(), _lp = new T.Vector3(), _ld = new T.Vector3();
  function rv(rq, x, y, z, out) { return out.set(x, y, z).applyQuaternion(rq); }
  // how far a long gun's butt is behind its grip (m), measured once
  function buttOf(h) {
    if (!h) return 0.28; if (h.userData.butt) return h.userData.butt;
    var z = 0, iv = new T.Matrix4(), bx = new T.Box3(); h.updateMatrixWorld(true); iv.copy(h.matrixWorld).invert();
    h.traverse(function (o) { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(iv, o.matrixWorld)); z = Math.min(z, bx.min.z); });
    return (h.userData.butt = M.clamp(-z, 0.16, 0.36));
  }
  // where the gun is (grip point) and how it is turned, for each way of holding it; _me: the right elbow's pole
  AP._gunMode = function (k) {
    var hs = this.hs, rq = this.root.quaternion, S = _Sr, f = _af, wr = _ar, wu = _au, kk = this._kick, pistol = this._pistol;
    switch (k) {
      case 'shoulder':   // the butt in the pocket of the shoulder, the elbow down and out
        _mp.copy(S).addScaledVector(f, buttOf(this.held) + (0.05 - 0.035 * kk) * hs).addScaledVector(wu, (0.025 + 0.012 * kk) * hs).addScaledVector(wr, -0.05 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.1 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.4).addScaledVector(UP, -0.6).addScaledVector(f, 0.05);
        break;
      case 'hip':        // a steam lance, too heavy to shoulder: the grip hugged to the hip, the elbow behind, level along the aim
        _mp.copy(S).add(rv(rq, 0.03 * hs, -0.4 * hs, (0.07 - 0.02 * kk) * hs, _v));
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.03 * kk), wu);
        _me.copy(S).add(rv(rq, -0.3, -0.35, -0.75, _v));
        break;
      case 'low':        // low ready: the butt still near the shoulder, the muzzle down and to the left
        _mp.copy(S).add(rv(rq, 0.05 * hs, -0.28 * hs, 0.18 * hs, _v));
        gunQ(_mq, rv(rq, 0.45, -0.55, 0.7, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.2, -0.9, -0.35, _v));
        break;
      case 'port':       // running: across the chest, muzzle up
        var bob = Math.sin(this.phase * Math.PI * 4) * 0.015 * this._mW;
        _mp.copy(S).add(rv(rq, 0.06 * hs, (-0.3 + bob) * hs, 0.22 * hs, _v));
        gunQ(_mq, rv(rq, 0.55, 0.5, 0.45, _v), rv(rq, 0, 0, 1, _v2));
        _me.copy(S).add(rv(rq, -0.35, -0.8, -0.2, _v));
        break;
      case 'pAim':       // both arms out, the sights just under the eyes, a hand's breadth right of the face
        _mp.copy(S).addScaledVector(f, (0.43 - 0.05 * kk) * hs).addScaledVector(wu, (0.12 + 0.02 * kk) * hs).addScaledVector(wr, -0.09 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.16 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.35).addScaledVector(UP, -0.7);
        break;
      case 'pLow':       // both hands in front of the belt, muzzle down
        _mp.copy(S).add(rv(rq, 0.12 * hs, -0.27 * hs, 0.3 * hs, _v));
        gunQ(_mq, rv(rq, 0.05, -0.65, 0.75, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.3, -0.9, -0.1, _v));
        break;
      case 'butt':
        var bm = this.moveOf('gunButt'), bk = buttAt(bm ? bm.t : 9);
        _mp.copy(S).add(rv(rq, bk[1] * hs, bk[2] * hs, bk[3] * hs, _v));
        gunQ(_mq, rv(rq, bk[4], bk[5], bk[6], _v), rv(rq, 0, 1, 0.05, _v2));
        _me.copy(S).add(rv(rq, -0.5, -0.45, 0, _v));
        break;
      case 'reload':
        var ru = M.clamp(this.reloadU || 0, 0, 1), bell = Math.sin(Math.min(1, ru / 0.9) * Math.PI);
        if (pistol) { _mp.copy(S).add(rv(rq, 0.1 * hs, -0.15 * hs, 0.3 * hs, _v)); gunQ(_mq, rv(rq, 0.1, 0.35, 0.9, _v), rv(rq, 0, 1, 0, _v2)); }
        else { _mp.copy(S).add(rv(rq, 0.06 * hs, -0.2 * hs, 0.28 * hs, _v)); gunQ(_mq, rv(rq, 0.45, 0.15, 0.85, _v), rv(rq, 0, 1, 0, _v2)); _mq.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), -0.45 * bell)); }
        _me.copy(S).add(rv(rq, -0.4, -0.9, -0.2, _v));
        break;
      case 'blind':
        _mp.copy(S).add(rv(rq, -0.05 * hs, 0.35 * hs, 0.3 * hs, _v));
        gunQ(_mq, rv(rq, 0, 0.05, 1, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.3, -0.2, -0.3, _v));
        break;
      case 'reach':
        var r = REACH[this._reach] || REACH.hip;
        _mp.set(r.p[0] * hs, r.p[1] * hs, r.p[2] * hs).applyQuaternion(rq).add(this.root.position);
        gunQ(_mq, rv(rq, r.d[0], r.d[1], r.d[2], _v), rv(rq, r.u[0], r.u[1], r.u[2], _v2));
        _me.copy(S).add(rv(rq, -0.4, -0.9, -0.3, _v));
        break;
      default:   // in the hand, as the arm swings it
        var g = gripOf(this), hb = this.bones.hand_r;
        hb.getWorldQuaternion(_mq); hb.getWorldPosition(_mp).add(_v.copy(g.p).applyQuaternion(_mq)); _mq.multiply(g.q);
        this.bones.lowerarm_r.getWorldPosition(_me);
    }
  };
  var MODES = ['shoulder', 'hip', 'low', 'port', 'pAim', 'pLow', 'reload', 'blind', 'butt', 'reach', 'hand'];
  AP._hands = function (dt) {
    var b = this.bones, held = this.held, we = this._we, rq = this.root.quaternion, hs = this.hs;
    var g = gripOf(this);
    if (held && held.userData.oneHandMelee) this._wristAim(g);
    // the aim frame
    var ay = this.root.rotation.y + this.aimY, ap = this.weaponPitch != null ? this.weaponPitch : this.aimP;
    _af.set(Math.sin(ay) * Math.cos(ap), Math.sin(ap), Math.cos(ay) * Math.cos(ap));
    _ar.crossVectors(_af, UP).normalize(); _au.crossVectors(_ar, _af).normalize();
    b.upperarm_r.getWorldPosition(_Sr);
    // the weapon's place: every way of holding it, blended by weight
    var tw = 0, n = 0, i, k, w;
    _ap.set(0, 0, 0); _ae.set(0, 0, 0); _aq.set(0, 0, 0, 0);
    if (held || we.reach > 0.01) for (i = 0; i < MODES.length; i++) {
      k = MODES[i]; w = we[k]; if (w < 0.001) continue;
      this._gunMode(k);
      _ap.addScaledVector(_mp, w); _ae.addScaledVector(_me, w);
      if (n && _aq.x * _mq.x + _aq.y * _mq.y + _aq.z * _mq.z + _aq.w * _mq.w < 0) w = -w;
      _aq.set(_aq.x + _mq.x * w, _aq.y + _mq.y * w, _aq.z + _mq.z * w, _aq.w + _mq.w * w); tw += Math.abs(w); n++;
      if (k !== 'hand') this._nonHand = true;
    }
    var off = we.hand < 0.999 && tw > 0;
    if (tw > 0) { _ap.divideScalar(tw); _ae.divideScalar(tw); _aq.normalize(); }
    if (off && held) {
      // the right hand where it holds the gun there, the wrist turned to it
      _hq.copy(_aq).multiply(g.qi); _hp.copy(g.p).applyQuaternion(_hq); _hp.subVectors(_ap, _hp);
      var wb = this._bolt >= 0 && !this._pistol ? boltPath(this._bolt / BOLT_DUR, _ap, _aq, hs, _lt) : 0;
      if (wb > 0) _hp.lerp(_lt, wb);
      ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _hp, _ae, 1);
      setHandWorld(b.lowerarm_r, b.hand_r, _hq, 1, 0.5);
      // the gun: in the hand (where the reach fell short it stays with the hand), or held still by the other hand and
      // the shoulder while the right hand works the bolt
      if (wb > 0.01) { _gpw.copy(_ap); _gqw.copy(_aq); }
      else { b.hand_r.getWorldQuaternion(_gqw); b.hand_r.getWorldPosition(_gpw).add(_v.copy(g.p).applyQuaternion(_gqw)); _gqw.multiply(g.q); }
    } else if (off && we.reach > 0.01) {
      // reaching with an empty hand (nothing to place): the hand alone
      _hq.copy(_aq).multiply(g.qi); _hp.copy(g.p).applyQuaternion(_hq); _hp.subVectors(_ap, _hp);
      ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _hp, _ae, we.reach);
    } else if (held) { _gpw.copy(_ap); _gqw.copy(_aq); }
    if (held) {
      held.quaternion.copy(_rq.copy(rq).invert()).multiply(_gqw);
      held.position.copy(this.root.worldToLocal(_v.copy(_gpw)));
      held.updateMatrixWorld(true);
    }
    // the left hand: the handguard of a long gun, the support grip of a pistol, the magazine in a reload
    var melee = held && held.userData.oneHandMelee;
    var ru = this.reloadU == null ? -1 : this.reloadU, mag = held && held.userData.mag;
    if (mag && ru < 0 && mag.userData.out) { mag.position.set(0, 0, 0); mag.visible = true; mag.userData.out = false; }
    if (held && !melee && b.upperarm_l && this.lhW > 0.02) {
      var pist = held.userData.oneHand, fore = held.userData.gripL, home = _lt;
      if (fore) {
        // on the handguard, but no further along it than leaves the elbow bent (a hand's reach less than 9/10 of the arm)
        home.copy(fore.position).add(_v.set(0.068, -0.058, -0.035)); b.upperarm_l.getWorldPosition(_lp); held.worldToLocal(_lp);
        var rch = 0.9 * this._armLen(), off2 = (home.x - _lp.x) * (home.x - _lp.x) + (home.y - _lp.y) * (home.y - _lp.y), zMax = _lp.z + Math.sqrt(Math.max(0, rch * rch - off2));
        home.z = Math.min(home.z, Math.max(zMax, Math.min(home.z, 0.16))); home.applyMatrix4(held.matrixWorld);
      }
      else home.set(0.05, 0.02, -0.062).applyMatrix4(held.matrixWorld);
      var tp = home;
      if (ru >= 0 && we.reload > 0.3) {
        // reloading: to the magazine well, down to the belt with the old one (it drops), back up with a fresh one, home
        var well = _lp, belt = _ld;
        if (mag) { if (!mag.userData.c) { mag.userData.c = new T.Box3().setFromObject(mag).getCenter(new T.Vector3()); held.worldToLocal(mag.userData.c); mag.userData.c.y -= 0.03; } well.copy(mag.userData.c); }
        else well.set(0, pist ? 0.03 : 0.02, pist ? 0.02 : 0.1);
        well.applyMatrix4(held.matrixWorld);
        belt.set(0.2 * hs, this.height * 0.56, 0.1 * hs).applyQuaternion(rq).add(this.root.position);
        var s1 = M.smooth(M.clamp(ru / 0.2, 0, 1)), s2 = M.smooth(M.clamp((ru - 0.22) / 0.2, 0, 1)), s3 = M.smooth(M.clamp((ru - 0.44) / 0.18, 0, 1)), s4 = M.smooth(M.clamp((ru - 0.7) / 0.25, 0, 1));
        _hp.copy(home).lerp(well, s1).lerp(belt, s2 * (1 - s3)).lerp(home, s4); tp = _hp;
        if (mag) {
          if (ru > 0.2 && ru < 0.62) {
            if (!mag.userData.out) { mag.userData.out = true; }
            mag.visible = ru > 0.42;      // the fresh magazine appears at the belt
            if (mag.visible) { _v.copy(tp); held.worldToLocal(_v); mag.position.copy(_v).sub(mag.userData.c); }
          } else if (mag.userData.out) { mag.userData.out = false; mag.visible = true; mag.position.set(0, 0, 0); }
        }
      }
      b.upperarm_l.getWorldPosition(_lp); _lp.add(rv(rq, 0.45, -0.9, -0.15, _v));
      ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, tp, _lp, this.lhW);
      if (!(ru >= 0 && we.reload > 0.3)) foreHand(b, held, this.lhW, !fore);
    } else if (melee && this._twoW > 0.01 && b.upperarm_l) {
      // a bat swung in both hands: the left hand on the handle just below the right
      _v.set(0, 0, 1).applyQuaternion(_gqw);
      _lt.copy(_gpw).addScaledVector(_v, -0.1 * hs);
      b.upperarm_l.getWorldPosition(_lp); _lp.add(rv(rq, 0.5, -0.6, -0.3, _v));
      ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, _lt, _lp, this._twoW);
    }
  };
  // a knife's thrust: the wrist turned so the blade goes in point first (the capture it is made from is a punch), within
  // what a wrist and forearm can give
  var _wa = new T.Vector3(), _wb = new T.Vector3(), _wq = new T.Quaternion(), _wq2 = new T.Quaternion();
  AP._wristAim = function (g) {
    for (var i = 0; i < this.moves.length; i++) {
      var m = this.moves[i]; if (!m.def.thrust || m.env < 0.01) continue;
      var h = this.bones.hand_r, p = m.t - contactT(m.def), u = p < 0 ? M.smooth(1 + p / 0.18) : 1 - M.smooth(p / 0.25);
      _wa.set(0.04, -0.08, 1).normalize().applyQuaternion(this.root.quaternion);
      h.getWorldQuaternion(_wq); _wb.set(0, 0, 1).applyQuaternion(_wq.multiply(g.q)); _wq.setFromUnitVectors(_wb, _wa);
      var ang = 2 * Math.acos(M.clamp(Math.abs(_wq.w), 0, 1));
      _wq2.identity().slerp(_wq, m.env * u * (ang > 1.9 ? 1.9 / ang : 1)); rotWorld(h, _wq2);
    }
  };
  AP._armLen = function () { return this._armL || (this._armL = (this.bones.lowerarm_l.position.length() + this.bones.hand_l.position.length())); };
  // far away: the weapon simply in the hand
  AP._handsFar = function () {
    var held = this.held; if (!held || !this.bones.hand_r) return;
    var g = gripOf(this), hb = this.bones.hand_r;
    hb.getWorldQuaternion(_gqw); hb.getWorldPosition(_gpw).add(_v.copy(g.p).applyQuaternion(_gqw)); _gqw.multiply(g.q);
    held.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gqw);
    held.position.copy(this.root.worldToLocal(_v.copy(_gpw)));
  };
  // thrown, or lying there: what the right hand held stays in it, and lies down on the floor with it instead of going through
  AP._handsLimp = function () {
    var held = this.held, bx, z, k, y; if (!held.geometry || !SR.W) return; this._handsFar(); bx = held.geometry.boundingBox || (held.geometry.computeBoundingBox(), held.geometry.boundingBox);
    held.updateMatrixWorld(true); held.getWorldPosition(_gpw); _v.set(0, 0, 1).transformDirection(held.matrixWorld);
    for (k = 0; k < 2; k++) { z = k ? bx.min.z : bx.max.z; if (Math.abs(z) < .1) continue; y = SR.W.ground(_gpw.x + _v.x * z, _gpw.z + _v.z * z, _gpw.y + .4, .3).y + .035; if (_gpw.y + _v.y * z > y) continue; _wa.copy(_v); _wa.y = M.clamp((y - _gpw.y) / z, -.98, .98); var f = Math.sqrt((1 - _wa.y * _wa.y) / Math.max(1e-6, _v.x * _v.x + _v.z * _v.z)); _wa.x *= f; _wa.z *= f; held.quaternion.premultiply(_rq.copy(this.root.quaternion).invert().multiply(_wq.setFromUnitVectors(_v, _wa)).multiply(this.root.quaternion)); _v.copy(_wa); }
  };
  // the right hand working a bolt: its point (world) at u of the cycle, and how much of the hand it takes
  function boltPath(u, gp, gq, hs, out) {
    var j = 0; while (j < BOLT.length - 2 && u > BOLT[j + 1][0]) j++;
    var a = BOLT[j], c = BOLT[j + 1], v = M.smooth(M.clamp((u - a[0]) / (c[0] - a[0]), 0, 1));
    out.set(a[1] + (c[1] - a[1]) * v, a[2] + (c[2] - a[2]) * v, a[3] + (c[3] - a[3]) * v).applyQuaternion(gq).add(gp);
    return M.smooth(u / 0.12) * (1 - M.smooth((u - 0.85) / 0.15));
  }
  // The support hand on a long gun's handguard (or a pistol's grip). The IK above only places the wrist; turned here
  // so the fingers run under the handguard and up its right side (the curl in _fingers closes them round it), the
  // index finger forward along the barrel and the thumb along its left side. Hand frame: middle_01's offset is the
  // fingers' direction, index_01 minus pinky_01 the across-the-palm one (read off the skeleton, so every body works).
  var _fhL = new T.Matrix4(), _fhW = new T.Matrix4(), _fhq = new T.Quaternion(), _fx = new T.Vector3(), _fy = new T.Vector3(), _fz = new T.Vector3(), _fa = new T.Vector3(), _fb = new T.Vector3();
  function handBasis(f, ip, out) {
    _fy.copy(f).normalize(); _fz.copy(ip).addScaledVector(_fy, -ip.dot(_fy)).normalize(); _fx.crossVectors(_fy, _fz);
    return out.makeBasis(_fx, _fy, _fz);
  }
  function foreHand(b, held, w, pistol) {
    var h = b.hand_l, mid = b.middle_01_l, ix = b.index_01_l, pk = b.pinky_01_l;
    if (!h || !mid || !ix || !pk || mid.parent !== h || w < 0.01) return;
    handBasis(_fa.copy(mid.position), _fb.subVectors(ix.position, pk.position), _fhL);
    held.getWorldQuaternion(_fhq);
    // gun frame: +X its left, +Y up, +Z along the barrel
    // a pistol: the palm flat on the left of the grip over the shooting hand's fingers, the fingers down and forward
    // round the front of it (index finger under the trigger guard), the thumb forward along the frame
    if (pistol) { _fa.set(-0.22, -0.5, 0.84).applyQuaternion(_fhq); _fb.set(0, 0.8, 0.6).applyQuaternion(_fhq); }
    else { _fa.set(-0.72, 0.42, 0.4).applyQuaternion(_fhq); _fb.set(0, 0.2, 1).applyQuaternion(_fhq); }
    handBasis(_fa, _fb, _fhW);
    _fhq.setFromRotationMatrix(_fhW.multiply(_fhL.transpose()));   // the hand's wanted world rotation
    setHandWorld(b.lowerarm_l, h, _fhq, w, 0.5);
  }
  // keep a roll, a dodge or a hard landing out of the ground: lift the body if any part of it goes under
  var ROLL_CLEAR = [['Head', 0.13], ['hand_l', 0.04], ['hand_r', 0.04], ['calf_l', 0.06], ['calf_r', 0.06], ['foot_l', 0.06], ['foot_r', 0.06], ['spine_03', 0.12], ['pelvis', 0.1]];
  AP._fit = function () {
    var fit = 0; for (var i = 0; i < this.moves.length; i++) if (this.moves[i].def.fit) fit = Math.max(fit, this.moves[i].env);
    if (fit < 0.01 || this.dead) return;
    var b = this.bones, gy = this.root.position.y, low = Infinity;
    for (i = 0; i < ROLL_CLEAR.length; i++) { var gb = b[ROLL_CLEAR[i][0]]; if (!gb) continue; gb.getWorldPosition(_v); low = Math.min(low, _v.y - ROLL_CLEAR[i][1] - gy); }
    if (low < 0) { this.model.position.y -= low * fit; this.model.updateMatrixWorld(true); if (this.held) { this.held.position.y -= low * fit; this.held.updateMatrixWorld(true); } }
  };

  // ---- 7: fingers. The capture's hands are empty, so a hand holding something was left half open round nothing. The
  // right hand closes on the grip whenever something is held (trigger finger laid along the guard; a fist round a bat
  // or a knife), the left closes on the handguard as its IK pulls it on, and bare hands close into fists for a fight.
  // Each joint is set from its rest pose, curled about its own bend axis (found once per body: the bone-local axis that
  // folds the fingertip toward the palm, or the thumb toward the middle knuckle), and blended over the clip.
  var FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'];
  var GRIP_GUN = { index: [0.3, 0.4, 0.25], middle: [1.05, 1.2, 0.8], ring: [1.1, 1.2, 0.8], pinky: [1.15, 1.15, 0.8], thumb: [0.3, 0.45, 0.35] };
  var GRIP_FIST = { index: [1.0, 1.2, 0.8], middle: [1.05, 1.2, 0.8], ring: [1.1, 1.2, 0.8], pinky: [1.15, 1.15, 0.8], thumb: [0.35, 0.55, 0.45] };
  var GRIP_PHONE = { index: [0.45, 0.4, 0.3], middle: [0.5, 0.45, 0.35], ring: [0.55, 0.5, 0.4], pinky: [0.6, 0.55, 0.4], thumb: [0.3, 0.35, 0.2] };
  var GRIP_POINT = { index: [0.05, 0.06, 0.04], middle: [0.8, 1.05, 0.7], ring: [0.95, 1.1, 0.75], pinky: [1.0, 1.1, 0.75], thumb: [0.3, 0.5, 0.35] };   // (a.points: that is a finger pointing at something)
  var GRIP_FORE = { index: [0.75, 0.9, 0.6], middle: [0.9, 1.0, 0.7], ring: [0.95, 1.0, 0.7], pinky: [1.0, 1.0, 0.7], thumb: [0.3, 0.5, 0.35] };
  var HANDS = {}, _hq2 = new T.Quaternion(), _hv2 = new T.Vector3(), _hw2 = new T.Vector3();
  var GAX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(function (a) { return new T.Vector3().fromArray(a); });
  function handRig(kind) {
    if (HANDS[kind]) return HANDS[kind];
    var tb = {}, tpl = TEMPLATES[kind], rig = { r: [], l: [] };
    tpl.traverse(function (o) { if (o.isBone) tb[o.name] = o; });
    tpl.updateMatrixWorld(true);
    ['r', 'l'].forEach(function (side) {
      var hand = tb['hand_' + side]; if (!hand) return;
      // the palm's side: across the fingers (index minus pinky) crossed with along them gives the palm of a left hand
      // and the back of a right one (the thumb sits 5 cm out on that side). A finger curls about whichever of its
      // joint's axes carries its tip furthest toward the palm.
      var hp = hand.getWorldPosition(new T.Vector3()), mid = tb['middle_01_' + side], ixb = tb['index_01_' + side], pkb = tb['pinky_01_' + side], palm = null;
      if (mid && ixb && pkb) {
        var fa = mid.getWorldPosition(new T.Vector3()).sub(hp).normalize(), ia = ixb.getWorldPosition(new T.Vector3()).sub(pkb.getWorldPosition(new T.Vector3())).normalize();
        palm = new T.Vector3().crossVectors(fa, ia).normalize().multiplyScalar(side === 'l' ? 1 : -1);
      }
      FINGERS.forEach(function (f) {
        var tip = tb[f + '_04_leaf_' + side], aim = f === 'thumb' ? tb['middle_01_' + side] : hand; if (!tip || !aim) return;
        aim.getWorldPosition(_hw2);
        var toPalm = f !== 'thumb' && palm;
        for (var j = 1; j <= 3; j++) {
          var bn = tb[f + '_0' + j + '_' + side]; if (!bn) continue;
          var q0 = bn.quaternion.clone(), best = GAX[0], bd = 1e9, t0 = tip.getWorldPosition(new T.Vector3());
          GAX.forEach(function (axis) {
            bn.quaternion.copy(q0).multiply(_hq2.setFromAxisAngle(axis, 0.9)); bn.updateMatrixWorld(true);
            tip.getWorldPosition(_hv2);
            var d = toPalm ? -_hv2.sub(t0).dot(palm) : _hv2.distanceTo(_hw2); if (d < bd) { bd = d; best = axis; }
          });
          bn.quaternion.copy(q0); bn.updateMatrixWorld(true);
          rig[side].push({ n: bn.name, f: f, j: j - 1, rest: q0, axis: best });
        }
      });
    });
    return (HANDS[kind] = rig);
  }
  function curl(bones, list, pose, w) {
    for (var i = 0; i < list.length; i++) {
      var e = list[i], bn = bones[e.n]; if (!bn) continue;
      _hq2.setFromAxisAngle(e.axis, pose[e.f][e.j]).premultiply(e.rest);
      bn.quaternion.slerp(_hq2, w);
    }
  }
  AP._fingers = function (dt) {
    var held = this.held, melee = held && held.userData.oneHandMelee, snap = this._snap;
    if (this.points) { var pr = handRig(this.body); curl(this.bones, pr[this.points.side], GRIP_POINT, this.points.w); this.bones['hand_' + this.points.side].updateMatrixWorld(true); }
    if (this.fists) { var fr = handRig(this.body); if (this.fists.r > 0.01) curl(this.bones, fr.r, GRIP_FIST, this.fists.r); if (this.fists.l > 0.01) curl(this.bones, fr.l, GRIP_FIST, this.fists.l); this.bones.hand_r.updateMatrixWorld(true); this.bones.hand_l.updateMatrixWorld(true); }
    var wr = held && !this.dead ? 1 : 0, wl = held && !melee && !this.dead ? (this.lhW || 0) : 0;
    this._gripR = snap ? wr : M.approach(this._gripR || 0, wr, 8, dt);
    this._gripL = snap ? wl : M.approach(this._gripL || 0, wl, 8, dt);
    var wf = !held && !this.dead ? this._fist : 0;
    this._fistW = snap ? wf : M.approach(this._fistW || 0, wf, 10, dt);
    var ph = false;
    if (this._gripR < 0.01 && this._gripL < 0.01 && this._fistW < 0.01 && !ph && !(melee && this._twoW > 0.01)) return;
    var rig = handRig(this.body), b = this.bones;
    if (ph) curl(b, rig.r, GRIP_PHONE, 1);
    if (this._gripR > 0.01) curl(b, rig.r, melee ? GRIP_FIST : GRIP_GUN, this._gripR);
    if (this._gripL > 0.01) curl(b, rig.l, GRIP_FORE, this._gripL);
    if (this._fistW > 0.01) { curl(b, rig.r, GRIP_FIST, this._fistW); curl(b, rig.l, GRIP_FIST, this._fistW); }
    if (melee && this._twoW > 0.01) curl(b, rig.l, GRIP_FIST, this._twoW);
    // the hand bones are children of the arms already placed: refresh what hangs below them
    b.hand_r.updateMatrixWorld(true); b.hand_l.updateMatrixWorld(true);
  };

  // the hands reach for points in the world (a.handAt): { l: { p: Vector3, w: 0..1, pole: Vector3 or null (elbow hint, character
  // frame), q: the hand's world rotation or null } , r: ... }
  // No arm turns faster than an arm can (40 degrees in a sixtieth of a second). Whatever changes over between two pictures, a gun put away, a rope let go
  // of, one way of holding on to something for another, is a quick movement that way and not a jump
  var ARMS = ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
  AP._quickest = function (dt) {
    var l = this._arms, b = this.bones, i, o, d, far = false, cap = 42 * dt, snap = this._snap || !(dt > 0); if (!b.hand_r || !b.hand_l) return; if (!l) { l = this._arms = ARMS.map(function (n) { return b[n].quaternion.clone(); }); snap = true; }
    for (i = 0; i < 6; i++) { o = b[ARMS[i]]; if (!snap) { d = 2 * Math.acos(Math.min(1, Math.abs(l[i].dot(o.quaternion)))); if (d > cap) { o.quaternion.copy(_rq2.copy(l[i]).slerp(o.quaternion, cap / d)); far = true; } } l[i].copy(o.quaternion); }
    if (far) { b.upperarm_l.updateMatrixWorld(true); b.upperarm_r.updateMatrixWorld(true); if (this.held) this._handsFar(); }
  };
  var _rp = new T.Vector3(), _rq2 = new T.Quaternion(), _rd = new T.Vector3(), _ru = new T.Vector3(), _rl = new T.Vector3();
  // the side an elbow points to swings round, it does not change over from one picture to the next when the arm passes its hint
  function elbow(m, root, a, target, pole, dt) {
    _rd.subVectors(target, a).normalize(); _ru.subVectors(pole, a).normalize(); _ru.addScaledVector(_rd, -_ru.dot(_rd)); var n = _ru.length();
    if (m.u) { _rl.copy(m.u).applyQuaternion(root.quaternion); _rl.addScaledVector(_rd, -_rl.dot(_rd)).normalize(); _ru.addScaledVector(_rl, Math.max(0, 0.35 - n)).normalize().lerp(_rl, Math.exp(-20 * dt)); }
    if (_ru.lengthSq() < 1e-6) return; _ru.normalize(); m.u = (m.u || new T.Vector3()).copy(_ru).applyQuaternion(_rq2.copy(root.quaternion).invert()); pole.copy(a).add(_ru);
  }
  AP._reachOut = function (dt) {
    for (var i = 0; i < 2; i++) {
      var s = i ? 'r' : 'l', h = this.handAt[s], m = this._rm[s]; if (!h || h.w < 0.003) { m.f = m.u = null; continue; } m.dt = dt;
      var b = this.bones, up = b['upperarm_' + s], lo = b['lowerarm_' + s], hd = b['hand_' + s], gr = i && this.held && h.tool ? gripOf(this) : null;
      up.getWorldPosition(_rp); if (h.pole) _rp.add(_v.copy(h.pole).applyQuaternion(this.root.quaternion)); else _rp.add(_v.set(i ? -0.35 : 0.35, -0.8, -0.35).applyQuaternion(this.root.quaternion));
      // (h.tool: how the thing in the hand is turned in the world; h.p is then where its grip goes)
      if (gr) { _hq.copy(h.tool).multiply(gr.qi); _hp.copy(gr.p).applyQuaternion(_hq); _hp.subVectors(h.p, _hp); elbow(m, this.root, worldPos(up, _v), _hp, _rp, dt); ikPole(up, lo, hd, _hp, _rp, h.w); setHandWorld(lo, hd, _hq, h.w, 0.5, m); }
      else { elbow(m, this.root, worldPos(up, _v), h.p, _rp, dt); ikPole(up, lo, hd, h.p, _rp, h.w); if (h.q) setHandWorld(lo, hd, h.q, h.w * (h.qw == null ? 1 : h.qw), 0.5, m); }
      if (i && this.held) { gr = gripOf(this); hd.getWorldQuaternion(_gqw); hd.getWorldPosition(_gpw).add(_v.copy(gr.p).applyQuaternion(_gqw)); _gqw.multiply(gr.q); this.held.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gqw); this.held.position.copy(this.root.worldToLocal(_v.copy(_gpw))); this.held.updateMatrixWorld(true); }
    }
  };
  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  // wet through or dry again: everybody with this body (nobody in the crowd scenes ever is)
  AP.soak = function (k) { this.root.traverse(function (o) { var s = o.isMesh && o.material && o.material.userData.soak; if (s) s.value = k; }); return this; };
  // the outline in the dark: d: which side the light is on (world), c: its colour, k: how strong (0: none)
  AP.edge = function (d, c, k) { var l = this._em; if (!l) { l = this._em = []; this.root.traverse(function (o) { var u = o.isMesh && o.material && o.material.userData; if (u && u.edge && l.indexOf(u) < 0) l.push(u); }); } l.forEach(function (u) { if (d) { u.edge.value.set(d.x, d.y, d.z, k); u.edgeC.value.copy(c); } else u.edge.value.w = 0; }); return this; };
  AP.dispose = function () { var li = C.live.indexOf(this); if (li >= 0) C.live.splice(li, 1); if (this.root.parent) this.root.parent.remove(this.root); this.root.traverse(function (o) { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); };   // the bones live in a texture of their own

  // a hand's own directions (in its bone's frame): along the fingers, across the knuckles to the index, out of the palm
  function palmOf(body, side) {
    var tb = {}; TEMPLATES[body].traverse(function (o) { if (o.isBone) tb[o.name] = o; });
    var fd = tb['middle_01_' + side].position.clone(), kn = tb['index_01_' + side].position.clone().sub(tb['pinky_01_' + side].position), len = fd.length(); fd.normalize();
    kn.addScaledVector(fd, -kn.dot(fd)).normalize();
    return { fd: fd, kn: kn, len: len, palm: new T.Vector3().crossVectors(kn, fd).normalize().multiplyScalar(side === 'l' ? -1 : 1) };
  }

  C.spawn = function (kind, opts) {
    opts = opts || {}; if (!TEMPLATES[kind]) throw new Error('no such person: ' + kind);
    var a = new Actor(kind, opts); a.soak(0); a.edge(null);
    return a;
  };
  // the turn of a hand whose fingers point along fd and whose palm faces pm (both in the world, for a.handAt's q)
  var palms = {}, _hb = new T.Matrix4(), _hx = new T.Vector3(), _hy = new T.Vector3(), _hz = new T.Vector3(), _hq1 = new T.Quaternion(); function handTurn(out, f, p) { _hz.copy(f).normalize(); _hx.crossVectors(p, _hz).normalize(); _hy.crossVectors(_hx, _hz); return out.setFromRotationMatrix(_hb.makeBasis(_hz, _hy, _hx)); }
  C.handQ = function (kind, side, fd, pm, out) { var g = palms[kind + side] || (palms[kind + side] = palmOf(kind, side)); handTurn(_hq1, g.fd, g.palm); return handTurn(out, fd, pm).multiply(_hq1.invert()); };
  C.KINDS = KINDS; C.BODIES = BODIES; C.Actor = Actor; C.palmOf = palmOf; C.setHandWorld = setHandWorld; C.setWorldQ = setWorldQ; C.ikPole = ikPole; C.MASK = MASK; C.mixUpper = mixUpper; C.gunQ = gunQ;
})();
