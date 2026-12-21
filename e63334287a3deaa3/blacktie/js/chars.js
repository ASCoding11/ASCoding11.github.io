/*
 * Characters (RP.Chars): loads the rigged people and moves them with the motion library (RP.Anim, js/anim.js).
 *
 * Assets (assets/; licences in CREDITS.md): one GLB per body (agent, tac, suit, civm1, civm2, civf1, civf2: the
 * MakeHuman-built people of tools/chars, each with two lower-detail copies), all on one skeleton, and the motion
 * library (anim.json + anim.bin, see js/anim.js).
 *
 * Actor (1 unit = 1 m, feet at the origin, facing +Z, +X is the character's left):
 *   a.root                           Group to place in the world (position = feet, rotation.y = yaw)
 *   a.drive(st)                      the locomotion input, once per frame:
 *       st.speed (m/s along the ground), st.dir (move direction relative to facing, rad, +left),
 *       st.strafe (0..1: facing the aim while moving any way vs. turning to the way of travel), st.stealth (0..1:
 *       crouched), st.sprint (0..1), st.turnRate (rad/s), st.accel (m/s^2 forward, for lean)
 *   a.setUpper(name|null, fade)      what the hands do with the weapon: holdRifle (low ready), sprintRifle (port arms),
 *                                    aimIdle / crouchAim (shouldered), aimPistol, holdPistol (both hands, low), null
 *   a.playUpper(name, {speed})       fire / firePistol / fireCrouch (recoil), boltCycle, throw
 *   a.playFull(name, {speed, fade, hold, loop}) a whole-body clip (deaths, get-ups, hit, stagger, vault, takedown,
 *                                    sitIdle, alert ...)
 *   a.move(name, {speed, side, w, stack}) a move on top of everything (punches, kicks, melee swings, roll, dodge, jump,
 *                                    land, climb, get-up, draw, holster, pick-up, swim ...): see MOVES; C.MOVES[name]
 *                                    .dur and .hit (the hit window, s) are what the combat code times blows by
 *   a.setAim(pitch, yaw)             aim offset over the spine, neck and head (rad; yaw +left)
 *   a.hold(weaponObject|null)        a weapon in the right hand (barrel +Z, up +Y, origin at the grip; userData.gripL
 *                                    is where the left hand holds a long gun)
 *   a.flinch(dirX, dirZ, k)          a quick hit reaction (world direction the hit came FROM)
 *   a.update(dt)                     advance (once per rendered frame, after drive)
 *   a.bone(name), a.head(), a.chest(), a.pelvis(): world positions for aiming, hit boxes and sight lines
 *
 * How a pose is made each frame (rebuilt December 2026, layered the way shipped third-person games do it):
 *   1 Legs and hips. An idle, or the gait for the way the body is going: walk, jog and sprint (and the crouched walk
 *     and run) blend by speed on one shared phase. Every loop starts on its left foot's strike, so blended loops stay
 *     in step, and the phase moves by the ground covered over the blended stride, so the feet keep pace with the
 *     ground: the play rate is held between 0.3 and 1.3 of the clips' own, and any speed left over lengthens or
 *     shortens the stride by leg IK (stride warping). Four directions, forward, back and the two sidesteps; between
 *     them the hips turn toward the way of travel (orientation warping) and the chest is turned back to the aim.
 *     Too fast for a sidestep, the body runs forward or back with the hips turned up to 100 degrees off the aim, as a
 *     person running across while aiming does.
 *   2 Whole-body clips over that (deaths, get-ups, hits, the vault, sitting, talking).
 *   3 The upper body takes a reference pose for what the hands are doing (a rifle aimed, a pistol aimed, a boxing
 *     guard); punches, chops, stabs and throws play their capture over the upper body only, so they work from a walk
 *     or a run, while the kick and the long-weapon swing (a baseball swing, both hands on the handle) take the whole
 *     body. Capture has no roll of the wrist, so a one-handed weapon is steered at the wrist through its swing
 *     (_wristAim), as games aim a held prop.
 *   4 The hips' turn, the chest held on the aim, lean into turns and with acceleration, a flinch, the aim offset over
 *     the spine, neck and head.
 *   5 Feet: the stride stretched or shortened, locked to the ground while standing (turning on the spot takes steps),
 *     raised or lowered to stairs and slopes with the hips coming down.
 *   6 Hands: the weapon is placed by rules for what is being done with it (shouldered on the aim line, low ready, port
 *     arms at a sprint, a pistol out in both hands, reloading, drawn from or put back in its holster); the right arm
 *     reaches it by IK and the wrist turns to it (part of the turn going into the forearm, so the wrist does not twist
 *     like a sweet wrapper), the left hand takes the handguard, and the fingers close round the grip.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, A = RP.Anim, D = Math.PI / 180;
  var C = RP.Chars = { info: { loaded: false, errors: [], bytes: 0 }, lod: [12, 30] };
  var ASSETS = 'assets/', VERSION = '1', ANIM_VERSION = '2';
  var gltf = {}, TEMPLATES = {};

  // ------------------------------------------------------------------ outfits (sRGB): which mesh, cloth colours
  var KINDS = {
    // 'real' kinds are the MakeHuman-built people (tools/chars): their own clothes textures, hair and eyes, no recolour
    agent:    { file: 'agent', meshes: ['Agent', 'AgentHair', 'AgentEyes'], lod: ['AgentLOD1', 'AgentLOD2'], h: 1.84, real: true },
    sentry:   { file: 'tac', meshes: ['Tac', 'TacHair', 'TacEyes'], lod: ['TacLOD1', 'TacLOD2'], h: 1.82, real: true },
    enforcer: { file: 'tac', meshes: ['Tac', 'TacHair', 'TacEyes'], lod: ['TacLOD1', 'TacLOD2'], h: 1.82, real: true, hw: ['cap', '#141416'] },
    elite:    { file: 'suit', meshes: ['Suit', 'SuitHair', 'SuitEyes'], lod: ['SuitLOD1', 'SuitLOD2'], h: 1.84, real: true, glasses: true },
    marksman: { file: 'tac', meshes: ['Tac', 'TacHair', 'TacEyes'], lod: ['TacLOD1', 'TacLOD2'], h: 1.82, real: true, hw: ['beanie', '#2a2b28'] },
    civm1:    { file: 'civm1', meshes: ['CivM1', 'CivM1Hair', 'CivM1Eyes'], lod: ['CivM1LOD1', 'CivM1LOD2'], h: 1.78, real: true, civ: true },
    civm2:    { file: 'civm2', meshes: ['CivM2', 'CivM2Hair', 'CivM2Eyes'], lod: ['CivM2LOD1', 'CivM2LOD2'], h: 1.76, real: true, civ: true },
    civf1:    { file: 'civf1', meshes: ['CivF1', 'CivF1Hair', 'CivF1Eyes'], lod: ['CivF1LOD1', 'CivF1LOD2'], h: 1.64, real: true, civ: true },
    civf2:    { file: 'civf2', meshes: ['CivF2', 'CivF2Hair', 'CivF2Eyes'], lod: ['CivF2LOD1', 'CivF2LOD2'], h: 1.56, real: true, civ: true }
  };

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
  C.load = function (onProgress) {
    if (C._p) return C._p;
    var seen = {}, totals = { agent: 1.78e6, tac: 1.88e6, suit: 1.68e6, civm1: 1.66e6, civm2: 1.7e6, civf1: 1.84e6, civf2: 1.38e6, anim: 6.4e5 };
    var files = []; Object.keys(KINDS).forEach(function (k) { if (files.indexOf(KINDS[k].file) < 0) files.push(KINDS[k].file); });
    function prog(n, a, b) { seen[n] = a; if (b) totals[n] = b; var x = 0, y = 0; for (var k in totals) { x += Math.min(seen[k] || 0, totals[k]); y += totals[k]; } if (onProgress) onProgress(Math.min(0.99, x / y)); }
    C._p = (window.MeshoptDecoder ? Promise.resolve() : addScript(ASSETS + 'lib/meshopt_decoder.js')).then(function () { return window.MeshoptDecoder && MeshoptDecoder.ready; })
      .then(function () {
        return Promise.all(files.map(function (n) { return loadGLB(n, prog).then(function (g) { gltf[n] = g; }); })
          .concat([A.load(ASSETS, ANIM_VERSION, function (a, b) { prog('anim', a, b); })]));
      }).then(function () {
        setupLib();
        Object.keys(KINDS).forEach(function (k) { TEMPLATES[k] = template(k); });
        C.info.loaded = true; for (var k in seen) C.info.bytes += seen[k];
        return C;
      }).catch(function (e) { C.info.errors.push(String(e && e.message || e)); throw e; });
    return C._p;
  };

  function meshName(o) { var n = o.name || ''; if (o.parent && o.parent.isGroup && o.parent.name && !o.parent.isBone) n = o.parent.name; return n.replace(/_\d+$/, ''); }
  // the library was baked on the agent, whose hips stand 1.059 m up; other bodies scale its hip motion by their own
  var REF_PELVIS = 1.059;
  function template(kind) {
    var def = KINDS[kind], g = gltf[def.file]; if (!g) return null;
    var keep = {}; def.meshes.concat(def.lod).forEach(function (n) { keep[n] = 1; });
    var root = T.SkeletonUtils.clone(g.scene), drop = [];
    root.userData.sc = 1;
    root.traverse(function (o) { if (o.isBone && o.name === 'pelvis') root.userData.sc = o.position.z / REF_PELVIS; });
    root.traverse(function (o) { if (o.isMesh && !keep[meshName(o)]) drop.push(o); });
    drop.forEach(function (o) { o.parent.remove(o); });
    root.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = true;
      o.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.5);
      // three.js culls a skinned mesh by a sphere of its own, measured once from the first pose it is drawn in: the
      // small hair and eye meshes then vanished whenever the head left that spot (a roll showed a bald, eyeless head)
      if (o.isSkinnedMesh) o.boundingSphere = o.geometry.boundingSphere.clone();
      o.userData.lod = def.lod.indexOf(meshName(o)) + 1;
      o.userData.part = /Hair/.test(o.name) ? 'hair' : /Eye/.test(o.name) ? 'eye' : 'body';
      if (o.userData.part === 'body' && o.isSkinnedMesh && !def.real) o.geometry = bodyGeo(o, def);
    });
    return root;
  }
  // Per body mesh: an 'aSkin' attribute (1 on the head and hands, from the bone weights) so the recolour shader keeps
  // skin and recolours everything else, and the military headgear removed (helmet, beret, cap: vertices weighted to
  // the head that sit outside the skull or above the hairline collapse to the head centre, so their triangles vanish;
  // the hair mesh then shows). Results cached per source geometry.
  var _bodyGeo = new Map();
  function bodyGeo(mesh, def) {
    var src = mesh.geometry, key = src.uuid + (def.hat ? 'h' : '');
    if (_bodyGeo.has(key)) return _bodyGeo.get(key);
    var g = src.clone(), sk = mesh.skeleton, bones = sk.bones;
    var idx = {}; bones.forEach(function (b, i) { idx[b.name] = i; });
    var skinB = {}; bones.forEach(function (b, i) { if (/^(Head|neck_01|hand_[lr]|(thumb|index|middle|ring|pinky)_0\d_[lr])/.test(b.name)) skinB[i] = 1; });
    var SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, P = g.attributes.position, n = P.count;
    var skin = new Float32Array(n);
    var headI = idx.Head, hp = new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[headI]).invert());
    var v = new T.Vector3(), inv = new T.Matrix4().copy(mesh.bindMatrix).invert(), removed = 0;
    // measured on these meshes (head-bone origin, y up, z forward): the face reaches r 0.14 at z > 0.07, the hair
    // r 0.144 up to y 0.12; helmets and caps stand outside that (r up to 0.166, y up to 0.24)
    var centre = new T.Vector3(hp.x, hp.y + 0.05, hp.z - 0.01).applyMatrix4(inv);
    for (var i = 0; i < n; i++) {
      var hw = 0, sw = 0;
      for (var k = 0; k < 4; k++) { var bi = SI.getComponent(i, k), w = SW.getComponent(i, k); if (skinB[bi]) sw += w; if (bi === headI) hw += w; }
      skin[i] = sw > 0.5 ? 1 : 0;
      if (!def.hat && hw > 0.5) {
        v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix).sub(hp);
        var r = Math.hypot(v.x, v.z);
        if (v.y > 0.125 || (r > 0.139 && v.z < 0.07 && v.y > -0.06) || (v.y > 0.06 && r > 0.112 && v.z < 0.075) || (v.y > -0.03 && r > 0.117 && v.z < 0.06)) { P.setXYZ(i, centre.x, centre.y, centre.z); removed++; }
      }
    }
    g.setAttribute('aSkin', new T.BufferAttribute(skin, 1));
    g.userData.removed = removed;
    _bodyGeo.set(key, g);
    return g;
  }

  // ------------------------------------------------------------------ cloth recolour shader
  // Texels that look like skin (warm: red over green over blue, fairly saturated) or very dark (eyes, boots) keep
  // their colour; the rest (uniform cloth, webbing) keeps its light and shade but takes the outfit's colour: the
  // lighter half of the cloth takes uCloth, darker straps and gear take uCloth2.
  function recolour(m, c1, c2) {
    m.userData.cols = { uCloth: { value: RP.col(c1) }, uCloth2: { value: RP.col(c2) } };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uCloth = m.userData.cols.uCloth; sh.uniforms.uCloth2 = m.userData.cols.uCloth2;
      sh.vertexShader = 'attribute float aSkin; varying float vSkin;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSkin = aSkin;');
      sh.fragmentShader = 'uniform vec3 uCloth; uniform vec3 uCloth2; varying float vSkin;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        '#include <map_fragment>',
        '{ vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));',
        '  float sat = (mx - mn) / max(mx, 1e-4);',
        '  float skin = smoothstep(0.18, 0.32, (c.r - c.b) / max(c.r, 1e-4)) * smoothstep(0.08, 0.16, (c.r - c.g) / max(c.r, 1e-4)) * step(c.b, c.g) * smoothstep(0.03, 0.08, c.r);',
        '  float l = dot(c, vec3(0.3, 0.59, 0.11));',
        '  float gear = smoothstep(0.06, 0.025, l);',
        '  vec3 cloth = mix(uCloth, uCloth2, gear) * clamp(l / 0.09, 0.35, 1.8);',
        '  diffuseColor.rgb = mix(cloth, c, clamp(vSkin * (0.4 + skin), 0.0, 1.0)); }'
      ].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'rp-cloth'; };
  }

  // Materials of the MakeHuman-built people: cloth keeps its maps (ORM: roughness in G); skin gets a soft wrap and
  // a warm subsurface tint where light falls off, so faces do not look like painted plastic; eyes are glossy.
  function realMat(m, o) {
    m.metalness = 0; if (m.metalnessMap) m.metalnessMap = null;
    if (/Skin/.test(m.name)) {
      // a little sheen (roughness under 1) shapes brow, nose and cheekbones; light scattered under the skin is a warm
      // tint on the light that actually reaches it (a lit face glows a touch warmer at the edge of the light, a face
      // in shade stays in shade), and the albedo is pulled back from the textures' orange
      m.roughness = 0.62;
      m.color.setRGB(0.93, 0.9, 0.9);
      m.onBeforeCompile = function (sh) {
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float sss = 1.0 - abs(dot(normal, normalize(vViewPosition)));',
          '  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 0.95, 0.9), sss * 0.6);',
          '  reflectedLight.indirectDiffuse *= vec3(1.03, 0.98, 0.97); }'].join('\n'));
      };
      m.customProgramCacheKey = function () { return 'rp-skin2'; };
    } else if (/Eye/.test(m.name)) { m.roughness = 0.08; }
    else {
      // cloth and hair: a soft sheen where the surface turns away from the eye, in the sky's colour, so a black
      // suit keeps its shape (lapels, sleeves, the line of the back) instead of being one dark cut-out
      m.roughness = 1;
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uRim = RP.R.rimU;
        sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float rimK = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);',
          '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
          '  reflectedLight.indirectSpecular += uRim * rimK * skyK; }'].join('\n'));
      };
      m.customProgramCacheKey = function () { return 'rp-sheen'; };
    }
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
  var _tw1 = new T.Quaternion(), _tw2 = new T.Quaternion(), _tw3 = new T.Quaternion(), _twA = new T.Vector3(), _twB = new T.Vector3();
  function setHandWorld(lo, h, want, w, k) {
    if (w <= 0.001) return;
    worldQuat(h, _tw1); _tw2.copy(want).multiply(_tw1.invert());
    if (w < 1) _tw2.slerp(_qI, 1 - w);
    if (k > 0 && lo) {
      worldPos(lo, _twA); worldPos(h, _twB); _twB.sub(_twA).normalize();
      if (_tw2.w < 0) _tw2.set(-_tw2.x, -_tw2.y, -_tw2.z, -_tw2.w);
      var d = _tw2.x * _twB.x + _tw2.y * _twB.y + _tw2.z * _twB.z;
      _tw3.set(_twB.x * d, _twB.y * d, _twB.z * d, _tw2.w).normalize();
      _tw3.slerp(_qI, 1 - k);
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
  // stand and crouch; per direction the clips in order of speed; `lat`: above this speed (m/s on the agent) a
  // sidestep cannot keep up, so the body runs forward or back with its hips turned; `rB`, `rS`: how far the back and
  // side steps may be played faster than they were captured (forward clips go to 1.3)
  var GAIT = [
    { F: ['walk', 'jog', 'sprint'], B: ['walkB'], L: ['walkL'], R: ['walkR'], lat: 1.5, rB: 1.6, rS: 1.35 },
    { F: ['crouchF', 'crouchRun'], B: ['crouchB'], L: ['crouchL'], R: ['crouchR'], lat: 1.9, rB: 1.6, rS: 1.35 }
  ];
  // the four directions: centre and half width (degrees, + left)
  var SEC = { F: [0, 50], L: [90, 40], R: [-90, 40], B: [180, 50] }, SECS = ['F', 'L', 'R', 'B'];
  function wrapDeg(a) { a %= 360; if (a > 180) a -= 360; else if (a < -180) a += 360; return a; }
  function inSec(k, a, ext) { return Math.abs(wrapDeg(a - SEC[k][0])) <= SEC[k][1] + ext; }
  // the clips (and weights) that make a speed in one direction: between the two bracketing clips by speed
  function speedBlend(names, s, out) {
    var n = names.length, c0 = A.clips[names[0]];
    if (n === 1 || s <= c0.speed) { out.push(c0, 1); return; }
    for (var i = 1; i < n; i++) {
      var a = A.clips[names[i - 1]], b = A.clips[names[i]];
      if (s <= b.speed || i === n - 1) { var u = M.clamp((s - a.speed) / (b.speed - a.speed), 0, 1); out.push(a, 1 - u, b, u); return; }
    }
  }
  var IDLES = ['idle', 'wait', 'shift'];

  // ------------------------------------------------------------------ moves
  // dur: length in the move's own time (a.move's speed scales it); hit: the window the combat code lands blows in
  // (unchanged from before, so fights play the same). A move with a clip plays it time-warped so that the clip's
  // moment of contact (`at`, s) lands a frame after the hit window opens (contactT), when the combat code deals the
  // blow: the wind-up is squeezed or stretched to reach it and the recovery to finish on time. c0/c1: the part of the clip used. mask: 'upper' plays over the upper body
  // only (the legs keep walking or running), 'full' over everything. hand/foot: the striking limb, pulled onto a
  // victim in reach (actor.strikeAt) around the contact. hips: how much of the clip's own hip turn to keep (the strikes
  // are played over hips that face forward). keepWeapon: the hands stay on the gun through it. fit: kept above the
  // ground. reach: draw and holster (where the hand goes, see REACH). in/out: fade times.
  // where a one-handed weapon points through a swing (character frame [x left, y up, z forward]): wound up, at the
  // contact, and in the follow-through. Capture records the arm well but not the roll of the wrist, so the wrist is
  // turned to these, as games aim a held prop.
  var WD = {
    overhead: [[0, 0.75, -0.65], [0, -0.3, 0.95], [0, -0.85, 0.5]],
    thrust: [[0, 0, 1], [0.05, -0.1, 1], [0, -0.1, 1]]
  };
  var MOVES = {
    jab: { dur: 0.42, hit: [0.1, 0.18], clip: 'jab', c0: 0.15, at: 0.325, c1: 0.62, mask: 'upper', hand: 'l', fist: true, hips: 0.4 },
    cross: { dur: 0.5, hit: [0.14, 0.24], clip: 'cross', c0: 0.12, at: 0.325, c1: 0.62, mask: 'upper', hand: 'r', fist: true, hips: 0.4 },
    hook: { dur: 0.6, hit: [0.2, 0.3], clip: 'hook', c0: 0.1, at: 0.38, c1: 0.78, mask: 'upper', hand: 'l', fist: true, hips: 0.4 },
    uppercut: { dur: 0.62, hit: [0.22, 0.32], clip: 'uppercut', c0: 0.2, at: 0.53, c1: 0.9, mask: 'upper', hand: 'r', fist: true, hips: 0.4 },
    kick: { dur: 0.72, hit: [0.26, 0.38], clip: 'kick', c0: 0.12, at: 0.5, c1: 1.05, mask: 'full', foot: 'r', in: 0.06 },
    runPunch: { dur: 0.55, hit: [0.14, 0.26], push: 1.2, clip: 'cross', c0: 0.12, at: 0.325, c1: 0.62, mask: 'upper', hand: 'r', fist: true },
    stomp: { dur: 0.7, hit: [0.3, 0.4], proc: 'stomp' },
    gunWhip: { dur: 0.6, hit: [0.2, 0.3], clip: 'hookR', c0: 0.1, at: 0.38, c1: 0.78, mask: 'upper', hand: 'r', hips: 0.3 },
    swing: { dur: 0.7, hit: [0.24, 0.36], clip: 'bigSwing', c0: 0.18, at: 0.575, c1: 1.0, mask: 'full', hand: 'r', two: true, in: 0.15, out: 0.2 },
    chop: { dur: 0.75, hit: [0.3, 0.4], clip: 'chop', c0: 0.05, at: 0.74, c1: 1.15, mask: 'upper', hand: 'r', hips: 0.3, wd: WD.overhead },
    bigSwing: { dur: 0.95, hit: [0.36, 0.5], clip: 'bigSwing', c0: 0.08, at: 0.575, c1: 1.1, mask: 'full', hand: 'r', two: true, in: 0.2, out: 0.25 },
    stab: { dur: 0.48, hit: [0.14, 0.22], clip: 'cross', c0: 0.12, at: 0.325, c1: 0.62, mask: 'upper', hand: 'r', wd: WD.thrust },
    _throw: { dur: 1.3, clip: 'throw', c1: 1.3, mask: 'upper', in: 0.1, out: 0.2 },
    dodge: { dur: 0.42, clip: 'dodge', clipL: 'dodgeL', c0: 0.2, c1: 1.2, mask: 'full', keepWeapon: true, fit: true, in: 0.06, out: 0.12 },
    roll: { dur: 0.62, clip: 'roll', c0: 0.05, c1: 1.2, mask: 'full', fit: true, in: 0.05, out: 0.1 },
    jump: { dur: 0.5, hold: true, proc: 'jump', keepWeapon: true, in: 0.06 },
    jumpUp: { dur: 0.5, hold: true, proc: 'jump', up: true, keepWeapon: true, in: 0.06 },
    land: { dur: 0.32, proc: 'land', keepWeapon: true, in: 0 },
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
    coverHigh: { dur: 1, hold: true },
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
  // the get-ups: which way the body lies in the first frame (pelvis to chest, rad, + left) and where its hips are
  // [x, z] (character frame), the play speed and the part used (the face-down one ends still bent over)
  var GETUP = { getUpF: { th: -1.1 * D, p0: [0.018, 0.792], speed: 2.0, end: 2.3 }, getUpB: { th: -177.1 * D, p0: [-0.012, -0.18], speed: 1.25, end: 1.53 } };
  // whole-body clips asked for by another name
  var FULL_ALIAS = {
    alert: function () { return ['talk', 'phone', 'foldArms'][Math.floor(Math.random() * 3)]; },
    sitIdle: function () { return 'drive'; },
    hit: function () { return Math.random() < 0.5 ? 'hitChest' : 'hitHead'; },
    deathCover: function () { return 'deathSlip'; }
  };
  // upper: the upper-body layers (aiming, strikes) still play over it; keep: the hands stay on the gun; wMax: how much
  // of it shows; seat: hips at the height a car seat puts them
  var FULL_META = { sitIdle: { upper: true, keep: true, seat: true }, hit: { keep: true, wMax: 0.8 } };

  // ------------------------------------------------------------------ the actor
  function Actor(kind, opts) {
    opts = opts || {};
    var def = KINDS[kind], tpl = TEMPLATES[kind];
    this.kind = kind; this.def = def;
    this.root = new T.Group();
    var model = this.model = T.SkeletonUtils.clone(tpl);
    this.root.add(model);
    var bones = this.bones = {}, meshes = this.meshes = [], lods = this.lods = [];
    var cols = opts.cols || [def.cloth, def.cloth2];
    var matCache = {};
    model.traverse(function (o) {
      if (o.isBone) bones[o.name] = o;
      if (o.isMesh) {
        var key = o.material.name;
        if (!matCache[key]) {
          var m = o.material.clone();
          if (o.userData.part === 'hair') {
            m.alphaTest = def.real ? 0.4 : 0.5; m.transparent = false; m.depthWrite = true; m.side = T.DoubleSide;
            // dark hair at roughness 0.5 mirrored the blue sky and came out navy: a soft sheen, not a gloss
            m.metalness = 0; m.roughness = 0.78; m.envMapIntensity = 0.3;
          }
          else if (def.real) realMat(m, o);
          else if (o.userData.part === 'body') { m.metalness = 0; recolour(m, cols[0], cols[1]); }
          if (m.map) m.map.anisotropy = 4;
          matCache[key] = m;
        }
        o.material = matCache[key];
        (o.userData.lod ? lods : meshes).push(o);
      }
    });
    lods.forEach(function (m) { m.visible = false; });
    // the original hair was shaped to sit under the removed helmets: the code-made headwear replaces it
    if (!def.real) meshes.forEach(function (m) { if (m.userData.part === 'hair') { m.visible = false; m.userData.off = true; } });
    this.lodLevel = 0;
    this.height = def.h; this.hs = def.h / 1.8;
    this.sc = tpl.userData.sc || 1;
    this.jb = A.bones.map(function (n) { return bones[n] || null; });
    this.P = A.pose(); this.T1 = A.pose(); this.T2 = A.pose();
    this._seatH = 0.63 * this.hs * 1.04 / this.sc;
    this.st = { speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 };
    this.phase = Math.random(); this._idleN = def.civ ? IDLES[Math.floor(Math.random() * 3)] : 'idle'; this._idleT = Math.random() * 3;
    this._cw = 0; this._sw = 0; this._spw = 0; this._mW = 0; this._sec = 'F'; this._secW = { F: 1, L: 0, R: 0, B: 0 }; this._warp = 0; this._k = 1; this._rate = 1; this._fast = false; this._gl = [];
    this._lean = 0; this._pitchLean = 0; this._breath = Math.random() * 6;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.fulls = []; this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._upperName = null; this._upFade = 0.2;
    this._mode = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1 };
    this._we = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1, reach: 0 };
    this._flinch = new T.Vector3(); this._fl = 0; this._kickT = 9; this._kickK = 1; this._kick = 0; this._bolt = -1; this._boltSp = 1;
    this.visibleFlag = true; this.rag = null;
    // which way the face looks in the head bone's own frame, from the rest pose (looking along the body's forward)
    if (this.bones.Head) {
      this.root.updateMatrixWorld(true);
      var hq0 = this.bones.Head.getWorldQuaternion(new T.Quaternion()), rq0 = this.root.getWorldQuaternion(new T.Quaternion());
      this._headFwd = new T.Vector3(0, 0, 1).applyQuaternion(rq0).applyQuaternion(hq0.invert()).normalize();
    }
    this._snap = true; this.update(0); this._snap = false;
    this._fresh = 3;
  }
  var AP = Actor.prototype;
  AP.bone = function (n) { return this.bones[n]; };
  AP.drive = function (st) { for (var k in st) this.st[k] = st[k]; return this; };

  // what the hands do with the weapon (see the header); fade: seconds to change over
  AP.setUpper = function (name, fade) { if (this._upperName === name) return; this._upperName = name; this._upFade = fade == null ? 0.2 : fade; };
  // one-shots over the upper body: a shot's recoil, working a bolt, throwing; returns how long it takes (s)
  AP.playUpper = function (name, o) {
    o = o || {}; var sp = o.speed || 1;
    if (/^fire/.test(name)) { this._kickT = 0; this._kickK = /Pistol/.test(name) ? 1.25 : 1; return 0.2 / sp; }
    if (name === 'boltCycle') { this._bolt = 0; this._boltSp = sp; return BOLT_DUR / sp; }
    if (name === 'throw') { var m = this.move('_throw', { stack: true, speed: sp }); return m ? m.dur / sp : 0; }
    return 0;
  };
  AP.playFull = function (name, o) {
    o = o || {};
    var cn = FULL_ALIAS[name] ? FULL_ALIAS[name]() : name, c = A.clips[cn]; if (!c) return 0;
    var fade = o.fade == null ? 0.15 : o.fade, sp = o.speed || 1, meta = FULL_META[name] || {}, wm = meta.wMax || 1;
    this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / Math.max(0.01, fade); });
    this.fulls.push({ name: name, c: c, t: o.start || 0, speed: sp, w: fade === 0 ? wm : 0, target: wm, rate: wm / Math.max(0.01, fade), hold: !!o.hold, loop: !!o.loop,
      outFade: o.outFade || 0.25, upper: !!meta.upper, keep: !!meta.keep, ph: meta.seat ? this._seatH : null });
    this.fullName = name;
    return c.dur / sp;
  };
  AP.stopFull = function (fade) { this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / (fade || 0.25); }); this.fullName = null; };
  AP.move = function (name, o) {
    var def = MOVES[name]; if (!def) return null;
    o = o || {};
    if (!o.stack) this.moves = this.moves.filter(function (m) { return m.hold && m.name !== name; });
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0, fadeT: 0, dur: def.dur, env: 0 };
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
    // hit FROM direction (world): bend away from it
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    var lx = fx * c - fz * s, lz = fx * s + fz * c;
    this._flinch.set(lx, 0, lz).normalize().multiplyScalar(Math.min(1, k)); this._fl = 1;
  };
  // the ragdoll takes over: drop every layer
  AP.resetAnim = function () { this.fulls = []; this.moves = []; this._upperName = undefined; this._blendFrom = null; this._lk = null; this._bolt = -1; };
  // The ragdoll lets go (RP.Rag.release): the get-up clip for how the body lies (face up or face down) is lined up with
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
    var clip = _gf.y > 0 ? 'getUpB' : 'getUpF', g = GETUP[clip];
    var yaw = Math.atan2(_gc.x, _gc.z) - g.th, c = Math.cos(yaw), s = Math.sin(yaw), x = g.p0[0] * this.sc, z = g.p0[1] * this.sc;
    this._getUp = clip;
    this._blendFrom = snap; this._blendT = this._blendMax = 0.5;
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
  // head: where the head comes to rest (character frame, x its left, z forward), from the clips themselves.
  var FALLS = {
    deathBack:  { head: [-0.36, -1.18] },
    deathFront: { head: [0.03, 1.58] },
    deathLeft:  { head: [0.99, -0.75] },
    deathRight: { head: [-1.24, -0.06] },
    deathRun:   { head: [0.17, 1.94] },
    deathCover: { head: [0.19, -0.63] }
  };
  var DEAD_PTS = [['Head', 0.1], ['spine_03', 0.13], ['pelvis', 0.12], ['hand_l', 0.04], ['hand_r', 0.04], ['calf_l', 0.06], ['calf_r', 0.06], ['foot_l', 0.06], ['foot_r', 0.06]];
  var _dv = new T.Vector3(), _dq = new T.Quaternion(), _dq2 = new T.Quaternion(), _dax = new T.Vector3(), _dup = new T.Vector3(0, 1, 0);
  // room for a fall: no wall at knee or chest height along it, and no drop or step up of more than ~half a metre
  function fallRoom(x, y, z, yaw, hx, hz) {
    var W = RP.W; if (!W || !W.ray) return 1;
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
    var clip = o.clip, yawOff = 0;
    if (!clip) {
      // which way the hit pushes, in the body's frame (x left, z forward)
      var px = 0, pz = -1;
      if (o.dir && (o.dir.x || o.dir.z)) { var L = Math.hypot(o.dir.x, o.dir.z); px = (o.dir.x * c - o.dir.z * s) / L; pz = (o.dir.x * s + o.dir.z * c) / L; }
      var cands = o.cover ? ['deathCover', 'deathBack', 'deathFront'] : (o.speed || 0) > 3.2 ? ['deathRun', 'deathFront', 'deathLeft', 'deathRight', 'deathBack'] : ['deathBack', 'deathFront', 'deathLeft', 'deathRight'];
      var best = null, bs = -1e9, offs = [0, 0.6, -0.6, 1.2, -1.2];
      for (var i = 0; i < cands.length; i++) {
        var f = FALLS[cands[i]], hl = Math.hypot(f.head[0], f.head[1]), al = (f.head[0] * px + f.head[1] * pz) / hl;
        var pref = (o.cover && i === 0 ? 1.2 : (o.speed || 0) > 3.2 && i === 0 ? 1.0 : 0) + al - i * 0.05;
        for (var k = 0; k < offs.length; k++) {
          var room = fallRoom(p.x, p.y, p.z, yaw + offs[k], f.head[0], f.head[1]);
          var sc = pref + room * 2.5 - Math.abs(offs[k]) * 0.35 + (Math.random() - 0.5) * 0.3;
          if (sc > bs) { bs = sc; best = cands[i]; yawOff = offs[k]; }
          if (room >= 1 && k === 0) break;   // straight ahead is clear: no need to turn
        }
      }
      clip = best || 'deathBack';
    }
    this.setUpper(null, 0.12);
    this.moves = []; this.aimPT = this.aimYT = 0; this.lhWant = 0; this.reloadU = null; this._fl = 0; this._bolt = -1; this._lk = null;
    this.st.speed = 0; this.st.sprint = 0; this.st.turnRate = 0;
    var dur = 2.4, sp = 0.92 + Math.random() * 0.16;
    if (!o.clip) dur = this.playFull(clip, { fade: 0.1, hold: true, speed: sp });
    else this.fulls.forEach(function (fl) { if (fl.name === clip) { fl.hold = true; dur = (fl.c.dur - fl.t) / fl.speed; } });
    var sh = new T.Vector3();
    if (o.shove && o.dir) { sh.set(o.dir.x, 0, o.dir.z); if (sh.lengthSq() > 1e-6) sh.normalize().multiplyScalar(o.shove); }
    this.dead = { t: 0, clip: clip, yawOff: yawOff, shove: sh, lift: 0, tilt: 0, rest: false, dur: (dur || 2.4) + 0.5 };
    return clip;
  };
  // after the clip has posed the body: turn, carry, tip to the slope, rest on the ground
  AP._deadFit = function (dt) {
    var d = this.dead, W = RP.W, b = this.bones; d.t += dt;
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
        var g = W.ground(_dv.x, _dv.z, _dv.y + 0.35).y;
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
    if (obj) {
      if (obj.userData.far && RP.GunModels) RP.GunModels.setFar(obj, this.lodLevel || 0);
      var id = obj.userData.id, d = RP.Weapons && RP.Weapons.DEFS[id];
      obj.userData.oneHandMelee = !!(d && (d.melee || d.cat === 'throw'));
      this.root.add(obj);
    }
  };
  // a long gun slung across the back: butt behind the right hip, muzzle up over the left shoulder blade. It is placed
  // every frame in the torso's own frame (up: pelvis to chest; across: shoulder to shoulder; out: behind the back),
  // so it lies on the back in any pose (a crouch, a lean, a fall), whatever the clips do to the spine bones.
  // (spine_03 sits mid-back, about 0.68 of the height; the shoulder joints give the across direction)
  AP.setBack = function (id) {
    if (this._backId === id) return;
    this._backId = id;
    if (this._back) { this._back.parent && this._back.parent.remove(this._back); this._back = null; }
    if (!id || !this.bones.spine_03 || !this.bones.upperarm_l) return;
    var m = RP.Weapons.model(id); if (!m) return;
    this.root.add(m); this._back = m;
    this._placeBack();
    if (m.userData.far && RP.GunModels) RP.GunModels.setFar(m, this.lodLevel || 0);
  };
  var _bu = new T.Vector3(), _bl = new T.Vector3(), _bf = new T.Vector3(), _bp = new T.Vector3(), _bz = new T.Vector3(), _by = new T.Vector3(), _bx = new T.Vector3(), _bm = new T.Matrix4();
  AP._placeBack = function () {
    var b = this.bones, g = this._back;
    this.root.updateMatrixWorld(true);
    b.pelvis.getWorldPosition(_bu); b.spine_03.getWorldPosition(_bp); _bu.subVectors(_bp, _bu).normalize();      // up the back
    b.upperarm_l.getWorldPosition(_bl); b.upperarm_r.getWorldPosition(_bf); _bl.sub(_bf);                       // across, to the left
    _bf.crossVectors(_bl, _bu).normalize(); _bl.crossVectors(_bu, _bf).normalize();                              // forward; square
    // barrel up and to the left; the gun's top faces out from the back
    _bz.copy(_bl).multiplyScalar(0.6).addScaledVector(_bu, 0.8).normalize();
    _by.copy(_bf).negate(); _bx.crossVectors(_by, _bz).normalize(); _by.crossVectors(_bz, _bx);
    // the grip a hand right of the spine at mid-back, so the stock rides over the right hip and the muzzle shows over
    // the left shoulder, the gun a hand's breadth off the back
    var h = this.height || 1.8;
    _bp.addScaledVector(_bu, -0.02 * h).addScaledVector(_bl, -0.12).addScaledVector(_bf, -0.17);
    _bm.makeBasis(_bx, _by, _bz).setPosition(_bp).premultiply(_m.copy(this.root.matrixWorld).invert());
    _bm.decompose(g.position, g.quaternion, _bx); g.updateMatrixWorld(true);
  };
  AP.setVisible = function (v) { this.root.visible = v; this.visibleFlag = v; };

  // ------------------------------------------------------------------ per frame
  AP.update = function (dt) {
    if (this.rag) { var rg = this.rag; if (!(rg.frozen && rg.posed)) { rg.pose(this); rg.posed = rg.frozen; } return; }
    // ---- LOD by camera distance
    var cam = RP.R && RP.R.camera;
    if (cam) {
      var d = cam.position.distanceTo(this.root.position), L = RP.R.q ? RP.R.q.lod : C.lod;
      var lvl = d < L[0] || this.isPlayer ? 0 : d < L[1] ? 1 : 2;
      if (lvl !== this.lodLevel) {
        this.lodLevel = lvl;
        // far people are one mesh each (skin, clothes and a solid hair shape on one small atlas: see export_people.py)
        this.meshes.forEach(function (m) { m.visible = !m.userData.off && lvl === 0; });
        this.lods.forEach(function (m) { m.visible = m.userData.lod === lvl; });
        if (this.held && this.held.userData.far) RP.GunModels.setFar(this.held, lvl);
        if (this._back && this._back.userData.far) RP.GunModels.setFar(this._back, lvl);
      }
      // a body that has come to rest keeps its last pose
      if (this.dead && this.dead.rest) return;
      // far actors update every other frame
      this._skip = !this._skip && d > 45 && !this.isPlayer;
      if (this._skip) { this._acc = (this._acc || 0) + dt; return; }
      dt += this._acc || 0; this._acc = 0;
    }
    // a new actor's first few frames go straight to their pose (every weight at its target), so nobody fades in from
    // the bind pose at a mission start
    var fresh = this._fresh > 0 && !this._snap; if (fresh) { this._fresh--; this._snap = true; }
    this._step(dt);
    this._apply(this._pose());
    this.model.position.set(0, 0, 0); this.model.quaternion.set(0, 0, 0, 1);
    if (this._blendFrom) this._ragBlend(dt);
    this.root.updateMatrixWorld(true);
    this._post(dt);
    if (this.dead) this._deadFit(dt);
    if (this._back && this.lodLevel < 2) this._placeBack();
    if (fresh) this._snap = false;
  };

  // ---- 1: times and weights
  function envOf(m) {
    var d = m.def, tin = d.in != null ? d.in : 0.08, tout = d.out != null ? d.out : 0.15, e = m.w;
    if (tin > 0) e *= M.smooth(m.t / tin);
    if (!m.hold && tout > 0) e *= 1 - M.smooth((m.t - (m.dur - tout)) / tout);
    if (m.fadeOut > 0) e *= Math.max(0, 1 - m.fadeT / m.fadeOut);
    return e;
  }
  // when a strike connects (move time): a frame after its hit window opens, which is when the game deals the blow
  function contactT(d) { return d.hit[0] + 0.02; }
  // the clip time of a move at move time t: the clip's contact frame (at) lands on the contact
  function clipTime(m) {
    var d = m.def, t = Math.min(m.t, m.dur), c0 = d.c0 || 0, c1 = d.c1 != null ? Math.min(d.c1, m.c.dur) : m.c.dur;
    if (d.hit && d.at != null) {
      var hm = contactT(d);
      return t < hm ? c0 + (d.at - c0) * t / hm : d.at + (c1 - d.at) * (t - hm) / Math.max(1e-3, m.dur - hm);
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
    var MF = 0, MW = 0, reachW = 0, reach = null, guardW = 0, fist = 0, strikeW = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def;
      m.t += dt * m.speed;
      if (m.fadeOut > 0) { m.fadeT += dt; if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (d.loop && m.t >= m.dur) m.t %= m.dur;
      if (m.t >= m.dur && !m.hold) { m.done = true; continue; }
      if (d.proc === 'getUp' && m.t > m.dur * 0.6 && (st.speed || 0) > 0.6 && !m.fadeOut) m.fadeOut = 0.25;
      m.env = envOf(m);
      if (d.mask === 'full' || d.proc === 'getUp' || d.proc === 'swim' || (d.proc === 'jump')) { MF = Math.max(MF, m.env); if (!d.keepWeapon) MW = Math.max(MW, m.env); }
      if (d.mask === 'pickup' || (d.hand === 'r' && d.mask === 'upper') || m.name === '_throw') MW = Math.max(MW, m.env);
      if (d.reach) {
        var u = Math.min(1, m.t / m.dur), rw = d.draw ? 1 - M.smooth(u / 0.85) : d.bell ? M.smooth(u / 0.35) * (1 - M.smooth((u - 0.7) / 0.3)) : M.smooth(u / 0.7);
        rw *= m.w * (m.fadeOut > 0 ? Math.max(0, 1 - m.fadeT / m.fadeOut) : 1);
        if (rw > reachW) { reachW = rw; reach = d.reach; }
      }
      if (d.pose === 'guard') guardW = Math.max(guardW, m.env);
      if (d.fist) fist = Math.max(fist, m.env > 0.01 ? 1 : 0);
      if (d.clip && d.mask === 'upper') strikeW = Math.max(strikeW, m.env);
    }
    this.moves = this.moves.filter(function (m) { return !m.done; });
    this._MF = MF; this._guardW = guardW; this._fist = fist; this._strikeW = strikeW;
    // ---- what the hands do with the weapon
    var held = this.held, gun = held && !held.userData.oneHandMelee, pistol = !!(gun && held.userData.oneHand), up = this._upperName || '', md = this._mode;
    this._pistol = pistol;
    var want = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 0 };
    var ru = this.reloadU == null ? -1 : this.reloadU;
    if (!gun || this.dead) want.hand = 1;
    else if (ru >= 0) want.reload = 1;
    else if (this.moveOf('blindFire')) want.blind = 1;
    else if (pistol) { if (/aim|fire|Cover/i.test(up)) want.pAim = 1; else if (/^hold/.test(up)) want.pLow = 1; else want.hand = 1; }
    else { if (/aim|fire|Cover/i.test(up)) want.shoulder = 1; else if (up === 'holdRifle' || up === 'holdPistol') want.low = 1; else if (up === 'sprintRifle') want.port = 1; else want.hand = 1; }
    var rate = 1 / Math.max(0.06, this._upFade || 0.2);
    for (k in md) md[k] = snap ? want[k] : M.approach(md[k], want[k], k === 'reload' ? 6 : rate, dt);
    var H = Math.max(Fw, MW), we = this._we, keep = (1 - H) * (1 - reachW), tot = 0;
    for (k in md) { we[k] = md[k] * keep; tot += we[k]; }
    we.hand += (1 - reachW) - tot; we.reach = reachW; this._reach = reach;
    // the stances' reference poses (over the whole upper body when aimed, over the arms when the gun is carried)
    var nb = 1 - Fb;
    this._refW = { rU: we.shoulder * nb, rA: (we.low + we.port + we.reload + we.blind) * nb, pU: we.pAim * nb, pA: we.pLow * nb, gU: guardW * nb * (held ? 0 : 1) };
    // the left hand on the gun
    var lt = 0;
    if (gun) { lt = pistol ? we.pAim + we.pLow + we.reload : we.shoulder + we.low + we.port + we.reload + we.blind; if (this.lhWant != null) lt = this.lhWant; }
    this.lhW = snap ? lt : M.approach(this.lhW, lt, 7, dt);
    // recoil: a quick kick back and up, settling over a tenth of a second
    this._kickT += dt; var kt = this._kickT;
    this._kick = (kt < 0.025 ? kt / 0.025 : Math.exp(-(kt - 0.025) / 0.06)) * this._kickK * (kt < 0.5 ? 1 : 0);
    if (this._bolt >= 0) { this._bolt += dt * this._boltSp; if (this._bolt >= BOLT_DUR) this._bolt = -1; }
    // ---- locomotion
    var s = Math.max(0, st.speed || 0), sc = this.sc;
    this._cw = snap ? (st.stealth || 0) : M.approach(this._cw, st.stealth || 0, 4, dt);
    this._sw = snap ? (st.strafe || 0) : M.approach(this._sw, st.strafe || 0, 5, dt);
    this._spw = snap ? (st.sprint || 0) : M.approach(this._spw, st.sprint || 0, 3.5, dt);
    this._idleT += dt;
    var cw = this._cw, pd = wrapDeg((st.dir || 0) / D), sec = this._sec;
    var lat = M.lerp(GAIT[0].lat, GAIT[1].lat, cw) * sc;
    this._fast = this._fast ? s > lat * 0.9 : s > lat * 1.1;
    if (this._sw < 0.5) sec = 'F';                         // moving freely the body turns to its way
    else if (this._fast) sec = sec === 'B' ? (Math.abs(pd) < 98 ? 'F' : 'B') : (Math.abs(pd) > 112 ? 'B' : 'F');
    else if (!inSec(sec, pd, 12)) for (i = 0; i < 4; i++) if (inSec(SECS[i], pd, 0)) { sec = SECS[i]; break; }
    this._sec = sec;
    var sw = this._secW, warpT = 0;
    for (i = 0; i < 4; i++) { k = SECS[i]; sw[k] = snap ? (k === sec ? 1 : 0) : M.approach(sw[k], k === sec ? 1 : 0, 5, dt); }
    var fl = this._fast ? 100 : 90;
    warpT = sw.F * M.clamp(pd, -fl, fl) + sw.B * M.clamp(wrapDeg(pd - 180), -75, 75) + sw.L * M.clamp(pd - 90, -50, 50) + sw.R * M.clamp(pd + 90, -50, 50);
    var mW = M.smooth(s / (0.45 * sc));
    // the clips, speeds and cycle length of this frame's gait
    var gl = this._gl; gl.length = 0;
    var Ts = 0, Vs = 0, Ws = 0, Rm = 0;
    for (var g = 0; g < 2; g++) {
      var gw = g ? cw : 1 - cw; if (gw < 0.001) continue;
      for (i = 0; i < 4; i++) {
        k = SECS[i]; if (sw[k] < 0.001) continue;
        _gl2.length = 0; speedBlend(GAIT[g][k], s / sc, _gl2);
        for (var j = 0; j < _gl2.length; j += 2) {
          var c = _gl2[j], ww = gw * sw[k] * _gl2[j + 1]; if (ww < 0.001) continue;
          gl.push(c, ww); Ts += ww * c.dur; Vs += ww * c.speed * sc; Ws += ww; Rm += ww * (k === 'F' ? 1.3 : k === 'B' ? GAIT[g].rB : GAIT[g].rS);
        }
      }
    }
    if (Ws > 0) {
      // slower than the clips: shorter steps as well as slower ones (a person strolling does not take marching strides in
      // slow motion), the two in equal parts; faster: quicker steps up to the limit, then longer ones
      var Tb = Ts / Ws, vb = Vs / Ws, r = s / Math.max(0.05, vb), rt = r < 1 ? Math.max(0.45, Math.sqrt(r)) : Math.min(r, Rm / Ws);
      var kk = M.clamp(r / rt, 0.6, 1.6);
      if (this._mW < 0.02 && mW >= 0.02 && !snap) this.phase = 0.55;   // set off on the right foot
      if (s > 0.01) this.phase = (this.phase + dt * rt / Tb) % 1;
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
  };

  // ---- 2: the pose, in the library's arrays
  AP._pose = function () {
    var P = this.P, T1 = this.T1, T2 = this.T2, i, mW = this._mW, cw = this._cw, gl = this._gl;
    A.zero(P);
    if (mW < 0.999) {
      if (cw < 0.999) A.add(P, A.sample(A.clips[this._idleN] || A.clips.idle, this._idleT, T1), (1 - mW) * (1 - cw));
      if (cw > 0.001) A.add(P, A.sample(A.clips.crouch, this._idleT, T1), (1 - mW) * cw);
    }
    if (mW > 0.001) for (i = 0; i < gl.length; i += 2) A.add(P, A.sample(gl[i], this.phase * gl[i].dur, T1), gl[i + 1] * mW);
    A.norm(P);
    // whole-body clips
    for (i = 0; i < this.fulls.length; i++) {
      var f = this.fulls[i]; if (f.w < 0.001) continue;
      A.sample(f.c, f.t, T1); if (f.ph != null) T1.p[2] = f.ph;
      A.mix(P, T1, f.w);
    }
    // the stances' reference poses
    var rw = this._refW;
    if (REF.rifleAim) { mixUpper(P, REF.rifleAim, rw.rU, T2); if (rw.rA > 0.001) A.mix(P, REF.rifleAim, rw.rA, MASK.arms); }
    if (REF.pistolAim) { mixUpper(P, REF.pistolAim, rw.pU, T2); if (rw.pA > 0.001) A.mix(P, REF.pistolAim, rw.pA, MASK.arms); }
    if (REF.guard) mixUpper(P, REF.guard, rw.gU, T2);
    // moves
    var nb = 1 - this._Fb, sp = this.st.speed || 0;
    this._hipYaw = 0; this._swimOff = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def, w = m.env; if (w < 0.001) continue;
      if (m.c && d.clip) {
        var ct = clipTime(m); A.sample(m.c, ct, T1);
        if (d.mask === 'full') A.mix(P, T1, w);
        else if (d.mask === 'pickup') { var lw = w * nb * (1 - M.smooth(sp / 0.8)); A.mix(P, T1, lw, MASK.lower); mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D); }
        else mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D);
        if (d.hips && d.at != null) this._hipYaw += (A.heading(m.c, ct) - A.heading(m.c, d.at)) * d.hips * w;
      } else if (d.proc === 'getUp') {
        A.sample(m.c, Math.min(m.t * m.g.speed, m.g.end), T1); A.mix(P, T1, w);
      } else if (d.proc === 'jump') {
        var jl = A.clips.jumpLoop;
        if (d.up) { A.sample(jl, m.t, T1); A.sample(A.clips.jumpStart, Math.min(m.t, 1.1), T2); A.mix(T1, T2, 1 - M.smooth((m.t - 0.3) / 0.25)); }
        else { A.sample(A.clips.jog, 0.32 * A.clips.jog.dur, T1); A.sample(jl, m.t, T2); A.mix(T1, T2, 0.4, MASK.upper); }
        A.mix(P, T1, w);
      } else if (d.proc === 'swim') {
        var pt = M.clamp(m.pitch || 0, 0, 1);
        A.sample(A.clips.swimIdle, m.t * 2.5, T1); A.sample(A.clips.swim, m.t, T2); A.mix(T1, T2, pt);
        A.mix(P, T1, w); this._swimOff = -0.36 * w;
      }
    }
    if (this._swimOff) P.p[2] += this._swimOff / this.sc;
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
    for (var k in this._blendFrom) { var bb = b[k]; if (bb && k !== 'pelvis') bb.quaternion.slerp(this._blendFrom[k], bu); }
    var pb = b.pelvis;
    if (this._blendPelW) {
      pb.parent.updateWorldMatrix(true, false);
      _rbp.copy(this._blendPelW); pb.parent.worldToLocal(_rbp); pb.position.lerp(_rbp, bu);
      pb.parent.getWorldQuaternion(_rbq).invert().multiply(this._blendPelQ); pb.quaternion.slerp(_rbq, bu);
    }
    if (this._blendT <= 0) { this._blendFrom = null; this._blendPelW = null; }
  };

  // ---- 3: on the bones
  var _pv = new T.Vector3(), _hv = new T.Vector3(), _wv = new T.Vector3(), _pq = new T.Quaternion(), _rq = new T.Quaternion();
  var AXL = new T.Vector3(), AXF = new T.Vector3();
  var AY = [['spine_01', 0.18], ['spine_02', 0.22], ['spine_03', 0.3], ['neck_01', 0.12], ['Head', 0.18]];
  var APW = [['spine_01', 0.15], ['spine_02', 0.2], ['spine_03', 0.35], ['neck_01', 0.12], ['Head', 0.18]];
  AP._post = function (dt) {
    var b = this.bones; if (!b.spine_03 || !b.upperarm_r) return;
    var rq = this.root.quaternion, lod = this.lodLevel, F = this._F, Fb = this._Fb, MF = this._MF, mW = this._mW, we = this._we;
    AXL.set(1, 0, 0).applyQuaternion(rq); AXF.set(0, 0, 1).applyQuaternion(rq);
    var free = (1 - Fb) * (1 - MF);
    if (lod < 2) this._clavicles(dt);
    // the hips turned toward the way of travel (and into a strike)
    var psi = this._warp * mW * free + (this._hipYaw || 0);
    if (Math.abs(psi) > 1e-3 && lod < 2) rotWorld(b.pelvis, _q.setFromAxisAngle(UP, psi));
    // the chest held on the aim: facing it (a rifle shouldered keeps the chest a little bladed, as captured)
    var aimSt = we.shoulder + we.pAim + we.low + we.pLow + this._guardW;
    var cs = Math.min(1, Math.max(this._sw, aimSt)) * free * 0.92 * (1 - this._strikeW);
    if (cs > 0.01 && lod < 2) {
      b.upperarm_l.getWorldPosition(_hv); b.upperarm_r.getWorldPosition(_wv); _hv.sub(_wv);
      var cy = Math.atan2(-_hv.z, _hv.x), blade = (-9 * we.shoulder - 3 * we.pAim) * D;
      var dy = M.clamp(M.wrap(this.root.rotation.y + blade - cy), -1.75, 1.75) * cs;
      if (Math.abs(dy) > 1e-3) { rotWorld(b.spine_01, _q.setFromAxisAngle(UP, dy * 0.3)); rotWorld(b.spine_02, _q.setFromAxisAngle(UP, dy * 0.3)); rotWorld(b.spine_03, _q.setFromAxisAngle(UP, dy * 0.4)); }
    }
    // lean into turns and with the pace; breathing when still
    if (lod < 2) {
      var lw = free;
      if (Math.abs(this._lean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXF, this._lean * 0.6 * lw));
      if (Math.abs(this._pitchLean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, this._pitchLean * lw));
      var br = Math.sin(this._breath * 1.6) * 0.012 * (1 - mW) * free;
      if (lod === 0 && Math.abs(br) > 1e-4) rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, -br));
    }
    // flinch
    if (this._fl > 0) {
      this._fl = Math.max(0, this._fl - dt * 5);
      var kf = Math.sin(this._fl * Math.PI) * 0.35, fv = this._flinch;
      rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, -fv.z * kf)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXF, fv.x * kf));
      if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(AXL, -fv.z * kf * 0.8));
    }
    // aim offset over the spine, neck and head
    var aw = this.aimW * (1 - F * 0.85) * (1 - MF * 0.85);
    if (aw > 0.01 && (Math.abs(this.aimP) > 1e-3 || Math.abs(this.aimY) > 1e-3)) {
      var i, bb;
      for (i = 0; i < AY.length; i++) { bb = b[AY[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(UP, this.aimY * AY[i][1] * aw)); }
      _wv.copy(AXL).applyAxisAngle(UP, this.aimY * 0.7 * aw);
      for (i = 0; i < APW.length; i++) { bb = b[APW[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(_wv, -this.aimP * APW[i][1] * aw)); }
    }
    // the gaze held steady: people keep their heads level while they walk and run and look where they are going, not
    // at their feet (several of the captures stand with the head bowed 30 to 45 degrees). The face's pitch is brought
    // to the aim (a little below it when just looking about, the cheek down on a rifle's stock), the neck taking 40%.
    if (lod < 2 && b.Head && this._headFwd) {
      var hw = free * (1 - this._guardW * 0.5) * 0.9;
      if (hw > 0.01) {
        b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq);
        var fp = Math.asin(M.clamp(_hv.y, -1, 1)), aimNow = we.shoulder + we.pAim;
        var wantP = this.aimP - 0.12 * (1 - aimNow) - 0.2 * we.shoulder - 0.06 * we.pAim - 0.1 * this._cw * (1 - aimNow);
        var dp = M.clamp(wantP - fp, -0.9, 0.9) * hw;
        if (Math.abs(dp) > 1e-3) {
          _wv.set(_hv.z, 0, -_hv.x); if (_wv.lengthSq() < 1e-6) _wv.copy(AXL); _wv.normalize();
          rotWorld(b.neck_01, _q.setFromAxisAngle(_wv, -dp * 0.4)); rotWorld(b.Head, _q.setFromAxisAngle(_wv, -dp * 0.6));
        }
      }
    }
    // a rifle shouldered: the cheek down on the stock; every shot rocks the shoulders back
    if (lod === 0 && b.Head && we.shoulder > 0.01) {
      var ya = this.root.rotation.y + this.aimY; _wv.set(Math.sin(ya), 0, Math.cos(ya));
      rotWorld(b.Head, _q.setFromAxisAngle(_wv, 0.12 * we.shoulder));
    }
    if (this._kick > 0.01) { _wv.copy(AXL).applyAxisAngle(UP, this.aimY); rotWorld(b.spine_03, _q.setFromAxisAngle(_wv, -0.035 * this._kick * (we.shoulder + we.pAim))); }
    // cover, firing blind over the top: the head down behind it
    if (we.blind > 0.01 && b.Head) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.15 * we.blind)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.3 * we.blind)); }
    if (lod === 0) this._legs(dt, free);
    this._strikes(dt);
    if (lod < 2) this._hands(dt); else this._handsFar();
    if (lod === 0) this._fingers(dt);
    this._fit();
  };

  // The shoulders settled. Several captures (most of the CMU ones) carry the collarbones 4 to 10 cm higher than a relaxed
  // stance, so the agent stood with his shoulders up round his ears and every weapon carry sat too high. Each collarbone
  // is brought to where a relaxed one sits for the way its arm is held (level with the arm hanging, rising as the arm
  // is lifted past level, the way the shoulder blade turns), measured against the chest, so a lean or a crouch does not
  // count; the upper arm is turned back so the arm keeps its line. The correction follows slowly, so the capture's own
  // shoulder movement (the roll of a walk, the lift of a punch) stays. (The arm rigs in engines do the same.)
  var _cu = new T.Vector3(), _cd = new T.Vector3(), _ca = new T.Vector3(), _cx = new T.Vector3(), _cp = new T.Vector3();
  AP._clavicles = function (dt) {
    var b = this.bones; if (!b.clavicle_l || !b.neck_01 || !b.spine_03) return;
    b.spine_03.getWorldPosition(_cp); b.neck_01.getWorldPosition(_cu); _cu.sub(_cp).normalize();
    var cl = this._clav || (this._clav = { l: 0, r: 0 });
    for (var i = 0; i < 2; i++) {
      var s = FS[i], c = b['clavicle_' + s], u = b['upperarm_' + s], lo = b['lowerarm_' + s];
      c.getWorldPosition(_cp); u.getWorldPosition(_cd); _cd.sub(_cp);
      var len = _cd.length(); if (len < 1e-4) continue;
      var al = Math.asin(M.clamp(_cd.dot(_cu) / len, -1, 1));
      lo.getWorldPosition(_ca); _ca.sub(u.getWorldPosition(_cx)).normalize();
      var be = Math.asin(M.clamp(_ca.dot(_cu), -1, 1)) / D;
      var want = (6 * M.smooth((be + 90) / 90) + 14 * M.smooth(be / 90)) * D;
      cl[s] = this._snap ? want - al : M.damp(cl[s], want - al, 5, dt);
      var ang = M.clamp(cl[s], -0.5, 0.35); if (Math.abs(ang) < 1e-3) continue;
      _cx.crossVectors(_cd, _cu).normalize();
      rotWorld(c, _q.setFromAxisAngle(_cx, ang)); rotWorld(u, _q.setFromAxisAngle(_cx, -ang));
    }
  };

  // ---- 4: feet. The stride stretched or shortened to the speed (stride warping), the feet held still on the ground
  // while standing (turning on the spot takes steps), feet on stairs and slopes with the hips coming down.
  var FS = ['l', 'r'], _ft = { l: new T.Vector3(), r: new T.Vector3() }, _fq = { l: new T.Quaternion(), r: new T.Quaternion() }, _fpl = new T.Vector3(), _fk = new T.Vector3(), _fm = new T.Vector3(), _fg = {};
  AP._legs = function (dt, free) {
    var b = this.bones, R = this.root, ry = R.position.y, i, s;
    if (!RP.W || !b.foot_l || this.noFootIK || free < 0.3 || this.airborne || this.moveOf('climb') || this.moveOf('mantle')) { this._fd = null; this._lk = null; return; }
    var mW = this._mW, snap = this._snap;
    b.pelvis.getWorldPosition(_fpl);
    for (i = 0; i < 2; i++) { s = FS[i]; b['foot_' + s].getWorldPosition(_ft[s]); b['foot_' + s].getWorldQuaternion(_fq[s]); }
    var drop = 0, changed = false;
    // stride warping: each foot's reach ahead of or behind the hips along the way of travel, times k
    var k = this._k, sk = (k - 1) * mW * free;
    if (Math.abs(sk) > 0.01) {
      var ya = R.rotation.y + (this.st.dir || 0); _fm.set(Math.sin(ya), 0, Math.cos(ya));
      for (i = 0; i < 2; i++) { s = FS[i]; _ft[s].addScaledVector(_fm, _fm.dot(_v.subVectors(_ft[s], _fpl)) * sk); }
      if (sk > 0) drop -= sk * 0.07;
      changed = true;
    }
    // standing: the feet stay where they are on the ground; one steps when it has been left 12 cm or 26 degrees out
    var lockW = (1 - M.smooth(mW / 0.3)) * free;
    if (lockW > 0.01 && !this.dead) {
      var L = this._lk;
      if (!L) L = this._lk = { l: { p: _ft.l.clone(), q: _fq.l.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, r: { p: _ft.r.clone(), q: _fq.r.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, cool: 0 };
      L.cool -= dt;
      var stepping = L.l.s >= 0 || L.r.s >= 0;
      if (!stepping && L.cool <= 0) {
        var dl = Math.hypot(L.l.p.x - _ft.l.x, L.l.p.z - _ft.l.z) + L.l.q.angleTo(_fq.l) * 0.27, dr = Math.hypot(L.r.p.x - _ft.r.x, L.r.p.z - _ft.r.z) + L.r.q.angleTo(_fq.r) * 0.27;
        var go = dl > dr ? (dl > 0.12 ? 'l' : null) : (dr > 0.12 ? 'r' : null);
        if (go) { L[go].s = 0; L[go].p0.copy(L[go].p); L[go].q0.copy(L[go].q); }
      }
      for (i = 0; i < 2; i++) {
        s = FS[i]; var f = L[s];
        if (f.s >= 0) {
          f.s += dt / 0.3; var u = M.smooth(Math.min(1, f.s));
          f.p.lerpVectors(f.p0, _ft[s], u); f.p.y = _ft[s].y + Math.sin(Math.PI * Math.min(1, f.s)) * 0.07; f.q.slerpQuaternions(f.q0, _fq[s], u);
          if (f.s >= 1) { f.p.copy(_ft[s]); f.q.copy(_fq[s]); f.s = -1; L.cool = 0.08; }
        }
        _ft[s].lerp(f.p, lockW); _fq[s].slerp(f.q, lockW);
      }
      changed = true;
    } else this._lk = null;
    // the ground under each foot (stairs, kerbs, slopes): the hips come down at most 26 cm, so on ground falling away
    // faster than a leg can follow the far foot is left a little short rather than the legs folding into a kneel
    var fd = this._fd || (this._fd = { l: 0, r: 0 }), kg = snap ? 1 : Math.min(1, dt * 16);
    for (i = 0; i < 2; i++) {
      s = FS[i];
      var g = RP.W.ground(_ft[s].x, _ft[s].z, ry + 0.55, 0.05, _fg).y, dd = M.clamp(g - ry, -0.5, 0.5);
      if (_ft[s].y - ry > 0.25) dd *= 0.4;                 // a foot swinging high through the air mostly keeps its arc
      fd[s] += (dd - fd[s]) * kg;
    }
    var po = Math.max(-0.26, Math.min(fd.l, fd.r, 0));
    if (Math.abs(fd.l) > 0.004 || Math.abs(fd.r) > 0.004) { _ft.l.y += fd.l; _ft.r.y += fd.r; drop += po; changed = true; }
    // a crouch held still sits lower than the ready stance it is made from; a landing dips
    drop -= 0.11 * this._cw * (1 - mW);
    for (i = 0; i < this.moves.length; i++) { var m = this.moves[i]; if (m.def.proc === 'land') { var lt = m.t / m.dur; drop -= 0.2 * m.w * (lt < 0.2 ? M.smooth(lt / 0.2) : 1 - M.smooth((lt - 0.2) / 0.8)) * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); } }
    drop *= free;
    if (Math.abs(drop) > 0.002) { changed = true; _v.copy(_fpl); _v.y += Math.max(-0.45, drop); b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); }
    if (!changed) return;
    for (i = 0; i < 2; i++) {
      s = FS[i]; var th = b['thigh_' + s], cf = b['calf_' + s], ft = b['foot_' + s];
      // the knee keeps the way it was bending (out to the side in a wide crouch), turned a little forward
      th.getWorldPosition(_v); ft.getWorldPosition(_v2); _v.add(_v2).multiplyScalar(0.5);
      cf.getWorldPosition(_fk); _v2.subVectors(_fk, _v); if (_v2.lengthSq() < 1e-6) _v2.set(0, 0, 0);
      _v2.normalize().addScaledVector(AXF, 0.35).normalize(); _fk.addScaledVector(_v2, 0.5);
      ikPole(th, cf, ft, _ft[s], _fk, 1);
      setWorldQ(ft, _fq[s]);
    }
  };

  // ---- 5: strikes reaching a victim, the stomp, two hands on a bat
  var _sp = new T.Vector3(), _sh = new T.Vector3(), _se = new T.Vector3();
  AP._strikes = function (dt) {
    var b = this.bones; this._twoW = 0;
    if (this.dead || !b.upperarm_r) return;
    var hs = this.hs, rq = this.root.quaternion;
    for (var i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def, w = m.env; if (w < 0.01) continue;
      if (d.proc === 'stomp') {
        // knee up, then the heel driven down in front (onto a body on the ground when there is one)
        var u = m.t, k1 = M.smooth(u / 0.2) * (1 - M.smooth((u - 0.5) / 0.2)), dn = M.smooth((u - 0.22) / 0.12);
        _sp.set(-0.12 * hs, (0.42 - 0.36 * dn) * hs, (0.3 + 0.18 * dn) * hs).applyQuaternion(rq).add(this.root.position);
        if (this.strikeAt && dn > 0.01) { _sh.copy(this.strikeAt); if (Math.hypot(_sh.x - _sp.x, _sh.z - _sp.z) < 0.7) { _sp.x += (_sh.x - _sp.x) * dn; _sp.z += (_sh.z - _sp.z) * dn; } }
        rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.3 * k1 * w));
        b.thigh_r.getWorldPosition(_se).addScaledVector(AXF, 1).addScaledVector(UP, 0.4);
        ikPole(b.thigh_r, b.calf_r, b.foot_r, _sp, _se, k1 * w);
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

  // ---- 6: the weapon and the hands
  // The weapon in the right hand: its frame (X its left, Y up, Z the barrel, origin at the grip) in the hand bone's
  // own frame, from the shape of the hand: along it (the wrist to the middle knuckle), the knuckle line (pinky to
  // index) and the palm. A pistol grip lies along the knuckle line inside the curled fingers, the barrel along the
  // hand tipped 18 degrees toward the thumb (a pistol's grip angle; 22 for a rifle's); a bat, bar or knife handle
  // runs through the fist and out past the thumb, angled a little toward the fingers. Worked out once per body.
  var GRIPS = {};
  function grips(kind) {
    if (GRIPS[kind]) return GRIPS[kind];
    var tb = {}; TEMPLATES[kind].traverse(function (o) { if (o.isBone) tb[o.name] = o; });
    var mid = tb.middle_01_r, ix = tb.index_01_r, pk = tb.pinky_01_r;
    var fd = mid.position.clone().normalize(), kn = ix.position.clone().sub(pk.position);
    kn.addScaledVector(fd, -kn.dot(fd)).normalize();
    var palm = new T.Vector3().crossVectors(kn, fd).normalize(), len = mid.position.length();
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
  function gripOf(a) { var g = grips(a.kind), h = a.held; return !h ? g.long : h.userData.oneHandMelee ? g.melee : h.userData.oneHand ? g.pistol : g.long; }

  var _Sr = new T.Vector3(), _af = new T.Vector3(), _ar = new T.Vector3(), _au = new T.Vector3(), _ro = new T.Vector3();
  var _mp = new T.Vector3(), _mq = new T.Quaternion(), _me = new T.Vector3(), _ap = new T.Vector3(), _aq = new T.Quaternion(), _ae = new T.Vector3();
  var _hp = new T.Vector3(), _hq = new T.Quaternion(), _gpw = new T.Vector3(), _gqw = new T.Quaternion(), _lt = new T.Vector3(), _lp = new T.Vector3(), _ld = new T.Vector3();
  function rv(rq, x, y, z, out) { return out.set(x, y, z).applyQuaternion(rq); }
  // where the gun is (grip point) and how it is turned, for each way of holding it; _me: the right elbow's pole
  AP._gunMode = function (k) {
    var hs = this.hs, rq = this.root.quaternion, S = _Sr, f = _af, wr = _ar, wu = _au, kk = this._kick, pistol = this._pistol;
    switch (k) {
      case 'shoulder':
        _mp.copy(S).addScaledVector(f, (0.25 - 0.035 * kk) * hs).addScaledVector(wu, (-0.035 + 0.012 * kk) * hs).addScaledVector(wr, -0.07 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.1 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.3).addScaledVector(UP, -0.5).addScaledVector(f, -0.1);
        break;
      case 'low':
        _mp.copy(S).add(rv(rq, 0.03 * hs, -0.24 * hs, 0.2 * hs, _v));
        gunQ(_mq, rv(rq, 0.35, -0.5, 0.8, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.4, -0.5, -0.45, _v));
        break;
      case 'port':
        var bob = Math.sin(this.phase * Math.PI * 4) * 0.015 * this._mW;
        _mp.copy(S).add(rv(rq, 0.06 * hs, (-0.3 + bob) * hs, 0.22 * hs, _v));
        gunQ(_mq, rv(rq, 0.55, 0.5, 0.45, _v), rv(rq, 0, 0, 1, _v2));
        _me.copy(S).add(rv(rq, -0.35, -0.8, -0.2, _v));
        break;
      case 'pAim':
        _mp.copy(S).addScaledVector(f, (0.5 - 0.05 * kk) * hs).addScaledVector(wu, (0.12 + 0.02 * kk) * hs).addScaledVector(wr, -0.15 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.16 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.25).addScaledVector(UP, -0.8);
        break;
      case 'pLow':
        _mp.copy(S).add(rv(rq, 0.12 * hs, -0.3 * hs, 0.32 * hs, _v));
        gunQ(_mq, rv(rq, 0.05, -0.65, 0.75, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.3, -0.9, -0.1, _v));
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
  var MODES = ['shoulder', 'low', 'port', 'pAim', 'pLow', 'reload', 'blind', 'reach', 'hand'];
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
      if (fore) home.copy(fore.position).add(_v.set(0.068, -0.058, -0.035)).applyMatrix4(held.matrixWorld);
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
            if (!mag.userData.out) { mag.userData.out = true; if (RP.Items && RP.Items.debris && this.lodLevel === 0) RP.Items.debris(mag, well); }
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
  // a one-handed weapon in a swing (see WD): the wrist turned so it trails the swing, meets the target and follows
  // through, the turn kept within what a wrist and forearm can give
  var _wa = new T.Vector3(), _wb = new T.Vector3(), _wq = new T.Quaternion(), _wq2 = new T.Quaternion();
  AP._wristAim = function (g) {
    var b = this.bones, rq = this.root.quaternion;
    for (var i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def; if (!d.wd || m.env < 0.01) continue;
      var p = m.t - contactT(d), u = p < 0 ? M.smooth(1 + p / 0.18) : 1 + M.smooth(p / 0.2);
      var A = d.wd[u < 1 ? 0 : 1], B = d.wd[u < 1 ? 1 : 2], f = u < 1 ? u : u - 1;
      _wa.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f).normalize().applyQuaternion(rq);
      b.hand_r.getWorldQuaternion(_wq); _wb.set(0, 0, 1).applyQuaternion(_wq.multiply(g.q));
      _wq.setFromUnitVectors(_wb, _wa);
      var ang = 2 * Math.acos(M.clamp(Math.abs(_wq.w), 0, 1)), lim = 1.9;
      _wq2.identity().slerp(_wq, m.env * (ang > lim ? lim / ang : 1));
      rotWorld(b.hand_r, _wq2);
    }
  };
  // far away: the weapon simply in the hand
  AP._handsFar = function () {
    var held = this.held; if (!held || !this.bones.hand_r) return;
    var g = gripOf(this), hb = this.bones.hand_r;
    hb.getWorldQuaternion(_gqw); hb.getWorldPosition(_gpw).add(_v.copy(g.p).applyQuaternion(_gqw)); _gqw.multiply(g.q);
    held.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gqw);
    held.position.copy(this.root.worldToLocal(_v.copy(_gpw)));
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
    var wr = held && !this.dead ? 1 : 0, wl = held && !melee && !this.dead ? (this.lhW || 0) : 0;
    this._gripR = snap ? wr : M.approach(this._gripR || 0, wr, 8, dt);
    this._gripL = snap ? wl : M.approach(this._gripL || 0, wl, 8, dt);
    var wf = !held && !this.dead ? this._fist : 0;
    this._fistW = snap ? wf : M.approach(this._fistW || 0, wf, 10, dt);
    if (this._gripR < 0.01 && this._gripL < 0.01 && this._fistW < 0.01 && !(melee && this._twoW > 0.01)) return;
    var rig = handRig(this.kind), b = this.bones;
    if (this._gripR > 0.01) curl(b, rig.r, melee ? GRIP_FIST : GRIP_GUN, this._gripR);
    if (this._gripL > 0.01) curl(b, rig.l, GRIP_FORE, this._gripL);
    if (this._fistW > 0.01) { curl(b, rig.r, GRIP_FIST, this._fistW); curl(b, rig.l, GRIP_FIST, this._fistW); }
    if (melee && this._twoW > 0.01) curl(b, rig.l, GRIP_FIST, this._twoW);
    // the hand bones are children of the arms already placed: refresh what hangs below them
    b.hand_r.updateMatrixWorld(true); b.hand_l.updateMatrixWorld(true);
  };

  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  AP.dispose = function () { if (this.root.parent) this.root.parent.remove(this.root); };

  // ------------------------------------------------------------------ headwear made in code (replaces the removed military hats)
  var HWG = null;
  function hwGeos() {
    if (HWG) return HWG;
    HWG = {};
    // short hair: a skull cap that follows the head (front hairline lifted)
    var hair = new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    var p = hair.attributes.position;
    for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0.3) p.setY(i, y + (z - 0.3) * 0.35); }
    hair.scale(0.096, 0.085, 0.108); hair.computeVertexNormals(); HWG.hair = hair;
    var beanie = new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); beanie.scale(0.112, 0.125, 0.122); HWG.beanie = beanie;
    var cap = new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52); cap.scale(0.11, 0.1, 0.12);
    var brim = new T.CylinderGeometry(0.09, 0.09, 0.008, 16, 1, false, -Math.PI / 2, Math.PI); brim.scale(1, 1, 0.9); brim.translate(0, 0.005, 0.07);
    HWG.cap = B2([cap, brim]);
    var crown = new T.CylinderGeometry(0.095, 0.11, 0.1, 18); crown.translate(0, 0.07, 0);
    var fb = new T.CylinderGeometry(0.19, 0.19, 0.008, 22); fb.translate(0, 0.02, 0);
    HWG.fedora = B2([crown, fb]);
    var gl = new T.BoxGeometry(0.13, 0.035, 0.01); gl.translate(0, 0, 0); HWG.glasses = gl;
    return HWG;
  }
  function B2(list) { return RP.B && RP.B.mergeGeos ? RP.B.mergeGeos(list.map(function (g) { return g.index ? g : g; })) : list[0]; }
  var HW_MAT = {};
  function hwMat(hex, rough) { var k = hex + rough; return HW_MAT[k] || (HW_MAT[k] = new T.MeshStandardMaterial({ color: RP.col(hex), roughness: rough })); }
  function addHeadwear(a, def, opts) {
    var hb = a.bones.Head; if (!hb) return;
    var G = hwGeos(), kind = opts.hw || (def.hw && def.hw[0]), hex = opts.hwCol || (def.hw && def.hw[1]);
    // place in the idle pose: level with the character's root, offset in the root's frame, then parented to the head
    a.root.updateMatrixWorld(true);
    var hq = hb.getWorldQuaternion(new T.Quaternion()), rq = a.root.getWorldQuaternion(new T.Quaternion()), hpw = hb.getWorldPosition(new T.Vector3());
    var iq = hq.clone().invert();
    function put(geo, mat, off) {
      var m = new T.Mesh(geo, mat); m.castShadow = true;
      m.quaternion.copy(iq).multiply(rq);
      var wpos = new T.Vector3(off[0], off[1], off[2]).applyQuaternion(rq).add(hpw);
      m.position.copy(hb.worldToLocal(wpos));
      hb.add(m); return m;
    }
    var y = kind === 'fedora' ? 0.13 : kind === 'beanie' ? 0.045 : 0.05;
    if (def.real) y += 0.035;
    if (kind && !(def.real && kind === 'hair')) a.hat = put(G[kind] || G.hair, hwMat(hex, kind === 'hair' ? 0.75 : 0.85), [0, y, -0.012]);
    if (def.glasses || opts.glasses) put(G.glasses, hwMat('#0b0b0c', 0.15), def.real ? [0, 0.075, 0.105] : [0, 0.045, 0.118]);
  }

  C.spawn = function (kind, opts) {
    opts = opts || {};
    if (kind === 'guest') {
      kind = ['civm1', 'civm2', 'civf1', 'civf2'][Math.floor(Math.random() * 4)];
      if (/civm/.test(kind) && Math.random() < 0.25) { opts.hw = 'fedora'; opts.hwCol = ['#d8c79a', '#efe6d0', '#3b3b3b'][Math.floor(Math.random() * 3)]; }
      opts.glasses = Math.random() < 0.3;
    }
    if (!TEMPLATES[kind]) kind = 'sentry';
    var a = new Actor(kind, opts);
    addHeadwear(a, KINDS[kind], opts);
    return a;
  };
  C.KINDS = KINDS; C._gltf = gltf;
})();
