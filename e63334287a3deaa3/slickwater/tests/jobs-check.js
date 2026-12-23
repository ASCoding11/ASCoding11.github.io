/* Jobs check: BASE=... node tests/jobs-check.js [job id ...]   (exit 1 on any failure). About 5 minutes for all of it.
   Every job from the second milestone and the car orders, each driven by the scripted player in bot.js through the real
   input actions, with traffic, people and the Harbor Patrol running:
     1. walk into the start ring, do it wrong, and see it fail for the right reason, at no cost
     2. try again from the Jobs list and finish it: the pay, the bonus, the saved best time and what it unlocks
   The driver is allowed TRIES goes at finishing, because it drives worse than a person; the time printed is a finished go. */
const { open } = require('./bot.js');
const TRIES = +process.env.TRIES || 6, only = process.argv.slice(2);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const done = (l) => l.reduce((o, k) => { o[k] = { done: true, best: 999 }; return o; }, {});
const F2 = ['borrowed-time', 'lunch-rush'];
const JOBS = {
  'wedding-cake': { need: F2, at: 'diner', pay: 450, why: /pudding/, opens: 'keep-it-running' },
  'slow-tail': { need: F2, at: 'garage', pay: 400, why: /lost him/, opens: 'golden-gull' },
  'golden-gull': { need: F2.concat('slow-tail'), at: 'lookout', pay: 700, why: /guard saw/ },
  'shopping-list': { need: F2.concat('slow-tail'), at: 'garage', pay: 600, why: /buyer has gone/ },
  'keep-it-running': { need: F2.concat('wedding-cake'), at: 'diner', pay: 650, why: /without Dov/ },
  'evidence': { need: F2.concat('slow-tail', 'wedding-cake', 'golden-gull', 'keep-it-running'), at: 'depot', pay: 1000, why: /guard saw/ },
  'car-order': { need: ['borrowed-time'], at: 'garage', pay: 0, why: /went elsewhere/ }
};
/* The drivers, in the page. bad: how to get it wrong; good: how to do it. Each returns when the job is over or it gave up. */
function drivers() {
  const SW = window.SW, M = SW.mission, P = SW.player, S = SW.sites, C = SW.city, on = (id) => !!M.active && M.active.id === id && SW.state === 'play', st = () => M.ctx.state, heat = () => SW.heat.level > 0, ob = () => M.objective;
  const own = () => { const v = SW.garage.own; return v && !v.removed && Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 60 ? v : B.nearCar(80, (c) => c.owner !== 'mission' && c.driver !== 'patrol'); };
  const ride = () => { if (P.mode === 'car') return true; for (let k = 0; k < 4 && P.mode === 'foot'; k++) { const v = own(); if (!v) { B.step(60); continue; } B.getIn(v, 25); } return P.mode === 'car'; };
  const go = (id, x, z, o) => { let n = 0; while (on(id) && n++ < 14 && !(o.end && o.end())) { if (P.mode === 'foot') { const w = o.car && !o.car.removed ? o.car : own(); if (!w) { B.step(60); continue; } B.getIn(w, 25); continue; } if (heat() && !o.brave) { B.lose(90, () => !on(id)); if (heat()) return false; continue; } const r = B.drive(x, z, Object.assign({ v: 16, vc: 7.5, stopR: 5, max: 120, until: () => !on(id) || (o.end && o.end()) || (heat() && !o.brave) }, o)); if (r.ok && !r.early) return true; } return !!(o.end && o.end()); };
  const stop = (secs, end) => { for (let k = 0; k < secs * 30 && !end(); k++) { __sw.press('moveZ', P.vehicle && P.vehicle.speed > 0.4 ? -1 : 0); B.step(2); } B.keys(); };
  const hop = () => { if (P.mode !== 'car') return; for (let q = 0; q < 150 && P.vehicle && Math.abs(P.vehicle.speed) > 0.5; q++) { __sw.press('moveZ', P.vehicle.speed > 0 ? -1 : 1); B.step(1); } B.keys(); B.tapUse(); B.step(20); };          // stop and get out
  const D = window.D = {
    'wedding-cake': {
      bad(id) { B.getIn(st().van, 30); for (let k = 0; k < 8 && on(id); k++) { const p = C.places[k % 2 ? 'garage' : 'depot']; B.drive(p.x, p.z, { v: 26, vc: 16, wild: true, stop: false, stopR: 20, max: 40, until: () => !on(id) }); } },
      good(id) { const s = st(), w = { x: 1 * 96 + 16 + 40, z: 7 * 96 + 10.5 }; B.getIn(s.van, 30); B.gentle = true; const o = { v: 12.5, vc: 5.5, soft: true, car: s.van }; go(id, w.x, w.z, o); go(id, w.x, w.z, o); go(id, w.x, w.z, o); B.gentle = false; B.step(60); return 'cake ' + Math.round(s.cake * 100) + ' %'; }
    },
    'slow-tail': {
      bad(id) { for (let k = 0; k < 80 && on(id); k++) B.step(60); },
      good(id) {
        const s = st(); if (!ride()) return 'no car'; let near = 99, far = 0;
        const over = () => !on(id) || !s.fenn || !s.fenn.veh || M.phase === 'leave', trail = []; let i = 0;
        const follow = () => {                          // along the trail he leaves, at his speed, about 42 m back
          const f = s.fenn.veh, l = trail[trail.length - 1]; if (!l || Math.hypot(f.pos.x - l.x, f.pos.z - l.z) > 2) trail.push({ x: f.pos.x, z: f.pos.z });
          const d = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z); if (M.phase === 'tail') { near = Math.min(near, d); far = Math.max(far, d); }
          while (i < trail.length - 1 && Math.hypot(trail[i].x - P.pos.x, trail[i].z - P.pos.z) < 7 + (P.vehicle ? P.vehicle.speed * 0.35 : 0)) i++;
          const v = SW.clamp(f.speed + (d - 42) * 0.4, 0, 20); return { x: trail[i].x, z: trail[i].z, v: v < 1.5 ? 0 : v };
        };
        for (let k = 0; k < 6 && M.phase === 'meet' && on(id); k++) { if (!ride()) return 'no car'; B.drive(s.fenn.veh.pos.x, s.fenn.veh.pos.z, { v: 9, vc: 6, stop: false, stopR: 8, max: 40, until: () => over() || M.phase !== 'meet' }); }
        for (let k = 0; k < 8 && !over(); k++) { if (!ride()) return 'no car'; B.drive(0, 0, { stop: false, stopR: 0, max: 240, until: over, follow }); }
        if (on(id)) { const g = C.places.depot; go(id, g.x, g.z, {}); } return 'nearest ' + Math.round(near) + ' m, furthest ' + Math.round(far) + ' m';
      }
    },
    'golden-gull': burglar('lookout', [3, 2], () => [{ x: S.lookout.gull.x, z: S.lookout.gull.z, r: 1.5, hold: 1.6 }], () => C.places.pier),
    'evidence': burglar('depot', [0, 2, 0], () => [{ x: S.depot.gateAt.x, z: S.depot.gateAt.z, r: 1.2, hold: 4.4 }, { x: S.depot.ledger.x, z: S.depot.ledger.z, r: 1.5, hold: 2.6 }], () => C.places.diner),
    'shopping-list': {
      bad(id) { M.clock.add(4 - M.clock.left); B.step(300); },
      good(id) {
        const s = st(), g = C.places.garage, left = [];
        while (on(id) && s.n < 3) {
          const n = s.n, v = s.list[n], near = () => Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 34;
          if (P.vehicle !== v) { if (!near()) go(id, v.pos.x, v.pos.z, { v: 20, end: near }); hop(); B.getIn(v, 25); if (P.vehicle !== v) continue; }
          go(id, g.x, g.z, { v: 20, car: v, stopR: 6, end: () => s.n !== n }); stop(3, () => s.n !== n); left.push(s.clock ? Math.round(s.clock.left) : -1); B.step(10);
        }
        return 'clock left after each ' + left;
      }
    },
    'keep-it-running': {
      bad(id) { B.getIn(st().lent, 25); if (!ride()) return; const e = { x: 4 * 96 + 56, z: 4 * 96 + 10.5 }; go(id, e.x, e.z, { end: () => M.phase === 'board' }); stop(4, () => M.phase !== 'go'); __sw.press('moveZ', 1); B.step(240); B.keys(); B.step(600); },
      good(id) { const s = st(), e = { x: 4 * 96 + 56, z: 4 * 96 + 10.5 }; B.getIn(s.lent, 25); if (!ride()) return 'no car'; for (let k = 0; k < 4 && on(id) && M.phase === 'go'; k++) { go(id, e.x, e.z, { stopR: 5, end: () => M.phase === 'board' }); stop(4, () => M.phase !== 'go'); } stop(25, () => M.phase !== 'board');
        B.keys(); const sw = s.swap, near = () => Math.hypot(sw.pos.x - P.pos.x, sw.pos.z - P.pos.z) < 30;
        for (let k = 0; k < 14 && on(id) && M.phase === 'swap'; k++) {          // unhurried while nobody has seen us, away from them when somebody has
          if (SW.heat.seen) { B.lose(40, () => !on(id) || !SW.heat.seen); continue; }
          if (P.mode === 'car' && !near()) { B.drive(s.spot.x, s.spot.z, { v: 18, vc: 8, max: 60, until: () => !on(id) || SW.heat.seen || near() }); if (!near()) continue; }
          hop(); B.getIn(sw, 20);
        }
        const pier = C.places.pier; go(id, pier.x, pier.z, {}); go(id, pier.x, pier.z, {}); return s.clean ? 'clean swap' : 'seen swapping'; }
    },
    'car-order': {
      bad(id) { const s = st(); s.end.add(3 - s.end.left); B.step(260); },
      good(id) {
        const s = st(), g = C.places.garage, fit = (c) => c.type === s.type && c.owner !== 'own', right = () => P.mode === 'car' && fit(P.vehicle); let seenAt = null; ride();
        for (let n = 0; n < 40 && on(id) && M.phase !== 'done'; n++) {
          if (right()) { go(id, g.x, g.z, { car: P.vehicle, stopR: 6, v: 17 }); stop(3, () => !on(id)); continue; }
          if (heat()) { if (ride()) B.lose(90, () => !on(id)); continue; }
          const v = B.nearCar(220, (c) => fit(c) && c.parked) || B.nearCar(60, (c) => fit(c) && c.driver === 'ai' && c.speed < 4), o = v ? v.pos : ob();
          const near = () => !!v && Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 32;
          if (P.mode === 'car' && !near()) { B.drive(o.x, o.z, { v: 17, vc: 7.5, stopR: 9, max: v ? 40 : 12, until: () => !on(id) || near() || heat() }); if (!near()) continue; }
          if (v) { hop(); B.getIn(v, 25); } else ride();
        }
        return s.name + ', pay for a perfect one $' + s.pay; }
    }
  };
  function burglar(site, from, pts, to) {
    const Z = S[site], sneak = (id, list) => B.sneak(list, { zone: Z.zone, rounds: B.rounds(Z.guards.map((g, i) => ({ path: g, zone: Z.zone, from: from[i] })), 300), time: () => (M.ctx ? M.ctx.time : 1e9), over: () => !on(id) });
    return {
      bad(id) { const g = () => SW.actors.list.filter((a) => a.guard)[0]; if (site === 'depot') B.walkTo(Z.out.east.x, 480, 2, 40, true); if (site === 'depot') B.walkTo(Z.out.east.x + 2, Z.out.east.z, 1.5, 40, true); else B.walkTo(Z.out.front.x, Z.out.front.z, 1.2, 20, true); for (let k = 0; k < 60 && on(id); k++) { const a = site === 'depot' ? SW.actors.list.filter((q) => q.guard)[2] : g(); B.walkTo(a.x, a.z, 1.5, 1, true); B.step(10); } },
      good(id) { B.worst = 0; const car = SW.garage.own; const r = sneak(id, pts().concat([{ x: car.pos.x + 1.9 * Math.cos(car.yaw), z: car.pos.z - 1.9 * Math.sin(car.yaw), r: 1.8 }])); if (!r.ok) return JSON.stringify(r); if (!ride()) return 'no car'; const e = to(); go(id, e.x, e.z, {}); go(id, e.x, e.z, {}); return 'sneaking ' + Math.round(r.t) + ' s, never noticed: ' + (r.worst === 0); }
    };
  }
}
(async () => {
  let b = null; const times = [];
  for (const id of Object.keys(JOBS)) {
    if (only.length && !only.includes(id)) continue;
    const J = JOBS[id], save = { v: 1, cash: 100, missions: done(J.need), garage: { owned: { car: [1] }, worn: { car: 1 } }, hints: { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 } };
    const o = await open({ q: 'low', save, browser: b }); b = o.b; const p = o.p, t0 = Date.now(); await p.evaluate(drivers);
    // 1. from the ring, and wrong
    const r = await p.evaluate((a) => { const M = SW.mission; __sw.start(); B.draw(false); B.step(20); const id = a.id, d = M.list.find((q) => q.id === id), s = typeof d.start === 'string' ? SW.city.places[d.start] : d.start, st = SW.sites[a.at].stand; SW.player.place(st.x, st.z, 0); SW.garage.home(a.at); B.step(10);
      if (!M.available().includes(d)) SW.save.missions[M.available().find((q) => q.start === d.start).id] = { done: true, best: 9 };         // another job is first in this ring: put it out of the way
      for (let k = 0; k < 4 && !M.active; k++) { SW.player.place(s.x - 7, s.z + 3.2, 0); B.step(10); B.walkTo(s.x, s.z, 1.5, 12); B.step(70); } const started = M.active && M.active.id; SW.mission.list.forEach((q) => { if (q.id !== id && !a.need.includes(q.id)) delete SW.save.missions[q.id]; });
      let why = ''; SW.on('mission:fail', (m, w) => { why = w; }); const cash = SW.save.cash; if (started === id) D[id].bad(id); return { started, why, over: !M.active, cash: SW.save.cash - cash, state: SW.state, errors: SW.errors }; }, { id, at: J.at, need: J.need });
    ok(r.started === id, id + ': starts from its ring'); ok(r.over && J.why.test(r.why) && r.cash === 0, id + ': fails when done badly, "' + r.why + '", and costs nothing');
    // 2. again from the Jobs list, and right
    let g = null, tries = 0;
    while (tries < TRIES && !(g && g.done)) {
      tries++;
      g = await p.evaluate((a) => { const M = SW.mission, id = a.id; if (SW.state !== 'play') SW.game.respawn(); B.step(30 + a.k * 47); let done = null, why = ''; if (!window.__h) { window.__h = 1; SW.on('mission:done', (m, d) => { window.__done = d; }); SW.on('mission:fail', (m, w) => { window.__why = w; }); } window.__done = null; window.__why = '';
        const can = id === 'car-order' ? (SW.player.place(SW.sites.garage.stand.x, SW.sites.garage.stand.z, 0), SW.garage.home('garage'), SW.heat.clear(), M.start(id)) : M.replay(id); const c0 = SW.save.cash; const note = can ? D[id].good(id) : 'would not start'; done = window.__done; why = window.__why;
        return { done, why, note, paid: SW.save.cash - c0, saved: JSON.parse(localStorage.getItem('slickwater:save')).missions[id], open: M.available().map((d) => d.id), hp: Math.round(SW.player.health), errors: SW.errors.slice(), snap: B.snap(), active: M.active && M.active.id, wallet: SW.player.cash === SW.save.cash, quarter: Math.round(M.list.find((d) => d.id === id).reward / 20) * 5 }; }, { id, k: tries });
      if (!g.done) console.log('     go ' + tries + ' not finished: ' + (g.why || 'gave up') + ' | ' + g.note + ' | ' + JSON.stringify(g.snap));
    }
    if (ok(!!g.done, id + ': tried again from the Jobs list and finished, on go ' + tries)) {
      ok(g.paid === g.done.reward + g.done.prize && g.done.prize === (g.done.medal === 3 ? g.quarter : 0) && (id === 'car-order' ? g.paid >= 75 : g.paid >= J.pay) && g.wallet, id + ': pays $' + g.paid + (g.done.bonus ? ', $' + g.done.bonus + ' of it bonus' : ', no bonus') + (g.done.prize ? ', $' + g.done.prize + ' for a first gold' : ''));
      ok(!!g.saved && g.saved.done && g.saved.best > 0, id + ': time saved'); if (J.opens) ok(g.open.some((q) => q === J.opens), id + ': opens ' + J.opens); if (id === 'car-order') ok(g.open.includes(id), id + ': there is always another');
      const tt = Math.round(g.done.time); times.push(id + ' ' + Math.floor(tt / 60) + ':' + ('0' + tt % 60).slice(-2) + '  (' + g.note + ')');
    }
    ok(!g.errors.length && !p.errs.length, id + ': no errors ' + JSON.stringify(g.errors.concat(p.errs)).slice(0, 300)); console.log('     ' + Math.round((Date.now() - t0) / 1000) + ' s to run'); await o.ctx.close();
  }
  console.log('\nTIMES of a finished go\n  ' + times.join('\n  ')); if (b) await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all job checks passed'); process.exit(fails ? 1 : 0);
})();
