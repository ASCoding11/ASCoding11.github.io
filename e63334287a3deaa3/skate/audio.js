/*
 * Curb Club: all sound, made in code with Web Audio: no samples, no files, no one else's songs.
 *
 * How it works. Hits (a wheel, a tail, a truck on a rail) are worked out once as the damped rings and bursts of noise that
 * the real thing makes, kept as short buffers with several takes of each, and played with a little chance in pitch, level and
 * timing, so no two are the same. What goes on (rolling, grinding, sliding, wind) is noise read like a road under the wheels:
 * the faster you go the faster it is read, through filters that stay put, as a deck does.
 *
 * CA.start()            after the first click or key. Safe to call as often as you like.
 * CA.set({ sfx, mus })  volumes, 0 to 1. gfx: 'low', or low: true (it wins), makes the echo cheap from the next CA.place.
 * CA.play(i) / CA.stop()  one of CA.SONGS / quiet.
 * CA.place(levelId)     that place's own air and echo: school, plaza, bay, park, lesson; null for none. Never called: no echo.
 * CA.ride({ ... })      once a frame. st: 'ground' 'air' 'grind' 'lip' 'bail' or '' (silence); speed m/s; man; metal (grinding steel).
 *   All of these may be left out: surf (material under the wheels, or of the ledge: a name from levels.js), turn -1..1, brake 0..1,
 *   air (seconds up), vy (m/s: a big air goes quiet at the top), slide (on the deck, not the trucks), indoor (more echo), bowl (tight echo;
 *   pool materials do it by themselves), coping (grinding steel coping, not a rail), p [x, y, z] (then joints tick on the lines, not merely as often).
 * CA.fx(name, k, o)     a hit. o (may be left out): surf, metal, sketchy, nodrag, pan -1..1, vol 0..1 (for a skater further off).
 *   Every name, and what k is (left out it is 1):
 *   push      a foot pushes. k: how hard, 0 to 1                    step      a foot back on the deck. k: how hard
 *   pop       the tail cracks down, foot up the grip. k: height 0..1  drag      only the foot up the grip. k: how hard
 *   flip, flick  the shoe flicks the board over. k: how hard         caught, catch  both shoes catch it. k: how hard
 *   grab      a hand takes the edge. k: how hard                     land      four wheels. k: impact 0..1 (o.sketchy: they chatter)
 *   sketchy   only the chatter. k: how bad                            revert    wheels skid round. k: how fast 0..1
 *   grind     trucks lock on (o.metal, o.surf). k: how hard          slide     the deck slaps on (o.metal). k: how hard
 *   lip       trucks clack on the coping. k: how hard                railend   off the end of a rail. k: how hard
 *   manual    two wheels lift. k: how hard                           manend    they come down. k: how hard
 *   tail      the tail scrapes. k: how hard                          brake, powerslide  urethane barks. k: speed 0..1
 *   dropin    front trucks slapped into the ramp. k: how hard       over      wheels bump over the coping. k: how hard
 *   wall      into a wall. k: 0..1, or the speed in m/s              wallride  four wheels up a wall. k: how hard
 *   bail      the whole fall. k: 0..1, or the speed in m/s           body      one thump of a body. k: how hard
 *   board     the board alone clatters off. k: how hard              seam      wheels over one edge. k: how hard
 *   bank      combo banked. k: its multiplier                        letter, item, gap, goal, hot, cool, sig  rewards; k not used
 *   tick      countdown      horn  time's up      ui  a button      bad  not this time      (k not used)
 */
(function () {
'use strict';
const CA = window.CA = { on: false, vol: { sfx: 0.8, mus: 0.5 } }, TAU = Math.PI * 2, rnd = Math.random;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d, hz = (n) => 440 * Math.pow(2, (n - 69) / 12), vary = (k) => 1 + (rnd() * 2 - 1) * k, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
let ctx = null, sfx, mus, hits, wetH, wetL, bowlIn, ambOut, duckG, musLp, roll, scr, bark, wind, white, brown, rough, smooth, voices = [], song = null, next = 0, stp = 0, timer = 0, ambTimer = 0;
const live = () => !!ctx && ctx.state === 'running';

// ---------- what each surface does to a wheel ----------
// lv loudness; r how rough (coarse stones) against smooth; low, hump, top: rumble, body and hiss, with their pitch; box and ring: what
// resonates underneath [level, hz, Q]; j, jl: metres between joints and how much they tick; peb stray grit a second; hit: how a knock sounds on it
const SURF = {
  asphalt: { lv: 0.88, r: 1, low: [1, 150], hump: [1.5, 620], top: [0.55, 1900], peb: 7, hit: 'rough' }, roof: { lv: 0.95, r: 0.9, low: [1.2, 130], hump: [1.3, 520], top: [0.4, 1700], box: [0.7, 96, 4], peb: 3, hit: 'rough' },
  conc: { lv: 0.78, r: 0.26, low: [0.85, 130], hump: [1.05, 820], top: [0.8, 2300], j: 3, jl: 0.3, peb: 1.6, hit: 'hard' }, slab: { lv: 0.76, r: 0.3, low: [1, 118], hump: [1.05, 760], top: [0.7, 2100], j: 3, jl: 0.8, peb: 0.9, hit: 'hard' },
  tile: { lv: 0.7, r: 0.2, low: [0.8, 135], hump: [0.95, 930], top: [0.75, 2400], j: 1.5, jl: 1, peb: 0.8, hit: 'hard' }, marble: { lv: 0.62, r: 0.08, low: [0.6, 140], hump: [0.8, 1080], top: [0.95, 2600], peb: 0.3, hit: 'hard' },
  ply: { lv: 0.95, r: 0.2, low: [1.1, 105], hump: [0.8, 410], top: [0.32, 1700], box: [2.6, 124, 4.5], ring: [1.3, 262, 5], j: 2.44, jl: 0.45, peb: 0.3, hit: 'wood' },
  wood: { lv: 0.8, r: 0.25, low: [0.8, 120], hump: [0.9, 480], top: [0.35, 1700], box: [1.7, 178, 5], ring: [1.2, 340, 6], j: 0.6, jl: 0.25, peb: 0.2, hit: 'wood' }, crate: { lv: 0.85, r: 0.4, low: [0.8, 120], hump: [1, 440], top: [0.35, 1600], box: [1.9, 158, 5], ring: [1.3, 305, 6], j: 0.4, jl: 0.4, peb: 0.4, hit: 'wood' },
  steel: { lv: 0.7, r: 0.1, low: [0.8, 120], hump: [0.75, 760], top: [0.6, 2200], box: [1.1, 208, 7], ring: [1.5, 436, 11], j: 2.5, jl: 0.5, peb: 0.3, hit: 'steel' },
  pool: { lv: 0.72, r: 0.14, low: [0.95, 125], hump: [0.95, 700], top: [0.6, 2100], buzz: 0.3, peb: 0.4, hit: 'hard', bowl: 1 }, poolc: { lv: 0.7, r: 0.12, low: [1, 120], hump: [0.95, 680], top: [0.62, 2200], peb: 0.6, hit: 'hard', bowl: 1 }
};
SURF.marble2 = SURF.marble; SURF.ply2 = SURF.ply; SURF.metal = SURF.edge = SURF.rail = SURF.corr = SURF.steel; SURF.poolb = SURF.poolc; Object.setPrototypeOf(SURF, null); const surfOf = (n) => typeof n === 'string' && SURF[n] || SURF.conc;
// What scrapes on what: level, how rough, k how much it catches, five bands [hz, Q, level], squeak (waxed wood finds a note now and then)
const SCRAPE = {
  stone: { lv: 0.9, r: 0.8, k: 2.1, b: [[260, 0.9, 1], [560, 0.8, 1.35], [1480, 5, 0.9], [2230, 7, 0.55], [3350, 5, 0.22]], sq: 0 }, wood: { lv: 0.8, r: 0.8, k: 1.8, b: [[170, 1.6, 1.5], [390, 1, 1.4], [820, 1.2, 0.7], [1500, 5, 0.4], [2300, 6, 0.2]], sq: 0 },
  rail: { lv: 0.95, r: 0.3, k: 0.9, b: [[330, 3, 0.8], [655, 14, 2.8], [1190, 18, 3.4], [1870, 20, 3.2], [2740, 14, 1.3]], sq: 0 }, coping: { lv: 0.8, r: 0.55, k: 1.4, b: [[210, 1.6, 1.3], [505, 7, 2], [960, 10, 2.1], [1610, 13, 1.7], [2420, 11, 0.8]], sq: 0 },
  slideStone: { lv: 0.8, r: 0.6, k: 1.2, b: [[230, 1, 1.1], [480, 0.9, 1.4], [980, 0.9, 1], [1750, 0.9, 0.36], [2900, 1.2, 0.1]], sq: 0.25 }, slideRail: { lv: 0.75, r: 0.12, k: 0.5, b: [[240, 1.2, 1.2], [610, 2, 1.7], [1120, 3.5, 1.2], [1750, 4, 0.5], [2600, 3, 0.12]], sq: 1 }
};

// ---------- a very small sound workshop: rings and bursts written straight into an array ----------
let SR = 48000;
function filt(t, f, q) { const w = TAU * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b = t === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : t === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al]; return [b[0] / a0, b[1] / a0, b[2] / a0, -2 * c / a0, (1 - al) / a0]; }
// damped rings: [hz, level, seconds to fall to a third]. wob: how far each take may stray from the last
function ring(out, at, list, g, wob) {
  for (const [f0, a0, d] of list) { const f = f0 * vary(wob == null ? 0.035 : wob), a = a0 * g * vary(wob === 0 ? 0 : 0.25), w = TAU * f / SR, r = Math.exp(-1 / (d * vary(0.12) * SR)), c = 2 * r * Math.cos(w), r2 = r * r; if (f > SR * 0.45) continue; let y1 = r * Math.sin(w) * a, y2 = 0; const s = Math.round(at * SR), e = Math.min(out.length, s + Math.round(d * 7 * SR)); for (let i = s + 1; i < e; i++) { out[i] += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; } }
}
// a burst of filtered noise. a: seconds up, d: seconds to fall to a third, f2: where the pitch goes, grain: rough lumps a second, dep: how deep they cut
function burst(out, at, o, g) {
  const s = Math.round(at * SR), len = Math.round((o.a + o.d * 7) * SR), e = Math.min(out.length, s + len), A = o.a * SR, gr = o.grain ? SR / o.grain : 0; let k = filt(o.t, o.f, o.q || 0.7), x1 = 0, x2 = 0, y1 = 0, y2 = 0, lump = 1, want = 1, left = 0;
  for (let i = s; i < e; i++) {
    const n = i - s; if (o.f2 && !(n & 31)) k = filt(o.t, o.f * Math.pow(o.f2 / o.f, Math.min(1, n / (len * 0.45))), o.q || 0.7); if (gr && --left <= 0) { left = gr * (0.4 + rnd() * 1.2); want = 1 - (o.dep == null ? 0.8 : o.dep) * rnd(); } lump += (want - lump) * 0.06;
    const x = rnd() * 2 - 1, y = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] += y * g * lump * (n < A ? n / A : Math.exp(-(n - A) / (o.d * SR)));
  }
}
// a gliding tone: f(t) hz and v(t) level, h: how loud each harmonic is
function glide(out, at, sec, f, v, h) { let ph = 0; const s = Math.round(at * SR), n = Math.min(out.length - s, Math.round(sec * SR)); for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * f(t) / SR; let y = 0; for (let j = 0; j < h.length; j++) if (h[j]) y += Math.sin(ph * (j + 1)) * h[j]; out[s + i] += y * v(t); } }
const bell = (t, len) => t <= 0 || t >= len ? 0 : Math.pow(Math.sin(Math.PI * t / len), 0.7);
// noise that loops without a seam: n seconds of fn, its end melted into its start
function loopOf(sec, fn, F) { const n = Math.round(sec * SR), f = Math.round((F || 0.08) * SR), x = fn(n + f), o = x.slice(0, n); for (let i = 0; i < f; i++) o[i] = x[i] * Math.sqrt(i / f) + x[n + i] * Math.sqrt(1 - i / f); return level(o, 0.25); }
const level = (x, rms) => { let e = 0, m = 0; for (let i = 0; i < x.length; i++) m += x[i]; m /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= m; e += x[i] * x[i]; } const g = rms / Math.sqrt(e / x.length || 1); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
// a road: stones at random, most small and a few not, plus fine grain between them, in lumps (that is the rattle) and in patches that are better or worse
const road = (sec, stones, fine, lump) => loopOf(sec, (n) => { const x = new Float32Array(n + 4); let u = 1, w = 1, left = 0, a = 1, b = 1, few = 0; for (let i = 0; i < stones * n / SR; i++) { const a = Math.min(2.2, 0.3 - Math.log(1 - rnd())) * (rnd() < 0.5 ? -1 : 1), p = (rnd() * n) | 0; x[p] += a; x[p + 1] += a * 0.7; x[p + 2] += a * 0.35; x[p + 3] += a * 0.12; } for (let i = 0; i < n; i++) { if (--left <= 0) { left = SR * (0.03 + rnd() * 0.12); w = 0.72 + rnd() * 0.56; } u += (w - u) * 0.0006; if (--few <= 0) { few = SR * (0.005 + rnd() * 0.03); b = 1 + (rnd() * 2 - 1) * lump; } a += (b - a) * 0.006; x[i] = (x[i] + (rnd() * 2 - 1) * fine) * u * a; } return x.subarray(0, n); });

// ---------- the hits: [takes, seconds, how] ----------
const WOOD = [[215, 0.22, 0.018], [345, 0.45, 0.016], [560, 0.65, 0.012], [835, 0.65, 0.009], [1240, 0.5, 0.0065], [1810, 0.26, 0.0045]], HANG = [[1720, 0.2, 0.034], [2480, 0.13, 0.028], [3650, 0.05, 0.018]]; // a deck, and a truck hanger
const crack = (o, at, f, g) => { burst(o, at, { t: 'hp', f, a: 0.0002, d: 0.002 }, g * 0.8); burst(o, at, { t: 'bp', f: 1250, q: 0.6, a: 0.0003, d: 0.0045 }, g * 1.3); };
const wheel = (o, body, tap, g) => { ring(o, 0, body, 1); burst(o, 0, { t: 'bp', f: tap, q: 0.55, a: 0.0004, d: 0.0034 }, g * 1.7); ring(o, 0.0012 + rnd() * 0.002, [[2350, 0.12, 0.009], [3100, 0.07, 0.008], [4300, 0.02, 0.005]], 1); };
const BAKE = {
  popHard: [6, 0.26, (o) => { crack(o, 0, 1600, 1.6); ring(o, 0, WOOD, 1); ring(o, 0.004, HANG, 0.35); }],
  popRough: [6, 0.24, (o) => { crack(o, 0, 1100, 1.2); burst(o, 0, { t: 'lp', f: 900, a: 0.001, d: 0.012, grain: 700 }, 0.7); ring(o, 0, WOOD, 1); ring(o, 0.005, HANG, 0.25); }],
  popWood: [5, 0.42, (o) => { crack(o, 0, 1300, 0.9); ring(o, 0, WOOD, 0.85); ring(o, 0.001, [[118, 0.9, 0.05], [204, 0.7, 0.036], [318, 0.4, 0.026]], 1); ring(o, 0.005, HANG, 0.2); }],
  popSteel: [4, 0.6, (o) => { crack(o, 0, 1700, 1.2); ring(o, 0, WOOD, 0.8); ring(o, 0.001, [[208, 0.6, 0.07], [436, 0.4, 0.09], [705, 0.26, 0.07], [1130, 0.18, 0.05], [1760, 0.08, 0.035]], 1); }],
  drag: [4, 0.16, (o) => { burst(o, 0, { t: 'bp', f: 1300, f2: 2100, q: 0.6, a: 0.014, d: 0.022, grain: 900 }, 1); burst(o, 0, { t: 'lp', f: 500, a: 0.01, d: 0.02, grain: 300 }, 0.5); }],
  flick: [4, 0.24, (o) => { burst(o, 0, { t: 'bp', f: 2000, q: 0.8, a: 0.0006, d: 0.003 }, 0.7); burst(o, 0.004, { t: 'bp', f: 520, f2: 1700, q: 0.8, a: 0.022, d: 0.03, grain: 90, dep: 0.4 }, 1); }],
  shoe: [6, 0.2, (o) => { ring(o, 0, [[122, 0.45, 0.017], [216, 0.6, 0.015], [372, 0.5, 0.011], [610, 0.3, 0.008], [980, 0.12, 0.005]], 1); burst(o, 0, { t: 'lp', f: 1100, a: 0.001, d: 0.006 }, 1.1); }],
  whHard: [6, 0.14, (o) => wheel(o, [[172, 0.5, 0.017], [415, 0.6, 0.01], [765, 0.6, 0.007], [1360, 0.3, 0.004]], 1700, 1.1)], whRough: [5, 0.14, (o) => { wheel(o, [[150, 0.6, 0.016], [370, 0.6, 0.009], [690, 0.5, 0.006]], 1250, 0.9); burst(o, 0.001, { t: 'bp', f: 900, q: 0.6, a: 0.001, d: 0.012, grain: 600 }, 0.6); }],
  whWood: [5, 0.3, (o) => { wheel(o, [[172, 0.5, 0.02], [415, 0.45, 0.01], [765, 0.3, 0.006]], 1300, 0.6); ring(o, 0, [[124, 1, 0.045], [262, 0.55, 0.03]], 1); }], whSteel: [4, 0.45, (o) => { wheel(o, [[172, 0.4, 0.015], [415, 0.4, 0.01], [765, 0.45, 0.007]], 1700, 0.9); ring(o, 0, [[208, 0.5, 0.06], [436, 0.4, 0.08], [710, 0.22, 0.06], [1140, 0.12, 0.04]], 1); }],
  thump: [4, 0.34, (o) => { const f = 128 * vary(0.06); glide(o, 0, 0.34, (t) => 62 + (f - 62) * Math.exp(-t / 0.03), (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.042), [1, 0.3, 0.08]); burst(o, 0, { t: 'lp', f: 260, a: 0.002, d: 0.022 }, 1.8); }],
  flex: [4, 0.34, (o) => ring(o, 0, [[146, 0.9, 0.04], [234, 0.5, 0.028], [392, 0.24, 0.016]], 1)], box: [3, 0.5, (o) => { ring(o, 0, [[92, 0.6, 0.06], [124, 1, 0.065], [205, 0.5, 0.045], [262, 0.35, 0.035]], 1); burst(o, 0, { t: 'lp', f: 300, a: 0.002, d: 0.02 }, 1); }],
  scuff: [5, 0.34, (o) => { ring(o, 0, [[92, 0.4, 0.02], [176, 0.24, 0.012]], 1); burst(o, 0.004, { t: 'bp', f: 620, f2: 1050, q: 0.55, a: 0.035, d: 0.045, grain: 260 }, 1.5); burst(o, 0.01, { t: 'hp', f: 2000, a: 0.04, d: 0.035, grain: 420 }, 0.16); }],
  tail: [4, 0.36, (o) => { burst(o, 0, { t: 'bp', f: 900, q: 0.7, a: 0.018, d: 0.05, grain: 330 }, 1.3); burst(o, 0, { t: 'bp', f: 380, q: 1.2, a: 0.015, d: 0.05, grain: 200 }, 1.2); ring(o, 0.002, WOOD, 0.14); }],
  trStone: [5, 0.3, (o) => { ring(o, 0, [[305, 0.55, 0.013], [635, 0.5, 0.01]], 1); ring(o, 0, HANG, 0.8); burst(o, 0, { t: 'bp', f: 1150, q: 0.6, a: 0.0005, d: 0.014, grain: 700 }, 1.5); }], trWood: [3, 0.32, (o) => { ring(o, 0, [[168, 0.8, 0.032], [318, 0.55, 0.022], [610, 0.35, 0.012]], 1); ring(o, 0, HANG, 0.4); burst(o, 0, { t: 'bp', f: 800, q: 0.6, a: 0.0005, d: 0.012, grain: 500 }, 1); }],
  trMetal: [5, 0.6, (o) => { ring(o, 0, [[292, 0.45, 0.04], [655, 0.5, 0.085], [1190, 0.4, 0.08], [1870, 0.24, 0.065], [2740, 0.1, 0.045], [3890, 0.03, 0.03]], 1); burst(o, 0, { t: 'bp', f: 1500, q: 0.6, a: 0.0003, d: 0.004 }, 1.2); }],
  slap: [4, 0.22, (o) => { ring(o, 0, [[238, 0.6, 0.02], [412, 0.6, 0.016], [702, 0.45, 0.011], [1150, 0.22, 0.007]], 1); burst(o, 0, { t: 'bp', f: 1000, q: 0.6, a: 0.0005, d: 0.006 }, 1); }], peb: [5, 0.04, (o) => { burst(o, 0, { t: 'bp', f: 1900, q: 0.9, a: 0.0003, d: 0.0018 }, 1); ring(o, 0, [[870, 0.5, 0.003], [1530, 0.3, 0.002]], 1, 0.2); }],
  bark: [4, 0.6, (o) => { let ph = 0, f = 560 * vary(0.08), j = 1; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += f * (1 - 0.32 * t / 0.42) * j / SR; if (ph >= 1) { ph -= 1; j = vary(0.16); } o[i] = (ph * 2 - 1) * 0.6 * Math.min(1, t / 0.018) * Math.exp(-Math.max(0, t - 0.05) / 0.085); } const k = filt('bp', 850, 1.6), y = o.slice(); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < o.length; i++) { const x = y[i], v = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; o[i] = v; } burst(o, 0, { t: 'bp', f: 1100, f2: 700, q: 0.6, a: 0.02, d: 0.07, grain: 200 }, 0.8); }],
  body: [5, 0.42, (o) => { ring(o, 0, [[68, 0.7, 0.04], [104, 0.8, 0.036], [163, 0.5, 0.024]], 1, 0.1); burst(o, 0, { t: 'lp', f: 340, a: 0.003, d: 0.032 }, 2.2); burst(o, 0, { t: 'bp', f: 800, q: 0.6, a: 0.002, d: 0.016 }, 1.1); }],
  cloth: [4, 1, (o) => { burst(o, 0, { t: 'bp', f: 620, q: 0.5, a: 0.05, d: 0.16, grain: 55, dep: 0.6 }, 1); burst(o, 0, { t: 'bp', f: 2100, q: 0.6, a: 0.05, d: 0.13, grain: 80, dep: 0.7 }, 0.28); }],
  clat: [7, 0.3, (o, i) => { const z = 0.82 + i * 0.06; crack(o, 0, 1500, 0.9); ring(o, 0, WOOD.map(([f, a, d]) => [f * z, a, d * 1.2]), 1, 0.08); ring(o, 0.001 + rnd() * 0.004, HANG.map(([f, a, d]) => [f * z, a, d]), i % 2 ? 1 : 0.35, 0.08); }],
  spin: [2, 1.5, (o) => { let ph = 0; burst(o, 0, { t: 'bp', f: 1500, q: 2.2, a: 0.03, d: 0.4 }, 1); burst(o, 0, { t: 'bp', f: 620, q: 1.5, a: 0.03, d: 0.35 }, 0.8); for (let i = 0; i < o.length; i++) { ph += TAU * 34 * Math.exp(-i / SR / 0.9) / SR; o[i] *= 0.6 + 0.4 * Math.sin(ph); } }],
  wall: [3, 0.36, (o) => { ring(o, 0, [[78, 0.9, 0.03], [146, 0.7, 0.024], [262, 0.4, 0.014]], 1, 0.08); burst(o, 0, { t: 'lp', f: 520, a: 0.001, d: 0.022 }, 1.2); }],
  mallet: [2, 1.1, (o) => { ring(o, 0, [[440, 1, 0.24], [1729, 0.13, 0.05], [4090, 0.02, 0.01]], 1, 0.001); burst(o, 0, { t: 'lp', f: 800, a: 0.001, d: 0.004 }, 0.35); }], tap: [4, 0.09, (o) => { ring(o, 0, [[640, 0.7, 0.009], [1190, 0.3, 0.005]], 1); burst(o, 0, { t: 'lp', f: 1800, a: 0.0006, d: 0.002 }, 0.5); }],
  // far-off things, at a lower rate: nothing above a few thousand hertz reaches you from there
  bird: [6, 1.6, (o, i) => { let t = 0.02; if (i < 3) for (let n = 3 + (rnd() * 4 | 0); n--;) { const f = 2900 * vary(0.12), l = 0.05 + rnd() * 0.05, a = 0.5 + rnd() * 0.5; glide(o, t, l, (u) => f * (1.16 - 0.4 * u / l) + 160 * Math.sin(u * 420), (u) => a * bell(u, l), [1, 0.12]); t += l + 0.05 + rnd() * 0.13; } else for (let n = 3 + (rnd() * 3 | 0), f = 2000 * vary(0.1); n--;) { const l = 0.11 + rnd() * 0.14, g = f * (0.82 + rnd() * 0.5), a = 0.6 + rnd() * 0.4; glide(o, t, l, (u) => f + (g - f) * sm(0, l, u) + 14 * Math.sin(u * 55), (u) => a * bell(u, l), [1, 0.05]); f = g; t += l * 0.94 + rnd() * 0.07; if (t > 1.3) break; } }, 22050],
  ping: [4, 0.7, (o) => { ring(o, 0, [[228, 0.3, 0.06], [634, 0.6, 0.12], [1243, 0.5, 0.1], [2055, 0.3, 0.07], [3071, 0.12, 0.05]], 1, 0.012); burst(o, 0, { t: 'bp', f: 1700, a: 0.0008, d: 0.004 }, 0.5); }, 22050],
  clank: [3, 2.2, (o, i) => { const z = [1, 0.78, 1.24][i]; ring(o, 0, [[207, 0.7, 0.3], [346, 0.6, 0.42], [588, 0.55, 0.36], [913, 0.4, 0.26], [1422, 0.25, 0.16], [2100, 0.12, 0.09]].map(([f, a, d]) => [f * z, a, d]), 1, 0.01); if (i) ring(o, 0.16 + rnd() * 0.1, [[346, 0.3, 0.3], [913, 0.2, 0.2]].map(([f, a, d]) => [f * z, a, d]), 1, 0.01); burst(o, 0, { t: 'lp', f: 900, a: 0.002, d: 0.03 }, 0.7); }, 16000],
  gull: [3, 2.6, (o) => { let t = 0.03; for (let n = 3 + (rnd() * 4 | 0), f = 1250 * vary(0.1); n--;) { const l = 0.2 + rnd() * 0.16, a = 0.55 + rnd() * 0.45, q = f * vary(0.06); glide(o, t, l, (u) => q * (0.8 + 0.42 * Math.sin(Math.PI * Math.pow(u / l, 0.55))) + 22 * Math.sin(u * 190), (u) => a * bell(u, l), [1, 0.55, 0.3, 0.12]); t += l + 0.05 + rnd() * 0.12; f *= 0.985; if (t > 2.2) break; } }, 16000],
  fog: [1, 5, (o) => { glide(o, 0, 4.2, (t) => 92 * (1 - 0.14 * sm(3.3, 3.7, t)), (t) => sm(0, 0.7, t) * (1 - sm(3.4, 4.1, t)) * (0.94 + 0.06 * Math.sin(t * 31)), [1, 0.8, 0.5, 0.34, 0.16, 0.07]); }, 8000],
  air: [0, 0, () => loopOf(11, (n) => { const x = new Float32Array(n); let g = 0.6, w = 0.6, left = 0, b = 0; for (let i = 0; i < n; i++) { if (--left <= 0) { left = SR * (0.5 + rnd() * 1.6); w = 0.35 + rnd() * 0.9; } g += (w - g) * 0.00006; const v = rnd() * 2 - 1; b = b * 0.86 + v * 0.14; x[i] = b * g; } return x; }, 1), 22050],
  lamp: [0, 0, () => { const x = new Float32Array(SR); for (let i = 0; i < SR; i++) for (const [f, a] of [[120, 1], [240, 0.5], [360, 0.3], [480, 0.12], [600, 0.16], [840, 0.05], [1080, 0.03]]) x[i] += a * Math.sin(TAU * f * i / SR + f) * (1 + 0.12 * Math.sin(TAU * 3 * i / SR + f)); return level(x, 0.25); }, 16000],
  // people a street away: seven throats buzzing through mouths that keep changing shape. No words, only the rise and fall of talk
  murmur: [0, 0, () => loopOf(9, (n) => {
    const x = new Float32Array(n); for (let v = 0; v < 7; v++) {
      const base = [104, 118, 132, 176, 196, 208, 112][v]; let ph = 0, f = base, F = base, left = 0, len = 1, on = 0, a1 = 450, b1 = 450, a2 = 1100, b2 = 1100, k1, k2, talk = 1, p = [0, 0, 0, 0], q = [0, 0, 0, 0];
      for (let i = 0; i < n; i++) {
        if (--left <= 0) { if (--talk < 0) { on = 0; talk = 4 + (rnd() * 9 | 0); left = len = SR * (0.3 + rnd() * 1.4); } else { on = 0.45 + rnd() * 0.55; left = len = SR * (0.13 + rnd() * 0.14); F = base * (0.88 + rnd() * 0.34); b1 = 320 + rnd() * 400; b2 = 850 + rnd() * 900; } }
        if (!(i & 63)) { a1 += (b1 - a1) * 0.09; a2 += (b2 - a2) * 0.09; k1 = filt('bp', a1, 5); k2 = filt('bp', a2, 7); f += (F - f) * 0.07; }
        ph += f / SR; if (ph >= 1) ph -= 1; const s = (ph < 0.5 ? 1 - ph * 4 : -1) * on * Math.sin(Math.PI * clamp(1 - left / len, 0, 1)); // (one buzz, shaped into a syllable)
        const y = k1[0] * (s - p[1]) - k1[3] * p[2] - k1[4] * p[3], z = k2[0] * (s - p[1]) - k2[3] * q[2] - k2[4] * q[3]; p[1] = p[0]; p[0] = s; p[3] = p[2]; p[2] = y; q[3] = q[2]; q[2] = z; x[i] += y + z * 0.45;
      }
    } return x;
  }, 0.5), 11025],
  // the band's drums: a felt beater, a dry snare, cymbals with a cloth over them
  kick: [2, 0.32, (o) => { glide(o, 0, 0.32, (t) => 56 + 90 * Math.exp(-t / 0.02), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.055), [1, 0.25, 0.06]); burst(o, 0, { t: 'lp', f: 1400, a: 0.001, d: 0.004 }, 0.5); }], snare: [4, 0.3, (o) => { ring(o, 0, [[184, 0.7, 0.045], [329, 0.4, 0.03]], 1, 0.015); burst(o, 0.001, { t: 'bp', f: 1700, q: 0.5, a: 0.001, d: 0.045 }, 1.5); }],
  hat: [4, 0.12, (o) => burst(o, 0, { t: 'bp', f: 6800, q: 0.8, a: 0.001, d: 0.013 }, 1)], open: [2, 0.6, (o) => burst(o, 0, { t: 'bp', f: 6300, q: 0.8, a: 0.002, d: 0.085 }, 1)], crash: [1, 1.8, (o) => { burst(o, 0, { t: 'bp', f: 4600, q: 0.5, a: 0.003, d: 0.3 }, 1); burst(o, 0, { t: 'bp', f: 1900, q: 0.6, a: 0.003, d: 0.2 }, 0.5); }]
};
const bank = {}, last = {};
function get(n) {
  if (bank[n]) return bank[n]; const [k, sec, fn, sr] = BAKE[n], keep = SR, l = []; if (sr) SR = sr;
  for (let i = 0; i < (k || 1); i++) { let x; if (k) { x = new Float32Array(Math.round(sec * SR)); fn(x, i); let m = 1e-6; for (let j = 0; j < x.length; j++) m = Math.max(m, Math.abs(x[j])); const f = Math.round(SR * 0.008); for (let j = 0; j < x.length; j++) x[j] *= Math.min(1, (x.length - 1 - j) / f) / m; } else x = fn(); l.push(buf(x)); }
  SR = keep; return bank[n] = l;
}
// work the buffers out one family at a time, between frames, so the first click does not stall the page; asked for sooner, one is made on the spot
let queue = []; const warm = () => { const n = queue.shift(); if (n) { get(n); setTimeout(warm, 12); } };

// ---------- playing a hit ----------
const MAX = 24; CA.voices = () => { const t = ctx ? ctx.currentTime : 0; return voices = voices.filter((v) => v.end > t), voices.length; };
let who = { pan: 0, vol: 1 }; // whose hit it is: set by CA.fx for everything it plays
// name, level, seconds from now, speed (pitch), rank (when all voices are taken the lowest gives way), where to
function hit(n, g, at, rate, rank, to) {
  g *= who.vol * vary(0.1); if (!(g > 0.002)) return; const t = ctx.currentTime, l = get(n); rank = rank == null ? 2 : rank; let i = (rnd() * l.length) | 0; if (i === last[n]) i = (i + 1) % l.length; last[n] = i;
  if (CA.voices() >= MAX) { let w = null; for (const v of voices) if (v.rank <= rank && (!w || v.rank < w.rank || v.rank === w.rank && v.end < w.end)) w = v; if (!w) return; w.g.gain.setTargetAtTime(0, t, 0.004); try { w.s.stop(t + 0.03); } catch (e) {} voices.splice(voices.indexOf(w), 1); }
  const s = ctx.createBufferSource(), a = ctx.createGain(), r = (rate || 1) * vary(0.025), w = t + (at || 0); s.buffer = l[i]; s.playbackRate.value = r; a.gain.value = g; s.connect(a); let e = a; if (who.pan && ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = clamp(who.pan, -1, 1); a.connect(e); } e.connect(to || hits); s.start(w); voices.push({ s, g: a, end: w + l[i].duration / r, rank });
}
const duck = (to, hold) => { const t = ctx.currentTime, g = duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.015); g.setTargetAtTime(1, t + hold, 0.3); }; // the band steps back for a big hit
const HITS = { hard: ['popHard', 'whHard', 1], rough: ['popRough', 'whRough', 1], wood: ['popWood', 'whWood', 0.85], steel: ['popSteel', 'whSteel', 0.8] };
// how fast a hit in metres a second counts, for names whose k may be either
const force = (k) => k > 1.5 ? clamp(k / 10, 0.2, 1) : k;
function clack(kind, g, gap, spread, rate) { const w = HITS[kind][1]; let t = 0; for (let i = 0; i < 4; i++) { hit(w, g * [1, 0.62, 0.86, 0.55][i], t, rate, 3 - (i & 1)); t += i === 1 ? gap : rnd() * spread; } } // two axles, two wheels each, never quite together
function chatter(kind, k) { const w = HITS[kind][1]; let t = 0.05; for (let i = 0, n = 4 + (rnd() * 3 | 0); i < n; i++) { hit(w, (0.34 - i * 0.04) * k, t, vary(0.12), 1); t += 0.022 + rnd() * 0.034; } hit('bark', 0.1 * k, 0.03, 1.1, 1); }
const clatter = (k, at) => { let t = at, g = 0.5 * k, d = 0.17 + 0.09 * k; for (let i = 0, n = 5 + (rnd() * 3 | 0); i < n; i++) { hit('clat', g, t, vary(0.1), 2); if (rnd() < 0.5) hit('trStone', g * 0.35, t + 0.012 + rnd() * 0.02, vary(0.1), 1); t += d * vary(0.25); d *= 0.72; g *= 0.74; } hit('spin', 0.07 * k, at + 0.2, vary(0.1), 1); };
// the soft side: felt on wood, in the key of the song that is playing
const SCALE = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10]], step = (n) => { const S = song || SONGS[0], q = SCALE[S.minor ? 1 : 0], o = Math.floor(n / 5); return hz(S.roots[0] + (S.roots[0] < 42 ? 24 : 12) + q[((n % 5) + 5) % 5] + o * 12); };
const note = (n, g, at) => hit('mallet', g * 0.6, at, step(n) / 440, 2);
function swell(list, at, up, len, g, cut) { const t = ctx.currentTime + at, f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.setValueAtTime(cut * 0.35, t); f.frequency.linearRampToValueAtTime(cut, t + up); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * 0.6 * who.vol, t + up); a.gain.setTargetAtTime(0, t + up, len / 3); f.connect(a); a.connect(hits); for (const n of list) for (const d of [-4, 4]) { const o = ctx.createOscillator(), e = t + up + len * 1.7; o.type = 'triangle'; o.frequency.value = step(n) / 2; o.detune.value = d; o.connect(f); o.start(t); o.stop(e); } }
const FX = {
  push: (k) => { const T = clamp(0.82 / Math.max(1, now.sp), 0.1, 0.36); hit('scuff', 0.2 + 0.16 * k, 0, clamp(0.2 / T, 0.72, 1.5) * vary(0.06)); hit('scuff', 0.07 * k, T * 0.9, 1.5, 1); }, // foot down, dragged as long as the stroke lasts, and off
  step: (k) => { hit('shoe', 0.2 * k, 0, vary(0.08)); hit('drag', 0.05 * k, 0.03, 0.9, 1); },
  pop: (k, h, o) => { const v = vary(0.04), H = HITS[h]; hit(H[0], (0.62 + 0.36 * k) * H[2], 0, v * (1.05 - 0.07 * k), 3); hit('thump', 0.07 + 0.12 * k, 0.001, 1.3, 2); if (h === 'wood') hit('box', 0.13 + 0.12 * k, 0.002, v); if (!o.nodrag) hit('drag', 0.11 + 0.07 * k, 0.035 + rnd() * 0.012, vary(0.08), 1); if (k > 0.2) hit('spin', 0.012 + 0.014 * k, 0.05, 1.1, 0); }, // (and the wheels, still turning)
  drag: (k) => hit('drag', 0.2 * k, 0, vary(0.08), 1),
  flip: (k) => { hit('flick', 0.24 * k, 0, vary(0.1)); hit('drag', 0.07 * k, 0.004, 1.25, 1); },
  caught: (k) => { hit('shoe', 0.42 * k, 0, vary(0.06), 3); hit('shoe', 0.3 * k, 0.009 + rnd() * 0.026, 1.1 * vary(0.06)); hit('slap', 0.1 * k, 0.001, 0.92, 1); },
  grab: (k) => { hit('shoe', 0.11 * k, 0, 1.5, 1); hit('drag', 0.05 * k, 0, 0.8, 1); },
  land: (k, h, o) => { const sk = o.sketchy; clack(h, (0.34 + 0.6 * k) * HITS[h][2], (sk ? 0.03 : 0.005) + rnd() * (sk ? 0.04 : 0.009), sk ? 0.012 : 0.004, vary(0.05) * (1.04 - 0.1 * k)); hit('thump', 0.06 + 0.46 * k, 0.002, 1.15 - 0.22 * k, 3); hit('flex', 0.1 + 0.24 * k, 0.004, vary(0.05)); hit('slap', 0.12 + 0.22 * k, 0.003, 0.9 * vary(0.05), 1); hit('shoe', 0.1 + 0.16 * k, 0.012, 0.9, 1); if (h === 'wood') hit('box', 0.12 + 0.26 * k, 0.003, vary(0.05)); if (k > 0.55) { hit('cloth', 0.05 * k, 0.01, 1.3, 1); duck(1 - 0.45 * k, 0.12); } if (sk) chatter(h, 0.6 + 0.4 * k); },
  sketchy: (k, h) => chatter(h, k),
  revert: (k, h) => { hit('bark', 0.2 + 0.12 * k, 0, vary(0.08)); hit('scuff', 0.16, 0, 1.2, 1); hit(HITS[h][1], 0.24, 0.17 + rnd() * 0.04, vary(0.05)); },
  grind: (k, h, o) => { const w = o.metal ? 'trMetal' : h === 'wood' ? 'trWood' : 'trStone', v = vary(0.05), g = o.metal ? 0.5 : 0.62; hit(w, g * k, 0, v, 3); hit(w, g * 0.7 * k, 0.012 + rnd() * 0.03, v * 1.06); hit('flex', 0.24 * k, 0.002, 1.1, 1); hit('thump', 0.18 * k, 0.001, 1.3, 1); if (h === 'steel' && !o.metal) hit('trMetal', 0.2 * k, 0, 0.8, 1); },
  slide: (k, h, o) => { hit('slap', 0.62 * k, 0, vary(0.06), 3); if (o.metal) hit('trMetal', 0.16 * k, 0.001, 0.86, 1); else hit('tail', 0.16 * k, 0.004, 1.1, 1); hit('thump', 0.16 * k, 0.001, 1.3, 1); },
  lip: (k, h) => { const v = vary(0.05); hit('trMetal', 0.4 * k, 0, 0.84 * v, 3); hit('trStone', 0.3 * k, 0.002, v); hit('trMetal', 0.24 * k, 0.07 + rnd() * 0.04, 0.9 * v); hit('flex', 0.26 * k, 0.003, 1); if (h === 'wood') hit('box', 0.4 * k, 0.002, 1); },
  railend: (k, h, o) => { hit(o.metal === false ? 'trStone' : 'trMetal', 0.13 * k, 0, 1.12, 1); hit('flex', 0.1 * k, 0.004, 1.2, 1); },
  manual: (k) => { hit('flex', 0.12 * k, 0, 1.25, 1); hit('shoe', 0.12 * k, 0, 0.9, 1); }, manend: (k, h) => { hit(HITS[h][1], 0.28 * k, 0, vary(0.05)); hit(HITS[h][1], 0.18 * k, 0.003 + rnd() * 0.004, vary(0.07)); hit('flex', 0.12 * k, 0.002, 1.1, 1); },
  tail: (k) => hit('tail', 0.24 * k, 0, vary(0.12), 1),
  brake: (k) => { hit('bark', 0.18 + 0.24 * k, 0, vary(0.07) * (0.92 + 0.16 * k), 3); hit('tail', 0.1 * k, 0.01, 0.8, 1); },
  dropin: (k, h) => { clack(h === 'wood' ? h : 'hard', 0.42 * k, 0.008, 0.004, 0.95); hit(h === 'wood' ? 'box' : 'thump', 0.28 * k, 0.001, 1, 3); hit('trMetal', 0.12 * k, 0, 0.8, 1); hit('flex', 0.3 * k, 0.004, 1); },
  over: (k, h) => { hit('trMetal', 0.12 * k, 0, 0.9, 1); hit(HITS[h][1], 0.26 * k, 0, 1); hit(HITS[h][1], 0.22 * k, 0.05 + rnd() * 0.02, 0.94); },
  wall: (k) => { k = force(k); hit('wall', 0.35 + 0.5 * k, 0, vary(0.07), 3); hit('clat', 0.16 + 0.26 * k, 0.006 + rnd() * 0.02, vary(0.08)); hit('shoe', 0.2, 0.05, 0.8, 1); if (k > 0.6) duck(0.7, 0.1); },
  wallride: (k) => { clack('hard', 0.42 * k, 0.03, 0.006, 0.94); hit('wall', 0.3 * k, 0.002, 1.1); },
  bail: (k) => { k = 0.45 + 0.55 * force(k); duck(0.4, 0.5); hit('clat', 0.5 * k, 0, vary(0.1), 3); hit('body', 0.75 * k, 0.05 + rnd() * 0.05, vary(0.06), 3); hit('body', 0.45 * k, 0.24 + rnd() * 0.09, 1.2 * vary(0.08), 3); hit('shoe', 0.3 * k, 0.19 + rnd() * 0.07, 1.2); hit('cloth', 0.34 * k, 0.12, vary(0.08), 3); hit('scuff', 0.12 * k, 0.4 + rnd() * 0.1, 0.7, 1); hit('body', 0.24 * k, 0.55 + rnd() * 0.15, 1.35, 1); clatter(k, 0.17 + rnd() * 0.06); },
  body: (k) => { hit('body', 0.8 * k, 0, vary(0.08), 3); hit('cloth', 0.12 * k, 0.01, 1.2, 1); }, board: (k) => clatter(force(k), 0),
  seam: (k, h) => seam(h, k, 0, 1),
  bank: (k) => { const n = Math.min(9, Math.round(Math.log2(1 + k) * 2)); note(n, 0.17, 0); note(n + 2, 0.14, 0.085); if (k >= 6) note(n + 4, 0.11, 0.17); }, letter: () => { note(5, 0.17, 0); note(7, 0.13, 0.1); }, item: () => { hit('drag', 0.05, 0, 0.8, 1); note(4, 0.16, 0.02); note(6, 0.12, 0.13); }, gap: () => { note(3, 0.16, 0); note(5, 0.14, 0.07); note(8, 0.1, 0.16); },
  goal: () => { [0, 2, 3, 5, 7].forEach((n, i) => note(n, 0.17 - i * 0.012, i * 0.11)); swell([0, 3, 5], 0.05, 0.35, 1.1, 0.035, 1100); }, hot: () => { swell([0, 3, 7], 0, 0.5, 1.2, 0.045, 1500); note(7, 0.09, 0.42); note(10, 0.07, 0.52); }, cool: () => { note(3, 0.06, 0); note(0, 0.06, 0.13); },
  sig: () => { hit('thump', 0.3, 0.02, 0.85); hit('flick', 0.2, 0, 0.6, 1); swell([0, 3, 5], 0, 0.12, 1.3, 0.06, 1300); duck(0.6, 0.35); }, tick: () => hit('tap', 0.26, 0, 0.92), ui: () => hit('tap', 0.13, 0, 1.12, 1), bad: () => { note(-1, 0.16, 0); note(-3, 0.17, 0.16); }, horn: () => { note(5, 0.17, 0); note(2, 0.16, 0.2); note(0, 0.18, 0.4); swell([-5, 0, 2], 0.05, 0.25, 1.6, 0.05, 900); }
};
FX.catch = FX.caught; FX.flick = FX.flip; FX.powerslide = FX.brake; CA.names = Object.keys(FX);
const heard = {}; let now = { sp: 0, surf: 'conc', metal: undefined };
CA.fx = (n, k, o) => {
  if (!live() || !Object.prototype.hasOwnProperty.call(FX, n)) return; const t = ctx.currentTime, key = o && o.vol != null ? n + '~' : n; if (t - (heard[key] == null ? -1 : heard[key]) < 0.035) return; heard[key] = t; // the same thing twice in one frame is one sound (someone else's never hides yours)
  o = o || {}; k = Math.max(0, num(k, 1)); if (n !== 'bank') k = Math.min(k, n === 'wall' || n === 'bail' || n === 'board' ? 20 : 1.3); who = { pan: num(o.pan, 0), vol: clamp(num(o.vol, 1), 0, 1) }; FX[n](k, surfOf(o.surf || now.surf).hit, { metal: o.metal == null ? now.metal : !!o.metal, sketchy: !!o.sketchy, nodrag: !!o.nodrag }); who = { pan: 0, vol: 1 };
};
// both axles over one joint: a knock, and the same knock again a wheelbase later
const BASE = 0.4; function seam(h, k, at, rate) { const w = HITS[h][1], g = 0.2 * k * HITS[h][2]; hit(w, g, at, 1.12 * rate * vary(0.05), 1); hit(w, g * 1.12, at + clamp(BASE / Math.max(1.2, now.sp), 0.012, 0.3), 1.02 * rate * vary(0.05), 1); }

// ---------- starting up ----------
const amp = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, flt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
const knob = (p) => ({ p, v: p.value }), turn = (k, v, c, t) => { if (Math.abs(k.v - v) > Math.abs(v) * 0.006 + 1e-6) { k.v = v; k.p.setTargetAtTime(v, t, c); } }; // every running sound glides to where it should be, and only when that has moved
const loopSrc = (b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, rnd() * b.duration); return s; }, buf = (x, sr) => { let b; sr = sr || SR; try { b = ctx.createBuffer(1, x.length, sr); } catch (e) { x = Float32Array.from({ length: x.length * 3 }, (_, i) => x[(i / 3) | 0]); b = ctx.createBuffer(1, x.length, sr * 3); } b.getChannelData(0).set(x); return b; }; // (an old Safari takes no low rates)
const lay = (src, type, f, q, to) => { const F = flt(type, f, q), g = amp(0, to); src.connect(F); F.connect(g); return { f: knob(F.frequency), q: knob(F.Q), g: knob(g.gain) }; };
// a set of running sounds that is unplugged while it is silent, so it costs nothing
const rack = (outs) => { const o = amp(0); return { o, g: knob(o.gain), outs, on: false, quiet: 0 }; };
function open(r, v, c, t) { if (v > 0) { r.quiet = t; if (!r.on) { r.on = true; for (const q of r.outs) r.o.connect(q); } } else if (r.on && t - r.quiet > 1.5) { r.on = false; r.o.disconnect(); } if (r.on) turn(r.g, v, c, t); }
CA.start = () => {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) wake(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ctx = new A(); } catch (e) { ctx = null; return; }
  SR = Math.min(48000, ctx.sampleRate); const HEAD = 2, curve = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * HEAD, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); } // straight up to 0.7, then bends, and never reaches 1
  const clip = ctx.createWaveShaper(); clip.curve = curve; clip.connect(ctx.destination); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(amp(1 / HEAD, clip));
  const ease = flt('peaking', 3200, 0.7, comp); ease.gain.value = -3; const cut = flt('highpass', 38, 0.6, ease); // a dip where ears are sorest, and nothing below what a speaker can play
  sfx = amp(0, cut); mus = amp(0); duckG = amp(1, cut); musLp = flt('lowpass', 4800, 0.4, duckG); const mud = flt('peaking', 210, 0.8, musLp); mud.gain.value = -3; mus.connect(flt('highpass', 60, 0.6, mud)); musLp.k = knob(musLp.frequency);
  hits = amp(1, sfx); const loops = amp(1), dull = flt('lowpass', 4600, 0.5, sfx); loops.connect(dull); /* (heard from the head, not from the wheel) */ wetH = amp(0); wetL = amp(0); hits.connect(wetH); loops.connect(wetL); ambOut = amp(1, sfx); ambOut.k = knob(ambOut.gain); bowlIn = null; roll = rack([loops]); scr = rack([loops]); bark = rack([loops]); wind = rack([sfx]); wetH.k = knob(wetH.gain); wetL.k = knob(wetL.gain);
  const W = new Float32Array(SR * 3); for (let i = 0; i < W.length; i++) W[i] = rnd() * 2 - 1; white = buf(level(W, 0.25)); const full = SR; SR = 24000; brown = buf(loopOf(7.3, (n) => { const x = new Float32Array(n); let b = 0; for (let i = 0; i < n; i++) x[i] = b = b * 0.99 + (rnd() * 2 - 1) * 0.1; return x; })); SR = 32000; rough = loopSrc(buf(road(5.3, 4500, 0.4, 0.6))); smooth = loopSrc(buf(road(4.7, 1700, 0.75, 0.28))); SR = full; const wh = loopSrc(white), br = loopSrc(brown); // (white noise needs no seam melted)
  { const pre = amp(1), a = amp(0, pre), b = amp(0, pre), flut = amp(1, roll.o), lfo = ctx.createOscillator(), dep = amp(0.07, flut.gain); rough.connect(a); smooth.connect(b); lfo.connect(dep); lfo.start(); // rolling: the road through the deck, plus bearings and the edge of a turning wheel
    Object.assign(roll, { a: knob(a.gain), b: knob(b.gain), lfo: knob(lfo.frequency), dep: knob(dep.gain), low: lay(pre, 'lowpass', 140, 0.8, flut), hump: lay(pre, 'bandpass', 700, 0.42, flut), top: lay(pre, 'bandpass', 2200, 0.5, flut), box: lay(pre, 'bandpass', 124, 5, flut), ring: lay(pre, 'bandpass', 262, 6, flut), whirr: lay(wh, 'bandpass', 600, 7, flut), whine: lay(wh, 'bandpass', 1500, 9, flut), carve: lay(wh, 'bandpass', 1500, 0.8, roll.o), ra: knob(rough.playbackRate), rb: knob(smooth.playbackRate) }); }
  { const pre = amp(1), a = amp(0, pre), b = amp(0, pre), shake = amp(1, scr.o), n = amp(0.5, shake.gain); rough.connect(a); smooth.connect(b); lay(br, 'lowpass', 42, 0.7, n).g.p.value = 1; scr.grip = knob(n.gain); // scraping: the same road through steel, stone or wood. It catches and lets go many times a second, stone most of all
    Object.assign(scr, { a: knob(a.gain), b: knob(b.gain), band: SCRAPE.stone.b.map((q) => lay(pre, 'bandpass', q[0], q[1], shake)), sq: lay(wh, 'bandpass', 1150, 28, scr.o), kind: '' }); }
  { const saw = ctx.createOscillator(), mix = amp(0.5), n = amp(0.7, mix); saw.type = 'sawtooth'; saw.frequency.value = 480; saw.connect(mix); br.connect(amp(420, saw.frequency)); wh.connect(n); saw.start(); lay(mix, 'bandpass', 820, 1.4, bark.o).g.p.value = 1; lay(mix, 'bandpass', 1750, 2, bark.o).g.p.value = 0.35; bark.f = knob(saw.frequency); } // urethane letting go
  Object.assign(wind, { rush: lay(wh, 'bandpass', 500, 0.6, wind.o), buff: lay(br, 'bandpass', 170, 0.8, wind.o) });
  waves(); CA.set({}); queue = Object.keys(BAKE).filter((n) => !BAKE[n][3]); setTimeout(warm, 60); CA.on = true; if (CA.want != null) CA.play(CA.want); if (CA.at != null) { const p = CA.at; CA.at = null; CA.place(p); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hold(ctx.suspend()); else wake(); });
};
const hold = (p) => { if (p && p.catch) p.catch(() => {}); }, wake = () => { try { hold(ctx.resume()); } catch (e) {} };
CA.set = (v) => { Object.assign(CA.vol, v); if (!ctx) return; sfx.gain.setTargetAtTime(CA.vol.sfx * 0.9, ctx.currentTime, 0.03); mus.gain.setTargetAtTime(CA.vol.mus * 0.55, ctx.currentTime, 0.05); };

// ---------- the board under you, every frame ----------
let R0 = { t: 0, st: '', air: 0, dist: 0, p: null, surf: '', tail: 2, drift: 0, sq: 0, sqT: 0, sqW: 0 };
CA.ride = (o) => {
  if (!ctx) return; o = o || {}; const st = o.st || ''; if (st && !live()) return; const t = ctx.currentTime, dt = clamp(t - R0.t, 0, 0.1), sp = clamp(num(o.speed, 0), 0, 30), v = sp / 9.2, grind = st === 'grind' || !!o.grind && st !== 'air', ground = st === 'ground' && !grind, P = R0; P.t = t;
  P.air = st === 'air' ? num(o.air, P.air + dt) : 0; now.surf = typeof o.surf === 'string' && o.surf || at && at.P.floor || 'conc'; now.sp = sp; now.metal = grind ? !!o.metal : undefined; const S = surfOf(now.surf), tr = Math.abs(clamp(num(o.turn, 0), -1, 1)), bk = clamp(num(o.brake, 0), 0, 1); P.drift += (rnd() - 0.5) * dt * 3; P.drift *= 1 - dt * 0.8;
  // rolling
  const on = ground && sp > 0.25, lv = on ? S.lv * (v < 1 ? Math.pow(v, 1.15) + 0.03 : 1.03 + (v - 1) * 0.55) * (o.man ? 0.62 : 1) * (1 + clamp(P.drift, -0.25, 0.25)) * (1 - 0.35 * bk) : 0; open(roll, lv * 0.17, on ? 0.035 : 0.018, t); // (off the ground it stops at once: that gap is what makes an ollie)
  if (on || grind) { const r = clamp(0.35 + sp / 13, 0.35, 1.7); turn(roll.ra, r, 0.08, t); turn(roll.rb, r, 0.08, t); }
  if (on) {
    const c = 0.05, wr = Math.min(1.4, v), up = Math.pow(Math.max(0.2, v), 0.22); turn(roll.a, S.r, c, t); turn(roll.b, 1 - S.r * 0.8, c, t); turn(roll.low.g, S.low[0] * (o.man ? 1 : 1.75), c, t); turn(roll.low.f, S.low[1] * 1.5 * up, c, t); turn(roll.hump.g, S.hump[0] * 1.25, c, t); turn(roll.hump.f, S.hump[1] * up * (1 + 0.1 * tr) * (o.man ? 1.12 : 1), c, t); turn(roll.top.g, S.top[0] * (0.2 + 0.32 * wr), c, t); turn(roll.top.f, S.top[1] * (0.7 + 0.3 * wr), c, t);
    const b = S.box || [0, 124, 5], q = S.ring || [0, 262, 6]; turn(roll.box.g, b[0], c, t); if (b[0]) { turn(roll.box.f, b[1], c, t); turn(roll.box.q, b[2], c, t); } turn(roll.ring.g, q[0], c, t); if (q[0]) { turn(roll.ring.f, q[1], c, t); turn(roll.ring.q, q[2], c, t); }
    turn(roll.whirr.g, 0.5 * wr * wr / S.lv * 0.7, 0.1, t); turn(roll.whirr.f, 230 + sp * 46, 0.12, t); turn(roll.whine.g, 0.2 * wr * wr / S.lv * 0.7, 0.1, t); turn(roll.whine.f, 560 + sp * 118, 0.12, t); turn(roll.carve.g, Math.pow(tr, 1.6) * Math.min(1.2, v) * 1.3 / S.lv, 0.06, t); turn(roll.carve.f, 1000 + 62 * sp, 0.1, t);
    turn(roll.lfo, S.buzz ? sp / 0.2 : sp / 0.17, 0.05, t); turn(roll.dep, S.buzz || 0.07, 0.05, t); // a tick for each little pool tile, or once a turn of the wheel
    joints(o, S, sp, dt, t); if (rnd() < (S.peb || 0) * v * dt) hit('peb', 0.02 + 0.1 * rnd() * rnd(), rnd() * 0.012, 0.7 + rnd() * 0.8, 0); if (o.man && (P.tail -= dt) < 0) { P.tail = 1.6 + rnd() * 3.4; CA.fx('tail', 0.35 + rnd() * 0.5); }
  } else { P.p = null; P.surf = ''; }
  // grinding and sliding
  if (grind) {
    const surf = S.hit, k = o.slide ? o.metal ? 'slideRail' : 'slideStone' : o.metal ? o.coping ? 'coping' : 'rail' : surf === 'wood' ? 'wood' : surf === 'steel' ? 'coping' : 'stone', Q = SCRAPE[k], c = scr.kind === k ? 0.05 : 0.004, w = 1 + 0.03 * Math.sin(t * 7) + P.drift * 0.12; if (scr.kind !== k) scr.kind = k; // (a new kind of scrape changes its filters before it is heard)
    Q.b.forEach((b, i) => { const L = scr.band[i]; turn(L.f, b[0] * (0.93 + 0.08 * Math.min(1.6, v)) * (i > 1 ? w : 1), c, t); turn(L.q, b[1], c, t); turn(L.g, b[2] * (i > 1 ? 0.6 + 0.4 * Math.min(1.4, v) : 1), c, t); }); turn(scr.grip, Q.k, c, t); turn(scr.a, Q.r, c, t); turn(scr.b, 1 - Q.r * 0.7, c, t); open(scr, Q.lv * (0.3 + 0.5 * Math.min(1.5, v)) * 0.36, 0.02, t);
    if ((P.sqT -= dt) < 0) { P.sqT = 0.12 + rnd() * 0.4; P.sqW = rnd() < 0.32 ? 0.4 + rnd() * 0.6 : 0; } P.sq += (P.sqW - P.sq) * Math.min(1, dt * 11); turn(scr.sq.g, Q.sq * P.sq * 8, 0.03, t); turn(scr.sq.f, 780 + 380 * P.sq + 18 * sp, 0.04, t);
  } else { open(scr, 0, 0.018, t); if (!scr.on) scr.kind = ''; }
  const skid = on && bk > 0.05 && sp > 1.2 ? bk * bk * Math.min(1, v + 0.15) : 0; open(bark, skid * 0.3, 0.03, t); if (skid) turn(bark.f, 330 + 230 * Math.min(1.3, v) * (1 + P.drift), 0.05, t);
  // the wind: louder with speed and once nothing is rolling; at the very top of a big air there is hardly anything
  const up = st === 'air' ? sm(0.05, 0.5, P.air) : 0, top = st === 'air' && typeof o.vy === 'number' ? sm(0.28, 0.75, P.air) * Math.exp(-Math.pow(num(o.vy, 9) / 2, 2)) : 0, w = st && st !== 'bail' ? Math.pow(Math.min(sp, 20) / 14, 1.7) * (0.32 + 0.5 * up) * (1 - 0.92 * top) : 0; open(wind, w, st === 'air' ? 0.09 : 0.15, t); if (w > 0) { turn(wind.rush.g, 0.42, 0.1, t); turn(wind.rush.f, (360 + sp * 40) * (1 + 0.6 * P.drift), 0.15, t); turn(wind.buff.g, 0.3, 0.1, t); turn(wind.buff.f, 110 + sp * 7, 0.2, t); }
  turn(ambOut.k, 1 - 0.65 * top, 0.12, t); turn(musLp.k, 4800 - 3300 * top, 0.12, t); echo(!!(o.bowl == null ? ground && S.bowl && at : o.bowl), o.indoor, t);
};
// the regular tick-tick of slabs and tiles. With a place to go by, on the lines themselves; without, every so many metres
function joints(o, S, sp, dt, t) {
  const P = R0, p = Array.isArray(o.p) && isFinite(o.p[0] + o.p[2]) ? o.p : null, k = S.jl * (0.45 + 0.55 * Math.min(1.5, sp / 9.2)) * (o.man ? 0.7 : 1); if (P.surf && P.surf !== now.surf && sp > 1) seam(S.hit, 0.8, 0, 1); P.surf = now.surf; if (!S.j) { P.p = null; return; }
  if (p) { if (P.p) for (const a of [0, 2]) { const u = P.p[a] / S.j, w = p[a] / S.j, m = Math.floor(Math.max(u, w)); if (Math.floor(u) !== Math.floor(w) && Math.abs(w - u) < 1) seam(S.hit, k, Math.max(0, 0.02 - dt * (1 - (m - u) / (w - u))), 1); } P.p = [p[0], 0, p[2]]; return; }
  P.dist += sp * dt; if (P.dist >= S.j) { P.dist %= S.j; seam(S.hit, k, Math.max(0, 0.02 - P.dist / sp), 1); } // (always a fiftieth of a second late rather than a frame early or late: the beat stays even)
}

// ---------- places: how they echo and what goes on in them ----------
// an echo made of noise. taps: [seconds, level, side -1..1] the first walls it comes back from; rt: seconds to die away; dark: how fast the top goes first
function space(rt, taps, dark, tail, pre) {
  const sr = ctx.sampleRate, n = Math.round((rt * 1.05 + 0.02) * sr), b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let y = 0, z = 0; for (let i = Math.round(pre * sr); i < n; i++) { const s = i / sr, a = clamp(0.62 * Math.exp(-s * dark / rt) + 0.05, 0, 1); y += ((rnd() * 2 - 1) - y) * a; z += (y - z) * a; x[i] = z * tail * Math.exp(-6.9 * s / rt) * Math.min(1, (s - pre) / 0.012) / Math.sqrt(a); } for (const [s, g, w] of taps) { const v = g * (1 + (c ? w : -w) * 0.7), m = Math.round(s * vary(0.04) * sr); for (let i = 0; i < sr * 0.004 && m + i < n; i++) x[m + i] += (rnd() * 2 - 1) * v * Math.exp(-i / sr / 0.0011); } for (let i = 0; i < sr * 0.01; i++) x[n - 1 - i] *= i / (sr * 0.01); }
  const k = ctx.createConvolver(); k.buffer = b; return k;
}
const YARD = { floor: 'asphalt', hit: 0.28, roll: 0.07, ir: [0.6, [[0.031, 0.5, 0.3], [0.088, 0.9, -0.6], [0.121, 0.5, 0.5], [0.19, 0.3, -0.2]], 2, 0.5, 0.02] };
const PLACES = {
  school: Object.assign({ beds: [['brown', 0.025, 'bandpass', 250, 0.05, 0.3], ['air', 0.013, 'bandpass', 420, 0.07, 0.4]], ev: [[3, 11, bird], [4, 14, rope], [22, 60, car]] }, YARD), lesson: Object.assign({ beds: [['brown', 0.017, 'bandpass', 240, 0.05, 0.3], ['air', 0.013, 'bandpass', 440, 0.07, 0.4]], ev: [[4, 13, bird]] }, YARD, { floor: 'conc' }),
  plaza: { floor: 'tile', hit: 0.36, roll: 0.09, ir: [1.15, [[0.043, 0.8, -0.7], [0.068, 0.7, 0.6], [0.104, 0.5, -0.4], [0.158, 0.4, 0.5], [0.232, 0.25, -0.3]], 2.4, 0.6, 0.03], beds: [['brown', 0.038, 'bandpass', 210, 0.04, 0.25], ['murmur', 0.017, 'lowpass', 900, 0.09, 0.45], ['air', 0.013, 'bandpass', 700, 0.06, 0.4]], ev: [[9, 26, car], [40, 100, (g) => clankFar(g * 0.4)]] },
  bay: { floor: 'slab', hit: 0.75, roll: 0.26, ir: [2.1, [[0.014, 0.9, -0.4], [0.023, 0.8, 0.5], [0.037, 0.7, -0.6], [0.052, 0.55, 0.3], [0.071, 0.5, -0.2]], 2.6, 0.8, 0.012], beds: [['brown', 0.032, 'bandpass', 150, 0.03, 0.2], ['lamp', 0.008, 'lowpass', 700, 0.11, 0.15], ['air', 0.009, 'bandpass', 300, 0.05, 0.3]], ev: [[12, 32, clankFar]] },
  park: { floor: 'conc', hit: 0.12, roll: 0.03, ir: [0.4, [[0.027, 0.4, 0.4], [0.052, 0.3, -0.5]], 2, 0.4, 0.01], beds: [['air', 0.017, 'bandpass', 480, 0.08, 0.45], ['air', 0.013, 'lowpass', 300, 0.09, 0.9], ['brown', 0.013, 'bandpass', 170, 0.05, 0.3]], ev: [[6, 20, gull], [70, 160, fog]] }
};
Object.setPrototypeOf(PLACES, null); const lite = () => CA.vol.low == null ? CA.vol.gfx === 'low' : !!CA.vol.low; // on Low graphics only the hits echo, and briefly: a running echo is the dearest thing here
 let at = null, bowlK = null; // the place we are in: { P, out, src, conv, ev }
function echo(bowl, indoor, t) { const P = at && at.P, h = P ? P.hit : 0; if (!P) return; if (bowl && !bowlIn) { const c = space(0.42, [[0.0061, 1, -0.5], [0.0108, 0.9, 0.5], [0.0173, 0.7, -0.3], [0.0262, 0.5, 0.4], [0.039, 0.3, 0]], 1.8, 0.7, 0.004); bowlIn = amp(0, c); c.connect(sfx); hits.connect(bowlIn); if (!at.low) wetL.connect(bowlIn); bowlK = knob(bowlIn.gain); } if (bowlIn) turn(bowlK, bowl ? 0.5 : 0, 0.12, t); const m = indoor && P !== PLACES.bay ? 1.6 : 1; turn(wetH.k, h * m, 0.15, t); turn(wetL.k, P.roll * m, 0.15, t); }
CA.place = (id) => {
  const P = PLACES[id] || null; if (!ctx) { CA.at = P ? id : null; return; } if (at ? at.P === P : !P) return; const t = ctx.currentTime;
  if (at) { const a = at; a.out.gain.setTargetAtTime(0, t, 0.4); a.wet.gain.setTargetAtTime(0, t, 0.15); setTimeout(() => { for (const s of a.src) try { s.stop(); } catch (e) {} a.out.disconnect(); wetH.disconnect(a.wet); if (!a.low) wetL.disconnect(a.wet); a.wet.disconnect(); a.conv.disconnect(); }, 2500); at = null; clearInterval(ambTimer); }
  if (!P) return; const out = amp(0, ambOut), low = lite(), conv = space(low ? Math.min(0.9, P.ir[0]) : P.ir[0], ...P.ir.slice(1)), wet = amp(1, conv), a = at = { P, out, wet, conv, low, src: [], ev: P.ev.map(([lo, hi, f]) => ({ lo, hi, f, at: t + 1.5 + rnd() * hi * 0.6 })), pole: 0.35 * (rnd() < 0.5 ? -1 : 1) }; conv.connect(sfx); wetH.connect(wet); if (!low) wetL.connect(wet); echo(false, false, t); out.gain.setTargetAtTime(1, t + 0.05, 1);
  const beds = P.beds.slice(0, low ? 2 : 9), one = () => { // one bed at a time: some take a moment to work out
    if (at !== a) return; const b = beds.shift(); if (!b) return; const [n, g, type, f, slow, deep] = b, s = loopSrc(n === 'brown' ? brown : get(n)[0]), F = flt(type, f, type === 'bandpass' ? 0.7 : 0.5), G = amp(g, out), l = ctx.createOscillator(), d = amp(g * deep, G.gain); s.connect(F); F.connect(G); l.frequency.value = slow * vary(0.2); l.connect(d); l.start(); a.src.push(s, l); setTimeout(one, 40); }; one();
  ambTimer = setInterval(() => { if (!live() || at !== a) return; const u = ctx.currentTime; for (const e of a.ev) if (u > e.at) { e.at = u + e.lo + rnd() * (e.hi - e.lo); e.f(1); } }, 500);
};
// one far-off sound: name, level, pitch, side, how much is taken off the top, how much echo
function far(n, g, rate, pan, cut, wet, later) { if (!at || CA.voices() > MAX - 6) return; const s = ctx.createBufferSource(), l = get(n), F = flt('lowpass', cut, 0.5), a = amp(g), t = ctx.currentTime + (later || 0), b = l[(rnd() * l.length) | 0]; s.buffer = b; s.playbackRate.value = rate; s.connect(F); F.connect(a); let e = a; if (ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = pan; a.connect(e); } e.connect(at.out); if (wet) { const w = amp(wet, at.conv); a.connect(w); } s.start(t); voices.push({ s, g: a, end: t + b.duration / rate, rank: 0 }); }
function bird(g) { far('bird', 0.034 * g * (0.4 + rnd() * 0.6), vary(0.1), rnd() * 1.6 - 0.8, 4200, 0.35); }
function rope(g) { let t = 0; for (let i = 0, n = 2 + (rnd() * 5 | 0); i < n; i++) { far('ping', 0.03 * g * (0.35 + rnd() * 0.65), 1 + rnd() * 0.012, at.pole, 2600, 0.25, t); t += 0.22 + rnd() * 0.45; } }
function clankFar(g) { far('clank', 0.06 * g * (0.4 + rnd() * 0.6), vary(0.12), rnd() * 1.4 - 0.7, 1300, 0.9); }
function gull(g) { far('gull', 0.03 * g * (0.4 + rnd() * 0.6), vary(0.1), rnd() * 1.8 - 0.9, 2300, 0.2); }
function fog(g) { far('fog', 0.034 * g, 1, 0.5, 420, 0.3); }
function car() { // a car a street over: it swells, passes and goes
  const t = ctx.currentTime, s = loopSrc(white), F = flt('bandpass', 380, 0.6), L = flt('lowpass', 1300, 0.5), a = amp(0), up = 2.5 + rnd() * 2, T = up * 2.3, dir = rnd() < 0.5 ? -1 : 1, v = 0.03 * (0.5 + rnd() * 0.5); s.connect(F); F.connect(L); L.connect(a); let e = a; if (ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.setValueAtTime(-0.8 * dir, t); e.pan.linearRampToValueAtTime(0.8 * dir, t + T); a.connect(e); } e.connect(at.out);
  F.frequency.setValueAtTime(320, t); F.frequency.linearRampToValueAtTime(620, t + up); F.frequency.linearRampToValueAtTime(300, t + T); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * 0.3, t + up * 0.6); a.gain.linearRampToValueAtTime(v, t + up); a.gain.linearRampToValueAtTime(v * 0.25, t + up * 1.5); a.gain.linearRampToValueAtTime(0, t + T); s.stop(t + T + 0.05);
}

// ---------- music ----------
// Each song: beats a minute, a chord root per bar (midi), and patterns of 16 steps. d drums: k kick, s snare, h hat, o open hat.
const SONGS = [
  { n: 'Last Bell', bpm: 172, roots: [40, 40, 43, 45, 40, 40, 47, 45], minor: 1, d: ['k.h.s.h.k.k.s.h.', 'k.h.s.hkk.h.s.o.'], bass: 'x.x.x.x.x.x.x.x.', gtr: 'x..xx.x.x..xx.x.', lead: [[0, 7, 0, 10, 0, 7, 0, 5], [0, 7, 0, 12, 0, 10, 0, 7]], lt: 'square', ls: 2 },
  { n: 'Night Bus', bpm: 104, roots: [45, 45, 41, 43], minor: 1, d: ['k.hhs.hhk.khs.hh', 'k.hks.hhk.khs.oh'], bass: 'x..x..x.x.x...xo', gtr: 'x..x..x.x..x..x.', lead: [[12, 0, 10, 7, 0, 5, 7, 0], [12, 0, 15, 12, 0, 10, 7, 0]], lt: 'triangle', ls: 2, clean: 1 },
  { n: 'Forklift Waltz', bpm: 152, roots: [38, 38, 41, 36, 38, 38, 45, 43], minor: 1, d: ['k..ks..hk.kks..h', 'k..ks.k.k.k.s.ss'], bass: 'x..xx..xx.xxx..x', gtr: 'xxx.xxx.xxx.x.x.', lead: [[0, 0, 7, 8, 0, 7, 3, 0], [0, 0, 7, 8, 0, 12, 10, 7]], lt: 'sawtooth', ls: 2 },
  { n: 'Sea Level', bpm: 186, roots: [43, 38, 40, 36], minor: 0, d: ['k.h.s.h.k.h.s.h.', 'k.h.s.h.k.k.s.s.'], bass: 'xxxxxxxxxxxxxxxx', gtr: 'x.x.x.xxx.x.x.xx', lead: [[12, 14, 16, 0, 14, 12, 7, 0], [12, 14, 16, 19, 0, 16, 14, 12]], lt: 'square', ls: 2 }
];
CA.SONGS = SONGS;
// A small band on a tired amplifier in the next room: a round bass, a guitar only just breaking up, a mellow lead with a short echo
let amps, leadIn, wv = {};
function waves() {
  const w = (h) => ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0].concat(h))); wv = { bass: w([0.14, 0.7, 0.55, 0.34, 0.18, 0.08]), gtr: w([1, 0.6, 0.42, 0.26, 0.16, 0.1, 0.06, 0.03]), square: w([1, 0.1, 0.26, 0.04, 0.08]), triangle: w([1, 0.04, 0.12, 0, 0.03]), sawtooth: w([1, 0.4, 0.2, 0.1, 0.05]) };
  amps = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 2.6 + 0.12) * 0.72 - 0.086; } amps.curve = c; const cab = flt('lowpass', 2700, 0.6, amp(0.46, mus)), low = flt('highpass', 95, 0.6, cab); amps.connect(low);
  leadIn = amp(1, mus); const d = ctx.createDelay(1), fb = amp(0.28), soft = flt('lowpass', 1700, 0.5, amp(0.3, mus)); d.delayTime.value = 0.27; leadIn.connect(d); d.connect(soft); soft.connect(fb); fb.connect(d);
}
// one played note: it speaks, falls away as a string does, and stops when let go
function string(w, f, t, v, d, to, fall, a) { const o = ctx.createOscillator(), g = ctx.createGain(); o.setPeriodicWave(wv[w]); o.frequency.value = f; o.detune.value = rnd() * 8 - 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (a || 0.005)); g.gain.setTargetAtTime(v * 0.25, t + (a || 0.005), fall); g.gain.setTargetAtTime(0, t + d, 0.03); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + 0.2); }
const beat = (n, v, t) => { const l = get(n), s = ctx.createBufferSource(), g = amp(v * vary(0.12), mus); s.buffer = l[(rnd() * l.length) | 0]; s.connect(g); s.start(t); };
function drum(c, t) { if (c === 'k') beat('kick', 0.3, t); else if (c === 's') beat('snare', 0.2, t); else if (c === 'h') beat('hat', 0.1, t); else if (c === 'o') beat('open', 0.1, t); }
function strum(root, minor, t, d, clean, v) { (clean ? [[12, 0.075], [12 + (minor ? 3 : 4), 0.07], [19, 0.065]] : [[0, 0.17], [7, 0.13], [12, 0.1]]).forEach(([n, g], i) => string('gtr', hz(root + n + (clean ? 12 : 0)), t + i * (clean ? 0.011 : 0.005), g * v, d, clean ? leadIn : amps, clean ? 0.12 : 0.09)); }
function pump() {
  if (!live() || !song) return; const S = song, q = 60 / S.bpm / 4; if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05; const mute = CA.vol.mus < 0.005; // turned right down, it only keeps count
  while (next < ctx.currentTime + 0.22) {
    const bar = Math.floor(stp / 16), i = stp % 16, sec = Math.floor(bar / 8) % 4, root = S.roots[bar % S.roots.length], t = next + rnd() * 0.004, dr = S.d[bar % 4 === 3 ? 1 : 0][i], v = i % 8 === 0 ? 1 : i % 4 === 0 ? 0.9 : 0.76; // four sections of eight bars: riff, tune, breakdown, tune; and a hand that leans on the beat
    if (!mute) {
      if (sec !== 2 || bar % 8 > 3) drum(dr, t); else if (i % 4 === 0) drum(i % 8 ? 's' : 'k', t); if (i === 0 && bar % 8 === 0) beat('crash', 0.09, t);
      if (S.bass[i] !== '.') string('bass', hz(root - 12 + 12 * (S.bass[i] === 'o')), t, 0.15 * v, q * (S.clean ? 3 : 1.6), mus, 0.18); if (S.gtr[i] === 'x' && !(sec === 2 && bar % 8 < 4)) strum(root, S.minor, t, q * 1.3, S.clean, v);
      if (sec % 2 === 1 && i % S.ls === 0) { const l = S.lead[bar % 2][i / S.ls]; if (l) string(S.lt, hz(root + 24 + l), t, 0.15, q * 2.2, leadIn, 0.2, 0.014); }
    } next += q; stp++;
  }
}
CA.play = (i) => { CA.want = i; if (!ctx) return; if (song === SONGS[i]) return; song = SONGS[i]; stp = 0; next = ctx.currentTime + 0.1; clearInterval(timer); timer = song ? setInterval(pump, 60) : 0; };
CA.stop = () => { CA.want = null; song = null; clearInterval(timer); };
})();
