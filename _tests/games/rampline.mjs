// Rampline
// the checking bot's keys for this track, driven through the game's own physics: `late` steps of doing nothing first (120 a second)
const botRun = async (t, late = 0) => { const n = await t.eval(late => { const r = [...Array(late).fill(0), ...__rl.botRec()]; __rl.restart(); __rl.autoplay(r); __rl.advance((r.length - 150) / 120); return r.length; }, late); await t.needs(() => !document.querySelector('#results').hidden, 6000, 'no results after the finish'); await t.eval(() => __rl.autoplay(null)); return n / 120 * 1000; };
// a short straight track of our own with one checkpoint, put in as a share code
const own = async t => { await t.press('#editBtn'); await t.page.fill('#mCode', await t.eval(() => { const R = __rl.RL, ix = id => R.PIECES.findIndex(p => p.id === id); return R.encodeTrack({ name: 'Short one', theme: 0, pieces: ['start', 'straight', 'straight', 'cp', 'straight', 'straight', 'straight', 'finish'].map((id, z) => ({ t: ix(id), x: 0, y: 0, z, r: 0, w: 1 })) }); })); await t.press('#mImport'); };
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
  },
  breaks: [
    { name: 'the best is not saved', find: 'save.pb[key]=e;saveNow();', put: 'save.pb[key]=e;', test: 'a clean finish gives its time and the medals it earned' },
    { name: 'every medal is given', find: "if(best<=tt)div.className='got'", put: "div.className='got'", test: 'a clean finish gives its time and the medals it earned' },
    { name: 'any run is the best', find: 'isPb=clean&&(!old||ms<old.t)', put: 'isPb=clean', test: 'a slower run keeps the best and shows the gap' },
    { name: 'a run with help counts', find: 'const clean=car.resp===0;', put: 'const clean=true;', test: 'going back to a checkpoint makes it practice' },
    { name: 'the builder does not save', find: 'if(i>=0)a[i]=rec;else a.unshift(rec);', put: '', test: 'a track made in the builder is kept and can be driven' },
    { name: 'the pause does not stop the car', find: 'if(!G.paused&&!G.overlay){', put: 'if(true){' },
    { name: 'the ghost of a best is not kept', find: "store.set(ghostKey(key),{v:car.pv,f:2,t:ms,g})", put: 'g', test: 'shared' },
  ],
};
