/*
 * Characters (RP.Chars): loads the rigged people and moves them with the motion library (RP.Anim, js/anim.js).
 *
 * Assets (assets/; licences in CREDITS.md): twelve people made from Microsoft Rocketbox avatars by tools/chars (the
 * agent, five guards, six guests), one GLB each, all on one 67-joint skeleton, and the motion library made by
 * tools/anims (anim.json + anim.bin). BODIES says who there is, KINDS which bodies a kind of person may have.
 *
 * Actor (1 unit = 1 m, feet at the origin, facing +Z, +X is the character's left):
 *   a.root                           Group to place in the world (position = feet, rotation.y = yaw)
 *   a.drive(st)                      the locomotion input, once per frame:
 *       st.speed (m/s along the ground), st.dir (move direction relative to facing, rad, +left),
 *       st.strafe (0..1: facing the aim while moving any way vs. turning to the way of travel), st.ready (0..1: weapon or
 *       fists up, so the knees bend), st.stealth (0..1: crouched), st.sprint (0..1), st.turnRate (rad/s), st.accel
 *       (m/s^2 forward, for lean)
 *   a.setIdle(name|null, fade)       what someone does standing or squatting still: null (their own way of standing),
 *                                    'chat' (talk, listen, phone: see CHAT), 'cower', 'hide' (down behind low cover) ...
 *   a.setUpper(name|null, fade)      what the hands do with the weapon: holdRifle (low ready), sprintRifle (port arms),
 *                                    aimIdle / crouchAim (shouldered), aimPistol, holdPistol (both hands, low), null
 *   a.playUpper(name, {speed})       fire / firePistol / fireCrouch (recoil), boltCycle, pump, throw
 *   a.reloadU                        how far a reload has got (0..1; -1: none). What the hands and the gun do meanwhile is LOAD
 *   a.empty                          no round left in the gun (a pistol's slide stays back, a launcher shows no rocket)
 *   a.playFull(name, {speed, fade, hold, loop}) a whole-body clip (get-ups, hit, stagger, takedown, sitIdle ...)
 *   a.move(name, {speed, side, w, stack}) a move on top of everything (punches, kicks, melee swings, roll, dodge, jump,
 *                                    land, climb, get-up, draw, holster, pick-up, swim ...): see MOVES; C.MOVES[name]
 *                                    .dur and .hit (the hit window, s) are what the combat code times blows by
 *   a.strikeAt                       while a blow is on its way: the point (world) the hand or foot should land on
 *   a.setAim(pitch, yaw)             aim offset over the spine, neck and head (rad; yaw +left)
 *   a.hold(weaponObject|null)        a weapon in the right hand (barrel +Z, up +Y, origin at the grip; userData.gripL
 *                                    is where the left hand holds a long gun)
 *   a.flinch(dirX, dirZ, k)          a quick hit reaction (world direction the hit came FROM)
 *   a.die({...})                     falls: the clip that suits the way he was hit and moving, bent to the room there is
 *   a.update(dt)                     advance (once per rendered frame, after drive)
 *   a.bone(name), a.head(), a.chest(), a.pelvis(): world positions for aiming, hit boxes and sight lines
 *
 * How a pose is made each frame (layered the way shipped third-person games do it):
 *   1 Legs and hips. Three sets of loops (GAIT): at ease, weapon up (knees bent, body quiet) and crouched; women at ease
 *     have a walk and a run of their own. In a set, forward, back and the two sidesteps, slow to fast. Every loop starts
 *     on its left foot's strike and all share one phase, which moves by the ground covered over the blended stride, so
 *     the feet keep pace with the ground; what speed is left over makes the steps longer or shorter (stride warping).
 *     A gait is kept to about 1.3 times its own speed and the next takes over by 0.8 of its own, as people do: nobody
 *     moves half a walk and half a run. Between directions the hips turn toward the way of travel (orientation warping)
 *     and the chest is turned back to the aim; too fast for a sidestep, the body runs with its hips turned instead.
 *   2 Standing still: an idle, now and then a small habit out of it (HABITS), and for guests one of several ways of
 *     waiting, talking or using a phone.
 *   3 Whole-body clips over that (get-ups, hits, the takedown, sitting), then the upper body: a reference pose for what
 *     the hands are doing (a rifle aimed, a pistol aimed, fists up), and moves. A move's clip is time-warped so that its
 *     own moment of contact comes when the combat code lands the blow, and the hand or foot is pulled onto the victim.
 *   4 The hips' turn, the chest held on the aim, lean into turns and with acceleration, a flinch, the aim offset over
 *     the spine, neck and head.
 *   5 Feet (_legs): the stride stretched or shortened; on the move a planted foot stays exactly where it came down until
 *     it lifts; standing, both stay put and turning on the spot takes steps; each foot raised or lowered to stairs and
 *     slopes with the hips coming down.
 *   6 Hands (_hands): the weapon is placed by rules for what is being done with it (shouldered on the aim line, low
 *     ready, port arms at a sprint, a pistol out in both hands, reloading, drawn from or put back in its holster); the
 *     right arm reaches it by IK and the wrist turns to it (part of the turn going into the forearm, so the wrist does not
 *     twist like a sweet wrapper), the left hand takes the handguard, and the fingers close round the grip.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, A = RP.Anim, D = Math.PI / 180;
  var C = RP.Chars = { info: { loaded: false, errors: [], bytes: 0 }, lod: [12, 30] };
  var ASSETS = 'assets/', VERSION = '4', ANIM_VERSION = '2';
  var TEMPLATES = {};

  // ------------------------------------------------------------------ who is who
  // A body is one GLB made by tools/chars: the whole person on one texture atlas (one draw call), the hair cards, and
  // two far versions that share the full one's vertices. A kind of person is one or more bodies, so two sentries side
  // by side are often two different men; the guests' clothes also take one of a few tints (`tints`: a body's own).
  var BODIES = {
    agent: {}, sentry: {}, sentry2: {}, enforcer: {}, marksman: {}, elite: { shades: 1 },
    civm1: { civ: true }, civm2: { civ: true }, civm3: { civ: true }, civf1: { civ: true, fem: true }, civf2: { civ: true, fem: true }, civf3: { civ: true, fem: true },
    // the villa's party (late: fetched once the menu is up, C.loadLate)
    partym1: { civ: true, late: true, tints: [null] }, partym2: { civ: true, late: true, tints: [null] }, waiter: { civ: true, late: true, tints: [null] },
    partyf1: { civ: true, fem: true, late: true, tints: ['#8a1424', '#0f5c49', '#23356e', '#d8b27a', '#2a2a30', '#b8a9c4'] }, partyf2: { civ: true, fem: true, late: true, tints: [null, '#b9c4d2', '#d08a7c', '#5f6468'] }
  };
  var KINDS = {
    agent: ['agent'], sentry: ['sentry', 'sentry2'], enforcer: ['enforcer'], elite: ['elite'], marksman: ['marksman'],
    guest: ['civm1', 'civf1', 'civm2', 'civf2', 'civm3', 'civf3'],
    party: ['partym1', 'partyf1', 'partym2', 'partyf1', 'partyf2'], waiter: ['waiter']
  };
  var TINTS = [null, '#c9d6e8', '#ead9c4', '#b9b4ae', '#d8c0bd'];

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
  C.load = function (onProgress) {
    if (C._p) return C._p;
    var files = Object.keys(BODIES).filter(function (n) { return !BODIES[n].late; }), seen = {}, totals = { anim: 8.4e5 }; files.forEach(function (n) { totals[n] = 2.5e5; });
    function prog(n, a, b) { seen[n] = a; if (b) totals[n] = b; var x = 0, y = 0; for (var k in totals) { x += Math.min(seen[k] || 0, totals[k]); y += totals[k]; } if (onProgress) onProgress(Math.min(0.99, x / y)); }
    C._p = (window.MeshoptDecoder ? Promise.resolve() : addScript(ASSETS + 'lib/meshopt_decoder.js')).then(function () { return window.MeshoptDecoder && MeshoptDecoder.ready; })
      .then(function () {
        return Promise.all(files.map(function (n) { return loadGLB(n, prog).then(function (g) { return template(n, g); }); })
          .concat([A.load(ASSETS, ANIM_VERSION, function (a, b) { prog('anim', a, b); })]));
      }).then(function () {
        setupLib();
        C.info.loaded = true; for (var k in seen) C.info.bytes += seen[k];
        return C;
      }).catch(function (e) { C.info.errors.push(String(e && e.message || e)); throw e; });
    return C._p;
  };

  // the bodies only one mission needs; until they are here (or if they never come) their kinds are played by the guests
  C.loadLate = function () {
    return C._late || (C._late = C.load().then(function () {
      return Object.keys(BODIES).filter(function (n) { return BODIES[n].late; }).reduce(function (p, n) { return p.then(function () { return loadGLB(n, function () {}).then(function (g) { return template(n, g); }); }); }, Promise.resolve());
    }).catch(function () {}));
  };

  // The lips are drawn shut but the mesh is open between them, a slot straight through the head: from below or beside
  // him a thread of the sky behind showed in his mouth. This sews its two edges together (the points are there already;
  // only triangles are added, facing both ways) on each level of detail, once per body.
  function closeLips(g) {
    var P = g.attributes.position, I = g.index, n = I.count, top = 0, i, j, id = {}, at = {}, open = {}, k; for (i = 0; i < P.count; i++) top = Math.max(top, P.getY(i));
    function key(v) { return id[v] || (at[id[v] = P.getX(v) + ',' + P.getY(v) + ',' + P.getZ(v)] = v, id[v]); }
    for (i = 0; i < n; i += 3) for (j = 0; j < 3; j++) {   // edges with a triangle on one side only, about where a mouth is
      var a = I.getX(i + j), b = I.getX(i + (j + 1) % 3); if (P.getY(a) < top * 0.86 || P.getY(a) > top * 0.92 || Math.abs(P.getX(a)) > 0.04 || Math.abs(P.getX(b)) > 0.04) continue;
      a = key(a); b = key(b); if (a === b) continue; k = a < b ? a + '|' + b : b + '|' + a; open[k] = (open[k] || 0) + 1;
    }
    var next = {}, seen = {}; for (k in open) if (open[k] === 1) { var e = k.split('|'); (next[e[0]] = next[e[0]] || []).push(e[1]); (next[e[1]] = next[e[1]] || []).push(e[0]); }
    function X(q) { return P.getX(at[q]); }
    // along the open edges from one corner to the other, taking each edge once (where the lips touch, the two ways cross)
    function way(from, to) { var L = [from], c = from; while (c !== to && L.length < 60) { var N = next[c]; if (!N.length) return null; N.sort(function (a, b) { return X(b) - X(a); }); var d = N.shift(); next[d].splice(next[d].indexOf(c), 1); L.push(c = d); } return c === to ? L : null; }
    for (var s in next) {
      if (seen[s]) continue; var part = [s], lo = s, hi = s, y0 = 9, y1 = 0; seen[s] = 1;
      for (i = 0; i < part.length; i++) { var c = part[i], y = P.getY(at[c]); if (X(c) < X(lo)) lo = c; if (X(c) > X(hi)) hi = c; y0 = Math.min(y0, y); y1 = Math.max(y1, y); next[c].forEach(function (q) { if (!seen[q]) { seen[q] = 1; part.push(q); } }); }
      if (X(lo) > -0.012 || X(hi) < 0.012 || y1 - y0 > 0.012) continue;   // (not a mouth: that lies across the middle of the face, and flat)
      var U = way(lo, hi), L = U && way(lo, hi), out = [], u = 0, l = 0; if (!L) continue;
      while (u < U.length - 1 || l < L.length - 1) {   // the two edges joined like a zip
        var up = l === L.length - 1 || u < U.length - 1 && X(U[u + 1]) < X(L[l + 1]), p = at[U[u]], q = at[L[l]], w = at[up ? U[++u] : L[++l]]; if (p !== q && w !== p && w !== q) out.push(p, q, w, q, p, w);
      }
      var arr = new (P.count > 65535 ? Uint32Array : Uint16Array)(n + out.length); for (i = 0; i < n; i++) arr[i] = I.getX(i); arr.set(out, n); g.setIndex(new T.BufferAttribute(arr, 1)); return;
    }
  }

  // the library was baked on a skeleton whose hips stand 0.896 m up; every body scales its hip motion by its own
  var REF_PELVIS = 0.8961;
  function template(name, g) {
    var root = g.scene, u = root.userData, low = RP.R.q && !RP.R.q.shadow, jobs = [], done = [];
    root.traverse(function (o) {
      if (o.name === 'Armature') { u.h = o.userData.h; u.eyes = o.userData.eyes; }
      if (o.isBone && o.name === 'pelvis') u.sc = o.position.z / REF_PELVIS;
      if (!o.isMesh) return;
      var hair = o.name === 'Hair', L = /^LOD(\d)/.exec(o.name);
      o.castShadow = !hair; o.receiveShadow = true; if (!hair) closeLips(o.geometry);
      o.userData.lods = hair ? [1, 1, 0] : L ? [0, +(L[1] === '1'), +(L[1] === '2')] : [1, 0, 0];
      // three.js culls a skinned mesh by a sphere of its own, measured once from the first pose it is drawn in: a roll
      // then showed a bald head. One sphere that holds any pose does for every mesh.
      o.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.5); o.boundingSphere = o.geometry.boundingSphere.clone();
      var m = o.material; if (done.indexOf(m) >= 0) return; done.push(m);
      if (low) { m.normalMap = null; if (jobs.indexOf(m.map) < 0) jobs.push(m.map); }
      m.map.anisotropy = low ? 2 : 6; if (m.normalMap) m.normalScale.set(1, 1);
      m.userData.near = name !== 'agent' && !low;
      if (hair) shadeHair(m); else shade(m);
    });
    TEMPLATES[name] = root;
    return Promise.all(jobs.map(halve));
  }

  // How a person is shaded. The mesh carries what each part is made of (`_mat`: skin, gloss, eyeball, cloth that takes a
  // tint). Skin gets a little sheen and a warm edge where the light falls off, so a face does not look like painted
  // plastic; cloth a soft sheen in the sky's colour where it turns away from the eye, so a black suit keeps its shape
  // (lapels, sleeves, the line of the back) instead of being one dark cut-out; shoes, belts and visors their shine.
  // (near: whoever comes between the camera and the player dissolves instead of filling the screen; on Low they are hidden, AI.frame)
  var NEAR = [1.0, 2.4];
  // OWN: nothing nearer than this to skin, cloth or hair casts a worked-out shadow on it (Low, shades.js): it would be the body's own rods
  var OWN = '#define OWN 0.16\n';
  function shade(m) {
    var near = m.userData.near ? RP.NEAR_FADE_GLSL(NEAR[0], NEAR[1]) : ''; m.metalness = 0; m.roughness = 1; if (!m.userData.tint) m.userData.tint = { value: new T.Color(1, 1, 1) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = RP.R.rimU; sh.uniforms.uTint = m.userData.tint;
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = OWN + 'uniform vec3 uRim; uniform vec3 uTint; varying vec4 vMat;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', near + '\n#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), uTint, vMat.w) * (1.0 - 0.13 * vMat.x);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(0.95, 0.35, vMat.y * (1.0 - vMat.x)), 0.58, vMat.x); roughnessFactor = mix(roughnessFactor, 0.1, vMat.z);')
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), cloth = (1.0 - vMat.x) * (1.0 - vMat.z);',
          '  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 0.95, 0.9), (1.0 - nv) * 0.6 * vMat.x);',
          '  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.03, 0.98, 0.97), vMat.x);',
          '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
          // (it fades out again at the very edge: at full strength there it drew a one-pixel pale outline round an arm
          // in front of the chest)
          '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * cloth * 0.55; }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(0.25, 1.0, max(max(vMat.x, vMat.z), vMat.y));');
    };
    m.customProgramCacheKey = function () { return near ? 'rp-person-near' : 'rp-person'; };
  }
  // Hair is a few layers of cut-out cards. They are lit as one round head of hair: the mesh carries normals pointing out
  // of the skull, which must not flip on a card seen from behind. And they cast no shadow, because at a shadow map's
  // resolution each card drew a hard black patch on the next one and on the forehead (the head under them still does).
  function shadeHair(m) {
    var near = m.userData.near ? RP.NEAR_FADE_GLSL(NEAR[0], NEAR[1]) : ''; m.alphaTest = 0.36; m.roughness = 0.7; m.envMapIntensity = 0.3; m.alphaToCoverage = !!(RP.R.q && RP.R.q.msaa);
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = OWN + sh.fragmentShader.replace('#include <map_fragment>', near + '\n#include <map_fragment>').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35; material.specularF90 = 0.12;');   // (a flat card's glancing sheen is what turned dark hair grey)
    };
    m.customProgramCacheKey = function () { return near ? 'rp-hair-near' : 'rp-hair'; };
  }
  // the same body with its clothes in another colour (one material per body and tint, shared by everyone wearing it)
  var TINTED = {};
  function tinted(name, m, hex) {
    var k = name + hex; if (TINTED[k]) return TINTED[k];
    var c = m.clone(); c.userData = { tint: { value: RP.col(hex) }, near: m.userData.near }; shade(c); return (TINTED[k] = c);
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
  // where this speed is along a list of clips: 1.4 = the second one, with 0.4 of the third
  function gaitAt(names, s) {
    for (var i = names.length - 1; i > 0; i--) {
      var a = A.clips[names[i - 1]], b = A.clips[names[i]], lo = a.speed * 1.3, hi = b.speed * 0.8;
      if (hi < lo + 0.25) { var mid = (lo + hi) / 2; lo = mid - 0.12; hi = mid + 0.12; }
      if (s >= hi) return i;
      if (s > lo) return i - 1 + M.smooth((s - lo) / (hi - lo));
    }
    return 0;
  }
  function gaitClips(names, x, out) { var i = Math.floor(x + 1e-6), u = x - i; if (u < 1e-3 || i + 1 >= names.length) { out.push(A.clips[names[Math.min(i, names.length - 1)]], 1); return; } out.push(A.clips[names[i]], 1 - u, A.clips[names[i + 1]], u); }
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
  // A blow asked for with `wind` (s) is drawn back first and held (COCK), so that it can be seen coming; its own time runs
  // from -wind to 0 meanwhile. cock: where in the clip it waits, if not at c0. at: when in the clip the fist is in front of
  // him, where the clip's own mark (the hand furthest from the hips) is not: a swung blow is furthest out when it has gone by.
  var MOVES = {
    jab: { dur: 0.42, hit: [0.1, 0.18], clip: 'jab', c0: 0.03, c1: 0.7, mask: 'strike', hand: 'l', fist: true, hips: 0.5, in: 0.05 },
    cross: { dur: 0.5, hit: [0.14, 0.24], clip: 'cross', c0: 0.12, c1: 0.9, at: 0.26, mask: 'strike', hand: 'r', fist: true, hips: 0.5, in: 0.05 },
    hook: { dur: 0.6, hit: [0.2, 0.3], clip: 'hook', c0: 0.04, c1: 0.8, at: 0.18, body: true, mask: 'strike', hand: 'l', fist: true, hips: 0.4 },
    uppercut: { dur: 0.62, hit: [0.22, 0.32], clip: 'uppercut', c0: 0.06, c1: 0.75, at: 0.39, mask: 'strike', hand: 'r', fist: true, hips: 0.4 },
    kick: { dur: 0.72, hit: [0.26, 0.38], clip: 'kick', c0: 0.12, c1: 1.05, cock: 0.3, mask: 'full', foot: 'r', in: 0.06 },
    runPunch: { dur: 0.55, hit: [0.14, 0.26], push: 1.2, clip: 'hookR', c0: 0, c1: 0.85, mask: 'upper', hand: 'r', fist: true },
    stomp: { dur: 0.7, hit: [0.3, 0.4], proc: 'stomp' },
    gunWhip: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, at: 0.32, mask: 'strike', hand: 'r', hips: 0.3 },
    gunButt: { dur: 0.6, hit: [0.2, 0.3], clip: 'slash', c0: 0.1, c1: 0.8, mask: 'strike', hips: 0.3, butt: true, keepWeapon: true, in: 0.1, out: 0.2 },   // gunWhip with a long gun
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
    hardLand: { dur: 0.75, clip: 'hardLand', c1: 1.15, mask: 'full', keepWeapon: true, fit: true, in: 0.08 },
    climb: { dur: 0.95, clip: 'climb', mask: 'full', in: 0.08 },
    mantle: { dur: 0.6, clip: 'climb', mask: 'full', in: 0.06 },
    vaultLean: { dur: 1 },
    getUp: { dur: 1.1, proc: 'getUp', in: 0, out: 0.3 },
    drawChest: { dur: 0.45, reach: 'chest', draw: true }, holsterChest: { dur: 0.4, reach: 'chest' },
    drawBack: { dur: 0.55, reach: 'back', draw: true }, holsterBack: { dur: 0.45, reach: 'back' },
    draw: { dur: 0.42, reach: 'hip', draw: true }, holster: { dur: 0.38, reach: 'hip' },
    pickup: { dur: 1.1, clip: 'pickup', c0: 0.15, c1: 1.95, mask: 'pickup', in: 0.12, out: 0.2 },
    dropW: { dur: 0.45, reach: 'drop', bell: true },
    guard: { dur: 1, hold: true, pose: 'guard', fist: true, in: 0.15 },
    stumble: { dur: 0.9, clip: 'stumble', c1: 1.2, mask: 'upper', keepWeapon: true },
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
  // a rifle's bolt worked by the right hand, and a shotgun's pump by the left (s)
  var BOLT_DUR = 0.9, PUMP_DUR = 0.42;
  function ramp(u, a, b) { return M.smooth(M.clamp((u - a) / (b - a), 0, 1)); }
  // the get-ups: play speed and the part used (the face-down one ends still bent over)
  var GETUP = { getUpF: { speed: 2.0, end: 2.3 }, getUpB: { speed: 1.25, end: 1.53 } };
  // whole-body clips asked for by another name
  var FULL_ALIAS = {
    sitIdle: function () { return 'drive'; },
    hit: function () { return Math.random() < 0.5 ? 'hitChest' : 'hitHead'; }
  };
  // upper: the upper-body layers (aiming, strikes) still play over it; keep: the hands stay on the gun; wMax: how much
  // of it shows; seat: hips at the height a car seat puts them
  var FULL_META = { sitIdle: { upper: true, keep: true, seat: true }, hit: { keep: true, wMax: 0.8 } };

  // ------------------------------------------------------------------ the actor
  // Who comes next is dealt like cards: everyone in the list has their turn before anyone comes round again. (Picked
  // freely, three women in the same purple top stood side by side.)
  var DEALT = {};
  function deal(key, list) {
    var d = DEALT[key], was = d && d.was;
    if (!d || !d.length) {
      d = DEALT[key] = list.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
      if (d[d.length - 1] === was) d.unshift(d.pop());
    }
    return (d.was = d.pop());
  }
  function Actor(kind, opts) {
    opts = opts || {};
    var list = KINDS[kind] || [kind]; if (!TEMPLATES[list[0]]) { list = KINDS.guest; kind = 'guest'; }
    var name = opts.body || deal(kind, list); if (!TEMPLATES[name]) name = list[0]; var def = BODIES[name], tpl = TEMPLATES[name];
    this.kind = kind; this.body = name; this.def = def;
    this.root = new T.Group();
    var model = this.model = T.SkeletonUtils.clone(tpl);
    this.root.add(model);
    var bones = this.bones = {}, meshes = this.meshes = [], tn = def.tints || TINTS, tint = def.civ ? opts.tint || deal('tint ' + name, tn) : null;
    model.traverse(function (o) {
      if (o.isBone) bones[o.name] = o;
      if (!o.isMesh) return;
      if (tint && o.name !== 'Hair') o.material = tinted(name, o.material, tint);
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
    this.phase = Math.random(); this._idleN = def.civ ? IDLES[sex][Math.floor(Math.random() * 3)] : 'idle'; this._idleT = Math.random() * 15; this._still = 0; this._habitN = 0;
    this._ov = null; this._ovs = []; this._setW = [1, 0, 0];
    this._cw = 0; this._sw = 0; this._rw = 0; this._spw = 0; this._mW = 0; this._sec = 'F'; this._secW = { F: 1, L: 0, R: 0, B: 0 }; this._warp = 0; this._k = 1; this._rate = 1; this._fast = false; this._gl = [];
    this._lean = 0; this._pitchLean = 0; this._breath = Math.random() * 6;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.fulls = []; this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._upperName = null; this._upFade = 0.2;
    this._mode = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, pRdy: 0, reload: 0, blind: 0, hand: 1 };
    this._we = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, pRdy: 0, reload: 0, blind: 0, hand: 1, reach: 0, butt: 0 };
    this._flinch = new T.Vector3(); this._fl = 0; this._kickT = 9; this._kickK = 1; this._kick = 0; this._bolt = -1; this._boltSp = 1;
    this.visibleFlag = true; this.rag = null;
    // which way the face looks in the head bone's own frame, from the rest pose (looking along the body's forward)
    if (this.bones.Head) {
      this.root.updateMatrixWorld(true);
      var hq0 = this.bones.Head.getWorldQuaternion(new T.Quaternion()), rq0 = this.root.getWorldQuaternion(new T.Quaternion());
      this._headUp = new T.Vector3(0, 1, 0).applyQuaternion(rq0).applyQuaternion(hq0.invert()).normalize();
      this._headFwd = new T.Vector3(0, 0, 1).applyQuaternion(rq0).applyQuaternion(hq0).normalize();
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
    if (name === 'pump') { this._pump = 0; this._pumpSp = sp; return PUMP_DUR / sp; }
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
  // How this person stands while nothing else moves them: a clip by name ('hide' behind low cover, 'cower', or 'chat'
  // for something to say, hear or read), or null for their own idle. Walking off simply walks.
  AP.setIdle = function (name, fade) {
    if (this._idleAsk === name) return; this._idleAsk = name;
    var n = name === 'chat' ? CHAT[this.sex][Math.floor(Math.random() * CHAT[this.sex].length)] : name;
    this._ovs.forEach(function (o) { o.to = 0; });
    // (cowering: right down on the heels, knees together, and the captured arms over the head on top of that)
    var up = n === 'cower' && A.clips.hide ? A.clips.cower : null, c = up ? A.clips.hide : A.clips[n];
    if (n && c) this._ovs.push({ c: c, up: up, t: name === 'chat' || up ? Math.random() * c.dur : 0, w: fade === 0 ? 1 : 0, to: 1, rate: 1 / Math.max(0.05, fade || 0.35) });
  };
  AP.move = function (name, o) {
    if (name === 'gunWhip' && this.held && !this.held.userData.oneHand && !this.held.userData.oneHandMelee) name = 'gunButt';
    var def = MOVES[name]; if (!def) return null;
    o = o || {};
    // (what it takes over from fades out under it, a tenth of a second: dropped outright, an arm half way through a blow was back at
    // his side on the next frame)
    if (!o.stack) this.moves = this.moves.filter(function (m) { if (m.hold && m.name !== name) return true; if (m.env < 0.05) return false; if (!m.fadeOut || m.fadeOut - m.fadeT > 0.1) { m.w *= m.fadeOut ? Math.max(0, 1 - m.fadeT / m.fadeOut) : 1; m.fadeOut = 0.1; m.fadeT = 0; } return true; });
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0, fadeT: 0, dur: def.dur, env: 0, laps: 0 };
    if (o.wind && def.hit) { m.wind = o.wind; m.t = -o.wind; }
    if (def.clip) {
      var sd = Math.sin(this.st.dir || 0), left = def.clipL && (Math.abs(sd) > 0.2 ? sd > 0 : Math.random() < 0.5);
      m.c = A.clips[left ? def.clipL : def.clip]; if (!m.c) return null;
    }
    if (name === 'getUp') { var gu = GETUP[this._getUp] ? this._getUp : 'getUpB'; m.c = A.clips[gu]; m.g = GETUP[gu]; m.dur = m.g.end / m.g.speed; this._getUp = null; }
    if (def.draw && this._we.reach < 0.3) m.cold = true;   // (the hand was not there already, putting something else away: it goes over the shoulder first)
    this.moves.push(m);
    return m;
  };
  AP.endMove = function (name) { this.moves.forEach(function (m) { if (!name || (name.test ? name.test(m.name) : m.name === name)) { if (!m.fadeOut) m.fadeOut = 0.15; } }); };
  AP.moveOf = function (name) { for (var i = this.moves.length - 1; i >= 0; i--) if (this.moves[i].name === name) return this.moves[i]; return null; };
  AP.setAim = function (p, y) { this.aimPT = p; this.aimYT = y; };
  AP.flinch = function (fx, fz, k) {
    // hit FROM direction (world): bend away from it
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    var lx = fx * c - fz * s, lz = fx * s + fz * c;
    this._flinch.set(lx, 0, lz).normalize().multiplyScalar(Math.min(1, k)); this._fl = 1;
  };
  // the ragdoll takes over: drop every layer
  AP.resetAnim = function () { this.fulls = []; this.moves = []; this._upperName = undefined; this._blendFrom = null; this._lk = null; this._bolt = -1; this._ovs = []; this._idleAsk = null; };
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
    var clip = _gf.y > 0 ? 'getUpB' : 'getUpF', lie = A.clips[clip].lie;
    var yaw = Math.atan2(_gc.x, _gc.z) - lie[0], c = Math.cos(yaw), s = Math.sin(yaw), x = lie[1] * this.sc, z = lie[2] * this.sc;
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
    if (this.held !== obj) { this._lu = null; this._open = 0; this._pump = this._bolt = -1; }
    this.held = obj;
    if (obj) {
      if (obj.userData.far && RP.GunModels) RP.GunModels.setFar(obj, this.lodLevel || 0);
      var id = obj.userData.id, d = RP.Weapons && RP.Weapons.DEFS[id];
      obj.userData.oneHandMelee = !!(d && (d.melee || d.cat === 'throw'));
      this.root.add(obj);
    }
  };
  // a long gun slung down the back: butt behind the right hip, muzzle by the left shoulder. It is placed
  // every frame in the torso's own frame (up: pelvis to chest; across: shoulder to shoulder; out: behind the back),
  // so it lies on the back in any pose (a crouch, a lean, a fall), whatever the clips do to the spine bones.
  // (spine_03 sits mid-back, about 0.68 of the height; the shoulder joints give the across direction)
  // make: a function that gives the gun as it is worn, its finish and add-ons on (else a plain one)
  AP.setBack = function (id, make) {
    if (this._backId === id) return;
    this._backId = id;
    if (this._back) { this._back.parent && this._back.parent.remove(this._back); this._back = null; }
    if (!id || !this.bones.spine_03 || !this.bones.upperarm_l) return;
    var m = make ? make(id) : RP.Weapons.model(id); if (!m) return;
    var bx = _span.setFromObject(m); this._backMid = (bx.min.z + bx.max.z) / 2; this._backHalf = (bx.max.z - bx.min.z) / 2;   // how far it reaches behind and in front of its grip
    this.root.add(m); this._back = m;
    this._placeBack();
    if (m.userData.far && RP.GunModels) RP.GunModels.setFar(m, backLod(this));
  };
  function backLod(a) { return Math.max(a.lodLevel || 0, RP.R && RP.R.qname === 'low' ? 1 : 0); }   // (nobody sees much of it there)
  var _span = new T.Box3();
  var _bu = new T.Vector3(), _bl = new T.Vector3(), _bf = new T.Vector3(), _bp = new T.Vector3(), _bz = new T.Vector3(), _by = new T.Vector3(), _bx = new T.Vector3(), _bm = new T.Matrix4();
  AP._placeBack = function () {
    var b = this.bones, g = this._back;
    this.root.updateMatrixWorld(true);
    b.pelvis.getWorldPosition(_bu); b.spine_03.getWorldPosition(_bp); _bu.subVectors(_bp, _bu).normalize();      // up the back
    b.upperarm_l.getWorldPosition(_bl); b.upperarm_r.getWorldPosition(_bf); _bl.sub(_bf);                       // across, to the left
    _bf.crossVectors(_bl, _bu).normalize(); _bl.crossVectors(_bu, _bf).normalize();                              // forward; square
    // barrel up and to the left; the gun's top faces out from the back
    _bz.copy(_bl).multiplyScalar(0.45).addScaledVector(_bu, 0.89).addScaledVector(_bf, 0.07).normalize();
    _by.copy(_bf).negate(); _bx.crossVectors(_by, _bz).normalize(); _by.crossVectors(_bz, _bx);
    // The middle of the gun lies on the spine, a hand's breadth off the back, and only as high as brings the muzzle to
    // the top of the shoulder: any higher and, with the camera over that shoulder, the barrel stood next to the crosshair.
    var h = this.height || 1.8, up = M.clamp(0.185 * h - 0.89 * this._backHalf, -0.095 * h, -0.01 * h);
    _bp.addScaledVector(_bu, up).addScaledVector(_bz, -this._backMid).addScaledVector(_bf, -0.075 * h);
    _bm.makeBasis(_bx, _by, _bz).setPosition(_bp).premultiply(_m.copy(this.root.matrixWorld).invert());
    _bm.decompose(g.position, g.quaternion, _bx); g.updateMatrixWorld(true);
  };
  AP.setVisible = function (v) { this.root.visible = v; this.visibleFlag = v; };

  // ------------------------------------------------------------------ per frame
  // Only so many people at once are drawn in full (q.full; 0: any number): those nearest to the camera, in front of it. The rest
  // of a crowd close by gets the next level. _cut: how far off the last of them stood in the picture before
  var _near = [], _nearF = -1, _cut = 1e9;
  function nearer(a, b) { return a - b; }
  function inFull(a, d, front) {
    var n = RP.R.q ? RP.R.q.full : 0; if (!n || a.hero) return true;
    if (RP.R.frame !== _nearF) { _nearF = RP.R.frame; _near.sort(nearer); _cut = _near.length > n ? (_near[n - 1] + _near[n]) / 2 : 1e9; _near.length = 0; }
    if (front && _near.length < 64) _near.push(d);
    return d < _cut + (a.lodLevel ? -0.2 : 0.2);   // (two people equally far off don't take turns)
  }
  AP.update = function (dt) {
    if (this.rag) { var rg = this.rag; if (!(rg.frozen && rg.posed)) { rg.pose(this); rg.posed = rg.frozen; } return; }
    // ---- LOD by camera distance
    var cam = RP.R && RP.R.camera;
    if (cam) {
      var d = cam.position.distanceTo(this.root.position), L = RP.R.q ? RP.R.q.lod : C.lod;
      var e = cam.matrixWorld.elements, rp = this.root.position, behind = (rp.x - e[12]) * e[8] + (rp.y - e[13]) * e[9] + (rp.z - e[14]) * e[10];
      var lvl = this.isPlayer || (d < L[0] && inFull(this, d, behind < 0.5 && this.root.visible)) ? 0 : d < L[1] ? 1 : 2;
      if (lvl !== this.lodLevel) {
        this.lodLevel = lvl;
        this.meshes.forEach(function (m) { m.visible = !!m.userData.lods[lvl]; });
        if (this.held && this.held.userData.far) RP.GunModels.setFar(this.held, lvl);
        if (this._back && this._back.userData.far) RP.GunModels.setFar(this._back, backLod(this));
      }
      // a body that has come to rest keeps its last pose
      if (this.dead && this.dead.rest) return;
      // people further off are posed every other frame, those behind the camera every fourth
      var back = d > 10 && behind > 0.3 * d;
      this._turn = (this._turn || 0) + 1;
      if (!this.isPlayer && !(this._fresh > 0) && this._turn % (back ? 4 : d > 45 ? 2 : 1)) { this._acc = (this._acc || 0) + dt; return; }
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
    if (this.held && this._getW > 0.01) this._gunDown(this._getW);
    if (this.dead) this._deadFit(dt);
    if (this._back && this.lodLevel < 2) this._placeBack();
    if (fresh) this._snap = false;
  };

  // ---- 1: times and weights
  function envOf(m) {
    var d = m.def, tin = m.wind ? 0.16 : d.in != null ? d.in : 0.08, tout = d.out != null ? d.out : 0.15, e = m.w;
    if (tin > 0) e *= M.smooth((m.t + (m.wind || 0) + m.laps * m.dur) / tin);
    if (!m.hold && tout > 0) e *= 1 - M.smooth((m.t - (m.dur - tout)) / tout);
    if (m.fadeOut > 0) e *= Math.max(0, 1 - m.fadeT / m.fadeOut);
    return e;
  }
  // when a strike connects (move time): a frame after its hit window opens, which is when the game deals the blow
  function contactT(d) { return d.hit[0] + 0.02; }
  function hitAt(m) { return m.def.at != null ? m.def.at : m.c.hit; }
  C.contactT = contactT;
  // the clip time of a move at move time t: the clip's own contact lands on the contact
  function clipTime(m) {
    var d = m.def, t = Math.min(m.t, m.dur), c0 = d.c0 || 0, c1 = d.c1 != null ? Math.min(d.c1, m.c.dur) : m.c.dur;
    if (m.wind) { if (d.cock != null) c0 = d.cock; if (t < 0) return c0 * M.smooth((t + m.wind) / (m.wind * 0.7)); }
    if (d.hit && m.c.hit != null) {
      var hm = contactT(d), at = hitAt(m);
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
    var MF = 0, MW = 0, reachW = 0, reach = null, guardW = 0, fist = 0, strikeW = 0, buttW = 0; this._getW = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def;
      m.t = m.t < 0 ? Math.min(0, m.t + dt) : m.t + dt * m.speed;
      if (m.fadeOut > 0) { m.fadeT += dt; if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (d.loop && m.t >= m.dur) { m.t %= m.dur; m.laps++; }
      if (m.t >= m.dur && !m.hold) { m.done = true; continue; }
      if (d.proc === 'getUp' && m.t > m.dur * 0.6 && (st.speed || 0) > 0.6 && !m.fadeOut) m.fadeOut = 0.25;
      m.env = envOf(m); if (d.proc === 'getUp') this._getW = Math.max(this._getW, m.env);
      if (d.mask === 'full' || d.proc === 'getUp' || d.proc === 'swim' || (d.proc === 'jump')) { MF = Math.max(MF, m.env); if (!d.keepWeapon) MW = Math.max(MW, m.env); }
      if (d.mask === 'pickup' || (d.hand === 'r' && (d.mask === 'upper' || d.mask === 'strike')) || m.name === '_throw') MW = Math.max(MW, m.env);
      if (d.reach) {
        var u = Math.min(1, m.t / m.dur), rw = d.draw ? (1 - M.smooth(u / 0.85)) * (m.cold ? M.smooth(u / 0.25) : 1) : d.bell ? M.smooth(u / 0.35) * (1 - M.smooth((u - 0.7) / 0.3)) : M.smooth(u / 0.7);
        rw *= m.w * (m.fadeOut > 0 ? Math.max(0, 1 - m.fadeT / m.fadeOut) : 1);
        if (rw > reachW) { reachW = rw; reach = d.reach; }
      }
      if (d.pose === 'guard') guardW = Math.max(guardW, m.env);
      if (d.fist) fist = Math.max(fist, m.env > 0.01 ? 1 : 0);
      if (d.clip && (d.mask === 'upper' || d.mask === 'strike')) strikeW = Math.max(strikeW, m.env);
      if (d.butt) buttW = Math.max(buttW, m.env);
    }
    this.moves = this.moves.filter(function (m) { return !m.done; });
    this._MF = MF; this._guardW = guardW; this._fist = fist; this._strikeW = strikeW; this._buttW = buttW;
    // ---- what the hands do with the weapon
    var held = this.held, gun = held && !held.userData.oneHandMelee, pistol = !!(gun && held.userData.oneHand), up = this._upperName || '', md = this._mode;
    this._pistol = pistol;
    var want = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, pRdy: 0, reload: 0, blind: 0, hand: 0 };
    var ru = this.reloadU == null ? -1 : this.reloadU;
    if (!gun || this.dead) want.hand = 1;
    else if (ru >= 0) want.reload = 1;
    else if (this.moveOf('blindFire')) want.blind = 1;
    else if (pistol) { if (/aim|fire|Cover/i.test(up)) want.pAim = 1; else if (up === 'readyPistol') want.pRdy = 1; else if (/^hold/.test(up)) want.pLow = 1; else want.hand = 1; }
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
    if (this._pump >= 0) { this._pump += dt * this._pumpSp; if (this._pump >= PUMP_DUR) this._pump = -1; }
    if (ru >= 0) this._lu = ru; else if (md.reload < 0.001) this._lu = null;                      // (where a reload was when it stopped: the hands come away from there)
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
    this._gn = (this._gn || 0) + 1; if (!this._gx) this._gx = {};
    var Ts = 0, Vs = 0, Ws = 0, Rm = 0;
    for (var g = 0; g < 3; g++) {
      var gw = set[g]; if (gw < 0.001) continue;
      for (i = 0; i < 4; i++) {
        k = SECS[i]; if (sw[k] < 0.001) continue;
        _gl2.length = 0;
        // from one clip to the next takes a moment however fast the speed changed: running into a wall used to swap a jog for a
        // walk between two frames, and the feet jumped half a metre
        var gx = this._gx[g * 4 + i] || (this._gx[g * 4 + i] = { x: 0, n: -9 }), gt = gaitAt(this._gait[g][k], s / sc);
        gx.x = snap || this._mW < 0.02 || gx.n !== this._gn - 1 ? gt : M.approach(gx.x, gt, 5.5, dt); gx.n = this._gn; gaitClips(this._gait[g][k], gx.x, _gl2);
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

  // the idle's stand-ins: fades, and the small habits of someone standing with nothing to do
  AP._idles = function (dt, s, snap) {
    var L = this._ovs, i, o, n = 0;
    for (i = 0; i < L.length; i++) {
      o = L[i]; o.t += dt; if (o.once && o.t > o.c.dur - 0.3) o.to = 0;
      o.w = snap ? o.to : M.approach(o.w, o.to, o.to ? o.rate : 3.5, dt); if (o.w > 0 || o.to > 0) L[n++] = o;
    }
    L.length = n;
    // (the free right hand of the player; a guard with his gun held low only looks about)
    var list = this.isPlayer ? (this.held ? HABITS.guard : HABITS.player) : this.def.civ ? null : HABITS.guard, at = this._upperName;
    if (!list || s > 0.05 || this._cw > 0.05 || this._rw > 0.05 || this._sw > 0.05 || this._F > 0 || this.moves.length || this.dead || (at && at !== 'holdRifle' && at !== 'readyPistol')) {
      this._still = 0; for (i = 0; i < L.length; i++) if (L[i].once) L[i].to = 0;
      return;
    }
    if (this.reloadU >= 0) { this._still = 0; return; }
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
      for (i = 0; i < ov.length; i++) {
        A.sample(ov[i].c, ov[i].t, T1); if (ov[i].up) mixUpper(T1, A.sample(ov[i].up, ov[i].t, T2), 1);
        A.add(P, T1, (1 - mW) * ov[i].w / Math.max(1, ot));
      }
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
        if (d.hips && m.c.hit != null) this._hipYaw += (A.heading(m.c, ct) - A.heading(m.c, hitAt(m))) * d.hips * w * (1 - still);
      } else if (d.proc === 'getUp') {
        A.sample(m.c, Math.min(m.t * m.g.speed, m.g.end), T1); A.mix(P, T1, w);
      } else if (d.proc === 'jump') {
        // the capture runs from the last foot leaving the ground to the first one back on it: played by how far along its
        // arc the body is (airU: 0 leaving the ground, 0.5 at the top, 1 back down), so it always fits the jump
        if (!m.fadeOut || m.au == null) m.au = M.clamp(this.airU == null ? m.t / 0.7 : this.airU, 0, 1);   // (a jump that is over stays at its end while it fades, whatever the next one is doing)
        A.sample(m.c, m.au * m.c.dur, T1); A.mix(P, T1, w);
      } else if (d.proc === 'swim') {
        var pt = M.clamp(m.pitch || 0, 0, 1);
        A.sample(A.clips.swimIdle, m.t * 2.5, T1); A.sample(A.clips.swim, m.t, T2); A.mix(T1, T2, pt);
        A.mix(P, T1, w); this._swimW = w; this._swimP = pt;
      }
    }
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
  // slerp picks the shorter way round every time it is asked: with a limb lying nearly half a turn from where the clip has it, that
  // way changes while the clip plays, and the arm was on the other side of the body from one frame to the next. Here the way
  // round chosen on the first frame is kept to the end.
  function oneWay(q, from, u, set, k) {
    var s = set._way || Object.defineProperty(set, '_way', { value: {} })._way, l = s[k], d = q.dot(from);
    if (!l) { l = s[k] = q.clone(); if (d < 0) l.set(-l.x, -l.y, -l.z, -l.w); }
    else { d = q.dot(l) < 0 ? -1 : 1; l.set(q.x * d, q.y * d, q.z * d, q.w * d); }
    var c = M.clamp(l.dot(from), -1, 1), a = Math.acos(c), n = Math.sin(a), wa = 1 - u, wb = u; if (n > 1e-3) { wa = Math.sin(wa * a) / n; wb = Math.sin(u * a) / n; } else if (c < 0) { wa = 1; wb = 0; }
    q.set(l.x * wa + from.x * wb, l.y * wa + from.y * wb, l.z * wa + from.z * wb, l.w * wa + from.w * wb).normalize();
  }
  AP._ragBlend = function (dt) {
    this._blendT -= dt; var bu = M.smooth(Math.max(0, this._blendT / this._blendMax)), b = this.bones;
    for (var k in this._blendFrom) { var bb = b[k]; if (bb && k !== 'pelvis') oneWay(bb.quaternion, this._blendFrom[k], bu, this._blendFrom, k); }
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
    var rq = this.root.quaternion, lod = this.lodLevel, F = this._F, Fb = this._Fb, MF = this._MF, mW = this._mW, we = this._we, i, bb;
    AXL.set(1, 0, 0).applyQuaternion(rq); AXF.set(0, 0, 1).applyQuaternion(rq);
    var free = (1 - Fb) * (1 - MF), aimNow = Math.min(1, we.shoulder + we.pAim), gd = this._guardW * (1 - this._stand);
    // in the water the head stays just clear of the surface while the body lies down into a stroke (the legs trailing lower
    // than the shoulders) or hangs upright under it. As in a real breaststroke it comes up, chin clear, while the arms sweep
    // in under the chest, and sinks to about the eyes as they reach forward. (It was held 19 cm under: the top of his hair was
    // level with the sea, and whoever swam forward could not be seen at all.)
    if (this._swimW > 0.01 && this.waterY != null && b.Head) {
      if (this._swimP > 0.01) rotWorld(b.pelvis, _q.setFromAxisAngle(AXL, -0.24 * this._swimP * this._swimW));
      var ahead = 0; b.Head.getWorldPosition(_hv);
      if (this._swimP > 0.01) { b.hand_l.getWorldPosition(_wv); ahead = _wv.sub(_hv).dot(AXF); b.hand_r.getWorldPosition(_wv); ahead = M.smooth(M.clamp(((ahead + _wv.sub(_hv).dot(AXF)) / 2 / this.hs - 0.1) / 0.4, 0, 1)); }
      var up = this.waterY + (0.05 + (0.02 - 0.11 * ahead) * this._swimP) * this.hs - _hv.y;
      this._swimUp = this._swimUp == null || this._snap ? up : M.damp(this._swimUp, up, 9, dt);
      b.pelvis.getWorldPosition(_hv); _hv.y += this._swimUp * this._swimW; b.pelvis.parent.worldToLocal(_hv); b.pelvis.position.copy(_hv); b.pelvis.updateMatrixWorld(true);
    } else this._swimUp = null;
    // the hips turned toward the way of travel (and into a strike)
    var psi = this._warp * mW * free + (this._hipYaw || 0);
    if (Math.abs(psi) > 1e-3 && lod < 2) rotWorld(b.pelvis, _q.setFromAxisAngle(UP, psi));
    // the chest held on the aim while the hips and legs go their own way: turned a little away from it, the left
    // shoulder leading, swung through it with a rifle's butt
    var cs = Math.min(1, Math.max(aimNow, gd, 0.5 * (we.low + we.pLow) + 0.8 * we.reload, this._sw * mW, we.butt)) * free * (1 - this._strikeW);
    if (cs > 0.01 && lod < 2) {
      b.upperarm_l.getWorldPosition(_hv); b.upperarm_r.getWorldPosition(_wv); _hv.sub(_wv);
      var cy = Math.atan2(-_hv.z, _hv.x), blade = (-24 * we.shoulder - 24 * we.pAim - 10 * we.low - 20 * we.reload) * D + this._buttTurn() * we.butt;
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
    // lean into turns and with the pace; breathing when still
    if (lod < 2) {
      if (Math.abs(this._lean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXF, this._lean * 0.6 * free));
      if (Math.abs(this._pitchLean) > 0.002) rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, this._pitchLean * free));
      var br = Math.sin(this._breath * 1.6) * 0.012 * (1 - mW) * free * Math.max(aimNow, this._cw);   // (the standing idles breathe on their own)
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
      var sy = M.clamp(this.aimY, -1.6, 1.6);   // (as far round as a back goes; at the wheel the arm points further: player.js)
      for (i = 0; i < AY.length; i++) { bb = b[AY[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(UP, sy * AY[i][1] * aw)); }
      _wv.copy(AXL).applyAxisAngle(UP, sy * 0.7 * aw);
      for (i = 0; i < APW.length; i++) { bb = b[APW[i][0]]; if (bb) rotWorld(bb, _q.setFromAxisAngle(_wv, -this.aimP * APW[i][1] * aw)); }
    }
    // the eyes on the aim: with a weapon up or the fists up the face turns to where the weapon points, wherever the chest
    // is turned; behind a rifle the neck comes forward and the cheek down onto the stock. At ease the clips' own looking
    // about is left alone.
    var hw = free * Math.max(aimNow, gd, we.blind) * (1 - this._strikeW * 0.5);
    if (lod < 2 && b.Head && this._headFwd && hw > 0.01) {
      if (we.shoulder > 0.01) { rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.36 * we.shoulder)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXF, 0.18 * we.shoulder)); }
      var ya = this.root.rotation.y + M.clamp(this.aimY, -2.05, 2.05), wp = this.aimP - 0.04;   // (further round than that a neck doesn't go)
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _wv.set(Math.sin(ya) * Math.cos(wp), Math.sin(wp), Math.cos(ya) * Math.cos(wp));
      _q.setFromUnitVectors(_hv, _wv); var ang = 2 * Math.acos(M.clamp(Math.abs(_q.w), 0, 1)), lk = hw * (ang > 1.1 ? 1.1 / ang : 1);
      _rq.identity().slerp(_q, lk * 0.35); rotWorld(b.neck_01, _rq);
      b.Head.getWorldQuaternion(_pq); _hv.copy(this._headFwd).applyQuaternion(_pq); _q.setFromUnitVectors(_hv, _wv); _rq.identity().slerp(_q, lk); rotWorld(b.Head, _rq);
      // held level, whatever the chest is doing; behind a rifle tipped a little onto the stock
      if (lod === 0) {
        b.Head.getWorldQuaternion(_pq); _hv.copy(this._headUp).applyQuaternion(_pq); _v2.crossVectors(_wv, UP).normalize(); _v.crossVectors(_v2, _wv);
        rotWorld(b.Head, _q.setFromAxisAngle(_wv, (0.15 * we.shoulder - Math.atan2(_hv.dot(_v2), _hv.dot(_v))) * lk));
      }
    }
    // loading: a look down at the hands, and up again as the gun comes back
    if (we.reload > 0.01 && lod < 2 && b.Head) {
      var lu = this._lu || 0, ld = we.reload * free * (1 - hw) * ramp(lu, 0, 0.14) * (1 - 0.55 * ramp(lu, 0.24, 0.34) * (1 - ramp(lu, 0.44, 0.54))) * (1 - ramp(lu, 0.68, 0.86));
      if (this.held && this.held.userData.load && this.held.userData.load.how === 'shell') ld = we.reload * free * 0.8;
      rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.2 * ld)); rotWorld(b.Head, _q.setFromAxisAngle(AXL, 0.24 * ld)); rotWorld(b.Head, _q.setFromAxisAngle(UP, 0.16 * ld));
    }
    // every shot rocks the shoulders back
    if (this._kick > 0.01) { _wv.copy(AXL).applyAxisAngle(UP, this.aimY); rotWorld(b.spine_03, _q.setFromAxisAngle(_wv, -0.035 * this._kick * (we.shoulder + we.pAim))); }
    // cover, firing blind over the top: the head down behind it
    if (we.blind > 0.01 && b.Head) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.15 * we.blind)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.3 * we.blind)); }
    // down behind low cover until the top of the head is under its edge (duckTo: the edge, above the feet): the hips sink
    // first (_legs), then the back bends, the eyes still up
    var dk = this.duckTo || 0; if (dk) this._dkH = dk;
    this._dkW = this._snap ? dk ? 1 : 0 : M.approach(this._dkW || 0, dk ? 1 : 0, 5, dt); this._dkP = 0;
    if (this._dkW > 0.001 && lod < 2 && b.Head && b.spine_01) {
      b.Head.getWorldPosition(_v); b.spine_01.getWorldPosition(_v2);
      var over = Math.min(0.42, _v.y + 0.2 * this.hs - this.root.position.y - this._dkH + 0.03) * M.smooth(this._dkW);
      if (over > 0) {
        this._dkP = Math.min(0.15, over * 0.6); over -= this._dkP;
        var dkF = (_v.x - _v2.x) * AXF.x + (_v.z - _v2.z) * AXF.z, dkU = _v.y - _v2.y, dkA = M.clamp(Math.acos(M.clamp((dkU - over) / Math.max(0.1, Math.hypot(dkF, dkU)), -1, 1)) - Math.atan2(dkF, dkU), 0, 0.8);
        rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, dkA * 0.6)); rotWorld(b.spine_02, _q.setFromAxisAngle(AXL, dkA * 0.5)); rotWorld(b.Head, _q.setFromAxisAngle(AXL, -dkA * 0.75));
      }
    }
    if (lod === 0 || (lod === 1 && RP.R && RP.R.q && RP.R.q.shadow)) this._legs(dt, free);
    this._strikes(dt);
    if (lod < 2 || (this.held && this._we.hand < 0.95)) this._hands(dt); else this._handsFar();   // (far off too the gun is held and aimed: left to the clip's hand, a man taking aim from 30 m pointed it at the floor)
    this._phone();
    if (lod === 0) this._fingers(dt);
    this._fit();
  };

  // ---- 4: feet. The stride stretched or shortened to the speed (stride warping), the feet held still on the ground
  // while standing (turning on the spot takes steps), feet on stairs and slopes with the hips coming down.
  var _fe = [new T.Vector3(), new T.Vector3()];
  var _ft = { l: new T.Vector3(), r: new T.Vector3() }, _fq = { l: new T.Quaternion(), r: new T.Quaternion() }, _fpl = new T.Vector3(), _fk = new T.Vector3(), _fm = new T.Vector3(), _fn = new T.Vector3(), _fg = {};
  var FS = ['l', 'r'];
  // (the first tenth of a second of all this fades in, and what it did to the legs fades out: taking off from stairs or out of a
  // crouch used to put the hips back up by a hand's length between two frames)
  var LG = ['pelvis', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'], _lq = new T.Quaternion(), _lp = new T.Vector3();
  AP._legs = function (dt, free) {
    var b = this.bones, i, G = this._lgs; if (!b.foot_l || !b.thigh_l) return;
    if (!G) { G = this._lgs = { w: 0, c: [], d: [], p: new T.Vector3(), o: new T.Vector3() }; for (i = 0; i < 7; i++) { G.c.push(new T.Quaternion()); G.d.push(new T.Quaternion()); } }
    for (i = 0; i < 7; i++) G.c[i].copy(b[LG[i]].quaternion); G.p.copy(b.pelvis.position);
    var on = this._legsIK(dt, free) ? 1 : 0; G.w = this._snap ? on : M.approach(G.w, on, 9, dt); var k = M.smooth(G.w);
    if (on) {
      if (k < 1) { for (i = 0; i < 7; i++) { _lq.copy(b[LG[i]].quaternion); b[LG[i]].quaternion.copy(G.c[i]).slerp(_lq, k); } _lp.copy(b.pelvis.position); b.pelvis.position.copy(G.p).lerp(_lp, k); b.pelvis.updateMatrixWorld(true); }
      for (i = 0; i < 7; i++) G.d[i].copy(b[LG[i]].quaternion).multiply(G.c[i].invert()); G.o.subVectors(b.pelvis.position, G.p); if (k < 1) { G.o.divideScalar(Math.max(k, 0.2)); }
    } else if (k > 0.001) {
      for (i = 0; i < 7; i++) b[LG[i]].quaternion.premultiply(_lq.identity().slerp(G.d[i], k)); b.pelvis.position.addScaledVector(G.o, k); b.pelvis.updateMatrixWorld(true);
    }
  };
  AP._legsIK = function (dt, free) {
    var b = this.bones, R = this.root, ry = R.position.y, i, s;
    if (!RP.W || !b.foot_l || this.noFootIK || free < 0.3 || this.airborne || this.moveOf('climb') || this.moveOf('mantle')) { this._fd = null; this._lk = null; return false; }
    var mW = this._mW, snap = this._snap;
    b.pelvis.getWorldPosition(_fpl);
    for (i = 0; i < 2; i++) { s = FS[i]; b['foot_' + s].getWorldPosition(_ft[s]); b['foot_' + s].getWorldQuaternion(_fq[s]); }
    var drop = 0, changed = false, hx = 0, hz = 0;
    // stride warping: each foot's reach ahead of or behind the hips along the way of travel, times k
    var k = this._k, sk = (k - 1) * mW * free;
    if (Math.abs(sk) > 0.01) {
      var ya = R.rotation.y + (this.st.dir || 0); _fm.set(Math.sin(ya), 0, Math.cos(ya));
      for (i = 0; i < 2; i++) { s = FS[i]; _ft[s].addScaledVector(_fm, _fm.dot(_v.subVectors(_ft[s], _fpl)) * sk); }
      if (sk > 0) drop -= sk * 0.07;
      changed = true;
    }
    // on the move: a foot that is down stays exactly where it came down until it lifts, whatever the blend of clips, the
    // speed or a turn would do to it (told by the ball of the foot: it is down while it is low and nearly still)
    var FP = this._fp || (this._fp = { l: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false }, r: { a: new T.Vector3(), p: new T.Vector3(), o: new T.Vector3(), on: false } });
    var moving = M.smooth((mW - 0.3) / 0.4) * free, sp = this.st.speed || 0;
    if (dt > 0) for (i = 0; i < 2; i++) {
      s = FS[i]; var h = FP[s], bl = b['ball_' + s].getWorldPosition(_v2).add(_ft[s]).sub(b['foot_' + s].getWorldPosition(_v));
      var vel = Math.hypot(bl.x - h.a.x, bl.z - h.a.z) / dt; h.a.copy(bl);
      if (moving > 0.05 && !snap && bl.y - ry < 0.075 * this.hs && vel < 0.4 * sp + 0.12) {
        if (!h.on) { h.on = true; h.p.copy(bl).add(h.o); }
        h.o.subVectors(h.p, bl); h.o.y = 0;
        if (h.o.lengthSq() > 0.032) { h.o.setLength(0.178); h.on = false; }    // left too far behind: let it go
      } else { h.on = false; h.o.multiplyScalar(snap ? 0 : Math.exp(-14 * dt)); }
      if (h.o.lengthSq() > 1e-6) { _ft[s].addScaledVector(h.o, free); changed = true; }
    }
    // standing: the feet stay where they are on the ground; one steps when it has been left 12 cm or 26 degrees out
    var lockW = (1 - M.smooth(mW / 0.3)) * free;
    if (lockW > 0.01 && !this.dead) {
      var L = this._lk, turn = 0.27 * (1 - 0.8 * this._strikeW);   // (in a punch the feet may turn on the spot)
      // put somewhere else (a mission start, a car door) or left far behind: take new ground at once
      var gap = L ? Math.max(_ft.l.distanceToSquared(L.l.p), _ft.r.distanceToSquared(L.r.p)) : 0;
      if (L && (snap || gap > 2)) L = null;
      // (slid along quicker than one foot after the other can follow, leaning out of cover: both go, in one short hop, not in no time at all)
      if (L && gap > 0.16) for (i = 0; i < 2; i++) { var fq = L[FS[i]]; if (fq.s < 0 && _ft[FS[i]].distanceToSquared(fq.p) > 0.03) { fq.s = 0; fq.d = 0.14; fq.p0.copy(fq.p); fq.q0.copy(fq.q); } }
      if (!L) L = this._lk = { l: { p: _ft.l.clone(), q: _fq.l.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, r: { p: _ft.r.clone(), q: _fq.r.clone(), s: -1, p0: new T.Vector3(), q0: new T.Quaternion() }, cool: 0 };
      L.cool -= dt;
      var stepping = L.l.s >= 0 || L.r.s >= 0;
      var both = stepping && Math.max(L.l.s, L.r.s) > 0.6;
      if ((!stepping || both) && (L.cool <= 0 || both)) {
        var dl = Math.hypot(L.l.p.x - _ft.l.x, L.l.p.z - _ft.l.z) + L.l.q.angleTo(_fq.l) * turn, dr = Math.hypot(L.r.p.x - _ft.r.x, L.r.p.z - _ft.r.z) + L.r.q.angleTo(_fq.r) * turn;
        if (L.l.s >= 0) dl = 0; if (L.r.s >= 0) dr = 0;
        var far = Math.max(dl, dr), go = far > (both ? 0.22 : 0.12) ? (dl > dr ? 'l' : 'r') : null;   // (left well behind: the second foot follows before the first is down)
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
    for (i = 0; i < 2; i++) {
      s = FS[i];
      var g = RP.W.ground(_ft[s].x, _ft[s].z, ry + 0.55, 0.05, _fg).y, dd = M.clamp(g - ry, -0.5, 0.5);
      if (_ft[s].y - ry > 0.25) dd *= 0.4;                 // a foot swinging high through the air mostly keeps its arc
      fd[s] += (dd - fd[s]) * kg;
    }
    var po = Math.max(-0.26, Math.min(fd.l, fd.r, 0));
    // a foot up on something high while the hips are low: the hips come up over it (folded shut, the knee swung round to anywhere)
    var hi = Math.max(fd.l > 0 ? Math.min(fd.l, _ft.l.y + fd.l + 0.36 * this.hs - _fpl.y - drop - po) : 0, fd.r > 0 ? Math.min(fd.r, _ft.r.y + fd.r + 0.36 * this.hs - _fpl.y - drop - po) : 0); if (hi > 0) { po += Math.min(0.32, hi); }
    if (Math.abs(fd.l) > 0.004 || Math.abs(fd.r) > 0.004) { _ft.l.y += fd.l; _ft.r.y += fd.r; drop += po; changed = true; }
    // a landing dips
    for (i = 0; i < this.moves.length; i++) { var m = this.moves[i]; if (m.def.proc === 'land') { var lt = m.t / m.dur; drop -= 0.2 * m.w * (lt < 0.2 ? M.smooth(lt / 0.2) : 1 - M.smooth((lt - 0.2) / 0.8)) * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); } }
    drop = (drop - (this._dkP || 0) - 0.055 * (this._coiled || 0)) * free;
    if (Math.abs(drop) > 0.002 || Math.abs(hx) + Math.abs(hz) > 0.002) { changed = true; _v.copy(_fpl); _v.x += hx; _v.z += hz; _v.y += Math.max(-0.45, drop); b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); }
    if (!changed) return true;
    for (i = 0; i < 2; i++) {
      s = FS[i]; var th = b['thigh_' + s], cf = b['calf_' + s], ft = b['foot_' + s];
      // the knee keeps the way it was bending (out to the side in a wide crouch), turned a little forward
      // (measured across the leg, and turned with it when the foot is put somewhere else: on a steep bank or with the leg all
      // but straight the knee used to flip over to the other side)
      th.getWorldPosition(_v); ft.getWorldPosition(_v2); cf.getWorldPosition(_fk).sub(_v); _v2.sub(_v).normalize(); _fk.addScaledVector(_v2, -_fk.dot(_v2));
      _fn.subVectors(_ft[s], _v).normalize(); _fk.applyQuaternion(_q.setFromUnitVectors(_v2, _fn)); _fn.cross(AXL).normalize();
      _fk.addScaledVector(_fn, 0.35 * _fk.length() + 0.03).normalize().multiplyScalar(0.6).add(_v);
      ikPole(th, cf, ft, _ft[s], _fk, 1);
      setWorldQ(ft, _fq[s]);
    }
    return true;
  };

  // ---- 5: strikes reaching a victim, the stomp, two hands on a bat
  var _sp = new T.Vector3(), _sh = new T.Vector3(), _se = new T.Vector3(), _st = new T.Vector3(), _sq = new T.Quaternion();
  // Drawn back for a blow that is coming, for each: where the fist waits (character frame for a 1.8 m body [x out to its own
  // side, y up, z forward]), the elbow's pole, how far that shoulder goes back and the body leans off (radians)
  var COCK = {
    jab: [[0.27, 1.38, 0.06], [0.6, 1.1, -0.35], 0.3, 0.06], cross: [[0.27, 1.45, -0.04], [0.7, 1.3, -0.6], 0.62, 0.1], hook: [[0.42, 1.38, -0.04], [0.95, 1.45, -0.4], 0.6, 0.06],
    uppercut: [[0.28, 1, -0.06], [0.5, 1, -0.7], 0.5, -0.12], kick: [null, null, 0, 0.16], gunWhip: [[0.3, 1.66, -0.1], [0.75, 1.45, -0.5], 0.62, 0.1], gunButt: [null, null, 0, 0.08]
  }, _ck = new T.Vector3(), _cp = new T.Vector3();
  function coilOf(m) { return !m.wind ? 0 : m.t < 0 ? M.smooth((m.t + m.wind) / Math.min(0.26, m.wind * 0.75)) : 1 - M.smooth(m.t / (contactT(m.def) * 0.8)); }
  AP._coil = function (m, k) {
    var c = COCK[m.name], d = m.def, b = this.bones, rq = this.root.quaternion, s = d.hand === 'l' ? 1 : -1, side = d.hand === 'l' ? 'l' : 'r'; if (!c) return;
    var u = s * c[2] * k; if (u) { rotWorld(b.spine_01, _q.setFromAxisAngle(UP, u * 0.3)); rotWorld(b.spine_02, _q.setFromAxisAngle(UP, u * 0.35)); rotWorld(b.spine_03, _q.setFromAxisAngle(UP, u * 0.35)); }
    rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, -c[3] * k)); if (u && b.Head) rotWorld(b.neck_01, _q.setFromAxisAngle(UP, -u * 0.8));   // (his eyes stay on you)
    if (!c[0]) return;
    _ck.set(c[0][0] * s, c[0][1], c[0][2]).multiplyScalar(this.hs).applyQuaternion(rq).add(this.root.position); _cp.set(c[1][0] * s, c[1][1], c[1][2]).multiplyScalar(this.hs).applyQuaternion(rq).add(this.root.position);
    ikPole(b['upperarm_' + side], b['lowerarm_' + side], b['hand_' + side], _ck, _cp, k);
  };
  var _ax = new T.Vector3();
  AP._strikes = function (dt) {
    var b = this.bones; this._twoW = 0; this._coiled = 0;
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
        // (the rest of him: back off it with the arms lifted for balance as the knee comes up, then chest and arms thrown down with
        // the heel, the hands ending by the hips, a touch behind it. Only ever bare-handed, so both are free)
        rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, (-0.05 + 0.27 * dn) * k1)); rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, (-0.07 + 0.25 * dn) * k1)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.1 * (1 - dn) * k1));
        var fl = M.smooth((u - 0.2) / 0.16), ak = k1 * (this.held ? 0 : 1);
        for (var q = 0; q < 2 && ak > 0.01; q++) {
          var g = q ? -1 : 1, sd = q ? 'r' : 'l';
          _sh.set(g * (0.45 - 0.07 * fl), 1.2 - 0.42 * fl, (q ? 0.12 : 0.36) - (q ? 0.2 : 0.28) * fl).multiplyScalar(hs).applyQuaternion(rq).add(this.root.position);
          _se.set(g * 0.75, 1.05 + 0.1 * fl, -0.45).multiplyScalar(hs).applyQuaternion(rq).add(this.root.position);
          ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], b['hand_' + sd], _sh, _se, ak);
        }
        b.thigh_r.getWorldPosition(_se).addScaledVector(AXF, 1).addScaledVector(UP, 0.4);
        ikPole(b.thigh_r, b.calf_r, b.foot_r, _sp, _se, k1);
        continue;
      }
      if (m.wind && this.lodLevel < 2) { var ck = coilOf(m) * w; if (ck > 0.01) { this._coil(m, ck); this._coiled = Math.max(this._coiled, ck); } }
      // the striking limb onto a victim in reach around the contact
      if (this.strikeAt && d.hit && (d.hand || d.foot)) {
        var hm = contactT(d), rw = M.smooth((m.t - (hm - 0.12)) / 0.12) * (1 - M.smooth((m.t - d.hit[1]) / 0.14)) * w;
        if (rw > 0.01) {
          var side = (d.hand || d.foot) === 'l' ? (m.side < 0 ? 'r' : 'l') : (m.side < 0 ? 'l' : 'r'), leg = !!d.foot;
          _sh.copy(this.strikeAt); if (leg) _sh.y -= 0.35 * hs; if (m.name === 'stab') _sh.y -= 0.25 * hs;
          var end = b[(leg ? 'foot_' : 'hand_') + side]; end.getWorldPosition(_sp);
          var dd = _sp.distanceTo(_sh), bare = d.fist && !leg, a0 = b[(leg ? 'thigh_' : 'upperarm_') + side], a1 = b[(leg ? 'calf_' : 'lowerarm_') + side];
          if (leg) _sh.addScaledVector(_v.subVectors(this.root.position, _sh).setY(0).normalize(), 0.16 * hs);   // (the sole on him, not the ankle in him)
          if (bare && dd < 0.95) {
            // a fist: the knuckles to his skin (the wrist stops 18 cm from the bone in a head, at the height of the jaw, and 24 from a chest's), and the
            // striker's chest goes in after them as far as the arm is short
            // (from the side they are coming, but always from this side of him, however far through him the clip would go)
            _v.subVectors(_sp, _sh); _v2.subVectors(this.root.position, _sh).setY(0).normalize(); var back = _v.length() * 0.75 - _v.dot(_v2); if (back > 0) _v.addScaledVector(_v2, back);
            _sh.addScaledVector(_v.normalize(), (d.body ? 0.245 : 0.18) * hs); if (!d.body && m.name !== 'uppercut') _sh.y += 0.04 * hs; rw *= 1 - M.smooth((dd - 0.6) / 0.35);
            a0.getWorldPosition(_v2); var arm = _v2.distanceTo(a1.getWorldPosition(_se)) + _se.distanceTo(_sp), miss = _v2.distanceTo(_sh) - arm * 0.985;
            if (miss > 0) {
              _v.subVectors(_sh, _v2).setY(0).normalize(); var ln = Math.min(0.32, miss / (0.3 * hs)) * rw; _ax.set(_v.z, 0, -_v.x);
              rotWorld(b.spine_01, _q.setFromAxisAngle(_ax, ln * 0.5)); rotWorld(b.spine_02, _q.setFromAxisAngle(_ax, ln * 0.5)); if (b.neck_01) rotWorld(b.neck_01, _q.setFromAxisAngle(_ax, -ln * 1.15));
              end.getWorldPosition(_sp);
            }
          }
          if (bare || dd < 0.8) {
            a1.getWorldPosition(_se);   // keep the elbow / knee's own bend
            _v.subVectors(_se, a0.getWorldPosition(_v2)).normalize(); _se.addScaledVector(_v, 0.3);
            ikPole(a0, a1, end, _sh, _se, bare ? rw : rw * (1 - M.smooth((dd - 0.3) / 0.5)));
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
  // (drawn back and held first when it is wound up)
  function buttT(m) { return !m.wind ? m.t : m.t < 0 ? 0.13 * M.smooth((m.t + m.wind) / Math.min(0.3, m.wind * 0.75)) : m.t < 0.22 ? 0.13 + m.t * 0.09 / 0.22 : m.t; }
  AP._buttTurn = function () { var m = this.moveOf('gunButt'); return m ? buttAt(buttT(m))[7] * D : 0; };
  // ---- 6: the weapon and the hands
  // The weapon in the right hand: its frame (X its left, Y up, Z the barrel, origin at the grip) in the hand bone's
  // own frame, from the shape of the hand: along it (the wrist to the middle knuckle), the knuckle line (pinky to
  // index) and the palm. A pistol grip lies along the knuckle line inside the curled fingers, the barrel along the
  // hand tipped 6 degrees toward the thumb for a pistol (22 for a rifle), and the pistol 3 cm further up the hand, its
  // slide clear above the knuckles: with the wrist bent down 18 degrees and the gun low in the fist, the jacket cuff was
  // taller than the slide and the gun couldn't be seen from behind at all. A bat, bar or knife handle
  // runs through the fist and out past the thumb, angled a little toward the fingers. Worked out once per body.
  var GRIPS = {};
  function grips(kind) {
    if (GRIPS[kind]) return GRIPS[kind];
    var g = palmOf(kind, 'r'), fd = g.fd, kn = g.kn, palm = g.palm, len = g.len;
    var centre = fd.clone().multiplyScalar(len * GRIP_AT[0]).addScaledVector(palm, GRIP_AT[1]).addScaledVector(kn, GRIP_AT[2]);
    var high = centre.clone().addScaledVector(kn, PISTOL_UP);
    function frame(z, y, p) {
      var x = new T.Vector3().crossVectors(y, z).normalize(), yy = new T.Vector3().crossVectors(z, x).normalize();
      var q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, yy, z));
      return { q: q, qi: q.clone().invert(), p: (p || centre).clone() };
    }
    function tilt(a, from, to) { return from.clone().multiplyScalar(Math.cos(a)).addScaledVector(to, Math.sin(a)); }
    return (GRIPS[kind] = {
      pistol: frame(tilt(GRIP_RAKE[0] * D, fd, kn), tilt(GRIP_RAKE[0] * D, kn, fd.clone().negate()), high),
      long: frame(tilt(GRIP_RAKE[1] * D, fd, kn), tilt(GRIP_RAKE[1] * D, kn, fd.clone().negate())),
      melee: frame(tilt(GRIP_RAKE[2] * D, kn, fd), tilt(GRIP_RAKE[2] * D, fd, kn.clone().negate()))
    });
  }
  var GRIP_AT = [0.8, 0.03, -0.01], GRIP_RAKE = [6, 22, 30], PISTOL_UP = 0.032, PIST_L = [0.06, -0.03, -0.055];   // (PIST_L: the left wrist beside a pistol's grip)
  C._grips = function () { GRIPS = {}; };   // (tuning: GRIP_AT / GRIP_RAKE edited from the console take effect after this)
  C.GRIP_AT = GRIP_AT; C.GRIP_RAKE = GRIP_RAKE; C.PIST_L = PIST_L;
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
  // A long gun carried by where its butt rests, so guns of every length lie right: the butt from the right shoulder (character
  // frame [x left, y up, z forward], m on a 1.8 m body), which way the barrel points, the right elbow's pole. low: the butt in
  // front of the shoulder and inside the arm, the gun down across the belly to the left; reload: tucked in, the gun up in view
  // to load; port: at a sprint, across the chest with the butt by the right hip; the rest are ways of loading (LOAD)
  var CARRY = {
    low: [[0.01, -0.03, 0.115], [0.6, -0.6, 0.53], [-0.5, -0.8, -0.1]], port: [[-0.1, -0.42, 0.06], [0.63, 0.58, 0.5], [-0.6, -0.7, -0.4]],
    reload: [[0, -0.15, 0.03], [0.4, 0.24, 0.87], [-0.6, -0.75, -0.25]], open: [[0, -0.19, 0.03], [0.4, 0.06, 0.9], [-0.6, -0.75, -0.25]],
    belt: [[0, -0.2, 0.04], [0.4, 0.16, 0.9], [-0.6, -0.75, -0.25]], rocket: [[-0.1, -0.57, -0.3], [0.35, 0.42, 0.84], [-0.5, -0.5, -0.6]]
  };
  C.CARRY = CARRY;
  // Loading, by kind of gun. u: the share of the reload gone by (the sounds and the rounds go by it too: player.js).
  // hand: where the left hand is [u, place (PLACE), 1: it comes to rest there]; gun: how the gun moves meanwhile [u, muzzle up,
  // underside turned to the left hand (both radians)]; out: the old magazine leaves the gun, drop: the hand lets go of it,
  // fresh: the new one is in the hand, in: in the gun; open, shut: barrels that break open, a drum that swings out
  var LOAD = {
    mag: { hold: 'reload', out: 0.2, drop: 0.28, fresh: 0.44, in: 0.62, bolt: [0.68, 0.96],
      hand: [[0, 'fore', 1], [0.15, 'mag', 1], [0.2, 'mag', 1], [0.29, 'strip'], [0.41, 'belt', 1], [0.46, 'belt', 1], [0.55, 'under'], [0.62, 'mag', 1], [0.66, 'mag', 1], [0.77, 'act', 1], [0.85, 'act2', 1], [1, 'fore', 1]],
      gun: [[0, 0, 0], [0.14, 0.1, 0.3], [0.2, 0.06, 0.34], [0.3, 0.14, 0.4], [0.55, 0.12, 0.42], [0.61, 0.07, 0.4], [0.645, 0.16, 0.4], [0.7, 0.1, 0.28], [0.8, 0.03, 0.1], [1, 0, 0]] },
    pistol: { out: 0.2, drop: 0.2, fresh: 0.4, in: 0.62,
      hand: [[0, 'fore', 1], [0.1, 'fore'], [0.35, 'belt', 1], [0.41, 'belt', 1], [0.54, 'under'], [0.62, 'mag', 1], [0.66, 'mag', 1], [0.76, 'act', 1], [0.85, 'act2', 1], [1, 'fore', 1]],
      gun: [[0, 0, 0], [0.16, 0.25, 0.2], [0.3, 0.3, 0.45], [0.55, 0.3, 0.45], [0.61, 0.24, 0.4], [0.645, 0.38, 0.4], [0.75, 0.12, 0.1], [0.86, 0.05, 0], [1, 0, 0]] },
    shell: { hold: 'open', fresh: 0.46, in: 2, hand: [[0, 'port', 1], [0.42, 'belt', 1], [0.5, 'belt', 1], [0.8, 'port0'], [1, 'port', 1]], gun: [[0, 0.16, 0.5], [0.2, 0.1, 0.5], [0.88, 0.1, 0.5], [1, 0.16, 0.5]] },
    break: { hold: 'open', open: [0.12, 0.2], shut: [0.77, 0.85], fresh: 0.46, in: 0.62,
      hand: [[0, 'fore', 1], [0.22, 'fore', 1], [0.41, 'belt', 1], [0.48, 'belt', 1], [0.57, 'port0'], [0.62, 'port', 1], [0.65, 'port', 1], [0.76, 'fore', 1], [1, 'fore', 1]],
      gun: [[0, 0, 0], [0.12, 0.05, 0.08], [0.21, -0.2, 0.1], [0.4, -0.14, 0.12], [0.62, -0.18, 0.12], [0.76, -0.14, 0.08], [0.85, 0.12, 0], [0.93, 0, 0], [1, 0, 0]] },
    drum: { open: [0.12, 0.19], shut: [0.76, 0.84], fresh: 0.46, in: 0.63,
      hand: [[0, 'fore', 1], [0.1, 'act', 1], [0.2, 'act2', 1], [0.26, 'act2', 1], [0.42, 'belt', 1], [0.47, 'belt', 1], [0.57, 'port0'], [0.63, 'port', 1], [0.67, 'port', 1], [0.75, 'act2', 1], [0.85, 'act', 1], [1, 'fore', 1]],
      gun: [[0, 0, 0], [0.12, 0.2, 0.1], [0.2, 0.7, 0.15], [0.3, 0.95, 0.15], [0.42, 0.3, 0.1], [0.55, -0.4, 0.15], [0.67, -0.4, 0.15], [0.85, 0.05, 0], [1, 0, 0]] },
    belt: { hold: 'belt', out: 0.2, drop: 0.28, fresh: 0.42, in: 0.62,
      hand: [[0, 'fore', 1], [0.14, 'mag', 1], [0.2, 'mag', 1], [0.29, 'strip'], [0.39, 'belt', 1], [0.45, 'belt', 1], [0.54, 'under'], [0.62, 'mag', 1], [0.67, 'mag', 1], [0.78, 'act', 1], [0.85, 'act2', 1], [0.88, 'act2', 1], [1, 'fore', 1]],
      gun: [[0, 0, 0], [0.14, 0.06, 0.08], [0.28, 0.12, 0.12], [0.6, 0.04, 0.12], [0.64, 0.12, 0.1], [0.78, 0.04, 0], [0.85, -0.03, 0], [1, 0, 0]] },
    rocket: { hold: 'rocket', out: 0, drop: 0, fresh: 0.34, in: 0.62,
      hand: [[0, 'fore', 1], [0.26, 'back', 1], [0.34, 'back', 1], [0.5, 'under'], [0.62, 'mag', 1], [0.67, 'mag', 1], [0.85, 'fore', 1], [1, 'fore', 1]], gun: [[0, 0, 0], [1, 0, 0]] }
  };
  // The places. at: a point of the gun (its userData.load, metres; + plus: how far off it) or of the body (body: a bone, how far
  // from it [x left, y up, z forward]); on: the part of the gun it moves with; as: how the hand holds there (HOLD)
  var PLACE = {
    mag: { at: 'take' }, under: { at: 'take', plus: [0.012, -0.13, -0.02] }, strip: { at: 'take', plus: [0.07, -0.15, -0.03] },
    act: { at: 'act' }, act2: { at: 'act', add: 'pull' }, port: { at: 'port' }, port0: { at: 'port', add: 'push' },
    belt: { body: 'pelvis', plus: [0.215, 0.07, 0.06], as: 'pocket' }, back: { body: 'pelvis', plus: [0.2, 0.12, -0.1], as: 'back' }
  };
  // How the hand holds: which way the fingers run, which way the knuckles (little finger to index) (gun or character frame), what is held
  // from the wrist (along the fingers in hand lengths, out of the palm in m), how far the fingers close, the elbow's pole
  var HOLD = {
    wrap: [[-0.62, 0.2, 0.75], [0.05, 0.97, -0.2], 0.95, 0.035, 0.9], base: [[-0.72, -0.19, 0.66], [0.69, -0.2, 0.69], 0.85, 0.022, 0.45], flat: [[-0.6, 0, 0.8], [0.8, 0, 0.6], 0.85, 0.022, 0.3],
    side: [[-0.2, 0.3, 0.93], [0, 0.95, -0.3], 0.95, 0.024, 0.55], over: [[-0.93, -0.1, 0.34], [-0.34, 0, -0.93], 1, 0.02, 0.6], tips: [[-0.82, -0.05, 0.56], [-0.56, 0.1, -0.82], 1.16, 0.052, 0.5, [0.9, -0.55, 0]],
    knob: [[-0.78, -0.05, 0.6], [-0.6, 0.1, -0.78], 1.2, 0.054, 0.6, [0.85, -0.65, 0]], cup: [[-0.85, -0.05, 0.3], [0.3, 0.05, 0.95], 1.09, 0.056, 0.75], nose: [[-0.72, 0.42, 0.4], [0, 0.2, 1], 0.9, 0.052, 0.55],
    post: [[-0.4, 0.05, 0.92], [0.03, 0.99, 0.1], 0.92, 0.033, 1.15],
    pocket: [[-0.12, -0.9, 0.3], [0.1, 0.3, 0.95], 0.85, 0.03, 0.7, [0.3, -0.45, -0.85]], back: [[-0.1, -0.95, 0.15], [0.55, 0.1, 0.8], 0.9, 0.052, 0.55, [0.35, -0.2, -0.9]]
  };
  // which hold at which place, by kind of gun
  var HOW = { mag: { mag: 'wrap', act: 'side' }, pistol: { mag: 'base', act: 'over' }, shell: { port: 'cup' }, break: { port: 'tips' }, drum: { act: 'side', port: 'knob' }, belt: { mag: 'flat', act: 'over' }, rocket: { mag: 'nose' } };
  C.LOAD = LOAD; C.PLACE = PLACE; C.HOLD = HOLD;
  // a value moving through its moments, easing from each to the next
  var _gm2 = [0, 0, 0];
  function gunMove(list, u) {
    var j = 0; while (j < list.length - 2 && u > list[j + 1][0]) j++;
    var a = list[j], b = list[j + 1], k = ramp(u, a[0], b[0]); _gm2[0] = a[1] + (b[1] - a[1]) * k; _gm2[1] = a[2] + (b[2] - a[2]) * k; return _gm2;
  }
  function carry(a, c, S, rq, hs) {
    gunQ(_mq, rv(rq, c[1][0], c[1][1], c[1][2], _v).normalize(), rv(rq, 0, 1, 0, _v2));
    _mp.copy(S).addScaledVector(_v, buttOf(a.held)).add(rv(rq, c[0][0] * hs, c[0][1] * hs, c[0][2] * hs, _v2));
    _me.copy(S).add(rv(rq, c[2][0], c[2][1], c[2][2], _v));
  }
  // where the gun is (grip point) and how it is turned, for each way of holding it; _me: the right elbow's pole
  AP._gunMode = function (k) {
    var hs = this.hs, rq = this.root.quaternion, S = _Sr, f = _af, wr = _ar, wu = _au, kk = this._kick, pistol = this._pistol;
    switch (k) {
      case 'shoulder':   // the butt in the pocket of the shoulder, the elbow down (out to the side it hid the gun from behind)
        _mp.copy(S).addScaledVector(f, buttOf(this.held) + (0.05 - 0.035 * kk) * hs).addScaledVector(wu, (0.05 + 0.012 * kk) * hs).addScaledVector(wr, -0.02 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.1 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.12).addScaledVector(UP, -0.8).addScaledVector(f, 0.05);
        break;
      case 'low': carry(this, CARRY.low, S, rq, hs); break;
      case 'port':       // running: across the chest, muzzle up
        carry(this, CARRY.port, S, rq, hs); _mp.y += Math.sin(this.phase * Math.PI * 4) * 0.015 * this._mW * hs;
        break;
      case 'pAim':       // both arms out at the target, elbows a little bent and down, the sights at eye height just right of the face
        _mp.copy(S).addScaledVector(f, (0.58 - 0.06 * kk) * hs).addScaledVector(wu, (0.11 + 0.025 * kk) * hs).addScaledVector(wr, -0.11 * hs);
        gunQ(_mq, _v.copy(f).addScaledVector(wu, 0.16 * kk), wu);
        _me.copy(S).addScaledVector(wr, 0.3).addScaledVector(UP, -0.8);
        break;
      case 'pLow':       // both hands low in front of the right hip, muzzle down
        _mp.copy(S).add(rv(rq, 0.07 * hs, -0.27 * hs, 0.36 * hs, _v));
        gunQ(_mq, rv(rq, 0.02, -0.5, 0.86, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.4, -0.9, -0.2, _v));
        break;
      case 'pRdy':       // carried ready in one hand: the elbow bent, the pistol beside the right hip with its muzzle
        // down and out, where it shows from behind (pointed ahead, the forearm covers it)
        var rb = Math.sin(this.phase * Math.PI * 4) * 0.016 * this._mW;
        _mp.copy(S).add(rv(rq, -0.13 * hs, (-0.36 + rb) * hs, 0.22 * hs, _v));
        gunQ(_mq, rv(rq, -0.3, -0.8, 0.5, _v), rv(rq, 0, 1, 0, _v2));
        _me.copy(S).add(rv(rq, -0.4, -0.8, -0.45, _v));
        break;
      case 'butt':
        var bm = this.moveOf('gunButt'), bk = buttAt(bm ? buttT(bm) : 9);
        _mp.copy(S).add(rv(rq, bk[1] * hs, bk[2] * hs, bk[3] * hs, _v));
        gunQ(_mq, rv(rq, bk[4], bk[5], bk[6], _v), rv(rq, 0, 1, 0.05, _v2));
        _me.copy(S).add(rv(rq, -0.5, -0.45, 0, _v));
        break;
      case 'reload':
        var ld = this.held && this.held.userData.load, LS = LOAD[ld ? ld.how : 'mag'], gm = gunMove(LS.gun, this._lu || 0);
        if (pistol) { _mp.copy(S).add(rv(rq, 0.12 * hs, -0.16 * hs, 0.3 * hs, _v)); gunQ(_mq, rv(rq, 0.2, 0.05, 0.95, _v), rv(rq, 0, 1, 0, _v2)); _me.copy(S).add(rv(rq, -0.5, -0.85, -0.25, _v)); }
        else carry(this, CARRY[LS.hold], S, rq, hs);
        _mq.multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), -gm[0])).multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), gm[1]));
        break;
      case 'blind':
        _mp.copy(S).add(rv(rq, -0.05 * hs, 0.35 * hs, 0.3 * hs, _v));
        if (this.duckTo) _mp.y = M.clamp(this.root.position.y + this.duckTo + 0.1, _mp.y, S.y + 0.56 * hs);   // over the edge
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
  var MODES = ['shoulder', 'low', 'port', 'pAim', 'pLow', 'pRdy', 'reload', 'blind', 'butt', 'reach', 'hand'];
  AP._hands = function (dt) {
    var b = this.bones, held = this.held, we = this._we, rq = this.root.quaternion, hs = this.hs, ru0 = this.reloadU == null ? -1 : this.reloadU;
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
      var wb = this._boltAt(ru0);
      if (wb > 0) _hp.addScaledVector(knobAt(held.userData.load, this._bLift, this._bBack, _lt).applyQuaternion(_aq), wb);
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
      if (held.userData.parts) this._works(dt, ru0); held.updateMatrixWorld(true);
    }
    // the left hand: the handguard of a long gun, the support grip of a pistol, or busy loading
    var melee = held && held.userData.oneHandMelee;
    if (held && !melee && b.upperarm_l && this.lhW > 0.02) {
      var ud = held.userData, fore = ud.gripL, H = _H, brk = ud.parts && ud.parts.brk, hv, hl;
      if (fore) {
        // on the handguard, but no further along it than leaves the elbow bent (a hand's reach less than 9/10 of the arm)
        if (ud.post) { hv = HOLD.post; hl = leftHand(this.body); handTurn(hl, _fa.fromArray(hv[0]), _fb.fromArray(hv[1]), H.q); H.p.copy(hl.fd).multiplyScalar(hl.len * hv[2]).addScaledVector(hl.palm, hv[3]).applyQuaternion(H.q); H.p.subVectors(fore.position, H.p); }
        else H.p.copy(fore.position).add(_v.set(0.068, -0.058, -0.035));
        b.upperarm_l.getWorldPosition(_lp); held.worldToLocal(_lp);
        var rch = 0.9 * this._armLen(), off2 = (H.p.x - _lp.x) * (H.p.x - _lp.x) + (H.p.y - _lp.y) * (H.p.y - _lp.y), zMax = _lp.z + Math.sqrt(Math.max(0, rch * rch - off2));
        if (!ud.parts || !ud.parts.pump) H.p.z = Math.min(H.p.z, Math.max(zMax, Math.min(H.p.z, 0.16))); else H.p.z += ud.parts.pump.position.z;
        if (brk) H.p.sub(brk.userData.at);
      } else H.p.fromArray(PIST_L);
      H.p.applyMatrix4((brk || held).matrixWorld); if (hv) H.q.premultiply(held.getWorldQuaternion(_fhq)); else foreHand(this, brk || held, !fore, H.q); H.e.set(0.45, -0.9, -0.15); H.c = hv ? hv[4] : 1;
      if (we.reload > 0.01 && this._lu != null && ud.load) this._loading(H, this._lu, M.smooth(we.reload));
      b.upperarm_l.getWorldPosition(_lp); _lp.add(rv(rq, H.e.x, H.e.y, H.e.z, _v)); this._curlL = H.c;
      ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, H.p, _lp, this.lhW); setHandWorld(b.lowerarm_l, b.hand_l, H.q, this.lhW, 0.5);
      if (ud.load) this._rounds(ru0);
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
  AP._armW = function () {   // an arm's length from the shoulder to the wrist, in the world
    if (!this._armM) { var b = this.bones; b.upperarm_r.getWorldPosition(_wa); b.lowerarm_r.getWorldPosition(_wb); this._armM = _wa.distanceTo(_wb); b.hand_r.getWorldPosition(_wa); this._armM += _wa.distanceTo(_wb); }
    return this._armM;
  };
  AP._armLen = function () { return this._armL || (this._armL = (this.bones.lowerarm_l.position.length() + this.bones.hand_l.position.length())); };
  // far away, and whenever the hand has been put somewhere else since (on a ledge): the weapon simply in the hand
  AP._handsFar = function () {
    var held = this.held; if (!held || !this.bones.hand_r) return;
    var g = gripOf(this), hb = this.bones.hand_r;
    hb.getWorldQuaternion(_gqw); hb.getWorldPosition(_gpw).add(_v.copy(g.p).applyQuaternion(_gqw)); _gqw.multiply(g.q);
    held.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gqw);
    held.position.copy(this.root.worldToLocal(_v.copy(_gpw)));
  };
  // knocked over, or getting up again: while the hand is near the ground the gun in it lies there on its side, instead of
  // standing in the floor (w: how much of that)
  var _gdp = new T.Vector3(), _gdq = new T.Quaternion(), _gdf = new T.Vector3(), _gdx = new T.Vector3(), _gdm = new T.Matrix4();
  AP._gunDown = function (w) {
    var h = this.held; h.getWorldPosition(_gdp); h.getWorldQuaternion(_gdq);
    var gy = RP.W.ground(_gdp.x, _gdp.z, _gdp.y + 0.3, 0.6).y, k = w * (1 - M.smooth((_gdp.y - gy - 0.1) / 0.35)); if (k < 0.01) { this._gunSide = 0; return; }
    _gdf.set(0, 0, 1).applyQuaternion(_gdq); _gdx.set(1, 0, 0).applyQuaternion(_gdq); if (!this._gunSide) this._gunSide = _gdx.y < 0 ? -1 : 1;
    _gdf.y = 0; if (_gdf.lengthSq() < 0.02) _gdf.set(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y)); _gdf.normalize(); _gdx.set(0, this._gunSide, 0);
    _gdq.slerp(_rq.setFromRotationMatrix(_gdm.makeBasis(_gdx, _v.crossVectors(_gdf, _gdx), _gdf)), k); _gdp.y = M.lerp(_gdp.y, gy + 0.035, k);
    h.quaternion.copy(_rq.copy(this.root.quaternion).invert()).multiply(_gdq); h.position.copy(this.root.worldToLocal(_gdp)); h.updateMatrixWorld(true);
  };
  // ---- loading: the left hand from place to place (LOAD), what it carries, and the gun's own moving parts
  var LHB = {}, _K = [0, 1, 2, 3].map(function () { return { p: new T.Vector3(), q: new T.Quaternion(), e: new T.Vector3(), c: 1 }; }), _H = { p: new T.Vector3(), q: new T.Quaternion(), e: new T.Vector3(), c: 1 };
  var _k1 = new T.Vector3(), _k2 = new T.Vector3(), _k3 = new T.Vector3(), _kq = new T.Quaternion(), _km = new T.Matrix4(), _kp = new T.Vector3(), _kw = new T.Quaternion(), ZERO = new T.Vector3();
  function leftHand(kind) {   // the left hand's own frame: along the fingers, across the knuckles, out of the palm
    var g = LHB[kind]; if (g) return g; g = palmOf(kind, 'l');
    g.qi = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(g.fd, g.kn, g.palm)).invert(); return (LHB[kind] = g);
  }
  // a hand turned so that its fingers run along f and its knuckles, little finger to index, along k
  function handTurn(g, f, k, out) {
    _k1.copy(f).normalize(); _k2.copy(k).addScaledVector(_k1, -k.dot(_k1)).normalize(); _k3.crossVectors(_k1, _k2);
    return out.setFromRotationMatrix(_km.makeBasis(_k1, _k2, _k3)).multiply(g.qi);
  }
  // the hand at a place: its wrist and turn (world), the elbow's pole, how far the fingers are closed; H: where it is when not loading
  AP._place = function (name, H, o) {
    var held = this.held, L = held.userData.load, d = PLACE[name], rq = this.root.quaternion, hs = this.hs, how, m, h, g;
    if (!d || (d.at && !L[d.at])) { o.p.copy(H.p); o.q.copy(H.q); o.e.set(0.45, -0.9, -0.15); o.c = 1; return o; }
    how = d.as || (d.at === 'act' && L.hold) || HOW[L.how][d.at === 'take' ? 'mag' : d.at]; h = HOLD[how]; g = leftHand(this.body);
    if (d.body) {
      this.bones[d.body].getWorldPosition(_kp).add(rv(rq, d.plus[0] * hs, d.plus[1] * hs, d.plus[2] * hs, _k1)); _kw.copy(rq);
    } else {
      m = held.userData.parts[L.how === 'break' ? 'brk' : 'drum'] || held; _kp.copy(L[d.at]); if (d.add && L[d.add]) _kp.add(L[d.add]);
      if (d.plus) _kp.add(_k1.fromArray(d.plus)); if (name === 'under' && L.how === 'rocket') _kp.copy(L.take).add(_k1.set(0.06, -0.02, 0.19));
      if (m !== held) _kp.sub(m.userData.at); _kp.applyMatrix4(m.matrixWorld); (L.how === 'drum' ? held : m).getWorldQuaternion(_kw);
    }
    handTurn(g, _fa.fromArray(h[0]), _fb.fromArray(h[1]), o.q).premultiply(_kw);
    o.p.copy(g.fd).multiplyScalar(g.len * h[2]).addScaledVector(g.palm, h[3]).applyQuaternion(o.q); o.p.subVectors(_kp, o.p);
    if (h[5]) o.e.fromArray(h[5]); else o.e.set(0.45, -0.9, -0.15); o.c = d.body && L.round ? HOLD[HOW[L.how].port][4] : h[4]; return o;
  };
  AP._loading = function (H, u, w) {
    var S = LOAD[this.held.userData.load.how], K = S.hand, n = K.length, j = 0, i; while (j < n - 2 && u > K[j + 1][0]) j++;
    for (i = 0; i < 4; i++) this._place(K[M.clamp(j - 1 + i, 0, n - 1)][1], H, _K[i]);
    // a curve through the places: at rest where the hand takes hold, sweeping past the rest
    var a = K[j], c = K[j + 1], h = c[0] - a[0], t = M.clamp((u - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t, h0 = t3 - 2 * t2 + t, h1 = t3 - t2, h2 = 3 * t2 - 2 * t3;
    var s0 = a[2] ? 0 : h / (c[0] - K[Math.max(0, j - 1)][0]), s1 = c[2] ? 0 : h / (K[Math.min(n - 1, j + 2)][0] - a[0]), st = (a[2] ? 0 : h0) + h2 + (c[2] ? 0 : h1);
    _kp.copy(_K[1].p).multiplyScalar(1 - h2).addScaledVector(_K[2].p, h2).addScaledVector(_k1.subVectors(_K[2].p, _K[0].p), h0 * s0).addScaledVector(_k1.subVectors(_K[3].p, _K[1].p), h1 * s1);
    _kq.copy(_K[1].q).slerp(_K[2].q, st);
    H.p.lerp(_kp, w); H.q.slerp(_kq, w); H.e.lerp(_k1.copy(_K[1].e).lerp(_K[2].e, st), w); H.c += (_K[1].c + (_K[2].c - _K[1].c) * st - H.c) * w;
  };
  // Something of the gun's carried in the left hand (ob, a child of the gun): placed in the hand just as it will sit in the gun (its seat, on
  // part m) when the hand is at the place `name`
  AP._inHand = function (ob, seat, m, name) {
    var held = this.held, P = this._place(name, _H, _K[0]), h = this.bones.hand_l;
    _kp.copy(seat); if (m !== held) _kp.sub(m.userData.at); _kp.applyMatrix4(m.matrixWorld).sub(P.p); m.getWorldQuaternion(_kw);
    _kq.copy(P.q).invert(); _kp.applyQuaternion(_kq); _kq.multiply(_kw);                               // in the hand
    h.getWorldQuaternion(_kw); _kp.applyQuaternion(_kw).add(h.getWorldPosition(_k1)); _kq.premultiply(_kw);   // in the world
    held.worldToLocal(_kp); held.getWorldQuaternion(_kw).invert(); ob.position.copy(_kp); ob.quaternion.copy(_kq.premultiply(_kw));
  };
  AP._rounds = function (ru) {
    var held = this.held, ud = held.userData, L = ud.load, S = LOAD[L.how], mag = ud.mag, m = (S.open && ud.parts[L.how === 'break' ? 'brk' : 'drum']) || held, was = this._lw == null ? -1 : this._lw, st, rd, i, v = _k3;
    this._lw = ru; if (this.lodLevel || ud._far) return;
    var sp = this.st.speed || 0, yaw = this.root.rotation.y, go = yaw + (this.st.dir || 0);
    if (mag) {
      st = ru < 0 || ru >= S.in ? 1 : ru < S.out ? 1 : ru < S.drop ? 2 : ru < S.fresh ? 0 : 2;       // 1 in the gun, 2 in the hand, 0 gone
      if (L.how === 'rocket' && ru < 0 && this.empty) st = 0;
      if (!st && ru >= 0 && mag.userData.st && S.drop && RP.Items && RP.Items.debris) RP.Items.debris(mag, v.set(Math.sin(go) * sp, L.how === 'pistol' ? -0.6 : -0.2, Math.cos(go) * sp).addScaledVector(_k1.set(Math.cos(yaw), 0, -Math.sin(yaw)), L.how === 'pistol' ? 0 : 0.7));
      if (st === 2) this._inHand(mag, ZERO, held, 'mag'); else { mag.position.set(0, 0, 0); mag.quaternion.identity(); }
      mag.visible = st > 0; mag.userData.st = st; mag.userData.out = ru >= 0 && st !== 1;
    }
    if (L.round) {
      rd = ud.rnd; st = ru < S.fresh ? 0 : ru < S.in ? 2 : ru < (L.how === 'break' ? S.shut[1] : S.in + 0.04) ? 1 : 0;
      if (st && !rd) { rd = ud.rnd = RP.GunModels.round(L.round); held.add(rd); }
      if (rd) {
        rd.visible = st > 0;
        if (st === 2) this._inHand(rd, L.seat, m, 'port');
        else if (st) { _kp.copy(L.seat); if (m !== held) { _kp.sub(m.userData.at).applyQuaternion(m.quaternion).add(m.position); rd.quaternion.copy(m.quaternion); } else rd.quaternion.identity(); rd.position.copy(_kp); }
      }
    }
    // spent cases: thrown up out of the barrels as they drop, shaken out of the drum (ud.bare: already out, the reload was broken off)
    if (S.open && RP.FX && was >= 0) {
      if (L.how === 'break' && was < 0.19 && ru >= 0.19 && !ud.bare) for (i = 0; i < (L.round === 'gl' ? 1 : 2); i++) RP.FX.shell(m.localToWorld(_kp.copy(L.seat).sub(m.userData.at).add(_k1.set(L.round === 'gl' ? 0 : i ? 0.013 : -0.013, 0, -0.02))), v.set(i ? -0.15 : -0.5, 1.2 + Math.random() * 0.4, -1.3).applyAxisAngle(UP, yaw).add(_k1.set(Math.sin(go) * sp, 0, Math.cos(go) * sp)), { k: L.round === 'gl' ? 3.4 : 2.3, c: L.round === 'gl' ? 2 : 1 });
      if (L.how === 'drum' && was < 0.27 && ru >= 0.27 && !ud.bare) for (i = 0; i < 6; i++) RP.FX.shell(m.localToWorld(_kp.set(Math.cos(i) * 0.014 - m.userData.at.x, 0.04 + Math.sin(i) * 0.014 - m.userData.at.y, -0.03 - m.userData.at.z)), v.set((Math.random() - 0.5) * 0.4 + Math.sin(go) * sp, -0.4 - Math.random() * 0.5, (Math.random() - 0.5) * 0.4 + Math.cos(go) * sp), { k: 1.1 });
      if (ru >= S.in) ud.bare = false; else if (ru >= (L.how === 'break' ? 0.19 : 0.27)) ud.bare = true;
    }
  };
  // The parts that move: barrels break open and a drum swings out to load; a slide kicks with every shot and stays back on an empty gun until
  // it is let go; the pump goes with the left hand, the bolt with the right. (Only near guns have parts; further off they are one piece.)
  AP._works = function (dt, ru) {
    var ud = this.held.userData, q = ud.parts, L = ud.load, S = L && LOAD[L.how]; if (!S || ud._far) return;
    this._open = S.open && ru >= 0 ? ramp(ru, S.open[0], S.open[1]) * (1 - ramp(ru, S.shut[0], S.shut[1])) : this._snap ? 0 : M.approach(this._open || 0, 0, 8, dt);
    if (q.brk) q.brk.rotation.x = L.open * this._open;
    if (q.drum) q.drum.rotation.z = -1.4 * this._open;
    if (q.slide) {
      if (ru < 0) this._dry = !!this.empty;
      var kt = this._kickT, z = this._dry && ru < 0.85 ? 1 : ru >= 0 ? ramp(ru, 0.77, 0.84) * (ru < 0.85 ? 1 : 0) : kt < 0.09 ? Math.min(1, kt / 0.012) * (1 - ramp(kt, 0.03, 0.09)) : 0;
      q.slide.position.z = L.pull.z * z;
    }
    if (q.pump) { var pu = this._pump >= 0 ? this._pump / PUMP_DUR : 0; q.pump.position.z = -0.078 * ramp(pu, 0.05, 0.42) * (1 - ramp(pu, 0.52, 0.92)); }
    if (q.bolt) { q.bolt.rotation.z = -0.87 * (this._bLift || 0); q.bolt.position.z = -0.075 * (this._bBack || 0); }
  };
  // the right hand on the bolt: how much of it is there, how far the bolt is lifted and drawn back
  AP._boltAt = function (ru) {
    var L = this.held.userData.load, u = -1; this._bLift = this._bBack = 0;
    if (!L || !L.knob) return 0;
    if (this._bolt >= 0) u = this._bolt / BOLT_DUR; else if (ru >= 0) { var bt = LOAD.mag.bolt; u = (ru - bt[0]) / (bt[1] - bt[0]); }
    if (u <= 0 || u >= 1) return 0;
    this._bLift = ramp(u, 0.22, 0.34) * (1 - ramp(u, 0.66, 0.76)); this._bBack = ramp(u, 0.34, 0.48) * (1 - ramp(u, 0.52, 0.66));
    return ramp(u, 0, 0.22) * (1 - ramp(u, 0.78, 1));
  };
  // where the bolt's knob is (gun frame)
  function knobAt(L, lift, back, out) { var a = -0.87 * lift, c = Math.cos(a), s = Math.sin(a), x = L.knob.x, y = L.knob.y - 0.047; return out.set(x * c - y * s, 0.047 + x * s + y * c, L.knob.z - 0.075 * back); }
  // The support hand on a long gun's handguard (or a pistol's grip). The IK above only places the wrist; turned here
  // so the fingers run under the handguard and up its right side (the curl in _fingers closes them round it), the
  // index finger forward along the barrel and the thumb along its left side. Hand frame: middle_01's offset is the
  // fingers' direction, index_01 minus pinky_01 the across-the-palm one (read off the skeleton, so every body works).
  var _fa = new T.Vector3(), _fb = new T.Vector3(), _fhq = new T.Quaternion();
  function foreHand(a, on, pistol, out) {
    // gun frame: +X its left, +Y up, +Z along the barrel
    // a pistol: the palm flat on the left of the grip over the shooting hand's fingers, the fingers down and forward
    // round the front of it (index finger under the trigger guard), the thumb forward along the frame
    if (pistol) { _fa.set(-0.22, -0.5, 0.84); _fb.set(0, 0.8, 0.6); } else { _fa.set(-0.72, 0.42, 0.4); _fb.set(0, 0.2, 1); }
    return handTurn(leftHand(a.body), _fa, _fb, out).premultiply(on.getWorldQuaternion(_fhq));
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
  var GRIP_BALL = { index: [0.55, 0.75, 0.45], middle: [0.6, 0.8, 0.5], ring: [0.7, 0.85, 0.5], pinky: [0.85, 0.85, 0.5], thumb: [0.35, 0.5, 0.35] };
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
    var ph = !!(this.phone && this.phone.visible);
    var ball = this._left && !this.dead;
    if (this._gripR < 0.01 && this._gripL < 0.01 && this._fistW < 0.01 && !ph && !ball && !(melee && this._twoW > 0.01)) return;
    var rig = handRig(this.body), b = this.bones;
    if (ph) curl(b, rig.r, GRIP_PHONE, 1);
    if (this._gripR > 0.01) curl(b, rig.r, melee ? GRIP_FIST : GRIP_GUN, this._gripR);
    if (this._gripL > 0.01) curl(b, rig.l, GRIP_FORE, this._gripL * (this._curlL == null ? 1 : this._curlL));
    if (this._fistW > 0.01) { curl(b, rig.r, GRIP_FIST, this._fistW); curl(b, rig.l, GRIP_FIST, this._fistW); }
    if (melee && this._twoW > 0.01) curl(b, rig.l, GRIP_FIST, this._twoW);
    if (ball) curl(b, rig.l, GRIP_BALL, 1);
    // the hand bones are children of the arms already placed: refresh what hangs below them
    b.hand_r.updateMatrixWorld(true); b.hand_l.updateMatrixWorld(true);
  };

  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  // out of the world for good. The shapes, the pictures and the guns are shared and stay; each skinned mesh's bone
  // texture is this person's alone, and stays on the graphics card for ever unless it is let go here
  AP.dispose = function () { if (this.root.parent) this.root.parent.remove(this.root); this.meshes.forEach(function (o) { if (o.isSkinnedMesh) o.skeleton.dispose(); }); };

  // ------------------------------------------------------------------ sunglasses
  // two curved lenses, a bridge and the arms back to the ears, set on the body's own eyes (tools/chars measures them)
  var SHADES = {}, shadeMat = null;
  function shades(name) {
    if (SHADES[name]) return SHADES[name];
    var e = TEMPLATES[name].userData.eyes, hw = Math.abs(e[0]), list = [];
    function lens(sx) {
      var g = new T.SphereGeometry(1, 10, 8), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(y), 3) + 1e-6, 1 / 3), r = Math.hypot(x, y) + 1e-6, k = r / q;
        x *= k; y *= k; var X = x * 0.0285 + 0.002, Y = y * (0.0215 - 0.002 * x) - 0.004; if (y > 0) Y *= 0.82;
        p.setXYZ(i, sx * (hw + X), Y, z * 0.0022 + 0.021 - 6 * X * X - 0.12 * Math.max(0, X));
      }
      if (sx < 0) { var ix = g.index.array; for (i = 0; i < ix.length; i += 3) { var t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
      g.computeVertexNormals(); list.push(g);
      var arm = new T.BoxGeometry(0.0035, 0.006, 0.1); arm.rotateY(-sx * 0.1); arm.translate(sx * (hw + 0.037), 0.004, -0.038); list.push(arm);
    }
    lens(1); lens(-1);
    var br = new T.BoxGeometry(Math.max(0.012, 2 * hw - 0.05), 0.004, 0.004); br.translate(0, 0.003, 0.021); list.push(br);
    var geo = RP.B.mergeGeos(list); geo.translate(0, e[1], e[2]);
    return (SHADES[name] = geo);
  }
  // ------------------------------------------------------------------ something to throw, in the left hand
  // in the fingers' curl, its long side along the knuckles; null: it has left the hand, or has been put away
  var BALL_AT = [0.86, 0.04, 0.004];
  AP.holdLeft = function (id) {
    if ((this._leftId || null) === (id || null)) return; this._leftId = id || null;
    if (this._left && this._left.parent) this._left.parent.remove(this._left); this._left = null;
    var hand = this.bones.hand_l, m = id && hand && RP.Weapons.model(id); if (!m) return;
    var g = palmOf(this.body, 'l'); hand.add(m); this._left = m;
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(g.fd, g.kn).normalize(), g.fd, g.kn));
    m.position.copy(g.fd).multiplyScalar(g.len * BALL_AT[0]).addScaledVector(g.palm, BALL_AT[1]).addScaledVector(g.kn, BALL_AT[2]);
  };
  // ------------------------------------------------------------------ a phone in the hand (calls and texting)
  // flat on the palm along the fingers, the screen away from it; there while the clip that wants it shows
  var PHONES = { phone: 'r', text: 'r', textF: 'r' }, phoneGeo = null, phoneMat = null;
  AP._phone = function () {
    var want = null, i, o;
    if (this.lodLevel < 2 && !this.held && !this.dead && this._mW < 0.4) for (i = 0; i < this._ovs.length; i++) { o = this._ovs[i]; if (PHONES[o.c.name] && o.w > 0.55) want = PHONES[o.c.name]; }
    if (!want) { if (this.phone) this.phone.visible = false; return; }
    var hand = this.bones['hand_' + want]; if (!hand) return;
    if (!this.phone) {
      if (!phoneGeo) {
        var box = new T.BoxGeometry(0.072, 0.148, 0.009), scr = new T.PlaneGeometry(0.066, 0.138); scr.translate(0, 0, 0.0048);
        phoneGeo = [box, scr]; phoneMat = [new T.MeshStandardMaterial({ color: RP.col('#15161a'), roughness: 0.35, metalness: 0.4 }), new T.MeshBasicMaterial({ color: RP.col('#9fc4e8') })];
      }
      this.phone = new T.Group(); this.phone.add(new T.Mesh(phoneGeo[0], phoneMat[0]), new T.Mesh(phoneGeo[1], phoneMat[1]));
    }
    if (this.phone.parent !== hand) {
      var g = palmOf(this.body, want); hand.add(this.phone);
      _hv2.copy(g.fd); _hw2.crossVectors(_hv2, g.palm).normalize();
      this.phone.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(_hw2, _hv2, g.palm));
      this.phone.position.copy(g.fd).multiplyScalar(g.len * PHONE_AT[0]).addScaledVector(g.palm, PHONE_AT[1]).addScaledVector(g.kn, PHONE_AT[2]);
    }
    this.phone.visible = true;
  };
  var PHONE_AT = [0.98, 0.03, 0.004];
  // a hand's own directions (in its bone's frame): along the fingers, across the knuckles to the index, out of the palm
  function palmOf(body, side) {
    var tb = {}; TEMPLATES[body].traverse(function (o) { if (o.isBone) tb[o.name] = o; });
    var fd = tb['middle_01_' + side].position.clone(), kn = tb['index_01_' + side].position.clone().sub(tb['pinky_01_' + side].position), len = fd.length(); fd.normalize();
    kn.addScaledVector(fd, -kn.dot(fd)).normalize();
    return { fd: fd, kn: kn, len: len, palm: new T.Vector3().crossVectors(kn, fd).normalize().multiplyScalar(side === 'l' ? -1 : 1) };
  }

  function addShades(a) {
    if (!a.bones.Head || !TEMPLATES[a.body].userData.eyes) return;
    var hb = null; TEMPLATES[a.body].traverse(function (o) { if (o.name === 'Head') hb = o; }); TEMPLATES[a.body].updateMatrixWorld(true);
    var q = hb.getWorldQuaternion(new T.Quaternion()).invert();
    shadeMat = shadeMat || new T.MeshStandardMaterial({ color: RP.col('#0b0b0d'), roughness: 0.18, metalness: 0.1 });
    var m = new T.Mesh(shades(a.body), shadeMat); m.quaternion.copy(q); a.bones.Head.add(m);
    m.userData.lods = [1, 1, 0]; a.meshes.push(m);
  }

  C.spawn = function (kind, opts) {
    opts = opts || {}; if (!KINDS[kind]) kind = 'sentry';
    var a = new Actor(kind, opts);
    if (Math.random() < (a.def.shades || (a.def.civ ? 0.3 : 0))) addShades(a);
    return a;
  };
  C.KINDS = KINDS; C.BODIES = BODIES;
})();
