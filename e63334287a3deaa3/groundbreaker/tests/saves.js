// The saved place and the best times, by the real menus. The chapters themselves are made up here (they open at once, and save points and the end are called by hand), so this takes seconds.
//   node tests/saves.js        PORT=... for another copy of the site
const { chromium } = require('playwright'), ORIGIN = 'http://127.0.0.1:' + (process.env.PORT || 8000), KEY = 'groundbreaker:save';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0, p, ctx;
  const say = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'BAD  ') + t); };
  // the page, with this in its storage (nothing: as it was left)
  async function open(save) {
    if (save !== undefined) { if (ctx) await ctx.close(); ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, storageState: { cookies: [], origins: save ? [{ origin: ORIGIN, localStorage: [{ name: KEY, value: JSON.stringify(save) }] }] : [] } }); p = await ctx.newPage(); p.on('pageerror', e => say(false, 'page error: ' + e.message.slice(0, 200))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); }
    if (save !== undefined) await p.goto(ORIGIN + '/e63334287a3deaa3/groundbreaker/?test&q=low', { waitUntil: 'load' }); else await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.GB && GB.Menu.at === "title"', null, { timeout: 60000 });
    await p.evaluate(() => { const G = GB.G; GB.Main.start = () => { G.time = 0; G.running = true; G.paused = false; return Promise.resolve(); }; GB.Main.clear = () => { G.running = false; }; GB.fade = () => ({ done: true }); GB.R.draw = d => GB.emit('drawn', d); });
  }
  const press = async n => { const l = p.locator('#screens button').filter({ hasText: n }).first(); if (!await l.count()) return false; await l.dispatchEvent('click'); await p.waitForTimeout(40); return true; };
  const at = () => p.evaluate(() => GB.Menu.at ? GB.Menu.at : GB.Menu.id + ' at ' + GB.Menu.cp), saved = () => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  const pass = s => p.evaluate(s => { GB.G.time += s; }, s), point = i => p.evaluate(i => GB.Menu.checkpoint(i), i), quit = async () => { await p.evaluate(() => GB.Menu.title()); await p.waitForTimeout(40); }, end = async () => { await p.evaluate(() => GB.Menu.done([])); await p.waitForTimeout(40); };
  const down = async () => { await p.evaluate(() => { GB.Menu.fail('x'); GB.emit('drawn', 0); }); await p.waitForTimeout(200); }, chapter = async c => { await press(/^\W*(Chapters)$/); await p.locator('#screens .ch').nth(c - 1).dispatchEvent('click'); await p.waitForTimeout(40); };
  const goes = async (want, t) => { await quit(); await press(/^Continue/); const a = await at(); say(a === want, t + ' (' + a + ')'); await quit(); };
  const old = () => ({ v: 1, ch: 3, done: { 1: { t: 600 }, 2: { t: 700 } }, cpc: 3, cp: 4 });

  // an older chapter, played again in the middle of the story
  await open(old()); await goes('3 at 4', 'a save from before: Continue goes to its save point');
  await chapter(1); say(await at() === '1 at 0', 'an older chapter opens from its start (' + await at() + ')'); await pass(50); await point(1); await pass(50); await point(2); await goes('3 at 4', 'two save points into an older chapter, Continue still goes on with the story');
  await open(); await goes('3 at 4', 'and with the page opened afresh');
  await chapter(1); say(await at() === 'pick', 'the older chapter asks where from'); await press(/^Carry on/); say(await at() === '1 at 2', 'Carry on goes on with it (' + await at() + ')');
  await end(); await press(/^Next chapter/); say(await at() === '2 at 0', 'it runs on into the next'); await point(1); await goes('3 at 4', 'and the story is still where it was');
  { const s = await saved(); say(s.ch === 3 && s.done[2].t === 700, 'nothing else moved'); }

  await chapter(2); await press(/^From the start/); await end(); await press(/^Next chapter/); say(await at() === 'pick', 'an older chapter that ends where the story stands asks too'); await press(/^Carry on/); say(await at() === '3 at 4', 'and leads back to it (' + await at() + ')'); await quit();

  // the chapter in hand, begun anew: by a slip, and in earnest
  await chapter(3); await press(/^From the start/); say(await at() === '3 at 0', 'the chapter in hand can be begun anew'); await pass(5); await goes('3 at 4', 'left before its first save point, the old place holds');
  await press(/^Start again/); await pass(5); await goes('3 at 4', 'so it does after a slip onto Start again');
  await press(/^Start again/); await point(1); await goes('1 at 1', 'past a save point the story has begun again'); await chapter(3); await press(/^Carry on/); say(await at() === '3 at 4', 'and the old place is still in the list (' + await at() + ')'); await quit();
  await chapter(3); await press(/^From the start/); await point(1); await goes('3 at 1', 'a chapter begun anew goes on from its new save point');

  // the chapter the story is in, begun again: both places are kept, and Carry on is the one Continue goes to
  await open({ v: 1, ch: 1, done: {}, cpc: 1, cp: 4 }); await press(/^Start again/); await point(1); await quit(); await chapter(1); await press(/^Carry on/); say(await at() === '1 at 1', 'begun again, Carry on in the list opens where Continue does (' + await at() + ')'); await point(1); await goes('1 at 1', 'and the new run keeps its place');
  await chapter(1); say(await press(/^From your furthest save point/), 'the furthest one is offered by name'); say(await at() === '1 at 4', 'and opens (' + await at() + ')'); await point(4); await goes('1 at 4', 'and is then where Continue goes'); await chapter(1); say(!await press(/^From your furthest save point/), 'with one place there is only one to choose'); await quit();
  // times: everything counts, whether the page was closed, he went down, or it was begun again at a save point
  await open({ v: 1, ch: 1, done: {}, cpc: 0, cp: 0 }); await press(/^Begin|^Continue/); await pass(100); await point(1); await pass(20); await quit(); await open(); await press(/^Continue/); say(await at() === '1 at 1', 'chapter 1 goes on after a reload'); await pass(30); await down(); await pass(10); await p.evaluate(() => GB.Menu.pause()); await press(/^Restart/); await pass(40); await end();
  { const t = ((await saved()).done || {})[1]; say(t && Math.abs(t.t - 180) < 3, 'its time: 100 to the save point, 30 and down, 10 and restarted, 40 to the end (' + (t && Math.round(t.t)) + ')'); } await press(/^Next chapter/); await point(1); await goes('2 at 1', 'the story goes on into chapter 2');
  await open({ v: 1, ch: 3, done: { 1: { t: 600 }, 2: { t: 700 } }, cpc: 2, cp: 3 }); await chapter(2); if (await at() === 'pick') await press(/^Carry on/); await point(3); await pass(30); await end(); { const s = await saved(); say(s.done[2].t === 700, 'a place whose time is not known gives no false best time (' + Math.round(s.done[2].t) + ')'); }

  // the phone took the graphics in the middle of an older chapter: the fresh page goes back to it, and the story keeps its place
  await open(old()); await chapter(1); await point(1); await p.evaluate(() => GB.Menu.keep()); { const k = await p.evaluate(() => JSON.parse(sessionStorage.getItem('groundbreaker:back'))); say(k && k.id === 1 && k.cp === 1, 'a fresh page is told where to go on'); await p.evaluate(() => sessionStorage.removeItem('groundbreaker:back')); } await goes('3 at 4', 'and the story keeps its place');

  // the end of it all, and after
  await open({ v: 1, ch: 5, done: { 1: { t: 1 }, 2: { t: 1 }, 3: { t: 1 }, 4: { t: 1 } }, cpc: 5, cp: 2 }); await press(/^Continue/); say(await at() === '5 at 2', 'the last chapter goes on'); await end(); await goes('5 at 0', 'with the story done, Continue is the last chapter'); await chapter(2); await point(3); await goes('2 at 3', 'and then whatever was played last'); await chapter(4); await point(1); await goes('4 at 1', 'each time'); await chapter(1); await end(); await press(/^Next chapter/); await press(/^Carry on/); say(await at() === '2 at 3', 'with every place kept (' + await at() + ')'); await quit(); await chapter(3); await end(); await quit(); await press(/^Continue/); say(await at() === 'pick', 'Continue asks when it leads into a chapter begun before (' + await at() + ')');
  await open({ v: 1, ch: 4, done: { 1: { t: 600 }, 2: { t: 700 }, 3: { t: 800 } }, cpc: 1, cp: 2 }); await goes('4 at 0', 'a save whose place an older chapter had taken opens as it did, at the furthest'); await chapter(1); await press(/^Carry on/); say(await at() === '1 at 2', 'and the older one is still in the list (' + await at() + ')');
  // nothing broken by what may stand there
  for (const s of [{ v: 1, ch: 2, cpc: 9, cp: 3 }, { v: 1, ch: 2, at: { 1: 'x', 2: -1 }, cpc: 2, cp: 0 }, { v: 1, ch: 2, at: null, tm: 3, cpc: 1, cp: 1, done: { 1: {} } }]) { await open(s); await press(/^Chapters/); say(await p.locator('#screens .ch').count() === 5, 'opens with ' + JSON.stringify(s)); }
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
