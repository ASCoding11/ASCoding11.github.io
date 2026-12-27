// Idle Woodshop Tycoon (preview: only with the admin page's flag)
const at = (t, x, z) => t.eval(([x, z]) => { const p = Heartwood.core.S.p; p.x = x; p.z = z; p.vx = p.vz = 0; }, [x, z]), S = (t, f) => t.eval(f), cash = t => t.eval(() => +Heartwood.core.S.cash.toFixed(4));
const TREE = [-4.5, 3.6], IN = [-1.5, -3], OUT = [5.5, -3], SELL = [7.5, 2.6], CASH = [7.5, 7.2], PAD = [-6.6, -2.4];
const buy = t => (t.touch ? t.press('#padBtn') : t.key('e'));
// one tree all the way to the bank, standing where the game says to stand
const chop = async t => { await at(t, ...TREE); await t.needs(() => Heartwood.core.S.p.stack.length >= 3, 12000, 'standing by a tree brought no logs'); };
const sell = async t => {
  await at(t, ...IN); await t.needs(() => !Heartwood.core.S.p.stack.length, 4000, 'the sawmill took no logs'); await t.needs(() => Heartwood.core.S.sts.saw.out.length >= 3, 8000, 'the sawmill made no planks');
  await at(t, ...OUT); await t.needs(() => Heartwood.core.S.p.stack.length >= 3, 4000, 'the planks were not picked up'); await at(t, ...SELL); await t.needs(() => Heartwood.core.S.counter > 0, 20000, 'nobody bought the planks');
};
const startOver = async t => { await t.press('#bSet'); await t.fits('settings'); await t.press('#sReset'); await t.run(700); await t.press('#wpYes'); };
const away = (t, hours) => t.eval(h => { Heartwood.save(); const k = 'heartwood:v2', s = JSON.parse(localStorage[k]); localStorage[k + ':tab'] = 'another tab'; Tycoon.stale = true; s.lastSeen = Date.now() - performance.now() - h * 3600e3; localStorage[k] = JSON.stringify(s); }, hours);
// counts what the graphics card has to build from now on: each one stops the picture for a moment
const links = t => t.eval(() => { const p = WebGL2RenderingContext.prototype, was = p.linkProgram; window.__links = 0; p.linkProgram = function () { window.__links++; return was.apply(this, arguments); }; });

export default {
  flags: { 'tycoons:preview': '1' },
  ready: () => window.Heartwood && Heartwood.core.S,
  start: t => t.press('#play'),
  playing: () => document.querySelector('#title').hidden && document.querySelector('#welcome').hidden, now: () => { const s = Heartwood.core.S; return [s.p.x.toFixed(2), s.p.z.toFixed(2), s.stats.logs, s.stats.sold, s.trees.map(t => t.hp).join()]; },
  // it is an idle game: the camp never stops, so there is no pause
  play: async t => { if (t.touch) await t.drag(195, 420, 150, 390, 900); else { await t.key('a', 700); await t.key('w', 350); } await at(t, ...TREE); await t.run(2500); },
  more: async t => { if (t.touch) await t.drag(195, 420, 240, 420, 700); else await t.key('d', 700); },
  restart: startOver, fresh: () => { const s = Heartwood.core.S; return s.cash === 0 && s.life === 0 && s.stats.felled === 0 && !Object.keys(s.pads).length; },
  toSave: async t => { await t.eval(() => { const s = Heartwood.core.S; s.stats.sold = 1; s.cash = 50; s.life = 50; }); await at(t, ...PAD); await t.run(400); await buy(t); await t.run(900); },
  saves: ['heartwood:v2'], saved: () => { const s = Heartwood.core.S; return [s.cash, Object.keys(s.pads).map(k => [k, s.pads[k].lv]), s.life]; },

  rules: {
    'a tree becomes logs, planks, a sale and cash': async t => {
      await t.press('#play'); await chop(t); t.same(await S(t, () => [Heartwood.core.S.stats.felled, Heartwood.core.S.p.stack.slice(0, 3)]), [1, [['log', 1], ['log', 1], ['log', 1]]], 'trees felled and what you carry'); await sell(t); await t.needs(() => !Heartwood.core.S.p.stack.length, 20000, 'the customers left planks behind');
      t.same(await S(t, () => [Heartwood.core.S.counter, Heartwood.core.S.cash]), [9, 0], 'money on the counter and in hand after selling three pine planks'); await at(t, ...CASH); await t.run(600); t.same([await S(t, () => Heartwood.core.S.counter), await cash(t)], [0, 9], 'the counter and the cash after collecting'); await t.run(800); t.same(await t.text('#cash'), '$9', 'the cash on screen');
    },
    'a pad takes only its price, keeps part payments, and builds': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#play'); await t.eval(() => { const s = Heartwood.core.S; s.stats.sold = 1; s.cash = 5; }); await at(t, ...PAD); await t.run(1500); t.same(await cash(t), 5, 'cash after only standing on a pad'); t.same(await t.text('#pbT'), 'Put in $5 (41%)', 'the button with $5 for a $12 pad'); await buy(t); await t.run(900);
      t.same(await S(t, () => { const p = Heartwood.core.S.pads.trees1; return [+Heartwood.core.S.cash.toFixed(3), p.lv, +p.paid.toFixed(3)]; }), [0, 0, 5], 'cash, level and what is in the pad'); await t.eval(() => { Heartwood.core.S.cash = 20; }); await t.run(400); t.same(await t.text('#pbT'), 'Buy · $7', 'the button for the rest'); await buy(t); await t.run(900);
      t.same([await cash(t), await S(t, () => Heartwood.core.S.pads.trees1.lv)], [13, 1], 'cash and level after buying the rest'); await at(t, -9, -0.6); await t.run(300); await t.needs(() => Heartwood.core.S.trees[4].hp < 3 || Heartwood.core.S.trees[4].st, 4000, 'the new tree can’t be chopped');
    } },
    'helpers earn while the game is closed, for three hours at most': async t => {
      await t.press('#play'); await t.eval(() => { const c = Heartwood.core; c.S.stats.sold = 1; c.S.tut = 6; c.S.cash = 1e6; ['trees1', 'jack1', 'carry'].forEach(id => c.buyPad(id)); c.S.cash = 0; }); await t.run(500); t.same(await S(t, () => Heartwood.core.H.map(h => h.role)), ['jack', 'carry'], 'helpers hired');
      const pay = async h => { await away(t, h); await t.load(true); const r = await t.eval(() => [!document.querySelector('#welcome').hidden, +document.querySelector('#wBody .bigm').textContent.replace(/[+$,]/g, '').replace(/K$/, 'e3'), Heartwood.core.S.cash]); t.check(r[0] && Math.abs(r[1] / r[2] - 1) < 0.01, `after ${h} hours: card open, shown, cash: ${r}`); await t.press('#wOk'); await t.eval(() => { Heartwood.core.S.cash = 0; }); return r[2]; };
      const two = await pay(2), ten = await pay(10); t.check(two > 100, `two hours paid ${two}`); t.check(Math.abs(ten / two - 1.5) < 0.06, `ten hours paid ${ten}, two hours ${two}: it should be three hours’ worth`); await t.load(true); t.same(await t.eval(() => [document.querySelector('#welcome').hidden, Heartwood.core.S.cash]), [true, 0], 'the card and the cash when nobody was away');
    },
    // (its first badge pays a little cash at once)
    'a new camp trades everything for Legacy, which stays': async t => {
      await t.press('#play'); await t.eval(() => { const s = Heartwood.core.S; s.run = s.life = 1e6; s.cash = 500; s.stats.sold = 1; s.tut = 6; Heartwood.core.buyPad('trees1'); }); await t.run(600); await t.press('#lgChip'); await t.fits('the Legacy card'); await t.press('#lgGo'); await t.fits('the question before a new camp'); await t.press('#lgNo'); t.same(await S(t, () => Heartwood.core.S.legacy), 0, 'Legacy after Not yet');
      await t.press('#lgGo'); await t.run(700); await t.press('#lgYes'); await t.run(2600); const now = () => S(t, () => { const s = Heartwood.core.S; return [s.legacy, s.seeds, s.prestiges, s.cash < 200 ? 'little' : s.cash, Object.keys(s.pads).length, +Heartwood.core.legacyMult().toFixed(2)]; }); t.same(await now(), [10, 10, 1, 'little', 0, 2], 'Legacy, seeds, new camps, cash, pads, sales times'); await t.load(true); t.same(await now(), [10, 10, 1, 'little', 0, 2], 'after opening the game again');
      const c = await cash(t); await t.press('#lgChip'); await t.press('[data-lup=start]'); t.same(await S(t, () => [Heartwood.core.S.seeds, Heartwood.core.S.legacy]).then(async a => [...a, await cash(t) - c]), [7, 10, 300], 'seeds, Legacy and new cash after buying Head start for 3 seeds');
    },
    'the camp from before starting over can be brought back': async t => {
      await t.press('#play'); await t.eval(() => { const s = Heartwood.core.S; s.cash = 5000; s.life = 7000; s.stats.sold = 1; Heartwood.core.buyPad('trees1'); Heartwood.save(); }); const had = await cash(t); await startOver(t); t.same(await S(t, () => [Heartwood.core.S.cash, Heartwood.core.S.pads]), [0, {}], 'cash and pads after starting over');
      await t.load(true); if (!await t.eval(() => document.querySelector('#title').hidden)) await t.press('#play'); await t.press('#bSet'); await t.press('[data-old]'); await t.run(300); t.same([await cash(t), await S(t, () => Heartwood.core.S.pads.trees1.lv)], [had, 1], 'cash and pads after bringing the old camp back');
    },
    'walking round for the first time never stops the picture': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(500); await links(t);
      await t.eval(() => { Heartwood.core.S.pads.nursery = { lv: 1, paid: 0 }; Heartwood.core.S.sts.saw.inq.push(4, 4, 4); }); // a greenhouse, whose glass is like nothing else in the camp, and the first pile of logs
      for (const [x, z] of [[-20, 6], [12, 0], [0, 12], [0, -12]]) { await at(t, x, z); await t.eval(() => Heartwood.world.snap()); await t.run(300); }
      t.same(await S(t, () => window.__links), 0, 'shaders built after pressing play');
    } },
    'every area\'s ground fades out over its neighbours instead of stopping at a straight line': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(500);
      const r = await t.eval(() => { const s = Heartwood.world.scene, bad = []; let n = 0; HW.DATA.AREAS.forEach(a => { const m = s.getObjectByName('rim-' + a.id), g = s.getObjectByName('ground-' + a.id); if (!m || !g) { bad.push(a.id + ' has no rim'); return; } n++;
        const c = m.geometry.attributes.color, q = m.geometry.attributes.position, wide = []; for (let i = 0; i < c.count; i += 4) { if (c.getW(i) !== 1 || c.getW(i + 3) !== 0) bad.push(a.id + ' does not fade'); wide.push(Math.hypot(q.getX(i + 3) - q.getX(i), q.getZ(i + 3) - q.getZ(i))); }
        if (Math.min(...wide) < 1 || Math.max(...wide) - Math.min(...wide) < 0.5) bad.push(a.id + ' has an even or thin rim'); if (m.position.y !== g.position.y || g.position.y <= -0.02) bad.push(a.id + ' lies at the wrong height'); }); return { n, bad: [...new Set(bad)].join() }; });
      t.same(r, { n: 6, bad: '' }, 'areas with a soft rim');
      const seen = await t.eval(() => ['low', 'high'].map(q => { Heartwood.world.setQuality(q); return HW.DATA.AREAS.filter(a => Heartwood.world.scene.getObjectByName('rim-' + a.id).visible).length; }).join());
      t.same(seen, '0,6', 'soft rims drawn on low and on high quality');
    } },
    'every forklift shares the same three shapes, however often the crew is built again': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      const forks = () => S(t, () => { const seen = new Set(); let n = 0; Heartwood.world.scene.traverse(o => { if (o.userData.seat && o.userData.light) { n++; o.userData.body.children.concat(o.userData.back.children).forEach(m => { if (m.isMesh) seen.add(m.geometry.uuid); }); } }); return { n, ids: [...seen].sort().join() }; });
      await t.eval(() => { const c = Heartwood.core; ['trees1', 'forest', 'workshop', 'cashier', 'hills'].forEach(k => { c.S.pads[k] = { lv: 1, paid: 0 }; }); c.S.pads.fork = { lv: 2, paid: 0 }; c.S.stats.sold = 1; c.load(c.save()); Heartwood.world.resetPeople(); }); await t.run(500);
      const a = await forks(); await t.eval(() => { Heartwood.world.resetPeople(); }); await t.run(500); const b = await forks();
      t.same(a.n, 2, 'forklifts in the yard'); t.same(a.ids.split(',').length, 3, 'shapes for ' + a.n + ' forklifts'); t.same(b, a, 'the same forklifts and shapes after the crew is built again');
    } },
    'a Cmd shortcut does nothing in the game, and no key sticks after it': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.run(300);
      const send = (type, key, code, metaKey) => t.eval(a => { const e = new KeyboardEvent(a[0], { key: a[1], code: a[2], metaKey: !!a[3], bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }, [type, key, code, metaKey]);
      // a Mac: Cmd goes down, a letter goes down, Cmd comes up, and nothing says that the letter was let go
      const cmd = async (key, code) => { await send('keydown', 'Meta', 'MetaLeft', true); const took = await send('keydown', key, code, true); await send('keyup', 'Meta', 'MetaLeft'); return took; };
      const where = () => t.eval(() => { const p = Heartwood.core.S.p; return [p.x, p.z]; }), walked = async () => { await t.run(300); const a = await where(); await t.run(900); const b = await where(); return +Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1); };
      await cmd('c', 'KeyC'); await t.run(300); t.same(await t.eval(() => document.querySelector('#crew').hidden), true, 'Cmd+C opened nothing');
      t.same(await cmd('s', 'KeyS'), false, 'Cmd+S was taken from the browser'); t.same(await walked(), 0, 'steps walked alone after Cmd+S');
      await send('keydown', 'w', 'KeyW'); await t.run(200); await send('keydown', 'Meta', 'MetaLeft', true); await send('keyup', 'Meta', 'MetaLeft'); t.same(await walked(), 0, 'steps walked alone after W and Cmd');
      await send('keydown', 'w', 'KeyW'); t.check(await walked() > 1, 'W no longer walks'); await send('keyup', 'w', 'KeyW');
      await send('keydown', 'c', 'KeyC'); await send('keyup', 'c', 'KeyC'); await t.run(300); t.same(await t.eval(() => document.querySelector('#crew').hidden), false, 'C on its own still opens it');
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
    'the goal card stays clear of the buttons in half a screen': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.page.addStyleTag({ content: '#bCrew{display:grid!important}' });   // the row is widest once there are helpers
      for (const w of [721, 735, 800, 860, 1000]) {
        await t.page.setViewportSize({ width: w, height: 800 }); await t.run(200);
        t.check(await t.eval(() => { const g = document.getElementById('goal'), b = document.getElementById('hTR').getBoundingClientRect(), pad = document.createElement('div'); pad.textContent = 'a longer line of words than any goal has, so that the card is as wide as it can be'; g.appendChild(pad); const r = g.getBoundingClientRect(); pad.remove(); return r.width > 200 && r.right <= b.left - 4; }), 'the goal card reaches the buttons at the top right in a window ' + w + ' wide');
      }
    } },
    'a banner hides neither the stack\'s count nor the boxes along the top': { sizes: ['computer'], test: async t => {
      await t.press('#play'); await t.page.addStyleTag({ content: '#gTwo{display:block!important;min-height:64px}' }); await t.run(300);   // the goal box at its tallest, as on later days
      const now = () => t.eval(() => {
        const box = q => { const e = document.querySelector(q); return e && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect(); };
        const over = (a, b) => !!a && !!b && a.width > 0 && b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const b = box('#banner'), S = Heartwood.core.S, hold = document.querySelector('.slab');
        return { up: document.querySelector('#banner').classList.contains('in'), count: !!hold && hold.getBoundingClientRect().width > 0, on: ['.slab', '#goal', '#hTL', '#hTR', '#hAds'].filter(q => over(b, box(q))).join(), under: Math.round(parseFloat(getComputedStyle(document.body).getPropertyValue('--bnb')) - b.bottom) };
      });
      for (const [w, h] of [[740, 700], [900, 640], [1000, 600], [1102, 602], [1280, 720], [1440, 800]]) {
        await t.page.setViewportSize({ width: w, height: h }); await t.run(300);
        await t.eval(() => { const st = Heartwood.core.S.p.stack; while (st.length < 3) st.push(['log', 'pine', 1]); Heartwood.core.ev.push({ e: 'boatNew' }); });
        await t.until(() => document.querySelector('#banner').classList.contains('in'), 8000); await t.run(700);
        const r = await now(), at = w + ' by ' + h;
        t.check(r.up && r.count, at + ': no banner or no count to look at (' + JSON.stringify(r) + ')');
        t.same(r.on, '', at + ': what the banner lies over');
        t.check(Math.abs(r.under) < 8, at + ': the messages under it start ' + r.under + 'px from its bottom edge');
        await t.run(5000);
        t.same(await t.eval(() => [document.querySelector('#banner').classList.contains('in'), getComputedStyle(document.getElementById('goal')).visibility].join()), 'false,visible', at + ': the goal box is back afterwards');
      }
    } },
  },
  breaks: [
    { name: 'the banner hangs over your head', find: 'max-height:820px){\n  #banner{--bnh:1;', put: 'max-height:420px){\n  #banner{--bnh:1;', test: 'a banner hides neither the stack\'s count nor the boxes along the top' },
    { name: 'the goal card slides under the buttons', find: 'max-width:min(440px,calc(100vw - 456px))', put: 'max-width:min(440px,calc(100vw - 420px))', test: 'the goal card stays clear of the buttons in half a screen' },
    { name: 'an area stops at a straight line', file: 'js/world.js', find: 'rim.name = \'rim-\' + a.id; scene.add(rim);', put: 'scene.add(rim);', test: 'every area\'s ground fades out over its neighbours instead of stopping at a straight line' },
    { name: 'every forklift makes its own shapes', file: 'js/yard.js', find: 'FORK = FORK || forkShapes();', put: 'FORK = forkShapes();', test: 'every forklift shares the same three shapes, however often the crew is built again' },
    { name: 'a Cmd shortcut acts in the game', file: 'js/game.js', find: "if (T.combo(e)) return;", put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a key sticks after Cmd', file: 'js/game.js', find: "T.cmdKey(function () { keys = {}; });", put: '', test: 'a Cmd shortcut does nothing in the game, and no key sticks after it' },
    { name: 'a trackpad swipe leaves the game', file: 'js/game.js', find: ' T.trackpad();', put: '', test: 'a trackpad pinch or sideways swipe over the page stays in the game' },
    { name: 'nothing is made ready before play', file: 'js/game.js', find: '\n  T.warm(THREE, renderer, W.scene, W.camera);', put: '', test: 'walking round for the first time never stops the picture' },
    { name: 'the shadow of a pile is not made ready', file: '../tycoon.js', find: ', new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), 1)]', put: ']', test: 'walking round for the first time never stops the picture' },
    { name: 'planks sell for the price of logs', file: 'js/data.js', find: "name: 'Planks', mult: 3", put: "name: 'Planks', mult: 1", test: 'a tree becomes logs, planks, a sale and cash' },
    { name: 'what is in a pad is lost', file: 'js/core.js', find: 'if (amt > 0) { S.cash -= amt; rec.paid += amt;', put: 'if (amt > 0) { S.cash -= amt;', test: 'a pad takes only its price, keeps part payments, and builds' },
    { name: 'the pad button is dead', file: 'js/game.js', find: "tappable($('padBtn'), act);", put: '', test: 'a pad takes only its price, keeps part payments, and builds', size: 'phone' },
    { name: 'time away has no end', file: 'js/data.js', find: 'cap: 10800,', put: 'cap: 108000,', test: 'helpers earn while the game is closed, for three hours at most' },
    { name: 'a new camp gives no Legacy', file: 'js/core.js', find: 'S.legacy = keep.legacy; S.legacyEver', put: 'S.legacyEver', test: 'a new camp trades everything for Legacy, which stays' },
    { name: 'the old camp is not kept', file: 'js/game.js', find: 'store.shelve(S().life); store.wipe();', put: 'store.wipe();', test: 'the camp from before starting over can be brought back' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'function save() { core.touch(Date.now()); store.save(core.save()); }', put: 'function save() { core.touch(Date.now()); }' },
    { name: 'walking does nothing on a phone', file: 'js/game.js', find: "if (d > 8) { var m = Math.min(1, (d - 8) / 42);", put: 'if (d > 1e9) { var m = 0;', size: 'phone' },
  ],
};
