/*
 * Characters (RP.Chars): loads the rigged people and the animation clips, and drives them.
 *
 * Assets (assets/, copied unchanged from WWII: Frontline's build; licences in CREDITS.md): hero.glb (the agent's body),
 * enemy.glb (four outfits on one body, used for the guards and, recoloured, for guests), anims.glb (71 clips on the
 * shared skeleton) and anims.json (stride and speed of the motion-capture loops). The clothes are recoloured in the
 * shader (skin, eyes and hair keep their colours), so the agent wears dark navy, the guards black or grey, the guests
 * light summer colours.
 *
 * Actor (1 unit = 1 m, feet at the origin, facing +Z, +X is the character's left):
 *   a.root                           Group to place in the world (position = feet, rotation.y = yaw)
 *   a.drive(st)                      the locomotion graph input, once per frame:
 *       st.speed (m/s along the ground), st.dir (move direction relative to facing, rad, +left),
 *       st.strafe (0..1: 8-way strafing vs. turning to the move direction), st.stealth (0..1), st.sprint (0..1),
 *       st.turnRate (rad/s, for steps in place and lean), st.accel (m/s^2 forward, for lean)
 *   a.setUpper(name|null, fade)      a held upper-body pose (holdRifle, holdPistol, aimIdle, aimPistol, crouchAim, ...)
 *   a.playUpper(name, {speed, fade}) one-shot over the upper body (fire, firePistol, reload, throw, melee ...)
 *   a.playFull(name, {speed, fade, hold}) one-shot over the whole body (vault, takedown, deathFront, stagger, hit ...)
 *   a.move(name, {speed, side})      a code-authored move on top of everything (punches, kicks, roll, dodge, jump,
 *                                    climb, get-up, melee swings, draw, holster, pistol whip): see MOVES
 *   a.setAim(pitch, yaw)             aim offset over the spine, neck and head (rad; yaw +left)
 *   a.hold(weaponObject|null)        put a weapon in the right hand (on the weapon_r prop bone); its userData.gripL
 *                                    (Object3D) pulls the left hand on by IK when a two-handed pose is up
 *   a.flinch(dirX, dirZ, k)          a quick additive hit reaction (world direction the hit came FROM)
 *   a.update(dt)                     advance (call once per rendered frame after drive)
 *   a.bone(name), a.head(), a.chest(): world positions for aiming, hit boxes and sight lines
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M;
  var C = RP.Chars = { info: { loaded: false, errors: [], bytes: 0 }, lod: [12, 30] };
  var ASSETS = 'assets/', VERSION = '1';
  var gltf = {}, META = {}, CLIPS = {}, UPPER = {}, LOWER = {}, MID = {}, ARMS = {}, TEMPLATES = {};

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
    var seen = {}, totals = { agent: 1.78e6, tac: 1.88e6, suit: 1.68e6, civm1: 1.66e6, civm2: 1.7e6, civf1: 1.84e6, civf2: 1.38e6, anims: 2.89e6 };
    var files = ['anims']; Object.keys(KINDS).forEach(function (k) { if (files.indexOf(KINDS[k].file) < 0) files.push(KINDS[k].file); });
    function prog(n, a, b) { seen[n] = a; if (b) totals[n] = b; var x = 0, y = 0; for (var k in totals) { x += Math.min(seen[k] || 0, totals[k]); y += totals[k]; } if (onProgress) onProgress(Math.min(0.99, x / y)); }
    C._p = (window.MeshoptDecoder ? Promise.resolve() : addScript(ASSETS + 'lib/meshopt_decoder.js')).then(function () { return window.MeshoptDecoder && MeshoptDecoder.ready; })
      .then(function () {
        return Promise.all(files.map(function (n) { return loadGLB(n, prog).then(function (g) { gltf[n] = g; }); }))
          .then(function () { return fetch(ASSETS + 'anims.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (j) { META = j; }); });
      }).then(function () {
        prepClips(gltf.anims.animations);
        Object.keys(KINDS).forEach(function (k) { TEMPLATES[k] = template(k); });
        C.info.loaded = true; for (var k in seen) C.info.bytes += seen[k];
        return C;
      }).catch(function (e) { C.info.errors.push(String(e && e.message || e)); throw e; });
    return C._p;
  };

  var upperSet = {};
  function prepClips(anims) {
    ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'weapon_r'].forEach(function (b) { upperSet[b] = 1; });
    anims.forEach(function (c) {
      c.tracks = c.tracks.filter(function (t) {
        var bn = t.name.split('.')[0], pr = t.name.split('.')[1];
        if (/(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(bn)) upperSet[bn] = 1;
        if (pr === 'scale') return false;
        if (pr === 'position' && bn !== 'pelvis') return false;
        return true;
      });
    });
    freeClips(anims);
    anims.forEach(function (c) {
      CLIPS[c.name] = c;
      UPPER[c.name] = new T.AnimationClip(c.name + '#U', c.duration, c.tracks.filter(function (t) { return upperSet[t.name.split('.')[0]]; }));
      LOWER[c.name] = new T.AnimationClip(c.name + '#L', c.duration, c.tracks.filter(function (t) { return !upperSet[t.name.split('.')[0]]; }));
    });
    // A carried long gun only takes the arms: the library's hold also bends the back into a ready crouch, which on
    // top of a walk or the at-ease stand reads as a hunch. Under an arms-only pose the back, neck and head stay with
    // whatever the legs are doing, from each clip's MID part (three.js mixes a bone nobody drives back to its bind
    // pose, so something has to drive the spine).
    if (CLIPS.holdRifle) { UPPER.holdRifle = new T.AnimationClip('holdRifle#U', CLIPS.holdRifle.duration, CLIPS.holdRifle.tracks.filter(function (t) { return ARM.test(t.name.split('.')[0]); })); ARMS.holdRifle = 1; }
    anims.forEach(function (c) { MID[c.name] = new T.AnimationClip(c.name + '#M', c.duration, c.tracks.filter(function (t) { var bn = t.name.split('.')[0]; return upperSet[bn] && !ARM.test(bn); })); });
    C.clips = Object.keys(CLIPS);
  }
  // Moving freely (not aiming). The eight-way motion-capture set (walkF, jogF, sprintF, crouchF ...) was captured with a
  // pistol held up in the right hand: that arm stays in front of the chest and never swings. It is right for strafing
  // under an aim pose, which replaces the arms anyway. The library's own unarmed walk, run and sprint swing both arms
  // properly, but only the walk moves at a speed the game uses (1.1 m/s on the agent; its run covers 6.1 m/s in long
  // bounds and its sprint 10), so:
  //   walk        the unarmed walk as it is (its stride measured below)
  //   jogFree     jogF's legs, hips, back and head with the unarmed run's arms
  //   sprintFree  sprintF's with the unarmed sprint's arms
  //   crouchFree  crouchF's with the unarmed walk's arms, held a little quieter
  // Every one of these loops puts its left foot furthest forward at the same point of its cycle (within 0.04 of a
  // cycle, measured from the first harmonic of left foot z minus right foot z), so the arms are only stretched to
  // the legs' duration and stay in step with them. `calm` pulls each arm joint toward its own average over the
  // cycle (1 keeps the swing as it was made).
  var HANG_X = 0.16, HANG_Z = 0.07;
  var SHOULDER = { f: 0.25, u: -0.035, r: -0.07, lean: 0.15 };   // grip hand from the right shoulder joint, along / above / right of the aim line (metres on a 1.8 m body)
  var ARM = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_|^weapon_r$/;
  var FREE = [['jogFree', 'jogF', 'run', 0.82], ['sprintFree', 'sprintF', 'sprint', 0.9], ['crouchFree', 'crouchF', 'walk', 0.7]];
  function armTrack(t, srcDur, dur, calm) {
    var it = t.createInterpolant(), n = Math.max(8, Math.round(dur * 30)) + 1, times = new Float32Array(n), vals = new Float32Array(n * 4);
    var q = new T.Quaternion(), mean = new T.Quaternion(0, 0, 0, 0), i, v;
    for (i = 0; i < n; i++) {
      times[i] = dur * i / (n - 1);
      v = it.evaluate(srcDur * (i === n - 1 ? 0 : i / (n - 1)));
      q.set(v[0], v[1], v[2], v[3]); if (i && q.x * vals[0] + q.y * vals[1] + q.z * vals[2] + q.w * vals[3] < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      vals[i * 4] = q.x; vals[i * 4 + 1] = q.y; vals[i * 4 + 2] = q.z; vals[i * 4 + 3] = q.w;
      if (i < n - 1) { mean.x += q.x; mean.y += q.y; mean.z += q.z; mean.w += q.w; }
    }
    if (calm < 1) {
      mean.normalize();
      for (i = 0; i < n; i++) { q.set(vals[i * 4], vals[i * 4 + 1], vals[i * 4 + 2], vals[i * 4 + 3]).normalize(); q.slerpQuaternions(mean, q.clone(), calm); vals[i * 4] = q.x; vals[i * 4 + 1] = q.y; vals[i * 4 + 2] = q.z; vals[i * 4 + 3] = q.w; }
    }
    return new T.QuaternionKeyframeTrack(t.name, times, vals);
  }
  function freeClips(anims) {
    var by = {}; anims.forEach(function (c) { by[c.name] = c; });
    FREE.forEach(function (f) {
      var legs = by[f[1]], arms = by[f[2]]; if (!legs || !arms) return;
      var tracks = legs.tracks.filter(function (t) { return !ARM.test(t.name.split('.')[0]); });
      arms.tracks.forEach(function (t) { if (ARM.test(t.name.split('.')[0]) && t.name.split('.')[1] === 'quaternion') tracks.push(armTrack(t, arms.duration, legs.duration, f[3])); });
      anims.push(new T.AnimationClip(f[0], legs.duration, tracks));
      META[f[0]] = META[f[1]];
    });
    // the unarmed walk's stride: its planted foot travels 1.47 m a cycle on the agent, whose legs are 1.065 of the
    // reference body's (measured the way anims.json's strides were, so the feet do not slide)
    META.walk = { duration: by.walk ? by.walk.duration : 1.333, stride: 1.384, speed: 1.04, theta: 0 };
  }
  // The clips carry the hip height of the body they were made on (pelvis 0.995 m above the feet). People of other
  // heights get a copy with the pelvis track scaled to their own hips (and their stride with it), so legs keep the
  // authored bend instead of crouching (taller) or stretching off the ground (shorter).
  var REF_PELVIS = 0.995, SETS = {};
  function clipSet(r) {
    var key = r.toFixed(3);
    if (SETS[key]) return SETS[key];
    if (Math.abs(r - 1) < 0.005) return (SETS[key] = { C: CLIPS, L: LOWER, r: 1 });
    var cs = { C: {}, L: {}, r: r };
    Object.keys(CLIPS).forEach(function (n) {
      var c = CLIPS[n], tracks = c.tracks.map(function (t) {
        if (t.name !== 'pelvis.position') return t;
        var t2 = t.clone(); for (var i = 0; i < t2.values.length; i++) t2.values[i] *= r; return t2;
      });
      cs.C[n] = new T.AnimationClip(c.name, c.duration, tracks);
      cs.L[n] = new T.AnimationClip(c.name + '#L', c.duration, tracks.filter(function (t) { return !upperSet[t.name.split('.')[0]]; }));
    });
    return (SETS[key] = cs);
  }
  function meshName(o) { var n = o.name || ''; if (o.parent && o.parent.isGroup && o.parent.name && !o.parent.isBone) n = o.parent.name; return n.replace(/_\d+$/, ''); }
  function template(kind) {
    var def = KINDS[kind], g = gltf[def.file]; if (!g) return null;
    var keep = {}; def.meshes.concat(def.lod).forEach(function (n) { keep[n] = 1; });
    var root = T.SkeletonUtils.clone(g.scene), drop = [];
    root.traverse(function (o) { if (o.isBone && o.name === 'pelvis' && def.real) root.userData.pelvisR = o.position.length() / REF_PELVIS; });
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

  // ------------------------------------------------------------------ helpers
  var _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _v2 = new T.Vector3(), _m = new T.Matrix4();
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

  // ------------------------------------------------------------------ code-authored moves
  // Keys: [time s, {bone: [[axis, angle], ...]}] with axes in the character's own frame: 'x' its left, 'y' up,
  // 'z' forward. Angles are added on top of the animated pose and eased between keys. 'root' moves the whole body
  // (y lift and z forward in metres via 'lift'/'push', pitch via axis x). Each move has a hit window [start, end] (s)
  // that the combat code reads, and a recovery end.
  var D = Math.PI / 180;
  var MOVES = {
    // swimming (looping): arms sweep out and back, legs kick; the body's forward tip comes from the move's pitch (0..1)
    swim: { dur: 1.3, loop: true, hold: true, keys: [
      [0, { upperarm_l: [['x', -150 * D], ['z', 10 * D]], upperarm_r: [['x', -150 * D], ['z', -10 * D]], lowerarm_l: [['x', -10 * D]], lowerarm_r: [['x', -10 * D]], thigh_l: [['x', -15 * D]], thigh_r: [['x', -15 * D]], calf_l: [['x', 40 * D]], calf_r: [['x', 40 * D]] }],
      [0.45, { upperarm_l: [['x', -95 * D], ['z', 65 * D]], upperarm_r: [['x', -95 * D], ['z', -65 * D]], lowerarm_l: [['x', -30 * D]], lowerarm_r: [['x', -30 * D]], thigh_l: [['x', -55 * D], ['z', 25 * D]], thigh_r: [['x', -55 * D], ['z', -25 * D]], calf_l: [['x', 95 * D]], calf_r: [['x', 95 * D]] }],
      [0.8, { upperarm_l: [['x', -40 * D], ['z', 25 * D]], upperarm_r: [['x', -40 * D], ['z', -25 * D]], lowerarm_l: [['x', -110 * D]], lowerarm_r: [['x', -110 * D]], thigh_l: [['x', -5 * D]], thigh_r: [['x', -5 * D]], calf_l: [['x', 10 * D]], calf_r: [['x', 10 * D]] }],
      [1.3, { upperarm_l: [['x', -150 * D], ['z', 10 * D]], upperarm_r: [['x', -150 * D], ['z', -10 * D]], lowerarm_l: [['x', -10 * D]], lowerarm_r: [['x', -10 * D]], thigh_l: [['x', -15 * D]], thigh_r: [['x', -15 * D]], calf_l: [['x', 40 * D]], calf_r: [['x', 40 * D]] }]] },
    // braking from a run: plant, lean back, settle
    brake: { dur: 0.42, keys: [[0, {}], [0.12, { spine_01: [['x', -9 * D]], spine_02: [['x', -5 * D]], thigh_r: [['x', -22 * D]], calf_r: [['x', 12 * D]], thigh_l: [['x', 8 * D]], calf_l: [['x', 18 * D]], root: [['lift', -0.05]], upperarm_l: [['x', -14 * D]], upperarm_r: [['x', -14 * D]] }], [0.42, {}]] },
    jab: { dur: 0.42, hit: [0.1, 0.18], keys: [[0, {}], [0.42, {}]] },
    cross: { dur: 0.5, hit: [0.14, 0.24], keys: [[0, {}], [0.5, {}]] },
    hook: { dur: 0.6, hit: [0.2, 0.3], keys: [[0, {}], [0.6, {}]] },
    uppercut: { dur: 0.62, hit: [0.22, 0.32], keys: [[0, {}], [0.16, { root: [['lift', -0.08]], thigh_l: [['x', -10 * D]], thigh_r: [['x', -10 * D]], calf_l: [['x', 18 * D]], calf_r: [['x', 18 * D]] }], [0.3, { root: [['lift', 0.02]] }], [0.62, {}]] },
    kick: { dur: 0.72, hit: [0.26, 0.38], keys: [[0, {}], [0.72, {}]] },
    runPunch: { dur: 0.55, hit: [0.14, 0.26], push: 1.2, keys: [[0, {}], [0.55, {}]] },
    stomp: { dur: 0.7, hit: [0.3, 0.4], keys: [
      [0, {}],
      [0.2, { thigh_r: [['x', -70 * D]], calf_r: [['x', 80 * D]], spine_01: [['x', 15 * D]] }],
      [0.34, { thigh_r: [['x', -20 * D]], calf_r: [['x', 20 * D]], spine_01: [['x', 25 * D]], root: [['lift', -0.1]] }],
      [0.7, {}]] },
    gunWhip: { dur: 0.6, hit: [0.2, 0.3], keys: [[0, {}], [0.6, {}]] },
    // melee weapons: one-handed horizontal swing, overhead chop, two-handed swing (bat/club), stab
    swing: { dur: 0.7, hit: [0.24, 0.36], keys: [[0, {}], [0.7, {}]] },
    chop: { dur: 0.75, hit: [0.3, 0.4], keys: [[0, {}], [0.36, { thigh_l: [['x', -14 * D]], calf_l: [['x', 20 * D]], root: [['lift', -0.06]] }], [0.75, {}]] },
    bigSwing: { dur: 0.95, hit: [0.36, 0.5], keys: [[0, {}], [0.3, { thigh_r: [['x', -8 * D]], calf_r: [['x', 14 * D]] }], [0.46, { thigh_l: [['x', -12 * D]], calf_l: [['x', 18 * D]], root: [['lift', -0.04]] }], [0.95, {}]] },
    stab: { dur: 0.48, hit: [0.14, 0.22], keys: [[0, {}], [0.48, {}]] },
    // movement moves
    dodge: { dur: 0.42, keys: [
      [0, {}], [0.1, { spine_01: [['x', 14 * D]], spine_02: [['x', 10 * D]], root: [['lift', -0.18]] }],
      [0.28, { spine_01: [['x', 10 * D]], root: [['lift', -0.12]] }], [0.42, {}]] },
    roll: { dur: 0.62, keys: [
      [0, {}], [0.08, { root: [['lift', -0.35], ['x', 30 * D]], upperarm_l: [['x', -40 * D]], upperarm_r: [['x', -40 * D]], lowerarm_l: [['x', -60 * D]], lowerarm_r: [['x', -60 * D]], spine_01: [['x', 30 * D]], spine_02: [['x', 25 * D]], thigh_l: [['x', -70 * D]], thigh_r: [['x', -70 * D]], calf_l: [['x', 100 * D]], calf_r: [['x', 100 * D]] }],
      [0.32, { root: [['lift', -0.55], ['x', 200 * D]], upperarm_l: [['x', -40 * D]], upperarm_r: [['x', -40 * D]], lowerarm_l: [['x', -60 * D]], lowerarm_r: [['x', -60 * D]], spine_01: [['x', 35 * D]], spine_02: [['x', 30 * D]], Head: [['x', 30 * D]], thigh_l: [['x', -110 * D]], thigh_r: [['x', -110 * D]], calf_l: [['x', 130 * D]], calf_r: [['x', 130 * D]] }],
      [0.5, { root: [['lift', -0.35], ['x', 360 * D]], upperarm_l: [['x', -40 * D]], upperarm_r: [['x', -40 * D]], lowerarm_l: [['x', -60 * D]], lowerarm_r: [['x', -60 * D]], spine_01: [['x', 20 * D]], thigh_l: [['x', -60 * D]], thigh_r: [['x', -50 * D]], calf_l: [['x', 90 * D]], calf_r: [['x', 70 * D]] }],
      [0.62, { root: [['x', 360 * D]] }]], spinRoot: true },
    jump: { dur: 0.5, keys: [[0, {}], [0.12, { thigh_l: [['x', -40 * D]], calf_l: [['x', 60 * D]], thigh_r: [['x', 10 * D]], calf_r: [['x', 30 * D]], upperarm_l: [['x', -30 * D]], upperarm_r: [['x', 20 * D]] }], [0.5, { thigh_l: [['x', -30 * D]], calf_l: [['x', 50 * D]], thigh_r: [['x', -10 * D]], calf_r: [['x', 40 * D]] }]], hold: true },
    jumpUp: { dur: 0.5, keys: [[0, {}], [0.14, { thigh_l: [['x', -32 * D]], calf_l: [['x', 58 * D]], thigh_r: [['x', -26 * D]], calf_r: [['x', 52 * D]], upperarm_l: [['x', -22 * D]], upperarm_r: [['x', -12 * D]] }], [0.5, { thigh_l: [['x', -18 * D]], calf_l: [['x', 34 * D]], thigh_r: [['x', -14 * D]], calf_r: [['x', 30 * D]] }]], hold: true },
    land: { dur: 0.32, keys: [[0, { root: [['lift', -0.22]], spine_01: [['x', 12 * D]], thigh_l: [['x', -35 * D]], thigh_r: [['x', -35 * D]], calf_l: [['x', 60 * D]], calf_r: [['x', 60 * D]] }], [0.32, {}]] },
    hardLand: { dur: 0.7, keys: [[0, { root: [['lift', -0.5]], spine_01: [['x', 30 * D]], spine_02: [['x', 15 * D]], thigh_l: [['x', -80 * D]], thigh_r: [['x', -80 * D]], calf_l: [['x', 120 * D]], calf_r: [['x', 120 * D]] }], [0.35, { root: [['lift', -0.4]], spine_01: [['x', 22 * D]], thigh_l: [['x', -60 * D]], thigh_r: [['x', -60 * D]], calf_l: [['x', 95 * D]], calf_r: [['x', 95 * D]] }], [0.7, {}]] },
    // climbing a ledge: player.js moves the feet along the path (spring, hang, pull, knee over, stand) and grips the
    // edge with both hands by IK; these are the legs and back on top of that
    climb: { dur: 0.95, keys: [
      [0, {}],
      [0.12, { root: [['lift', -0.12]], spine_01: [['x', 12 * D]], thigh_l: [['x', -40 * D]], thigh_r: [['x', -40 * D]], calf_l: [['x', 70 * D]], calf_r: [['x', 70 * D]], upperarm_l: [['x', -120 * D]], upperarm_r: [['x', -120 * D]] }],
      [0.24, { spine_01: [['x', 8 * D]], thigh_l: [['x', -50 * D]], thigh_r: [['x', -35 * D]], calf_l: [['x', 85 * D]], calf_r: [['x', 70 * D]], upperarm_l: [['x', -160 * D]], upperarm_r: [['x', -160 * D]] }],
      [0.45, { spine_01: [['x', 25 * D]], spine_02: [['x', 10 * D]], thigh_l: [['x', -95 * D]], calf_l: [['x', 110 * D]], thigh_r: [['x', -30 * D]], calf_r: [['x', 60 * D]], upperarm_l: [['x', -60 * D]], upperarm_r: [['x', -60 * D]] }],
      [0.68, { spine_01: [['x', 32 * D]], spine_02: [['x', 12 * D]], thigh_l: [['x', -85 * D]], calf_l: [['x', 100 * D]], thigh_r: [['x', -5 * D]], calf_r: [['x', 35 * D]] }],
      [0.95, {}]] },
    // over the top of a vault the back bends forward so the hands can go down onto it (gripLedge in player.js)
    vaultLean: { dur: 1, keys: [[0, {}], [0.24, { spine_01: [['x', 24 * D]], spine_02: [['x', 14 * D]], neck_01: [['x', -16 * D]] }], [0.5, { spine_01: [['x', 16 * D]], spine_02: [['x', 8 * D]], neck_01: [['x', -10 * D]] }], [0.75, {}], [1, {}]] },
    // a mantle onto a low top (up to the vault height): hands on it, the left foot up, push up and step on
    mantle: { dur: 0.6, keys: [
      [0, {}],
      [0.16, { root: [['lift', -0.08]], spine_01: [['x', 28 * D]], spine_02: [['x', 10 * D]], thigh_l: [['x', -80 * D]], calf_l: [['x', 95 * D]], thigh_r: [['x', -8 * D]], calf_r: [['x', 25 * D]] }],
      [0.36, { spine_01: [['x', 18 * D]], thigh_l: [['x', -55 * D]], calf_l: [['x', 70 * D]], thigh_r: [['x', 12 * D]], calf_r: [['x', 45 * D]] }],
      [0.6, {}]] },
    getUp: { dur: 1.1, keys: [
      [0, { root: [['lift', -0.85], ['x', 70 * D]], spine_01: [['x', 30 * D]], thigh_l: [['x', -100 * D]], thigh_r: [['x', -60 * D]], calf_l: [['x', 120 * D]], calf_r: [['x', 100 * D]] }],
      [0.5, { root: [['lift', -0.5], ['x', 25 * D]], spine_01: [['x', 25 * D]], thigh_l: [['x', -80 * D]], calf_l: [['x', 100 * D]], thigh_r: [['x', -20 * D]], calf_r: [['x', 50 * D]] }],
      [1.1, {}]] },
    // pistol from the shoulder holster under the jacket: right hand across to the left side of the chest and out
    drawChest: { dur: 0.45, keys: [[0, { upperarm_r: [['x', -25 * D], ['y', 55 * D]], lowerarm_r: [['x', -115 * D]], hand_r: [['y', 20 * D]], spine_02: [['y', 8 * D]] }],
      [0.18, { upperarm_r: [['x', -35 * D], ['y', 40 * D]], lowerarm_r: [['x', -95 * D]] }], [0.45, {}]] },
    holsterChest: { dur: 0.4, keys: [[0, {}], [0.22, { upperarm_r: [['x', -25 * D], ['y', 55 * D]], lowerarm_r: [['x', -115 * D]], hand_r: [['y', 20 * D]], spine_02: [['y', 8 * D]] }],
      [0.4, { upperarm_r: [['x', -25 * D], ['y', 50 * D]], lowerarm_r: [['x', -110 * D]] }]] },
    // long gun from the sling on the back: reach over the right shoulder, pull it round
    drawBack: { dur: 0.55, keys: [[0, { upperarm_r: [['x', -150 * D], ['z', 20 * D]], lowerarm_r: [['x', -110 * D]], spine_02: [['y', -12 * D]] }],
      [0.25, { upperarm_r: [['x', -90 * D]], lowerarm_r: [['x', -70 * D]] }], [0.55, {}]] },
    holsterBack: { dur: 0.45, keys: [[0, {}], [0.25, { upperarm_r: [['x', -150 * D], ['z', 20 * D]], lowerarm_r: [['x', -110 * D]], spine_02: [['y', -12 * D]] }],
      [0.45, { upperarm_r: [['x', -140 * D], ['z', 15 * D]], lowerarm_r: [['x', -100 * D]] }]] },
    draw: { dur: 0.42, keys: [[0, { upperarm_r: [['x', 30 * D], ['z', 20 * D]], lowerarm_r: [['x', -80 * D]] }], [0.2, { upperarm_r: [['x', 20 * D]], lowerarm_r: [['x', -60 * D]] }], [0.42, {}]] },
    holster: { dur: 0.38, keys: [[0, {}], [0.2, { upperarm_r: [['x', 30 * D], ['z', 20 * D]], lowerarm_r: [['x', -80 * D]] }], [0.38, { upperarm_r: [['x', 25 * D], ['z', 15 * D]], lowerarm_r: [['x', -70 * D]] }]] },
    // crouch and grab something from the ground with the right hand, then stand
    pickup: { dur: 0.75, keys: [[0, {}],
      [0.28, { root: [['lift', -0.42]], spine_01: [['x', 32 * D]], spine_02: [['x', 18 * D]], thigh_l: [['x', -75 * D]], thigh_r: [['x', -40 * D]], calf_l: [['x', 95 * D]], calf_r: [['x', 70 * D]], upperarm_r: [['x', 35 * D]], lowerarm_r: [['x', -10 * D]] }],
      [0.4, { root: [['lift', -0.42]], spine_01: [['x', 30 * D]], spine_02: [['x', 18 * D]], thigh_l: [['x', -75 * D]], thigh_r: [['x', -40 * D]], calf_l: [['x', 95 * D]], calf_r: [['x', 70 * D]], upperarm_r: [['x', 25 * D]], lowerarm_r: [['x', -35 * D]] }],
      [0.75, {}]] },
    // let a weapon fall from the hand: arm out and down, a flick of the wrist
    dropW: { dur: 0.45, keys: [[0, {}], [0.15, { upperarm_r: [['x', -35 * D]], lowerarm_r: [['x', -20 * D]], hand_r: [['x', 30 * D]] }], [0.45, {}]] },
    shellLoad: { dur: 0.48, keys: [[0, {}], [0.2, { upperarm_l: [['x', 20 * D]], lowerarm_l: [['x', -30 * D]] }], [0.34, { upperarm_l: [['x', -30 * D]], lowerarm_l: [['x', -70 * D]] }], [0.48, {}]] },
    // boxing guard: a bladed torso; the fists are held up by IK (holdReach below): lead hand out, rear hand by the chin
    guard: { dur: 1, keys: [[0, { spine_02: [['y', -14 * D]], spine_01: [['x', 4 * D]] }], [1, { spine_02: [['y', -14 * D]], spine_01: [['x', 4 * D]] }]], hold: true, holdReach: [{ limb: 'arm_l', p: [0.1, 1.43, 0.36] }, { limb: 'arm_r', p: [-0.16, 1.36, 0.2] }] },
    stumble: { dur: 0.9, keys: [[0, {}], [0.2, { spine_01: [['x', -20 * D]], spine_02: [['x', -15 * D]], upperarm_l: [['z', 60 * D]], upperarm_r: [['z', -60 * D]] }], [0.5, { spine_01: [['x', 10 * D]], upperarm_l: [['z', 30 * D]], upperarm_r: [['z', -30 * D]] }], [0.9, {}]] },
    coverHigh: { dur: 1, keys: [[0, { spine_01: [['x', -4 * D]], Head: [['y', 10 * D]] }], [1, { spine_01: [['x', -4 * D]], Head: [['y', 10 * D]] }]], hold: true },
    blindFire: { dur: 1, keys: [[0, { upperarm_r: [['x', -150 * D]], lowerarm_r: [['x', -10 * D]], spine_01: [['x', 15 * D]], Head: [['x', 25 * D]] }], [1, { upperarm_r: [['x', -150 * D]], lowerarm_r: [['x', -10 * D]], spine_01: [['x', 15 * D]], Head: [['x', 25 * D]] }]], hold: true }
  };
  // Strikes land by IK: where the fist (or foot, or the weapon hand) should be at contact, in the character's own
  // frame for a 1.8 m person [x left, y up, z forward], and the time window [start, contact, end] over which the limb
  // is pulled onto it and let go. With a target in reach (actor.strikeAt, a world point on the victim) the limb goes
  // there instead, so punches connect with the head or chest in front of them.
  var REACH = {
    kick: { limb: 'leg_r', p: [-0.1, 0.88, 0.85], t: [0.18, 0.32, 0.5] },
    stomp: { limb: 'leg_r', p: [-0.12, 0.08, 0.45], t: [0.24, 0.35, 0.5] }
  };
  // Strikes along a path (December 2026). The strikes used to add bone rotations on top of whatever the clip was
  // doing, so a punch thrown from a run stacked onto the arm swing (the sprint punch flailed upward), a punch from
  // behind barely showed, and a weapon followed the forearm (a bat finished behind the back, a chop was a bow at the
  // waist). These carry the hand along authored points by IK instead (`_pathStrike`), the body turning into the blow
  // (sy: + turns left, sp: + bends forward, radians) and the weapon pointing where each key says (d), so a swing loads
  // over the shoulder, goes through the target and follows through. Points are in the character's frame for a 1.8 m
  // body [x left, y up, z forward]; e is the elbow's pull from the shoulder; hand 'l' strikes with the left; two: the
  // left hand joins the right on the handle; hit: the key a victim in reach (actor.strikeAt) pulls toward.
  function PK(t, r, o) { o = o || {}; o.t = t; o.r = r; return o; }
  // a rolling body's clearance over the ground at each joint (m): the skull, hands, shins, feet, back, hips
  var ROLL_CLEAR = [['Head', 0.13], ['hand_l', 0.04], ['hand_r', 0.04], ['calf_l', 0.06], ['calf_r', 0.06], ['foot_l', 0.06], ['foot_r', 0.06], ['spine_03', 0.12], ['pelvis', 0.1]];
  var ELB_R = [-0.45, -0.7, -0.3], ELB_L = [0.45, -0.7, -0.3];
  var GR = [-0.16, 1.36, 0.2], GL = [0.1, 1.43, 0.36];   // the boxing guard's fists (MOVES.guard)
  var ELB_HOOK = [-0.6, 0, -0.15], ELB_UP = [-0.25, -0.8, 0.1], ELB_HIGH = [-0.55, 0.25, -0.25];
  var PATHS = {
    jab: { keys: [PK(0, GR), PK(0.06, [-0.17, 1.33, 0.1], { sy: -0.14 }), PK(0.15, [-0.07, 1.45, 0.74], { sy: 0.38, sp: 0.08, hit: 1 }), PK(0.24, [-0.08, 1.44, 0.62], { sy: 0.32, sp: 0.06 }), PK(0.42, GR)] },
    cross: { hand: 'l', keys: [PK(0, GL), PK(0.08, [0.13, 1.4, 0.22], { sy: 0.16 }), PK(0.2, [0.03, 1.45, 0.78], { sy: -0.5, sp: 0.1, hit: 1 }), PK(0.3, [0.05, 1.44, 0.66], { sy: -0.42, sp: 0.08 }), PK(0.5, GL)] },
    hook: { keys: [PK(0, GR), PK(0.14, [-0.44, 1.42, 0.2], { sy: -0.38, e: ELB_HOOK }), PK(0.26, [0.0, 1.46, 0.52], { sy: 0.48, sp: 0.06, e: ELB_HOOK, hit: 1 }), PK(0.36, [0.14, 1.44, 0.38], { sy: 0.58, e: ELB_HOOK }), PK(0.6, GR)] },
    uppercut: { keys: [PK(0, GR), PK(0.16, [-0.2, 1.05, 0.24], { sy: -0.28, sp: 0.16, e: ELB_UP }), PK(0.28, [-0.05, 1.56, 0.46], { sy: 0.36, sp: -0.06, e: ELB_UP, hit: 1 }), PK(0.38, [-0.04, 1.6, 0.38], { sy: 0.4, sp: -0.06, e: ELB_UP }), PK(0.62, GR)] },
    runPunch: { keys: [PK(0, [-0.2, 1.15, 0.15]), PK(0.1, [-0.3, 1.22, -0.16], { sy: -0.42 }), PK(0.21, [-0.05, 1.42, 0.82], { sy: 0.42, sp: 0.1, hit: 1 }), PK(0.32, [-0.06, 1.4, 0.72], { sy: 0.36, sp: 0.08 }), PK(0.55, [-0.2, 1.15, 0.15])] },
    // pistol (or rifle) whip: up by the right ear, then down across with the butt
    gunWhip: { keys: [PK(0, [-0.2, 1.15, 0.3], { d: [0, 0.2, 1] }), PK(0.14, [-0.38, 1.66, 0.06], { d: [0.2, 0.85, -0.3], sy: -0.35, e: ELB_HIGH }), PK(0.24, [-0.06, 1.36, 0.48], { d: [0.3, -0.75, 0.6], sy: 0.24, sp: 0.18, e: ELB_HIGH, hit: 1 }), PK(0.33, [0.12, 1.02, 0.36], { d: [0.45, -0.85, 0.25], sy: 0.4, sp: 0.24 }), PK(0.6, [-0.2, 1.15, 0.3], { d: [0, 0.2, 1] })] },
    // one-handed swing (pry bar): cocked out to the right, flat across through the target, finishing low on the left
    swing: { keys: [PK(0, [-0.25, 1.2, 0.28], { d: [-0.1, 0.65, 0.75] }), PK(0.16, [-0.46, 1.46, 0.0], { d: [-0.35, 0.65, -0.68], sy: -0.48, e: ELB_HIGH }), PK(0.26, [-0.26, 1.36, 0.46], { d: [-0.85, 0.15, 0.5], sy: -0.1 }), PK(0.3, [-0.05, 1.3, 0.62], { d: [-0.1, 0.08, 1], sy: 0.22, hit: 1 }), PK(0.38, [0.24, 1.2, 0.46], { d: [0.9, 0, 0.4], sy: 0.52 }), PK(0.5, [0.28, 1.05, 0.26], { d: [0.6, -0.5, 0.4], sy: 0.46, sp: 0.06 }), PK(0.7, [-0.25, 1.05, 0.25], { d: [0, -0.5, 0.8] })] },
    // overhead chop (hammer, cane knife): raised behind the head, brought straight down in front
    chop: { keys: [PK(0, [-0.25, 1.15, 0.3], { d: [0, 0.5, 0.85] }), PK(0.2, [-0.24, 1.86, -0.02], { d: [0.05, 0.3, -0.95], sy: -0.24, sp: -0.12, e: ELB_HIGH }), PK(0.3, [-0.16, 1.62, 0.42], { d: [0, 0.7, 0.7], sy: -0.05, e: ELB_HIGH }), PK(0.35, [-0.1, 1.24, 0.62], { d: [0, -0.15, 1], sy: 0.1, sp: 0.18, hit: 1 }), PK(0.45, [-0.12, 0.98, 0.5], { d: [0, -0.85, 0.5], sy: 0.12, sp: 0.28 }), PK(0.75, [-0.25, 1.05, 0.3], { d: [0, -0.4, 0.9] })] },
    // two-handed swing (bat, nine iron): bat over the right shoulder, the hips and shoulders unwind through the
    // target at chest height, the bat finishing over the left shoulder
    bigSwing: { two: true, keys: [PK(0, [-0.2, 1.08, 0.3], { d: [0, -0.3, 0.95] }), PK(0.16, [-0.22, 1.32, 0.16], { d: [0.05, 0.9, -0.42], sy: -0.3 }), PK(0.28, [-0.3, 1.46, -0.04], { d: [0.35, 0.5, -0.8], sy: -0.55 }), PK(0.38, [-0.22, 1.28, 0.34], { d: [-0.9, 0.08, 0.3], sy: -0.18 }), PK(0.44, [-0.02, 1.22, 0.5], { d: [-0.3, 0.02, 0.95], sy: 0.24, hit: 1 }), PK(0.52, [0.22, 1.26, 0.36], { d: [0.95, 0.12, 0.1], sy: 0.62 }), PK(0.68, [0.28, 1.46, 0.06], { d: [0.42, 0.55, -0.7], sy: 0.72 }), PK(0.95, [-0.22, 1.3, 0.16], { d: [0.05, 0.9, -0.42] })] },
    stab: { keys: [PK(0, [-0.22, 1.1, 0.26], { d: [0, 0.1, 1] }), PK(0.08, [-0.28, 1.06, -0.04], { d: [0, 0.15, 1], sy: -0.3 }), PK(0.17, [-0.08, 1.2, 0.76], { d: [0.05, 0.02, 1], sy: 0.32, sp: 0.12, hit: 1 }), PK(0.28, [-0.1, 1.18, 0.64], { d: [0.05, 0.02, 1], sy: 0.26, sp: 0.1 }), PK(0.48, [-0.22, 1.1, 0.26], { d: [0, 0.1, 1] })] }
  };

  Object.keys(REACH).forEach(function (k) { if (MOVES[k]) MOVES[k].reach = REACH[k]; });
  C.MOVES = MOVES;

  var AXES = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) };

  // ------------------------------------------------------------------ locomotion graph nodes
  var DIRS = [['F', 0], ['FL', 45], ['L', 90], ['BL', 135], ['B', 180], ['BR', -135], ['R', -90], ['FR', -45]];
  function stride(name) { var m = META[name]; return m && m.stride ? m.stride : 1.6; }

  // ------------------------------------------------------------------ the actor
  function Actor(kind, opts) {
    opts = opts || {};
    var def = KINDS[kind];
    this.kind = kind; this.def = def;
    this.root = new T.Group();
    var model = this.model = T.SkeletonUtils.clone(TEMPLATES[kind]);
    this.cs = clipSet(TEMPLATES[kind].userData.pelvisR || 1);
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
    this.height = def.h;
    this.mixer = new T.AnimationMixer(model);
    this.nodes = {}; this.upper = []; this.fulls = [];
    this.phase = Math.random(); this.st = { speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 };
    this._strafeW = 0; this._stealthW = 0; this._sprintW = 0; this._lean = 0; this._pitchLean = 0; this._turnW = 0; this._idleT = 0;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._flinch = new T.Vector3(); this._fl = 0;
    this.visibleFlag = true; this.rag = null;
    var self = this;
    this.mixer.addEventListener('finished', function (e) { self._finished(e.action); });
    this.setUpper(null, 0);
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
  AP._node = function (name) {
    var n = this.nodes[name];
    if (!n) {
      if (!this.cs.C[name]) return null;
      var full = this.mixer.clipAction(this.cs.C[name]), low = this.mixer.clipAction(this.cs.L[name]), mid = this.mixer.clipAction(MID[name]);
      full.play(); low.play(); mid.play(); full.setEffectiveWeight(0); low.setEffectiveWeight(0); mid.setEffectiveWeight(0); full.timeScale = 0; low.timeScale = 0; mid.timeScale = 0;
      n = this.nodes[name] = { name: name, full: full, low: low, mid: mid, w: 0, dur: this.cs.C[name].duration, stride: stride(name) * this.cs.r, t: Math.random() * this.cs.C[name].duration };
    }
    return n;
  };
  AP.drive = function (st) { for (var k in st) this.st[k] = st[k]; return this; };

  // held upper-body pose (looping)
  AP.setUpper = function (name, fade) {
    if (this._upperName === name) return;
    this._upperName = name;
    fade = fade == null ? 0.2 : fade;
    for (var i = 0; i < this.upper.length; i++) if (!this.upper[i].once) { this.upper[i].target = 0; this.upper[i].rate = 1 / Math.max(0.01, fade); }
    if (name && UPPER[name]) {
      var a = this.mixer.clipAction(UPPER[name]); a.reset(); a.setLoop(T.LoopRepeat); a.play(); a.setEffectiveWeight(0);
      this.upper = this.upper.filter(function (u) { return u.action !== a; });
      this.upper.push({ name: name, action: a, w: 0, target: 1, rate: 1 / Math.max(0.01, fade), once: false });
    }
  };
  AP.playUpper = function (name, o) {
    o = o || {}; if (!UPPER[name]) return 0;
    var a = this.mixer.clipAction(UPPER[name]);
    a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = o.speed || 1; a.play();
    var fade = o.fade == null ? 0.08 : o.fade;
    var e = null;
    for (var i = 0; i < this.upper.length; i++) if (this.upper[i].action === a) e = this.upper[i];
    if (!e) { e = { name: name, action: a, w: 0, once: true }; this.upper.push(e); }
    e.target = 1; e.rate = 1 / Math.max(0.01, fade); e.once = true; e.hold = !!o.hold; e.outFade = o.outFade || 0.18;
    if (fade === 0) e.w = 1;
    return this.cs.C[name].duration / (o.speed || 1);
  };
  AP.playFull = function (name, o) {
    o = o || {}; if (!this.cs.C[name]) return 0;
    var a = this.mixer.clipAction(this.cs.C[name]);
    a.reset(); a.setLoop(o.loop ? T.LoopRepeat : T.LoopOnce, o.loop ? Infinity : 1); a.clampWhenFinished = true; a.timeScale = o.speed || 1; a.play();
    if (o.start) a.time = o.start;
    var fade = o.fade == null ? 0.15 : o.fade;
    this.fulls = this.fulls.filter(function (f) { return f.action !== a; });
    this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / Math.max(0.01, fade); });
    this.fulls.push({ name: name, action: a, w: fade === 0 ? 1 : 0, target: 1, rate: 1 / Math.max(0.01, fade), hold: !!o.hold, loop: !!o.loop, outFade: o.outFade || 0.25 });
    this.fullName = name;
    return this.cs.C[name].duration / (o.speed || 1);
  };
  AP.stopFull = function (fade) { this.fulls.forEach(function (f) { f.target = 0; f.rate = 1 / (fade || 0.25); }); this.fullName = null; };
  AP._finished = function (a) {
    for (var i = 0; i < this.upper.length; i++) { var u = this.upper[i]; if (u.action === a && u.once && !u.hold) { u.target = 0; u.rate = 1 / u.outFade; } }
    for (i = 0; i < this.fulls.length; i++) { var f = this.fulls[i]; if (f.action === a && !f.hold) { f.target = 0; f.rate = 1 / f.outFade; if (this.fullName === f.name) this.fullName = null; } }
    if (this.onFinished) this.onFinished(a.getClip().name.replace(/#.$/, ''));
  };

  // code-authored moves: a.move('jab') -> {t, dur, def}; several can run (they add)
  AP.move = function (name, o) {
    var def = MOVES[name]; if (!def) return null;
    o = o || {};
    if (!o.stack) this.moves = this.moves.filter(function (m) { return m.hold && m.name !== name; });
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0 };
    this.moves.push(m);
    return m;
  };
  AP.endMove = function (name) { this.moves.forEach(function (m) { if (!name || (name.test ? name.test(m.name) : m.name === name)) m.fadeOut = 0.15; }); };
  AP.moveOf = function (name) { for (var i = 0; i < this.moves.length; i++) if (this.moves[i].name === name) return this.moves[i]; return null; };

  AP.setAim = function (p, y) { this.aimPT = p; this.aimYT = y; };
  AP.flinch = function (fx, fz, k) {
    // hit FROM direction (world): bend away from it
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    var lx = fx * c - fz * s, lz = fx * s + fz * c;
    this._flinch.set(lx, 0, lz).normalize().multiplyScalar(Math.min(1, k)); this._fl = 1;
  };

  // ------------------------------------------------------------------ deaths
  // A body falls by its motion-capture death clip, never by the ragdoll: which clip comes from the way the shot or
  // blow pushed it and how fast it was going, and before it commits it looks along each candidate fall for a wall,
  // a car or a drop (a body does not fold into a wall or hang over a parapet), turning the fall up to 70 degrees to
  // find room. While it goes down the whole body is fitted to the ground under it (tipped to the slope between its
  // feet and head, raised or lowered so the lowest of head, chest, hips, hands, knees and feet just rests on stairs,
  // kerbs and terraces); once it is still the pose is kept and the body costs nothing more.
  // head: where the head comes to rest (character frame, x its left, z forward), from the clips themselves.
  var FALLS = {
    deathBack:  { head: [-0.03, -1.2] },
    deathFront: { head: [0.31, 1.24] },
    deathLeft:  { head: [-0.6, 0.98] },
    deathRight: { head: [0.65, 0.37] },
    deathRun:   { head: [0.3, 1.81] },
    deathCover: { head: [0.58, -0.38] }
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
    this.moves = []; this.aimPT = this.aimYT = 0; this.lhWant = 0; this.reloadU = null; this._fl = 0;
    this.st.speed = 0; this.st.sprint = 0; this.st.turnRate = 0;
    if (!o.clip) this.playFull(clip, { fade: 0.1, hold: true, speed: 0.92 + Math.random() * 0.16 });
    else this.fulls.forEach(function (fl) { if (fl.name === clip) fl.hold = true; });
    var sh = new T.Vector3();
    if (o.shove && o.dir) { sh.set(o.dir.x, 0, o.dir.z); if (sh.lengthSq() > 1e-6) sh.normalize().multiplyScalar(o.shove); }
    this.dead = { t: 0, clip: clip, yawOff: yawOff, shove: sh, lift: 0, tilt: 0, rest: false, dur: (this.cs.C[clip] ? this.cs.C[clip].duration : 2.4) + 0.5 };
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
  AP.hold = function (obj) {
    if (this.held && this.held.parent) this.held.parent.remove(this.held);
    this.held = obj;
    if (obj) {
      if (obj.userData.far && RP.GunModels) RP.GunModels.setFar(obj, this.lodLevel || 0);
      var id = obj.userData.id, d = RP.Weapons && RP.Weapons.DEFS[id];
      obj.userData.oneHandMelee = !!(d && (d.melee || d.cat === 'throw'));
      this.root.add(obj); this._wAim = 0;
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

  AP.update = function (dt) {
    if (this.rag) { var rg = this.rag; if (!(rg.frozen && rg.posed)) { rg.pose(this); rg.posed = rg.frozen; } return; }
    var st = this.st, i, k;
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
    // a new actor's first few frames go straight to their pose: the graph would otherwise fade in from the rest pose
    // (arms out at 45 degrees) over the first tenth of a second, which showed at every mission start
    var fresh = this._fresh > 0 && !this._snap; if (fresh) { this._fresh--; this._snap = true; }
    // ---- locomotion weights
    this._strafeW = M.approach(this._strafeW, st.strafe, 5, dt);
    this._stealthW = M.approach(this._stealthW, st.stealth, 4, dt);
    this._sprintW = M.approach(this._sprintW, st.sprint, 3.5, dt);
    var s = st.speed, TU = RP.TUNING;
    var wIdle = 1 - M.smooth(s / 0.55), wWalk, wJog, wSprint = 0;
    this._wIdle = wIdle;
    if (s <= TU.walk) { wWalk = 1 - wIdle; wJog = 0; }
    else if (s <= TU.jog) { var t = (s - TU.walk) / (TU.jog - TU.walk); wWalk = 1 - t; wJog = t; }
    else { var t2 = M.clamp((s - TU.jog) / (TU.sprint - TU.jog), 0, 1); wWalk = 0; wJog = 1 - t2; wSprint = t2; }
    // turn steps in place
    var turning = Math.abs(st.turnRate || 0);
    this._turnW = M.approach(this._turnW, wIdle > 0.6 && turning > 0.8 ? 1 : 0, 6, dt);
    // direction weights (8-way) for strafing
    var dirW = [0, 0, 0, 0, 0, 0, 0, 0];
    var ang = M.wrap(st.dir || 0) * 180 / Math.PI;
    for (i = 0; i < 8; i++) {
      var dd = Math.abs(M.wrap((ang - DIRS[i][1]) * Math.PI / 180)) * 180 / Math.PI;
      dirW[i] = Math.max(0, 1 - dd / 45);
    }
    var want = {};
    var stealth = this._stealthW, strafe = this._strafeW;
    function add(n, w) { if (w > 0.0005) want[n] = (want[n] || 0) + w; }
    // standing with a weapon up: the hold/aim clip's own legs (square to its upper body), not the relaxed idle's
    // shifted hips, which twisted the body against the held pose
    var idleN = this._upperName && /^aim/.test(this._upperName) && this.cs.C[this._upperName] ? this._upperName : 'idle';
    this._idleN = idleN;
    add(idleN, wIdle * (1 - stealth) * (1 - this._turnW));
    add('crouchIdle', wIdle * stealth * (1 - this._turnW));
    add('turnStep', wIdle * (1 - stealth) * this._turnW); add('crouchTurnStep', wIdle * stealth * this._turnW);
    // strafing (aiming, in cover, a fist fight): the eight-way set; moving freely: the walk and the free clips
    for (i = 0; i < 8; i++) {
      var dw = dirW[i] * strafe;
      if (dw <= 0) continue;
      var dn = DIRS[i][0];
      add('walk' + dn, wWalk * dw * (1 - stealth));
      add('jog' + dn, (wJog + wSprint) * dw * (1 - stealth));
      add('crouch' + dn, (wWalk + wJog + wSprint) * dw * stealth);
    }
    var free = 1 - strafe;
    add('walk', wWalk * free * (1 - stealth));
    add('jogFree', wJog * free * (1 - stealth));
    add('sprintFree', wSprint * free * (1 - stealth));
    add('crouchFree', (wWalk + wJog + wSprint) * free * stealth);
    // phase: shared by every moving clip so feet stay in step while blending
    var sw = 0, sStride = 0;
    for (k in want) { var nd = this._node(k); if (!nd) continue; if (k !== 'idle' && k !== 'crouchIdle' && k !== idleN && !/turn/i.test(k)) { sw += want[k]; sStride += want[k] * nd.stride; } }
    var strideL = sw > 0 ? sStride / sw : 1.6;
    if (stealth > 0.5) strideL *= 0.85;
    if (s > 0.05) this.phase = (this.phase + dt * s / Math.max(0.5, strideL)) % 1;
    // full-body one-shots and the upper layer weights
    var F = 0;
    for (i = 0; i < this.fulls.length; i++) { var f = this.fulls[i]; f.w = M.approach(f.w, f.target, f.rate, dt); f.action.setEffectiveWeight(f.w); F = Math.max(F, f.w); }
    this.fulls = this.fulls.filter(function (f) { if (f.w <= 0 && f.target === 0) { f.action.stop(); return false; } return true; });
    var U = 0;
    for (i = 0; i < this.upper.length; i++) { var u = this.upper[i]; u.w = this._snap && !u.once ? u.target : M.approach(u.w, u.target, u.rate, dt); U += u.w; }
    var Uc = Math.min(1, U); this._Uc = Uc;
    // a one-shot upper clip over a held pose: the one-shot wins in proportion to its weight
    var onceW = 0; for (i = 0; i < this.upper.length; i++) if (this.upper[i].once) onceW = Math.max(onceW, this.upper[i].w);
    var Ua = 0;
    for (i = 0; i < this.upper.length; i++) { u = this.upper[i]; u.action.setEffectiveWeight(u.once ? u.w * (1 - F) : u.w * (1 - onceW) * (1 - F)); if (!u.once && ARMS[u.name]) Ua += u.w * (1 - onceW); }
    Ua = Math.min(Ua, Uc);
    this.upper = this.upper.filter(function (u) { if (u.w <= 0 && u.target === 0) { u.action.stop(); return false; } return true; });
    // apply graph node weights (full vs lower-only split by the upper layer weight)
    for (k in this.nodes) {
      var n = this.nodes[k], w = want[k] || 0;
      n.w = this._snap ? w : M.approach(n.w, w, 8, dt);
      var ew = n.w * (1 - F);
      n.full.setEffectiveWeight(ew * (1 - Uc)); n.low.setEffectiveWeight(ew * Uc); n.mid.setEffectiveWeight(ew * Ua);
      if (n.w > 0) {
        if (k === 'idle' || k === 'crouchIdle' || k === this._idleN) n.t = (n.t + dt) % n.dur;
        else if (/turn/i.test(k)) n.t = (n.t + dt * M.clamp(turning / 2, 0.6, 1.6)) % n.dur;
        else n.t = this.phase * n.dur;
        n.full.time = n.t; n.low.time = n.t; n.mid.time = n.t;
      }
    }
    // three.js only re-writes a bone when its mixed value changes; mark last frame's values unknown so the
    // post-process edits below (aim, lean, moves, IK) never accumulate on a held pose
    var bs = this.mixer._bindings, ai = this.mixer._accuIndex;
    if (bs && ai != null) for (i = 0; i < bs.length; i++) { var pm = bs[i]; if (pm.buffer) pm.buffer[(ai + 1) * pm.valueSize] = NaN; }
    // the graph actions' times are set by hand: update the mixer with dt for one-shots, then restore graph times
    this.mixer.update(dt);
    // after a ragdoll: blend from the lying pose back into animation
    if (this._blendFrom) {
      this._blendT -= dt; var bu = M.smooth(Math.max(0, this._blendT / this._blendMax));
      for (k in this._blendFrom) { var bb0 = this.bones[k]; if (bb0) bb0.quaternion.slerp(this._blendFrom[k], bu); }
      if (this._blendPel) this.bones.pelvis.position.lerp(this._blendPel, bu);
      if (this._blendT <= 0) this._blendFrom = null;
    }
    this.model.position.set(0, 0, 0); this.model.rotation.set(0, 0, 0);
    this.root.updateMatrixWorld(true);
    this._post(dt, F);
    if (this.dead) this._deadFit(dt);
    if (this._back && this.lodLevel < 2) this._placeBack();
    if (fresh) this._snap = false;
  };

  // Running and walking on top of the clips. The motion-capture run plants each foot well out in front of the hips,
  // which reads as leaning back into a lunge: the hips are carried forward over the feet (the legs re-solved so the
  // feet stay exactly where the clip put them, so nothing slides). A held weapon pose freezes both arms, so the
  // free arm pumps against the legs (the gun arm a little), timed from the thighs themselves so it always matches
  // the step; and the shoulders turn against the hips, the head staying on the road.
  var _gA = new T.Vector3(), _gB = new T.Vector3(), _gC = new T.Vector3(), _gF = [new T.Vector3(), new T.Vector3()], _gQ = [new T.Quaternion(), new T.Quaternion()], _gS = ['l', 'r'];
  function thighFwd(b, s, ax) {
    b['thigh_' + s].getWorldPosition(_gA); b['calf_' + s].getWorldPosition(_gB); _gB.sub(_gA);
    return Math.atan2(_gB.dot(ax.z), -_gB.dot(ax.y));
  }
  function softMax(x, m, k) { return (x + m + Math.sqrt((x - m) * (x - m) + k * k)) * 0.5; }
  function softMin(x, m, k) { return (x + m - Math.sqrt((x - m) * (x - m) + k * k)) * 0.5; }
  AP._gait = function (dt, F, ax) {
    var b = this.bones, st = this.st, sp = st.speed || 0, i;
    if (!b.thigh_l || !b.upperarm_l || !b.spine_03 || this.lodLevel > 1 || this.rag) return;
    // Standing. Every standing clip shares one wide fighting stance (ankles 44 cm apart, one foot half a metre behind
    // the other, knees bent, the back leaning in), made for a soldier. It stays for aiming, where it belongs; standing
    // at ease (`relax`: nothing aimed) the feet come in under the hips, almost level, the hips rise until the legs are
    // all but straight, and the hips' forward tip is taken out, so the agent, the guards on post and the passers-by
    // stand up straight (the back and the head are finished in `_post`).
    var stand = (this._wIdle || 0) * (1 - F) * (1 - (this._turnW || 0)) * (1 - this._stealthW);
    // a strike, dodge or landing drops back into the fighting stance and eases out of it again; a draw or a pick-up barely does
    var busy = 0; for (i = 0; i < this.moves.length; i++) busy = Math.max(busy, /^(draw|holster|pickup|dropW|shellLoad)/.test(this.moves[i].name) ? 0.2 : 1);
    this._mv = this._snap ? busy : M.approach(this._mv || 0, busy, busy > (this._mv || 0) ? 9 : 4, dt);
    var relax = stand * (1 - (/^(aim|fire|crouchAim)/.test(this._upperName || '') ? (this._Uc || 0) : 0)) * (1 - this._mv);
    this._relax = relax;
    if (stand > 0.01) {
      var R = this.root, kx = 0.6 - 0.12 * relax, kz = 0.62 - 0.44 * relax, pel0 = b.pelvis;
      pel0.getWorldPosition(_gA); R.worldToLocal(_gA);
      for (i = 0; i < 2; i++) {
        var fs = b['foot_' + _gS[i]], ft = _gF[i];
        fs.getWorldPosition(ft); fs.getWorldQuaternion(_gQ[i]); R.worldToLocal(ft);
        ft.x += (_gA.x + (ft.x - _gA.x) * kx - ft.x) * stand; ft.z += (_gA.z + (ft.z - _gA.z) * kz - ft.z) * stand;
        R.localToWorld(ft);
      }
      if (relax > 0.01) rotWorld(pel0, _q.setFromAxisAngle(ax.x, -0.09 * relax));
      // how far the hips can rise before the straighter leg is nearly at its full length
      var rise = 1e9;
      for (i = 0; i < 2; i++) {
        var th = b['thigh_' + _gS[i]], cf = b['calf_' + _gS[i]], fo0 = b['foot_' + _gS[i]];
        th.getWorldPosition(_gA); cf.getWorldPosition(_gB);
        var Ll = _gA.distanceTo(_gB) + _gB.distanceTo(fo0.getWorldPosition(_gC));
        _gB.subVectors(_gF[i], _gA); var up0 = _gB.dot(ax.y), hz2 = Math.max(0, _gB.lengthSq() - up0 * up0);
        rise = Math.min(rise, Math.sqrt(Math.max(0, 0.975 * Ll * Ll - hz2)) + up0);
      }
      var lift = 0.012 * stand * (1 - relax) + M.clamp(rise, -0.02, 0.2) * relax;
      pel0.position.addScaledVector(_gC.copy(ax.y).applyQuaternion(pel0.parent.getWorldQuaternion(_rq).invert()), lift / Math.max(1e-3, pel0.parent.getWorldScale(_gB).y)); pel0.updateMatrixWorld(true);
      for (i = 0; i < 2; i++) {
        var sn = _gS[i], fo = b['foot_' + sn];
        b['calf_' + sn].getWorldPosition(_gB).addScaledVector(ax.z, 0.3);
        ikPole(b['thigh_' + sn], b['calf_' + sn], fo, _gF[i], _gB, 1);
        fo.parent.getWorldQuaternion(_rq); fo.quaternion.copy(_rq.invert().multiply(_gQ[i])); fo.updateMatrixWorld(true);
      }
    }
    // at ease with empty arms: the library idle holds the hands a little out in front, ready; let them hang by the seams
    var hang = relax * (1 - (this._Uc || 0));
    if (hang > 0.01) {
      rotWorld(b.upperarm_l, _q.setFromAxisAngle(ax.x, HANG_X * hang)); rotWorld(b.upperarm_r, _q.setFromAxisAngle(ax.x, HANG_X * hang));
      rotWorld(b.upperarm_l, _q.setFromAxisAngle(ax.z, -HANG_Z * hang)); rotWorld(b.upperarm_r, _q.setFromAxisAngle(ax.z, HANG_Z * hang));
    }
    this._gu = 0;
    if (this.lodLevel > 0 || this.airborne || sp < 0.3) return;   // the stand above also runs one step out, so nobody changes pose as you walk up

    // stepping sideways (strafing while aiming, sliding along cover): the side-step clips cross one leg over the
    // other into an X and the crouched ones open into the splits; keep each foot on its own side of the hips and
    // within a stride's width (a soft limit, so it bends the step rather than snapping it)
    var sw = this._strafeW * M.clamp(sp / 0.5, 0, 1) * (1 - F) * (this.moves.length ? 0 : 1);
    if (sw > 0.02) {
      var R2 = this.root; b.pelvis.getWorldPosition(_gA); R2.worldToLocal(_gA);
      for (i = 0; i < 2; i++) {
        var fsd = b['foot_' + _gS[i]], fp = _gF[i], sg = i === 0 ? 1 : -1;
        fsd.getWorldPosition(fp); fsd.getWorldQuaternion(_gQ[i]); R2.worldToLocal(fp);
        var lx = (fp.x - _gA.x) * sg, nx = softMin(softMax(lx, 0.09, 0.05), 0.3, 0.05);
        fp.x += (nx - lx) * sg * sw; R2.localToWorld(fp);
      }
      for (i = 0; i < 2; i++) {
        var sd2 = _gS[i], ff = b['foot_' + sd2];
        b['calf_' + sd2].getWorldPosition(_gB).addScaledVector(ax.z, 0.3);
        ikPole(b['thigh_' + sd2], b['calf_' + sd2], ff, _gF[i], _gB, 1);
        ff.parent.getWorldQuaternion(_rq); ff.quaternion.copy(_rq.invert().multiply(_gQ[i])); ff.updateMatrixWorld(true);
      }
    }
    var calm = (1 - F) * (1 - this._stealthW) * (this.moves.length ? 0 : 1) * M.clamp(sp / 0.8, 0, 1);
    if (calm < 0.01) return;
    var run = M.clamp((sp - 2) / 1.9, 0, 1), fwd = 1 - this._strafeW, spr = this._sprintW, R3 = this.root, pel = b.pelvis;
    // Hips. The clips plant each foot well out in front of the hips, and the sprint sinks the hips 15 cm into every
    // step (to 20 cm under standing height): both read as lunging. The hips are carried forward over the feet, and
    // their bounce is cut (halved at a sprint) and lifted a little, around its own middle kept over a stride or two.
    // The legs are then re-solved: a foot on the ground stays exactly where the clip put it (nothing slides), and a
    // foot in the air behind the hips goes with them (pinning that one as well stretched the trailing leg out straight
    // behind, like a dancer's, at every stride).
    pel.getWorldPosition(_gA); R3.worldToLocal(_gA);
    var py0 = _gA.y, pz0 = _gA.z, gk = calm * fwd * run;
    this._pelM = this._pelM == null || gk < 0.01 ? py0 : M.damp(this._pelM, py0, 2.5, dt);
    var drive = gk * (0.16 + 0.05 * spr), dy = (this._pelM - py0) * gk * (0.2 + 0.3 * spr) + gk * (0.015 + 0.03 * spr);
    if (drive > 0.002 || Math.abs(dy) > 0.002) {
      for (i = 0; i < 2; i++) {
        var fb = b['foot_' + _gS[i]]; fb.getWorldPosition(_gF[i]); fb.getWorldQuaternion(_gQ[i]);
        R3.worldToLocal(_gB.copy(_gF[i]));
        var carry = M.smooth(M.clamp((_gB.y - 0.08) / 0.2, 0, 1)) * M.smooth(M.clamp((pz0 + drive - _gB.z - 0.1) / 0.25, 0, 1));
        _gF[i].addScaledVector(ax.z, drive * carry).addScaledVector(ax.y, dy * carry);
      }
      pel.getWorldPosition(_gA).addScaledVector(ax.z, drive).addScaledVector(ax.y, dy); pel.parent.worldToLocal(_gA); pel.position.copy(_gA); pel.updateMatrixWorld(true);
      for (i = 0; i < 2; i++) {
        var sd = _gS[i], foot = b['foot_' + sd];
        b['calf_' + sd].getWorldPosition(_gB).addScaledVector(ax.z, 0.3);
        ikPole(b['thigh_' + sd], b['calf_' + sd], foot, _gF[i], _gB, 1);
        foot.parent.getWorldQuaternion(_rq); foot.quaternion.copy(_rq.invert().multiply(_gQ[i])); foot.updateMatrixWorld(true);
      }
    }
    // the legs' scissor: positive when the right knee is ahead
    var d = (thighFwd(b, 'r', ax) - thighFwd(b, 'l', ax)) * 0.5 * fwd;
    var up = this._upperName || '', held = this._Uc || 0;
    // Shoulders. A held pose freezes the upper body, so there they are turned against the legs. Running free, the
    // clips already swing them, the sprint far too much (the shoulder line through 43 degrees each stride, on average
    // 5 to one side, so the chest turned to face the camera every other step): running, that swing is cut, about its
    // own middle, to two thirds at a jog and under half at a sprint, with the bias taken out; the head stays on the
    // road. (This used to add a turn against the legs here too, which more than doubled the sprint's swing.)
    var tw = d * calm * (0.12 + 0.12 * run) * held;
    b.upperarm_l.getWorldPosition(_gA); b.upperarm_r.getWorldPosition(_gB); _gB.sub(_gA);
    var shY = Math.atan2(_gB.dot(ax.z), -_gB.dot(ax.x)), fk = calm * fwd * (1 - held) * run;
    this._shM = this._shM == null || fk < 0.01 ? shY : M.damp(this._shM, shY, 1.2, dt);
    tw += ((shY - this._shM) * (0.65 - 0.2 * spr) - shY) * fk * -1;
    if (Math.abs(tw) > 1e-3) {
      b.spine_01.getWorldPosition(_gA); b.spine_03.getWorldPosition(_gB); _gB.sub(_gA).normalize();
      if (b.spine_02 && fk > 0.01) { rotWorld(b.spine_02, _q.setFromAxisAngle(_gB, -tw * 0.4)); rotWorld(b.spine_03, _q.setFromAxisAngle(_gB, -tw * 0.6)); }
      else rotWorld(b.spine_03, _q.setFromAxisAngle(_gB, -tw));
      if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(ax.y, tw * (0.8 + 0.2 * fk)));
    }
    // Running free, the library's arms pump with the elbows held wide, out to the sides like wings, and almost wholly in
    // front of the chest: the upper arms are brought in toward the ribs and carried a little further back
    var tuck = calm * fwd * (1 - held) * run * (1 - 0.3 * spr);
    if (tuck > 0.01 && b.upperarm_r) {
      rotWorld(b.upperarm_l, _q.setFromAxisAngle(ax.z, -0.3 * tuck)); rotWorld(b.upperarm_r, _q.setFromAxisAngle(ax.z, 0.3 * tuck));
      rotWorld(b.upperarm_l, _q.setFromAxisAngle(ax.x, 0.2 * tuck)); rotWorld(b.upperarm_r, _q.setFromAxisAngle(ax.x, 0.2 * tuck));
    }
    // how far through its scissor the stride is (the thighs' own angle, divided by its recent peak)
    var dr = (thighFwd(b, 'r', ax) - thighFwd(b, 'l', ax)) * 0.5;
    this._dEnv = Math.max(Math.abs(dr), (this._dEnv || 0.3) * Math.exp(-dt * 1.2));
    var u = M.clamp(dr / Math.max(0.12, this._dEnv), -1, 1);
    this._gu = u * calm * fwd;
    // A long gun held at a run rides the stride instead of gliding along frozen: the chest dips at each footfall (legs
    // widest apart) and the muzzle sinks toward low ready as the run gets faster (the left hand follows by its IK)
    var rk = held * calm * fwd * run * (/^holdRifle/.test(up) ? 1 : 0);
    if (rk > 0.01 && b.upperarm_r) {
      rotWorld(b.spine_03, _q.setFromAxisAngle(ax.x, rk * 0.07 * (Math.abs(u) - 0.45)));
    }
  };

  // lean, code moves, flinch, aim offset, left-hand IK
  AP._post = function (dt, F) {
    var b = this.bones, st = this.st;
    var rq = this.root.quaternion, ax = {};
    for (var key in AXES) ax[key] = AXES[key].clone().applyQuaternion(rq);
    this._gait(dt, F, ax);
    // posture: the motion-capture loops lean far forward (jog ~25, sprint 35-80 degrees from hips to head); a
    // GTA-style run leans a little into the stride. Measure the lean after the clips and pull it to a target by
    // speed (walk 3, jog about 11, sprint 13 degrees), and take out sideways roll, over spine_01 and spine_02. (One
    // pass lands a few degrees short of the target: a sprint ends at about 20 degrees from hips to head.)
    if (b.Head && b.spine_02 && !this.rag) {
      var pw = Math.max((1 - F) * M.clamp(st.speed / 1.2, 0, 1) * (1 - this._stealthW), this._relax || 0);
      if (pw > 0.01) {
        b.pelvis.getWorldPosition(_pv); b.Head.getWorldPosition(_hv); _hv.sub(_pv);
        var len = _hv.length(); _hv.divideScalar(len);
        var fz = _hv.dot(ax.z), tgt = (st.speed < 2 ? 3 : st.speed < 4.5 ? 3 + (st.speed - 2) / 2.5 * 10 : 13) * Math.PI / 180;
        _wv.copy(ax.y).multiplyScalar(Math.cos(tgt)).addScaledVector(ax.z, (fz >= 0 ? 1 : -1) * Math.sin(tgt));
        _pq.setFromUnitVectors(_hv, _wv);
        _q.copy(_qI).slerp(_pq, 0.55 * pw); rotWorld(b.spine_01, _q);
        _q.copy(_qI).slerp(_pq, 0.45 * pw); rotWorld(b.spine_02, _q);
      }
    }
    // lean into turns (roll) and with acceleration (pitch), more when sprinting
    var leanT = M.clamp(-(st.turnRate || 0) * st.speed * 0.035, -0.32, 0.32) * (1 - this._strafeW * 0.7);
    this._lean = M.damp(this._lean, leanT, 6, dt);
    var pitchT = M.clamp((st.accel || 0) * 0.025 + this._sprintW * 0.03, -0.18, 0.25) + this._stealthW * 0.17 * (1 - M.clamp(st.speed / 1.2, 0, 1));
    this._pitchLean = M.damp(this._pitchLean, pitchT, 5, dt);
    if (b.spine_01 && (Math.abs(this._lean) > 0.002 || Math.abs(this._pitchLean) > 0.002)) {
      rotWorld(b.spine_01, _q.setFromAxisAngle(ax.z, this._lean * 0.6));
      rotWorld(b.spine_01, _q.setFromAxisAngle(ax.x, this._pitchLean));
    }
    // gaze: straightening the clips' forward lean (above) tips the head back with the chest, so a walking guard
    // looked 8-10 degrees up at the sky and the player's walk 7 (standing, both look about 7 down). Moving and not
    // aiming, the face is brought back to looking a little down the way ahead (7 degrees walking, 10 running),
    // half through the neck and half through the head
    if (this._headFwd && b.Head && b.neck_01 && !this.rag && !this.moves.length && !/aim|fire|Cover/i.test(this._upperName || '')) {
      var gw = Math.max((1 - F) * M.clamp(st.speed / 0.8, 0, 1), this._relax || 0) * (1 - (this._wAim || 0));
      if (gw > 0.01) {
        b.Head.getWorldQuaternion(_rq); _hv.copy(this._headFwd).applyQuaternion(_rq);
        var gp = Math.asin(M.clamp(_hv.y, -1, 1)), gt = -0.12 - 0.055 * M.clamp((st.speed - 2) / 3, 0, 1);
        var dp = M.clamp(gt - gp, -0.6, 0.6) * gw;
        _wv.crossVectors(_hv, ax.y);
        if (Math.abs(dp) > 0.003 && _wv.lengthSq() > 1e-4) {
          _wv.normalize();
          rotWorld(b.neck_01, _q.setFromAxisAngle(_wv, dp * 0.5)); rotWorld(b.Head, _q.setFromAxisAngle(_wv, dp * 0.5));
        }
      }
    }
    // code moves
    var rootLift = 0, rootPitch = 0;
    for (var i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], def = m.def;
      m.t += dt * m.speed;
      var w = m.w;
      if (m.fadeOut > 0) { m.fadeT = (m.fadeT || 0) + dt; w *= Math.max(0, 1 - m.fadeT / m.fadeOut); if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (def.loop && m.t >= def.dur) m.t %= def.dur;
      if (m.t >= def.dur && !m.hold) { m.done = true; continue; }
      if (m.pitch) rootPitch += m.pitch * 0.7 * w;   // swimming: the body tipped toward horizontal
      var t = Math.min(m.t, def.dur), K = def.keys, a = K[0], c = K[K.length - 1];
      for (var j = 0; j < K.length - 1; j++) if (t >= K[j][0] && t <= K[j + 1][0]) { a = K[j]; c = K[j + 1]; break; }
      var u = c[0] > a[0] ? M.smooth((t - a[0]) / (c[0] - a[0])) : 1;
      var bonesSeen = {};
      for (var bn in a[1]) bonesSeen[bn] = 1; for (bn in c[1]) bonesSeen[bn] = 1;
      for (bn in bonesSeen) {
        var ra = a[1][bn] || [], rc = c[1][bn] || [], vals = {};
        ra.forEach(function (r) { vals[r[0]] = (vals[r[0]] || 0) + r[1] * (1 - u); });
        rc.forEach(function (r) { vals[r[0]] = (vals[r[0]] || 0) + r[1] * u; });
        if (bn === 'root') { rootLift += (vals.lift || 0) * w; rootPitch += (vals.x || 0) * w; continue; }
        var bone = b[bn]; if (!bone) continue;
        // mirror left/right for side -1 (moves authored for the right side)
        for (var axn in vals) {
          if (axn === 'lift') continue;
          var angv = vals[axn] * w, axis = ax[axn];
          if (m.side < 0 && axn !== 'x') angv = -angv;
          rotWorld(m.side < 0 ? (b[mirror(bn)] || bone) : bone, _q.setFromAxisAngle(axis, angv));
        }
      }
    }
    // held stances (the boxing guard): hands kept at their points, elbows down
    for (i = 0; i < this.moves.length; i++) {
      var hm = this.moves[i], hr = hm.def.holdReach; if (!hr || hm.done) continue;
      var hw2 = hm.w * (hm.fadeOut > 0 ? Math.max(0, 1 - (hm.fadeT || 0) / hm.fadeOut) : 1) * M.smooth(Math.min(1, hm.t / 0.18));
      for (var hi = 0; hi < hr.length; hi++) {
        var s2 = hr[hi].limb.slice(-1), hs2 = this.height / 1.8;
        _rlA.set(hr[hi].p[0], hr[hi].p[1] * hs2, hr[hi].p[2] * hs2).applyMatrix4(this.root.matrixWorld);
        b['upperarm_' + s2].getWorldPosition(_lhP); _lhP.add(_lhD.set(s2 === 'r' ? -0.35 : 0.35, -1, 0.1).applyQuaternion(rq));
        ikPole(b['upperarm_' + s2], b['lowerarm_' + s2], b['hand_' + s2], _rlA, _lhP, hw2);
      }
    }
    // strikes: pull the striking limb onto its contact point through the hit window
    for (i = 0; i < this.moves.length; i++) {
      var mv = this.moves[i], rc = mv.def.reach; if (!rc || mv.done) continue;
      var tt = mv.t, rw = tt < rc.t[1] ? M.smooth(M.clamp((tt - rc.t[0]) / (rc.t[1] - rc.t[0]), 0, 1)) : 1 - M.smooth(M.clamp((tt - rc.t[1]) / (rc.t[2] - rc.t[1]), 0, 1));
      rw *= mv.w; if (rw < 0.01) continue;
      var sd = rc.limb.slice(-1), flip = mv.side < 0; if (flip) sd = sd === 'r' ? 'l' : 'r';
      var hs = this.height / 1.8;
      _rlA.set(rc.p[0] * (flip ? -1 : 1), rc.p[1] * hs, rc.p[2] * hs).applyMatrix4(this.root.matrixWorld);
      if (this.strikeAt && rc.limb !== 'leg_r' || this.strikeAt && mv.name === 'kick') {
        // a victim in reach: go for the point on them (kept within arm's length of the authored contact point)
        _rlB.copy(this.strikeAt); if (mv.name === 'kick') _rlB.y -= 0.45 * hs; if (mv.name === 'stab') _rlB.y -= 0.25 * hs;
        if (_rlB.distanceTo(_rlA) < 0.55) _rlA.copy(_rlB);
      }
      if (rc.limb.charAt(0) === 'a') {
        b['upperarm_' + sd].getWorldPosition(_lhP); _lhP.add(_lhD.set(sd === 'r' ? -0.5 : 0.5, -0.8, -0.2).applyQuaternion(rq));
        ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], b['hand_' + sd], _rlA, _lhP, rw);
      } else {
        b['thigh_' + sd].getWorldPosition(_lhP); _lhP.add(_lhD.set(0, 0.6, 1).applyQuaternion(rq));
        ikPole(b['thigh_' + sd], b['calf_' + sd], b['foot_' + sd], _rlA, _lhP, rw);
      }
    }
    this.moves = this.moves.filter(function (m) { return !m.done; });
    this.model.position.y = rootLift;
    var spinning = false;
    for (i = 0; i < this.moves.length; i++) if (this.moves[i].def.spinRoot) spinning = true;
    if (rootPitch && !spinning) {
      // swimming: tipped about a point at hip height
      var pv = 0.55;
      this.model.position.y += pv - pv * Math.cos(rootPitch) ; this.model.position.z = Math.sin(rootPitch) * pv * 0.4;
      this.model.rotation.x = rootPitch;
    } else if (rootPitch) {
      // Spin about the middle of the body (between the hips and the chest), then lift the body so no part of it goes
      // below the ground. The roll used to turn about a point by the feet with the wrong forward shift, so with its
      // crouch it sank under the floor and the player vanished for half of every roll.
      this.root.updateMatrixWorld(true);
      b.pelvis.getWorldPosition(_rlA); b.spine_03.getWorldPosition(_rlB);
      this.root.worldToLocal(_rlA); this.root.worldToLocal(_rlB);
      _rlC.addVectors(_rlA, _rlB).multiplyScalar(0.5); _rlC.y += rootLift;          // the pivot, in the root's space
      _q.setFromAxisAngle(_lhD.set(1, 0, 0), rootPitch);
      this.model.quaternion.copy(_q);
      this.model.position.set(0, rootLift, 0).sub(_rlC).applyQuaternion(_q).add(_rlC);
      this.model.updateMatrixWorld(true);
      var gy = this.root.position.y, low = Infinity;
      for (var gi = 0; gi < ROLL_CLEAR.length; gi++) {
        var gb = b[ROLL_CLEAR[gi][0]]; if (!gb) continue;
        gb.getWorldPosition(_rlA); low = Math.min(low, _rlA.y - ROLL_CLEAR[gi][1] - gy);
      }
      if (low < 0) this.model.position.y -= low;
    }
    if (rootLift || rootPitch) this.model.updateMatrixWorld(true);
    // flinch
    if (this._fl > 0) {
      this._fl = Math.max(0, this._fl - dt * 5);
      var k = Math.sin(this._fl * Math.PI) * 0.35, fl = this._flinch;
      if (b.spine_02) { rotWorld(b.spine_02, _q.setFromAxisAngle(ax.x, -fl.z * k)); rotWorld(b.spine_02, _q.setFromAxisAngle(ax.z, fl.x * k)); }
      if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(ax.x, -fl.z * k * 0.8));
    }
    // aim offset
    var kk = 1 - Math.exp(-dt * 16);
    this.aimP += (this.aimPT - this.aimP) * kk; this.aimY += (this.aimYT - this.aimY) * kk;
    var aw = this.aimW * (1 - F * 0.85);
    if (aw > 0.01 && (Math.abs(this.aimP) > 1e-3 || Math.abs(this.aimY) > 1e-3)) {
      var AY = [['spine_01', 0.18], ['spine_02', 0.22], ['spine_03', 0.3], ['neck_01', 0.12], ['Head', 0.18]];
      var AP2 = [['spine_01', 0.15], ['spine_02', 0.2], ['spine_03', 0.35], ['neck_01', 0.12], ['Head', 0.18]];
      for (i = 0; i < AY.length; i++) { var bb = b[AY[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(ax.y, this.aimY * AY[i][1] * aw)); }
      var l2 = ax.x.clone().applyAxisAngle(ax.y, this.aimY * 0.7 * aw);
      for (i = 0; i < AP2.length; i++) { bb = b[AP2[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(l2, -this.aimP * AP2[i][1] * aw)); }
    }
    // the held weapon: grip at the right hand, pointing along the aim (lowered when carried); melee weapons and
    // throwables follow the forearm so swings carry them round
    this._pathStrike(ax);
    if (this.held) this._placeWeapon(dt);
    // Low ready. The library's long-gun hold carries the gun straight out in front at arm's length, level, like a
    // tray. Carried, a rifle lies across the body: the grip hand in front of the lower chest, the stock under the right
    // arm, the muzzle down and across to the left, bobbing with a run. The fore-grip ends up in front of the left hip,
    // within the left arm's reach, so the left hand (its IK below) holds it: lower down, with the grip at the right
    // hip, the fore-grip was 0.7 m from the left shoulder on a 0.57 m arm and the hand hung open beside the gun.
    var lrT = 0;
    if (this.held && !this.held.userData.oneHand && this.held.parent === b.weapon_r && b.upperarm_r) {
      for (var ui = 0; ui < this.upper.length; ui++) { var ue = this.upper[ui]; if (ue.name === 'holdRifle') lrT = Math.max(lrT, ue.w); else if (ue.once) lrT *= 1 - ue.w; }
      lrT *= (1 - F) * (1 - 0.6 * (this._mv || 0)) * (1 - this._sW);
    }
    if (lrT > 0.01) {
      var lh = this.height / 1.8, gu = Math.abs(this._gu || 0), rn = M.clamp((st.speed - 2) / 2, 0, 1);
      b.upperarm_r.getWorldPosition(_lhP);
      _rlA.copy(_lhP).add(_lhD.set(0.035 * lh, -(0.22 + 0.03 * rn * gu) * lh, 0.25 * lh).applyQuaternion(rq));
      _lhP.add(_lhD.set(-0.4, -0.5, -0.45).applyQuaternion(rq));
      ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _rlA, _lhP, lrT);
      this.held.updateMatrixWorld(true);
      _wf.set(0.75, -0.55 - 0.06 * rn, 0.35).normalize().applyQuaternion(rq);
      _wr.crossVectors(_wf, ax.y).normalize(); _wu.crossVectors(_wr, _wf).normalize();
      _wq.setFromRotationMatrix(_wm.makeBasis(_wr.negate(), _wu, _wf));
      _wq.multiply(this.held.getWorldQuaternion(_pq).invert());
      if (lrT < 1) _wq.slerp(_qI, 1 - lrT);
      rotWorld(b.hand_r, _wq); this.held.updateMatrixWorld(true);
    }
    // Shouldered. The library's aim holds both arms straight out, which suits a pistol; with a long gun it leaves the
    // rifle floating at arm's length above the head. Aimed, the grip hand comes back in front of the right shoulder
    // so the stock sits in the shoulder, the elbow drops, and the barrel lies on the aim line at eye height; every
    // shot knocks it back a few centimetres.
    var shT = 0;
    if (this.held && !this.held.userData.oneHand && this.held.parent === b.weapon_r && b.upperarm_r && !/prone/i.test(this._upperName || '')) {
      shT = (this._wAim || 0) * (1 - F) * (1 - 0.6 * (this._mv || 0)) * (1 - lrT) * (1 - this._sW);
      if (this.isPlayer && RP.Cam && RP.Cam.fp) shT = 0;   // first person looks down the library's arms-out aim: shouldered, the grip hand would fill the view
    }
    if (shT > 0.01) {
      var sh = this.height / 1.8, kick = 0;
      for (var ki = 0; ki < this.upper.length; ki++) { var ke = this.upper[ki]; if (ke.once && /^fire/.test(ke.name)) kick = Math.max(kick, ke.w * Math.max(0, 1 - ke.action.time / 0.11)); }
      var syaw = this.root.rotation.y + this.aimY, spit = this.weaponPitch != null ? this.weaponPitch : this.aimP;
      _wf.set(Math.sin(syaw) * Math.cos(spit), Math.sin(spit), Math.cos(syaw) * Math.cos(spit));
      _wr.crossVectors(_wf, ax.y).normalize(); _wu.crossVectors(_wr, _wf).normalize();   // _wr: the shooter's right
      // lean into the gun (the library pose stands back from it), then bring the head up behind the sights
      var sl = SHOULDER.lean * shT / 3;
      rotWorld(b.spine_01, _q.setFromAxisAngle(_wr, -sl)); rotWorld(b.spine_02, _q.setFromAxisAngle(_wr, -sl)); rotWorld(b.spine_03, _q.setFromAxisAngle(_wr, -sl));
      if (this._headFwd && b.Head && b.neck_01) {
        b.Head.getWorldQuaternion(_rq); _hv.copy(this._headFwd).applyQuaternion(_rq);
        _wq.setFromUnitVectors(_hv, _lhD.copy(_wf).addScaledVector(_wu, -0.1).addScaledVector(_wr, 0.08).normalize());
        _wq.slerp(_qI, 1 - 0.4 * shT);
        rotWorld(b.neck_01, _wq); rotWorld(b.Head, _wq);
      }
      b.upperarm_r.getWorldPosition(_lhP);
      _rlA.copy(_lhP).addScaledVector(_wf, (SHOULDER.f - 0.035 * kick) * sh).addScaledVector(_wu, (SHOULDER.u + 0.012 * kick) * sh).addScaledVector(_wr, SHOULDER.r * sh);
      _lhP.addScaledVector(_wr, 0.3).addScaledVector(ax.y, -0.5).addScaledVector(_wf, -0.1);
      ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _rlA, _lhP, shT);
      this.held.updateMatrixWorld(true);
      _wq.setFromRotationMatrix(_wm.makeBasis(_lhD.copy(_wr).negate(), _wu, _wf));
      _wq.multiply(this.held.getWorldQuaternion(_pq).invert());
      if (shT < 1) _wq.slerp(_qI, 1 - shT);
      rotWorld(b.hand_r, _wq); this.held.updateMatrixWorld(true);
    }
    // left hand onto the weapon's fore-grip (long guns whenever they are held up; pistols two-handed when aimed)
    var held = this.held, want = 0, up = this._upperName || '';
    if (held && !held.userData.oneHandMelee) {
      var aimingPose = /aim|fire|Cover|crouchAim/i.test(up) || /aim|fire/i.test(this.fullName || '');
      if (!held.userData.oneHand) want = /hold|aim|fire|Cover|crouchAim/i.test(up) || aimingPose ? 1 : 0;
      else want = aimingPose ? 1 : 0;
      if (this.lhWant != null) want = this.lhWant;
      if (this.moves.length) want *= 0.25;
    }
    this.lhW = this._snap ? want : M.approach(this.lhW, want, 7, dt);
    // reloading: the gun tips up and rolls a little in the right hand, and the left hand works the magazine by IK:
    // to the magazine well, down to the belt with the old one (it drops), back up with a fresh one, home to the grip
    var ru = this.reloadU == null ? -1 : this.reloadU, mag = held && held.userData.mag;
    if (mag && (ru < 0 || !held)) { if (mag.userData.out) { mag.position.set(0, 0, 0); mag.visible = true; mag.userData.out = false; } }
    if (ru >= 0 && held && !held.userData.oneHandMelee && b.upperarm_l) {
      var bell = Math.sin(Math.min(1, ru / 0.9) * Math.PI);
      rotWorld(b.hand_r, _q.setFromAxisAngle(_lhD.set(0, 0, 1).applyQuaternion(held.getWorldQuaternion(_wq)), -0.45 * bell));
      rotWorld(b.lowerarm_r, _q.setFromAxisAngle(ax.x, -0.3 * bell));
      held.updateMatrixWorld(true);
      // points: the well (on the gun), the belt (on the body), home (fore-grip or pistol support)
      var well = _rlA, belt = _rlB, home = _rlC, pist = held.userData.oneHand;
      if (mag) { if (!mag.userData.c) { mag.userData.c = new T.Box3().setFromObject(mag).getCenter(new T.Vector3()); held.worldToLocal(mag.userData.c); mag.userData.c.y -= 0.03; } well.copy(mag.userData.c); }
      else well.set(0, pist ? 0.03 : 0.02, pist ? 0.02 : 0.1);
      well.applyMatrix4(held.matrixWorld);
      belt.set(0.2, this.height * 0.56, 0.1).applyMatrix4(this.root.matrixWorld);
      if (held.userData.gripL) held.userData.gripL.getWorldPosition(home); else home.set(0.034, -0.045, -0.01).applyMatrix4(held.matrixWorld);
      var tp2 = _lhT, s1 = M.smooth(M.clamp(ru / 0.2, 0, 1)), s2 = M.smooth(M.clamp((ru - 0.22) / 0.2, 0, 1)), s3 = M.smooth(M.clamp((ru - 0.44) / 0.18, 0, 1)), s4 = M.smooth(M.clamp((ru - 0.7) / 0.25, 0, 1));
      tp2.copy(home).lerp(well, s1).lerp(belt, s2 * (1 - s3)).lerp(home, s4);
      b.upperarm_l.getWorldPosition(_lhP); _lhP.add(_lhD.set(0.45, -0.9, -0.15).applyQuaternion(this.root.quaternion));
      ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, tp2, _lhP, 1);
      this.lhW = 1;
      if (mag) {
        var inHand = ru > 0.2 && ru < 0.62;
        if (inHand) {
          if (!mag.userData.out) { mag.userData.out = true; if (RP.Items && RP.Items.debris && this.lodLevel === 0) RP.Items.debris(mag, well); }
          mag.visible = ru > 0.42;      // the fresh magazine appears at the belt
          if (mag.visible) { _rlA.copy(tp2); held.worldToLocal(_rlA); mag.position.copy(_rlA).sub(mag.userData.c); }
        } else if (mag.userData.out) { mag.userData.out = false; mag.visible = true; mag.position.set(0, 0, 0); }
      }
    } else
    if (this.lhW > 0.02 && held && b.upperarm_l) {
      held.updateMatrixWorld(true);
      var tp = _lhT, fore = held.userData.gripL;
      // long guns: the wrist sits below, left of and a little behind the fore-grip point (which is on the gun's
      // axis), so the palm cups the handguard from underneath instead of the wrist being on the barrel line
      if (fore) tp.copy(fore.position).add(_lhD.set(0.068, -0.058, -0.035)).applyMatrix4(held.matrixWorld);
      else tp.set(0.06, -0.02, -0.055).applyMatrix4(held.matrixWorld);   // pistols: the support palm on the grip's left side
      // elbow pole: down and out to the left of the character, a little behind the hand
      var rq2 = this.root.quaternion;
      b.upperarm_l.getWorldPosition(_lhP);
      _lhP.add(_lhD.set(0.45, -0.9, -0.15).applyQuaternion(rq2));
      ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, tp, _lhP, this.lhW);
      foreHand(b, held, this.lhW, !fore);
    }
    this._grip(dt);
    this._feet(dt, F);
  };
  // Hands: the clips are unarmed motion capture, so a hand holding a gun was left half open round nothing. The right
  // hand closes on the grip whenever something is held (trigger finger laid along the guard; a fist round a bat or a
  // knife), and the left hand closes on the fore-grip as its IK pulls it on. Each joint is set from its rest pose,
  // curled about its own bend axis (found once per body: the bone-local axis that folds the fingertip toward the
  // palm, or the thumb toward the middle knuckle), and blended over the clip by the grip's weight.
  var FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'];
  var GRIP_GUN = { index: [0.3, 0.4, 0.25], middle: [1.05, 1.2, 0.8], ring: [1.1, 1.2, 0.8], pinky: [1.15, 1.15, 0.8], thumb: [0.3, 0.45, 0.35] };
  var GRIP_FIST = { index: [1.0, 1.2, 0.8], middle: [1.05, 1.2, 0.8], ring: [1.1, 1.2, 0.8], pinky: [1.15, 1.15, 0.8], thumb: [0.35, 0.55, 0.45] };
  var GRIP_FORE = { index: [0.75, 0.9, 0.6], middle: [0.9, 1.0, 0.7], ring: [0.95, 1.0, 0.7], pinky: [1.0, 1.0, 0.7], thumb: [0.3, 0.5, 0.35] };
  var HANDS = {}, _hq = new T.Quaternion(), _hv2 = new T.Vector3(), _hw2 = new T.Vector3();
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
      // joint's axes carries its tip furthest toward the palm. (Picking the axis that brought the tip nearest the
      // wrist, as the thumb still does, was a toss-up for the fingers: the wrist lies on a finger's own line, so a
      // sideways swing shortens that distance as much as a curl, and fingers bent sideways or backwards, the hands
      // open on the gun.)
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
            bn.quaternion.copy(q0).multiply(_hq.setFromAxisAngle(axis, 0.9)); bn.updateMatrixWorld(true);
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
      _hq.setFromAxisAngle(e.axis, pose[e.f][e.j]).premultiply(e.rest);
      bn.quaternion.slerp(_hq, w);
    }
  }
  AP._grip = function (dt) {
    var held = this.held, melee = held && held.userData.oneHandMelee;
    var wr = held && !this.dead ? 1 : 0, wl = held && !melee && !this.dead ? (this.lhW || 0) : 0;
    this._gripR = this._snap ? wr : M.approach(this._gripR || 0, wr, 8, dt);
    this._gripL = this._snap ? wl : M.approach(this._gripL || 0, wl, 8, dt);
    // bare hands close into fists in the boxing guard and through a punch (they were thrown open-handed)
    var wf = 0;
    if (!held && !this.dead) for (var i = 0; i < this.moves.length; i++) { var mn = this.moves[i].name; if (mn === 'guard' || (PATHS[mn] && !PATHS[mn].keys[0].d)) wf = 1; }
    this._fistW = this._snap ? wf : M.approach(this._fistW || 0, wf, 10, dt);
    if (this.lodLevel || (this._gripR < 0.01 && this._gripL < 0.01 && this._fistW < 0.01) || !TEMPLATES[this.kind]) return;
    var rig = handRig(this.kind);
    if (this._gripR > 0.01) curl(this.bones, rig.r, melee ? GRIP_FIST : GRIP_GUN, this._gripR);
    if (this._gripL > 0.01) curl(this.bones, rig.l, GRIP_FORE, this._gripL);
    if (this._fistW > 0.01) { curl(this.bones, rig.r, GRIP_FIST, this._fistW); curl(this.bones, rig.l, GRIP_FIST, this._fistW); }
    if (melee && this._twoW > 0.01) curl(this.bones, rig.l, GRIP_FIST, this._twoW);   // both hands on a bat's handle
  };
  // Feet on the real ground: each foot is dropped or raised to the surface under it (stairs, kerbs, slopes), the hips
  // come down so the lower foot can reach, and each leg is re-solved with the knee kept pointing forward. Only for
  // people near the camera who are standing or moving on the ground (not rolling, vaulting, falling or ragdolled).
  var _fp = new T.Vector3(), _ft = new T.Vector3(), _fk = new T.Vector3(), _fg = {};
  AP._feet = function (dt, F) {
    var b = this.bones;
    if (!RP.W || !b.foot_l || this.noFootIK || this.lodLevel > 0 || F > 0.4 || this.airborne) { this._pelOff = 0; this._fd = null; return; }
    for (var i = 0; i < this.moves.length; i++) if (this.moves[i].def.spinRoot || this.moves[i].name === 'climb' || this.moves[i].name === 'mantle') return;
    var fd = this._fd || (this._fd = { l: 0, r: 0 }), ry = this.root.position.y, sides = ['l', 'r'], k = this._snap ? 1 : Math.min(1, dt * 16);
    for (i = 0; i < 2; i++) {
      var s = sides[i]; b['foot_' + s].getWorldPosition(_fp);
      var g = RP.W.ground(_fp.x, _fp.z, ry + 0.55, 0.05, _fg).y;
      var d = M.clamp(g - ry, -0.5, 0.5);
      if (_fp.y - ry > 0.25) d *= 0.4;                 // a foot swinging high through the air mostly keeps its arc
      fd[s] += (d - fd[s]) * k;
    }
    // the hips come down at most 26 cm: on ground falling away faster than a leg can follow (a bank, a cliff edge) a
    // deeper drop folded the legs into a kneel; that foot is left a little short of the ground instead
    var po = Math.max(-0.26, Math.min(fd.l, fd.r, 0));
    this._pelOff = po;
    if (Math.abs(fd.l) < 0.004 && Math.abs(fd.r) < 0.004) return;
    this.model.position.y += po; this.model.updateMatrixWorld(true);
    for (i = 0; i < 2; i++) {
      s = sides[i]; var lift = Math.min(0.42, fd[s] - po); if (lift < 0.004) continue;
      var foot = b['foot_' + s]; foot.getWorldPosition(_ft); foot.getWorldQuaternion(_wq);
      _ft.y += lift;
      b['thigh_' + s].getWorldPosition(_fk); _fk.add(_lhD.set(0, -0.3, 1).applyQuaternion(this.root.quaternion));
      ikPole(b['thigh_' + s], b['calf_' + s], foot, _ft, _fk, 1);
      // keep the foot's own tilt
      foot.parent.getWorldQuaternion(_rq); foot.quaternion.copy(_rq.invert().multiply(_wq)); foot.updateMatrixWorld(true);
    }
  };
  var _rq = new T.Quaternion();
  var _lhT = new T.Vector3(), _lhP = new T.Vector3(), _lhD = new T.Vector3(), _rlA = new T.Vector3(), _rlB = new T.Vector3(), _rlC = new T.Vector3();
  // Two-bone IK with a pole: the elbow (knee) is placed in the plane through the root, the target and the pole point,
  // then the upper and lower bones are swung onto it (their twist is kept from the animation).
  var _ia = new T.Vector3(), _ib = new T.Vector3(), _ic = new T.Vector3(), _it = new T.Vector3(), _ie = new T.Vector3(), _iu = new T.Vector3(), _iv = new T.Vector3(), _iq = new T.Quaternion(), _iq0 = new T.Quaternion(), _iq1 = new T.Quaternion();
  // The support hand on a long gun's handguard (or a pistol's grip). The IK above only places the wrist; the hand kept whatever turn the
  // forearm gave it, so the palm stood open beside the barrel. Turned here so the fingers run under the handguard
  // and up its right side (the curl in _grip closes them round it), the index finger forward along the barrel and
  // the thumb along its left side. Hand frame: middle_01's offset is the fingers' direction, index_01 minus pinky_01
  // the across-the-palm one (read off the skeleton, so every body works).
  var _fhL = new T.Matrix4(), _fhW = new T.Matrix4(), _fq = new T.Quaternion(), _fx = new T.Vector3(), _fy = new T.Vector3(), _fz = new T.Vector3();
  function handBasis(f, ip, out) {
    _fy.copy(f).normalize(); _fz.copy(ip).addScaledVector(_fy, -ip.dot(_fy)).normalize(); _fx.crossVectors(_fy, _fz);
    return out.makeBasis(_fx, _fy, _fz);
  }
  function foreHand(b, held, w, pistol) {
    var h = b.hand_l, mid = b.middle_01_l, ix = b.index_01_l, pk = b.pinky_01_l;
    if (!h || !mid || !ix || !pk || mid.parent !== h || w < 0.01) return;
    handBasis(_hv.copy(mid.position), _wv.subVectors(ix.position, pk.position), _fhL);
    held.getWorldQuaternion(_fq);
    // gun frame: +X its left, +Y up, +Z along the barrel
    // a pistol: the palm flat on the left of the grip over the shooting hand's fingers, the fingers down and forward
    // round the front of it (index finger under the trigger guard), the thumb forward along the frame
    if (pistol) { _hv.set(-0.15, -0.6, 0.78).applyQuaternion(_fq); _wv.set(0, 0.8, 0.6).applyQuaternion(_fq); }
    else { _hv.set(-0.72, 0.42, 0.4).applyQuaternion(_fq); _wv.set(0, 0.2, 1).applyQuaternion(_fq); }
    handBasis(_hv, _wv, _fhW);
    _fq.setFromRotationMatrix(_fhW.multiply(_fhL.transpose()));   // wanted world turn of the hand
    _pq.copy(h.getWorldQuaternion(_wq)).invert(); _fq.multiply(_pq);
    if (w < 1) _fq.slerp(_qI, 1 - w);
    rotWorld(h, _fq);
  }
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
  // weapon_r's own frame (measured on the aim clips): X to the character's right, Y down, Z forward and raised by the
  // grip's rake. A gun model (X its left, Y up, Z barrel) sits in it turned half round its X axis and tipped back by
  // the rake: about 33 degrees for the long guns' clips, 21 for the pistol clips.
  var _pv = new T.Vector3(), _hv = new T.Vector3(), _wv = new T.Vector3(), _pq = new T.Quaternion();
  var _qI = new T.Quaternion(), _wq = new T.Quaternion(), _wm = new T.Matrix4(), _wf = new T.Vector3(), _wu = new T.Vector3(), _wr = new T.Vector3(), _wh = new T.Vector3(), _we = new T.Vector3();
  var _gq = {};
  function gripQuat(deg) {
    if (_gq[deg]) return _gq[deg];
    var a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
    var m = new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, -c, s), new T.Vector3(0, s, c));
    return (_gq[deg] = new T.Quaternion().setFromRotationMatrix(m));
  }
  AP._placeWeapon = function (dt) {
    var w = this.held, b = this.bones, rq = this.root.quaternion;
    if (b.weapon_r && !w.userData.oneHandMelee) {
      // guns ride the clips' weapon_r prop bone (barrel +Z, up +Y, origin at the right-hand grip), so the
      // authored hold, aim, fire and reload poses carry them exactly as they were made
      if (w.parent !== b.weapon_r) { b.weapon_r.add(w); w.position.set(0, 0, 0); w.quaternion.copy(gripQuat(w.userData.oneHand ? 21 : 33)); }
      w.updateMatrixWorld(true);
      // aimed: the wrist turns so the barrel lies exactly on the aim line (as in GTA, the gun points where the
      // crosshair is), up to 50 degrees; clips that hold the gun a little off-line are corrected this way
      this._wAim = this._snap ? (this.weaponAim || 0) : M.approach(this._wAim || 0, this.weaponAim || 0, 7, dt);
      if (this._wAim > 0.01) {
        var yaw = this.root.rotation.y + this.aimY, pitch = this.weaponPitch != null ? this.weaponPitch : this.aimP;
        _wf.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        w.getWorldQuaternion(_wq); _wu.set(0, 0, 1).applyQuaternion(_wq);
        var ang = _wu.angleTo(_wf);
        if (ang > 1e-3) {
          _wq.setFromUnitVectors(_wu, _wf);
          var k = Math.min(1, 0.87 / ang) * this._wAim;
          if (k < 1) _wq.slerp(_qI, 1 - k);
          rotWorld(b.hand_r, _wq);
          w.updateMatrixWorld(true);
        }
      }
      return;
    }
    b.hand_r.getWorldPosition(_wh);
    var wid = w.userData.id, thrown = wid === 'frag' || wid === 'sticky' || wid === 'smoke';
    if (w.userData.oneHand && (thrown || /^(knife|bat|crowbar|hammer|club|machete)$/.test(wid))) {
      // Carried, a melee weapon used to follow the forearm tipped up by a fixed amount; with the arm hanging that
      // left a bat sticking out level behind the back. It is held pointing ahead and down from the fist now (a knife
      // flatter), and a strike's path (_pathStrike) points it where each key says.
      b.lowerarm_r.getWorldPosition(_we);
      _wf.subVectors(_wh, _we).normalize();
      if (thrown) _wf.addScaledVector(_wu.set(0, 1, 0), 0.9);
      else _wf.multiplyScalar(wid === 'knife' ? 0.75 : 0.6).addScaledVector(_wu.set(0, 0, 1).applyQuaternion(rq), wid === 'knife' ? 0.5 : 0.55).addScaledVector(_wu.set(0, 1, 0), 0.1);
      _wf.normalize();
      if (this._sW > 0.01 && this._sDir) _wf.lerp(this._sDir, this._sW).normalize();
    } else {
      this._wAim = M.approach(this._wAim || 0, this.weaponAim || 0, 6, dt);
      var yaw = this.root.rotation.y + this.aimY * 0.6;
      var pitch = M.lerp(w.userData.oneHand ? -1.1 : -0.55, (this.weaponPitch || 0), this._wAim);
      _wf.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      if (!w.userData.oneHand) _wf.x += Math.cos(yaw) * 0.12 * (1 - this._wAim), _wf.z -= Math.sin(yaw) * 0.12 * (1 - this._wAim);   // carried across the body
      _wf.normalize();
    }
    // (pointing almost straight up or down, the weapon's up is taken from the body's forward)
    if (Math.abs(_wf.y) > 0.95) _wr.crossVectors(_wf, _wu.set(0, 0, 1).applyQuaternion(rq)).normalize();
    else _wr.crossVectors(_wf, _wu.set(0, 1, 0)).normalize();
    _wu.crossVectors(_wr, _wf).normalize();
    _wm.makeBasis(_wr.negate(), _wu, _wf);   // +X = weapon left, +Y up, +Z barrel
    _wq.setFromRotationMatrix(_wm);
    w.quaternion.copy(rq).invert().multiply(_wq);
    w.position.copy(this.root.worldToLocal(_wh.clone()));
    w.updateMatrixWorld(true);
  };
  // A strike along its path (PATHS above): the body turns into it, the hand is carried through the keys by IK, the
  // weapon pointed along them; for a gun on the weapon_r bone the wrist turns the barrel. Sets _sW (how much a path
  // is driving the arm now) and _sDir (the weapon's direction) for _placeWeapon, and _twoW for the left hand's grip.
  var _sp = new T.Vector3(), _sd = new T.Vector3(), _se = new T.Vector3(), _sh = new T.Vector3(), _sx = { r: [0, 0, 0], d: [0, 0, 0], e: [0, 0, 0] };
  function cr(p0, p1, p2, p3, u) { var u2 = u * u, u3 = u2 * u; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3); }
  function lin(a, c, u) { return a + (c - a) * u; }
  AP._pathStrike = function (ax) {
    this._sW = 0; this._twoW = 0;
    var b = this.bones; if (!b.upperarm_r || this.rag || this.dead) return;
    for (var i = 0; i < this.moves.length; i++) {
      var mv = this.moves[i], P = PATHS[mv.name]; if (!P || mv.done) continue;
      var K = P.keys, dur = mv.def.dur, t = Math.min(mv.t, dur), n = K.length, j = 0;
      while (j < n - 2 && t > K[j + 1].t) j++;
      var k0 = K[Math.max(0, j - 1)], k1 = K[j], k2 = K[j + 1], k3 = K[Math.min(n - 1, j + 2)];
      var u = M.clamp((t - k1.t) / Math.max(1e-4, k2.t - k1.t), 0, 1), us = M.smooth(u);
      var w = mv.w * M.smooth(Math.min(1, t / 0.07)) * (1 - M.smooth(M.clamp((t - (dur - 0.16)) / 0.16, 0, 1)));
      if (mv.fadeOut > 0) w *= Math.max(0, 1 - (mv.fadeT || 0) / mv.fadeOut);
      if (w < 0.01) continue;
      var flip = mv.side < 0, hand = (P.hand === 'l') !== flip ? 'l' : 'r', fx = flip ? -1 : 1, hs = this.height / 1.8;
      for (var c = 0; c < 3; c++) {
        _sx.r[c] = cr(k0.r[c], k1.r[c], k2.r[c], k3.r[c], u);
        var d0 = k0.d || k1.d, d1 = k1.d, d2 = k2.d || k1.d, d3 = k3.d || d2;
        _sx.d[c] = d1 ? cr((d0 || d1)[c], d1[c], (d2 || d1)[c], (d3 || d1)[c], u) : 0;
        var eD = P.hand === 'l' ? ELB_L : ELB_R, e1 = k1.e || eD, e2 = k2.e || eD;
        _sx.e[c] = lin(e1[c], e2[c], us);
      }
      var sy = cr(k0.sy || 0, k1.sy || 0, k2.sy || 0, k3.sy || 0, u) * fx, sp = cr(k0.sp || 0, k1.sp || 0, k2.sp || 0, k3.sp || 0, u);
      var hit = lin(k1.hit ? 1 : 0, k2.hit ? 1 : 0, us);
      // the body turns into the blow (shoulders over the hips) and bends into it
      if (Math.abs(sy) > 1e-3) { rotWorld(b.spine_01, _q.setFromAxisAngle(ax.y, sy * 0.3 * w)); rotWorld(b.spine_02, _q.setFromAxisAngle(ax.y, sy * 0.35 * w)); rotWorld(b.spine_03, _q.setFromAxisAngle(ax.y, sy * 0.35 * w)); }
      if (Math.abs(sp) > 1e-3) { rotWorld(b.spine_01, _q.setFromAxisAngle(ax.x, sp * 0.4 * w)); rotWorld(b.spine_02, _q.setFromAxisAngle(ax.x, sp * 0.6 * w)); }
      // the hand's point, pulled onto a victim in reach around the contact
      _sp.set(_sx.r[0] * fx * hs, _sx.r[1] * hs, _sx.r[2] * hs).applyMatrix4(this.root.matrixWorld);
      if (this.strikeAt && hit > 0.01) {
        _sh.copy(this.strikeAt); if (mv.name === 'stab') _sh.y -= 0.25 * hs;
        var dd = _sh.distanceTo(_sp); if (dd < 0.55) _sp.lerp(_sh, hit * M.clamp(1.4 - dd * 1.6, 0, 1));
      }
      var ua = b['upperarm_' + hand];
      ua.getWorldPosition(_se); _se.add(_sh.set(_sx.e[0] * fx, _sx.e[1], _sx.e[2]).applyQuaternion(this.root.quaternion));
      ikPole(ua, b['lowerarm_' + hand], b['hand_' + hand], _sp, _se, w);
      // the weapon's direction
      if (k1.d) {
        _sd.set(_sx.d[0] * fx, _sx.d[1], _sx.d[2]).normalize().applyQuaternion(this.root.quaternion);
        (this._sDir || (this._sDir = new T.Vector3())).copy(_sd); this._sW = Math.max(this._sW, w);
        var held = this.held;
        if (held && b.weapon_r && held.parent === b.weapon_r) {
          held.updateMatrixWorld(true); _wu.set(0, 0, 1).applyQuaternion(held.getWorldQuaternion(_wq));
          _wq.setFromUnitVectors(_wu, _sd); if (w < 1) _wq.slerp(_qI, 1 - w);
          rotWorld(b.hand_r, _wq); held.updateMatrixWorld(true);
        }
        // two hands on the handle: the left just below the right
        if (P.two && b.upperarm_l) {
          b.hand_r.getWorldPosition(_sh).addScaledVector(_sd, -0.1 * hs).addScaledVector(ax.y, -0.02);
          b.upperarm_l.getWorldPosition(_se); _se.add(_sp.set(0.5, -0.6, -0.3).applyQuaternion(this.root.quaternion));
          ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, _sh, _se, w);
          this._twoW = Math.max(this._twoW, w);
        }
      } else this._sW = Math.max(this._sW, w * 0.999);
    }
  };
  function mirror(n) { return n.replace(/_r$/, '_X').replace(/_l$/, '_r').replace(/_X$/, '_l'); }

  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  AP.dispose = function () { this.mixer.stopAllAction(); if (this.root.parent) this.root.parent.remove(this.root); };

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
