/* Crosswind tests: the scripted pilot, run inside the page. He reads what a player can read (instruments in craft.out, the lesson's step id and arrow,
   the approach needles of CW.nav.approach) and moves only the player's controls through CW.test.input. No teleports, no writes to the aircraft.
   PILOT.begin(opts, variant) then PILOT.advance(seconds) until it returns done. variant: good | idle | throttle | random | bad (a deliberately poor landing). */
(function () {
  'use strict';
  const DEG = Math.PI / 180, KT = 0.514444, FT = 0.3048, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  const P = window.PILOT = {}; let v, c, m, rnd, g = {}, log;
  const sim = () => CW.test.sim, O = () => sim().craft.out, S = () => sim().craft.spec;
  const stepDef = () => { const ph = CW.flights.phase(); if (!ph) return null; const L = (sim().opts.mode === 'lesson' ? CW.LESSONS : CW.CHALLENGES).find(l => l.id === sim().opts.id); return L ? L.steps[ph.index] : null; };
  const appr = () => CW.nav.approach(sim().craft.pos, sim().tuned, g);

  // ---- inner loops: each writes c (the controls sent)
  function path(gT, dt) {                                   // hold a flight path angle with the elevator
    const o = O(), gam = Math.asin(clamp(o.vs / Math.max(o.tas, 8), -1, 1)), e = gT - gam; m.gi = clamp(m.gi + e * dt * 1.2, -0.5, 0.5);
    c.pitch = clamp(3.2 * e + m.gi - 0.7 * sim().craft.omega.x, -1, 1); }
  function vsHold(vs, dt) { path(Math.asin(clamp(vs / Math.max(O().tas, 12), -0.4, 0.4)), dt); }
  function altHold(alt, dt, lim) { lim = lim || 3; vsHold(clamp(0.12 * (alt - O().alt), -lim, lim), dt); }
  function climbAt(ias, dt) { const o = O(), e = o.ias - ias; m.ci = clamp(m.ci + e * dt * 0.004, -0.05, 0.2); path(clamp(0.025 * e + m.ci, -0.12, 0.22), dt); }
  function bank(b, dt) { const o = O(); c.roll = clamp(2.2 * (b - o.bank) + 0.5 * sim().craft.omega.z, -1, 1); }
  function head(h, dt, max, useTrack) { const o = O(); bank(clamp(1.3 * wrap(h - (useTrack ? o.track : o.hdg)), -(max || 25 * DEG), max || 25 * DEG), dt); }
  function speed(ias, dt) { const o = O(), a = (o.ias - m.lastIas) / dt; m.thr = clamp(m.thr + dt * (0.035 * (ias - o.ias) - 0.09 * a) * (S().jet ? 0.5 : 1), 0, 1); c.throttle = m.thr; }
  function steerGround(h) { c.yaw = clamp(2.5 * wrap(h - O().hdg) + 0.6 * sim().craft.omega.y, -1, 1); }
  function goTo(p, dt, alt, ias) { const pos = sim().craft.pos; head(Math.atan2(p.x - pos.x, -(p.z - pos.z)), dt, 25 * DEG, true); if (alt != null) altHold(alt, dt, 4); if (ias != null) speed(ias, dt); }
  function taxiTo(p, dt, fast) { const pos = sim().craft.pos, o = O(), h = Math.atan2(p.x - pos.x, -(p.z - pos.z)), off = Math.abs(wrap(h - o.hdg)), gsT = off > 0.35 ? 3 : (fast || 7);
    steerGround(h); c.parkBrake = false; c.throttle = clamp(0.22 + 0.12 * (gsT - o.gs), 0, 0.6); c.brake = o.gs > gsT + 1.5 ? 1 : 0; c.pitch = 0; c.roll = 0; }
  function takeoff(end, dt, climbIas) { const o = O(), s = S(), a = CW.nav.approach(sim().craft.pos, end, {}); c.parkBrake = false; c.brake = 0; c.throttle = m.thr = 1;
    if (o.onGround) { steerGround(end.hdg - clamp(a.across * 0.02, -0.15, 0.15)); c.roll = 0; c.pitch = o.ias >= s.v.r ? 0.4 : 0; }
    else { c.yaw = 0; head(end.hdg, dt, 12 * DEG); climbAt(climbIas || s.v.y, dt); } }
  // down the approach to a stop. o: { ias, flare (m), bad }
  function land(dt, q) { const o = O(), s = S(), e = sim().tuned, a = appr(), f = CW.FIELDS[e.field], bad = v === 'bad';
    const ias = (q && q.ias) || s.v.app, side = bad ? 0.3 * f.wid : 0, flareH = bad ? -1 : (q && q.flare) || (s.jet ? 8 : 4);
    if (m.down || (o.onGround && m.flown)) { m.down = true; c.throttle = m.thr = 0; c.pitch = s.tail ? 0.6 : 0; c.roll = 0; c.brake = 1; c.yaw = 0; if (s.jet) { c.reverse = o.gs > 25; c.spoilers = 1; }
      steerGround(e.hdg - clamp((a.across - side) * 0.03, -0.2, 0.2)); return; }
    m.flown = true; c.flaps = (q && q.flaps != null) ? q.flaps : s.ldFlap; c.gear = 1; c.brake = 0; c.yaw = 0;
    const hT = e.hdg - clamp(Math.atan((a.across - side) / Math.max(150, Math.min(900, a.toThr * 0.35 + 150))), -0.6, 0.6); head(hT, dt, 22 * DEG, o.gs > 15);
    if (o.agl < flareH) { c.throttle = m.thr = 0; vsHold(o.agl > 1 ? -0.9 : -0.35, dt); if (o.agl < 2) bank(0, dt); }
    else { const long = bad ? 250 : 0, high = a.high - long * Math.tan(e.gs); vsHold(clamp(-o.gs * Math.sin(e.gs) - 0.3 * high, -(s.jet ? 7.5 : 5.5), 1.5) - (bad && o.agl < 15 ? 1.6 : 0), dt); speed(ias, dt); } }

  // ---- what each flight's steps ask for
  const F = {
    takeoff(ph, dt) { const d = stepDef(), e = sim().tuned;
      if (ph === 'roll' || ph === 'taxi' || ph === 'hold') taxiTo(d.to(sim(), {}), dt);
      else if (ph === 'line') { const pos = sim().craft.pos, t = d.to(sim(), {}), near = Math.hypot(t.x - pos.x, t.z - pos.z) < 14; if (near || m.lined) { m.lined = true; taxiTo({ x: pos.x + Math.sin(e.hdg) * 60 - 0, z: pos.z - Math.cos(e.hdg) * 60 }, dt, 3); } else taxiTo(t, dt, 4); }
      else takeoff(e, dt, 75 * KT); },
    level(ph, dt) { head(330 * DEG, dt); altHold(2500 * FT, dt); speed(95 * KT, dt); },
    turns(ph, dt) { altHold(2500 * FT, dt); speed(92 * KT, dt); if (ph === 'bank') bank(-30 * DEG, dt); else head((ph === 'west' ? 240 : ph === 'east' ? 60 : 330) * DEG, dt, 30 * DEG); },
    stall(ph, dt) { bank(0, dt);
      if (ph === 'slow') { c.throttle = m.thr = 0; altHold(4000 * FT, dt); }
      else if (ph === 'flaps') { c.flaps = S().flaps.length - 1; altHold(4000 * FT, dt); }
      else if (ph === 'stall') { m.pull = Math.min(1, (m.pull || 0.2) + dt * 0.12); c.pitch = m.pull; }
      else if (ph === 'recover') { m.rt = (m.rt || 0) + dt; c.throttle = m.thr = 1; if (m.rt < 1.5) c.pitch = -0.35; else vsHold(0, dt); }
      else { c.flaps = 0; c.throttle = 1; climbAt(74 * KT, dt); } },
    descent(ph, dt) { head(330 * DEG, dt); if (ph === 'level') { altHold(1800 * FT, dt, 2.6); speed(90 * KT, dt); } else { vsHold(-2.54, dt); speed(80 * KT, dt); } },
    landing(ph, dt) { land(dt); }, crosswind(ph, dt) { land(dt); }, precision(ph, dt) { land(dt, { ias: 50 * KT }); },
    instruments(ph, dt) { if (ph === 'catch' || ph === 'follow') land(dt, { ias: 90 * KT, flaps: 0 }); else land(dt); },
    highstone(ph, dt) { if (ph === 'valley' && appr().toThr > 2600) { c.flaps = 1; goTo(stepDef().to(sim(), {}), dt, Math.max(sim().tuned.elev + 190, O().alt - 99), 60 * KT); } else land(dt, { ias: 50 * KT }); },
    gale(ph, dt) { land(dt, { ias: 137 * KT }); }, nightils(ph, dt) { land(dt, { ias: 137 * KT }); },
    glide(ph, dt) { const o = O(), e = sim().tuned;
      if (ph === 'cruise') { bank(0, dt); altHold(3500 * FT, dt); return; }
      c.throttle = 0; const a = appr();
      if (o.agl < 4 || m.down || (o.onGround && m.flown)) { land(dt); return; }
      m.flown = true; const out = clamp(a.toThr, 0, 1700), tx = e.x - Math.sin(e.hdg) * out, tz = e.z + Math.cos(e.hdg) * out, pos = sim().craft.pos, far = Math.hypot(tx - pos.x, tz - pos.z);
      if (!m.final && (far < 250 || (Math.abs(a.across) < 120 && a.toThr > 0))) m.final = true;
      if (m.final) head(e.hdg - clamp(Math.atan(a.across / 300), -0.6, 0.6), dt, 25 * DEG, true); else head(Math.atan2(tx - pos.x, -(tz - pos.z)), dt, 25 * DEG, true);
      const high = m.final ? a.high : 0; c.flaps = !m.final ? 0 : high > 45 ? 3 : high > 20 ? Math.max(c.flaps || 0, 2) : high > 5 ? Math.max(c.flaps || 0, 1) : (c.flaps || 0);
      climbAt((c.flaps >= 2 ? 63 : 68) * KT + (high > 80 ? 8 * KT : 0), dt); },
    island(ph, dt) { const d = stepDef(), o = O();
      if (ph === 'away') { takeoff(CW.FIELDS.alder.ends[0], dt, 75 * KT); return; }
      const goal = CW.FIELDS.gannet.ends[0], a = CW.nav.approach(sim().craft.pos, goal, {});
      if (a.toThr < 2300 && Math.abs(a.across) < 500 || m.fin) { if (!m.fin && sim().tuned !== goal) return (m.err = 'landing guide is not on gannet 06: ' + sim().tuned.field + ' ' + sim().tuned.id, void 0); m.fin = true; land(dt); return; }
      c.yaw = 0; const slow = ph === 'join'; c.flaps = slow ? 1 : 0; goTo(slow ? CW.FIELDS.gannet.at(-1500, 0, {}) : d.to(sim(), {}), dt, slow ? 22 + 150 : 1500 * FT, null);
      if (slow) speed(75 * KT, dt); else c.throttle = m.thr = 1; },
    free(ph, dt) { if (sim().opts.start === 'final') land(dt); else takeoff(sim().tuned, dt); }
  };

  P.begin = async function (opts, variant) { v = variant || 'good'; c = {}; m = { gi: 0, ci: 0, thr: 0, lastIas: 0 }; log = [];
    let s = 12345 + (opts.seed || 0); rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    CW.test.release(); CW.test.freeze(true); const o2 = opts.mode === 'free' ? opts : Object.assign({}, CW.flights.options(opts.mode, opts.id), opts);
    await CW.test.start(o2); CW.test.events(); const k = sim().craft.controls; m.thr = k.throttle; m.lastIas = O().ias; c.flaps = k.flaps; c.gear = k.gear; return P.status(); };
  P.status = function () { const st = CW.test.state(), ph = CW.flights.phase(); return { state: st.state, t: st.time, phase: ph ? ph.id : null, index: ph ? ph.index : -1, crashed: st.crashed, result: st.result, err: m.err || null,
    ias: st.craft ? +(st.craft.out.ias / KT).toFixed(1) : 0, altFt: st.craft ? Math.round(st.craft.out.alt / FT) : 0, agl: st.craft ? +st.craft.out.agl.toFixed(1) : 0, log }; };
  P.advance = function (seconds, dt) { dt = dt || 0.05; const key = sim().opts.mode === 'free' ? 'free' : sim().opts.id;
    for (let n = Math.round(seconds / dt); n > 0 && CW.state() === 'play'; n--) { const ph = CW.flights.phase(), id = ph ? ph.id : null;
      if (v === 'idle') c = {}; else if (v === 'throttle') c = { throttle: 1, parkBrake: false };
      else if (v === 'random') { if (rnd() < 0.1) c = { pitch: rnd() * 2 - 1, roll: rnd() * 2 - 1, yaw: rnd() * 2 - 1, throttle: rnd(), brake: rnd() < 0.3 ? 1 : 0, flaps: Math.floor(rnd() * S().flaps.length), parkBrake: rnd() < 0.2 }; }
      else F[key](id, dt);
      m.lastIas = O().ias; if (v !== 'idle') CW.test.input(c); CW.test.step(dt);
      for (const e of CW.test.events()) if (/touchdown|crash|liftoff|landed|modeEnd|stall/.test(e.name || e.type || e[0] || '')) log.push(e); }
    return P.status(); };
})();
