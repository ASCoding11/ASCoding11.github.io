// Full Paddock
// press the button whose words start with `label`
const go = async (t, label, ms = 6000) => { await t.needs(l => { const b = [...document.querySelectorAll('#menu button')].filter(b => !b.disabled && b.textContent.trim().startsWith(l) && b.getBoundingClientRect().height > 1).pop(); document.querySelectorAll('[data-t]').forEach(x => x.removeAttribute('data-t')); if (b) b.setAttribute('data-t', '1'); return !!b; }, ms, `no button “${label}”`, label); await t.press('[data-t]'); };
const green = () => !!Game.g && Game.g.on && !Game.g.paused && !Game.g.over && Game.g.r.go;
const lights = async t => { await t.needs(green, 9000, 'the lights never went out'); };
const quick = async (t, mode = 'Quick race') => { await go(t, mode); if (mode === 'Quick race') { await go(t, '1'); } await go(t, mode === 'Quick race' ? 'Race' : 'Drive'); await go(t, mode === 'Quick race' ? 'To the grid' : 'Start', 60000); };
const gas = (t, ms) => (t.touch ? t.mid('#tGas').then(async g => { await t.finger('touchStart', [g]); await t.run(ms); await t.finger('touchEnd'); }) : t.key('ArrowUp', ms));
// the last metres of the last lap: you `left` m from the line, the rivals at the places in `them` (m from the line; the rest far behind)
const last = (t, left, them = []) => t.eval(([left, them]) => { const G = Game.g, L = G.t.L, end = G.r.laps * L; let n = 0; G.r.time = Math.max(G.r.time, 200); for (const c of G.r.cars) { const d = c === G.me ? left : them[n++] ?? 400 + n * 60, idx = Object.getPrototypeOf(c).place; idx.call(c, G.t, end - d, c === G.me ? 2 : -2, 40); c.fresh = 1; c.pv = null; c.lap = G.r.laps; c.lapT = G.r.time - 60; c.ok = true; } }, [left, them]);
// the last metres of a time trial lap that began `ago` seconds back (`off`: beside the road); gives back the best laps saved
const lapOf = async (t, ago, off) => { await t.eval(([ago, off]) => { const G = Game.g, c = G.me, L = G.t.L; G.r.time = Math.max(G.r.time, 100); Object.getPrototypeOf(c).place.call(c, G.t, 3 * L - 60, off ? G.t.hw[G.t.n - 5] + 6 : 0, 30); c.fresh = 1; c.pv = null; c.lap = 3; c.lapT = G.r.time - ago; c.ok = true; }, [ago, off]); await gas(t, 2600); return t.eval(() => Object.values(Game.save.best).map(b => b.t)); };
const results = t => t.needs(() => document.querySelector('#res table.res'), 12000, 'no results after the line');
const res = t => t.eval(() => ({ head: document.querySelector('#res h2').textContent, me: [...document.querySelector('#res tr.me').children][0].textContent, pay: [...document.querySelectorAll('#res .pay')].map(p => [...p.children].map(c => c.textContent)) }));

export default {
  ready: () => window.Game && document.querySelector('#home') && document.querySelector('#load').classList.contains('off'),
  parked: ['.tracks'],                  // on a phone the places are a strip you swipe
  start: async t => { await go(t, 'Quick race'); await go(t, '1'); await t.fits('the page before a race'); await go(t, 'Race'); await go(t, 'To the grid', 60000); },
  playing: green,
  now: () => { const c = Game.g.me; return [c.dist.toFixed(2), c.lat.toFixed(2), Game.g.r.time]; },
  play: async t => { const lat = () => t.eval(() => Game.g.me.lat); await gas(t, 2500); const a = await lat(); if (t.touch) { const g = await t.mid('#tGas'), [x, y] = await t.mid('#tSteer'); await t.finger('touchStart', [g, [x, y]]); await t.finger('touchMove', [g, [x + 40, y]]); await t.run(700); await t.finger('touchEnd'); } else { await t.page.keyboard.down('ArrowUp'); await t.key('ArrowRight', 700); await t.page.keyboard.up('ArrowUp'); } t.check(await lat() < a - .05, `steering right went from ${a.toFixed(2)} to ${(await lat()).toFixed(2)} (left of the middle)`); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => Game.g.paused && !!document.querySelector('.sheet'), resume: t => go(t, 'Carry on'),
  more: t => gas(t, 700),
  restart: async t => { await (t.touch ? t.press('#pauseBtn') : t.key('Escape')); await go(t, 'Restart race'); }, fresh: () => Game.g.me.dist < 0 && Game.g.r.time < 1,
  toSave: async t => { await last(t, 60); await gas(t, 2500); await results(t); await t.fits('the results'); },
  saves: ['paddock:save'], saved: () => [Game.save.st, Game.save.money, Game.save.last.laps],

  rules: {
    'winning the Town Cup pays the prize, half as much again the first time': async t => {
      await go(t, 'Career'); await go(t, 'Town Cup'); await go(t, 'Enter'); await go(t, 'To the grid', 60000); await lights(t); t.same(await t.eval(() => Game.g.r.cars.length), 8, 'cars in the race'); await last(t, 60, [160]); await gas(t, 2500); await results(t); const r = await res(t);
      t.same([r.head, r.me], ['You win', '1'], 'the results'); t.same(r.pay, [['1st place', '+Cr 3,000'], ['First win here', '+Cr 1,500'], ['Clean race: you touched nobody', '+Cr 450'], ['You have', 'Cr 8,950']], 'what it pays (you start with Cr 4,000)');
      await t.load(true); await t.needs(() => document.querySelector('#home'), 3000, 'no menu'); t.check(/1 of 17 won/.test(await t.text('#home .toc')), 'the menu does not count the event'); t.check(/Cr 8,950/.test(await t.text('#home .toc')), 'the money on the menu after opening the game again');
    },
    'you are told who you pass and who passes you': async t => {
      await quick(t); await lights(t);
      // the only rival `d` m ahead of you (behind you when minus), both of you well into the race
      const rival = d => t.eval(d => { const G = Game.g, c = G.me, q = G.r.cars.find(q => q !== c), P = Object.getPrototypeOf(c).place; G.r.time = Math.max(G.r.time, 50); P.call(c, G.t, 200, 0, 40); P.call(q, G.t, 200 + d, 0, 40); c.pv = q.pv = null; return q.name; }, d);
      const said = () => t.eval(() => [...document.querySelectorAll('#msg div')].map(d => d.textContent).filter(s => /^Passed|got past$/.test(s))), who = await rival(90);
      await t.needs(() => Game.g.ord && Game.g.ord[1] === Game.g.me, 5000, 'you were never second'); t.same(await said(), [], 'said before anybody passed');
      await rival(-90); await t.needs(() => /Passed/.test(document.querySelector('#msg').textContent), 5000, 'nothing was said when you passed'); t.same(await said(), ['Passed ' + who], 'said when you passed'); t.check(await t.eval(() => document.querySelector('#posBox').classList.contains('up')), 'your place did not turn green');
      await t.needs(() => !document.querySelector('#msg').children.length, 5000, 'the words stayed up');
      await rival(90); await t.needs(() => /got past/.test(document.querySelector('#msg').textContent), 5000, 'nothing was said when you were passed'); t.same(await said(), [who + ' got past'], 'said when you were passed');
      await t.needs(() => !document.querySelector('#msg').children.length, 5000, 'the words stayed up');
      await rival(-90); await t.needs(() => Game.g.heldT > 0, 3000, 'getting past was not noticed'); await rival(90); await t.run(2000); t.same(await said(), [], 'said after a pass that lasted a moment');
    },
    'the chase camera sees the road close in front of every car': async t => {
      // on a flat road at 100 and 300 km/h: how far ahead of the car the road comes back into sight over its roof (a car length is about 5 m)
      const far = await t.eval(() => { const cam = Game.cam.clone(), out = []; for (const C of FP.CARS) { const v = new FPView.Car(C.id, {}), at = { x: 0, y: 0, z: 0, h: 0, rx: 0, len: v.len, hi: v.hi }, rig = new FPView.Rig(cam); for (const s of [28, 84]) { for (let i = 0; i < 200; i++) rig.follow(at, { vx: 0, vz: s, ax: 0, off: 0 }, 0, 1 / 60, false, true, false); const up = cam.position.y, back = -cam.position.z, d = up > v.hi ? back * up / (up - v.hi) - back : 999; if (d > 17) out.push(C.id + ' ' + d.toFixed(0) + ' m'); } } return out; });
      t.same(far, [], 'cars that hide more than 17 m of road');
    },
    'second over the line is no win': async t => { await quick(t); await lights(t); await last(t, 90, [20]); await gas(t, 3500); await results(t); const r = await res(t); t.same([r.head, r.me], ['2nd of 2', '2'], 'the results'); t.same(r.pay[0], ['2nd place', '+Cr 450'], 'the pay for three laps against one'); t.same(await t.eval(() => [Game.save.st.races, Game.save.st.wins]), [1, 0], 'races and wins'); },
    'a time trial lap counts only if you stay on the road': async t => {
      await quick(t, 'Time trial'); await lights(t); const lap = (ago, off) => lapOf(t, ago, off);
      t.same(await lap(60, true), [], 'the best after a lap off the road'); const [a] = await lap(60); t.check(a > 60 && a < 64, 'a lap of about 62 s was kept as ' + a); t.same(await lap(70), [a], 'the best after a slower lap'); const [b] = await lap(50); t.check(b < a - 8, 'the best after a faster lap is ' + b);
      await t.load(true); await go(t, 'Time trial'); t.check((await t.text('#setup')).includes('Your best: 0:' + b.toFixed(3)), 'the best is not on the page after opening the game again');
    },
    'a licence test: stop in the box for a medal, past it is a fail': async t => {
      await go(t, 'Licence tests'); await go(t, 'Stop in the box'); await go(t, 'Start', 60000); await lights(t); const at = (d, u) => t.eval(([d, u]) => { const c = Game.g.me; c.place(Game.g.t, d, 0, u); c.fresh = 1; c.pv = null; }, [d, u]);
      await at(66, 30); await t.needs(() => document.querySelector('#res h2'), 9000, 'going past the box does not end the test'); t.same(await t.text('#res h2'), 'Not that time', 'the result past the box'); await go(t, 'Try again'); await lights(t); await at(60, 6); await t.key('ArrowDown', 1500); await t.needs(() => document.querySelector('#res h2'), 9000, 'standing in the box does not end the test');
      t.same([await t.text('#res h2'), await t.text('#res .pay b')], ['Gold', '+Cr 2,000'], 'the result in the box, in no time'); t.same(await t.eval(() => [Game.save.lic.c1, Game.save.money]), [3, 6000], 'the medal and the money that were saved');
    },
    'a part costs money, makes the car faster and stays on it': async t => {
      await go(t, 'Garage'); const was = await t.eval(() => [Game.save.money, FP.rating('pim', Game.save.own.pim.tune), FP.partCost('pim', 'weight', 1)]); await go(t, 'Lighter'); await go(t, 'Buy for'); await t.load(true); t.same(await t.eval(() => [Game.save.money, Game.save.own.pim.tune.weight]), [was[0] - was[2], 1], 'the money and the part after opening the game again'); t.check(await t.eval(() => FP.rating('pim', Game.save.own.pim.tune)) > was[1], 'the rating did not go up');
      await t.eval(() => { Game.save.money = 10; Game.store(); }); await go(t, 'Garage'); await go(t, 'Stripped'); t.check(await t.eval(() => document.querySelector('.sheet .cta').disabled), 'a part can be bought without the money');
    },
    'a championship adds up its rounds, waits for you another day, and pays when it is over': { spec: { limit: 300 }, test: async t => {
      const table = () => t.eval(() => { const r = [...document.querySelectorAll('.res.pts tbody tr')], i = r.findIndex(e => e.classList.contains('me')), points = r.map(e => +e.lastChild.textContent); return { place: i + 1, points, mine: i < 0 ? 'no table' : points[i] }; }), money = () => t.eval(() => Game.save.money), P = await t.eval(() => FP.POINTS);
      const round = async (n, them) => { await go(t, 'To the grid', 60000); await lights(t); t.same(await t.eval(() => [Game.g.cfg.rnd + 1, Game.g.cfg.track]), [n, await t.eval(n => FP.eventOf('week').rounds[n - 1][0], n)], 'the round and its circuit'); await last(t, 60, them); await gas(t, them[0] < 60 ? 3500 : 2500); await results(t); return table(); };
      const start = await money(); await go(t, 'Career'); await go(t, 'Club Championship'); await go(t, 'Start the championship'); const a = await round(1, [160]); t.same([a.mine, a.place, a.points], [P[0], 1, P], 'your points, your place and everyone’s points after winning the first round'); t.same(await money(), start, 'the money after the first round');
      await t.load(true); await go(t, 'Career'); await go(t, 'Club Championship'); t.same((await table()).mine, P[0], 'your points after opening the game again'); await go(t, 'Next round'); const b = await round(2, [10]); t.same([b.mine, b.points[0]], [P[0] + P[1], P[0] + P[1]], 'your points and the most points after coming second'); t.same(await money(), start, 'the money after the second round');
      await go(t, 'Next round'); const c = await round(3, [160]); t.same([c.mine, c.place], [2 * P[0] + P[1], 1], 'your points and your place at the end'); const pay = (await res(t)).pay.map(p => +p[1].replace(/\D/g, '')), prize = await t.eval(() => FP.prizeFor(FP.eventOf('week'), 1, true)); t.check(pay[0] + pay[1] === prize, `the prize and the first win pay ${pay[0]} and ${pay[1]}, together it should be ${prize}`); t.same(await money(), start + pay.slice(0, -1).reduce((n, q) => n + q, 0), 'the money at the end');
      await t.load(true); t.same(await t.eval(() => [Game.save.run, Game.save.ev.week.p]), [null, 1], 'the championship under way and the place kept, after opening the game again'); await go(t, 'Career'); await go(t, 'Club Championship'); t.check(await t.eval(() => [...document.querySelectorAll('#menu button')].some(b => b.textContent === 'Start the championship')), 'it cannot be started again');
    } },
    'a car costs its price, is yours another day, and sells for less': async t => {
      const own = () => t.eval(() => [Game.save.money, Object.keys(Game.save.own), Game.save.car]), c = await t.eval(() => { const c = FP.CARS.filter(c => !Game.save.own[c.id] && !c.race).sort((a, b) => a.price - b.price)[2]; Game.save.money = c.price + 1234; Game.store(); return { id: c.id, name: FP.fullName(c), price: c.price, sell: FP.sellFor(c.id), dear: FP.fullName(FP.CARS.slice().sort((a, b) => b.price - a.price)[0]) }; });
      await t.load(true); await go(t, 'Dealership'); await go(t, c.dear); t.check(await t.eval(() => document.querySelector('#carsR .cta').disabled), 'the dearest car can be bought without the money'); await go(t, c.name); await go(t, 'Buy for'); await go(t, 'Not now'); t.same((await own())[0], c.price + 1234, 'the money after Not now'); await go(t, 'Buy for'); await go(t, 'Buy it'); await go(t, 'To the garage');
      await t.load(true); t.same(await own(), [1234, ['pim', c.id], c.id], 'the money, your cars and the one you drive after opening the game again'); t.same(await t.text('#homeCar h2'), c.name, 'the car on the menu'); await go(t, 'Garage'); await go(t, 'Sell this car'); await go(t, 'Sell it'); t.check(c.sell > 0 && c.sell < c.price, `a car of ${c.price} sells for ${c.sell}`); await t.load(true); t.same(await own(), [1234 + c.sell, ['pim'], 'pim'], 'the same after selling it');
    },
    'the last of five tests brings the licence: its car, and the events behind it': async t => {
      const open = async () => { await go(t, 'Career'); const l = await t.eval(() => { const b = [...document.querySelectorAll('.evr')]; return FP.EVENTS.map((e, i) => [e.lic, !b[i].disabled]); }), of = n => [...new Set(l.filter(e => e[0] === n).map(e => e[1]))]; await t.key('Escape'); return [of(0), of(1), of(2)].flat(); };
      await t.eval(() => { Game.save.lic = { c2: 1, c3: 1, c4: 1, c5: 1 }; Game.store(); }); await t.load(true); t.same(await open(), [true, false, false], 'events for everyone, for the first licence and for the second, with four of five tests passed'); t.same(await t.eval(() => Object.keys(Game.save.own)), ['pim'], 'your cars before the licence');
      await go(t, 'Licence tests'); await go(t, 'Stop in the box'); await go(t, 'Start', 60000); await lights(t); await t.eval(() => { const c = Game.g.me; c.place(Game.g.t, 60, 0, 6); c.fresh = 1; c.pv = null; }); await t.key('ArrowDown', 1500); await t.needs(() => document.querySelector('#res .gift'), 9000, 'the fifth test was passed and nothing is said about a licence');
      await t.load(true); t.same(await open(), [true, true, false], 'the same three with the licence, after opening the game again'); const gift = await t.eval(() => FP.LICS[0].gift); t.same(await t.eval(() => Object.keys(Game.save.own)), ['pim', gift], 'your cars with the licence');
    },
    'the Career page says what to do next, opens it, and marks the events your car fits': async t => {
      const page = async (what, set) => { await t.eval(f => { (0, eval)(f)(Game.save); Game.store(); }, String(set)); await t.load(true); await go(t, 'Career'); const p = await t.eval(() => { const n = document.querySelector('.next'); return n && { name: n.querySelector('h2').textContent, text: n.innerText, button: n.querySelector('.cta').textContent, maps: document.querySelectorAll('.evr svg').length, marks: [...document.querySelectorAll('.evr .fit')].map(x => x.textContent) }; }); if (p) t.check(!/undefined|NaN|\[object|\{/.test(p.text), `${what}: the panel reads "${p.text.replace(/\s+/g, ' ')}"`); return p; };
      const click = async () => { await t.eval(() => document.querySelector('.next .cta').click()); return t.eval(() => document.querySelector('#menu').innerText); };
      const fresh = await page('a new save', () => {}); t.same([fresh.name, fresh.button], ['Town Cup', 'Go to this event'], 'what comes next in a new save'); t.same(fresh.maps, await t.eval(() => FP.EVENTS.length), 'events with the shape of their circuit'); t.same(fresh.marks, Array(4).fill('Your car fits'), 'the marks on the four open events in the first car'); const ev = await click(); t.check(/^Town Cup/m.test(ev) && ev.includes('Enter'), 'the button for the Town Cup did not open the Town Cup');
      const won = await page('one event won', S => { S.ev.town = { p: 1 }; }); t.same(won.name, 'Front Runners', 'what comes next after winning the Town Cup');
      const mid = await page('a championship under way', S => { S.run = { ev: 'week', car: 'pim', r: 1, pts: [10, 8, 6, 5, 4, 3, 2, 1], seed: 1 }; }); t.same([mid.name, mid.button], ['Club Championship', 'Go to the next round'], 'what comes next in the middle of a championship'); t.check(mid.text.includes('Round 2 of 3 next'), `the round is missing: "${mid.text}"`);
      const all = await page('the four open events won', S => { S.run = null; ['town', 'front', 'open', 'week'].forEach(e => { S.ev[e] = { p: 1 }; }); }); t.same([all.name, all.button], ['Club licence', 'Take the tests'], 'what comes next with every open event won'); t.check((await click()).includes('Stop in the box'), 'the button for the tests did not open the tests');
      const both = await page('a tuned first car and every licence', S => { S.run = null; FP.TESTS.forEach(x => { S.lic[x.id] = 1; }); const p = S.own.pim, t = FP.cleanTune(); ['bal', 'gear', 'wing', 'bias'].forEach(k => delete t[k]); Object.keys(t).forEach(k => { t[k] = 99; }); p.tune = p.had = FP.cleanTune(t); }); t.same(both.marks, await t.eval(() => FP.EVENTS.map(e => !FP.mayEnter(e, 'pim') ? 'You need a car for this' : FP.rating('pim', Game.save.own.pim.tune) > e.cap ? 'Your car is too quick' : 'Your car fits')), 'the marks on all the events in one tuned car'); t.same(new Set(both.marks).size, 3, 'different marks on the page (all three should be there)');
    },
    'a time trial pays for each medal once, and your best lap comes back as a ghost': async t => {
      await quick(t, 'Time trial'); await lights(t); const money = () => t.eval(() => Game.save.money), start = await money(), [bronze, silver, gold] = await t.eval(() => { const G = Game.g, c = G.me; return FP.medalTimes(c.id, c.s.t, G.cfg.track, G.r.grip); }), pay = await t.eval(() => FP.MEDPAY); t.check(!await t.eval(() => Game.g.ghost), 'there is a ghost before the first lap');
      await lapOf(t, bronze + 5); t.same(await money(), start, 'the money after a lap slower than bronze'); await lapOf(t, (bronze + silver) / 2 - 2); t.same(await money(), start + pay[1], 'the money after a bronze lap'); await lapOf(t, gold - 5); t.same(await money(), start + pay[3], 'the money after a gold lap'); const [best] = await lapOf(t, gold - 9); t.same(await money(), start + pay[3], 'the money after a second gold lap'); t.check(best < gold - 5, `the best lap is ${best}, gold is ${gold}`);
      await t.load(true); await quick(t, 'Time trial'); await lights(t); t.same(await t.eval(() => Game.g.ghost && Game.g.ghost.t), best, 'the lap of the ghost after opening the game again'); await t.eval(() => { const G = Game.g, c = G.me; c.place(G.t, -20, 0, 30); c.fresh = 1; c.pv = null; }); await gas(t, 1500); t.same(await t.eval(() => [Game.g.me.lap, Game.g.ghost.view.g.visible]), [1, true], 'the lap you are on, and the ghost on the road');
    },
  },
  online: {
    join: async (t, room) => { await go(t, 'Race online'); await t.page.fill('#nName', t.uid.slice(0, 8)); await t.page.fill('#nCode', room); await go(t, 'Open the room'); await t.needs(() => document.querySelector('#room') && Net.refs, 12000, 'could not get into the room'); },
    players: () => (Net.refs ? Net.people().length : 0),
    then: async (a, b, both) => {
      await go(a, 'Start the race'); const on = () => !!Game.g && !!Game.g.cfg.net && Game.g.on && Game.g.r.go; a.need(await both(40000, async () => await a.eval(on) && await b.eval(on)), 'the host started the race and it never begins'); const d0 = await a.eval(() => Game.g.me.dist); await a.page.keyboard.down('ArrowUp'); await both(3000); const p = await a.eval(() => { const c = Game.g.me; return [c.x, c.z, c.dist]; }), q = await b.eval(() => { const G = Game.g, i = G.cfg.grid.findIndex(g => g.s == null && g.u !== Net.uid), c = G.r.cars[i]; return [c.x, c.z, G.cfg.grid[i].n, G.r.cars.length]; }); await a.page.keyboard.up('ArrowUp');
      a.same(q.slice(2), ['tester01', 8], 'your name and the number of cars in the other window'); const d = Math.hypot(p[0] - q[0], p[1] - q[1]); a.check(d < 6, `the other window sees your car ${d.toFixed(1)} m from where it is`); a.check(p[2] - d0 > 5, `three seconds of gas moved the car ${(p[2] - d0).toFixed(1)} m`);
    },
  },
  breaks: [
    { name: 'the chase camera sits low again', file: 'js/view.js', find: '(kind ? 2.20 : 1.58) + view.hi', put: '(kind ? 2.20 : 1.30) + view.hi', test: 'the chase camera sees the road close in front of every car' },
    { name: 'a pass is called at once', file: 'js/game.js', find: 'const PLACE = 0.8;', put: 'const PLACE = 0;', test: 'you are told who you pass and who passes you' },
    { name: 'the wrong name is called', file: 'js/game.js', find: '.find((q) => G.ord.indexOf(q) > was)', put: '.find((q) => q === c) || c', test: 'you are told who you pass and who passes you' },
    { name: 'nothing is said about places', file: 'js/game.js', find: 'if (race) { places(0.066);', put: 'if (race) {', test: 'you are told who you pass and who passes you' },
    { name: 'the first win pays no extra', file: 'js/career.js', find: '(first && place === 1 ? 1.5 : 1)', put: '1', test: 'winning the Town Cup pays the prize, half as much again the first time' },
    { name: 'events are not kept', file: 'js/career-ui.js', find: 'save.ev[id] = {', put: 'const lost = {', test: 'winning the Town Cup pays the prize, half as much again the first time' },
    { name: 'every race is a win', file: 'js/menus.js', find: 'if (p === 1) save.st.wins++;', put: 'save.st.wins++;', test: 'second over the line is no win' },
    { name: 'laps off the road count', file: 'js/core.js', find: 'if (c.off >= 4 && c.lap > 0) c.ok = false;', put: '', test: 'a time trial lap counts only if you stay on the road' },
    { name: 'any lap is the best', file: 'js/game.js', find: 'rec = !b || e.t < b.t,', put: 'rec = true,', test: 'a time trial lap counts only if you stay on the road' },
    { name: 'the box has no end', file: 'js/career.js', find: "if (c.dist > d.s1 + d.len) return end(false, 'over');", put: '', test: 'a licence test: stop in the box for a medal, past it is a fail' },
    { name: 'parts are free', file: 'js/career-ui.js', find: 'save.money -= p; o.had[k]', put: 'o.had[k]', test: 'a part costs money, makes the car faster and stays on it' },
    { name: 'only the last round counts', file: 'js/career-ui.js', find: 'R.pts[k] += FP.POINTS[i];', put: 'R.pts[k] = FP.POINTS[i];', test: 'a championship adds up its rounds, waits for you another day, and pays when it is over' },
    { name: 'a championship half way is forgotten', file: 'js/game.js', find: 'o.run = E && E.rounds.length > 1', put: 'o.run = E && E.rounds.length > 99', test: 'a championship adds up its rounds, waits for you another day, and pays when it is over' },
    { name: 'cars are free', file: 'js/menus.js', find: 'save.money -= c.price;', put: '', test: 'a car costs its price, is yours another day, and sells for less' },
    { name: 'a car you sold stays', file: 'js/career-ui.js', find: 'delete save.own[sel];', put: '', test: 'a car costs its price, is yours another day, and sells for less' },
    { name: 'one test is enough for a licence', file: 'js/career.js', find: 'TESTS.filter((t) => t.lic === L.id).every(', put: 'TESTS.filter((t) => t.lic === L.id).some(', test: 'the last of five tests brings the licence: its car, and the events behind it' },
    { name: 'the licence brings no car', file: 'js/career-ui.js', find: 'if (!own(l.gift)) { save.own[l.gift] =', put: 'if (!own(l.gift)) { save.lost =', test: 'the last of five tests brings the licence: its car, and the events behind it' },
    { name: 'a better medal pays in full again', file: 'js/game.js', find: 'const pay = FP.MEDPAY[m] - FP.MEDPAY[was];', put: 'const pay = FP.MEDPAY[m];', test: 'a time trial pays for each medal once, and your best lap comes back as a ghost' },
    { name: 'the ghost is not kept', file: 'js/game.js', find: 'localStorage.setItem(GK, JSON.stringify(ghosts));', put: '', test: 'a time trial pays for each medal once, and your best lap comes back as a ghost' },
    { name: 'the pause does not stop the race', file: 'js/game.js', find: 'if (!G.cfg.net) G.paused = true;', put: '' },
    { name: 'other people’s cars stand still', file: 'js/online.js', find: 'c.x = o.x; c.z = o.z;', put: '', test: 'online' },
    { name: 'the panel forgets the championship you are in', file: 'js/career.js', find: "if (R) return { kind: 'run'", put: "if (0) return { kind: 'run'", test: 'the Career page says what to do next, opens it, and marks the events your car fits' },
    { name: 'an event you won comes up again', file: 'js/career.js', find: 'e.lic <= L && !(save.ev[e.id] && save.ev[e.id].p === 1)', put: 'e.lic <= L', test: 'the Career page says what to do next, opens it, and marks the events your car fits' },
    { name: 'every car fits every event', file: 'js/career.js', find: 'Object.keys(save.own).filter((id) => !fits(e, id, save.own[id].tune))', put: 'Object.keys(save.own)', test: 'the Career page says what to do next, opens it, and marks the events your car fits' },
  ],
};
