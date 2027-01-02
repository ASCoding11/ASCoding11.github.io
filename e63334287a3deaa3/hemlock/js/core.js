/*
 * Starving Trials: core. One namespace (window.HK), one tuning table, and the small maths every other file uses.
 * Every "feel" number lives in HK.TUNING with its unit, so balance changes are one-line edits here.
 * Nothing in this file touches the page or three.js scene; it only needs THREE for vectors and the one small noise
 * texture the shaders share (HK.noise3), and adds the closing fog to three.js's own fog (HK.zoneFog).
 */
(function () {
  'use strict';
  const HK = window.HK = {
    GAME_NAME: document.title,       // the display name: index.html's <title> (the folder and storage keys keep "hemlock")
    VERSION: '1.0',
    ROOM_PREFIX: 'hk',         // online rooms live under rooms/hk-<code>
    MAX_PLAYERS: 12
  };

  HK.TUNING = {
    // ---- movement (m/s, m/s^2) ----
    WALK: 4.3, SPRINT: 6.7, CROUCH: 1.9, BACK_MULT: 0.72, STRAFE_MULT: 0.9,
    ACCEL: 34, AIR_ACCEL: 7, FRICTION: 12,
    GRAVITY: 17, JUMP_V: 5.6, STEP_UP: 0.55,
    SWIM: 2.3, WADE_MULT: 0.62, SWIM_DEPTH: 1.15,
    CLIMB_UP: 1.55, CLIMB_ORBIT: 1.3,
    FALL_SAFE_V: 11, FALL_DMG_PER_MS: 7,
    RADIUS: 0.32, HEIGHT: 1.78,
    // ---- stats ----
    HP: 100, STAMINA: 100,
    STAM_REGEN: 24,            // per second, after STAM_DELAY without spending
    STAM_DELAY: 0.85,          // s
    STAM_SPRINT: 8.5, STAM_JUMP: 9, STAM_CLIMB: 5, STAM_SWIM: 3.5,
    HUNGER_TIME: 600,          // s from full to empty
    STARVE_DPS: 0.8,           // health per second when hunger is empty,
    STARVE_FLOOR: 15,          // but never below this: an empty stomach leaves you weak and does not kill by itself
    WILD_HEAL: 12,             // health from safe wild food (what the logbook is for)
    SLEEP_HEAL: 1,             // health per second asleep, unless your stomach is empty
    REST_TIME: 560,            // s awake from fully rested to exhausted
    REST_SLEEP_NIGHT: 2.8,     // % rest per second asleep at night
    REST_SLEEP_DAY: 1.3,       // % rest per second asleep by day
    LIE_DOWN: 1.5, GET_UP: 0.9, // s: sitting down and lying back to sleep; sitting up and standing again (moving waits
                               // for the first half of getting up, acting a little longer)
    TIRED_AT: 25,              // % rest below which you are tired (less stamina)
    POISON_DEADLY_DPS: 9, POISON_DEADLY_TIME: 14,
    POISON_SICK_TIME: 18,
    // ---- melee ----
    PARRY_WINDOW: 0.24,        // s after raising a guard that a hit is parried instead of blocked
    CLASH_WINDOW: 0.2,         // s: two swings landing this close together clash instead of trading damage
    BLOCK_ARC: 1.25,           // rad either side of facing that a guard covers
    FLINCH: 0.3, RECOIL: 0.34, STAGGER: 0.9, CLASH_RECOIL: 0.38,
    HITSTOP: 0.07,             // s of near-freeze when a hit lands
    TURN_RATE_ATTACK: 4.6,     // rad/s the body can turn mid-swing
    // ---- bow ----
    BOW_DRAW: 0.85, ARROW_V0: 26, ARROW_V1: 62, ARROW_GRAVITY: 11, ARROW_DMG0: 13, ARROW_DMG1: 38,
    // ---- world clock (s) ----
    DAY_LEN: 420, NIGHT_LEN: 180, COUNTDOWN: 8,
    DAY_ONE: 270,              // the first day is shorter (its sun moves faster), so most matches see dusk or night
    // ---- the fog wall: [start, end, radius at end] in seconds from the start of play; damage per second outside ----
    ZONE: [[0, 120, 300], [120, 200, 200], [200, 300, 200], [300, 380, 120], [380, 600, 120], [600, 680, 55], [680, 760, 55], [760, 840, 12], [900, 1020, 0]],      // (the last: nobody can wait it out)
    ZONE_DPS: [2, 2, 4, 4, 6, 6, 9, 9, 14],
    // ---- network ----
    SEND_NEAR: 85, SEND_FAR: 200, SEND_IDLE: 1000   // ms between state updates: someone close / nobody close / standing still
  };

  // ---------- small maths ----------
  const clamp = HK.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  HK.lerp = (a, b, t) => a + (b - a) * t;
  HK.smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  HK.wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  // Words on screen in the player's language: the Back Room's lang.js (English or Spanish, with js/es.js) when the page
  // has it, English otherwise. {name} parts are filled in either way: HK.t('Picked up {what}.', { what: 'a knife' }).
  HK.t = function (en, vars) {
    if (window.BackRoomLang) return window.BackRoomLang.t(en, vars);
    return vars ? String(en).replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? String(vars[k]) : m) : en;
  };
  HK.angDiff = (a, b) => HK.wrap(a - b);
  HK.easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  HK.easeInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  HK.approach = (v, target, rate) => v < target ? Math.min(target, v + rate) : Math.max(target, v - rate);
  HK.damp = (v, target, k, dt) => v + (target - v) * (1 - Math.exp(-k * dt));
  HK.r2 = v => Math.round(v * 100) / 100;
  HK.r3 = v => Math.round(v * 1000) / 1000;

  // seeded random numbers (mulberry32): the same seed gives the same map and loot in every browser
  HK.rng = function (seed) {
    let a = seed >>> 0;
    const f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    return f;
  };

  // whole-number hash noise, so every browser builds the same land
  function hash(ix, iz, s) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  HK.hash = hash;
  HK.vnoise = function (x, z, s) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  };
  HK.fbm = function (x, z, oct, s) {
    let amp = 1, f = 1, sum = 0, norm = 0;
    for (let i = 0; i < oct; i++) { sum += amp * HK.vnoise(x * f, z * f, s + i * 101); norm += amp; amp *= 0.5; f *= 2.03; }
    return sum / norm;
  };
  // A small 3D noise that repeats every 32 voxels each way (so it can be laid through anything at any scale), made once,
  // for shaders: r is evened out so that a share k of it lies below k (a threshold on it covers that share of the
  // surface), g is a smoother noise for shades. Used by the dirt on the bodies (body.js) and the trees' shadows (world.js).
  let noise3 = null, noise3flat = null;
  HK.noise3 = function (flat) {
    if (flat) {
      // the same noise without the smaller copies of itself, for a shader that never sees it shrunk much (cheaper)
      if (!noise3flat) {
        const s = HK.noise3(), t = new THREE.Data3DTexture(s.image.data, 32, 32, 32);
        t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
        t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
        t.needsUpdate = true; noise3flat = t;
      }
      return noise3flat;
    }
    if (noise3) return noise3;
    const N = 32, NN = N * N * N;
    const vn = (i, j, k, p, s) => {           // value noise with p cells across the N voxels, wrapping round
      const cs = N / p, fx = i / cs, fy = j / cs, fz = k / cs, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
      const sx = fx - ix, sy = fy - iy, sz = fz - iz, u = sx * sx * (3 - 2 * sx), v = sy * sy * (3 - 2 * sy), w = sz * sz * (3 - 2 * sz);
      const x0 = ix % p, y0 = iy % p, z0 = iz % p;
      const l = (a, b, c) => hash((x0 + a) % p + 131 * ((z0 + c) % p), (y0 + b) % p, s);
      const e = (b, c) => l(0, b, c) + (l(1, b, c) - l(0, b, c)) * u;
      const f = c => e(0, c) + (e(1, c) - e(0, c)) * v;
      return f(0) + (f(1) - f(0)) * w;
    };
    const val = new Float32Array(NN), d = new Uint8Array(NN * 2);
    for (let k = 0, n = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, n++) {
      val[n] = vn(i, j, k, 4, 71) + 0.5 * vn(i, j, k, 8, 72) + 0.3 * vn(i, j, k, 16, 73);
      d[n * 2 + 1] = Math.round(255 * vn(i, j, k, 4, 74));
    }
    const ord = Array.from({ length: NN }, (_, n) => n).sort((a, b) => val[a] - val[b]);
    for (let r = 0; r < NN; r++) d[ord[r] * 2] = Math.round(255 * (r + 0.5) / NN);
    const t = new THREE.Data3DTexture(d, N, N, N);
    t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
    t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.needsUpdate = true;
    return (noise3 = t);
  };

  // Closest distance between segments p1-q1 and p2-q2 (Ericson). Returns the squared distance; HK.segS / HK.segT hold
  // where along each segment the closest points are (0..1). All arguments are THREE.Vector3.
  const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3(), _r = new THREE.Vector3(), _c1 = new THREE.Vector3(), _c2 = new THREE.Vector3();
  HK.segS = 0; HK.segT = 0;
  HK.segSegDist2 = function (p1, q1, p2, q2) {
    _d1.subVectors(q1, p1); _d2.subVectors(q2, p2); _r.subVectors(p1, p2);
    const a = _d1.dot(_d1), e = _d2.dot(_d2), f = _d2.dot(_r);
    let s, t;
    if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
    else if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
    else {
      const c = _d1.dot(_r);
      if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
      else {
        const b = _d1.dot(_d2), den = a * e - b * b;
        s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
        else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      }
    }
    HK.segS = s; HK.segT = t;
    _c1.copy(p1).addScaledVector(_d1, s); _c2.copy(p2).addScaledVector(_d2, t);
    return _c1.distanceToSquared(_c2);
  };

  // colours are written as sRGB hex and turned into linear here (the renderer writes sRGB back out)
  HK.col = hex => new THREE.Color(hex).convertSRGBToLinear();

  // ---------- tiny event bus (systems tell the HUD and sound what happened without knowing about them) ----------
  const subs = {};
  HK.on = (name, fn) => { (subs[name] = subs[name] || []).push(fn); };
  HK.emit = function (name, a, b, c, d, e) { const l = subs[name]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c, d, e); };

  // ---------- the shared clock (ms). Online it follows the game server's time so everyone agrees on day and night ----------
  HK.clockOffset = 0;
  HK.now = () => Date.now() + HK.clockOffset;

  // ---------- settings saved in this browser ----------
  const SKEY = 'hemlock:settings';
  HK.settings = { v: 1, name: '', sens: 1, volume: 0.7, music: 0.5, quality: 'auto', invertY: false, shake: 1, flash: true, assist: true, bots: 'easy' };      // (a newcomer starts on Easy and turns to face the nearest foe when they swing; anyone with saved settings keeps what theirs say, or how it was when they saved them)
  HK.loadSettings = function () {
    try { const s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && s.v === 1) Object.assign(HK.settings, { bots: 'normal', assist: false }, s); } catch (e) {}
  };
  // ---------- your own record, for looking at only (the menu and the end screen): it opens nothing and nobody else is sent it ----------
  // localStorage 'hemlock:record' = { v: 1, m: matches, w: wins, b: best place (0: none yet) }. A match counts once, when you fall or win it,
  // and only with six or more contenders; walking out alive counts nothing. Anything missing or odd reads as nought.
  const RKEY = 'hemlock:record', rnum = v => (Number.isFinite(+v) ? Math.min(1e6, Math.max(0, Math.floor(+v))) : 0);
  HK.record = function () { let j = null; try { j = JSON.parse(localStorage.getItem(RKEY)); } catch (e) {} j = j && typeof j === 'object' ? j : {}; return { v: 1, m: rnum(j.m), w: rnum(j.w), b: Math.min(12, rnum(j.b)) }; };
  // a match over for you, in this place of n: true if it is your best yet (never for the first). took: you took part in it;
  // a place come by without doing a thing counts as a match, not as a best
  HK.recordPlace = function (place, n, took) {
    if (n < 6 || !(place >= 1)) return false;
    const o = HK.record(), idle = took === false && place > 1, better = !idle && o.b > 0 && place < o.b;
    o.m++; if (place === 1) o.w++; if (!idle && (!o.b || place < o.b)) o.b = place;
    try { localStorage.setItem(RKEY, JSON.stringify(o)); } catch (e) {}
    return better;
  };
  // how good the bots are (the menu's and the lobby's Bots choice): a bot's skill (ai.js: how often it blocks and parries,
  // how quickly it reacts and swings, how well it aims) is drawn from [lowest, lowest + spread]. Below Normal's lowest
  // (EASY_BELOW), so only on Easy, a bot also goes gently in other ways, the more so the lower its skill (AI.gentle)
  HK.EASY_BELOW = 0.22;
  HK.BOT_SKILL = { easy: [0.02, 0.16], normal: [0.22, 0.42], hard: [0.58, 0.4] };
  HK.botSkill = r => { const k = HK.BOT_SKILL[HK.settings.bots] || HK.BOT_SKILL.normal; return k[0] + k[1] * r; };
  // What each level does for the people in a match (never for bots against each other or the animals, but for brawl):
  //   hit    how hard a bot's blow lands on a person
  //   again  seconds after a bot's blow has landed on a person before the same bot's next one can
  //   leave  seconds from the start that bots leave a person alone, unless that person strikes them first
  //   brawl  how far off bots start fights with each other in the first 40 seconds [most of them, the few who rush in]
  //   fair   (Normal and Hard) until so many seconds in, a bot lets a person be unless they come within a few steps, and after that
  //          still while they are in a fight with someone else or have just had one. On Easy the gentle ones do this anyway
  //          (ai.js: letBe), and hold back in other ways besides
  // (Hard was full blows, a third of a second apart, from the first second: a clumsy player lasted 25 seconds and never won
  // one match in twenty. It keeps the best fighters, who hit a third harder than Normal's and start fights sooner.)
  // (Normal's blows are no harder than Easy's: its bots block, parry, aim and swing better, and that is the step up. How long
  // a clumsy player lasts there turns on small changes to these: measure 80 matches, not 20: tests/play-measure.js match)
  //   call   seconds in one place until crows give a person away, and how many bots come to look (match.js: crows)
  // The page that runs the bots (the host's) decides all of it, so an older page in the room sees nothing out of the way.
  HK.LEVELS = {
    easy: { hit: 0.5, again: 1.6, leave: 35, brawl: [0, 3.5], call: [80, 1] },
    normal: { hit: 0.5, again: 1.6, leave: 40, brawl: [0, 4], fair: 100, call: [60, 2] },
    hard: { hit: 0.65, again: 1.6, leave: 40, brawl: [0.5, 5], fair: 90, call: [45, 3] }
  };
  // the level a set of bots was drawn from, by their skill (for a page that takes the bots over: net.js)
  HK.levelOf = l => { l = l.filter(s => Number.isFinite(s)); return l.length && Math.max(...l) < HK.EASY_BELOW ? 'easy' : l.length && Math.min(...l) >= HK.BOT_SKILL.hard[0] ? 'hard' : 'normal'; };
  HK.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(HK.settings)); } catch (e) {} };
  HK.loadSettings();
  // your look (the menu's Your look): a seed for the face, build and clothes, and whatever you have picked by hand
  // (-1: as the seed has it). Made up on the first visit, so everyone starts out looking like someone different.
  HK.lookOf = function (v) {
    const n = x => Number.isFinite(+x) ? Math.round(+x) : -1;
    let gear = '', title = '';
    if (v && typeof v === 'string') { const a = v.slice(0, 200).split(','); gear = HK.gearOf(a[12]); title = HK.titleOf(a[13]); v = { s: a[0], h: a[1], c: a[2], k: a[3], b: a[4], o: a[5], f: a[6], y: a[7], e: a[8], m: a[9], w: a[10], n: a[11] }; }
    if (!v || typeof v !== 'object' || !Number.isFinite(+v.s)) return null;
    // (f, the head shape, came later: missing, -1. y, the build, came later still: missing, 0, the broad build everyone
    // had before, so a look saved or sent before then stays as it was. Then e, the eyes' colour: missing, -1, which is
    // the colour the seed always gave them; and m, face marks: missing, 0, none, as everyone had before. Then w, what
    // they wear on their head: missing, 0, nothing, as before too. Last, n, a scarf or a hood round the neck: missing,
    // -1, whichever the seed gave them, as it always did)
    const z = x => x == null || x === '' ? 0 : n(x);
    const l = { s: Math.abs(n(v.s)) % 1e9, h: n(v.h), c: n(v.c), k: n(v.k), b: n(v.b), o: n(v.o), f: n(v.f), y: z(v.y), e: n(v.e), m: z(v.m), w: z(v.w), n: n(v.n) };
    if (gear) l.gear = gear;
    if (title) l.title = title;
    return l;
  };
  // A thirteenth value may follow in the line that goes online, never in the settings: what they wear from the Locker
  // (locker.js), a letter and a number for each kind, always in this order ('o11p5b4v5'). Exactly that shape or nothing;
  // which numbers there are, locker.js checks. A page from before it reads the first twelve and stops.
  HK.gearOf = v => typeof v === 'string' && /^(o[1-9]\d?)?(p[1-9]\d?)?(b[1-9]\d?)?(v[1-9]\d?)?$/.test(v) ? v : '';
  // A fourteenth, after it: the goal whose title they wear (goals.js), only its id and only one from this list, so nobody can send words of their own
  HK.TITLES = ['parry', 'crate', 'wild', 'night', 'quiet', 'edge', 'nobow', 'levels'];
  HK.titleOf = v => HK.TITLES.indexOf(v) >= 0 ? v : '';
  HK.settings.look = HK.lookOf(HK.settings.look);
  HK.newLookSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] % 1e9; } catch (e) { return Date.now() % 1e9; } };      // (not Math.random: tests seed that)
  HK.LOOK_ANY = { h: -1, c: -1, k: -1, b: -1, o: -1, f: -1, y: -1, e: -1, m: -1, w: -1, n: -1 };
  if (!HK.settings.look) { HK.settings.look = Object.assign({ s: HK.newLookSeed() }, HK.LOOK_ANY); HK.saveSettings(); }
  HK.lookStr = l => [l.s, l.h, l.c, l.k, l.b, l.o, l.f, l.y, l.e, l.m, l.w, l.n].concat(l.gear || []).join(',');
  HK.lookWire = (l, title) => HK.lookStr(l) + (HK.titleOf(title) ? (l.gear ? ',' : ',,') + title : '');      // (as it goes online)

  // The closing fog, in every material that has fog: beyond the ring the arena is closing to, everything fades into
  // the mist by how far a line of sight runs outside the ring below the fog's top (ZONE_TOP m up), so from inside,
  // things just past the wall show faintly and those further out not at all, and from outside you see a few tens of
  // metres. three.js's own fog chunks are replaced with ones that also work this out: at each corner of a shape (cheap;
  // it changes slowly), or at each pixel for a material that defines HK_ZONE_PX (the water, one sheet with four
  // corners). The sky and the stars work out the same for their own lines of sight (ZONE_SKY_GLSL, sky.js), so the
  // fog stands round the ring as a bank, solid along the horizon and thinning upward. Every material reads the same two
  // arrays (copied by reference when three.js copies a material's uniforms, unlike vectors), which FX.fogView sets each
  // frame: hkZoneFog, the ring's middle (x, z), its radius and how thick the fog is (per metre; 0 when there is no ring
  // yet), and hkZoneCol, the mist's colour as shown. A material made without these uniforms has none of it.
  HK.zoneFog = new Float32Array(4); HK.zoneCol = new Float32Array(3);
  HK.ZONE_TOP = 60;
  // (for a line of sight from the camera in the direction dd, out to the sky: needs uniform vec4 hkZoneFog)
  HK.ZONE_SKY_GLSL = [
    'float hkZoneSky(vec3 dd) {',
    '  float s1 = dd.y > 0.002 ? min(max(0.0, (' + HK.ZONE_TOP.toFixed(1) + ' - cameraPosition.y) / dd.y), 600.0) : 600.0;',
    '  vec2 zc = cameraPosition.xz - hkZoneFog.xy;',
    '  float za = dot(dd.xz, dd.xz), zb = dot(zc, dd.xz), zcc = dot(zc, zc) - hkZoneFog.z * hkZoneFog.z, zd = zb * zb - za * zcc, zin = zcc < 0.0 ? s1 : 0.0;',
    '  if (zd > 0.0 && za > 1e-6) { float zq = sqrt(zd); zin = max(0.0, min((zq - zb) / za, s1) - max((-zq - zb) / za, 0.0)); }',
    '  return 1.0 - exp(-(s1 - zin) * hkZoneFog.w);',
    '}'].join('\n');
  (function () {
    const zu = () => ({ hkZoneFog: { value: HK.zoneFog }, hkZoneCol: { value: HK.zoneCol } });
    Object.assign(THREE.UniformsLib.fog, zu());
    for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) Object.assign(u, zu()); }
    const C = THREE.ShaderChunk, top = HK.ZONE_TOP.toFixed(1);
    // o: from the camera to the point, in the world. Of the way from the camera (s = 0) to the point (s = 1), the part
    // under the fog's top (s0 to s1) and, of that, the part inside the ring (where |c + s o| < r).
    const ZK = [
      'float hkZoneK(vec3 o) {',
      // (the camera and the point both inside the ring, as for most of what is seen: the whole way is inside)
      '  vec2 c = cameraPosition.xz - hkZoneFog.xy, pe = c + o.xz;',
      '  float r2 = hkZoneFog.z * hkZoneFog.z, cc = dot(c, c) - r2;',
      '  if (cc < 0.0 && dot(pe, pe) < r2) return 0.0;',
      '  float s0 = 0.0, s1 = 1.0, cy = cameraPosition.y;',
      '  if (abs(o.y) > 1e-3) { float st = (' + top + ' - cy) / o.y; if (o.y > 0.0) s1 = clamp(st, 0.0, 1.0); else s0 = clamp(st, 0.0, 1.0); }',
      '  else if (cy > ' + top + ') return 0.0;',
      '  float a = dot(o.xz, o.xz), b = dot(c, o.xz), ins = cc < 0.0 ? s1 - s0 : 0.0, d = b * b - a * cc;',
      '  if (d > 0.0 && a > 1e-4) { float q = sqrt(d); ins = max(0.0, min((q - b) / a, s1) - max((-q - b) / a, s0)); }',
      '  return 1.0 - exp(-max(0.0, s1 - s0 - ins) * length(o) * hkZoneFog.w);',
      '}'].join('\n');
    C.fog_pars_vertex = ['#ifdef USE_FOG', '  varying float vFogDepth;', '  uniform vec4 hkZoneFog;',
      '  #ifdef HK_ZONE_PX', '    varying vec3 vHkO;', '  #else', '    varying float vHkZone;', ZK, '  #endif', '#endif', '#define fogDepth vFogDepth'].join('\n');
    C.fog_vertex = ['#ifdef USE_FOG', '  vFogDepth = - mvPosition.z;',
      '  #ifdef HK_ZONE_PX', '    vHkO = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;',
      '  #else', '    vHkZone = hkZoneFog.w > 0.0 ? hkZoneK((vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz) : 0.0;', '  #endif', '#endif'].join('\n');
    C.fog_pars_fragment = ['#ifdef USE_FOG', '  uniform vec3 fogColor;', '  varying float vFogDepth;', '  uniform vec3 hkZoneCol;',
      '  #ifdef HK_ZONE_PX', '    uniform vec4 hkZoneFog;', '    varying vec3 vHkO;', ZK, '  #else', '    varying float vHkZone;', '  #endif',
      '  #ifdef FOG_EXP2', '    uniform float fogDensity;', '  #else', '    uniform float fogNear;', '    uniform float fogFar;', '  #endif', '#endif', '#define fogDepth vFogDepth'].join('\n');
    C.fog_fragment = ['#ifdef USE_FOG',
      '  #ifdef FOG_EXP2', '    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );', '  #else', '    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );', '  #endif',
      '  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
      '  #ifdef HK_ZONE_PX', '    float vHkZone = hkZoneFog.w > 0.0 ? hkZoneK(vHkO) : 0.0;', '  #endif',
      '  gl_FragColor.rgb = mix( gl_FragColor.rgb, hkZoneCol, vHkZone );', '#endif'].join('\n');
  })();

  // Touch controls or mouse and keys. A laptop whose screen also takes a finger starts with its mouse; the first finger on it
  // brings up the touch buttons, and moving the mouse puts them away again (js/ui.js: UI.setTouch). HK.phone is what the page
  // started as, and stays: how much the machine can draw doesn't change with the finger.
  const fine = q => { try { return matchMedia('(' + q + ': fine)').matches; } catch (e) { return false; } };
  HK.canTouch = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && !/[?&]desktop\b/.test(location.search);
  HK.hasMouse = fine('any-pointer');
  HK.phone = HK.isTouch = HK.canTouch && !fine('pointer');
  HK.params = new URLSearchParams(location.search);
})();
