// Leaf Sweep
const grab = async t => { if (t.touch) await t.press('#tUse'); else await t.page.mouse.click(683, 384); await t.run(350); };
const info = t => t.eval(() => { const i = WR.test.info(), s = WR.test.state(); return { ...i, left: i.alive[WR.YARD], units: s.bagUnits[WR.YARD] }; }), stand = (t, x, z) => t.eval(([x, z]) => { const p = WR.test.p; p.x = x; p.z = z; p.vx = p.vz = 0; }, [x, z]);
const atBin = async t => { await stand(t, 1.2, 18.2); await t.run(400); }, use = t => (t.touch ? t.press('#tAct') : t.key('e'));
// look down at this leaf from a step away
const lookAt = (t, i) => t.eval(i => { const p = WR.test.p, X = WR.test.ctx.X; p.pitch = -1.1; p.yaw = 0; p.x = X.px[i]; p.z = X.pz[i] + p.eye / Math.tan(1.1); p.vx = p.vz = 0; }, i);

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
      await t.page.mouse.down(); await t.run(1500); await t.page.mouse.up(); const c = await info(t); await t.run(400); t.check(c.left < b.left && a.left - c.left <= (a.left - b.left) * 6 + 6, `holding the button took ${b.left - c.left} leaves, one click took ${a.left - b.left}`); await t.page.mouse.down(); await t.run(400); const d = await info(t); await t.run(1200); t.same((await info(t)).left, d.left, 'leaves left after holding the button longer'); await t.page.mouse.up();
      await atBin(t); const e = await info(t); t.same(e.prompt, 'Empty your sack', 'the prompt at the bin'); await t.key('e'); const f = await info(t); t.same([f.bag, +f.acorns.toFixed(4)], [0, +e.units.toFixed(4)], 'the sack and the acorns after emptying it'); t.check(e.units > 0, 'nothing was in the sack');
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
      await t.run(300); t.same(await t.text('#arLeft'), '2 leaves left', 'leaves left on screen'); for (const i of two) { await lookAt(t, i); await t.run(100); await grab(t); } t.same((await info(t)).left, 0, 'leaves left'); t.same(await t.eval(() => WR.test.state().unlocked[0]), 0, 'the next garden before the sack is emptied');
      await atBin(t); await use(t); await t.run(500); t.same(await t.eval(() => { const s = WR.test.state(); return [s.done[WR.YARD], s.unlocked[0], Math.round(s.acorns * 100) / 100]; }), [1, 1, 150], 'yard clear, next garden open, acorns (the yard’s 120 and 30 for finishing)');
      await t.load(true); t.same(await t.eval(() => { const s = WR.test.state(); return [s.done[WR.YARD], s.unlocked[0], Math.round(s.acorns), WR.test.info().alive[WR.YARD]]; }), [1, 1, 150, 0], 'after opening the game again'); await t.press('#playBtn'); await stand(t, 0, 17.2); await t.run(1500); await t.key('w', 900); t.check(await t.eval(() => WR.test.p.z < 15.5), 'the open gate can’t be walked through');
    },
  },
  breaks: [
    { name: 'the bin pays nothing', file: 'js/game.js', find: 'var amt = pay(units, full ? 1.2 : 1);', put: 'var amt = 0;', test: 'one handful a click, and the bin pays for it' },
    { name: 'holding the button keeps grabbing', file: 'js/game.js', find: 'if (grabQ && grabT <= 0) {', put: 'if ((grabQ || mouseUse) && grabT <= 0) {', test: 'one handful a click, and the bin pays for it' },
    { name: 'the sack is never full', file: 'js/game.js', find: 'room = Math.floor((cap - state.bagFill) / per + 1e-6);', put: 'room = 99;', test: 'a full sack takes no more, and pays a fifth extra' },
    { name: 'the shed charges nothing', file: 'js/game.js', find: 'state.acorns -= c; state.up[id]++;', put: 'state.up[id]++;', test: 'the shed sells the rake for 50 acorns, for good' },
    { name: 'the next gate stays shut', file: 'js/game.js', find: 'var o2 = a.opens; state.unlocked[o2] = 1; WR.openGate(o2);', put: 'var o2 = a.opens;', test: 'the last leaf clears the yard, pays 30 and opens the next garden' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}\n    dirty = false;', put: 'dirty = false;' },
    { name: 'the pause does not stop the garden', file: 'js/game.js', find: 'function playing() { return inGame && !ov.length; }', put: 'function playing() { return inGame; }' },
    { name: 'a file is missing', find: 'js/hands.js', put: 'js/hand.js' },
  ],
};
