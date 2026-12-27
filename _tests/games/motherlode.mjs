// Idle Mine Tycoon (preview: only with the admin page's flag)
// tap something in the drawn mine: a miner, the lift, the minecart, or a level or manager button
const PLACE = { miner: [360, 110], lift: [70, -190], cart: [330, -120], level: [362, 48], boss: [162, 52], liftLevel: [70, -304], liftBoss: [168, -306], cartBoss: [440, -232], build: null };
const tap = async (t, what) => { const [x, y] = await t.eval(([x, y]) => { const p = Motherlode.toScreen(x, y); return [p.x, p.y]; }, PLACE[what]); await t.tapAt(x, y); };
const S = (t, f) => t.eval(f), cash = t => t.eval(() => +Motherlode.core.S.cash.toFixed(4)), give = (t, n) => t.eval(n => { Motherlode.core.S.cash = n; }, n);
const menu = async (t, what) => { await t.press('#menuBtn'); await t.press(`[data-mi=${what}]`); };
// dig, lift, sell: by hand, as on the first day
const trip = async t => { for (let i = 0; i < 6; i++) { await tap(t, 'miner'); await t.run(250); } await t.run(2500); await tap(t, 'lift'); await t.run(6500); await tap(t, 'cart'); await t.run(7000); };
const crew = async t => { await give(t, 310); await tap(t, 'boss'); await t.press('#phire'); await tap(t, 'liftBoss'); await t.press('#phire'); await tap(t, 'cartBoss'); await t.press('#phire'); await t.press('#pclose'); };
// the game was closed for so many hours, with nothing in the bank: what is in it when it is opened again
const away = async (t, h) => { await t.eval(h => { Motherlode.core.S.cash = 0; Motherlode.save(); Tycoon.stale = true; const k = 'motherlode:v2', s = JSON.parse(localStorage[k]); s.lastSeen = Date.now() - performance.now() - h * 3600e3; localStorage[k] = JSON.stringify(s); }, h); await t.load(true); await t.run(1200); const got = await cash(t); await t.press('#wGo'); await t.run(1500); return got; };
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
    'a new shaft and a new mine cost their price, and both are there when the game is opened again': async t => {
      const mines = () => S(t, () => { const c = Motherlode.core.S; return [c.cur, c.mines.filter(m => m.open).map(m => m.shafts.length)]; }), build = async () => { await t.eval(() => { Motherlode.scrollTo(-100); }); await t.run(100); const [x, y] = await t.eval(() => { const p = Motherlode.toScreen(320, Motherlode.core.S.mines[0].shafts.length * Motherlode.world.ROW + 80); return [p.x, p.y]; }); await t.tapAt(x, y); await t.run(100); };
      const c1 = await S(t, () => Motherlode.core.buildCost(0)); await give(t, c1 * 0.9); await build(); t.same([await mines(), await cash(t)], [[0, [1]], +(c1 * 0.9).toFixed(4)], 'mine, shafts and cash after tapping the sign with too little'); await give(t, c1 * 100); await build(); t.same(await mines(), [0, [2]], 'mine and shafts after tapping it with enough'); const left = await cash(t); t.check(left < c1 * 99.9, `a shaft for ${c1} left ${left} of ${c1 * 100}`);
      const c2 = await S(t, () => Motherlode.core.mineCost(1)); await give(t, c2 * 1.5); await menu(t, 'mines'); await t.press('#mbody [data-open="1"]'); await t.run(300); t.same([await mines(), await S(t, () => Motherlode.core.S.mines[1].shafts[0].mgr)], [[1, [2, 1]], true], 'the mine on view, the shafts of each, and whether the new one has its first manager'); t.check(await cash(t) < c2 * 0.7, `a mine for ${c2} left ${await cash(t)} of ${c2 * 1.5}`); await t.load(true); t.same(await mines(), [1, [2, 1]], 'the same once the game is opened again');
    },
    'time away counts for three hours at most, and the Night Shift adds one': async t => {
      await crew(t); const paid = async h => { const r = await S(t, () => Motherlode.core.idleRate()); return +((await away(t, h)) / r / 0.5 / 3600).toFixed(2); }; t.same(await paid(10), 3, 'hours paid after ten away'); await t.eval(() => { Motherlode.core.S.stars = Motherlode.core.powerCost('night'); }); await t.press('#starBtn'); await t.press('[data-pow="night"]'); await t.press('#mclose'); t.same(await S(t, () => [Motherlode.core.starsLeft(), Motherlode.core.powerCost('night') > Motherlode.core.S.stars]), [0, true], 'Stars left to spend, and whether the next step costs more'); t.same(await paid(10), 4, 'hours paid after ten away, with the Night Shift');
    },
    'in the dig, driving into the last piece brings up the bone, and every sale pays more for good': async t => {
      await t.eval(() => { const c = Motherlode.core; c.S.troph.m3 = 1; c.dig.tick(2); }); const [x, y] = await t.eval(() => { const d = Motherlode.core.dig, b = d.site().bits, k = b.reduce((m, p, i) => p[1] < b[m][1] ? i : m, 0); Motherlode.core.S.dig.b = 127 & ~(1 << k); return b[k]; }); const is = () => S(t, () => { const d = Motherlode.core.dig; return [d.dug(), +d.mult().toFixed(4)]; });
      t.same(await is(), [0, 1], 'bones up, and income times, before it'); await t.eval(() => { Motherlode.openDig(); }); await t.run(300); const at = await t.eval(([x, y]) => { const R = Motherlode.dig.rect(); return [R.rock.x + (x + 0.5) * R.s, R.rock.y + (y + 0.5) * R.s]; }, [x, y]); await t.tapAt(...at); await t.needs(() => Motherlode.core.dig.dug() > 0, 15000, 'the digger never brought it up'); const now = await is(); t.check(now[0] === 1 && now[1] > 1, `one bone up, and income times ${now[1]}`); await t.run(5000);
      const sale = () => S(t, () => +Motherlode.core.saleMult().toFixed(6)), had = await sale(); await t.press('#digX'); await t.load(true); t.same([await is(), await sale()], [now, had], 'bones, what they add, and what a sale pays times, once the game is opened again');
      t.same(+(had / await t.eval(() => { Motherlode.core.S.dig.n = 0; return Motherlode.core.saleMult(); })).toFixed(4), now[1], 'a sale with the bone against one without');
    },
    'a miner who sits down digs nothing until you wake him': async t => {
      await crew(t); const at = () => S(t, () => { const c = Motherlode.core.S; return [c.mines[0].shafts[0].slk > 0, +c.stats.mined.toFixed(3), c.stats.wakes]; }); await t.run(5000); const work = (await at())[1]; t.check(work > 0, 'he dug nothing in five seconds before he sat down'); await t.eval(() => { Motherlode.core.forceSlack(0, 'shaft', 0); }); await t.run(300); const sat = await at(); t.same([sat[0], sat[2]], [true, 0], 'whether he sits, and how often you woke somebody'); await t.run(7000); t.same(await at(), sat, 'the same and the ore dug, seven seconds later');
      await tap(t, 'miner'); await t.run(100); const up = await at(); t.same([up[0], up[2]], [false, 1], 'whether he sits, and how often you woke somebody, after tapping him'); await t.run(5000); t.check((await at())[1] > sat[1], 'awake, and he still digs nothing');
    },
    'WASD work by place on other keyboards, with Caps Lock and with Option': { sizes: ['computer'], test: async t => {
      const send = (type, key, code) => t.eval(a => { document.body.dispatchEvent(new KeyboardEvent(a[0], { key: a[1], code: a[2], bubbles: true, cancelable: true })); }, [type, key, code]);
      const top = () => t.eval(() => Math.round(Motherlode.toScreen(0, 0).y)), tap = async (key, code) => { const a = await top(); await send('keydown', key, code); await send('keyup', key, code); await t.run(300); return Math.sign(a - await top()); };
      // a mine deep enough to scroll, seen from its middle
      await t.eval(() => { const c = Motherlode.core; c.S.cash = 1e12; for (let i = 0; i < 6; i++) c.build(0); }); await t.run(1500); await t.eval(() => Motherlode.scrollTo(300)); await t.run(200);
      for (const [key, code, way, name] of [['s', 'KeyS', 1, 'S'], ['w', 'KeyW', -1, 'W'], ['S', 'KeyS', 1, 'S with Caps Lock'], ['W', 'KeyW', -1, 'W with Caps Lock'], ['ы', 'KeyS', 1, 'Russian S place'], ['z', 'KeyW', -1, 'French W place']]) t.same(await tap(key, code), way, name + ' scrolls the mine');
      await t.eval(() => { const c = Motherlode.core; c.S.troph.m3 = 1; c.dig.tick(2); Motherlode.openDig(); }); await t.run(400); const where = () => t.eval(() => { const d = Motherlode.core.dig.digger(); return [d.x, d.y].join(); });
      const was = await where(); await send('keydown', 'ы', 'KeyS'); await t.run(6000); t.check(await where() !== was, 'the S place does not dig'); await send('keyup', 'ы', 'KeyS'); await t.run(4000); const now = await where(); await t.run(5000); t.same(await where(), now, 'and stops when let go');
    } },
    'a Cmd shortcut does nothing in the game, and no key sticks after it': { sizes: ['computer'], test: async t => {
      const send = (type, key, code, metaKey) => t.eval(a => { const e = new KeyboardEvent(a[0], { key: a[1], code: a[2], metaKey: !!a[3], bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }, [type, key, code, metaKey]);
      // a Mac: Cmd goes down, a letter goes down, Cmd comes up, and nothing says that the letter was let go
      const cmd = async (key, code) => { await send('keydown', 'Meta', 'MetaLeft', true); const took = await send('keydown', key, code, true); await send('keyup', 'Meta', 'MetaLeft'); return took; };
      const box = () => t.eval(() => document.querySelector('#modal').hidden), quiet = () => t.eval(() => Motherlode.core.S.mute || document.querySelector('#toasts').textContent.includes('Sound is off'));
      await cmd('c', 'KeyC'); await t.run(300); t.same(await box(), true, 'Cmd+C opened nothing'); await cmd('m', 'KeyM'); await t.run(300); t.same(!!(await quiet()), false, 'Cmd+M turned the sound off');
      t.same(await cmd('s', 'KeyS'), false, 'Cmd+S was taken from the browser'); await send('keydown', 'c', 'KeyC'); await send('keyup', 'c', 'KeyC'); await t.run(300); t.same(await box(), false, 'C on its own still opens the crew');
      // the dig walks on for as long as a key is held
      await send('keydown', 'Escape', 'Escape'); await t.eval(() => { const c = Motherlode.core; c.S.troph.m3 = 1; c.dig.tick(2); Motherlode.openDig(); }); await t.run(400); const where = () => t.eval(() => { const m = Motherlode.core.dig.digger(); return [m.x, m.y].join(); });
      await send('keydown', 's', 'KeyS'); await t.run(200); await send('keydown', 'Meta', 'MetaLeft', true); await send('keyup', 'Meta', 'MetaLeft'); await t.run(4000); const was = await where(); await t.run(6000); t.same(await where(), was, 'the digger digs on alone after S and Cmd');
      await send('keydown', 's', 'KeyS'); await t.run(6000); t.check(await where() !== was, 'S no longer digs'); await send('keyup', 's', 'KeyS');
    } },
    'a trackpad pinch or sideways swipe over the page stays in the game': { sizes: ['computer'], test: async t => {
      await t.press('#menuBtn'); await t.run(300);
      t.same(await t.eval(() => {
        const send = (el, o) => !el.dispatchEvent(new WheelEvent('wheel', Object.assign({ bubbles: true, cancelable: true }, o)));
        const row = document.createElement('div'); row.style.cssText = 'position:fixed;left:0;top:0;width:100px;overflow-x:auto;z-index:9'; row.innerHTML = '<div style="width:400px;height:20px"></div>'; document.body.appendChild(row);
        const r = [send(document.body, { deltaY: -4, ctrlKey: true }), send(document.body, { deltaX: 60, deltaY: 3 }), send(document.body, { deltaY: 60 }), send(row, { deltaX: 60 }), send(row, { deltaX: -60 })];
        row.remove(); return r.join();
      }), 'true,true,false,false,true', 'stopped: pinch, sideways, up and down, a row with room, the same row at its end');
    } },
    'past the end of the goals the box says when cashing in is worth it, also with the dig never opened': { sizes: ['computer'], test: async t => {
      await t.eval(() => { const c = Motherlode.core; c.S.goal = MLData.GOALS.length + 14; c.S.troph.m3 = 1; c.dig.tick(2); });
      await t.needs(() => /^The dig/.test(document.querySelector('#gTwo span').textContent) && !Motherlode.core.starReady(), 5000, 'the dig has the second line while cashing in is not worth it');
      await t.eval(() => { const c = Motherlode.core; c.S.starEarn = 1e30; c.S.runEarn = Math.max(c.S.runEarn, 1e30); });
      await t.needs(() => Motherlode.core.starReady() && /^Cash in for Stars/.test(document.querySelector('#gTwo span').textContent), 5000, 'then "Cash in for Stars" takes it');
    } },
    'the words on the lift and minecart buttons stay inside them in a short window': { sizes: ['computer'], test: async t => {
      await give(t, 1e6); const seen = await t.eval(() => { const A = window.MLArt, p = A.plainText, x = A.text, l = A.L, r = window.__btn = { words: {}, arrows: [] }, W = Motherlode.world, long = { LIFT: 'ASCENSOR', MINECART: 'VAGONETA' };
        A.L = function (s) { return r.es && long[s] ? long[s] : l.apply(this, arguments); };
        A.plainText = function (c, s, X, Y, z) { if (/^(LIFT|MINECART|ASCENSOR|VAGONETA)$/.test(s)) { c.save(); c.font = '700 ' + z + 'px Fredoka,ui-rounded,system-ui,sans-serif'; r.words[s] = { x: X, y: Y, w: c.measureText(s).width, z }; c.restore(); } return p.apply(this, arguments); };
        A.text = function (c, s, X, Y) { if (s === '\u2B06') r.arrows.push([X, Y]); return x.apply(this, arguments); };
        r.bad = () => Object.keys(r.words).filter(s => { const o = r.words[s], b = /LIFT|ASC/.test(s) ? W.LIFTB : W.YARDB, end = o.x + o.w / 2; return o.x - o.w / 2 < b.x + 5 || end > b.x + b.w - 5 || r.arrows.some(a => a[0] > b.x && a[0] < b.x + b.w && a[1] > b.y && a[1] < b.y + b.h && Math.abs(a[1] - o.y) < 14 && end > a[0] - 7); }); return Object.keys(long).length; });
      t.same(seen, 2, 'words watched');
      for (const [w, h] of [[1000, 560], [1100, 620], [1280, 720]]) for (const es of [false, true]) {
        await t.page.setViewportSize({ width: w, height: h }); await t.eval(on => { __btn.es = on; __btn.words = {}; __btn.arrows = []; Motherlode.scrollTo(-1e4); }, es); await t.run(400); await t.eval(() => { __btn.words = {}; __btn.arrows = []; }); await t.run(100);
        t.same(await t.eval(() => [Object.keys(__btn.words).length, __btn.bad().join()]), [2, ''], 'words drawn, and the ones off their button or under its arrow, at ' + w + ' by ' + h + (es ? ' in Spanish' : ''));
      }
    } },
    'no ore stands under a shaft\'s number or its share, and both read at computer size': { sizes: ['computer'], test: async t => {
      await t.eval(() => { const c = Motherlode.core, M = c.S.mines[c.S.cur]; while (M.shafts.length < 8) M.shafts.push(JSON.parse(JSON.stringify(M.shafts[0])));
        const A = window.MLArt, o = A.ore, x = A.text, r = window.__face = { ores: [], words: [] };
        A.ore = function (c2, n, X, Y, z) { r.ores.push([X, Y, z / 2]); return o.apply(this, arguments); };
        A.text = function (c2, s, X, Y, z, f, al) { if (/^#\d+$|^<?[\d.]+%$/.test(s) && X > 500) { c2.save(); c2.font = '700 ' + z + 'px Fredoka,ui-rounded,system-ui,sans-serif'; const w = c2.measureText(s).width; r.words.push([s, al === 'right' ? X - w : X - w / 2, al === 'right' ? X : X + w / 2, Y, z, c2.getTransform().a / devicePixelRatio]); c2.restore(); } return x.apply(this, arguments); }; });
      for (const y of [0, 500, 1e5]) {
        await t.eval(y => { Motherlode.scrollTo(y); }, y); await t.run(400); await t.eval(() => { __face.ores = []; __face.words = []; }); await t.run(60);
        const got = await t.eval(() => ({ n: __face.words.filter(w => w[0][0] === '#').length, p: __face.words.filter(w => /%/.test(w[0])).length, ores: __face.ores.filter(o => o[0] > 480).length, under: __face.words.filter(w => __face.ores.some(o => o[0] + o[2] > w[1] && o[0] - o[2] < w[2] && o[1] + o[2] > w[3] - w[4] / 2 && o[1] - o[2] < w[3] + w[4] / 2)).map(w => w[0]).join(), small: __face.words.filter(w => w[4] * w[5] < 16).map(w => w[0] + ' ' + (w[4] * w[5]).toFixed(1)).join() }));
        t.check(got.n > 0 && got.p > 0 && got.ores > 0, 'numbers, shares and ore are drawn at ' + y + ': ' + JSON.stringify(got)); t.same([got.under, got.small], ['', ''], 'words with ore under them, and words under 16px, at ' + y);
      }
    } },
    'a crystal or a gold vein never hides a shaft\'s number and share': { sizes: ['computer'], test: async t => {
      await t.eval(() => { const c = Motherlode.core, M = c.S.mines[c.S.cur]; while (M.shafts.length < 4) M.shafts.push(JSON.parse(JSON.stringify(M.shafts[0])));
        const A = window.MLArt, rr = A.rr, x = A.text, r = window.__plate = { last: null, words: [], discs: [] }, arc = CanvasRenderingContext2D.prototype.arc, here = (c2, X, Y) => { const k = c2.getTransform(); return [k.a * X + k.e, k.d * Y + k.f, k.a]; };
        A.rr = function (c2, X, Y, W, H) { const a = here(c2, X, Y); r.last = [a[0], a[1], a[0] + W * a[2], a[1] + H * a[2]]; return rr.apply(this, arguments); };
        CanvasRenderingContext2D.prototype.arc = function (X, Y, R) { if (R === 21) { const a = here(this, X, Y); r.discs.push([a[0], a[1], R * a[2]]); } return arc.apply(this, arguments); };
        A.text = function (c2, s, X, Y, z, f, al) { if (al === 'right' && /^#2$|^<?[\d.]+%$/.test(s)) { c2.save(); c2.font = '700 ' + z + 'px Fredoka,ui-rounded,system-ui,sans-serif'; const w = c2.measureText(s).width, a = here(c2, X, Y); c2.restore(); r.words.push({ s, box: [a[0] - w * a[2], a[1] - z / 2 * a[2], a[0], a[1] + z / 2 * a[2]], plate: r.last }); } return x.apply(this, arguments); };
        c.vein.tick = () => {}; c.jobs.tick = () => {}; r.set = k => { const m = c.S.cur; c.crystal = k < 0 ? { m, i: 1, hp: 6, max: 6, id: 99 } : null; c.vein.now = k < 0 ? null : { m, i: 1, hp: 14, max: 20, spot: k, id: 50 }; r.words = []; r.discs = []; };
        Motherlode.scrollTo(300); });
      for (let k = -1; k < 4; k++) {
        await t.eval(k => { __plate.set(k); }, k); await t.run(200);
        const got = await t.eval(() => { const r = __plate, at = r.words.findIndex(w => w.s === '#2'), two = r.words.slice(at, at + 2), on = (w, d) => d[0] + d[2] > w.box[0] && d[0] - d[2] < w.box[2] && d[1] + d[2] > w.box[1] && d[1] - d[2] < w.box[3];
          return { n: two.length, bare: two.filter(w => !w.plate || w.plate[0] > w.box[0] || w.plate[1] > w.box[1] || w.plate[2] < w.box[2] || w.plate[3] < w.box[3]).map(w => w.s).join(), under: two.filter(w => r.discs.some(d => on(w, d))).map(w => w.s).join(), discs: r.discs.length }; });
        const what = k < 0 ? 'a crystal' : 'a vein with its bright spot at place ' + k;
        t.same([got.n, got.bare, got.under], [2, '', ''], 'words drawn, those with no dark plate behind them, and those the bright spot touches, for ' + what); t.check(k < 0 || got.discs > 0, 'the bright spot is drawn for ' + what);
      }
      const near = await t.eval(() => { const V = Motherlode.world.VEIN; let d = 1e9; V.forEach((a, i) => V.forEach((b, j) => { if (i < j) d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return [V.length, d]; });
      t.same(near[0], 4, 'places for the bright spot'); t.check(near[1] > 34, 'the places are far enough apart to tell a hit from a miss: ' + near[1]);
    } },
    'every find in the rock beside the mine answers a click, and none of them pays': { sizes: ['computer'], test: async t => {
      await t.eval(() => { const c = Motherlode.core; c.S.cash = 1e12; for (let i = 0; i < 6; i++) c.build(0); }); await t.run(1500);
      // where each find is, which of them answered, and how many of them are turned while they are drawn
      await t.eval(() => { const draw = MLDeep.draw; window.FIND = { at: [], told: [], turns: 0 }; MLDeep.draw = (g, o) => { const F = window.FIND, hit = o.hit, tap = o.tap, turn = g.rotate, at = []; F.turns = 0; F.hit = !!hit;
        if (hit) o.hit = (x, y, w, h, fn) => { at.push([x + w / 2, y + h / 2]); hit(x, y, w, h, fn); }; o.tap = (x, y, kind, cols) => { F.told.push(kind); tap(x, y, kind, cols); }; g.rotate = a => { F.turns++; turn.call(g, a); };
        draw(g, o); delete g.rotate; F.at = at; }; });
      const stills = {}; let clicked = 0;
      for (const y of [300, 700]) {
        await t.eval(y => Motherlode.scrollTo(y), y); await t.run(900);
        const spots = await t.eval(() => FIND.at.map(a => Motherlode.toScreen(a[0], a[1])).filter(q => q.x > 50 && q.x < innerWidth - 50 && q.y > 150 && q.y < innerHeight - 120).filter(q => (document.elementFromPoint(q.x, q.y) || {}).tagName === 'CANVAS').map(q => [q.x, q.y]));
        for (const [x, yy] of spots) {
          const was = await t.eval(() => [FIND.told.length, FIND.turns]), purse = () => t.eval(() => { const S = Motherlode.core.S; return JSON.stringify([S.cash, S.runEarn, S.stars, S.troph, S.dig]); }), had = await purse(); await t.tapAt(x, yy); await t.tapAt(x, yy); t.same(await purse(), had, 'money, stars, trophies and dig after the click'); await t.run(120); const now = await t.eval(() => [FIND.told.length, FIND.turns, FIND.told[FIND.told.length - 1]]);
          t.same(now[0] - was[0], 1, 'answers to a double click on the find at ' + Math.round(x) + ', ' + Math.round(yy)); clicked++;
          if (!/mole|eyes|worm|pool|lava/.test(now[2])) { t.same(now[1] - was[1], 1, 'finds shaking after a click on a ' + now[2]); stills[now[2]] = 1; }
          await t.run(700); if (!/mole|eyes|worm/.test(now[2])) t.same(await t.eval(() => FIND.turns), was[1], 'turns once the ' + now[2] + ' is still again');
        }
      }
      t.check(clicked >= 6 && Object.keys(stills).length >= 2, 'too few finds to say anything: ' + clicked + ', ' + Object.keys(stills));
    } },
  },
  breaks: [
    { name: 'finds that ignore a click', file: 'js/deep.js', find: 'if (o.hit) (function (key, x, y, kind, wait, ore)', put: 'if (o.hit && animal) (function (key, x, y, kind, wait, ore)', test: 'every find in the rock beside the mine answers a click, and none of them pays' },
    { name: 'finds that pay', file: 'js/game.js', find: "tap: function (x, y, kind, cols) { AU", put: "tap: function (x, y, kind, cols) { core.S.cash += 5e12; AU", test: 'every find in the rock beside the mine answers a click, and none of them pays' },
    { name: 'finds that never stop shaking', file: 'js/deep.js', find: 'if (back && o.t > back + 0.1) delete hid[key];', put: '', test: 'every find in the rock beside the mine answers a click, and none of them pays' },
    { name: 'no plate behind the number', file: 'js/game.js', find: 'if (cry || vn) { A.rr(g, WW - 78', put: 'if (false) { A.rr(g, WW - 78', test: 'a crystal or a gold vein never hides a shaft\'s number and share' },
    { name: 'the bright spot under the number', file: 'js/game.js', find: 'var VEIN = [[FACE - 4, 130]', put: 'var VEIN = [[FACE + 32, 52]', test: 'a crystal or a gold vein never hides a shaft\'s number and share' },
    { name: 'ore under the shaft share', file: 'js/game.js', find: 'y0 + 86 + (k >> 1) * 23', put: 'y0 + 60 + (k >> 1) * 23', test: 'no ore stands under a shaft\'s number or its share, and both read at computer size' },
    { name: 'a shaft share too small to read', file: 'js/game.js', find: "WW - 14, y0 + 61, 20, shr", put: "WW - 14, y0 + 61, 13, shr", test: 'no ore stands under a shaft\'s number or its share, and both read at computer size' },
    { name: 'grown letters run off a button', file: 'js/game.js', find: 'if (sm > 13) {', put: 'if (false) {', test: 'the words on the lift and minecart buttons stay inside them in a short window' },
    { name: 'the dig hides the cash-in line', file: 'js/game.js', find: "!digSeen && !core.goal().endless && secondLine() === 'dig'", put: "!digSeen && secondLine() === 'dig'", test: 'past the end of the goals the box says when cashing in is worth it, also with the dig never opened' },
    { name: 'WASD only by letter', file: '../tycoon.js', find: "return at && used.indexOf(at) >= 0 ? at : k;", put: 'return k;', test: 'WASD work by place on other keyboards, with Caps Lock and with Option' },
    { name: 'a Cmd shortcut acts in the game', file: 'js/game.js', find: "if (T.combo(e)) return;", put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a key sticks in the dig after Cmd', file: 'js/digview.js', find: 'window.Tycoon.cmdKey(function () { keys = []; jv.key(null); });', put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a trackpad swipe leaves the game', file: 'js/game.js', find: ' T.trackpad();', put: '', test: 'a trackpad pinch or sideways swipe over the page stays in the game' },
    { name: 'the minecart sells nothing', file: 'js/core.js', find: 'core.tapYard = function (m) { return tapMover(m, \'yard\'); };', put: 'core.tapYard = function (m) { return false; };', test: 'ore pays only once it has been dug, lifted and sold' },
    { name: 'levels are free', file: 'js/core.js', find: 'S.cash -= inf.cost; if (S.cash < 0) S.cash = 0;', put: '', test: 'a level costs its price and digs more' },
    { name: 'time away pays nothing', file: 'js/core.js', find: "cash = earn(cash, -1, 'away');", put: 'cash = 0;', test: 'managers run the mine, and it earns half while the game is closed' },
    { name: 'cashing in keeps no Stars', file: 'js/core.js', find: 'S.stars += gain; S.cash', put: 'S.cash', test: 'cashing in starts the mine over and keeps the Stars' },
    { name: 'the old game is not kept', file: 'js/game.js', find: 'function shelve() { save(); store.shelve(S().totalEarn); }', put: 'function shelve() { }', test: 'the game from before starting over can be brought back' },
    { name: 'a shaft costs nothing', file: 'js/core.js', find: 'S.cash -= c; S.mines[m].shafts.push(newShaft());', put: 'S.mines[m].shafts.push(newShaft());', test: 'a new shaft and a new mine cost their price, and both are there when the game is opened again' },
    { name: 'a new mine costs nothing', file: 'js/core.js', find: 'S.cash -= mc; M.open = true;', put: 'M.open = true;', test: 'a new shaft and a new mine cost their price, and both are there when the game is opened again' },
    { name: 'a new mine has nobody at work', file: 'js/core.js', find: 'M.shafts[0].mgr = true; S.cur = m;', put: 'S.cur = m;', test: 'a new shaft and a new mine cost their price, and both are there when the game is opened again' },
    { name: 'time away is paid without end', file: 'js/core.js', find: 'var sec = T.away(S.lastSeen, now, core.offlineCap())', put: 'var sec = T.away(S.lastSeen, now, 1e9)', test: 'time away counts for three hours at most, and the Night Shift adds one' },
    { name: 'the Night Shift adds nothing', file: 'js/core.js', find: " + D.POWERS.night.hours * 3600 * powL('night'); };", put: '; };', test: 'time away counts for three hours at most, and the Night Shift adds one' },
    { name: 'the digger drives past the pieces', file: 'js/dig.js', find: 'if (take(s)) return;', put: '', test: 'in the dig, driving into the last piece brings up the bone, and every sale pays more for good' },
    { name: 'a bone adds nothing', file: 'js/dig.js', find: 'sum + r.per * Math.max', put: 'sum + 0 * Math.max', test: 'in the dig, driving into the last piece brings up the bone, and every sale pays more for good' },
    { name: 'a tap wakes nobody', file: 'js/core.js', find: "if (s.slk > 0) { wake(m, 'shaft', i, -1, false); return 0; }", put: 'if (s.slk > 0) return 0;', test: 'a miner who sits down digs nothing until you wake him' },
    { name: 'he works on sitting down', file: 'js/core.js', find: "if (slackTick(s, dt, m, 'shaft', i, -1, isAuto(s), s.mgr)) return;", put: "slackTick(s, dt, m, 'shaft', i, -1, isAuto(s), s.mgr);", test: 'a miner who sits down digs nothing until you wake him' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'try { core.touch(Date.now()); store.save(core.save()); } catch (e) { store.ok = false; }', put: '' },
    { name: 'the menu button is off the screen', find: '<div id="topR">', put: '<div id="topR" style="position:relative;right:-60px">', size: 'phone' },
  ],
};
