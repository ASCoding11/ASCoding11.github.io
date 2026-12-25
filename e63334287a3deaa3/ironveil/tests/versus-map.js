/* WWII Frontline: Warzone: the crossroads. Three browsers in one room on a stand-in database (fakedb.js): the host changes the map, every page
   opens again on it and comes back to the same room and side with the same host; somebody with an old link lands on the right map; a match
   starts there, with places to come in at, nobody of the campaign's in it, and it can be changed back.
     (OLD_BASE: a server with the site as it was before the second map, for the check on old pages.)
     BASE=http://localhost:8000 node e63334287a3deaa3/ironveil/tests/versus-map.js */
const { chromium } = require(process.env.PLAYWRIGHT || (require('fs').existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright'));
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/warzone/', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, what, got) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || got === undefined ? '' : '  ' + JSON.stringify(got))); if (!ok) failed++; };

(async () => {
  const DB = require('./fakedb.js')(), browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const setup = ([uid, db]) => {
      try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) };
      const raf = window.requestAnimationFrame.bind(window); let held = []; window.requestAnimationFrame = (f) => (window.__hide ? (held.push(f), 0) : raf(f)); window.__back = () => { window.__hide = false; const h = held; held = []; h.forEach((f) => raf(f)); };      // a hidden tab gets no frames
  };
  const pages = await Promise.all(['ua', 'ub', 'uc'].map(async (uid) => {
    const page = await (await browser.newContext({ viewport: { width: 240, height: 150 } })).newPage(); page.errs = []; page.uid = uid; page.on('pageerror', (e) => page.errs.push(String(e.stack || e).slice(0, 400) + ' @' + page.url())); await DB.attach(page);
    await page.addInitScript(setup, [uid, DB.script]);
    await page.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.goto(URL + '?map=hamlet'); await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });  return page; }));
  const [a, b, c] = pages, names = { ua: 'Alder', ub: 'Birch', uc: 'Cedar' };
  const enter = async (p, code) => { await p.evaluate(([n, code]) => { document.getElementById('mp-name').value = n; document.getElementById('mp-code').value = code; document.getElementById('mp-go').click(); }, [names[p.uid], code]); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 20000 }); };
  const go = (p, id) => p.evaluate((id) => document.getElementById(id).click(), id), inPlay = (p) => p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 30000 });
  const until = (p, fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 100 }).then(() => true, () => false), sc = (p) => p.evaluate(() => MO.mp._.sc().join('-')), room = () => DB.tree.rooms['mo-7001'];
  console.log('WWII Frontline: Warzone, the second map');

  const back = (p, map) => p.waitForFunction((m) => window.__ready && window.MO && MO.mp && MO.mp.state === 'lobby' && MO.mp._.map === m, map, { timeout: 200000, polling: 300 }).then(() => true, () => false);
  const seen = (p) => p.evaluate(() => [MO.mp.net.hostId(), MO.mp.me.tm, [...MO.mp._.others.keys()].sort().join('+'), MO.mp.me.name]);
  await enter(a, '7001'); await enter(b, '7001'); await sleep(600);
  check(await a.evaluate(() => MO.mp._.map === 'hamlet' && !document.getElementById('mp-map').hidden) && await b.evaluate(() => document.getElementById('mp-map').hidden && /hamlet/.test(document.getElementById('mp-map-l').textContent)), 'the room starts in the hamlet; only the host can change it, and both read which it is');
  { const d = await (await browser.newContext({ viewport: { width: 240, height: 150 } })).newPage(); await DB.attach(d); await d.addInitScript(setup, ['ue', DB.script]); await d.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await d.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); await d.goto(URL); await d.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    check(await d.evaluate(() => MO.mp._.map === 'crossroads' && MO.mood === MO.sky.MOODS.day), 'a plain address opens on the day map');
    /* daylight's own field, crowns and steel (mp.js dayGround, dayLeaves, dayGun): the shaders are changed by finding a line in them, so a new wording there would switch it off without a word */
    const day = await d.evaluate(async () => { for (let i = 0; i < 80 && MO.mat('gun_blue').color.b > MO.mat('gun_blue').color.r; i++) await new Promise((r) => setTimeout(r, 250)); const L = MO.R.renderer.info.programs.map((p) => p.cacheKey), src = (m) => { const S = THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader: S.vertexShader, fragmentShader: S.fragmentShader }; m.onBeforeCompile(sh, MO.R.renderer); return sh.fragmentShader; }, leaf = src(MO.mat('leaves')), hedge = src(MO.mat('hedge')), ground = src(MO.ground.mesh.material), c = MO.mat('gun_blue').color;
      return { field: /vec3 fg = alb/.test(ground) && !/vn3\(vec3\(g \* 0\.21, 3\.0\)\) \* 0\.6/.test(ground), gaps: /qh > 0\.56\) discard/.test(leaf), hedge: /float qk/.test(hedge) && !/qh > [\d.]+\) discard/.test(hedge), steel: c.r >= c.b, drawn: L.some((k) => /-day$/.test(k)) || L.some((k) => k.includes('-day')) }; });
    check(Object.values(day).every((x) => x), 'by day: a field and not a lawn, gaps in the crowns but none in a hedge, steel that is not blue', day);
    await d.evaluate(() => { document.getElementById('mp-name').value = 'Elder'; document.getElementById('mp-code').value = '7001'; document.getElementById('mp-go').click(); }); check(await back(d, 'hamlet') && (await seen(d))[0] === 'ua', 'and joining a room on the night map takes it there');
    await d.evaluate(() => MO.mp.net.leave()); await sleep(500); await d.context().close(); await sleep(1500); }
  DB.write([['rooms/mo-7001/players/ua/mp', 'later']]); await sleep(2500);
  check(await b.evaluate(() => /needs the newest version/.test(document.getElementById('mp-wait').textContent) && /map=hamlet/.test(location.search) && MO.mp.state === 'lobby'), 'a map this page has never heard of: it says to reload, and stays in the room');
  await c.evaluate(() => { document.getElementById('mp-name').value = 'Cedar'; document.getElementById('mp-code').value = '7001'; document.getElementById('mp-go').click(); }); await sleep(2500);
  check(await c.evaluate(() => MO.mp.state !== 'lobby' && /needs the newest version/.test(document.body.innerText)), 'and so does joining such a room'); DB.write([['rooms/mo-7001/players/ua/mp', 'hamlet']]); await sleep(2500);
  await go(a, 'mp-map'); const r = await Promise.all([back(a, 'crossroads'), back(b, 'crossroads')]); check(r[0] && r[1], 'both pages open again on the crossroads and come back to the room by themselves', r); await sleep(2500);
  const sa = await seen(a), sb = await seen(b); check(sa.join() === 'ua,0,ub,Alder' && sb.join() === 'ua,1,ua,Birch', 'the same host, sides and names', [sa, sb]);
  check(await a.evaluate(() => /[?&]map=crossroads/.test(location.search) && location.hash === '#mo-7001' && !sessionStorage.getItem('ironveil:mpback')), 'the address says which map');
  await c.evaluate(() => { document.getElementById('mp-name').value = 'Cedar'; document.getElementById('mp-code').value = '7001'; document.getElementById('mp-go').click(); });      // (not enter(): its wait would run while the page opens again)
  check(await back(c, 'crossroads') && (await seen(c))[0] === 'ua', 'a third with an old link is taken to the right map and room');
  await sleep(1500); await go(a, 'mp-start'); for (const p of pages) await inPlay(p); await sleep(1500);
  const m = await b.evaluate(() => { const E = MO.mp._, P = MO.player.pos; return { foes: MO.enemies.list.filter((s) => !s.net).length, t: MO.level.targets.length, posts: MO.level.posts.length, mood: MO.mood === MO.sky.MOODS.day, n: [E.SP, E.NEAR].map((S) => Math.min(S[0].length, S[1].length)), walk: MO.phys.walkable(P.x, P.z), see: MO.mp._.others.size }; });
  check(!m.foes && !m.t && !m.posts && m.mood && m.n[0] >= 6 && m.n[1] >= 6 && m.walk && m.see === 2, 'a match there: daylight, places for both sides, none of the campaign\'s soldiers or tanks', m);
  const st = await a.evaluate(() => [MO.mp._.SP, MO.mp._.NEAR].map((S) => { let see = 0, all = 0; for (const p of S[0]) for (const q of S[1]) { all++; if (MO.phys.los(p.x, 1.65, p.z, q.x, 1.2, q.z)) see++; } return [see, all]; })); check(st.every((q) => q[0] <= q[1] * 0.005), 'no start where the two sides see each other', st);
  const w = await a.evaluate(() => { const Ph = MO.phys, bad = []; for (const S of [MO.mp._.SP, MO.mp._.NEAR]) for (const p of S[0].slice(0, 40)) { const q = S[1][0], r = Ph.path(p.x, p.z, q.x, q.z), e = r && r[r.length - 1]; if (!e || Math.hypot(e.x - q.x, e.z - q.z) > 3) bad.push([p.x, p.z]); } return bad; }); check(!w.length, 'you can walk from one end to the other', w.slice(0, 5));
  if (process.env.SHOTS) for (const [n, W, H] of [['x1', 1366, 768], ['x2', 844, 390]]) { await a.setViewportSize({ width: W, height: H }); await sleep(6000); await a.screenshot({ path: process.env.SHOTS + '/' + n + '.png', timeout: 90000 }); }
  for (const p of pages) await p.evaluate(() => { MO.mp._.sc()[0] = 40; }); for (const p of pages) await until(p, () => MO.mp.state === 'over', 20000); for (const p of pages) await go(p, 'mp-back'); await sleep(1500);
  if (process.env.SHOTS) { await a.setViewportSize({ width: 390, height: 844 }); await sleep(800); await a.screenshot({ path: process.env.SHOTS + '/x3.png', timeout: 90000 }); }
  await go(a, 'mp-map'); const h = await Promise.all(pages.map((p) => back(p, 'hamlet'))); await sleep(2500); check(h.every((x) => x) && (await seen(c))[0] === 'ua' && await a.evaluate(() => /map=hamlet/.test(location.search)), 'and back to the hamlet, all three', h);
  // --- he picks it, changes back, picks it again and shuts his tab while the others are still loading; then a page that never heard of two maps
  await go(a, 'mp-map'); await Promise.all(pages.map((p) => back(p, 'crossroads'))); await sleep(2500); await go(a, 'mp-map'); const z = await Promise.all(pages.map((p) => back(p, 'hamlet'))); check(z.every((x) => x), 'there and back again', z); await sleep(2500);
  await go(a, 'mp-map'); await sleep(700); await a.context().close(); let g = null;      // (too soon for everyone to have read it, perhaps: moving and staying are both right, as long as they agree)
  for (let i = 0; i < 80; i++) { await sleep(1000); g = await Promise.all([b, c].map((p) => p.evaluate(() => (window.MO && MO.mp && MO.mp._ && MO.mp.state === 'lobby' ? [MO.mp._.map, MO.mp.net.hostId(), MO.mp._.others.size].join() : '')).catch(() => ''))); if (i > 4 && g[0] && g[0] === g[1] && /,ub,1$/.test(g[0])) break; }
  check(g[0] && g[0] === g[1] && /,ub,1$/.test(g[0]), 'the host quits in the middle of the change: the other two are on one map, and the next one is host', g);
  if (/hamlet/.test(g[0])) { await go(b, 'mp-map'); const q = await Promise.all([back(b, 'crossroads'), back(c, 'crossroads')]); check(q[0] && q[1], 'who can change it in his turn', q); await sleep(2500); }
  const OLD = process.env.OLD_BASE; if (OLD) { const d = await (await browser.newContext({ viewport: { width: 240, height: 150 } })).newPage(); await DB.attach(d); await d.addInitScript(([db]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); } catch (e) {} const auth = { currentUser: { uid: 'ud' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; } }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [DB.script]);
    await d.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await d.goto(OLD + '/e63334287a3deaa3/warzone/#mo-7001'); await d.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await go(d, 'mp-go'); await until(d, () => MO.mp.state === 'lobby'); await sleep(2500);
    check(await b.evaluate(() => /older copy/.test(document.getElementById('mp-wait').textContent)), 'somebody on a page from before the second map: the host is told to have him reload'); for (const p of [b, c]) await p.evaluate(() => { MO.mp._.TV.afk = 1e9; });      // (nobody touches these pages: they'd be taken out of the match before he is back)
    await go(b, 'mp-start'); await inPlay(b); await inPlay(c); await sleep(2000);
    check(await d.evaluate(() => MO.mp.state === 'lobby' && document.getElementById('mp-fight').hidden) && await b.evaluate(() => MO.mp._.round().lim === 15), 'the match starts without him: he waits in the room, not on the wrong map');
    await d.goto('about:blank'); await d.goto(URL + '#mo-7001'); await d.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await go(d, 'mp-go'); check(await back(d, 'crossroads') && await until(d, () => !document.getElementById('mp-fight').hidden, 20000), 'he reloads, and is offered the fight on the right map'); await d.context().close(); }
  pages.splice(0, 1);
  const errs = pages.map((p) => p.errs).flat().concat((await Promise.all(pages.map((p) => p.evaluate(() => MO.errors)))).flat()); check(!errs.length, 'no script errors', errs.slice(0, 3));
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
