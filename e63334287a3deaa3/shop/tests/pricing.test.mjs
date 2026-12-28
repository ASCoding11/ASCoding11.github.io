// The admin page's Pricing tab (d06440218d1813a3/pricing.js) in a real browser (Playwright). The page's requests to
// https://ascoding11.com/api/prices are answered by the real Pages Function (functions/api/prices.js) running here in node
// over the fake Firestore of tests/fakes.mjs: no real Firestore, Firebase or Google is reached (firebaseio, gstatic,
// googleapis and fonts are blocked). The admin key is one made fresh in the test browser: the page is served with its
// unlock swapped for one that makes that key, so the real codes and the real key are never used.
//   python3 -m http.server 8962   (from the repo root, in another terminal)
//   node e63334287a3deaa3/shop/tests/pricing.test.mjs
import assert from 'node:assert/strict';
import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';
import { createRequire } from 'node:module';
import { makeKeys, fakeFirestore, fakeFetch, plain } from './fakes.mjs';
import { OWNERS } from '../../../functions/_captains.js';
import { CATALOG, pack as svPack, tycoonItem } from '../../../functions/_wallet.js';
import { resetLimits } from '../../../functions/_lib.js';
import * as prices from '../../../functions/api/prices.js';
import { normalize, itemCost, productCost, usdToMangos, _useAdminKey, resetPricesCache } from '../../../functions/_prices.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = 'http://localhost:8962', ADMIN = BASE + '/e63334287a3deaa3/d06440218d1813a3/';
const OUT = process.env.SHOTS || path.join(os.tmpdir(), 'pricing-shots');
fs.mkdirSync(OUT, { recursive: true });
const keys = await makeKeys();
const env = { FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, ALLOWED_ORIGINS: BASE };
let store = fakeFirestore();
globalThis.fetch = (u, o) => fakeFetch(keys, store, null)(u, o);
const posts = [], errors = [];
const doc = (p) => { const d = store.docs.get(p); return d ? plain(d.fields) : null; };

// The page served with its unlock swapped: any password "unlocks" a key made in the browser (window.__testKey, its public
// half window.__testPub), and the number comes from sessionStorage the way door.js hands it over.
function patch(html) {
  const at = 'async function unwrap(num,pw){';
  assert.ok(html.includes(at), 'the admin page\'s unwrap() moved: update this test');
  return html.replace(at, 'async function unwrap(num,pw){var k=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);' +
    'PRIVS=k.privateKey;window.__testKey=k;window.__testPub=await crypto.subtle.exportKey("jwk",k.publicKey);' +
    'return (await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},false,["deriveKey"])).privateKey}\n  async function unwrapReal(num,pw){');
}
async function open(viewport) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600, isMobile: viewport.width < 600 });
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  await ctx.route(/\/e63334287a3deaa3\/d06440218d1813a3\/(index\.html)?$/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: patch(await res.text()) }); });
  await ctx.route('https://ascoding11.com/api/**', async r => {
    const req = r.request(), url = new URL(req.url());
    const cors = { 'Access-Control-Allow-Origin': BASE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (url.pathname !== '/api/prices') return r.fulfill({ status: 404, headers: cors, body: '{}' });
    const request = new Request(url.toString(), { method: req.method(), headers: Object.assign({}, await req.allHeaders(), { origin: BASE }), body: req.method() === 'POST' ? req.postData() : undefined });
    if (req.method() === 'POST') posts.push(JSON.parse(req.postData()));
    const res = await (req.method() === 'GET' ? prices.onRequestGet : prices.onRequestPost)({ request, env });
    r.fulfill({ status: res.status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: await res.text() });
  });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('bra:n', '1234'); localStorage.setItem('bra:tab', 'prices'); } catch (e) {} });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('dialog', d => d.accept());
  await page.goto(ADMIN);
  await page.waitForFunction(() => !!window.__admin);
  await page.evaluate((t) => { window.__testToken = t; window.__admin.stub({}); }, await keys.token(OWNERS[0]));
  await page.fill('#pw', 'test');
  await page.click('#go');
  await page.waitForFunction(() => window.__pricing && window.__pricing.ready, null, { timeout: 30000 });
  _useAdminKey(await page.evaluate(() => window.__testPub));
  return { browser, page };
}
const P = (page, expr, arg) => page.evaluate(expr, arg);
const ready = (page) => page.waitForFunction(() => window.__pricing.ready);
// Every price the page works out with a change (O, or null), against the server's own arithmetic for the same change.
async function sameAsServer(page, O, label) {
  const got = await P(page, (o) => window.__pricing.prices(o), O);
  let n = 0;
  for (const id of Object.keys(CATALOG.ITEMS)) { if (CATALOG.ITEMS[id][3]) continue; assert.equal(got.items[id], itemCost(O, id), label + ': ' + id); n++; }
  for (const g of Object.keys(CATALOG.PRODUCTS)) for (const id of Object.keys(CATALOG.PRODUCTS[g])) assert.equal(usdToMangos(got.products['pr:' + g + ':' + id]), productCost(O, g, id), label + ': ' + g + ':' + id);
  for (const g of Object.keys(CATALOG.TYCOON.PASSES)) {
    for (const id of Object.keys(CATALOG.TYCOON.PASSES[g])) assert.equal(usdToMangos(got.ty['ty:' + g + ':' + id]), tycoonItem(g, id, O).price, label + ': ' + g + ':' + id);
    for (const id of Object.keys(CATALOG.TYCOON.PRODUCTS)) assert.equal(usdToMangos(got.ty['ty:' + id]), tycoonItem(g, id, O).price, label + ': ' + id);
  }
  for (const id of Object.keys(got.drops)) assert.equal(got.drops[id], svPack(id === 'draw' ? 'draw-1' : id, O).price, label + ': drop ' + id);
  return n;
}
async function sign(page, o) {
  const r = JSON.stringify(o);
  const sig = await P(page, async (r) => { const s = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, window.__testKey.privateKey, new TextEncoder().encode(r))); let b = ''; for (const x of s) b += String.fromCharCode(x); return btoa(b); }, r);
  return { r, sig };
}
const overflow = (page) => P(page, () => document.documentElement.scrollWidth - window.innerWidth);
const shot = (page, name) => page.locator('#p-prices').screenshot({ path: path.join(OUT, name + '.png') });

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { console.log('FAIL ' + name + '\n' + (e && e.stack || e).split('\n').slice(0, 8).join('\n')); process.exitCode = 1; }
}

const ITEM = 'moon-walker', ROW = 'boostball:decal', TY = 'ty:heartwood:x2', PR = 'pr:fairwild:xp1000';
assert.ok(CATALOG.ITEMS[ITEM] && CATALOG.PRODUCTS.fairwild && CATALOG.PRODUCTS.fairwild.xp1000 && CATALOG.TYCOON.PASSES.heartwood.x2, 'this test\'s items moved');

const D = await open({ width: 1366, height: 900 });
const page = D.page;

await test('loads every price from the shop\'s own code, touching nothing but its own names', async () => {
  const c = await P(page, () => window.__pricing.counts);
  assert.equal(c.items, Object.keys(CATALOG.ITEMS).length);
  assert.equal(c.products, Object.values(CATALOG.PRODUCTS).reduce((t, g) => t + Object.keys(g).length, 0));
  assert.equal(c.ty, Object.values(CATALOG.TYCOON.PASSES).reduce((t, g) => t + Object.keys(g).length, 0) + Object.keys(CATALOG.TYCOON.PRODUCTS).length);
  assert.equal(c.rows, CATALOG.PRICING.ROWS.length);
  assert.equal(c.drops, Object.keys(CATALOG.DROPS).length);
  // The sandbox looked up nothing of the real page but these (each file checks for the others before they exist).
  const miss = await P(page, () => window.__pricing.miss);
  assert.deepEqual(miss.filter(k => ['BACKROOM_CATALOG', 'BackRoomCaptains', 'BackRoomCosmetics', 'BackRoomLang', 'BackRoomWallet', 'Store', 'TycoonShop'].indexOf(k) < 0), [], miss.join(', '));
  // Nothing was written to this browser's storage by the shop's code (the admin page keeps only its own keys).
  const ls = await P(page, () => Object.keys(localStorage));
  assert.deepEqual(ls.filter(k => !/^bra:/.test(k)), [], ls.join(', '));
  assert.equal(await page.textContent('#pzCount'), 'No unsaved changes');
  assert.ok(await page.isDisabled('#pzSave'));
});

await test('with no changes, and with a change, every price shown is what the server charges', async () => {
  const n = await sameAsServer(page, null, 'code');
  // every item anybody can pay for (the floor is there so an emptied catalogue can't pass: 5,991 of 6,046 in December 2026,
  // after the tycoons and Grand Burglary cut their lists to what the games draw)
  assert.equal(n, (await P(page, () => window.__pricing.counts.items)) - Object.values(CATALOG.ITEMS).filter(i => i[3]).length); assert.ok(n > 5900, 'checked ' + n);
  const O = normalize({ k: 'prices', v: 1, t: 1765000000000, scale: 1.25, bench: { robux: [400, 3.99], vbucks: [1000, 7.99], golfgems: [100, 0.99] },
    rows: { 'locker:skin': [200, 400, 650, 900, 1500], [ROW]: [150, 250, 400, 900, 2500], 'fairwild:ball': [40, 90, 180, 360, 700] },
    usd: { ['item:' + ITEM]: 2.99, [PR]: 5.99, [TY]: 1.49, 'ty:cash5': 0.29 } }, true);
  await sameAsServer(page, O, 'change');
});

await test('editing: rows, currencies, the scale, an item, a product and a tycoon price; bad boxes hold Save back', async () => {
  await page.selectOption('#pzGame', 'boostball');
  const cells = page.locator(`[data-row="${ROW}"] input`);
  assert.equal(await cells.count(), 5);
  await cells.nth(0).fill('150');
  assert.deepEqual((await P(page, () => window.__pricing.draft)).rows, { [ROW]: [150, 200, 400, 800, 2000] });
  assert.equal(await page.textContent('#pzCount'), '1 unsaved change');
  assert.ok(!(await page.isDisabled('#pzSave')));
  // Going down from common to legendary can't be saved: marked, and Save waits.
  await cells.nth(1).fill('50');
  assert.deepEqual(await P(page, () => window.__pricing.bad), ['rows:' + ROW]);
  assert.equal(await cells.nth(1).getAttribute('aria-invalid'), 'true');
  assert.ok(await page.isDisabled('#pzSave'));
  assert.match(await page.textContent('.pz-fx'), /Fix the box/);
  await cells.nth(1).fill('200');
  assert.deepEqual(await P(page, () => window.__pricing.bad), []);
  // The row's items follow it: a common decal now costs what 150 credits come to.
  const dec = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][6] === CATALOG.PRICING.ROWS.findIndex(r => r[0] + ':' + r[1] === ROW) && CATALOG.ITEMS[id][0] === 'common');
  const it = await P(page, (id) => window.__pricing.item(id), dec);
  assert.equal(it.draft, 0.99); assert.equal(it.code, 0.59);   // 150 credits at 500 for $4.99 is $1.50, $0.90 at the 0.6 scale: the store price $0.99
  // A currency: Robux at 400 for $3.99.
  const rb = page.locator('[data-bench="robux"] input');
  await rb.nth(1).fill('3.99');
  assert.deepEqual((await P(page, () => window.__pricing.draft)).bench, { robux: [400, 3.99] });
  await rb.nth(0).fill('0');
  assert.ok((await P(page, () => window.__pricing.bad)).includes('bench:robux'));
  await rb.nth(0).fill('400');
  // The scale.
  await page.fill('#pzScale', '7');
  assert.ok((await P(page, () => window.__pricing.bad)).includes('scale'));
  await page.fill('#pzScale', '1.2');
  assert.equal((await P(page, () => window.__pricing.draft)).scale, 1.2);
  // One item's own price, found by name in the locker.
  await page.selectOption('#pzGame', 'locker');
  await page.fill('#pzFind', 'moon walker');
  await page.waitForSelector(`tr[data-key="item:${ITEM}"]`);
  await page.selectOption(`tr[data-key="item:${ITEM}"] select`, '7.99');
  assert.equal((await P(page, () => window.__pricing.draft)).usd['item:' + ITEM], 7.99);
  assert.equal((await P(page, (id) => window.__pricing.item(id), ITEM)).draft, 7.99);
  // A product (Golf Tour's 1,000 XP) and a tycoon pass.
  await page.selectOption(`tr[data-key="${PR}"] select`, '6.99');
  const ty = page.locator(`tr[data-key="${TY}"] input`);
  await ty.fill('500');
  assert.ok((await P(page, () => window.__pricing.bad)).includes('ty:' + TY));
  await ty.fill('2.49');
  assert.deepEqual(await P(page, () => window.__pricing.bad), []);
  const d = await P(page, () => window.__pricing.draft);
  assert.deepEqual(d.usd, { ['item:' + ITEM]: 7.99, [PR]: 6.99, [TY]: 2.49 });
  assert.equal(await page.textContent('#pzCount'), '6 unsaved changes');
  // The scale moves the XP packs priced by their amount too (8,000 XP from $29.99 to the top price, $49.99).
  assert.match(await page.textContent('.pz-fx'), /^Saving changes the price of [\d,]+ items, \d+ drops, 3 products, 1 tycoon price\.$/);
  await shot(page, 'desktop-editing');
});

let saved1;
await test('Save signs the changes, the server checks and keeps them, and the tab shows them in force', async () => {
  const before = posts.length;
  await page.click('#pzSave');
  await page.waitForFunction(() => window.__pricing.t > 0 && window.__pricing.ready);
  assert.equal(posts.length, before + 1);
  const body = posts[posts.length - 1], O = JSON.parse(body.r);
  assert.equal(body.base, 0);
  assert.deepEqual(normalize(O, true), O);
  assert.deepEqual(doc('prices/live'), { r: body.r, sig: body.sig, t: O.t });
  assert.ok(Math.abs(O.t - Date.now()) < 60000);
  assert.deepEqual(await P(page, () => window.__pricing.live), O);
  assert.deepEqual(await P(page, () => window.__pricing.unsaved), []);
  assert.equal(await page.textContent('#pzCount'), 'No unsaved changes');
  assert.match(await page.textContent('#p-prices .status'), /^Saved\./);
  assert.equal(await page.locator('li[data-t]').count(), 1);
  assert.match(await page.textContent(`li[data-t="${O.t}"]`), /In force/);
  resetPricesCache();
  await sameAsServer(page, O, 'saved');
  saved1 = O;
});

await test('another save made meanwhile is never quietly undone: the tab is told to reload first', async () => {
  resetLimits();
  const other = { k: 'prices', v: 1, t: Date.now(), scale: 0.9 };
  const r = await prices.onRequestPost({ request: new Request('https://ascoding11.com/api/prices', { method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json', Authorization: 'Bearer ' + await keys.token(OWNERS[0]) }, body: JSON.stringify(Object.assign(await sign(page, other), { base: saved1.t })) }), env });
  assert.equal(r.status, 200, await r.text());
  await page.fill('#pzScale', '1.3');
  await page.click('#pzSave');
  await page.waitForFunction(() => /Couldn’t save/.test(document.querySelector('#p-prices .status').textContent));
  assert.match(await page.textContent('#p-prices .status'), /saved after you opened this tab/);
  assert.equal(doc('prices/live').t, other.t);
  assert.deepEqual(await P(page, () => window.__pricing.unsaved), ['scale']);
  // Reload (the unsaved change is given up, after asking): the other save is in force, and both are in the history.
  await page.click('#pzReload');
  await page.waitForFunction((t) => window.__pricing.t === t && window.__pricing.ready, other.t);
  assert.deepEqual(await P(page, () => window.__pricing.live), other);
  assert.equal(await page.inputValue('#pzScale'), '0.9');
  assert.equal(await page.locator('li[data-t]').count(), 2);
});

await test('History: Load puts an earlier save in the editor, and Save brings it back', async () => {
  await page.click(`li[data-t="${saved1.t}"] button`);
  const d = await P(page, () => window.__pricing.draft);
  assert.equal(d.scale, 1.2); assert.deepEqual(d.usd['item:' + ITEM], 7.99);
  assert.ok((await P(page, () => window.__pricing.unsaved)).length > 0);
  await page.click('#pzSave');
  await page.waitForFunction(() => window.__pricing.unsaved.length === 0 && window.__pricing.ready);
  const live = await P(page, () => window.__pricing.live);
  assert.deepEqual(Object.assign({}, live, { t: 0 }), Object.assign({}, saved1, { t: 0 }));
  assert.ok(live.t > saved1.t);
  assert.equal(await page.locator('li[data-t]').count(), 3);
});

await test('Discard drops unsaved changes; Back to the code\'s prices clears every change once saved', async () => {
  await page.fill('#pzScale', '2');
  assert.deepEqual(await P(page, () => window.__pricing.unsaved), ['scale']);
  await page.click('#pzDiscard');
  assert.deepEqual(await P(page, () => window.__pricing.unsaved), []);
  assert.equal(await page.inputValue('#pzScale'), '1.2');
  await page.click('#pzClear');
  const d = await P(page, () => window.__pricing.draft);
  assert.deepEqual(d, { scale: null, bench: {}, rows: {}, usd: {} });
  await page.click('#pzSave');
  await page.waitForFunction(() => window.__pricing.unsaved.length === 0 && window.__pricing.ready);
  const live = await P(page, () => window.__pricing.live);
  assert.deepEqual(Object.keys(live).sort(), ['k', 't', 'v']);
  resetPricesCache();
  await sameAsServer(page, live, 'cleared');
  const it = await P(page, (id) => window.__pricing.item(id), ITEM);
  assert.equal(it.live, it.code);
});

await test('a save the server refuses says why and keeps the changes', async () => {
  // A tampered signature (as if the page had been locked and the key were wrong): refused, nothing saved.
  const t0 = doc('prices/live').t;
  await page.evaluate(() => { const f = window.fetch; window.fetch = (u, o) => { if (o && o.method === 'POST') { const b = JSON.parse(o.body); b.sig = btoa('x'.repeat(64)); o = Object.assign({}, o, { body: JSON.stringify(b) }); } return f(u, o); }; });
  await page.fill('#pzScale', '1.1');
  await page.click('#pzSave');
  await page.waitForFunction(() => /Couldn’t save/.test(document.querySelector('#p-prices .status').textContent));
  assert.match(await page.textContent('#p-prices .status'), /signed with the admin key/);
  assert.equal(doc('prices/live').t, t0);
  assert.deepEqual(await P(page, () => window.__pricing.unsaved), ['scale']);
  await page.click('#pzDiscard');
});

await test('a save from a Google account that isn\'t a captain\'s is refused, says so, and keeps the changes', async () => {
  resetLimits(); await D.browser.close();
  const X = await open({ width: 1280, height: 800 }), t0 = doc('prices/live').t;
  try {
    await X.page.evaluate((t) => { window.__testToken = t; }, await keys.token('somebodyElseAAAAAAAAAAAAAAA1'));
    await X.page.fill('#pzScale', '1.1'); await X.page.click('#pzSave');
    await X.page.waitForFunction(() => /Couldn’t save/.test(document.querySelector('#p-prices .status').textContent));
    assert.match(await X.page.textContent('#p-prices .status'), /captain/);
    assert.equal(doc('prices/live').t, t0); assert.deepEqual(await P(X.page, () => window.__pricing.unsaved), ['scale']);
  } finally { await X.browser.close(); }
});

await test('on a phone: everything fits the width, rows wrap to two columns, and editing works by touch', async () => {
  const M = await open({ width: 390, height: 844 });
  try {
    const pg = M.page;
    assert.ok(await overflow(pg) <= 0, 'the page is wider than the phone');
    await pg.selectOption('#pzGame', 'boostball');
    const cols = await P(pg, (k) => getComputedStyle(document.querySelector(`[data-row="${k}"] .pz-cells`)).gridTemplateColumns.split(' ').length, ROW);
    assert.equal(cols, 2);
    const cell = pg.locator(`[data-row="${ROW}"] input`).nth(4);
    await cell.tap(); await cell.fill('2200');
    assert.deepEqual((await P(pg, () => window.__pricing.draft)).rows[ROW], [100, 200, 400, 800, 2200]);
    assert.ok(await overflow(pg) <= 0, 'editing made the page wider than the phone');
    // The bar stays in view while scrolling through the rows.
    await pg.locator(`[data-row="${ROW}"]`).scrollIntoViewIfNeeded();
    await pg.evaluate(() => window.scrollBy(0, 400));
    const top = await P(pg, () => document.querySelector('.pz-bar').getBoundingClientRect().top);
    assert.ok(top >= -1 && top < 5, 'the save bar scrolled away (' + top + ')');
    await shot(pg, 'phone-rows');
    await pg.click('#pzDiscard');
  } finally { await M.browser.close(); }
});

const ours = errors.filter(e => !/firebase|Firebase/.test(e));
await test('no script errors', async () => { assert.deepEqual(ours, []); });
console.log(passed + ' passed' + (process.exitCode ? ', some FAILED' : '') + '. Screenshots: ' + OUT);
