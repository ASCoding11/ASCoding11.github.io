// The page itself in a real browser: keys, touch, falling, pausing, winning, the saved time and the preview gate.
//   python3 -m http.server 8962   (from the repo root)      then      node e63334287a3deaa3/swaphop/tests/page.cjs
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict');
const U = `http://localhost:${process.env.PORT || 8962}/e63334287a3deaa3/swaphop/`, { defaultBrowserType, ...phone } = devices['iPhone 13'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), errors = [];
  const open = async o => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(U); await p.waitForFunction(() => window.SHready, null, { timeout: 40000 }); return p; };
  const s = (p, k) => p.evaluate(k => SH.S[k], k), ok = t => console.log('ok  ' + t);
  let p = await open({ viewport: { width: 1000, height: 640 } });
  await p.click('#play'); const z = await s(p, 'z'); await p.keyboard.down('w'); await p.waitForFunction(z => SH.S.z > z + 0.8, z); await p.keyboard.up('w'); ok('W runs forward');
  await p.waitForFunction(() => SH.S.on); await p.keyboard.down('Space'); await p.waitForFunction(() => SH.S.side === 1); await p.keyboard.up('Space'); ok('Space jumps and swaps the blocks');
  await p.waitForFunction(() => SH.S.on); await p.evaluate(() => { SH.S.x += 20; }); await p.waitForFunction(() => SH.S.falls === 1 && SH.S.on); ok('falling counts and returns to the pad');
  await p.keyboard.press('Escape'); await p.waitForSelector('#menu:not([hidden])'); const t = await s(p, 'run'); await p.waitForTimeout(400); assert.equal(await s(p, 'run'), t); ok('the menu stops the clock');
  await p.click('#play'); await p.evaluate(() => { const e = SH.END; Object.assign(SH.S, { x: e.x, y: e.y + 0.5, z: e.z, vy: 0 }); }); await p.waitForSelector('#won:not([hidden])'); assert.match(await p.textContent('#result'), /seconds, 1 fall\./); assert.ok(await p.evaluate(() => +localStorage.getItem('swaphop:best') > 0)); ok('finishing shows the time and saves the best');
  await p.click('#replay'); assert.equal(await s(p, 'falls'), 0); ok('Run it again starts over');
  p = await open(phone); await p.tap('#play'); const cdp = await p.context().newCDPSession(p), mid = async q => { const r = await p.locator(q).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, st = await mid('#stick'), j = await mid('#jump'), z0 = await s(p, 'z');
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await send('touchStart', [{ ...st, id: 1 }]); await send('touchMove', [{ x: st.x, y: st.y - 55, id: 1 }]); await p.waitForFunction(z => SH.S.z > z + 0.5, z0);
  await send('touchStart', [{ x: st.x, y: st.y - 55, id: 1 }, { ...j, id: 2 }]); await p.waitForFunction(() => SH.S.side === 1); await send('touchEnd', []); ok('stick and JUMP work together on a phone');
  for (const v of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 667, height: 375 }, { width: 360, height: 640 }]) {
    await p.setViewportSize(v); await p.waitForTimeout(150); const hit = await p.evaluate(() => { const q = ['#stage', '#nums', '#side', '#stick', '#jump'], r = q.map(s => document.querySelector(s).getBoundingClientRect()), out = []; r.forEach((a, i) => { if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) out.push(q[i] + ' off screen'); r.forEach((c, k) => { if (k > i && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) out.push(q[i] + ' over ' + q[k]); }); }); return out; }); assert.deepEqual(hit, [], v.width + 'x' + v.height);
  } ok('nothing overlaps at four phone sizes');
  const c = await b.newContext(), g = await c.newPage(); await g.route('http://site.test/**', async r => { const u = new URL(r.request().url()); if (u.pathname === '/e63334287a3deaa3/') return r.fulfill({ contentType: 'text/html', body: 'back room' }); await r.fulfill({ response: await r.fetch({ url: `http://localhost:${process.env.PORT || 8962}${u.pathname}` }) }); });
  await g.goto('http://site.test/e63334287a3deaa3/swaphop/').catch(() => {}); await g.waitForURL('http://site.test/e63334287a3deaa3/'); ok('without the preview flag it goes to the Back Room');
  assert.deepEqual(errors, []); await b.close(); console.log('all passed');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
