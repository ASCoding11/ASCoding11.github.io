/*
 * Slide Squad: racing. You and five rivals, laps, places, contact and a boost that sliding fills. No drawing in here, and it
 * runs in node for the checks: the screen calls step() at the game's fixed 120 a second and reads what it needs back.
 *
 * Rivals drive the very same cars and tyres as you, through DR.step, on the same circuit (DR.raceOf). They only turn a
 * wheel and press pedals. How strong they are is settled on the grid: nobody is ever sped up for being behind.
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis, DR = root.DR, { DT, G, RAD, clamp, lerp, smooth, wrap, rand, hash } = DR;

  const RACE = {
    levels: [
      { id: 'rookie', n: 'Rookie', k: 1, about: 'They brake early and miss a few. A good first race.' },
      { id: 'pro', n: 'Pro', k: 1.6, about: 'Tidy, quick, and they know what the boost is for.' },
      { id: 'ace', n: 'Ace', k: 2.4, about: 'Hardly a foot wrong. Slide well or watch them go.' }
    ],
    min: 0.15, secs: 2.4, push: 7.5,             // boost: least that starts it, how long a full bar burns, m/s2 it adds
    fill: 3.6, tow: 0.05, pass: 0.12,            // seconds of a good slide for a full bar, what a second in somebody's tow and a clean pass add
    angle: 32, bite: 0.35,                       // degrees a slide settles at while the wheel is held into it, and how much tighter it turns for it
    pay: [1200, 800, 500, 300, 200, 120], first: 1000, out: 60
  };
  const levelOf = (id) => RACE.levels.find((l) => l.id === id) || RACE.levels[0];

  /* How each strength drives. pace: the share of the tyres' grip used in a bend, from the slowest of the five to
   * the quickest. brake: m/s2. gas: how far down the pedal goes. vary: how much that wanders from bend to bend.
   * err: metres between slip-ups, wild: how many metres late they brake then, spin: how many of those end with the tail
   * coming round. slide: how many of the sharp bends are taken sideways. late: seconds off the line. nerve: how close they
   * will drive to another car. */
  const BRAIN = {
    rookie: { pace: [0.34, 0.43], brake: 4.2, gas: 0.8, vary: 0.05, err: 1300, wild: 60, spin: 0.3, slide: 0.25, late: [0.35, 0.8], nerve: 0.35 },
    pro: { pace: [0.49, 0.62], brake: 6.2, gas: 0.95, vary: 0.03, err: 1500, wild: 20, spin: 0.12, slide: 0.45, late: [0.18, 0.45], nerve: 0.65 },
    ace: { pace: [0.62, 0.70], brake: 8, gas: 1, vary: 0.012, err: 4500, wild: 9, spin: 0.08, slide: 0.55, late: [0.08, 0.22], nerve: 1 }
  };
  // Some circuits suit people better and some suit the rivals. Their pace is multiplied by this, settled on the grid like the rest.
  const EVEN = { lot: { rookie: 0.93, ace: 0.87 }, dock: { rookie: 1.02 }, ring: { rookie: 1.12, ace: 0.8 }, pass: { rookie: 0.9, pro: 0.9, ace: 0.86 }, city: { rookie: 0.97, pro: 0.95, ace: 0.84 }, lake: { rookie: 0.87, pro: 0.85, ace: 0.84 } };
  const PAINT = ['#2f6fd0', '#f2c230', '#2f9e62', '#e9ecef', '#8a4fc4', '#d8432f', '#26c1c9', '#ef7fb0'];

  /* ---------- the quick way round ----------
   * A line that bends as little as the road allows, as metres left of the middle: the middle of the road is let slide
   * sideways, coarse steps first, until every bend is shared out along it. */
  function lineOf(E) {
    if (E.rl) return E.rl; const N = E.n, m = 1.7, n = new Float64Array(N), X = new Float64Array(N), Z = new Float64Array(N), K = new Float64Array(N), set = (i) => { X[i] = E.X[i] + E.TZ[i] * n[i]; Z[i] = E.Z[i] - E.TX[i] * n[i]; };
    for (let i = 0; i < N; i++) set(i);
    for (const [h, it] of [[16, 60], [8, 80], [4, 120], [2, 120], [1, 60]]) for (let q = 0; q < it; q++) for (let i = 0; i < N; i++) {
      const a = (i + N - h) % N, b = (i + h) % N, c = (i + 2 * N - 2 * h) % N, d = (i + 2 * h) % N, x = (4 * X[a] + 4 * X[b] - X[c] - X[d]) / 6, z = (4 * Z[a] + 4 * Z[b] - Z[c] - Z[d]) / 6;
      const l = (x - E.X[i]) * E.TZ[i] - (z - E.Z[i]) * E.TX[i], hi = Math.min(E.W[i], E.VL[i] - 0.3) - m, lo = -Math.min(E.W[i], E.VR[i] - 0.3) + m; n[i] += 0.7 * (clamp(l, lo, hi) - n[i]); set(i);
    }
    const h = 3; for (let i = 0; i < N; i++) { const a = (i + N - h) % N, b = (i + h) % N; K[i] = wrap(Math.atan2(X[b] - X[i], Z[b] - Z[i]) - Math.atan2(X[i] - X[a], Z[i] - Z[a])) / (Math.hypot(X[b] - X[a], Z[b] - Z[a]) / 2); }
    return E.rl = { n, X, Z, K };
  }
  // the speed every metre of it allows, with braking worked back from the bends
  function speeds(E, sp, pace, brake) {
    const L = lineOf(E), N = E.n, V = new Float64Array(N), A = Math.min(sp.muF, sp.muR) * E.mu * G * pace;
    for (let i = 0; i < N; i++) V[i] = Math.min(60, Math.sqrt(A / Math.max(0.0015, Math.abs(L.K[i]))));
    for (let i = 2 * N - 1; i >= 0; i--) { const a = i % N, b = (i + 1) % N; V[a] = Math.min(V[a], Math.sqrt(V[b] * V[b] + 2 * brake * E.mu * E.ds)); } return V;
  }

  /* ---------- grip ---------- how much of the back tyres a bend leaves over, and the most gas that does not break them loose */
  const spare = (c, mu) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(c.v * c.r) / (c.sp.muR * mu * G * 0.95)), 2)));
  function gas(c, mu) {
    const s = c.sp, gr = s.gears[c.gear], rn = Math.abs(c.w * s.rw) / gr, pull = s.kw * (0.58 + 0.62 * smooth(0.06, 0.55, rn) - 0.24 * smooth(0.72, 1.05, rn)) * (s.lag ? 0.86 + (s.boost + 0.14) * c.boost : 1) * 1.12 / gr; // the engine's push just now, as in DR.step
    const t = clamp(s.m * (s.muR * mu * G * 0.95 * 0.55 * spare(c, mu) + 0.6) / pull, 0.05, 1); return Math.abs(c.slip) > 0.09 && c.v > 6 ? Math.min(t, 0.24) : t;
  }
  // the wheel (1 is into the slide) that makes DR.step hold the car at this many degrees: quick sideways, not show sideways
  const at = (c, d) => c.thr > 0.25 ? (d - 46) / (d > 46 ? 20 : 74) : (d - 9) / (d > 9 ? 27 : 29);
  /* Your car in a race. In a score run a touch of the wheel on full gas throws the tail out and it stays out, which is what you
   * want there and hopeless in traffic. Here the back tyres are looked after until you ask for a slide with the handbrake. The
   * slide lasts for as long as you hold the wheel into it; let go and the car straightens up on the gas. Driving aid at
   * nothing in the settings turns all of this off. */
  function assist(e, i, mu) {
    const c = e.c, q = e.in, a = c.slip, sg = a > 0 ? 1 : -1, dA = Math.abs(a), rate = (a - (e.sa || 0)) / DT; e.sa = a; q.steer = i.steer; q.thr = i.thr; q.brk = i.brk; q.hb = i.hb; q.key = i.key; q.help = i.help; q.nitro = i.nitro;
    if (i.help != null && i.help < 0.2 || c.vf < 1) { e.sm = 0; return; } const soon = a + clamp(rate, -4, 4) * 0.2; // the angle it will have in a moment
    if (i.hb && Math.abs(i.steer) > 0.2 && c.v > 6) { if (e.sm !== 1) e.flick = 0.5; e.sm = 1; e.smT = 0; } else if (!e.sm && dA > 0.3) { e.sm = 2; e.smT = 0; }
    if (!e.sm) {
      // gripped: the wheel goes over a little at first and all the way if you keep it there (or lift off), but never so far that the tail goes by itself
      e.held = i.steer && i.steer * (e.held || 0) >= 0 ? (e.held || 0) + Math.sign(i.steer) * DT : 0; const use = Math.abs(c.v * c.r) / (c.sp.muR * mu * G), far = Math.abs(soon) - 0.1;
      q.steer = i.steer * (i.thr > 0.1 ? lerp(0.6, 1, smooth(0.35, 1.2, Math.abs(e.held))) : 1) * (c.v > 9 ? clamp(1 - (use - 0.86) * 5, 0.25, 1) : 1); if (far > 0) q.steer = clamp(q.steer - Math.sign(soon) * far * 5, -1, 1);
      q.thr = Math.min(i.thr, Math.max(0.12, gas(c, mu))); q.brk = Math.min(i.brk, 0.95 * Math.max(0.3, spare(c, mu))); return;
    }
    if (e.flick > 0) { e.flick = Math.abs(i.steer) > 0.2 && a * i.steer < 0.24 ? e.flick - DT : 0; if (e.flick > 0) { q.hb = 1; return; } } // even a tap of the handbrake gets the tail out
    e.smT = dA < 0.12 && Math.abs(rate) < 0.8 && !i.hb ? e.smT + DT : 0; if (e.smT > (e.sm === 1 ? 0.3 : 0.1)) { e.sm = 0; return; } if (i.hb) return;
    if (c.v > 5) q.steer = i.steer * sg < 0.25 ? clamp(-2.2 * soon, -1, 1) : lerp(i.steer, sg * at(c, RACE.angle), smooth(8 * RAD, 16 * RAD, dA)); // let go or turned out of it: caught, without swinging over to the other side
  }

  /* ---------- a driver ---------- fills in e.in from what is ahead. The same brain drives your car home after the flag. */
  function brain(E, sp, lv, u, seed, me) {
    const B = BRAIN[lv], pace = lerp(B.pace[0], B.pace[1], u) * (!me && EVEN[E.def.id][lv] || 1);
    return { B, pace, V: speeds(E, sp, pace, B.brake), rnd: rand(seed), shift: 0, side: 0, k: 1, next: 0, miss: false, loose: false, oops: 0, out: 0, tries: 0, late: lerp(B.late[0], B.late[1], rand(seed + 9)()), mode: 0, hold: 0, dir: 0, was: -1, stuck: 0, wall: null, easy: 1 };
  }
  // the car standing still right in front of this one, if there is one
  const ahead = (E, e, o) => { const g = o.s - e.s; return g - Math.round(g / E.len) * E.len; };
  const stopped = (r, e) => r.cars.find((o) => { const g = ahead(r.env, e, o); return o !== e && !(o.ghost > 0) && o.c.v < 1.5 && g > 0 && g < 8 && Math.abs(o.l - e.l) < 2.4; }) || null;
  function drive(r, e) {
    const E = r.env, A = e.ai, B = A.B, L = lineOf(E), c = e.c, s = c.sp, N = E.n, ds = E.ds, v = c.v, i = c.idx, inp = e.in, mu = E.mu, ah = (m) => (i + Math.max(0, Math.round(m / ds))) % N;
    // a little quicker or slower from bend to bend, and now and then a real mistake: braking too late for one
    if ((A.next -= v * DT) <= 0) { A.next = 45 + 30 * A.rnd(); A.k = 1 + B.vary * (A.rnd() * 2 - 1); if (r.phase === 'go' && A.rnd() < 60 / B.err) A.miss = true; }
    if (A.miss && A.V[ah(v * 1.2 + 6)] < v * 0.8) { A.miss = false; A.oops = 2.2; A.loose = A.rnd() < B.spin; } if (A.oops > 0) A.oops -= DT;
    let vt = A.V[A.oops > 0 ? (ah(0) + N - Math.round(B.wild / ds)) % N : ah(v * 0.10)] * A.k * A.easy; const vt0 = vt;   // vt0: what it would do on an empty road

    // ---- traffic: go round what is slower, leave room for what is beside, follow if there is no room
    const hi = Math.min(E.W[i], E.VL[i] - 0.2) - 1.15, lo = -Math.min(E.W[i], E.VR[i] - 0.2) + 1.15, base = L.n[ah(clamp(4 + v * 0.42, 6, 26))]; let want = 0, near = null, ng = 99, free = true;
    for (const o of r.cars) {
      if (o === e || o.ghost > 0) continue; let g = o.s - e.s; g -= Math.round(g / E.len) * E.len; const dl = o.l - e.l, dv = v - o.c.v;
      if (Math.abs(g) < 9) free = false;
      if (Math.abs(g) < 4.9) { if (Math.abs(dl) < 3.1) want += (dl > 0 ? -1 : 1) * (3.1 - Math.abs(dl)); continue; }                       // beside
      if (g > 0 && g < 6 + clamp(dv * 1.5, 2, 22) && g < ng && Math.abs(o.l - (base + A.shift)) < 2.6) { near = o; ng = g; }
    }
    if (near) {
      const o = near, l = o.l + clamp(ng * 0.05, 0, 0.6) * Math.sign(L.n[o.c.idx] - o.l), rL = hi - (l + 2.6), rR = l - 2.6 - lo; if (!A.side || (A.side > 0 ? rL : rR) < -0.3) A.side = rL > rR ? 1 : -1;
      if ((A.side > 0 ? rL : rR) > -0.3) want += clamp(l + A.side * 2.6, lo, hi) - base; else A.side = 0;
      const gap = Math.abs(o.l - e.l) < 2.1 ? ng - 4.9 : 9; vt = Math.min(vt, o.c.v + Math.max(-3, gap * lerp(0.7, 1.4, B.nerve)));
    } else A.side = 0;
    A.shift += clamp(want - A.shift, -3.4 * DT, 3.4 * DT); if (!near && free && Math.abs(want) < 0.1) A.shift *= 1 - 0.5 * DT;

    // ---- the wheel: aim down the line, further ahead the quicker it goes
    const look = clamp(4 + v * 0.42, 6, 26), j = ah(look), l = clamp(L.n[j] + A.shift, lo, hi), qx = E.X[j] + E.TZ[j] * l, qz = E.Z[j] - E.TX[j] * l, crs = v > 2 ? Math.atan2(c.vx, c.vz) : c.h, err = wrap(Math.atan2(qx - c.x, qz - c.z) - crs), sl = c.slip;
    inp.hb = 0; inp.brk = 0; inp.key = false; inp.help = 0.8;

    if (A.out > 0) { // nose against a barrier: back out of it, turning as it goes. Stopped right behind a parked car: straight back until there is room to swing out round it
      const q = wrap(Math.atan2(E.TX[i], E.TZ[i]) - c.h), o = A.wall, g = o ? ahead(E, e, o) : 99, room = !o || o.c.v > 2 || g < 0 || g > 13;
      A.out = room && Math.abs(q) < 0.8 && c.v > 1.5 ? 0 : A.out - DT; A.mode = 0; inp.brk = o && c.v > 5 ? 0 : 1; inp.thr = 0; inp.nitro = false; inp.steer = o ? clamp(-q * 3, -1, 1) : -Math.sign(q); return;
    }
    // ---- a sharp bend taken sideways: flick, hold it on the power, straighten up as the road does
    const kA = L.K[ah(v * 0.62 + 3)], kF = L.K[ah(v * 0.9 + 4)];
    if (A.mode === 0 && Math.abs(kA) > 0.026 && free && v > 9 && r.phase === 'go') { if (A.was < 0) A.was = A.rnd() < B.slide ? 1 : 0; if (A.was === 1 && v < vt * (A.oops > 0 ? 1.4 : 1.1)) { A.was = 0; A.mode = 1; A.hold = 0.24; A.dir = Math.sign(kA); } } else if (A.mode === 0 && Math.abs(kA) < 0.014) A.was = -1;
    if (A.loose && A.mode === 0 && A.oops > 0 && Math.abs(kA) > 0.02 && free && v > 9) { A.loose = false; A.mode = 1; A.hold = 0.8; A.dir = Math.sign(kA); }
    if (A.mode === 1) { A.hold -= DT; inp.hb = 1; inp.thr = 0.3; inp.steer = A.dir; if (A.hold <= 0) A.mode = 2; A.t = 0; return; }
    if (A.mode === 2) {
      A.t += DT; const w = err * A.dir, dA = sl * A.dir; inp.thr = v > vt * 1.12 ? 0.3 : 1; inp.steer = A.dir * clamp(at(c, clamp(RACE.angle * (0.75 + w * 2.5), 8, 40)), -1, 1);
      if (Math.abs(kF) < 0.016 || kF * A.dir < 0 || dA < 6 * RAD && A.t > 0.35 || A.t > 5) { A.mode = 3; A.t = 0; } return;
    }
    if (A.mode === 3) { A.t += DT; inp.thr = 0.2; inp.steer = clamp(err * 2.4, -1, 1); if (Math.abs(sl) < 0.13 || A.t > 1.4) A.mode = 0; return; }

    // ---- or gripped: no more gas than the back tyres have left over from the bend
    const lockV = Math.min(s.lock, lerp(s.lock, 0.11 + 0.9 * s.muF * mu * G * s.L / Math.max(v * v, 25), smooth(5, 17, v))), kd = 2 * Math.sin(err) / look;
    inp.steer = clamp((s.L * kd + kd * v * v * 0.0075 / mu - (c.r - kd * v) * 0.12) / lockV, -1, 1);
    inp.thr = Math.min(clamp((vt - v) * 0.8 + 0.3, 0, 1) * B.gas, gas(c, mu)); if (v > vt + 0.4) { inp.thr = 0; inp.brk = clamp((v - vt) * 0.3, 0, (A.oops > 0 ? 0.5 : 0.9) * Math.max(0.25, spare(c, mu))); }
    // boost: on the way out of a bend with road ahead, or to get past the car in front once pulled out from behind it
    const clear = !!near && A.side !== 0 && Math.abs(near.l - e.l) > 1.7, straight = Math.abs(sl) < 0.08 && Math.abs(L.K[ah(v * 0.8)]) < 0.012;
    if (e.on) inp.nitro = vt > v + 1 && Math.abs(sl) < 0.2;
    else inp.nitro = straight && (e.nitro > lerp(0.75, 0.35, B.nerve) && vt > v + 4 && (!near || ng >= 12 || clear) || clear && ng < 22 && e.nitro > lerp(0.6, 0.3, B.nerve) && vt0 > v + 2);
  }

  /* ---------- a race ---------- */
  function newRace(o) {
    const E = DR.raceOf(o.place), lv = levelOf(o.level), seed = (o.seed == null ? 1 : typeof o.seed === 'number' ? o.seed >>> 0 : hash(String(o.seed))) || 1, rnd = rand(seed), ph = { hb: 0 };
    const r = { env: E, place: E.def.id, laps: E.laps, level: lv.id, phase: 'grid', t: 0, te: 0, lit: 0, cars: [], order: [], ev: [], me: null };
    const add = (i, me, n, id, up, tune, paint, slot, ai) => {
      const q = E.grid[slot], c = DR.newCar(DR.spec(id, up, tune)); DR.place(c, q.x, q.z, q.h, E); c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y;
      const e = { i, me, n, id, k: i - 1, paint, slot, c, ai, in: { steer: 0, thr: 0, brk: 0, hb: 0, key: false, help: 0.8, nitro: false }, pos: slot + 1, q: 0, look: i - 1, lap: 1, done: false, time: null, nitro: 0, on: false, fill: 0, draft: 0, last: null, best: null, lapT: 0,
        ahead: null, behind: null, gap: 0, wrong: false, stuck: false, ghost: 0, s: 0, l: 0, run: 0, n0: 0, t0: 0, g: 0, laps: [], gt: [null, null, null], gb: [null, null, null], wT: 0, sT: 0, kick: 0, slid: 0, passes: 0, knocks: 0, resets: 0 };
      e.s = locate(e); e.l0 = e.l; e.run = e.s - E.s0; e.run -= Math.round(e.run / E.len) * E.len; r.cars.push(e); return e;
    };
    function locate(e) { const c = e.c, i = c.idx; e.l = E.lat(c.x, c.z, i); return i * E.ds + (c.x - E.X[i]) * E.TX[i] + (c.z - E.Z[i]) * E.TZ[i]; }
    // the player last on the grid; rivals in cars of about the same class, on no more parts than yours. The quicker
    // ones tend to start further up but not in order, or they would drive off in a line and nobody would have anyone to pass
    const own = Math.max(0, DR.CARS.findIndex((c) => c.id === o.car)), up = o.up || {}, me = r.me = add(0, true, o.name || 'You', DR.CARS[own].id, up, o.tune, DR.CARS[own].paint, 5, null);
    me.ai = brain(E, me.c.sp, o.auto || 'rookie', 1, seed + 77, true); const names = DR.NAMES.slice(), paints = PAINT.slice(), pick = (a) => a.splice(Math.floor(rnd() * a.length), 1)[0];
    const lo = clamp(own - 2, 0, DR.CARS.length - 5), ids = [0, 1, 2, 3, 4].map((k) => DR.CARS[lo + k].id), part = { rookie: 0, pro: 0.5, ace: 1 }[lv.id];
    const rank = [0, 1, 2, 3, 4].map((k) => [k + 6 * rnd(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);   // rank[k]: 0 is the quickest of the five
    // in a cup the same five come back, and the quicker ones have off days: with the same one in front every time it would be over after two races
    const day = o.crew && o.crew.map((x) => [x.q + 3.5 * rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (let k = 0; k < 5; k++) { const u = {}; for (const p of DR.PARTS) u[p.id] = Math.floor((up[p.id] | 0) * part); const w = day && day[rank[k]], id = w ? w.id : pick(ids), e = add(k + 1, false, w ? w.n : pick(names), id, u, null, w ? w.paint : pick(paints), k, null); e.q = w ? w.q : rank[k]; if (w) e.look = w.look; e.ai = brain(E, e.c.sp, lv.id, clamp(1 - rank[k] / 4 + (rnd() - 0.5) * 0.3, 0, 1), seed + 131 * (k + 1)); }
    r.order = r.cars.slice().sort((a, b) => a.pos - b.pos); const say = (k, x) => { if (r.ev.length < 60) r.ev.push(Object.assign({ k }, x)); }; let clock = 0, wait = 0.5 + 0.8 * rnd(), tick = 0, upT = 0, seen = me.pos, seenT = 0, wallT = 0, firstHome = null; const touch = new Map();

    // two cars: each is two circles, as on the walls. The one doing the ramming loses most, and nobody is turned round by it
    function knock(a, b) {
      const p = a.c, q = b.c, dx0 = q.x - p.x, dz0 = q.z - p.z; if (dx0 * dx0 + dz0 * dz0 > 20 || Math.abs(p.y - q.y) > 2.5) return; const pa = Math.sin(p.h), pb = Math.cos(p.h), qa = Math.sin(q.h), qb = Math.cos(q.h); let best = 0, nx = 0, nz = 0, cx = 0, cz = 0;
      for (let u = 0; u < 2; u++) for (let w = 0; w < 2; w++) { const f = u ? -1.2 : 1.2, g = w ? -1.2 : 1.2, x1 = p.x + pa * f, z1 = p.z + pb * f, dx = q.x + qa * g - x1, dz = q.z + qb * g - z1, d = Math.hypot(dx, dz) || 1e-4, dp = 1.88 - d; if (dp > best) { best = dp; nx = dx / d; nz = dz / d; cx = x1 + dx / 2; cz = z1 + dz / 2; } }
      if (!best) return; const mp = p.sp.m, mq = q.sp.m, t = mp + mq; p.x -= nx * best * mq / t; p.z -= nz * best * mq / t; q.x += nx * best * mp / t; q.z += nz * best * mp / t;
      const vn = (q.vx - p.vx) * nx + (q.vz - p.vz) * nz; const key = a.i * 8 + b.i, lastT = touch.get(key) || -9; touch.set(key, clock); if (vn >= 0) return;
      const J = -1.12 * vn * mp * mq / t, back = (p.vx + q.vx) * nx + (p.vz + q.vz) * nz, ram = smooth(0.35, 0.8, Math.abs(nx * (back > 0 ? pa : qa) + nz * (back > 0 ? pb : qb))), kp = 1 + (back > 0 ? 0.25 : -0.25) * ram, kq = 2 - kp;   // kp, kq: the car behind takes more of it
      let lp = J / mp * kp, lq = J / mq * kq; const first = p.vx * nx + p.vz * nz > -(q.vx * nx + q.vz * nz), much = Math.max(0, (first ? lq : lp) - 4.5); if (first) { lq -= much; lp += much; } else { lp -= much; lq += much; } // a big one: whoever ran into the other keeps the rest of it
      p.vx -= nx * lp; p.vz -= nz * lp; q.vx += nx * lq; q.vz += nz * lq;
      for (const [e, sg] of [[a, -1], [b, 1]]) { const c = e.c, ox = cx - c.x, oz = cz - c.z, w = clamp(sg * (oz * nx - ox * nz) * J / c.sp.Iz * 0.4, -0.45, 0.45), left = Math.max(0, 0.45 - e.kick); const g = clamp(w, -left, left); e.kick += Math.abs(g); c.r += g; }
      if ((a.me || b.me) && -vn > 0.6 && (clock - lastT > 0.25 || -vn > 3)) { const o = a.me ? b : a; if (-vn > 4 && r.phase === 'go') me.knocks++; say('touch', { v: -vn, x: cx, z: cz, who: o.i, hard: -vn > 4 }); }
    }

    // what every car gets for sliding, towing and passing, and what the boost does. Same rules for all six
    function juice(e, go) {
      const c = e.c, v = c.v, a = Math.abs(c.slip); let tow = 0;
      for (const o of r.cars) { if (o === e) continue; let g = o.s - e.s; g -= Math.round(g / E.len) * E.len; if (g < 3 || g > 17 || o.c.v < 12) continue; const w = 1 - Math.abs(o.l - e.l) / 1.9; if (w > 0) tow = Math.max(tow, smooth(17, 6, g) * Math.min(1, w * 1.8)); }
      e.draft += (tow * smooth(12, 20, v) - e.draft) * Math.min(1, DT * 5); const sh = Math.sin(c.h), ch = Math.cos(c.h);
      if (e.draft > 0.02) { const f = 1.3 * e.draft * DT; c.vx += sh * f; c.vz += ch * f; }
      const slide = c.vf > 0 && !c.off ? smooth(9 * RAD, 26 * RAD, a) * (1 - 0.7 * smooth(75 * RAD, 100 * RAD, a)) * smooth(5, 15, v) * lerp(0.85, 1.2, smooth(15, 28, v)) : 0;
      if (slide > 0 && v > 5) { const f = RACE.bite * slide * E.mu * G * DT / v * (c.slip > 0 ? 1 : -1), x = c.vx; c.vx += c.vz * f; c.vz -= x * f; } // a car held sideways digs in: it turns tighter than one that only steers
      e.fill += ((go ? Math.min(1, slide + e.draft * 0.25) : 0) - e.fill) * Math.min(1, DT * 8); if (!go) { e.on = false; return; } if (slide > 0.4) e.slid += DT;
      const was = e.nitro; if (!e.on) e.nitro = Math.min(1, e.nitro + DT * (slide / RACE.fill + (v > 8 ? e.draft * RACE.tow : 0))); if (e.me && was < 1 && e.nitro >= 1) say('full');
      const w = !!e.in.nitro; if (!e.on && w && e.nitro >= RACE.min && !c.rev) { e.on = true; say('boost', { who: e.i }); }
      if (e.on) { e.nitro -= DT / RACE.secs; if (!w || e.nitro <= 0) { e.nitro = Math.max(0, e.nitro); e.on = false; say('empty', { who: e.i }); } else { const f = RACE.push * lerp(1, 0.55, smooth(38, 52, v)) * (E.mu < 0.6 ? 0.7 : 1) * DT; c.vx += sh * f; c.vz += ch * f; } }
    }

    // round the loop: laps, gates, places
    function count(e) {
      const c = e.c, s = locate(e); let d = s - e.s; d -= Math.round(d / E.len) * E.len; e.s = s; e.run += d; if (e.done || e.me && r.phase === 'end') return; e.lapT = r.t - e.t0;
      const g = Math.floor((e.run - e.n0 * E.len) / (E.len / 4)); while (e.g < 3 && g > e.g) { e.g++; const q = e.g - 1; e.gt[q] = e.lapT; if (e.me) say('gate', { n: e.g, d: e.gb[q] == null ? null : e.lapT - e.gb[q] }); }
      if (e.run >= (e.n0 + 1) * E.len) {
        const over = (e.run - (e.n0 + 1) * E.len) / Math.max(4, c.v), t = r.t - over - e.t0, best = e.best == null || t < e.best; e.t0 += t; e.last = t; e.laps.push(t); if (best) { e.best = t; for (let q = 0; q < 3; q++) e.gb[q] = e.gt[q]; } e.n0++; e.g = 0; e.lapT = over;
        if (e.me) say('lap', { n: e.n0, t, best }); if (e.n0 >= r.laps) { e.done = true; e.time = e.t0; if (firstHome == null) firstHome = r.t; if (!e.me && !me.done) say('done', { who: e.n, pos: r.cars.filter((q) => q.done).length }); } else { e.lap = e.n0 + 1; if (e.me && e.lap === r.laps) say('last'); }
      }
    }
    function flag() { places(true); r.phase = 'end'; r.te = 0; me.on = false; me.c.stIn = 0; for (const e of r.cars) if (e.done) e.ai.easy = 0.62; say('finish', { pos: me.pos, t: me.time }); }
    function places(now) {
      const L = r.order; for (let i = 1; i < 6; i++) for (let j = i; j > 0; j--) { const a = L[j - 1], b = L[j], swap = b.done ? !a.done || b.time < a.time : !a.done && b.run > a.run; if (!swap) break; L[j - 1] = b; L[j] = a; }
      for (let i = 0; i < 6; i++) { const e = L[i], a = L[i - 1]; e.pos = i + 1; e.ahead = !a ? null : a.done && e.done ? e.time - a.time : (a.run - e.run) / Math.max(9, e.c.v); if (a) a.behind = e.ahead; e.gap = i ? L[i - 1].gap + e.ahead : 0; } L[5].behind = null;
      if (now || me.pos === seen) { seenT = 0; return; } seenT += DT * 6; if (seenT < 0.35 || clock - upT < 1 || r.phase !== 'go') return; upT = clock; const upw = me.pos < seen, w = upw ? L[me.pos] : L[me.pos - 2]; // a place only counts once it has been held for a moment
      if (upw) { const hit = touch.get(w.i) || -9; if (clock - hit > 1.5 && !(clock - (w.passT || -99) < 10)) { me.nitro = Math.min(1, me.nitro + RACE.pass); me.passes++; } w.passT = clock; } say(upw ? 'up' : 'down', { pos: me.pos, who: w.n }); seen = me.pos; seenT = 0;
    }

    r.step = (inp) => {
      clock += DT; const go = r.phase === 'go' || r.phase === 'end';
      if (!go) {
        if (r.phase === 'grid' && clock > 1.2) { r.phase = 'lights'; clock = 0; } else if (r.phase === 'lights') { const n = Math.min(5, 1 + Math.floor(clock / 0.7)); if (n > r.lit) { r.lit = n; say('light', { n }); } if (clock > 2.8 + 0.3 + wait) { r.phase = 'go'; r.t = 0; r.lit = 0; clock = 0; say('go'); } }
        for (const e of r.cars) { const c = e.c, thr = e.me ? inp.thr : 0.5 + 0.5 * Math.sin(clock * 5 + e.i); c.thr = e.me ? inp.thr : 0; c.rpm = lerp(c.rpm, 1000 + (c.sp.red * 0.82 - 1000) * thr, Math.min(1, DT * 6)); c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y; } return;
      }
      r.t += DT; if (r.phase === 'end') r.te += DT;
      for (const e of r.cars) {
        const c = e.c, q = e.in; if (e.ghost > 0) e.ghost -= DT; e.kick = Math.max(0, e.kick - DT * 0.9);
        if (e.me && r.phase === 'go' && !o.auto) assist(e, inp, E.mu);
        else { q.nitro = false; drive(r, e); if (r.t < e.ai.late) { q.thr = 0; q.nitro = false; }
          const A = e.ai; if (c.v > 6 && !c.rev) A.tries = 0; if (c.v > 1.2 || A.out > 0 || r.t < 3) A.stuck = 0;
          else if ((A.stuck += DT) > 0.6 / Math.min(1, E.mu * E.mu)) { A.stuck = 0; if (++A.tries > 2) { A.tries = 0; back(e); } else { A.wall = stopped(r, e); A.out = A.wall ? 4 : 2.4; } } // against something (on ice a slow getaway is only that, so it gets longer): two goes at backing out, then it is put back
        }
        juice(e, !e.done && !(e.me && r.phase === 'end')); DR.step(c, q, E, DT); count(e);
      }
      if (me.done && r.phase === 'go') flag(); // once everybody has moved, so two cars over the line together are in the right order
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 6; j++) if (!(r.cars[i].ghost > 0) && !(r.cars[j].ghost > 0)) knock(r.cars[i], r.cars[j]);
      if (++tick % 6 === 0) places(false);
      const c = me.c, i = c.idx; if (c.hitV > 1.2 && clock - wallT > 0.3) { wallT = clock; if (c.hitV > 5 && r.phase === 'go') me.knocks++; say('wall', { v: c.hitV, x: c.hitX, z: c.hitZ }); }
      if (r.phase !== 'go') return; const along = c.vx * E.TX[i] + c.vz * E.TZ[i], face = Math.sin(c.h) * E.TX[i] + Math.cos(c.h) * E.TZ[i];
      if (along < -1.5 || face < -0.4 && along < 1) me.wT += DT; else me.wT = 0; const w = me.wT > 1; if (w !== me.wrong) { me.wrong = w; say('wrong', { on: w }); }
      if (c.v < 1.2 && me.in.thr > 0.3) me.sT += DT; else me.sT = 0; me.stuck = me.sT > 2.5;
      if (firstHome != null && r.t - firstHome > RACE.out && r.cars.every((e) => e.me || e.done)) flag();
    };
    // put back in the middle of the road where nobody is, already rolling; nobody can touch you for a moment. early: in the opening seconds you
    // start again from standing, in your own grid lane and two cars' length back: rolling or from the middle of the road it would beat a proper start, most of all on ice
    function back(e, early) {
      const c = e.c; let s = c.idx * E.ds - (early ? 10 : 0); for (let k = 0; k < 8; k++) { if (r.cars.every((q) => { if (q === e) return true; let g = q.s - s; g -= Math.round(g / E.len) * E.len; return Math.abs(g) > 7; })) break; s -= 6; }
      const q = E.at(s, early ? e.l0 : 0, {}), v = early ? 0 : 7; DR.place(c, q.x, q.z, q.h, E); c.vx = Math.sin(q.h) * v; c.vz = Math.cos(q.h) * v; c.v = c.vf = v; c.w = v / c.sp.rw; c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y; e.ghost = 1.6; e.on = false; if (e.ai) { e.ai.mode = 0; e.ai.shift = 0; }
      const n = locate(e); let d = n - e.s; d -= Math.round(d / E.len) * E.len; e.s = n; e.run += d;
    }
    r.reset = () => { if (r.phase === 'go') { me.resets++; back(me, r.t < 6); } };
    // who: 0 is you, 1 to 5 the rivals from the quickest down. In a cup it is the same rival every race
    // part: save.race, to know whether this is the first win here
    r.result = (part) => {
      const rows = r.order.map((e) => ({ who: e.me ? 0 : e.q + 1, n: e.n, id: e.id, paint: e.paint, look: e.look, me: e.me, pos: e.pos, time: e.time, best: e.best, est: false })); let last = 0;
      rows.forEach((q, i) => { const e = r.order[i]; if (q.time == null && !(e.me)) { const avg = Math.max(9, (e.run + 20) / Math.max(1, r.t)); q.time = r.t + Math.max(0.1, (r.laps * E.len - e.run) / avg); q.est = true; } if (q.time != null) { if (q.time <= last) q.time = last + 0.1; last = q.time; } });
      const bits = [], k = lv.k, w = part && part.by && part.by[r.place] && part.by[r.place].w, clean = me.done && !me.knocks && !me.resets, pay = (n, c) => { c = Math.round(c / 10) * 10; if (c > 0) bits.push([n, c]); };
      pay(me.done ? 'Finish' : 'Taking part', me.done ? RACE.pay[me.pos - 1] * k : 60); pay('Slides', Math.min(400, me.slid * 9)); pay('Clean passes', Math.min(300, me.passes * 40)); if (clean) pay('Clean race', 200 * k); if (me.done && me.pos === 1 && !(w && w[lv.id])) pay('First win here', RACE.first * k);
      return { place: r.place, level: r.level, pos: me.pos, time: me.time, best: me.best, laps: me.laps.slice(), order: rows, cr: bits.reduce((a, b) => a + b[1], 0), bits, clean, slide: me.slid, passes: me.passes };
    };
    return r;
  }

  /* ---------- what is kept ---------- the race part of drift:save */
  const num = (x) => Number.isFinite(+x) && +x > 0 ? +x : 0;
  function raceClean(x) {
    x = x && typeof x === 'object' ? x : {}; const o = { lv: levelOf(x.lv).id, by: {}, runs: Math.floor(num(x.runs)), wins: Math.floor(num(x.wins)) };
    for (const p of DR.PLACES) { const b = (x.by && x.by[p.id]) || {}, w = b.w || {}; o.by[p.id] = { pos: clamp(Math.floor(num(b.pos)), 0, 6), time: num(b.time), best: num(b.best), n: Math.floor(num(b.n)), w: { rookie: w.rookie ? 1 : 0, pro: w.pro ? 1 : 0, ace: w.ace ? 1 : 0 } }; } return o;
  }
  function raceSave(part, res) {
    const b = part.by[res.place], out = { time: false, best: false, first: false }; part.runs++; b.n++; if (res.time == null) return out;
    if (!b.time || res.time < b.time) { b.time = res.time; out.time = true; } if (res.best && (!b.best || res.best < b.best)) { b.best = res.best; out.best = true; } if (!b.pos || res.pos < b.pos) b.pos = res.pos;
    if (res.pos === 1) { part.wins++; if (!b.w[res.level]) { b.w[res.level] = 1; out.first = true; } } return out;
  }
  /* ---------- a cup ---------- a few races against the same five, for points. Kept nowhere: leaving ends it */
  const CUPS = [
    { id: 'street', n: 'Street Cup', d: 'Three short races round town', at: ['lot', 'dock', 'city'], pay: [1500, 800, 400] },
    { id: 'mountain', n: 'Mountain Cup', d: 'Long bends, ice, then the pass at night', at: ['ring', 'lake', 'pass'], pay: [1500, 800, 400] },
    { id: 'squad', n: 'Squad Cup', d: 'All six places. One bad race won’t end it', at: ['lot', 'dock', 'ring', 'lake', 'city', 'pass'], pay: [3500, 1800, 900] },
  ], CUP = { pts: [10, 7, 5, 3, 2, 1] };
  const cupOf = (id) => CUPS.find((c) => c.id === id) || CUPS[0], cupPay = (id, lv, pos) => Math.round((cupOf(id).pay[pos - 1] || 0) * levelOf(lv).k / 10) * 10;
  // i: races done. crew: the five rivals, from the first race. table: the standings, best first
  const cupNew = (id, lv) => ({ id: cupOf(id).id, lv: levelOf(lv).id, i: 0, crew: null, table: [], over: false, pos: 0, prize: 0 });
  // the cup after one more race. The cup handed in is left as it was, so the same race can't count twice.
  // Level on points: most wins, then whoever did better in this race. Not finishing scores nothing
  function cupAdd(cup, res) {
    const at = cupOf(cup.id).at; if (cup.over || cup.i >= at.length) return cup; const i = cup.i + 1, over = i === at.length;
    const table = res.order.map((q) => { const was = cup.table.find((x) => x.who === q.who) || { pts: 0, wins: 0, run: [] }, add = q.time == null ? 0 : CUP.pts[q.pos - 1] || 0;
      return { who: q.who, me: q.me, n: q.n, add, pts: was.pts + add, wins: was.wins + (add && q.pos === 1 ? 1 : 0), last: q.pos, run: [...was.run, q.time == null ? 0 : q.pos] }; }).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.last - b.last);
    const pos = 1 + table.findIndex((q) => q.me), crew = cup.crew || res.order.filter((q) => !q.me).map((q) => ({ q: q.who - 1, n: q.n, id: q.id, paint: q.paint, look: q.look }));
    return { id: cup.id, lv: cup.lv, i, crew, table, over, pos, prize: over ? cupPay(cup.id, cup.lv, pos) : 0 };
  }
  Object.assign(DR, { RACE, newRace, raceClean, raceSave, raceLine: lineOf, CUPS, CUP, cupOf, cupPay, cupNew, cupAdd });
  if (typeof module !== 'undefined') module.exports = { newRace };
})();
