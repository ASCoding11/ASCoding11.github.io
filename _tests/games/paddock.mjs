// Full Paddock
// press the button whose words start with `label`
const go = async (t, label, ms = 6000) => { await t.needs(l => { const b = [...document.querySelectorAll('#menu button')].filter(b => !b.disabled && b.textContent.trim().startsWith(l) && b.getBoundingClientRect().height > 1).pop(); document.querySelectorAll('[data-t]').forEach(x => x.removeAttribute('data-t')); if (b) b.setAttribute('data-t', '1'); return !!b; }, ms, `no button “${label}”`, label); await t.press('[data-t]'); };
const green = () => !!Game.g && Game.g.on && !Game.g.paused && !Game.g.over && Game.g.r.go;
const lights = async t => { await t.needs(green, 9000, 'the lights never went out'); };
const quick = async (t, mode = 'Quick race') => { await go(t, mode); if (mode === 'Quick race') { await go(t, '1'); } await go(t, mode === 'Quick race' ? 'Race' : 'Drive'); await go(t, mode === 'Quick race' ? 'To the grid' : 'Start', 60000); };
const gas = (t, ms) => (t.touch ? t.mid('#tGas').then(async g => { await t.finger('touchStart', [g]); await t.run(ms); await t.finger('touchEnd'); }) : t.key('ArrowUp', ms));
// the last metres of the last lap: you `left` m from the line, the rivals at the places in `them` (m from the line; the rest far behind)
const last = (t, left, them = []) => t.eval(([left, them]) => { const G = Game.g, L = G.t.L, end = G.r.laps * L; let n = 0; G.r.time = Math.max(G.r.time, 200); for (const c of G.r.cars) { const d = c === G.me ? left : them[n++] ?? 400 + n * 60, idx = Object.getPrototypeOf(c).place; idx.call(c, G.t, end - d, c === G.me ? 2 : -2, 40); c.fresh = 1; c.pv = null; c.lap = G.r.laps; c.lapT = G.r.time - 60; c.ok = true; } }, [left, them]);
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
    'second over the line is no win': async t => { await quick(t); await lights(t); await last(t, 90, [20]); await gas(t, 3500); await results(t); const r = await res(t); t.same([r.head, r.me], ['2nd of 2', '2'], 'the results'); t.same(r.pay[0], ['2nd place', '+Cr 450'], 'the pay for three laps against one'); t.same(await t.eval(() => [Game.save.st.races, Game.save.st.wins]), [1, 0], 'races and wins'); },
    'a time trial lap counts only if you stay on the road': async t => {
      await quick(t, 'Time trial'); await lights(t); const lap = async (ago, off) => { await t.eval(([ago, off]) => { const G = Game.g, c = G.me, L = G.t.L; G.r.time = Math.max(G.r.time, 100); Object.getPrototypeOf(c).place.call(c, G.t, 3 * L - 60, off ? G.t.hw[G.t.n - 5] + 6 : 0, 30); c.fresh = 1; c.pv = null; c.lap = 3; c.lapT = G.r.time - ago; c.ok = true; }, [ago, off]); await gas(t, 2600); return t.eval(() => Object.values(Game.save.best).map(b => b.t)); };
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
    { name: 'the first win pays no extra', file: 'js/career.js', find: '(first && place === 1 ? 1.5 : 1)', put: '1', test: 'winning the Town Cup pays the prize, half as much again the first time' },
    { name: 'events are not kept', file: 'js/career-ui.js', find: 'save.ev[id] = {', put: 'const lost = {', test: 'winning the Town Cup pays the prize, half as much again the first time' },
    { name: 'every race is a win', file: 'js/menus.js', find: 'if (p === 1) save.st.wins++;', put: 'save.st.wins++;', test: 'second over the line is no win' },
    { name: 'laps off the road count', file: 'js/core.js', find: 'if (c.off >= 4 && c.lap > 0) c.ok = false;', put: '', test: 'a time trial lap counts only if you stay on the road' },
    { name: 'any lap is the best', file: 'js/game.js', find: 'rec = !b || e.t < b.t,', put: 'rec = true,', test: 'a time trial lap counts only if you stay on the road' },
    { name: 'the box has no end', file: 'js/career.js', find: "if (c.dist > d.s1 + d.len) return end(false, 'over');", put: '', test: 'a licence test: stop in the box for a medal, past it is a fail' },
    { name: 'parts are free', file: 'js/career-ui.js', find: 'save.money -= p; o.had[k]', put: 'o.had[k]', test: 'a part costs money, makes the car faster and stays on it' },
    { name: 'the pause does not stop the race', file: 'js/game.js', find: 'if (!G.cfg.net) G.paused = true;', put: '' },
    { name: 'other people’s cars stand still', file: 'js/online.js', find: 'c.x = o.x; c.z = o.z;', put: '', test: 'online' },
  ],
};
