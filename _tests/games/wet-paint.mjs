// Wet Paint (a preview)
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
    'the guard wins by catching the thief, with one mistake': async t => {
      await t.press('#sideGuard'); await t.press('#go'); await arrest(t); t.same(await t.eval(() => [WP.museum.job.arrests, WP.museum.job.state]), [2, 'on'], 'arrests left after arresting a visitor'); t.check((await t.text('#toast')).startsWith('That was a visitor!'), `the words: ${await t.text('#toast')}`); await t.run(2600);
      await arrest(t, true); await card(t, 'Case closed'); const l = await levels(t); t.check(l.guard[0] > 2 && l.thief[0] === 0, `the best times: ${JSON.stringify([l.guard, l.thief])}`); t.same(await t.text('#go'), 'Next level', 'the button on the card');
    },
    'three visitors arrested, and the case is lost': async t => {
      await t.press('#sideGuard'); await t.press('#go'); for (let i = 0; i < 3; i++) { await arrest(t); await t.run(1300); t.same(await t.eval(() => WP.museum.job.arrests), 2 - i, 'arrests left'); } await card(t, 'Out of arrests'); t.same((await levels(t)).guard, [0, 0, 0, 0], 'the best times');
    },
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
      a.same([await a.eval(() => WP.museum.job.side()), await b.eval(() => WP.museum.job.side())], ['thief', 'guard'], 'the sides'); a.same(await b.eval(() => WP.museum.job.wanted.map(w => w.id)), await a.eval(() => WP.museum.job.wanted.map(w => w.id)), 'the three pictures in the second window'); await both(9500); await at(a, 0); await a.page.keyboard.down('f'); const ok = await both(5000, () => b.eval(() => WP.online.now().st.w[0].step === 1)); await a.page.keyboard.up('f'); a.need(ok, 'the second window never heard of the sketch');
    },
  },
  breaks: [
    { name: 'a sketch takes far too long', file: 'js/heist.js', find: 'w.drawn += dt / SKETCH;', put: 'w.drawn += dt / SKETCH / 9;', test: 'sketch, paint, swap and carry out all three: the next level opens' },
    { name: 'the best time is not kept', file: 'js/heist.js', find: 'if (rec) saved[side][lvl] = Math.round(job.time * 10) / 10; else', put: 'if (rec) ; else', test: 'sketch, paint, swap and carry out all three: the next level opens' },
    { name: 'one picture is enough to win', file: 'js/heist.js', find: '(thief ? n === 3 : true)', put: 'true', test: 'leaving with one picture is a way out, but no win' },
    { name: 'the last arrest does not end it', file: 'js/heist.js', find: "end(job.arrests > 0 ? 'nabbed' : 'caught', 2.2, pose); if (job.arrests > 0) next = lockUp;", put: "end('nabbed', 2.2, pose); next = lockUp;", test: 'a guard catches a thief in the staff rooms, and the last arrest ends it' },
    { name: 'the staff rooms are open to all', file: 'js/heist.js', find: "if (R && R.staff) return [0.55, 'Staff only'];", put: '', test: 'a guard catches a thief in the staff rooms, and the last arrest ends it' },
    { name: 'catching the thief does not end it', file: 'js/heist.js', find: "if (!left) { end('won'", put: "if (left === 9) { end('won'", test: 'the guard wins by catching the thief, with one mistake' },
    { name: 'a wrong arrest is free', file: 'js/heist.js', find: 'busy = 1.1; job.arrests--; crowd.take(p); p.flee = null;', put: 'busy = 1.1; crowd.take(p); p.flee = null;', test: 'three visitors arrested, and the case is lost' },
    { name: 'the map does not stop the game', file: 'js/museum.js', find: 'if (mapOpen) { if (live) {', put: 'if (false) { if (live) {' },
    { name: 'the levels are not saved', file: 'js/heist.js', find: 'function keep() {', put: 'function keep() { return;' },
    { name: 'sketches are not told to the others', file: 'js/heist.js', find: "if (net) net.did('sk', w);", put: '', test: 'online' },
  ],
};
