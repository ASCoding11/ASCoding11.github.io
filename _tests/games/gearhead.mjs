// Idle Garage Tycoon (preview: only with the admin page's flag)
const S = (t, f, a) => t.eval(f, a), at = (t, x, z) => t.eval(([x, z]) => { const p = Gearhead.P; p.x = x; p.z = z; }, [x, z]), money = t => S(t, () => [+Gearhead.state.cash.toFixed(4), +Gearhead.state.till.toFixed(4)]);
const BAY = [-27, -28.5], REG = [14, -21], TOOLS = [-31, -21], AWAY = [2, -5];
const work = (t, ms) => (t.touch ? t.mid('#tAct').then(([x, y]) => t.drag(x, y, x, y, ms)) : t.key('e', ms));
// onto a pad from a step beside it: it buys as you walk onto it
const step = async (t, [x, z]) => { await at(t, x, z + 2.6); await t.run(150); await at(t, x, z); await t.run(250); };
const panel = async (t, tab) => { await (t.touch ? t.press('#mAll') : t.key('b')); await t.press(`[data-tab=${tab}]`); };
const reopened = async (t, go) => { await Promise.all([t.page.waitForEvent('load'), go()]); await t.needs(() => window.Gearhead && Gearhead.P, 9000, 'the garage never opened again'); await t.run(500); };
const startOver = async t => { await panel(t, 'set'); await t.fits('settings'); await t.press('[data-do=reset]'); await t.run(700); await reopened(t, () => (t.touch ? t.page.tap('#dYes') : t.page.click('#dYes'))); };
// closes the garage as it stands (or as it was in `from`) and opens it again this many hours later
const away = async (t, hours, from) => { const was = await t.eval(([h, from]) => { if (!from) Gearhead.save(); const k = 'gearhead:v2', was = from || localStorage[k], s = JSON.parse(was); localStorage[k + ':tab'] = 'another tab'; Tycoon.stale = true; s.lastSeen = Date.now() - performance.now() - h * 3600e3; localStorage[k] = JSON.stringify(s); return was; }, [hours, from]); await t.load(true); return was; };
// counts what the graphics card has to build from now on: each one stops the picture for a moment
const links = t => t.eval(() => { const p = WebGL2RenderingContext.prototype, was = p.linkProgram; window.__links = 0; p.linkProgram = function () { window.__links++; return was.apply(this, arguments); }; });

export default {
  flags: { 'tycoons:preview': '1' },
  ready: () => window.Gearhead && Gearhead.P,
  start: t => t.press('#play'),
  playing: () => ['#title', '#dlg', '#panel'].every(s => document.querySelector(s).hidden), now: () => { const s = Gearhead.state, p = Gearhead.P; return [s.time.toFixed(2), p.x.toFixed(2), p.z.toFixed(2), s.stats.serve]; },
  // it is an idle game: the garage never stops, so there is no pause
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 700); } else { await t.key('w', 400); await t.key('d', 400); } await at(t, ...BAY); await t.run(200); await work(t, 1500); },
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y + 35, 500); } else await t.key('s', 500); },
  restart: async t => { await startOver(t); await t.press('#play'); }, fresh: () => { const s = Gearhead.state; return s.cash === 0 && s.life === 0 && s.stats.serve === 0 && !Object.keys(s.built).length; },
  toSave: async t => { await t.eval(() => { Gearhead.state.cash = 50; }); await step(t, TOOLS); await t.eval(() => Gearhead.save()); },
  saves: ['gearhead:v2'], saved: () => { const s = Gearhead.state; return [s.cash, Object.keys(s.built), s.life, s.stats.serve, s.cars.map(c => c.id)]; },

  rules: {
    'fixing a car by hand pays you, the mechanic’s work waits in the register': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#play'); await at(t, ...BAY); await t.run(300); const j = await S(t, () => { const c = Gearhead.state.cust[0]; return GH.DATA.JOBS.find(j => j.id === c.job); }); await work(t, j.work * 1000 - 400); t.same(await S(t, () => Gearhead.state.stats.serve), 0, 'cars fixed just before the work is done'); await work(t, 700);
      const goal = 10; t.same([await S(t, () => Gearhead.state.stats.serve), await money(t)], [1, [j.pay + goal, 0]], 'cars fixed, cash and register (the job, and 10 for the first goal)');
      await t.eval(() => { const s = Gearhead.state; s.built.tools = s.built.bay2 = s.built.mech1 = 1; s.staff.mechanic = 1; s.obj = 60; }); await at(t, ...AWAY); await t.needs(() => Gearhead.state.stats.serve >= 2, 25000, 'the mechanic fixed nothing'); const [cash, till] = await money(t); t.same(cash, j.pay + goal, 'cash while the mechanic works'); t.check(till > 0, 'the mechanic’s work put nothing in the register');
      await t.eval(() => { Gearhead.state.staff.mechanic = 0; }); await at(t, ...REG); await t.run(200); t.same(await money(t), [+(cash + till).toFixed(4), 0], 'cash and register after walking onto its pad');
    } },
    'a pad takes its price once, and stays built': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#play'); await t.eval(() => { Gearhead.state.obj = 60; Gearhead.state.cash = 14; }); await step(t, TOOLS); t.same([await money(t), await S(t, () => Gearhead.core.padState('tools'))], [[14, 0], 'open'], 'a $15 pad with $14'); await at(t, ...AWAY); await t.run(200);
      await t.eval(() => { Gearhead.state.cash = 55; }); await step(t, TOOLS); const now = () => S(t, () => [Gearhead.state.cash, ...['tools', 'bay2', 'mech1'].map(Gearhead.core.padState)]); t.same(await now(), [40, 'built', 'open', 'hidden'], 'cash and the first three pads after buying the tool rack'); await step(t, [-21, -21]); t.same((await now())[0], 40, 'cash after stepping on a $45 pad with $40');
      await t.load(true); t.same(await now(), [40, 'built', 'open', 'hidden'], 'after opening the game again');
    } },
    'the crew earns while the game is closed, for three hours at most': async t => {
      await t.press('#play'); await t.eval(() => { const s = Gearhead.state; s.built.tools = s.built.bay2 = s.built.mech1 = 1; s.staff.mechanic = 1; s.obj = 60; s.contracts.offer = []; s.cash = s.till = 0; });
      let from; const pay = async h => { from = await away(t, h, from); await t.press('#play'); await t.run(1700); const got = await S(t, () => Gearhead.state.cash); t.same(await t.text('#wbN'), '+' + await S(t, n => '$' + Tycoon.fmt(n), got), 'the welcome-back card'); await t.press('#wbOk'); return got; };
      const one = await pay(1), three = await pay(3), ten = await pay(10); t.check(one > 1000 && three > one * 2, `one hour paid ${one}, three ${three}`); t.same(ten, three, 'what ten hours paid'); await t.eval(() => { Gearhead.state.cash = 0; }); await t.load(true); await t.press('#play'); t.same(await t.eval(() => [document.querySelector('#dlg').hidden, Gearhead.state.cash]), [true, 0], 'the card and the cash when nobody was away');
    },
    'a new company trades everything but the cars for Founder Points': async t => {
      await t.press('#play'); await t.eval(() => { const s = Gearhead.state; s.life = s.cycle = 1e6; s.cash = 5e5; s.obj = 60; s.built.tools = s.built.bay2 = 1; Gearhead.core.buyCar('sprig'); s.cash = 700; }); const cars = await S(t, () => Gearhead.state.cars.map(c => c.id)); t.check(cars.length > 1, `the car was not bought: ${cars}`); await panel(t, 'found'); await t.press('[data-do=prest]'); await t.fits('the question before a new company'); await t.press('#dNo'); t.same(await S(t, () => Gearhead.state.fp), 0, 'Founder Points after Cancel');
      await t.press('[data-do=prest]'); await t.run(700); await t.press('#dYes'); await t.run(1500); await reopened(t, () => t.page.click('#fdGo')); const now = () => S(t, () => { const s = Gearhead.state; return [s.fpAll, s.fp - s.achP, s.stats.prestige, s.cash, Object.keys(s.built), s.cars.map(c => c.id), +Gearhead.core.legacyMult().toFixed(2)]; }), want = [10, 10, 1, 0, [], cars, 1.2]; t.same(await now(), want, 'points earned, points to spend without the awards’, companies, cash, buildings, cars, income times'); t.same(await t.eval(() => document.querySelector('#title').hidden), true, 'whether the new company opens straight away'); await t.load(true); t.same(await now(), want, 'after opening the game again');
    },
    'the garage from before starting over can be brought back': async t => {
      await t.press('#play'); await t.eval(() => { const s = Gearhead.state; s.obj = 60; s.cash = 5000; s.life = 7000; s.built.tools = 1; Gearhead.save(); }); await startOver(t); t.same(await S(t, () => [Gearhead.state.cash, Gearhead.state.built]), [0, {}], 'cash and buildings after starting over');
      await t.press('#play'); await panel(t, 'set'); await reopened(t, () => t.page.click('[data-old]')); t.same(await S(t, () => [Gearhead.state.cash, Gearhead.state.built]), [5000, { tools: 1 }], 'cash and buildings after bringing the old garage back');
    },
    'lucky and VIP cars share one sign each, however many come': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(500);
      await t.eval(() => { const make = document.createElement; window.__signs = []; document.createElement = function (n) { const e = make.apply(this, arguments); if (n === 'canvas') window.__signs.push(e); return e; }; });
      for (let i = 0; i < 4; i++) {
        await t.eval(() => { const s = Gearhead.state; s.cust = s.cust.filter(c => !c.lucky); s.cust.push({ ...s.cust[0], id: ++s.uidN, st: 'arrive', bay: -1, work: 0, t: 0, lucky: true, vip: true }); }); await t.run(400);
      }
      t.same(await S(t, () => window.__signs.map(c => c.width + 'x' + c.height).filter(k => k === '320x110' || k === '256x96').sort()), ['256x96', '320x110'], 'signs drawn for four cars');
    } },
    'looking round for the first time never stops the picture': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(500); await links(t);
      for (let i = 0; i < 2; i++) await t.drag(100, 360, 1180, 360, 1500); // all the way round, twice
      t.same(await S(t, () => window.__links), 0, 'shaders built after pressing play');
    } },
    // the narrow menu beside the car being painted: a mouse can't swipe a row of tabs, so none may be out of sight
    'every menu tab can be clicked beside the car being painted': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      await S(t, () => { ['custom', 'resto', 'deal'].forEach(id => { Gearhead.state.built[id] = 1; }); Gearhead.state.stats.serve = 50; Gearhead.state.life = 1e9; });
      await panel(t, 'cust'); await t.run(300);
      t.same(await S(t, () => document.querySelector('#panel').classList.contains('look')), true, 'the menu stands beside the car');
      const out = await S(t, () => { const r = document.querySelector('#tabs').getBoundingClientRect(); return [...document.querySelectorAll('#tabs [data-tab]')].filter(b => { const q = b.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).map(b => b.dataset.tab); });
      t.same(out.join(), '', 'tabs out of sight');
      t.check(await S(t, () => [...document.querySelectorAll('#tabs [data-tab]')].filter(b => b.offsetWidth).length) >= 8, 'too few tabs to tell');
    } },
    'a Cmd shortcut does nothing in the game, and no key sticks after it': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      const send = (type, key, code, metaKey) => t.eval(a => { const e = new KeyboardEvent(a[0], { key: a[1], code: a[2], metaKey: !!a[3], bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }, [type, key, code, metaKey]);
      // a Mac: Cmd goes down, a letter goes down, Cmd comes up, and nothing says that the letter was let go
      const cmd = async (key, code) => { await send('keydown', 'Meta', 'MetaLeft', true); const took = await send('keydown', key, code, true); await send('keyup', 'Meta', 'MetaLeft'); return took; };
      const where = () => t.eval(() => { const p = Gearhead.P; return [p.x, p.z]; }), walked = async () => { await t.run(300); const a = await where(); await t.run(900); const b = await where(); return +Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1); };
      await cmd('c', 'KeyC'); await t.run(300); t.same(await t.eval(() => document.querySelector('#panel').hidden), true, 'Cmd+C opened nothing');
      t.same(await cmd('s', 'KeyS'), false, 'Cmd+S was taken from the browser'); t.same(await walked(), 0, 'steps walked alone after Cmd+S');
      await send('keydown', 'w', 'KeyW'); await t.run(200); await send('keydown', 'Meta', 'MetaLeft', true); await send('keyup', 'Meta', 'MetaLeft'); t.same(await walked(), 0, 'steps walked alone after W and Cmd');
      await send('keydown', 'w', 'KeyW'); t.check(await walked() > 1, 'W no longer walks'); await send('keyup', 'w', 'KeyW');
      await send('keydown', 'c', 'KeyC'); await send('keyup', 'c', 'KeyC'); await t.run(300); t.same(await t.eval(() => document.querySelector('#panel').hidden), false, 'C on its own still opens it');
    } },
    'WASD work by place on other keyboards, with Caps Lock and with Option': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      const send = (type, key, code) => t.eval(a => { document.body.dispatchEvent(new KeyboardEvent(a[0], { key: a[1], code: a[2], bubbles: true, cancelable: true })); }, [type, key, code]);
      const where = () => t.eval(() => { const p = Gearhead.P; return [p.x, p.z]; }), walked = async () => { await t.run(300); const a = await where(); await t.run(700); const b = await where(); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      // the W key on a French, a Russian and a Mac keyboard with Option held; Caps Lock; then W and S for real, there and back
      for (const [key, up, code, name] of [['z', 'z', 'KeyW', 'French W place'], ['ы', 'ы', 'KeyS', 'Russian S place'], ['w', '∑', 'KeyW', 'W let go with Option down'], ['S', 'S', 'KeyS', 'S with Caps Lock']]) {
        await send('keydown', key, code); t.check(await walked() > 0.8, name + ' does not walk'); await send('keyup', up, code); t.check(await walked() < 0.1, name + ' keeps walking');
      }
      // a French M sits elsewhere, and the letter still means the sound
      const mute = () => t.eval(() => document.querySelector('#toast, #toasts') ? document.body.textContent.includes('Sound off') : null); await send('keydown', 'm', 'Semicolon'); await send('keyup', 'm', 'Semicolon'); await t.run(200); t.same(await mute(), true, 'M by its letter');
    } },
    'a trackpad pinch or sideways swipe over the page stays in the game': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      t.same(await t.eval(() => {
        const send = (el, o) => !el.dispatchEvent(new WheelEvent('wheel', Object.assign({ bubbles: true, cancelable: true }, o)));
        const row = document.createElement('div'); row.style.cssText = 'position:fixed;left:0;top:0;width:100px;overflow-x:auto;z-index:9'; row.innerHTML = '<div style="width:400px;height:20px"></div>'; document.body.appendChild(row);
        const r = [send(document.body, { deltaY: -4, ctrlKey: true }), send(document.body, { deltaX: 60, deltaY: 3 }), send(document.body, { deltaY: 60 }), send(row, { deltaX: 60 }), send(row, { deltaX: -60 })];
        row.remove(); return r.join();
      }), 'true,true,false,false,true', 'stopped: pinch, sideways, up and down, a row with room, the same row at its end');
    } },
    'the mouse wheel zooms the camera by the size of the step': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      const d = await t.eval(() => { const was = Tycoon.zoomBy, got = []; Tycoon.zoomBy = e => { const k = was(e); got.push(k); return k; };
        [100, 4].forEach(y => document.getElementById('view').dispatchEvent(new WheelEvent('wheel', { deltaY: y, bubbles: true, cancelable: true }))); Tycoon.zoomBy = was; return got; });
      t.check(d.length === 2 && Math.abs(d[0] - 1.1) < 0.01 && d[1] < 1.01, 'a mouse notch is about 10%, a small trackpad step is small: ' + d);
    } },
    'the job of the day keeps room for its words in half a screen': { sizes: ['computer'], test: async t => {
      await t.press('#play'); for (const [w, room] of [[701], [900], [1099], [735, 228], [800, 293], [900, 393]]) {   // with a room: a laptop's touch screen in use, where the goals sit beside a late garage's money
        await t.page.setViewportSize({ width: w, height: 800 }); await t.run(400);
        t.check(await t.eval(room => { const $ = i => document.getElementById(i), touch = document.body.classList.contains('touch'), r = $('jRow'), l = $('jobLn'), g = $('guide'), home = g.parentNode, was = [$('obj').hidden, r.hidden, l.hidden, g.hidden, l.innerHTML];
          if (room) { document.body.classList.add('touch'); $('hObj').style.width = $('hObj').style.maxWidth = room + 'px'; } $('obj').hidden = r.hidden = l.hidden = g.hidden = false; r.appendChild(g); $('gTxt').textContent = '128 m'; l.innerHTML = '<svg viewBox="0 0 24 24"></svg><span>Ridge Circuit in 75 seconds, 2 times</span><b>0/2</b>';
          const s = l.querySelector('span'), lines = Math.round(s.getBoundingClientRect().height / (parseFloat(getComputedStyle(s).lineHeight) || 1.2 * parseFloat(getComputedStyle(s).fontSize))), a = g.getBoundingClientRect(), o = $('hObj').getBoundingClientRect();
          l.innerHTML = was[4]; home.appendChild(g); $('obj').hidden = was[0]; r.hidden = was[1]; l.hidden = was[2]; g.hidden = was[3]; $('hObj').style.width = ''; document.body.classList.toggle('touch', touch); return lines >= 1 && lines <= 2 && a.width > 30 && a.right <= o.right; }, room), 'the job takes more than two lines, or its arrow leaves the card, in a window ' + w + ' wide');
      }
    } },
    'the goals stay readable in half a screen, clear of the money and the buttons': { sizes: ['computer'], test: async t => {
      await t.press('#play'); for (const [w, h] of [[701, 520], [756, 800], [1000, 700], [1001, 700], [1020, 700], [1099, 620]]) {
        await t.page.setViewportSize({ width: w, height: h }); await t.run(400);
        const m = await t.eval(() => { const $ = i => document.getElementById(i), px = e => parseFloat(getComputedStyle(e).fontSize), r = e => e.getBoundingClientRect(), hid = [$('obj'), $('gNext'), $('mAd')].filter(e => e && e.hidden), n = $('gnX'), was = n.innerHTML;
          hid.forEach(e => { e.hidden = false; }); n.textContent = 'Next: a second lift for the big bay';   // a late garage's buttons and lines
          const o = r($('obj')), c = r($('hTL')), b = r($('hTR')), rows = new Set([...$('hTR').children].filter(e => e.getClientRects().length).map(e => Math.round(r(e).top))).size;
          const out = { text: Math.min(px($('objList').querySelector('.o') || $('objList')), px(n), px($('jobLn')), px($('gTxt'))), wide: o.width, money: o.left - c.right, over: o.top < b.bottom && o.left < b.right && o.right > b.left, rows, out: o.right > innerWidth };
          n.innerHTML = was; hid.forEach(e => { e.hidden = true; }); return out; });
        t.check(m.text >= 16, 'the goals are ' + m.text + ' px in a window ' + w + ' wide'); t.check(m.wide >= 380, 'the goals get only ' + Math.round(m.wide) + ' px in a window ' + w + ' wide');
        t.check(m.money >= 8 && !m.over && !m.out, 'the goals touch the money, the buttons or the edge in a window ' + w + ' wide'); t.check(m.rows === 1, 'the buttons break into ' + m.rows + ' lines in a window ' + w + ' wide');
      }
    } },
    'the goal box names the barn once, and says when the next buy is ready': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.eval(() => { const c = Gearhead.core, b = c.barn; Gearhead.state.cash = 1e6; b.crates = () => 41; b.now = () => ({ m: 0, job: 0, of: 5, nth: 0 }); }); await t.run(600);
      const box = () => t.eval(() => { const on = id => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; }, tx = id => (on(id) ? document.getElementById(id).textContent : ''); return { barn: /barn/i.test(tx('goalX')), next: tx('gnX') }; });
      let b = await box(); t.check(b.barn, 'a barn that has just opened is not named'); t.check(/^Ready to buy: /.test(b.next) || /step on its pad$/.test(b.next), 'nothing says the next pad can be paid for: "' + b.next + '"');
      await t.eval(() => { const o = Gearhead.core.objective(); Gearhead.core.objective = () => Object.assign({}, o, { id: 'barn22', k: 'barn', n: 22 }); }); await t.run(600);
      b = await box(); t.check(!b.barn, 'the goal is about the barn, and the line under it says so again');
    } },
  },
  breaks: [
    { name: 'the barn is named twice', file: 'js/game.js', find: "if (!told && barnNew()) return 'barn';", put: "if (barnNew()) return 'barn';", test: 'the goal box names the barn once, and says when the next buy is ready' },
    { name: 'a buy that is ready does not say so', file: 'js/game.js', find: 'nw2.can && nw2.go || nw2.tx', put: 'nw2.tx', test: 'the goal box names the barn once, and says when the next buy is ready' },
    { name: 'the arrow squeezes the job', find: '#jRow{flex-wrap:wrap;gap:2px 8px}', put: '', test: 'the job of the day keeps room for its words in half a screen' },
    { name: 'every wheel step zooms alike', file: 'js/game.js', find: 'cam.dist * T.zoomBy(e)', put: 'cam.dist * (e.deltaY > 0 ? 1.1 : 0.9)', test: 'the mouse wheel zooms the camera by the size of the step' },
    { name: 'WASD only by letter', file: '../tycoon.js', find: "return at && used.indexOf(at) >= 0 ? at : k;", put: 'return k;', test: 'WASD work by place on other keyboards, with Caps Lock and with Option' },
    { name: 'a Cmd shortcut acts in the game', file: 'js/game.js', find: "if (T.combo(e)) return;", put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a key sticks after Cmd', file: 'js/game.js', find: "T.cmdKey(function () { keys = {}; eHeld = false; });", put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a trackpad swipe leaves the game', file: 'js/game.js', find: ' T.trackpad();', put: '', test: 'a trackpad pinch or sideways swipe over the page stays in the game' },
    { name: 'every lucky car draws its own sign', file: 'js/models.js', find: 'if (!signs[key]) {', put: '{', test: 'lucky and VIP cars share one sign each, however many come' },
    { name: 'nothing is made ready before play', file: 'js/game.js', find: '\n  T.warm(THREE, renderer, scene, camera);', put: '', test: 'looking round for the first time never stops the picture' },
    { name: 'the paint menu hides tabs again', file: 'index.html', find: '#panel.look #tabs{flex-wrap:wrap;overflow:visible;', put: '#panel.look #tabs{', test: 'every menu tab can be clicked beside the car being painted' },
    { name: 'your own work goes to the register', file: 'js/core.js', find: "earn(pay, 'service', byMe ? 'hand' : 'till');", put: "earn(pay, 'service', 'till');", test: 'fixing a car by hand pays you, the mechanic’s work waits in the register' },
    { name: 'the Use button is dead', file: 'js/game.js', find: "if (id === 'tAct') { ePressed = true; eHeld = true; }", put: '', test: 'fixing a car by hand pays you, the mechanic’s work waits in the register', size: 'phone' },
    { name: 'pads are free', file: 'js/core.js', find: 'S.cash -= c; return true; }', put: 'return true; }', test: 'a pad takes its price once, and stays built' },
    { name: 'time away has no end', file: 'js/data.js', find: 'cap: 3 * 3600,', put: 'cap: 30 * 3600,', test: 'the crew earns while the game is closed, for three hours at most' },
    { name: 'a new company loses the cars', file: 'js/core.js', find: 'for (k in keep) S[k] = keep[k];', put: "for (k in keep) if (k !== 'cars') S[k] = keep[k];", test: 'a new company trades everything but the cars for Founder Points' },
    { name: 'the old garage is not kept', file: 'js/core.js', find: 'store.shelve(core.S.life); api.done = true; store.wipe();', put: 'api.done = true; store.wipe();', test: 'the garage from before starting over can be brought back' },
    { name: 'the goals squeezed between the money and the buttons', find: '@media (pointer:fine) and (min-width:701px) and (max-width:1099px)', put: '@media (pointer:fine) and (min-width:701px) and (max-width:702px)', test: 'the goals stay readable in half a screen, clear of the money and the buttons' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'function save() { S.set = SET; saver.save(); }', put: 'function save() { S.set = SET; }' },
    { name: 'the stick does nothing', file: 'js/game.js', find: 'stick.x = dx / m; stick.y = dy / m;', put: '', size: 'phone' },
  ],
};
