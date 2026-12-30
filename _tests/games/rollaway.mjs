// Sloped (the folder keeps the name Rollaway)
const st = t => t.eval(() => __ra.state());
const over = () => __ra.G.over && !document.querySelector('#over').hidden;
const offTheEdge = async t => { if (t.touch) { const [x, y] = await t.mid('#view'); await t.finger('touchStart', [[x, y]]); await t.finger('touchMove', [[x + 90, y]]); await t.needs(over, 20000, 'steering hard to one side never ended the run'); await t.finger('touchEnd'); } else { await t.page.keyboard.down('ArrowRight'); await t.needs(over, 20000, 'steering hard to one side never ended the run'); await t.page.keyboard.up('ArrowRight'); } };
const save = (t, v) => t.page.addInitScript(v => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['rollaway:save'] = v; } }, JSON.stringify(v)).then(() => t.load(true));

const digits = async (t, sel) => +(await t.text(sel)).replace(/\D/g, '');
const OLD = 'bests from the old track keep the balls they opened, and a new run leaves them alone', SETTINGS = 'mouse steering and the steering strength from Settings work, and are still set after opening the game again', HAZARDS = 'sliders, hammers, crushers, rotors and moving walls each end the run, and it says which it was', GATES = 'every 500 m and passing your best are called out on the way, and it gets faster further down';
const PASS = 'every kind of stretch can be got through, and nothing on it comes into sight too late', SPEED = 'a speed pad flings the ball on, a brake strip holds it back, and in the air it hardly steers', DAYS = 'the next day the Daily drop is another course, and the best of the day before does not count on it', LEAVE = 'a new best is kept when you leave the run before it ends', NIGHT = 'a Daily drop that ends after midnight is no best on the next day’s course';
const PAID = 'a run you leave keeps the ball it opened, and pays no shards', AWAY = 'the best is saved as the page is put away, and the run can still be finished', TABS = 'a tab left behind does not undo the better best of the tab in use', AHEAD = 'a Daily drop begun yesterday never writes over a best already there for today', CLOCK = 'a clock that was ahead once does not stop today’s Daily best from being kept';
const stored = t => t.eval(() => JSON.parse(localStorage['rollaway:save']));
// the bot drives a clear course until the ball is past `m` metres
const drive = async (t, m) => { await t.eval(() => { __ra.G.tr.ensure(1500); __ra.G.tr.haz = []; __ra.bot(true); }); await t.needs(m => __ra.state().d > m || __ra.G.over, 30000, `the ball never got to ${m} m`, m); const s = await st(t); t.need(!s.over, 'the bot fell off on the way'); return Math.floor(s.d); };
// puts the ball just before the first hazard of a kind that will be right in its way when it gets there (by where that is, not by the game's own hit test), with nothing else around
const aim = (t, type) => t.eval(type => {
  const { G, RA } = __ra, tr = G.tr; tr.ensure(30000);
  for (const h of tr.haz) if (h.type === type && h.s > 150 && Math.abs(tr.bAt(h.s)) + Math.abs(tr.kAt(h.s)) < 1e-3) {
    const o = RA.hazPos(h, tr.tAt(h.s), {}); if (type === 'pend' && o.y > 1 || type === 'stamp' && o.f < 0.9) continue;      // (swung up, or not up yet)
    for (const u of type === 'sweep' ? [o.u - h.gw / 2 - 0.5, o.u + h.gw / 2 + 0.5] : [o.u]) { const p = tr.support(h.s - 5, u, tr.tAt(h.s - 5), 1e9, 0, {}); if (!p.ok || u < p.ua + 0.5 || u > p.ub - 0.5) continue; tr.haz = [h]; tr.gems = []; G.st = Object.assign(RA.newState(tr, h.s - 5), { u }); G.prev = RA.copy(G.st); G.forceSteer = 0; return true; }
  }
  return false;
}, type);

export default {
  ready: () => window.__ra && __ra.G.st,
  opened: async t => { if (await t.seen('#howGo')) { await t.fits('How to play'); await t.press('#howGo'); } },      // a new player gets the rules first
  start: t => t.press('#runBtn'),
  playing: () => __ra.G.mode === 'run' && !__ra.G.over,
  now: () => { const s = __ra.state(); return [s.d.toFixed(1), s.u.toFixed(2)]; },
  // steer for real to one side, and then the game's own bot keeps the ball on the track
  play: async t => { await t.run(300); const u = (await st(t)).u; if (t.touch) { const [x, y] = await t.mid('#view'); await t.drag(x, y, x + 60, y, 350); } else await t.key('ArrowRight', 350); const v = (await st(t)).u; t.check(v > u + .15, `steering right moved the ball from ${u.toFixed(2)} to ${v.toFixed(2)}`); await t.eval(() => __ra.bot(true)); await t.run(1500); },
  pause: t => (t.touch ? t.press('#tP') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  back: async t => { if (await t.eval(() => __ra.G.paused)) await t.press('#resume'); },
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#tP') : t.key('Escape')); await t.press('#restartBtn'); }, fresh: () => __ra.state().d < 12 && __ra.state().score < 12,
  toSave: async t => { await offTheEdge(t); await t.fits('the end of a run'); },
  saves: ['rollaway:save'], saved: () => { const s = __ra.save; return [s.od, s.runs, s.gems, s.ball]; },

  rules: {
    'over the edge ends the run, and the best is kept': async t => {
      await t.press('#runBtn'); await offTheEdge(t); const s = await st(t), d = Math.floor(s.d); t.same(await t.text('#oCause'), 'Fell off the skyway', 'the end'); t.check(await t.seen('#oNew'), 'a first run is not a new best'); const m = +(await t.text('#oDist')).replace(/\D/g, ''); t.check(m > 20 && m <= d, `it says ${m} m`);
      await t.eval(() => { __ra.save.od.bestD += 500; }); await t.press('#again'); await offTheEdge(t); t.check(!await t.seen('#oNew'), 'a shorter run says it is a new best'); t.same(+(await t.text('#oBest')).replace(/\D/g, ''), m + 500, 'the best after a shorter run'); await t.load(true); t.same([await t.text('#runSub'), await t.text('#bRuns')], [`best ${m + 500} m`, '2'], 'the best and the runs on the menu after opening the game again');
    },
    'a pylon ends the run': async t => { await t.press('#runBtn'); await t.needs(over, 30000, 'rolling straight on never hit the first pylon'); t.same([await t.text('#oCause'), await t.text('#oTitle')], ['Hit a pylon', 'Run over'], 'the end'); },
    'shards and close calls raise what every metre is worth': async t => {
      await t.press('#runBtn'); const s0 = await st(t); t.same(s0.mult, 1, 'the multiplier at the start'); await t.eval(() => { const G = __ra.G, s = G.st.s + 30; for (let i = 0; i < 40; i++) { G.forceSteer = 0; } G.tr.gems = [0, 6, 12].map(k => ({ s: s + k, u: G.st.u, dy: .55, got: false })).concat(G.tr.gems.filter(g => g.s > s + 60)); });
      await t.needs(() => __ra.G.gemsRun === 3, 6000, 'the ball rolled through three shards and did not take them'); const a = await st(t); t.check(Math.abs(a.mult - 1.3) < .011, 'three shards make the multiplier ' + a.mult + ', not 1.3'); await t.run(200); const b = await st(t); t.check(Math.abs((b.score - a.score) / (b.d - a.d) - 1.3) < .03, 'a metre is worth ' + ((b.score - a.score) / (b.d - a.d)).toFixed(2)); t.same((await t.text('#mNum')).replace(/[^\d.]/g, ''), '1.3', 'the multiplier on screen');
    },
    'a 500 m run opens the Flare ball for good': async t => {
      t.check(await t.seen('#balls button.lock:nth-of-type(2)'), 'Flare is open before any run'); await t.press('#runBtn'); await t.eval(() => { __ra.G.startS -= 440; __ra.bot(true); }); await t.needs(() => __ra.G.over || __ra.state().d > 520, 20000, 'the ball never got to 520 m'); t.check((await st(t)).d > 520, 'the bot fell before 500 m'); await t.eval(() => { __ra.bot(false); __ra.steer(1); }); await t.needs(over, 20000, 'the run did not end'); t.check(/Flare/.test(await t.text('#oUnlock')), 'the end of the run says: ' + await t.text('#oUnlock'));
      await t.load(true); await t.press('#balls button:nth-of-type(2)'); t.same(await t.eval(() => __ra.save.ball), 'sunstone', 'the ball picked');
    },
    'the Daily drop is one course for the day, with its own best': async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 9000 }, how: 1 }); await t.press('#dayBtn'); const a = await st(t); await offTheEdge(t); const m = +(await t.text('#oBest')).replace(/\D/g, ''); t.check(m > 20 && m < 2000, 'today’s best is ' + m); t.same(await t.text('#oTitle'), 'Daily drop over', 'the end'); await t.press('#again'); t.same((await st(t)).seed, a.seed, 'the course of the second go'); await t.load(true); t.same([await t.text('#daySub'), await t.text('#runSub')], [`today ${m} m`, 'best 9,000 m'], 'the bests on the menu');
    },
    'a close call is worth a quarter, and settles back after four seconds': async t => {
      // (the first pylon stands just beside the ball's way, and after it the course is clear)
      await t.press('#runBtn'); await t.eval(() => { const G = __ra.G, h = G.tr.haz.find(h => h.type === 'post'); h.u = G.st.u + h.r + __ra.RA.P.R + .3; G.tr.haz = [h]; G.tr.gems = []; __ra.steer(0); }); await t.needs(() => __ra.G.nearRun === 1 || __ra.G.over, 6000, 'the ball never passed the pylon'); const a = await st(t); t.same([a.over, a.mult], [false, 1.25], 'the end, and the multiplier after a close call'); t.same((await t.text('#pops')) !== '', true, 'a word about it on screen');
      await t.eval(() => { const G = __ra.G; G.tr.haz = []; G.tr.gems = []; G.forceSteer = null; __ra.bot(true); }); await t.run(3700); t.same((await st(t)).mult, 1.25, 'the multiplier 3.7 seconds later'); await t.run(1300); const b = await st(t); t.check(b.mult < 1.24 && b.mult > 1, 'five seconds after the close call the multiplier is ' + b.mult); await t.eval(() => { __ra.G.mult = 1.01; }); await t.run(300); t.same((await st(t)).mult, 1, 'where it settles');
    },
    'a long Daily drop opens balls for good too, and a closed one can not be picked': async t => {
      const ball = n => `#balls button:nth-of-type(${n})`; await t.press(ball(3)); t.same(await t.eval(() => __ra.save.ball), 'lapis', 'the ball after pressing a closed one'); t.check((await t.text('#ballNote')).includes('1,000 m'), 'the note under the balls: ' + await t.text('#ballNote'));
      await t.press('#dayBtn'); await t.eval(() => { __ra.G.startS -= 1100; }); await offTheEdge(t); await t.press('#oMenu'); t.check(!await t.seen(ball(3) + '.lock') && await t.seen(ball(4) + '.lock'), 'a Daily drop of 1,100 m should open the third ball and not the fourth'); await t.press(ball(3)); await t.load(true); t.same([await t.eval(() => __ra.save.ball), await t.eval(n => document.querySelector(n).getAttribute('aria-pressed'), ball(3))], ['glacier', 'true'], 'the ball after opening the game again');
    },
    'shards add up over runs, and the best score is its own': async t => {
      const run = async (n, score) => { await t.eval(n => { const G = __ra.G, s = G.st.s + 25; __ra.steer(0); G.tr.gems = Array.from({ length: n }, (_, k) => ({ s: s + k * 5, u: G.st.u, dy: .55, got: false })); }, n); await t.needs(n => __ra.G.gemsRun === n, 6000, `the ball did not take the ${n} shards`, n); await t.eval(score => { __ra.G.forceSteer = null; __ra.G.score += score; }, score); await offTheEdge(t); const s = Math.floor((await st(t)).score); t.same([await t.text('#oGems'), +(await t.text('#oScore')).replace(/\D/g, '')], [String(n), s], 'shards and score at the end'); return s; };
      await t.press('#runBtn'); const a = await run(2, 5000); await t.press('#again'); await run(3, 0); await t.press('#oMenu'); const menu = async () => [await t.text('#bGems'), +(await t.text('#bScore')).replace(/\D/g, ''), await t.text('#bRuns')]; t.same(await menu(), ['5', a, '2'], 'shards, best score and runs on the menu'); await t.load(true); t.same(await menu(), ['5', a, '2'], 'the same after opening the game again');
    },
    'R starts again at once, Space after the end, and Escape goes back to the title': async t => {
      await t.press('#runBtn'); await t.run(1200); const a = await st(t); t.check(a.d > 15, 'the ball is not rolling'); await t.key('r'); const b = await st(t); t.check(b.d < 5 && b.score < 5 && !b.over && b.seed !== a.seed, `after R the ball is at ${b.d.toFixed(1)} m, on ${b.seed === a.seed ? 'the same' : 'a new'} course`); await offTheEdge(t); await t.key(' '); const c = await st(t); t.check(c.d < 5 && !c.over && !await t.seen('#over'), 'Space after the end did not start a new run');
      await offTheEdge(t); await t.key('Escape'); t.same([(await st(t)).mode, await t.seen('#menu'), await t.text('#bRuns')], ['menu', true, '3'], 'the title after Escape, and the runs counted there');
    },
    [OLD]: async t => {
      const day = '20261220', old = { v: 1, best: 4321, bestD: 1600, runs: 7, gems: 12, ball: 'glacier', how: 1, daily: { day, best: 900, bestD: 800 } }; await save(t, old);
      const menu = async runs => { t.same([(await t.text('#cBest')).match(/[\d,]+/g).map(x => +x.replace(',', '')), await digits(t, '#bRuns'), await digits(t, '#bGems')], [[1600, 4321], runs, 12], 'the old bests, the runs and the shards on the menu'); const [all, shut, used] = await t.eval(() => [document.querySelectorAll('#balls button').length, [...document.querySelectorAll('#balls .lock .need')].map(e => +e.textContent.replace(/\D/g, '')), [...document.querySelectorAll('#balls button')].findIndex(e => e.getAttribute('aria-pressed') === 'true')]); t.check(shut.length < all - 1 && shut.every(m => m > 1600), `of ${all} balls these are still shut after a best of 1,600 m: ${shut}`); t.same(used, 2, 'the ball in use, counted from 0'); };
      await menu(7); t.same([/\d/.test(await t.text('#runSub')), /\d/.test(await t.text('#daySub'))], [false, false], 'whether there is a best on the new track, and one for today, before a run on it'); await t.press('#runBtn'); await offTheEdge(t); const m = await digits(t, '#oDist'); t.check(m < 1600 && await t.seen('#oNew'), `the first run on the new track, ${m} m, is not a best there`); await t.press('#oMenu'); await menu(8); t.same(await digits(t, '#runSub'), m, 'the best on the new track');
      await t.load(true); await menu(8); t.same(await digits(t, '#runSub'), m, 'the same after opening the game again');
    },
    [SETTINGS]: async t => {
      const W = await t.eval(() => innerWidth), u = async () => (await st(t)).u, moved = async act => { await t.key('r'); await t.run(150); const a = await u(); await act(); return await u() - a; }, right = () => t.key('ArrowRight', 350), mouse = async k => { await t.page.mouse.move(W * k, 300); await t.run(350); }, strength = async (from, key) => { await t.press(from); await t.page.focus('#sens'); await t.key(key); };
      await strength('#setBtn', 'Home'); await t.press('#setDone'); await t.press('#runBtn'); const weak = await moved(right); t.check(weak > 0.05, `the arrow at the lowest strength moved the ball ${weak.toFixed(2)}`); t.check(Math.abs(await moved(() => mouse(0.9))) < 0.02, 'the mouse steers before that is turned on'); await mouse(0.5);
      await t.key('Escape'); await strength('#pSet', 'End'); await t.press('#mouse'); await t.press('#setDone'); t.check(await t.seen('#pause'), 'Done does not go back to the pause'); await t.press('#resume'); await mouse(0.5); const strong = await moved(right); t.check(strong > weak * 1.6, `the arrow moved the ball ${strong.toFixed(2)} at the highest strength, ${weak.toFixed(2)} at the lowest`);
      const sides = async when => { await mouse(0.5); const r = await moved(() => mouse(0.9)); await mouse(0.5); const l = await moved(() => mouse(0.1)); t.check(r > 0.15 && l < -0.15, `the mouse on the right and on the left moved the ball ${r.toFixed(2)} and ${l.toFixed(2)} ${when}`); }; await sides('once turned on');
      await t.load(true); await t.press('#setBtn'); t.same(await t.eval(() => [document.querySelector('#mouse').checked, document.querySelector('#sens').value === document.querySelector('#sens').max]), [true, true], 'whether mouse steering and the highest strength are set after opening the game again'); await t.press('#setDone'); await t.press('#runBtn'); await sides('after opening the game again');
    },
    [HAZARDS]: async t => {
      const said = []; await t.press('#runBtn'); for (const type of ['drum', 'pend', 'stamp', 'rotor', 'sweep']) { t.need(await aim(t, type), 'none of these in the way on 30 km of track: ' + type); await t.needs(over, 1500, `the ball rolled right through a hazard (${type})`); t.same((await st(t)).cause, type, 'what ended the run'); said.push(await t.text('#oCause')); await t.press('#again'); }
      await t.eval(() => { __ra.G.tr.haz = []; __ra.G.forceSteer = null; }); await offTheEdge(t); t.same((await st(t)).cause, 'fall', 'what ended the run over the edge'); said.push(await t.text('#oCause')); t.same([new Set(said).size, said.every(Boolean)], [6, true], 'how many different endings five hazards and a fall have: ' + said.join(', '));
    },
    [GATES]: async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 530 }, how: 1 }); await t.press('#runBtn'); await t.run(200); const slow = await digits(t, '#sNum'), clear = () => t.eval(() => { __ra.G.tr.haz = []; __ra.G.tr.gems = []; }); await clear(); await t.eval(() => { __ra.bot(true); __ra.G.startS -= 440; });
      const sign = () => t.eval(() => (document.querySelector('#banner.on b') || {}).textContent || ''); t.same(await sign(), '', 'the sign at 440 m'); await t.needs(() => __ra.state().d > 498, 9000, 'the ball never got to 498 m'); t.same(await sign(), '', 'the sign just before 500 m'); await t.run(200); t.same(+(await sign()).replace(/\D/g, ''), 500, 'the sign just after it');
      t.same(await t.text('#pops'), '', 'what is called out before your best'); await t.needs(() => __ra.state().d > 530, 9000, 'the ball never got to 530 m'); await t.run(50); t.check((await t.text('#pops')) !== '' && !await t.eval(() => __ra.G.over), 'nothing is said as you pass your best of 530 m'); await t.eval(() => { __ra.G.startS -= 460; }); await t.needs(() => __ra.state().d > 1001, 9000, 'the ball never got to 1,001 m'); t.same(+(await sign()).replace(/\D/g, ''), 1000, 'the sign just after 1,000 m');
      await t.eval(() => { const { G, RA } = __ra; G.tr.ensure(4400); G.st = RA.newState(G.tr, 3600); G.prev = RA.copy(G.st); }); await clear(); await t.run(150); const fast = await digits(t, '#sNum'); t.check(slow > 40 && fast > slow * 1.5, `it goes ${slow} km/h at the start and ${fast} three and a half kilometres on`);
    },
    [PASS]: async t => {
      // the game's own check, which follows every way the ball can go: a course with every kind there is, one after the other with a plain stretch between, and today's
      await t.press('#dayBtn'); const r = await t.eval(() => {
        const { RA, G } = __ra, all = new RA.Track(Math.random() * 4e9), first = ['opener', 'intro', 'plunge'], l = [...first, ...RA.ORDER.filter(n => !first.includes(n) && n !== 'straight').flatMap(n => [n, 'straight'])]; let i = 0; all._pick = () => l[i++] || 'straight'; while (all.mods.length <= l.length) all._next();
        const look = (tr, end) => { const v = RA.validate(tr, end, { K: 96 }); return { shut: v.fails.map(f => `${f.type} at ${f.s} m`), hid: RA.sight(tr, 60, end).map(h => `${h.type} (${h.mod}) at ${h.s} m`), been: v.conn.map(c => c.type) }; };
        const a = look(all, all.mods[l.length].s1), b = look(new RA.Track(G.seed), 1500); return { shut: [...a.shut, ...b.shut], hid: [...a.hid, ...b.hid], out: RA.ORDER.filter(n => !a.been.includes(n)), kinds: RA.ORDER.length };
      });
      t.same(r.out, [], 'kinds of stretch the ball never got to'); t.check(r.kinds > 20, `there are only ${r.kinds} kinds of stretch`); t.same(r.shut, [], 'stretches nothing gets through'); t.same(r.hid, [], 'hazards that a crest hides until it is too late');
    },
    [SPEED]: async t => {
      // the next stretch of the course is of this kind, with plain ones round it and nothing on them; the ball is put `back` seconds before `from` on it
      const lay = async (kind, back, from) => { const at = await t.eval(([kind, back, from]) => { const { G, RA } = __ra, tr = G.tr; for (const k of ['straight', 'straight', kind, 'straight', 'straight', 'straight', 'straight']) { tr._pick = () => k; tr._next(); } const m = tr.mods.at(-5), [a, b] = (0, eval)(from)(tr, m); tr.haz = []; tr.gems = []; G.st = RA.newState(tr, a - tr.vAt(a) * back); G.prev = RA.copy(G.st); return [a, b]; }, [kind, back, String(from)]); return at; };
      await t.press('#runBtn'); const kmh = () => digits(t, '#sNum'), here = async () => { const s = await st(t); t.need(!s.over, 'the ball fell off on a plain stretch'); return s; };
      const cross = async k => { const [, end] = await lay(k, 0.4, (tr, m) => { const f = tr.fx.find(f => f.s0 >= m.s0 && f.s1 <= m.s1); return [f.s0, f.s1]; }); await t.eval(() => { __ra.steer(0); }); await t.run(200); const a = await kmh(); await t.needs(s => __ra.state().s > s + 3, 4000, 'the ball never got past it: ' + k, end); await t.run(60); await here(); return [a, await kmh()]; };
      const [a, b] = await cross('boost'); t.check(b > a + 14, `over a speed pad it goes from ${a} to ${b} km/h`); t.check(await t.text('#pops'), 'nothing is called out on a speed pad'); const [c, d] = await cross('brake'); t.check(d < c - 20, `over a brake strip it goes from ${c} to ${d} km/h`);
      // the arrow held for a moment, on the deck before a kicker and in the air behind it
      const kicker = (tr, m) => { const p = tr.pieces.find(p => p.ramp && p.sa >= m.s0 && p.sb <= m.s1); return [p.sa, p.sb]; }, push = async () => { const x = await here(); await t.page.keyboard.down('ArrowRight'); await t.run(200); const y = await here(); await t.page.keyboard.up('ArrowRight'); return [x.air || y.air, x.air && y.air, y.vl - x.vl]; };
      await lay('ramp', 0.3, kicker); await t.eval(() => { __ra.G.forceSteer = null; }); const deck = await push(), [, lip] = await lay('ramp', 0.1, kicker); await t.needs(s => __ra.state().air && __ra.state().s > s, 3000, 'the kicker does not throw the ball', lip); await t.run(34); const air = await push();
      t.same([deck[0], air[1]], [false, true], 'whether the ball was in the air the first time, and the second'); t.check(deck[2] > 2 && air[2] > 0.4 && air[2] < deck[2] * 0.85, `the same push on the arrow gives ${deck[2].toFixed(1)} m/s to the side on the deck and ${air[2].toFixed(1)} in the air`);
    },
    [DAYS]: { spec: { date: '2026-12-20T23:59:30-05:00' }, test: async t => {
      const course = () => t.eval(() => { __ra.G.tr.ensure(1500); return __ra.G.tr.haz.map(h => [h.type, Math.round(h.s), h.u || 0]).slice(0, 30); }), end = async far => { const c = await course(); if (far) await t.eval(() => { __ra.G.startS -= 700; }); await offTheEdge(t); return [c, await digits(t, '#oDist')]; };
      await save(t, { v: 1, od: { best: 0, bestD: 9000 }, how: 1 }); await t.press('#dayBtn'); const [a, far] = await end(true); t.need(await t.eval(() => new Date().getDate() === 20), 'the first drop took until midnight'); t.same(await digits(t, '#oBest'), far, 'today’s best after the first drop'); await t.press('#again'); t.same(await course(), a, 'the course of a second drop on the same day'); await t.key('Escape'); await t.press('#quit'); t.same(await digits(t, '#daySub'), far, 'today’s best on the title');
      await t.needs(() => new Date().getDate() === 21, 40000, 'midnight never came'); await t.press('#dayBtn'); const [b, near] = await end(); t.check(JSON.stringify(b) !== JSON.stringify(a), 'the next day has the same course'); t.need(near < far, `the drop of the next day went as far as the one before: ${near} m`); t.same([await digits(t, '#oBest'), await t.seen('#oNew')], [near, true], 'the best of the next day after its first drop, and whether it says it is new'); await t.press('#oMenu'); t.same([await digits(t, '#daySub'), await digits(t, '#runSub')], [near, 9000], 'the best of the next day and of all days on the title');
    } },
    [LEAVE]: async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 60 }, how: 1 }); const best = () => digits(t, '#runSub'), quit = async () => { await t.key('Escape'); await t.press('#quit'); };
      for (const [how, go] of [['with Quit in the pause', quit], ['with R', async () => { await t.key('r'); await quit(); }], ['with Restart in the pause', async () => { await t.key('Escape'); await t.press('#restartBtn'); await quit(); }], ['by closing the page', () => t.load(true)]]) {
        const old = await best(); await t.press('#runBtn'); await t.eval(() => { __ra.G.tr.ensure(700); __ra.G.tr.haz = []; __ra.bot(true); }); await t.needs(m => __ra.state().d > m + 20 || __ra.G.over, 20000, 'the ball never got past the best', old); const s = await st(t); t.need(!s.over, 'the bot fell off before it could leave'); await go(); const now = await best(); t.check(now >= Math.floor(s.d), `left the run ${how} at ${Math.floor(s.d)} m, 20 m past the best, and the title says ${now} m`);
      }
    },
    [NIGHT]: { spec: { date: '2026-12-20T23:59:50-05:00' }, test: async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 9000 }, how: 1 }); await t.press('#dayBtn'); await t.eval(() => { __ra.G.tr.ensure(1500); __ra.G.tr.haz = []; __ra.bot(true); }); await t.needs(() => new Date().getDate() === 21 || __ra.G.over, 20000, 'midnight never came'); t.need(!await t.eval(() => __ra.G.over), 'the bot fell off before midnight'); await t.eval(() => { __ra.bot(false); }); await offTheEdge(t); const m = await digits(t, '#oDist'); await t.press('#oMenu');
      t.same(await digits(t, '#daySub'), 0, `a Daily drop of ${m} m begun before midnight and over after it: the best on the course of the next day, which nobody has seen yet`);
      const d = (await stored(t)).daily; t.check(d && d.day === '20261220' && d.bestD === m, `the drop of ${m} m is not kept as the best of the day it began on: ${JSON.stringify(d)}`);
    } },
    [AHEAD]: { spec: { date: '2026-12-20T23:59:50-05:00' }, test: async t => {
      await t.press('#dayBtn'); await drive(t, 40); await t.needs(() => new Date().getDate() === 21 || __ra.G.over, 20000, 'midnight never came'); t.need(!await t.eval(() => __ra.G.over), 'the bot fell off before midnight'); const m = Math.floor((await st(t)).d);
      // as if a drop of the new day had been saved meanwhile
      await t.eval(() => { __ra.save.daily = { day: '20261221', best: 100000, bestD: 800, g: 2 }; __ra.bot(false); }); await offTheEdge(t); await t.press('#oMenu'); t.same(await digits(t, '#daySub'), 800, `today's best after a drop of over ${m} m begun yesterday`); t.same((await stored(t)).daily.day, '20261221', 'the day of the Daily best that is kept');
    } },
    [CLOCK]: { spec: { date: '2026-12-20T12:00:00-05:00' }, test: async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 9000 }, how: 1, daily: { day: '20261224', best: 100000, bestD: 800, g: 2 } }); await t.press('#dayBtn'); await offTheEdge(t); const m = await digits(t, '#oDist');
      t.same(await digits(t, '#oBest'), m, 'today’s best after the first drop of the day, with a best of a later day in the save'); const d = (await stored(t)).daily; t.same([d.day, d.bestD], ['20261220', m], 'the Daily best that is kept');
    } },
    [PAID]: async t => {
      await save(t, { v: 1, gems: 12, od: { best: 0, bestD: 480 }, how: 1 }); const shut = () => t.eval(() => document.querySelectorAll('#balls .lock').length), before = await shut();
      await t.press('#runBtn'); await t.eval(() => { __ra.G.startS -= 440; }); const d = await drive(t, 510); await t.eval(() => { __ra.G.gemsRun = 3; }); await t.key('Escape'); await t.press('#quit');
      t.same([await digits(t, '#bGems'), await shut()], [12, before - 1], `shards, and balls still shut, after leaving a run at ${d} m`); await t.load(true); t.same([await digits(t, '#bGems'), await shut()], [12, before - 1], 'the same after opening the game again'); t.check((await stored(t)).od.bestD >= d, `the best of ${d} m is not kept`);
    },
    [AWAY]: async t => {
      await save(t, { v: 1, gems: 12, od: { best: 0, bestD: 60 }, how: 1 }); await t.press('#runBtn'); await t.eval(() => { __ra.G.startS -= 300; }); const a = await drive(t, 330);
      // closing: the page is told only that it is going
      await t.eval(() => { __ra.G.gemsRun = 3; dispatchEvent(new Event('pagehide')); }); const one = await stored(t); t.check(one.od.bestD >= a && one.gems === 12, `as the page closed at ${a} m: best ${one.od.bestD} m, ${one.gems} shards`);
      // switching away: a phone may drop the page from here without another word
      const b = await drive(t, a + 40); await t.eval(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }); const two = await stored(t); t.check(two.od.bestD >= b && two.gems === 12, `as the page was hidden at ${b} m: best ${two.od.bestD} m, ${two.gems} shards`); t.check(await t.seen('#pause'), 'it did not pause');
      // and back: the run goes on, and ends short of what is saved (its start moved, so it is surely short) but past the best it began with
      await t.press('#resume'); await t.eval(() => { __ra.G.startS += 250; __ra.bot(false); __ra.G.forceSteer = null; }); await offTheEdge(t); const m = await digits(t, '#oDist'); t.need(m > 60 && m < two.od.bestD, `the run ended at ${m} m, with ${two.od.bestD} m saved`);
      t.same([await t.seen('#oNew'), await digits(t, '#oBest'), (await stored(t)).od.bestD, (await stored(t)).gems], [true, two.od.bestD, two.od.bestD, 15], 'whether it says new best, the best shown and saved, and the shards once the run has ended');
    },
    [TABS]: async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 60 }, how: 1 }); await t.press('#runBtn'); await drive(t, 90);
      // another tab, as keepsave.js sees one: it has taken over (its name is on the save) and saved a better best. (Written from a
      // plain page of the site: two game pages in one test would draw the same "random" name.)
      const other = await t.page.context().newPage(); await other.goto(t.site.base + '/robots.txt');
      await other.evaluate(() => { localStorage.setItem('backroom:tab:rollaway', 'another-tab 0'); localStorage.setItem('rollaway:save', JSON.stringify({ v: 1, od: { best: 9, bestD: 5000 }, how: 1 })); });
      await t.eval(() => dispatchEvent(new Event('pagehide'))); t.same((await stored(t)).od.bestD, 5000, 'the best saved, once the older tab has been shut'); await other.close();
    },
  },
  breaks: [
    { name: 'gates have no gap', find: 'if (Math.abs(u - oc) > op / 2 + 0.38) c.post(x, u, 0.38);', put: 'c.post(x, u, 0.38);', test: PASS },
    { name: 'the gap behind a kicker is too wide', find: 'lerp(0.5, 0.74, D) * c.rand(0.93, 1));', put: 'lerp(0.5, 0.74, D) * c.rand(0.93, 1) * 2);', test: PASS },
    { name: 'the deck bends over too soon to see what comes', find: 'return Math.max(10, 1.5 * v * v * Math.abs(dg) / (0.5 * P.G));', put: 'return 10;', test: PASS },
    { name: 'speed pads do nothing', find: 'if (p[0] >= j && p[0] < j + 1) v += p[1];', put: ';', test: SPEED },
    { name: 'brake strips do nothing', find: 'if (j + 0.5 >= b[0] && j + 0.5 < b[1]) kd += b[2];', put: ';', test: SPEED },
    { name: 'the ball steers in the air as on the deck', find: 'else { a *= P.AIR_CTRL; if (steer * st.vl > 0 && Math.abs(st.vl) > P.AIR_VMAX) a = 0;', put: 'else {', test: SPEED },
    { name: 'the Daily drop is the same course every day', find: "RA.hashStr('overdrop-daily-' + k)", put: "RA.hashStr('overdrop-daily-')", test: DAYS },
    { name: 'yesterday’s best counts today', find: 'save.daily && save.daily.day === day ? save.daily', put: 'save.daily ? save.daily', test: DAYS },
    { name: 'the old bests open no balls', find: 'const topD = () => Math.max(save.bestD, save.od.bestD);', put: 'const topD = () => save.od.bestD;', test: OLD },
    { name: 'the old best of today counts on the new track', find: 'o.daily = d; } else o.dailyC = d; }', put: 'o.daily = d; } else o.daily = d; }', test: OLD },
    { name: 'a new run writes over the old best', find: 'if (d > save.od.bestD) { save.od.bestD = d; up = true; }', put: 'if (d > save.od.bestD) { save.od.bestD = save.bestD = d; up = true; }', test: OLD },
    { name: 'mouse steering is not kept', find: 'set.mouse = e.target.checked; saveSet();', put: 'set.mouse = e.target.checked;', test: SETTINGS },
    { name: 'the steering strength does nothing', find: 'if (kl && kr) x = IN.lastKey; return x * Math.min(1, set.sens); }', put: 'if (kl && kr) x = IN.lastKey; return x; }', test: SETTINGS },
    { name: 'the mouse steers when it should not', find: 'if (set.mouse && IN.mouseX != null', put: 'if (IN.mouseX != null', test: SETTINGS },
    { name: 'Settings from the pause go to the title', find: "showOverlay(settingsFrom || 'menu');", put: "showOverlay('menu');", test: SETTINGS },
    { name: 'moving walls are air', find: "if (h.type === 'sweep') { if (yd - R > h.hgt) return 9;", put: "if (h.type === 'sweep') { return 9;", test: HAZARDS },
    { name: 'hammers are air', find: "if (h.type === 'pend') { const du", put: "if (h.type === 'pend') { return 9; const du", test: HAZARDS },
    { name: 'a crusher is called a slider', find: "stamp: 'Caught by a crusher'", put: "stamp: 'Flattened by a slider'", test: HAZARDS },
    { name: 'only the first 500 m are called out', find: "AU.play('mile'); G.nextMile += 500;", put: "AU.play('mile'); G.nextMile += 5e5;", test: GATES },
    { name: 'passing your best says nothing', find: "G.passedBest = true; popText(TX('New best!'), 'n');", put: 'G.passedBest = true;', test: GATES },
    { name: 'it never gets faster', find: 'P.VT0 + (P.VT1 - P.VT0) * (1 - Math.exp(', put: 'P.VT0 + 0 * (1 - Math.exp(', test: GATES },
    { name: 'the best is not kept', find: 'if (d > save.od.bestD) { save.od.bestD = d; up = true; }', put: '', test: 'over the edge ends the run, and the best is kept' },
    { name: 'pylons do nothing', find: "post: 'Hit a pylon'", put: "post: 'Fell off the skyway'", test: 'a pylon ends the run' },
    { name: 'shards are worth nothing', find: 'bumpMult(0.1);', put: '', test: 'shards and close calls raise what every metre is worth' },
    { name: 'the multiplier does not count', find: 'G.score += (st.s - ds0) * G.mult;', put: 'G.score += (st.s - ds0);', test: 'shards and close calls raise what every metre is worth' },
    { name: 'balls never open', find: 'const ballOpen = b => topD() >= b.at;', put: 'const ballOpen = b => b.at === 0;', test: 'a 500 m run opens the Flare ball for good' },
    { name: 'the Daily drop is a new course every time', find: 'daily ? dailySeed(G.day) :', put: '', test: 'the Daily drop is one course for the day, with its own best' },
    { name: 'a close call is worth nothing', find: 'G.nearRun++; bumpMult(0.25);', put: 'G.nearRun++;', test: 'a close call is worth a quarter, and settles back after four seconds' },
    { name: 'the multiplier never settles', find: 'if (G.multT > 4 && G.mult > 1)', put: 'if (false)', test: 'a close call is worth a quarter, and settles back after four seconds' },
    { name: 'a Daily drop opens no balls', find: 'if (G.daily && d > save.od.bestD) { save.od.bestD = d; up = true; }', put: '', test: 'a long Daily drop opens balls for good too, and a closed one can not be picked' },
    { name: 'closed balls can be picked', find: 'if (!ballOpen(b)) { AU', put: 'if (false) { AU', test: 'a long Daily drop opens balls for good too, and a closed one can not be picked' },
    { name: 'shards are not kept', find: 'save.gems += G.gemsRun;', put: '', test: 'shards add up over runs, and the best score is its own' },
    { name: 'the last score becomes the best', find: 'if (sc > save.od.best) { save.od.best = sc; up = true; }', put: 'save.od.best = sc;', test: 'shards add up over runs, and the best score is its own' },
    { name: 'R does nothing', find: "if (G.mode === 'run' && !G.over && !G.paused && c === 'KeyR') { restart(); return; }", put: '', test: 'R starts again at once, Space after the end, and Escape goes back to the title' },
    { name: 'Escape after the end does nothing', find: "if (G.mode === 'run' && G.over) { toMenu(); return; }", put: '', test: 'R starts again at once, Space after the end, and Escape goes back to the title' },
    { name: 'the pause does not stop the ball', find: 'G.paused = true; AU.stopMusic();', put: 'AU.stopMusic();' },
    { name: 'R and Restart drop the best', find: 'leaveRun(); startRun(', put: 'startRun(', test: LEAVE },
    { name: 'Quit drops the best', find: 'function toMenu() { leaveRun(); ', put: 'function toMenu() { ', test: LEAVE },
    { name: 'a Daily drop counts for the day it ends on', find: 'const db = dailyBest(G.day); if', put: 'const db = dailyBest(); if', test: NIGHT },
    { name: 'yesterday’s drop writes over today’s best', find: ' && !(save.daily && save.daily.day > G.day && todayKey() > G.day)', put: '', test: AHEAD },
    { name: 'a clock that was ahead stops the Daily best', find: ' && todayKey() > G.day)', put: ')', test: CLOCK },
    { name: 'a run you leave is paid its shards', find: 'if (!keepBests(d, sc)) return;', put: 'save.gems += G.gemsRun; if (!keepBests(d, sc)) return;', test: PAID },
    { name: 'closing the page saves nothing', find: "addEventListener('pagehide', leaveRun);", put: '', test: AWAY },
    { name: 'hiding the page saves nothing', find: 'showPause(); leaveRun(); }', put: 'showPause(); }', test: AWAY },
    { name: 'a best saved on the way is not called new at the end', find: 'const newBest = d > G.best;', put: 'const newBest = d > save.od.bestD;', test: AWAY },
    { name: 'an older tab writes over the newer one', file: '../keepsave.js', find: 'if (going || !may(k)) { wait[k] = v; return; }', put: 'if (going) { wait[k] = v; return; }', test: TABS },
    { name: 'the save is read as empty', find: "if (s && typeof s === 'object' && s.v === 1) {", put: 'if (false) {' },
  ],
};
