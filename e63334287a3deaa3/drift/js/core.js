/*
 * Slide Squad: the core. Cars, tyres, scoring and the maths of the places, with no drawing and no DOM in it, so
 * tests/core-check.js can run it in node. Everything steps at a fixed DT.
 *
 * Axes: metres, y up. Heading h: forward is (sin h, cos h), the car's left is (cos h, -sin h), so h grows turning left.
 * Inside this file steer +1 is left; the game turns the player's right key into -1.
 */
(function (root) {
  'use strict';
  const DT = 1 / 120, G = 9.81, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };

  /* ---------- the cars ----------
   * m kg, L wheelbase, f share of the weight on the front, cg height, kz how hard it is to turn (radius of gyration / L),
   * mu grip front and rear, kw power at the wheels, red redline, lock steering degrees, lag turbo spool seconds (0: none),
   * boost what the turbo adds, brake, drag. price in credits. shape is the carkit body. */
  const CARS = [
    { id: 'sprig', n: 'Sprig', kind: 'coupe', price: 0, m: 1180, L: 2.55, f: 0.53, cg: 0.46, kz: 0.50, muF: 1.24, muR: 1.13, kw: 172, red: 7600, lock: 44, lag: 0.55, boost: 0.22, paint: '#e8572a', cyl: 4, about: 'Light, honest and easy to catch. The one to learn on.' },
    { id: 'biscuit', n: 'Biscuit', kind: 'compact', price: 5000, m: 860, L: 2.24, f: 0.55, cg: 0.52, kz: 0.46, muF: 1.24, muR: 1.10, kw: 118, red: 9000, lock: 46, lag: 0, boost: 0, paint: '#f2c230', cyl: 3, about: 'Tiny and twitchy. Swaps sides in a blink, and spins in one.' },
    { id: 'deckhand', n: 'Deckhand', kind: 'pickup', price: 9000, m: 1420, L: 3.30, f: 0.575, cg: 0.60, kz: 0.50, muF: 1.20, muR: 1.09, kw: 190, red: 5600, lock: 44, lag: 0, boost: 0, paint: '#3f7f8c', cyl: 6, about: 'Nothing over the back wheels. Long, lazy, enormous slides.' },
    { id: 'juniper', n: 'Juniper', kind: 'convertible', price: 14000, m: 1040, L: 2.42, f: 0.50, cg: 0.42, kz: 0.45, muF: 1.27, muR: 1.17, kw: 165, red: 8400, lock: 46, lag: 0, boost: 0, paint: '#2f8f5b', cyl: 4, about: 'Even weight, quick steering, no roof. Dances through tight corners.' },
    { id: 'ledger', n: 'Ledger', kind: 'sedan', price: 20000, m: 1490, L: 2.78, f: 0.52, cg: 0.50, kz: 0.52, muF: 1.24, muR: 1.16, kw: 250, red: 7000, lock: 47, lag: 0.7, boost: 0.34, paint: '#e9ecef', cyl: 6, about: 'Four doors and a big turbo. Calm at any angle, then the boost lands.' },
    { id: 'parcel', n: 'Parcel', kind: 'van', price: 26000, m: 1720, L: 3.06, f: 0.56, cg: 0.80, kz: 0.50, muF: 1.17, muR: 1.02, kw: 235, red: 6200, lock: 48, lag: 0.4, boost: 0.25, paint: '#f0f0ea', cyl: 5, about: 'A delivery van with ideas. Tall, leans like a boat, surprisingly good.' },
    { id: 'bramble', n: 'Bramble', kind: 'classic', price: 34000, m: 1010, L: 2.56, f: 0.51, cg: 0.47, kz: 0.48, muF: 1.18, muR: 1.05, kw: 190, red: 7800, lock: 48, lag: 0, boost: 0, paint: '#7d2434', cyl: 6, about: 'Old, light and on skinny tyres. Slides early and tells you everything.' },
    { id: 'anvil', n: 'Anvil', kind: 'muscle', price: 48000, m: 1690, L: 2.96, f: 0.55, cg: 0.52, kz: 0.51, muF: 1.24, muR: 1.13, kw: 360, red: 6600, lock: 46, lag: 0, boost: 0, paint: '#1f2a44', cyl: 8, about: 'Heavy, with more shove than sense. Steer it with your right foot.' },
    { id: 'nightjar', n: 'Nightjar', kind: 'gt', price: 68000, m: 1390, L: 2.88, f: 0.51, cg: 0.44, kz: 0.50, muF: 1.32, muR: 1.22, kw: 372, red: 8200, lock: 49, lag: 0.5, boost: 0.28, paint: '#5a3fb0', cyl: 6, about: 'A long-nosed grand tourer. Fast, planted, made for big sweepers.' },
    { id: 'quillon', n: 'Quillon', kind: 'super', price: 95000, m: 1280, L: 2.76, f: 0.46, cg: 0.38, kz: 0.50, muF: 1.40, muR: 1.30, kw: 350, red: 9200, lock: 50, lag: 0.25, boost: 0.15, paint: '#12b5a6', cyl: 10, about: 'Engine behind you and very quick to turn. Rewards good hands, punishes the rest.' }
  ];
  const carOf = (id) => CARS.find((c) => c.id === id) || CARS[0];

  /* ---------- parts ---------- five steps (0 stock to 4) each */
  const PARTS = [
    { id: 'eng', n: 'Engine', about: 'More power everywhere', base: 1200 },
    { id: 'tur', n: 'Turbo', about: 'A bigger shove once it spools up', base: 1000 },
    { id: 'tyr', n: 'Tyres', about: 'More grip: tighter, faster slides', base: 900 },
    { id: 'ang', n: 'Steering angle', about: 'More lock: hold bigger angles without spinning', base: 800 },
    { id: 'wgt', n: 'Weight', about: 'Lighter: quicker to swing and to stop', base: 1100 }
  ];
  const partPrice = (car, part, lvl) => { const p = PARTS.find((q) => q.id === part), k = 1 + carOf(car).price / 40000; return Math.round(p.base * k * [1, 2.1, 3.8, 6.2][lvl] / 50) * 50; };
  /* How quick the whole garage is (December 2026: about 15% faster round every place than at first). A corner taken 15%
   * quicker needs about a third more grip, and the engine, brakes and gears to match; `swing` makes the cars that much
   * harder to turn, so a slide still builds, swaps and gets away from you in the same time as before. */
  const QUICK = { grip: 1.30, punch: 1.70, swing: 1.22, gear: 1.13, scrub: 0.20 };
  const TUNE0 = { lock: 1, power: 1, bias: 0 };   // lock 0.6..1 of the kit's angle, power 0.5..1, bias -1 (more rear grip) .. 1 (looser rear)

  function spec(id, up, tune) {
    const c = carOf(id), u = Object.assign({ eng: 0, tur: 0, tyr: 0, ang: 0, wgt: 0 }, up), t = Object.assign({}, TUNE0, tune), lv = (k) => clamp(u[k] | 0, 0, 4);
    const m = c.m * (1 - 0.035 * lv('wgt')), g = 1 + 0.03 * lv('tyr'), bias = clamp(t.bias, -1, 1) * 0.06;
    const s = {
      id: c.id, m, L: c.L, a: c.L * (1 - c.f), b: c.L * c.f, cg: c.cg, Iz: m * Math.pow(c.kz * c.L, 2) * QUICK.swing, rw: 0.33,
      muF: c.muF * QUICK.grip * g * (1 + bias * 0.5), muR: c.muR * QUICK.grip * g * (1 - bias), kw: c.kw * QUICK.punch * (1 + 0.11 * lv('eng')) * clamp(t.power, 0.5, 1) * 1000, red: c.red,
      lock: (c.lock + 3.5 * lv('ang')) * clamp(t.lock, 0.6, 1) * RAD, boost: c.boost + 0.09 * lv('tur'), lag: lv('tur') || c.lag ? Math.max(0.25, c.lag || 0.4) + 0.08 * lv('tur') : 0,
      drag: 0.42, len: 4.3, cyl: c.cyl
    };
    // six gears: first runs out at about 63 km/h, top well past anything a place has room for
    const top = Math.cbrt(s.kw / QUICK.punch / 0.52) * QUICK.gear, g1 = 17.5; s.gears = [0, 1, 2, 3, 4, 5].map((i) => g1 * Math.pow(Math.max(top * 1.05, 46) / g1, i / 5)); // m/s at the redline
    return s;
  }

  /* ---------- the car on the road ---------- */
  function newCar(sp) {
    return { sp, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, r: 0, w: 0, st: 0, stIn: 0, thr: 0, brk: 0, hb: 0, gear: 0, rpm: 900, boost: 0, ax: 0, ay: 0, shift: 0, shiftT: 0, slip: 0, v: 0, vf: 0, spin: 0,
      pitch: 0, roll: 0, vp: 0, vr: 0, idx: 0, off: false, mu: 1, hitV: 0, side: 0, lim: 0, grade: 0, slideF: 0, slideR: 0, rev: false, blow: 0, still: 0 };
  }
  function place(c, x, z, h, env) { Object.assign(c, { x, z, h, vx: 0, vz: 0, r: 0, w: 0, st: 0, stIn: 0, gear: 0, boost: 0, ax: 0, ay: 0, slip: 0, v: 0, vf: 0, spin: 0, pitch: 0, roll: 0, vp: 0, vr: 0, rev: false, hitV: 0, thr: 0, brk: 0 }); if (env) { c.idx = env.nearest(x, z); env.ground(c); } }

  // how hard a tyre pushes back for how far it is slipping: up to its peak at 1, then a gentle fade, so a slide is steady
  const FADE = 0.94;
  const curve = (s) => s < 1 ? s * (1.5 - 0.5 * s * s) : FADE + (1 - FADE) / (1 + (s - 1) * (s - 1) * 0.35);
  const invCurve = (f) => { f = clamp(f, 0, 0.985); let s = f * 0.7; for (let i = 0; i < 4; i++) s -= (s * (1.5 - 0.5 * s * s) - f) / Math.max(0.12, 1.5 - 1.5 * s * s); return clamp(s, 0, 1); };
  const PKX = 0.13, PKY = 0.17, TAP = Math.tan(9.6 * RAD);

  /* inp: { steer -1..1, thr 0..1, brk 0..1, hb 0/1, key: true when the steering comes from keys, help 0..1 } */
  function step(c, inp, env, dt) {
    const s = c.sp, sh = Math.sin(c.h), ch = Math.cos(c.h);
    c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y;
    // ---- inputs eased: keys are on or off, so they move the wheel and pedals at a human speed
    const sr = inp.key === false ? 14 : (Math.sign(inp.steer) !== Math.sign(c.stIn) || !inp.steer ? 8.5 : 5.2);
    c.stIn += clamp(inp.steer - c.stIn, -sr * dt, sr * dt);
    c.thr += clamp(inp.thr - c.thr, -9 * dt, 5.5 * dt); c.hb = inp.hb ? 1 : 0;
    let vf = c.vx * sh + c.vz * ch, vs = c.vx * ch - c.vz * sh; const v = Math.hypot(vf, vs);
    // brake turns into reverse once stopped, and go into brake while rolling back
    let thr = c.thr, brkIn = inp.brk; const back = inp.brk > 0.1 && vf < 0.8 && inp.thr < 0.1;
    c.rev = back || (vf < -0.4 && inp.thr < 0.1); if (c.rev) { thr = inp.brk * 0.6; brkIn = 0; } else if (vf < -0.8 && inp.thr > 0.1) { brkIn = 1; thr = 0; }
    c.brk += clamp(brkIn - c.brk, -10 * dt, 7 * dt);
    const mu = c.mu * env.mu, help = inp.help == null ? 0.8 : inp.help;

    // ---- weight: braking loads the nose, power loads the tail (c.ax lags like springs do)
    const Fz = s.m * G, wt = clamp(c.ax * s.cg / s.L / G, -0.32, 0.32), FzF = Fz * clamp(s.b / s.L - wt, 0.12, 0.88), FzR = Fz - FzF;
    const maxF = s.muF * mu * FzF, maxR = s.muR * mu * FzR;

    // ---- steering. a: how far the nose is turned in from the way the car is going (left +)
    const a = v > 1 ? -Math.atan2(vs, Math.abs(vf) < 0.01 ? 0.01 : vf) : 0, vsF = vs + s.a * c.r, vsR = vs - s.b * c.r;
    const dirF = v > 1.2 ? Math.atan2(vsF, Math.max(Math.abs(vf), 1.5)) : 0;                  // the way the front wheels are being dragged
    const lockV = lerp(s.lock, 0.11 + 0.9 * s.muF * mu * G * s.L / Math.max(v * v, 25), smooth(5, 17, v));        // full key: just past what the front tyres hold
    const dA = Math.abs(a), sg = a > 0 ? 1 : -1, slide = v > 4.5 ? smooth(5.5 * RAD, 14 * RAD, dA) * (vf > 0 || dA < 2 ? 1 : 0) : 0;
    let grip = clamp(c.stIn, -1, 1) * Math.min(lockV, s.lock);
    // in a slide the wheels first follow the road (as a real rack does by itself), then you add to it. `help` is a co-driver
    // that also works out the lock to hold the angle you are asking for; at 0 only the rack's own pull is left
    const into = c.stIn * sg, hold = invCurve(Math.abs(c.FyR || 0) * s.b / s.a / Math.max(1, maxF)) * TAP * sg;
    const wantA = (thr > 0.25 ? lerp(46, into > 0 ? 66 : -28, Math.abs(into)) : lerp(9, into > 0 ? 36 : -20, Math.abs(into))) * RAD, wC = v > 5 ? (c.ayW || 0) / v : c.r; // wC: how fast the car's path is turning
    const aid = hold + clamp((wantA - dA) * sg * 0.62 + (wC - c.r) * 0.21, -0.75, 0.75);
    const raw = c.stIn * 0.42;
    const slideSt = dirF + lerp(raw, aid + c.stIn * 0.05, help * (1 - 0.8 * c.hb));
    const want = clamp(lerp(grip, slideSt, slide), -s.lock, s.lock);
    c.st += clamp(want - c.st, -9.5 * dt, 9.5 * dt);

    // ---- front tyres: sideways push along the turned wheels, plus the brakes' share
    const cs = Math.cos(c.st), ss = Math.sin(c.st), vfw = vf * cs + vsF * ss, vsw = -vf * ss + vsF * cs, V1 = Math.max(Math.abs(vfw), 2.5);
    const syF = -vsw / V1 / PKY; let sxF = 0; const bF = c.brk * 0.62; if (bF > 0 && Math.abs(vfw) > 0.3) sxF = -Math.sign(vfw) * bF * 0.95;
    const sF = Math.hypot(sxF, syF) || 1e-6, fF = maxF * curve(sF) / sF, Fxw = fF * sxF, Fyw = fF * syF, FxF = Fxw * cs - Fyw * ss, FyF = Fxw * ss + Fyw * cs;

    // ---- engine, turbo, gears
    const gv = s.gears, wv = Math.abs(c.w * s.rw), gr = gv[c.gear]; let rn = wv / gr;           // rn: revs, 1 = redline
    if (c.shiftT > 0) c.shiftT -= dt; else if (!c.rev) {
      const vr = Math.max(vf, v * 0.82) / gr;
      if (rn > 0.965 && vr > 0.70 && c.gear < 5) { c.gear++; c.shiftT = 0.16; c.shift = 1; } else if (c.gear > 0 && Math.max(wv, v) / gv[c.gear - 1] < 0.62) { c.gear--; c.shiftT = 0.12; c.shift = -1; }
    }
    rn = wv / gv[c.gear]; c.lim = rn > 1 ? 1 : 0;
    if (s.lag) { const tb = thr > 0.5 && rn > 0.32 ? smooth(0.3, 0.62, rn) : 0, was = c.boost; c.boost += clamp(tb - c.boost, -dt / 0.16, dt / s.lag); if (was > 0.55 && thr < 0.3 && c.thr0 >= 0.3) c.blow = 1; } c.thr0 = thr;
    const tq = 0.58 + 0.62 * smooth(0.06, 0.55, rn) - 0.24 * smooth(0.72, 1.05, rn);   // the shape of the pull through the revs
    const P = s.kw * tq * (s.lag ? 0.86 + (s.boost + 0.14) * c.boost : 1); let T = c.shiftT > 0 ? 0 : P * thr / gv[c.gear] * 1.12 * s.rw;      // wheel torque
    if (rn > 1) T *= -0.25; if (c.rev) T = -thr * s.m * 5.5 * s.rw; if (thr < 0.05) T -= Math.sign(c.w) * Math.min(Math.abs(c.w) * 40, 0.055 * Fz * s.rw * (0.6 + rn));

    // ---- rear tyres: one friction budget shared between driving and holding the car sideways
    let FxR = 0, FyR = 0, sRl = 0; const Iw = 4.2 + 9 / (1 + c.gear), n = 2, h = dt / n;
    for (let k = 0; k < n; k++) {
      const V = Math.max(Math.abs(vf), 3.2), sx = (c.w * s.rw - vf) / V / PKX, sy = -vsR / V / PKY, sm = Math.hypot(sx, sy) || 1e-6, f = maxR * curve(sm) / sm;
      FxR = f * sx; FyR = f * sy; sRl = sm;
      const stiff = f * s.rw / V / PKX; let bt = c.brk * 0.38 * maxR * 1.2 * s.rw + c.hb * maxR * 2.6 * s.rw;
      let dw = h * (T - FxR * s.rw) / (Iw + h * s.rw * stiff); c.w += dw;
      if (bt > 0) { const lim = h * bt / (Iw + h * s.rw * stiff); c.w = Math.abs(c.w) <= lim ? 0 : c.w - Math.sign(c.w) * lim; }
    }
    if (c.hb && v > 5) FxR *= 0.55;                                                    // the handbrake turns the car more than it stops it
    c.FyR = FyR;
    // ---- add it up
    const air = s.drag * v, roll = v > 0.2 ? 0.012 * Fz / v : 0, gx = c.grade * G * s.m;
    const scrub = QUICK.scrub * s.m * slide * Math.abs(Math.sin(a)) * Math.min(1.6, v / 18) * mu;                 // sliding costs speed, so a held drift settles instead of running away
    const Fx = FxF + FxR - (air + roll + scrub) * vf - gx, Fy = FyF + FyR - (air + roll + scrub) * vs;
    const ax = Fx / s.m, ay = Fy / s.m; c.ax += (ax - c.ax) * dt * 9; c.ay += (ay - c.ay) * dt * 10;
    c.ayW = (c.ayW || 0) + ((v > 1 ? (ay * vf - ax * vs) / v : 0) - (c.ayW || 0)) * dt * 12;
    let Mz = FyF * s.a - FyR * s.b;
    Mz -= c.r * s.Iz * (0.7 - 0.45 * c.hb + 0.9 * slide * help * (1 - c.hb));                                      // tyre scrub, and a calmer tail with help on
    // past the steering's reach a spin starts; help leans against it until the angle is really gone
    if (vf > 0 || dA > PI / 2) { const over = dA - Math.max(0.80, s.lock * 1.12); if (over > 0 && dA < 1.75 && c.r * sg > -0.4) Mz -= sg * s.Iz * help * (1 - c.hb) * Math.min(over * 13, 5.5); }
    c.r += Mz / s.Iz * dt;
    c.vx += (sh * ax + ch * ay) * dt; c.vz += (ch * ax - sh * ay) * dt;
    if (v < 1.2 && !inp.thr && !(inp.brk > 0.1 && c.rev)) { const k = Math.exp(-dt * 9); c.vx *= k; c.vz *= k; c.r *= k; }
    if (v < 3) c.r *= Math.exp(-dt * (3 - v) * 3);
    c.x += c.vx * dt; c.z += c.vz * dt; c.h = wrap(c.h + c.r * dt);

    // ---- walls, then the height of the road
    c.hitV = 0; collide(c, env); env.ground(c);
    // ---- what drawing, sound and scoring want to know
    vf = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h); vs = c.vx * Math.cos(c.h) - c.vz * Math.sin(c.h);
    c.v = Math.hypot(vf, vs); c.vf = vf; c.slip = c.v > 1.5 ? -Math.atan2(vs, vf) : 0; c.slideF = clamp(sF - 0.8, 0, 3); c.slideR = clamp(sRl - 0.8, 0, 6) * (c.v > 1 || wv > 2 ? 1 : 0);
    c.spin = wv - Math.abs(vf);
    c.rpm = clamp(lerp(c.rpm, clamp(Math.max(rn, thr > 0.1 && c.shiftT <= 0 ? 0.3 : 0.12), 0.12, 1.03) * s.red, Math.min(1, dt * 22)), 800, s.red * 1.04);
    // the body rocks on its springs
    const ks = 95, kd = 11, tp = clamp(-c.ax * 0.0062 * (s.cg / 0.48), -0.075, 0.075), tr = clamp(c.ay * 0.0085 * (s.cg / 0.48), -0.15, 0.15);
    c.vp += ((tp - c.pitch) * ks - c.vp * kd) * dt; c.pitch += c.vp * dt; c.vr += ((tr - c.roll) * ks - c.vr * kd) * dt; c.roll += c.vr * dt;
  }

  // Two circles a car, nose and tail. A wall takes the speed going into it, scrubs a little along it, and turns the car.
  const HIT = { d: 0, nx: 0, nz: 0 }, CR = 0.94;
  function collide(c, env) {
    for (let k = 0; k < 2; k++) {
      const off = k ? -1.15 : 1.2, sh = Math.sin(c.h), ch = Math.cos(c.h), px = c.x + sh * off, pz = c.z + ch * off;
      if (!env.hit(px, pz, CR, HIT, c.idx)) continue;
      const { d, nx, nz } = HIT; c.x += nx * d; c.z += nz * d;
      const ox = sh * off - nx * CR, oz = ch * off - nz * CR;                         // from the middle to the point that touches
      const vx = c.vx + c.r * oz, vz = c.vz - c.r * ox, vn = vx * nx + vz * nz; if (vn >= 0) continue;
      const arm = oz * nx - ox * nz, s = c.sp, J = -(1.18) * vn / (1 / s.m + arm * arm / s.Iz * 0.5), tx = -nz, tz = nx, vt = vx * tx + vz * tz, Jt = -Math.sign(vt) * Math.min(Math.abs(vt) * s.m * 0.25, J * 0.12);
      c.vx += (nx * J + tx * Jt) / s.m; c.vz += (nz * J + tz * Jt) / s.m; c.r = clamp(c.r + arm * J / s.Iz * 0.5, -2.6, 2.6);
      if (-vn > c.hitV) { c.hitV = -vn; c.hitX = px - nx * CR; c.hitZ = pz - nz * CR; }
    }
  }

  /* ---------- scoring ---------- */
  const SC = { on: 10 * RAD, keep: 7 * RAD, spin: 112 * RAD, vmin: 6.8, grace: 1.7, max: 8, crash: 4.8, tap: 1.4, v0: 21.5 };
  function newScore() { return { total: 0, chain: 0, mult: 1, t: 0, on: false, ang: 0, dir: 0, held: 0, len: 0, links: 0, clips: 0, best: 0, longest: 0, clipN: 0, lost: 0, banks: 0, rate: 0, wall: 0, tan: 0, ev: [], cd: {}, hist: 0, T: 0 }; }
  /* o: { env, near: metres to the closest other car that is sliding too (or null) } events: link, clip, wall, tandem, bank, lose, tap */
  function score(S, c, dt, o) {
    S.T += dt; const env = o.env, a = Math.abs(c.slip), v = c.v, ev = (k, n, x) => { S.ev.push({ k, n, x }); };
    const good = v > SC.vmin * (env.mu < 0.6 ? 0.8 : 1) && a > (S.on ? SC.keep : SC.on) && a < SC.spin && !c.off && !c.rev;
    S.ang = a;
    if (S.chain > 0 || S.t > 0) {
      if (c.hitV > SC.crash) { lose(S, 'crash'); S.on = false; return; }
      if (c.hitV > SC.tap && S.T - (S.tapT || -9) > 0.8) { S.tapT = S.T; if (S.mult > 1) { S.mult = Math.max(1, S.mult - 1); ev('tap', 0); } }
      if (a > SC.spin && v > 2.5) { S.spinT = (S.spinT || 0) + dt; if (S.spinT > 0.12) { lose(S, 'spin'); S.on = false; return; } } else S.spinT = 0;
    }
    if (good) {
      const d = c.slip > 0 ? 1 : -1; if (!S.on) { S.on = true; if (S.t <= 0) { S.dir = 0; S.len = 0; S.links = 0; S.t0 = S.T; } }
      if (d !== S.dir && a > 14 * RAD) { if (S.dir && S.held > 0.35) { S.links++; S.mult = Math.min(SC.max, S.mult + 0.5); ev('link', S.links); } S.dir = d; S.held = 0; }
      S.held += dt; S.len += dt; S.t = SC.grace;
      const deg = a / RAD, fa = Math.pow(clamp((deg - 6) / 44, 0, 1), 0.85) * 1.55, fv = clamp(v / SC.v0, 0.3, 2.1);
      S.rate = 100 * fa * fv * (env.pts || 1); let k = 1;
      // close to a wall with the tail out
      const sh = Math.sin(c.h), ch = Math.cos(c.h); S.wall = 0;
      if (deg > 14 && env.hit(c.x - sh * 1.9, c.z - ch * 1.9, 2.3, HIT, c.idx)) { S.wall = 1; k += 0.6; S.mult = Math.min(SC.max, S.mult + 0.22 * dt); S.wallT = (S.wallT || 0) + dt; if (S.wallT > 0.45 && S.T - (S.wallAt || -9) > 3) { S.wallAt = S.T; const n = Math.round(150 * fv); S.chain += n; ev('wall', n); } } else S.wallT = 0;
      if (o.near != null && o.near < 11) { S.tan = 1; k += 1.1 * (1 - o.near / 15); S.mult = Math.min(SC.max, S.mult + 0.16 * dt); S.tanT = (S.tanT || 0) + dt; if (S.tanT > 0.8 && S.T - (S.tanAt || -9) > 4) { S.tanAt = S.T; S.chain += 200; ev('tandem', 200); } } else { S.tan = 0; S.tanT = 0; }
      S.chain += S.rate * k * dt; S.mult = Math.min(SC.max, S.mult + 0.10 * dt * Math.min(1.4, fa));
      for (const q of env.clips) { // the nose past a marker
        const dx = c.x + sh * 1.7 - q.x, dz = c.z + ch * 1.7 - q.z, d2 = dx * dx + dz * dz; if (d2 > 20) { if (q.i in S.cd && S.cd[q.i].d < 9) { const e = S.cd[q.i]; if (!e.done) { e.done = 1; e.t = S.T; const n = Math.round((100 + 300 * smooth(3.3, 1.1, e.d)) / 10) * 10; S.chain += n; S.clips++; S.clipN++; S.mult = Math.min(SC.max, S.mult + 0.5); ev('clip', n, q); } } continue; }
        const e = S.cd[q.i]; if (e && e.done) { if (S.T - e.t > 9) delete S.cd[q.i]; continue; } const dd = Math.sqrt(d2); if (dd < 3.4 && (!e || dd < e.d)) S.cd[q.i] = { d: dd };
      }
    } else { S.on = false; S.rate = 0; S.wall = 0; S.tan = 0; if (S.t > 0) { S.t -= dt * (v < 3.5 ? 2.5 : 1); if (S.t <= 0) bank(S); } }
  }
  function bank(S) { const p = Math.round(S.chain * S.mult); S.t = 0; if (p >= 50) { S.total += p; S.best = Math.max(S.best, p); S.banks++; S.longest = Math.max(S.longest, S.len); S.ev.push({ k: 'bank', n: p, links: S.links, len: S.len }); } S.chain = 0; S.mult = 1; S.on = false; S.dir = 0; return p; }
  function lose(S, why) { const p = Math.round(S.chain * S.mult); if (p >= 50) { S.lost += p; S.ev.push({ k: 'lose', n: p, why }); } S.chain = 0; S.mult = 1; S.t = 0; S.dir = 0; S.held = 0; S.spinT = 0; }

  /* ---------- places ----------
   * def.pts [[x, z, y?, half-width?], ...] a closed loop, smoothed (Catmull-Rom) and sampled every 2 m. A `road` place is
   * walled either side of the loop; an `open` one is a yard with bounds and solid things in it, and the loop is only the
   * suggested line (for markers, bots and the map). solids: { x, z, w, d, a } boxes or { x, z, r } round. */
  function buildEnv(def) {
    const P = def.pts, n0 = P.length, raw = [], hw0 = def.hw || 7;
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n0; i++) { const q = [-1, 0, 1, 2].map((k) => P[(i + k + n0) % n0]); for (let t = 0; t < 40; t++) raw.push([0, 1, 2, 3].map((j) => cr(...q.map((p) => p[j] == null ? (j === 3 ? hw0 : 0) : p[j]), t / 40))); }
    let L = 0; const cum = [0]; for (let i = 0; i < raw.length; i++) { const b = raw[(i + 1) % raw.length]; L += Math.hypot(b[0] - raw[i][0], b[1] - raw[i][1]); cum.push(L); }
    const N = Math.round(L / 2), ds = L / N, E = { def, id: def.id, n: N, ds, len: L, open: !!def.open, mu: def.mu || 1, pts: def.pts2 || 1, X: new Float64Array(N), Z: new Float64Array(N), Y: new Float64Array(N), W: new Float64Array(N), TX: new Float64Array(N), TZ: new Float64Array(N), K: new Float64Array(N), solids: [], clips: [] };
    for (let i = 0, j = 0; i < N; i++) { const d = i * ds; while (cum[j + 1] < d) j++; const u = (d - cum[j]) / (cum[j + 1] - cum[j]), a = raw[j], b = raw[(j + 1) % raw.length]; E.X[i] = lerp(a[0], b[0], u); E.Z[i] = lerp(a[1], b[1], u); E.Y[i] = lerp(a[2], b[2], u); E.W[i] = lerp(a[3], b[3], u); }
    const sm = (A, k) => { for (; k > 0; k--) { const B = A.slice(); for (let i = 0; i < N; i++) A[i] = (B[(i + N - 1) % N] + 2 * B[i] + B[(i + 1) % N]) / 4; } }; sm(E.Y, 30); sm(E.W, 8);
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, x = E.X[b] - E.X[a], z = E.Z[b] - E.Z[a], l = Math.hypot(x, z); E.TX[i] = x / l; E.TZ[i] = z / l; }
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; E.K[i] = wrap(Math.atan2(E.TX[b], E.TZ[b]) - Math.atan2(E.TX[a], E.TZ[a])) / (2 * ds); } sm(E.K, 6);  // + bends left
    const verge = def.verge == null ? 5 : def.verge;
    // a road's walls: verge beyond the edge, pulled in where another piece of the loop runs close, and never past the middle of a bend
    E.VL = new Float64Array(N); E.VR = new Float64Array(N);
    for (let i = 0; i < N; i++) for (const sg of [1, -1]) {
      let w = E.W[i] + verge; const k = E.K[i] * sg; if (k > 0.004) w = Math.min(w, Math.max(E.W[i] + 0.6, 0.8 / k));
      if (!E.open) for (let j = 0; j < N; j++) { const dd = Math.abs(i - j), ap = Math.min(dd, N - dd) * ds; if (ap < 46) continue; const dx = E.X[j] - E.X[i], dz = E.Z[j] - E.Z[i], d = Math.hypot(dx, dz); if (d < 46 && (dx * E.TZ[i] - dz * E.TX[i]) * sg > 0) w = Math.min(w, Math.max(E.W[i] + 0.5, d / 2 - 0.8)); }
      (sg > 0 ? E.VL : E.VR)[i] = w;
    }
    sm(E.VL, 6); sm(E.VR, 6);
    // a race circuit laid out in a yard: the barriers stand in front of whatever is there already, never inside it
    if (def.fence) for (const [V, sg] of [[E.VL, 1], [E.VR, -1]]) {
      const F = def.fence, inside = (x, z) => { if (F.rim) { if (Math.hypot(x, z) > F.rim(Math.atan2(x, z))) return true; } else if (x < F.box[0] || x > F.box[1] || z < F.box[2] || z > F.box[3]) return true; for (const q of F.solids) { const dx = x - q.x, dz = z - q.z; if (q.r) { if (dx * dx + dz * dz < q.r * q.r) return true; } else { const c = Math.cos(q.a || 0), n = Math.sin(q.a || 0); if (Math.abs(dx * c - dz * n) < q.w / 2 && Math.abs(dx * n + dz * c) < q.d / 2) return true; } } return false; };
      const M = new Float64Array(N); for (let i = 0; i < N; i++) { let w = 0; while (w < V[i] && !inside(E.X[i] + E.TZ[i] * sg * w, E.Z[i] - E.TX[i] * sg * w)) w += 0.25; M[i] = w < V[i] ? w - 0.7 : V[i]; }
      for (let i = 0; i < N; i++) { let w = V[i]; for (let q = -4; q <= 4; q++) w = Math.min(w, M[(i + q + N) % N] + Math.max(0, Math.abs(q) - 2) * 0.35); V[i] = w; } sm(V, 2); for (let i = 0; i < N; i++) V[i] = Math.min(V[i], M[i]);
    }
    E.nearest = (x, z) => { let b = 0, bd = 1e18; for (let i = 0; i < N; i++) { const dx = x - E.X[i], dz = z - E.Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } } return b; };
    E.track = (x, z, i) => { for (let g = 0; g < 40; g++) { const f = (x - E.X[i]) * E.TX[i] + (z - E.Z[i]) * E.TZ[i]; if (f > ds * 0.6) i = (i + 1) % N; else if (f < -ds * 0.6) i = (i + N - 1) % N; else break; } return i; };
    E.lat = (x, z, i) => (x - E.X[i]) * E.TZ[i] - (z - E.Z[i]) * E.TX[i];               // metres left of the middle
    E.at = (s, lat, o) => { s = ((s % L) + L) % L; const f = s / ds, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f), tx = lerp(E.TX[i], E.TX[j], u), tz = lerp(E.TZ[i], E.TZ[j], u); o = o || {}; o.x = lerp(E.X[i], E.X[j], u) + tz * (lat || 0); o.z = lerp(E.Z[i], E.Z[j], u) - tx * (lat || 0); o.y = lerp(E.Y[i], E.Y[j], u); o.h = Math.atan2(tx, tz); o.k = lerp(E.K[i], E.K[j], u); o.w = lerp(E.W[i], E.W[j], u); o.i = i; return o; };
    // height, slope and what the tyres are on
    E.ground = (c) => {
      if (E.open) { c.idx = E.track(c.x, c.z, c.idx); const dx = c.x - E.X[c.idx], dz = c.z - E.Z[c.idx]; if (dx * dx + dz * dz > 600) c.idx = E.nearest(c.x, c.z); c.y = 0; c.grade = 0; c.off = false; c.mu = 1; return; }
      const i = c.idx = E.track(c.x, c.z, c.idx), j = (i + 1) % N, k = (i + N - 1) % N, f = ((c.x - E.X[i]) * E.TX[i] + (c.z - E.Z[i]) * E.TZ[i]) / ds;
      c.y = f >= 0 ? lerp(E.Y[i], E.Y[j], Math.min(f, 1)) : lerp(E.Y[i], E.Y[k], Math.min(-f, 1));
      const g = (E.Y[j] - E.Y[k]) / (2 * ds); c.grade = g * (Math.sin(c.h) * E.TX[i] + Math.cos(c.h) * E.TZ[i]); c.hill = g;
      const l = E.lat(c.x, c.z, i); c.off = !def.fence && Math.abs(l) > E.W[i] + 0.9; c.mu = c.off ? (def.offMu || 0.62) : 1;
    };
    // solid things, in 12 m squares
    const grid = new Map(), CELL = 12, key = (a, b) => (a + 500) * 1000 + b + 500;
    E.add = (q) => { if (q.w) { q.c = Math.cos(q.a || 0); q.s = Math.sin(q.a || 0); } const R = q.r || Math.hypot(q.w, q.d) / 2; E.solids.push(q); for (let a = Math.floor((q.x - R - 3) / CELL); a <= Math.floor((q.x + R + 3) / CELL); a++) for (let b = Math.floor((q.z - R - 3) / CELL); b <= Math.floor((q.z + R + 3) / CELL); b++) { const k = key(a, b); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(q); } };
    for (const q of def.solids || []) E.add(q);
    // the deepest thing a circle is inside of; out gets how far and which way is out
    E.hit = (x, z, r, out, idx) => {
      let best = 0; const put = (d, nx, nz) => { if (d > best) { best = d; out.d = d; out.nx = nx; out.nz = nz; } };
      if (E.open) {
        if (def.rim) { const d = Math.hypot(x, z), a = Math.atan2(x, z), R = def.rim(a); if (d + r > R) put(d + r - R, -x / d, -z / d); }
        else { const B = def.box; if (x + r > B[1]) put(x + r - B[1], -1, 0); if (B[0] > x - r) put(B[0] - x + r, 1, 0); if (z + r > B[3]) put(z + r - B[3], 0, -1); if (B[2] > z - r) put(B[2] - z + r, 0, 1); }
      } else { const i = E.track(x, z, idx == null ? E.nearest(x, z) : idx), f = clamp(((x - E.X[i]) * E.TX[i] + (z - E.Z[i]) * E.TZ[i]) / ds, -1, 1), j = f > 0 ? (i + 1) % N : (i + N - 1) % N, u = Math.abs(f), l = E.lat(x, z, i), wl = lerp(E.VL[i], E.VL[j], u), wr = lerp(E.VR[i], E.VR[j], u); let tx = lerp(E.TX[i], E.TX[j], u), tz = lerp(E.TZ[i], E.TZ[j], u); if (l + r > wl) put(l + r - wl, -tz, tx); else if (-l + r > wr) put(-l + r - wr, tz, -tx); }
      const list = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (list) for (const q of list) {
        const dx = x - q.x, dz = z - q.z;
        if (q.r) { const d = Math.hypot(dx, dz) || 1e-4, p = q.r + r - d; if (p > 0) put(p, dx / d, dz / d); continue; }
        const lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c, hx = q.w / 2, hz = q.d / 2, qx = clamp(lx, -hx, hx), qz = clamp(lz, -hz, hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), p;
        if (d > 1e-6) { p = r - d; if (p <= 0) continue; ex /= d; ez /= d; } else { const px = hx - Math.abs(lx), pz = hz - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; p = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; p = pz + r; } }
        put(p, ex * q.c + ez * q.s, -ex * q.s + ez * q.c);
      }
      return best > 0;
    };
    // markers on the inside of each bend
    if (def.clips !== false) { const kMin = def.clipK || 0.012, gap = 26; let last = -1e9, first = null; for (let i = 0; i < N; i++) { const k = Math.abs(E.K[i]); if (k < kMin) continue; let top = true; for (let q = -9; q <= 9; q++) if (Math.abs(E.K[(i + q + N) % N]) > k + 1e-9 || (q < 0 && Math.abs(E.K[(i + q + N) % N]) === k)) { top = false; break; } if (!top || (i * ds - last < gap) || (first != null && L - i * ds + first < gap)) continue; last = i * ds; if (first == null) first = last; const sg = Math.sign(E.K[i]), w = E.W[i] - 0.5, o = E.at(i * ds, sg * w); E.clips.push({ i: E.clips.length, x: o.x, z: o.z, y: o.y, s: i * ds, h: o.h, sg }); } }
    E.start = (k) => { const o = E.at((def.start || 0) - (k || 0) * 7.5, ((k || 0) % 2 ? -1 : 1) * (k ? 2.2 : 0)); return o; };
    return E;
  }

  /* ---------- a driver that only has keys ---------- used by the tests to drive every car on every place, and by the
   * game's demo view. It looks ahead on the loop, throws the car in with the handbrake and holds it with on/off keys. */
  function autopilot(c, env, st, o) {
    o = Object.assign({ pace: 1, ang: 1 }, o); const v = c.v, ds = env.ds, N = env.n, i = c.idx, inp = { steer: 0, thr: 1, brk: 0, hb: 0, key: true, help: o.help == null ? 0.8 : o.help };
    const look = clamp(6 + v * 0.62, 8, 26), q = env.at((i * ds + look), 0), course = v > 2 ? Math.atan2(c.vx, c.vz) : c.h, to = Math.atan2(q.x - c.x, q.z - c.z), e = wrap(to - course);
    // the slowest corner within braking distance sets the speed
    let vt = 60; for (let d = 0; d < 90; d += 4) { const k = Math.abs(env.K[(i + Math.round(d / ds)) % N]), vc = Math.sqrt(10.6 * env.mu * o.pace / Math.max(k, 0.004)); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 5.5 * env.mu * d)); }
    const kA = env.K[(i + Math.round((v * 0.66 + 3) / ds)) % N], sl = c.slip, sliding = Math.abs(sl) > 11 * RAD;
    st.t = (st.t || 0) + DT; if (st.hb > 0) st.hb -= DT;
    if (sliding) { const d = sl > 0 ? 1 : -1, w = e * d; inp.steer = w > 0.10 ? d : w < -0.06 ? -d : 0; if (Math.abs(sl) > 48 * RAD && w < 0.3) inp.steer = 0; if (v > vt * 1.12) inp.thr = 0; }
    else { inp.steer = e > 0.05 ? 1 : e < -0.05 ? -1 : 0; if (v > vt * 1.06) { inp.thr = 0; inp.brk = v > vt * 1.2 ? 1 : 0; } if (Math.abs(kA) > 0.011 && v > 8 && !(st.hb > -0.6)) { st.hb = 0.27; st.d = Math.sign(kA); } }
    if (st.hb > 0) { inp.hb = 1; inp.steer = st.d; } else if (st.hb == null) st.hb = -1; if (st.hb <= 0) st.hb = Math.max(st.hb - DT, -2);
    if (v < 1.5) { st.stuck = (st.stuck || 0) + DT; } else st.stuck = 0; if (st.stuck > 1.6) { st.stuck = 0; const s = env.at(i * ds, 0); place(c, s.x, s.z, s.h, env); st.resets = (st.resets || 0) + 1; }
    return inp;
  }

  /* ---------- bots ----------
   * A bot's whole three minutes is worked out before the start from the battle's number, so every player's computer has the
   * same bots without sending anything. It runs round the loop at the speed the corners allow, tail out as far as the bend
   * and its nerve say, and its points come from the same scoring as yours; now and then it loses it. Make them in order with makeBots: each one
   * hangs back from the ones before it, or goes round, so two never sit in the same spot. */
  const BOTN = ['Mags', 'Otto', 'Pim', 'Reza', 'Tully', 'Jonah', 'Wren', 'Suki', 'Dov', 'Ines', 'Kofi', 'Lark', 'Benno', 'Yara', 'Huck', 'Mika'];
  function makeBot(env, seed, k, secs, prev) { // prev: the bots made before this one, which it keeps clear of
    const r = rand(hash(seed + ':' + k)), skill = 0.35 + 0.65 * r(), N = env.n, ds = env.ds, V = new Float64Array(N), aL = lerp(8.1, 11.7, skill) * Math.pow(env.mu, 0.8), vmax = lerp(23, 31, skill) * Math.pow(env.mu, 0.3);
    for (let i = 0; i < N; i++) V[i] = Math.min(vmax, Math.sqrt(aL / Math.max(0.004, Math.abs(env.K[i]))));
    for (let p = 0; p < 2; p++) { for (let i = N * 2 - 1; i >= 0; i--) { const a = i % N, b = (i + 1) % N; V[a] = Math.min(V[a], Math.sqrt(V[b] * V[b] + 2 * 7.1 * env.mu * ds)); } for (let i = 0; i < N * 2; i++) { const a = i % N, b = (i + 1) % N; V[b] = Math.min(V[b], Math.sqrt(V[a] * V[a] + 2 * 5.4 * env.mu * ds)); } }
    const F = 10, M = Math.ceil(secs * F) + 1, D = { s: new Float32Array(M), l: new Float32Array(M), a: new Float32Array(M), v: new Float32Array(M), p: new Uint32Array(M), c: new Float32Array(M), m: new Float32Array(M) };
    const S = newScore(), car = newCar(spec('sprig')), O = {}; let s = env.start(k + 1).i * ds, v = 0, ang = 0, va = 0, wob = r() * 9, slipT = 14 + r() * 40, lat = (k % 2 ? -1 : 1) * 2.2, fail = 0, cash = 5; const lane = (r() - 0.5) * 2.4, quiet = { hit: () => false, clips: env.clips, mu: env.mu, pts: env.pts };
    for (let j = 0; j < M; j++) {
      const t = j / F; let cap = 99, away = null, best = 99;
      for (const b of prev || []) { // gap: how far in front of us it is
        const P = b.D, pl = P.l[j]; let gap = (P.s[j] - s) % env.len; if (gap > env.len / 2) gap -= env.len; if (gap < -env.len / 2) gap += env.len;
        if (gap > 6.5 && gap < 34 && P.v[j] > 6) cap = Math.min(cap, Math.max(3, P.v[j] + (gap - 19) * 0.45)); else if (gap > -6.5 && gap <= 6.5 && t > 1) cap = Math.min(cap, Math.max(2.5, P.v[j] - 3.5));
        const lim = P.v[j] > 6 ? 9 : 24; if (gap > -9 && gap < lim && Math.abs(gap) < best) { best = Math.abs(gap); const w = env.W[Math.floor(s / ds) % N] - 1.6, side = lat >= pl ? 1 : -1; away = pl + side * 3.4; if (Math.abs(away) > w) away = pl - side * 3.4; }
      }
      for (let q = 0; q < 10; q++) {
        const dt = 0.01, i = Math.floor(s / ds) % N, vt = Math.min(cap, V[i] * (fail > 0 ? 0.25 : 1)); v += clamp(vt - v, -9 * dt, 7 * env.mu * dt * lerp(0.8, 1.15, skill)); s = (s + v * dt) % env.len;
        const kk = env.K[(i + Math.round(v * 0.45 / ds)) % N], need = clamp(kk * v * v / (aL + 0.01), -1, 1), tgt = fail > 0 ? 2.3 * Math.sign(ang || 1) * (fail > 0.9 ? 1 : 0.1) : Math.abs(need) < 0.13 ? ang * 0.35 : Math.sign(need) * lerp(0.32, 0.86, skill) * Math.pow(Math.abs(need), 0.45) * (1 + 0.10 * Math.sin(t * 1.7 + wob));
        va += ((tgt - ang) * 26 - va * 8.4) * dt; ang += va * dt; const wantL = clamp(-Math.sign(kk) * Math.min(1, Math.abs(kk) * 45) * (env.W[i] - 3) * -0.55 + lane, -env.W[i] + 2.2, env.W[i] - 2.2); lat += away == null ? clamp(wantL - lat, -2.2 * dt, 2.2 * dt) : clamp(clamp(away, -env.W[i] + 1.5, env.W[i] - 1.5) - lat, -4.5 * dt, 4.5 * dt);
        if (fail > 0) fail -= dt; slipT -= dt; if (slipT <= 0 && Math.abs(ang) > 0.4) { slipT = lerp(18, 60, skill) * (0.6 + r()); fail = 1.5; }
        if (q === 9) { env.at(s, lat, O); car.x = O.x; car.z = O.z; car.h = O.h + ang; car.v = v; car.slip = ang; car.off = false; car.hitV = 0; for (let z = 0; z < 5; z++) score(S, car, 0.02, { env: quiet, near: null }); S.ev.length = 0; if (S.len > cash && S.chain > 0) { bank(S); cash = lerp(2.5, 7.5, skill) * (0.6 + 0.8 * r()); S.len = 0; } }
      }
      D.s[j] = s; D.l[j] = lat; D.a[j] = ang; D.v[j] = v; D.p[j] = S.total; D.c[j] = S.chain; D.m[j] = S.mult;
    }
    bank(S); D.p[M - 1] = D.p[M - 2] = S.total;
    const list = CARS.slice(0, 9), cr = list[Math.floor(r() * list.length)], cols = ['#e8572a', '#f2c230', '#2f8f5b', '#2b6fd6', '#e9ecef', '#7d2434', '#5a3fb0', '#12b5a6', '#ef6aa0', '#23262d'];
    const off = hash('n' + seed) % BOTN.length, bot = { bot: true, k, n: BOTN[(off + k) % BOTN.length], car: cr.id, paint: cols[Math.floor(r() * cols.length)], wheel: Math.floor(r() * 5), smoke: ['#f4f4f4', '#f4f4f4', '#f4f4f4', '#ffb18a', '#a9d8ff', '#ffc4de'][Math.floor(r() * 6)], D, skill };
    bot.at = (t, o) => { const f = clamp(t * F, 0, M - 1.001), i = Math.floor(f), u = f - i; let sa = D.s[i], sb = D.s[i + 1]; if (sb < sa - env.len / 2) sb += env.len; env.at(lerp(sa, sb, u), lerp(D.l[i], D.l[i + 1], u), o); o.slip = lerp(D.a[i], D.a[i + 1], u); o.course = o.h; o.h = wrap(o.h + o.slip); o.v = lerp(D.v[i], D.v[i + 1], u); o.pts = D.p[i]; o.chain = D.c[i]; o.mult = D.m[i]; return o; };
    return bot;
  }
  function makeBots(env, seed, n, secs) { const L = []; for (let k = 0; k < n; k++) L.push(makeBot(env, seed, k, secs, L.slice())); return L; }

  root.DR = { DT, G, RAD, clamp, lerp, smooth, wrap, rand, hash, CARS, carOf, PARTS, partPrice, TUNE0, spec, newCar, place, step, collide, SC, newScore, score, bank, lose, buildEnv, autopilot, makeBot, makeBots, NAMES: BOTN, PLACES: [] };
  if (typeof module !== 'undefined') module.exports = root.DR;
})(typeof window !== 'undefined' ? window : globalThis);
