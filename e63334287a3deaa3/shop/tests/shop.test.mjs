// The shop page in a real browser (Playwright), with the server wallet. The page's requests to https://ascoding11.com/api
// are answered by the real Pages Functions (functions/api/*) running here in node over the fake Firestore and Stripe of
// tests/fakes.mjs: no real Stripe, Firestore, Realtime Database or Google is reached (firebaseio, gstatic, account.js,
// analytics and fonts are blocked; account.js is replaced by a stand-in Google sign-in).
//   python3 -m http.server 8962   (from the repo root, in another terminal)
//   node e63334287a3deaa3/shop/tests/shop.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig } from './fakes.mjs';
import { CATALOG, encFields } from '../../../functions/_wallet.js';
import { OWNERS } from '../../../functions/_captains.js';
import * as checkout from '../../../functions/api/checkout.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';
import * as wallet from '../../../functions/api/wallet/index.js';
import * as buy from '../../../functions/api/wallet/buy.js';
import * as chest from '../../../functions/api/wallet/chest.js';
import * as gift from '../../../functions/api/wallet/gift.js';
import * as seen from '../../../functions/api/wallet/seen.js';
import { _useAdminKey, resetPricesCache, usdToMangos } from '../../../functions/_prices.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = 'http://localhost:8962', SHOP = BASE + '/e63334287a3deaa3/shop/', HUB = BASE + '/e63334287a3deaa3/';
const OUT = process.env.SHOTS || '/tmp/claude-0/-home-user-ASCoding11-github-io/b2f6a318-3df9-5dc9-95b8-6c60ee130ed1/scratchpad/overnight/wallet-server/shots';
execFileSync('mkdir', ['-p', OUT]);
const keys = await makeKeys();
const FAKE_SK = 'sk_' + 'test_' + 'not-a-real-key', FAKE_WH = 'wh' + 'sec_' + 'not-a-real-secret';
let env = { STRIPE_SECRET_KEY: FAKE_SK, STRIPE_WEBHOOK_SECRET: FAKE_WH, FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, ALLOWED_ORIGINS: BASE };
const PRICES = {}; Object.entries(CATALOG.EMERALDS).forEach(([k, e]) => { PRICES[k] = { id: 'price_' + k, unit_amount: e.cents, currency: 'usd', type: 'one_time' }; });
let fs, st;
function world() { fs = fakeFirestore(); st = fakeStripe(JSON.parse(JSON.stringify(PRICES))); resetPricesCache(); }
world();
// Live prices (functions/_prices.js), signed the way the admin page's Pricing tab signs them, with a key made for this run
// (the real admin key's private half is never in the repo). Stored as prices/live, as if this Cloudflare instance's 15 s
// cache of it had just run out.
const ADMIN = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
_useAdminKey(await crypto.subtle.exportKey('jwk', ADMIN.publicKey));
async function livePrice(usd, t) {
  const r = JSON.stringify({ k: 'prices', v: 1, t, usd });
  const sig = Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, ADMIN.privateKey, new TextEncoder().encode(r))).toString('base64');
  fs.docs.set('prices/live', { fields: encFields({ r, sig, t }), v: 1 });
  resetPricesCache();
}
globalThis.fetch = (u, o) => fakeFetch(keys, fs, st)(u, o);
const ROUTES = { 'checkout': checkout, 'wallet': wallet, 'wallet/buy': buy, 'wallet/chest': chest, 'wallet/gift': gift, 'wallet/seen': seen };
const apiCalls = [];
const ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1', BOB = 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', CAP = OWNERS[0];
const seed = (uid, w) => fs.docs.set('wallets/' + uid, { fields: encFields(Object.assign({ balance: 0, owned: {}, recent: [], notices: [], reqs: {}, created: 1, updated: 1 }, w)), v: 1 });
const bal = (uid) => Number(fs.docs.get('wallets/' + uid).fields.balance.integerValue);
const errors = [];

async function open(viewport, o) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600, isMobile: viewport.width < 600 });
  // Nothing real: no database, no Google, no analytics, no fonts.
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  // feedback.js is never loaded for real: its send() is stubbed, so no test note can reach the live feedback collection.
  await ctx.route('**/e63334287a3deaa3/feedback.js', r => r.fulfill({ contentType: 'text/javascript', body:
    'window.__sent = window.__sent || []; window.BackRoomFeedback = { send: function (t) { window.__sent.push(t); return window.__feedbackFails ? Promise.reject(Object.assign(new Error("x"), { code: window.__feedbackFails })) : Promise.resolve(); } };' }));
  if (o.lang) await ctx.addInitScript(l => { try { localStorage.setItem('lang:v1', l); } catch (e) {} }, o.lang);
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '/* the test stand-in for account.js is in the init script */' }));
  await ctx.route('https://checkout.stripe.com/**', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Stripe Checkout (test stand-in)</title><h1>Stripe Checkout (test stand-in)</h1>' }));
  if (o.paymentsOn) await ctx.route('**/e63334287a3deaa3/wallet.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('enabled: false,', 'enabled: true,') }); });
  // The API: the real Pages Functions over the fake Firestore and Stripe.
  await ctx.route('https://ascoding11.com/api/**', async r => {
    const req = r.request(), url = new URL(req.url()), p = url.pathname.replace(/^\/api\//, '');
    const cors = { 'Access-Control-Allow-Origin': BASE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const mod = ROUTES[p]; if (!mod) return r.fulfill({ status: 404, headers: cors, body: '{}' });
    apiCalls.push(req.method() + ' ' + p);
    const h = Object.assign({}, await req.allHeaders(), { origin: BASE });
    const request = new Request(url.toString(), { method: req.method(), headers: h, body: req.method() === 'POST' ? req.postData() : undefined });
    const res = await (req.method() === 'GET' ? mod.onRequestGet : mod.onRequestPost)({ request, env });
    r.fulfill({ status: res.status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: await res.text() });
  });
  const token = o.uid ? await keys.token(o.uid) : '';
  await ctx.addInitScript(([uid, token]) => {
    const u = uid ? { uid, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: () => Promise.resolve(token) } : null;
    window.SiteAccount = { boot: () => Promise.resolve(u), user: () => u, signIn: () => Promise.resolve(u), onChange: () => {} };
  }, [o.uid || '', token]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  return { browser, page };
}
const shot = (page, name) => page.screenshot({ path: OUT + '/' + name + '.png' });
async function openShop(page, o) {
  await page.goto(SHOP + (o.query || ''));
  if (o.captainAs) await page.evaluate(id => window.__captains.as(id), o.captainAs);
  await page.waitForSelector('.topbar', { timeout: 8000 });
  await page.waitForFunction(() => window.BackRoomWallet.state().ready, null, { timeout: 8000 });
  await page.evaluate(() => window.__shop && window.__shop.draw());
}
async function noOverlap(page) {
  return page.evaluate(() => {
    const vw = innerWidth, bad = [];
    if (document.documentElement.scrollWidth > vw + 1) bad.push('page scrolls sideways ' + document.documentElement.scrollWidth);
    const tb = document.querySelector('.topbar').getBoundingClientRect();
    document.querySelectorAll('.topbar > *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > vw + 1 || r.width && r.bottom > tb.bottom + 1) bad.push('topbar child out ' + (e.id || e.className)); });
    const kids = [...document.querySelectorAll('.topbar > *')].filter(e => e.getBoundingClientRect().width > 2);
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) { const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect(); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('overlap ' + (kids[i].className || kids[i].id) + ' / ' + (kids[j].className || kids[j].id)); }
    return bad;
  });
}
async function twoTap(page, sel) { await page.click(sel); await page.click(sel); }

let passed = 0; const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const SIZES = [['laptop', { width: 1366, height: 768 }], ['phone', { width: 390, height: 844 }]];
const RARE = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][0] === 'rare' && CATALOG.ITEMS[id][1] === 's');

for (const [sz, vp] of SIZES) {
  test(sz + ': captains’ preview (PAYMENTS off): opens for a captain only, server wallet, Test mode tag, chest, gift, emeralds to Checkout', async () => {
    world(); CATALOG.PUBLIC = false; seed(BOB, {});
    // a non-captain: still "not open yet", and no API call is made
    let { browser, page } = await open(vp, { uid: ALICE });
    apiCalls.length = 0;
    await page.goto(SHOP); await page.evaluate(id => window.__captains.as(id), ALICE); await page.waitForTimeout(400);
    assert.equal(await page.isVisible('#closed'), true); assert.equal(await page.$('.topbar'), null); assert.equal(apiCalls.length, 0);
    await browser.close();
    ({ browser, page } = await open(vp, { uid: CAP }));
    await openShop(page, { captainAs: CAP });
    assert.equal(await page.isVisible('#closed'), false);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('cosmetics:preview')), '1');
    assert.match(await page.textContent('#modebar'), /Captains’ preview/);
    assert.equal(await page.isVisible('#testTag'), true, 'Test mode tag shown for a test key');
    assert.match(await page.textContent('#wEm'), /∞/);
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-preview');
    // a chest: free for a captain, rolled by the server
    await twoTap(page, '#drawbtns button[data-pack="draw-1"]');
    await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.equal(fs.docs.get('wallets/' + CAP).fields.balance.integerValue, '0');
    await shot(page, sz + '-preview-chest');
    await page.click('#reveal .done');
    // a gift to Bob (who has a wallet), free for a captain
    await page.evaluate(() => { window.BackRoomWallet.giftPeople = () => Promise.resolve([{ uid: 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', n: 'Bob', from: 'online' }]); });
    await page.evaluate(id => window.__shop.giftDialog(id), 'item:' + RARE);
    await page.click('#giftdlg button[data-to]'); await page.fill('#gnote', 'From the captain');
    await page.click('#gyes');
    await page.waitForSelector('#giftdlg', { state: 'detached', timeout: 8000 });
    assert.ok(fs.docs.get('wallets/' + BOB).fields.owned.mapValue.fields[RARE], 'Bob owns the gift');
    // emeralds: Buy goes to Stripe Checkout (the test stand-in page)
    await page.click('button[data-emerald="emeralds-7"]');
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 8000 });
    assert.equal(st.sessions[st.sessions.length - 1].params['metadata[sku]'], 'emeralds_7');
    // a captain who signs out: back to "not open yet"
    // (?preview=0 first: a tab that still has the preview flag reloads itself once captains.js's own check says "no captain")
    await page.goto(SHOP + '?preview=0'); await page.evaluate(id => window.__captains.as(id), CAP); await page.waitForSelector('.topbar');
    await Promise.all([page.waitForNavigation(), page.evaluate(() => window.__captains.as(null))]);
    await page.waitForTimeout(300);
    assert.equal(await page.isVisible('#closed'), true);
    await browser.close();
  });

  test(sz + ': PAYMENTS on: balance, buy an item, open a chest, send a gift, buy emeralds and come back to the new balance', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 2000 }); seed(BOB, {});
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    assert.equal(await page.textContent('#wEm').then(t => t.trim()), '117');   // 2000 mangos = 117 emeralds 11 mangos
    assert.match(await page.textContent('#wMa'), /11\/17/);
    assert.equal(await page.isVisible('#modebar'), true); assert.equal(await page.isVisible('#testTag'), true);
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-open');
    // buy one item from the Locker
    await page.click('.tabs button[data-tab="locker"]');
    await twoTap(page, `button.ibuy[data-pack="item:${RARE}"]`);
    const left = 2000 - CATALOG.ITEMS[RARE][4];   // each item's own price (set in dollars by the price book in cosmetics.js)
    await page.waitForFunction(n => window.BackRoomWallet.balance() === n, left, { timeout: 8000 });
    assert.equal(bal(ALICE), left);
    assert.equal(await page.$eval(`.item[data-item="${RARE}"]`, e => e.classList.contains('locked')), false, 'now owned in the locker');
    await shot(page, sz + '-locker');
    // a chest
    await page.click('.tabs button[data-tab="packs"]');
    await twoTap(page, '#drawbtns button[data-pack="draw-1"]');
    await page.waitForSelector('#reveal .card', { timeout: 8000 });
    const after = bal(ALICE); assert.ok(after === left - 119 || after === left - 119 + 48);
    await page.click('#reveal .done');
    // a gift
    await page.evaluate(() => { window.BackRoomWallet.giftPeople = () => Promise.resolve([{ uid: 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', n: 'Bob', from: 'online' }]); });
    await page.evaluate(() => window.__shop.giftDialog('item:pom-beanie'));
    await page.click('#giftdlg button[data-to]'); await page.click('#gyes');
    await page.waitForSelector('#giftdlg', { state: 'detached', timeout: 8000 });
    const HAT = CATALOG.ITEMS['pom-beanie'][4];   // a common hat: the locker's hat row, not a skin's price
    assert.equal(bal(ALICE), after - HAT);
    // emeralds: Checkout, then Stripe's webhook, then back to the shop
    await page.click('button[data-emerald="emeralds-39"]');
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 8000 });
    const s = st.sessions[st.sessions.length - 1];
    assert.equal(s.params['metadata[uid]'], ALICE);
    const raw = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', livemode: false, created: Math.floor(Date.now() / 1000), data: { object: {
      id: s.id, mode: 'payment', payment_status: 'paid', amount_total: 499, currency: 'usd', client_reference_id: ALICE, metadata: { uid: ALICE, sku: 'emeralds_39', kind: 'emeralds' } } } });
    const wr = await webhook.onRequestPost({ request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripeSig(raw, FAKE_WH) }, body: raw }), env });
    assert.equal(wr.status, 200);
    await page.goto(s.params.success_url.replace('{CHECKOUT_SESSION_ID}', s.id));
    await page.waitForFunction(n => window.BackRoomWallet.balance() === n, after - HAT + 39 * 17, { timeout: 8000 });
    await page.waitForFunction(() => /Added 39 emeralds/.test(document.getElementById('toast').textContent), null, { timeout: 8000 });
    assert.equal(new URL(page.url()).search, '', 'the return address is tidied');
    await shot(page, sz + '-back-from-stripe');
    // the history tab shows the server's ledger
    await page.click('.tabs button[data-tab="history"]');
    assert.match(await page.textContent('#t-history'), /Bought Emerald Pouch/);
    await browser.close();
  });

  test(sz + ': PAYMENTS on, signed out: "Buying needs a Google sign-in", nothing is bought', async () => {
    world(); CATALOG.PUBLIC = true;
    const { browser, page } = await open(vp, { uid: '', paymentsOn: true });
    await openShop(page, {});
    assert.equal(await page.isVisible('#signinNote'), true);
    assert.match(await page.textContent('#signinNote'), /Buying needs a Google sign-in/);
    assert.match(await page.textContent('#drawbtns'), /Sign in to buy/);
    await page.click('#drawbtns button[data-pack="draw-1"]');
    await page.waitForFunction(() => /Google sign-in/.test(document.getElementById('toast').textContent));
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-signed-out');
    assert.equal(fs.writes, 0);
    await browser.close();
  });

  test(sz + ': live prices: the shop shows the price set on the admin page, and a price raised while the page is open is refused, not charged, until the page shows it', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 5000 });
    const M1 = usdToMangos(9.99), M2 = usdToMangos(14.99);   // 1207 and 1802 mangos: 71 and 106 emeralds
    assert.notEqual(M1, CATALOG.ITEMS[RARE][4]);
    await livePrice({ ['item:' + RARE]: 9.99 }, Date.now() - 2000);
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    await page.click('.tabs button[data-tab="locker"]');
    const sel = `button.ibuy[data-pack="item:${RARE}"]`, title = () => page.$eval(sel + ' .p', e => e.title);
    assert.equal(await title(), M1 / 17 + ' emeralds');
    // An owner raises it while the page is open: the buy at the price the page showed is refused, and nothing is charged.
    await livePrice({ ['item:' + RARE]: 14.99 }, Date.now() - 1000);
    await twoTap(page, sel);
    await page.waitForFunction(() => /price just changed/.test(document.getElementById('toast').textContent), null, { timeout: 8000 });
    assert.equal(bal(ALICE), 5000); assert.equal(await page.evaluate(() => window.BackRoomWallet.balance()), 5000);
    // The page now shows the new price (the refusal carries the prices in force) ...
    await page.waitForFunction(([s, t]) => { const p = document.querySelector(s + ' .p'); return !!p && p.title === t; }, [sel, M2 / 17 + ' emeralds'], { timeout: 8000 });
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-live-price');
    // ... and buying again, at that price, charges exactly it.
    await twoTap(page, sel);
    await page.waitForFunction(n => window.BackRoomWallet.balance() === n, 5000 - M2, { timeout: 8000 });
    assert.equal(bal(ALICE), 5000 - M2);
    assert.equal(await page.$eval(`.item[data-item="${RARE}"]`, e => e.classList.contains('locked')), false, 'now owned in the locker');
    await browser.close();
  });
}

test('everything off: the shop and the Back Room page are the same as before this change', async () => {
  // "Before": the last commit before the server wallet was added (coin-economy's "Emerald packs: the owner's numbers",
  // 19 November 2026), which is in main's history. That branch is gone, so the commit is named here; a shallow checkout
  // fetches just that commit.
  const base = 'e6cd3cd1ed0c82fb40f9956b7111f01b83bfe1a8';
  try { execFileSync('git', ['cat-file', '-e', base + '^{commit}'], { stdio: 'ignore' }); }
  catch (e) { execFileSync('git', ['fetch', '-q', '--depth=1', 'origin', base]); }
  const old = {};
  for (const f of ['e63334287a3deaa3/cosmetics.js', 'e63334287a3deaa3/wallet.js', 'e63334287a3deaa3/shop/index.html', 'e63334287a3deaa3/slipstream/garage.js'])
    old['/' + f] = execFileSync('git', ['show', base + ':' + f], { maxBuffer: 1 << 26 }).toString();
  const look = async (useOld, url, uid) => {
    const { browser, page } = await open({ width: 1366, height: 768 }, { uid });
    const reqs = [];
    page.on('request', r => reqs.push(r.url()));
    if (useOld) await page.route(u => old[new URL(u).pathname.replace(/\/$/, '/index.html')] !== undefined || old[new URL(u).pathname + 'index.html'] !== undefined, r => {
      const pth = new URL(r.request().url()).pathname, body = old[pth] || old[pth + 'index.html'];
      r.fulfill({ contentType: /\.html$|\/$/.test(pth) ? 'text/html' : 'text/javascript', body });
    });
    await page.goto(url); await page.waitForTimeout(2500);
    const out = await page.evaluate(() => ({ text: document.body.innerText.replace(/\d+/g, '#'), chip: !!document.getElementById('brc-chip'), topbar: !!document.querySelector('.topbar .wallet'), wallet: localStorage.getItem('wallet:v1'), cos: localStorage.getItem('cosmetics:v1'), preview: sessionStorage.getItem('cosmetics:preview') }));
    out.api = reqs.filter(u => /ascoding11\.com\/api|\/store\.js/.test(u));
    out.png = await page.screenshot();
    await browser.close();
    return out;
  };
  for (const [url, uid] of [[SHOP, ALICE], [SHOP, CAP], [HUB, ALICE]]) {
    const a = await look(true, url, uid), b = await look(false, url, uid);
    assert.equal(b.text, a.text, url); assert.equal(b.chip, false); assert.equal(b.topbar, a.topbar); assert.equal(b.wallet, null); assert.equal(b.cos, null); assert.equal(b.preview, null);
    assert.deepEqual(b.api, []);
    if (url === SHOP) assert.ok(a.png.equals(b.png), 'shop screenshot is pixel-identical: ' + url + ' ' + uid);
  }
});

// ---------- All sales are final, and Payment help ----------
for (const [sz, vp] of SIZES.concat([['phone-sideways', { width: 844, height: 390 }]])) {
  test(sz + ': "All sales are final" under every emerald Buy button; Payment help validates, sends one "Payment help:" note a day', async () => {
    world(); CATALOG.PUBLIC = true;
    seed(ALICE, { balance: 2000, recent: [{ t: Date.now() - 60000, d: 663, b: 2000, w: 'Bought Emerald Pouch (39 emeralds)', r: 'cs_test_helpme' }] });
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    const finals = await page.$$eval('.pack button[data-emerald]', bs => bs.map(b => (b.nextElementSibling && b.nextElementSibling.className === 'final' && b.nextElementSibling.textContent) || ''));
    assert.equal(finals.length, 6); finals.forEach(f => assert.equal(f, 'All sales are final. No refunds.'));
    await page.locator('[data-payhelp]').scrollIntoViewIfNeeded();
    assert.equal(await page.isVisible('[data-payhelp]'), true);
    assert.deepEqual(await noOverlap(page), []);
    await page.click('[data-payhelp]');
    await page.waitForSelector('#helpdlg form');
    const fits = await page.evaluate(() => { const r = document.querySelector('#helpdlg .box').getBoundingClientRect(), d = document.getElementById('helpdlg'); return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && (r.bottom <= innerHeight + 1 || d.scrollHeight > d.clientHeight) && document.documentElement.scrollWidth <= innerWidth + 1; });
    assert.ok(fits, 'the form fits the screen');
    await shot(page, sz + '-payhelp');
    const err = () => page.textContent('#herr');
    await page.click('#hyes'); assert.match(await err(), /real email/);
    await page.fill('#hmail', 'not an email'); await page.click('#hyes'); assert.match(await err(), /real email/);
    await page.fill('#hmail', 'parent@example.com'); await page.click('#hyes'); assert.match(await err(), /what happened/);
    assert.equal(await page.getAttribute('#hwhat', 'maxlength'), '500');
    await page.fill('#hwhat', 'I was charged $4.99 but no emeralds showed up.');
    assert.equal(await page.evaluate(() => (window.__sent || []).length), 0, 'nothing sent while the form was invalid');
    await page.click('#hyes');
    await page.waitForSelector('#hok:not([hidden])');
    assert.equal(await page.textContent('#hok'), "Sent. We'll email you, usually within a few days.");
    const sent = await page.evaluate(() => window.__sent);
    assert.equal(sent.length, 1);
    assert.ok(sent[0].startsWith('Payment help: I was charged $4.99 but no emeralds showed up.'));
    assert.match(sent[0], /\nEmail: parent@example\.com\n/); assert.ok(sent[0].includes('Account: ' + ALICE));
    assert.ok(sent[0].includes('[cs_test_helpme]') && sent[0].includes('+663'), 'the last ledger lines, with the Checkout session id');
    assert.ok(sent[0].length <= 1000);
    await page.click('#hno'); await page.waitForSelector('#helpdlg', { state: 'detached' });
    // a second request the same day is refused here, before feedback.js
    await page.click('[data-payhelp]');
    await page.fill('#hmail', 'parent@example.com'); await page.fill('#hwhat', 'Again'); await page.click('#hyes');
    await page.waitForFunction(() => /already sent a payment help request today/.test(document.getElementById('herr').textContent));
    assert.equal(await page.evaluate(() => window.__sent.length), 1);
    await page.click('#hno');
    // the "didn't arrive" state shows the line next to the link
    await page.evaluate(() => window.__shop.late('cs_test_late'));
    assert.match(await page.textContent('.payhelp'), /haven’t arrived yet/);
    // a refused send keeps the form and says why
    await page.evaluate(() => { localStorage.removeItem('payhelp:v1'); window.__feedbackFails = 'limit'; });
    await page.click('[data-payhelp]'); await page.fill('#hmail', 'parent@example.com'); await page.fill('#hwhat', 'Help'); await page.click('#hyes');
    await page.waitForFunction(() => /a lot of notes today/.test(document.getElementById('herr').textContent));
    assert.match(await page.evaluate(() => window.__sent[1]), /\nCheckout: cs_test_late/);
    await browser.close();
  });
}
test('Spanish: the new shop words follow the Back Room language', async () => {
  world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 10 });
  const { browser, page } = await open(SIZES[1][1], { uid: ALICE, paymentsOn: true, lang: 'es' });
  await openShop(page, {});
  await page.waitForFunction(() => document.querySelector('.pack .final') && document.querySelector('.pack .final').textContent === 'Todas las ventas son finales. No hay reembolsos.');
  assert.equal((await page.textContent('[data-payhelp]')).trim(), 'Ayuda con un pago');
  await page.click('[data-payhelp]');
  await page.fill('#hmail', 'x'); await page.click('#hyes');
  await page.waitForFunction(() => document.getElementById('herr').textContent === 'Escribe un email válido para que podamos responderte.');
  await page.fill('#hmail', 'parent@example.com'); await page.fill('#hwhat', 'No llegaron'); await page.click('#hyes');
  await page.waitForFunction(() => document.getElementById('hok').textContent === 'Enviado. Te escribiremos por email, normalmente en unos días.');
  assert.ok((await page.evaluate(() => window.__sent[0])).startsWith('Payment help: No llegaron'), 'the note itself stays "Payment help:" for the admin filter');
  await shot(page, 'phone-payhelp-es');
  await browser.close();
});

for (const [name, fn] of tests) {
  try { await Promise.race([fn(), new Promise((_, no) => setTimeout(() => no(new Error('test took over 120 s')), 120000))]); passed++; console.log('ok   ' + name); }
  catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 5).join('\n     ')); process.exitCode = 1; }
}
const errs = errors.filter(e => !/firebase|gstatic|Failed to fetch|NetworkError|net::/i.test(e));
if (errs.length) { console.log('page errors:\n  ' + errs.join('\n  ')); process.exitCode = 1; }
console.log(passed + '/' + tests.length + ' passed' + (errs.length ? ', with page errors' : ''));
