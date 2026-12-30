// What the save must not lose: the job you are in when you quit to the title, and the new game's progress when the first version (old/, the same save) is opened.
//   IDS=<job> Q=low W=480 H=270 node tests/play.js tests/keeps-check.js
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')));
const now = () => ev(() => { const g = RP.G.player, m = RP.Run.cur; return { id: m && m.id, k: m && m.step, x: Math.round(g.pos.x), z: Math.round(g.pos.z), who: g.who }; });
// in the middle of a job, then Pause > Quit to title > Continue (as the two buttons do it)
const id = process.env.IDS || await ev(() => RP.missions.order[0]);
const k = await ev(async id => { const L = RP.missions.list[id].steps; let k = L.length - 1; while (k > 0 && !L[k].checkpoint) k--; await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(60); RP.Run.start(id, k); __RP__.sim(60); return k; }, id);
const was = await now(); await ev(() => document.getElementById('pQuit').onclick()); const cur = (await read()).story.cur; log(id, k, JSON.stringify(was), JSON.stringify(cur && { id: cur.id, step: cur.step, cp: !!cur.cp }));
ok('Quit to title keeps the job and its checkpoint', !!cur && cur.id === id && cur.step === was.k && !!cur.cp);
await ev(async () => { await __RP__.start('load'); __RP__.sim(60); }); const is = await now(); log(JSON.stringify(is)); ok('and Continue goes on there', is.id === id && is.k === was.k && is.who === was.who && Math.hypot(is.x - was.x, is.z - was.z) < 30);
// leaving the job is still leaving it
await ev(() => { RP.Run.quit(); RP.Game.keep(); RP.Game.title(); }); ok('a job you left stays left', !(await read()).story.cur);
// the first version keeps what it doesn't know, writes its own, and leaves a damaged field out as before
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('slickwater:save')); s.story.done['keeps-check'] = { n: 1, best: 99, medals: { a: 1 } }; s.missions = { 'borrowed-time': { done: true, best: 90 } }; s.orders = 'broken'; localStorage.setItem('slickwater:save', JSON.stringify(s)); });
const a = await read(); await p.addInitScript(() => localStorage.setItem('slickwater:preview', '1')); await p.goto(p.url().replace(/slickwater\/.*/, 'slickwater/old/?test'), { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.SW && SW.store', null, { timeout: 120000 });
await p.evaluate(() => { SW.settings.farCam = true; SW.save.cash = 4321; SW.store(); }); const b = await read(), lost = Object.keys(a).filter(f => f !== 'cash' && f !== 'orders' && f !== 'settings' && (f === 'hints' ? ['n', 'done'].some(h => JSON.stringify(a.hints[h]) !== JSON.stringify(b.hints[h])) : JSON.stringify(a[f]) !== JSON.stringify(b[f])));   // (hints: both write there, each its own entries)
log('fields:', Object.keys(a).join(' '), '| lost:', lost.join(' ') || 'none');
ok('the first version leaves the new game\'s progress alone', lost.length === 0); ok('and still saves its own', b.settings.farCam === true && b.cash === 4321 && b.missions['borrowed-time'].best === 90 && b.orders.n === 0);
