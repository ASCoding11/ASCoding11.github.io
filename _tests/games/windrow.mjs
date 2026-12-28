// Leaf Sweep
const grab = async t => { if (t.touch) await t.press('#tUse'); else await t.page.mouse.click(683, 384); await t.run(750); };   // (the leaves count as the hand closes on them, 0.6 s after the click)
const info = t => t.eval(() => { const i = WR.test.info(), s = WR.test.state(); return { ...i, left: i.alive[WR.YARD], units: s.bagUnits[WR.YARD] }; }), stand = (t, x, z) => t.eval(([x, z]) => { const p = WR.test.p; p.x = x; p.z = z; p.vx = p.vz = 0; }, [x, z]);
const atBin = async t => { await stand(t, 1.2, 18.2); await t.run(400); }, use = t => (t.touch ? t.press('#tAct') : t.key('e'));
// look down at this leaf from a step away
const lookAt = (t, i) => t.eval(i => { const p = WR.test.p, X = WR.test.ctx.X; p.pitch = -1.1; p.yaw = 0; p.x = X.px[i]; p.z = X.pz[i] + p.eye / Math.tan(1.1); p.vx = p.vz = 0; }, i);
// a player who has had their first acorns, in Gatehouse Court with its gate open and this many acorns
const inCourt = async (t, acorns) => { await t.press('#playBtn'); await t.eval(n => { const s = WR.test.state(); s.seen.intro = 1; s.earned = 60; WR.test.ctx.open(0); s.acorns = n; }, acorns); await t.run(300); };
// this share of a garden's leaves gone (they pay as at a grate), and what is owned afterwards
const cleared = async (t, area, share, acorns) => { await t.eval(([a, share, n]) => { const X = WR.test.ctx.X, from = X.firstOf[a], all = X.counts[a]; for (let i = from; i < from + all && WR.test.ctx.leaves.share(a) < share; i++) X.collect(i, 'test'); if (n != null) WR.test.state().acorns = n; }, [area, share, acorns]); await t.run(300); };
const acorns = t => t.eval(() => Math.round(WR.test.state().acorns * 100) / 100), isOpen = (t, a) => t.eval(a => !!WR.test.state().unlocked[a], a);
// in the shed: buy this, and what it cost by its button
const buy = async (t, id) => { await t.key('Tab'); const price = await t.eval(id => +document.querySelector(`[data-buy=${id}]`).textContent, id), had = await acorns(t); await t.press(`[data-buy=${id}]`); t.same(await acorns(t), had - price, `acorns after buying “${id}” for ${price}`); await t.key('Tab'); await t.page.mouse.move(683, 384); await t.run(300); };
// stand here, looking north and this far down
const face = async (t, x, z, pitch) => { await stand(t, x, z); await t.eval(pitch => { WR.test.p.yaw = 0; WR.test.p.pitch = pitch; }, pitch); await t.run(300); };
// from here, looking this far down, the blower for so long: leaves right in front of you before and after
const blow = async (t, x, z, pitch, ms) => {
  const ahead = () => t.eval(() => { const X = WR.test.ctx.X, p = WR.test.p, a = X.firstOf[0]; let n = 0; for (let i = a; i < a + X.counts[0]; i++) if (X.st[i] !== X.DEAD && Math.abs(X.px[i] - p.x) < .5 && X.pz[i] < p.z - 1.5 && X.pz[i] > p.z - 3) n++; return n; });
  await face(t, x, z, pitch); const a = await ahead(); await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(1500); return [a, await ahead()];
};
// the title, Stories, this one: the page opens again with it
const story = async (t, id) => { await t.press('#storiesBtn'); const again = t.page.waitForEvent('load'); await t.page.click(`[data-story=${id}]`); await t.run(500).catch(() => {}); await again; await t.load(true); t.same(await t.eval(() => WR.test.story()), id, 'the story that opened'); };
const DAMAGED = 'a save with a bad part in it still opens, and keeps the rest';
const GATE = 'a gate needs half of the garden before it and its price, and opens by itself when nothing is left to earn', SHED = 'a bigger sack holds more, bigger handfuls pick up more, and rich compost pays more', BLOW = 'the blower drives leaves along, and a yellow grate pays for them at once', FEET = 'the blower moves the leaves you look at, near ones too', STORY = 'another story is another garden with a save of its own',
  WEEK = 'the weekly garden is the same for everybody, starts fresh each week, and a cleared one is kept', NET = 'the brook carries leaves into its net, a full one takes no more, and emptying it pays';

export default {
  ready: () => window.WR && WR.test,
  start: t => t.press('#playBtn'),
  playing: () => WR.test.info().playing, now: () => { const s = WR.test.state(), p = WR.test.p; return [s.secs.toFixed(2), p.x.toFixed(2), p.z.toFixed(2), WR.test.info().alive[WR.YARD]]; },
  play: async t => { await t.eval(() => { WR.test.p.pitch = -0.9; }); for (let i = 0; i < 4; i++) await grab(t); if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 700); } else await t.key('w', 700); await grab(t); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => !WR.test.info().playing && !document.querySelector('#pause').hidden, resume: t => t.press('#resumeBtn'),
  more: async t => { await t.run(400); await grab(t); },
  // Settings, Start the gardens over: the page opens again by itself
  restart: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pSet'); await t.fits('settings'); await Promise.all([t.page.waitForEvent('load'), t.touch ? t.page.tap('#sReset') : t.page.click('#sReset')]); await t.load(true); await t.press('#playBtn'); },
  fresh: () => { const s = WR.test.state(), i = WR.test.info(); return s.acorns === 0 && s.bagFill === 0 && i.alive[WR.YARD] === WR.test.ctx.X.counts[WR.YARD]; },
  toSave: async t => { await t.eval(() => { WR.test.p.pitch = -0.9; }); for (let i = 0; i < 4; i++) await grab(t); await atBin(t); await use(t); await t.run(300); },
  saves: ['windrow:v1'], saved: () => { const s = JSON.parse(localStorage['windrow:v1']); return [s.acorns, s.up, s.unlocked, s.bagFill, WR.test.info().alive]; },

  rules: {
    'one handful a click, and the bin pays for it': async t => {
      await t.press('#playBtn'); await t.eval(() => { WR.test.p.pitch = -0.9; }); await t.run(200); const a = await info(t); await grab(t); const b = await info(t); t.check(b.left < a.left && b.bag > 0, `one click: leaves in the yard ${a.left} to ${b.left}, sack ${b.bag}`);
      await t.page.mouse.down(); await t.run(1500); await t.page.mouse.up(); const c = await info(t); await t.run(400); t.check(c.left < b.left && a.left - c.left <= (a.left - b.left) * 6 + 6, `holding the button took ${b.left - c.left} leaves, one click took ${a.left - b.left}`); await t.page.mouse.down(); await t.run(700); const d = await info(t); await t.run(1200); t.same((await info(t)).left, d.left, 'leaves left after holding the button longer'); await t.page.mouse.up();
      await atBin(t); const e = await info(t); t.same(e.prompt, 'Empty your sack', 'the prompt at the bin'); await t.key('e'); const f = await info(t); t.same([f.bag, +f.acorns.toFixed(4)], [0, +e.units.toFixed(4)], 'the sack and the acorns after emptying it'); t.check(e.units > 0, 'nothing was in the sack');
    },
    'every glove has its shape once play starts': async t => {
      await t.press('#playBtn'); await t.run(300); const n = await t.eval(() => WR.HANDS.map(h => { const g = h.mesh.geometry, c = g.attributes.position.count; return [h.pose, c, ...(g.morphAttributes.position || []).map(a => a.count === c)]; }));
      t.check(n.length > 3 && n.every(h => h[1] > 50 && !h.includes(false)), `gloves and sleeves with no shape: ${JSON.stringify(n)}`); t.check(n.some(h => h.length === 4), 'no glove can close');
    },
    'a full sack takes no more, and pays a fifth extra': async t => {
      await t.press('#playBtn'); await t.eval(() => { const s = WR.test.state(); s.seen.intro = 1; s.bagFill = 30; s.bagUnits[WR.YARD] = 20; WR.test.p.pitch = -0.9; }); await t.run(300); const a = await info(t); await grab(t); const b = await info(t); t.same([b.left, b.bag], [a.left, 30], 'leaves on the ground and in a full sack after a click'); t.same(await t.text('#hint'), 'Your sack is full: empty it in the bin', 'the hint');
      await atBin(t); await grab(t); const c = await info(t); t.same([c.bag, c.acorns], [0, 24], 'the sack and the acorns after a click at the bin (20, and a fifth more)');
    },
    'the shed sells the rake for 50 acorns, for good': async t => {
      await t.press('#playBtn'); await t.eval(() => { const s = WR.test.state(); s.earned = 60; s.seen.intro = 1; WR.test.give(60); }); await t.run(300); await t.key('Tab'); t.same(await t.eval(() => [...document.querySelectorAll('[data-buy]')].map(b => [b.dataset.buy, b.disabled])), [['hands', false], ['sack', false], ['rake', false]], 'what the shed sells at first'); await t.press('[data-buy=rake]');
      t.same(await t.eval(() => [WR.test.state().acorns, WR.test.state().up.rake, WR.test.state().tool]), [10, 1, 1], 'acorns left, rakes, and the tool in hand'); t.same(await t.eval(() => document.querySelector('[data-buy=hands]').disabled), true, 'whether an upgrade for 20 is locked with 10 acorns'); await t.load(true); t.same(await t.eval(() => [WR.test.state().acorns, WR.test.state().up.rake]), [10, 1], 'after opening the game again');
      await t.press('#playBtn'); await t.eval(() => { WR.test.p.pitch = -0.7; }); const x = () => t.eval(() => { const X = WR.test.ctx.X; let n = 0; for (let i = X.firstOf[WR.YARD]; i < X.firstOf[WR.YARD] + X.counts[WR.YARD]; i++) if (X.isAwake(i)) n++; return n; }); await t.run(300); t.same(await x(), 0, 'leaves moving before raking'); await t.page.mouse.down(); await t.run(900); const n = await x(); await t.page.mouse.up(); t.check(n > 3, `the rake moved ${n} leaves`);
    },
    'the last leaf clears the yard, pays 30 and opens the next garden': async t => {
      await t.press('#playBtn'); await t.run(200);
      // all but two leaves have been paid for already
      const two = await t.eval(() => { const X = WR.test.ctx.X, a = X.firstOf[WR.YARD], n = X.counts[WR.YARD], ok = []; for (let i = a; i < a + n; i++) if (ok.length < 2 && Math.abs(X.px[i]) < 2 && X.pz[i] > 19 && X.pz[i] < 20.5) ok.push(i); for (let i = a; i < a + n; i++) if (!ok.includes(i)) X.collect(i, 'test'); return ok; }); t.need(two.length === 2, 'no two leaves in the middle of the yard');
      await t.run(300); t.same(await t.text('#arLeft'), '2 leaves left', 'leaves left on screen'); for (const i of two) { await lookAt(t, i); await t.run(100); await grab(t); } await t.run(500); t.same((await info(t)).left, 0, 'leaves left'); t.same(await t.eval(() => WR.test.state().unlocked[0]), 0, 'the next garden before the sack is emptied');
      await atBin(t); await use(t); await t.run(500); t.same(await t.eval(() => { const s = WR.test.state(); return [s.done[WR.YARD], s.unlocked[0], Math.round(s.acorns * 100) / 100]; }), [1, 1, 150], 'yard clear, next garden open, acorns (the yard’s 120 and 30 for finishing)');
      await t.load(true); t.same(await t.eval(() => { const s = WR.test.state(); return [s.done[WR.YARD], s.unlocked[0], Math.round(s.acorns), WR.test.info().alive[WR.YARD]]; }), [1, 1, 150, 0], 'after opening the game again'); await t.press('#playBtn'); await stand(t, 0, 17.2); await t.run(1500); await t.key('w', 900); t.check(await t.eval(() => WR.test.p.z < 15.5), 'the open gate can’t be walked through');
    },
    [GATE]: async t => {
      const [price, dearer] = await t.eval(() => [WR.AREAS[1].cost, WR.AREAS[2].cost]); await inCourt(t, 0); await stand(t, 0, 1.2); await t.eval(() => { WR.test.p.yaw = 0; });
      const tries = async (share, n, words, opens) => { await cleared(t, 0, share, n); await t.key('e'); await t.run(300); t.same(await isOpen(t, 1), opens, `the gate to the next garden after E, with ${words}`); };
      await tries(.4, price + 5, 'the price but less than half of the court clear', false); await tries(.55, price - 1, 'half of the court clear but one acorn too few', false); await tries(.55, price + 5, 'both', true); t.same(await acorns(t), 5, 'the acorns left'); await t.run(1500); await t.key('w', 1200); t.check(await t.eval(() => WR.test.p.z < -1.5), 'the gate that was paid for can’t be walked through');
      await t.load(true); t.same([await isOpen(t, 1), await acorns(t)], [true, 5], 'the gate open, and the acorns, after opening the game again');
      // every leaf that can be reached is gone: with the price of the next gate it stays the player's choice, without it the gate opens
      await t.press('#playBtn'); for (const a of [5, 0, 1]) await cleared(t, a, 1); await t.run(500); t.same(await t.eval(() => [5, 0, 1].map(a => WR.test.state().done[a])), [1, 1, 1], 'the three gardens clear'); const shut = await t.eval(() => WR.AREAS.map((a, i) => i).filter(i => !WR.test.state().unlocked[i]));
      await t.eval(n => { WR.test.state().acorns = n; }, dearer); await t.run(5000); t.same(await t.eval(l => l.filter(i => WR.test.state().unlocked[i]), shut), [], 'gates that opened by themselves with the price in hand'); await t.eval(() => { WR.test.state().acorns = 10; }); await t.run(3000); t.same(await t.eval(l => l.filter(i => WR.test.state().unlocked[i]), shut), [2], 'gates that opened by themselves with ten acorns and nothing left to earn'); t.same(await acorns(t), 10, 'acorns after that');
    },
    [SHED]: async t => {
      await inCourt(t, 1000); const click = async z => { let n = 0; for (const x of [-2, 0, 2]) { await face(t, x, z, -.9); const a = await info(t); await grab(t); n += a.left - (await info(t)).left; } return n; };
      const room = async () => +(await t.text('#bagN')).split('/')[1], few = await click(21), small = await room(); await buy(t, 'hands'); await buy(t, 'hands'); const more = await click(19); t.check(few > 0 && more > few * 2, `three clicks picked up ${few} leaves, with two steps of bigger handfuls ${more}`);
      await buy(t, 'sack'); const big = await room(); t.check(big > small, `the sack held ${small}, a bigger one ${big}`); await t.eval(n => { WR.test.state().bagFill = n; }, small); await face(t, -1, 22.2, -.9); await grab(t); t.check((await info(t)).bag > small, 'the bigger sack takes no more than the first');
      const pays = async () => { await t.eval(() => { const s = WR.test.state(); s.bagFill = 10; s.bagUnits.fill(0); s.bagUnits[WR.YARD] = 20; }); await atBin(t); const a = await acorns(t); await t.key('e'); return await acorns(t) - a; }, plain = await pays(); await buy(t, 'rake'); await buy(t, 'value'); const rich = await pays(); t.check(plain > 0 && rich > plain * 1.1, `the same sack paid ${plain.toFixed(1)}, with rich compost ${rich.toFixed(1)}`);
      const up = () => t.eval(() => { const s = WR.test.state(); return [s.up.hands, s.up.sack, s.up.value, Math.round(s.acorns)]; }), had = await up(); t.same(had.slice(0, 3), [2, 1, 1], 'steps bought'); await t.load(true); t.same(await up(), had, 'the same after opening the game again');
    },
    [BLOW]: async t => {
      await inCourt(t, 1000); await buy(t, 'blower'); t.same(await t.eval(() => WR.test.state().tool), 2, 'the tool in hand after buying the blower');
      const court = async () => { const i = await info(t); return [i.alive[0], i.bag, i.acorns]; }, a = await court(), [near, left] = await blow(t, -4, 13, -.15, 1500); t.check(near > 10 && left < near / 2, `leaves in front of the blower: ${near}, and after a second and a half ${left}`); t.same(await court(), a, 'leaves in the court, the sack and the acorns after blowing leaves along');
      const at = await t.eval(() => { const c = WR.CHUTES.find(c => c.kind === 'chute' && WR.areaOf[WR.cellOf(c.x, c.z)] === 0); return c && [c.x, c.z]; }); t.need(at, 'no grate in the court'); await blow(t, at[0], at[1] + 4.4, -.15, 3000); const b = await court(); t.check(b[0] < a[0] - 5, `${a[0] - b[0]} leaves went down the grate in front of the blower`); t.check(b[1] === 0 && b[2] > a[2], `the sack holds ${b[1]}, and they paid ${(b[2] - a[2]).toFixed(2)} acorns`);
    },
    [FEET]: async t => { await inCourt(t, 1000); await buy(t, 'blower'); const [near, left] = await blow(t, -4, 13, -.6, 1500); t.check(near > 10 && left < near * .8, `looking down at the leaves two metres away, the blower moves none of them: ${near} before, ${left} after`); },
    [STORY]: async t => {
      t.same(await t.seen('#storiesBtn'), false, 'whether Stories is there before the yard is clear'); await inCourt(t, 40); await t.eval(() => { WR.test.state().done[WR.YARD] = 1; WR.test.save(); }); await t.load(true); const main = () => t.eval(() => { const s = WR.test.state(); return [s.acorns, s.done, s.unlocked, s.bagFill, WR.test.info().alive]; }), was = await main();
      await story(t, 'farm'); t.same(await t.eval(() => [WR.test.state().acorns, WR.test.state().up.rake, WR.test.state().tool]), [0, 1, 1], 'acorns, rakes and the tool in hand in a new story'); await t.press('#playBtn'); await t.key('1'); await t.eval(() => { WR.test.p.pitch = -.9; }); await t.run(200); for (let i = 0; i < 3; i++) await grab(t); const farm = () => t.eval(() => { const s = WR.test.state(); return [s.acorns, s.bagFill, WR.test.info().alive]; });
      await t.key('Escape'); await t.press('#pTitle'); const had = await farm(); t.check(had[1] > 0, 'nothing was picked up in the new story'); await story(t, 'main'); t.same(await main(), was, 'the Walled Gardens after another story'); await story(t, 'farm'); t.same(await farm(), had, 'the other story after the Walled Gardens'); await t.load(); t.same([await t.eval(() => WR.test.story()), await farm()], ['farm', had], 'the story that opens from the plain address, and what is in it');
    },
    [DAMAGED]: async t => {
      // (the page that is closing must not save over the damaged save)
      const open = async (key, o) => { await t.eval(([key, o]) => { localStorage[key] = JSON.stringify({ v: 1, ...o }); Storage.prototype.setItem = () => {}; }, [key, o]); await t.load(true); return t.eval(() => { const s = WR.test.state(); return { acorns: s.acorns, earned: s.earned, up: [s.up.sack, s.up.hands, s.up.rake, s.up.shoes], open: s.unlocked, done: s.done, set: [s.set.sens, s.set.vol, s.set.inv], tool: s.tool, nets: s.nets, wind: s.story && [s.story.wk, typeof s.story.said, typeof (s.story.wc || {}).b] }; }); };
      const start = await t.eval(() => WR.test.state().unlocked), first = [1, ...start.slice(1)], plays = async () => { await t.press('#playBtn'); await t.run(600); t.check(await t.eval(() => { const p = WR.test.p; return isFinite(p.x + p.z + p.yaw + p.y); }), 'the player is nowhere'); };
      let s = await open('windrow:v1', { acorns: 123, earned: 'x', up: { sack: 2, hands: 'x', rake: 1, shoes: 99 }, unlocked: [1, 'x'], done: 3, set: { sens: 2, vol: 'x', inv: 7, q: 'odd' }, seen: 5, rewards: [1], pos: 3, leaves: 7, leafMul: 24, tool: 1, bagUnits: [null] });
      t.same([s.acorns, s.earned, s.up, s.open, s.done, s.set, s.tool], [123, 0, [2, 0, 1, 3], first, start.map(() => 0), [2, 0.7, false], 1], 'acorns, earned, upgrades (sack, handfuls, rake, boots), gates, gardens cleared, settings and tool'); await plays();
      s = await open('windrow:v1', { acorns: 40, up: [3], unlocked: { a: 1 }, set: 'x', seen: [1], pos: { x: 'a', z: 1, yaw: 0 }, leaves: {}, tool: 1.5 }); t.same([s.acorns, s.up, s.open, s.set, s.tool], [40, [0, 0, 0, 0], start, [1, 0.7, false], 0], 'the same with lists where there should be parts');
      await t.eval(() => { localStorage['windrow:story'] = 'gull'; });
      s = await open('windrow:v1:gull', { acorns: 50, up: { rake: 1 }, tool: 1, nets: 3, story: { v: 1, wk: 'x', wt: null, said: 3, hs: 5, wc: { c: 9 } } }); t.same([s.acorns, s.up[2], s.tool, s.wind], [50, 1, 1, [0, 'object', 'number']], "a story's acorns, rake, tool and wind"); t.check(s.nets.every(x => x === null || (x.n === 0 && x.u.length === s.open.length)), `the nets: ${JSON.stringify(s.nets)}`); await plays();
      s = await open('windrow:v1:gull', { acorns: 50, up: 'x', tool: 'x' }); t.same([s.acorns, s.up[2], s.tool], [50, 1, 1], 'the rake every story starts with, when the upgrades are damaged');
      s = await open('windrow:v1:gull', { acorns: 50, up: { rake: 'x', sack: 2 }, tool: 1 }); t.same([s.up[0], s.up[2], s.tool], [2, 1, 1], 'the same when only the rake is damaged');
    },
    'a clear garden gives its reward: Shift does nothing until the court is clear, then it sprints': async t => {
      await inCourt(t, 0); const walked = async key => { await stand(t, -4, 13); await t.eval(() => { WR.test.p.yaw = 0; }); if (key) await t.page.keyboard.down(key); await t.run(100); const at = () => t.eval(() => [WR.test.p.x, WR.test.p.z]); const [x, z] = await at(); await t.key('w', 1000); if (key) await t.page.keyboard.up(key); const [u, v] = await at(); return Math.hypot(u - x, v - z); };
      const plain = await walked(), early = await walked('Shift'); t.check(plain > 3 && Math.abs(early - plain) < 0.1, `metres walked in a second before the court is clear: ${plain.toFixed(2)}, with Shift ${early.toFixed(2)}`);
      await cleared(t, 0, 1); await t.run(500); const late = await walked('Shift'); t.check(late > plain * 1.4, `and once it is clear: ${late.toFixed(2)} with Shift`); t.check(Math.abs(await walked() - plain) < 0.1, 'walking without Shift is not what it was'); await t.key('Escape');
      await t.load(true); await t.press('#playBtn'); const again = await walked('Shift'); t.check(again > plain * 1.4, `after opening the game again: ${again.toFixed(2)} with Shift`);
    },
    'fewer leaves for a slow computer keep what is cleared, what is in the sack and what a garden pays': async t => {
      await inCourt(t, 0); const at = () => t.eval(() => { const s = WR.test.state(), l = WR.test.ctx.leaves; return { n: l.counts[0], share: l.share(0) * 100, bag: +s.bagFill.toFixed(2), units: +s.bagUnits.reduce((a, b) => a + b, 0).toFixed(2), acorns: s.acorns }; });
      await t.eval(() => { WR.test.p.pitch = -.9; }); for (const x of [-2, 0, 2]) { await face(t, x, 21, -.9); await grab(t); } await cleared(t, 0, .4); const a = await at(); t.check(a.bag > 0 && a.acorns > 0 && a.share >= 40, `before the change: ${JSON.stringify(a)}`);
      const set = async q => { await t.key('Escape'); await t.press('#pSet'); await t.page.selectOption('#sQ', q); await t.run(300); await t.key('Escape'); await t.press('#resumeBtn'); await t.run(300); }, same = o => [o.bag, o.units, o.acorns]; await set('low'); const b = await at(); t.check(b.n < a.n * .8, `leaves in the court: ${a.n}, and on Low ${b.n}`); t.check(Math.abs(b.share - a.share) < 3, `the court was ${a.share.toFixed(1)}% clear, on Low ${b.share.toFixed(1)}%`); t.same(same(b), same(a), 'the sack (how full, worth) and the acorns on Low');   // (which leaves stay is drawn leaf by leaf, so the percent moves a little)
      await t.load(true); const c = await at(); t.same([c.n, c.share.toFixed(2), ...same(c)], [b.n, b.share.toFixed(2), ...same(b)], 'the same after opening the game again'); await t.press('#playBtn'); const bonus = await t.eval(() => WR.AREAS[0].bonus), part = await t.eval(() => WR.test.ctx.leaves.alive[0] / WR.test.ctx.leaves.counts[0]), had = await acorns(t); await cleared(t, 0, 1); await t.run(500);
      const rest = await acorns(t) - had - bonus, want = await t.eval(part => WR.AREAS[0].units * part, part); t.check(Math.abs(rest - want) < 1, `the rest of the court paid ${rest.toFixed(1)} acorns on Low, not ${want.toFixed(1)}`);
    },
    [WEEK]: { spec: { query: '?story=weekly&wk=60' }, test: async t => {
      const garden = () => t.eval(() => JSON.stringify([WR.AREAS.map(a => [a.name, a.x0, a.x1, a.z0, a.z1, a.cost]), WR.BINS, WR.GATES.map(g => [g.x, g.z]), WR.test.info().alive])), st = () => t.eval(() => { const s = WR.test.state(); return [s.acorns, s.done, s.unlocked]; }), record = () => t.eval(() => JSON.parse(localStorage['windrow:weekly'] || 'null'));
      const a = await garden(), first = await st(); await t.press('#playBtn'); await t.eval(() => { WR.test.state().acorns = 50; }); await t.key('Escape'); await t.page.addInitScript(() => { for (let i = 0; i < 99; i++) Math.random(); });   // (somebody with other luck, from here on)
      await t.load(true); t.check(await garden() === a, 'somebody with other luck has another garden in the same week'); t.same((await st())[0], 50, 'the acorns of this week after opening the game again');
      t.url = t.url.replace('wk=60', 'wk=61'); await t.load(); t.check(await garden() !== a, 'the next week has the same garden'); t.same(await st(), first, 'acorns, gardens clear and gates open at the start of the next week'); t.same(await record(), null, 'weeks cleared before any was');
      await t.press('#playBtn'); for (let i = 0; i < first[1].length; i++) { await t.eval(i => WR.test.ctx.open(i), i); await cleared(t, i, 1); } await t.run(500); const r = await record(); t.same([r && r.w, r && r.n, r && r.t > 0], [61, 1, true], 'the week that was cleared, how many so far, and whether its time was kept');
      t.url = t.url.replace('wk=61', 'wk=62'); await t.load(); t.same([await st(), await record()], [first, r], 'the week after that: a fresh start, and the record');
    } },
    [NET]: { spec: { query: '?story=brook' }, test: async t => {
      const net = () => t.eval(() => { const s = WR.test.state(), n = s.nets[1]; return { n: n.n, worth: n.u.reduce((a, b) => a + b, 0), cap: WR.CHUTES[1].cap, left: WR.test.info().alive[1] }; });
      await t.press('#playBtn'); const a = await net(); t.need(await t.until(() => WR.test.state().nets[1].n >= WR.CHUTES[1].cap, 120000), `two minutes of running water, and the net holds ${(await net()).n} of ${a.cap}`); const b = await net(); t.same(a.left - b.left, b.n, 'leaves gone from the bank, and leaves in the net');
      // (it is full: the leaves that still come down the brook have to wait)
      await t.run(6000); const c = await net(); t.same([c.n, c.left], [b.cap, b.left], 'leaves in the full net and on the bank six seconds later'); await t.eval(() => WR.test.ctx.open(1));
      const spot = await t.eval(() => { const c = WR.CHUTES[1]; for (let r = 1.2; r < 2.4; r += .2) for (let i = 0; i < 24; i++) { const x = c.x + Math.cos(i * Math.PI / 12) * r, z = c.z + Math.sin(i * Math.PI / 12) * r; if ([[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].every(([u, v]) => !WR.solidAt(x + u, z + v))) return [x, z]; } }); t.need(spot, 'nowhere to stand by the net');
      await stand(t, ...spot); await t.run(400); const had = await acorns(t); await t.key('e'); const d = await net(); t.check(d.n < 20 && b.worth > 5, `the net after E: ${d.n} leaves (it held ${b.n}, worth ${b.worth.toFixed(1)})`); t.check(Math.abs(await acorns(t) - had - b.worth) < 0.5, `the net was worth ${b.worth.toFixed(1)} and paid ${(await acorns(t) - had).toFixed(1)}`);
      await t.needs(() => WR.test.state().nets[1].n > 10, 20000, 'the emptied net takes no more leaves'); await t.key('Escape'); const e = [(await net()).n, await acorns(t)]; await t.load(true); t.same([(await net()).n, await acorns(t)], e, 'leaves in the net and acorns after opening the game again');
    } },
  },
  breaks: [
    { name: 'a bad part of a save is kept', file: 'js/game.js', find: 'if (!kind(state[k], raw[k])) state[k] = f[k]; else if', put: 'if', test: DAMAGED },
    { name: 'a bad part of a save wipes the rest', file: 'js/game.js', find: 'if (!kind(state[k], raw[k])) state[k] = f[k]; else', put: 'if (raw[k] != null && !kind(f[k], raw[k])) throw 0; else', test: DAMAGED },
    { name: "a damaged save takes a story's first rake", file: 'js/game.js', find: "if (STORY !== 'main') applyStart(f);", put: '', test: DAMAGED },
    { name: 'a bad upgrade level of a save is kept', file: 'js/game.js', find: 'state.up[k] = level(k, state.up[k], f.up[k]);', put: 'state.up[k] = state.up[k] || 0;', test: DAMAGED },
    { name: 'a bad gate in a save is kept', file: 'js/game.js', find: 'if (!kind(0, list[i0])) list[i0] = start[i0];', put: 'if (list[i0] == null) list[i0] = start[i0];', test: DAMAGED },
    { name: "a story's bad wind in a save is kept", file: 'js/story-gull.js', find: "if (!(typeof s.wk === 'number' && s.wk >= 0)) s.wk = 0;", put: '', test: DAMAGED },
    { name: 'the blower does nothing near your feet', file: 'js/game.js', find: 'dx /= bl; by /= bl; dz /= bl;', put: '', test: FEET },
    { name: 'the bin pays nothing', file: 'js/game.js', find: 'var amt = pay(units, full ? 1.2 : 1);', put: 'var amt = 0;', test: 'one handful a click, and the bin pays for it' },
    { name: 'holding the button keeps grabbing', file: 'js/game.js', find: 'if (grabQ && grabT <= 0) {', put: 'if ((grabQ || mouseUse) && grabT <= 0) {', test: 'one handful a click, and the bin pays for it' },
    { name: 'the sack is never full', file: 'js/game.js', find: 'room = Math.floor((cap - state.bagFill - leaves.coming()) / per + 1e-6);', put: 'room = 99;', test: 'a full sack takes no more, and pays a fifth extra' },
    { name: 'the shed charges nothing', file: 'js/game.js', find: 'state.acorns -= c; state.up[id]++;', put: 'state.up[id]++;', test: 'the shed sells the rake for 50 acorns, for good' },
    { name: 'the next gate stays shut', file: 'js/game.js', find: 'var o2 = a.opens; state.unlocked[o2] = 1; WR.openGate(o2);', put: 'var o2 = a.opens;', test: 'the last leaf clears the yard, pays 30 and opens the next garden' },
    { name: 'a gate asks for nothing of the garden before it', file: 'js/game.js', find: 'a.need && leaves.share(a.need[0]) < a.need[1]', put: 'false', test: GATE },
    { name: 'a gate opens for too few acorns', file: 'js/game.js', find: 'state.acorns < a.cost', put: 'false', test: GATE },
    { name: 'a gate costs nothing', file: 'js/game.js', find: 'state.acorns -= a.cost; state.unlocked[ai] = 1;', put: 'state.unlocked[ai] = 1;', test: GATE },
    { name: 'a player with nothing left to earn is stuck', file: 'js/game.js', find: 'openFree(best, true);', put: '', test: GATE },
    { name: 'gates open by themselves for a player who can pay', file: 'js/game.js', find: 'if ((a.cost || 0) <= state.acorns) return;', put: '', test: GATE },
    { name: 'bigger handfuls pick up no more', file: 'js/game.js', find: 'var reach = GRAB_R[state.up.hands]', put: 'var reach = GRAB_R[0]', test: SHED },
    { name: 'a bigger sack holds no more', file: 'js/game.js', find: 'cap = SACK[state.up.sack];\n    bagPos', put: 'cap = SACK[0];\n    bagPos', test: SHED },
    { name: 'rich compost pays the same', file: 'js/game.js', find: '(1 + 0.15 * state.up.value)', put: '1', test: SHED },
    { name: 'the blower has no wind', file: 'js/leaves.js', find: 'this.blow = function (ox, oy, oz, dx, dy, dz, range, half, power, dt) {', put: 'this.blow = function () { return 0;', test: BLOW },
    { name: 'a grate pays nothing', file: 'js/game.js', find: "how === 'chute') { pay(w, 1);", put: "how === 'chute') {", test: BLOW },
    { name: 'the stories share one save', file: 'js/world.js', find: "'windrow:v1:' + id", put: "'windrow:v1'", test: STORY },
    { name: 'the story picked last is forgotten', file: 'js/game.js', find: 'localStorage.setItem(WR.STORY_KEY, id);', put: '', test: STORY },
    { name: 'nothing is saved', file: 'js/game.js', find: 'try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}\n    dirty = false;', put: 'dirty = false;' },
    { name: 'the pause does not stop the garden', file: 'js/game.js', find: 'function playing() { return inGame && !ov.length; }', put: 'function playing() { return inGame; }' },
    { name: 'the picking glove is never shaped', file: 'js/hands.js', find: 'JOBS.push(function () { closing(g, open);', put: 'JOBS.push(function () {', test: 'every glove has its shape once play starts' },
    { name: 'a file is missing', find: 'js/hands.js', put: 'js/hand.js' },
    { name: 'a clear garden gives nothing', file: 'js/game.js', find: 'state.rewards[a.reward] = 1; acDirty', put: 'acDirty', test: 'a clear garden gives its reward: Shift does nothing until the court is clear, then it sprints' },
    { name: 'everybody can sprint from the start', file: 'js/game.js', find: 'var sprint = !!state.rewards.sprint && !kneeling', put: 'var sprint = !kneeling', test: 'a clear garden gives its reward: Shift does nothing until the court is clear, then it sprints' },
    { name: 'other graphics bring the leaves back', file: 'js/game.js', find: 'state.gone = A.map(function (a, i) { return leaves.share(i); }); carry', put: 'state.gone = A.map(function () { return 0; }); carry', test: 'fewer leaves for a slow computer keep what is cleared, what is in the sack and what a garden pays' },
    { name: 'fewer leaves pay less', file: 'js/leaves.js', find: 'return a.units / counts[i]; });', put: 'return a.units / (open[i] * 24 * (a.dense || 1)); });', test: 'fewer leaves for a slow computer keep what is cleared, what is in the sack and what a garden pays' },
    { name: 'last week is still there on Monday', file: 'js/story-weekly.js', find: 'if (old && !(old.story && old.story.week === WEEK)) localStorage.removeItem(KEY);', put: '', test: WEEK },
    { name: 'everybody has another weekly garden', file: 'js/story-weekly.js', find: 'var r = rng(Math.imul(WEEK + 1, 2654435761) ^ 0x5eed);', put: 'var r = Math.random;', test: WEEK },
    { name: 'a cleared week is not counted', file: 'js/story-weekly.js', find: 'o.n = (o.n | 0) + 1;', put: '', test: WEEK },
    { name: 'a net is never full', file: 'js/leaves.js', find: "if (d.kind !== 'net' || !d.cap) return true;", put: 'return true;', test: NET },
    { name: 'a net pays nothing', file: 'js/game.js', find: 'var amt = pay(units, 1); Au.bin();', put: 'var amt = 0; Au.bin();', test: NET },
    { name: 'an emptied net stays shut', file: 'js/leaves.js', find: 'this.emptyNet = function (k) { if (netH[k]) {', put: 'this.emptyNet = function (k) { if (false) {', test: NET },
  ],
};
