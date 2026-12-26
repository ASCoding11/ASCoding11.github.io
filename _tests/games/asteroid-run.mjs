// Asteroid Run
import { OWNERS } from '../../functions/_captains.js';
const shown = () => __ar.G.overlay === 'results';
// the last 90 m of level 1-1, with the third crystal, run by the game's own checking bot
const clear = async t => { await t.eval(() => { __ar.G.s.d = 250; __ar.G.hold = 0; __ar.autopilot(true, 6); __ar.advance(30); }); await t.needs(shown, 4000, 'the bot got to the gate, or fell, and there are no results'); await t.eval(() => __ar.autopilot(false)); };
const save = (t, v) => t.page.addInitScript(v => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['asteroid-run:save'] = v; } }, JSON.stringify(v)).then(() => t.load(true));
// Endless on a floor of its own: every row is `fill`, but for the rows [from, to, tile]; no crystals but [row, lane beside the runner]
const lay = (t, fill, rows = [], gems = []) => t.eval(([fill, rows, gems]) => { const { G, AR } = __ar, W = G.W; W.gen = null; W.cry.length = 0; W.cryAt = {}; for (let r = 0; r < 300; r++) { const q = rows.find(([a, b]) => r >= a && r < b); W.rows[r] = new Uint8Array(W.P).fill(q ? q[2] : fill); W.dk[r] = W.zr[r] = 0; } for (const [r, d] of gems) { const o = { l: AR.laneOf(W, G.s.u + d), r, h: 0.55, id: W.cry.length }; W.cry.push(o); W.cryAt[r] = { a: [o] }; } G.lastRow = -99; }, [fill, rows, gems]);
const till = (t, m) => t.until(m => __ar.G.s.dead || __ar.G.s.d > m, 20000, m);
// the end of the level that is open now, from the last full stretch of floor, run by the bot
const finish = async t => { await t.eval(() => { const { G } = __ar, W = G.W, full = r => [...W.rows[r]].every(x => x === 1); let r = W.fin - 25; while (r > 0 && ![0, 1, 2, 3].every(k => full(r + k))) r--; G.s.d = (r + 1) * W.len / W.fin; G.hold = 0; __ar.autopilot(true); __ar.advance(60); }); await t.needs(shown, 4000, 'the bot is not at the gate'); await t.eval(() => __ar.autopilot(false)); };

export default {
  ready: () => window.__ar && __ar.G.s,
  start: t => t.press('#contBtn'),
  playing: () => __ar.G.mode === 'level' && !__ar.G.overlay,
  now: () => [__ar.G.s.d.toFixed(2), __ar.G.s.u.toFixed(2), __ar.G.tries],
  play: async t => { await t.run(800); if (t.touch) { const [x, y] = await t.mid('#tR'); await t.finger('touchStart', [[x, y]]); await t.run(300); await t.finger('touchEnd'); await t.press('#tJ'); await t.run(900); } else { await t.key('ArrowRight', 300); await t.key(' ', 250); await t.run(900); } },
  pause: t => (t.touch ? t.press('#tP') : t.key('Escape')), paused: () => __ar.G.overlay === 'pause', resume: t => t.press('#resume'),
  back: async t => { if (await t.eval(() => __ar.G.overlay === 'pause')) await t.press('#resume'); },
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#tP') : t.key('Escape')); await t.press('#restartBtn'); }, fresh: () => __ar.G.s.d < 8 && __ar.G.s.got === 0,
  toSave: async t => { await clear(t); await t.fits('the results'); },
  saves: ['asteroid-run:save'], saved: () => __ar.save.lv,

  rules: {
    'the gate clears the level, keeps the best time and opens the next': async t => {
      await t.press('#contBtn'); await clear(t); const r = await t.eval(() => ({ lv: __ar.save.lv[0], t: __ar.G.s.t, title: document.querySelector('#resTitle').textContent, big: document.querySelector('#resBig').textContent, next: document.querySelector('#resBtns button').textContent, gems: document.querySelectorAll('#resGems i:not(.no)').length }));
      t.same(r.title, 'Level clear!', 'the results'); t.same(r.big, r.t.toFixed(2) + ' s', 'the time on the results'); t.same([r.lv.t, r.lv.n, r.lv.c.toString(2).replace(/0/g, '').length], [+r.t.toFixed(2), 1, r.gems], 'the time, clears and crystals that were saved'); t.check(/^Next: /.test(r.next), 'the first button is “' + r.next + '”, not the next level');
      await t.load(true); t.same(await t.text('#mapSub'), '1 of 57 cleared', 'the menu after opening the game again'); t.check(/^1-2/.test(await t.text('#contSub')), 'Continue goes to ' + await t.text('#contSub'));
    },
    'a slower time does not replace the best': async t => { await save(t, { v: 2, lv: { 0: { c: 0, t: 3.21, n: 4 } }, bank: 0, ch: 'pip', own: ['pip'] }); await t.press('#mapBtn'); await t.eval(() => __ar.openMap(0)); await t.press('#lvInfo .btn.lime'); await clear(t); t.same(await t.eval(() => [__ar.save.lv[0].t, __ar.save.lv[0].n]), [3.21, 5], 'the best time and the clears'); t.check(/Best 3\.21 s/.test(await t.text('#resFacts')), 'the best on the results: ' + await t.text('#resFacts')); },
    'a fall puts you back at the start and counts a try': async t => {
      await t.press('#contBtn'); const far = await t.eval(() => { let far = 0; const f = () => { if (__ar.G.dying) window.__far = __ar.G.s.d; if (__ar.G.tries < 2) requestAnimationFrame(f); }; f(); return far; }); await t.needs(() => __ar.G.tries === 2, 40000, 'running straight on over the holes never ended in a fall'); await t.run(300);
      t.check(await t.eval(() => window.__far > 10 && __ar.G.s.d < 12 && !__ar.G.s.dead), 'after a fall the runner is not back at the start'); t.check(/try 2$/.test(await t.text('#lvlLbl')), 'the try on screen: ' + await t.text('#lvlLbl')); t.same(await t.eval(() => Object.keys(__ar.save.lv).length), 0, 'levels cleared after a fall');
    },
    'Endless keeps the distance, and 15 crystals carry on once': async t => {
      await save(t, { v: 2, lv: {}, bank: 20, ch: 'pip', own: ['pip'], best: 5, bestBy: { pip: 5 } }); await t.press('#endBtn'); await t.needs(shown, 60000, 'running straight on in Endless never ended'); const d = await t.eval(() => Math.floor(__ar.G.s.d)), got = await t.eval(() => __ar.G.s.got + __ar.G.bonus);
      t.same([await t.text('#resTitle'), await t.text('#resBig')], ['New best for Pip!', d + ' m'], 'the results'); t.same(await t.eval(() => [__ar.save.best, __ar.wallet()]), [d, 20 + got], 'the best and the crystals'); await t.press('#resBtns .btn.cyan'); await t.run(300); t.same(await t.eval(() => [__ar.G.overlay, __ar.wallet(), Math.floor(__ar.G.s.d) >= Math.floor(__ar.G.s.d) - 1]), [null, 5, true], 'after paying to carry on: the crystals left');
      await t.needs(shown, 60000, 'the second part of the run never ended'); t.check(!await t.seen('#resBtns .btn.cyan'), 'it offers to carry on a second time'); const best = await t.eval(() => __ar.save.best); t.check(best >= d, `the best went from ${d} to ${best}`); await t.load(true); t.same(await t.text('#endSub'), 'best ' + best + ' m', 'the best on the menu after opening the game again');
    },
    'the daily run is the same tunnel all day, with its own best for today': async t => {
      const tube = () => { const w = __ar.G.W; return w.seed + ' ' + w.rows.slice(20, 90).map(r => [...r].join('')).join('/'); }, ends = async (ms, words) => { await t.needs(shown, ms, words); return t.eval(() => Math.floor(__ar.G.s.d)); };
      // yesterday was a long run
      await save(t, { v: 2, lv: {}, bank: 0, ch: 'pip', own: ['pip'], daily: { day: '20261219', best: 99999 } }); const none = await t.text('#daySub'); t.check(!none.includes('99'), 'the menu still has the best of yesterday: ' + none);
      await t.press('#dayBtn'); await t.run(400); const one = await t.eval(tube); await t.eval(() => { __ar.autopilot(true); __ar.advance(5); __ar.autopilot(false); }); const far = await ends(40000, 'the daily run never ended'); t.check(far > 60, `the bot ran for five seconds and the run ended at ${far} m`); t.same(await t.eval(() => __ar.save.daily.best), far, 'the best of today after the first run');
      await t.press('#resBtns .btn.big'); await t.run(400); t.same(await t.eval(tube), one, 'the tunnel when the daily run is run again'); const near = await ends(60000, 'the second daily run never ended'); t.check(near < far, `straight on over the holes went as far as the bot: ${near} m and ${far} m`); t.same(await t.eval(() => __ar.save.daily.best), far, `the best of today after a shorter run of ${near} m`);
      await t.load(true); t.check((await t.text('#daySub')).replace(/\D/g, '') === String(far), `the best of today on the menu after opening the game again: “${await t.text('#daySub')}”, it was ${far} m`); await t.press('#dayBtn'); await t.run(400); t.same(await t.eval(tube), one, 'the daily tunnel after opening the game again'); await ends(60000, 'the third daily run never ended'); await t.press('#resBtns .row2 .btn'); await t.press('#endBtn'); await t.run(400); t.check(await t.eval(tube) !== one, 'Endless is the tunnel of the daily run');
    },
    'the end of a side tunnel frees its runner, who can be picked and stays picked': async t => {
      const chars = () => t.eval(() => [...document.querySelectorAll('#chars button')].map(b => ({ n: b.querySelector('b').textContent, shut: b.classList.contains('locked'), on: b.getAttribute('aria-pressed') === 'true' }))), pick = n => t.press(`#chars button:nth-of-type(${n})`), lv = { c: 0, t: 9, n: 1 };
      await save(t, { v: 2, lv: { 5: lv, 6: lv, 7: lv, 8: lv }, bank: 500, ch: 'pip', own: ['pip'] }); const at = (await chars()).findIndex(c => c.n === 'Vex'), a = await chars(); t.check(at > 0 && a[at].shut && a.filter(c => !c.shut).length === 1, 'before it: ' + a.filter(c => !c.shut).map(c => c.n) + ' can be picked'); await pick(at + 1); t.same((await chars()).filter(c => c.on).map(c => c.n), ['Pip'], 'picked after a press on a locked runner');
      await t.press('#mapBtn'); await t.eval(() => __ar.openMap(9)); await t.press('#lvInfo .btn.lime'); await t.run(300); t.same(await t.eval(() => __ar.G.ch.id), 'pip', 'who runs before Vex is free');
      // from the last full stretch of floor, about 40 m or more before the end
      await t.eval(() => { const { G } = __ar, W = G.W, full = r => [...W.rows[r]].every(x => x === 1); let r = W.fin - 25; while (r > 0 && ![0, 1, 2, 3].every(k => full(r + k))) r--; G.s.d = (r + 1) * W.len / W.fin; G.hold = 0; __ar.autopilot(true); __ar.advance(60); });
      await t.needs(shown, 4000, 'the bot is not at the gate of the last level of the side tunnel'); await t.eval(() => __ar.autopilot(false)); t.check((await t.text('#resUnlock')).includes('Vex'), 'the results do not name the new runner: ' + await t.text('#resUnlock'));
      await t.eval(() => __ar.toMenu()); await t.run(200); await pick(at + 1); const b = await chars(); t.same([b.filter(c => !c.shut).map(c => c.n), b.filter(c => c.on).map(c => c.n)], [['Pip', 'Vex'], ['Vex']], 'who can be picked, and who is'); await t.load(true); t.same((await chars()).filter(c => c.on).map(c => c.n), ['Vex'], 'who is picked after opening the game again'); await t.press('#contBtn'); await t.run(300); t.same(await t.eval(() => __ar.G.ch.id), 'vex', 'who runs');
    },
    'a tap is a hop and a held jump goes all the way up, unless you set it to always full': async t => {
      const jump = async (who, held, again) => { await t.key('r'); await t.run(800); await t.eval(() => { window.__top = 0; const id = window.__id = (window.__id || 0) + 1, f = () => { __top = Math.max(__top, __ar.G.s.h); if (window.__id === id) requestAnimationFrame(f); }; f(); }); await t.key(' ', held); if (again) { await t.run(150); await t.key(' ', 300); } await t.run(900); t.check(await t.eval(() => !__ar.G.dying && __ar.G.s.g && __ar.G.s.d < 32), who + ' did not come down again on the first stretch of floor'); return +(await t.eval(() => __top)).toFixed(2); };
      await t.press('#contBtn'); const hop = await jump('a hop', 40), high = await jump('a high jump', 500), full = await t.eval(() => __ar.G.ch.jh); t.check(Math.abs(high - full) < 0.15, `a held jump went ${high} m up, Pip jumps ${full} m`); t.check(hop > 0.3 && hop < high * 0.6, `a tap went ${hop} m up, a held jump ${high} m`);
      await t.key('Escape'); await t.eval(() => __ar.toMenu()); await t.press('#menu details summary'); await t.press('#jumpSeg [data-v=fixed]'); await t.press('#contBtn'); const set = await jump('a tap, always full', 40); t.check(Math.abs(set - high) < 0.15, `set to always full, a tap went ${set} m up and not ${high} m`);
      await t.load(true); await t.press('#contBtn'); const kept = await jump('a tap after a reload', 40); t.check(Math.abs(kept - high) < 0.15, `after opening the game again a tap went ${kept} m up: Always full was forgotten`);
    },
    'crystals from several runs of a level add up, and none is paid for twice': async t => {
      const gems = () => t.eval(() => [...document.querySelectorAll('#resGems i')].map(i => !i.classList.contains('no'))), purse = () => t.eval(() => __ar.wallet());
      await save(t, { v: 2, lv: { 0: { c: 1, t: 99, n: 1 } }, bank: 7, ch: 'pip', own: ['pip'] }); t.same(await t.text('#pCr'), '8', 'the purse before'); await t.press('#mapBtn'); await t.eval(() => __ar.openMap(0)); await t.press('#lvInfo .btn.lime'); await clear(t);
      t.same([await t.eval(() => __ar.G.s.got), await gems()], [1, [true, false, true]], 'the crystal of this run, and the crystals of the level on the results'); t.same(await purse(), 9, 'the purse after one more crystal');
      await t.press('#resBtns .row2 .btn'); await clear(t); t.same([await t.eval(() => __ar.G.s.got), await gems(), await purse()], [1, [true, false, true], 9], 'after the same crystal again: this run, the level, the purse'); await t.load(true); t.same(await t.text('#pCr'), '9', 'the purse after opening the game again');
    },
    'strips, goo, belts and ramps do what they show': async t => {
      await t.press('#endBtn'); const T = await t.eval(() => __ar.AR.T), dash = async (tile, key) => { await t.key('r'); await lay(t, tile); if (key) await t.page.keyboard.down(key); await t.run(1800); if (key) await t.page.keyboard.up(key); return t.eval(() => { const s = __ar.G.s, P = __ar.G.W.P; return { far: +s.d.toFixed(1), side: +(((s.u - 1.5 + P * 1.5) % P) - P / 2).toFixed(1), dead: s.dead }; }); };
      const plain = await dash(T.N), quick = await dash(T.S), goo = await dash(T.K), on = await dash(T.VF), back = await dash(T.VB), left = await dash(T.VL), right = await dash(T.VR), step = await dash(T.N, 'ArrowLeft'); t.check(plain.far > 12 && !plain.dead && plain.side === 0, `a second and a half on a plain floor: ${JSON.stringify(plain)}`);
      t.check(quick.far > plain.far * 1.15 && on.far > plain.far * 1.15, `${plain.far} m on a plain floor, ${quick.far} m on speed strips and ${on.far} m on a belt that runs your way`); t.check(goo.far < plain.far * 0.85 && back.far < plain.far * 0.85, `${plain.far} m on a plain floor, ${goo.far} m in goo and ${back.far} m on a belt that runs against you`);
      t.check(step.side < -2 && left.side < -2 && right.side > 2, `to the side: ${step.side} tiles with the left key, ${left.side} on a belt to the left, ${right.side} on a belt to the right`);
      // a hole too long for a jump, without a ramp before it and with one
      const over = async (tile, jump) => { await t.key('r'); await lay(t, T.N, [[13, 14, tile], [14, 23, T.E]]); if (jump) { await till(t, 20.4); await t.key(' ', 500); } await till(t, 37); return t.eval(() => !__ar.G.s.dead); }; t.same([await over(T.B, false), await over(T.N, true)], [true, false], 'over a long hole with a ramp, and with the biggest jump');
    },
    'every runner can do what sets it apart': async t => {
      const all = await t.eval(() => __ar.AR.CHARS.map(c => c.id)), hole = [[14, 24, 0]]; await save(t, { v: 2, lv: {}, bank: 0, ch: 'pip', own: all });
      const run = async (who, rows, keys, m, gems) => { await t.eval(() => __ar.toMenu()); await t.press(`#chars button:nth-of-type(${all.indexOf(who) + 1})`); await t.press('#endBtn'); t.need(await t.eval(() => __ar.G.ch.id) === who, `${who} was picked and does not run`); await lay(t, 1, rows, gems); if (keys) await keys(); await till(t, m); return t.eval(() => (__ar.G.s.dead ? 'fell' : 'over')); };
      const twice = async () => { await till(t, 20); await t.key(' ', 200); await till(t, 27); await t.key(' ', 200); }, hold = async () => { await till(t, 20); await t.key(' ', 1900); }, weave = async () => { await till(t, 20); await t.key('s'); };
      t.same([await run('pip', hole, twice, 37), await run('twitch', hole, twice, 37)], ['fell', 'over'], 'Pip and Twitch, jump pressed again in the air over a long hole'); t.same([await run('pip', hole, hold, 37), await run('wisp', hole, hold, 37)], ['fell', 'over'], 'Pip and Wisp, jump held all the way over it');
      const far = m => async () => { await weave(); await till(t, m); await t.key('s'); }; t.same([await run('pip', hole, weave, 37), await run('spool', hole, weave, 37), await run('spool', [...hole, [40, 50, 0]], far(59), 77), await run('spool', [...hole, [110, 120, 0]], far(164), 182)], ['fell', 'over', 'fell', 'over'], 'the ability key before the hole: Pip, Spool, Spool at a second hole soon after, and at one long after');
      const beside = [[14, 2], [18, -2], [22, 2]], got = []; for (const who of ['pip', 'clink']) { await run(who, [], null, 40, beside); got.push(await t.eval(() => __ar.G.s.got)); } t.same(got, [0, 3], 'crystals two tiles to the side: what Pip and Clink got');
    },
    'either level of a fork opens the next one, and the sixth level cleared frees Brick': async t => {
      const lv = { c: 0, t: 9, n: 1 }, brick = () => t.eval(() => !document.querySelector('#chars button:nth-of-type(2)').classList.contains('locked')), node = i => t.press(`#mapSvg .nd[data-i="${i}"]`); await save(t, { v: 2, lv: { 0: lv, 40: lv, 41: lv, 50: lv, 51: lv }, bank: 0, ch: 'pip', own: ['pip'] }); t.same(await brick(), false, 'Brick can be picked after five levels');
      const [fork, next] = await t.eval(() => { const [a, b] = __ar.AR.MAP[0][2]; return [[a, b], __ar.AR.MAP[b][2][0]]; }); await t.press('#mapBtn'); await node(next); t.check(!await t.seen('#lvInfo .btn.lime'), 'the level after the fork can be played before either of its two ways was cleared'); await node(fork[1]); await t.press('#lvInfo .btn.lime'); await t.run(300); await finish(t);
      t.check((await t.text('#resUnlock')).includes('Brick'), 'six levels cleared, and the results do not name Brick: ' + await t.text('#resUnlock')); await t.press('#resBtns button'); await t.run(300); t.same(await t.eval(() => [__ar.G.mode, __ar.G.li, Object.keys(__ar.save.lv).length]), ['level', next, 6], 'what the first button of the results opens, its level, and the levels cleared');
      await t.load(true); t.same(await brick(), true, 'Brick can be picked after opening the game again'); await t.press('#mapBtn'); await node(next); t.check(await t.seen('#lvInfo .btn.lime'), 'the level after the fork is shut again after opening the game again');
    },
    'until the crystal shop opens, only an owner sees what it will sell, and what you own stays yours': async t => {
      const as = id => t.eval(id => __captains.as(id), id), trails = () => t.eval(() => [...document.querySelectorAll('#trails button')].map(b => b.textContent)), soon = () => t.eval(() => /Coming soon/.test(document.querySelector('#menu').textContent)), help = () => t.eval(() => !document.querySelector('#shopHelp').hidden);
      await save(t, { v: 2, lv: {}, bank: 900, ch: 'pip', own: ['pip'] }); await as(null); await t.press('#chars button.locked'); t.check(/Unlock free/.test(await t.text('#charInfo')), 'a locked runner does not say how it unlocks'); t.same([await soon(), await help(), await t.seen('#trails'), await t.seen('#trailsLabel')], [false, false, false, false], 'anything marked Coming soon, the help about buying, and the trails without one of your own');
      await as('somebody'); t.same([await soon(), await help(), await t.seen('#trails')], [false, false, false], 'the same for a signed-in player'); t.need(await as(OWNERS[0]), 'the owner is not taken for one'); t.same([await soon(), await help(), (await trails()).length], [true, true, 5], 'the same for an owner'); await as(null); t.same([await soon(), await help(), await t.seen('#trails')], [false, false, false], 'the same after the owner signs out');
      await t.eval(() => { const s = JSON.parse(localStorage['asteroid-run:save']); s.trails = ['none', 'comet']; localStorage['asteroid-run:save'] = JSON.stringify(s); }); await t.load(true); await as(null); t.same((await trails()).length, 2, 'the trails with one bought before the shop closed'); await t.press('#trails button:nth-child(2)'); await t.load(true); t.same(await t.eval(() => __ar.save.trail), 'comet', 'the trail after opening the game again');
    },
    'a save from before runners were bought keeps its levels, crystals, runners and best': async t => {
      // (no `own` in it: fourteen levels, 38 crystals and 9 from Endless)
      const lv = {}; for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14]) lv[i] = { c: i < 13 ? 7 : 1, t: 20 + i, n: 2 }; await save(t, { v: 1, lv, bank: 9, ch: 'moppet', best: 812, runs: 30 });
      const now = async () => ({ ...await t.eval(() => { const l = [...document.querySelectorAll('#chars button')], n = b => b.querySelector('b').textContent; return { open: l.filter(b => !b.classList.contains('locked')).map(n), on: l.filter(b => b.getAttribute('aria-pressed') === 'true').map(n), lv: __ar.save.lv }; }), purse: await t.text('#pCr'), best: await t.text('#pBest') }), want = { open: ['Pip', 'Brick', 'Vex', 'Moppet'], on: ['Moppet'], lv, purse: '47', best: '812 m' };
      const a = await now(); for (const k in want) t.same(a[k], want[k], k); await t.press('#endBtn'); await t.run(200); t.check((await t.text('#lvlLbl')).includes('812'), 'the best of Moppet in Endless: ' + await t.text('#lvlLbl')); await t.load(true); const b = await now(); for (const k in want) t.same(b[k], want[k], k + ', after opening the game again');
    },
  },
  breaks: [
    { name: 'everyone sees the closed crystal shop', find: 'const shopShown=()=>SHOP_OPEN||', put: 'const shopShown=()=>true||', test: 'until the crystal shop opens, only an owner sees what it will sell, and what you own stays yours' },
    { name: 'a trail you own is hidden too', find: 'shopShown()||save.trails.includes(t.id)', put: "shopShown()||t.id==='none'", test: 'until the crystal shop opens, only an owner sees what it will sell, and what you own stays yours' },
    { name: 'a level is not saved', find: 'n:(e.n||0)+1};saveNow();', put: 'n:(e.n||0)+1};', test: 'the gate clears the level, keeps the best time and opens the next' },
    { name: 'the last time is the best', find: 'const newBest=!e.t||s.t<e.t;', put: 'const newBest=true;', test: 'a slower time does not replace the best' },
    { name: 'tries are not counted', find: "if(G.mode==='level'){G.tries++;startLevel(G.li,true);return}", put: "if(G.mode==='level'){startLevel(G.li);return}", test: 'a fall puts you back at the start and counts a try' },
    { name: 'the best distance is not kept', find: 'if(d>save.best)save.best=d;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'carrying on is free', find: 'save.spent+=CONT_COST;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'the pause does not stop the run', find: '}else if(!G.paused&&!G.freeze){', put: '}else{' },
    { name: 'saves of a level are read as nothing', find: "if(s.lv&&typeof s.lv==='object')", put: 'if(false)' },
    { name: 'the daily run is another tunnel each time', find: 'daily?dailySeed(G.daily):', put: '', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'the last daily run is the best of the day', find: 'if(d>b){save.daily=', put: 'if(d>0){save.daily=', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'the best of yesterday counts for today', find: 'save.daily&&save.daily.day===todayKey()?', put: 'save.daily?', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'a side tunnel frees nobody', find: ':!!save.lv[ch.free.at])', put: ':false)', test: 'the end of a side tunnel frees its runner, who can be picked and stays picked' },
    { name: 'the runner you picked is not kept', find: 'save.ch=ch.id;saveNow();if(G.mode', put: 'save.ch=ch.id;if(G.mode', test: 'the end of a side tunnel frees its runner, who can be picked and stays picked' },
    { name: 'a tap goes as high as a held jump', find: 'const TAP=.4;', put: 'const TAP=.99;', test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'always full does nothing', find: '(inp.j||s.fixed||s.boost)', put: '(inp.j||s.boost)', test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'always full is forgotten', find: "set.fixed=b.dataset.v==='fixed';saveSet();", put: "set.fixed=b.dataset.v==='fixed';", test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'only the crystals of the last run count', find: '(e.c|bitsGot)&7', put: 'bitsGot&7', test: 'crystals from several runs of a level add up, and none is paid for twice' },
    { name: 'a speed strip does nothing', find: 'BOOST_X=1.3;', put: 'BOOST_X=1;', test: 'strips, goo, belts and ramps do what they show' },
    { name: 'goo does not slow you', find: 'else if(tt===T.K)vT*=.62;', put: '', test: 'strips, goo, belts and ramps do what they show' },
    { name: 'a belt to the left goes right', find: 'if(tt===T.VL)drift=-4;', put: 'if(tt===T.VL)drift=4;', test: 'strips, goo, belts and ramps do what they show' },
    { name: 'a ramp is an ordinary jump', find: 'takeOff(W,s,base,tt===T.B,tt,plan);', put: 'takeOff(W,s,base,false,tt,plan);', test: 'strips, goo, belts and ramps do what they show' },
    { name: 'nobody jumps twice', find: 'else if(press&&C.dbl&&s.dj', put: 'else if(false&&s.dj', test: 'every runner can do what sets it apart' },
    { name: 'everybody floats', find: 'const gl=C.glide&&inp.j', put: 'const gl=inp.j', test: 'every runner can do what sets it apart' },
    { name: 'a bridge whenever you like', find: 's.brC=BRIDGE_CD;s.ev|=EV.BRIDGE;', put: 's.ev|=EV.BRIDGE;', test: 'every runner can do what sets it apart' },
    { name: 'the magnet pulls nothing', find: 'mg=C.mag||0', put: 'mg=0', test: 'every runner can do what sets it apart' },
    { name: 'a fork opens only when both ways are cleared', find: 'PRED[i].some(p=>!!save.lv[p]);', put: 'PRED[i].every(p=>!!save.lv[p]);', test: 'either level of a fork opens the next one, and the sixth level cleared frees Brick' },
    { name: 'levels cleared free nobody', find: 'clearedCount()>=ch.free.lv:', put: 'false:', test: 'either level of a fork opens the next one, and the sixth level cleared frees Brick' },
    { name: 'an old save loses its runners', find: "if(n>=14)o.own.push('moppet');", put: '', test: 'a save from before runners were bought keeps its levels, crystals, runners and best' },
    { name: 'the old best belongs to nobody', find: 'if(o.best>0&&ids.includes(s.ch))o.bestBy[s.ch]=o.best;', put: '', test: 'a save from before runners were bought keeps its levels, crystals, runners and best' },
  ],
};
