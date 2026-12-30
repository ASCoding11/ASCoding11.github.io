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
    'a full backpack takes no more, and a bigger one carries more': async t => {
      const pack = () => t.eval(() => [Heartwood.core.S.p.stack.length, Heartwood.core.stackCap()]), full = () => { const c = Heartwood.core; return c.S.p.stack.length >= c.stackCap(); };
      // from pine to pine until nothing more fits
      const fill = async () => { for (let i = 0; i < 40 && !await t.eval(full); i++) { await at(t, ...[TREE, [-6.8, 1.9], [-4.2, 0.3], [-7.2, 4.9]][i % 4]); await t.until(full, 3500); } return pack(); };
      await t.press('#play'); const small = (await pack())[1]; t.same(await fill(), [small, small], 'logs on the back and what it holds'); await at(t, ...TREE); await t.needs(() => Heartwood.core.S.trees[0].st === 0, 20000, 'the tree does not grow back'); const hp = await t.eval(() => Heartwood.core.S.trees[0].hp); await t.run(4000);
      t.same([await pack(), await t.eval(() => [Heartwood.core.S.trees[0].st, Heartwood.core.S.trees[0].hp])], [[small, small], [0, hp]], 'the backpack and the tree after standing by it with a full backpack'); t.check(await t.seen('.slab.max'), 'nothing over your head says that it is full');
      await t.eval(() => { const s = Heartwood.core.S; s.stats.sold = 1; s.cash = 100; }); const price = await t.eval(() => Heartwood.core.padLeft('pack')); await at(t, -4.8, 10.2); await t.run(400); await buy(t); await t.run(900); const big = (await pack())[1]; t.check(big > small, `one level of Backpack made ${small} into ${big}`); t.same(await cash(t), 100 - price, 'the cash after buying it'); t.same(await fill(), [big, big], 'logs on the back and what it holds, one level up');
      await t.eval(() => Heartwood.save()); await t.load(true); t.same(await pack(), [big, big], 'the same after opening the game again');
    },
    'the Oak Forest and the workshop open, and what comes from them sells for more': async t => {
      const east = async () => { await at(t, 9.5, -0.5); await t.key('d', 1200); await t.run(300); return t.eval(() => Heartwood.core.S.p.x); }, worth = it => t.eval(i => Heartwood.core.saleValue(i), it), open = async (id, x, z) => { await t.eval(i => { const c = Heartwood.core; c.S.cash = c.padLeft(i) + 1; }, id); await at(t, x, z); await t.run(400); await buy(t); await t.run(900); t.need(await t.eval(i => Heartwood.core.padLv(i), id) === 1, `the pad “${id}” built nothing`); };
      await t.press('#play'); await t.eval(() => { const c = Heartwood.core; c.S.stats.sold = 1; c.S.tut = 6; c.S.cash = 1e4; c.buyPad('trees1'); c.buyPad('jack1'); }); const shut = await east(); t.check(shut < 12, `the way east is open before the forest is bought: ${shut}`); await open('forest', 10.4, -6.6); const through = await east(); t.check(through > 13, `the forest is bought, and the way east ends at ${through}`);
      await at(t, 17, -3.9); await t.needs(() => Heartwood.core.S.p.stack.length >= 3, 20000, 'standing by an oak brought no logs'); const oak = await t.eval(() => Heartwood.core.S.p.stack[0]), [a, b] = [await worth(oak), await worth(['log', await t.eval(() => HW.DATA.SPECIES.pine.v)])]; t.check(oak[0] === 'log' && a > b * 3, `an oak log is worth ${a}, a pine log ${b}`); await open('workshop', 19, 6.8);
      // three planks sold as they are, and three taken to the workshop first
      const load = () => t.eval(v => { const s = Heartwood.core.S; s.p.stack = [0, 1, 2].map(() => ['plank', v]); s.sts.shop.out = []; s.counter = 0; }, oak[1] * 3), sold = async what => { await t.eval(() => { Heartwood.core.S.mk.stock = []; }); await at(t, ...SELL); await t.needs(() => !Heartwood.core.S.p.stack.length, 90000, `nobody bought the ${what}`); return t.eval(() => Heartwood.core.S.counter); };
      await load(); const planks = await sold('planks'); await load(); await at(t, 15.5, 4); await t.needs(() => !Heartwood.core.S.p.stack.length, 4000, 'the workshop took no planks'); await t.needs(() => Heartwood.core.S.sts.shop.out.length >= 3, 20000, 'the workshop made nothing'); await at(t, 22.5, 4); await t.needs(() => Heartwood.core.S.p.stack.length >= 3, 4000, 'the furniture was not picked up'); t.same(await t.eval(() => Heartwood.core.S.p.stack.map(i => i[0]).join()), 'furn,furn,furn', 'what comes out of the workshop'); const furn = await sold('furniture'); t.check(planks > 0 && furn > planks * 2, `three planks brought ${planks}, the furniture made of three ${furn}`);
    },
    'the crew earns while you do nothing, and a helper who naps wakes when you come': async t => {
      const jack = () => t.eval(() => { const h = Heartwood.core.H[0]; return [h.role, h.slack > 0, [h.x, h.z, h.st, h.sw, h.ct, h.carry.length].join()]; }), woken = () => t.eval(() => Heartwood.core.S.stats.woken), nap = async () => { await t.needs(() => !(Heartwood.core.H[0].slack > 0), 60000, 'the lumberjack never gets up'); await t.eval(() => Heartwood.core.slackNow(0)); await t.needs(() => Heartwood.core.H[0].slack > 0, 1000, 'the lumberjack does not nap'); };
      await t.press('#play'); await t.eval(() => { const c = Heartwood.core; c.S.stats.sold = 1; c.S.tut = 6; c.S.cash = 1e6; ['trees1', 'jack1', 'carry', 'forest', 'cashier'].forEach(id => c.buyPad(id)); c.S.cash = 0; }); await at(t, 0, 5.5); await t.run(300); t.same(await t.eval(() => Heartwood.core.H.map(h => h.role).sort().join()), 'carry,cashier,jack', 'who works here');
      await t.needs(() => Heartwood.core.S.cash > 0, 180000, 'three minutes with a lumberjack, a carrier and a cashier, and no money came in'); t.same(await t.eval(() => [Heartwood.core.S.p.stack.length, Heartwood.core.S.stats.logs]), [0, 0], 'logs you carried yourself');
      await nap(); const n = await woken(), was = await jack(); await t.run(3000); t.same([await jack(), await woken()], [was, n], 'the lumberjack three seconds into a nap, and how many were woken'); await t.eval(() => { const h = Heartwood.core.H[0], p = Heartwood.core.S.p; p.x = h.x + 1; p.z = h.z; p.vx = p.vz = 0; }); await t.run(400); t.same([(await jack())[1], await woken()], [false, n + 1], 'napping, and how many were woken, with you beside them'); await t.run(2000); t.check((await jack())[2] !== was[2], 'awake, and the lumberjack still does nothing');
      await at(t, 0, 5.5); await nap(); await t.needs(() => !(Heartwood.core.H[0].slack > 0), 40000, 'a helper nobody wakes sleeps for ever'); t.same(await woken(), n + 1, 'how many were woken, after one got up alone');
    },
    'the treehouse is built by hand, a few pieces a day, and pays for good': async t => {
      const house = () => t.eval(() => { const c = Heartwood.core; return [c.house.built(), c.house.left()]; }), worth = () => t.eval(() => { const c = Heartwood.core; return c.saleValue(['plank', 3]) / c.badges.mult() / c.legacyMult(); }), DROP = [-29.4, 8.4];
      await t.press('#play'); await t.eval(() => { const c = Heartwood.core; ['trees1', 'jack1', 'forest', 'workshop', 'hills'].forEach(k => { c.S.pads[k] = { lv: 1, paid: 0 }; }); c.S.stats.sold = 1; c.S.tut = 6; c.load(c.save()); }); await t.run(1500); t.same(await house(), [0, 1], 'pieces built, and pieces for today, on the first day'); const w0 = await worth();
      // armfuls of logs to the circle by the tree, until the piece is done
      const armful = () => t.eval(() => { const c = Heartwood.core; c.S.p.stack = Array.from({ length: c.stackCap() }, () => ['log', 1]); }), need = await t.eval(() => { const p = Heartwood.core.house.now(); return [p.k, p.of]; }); t.same(need[0], 'log', 'what the first piece takes'); await at(t, ...DROP); let n = 0; for (; n < 60 && (await house())[0] === 0; n++) { await armful(); await t.until(() => !Heartwood.core.S.p.stack.length || Heartwood.core.house.built() > 0, 4000); }
      t.same(await house(), [1, 0], `pieces built and left after ${n} armfuls for a piece of ${need[1]} logs`); const w1 = await worth(); t.check(w1 > w0, `a plank sold for ${w0} before the first piece and ${w1} after it`); await armful(); const had = await t.eval(() => Heartwood.core.S.p.stack.length); await t.run(2000); t.same([await t.eval(() => Heartwood.core.S.p.stack.length), ...await house()], [had, 1, 0], 'logs on your back, pieces built and left, with nothing more to build today');
      // the next day: a piece to nail, walking from one spot to the next
      await t.eval(() => { const s = Heartwood.core.S; s.p.stack = []; s.th.d -= 1; }); await t.needs(() => Heartwood.core.house.left() > 0, 4000, 'the next day brings no new piece'); t.same(await t.eval(() => Heartwood.core.house.now().job), 'nail', 'the job of the second piece'); for (let i = 0; i < 40 && (await house())[0] === 1; i++) { await at(t, ...await t.eval(() => Heartwood.core.house.spot())); await t.run(1300); } t.same((await house())[0], 2, 'pieces built after going round with the hammer'); const w2 = await worth(); t.check(w2 > w1, `a plank sold for ${w1} with one piece and ${w2} with two`);
      const kept = async words => { t.same((await house())[0], 2, 'pieces built ' + words); const w = await worth(); t.check(Math.abs(w - w2) < w2 * 1e-6, `a plank sold for ${w2} with two pieces, and for ${w} ${words}`); }; await t.eval(() => { Heartwood.core.S.run = Heartwood.core.S.life = 1e6; }); await t.run(600); await t.press('#lgChip'); await t.press('#lgGo'); await t.run(700); await t.press('#lgYes'); await t.run(2600); t.same(await t.eval(() => Heartwood.core.S.prestiges), 1, 'new camps begun'); await kept('in a new camp'); await t.load(true); await kept('after opening the game again');
    },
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
    { name: 'a full backpack goes on chopping', file: 'js/core.js', find: 'if (!busy && P.stack.length < cap) {\n        var sti', put: 'if (!busy) {\n        var sti', test: 'a full backpack takes no more, and a bigger one carries more' },
    { name: 'a Backpack level adds nothing', file: 'js/core.js', find: "D.PLAYER.capPer * padLv('pack')", put: "0 * padLv('pack')", test: 'a full backpack takes no more, and a bigger one carries more' },
    { name: 'what you carry is gone after a reload', file: 'js/core.js', find: 'f.p.stack = items(o.p.stack, stackCap() * full);', put: '', test: 'a full backpack takes no more, and a bigger one carries more' },
    { name: 'the fence stays after buying the forest', file: 'js/core.js', find: 'return !!a && (!a.pad || padDone(a.pad)) &&', put: 'return !!a && !a.pad &&', test: 'the Oak Forest and the workshop open, and what comes from them sells for more' },
    { name: 'oak is worth no more than pine', file: 'js/data.js', find: "name: 'Oak',     hp: 9,   logs: 3, v: 5,", put: "name: 'Oak',     hp: 9,   logs: 3, v: 1,", test: 'the Oak Forest and the workshop open, and what comes from them sells for more' },
    { name: 'furniture sells for the price of planks', file: 'js/data.js', find: "name: 'Furniture', mult: 9", put: "name: 'Furniture', mult: 3", test: 'the Oak Forest and the workshop open, and what comes from them sells for more' },
    { name: 'the cashier leaves the money on the counter', file: 'js/core.js', find: 'if (S.counter > 0) bank(i);', put: '', test: 'the crew earns while you do nothing, and a helper who naps wakes when you come' },
    { name: 'nobody wakes when you come', file: 'js/core.js', find: 'if (dist(S.p.x, S.p.z, h.x, h.z) <= D.SLACK.wakeR)', put: 'if (false)', test: 'the crew earns while you do nothing, and a helper who naps wakes when you come' },
    { name: 'a nap stops no work', file: 'js/core.js', find: 'if (stepSlack(h, dt, i)) continue;', put: 'stepSlack(h, dt, i);', test: 'the crew earns while you do nothing, and a helper who naps wakes when you come' },
    { name: 'the treehouse adds nothing to a sale', file: 'js/core.js', find: ' * core.house.mult()', put: '', test: 'the treehouse is built by hand, a few pieces a day, and pays for good' },
    { name: 'a new day brings no new piece', file: 'js/house.js', find: 's.o += more;', put: '', test: 'the treehouse is built by hand, a few pieces a day, and pays for good' },
    { name: 'a new camp tears the treehouse down', file: 'js/core.js', find: "'jobs', 'th', 'boat', 'far', 'shops', 'bdg'].forEach(function (k) { S[k] = old[k]; });", put: "'jobs', 'boat', 'far', 'shops', 'bdg'].forEach(function (k) { S[k] = old[k]; });", test: 'the treehouse is built by hand, a few pieces a day, and pays for good' },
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
