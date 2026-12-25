/*
 * Full Paddock: the driving. Tyres, weight, engines, gears, wings, the help systems, computer drivers and races, with no
 * drawing and no DOM in it, so tests/core-check.js can drive every car on every circuit in node. Load after cars.js and
 * tracks.js.
 *
 * Axes: metres, y up. Heading h: forward is (sin h, cos h), the car's left is (cos h, -sin h), so h grows turning left.
 * Inside this file steering +1 is left; the game turns the player's right key into -1.
 *
 * How a car works. Four wheels, in the order front left, front right, rear left, rear right. Every step each one gets its
 * share of the weight (moved about by braking, accelerating and cornering, pressed down by wings), looks up the surface
 * it stands on, and makes one force out of how much it spins faster than the road (slip) and how far it points away
 * from where it is going (slip angle). The two share one grip: a tyre that is busy braking has less left for turning.
 */
(function (root) {
  'use strict';
  const FP = root.FP || (typeof require !== 'undefined' ? require('./tracks.js') : {});
  const DT = 1 / 120, SUB = 2, G = 9.81, PI = Math.PI, TAU = PI * 2, RHO = 1.2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };

  /* ---------- tuning ----------
   * What the garage can change. Each field has a safe value, whatever a save or another player sends. */
  const TUNE = {
    tyre: { n: 'Tyres', max: 3 }, power: { n: 'Engine', max: 3 }, weight: { n: 'Weight', max: 3 }, susp: { n: 'Suspension', max: 2 }, brake: { n: 'Brakes', max: 2 }, aero: { n: 'Wings', max: 2 }
  };
  const cleanTune = (t) => { t = t || {}; const o = {}; for (const k in TUNE) o[k] = clamp(Math.floor(+t[k] || 0), 0, TUNE[k].max); for (const k of ['bal', 'gear', 'wing', 'bias']) { const v = +t[k]; o[k] = isFinite(v) ? clamp(v, -1, 1) : 0; } return o; };
  /* The numbers of one car with its parts on, as it drives here: quicker than the real one by QUICK in cars.js. This is the only place that happens.
   * real: leave that out and give the car as it is on paper, which is what ratings are worked out from. */
  const VMAX = 122; // m/s, the longest any car is geared for: the last bit of the rev counter takes it to 124, and online play carries at most 130
  function spec(id, tune, real) {
    const c = FP.carOf(id), t = cleanTune(tune), race = !!c.race, P = (race ? [1, 1.03, 1.06, 1.09] : [1, 1.08, 1.17, 1.28])[t.power], tg = Math.min(5, c.tyre + t.tyre * (race ? 1 : 1)), ty = FP.TYRES[tg];
    const s = { id: c.id, c, t, m: c.m * (race ? [1, 0.985, 0.97, 0.955] : [1, 0.95, 0.90, 0.85])[t.weight], f: c.f, wb: c.wb, tk: c.tk, cg: c.cg * [1, 0.95, 0.90][t.susp], r: c.r, tyre: tg, mu: ty.mu, C: ty.C, sa: Math.tan(ty.peak * PI / 180), sx: 0.075 + ty.peak * 0.006, pull: c.pull || 1,
      nm: c.nm * P, P: c.hp * 745.7 * P, rp: c.rp, rt: c.rt, red: c.red, ev: !!c.snd.ev, lag: c.lag || 0, bst: c.lag ? c.bst : 0, shift: c.shift, n: c.gears, lsd: c.lsd, lock: c.lock * PI / 180,
      cd: 0.5 * RHO * c.cd, br: c.br * [1, 1.08, 1.15][t.brake] * G, bias: clamp((c.f + 0.13) + t.bias * 0.06, 0.45, 0.82), rs: clamp(c.rs + t.bal * 0.08, 0.35, 0.8), ls: 0.10 };
    const add = race ? 0 : [0, 0.22, 0.45][t.aero], w = 1 + t.wing * 0.3 + (race ? t.aero * 0.08 : 0); s.dF = 0.5 * RHO * (c.dn[0] + add * 0.75) * w; s.dR = 0.5 * RHO * (c.dn[1] + add) * w; s.cd += 0.5 * RHO * (add * 0.10 + (c.dn[0] + c.dn[1] + add) * t.wing * 0.055 + (race ? t.aero * 0.02 : 0));
    // parts add what they always did on top, and the extra grip shrinks as the tyres get better, so two cars with the same rating stay a match whatever is fitted
    s.eng = 1; s.vm = c.vmax / 3.6; s.v1 = c.v1 / 3.6; if (!real) { const [e, q, air = 1] = FP.QUICK[c.id] || [1.15, 1.10], m0 = FP.TYRES[c.tyre].mu; s.eng = 1 + (e - 1) / P; s.mu += (q - 1) * m0 * m0 / s.mu; s.br *= q; s.cd += 0.5 * RHO * c.cd * (air - 1); s.vm *= Math.cbrt(e / air); s.v1 *= Math.pow(e / q, 0.8); } // more engine wants longer gears: first by what the tyres can't take, top by what the air lets it reach
    s.a = (1 - s.f) * s.wb; s.b = s.f * s.wb; s.I = s.m * (c.dt === 'MR' ? 0.225 : c.dt === 'RR' ? 0.25 : 0.245) * (s.wb * s.wb * 0.62 + 2.1); s.aw = c.dt === 'FF' ? 1 : c.dt === 'AW' ? c.aw : 0;
    // gears: each a little closer to the next than the one before
    const w0 = s.red * TAU / 60 * s.r * 0.985, gk = 1 - t.gear * 0.14, vm = real ? s.vm * gk : Math.min(VMAX, s.vm * gk), v1 = s.v1 * (0.5 + 0.5 * gk); s.g = []; for (let i = 0; i < s.n; i++) { const u = s.n > 1 ? i / (s.n - 1) : 1; s.g.push(w0 / (v1 * Math.pow(vm / v1, Math.pow(u, 0.86)))); } // wheel turns are slower than the engine's by this (metres folded in later)
    s.Iw = 0.5 * 20 * (s.r / 0.33) * s.r * s.r * (s.r > 0.33 ? 1.15 : 1); s.Ie = s.ev ? 0.05 : 0.06 + s.nm * 0.00022; s.idle = s.ev ? 0 : s.red > 9000 ? 2600 : s.red > 7800 ? 1300 : 900;
    s.up = []; for (let i = 0; i < s.n - 1; i++) { let rpm = s.red * 0.985; for (let q = s.rt; q < s.red * 0.985; q += 50) if (torque(s, q, 1) * s.g[i] <= torque(s, q * s.g[i + 1] / s.g[i], 1) * s.g[i + 1]) { rpm = q; break; } s.up.push(rpm); }
    s.kw = s.P / 1000; return s;
  }
  // engine torque in newton metres at full throttle; b is how far the turbo has spooled
  function torque(s, rpm, b) {
    if (s.ev) return rpm > s.red ? 0 : Math.min(s.nm, s.P / Math.max(1, rpm * TAU / 60)) * s.eng;
    const tp = s.P / (s.rp * TAU / 60); let k;
    if (rpm < s.rt) { const u = clamp((rpm - 600) / (s.rt - 600), 0, 1); k = s.nm * lerp(s.bst ? 0.48 : 0.62, 1, u * (2 - u)); }
    else if (rpm < s.rp) k = lerp(s.nm, tp, Math.pow((rpm - s.rt) / Math.max(1, s.rp - s.rt), 1.6)); else k = tp * (1 - 0.55 * Math.pow((rpm - s.rp) / Math.max(500, s.red * 1.06 - s.rp), 1.5));
    if (rpm > s.red) k = 0; return Math.max(0, k) * s.eng * (1 - s.bst * (1 - b) * smooth(1500, 3200, rpm));
  }
  // the most push at the wheels at a speed, in the best gear (N)
  const push = (s, v) => { let f = 0; const w = Math.max(v, 3) / s.r; for (let i = 0; i < s.n; i++) { const rpm = w * s.g[i] * 60 / TAU * s.r / s.r; if (rpm < s.red * 0.99) f = Math.max(f, torque(s, Math.max(rpm, s.ev ? 1 : 2200), 1) * s.g[i] / s.r); } return f * 0.90; };

  /* ---------- how fast a car can go round a circuit ----------
   * The speed at every point of the racing line: what the bends allow, then what the engine and the brakes allow. The
   * computer drivers aim for it, the coloured line on the road shows it, and a car's rating comes from it. */
  function profile(s, t, grip, line) {
    const n = t.n, ds = t.ds, V = new Float32Array(n), mu0 = s.mu * grip * 0.95, dn = s.dF + s.dR, K = line || t.lk, top = (() => { let v = 20; while (v < 130 && push(s, v) > s.cd * v * v + 0.013 * s.m * G) v += 0.5; return v; })();
    const muAt = (v) => { const x = dn * v * v / (s.m * G); return mu0 * (1 - s.ls * x / (1 + 0.12 * x)); }; // a tyre pressed harder grips a little less for its load
    const hold = (v, i) => muAt(v) * (G + dn * v * v / s.m);
    for (let i = 0; i < n; i++) { const k = Math.abs(K[i]), tb = Math.abs(t.bk[i]) * (Math.sign(-t.bk[i]) === Math.sign(K[i]) || !K[i] ? 1 : -1), c = 1 / Math.sqrt(1 + tb * tb), sb = tb * c, vc = (t.g[(i + 6) % n] - t.g[(i + n - 6) % n]) / (12 * ds); let v = 30; for (let q = 0; q < 5; q++) { const mu = muAt(v) * (1 - 0.055 * smooth(0.02, 0.05, k)), den = k * (c - mu * sb) - mu * dn / s.m - mu * vc * 0.8; v = den <= 1e-5 ? top : Math.min(top, Math.sqrt(G * (mu * c + sb) / den)); } V[i] = v; }
    const drv = s.aw === 0 ? 1 - s.f + 0.10 : s.aw === 1 ? s.f - 0.08 : 1;
    for (let p = 0; p < 2; p++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n, v = V[j], h = hold(v, j), lat = Math.min(1, v * v * Math.abs(K[j]) / Math.max(1, h + G * Math.abs(t.bk[j]))), a = Math.min(h * Math.sqrt(1 - lat * lat * 0.96) * 0.92, s.br * 1.02 * (1 + dn * v * v / (s.m * G) * 0.55)) + s.cd * v * v / s.m + G * t.g[i]; V[i] = Math.min(V[i], Math.sqrt(v * v + 2 * Math.max(1, a) * ds)); }
    const B = new Float32Array(n); for (let i = 0; i < n; i++) B[i] = V[i];
    for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, v = V[i], m2 = muAt(v), lat = Math.min(1, v * v * Math.abs(K[i]) / Math.max(1, hold(v, i) + G * Math.abs(t.bk[i]))), a = Math.min(push(s, v) / s.m, (1 + (s.pull - 1) * Math.pow(1 - lat * lat, 2) * (1 - smooth(27, 42, v))) * m2 * (G * drv + (s.aw === 1 ? s.dF : s.aw === 0 ? s.dR : dn) * v * v / s.m) * Math.sqrt(1 - lat * lat * 0.97)) - (s.cd * v * v / s.m + 0.013 * G) - G * t.g[i]; V[j] = Math.min(V[j], Math.sqrt(Math.max(9, v * v + 2 * a * ds))); }
    let T = 0; for (let i = 0; i < n; i++) T += ds / V[i]; return { v: V, brake: B, time: T, top };
  }
  // one number for how quick a car is as it is on paper, from its time round an imaginary mix of roads: about 200 for the slowest, 1000 for the fastest
  const rateMemo = new Map();
  function rating(id, tune) { const t = cleanTune(tune), k = id + JSON.stringify(t); if (rateMemo.has(k)) return rateMemo.get(k); const s = spec(id, t, true); let T = 0; for (const q of ['larkfield', 'aldermoor']) T += profile(s, FP.track(q), 1).time / FP.track(q).L; const v = 2 / T, r = Math.round(clamp((v - 23.5) * 21.5 + 200, 100, 1200)); rateMemo.set(k, r); return r; }

  /* ---------- the car ---------- */
  const SURF = { road: 1, kerb: 0.96, tar: 0.94, grass: 0.52, gravel: 0.50 };
  class Car {
    constructor(id, tune) { this.s = spec(id, tune); this.id = this.s.id; this.w = new Float64Array(4); this.fz = new Float64Array(4); this.sl = new Float64Array(4); this.bk = new Float64Array(4).fill(1); this.sf = new Uint8Array(4); this.skid = new Float64Array(4); this.grip = 1; this.help = { steer: 1, abs: 1, tc: 1, esc: 1, auto: 1 }; this.ctl = { steer: 0, gas: 0, brake: 0, hb: 0, up: 0, down: 0 }; this.reset(0, 0, 0, 0); }
    reset(x, z, h, y) {
      Object.assign(this, { x, z, h, y: y || 0, vx: 0, vz: 0, vy: 0, r: 0, u: 0, v: 0, st: 0, gear: 1, du: 0, rpm: this.s.idle, thr: 0, brk: 0, tcf: 1, boost: 0, shiftT: 0, holdT: 0, ax: 0, ay: 0, pitch: 0, roll: 0, idx: -1, uu: 0, lat: 0, air: 0, hit: 0, hitV: 0, scr: 0, off: 0, dist: 0, tow: 0, lim: false, wrong: 0, stuck: 0, ease: 0 });
      this.w.fill(0); this.bk.fill(1); this.skid.fill(0);
    }
    // place on a circuit: s metres past the line, lat metres to the left
    place(t, s, lat, v) { const n = t.n, i = ((Math.floor(s / t.ds) % n) + n) % n; this.reset(t.px[i] + t.tz[i] * lat, t.pz[i] - t.tx[i] * lat, Math.atan2(t.tx[i], t.tz[i]), t.y(i, 0, lat)); this.idx = i; this.lat = lat; this.dist = s; if (v) this.launch(v); }
    launch(v) { this.vx = Math.sin(this.h) * v; this.vz = Math.cos(this.h) * v; this.u = v; this.w.fill(v / this.s.r); this.gear = 1; while (this.gear < this.s.n && v / this.s.r * this.s.g[this.gear - 1] * 60 / TAU > this.s.up[this.gear - 1] * 0.9) this.gear++; }
    // where on the circuit the car is: the nearest point, looking only near the last one
    locate(t) {
      const n = t.n; let i = this.idx, best = 1e18; const d2 = (j) => { const a = this.x - t.px[j], b = this.z - t.pz[j]; return a * a + b * b; };
      if (i < 0) { for (let j = 0; j < n; j += 2) { const d = d2(j); if (d < best) { best = d; i = j; } } } best = d2(i);
      for (let q = 0; q < 40; q++) { const a = (i + 1) % n, b = (i + n - 1) % n, da = d2(a), db = d2(b); if (da < best) { best = da; i = a; } else if (db < best) { best = db; i = b; } else break; }
      const al = (this.x - t.px[i]) * t.tx[i] + (this.z - t.pz[i]) * t.tz[i]; if (al < 0) i = (i + n - 1) % n;
      const u = clamp(((this.x - t.px[i]) * t.tx[i] + (this.z - t.pz[i]) * t.tz[i]) / t.ds, 0, 1), j = (i + 1) % n, cx = lerp(t.px[i], t.px[j], u), cz = lerp(t.pz[i], t.pz[j], u), tx = lerp(t.tx[i], t.tx[j], u), tz = lerp(t.tz[i], t.tz[j], u), l = 1 / Math.hypot(tx, tz);
      let ds = (i + u) * t.ds - (this.idx < 0 ? (i + u) * t.ds : (this.idx + this.uu) * t.ds); if (ds > t.L / 2) ds -= t.L; else if (ds < -t.L / 2) ds += t.L; this.dist += ds; this.idx = i; this.uu = u; this.tx = tx * l; this.tz = tz * l; this.lat = (this.x - cx) * this.tz - (this.z - cz) * this.tx;
    }
    step(t) {
      const s = this.s, c = this.ctl, H = this.help; this.locate(t);
      const i = this.idx, j = (i + 1) % t.n, u0 = this.uu, sh = Math.sin(this.h), ch = Math.cos(this.h), rel = sh * this.tx + ch * this.tz, rls = sh * this.tz - ch * this.tx; // facing along the road, and to its left
      const g = lerp(t.g[i], t.g[j], u0), hw = lerp(t.hw[i], t.hw[j], u0), bank = Math.abs(this.lat) < hw + 1.2 ? lerp(t.bk[i], t.bk[j], u0) : 0, ny = 1 / Math.sqrt(1 + g * g + bank * bank), nx = -(this.tx * g + this.tz * bank) * ny, nz = -(this.tz * g - this.tx * bank) * ny;
      // which surface each wheel is on
      let worst = 0, drag = 0; for (let q = 0; q < 4; q++) { const fo = q < 2 ? s.a : -s.b, le = (q & 1 ? -0.5 : 0.5) * s.tk, l = this.lat + fo * rls + le * (sh * this.tx + ch * this.tz), al = Math.abs(l), side = l > 0 ? 0 : 1; let k = 0; if (al > hw) { const kerb = (side ? t.kr : t.kl)[i]; if (kerb && al < hw + 1.25) k = 1; else { const v = (side ? t.gr : t.gl)[i]; k = v === 2 ? 2 : v === 1 ? 4 : 3; if (al < hw + (kerb ? 1.6 : 0.35)) k = 2; } } this.sf[q] = k; if (k > 2) { worst++; drag += k === 4 ? 0.16 : 0.055; } }
      this.off = worst;
      // ---- the driver's feet and hands ----
      this.thr += clamp(c.gas - this.thr, -9 * DT, 7 * DT); this.brk += clamp(c.brake - this.brk, -9 * DT, (s.c.race ? 9 : 6.5) * DT);
      const spd = Math.hypot(this.u, this.v), U = Math.max(this.u, 0.5), bf = this.u > 2 ? Math.atan2(this.v + this.r * s.a, U) : 0, pk = Math.atan(s.sa); let tar;
      const low = s.lock * Math.exp(-Math.max(0, this.u) / 7.5); let sw = c.steer;
      // a person with the steering help on asks for a rate of turn, not a wheel angle: let go and the car runs straight, hold it and the car turns as hard as its tyres can
      if (H.steer && H.hum) { const x = sw, k = smooth(5, 11, this.u), rw = x * (this.gmax || 9) / U; sw = lerp(x, clamp(x * 0.62 + x * x * x * 0.30 + (rw - this.r) * 0.55 * clamp(14 / U, 0.25, 1), -1, 1), k); }
      if (H.steer) { // hold the front tyres at the angle where they grip most, never past it; hands off lets the car run straight
        const sc = smooth(3, 9, this.u); tar = sw * Math.max(low, pk * (1.02 + 0.16 * smooth(18, 6, this.u))) + bf * 0.94 * sc; const over = smooth(0.09, 0.30, Math.abs(Math.atan2(this.v, U))) * sc; if (this.u > 6) tar += clamp(-this.r * 0.07, -0.08, 0.08) * over;
      } else tar = c.steer * (low + (s.lock - low) * 0.18 + pk * 1.3 / (1 + this.u * 0.004)) + bf * 0.45 * smooth(4, 12, this.u);
      tar = clamp(tar, -s.lock, s.lock); const rate = (H.steer ? 3.4 : 4.6) * DT; this.st += clamp(tar - this.st, -rate, rate);
      // ---- gears ----
      const ga = this.gear > 0 ? s.g[this.gear - 1] : -s.g[0] * 1.05, wd = s.aw === 1 ? (this.w[0] + this.w[1]) / 2 : s.aw === 0 ? (this.w[2] + this.w[3]) / 2 : lerp((this.w[2] + this.w[3]) / 2, (this.w[0] + this.w[1]) / 2, s.aw);
      let rpmW = Math.abs(wd * ga) * 60 / TAU; const slipRpm = s.ev ? 0 : lerp(s.idle, Math.min(s.rt, s.red * 0.55), this.thr); let rpm = Math.max(rpmW, this.gear <= 1 ? slipRpm : s.idle);
      if (this.shiftT > 0) this.shiftT -= DT; if (this.holdT > 0) this.holdT -= DT;
      const road = Math.abs(this.u) / s.r, rr = (k) => road * s.g[k - 1] * 60 / TAU;
      this.ease = this.thr > 0.6 || this.brk > 0.05 ? 0 : this.ease + DT; if (H.auto) {
        if (c.brake > 0.1 && c.gas < 0.1 && this.u < 0.6 && this.gear > 0 && spd < 1.2) { this.gear = -1; } else if (this.gear < 0 && (c.gas > 0.1 || c.brake < 0.05) && this.u > -1.5) this.gear = 1; else if (this.gear < 0 && c.gas > 0.1) this.gear = -1;
        if (this.gear > 0 && this.shiftT <= 0 && this.holdT <= 0) {
          if (this.gear < s.n && this.brk < 0.05 && rr(this.gear) > s.up[this.gear - 1] * (this.ease > 0.8 ? lerp(0.72, 1, clamp(this.thr * 1.4, 0, 1)) : 1) && this.u > 2) this.change(this.gear + 1); // it changes up early only when cruising, never for a short lift or while braking, or it would be back and forth all through a bend
          else if (this.gear > 1) { const want = s.up[this.gear - 2] * (this.brk > 0.1 || this.thr > 0.7 ? 0.86 : 0.55); let k = this.gear; while (k > 1 && rr(k - 1) < want) k--; if (k < this.gear) this.change(this.brk > 0.2 ? this.gear - 1 : k); }
        }
      } else {
        if (c.up) { c.up = 0; if (this.gear < s.n) this.change(this.gear < 0 ? 1 : this.gear + 1); }
        if (c.down) { c.down = 0; if (this.gear > 1) { if (rr(this.gear - 1) < s.red * 1.05) this.change(this.gear - 1); } else if (this.gear === 1 && this.u < 1.5) this.gear = -1; }
      }
      const rev = this.gear < 0, gas = rev && H.auto ? this.brk : this.thr, brkIn = rev && H.auto ? (this.u < -0.3 ? this.thr : 0) : this.brk;
      // ---- engine ----
      if (s.lag) this.boost += ((gas > 0.5 ? clamp((rpm - 1400) / 2200, 0, 1) * gas : 0.12) - this.boost) * DT / (gas > 0.5 ? s.lag * 0.55 : 0.35); else this.boost = 1;
      this.lim = !s.ev && rpmW > s.red; let Te = this.shiftT > 0 ? 0 : torque(s, rpm, this.boost) * gas * this.tcf; if (this.lim) Te = 0; const eb = (s.ev ? 0.12 * s.nm : (0.045 + 0.055 * rpm / s.red) * s.nm) * (1 - gas) * (rpmW > s.idle * 1.05 ? 1 : 0); if (rev) Te = Te * (this.u < -9 ? 0 : 0.7);
      this.rpm += (Math.max(rpm, s.idle) - this.rpm) * (1 - Math.exp(-DT * 34)); if (this.lim) this.rpm = Math.min(this.rpm, s.red * (0.985 + 0.02 * Math.random()));
      const Td = (Te - (this.shiftT > 0 ? 0 : eb * Math.sign(wd * ga || 1))) * ga * 0.90; // at the wheels, all together
      // ---- weight ----
      const q2 = this.u * this.u, tow = 1 - 0.30 * this.tow, aF = s.dF * q2 * (1 - 0.18 * this.tow), aR = s.dR * q2 * (1 - 0.06 * this.tow), gy = t.y(i, u0, this.lat), slope = this.vx * this.tx + this.vz * this.tz, vyg = slope * g + (this.vx * this.tz - this.vz * this.tx) * bank;
      const kS = s.m * 330, cS = s.m * 26, rest = 0.03; let Fs = clamp(kS * (gy + rest - this.y) + cS * (vyg - this.vy), 0, s.m * 60); const press = s.m * Math.max(-G, this.gx * nx + this.gz * nz || 0); this.vy += ((Fs - aF - aR) / s.m - G) * DT - (press / s.m) * DT; this.y += this.vy * DT; if (this.y < gy - 0.06) { this.y = gy - 0.06; this.vy = Math.max(this.vy, vyg); } if (this.y > gy + rest + 0.10) { this.air += DT; } else this.air = 0; if (this.y > gy + 1.6) { this.y = gy + 1.6; this.vy = Math.min(this.vy, 0); }
      const N = Fs, base = s.m * G + aF + aR, fr = (s.m * G * s.f + aF) / base, lx = clamp(s.m * this.ax * s.cg / s.wb, -N * 0.42, N * 0.42), NF = clamp(N * fr - lx, 0, N), NR = N - NF, ty = s.m * this.ay * s.cg / s.tk, tF = clamp(ty * s.rs, -NF * 0.49, NF * 0.49), tR = clamp(ty * (1 - s.rs), -NR * 0.49, NR * 0.49);
      this.fz[0] = NF / 2 - tF; this.fz[1] = NF / 2 + tF; this.fz[2] = NR / 2 - tR; this.fz[3] = NR / 2 + tR; // (ay + is to the left, so the right side carries more)
      // ---- brakes and stability ----
      const Fb = s.m * s.br * 1.08 * brkIn * (1 + (aF + aR) / (s.m * G) * 0.55); let tcs = 0, dMz = 0;
      if (H.esc && this.u > 6) { const beta = Math.atan2(this.v, U), want = clamp((this.u * Math.tan(clamp(this.st - bf * 0.0, -0.5, 0.5)) / (s.wb * (1 + q2 * 0.0016))), -this.gmax / U || 0, this.gmax / U || 0), er = this.r - want, bd = Math.max(0, Math.abs(beta) - 0.055) * Math.sign(beta); dMz = -s.I * clamp(bd * -7 + (Math.abs(this.r) > Math.abs(want) + 0.05 ? er * 2.2 : 0), -3.2, 3.2) * 1; if (Math.abs(beta) > 0.09 && gas > 0) this.tcf = Math.min(this.tcf, 1 - smooth(0.09, 0.26, Math.abs(beta)) * 0.85); }
      this.gmax = s.mu * this.grip * (G + (aF + aR) / s.m) * 0.95;
      const gr = this.grip, h2 = DT / SUB, wheelT = [0, 0, 0, 0], dv = [s.aw / 2, s.aw / 2, (1 - s.aw) / 2, (1 - s.aw) / 2]; let sumX = 0, sumY = 0;
      for (let z = 0; z < SUB; z++) {
        let X = 0, Y = 0, M = 0; const cs = Math.cos(this.st), sn = Math.sin(this.st), u = this.u, v = this.v, r = this.r;
        const dF = (this.w[0] - this.w[1]), dR = (this.w[2] - this.w[3]), lk = s.lsd * s.m * 0.9;
        for (let q = 0; q < 4; q++) {
          const fo = q < 2 ? s.a : -s.b, le = (q & 1 ? -0.5 : 0.5) * s.tk, wu0 = u - r * le, wv0 = v + r * fo, fr2 = q < 2, wu = fr2 ? wu0 * cs + wv0 * sn : wu0, wv = fr2 ? -wu0 * sn + wv0 * cs : wv0, au = Math.max(Math.abs(wu), 2.8), Fz = this.fz[q], k = this.sf[q], sg = k === 0 ? SURF.road : k === 1 ? SURF.kerb : k === 2 ? SURF.tar : k === 3 ? SURF.grass : SURF.gravel, F0 = s.m * G / 4;
          const mu = s.mu * gr * (k > 2 ? sg * lerp(1, 1.0 / s.mu, 0.6) : sg) * (1 - s.ls * (Fz / F0 - 1) * (Fz > F0 ? 1 / (1 + 0.12 * (Fz / F0 - 1)) : 1)), sxp = s.sx * (k > 2 ? 1.8 : 1), sap = s.sa * (k > 2 ? 1.7 : 1), sx = (this.w[q] * s.r - wu) / au, ta = wv / au, a0 = sx / sxp, b = ta / sap, pl = dv[q] && sx > 0 && s.pull !== 1 ? 1 + (s.pull - 1) * Math.pow(a0 * a0 / (a0 * a0 + b * b + 1e-6), 2) * (1 - smooth(27, 42, u)) : 1, a = a0 / pl, sig = Math.sqrt(a * a + b * b), B = Math.tan(PI / (2 * s.C)), D = Math.max(0, mu * Fz), Fm = D * Math.sin(s.C * Math.atan(B * sig)), k1 = sig > 1e-4 ? Fm / sig : D * s.C * B, fx = k1 * a * pl, fy = -k1 * b; // pull: how much better (or worse) than the plain sums this car gets away in a straight line
          // drive: shared between the wheels, and a limited slip differential passes some from the faster wheel to the slower
          let T = Td * dv[q]; if (fr2) T += s.aw > 0 ? (q ? 1 : -1) * clamp(dF * lk * 0.25, -Math.abs(Td) * 0.3 * s.lsd - 40, Math.abs(Td) * 0.3 * s.lsd + 40) : 0; else T += s.aw < 1 ? (q === 3 ? 1 : -1) * clamp(dR * lk * 0.25, -Math.abs(Td) * 0.45 * s.lsd - 60, Math.abs(Td) * 0.45 * s.lsd + 60) : 0;
          let bt = Fb * (fr2 ? s.bias : 1 - s.bias) / 2 * s.r; if (H.abs) { if ((sx < -sxp * 1.05 || (H.hum && fr2 && sig > 1.02 && Math.abs(ta) > sap * 0.55)) && this.u > 3) this.bk[q] = Math.max(0.12, this.bk[q] - 26 * h2); else this.bk[q] = Math.min(1, this.bk[q] + 9 * h2); bt *= this.bk[q]; } if (c.hb && !fr2) bt += s.m * G * 0.55 * s.r;
          const Id = s.Iw + (dv[q] && this.shiftT <= 0 ? s.Ie * ga * ga * dv[q] : 0), slope2 = D * s.C * B / (sxp * au) * s.r * s.r * (sig > 1 ? 0.35 : 1); let dw = ((T - fx * s.r) * h2 + slope2 * h2 * this.du / s.r) / (Id + slope2 * h2); /* du: the road is speeding up under the wheel too; without it every launch dragged */ this.w[q] += dw; const bb = bt * h2 / (Id + slope2 * h2 * 0.0); if (this.w[q] > 0) this.w[q] = Math.max(wu > 0 ? 0 : Math.min(0, this.w[q]), this.w[q] - bb); else this.w[q] = Math.min(0, this.w[q] + bb);
          const maxW = s.red * 1.03 / Math.abs(ga) * TAU / 60; if (dv[q] && this.gear > 0 && this.w[q] > maxW && this.shiftT <= 0) this.w[q] = Math.max(maxW, this.w[q] - 60 * h2 * 10);
          const fX = fr2 ? fx * cs - fy * sn : fx, fY = fr2 ? fx * sn + fy * cs : fy; X += fX; Y += fY; M += fY * fo - fX * le;
          this.skid[q] = sig > 1.05 ? (sig - 1.05) * Math.max(Math.abs(wv), Math.abs(this.w[q] * s.r - wu)) : 0; this.sl[q] = sig; if (dv[q] && a > 1.05) tcs = Math.max(tcs, a - 1.05); if (H.hum && dv[q] && a > 0.2 && sig > 1.0) tcs = Math.max(tcs, (sig - 1.0) * 0.7);
        }
        const air = s.cd * tow * u * Math.abs(u), roll = (0.012 + drag) * N * clamp(u, -1, 1); X -= air + roll; Y -= drag * N * clamp(v, -1, 1);
        const ax = X / s.m, ay = Y / s.m; this.du = clamp(ax, 0, 30) * h2 * (this.u > 0 ? 1 : 0); sumX += ax; sumY += ay; this.r += (M + (z ? 0 : 0) + dMz) / s.I * h2; const s1 = Math.sin(this.h), c1 = Math.cos(this.h), an = N / s.m; // world acceleration: the tyres, and the road's own slope
        const wx = s1 * ax + c1 * ay + nx * an, wz = c1 * ax - s1 * ay + nz * an; this.gx = wx; this.gz = wz; this.vx += wx * h2; this.vz += wz * h2; this.h += this.r * h2; const s3 = Math.sin(this.h), c3 = Math.cos(this.h); this.u = this.vx * s3 + this.vz * c3; this.v = this.vx * c3 - this.vz * s3;
      }
      this.x += this.vx * DT; this.z += this.vz * DT; const f = 1 - Math.exp(-DT / (s.c.race ? 0.05 : 0.085)); this.ax += (sumX / SUB - this.ax) * f; this.ay += (sumY / SUB - this.ay) * f;
      if (spd < 0.4 && c.gas < 0.05 && !(rev && c.brake > 0.05)) { this.vx *= 0.9; this.vz *= 0.9; this.r *= 0.9; }
      if (H.hum && H.esc && this.u > 8 && Math.abs(sw) > 0.8 && Math.max(this.sl[0], this.sl[1]) > 0.97 && this.off < 3) tcs = Math.max(tcs, this.tcf > 0.30 ? 0.12 : 0); // pushing wide: ease the gas until it bites again
      if (H.tc || (H.hum && H.esc && tcs === 0.12)) this.tcf = tcs > 0 ? Math.max(0.05, this.tcf - (6 + tcs * 14) * DT) : Math.min(1, this.tcf + 3.2 * DT); else this.tcf = Math.min(1, this.tcf + 4 * DT);
      const stiff = s.c.race ? 0.35 : [1, 0.75, 0.55][s.t.susp] * (s.c.c === 'exotic' ? 0.6 : 1); this.pitch = -this.ax * 0.0042 * stiff; this.roll = this.ay * 0.0062 * stiff; // for drawing: nose down when braking, leaning out of the bend
      this.wall(t, hw); this.tow = 0; this.wrong = rel < -0.3 && this.u > 3 ? this.wrong + DT : 0;
    }
    change(k) { if (k === this.gear) return; this.gear = k; this.shiftT = this.s.shift; this.holdT = 0.18 + this.s.shift; this.changed = 1; }
    // the barriers: a car is a box, and a corner of it that reaches the barrier is pushed back and slowed
    wall(t, hw) {
      const s = this.s, i = this.idx, hl = s.wb * 0.5 + 0.85, wd = s.tk * 0.5 + 0.14, rls = Math.sin(this.h) * this.tz - Math.cos(this.h) * this.tx, rl = Math.sin(this.h) * this.tx + Math.cos(this.h) * this.tz; this.scr *= 0.9; const ext = Math.abs(rls) * hl + Math.abs(rl) * wd;
      for (const sd of [1, -1]) { const w = (sd > 0 ? t.wl : t.wr)[i], pen = this.lat * sd + ext - w; if (pen <= 0) continue; const nx = -sd * this.tz, nz = sd * this.tx, vn = this.vx * nx + this.vz * nz; this.x += nx * pen; this.z += nz * pen;
        if (vn < 0) { const hitV = -vn, tx = this.tx, tz = this.tz, vt = this.vx * tx + this.vz * tz, j = hitV * 1.12, fr = Math.min(Math.abs(vt) * 0.5, j * 0.16); this.vx += nx * j - tx * fr * Math.sign(vt); this.vz += nz * j - tz * fr * Math.sign(vt); const end = rls * sd > 0 ? 1 : -1; this.r += -sd * end * hitV * 0.055 * Math.abs(rl); this.r *= 0.86; if (hitV > 1.2) { this.hit = Math.max(this.hit, hitV); } this.scr = Math.max(this.scr, Math.min(1, Math.abs(vt) / 25)); } }
      const s3 = Math.sin(this.h), c3 = Math.cos(this.h); this.u = this.vx * s3 + this.vz * c3; this.v = this.vx * c3 - this.vz * s3;
    }
  }
  // two cars touching: each is three circles down its middle, and they trade speed like two heavy boxes
  function bump(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 38) return 0; let worst = 0, nx = 0, nz = 0, pa = 0, pb = 0; const ha = a.s.wb * 0.5 + 0.8, hb = b.s.wb * 0.5 + 0.8, ra = a.s.tk * 0.5 + 0.12, rb = b.s.tk * 0.5 + 0.12;
    for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) { const ao = p * (ha - ra), bo = q * (hb - rb), ex = b.x + Math.sin(b.h) * bo - a.x - Math.sin(a.h) * ao, ez = b.z + Math.cos(b.h) * bo - a.z - Math.cos(a.h) * ao, d = Math.hypot(ex, ez) || 0.01, o = ra + rb - d; if (o > worst) { worst = o; nx = ex / d; nz = ez / d; pa = ao; pb = bo; } }
    if (!worst || Math.abs(a.y - b.y) > 2) return 0; const ma = a.ghost ? 1e9 : a.s.m, mb = b.ghost ? 1e9 : b.s.m, k = mb / (ma + mb); a.x -= nx * worst * k; a.z -= nz * worst * k; b.x += nx * worst * (1 - k); b.z += nz * worst * (1 - k);
    const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (vn >= 0) return 0; const j = -vn * 1.15 / (1 / ma + 1 / mb); a.vx -= nx * j / ma; a.vz -= nz * j / ma; b.vx += nx * j / mb; b.vz += nz * j / mb;
    const sp = (c, o, sx, sz) => { const fx = Math.sin(c.h) * o, fz = Math.cos(c.h) * o; c.r += clamp((fz * sx - fx * sz) * j / c.s.I * 0.35, -0.6, 0.6); }; sp(a, pa, -nx, -nz); sp(b, pb, nx, nz); a.hit = Math.max(a.hit, -vn * 0.7); b.hit = Math.max(b.hit, -vn * 0.7); return -vn;
  }

  /* ---------- the computer drivers ----------
   * They hold the same wheel and pedals as the player, in the same cars. `skill` 0..1 is how close to the limit they
   * drive; nothing is ever changed because of where the player is. */
  const LEVELS = [{ n: 'Relaxed', lo: -0.55, hi: -0.08 }, { n: 'Club', lo: -0.10, hi: 0.30 }, { n: 'Fast', lo: 0.35, hi: 0.70 }, { n: 'Expert', lo: 0.78, hi: 1.0 }];
  const JAM = { near: 16, slow: 6, still: 1, crawl: 3, nose: 0.9, back: 4, room: 8.5, rev: 3 }; // getting round a parked car: metres, m/s, seconds, m/s, radians, seconds, metres, m/s
  class Driver {
    constructor(car, t, skill, seed, grip) { this.car = car; this.t = t; this.skill = skill; this.rnd = rand(seed); this.prof = profile(car.s, t, grip || 1); this.pace = lerp(0.80, 0.985, skill); this.bias = (this.rnd() - 0.5) * 0.7; this.off = 0; this.want = 0; this.slip = 0; this.err = 0; this.errT = 4 + this.rnd() * 20; this.brave = 0.4 + this.rnd() * 0.6; this.react = 0.12 + this.rnd() * 0.25; this.wait = 0; this.think = this.rnd() * 0.2; this.back = 0; this.passT = 0; car.help = { steer: 1, abs: 1, tc: 1, esc: 1, auto: 1 }; }
    drive(others, go) {
      const c = this.car, t = this.t, s = c.s, n = t.n, ctl = c.ctl, v = Math.max(1, c.u);
      if (!go) { ctl.steer = 0; ctl.gas = 0; ctl.brake = 0.5; ctl.brake = 0; return; } if (this.react > 0) { this.react -= DT; return; }
      const near = (i, k) => (((i + k) % n) + n) % n, look = clamp(5 + v * 0.36, 8, 42), li = near(c.idx, Math.round(look / t.ds));
      // now and then a small mistake: braking a touch late or running a little wide, more often from the weaker ones
      this.errT -= DT; if (this.errT < 0) { this.errT = lerp(9, 34, clamp(this.skill, 0, 1)) * (0.6 + this.rnd()); this.err = 1.6 + this.rnd(); this.errK = lerp(0.075, 0.03, clamp(this.skill, 0, 1)) * (0.5 + this.rnd()); } if (this.err > 0) this.err -= DT;
      // ---- slow for whoever is in the way ---- (not only the nearest: in a pack that is often the one alongside)
      this.look = (this.look || 0) - DT; if (this.look < 0) { this.look = 0.03; this.cap = 1e9;
        for (const o of others) { if (o === c || o.gone || (o === this.jam && (c.lat - o.lat) * this.jamSide >= this.wide(o))) continue; let d = o.dist - c.dist; d = ((d % t.L) + t.L) % t.L; if (d > 120) continue;
          // a car nearly stopped counts from further off, and also when it is only the line ahead that goes through it: before a bend that is often across the road from here
          const j = near(c.idx, Math.round(d / t.ds)), slow = this.slow(o, j); if (d > 60 && !slow) continue; if (Math.abs(o.lat - c.lat) > 2.0 && !(slow && Math.abs(o.lat - clamp(t.ln[j] + this.off, -t.hw[j] + 1, t.hw[j] - 1)) < 2.0)) continue;
          const soon = d - 4.8, cl = Math.max(0, c.u - o.u); if (soon < 1.5 + cl * cl / 9 + cl * 0.35) this.cap = Math.min(this.cap, o.u + clamp((soon - 1.2) * 0.8, -3, 4)); } }
      // ---- who is around ----
      this.think -= DT; if (this.think < 0) { this.think = 0.12; let ahead = null, ad = 1e9, room = 0; const w = t.hw[li] - 1.0;
        for (const o of others) { if (o === c || o.gone) continue; let d = o.dist - c.dist; d = ((d % t.L) + t.L) % t.L; if (d > t.L / 2) d -= t.L; const cl = c.u - o.u, gap = Math.abs(d) - 4.6; if (d > 0 && d < 60 && d < ad) { ad = d; ahead = o; } if (Math.abs(d) < 6.4) { const dl = o.lat - c.lat, need = 2.15; if (Math.abs(dl) < need + 0.7) room += (dl > 0 ? -1 : 1) * (need + 0.7 - Math.abs(dl)); } }
        if (ahead) { const cl = c.u - ahead.u, soon = ad - 4.8, tt = soon / Math.max(0.5, cl), j = near(c.idx, Math.round(ad / t.ds)), ln = t.ln[this.slow(ahead, j) ? j : li]; if ((ad < 9 + v * 0.35 && cl > -1.5) || tt < 2.4) { // choose a side with room, the inside of the next bend if both have it
              const L = w - ahead.lat, R = ahead.lat + w, kn = this.next(li); let side = this.side || 0; if (!side || this.passT <= 0) { const sl = L + (kn > 0 ? 2.2 * this.brave : 0), sr = R + (kn < 0 ? 2.2 * this.brave : 0); side = sl > sr ? 1 : -1; } const have = side > 0 ? L : R; if (have > 2.6) { this.side = side; this.passT = 2.2; this.want = clamp(ahead.lat + side * 2.7, -w, w) - ln; } else { this.want = 0; this.side = 0; } } }
        if (this.passT > 0) this.passT -= 0.12; else { this.want *= 0.9; if (!ahead || ad > 40) this.side = 0; if (Math.abs(this.want) < 0.2) this.want = 0; } this.room = room; }
      const goal = this.want + (this.room || 0) * 1.1 + this.bias; this.off += clamp(goal - this.off, -1.3 * DT, 1.3 * DT); // moves across at 1.3 m/s at most: any quicker and it runs into walls and the car alongside
      const W = t.hw[li] - (t.def.street ? 1.65 : 0.95), aim = clamp(t.ln[li] + this.off * 1, -W, Math.min(W, 1e9)) + (this.err > 0 ? this.errK * 8 * Math.sign(-t.ln[li] || 1) * 0.3 : 0), ax = t.px[li] + t.tz[li] * aim - c.x, az = t.pz[li] - t.tx[li] * aim - c.z;
      // ---- steering: at a point on the line ahead ----
      const ang = wrap(Math.atan2(ax, az) - c.h), dist = Math.hypot(ax, az), kap = 2 * Math.sin(ang) / dist, pk = Math.atan(s.sa); // the bend that goes through that point
      const need = kap * v * v / Math.max(4, s.mu * c.grip * (G + (s.dF + s.dR) * v * v / s.m)), sm = clamp(need, -1.2, 1.2), geo = Math.atan(kap * s.wb), bf = Math.atan2(c.v + c.r * s.a, v); let cmd = v < 9 ? (geo - bf * 0.94 * smooth(3, 9, c.u)) / Math.max(pk, s.lock * Math.exp(-v / 7.5)) : (sm * 0.62 + sm * sm * sm * 0.30) + (kap * v - c.r) * 0.55 * clamp(14 / v, 0.25, 1); ctl.steer = clamp(cmd, -1, 1);
      // ---- pedals: the speed the line allows a little way ahead, less if the car is about to run off the edge (run: where it will be in 0.7 s),
      // and never hard on the brakes with the front tyres already busy turning ----
      const P = this.prof, k0 = near(c.idx, Math.round(v * 0.05 / t.ds)), k1 = near(k0, Math.max(1, Math.round(v * 0.12 / t.ds))), p = this.pace * (1 + (this.err > 0 ? this.errK : 0)), lk = t.lk[k0], wide = Math.abs(lk) > 0.0028 ? clamp(-(c.lat - t.ln[c.idx] - this.off * 0.6) * Math.sign(lk) - 0.35, 0, 3) : 0,
        run = c.lat + (c.vx * t.tz[c.idx] - c.vz * t.tx[c.idx]) * 0.7 + (c.ay - t.k[c.idx] * v * v) * 0.24, out = c.off ? 0 : clamp(Math.abs(run) - t.hw[c.idx] + (Math.min(t.wl[c.idx], t.wr[c.idx]) - t.hw[c.idx] < 3 ? 0.7 : 0.1), 0, 3), cut = 1 - Math.max(wide * 0.05, out * 0.05); let tar = Math.min(P.v[k0], P.v[k1]) * p * cut, tb = Math.min(P.brake[k0], P.brake[k1]) * p * cut; if (this.cap < tar) { tar = this.cap; tb = Math.min(tb, this.cap); }
      if (c.off > 1) { tar = Math.min(tar, Math.max(14, v * 0.98)); }
      const e2 = tb - v; ctl.gas = clamp((tar - v) * 0.55 + (tb > v + 1.5 ? 0.9 : 0.35), 0, 1) * (Math.abs(c.v) > 3 ? 0.6 : 1); ctl.brake = e2 < -0.35 ? clamp(-e2 * 0.42, 0.05, lerp(1, this.cap < 1e8 ? 0.7 : 0.25, smooth(0.5, 1, Math.abs(need)))) : 0; if (ctl.brake > 0) ctl.gas = 0; ctl.hb = 0;
      if (go && c.u < JAM.slow && !(this.back > 0)) this.around(others); else if (c.u > JAM.slow) this.jam = null;
      // ---- stuck against something: back out, then have over two seconds to drive on before backing out again ----
      if (c.u < 1.5 && go) c.stuck += DT; else if (c.u > 4) c.stuck = 0; const q = this.jam; if (c.stuck > 2.2) { this.back = q ? JAM.back : 1.5; c.stuck = -1.5; }
      if (this.back > 0 && (this.tail(others) || (q && this.gap(q) > JAM.room))) this.back = 0; // behind a standing car it backs up for room, not for a time: uphill the time ran out after a metre
      if (this.back > 0) { this.back -= DT; ctl.gas = 0; ctl.brake = q && c.u < -JAM.rev ? 0 : 1; ctl.steer = -Math.sign(ang || 1); }
    }
    gap(o) { const L = this.t.L; let d = (o.dist - this.car.dist) % L; if (d < 0) d += L; return d > L / 2 ? d - L : d; } // metres ahead (or behind, below 0) along the road
    wide(o) { return (this.car.s.tk + o.s.tk) / 2 + 0.34; } // metres between the middles of two cars side by side and just not touching
    // somebody close behind, or coming up fast enough to be there before this car has stopped
    tail(others) { const c = this.car; return others.some((o) => { if (o === c || o === this.jam || o.gone || Math.abs(o.lat - c.lat) > 2.2) return false; const e = this.gap(o); return e < 0 && e > -5.6 - Math.max(0, o.u - c.u) * 0.7; }); }
    /* A car standing still close ahead. Bending the line is no use from a few metres behind it, and a queue of rivals used to wait there for good.
     * So: pick a side and keep it, turn the nose out and crawl round by the cars' real widths; hold straight while somebody is alongside there;
     * and when it is too close to turn, back up, but only with nobody behind. */
    around(others) {
      const c = this.car, t = this.t, ctl = c.ctl, half = (o) => this.wide(o) - 0.34; let q = null, d = JAM.near;
      for (const o of others) { if (o === c || o.gone || !(o.still > JAM.still) || Math.abs(o.lat - c.lat) > half(o) + 1) continue; const e = this.gap(o); if (e > 0 && e < d) { q = o; d = e; } }
      if (!q) { this.jam = null; return; }
      const clear = this.wide(q);
      if (this.jam !== q) { const hw = t.hw[c.idx], g = c.lat - q.lat, sg = Math.sign(g) || 1; this.jam = q; this.jamSide = Math.abs(g) > 0.4 && hw - sg * q.lat > clear + 1 ? sg : q.lat > 0 ? -1 : 1; } // the side it is on already if there is road there, else the wider one
      const sd = this.jamSide, g = (c.lat - q.lat) * sd; this.side = sd; this.passT = 1; this.want = this.off = q.lat + sd * Math.max(clear + 0.5, Math.min(g, 3)) - t.ln[c.idx];
      if (g >= clear) return; // past its corner: the usual steering takes it from here
      let beside = false, behind = false; for (const o of others) { if (o === c || o === q || o.gone) continue; const e = this.gap(o), l = (o.lat - c.lat) * sd; if (Math.abs(e) < 5.5 && l > 0 && l < 2.6) beside = true; if (e < 0 && e > -5.6 && Math.abs(l) < 2.2) behind = true; }
      const nose = wrap(c.h - Math.atan2(t.tx[c.idx], t.tz[c.idx])), v = clamp((d - 4.9) * 1.1, 0, JAM.crawl);
      ctl.steer = clamp(((beside ? 0 : sd * JAM.nose) - nose) * 2.2, -1, 1); ctl.gas = clamp((v - c.u) * 0.5, 0, 0.7); ctl.brake = c.u > v + 0.4 ? clamp((c.u - v) * 0.5, 0, 1) : 0;
      if (v < 0.5 && c.u < 0.8 && !beside && !behind) { this.back = JAM.back; c.stuck = -1.5; }
    }
    slow(o, j) { return o.u < this.car.u - 3 && o.u < 0.6 * this.prof.v[j]; } // nearly stopped, or crawling: far slower than the road there allows
    next(i) { const t = this.t; let k = 0; for (let j = 0; j < 90; j += 3) { const q = t.lk[(i + j) % t.n]; if (Math.abs(q) > Math.abs(k)) k = q; } return Math.abs(k) > 0.004 ? k : 0; }
  }

  /* ---------- a person's keys ----------
   * Shared by the game and tests/keys-check.js. want: 1 left, -1 right, 0 neither; kb: where the wheel is now (kept by the caller). */
  function keyTurn(c, tk, kb, want, dt, help) {
    const rate = want ? (want * kb < 0 ? 9 : lerp(5.0, 3.2, smooth(15, 60, c.u))) : 7; kb += clamp(want - kb, -rate * dt, rate * dt); let cap = 1;
    const ix = Math.max(0, c.idx), lv = c.vx * tk.tz[ix] - c.vz * tk.tx[ix], pl = c.lat + lv * 0.85 + (c.ay - tk.k[ix] * c.u * c.u) * 0.36, wide = Math.max(0, Math.abs(pl) - (tk.hw[ix] - 1.0)) * Math.sign(pl); // where the car will be in most of a second, and how far past the edge
    // a key is all or nothing, so with the steering help on it asks for as much turn as the road ahead needs and a bit over, never a full swerve on a straight
    if (help && c.u > 14) { const m = Math.round(c.u * 1.1 / tk.ds); let q = 0; for (let j = 0; j < m; j += 4) q = Math.max(q, Math.abs(tk.lk[(ix + j) % tk.n])); cap = clamp(Math.max(0.42, q * c.u * c.u / (c.gmax || 10) * 1.3, Math.abs(c.v) / 6, c.off ? 0.8 : 0, kb * wide < 0 ? 0.5 + Math.abs(wide) * 0.35 : 0), 0, 1); }
    return { kb, st: kb * cap, wide };
  }
  // the brake helper: slows the car in good time for what is coming, sooner when it is off the line, and guides the wheel back
  // when the car is about to leave the road (inside the road it leaves the wheel alone,
  // and it lets go of a player who isn't steering: it helps, it doesn't drive). lim: profile() of this car here
  function helper(c, t, lim, st, wide, gas, brk) {
    let on = 0; if (!(c.gear > 0) || c.u < 4) return { st, gas, brk, on }; const n = t.n, v = c.u, s = c.s, i0 = Math.max(0, c.idx), hw = t.hw[i0];
    // where the car is heading: how near the edge it will be over the next second or so if it carries on turning as it is
    let edge = -9; for (const T of [0.25, 0.5, 0.8, 1.1]) { const j = (i0 + Math.round(v * T / t.ds)) % n, h = c.h + c.r * T * 0.5, x = c.x + Math.sin(h) * v * T, z = c.z + Math.cos(h) * v * T, l = (x - t.px[j]) * t.tz[j] - (z - t.pz[j]) * t.tx[j]; edge = Math.max(edge, Math.abs(l) - t.hw[j] - (T - 0.25) * AID.far); }
    c.hands = Math.abs(st) > 0.1 ? 0 : (c.hands || 0) + 1 / 60; const w = (1 - AID.lazy * smooth(0.7, 1.4, c.hands)) * Math.max(smooth(AID.e0, AID.e1, edge), smooth(hw - 1.6, hw - 0.4, Math.abs(c.lat))) * AID.w;
    if (w > 0.01) { const li = (i0 + Math.round(clamp(6 + v * 0.40, 9, 42) / t.ds)) % n, W = t.hw[li] - 1.7, aim = clamp(t.ln[li], -W, W), ang = wrap(Math.atan2(t.px[li] + t.tz[li] * aim - c.x, t.pz[li] - t.tx[li] * aim - c.z) - c.h), kap = 2 * Math.sin(ang) / Math.hypot(t.px[li] + t.tz[li] * aim - c.x, t.pz[li] - t.tx[li] * aim - c.z), sm = clamp(kap * v * v / (c.gmax || 9), -1, 1); st = lerp(st, sm, w); }
    const i = (i0 + Math.round(v * 0.10 / t.ds)) % n, away = clamp(Math.abs(c.lat - t.ln[i0]) - 1.2, 0, 5) * AID.away, over = v - Math.max(9, lim.brake[i] * AID.pace * (1 - away)) , ez = 0.5; if (over > ez) { const b = clamp((over - ez) * 0.30, 0, c.off >= 3 ? 0.4 : 1); if (b > brk) { brk = b; on = 1; } gas = Math.min(gas, 1 - b); }
    if (w > 0.5 && v > 13 && Math.max(c.sl[0], c.sl[1]) > 0.9) gas = Math.min(gas, 0.3);
    return { st, gas, brk, on };
  }
  const AID = { pace: 0.85, away: 0.02, lazy: 0.85, e0: -2.4, e1: 0.2, w: 0.9, far: 1.0 };

  /* ---------- a race ----------
   * opts: { track, laps, grid: [{ id, tune, name, me, skill, ghost }], grip, seed, roll: a rolling start }. The game (or a
   * test) calls step() 120 times a second; the player's car is steered through its ctl. */
  class Race {
    constructor(o) {
      const t = this.t = o.trackObj || FP.track(o.track); this.laps = o.laps || 3; this.o = o; this.time = 0; this.go = false; this.count = o.count == null ? 4.6 : o.count; this.grip = o.grip || 1; this.events = [];
      this.cars = o.grid.map((g, i) => { const c = new Car(g.id, g.tune); c.name = g.name || '?'; c.me = !!g.me; c.look = g.look; c.grip = this.grip; c.slot = i; c.lap = 0; c.lapT = 0; c.last = 0; c.best = 0; c.done = 0; c.ok = true; c.sec = 0; c.top = 0; c.hits = 0; const gap = t.def.oval ? 9.5 : 8.2, s = -(9 + i * gap), side = (i % 2 ? -1 : 1) * Math.min(2.6, t.hw[0] * 0.44); if (o.roll) c.place(t, s - 40, side, o.roll); else c.place(t, s, side); c.dist = o.roll ? s - 40 : s; return c; });
      this.me = this.cars.find((c) => c.me) || null; this.ai = this.cars.map((c, i) => o.grid[i].skill != null ? new Driver(c, t, o.grid[i].skill, hash((o.seed || 'x') + i + c.id), this.grip) : null); if (o.roll) { this.go = true; this.count = 0; this.ai.forEach((a) => a && (a.react = 0)); } this.order = this.cars.slice();
    }
    step() {
      const t = this.t, L = t.L; if (!this.go) { this.count -= DT; if (this.count <= 0) { this.go = true; this.events.push({ k: 'go' }); } } else this.time += DT;
      if (this.go) for (const c of this.cars) c.still = Math.hypot(c.vx, c.vz) < 0.4 ? (c.still || 0) + DT : 0; // how long it has stood still
      for (let i = 0; i < this.cars.length; i++) { const c = this.cars[i], a = this.ai[i]; if (c.remote) continue; if (a) a.drive(this.cars, this.go); if (!this.go) { const st = c.ctl; const y = t.y(c.idx, c.uu, c.lat); c.y = y + 0.03; if (c.me) { const r = lerp(c.s.idle, c.s.red * 0.92, st.gas); c.rpm += (r - c.rpm) * 0.03; c.thr = st.gas; } continue; } if (c.done && c.me && !a) { c.ctl.gas = 0; } c.step(t); }
      if (this.go) for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j]; if (a.gone || b.gone || (a.ghost && b.ghost) || (a.remote && b.remote)) continue; let d = b.dist - a.dist; d = ((d % L) + L) % L; if (d > L / 2) d -= L; if (Math.abs(d) > 45) continue; if (Math.abs(d) < 8) { const v = bump(a, b); if (v > 1) { if (a.me) a.hits++; if (b.me) b.hits++; } } const lead = d > 0 ? b : a, tail = d > 0 ? a : b, g = Math.abs(d); if (g > 4 && Math.abs(a.lat - b.lat) < 1.9 && tail.u > 20) tail.tow = Math.max(tail.tow, smooth(42, 7, g) * smooth(1.9, 0.6, Math.abs(a.lat - b.lat))); }
      if (this.go) for (const c of this.cars) { if (c.remote) continue; if (c.off >= 4 && c.lap > 0) c.ok = false; c.top = Math.max(c.top, c.u); const lap = Math.floor(c.dist / L) + 1; if (lap > c.lap) { if (c.lap === 0) { c.lap = 1; c.lapT = this.time; c.ok = true; } else { const cross = this.time - (c.dist - (lap - 1) * L) / Math.max(5, c.u); c.last = cross - c.lapT; const good = c.ok; if (good && (!c.best || c.last < c.best)) c.best = c.last; c.lapT = cross; c.lap = lap; c.ok = true; if (!c.done) this.events.push({ k: 'lap', c, n: lap - 1, t: c.last, ok: good }); if (lap > this.laps && !c.done && !this.o.free) { c.done = cross; c.place = this.cars.filter((q) => q.done).length; this.events.push({ k: 'done', c }); } } } }
      if ((this.tick = (this.tick || 0) + 1) % 12 === 0) this.order.sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.dist - a.dist));
    }
    pos(c) { return this.order.indexOf(c) + 1; }
  }
  const tuned = (t) => { const q = cleanTune(t); return Object.keys(q).some((k) => q[k]); };
  Object.assign(FP, { tuned, DT, G, clamp, lerp, smooth, wrap, rand, hash, TUNE, cleanTune, spec, torque, push, profile, rating, Car, bump, Driver, Race, keyTurn, helper, AID, LEVELS });
  if (typeof module !== 'undefined') module.exports = FP;
})(typeof window !== 'undefined' ? window : globalThis);
