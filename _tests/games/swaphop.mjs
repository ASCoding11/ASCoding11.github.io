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
    { name: 'the second finger is ignored', file: 'game.js', find: "finger($('jump'), () => { tJump = true; }", put: "finger($('jump'), e => { tJump = e.isPrimary; }", test: 'the stick and JUMP work together', size: 'phone' },
    { name: 'the menu does not stop the game', file: 'game.js', find: 'function pause() { if (!playing) return; playing = false;', put: 'function pause() { if (!playing) return;' },
    { name: 'the best time is not saved', file: 'game.js', find: 'if (rec) save.best = +t.toFixed(2);', put: '' },
  ],
};
