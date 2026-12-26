// Rampline
// the checking bot's keys for this track, driven through the game's own physics: `late` steps of doing nothing first (120 a second)
const botRun = async (t, late = 0) => { const n = await t.eval(late => { const r = [...Array(late).fill(0), ...__rl.botRec()]; __rl.restart(); __rl.autoplay(r); __rl.advance((r.length - 150) / 120); return r.length; }, late); await t.needs(() => !document.querySelector('#results').hidden, 6000, 'no results after the finish'); await t.eval(() => __rl.autoplay(null)); return n / 120 * 1000; };
// a share code for a straight track of these pieces, and a short one with one checkpoint put in as a code
const SHORT = ['start', 'straight', 'straight', 'cp', 'straight', 'straight', 'straight', 'finish'], code = (t, pieces) => t.eval(pieces => { const R = __rl.RL, ix = id => R.PIECES.findIndex(p => p.id === id); return R.encodeTrack({ name: 'Short one', theme: 0, pieces: pieces.map((id, z) => ({ t: ix(id), x: 0, y: 0, z, r: 0, w: 1 })) }); }, pieces);
const own = async (t, pieces = SHORT) => { await t.press('#editBtn'); await t.page.fill('#mCode', await code(t, pieces)); await t.press('#mImport'); };
const drive = async t => { await t.press('#mineList .btn.mint'); await t.press('#sheetBody .btn'); await t.needs(() => __rl.G.mode === 'race' && !__rl.G.overlay, 3000, 'the track did not open'); };
const secs = s => { const [m, r] = s.split(':'); return Math.round((m * 60 + +r) * 1000); };

export default {
  ready: () => window.__rl && __rl.G.car,
  start: t => t.press('#playBtn'),
  playing: () => __rl.G.mode === 'race' && !__rl.G.overlay,
  now: () => [...__rl.G.car.p.map(v => v.toFixed(2)), document.querySelector('#timer').textContent],
  play: async t => { if (t.touch) { const g = await t.mid('#tGas'), l = await t.mid('#tL'); await t.finger('touchStart', [g]); await t.run(1500); await t.finger('touchStart', [g, l]); await t.run(300); await t.finger('touchEnd'); await t.run(300); } else { await t.page.keyboard.down('w'); await t.run(1500); await t.key('a', 300); await t.page.keyboard.up('w'); } },
  pause: t => (t.touch ? t.press('#hPause') : t.key('Escape')), paused: () => __rl.G.overlay === 'pause', resume: t => t.press('#resume'),
  more: async t => { if (t.touch) { const g = await t.mid('#tGas'); await t.finger('touchStart', [g]); await t.run(600); await t.finger('touchEnd'); } else await t.key('w', 600); },
  restart: t => (t.touch ? t.press('#hRestart') : t.key('r')), fresh: () => __rl.G.wait && __rl.G.car.step === 0,
  toSave: async t => { await botRun(t); t.check(await t.eval(() => Object.keys(localStorage).some(k => /^rampline:ghost/.test(k))), 'the ghost of the best run was not kept'); await t.fits('the results'); },
  saves: ['rampline:save', 'rampline:runs'], saved: () => { const s = JSON.parse(localStorage['rampline:save']); return [s.pb, Object.keys(localStorage).filter(k => /^rampline:ghost/.test(k))]; },

  rules: {
    'a clean finish gives its time and the medals it earned': async t => {
      await t.press('#playBtn'); const ms = await botRun(t); const r = await t.eval(() => ({ t: document.querySelector('#resTime').textContent, got: [...document.querySelectorAll('#resMedals .got b')].map(x => x.textContent), all: [...document.querySelectorAll('#resMedals b')].map(x => x.textContent), pb: Object.values(__rl.save.pb)[0] }));
      const time = secs(r.t); t.check(Math.abs(time - ms) < 600 && time <= ms + 10, `the bot drove for ${Math.round(ms)} ms, the results say ${r.t}`); t.same(r.pb.t, time, 'the best that was saved'); t.need(r.all.length === 4, 'four medal times on the results'); t.same(r.got, r.all.filter(x => secs(x) >= time), 'the medals for ' + r.t); t.check(r.got.length >= 2, 'the checking bot does not even get silver on the first track');
      await t.load(true); t.same(+(await t.text('#pMedals')).match(/\d+/)[0], r.got.length, 'medals on the menu after opening the game again');
    },
    'a slower run keeps the best and shows the gap': async t => {
      await t.press('#playBtn'); await botRun(t, 60); const one = await t.eval(() => Object.values(__rl.save.pb)[0].t); await botRun(t, 180); t.same(await t.eval(() => Object.values(__rl.save.pb)[0].t), one, 'the best after a run that was a second slower'); t.check(/^\+1\.000 /.test(await t.text('#resDelta')), 'a second slower shows as ' + await t.text('#resDelta'));
      await botRun(t, 0); t.same(await t.eval(() => Object.values(__rl.save.pb)[0].t), one - 500, 'the best after a run half a second faster'); t.same(await t.text('#resTitle'), 'New best time!', 'the results of a better run');
    },
    'going back to a checkpoint makes it practice': async t => {
      await own(t); await t.press('#mineList .btn.mint'); await t.press('#sheetBody .btn'); await t.needs(() => __rl.G.mode === 'race' && !__rl.G.overlay, 3000, 'the track did not open'); const drive = async back => { await t.page.keyboard.down('w'); if (back) { t.need(await t.until(() => __rl.G.car.cpt.some(x => x >= 0), 6000), 'the checkpoint was not counted'); await t.key('Backspace', 34); await t.run(400); t.check(await t.seen('#invPill'), 'it does not say Practice after going back'); } await t.until(() => !document.querySelector('#results').hidden, 9000); await t.page.keyboard.up('w'); t.need(await t.seen('#results'), 'no results after the finish'); };
      await drive(true); t.same([await t.text('#resTitle'), await t.eval(() => Object.keys(__rl.save.pb).length)], ['Practice run', 0], 'the results and the bests saved after going back to a checkpoint');
      await t.key('r'); await drive(false); t.same(await t.eval(() => Object.values(__rl.save.pb).map(x => x.name)), ['Short one'], 'the bests saved after a clean run');
    },
    'a track made in the builder is kept and can be driven': async t => {
      await t.press('#editBtn'); await t.press('#mNew'); t.check(/to fix/.test(await t.text('#edCheck')), 'a track with only a start passes the check');
      for (const [id, z] of [['straight', 1], ['straight', 2], ['finish', 3]]) { await t.press(`#edPal [data-id=${id}]`); const p = await t.eval(z => __rl.tileToScreen(0, z), z); await t.page.mouse.move(p.x, p.y); await t.run(50); await t.page.mouse.click(p.x, p.y); await t.run(50); }
      t.same(await t.eval(() => __rl.ED.track.pieces.map(p => [__rl.RL.PIECES[p.t].id, p.x, p.z])), [['start', 0, 0], ['straight', 0, 1], ['straight', 0, 2], ['finish', 0, 3]], 'the pieces on the ground'); t.check(/Ready/.test(await t.text('#edCheck')), 'the check says ' + await t.text('#edCheck'));
      await t.press('#edBack'); await t.load(true); await t.press('#editBtn'); t.check(/4 pieces/.test(await t.text('#mineList')), 'the track after opening the game again: ' + await t.text('#mineList'));
      await t.press('#mineList .btn:nth-of-type(2)'); await t.press('#edTest'); await t.page.keyboard.down('w'); const ok = await t.until(() => !document.querySelector('#results').hidden, 9000); await t.page.keyboard.up('w'); t.check(ok, 'the finish of your own track does nothing');
    },
    'the finish counts only after every checkpoint, and a fall puts you back at the last one': async t => {
      // the checkpoint is past the finish (which only counts driving forwards), and the road ends after it
      await own(t, ['start', 'straight', 'finish', 'straight', 'straight', 'cp', 'straight', 'straight', 'straight', 'straight']); await drive(t); const at = () => t.eval(() => ({ z: __rl.G.car.p[2] / __rl.RL.T, falls: __rl.G.car.falls, resp: __rl.G.car.resp, got: __rl.G.car.cpt.filter(x => x >= 0).length })), out = () => t.eval(() => [document.querySelector('#results').hidden, Object.values(__rl.save.pb).map(x => x.t)]), hold = async (k, fn, ms) => { await t.page.keyboard.down(k); const ok = await t.until(fn, ms); await t.page.keyboard.up(k); return ok; };
      t.need(await hold('w', () => __rl.G.car.cpt.some(x => x >= 0) || !document.querySelector('#results').hidden, 8000), 'the checkpoint was not counted'); t.same(await out(), [true, []], 'no results, and no best, after driving over the finish without the checkpoint'); t.need(await hold('s', () => __rl.G.car.p[2] / __rl.RL.T < 1.3, 12000), 'the car does not reverse'); t.need(await hold('w', () => !document.querySelector('#results').hidden, 9000), 'the finish does nothing after the checkpoint'); const [, best] = await out(); t.same(best.length, 1, 'bests saved after the finish with the checkpoint');
      await t.key('r'); t.need(await hold('w', () => __rl.G.car.falls > 0, 12000), 'the car never fell off the end of the road'); t.need(await t.until(() => __rl.G.car.resp === 1, 3000), 'nothing puts you back after a fall'); const a = await at(); t.same(a.got, 1, 'checkpoints passed after the fall'); t.check(a.z > 4 && a.z < 6.5, `put back at piece ${a.z.toFixed(1)}, the checkpoint is piece 5`); t.check(await t.seen('#invPill'), 'it does not say Practice after a fall');
    },
    'every track has its own best and medals, and Next track goes on': async t => {
      const run = async () => { await botRun(t); return { time: await t.text('#resTime'), medals: await t.eval(() => document.querySelectorAll('#resMedals .got').length), n: await t.eval(() => __rl.G.builtin) }; }, cards = () => t.eval(() => [...document.querySelectorAll('#tierList .tcard')].slice(0, 3).map(c => [(c.querySelector('small').textContent.match(/\d+:\d\d\.\d{3}/) || [''])[0], +(c.querySelector('.medal').className.match(/m(\d)/) || [0, 0])[1]]));
      await t.press('#tracksBtn'); const none = await cards(); await t.press('#tierList .tcard:nth-child(1)'); await t.press('#sheetBody .btn'); await t.needs(() => __rl.G.mode === 'race' && !__rl.G.overlay, 3000, 'the track did not open'); const one = await run(); await t.press('#resBtns .btn.coral'); await t.needs(() => __rl.G.mode === 'race' && !__rl.G.overlay && __rl.G.wait, 3000, 'the next track did not open'); const two = await run(); t.same([one.n, two.n], [0, 1], 'the track after Next track'); t.check(one.time !== two.time, 'the same time on both tracks');
      const want = [[one.time, one.medals], [two.time, two.medals], none[2]]; await t.load(true); t.same([+await t.text('#pDone'), +await t.text('#pMedals')], [2, one.medals + two.medals], 'tracks finished and medals on the menu'); await t.press('#tracksBtn'); t.same(await cards(), want, 'time and medal on the first three tracks');
    },
    'the builder deletes, undoes and redoes, and refuses a damaged track code': async t => {
      const pieces = () => t.eval(() => __rl.ED.track.pieces.map(p => p.z)); await own(t); await t.press('#mineList .btn:nth-of-type(2)'); const all = await pieces(); t.same(all.length, 8, 'pieces in the builder');
      const p = await t.eval(() => __rl.tileToScreen(0, 4)); await t.page.mouse.move(p.x, p.y); await t.run(50); await t.page.mouse.click(p.x, p.y, { button: 'right' }); await t.run(50); const less = all.filter(z => z !== 4); t.same(await pieces(), less, 'the pieces after a right click on one'); t.check(!/Ready/.test(await t.text('#edCheck')), 'a track with a hole in it passes the check'); await t.page.keyboard.press('Control+z'); await t.run(50); t.same(await pieces(), all, 'the pieces after Ctrl+Z'); await t.page.keyboard.press('Control+y'); await t.run(50); t.same(await pieces(), less, 'the pieces after Ctrl+Y'); await t.press('#edUndo'); t.same(await pieces(), all, 'the pieces after the undo button');
      await t.press('#edBack'); await t.load(true); await t.press('#editBtn'); const rows = () => t.eval(() => [...document.querySelectorAll('#mineList .mrow small')].map(x => x.textContent.match(/\d+/)[0])); t.same(await rows(), ['8'], 'pieces of the track after opening the game again');
      const c = await code(t, SHORT), i = c.length - 12; for (const bad of [c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1), c.slice(0, -5), 'hello']) { await t.page.fill('#mCode', bad); await t.press('#mImport'); t.check((await t.text('#mMsg')).length > 5, 'nothing says that the code is wrong'); t.same(await rows(), ['8'], 'tracks after a code that is ' + (bad === 'hello' ? 'no code' : 'damaged')); }
    },
    'undo in the builder takes back a change of the look too': async t => {
      const look = () => t.eval(() => __rl.ED.track.theme | 0); await own(t); await t.press('#mineList .btn:nth-of-type(2)'); const was = await look(); await t.page.selectOption('#edTheme', '1'); t.same(await look(), 1, 'the look after picking another one'); await t.press('#edUndo'); t.same(await look(), was, 'the look of the track after one undo');
      const all = () => t.eval(() => [__rl.ED.track.theme | 0, __rl.ED.track.pieces.length, +document.querySelector('#edTheme').value]), first = await all();
      await t.press('#edRedo'); t.same(await all(), [1, first[1], 1], 'look, pieces and the picked look after redo');
      await t.press('#edUndo'); t.same(await all(), first, 'look, pieces and the picked look after a second undo');
    },
    'the car, its paint and your settings are kept': async t => {
      const now = () => t.eval(() => [JSON.parse(localStorage['rampline:garage'] || '{}'), JSON.parse(localStorage['rampline:set'] || '{}')]).then(([g, s]) => [g.car, g.col, g.pat, g.name, s.cam, s.ghost]), on = () => t.eval(() => ['#cars', '#swatches', '#garageBox .seg', '#camSeg', '#ghostSeg'].map(q => [...document.querySelectorAll(q + ' button')].slice(0, 8).findIndex(b => b.getAttribute('aria-pressed') === 'true')));
      await t.press('#cars button:nth-child(3)'); await t.press('#swatches button:nth-child(5)'); await t.press('#garageBox .seg button:nth-child(2)'); await t.page.fill('#garageBox .nm', 'Zed'); await t.page.keyboard.press('Tab'); await t.press('#ghostSeg [data-g="0"]'); await t.press('#camSeg [data-c="1"]'); await t.load(true);
      t.same(await now(), [2, 4, 1, 'Zed', 1, 0], 'car, paint, pattern, name, camera and ghost that are kept'); t.same(await on(), [2, 4, 1, 1, 1], 'what is picked on the menu'); t.same(await t.eval(() => document.querySelector('#garageBox .nm').value), 'Zed', 'the name in the garage');
    },
  },
  breaks: [
    { name: 'the best is not saved', find: 'save.pb[key]=e;saveNow();', put: 'save.pb[key]=e;', test: 'a clean finish gives its time and the medals it earned' },
    { name: 'every medal is given', find: "if(best<=tt)div.className='got'", put: "div.className='got'", test: 'a clean finish gives its time and the medals it earned' },
    { name: 'any run is the best', find: 'isPb=clean&&(!old||ms<old.t)', put: 'isPb=clean', test: 'a slower run keeps the best and shows the gap' },
    { name: 'a run with help counts', find: 'const clean=car.resp===0;', put: 'const clean=true;', test: 'going back to a checkpoint makes it practice' },
    { name: 'the builder does not save', find: 'if(i>=0)a[i]=rec;else a.unshift(rec);', put: '', test: 'a track made in the builder is kept and can be driven' },
    { name: 'the finish needs no checkpoint', find: 'if(fr>=0&&car.cpt.every(t=>t>=0))car.fin=', put: 'if(fr>=0)car.fin=', test: 'the finish counts only after every checkpoint, and a fall puts you back at the last one' },
    { name: 'a fall puts you back at the start', find: 'const s=car.last;', put: 'const s=null;', test: 'the finish counts only after every checkpoint, and a fall puts you back at the last one' },
    { name: 'every track shares one best', find: "startRace(builtinTrack(bi+1),TRACKS[bi+1].id,bi+1,false)", put: "startRace(builtinTrack(bi+1),TRACKS[0].id,bi+1,false)", test: 'every track has its own best and medals, and Next track goes on' },
    { name: 'the medals are not on the track cards', find: "md.className='medal'+(m?' m'+m:'')", put: "md.className='medal'", test: 'every track has its own best and medals, and Next track goes on' },
    { name: 'undo does nothing', find: 'function edUndo(){edStep(ED.undo,ED.redo)}', put: 'function edUndo(){ED.redo.push(ED.undo.pop())}', test: 'the builder deletes, undoes and redoes, and refuses a damaged track code' },
    { name: 'undo leaves the look as it is', find: 'function edUndo(){edStep(ED.undo,ED.redo)}', put: 'function edUndo(){const l=ED.track.theme;edStep(ED.undo,ED.redo);ED.track.theme=l}', test: 'undo in the builder takes back a change of the look too' },
    { name: 'a damaged code is let in', find: 'if(h!==ck)return', put: 'if(false)return', test: 'the builder deletes, undoes and redoes, and refuses a damaged track code' },
    { name: 'the garage is not saved', find: "saveSet();store.set('garage',gar)", put: 'saveSet()', test: 'the car, its paint and your settings are kept' },
    { name: 'the camera you pick is not saved', find: 'set.cam=+b.dataset.c;saveSet();', put: 'set.cam=+b.dataset.c;', test: 'the car, its paint and your settings are kept' },
    { name: 'the pause does not stop the car', find: 'if(!G.paused&&!G.overlay){', put: 'if(true){' },
    { name: 'the ghost of a best is not kept', find: "store.set(ghostKey(key),{v:car.pv,f:2,t:ms,g})", put: 'g', test: 'shared' },
  ],
};
