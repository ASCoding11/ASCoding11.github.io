#!/usr/bin/env node
/* Crosswind: rules that a review found could be got round. node tests/rules.js (through the team's slot.sh; about a minute)
   - Island run is not won at the field it started from.          - The spoilers a phone's brake raises fold away again.
   - A lesson or challenge keeps its own landing guide.            - The failed engine cannot be started again.
   - No automatic landing in a challenge or the instrument lesson; the autopilot lets go below 1,000 feet in the airliner challenges. */
const { open, check, done } = require('./lib.js');
(async () => {
  const { browser, page } = await open({ query: '&q=0' });
  await page.evaluate(() => { const T = CW.test; T.freeze();
    window.runTo = (max, stop) => { const t0 = CW.sim.t; while (CW.state() === 'play' && CW.sim.t - t0 < max && !(stop && stop())) T.step(0.5); }; });
  const run = f => page.evaluate(f);

  const land = await run(async () => { const T = CW.test, out = {};
    for (const [n, end] of [['alder', '15'], ['gannet', '06']]) { await T.start({ mode: 'challenge', id: 'island', assist: 'easy' }); const s = CW.sim, c = s.craft, e = CW.end(n, end);
      c.reset(CW.place({ craft: 'primer', field: n, runway: end, start: 'final', finalNm: 1.5 }), CW.env);
      if (n === 'gannet') CW.sim.t = 0; T.autopilot(true, { nav: 'land', end: e }); runTo(260, () => CW.state() !== 'play'); const st = T.state(), r = st.result, d = CW.flights.data().report; out[n] = { state: st.state, passed: !!(r && r.passed), stars: r ? r.stars : 0, at: d && d.field, gs: c.out.gs, why: r && r.why }; } return out; });
  check(land.alder.at === 'alder' && land.alder.gs < 2 && !land.alder.passed && !land.alder.stars, 'island: landing back at Alder Green does not pass', JSON.stringify(land.alder));
  check(land.gannet.at === 'gannet' && land.gannet.passed, 'island: landing on Gannet passes', JSON.stringify(land.gannet));

  const nav = await run(async () => { const T = CW.test, o = {}; const id = () => { const e = CW.sim.tuned; return e.field + e.id; };
    for (const [k, q] of [['lesson', { mode: 'lesson', id: 'landing' }], ['challenge', { mode: 'challenge', id: 'gale' }], ['free', { start: 'final' }]]) { await T.start(q); const a = id(); for (let i = 0; i < 6; i++) { T.act('nav'); T.step(0.1); if (i === 0) o[k + '1'] = id() === a; } o[k] = [id() === a, CW.state(), CW.flights.phase() && CW.flights.phase().index]; } return o; });
  check(nav.lesson1 && nav.lesson[0] && nav.lesson[1] === 'play' && nav.lesson[2] === 0, 'landing guide is locked in a lesson', JSON.stringify(nav.lesson));
  check(nav.challenge1 && nav.challenge[0] && nav.challenge[1] === 'play', 'landing guide is locked in a challenge', JSON.stringify(nav.challenge));
  check(!nav.free1, 'landing guide can be changed in free flight');

  const eng = await run(async () => { const T = CW.test; await T.start({ mode: 'challenge', id: 'glide' }); runTo(12); const c = CW.sim.craft, off = !c.out.engines[0]; for (let i = 0; i < 3; i++) { T.act('engine'); T.step(0.5); } const still = !c.out.engines[0];
    await T.start({ start: 'air' }); const d = CW.sim.craft; T.act('engine'); T.step(0.5); const stop = !d.out.engines[0]; T.act('engine'); T.step(0.5); return { off, still, stop, again: d.out.engines[0] }; });
  check(eng.off && eng.still, 'engine out: E does not start the failed engine', JSON.stringify(eng)); check(eng.stop && eng.again, 'free flight: E stops and starts a good engine');

  const spoil = await run(async () => { const T = CW.test; await T.start({ craft: 'isobar', field: 'merrin', runway: '27', start: 'final', finalNm: 2 }); const c = CW.sim.craft; T.autopilot(true, { nav: 'land', end: CW.sim.tuned }); runTo(200, () => c.out.onGround); T.step(1); CW.sim.ap.off();
    const t = CW.input.touch; c.controls.spoilers = 0; t.brake = true; T.step(1); const up = c.controls.spoilers; runTo(90, () => c.out.gs < 2); const slow = c.controls.spoilers; t.brake = false; T.step(1); return { up, slow, end: c.controls.spoilers, gs: c.out.gs }; });
  check(spoil.up === 1 && spoil.end === 0, 'phone, airliner: spoilers rise with the brake and fold away', JSON.stringify(spoil));

  const auto = await run(async () => { const T = CW.test, o = {};
    for (const [k, q] of [['nightils', { mode: 'challenge', id: 'nightils' }], ['gale', { mode: 'challenge', id: 'gale' }], ['instruments', { mode: 'lesson', id: 'instruments' }], ['free', { craft: 'isobar', field: 'merrin', runway: '27', start: 'final', finalNm: 6 }]]) {
      await T.start(q); T.step(1); T.act('autopilot'); T.step(0.5); const s = CW.sim, r = o[k] = { on: s.ap.on, nav: s.ap.mode.nav }; if (k === 'free' || k === 'instruments') continue;
      s.ap.engage({ hdg: s.craft.out.hdg, vs: -6, spd: s.craft.out.ias }); runTo(260, () => !s.ap.on); r.offAt = Math.round(s.craft.out.agl / CW.FT); T.act('autopilot'); T.step(0.1); r.again = s.ap.on; } return o; });
  for (const k of ['nightils', 'gale']) check(auto[k].on && !auto[k].nav && auto[k].offAt > 900 && auto[k].offAt <= 1000 && !auto[k].again, k + ': holds only, lets go at 1,000 ft', JSON.stringify(auto[k]));
  check(!auto.instruments.nav, 'instrument lesson: no automatic landing', JSON.stringify(auto.instruments)); check(auto.free.nav === 'ils', 'free flight: the autopilot still follows the ILS', JSON.stringify(auto.free));

  check(page.bad.length === 0, 'clean console', page.bad.slice(0, 4).join(' | ')); await browser.close(); done('rules');
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
