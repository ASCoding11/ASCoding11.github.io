/* WWII: Frontline: the weapons. Two guns, one in the hands and one slung: 1 and 2 pick, Q or the mouse wheel swaps (on
   a touch screen, tap the ammunition count). The mission chooses which two (`guns` in its file, by their place in
   GUNS; the Thompson and the M1 when it says nothing; ?guns=2,0 in the address overrides it, for testing).
   - M1A1 Thompson: 30 rounds, about 700 a minute, 26 damage a round (three quarters of that past 60 m), wide from
     the hip;
   - M1 rifle: 8 rounds, one shot a press, 85 damage at any range, tight when aimed, kicks hard; after the last
     round its empty clip springs out with a ping.
   - M1903 sniper (The Clocktower): 5 rounds, 150 damage (one hit drops anyone), a scope that magnifies 4 times.
     Aiming puts your eye to the scope: the view narrows, the gun leaves the screen and the reticle takes its place,
     and the view drifts as you breathe (less crouched, less again lying down, more on the move or badly hurt). Hold
     Sprint (Shift, or Control on a Mac; Steady on a touch screen) to hold your breath: the drift almost stops for
     about four seconds, then you gasp and must breathe a while. After each shot you work the bolt by hand (1.1 s),
     which takes your eye off the scope; it comes back by itself if you are still aiming. Rounds go in one at a time
     (with the scope fitted no clip will go in), and firing stops a reload with what is already in.
   A headshot always kills; hits are instant. A gun's motion is a handful of damped springs kicked by impulses
   (recoil, look sway, landing), plus a walk bob tied to the player's stride. Reloads and the bolt are hand-written
   keyframes for the hands, the magazine or round, and the bolt; their sounds fire at set times in the same timeline.
   To add a gun: an entry in GUNS, its builder in MAKE, and a model from gunmodel.js with the same parts (root, gun,
   bolt, mag, trigger, lhand, rhand and the muzzle, eject, sight and magWell points). */
(function () {
  'use strict';
  const MO = window.MO, W = MO.weapon = { reloading: false, nades: 2, stowK: 0, inspT: 0, spread: 0.03, flashOnGun: 0.3, scopeK: 0, swayP: 0, swayY: 0, breath: 1, holding: false, gasping: false };      // flashOnGun: fx.js F.forGun; scopeK: how far into the scope view (0-1); sway: the scope's drift, added to the view (player.js)
  /* kick: how hard a shot moves the view, vk: how hard it moves the gun in the hands (both 1.3 times what they were until
     December 2026: the guns felt too tame), hk: the same in the campaign, where the gun has one (Warzone keeps vk); zoom: how many times nearer things look aimed (0: the usual, about 1.4 times
     at the default field of view; the M1 rifle is for distance, so it brings things twice as near) */
  const GUNS = [
    { name: 'M1A1 THOMPSON', mag: 30, reserve: 150, cap: 210, rpm: 700, auto: true, dmg: 26, far: 0.75, hip: 0.028, ads: 0.0045, heatHip: 0.024, heatAds: 0.009, heat: 0.16, kick: 1.3, vk: 1.3, hk: 2.2, pitch: 1, rEmpty: 2.72, rFull: 2.1, pouch: 20, smoke: 0.045,
      pose: { p: [0.1, -0.065, -0.30], r: [0, 0.1, -0.05] } },      // held higher and closer, a little turned in, so the gun and hands fill the lower right (until December 2026: p [0.105, -0.082, -0.37], r [0.05, 0.07, -0.10])
    { name: 'M1 RIFLE', mag: 8, reserve: 48, cap: 96, rpm: 300, auto: false, dmg: 85, far: 1, hip: 0.02, ads: 0.0012, heatHip: 0.03, heatAds: 0.004, heat: 0.3, kick: 2.86, vk: 4.42, pitch: 1.04, rEmpty: 2.45, rFull: 2.45, pouch: 8, smoke: 0.11, clip: true, sound: 'shot_rifle', act: 'action', zoom: 2, line: true,      // line: aimed, you look through its own sights, the tip of the front post where the round goes (24 December 2026, the owner's wish; the others stand lower); (the same .30-06 round as the M1903, so the same report, and its action cycling; until December 2026 the Thompson's shot played lower)
      pose: { p: [0.1, -0.064, -0.25], r: [0, 0.1, -0.05] } },      // (until December 2026: p [0.108, -0.09, -0.3], r [0.05, 0.07, -0.10])
    { name: 'M1903 SNIPER', mag: 5, reserve: 25, cap: 40, rpm: 60, auto: false, dmg: 150, far: 1, hip: 0.055, ads: 0, heatHip: 0.02, heatAds: 0, heat: 0, kick: 3.12, vk: 4.94, pitch: 1, rEmpty: 0, rFull: 0, pouch: 5, smoke: 0.16,
      bolt: true, scope: 4, adsRate: 9, eye: true, sound: 'shot_rifle',      // worked by hand; magnifies 4 times; slower to the eye; aimed, its `sight` (the eye point) goes to your eye
      pose: { p: [0.1, -0.07, -0.31], r: [0, 0.1, -0.05] } }      // (a little further out than the others: its scope is big, and the bolt comes back toward your eye)
  ];
  const MAKE = [() => MO.gunModel.build(), () => MO.gunModel.buildRifle(), () => MO.gunModel.buildSniper()];
  const RANGE = 300, ST = GUNS.map(() => ({ ammo: 0, reserve: 0, M: null, lBase: null, rBase: null, magBase: null, open: false }));      // open: a bolt gun's bolt is held back (it ran dry)
  /* the scope: how far the view drifts (radians, side to side and up and down, standing still) and how long a breath holds */
  const SC = (MO.TUNE = MO.TUNE || {}).scope = { swayY: 0.0075, swayP: 0.0055, hold: 4.2, cyc: 1.1,
    // how the rifle turns while the bolt is worked, so the hand and bolt come into view: metres (x right, y up, z back) and radians
    cycPose: { x: 0, y: -0.02, z: -0.05, roll: 0.42, pitch: -0.08, yaw: 0.05 }, rlPose: { x: -0.02, y: -0.03, z: -0.06, roll: 0.7, pitch: 0.15, yaw: 0.15 },
    boltHand: [0.25, 0, 0.35], handScale: 0.85 };      // how the fist on the bolt is turned (x, y, z radians), and drawn a little small: it comes much nearer your eye than the grip
  let LO = [0, 1], cur = 0, G = GUNS[0], S = ST[0], M, root, swT = 0, swTo = 0, wasFire = false, sinceShot = 9;
  // the bolt gun: the bolt cycle after a shot (seconds into it, -1 when not), whether it ends held open (the last round),
  // its single-round reload, and the breath behind the scope
  let cyc = -1, cycOpen = false, cycS1 = false, cycS2 = false, cycShell = false, rl = null, breath = 1, gasp = 0, gaspLock = false, steadyK = 0, swayT = 0, scoped = false;
  let meleeT = 0, meleeCool = 0, shotI = 0;
  /* F, G and R pressed while the hands are busy (not in Warzone, where they are lost as before). W.asked is the newest such press ('f', 'g' or
     'r'), kept for askT seconds and done as soon as the hands are free: after a swap, a swing, a throw or the bolt. F and G also leave a reload
     off, at once: what has gone in stays in. A swing in the middle of the bolt's cycle leaves the bolt to be worked after it (owe). */
  let askT = 0, owe = false, fade = 0;      // fade: 1 to 0 while the hands and the gun ease back from a reload (or the bolt) left off, from where they were (LP)
  const FADE = 0.14, LP = { r: 0, p: 0, y: 0, d: 0, x: 0, z: 0, g: 0, rg: 0, mrx: 0, lift: 0, back: 0, out: false, rnd: 0, hv: new THREE.Vector3(), cq: new THREE.Quaternion() };
  W.asked = '';
  /* Fire, by thumb or by mouse. Nobody can feel when the gun is ready, so a press is kept for TAP seconds: it still fires if it
     came between two rounds of the rifle, while the gun comes up from a run, or went down and up again within one slow frame (all three were
     simply lost). W.shooting: Fire is wanted or was used a moment ago, so the player stops running for it (player.js) and goes on afterwards
     (sooner with a mouse: whoever holds Shift means it). In Warzone too since 26 December 2026, on a computer: no gun fires any faster
     for it, and a press kept as its menu opens or the match ends is dropped. By thumb Warzone is still as it was. */
  const TAP = 0.3; let tap = 0;
  // recentring: the pitch the burst began at and how much of its climb is still to come back (radians); and the barrel's
  // heat for its smoke (0-1) with the time to the next wisp
  let p0 = 0, owed = 0, smokeH = 0, smokeT = 0;
  /* sideways recoil follows the same path every burst, so it can be learned: straight up for a round, off to one side,
     back across, and round again (a new burst starts 0.35 s after the last round). Only a little of it is chance. */
  const PAT = [0, 0.15, 0.45, 0.7, 0.6, 0.25, -0.2, -0.6, -0.8, -0.55, -0.1, 0.4, 0.75, 0.6];
  /* ...but a real gun never kicks the same way twice (December 2026), so on top of the path: each burst scales the path at
     random (burst: 0.35 is 65% to 135%), each round's kick up and climb vary (up: 0.25 is 75% to 125%), and the burst
     wanders sideways (a random walk, drift -1 to 1, that moves by up to `walk` a round and turns the view by `side`
     radians a round at full drift, times the gun's kick), plus a little noise each round (jit, radians). Pulling down and
     against the wander still holds it: the climb recentres as before, and the wander is about a degree over a long burst. */
  const RCL = MO.TUNE.recoil = { burst: 0.35, up: 0.25, walk: 0.5, side: 0.0009, jit: 0.0011 };
  let drift = 0, patK = 1;
  MO.TUNE.guns = GUNS;
  let flash, flashMat, cool = 0, rT = 0, rDur = 0, rEmpty = false, rStage = 0, flashT = 0, boltZ = 0, trig = 0, heat = 0, dryT = 0, noneT = 0;
  // the kick of a shot in the hands, in metres and radians: snapped back and up at once, then sprung home (vk per gun). Until
  // December 2026 a shot moved the gun under a millimetre, through the springs above, so firing hardly showed in the hands.
  const rc = { z: MO.spring(230, 21), p: MO.spring(190, 17), r: MO.spring(150, 13), y: MO.spring(170, 16) };
  const sp = { kz: MO.spring(260, 22), kp: MO.spring(200, 18), ky: MO.spring(160, 16), kr: MO.spring(140, 14), sx: MO.spring(90, 14), sy: MO.spring(90, 14), dy: MO.spring(120, 14) };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), hit = {};
  /* The hands' holds for a reload. The hand models are shaped round the gun: the left round the fore-end (palm under it,
     fingers up the right side, thumb along the left, forearm going down, back and to the left), the right round the
     pistol grip, which slants back. Moved somewhere else unturned, the left hand showed its palm and fingers the wrong
     way round. QMAG turns the left hold to one round something upright: palm on its left side, fingers round its front,
     thumb up its back, the forearm still going down, back and to the left, as a real left hand takes a magazine.
     MAG_HOLD is where the left palm then sits from the Thompson magazine's top (a hand's width down it). Metres, in the
     gun's frame.
     The rifle's right hand is two models: the one on the grip goes down to the belt (GRIP_LOW from its place, turned by
     QCLIP), out of sight, and M.chand, a hand with a clip in it, comes up. CLIP_K is that clip's way in, from its place in
     the rifle, HAND_K the hand's from the clip once it presses, and RIFLE_K what the rifle does about it: it sags on the
     left arm while the other hand is away, gives under the thumb and jumps as the bolt slams. Each key is [time, x, y, z,
     turned by x, y, z, and 1 if it stops there]; way() runs a smooth curve through them, so nothing halts on the way. */
  const XA = new THREE.Vector3(1, 0, 0), QMAG = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, Math.PI / 2, 0, 'YXZ')), QCLIP = new THREE.Quaternion().setFromAxisAngle(XA, 0.365), QT = new THREE.Quaternion();
  const MAG_HOLD = new THREE.Vector3(-0.034, -0.075, 0), GRIP_LOW = new THREE.Vector3(0.07, -0.17, 0.09), CLIP_GRIP = new THREE.Vector3(-0.05, 0.008, -0.02);      // (CLIP_GRIP: where M.chand stands, from the grip hand's place, when its palm is on the grip)
  const CLIP_K = [[0.4, 0.12, -0.21, 0.12, -0.5, -0.3, -0.5, 1], [0.7, 0.045, 0.045, 0.045, -0.12, -0.22, -0.32], [0.88, 0.008, 0.05, 0.008, 0.1, -0.05, -0.08], [1.03, 0, 0.026, 0, 0.03, 0, 0, 1], [1.12, 0, 0.022, 0, 0, 0, 0], [1.26, 0, 0, 0, 0, 0, 0, 1]];
  const HAND_K = [[0.94, 0, 0, 0, 0, 0, 0, 1], [1.1, 0.01, 0.002, 0, 0, 0, 0], [1.26, 0.01, 0.005, 0, 0.06, 0, 0, 1], [1.31, 0.011, 0.007, 0, 0.05, 0, 0, 1], [1.42, 0.055, 0.05, 0.03, 0.12, -0.12, -0.35], [1.66, 0.13, -0.2, 0.14, -0.3, -0.3, -0.5, 1]];
  const RIFLE_K = [[0.3, 0, 0, 0, 0, 0, 0, 1], [0.6, 0, -0.008, 0.004, -0.045, 0.015, 0.03], [0.92, -0.006, 0.002, 0, 0.012, 0.03, 0.05], [1.06, -0.004, -0.001, 0, 0.004, 0.02, 0.04], [1.26, 0, -0.016, 0.002, 0.035, 0, -0.015], [1.36, -0.002, 0.003, 0, -0.012, 0.012, 0.03], [1.6, 0, -0.003, 0, -0.01, 0.005, 0.01], [1.95, 0, 0, 0, 0, 0, 0, 1]];
  // the Thompson: the magazine tugs it down as it comes out and it springs back, it waits a little turned, the new one knocks it up; then, if it was run dry (DRAW_K), it rolls its right side up and jerks as the bolt is drawn
  const TOMMY_K = [[0.2, 0, 0, 0, 0, 0, 0, 1], [0.44, 0, -0.004, 0, 0.01, 0, -0.02], [0.56, -0.002, -0.025, 0.003, -0.065, 0.012, -0.07], [0.74, 0, 0.007, 0, 0.026, 0.015, 0.02], [1.05, 0.002, -0.004, 0, -0.008, 0.03, 0.045], [1.3, 0, -0.007, 0, -0.018, 0.015, 0.01], [1.4, 0, 0.02, 0, 0.045, 0, 0.045], [1.56, 0, -0.003, 0, -0.006, 0, 0], [1.75, 0, 0, 0, 0, 0, 0, 1]];
  const DRAW_K = [[1.6, 0, 0, 0, 0, 0, 0, 1], [1.9, 0.012, -0.006, -0.012, -0.07, -0.05, 0.34], [2.03, 0.012, -0.012, 0.03, -0.02, -0.06, 0.38], [2.12, 0.008, -0.004, -0.008, -0.085, -0.035, 0.27], [2.42, 0, 0, 0, 0, 0, 0, 1]];
  function way(K, t, o) {
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], p = K[i - 1], n = K[i + 2], h = b[0] - a[0], u = MO.sat((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
    for (let k = 1; k < 7; k++) { const d = (b[k] - a[k]) / h, va = a[7] || !p ? 0 : (d + (a[k] - p[k]) / (a[0] - p[0])) / 2, vb = b[7] || !n ? 0 : (d + (n[k] - b[k]) / (n[0] - b[0])) / 2;
      o[k - 1] = a[k] * (2 * u3 - 3 * u2 + 1) + b[k] * (3 * u2 - 2 * u3) + h * (va * (u3 - 2 * u2 + u) + vb * (u3 - u2)); }
    return o;
  }
  const W6 = [0, 0, 0, 0, 0, 0], CQ = new THREE.Quaternion(), CE = new THREE.Euler(0, 0, 0, 'YXZ');
  const LH = new THREE.Vector3(), RH = new THREE.Vector3(), MP = new THREE.Vector3();
  // what the rest of the game reads (ammunition, magazine size, name) belongs to the gun in the hands
  Object.defineProperties(W, { ammo: { get: () => S.ammo, set: (n) => { S.ammo = n; } }, reserve: { get: () => S.reserve, set: (n) => { S.reserve = n; } },
    mag: { get: () => G.mag }, name: { get: () => G.name }, slot: { get: () => LO.indexOf(cur) }, other: { get: () => (LO.length > 1 ? GUNS[LO[1 - LO.indexOf(cur)]].name : '') },
    busy: { get: () => cyc >= 0 }, adsRate: { get: () => G.adsRate || 14 }, scope: { get: () => G.scope || 0 }, zoom: { get: () => G.zoom || 0 }, line: { get: () => !!G.line } });      // (zoom: player.js, the field of view aimed)

  function fallback() {      // if a detailed model failed to build: a plain stand-in so the game still plays
    const root = new THREE.Group(), b = new MO.Builder();
    b.box('steel_blue', 0.045, 0.06, 0.34, 0, 0, -0.05, { ch: 0.006 }); b.cyl('steel_blue', 0.011, 0.011, 0.27, 0, 0.005, -0.35, { rx: Math.PI / 2, seg: 8 });
    b.box('walnut', 0.04, 0.045, 0.2, 0, -0.035, -0.3, { ch: 0.01 }); b.box('walnut', 0.04, 0.11, 0.05, 0, -0.08, 0.06, { ch: 0.01, rx: 0.3 }); b.box('walnut', 0.04, 0.1, 0.3, 0, -0.03, 0.3, { ch: 0.012, rx: -0.12 });
    const gun = new THREE.Group(); root.add(gun); b.build(gun, { layer: 1, cast: false, receive: false, ao: false });
    const mag = new THREE.Group(), mb = new MO.Builder(); mb.box('steel_dark', 0.028, 0.2, 0.04, 0, -0.1, 0, { ch: 0.004 }); mb.build(mag, { layer: 1, cast: false, receive: false, ao: false }); mag.position.set(0, -0.03, -0.1); gun.add(mag);
    const g = () => new THREE.Group(), bolt = g(), trigger = g(), rhand = g(), lhand = g(); gun.add(bolt); gun.add(trigger); root.add(rhand); root.add(lhand);
    return { root: root, gun: gun, bolt: bolt, mag: mag, trigger: trigger, rhand: rhand, lhand: lhand, muzzle: new THREE.Vector3(0, 0.005, -0.49), eject: new THREE.Vector3(0.03, 0.02, -0.02), sight: new THREE.Vector3(0, 0.05, 0.08), magWell: new THREE.Vector3(0, -0.03, -0.1) };
  }
  /* take gun i into the hands (the model, its numbers, the muzzle flash) */
  function use(i) {
    if (root) root.visible = false;
    cur = i; G = GUNS[i]; S = ST[i]; M = S.M; root = M.root; W.model = M;
    if (G.bolt && S.open && S.ammo > 0) S.open = false;      // put away part-way through a reload: the bolt is closed on what is in
    if (flash) { root.add(flash); flash.position.copy(M.muzzle); flash.position.z -= 0.03; }
  }
  /* gun i's model, built the first time a mission hands it out */
  function build(i) {
    if (ST[i].M) return; let m; try { m = MO.gunModel ? MAKE[i]() : fallback(); } catch (e) { MO.errors.push('gun ' + e.message); m = fallback(); }
    ST[i].M = m; m.root.visible = false; MO.R.camera.add(m.root); ST[i].lBase = m.lhand.position.clone(); ST[i].rBase = m.rhand.position.clone(); ST[i].magBase = m.mag.position.clone(); m.id = i; if (MO.looks) MO.looks.dress();
  }
  /* the two guns this mission gives (indices into GUNS, the first in the hands) */
  function pickTwo(lo) {
    const q = MO.params && MO.params.get('guns'); if (q) lo = q.split(',').map(Number);
    lo = (lo || [0, 1]).filter((i, k, a) => GUNS[i] && a.indexOf(i) === k).slice(0, 2); return lo.length ? lo : [0, 1];
  }
  function loadout(lo) { LO = pickTwo(lo); LO.forEach(build); }
  W.models = () => ST.map((s) => s.M).filter(Boolean);      // (the Locker: js/looks.js)
  const missionGuns = () => MO.missions && MO.missions.current && MO.missions.current.guns;
  W.ahead = () => pickTwo(missionGuns()).map((i) => () => build(i));      // (the two models one at a time, for the start-up: init then finds them made)
  W.init = () => {
    loadout(missionGuns());
    // a faint fill that only the gun's camera sees, so the hands and receiver keep their form in the dark
    const fill = new THREE.PointLight(new THREE.Color(0.78, 0.8, 0.88), 1.25, 3, 1.2); fill.position.set(-0.25, 0.3, 0.15); fill.layers.set(1); MO.R.camera.add(fill);
    /* muzzle flash, new every shot (uSeed): tongues of burning gas of uneven length and width round a small white-hot core, facing you, and a
       ragged flame thrown forward out of the muzzle, seen from the side. White-hot in the middle, orange at the ragged edges. (Until 25 December
       2026 a round yellow glow, much the same for every shot, that covered what you shot at.) */
    const U = { uSeed: { value: 0 }, uA: { value: 0 } }, burn = (main) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 vUv; uniform float uSeed, uA;
        float h(float n){ return fract(sin(n * 91.7 + uSeed * 311.7) * 43758.5); }
        float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
        vec3 heat(float a){ return mix(vec3(2.6, 0.75, 0.12), vec3(6.0, 4.3, 2.1), smoothstep(0.25, 1.0, a)) * a; }
        void main(){ float a = 0.0; ${main} gl_FragColor = vec4(heat(min(a, 1.4)) * uA, 1.0); }` });
    flashMat = burn(`vec2 q = (vUv - 0.5) * 2.0; float d = length(q);
          for (int i = 0; i < 6; i++) { float k = float(i), an = (k + 0.85 * h(k + 1.0)) * 1.0472, ln = 0.3 + 0.68 * h(k + 11.0) * h(k + 17.0) + 0.12 * h(k + 19.0), wd = 0.09 + 0.12 * h(k + 23.0);
            vec2 e = vec2(cos(an), sin(an)); float x = dot(q, e) / ln, y = dot(q, vec2(-e.y, e.x)) + 0.05 * (n1(x * 7.0 + k * 9.0) - 0.5);
            float w = wd * (0.35 + 1.5 * x) * (1.0 - x) + 1e-4; a += step(0.0, x) * step(x, 1.0) * smoothstep(w, w * 0.15, abs(y)) * (1.0 - x) * 0.95; }
          a = a * smoothstep(1.0, 0.8, d) + 1.3 * exp(-d * d * 42.0) + 0.16 * exp(-d * d * 7.0) * smoothstep(1.0, 0.6, d);`);
    const side = burn(`float x = vUv.x, y = (vUv.y - 0.5) * 2.0 + 0.5 * x * (n1(x * 9.0 + 40.0) - 0.5), ln = 0.45 + 0.55 * h(61.0); x /= ln;
          float w = (0.16 + 1.5 * x) * (1.0 - x) * (0.75 + 0.5 * n1(vUv.x * 14.0 + 71.0)) + 1e-4;
          a = step(x, 1.0) * smoothstep(w, w * 0.1, abs(y)) * pow(max(0.0, 1.0 - x), 0.8) * smoothstep(0.0, 0.04, x);`);
    flash = new THREE.Group(); const fwd = new THREE.PlaneGeometry(0.34, 0.15).translate(0.17, 0, 0).rotateY(Math.PI / 2);      // (fwd: along the barrel, from the muzzle on)
    [[new THREE.PlaneGeometry(0.3, 0.3), flashMat], [fwd, side], [fwd.clone().rotateZ(Math.PI / 2), side]].forEach((q) => { const m = new THREE.Mesh(q[0], q[1]); m.layers.set(1); m.renderOrder = 30; m.frustumCulled = false; flash.add(m); });
    flash.visible = false;
    // the scope's view (SCOPE_FS, below): a full-screen square drawn by the gun's camera, over the world and before the HUD
    scopeMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
      uniforms: { uK: { value: 0 }, uAsp: { value: 1.78 }, uOff: { value: new THREE.Vector2() }, uR: { value: 0.9 }, uPx: { value: 0.002 }, uDark: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SCOPE_FS });
    scopeQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), scopeMat); scopeQ.frustumCulled = false; scopeQ.layers.set(1); scopeQ.renderOrder = 60; scopeQ.visible = false; MO.R.camera.add(scopeQ);
    scopeEl = document.querySelector('#scope .sc-l'); if (scopeEl) scopeEl.querySelectorAll('i').forEach((e) => { e.style.display = 'none'; });      // the page's black mask round the glass stays (true black, over the picture's grade) and follows the eye; its reticle is drawn here now
    use(LO[0]); W.reset();
  };
  /* The scope's view (December 2026, after a period telescopic sight rather than a modern one): what you see through the
     eyepiece is a disc filling most of the screen's height inside a thick black ring (the eyepiece's housing, its edge
     soft because it is out of focus), the glass a little brighter in the middle (it gathers light) and darker toward its
     edge, with a faint warm cast, a few specks of dust and a thin lit rim; the reticle is a fine cross with heavy bars in
     from the sides and a pointed post from below whose tip is the aim. When the eye is not square behind the glass (you
     turn, walk, breathe, or the rifle kicks) the disc slides off the middle and a crescent of shadow comes in from the
     far side (uOff, half screen heights); the reticle stays on the aim. It is drawn as a factor on the picture (the frame
     is floating point, so over 1 brightens), and it fades in as the rifle reaches your eye, through a moment of dark.
     The black outside the glass is the page's own mask (#scope .sc-l in index.html, 94 vmin across), moved with the eye
     (scopeEl), because the picture's grade lifts the darkest blacks toward blue. */
  const SCOPE_FS = `precision highp float; varying vec2 vUv; uniform float uK, uAsp, uR, uPx, uDark; uniform vec2 uOff;
    float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec2 q = (vUv - 0.5) * 2.0; q.x *= uAsp;
      float R = uR, e = max(uPx * 2.0, R * 0.045), r1 = length(q - uOff), r2 = length(q + uOff * 1.8), rr = r1 / R;
      float open = smoothstep(R, R - e, r1) * smoothstep(R * 1.08, R * 0.9, r2);
      vec3 lens = vec3(1.16, 1.11, 1.0) * (1.0 - 0.45 * pow(smoothstep(0.45, 1.0, rr), 1.6));
      lens *= 1.0 - 0.08 * step(0.9, vn(q * 23.0 + 3.1)) * smoothstep(0.95, 0.4, rr) - 0.05 * step(0.93, vn(q * 61.0));
      lens *= 1.0 + 0.7 * smoothstep(R - e * 1.7, R - e * 0.8, r1) * smoothstep(R - e * 0.15, R - e * 0.7, r1) * clamp(0.4 - (q.y - uOff.y) / R, 0.0, 1.0);
      float px = uPx, w = px * 0.6;
      float cr = max(1.0 - smoothstep(w, w + px, abs(q.y)), (1.0 - smoothstep(w, w + px, abs(q.x))) * step(0.0, q.y));
      float bw = px * 1.5 + R * 0.0065, bars = (1.0 - smoothstep(bw, bw + px, abs(q.y))) * smoothstep(R * 0.3 - px, R * 0.3 + px, abs(q.x));
      float pw = R * 0.017 + px, post = (1.0 - smoothstep(pw - px, pw, abs(q.x))) * smoothstep(-px, px, -q.y - abs(q.x) * 2.4);
      vec3 f = lens * (1.0 - 0.97 * max(max(cr, bars), post)) * open;
      f *= 1.0 - uDark;
      gl_FragColor = vec4(mix(vec3(1.0), f, uK), 1.0); }`;
  let scopeQ = null, scopeMat = null, scopeEl = null, eyeLx = 0, eyeLy = 0, elX = 0, elY = 0;
  const eyeX = MO.spring(90, 9), eyeY = MO.spring(90, 9);      // where the eye is behind the glass (half screen heights): a loose spring, so the disc wobbles back into line
  /* the start of a mission (or a checkpoint): the mission's two guns, full, the first in the hands */
  W.reset = (lo) => {
    loadout(lo || missionGuns());
    W.nades = 2; W.stowK = 0; W.inspT = 0; meleeT = 0; tap = 0; W.asked = ''; askT = 0; owe = false; fade = 0; W.shooting = false; meleeCool = 0; melTgt = null; melLanded = true; for (const q in rc) rc[q].x = rc[q].v = 0; W.reloading = false; cool = 0; rT = 0; heat = 0; swT = 0; owed = 0; smokeH = 0; wasFire = false;
    cyc = -1; rl = null; breath = 1; gasp = 0; gaspLock = false; steadyK = 0; scoped = false; W.holding = false; W.gasping = false; W.breath = 1; W.scopeK = 0; W.swayP = W.swayY = 0;
    ST.forEach((s, i) => { s.ammo = GUNS[i].mag; s.reserve = GUNS[i].reserve; s.open = false;
      if (s.M) { s.M.mag.position.copy(s.magBase); s.M.mag.rotation.set(0, 0, 0); s.M.mag.visible = !GUNS[i].bolt; s.M.lhand.position.copy(s.lBase); s.M.lhand.quaternion.set(0, 0, 0, 1); s.M.rhand.position.copy(s.rBase); s.M.rhand.quaternion.set(0, 0, 0, 1); s.M.rhand.visible = true; if (s.M.bhand) s.M.bhand.visible = s.M.ahand.visible = false; if (s.M.chand) s.M.chand.visible = false; s.M.root.visible = false; } });
    if (ST[LO[0]].M) use(LO[0]);
  };
  /* a pouch from the fallen: rounds for both guns */
  W.addAmmo = () => { LO.forEach((i) => { ST[i].reserve = Math.min(GUNS[i].cap, ST[i].reserve + GUNS[i].pouch); }); };
  W.needsAmmo = () => LO.some((i) => ST[i].reserve < GUNS[i].cap);
  /* a supply point: both guns back to what you set out with, and two grenades; false if nothing was short */
  W.ready = () => LO.every((i) => ST[i].ammo >= GUNS[i].mag * 0.6 && ST[i].reserve >= GUNS[i].reserve * 0.6);      // loaded, with most of what a restock gives (a mission's pause ends early for a man who needs no more of it: bridge.js)
  W.restock = () => { let did = false; LO.forEach((i) => { if (ST[i].reserve < GUNS[i].reserve) { ST[i].reserve = GUNS[i].reserve; did = true; } }); if (W.nades < 2) { W.nades = 2; did = true; } return did; };
  /* both guns full, and two grenades: what coming back in at a checkpoint gives (mission 3's, after the blast) */
  W.refill = () => { LO.forEach((i) => { const s = ST[i]; s.ammo = Math.max(s.ammo, GUNS[i].mag); s.reserve = Math.max(s.reserve, GUNS[i].reserve); s.open = false; }); W.nades = Math.max(W.nades, 2); if (W.reloading) { W.reloading = false; rl = null; } };
  W.startReload = () => { if (W.reloading || swT > 0 || meleeT > 0 || cyc >= 0 || owe || S.ammo >= G.mag || S.reserve <= 0 || !MO.mp && MO.actions.throwT >= 0) return; W.reloading = true; rEmpty = S.ammo === 0; rDur = rEmpty ? G.rEmpty : G.rFull; rT = 0; rStage = 0;
    if (G.bolt) rl = { ph: S.open ? 'round' : 'open', t: 0, T: 0, s1: false, in: false, stop: false, p0: null }; };
  /* the magazine is home: its rounds count from here (in Warzone only when the reload is over, as before) */
  function load() { const n = Math.min(G.mag - S.ammo, S.reserve); S.ammo += n; S.reserve -= n; }
  /* the hands leave the reload, or the end of the bolt's cycle, for something else: the bolt is shut on whatever is in */
  W.leave = () => {
    if (!W.reloading && cyc < 0) return;
    if (cyc >= 0 && cycOpen) S.open = true;
    if (S.open && S.ammo > 0) { S.open = false; MO.audio && MO.audio.play('bolt_down', { vol: 0.7 }); }
    W.reloading = false; rl = null; cyc = -1; fade = 1;
  };
  const bolted = () => cyc < 0 || cycShell && (cycOpen || cyc >= 0.73);      // the case is out and the bolt is home (or stays back, on the last round): the rest of the cycle is only the hand going back
  /* swap to the gun in slot k (0 or 1): the one in the hands goes down, the other comes up */
  W.swap = (k) => { const i = LO[k]; if (i === undefined || i === cur || swT > 0 || !MO.player.alive) return;
    if (cyc >= 0 && cycOpen) S.open = true; if (!MO.mp) { if (W.reloading || cyc >= 0) fade = 1; owe = false; if (W.asked === 'r') W.asked = ''; } W.reloading = false; rl = null; cyc = -1; W.inspT = 0; swTo = i; swT = 0.56; MO.audio && MO.audio.play('cloth', { vol: 0.8 }); };

  /* where a round can go: a cone that opens when moving, in the air and with sustained fire (h), and closes when aiming and crouched. The gap in the crosshair
     is this same cone (hud.js): until 25 December 2026 it had a sum of its own, which left out crouching, being in the air and most of the gun's own heat */
  const cone = (h) => { const P = MO.player; return (MO.lerp(G.hip, G.ads, P.aimK) + MO.sat(P.speed / 6) * 0.02 * (1 - 0.6 * P.aimK) + h * MO.lerp(G.heatHip, G.heatAds, P.aimK)) * (P.crouchK > 0.5 ? 0.75 : 1) * (P.grounded ? 1 : 2.2); };
  function fire() {
    const P = MO.player, cam = MO.R.camera, A = MO.audio;
    if (sinceShot > 0.35) { shotI = 0; p0 = P.pitch; owed = 0; drift = 0; patK = 1 + (Math.random() * 2 - 1) * RCL.burst; }
    const pat = (shotI < PAT.length ? PAT[shotI] : PAT[4 + (shotI - 4) % (PAT.length - 4)]) * patK; shotI++;      // where in the burst this round is (this burst's own scale of the path)
    S.ammo--; P.shots++; cool += 60 / G.rpm; heat = Math.min(1, heat + G.heat); sinceShot = 0;
    const spread = cone(heat);
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
    cam.getWorldDirection(v1); v2.set(0, 1, 0).applyQuaternion(cam.quaternion); v3.crossVectors(v1, v2);
    v1.addScaledVector(v3, Math.cos(a) * r).addScaledVector(v2, Math.sin(a) * r).normalize();
    const ox = cam.position.x, oy = cam.position.y, oz = cam.position.z;
    let d = RANGE, tag = null; const wh = MO.phys.ray(ox, oy, oz, v1.x, v1.y, v1.z, RANGE, hit, true); if (wh) d = hit.t;
    const eh = MO.enemies.rayHit(ox, oy, oz, v1.x, v1.y, v1.z, d);
    root.updateWorldMatrix(true, false); v2.copy(M.muzzle).applyMatrix4(root.matrixWorld);       // the muzzle in the world, for the tracer and the light
    const ex = eh ? ox + v1.x * eh.t : ox + v1.x * d, ey = eh ? oy + v1.y * eh.t : oy + v1.y * d, ez = eh ? oz + v1.z * eh.t : oz + v1.z * d;
    MO.fx.tracer(v2.x, v2.y, v2.z, ex, ey, ez, true, MO.looks && MO.looks.tracer);
    W.shotN = (W.shotN || 0) + 1; W.shotX = ex; W.shotY = ey; W.shotZ = ez;      // (Versus, mp.js: the others are told where each round went, to draw it)
    // a man struck: wounds.js applies the hit (a headshot always kills; the part struck, where it went in and came out, for
    // his reaction and his fall), the blood and the marks, and takes a rifle round on through him into a man behind; through:
    // it came out of the last man it struck and goes on to the wall or the ground behind him (d)
    let through = false;
    if (eh) { P.hits++; const man = eh.e, at = eh.t; through = MO.wounds.bullet(eh, ox, oy, oz, v1.x, v1.y, v1.z, d, G); if (MO.nerve) MO.nerve.crack(ox, oy, oz, v1, through ? d : at, man, G); }
    else if (MO.nerve) MO.nerve.crack(ox, oy, oz, v1, d, null, G);      // (the men it passes close to: nerve.js)
    if (wh && (!eh || through)) { tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind;
      MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag, v1);      // (v1: the way the round was going, so sparks and chips glance off the right way)
      const sn = tag === 'puddle' ? 'hit_water' : tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : (tag === 'stone' ? 'hit_stone' : 'hit_dirt');
      A && A.play(sn, { x: hit.x, y: hit.y, z: hit.z, vol: 0.7 }); if (tag === 'stone' || tag === 'metal') { if (Math.random() < 0.18) A && A.play('ricochet', { x: hit.x, y: hit.y, z: hit.z, vol: 0.5 }); } }
    // feel: sound, flash, light, brass, recoil
    A && A.play(G.sound || 'shot', { vol: 1, pitch: G.pitch });
    flashT = 0.05; flashMat.uniforms.uSeed.value = Math.random(); flash.rotation.z = Math.random() * 6.28; flash.scale.setScalar((0.75 + Math.random() * 0.6) * (G.clip || G.bolt ? 1.25 : 1) * (MO.mp ? 1 : 1 - 0.3 * P.aimK));      // (aimed, a little smaller: it is in front of what you aim at)
    MO.fx.light(v2.x, v2.y, v2.z, [1, 0.62, 0.28], 9, 16, 0.07, W.flashOnGun); MO.R.mFinal.uniforms.uFlash.value = 0.012;      // (the gun and hands get only W.flashOnGun of it)
    const thin = MO.mp ? 1 : 1 - 0.35 * P.aimK; MO.fx.muzzleSmoke(v2.x, v2.y, v2.z, v1.x, v1.y, v1.z, thin); MO.fx.shotSmoke(v2.x, v2.y, v2.z, v1.x, v1.y, v1.z, G.auto ? 2 : 5, thin);
    v3.copy(M.eject).applyMatrix4(root.matrixWorld); const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    if (!G.bolt) MO.fx.shell(v3.x, v3.y, v3.z, rx * (1.6 + Math.random()) + P.vel.x, 1.4 + Math.random() * 0.8, rz * (1.6 + Math.random()) + P.vel.z, G.clip ? 1 : 0);      // (a bolt gun's case comes out when the bolt is drawn)
    if (G.clip && S.ammo === 0) { A && A.play('ping', { vol: 0.9 }); MO.fx.shell(v3.x, v3.y, v3.z, rx * 0.6 + P.vel.x, 2.6, rz * 0.6 + P.vel.z, 2); }      // the empty clip goes with the last case
    const k = MO.lerp(1, 0.62, P.aimK) * (P.proneK > 0.5 ? 0.6 : P.crouchK > 0.5 ? 0.85 : 1) * G.kick;      // aimed, crouched and above all lying down, the gun is held steadier
    sp.kz.v += 1.5 * k; sp.kp.v += 1.1 * k; sp.ky.v += (Math.random() - 0.5) * 1.3 * k; sp.kr.v += (Math.random() - 0.5) * 1.6 * k;
    const vk = (!MO.mp && G.hk) || G.vk || 1, ak = 1 - 0.4 * P.aimK, vr = 1 + (Math.random() * 2 - 1) * RCL.up;      // vr: this round's own strength (up and down)
    rc.z.x += 0.016 * vk * ak * (0.8 + 0.4 * Math.random()); rc.p.x += 0.026 * vk * ak * vr; rc.r.x += (Math.random() - 0.35) * 0.03 * vk; rc.y.x += (Math.random() - 0.5) * 0.018 * vk;
    if (G.act) A && A.play(G.act, { vol: 0.9, delay: 0.028 }); MO.buzz(G.auto ? 22 : 60, G.auto ? 0.5 : 1);
    /* the view: a kick up that comes back (kickP; a rifle's is bigger, being gone before the next shot), a climb (pitch: pull
       down against it; once the gun stops, 70% of what is left of it eases back, W.update) and the burst's sideways path (PAT,
       in kickY and yaw). Then what never moves where the rounds go and follows Settings > Camera shake: a roll every shot, a
       punch of the field of view (fovT, per cent: the view jumps back as if the stock shoved you), and through a long burst
       a wobble (fx trauma). */
    P.kickP += 0.019 * k * vr * (1 + heat * 0.5) * (G.auto ? 1 : 1.35);
    const climb = 0.0052 * k * vr; P.pitch += climb; owed += climb * 0.7;
    drift = MO.clamp(drift + (Math.random() * 2 - 1) * RCL.walk, -1, 1);
    P.kickY += (pat * 0.007 + (Math.random() - 0.5) * 0.006) * k;
    P.yaw += (pat * 0.0025 + drift * RCL.side + (Math.random() - 0.5) * RCL.jit) * k;
    const sk = MO.shakeK === undefined ? 1 : MO.shakeK;
    if (MO.fx.fireShake) MO.fx.fireShake(k * (G.auto ? 0.5 : 0.75));      // a short hard shake of the picture only (fx.js: added after the shot, so it never moves where rounds go)
    P.kickR += (Math.random() < 0.6 ? 1 : -1) * (0.5 + 0.5 * Math.random()) * 0.016 * Math.min(k, 1.6) * sk; MO.fx.joltCap(G.auto ? 0.14 : 0.36, G.auto ? 0.65 : 0.5);
    P.fovT = Math.min(4, P.fovT + 1.1 * k * (G.auto ? 0.75 : 1.1)); smokeH = Math.min(1, smokeH + (G.smoke || 0.05));
    boltZ = 0.045; P.noise = 1; MO.emit('shot', P.pos.x, P.pos.z);
    if (G.bolt) { cyc = 0; cycOpen = S.ammo === 0; cycS1 = cycS2 = cycShell = false; }      // now the bolt, by hand (the last round: it stays back)
    if (G.scope) { eyeY.v += 0.55 * k; eyeX.v += (Math.random() - 0.5) * 0.4 * k; }      // the kick throws the glass off your eye (the scope's view, above)
  }

  /* melee (F): a butt stroke. The gun is drawn back a moment, then swung round so the stock sweeps in from the right and
     drives forward into the middle of the view (the muzzle swings out to the right, as when a rifleman swings his butt): the blow lands 0.19 s after the key (MEL.land), is held a moment, and the gun is back at the ready by 0.62 s. The soldier
     within reach when you press is the one you swing at: you lunge the last metre or so at him and your view turns a little
     toward him. The damage lands at contact, not on the key, with a thump you feel (the view knocked down and over, a jolt,
     a deep thud); a miss swings on through, and a wall or a tree in front takes the stock with a knock. Silent: it kills
     outright from behind or on a soldier who hasn't seen you, and does 90 otherwise. (Until December 2026 a quick jab with
     the muzzle that hurt on the key.) */
  const MEL = { dur: 0.62, land: 0.19, reach: 2.3 }, MQ = new THREE.Quaternion(), ME = new THREE.Euler(), MH = {};
  const STRIKE_P = new THREE.Vector3(0.08, -0.085, -0.56), STRIKE_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.28, -0.95, 0.3, 'YXZ'));      // where the grip is, and how the gun is turned, as the blow lands (in the view)
  let melTgt = null, melLanded = false, melSwung = false, melHit = 0;      // who you swing at; whether the blow has landed; what it hit (1 a man, 2 a wall)
  function inReach(r) {
    const P = MO.player, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null, bd = r;
    for (const s of MO.enemies.list) { if (!s.alive || Math.abs(s.y - P.pos.y) > 1.2) continue; const dx = s.x - P.pos.x, dz = s.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && d > 0.01 && (dx * fx + dz * fz) / d > 0.5 && MO.phys.los(P.pos.x, P.pos.y + 1.2, P.pos.z, s.x, s.y + 1.2, s.z)) { bd = d; best = s; } }
    return best;
  }
  function melee() {
    const P = MO.player, A = MO.audio; meleeCool = 0.8; W.scopeK = 0; meleeT = MEL.dur; melLanded = false; melSwung = false; melHit = 0; W.inspT = 0;
    A && A.play('cloth', { vol: 0.8 }); A && A.play('swing', { vol: 0.9, delay: 0.08 });
    melTgt = inReach(MEL.reach);
    if (melTgt) { const dx = melTgt.x - P.pos.x, dz = melTgt.z - P.pos.z, d = Math.hypot(dx, dz), L = Math.min(1.2, (d - 1.15) * 0.8);
      if (L > 0.05) P.lunge(dx / d * L / 0.17, dz / d * L / 0.17, 0.17); }
    P.kickP += 0.008; P.kickY -= 0.012;      // (the head comes up and round a touch as you draw back)
  }
  function meleeLand() {
    const P = MO.player, A = MO.audio, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); melLanded = true;
    const best = melTgt && melTgt.alive && Math.hypot(melTgt.x - P.pos.x, melTgt.z - P.pos.z) < MEL.reach ? melTgt : inReach(1.9);
    if (!best) {      // nobody there: a wall or a tree in front takes the stock
      if (MO.phys.ray(P.pos.x, P.pos.y + P.eye - 0.25, P.pos.z, fx, 0, fz, 1.1, MH, true)) { melHit = 2; const tag = MH.box ? MH.box.tag : MO.ground.at(MH.x, MH.z).kind;
        A && A.play('melee_wall', { x: MH.x, y: MH.y, z: MH.z, vol: 0.9 }); MO.fx.impact(MH.x, MH.y, MH.z, MH.nx, MH.ny, MH.nz, tag); MO.buzz(60, 0.7); MO.fx.jolt(0.3); P.kickP -= 0.012; P.kickY -= 0.02; P.lungeT = 0; P.vel.x *= 0.2; P.vel.z *= 0.2; }
      return;
    }
    melHit = 1;
    const d = Math.max(0.01, Math.hypot(best.x - P.pos.x, best.z - P.pos.z)), tx = (P.pos.x - best.x) / d, tz = (P.pos.z - best.z) / d;
    const behind = Math.sin(best.h) * tx + Math.cos(best.h) * tz < 0.15, unaware = best.state !== 'combat';
    const killed = best.hit(behind || unaware ? 999 : 90, false, fx, fz, true, { x: best.x - fx * 0.25, y: best.y + 1.3 - best.crouch * 0.4, z: best.z - fz * 0.25, f: MO.TUNE.enemy.fall.melee, kind: 'melee' });
    A && A.play('melee_hit', { x: best.x, y: best.y + 1.3, z: best.z, vol: 1 }); MO.fx.impact(best.x - fx * 0.3, best.y + 1.45 - best.crouch * 0.4, best.z - fz * 0.3, -fx, 0.2, -fz, 'cloth'); MO.emit('hit', false, killed, killed && (behind || unaware));      // (dust off his coat: a blunt blow draws no blood)
    MO.buzz(110, 1); MO.fx.jolt(0.55); P.kickP -= 0.022; P.kickY -= 0.034; P.kickR -= 0.022; P.lungeT = 0; P.vel.x *= 0.15; P.vel.z *= 0.15;      // the blow stops you dead: the view knocked back the other way
    if (killed && (behind || unaware) && !(MO.enemies.inCombat > 0)) MO.emit('msg', MO.T('Silent takedown'));
  }
  /* a grenade needs both hands: not while they are busy with the gun (actions.js lowers it on its sling with W.stowK, 0 to 1) */
  W.canThrow = () => MO.mp ? !W.reloading && swT <= 0 && meleeT <= 0 && cyc < 0 && W.scopeK < 0.3 && !rl : swT <= 0 && meleeT <= 0 && !owe && bolted();      // (a reload, and the scope, are left for it: W.leave)
  W.throwKick = () => { sp.dy.v -= 1.4; sp.kp.v -= 1.6; sp.kr.v += 1.2; };
  /* the bolt gun's moving parts: the bolt (lift and draw, 0 to 1), and the right hand, which leaves the grip for the knob.
     Off the grip the right hand is a second model, a fist closed round the knob (M.bhand, its origin the knob's centre), and
     the grip hand is hidden while it is out. On its way the fist goes from the middle of the grip hand's fist (M.grip) in a
     small arc out to the right, so it never passes through the stock. */
  const LIFT = 1.35, DRAW = 0.075, LOW = new THREE.Vector3(0.03, -0.1, 0.05);      // LOW: down by the belt, out of view
  const kv = new THREE.Vector3(), hv = new THREE.Vector3(), gv = new THREE.Vector3();
  function knob(out, lift, back) {       // the knob's centre, the bolt lifted and drawn back by these
    const a = lift * LIFT, c = Math.cos(a), s = Math.sin(a), k = M.knob;
    return out.set(k.x * c - k.y * s + M.bore.x, k.x * s + k.y * c + M.bore.y, k.z + M.bore.z + back * DRAW);
  }
  function reach(out, to, k) { return out.copy(M.grip).lerp(to, k).add(gv.set(0.022, -0.012, 0).multiplyScalar(Math.sin(Math.PI * k))); }
  /* A reload, one round at a time. ROUND_K: a round's way up from the belt and down into the open action, from where it ends
     (SEAT, from the bore's height); the hand holding it (M.ahand) goes with it, lets go at 0.42 s and lifts away. OPEN_K,
     LOAD_K and SHUT_K: what the bolt and the thumb do to the rifle meanwhile, on top of SC.rlPose. */
  const SEAT = new THREE.Vector3(0.002, 0.004, -0.016), aq = new THREE.Quaternion(), av = new THREE.Vector3();
  const ROUND_K = [[0.12, 0.05, -0.205, 0.075, -0.4, 0.9, -0.5, 1], [0.25, 0.042, -0.02, 0.03, 0.35, 0.8, -0.4], [0.34, 0.010, 0.018, 0.002, 0.08, 0.12, -0.1], [0.42, 0, 0, 0, 0, 0, 0, 1], [0.56, 0.030, 0.022, 0.016, 0.1, 0.3, -0.3, 1]];
  const OPEN_K = [[0, 0, 0, 0, 0, 0, 0, 1], [0.17, 0, -0.004, 0, 0.012, 0, -0.018], [0.28, 0.002, 0.005, 0.002, 0.02, -0.01, 0.085], [0.39, 0, -0.005, 0.026, -0.04, 0.008, 0.03], [0.5, 0, 0, 0.004, -0.004, 0, 0.008]];
  const LOAD_K = [[0, 0, 0, 0, 0, 0, 0], [0.16, 0.002, -0.008, 0.003, -0.032, 0.014, 0.036], [0.33, 0, -0.002, 0, 0.004, 0, 0.01], [0.42, -0.002, -0.017, 0.004, -0.046, 0.01, -0.062], [0.5, 0.001, 0.003, 0, 0.014, -0.004, 0.018], [0.56, 0, 0, 0, 0, 0, 0]];
  const SHUT_K = [[0, 0, 0, 0, 0, 0, 0, 1], [0.12, 0, -0.003, 0.005, -0.006, 0, 0.012], [0.25, 0, 0.004, -0.024, 0.034, 0.005, 0.02], [0.33, -0.001, -0.008, -0.006, -0.022, 0, -0.08], [0.45, 0, 0.001, 0, 0.008, 0, 0.012], [0.56, 0, 0, 0, 0, 0, 0, 1], [0.7, 0, 0, 0, 0, 0, 0, 1]];
  function roundHand(t) { way(ROUND_K, t, W6); av.set(W6[0], W6[1] + M.bore.y, W6[2]).add(SEAT); aq.setFromEuler(CE.set(W6[3], W6[4], W6[5])); }      // where the round is, and its hand
  W.update = (dt) => {
    const P = MO.player, I = MO.input, A = MO.audio;
    cool -= dt; heat = Math.max(0, heat - dt * 1.6); dryT -= dt; noneT -= dt; meleeT = Math.max(0, meleeT - dt); meleeCool -= dt; W.inspT = Math.max(0, W.inspT - dt); sinceShot += dt;
    const solo = !MO.mp, kept = solo || !MO.touch; tap = !kept || !P.alive || !solo && (MO.mp.menu || MO.mp.state !== 'match') ? 0 : I.fireP ? TAP : Math.max(0, tap - dt);
    const able = !W.reloading && !(W.stowK > 0.02);      // (a button still down stops no run while no round can come from it: in a reload, empty, a grenade in hand, or the M1's one round gone. A new click on an empty gun does: it reloads)
    W.shooting = kept && P.alive && (able && (I.fire && S.ammo > 0 && (G.auto || MO.touch) || tap > 0) || sinceShot < (MO.touch ? 0.45 : 0.2));
    const thr = solo && MO.actions.throwT >= 0;
    if (solo) {
      const k = I.meleeP ? 'f' : I.nadeP ? 'g' : I.reloadP ? 'r' : '';
      if (k) { W.asked = k; askT = k === 'r' ? 1.15 : k === 'f' && meleeT > 0 || k === 'g' && thr ? 0.3 : 0.75; }      // (R long enough for the bolt; a second F or G only near the end of the first, so a double tap does it once)
      else if (W.asked && (askT -= dt) <= 0) W.asked = '';
      if (!P.alive || MO.R.hideWeapon) W.asked = '';
    }
    if (P.alive && !MO.R.hideWeapon && !(W.stowK > 0.02)) {      // (not while the hands are on a grenade)
      if (I.slotP) W.swap(I.slotP - 1); else if (I.swapP && LO.length > 1) W.swap(1 - LO.indexOf(cur));
      if (owe && meleeT <= 0) { owe = false; cyc = 0; cycOpen = S.ammo === 0; cycS1 = cycS2 = cycShell = false; }
      if (!solo) { if (I.reloadP) W.startReload(); }
      else if (W.asked === 'r' && (W.reloading || swT <= 0 && meleeT <= 0 && cyc < 0 && !thr)) { W.asked = ''; W.startReload(); }
      if (G.bolt && rl && (I.fire && !wasFire || kept && I.fireP) && S.ammo > 0) rl.stop = true;       // firing ends a round-by-round reload with what is in
      if (!solo) { if (I.meleeP && meleeCool <= 0 && !W.reloading && swT <= 0 && cyc < 0) melee(); }
      else if (W.asked === 'f' && meleeCool <= 0 && swT <= 0 && !thr && (bolted() || !cycShell)) { W.asked = '';
        if (!bolted()) { owe = true; cyc = -1; fade = 1; } else W.leave();
        melee(); }
      if (meleeT > 0 && !melSwung && MEL.dur - meleeT >= 0.1) { melSwung = true; P.kickY += 0.032; P.kickR += 0.02; }      // the swing: the body turns into it
      if (meleeT > 0 && !melLanded) { if (MEL.dur - meleeT >= MEL.land) meleeLand();
        else if (melTgt && melTgt.alive) { let dy = Math.atan2(P.pos.x - melTgt.x, P.pos.z - melTgt.z) - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (Math.abs(dy) < 0.5) P.yaw += dy * Math.min(1, dt * 10); } }      // turn toward him as you swing
      if (I.inspectP && !W.reloading && P.aimK < 0.2 && W.inspT <= 0 && swT <= 0 && cyc < 0) W.inspT = 2.6;
      if (I.fire || I.aim || W.reloading || P.sprintK > 0.5 || meleeT > 0 || cyc >= 0) W.inspT = 0;
      if (MO.settings.autoReload && S.ammo === 0 && S.reserve > 0 && !W.reloading && cool <= 0.05 && swT <= 0) W.startReload();     // automatic reload when the magazine runs dry
      const can = !W.reloading && P.sprintK < 0.35 && !(P.handsK > 0.3) && meleeT <= 0 && swT <= 0 && cyc < 0, ready = can && !(G.bolt && S.open);
      // the Thompson fires while the trigger is held; the rifles once a press (held on a touch screen, the M1 repeats slowly)
      const pull = tap > 0 || (G.auto ? I.fire : (I.fire && (!wasFire || (MO.touch && sinceShot > 0.34))));
      // The gun fires on a clock: each round is due one interval after the last, and what is left of a frame carries over
      // while the trigger is held, so the rate is the same at 30 frames a second as at 144. Nothing is banked while idle.
      if (pull && ready && S.ammo > 0) { let n = 0; while (cool <= 0 && S.ammo > 0 && cyc < 0 && n++ < (G.auto && I.fire ? 4 : 1)) { fire(); tap = 0; } if (cool < -0.05) cool = 0; }
      else { if (cool < 0) cool = 0; if (pull && can && dryT <= 0 && S.ammo === 0) { dryT = 0.35; tap = 0; A && A.play('dry', { vol: 0.7 }); if (S.reserve > 0) W.startReload();
        /* not a round left for it: the pull that clicks brings up the other gun, if that has any (with keys too since 25 December 2026:
           Q in the middle of a fight, for a gun you did not know was empty, is what gets you shot). Nothing in either: say where more is.
           In Warzone only while online play is off (WZ_ONLINE, ../index.html) */
        else if ((solo || window.WZ_ONLINE !== true) && LO.length > 1) { const o = 1 - LO.indexOf(cur), q = ST[LO[o]]; if (q.ammo + q.reserve > 0) W.swap(o);
          else if (noneT <= 0) { noneT = 3; const n = MO.hud.box ? MO.hud.box() : 0; if (n) MO.hud.msg(MO.T('Out of ammunition. There is a box {n} m away.', { n: n })); else MO.hud.msg(MO.T('Out of ammunition. The fallen leave some.')); } } } }
      trig = MO.damp(trig, I.fire && can ? 1 : 0, 30, dt);
    }
    wasFire = I.fire;
    /* recentring, as CoD's view kick does: 0.1 s after the last round, what is owed of the climb eases back down (most of it in
       a third of a second), never below where the burst began, so pulling down against it is never undone */
    if (owed > 0 && sinceShot > 0.1) { const d = Math.min(owed * (1 - Math.exp(-10 * dt)) + 0.02 * dt, owed, Math.max(0, P.pitch - p0)); P.pitch -= d; owed = P.pitch > p0 + 1e-4 ? owed - d : 0; }
    // a hot barrel smokes: rounds fired build smokeH, and once the shooting stops wisps curl up off the muzzle, drawn with the gun
    smokeH = Math.max(0, smokeH - dt * 0.28);
    if (smokeH > 0.12 && sinceShot > 0.1 && P.alive && !MO.R.hideWeapon && (smokeT -= dt) <= 0) { smokeT = 0.03 + 0.06 * (1 - smokeH);
      root.updateWorldMatrix(true, false); v2.copy(M.muzzle).applyMatrix4(root.matrixWorld); MO.fx.barrelSmoke(v2.x, v2.y, v2.z, smokeH * (1 - 0.6 * P.aimK)); }
    // swapping: the gun in the hands drops out of view, the other comes up
    let swK = 0;
    if (swT > 0) { const t0 = swT; swT = Math.max(0, swT - dt); if (t0 > 0.28 && swT <= 0.28) { use(swTo); heat = 0; cool = 0.1; smokeH = 0; } swK = Math.sin(Math.PI * MO.sat(1 - swT / 0.56)); }
    const lBase = S.lBase, magBase = S.magBase;
    let clipT = 0, chOut = false, keep = false;      // the rifle: how far into its reload; its clip hand is the one to see; the bolt is held back
    let lx = 0, ly = 0, lz = 0, my = 0, mrx = 0, tiltR = 0, tiltP = 0, drop = 0, tiltY = 0, rx = 0, rz = 0, magOn = true, grab = 0, rgrab = 0;
    // the bolt gun: the bolt worked by hand after each shot, and its reload a round at a time; the right hand does both
    let bLift = G.bolt && S.open ? 1 : 0, bBack = bLift, hand = 0, roundOn = false, aOut = false;
    if (G.bolt && M.knob) {
      const E = MO.smoother; let out = false;
      if (cyc >= 0) {
        cyc += dt; const t = cyc, end = SC.cyc;
        hand = E((t - 0.06) / 0.16) * (1 - E((t - (end - 0.28)) / 0.2));
        bLift = E((t - 0.2) / 0.1) * (cycOpen ? 1 : 1 - E((t - 0.64) / 0.09)); bBack = E((t - 0.3) / 0.13) * (cycOpen ? 1 : 1 - E((t - 0.48) / 0.13));
        const k = E(t / 0.14) * (1 - E((t - (end - 0.24)) / 0.22)), q = SC.cycPose; tiltR = q.roll * k; tiltP = q.pitch * k; drop = -q.y * k; tiltY = q.yaw * k; rx = q.x * k; rz = q.z * k;
        if (!cycS1 && t > 0.2) { cycS1 = true; A && A.play('bolt_up', { vol: 0.85 }); }
        if (!cycShell && t > 0.43) { cycShell = true; sp.kz.v += 0.5;      // back against the stop: the empty case flies out to the right
          root.updateWorldMatrix(true, false); v3.copy(M.eject).applyMatrix4(root.matrixWorld); const ex = Math.cos(P.yaw), ez = -Math.sin(P.yaw);
          MO.fx.shell(v3.x, v3.y, v3.z, ex * (1.2 + Math.random() * 0.6) + P.vel.x, 1.6 + Math.random() * 0.6, ez * (1.2 + Math.random() * 0.6) + P.vel.z, 1); }
        if (!cycOpen && !cycS2 && t > 0.47) { cycS2 = true; A && A.play('bolt_down', { vol: 0.85 }); }
        if (!cycOpen && cycS2 && t > 0.6 && t - dt <= 0.6) { sp.kz.v -= 0.35; sp.kp.v += 0.3; }
        if (t >= end) { cyc = -1; if (cycOpen) S.open = true; }
        reach(hv, knob(kv, bLift, bBack), hand); out = hand > 0.02;
      } else if (fade > 0 && !W.reloading) {                // left off: the fist back to the grip from wherever it was, and the bolt with it
        const k = E(fade); bLift += (LP.lift - bLift) * k; bBack += (LP.back - bBack) * k; hv.copy(M.grip).lerp(LP.hv, k); out = LP.out && k > 0.04;
        if (LP.rnd) { aOut = out; out = false; roundOn = aOut && LP.rnd > 1; av.copy(S.rBase).add(CLIP_GRIP).lerp(LP.hv, k); aq.set(0, 0, 0, 1).slerp(LP.cq, k); }
      } else if (W.reloading && rl) {
        rl.t += dt; rl.T += dt; const t = rl.t;
        let tk = E(rl.T / 0.3);
        if (rl.ph === 'open') {             // the hand to the knob; up and back
          hand = E((t - 0.04) / 0.16); bLift = E((t - 0.18) / 0.09); bBack = E((t - 0.27) / 0.12);
          if (!rl.s1 && t > 0.18) { rl.s1 = true; A && A.play('bolt_up', { vol: 0.8 }); }
          reach(hv, knob(kv, bLift, bBack), hand); out = hand > 0.02;
          if (t >= 0.5) { rl.ph = 'round'; rl.t = 0; rl.s1 = false; S.open = true; rl.p0 = hv.clone(); }
        } else if (rl.ph === 'round') {     // down out of sight for a round, up over the opening, press it in
          bLift = 1; bBack = 1; hand = 1; if (!rl.p0) rl.p0 = M.grip.clone();      // (the bolt was open already: straight from the grip)
          aOut = !!rl.q0 || t >= 0.12; out = !aOut;
          if (t < 0.12) { roundHand(0.12); const k = E(t / 0.12); if (rl.q0) { av.lerp(rl.p0, 1 - k); aq.slerp(rl.q0, 1 - k); } else hv.copy(rl.p0).lerp(kv.copy(M.grip).add(LOW), k); }
          else roundHand(t);
          roundOn = t > 0.12 && !rl.in;
          if (t >= 0.42 && !rl.in) { rl.in = true; S.ammo++; S.reserve--; A && A.play('mag_in', { vol: 0.45, pitch: 1.5 }); sp.kp.v -= 0.25; }
          if (t >= 0.56) { rl.t = 0; rl.in = false; rl.p0 = av.clone(); rl.q0 = aq.clone(); rl.k = 0.8 + Math.random() * 0.4; if (rl.stop || S.ammo >= G.mag || S.reserve <= 0) rl.ph = 'close'; }
        } else {                            // the hand to the knob; forward and down; back to the grip
          bLift = 1 - E((t - 0.25) / 0.08); bBack = 1 - E((t - 0.12) / 0.13); hand = 1 - E((t - 0.34) / 0.2);
          if (!rl.s1 && t > 0.12) { rl.s1 = true; A && A.play('bolt_down', { vol: 0.8 }); }
          knob(kv, bLift, bBack); reach(hv, kv, hand); out = hand > 0.02;
          if (t < 0.12) { const k = E(t / 0.12); aOut = t < 0.07; out = !aOut; av.copy(kv).add(gv.set(-0.03, 0.004, -0.015)).lerp(rl.p0, 1 - k); aq.setFromEuler(CE.fromArray(SC.boltHand)).slerp(rl.q0, 1 - k); hv.copy(av).sub(gv); }      // (the open hand closes to a fist on the way)
          tk *= 1 - E((t - 0.3) / 0.3);
          if (t >= 0.62) { W.reloading = false; rl = null; S.open = false; }
        }
        const q = SC.rlPose; tiltR = q.roll * tk; tiltP = q.pitch * tk; tiltY = q.yaw * tk; drop = -q.y * tk; rx = q.x * tk; rz = q.z * tk;
        if (rl) {      // the rifle gives to the hand working on it, a little differently for each round
          const ph = rl.ph, n = ph === 'round' ? rl.k || 1 : 1, m = rl.m || (rl.m = [0, 0, 0, 0, 0, 0]), f = 1 - Math.exp(-dt * 30);
          way(ph === 'open' ? OPEN_K : ph === 'round' ? LOAD_K : SHUT_K, rl.t, W6); for (let i = 0; i < 6; i++) m[i] += (W6[i] * n - m[i]) * f;
          rx += m[0]; drop -= m[1]; rz += m[2]; tiltP += m[3]; tiltY += m[4]; tiltR += m[5];
        }
      }
      if (cyc >= 0 || W.reloading) { LP.lift = bLift; LP.back = bBack; LP.out = out || aOut; LP.rnd = aOut ? roundOn ? 2 : 1 : 0; LP.hv.copy(aOut ? av : hv); LP.cq.copy(aq); }
      M.rhand.visible = !out && !aOut; M.bhand.visible = out; M.ahand.visible = aOut;
      if (out) { M.bhand.position.copy(hv); M.bhand.rotation.fromArray(SC.boltHand); M.bhand.scale.setScalar(SC.handScale); }
      M.bolt.rotation.z = bLift * LIFT; M.bolt.position.z = M.bore.z + bBack * DRAW;
      if (aOut) { M.ahand.position.copy(av); M.ahand.quaternion.copy(aq); M.ahand.scale.setScalar(SC.handScale); }
      M.mag.visible = roundOn; if (roundOn) { M.mag.position.copy(av); M.mag.quaternion.copy(aq); }
    } else if (W.reloading) {
      // reload timeline. The left hand changes its hold for it: `grab` turns it from the fore-end (0) to a hold round the
      // magazine or clip (1), and LH is where its palm is then; MP is where the magazine or clip is (all in the gun's frame)
      rT += dt; const t = rT, E = MO.smoother;
      const down = E((t - 0.05) / 0.3) * (1 - E((t - (rDur - 0.45)) / 0.4));
      if (G.clip) {       // the rifle: the gun rolls its open top toward you; the right hand leaves the grip for a clip at the belt, brings
                          // it up over the opening, thumbs it down in and snatches itself clear as the bolt slams; then back to the grip
        const up = E((t - 0.05) / 0.3) * (1 - E((t - (rDur - 0.73)) / 0.62));
        way(RIFLE_K, t, W6); rx = W6[0]; drop = -0.03 * up - W6[1]; rz = -0.03 * up + W6[2]; tiltP = 0.18 * up + W6[3]; tiltY = 0.12 * up + W6[4]; tiltR = 0.36 * up + W6[5];
        clipT = t; keep = t < 1.4 && (rEmpty || t > 0.27); chOut = !!M.chand && t > 0.4 && t < 1.66;
        rgrab = E((t - 0.1) / 0.3) * (1 - E((t - 1.64) / 0.3)); RH.copy(S.rBase).add(GRIP_LOW);
        way(CLIP_K, t, W6); MP.set(magBase.x + W6[0], magBase.y + W6[1], magBase.z + W6[2]); CQ.setFromEuler(CE.set(W6[3], W6[4], W6[5]));
        magOn = t > 0.4 || !rEmpty && t < 0.27; if (t < 0.4) { MP.copy(magBase); CQ.set(0, 0, 0, 1); }
        if (rStage === 0 && !rEmpty && t > 0.27 && t - dt <= 0.27) {      // some rounds left: the bolt is drawn, and the old clip springs out
          A && A.play('bolt_up', { vol: 0.8 }); A && A.play('ping', { vol: 0.5 }); root.updateWorldMatrix(true, false); v3.copy(M.eject).applyMatrix4(root.matrixWorld);
          MO.fx.shell(v3.x, v3.y, v3.z, Math.cos(P.yaw) * 0.7 + P.vel.x, 2.2, -Math.sin(P.yaw) * 0.7 + P.vel.z, 2); }
        if (rStage === 0 && t > 0.3) { rStage = 1; A && A.play('cloth', { vol: 0.6 }); }
        if (rStage === 1 && t > 1.26) { rStage = 2; if (solo) load(); A && A.play('mag_in', { vol: 0.9, pitch: 1.15 }); sp.kp.v -= 0.5; sp.dy.v += 0.4; }
        if (rStage === 2 && t > 1.4) { rStage = 3; A && A.play('bolt', { vol: 0.9 }); sp.kz.v += 0.6; sp.kp.v += 0.4; }
      } else {            // the Thompson: the gun tips up and in, its left side toward you; the left hand takes the magazine, pulls it
                          // down and away, brings a full one up into the well, pushes it home and goes back to the fore-end
        tiltR = -0.5 * down; tiltP = 0.4 * down; tiltY = 0.05 * down; rx = 0.05 * down; rz = -0.09 * down;       // (held out and to the right, so the middle of the screen stays clear)
        for (const K of rEmpty ? [TOMMY_K, DRAW_K] : [TOMMY_K]) { way(K, t, W6); rx += W6[0]; drop -= W6[1]; rz += W6[2]; tiltP += W6[3]; tiltY += W6[4]; tiltR += W6[5]; }
        const out = E((t - 0.42) / 0.24), back = E((t - 0.98) / 0.36), away = out * (1 - back), seat = Math.sin(Math.PI * MO.sat((t - 1.3) / 0.16));
        my = -0.21 * away + 0.006 * seat; mrx = 0.32 * away; MP.set(magBase.x, magBase.y + my, magBase.z + 0.045 * away * away);
        grab = E((t - 0.1) / 0.26) * (1 - E((t - 1.5) / 0.3));
        LH.copy(MAG_HOLD).applyAxisAngle(XA, mrx).add(MP);
        if (rStage === 0 && t > 0.46) { rStage = 1; A && A.play('mag_out', { vol: 0.8 }); }
        if (rStage === 1 && t > 1.33) { rStage = 2; if (solo) load(); A && A.play('mag_in', { vol: 0.9 }); sp.kp.v -= 0.5; sp.dy.v += 0.4; }
        if (rStage === 2 && rEmpty && t > 2.05) { rStage = 3; A && A.play('bolt', { vol: 0.9 }); boltZ = 0.045; sp.kz.v += 0.5; }
      }
      if (t >= rDur) { load(); W.reloading = false; }
    } else if (G.clip) magOn = S.ammo > 0;       // an empty rifle shows an empty receiver
    let mk = 0;      // how far a magazine still is from its place, when a reload has been left off
    if (cyc >= 0 || W.reloading) { LP.r = tiltR; LP.p = tiltP; LP.y = tiltY; LP.d = drop; LP.x = rx; LP.z = rz; LP.g = grab; LP.rg = rgrab; LP.mrx = mrx; if (G.clip) LP.out = chOut; fade = 0; }
    else if (fade > 0) { const k = MO.smoother(fade); fade -= dt / FADE;
      tiltR = LP.r * k; tiltP = LP.p * k; tiltY = LP.y * k; drop = LP.d * k; rx = LP.x * k; rz = LP.z * k; grab = LP.g * k; rgrab = LP.rg * k; mrx = LP.mrx * k; if (!G.clip) mk = k; else chOut = !!M.chand && LP.out && k > 0.04; }
    if (!G.bolt) {
      M.mag.visible = magOn;
      if (W.reloading) M.mag.position.copy(MP); else { M.mag.position.copy(magBase); if (mk > 0) M.mag.position.lerp(MP, mk); }
      if (G.clip && W.reloading) M.mag.quaternion.copy(CQ); else M.mag.rotation.set(G.clip ? 0 : mrx, 0, 0);
      boltZ = MO.damp(boltZ, keep ? 0.045 : S.ammo === 0 && !W.reloading ? 0.03 : 0, 40, dt); M.bolt.position.z = boltZ;
    }
    if (grab > 0.001) {      // on its way between the two holds the hand passes under the gun
      M.lhand.position.lerpVectors(lBase, LH, grab); M.lhand.position.y -= 0.03 * Math.sin(Math.PI * grab);
      QT.setFromAxisAngle(XA, mrx).multiply(QMAG); M.lhand.quaternion.set(0, 0, 0, 1).slerp(QT, grab);
    } else { M.lhand.position.set(lBase.x + lx, lBase.y + ly, lBase.z + lz); M.lhand.quaternion.set(0, 0, 0, 1); }
    if (rgrab > 0.001) {     // the rifle's hand on its way to and from the belt, out to the right of the stock
      M.rhand.position.lerpVectors(S.rBase, RH, rgrab); M.rhand.position.x += 0.03 * Math.sin(Math.PI * rgrab); M.rhand.quaternion.set(0, 0, 0, 1).slerp(QCLIP, rgrab);
    } else if (!G.bolt) { M.rhand.position.copy(S.rBase); M.rhand.quaternion.set(0, 0, 0, 1); }
    if (M.chand) {           // the hand with the clip: on the clip, then its own way; a reload left off takes it straight to the grip
      M.chand.visible = chOut; M.rhand.visible = !chOut;
      if (chOut && W.reloading) { way(HAND_K, clipT, W6); M.chand.position.set(MP.x + W6[0], MP.y + W6[1], MP.z + W6[2]); M.chand.quaternion.setFromEuler(CE.set(W6[3], W6[4], W6[5])).premultiply(CQ); LP.hv.copy(M.chand.position); LP.cq.copy(M.chand.quaternion); }
      else if (chOut) { const k = MO.smoother(fade); M.chand.position.copy(S.rBase).add(CLIP_GRIP).lerp(LP.hv, k); M.chand.quaternion.set(0, 0, 0, 1).slerp(LP.cq, k); }
    }
    M.trigger.rotation.x = -trig * 0.28;
    // the scope: up when the gun is at the eye; the breath; the drift
    if (G.scope) {
      const want = P.aimK > 0.86 && !W.reloading && !thr && cyc < 0 && swT <= 0 && P.alive && !MO.R.hideWeapon && meleeT <= 0;
      W.scopeK = MO.damp(W.scopeK, want ? 1 : 0, want ? 22 : 45, dt);
      if (want && !scoped) A && A.play('ads', { vol: 0.9 }); scoped = want;
      const key = I.sprint || I.steady, can = W.scopeK > 0.85 && breath > (gaspLock ? 0.6 : 0.03);
      if (key && can && !W.holding) { W.holding = true; A && A.play('breath_in', { vol: 0.8 }); }
      else if (W.holding && (!key || W.scopeK < 0.5)) { W.holding = false; A && A.play('breath_out', { vol: 0.55 }); }
      if (W.holding) { breath -= dt / SC.hold; if (breath <= 0) { breath = 0; W.holding = false; gasp = 1.6; gaspLock = true; A && A.play('breath_out', { vol: 1, pitch: 0.82 }); } }
      else breath = Math.min(1, breath + dt / (gaspLock ? 5 : 2.4));
      if (gaspLock && breath >= 0.6) gaspLock = false;
      gasp = Math.max(0, gasp - dt); steadyK = MO.damp(steadyK, W.holding ? 1 : 0, 7, dt); W.breath = breath; W.gasping = gaspLock;
      // two slow waves each way make a loose figure of eight; less crouched, less again lying down; more moving or hurt
      swayT += dt;
      const amp = W.scopeK * (P.proneK > 0.5 ? 0.38 : P.crouchK > 0.5 ? 0.62 : 1) * (1 + MO.sat(P.speed / 2.4) * 1.5) * (P.hp < 40 ? 1.35 : 1) * (1 - 0.88 * steadyK) * (1 + 1.2 * MO.sat(gasp / 1.6));
      W.swayY = amp * SC.swayY * (Math.sin(swayT * 0.83) * 0.65 + Math.sin(swayT * 1.91 + 1.2) * 0.35);
      W.swayP = amp * SC.swayP * (Math.sin(swayT * 1.37 + 0.4) * 0.6 + Math.sin(swayT * 0.61 + 2.1) * 0.4);
      // the eye behind the glass (SCOPE_FS): turning drags the disc the other way, walking rocks it, breathing circles it
      // slowly, a shot throws it up; and the view as the eye arrives: dark a moment, then the disc opens out
      const ph = (P.stepPh || 0) * Math.PI * 2, mv = P.bobAmp || 0, sw = (1 - 0.8 * steadyK) * (1 + MO.sat(gasp / 1.6));
      eyeLx = MO.damp(eyeLx, I.lx, 20, dt); eyeLy = MO.damp(eyeLy, I.ly, 20, dt);
      const tx = MO.clamp(-eyeLx * 0.0016, -0.09, 0.09) + Math.sin(ph) * 0.03 * mv + Math.sin(swayT * 0.7) * 0.007 * sw, ty = MO.clamp(eyeLy * 0.0016, -0.09, 0.09) + (Math.abs(Math.sin(ph)) - 0.64) * 0.035 * mv + Math.sin(swayT * 1.1 + 1) * 0.006 * sw;
      MO.springStep(eyeX, tx, dt); MO.springStep(eyeY, ty, dt);
      const R = MO.R, u = scopeMat.uniforms, zk = W.scopeK, asp = (R.w || 16) / (R.h || 9), open = MO.smoother((zk - 0.55) / 0.4);
      scopeQ.visible = zk > 0.42 && !R.hideWeapon;
      u.uK.value = MO.smoother((zk - 0.42) / 0.2); u.uDark.value = MO.sat(1 - Math.abs(zk - 0.6) / 0.22) * (1 - open) * 0.92; u.uAsp.value = asp; u.uPx.value = 2 / (R.h || 720);
      u.uR.value = Math.min(0.94, asp * 0.94) * (0.62 + 0.38 * open) * (1 + 0.006 * Math.sin(swayT * 1.37));
      u.uOff.value.set(MO.clamp(eyeX.x, -0.16, 0.16), MO.clamp(eyeY.x, -0.16, 0.16));
      if (scopeEl) { const hh = (R.renderer.domElement.clientHeight || innerHeight) / 2, ox = Math.round(u.uOff.value.x * hh), oy = Math.round(-u.uOff.value.y * hh);      // the page's mask follows the eye (whole pixels, so it is only restyled when it moves)
        if (ox !== elX || oy !== elY) { elX = ox; elY = oy; scopeEl.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; } }
    } else { W.scopeK = 0; W.swayP = W.swayY = 0; scoped = false; if (W.holding) W.holding = false; if (scopeQ) scopeQ.visible = false; if (scopeEl && (elX || elY)) { elX = elY = 0; scopeEl.style.transform = ''; } }
    // springs
    const S2 = MO.springStep;
    sp.sx.v -= I.lx * 0.012; sp.sy.v -= I.ly * 0.012;
    const rcz = S2(rc.z, 0, dt), rcp = S2(rc.p, 0, dt), rcr = S2(rc.r, 0, dt), rcy = S2(rc.y, 0, dt);
    const kz = S2(sp.kz, 0, dt), kp = S2(sp.kp, 0, dt), ky = S2(sp.ky, 0, dt), kr = S2(sp.kr, 0, dt), sx = S2(sp.sx, 0, dt), sy = S2(sp.sy, 0, dt), dy = S2(sp.dy, -P.landK * 0.6, dt);
    /* the gun's bob (December 2026): on the view's step phase (player.js), a moment behind it, along a smile: low in the
       middle at each footfall and up to one side between, turning and rolling with it, more at a sprint and hardly at all
       aimed; it drops when you land and sways with your breathing, harder after a sprint */
    const aim = P.aimK, run = P.sprintK * (1 - aim), ba = (P.bobAmp || 0) * (1 - 0.6 * aim) * (1 + 0.5 * run), gph = (P.stepPh || 0) * Math.PI * 2 - 0.5, t = MO.time;
    const bx = Math.sin(gph) * 0.011 * ba, by = -Math.cos(2 * gph) * 0.0065 * ba + (P.nodP || 0) * 0.25 + (P.landY || 0) * 0.3, bRoll = Math.sin(gph) * 0.035 * ba, bYaw = Math.sin(gph) * 0.018 * ba, bPitch = -Math.cos(2 * gph) * 0.014 * ba;
    const wb = 1 + 2 * (P.winded || 0), br = Math.sin(t * (1.3 + 0.9 * (P.winded || 0))) * 0.0016 * wb * (1 - 0.6 * aim), br2 = Math.sin(t * 0.9 + 1) * 0.0012 * wb, HIP = G.pose;
    // aimed: the gun drops low and forward so the view stays open and the reticle marks the aim; a scope comes to the eye
    const ax = -M.sight.x, ay = G.eye || G.line ? -M.sight.y : -M.sight.y - 0.078, az = G.eye ? -M.sight.z : -0.3 - M.sight.z;
    const hk = P.handsK || 0;      // climbing, vaulting or rolling (player.js): the gun comes down across the body, out of the way
    root.position.set(MO.lerp(HIP.p[0], ax, aim) + bx + sx * 0.0035 - run * 0.05 + rx - hk * 0.04,
      MO.lerp(HIP.p[1], ay, aim) + by + br + dy * 0.02 - drop - run * 0.035 - P.crouchK * 0.008 * (1 - aim) + sy * -0.003 - hk * 0.2,
      MO.lerp(HIP.p[2], az, aim) + kz * 0.016 * (1 - 0.45 * aim) + run * 0.06 + rz + rcz + hk * 0.05);
    root.rotation.set(MO.lerp(HIP.r[0], 0, aim) + kp * 0.022 * (1 - 0.5 * aim) + sy * -0.004 - run * 0.38 + tiltP + br2 + rcp + bPitch - hk * 0.75,
      MO.lerp(HIP.r[1], 0, aim) + tiltY + ky * 0.012 + sx * 0.006 + run * 0.62 + rcy + bYaw + hk * 0.55,
      MO.lerp(HIP.r[2], 0, aim) + kr * 0.012 + sx * 0.01 * (1 - aim) + tiltR + run * 0.12 - I.mx * 0.02 * (1 - aim) + rcr + bRoll + hk * 0.3, 'YXZ');
    if (MO.climb && MO.climb.gun > 0) {      // a vault in the campaign: the gun stays up in your right hand, muzzle high, while the left one is on the wall (climb.js)
      const v = hk * MO.climb.gun;
      root.position.x += 0.115 * v; root.position.y += 0.135 * v; root.position.z += 0.02 * v;
      root.rotation.x += 1.12 * v; root.rotation.y -= 0.47 * v; root.rotation.z -= 0.62 * v;
    }
    if (meleeT > 0) {      // the butt stroke: drawn back (aw), driven to the strike pose (w, speeding up into the blow), then back to the ready
      const t = MEL.dur - meleeT, E = MO.smoother, a = E(t / 0.1), sx = MO.sat((t - 0.1) / (MEL.land - 0.1)), s = sx * sx;
      const r = E((t - (melHit === 1 ? 0.27 : 0.23)) / (MEL.dur - 0.27)), aw = a * (1 - s), w = s * (1 - r);
      const thru = melHit === 0 ? Math.sin(Math.PI * MO.sat((t - MEL.land) / 0.16)) : 0, jar = melHit ? Math.sin(Math.PI * MO.sat((t - MEL.land) / 0.1)) : 0;      // a miss carries on through; a blow that lands jars back
      MQ.setFromEuler(ME.set(0.06 * aw, 0.32 * aw, -0.16 * aw, 'YXZ')); root.quaternion.premultiply(MQ); root.position.x += 0.045 * aw; root.position.y -= 0.03 * aw; root.position.z += 0.05 * aw;
      if (w > 0) { root.quaternion.slerp(STRIKE_Q, w); root.position.lerp(STRIKE_P, w); }
      if (thru > 0 || jar > 0) { MQ.setFromEuler(ME.set(0, 0.14 * jar - 0.38 * thru, 0.12 * thru, 'YXZ')); root.quaternion.premultiply(MQ); root.position.x -= 0.07 * thru - 0.015 * jar; root.position.z += 0.03 * jar - 0.04 * thru; }
    }
    if (W.inspT > 0) { const ti = 2.6 - W.inspT, k = MO.smoother(ti / 0.45) * MO.smoother(W.inspT / 0.45), sw = Math.sin(ti * 2.4);
      root.position.x -= 0.07 * k; root.position.y += 0.035 * k; root.position.z += 0.06 * k; root.rotation.y += (0.85 + 0.25 * sw) * k; root.rotation.z -= (0.45 + 0.35 * sw) * k; root.rotation.x += 0.12 * k; }
    if (swK > 0) { root.position.y -= 0.26 * swK; root.position.x += 0.04 * swK; root.rotation.x -= 0.55 * swK; root.rotation.z += 0.3 * swK; }
    if (W.stowK > 0) { const k = W.stowK; root.position.y -= 0.34 * k; root.position.x -= 0.03 * k; root.position.z += 0.05 * k; root.rotation.x -= 0.7 * k; root.rotation.z += 0.4 * k; }      // down on its sling while you throw a grenade
    root.visible = !MO.R.hideWeapon && W.scopeK < 0.55 && W.stowK < 0.97;      // behind the scope the gun is out of sight
    flashT -= dt; flash.visible = flashT > 0; flashMat.uniforms.uA.value = MO.sat(flashT / 0.05) * (MO.flashK || 1);
    const u = MO.R.mFinal.uniforms; u.uFlash.value = MO.damp(u.uFlash.value, 0, 40, dt);
    W.spread = cone(Math.min(1, heat + G.heat));      // (the next round's)
  };
})();
