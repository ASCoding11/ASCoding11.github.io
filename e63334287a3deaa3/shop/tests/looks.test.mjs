// The tycoon games' looks (tycoon-looks.js and each game's js/looks.js) in a real browser, with the real wallet functions
// over the fake Firestore of fakes.mjs, like shop.test.mjs. Payments and a game's looks are switched on inside the test only.
//   python3 -m http.server 8962   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/shop/tests/looks.test.mjs [game]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch } from './fakes.mjs';
import { CATALOG, encFields, pack as svPack } from '../../../functions/_wallet.js';
import { OWNERS } from '../../../functions/_captains.js';
import * as wallet from '../../../functions/api/wallet/index.js';
import * as buy from '../../../functions/api/wallet/buy.js';
import * as tycoon from '../../../functions/api/wallet/tycoon.js';
import * as prices from '../../../functions/api/prices.js';
import { resetPricesCache } from '../../../functions/_prices.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = 'http://localhost:' + (process.env.PORT || 8962), HUB = BASE + '/e63334287a3deaa3/';
const GAMES = { heartwood: 'Heartwood', motherlode: 'Motherlode', gearhead: 'Gearhead' };
const only = process.argv[2];
const ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1', CAP = OWNERS[0];
const keys = await makeKeys(), env = { FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, ALLOWED_ORIGINS: BASE };
let fs = fakeFirestore();
globalThis.fetch = (u, o) => fakeFetch(keys, fs, fakeStripe({}))(u, o);
const ROUTES = { 'wallet': wallet, 'wallet/buy': buy, 'wallet/tycoon': tycoon, 'prices': prices };
const seed = (uid, w) => fs.docs.set('wallets/' + uid, { fields: encFields(Object.assign({ balance: 0, owned: {}, recent: [], notices: [], reqs: {}, created: 1, updated: 1 }, w)), v: 1 });
const bal = uid => Number(fs.docs.get('wallets/' + uid).fields.balance.integerValue);

const browser = await chromium.launch();
async function open(game, o) {
  const ctx = await browser.newContext({ viewport: o.vp || { width: 900, height: 600 }, hasTouch: !!o.touch, isMobile: !!o.touch }), errors = [], got = [];
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  if (o.pay) await ctx.route('**/e63334287a3deaa3/wallet.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('enabled: false,', 'enabled: true,') }); });
  if (o.live) await ctx.route('**/shop/catalog/' + game + '.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace("game: '" + game + "',", "game: '" + game + "', live: true,") }); });
  await ctx.route('https://ascoding11.com/api/**', async r => {
    const req = r.request(), url = new URL(req.url()), p = url.pathname.replace(/^\/api\//, '');
    const cors = { 'Access-Control-Allow-Origin': BASE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const h = Object.assign({}, await req.allHeaders(), { origin: BASE });
    const request = new Request(url.toString(), { method: req.method(), headers: h, body: req.method() === 'POST' ? req.postData() : undefined });
    const res = await (req.method() === 'GET' ? ROUTES[p].onRequestGet : ROUTES[p].onRequestPost)({ request, env });
    const text = await res.text();
    if (o.late && o.late.hold && req.method() === 'GET') { o.late.hold = false; await new Promise(go => { o.late.go = go; }); }   // hold this answer back
    r.fulfill({ status: res.status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: text });
  });
  const token = o.uid || o.later ? await keys.token(o.uid || o.later) : '';      // later: signed out until the page asks them to sign in
  await ctx.addInitScript(([uid, token, later]) => {
    const mk = uid => ({ uid, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: () => Promise.resolve(token) }); let u = uid ? mk(uid) : null;
    window.SiteAccount = { boot: () => Promise.resolve(u), user: () => u, signIn: () => { window.asked = (window.asked || 0) + 1; if (later) u = mk(later); return Promise.resolve(u); }, onChange: () => {} };
  }, [o.uid || '', token, o.later || '']);
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(String(e))); page.on('request', r => got.push(r.url()));
  const load = async () => {
    await page.goto(HUB + game + '/');
    await page.waitForFunction(g => window[g] && window[g].core && window.TycoonShop && window.BackRoomCaptains, GAMES[game]);
    if (o.uid) await page.evaluate(id => window.__captains.as(id), o.uid);
  };
  await load();
  return { ctx, page, errors, got, load, looks: () => page.waitForFunction(() => window.TycoonLooks && TycoonLooks.looks().length) };
}
let passed = 0; const tests = [], test = (n, f) => tests.push([n, f]);

for (const game of Object.keys(GAMES)) {
  if (only && only !== game) continue;
  test(game + ': the catalogue is exactly what the game draws, at the server\'s prices; a quarter or so is earned; all in Spanish', async () => {
    fs = fakeFirestore(); CATALOG.PUBLIC = false; resetPricesCache(); seed(CAP, {});
    const { ctx, page, errors, looks } = await open(game, { uid: CAP }); await looks();
    await page.evaluate(() => TycoonShop.open('looks')); await page.waitForFunction(() => TycoonLooks.looks().filter(l => !l.earn).every(l => TycoonLooks.price(l.id) > 0));
    const L = await page.evaluate(() => { BackRoomLang.set && 0; return TycoonLooks.looks().map(l => ({ id: l.id, name: l.name, slot: l.slot, earn: l.earn ? l.earn.txt : '', desc: l.desc, price: TycoonLooks.price(l.id), c: l.c })); });
    const px = Object.values(L)[0].id.split('-')[0], mine = L.filter(l => !l.earn), cat = Object.keys(CATALOG.ITEMS).filter(id => id.startsWith(px + '-'));
    assert.deepEqual(mine.map(l => l.id).sort(), cat.sort(), 'the same items');
    for (const l of mine) {
      const it = CATALOG.ITEMS[l.id], slug = l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); assert.ok(it[5], l.id + ' is not on sale yet');
      assert.equal(l.id, px + '-' + l.slot + '-' + slug, 'the name the catalogue gives it'); it[5] = 0; assert.equal(l.price, svPack('item:' + l.id).price, l.id); it[5] = 1;
    }
    const earned = L.length - mine.length; assert.ok(L.length >= 10 && L.length <= 16, 'how many: ' + L.length); assert.ok(earned / L.length >= 0.2 && earned / L.length <= 0.4, 'earned: ' + earned + ' of ' + L.length);
    const words = L.flatMap(l => [l.name, l.desc, l.earn]).filter(Boolean);
    const es = await page.evaluate(w => { localStorage.setItem('lang:v1', 'es'); return w; }, words); await page.reload(); await page.evaluate(id => window.__captains.as(id), CAP); await looks();
    const same = await page.evaluate(w => w.filter(x => BackRoomLang.t(x) === x), es); assert.deepEqual(same, [], 'no Spanish for these');
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(game + ': nobody but a captain sees or fetches a look, with payments shut and with payments open', async () => {
    for (const o of [{ uid: ALICE }, { uid: ALICE, pay: true }, {}]) {
      fs = fakeFirestore(); CATALOG.PUBLIC = !!o.pay; resetPricesCache(); seed(ALICE, { balance: 5000 });
      const { ctx, page, errors, got } = await open(game, o); await page.waitForTimeout(1500);
      if (o.pay) { await page.evaluate(() => TycoonShop.open()); await page.waitForSelector('.ts-it'); assert.equal(await page.locator('.tl-it,[data-k="looks"]').count(), 0); }
      assert.ok(!(await page.evaluate(() => !!window.TycoonLooks))); assert.ok(!got.some(u => /looks\.js/.test(u))); assert.deepEqual(errors, []); await ctx.close();
    }
  });

  test(game + ': signed out, on sale: everything is there at its price, a price asks for a sign-in, and signing in buys nothing', async () => {
    fs = fakeFirestore(); CATALOG.PUBLIC = true; resetPricesCache(); seed(ALICE, { balance: 5000 });
    const { ctx, page, errors, got } = await open(game, { later: ALICE, pay: true, live: true, vp: { width: 390, height: 780 }, touch: true });
    await page.waitForFunction(() => TycoonShop.available()); await page.evaluate(() => TycoonShop.open()); await page.waitForSelector('.ts-it'); await page.waitForSelector('.tl-it'); await page.waitForTimeout(600);
    const seen = await page.evaluate(g => { const C = TycoonShop.CATALOG, t = q => (document.querySelector(q) || {}).textContent || ''; return {
      want: C.PASSES[g].map(p => ['pass:' + p.id, TycoonShop.price(p.id)]).concat(C.PRODUCTS.map(p => ['prod:' + p.id, TycoonShop.price(p.id)])).filter(x => t('.ts-b[data-a="buy"][data-k="' + x[0] + '"]').trim() !== x[1]), sign: t('.ts-sign'), looks: document.querySelectorAll('.tl-it [data-v="buy"]').length, msg: t('#ts-msg'), wide: document.documentElement.scrollWidth - innerWidth, bal: !!document.querySelector('.ts-bal') }; }, game);
    assert.deepEqual(seen.want, [], 'each at its price'); assert.match(seen.sign, /Sign in with Google/); assert.ok(seen.looks >= 7, 'looks: ' + seen.looks); assert.equal(seen.msg, '', 'no warning on opening'); assert.ok(seen.wide <= 0); assert.equal(seen.bal, false, 'no balance to show');
    const b = '.ts-b[data-a="buy"][data-k="pass:mega"]'; await page.click(b); assert.equal((await page.textContent(b)).trim(), 'Sign in to buy'); assert.equal(await page.evaluate(() => window.asked || 0), 0, 'one tap only says so');
    await page.click(b); await page.waitForSelector('.ts-bal'); assert.equal(await page.evaluate(() => window.asked), 1); await page.waitForTimeout(400);
    assert.equal((await page.textContent(b)).trim(), await page.evaluate(() => TycoonShop.price('mega')), 'the price again, to tap once more'); assert.equal(await page.locator('.ts-sign').count(), 0);
    assert.ok(await page.evaluate(() => { const r = document.querySelector('[data-sec="mega"]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'back at what was tapped');
    assert.equal(bal(ALICE), 5000); assert.ok(!got.some(u => /wallet\/(buy|tycoon)/.test(u)), 'nothing was bought');
    CATALOG.PUBLIC = false; assert.deepEqual(errors, []); await ctx.close();
  });

  test(game + ': on sale: try on, change your mind, buy with two taps, wear, take off, still there after a reload, gone when signed out', async () => {
    fs = fakeFirestore(); CATALOG.PUBLIC = true; resetPricesCache(); seed(ALICE, { balance: 5000 });
    const px = Object.keys(CATALOG.ITEMS).filter(id => new RegExp('^' + { heartwood: 'hw', motherlode: 'ml', gearhead: 'gh' }[game] + '-').test(id)); px.forEach(id => { CATALOG.ITEMS[id][5] = 0; });
    const { ctx, page, errors, load, looks } = await open(game, { uid: ALICE, pay: true, live: true }); await looks();
    const [a, b2] = await page.evaluate(() => { const L = TycoonLooks.looks().filter(l => !l.earn); return [L[0].id, L.find(l => l.slot !== L[0].slot).id]; });
    const worn = () => page.evaluate(() => Object.values(TycoonLooks.worn()).filter(Boolean).map(l => l.id).sort());
    await page.evaluate(() => TycoonShop.open('looks')); await page.click('[data-v="try"][data-k="' + a + '"]');
    assert.equal(await page.evaluate(() => TycoonShop.isOpen()), false, 'the shop steps aside'); assert.deepEqual(await worn(), [a]); assert.ok(await page.isVisible('.tl-bar'));
    await page.click('.tl-bar [data-t="x"]'); assert.deepEqual(await worn(), []); assert.equal(bal(ALICE), 5000, 'trying on costs nothing');
    // the second tap; Confirm goes back to the price after 4 s, so on a slow computer ask again (that never charges)
    const confirm = async sel => { for (let n = 0; n < 8; n++) { const y = await page.evaluate(s => { const b = document.querySelector(s); if (!b || !/Confirm/.test(b.textContent)) { b && b.click(); return false; } b.click(); return true; }, sel); if (y) return; await page.waitForTimeout(200); } assert.fail('no Confirm on ' + sel); };
    // from the try-on bar: one tap only asks
    await page.evaluate(() => TycoonShop.open('looks')); await page.waitForSelector('[data-v="buy"][data-k="' + a + '"]'); const price = await page.evaluate(id => TycoonLooks.price(id), a);
    await page.click('[data-v="try"][data-k="' + a + '"]'); await page.click('.tl-bar [data-t="buy"]'); await page.waitForTimeout(500); assert.equal(bal(ALICE), 5000, 'one tap buys nothing');
    assert.match(await page.textContent('.tl-bar [data-t="buy"]'), /Confirm|\d/); await confirm('.tl-bar [data-t="buy"]');
    await page.waitForFunction(id => TycoonLooks.owns(id), a); assert.equal(bal(ALICE), 5000 - price); assert.deepEqual(await worn(), [a], 'on straight away');
    // from the panel, a second slot
    await page.click('[data-v="buy"][data-k="' + b2 + '"]'); assert.equal(bal(ALICE), 5000 - price); await confirm('[data-v="buy"][data-k="' + b2 + '"]'); await page.waitForFunction(id => TycoonLooks.owns(id), b2);
    assert.deepEqual(await worn(), [a, b2].sort());
    await load(); await looks(); await page.waitForFunction(() => Object.values(TycoonLooks.worn()).filter(Boolean).length === 2);
    await page.evaluate(() => TycoonShop.open('looks')); await page.click('[data-v="off"][data-k="' + b2 + '"]'); assert.deepEqual(await worn(), [a]);
    // an earned one is never for sale and can't be put on until it is earned
    const e = await page.evaluate(() => TycoonLooks.looks().find(l => l.earn).id); assert.equal(await page.locator('[data-v="buy"][data-k="' + e + '"]').count(), 0); assert.equal(await page.evaluate(id => TycoonLooks.wear(id), e), false);
    px.forEach(id => { CATALOG.ITEMS[id][5] = 1; }); CATALOG.PUBLIC = false;
    assert.deepEqual(errors, []); await ctx.close();
  });
}

// The "Trying on" bar on phones: a player has to be able to walk about in what they try on. Every control on the screen, the bar
// and the words, as rectangles, upright and sideways, in English and Spanish, with one tap on Buy too (its longest words).
const PHONES = [[844, 390], [667, 375], [390, 844], [360, 740]];
const CONTROLS = {
  gearhead: '#tStick,.tb,#hTL>*,#hTR>*,#pCash,#pAdW,#obj,#goal,#guide', heartwood: '#hTL>*,#hTR>*,#hAds>*,#getCash,#buyNow,#goal,#keys', motherlode: '#money,#topR>*,#goal,#ads>*,#dock>*'
};
const BEGIN = {   // from a new game to play: some way in, so every button is out
  gearhead: () => { document.getElementById('play').click(); const S = Gearhead.core.S; S.cash = 3e5; ['tools', 'bay2', 'mech1', 'lift', 'sign', 'wait', 'cashier', 'mech2', 'parking', 'expand', 'staff', 'bay4'].forEach(k => { S.built[k] = 1; }); S.stats.serve = 9; S.obj = 31; },
  heartwood: () => { document.getElementById('play').click(); const S = Heartwood.core.S; ['jack1', 'forest', 'workshop', 'cashier', 'carry'].forEach(k => { S.pads[k] = { lv: 1, paid: 0 }; }); S.cash = 5e4; S.stats.sold = 1; S.tut = 6; S.ord = { w: 5, n: 1500, got: 1, t: 0, pay: 1.23e9 }; },
  motherlode: () => { const c = Motherlode.core; c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.hire(0, 'lift'); c.hire(0, 'yard'); c.build(0); c.hire(0, 'shaft', 1); }
};
for (const game of Object.keys(GAMES)) {
  if (only && only !== game) continue;
  test(game + ': on a phone the "Trying on" bar covers no control and no words, upright and sideways, in English and Spanish', async () => {
    fs = fakeFirestore(); CATALOG.PUBLIC = true; resetPricesCache(); seed(ALICE, { balance: 5000 });
    Object.keys(CATALOG.ITEMS).filter(id => new RegExp('^' + { heartwood: 'hw', motherlode: 'ml', gearhead: 'gh' }[game] + '-').test(id)).forEach(id => { CATALOG.ITEMS[id][5] = 0; });
    const { ctx, page, errors, load, looks } = await open(game, { uid: ALICE, pay: true, live: true, vp: { width: 844, height: 390 }, touch: true }), seen = [];
    for (const lang of ['en', 'es']) {
      await page.evaluate(l => localStorage.setItem('lang:v1', l), lang); await load(); await looks(); await page.evaluate(BEGIN[game]);
      await page.evaluate(() => { document.body.classList.add('touch'); }); await page.waitForTimeout(900);
      const ids = await page.evaluate(() => { const L = TycoonLooks.looks(), long = a => a.sort((p, q) => BackRoomLang.t(q.name).length - BackRoomLang.t(p.name).length)[0].id; return [long(L.filter(l => !l.earn)), long(L.filter(l => l.earn))]; });
      await page.evaluate(() => TycoonShop.open('looks')); await page.waitForFunction(() => TycoonLooks.looks().filter(l => !l.earn).every(l => TycoonLooks.price(l.id) > 0));
      for (const [w, h] of PHONES) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(600);
        for (const [id, sure] of [[ids[0], 0], [ids[0], 1], [ids[1], 0]]) {
          await page.evaluate(i => TycoonLooks.tryOn(i), id); if (sure) await page.evaluate(() => document.querySelector('.tl-bar [data-t="buy"]').click());
          await page.waitForTimeout(800);
          const r = await page.evaluate(sel => {
            const box = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, bar = document.querySelector('.tl-bar'), B = box(bar), hits = [];
            const seen = [...document.querySelectorAll(sel)].filter(e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return e.getClientRects().length && b.width > 1 && b.height > 1 && c.visibility !== 'hidden'; });
            seen.forEach(e => { const b = box(e); if (B[0] < b[2] && B[2] > b[0] && B[1] < b[3] && B[3] > b[1]) hits.push((e.id || e.className) + ' ' + b); });
            return { B, hits, n: seen.length, shown: getComputedStyle(bar).visibility !== 'hidden', cut: [...bar.querySelectorAll('button,b')].some(e => { const b = box(e); return b[0] < B[0] || b[2] > B[2] || b[1] < B[1] || b[3] > B[3] || e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON' || [...bar.querySelectorAll('button,b')].some(f => { const c = box(f); return f !== e && b[0] < c[2] - 1 && b[2] > c[0] + 1 && b[1] < c[3] - 1 && b[3] > c[1] + 1; }); }) };
          }, CONTROLS[game]);
          const at = [lang, w + 'x' + h, id, sure ? 'confirm' : ''].join(' ') + ' bar ' + r.B + ' beside ' + r.n; seen.push(at + (r.hits.length ? ' HITS ' + r.hits.join('; ') : '') + (r.cut ? ' CUT' : '') + (r.shown ? '' : ' HIDDEN'));
          if (process.env.SHOTS && !sure && id === ids[0]) await page.screenshot({ path: process.env.SHOTS + '/bar-' + game + '-' + lang + '-' + w + '.png' });
          if (process.env.SHOTS) { console.log(seen.pop()); continue; }
          assert.ok(r.shown && r.n >= 4, at + ' shown'); assert.deepEqual(r.hits, [], at); assert.ok(!r.cut, at + ' all its words and buttons fit');
          assert.ok(r.B[0] >= 0 && r.B[1] >= 0 && r.B[2] <= w && r.B[3] <= h, at + ' is on the screen');
        }
        // Garage: the money that pops up off a finished car rises behind the goal card: none of it may be on it, in any frame
        if (game === 'gearhead' && lang === 'en') {
          const pops = await page.evaluate(() => new Promise(done => {
            let n = 0, hits = 0, held = 0, at = 0; const t0 = performance.now();
            const look = () => {
              const t = performance.now() - t0; if (t >= at && t < 2500) { at += 350; Gearhead.core.ev.push({ t: 'jobdone', bay: 0, me: true, amt: 1234567, combo: 1 }); }
              const cards = ['obj', 'goal', 'guide'].map(k => document.getElementById(k)).filter(e => e.offsetWidth).map(e => e.getBoundingClientRect());
              document.querySelectorAll('#floats .float').forEach(e => { if (!e.style.left) return; const x = parseFloat(e.style.left), y = parseFloat(e.style.top), w = e.offsetWidth / 2, h = e.offsetHeight / 2; n++; cards.forEach(c => { if (x + w > c.left + 1 && x - w < c.right - 1) { if (y + h > c.top + 1 && y - h < c.bottom - 1) hits++; if (Math.abs(y - h - c.bottom) < 2) held++; } }); });
              if (t < 3500) requestAnimationFrame(look); else done({ n, hits, held });
            }; look();
          }));
          if (process.env.SHOTS) console.log(w + 'x' + h + ' pops ' + JSON.stringify(pops)); assert.ok(pops.n > 5, 'pops seen: ' + pops.n); assert.equal(pops.hits, 0, w + 'x' + h + ' pops on the goal card');
        }
        await page.evaluate(() => TycoonLooks.stopTry());
      }
    }
    CATALOG.PUBLIC = false; assert.deepEqual(errors, []); await ctx.close();
  });
}

test('a wallet answer that a purchase overtook never takes back what was just bought', async () => {
  fs = fakeFirestore(); CATALOG.PUBLIC = true; resetPricesCache(); seed(ALICE, { balance: 5000 });
  const late = {}, { ctx, page, errors } = await open('heartwood', { uid: ALICE, pay: true, late }), buyIt = '.ts-b[data-a="buy"][data-k="pass:x2"]';
  await page.evaluate(() => TycoonShop.open('passes')); await page.waitForSelector(buyIt);
  late.hold = true; await page.evaluate(() => window.dispatchEvent(new Event('focus')));                 // asked for now, with nothing bought
  for (let i = 0; i < 200 && !late.go; i++) await page.waitForTimeout(50); assert.ok(late.go, 'a refresh is on its way');
  for (let i = 0; i < 20 && bal(ALICE) === 5000; i++) { await page.evaluate(q => { const b = document.querySelector(q); b && b.click(); }, buyIt); await page.waitForTimeout(150); }
  await page.waitForFunction(() => Heartwood.core.perks.x2); late.go(); await page.waitForTimeout(1500);      // answered last
  assert.equal(await page.evaluate(() => !!Heartwood.core.perks.x2), true, 'still owned'); assert.ok(bal(ALICE) < 5000);
  CATALOG.PUBLIC = false; assert.deepEqual(errors, []); await ctx.close();
});

for (const [n, f] of tests) { try { await f(); passed++; console.log('ok   ' + n); } catch (e) { console.log('FAIL ' + n + '\n     ' + (e.stack || e).split('\n').slice(0, 6).join('\n     ')); } }
await browser.close();
console.log(passed + ' of ' + tests.length + ' passed'); process.exit(passed === tests.length ? 0 : 1);
