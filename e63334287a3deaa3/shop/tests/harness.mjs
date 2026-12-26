// What the shop's browser tests share (shop.test.mjs, gameshop.test.mjs): a real browser (Playwright) whose requests to
// https://ascoding11.com/api are answered by the real Pages Functions running here in node over the fake Firestore and
// Stripe of fakes.mjs. Nothing real is reached.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import os from 'node:os'; import path from 'node:path';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig } from './fakes.mjs';
import { CATALOG, encFields } from '../../../functions/_wallet.js';
import { OWNERS } from '../../../functions/_captains.js';
import * as checkout from '../../../functions/api/checkout.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';
import * as wallet from '../../../functions/api/wallet/index.js';
import * as buy from '../../../functions/api/wallet/buy.js';
import * as chest from '../../../functions/api/wallet/chest.js';
import * as reroll from '../../../functions/api/wallet/reroll.js';
import * as tycoon from '../../../functions/api/wallet/tycoon.js';
import * as gift from '../../../functions/api/wallet/gift.js';
import * as owned from '../../../functions/api/owned.js';
import * as pricesApi from '../../../functions/api/prices.js';
import * as seen from '../../../functions/api/wallet/seen.js';
import { _useAdminKey, resetPricesCache, usdToMangos, DROPS } from '../../../functions/_prices.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = 'http://localhost:8962', SHOP = BASE + '/e63334287a3deaa3/shop/', HUB = BASE + '/e63334287a3deaa3/';
const OUT = process.env.SHOTS || path.join(os.tmpdir(), 'shop-shots');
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
async function livePrice(change, t) {
  const r = JSON.stringify(Object.assign({ k: 'prices', v: 1, t }, change));
  const sig = Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, ADMIN.privateKey, new TextEncoder().encode(r))).toString('base64');
  fs.docs.set('prices/live', { fields: encFields({ r, sig, t }), v: 1 });
  resetPricesCache();
}
globalThis.fetch = (u, o) => fakeFetch(keys, fs, st)(u, o);
const ROUTES = { 'checkout': checkout, 'wallet': wallet, 'wallet/buy': buy, 'wallet/chest': chest, 'wallet/gift': gift, 'wallet/reroll': reroll, 'wallet/tycoon': tycoon, 'wallet/seen': seen, 'owned': owned, 'prices': pricesApi };
const apiCalls = [];
const ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1', BOB = 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', CAP = OWNERS[0];
const seed = (uid, w) => fs.docs.set('wallets/' + uid, { fields: encFields(Object.assign({ balance: 0, owned: {}, recent: [], notices: [], reqs: {}, created: 1, updated: 1 }, w)), v: 1 });
const bal = (uid) => Number(fs.docs.get('wallets/' + uid).fields.balance.integerValue);
const errors = [];

async function open(viewport, o) {
  // Open to everyone means real payments (a made-up live key); the captains' preview is the Stripe sandbox, as on the site.
  env.STRIPE_SECRET_KEY = o.paymentsOn ? FAKE_SK.replace('_test_', '_live_') : FAKE_SK;
  // o.memory: the full browser, which keeps a page in memory for its Back button as a player's does (the test default never does).
  const browser = await chromium.launch(Object.assign({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }, o.memory && { channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] }));
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600, isMobile: viewport.width < 600 });
  // Nothing real: no database, no Google, no analytics, no fonts.
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  // feedback.js is never loaded for real: its send() is stubbed, so no test note can reach the live feedback collection.
  await ctx.route('**/e63334287a3deaa3/feedback.js', r => r.fulfill({ contentType: 'text/javascript', body:
    'window.__sent = window.__sent || []; window.BackRoomFeedback = { send: function (t) { window.__sent.push(t); return window.__feedbackFails ? Promise.reject(Object.assign(new Error("x"), { code: window.__feedbackFails })) : Promise.resolve(); } };' }));
  if (o.lang) await ctx.addInitScript(l => { try { localStorage.setItem('lang:v1', l); } catch (e) {} }, o.lang);
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '/* the test stand-in for account.js is in the init script */' }));
  await ctx.route('https://checkout.stripe.com/**', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Stripe Checkout (test stand-in)</title><h1>Stripe Checkout (test stand-in)</h1>' }));
  // Payments on: the one switch (wallet.js) and its copy in gameshop.js, as server-data.js would write it.
  if (o.paymentsOn) {
    await ctx.route('**/e63334287a3deaa3/wallet.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('enabled: false,', 'enabled: true,') }); });
    await ctx.route('**/e63334287a3deaa3/gameshop.js', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('var OPEN = false,', 'var OPEN = true,') }); });
  }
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

export { CATALOG, OWNERS, DROPS, webhook, stripeSig, usdToMangos, execFileSync, BASE, SHOP, HUB, OUT, FAKE_WH, env, fs, st, world, livePrice, apiCalls, ALICE, BOB, CAP, seed, bal, errors, open, openShop, shot, noOverlap, twoTap, keys };
export const owns = (uid) => Object.keys((fs.docs.get('wallets/' + uid).fields.owned.mapValue.fields) || {});
// Run a list of [name, fn] tests one after another; ONLY=text runs the ones whose name has it. Fails on any page error.
export async function run(tests) {
  if (process.env.ONLY) tests = tests.filter(t => t[0].includes(process.env.ONLY));
  let passed = 0;
  for (const [name, fn] of tests) {
    try { await Promise.race([fn(), new Promise((_, no) => setTimeout(() => no(new Error('test took over 120 s')), 120000))]); passed++; console.log('ok   ' + name); }
    catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 5).join('\n     ')); process.exitCode = 1; }
  }
  const errs = errors.filter(e => !/firebase|gstatic|Failed to fetch|NetworkError|net::/i.test(e));
  if (errs.length) { console.log('page errors:\n  ' + errs.join('\n  ')); process.exitCode = 1; }
  console.log(passed + '/' + tests.length + ' passed' + (errs.length ? ', with page errors' : ''));
  process.exit(process.exitCode || 0);
}
