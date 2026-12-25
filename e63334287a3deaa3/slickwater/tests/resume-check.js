// The page is loaded anew in the middle of a job (an iPhone's browser does that whenever it wants the memory back): Continue is there, and puts you back at the job's last checkpoint with what you had. IDS=id,id one
// or more jobs (all of them take a quarter of an hour).   IDS=lunch-rush Q=low W=480 H=270 node tests/play.js tests/resume-check.js
const ids = await ev(() => RP.missions.order.slice()), list = (process.env.IDS || '').split(',').filter(Boolean);
const anew = async () => { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready', null, { timeout: 150000 }); await ev(() => { (RP.Sharp || AutoRes).off(); document.getElementById('fade').style.transition = 'none'; }); };
const now = () => ev(() => { const p = RP.G.player, m = RP.Run.cur, i = p.inv[p.cur]; return { id: m && m.id, k: m && m.step, x: Math.round(p.pos.x), z: Math.round(p.pos.z), y: +p.pos.y.toFixed(1), hp: Math.round(p.hp), who: p.who, alive: p.alive, time: Math.round(RP.Run.time()), gun: Object.keys(p.inv).sort().join() }; });
// a new game, seconds old: nothing of it was kept before
if (!list.length || list.includes(ids[0])) {
  await ev(async () => { await __RP__.start('new'); __RP__.sim(30); }); await anew();
  ok('a new game that was just begun can be gone on with', await ev(() => !document.getElementById('btnGoOn').hidden && !!document.getElementById('goOnWhere').textContent)); await ev(async () => { await __RP__.start('load'); __RP__.sim(30); }); const a = await now(); ok('and begins with the first job ' + JSON.stringify(a), a.id === ids[0] && a.alive);
}
for (const id of list.length ? list : ids) {
  await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(60); RP.Game.keep(); });
  // begun at its last checkpoint, from a place as near to that as the job says it is
  const k = await ev(async id => { const L = RP.missions.list[id].steps; let k = L.length - 1; while (k > 0 && !L[k].checkpoint) k--; const p = RP.G.player; await __RP__.go(20, 1290, 1); __RP__.sim(30); RP.G.player.hp = 71; RP.Player.give(RP.G.player, 'pistol', 24); RP.Run.start(id, k); __RP__.sim(60);
    // and once more from where that has put you: as in play, with the rooms round it there (from afar Last Stop's station isn't, and you stand in the street above it)
    const q = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; RP.Run.quit(); await RP.Game.go(q, {}); for (let i = 0; i < 100 && RP.G.loading; i++) await new Promise(r => setTimeout(r, 100)); __RP__.sim(30); RP.Run.start(id, k); __RP__.sim(60); return k; }, id);
  const cp = await ev(() => { const c = RP.Run.cp; return c && { x: Math.round(c.x), z: Math.round(c.z) }; }), was = await now(); await anew(); await ev(async () => { await __RP__.start('load'); __RP__.sim(60); }); const is = await now(); log(id, k, JSON.stringify(cp), JSON.stringify(was), JSON.stringify(is));
  ok(id + ': the same job, step and thief', is.id === id && is.k === was.k && is.who === was.who && is.alive); const off = Math.round(Math.hypot(is.x - was.x, is.z - was.z)); ok(id + ': where you were (' + off + ' m off), with what you carried', off < 30 && is.gun === was.gun && is.hp >= 40);
}
// the two changed over after the checkpoint, then the page was loaded anew (and the same with Try again): both have their own things still. And a new game begun as Mara gives neither the other's
if (!list.length || list.includes('safe-deposit')) for (const how of ['load', 'retry']) {
  const both = () => ev(() => { __RP__.sim(30); const o = {}, g = () => { o[RP.G.player.who] = Object.keys(RP.G.player.inv).sort().join(); }; o.who = RP.G.player.who; g(); RP.Switch.to(o.who === 'mara' ? 'jonah' : 'mara'); __RP__.sim(30); g(); return o; });
  const cp = await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(60); RP.Switch.to('mara'); __RP__.sim(30); RP.Run.start('safe-deposit', RP.missions.list['safe-deposit'].steps.findIndex(s => s.id === 'fight')); __RP__.sim(30); return { who: RP.Run.cp.who, step: RP.Run.cur.def.steps[RP.Run.cur.step].id }; });
  const was = await both(); await ev(() => RP.Game.keep()); log(how, JSON.stringify(cp), JSON.stringify(was)); ok('each has their own to begin with', was.mara.includes('hush') && !was.mara.includes('corsa') && was.jonah.includes('corsa') && !was.jonah.includes('hush'));
  if (how === 'load') { await anew(); await ev(async () => { await __RP__.start('load'); }); } else { const kept = await ev(() => { const c = RP.Run.cp; RP.Run.retry(); const o = JSON.parse(localStorage.getItem('slickwater:save')).story.cur; return !!o && o.id === c.id && o.step === c.step && !!o.cp; }); ok('Try again keeps the job in the save while its place loads', kept); await ev(async () => { await new Promise(r => setTimeout(r, 300)); for (let i = 0; i < 300 && RP.G.loading; i++) await new Promise(r => setTimeout(r, 100)); }); }
  const is = await both(); log(JSON.stringify(is)); ok(how + ': the one from the checkpoint', is.who === was.who); ok(how + ': and both with their own things', is.mara === was.mara && is.jonah === was.jonah);
}
