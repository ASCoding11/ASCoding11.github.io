/* The flight model against real figures: node tests/aero.test.mjs [primer|tussock|isobar]
   Sea level, no wind, hard flat runway, full weight, Realistic, flown with nothing but the controls a player has. */
import { load } from './load.mjs';
const CW = load('data', 'aero');
const { KT, FT, FPM, DEG, clamp, wrap } = CW, DT = CW.TUNING.step, G = CW.TUNING.g;
CW.setWeather({ weather: 'clear', wind: { dir: 0, kt: 0 }, turb: 0 });

let fails = 0;
const rows = [];
function check(craft, what, value, lo, hi, unit) {
  const ok = Number.isFinite(value) && value >= lo && value <= hi; if (!ok) fails++;
  rows.push([craft, what, +value.toFixed(2), `${lo}..${hi}`, unit, ok ? 'ok' : 'FAIL']);
}
const yes = (craft, what, ok, note) => { if (!ok) fails++; rows.push([craft, what, note === undefined ? '' : note, 'yes', '', ok ? 'ok' : 'FAIL']); };

// flat ground at sea level and a wind that is the same everywhere
let wind = { x: 0, y: 0, z: 0 }, surface = 'asphalt';
const env = {
  ground: (x, z, o) => { o.h = 0; o.nx = 0; o.ny = 1; o.nz = 0; o.surface = surface; return o; },
  wind: (x, y, z, t, o) => { o.x = wind.x; o.y = wind.y; o.z = wind.z; return o; },
  obstacle: () => null
};
// a runway heading north along x = 0, at sea level (the shape of CW.end, on alder's numbers)
const END = Object.assign({}, CW.end('alder', '33'), { x: 0, z: 0, hdg: 0, elev: 0, aimElev: 0, aimX: 0, aimZ: -215 });
const events = []; let now = 0;
for (const n of ['touchdown', 'liftoff', 'crash', 'stall']) CW.on(n, e => events.push(Object.assign({ name: n, t: now }, e)));

const placeAir = (s, o) => ({ x: o.x || 0, y: o.alt, z: o.z || 0, hdg: o.hdg || 0, pitch: 0, speed: o.ias, climb: o.climb || 0, ground: false, throttle: 0.5, flaps: o.flaps || 0, gear: o.gear === undefined ? (s.retract ? 0 : 1) : o.gear, field: null, end: END });
const placeGround = (s, o = {}) => ({ x: 0, y: s.cgH, z: o.z || -30, hdg: o.hdg || 0, pitch: s.restPitch, speed: 0, climb: 0, ground: true, throttle: 0, flaps: o.flaps === undefined ? s.toFlap : o.flaps, gear: 1, field: null, end: END });
function make(id, place, assist = 'realistic') {
  const c = CW.Craft(id, { assist, seed: 1 }); c.reset(place(c.spec), env); events.length = 0; now = 0; return c;
}
const air = (id, o, assist) => make(id, s => placeAir(s, o), assist);
const ground = (id, o, assist) => make(id, s => placeGround(s, o), assist);
// fly for up to s seconds; fn(t) sets the controls first; return true to stop
function fly(c, s, fn) { for (let n = 0; n < s / DT; n++) { if (fn && fn(n * DT)) return n * DT; now = n * DT; c.step(DT, env); if (c.crashed) break; } return s; }

// ---- a small pilot: hold wings level and a climb rate or a speed with the stick
const wings = (c, bank = 0) => { c.controls.roll = clamp((bank - c.out.bank) * 3 + c.omega.z * 1.2, -1, 1); };
const feet = c => { c.controls.yaw = clamp(c.out.beta * 4 + c.omega.y * 0.8, -1, 1); };
function holdPitch(c, th) { const j = c.spec.jet, g = clamp((c.spec.v.app / Math.max(c.out.ias, 15)) ** 2, 0.3, 1.6); c.controls.pitch = clamp(((th - c.out.pitch) * (j ? 6 : 4) - c.omega.x * (j ? 5 : 1.6)) * g, -1, 1); c.controls.trim = clamp(c.controls.trim + c.controls.pitch * 0.2 * DT, -1, 1); }
// the nose holds a speed (used for climbs and glides)
function speedByNose(c, ias, mem) { mem.th = clamp((mem.th === undefined ? c.out.pitch : mem.th) + (c.out.ias - ias) * 0.0007 * DT, -0.3, 0.45); holdPitch(c, clamp(mem.th + (c.out.ias - ias) * 0.006 - c.omega.x * 0.3, -0.35, 0.5)); wings(c); feet(c); }

const kt = v => v / KT;
const IDS = process.argv[2] ? [process.argv[2]] : CW.CRAFT_IDS;
const BAND = {
  primer: { s0: [37, 44], s1: [44, 53], to: [220, 370], ld: [130, 220], climb: [620, 840], vy: 76, glide: [8, 10], glideKt: [62, 74], app: 65, spool: [0, 1.5], xw: 15, recover: 120 },
  tussock: { s0: [32, 41], s1: [38, 48], to: [50, 150], ld: [70, 150], climb: [800, 1400], vy: 65, glide: [6.5, 9.5], glideKt: [44, 70], app: 50, spool: [0, 1.5], xw: 12, recover: 120 },
  isobar: { s0: [100, 118], s1: [135, 162], to: [1200, 2000], ld: [800, 1500], climb: [1800, 3500], vy: 250, glide: [15, 19.5], glideKt: [190, 250], app: 137, spool: [5, 8], xw: 30, recover: 600 }
};

// ---- stalls: level, power off, slowing about 1 kt a second
function stall(id, flapStep, massFactor = 1) {
  const s = CW.AIRCRAFT[id], c = air(id, { alt: 1500, ias: s.v.s1 * 1.5, flaps: flapStep, gear: s.retract && flapStep ? 1 : undefined });
  if (massFactor !== 1) c.mass = s.mass * massFactor;
  c.controls.throttle = 0; let buffetAt = 0, at = 0, th = c.out.pitch;
  // hold the height with the stick until it will not be held
  fly(c, 150, () => {
    th = clamp(th - c.out.vs * 0.006 * DT, -0.2, 0.5); holdPitch(c, th + clamp(-c.out.vs * 0.012, -0.08, 0.08)); wings(c); feet(c);
    if (!buffetAt && c.out.buffet > 0.05) buffetAt = c.out.ias;
    if (c.out.stalled) { at = c.out.ias; return true; }
  });
  return { at: kt(at), buffet: kt(buffetAt - at), c };
}

function stallAndRecover(id) {
  const s = CW.AIRCRAFT[id], r = stall(id, s.ldFlap), c = r.c, top = c.pos.y, t0 = c.out.pitch, hold = c.controls.pitch;
  let sink = 0, drop = t0;
  // the stick stays where it was: the nose goes down and the sink builds
  fly(c, 2.5, () => { c.controls.pitch = hold; wings(c); feet(c); sink = Math.min(sink, c.out.vs); drop = Math.min(drop, c.out.pitch); });
  let low = c.pos.y, done = 0;
  const t = fly(c, 40, () => {
    c.controls.throttle = 1;
    if (c.out.stalled || (c.out.ias < s.v.s1 * 0.95 && !done)) { c.controls.pitch = -0.5; }
    else { holdPitch(c, c.out.vs < 0 ? (s.jet ? 9 : 7) * DEG : 4 * DEG); if (c.out.vs > -1) done++; }
    wings(c); feet(c); low = Math.min(low, c.pos.y); return done > 30;
  });
  check(id, 'stall: sink at the break', -sink / FPM, 500, 12000, 'fpm');
  check(id, 'stall: nose falls', (t0 - drop) / DEG, 0.5, 70, 'deg');
  check(id, 'stall: recovery time', t, 0, id === 'isobar' ? 14 : 8, 's');
  check(id, 'stall: height lost recovering', top - low, 0, BAND[id].recover, 'm');
  yes(id, 'stall: survived', !c.crashed, c.crashed || '');
}

function takeoff(id, assist = 'realistic', flaps) {
  const c = ground(id, { flaps }, assist), a = CW.Auto(c); a.engage({ nav: 'takeoff', end: END });
  let z0 = c.pos.z, roll = 0, up = 0, maxPitch = 0;
  fly(c, 90, t => { a.step(DT); maxPitch = Math.max(maxPitch, c.out.onGround ? c.out.pitch : 0); if (c.out.onGround && !up) roll = z0 - c.pos.z; else if (!c.out.onGround && c.out.agl > 1 && !up) up = t; return c.out.agl > 120; });
  return { roll, c, ok: !c.crashed && c.out.agl > 100, maxPitch };
}

function landing(id, assist = 'realistic', windKt = 0, correct = true) {
  const s = CW.AIRCRAFT[id], from = 270 * DEG;
  wind = { x: windKt * KT, y: 0, z: 0 };                       // from the left of a northbound runway
  CW.setWeather({ wind: { dir: 270, kt: windKt } });
  const d = (s.jet ? 4 : 1.2) * 1852, aim = CW.FIELDS.alder.aim;
  const c = make(id, sp => Object.assign(placeAir(sp, { alt: (d + aim) * Math.tan(3 * DEG), ias: sp.v.app, climb: -sp.v.app * Math.sin(3 * DEG), flaps: sp.ldFlap, gear: 1 }), { z: d }), assist);
  const a = CW.Auto(c); a.engage({ nav: 'land', end: END });
  let td = null, tdZ = 0, maxAcross = 0, stopZ = 0;
  fly(c, 400, () => {
    if (correct) a.step(DT); else { c.controls.throttle = 0.3; holdPitch(c, 2 * DEG); wings(c); c.controls.yaw = 0; if (c.out.agl < 8) c.controls.throttle = 0; if (c.out.onGround) { c.controls.brake = 0.5; c.controls.pitch = 0; } }
    if (!td) { td = events.find(e => e.name === 'touchdown') || null; if (c.out.onGround) tdZ = tdZ || c.pos.z; }
    if (c.out.onGround) maxAcross = Math.max(maxAcross, Math.abs(c.pos.x));
    if (tdZ && c.out.gs < 0.5) { stopZ = c.pos.z; return true; }
  });
  td = td || events.find(e => e.name === 'touchdown');
  wind = { x: 0, y: 0, z: 0 }; CW.setWeather({ wind: { dir: 0, kt: 0 } });
  return { c, td, roll: tdZ - stopZ, maxAcross, across: c.pos.x, stopped: !!stopZ && !c.crashed };
}

// ---- climb: full power, hold a speed with the nose, read the climb
function climbRate(id, ktas, alt = 150, massFactor = 1) {
  const c = air(id, { alt, ias: ktas * KT, climb: 3, gear: id === 'isobar' ? 0 : 1 }); if (massFactor !== 1) c.mass *= massFactor; const mem = {};
  let h0 = 0, t0 = 0, sum = 0, n = 0;
  fly(c, 45, t => { c.controls.throttle = 1; speedByNose(c, ktas * KT, mem); if (t > 20) { sum += c.out.vs; n++; } });
  return sum / n / FPM;
}
// ---- level speed: hold a height at a power
function level(id, alt, throttle, secs = 200) {
  const s = CW.AIRCRAFT[id], c = air(id, { alt, ias: s.v.cruise * 0.9 }), a = CW.Auto(c); a.engage({ alt, spd: 500, hdg: 0 });
  fly(c, secs, () => { a.step(DT); c.controls.throttle = throttle; });
  return c;
}
// ---- glide: engine off, hold a speed, metres along per metre down
function glide(id, ias) {
  const c = air(id, { alt: 3000, ias: ias * KT }), mem = {}; c.failEngine(0); c.failEngine(1); c.controls.throttle = 0;
  let p = null;
  fly(c, 100, t => { speedByNose(c, ias * KT, mem); if (t > 40 && !p) p = { z: c.pos.z, x: c.pos.x, y: c.pos.y, v: c.out.tas }; });
  return Math.hypot(c.pos.x - p.x, c.pos.z - p.z) / (p.y - c.pos.y + (p.v ** 2 - c.out.tas ** 2) / (2 * G));
}

for (const id of IDS) {
  const s = CW.AIRCRAFT[id], B = BAND[id];
  const flap = stall(id, s.ldFlap), clean = stall(id, 0);
  check(id, 'stall, landing flaps', flap.at, ...B.s0, 'kt');
  check(id, 'stall, clean', clean.at, ...B.s1, 'kt');
  check(id, 'buffet before the break', clean.buffet, 3, 10, 'kt');
  let prev = clean.at, stepsOk = true; const steps = [];
  for (let i = 1; i < s.flaps.length; i++) { const v = stall(id, i).at; steps.push(v.toFixed(0)); if (!(v < prev)) stepsOk = false; prev = v; }
  yes(id, 'each flap step stalls slower', stepsOk, steps.join('/'));
  check(id, 'stall at 80% mass / sqrt(0.8) rule', stall(id, 0, 0.8).at / clean.at, Math.sqrt(0.8) * 0.97, Math.sqrt(0.8) * 1.03, '');
  stallAndRecover(id);

  const to = takeoff(id); yes(id, 'takeoff flown', to.ok, to.c.crashed || ''); check(id, 'takeoff ground roll', to.roll, ...B.to, 'm');
  const ld = landing(id); yes(id, 'lands at ' + B.app + ' kt and stops', ld.stopped, ld.c.crashed || '');
  if (ld.td) { check(id, 'touchdown sink', -ld.td.vs / FPM, 0, 300, 'fpm'); check(id, 'landing ground roll', ld.roll, ...B.ld, 'm'); check(id, 'bounces', ld.td.bounce, 0, 0, ''); }
  else yes(id, 'touched down', false);

  const speeds = id === 'isobar' ? [250] : [B.vy - 8, B.vy, B.vy + 8], climbs = speeds.map(v => climbRate(id, v));
  check(id, 'climb rate at sea level', Math.max(...climbs), ...B.climb, 'fpm');
  if (id === 'primer') {
    check(id, 'climb at 8000 ft, share of sea level', climbRate(id, 74, 8000 * FT) / Math.max(...climbs), 0.45, 0.7, '');
    check(id, 'cruise at 75%, 8000 ft', level(id, 8000 * FT, 1).out.tas / KT, 115, 132, 'KTAS');
    check(id, 'top speed at sea level', level(id, 150, 1).out.tas / KT, 118, 134, 'KTAS');
  }
  if (id === 'tussock') {
    check(id, 'cruise at 75%', level(id, 1000, 0.75).out.tas / KT, 85, 110, 'KTAS');
    check(id, 'top speed', level(id, 150, 1).out.tas / KT, 90, 120, 'KTAS');
  }
  if (id === 'isobar') {
    check(id, 'top speed at sea level', level(id, 200, 1, 300).out.ias / KT, 320, 360, 'KIAS');
    const c = air(id, { alt: 10000 * FT, ias: 250 * KT }), a = CW.Auto(c); a.engage({ alt: 10000 * FT, spd: 250 * KT, hdg: 0 });
    fly(c, 90, () => a.step(DT)); check(id, 'N1 holding 250 kt at 10000 ft', c.out.n1[0] * 100, 20, 80, '%');
    check(id, 'holds that speed', c.out.ias / KT, 245, 255, 'kt');
    check(id, 'top speed at 35000 ft', level(id, 35000 * FT, 1, 300).out.tas / KT, 430, 480, 'KTAS');
  }
  const gl = [B.glideKt[0], (B.glideKt[0] + B.glideKt[1]) / 2, B.glideKt[1]].map(v => glide(id, v));
  check(id, 'best glide, engine out', Math.max(...gl), ...B.glide, ':1');

  { // engine response, idle to 95% thrust
    const c = ground(id); c.controls.parkBrake = true; fly(c, 8); c.controls.throttle = 1; let full = 0; fly(c, 12, t => { if (!full && c.out.power >= 0.95) full = t; });
    check(id, 'idle to 95% power', full || 99, ...B.spool, 's'); }
  { // parked
    const c = ground(id, { flaps: 0 }); c.controls.parkBrake = true; const p = { x: c.pos.x, z: c.pos.z }, h = c.out.hdg; let fast = 0;
    fly(c, 60, t => { if (t > 2) fast = Math.max(fast, Math.hypot(c.vel.x, c.vel.y, c.vel.z)); });
    check(id, 'parked: creep in 60 s', Math.hypot(c.pos.x - p.x, c.pos.z - p.z), 0, 0.1, 'm'); check(id, 'parked: turn', Math.abs(wrap(c.out.hdg - h)) / DEG, 0, 0.5, 'deg'); check(id, 'parked: speed', fast, 0, 0.02, 'm/s'); }
  { // hands off after reset: no jump in the first 5 s, and still sensible after two minutes
    for (const assist of ['realistic', 'easy']) {
      const c = air(id, { alt: 800, ias: s.jet ? 120 : s.v.cruise * 0.85 }, assist); let g0 = 0, g1 = 2;
      fly(c, 5, () => { g0 = Math.max(g0, Math.abs(c.out.g - 1)); });
      check(id, `${assist}: g off 1 after reset`, g0, 0, 0.12, 'g'); check(id, `${assist}: height drift in 5 s`, Math.abs(c.pos.y - 800), 0, 4, 'm');
      fly(c, 115); check(id, `${assist}: bank after 2 min hands off`, Math.abs(c.out.bank) / DEG, 0, assist === 'easy' ? 3 : 30, 'deg'); check(id, `${assist}: height after 2 min hands off`, Math.abs(c.pos.y - 800), 0, assist === 'easy' ? 80 : 250, 'm');
    } }
  { // trim sets the speed: nose-down trim flies faster, and it settles
    const v = [-0.2, 0.2].map(d => { const c = air(id, { alt: 1500, ias: s.jet ? 115 : s.v.cruise * 0.75 }, 'easy'); c.controls.trim = clamp(c.controls.trim + d, -1, 1); fly(c, 90); return kt(c.out.ias); });
    yes(id, 'trim sets the speed', v[0] - v[1] > 8, v.map(x => x.toFixed(0)).join(' vs ')); }
  { // Easy: full back stick never stalls
    const c = air(id, { alt: 1500, ias: s.v.s1 * 1.4 }, 'easy'); let stalled = false, maxBank = 0;
    fly(c, 30, () => { c.controls.pitch = 1; c.controls.throttle = 0; if (c.out.stalled) stalled = true; maxBank = Math.max(maxBank, Math.abs(c.out.bank)); });
    yes(id, 'easy: full back stick never stalls', !stalled && !c.crashed && maxBank < 20 * DEG, `ias ${kt(c.out.ias).toFixed(0)}, bank ${(maxBank / DEG).toFixed(0)}`);
    fly(c, 20, () => { c.controls.pitch = 0; c.controls.roll = 1; c.controls.throttle = 1; maxBank = Math.max(maxBank, Math.abs(c.out.bank)); });
    check(id, 'easy: most bank', maxBank / DEG, 30, 47, 'deg'); }
  { // realistic: full back stick and full rudder spins or spirals, never climbs away
    const c = air(id, { alt: 3000, ias: s.v.s1 * 1.3 }); c.controls.throttle = 0; const y = c.pos.y; let rot = 0;
    fly(c, 20, () => { c.controls.pitch = 1; c.controls.yaw = 1; rot = Math.max(rot, Math.abs(c.omega.y) + Math.abs(c.omega.z)); });
    yes(id, 'full back + rudder: spins or spirals down', (y - c.pos.y > 50 && rot > 0.25) || !!c.crashed, `lost ${(y - c.pos.y).toFixed(0)} m`); }
  { // ground effect: same speed and power, less sink near the ground
    const sink = h => { const c = air(id, { alt: h - s.wingY, ias: s.v.app, flaps: s.ldFlap, gear: 1 }); c.controls.throttle = 0.15; const th = c.out.pitch; let a = 0, n = 0; fly(c, 0.6, t => { holdPitch(c, th); if (t > 0.4) { a += c.out.vs; n++; } }); return -a / n; };
    const lo = sink(Math.max(s.span * 0.2, s.cgH + s.wingY + 0.5)), hi = sink(s.span * 1.0); yes(id, 'ground effect slows the sink', lo < hi, `${lo.toFixed(2)} vs ${hi.toFixed(2)}`); }
  { // crosswind in the air: track moves by asin(wind/TAS), speed unchanged
    const tas = s.jet ? 120 : s.v.cruise * 0.85, w = 15 * KT, c = air(id, { alt: 600, ias: tas }, 'realistic'), a = CW.Auto(c); a.engage({ alt: 600, spd: tas, hdg: 0 });
    wind = { x: w, y: 0, z: 0 }; fly(c, 180, () => a.step(DT)); wind = { x: 0, y: 0, z: 0 };
    check(id, 'crosswind: track off heading minus asin', wrap(c.out.track - c.out.hdg) / DEG - Math.asin(w / c.out.tas) / DEG, -2, 2, 'deg'); check(id, 'crosswind: speed held', kt(c.out.ias - tas), -1, 1, 'kt'); }
  { // ground roll with wind from the left, no rudder: the nose goes left
    const c = ground(id); wind = { x: 10 * KT, y: 0, z: 0 }; let h = 0; fly(c, 8, () => { c.controls.throttle = 0.5; h = wrap(c.out.hdg); }); wind = { x: 0, y: 0, z: 0 };
    yes(id, 'weathercocks on the ground', h < -0.0005, (h / DEG).toFixed(1)); }
  { // adverse yaw, and the propeller pulls left
    const c = air(id, { alt: 1000, ias: s.v.app * 1.1 }); let t = 0; fly(c, 1.5, () => { c.controls.roll = 1; c.controls.yaw = 0; if (c.out.ball > 0.02) t += DT; }); check(id, 'adverse yaw: ball out while rolling', t, 0.3, 1.5, 's');
    if (!s.jet) { const g = ground(id); fly(g, 6, () => { g.controls.throttle = 1; }); yes(id, 'prop yaws left at full power', wrap(g.out.hdg) < -0.01, (wrap(g.out.hdg) / DEG).toFixed(1)); } }
  { // crosswind landings
    for (const assist of ['realistic', 'easy']) {
      const r = landing(id, assist, B.xw); yes(id, `${assist}: lands in ${B.xw} kt across`, r.stopped && r.maxAcross < CW.FIELDS.alder.wid / 2 + (s.jet ? 11 : 0), r.c.crashed || `max ${r.maxAcross.toFixed(1)} m, ${r.td ? (-r.td.vs / FPM).toFixed(0) : '?'} fpm`);
    }
    const r = landing(id, 'realistic', B.xw, false); yes(id, 'uncorrected, it leaves the line', !!r.c.crashed || r.maxAcross > 6 || Math.abs(r.c.pos.x) > 6, `${Math.max(r.maxAcross, Math.abs(r.c.pos.x)).toFixed(0)} m`); }
  { // Easy takeoff and landing
    const t = takeoff(id, 'easy'), l = landing(id, 'easy'); yes(id, 'easy: takeoff and landing', t.ok && l.stopped, t.c.crashed || l.c.crashed || ''); }
  { // Easy, full pedal from a standstill at taxi power and more: a tight turn, no tip onto a wing, no nose-over
    let bad = '', turned = 1e9;
    for (const thr of [0.25, 0.35, 0.6, 1]) for (const dir of [-1, 1]) {
      const c = ground(id, { flaps: 0 }, 'easy'); let h = c.out.hdg, total = 0, bank = 0, nose = 0;
      fly(c, thr > 0.5 ? 12 : 30, () => { c.controls.throttle = thr; c.controls.yaw = dir; if (!c.out.onGround) return true; total += wrap(c.out.hdg - h) * dir; h = c.out.hdg; bank = Math.max(bank, Math.abs(c.out.bank)); nose = Math.min(nose, c.out.pitch); });
      if (c.crashed || bank > 8 * DEG || nose < -8 * DEG) bad = `thr ${thr} dir ${dir}: ${c.crashed || ''} bank ${(bank / DEG).toFixed(0)} pitch ${(nose / DEG).toFixed(0)}`;
      if (thr < 0.5) turned = Math.min(turned, total / DEG);
    }
    yes(id, 'easy: full pedal on the ground stays upright', !bad, bad);
    check(id, 'easy: and it does turn (30 s)', turned, s.jet ? 60 : 90, 4000, 'deg'); }
  { // Easy, hands off the pedals: the takeoff run stays straight
    const c = ground(id, {}, 'easy'); let off = 0; fly(c, s.jet ? 25 : 10, () => { c.controls.throttle = 1; if (c.out.onGround) off = Math.max(off, Math.abs(wrap(c.out.hdg))); });
    check(id, 'easy: straight on the takeoff run, no pedals', off / DEG, 0, 3, 'deg'); }
  { // Easy, a keyboard's takeoff: hold back a few seconds, let go, and it climbs away without diving back
    const c = ground(id, {}, 'easy'); let rot = 0, top = 0, dip = 0, t0 = 0;
    fly(c, 90, t => { c.controls.throttle = 1; if (!t0 && c.out.ias > s.liftKt * KT) t0 = t; rot = t0 && t < t0 + 4 ? Math.min(0.5, rot + 2.2 * DT) : Math.max(0, rot - 4.5 * DT); c.controls.pitch = rot; if (t0 && t > t0 + 4) { top = Math.max(top, c.out.agl); dip = Math.max(dip, top - c.out.agl); } });
    yes(id, 'easy: climbs away hands off', !c.crashed && c.out.agl > 60 && dip < 12, `agl ${c.out.agl.toFixed(0)}, dip ${dip.toFixed(0)}`); }
  { // hard landings crash, soft ones do not
    for (const [fpm, want] of [[280, false], [1350, true]]) {
      const c = air(id, { alt: s.cgH + 1.5, ias: s.v.app, climb: -fpm * FPM, flaps: s.ldFlap, gear: 1 }); const th = s.tail ? 6 * DEG : 4 * DEG;
      c.controls.throttle = 0.3;
      let q = c.quat; fly(c, 4, () => { if (!c.out.onGround) { c.vel.y = -fpm * FPM; holdPitch(c, th); } else c.controls.pitch = 0; });
      yes(id, `${fpm} fpm ${want ? 'crashes' : 'is no crash'}`, !!c.crashed === want, c.crashed || 'none'); }
    if (s.jet) { const c = air(id, { alt: 8, ias: s.v.app, climb: -1, flaps: s.ldFlap, gear: 0 }); fly(c, 15, () => { holdPitch(c, 3 * DEG); c.controls.throttle = 0; }); yes(id, 'gear up is a crash', c.crashed === 'gear', c.crashed || 'none'); } }
}

// ---- the airliner on one engine
if (IDS.includes('isobar')) {
  const id = 'isobar', s = CW.AIRCRAFT[id];
  const climbing = (assist, kts) => { const c = air(id, { alt: 1000, ias: kts * KT, climb: 8, gear: 0 }, assist); c.controls.throttle = 1; fly(c, 6, () => { wings(c); }); return c; };
  { const c = climbing('realistic', kt(s.v.y)), h = c.out.hdg; c.failEngine(0); fly(c, 6); check(id, 'engine 1 out, hands off: the nose goes left', -wrap(c.out.hdg - h) / DEG, 3, 180, 'deg'); }
  { const c = climbing('realistic', 160), h = c.out.hdg, mem = {}; c.failEngine(0); let most = 0;
    fly(c, 40, () => { c.controls.throttle = 1; speedByNose(c, 160 * KT, mem); c.controls.yaw = clamp(wrap(h - c.out.hdg) * 8 + c.omega.y * 4, -1, 1); most = Math.max(most, Math.abs(wrap(c.out.hdg - h))); });
    check(id, 'engine out at 160 kt: rudder holds the heading', most / DEG, 0, 8, 'deg'); check(id, 'rudder it takes', c.controls.yaw, 0.05, 0.98, ''); check(id, 'live and dead engine N1 differ', (c.out.n1[1] - c.out.n1[0]) * 100, 50, 100, '%'); }
  { const c = climbing('easy', 180), h = c.out.hdg; c.failEngine(0); let most = 0; fly(c, 30, () => { c.controls.throttle = 1; c.controls.roll = 0; c.controls.yaw = 0; most = Math.max(most, Math.abs(wrap(c.out.hdg - h))); }); check(id, 'easy: one engine, hands off, heading', most / DEG, 0, 5, 'deg'); }
  for (const assist of ['realistic', 'easy']) {
    const c = ground(id, {}, assist), a = CW.Auto(c); a.engage({ nav: 'takeoff', end: END }); let failed = false;
    fly(c, 150, () => { a.step(DT); if (!failed && !c.out.onGround && c.out.agl > 15) { failed = true; c.failEngine(0); } });
    yes(id, `${assist}: autopilot climbs away on one engine`, failed && !c.crashed && c.out.agl > 150, c.crashed || `agl ${c.out.agl.toFixed(0)}`);
    const d = 4 * 1852, l = make(id, sp => Object.assign(placeAir(sp, { alt: (d + CW.FIELDS.alder.aim) * Math.tan(3 * DEG), ias: sp.v.app, climb: -sp.v.app * Math.sin(3 * DEG), flaps: sp.ldFlap, gear: 1 }), { z: d }), assist), b = CW.Auto(l);
    l.failEngine(0); b.engage({ nav: 'land', end: END }); let off = 0;
    fly(l, 300, () => { b.step(DT); if (l.out.onGround) off = Math.max(off, Math.abs(l.pos.x)); return l.controls.parkBrake; });
    yes(id, `${assist}: autopilot lands on one engine`, !l.crashed && l.controls.parkBrake && off < 15, l.crashed || `max ${off.toFixed(1)} m`);
  }
}
// ---- the airliner's autopilot flare in the made air, on Merrin's own ground: calm to a 10 kt tailwind, gusts, and across
if (IDS.includes('isobar')) {
  const real = { ground: (x, z, o) => { o.h = CW.roughHeight(x, z); o.nx = 0; o.ny = 1; o.nz = 0; o.surface = CW.fieldSurface(x, z) || 'grass'; return o; }, wind: CW.Air.wind, obstacle: () => null };
  let worst = 0, where = '', tail = 0;
  for (const assist of ['realistic', 'easy']) for (const [id, back] of [['09', 270], ['27', 90]]) for (const [dir, k, gust] of [[0, 0, 0], [back, 5, 0], [back, 10, 0], [back, 10, 3], [back - 20, 9, 3], [back + 180, 10, 3], [180, 10, 3]]) for (let seed = 1; seed <= 5; seed++) {
    CW.setWeather({ weather: 'scattered', wind: { dir: (dir + 360) % 360, kt: k, gust }, seed });
    const c = CW.Craft('isobar', { assist, seed }); c.reset(CW.place({ craft: 'isobar', field: 'merrin', runway: id, start: 'final' }), real);
    const end = CW.end('merrin', id), a = CW.Auto(c); a.engage({ nav: 'land', end }); events.length = 0; let td = null;
    for (let i = 0; i < 500 / DT && !c.crashed && !td; i++) { a.step(DT); c.step(DT, real); td = events.find(e => e.name === 'touchdown'); }
    const fpm = td && !c.crashed ? -td.vs / FPM : 9999;
    if (fpm > worst) { worst = fpm; where = `${assist} ${id} wind ${dir}/${k}g${gust} seed ${seed}`; }
    if (td) tail = Math.max(tail, -CW.nav.approach(td, end, {}).toThr);
  }
  CW.setWeather({ weather: 'clear', wind: { dir: 0, kt: 0 }, turb: 0 });
  check('isobar', `autopilot touchdown, worst of 280 (${where})`, worst, 0, 350, 'fpm');
  check('isobar', 'autopilot touchdown, furthest past the threshold', tail, 150, 900, 'm');
}
// ---- no energy from nowhere: engine off, still air, random controls
{
  const r = CW.rand(7); let worst = 0;
  for (let n = 0; n < 200; n++) {
    const id = IDS[n % IDS.length], s = CW.AIRCRAFT[id], c = air(id, { alt: 1000 + r() * 3000, ias: s.v.s1 * (1 + r()) }, r() < 0.5 ? 'easy' : 'realistic'); c.failEngine(0); c.failEngine(1);
    const e = () => c.pos.y + (c.vel.x ** 2 + c.vel.y ** 2 + c.vel.z ** 2) / (2 * G); let last = e(), k = 0;
    fly(c, 120, () => { if (k % 60 === 0) { c.controls.pitch = r() * 2 - 1; c.controls.roll = r() * 2 - 1; c.controls.yaw = r() * 2 - 1; c.controls.trim = r() * 2 - 1; c.controls.flaps = (r() * s.flaps.length) | 0; } if (++k % 120 === 0) { const v = e(); worst = Math.max(worst, v - last); last = v; } });
  }
  check('all', 'engine off: most energy gained in 1 s', worst, -100, 0.2, 'm');
}
// ---- nothing ever becomes NaN
{
  const r = CW.rand(11); let bad = '';
  for (let n = 0; n < 300 && !bad; n++) {
    const id = IDS[n % IDS.length], s = CW.AIRCRAFT[id], onG = r() < 0.2, o = { alt: r() < 0.3 ? 3 + r() * 30 : 200 + r() * 9000, ias: r() * s.v.ne * 1.2, flaps: 0 };
    const c = onG ? ground(id, {}) : air(id, o, r() < 0.5 ? 'easy' : 'realistic'); if (r() < 0.3) { c.quat.x = r() - 0.5; c.quat.y = r() - 0.5; c.quat.z = r() - 0.5; c.quat.w = r() - 0.5; const l = Math.hypot(c.quat.x, c.quat.y, c.quat.z, c.quat.w); c.quat.x /= l; c.quat.y /= l; c.quat.z /= l; c.quat.w /= l; }
    if (r() < 0.2) { c.vel.x = c.vel.y = c.vel.z = 0; }
    surface = ['asphalt', 'grass', 'water', 'rock'][(r() * 4) | 0];
    let t = 0, step = 0; const dt = r() < 0.1 ? 1 / 30 : r() < 0.1 ? 1e-5 : DT;
    while (t < 60 && !c.crashed && step < 7200) {
      if (step % 60 === 0) { const k = c.controls, x = () => r() < 0.1 ? (r() - 0.5) * 1e6 : r() * 2 - 1; k.pitch = x(); k.roll = x(); k.yaw = x(); k.throttle = x(); k.trim = x(); k.brake = x(); k.flaps = (r() * 7 - 1) | 0; k.gear = (r() * 2) | 0; k.spoilers = r(); k.reverse = r() < 0.2; wind = { x: (r() - 0.5) * 60, y: (r() - 0.5) * 20, z: (r() - 0.5) * 60 }; }
      c.step(dt, env); t += dt; step++;
      const vals = [c.pos.x, c.pos.y, c.pos.z, c.vel.x, c.vel.y, c.vel.z, c.omega.x, c.omega.y, c.omega.z, c.quat.x, c.quat.w, c.mass, c.fuel, ...Object.values(c.out).filter(v => typeof v === 'number'), ...c.out.legs];
      const q = Math.hypot(c.quat.x, c.quat.y, c.quat.z, c.quat.w), v = Math.hypot(c.vel.x, c.vel.y, c.vel.z);
      if (!vals.every(Number.isFinite) || Math.abs(q - 1) > 1e-6 || v > s.v.ne * 2.6 || Math.abs(c.out.g) > 20) { bad = `run ${n} ${id} step ${step} v ${v} q ${q}`; break; }
    }
    wind = { x: 0, y: 0, z: 0 }; surface = 'asphalt';
  }
  yes('all', '300 fuzz runs stay finite', !bad, bad);
}
// ---- same every time, and the fixed step owns the result
{
  const run = frame => { CW.setWeather({ weather: 'scattered', seed: 5 }); const c = CW.Craft('primer', { assist: 'realistic' }), e = { ground: env.ground, wind: CW.Air.wind, obstacle: env.obstacle }; c.reset(placeAir(c.spec, { alt: 600, ias: 50 }), e);
    let acc = 0, n = 0; for (let t = 0; n < 1200; t += frame) { acc += frame; while (acc >= DT - 1e-12 && n < 1200) { c.controls.roll = Math.sin(n / 200) * 0.3; c.step(DT, e); acc -= DT; n++; } } return [c.pos.x, c.pos.y, c.pos.z, c.out.ias]; };
  const a = run(1 / 30), b = run(1 / 30), c = run(1 / 144); CW.setWeather({ weather: 'clear', wind: { dir: 0, kt: 0 }, turb: 0 });
  yes('all', 'same seed and inputs, same state', a.every((v, i) => v === b[i]));
  yes('all', '30 and 144 fps agree', Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) < 0.5 && Math.abs(a[3] - c[3]) < 0.25);
}
// ---- the made air: gusts and turbulence have no mean worth speaking of
{
  CW.setWeather({ weather: 'storm', wind: { dir: 0, kt: 20 }, seed: 3 }); const o = {}, base = {};
  let x = 0, y = 0, n = 0; for (let t = 0; t < 60; t += 0.1) { CW.Air.wind(0, 300, -9000, t, o); x += o.x; y += o.y; n++; }
  check('all', 'turbulence: 60 s mean sideways', Math.abs(x / n), 0, 0.5, 'm/s'); check('all', 'turbulence: 60 s mean up', Math.abs(y / n), 0, 0.5, 'm/s');
  CW.setWeather({ weather: 'clear', wind: { dir: 0, kt: 0 } });
}

const w = [8, 46, 14, 14, 6, 4];
for (const r of rows) console.log(r.map((v, i) => String(v).padEnd(w[i])).join(' '));
console.log(`\n${rows.length - fails} of ${rows.length} pass${fails ? ', ' + fails + ' FAIL' : ''}`);
process.exit(fails ? 1 : 0);
