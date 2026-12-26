/*
 * LONGSPUR: an open-world Western. Everything here is our own: the town of Longspur, the Cinder basin, its people, the
 * Kell gang, the story, the art (all made in code) and the words. It is a game in the genre of open-world Westerns and
 * must never borrow a name, place, character, map, meter design or line from an existing one.
 *
 * STYLE BRIEF (see the game-art-direction skill)
 *   1. Mood: sunbaked, wide, weathered.
 *   2. Palette (LS.PAL): background = dust-blue sky into amber haze; dominant = sun-bleached ochre land and grey-brown
 *      wood; accent = brass (the one thing to press, markers, the Steady meter); danger = cinnabar red (hurt, enemies);
 *      neutrals = bone paper and ink. The land's own colours are in land.js (BIOME) and the sky's in sky.js (KEYS).
 *   3. Shape language: letterpress. Square plates with a notched corner, thin double rules like a ledger, poster heads.
 *   4. Lighting: physically based. One sun (or moon) with shadows, sky fill, haze that warms toward the sun, ACES.
 *   5. Realism: realistic. Real sizes and gaits, powder smoke, no blood: people and animals fall in a puff of dust.
 *   6. Type: Rye for poster headings; Zilla Slab for everything else.
 *
 * HOW IT IS PUT TOGETHER. One namespace, LS. One file per system, each an IIFE that calls
 *   LS.system({ name, order, init(), reset(), step(dt), frame(dt) })
 * step runs the game (dt is game seconds, already slowed while Steady is on, never more than 1/30 s: a long frame is cut
 * into pieces); frame runs once per picture with real seconds (camera, HUD). Nothing allocates in step or frame.
 * Feel numbers live in LS.TUNING with their units. Systems talk through LS.on / LS.emit and must cope with any other
 * system missing (LS.other && ...), so a test page can load a few of them (?only=land,sky).
 * Directions: x east, z south, y up. A heading h faces (sin h, cos h) in (x, z), which is how MK people and the animals
 * are built (they face +z). Distances are metres, times seconds, angles radians.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK;
const LS = window.LS = { T, MK, V: 1, sys: [], byName: {}, ev: {}, state: 'load', time: { t: 0, real: 0, scale: 1, dt: 0 }, TEST: !!navigator.webdriver };
const PI = Math.PI, TAU = PI * 2;
LS.PI = PI; LS.TAU = TAU;

// ---------- the palette (HUD and effects; the land and sky keep theirs beside their code) ----------
LS.PAL = { paper: '#efe6d2', paper2: '#d9ccb0', ink: '#1d1712', ink2: '#3a2e23', brass: '#e0a83a', brass2: '#f4cf7a', red: '#c2412d', red2: '#e4705a', wood: '#6b5240', dust: '#c9a878', smoke: '#d8d2c8', leaf: '#7d7a3c', night: '#101724' };

// ---------- feel numbers ----------
LS.TUNING = {
  day: { length: 1800, start: 7.4 },                       // seconds for a full day; the hour a new game opens at
  player: { walk: 1.7, jog: 3.6, sprint: 6.3, crouch: 1.25, aim: 1.5, accel: 16, turn: 11, jump: 4.4, gravity: 16, radius: 0.34, height: 1.8,
    stamina: 100, sprintCost: 10, staminaBack: 16, staminaWait: 1.1, hp: 100, hpBack: 3, hpWait: 7, slope: 0.95 /* tan of the steepest slope you can climb */ },
  horse: { gaits: [0, 1.75, 4.4, 8.0, 13.4], accel: 4.2, brake: 8.5, turn: [2.6, 2.3, 1.8, 1.25, 0.82] /* rad/s at each gait */, radius: 0.67,
    stamina: 100, gallopCost: 5.5, staminaBack: 8, slope: 0.84, call: 260 /* how far a whistle carries, m */, follow: 4 },
  cam: { fov: 56, fovAim: 40, fovRide: 60, fovGallop: 68, dist: 3.1, distRide: 5.0, distAim: 1.95, up: 1.62, upRide: 2.5, side: 0.55, sideAim: 0.74, pitchMin: -1.15, pitchMax: 1.2, sens: 0.0023, lag: 14 },
  steady: { max: 100, cost: 19, back: 3.2, scale: 0.3, head: 12 /* given back by a head shot */, in: 0.16, out: 0.3 },
  fight: { see: 62 /* m at which the gang notices you in daylight */, seeNight: 30, hear: 150, lose: 14 /* s out of sight before they give up */, cover: 22 },
  wild: { near: 220, far: 420, flee: 55, fleeGun: 190 }
};

// ---------- small maths ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (k, dt) => 1 - Math.exp(-k * dt);                                   // how far to move toward a target this frame
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };   // an angle into -pi..pi
const turnTo = (a, b, max) => { const d = wrap(b - a); return a + clamp(d, -max, max); };
Object.assign(LS, { clamp, lerp, smooth, ease, wrap, turnTo });
LS.rand = function (seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
LS.rnd = LS.rand(20261223);                                                       // the game's own dice (never Math.random, so a test can replay)
LS.pick = (a, r) => a[Math.floor((r || LS.rnd)() * a.length) % a.length];
LS.hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// value noise on a 256 x 256 table that repeats; fbm and ridged on top of it
LS.noise = function (seed) {
  const P = new Float32Array(65536), r = LS.rand(seed); for (let i = 0; i < 65536; i++) P[i] = r();
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const I = i & 255, J = (j & 255) << 8, I2 = (i + 1) & 255, J2 = ((j + 1) & 255) << 8, p = P[I | J], q = P[I2 | J], s = P[I | J2], u = P[I2 | J2]; return p + (q - p) * a + (s - p + (p - q - s + u) * a) * b; };
  const fbm = (x, z, o) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, z); n += a; a *= 0.5; const t = x * 1.62 + z * 1.18 + 17.3; z = z * 1.62 - x * 1.18 + 9.1; x = t; } return s / n; };
  const ridged = (x, z, o) => { let s = 0, a = 0.5, n = 0, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(vn(x, z) * 2 - 1); v *= v; s += a * v * w; n += a; w = clamp(v * 1.6, 0, 1); a *= 0.5; const t = x * 1.71 + z * 1.07 + 5.1; z = z * 1.71 - x * 1.07 + 3.7; x = t; } return s / n; };
  // fbm whose later octaves fade where the ground is already steep, which leaves smooth valleys under sharp ridges (as worn hills are)
  const ero = (x, z, o) => { let s = 0, a = 0.5, n = 0, gx = 0, gz = 0; for (let k = 0; k < o; k++) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a2 = u * u * (3 - 2 * u), b2 = v * v * (3 - 2 * v), I = i & 255, J = (j & 255) << 8, I2 = (i + 1) & 255, J2 = ((j + 1) & 255) << 8, p = P[I | J], q = P[I2 | J], r2 = P[I | J2], w = P[I2 | J2], c = p - q - r2 + w;
      gx += 6 * u * (1 - u) * ((q - p) + c * b2); gz += 6 * v * (1 - v) * ((r2 - p) + c * a2); s += a * (p + (q - p) * a2 + (r2 - p) * b2 + c * a2 * b2) / (1 + gx * gx + gz * gz); n += a; a *= 0.5; const t = x * 1.6 + z * 1.2 + 17.3; z = z * 1.6 - x * 1.2 + 9.1; x = t; } return s / n; };
  return { vn, fbm, ridged, ero, P };
};

// ---------- events and systems ----------
LS.on = (n, f) => { (LS.ev[n] = LS.ev[n] || []).push(f); };
LS.emit = (n, a, b, c, d, e, f) => { const l = LS.ev[n]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c, d, e, f); };
LS.system = (s) => { LS.sys.push(s); LS.byName[s.name] = s; return s; };
LS.t = (s, v) => (window.BackRoomLang ? BackRoomLang.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m)));
LS.money = (n) => '$' + (window.BackRoomLang ? BackRoomLang.num(Math.round(n)) : Math.round(n));
LS.stat = (fn, k, v) => { if (!LS.TEST && window.BackRoomStats) try { BackRoomStats[fn](k, v); } catch (e) {} };
LS.COARSE = matchMedia('(pointer: coarse)').matches; LS.CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the save: localStorage `longspur:v1` (also carried by a Google account through account-nudge.js) ----------
// { v: 1, cash, hp, at: [x, z, heading], horse: [x, z], hour, days, story: how many chapters are done, done: { job id: times },
//   guns: { id: 1 }, ammo: { revolver, rifle, shot }, bag: { tonic, feed, meat, pelt }, best: { bottles, ride }, took: { species: n },
//   told: { tip: 1 }, set: { sens, inv, gfx, vol, music, shake, hud, hold } }
const KEY = 'longspur:v1';
LS.fresh = () => ({ v: 1, cash: 12, hp: 100, at: null, horse: null, hour: LS.TUNING.day.start, days: 0, story: 0, done: {}, guns: { revolver: 1 }, ammo: { revolver: 36, rifle: 0, shot: 0 }, bag: { tonic: 1, feed: 2, meat: 0, pelt: 0 }, best: {}, took: {}, told: {},
  set: { sens: 1, inv: 0, gfx: 'auto', vol: 0.8, music: 0.6, shake: 1, hud: 1, hold: 1 } });
// A part of a damaged save that isn't what it should be goes back to a new player's; the rest is kept
const num = Number.isFinite, obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function mend(o) {
  const f = LS.fresh(), S = Object.assign(LS.fresh(), o);
  for (const k of ['cash', 'hp', 'hour', 'days', 'story']) if (!num(S[k])) S[k] = f[k];
  for (const k of ['guns', 'ammo', 'bag', 'best', 'took', 'told', 'done', 'set']) { S[k] = f[k]; if (obj(o[k])) for (const j in o[k]) if (k === 'set' && j === 'gfx' ? typeof o[k][j] === 'string' : num(o[k][j])) S[k][j] = o[k][j]; }
  if (!obj(S.at) || ![S.at.x, S.at.z, S.at.a].every(num)) S.at = null;
  if (!obj(S.horse)) S.horse = null; else { if (typeof S.horse.coat !== 'string') S.horse.coat = 'bay'; if (!num(S.horse.x) || !num(S.horse.z)) { delete S.horse.x; delete S.horse.z; } }
  return S;
}
LS.load = function () {
  let S = LS.fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === 1) S = mend(o); } catch (e) {}
  LS.save = S; return S;
};
LS.store = function () { try { localStorage.setItem(KEY, JSON.stringify(LS.save)); } catch (e) {} };
LS.hasSave = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(o && o.v === 1 && (o.story > 0 || o.at)); } catch (e) { return false; } };
LS.load();

// ---------- the loop ----------
// step(dt) is cut so no piece is longer than 1/30 s; with the tab hidden nothing runs. A test stops the loop (window.__lsStop)
// and calls LS.tick(seconds) and LS.draw() itself.
let last = 0, ready = false;
LS.boot = function () {
  LS.sys.sort((a, b) => (a.order || 0) - (b.order || 0));
  const only = (new URLSearchParams(location.search).get('only') || '').split(',').filter(Boolean);
  if (only.length) LS.sys = LS.sys.filter((s) => only.indexOf(s.name) >= 0 || ['land', 'render', 'sky', 'show', 'main'].indexOf(s.name) >= 0);
  ready = true;
};
LS.initAll = async function (say) { for (const s of LS.sys) if (s.init) { if (say) await say(s.name); await s.init(); await new Promise((r) => setTimeout(r, 0)); } LS.emit('ready'); };
LS.resetAll = function () { for (const s of LS.sys) if (s.reset) s.reset(); };
LS.tick = function (dt) {
  const tm = LS.time; let left = Math.min(dt, 0.1) * tm.scale, n = Math.max(1, Math.ceil(left / (1 / 30))); const h = left / n;
  tm.real += dt;
  for (let i = 0; i < n; i++) { tm.t += h; tm.dt = h; for (let k = 0; k < LS.sys.length; k++) { const s = LS.sys[k]; if (s.step && (LS.state === 'play' || s.always)) s.step(h); } }
};
LS.draw = function (dt) { for (let k = 0; k < LS.sys.length; k++) { const s = LS.sys[k]; if (s.frame) s.frame(dt || 0); } };
function loop(now) {
  requestAnimationFrame(loop); if (!ready || document.hidden) { last = now; return; }
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000 || 0)); last = now; if (window.__lsStop) return;
  if (dt > 0) LS.tick(dt); LS.draw(dt);
}
LS.run = function () { requestAnimationFrame(loop); };
})();
