// The owners get everything (December 2026): the captains (miles.js OWNERS) see their unlimited balance on the hub pages,
// own every tycoon pass, and wear the looks other players earn (Spire's hats, Turbo Trail's trails, Updraft's height
// rewards). Everyone else sees exactly what they saw before. In a real browser (Playwright), with the captain check
// stood in for by captains.js's test hook (window.__captains.as), so no Google account is used; nothing real is reached
// (firebaseio, gstatic, googleapis, analytics and fonts are blocked, account.js is a stand-in, and the API answers here).
//   python3 -m http.server 8962   (from the repo root, in another terminal)
//   node e63334287a3deaa3/shop/tests/owners.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { OWNERS } from '../../../functions/_captains.js';
import { shopSwitch } from './fakes.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = 'http://localhost:8962', B = BASE + '/e63334287a3deaa3/';
const OUT = process.env.SHOTS || '/tmp/owners-shots';
execFileSync('mkdir', ['-p', OUT]);
const CAP = OWNERS[0], CAP2 = OWNERS[OWNERS.length - 1], ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1';
const SIZES = [['laptop', { width: 1366, height: 768 }], ['phone', { width: 390, height: 844 }]];

// One browser for the run; a fresh context (empty storage) for each test.
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
async function open(viewport, o = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600, isMobile: viewport.width < 600 });
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in: see the init script */' }));
  await shopSwitch(ctx, false);   // these are about captains while the shop is shut to everyone else
  const api = [];
  // The wallet API: records every call; answers a captain's wallet, or "closed" for anyone else (functions/_wallet.js).
  await ctx.route('https://ascoding11.com/api/**', async r => {
    const req = r.request(), p = new URL(req.url()).pathname.replace(/^\/api\//, '');
    const cors = { 'Access-Control-Allow-Origin': BASE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    api.push(req.method() + ' ' + p);
    const who = String((await req.allHeaders()).authorization || '').replace(/^Bearer tok-/, '');
    if (p === 'wallet' && OWNERS.includes(who)) return r.fulfill({ status: 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors),
      body: JSON.stringify({ balance: 0, captain: true, owned: [], notices: [], grants: [], recent: [], mangosPerEmerald: 17, test: true, public: false, prices: null }) });
    return r.fulfill({ status: who ? 403 : 401, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: JSON.stringify({ error: 'no', reason: who ? 'closed' : 'signin' }) });
  });
  // account.js stand-in: the Google account the page's sign-in reports (store.js asks it for the token).
  await ctx.addInitScript((uid) => {
    const u = uid ? { uid, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: () => Promise.resolve('tok-' + uid) } : null;
    window.SiteAccount = { boot: () => Promise.resolve(u), user: () => u, signIn: () => Promise.resolve(u), onChange: () => {} };
  }, o.uid || '');
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  return { ctx, page, api, errors };
}
const as = (page, id) => page.evaluate(id => window.__captains.as(id), id);
const known = page => page.waitForFunction(() => window.BackRoomCaptains && window.BackRoomCaptains.known());
// Errors from the parts this change touches (a page's other scripts can complain about the blocked network).
const ours = errs => errs.filter(e => /cosmetics|wallet|captain|tycoon|TycoonShop|hat|trail|gear|reward|chip/i.test(e));

let passed = 0; const tests = [];
const test = (name, fn) => tests.push([name, fn]);

for (const [sz, vp] of SIZES) {
  for (const [label, path, inRow] of [['Back Room page', '', '.topbar'], ['phone page', 'm/', '[data-cosmetics-slot] .hbtns']]) {
    test(sz + ': ' + label + ': ∞ · Shop chip for a captain only, comes and goes with the account, asks the server nothing', async () => {
      const { ctx, page, api, errors } = await open(vp);
      await page.goto(B + path);
      await known(page);
      const chip = () => page.evaluate(() => { const c = document.getElementById('brc-chip'); return c ? { shown: !c.hidden && c.getBoundingClientRect().width > 0, text: c.textContent, href: c.getAttribute('href'), n: document.querySelectorAll('#brc-chip').length } : null; });
      assert.equal(await chip(), null, 'signed out: no chip');
      assert.equal(await as(page, ALICE), false);
      assert.equal(await chip(), null, 'another Google account: no chip');
      assert.equal(await page.evaluate(() => window.BackRoomCosmetics.on()), false);
      assert.equal(await as(page, CAP), true);
      await page.waitForSelector('#brc-chip:not([hidden])');
      let c = await chip();
      assert.deepEqual(c, { shown: true, text: '∞ · Shop', href: '/e63334287a3deaa3/shop/', n: 1 });
      assert.ok(await page.$(inRow + ' > #brc-chip'), 'the chip sits in ' + inRow);
      assert.equal(await page.evaluate(() => window.BackRoomWallet.unlimited()), true);
      // On the page, in view, nothing scrolls sideways and nothing overlaps it.
      const lay = await page.evaluate(() => {
        const c = document.getElementById('brc-chip').getBoundingClientRect(), bad = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page scrolls sideways');
        if (c.left < 0 || c.right > innerWidth + 1) bad.push('chip off screen ' + c.left + '..' + c.right);
        [...document.getElementById('brc-chip').parentNode.children].forEach(e => {
          if (e.id === 'brc-chip' || e.hidden) return; const r = e.getBoundingClientRect(); if (!r.width) return;
          if (r.left < c.right - 1 && c.left < r.right - 1 && r.top < c.bottom - 1 && c.top < r.bottom - 1) bad.push('overlaps ' + (e.id || e.className || e.tagName));
        });
        return bad;
      });
      assert.deepEqual(lay, []);
      await page.screenshot({ path: OUT + '/' + sz + '-' + (path ? 'phone-page' : 'hub') + '-captain.png' });
      // The other owner too; then signing out hides it, and signing back in shows the same chip again.
      assert.equal(await as(page, CAP2), true);
      assert.equal((await chip()).shown, true);
      assert.equal(await as(page, null), false);
      assert.equal((await chip()).shown, false, 'signed out: hidden');
      assert.equal(await page.evaluate(() => window.BackRoomCosmetics.on()), false);
      assert.equal(await as(page, ALICE), false);
      assert.equal((await chip()).shown, false, 'not a captain: hidden');
      assert.equal(await as(page, CAP), true);
      c = await chip(); assert.equal(c.shown, true); assert.equal(c.n, 1);
      await page.waitForTimeout(800);
      assert.deepEqual(api, [], 'the hub asks the wallet server nothing');
      assert.deepEqual(ours(errors), []);
      await ctx.close();
    });
  }

  test(sz + ': Idle Woodshop Tycoon: a captain owns every pass at once (no taps), the panel says Owned; gone again for anyone else', async () => {
    const { ctx, page, api, errors } = await open(vp, { uid: CAP });
    await page.goto(B + 'heartwood/');
    await page.waitForFunction(() => window.Heartwood && window.Heartwood.core && window.TycoonShop);
    await known(page);
    const perks = () => page.evaluate(() => Object.assign({}, window.Heartwood.core.perks));
    const allOn = p => Object.keys(p).length >= 10 && Object.values(p).every(v => v === true);
    const allOff = p => Object.values(p).every(v => v === false);
    assert.ok(allOff(await perks()), 'nobody known yet: no passes');
    assert.equal(await as(page, CAP), true);
    await page.waitForFunction(() => Object.values(window.Heartwood.core.perks).every(v => v === true));
    assert.ok(allOn(await perks()));
    await page.waitForFunction(() => window.TycoonShop.state().ready && window.TycoonShop.state().captain);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('tycoonshop:v1'))).cap, 1);
    assert.ok(allOn(await page.evaluate(() => window.TycoonShop.perksNow('heartwood'))));
    // The panel: every pass Owned (the six of its own and the four every game sells), products still buyable.
    await page.evaluate(() => window.TycoonShop.open('passes'));
    await page.waitForSelector('.ts-it');
    const passes = await page.evaluate(() => [...document.querySelectorAll('.ts-it')].filter(e => /^(x2|auto|speed|storage|offline|tool|mega|crew\d)$/.test(e.dataset.sec || '')).map(e => { const b = e.querySelector('button'); return [e.dataset.sec, b.textContent, b.disabled]; }));
    assert.equal(passes.length, 10, JSON.stringify(passes));
    passes.forEach(([id, t, dis]) => { assert.equal(t, 'Owned', id); assert.equal(dis, true, id); });
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.ts-it button[data-a="buy"]')].some(b => /cash|boost|bag|crate|truck|vault|2x/i.test(b.closest('.ts-it').textContent))), 'products are still there to buy');
    await page.screenshot({ path: OUT + '/' + sz + '-heartwood-captain-shop.png' });
    await page.evaluate(() => window.TycoonShop.close());
    // Signed out: the passes go at once, and the cache forgets the captain, so the next load starts without them.
    assert.equal(await as(page, null), false);
    await page.waitForFunction(() => Object.values(window.Heartwood.core.perks).every(v => v === false));
    assert.notEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('tycoonshop:v1'))).cap, 1);
    assert.ok(allOff(await page.evaluate(() => window.TycoonShop.perksNow('heartwood'))));
    // Nothing was bought or claimed for it: the only calls are reading the wallet.
    assert.ok(api.length > 0 && api.every(c => c === 'GET wallet'), JSON.stringify(api));
    assert.deepEqual(ours(errors), []);
    await ctx.close();
  });

  test(sz + ': Idle Woodshop Tycoon: anyone else gets no passes and no shop', async () => {
    const { ctx, page, api, errors } = await open(vp, { uid: ALICE });
    await page.goto(B + 'heartwood/');
    await page.waitForFunction(() => window.Heartwood && window.Heartwood.core && window.TycoonShop);
    assert.equal(await as(page, ALICE), false);
    await page.waitForTimeout(900);
    assert.ok(Object.values(await page.evaluate(() => window.Heartwood.core.perks)).every(v => v === false));
    assert.equal(await page.evaluate(() => window.TycoonShop.available()), false);
    assert.deepEqual(api, [], 'a player who is not a captain never asks the server (the shop is shut)');
    assert.deepEqual(ours(errors), []);
    await ctx.close();
  });

  test(sz + ': Spire: a captain wears every hat (level and coin hats) without the level or coins; the profile is untouched', async () => {
    const { ctx, page, errors } = await open(vp);
    await page.addInitScript(() => { try { if (!localStorage.getItem('spire:hat')) localStorage.setItem('spire:hat', JSON.stringify('wizard')); } catch (e) {} });
    await page.goto(B + 'spire/');
    await page.waitForFunction(() => window.__tw && document.querySelectorAll('#hats button').length >= 11);
    await known(page);
    const hats = () => page.evaluate(() => [...document.querySelectorAll('#hats button')].map(b => ({ locked: b.classList.contains('locked'), on: b.getAttribute('aria-pressed') === 'true' })));
    const profile = () => page.evaluate(() => localStorage.getItem('spire:profile'));
    const before = await profile();
    let h = await hats();
    assert.ok(h.filter(x => x.locked).length >= 8, 'a new player: most hats locked');
    assert.equal(h.findIndex(x => x.on), 0, 'the saved wizard hat (coins, not owned) is not worn: no hat');
    assert.equal(await as(page, CAP), true);
    await page.waitForFunction(() => ![...document.querySelectorAll('#hats button')].some(b => b.classList.contains('locked')));
    h = await hats();
    assert.equal(h.filter(x => x.locked).length, 0, 'a captain: every hat open');
    assert.equal(h.findIndex(x => x.on), 10, 'the saved wizard hat comes back once the captain is known');
    // Wear the crown (level 8) by tapping it, in the menu's You panel.
    await page.click('#youBtn');
    await page.waitForSelector('#hats button', { state: 'visible' });
    const crown = await page.evaluate(() => [...document.querySelectorAll('#hats button')].findIndex(b => /crown/i.test(b.getAttribute('aria-label') || '')));
    await page.locator('#hats button').nth(crown).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('spire:hat')), '"crown"');
    assert.equal(await profile(), before, 'nothing added to the profile (no coins spent, no hats bought)');
    await page.screenshot({ path: OUT + '/' + sz + '-spire-captain-hats.png' });
    // Signed out: locked again and the crown comes off (the saved choice stays for next time).
    assert.equal(await as(page, null), false);
    await page.waitForFunction(() => [...document.querySelectorAll('#hats button')].filter(b => b.classList.contains('locked')).length >= 8);
    assert.equal((await hats()).findIndex(x => x.on), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('spire:hat')), '"crown"');
    assert.deepEqual(ours(errors), []);
    await ctx.close();
  });

  test(sz + ': Turbo Trail: a captain wears every trail without the stars; speeds still need their stars', async () => {
    const { ctx, page, errors } = await open(vp);
    await page.goto(B + 'turbo-trail/');
    await page.waitForFunction(() => window.__sr && document.querySelectorAll('#trails button').length === 9);
    await known(page);
    const st = () => page.evaluate(() => ({ trails: [...document.querySelectorAll('#trails button')].map(b => b.disabled), speeds: [...document.querySelectorAll('#speedSeg button')].map(b => b.disabled) }));
    let s = await st();
    assert.deepEqual(s.trails, [false, true, true, true, true, true, true, true, true], 'no stars: only None');
    assert.equal(await as(page, CAP), true);
    await page.waitForFunction(() => ![...document.querySelectorAll('#trails button')].some(b => b.disabled));
    s = await st();
    assert.deepEqual(s.speeds, [false, true, true, true], 'speed upgrades still need stars');
    await page.locator('#trails button').nth(8).click();          // Galaxy, 75 stars
    assert.equal(await page.evaluate(() => window.__sr.prog.trail), 'galaxy');
    assert.equal(await page.evaluate(() => window.__sr.trail.id), 'galaxy');
    assert.equal(await page.evaluate(() => window.__sr.prog.speed), 0);
    await page.screenshot({ path: OUT + '/' + sz + '-turbotrail-captain-trails.png' });
    assert.equal(await as(page, null), false);
    await page.waitForFunction(() => document.querySelectorAll('#trails button:disabled').length === 8);
    assert.equal(await page.evaluate(() => window.__sr.trail.id), 'none', 'signed out: the trail is off');
    assert.equal(await page.evaluate(() => window.__sr.prog.trail), 'galaxy', 'the choice stays saved');
    assert.deepEqual(ours(errors), []);
    await ctx.close();
  });

  test(sz + ': Updraft: a captain wears all three height rewards before reaching them; nobody else is changed', async () => {
    const { ctx, page, errors } = await open(vp);
    await page.goto(B + 'updraft/');
    await page.waitForFunction(() => window.__up);
    await known(page);
    assert.equal(await page.evaluate(() => window.__up.gearOn()), false);
    assert.equal(await as(page, CAP), true);
    await page.waitForFunction(() => window.__up.GEAR && window.__up.GEAR.isOpen !== undefined && document.getElementById('gearMenu'));
    assert.equal(await page.evaluate(() => window.__up.best.h || 0) < 1000, true, 'a new player: no height yet');
    await page.evaluate(() => window.__up.GEAR.open());
    await page.click('.gtabs button[data-tab="reward"]');
    const tiles = await page.evaluate(() => [...document.querySelectorAll('.gt[data-k="r"]')].map(b => b.textContent));
    assert.equal(tiles.length, 4);
    assert.ok(tiles.every(t => !/ m$/.test(t.trim())), 'no height labels on a captain\'s rewards: ' + JSON.stringify(tiles));
    await page.click('.gt[data-k="r"][data-n="3"]');
    assert.equal(await page.evaluate(() => window.__up.GEAR.look.r), 3, 'the Golden Crown is worn');
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('updraft:gear'))).r, 3);
    assert.match(await page.evaluate(() => document.querySelector('.gdesc').textContent), /Yours as a captain\. Players earn it at 3,000 m\./);
    await page.screenshot({ path: OUT + '/' + sz + '-updraft-captain-rewards.png' });
    // Others still check the sender's best height: a look with the Crown from a climber at 400 m draws no reward.
    assert.equal(await page.evaluate(() => (window.__up.GEAR.parse('0.0.3.0.0', 400) || {}).r), 0);
    assert.deepEqual(ours(errors), []);
    await ctx.close();
  });
}

let failed = 0;
for (const [name, fn] of tests) {
  try { await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e && e.stack || e).toString().split('\n').slice(0, 6).join('\n     ')); }
}
await browser.close();
console.log('\n' + passed + ' passed, ' + failed + ' failed (screenshots in ' + OUT + ')');
process.exit(failed ? 1 : 0);
