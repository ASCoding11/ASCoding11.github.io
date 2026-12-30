#!/usr/bin/env node
/* Crosswind: every lesson and challenge flown by the scripted pilot (pilot-page.js) through CW.test.input, the player's own controls.
     node school.js                       all 14, pilot 'good', Easy, seed 1: each must pass
     node school.js idle|throttle|random  the pilots who must never pass; each flight must still end within 10 sim minutes (island 15)
     node school.js bad                   a poor landing: must score lower than good (compare the printed scores)
     node school.js good landing,gale realistic 3      ids, assist, seed.   PAGES=4 pages side by side in the one browser. V=1 prints the event log.
   Run through the team's slot.sh. About a minute for 'good' with 4 pages on a free machine; the do-nothing pilots take longer (ten sim minutes each). */
const { open, check, done } = require('./lib.js'); const path = require('path');
const variant = process.argv[2] || 'good', assist = process.argv[4] || 'easy', seed = +(process.argv[5] || 1), PAGES = +(process.env.PAGES || 4);
(async () => {
  const first = await open(); const list = await first.page.evaluate(() => CW.test.list());
  const all = list.lessons.map(id => ['lesson', id]).concat(list.challenges.map(id => ['challenge', id]));
  const jobs = process.argv[3] && process.argv[3] !== 'all' ? all.filter(j => process.argv[3].split(',').includes(j[1])) : all, res = [];
  async function worker(w) { await w.page.addScriptTag({ path: path.join(__dirname, 'pilot-page.js') });
    for (let j; (j = jobs.shift());) { const t0 = Date.now(); let s;
      try { s = await w.page.evaluate(([mode, id, assist, seed, v]) => PILOT.begin({ mode, id, assist, seed }, v), [j[0], j[1], assist, seed, variant]);
        const limit = (j[1] === 'island' ? 900 : 600) + 30;
        while (s.state === 'play' && s.t < limit && !s.err) { s = await w.page.evaluate(n => PILOT.advance(n), +(process.env.CHUNK || 20)); if (process.env.TRACE) console.log(j[1], Math.round(s.t), s.phase, s.ias + 'kt', s.altFt + 'ft', 'agl ' + s.agl, s.note || ''); }
        if (s.state === 'play' && variant !== 'good') s = await w.page.evaluate(() => { CW.test.release(); CW.test.step(5); return PILOT.status(); });
      } catch (e) { s = { state: 'threw', err: e.message.split('\n')[0], t: 0 }; }
      res.push({ j, s, wall: Date.now() - t0, bad: w.page.bad.splice(0) }); } }
  const ws = [first]; for (let i = 1; i < Math.min(PAGES, jobs.length); i++) ws.push(await open({ browser: first.browser }));
  await Promise.all(ws.map(worker)); await first.browser.close();
  res.sort((a, b) => all.findIndex(j => j[1] === a.j[1]) - all.findIndex(j => j[1] === b.j[1]));
  for (const { j, s, wall, bad } of res) { const r = s.result, name = j[1] + ' ' + variant + ' ' + assist;
    const d = (r ? 'passed ' + r.passed + ' grade ' + r.grade + ' score ' + r.score + (r.crashed ? ' crashed ' + r.crashed : '') + (r.why ? ' why ' + r.why : '') + (r.landing ? ' vs ' + Math.round(r.landing.vs * 196.85) + 'fpm centre ' + (+r.landing.centre).toFixed(1) + ' along ' + Math.round(r.landing.along) + ' pts ' + r.landing.points : '') : 'no result, state ' + s.state + ' phase ' + s.phase + ' ' + s.ias + 'kt ' + s.altFt + 'ft agl ' + s.agl + (s.err ? ' ' + s.err : '')) + ' t ' + Math.round(s.t) + 's wall ' + Math.round(wall / 1000) + 's';
    if (variant === 'good') check(!!r && r.passed === true, name + ' passes', d);
    else if (variant === 'bad') check(!!r, name + ' ends', d);
    else { check(s.state === 'report' && !!r, name + ' ends with a result', d); check(!r || (r.passed !== true && (r.stars || 0) === 0), name + ' does not pass', r ? 'stars ' + r.stars + ' grade ' + r.grade : ''); }
    check(bad.length === 0, name + ' clean console', bad.slice(0, 3).join(' | '));
    console.log((r && r.passed ? 'PASS ' : 'fail ') + name + ': ' + d); if (process.env.V) console.log(JSON.stringify(s.log)); }
  done('school ' + variant + ' ' + assist);
})();
