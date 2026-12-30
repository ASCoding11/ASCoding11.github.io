/* WWII: Ironwing core: the IW namespace, the one TUNING object (every feel number, with its unit), small maths, an event bus,
   settings and the versioned save. The air game of the WWII: Frontline series; see README (WWII: Ironwing). */
(function () {
  'use strict';
  const IW = window.IW = {};
  IW.GAME_NAME = 'WWII: Ironwing';           // the display name, in one place (the folder keeps the working title)
  IW.params = new URLSearchParams(location.search);
  IW.test = IW.params.has('test');
  IW.$ = id => document.getElementById(id);
  // the words on the screen: English, or Spanish from js/es.js when the Back Room is set to it (../lang.js). {name} parts are
  // filled from vars. Whole sentences the page shows as they are need no call: lang.js turns those over by itself
  /* a line that names a key, and the same line for somebody playing by touch: IW.byTouch(keys, touch) gives back the first and
     remembers the second; IW.words(line) picks the one to show. (tests/play.js touch fails when a phone is shown a key) */
  const TOUCH = IW.TOUCH = {}; IW.byTouch = (keys, touch) => { TOUCH[keys] = touch; return keys; }; IW.words = s => (IW.touch && TOUCH[s]) || s;
  IW.num = n => window.BackRoomLang ? BackRoomLang.num(n) : Number(n).toLocaleString('en-US');
  IW.t = (s, vars) => window.BackRoomLang ? BackRoomLang.t(s, vars) : vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m) : s;
  IW.touch = matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window;
  IW.err = function (msg) { const e = IW.$('err'); if (!e) return; e.hidden = false; e.textContent += msg + '\n'; };

  // ---------------------------------------------------------------- tuning (SI units unless marked)
  IW.TUNING = {
    step: 1 / 60,                      // s, fixed simulation step
    g: 9.81,                           // m/s^2
    rho: 1.2,                          // kg/m^3, air density (no altitude falloff: the ceiling here is low)
    // the player's and wingmen's carrier fighter (invented type, "Kestrel")
    fighter: {
      mass: 3600,                      // kg
      wing: 24,                        // m^2 wing area
      thrust: 15500,                   // N at full throttle, standing still
      thrustFade: 0.65,                // fraction of thrust lost at vThrust
      vThrust: 190,                    // m/s
      cd0: 0.022, k: 0.055,            // parasite drag coefficient, induced drag factor
      cl0: 0.25, cla: 4.6,             // lift at zero angle of attack, lift slope per radian
      clMax: 1.45, stall: 15,          // max lift coefficient, stall angle (degrees)
      flapCl: 0.4, flapCd: 0.025, gearCd: 0.018, airbrake: 0.03,
      side: 1.6,                       // side force slope per radian of sideslip
      rate: { pitch: 70, roll: 190, yaw: 30 },  // deg/s at full control authority
      response: 9,                     // 1/s, how fast rotation rates follow the stick
      vRef: 68,                        // m/s, controls reach full authority here
      vStiff: 210,                     // m/s, controls stiffen above this
      aoaLimit: 12,                    // degrees, the mouse-aim instructor keeps the wing below this
      stab: 2.2,                       // 1/s, nose weathervanes into the airflow
      gearH: 1.9,                      // m, from the plane's origin down to the wheels
      hp: 100,
      throttleRate: 0.55,              // throttle per second while W or S is held
      gearTime: 2.2,                   // s to raise or lower the gear
      roll: 0.025, brake: 0.55,        // rolling and braking friction (fraction of g)
      rotateSpeed: 38,                 // m/s, on a deck the nose may lift above this
      crashVy: 6.5,                    // m/s, a touchdown sinking faster than this breaks the plane
      crashRoll: 18,                   // degrees of bank that drag a wing on touchdown
      maxRel: 72                       // m/s, faster than this relative to the deck is a crash, not a landing
    },
    guns: {
      count: 4, rate: 11,              // guns, rounds per second each
      speed: 870, life: 2.2,           // m/s muzzle velocity, s before a round is gone
      dmg: 1.7, spread: 0.0035,        // damage per hit, radians of scatter
      ammo: 1600, tracerEvery: 3,      // rounds carried, one tracer in N
      converge: 380                    // m, wing guns cross here
    },
    bomb: { speed: 0, drag: 0.012, direct: 700, near: 260, nearR: 26, landR: 34, landDmg: 420 },   // dmg per hit, radii in m
    rocket: { speed: 60, boost: 320, burn: 1.1, dmg: 150, r: 11, life: 5, converge: 600 },   // m/s added at launch, m/s gained while burning, s; m where the two wings' rockets meet
    torpedo: { speed: 22, dmg: 420, life: 70 },
    flak: { speed: 650, r: 32, dmg: 34, cool: 2.4, range: 4200 },     // heavy AA: m/s shell, m burst radius, s between rounds
    light: { speed: 800, rate: 7, dmg: 1.6, range: 1700, spread: 0.012 },   // light AA cannon
    ai: {
      fighterSpeed: 135, bomberSpeed: 105, torpSpeed: 95, raidSpeed: 84,   // m/s cruise; raidSpeed: any bomber of a raid (units.js, U.newRaid), slow enough that a Kestrel which missed can come round and catch it again
      fighterG: 6.5, bomberG: 2.4,                          // max g in a turn
      chase: 145,                                           // m/s, a fighter flat out (the Kestrel: 148); jets half as fast again
      lift: 5.1e-4, bleed: 1320, push: 3.5,                 // g per (m/s)^2 the wing can give; speed lost in a turn (m/s^2 x (m/s)^2 per g^2); m/s^2 of engine to win it back
      fighterHp: 55, bomberHp: 170, torpHp: 80, diveHp: 85,
      fireRange: 650, fireCone: 4,                          // m, degrees
      lame: 0.3, lameFor: 45, queue: 2, cover: 3000,                  // the finish is yours (Recruit, Regular): the share of its health an enemy aircraft has left when your side has done with it; s before it goes in by itself; how many wait for you at once; m from you that your wingmen fight in
      raidGun: [0.35, 0.35, 0.6], raidCost: 0.21, turn: 0.5,                             // a round from a raid's gunners, by difficulty (1.4 from anybody else's: four bombers in a row shot down whoever sat behind them in 25 s); the share of the field or the ship that a raid you went up for costs if every bomber drops; the share of its health at which a bomber you hit turns back
      burst: [0.33, 0.33, 0], burstT: 4,                    // the most of your full health that enemy fighters' guns take in burstT seconds, by difficulty (0: no limit): two of them behind you once took 64 of 100 in four seconds on Regular
      shot: 1800,                                           // m: firing this near to one of theirs counts as fighting (units.js, U.newRaid)
      floor: 90                                             // m, AI never flies lower than this unless it means to
    },
    diff: [                                                 // Recruit, Regular, Veteran
      // aiTurn: how hard enemy fighters turn; onYou: how many of them attack you at once; hitYou: what your rounds do to an
      // enemy fighter; hitWing: what your wingmen's do to any enemy aircraft (so most of the kills are yours to take)
      // seek: how near you look to them beside your wingmen (1: they take whoever is nearest; less: they come for you); react: how soon one
      // breaks away with somebody on its tail (chance a second). Veteran is harder than Regular without them, so it keeps 1 and 0.35.
      // What makes Veteran hard is mostly what is not here: a third fighter on you, no wingman who covers you or leaves you the finish
      // (units.js), and more fighters late in some missions. With enemies that also shot and hit much harder (1.05, 1.45) hardly anybody won
      { aiAim: 0.45, dmgTaken: 0.5, aiTurn: 0.5, seek: 1, react: 0.35, onYou: 1, hitYou: 1.8, hitWing: 0.5, aaAim: 0.42, assist: 1.4 },
      { aiAim: 0.74, dmgTaken: 0.65, aiTurn: 0.66, seek: 0.5, react: 0.6, onYou: 2, hitYou: 1.6, hitWing: 0.6, aaAim: 0.6, assist: 1 },
      { aiAim: 0.78, dmgTaken: 0.7, aiTurn: 0.7, seek: 1, react: 0.35, onYou: 3, hitYou: 1.7, hitWing: 0.7, aaAim: 0.65, assist: 0.6 }
    ],
    cam: { dist: 17, up: 4.2, fov: 62, fovBoost: 6, lag: 7,  // m behind, m above, degrees, degrees at top speed, 1/s
      side: [23, 7], tall: [30, 6.5],                          // by touch, the phone held sideways or upright: m behind and m above, so that your own aircraft is smaller and lower and what is ahead stays in view
      clear: 1800, faint: 0.42 },                              // m from a bomb or rocket target at which your own aircraft goes see-through, and how much of it is left
    touch: { bank: 1.3, climb: 45 * Math.PI / 180, dive: 60 * Math.PI / 180, deep: 0.8, near: 1100, cone: 9 * Math.PI / 180, slow: 0.5, draw: 0.7 },      // the thumb's stick (flight.js, askTurn): rad of bank just before the tightest turn, the steepest climb and dive, and from where down is a dive held on purpose; near, cone, slow: with an enemy this close (m) and this near the nose a small push turns by this much of itself, all the way over by all of it; draw: how much the nose is drawn to one that near
    autoland: { range: 9000, clear: 2200, home: 1500, tail: 800, drive: [1.5, 3, 6], speed: 52, cut: 900, again: 550 },   // m; m (no fighter that is after you nearer); m from the deck inside which only one behind you, nearer than tail and pointing at you, stops it (on Recruit nobody); s before the deck's guns drive him off there, by difficulty; m/s on finals; m from touchdown where the picture comes back (and after the first one of a mission)
    // the way back out after rearming on a strike mission (flight.js, wayBack): m short of the target, m from any enemy aircraft, m from heavy guns; and the height
    // and speed (the jet's too) you would have there after launching from the deck: higher and faster, the ships' guns hurt you more
    rejoin: { from: 4500, clear: 2500, flak: 4300, alt: 370, speed: 100, jetAlt: 460, jetSpeed: 180 },
    hook: 1.1,                                               // m, how far below the wheels the tail hook reaches for a wire
    rearm: 4,                                                // s on the deck to refuel, rearm and repair
    aaVsAI: 0.15                                             // AA damage against AI aircraft (either side), as a fraction
  };
  /* the jet of the later missions (invented type, "Whistler"): the fighter's numbers with these changed. It is slow off
     the mark (its engine takes its time), holds its thrust at speed where a propeller fades, tops out near 235 m/s
     (the Kestrel: 146), and turns wider: fast in, fast out. */
  IW.TUNING.jet = Object.assign({}, IW.TUNING.fighter, {
    mass: 4800, wing: 22, thrust: 30000, thrustFade: -0.3, vThrust: 300, cd0: 0.05, k: 0.07,   // thrust GROWS with speed (ram air), drag is high: quick to answer the throttle
    rate: { pitch: 58, roll: 175, yaw: 22 }, vRef: 85, vStiff: 300, gearH: 1.72, throttleRate: 0.42, rotateSpeed: 54, maxRel: 84, airbrake: 0.045,
    spool: 0.75,                       // 1/s, how fast the engine follows the throttle (the propeller fighter: 1.6)
    gLimit: 8,                         // g, the stick eases off above this (the propeller fighter never reaches it for long)
    sit: 0                             // degrees nose-up on its wheels (a nose wheel sits level; the tail-wheel fighter: 6)
  });
  /* the numbers in force. A mission can have its own for some of them on Regular (`regular`) and on Veteran (`veteran`): GENTLE where
     the better enemy pilots would be too much, in Flight School, Dawn Strike, The Narrows and Last Light. Recruit is the same in every mission.
     Scramble puts a row of its own in M.row, one for each wave. */
  IW.GENTLE = { aiAim: 0.52, aiTurn: 0.52, seek: 1, react: 0.35, aaAim: 0.55 };
  IW.diff = () => { const M = IW.mission, D = M.def, d = M.row || IW.TUNING.diff[M.diff]; if (M.row) return d; const own = D && (M.diff === 1 ? D.regular : M.diff === 2 ? D.veteran : null); if (!own) return d; const k = M.diff === 1 ? 'regRow' : 'vetRow'; return D[k] || (D[k] = Object.assign({}, d, own)); };
  IW.DIFF_NAMES = ['Recruit', 'Regular', 'Veteran'];

  // ---------------------------------------------------------------- maths
  const V3 = THREE.Vector3;
  IW.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  IW.lerp = (a, b, t) => a + (b - a) * t;
  IW.sstep = (a, b, v) => { const t = IW.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  IW.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  IW.deg = Math.PI / 180;
  IW.wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  IW.rng = function (seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  IW.hash = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  IW.noise = function (x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = IW.hash;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = h(xi, yi, s), b = h(xi + 1, yi, s), c = h(xi, yi + 1, s), d = h(xi + 1, yi + 1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  IW.fbm = function (x, y, s, oct) { let t = 0, a = 1, n = 0; for (let o = 0; o < (oct || 4); o++) { t += a * IW.noise(x, y, s + o * 31); n += a; a *= 0.5; x *= 2.02; y *= 2.02; } return t / n; };
  IW.v3 = (x, y, z) => new V3(x, y, z);
  // the time an interceptor moving at speed s from p needs to meet a target at q moving with velocity v (null if never)
  IW.intercept = function (p, q, v, s) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
    const a = v.x * v.x + v.y * v.y + v.z * v.z - s * s, b = 2 * (dx * v.x + dy * v.y + dz * v.z), c = dx * dx + dy * dy + dz * dz;
    if (Math.abs(a) < 1e-6) return c > 0 && b < 0 ? -c / b : null;
    const disc = b * b - 4 * a * c; if (disc < 0) return null;
    const r = Math.sqrt(disc), t1 = (-b - r) / (2 * a), t2 = (-b + r) / (2 * a);
    const t = Math.min(t1, t2) > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
    return t > 0 ? t : null;
  };

  // ---------------------------------------------------------------- events
  const subs = {};
  IW.on = (k, f) => (subs[k] = subs[k] || []).push(f);
  IW.emit = (k, a, b) => { (subs[k] || []).forEach(f => { try { f(a, b); } catch (e) { console.error(e); } }); };

  // ---------------------------------------------------------------- save
  // localStorage 'ironwing:save' = { v: 2, diff, missions: { id: { done, medal, best, diff, score: { 0: n, 1: n, 2: n } } }, settings: {...},
  //   (score: the best at each difficulty, none in a save from before there were scores; missions.scramble has only { score, wave: { 0: n, 1: n, 2: n } })
  //   cp: { mission, diff, idx, data }, seen: { id: 1 } (opening films already watched), last: id (the mission last started),
  //   daily: { days: { 'yyyy-mm-dd': { won, medal, score: { 0: n, 1: n, 2: n } } } } (missions/daily.js; not there until a daily sortie has been flown, and optional for ever) }
  const KEY = 'ironwing:save';
  const DEFAULT_SETTINGS = { quality: IW.touch ? 0 : 1, control: 'aim', sens: 1, invert: false, assist: 0.5, bright: 1, vol: 0.8, music: 0.5, motion: false, mute: false, fullStick: false };
  // a setting of the wrong type or out of its range (a save edited by hand, or half written) goes back to where it starts:
  // a volume that is not a number would stop the sound engine altogether
  const RANGE = { quality: [0, 2], sens: [0.3, 2.5], assist: [0, 1], bright: [0.7, 1.4], vol: [0, 1], music: [0, 1] };
  function settings(s) {
    const o = Object.assign({}, DEFAULT_SETTINGS, s && typeof s === 'object' ? s : {});
    for (const k in DEFAULT_SETTINGS) { const d = DEFAULT_SETTINGS[k], r = RANGE[k], v = o[k];
      if (typeof v !== typeof d || (r && !(v >= r[0] && v <= r[1])) || (k === 'quality' && v % 1) || (k === 'control' && v !== 'aim' && v !== 'direct')) o[k] = d; }
    return o;
  }
  function fresh() { return { v: 2, diff: 0, missions: {}, settings: Object.assign({}, DEFAULT_SETTINGS), cp: null, seen: {}, last: null }; }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || (s.v !== 1 && s.v !== 2)) s = fresh();
    // v1 (five missions, no films) becomes v2 as it stands: the mission ids did not change, so medals, the checkpoint
    // and the settings all carry over; it only gains the two new fields
    if (s.v === 1) s.v = 2;
    s.settings = settings(s.settings);
    s.missions = s.missions || {}; s.seen = s.seen || {}; s.last = s.last || null;
    return s;
  }
  IW.save = load();
  IW.persist = function () { if (IW.test) return; try { localStorage.setItem(KEY, JSON.stringify(IW.save)); } catch (e) {} };
  IW.S = IW.save.settings;
  if (IW.params.has('q')) IW.S.quality = IW.clamp(+IW.params.get('q') | 0, 0, 2);

  // ---------------------------------------------------------------- missions registry
  // list: the missions of the story, in order. An `endless` one (Scramble) and the `daily` one are not among them: only in byId, open when their own `open()` says so
  IW.missions = { list: [], byId: {} };
  IW.missions.register = function (def) { if (def.endless || def.daily) { IW.missions.byId[def.id] = def; return; } IW.missions.list.push(def); IW.missions.list.sort((a, b) => a.num - b.num); IW.missions.byId[def.id] = def; };
  // as in WWII: Frontline: a mission opens when the one before it is done. Flight School and the first mission are open
  // from the start, a mission you have finished stays open, and ?unlock opens everything (for testing).
  IW.unlocked = function (id) {
    if (IW.params.has('unlock')) return true;
    const own = IW.missions.byId[id]; if (own && own.open) return !!own.open();
    const L = IW.missions.list, i = L.findIndex(d => d.id === id), done = k => !!(IW.save.missions[L[k].id] || {}).done;
    return i <= 1 || done(i) || done(i - 1);
  };
  // the best score for a mission at a difficulty (0: none yet)
  IW.best = function (id, diff) { const r = IW.save.missions[id], n = r && r.score && r.score[diff]; return typeof n === 'number' && n > 0 && isFinite(n) ? n : 0; };
  // (Scramble) the furthest wave beaten at a difficulty
  IW.bestWave = function (id, diff) { const r = IW.save.missions[id], n = r && r.wave && r.wave[diff]; return typeof n === 'number' && n > 0 && isFinite(n) ? n : 0; };
  // the saved checkpoint, if its mission can be flown (one left in a mission that is still locked is kept, but never offered)
  IW.missions.cp = function () { const c = IW.save.cp; return c && IW.missions.byId[c.mission] && IW.unlocked(c.mission) ? c : null; };
  // the mission the title screen offers: the one with a checkpoint, else the one last started if it is still to do,
  // else the one after the furthest you have finished (Flight School for a new pilot), else the last one
  IW.missions.pick = function () {
    const L = IW.missions.list, by = IW.missions.byId, S = IW.save, done = d => !!(S.missions[d.id] || {}).done;
    if (IW.params.get('m') && by[IW.params.get('m')]) return by[IW.params.get('m')];
    if (IW.missions.cp()) return by[S.cp.mission];
    if (S.last && by[S.last] && !by[S.last].endless && IW.unlocked(S.last) && !done(by[S.last])) return by[S.last];
    let far = -1; L.forEach((d, i) => { if (done(d)) far = i; });
    const next = L[far + 1];
    return (next && IW.unlocked(next.id) ? next : null) || L.find(d => IW.unlocked(d.id) && !done(d)) || L[L.length - 1];
  };
  // "Reset the story": progress, films and the checkpoint go; settings, difficulty and the daily sorties stay
  IW.resetStory = function () { IW.save.missions = {}; IW.save.seen = {}; IW.save.cp = null; IW.save.last = null; IW.persist(); };

  // ---------------------------------------------------------------- the Locker (js/locker.js): paint, nose art, wing badges, wingtip trails
  /* THE SWITCH. false: only the site's captains see the Locker (../captains.js; ?locker=1 on localhost or in an automated
     browser stands in for one). true opens it to every player, together with `live: true` in ../shop/catalog/ironwing.js
     (README, Locker, has the one step; tests/locker.mjs fails when the two disagree). */
  const LOCKER_PUBLIC = false;
  const CAPS = window.BackRoomCaptains || null;
  IW.lockerPass = () => !!(CAPS && CAPS.may(false, 'locker', 'ironwing-locker'));      // a captain: may see it, and wear anything, while it is not public
  IW.lockerOn = () => LOCKER_PUBLIC || IW.lockerPass();
  // locker.js is fetched the first time that is true, once the game is up and every model is in; nobody else ever loads it
  let lockerAsked = false;
  IW.lockerSync = function () {
    if (IW.locker) { IW.locker.access(); return; }
    if (lockerAsked || !IW.booted || !IW.art.all || !IW.lockerOn()) return; lockerAsked = true;
    const s = document.createElement('script'); s.src = 'js/locker.js';
    s.onload = () => { if (IW.locker) IW.locker.access(); }; s.onerror = () => { lockerAsked = false; s.remove(); };
    document.body.appendChild(s);
  };
  if (CAPS) CAPS.onChange(() => IW.lockerSync());

  IW.applyName = function () {
    document.title = IW.GAME_NAME;
    ['logo'].forEach(id => { const e = IW.$(id); if (e) e.textContent = IW.GAME_NAME; });
    const g = IW.$('gateTx'); if (g) g.textContent = IW.t('{game} is a game about air and sea combat in an invented war. It has aircraft shot down, ships sunk, explosions and gunfire.', { game: IW.GAME_NAME });
    const p = IW.$('portraitTx'); if (p) p.textContent = IW.t('Turn your phone sideways to fly {game}.', { game: IW.GAME_NAME });
    const t = IW.$('previewTag'); if (t) t.textContent = window.IW_PREVIEW ? 'Preview build' : '';
  };
})();
