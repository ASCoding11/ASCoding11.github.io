// Wet Paint: the round of the day, the wishes of both sides, the one count, and who hears a runner on the first level.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/daily.js
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123'; let bad = 0;
const ok = (v, what, more) => { console.log((v ? 'ok   ' : 'FAIL ') + what + (more === undefined ? '' : '   ' + JSON.stringify(more))); if (!v) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let errors = 0;
  const open = async (size, save) => {
    const c = await b.newContext({ viewport: size, hasTouch: size.width < 700, isMobile: size.width < 700 }), p = await c.newPage(); p.on('pageerror', e => { errors++; console.log('ERR', e.message); });
    await p.addInitScript(s => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; if (!localStorage.getItem('wetpaint:levels')) localStorage.setItem('wetpaint:levels', s); }, save);
    await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 90000 });
    await p.evaluate(() => {
      AutoRes.off(); WP.daily.only = '2027-01-15'; const M = window.M = WP.museum, J = window.J = M.job; window.$$ = q => document.getElementById(q);
      window.pickDay = s => { J.list(); $$(s).click(); const d = document.querySelector('#levels .day'); if (d.getAttribute('aria-pressed') !== 'true') d.click(); };
      window.take = n => { J.wanted.slice(0, n).forEach(w => { w.copy = WP.easel.copy(w.id); w.step = 4; }); };
      window.over = () => { for (let i = 0; i < 60 && !J.card; i++) M.step(0.05); return $$('cardS').textContent; };
    }); return p;
  }, OLD = '{"thief":[99,0,0,0],"guard":[99,0,0,0],"thiefAt":0,"guardAt":0,"guardRounds":3,"favours":2}';
  let p = await open({ width: 1280, height: 720 }, OLD), r;
  // ---- what a day holds
  r = await p.evaluate(() => {
    const plan = d => { WP.daily.only = d; return JSON.stringify(WP.daily.plan(4, { thief: [1, 2, 3, 4, 5], guard: [1, 2, 3] })); }, days = [...Array(90)].map((_, i) => new Date(2027, 0, 1 + i, 12).toISOString().slice(0, 10)), all = days.map(plan), q = all.map(s => JSON.parse(s));
    const o = { same: days.every((d, i) => plan(d) === all[i]), kinds: new Set(all.map(s => s.slice(20))).size, levels: [...new Set(q.map(x => x.level))].sort().join(), twists: new Set(q.map(x => x.twist)).size }; WP.daily.only = '2027-01-15'; return o;
  });
  ok(r.same && r.kinds > 80 && r.levels === '1,2,3' && r.twists === 6, 'a day is always the same, the days differ, and none is the first level', r);
  const see = q => q.evaluate(() => ['sideThief', 'sideGuard'].map(s => { pickDay(s); return [J.wanted.map(w => w.id).join(), J.twist && J.twist.line()].join(' '); }));
  const ph = await open({ width: 390, height: 844 }, OLD), a = await see(p), a2 = await see(ph);
  ok(a[0] === a[1] && a.join() === a2.join(), 'the same three paintings and twist for both sides, on a computer and on a phone', [a, a2]); await ph.context().close();
  // ---- played: a time, a run of days, the count; the levels stay as they were
  r = await p.evaluate(() => {
    const o = {}, L = () => { const q = JSON.parse(localStorage.getItem('wetpaint:levels')); return JSON.stringify([q.thief, q.guard]); }; o.before = L(); J.list(); o.n0 = $$('doneN').textContent;
    const win = (day, time) => { WP.daily.only = day; pickDay('sideThief'); J.start(); take(3); J.time = time; J.end('away', 0.1); return over(); };
    o.one = win('2027-01-15', 200); o.two = win('2027-01-16', 180); o.again = win('2027-01-16', 190); o.rec = WP.daily.rec('thief'); o.guard = WP.daily.done('guard'); o.row = WP.daily.streak();
    WP.daily.only = '2027-01-17'; o.next = WP.daily.streak(); WP.daily.only = '2027-01-18'; o.gone = WP.daily.streak(); WP.daily.only = '2027-01-16'; o.after = L(); o.n1 = $$('doneN').textContent; o.did = JSON.parse(localStorage.getItem('wetpaint:levels')).did; o.hidden = $$('other').hidden; return o;
  });
  ok(r.rec === 180 && !r.guard && r.row === 2 && r.next === 2 && r.gone === 0 && /2 days in a row/.test(r.two) && !/in a row/.test(r.again), 'the best time of the day and the days in a row', r);
  ok(r.before === r.after && r.did.t.length > 0 && r.n0 !== r.n1 && r.hidden, 'the levels are not touched, the count goes up', [r.n0, r.n1, r.did]);
  // ---- a round that ends after midnight counts for the day it was begun; and when the closed room cannot be closed, everybody gets the same twist instead
  r = await p.evaluate(() => { const o = {}; WP.daily.only = '2027-02-10'; pickDay('sideThief'); J.start(); take(3); J.time = 170; WP.daily.only = '2027-02-11'; J.end('away', 0.1); over(); o.next = WP.daily.done('thief'); WP.daily.only = '2027-02-10'; o.day = WP.daily.rec('thief'); return o; });
  ok(!r.next && r.day === 170, 'a win after midnight belongs to the day the round was begun', r);
  r = await p.evaluate(() => { const o = [], make = WP.twist.make, plan = WP.daily.plan; WP.daily.only = '2027-02-12'; WP.daily.plan = (l, w) => { const q = plan(l, w); q.twist = 'closed'; return q; }; WP.twist.make = (id, ...a) => id === 'closed' ? null : make(id, ...a); document.querySelectorAll('#levels button')[0].click(); for (let i = 0; i < 3; i++) { pickDay('sideThief'); o.push(J.twist && J.twist.id); } WP.twist.make = make; WP.daily.plan = plan; WP.daily.only = '2027-01-16'; return o; });
  ok(r[0] && r.every(t => t === r[0]), 'the same twist for everybody even when the day\'s own cannot be had', r);
  // ---- the guard's wishes, after the last level
  r = await p.evaluate(() => {
    const o = {}; J.saved.guard = [9, 9, 9, 9];
    const go = (want, set) => { J.wish = want; J.list(); $$('sideGuard').click(); document.querySelectorAll('#levels button')[3].click(); o.asks = $$('lvlT').textContent; J.start(); J.rogues().list.forEach(t => { t.caught = true; }); J.arrests = 1; J.time = 150; set(); J.end('won', 0.1); return over(); };
    for (const [k, set] of [['sure', () => {}], ['sure', () => { J.arrests = 0; }], ['swift', () => {}], ['swift', () => { J.time = 181; }], ['whole', () => {}], ['whole', () => { J.wanted[0].step = 4; }]]) (o[k] = o[k] || []).push(/delighted/.test(go(k, set)));
    J.wish = ''; o.did = J.saved.did.w.filter(w => ['sure', 'swift', 'whole'].indexOf(w) >= 0); return o;
  });
  ok(/director asks/.test(r.asks) && ['sure', 'swift', 'whole'].every(k => r[k].join() === 'true,false') && r.did.length === 3, 'after the last level the director asks a guard for something, and sees whether it was done', r);
  // ---- running on the first level: nobody minds in the first two rounds; after that whoever guards the room comes to look. Walking is never minded
  r = await p.evaluate(() => {
    const o = {}; for (const [n, rounds, run] of [['first', 0, true], ['second', 1, true], ['third', 2, true], ['walk', 5, false]]) {
      J.saved.thiefRounds = rounds; J.list(); $$('sideThief').click(); document.querySelectorAll('#levels button')[0].click(); J.start(); J.guards.slice(1).forEach(h => { h.p.gone = true; }); const g = J.guards[0]; M.crowd.people.forEach(q => { if (!q.guard) { M.crowd.take(q); q.x = 5; q.z = 6; } });
      g.p.gone = false; if (!g.p.ctl) M.crowd.take(g.p); M.put(22.5, 25, Math.PI); const at = q => (WP.MAP.at(q.x, q.z) || {}).id; g.p.x = 22.5; g.p.z = 25; for (const z of [18.5, 20, 21, 29, 30]) if (at({ x: 22.5, z }) === at(M.pos) && !WP.MAP.blocked(22.5, z)) { g.p.z = z; break; } o.room = [at(M.pos), g.p.z]; g.p.yaw = g.p.z < 25 ? Math.PI : 0; g.p.go = 0; $$('toast').textContent = ''; let came = '';
      for (let i = 0; i < 40 && !came; i++) { M.face(Math.floor(i / 12) % 2 ? Math.PI : 0, 0); M.keys.up = true; M.keys.run = run; M.step(0.05); if (g.mode !== 'round') came = g.why + ' ' + $$('toast').textContent; } M.keys.up = M.keys.run = false; o[n] = came;
    } return o;
  });
  ok(!r.first && !r.second && /heard you run/.test(r.third) && !r.walk, 'running on the first level: gentle twice, then the guard of that room comes to look', r);
  // ---- a guard's win at closing time (nothing stolen, one of the two in the cell) is told what became of the wish as well
  r = await p.evaluate(() => { const o = {}; M.crowd.people.forEach(q => { if (q.ctl) M.crowd.back(q); }); M.crowd.time(40); for (const k of ['whole', 'sure', 'swift']) { J.wish = k; J.list(); $$('sideGuard').click(); document.querySelectorAll('#levels button')[3].click(); J.start(); const l = J.rogues().list; l.forEach(t => { t.plan = 'roam'; }); l[0].caught = true; J.arrests = 2; J.time = 479.99; o[k] = over(); } J.wish = ''; pickDay('sideThief'); o.label = document.querySelector('#levels .day').getAttribute('aria-label'); return o; });
  ok(/delighted/.test(r.whole) && /delighted/.test(r.sure) && /had asked/.test(r.swift), "a win at closing time says what became of the director's wish", r); ok(/won/.test(r.label), 'a day already won says so to a screen reader too', r.label);
  // ---- two tabs: what was won in one is not wiped by a round begun in the other
  { const q = await p.context().newPage(); q.on('pageerror', e => { errors++; console.log('ERR', e.message); }); await q.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await q.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await q.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 90000 });
    r = await q.evaluate(() => { const KEY = 'wetpaint:levels', J = WP.museum.job, was = JSON.parse(localStorage.getItem(KEY)), won = Object.assign({}, was, { thief: [50, 77, 0, 0], kept: [0, 1, 0, 0], favours: (was.favours || 0) + 3, did: { t: ['dog', 'dark'], g: ['free'], w: ['calm'] } }); localStorage.setItem(KEY, JSON.stringify(won)); J.list(); document.getElementById('sideThief').click(); J.start(); const now = JSON.parse(localStorage.getItem(KEY)); return { times: now.thief.slice(0, 2).join(), kept: now.kept[1], more: now.favours === won.favours, did: ['dog', 'dark'].every(k => now.did.t.indexOf(k) >= 0) && now.did.g.indexOf('free') >= 0 && now.did.w.indexOf('calm') >= 0 }; });
    ok(r.times === '50,77' && r.kept === 1 && r.more && r.did, 'what another tab has won is still there after a round is begun here', r); await q.close(); }
  // ---- old and broken saves
  for (const [s, want] of [[OLD, '99,0,0,0|0'], ['{"thief":[50,60,0,0],"did":{"t":["dog","nonsense"],"w":7},"kept":"x"}', '50,60,0,0|1'], ['nonsense', '0,0,0,0|0']]) {
    const q = await open({ width: 800, height: 600 }, s); r = await q.evaluate(() => { localStorage.setItem('wetpaint:daily', '{"2027-01-15":{"thief":"x"},"a":1,"2027-01-14":null}'); return [J.saved.thief.join() + '|' + (J.saved.did.t.length + J.saved.did.w.length), WP.daily.streak(), document.querySelector('#levels .day').disabled]; });
    ok(r[0] === want && r[1] === 0 && r[2] === (want[0] === '0'), 'a save loads: ' + s.slice(0, 30), r); await q.context().close();
  }
  ok(!errors, 'no errors'); console.log(bad ? bad + ' FAILED' : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
