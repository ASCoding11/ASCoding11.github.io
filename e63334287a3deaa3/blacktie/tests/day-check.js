/*
 * Agent 00X's assignment of the day (js/day.js): `node e63334287a3deaa3/blacktie/tests/day-check.js [part]`.
 *   plan    every day has one, that can be done; never the same place two days running, each way in turn; summer time
 *   done    done by finishing that mission the way asked, also when the goal behind it was earned long ago; not by another
 *           way, another mission or a lost run; past midnight it counts for the day it began on; what a checkpoint and an open list remember
 *   row     days in a row: kept up, broken, a day gone back, a clock set back; old and damaged saves; a second go the same day adds nothing
 *   fit     its card and its line on the results, in both languages, at four sizes
 */
const { ok, page, run } = require('./lib');
const HELP = () => {
  const t = window.__RP__, G = RP.G; RP._noDraw = true; localStorage.removeItem('blacktie:save'); RP.save = { v: 1, done: {} };
  const D = RP.Day, ONE = 864e5, B = Date.UTC(2027, 0, 4); window.Y = { ONE, B,
    day(f) { for (let i = 0; i < 40; i++) if (f(D.of(B + i * ONE))) return B + i * ONE; }, on(ms) { D.now = () => ms; return D.of(ms); },
    start(id) { t.start(id); t.step(2); }, win() { const m = G.mission; m.step = m.def.steps.length - 1; const s = m.def.steps[m.step]; s.check = (c => function () { s.check = c; return true; })(s.check); t.step(3); },
    line: () => { const e = document.getElementById('resDay'); return e.hidden ? null : [!!e.querySelector('.goal.on'), e.textContent]; }, card: () => { RP.showScreen('title'); document.getElementById('btnPlay').click(); const c = document.querySelector('#missionList .mcard'); return [c.className, c.getAttribute('data-m'), c.textContent]; }
  };
};
async function open(b, o) { const p = await page(b, o); await p.evaluate(HELP); return p; }
run({
  async plan(b) {
    const p = await open(b), r = await p.evaluate(() => { const D = RP.Day, out = { days: [], bad: [] }; for (let i = 0; i < 60; i++) { const a = D.of(Y.B + i * Y.ONE), m = RP.missions.list[a.id], x = D.of(Y.B + i * Y.ONE); if (!m || a.goal && !RP.Goals.list[a.id].some(g => g.id === a.goal) || !a.goal && !m.job || !a.goal && !(m.medals.length === 3) || x.id !== a.id || x.goal !== a.goal) out.bad.push(a); out.days.push([a.key, a.id, a.goal, a.before]); }
      // midnight by the player's own clock, on the two days a year that are not 24 hours long too
      const real = Date; out.clock = [[2027, 2, 14, 0, 0], [2027, 2, 14, 23, 59], [2027, 10, 7, 0, 0], [2027, 10, 7, 23, 59], [2027, 11, 31, 23, 59]].map(q => { window.Date = class extends real { constructor(...a) { if (a.length) super(...a); else super(...q); } }; const k = RP.Day.today().key; window.Date = real; return k; }); return out; });
    ok(!r.bad.length, 'every day has a mission or job and a way to do it', r.bad); ok(r.days.every((d, i) => !i || d[1] !== r.days[i - 1][1] && d[3] === r.days[i - 1][0]), 'never the same place two days running'); ok(new Set(r.days.slice(0, 10).map(d => d[1])).size === 10, 'all ten in ten days');
    ok(new Set(r.days.map(d => d[1] + d[2])).size === 23, 'and every way in turn', [new Set(r.days.map(d => d[1] + d[2])).size]); ok(r.clock.join() === '2027-03-14,2027-03-14,2027-11-07,2027-11-07,2027-12-31', 'the day is the player\'s own', r.clock);
  },
  async done(b) {
    const p = await open(b), r = await p.evaluate(() => { const D = RP.Day, G = RP.G, o = {}, down = (g, i) => RP.emit('guardDown', g, i || {});
      // Lemon Light without taking down a guard, earned long ago already
      let d = Y.day(a => a.id === 'villa' && a.goal === 'hands'); Y.on(d); RP.save.goals = { villa: ['hands'] }; o.before = Y.card(); Y.start('piazza'); Y.win(); o.other = [Y.line(), RP.save.day || null];
      Y.start('villa'); down(G.guards[0]); Y.win(); o.not = [Y.line(), RP.save.day || null]; Y.start('villa'); RP.Run.lose('x', 'y'); window.__RP__.step(200); o.lost = [Y.line(), RP.save.day || null]; Y.start('villa'); Y.win(); o.did = [Y.line(), RP.save.day]; o.after = Y.card(); o.kept = JSON.parse(localStorage.getItem('blacktie:save')).day;
      Y.start('villa'); down(G.guards[0]); Y.win(); o.again = [Y.line(), JSON.stringify(RP.save.day)];
      // begun before midnight, finished after it
      d = Y.day(a => a.id === 'chase' && a.goal === 'heli'); RP.save.day = undefined; Y.on(d); Y.start('chase'); RP.emit('heliDown'); Y.on(d + Y.ONE); Y.win(); o.late = [Y.line(), RP.save.day, D.of(d).key];
      // tried again from a checkpoint, or taken up again, after midnight: still that day; two days later it is not
      const cp = later => { RP.save.day = undefined; Y.on(d); D.card(); Y.start('chase'); RP.Run.cp = 1; const was = { goals: RP.Goals.keep(), day: G.mission.day.key }; Y.on(d + later * Y.ONE); D.start(G.mission, was); return G.mission.day.key === D.of(d).key; }; o.cpDay = [cp(0), cp(1), cp(2)];
      const t0 = window.__RP__; RP.save.day = undefined; Y.on(d); D.card(); Y.start('chase'); t0.step(5); RP.Run.start('chase', 1); t0.step(5); o.kept2 = RP.Run.cpS && RP.Run.cpS.day; RP.Run.cp = 0; RP.Run.cpS = null;
      // the card of a list left open past midnight; and that it is made again
      Y.on(d); D.card(); Y.on(d + Y.ONE); o.stale = D.stale(); Y.start('chase'); o.card2 = G.mission.day.key === D.of(d).key; D.card(); o.stale2 = D.stale(); Y.start('chase'); o.card3 = G.mission.day.id === 'chase';
      // said in play, and shown on the pause screen, though it was earned before
      const v = Y.day(a => a.id === 'villa' && a.goal === 'hands'), said = []; RP.on('toast', s => said.push(s)); Y.on(v); RP.save.goals = { villa: ['hands'] }; RP.save.day = undefined; Y.start('villa'); RP.Goals.paused(); const pg = () => { const e = [...document.querySelectorAll('#pGoals .goal')].filter(e => /without taking down/.test(e.textContent))[0]; return e.className + ' ' + e.querySelector('b').textContent; }; o.pause = [pg()]; down(G.guards[0]); RP.Goals.paused(); o.pause.push(pg()); o.said = said.filter(s => /Goal lost/.test(s)).length;
      RP.save.day = { last: D.of(v).key, row: 1, n: 1 }; Y.start('villa'); RP.Goals.paused(); o.pause.push(pg());
      d = Y.day(a => a.id === 'chase' && a.goal === 'heli');
      // a goal reached before a checkpoint is remembered by it, one of an earlier run is not
      RP.save.day = undefined; Y.on(d); Y.start('chase'); RP.emit('heliDown'); const k = JSON.parse(JSON.stringify(RP.Goals.keep())); RP.Goals.start(G.mission, { goals: k }); o.cp = RP.Goals.did('heli', true); RP.Goals.start(G.mission, { goals: { lost: [], did: 'x' } }); o.none = RP.Goals.did('heli', true); Y.start('chase'); Y.win(); o.fresh = [Y.line(), RP.save.day || null];
      // a job: silver will do, bronze will not; one that ends with a fall counts too
      d = Y.day(a => a.id === 'job-sprint'); Y.on(d); const S = RP.missions.list['job-sprint'], sc = S.score, H = RP.missions.list['job-hold'], hs = H.score; S.score = () => S.medals[1] + 1; Y.start('job-sprint'); Y.win(); o.bronze = Y.line(); S.score = () => S.medals[1]; Y.start('job-sprint'); Y.win(); o.silver = Y.line(); S.score = sc;
      d = Y.day(a => a.id === 'job-hold' && !a.goal); Y.on(d); RP.save.day = undefined; H.score = () => 6; Y.start('job-hold'); RP.Run.lose('Overrun', ''); window.__RP__.step(200); o.hold = Y.line(); H.score = hs; return o; });
    ok(r.before[0].includes('day') && r.before[1] === 'villa' && /without taking down a guard/.test(r.before[2]) && /until midnight/.test(r.before[2]), 'its card stands first and says what to do', r.before); ok(r.other[0] === null && !r.other[1], 'another mission has nothing to do with it', r.other);
    ok(r.not[0][0] === false && !r.not[1], 'finished another way is not it', r.not); ok(r.lost[0][0] === false && !r.lost[1], 'nor is a lost run', r.lost); ok(r.did[0][0] === true && r.did[1].n === 1 && r.did[1].row === 1 && r.kept.last === r.did[1].last, 'done in this run, though the goal was earned long ago', r.did); ok(/Done today/.test(r.after[2]), 'the card says so', r.after);
    ok(r.again[0][0] === true && r.again[1] === JSON.stringify(r.did[1]), 'once a day', r.again); ok(r.late[0][0] === true && r.late[1].last === r.late[2], 'past midnight: for the day it began on', r.late); ok(r.cp === true && r.none === false, 'a checkpoint remembers it', [r.cp, r.none]); ok(r.fresh[0][0] === false && !r.fresh[1], 'an earlier run does not count', r.fresh);
    ok(r.cpDay.join() === 'true,true,false' && r.kept2, 'a checkpoint keeps the day too, for one night', [r.cpDay, r.kept2]); ok(r.stale && r.card2 && !r.stale2 && !r.card3, 'the card pressed after midnight is the one that was read', [r.stale, r.card2, r.stale2, r.card3]);
    ok(/Possible/.test(r.pause[0]) && /Lost/.test(r.pause[1]) && /Achieved/.test(r.pause[2]) && r.said === 1, 'how it stands in this run is said and shown', [r.pause, r.said]); ok(r.bronze[0] === false && r.silver[0] === true, 'a job asks for silver', [r.bronze, r.silver]); ok(r.hold[0] === true, 'a job that ends with a fall counts by its medal', r.hold);
  },
  async row(b) {
    const p = await open(b), r = await p.evaluate(() => { const D = RP.Day, S = RP.missions.list, o = [], real = RP.Goals.did; RP.Goals.did = () => true; ['job-sprint', 'job-launch', 'job-high', 'job-hold', 'job-cases'].forEach(i => { S[i]._s = S[i].score; S[i].score = () => S[i].medals[0]; });
      const play = i => { const a = Y.on(Y.B + i * Y.ONE); Y.start(a.id); Y.win(); return [RP.save.day.row, RP.save.day.n]; }; o.push(play(0), play(1), play(2), play(2), play(4), play(3)); const west = Y.card()[2]; o.push(play(1), play(2)); Y.on(Y.B + 4 * Y.ONE); const yes = Y.card()[2]; Y.on(Y.B + 6 * Y.ONE); const gone = Y.card()[2];
      const bad = [null, 7, [], 'x', { last: 5 }, { last: '2027-01-0x' }, { last: '__proto__', row: 1e9 }, { last: '2027-01-04', row: -4, n: 'many' }, { last: '2027-01-04', row: Infinity }].map(v => { RP.save.day = v; Y.on(Y.B + Y.ONE); try { const c = Y.card()[2]; return [D.row(D.today()), D.done(D.today()), /NaN|undefined|Infinity/.test(c)]; } catch (e) { return String(e); } });
      Object.keys(S).forEach(i => { if (S[i]._s) S[i].score = S[i]._s; }); RP.Goals.did = real; return { o, yes, gone, bad, west }; });
    ok(JSON.stringify(r.o.slice(0, 5)) === '[[1,1],[2,2],[3,3],[3,3],[1,4]]', 'three days in a row, once a day, broken by a day off', r.o); ok(r.o[5].join() === '1,4' && /Done today/.test(r.west), 'a day gone back, flying west: nothing is lost and nothing added', [r.o[5], r.west]); ok(r.o[6].join() === '1,5' && r.o[7].join() === '2,6', 'a clock set further back starts again', r.o.slice(6)); ok(!/in a row/.test(r.gone), 'a broken row is not shown', r.gone); ok(r.bad.every(v => Array.isArray(v) && v[1] === false && v[2] === false && v[0] <= 1), 'damaged saves count as nothing', r.bad);
  },
  async fit(b) {
    for (const lang of ['en', 'es']) for (const [w, h, touch] of [[1366, 768, 0], [844, 390, 1], [667, 375, 1], [390, 844, 1], [320, 568, 1]]) {
      const p = await open(b, { w, h, touch, init: `localStorage.setItem('lang:v1','${lang}')` }), at = `${w}x${h} ${lang}: `; let bad = [], en = 0;
      const read = sel => p.evaluate(sel => { const S = document.querySelector('.screen:not([hidden])'), out = [], c = S.querySelector(sel); const k = c.getBoundingClientRect(); c.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.left < k.left - 0.5 || q.right > k.right + 0.5 || q.bottom > k.bottom + 0.5)) out.push(e.textContent.slice(0, 40)); }); if (k.right > innerWidth + 0.5 || k.left < -0.5) out.push('off the screen'); return [out, c.textContent]; }, sel);
      for (let i = 0; i < 30; i++) { await p.evaluate(i => { const a = Y.on(Y.B + i * Y.ONE); RP.save.day = i % 2 ? { last: a.key, row: 128, n: 300 } : { last: a.before, row: 12, n: 300 }; RP.showScreen('title'); document.getElementById('btnPlay').click(); }, i); if (i === 0) await p.waitForTimeout(300); const r = await read('.mcard.day'); bad = bad.concat(r[0]); if (lang === 'es' && /Assignment|in a row|today|until midnight/.test(r[1])) en++; }
      ok(!bad.length, at + 'the card, thirty days', bad.slice(0, 4)); ok(!en, at + 'in the right language', en);
      await p.evaluate(() => { Y.on(Y.day(a => a.id === 'villa' && a.goal === 'lose')); RP.save.day = undefined; Y.start('villa'); Y.win(); window.__RP__.step(120); }); await p.waitForTimeout(300); const r = await p.evaluate(() => { const S = document.getElementById('results'), c = S.querySelector('.card'), k = c.getBoundingClientRect(), out = []; c.querySelectorAll('#resDay *,.row .btn').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.left < k.left || q.right > k.right + 0.5)) out.push(e.textContent.slice(0, 40)); }); c.scrollTop = 1e5; const b = document.getElementById('resNext').getBoundingClientRect(); return [out, !S.hidden, b.bottom <= innerHeight + 1, document.getElementById('resDay').textContent]; });
      ok(!r[0].length && r[1] && r[2], at + 'the results', r); await p.context().close();
    }
  }
});
