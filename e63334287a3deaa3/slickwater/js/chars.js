/*
 * Characters (RP.Chars): loads the rigged people and moves them with the motion library (RP.Anim, js/anim.js).
 *
 * Assets (assets/people; licences in credits/people.md): the cast, the Bastion's guards, City Patrol, robbers and 44 New
 * Yorkers, one GLB each, made by tools/people, all on one 67-joint skeleton; and the motion library from Agent 00X
 * (anim.json + anim.pack). BODIES says who there is, KINDS which bodies a kind of person may have. Only some are there at
 * the start; the rest come while the game runs (C.need asks for some at once), and a kind that is not there yet is a New Yorker until it is.
 *
 * Actor (1 unit = 1 m, feet at the origin, facing +Z, +X is the character's left):
 *   a.root                           Group to place in the world (position = feet, rotation.y = yaw)
 *   a.drive(st)                      the locomotion input, once per frame:
 *       st.speed (m/s along the ground), st.dir (move direction relative to facing, rad, +left),
 *       st.strafe (0..1: facing the aim while moving any way vs. turning to the way of travel), st.ready (0..1: weapon or
 *       fists up, so the knees bend), st.stealth (0..1: crouched), st.sprint (0..1), st.turnRate (rad/s), st.accel
 *       (m/s^2 forward, for lean), st.want (m/s they mean to reach; optional: a run then starts with a lean and a push)
 *   a.setIdle(name|null, fade)       what someone does standing or squatting still: null (their own way of standing),
 *                                    'chat' (talk, listen, phone: see CHAT), 'cower', 'hide' (down behind low cover) ...
 *   a.setUpper(name|null, fade)      what the hands do with the weapon: holdRifle (low ready), sprintRifle (port arms),
 *                                    aimIdle / crouchAim (shouldered), aimPistol, holdPistol (both hands, low), null
 *   a.playUpper(name, {speed})       fire / firePistol / fireCrouch (recoil), boltCycle, throw
 *   a.playFull(name, {speed, fade, hold, loop}) a whole-body clip (get-ups, hit, stagger, takedown, sitIdle ...)
 *   a.move(name, {speed, side, w, stack}) a move on top of everything (punches, kicks, melee swings, roll, dodge, jump,
 *                                    land, climb, get-up, draw, holster, pick-up, swim ...): see MOVES; C.MOVES[name]
 *                                    .dur and .hit (the hit window, s) are what the combat code times blows by
 *   a.strikeAt                       while a blow is on its way: the point (world) the hand or foot should land on
 *   a.setAim(pitch, yaw)             aim offset over the spine, neck and head (rad; yaw +left)
 *   a.hold(weaponObject|null)        a weapon in the right hand (barrel +Z, up +Y, origin at the grip; userData.gripL
 *                                    is where the left hand holds a long gun)
 *   a.flinch(dirX, dirZ, k, part, point)   a quick hit reaction: world direction the hit came FROM, 'head' 'torso' 'arm' 'leg', where it landed
 *   a.die({...})                     falls: the clip that suits the way he was hit and moving, bent to the room there is
 *   a.update(dt)                     advance (once per rendered frame, after drive)
 *   a.say(seconds|text, mood), a.setMood(name, k) or a.mood(...), a.lookAt(point|null) or a.look(...)   the face (js/faces.js)
 *   a.wear({ outfit, mask, hat, glasses }) clothes, masks and disguises (js/wear.js)
 *   a.act(name), a.carry(what), a.gait(style), a.startle()   what they do, hold, how they walk (js/motion.js)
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
  var OWN = 'assets/people/', ASSETS = '../blacktie/assets/', VERSION = '14', ANIM_VERSION = '2', MOVES_VERSION = '2', ROLES_VERSION = '6';
  var TEMPLATES = {};

  // ------------------------------------------------------------------ who is who
  // A body is one GLB made by tools/chars: the whole person on one texture atlas (one draw call), the hair cards, and
  // two far versions that share the full one's vertices. A kind of person is one or more bodies, so two sentries side
  // by side are often two different men; the guests' clothes also take one of a few tints (`tints`: a body's own).
  var BODIES = {
    // Grand Burglary's own people (tools/people): a body, a head made from an invented face, and the shapes that move it
    mara: { own: 1, fem: true, late: true }, jonah: { own: 1, late: true },          // (the one you are comes before the title: C.first)
    odell: { own: 1, late: true }, nell: { own: 1, fem: true, late: true }, dov: { own: 1, late: true, wear: { glasses: 'clear' } }, fenn: { own: 1, fem: true, late: true }, hale: { own: 1, late: true }, marlow: { own: 1, fem: true, late: true },
    // the Bastion's guards; City Patrol; robbers
    sentry: { own: 1, late: true }, sentry2: { own: 1, fem: true, late: true }, enforcer: { own: 1, late: true }, marksman: { own: 1, late: true }, elite: { own: 1, shades: 1, late: true },
    patrol1: { own: 1, late: true, wear: { hat: 'patrol' } }, patrol2: { own: 1, late: true }, patrolf: { own: 1, fem: true, late: true, wear: { hat: 'patrol' } }, rob1: { own: 1, late: true }, rob2: { own: 1, fem: true, late: true },
    // people at work (tools/people/who.py, JOBS): doormen stand at their doors (js/idlers.js), the others are now and then among the passers-by
    door1: { own: 1, late: true, job: 1, wear: { hat: 'door' } }, door2: { own: 1, late: true, job: 1, wear: { hat: 'door' } },
    scrubsm: { own: 1, late: true, civ: true, ny: 1, job: 1, tints: [null] }, scrubsf: { own: 1, fem: true, late: true, civ: true, ny: 1, job: 1, tints: [null] }, medicm: { own: 1, late: true, civ: true, ny: 1, job: 1, tints: [null] }, medicf: { own: 1, fem: true, late: true, civ: true, ny: 1, job: 1, tints: [null] },
    build1: { own: 1, late: true, civ: true, ny: 1, job: 1, tints: [null], wear: { hat: 'hard' } }, build2: { own: 1, late: true, civ: true, ny: 1, job: 1, tints: [null], wear: { hat: 'hard', color: '#e2b32c' } }, parks1: { own: 1, late: true, civ: true, ny: 1, job: 1, tints: [null], wear: { hat: 'cap', color: '#24402a' } },
    // other clothes for Mara and Jonah (js/wear.js): fetched when they are first put on
    mara_suit: { own: 1, fem: true, ask: 1 }, mara_guard: { own: 1, fem: true, ask: 1 }, mara_works: { own: 1, fem: true, ask: 1 }, jonah_suit: { own: 1, ask: 1 }, jonah_guard: { own: 1, ask: 1 }, jonah_works: { own: 1, ask: 1 }
  };
  var KINDS = {
    mara: ['mara'], jonah: ['jonah'], odell: ['odell'], nell: ['nell'], dov: ['dov'], fenn: ['fenn'], hale: ['hale'], marlow: ['marlow'],
    agent: ['mara'], sentry: ['sentry', 'sentry2'], enforcer: ['enforcer'], elite: ['elite'], marksman: ['marksman'], patrol: ['patrol1', 'patrol2', 'patrolf'], robber: ['rob1', 'rob2'], doorman: ['door1', 'door2'], nurse: ['scrubsm', 'scrubsf'], medic: ['medicm', 'medicf'], builder: ['build1', 'build2'], gardener: ['parks1'],
    guest: [], party: [], waiter: []                                         // New Yorkers: filled below, and as they arrive
  };
  // New Yorkers (tools/people/who.py, NY): 25 men and 19 women. Four small ones come with the game; the rest arrive while it runs, a different
  // handful each time, as many as the machine has room for (each is some 3 MB of pictures on the graphics card where they can be packed, js/squeeze.js, and 12 where not).
  var FIRST = ['nym06', 'nyf13', 'nym09', 'nyf04'], ROOM = { low: 6, medium: 22, high: 44 }, ROOMY = { low: 14, medium: 40, high: 44 }, PHONE = { low: 10, medium: 24, high: 40 };
  (function () { for (var i = 1; i <= 44; i++) { var f = i > 25, n = (f ? 'nyf' : 'nym') + ('0' + (f ? i - 25 : i)).slice(-2); BODIES[n] = { own: 1, civ: true, fem: f, ny: 1, late: FIRST.indexOf(n) < 0, tints: [null] }; } })();
  KINDS.guest = KINDS.party = KINDS.waiter = FIRST.slice();
  var TINTS = [null, '#c9d6e8', '#ead9c4', '#b9b4ae', '#d8c0bd'];

  // ------------------------------------------------------------------ loading
  function addScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src)); }; document.head.appendChild(s); });
  }
  // a body's file as it comes, asked for before anything can read it: those of the first picture are on their way while the decoder and the main thread are still busy
  function file(name, prog) {
    var url = (BODIES[name].own ? OWN : ASSETS) + name + '.glb?v=' + VERSION;
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then(function (b) { prog(name, b.byteLength, b.byteLength); return b; });
  }
  function loadGLB(name, prog, got) {
    return new Promise(function (res, rej) {
      var l = new T.GLTFLoader(); if (window.MeshoptDecoder) l.setMeshoptDecoder(window.MeshoptDecoder); if (RP.Squeeze) l.register(RP.Squeeze.model({ low: !!RP.R.q && !RP.R.q.shadow, small: BODIES[name].ny || BODIES[name].job || /^patrol/.test(name) ? 256 : 0 }));     // (small: crowd.js draws these from far off)
      (got || file(name, prog)).then(function (b) { l.parse(b, BODIES[name].own ? OWN : ASSETS, res, rej); }).catch(rej);
    });
  }
  // phones take the pictures at half size: a quarter of the memory, and nobody can tell on a screen that small (squeeze.js does it as it reads them; this is for a browser where it can't)
  function halve(tex) {
    var im = tex && tex.image; if (!im || !window.createImageBitmap || !im.width) return Promise.resolve();
    return createImageBitmap(im, { resizeWidth: im.width >> 1, resizeHeight: im.height >> 1, resizeQuality: 'medium', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      .then(function (b) { if (im.close) im.close(); tex.image = b; tex.needsUpdate = true; }).catch(function () {});
  }
  C.load = function (onProgress) {
    if (C._p) return C._p;
    var files = Object.keys(BODIES).filter(function (n) { return !BODIES[n].late && !BODIES[n].ask; }), seen = {}, totals = { anim: 3.4e5 }; files.push(C.first()); if (!C._late) lateOnes(); files.forEach(function (n) { totals[n] = 2.5e5; });
    function prog(n, a, b) { seen[n] = a; if (b) totals[n] = b; var x = 0, y = 0; for (var k in totals) { x += Math.min(seen[k] || 0, totals[k]); y += totals[k]; } if (onProgress) onProgress(Math.min(0.99, x / y)); }
    var got = files.map(function (n) { if (TEMPLATES[n]) return null; var f = file(n, prog); f.catch(function () {}); return f; }), moves = A.load(OWN + 'anim.pack', ANIM_VERSION, function (a, b) { prog('anim', a, b); }), roles = A.more(OWN + 'roles.pack', ROLES_VERSION).catch(function (e) { C.info.errors.push(String(e)); }); moves.catch(function () {});   // (what fails is told below)
    C._p = (window.MeshoptDecoder ? Promise.resolve() : RP.retry(function () { return addScript(ASSETS + 'lib/meshopt_decoder.js'); })).then(function () { return window.MeshoptDecoder && MeshoptDecoder.ready; })
      .then(function () {
        return Promise.all(files.map(function (n, i) { return TEMPLATES[n] || loadGLB(n, prog, got[i]).then(function (g) { return template(n, g); }); }).concat([moves, roles]));
      }).then(function () {
        setupLib();
        C.info.loaded = true; for (var k in seen) C.info.bytes += seen[k];
        return C;
      }).catch(function (e) { C._p = null; C.info.errors.push(String(e && e.message || e)); throw e; });   // (asked again: js/sys.js soon)
    return C._p;
  };

  // who you are when the game starts, by the save
  C.first = function () { var w = RP.save && RP.save.you && RP.save.you.who; return w === 'mara' ? 'mara' : 'jonah'; };
  // Everybody else comes once the title is up, one after the other (RP.sys.later, each as 'people:nell'): more ways of moving, the other one of the
  // two, more of the crowd, the named ones, City Patrol, robbers, the guards. Who is asked for sooner comes at once: RP.Chars.need('nell', 'patrol')
  // gives a Promise for those kinds (or bodies); a mission, or anything that knows a moment before, asks for its people and waits. Nobody is ever a
  // box or missing: whoever is put into the world too early is a New Yorker, and turns into who they are when that body is here (Actor, _awaits).
  var ASKED = {};
  function bring(n) { return loadGLB(n, function () {}).then(function (g) { return TEMPLATES[n] || template(n, g); }); }
  C.fetch = function (n) {
    if (TEMPLATES[n]) return Promise.resolve(n);
    return ASKED[n] || (ASKED[n] = C.load().then(function () { return TEMPLATES[n] || bring(n); }).then(function () { ASKED[n] = null; return n; }, function (e) { ASKED[n] = null; throw e; }));     // (at once, beside whatever else is on its way)
  };
  C.need = function () { var L = []; [].concat.apply([], arguments).forEach(function (k) { L = L.concat(KINDS[k] && k !== 'guest' && k !== 'party' && k !== 'waiter' ? KINDS[k] : BODIES[k] ? [k] : []); }); return Promise.all(L.map(C.fetch)); };
  // The shapes of a face (a blink, a smile: 19 of them) come with a number for every vertex, though a blink moves only the lids: two thirds of all the memory
  // the people took. Kept here is only what moves, as finely as it is in the file (16384ths of a metre). three.js reads it when a face is first drawn and
  // makes a picture for the card from it, four bytes a number, and would keep a copy of that too: halfway() gives the card two bytes and keeps nothing.
  var SHAPES = {};
  function sparse(g) {
    var P = g.morphAttributes.position, Q = g.morphAttributes.normal, N = g.attributes.position.count, most = 0;
    function read(at, a, n, k) { var i = 0; return { itemSize: 3, normalized: false, isBufferAttribute: true, name: at.name, count: n ? a.ix[n - 1] + 1 : 0, sparse: a,
      seek: function (v) { var ix = a.ix; if (i >= n || ix[i] > v) i = 0; if (ix[i] < v && ix[i + 1] < v) { var lo = i, hi = n; while (lo < hi) { var m = lo + hi >> 1; if (ix[m] < v) lo = m + 1; else hi = m; } i = lo; } else if (ix[i] < v) i++; return i < n && ix[i] === v ? i * 3 : -1; },
      getX: function (v) { var j = this.seek(v); return j < 0 ? 0 : k[j] * this.unit; }, getY: function (v) { var j = this.seek(v); return j < 0 ? 0 : k[j + 1] * this.unit; }, getZ: function (v) { var j = this.seek(v); return j < 0 ? 0 : k[j + 2] * this.unit; }, getW: function () { return 0; } }; }
    var A = [], B = [];
    P.forEach(function (p, s) {
      var q = Q && Q[s], list = [], i, c; for (i = 0; i < N; i++) if (Math.abs(p.getX(i)) + Math.abs(p.getY(i)) + Math.abs(p.getZ(i)) > 1e-5 || q && Math.abs(q.getX(i)) + Math.abs(q.getY(i)) + Math.abs(q.getZ(i)) > 0.012) list.push(i);
      var n = list.length, a = { ix: new Uint16Array(list), p: new Int16Array(n * 3), n: new Int8Array(n * 3) }; most += n;
      for (i = 0; i < n; i++) { var v = list[i], u = [p.getX(v), p.getY(v), p.getZ(v)], w = q ? [q.getX(v), q.getY(v), q.getZ(v)] : [0, 0, 0]; for (c = 0; c < 3; c++) { a.p[i * 3 + c] = Math.round(u[c] * 16384); a.n[i * 3 + c] = Math.round(w[c] * 127); } }
      var x = read(p, a, n, a.p); x.unit = 1 / 16384; A.push(x); if (q) { x = read(q, a, n, a.n); x.unit = 1 / 127; B.push(x); }
    });
    g.morphAttributes.position = A; if (Q) g.morphAttributes.normal = B; var most3 = RP.R.renderer.capabilities.maxTextureSize, w = N * (Q ? 2 : 1), h = 1; if (w > most3) { h = Math.ceil(w / most3); w = most3; }
    SHAPES[w + ' ' + h + ' ' + A.length] = 1; halfway();
  }
  function halfway() {
    var D = T.DataArrayTexture.prototype; if (halfway.on || !T.DataUtils) return; halfway.on = true; var old = Object.getOwnPropertyDescriptor(T.Texture.prototype, 'needsUpdate');
    Object.defineProperty(D, 'needsUpdate', { configurable: true, set: function (v) {
      var im = this.image, t = this; if (v && im && im.data instanceof Float32Array && this.type === T.FloatType && SHAPES[im.width + ' ' + im.height + ' ' + im.depth]) {
        var full = im.data, half = null; t.type = T.HalfFloatType;
        t.image = { width: im.width, height: im.height, depth: im.depth, get data() { if (!half && full) { half = new Uint16Array(full.length); for (var i = 0; i < full.length; i++) if (full[i]) half[i] = T.DataUtils.toHalfFloat(full[i]); full = null; } return half || new Uint16Array(this.width * this.height * this.depth * 4); } };     // (asked again only if the card lost everything: then a face stays still)
        t.onUpdate = function () { t.onUpdate = null; half = full = null; };
      }
      old.set.call(this, v);
    } });
  }
  C.has = function (kind) { return (KINDS[kind] || [kind]).every(function (n) { return !!TEMPLATES[n]; }); };
  function lateOnes() {
    var all = Object.keys(BODIES).filter(function (n) { return BODIES[n].late && n !== C.first(); }), ny = all.filter(function (n) { return BODIES[n].ny; }), i, j, x, P = [];
    for (i = ny.length - 1; i > 0; i--) { j = Math.random() * (i + 1) | 0; x = ny[i]; ny[i] = ny[j]; ny[j] = x; }
    ny.length = Math.min(ny.length, Math.max(0, ((RP.Squeeze && RP.Squeeze.can() ? RP.touch ? PHONE : ROOMY : ROOM)[RP.R.qname] || 22) - FIRST.length)); if (C.only) ny = C.only.filter(function (n) { return BODIES[n] && BODIES[n].ny && BODIES[n].late; });
    C.coming = ny.slice();      // (js/crowd.js keeps room for these, not for all 44)
    function put(n, rank) { P.push(RP.sys.later('people:' + n, function () { return C.fetch(n).catch(function (e) { C.info.errors.push(n); console.error('[people] ' + n, e); }); }, rank)); }
    P.push(RP.sys.later('moves', function () { return A.more(OWN + 'moves.pack', MOVES_VERSION, true).catch(function (e) { C.info.errors.push(String(e)); }); }, 4));
    ny.forEach(function (n, i) { put(n, i < 6 ? 5 : 20); });
    all.forEach(function (n) { if (!BODIES[n].ny) put(n, n === 'mara' || n === 'jonah' ? 4 : /^patrol/.test(n) ? 40 : /^door/.test(n) ? 42 : /^rob/.test(n) ? 45 : RP.Talk && RP.Talk.NAMES && RP.Talk.NAMES[n] || 'odell nell dov fenn hale marlow'.indexOf(n) >= 0 ? 30 : 60); });
    C._late = Promise.all(P);
  }
  C.loadLate = function () { return C.load().then(function () { return C._late; }); };

  // which meshes of a body are drawn. The finest one casts no shadow itself: the next one (LOD1, a fifth of the triangles) is there
  // as well, on layer 2, which only the sun's shadow camera sees (render.js)
  C.LEAN = true;
  C.show = function (meshes, lvl) {
    for (var i = 0; i < meshes.length; i++) { var m = meshes[i], L = m.userData.lods, sh = C.LEAN && !lvl && m.name === 'LOD1' && m.castShadow && RP.R.q && RP.R.q.shadow > 0; m.visible = !!L[lvl] || sh; if (m.name === 'LOD1') m.layers.set(sh ? 2 : 0); }
  };

  // the library was baked on a skeleton whose hips stand 0.896 m up; every body scales its hip motion by its own
  var REF_PELVIS = 0.8961;
  function template(name, g) {
    var root = g.scene, u = root.userData, low = RP.R.q && !RP.R.q.shadow, jobs = [], done = [];
    root.traverse(function (o) {
      if (o.name === 'Armature') { u.h = o.userData.h; u.eyes = o.userData.eyes; u.coat = o.userData.coat; u.tones = o.userData.tones; if (BROWS[name]) u.brow = new T.Vector3(0, u.h - 0.112 + 0.021, BROWS[name]); }
      if (o.isBone && o.name === 'pelvis') u.sc = o.position.z / REF_PELVIS;
      if (!o.isMesh) return;
      var hair = /^Hair/.test(o.name), L = /^LOD(\d)/.exec(o.name);
      o.castShadow = !hair && !(C.LEAN && /^(Body|Face)/.test(o.name)); o.receiveShadow = true;
      o.userData.lods = /^HairT?1$/.test(o.name) ? [0, 1, 1] : hair ? (BODIES[name].own ? [1, 0, 0] : [1, 1, 0]) : L ? [0, +(L[1] === '1'), +(L[1] === '2')] : [1, 0, 0];
      // three.js culls a skinned mesh by a sphere of its own, measured once from the first pose it is drawn in: a roll
      // then showed a bald head. One sphere that holds any pose does for every mesh.
      o.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.5); o.boundingSphere = o.geometry.boundingSphere.clone();
      if (o.geometry.morphAttributes.position) sparse(o.geometry);
      if (o.name === 'Face') { o.material = o.material.clone(); o.material.defines = Object.assign({}, o.material.defines, { ROUND_EYE: 1 }); } if (hair && BODIES[name].own) { o.material = strandsOf(o.userData.hair || rootHair(root), /^HairT/.test(o.name) ? null : under(root) || rootHair(root, 'fur')); return; }
      var m = o.material; if (done.indexOf(m) >= 0) return; done.push(m);
      if (low) { m.normalMap = null; if (!m.map.userData.packed && jobs.indexOf(m.map) < 0) jobs.push(m.map); }
      m.map.anisotropy = low ? 2 : 6; if (m.normalMap) m.normalScale.set(1, 1);
      if (BODIES[name].own) { m.userData.scalp = scalpOf(root, rootHair(root)); shadeOwn(m, hair, u); } else if (hair) shadeHair(m); else shade(m);
    });
    TEMPLATES[name] = root; if (BODIES[name].ny && KINDS.guest.indexOf(name) < 0) KINDS.guest.push(name);
    ready(root); return Promise.all(jobs.map(halve));
  }
  // The card needs a program for every way of drawing something (skin, strands, curls, a pack, hair under a hat), and building one when it is first seen
  // is a hitch. So each is built as its body arrives, beside the game, before anybody can be seen in it. C.also (wear.js) names what is put on later.
  var WAITING = [], open = false, BUILT = {};
  function ready(root) {
    if (!open) { WAITING.push(root); return; } var g = new T.Group(), R = RP.R, r = R.renderer, was;
    function put(o, m) { var k = m.customProgramCacheKey() + (o.geometry.morphAttributes.position ? 'm' : ''); if (BUILT[k]) return; BUILT[k] = 1; var c = new T.SkinnedMesh(o.geometry, m); c.skeleton = o.skeleton; c.receiveShadow = true; g.add(c); }
    root.traverse(function (o) { if (o.isSkinnedMesh) { put(o, o.material); if (C.also) C.also(o).forEach(function (m) { put(o, m); }); } });
    if (!g.children.length) return; was = r.getRenderTarget();
    try { if (R.post) r.setRenderTarget(R.post.hdr); r.compile(g, R.camera, R.scene); } catch (e) { console.warn(e); } r.setRenderTarget(was);
  }
  C.readyLooks = function () { open = true; WAITING.splice(0).forEach(ready); };     // (once all lights are there: a program is made for their number)

  // Every material a person wears or is made of goes through here: see-through in front of the camera (js/through.js), and an end to how much lamplight a
  // person takes. Lamps, shops and headlights add up without one (js/night.js), and two metres before a car a face was a white patch without eyes. Up to
  // `x` the light stays as it is, what is over that is pressed together and never passes `y`. By day this does nothing: the lamps' light is on its own here
  C.LAMPS = { value: new T.Vector2(2.2, 4.4) };
  C.lit = function (m, crowd, held) {      // (held: a thing in a hand, whose place says nothing about where its owner stands, so never see-through)
    var was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      was.call(this, sh, r); sh.uniforms.uLampMax = C.LAMPS;
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.split('cityLamps(').join('manLamps('))
        .replace('void main() {', '#ifdef USE_FOG\nuniform vec2 uLampMax; vec3 manLamps(vec3 p, vec3 n) { vec3 c = cityLamps(p, n); float l = max(c.r, max(c.g, c.b)), w = uLampMax.y - uLampMax.x; return l > uLampMax.x ? c * ((uLampMax.x + w * (1.0 - exp((uLampMax.x - l) / w))) / l) : c; }\n#endif\nvoid main() {');
    };
    m.customProgramCacheKey = function () { return key.call(this) + '-l'; }; return held ? m : RP.Through.on(m, crowd);
  };
  // How a person is shaded. The mesh carries what each part is made of (`_mat`: skin, gloss, eyeball, cloth that takes a
  // tint). Skin gets a little sheen and a warm edge where the light falls off, so a face does not look like painted
  // plastic; cloth a soft sheen in the sky's colour where it turns away from the eye, so a black suit keeps its shape
  // (lapels, sleeves, the line of the back) instead of being one dark cut-out; shoes, belts and visors their shine.
  function shade(m) {
    m.metalness = 0; m.roughness = 1; if (!m.userData.tint) m.userData.tint = { value: new T.Color(1, 1, 1) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = RP.R.rimU; sh.uniforms.uTint = m.userData.tint;
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = 'uniform vec3 uRim; uniform vec3 uTint; varying vec4 vMat;\n' + sh.fragmentShader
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
          '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * cloth * 0.55; }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = mix(0.25, 1.0, max(max(vMat.x, vMat.z), vMat.y));');
    };
    m.customProgramCacheKey = function () { return 'rp-person'; }; C.lit(m);
  }
  // Our own people. `_mat` is skin, gloss, wet (an eyeball), and the last number means `thin` on skin (ears, nostrils) and
  // `takes a tint` on cloth. Skin: light goes in and comes out a little further on, the red furthest, so the edge between
  // light and shade is soft and warm rather than a hard grey line, and an ear with the sun behind it glows.
  // dyes what has the colour of the jacket (tools/people/coat.py), light and dark in it as they were; the shirt in it, a print and the trousers stay. White: nothing
  C.DYE = 'vec3 dye(vec3 c, vec3 to, vec4 coat, float k, float y) { if (k < 0.01 || min(to.r, min(to.g, to.b)) > 0.99) return c; float wide = step(9.0, coat.w), low = coat.w - 10.0 * wide, l = dot(c, vec3(0.3333)) + 0.012, l0 = dot(coat.rgb, vec3(0.3333)) + 0.012; float d = distance((c + 0.004) / l, (coat.rgb + 0.004) / l0) * 0.55 + 0.55 * abs(sqrt(l) - sqrt(l0)); return mix(c, to * clamp(l / l0, 0.25, 1.9), k * (1.0 - smoothstep(0.24, 0.31, d * (1.0 - 0.55 * wide))) * smoothstep(low - 0.006, low + 0.006, y + 0.01)); }\n';
  var OWNLIT = T.ShaderChunk.lights_physical_pars_fragment.replace('directSpecular += irradiance * specularBRDF', 'directSpecular += dotNL * directLight.color * min(specularBRDF, vec3(2.5))').replace(/vec3 irradiance = dotNL \* directLight\.color;/, [
    'vec3 irradiance = dotNL * directLight.color;',
    '#ifdef OWN_SKIN',
    ' if (vMat.x > 0.01) { float nl = dot(geometryNormal, directLight.direction); vec3 sw = vec3(0.38, 0.17, 0.10) * vMat.x * smoothstep(-0.05, 0.22, nl), k = clamp((nl + sw) / (1.0 + sw), 0.0, 1.0); irradiance = k * k * (1.0 + sw * 0.4) / max(k, 0.0001) * directLight.color;',
    '  float back = 0.5 * pow(clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0), 3.0) * vMat.w * vMat.x; irradiance += back * vec3(0.9, 0.22, 0.10) * directLight.color; }',
    '#endif',
    '#ifdef OWN_HAIR',
    ' { float nl = dot(geometryNormal, directLight.direction); irradiance = clamp((nl + 0.35) / 1.35, 0.0, 1.0) * directLight.color; vec3 hv = normalize(directLight.direction + geometryViewDir);',
    '  vec3 t1 = normalize(hairT + geometryNormal * 0.10), t2 = normalize(hairT - geometryNormal * 0.16); float a = dot(t1, hv), b = dot(t2, hv), s1 = pow(sqrt(max(0.0, 1.0 - a * a)), 130.0), s2 = pow(sqrt(max(0.0, 1.0 - b * b)), 26.0);',
    '  float lit = smoothstep(-0.05, 0.5, nl) * vMat.x * vMat.x;', '#ifdef DULL', '  lit *= DULL;', '#endif', '  reflectedLight.directSpecular += directLight.color * lit * (s1 * 0.10 * vec3(1.0) + s2 * (0.34 * hairC + vec3(0.034, 0.029, 0.025))); }',
    '#endif'].join('\n')).split('directLight.color').join('lampC').replace('vec3 irradiance = dotNL * lampC;', 'float lampL = dot(directLight.color, vec3(0.3, 0.55, 0.15)), lampS = 1.0 - min(directLight.color.b, directLight.color.r) / max(max(directLight.color.r, directLight.color.b), 1e-4); vec3 lampC = mix(directLight.color, vec3(lampL * 1.04, lampL, lampL * 0.94), 0.62 * smoothstep(0.30, 0.62, lampS)); vec3 irradiance = dotNL * lampC;');
  // (a street lamp's light is so yellow that skin in it is orange on a screen; an eye that stands in that street gets used to it, so people are lit by a paler one)
  var PORE = null;
  function pores() {                                                     // a small tile of skin close up: pores and fine creases, as a normal map
    if (PORE) return PORE; var N = 128, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), i, x, y, r = M.rng ? M.rng(7) : Math.random;
    for (i = 0; i < 420; i++) { var cx = r() * N, cy = r() * N, s = 1.1 + r() * 1.5, a = 0.5 + r() * 0.7; for (y = -5; y <= 5; y++) for (x = -5; x <= 5; x++) h[((Math.floor(cy) + y + N) % N) * N + (Math.floor(cx) + x + N) % N] -= a * Math.exp(-(x * x + y * y) / (s * s)); }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) { i = y * N + x; var gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[i * 4] = 128 - gx * 70; d[i * 4 + 1] = 128 - gy * 70; d[i * 4 + 2] = 128 + h[i] * 60; d[i * 4 + 3] = 255; }
    PORE = new T.DataTexture(d, N, N, T.RGBAFormat); PORE.wrapS = PORE.wrapT = T.RepeatWrapping; PORE.generateMipmaps = true; PORE.minFilter = T.LinearMipmapLinearFilter; PORE.magFilter = T.LinearFilter; PORE.anisotropy = 4; PORE.needsUpdate = true; return PORE;
  }
  // the scalp painted on the head, where long hair lies over it: the hair's own colour without a shine, or the coarser heads show it as a pale cap with corners
  // The hairline: the scalp's paint ended in one hard line across the forehead. Near its edge it is broken up into single hairs with skin between them.
  // How near the edge is comes from the same picture seen small (a level where one point is about a centimetre of head)
  var THINEDGE = ['', 'float streak(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }',
    'float thinEdge(vec2 uv, vec3 toP, out vec3 skin) { float w = float(textureSize(map, 0).x), l = max(0.0, log2(w / 128.0)); vec3 c = textureLod(map, uv, l).rgb; float k = dot(c - uSkinC, toP) / max(dot(toP, toP), 0.002), s = 0.7 * streak(uv * vec2(1500.0, 170.0)) + 0.3 * streak(uv * vec2(420.0, 60.0) + 7.0); skin = clamp((c - k * uPaintC) / max(1.0 - k, 0.2), uSkinC * 0.8, uSkinC * 1.7); return smoothstep(-0.16, 0.16, k - 0.44 - 0.36 * s); }'].join('\n');
  function scalpOf(root, hex) { var c = RP.col(hex); return new T.Vector4(c.r * 0.7, c.g * 0.7, c.b * 0.7, under(root) ? 1 : 0); }
  // (how far a point is painted: where its colour lies between this one's skin and the paint, build.py's tones. The picture's fourth number can't say it, squeeze.js drops that)
  // Eyebrows that met over the nose in one dark bar (it is in the faces' own pictures): how much of the skin comes back between them, from 0 to 1
  var BROWS = C.BROWS = { nym23: 1, nym15: 1, nym09: 1, nym04: 0.85, nyf17: 0.85, nym10: 0.8, nym25: 0.8 };
  function shadeOwn(m, hair, u) {
    var to = u.tones || [1, 1, 1, 0, 0, 0], skinC = new T.Vector3(to[0], to[1], to[2]), paintC = new T.Vector3(to[3], to[4], to[5]);
    m.metalness = 0; m.roughness = 1; m.defines = Object.assign(m.defines || {}, { OWN_SKIN: 1 }); if (!m.userData.tint || !m.userData.tint.value.isColor) m.userData.tint = { value: new T.Color(1, 1, 1) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = RP.R.rimU; sh.uniforms.uTint = m.userData.tint; sh.uniforms.uPore = { value: pores() }; sh.uniforms.uSkinC = { value: skinC }; sh.uniforms.uPaintC = { value: paintC }; sh.uniforms.uEyes = { value: (u.h || 9) - 0.112 }; sh.uniforms.uBrow = { value: u.brow || new T.Vector3() }; sh.uniforms.uScalp = { value: m.userData.scalp && m.userData.scalp.isVector4 ? m.userData.scalp : new T.Vector4() };
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat; varying float vRestY; varying float vRestX;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat; vRestY = position.y; vRestX = position.x;');
      sh.uniforms.uCoat = { value: u.coatV || (u.coatV = new T.Vector4().fromArray(u.coat || [0.5, 0.5, 0.5, 0])) }; sh.fragmentShader = 'uniform vec3 uRim; uniform vec3 uTint; uniform vec4 uCoat; uniform vec4 uScalp; uniform vec3 uSkinC; uniform vec3 uPaintC; uniform float uEyes; uniform vec3 uBrow; uniform sampler2D uPore; varying vec4 vMat; varying float vRestY; varying float vRestX;\n' + C.DYE + sh.fragmentShader
        // (a shadow's soft edge is drawn with noise: on asphalt nobody sees it, on a chest under a chin it is a net of dots)
        .replace('#include <shadowmap_pars_fragment>', T.ShaderChunk.shadowmap_pars_fragment.split('interleavedGradientNoise( gl_FragCoord.xy ) * PI2').join('0.7'))
        .replace('#include <lights_physical_pars_fragment>', OWNLIT + THINEDGE)
        .replace('#include <map_fragment>', '#include <map_fragment>\n float skinK = smoothstep(0.35, 0.65, vMat.x), eyeK = vMat.z, clothK = (1.0 - skinK) * (1.0 - eyeK); vec3 toP = uPaintC - uSkinC; float cov = smoothstep(0.25, 0.90, dot(diffuseColor.rgb - uSkinC, toP) / max(dot(toP, toP), 0.002)); vec3 pore = texture2D(uPore, vMapUv * 34.0).xyz; float poreK = skinK * (1.0 - eyeK) * clamp(1.6 - length(vViewPosition) * 0.75, 0.0, 1.0);\n diffuseColor.rgb = dye(diffuseColor.rgb, uTint, uCoat, vMat.w * clothK, vRestY); if (uBrow.z > 0.0) { float bk = uBrow.z * skinK * (1.0 - eyeK) * smoothstep(0.018, 0.0085, abs(vRestX - uBrow.x)) * smoothstep(0.022, 0.011, abs(vRestY - uBrow.y)); diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb, uSkinC), bk); } diffuseColor.rgb *= (1.0 + (pore.z - 0.45) * 0.10 * poreK); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.35, 0.5, 0.15))), 0.24 * skinK); float headK = skinK * (1.0 - eyeK) * max(1.0 - smoothstep(0.02, 0.15, vMat.y), smoothstep(0.055, 0.065, vRestY - uEyes)); if (headK * cov > 0.01) { vec3 under; float bare = headK * cov * (1.0 - thinEdge(vMapUv, toP, under)); diffuseColor.rgb = mix(diffuseColor.rgb, under, bare); cov *= 1.0 - bare; } float scalpK = uScalp.w * headK * cov; diffuseColor.rgb = mix(diffuseColor.rgb, uScalp.rgb, scalpK);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(0.95, 0.35, vMat.y), mix(0.62, 0.36, vMat.y), skinK); float hairK = skinK * step(vMat.y, 0.02) * (1.0 - eyeK); roughnessFactor = mix(roughnessFactor, 0.9, hairK); \n#ifdef ROUND_EYE\n roughnessFactor = mix(roughnessFactor, 0.07, eyeK);\n#else\n roughnessFactor = mix(roughnessFactor, 0.34, eyeK); /* (the eyes of the lighter shapes are a few flat triangles: full gloss made white streaks of them) */\n#endif')
        // (the photographs' relief, taken as it is, turns cheeks to leather in a low light: on skin only its broader forms count, and steep ones less)
        .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; if (skinK > 0.0) { vec2 sn = texture2D(normalMap, vNormalMapUv, 1.6).xy * 2.0 - 1.0; sn = mix(sn, mapN.xy, 0.22); mapN.xy = mix(mapN.xy, sn * 0.62 / (1.0 + 1.1 * length(sn)), skinK); }') + '\n#ifdef USE_NORMALMAP_TANGENTSPACE\n if (poreK > 0.0) normal = normalize(normal + tbn * vec3((pore.xy - 0.5) * 0.55 * poreK, 0.0));\n#endif')
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);',
          '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
          '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * clothK * 0.5;',
          // (in the shade: what comes back out of skin is warmer than what went in, and chin and throat have the light of the pavement and of their own chest, or they are dead grey)
          '  float skinS = skinK * (1.0 - eyeK), downK = 1.0 - (skyK - 0.45) / 0.55; float coolK = smoothstep(0.55, 1.0, uRim.b / max(uRim.r, 1e-4)); reflectedLight.indirectDiffuse *= mix(vec3(1.0), mix(vec3(0.88, 1.03, 1.30), vec3(1.12, 0.985, 0.90), coolK), skinS); /* (in the warm light of lamps the other way round, or skin is orange) */ reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(0.92, 1.02, 1.18), skinS * (1.0 - coolK)); reflectedLight.directDiffuse *= 1.0 - 0.28 * eyeK; reflectedLight.indirectDiffuse *= 1.0 - 0.22 * eyeK;',
          '  reflectedLight.indirectDiffuse += material.diffuseColor * uRim * mix(vec3(0.86, 0.80, 0.76), vec3(1.0, 0.76, 0.62), coolK) * (0.10 + 0.62 * downK * downK) * skinS; }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= mix(1.0, 0.72, skinK) * (1.0 - 0.9 * scalpK); \n#ifdef ROUND_EYE\n material.specularF90 = mix(0.35, 1.0, max(eyeK, vMat.y));\n#else\n material.specularF90 = mix(0.35, 1.0, vMat.y * (1.0 - eyeK));\n#endif');
    };
    m.customProgramCacheKey = function () { return 'gb-person'; }; C.lit(m);
  }
  // Hair: cards cut from one grey picture of strands (assets/people/strands.webp), in the person's own colour. `_mat` is how deep in
  // the hair (0 dark to 1 on top), a number of the card's own, and how far along it. The light on hair is a band across the strands,
  // not a spot: one band the light's colour, one deeper in the hair's own.
  var STRANDS = null, STRANDM = {};
  function rootHair(root, what) { var c = null; root.traverse(function (o) { if (o.userData && typeof o.userData[what || 'hair'] === 'string') c = o.userData[what || 'hair']; }); return c || (what ? null : '#241a14'); }
  // Short hair is fur (groom.py, fur): the scalp a dozen times, each layer a little further out. A pixel asks which hairs grow about here (one in every cell of a
  // net 0.8 mm wide, somewhere in it, as long and as light as chance has it), whether they reach this layer, and whether it is on one. From further off the
  // cells are 1.6 mm, then 3.2: a hair is never thinner than a pixel or two, so it neither shimmers nor runs together with the next.
  // the short coat under long hair: darker and duller than the strands over it, and its light runs down the head, or the crown is a pale cap with corners
  function under(root) { var u = null; root.traverse(function (o) { if (/^HairT/.test(o.name)) u = 'under'; }); return u; }
  function furOf(hex, curl) {
    var k = hex + curl; if (STRANDM[k]) return STRANDM[k]; var m = new T.MeshStandardMaterial({ color: RP.col(hex), side: T.DoubleSide, alphaTest: 0.5, roughness: 0.7, metalness: 0 }); m.envMapIntensity = 0.5; m.defines.OWN_HAIR = 1; m.defines.DULL = '0.55'; m.defines.SKYSHEEN = curl === 'under' ? '0.5' : '1.0'; m.defines.USE_UV = 1; m.defines.LEN0 = curl === 'curl' ? 0.78 : 0.5; m.defines.LOCKS = curl === 'curl' ? '0.34' : '0.20'; if (curl === 'curl') m.defines.CURL = 1; if (curl === 'under') { m.defines.UNDER = 1; m.defines.DULL = '0.40'; } if (RP.R.q && RP.R.q.msaa) { m.alphaToCoverage = true; m.alphaTest = 0; m.defines.SOFT = 1; }     // (locks: some stand out further than the next, or it is a helmet)
   
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = '#if defined(SOFT) && !defined(CURL)\n#define EDGE 0.5 * px / cell\n#else\n#define EDGE 0.0\n#endif\nvarying vec4 vMat; vec3 hairT; vec3 hairC; vec2 furD; float furR; float furS;\nvec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }\nfloat lock(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); i += 300.0; return mix(mix(h3(i).x, h3(i + vec2(1.0, 0.0)).x, f.x), mix(h3(i + vec2(0.0, 1.0)).x, h3(i + vec2(1.0, 1.0)).x, f.x), f.y); }\n' + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', OWNLIT)
        .replace('#include <map_fragment>', [
          '{ vec2 q = (vUv - 0.5) * 0.6, run = (vMat.zw - 0.5) * 0.016; float f = vMat.x, px = max(length(dFdx(q)), length(dFdy(q))); furD = normalize(run + vec2(1e-6));',
          '#ifdef CURL',
          '  { vec2 c0 = floor(q / 0.0042), o = h3(c0 + 91.0).xy; float a = f * 7.0 + o.x * 6.28; q += vec2(cos(a), sin(a)) * 0.0011 * smoothstep(0.0, 0.3, f); furD = vec2(-sin(a), cos(a)); run = furD * 0.0016; }',
          '#endif',
          '#ifdef CURL',
          '  float solid = smoothstep(0.0009, 0.0021, px); /* (curls run together sooner: single ones at the outline left pinholes of sky) */',
          '#else',
          '  float solid = smoothstep(0.0022, 0.0050, px);',
          '#endif',
          '  /* a hair thinner than a pixel is no hair but part of a mass: gaps, locks and single light hairs would only be specks */ float cell = 0.0008 * exp2(max(0.0, floor(0.5 + log2(max(px, 1e-6) * 1.55 / 0.0008)))); vec2 p = q / cell, sd = vec2(-furD.y, furD.x); float S = min(length(run) / cell * 0.62, 5.0), best = -1.0; furR = 0.5; float rim = (vMat.y - 0.5) * 0.04 + (lock(q / 0.0045 + 31.0) - 0.5) * 0.005 + (lock(q / 0.0017 + 57.0) - 0.5) * 0.0025, inside = 1.02 * smoothstep(-0.0035, mix(0.0085, 0.0, solid), rim), cov = 0.0; if (inside <= 0.0) discard;',
          '#ifdef SOFT',
          '  /* (from a metre on the edge thins out by how much of a pixel is hair, not by which pixels are: those looked bitten off) */ float soft = smoothstep(0.0004, 0.0011, px), thin = mix(1.0, smoothstep(-0.0035, 0.0125, rim + (lock(q / 0.0030 + 11.0) - 0.5) * 0.006), soft); inside = mix(inside, 1.02, soft); float k = cell / max(px, 1e-6);',
          '#endif',
          '  for (int i = -3; i <= 3; i++) for (int j = 0; j < 2; j++) { vec2 id = floor(p - furD * float(i) * 0.333 * (S + 0.3) + sd * (float(j) - 0.5) * 0.6); vec3 r = h3(id + 200.0); vec2 d = p - id - 0.2 - 0.6 * r.xy;',
          '    float len = (mix(LEN0, 0.92, solid * 0.75) + (1.05 - mix(LEN0, 0.92, solid * 0.75)) * fract(r.z * 7.31)) * mix(0.45, 1.0, smoothstep(-0.002, 0.016, rim)) * (1.0 - LOCKS * (1.0 - 0.6 * solid) * h3(floor(id * cell / 0.0065 + r.xy * 0.5) + 77.0).x), th = 0.42 * (1.0 - 0.65 * pow(f / len, 2.0)) + solid * 0.6; if (r.z < inside && f <= len && abs(dot(d, furD)) < S + 0.45 && abs(dot(d, sd)) < th + EDGE) {',
          '#ifdef CURL',
          '      cov = 1.0; /* (many thin layers one behind the other: half a hair in each lets the street through) */',
          '#elif defined(SOFT)',
          '      cov = max(cov, clamp(0.5 + (th - abs(dot(d, sd))) * k, 0.0, 1.0));',
          '#endif',
          '      if (len > best) { best = len; furR = fract(r.z * 31.7); } } }',
          '  float tuft = 0.0; if (solid > 0.0) { vec2 lq = q - run * f * 3.0; ',
          '#ifdef CURL',
          '    float lk = lock(q / 0.0105) * 0.6 + lock(q / 0.0052 + 7.0) * 0.4; if (f > 1.05 - 0.48 * solid * (1.0 - smoothstep(0.22, 0.42, lk))) discard; tuft = smoothstep(0.30, 0.78, lk) * solid;',
          '#else',
          '    float lk = lock(lq / 0.0075) * 0.65 + lock(lq / 0.0034 + 7.0) * 0.35; if (f > 1.05 - 0.48 * solid * (1.0 - smoothstep(0.25, 0.6, lk))) discard;',
          '#endif',
          '    furR = mix(furR, clamp(0.5 + (lk - 0.5) * 2.2, 0.0, 1.0), 0.85 * solid); } furS = solid;',
          '  if (best < 0.0) discard;',
          '#ifdef SOFT',
          '  diffuseColor.a = clamp(cov * thin + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.3 * step(0.02, 1.0 - cov * thin), 0.0, 1.0); if (diffuseColor.a < 0.12) discard;',
          '#endif',
          '  float pale = smoothstep(0.12, 0.45, dot(diffuseColor.rgb, vec3(0.333))); diffuseColor.rgb *= mix((0.30 + 0.75 * f) * (0.70 + 0.75 * furR), (0.46 + 0.34 * f) * (0.72 + 0.50 * furR), pale); diffuseColor.rgb = diffuseColor.rgb * (1.0 - 0.35 * solid * (1.0 - tuft) * float(LEN0 > 0.7)) + vec3(0.020, 0.0165, 0.014) * tuft * (0.4 + 0.6 * f);', '#ifdef UNDER', '  diffuseColor.rgb *= 0.66;', '#endif', '  hairC = diffuseColor.rgb; }'].join('\n'))
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; { vec3 vd = normalize(vViewPosition); float nv0 = dot(normal, vd); if (nv0 < 0.2) normal = normalize(normal + vd * (0.2 - nv0)); vec3 px = -dFdx(vViewPosition), py = -dFdy(vViewPosition); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float dt = ux.x * uy.y - ux.y * uy.x; dt = abs(dt) < 1e-14 ? 1e-14 : dt; vec3 pu = (px * uy.y - py * ux.y) / dt, pv = (py * ux.x - px * uy.x) / dt; hairT = normalize(pu * furD.x + pv * furD.y + vec3(1e-7)); vec3 dn = (viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz; dn -= normal * dot(dn, normal); hairT = normalize(mix(hairT, dn / max(length(dn), 0.2), 0.85 * furS));\n#ifdef UNDER\n hairT = normalize(dn + normal * 0.02);\n#endif\n hairT = normalize(hairT + normal * (0.35 + (furR - 0.5) * 0.4)); normal = normalize(normal + hairT * (furR - 0.5) * 0.5); }')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.12; material.specularF90 = 0.06;')
        // the sky on it: a band of light where a hair lies across the way up. Without it black hair is a hole in the picture on a grey day
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, hs = normalize(up + geometryViewDir), ts = normalize(hairT - geometryNormal * 0.12); float c = dot(ts, hs), sk = pow(max(0.0, 1.0 - c * c), 5.0) * smoothstep(-0.2, 0.8, dot(geometryNormal, up)) * vMat.x * vMat.x; reflectedLight.indirectSpecular += (irradiance + iblIrradiance) * RECIPROCAL_PI * sk * SKYSHEEN * (vec3(0.085, 0.088, 0.095) + hairC * 0.30); }');
    };
    m.customProgramCacheKey = function () { return 'gb-fur' + curl; }; C.lit(m); return (STRANDM[k] = m);
  }
  function strandsOf(hex, fur) {
    if (fur) return furOf(hex, fur);
    if (STRANDM[hex]) return STRANDM[hex];
    if (!STRANDS) { STRANDS = new T.Texture(); RP.picture(OWN + 'strands.webp?v=' + VERSION).then(function (i) { STRANDS.image = i; STRANDS.needsUpdate = true; }, function (e) { console.warn('hair: ' + e.message); }); STRANDS.flipY = false; STRANDS.anisotropy = 4; STRANDS.wrapS = STRANDS.wrapT = T.ClampToEdgeWrapping; }
    var m = new T.MeshStandardMaterial({ map: STRANDS, color: RP.col(hex), side: T.DoubleSide, alphaTest: 0.42, roughness: 0.62, metalness: 0 }); m.alphaToCoverage = !!(RP.R.q && RP.R.q.msaa); m.envMapIntensity = 0.5; m.defines.OWN_HAIR = 1;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = RP.R.rimU;
      sh.vertexShader = 'attribute vec4 _mat; varying vec4 vMat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat;');
      sh.fragmentShader = 'varying vec4 vMat; vec3 hairT; vec3 hairC;\n' + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', OWNLIT)
        // (small copies of the picture lose the thin strands: they are given back some of their width with distance)
        .replace('#include <map_fragment>', 'vec4 hs = texture2D(map, vMapUv); vec2 hd = fwidth(vMapUv) * vec2(1024.0, 512.0); float hl = clamp(0.5 * log2(max(dot(hd, hd) * 0.5, 1.0)), 0.0, 5.0); hs.a *= 1.0 + hl * 0.32; float hk = hs.r * 1.25 + 0.25; float pale = smoothstep(0.12, 0.45, dot(diffuseColor.rgb, vec3(0.333))); diffuseColor.rgb *= mix(hk * (0.60 + 0.46 * vMat.x) * (0.9 + 0.35 * vMat.z), 0.34 + 0.34 * hs.r + 0.16 * vMat.x, pale) * (0.94 + 0.12 * vMat.y); diffuseColor.a = hs.a;'
          // (and black hair is no hole: a breath of the sky on every other strand.) A tuft of short hair is a few pixels wide: its strands run together into one leaf. So it is parted into streaks two or three pixels wide, each as long and as light as chance has it
          + ' { float cu = vMapUv.x * 16.0, pw = 1.0 / max(length(vec2(dFdx(cu), dFdy(cu))), 1e-4), ns = exp2(clamp(floor(log2(pw * 0.42)), 0.0, 4.0)), id = floor(fract(cu) * ns) + floor(vMat.y * 977.0) * 17.0; vec2 rn = fract(sin(vec2(id, id + 41.3) * 12.9898) * 43758.5453);'
          + ' float few = smoothstep(1.0, 3.0, ns); diffuseColor.a *= 1.0 - few * (1.0 - smoothstep(-0.02, 0.02, vMat.z - 0.16 * fract(rn.x * 5.3 + rn.y))); diffuseColor.a *= 1.0 - few * smoothstep(-0.06, 0.06, vMat.z - mix(0.38 + 0.66 * rn.x, 0.80 + 0.24 * rn.x, step(vMat.w, 0.75))); diffuseColor.rgb *= 1.0 + few * (rn.y - 0.5) * mix(0.75, 0.36, pale); diffuseColor.rgb += vec3(0.0085, 0.0080, 0.0085) * (1.0 - pale) * hs.r * (0.35 + 1.3 * rn.y * few); } hairC = diffuseColor.rgb;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; { vec3 vd = normalize(vViewPosition); float nv0 = dot(normal, vd); if (nv0 < 0.2) normal = normalize(normal + vd * (0.2 - nv0)); vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); vec3 t = px * dFdy(vMapUv.x) - py * dFdx(vMapUv.x); hairT = normalize(t + vec3(1e-9)); vec3 dn = (viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz; dn -= normal * dot(dn, normal); float dl = length(dn); dn /= max(dl, 1e-4); hairT = normalize(hairT * (dot(hairT, dn) < 0.0 ? -1.0 : 1.0) * 0.45 + dn * smoothstep(0.1, 0.5, dl)); hairT = normalize(hairT + normal * ((vMat.y - 0.5) * 0.08 + (hs.r - 0.5) * 0.35)); }')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.12; material.specularF90 = 0.06;');
    };
    // (each flat piece of a card would catch the light as a block of its own: loose hair runs downhill over the head, and that is one smooth direction for all of them)
    m.customProgramCacheKey = function () { return 'gb-strands'; }; C.lit(m);
    return (STRANDM[hex] = m);
  }
  // Hair is a few layers of cut-out cards. They are lit as one round head of hair: the mesh carries normals pointing out
  // of the skull, which must not flip on a card seen from behind. And they cast no shadow, because at a shadow map's
  // resolution each card drew a hard black patch on the next one and on the forehead (the head under them still does).
  function shadeHair(m) {
    m.alphaTest = 0.36; m.roughness = 0.7; m.envMapIntensity = 0.3; m.alphaToCoverage = !!(RP.R.q && RP.R.q.msaa);
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35; material.specularF90 = 0.12;');   // (a flat card's glancing sheen is what turned dark hair grey)
    };
    m.customProgramCacheKey = function () { return 'rp-hair'; }; C.lit(m);
  }
  // the same body with its clothes in another colour (one material per body and tint, shared by everyone wearing it)
  var TINTED = {};
  function tinted(name, m, hex) {
    var k = name + hex; if (TINTED[k]) return TINTED[k];
    var c = m.clone(); c.userData = { tint: { value: RP.col(C.dyeOf(name, hex)) } }; if (BODIES[name].own) c.userData.scalp = scalpOf(TEMPLATES[name], C.hairOf(name, hex) || rootHair(TEMPLATES[name])); if (BODIES[name].own) shadeOwn(c, false, TEMPLATES[name].userData); else shade(c); return (TINTED[k] = c);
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
  function speedBlend(names, s, out) {
    for (var i = names.length - 1; i > 0; i--) {
      var a = A.clips[names[i - 1]], b = A.clips[names[i]], lo = a.speed * 1.3, hi = b.speed * 0.8;
      if (hi < lo + 0.25) { var mid = (lo + hi) / 2; lo = mid - 0.12; hi = mid + 0.12; }
      if (s >= hi) { out.push(b, 1); return; }
      if (s > lo) { var u = M.smooth((s - lo) / (hi - lo)); out.push(a, 1 - u, b, u); return; }
    }
    out.push(A.clips[names[0]], 1);
  }
  // how people stand about: the agent and the guards square and still, guests one of these each; and what each may do
  // now and then while standing with nothing else to do (one-shots that start and end in the plain idle)
  var IDLES = { m: ['idle', 'wait', 'idle'], f: ['idleF', 'waitF', 'idleF'] };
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
  var MOVES = {
    jab: { dur: 0.42, hit: [0.1, 0.18], clip: 'jab', c0: 0.03, c1: 0.7, mask: 'strike', hand: 'l', fist: true, hips: 0.5, in: 0.05 },
    cross: { dur: 0.5, hit: [0.14, 0.24], clip: 'cross', c0: 0.12, c1: 0.9, mask: 'strike', hand: 'r', fist: true, hips: 0.5, in: 0.05 },
    hook: { dur: 0.6, hit: [0.2, 0.3], clip: 'hook', c0: 0.04, c1: 0.8, mask: 'strike', hand: 'l', fist: true, hips: 0.4 },
    uppercut: { dur: 0.62, hit: [0.22, 0.32], clip: 'uppercut', c0: 0.06, c1: 0.75, mask: 'strike', hand: 'r', fist: true, hips: 0.4 },
    kick: { dur: 0.72, hit: [0.26, 0.38], clip: 'kick', c0: 0.12, c1: 1.05, mask: 'full', foot: 'r', in: 0.06 },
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
  // of it shows; seat: hips at the height a car seat puts them
  var FULL_META = { sitIdle: { upper: true, keep: true, seat: true }, hit: { keep: true, wMax: 0.8 } };

  // ------------------------------------------------------------------ the actor
  C.Actor = Actor;
  function Actor(kind, opts) {
    opts = opts || {};
    var list = KINDS[kind] || [kind], want = opts.body || null, here = list.filter(function (n) { return TEMPLATES[n]; }), name = want && TEMPLATES[want] ? want : here.length && !(want && BODIES[want]) ? here[Math.floor(Math.random() * here.length)] : null, me = this;
    if (!name) {      // not here yet: a New Yorker of the same sex until they are
      want = want && BODIES[want] ? want : BODIES[list[0]] ? list[Math.floor(Math.random() * list.length)] : null; here = KINDS.guest.filter(function (n) { return TEMPLATES[n]; }); var same = here.filter(function (n) { return want && !BODIES[n].fem === !BODIES[want].fem; }); if (same.length) here = same;
      name = here[Math.floor(Math.random() * here.length)]; if (want) { this._awaits = want; C.fetch(want).then(function (n) { me._come(n); }).catch(function (e) { me._awaits = null; console.error('[people] ' + want, e); }); }
    }
    var def = BODIES[name], tpl = TEMPLATES[name];
    this.kind = kind; this.body = name; this.def = def;
    this.root = new T.Group();
    this._body(name, opts.tint);
    this.P = A.pose(); this.T1 = A.pose(); this.T2 = A.pose();
    this._seatH = 0.63 * this.hs * 1.04 / this.sc;
    this.st = { speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 };
    var sex = this.sex = def.fem ? 'f' : 'm';
    this._gait = def.fem ? [GAIT_F, GAIT[1], GAIT[2]] : GAIT;
    this.role = RP.Motion ? RP.Motion.roleOf(kind, name) : null;
    this.phase = Math.random(); this._idleN = def.civ ? IDLES[sex][Math.floor(Math.random() * 3)] : 'idle'; this._idleT = Math.random() * 15; this._still = 0; this._habitN = 0;
    this._ov = null; this._ovs = []; this._setW = [1, 0, 0]; if (this.role) RP.Motion.take(this);
    this._cw = 0; this._sw = 0; this._rw = 0; this._spw = 0; this._mW = 0; this._sec = 'F'; this._secW = { F: 1, L: 0, R: 0, B: 0 }; this._warp = 0; this._k = 1; this._rate = 1; this._fast = false; this._gl = [];
    this._lean = 0; this._pitchLean = 0; this._breath = Math.random() * 6;
    this.aimP = 0; this.aimY = 0; this.aimPT = 0; this.aimYT = 0; this.aimW = 1;
    this.fulls = []; this.moves = []; this.held = null; this.lhW = 0; this.lhWant = null;
    this._upperName = null; this._upFade = 0.2;
    this._mode = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1 };
    this._we = { shoulder: 0, low: 0, port: 0, pAim: 0, pLow: 0, reload: 0, blind: 0, hand: 1, reach: 0, butt: 0 };
    this._flinch = null; this._hit = null; this._kickT = 9; this._kickK = 1; this._kick = 0; this._bolt = -1; this._boltSp = 1;
    this.visibleFlag = true; this.rag = null;
    this._faceway();
    this._snap = true; this.update(0); this._snap = false;
    this._lk = null;                    // (made at the origin: the feet take their ground where the actor is put)
    this._fresh = 3;
  }

  // put into a body: its own copy of the model, its bones and meshes
  Actor.prototype._body = function (name, ask) {
    var def = this.def = BODIES[name], tpl = TEMPLATES[name]; this.body = name;
    var model = this.model = T.SkeletonUtils.clone(tpl);
    this.root.add(model);
    var bones = this.bones = {}, meshes = this.meshes = [], tn = def.tints || TINTS, tint = def.civ ? ask || tn[Math.floor(Math.random() * tn.length)] : null;
    model.traverse(function (o) {
      if (o.isBone) bones[o.name] = o;
      if (!o.isMesh) return;
      if (tint && tint !== 'none' && !/^Hair|^Face/.test(o.name)) o.material = tinted(name, o.material, tint);
      else if (tint && def.ny && /^Hair/.test(o.name)) { var hx = C.hairOf(name, tint); if (hx) o.material = strandsOf(hx, /^HairT/.test(o.name) ? null : under(tpl) || rootHair(tpl, 'fur')); }
      meshes.push(o);
    }); C.show(meshes, 0);
    this.lodLevel = 0;
    this.height = tpl.userData.h; this.hs = this.height / 1.8;
    this.sc = tpl.userData.sc || 1;
    this.jb = A.bones.map(function (n) { return bones[n] || null; });
  };
  Actor.prototype._faceway = function () {
    // which way the face looks in the head bone's own frame, from the rest pose (looking along the body's forward)
    if (this.bones.Head) {
      this.root.updateMatrixWorld(true);
      var hq0 = this.bones.Head.getWorldQuaternion(new T.Quaternion()), rq0 = this.root.getWorldQuaternion(new T.Quaternion());
      this._headFwd = new T.Vector3(0, 0, 1).applyQuaternion(rq0).applyQuaternion(hq0.invert()).normalize();
    }
  };
  // the body that was waited for has come: be that person, in the same place and pose
  Actor.prototype._come = function (n) {
    if (this._awaits !== n || this.gone) return; if (this.rag || this.dead) { var a = this; setTimeout(function () { a._come(n); }, 700); return; }
    this._awaits = null; this.dress(n); var def = this.def; this.sex = def.fem ? 'f' : 'm'; this.role = RP.Motion ? RP.Motion.roleOf(this.kind, n) : null; this._idleN = 'idle'; if (this.role) RP.Motion.take(this); else if (this.gait) this.gait('own');
    if (def.wear || this.worn) this.wear(Object.assign({}, def.wear, this.worn)); if (def.shades) addShades(this);
  };
  // into other clothes: another body, in the same pose, place and moment
  Actor.prototype.dress = function (name) {
    if (!TEMPLATES[name] || name === this.body) return; if (this.model.parent) this.root.remove(this.model); this.phone = null; this._face = null;
    var rq = this.root.rotation.clone(), rp = this.root.position.clone(), lod = this.lodLevel; this.root.position.set(0, 0, 0); this.root.quaternion.identity(); this._body(name); this._faceway(); this.root.position.copy(rp); this.root.rotation.copy(rq);     // (the angles, not the quaternion: from that, anybody turned by more than 90 degrees came back with x and z at 180, and faced the other way once `rotation.y` was set)
    this.lodLevel = lod; C.show(this.meshes, lod); this._seatH = 0.63 * this.hs * 1.04 / this.sc; this._lk = null; this._fp = null; this._fd = null; this._fresh = 3; this.update(0);
  };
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
    if (!o.stack) this.moves = this.moves.filter(function (m) { return m.hold && m.name !== name; });
    var m = { name: name, def: def, t: 0, speed: o.speed || 1, side: o.side || 1, w: o.w == null ? 1 : o.w, hold: !!def.hold, fadeOut: 0, fadeT: 0, dur: def.dur, env: 0, laps: 0 };
    if (def.clip) {
      var sd = Math.sin(this.st.dir || 0), left = def.clipL && (Math.abs(sd) > 0.2 ? sd > 0 : Math.random() < 0.5);
      m.c = A.clips[left ? def.clipL : def.clip]; if (!m.c) return null;
      if (RP.Motion && !left) RP.Motion.own(this, m);           // (their own way of doing it: tools/people/roles.txt)
    }
    if (name === 'getUp') { var gu = GETUP[this._getUp] ? this._getUp : 'getUpB'; m.c = A.clips[gu]; m.g = GETUP[gu]; m.dur = m.g.end / m.g.speed; this._getUp = null; }
    this.moves.push(m);
    return m;
  };
  AP.endMove = function (name) { this.moves.forEach(function (m) { if (!name || (name.test ? name.test(m.name) : m.name === name)) { if (!m.fadeOut) m.fadeOut = 0.15; } }); };
  AP.moveOf = function (name) { for (var i = 0; i < this.moves.length; i++) if (this.moves[i].name === name) return this.moves[i]; return null; };
  AP.setAim = function (p, y) { this.aimPT = p; this.aimYT = y; };
  // ---- a hit: the part it lands on is knocked along the shot and springs back. Every channel is a damped spring that a hit gives
  // a speed, so a second hit adds to the first instead of starting over with a jump.
  //   0 chest pitch, 1 chest roll, 2 chest twist, 3 head pitch, 4 head roll, 5 head turn (radians), 6 7 hips x z, 8 the knees give (metres), 9 10 upper arm l r
  var _qh = new T.Quaternion(), HIT_W = [20, 20, 20, 16, 16, 16, 17, 17, 17, 18, 18], HIT_MAX = [0.4, 0.36, 0.5, 0.7, 0.55, 0.5, 0.09, 0.09, 0.1, 0.8, 0.8];
  AP.flinch = function (fx, fz, k, part, point) {
    if (this.dead || this.rag) return; var l = Math.hypot(fx, fz); if (!(l > 1e-5)) return;
    var H = this._hit || (this._hit = { on: false, x: new Float32Array(11), v: new Float32Array(11) });
    if (!H.on) { H.x.fill(0); H.v.fill(0); H.on = true; }
    var yaw = this.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), x = (fx * c - fz * s) / l, z = (fx * s + fz * c) / l, side = 0;   // (from the left +x, from the front +z)
    if (point) { side = (point.x - this.root.position.x) * c - (point.z - this.root.position.z) * s; if (Math.abs(side) < 0.03) side = 0; }
    side = Math.sign(side) || (Math.abs(x) > 0.3 ? Math.sign(x) : Math.random() < 0.5 ? 1 : -1);
    k = 0.35 + 0.65 * Math.min(1.2, k); if (this.wince) this.wince(0.3 + 0.7 * k);
    function hit(ch, much) { var top = HIT_MAX[ch] * HIT_W[ch] * 1.83; H.v[ch] = M.clamp(H.v[ch] + much * k * HIT_W[ch] * 1.83, -top, top); }   // (1.83: the speed that takes this spring just that far)
    if (part === 'head') { hit(3, -z * 0.5); hit(4, x * 0.4); hit(5, side * z * 0.3); hit(0, -z * 0.12); hit(1, x * 0.1); hit(6, -x * 0.03); hit(7, -z * 0.03); }
    else if (part === 'leg') { hit(8, 0.07); hit(1, -side * 0.16); hit(0, 0.15); hit(3, 0.1); hit(6, -x * 0.03); hit(7, -z * 0.03); }
    else if (part === 'arm') { hit(2, side * z * 0.35); hit(1, x * 0.15); hit(0, z * 0.06); hit(side > 0 ? 9 : 10, z * 0.5); hit(6, -x * 0.03); hit(7, -z * 0.03); }
    else { hit(0, z * 0.24); hit(1, x * 0.2); hit(2, side * z * 0.2); hit(3, z * 0.14); hit(4, -x * 0.12); hit(6, -x * 0.06); hit(7, -z * 0.06); hit(8, 0.02); }   // (folds over it, the hips go with it)
  };
  // where the springs are now. `free` is how much of the body is still its own
  AP._hitStep = function (dt) {
    var H = this._hit, n = Math.min(24, Math.ceil(dt * 120)), h = Math.min(dt, 0.2) / (n || 1), most = 0;
    for (var i = 0; i < 11; i++) {
      var w = HIT_W[i], x = H.x[i], v = H.v[i];
      for (var j = 0; j < n; j++) { v += (-w * w * x - w * v) * h; x += v * h; }   // (half damped: a little past the middle on the way back, then still)
      H.x[i] = x; H.v[i] = v; most = Math.max(most, Math.abs(x) / HIT_MAX[i], Math.abs(v) / (HIT_MAX[i] * w));
    }
    if (most < 0.01 || dt > 0.5) H.on = false;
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
    this.moves = []; this.aimPT = this.aimYT = 0; this.lhWant = 0; this.reloadU = null; if (this._hit) this._hit.on = false; this._bolt = -1; this._lk = null;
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
    _bp.addScaledVector(_bu, -0.02 * h).addScaledVector(_bl, -0.1).addScaledVector(_bf, -0.075 * h);
    _bm.makeBasis(_bx, _by, _bz).setPosition(_bp).premultiply(_m.copy(this.root.matrixWorld).invert());
    _bm.decompose(g.position, g.quaternion, _bx); g.updateMatrixWorld(true);
  };
  AP.setVisible = function (v) { this.root.visible = v; this.visibleFlag = v; };

  // ------------------------------------------------------------------ per frame
  // passers-by in their finest shape (18,000 triangles): only so many at once, or a tight crowd costs more than the street. Whoever has it keeps
  // it until they are further off or gone; somebody right in front of you always has it
  var FINE = { low: 1, medium: 2, high: 6 }, fine = [];
  function fineOne(a) { var now = performance.now(), i; for (i = fine.length - 1; i >= 0; i--) if (fine[i] !== a && (fine[i].lodLevel || now - fine[i]._fineT > 400)) fine.splice(i, 1); a._fineT = now; i = fine.indexOf(a); if (i < 0 && fine.length < (FINE[RP.R.qname] || 2)) { fine.push(a); i = 0; } return i >= 0; }
  AP.update = function (dt) {
    RP.Through.hold(this);
    if (this.rag) { var rg = this.rag; if (!(rg.frozen && rg.posed)) { rg.pose(this); rg.posed = rg.frozen; } return; }
    // ---- LOD by camera distance
    var cam = RP.R && RP.R.camera;
    if (cam) {
      var d = this._camD = cam.position.distanceTo(this.root.position), L = RP.R.q ? RP.R.q.lod : C.lod; // (on Low the camera behind you sees the lighter one: 6,000 triangles, not 28,000; passers-by take theirs sooner than people who matter)
      var light = this.isPlayer && RP.R.qname === 'low', near = light ? 3.1 : this.def.civ ? L[0] * 0.6 : L[0];
      var lvl = d < near * (this.lodLevel ? 1 : 1.1) || this.isPlayer && !light ? 0 : light ? 1 : d < L[1] ? 1 : 2;
      if (!lvl && this.def.civ && !this.isPlayer && d > 1.8 && !fineOne(this)) lvl = 1;
      if (lvl !== this.lodLevel) {
        this.lodLevel = lvl;
        C.show(this.meshes, lvl);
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
    if (RP.Motion) RP.Motion.step(this, dt);
    this._step(dt);
    var P = this._pose(); if (RP.Motion) RP.Motion.pose(this, P, this.T1); this._apply(P);
    this.model.position.set(0, 0, 0); this.model.quaternion.set(0, 0, 0, 1);
    if (this._blendFrom) this._ragBlend(dt);
    this.root.updateMatrixWorld(true);
    this._post(dt);
    if (this._carry || this._act || this._film || this._to || this._flinch || this._huw > 0) RP.Motion.post(this, dt);
    if (this.lodLevel === 0 && RP.Faces) RP.Faces.update(this, dt);
    if (this.dead) this._deadFit(dt);
    if (this._back && this.lodLevel < 2) this._placeBack();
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
      var hm = contactT(d), at = m.c.hit;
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
    var MF = 0, MW = 0, reachW = 0, reach = null, guardW = 0, fist = 0, strikeW = 0, buttW = 0;
    for (i = 0; i < this.moves.length; i++) {
      var m = this.moves[i], d = m.def;
      m.t += dt * m.speed;
      if (m.fadeOut > 0) { m.fadeT += dt; if (m.fadeT >= m.fadeOut) { m.done = true; continue; } }
      if (d.loop && m.t >= m.dur) { m.t %= m.dur; m.laps++; }
      if (m.t >= m.dur && !m.hold) { m.done = true; continue; }
      if (d.proc === 'getUp' && m.t > m.dur * 0.6 && (st.speed || 0) > 0.6 && !m.fadeOut) m.fadeOut = 0.25;
      m.env = envOf(m);
      if (d.mask === 'full' || d.proc === 'getUp' || d.proc === 'swim' || (d.proc === 'jump')) { MF = Math.max(MF, m.env); if (!d.keepWeapon) MW = Math.max(MW, m.env); }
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
    this._MF = MF; this._guardW = guardW; this._fist = fist; this._strikeW = strikeW; this._buttW = buttW;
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
    // how steep the way is (stairs are about 0.6): from how far the body really rose or fell on the ground it covered
    var ry0 = this.root.position.y, dy0 = this._ry == null || snap || this.airborne ? 0 : ry0 - this._ry; this._ry = ry0; if (Math.abs(dy0) > 0.3) dy0 = 0;
    this._slope = snap || s < 0.3 || this.airborne ? M.damp(this._slope || 0, 0, 8, dt) : M.damp(this._slope || 0, M.clamp(dy0 / Math.max(0.004, s * dt), -1.2, 1.2), 5, dt);
    var stairs = M.smooth((Math.abs(this._slope) - 0.2) / 0.3) * (this._slope < 0 ? 0.65 : 0.22);
    // the clips, speeds and cycle length of this frame's gait
    // (whoever sets off at a run leans and pushes off at once, not only when the speed is there: st.want is how fast they mean to go)
    var ahead = s > 0.05 && st.want > s + 0.3 ? Math.min(st.want, 6) - s : 0; this._ahead = snap ? 0 : M.damp(this._ahead || 0, ahead, 14, dt); var sb = s + this._ahead * 0.5;
    var gl = this._gl; gl.length = 0;
    var Ts = 0, Vs = 0, Ws = 0, Rm = 0;
    for (var g = 0; g < 3; g++) {
      var gw = set[g]; if (gw < 0.001) continue;
      for (i = 0; i < 4; i++) {
        k = SECS[i]; if (sw[k] < 0.001) continue;
        _gl2.length = 0; speedBlend(this._gait[g][k], sb / sc, _gl2);
        for (var j = 0; j < _gl2.length; j += 2) {
          var c = _gl2[j], ww = gw * sw[k] * _gl2[j + 1]; if (ww < 0.001) continue;
          gl.push(c, ww); Ts += ww * c.dur; Vs += ww * c.speed * sc; Ws += ww; Rm += ww * RATE[k];
        }
      }
    }
    if (Ws > 0) {
      // slower than the clips: shorter steps as well as slower ones (a person strolling does not take marching strides in
      // slow motion), the two in equal parts; faster: quicker steps up to the limit, then longer ones
      var Tb = Ts / Ws, vb = Vs / Ws, r = s / Math.max(0.05, vb), rt = (r < 1 ? Math.max(0.45, Math.sqrt(r)) : Math.min(r, Rm / Ws)) * (this.quick || 1) * (1 + stairs) * (this.kind === 'guest' && !snap ? beat(this, s, dt) : 1);   // (on stairs shorter and quicker steps, most of all down them)
      var kk = M.clamp(r / rt, 0.6 - 0.2 * M.smooth(stairs * 2), 1.6);
      if (this._mW < 0.02 && mW >= 0.02 && !snap) this.phase = 0.55;   // set off on the right foot
      if (s > 0.01) this.phase = (this.phase + dt * rt / Tb) % 1;
      this._k = snap ? kk : M.damp(this._k, kk, 8, dt); this._rate = rt;
      this._vb = vb;
    }
    this._mW = snap ? mW : M.approach(this._mW, mW, 6 + 1.6 * this._ahead, dt);
    this._warp = snap ? warpT * D : M.dampAngle(this._warp, warpT * D, 10, dt);
    // aim offset
    var ka = snap ? 1 : 1 - Math.exp(-dt * 16);
    this.aimP += (this.aimPT - this.aimP) * ka; this.aimY += (this.aimYT - this.aimY) * ka;
    // the body has weight: it leans into a start, sits back into a stop and sways once as it comes to rest, banks into a turn, and the knees give a little
    // each time. Four springs, told only how the body really moved since the last frame, so everybody has them (js/player.js, ai.js, crowd.js drive the same way)
    var B = this._mass || (this._mass = { s: s, yaw: 0, pitch: 0, pv: 0, roll: 0, rv: 0, dip: 0, dv: 0, look: 0, a: 0, w: 0 }), yaw = this.root.rotation.y, calm = (1 - this._sw * 0.7) * (1 - this._cw * 0.5);
    if (snap || dt <= 0 || dt > 0.12) { B.s = s; B.yaw = yaw; B.pitch = B.pv = B.roll = B.rv = B.dip = B.dv = B.look = B.a = B.w = 0; }
    else {
      var mixA = 1 - Math.exp(-dt * 40), n = Math.ceil(dt * 90), h = dt / n; B.a += (M.clamp((s - B.s) / dt, -14, 14) - B.a) * mixA; B.w += (M.clamp(M.wrap(yaw - B.yaw) / dt, -8, 8) - B.w) * mixA; B.s = s; B.yaw = yaw;
      B.top = Math.max(s, ahead ? st.want * 0.9 : 0, (B.top || 0) - dt * 3.5); var big = 0.3 + 0.7 * M.smooth((B.top - 1.2) / 2.4), tp = M.clamp(B.a * (B.a > 0 ? 0.026 : 0.021) * big, -0.27, 0.30), tr = M.clamp(-B.w * s * 0.026, -0.34, 0.34), td = M.clamp((B.a < 0 ? -B.a * 0.0062 : B.a * 0.0036) * big + Math.abs(B.w) * (0.004 + s * 0.0022), 0, 0.09);
      for (i = 0; i < n; i++) {
        B.pv += ((tp - B.pitch) * 190 - B.pv * 13) * h; B.pitch += B.pv * h; B.rv += ((tr - B.roll) * 150 - B.rv * 15) * h; B.roll += B.rv * h; B.dv += ((td - B.dip) * 210 - B.dv * 17) * h; B.dip += B.dv * h;
      }
      B.look += (M.clamp(B.w * 0.085, -0.6, 0.6) - B.look) * (1 - Math.exp(-dt * 13));
    }
    this._lean = B.roll * calm; this._pitchLean = B.pitch * calm + this._spw * 0.03;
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
    // out of breath: standing still after a long sprint (more than three seconds of it), until it wears off or they do something else
    this._puff = s > 5 ? Math.min(12, (this._puff || 0) + dt) : Math.max(0, (this._puff || 0) - dt * 0.9);
    var puff = this._puffed ? this._puff > 0.3 : this._puff > 3; puff = puff && s < 0.05 && !this.held && !this.moves.length && !this.dead && !this._upperName && this._cw + this._rw + this._sw < 0.05;
    if (puff !== !!this._puffed) { this._puffed = puff; for (i = 0; i < L.length; i++) if (L[i].puff) { L[i].to = puff ? 1 : 0; puff = false; } if (puff && A.clips.breathe) L.push({ c: A.clips.breathe, t: 0, w: 0, to: 1, rate: 1.6, puff: true }); }
    if (this._puffed) return;
    // (the free right hand of the player; a guard with his gun held low only looks about)
    var list = this.isPlayer ? (this.held ? HABITS.guard : HABITS.player) : this.def.civ ? null : HABITS.guard, at = this._upperName;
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
        if (d.hips && m.c.hit != null) this._hipYaw += (A.heading(m.c, ct) - A.heading(m.c, m.c.hit)) * d.hips * w * (1 - still);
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
      var cy = Math.atan2(-_hv.z, _hv.x), blade = (-24 * we.shoulder - 7 * we.pAim - 10 * we.low) * D + this._buttTurn() * we.butt;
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
      if (Math.abs(this._pitchLean) > 0.002) { rotWorld(b.pelvis, _q.setFromAxisAngle(AXL, this._pitchLean * 0.4 * free)); rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, this._pitchLean * 0.6 * free)); if (b.Head) rotWorld(b.Head, _q.setFromAxisAngle(AXL, -this._pitchLean * 0.55 * free)); }   // (the eyes stay on the way)
      // whoever turns looks round first, then the shoulders come, then the feet
      var lk0 = this._mass ? this._mass.look * free * (1 - aimNow) * (1 - gd) : 0; if (Math.abs(lk0) > 0.004) { rotWorld(b.spine_03, _q.setFromAxisAngle(UP, lk0 * 0.35)); rotWorld(b.neck_01, _q.setFromAxisAngle(UP, lk0 * 0.35)); rotWorld(b.Head, _q.setFromAxisAngle(UP, lk0 * 0.6)); }
      var br = Math.sin(this._breath * 1.6) * 0.012 * (1 - mW) * free * Math.max(aimNow, this._cw);   // (the standing idles breathe on their own)
      if (lod === 0 && Math.abs(br) > 1e-4) rotWorld(b.spine_03, _q.setFromAxisAngle(AXL, -br));
    }
    // a hit
    var hs = this._hit; if (hs && hs.on) {
      this._hitStep(dt); var hx = hs.x;
      _qh.setFromAxisAngle(AXL, hx[0] * 0.5).premultiply(_q.setFromAxisAngle(AXF, hx[1] * 0.5)).premultiply(_q.setFromAxisAngle(UP, hx[2] * 0.5)); rotWorld(b.spine_02, _qh); rotWorld(b.spine_03, _qh);
      _qh.setFromAxisAngle(AXL, hx[3] * 0.5).premultiply(_q.setFromAxisAngle(AXF, hx[4] * 0.5)).premultiply(_q.setFromAxisAngle(UP, hx[5] * 0.5)); rotWorld(b.neck_01, _qh); rotWorld(b.Head, _qh);
      if (Math.abs(hx[9]) > 0.004) rotWorld(b.upperarm_l, _q.setFromAxisAngle(AXL, hx[9])); if (Math.abs(hx[10]) > 0.004) rotWorld(b.upperarm_r, _q.setFromAxisAngle(AXL, hx[10]));
    }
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
    // the head's share of looking at someone, and the nods of talk (js/faces.js)
    var fc = lod === 0 && RP.Faces ? RP.Faces.head(this, dt) : null;
    if (fc && (Math.abs(fc.hx) > 1e-3 || Math.abs(fc.hy) > 1e-3)) {
      var fw = 1 - aimNow; _wv.copy(AXL).applyAxisAngle(UP, fc.hx * 0.6);
      rotWorld(b.spine_03, _q.setFromAxisAngle(UP, fc.hx * 0.15 * fw)); rotWorld(b.neck_01, _q.setFromAxisAngle(UP, fc.hx * 0.35 * fw)); rotWorld(b.Head, _q.setFromAxisAngle(UP, fc.hx * 0.5 * fw));
      rotWorld(b.neck_01, _q.setFromAxisAngle(_wv, -fc.hy * 0.4 * fw)); rotWorld(b.Head, _q.setFromAxisAngle(_wv, -fc.hy * 0.6 * fw));
    }
    if (this._kick > 0.01) { _wv.copy(AXL).applyAxisAngle(UP, this.aimY); rotWorld(b.spine_03, _q.setFromAxisAngle(_wv, -0.035 * this._kick * (we.shoulder + we.pAim))); }
    // cover, firing blind over the top: the head down behind it
    if (we.blind > 0.01 && b.Head) { rotWorld(b.spine_01, _q.setFromAxisAngle(AXL, 0.15 * we.blind)); rotWorld(b.neck_01, _q.setFromAxisAngle(AXL, 0.3 * we.blind)); }
    if (lod === 0 || lod === 1 && (this.isPlayer || this._camD < 16 || RP.R && RP.R.q && RP.R.q.shadow)) this._legs(dt, free); else this._fd = this._lk = this._fp = null;   // (on Low too for you and whoever is close: without it everybody slid along the pavement)
    this._strikes(dt);
    if (lod < 2) this._hands(dt); else this._handsFar();
    this._phone();
    if (lod === 0) this._fingers(dt);
    this._fit();
  };

  // ---- 4: feet. The stride stretched or shortened to the speed (stride warping), the feet held still on the ground
  // while standing (turning on the spot takes steps), feet on stairs and slopes with the hips coming down.
  var _fe = [new T.Vector3(), new T.Vector3()];
  var _ft = { l: new T.Vector3(), r: new T.Vector3() }, _fq = { l: new T.Quaternion(), r: new T.Quaternion() }, _fpl = new T.Vector3(), _fk = new T.Vector3(), _fm = new T.Vector3(), _fg = {};
  var FS = ['l', 'r'];
  // Two people side by side who put the same foot down together look like one person twice. Whoever finds a neighbour in step goes a little quicker (the one ahead)
  // or slower (the one behind) until they are out of it; the steps get shorter or longer by as much, so nobody's feet slide.
  var BEATS = [], beatN = 0;
  function beat(a, s, dt) {
    if (s < 0.4 || s > 2.8) { a._beat = 1; return 1; } if (a._beatT == null) { a._beatT = Math.random() * 0.3; a._beatW = a._beat = 1; a._beatId = ++beatN; BEATS.push(a); }
    if ((a._beatT -= dt) < 0) {
      a._beatT = 0.3; a._beatW = 1; var p = a.root.position, y = a.root.rotation.y, near = 16;
      for (var i = BEATS.length - 1; i >= 0; i--) { var b = BEATS[i]; if (b === a) continue; if (!b.root.parent) { BEATS.splice(i, 1); b._beatT = null; continue; } if (!b.root.visible || (b.st.speed || 0) < 0.4) continue;
        var q = b.root.position, dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 > near || Math.cos(b.root.rotation.y - y) < 0.6) continue;
        var d = a.phase - b.phase; d -= Math.round(d); if (Math.abs(d) < 0.15) { near = d2; a._beatW = d > 0 || d === 0 && a._beatId > b._beatId ? 1.08 : 0.93; } }
    }
    return a._beat = M.approach(a._beat, a._beatW, 0.25, dt);
  }
  AP._legs = function (dt, free) {
    var b = this.bones, R = this.root, ry = R.position.y, i, s;
    if (!RP.W || !b.foot_l || this.noFootIK || free < 0.3 || this.airborne || this.moveOf('climb') || this.moveOf('mantle')) { this._fd = this._lk = this._fp = null; return; }   // (a foot that was down is let go, or it would be pulled back to where it stood before the jump)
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
      // (measured in the body's own frame against how far the body went: in a turn the body swings a standing foot fast enough to look lifted, and it was let go and carried round)
      var ox = bl.x - R.position.x, oz = bl.z - R.position.z, cy = Math.cos(R.rotation.y), sy = Math.sin(R.rotation.y), lx = ox * cy - oz * sy, lz = ox * sy + oz * cy;
      var gx = R.position.x - FP.x, gz = R.position.z - FP.z, vel = Math.hypot(lx - h.a.x + gx * cy - gz * sy, lz - h.a.z + gx * sy + gz * cy) / dt; h.a.set(lx, 0, lz);
      if (moving > 0.05 && !snap && bl.y - ry < 0.075 * this.hs && vel < 0.4 * sp + 0.12 + 1.2 * (this._fromW || 0)) {
        if (!h.on) { h.on = true; h.p.copy(bl).add(h.o); }
        h.o.subVectors(h.p, bl); h.o.y = 0;
        if (h.o.lengthSq() > 0.032) { h.o.setLength(0.178); h.on = false; }    // left too far behind: let it go
        // and it leaves the ground before the leg has run out behind the hips (a sprint's last push): held any longer the straight leg would drag it along
        if (h.on && sp > 4.5) {
          b['thigh_' + s].getWorldPosition(_fk); var kn = b['calf_' + s].getWorldPosition(_v), full = _fk.distanceTo(kn) + kn.distanceTo(b['foot_' + s].getWorldPosition(_v2)); _v2.copy(_ft[s]).addScaledVector(h.o, free);
          if (_fk.distanceTo(_v2) > full * 0.99 && (_v2.x - _fk.x) * AXF.x + (_v2.z - _fk.z) * AXF.z < 0) h.on = false;
        }
      } else { h.on = false; h.o.multiplyScalar(snap ? 0 : Math.exp(-14 * dt)); }
      if (h.o.lengthSq() > 1e-6) { _ft[s].addScaledVector(h.o, free); changed = true; }
    }
    FP.x = R.position.x; FP.z = R.position.z;
    // standing: the feet stay where they are on the ground; one steps when it has been left 12 cm or 26 degrees out
    var lockW = (1 - M.smooth(mW / 0.3)) * free;
    if (lockW > 0.01 && !this.dead) {
      var L = this._lk, turn = 0.27 * (1 - 0.8 * this._strikeW);   // (in a punch the feet may turn on the spot)
      // put somewhere else (a mission start, a car door) or left far behind: take new ground at once
      if (L && (snap || Math.max(_ft.l.distanceToSquared(L.l.p), _ft.r.distanceToSquared(L.r.p)) > 0.4)) L = null;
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
    // down stairs the hips sink evenly, as down a ramp, over a leg that gives, instead of dropping after each foot
    var dn = snap ? 0 : M.smooth((-(this._slope || 0) - 0.15) / 0.3) * mW * free, hy = ry + M.lerp(po, M.clamp((fd.l + fd.r) * 0.5, -0.17, 0), dn);
    if (this._hy == null || snap || Math.abs(this._hy - hy) > 0.5) this._hy = hy;
    this._hy = M.damp(this._hy + (this._slope || 0) * sp * dt * dn, hy, M.lerp(60, 5, dn), dt); if (dn > 0.01) { po = M.lerp(po, M.clamp(this._hy - ry, -0.24, 0.12), dn); if (Math.abs(po) > 0.004) changed = true; }
    if (Math.abs(fd.l) > 0.004 || Math.abs(fd.r) > 0.004 || dn > 0.01) { _ft.l.y += fd.l; _ft.r.y += fd.r; drop += po; changed = true; }
    // a landing dips
    for (i = 0; i < this.moves.length; i++) { var m = this.moves[i]; if (m.def.proc === 'land') { var lt = m.t / m.dur; drop -= 0.2 * m.w * (lt < 0.2 ? M.smooth(lt / 0.2) : 1 - M.smooth((lt - 0.2) / 0.8)) * (m.fadeOut ? 1 - m.fadeT / m.fadeOut : 1); } }
    var ms = this._mass; if (ms) { drop -= ms.dip; var fw = this._pitchLean * 0.3 * free * this.hs, si = -this._lean * 0.24 * free * this.hs; hx += AXF.x * fw + AXL.x * si; hz += AXF.z * fw + AXL.z * si; }   // (the weight goes ahead of the feet, or stays behind them)
    var kh = this._hit; if (kh && kh.on) { hx += AXL.x * kh.x[6] + AXF.x * kh.x[7]; hz += AXL.z * kh.x[6] + AXF.z * kh.x[7]; drop -= Math.max(-0.01, kh.x[8]); }   // (knocked, and the feet stay)
    drop *= free;
    if (Math.abs(drop) > 0.002 || Math.abs(hx) + Math.abs(hz) > 0.002) { changed = true; _v.copy(_fpl); _v.x += hx; _v.z += hz; _v.y += Math.max(-0.45, drop); b.pelvis.parent.worldToLocal(_v); b.pelvis.position.copy(_v); b.pelvis.updateMatrixWorld(true); }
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
    var wr = held && !this.dead ? 1 : 0, wl = held && !melee && !this.dead ? (this.lhW || 0) : 0;
    this._gripR = snap ? wr : M.approach(this._gripR || 0, wr, 8, dt);
    this._gripL = snap ? wl : M.approach(this._gripL || 0, wl, 8, dt);
    var wf = !held && !this.dead ? this._fist : 0;
    this._fistW = snap ? wf : M.approach(this._fistW || 0, wf, 10, dt);
    var ph = !!(this.phone && this.phone.visible);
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

  // world-space points for gameplay
  AP.head = function (out) { return worldPos(this.bones.Head, out || new T.Vector3()); };
  AP.chest = function (out) { return worldPos(this.bones.spine_03, out || new T.Vector3()); };
  AP.pelvis = function (out) { return worldPos(this.bones.pelvis, out || new T.Vector3()); };
  // (each body has its bones' places in a small picture of its own on the card)
  AP.dispose = function () { this.gone = true; if (this.root.parent) this.root.parent.remove(this.root); this.root.traverse(function (o) { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) { o.skeleton.boneTexture.dispose(); o.skeleton.boneTexture = null; } }); };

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
  // ------------------------------------------------------------------ a phone in the hand (calls and texting)
  // flat on the palm along the fingers, the screen away from it; there while the clip that wants it shows
  var PHONES = { phone: 'r', text: 'r', textF: 'r', leanText: 'r', leanTextF: 'r' }, phoneGeo = null, phoneMat = null;
  AP._phone = function () {
    var want = null, i, o;
    if (this.lodLevel < 2 && !this.held && !this.dead && this._mW < 0.4) for (i = 0; i < this._ovs.length; i++) { o = this._ovs[i]; if (PHONES[o.c.name] && o.w > 0.55) want = PHONES[o.c.name]; }
    if (this.lodLevel < 2 && !this.held && !this.dead) for (i = 0; i < this.fulls.length; i++) { o = this.fulls[i]; if (PHONES[o.c.name] && o.w > 0.55) want = PHONES[o.c.name]; }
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
    m.userData.lods = [1, 1, 0]; a.meshes.push(m); return m;
  }
  C.darkGlasses = addShades;

  C.spawn = function (kind, opts) {
    opts = opts || {}; if (!KINDS[kind]) kind = 'sentry';
    var a = new Actor(kind, opts);
    if (!opts.plain && Math.random() < (a.def.shades || (a.def.civ ? 0.08 : 0))) addShades(a);
    if (a.def.wear && a.wear) a.wear(a.def.wear);
    return a;
  };
  C.KINDS = KINDS; C.BODIES = BODIES; C.palmOf = palmOf; C.template = function (n) { return TEMPLATES[n] || null; };
  // People of whom there are two (js/crowd.js): the jacket or shirt of the second in another of these colours, and the hair too, dark for dark and fair for fair
  C.CLOTH = ['#2b3242', '#56343a', '#50543f', '#8a7659', '#7e8084', '#232427', '#bdb6a8'];
  var SUIT = ['#2a3144', '#4b4d53', '#77797e', '#54402f', '#17181b', '#40536c', '#8c806e'];      // (a suit is navy, blue, grey, brown, tan or black, each far enough from the others to be told apart across a street)
  C.dyeOf = function (name, hex) { var i = C.CLOTH.indexOf(hex); return i >= 0 && RP.Motion && RP.Motion.suited(name) ? SUIT[i] : hex; };
  var DARK = ['#33231a', '#15110f', '#46301f', '#38241a', '#15110f', '#4a3527', '#2a201c'], FAIR = ['#4a3021', '#8f7248', '#33231a', '#5e4230', '#6b5138', '#a08a66', '#5b4630'], GREY = ['#8d8a86', '#55504c', '#a9a59e', '#6d6a67', '#3a3532', '#96928c', '#b5b1aa'];
  C.hairOf = function (name, hex) {
    var i = C.CLOTH.indexOf(hex), own = TEMPLATES[name] && rootHair(TEMPLATES[name]), c, L, m; if (i < 0 || !own || !BODIES[name].ny || BODIES[name].job) return null;
    c = new T.Color(own); m = (c.r + c.g + c.b) / 3; L = m < 0.25 ? DARK : Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.06 ? GREY : FAIR; return L[i] === own ? L[(i + 1) % L.length] : L[i];
  };
})();
