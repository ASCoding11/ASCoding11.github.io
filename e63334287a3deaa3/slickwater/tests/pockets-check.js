// What Try again and Continue give back when a job has changed you over: both of the two have what they had at the checkpoint, nobody is left standing where it was, what the job found is still found;
// and whoever goes to another app while the game waits for a street finds their place kept and the pause screen (Q=low W=1280 H=800 node tests/play.js tests/pockets-check.js)
const anew = async () => { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready', null, { timeout: 150000 }); await ev(async () => { (RP.Sharp || AutoRes).off(); document.getElementById('fade').style.transition = 'none'; await __RP__.start('load'); }); };
const calm = async () => { const r = await ev(async () => { const t0 = performance.now(), w = () => [RP.G.loading && 'loading', RP.Story.going && 'on the way', RP.Switch.busy && 'changing over', RP.G.paused && 'paused'].filter(Boolean).join(); RP._noDraw = true; try { while (w() && performance.now() - t0 < 60000) { __RP__.tick(); await new Promise(r => setTimeout(r, 15)); } for (let i = 0; i < 20; i++) __RP__.tick(); return w(); } finally { RP._noDraw = false; } }); if (r) ok('still ' + r + ' after a minute', false); };
const at = (id, step) => ev(([id, step]) => RP.missions.list[id].steps.findIndex(s => s.id === step), [id, step]);
// what each of the two has, the one you are not from the save
const both = () => ev(() => { const P = RP.G.player, o = {}, w = P.who === 'mara' ? 'jonah' : 'mara', a = {}; for (const k in P.inv) if (P.inv[k].reserve) a[k] = P.inv[k].mag + '/' + P.inv[k].reserve; o[P.who] = a; const b = {}, k2 = RP.save.two[w].kit.inv; for (const k in k2) if (k2[k][1]) b[k] = k2[k][0] + '/' + k2[k][1]; o[w] = b; return { is: P.who, step: RP.Run.cur && RP.Run.cur.def.steps[RP.Run.cur.step].id, left: RP.save.two[w].at, mara: JSON.stringify(o.mara), jonah: JSON.stringify(o.jonah) }; });
const PART = process.env.PART || '';   // (PART=2: only what comes after the pockets)
const JOB = await ev(() => Object.keys(RP.missions.list).find(id => RP.missions.list[id].num === 14)), K1 = await at(JOB, 'fetch');
if (PART === '2') await ev(async () => { await __RP__.start('new'); }); else {
await ev(async ([id, k]) => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(30); RP.Switch.to('mara'); __RP__.sim(30); RP.Run.start(id, k); }, [JOB, K1]); await calm();
const was = await both(); log(JOB, JSON.stringify(was)); ok('the step has changed you over', was.is === 'jonah' && (await ev(() => RP.Run.cp.who)) === 'mara');
for (const how of ['Try again', 'Try again, once more', 'Continue']) {
  await ev(() => { const I = RP.G.player.inv; for (const k in I) { I[k].mag = 0; I[k].reserve = 0; } RP.Game.keep(); }); if (how === 'Continue') await anew(); else await ev(() => { RP.Run.fail('test'); RP.Run.retry(); }); await calm();
  const is = await both(); ok(`${how}: ${is.is} at ${is.step}, Jonah has ${is.jonah}, Mara ${is.mara}`, is.is === was.is && is.step === was.step && is.jonah === was.jonah && is.mara === was.mara); ok(how + ': nobody is left standing at the checkpoint', !is.left);
}
}
// found seven things, up to the terrace, and the page goes away right then
const V = await ev(() => Object.keys(RP.missions.list).find(id => RP.missions.list[id].num === 15)), K2 = await at(V, 'terrace');
await ev(([id, k]) => { RP.Run.quit(); const d = RP.missions.list[id].steps[k], e = d.enter; d.enter = function (mm) { RP.save.story.tower = { found: {}, last: { lift: 1, guards: 1, power: 1, cradle: 1, desk: 1, stairs: 1, next: 1 } }; return e.call(this, mm); }; RP.Run.start(id, k); d.enter = e; }, [V, K2]);
const n = () => ev(() => Object.keys((JSON.parse(localStorage.getItem('slickwater:save')).story.tower || {}).last || {}).length); ok('what you found is in the save as the step begins: ' + await n(), await n() === 7); await anew(); ok('and Continue has all of it', await ev(() => Object.keys(RP.Run.cur && RP.Run.cur.found || {}).length) === 7); await calm();
// a street that isn't there yet, and off to another app
await ev(async () => { RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(30); RP.waits = true; window.AT = RP.City.at; RP.City.at = () => null; const y = RP.save.you; y.x = 1; y.z = 1; for (let i = 0; i < 40 && !RP.G.loading; i++) __RP__.tick(); });
const hide = on => ev(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
ok('the game waits for the street', await ev(() => RP.G.loading)); await hide(true); ok('gone to another app: your place is kept', await ev(() => Math.abs(RP.save.you.x - 1217) < 60)); await hide(false); await ev(() => { RP.City.at = AT; });
await p.waitForFunction('!RP.G.loading', null, { timeout: 60000 }); ok('back: the pause screen, not the street at full speed', await ev(() => RP.G.paused && !document.getElementById('pause').hidden));
