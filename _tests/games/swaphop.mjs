// Swaphop (a preview)
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 50, ms); } else await t.key('w', ms); };
const jump = t => (t.touch ? t.press('#jump') : t.key(' ', 100));
// just above a pad or the finish, to come down on it
const over = (t, what) => t.eval(what => { const b = what === 'end' ? SH.END : SH.PADS[what]; Object.assign(SH.S, { x: b.x, y: b.y + 0.5, z: b.z, vx: 0, vy: 0, vz: 0, on: null }); }, what);
const finish = async (t, sec) => { if (sec) await t.eval(sec => { SH.S.going = true; SH.S.run = sec; }, sec); await over(t, 'end'); await t.needs(() => !document.querySelector('#won').hidden, 3000, 'no finish screen at the end of the course'); };

export default {
  ready: () => window.SHready,
  start: t => t.press('#play'),
  playing: () => document.body.classList.contains('playing') && document.querySelector('#menu').hidden,
  now: () => [SH.S.run.toFixed(1), SH.S.x.toFixed(1), SH.S.y.toFixed(1), SH.S.z.toFixed(1)],
  play: async t => { await run(t, 400); await jump(t); await t.run(900); if (t.touch) await t.drag(250, 300, 330, 310, 300); },
  pause: t => (t.touch ? t.press('#menuBtn') : t.key('Escape')), paused: () => !document.querySelector('#menu').hidden, resume: t => t.press('#play'),
  more: t => run(t, 300),
  restart: async t => { await finish(t); await t.fits('the finish screen'); await t.press('#replay'); },
  fresh: () => SH.S.run < 0.5 && SH.S.falls === 0 && SH.S.pad === 0,
  saves: ['swaphop:best'], saved: () => localStorage['swaphop:best'],

  rules: {
    'a jump makes the blue blocks solid, the next one takes them away': async t => {
      await t.press('#play'); await t.eval(() => { SH.spawn(1); SH.S.z = SH.PADS[1].z + 1.6; }); await t.page.keyboard.down('w'); await t.run(120); await t.key(' ', 300); await t.needs(() => SH.S.on && SH.S.on.kind === 'B', 1500, 'the runner did not land on the first blue block'); await t.page.keyboard.up('w'); await t.run(200);
      t.same(await t.eval(() => [SH.S.side, SH.S.falls, document.querySelector('#side .on').textContent]), [1, 0, '● BLUE'], 'the side, the falls and the sign after one jump');
      await t.key(' ', 100); await t.needs(() => SH.S.falls, 2500, 'it did not fall through the blue block after jumping on it'); await t.run(50); t.same(await t.eval(() => [SH.S.pad, SH.S.side, SH.S.on === SH.PADS[1]]), [1, 0, true], 'the pad it came back to, and orange first again');
    },
    'red bricks send you back, and the clock goes on': async t => {
      await t.press('#play'); await t.eval(() => { SH.spawn(2); const k = SH.BLOCKS.find(b => b.kind === 'kill'); Object.assign(SH.S, { x: k.x, y: k.y - k.h, z: k.z - 1.2, going: true, run: 30 }); }); await t.key('w', 300);
      t.same(await t.eval(() => [SH.S.falls, SH.S.pad, Math.hypot(SH.S.x - SH.PADS[2].x, SH.S.z - SH.PADS[2].z) < 4, SH.S.run > 30]), [1, 2, true, true], 'falls, the pad, back on it, and the clock'); t.same(await t.text('#falls'), '1', 'falls on the screen');
    },
    'a green pad is where you come back to': async t => {
      await t.press('#play'); await over(t, 3); await t.run(500); t.check((await t.text('#sName')).startsWith('4/6'), `the stage on the screen is ${await t.text('#sName')}`); await t.eval(() => { SH.S.x += 20; }); await t.needs(() => SH.S.falls === 1, 4000, 'falling off did nothing'); await t.run(50);
      t.check(await t.eval(() => SH.S.pad === 3 && Math.hypot(SH.S.x - SH.PADS[3].x, SH.S.z - SH.PADS[3].z) < 3), 'it did not come back on the last green pad');
    },
    'the finish keeps the best time only': async t => {
      const best = () => t.eval(() => +localStorage['swaphop:best']); await t.press('#play'); await finish(t, 60); const a = await best(); t.check(a >= 60 && a < 61, `a run of 60 s saved as ${a}`); t.check((await t.text('#result')).includes('0 falls. That is the time to beat.'), `the words after the first run: ${await t.text('#result')}`);
      await t.press('#replay'); await finish(t, 80); t.same([await best(), (await t.text('#result')).split('. ')[1]], [a, `Your best is ${a.toFixed(1)}.`], 'after a slower run'); await t.press('#replay'); await finish(t, 50); const c = await best(); t.check(c >= 50 && c < 51, `a faster run saved as ${c}`);
      await t.load(true); t.same(await t.text('#best'), `Your best time: ${c.toFixed(1)} seconds.`, 'the best on the menu after opening the game again');
    },
    'a moving block takes you along with it': async t => {
      await t.press('#play'); await t.eval(() => { const b = window.__b = SH.BLOCKS.find(b => b.mv && b.kind === 'solid'); Object.assign(SH.S, { x: b.x, y: b.y + 0.2, z: b.z, vx: 0, vy: 0, vz: 0, on: null }); }); await t.needs(() => SH.S.on === __b, 1500, 'the runner did not land on the moving block'); const { amp, per } = await t.eval(() => __b.mv);
      const xs = [], ds = []; for (let i = 0; i <= 20; i++) { const [x, d] = await t.eval(() => [SH.S.x, SH.S.x - __b.x]); xs.push(x); ds.push(d); await t.run(per * 50); }
      const span = l => Math.max(...l) - Math.min(...l), went = span(xs), off = span(ds); t.check(went > 1.8 * amp, `the block goes ${(2 * amp).toFixed(1)} m from side to side, the runner went ${went.toFixed(1)} m`); t.check(off < 0.1, `the runner stood still and is ${off.toFixed(1)} m from where it landed on the block`); t.same(await t.eval(() => [SH.S.falls, SH.S.on === __b]), [0, true], 'falls, and still on the block');
    },
    'a tap is a small hop, a held jump goes higher, and holding on does not jump again': async t => {
      await t.press('#play'); await t.run(200);
      const jump = async ms => { await t.eval(() => { window.__top = SH.S.y; window.__sides = 0; window.__was = SH.S.side; }); const y = await t.eval(() => SH.S.y), look = () => { __top = Math.max(__top, SH.S.y); if (SH.S.side !== __was) { __sides++; __was = SH.S.side; } return false; }; await t.page.keyboard.down(' '); await t.until(look, ms); await t.page.keyboard.up(' '); await t.until(look, 2600 - ms); t.check(await t.eval(() => !!SH.S.on && SH.S.falls === 0), 'the runner is not back on the pad'); return [await t.eval(() => __top) - y, await t.eval(() => __sides)]; };
      const [low, a] = await jump(50), [high, b] = await jump(1700); t.check(low > 0.2 && high > low + 0.5, `a tap jumps ${low.toFixed(2)} m, a held jump ${high.toFixed(2)} m`); t.same([a, b], [1, 1], 'how often the blocks swapped: one tap, one long press');
    },
    'R brings you back to the furthest green pad: no fall, and the clock goes on': async t => {
      await t.press('#play'); await over(t, 4); await t.run(400); await over(t, 1); await t.run(400); t.same(await t.eval(() => [SH.S.on === SH.PADS[1], SH.S.pad]), [true, 4], 'standing on the second pad, and the pad that counts'); t.check((await t.text('#sName')).startsWith('5/6'), `the stage on the screen is ${await t.text('#sName')}`);
      const was = await t.eval(() => { SH.S.run = 40; SH.S.going = true; return SH.S.run; }); await t.key('w', 200); await t.key('r'); await t.run(100); const r = await t.eval(() => ({ on: SH.PADS.indexOf(SH.S.on), falls: SH.S.falls, run: SH.S.run })); t.same([r.on, r.falls], [4, 0], 'the pad after R, and the falls'); t.check(r.run > was && r.run < was + 2, `the clock went from ${was} to ${r.run.toFixed(1)}`);
    },
    'falls are counted up to the finish, and a new run starts at none': async t => {
      const fall = async n => { await t.eval(() => { SH.S.x += 20; }); await t.needs(n => SH.S.falls === n, 4000, 'falling off was not counted as fall ' + n, n); await t.run(100); }; await t.press('#play'); await fall(1); await fall(2); await t.key('Escape'); await t.press('#play'); await t.run(100); t.same(await t.text('#falls'), '2', 'falls on the screen after Keep going');
      await finish(t, 70); t.check(/^7\d\.\d seconds, 2 falls\./.test(await t.text('#result')), `the finish screen says: ${await t.text('#result')}`); await t.press('#replay'); await t.run(100); t.same([await t.text('#falls'), await t.eval(() => SH.S.pad)], ['0', 0], 'falls and pad after Run it again');
      await over(t, 2); await t.run(400); await fall(1); await t.key('Escape'); await t.press('#again'); await t.run(100); const s = await t.eval(() => [SH.S.falls, SH.S.pad, SH.PADS.indexOf(SH.S.on), SH.S.run < 1]); t.same(s, [0, 0, 0, true], 'falls, pad, the pad you stand on and a clock at nought after Start over'); t.check((await t.text('#sName')).startsWith('1/6'), `the stage after Start over is ${await t.text('#sName')}`);
    },
    'the stick and JUMP work together': { size: 'phone', test: async t => {
      await t.press('#play'); const [x, y] = await t.mid('#stick'), j = await t.mid('#jump'), z = await t.eval(() => SH.S.z); await t.finger('touchStart', [[x, y]]); await t.finger('touchMove', [[x, y - 50]]); await t.run(150); await t.finger('touchStart', [[x, y - 50], j]); await t.run(250);
      t.check(await t.eval(z => SH.S.side === 1 && !SH.S.on && SH.S.vz > 5 && SH.S.z > z + 1.5, z), 'it did not run and jump at once: ' + JSON.stringify(await t.eval(() => [SH.S.side, SH.S.vz, SH.S.z]))); await t.finger('touchEnd');
    } },
    'the Menu button works on a phone': { size: 'phone', test: async t => { await t.press('#play'); await t.run(300); await t.press('#menuBtn'); await t.needs(() => !document.querySelector('#menu').hidden, 500, 'the menu did not open'); } },
  },
  breaks: [
    { name: 'the layer for looking round lies over the Menu button', find: 'inset:0;z-index:1;pointer-events:none;', put: 'inset:0;pointer-events:none;', test: 'the Menu button works on a phone', size: 'phone' },
    { name: 'a jump does not swap the blocks', file: 'core.js', find: 'S.side = 1 - S.side;', put: '', test: 'a jump makes the blue blocks solid, the next one takes them away' },
    { name: 'red does nothing', file: 'core.js', find: "if (q.kind === 'kill' && hit(q, S.x, S.y, S.z)) return die();", put: '', test: 'red bricks send you back, and the clock goes on' },
    { name: 'pads are not remembered', file: 'core.js', find: 'S.pad = S.on.stage; S.side = 0;', put: 'S.side = 0;', test: 'a green pad is where you come back to' },
    { name: 'any time is the best', file: 'game.js', find: 'rec = !old || t < old;', put: 'rec = true;', test: 'the finish keeps the best time only' },
    { name: 'a moving block slides away under you', file: 'core.js', find: 'if (S.on === b) { S.x += b.x - ox; S.z += b.z - oz; }', put: '', test: 'a moving block takes you along with it' },
    { name: 'every jump is a full one', file: 'core.js', find: 'if (!inp.jump && S.held && S.vy > 4) S.vy = 4;', put: '', test: 'a tap is a small hop, a held jump goes higher, and holding on does not jump again' },
    { name: 'a held jump jumps again and again', file: 'core.js', find: 'if (inp.jump && !S.held) S.buf', put: 'if (inp.jump) S.buf', test: 'a tap is a small hop, a held jump goes higher, and holding on does not jump again' },
    { name: 'R does nothing', file: 'game.js', find: "if (e.code === 'KeyR' && !e.repeat) G.spawn(S.pad);", put: '', test: 'R brings you back to the furthest green pad: no fall, and the clock goes on' },
    { name: 'an earlier pad takes your progress away', file: 'core.js', find: 'S.on.stage > S.pad', put: 'S.on.stage !== S.pad', test: 'R brings you back to the furthest green pad: no fall, and the clock goes on' },
    { name: 'a new run keeps the old falls', file: 'core.js', find: 'run: 0, going: false, falls: 0, won: false });', put: 'run: 0, going: false, won: false });', test: 'falls are counted up to the finish, and a new run starts at none' },
    { name: 'Start over only goes on', file: 'game.js', find: "$('again').onclick = $('replay').onclick = () => start(true);", put: "$('replay').onclick = () => start(true); $('again').onclick = () => start(false);", test: 'falls are counted up to the finish, and a new run starts at none' },
    { name: 'the second finger is ignored', file: 'game.js', find: "finger($('jump'), () => { tJump = true; }", put: "finger($('jump'), e => { tJump = e.isPrimary; }", test: 'the stick and JUMP work together', size: 'phone' },
    { name: 'the menu does not stop the game', file: 'game.js', find: 'function pause() { if (!playing) return; playing = false;', put: 'function pause() { if (!playing) return;' },
    { name: 'the best time is not saved', file: 'game.js', find: 'if (rec) save.best = +t.toFixed(2);', put: '' },
  ],
};
