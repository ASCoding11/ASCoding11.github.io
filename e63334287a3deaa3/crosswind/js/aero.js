/* Crosswind flight model: the air (CW.Air), the aircraft as a rigid body with wheels (CW.Craft) and the autopilot, which is also
   the test pilot (CW.Auto). No three.js and no page: Node runs it (tests/aero.test.mjs).
   Body: nose -z, right +x, up +y. omega: +x nose up, +y nose left, +z roll left. In the sums below p, q, r are the pilot's
   names: roll right, nose up, nose right. */
(function () {
  'use strict';
  const CW = (typeof window !== 'undefined' ? window : globalThis).CW, { clamp, lerp, smooth, wrap, wrap2, DEG, KT, TAU } = CW, G = CW.TUNING.g, RHO0 = CW.TUNING.rho0;

  // ---------------------------------------------------------------- vectors and turns, written into what is passed in
  const v3 = () => ({ x: 0, y: 0, z: 0 }), set = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
  // v turned by q (body to world); inv: the other way
  function turn(q, v, out, inv) {
    const s = inv ? -1 : 1, x = q.x * s, y = q.y * s, z = q.z * s, w = q.w, vx = v.x, vy = v.y, vz = v.z;
    const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
    return set(out, vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx);
  }
  // from heading, nose-up and bank to the right (three.js order YXZ)
  function attitude(q, hdg, pitch, bank) {
    const c1 = Math.cos(pitch / 2), s1 = Math.sin(pitch / 2), c2 = Math.cos(-hdg / 2), s2 = Math.sin(-hdg / 2), c3 = Math.cos(-bank / 2), s3 = Math.sin(-bank / 2);
    q.x = s1 * c2 * c3 + c1 * s2 * s3; q.y = c1 * s2 * c3 - s1 * c2 * s3; q.z = c1 * c2 * s3 - s1 * s2 * c3; q.w = c1 * c2 * c3 + s1 * s2 * s3; return q;
  }
  // air density and speed of sound at a height (the standard atmosphere)
  const atm = { rho: RHO0, sig: 1, a: 340 };
  function atmosphere(h) {
    const T = 288.15 - 0.0065 * clamp(h, -100, 11000); let p = 101325 * Math.pow(T / 288.15, 5.2559); if (h > 11000) p *= Math.exp(-(h - 11000) / 6341.6);
    atm.rho = p / (287.05 * T); atm.sig = atm.rho / RHO0; atm.a = Math.sqrt(1.4 * 287.05 * T); return atm;
  }

  // ---------------------------------------------------------------- the air
  const Air = CW.Air = {};
  let seeded = null; const ph = [];
  function phases(seed) { if (seeded === seed) return; seeded = seed; const r = CW.rand(seed * 7919 + 13); for (let i = 0; i < 24; i++) ph[i] = r() * TAU; }
  // a wobble between -1 and 1 with no mean: three sines that never line up
  const wob = (t, i, a, b, c) => (Math.sin(t * a + ph[i]) + Math.sin(t * b + ph[i + 1]) * 0.7 + Math.sin(t * c + ph[i + 2]) * 0.5) / 2.2;
  Air.wind = function (x, y, z, t, out) {
    const w = CW.wx; phases(w.seed); const ground = Math.max(0, CW.roughHeight(x, z)), h = Math.max(0, y - ground);
    const up = h < 10 ? 0.8 + 0.02 * h : 1 + 0.6 * clamp(Math.log(h / 10) / Math.log(60), 0, 1);
    const gust = w.gust ? w.gust * Math.max(0, wob(t + (x + z) * 0.002, 0, 0.71, 1.63, 0.37)) : 0, sp = w.wind * up + gust;
    out.x = -Math.sin(w.from) * sp; out.y = 0; out.z = Math.cos(w.from) * sp;
    if (w.turb > 0) {
      let a = w.turb * (1 + 0.5 * smooth(150, 800, ground) * (1 - smooth(100, 900, h))); if (w.cover > 0.5 && y > w.base && y < w.top) a *= 1.4;
      a *= 0.4 + 0.6 * smooth(0, 40, h);
      const s = t + (x * 0.011 + z * 0.017);
      out.x += 2.2 * a * wob(s, 3, 1.9, 3.1, 0.83); out.y += 1.7 * a * wob(s + y * 0.01, 6, 2.3, 4.3, 0.97) * smooth(2, 60, h); out.z += 2.2 * a * wob(s, 9, 1.7, 2.9, 0.77);
    }
    return out;
  };

  // ---------------------------------------------------------------- lift of one half wing at an angle of attack
  // the straight line, a rounded top at clMax, then (unless it may not stall) the fall to a flat plate
  function lift(alpha, c0, a, max, w, held) {
    const top = (max - c0) / a + w;                        // the angle of most lift
    if (alpha >= -0.19 && alpha <= top - 2 * w) return c0 + a * alpha;
    if (alpha < -0.19) { const low = c0 - a * 0.19; return alpha > -0.33 ? low : lerp(low, 1.1 * Math.sin(2 * alpha), smooth(0.33, 0.7, -alpha)); }
    if (alpha <= top) return max - a * (top - alpha) * (top - alpha) / (4 * w);
    if (held) return max;
    const after = lerp(max, max * 0.68, smooth(top, top + 0.09, alpha));
    return lerp(after, 1.1 * Math.sin(2 * alpha), smooth(top + 0.12, top + 0.5, alpha));
  }
  // a table by flap step, read at the flaps' real angle
  function byFlap(s, table, deg) { const f = s.flaps; for (let i = 1; i < f.length; i++) if (deg <= f[i]) return lerp(table[i - 1], table[i], (deg - f[i - 1]) / (f[i] - f[i - 1])); return table[f.length - 1]; }

  // full-power thrust at a true speed and height (N)
  function thrustMax(s, tas, sig, mach) {
    if (s.jet) return s.t0 * Math.pow(sig, 0.75) * Math.max(0.3, 1 - 1.1 * mach + 0.75 * mach * mach);
    return Math.max(0, s.t0 - s.tk * tas) * Math.max(0, (sig - 0.12) / 0.88);
  }
  // the jet's lever to fan speed, and fan speed to the share of thrust
  const n1Of = lever => 0.21 + 0.79 * Math.pow(lever, 1 / 1.5), shareOf = n1 => 0.035 + 0.965 * Math.pow(clamp((n1 - 0.21) / 0.79, 0, 1), 1.5);
  // drag a jet meets at high speed: thick air first (by the speed on the dial), then near the speed of sound
  const highDrag = (s, cas, mach) => s.jet ? 6 * Math.max(0, cas / 340 - 0.45) ** 2 + 14 * Math.max(0, mach - 0.79) ** 2 : 0;

  const TURN = 2;                 // m/s2, the hardest Easy turns on the ground: a wing stays well clear
  const ROLL = { asphalt: 0.018, gravel: 0.035, grass: 0.05, dirt: 0.05, sand: 0.14, rock: 0.09, snow: 0.05 };
  const GRIP = { asphalt: 1, gravel: 0.85, grass: 0.72, dirt: 0.7, sand: 0.8, rock: 0.8, snow: 0.3 };

  // ---------------------------------------------------------------- the aircraft
  CW.Craft = function (id, opts) {
    const s = CW.AIRCRAFT[id], easy = !opts || opts.assist !== 'realistic';
    const pos = v3(), vel = v3(), omega = v3(), quat = { x: 0, y: 0, z: 0, w: 1 };
    const controls = { pitch: 0, roll: 0, yaw: 0, throttle: 0, brake: 0, trim: 0, flaps: 0, gear: 1, spoilers: 0, reverse: false, parkBrake: false };
    const nW = s.gear.length, ne = s.engines;
    const out = { ias: 0, cas: 0, tas: 0, gs: 0, mach: 0, alt: 0, agl: 0, vs: 0, pitch: 0, bank: 0, hdg: 0, track: 0, aoa: 0, beta: 0, ball: 0, g: 1, turn: 0,
      rpm: [0, 0], n1: [0, 0], power: 0, flow: 0, oilT: 20, flapDeg: 0, gearPos: 1, spoiler: 0, ail: 0, elev: 0, rud: 0, stalled: false, buffet: 0, warn: false, shake: 0,
      onGround: false, wow: [false, false, false], legs: [0, 0, 0], steer: 0, surface: 'air', engines: new Array(ne).fill(true), lights: { nav: true, beacon: true, strobe: true, landing: false } };
    const c = { id, spec: s, assist: easy ? 'easy' : 'realistic', pos, quat, vel, omega, mass: s.mass, fuel: 100, crashed: null, apOn: false, asym: 0, controls, out };

    // the wheels: where each tyre is with its leg free (below its resting point), and springs that rest exactly there
    const wheels = s.gear.map(g => {
      const mz = s.gear.find(w => w.main).z, other = s.gear.find(w => !w.main), share = Math.abs(mz / (other.z - mz));
      const load = s.mass * G * (g.main ? (1 - share) / 2 : share);
      const d0 = g.main ? s.squat : s.squat * 0.7, k = load / d0;
      return { g, k, c: 2 * 0.65 * Math.sqrt(k * load / G), d0, comp: 0, on: false };
    });
    const base = Math.abs(s.gear[0].z - s.gear[1].z);
    const g0 = {}, w3 = v3(), air = v3(), rel = v3(), F = v3(), M = v3(), tmp = v3(), r3 = v3(), vp = v3(), nrm = v3(), fw = v3(), sd = v3(), gn = v3();
    const en = new Array(ne).fill(0.21), ep = new Array(ne).fill(0);      // each engine's fan speed and share of its thrust
    let lastFuel = 100, pf = 0, n1 = 0.21, gam = 0, stallOn = false, offT = 1, airT = 0, gustHold = 0, overG = 0, tick = 0, t = 0;
    let line = null, lastTouch = -100, bounces = 0, pend = null, wasFlaps = 0, wasGear = 1, wasPark = false, wasLight = false, wasEng = [true, true], lifted = true;

    c.crash = why => { if (c.crashed) return; c.crashed = why; CW.emit('crash', { why, x: pos.x, y: pos.y, z: pos.z }); };
    const broken = [];      // a failed engine stays failed until the next reset
    c.failEngine = n => { n = n || 0; broken[n] = true; if (out.engines[n]) { out.engines[n] = false; wasEng[n] = false; CW.emit('engine', { n, on: false }); } };
    c.setEngine = on => { let any = false; for (let i = 0; i < ne; i++) { out.engines[i] = !!on && !broken[i]; any = any || out.engines[i]; } return any || !on; };
    const running = () => { let n = 0; for (let i = 0; i < ne; i++) if (out.engines[i]) n++; return n / ne; };

    const groundAt = (env, x, z) => { env.ground(x, z, g0); return g0; };
    // how much of the usual induced drag is left this high over the ground (ground effect)
    const geOf = h => { const r = 16 * Math.max(0.6, h) / s.span; return r * r / (1 + r * r); };
    // the pitching moment that makes the trim speed: nothing to do at trim 0
    function cm0() { const q = 0.5 * RHO0 * (s.trimKt * KT) ** 2, cl = s.mass * G / (q * s.area); return -s.cma * (cl - s.cl0) / s.cla; }
    // thrust below the centre of mass lifts the nose a little (the jet's engines hang under the wing), Nm
    const thrustPitch = T => s.jet ? T * 0.7 : 0;

    /* put it somewhere and make it steady: on the ground, standing on its wheels; in the air, trimmed for the speed and slope asked,
       with the power found. p is what CW.place gives */
    c.reset = function (p, env) {
      c.crashed = null; c.apOn = false; c.mass = s.mass; c.fuel = 100; lastFuel = 100; t = 0; tick = 0;
      set(pos, p.x, p.y, p.z); set(vel, 0, 0, 0); set(omega, 0, 0, 0);
      controls.pitch = controls.roll = controls.yaw = controls.brake = controls.trim = controls.spoilers = 0; controls.reverse = false;
      controls.flaps = p.flaps || 0; controls.gear = p.gear === 0 && s.retract ? 0 : 1; controls.throttle = p.throttle || 0;
      const park = p.ground && p.field && Math.hypot(p.x - p.field.park.x, p.z - p.field.park.z) < 1; controls.parkBrake = !!park; if (p.ground) controls.throttle = 0;
      out.flapDeg = s.flaps[controls.flaps]; out.gearPos = controls.gear; out.spoiler = 0; out.engines.fill(true); broken.length = 0; out.oilT = p.ground ? 45 : 85;
      stallOn = false; out.stalled = out.warn = false; out.buffet = out.shake = 0; out.ball = out.turn = 0; gustHold = 0; overG = 0; line = null; lastTouch = -100; bounces = 0; pend = null;
      wasFlaps = controls.flaps; wasGear = controls.gear; wasPark = controls.parkBrake; wasLight = out.lights.landing; wasEng = [true, true];
      for (const w of wheels) { w.on = !!p.ground; w.comp = p.ground ? w.d0 : 0; }
      offT = p.ground ? 0 : 1; airT = p.ground ? 0 : 10; lifted = !p.ground; out.onGround = !!p.ground;
      if (p.ground) { attitude(quat, p.hdg, p.pitch, 0); gam = 0; pf = s.jet ? 0.035 : 0.03; }
      else {
        atmosphere(p.y); const ias = Math.max(p.speed, 1), tas = ias / Math.sqrt(atm.sig), gamma = Math.asin(clamp((p.climb || 0) / ias, -0.6, 0.6));
        const qS = 0.5 * atm.rho * tas * tas * s.area, W = c.mass * G, mach = tas / atm.a, c0 = s.cl0 + byFlap(s, s.flapCl, out.flapDeg), max = byFlap(s, s.clMax, out.flapDeg);
        let alpha = 0.05, T = 0; pf = 0.5;
        for (let i = 0; i < 20; i++) {
          const cl = (W * Math.cos(gamma) - T * Math.sin(alpha)) / qS; alpha = clamp((cl - c0) / s.cla, -0.12, (max - c0) / s.cla);
          const cd = s.cd0 + byFlap(s, s.flapCd, out.flapDeg) + s.cdGear * out.gearPos + s.k * cl * cl + highDrag(s, ias, mach) + s.cdWind * (1 - pf);
          T = (cd * qS + W * Math.sin(gamma)) / Math.cos(alpha);
          const full = thrustMax(s, tas, atm.sig, mach) || 1; pf = clamp(T / full, s.jet ? 0.035 : 0.03, 1); T = pf * full;
        }
        controls.throttle = s.jet ? clamp((pf - 0.035) / 0.965, 0, 1) : clamp((pf - 0.03) / 0.97, 0, 1);
        const cm = cm0() + s.cma * alpha + s.cmFlap * byFlap(s, s.flapCl, out.flapDeg) + thrustPitch(T) / (qS * s.chord);
        controls.trim = clamp(-cm / s.cmt, -1, 1);
        // on an approach it is crabbed so the track over the ground is the runway's
        let hdg = p.hdg; env.wind(pos.x, pos.y, pos.z, 0, w3); const k = easy ? 0.5 : 1; w3.x *= k; w3.y *= k; w3.z *= k;
        if (p.climb < 0) { const cross = w3.x * Math.cos(p.hdg) + w3.z * Math.sin(p.hdg); hdg = p.hdg - Math.asin(clamp(cross / tas, -0.5, 0.5)); }
        attitude(quat, hdg, gamma + alpha, 0);
        set(vel, Math.sin(hdg) * tas * Math.cos(gamma) + w3.x, tas * Math.sin(gamma) + w3.y, -Math.cos(hdg) * tas * Math.cos(gamma) + w3.z); gam = gamma;
      }
      n1 = s.jet ? n1Of(controls.throttle) : 0; en.fill(n1); ep.fill(pf); c.asym = 0;
      out.hdg = p.hdg; readouts(env); out.turn = 0; out.g = 1;
    };

    c.step = function (dt, env) {
      if (c.crashed || !(dt > 0)) return; t += dt; tick++;
      const k = controls, on = out.onGround;
      if (!isFinite(k.pitch + k.roll + k.yaw + k.throttle + k.trim + k.brake + k.spoilers)) { k.pitch = k.roll = k.yaw = k.throttle = k.trim = k.brake = k.spoilers = 0; }
      const cp = clamp(k.pitch, -1, 1), cr = clamp(k.roll, -1, 1), cy = clamp(k.yaw, -1, 1), thr = clamp(k.throttle, 0, 1), trim = clamp(k.trim, -1, 1);
      k.flaps = clamp(Math.round(k.flaps) || 0, 0, s.flaps.length - 1);
      if (!s.retract || (on && !k.gear)) k.gear = 1;          // the gear stays down on the ground

      // fuel and weight
      if (c.fuel !== lastFuel) { c.mass = s.mass - (100 - clamp(c.fuel, 0, 100)) / 100 * s.fuelCap; lastFuel = c.fuel; }
      // things that take time to move
      const toward = (v, to, rate) => v < to ? Math.min(to, v + rate * dt) : Math.max(to, v - rate * dt);
      out.flapDeg = toward(out.flapDeg, s.flaps[k.flaps], s.flapRate);
      if (s.retract) out.gearPos = toward(out.gearPos, k.gear ? 1 : 0, 1 / s.gearTime);
      const dump = s.jet && on && thr < 0.08 && out.gs > 30;          // the airliner's spoilers come up by themselves on landing
      out.spoiler = toward(out.spoiler, s.jet ? Math.max(clamp(k.spoilers, 0, 1), dump ? 1 : 0) : 0, 2);

      // the engines
      if (c.fuel <= 0) out.engines.fill(false);
      const run = running(), lever = run ? thr : 0;
      if (s.jet) {
        n1 = pf = 0;
        for (let i = 0; i < ne; i++) {
          const live = out.engines[i], want = live ? n1Of(lever) : 0.04; en[i] += (want - en[i]) * (1 - Math.exp(-dt / (s.spool * (want > en[i] ? (en[i] < 0.45 ? 1.35 : 0.7) : 1))));
          ep[i] = live ? shareOf(en[i]) : 0; n1 += en[i] / ne; pf += ep[i] / ne;
        }
      } else { const want = run ? 0.03 + 0.97 * lever : 0; pf += (want - pf) * (1 - Math.exp(-dt / s.spool)); ep[0] = pf; }

      // ---- the air past it
      env.wind(pos.x, pos.y, pos.z, t, w3); if (easy) { w3.x *= 0.5; w3.y *= 0.5; w3.z *= 0.5; }
      set(rel, vel.x - w3.x, vel.y - w3.y, vel.z - w3.z); turn(quat, rel, air, true);
      atmosphere(pos.y);
      const tas = Math.hypot(air.x, air.y, air.z), V = Math.max(tas, 0.01), ias = tas * Math.sqrt(atm.sig), mach = tas / atm.a;
      const alpha = tas > 1 ? Math.atan2(-air.y, -air.z) : 0, beta = tas > 1 ? Math.asin(clamp(air.x / V, -1, 1)) : 0, bm = clamp(beta, -0.5, 0.5) * smooth(2, 9, tas);
      const q = 0.5 * atm.rho * tas * tas, S = s.area, qS = q * S, qT = qS + (s.jet ? 0 : s.wash * pf * S), b = s.span;
      const p = -omega.z, qr = omega.x, r = -omega.y, Vd = Math.max(tas, 9), ph2 = p * b / (2 * Vd), qh = qr * s.chord / (2 * Vd), rh = r * b / (2 * Vd);

      turn(quat, set(tmp, 0, 0, -1), fw); turn(quat, set(tmp, 1, 0, 0), sd); turn(quat, set(tmp, 0, 1, 0), gn);
      const pitch = Math.asin(clamp(fw.y, -1, 1)), bank = Math.atan2(-sd.y, gn.y), h = pos.y - groundAt(env, pos.x, pos.z).h, wingH = h + s.wingY;

      // each engine's push along the nose; one off the middle also turns it
      let T = 0, asym = 0; const full = thrustMax(s, Math.max(0, -air.z), atm.sig, mach);
      for (let i = 0; i < ne; i++) { if (!out.engines[i]) continue; const Ti = ep[i] * full / ne * (s.jet && k.reverse && on ? -0.4 : 1); T += Ti; asym += s.engineAt[i].x * Ti; }
      // the rudder that would hold against it
      c.asym = asym && tas > 20 ? clamp(asym / (qT * b * s.cndr), -1, 1) : 0;

      // ---- the pilot's controls, and what Easy adds to them
      let elev = cp, ail = cr, rud = cy, xM = 0, xL = 0, xN = 0;
      if (!on) line = null;
      const c0 = s.cl0 + byFlap(s, s.flapCl, out.flapDeg), max = byFlap(s, s.clMax, out.flapDeg), top = (max - c0) / s.cla + s.round;
      const propYaw = s.jet ? 0 : s.pyaw * pf * clamp(1.15 - tas / 62, 0.12, 1) * smooth(1, 8, tas + 6 * pf);
      if (easy) {
        const fly = !on && tas > 8, held = c.apOn;
        if (fly) {
          // bank: no further than 45 degrees; level by itself when the stick is let go
          if (ail * bank > 0) ail *= 1 - smooth(28 * DEG, 43 * DEG, Math.abs(bank));
          if (Math.abs(bank) > 43 * DEG) xL -= s.I[2] * (4 * (bank - Math.sign(bank) * 43 * DEG) + 2 * p);
          if (!held && Math.abs(cr) < 0.04) ail += clamp(-0.9 * bank - 0.35 * p, -0.45, 0.45);
          // damps the slow rise and fall that follows a change of speed, hands off
          const gamNow = Math.asin(clamp(rel.y / V, -1, 1)); gam += (gamNow - gam) * (1 - Math.exp(-dt / 4));
          if (!held && Math.abs(cp) < 0.04) elev += clamp(-(gamNow - gam) * 2.6, -0.3, 0.3);
          // never past the buffet: the nose is pushed down first
          const lim = (0.83 * max - c0) / s.cla;
          if (alpha > lim - 0.05) { elev = Math.min(elev, lerp(1, 0.25, smooth(lim - 0.05, lim + 0.02, alpha))); if (alpha > lim) xM -= s.I[0] * (22 * (alpha - lim) + 2.5 * Math.max(0, qr)); }
          const up = s.jet ? 22 * DEG : 17 * DEG;
          if (pitch > up) { elev = Math.min(elev, 0); xM -= s.I[0] * (3 * (pitch - up) + qr); }
          if (pitch < -25 * DEG) { elev = Math.max(elev, 0); xM -= s.I[0] * (3 * (pitch + 25 * DEG) + qr); }
          if (out.g > 2.3 && elev > 0) elev *= Math.max(0, 1 - (out.g - 2.3) * 2);
          // feet: the rudder keeps the ball in the middle
          rud = clamp(rud + beta * 2.5 - r * 0.25 + Math.sin(bank) * G / Vd * 0.6 + propYaw / Math.max(qT * b * s.cndr, propYaw * 2, 1) - s.cnda * ail / s.cndr + c.asym, -1, 1);
          if (ias > s.v.ne * 0.98) xM += s.I[0] * 0.6 * smooth(s.v.ne * 0.98, s.v.ne * 1.06, ias);
        } else if (on) {
          // straight on the ground: holds the turn the pedals ask for, so no ground loop
          let want = clamp(cy * 0.4 * clamp(out.gs / 7, 0, 1) * (1 - 0.65 * smooth(8, 30, out.gs)), -TURN / Math.max(out.gs, 1), TURN / Math.max(out.gs, 1));
          // pedals let go while rolling: it keeps the line it was on, against the propeller and the wind
          if (held || Math.abs(cy) > 0.04 || out.gs < 2) line = null; else { if (line === null) line = out.hdg; want = clamp(wrap(line - out.hdg) * 1.4, -0.12, 0.12); }
          if (out.gs > 0.5) { xN += s.I[1] * 3.2 * (want - r); rud = clamp(rud * (1 - smooth(5, 13, out.gs)) + (want - r) * 2.5 + (line === null ? 0 : propYaw / Math.max(qT * b * s.cndr, propYaw * 2, 1)) + c.asym, -1, 1); }
          if (s.tail && pitch < -2 * DEG) xM -= s.I[0] * (12 * (pitch + 2 * DEG) + 4 * qr);
          ail = clamp(ail - 1.5 * bank, -1, 1);
        }
      }
      elev = clamp(elev, -1, 1); ail = clamp(ail, -1, 1);
      out.ail = ail; out.elev = elev; out.rud = rud;

      // ---- forces and moments of the air
      const ge = geOf(wingH), yb = 0.22 * b;
      const dy = tas > 3 ? p * yb / Vd : 0, spin = tas > 3 ? r * yb / Vd * smooth(top - 0.05, top + 0.05, alpha) * (easy ? 0 : 1.2) : 0, drop = easy ? 0 : 0.006 * smooth(top - 0.04, top, alpha);
      const clL = lift(alpha - dy - spin, c0, s.cla, max, s.round, easy), clR = lift(alpha + dy + spin + drop, c0, s.cla, max, s.round, easy);
      const spoil = out.spoiler;
      const cl = ((clL + clR) / 2 * (1 + 0.09 * (1 - ge)) + 0.07 * elev) * (1 - (s.clSpoil || 0) * spoil * (on ? 1.4 : 0.6));
      const past = smooth(top - 0.02, top + 0.2, Math.abs(alpha));
      let cd = s.cd0 + byFlap(s, s.flapCd, out.flapDeg) + s.cdGear * out.gearPos + (s.cdSpoil || 0) * spoil + s.k * cl * cl * (0.25 + 0.75 * ge) * (1 - past * 0.7)
        + s.cdWind * (1 - pf) + highDrag(s, ias, mach) + 0.35 * beta * beta + past * (0.08 + 1.3 * Math.sin(alpha) ** 2);
      if (easy && ias > s.v.ne) cd += 0.5 * (ias / s.v.ne - 1);
      // lift square to the airflow, in the plane of the fuselage; drag against it; the side of the fuselage against a slip
      turn(quat, set(tmp, 0, Math.cos(alpha), -Math.sin(alpha)), F);
      let lx = F.x, ly = F.y, lz = F.z;
      const L = cl * qS;
      if (tas > 0.5) { const d = (lx * rel.x + ly * rel.y + lz * rel.z) / (tas * tas); lx -= rel.x * d; ly -= rel.y * d; lz -= rel.z * d; }
      const D = cd * qS / V;
      let fx = -rel.x * D, fy = -rel.y * D, fz = -rel.z * D;
      const Y = s.cyb * clamp(beta, -0.6, 0.6) * qS; fx += sd.x * Y; fy += sd.y * Y; fz += sd.z * Y;
      // thrust along the nose
      fx += fw.x * T; fy += fw.y * T; fz += fw.z * T;
      out.flow = run ? s.flow * (s.jet ? 0.12 * run + 0.88 * pf : 0.15 + 0.85 * pf) : 0;
      c.mass -= out.flow * dt; c.fuel = Math.max(0, c.fuel - out.flow * dt / s.fuelCap * 100); lastFuel = c.fuel;

      const am = clamp(alpha, -0.45, 0.45);
      let Cm = cm0() + s.cma * am + s.cmFlap * byFlap(s, s.flapCl, out.flapDeg) + s.cmt * trim - 0.04 * spoil;
      if (!easy) Cm -= 0.22 * smooth(top - 0.02, top + 0.07, alpha);       // the break: the nose drops
      Cm = lerp(Cm, clamp(-Math.sin(alpha) * 0.6, -0.6, 0.6), smooth(0.45, 0.6, Math.abs(alpha)));
      const Mp = qS * s.chord * Cm + qT * s.chord * (s.cme * elev + s.cmq * qh) + thrustPitch(T) * smooth(0, 30, tas) + xM - s.I[0] * 0.04 * qr;
      // a little damping that does not need air (above and here), so nothing spins for ever
      const Lr = qS * b * (s.clb * bm + s.clr * rh + s.clda * ail * (1 - 0.6 * past)) + (clL - clR) * qS / 2 * yb + xL - s.I[2] * 0.04 * p;
      const Nr = qS * b * (s.cnb * bm + s.cnr * rh + s.cnp * ph2 + s.cnda * ail) + qT * b * s.cndr * rud - propYaw - asym + xN - s.I[1] * 0.04 * r;

      // ---- the wheels
      let gx = 0, gy = 0, gz = 0, mx = 0, my = 0, mz = 0, touching = 0, hit = 0, surf = 'air', rough = 0;
      // Easy turns the wheel no further than the aircraft can take at this speed
      let reach = s.steer * (1 - 0.82 * smooth(6, 30, out.gs)); if (easy) reach = Math.min(reach, Math.atan(TURN * base / Math.max(out.gs * out.gs, 1)));
      const steerAng = cy * reach; out.steer = s.tail ? -steerAng : steerAng;
      const wet = CW.wx.rain > 0.3 ? 0.75 : 1;
      for (let i = 0; i < nW; i++) {
        const w = wheels[i], g = w.g; let comp = 0;
        if (out.gearPos > 0.9 && h < s.len) {
          // the tyre's lowest point with the leg free
          turn(quat, set(tmp, g.x, g.y - w.d0, g.z), r3);
          const gr = groundAt(env, pos.x + r3.x, pos.z + r3.z), pen = gr.h - (pos.y + r3.y);
          if (pen > 0) {
            if (gr.surface === 'water') { c.crash('water'); return; }
            surf = gr.surface; set(nrm, gr.nx, gr.ny, gr.nz); comp = pen * nrm.y;
            // the contact point's velocity
            turn(quat, omega, tmp); vp.x = vel.x + tmp.y * r3.z - tmp.z * r3.y; vp.y = vel.y + tmp.z * r3.x - tmp.x * r3.z; vp.z = vel.z + tmp.x * r3.y - tmp.y * r3.x;
            const vn = vp.x * nrm.x + vp.y * nrm.y + vp.z * nrm.z;
            if (!w.on && !on) hit = Math.max(hit, -(vel.x * nrm.x + vel.y * nrm.y + vel.z * nrm.z));
            let N = w.k * Math.min(comp, w.d0 * 3.2) + w.k * 4 * Math.max(0, comp - w.d0 * 2.6) - w.c * (vn < 0 ? 1 : 0.6) * vn;
            N = clamp(N, 0, s.mass * G * 6);
            // which way the wheel rolls, on the ground's own slope
            const a = g.steer ? out.steer : 0, ca = Math.cos(a), sa = Math.sin(a);
            let ux = fw.x * ca + sd.x * sa, uy = fw.y * ca + sd.y * sa, uz = fw.z * ca + sd.z * sa;
            const un = ux * nrm.x + uy * nrm.y + uz * nrm.z; ux -= nrm.x * un; uy -= nrm.y * un; uz -= nrm.z * un; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
            const rx = uy * nrm.z - uz * nrm.y, ry = uz * nrm.x - ux * nrm.z, rz = ux * nrm.y - uy * nrm.x;      // to the wheel's right
            const vl = vp.x * ux + vp.y * uy + vp.z * uz, vs = vp.x * rx + vp.y * ry + vp.z * rz;
            const brake = g.main ? (k.parkBrake ? 1 : clamp(k.brake, 0, 1)) : 0;
            let bmu = s.brakeMu * brake * (GRIP[surf] || 0.8) * wet; if (easy && s.tail) bmu = Math.min(bmu, 0.2);
            const fl = -N * ((ROLL[surf] || 0.05) + bmu) * clamp(vl / 0.06, -1, 1);
            const gmu = (GRIP[surf] || 0.8) * wet * 0.85, fs = -N * clamp(7 * Math.atan(vs / Math.max(Math.abs(vl), 1.6)), -gmu, gmu);
            const Fx = nrm.x * N + ux * fl + rx * fs, Fy = nrm.y * N + uy * fl + ry * fs, Fz = nrm.z * N + uz * fl + rz * fs;
            gx += Fx; gy += Fy; gz += Fz;
            mx += r3.y * Fz - r3.z * Fy; my += r3.z * Fx - r3.x * Fz; mz += r3.x * Fy - r3.y * Fx;
            touching++; if (surf !== 'asphalt') rough = Math.max(rough, surf === 'gravel' ? 0.35 : 0.6);
          }
        }
        w.comp = comp; w.on = comp > 0; out.wow[i] = w.on; out.legs[i] = w.on ? comp - w.d0 : -w.d0 * out.gearPos;
      }
      // the wheels' moment, from world into body axes
      turn(quat, set(tmp, mx, my, mz), M, true);
      const Mx = Mp + M.x, My = -Nr + M.y, Mz = -Lr + M.z;

      // ---- move. Lift only turns the path (done as a turn, so it adds no speed); everything else adds; then gravity
      const m = c.mass;
      let vx = rel.x + lx * L / m * dt, vy = rel.y + ly * L / m * dt, vz = rel.z + lz * L / m * dt;
      const nv = Math.hypot(vx, vy, vz); if (nv > 0.01 && tas > 0.5) { const f = tas / nv; vx *= f; vy *= f; vz *= f; }
      const ax = (fx + gx) / m, ay = (fy + gy) / m, az = (fz + gz) / m;
      vel.x = vx + w3.x + ax * dt; vel.y = vy + w3.y + (ay - G) * dt; vel.z = vz + w3.z + az * dt;
      // what the pilot feels
      const sx = ax + lx * L / m, sy = ay + ly * L / m, sz = az + lz * L / m;
      out.g = clamp((sx * gn.x + sy * gn.y + sz * gn.z) / G, -19, 19);
      out.ball += (clamp(-(sx * sd.x + sy * sd.y + sz * sd.z) / G * 6, -1, 1) - out.ball) * (1 - Math.exp(-dt * 6));

      const scale = m / s.mass, Ix = s.I[0] * scale, Iy = s.I[1] * scale, Iz = s.I[2] * scale, ox = omega.x, oy = omega.y, oz = omega.z;
      omega.x = clamp(ox + (Mx - (Iz - Iy) * oy * oz) / Ix * dt, -7, 7); omega.y = clamp(oy + (My - (Ix - Iz) * oz * ox) / Iy * dt, -7, 7); omega.z = clamp(oz + (Mz - (Iy - Ix) * ox * oy) / Iz * dt, -7, 7);
      // standing still with the brake on, or idling: it does not creep
      if (touching === nW && thr < (k.parkBrake ? 0.3 : 0.02) && Math.hypot(vel.x, vel.z) < (k.parkBrake ? 0.5 : 0.04) && Math.hypot(w3.x, w3.z) < 16) {
        vel.x = vel.z = 0; omega.y = 0; if (Math.abs(vel.y) < 0.004) vel.y = 0; if (Math.abs(omega.x) < 0.002) omega.x = 0; if (Math.abs(omega.z) < 0.002) omega.z = 0;
      }
      const qx = quat.x, qy = quat.y, qz = quat.z, qw = quat.w, hx = omega.x * dt / 2, hy = omega.y * dt / 2, hz = omega.z * dt / 2;
      quat.x += qw * hx + qy * hz - qz * hy; quat.y += qw * hy + qz * hx - qx * hz; quat.z += qw * hz + qx * hy - qy * hx; quat.w -= qx * hx + qy * hy + qz * hz;
      const ql = Math.hypot(quat.x, quat.y, quat.z, quat.w); quat.x /= ql; quat.y /= ql; quat.z /= ql; quat.w /= ql;
      pos.x += vel.x * dt; pos.y += vel.y * dt; pos.z += vel.z * dt;

      // ---- what happened
      const wasOn = out.onGround; out.onGround = touching > 0; out.surface = touching ? surf : 'air';
      if (!touching) { offT += dt; airT += dt; if (!lifted && offT > 0.4) { lifted = true; CW.emit('liftoff', { x: pos.x, z: pos.z, hdg: out.hdg, ias: out.ias }); } }
      if (hit > (easy ? s.crashVsEasy : s.crashVs)) { c.crash('hard'); return; }
      if (touching && !wasOn) {
        if (airT > 0.4 || (t - lastTouch < 6 && airT > 0.15)) {
          bounces = t - lastTouch < 6 ? Math.min(2, bounces + 1) : 0; lastTouch = t;
          const gs = Math.hypot(vel.x, vel.z);
          pend = { at: t + 0.2, e: { vs: -Math.max(0, hit), gs, ias, pitch, bank, crab: gs > 3 ? wrap(out.hdg - out.track) : 0, g: 1, x: pos.x, z: pos.z, hdg: out.hdg, bounce: bounces } };
        }
        airT = 0;
      }
      if (touching) { offT = 0; lifted = false; }
      if (pend) { pend.e.g = Math.max(pend.e.g, out.g); if (t >= pend.at) { CW.emit('touchdown', pend.e); pend = null; } }

      strikes(env, h);
      if (c.crashed) return;
      if (ias > s.v.ne * 1.1) { c.crash('overspeed'); return; }
      overG = !out.onGround && (out.g > s.gLimit[0] || out.g < s.gLimit[1]) ? overG + dt : 0; if (overG > 0.15) { c.crash('overload'); return; }

      // stall, warning and shake
      const flying = !easy && !out.onGround && tas > 6, now = flying && alpha > top + (stallOn ? -0.03 : 0.004);
      if (now !== stallOn) { stallOn = now; CW.emit('stall', { on: now }); }
      out.stalled = stallOn;
      const air2 = !out.onGround && tas > 8;
      out.buffet = air2 ? smooth((s.buffetAt * max - c0) / s.cla, top, alpha) : 0;
      out.warn = air2 && alpha > ((s.buffetAt - 0.03) * max - c0) / s.cla;
      gustHold += (Math.min(1, CW.wx.turb) * 0.45 * (out.onGround ? 0 : 1) - gustHold) * dt;
      out.shake = clamp(out.buffet * 0.8 + (stallOn ? 0.4 : 0) + gustHold * (0.5 + 0.5 * Math.sin(t * 7.3) * Math.sin(t * 2.1)) + rough * smooth(1, 20, out.gs) + (spoil && !out.onGround ? 0.15 : 0), 0, 1);
      out.oilT += ((run ? 75 + 20 * pf : 20) - out.oilT) * dt / 180;

      readouts(env);
      changes();
    };

    // the parts that must not touch anything
    const KINDS = ['nose', 'tail', 'wing', 'belly', 'top'];
    function strikes(env, h) {
      if (h < s.len) {
        const give = easy ? 0.2 : 0.02;
        for (let j = 0; j < KINDS.length; j++) {
          const kind = KINDS[j], list = s.strikes[kind];
          for (let i = 0; i < list.length; i++) {
            const pt = list[i]; turn(quat, set(tmp, pt[0], pt[1], pt[2]), r3); const gr = groundAt(env, pos.x + r3.x, pos.z + r3.z);
            if (pos.y + r3.y < gr.h - give) {
              c.crash(gr.surface === 'water' ? 'water' : kind === 'top' ? 'terrain' : kind === 'belly' ? (out.gearPos < 0.9 ? 'gear' : (vel.y < -4 ? 'hard' : 'terrain')) : kind); return;
            }
          }
        }
        const gr = groundAt(env, pos.x, pos.z); if (pos.y < gr.h + 0.25) { c.crash(gr.surface === 'water' ? 'water' : 'terrain'); return; }
      }
      if (tick % 4 === 0 && h < 300 && env.obstacle) {
        for (let i = 0; i < 4; i++) {
          const pt = i === 0 ? s.strikes.nose[0] : i === 1 ? s.strikes.tail[0] : s.strikes.wing[i - 2]; turn(quat, set(tmp, pt[0], pt[1], pt[2]), r3);
          if (env.obstacle(pos.x + r3.x, pos.y + r3.y, pos.z + r3.z)) { c.crash('obstacle'); return; }
        }
      }
    }

    function readouts(env) {
      env.wind(pos.x, pos.y, pos.z, t, w3); const k = easy ? 0.5 : 1;
      set(rel, vel.x - w3.x * k, vel.y - w3.y * k, vel.z - w3.z * k); turn(quat, rel, air, true); atmosphere(pos.y);
      const tas = Math.hypot(air.x, air.y, air.z);
      out.tas = tas; out.ias = out.cas = tas * Math.sqrt(atm.sig); out.mach = tas / atm.a; out.gs = Math.hypot(vel.x, vel.z);
      out.aoa = tas > 1 ? Math.atan2(-air.y, -air.z) : 0; out.beta = tas > 1 ? Math.asin(clamp(air.x / tas, -1, 1)) : 0;
      turn(quat, set(tmp, 0, 0, -1), fw); turn(quat, set(tmp, 1, 0, 0), sd); turn(quat, set(tmp, 0, 1, 0), gn);
      out.pitch = Math.asin(clamp(fw.y, -1, 1)); out.bank = Math.atan2(-sd.y, gn.y);
      const hd = Math.hypot(fw.x, fw.z) > 0.02 ? wrap2(Math.atan2(fw.x, -fw.z)) : out.hdg;
      const dh = wrap(hd - out.hdg); out.turn += (clamp(dh * 120, -1, 1) - out.turn) * 0.04; out.hdg = hd;
      out.track = out.gs > 1 ? wrap2(Math.atan2(vel.x, -vel.z)) : hd;
      env.ground(pos.x, pos.z, g0); out.alt = pos.y; out.agl = pos.y - g0.h - s.cgH; out.vs = vel.y;
      out.power = s.jet ? pf : pf * Math.max(0, (atm.sig - 0.12) / 0.88);       // of rated power
      for (let i = 0; i < ne; i++) {
        if (s.jet) { out.n1[i] = out.engines[i] ? en[i] : Math.max(en[i], Math.min(0.15, tas / 600)); out.rpm[i] = out.n1[i] * 5000; }
        else out.rpm[i] = out.engines[i] ? (s.rpmIdle + (s.rpmMax - s.rpmIdle) * clamp((pf - 0.03) / 0.97, 0, 1) * (0.88 + 0.12 * clamp(tas / 60, 0, 1))) : clamp((tas - 20) * 25, 0, 1000);
      }
    }
    function changes() {
      if (controls.flaps !== wasFlaps) { wasFlaps = controls.flaps; CW.emit('flaps', { step: wasFlaps }); }
      if (controls.gear !== wasGear) { wasGear = controls.gear; CW.emit('gear', { down: !!wasGear }); }
      if (controls.parkBrake !== wasPark) { wasPark = controls.parkBrake; CW.emit('parkBrake', { on: wasPark }); }
      if (out.lights.landing !== wasLight) { wasLight = out.lights.landing; CW.emit('lights', { on: wasLight }); }
      for (let i = 0; i < ne; i++) if (out.engines[i] !== wasEng[i]) { wasEng[i] = out.engines[i]; CW.emit('engine', { n: i, on: wasEng[i] }); }
    }
    return c;
  };

  // ---------------------------------------------------------------- the autopilot, which is also the test pilot. It only moves controls
  CW.Auto = function (c) {
    const s = c.spec, o = c.out, k = c.controls, nq = {};
    let phase = 'hold', iTh = 0, iThr = 0, iHdg = 0, pitchC = 0, thrC = 0;
    const A = { on: false, mode: {}, phase: () => phase };
    A.engage = function (t) {
      t = t || {};
      const m = A.mode = { nav: t.nav || null, end: t.end || null, hdg: t.hdg != null ? t.hdg : o.hdg, alt: t.alt != null ? t.alt : (t.vs != null ? null : o.alt), vs: t.vs != null ? t.vs : null, spd: t.spd != null ? t.spd : Math.max(o.ias, s.v.ref) };
      if (m.nav && !m.end) m.end = CW.nav.best(c.pos, o.hdg, m.nav === 'ils');
      if (m.nav && !m.end) m.nav = null;
      if (m.nav === 'takeoff') { if (t.alt == null) m.alt = m.end.elev + (s.jet ? 900 : 300); if (t.hdg == null) m.hdg = m.end.hdg; if (t.spd == null) m.spd = s.climbKt * KT; phase = o.onGround ? 'roll' : 'climb'; }
      else if (m.nav) { if (t.spd == null) m.spd = s.appKt * KT; phase = 'approach'; }
      else phase = 'hold';
      iTh = o.pitch - Math.asin(clamp(o.vs / Math.max(o.tas, 20), -0.4, 0.4)); iThr = k.throttle; iHdg = 0; pitchC = o.pitch; thrC = k.throttle;
      A.on = true; c.apOn = true; CW.emit('autopilot', { on: true });
    };
    A.off = function (why) { if (!A.on) return; A.on = false; c.apOn = false; CW.emit('autopilot', { on: false, why: why || 'off' }); };

    // aileron for a bank
    function bankTo(want) { k.roll = clamp((want - o.bank) * (s.jet ? 4 : 2.6) + c.omega.z * (s.jet ? 2.5 : 0.8), -1, 1); }
    function pitchTo(want, dt) {
      const gain = clamp((s.v.app / Math.max(o.ias, 15)) ** 2, 0.3, 1.6);
      k.pitch = clamp(((want - o.pitch) * (s.jet ? 6 : 4) - c.omega.x * (s.jet ? 5 : 1.6)) * gain, -1, 1);
      if (!o.onGround) k.trim = clamp(k.trim + k.pitch * 0.25 * dt, -1, 1);       // wind the wheel so the stick can rest
    }
    // the nose for a climb rate
    function vsTo(want, dt, lo, hi) {
      // the stall speed as it is now: weight and flaps
      const V = Math.max(o.tas, 20), e = (want - o.vs) / V, slow = 1.15 * Math.sqrt(2 * c.mass * G / (RHO0 * s.area * byFlap(s, s.clMax, o.flapDeg)));
      iTh = clamp(iTh + e * (s.jet ? 0.35 : 0.5) * dt, -0.2, 0.25);
      let th = iTh + Math.asin(clamp(want / V, -0.4, 0.4)) + e * 1.1;
      // never pull into the stall, never dive away
      th = clamp(th, lo != null ? lo : -0.2, hi != null ? hi : 0.28); if (o.ias < slow) th = Math.min(th, o.pitch - (slow - o.ias) * 0.02);
      pitchC += clamp(th - pitchC, -0.15 * dt, 0.15 * dt); pitchTo(pitchC, dt);
    }
    function speed(want, dt, lo, hi) {
      const e = want - o.ias; iThr = clamp(iThr + e * (s.jet ? 0.012 : 0.022) * dt, lo || 0, hi != null ? hi : 1);
      thrC = clamp(iThr + e * (s.jet ? 0.05 : 0.07), lo || 0, hi != null ? hi : 1); k.throttle = thrC;
    }
    // rudder in flight: the ball in the middle (Easy does this itself)
    function coordinate() { k.yaw = c.assist === 'realistic' ? clamp(o.beta * 4 + c.omega.y * 0.6 + Math.sin(o.bank) * G / Math.max(o.tas, 20) * 1.5 + (s.jet ? 0 : 0.3 * o.power * clamp(1.1 - o.tas / 62, 0.05, 1)) + c.asym, -1, 1) : 0; }
    function heading(want, max, dt, track) {
      const e = wrap(want - (track ? o.track : o.hdg)); iHdg = Math.abs(e) < 0.15 ? clamp(iHdg + e * 0.08 * dt, -0.08, 0.08) : iHdg * 0.99;
      bankTo(clamp(e * 1.6 + iHdg * 2, -max, max)); coordinate();
    }
    // along the middle of the runway, on the ground
    function steer(end) {
      const want = end.hdg - clamp(nq.across * (s.jet ? 0.006 : 0.02), -0.12, 0.12), e = wrap(want - o.hdg), trk = o.gs > 3 ? wrap(end.hdg - o.track) : 0;
      k.yaw = clamp(e * (s.jet ? 3 : 4) + c.omega.y * (s.jet ? 4 : 2.2) + trk * 1.5 + (s.jet || phase !== 'roll' ? 0 : 0.2 * o.power) + (c.assist === 'realistic' ? c.asym : 0), -1, 1);
    }
    // the stick held into a crosswind while rolling
    function intoWind(end) { const w = CW.wx, cross = Math.sin(w.from - end.hdg) * w.wind; k.roll = clamp(cross * 0.12 * (1 - smooth(20, 70, o.ias) * 0.6) - o.bank * 2, -1, 1); }

    A.step = function (dt) {
      if (!A.on || c.crashed) return; const m = A.mode, end = m.end;
      if (end) CW.nav.approach(c.pos, end, nq);
      if (m.nav === 'takeoff') return takeoff(m, end, dt);
      if (m.nav) return approach(m, end, dt);
      // hold what was asked
      heading(m.hdg, s.turn, dt);
      const climb = s.jet ? 12 : 3.5, vs = m.alt != null ? clamp((m.alt - o.alt) * 0.12, -climb, climb * (m.spd > o.ias + 3 ? 0.3 : 1)) : m.vs || 0;
      vsTo(vs, dt); speed(m.spd, dt); k.brake = 0; k.parkBrake = false;
    };

    function takeoff(m, end, dt) {
      if (phase === 'roll') {
        k.parkBrake = false; k.brake = 0; k.flaps = s.toFlap; k.gear = 1; k.trim = 0; if (!o.engines[0]) c.setEngine(true);
        thrC = Math.min(1, thrC + dt * 0.45); k.throttle = thrC; steer(end); intoWind(end);
        const vr = s.liftKt * KT;
        if (s.tail) {      // lift the tail with a little forward stick, then fly off level
          if (o.ias < vr * 0.45) k.pitch = 0.2; else if (o.ias < vr) pitchTo(4 * DEG, dt); else pitchTo(s.pitchTo, dt);
        } else if (o.ias < vr) k.pitch = s.jet ? 0 : 0.12; else pitchTo(Math.min(s.pitchTo, o.pitch + 3.2 * DEG), dt);
        if (!o.onGround && o.agl > 2) { phase = 'climb'; pitchC = o.pitch; iTh = 0.05; iThr = 1; }
        return;
      }
      const agl = o.agl; k.throttle = thrC = Math.min(1, thrC + dt); k.brake = 0;
      if (s.retract && agl > 15 && o.vs > 1) k.gear = 0;
      if (agl > (s.jet ? 250 : 90) && o.ias > s.v.s1 * 1.2) k.flaps = 0;
      const want = k.flaps ? s.climbKt * KT : m.spd;
      const lo = 3 * DEG, hi = s.jet ? (agl < 12 ? 10.5 * DEG : 17 * DEG) : 13 * DEG;
      // fly the speed with the nose while climbing
      if (o.alt < m.alt - 25) { pitchC = clamp(pitchC + (o.ias - want) * 0.012 * dt, lo, hi); pitchTo(clamp(pitchC + (o.ias - want) * 0.012, agl < 10 ? 6 * DEG : lo, hi), dt); iTh = o.pitch - 0.05; iThr = 1; }
      else { vsTo(clamp((m.alt - o.alt) * 0.12, -3, s.jet ? 10 : 3), dt); speed(s.jet ? Math.max(m.spd, 100) : s.v.cruise * 0.85, dt); thrC = k.throttle; }
      if (agl < 30) { bankTo(clamp(wrap(end.hdg - o.track) * 0.6, -5 * DEG, 5 * DEG)); coordinate(); }
      else heading(m.hdg, 20 * DEG, dt, o.alt < end.elev + 150);
    }

    function approach(m, end, dt) {
      const jet = s.jet;
      // where the runway's middle line is, and how fast we are leaving it
      const across = nq.across, vr = c.vel.x * Math.cos(end.hdg) + c.vel.z * Math.sin(end.hdg);
      if (phase !== 'rollout' && o.onGround && o.agl < 0.4) phase = 'rollout';
      if (phase === 'rollout') {
        k.throttle = thrC = 0; k.reverse = jet && o.gs > 35; k.spoilers = jet ? 1 : 0; steer(end); intoWind(end);
        k.trim = 0;
        // a taildragger is pinned on while it can still fly, then the stick comes right back to hold the tail down
        if (s.tail) { const fast = o.gs > s.v.s0 * 0.82; k.pitch = fast ? clamp((o.pitch - 9 * DEG) * -1, -0.15, 0.1) : 1; k.brake = fast ? 0.55 : 1; }
        else { k.pitch = jet ? (o.pitch > 1.5 * DEG ? -0.15 : 0) : (o.gs > 16 ? 0 : 0.3); k.brake = jet ? 0.85 : 1; }
        if (o.gs < 1) { k.parkBrake = true; k.brake = 0; k.reverse = false; k.spoilers = 0; }
        return;
      }
      if (m.nav !== 'ils' || o.agl < 600) { k.gear = 1; if (o.ias < s.v.fe) k.flaps = s.ldFlap; }
      const low = o.agl, gsSpeed = Math.max(o.gs, 15), f = CW.FIELDS[end.field], up = (end.i ? -1 : 1) * f.rise / f.len, want = end.aimElev + nq.dist * Math.tan(end.gs) + s.cgH;
      // an uphill strip rises to meet you: flare sooner and fly its slope
      // (the airliner starts sooner when it is coming down fast, as it does with the wind behind)
      const flare = s.flareH * (1 + up * 12) * (jet ? clamp(gsSpeed * Math.tan(end.gs) / 3.5, 1, 1.3) * 0.86 : 1);
      if (low > flare || nq.toThr > 120) {
        phase = 'approach';
        const vs = -gsSpeed * Math.tan(end.gs) + clamp((want - c.pos.y) * (jet ? 0.16 : 0.22), -3, 3.5);
        vsTo(vs, dt, -12 * DEG, 12 * DEG);
        speed(m.spd, dt, 0, jet ? 0.9 : 1);
        // fly the track that closes on the middle line
        const cut = Math.atan(across / clamp(nq.toThr * 0.35 + 250, 250, 1400)), track = end.hdg - clamp(cut, -35 * DEG, 35 * DEG);
        const e = wrap(track - o.track), bmax = low < 30 ? 10 * DEG : 25 * DEG;
        iHdg = Math.abs(e) < 0.12 ? clamp(iHdg + e * 0.12 * dt, -0.1, 0.1) : iHdg * 0.99;
        bankTo(clamp(e * 2.2 + iHdg - vr * 0.008, -bmax, bmax)); coordinate();
      } else {
        phase = 'flare';
        // hold the sink to what is left of the height, the power coming off
        const sink = gsSpeed * up - (jet ? clamp(0.42 + low * 0.28, 0.42, 3.4) : clamp(0.25 + low * 0.33, 0.3, 2.4));
        // a heavy aircraft answers late: judge by where the sink will be in a moment, not where it is
        const V = Math.max(o.tas, 20), lead = jet ? clamp((o.g * Math.cos(o.bank) - 1) * G, -2, 2) * 0.3 : 0, e = sink - o.vs - lead;
        iTh = clamp(iTh + e / V * (jet ? 2 : 2.2) * dt, -0.1, 0.3);
        const th = clamp(iTh + e / V * (jet ? 5.6 : 3.2) + up, -3 * DEG, s.pitchFlare + Math.atan(up));
        pitchC += clamp(Math.max(th, pitchC - 0.02) - pitchC, (jet ? -0.045 : -0.05) * dt, (jet ? 0.19 : 0.14) * dt); pitchTo(pitchC, dt);
        k.throttle = thrC = Math.max(0, thrC - dt * (jet ? (low < flare * 0.17 ? 0.9 : 0) : low < flare * 0.6 ? 0.9 : 0.25) * (up > 0.02 && low > 1.5 ? 0.3 : 1));
        // nose along the runway with the feet, the low wing holds it against the wind
        const k2 = smooth(flare, flare * 0.3, low), bmax = (jet ? 5 : 8) * DEG;
        iHdg = clamp(iHdg - (vr * 0.02 + across * 0.002) * dt, -0.08, 0.08);
        bankTo(clamp(-vr * 0.05 - across * 0.008 + iHdg, -bmax, bmax));
        k.yaw = clamp(wrap(end.hdg - o.hdg) * 4 * k2 + c.omega.y * 2 + (c.assist === 'realistic' ? c.asym : 0), -1, 1);
      }
    }
    return A;
  };
})();
