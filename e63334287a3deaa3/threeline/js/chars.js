/*
 * Characters (TL.Chars): the people of Threeline, moved by the motion library (TL.Anim). Made from Agent 00X's character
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
 *   a.move(name, {speed, side, w})  a.setAim(pitch, yaw)  a.hold(weapon|null)  a.flinch(dx, dz, k)  a.die({...})
 *   a.layer(name) -> { w, to, rate, pose, mask }          a.tilt (Quaternion about the hips)   a.before(dt) the pose is on the bones, the hands and feet are not placed yet   a.after(dt) last words
 *   a.handAt = { l: {p, w, pole, q}, r: {...} }           world points the hands reach for
 *   a.update(dt)
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, A = TL.Anim, D = Math.PI / 180;
  var C = TL.Chars = { info: { loaded: false, errors: [], bytes: 0 }, lod: [12, 30] };
  var ASSETS = 'assets/people/', VERSION = TL.ASSET_V, ANIM_VERSION = '4';
  var TEMPLATES = {};

  // ------------------------------------------------------------------ who is who (made by tools/people, one file each)
  var BODIES = {
    marlow: {}, dez: {}, pip: {}, ada: {}, nell: {}, clipper: {}, clipper2: {}, brute: {}, crake: {}, glow: {}, glow2: {}, halogen: {}, hem: {}, hembig: {}, benny: {}, jo: {}, win: {}, mags: {}, mum: {}, teo: {}, pa: {}, pb: {}, pc: {}, pd: {}, pe: {}, pf: {}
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
    return jobs.then(function () { C.info.loaded = true; if (TL.Poses && !TL.Poses.ready && names.length) TL.Poses.bake(TEMPLATES[names[0]]); return C; });
  };
  C.template = function (n) { return TEMPLATES[n]; };

  // the library was baked on a skeleton whose hips stand 0.896 m up; every body scales its hip motion by its own
  var REF_PELVIS = 0.8961;
  function template(name, g) {
    var root = g.scene, u = root.userData, low = TL.R.q && TL.R.q.small, jobs = [], done = [];
    root.traverse(function (o) {
      if (o.name === 'Armature') { u.h = o.userData.h; u.eyes = o.userData.eyes; }
      if (o.isBone && o.name === 'pelvis') u.sc = o.position.z / REF_PELVIS;
      if (!o.isMesh) return;
      var hair = o.name === 'Hair', L = /^LOD(\d)/.exec(o.name);
      o.castShadow = !hair; o.receiveShadow = true;
      o.userData.lods = hair ? [1, 1, 0] : L ? [0, +(L[1] === '1'), +(L[1] === '2')] : [1, 0, 0];
      // three.js culls a skinned mesh by a sphere of its own, measured once from the first pose it is drawn in: a roll
      // then showed a bald head. One sphere that holds any pose does for every mesh.
      o.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.5); o.boundingSphere = o.geometry.boundingSphere.clone();
      var m = o.material; if (done.indexOf(m) >= 0) return; done.push(m);
      if (low) { m.normalMap = null; if (jobs.indexOf(m.map) < 0) jobs.push(m.map); }
      m.map.anisotropy = low ? 2 : 6; m.map.encoding = T.sRGBEncoding; if (m.normalMap) m.normalScale.set(1, 1);
      if (hair) shadeHair(m); else shade(m, /^(marlow|dez|pip)/.test(name));
    });
    TEMPLATES[name] = root; u._name = name;
    return Promise.all(jobs.map(halve));
  }

  var NOSTAR = { value: new T.Color(0, 0, 0) };
  // How a person is shaded. The mesh carries what each part is made of (`_mat`: skin, gloss, eyeball, cloth that takes a
  // tint). Skin gets a little sheen and a warm edge where the light falls off, so a face does not look like painted
  // plastic; cloth a soft sheen in the sky's colour where it turns away from the eye, so a black suit keeps its shape
  // (lapels, sleeves, the line of the back) instead of being one dark cut-out; shoes, belts and visors their shine.
  // star: one of the three. They carry a line of the sky's light round their edges, more of it at night, so that whoever is played stands out from the bricks a street away
  function shade(m, star) {
    m.metalness = 0; m.roughness = 1; if (!m.userData.tint) m.userData.tint = { value: new T.Color(1, 1, 1) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = TL.R.rimU; sh.uniforms.uTint = m.userData.tint; sh.uniforms.uStar = star ? TL.R.starU : NOSTAR;
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = 'uniform vec3 uRim; uniform vec3 uTint; uniform vec3 uStar; varying vec4 vMat;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), uTint, vMat.w) * (1.0 - 0.13 * vMat.x);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(0.95, 0.35, vMat.y * (1.0 - vMat.x)), 0.58, vMat.x); roughnessFactor = mix(roughnessFactor, 0.1, vMat.z);')
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), cloth = (1.0 - vMat.x) * (1.0 - vMat.z);',
          '  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 0.95, 0.9), (1.0 - nv) * 0.6 * vMat.x);',
          '  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.03, 0.98, 0.97), vMat.x);',
          '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
          // (it fades out again at the very edge: at full strength there it drew a one-pixel pale outline round an arm
          // in front of the chest)
          '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * cloth * 0.55;',
          '  reflectedLight.indirectSpecular += uStar * (pow(1.0 - nv, 1.7) * smoothstep(0.0, 0.3, nv) + 0.05); }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(0.25, 1.0, max(max(vMat.x, vMat.z), vMat.y));');
    };
    m.customProgramCacheKey = function () { return 'tl-person'; };
  }
  // Hair is a few layers of cut-out cards. They are lit as one round head of hair: the mesh carries normals pointing out
  // of the skull, which must not flip on a card seen from behind. And they cast no shadow, because at a shadow map's
  // resolution each card drew a hard black patch on the next one and on the forehead (the head under them still does).
  function shadeHair(m) {
    m.alphaTest = 0.36; m.roughness = 0.7; m.envMapIntensity = 0.3; m.alphaToCoverage = !!(TL.R.q && TL.R.q.msaa);
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35; material.specularF90 = 0.12;');   // (a flat card's glancing sheen is what turned dark hair grey)
    };
    m.customProgramCacheKey = function () { return 'tl-hair'; };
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
    MASK.arms = A.mask(function (n) { return ARMRE.test(n) ? 1 : 0; }); MASK.body = A.mask(function (n) { return ARMRE.test(n) ? 0 : 1; });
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
  // A move that spins the whole body (d.turns): its turn is kept apart from its pose, as one running angle, and put back
  // when everything is mixed. A blend goes the short way round, and past half a turn the short way is the other one: mixed
  // as part of the pose, the hips went right round in one frame. The turn starts and ends the way the spin is going.
  function yawPel(P, a) {
    var q = P.q, i = PEL, z = Math.sin(a / 2), c = Math.cos(a / 2), x = q[i], y = q[i + 1], u = q[i + 2], w = q[i + 3];
    q[i] = c * x - z * y; q[i + 1] = c * y + z * x; q[i + 2] = c * u + z * w; q[i + 3] = c * w - z * u;
  }
  // How far in the turn is, 0 to 1: up to speed over the first third, then even, easing a little as the blow lands.
  function turnIn(u) {
    if (u >= 1) return 1; if (u <= 0) return 0;
    var a = 0.3, b = 0.7, c = 0.6, y = u < a ? u * u / (2 * a) : u < b ? a / 2 + u - a : a / 2 + u - a - c * (u - b) * (u - b) / (2 * (1 - b));
    return y / (1 - a / 2 - c * (1 - b) / 2);
  }
  function spinOf(m, ct, w, P) {
    var h = A.turned(m.c, ct), s = m.spin, full = 2 * Math.PI, d = m.def, t = m.t + m.laps * m.dur, T = d.hit ? contactT(d) : d.in || 0.13;
    if (!s) {
      s = m.spin = { h: h, w: 0, v: 0, base: M.clamp(poseHeading(P), -1, 1), dir: A.turned(m.c, m.c.dur) < h ? -1 : 1, on: 0, end: 0, home: 0, off: 0, cut: false };
      s.on = h - s.base; s.on -= full * Math.round(s.on / full); if (s.on * s.dir < -2) s.on += full * s.dir;
      s.end = s.on + A.turned(m.c, clipTime({ c: m.c, def: d, t: T, dur: m.dur, speed: m.speed, laps: 0 })) - h;
    }
    s.on += h - s.h; s.h = h; s.v = s.on;
    // The clip starts facing somewhere else, as much as half a turn away. Brought in with the pose, all of that went by in five frames.
    // It has its own way in, at an even speed, and is all there when the blow lands.
    if (t < T) s.v = s.end * turnIn(t / T);
    // Right round once and facing the front again after the blow: that is where it stops. Some clips turn on, and coming home from there took it round again.
    else if (!s.home && d.hit && t > d.hit[1] && s.on * s.dir > full - 0.1) s.home = t;
    if (s.home) s.v += (full * s.dir - s.v) * M.smooth((t - s.home) / 0.16);
    if (w < s.w - 1e-4 && !s.cut) {   // going out: home by the near way, or on round once it is past a third of a turn
      var by = s.v * s.w, to = by - full * Math.round(by / full); if (to * s.dir > 2.1) to -= full * s.dir;
      s.cut = true; s.off = (to - by) / s.w;
    }
    s.v += s.off; s.w = w; return s;
  }
  // The spinning clips step a metre to one side as they go round, and the hero doesn't: the foot landed beside whoever it was meant for
  // and the body slid home along the floor. The hips stay over the hero's own spot, with at most SWAY of the step left as a lean.
  var SWAY = 0.15;
  function onSpot(S, P) {
    var x = S.p[0] - P.p[0], y = S.p[1] - P.p[1], n = Math.sqrt(x * x + y * y); if (n < 1e-4) return;
    var k = SWAY * Math.tanh(n / SWAY) / n; S.p[0] = P.p[0] + x * k; S.p[1] = P.p[1] + y * k;
  }
  // While a whole-body move fades in, the hips under it keep the angle they started at from the move's own. Left to turn on
  // (a roll cut into by a kick, upside down), they passed half a turn from it and the blend swapped to the other way round.
  function holdPel(m, w, P, S) {
    if (m.held === 0) return;
    if (w > 0.999) { m.held = 0; return; }
    var i = PEL, q = P.q, r = S.q, x = r[i], y = r[i + 1], z = r[i + 2], u = r[i + 3], a, b, c, d;
    if (!m.held) { a = q[i]; b = q[i + 1]; c = q[i + 2]; d = q[i + 3]; m.held = [d * -x + a * u + b * -z + c * y, d * -y + b * u + c * -x + a * z, d * -z + c * u + a * -y + b * x, d * u + a * x + b * y + c * z]; return; }
    a = m.held[0]; b = m.held[1]; c = m.held[2]; d = m.held[3];
    var X = d * x + a * u + b * z - c * y, Y = d * y + b * u + c * x - a * z, Z = d * z + c * u + a * y - b * x, W = d * u - a * x - b * y - c * z, k = leftOf(m);
    if (k < 1) {   // cut off before it was fully in: let go of the hips as it fades, not all at once when it is gone (33 degrees in a frame)
      var g = q[i] * X + q[i + 1] * Y + q[i + 2] * Z + q[i + 3] * W < 0 ? k - 1 : 1 - k, n;
      X = X * k + q[i] * g; Y = Y * k + q[i + 1] * g; Z = Z * k + q[i + 2] * g; W = W * k + q[i + 3] * g;
      n = Math.sqrt(X * X + Y * Y + Z * Z + W * W) || 1; X /= n; Y /= n; Z /= n; W /= n;
    }
    q[i] = X; q[i + 1] = Y; q[i + 2] = Z; q[i + 3] = W;
  }
  function mixUpper(P, S, w, tmp, yaw, was) { if (w > 0.001) A.mix(P, meshSpace(P, tmp ? A.copy(tmp, S) : S, yaw), w, MASK.upper, was); }

  // ------------------------------------------------------------------ locomotion sets
  // Three sets of legs: at ease (0), weapon up or fists up (1: knees bent, the body quiet over them) and crouched (2);
  // per direction, the clips in order of speed. Women at ease have a walk and a run of their own.
  var GAIT = [
    { F: ['walk', 'jog', 'sprint'], B: ['walkB'], L: ['aimL', 'aimLr'], R: ['aimR', 'aimRr'] },
    { F: ['aimF', 'aimRun', 'jog', 'sprint'], B: ['aimB', 'aimBr'], L: ['aimL', 'aimLr'], R: ['aimR', 'aimRr'] },
    { F: ['crouchF', 'crouchRun'], B: ['crouchB'], L: ['crouchL'], R: ['crouchR'] }
  ];
  var GAIT_F = { F: ['walkF', 'runF', 'sprint'], B: GAIT[0].B, L: GAIT[0].L, R: GAIT[0].R };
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
  // how far up its list of clips (0 the slowest, 1 the next) a gait stands at this speed
  function gaitAt(names, s) {
    for (var i = names.length - 1; i > 0; i--) {
      var a = A.clips[names[i - 1]], b = A.clips[names[i]], lo = a.speed * 1.3, hi = b.speed * 0.8;
      if (hi < lo + 0.25) { var mid = (lo + hi) / 2; lo = mid - 0.12; hi = mid + 0.12; }
      if (s >= hi) return i;
      if (s > lo) return i - 1 + M.smooth((s - lo) / (hi - lo));
    }
    return 0;
  }
  // the two clips there. The band of speed between a walk and a run is narrow, and anyone braking crosses it in one
  // frame: so the change takes a little time as well (at most MIX of a change a second), or the arms jump from one to the other
  var MIX = 7;
  function speedBlend(names, s, out, was, k, dt) {
    var at = gaitAt(names, s); if (dt && was[k] >= 0) at = M.approach(was[k], at, MIX, dt); was[k] = at;
    var i = Math.min(names.length - 1, Math.floor(at)), u = at - i;
    out.push(A.clips[names[i]], 1 - u); if (u > 0) out.push(A.clips[names[i + 1]], u);
  }
  // how people stand about: the agent and the guards square and still, guests one of these each; and what each may do
  // now and then while standing with nothing else to do (one-shots that start and end in the plain idle)
  var IDLES = { m: ['idle', 'wait', 'scuff'], f: ['idleF', 'waitF', 'idleF'] };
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
  // contact. hips: how much of the clip's own hip turn to keep while the legs walk. keepWeapon: the hands stay on the
  // gun through it. fit: kept above the ground. reach: draw and holster (where the hand goes, see REACH). in/out: fades.
  // rise: after the contact the fist goes on up at this many metres a second instead of following the face, and the
  // elbow stays bent (an uppercut).
  var MOVES = {
    jab: { plant: true, dur: 0.42, hit: [0.1, 0.18], clip: 'jab', c0: 0.14, c1: 0.7, mask: 'strike', hand: 'l', fist: true, hips: 0.5, in: 0.09 },
    cross: { plant: true, dur: 0.5, hit: [0.14, 0.24], clip: 'cross', c0: 0.12, c1: 0.9, mask: 'strike', hand: 'r', fist: true, hips: 0.5, in: 0.09 },
    hook: { plant: true, dur: 0.6, hit: [0.2, 0.3], clip: 'hook', c0: 0.04, c1: 0.8, mask: 'strike', hand: 'l', fist: true, hips: 0.4 },
    uppercut: { plant: true, dur: 0.62, hit: [0.22, 0.32], rise: 2.4, clip: 'uppercut', c0: 0.06, c1: 0.75, mask: 'strike', hand: 'r', fist: true, hips: 0.4 },
    kick: { plant: true, dur: 0.72, hit: [0.26, 0.38], clip: 'kick', c0: 0.12, c1: 1.05, mask: 'full', foot: 'r', in: 0.09 },
    runPunch: { dur: 0.55, hit: [0.14, 0.26], push: 1.2, clip: 'hookR', c0: 0, c1: 0.85, mask: 'upper', hand: 'r', fist: true },
    stomp: { dur: 0.7, hit: [0.3, 0.4], proc: 'stomp' },
    gunWhip: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, mask: 'strike', hand: 'r', hips: 0.3 },
    gunButt: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, mask: 'strike', hips: 0.3, butt: true, keepWeapon: true, in: 0.05, out: 0.2 },   // gunWhip with a long gun
    swing: { dur: 0.7, hit: [0.24, 0.36], clip: 'bigSwing', c0: 0.18, c1: 1.0, mask: 'full', hand: 'r', two: true, in: 0.15, out: 0.2 },
    chop: { dur: 0.75, hit: [0.3, 0.4], clip: 'chop', c1: 0.68, mask: 'strike', hand: 'r', two: true, hips: 0.3, out: 0.2 },
    bigSwing: { dur: 0.95, hit: [0.36, 0.5], clip: 'bigSwing', c0: 0.08, c1: 1.1, mask: 'full', hand: 'r', two: true, in: 0.2, out: 0.25 },
    stab: { dur: 0.48, hit: [0.14, 0.22], clip: 'cross', c0: 0.12, c1: 0.9, mask: 'strike', hand: 'r', hips: 0.4, thrust: true, in: 0.05 },
    _throw: { dur: 1, clip: 'throw', mask: 'strike', hips: 0.4, in: 0.1, out: 0.2 },
    dodge: { dur: 0.42, clip: 'dodge', clipL: 'dodgeL', c0: 0.1, c1: 1.1, mask: 'full', keepWeapon: true, fit: true, in: 0.06, out: 0.12 },
    roll: { dur: 0.62, clip: 'roll', c0: 0.05, c1: 1.2, mask: 'full', fit: true, in: 0.1, out: 0.1 },
    jump: { dur: 0.5, hold: true, proc: 'jump', clip: 'leap', keepWeapon: true, in: 0.06 },
    jumpUp: { dur: 0.5, hold: true, proc: 'jump', clip: 'hop', keepWeapon: true, in: 0.06 },
    land: { dur: 0.45, proc: 'land', keepWeapon: true, in: 0 },
    hardLand: { jolt: true, dur: 0.75, clip: 'hardLand', c1: 1.15, mask: 'full', keepWeapon: true, fit: true, in: 0.03 },
    climb: { dur: 0.95, clip: 'climb', mask: 'full', in: 0.08 },
    mantle: { dur: 0.6, clip: 'climb', mask: 'full', in: 0.06 },
    vaultLean: { dur: 1 },
    vault: { dur: 0.62, clip: 'vault', c0: 0, c1: 0.66, mask: 'full', keepWeapon: true, in: 0.05, out: 0.2 },   // over the edge of a roof: a knee up, the legs under him, and down (captured)
    getUp: { dur: 1.1, proc: 'getUp', in: 0, out: 0.3 },
    drawChest: { dur: 0.45, reach: 'chest', draw: true }, holsterChest: { dur: 0.4, reach: 'chest' },
    drawBack: { dur: 0.55, reach: 'back', draw: true }, holsterBack: { dur: 0.45, reach: 'back' },
    draw: { dur: 0.42, reach: 'hip', draw: true }, holster: { dur: 0.38, reach: 'hip' },
    pickup: { dur: 1.1, clip: 'pickup', c0: 0.15, c1: 1.95, mask: 'pickup', in: 0.12, out: 0.2 },
    dropW: { dur: 0.45, reach: 'drop', bell: true },
    shellLoad: { dur: 0.48 },
    guard: { dur: 1, hold: true, pose: 'guard', fist: true, in: 0.15 },
    stumble: { dur: 0.9, clip: 'stumble', c1: 1.2, mask: 'upper', keepWeapon: true },
    blindFire: { dur: 1, hold: true, proc: 'blind', in: 0.15 },
    swim: { dur: 1.3, loop: true, hold: true, proc: 'swim', in: 0.2 },
    brake: { dur: 0.55, clip: 'brake', c1: 0.7, mask: 'upper', keepWeapon: true },
    // From the site's animation engine (../groundbreaker/tools/moves/bake.js threeline). go: when the wind-up ends and the blow itself starts, so it is quick
    // however long it was wound up. step: the clip takes a stride of its own, so the feet go where it puts them. soft: walking off ends it.
    // Marlow's hands: all of him behind each one
    right: { plant: true, dur: 0.56, hit: [0.14, 0.22], go: 0.08, clip: 'cross2', c0: 0.03, c1: 0.95, mask: 'strike', hand: 'r', fist: true, hips: 0.5, in: 0.07, out: 0.22, soft: 0.26 },
    left: { plant: true, dur: 0.6, hit: [0.17, 0.26], go: 0.09, clip: 'hook2', c0: 0.02, c1: 0.9, mask: 'strike', hand: 'l', fist: true, hips: 0.4, in: 0.08, out: 0.22, soft: 0.28 },
    haymaker: { plant: true, dur: 0.72, hit: [0.17, 0.26], go: 0.1, clip: 'haymaker', c0: 0.08, c1: 1.05, mask: 'strike', hand: 'r', fist: true, hips: 0.4, in: 0.13, out: 0.26, soft: 0.34 },
    // how the other two finish: Dez all the way round, Pip off the ground
    whirl: { plant: true, dur: 0.84, hit: [0.26, 0.38], go: 0.1, clip: 'whirl', c0: 0.04, c1: 1.32, mark: 0.35, mask: 'full', foot: 'r', turns: true, in: 0.13, out: 0.2 },
    hopKick: { plant: true, dur: 0.78, hit: [0.26, 0.38], go: 0.14, clip: 'hopKick', c0: 0, c1: 1.1, mark: 0.39, mask: 'full', foot: 'r', turns: true, in: 0.13, out: 0.18 },
    // thrown: the arm goes back and waits, and then it is all quick
    hurl: { dur: 1.1, hit: [0.6, 0.7], go: 0.46, clip: 'hurl', c0: 0.02, c1: 0.98, mask: 'strike', hand: 'r', hips: 0.3, in: 0.16, out: 0.3 },
    // knocked back or yanked off the feet: the arms and back show it while the legs try to keep up
    reel: { dur: 0.62, clip: 'stagger', mask: 'upper', keepWeapon: true, in: 0.04, out: 0.24 },
    // pulling up from a run: the feet out in front, the weight back over the heels
    halt: { dur: 0.6, clip: 'brake', c0: 0.27, c1: 0.8, mask: 'strike', in: 0.07, out: 0.28, soft: 0.12, far: 0.38 },   // far: how much further out in front the foot goes than in the capture, whose man was running at half the pace (_legs)
    // turning back at a run: the hero brakes upright, then goes round over the planted foot (AP.pivot)
    about: { dur: 0.62, clip: 'brake', c0: 0.16, c1: 0.8, mask: 'strike', legs: 1, in: 0.13, out: 0.3, soft: 0.16 },
    absorb: { dur: 0.72, clip: 'absorb', c1: 0.86, mask: 'strike', in: 0.15, out: 0.36, soft: 0.1 },
    absorbRun: { dur: 0.4, clip: 'absorbRun', c1: 0.5, mask: 'upper', in: 0.13, out: 0.24 }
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
  var GETUP = { getUpF: { speed: 2.0, end: 2.3, feet: 1.22 }, getUpB: { speed: 1.25, end: 1.53, feet: 0.72 } };   // feet: when both feet are down, and from then on they stay where they are put (_legs)
  // whole-body clips asked for by another name
  var FULL_ALIAS = {
    sitIdle: function () { return 'drive'; },
    hit: function () { return Math.random() < 0.5 ? 'hitChest' : 'hitHead'; }
  };
  // upper: the upper-body layers (aiming, strikes) still play over it; keep: the hands stay on the gun; wMax: how much
  // of it shows; seat: hips at the height a car seat puts them
  var FULL_META = { sitIdle: { upper: true, keep: true, seat: true }, hit: { keep: true, wMax: 0.8 } };

  function sameBones(a, b) {
    if (!a || !b || a.bones.length !== b.bones.length) return false; for (var i = 0; i < a.bones.length; i++) { if (a.bones[i] !== b.bones[i]) return false; for (var j = 0, p = a.boneInverses[i].elements, q = b.boneInverses[i].elements; j < 16; j++) if (Math.abs(p[j] - q[j]) > 1e-6) return false; } return true;
  }
  // ------------------------------------------------------------------ the actor
  function Actor(kind, opts) {
    opts = opts || {};
    var list = KINDS[kind] || [kind], name = opts.body || list[Math.floor(Math.random() * list.length)], def = BODIES[name], tpl = TEMPLATES[name];
    this.kind = kind; this.body = name; this.def = def;
    this.root = new T.Group();
    var model = this.model = T.SkeletonUtils.clone(tpl);
    this.root.add(model);
    var bones = this.bones = {}, meshes = this.meshes = [], sks = this._sks = [];
    model.traverse(function (o) {
      if (o.isBone) bones[o.name] = o;
      if (!o.isMesh) return;
      // body, hair and the simpler bodies hang on the same bones: one skeleton for all of them is worked out and sent to the graphics once, not once each
      if (o.skeleton && !sks.some(function (s) { if (!sameBones(s, o.skeleton)) return false; o.skeleton = s; return true; })) sks.push(o.skeleton);
      meshes.push(o); o.visible = !!o.userData.lods[0];
    });
    this.lodLevel = 0;
    this.height = tpl.userData.h; this.hs = this.height / 1.8;
    this.sc = tpl.userData.sc || 1;
    this.jb = A.bones.map(function (n) { return bones[n] || null; });
    this.P = A.pose(); this.T1 = A.pose(); this.T2 = A.pose();
    this._seatH = 0.63 * this.hs * 1.04 / this.sc;
    this.st = { speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 };
    var sex = this.sex = def.fem ? 'f' : 'm';
    this._gait = def.fem ? [GAIT_F, GAIT[1], GAIT[2]] : GAIT;
    this.phase = Math.random(); this._idleN = def.fem ? 'idleF' : 'idle'; this._idleT = Math.random() * 15; this._still = 0; this._habitN = 0;
    this._ov = null; this._ovs = []; this._setW = [1, 0, 0];
    this._cw = 0; this._sw = 0; this._rw = 0; this._spw = 0; this._mW = 0; this._sec = 'F'; this._secW = { F: 1, L: 0, R: 0, B: 0 }; this._warp = 0; this._k = 1; this._rate = 1; this._fast = false; this._gl = [];
    this._lean = 0; this._pitchLean = 0; this._breath = Math.random() * 6;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.fulls = []; this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._upperName = null; this._upFade = 0.2;
    this._mode = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1 };
    this._we = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1, reach: 0, butt: 0 };
    this._hb = null; this._kickT = 9; this._kickK = 1; this._kick = 0; this._bolt = -1; this._boltSp = 1;
    this.layers = {}; this._ll = []; this.tilt = new T.Quaternion(); this.tiltH = 0.95; this.shift = new T.Vector3(); this.handAt = null; this.before = null; this.after = null;
    this.visibleFlag = true; this.rag = null;
    // which way the face looks in the head bone's own frame, from the rest pose (looking along the body's forward)
    if (this.bones.Head) {
      this.root.updateMatrixWorld(true);
      var hq0 = this.bones.Head.getWorldQuaternion(new T.Quaternion()), rq0 = this.root.getWorldQuaternion(new T.Quaternion());
      this._headFwd = new T.Vector3(0, 0, 1).applyQuaternion(rq0).applyQuaternion(hq0.invert()).normalize();
    }
    this._snap = true; this.update(0); this._snap = false;
    this._lk = null;                    // (made at the origin: the feet take their ground where the actor is put)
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
  // a pose held over the body: { pose: library pose or (T1, layer) => fills T1, w: now, to: wanted, rate: per second, mask,
  // space: 'chest' keeps the chest's own facing (as aiming does) }. Kept in the order they were first asked for.
  AP.layer = function (name, o) {
    var l = this.layers[name]; if (!l) { l = this.layers[name] = { name: name, pose: null, w: 0, to: 0, rate: 6, mask: null, space: null, t: 0 }; this._ll.push(l); }
    if (o) for (var k in o) l[k] = o[k]; return l;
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
    // the one before it is not dropped but fades under it, so one blow runs into the next instead of the body jumping between them
    var spun = false, slow = 0; if (!o.stack) { /* the same hand again, still on its way down: it has the width of the body to cross, so it takes longer over it */ if (def.hand && !def.turns && this.moves.some(function (m) { return m.def.hand === def.hand && !m.def.proc && !m.old && m.t > .1; })) slow = .12; var over = Math.max(0.09, (def.in != null ? def.in : 0.08) * 1.6); this.moves = this.moves.filter(function (m) { if (m.hold && m.name !== name) return true; if (m.def.proc) return false; m.old = true; m.hold = false; var out = over; if (m.def.turns && m.t > .1) { out = Math.max(over, .165); spun = true; } if (!m.def.turns && !m.keep) { /* one that doesn't spin stays whole under the new one until that is all there: fading at once, the two together let the arms drop to the guard and out again, in a frame */ m.w *= leftOf(m); m.eased = false; m.keep = Math.max(.09, def.in || .08, slow); m.fadeOut = m.keep + .10; m.fadeT = 0; } else if (!m.keep && (!m.fadeOut || m.fadeOut - m.fadeT > out)) { m.w = m.w * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); m.fadeOut = out; m.fadeT = 0; } return true; }); }
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0, fadeT: 0, dur: def.dur, env: 0, laps: 0, tin: spun ? Math.max(def.in || .08, .13) : slow > (def.in || .08) ? slow : 0 };   // (a body coming out of a spin has further to go: it takes longer over it)
    if (def.clip) {
      var sd = Math.sin(this.st.dir || 0), left = def.clipL && (Math.abs(sd) > 0.2 ? sd > 0 : Math.random() < 0.5);
      m.c = A.clips[left ? def.clipL : def.clip]; if (!m.c) return null;
    }
    if (name === 'getUp') { var gu = GETUP[this._getUp] ? this._getUp : 'getUpB'; m.c = A.clips[gu]; m.g = GETUP[gu]; m.dur = m.g.end / m.g.speed; this._getUp = null; }
    this.moves.push(m);
    return m;
  };  /* A blow with a warning. The arms come up slowly and wait at the top, then the blow goes at full speed and lands
     as the warning ends. Slowing the whole move to fit the warning made every blow drift in. After it the arms come
     down over all that is left of the move. */
  AP.windUp = function (name, secs) {
    var had = this.moves.map(function (o) { return [o, o.fadeOut > 0 && !o.keep ? Math.min(1, o.fadeT / o.fadeOut) : 0]; });
    var m = this.move(name), h = m && m.def.hit;
    /* An arm still raised from a blow that never came goes over to this one slowly, not in the few frames a real blow takes. */
    had.forEach(function (x) { var o = x[0]; if (o.old && o.snap != null && o.t <= o.snap) { o.keep = 0; o.fadeOut = .3; o.fadeT = .3 * x[1]; } });
    if (!h) return m;
    var top = h[0] * .5, blow = h[0] + .02 - top;
    m.snap = top; m.tin = top * .75; m.tout = m.dur - h[1] - .03; m.speed = top / Math.max(.06, secs - blow);
    return m;
  };

  // knock: seconds, for a blow that a hit breaks off. The swing stops where it is, the body lets go in the usual .15 s and the arms take this long to fall. Let go in .15 s with the swing still running, they whipped half a metre in a frame
  AP.endMove = function (name, knock) { this.moves.forEach(function (m) { if (!name || (name.test ? name.test(m.name) : m.name === name)) { if (!m.fadeOut) { m.fadeOut = knock || 0.15; m.eased = true; if (knock) { m.speed = 0; m.snap = 0; m.knock = true; } } } }); };
  /* turning round at a run: the foot out in front stays where it is while the body goes round over it, and ends up behind as the one that pushes off;
     the other is picked up and comes round to the new front. hold, off: how long the planted foot stays and how long it takes to leave; round: the step; lift: how high */
  var PIVOT = { hold: 0.07, off: 0.11, round: 0.15, end: 0.2, lift: 0.1 };
  AP.pivot = function () {
    var f = this._lf, R = this.root; if (!f || this._pv) return;
    var on = (f.r.x - f.l.x) * Math.sin(R.rotation.y) + (f.r.z - f.l.z) * Math.cos(R.rotation.y) > 0 ? 'r' : 'l';
    this._pv = { t: 0, on: on, l: f.l.clone(), r: f.r.clone() }; this.phase = on === 'r' ? 0.8 : 0.3;
  };
  AP.moveOf = function (name) { for (var i = 0; i < this.moves.length; i++) if (this.moves[i].name === name && !this.moves[i].old) return this.moves[i]; return null; };
  AP.setAim = function (p, y) { this.aimPT = p; this.aimYT = y; };
  // A BLOW TAKEN. Hit FROM a direction (world): the back, the neck and the hips are each a weight on a spring, knocked their own way by each kind of
  // blow. They snap away, come back past where they were and settle, the feet stay where they are and the knees give. how: the blow's name in MOVES
  //   back, head: bent away (rad) · turn, look: the chest and the face knocked round, + to their left · tip: the head on its side · give: the knees (m) · hips: pushed back (m)
  var HITS = {
    any: { back: .50, head: .55, turn: 0, look: 0, tip: 0, give: .07, hips: .09 },
    jab: { plant: true, back: .34, head: .70, turn: -.10, look: .12, tip: 0, give: .03, hips: .05 }, right: { back: .56, head: .30, turn: -.42, look: -.60, tip: -.30, give: .08, hips: .10 }, left: { back: .36, head: .15, turn: .46, look: .70, tip: .40, give: .09, hips: .07 },
    kick: { back: -.62, head: -.55, turn: 0, look: 0, tip: 0, give: .10, hips: .26 }, haymaker: { back: .60, head: .50, turn: -.6, look: -.7, tip: -.4, give: .14, hips: .16 }, uppercut: { back: .50, head: 1.0, turn: 0, look: 0, tip: 0, give: -.05, hips: .10 },
    whirl: { back: .20, head: .15, turn: .6, look: .7, tip: .5, give: .12, hips: .16 }
  };
  HITS.cross = HITS.right; HITS.hook = HITS.left; HITS.hopKick = HITS.kick; C.HITS = HITS;
  var HW = [12, 12, 13, 15, 15, 16, 10, 11, 11], HZ = .42;   // (how quick each is, rad/s: pitch, roll and turn of the back, of the head, then knees, and the hips to the side and forward)
  AP.flinch = function (fx, fz, k, how) {
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), lx = fx * c - fz * s, lz = fx * s + fz * c, l = Math.hypot(lx, lz) || 1, h = HITS[how] || HITS.any, b = this._hb || (this._hb = { x: new Float64Array(9), v: new Float64Array(9) }), r = .88 + Math.random() * .24, f = lz / l, i, to;
    lx /= l; lz /= l; k = Math.min(1.4, k) * r; to = [-lz * h.back, lx * Math.abs(h.back), h.turn * f, -lz * h.head, lx * Math.abs(h.head) + h.tip * f, h.look * f, h.give, -lx * h.hips, -lz * h.hips];   // (the hips' way is in the springs: a second blow from the other side turns it, never flips it)
    for (i = 0; i < 9; i++) b.v[i] = b.v[i] * .4 + to[i] * k * HW[i] / .62;
  };
  AP._takeBlow = function (dt) {
    var h = this._hb, b = this.bones, n = Math.max(1, Math.ceil(dt / .009)), d = dt / n, i, j, e = 0; for (i = 0; i < 9; i++) { for (j = 0; j < n; j++) { h.v[i] += (-h.x[i] * HW[i] * HW[i] - 2 * HZ * HW[i] * h.v[i]) * d; h.x[i] += h.v[i] * d; } e += Math.abs(h.x[i]) + Math.abs(h.v[i]) * .05; } if (e < .01) { this._hb = null; return; }
    var x = h.x, sp = [['spine_01', .40], ['spine_02', .32], ['spine_03', .28]], hd = [['neck_01', .42], ['Head', .58]];
    for (i = 0; i < 3; i++) { j = b[sp[i][0]]; if (!j) continue; rotWorld(j, _q.setFromAxisAngle(AXL, x[0] * sp[i][1])); rotWorld(j, _q.setFromAxisAngle(AXF, x[1] * sp[i][1])); rotWorld(j, _q.setFromAxisAngle(UP, x[2] * sp[i][1])); }
    for (i = 0; i < 2; i++) { j = b[hd[i][0]]; if (!j) continue; rotWorld(j, _q.setFromAxisAngle(AXL, x[3] * hd[i][1])); rotWorld(j, _q.setFromAxisAngle(AXF, x[4] * hd[i][1])); rotWorld(j, _q.setFromAxisAngle(UP, x[5] * hd[i][1])); }
    // the arms are left behind by the chest
    ['l', 'r'].forEach(function (s, q) { var u = b['upperarm_' + s], lo = b['lowerarm_' + s]; if (!u) return; rotWorld(u, _q.setFromAxisAngle(AXL, M.clamp(-x[0] * 1.5 - (q ? 1 : -1) * x[2] * .7, -.9, .9))); rotWorld(u, _q.setFromAxisAngle(AXF, (q ? -1 : 1) * Math.min(.5, Math.abs(x[0]) * .8))); if (lo) rotWorld(lo, _q.setFromAxisAngle(AXL, -Math.min(.7, Math.abs(x[0]) * 1.1))); });
  };
  // the ragdoll takes over: drop every layer
  AP.resetAnim = function () { this._hb = null; this.fulls = []; this.moves = []; this._upperName = undefined; this._blendFrom = null; this._lk = this._pv = this._lf = null; this._bolt = -1; this._ovs = []; this._idleAsk = null; };
  // The ragdoll lets go (TL.Rag.release): the get-up clip for how the body lies (face up or face down) is lined up with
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
    this._blendFrom = snap; this._blendWas = {}; this._blendT = this._blendMax = 0.5;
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
    var W = TL.W; if (!W || !W.ray) return 1;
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
    this.moves = []; this.aimPT = this.aimYT = 0; this.lhWant = 0; this.reloadU = null; this._hb = null; this._bolt = -1; this._lk = null;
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
    var d = this.dead, W = TL.W, b = this.bones; d.t += dt;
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
    if (obj) { obj.userData.oneHandMelee = !!obj.userData.melee; this.root.add(obj); }
  };
  AP.setVisible = function (v) { this.root.visible = v; this.visibleFlag = v; };

  // ------------------------------------------------------------------ per frame
  var TURN = 20;   // radians a second: the most a hero's joint turns by itself
  var LEG = ['thigh_', 'calf_', 'foot_'], _lq = new T.Quaternion();
  AP.update = function (dt) {
    if (this.rag) { var rg = this.rag; if (!(rg.frozen && rg.posed)) { rg.pose(this); rg.posed = rg.frozen; if (this.held) this._handsFar(); } return; }   // (what they hold goes down with them)
    // ---- LOD by camera distance
    var cam = TL.R && TL.R.camera;
    if (cam) {
      var d = cam.position.distanceTo(this.root.position), L = TL.R.q ? TL.R.q.lod : C.lod;
      var lvl = d < L[0] || this.isPlayer ? 0 : d < L[1] ? 1 : 2;
      if (lvl !== this.lodLevel) {
        this.lodLevel = lvl;
        this.meshes.forEach(function (m) { m.visible = !!m.userData.lods[lvl]; });
        if (this.onLod) this.onLod(lvl);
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
    var P = this._pose();
    // the hero's poses of the air and the wall lie up to half a turn apart (an arm up on the line, an arm down on the brick), and
    // the short way between two such poses swaps sides: the arm was somewhere else in one frame. A joint only turns so fast. A blow,
    // a body thrown by one and a hard landing (`jolt`) are as fast as they were made
    var quick = this._snap || this.moves.some(function (m) { return m.env > 0.02 && (m.knock || m.def.hit || m.def.jolt); });
    if (this._ll.length) A.cap(P, this._last || (this._last = {}), TURN * dt, quick);
    this._apply(P);
    // the body turns about its middle in the air
    this.model.quaternion.copy(this.tilt); this.model.position.set(0, -this.tiltH, 0).applyQuaternion(this.tilt); this.model.position.y += this.tiltH; this.model.position.add(this.shift);
    if (this._blendFrom) this._ragBlend(dt);
    this.root.updateMatrixWorld(true);
    if (this.before) this.before(dt);
    this._ikd = false; this._post(dt);
    if (this._ll.length) this._letLegs(dt, quick);
    if (this.dead) this._deadFit(dt);
    if (fresh) this._snap = false;
  };

  // A foot that stays where it came down pulls its leg out straight behind a sprint, and the moment it is let go (it lifts, or the
  // ground ends under it) the knee folded in one frame. From there the leg catches up with its pose no faster than a joint turns
  AP._letLegs = function (dt, quick) {
    var L = this._ld || (this._ld = { l: { on: false }, r: { on: false } }), b = this.bones, FP = this._fp, runs = (this.st.speed || 0) >= 2;
    for (var i = 0; i < 2; i++) {
      var s = i ? 'r' : 'l', c = L[s], late = false, down = this._ikd && (!FP || FP[s].on || !runs);
      for (var j = 0; j < 3; j++) {
        var n = LEG[j], q = b[n + s] && b[n + s].quaternion; if (!q) continue;
        if (!c[n]) c[n] = q.clone();
        else { if (c.on && !down && !quick && c[n].angleTo(q) > TURN * dt) { q.copy(_lq.copy(c[n]).rotateTowards(q, TURN * dt)); late = true; } c[n].copy(q); }
      }
      c.on = !quick && ((this._ikd && runs) || late);   // from standing there is nothing to catch up with
    }
  };

  // ---- 1: times and weights
  // how much of a move that is fading out is left. One that is cut off (endMove) eases to a stop: some blows are mixed in twice, over the arms and over
  // everything, so an even fade moves the arm fastest in its very last frame
  function leftOf(m) {
    if (!(m.fadeOut > 0)) return 1; var k = m.keep || 0, u = M.clamp((m.fadeT - k) / (m.fadeOut - k), 0, 1);
    return k || m.eased ? 1 - M.smooth(u) : 1 - u;
  }
  function envOf(m) {
    var d = m.def, tin = m.tin || (d.in != null ? d.in : 0.08), tout = m.tout || (d.out != null ? d.out : 0.15), e = m.w;
    if (tin > 0) e *= M.smooth((m.t + m.laps * m.dur) / tin);
    if (!m.hold && tout > 0) e *= 1 - M.smooth((m.t - (m.dur - tout)) / tout);
    e *= leftOf(m);
    return e;
  }
  // when a strike connects (move time): a frame after its hit window opens, which is when the game deals the blow
  function contactT(d) { return d.hit[0] + 0.02; }
  // where in the clip the blow lands: the clip's own mark, unless the move knows better (a spin's heel is out in front before the mark says so)
  function markOf(m) { return m.def.mark != null ? m.def.mark : m.c.hit; }
  // the clip time of a move at move time t: the clip's own contact lands on the contact
  function clipTime(m) {
    var d = m.def, t = Math.min(m.t, m.dur), c0 = d.c0 || 0, c1 = d.c1 != null ? Math.min(d.c1, m.c.dur) : m.c.dur;
    if (d.hit && m.c.hit != null) {
      var hm = contactT(d), at = markOf(m);
      if (d.go && m.c.go != null && t < hm) return t < d.go ? c0 + (Math.max(c0, m.c.go) - c0) * t / d.go : Math.max(c0, m.c.go) + (at - Math.max(c0, m.c.go)) * (t - d.go) / (hm - d.go);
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
    var PW = 0, PL = null, GU = 0, FA = 0, MF = 0, KF = 0, MW = 0, reachW = 0, reach = null, guardW = 0, fist = 0, strikeW = 0, buttW = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def;
      m.t += dt * m.speed;
      if (m.snap && m.t >= m.snap) { m.t = m.snap + (m.t - m.snap) / m.speed; m.speed = 1; m.snap = 0; }
      if (m.fadeOut > 0) { m.fadeT += dt; if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (d.loop && m.t >= m.dur) { m.t %= m.dur; m.laps++; }
      if (m.t >= m.dur && !m.hold) { m.done = true; continue; }
      if ((d.soft ? m.t > d.soft : d.proc === 'getUp' && m.t > m.dur * 0.6) && (st.speed || 0) > 0.6 && !m.fadeOut) m.fadeOut = 0.25;
      m.env = envOf(m);
      if (d.far) FA = Math.max(FA, m.env * d.far);
      if (d.plant && m.env > PW) { PW = m.env; PL = d.foot === 'r' ? 'l' : 'r'; this._plantH = d.mask === 'full' ? .35 : .08; }
      if (d.mask === 'full' || d.proc === 'getUp' || d.proc === 'swim' || (d.proc === 'jump')) { if (m.step) m.legs = Math.max(0, (m.legs === undefined ? 1 : m.legs) - dt / m.step); MF = Math.max(MF, m.legs < 1 ? m.env * M.smooth(m.legs) : m.env); if (!d.plant) KF = Math.max(KF, (m.legs < 1 ? m.env * M.smooth(m.legs) : m.env) * (m.g ? 1 - M.smooth((m.t * m.g.speed - m.g.feet) / .2) : 1)); if (m.g) GU = Math.max(GU, m.env); if (!d.keepWeapon) MW = Math.max(MW, m.env); }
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
    this._MF = MF; this._KF = KF; this._plantW = PW; this._gu = GU; this._far = FA; if (PL) this._plantF = PL; this._guardW = guardW; this._fist = fist; this._strikeW = strikeW; this._buttW = buttW;
    for (i = 0; i < this._ll.length; i++) { var ly = this._ll[i]; ly.t += dt; ly.w = snap ? ly.to : M.approach(ly.w, ly.to, ly.rate, dt); }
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
    we.butt = 0; if (buttW > 0) { for (k in we) we[k] *= 1 - buttW; we.butt = buttW; }
    // the stances' reference poses (over the whole upper body when aimed, over the arms when the gun is carried)
    var nb = 1 - Fb;
    this._refW = { rU: we.shoulder * nb, rA: (we.low + we.port + we.reload + we.blind + we.butt) * nb, pU: we.pAim * nb, pA: we.pLow * nb, gU: guardW * nb * (held ? 0 : 1) };
    // the left hand on the gun
    var lt = 0;
    if (gun) { lt = pistol ? we.pAim + we.pLow + we.reload : we.shoulder + we.low + we.port + we.reload + we.blind + we.butt; if (this.lhWant != null) lt = this.lhWant; }
    this.lhW = snap ? lt : M.approach(this.lhW, lt, 7, dt);
    // recoil: a quick kick back and up, settling over a tenth of a second
    this._kickT += dt; var kt = this._kickT;
    this._kick = (kt < 0.025 ? kt / 0.025 : Math.exp(-(kt - 0.025) / 0.06)) * this._kickK * (kt < 0.5 ? 1 : 0);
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
    // (somebody who stops dead or leaves the ground keeps the stride they were in while it fades: picking the walk for a speed of nothing changed every limb in one frame)
    // (stepping sideways, the walk and the run hold the hips a good way apart: somebody who stops in three frames went from one to the other in one of them, and the whole trunk with it)
    var gs = this._gs == null || snap ? s : s < 0.05 && this._mW > 0.02 ? this._gs : M.approach(this._gs, s, this._sw > 0.5 ? M.lerp(3.5, 70, M.sat(Math.max(s, this._gs) - 1.3)) : 70, dt); this._gs = gs;
    var gl = this._gl; gl.length = 0;
    var at = this._mix || (this._mix = []), still = snap || this._mW < 0.02;   // standing: nothing to change from
    var Ts = 0, Vs = 0, Ws = 0, Rm = 0;
    for (var g = 0; g < 3; g++) {
      var gw = set[g]; if (gw < 0.001) continue;
      for (i = 0; i < 4; i++) {
        k = SECS[i]; if (sw[k] < 0.001) continue;
        _gl2.length = 0; speedBlend(this._gait[g][k], gs / sc, _gl2, at, g * 4 + i, still ? 0 : dt);
        for (var j = 0; j < _gl2.length; j += 2) {
          var c = _gl2[j], ww = gw * sw[k] * _gl2[j + 1]; if (ww < 0.001) continue;
          gl.push(c, ww); Ts += ww * c.dur; Vs += ww * c.speed * sc; Ws += ww; Rm += ww * RATE[k];
        }
      }
    }
    if (Ws > 0) {
      // slower than the clips: shorter steps as well as slower ones (a person strolling does not take marching strides in
      // slow motion), the two in equal parts; faster: quicker steps up to the limit, then longer ones
      var Tb = Ts / Ws, vb = Vs / Ws, r = s / Math.max(0.05, vb), rt = (r < 1 ? Math.max(0.45, Math.sqrt(r)) : Math.min(r, Rm / Ws)) * (this.quick || 1);
      var kk = M.clamp(r / rt, 0.6, 1.6);
      if (this._mW < 0.02 && mW >= 0.02 && !snap) this.phase = 0.55;   // set off on the right foot
      if (s > 0.01) this.phase = (this.phase + dt * rt / Tb) % 1;
      this._k = snap ? kk : M.damp(this._k, kk, 8, dt); this._rate = rt;
      this._vb = vb;
    }
    this._mW = snap ? mW : M.approach(this._mW, mW, 6, dt); this._gnd = snap || this._gnd == null ? (this.airborne ? 0 : 1) : M.approach(this._gnd, this.airborne ? 0 : 1, 8, dt); /* how much of him stands: it comes in over an eighth of a second, or both arms went from the fall to the guard in the frame he touched down */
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
    if (this.stand) list = this.stand.way.habits;
    this._ease = 0; if (!list || s > 0.05 || this._cw > 0.05 || this._rw > 0.05 || this._sw > 0.05 || this._F > 0 || this.moves.length || this.dead || (at && at !== 'holdRifle')) {
      this._still = 0; for (i = 0; i < L.length; i++) if (L[i].once) L[i].to = 0;
      return;
    }
    this._ease = this.airborne ? 0 : 1; this._looks = n ? 0 : 1; var W = this.stand && this.stand.way.wait || [8, 9];
    this._still += dt; if (this._still < (this._habitAt || (this._habitAt = W[0] * (1 + Math.random()))) || n) return;
    this._still = 0; this._habitAt = W[1] * (1 + Math.random() * 1.5);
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
      A.mix(P, T1, f.w);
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
    var nb = 1 - this._Fb, sp = this.st.speed || 0, still = M.smooth(this._gnd) * (1 - mW) * (1 - this._cw);   // (in the air there is no stance to take: the legs are as the layers have them)
    if (REF.guard && rw.gU > 0.001) { mixUpper(P, REF.guard, rw.gU, T2); A.mix(P, REF.guard, rw.gU * still); }
    this._hipYaw = 0; this._swimW = 0; this._stand = still; var turn = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def, w = m.env; if (w < 0.001) continue;
      if (m.c && d.clip && !d.proc) {
        var ct = clipTime(m), sp1 = null; A.sample(m.c, ct, T1); if (!m.was) { m.was = {}; m.was2 = {}; }
        if (d.turns) { sp1 = spinOf(m, ct, w, P); yawPel(T1, sp1.base - sp1.h); onSpot(T1, P); }
        if (turn) turn *= 1 - Math.min(1, d.mask === 'full' ? w : d.mask === 'strike' ? w * nb * still : 0);
        if (sp1) turn += sp1.v * w * (m.legs < 1 ? M.smooth(m.legs) : 1);
        if (d.mask === 'full' && m.legs < 1) { A.mix(P, T1, w * M.smooth(m.legs), MASK.lower, m.was2); A.mix(P, T1, w, MASK.upper, m.was); }
        else if (d.mask === 'full' && m.knock) { var bw = w * (1 - M.smooth(M.clamp(m.fadeT / 0.15, 0, 1))) / Math.max(leftOf(m), 0.001); holdPel(m, bw, P, T1); A.mix(P, T1, bw, MASK.body, m.was); A.mix(P, T1, w, MASK.arms, m.was); }
        else if (d.mask === 'full') { holdPel(m, w, P, T1); A.mix(P, T1, w, null, m.was); }
        else if (d.mask === 'strike') { mixUpper(P, T1, w * nb, T2, 0, m.was); A.mix(P, T1, w * nb * still, null, m.was2); }
        else if (d.mask === 'pickup') { var lw = w * nb * (1 - M.smooth(sp / 0.8)); A.mix(P, T1, lw, MASK.lower); mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D, m.was); }
        else mixUpper(P, T1, w * nb, null, (d.yaw || 0) * D, m.was);
        if (d.hips && m.c.hit != null) this._hipYaw += (A.heading(m.c, ct) - A.heading(m.c, markOf(m))) * d.hips * w * (1 - still);
      } else if (d.proc === 'getUp') {
        A.sample(m.c, Math.min(m.t * m.g.speed, m.g.end), T1); A.mix(P, T1, w);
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
    if (turn) yawPel(P, turn);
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
    this._blendT -= dt; var bu = M.smooth(Math.max(0, this._blendT / this._blendMax)), b = this.bones, was = this._blendWas;
    for (var k in this._blendFrom) { var bb = b[k]; if (bb && k !== 'pelvis') A.toward(bb.quaternion, this._blendFrom[k], bu, was[k] || (was[k] = {})); }
    var pb = b.pelvis;
    if (this._blendPelW) {
      pb.parent.updateWorldMatrix(true, false);
      _rbp.copy(this._blendPelW); pb.parent.worldToLocal(_rbp); pb.position.lerp(_rbp, bu);
      pb.parent.getWorldQuaternion(_rbq).invert().multiply(this._blendPelQ); A.toward(pb.quaternion, _rbq, bu, was.pelvis || (was.pelvis = {}));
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
    var rq = this.root.quaternion, lod = this.lodLevel, F = this._F, Fb = this._Fb, MF = this._MF, mW = this._mW, we = this._we, i, bb;
    AXL.set(1, 0, 0).applyQuaternion(rq); AXF.set(0, 0, 1).applyQuaternion(rq);
    var free = (1 - Fb) * (1 - MF), aimNow = Math.min(1, we.shoulder + we.pAim), gd = this._guardW * (1 - this._stand);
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
      var cy = Math.atan2(-_hv.z, _hv.x), blade = (-24 * we.shoulder - 7 * we.pAim - 10 * we.low) * D + this._buttTurn() * we.butt + (this.stand && this.stand.blade || 0);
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
      if (Math.abs(this._pitchLean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, this._pitchLean * free));
      var br = Math.sin(this._breath * 1.6) * 0.012 * (1 - mW) * free * Math.max(aimNow, this._cw);   // (the standing idles breathe on their own)
      if (lod === 0 && Math.abs(br) > 1e-4) rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, -br));
      if (this.stand) { for (var hit = 0, mv = 0; mv < this.moves.length; mv++) hit = Math.max(hit, this.moves[mv].env); this.stand.frame(dt, free > .7 && mW < .1 && aimNow < .1 ? this._ease : 0, this._looks, this.airborne ? 0 : this._rw * free * (1 - aimNow), mW, hit); this.stand.top(this._turn || (this._turn = function (n, k, a) { var j = b[n]; if (j && Math.abs(a) > 1e-4) rotWorld(j, _q.setFromAxisAngle(k === 0 ? AXL : k === 1 ? AXF : UP, a)); })); }
    }
    // flinch
    if (this._hb) this._takeBlow(dt);
    // aim offset over the spine, neck and head
    var aw = this.aimW * (1 - F * 0.85) * (1 - MF * 0.85);
    if (aw > 0.01 && (Math.abs(this.aimP) > 1e-3 || Math.abs(this.aimY) > 1e-3)) {
      for (i = 0; i < AY.length; i++) { bb = b[AY[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(UP, this.aimY * AY[i][1] * aw)); }
      _wv.copy(AXL).applyAxisAngle(UP, this.aimY * 0.7 * aw);
      for (i = 0; i < APW.length; i++) { bb = b[APW[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(_wv, -this.aimP * APW[i][1] * aw)); }
    }
    // the eyes on the aim: with a weapon up or the fists up the face turns to where the weapon points, wherever the chest
    // is turned; behind a rifle the neck comes forward and the cheek down onto the stock. At ease the clips' own looking
    // about is left alone.
    var hw = free * Math.max(aimNow, gd, we.blind) * (1 - this._strikeW * 0.5);
    if (lod < 2 && b.Head && this._headFwd && hw > 0.01) {
      if (we.shoulder > 0.01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.26 * we.shoulder));
      var ya = this.root.rotation.y + this.aimY, wp = this.aimP - 0.04;
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _wv.set(Math.sin(ya) * Math.cos(wp), Math.sin(wp), Math.cos(ya) * Math.cos(wp));
      _q.setFromUnitVectors(_hv, _wv); var ang = 2 * Math.acos(M.clamp(Math.abs(_q.w), 0, 1)), lk = hw * (ang > 1.1 ? 1.1 / ang : 1);
      _rq.identity().slerp(_q, lk * 0.35); rotWorld(b.neck_01, _rq);
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _q.setFromUnitVectors(_hv, _wv); _rq.identity().slerp(_q, lk); rotWorld(b.Head, _rq);
      if (lod === 0 && we.shoulder > 0.01) { _wv.y = 0; rotWorld(b.Head, _q.setFromAxisAngle(_wv.normalize(), 0.17 * we.shoulder)); }
    }
    // every shot rocks the shoulders back
    if (this._kick > 0.01) { _wv.copy(AXL).applyAxisAngle(UP, this.aimY); rotWorld(b.spine_03, _q.setFromAxisAngle(_wv, -0.035 * this._kick * (we.shoulder + we.pAim))); }
    // cover, firing blind over the top: the head down behind it
    if (we.blind > 0.01 && b.Head) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.15 * we.blind)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.3 * we.blind)); }
    this._near(dt, (1 - Fb) * (1 - this._KF), lod === 0 || !!(lod === 1 && TL.R && TL.R.q && TL.R.q.shadow));
    this._strikes(dt);
    if (lod < 2) this._hands(dt); else this._handsFar();
    if (this.handAt && lod < 2) this._reachOut(dt);
    if (lod === 0) this._fingers(dt);
    this._fit();
    if (this.after) this.after(dt);
  };

  // ---- 4: feet. The stride stretched or shortened to the speed (stride warping), the feet held still on the ground
  // while standing (turning on the spot takes steps), feet on stairs and slopes with the hips coming down.
  var _fe = [new T.Vector3(), new T.Vector3()];
  var _ft = { l: new T.Vector3(), r: new T.Vector3() }, _fq = { l: new T.Quaternion(), r: new T.Quaternion() }, _gt = { l: new T.Vector3(), r: new T.Vector3() }, _gq = { l: new T.Quaternion(), r: new T.Quaternion() }, _fpl = new T.Vector3(), _fk = new T.Vector3(), _fm = new T.Vector3(), _fg = {};
  var FS = ['l', 'r'];
  /* The feet pass is only for people near enough to see it. It comes and goes over a quarter of a second: dropped in one frame, his hips jump by as much as it had moved them. */
  var _bw = new T.Vector3(), _bv = new T.Vector3(), _bq = new T.Quaternion();
  AP._near = function (dt, free, on) {
    var w = this._lgW == null || this._snap ? (on ? 1 : 0) : M.clamp(this._lgW + (on ? dt : -dt) * 4, 0, 1);
    this._lgW = w;
    if (w > 0) this._legs(dt, free, M.smooth(w)); else this._fd = this._lk = this._pv = this._lf = null;
    this._footEase(dt);
  };
  /* A foot never jumps in a blow. When one move takes over from another, both feet step in a lunge, or he goes off a roof's edge
     in the middle of a punch, the pose can move a foot 40 cm in one frame. Here a foot (seen from the hips) goes at most FZ further
     in a frame than in the one before; what is left over is carried as an offset and faded out over a tenth of a second. It may stop
     as short as it likes, and the foot that is doing the kicking is left alone. */
  var FZ = .085, _zq = new T.Quaternion(), _zi = new T.Quaternion(), _zp = new T.Vector3(), _zf = new T.Vector3(), _zn = new T.Vector3(), _zt = new T.Vector3(), _zk = new T.Vector3();
  AP._footEase = function (dt) {
    var b = this.bones, R = this.root, ms = this.moves || [], kick = null, i;
    this._zT = this._plantW > 0 ? .3 : Math.max(0, (this._zT || 0) - dt);
    if (!this._zT || this._snap || !b.foot_l || dt <= 0) { this._zz = null; return; }
    for (i = 0; i < ms.length; i++) if (!ms[i].old && !ms[i].done && ms[i].def && ms[i].def.foot) kick = ms[i].def.foot;
    var z = this._zz || (this._zz = {}), k = Math.exp(-dt / .055), top = FZ * Math.min(2, dt * 60);
    R.updateWorldMatrix(true, true); b.pelvis.getWorldPosition(_zp);
    for (i = 0; i < 2; i++) {
      var s = FS[i], ft = b['foot_' + s], f = z[s];
      R.getWorldQuaternion(_zi).invert(); ft.getWorldPosition(_zf); _zn.subVectors(_zf, _zp).applyQuaternion(_zi);
      if (!f) { z[s] = { p: _zn.clone(), o: new T.Vector3(), s: 1 }; continue; }
      _zt.copy(_zn).addScaledVector(f.o, k).sub(f.p);            /* how far it would go in this frame */
      var e = _zt.length();
      var most = f.s + top * (s === kick ? 1.4 : 1); if (e > most) { _zt.multiplyScalar(most / e); e = most; }   /* a kick may whip a little more */
      f.s = e; f.p.add(_zt); f.o.subVectors(f.p, _zn);
      if (f.o.lengthSq() < 4e-6) continue;
      _zi.invert(); _zt.copy(f.o).applyQuaternion(_zi).add(_zf);
      _zt.y = Math.max(_zt.y, Math.min(_zf.y, R.position.y + .1));   /* not into the ground */
      var th = b['thigh_' + s], cf = b['calf_' + s]; ft.getWorldQuaternion(_zq);
      th.getWorldPosition(_v); _v.add(_zf).multiplyScalar(.5); cf.getWorldPosition(_zk); _v2.subVectors(_zk, _v); if (_v2.lengthSq() < 1e-6) _v2.set(0, 0, 0);
      _v2.normalize().addScaledVector(AXF.set(0, 0, 1).applyQuaternion(_zi), .35).normalize(); _zk.addScaledVector(_v2, .5);
      ikPole(th, cf, ft, _zt, _zk, 1); setWorldQ(ft, _zq);
    }
  };
  var GLIDE = { at: 7, up: .05, down: .07, front: .1, back: .16 }, _gh = { l: 0, r: 0 };   // metres a second, seconds, metres
  AP._legs = function (dt, free, near) {
    var b = this.bones, R = this.root, ry = R.position.y, i, s;
    var gx = R.position.x - (this._rx == null ? R.position.x : this._rx), gz = R.position.z - (this._rz == null ? R.position.z : this._rz); this._rx = R.position.x; this._rz = R.position.z;   // (how far he went this frame)
    if (!TL.W || !b.foot_l || this.noFootIK || free < 0.3 || this.airborne || this.moveOf('climb') || this.moveOf('mantle')) { this._fd = null; this._lk = this._pv = this._lf = null; return; }
    // in the air there is nothing to stand on: the legs are as the pose has them (feet drawn towards a street far below stretched the legs out straight, and the
    // step that puts a left-behind foot back under the body snapped the knees)
    if (ry - TL.W.ground(R.position.x, R.position.z, ry + 0.55, 0.05, _fg).y > 0.6) { this._fd = null; this._lk = this._pv = this._lf = null; return; }
    var mW = this._mW, snap = this._snap;
    b.pelvis.getWorldPosition(_fpl);
    for (i = 0; i < 2; i++) { s = FS[i]; b['foot_' + s].getWorldPosition(_ft[s]); b['foot_' + s].getWorldQuaternion(_fq[s]); _gt[s].copy(_ft[s]); _gq[s].copy(_fq[s]); }
    var drop = this.deep ? -this.deep * this._cw * free : 0, changed = false, hx = 0, hz = 0;
    // stride warping: each foot's reach ahead of or behind the hips along the way of travel, times k
    var k = this._k, sk = (k - 1) * mW * free;
    if (Math.abs(sk) > 0.01) {
      var ya = R.rotation.y + (this.st.dir || 0); _fm.set(Math.sin(ya), 0, Math.cos(ya));
      for (i = 0; i < 2; i++) { s = FS[i]; _ft[s].addScaledVector(_fm, _fm.dot(_v.subVectors(_ft[s], _fpl)) * sk); }
      if (sk > 0) drop -= sk * 0.07;
      changed = true;
    }
    // braking: the foot in front goes further out and he sits lower over it, or he stopped dead from a sprint standing nearly upright
    var fa = (this._far || 0) * free;
    if (fa > 0.002) {
      var fo = 0; _fm.set(Math.sin(R.rotation.y), 0, Math.cos(R.rotation.y));
      for (i = 0; i < 2; i++) { s = FS[i]; var fx = _fm.dot(_v.subVectors(_ft[s], _fpl)); if (fx > 0) { _ft[s].addScaledVector(_fm, fx * fa); fo = Math.max(fo, fx * fa); } }
      drop -= fo * 0.5; changed = true;
    }
    // on the move: a foot that is down stays exactly where it came down until it lifts, whatever the blend of clips, the
    // speed or a turn would do to it (told by the ball of the foot: it is down while it is low and nearly still)
    var FP = this._fp || (this._fp = { l: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false }, r: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false } });
    var moving = M.smooth((mW - 0.3) / 0.4) * free, sp = this.st.speed || 0;
    if (dt > 0) for (i = 0; i < 2; i++) {
      s = FS[i]; var h = FP[s], bl = b['ball_' + s].getWorldPosition(_v2).add(_ft[s]).sub(b['foot_' + s].getWorldPosition(_v));
      var vel = Math.hypot(bl.x - h.a.x, bl.z - h.a.z) / dt; h.a.copy(bl);
      if (moving > 0.05 && !snap && !this.skid && bl.y - ry < 0.075 * this.hs && vel < 0.4 * sp + 0.12) {
        if (!h.on) { h.on = true; h.p.copy(bl).add(h.o); if (this.onStep && this._lastStep !== s) { this._lastStep = s; this.onStep(s, bl, sp); } }
        h.o.subVectors(h.p, bl); h.o.y = 0;
        if (h.o.lengthSq() > 0.032) { h.o.setLength(0.178); h.on = false; }    // left too far behind: let it go
      } else { h.on = false; h.o.multiplyScalar(snap ? 0 : Math.exp(-14 * dt)); }
      if (h.o.lengthSq() > 1e-6) { _ft[s].addScaledVector(h.o, free); changed = true; }
    }
    var pv = this._pv; if (pv && (snap || pv.t >= PIVOT.end)) pv = this._pv = null;
    if (pv) {
      pv.t += dt; changed = true;
      for (i = 0; i < 2; i++) {
        s = FS[i]; var pu = s === pv.on ? M.clamp((pv.t - PIVOT.hold) / PIVOT.off, 0, 1) : M.clamp(pv.t / PIVOT.round, 0, 1), pk = (1 - M.smooth(pu)) * free;
        _ft[s].lerp(pv[s], pk); _ft[s].y += Math.sin(Math.PI * pu) * PIVOT.lift * free;
      }
    }
    // standing: the feet stay where they are on the ground; one steps when it has been left 12 cm or 26 degrees out
    // (a blow that cuts a kick short doesn't cut the feet loose: the hold lets go over a sixth of a second)
    var pw = this._plantK = Math.max(this._plantW || 0, (this._plantK || 0) - dt / .16), lockW = this.skid ? 0 : Math.max(1 - M.smooth(mW / 0.3), pw) * free;   // (skidding to a stop both feet slide with him: neither is held)
    // a blow that throws him across a gap: he springs off the floor and comes down as he gets there, never dragging both feet along it
    var gv = Math.hypot(gx, gz) / Math.max(dt, .001), gl = this._glide = snap ? 0 : M.clamp((this._glide || 0) + (pw > 0 && gv > GLIDE.at && gv < 60 ? dt / GLIDE.up : -dt / GLIDE.down), 0, 1), gf = (_ft.l.x - _ft.r.x) * gx + (_ft.l.z - _ft.r.z) * gz > 0 ? 'l' : 'r';
    if (gl > 0) for (i = 0; i < 2; i++) { s = FS[i]; _gh[s] = M.smooth(gl) * (s === gf ? GLIDE.front : GLIDE.back) * this.hs * free; _ft[s].y += _gh[s]; } else _gh.l = _gh.r = 0;
    if (lockW > 0.01 && !this.dead) {
      var rk = Math.max(pw, this._gu || 0), L = this._lk, turn = 0.27 * (1 - 0.8 * this._strikeW);   // (in a punch the feet may turn on the spot)
      // put somewhere else (a mission start, a car door): take new ground at once
      if (L && (snap || Math.max(_ft.l.distanceToSquared(L.l.p), _ft.r.distanceToSquared(L.r.p)) > (pw > 0 ? 9 : 1.5))) L = null;
      // a punch out of a kick throws him forward faster than a foot can step: it trails 60 cm at most, no further than a leg reaches, and falls behind no faster than 9 m/s
      if (L && pw > 0) for (i = 0; i < 2; i++) {
        s = FS[i]; var fb = L[s], fd = _ft[s].distanceTo(fb.p), fm = Math.min(.6, (fb.m == null ? .6 : fb.m) + dt * 9);
        if (fd > fm) fb.p.lerp(_ft[s], 1 - fm / fd);
        fb.m = Math.min(fd, fm);
        if (fb.s >= 0 && (fd = _ft[s].distanceTo(fb.p0)) > .6) fb.p0.lerp(_ft[s], 1 - .6 / fd);
      } else if (L) L.l.m = L.r.m = null;
      if (!L) L = this._lk = { l: { p: _ft.l.clone(), q: _fq.l.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, r: { p: _ft.r.clone(), q: _fq.r.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, cool: 0 };
      L.cool -= dt;
      for (i = 0; i < 2; i++) {
        s = FS[i]; var fk = L[s]; if (fk.s >= 0) continue;
        // never hanging over the floor: he touches down a frame before the body is drawn there, and a foot taken then stayed 20-40 cm up and folded his knees to his chest
        if (fk.p.y > ry + 0.14 * this.hs && fk.p.y > _ft[s].y) fk.p.y = Math.max(_ft[s].y, ry + 0.14 * this.hs);
        // left far behind (taken as he touched down, still coming out of the fall): a quick step from where it is, never a jump
        if (_ft[s].distanceToSquared(fk.p) > 0.16) { fk.s = 0; fk.d = 0.16; fk.p0.copy(fk.p); fk.q0.copy(fk.q); }
        else fk.p.y += (_ft[s].y - fk.p.y) * Math.min(1, Math.max(dt * 14, rk));   // and a foot taken in the air comes down with him
        // a kick turns on the ball of the foot: the heel goes round it with the body (and getting up he rolls onto it and off it)
        if (rk > 0) {
          b['ball_' + s].getWorldPosition(_bw).sub(_gt[s]).applyQuaternion(_bq.copy(_gq[s]).invert());
          fk.p.add(_bv.copy(_bw).applyQuaternion(fk.q).setY(0)); fk.q.slerp(_fq[s], rk); fk.p.sub(_bv.copy(_bw).applyQuaternion(fk.q).setY(0));
        }
      }
      var stepping = L.l.s >= 0 || L.r.s >= 0;
      var both = stepping && Math.max(L.l.s, L.r.s) > 0.6;
      if ((!stepping || both) && (L.cool <= 0 || both)) {
        var dl = Math.hypot(L.l.p.x - _ft.l.x, L.l.p.z - _ft.l.z) + L.l.q.angleTo(_fq.l) * turn, dr = Math.hypot(L.r.p.x - _ft.r.x, L.r.p.z - _ft.r.z) + L.r.q.angleTo(_fq.r) * turn;
        if (pw > .5) { if (this._plantF === 'l') dl *= .3; else dr *= .3; }   // (the foot he kicks from gives with the hips before it steps)
        if (L.l.s >= 0) dl = 0; if (L.r.s >= 0) dr = 0;
        var far = Math.max(dl, dr), go = far > (both ? 0.22 : this.stand && this.stand.w > .5 ? 0.06 : 0.12) ? (dl > dr ? 'l' : 'r') : null;   // (left well behind: the second foot follows before the first is down)
        if (go) { L[go].s = 0; L[go].d = pw > .5 ? .14 : M.lerp(0.3, 0.17, M.clamp((far - 0.15) / 0.25, 0, 1)); L[go].p0.copy(L[go].p); L[go].q0.copy(L[go].q); }
      }
      for (i = 0; i < 2; i++) {
        s = FS[i]; var f = L[s], up = M.smooth((_ft[s].y - ry - 0.17 * this.hs) / 0.08);
        // in a kick the foot is let go by the height of its ball, over 15 cm; one coming down is taken where it lands
        if (pw > 0) { var bh = b['ball_' + s].getWorldPosition(_bw).y - ry + _gh[s]; up = M.lerp(up, M.smooth((bh - .05 * this.hs) / .15), pw); if (up > 0 && bh < f.h) f.p.lerp(_ft[s], Math.min(1, dt * 25)); f.h = bh; }
        /* and a foot that lifts while it is still behind catches up in the air: up at once, along over a sixth of a second */
        var ua = f.u = pw > 0 ? Math.min(up, (f.u || 0) + dt / .16) : up;
        _fe[i].copy(_ft[s]);
        if (ua > 0.99) { f.s = -1; f.p.copy(_ft[s]); f.q.copy(_fq[s]); }                // the clip has this foot well off the ground (a kick, a stamp): it is free
        else if (f.s >= 0) {
          f.s += dt / (f.d || 0.3); var u = M.smooth(Math.min(1, f.s));
          /* in a punch a long step is a high one, and it rides over the floor even where the clip dips the foot under it */
          var lift = pw > 0 ? pw * (Math.min(.1, Math.hypot(_ft[s].x - f.p0.x, _ft[s].z - f.p0.z) * .16) + Math.max(0, -f.h)) : 0;
          f.p.lerpVectors(f.p0, _ft[s], u); f.p.y = _ft[s].y + Math.sin(Math.PI * Math.min(1, f.s)) * (0.07 + lift); f.q.slerpQuaternions(f.q0, _fq[s], u);
          if (f.s >= 1) { f.p.copy(_ft[s]); f.q.copy(_fq[s]); f.s = -1; L.cool = 0.08; }
        }
        var fy = M.lerp(_ft[s].y, f.p.y, lockW * (1 - up)); _ft[s].lerp(f.p, lockW * (1 - ua)).y = fy; _fq[s].slerp(f.q, lockW * (1 - up));
      }
      // and the weight stays over them: the hips go most of the way with feet that are not yet where the pose has them
      const hk = this._hipK = M.damp(this._hipK == null ? .35 : this._hipK, pw > .1 ? this._plantH : .35, 14, dt);   // how far the hips give toward feet that trail: less in a punch, or the fist falls short
      hx = (_ft.l.x - _fe[0].x + _ft.r.x - _fe[1].x) * hk; hz = (_ft.l.z - _fe[0].z + _ft.r.z - _fe[1].z) * hk;
      changed = true;
    } else this._lk = null;
    // the ground under each foot (stairs, kerbs, slopes): the hips come down at most 26 cm, so on ground falling away
    // faster than a leg can follow the far foot is left a little short rather than the legs folding into a kneel
    var fd = this._fd || (this._fd = { l: 0, r: 0 }), kg = snap ? 1 : Math.min(1, dt * 16);
    for (i = 0; i < 2; i++) {
      s = FS[i];
      var g = TL.W.ground(_ft[s].x, _ft[s].z, ry + 0.55, 0.05, _fg).y + (this.sole || 0), dd = M.clamp(g - ry, -0.5, 0.5);
      if (_ft[s].y - ry > 0.25) dd *= 0.4;                 // a foot swinging high through the air mostly keeps its arc
      fd[s] += (dd - fd[s]) * kg;
    }
    var po = Math.max(-0.26, Math.min(fd.l, fd.r, 0));
    if (Math.abs(fd.l) > 0.004 || Math.abs(fd.r) > 0.004) { _ft.l.y += fd.l; _ft.r.y += fd.r; drop += po; changed = true; }
    // a landing dips
    for (i = 0; i < this.moves.length; i++) { var m = this.moves[i]; if (m.def.proc === 'land') { var lt = m.t / m.dur; drop -= 0.2 * m.w * (lt < 0.2 ? M.smooth(lt / 0.2) : 1 - M.smooth((lt - 0.2) / 0.8)) * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); } }
    drop *= free;
    // a blow: the hips go with it and the knees give, over feet that stay
    if (this._hb) { var hb = this._hb; drop -= Math.max(-.06, hb.x[6]); hx += AXL.x * hb.x[7] + AXF.x * hb.x[8]; hz += AXL.z * hb.x[7] + AXF.z * hb.x[8]; }
    // standing about: the weight over one leg, the hips tipped with it, over feet that stay
    var sd = this.stand; if (sd && sd.w > .002) { hx += AXL.x * sd.x * sd.w; hz += AXL.z * sd.x * sd.w; drop -= sd.dip * sd.w; }
    if (near < 1) { drop *= near; hx *= near; hz *= near; }
    if (Math.abs(drop) > (sd ? 0 : 0.002) || Math.abs(hx) + Math.abs(hz) > (sd ? 0 : 0.002)) { changed = true; _v.copy(_fpl); _v.x += hx; _v.z += hz; _v.y += Math.max(-0.45, drop); b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); }
    if (sd && sd.w > .002) sd.hips(this._turn, near);
    var lf = this._lf || (this._lf = { l: new T.Vector3(), r: new T.Vector3() }); lf.l.copy(_ft.l); lf.r.copy(_ft.r);   // (where the feet were left, for pivot)
    if (!changed) return;
    this._ikd = true;
    if (near < 1) for (i = 0; i < 2; i++) { s = i ? 'r' : 'l'; _ft[s].lerp(_gt[s], 1 - near); _fq[s].slerp(_gq[s], 1 - near); }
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
      // The striking limb onto a victim in reach around the contact. How far it goes over to them is eased, never switched: a
      // blow that finishes somebody takes the target away on that very frame, and the foot used to spring half a metre back.
      // So the spot is kept from where it was struck (in the hero's own space) and let go of over the end of the blow.
      if (d.hit && (d.hand || d.foot)) {
        var hm = contactT(d), rw = M.smooth((m.t - (hm - 0.12)) / 0.12) * (1 - M.smooth((m.t - d.hit[1]) / 0.14)) * w, K = m.reach;
        if (rw > 0.01 && (this.strikeAt || K)) {
          var side = (d.hand || d.foot) === 'l' ? (m.side < 0 ? 'r' : 'l') : (m.side < 0 ? 'l' : 'r'), leg = !!d.foot, want = 0;
          var end = b[(leg ? 'foot_' : 'hand_') + side]; end.getWorldPosition(_sp);
          if (!K) K = m.reach = { p: new T.Vector3(), w: 0 };
          // (an uppercut goes on up through the chin: after its hit it doesn't chase a face that is flying away)
          if (d.rise && K.w > 0.5 && m.t > hm) { want = K.w; if (m.t < d.hit[1] + 0.04) { K.p.y += dt * d.rise * hs; K.p.z -= dt * d.rise * 0.35 * hs; } }
          else if (this.strikeAt && m.t < d.hit[1]) {
            _sh.copy(this.strikeAt); if (leg) _sh.y -= 0.35 * hs; if (m.name === 'stab') _sh.y -= 0.25 * hs;
            want = M.clamp(1.4 - _sp.distanceTo(_sh) * 1.6, 0, 1);
            _v.subVectors(_sh, this.root.position).applyQuaternion(_sq.copy(rq).invert());
            if (K.w < 0.02) K.p.copy(_v); else K.p.lerp(_v, 1 - Math.exp(-dt * 30));
          }
          K.w += M.clamp(want - K.w, -dt * 7, dt * 14);
          if (K.w > 0.001) {
            _sh.copy(K.p).applyQuaternion(rq).add(this.root.position);
            var a0 = b[(leg ? 'thigh_' : 'upperarm_') + side], a1 = b[(leg ? 'calf_' : 'lowerarm_') + side];
            a1.getWorldPosition(_se); a0.getWorldPosition(_v2);
            // (an uppercut's arm stays bent however far off they are: the fist stops short sooner than the elbow opens)
            if (d.rise) { var far = (_se.distanceTo(_v2) + _se.distanceTo(_sp)) * 0.9; _v.subVectors(_sh, _v2); if (_v.length() > far) _sh.copy(_v2).addScaledVector(_v, far / _v.length()); }
            _v.subVectors(_se, _v2).normalize(); _se.addScaledVector(_v, 0.3);   // keep the elbow / knee's own bend
            ikPole(a0, a1, end, _sh, _se, rw * K.w);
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
  var _hx = new T.Vector3(), _hy = new T.Vector3(), _hz = new T.Vector3(), _hp = new T.Vector3(), _hq = new T.Quaternion(), _gpw = new T.Vector3(), _gqw = new T.Quaternion(), _lt = new T.Vector3(), _lp = new T.Vector3(), _ld = new T.Vector3();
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
  var MODES = ['shoulder', 'low', 'port', 'pAim', 'pLow', 'reload', 'blind', 'butt', 'reach', 'hand'];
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
  var _rp = new T.Vector3(), _rq2 = new T.Quaternion();
  AP._reachOut = function (dt) {
    for (var i = 0; i < 2; i++) {
      var s = i ? 'r' : 'l', h = this.handAt[s]; if (!h || h.w < 0.003) continue;
      var b = this.bones, up = b['upperarm_' + s], lo = b['lowerarm_' + s], hd = b['hand_' + s], gr = i && this.held && h.tool ? gripOf(this) : null;
      up.getWorldPosition(_rp); if (h.pole) _rp.add(_v.copy(h.pole).applyQuaternion(this.root.quaternion)); else _rp.add(_v.set(i ? -0.35 : 0.35, -0.8, -0.35).applyQuaternion(this.root.quaternion));
      // (h.tool: how the thing in the hand is turned in the world; h.p is then where its grip goes)
      if (gr) { _hq.copy(h.tool).multiply(gr.qi); _hp.copy(gr.p).applyQuaternion(_hq); _hp.subVectors(h.p, _hp); ikPole(up, lo, hd, _hp, _rp, h.w); setHandWorld(lo, hd, _hq, h.w, 0.5); }
      else { // part of the way there: the hand goes round the front of the shoulder from where the pose has it, and the elbow with it (mixing the joints' turns instead sent the arm the long way round, in one frame)
        var tg = h.p; if (h.w < 0.995) { up.getWorldPosition(_hp); hd.getWorldPosition(_v).sub(_hp); lo.getWorldPosition(_v2); _rp.lerpVectors(_v2, _rp, h.w); _v2.subVectors(h.p, _hp); var l0 = _v.length(), l1 = Math.min(_v2.length(), l0 * 4); _v.normalize().lerp(_v2.normalize(), h.w); b.upperarm_l.getWorldPosition(_hx).sub(b.upperarm_r.getWorldPosition(_hy)); b.neck_01.getWorldPosition(_hy).sub(b.pelvis.getWorldPosition(_hz)); _v.addScaledVector(_hx.cross(_hy).normalize(), 2.4 * h.w * (1 - h.w)).normalize(); tg = _hp.addScaledVector(_v, l0 + (l1 - l0) * h.w); }
        ikPole(up, lo, hd, tg, _rp, 1); if (h.q) setHandWorld(lo, hd, h.q, h.w * (h.qw == null ? 1 : h.qw), 0.5); }
      if (i && this.held) { gr = gripOf(this); hd.getWorldQuaternion(_gqw); hd.getWorldPosition(_gpw).add(_v.copy(gr.p).applyQuaternion(_gqw)); _gqw.multiply(gr.q); this.held.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gqw); this.held.position.copy(this.root.worldToLocal(_v.copy(_gpw))); this.held.updateMatrixWorld(true); }
    }
    /* an arm on its way to a line or off one (its w changes) turns no faster than any other joint, until it has caught up: from a line overhead
       to a roll's hand by the floor is half a turn, and half-way there it went over in a single frame */
    for (i = 0; i < 2; i++) {
      s = i ? 'r' : 'l'; h = this.handAt[s]; if (!h) continue; up = this.bones['upperarm_' + s]; lo = this.bones['lowerarm_' + s];
      var c = h.was || (h.was = { u: up.quaternion.clone(), f: lo.quaternion.clone(), w: 0, on: false }), far = false;
      c.on = !this._snap && (c.on || Math.abs(h.w - c.w) > 1e-4); c.w = h.w;
      if (c.on) { far = c.u.angleTo(up.quaternion) > TURN * dt || c.f.angleTo(lo.quaternion) > TURN * dt; if (far) { up.quaternion.copy(c.u.rotateTowards(up.quaternion, TURN * dt)); lo.quaternion.copy(c.f.rotateTowards(lo.quaternion, TURN * dt)); up.updateMatrixWorld(true); } else if (h.w < .003 || h.w > .995) c.on = false; }
      c.u.copy(up.quaternion); c.f.copy(lo.quaternion);
    }
  };
  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  AP.dispose = function () { if (this.root.parent) this.root.parent.remove(this.root); this._sks.forEach(function (s) { s.dispose(); }); };

  // a hand's own directions (in its bone's frame): along the fingers, across the knuckles to the index, out of the palm
  function palmOf(body, side) {
    var tb = {}; TEMPLATES[body].traverse(function (o) { if (o.isBone) tb[o.name] = o; });
    var fd = tb['middle_01_' + side].position.clone(), kn = tb['index_01_' + side].position.clone().sub(tb['pinky_01_' + side].position), len = fd.length(); fd.normalize();
    kn.addScaledVector(fd, -kn.dot(fd)).normalize();
    return { fd: fd, kn: kn, len: len, palm: new T.Vector3().crossVectors(kn, fd).normalize().multiplyScalar(side === 'l' ? -1 : 1) };
  }

  C.spawn = function (kind, opts) {
    opts = opts || {}; if (!TEMPLATES[kind]) throw new Error('no such person: ' + kind);
    var a = new Actor(kind, opts);
    return a;
  };
  C.KINDS = KINDS; C.BODIES = BODIES; C.Actor = Actor; C.palmOf = palmOf; C.setHandWorld = setHandWorld; C.setWorldQ = setWorldQ; C.ikPole = ikPole; C.MASK = MASK; C.mixUpper = mixUpper; C.gunQ = gunQ;
})();
