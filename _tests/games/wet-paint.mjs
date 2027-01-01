// Wet Paint
const walk = (t, ms) => (t.touch ? t.drag(100, 500, 100, 455, ms) : t.key('w', ms));
const act = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#doBtn'); await t.drag(x, y, x, y, ms); } else await t.key('f', ms); };
const levels = t => t.eval(() => JSON.parse(localStorage['wetpaint:levels']));
// nobody else in the museum, so that nobody sees the thief at it
const alone = t => t.eval(() => { const C = WP.museum.crowd; C.people.forEach(p => C.gone(p, true)); });
// in front of the picture with this number on the list
const at = (t, i) => t.eval(i => { const M = WP.museum, w = M.job.wanted[i], q = M.crowd.floor.places.filter(s => s.work === w.id && !s.shut).sort((a, b) => Math.hypot(a.x - w.p.x, a.z - w.p.z) - Math.hypot(b.x - w.p.x, b.z - w.p.z))[0]; M.put(q.x, q.z, Math.atan2(-w.p.nx, -w.p.nz)); }, i);
const pictures = t => t.needs(() => WP.museum.job.wanted.every(w => WP.ART.loaded(w.id)), 20000, 'the three pictures never arrived');
const swap = async (t, i) => { await at(t, i); await act(t, 2800); t.same(await t.eval(i => WP.museum.job.wanted[i].step, i), 3, `the steps done for picture ${i + 1} after hanging the fake`); };
const card = (t, title) => t.needs(title => WP.museum.job.card && document.querySelector('#cardT').textContent === title, 6000, `the card “${title}” never came`, title);
// a thief in the staff corridor with a guard three metres off, until the guard has them
const caught = async (t, left) => { await t.eval(() => { const M = WP.museum, g = M.job.guards[0]; M.crowd.gone(g.p, true); M.crowd.gone(g.p, false); M.crowd.take(g.p); g.p.x = 20; g.p.z = 5.6; g.p.yaw = -Math.PI / 2; M.put(17, 5.6, Math.PI / 2); }); await t.needs(left => WP.museum.job.arrests === left, 12000, 'the guard did not catch a thief in the staff rooms', left); };
// the guard's hands on somebody, who keeps still for it: the thief, or a visitor not arrested before; everybody else is out of the way
const arrest = async (t, thief) => {
  await t.eval(thief => { const M = WP.museum, C = M.crowd, r = M.job.rogues().list[0].p, v = window.__held = thief ? r : C.people.find(q => !q.guard && !q.gone && q !== r && !q.had); v.had = true; C.people.forEach(q => { if (!q.guard && !q.gone && q !== r && q !== v && (thief || !q.had)) { C.take(q); q.x = q.z = -60; } }); C.take(v); }, thief);
  const still = () => { const v = window.__held; v.x = 22.5; v.z = 31; WP.museum.put(22.5, 31.95, Math.PI); }; await t.eval(still); await t.page.keyboard.down('f'); for (let i = 0; i < 12; i++) { await t.run(50); if (i < 9) await t.eval(still); } await t.page.keyboard.up('f'); await t.run(50);
};
// a game where these levels have been won: the best times of the thief's four and the guard's four, and which one of each comes up
const won = (thief, guard, thiefAt = 0, guardAt = 0, more = {}) => ({ flags: { 'wetpaint:levels': JSON.stringify({ thief, guard, thiefAt, guardAt, thiefRounds: 2, guardRounds: 2 }), ...more } });
// all three in the tube, and out by the front steps
const out = async t => { await t.eval(() => { const J = WP.museum.job, q = J.OUT[0]; J.wanted.forEach(w => { w.copy = WP.easel.copy(w.id); w.copy.like = 1; w.step = 3; }); WP.museum.put(q.x, q.z - 2.6, 0); }); await walk(t, 1500); };
const closing = t => t.eval(() => { const J = WP.museum.job; J.time = J.rules.shuts - 1; }), open = t => t.eval(() => [...document.querySelectorAll('#levels button:not(.day)')].filter(b => !b.disabled).length);
let code = '';

export default {
  ready: () => window.WP && WP.online && WP.museum.job.card,
  start: t => t.press('#go'),
  playing: () => WP.museum.job.state === 'on' && !WP.museum.job.card && document.querySelector('#mapview').hidden,
  now: () => [WP.museum.job.time.toFixed(1), WP.museum.pos.x.toFixed(1), WP.museum.pos.z.toFixed(1)],
  play: async t => { await walk(t, 1300); if (t.touch) await t.drag(300, 400, 220, 400, 300); else await t.key('q', 300); await walk(t, 900); },
  pause: t => (t.touch ? t.press('#mini') : t.key('m')), paused: () => !document.querySelector('#mapview').hidden, resume: t => t.press('#mapClose'),
  more: t => walk(t, 700),
  // give the round up from the map (it asks once more), and play the next
  restart: async t => { if (t.touch) await t.press('#mini'); else await t.key('m'); await t.press('#newJob'); await t.press('#newJob'); await t.fits('the list'); await t.press('#go'); },
  fresh: () => WP.museum.job.time < 1 && WP.museum.job.arrests === 3 && WP.museum.job.wanted.every(w => w.step === 0),
  saves: ['wetpaint:levels', 'wetpaint:side'], saved: () => [localStorage['wetpaint:levels'], localStorage['wetpaint:side'], document.querySelectorAll('#levels button:not(:disabled)').length],

  rules: {
    'sketch, paint, swap and carry out all three: the next level opens': async t => {
      const steps = () => t.eval(() => WP.museum.job.info().steps); await t.press('#go'); await alone(t); await pictures(t); await at(t, 0); await act(t, 1800); t.same(await steps(), '100', 'the steps after holding the button at the first picture');
      await t.eval(() => WP.museum.put(22.5, 31.2, Math.PI)); await act(t, 100); await t.needs(() => WP.easel.on, 3000, 'the easel did not go up'); await t.run(300); t.check(await t.eval(() => document.querySelector('#eDone').disabled), 'an empty copy can be handed in');
      await t.eval(() => { WP.easel.auto(WP.easel.now(), 0.97, 0.03); WP.easel.choose(0); }); await t.press('#eDone'); await t.run(300); t.same(await steps(), '200', 'the steps after painting the copy'); if (await t.eval(() => WP.easel.on)) await t.press('#eShut'); await swap(t, 0);
      await t.eval(() => WP.museum.job.wanted.slice(1).forEach(w => { w.copy = WP.easel.copy(w.id); WP.easel.auto(w.copy, 1, 0); w.step = 2; })); await swap(t, 1); await swap(t, 2);
      await t.eval(() => { const q = WP.museum.job.OUT[0]; WP.museum.put(q.x, q.z - 2.6, 0); }); await walk(t, 1500); await card(t, 'Away clean'); await t.fits('the end card'); t.check((await t.text('#cardS')).includes('Level 2 is open.'), `the card says: ${await t.text('#cardS')}`);
      t.check((await levels(t)).thief[0] > 5, 'no time was kept for the level'); await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#levels button')].slice(0, 3).map(b => b.disabled)), [false, false, true], 'locked levels after opening the game again');
    },
    'leaving with one picture is a way out, but no win': async t => {
      await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => { const J = WP.museum.job, w = J.wanted[0], q = J.OUT[0]; w.copy = WP.easel.copy(w.id); w.copy.like = 1; w.step = 3; WP.museum.put(q.x, q.z - 2.6, 0); }); await walk(t, 1700); t.same(await t.eval(() => [WP.museum.job.state, WP.museum.job.info().out]), ['on', 1], 'the round, and pictures out of the building');
      await act(t, 1200); await card(t, 'You got away'); t.same((await levels(t)).thief, [0, 0, 0, 0], 'the best times'); t.same(await t.text('#go'), 'Play again', 'the button on the card');
    },
    'a guard catches a thief in the staff rooms, and the last arrest ends it': async t => {
      await t.press('#go'); await alone(t); await caught(t, 2); await t.needs(() => WP.museum.job.pen, 5000, 'the thief was not locked in'); await alone(t); await t.eval(() => WP.museum.put(21.3, 3.75, 0)); await act(t, 4300); t.check(await t.eval(() => !WP.museum.job.pen && WP.museum.job.state === 'on'), 'the lock could not be picked');
      // (nobody minds you until you have been back among the visitors for five seconds)
      await t.eval(() => { WP.museum.put(22.5, 31.95, Math.PI); WP.museum.job.arrests = 1; }); await t.run(5500); await caught(t, 0); await card(t, 'Caught!'); t.check((await t.text('#cardS')).startsWith('A guard saw you in the staff rooms.'), `the card says: ${await t.text('#cardS')}`); t.same((await levels(t)).thief, [0, 0, 0, 0], 'the best times');
    },
    'two guards who lose sight of you search different corners': async t => {
      await t.press('#go'); await alone(t); await pictures(t); const r = await t.eval(() => {
        const M = WP.museum, J = M.job, F = M.crowd.floor, D = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2, near = q => F.posts.filter(p => D(p, q) > 16 && D(p, q) < 200).length, [a, b] = J.guards, out = { spots: 0, searches: 0, same: 0 };
        // the visitors' place with the most corners round it, where a guard two metres off sees you
        const q = F.places.filter(s => !s.shut && s.z > 8 && s.z < 30 && J.line(s.x, s.z, s.x, s.z + 2) && F.straight('guard', s.x, s.z, s.x, s.z + 2)).sort((m, n) => near(n) - near(m))[0]; out.spots = near(q);
        for (let i = 0; i < 40; i++) {
          M.put(q.x, q.z, 0); J.guards.forEach(g => { M.crowd.gone(g.p, false); M.crowd.take(g.p); g.mode = 'round'; g.stops = []; g.sus = 0; g.p.x = 22.5; g.p.z = 36.6; }); a.mode = 'chase'; a.lost = 0; a.wait = 9; a.p.x = q.x; a.p.z = q.z + 2; a.p.yaw = Math.PI; J.step(0.001);      // seen here
          a.p.x = b.p.x = 22.5; a.p.z = b.p.z = 36.6; a.p.yaw = b.p.yaw = 0; [a, b].forEach(g => { g.mode = 'chase'; g.lost = 1; g.stops = []; }); J.step(0.001);                                                                                                     // and lost
          if (a.mode !== 'search' || b.mode !== 'search') continue; out.searches++; const at = g => g.stops.slice(-2).map(s => s.x + ',' + s.z), one = at(a); if (at(b).some(k => one.includes(k))) out.same++;
        }
        return out;
      });
      t.check(r.spots >= 4 && r.searches === 40, `the two guards never searched together: ${JSON.stringify(r)}`); t.same(r.same, 0, 'searches of 40 where both went for the same corner');
    },
    'the guard wins by catching the thief, with one mistake': async t => {
      await t.press('#sideGuard'); await t.press('#go'); await arrest(t); t.same(await t.eval(() => [WP.museum.job.arrests, WP.museum.job.state]), [2, 'on'], 'arrests left after arresting a visitor'); t.check((await t.text('#toast')).startsWith('That was a visitor!'), `the words: ${await t.text('#toast')}`); await t.run(2600);
      await arrest(t, true); await card(t, 'Case closed'); const l = await levels(t); t.check(l.guard[0] > 2 && l.thief[0] === 0, `the best times: ${JSON.stringify([l.guard, l.thief])}`); t.same(await t.text('#go'), 'Next level', 'the button on the card');
    },
    'three visitors arrested, and the case is lost': async t => {
      await t.press('#sideGuard'); await t.press('#go'); for (let i = 0; i < 3; i++) { await arrest(t); await t.run(1300); t.same(await t.eval(() => WP.museum.job.arrests), 2 - i, 'arrests left'); } await card(t, 'Out of arrests'); t.same((await levels(t)).guard, [0, 0, 0, 0], 'the best times');
    },
    'early closing: still inside when the museum shuts is lost, out in time opens the last level': { spec: won([60, 60, 0, 0], [0, 0, 0, 0], 2), test: async t => {
      await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => WP.museum.job.wanted.forEach((w, i) => { if (i < 2) w.step = 4; })); await closing(t); await card(t, 'Closing time'); t.same([(await levels(t)).thief, await t.text('#go')], [[60, 60, 0, 0], 'Play again'], 'the best times with two out at closing time, and the button on the card');
      await t.press('#go'); t.same(await open(t), 3, 'levels open after that'); await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => { const J = WP.museum.job; J.time = J.rules.shuts - 60; }); await out(t); await card(t, 'Away clean'); const l = (await levels(t)).thief; t.check(l[2] > 60 && !l[3], `the best times after getting out a minute before closing time: ${l}`); t.same(await t.text('#go'), 'Next level', 'the button on the card'); await t.press('#go'); t.same([await open(t), (await levels(t)).thiefAt], [4, 3], 'levels open, and the one that comes up');
    } },
    'against two thieves one is not enough, but with nothing stolen by closing time it is': { spec: won([0, 0, 0, 0], [60, 0, 0, 0], 0, 1, { 'wetpaint:side': 'guard' }), test: async t => {
      await t.press('#go'); await closing(t); await card(t, 'Closing time'); const l = await levels(t); t.same([l.guard, l.kept, await t.text('#go')], [[60, 0, 0, 0], [0, 0, 0, 0], 'Play again'], 'the times and the levels held with nobody caught at closing time, and the button'); await t.press('#go'); await t.press('#go');
      await arrest(t, true); await t.run(2500); t.same(await t.eval(() => [WP.museum.job.state, WP.museum.job.rogues().list.filter(r => r.caught).length, WP.museum.job.info().out]), ['on', 1, 0], 'the round with one of the two caught, how many are, and pictures stolen'); await closing(t); await card(t, 'All three are safe'); const m = await levels(t); t.same([m.guard, m.kept, await t.text('#go')], [[60, 0, 0, 0], [0, 1, 0, 0], 'Next level'], 'the times and the levels held, and the button');
      await t.load(true); t.same([await open(t), await t.eval(() => document.querySelectorAll('#levels button')[1].textContent)], [3, '2✓'], 'levels open after opening the game again, and what the second says');
    } },
    'a picture that leaves the building is stolen, and the third one loses the case': async t => {
      const steal = i => t.eval(i => { const J = WP.museum.job, r = J.rogues().list[0], w = J.wanted[i], q = J.OUT[0]; WP.museum.put(8, 5.6, 0); w.copy = WP.easel.copy(w.id); w.copy.holds = 170; WP.easel.auto(w.copy, 1, 0); J.hang(w).show(1); w.fake.done = true; w.step = 3; Object.assign(r, { carry: w, w, plan: 'roam', at: 'there', left: 0, wait: 0, roams: 0, path: null }); r.p.x = q.x; r.p.z = q.z - 1.5; }, i), gone = n => t.needs(n => WP.museum.job.info().out === n, 9000, `the thief never got out with picture ${n}`, n);
      await t.press('#sideGuard'); await t.press('#go'); await pictures(t); for (const n of [1, 2]) { await steal(n - 1); await gone(n); await t.run(1800); t.same(await t.eval(() => [WP.museum.job.state, WP.museum.job.card]), ['on', false], `the case, and whether a card is up, with ${n} out`); } await steal(2); await card(t, 'They got away'); t.same([await t.text('#sSeen'), (await levels(t)).guard, await t.text('#go')], ['3', [0, 0, 0, 0], 'Play again'], 'pictures stolen, the best times and the button on the card');
    },
    'the round of the day is the same for everybody, and its win stands on its own': { spec: won([60, 0, 0, 0], [60, 0, 0, 0], 0, 0, { 'wetpaint:daily': '{"2026-12-19":{"guard":90}}' }), test: async t => {
      const day = () => t.eval(() => [WP.museum.job.wanted.map(w => w.id).join(), WP.museum.job.rules.name, WP.museum.job.twist.id]), all = () => t.eval(() => JSON.parse(localStorage['wetpaint:daily'])); await t.press('#levels .day'); const one = await day(); await t.press('#sideGuard'); t.same(await day(), one, 'pictures, level and twist for the guard on the same day'); await t.press('#sideThief');
      await t.press('#go'); await alone(t); await pictures(t); await out(t); await t.needs(() => WP.museum.job.card, 6000, 'no card at the end'); const d = await all(); t.check(d['2026-12-20']?.thief > 0, `no time was kept for today: ${JSON.stringify(d)}`); t.same([(await levels(t)).thief, (await t.text('#cardS')).includes('2 days in a row')], [[60, 0, 0, 0], true], 'the times of the levels, and whether the card says it is the second day in a row');
      await t.load(true); t.check((await t.text('#levels .day')).includes('✓'), 'today’s win has no tick after opening the game again'); await t.eval(() => { for (let i = 0; i < 9; i++) Math.random(); }); await t.press('#levels .day'); t.same(await day(), one, 'pictures, level and twist for somebody with other luck'); await t.eval(() => { WP.daily.only = '2026-12-21'; }); await t.press('#levels button:not(.day)'); await t.press('#levels .day'); t.check((await day())[0] !== one[0], 'the next day has the same pictures');
    } },
    'the right colours make a copy that passes, and Undo takes a wrong one back': async t => {
      await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => { WP.museum.job.wanted[0].step = 1; WP.museum.put(22.5, 31.2, Math.PI); }); await act(t, 100); await t.needs(() => WP.easel.on, 3000, 'the easel did not go up'); await t.run(300);
      // every shape of the sketch, the biggest first: the spot on the screen furthest inside it, the pot it wants, and one that is all wrong for it
      const shapes = await t.eval(() => {
        const c = WP.easel.now(), b = document.querySelector('#ePaint').getBoundingClientRect(), W = c.sw, H = c.sh, far = new Int16Array(W * H).fill(999), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
        for (const way of [1, -1]) for (let n = 0; n < W * H; n++) { const i = way > 0 ? n : W * H - 1 - n, x = i % W, y = (i - x) / W; for (const j of [at(x - way, y), at(x, y - way)]) far[i] = Math.min(far[i], j < 0 || c.shape[j] !== c.shape[i] ? 1 : far[j] + 1); }
        return c.shapes.map((s, n) => { let best = -1; for (let i = 0; i < W * H; i++) if (c.shape[i] === n && (best < 0 || far[i] > far[best])) best = i; return { n: s.n, k: s.k, bad: c.fits.findIndex(f => !f[s.k]), x: b.x + (best % W + 0.5) / W * b.width, y: b.y + (Math.floor(best / W) + 0.5) / H * b.height }; }).sort((p, q) => q.n - p.n);
      });
      const paint = async (s, k) => { await t.key(String(k + 1)); await t.page.mouse.click(s.x, s.y); await t.run(80); }, now = () => t.eval(() => { const c = WP.easel.now(); return [Math.round(c.like * 1000) / 10, c.flaw !== '', document.querySelector('#eDone').disabled]; });
      const big = shapes.findIndex(s => s.bad >= 0); t.need(big >= 0, 'no pot is wrong for any shape'); const first = shapes[big ? 0 : 1]; await paint(first, first.k); const a = await now(); t.check(a[0] > 0 && a[2], `after one right shape: ${a}`);
      await paint(shapes[big], shapes[big].bad); const b = await now(); t.check(b[0] < a[0] && b[1] && b[2], `the likeness was ${a[0]}%, and with a big shape in a wrong colour (likeness, whether it says so, whether it can't be handed in): ${b}`); await t.press('#eBack'); t.same(await now(), a, 'the same after Undo');
      for (const s of shapes.slice(0, 40)) await paint(s, s.k); const all = await now(); t.check(all[0] > 95 && !all[1] && !all[2], `every shape in its own colour: ${all}`); await t.press('#eDone'); await t.run(300); t.same(await t.eval(() => WP.museum.job.info().steps[0]), '2', 'the steps done for the picture after Done');
    },
    'a better copy stays dry longer, and a guard who sees one run raises the alarm': async t => {
      await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => WP.museum.job.wanted.slice(0, 2).forEach((w, i) => { const c = w.copy = WP.easel.copy(w.id); if (i) WP.easel.auto(c, 0.8, 0); else { c.shapes.forEach((s, n) => { const a = c.shape.indexOf(n); WP.easel.fill(c, a % c.sw * 3 + 1, Math.floor(a / c.sw) * 3 + 1, s.k); }); WP.easel.rate(c); } w.step = 2; })); await swap(t, 0); await swap(t, 1);
      // (the first is painted shape by shape, the second in quick dabs that leave bare paper)
      const fakes = () => t.eval(() => WP.museum.job.fakes.map(f => ({ age: f.age, runs: f.k > 0, noticed: f.noticed }))), runs = i => t.needs(i => WP.museum.job.fakes[i].k > 0, 130000, `the paint of copy ${i + 1} never ran`, i); await t.eval(() => { WP.museum.put(22.5, 31.2, Math.PI); WP.museum.job.fakes.forEach(f => { f.age += 40; }); });
      // a guard right in front of copy i for four seconds
      const guard = async i => { await t.eval(i => { const M = WP.museum, C = M.crowd, f = M.job.fakes[i], g = M.job.guards[0], q = C.floor.places.filter(s => s.work === f.p.id && !s.shut).sort((a, b) => Math.hypot(a.x - f.p.x, a.z - f.p.z) - Math.hypot(b.x - f.p.x, b.z - f.p.z))[0]; C.gone(g.p, false); C.take(g.p); g.p.x = q.x; g.p.z = q.z; g.p.yaw = Math.atan2(-f.p.nx, -f.p.nz); }, i); await t.run(4000); const l = await fakes(); await alone(t); return l.map(f => f.noticed); };
      await runs(1); await t.run(6000); const a = await fakes(); t.same(a.map(f => [f.runs, f.noticed]), [[false, false], [true, false]], 'whether the good copy and the rough one run, and whether anybody noticed, with nobody about'); t.same(await guard(0), [false, false], 'copies noticed after a guard looked at the one that is still dry'); t.same(await guard(1), [false, true], 'copies noticed after a guard looked at the one that runs');
      await runs(0); const b = await fakes(); t.check(b[0].age > a[1].age, `the good copy lasted ${b[0].age.toFixed()} s, the rough one less than ${a[1].age.toFixed()}`); await out(t); await card(t, 'You got away'); t.same(await t.text('#sSeen'), '1', 'fakes noticed on the card'); t.check((await levels(t)).thief[0] > 5, 'all three are out, but the level is not won');
    },
    'a door shut behind you holds up the guard who is after you, and opens again': async t => {
      await t.press('#go'); await alone(t); await t.eval(() => { const M = WP.museum, g = M.job.guards[0]; M.crowd.gone(g.p, false); M.crowd.take(g.p); M.put(22.5, 27, Math.PI); g.p.x = 22.5; g.p.z = 30.5; g.p.yaw = Math.PI; g.mode = 'look'; g.at = { x: 22.5, z: 27 }; g.sus = 2; });
      const kb = t.page.keyboard; await kb.down('Shift'); await kb.down('w'); await t.needs(() => WP.museum.job.guards[0].mode === 'chase', 3000, 'the guard never came after a thief who runs'); await t.needs(() => WP.museum.job.info().task, 4000, 'running at a doorway with a guard behind, and no word about the door'); await t.key('f', 60);
      const shut = await t.until(() => WP.museum.job.doors.list().length, 3000); await kb.up('w'); await kb.up('Shift'); t.need(shut, 'the door did not shut'); const at = () => t.eval(() => { const M = WP.museum, d = M.job.doors.list()[0], g = M.job.guards[0].p, off = p => d ? Math.sign(d.ew ? p.z - d.z : p.x - d.x) : 0; return [off(M.pos), off(g)]; }), a = await at(); t.same(a[1], -a[0], 'the side of the door the guard is on, with you on the other');
      for (let i = 0; i < 10; i++) { await t.run(400); t.same(await at(), a, `your side and the guard's, ${((i + 1) * 0.4).toFixed(1)} s after shutting it`); } t.same(await t.eval(() => WP.museum.job.arrests), 3, 'arrests left'); await t.needs(() => !WP.museum.job.doors.list().length, 9000, 'the door never opened again');
    },
    'after the last level a collector asks for something, and only a round that keeps to it counts': { spec: won([60, 60, 60, 60], [0, 0, 0, 0], 3), test: async t => {
      const asks = () => t.eval(() => document.querySelector('#jobCard').classList.contains('asks')), done = async () => parseInt(await t.text('#doneN'), 10), wishes = async () => { const l = await levels(t); return [l.favours || 0, l.did.w]; };
      await t.eval(() => { WP.museum.job.wish = 'calm'; }); await t.press('#other'); t.same(await asks(), true, 'whether the collector asks on the last level'); await t.press('#levels button:nth-child(3)'); t.same(await asks(), false, 'and on the third'); await t.press('#levels button:nth-child(4)'); const n = await done();
      const round = async run => { await t.press('#go'); await alone(t); await pictures(t); await t.eval(() => WP.museum.put(22.5, 31, Math.PI)); if (run) await t.page.keyboard.down('Shift'); await walk(t, 900); await t.page.keyboard.up('Shift'); await out(t); await t.needs(() => WP.museum.job.card, 6000, 'no card at the end'); };
      await round(true); t.same([await wishes(), await done()], [[0, []], n], 'wishes granted, which, and the count under the name after a round in which you ran'); await t.press('#go'); await round(false); t.same([await wishes(), await done()], [[1, ['calm']], n + 1], 'the same after a round without running'); await t.load(true); t.same([await wishes(), await done()], [[1, ['calm']], n + 1], 'the same after opening the game again');
    } },
  },
  online: {
    join: async (t, room, seat) => {
      await t.press('#friends'); await t.page.fill('#netName', 'Tester' + seat); if (!seat) await t.press('#netMake'); else { await t.page.fill('#netCode', code); await t.press('#netJoin'); }
      await t.needs(() => WP.online.view() === 'room', 15000, 'could not get into the room: ' + await t.text('#netErr')); code = await t.text('#netNo');
      if (seat) await t.press('#netBeG'); // the game does this by itself on the relay, which answers sooner than this database
    },
    players: () => WP.net.here().length,
    // a thief and a guard in one round: what the thief has sketched is sketched in the guard's window too
    then: async (a, b, both) => {
      const go = () => { const b = document.querySelector('#netGo'); return !b.hidden && !b.disabled; }; a.need(await both(5000, async () => await a.eval(go) || await b.eval(go)), 'nobody in the room can start: ' + await a.text('#netWait')); await (await a.eval(go) ? a : b).press('#netGo'); a.need(await both(6000, async () => await a.eval(() => WP.online.view()) === 'brief' && await b.eval(() => WP.online.view()) === 'brief'), 'the round did not come to both windows'); for (const t of [a, b]) await t.press('#netReady');
      a.same([await a.eval(() => WP.museum.job.side()), await b.eval(() => WP.museum.job.side())], ['thief', 'guard'], 'the sides'); a.same(await b.eval(() => WP.museum.job.wanted.map(w => w.id)), await a.eval(() => WP.museum.job.wanted.map(w => w.id)), 'the three pictures in the second window'); await both(9500);
      // the other window doesn't take a thief for somewhere they can't have walked to yet, so wait for as long as the walk would take
      await at(a, 0); a.need(await both(25000, () => a.eval(() => { const r = WP.online.now().recs[WP.net.uid], m = WP.museum.pos; return !!r && Math.hypot(r.x - m.x, r.z - m.z) < 0.6; })), 'the thief never got to the picture');
      await a.page.keyboard.down('f'); const ok = await both(5000, () => b.eval(() => WP.online.now().st.w[0].step === 1)); await a.page.keyboard.up('f'); a.need(ok, 'the second window never heard of the sketch');
    },
  },
  breaks: [
    { name: 'guards search the same corners', file: 'js/heist.js', find: 'return h === q || (h.x === q.x && h.z === q.z); }) ? 1 : 0;', put: 'return h === q || (h.x === q.x && h.z === q.z); }) ? 0 : 0;', test: 'two guards who lose sight of you search different corners' },
    { name: 'a sketch takes far too long', file: 'js/heist.js', find: 'w.drawn += dt / SKETCH;', put: 'w.drawn += dt / SKETCH / 9;', test: 'sketch, paint, swap and carry out all three: the next level opens' },
    { name: 'the best time is not kept', file: 'js/heist.js', find: 'if (rec) saved[side][lvl] = Math.round(job.time * 10) / 10; else', put: 'if (rec) ; else', test: 'sketch, paint, swap and carry out all three: the next level opens' },
    { name: 'one picture is enough to win', file: 'js/heist.js', find: '(thief ? n === 3 : true)', put: 'true', test: 'leaving with one picture is a way out, but no win' },
    { name: 'the last arrest does not end it', file: 'js/heist.js', find: "end(job.arrests > 0 ? 'nabbed' : 'caught', 2.2, pose); if (job.arrests > 0) next = lockUp;", put: "end('nabbed', 2.2, pose); next = lockUp;", test: 'a guard catches a thief in the staff rooms, and the last arrest ends it' },
    { name: 'the staff rooms are open to all', file: 'js/heist.js', find: "if (R && R.staff) return [0.55, 'Staff only'];", put: '', test: 'a guard catches a thief in the staff rooms, and the last arrest ends it' },
    { name: 'catching the thief does not end it', file: 'js/heist.js', find: "if (!left) { end('won'", put: "if (left === 9) { end('won'", test: 'the guard wins by catching the thief, with one mistake' },
    { name: 'a wrong arrest is free', file: 'js/heist.js', find: 'busy = 1.1; job.arrests--; crowd.take(p); p.flee = null;', put: 'busy = 1.1; crowd.take(p); p.flee = null;', test: 'three visitors arrested, and the case is lost' },
    { name: 'the museum never shuts on a thief', file: 'js/heist.js', find: "if (rules.shuts && job.time >= rules.shuts) { WP.sound.play('lost'); end('shut', 1.4); } else hands(dt);", put: 'hands(dt);', test: 'early closing: still inside when the museum shuts is lost, out in time opens the last level' },
    { name: 'only the first level opens another', file: 'js/heist.js', find: 'opened = lvl < 3 &&', put: 'opened = lvl < 1 &&', test: 'early closing: still inside when the museum shuts is lost, out in time opens the last level' },
    { name: 'one of two thieves is enough', file: 'js/heist.js', find: "if (!left) { end('won'", put: "if (left < 2) { end('won'", test: 'against two thieves one is not enough, but with nothing stolen by closing time it is' },
    { name: 'a level held until closing time is not kept', file: 'js/heist.js', find: 'else saved.kept[lvl] = 1;', put: '', test: 'against two thieves one is not enough, but with nothing stolen by closing time it is' },
    { name: 'the first stolen picture loses the case', file: 'js/heist.js', find: 'function stolen() { hud(); if (count(4) === 3)', put: 'function stolen() { hud(); if (count(4) > 0)', test: 'a picture that leaves the building is stolen, and the third one loses the case' },
    { name: 'all three stolen, and it goes on', file: 'js/heist.js', find: 'function stolen() { hud(); if (count(4) === 3)', put: 'function stolen() { hud(); if (count(4) === 9)', test: 'a picture that leaves the building is stolen, and the third one loses the case' },
    { name: 'everybody has other pictures on the same day', file: 'js/heist.js', find: 'pick(day && day.roll())', put: 'pick()', test: 'the round of the day is the same for everybody, and its win stands on its own' },
    { name: 'the round of the day counts for the level, too', file: 'js/heist.js', find: 'if (!day && (rec || held))', put: 'if (rec || held)', test: 'the round of the day is the same for everybody, and its win stands on its own' },
    { name: 'today’s win is not kept', file: 'js/heist.js', find: 'if (day && (all || held)) WP.daily.won(', put: 'if (false) WP.daily.won(', test: 'the round of the day is the same for everybody, and its win stands on its own' },
    { name: 'the map does not stop the game', file: 'js/museum.js', find: 'if (mapOpen) { if (live) {', put: 'if (false) { if (live) {' },
    { name: 'the levels are not saved', file: 'js/heist.js', find: 'function keep() {', put: 'function keep() { return;' },
    { name: 'sketches are not told to the others', file: 'js/heist.js', find: "if (net) net.did('sk', w);", put: '', test: 'online' },
    { name: 'a wrong colour costs nothing', file: 'js/paint.js', find: 'WRONG = 0.45,', put: 'WRONG = 0,', test: 'the right colours make a copy that passes, and Undo takes a wrong one back' },
    { name: 'Undo leaves the wrong colour on', file: 'js/paint.js', find: 'cur.paint = u.paint;', put: '', test: 'the right colours make a copy that passes, and Undo takes a wrong one back' },
    { name: 'every copy stays dry as long', file: 'js/paint.js', find: 'c.holds = Math.round(clamp(60 + 110 *', put: 'c.holds = Math.round(clamp(100 + 0 *', test: 'a better copy stays dry longer, and a guard who sees one run raises the alarm' },
    { name: 'nobody minds running paint', file: 'js/heist.js', find: 'if (f.seen > 1.6) alarm(f);', put: '', test: 'a better copy stays dry longer, and a guard who sees one run raises the alarm' },
    { name: 'a dry copy is noticed, too', file: 'js/heist.js', find: 'if (f.noticed || f.k < 0.1 ||', put: 'if (f.noticed ||', test: 'a better copy stays dry longer, and a guard who sees one run raises the alarm' },
    { name: 'the card says no fake was noticed', file: 'js/heist.js', find: "$('sSeen').textContent = thief ? seen", put: "$('sSeen').textContent = thief ? 0", test: 'a better copy stays dry longer, and a guard who sees one run raises the alarm' },
    { name: 'guards walk through a shut door', file: 'js/heist.js', find: 'if (p.guard) doors.stop(p, { x: x, z: z });', put: '', test: 'a door shut behind you holds up the guard who is after you, and opens again' },
    { name: 'a shut door stays shut', file: 'js/doors.js', find: 'q.t > q.secs ||', put: '', test: 'a door shut behind you holds up the guard who is after you, and opens again' },
    { name: 'the collector is happy with anything', file: 'js/heist.js', find: ': !broke[w.id]; }', put: ': true; }', test: 'after the last level a collector asks for something, and only a round that keeps to it counts' },
    { name: 'a granted wish is not counted', file: 'js/heist.js', find: "saved.favours++; note('w', ask1.id);", put: '', test: 'after the last level a collector asks for something, and only a round that keeps to it counts' },
    { name: 'the collector asks on every level', file: 'js/heist.js', find: '(lvl === LEVELS[side].length - 1 && won(side, lvl))', put: 'won(side, lvl)', test: 'after the last level a collector asks for something, and only a round that keeps to it counts' },
  ],
};
