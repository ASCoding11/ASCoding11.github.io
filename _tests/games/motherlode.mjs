// Idle Mine Tycoon (preview: only with the admin page's flag)
// tap something in the drawn mine: a miner, the lift, the minecart, or a level or manager button
const PLACE = { miner: [360, 110], lift: [70, -190], cart: [330, -120], level: [362, 48], boss: [162, 52], liftLevel: [70, -304], liftBoss: [168, -306], cartBoss: [440, -232], build: null };
const tap = async (t, what) => { const [x, y] = await t.eval(([x, y]) => { const p = Motherlode.toScreen(x, y); return [p.x, p.y]; }, PLACE[what]); await t.tapAt(x, y); };
const S = (t, f) => t.eval(f), cash = t => t.eval(() => +Motherlode.core.S.cash.toFixed(4)), give = (t, n) => t.eval(n => { Motherlode.core.S.cash = n; }, n);
const menu = async (t, what) => { await t.press('#menuBtn'); await t.press(`[data-mi=${what}]`); };
// dig, lift, sell: by hand, as on the first day
const trip = async t => { for (let i = 0; i < 6; i++) { await tap(t, 'miner'); await t.run(250); } await t.run(2500); await tap(t, 'lift'); await t.run(6500); await tap(t, 'cart'); await t.run(7000); };
const crew = async t => { await give(t, 310); await tap(t, 'boss'); await t.press('#phire'); await tap(t, 'liftBoss'); await t.press('#phire'); await tap(t, 'cartBoss'); await t.press('#phire'); await t.press('#pclose'); };
const startOver = async t => { await menu(t, 'set'); await t.press('#sReset'); await t.run(700); await t.press('#rYes'); };

export default {
  flags: { 'tycoons:preview': '1' },
  ready: () => window.Motherlode && document.querySelector('#loading').hidden,
  playing: () => document.querySelector('#modal').hidden, now: () => { const c = Motherlode.core.S, m = c.mines[0]; return [c.cash, c.stats.taps, m.shafts[0].bin, m.lift.y].map(v => +(+v || 0).toFixed(3)); },
  // it is an idle game: the mine never stops, so there is no pause
  play: async t => { await trip(t); }, more: async t => { await tap(t, 'miner'); await t.run(1500); },
  restart: startOver, fresh: () => { const c = Motherlode.core.S; return c.cash === 0 && c.totalEarn === 0 && c.mines[0].shafts[0].L === 1; },
  toSave: async t => { await trip(t); await t.eval(() => { Motherlode.core.S.cash += 1000; }); await tap(t, 'level'); await t.fits('the level panel'); await t.press('#buy'); await t.press('#pclose'); },
  saves: ['motherlode:v2'], saved: () => { const c = Motherlode.core.S; return [c.mines[0].shafts[0].L, c.stats.taps, Math.round(c.cash)]; },

  rules: {
    'ore pays only once it has been dug, lifted and sold': async t => {
      const ore = () => t.eval(() => { const m = Motherlode.core.S.mines[0]; return +m.shafts[0].bin.toFixed(4); }); for (let i = 0; i < 6; i++) { await tap(t, 'miner'); await t.run(250); } await t.run(3000); const dug = await ore(), c0 = await cash(t); t.check(dug > 1, `the crate holds ${dug} after digging`);
      await t.run(4000); t.same([await ore(), await cash(t)], [dug, c0], 'the crate and the cash while nobody sends the lift'); await tap(t, 'lift'); await t.run(7000); t.same(await ore(), +Math.max(0, dug - 5).toFixed(4), 'ore left in the crate (a first lift takes 5)'); t.same(await cash(t), c0, 'the cash before the minecart has run'); await tap(t, 'cart'); await t.run(7000);
      const c1 = await cash(t); t.same(+(c1 - c0).toFixed(3), 9, 'what the first minecart brought in: 4 for a full load of ore, and 5 for reaching “Sell your first ore”'); t.same(await t.text('#cash'), '$' + (Math.floor(c1 * 100) / 100).toFixed(2).replace(/\.00$/, ''), 'the cash on screen');
    },
    'a level costs its price and digs more': { sizes: ['computer', 'phone'], test: async t => {
      await give(t, 100); await tap(t, 'level'); await t.fits('the level panel'); t.same(await t.text('#plv'), 'Level 1', 'the panel'); await t.press('#buy'); t.same([await cash(t), await t.text('#plv'), await S(t, () => +Motherlode.core.rate(0, 0).toFixed(2))], [96, 'Level 2', 1.6], 'cash, level and output after one level for $4');
      await t.press('#pmodes [data-m="10"]'); const cost = +(4 * (1.15 ** 11 - 1.15) / 0.15).toFixed(4); await t.press('#buy'); t.same([await cash(t), await t.text('#plv')], [+(96 - cost).toFixed(4), 'Level 12'], 'cash and level after ten more'); t.same(await S(t, () => +Motherlode.core.rate(0, 0).toFixed(2)), 19.2, 'output at level 12 (doubled at level 10)');
      const c = await cash(t); await t.press('#pmodes [data-m="50"]'); await t.press('#buy'); t.same([await cash(t), await t.text('#plv')], [c, 'Level 12'], 'after pressing for levels there is no money for');
    } },
    'managers run the mine, and it earns half while the game is closed': async t => {
      await crew(t); t.same([await cash(t), await S(t, () => { const m = Motherlode.core.S.mines[0]; return [m.shafts[0].mgr, m.lift.boss, m.yard.boss]; })], [0, [true, true, true]], 'cash and managers after hiring all three for $60, $100 and $150'); await t.run(20000); t.check(await cash(t) > 1, 'nothing was sold in 20 seconds with managers');
      const rate = await S(t, () => Motherlode.core.idleRate()); await t.eval(() => { Motherlode.core.S.cash = 0; Motherlode.save(); Tycoon.stale = true; const k = 'motherlode:v2', s = JSON.parse(localStorage[k]); s.lastSeen = Date.now() - performance.now() - 7200e3; localStorage[k] = JSON.stringify(s); }); await t.load(true); await t.run(1200); t.same(await t.text('#mtitle'), 'Welcome back', 'the card after two hours away'); const got = await cash(t);
      t.check(rate > 0.3 && Math.abs(got / (rate * 7200 * 0.5) - 1) < 0.001, `two hours at ${rate} a second paid ${got}`); await t.press('#wGo'); await t.run(1500); t.check(await t.eval(() => document.querySelector('#modal').hidden), 'the card did not close'); await t.load(true); t.check(await t.eval(() => document.querySelector('#modal').hidden), 'the same two hours were paid twice'); t.check(await cash(t) >= got, 'what the time away paid is gone');
    },
    'cashing in starts the mine over and keeps the Stars': async t => {
      await t.eval(() => { const c = Motherlode.core.S; c.cash = 1e10; Motherlode.core.build(0); c.mines[0].shafts[0].L = 40; c.starEarn = c.runEarn = c.totalEarn = 1e10; }); await t.run(600); await t.press('#starBtn'); t.check((await t.text('#starGo')).includes('+11'), 'the button should offer 11 Stars, and says “' + await t.text('#starGo') + '”'); await t.press('#starGo'); await t.fits('the question before cashing in'); await t.press('#starNo'); t.same(await S(t, () => Motherlode.core.S.stars), 0, 'Stars after Not yet');
      await t.press('#starGo'); await t.run(700); await t.press('#starYes'); const now = () => S(t, () => { const c = Motherlode.core.S; return [c.stars, c.mines[0].shafts.length, c.mines[0].shafts[0].L, c.cash < 1e6, +Motherlode.core.starMult().toFixed(2)]; }); t.same(await now(), [11, 1, 1, true, 2.1], 'Stars, shafts, level, cash gone, income times'); await t.run(300); await t.load(true); t.same(await now(), [11, 1, 1, true, 2.1], 'after opening the game again');
    },
    'the game from before starting over can be brought back': async t => {
      await t.eval(() => { const c = Motherlode.core.S; c.cash = 5000; c.totalEarn = 7000; c.mines[0].shafts[0].L = 9; Motherlode.save(); }); await startOver(t); t.same(await S(t, () => [Motherlode.core.S.cash, Motherlode.core.S.mines[0].shafts[0].L]), [0, 1], 'cash and level after starting over'); await t.load(true); await menu(t, 'set'); await t.press('[data-old]'); await t.run(300); t.same(await S(t, () => [Motherlode.core.S.cash >= 5000, Motherlode.core.S.mines[0].shafts[0].L]), [true, 9], 'cash and level after bringing the old game back');
    },
  },
  breaks: [
    { name: 'the minecart sells nothing', file: 'js/core.js', find: 'core.tapYard = function (m) { return tapMover(m, \'yard\'); };', put: 'core.tapYard = function (m) { return false; };', test: 'ore pays only once it has been dug, lifted and sold' },
    { name: 'levels are free', file: 'js/core.js', find: 'S.cash -= inf.cost; if (S.cash < 0) S.cash = 0;', put: '', test: 'a level costs its price and digs more' },
    { name: 'time away pays nothing', file: 'js/core.js', find: "cash = earn(cash, -1, 'away');", put: 'cash = 0;', test: 'managers run the mine, and it earns half while the game is closed' },
    { name: 'cashing in keeps no Stars', file: 'js/core.js', find: 'S.stars += gain; S.cash', put: 'S.cash', test: 'cashing in starts the mine over and keeps the Stars' },
    { name: 'the old game is not kept', file: 'js/game.js', find: 'function shelve() { save(); store.shelve(S().totalEarn); }', put: 'function shelve() { }', test: 'the game from before starting over can be brought back' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'try { core.touch(Date.now()); store.save(core.save()); } catch (e) { store.ok = false; }', put: '' },
    { name: 'the menu button is off the screen', find: '<div id="topR">', put: '<div id="topR" style="position:relative;right:-60px">', size: 'phone' },
  ],
};
