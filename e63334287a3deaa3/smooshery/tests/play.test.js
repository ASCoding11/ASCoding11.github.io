// Plays Smooshery in a real browser: mouse, finger, keys, saving, every window, upright and sideways.
// Serve the repo first (python3 -m http.server 8962), then: node tests/play.test.js [folder for screenshots]
const { chromium, devices } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8962') + '/e63334287a3deaa3/smooshery/', shots = process.argv[2];
let bad = 0; const ok = (v, what) => { if (!v) { bad++; console.log('FAIL', what); } else if (process.env.V) console.log('ok  ', what); };
(async () => {
  const b = await chromium.launch();
  const at = async (name, o, fn) => {
    const c = await b.newContext(o), p = await c.newPage();
    p.on('pageerror', e => ok(false, name + ' page error: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS/.test(m.text())) ok(false, name + ' console: ' + m.text()); });
    p.shot = n => shots && p.screenshot({ path: `${shots}/${name}-${n}.png` });
    p.pos = id => p.evaluate(i => { const t = __smoosh.things.filter(q => q.id === i).pop(); if (!t) return null; const r = t.el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id);
    p.tile = id => p.evaluate(i => { const q = [...document.querySelectorAll('.tile')].find(e => e._id === i); if (!q) return null; q.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = q.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id);
    p.g = f => p.evaluate(f); p.w = ms => p.waitForTimeout(ms);
    await p.goto(URL); await p.waitForFunction(() => window.__smoosh); await p.w(500);
    try { await fn(p, c); } catch (e) { ok(false, name + ' threw: ' + e.message.split('\n')[0]); } await c.close();
  };
  const finger = async (p, c) => { const s = await c.newCDPSession(p), ev = (type, x, y) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    return { tap: (x, y) => p.touchscreen.tap(x, y), drag: async (a, z, n = 8) => { await ev('touchStart', ...a); for (let i = 1; i <= n; i++) { await ev('touchMove', a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n); await p.w(25); } await p.w(150); await ev('touchEnd'); } }; };

  const mouse = at('desk', { viewport: { width: 1280, height: 760 } }, async p => {
    const drag = async (a, z) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 4 }); await p.mouse.move(...z, { steps: 4 }); await p.w(60); await p.mouse.up(); };
    ok(!await p.locator('#clearBtn').isDisabled(), 'Clear works with things on the table');
    await drag(await p.pos('fire'), await p.pos('water')); await p.w(1100);
    ok(await p.g(() => __smoosh.found.has('steam')), 'dragging fire on water makes steam');
    ok(await p.g(() => __smoosh.things.length === 1 && __smoosh.things[0].id === 'steam'), 'the two become one');
    // tap, tap from the shelf
    await p.click('#clearBtn'); await p.w(250); ok(await p.g(() => !__smoosh.things.length), 'Clear empties the table');
    await p.mouse.click(...await p.tile('dirt')); await p.w(200); ok(await p.g(() => __smoosh.sel && __smoosh.sel.id === 'dirt'), 'a shelf tap puts it down, picked');
    await p.mouse.click(...await p.tile('water')); await p.w(1200); ok(await p.g(() => __smoosh.found.has('mud')), 'tap dirt, tap water makes mud');
    // a pair that makes nothing
    const dud = await p.g(() => { const f = [...__smoosh.found]; for (const a of f) for (const b of f) if (!SMOOSH.mix(a, b)) return [a, b]; });
    await p.click('#clearBtn'); await p.w(250); await p.g(d => 0); await p.evaluate(d => { const a = __smoosh.addThing(d[0], 200, 250), b = __smoosh.addThing(d[1], 420, 250); }, dud); await p.w(100);
    const n0 = await p.g(() => __smoosh.things.length), A = await p.evaluate(() => { const r = __smoosh.things.map(t => t.el.getBoundingClientRect()).map(r => [r.x + r.width / 2, r.y + r.height / 2]); return r; });
    await drag(A[0], A[1]); await p.w(900); ok(await p.g(() => __smoosh.things.length) === n0, 'a failed pair keeps both things'); ok(await p.g(() => __smoosh.bad.size === 1), 'and is remembered');
    ok(await p.evaluate(() => { const [a, b] = __smoosh.things; return Math.hypot(a.x - b.x, a.y - b.y) > 70; }), 'and the two part');
    // double tap copies
    const q = await p.evaluate(() => { const r = __smoosh.things[0].el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.dblclick(...q); await p.w(300);
    ok(await p.g(() => __smoosh.things.length) === n0 + 1, 'double tap copies');
    // back to the shelf
    const s = await p.evaluate(() => { const r = document.querySelector('#shelf').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await drag(await p.evaluate(() => { const r = __smoosh.things[0].el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), s); await p.w(300);
    ok(await p.g(() => __smoosh.things.length) === n0, 'dragging to the shelf puts it away');
    // hints
    const h0 = await p.g(() => __smoosh.S.hints); await p.keyboard.press('h'); await p.w(200); ok(await p.g(() => __smoosh.S.hints) === h0 - 1, 'H uses a hint'); await p.shot('hint1');
    await p.evaluate(() => { __smoosh.S.hints = 3; __smoosh.tick(); }); await p.keyboard.press('h'); await p.w(200); await p.shot('hint2');
    // 10 minutes away adds nothing to the clock
    await p.evaluate(() => { __smoosh.S.hints = 0; __smoosh.S.hintMs = 1000; const real = performance.now.bind(performance); performance.now = () => real() + 600000; }); await p.w(1500);
    ok(await p.g(() => __smoosh.S.hints === 0 && __smoosh.S.hintMs < 6000), '10 minutes away gives no hint'); await p.evaluate(() => { delete performance.now; });
    // search
    await p.keyboard.press('/'); await p.keyboard.type('ste'); await p.w(150); ok(await p.g(() => document.querySelectorAll('.tile').length === 1), 'search finds steam'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.w(100);
    // windows
    await p.evaluate(() => __smoosh.learn(SMOOSH.items.slice(0, 70).map(i => i.id))); await p.w(900); await p.shot('many');
    await p.keyboard.press('b'); await p.w(900); await p.shot('book'); ok(await p.locator('#book').isVisible(), 'B opens the book');
    await p.locator('.bt:not(.q)').nth(6).click(); await p.w(500); await p.shot('one'); ok(await p.locator('#one').isVisible(), 'a page opens');
    await p.keyboard.press('Escape'); ok(!await p.locator('#one').isVisible() && await p.locator('#book').isVisible(), 'Escape goes back one'); await p.keyboard.press('b'); ok(!await p.locator('#book').isVisible(), 'B closes the book');
    await p.click('#menuBtn'); await p.w(500); await p.shot('menu'); await p.click('#wipeRow'); await p.w(200); await p.shot('wipe'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    // save, reload
    const was = await p.g(() => [__smoosh.found.size, __smoosh.made.size, __smoosh.bad.size, __smoosh.things.length]); await p.g(() => __smoosh.saveNow()); await p.reload(); await p.waitForFunction(() => window.__smoosh); await p.w(400);
    const is = await p.g(() => [__smoosh.found.size, __smoosh.made.size, __smoosh.bad.size, __smoosh.things.length]); ok(String(was) === String(is), `a reload keeps everything (${was} / ${is})`);
    // the last one
    await p.evaluate(() => { const last = SMOOSH.items[SMOOSH.items.length - 1].id, w = SMOOSH.by[last].ways[0]; __smoosh.learn(SMOOSH.items.map(i => i.id).filter(i => i !== last)); const a = __smoosh.addThing(w[0], 200, 250), b = __smoosh.addThing(w[1], 420, 250); __smoosh.combine(a, b); }); await p.w(5200); await p.shot('all');
    ok(await p.g(() => __smoosh.found.size === SMOOSH.items.length), 'all found'); ok(await p.g(() => /^(?!.*[{]).*203/.test(document.querySelector('#allText').textContent)), 'the last window says so: ' + await p.g(() => document.querySelector('#all').hidden + ' ' + document.querySelector('#allText').textContent + ' ' + __smoosh.found.size));
  });

  const touch = at('phone', { ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: 2 }, async (p, c) => {
    const f = await finger(p, c); await p.shot('first');
    const over = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return [document.documentElement.scrollWidth - innerWidth, r('#bookBtn').left - r('#logo').right]; }); ok(over[0] <= 0, 'no sideways scroll'); ok(over[1] >= 0, 'the logo clears the book button ' + over[1]);
    await f.drag(await p.pos('fire'), await p.pos('water')); await p.w(1100); ok(await p.g(() => __smoosh.found.has('steam')), 'a finger drag makes steam'); await p.shot('steam');
    const d = await p.tile('dirt'), t = await p.evaluate(() => { const r = document.querySelector('#table').getBoundingClientRect(); return [r.right - 60, r.bottom - 70]; });
    const n = await p.g(() => __smoosh.things.length); await f.drag(d, t); await p.w(300); ok(await p.g(() => __smoosh.things.length) === n + 1, 'a thing drags up off the shelf');
    await f.tap(...await p.pos('dirt')); await p.w(400); ok(await p.g(() => __smoosh.sel && __smoosh.sel.id === 'dirt'), 'tap picks'); await p.shot('picked'); await f.tap(...await p.tile('water')); await p.w(1200); ok(await p.g(() => __smoosh.found.has('mud')), 'tap then shelf tap smooshes');
    await p.evaluate(() => __smoosh.learn(SMOOSH.items.slice(0, 60).map(i => i.id))); await p.w(900);
    const s0 = await p.g(() => document.querySelector('#grid').scrollLeft), n1 = await p.g(() => __smoosh.things.length); const g = await p.evaluate(() => { const r = document.querySelector('#grid').getBoundingClientRect(); return [r.right - 30, r.y + 50]; }); await f.drag(g, [g[0] - 250, g[1] + 4]); await p.w(400);
    ok(await p.g(() => document.querySelector('#grid').scrollLeft) > s0 + 60, 'a sideways swipe scrolls the shelf'); ok(await p.g(() => __smoosh.things.length) === n1, 'without lifting anything'); await p.w(600); await p.shot('many');
    await f.tap(...await p.evaluate(() => { const r = document.querySelector('#bookBtn').getBoundingClientRect(); return [r.x + 20, r.y + 20]; })); await p.w(900); await p.shot('book'); await p.locator('.bt:not(.q)').nth(8).tap(); await p.w(500); await p.shot('one'); await p.evaluate(() => document.querySelectorAll('[data-close]').forEach(q => q.offsetParent && q.click())); await p.w(100); await p.evaluate(() => document.querySelectorAll('[data-close]').forEach(q => q.offsetParent && q.click()));
    await p.tap('#menuBtn'); await p.w(500); await p.shot('menu'); await p.keyboard.press('Escape');
    await p.setViewportSize({ width: 375, height: 560 }); await p.w(600); await p.shot('small'); ok(await p.g(() => document.querySelector('#table').getBoundingClientRect().height) > 170, 'a small phone keeps a real table ' + await p.g(() => document.querySelector('#table').getBoundingClientRect().height));
    await p.setViewportSize({ width: 320, height: 568 }); await p.w(600); await p.shot('tiny'); ok(await p.g(() => document.documentElement.scrollWidth <= innerWidth), 'fits 320 wide');
    await p.setViewportSize({ width: 820, height: 1180 }); await p.w(600); await p.shot('tablet');
    await p.setViewportSize({ width: 750, height: 342 }); await p.w(600); await p.shot('side'); ok(await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), t = r('#table'), s = r('#shelf'); return t.height > 150 && s.left >= t.right - 1 && s.bottom <= innerHeight && __smoosh.things.every(q => q.el.getBoundingClientRect().right <= s.left + 6); }), 'sideways: table and shelf side by side, things on the table');
  });
  await Promise.all([mouse, touch]); await b.close(); console.log(bad ? bad + ' failed' : 'ok'); process.exit(bad ? 1 : 0);
})();
