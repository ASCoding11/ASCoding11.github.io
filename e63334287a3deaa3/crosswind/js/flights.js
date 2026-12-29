/* Crosswind flights: runs the lesson or challenge in hand, coaches a free flight (always one next thing to do), times
   everything in sim time, watches the landing and writes the report and the result. Also keeps the logbook. */
(function () {
  'use strict';
  const F = CW.flights = {}, { KT, FT, FPM, DEG, clamp, wrap } = CW;
  const LIMIT = 600, STARS = [60, 75, 90];
  let sim = null, def = null, m = {}, index = 0, held = 0, over = false, coach = null, coachT = 0, crashT = -1, unlogged = 0;
  const phaseOut = { id: '', index: 0, count: 0, text: '', progress: 0, keys: null, mark: null, to: null, name: '' };

  const find = (mode, id) => (mode === 'lesson' ? CW.LESSONS : mode === 'challenge' ? CW.CHALLENGES : []).find(d => d.id === id) || null;
  F.find = find;
  F.options = (mode, id) => { const d = find(mode, id); return d ? Object.assign({ mode, id, craft: d.craft }, d.options, { assist: CW.S.assist }) : { mode: 'free' }; };

  // ---------------------------------------------------------------- the free flight coach: [id, text, keys, mark, done(), next]
  const o = () => sim.craft.out, k = () => sim.craft.controls, kt = v => Math.round(v / KT);
  const lineUp = () => sim.end.oneWay ? { x: sim.end.x, z: sim.end.z } : { x: sim.end.x + Math.sin(sim.end.hdg) * 40, z: sim.end.z - Math.cos(sim.end.hdg) * 40 };
  const onRw = () => CW.nav.onRunway(sim.craft.pos.x, sim.craft.pos.z, o().hdg);
  const jet = () => sim.spec.jet;
  const COACH = {
    park: { text: 'Release the brake, add a little power, taxi to the runway.', keys: ['parkBrake', 'thrUp', 'yawL', 'yawR'], to: lineUp, done: () => { const r = onRw(); return !!r && Math.abs(r.across) < r.field.wid / 2 && Math.abs(wrap(o().hdg - r.end.hdg)) < 20 * DEG; }, next: 'power' },
    power: { text: 'Full power. Hold it and let the aircraft roll.', keys: ['thrUp'], done: () => k().throttle > 0.85 || !o().onGround, next: 'run' },
    run: { text: 'Keep straight down the white line. Watch the speed.', keys: ['yawL', 'yawR'], mark: () => ({ ias: kt(sim.spec.v.r) }), done: () => o().ias >= sim.spec.v.r * 0.95 || !o().onGround, next: 'rotate' },
    rotate: { text: 'Now ease the nose up. Gently.', keys: ['noseUp'], mark: () => ({ ias: kt(sim.spec.v.r) }), done: () => !o().onGround && o().agl > 8, next: 'climb' },
    climb: { text: 'You are flying. Climb with the nose just above the horizon.', keys: ['noseUp', 'noseDown'], mark: () => ({ ias: kt(sim.spec.v.y) }), done: () => o().agl > (jet() ? 450 : 150), next: 'turn' },
    turn: { text: 'Try a turn: bank, then level the wings.', keys: ['rollL', 'rollR'], done: () => coachT > 2 && Math.abs(o().bank) > 15 * DEG, next: 'free', after: 30 },
    free: { text: 'The sky is yours. Change the view, or open the map.', keys: ['view', 'map', 'checklist'], done: () => coachT > 14, next: null },
    air: { text: 'You are flying. Bank to turn, nose to climb or dive.', keys: ['rollL', 'rollR', 'noseUp', 'noseDown'], done: () => coachT > 15, next: 'free' },
    final: { text: 'On final. Aim at the start of the runway.', keys: ['noseUp', 'noseDown', 'thrUp', 'thrDown'], mark: () => ({ ias: kt(sim.spec.v.app) }), done: () => o().agl < (jet() ? 18 : 9), next: 'flare' },
    flare: { text: 'Power off, ease the nose up, and let it settle.', keys: ['thrDown', 'noseUp'], done: () => o().onGround || o().agl > 60, next: 'brake' },
    brake: { text: 'Brake and keep straight.', keys: ['brake', 'thrDown'], done: () => o().gs < 2 || !o().onGround, next: null }
  };
  function setCoach(id) { coach = id; coachT = 0; const c = id && COACH[id]; if (c) say(id, 0, 0, c.text, c.keys, c.mark ? c.mark() : null, c.to || null, ''); }

  function say(id, i, count, text, keys, mark, to, name) {
    Object.assign(phaseOut, { id, index: i, count, text, keys: keys || null, mark: mark || null, to: to || null, name, progress: 0 });
    CW.emit('step', { id, index: i, text });
  }
  function begin(i) { index = i; held = 0; const s = def.steps[i]; say(s.id, i, def.steps.length, s.text, s.keys, s.mark, s.to, def.name); }

  // the hours flown go into the logbook whenever the clock stops: a pause, a report, a new start, the menu
  function logHours() { if (unlogged > 0) { CW.save.log.hours += unlogged / 3600; unlogged = 0; CW.persist(); } }
  // what a lesson or challenge does not allow: tuning another runway, the automatic landing, and in an airliner challenge any autopilot low down
  F.set = () => !!def;
  F.apLow = s => !!def && s.opts.mode === 'challenge' && s.spec.jet && s.craft.out.agl < 1000 * CW.FT;

  F.init = () => {
    CW.on('state', e => { if (e.to !== 'play') logHours(); });
    CW.on('touchdown', touchdown);
    CW.on('liftoff', () => { if (m) m.lifted = true; });
    CW.on('crash', e => { if (sim && crashT < 0) { crashT = sim.t; m.why = e.why; } });
  };
  F.begin = s => {
    logHours(); sim = s; const op = s.opts; def = find(op.mode, op.id); m = {}; index = 0; held = 0; over = false; crashT = -1; coach = null;
    CW.save.log.flights++; CW.persist();
    if (def) { if (def.goal) { s.tuned = CW.end(def.goal[0], def.goal[1]); CW.emit('tuned', { field: def.goal[0], end: def.goal[1] }); } begin(0); }
    else setCoach(op.start === 'park' ? 'park' : op.start === 'final' ? 'final' : op.start === 'air' ? 'air' : 'power');
  };
  F.end = () => { logHours(); def = null; coach = null; over = true; };
  F.phase = () => def ? (over ? null : phaseOut) : coach ? phaseOut : null;
  F.data = () => m;                       // (the HUD reads the hold timer and the report)

  // ---------------------------------------------------------------- the landing
  function touchdown(e) {
    if (!sim || !sim.craft || !m.high || over) return;
    const r = m.report;
    if (r && e.bounce > 0) { r.bounce = e.bounce; if (-e.vs > r.vs) r.vs = -e.vs; grade(r); return; }
    const on = CW.nav.onRunway(e.x, e.z, e.hdg), end = on ? on.end : sim.tuned, f = CW.FIELDS[end.field];
    const a = CW.nav.approach({ x: e.x, y: 0, z: e.z }, end);
    m.report = { field: end.field, end: end.id, onRunway: !!on, vs: Math.max(0, -e.vs), centre: on ? on.across : a.across, along: on ? on.along : -a.toThr, aimOff: 0, ias: e.ias, pitch: e.pitch, bank: e.bank, crab: e.crab, bounce: e.bounce || 0, roll: 0, points: 0, grade: 'E', word: '', advice: '', len: f.len, wid: f.wid, aim: f.aim, x: e.x, z: e.z, stopAlong: 0, stopAcross: 0 };
    m.said = false; grade(m.report);
  }
  // 100, less what was wrong (plan: sink 45, centreline 20, aim 20, bounces 20, bank and crab 5 each)
  function grade(r) {
    const fpm = r.vs / FPM; r.aimOff = r.along - r.aim;
    const sink = 45 * clamp((fpm - 150) / 550, 0, 1), centre = 20 * clamp((Math.abs(r.centre) - 2) / (r.wid / 2 - 2), 0, 1), aim = 20 * clamp((Math.abs(r.aimOff) - 60) / 340, 0, 1);
    const bounce = Math.min(20, r.bounce * 10), bank = Math.abs(r.bank) > 5 * DEG ? 5 : 0, crab = Math.abs(r.crab) > 8 * DEG ? 5 : 0;
    r.points = r.onRunway ? Math.max(0, Math.round(100 - sink - centre - aim - bounce - bank - crab)) : 0;
    r.grade = !r.onRunway ? 'E' : r.points >= 90 ? 'A' : r.points >= 75 ? 'B' : r.points >= 60 ? 'C' : r.points >= 40 ? 'D' : 'E';
    r.word = fpm < 150 ? 'Smooth' : fpm < 300 ? 'Good' : fpm < 450 ? 'Firm' : fpm < 700 ? 'Hard' : 'Damaged';
    const worst = Math.max(sink, centre, aim, bounce, bank, crab);
    r.advice = !r.onRunway ? 'You touched down off the runway. Go around when it does not look right.' : worst < 4 ? 'Centreline, speed and touch: all good.' :
      worst === sink ? 'Start easing the nose up a little earlier, and hold it there.' : worst === centre ? 'Fix the line early: small banks while you still have height.' :
      worst === aim ? (r.aimOff > 0 ? 'You floated long. Take the power off sooner and cross lower.' : 'You landed short. Keep two white and two red to the end.') :
      worst === bounce ? 'After a bounce, hold the nose up and let it settle.' : worst === bank ? 'Level the wings just before you touch.' : 'Straighten the nose with rudder just before you touch.';
  }

  // ---------------------------------------------------------------- ends
  const CRASH = {
    hard: 'You hit the ground too hard. Ease the nose up sooner.', terrain: 'You flew into the ground. Keep height until you can see your way.', water: 'You went into the sea. Watch the height over water.',
    gear: 'The wheels were not down. Lower the gear before landing.', wing: 'A wing tip hit the ground. Keep the wings level near it.', nose: 'The nose hit first. Land on the main wheels, nose held up.',
    tail: 'The tail hit. Raise the nose less near the ground.', obstacle: 'You hit something. Climb before you turn.', overspeed: 'Too fast: the airframe broke. Pull the power back in a dive.',
    overload: 'Pulled too hard: the wing broke. Be gentle at speed.', lost: 'You flew far out to sea and were lost. The map shows the way home.'
  };
  const FAIL = {
    time: 'Time ran out. Try again and follow the step at the top.', low: 'Too low to carry on safely. Keep more height in hand.', offrunway: 'You touched down off the runway. Go around when it does not look right.',
    field: 'You landed at the wrong airfield. Follow the arrow to the right one.',
    missed: 'You flew past the runway. Start down earlier next time.'
  };
  F.why = why => CRASH[why] || FAIL[why] || '';
  const sec = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function lines(r, time) {
    const l = [];
    if (r) {
      const fpm = Math.round(r.vs / FPM);
      l.push({ label: 'Sink rate', value: fpm + ' fpm', limit: 'under 300 fpm', ok: fpm < 300 },
        { label: 'Off centre', value: Math.abs(r.centre).toFixed(1) + ' m', limit: 'under 5 m', ok: r.onRunway && Math.abs(r.centre) < 5 },
        { label: 'From the aim point', value: (r.aimOff >= 0 ? '+' : '') + Math.round(r.aimOff) + ' m', limit: 'within 100 m', ok: Math.abs(r.aimOff) < 100 },
        { label: 'Speed', value: Math.round(r.ias / KT) + ' kt', limit: 'about ' + Math.round(sim.spec.v.app / KT) + ' kt or less', ok: r.ias < sim.spec.v.app * 1.1 },
        { label: 'Bank', value: Math.abs(r.bank / DEG).toFixed(0) + '°', limit: 'under 5°', ok: Math.abs(r.bank) < 5 * DEG });
      if (r.bounce) l.push({ label: 'Bounces', value: String(r.bounce), limit: 'none', ok: false });
    }
    l.push({ label: 'Time', value: sec(time), limit: '', ok: true });
    return l;
  }
  function finish(why, crashed) {
    if (over) return; over = true;
    const op = sim.opts, r = m.report || null;
    const score = !why && !crashed && def ? clamp(def.score(sim, m), 0, 100) : 0;
    const need = !def ? 101 : def.steps.some(s => s.land) ? (op.mode === 'challenge' ? 60 : 40) : 40;
    const passed = !why && !crashed && score >= need && (!r || r.onRunway);
    const stars = passed ? Math.max(1, STARS.filter(n => score >= n).length) : 0;
    const gradeL = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'E';
    if (def) {
      const store = op.mode === 'lesson' ? CW.save.school : CW.save.chal, old = store[def.id] || {};
      store[def.id] = { done: !!(old.done || passed), stars: Math.max(old.stars || 0, stars), best: Math.max(old.best || 0, passed ? score : 0), grade: passed && score >= (old.best || 0) ? gradeL : old.grade || '' };
      CW.persist();
    }
    const advice = crashed ? CRASH[crashed] || '' : why ? FAIL[why] || '' : r && def.steps.some(s => s.land) ? r.advice : passed ? 'Nicely flown. On to the next one.' : 'Not quite. Fly it again, smoothly.';
    CW.emit('modeEnd', { mode: op.mode, id: op.id || null, passed, stars, grade: passed || r ? gradeL : 'E', score, crashed: crashed || null, why: why || null, landing: r, lines: def || r ? lines(r, sim.t) : [], advice });
  }

  // ---------------------------------------------------------------- 120 times a second
  F.step = (dt, s) => {
    sim = s; unlogged += dt; const c = s.craft; if (!c || over) return;
    if (s.ap && s.ap.on && F.apLow(s)) s.ap.off('low');
    if (crashT >= 0) { if (s.t - crashT >= 3) finish('', m.why); return; }
    const out = c.out;
    if (out.agl > 6) { m.high = true; m.air = (m.air || 0) + dt; } else m.air = 0;
    const r = m.report;
    if (r) {
      if (out.onGround) {
        r.roll = Math.hypot(c.pos.x - r.x, c.pos.z - r.z);
        if (r.onRunway && out.gs > 8 && !CW.nav.onRunway(c.pos.x, c.pos.z, out.hdg, 3)) { r.onRunway = false; grade(r); }
        if (!m.said && out.gs < 15 * KT) { m.said = true; CW.save.log.landings++; CW.save.log.best = Math.max(CW.save.log.best, r.points); CW.persist(); CW.emit('landed', r); }
      } else if (m.air > 6 && out.agl > 25) {      // away again: a touch and go, or a go-around
        m.report = null; if (def && def.steps[index].stop) begin(index - 1); else if (!def) setCoach('climb');
      }
    }
    if (crashT >= 0) return;
    if (def) {
      if (def.failAt && !m.failed && s.t >= def.failAt) { m.failed = true; c.failEngine(0); }
      let st = def.steps[index];
      if (m.report && !st.land && !st.stop && (!def.goal || m.report.field === def.goal[0])) { const i = def.steps.findIndex(q => q.land); if (i > index) { begin(i); st = def.steps[i]; } }
      const why = (def.goal && st.stop && m.report && m.report.field !== def.goal[0] ? 'field' : '') || (st.fail && st.fail(s, m)); if (why) return finish(why);
      if (s.t > (def.limit || LIMIT)) return finish('time');
      if (st.until(s, m)) held += dt; else held = 0;
      phaseOut.progress = st.hold ? clamp(held / st.hold, 0, 1) : 0;
      if (held >= (st.hold || dt * 0.5)) { if (index + 1 < def.steps.length) { CW.audio.play('tick'); begin(index + 1); } else finish(''); }
    } else {
      coachT += dt;
      // a free flight that comes back down to land is coached again
      if (!coach && out.agl < (jet() ? 250 : 120) && out.vs < -1 && !out.onGround) { const a = CW.nav.approach(c.pos, s.tuned); if (a.toThr > 0 && a.toThr < 4000 && Math.abs(a.across) < 250) setCoach('final'); }
      if (coach) {
        const q = COACH[coach];
        if ((coach === 'power' || coach === 'run') && !out.onGround && out.agl > 8) setCoach('climb');
        else if (q.done() || (q.after && coachT > q.after)) { if (q.next) setCoach(q.next); else coach = null; }
      }
    }
  };
})();
