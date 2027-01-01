// The shop's server side (functions/), run in node with fetch faked (tests/fakes.mjs): no real Stripe, Firestore or
// Google is ever called. Run from the repo root:   node e63334287a3deaa3/shop/tests/server.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig, plain } from './fakes.mjs';
import { CATALOG, LIMITS, REROLL_DAYS, roll, cryptoNext, encFields, nameClean } from '../../../functions/_wallet.js';
import { googleUser, resetKeyCache, resetLimits } from '../../../functions/_lib.js';
import vm from 'node:vm';
import { OWNERS } from '../../../functions/_captains.js';
import * as checkout from '../../../functions/api/checkout.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';
import * as owned from '../../../functions/api/owned.js';
import * as wallet from '../../../functions/api/wallet/index.js';
import * as buy from '../../../functions/api/wallet/buy.js';
import * as chest from '../../../functions/api/wallet/chest.js';
import * as reroll from '../../../functions/api/wallet/reroll.js';
import * as gift from '../../../functions/api/wallet/gift.js';
import * as seen from '../../../functions/api/wallet/seen.js';
import * as tycoon from '../../../functions/api/wallet/tycoon.js';
import * as prices from '../../../functions/api/prices.js';
import { normalize, DROPS, dropCost, dropRefund, itemCost, productCost, usdToMangos as svUsdToMangos, _useAdminKey, resetPricesCache } from '../../../functions/_prices.js';
import { pack as svPack, tycoonItem } from '../../../functions/_wallet.js';
import { createRequire } from 'node:module';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const keys = await makeKeys();
// Real payments by default (a made-up live key); TEST_ENV is the Stripe sandbox, where only captains can pay.
const FAKE_SK = 'sk_' + 'live_' + 'not-a-real-key', FAKE_WH = 'wh' + 'sec_' + 'not-a-real-secret';
const env = { STRIPE_SECRET_KEY: FAKE_SK, STRIPE_WEBHOOK_SECRET: FAKE_WH, FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount };
const TEST_ENV = Object.assign({}, env, { STRIPE_SECRET_KEY: 'sk_' + 'test_' + 'not-a-real-key' });
const PRICES = {};
Object.entries(CATALOG.EMERALDS).forEach(([k, e]) => { PRICES[k] = { id: 'price_' + k, unit_amount: e.cents, currency: 'usd', type: 'one_time', lookup_key: k }; });
PRICES.boostball_flame = { id: 'price_bf', unit_amount: 299, currency: 'usd', type: 'one_time' };
let W;   // this test's world: { fs, st }
function world() { resetLimits(); resetPricesCache(); W = { fs: fakeFirestore(), st: fakeStripe(JSON.parse(JSON.stringify(PRICES))) }; return W; }
// The admin key, for the live price tests: a key made fresh for this run (the real one's private half is never in the repo).
const ADMIN = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
_useAdminKey(await crypto.subtle.exportKey('jwk', ADMIN.publicKey));
// A price change signed the way the admin page signs it (ECDSA P-256, SHA-256, base64).
async function signed(o, key) {
  const r = typeof o === 'string' ? o : JSON.stringify(o);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, (key || ADMIN).privateKey, new TextEncoder().encode(r));
  return { r, sig: Buffer.from(sig).toString('base64') };
}
// A seeded random number source, so a failure can be run again.
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const realFetch = globalThis.fetch;
globalThis.fetch = (u, o) => fakeFetch(keys, W.fs, W.st)(u, o);

const ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1', BOB = 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', CAP = OWNERS[0];
async function call(mod, method, p, opts) {
  opts = opts || {};
  const h = { Origin: 'https://ascoding11.github.io' };
  if (opts.as) h.Authorization = 'Bearer ' + await keys.token(opts.as, opts.provider);
  if (opts.body !== undefined) h['Content-Type'] = 'application/json';
  const request = new Request('https://ascoding11.com/api/' + p, { method, headers: h, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  const fn = method === 'GET' ? mod.onRequestGet : mod.onRequestPost;
  const r = await fn({ request, env: opts.env || env });
  return { status: r.status, data: await r.json() };
}
function seed(uid, w) { W.fs.docs.set('wallets/' + uid, { fields: encFields(Object.assign({ balance: 0, owned: {}, recent: [], notices: [], reqs: {}, created: 1, updated: 1 }, w)), v: 1 }); }
const doc = (p) => { const d = W.fs.docs.get(p); return d ? plain(d.fields) : null; };
const bal = (uid) => doc('wallets/' + uid).balance;
const ledger = (uid) => [...W.fs.docs.entries()].filter(([k, d]) => k.startsWith('ledger/') && plain(d.fields).uid === uid).map(([, d]) => plain(d.fields));
// A signed webhook delivery. extra: more event fields (livemode, account, created); sig: a Stripe-Signature to send instead.
async function event(s, type, secret, extra, sig, e) {
  const raw = JSON.stringify(Object.assign({ id: 'evt_' + Math.random().toString(36).slice(2), type: type || 'checkout.session.completed', livemode: !e, created: Math.floor(Date.now() / 1000), data: { object: s } }, extra || {}));
  const request = new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': sig ? await sig(raw) : await stripeSig(raw, secret || FAKE_WH) }, body: raw });
  const r = await webhook.onRequestPost({ request, env: e || env });
  return { status: r.status, data: await r.json() };
}
const session = (o) => Object.assign({ id: 'cs_test_a1', mode: 'payment', payment_status: 'paid', amount_total: 99, currency: 'usd', client_reference_id: ALICE,
  metadata: { uid: ALICE, sku: 'emeralds_7', kind: 'emeralds' }, customer_details: { email: 'a@example.invalid' } }, o || {});

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const CHEST = CATALOG.CHEST_PRICE, REFUND = Math.round(CHEST * 0.4);   // whole mangos: one skin chest, and what a duplicate from it pays back
const ITEM_RARE = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][0] === 'rare' && CATALOG.ITEMS[id][1] === 's');
const ITEM_RARE2 = Object.keys(CATALOG.ITEMS).filter(id => CATALOG.ITEMS[id][0] === 'rare' && CATALOG.ITEMS[id][1] === 's')[1];
const ITEM_COMMON = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][0] === 'common' && CATALOG.ITEMS[id][1] === 'a');
// The drops the tests buy: Boostball's (DROP), its decals and the skin chest, at the catalogue's prices.
const DROP = 'drop:boostball', DECALS = 'drop:boostball:decal';
const price = (id) => CATALOG.DROPS[id][1], back = (id) => dropRefund(price(id)), D = price(DROP), DB = back(DROP);
const SOON = Object.keys(CATALOG.ITEMS).filter(id => CATALOG.ITEMS[id][5]);   // priced in the back end, not on sale yet
const SKINS = Object.keys(CATALOG.ITEMS).filter(id => CATALOG.ITEMS[id][1] === 's');

// ---------- Emeralds: checkout and webhook ----------
test('webhook credits 7 emeralds once for a repeated and a concurrent event', async () => {
  world(); CATALOG.PUBLIC = false;
  const a = await event(session());
  assert.equal(a.status, 200); assert.equal(a.data.credited, 7 * 17);
  const b = await event(session());
  assert.equal(b.status, 200); assert.equal(b.data.already, true);
  const [c, d] = await Promise.all([event(session({ id: 'cs_test_a2' })), event(session({ id: 'cs_test_a2' }))]);
  assert.equal([c, d].filter(x => x.data.credited).length, 1, 'exactly one of two concurrent deliveries credits');
  assert.equal(bal(ALICE), 2 * 7 * 17);
  assert.equal(ledger(ALICE).filter(l => l.kind === 'emeralds').length, 2);
  assert.equal(doc('orders/cs_test_a1').status, 'credited'); assert.equal(doc('orders/cs_test_a1').mangos, 119);
});
test('every pack credits its own count from the server table, ignoring a forged count in metadata', async () => {
  world();
  let n = 0, total = 0;
  for (const [sku, e] of Object.entries(CATALOG.EMERALDS)) {
    const r = await event(session({ id: 'cs_test_p' + (++n), amount_total: e.cents, metadata: { uid: ALICE, sku, kind: 'emeralds', emeralds: '999999' } }));
    assert.equal(r.data.credited, e.emeralds * 17, sku); total += e.emeralds * 17;
  }
  assert.deepEqual(Object.values(CATALOG.EMERALDS).map(e => [e.emeralds, e.cents]), [[7, 99], [39, 499], [80, 999], [180, 1999], [1000, 4999], [4000, 9999]]);
  assert.equal(bal(ALICE), total);
});
test('webhook refuses a bad signature and writes nothing', async () => {
  world();
  const r = await event(session(), null, 'wh' + 'sec_' + 'wrong');
  assert.equal(r.status, 400); assert.equal(W.fs.writes, 0);
});
test('webhook refuses a mismatched amount or currency: nothing credited, order marked', async () => {
  world();
  const r = await event(session({ amount_total: 1 }));
  assert.equal(r.status, 200); assert.equal(r.data.refused, 'amount');
  assert.equal(doc('wallets/' + ALICE), null); assert.equal(doc('orders/cs_test_a1').status, 'mismatch');
  const r2 = await event(session({ id: 'cs_test_eur', currency: 'eur' }));
  assert.equal(r2.data.refused, 'amount'); assert.equal(doc('wallets/' + ALICE), null);
  const r3 = await event(session({ payment_status: 'unpaid', id: 'cs_test_unpaid' }));
  assert.equal(r3.status, 200); assert.equal(doc('orders/cs_test_unpaid'), null);
});
test('Adaptive Pricing: a player paying in their own currency is credited in either shape Stripe sends; a refund takes back its share', async () => {
  world(); CATALOG.PUBLIC = true;
  const E = CATALOG.EMERALDS.emeralds_39, M = 39 * 17, md = { uid: ALICE, sku: 'emeralds_39', kind: 'emeralds' };
  // A session made since March 2025: our dollars at the top, the player's Canadian dollars in presentment_details.
  const s1 = session({ id: 'cs_test_ap1', payment_intent: 'pi_ap1', amount_total: E.cents, currency: 'usd', metadata: md,
    presentment_details: { presentment_amount: 685, presentment_currency: 'cad' } });
  W.st.paid.push(s1);
  assert.equal((await event(s1)).data.credited, M);
  // An older Stripe API version: the player's currency at the top, ours in currency_conversion.
  const s2 = session({ id: 'cs_test_ap2', payment_intent: 'pi_ap2', amount_total: 685, currency: 'cad', metadata: md,
    currency_conversion: { amount_subtotal: E.cents, amount_total: E.cents, fx_rate: '1.3727', source_currency: 'usd' } });
  W.st.paid.push(s2);
  assert.equal((await event(s2)).data.credited, M);
  assert.equal(bal(ALICE), 2 * M);
  // Only exactly the pack's price in dollars counts.
  const bad = [{ amount_total: 100, source_currency: 'usd' }, { amount_total: E.cents, source_currency: 'eur' }, 'usd', null];
  for (let i = 0; i < bad.length; i++) {
    const r = await event(session({ id: 'cs_test_apx' + i, amount_total: 685, currency: 'cad', metadata: md, currency_conversion: bad[i] }));
    assert.equal(r.data.refused, 'amount', JSON.stringify(bad[i]));
  }
  assert.equal(bal(ALICE), 2 * M);
  // Refunds are worked out from the charge's own amounts, whichever currency it is in: half back takes half the mangos
  // (rounded up), all of it takes them all.
  await event(charge('pi_ap2', 343, 685), 'charge.refunded');
  assert.equal(bal(ALICE), 2 * M - Math.ceil(M * 343 / 685));
  await event(charge('pi_ap2', 685, 685), 'charge.refunded');
  assert.equal(bal(ALICE), M); assert.equal(doc('orders/cs_test_ap2').status, 'refunded');
  await event(charge('pi_ap1', 250, 499), 'charge.refunded');
  assert.equal(bal(ALICE), M - Math.ceil(M * 250 / 499)); assert.equal(doc('orders/cs_test_ap1').status, 'partly-refunded');
  CATALOG.PUBLIC = false;
});
test('emerald checkout: consumable, captains only while closed, price checked, session id in the return address', async () => {
  world(); CATALOG.PUBLIC = false;
  const back = 'https://ascoding11.github.io/e63334287a3deaa3/shop/';
  const shut = await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'emeralds_7', back } });
  assert.equal(shut.status, 403);
  const a = await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'emeralds_7', back } });
  assert.equal(a.status, 200); assert.match(a.data.url, /^https:\/\/checkout\.stripe\.com\//);
  const b = await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'emeralds_7', back } });
  assert.equal(b.status, 200, 'a second pack is not "already owned"');
  const p = W.st.sessions[0].params;
  assert.equal(p['metadata[sku]'], 'emeralds_7'); assert.equal(p['metadata[uid]'], CAP); assert.equal(p['metadata[kind]'], 'emeralds');
  assert.equal(p['custom_text[submit][message]'], checkout.FINAL_TEXT, 'all sales are final, shown on Stripe before paying');
  assert.match(checkout.FINAL_TEXT, /^All sales are final\. No refunds\./); assert.ok(checkout.FINAL_TEXT.length <= 1200);
  assert.ok(!('locale' in p), 'no language sent: Stripe follows the browser');
  assert.equal(p['consent_collection[terms_of_service]'], undefined, 'no consent_collection (needs dashboard setup)');
  assert.ok(p.success_url.endsWith('&session={CHECKOUT_SESSION_ID}')); assert.ok(p.success_url.includes('purchase=success'));
  W.st.prices.emeralds_80.unit_amount = 899;
  const c = await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'emeralds_80', back } });
  assert.equal(c.status, 409); assert.equal(W.st.sessions.length, 2);
  W.st.prices.emeralds_80.unit_amount = 999; W.st.prices.emeralds_80.currency = 'gbp';
  assert.equal((await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'emeralds_80', back } })).status, 409);
  CATALOG.PUBLIC = true;
  assert.equal((await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'emeralds_39', back } })).status, 200);
  // The site in Spanish: Stripe's page is too. Any other language given is ignored.
  await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'emeralds_39', back, lang: 'es' } });
  const es = W.st.sessions.at(-1).params; assert.equal(es.locale, 'es-419'); assert.equal(es['custom_text[submit][message]'], checkout.FINAL_TEXT_ES);
  assert.match(checkout.FINAL_TEXT_ES, /^Todas las ventas son definitivas\. No hay reembolsos\./);
  await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'emeralds_39', back, lang: 'xx' } });
  const xx = W.st.sessions.at(-1).params; assert.ok(!('locale' in xx)); assert.equal(xx['custom_text[submit][message]'], checkout.FINAL_TEXT);
  assert.equal((await call(checkout, 'POST', 'checkout', { body: { sku: 'emeralds_39', back } })).status, 401);
  assert.equal((await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'emeralds_39', back: 'https://evil.example/' } })).status, 400);
  CATALOG.PUBLIC = false;
});

// ---------- The item shop ----------
test('item shop: checkout, webhook grant, owned, already-owned refusal', async () => {
  world(); CATALOG.PUBLIC = true;
  const back = 'https://ascoding11.com/boostball/';
  const a = await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'boostball_flame', back } });
  assert.equal(a.status, 200);
  const p = W.st.sessions[0].params;
  assert.equal(p['metadata[sku]'], 'boostball_flame'); assert.equal(p['metadata[kind]'], undefined);
  assert.equal(p['custom_text[submit][message]'], checkout.FINAL_TEXT);
  assert.equal(p.success_url, 'https://ascoding11.com/boostball/?purchase=success&sku=boostball_flame');
  assert.equal((await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'nope_missing', back } })).status, 404);
  const r = await event(session({ id: 'cs_test_item', amount_total: 299, metadata: { uid: ALICE, sku: 'boostball_flame' } }));
  assert.equal(r.status, 200);
  assert.ok(doc('entitlements/' + ALICE).items.boostball_flame > 0); assert.equal(doc('orders/cs_test_item').sku, 'boostball_flame');
  const o = await call(owned, 'GET', 'owned', { as: ALICE });
  assert.deepEqual(Object.keys(o.data.items), ['boostball_flame']);
  const again = await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'boostball_flame', back } });
  assert.equal(again.status, 409); assert.equal(again.data.owned, true);
  assert.equal(doc('wallets/' + ALICE), null, 'an item purchase never touches the wallet');
  CATALOG.PUBLIC = false;
});

// ---------- The wallet endpoints ----------
test('sign-in: none, anonymous, and a non-captain while closed are refused', async () => {
  world(); CATALOG.PUBLIC = false;
  assert.equal((await call(wallet, 'GET', 'wallet')).status, 401);
  assert.equal((await call(wallet, 'GET', 'wallet', { as: ALICE, provider: 'anonymous' })).status, 401);
  const c = await call(wallet, 'GET', 'wallet', { as: ALICE });
  assert.equal(c.status, 403); assert.equal(c.data.reason, 'closed');
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } })).status, 403);
  const g = await call(wallet, 'GET', 'wallet', { as: CAP });
  assert.equal(g.status, 200); assert.equal(g.data.captain, true); assert.equal(g.data.test, false);
  assert.ok(!JSON.stringify(g.data).includes(FAKE_SK.slice(8)), 'the key is never sent');
  const sandbox = await call(wallet, 'GET', 'wallet', { as: CAP, env: TEST_ENV });
  assert.equal(sandbox.data.test, true);
});
test('buy: a drop costs its price, gives one item from its own pool and keeps the roll; one item on its own is never sold', async () => {
  world(); CATALOG.PUBLIC = true;
  const B = 2 * D + 10;
  seed(ALICE, { balance: B });
  const a = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, req: 'req00000001' } });
  assert.equal(a.status, 200); assert.equal(a.data.spent, D); assert.equal(a.data.refund, 0); assert.equal(a.data.balance, B - D); assert.equal(bal(ALICE), B - D);
  const [x] = a.data.got.draws;
  assert.equal(a.data.got.draws.length, 1); assert.equal(x.dup, false); assert.ok(DROPS[DROP].items.includes(x.item)); assert.equal(CATALOG.ITEMS[x.item][0], x.rarity);
  assert.ok(doc('wallets/' + ALICE).owned[x.item]); assert.ok(a.data.state.owned.includes(x.item));
  assert.deepEqual(a.data.state.rolls.map(r => [r[0], r[2], r[3], r[4], r[5], r[6]]), [[x.roll, DROP, x.item, 0, 0, 1]]);
  const dup = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, req: 'req00000001' } });
  assert.equal(dup.status, 409); assert.equal(dup.data.reason, 'duplicate'); assert.equal(bal(ALICE), B - D);
  // Picking an item is refused, whoever asks: a skin, an accessory, a game item, one not on sale yet, a free one, a junk one.
  const free = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][3]), g = DROPS[DECALS].items[0];
  for (const as of [ALICE, CAP]) for (const id of [ITEM_RARE, ITEM_COMMON, g, SOON[0], free, 'nope']) {
    const r = await call(buy, 'POST', 'wallet/buy', { as, body: { what: 'item:' + id } });
    assert.equal(r.status, 409, id); assert.equal(r.data.reason, 'chance');
  }
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: 'emeralds-7' } })).data.reason, 'money');
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: 'skins-animals' } })).data.reason, 'unknown', 'the old packs of chosen items are gone');
  const five = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP + '*5' } });
  assert.equal(five.status, 402); assert.equal(five.data.need, 5 * D - (B - D)); assert.equal(bal(ALICE), B - D);
  assert.deepEqual(ledger(ALICE).map(l => l.d), [-D]);
  CATALOG.PUBLIC = false;
});
test('drops: every game with things on sale has one, holding exactly what it sells; five cost five; duplicates pay back 40% of the drop', async () => {
  world(); CATALOG.PUBLIC = true;
  const sale = Object.keys(CATALOG.ITEMS).filter(id => !CATALOG.ITEMS[id][3] && !CATALOG.ITEMS[id][5]);
  const whole = Object.keys(DROPS).filter(id => id.split(':').length < 3), seenIn = {};
  whole.forEach(id => DROPS[id].items.forEach(x => { seenIn[x] = (seenIn[x] || 0) + 1; }));
  assert.deepEqual(Object.keys(seenIn).sort(), sale.slice().sort(), 'every item on sale can be won'); assert.ok(Object.values(seenIn).every(n => n === 1));
  for (const id of Object.keys(DROPS)) { const [, g, k] = id.split(':'); if (k) assert.ok(DROPS[id].items.every(x => CATALOG.ITEMS[x][7] === g + ':' + k && DROPS['drop:' + g].items.includes(x)), id); }
  const all = {}; DROPS[DECALS].items.forEach(id => { all[id] = 1; });
  seed(ALICE, { balance: 5 * price(DECALS), owned: all });
  const r = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DECALS + '*5' } });
  assert.equal(r.status, 200); assert.equal(r.data.spent, 5 * price(DECALS)); assert.equal(r.data.refund, 5 * back(DECALS)); assert.equal(bal(ALICE), 5 * back(DECALS));
  assert.ok(r.data.got.draws.every(x => x.dup && all[x.item])); assert.ok(r.data.state.rolls.every(x => x[4] === 1 && x[5] === back(DECALS)));
  CATALOG.PUBLIC = false;
});
test('back-end items (shop/catalog/): priced and listed, but never sold, gifted, packed, rolled or given away', async () => {
  world(); CATALOG.PUBLIC = true;
  assert.ok(SOON.length > 1000, 'the back-end catalogue files are in the server catalogue');
  for (const id of SOON) {
    const it = CATALOG.ITEMS[id];
    assert.equal(it[1], 'g', id + ' is a game item'); assert.equal(it[7], undefined, id + ' is in no drop'); assert.equal(it[3], '', id + ' is not a free item');
    assert.ok(Number.isInteger(it[4]) && it[4] > 0, id + ' has a whole price');
  }
  for (const d of Object.values(DROPS)) for (const id of d.items) assert.ok(!CATALOG.ITEMS[id][5], d.id + ' holds ' + id);
  const S = SOON[0], S2 = SOON[SOON.length - 1];
  seed(ALICE, { balance: 100000 }); seed(BOB, {});
  for (const what of ['item:' + S, 'item:' + S2]) {
    const b = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what, req: 'soonreq0001' } });
    assert.equal(b.status, 409); assert.equal(b.data.reason, 'chance');
    const g = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what, to: BOB } });
    assert.equal(g.status, 409); assert.equal(g.data.reason, 'chance');
  }
  assert.equal(bal(ALICE), 100000); assert.equal(bal(BOB), 0);
  assert.ok(!doc('wallets/' + ALICE).owned[S] && !doc('wallets/' + BOB).owned[S]);
  assert.equal(ledger(ALICE).length + ledger(BOB).length, 0);
  // the same req id was refused before it was used, so it still works for a real drop
  const ok = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, req: 'soonreq0001' } });
  assert.equal(ok.status, 200); assert.equal(bal(ALICE), 100000 - D);
  // captains try everything free, but not these: they aren't anybody's yet
  const c = await call(buy, 'POST', 'wallet/buy', { as: CAP, body: { what: 'item:' + S } });
  assert.equal(c.status, 409); assert.equal(c.data.reason, 'chance');
  // the public owned list's free items never include one
  const r = await ownedOf(ALICE);
  assert.ok(r.data.give.length > 0 && r.data.give.every(id => !CATALOG.ITEMS[id][5]));
  CATALOG.PUBLIC = false;
});
test('two concurrent buys cannot overspend', async () => {
  world(); CATALOG.PUBLIC = true;
  const B = D + 10;   // enough for one drop, not two
  seed(ALICE, { balance: B });
  W.fs.gate = 2;   // both buys have read the balance before either commits
  const rs = await Promise.all([DROP, DECALS].map(what => call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what } })));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 402]);
  assert.equal(bal(ALICE), B - price(rs[0].status === 200 ? DROP : DECALS)); assert.ok(W.fs.aborts >= 1, 'the race really happened (a transaction was retried)');
  // ten chests bought at once with money for five
  seed(BOB, { balance: 5 * CHEST });
  const many = await Promise.all(Array.from({ length: 10 }, () => call(chest, 'POST', 'wallet/chest', { as: BOB, body: { n: 1 } })));
  const ok = many.filter(r => r.status === 200);
  const refunds = ok.reduce((t, r) => t + r.data.refund, 0);
  assert.ok(ok.length >= 5, 'at least the five paid for');
  assert.equal(bal(BOB), 5 * CHEST - ok.length * CHEST + refunds);
  assert.ok(bal(BOB) >= 0);
});
test('chest: exact debit, server roll, duplicate refund; bad counts refused', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 10000 });
  const r = await call(chest, 'POST', 'wallet/chest', { as: ALICE, body: { n: 5 } });
  assert.equal(r.status, 200); assert.equal(r.data.spent, 5 * CHEST); assert.equal(r.data.got.draws.length, 5);
  const dups = r.data.got.draws.filter(d => d.dup).length;
  assert.equal(r.data.refund, dups * REFUND); assert.equal(bal(ALICE), 10000 - 5 * CHEST + dups * REFUND);
  r.data.got.draws.forEach(d => { assert.ok(SKINS.includes(d.item)); assert.equal(CATALOG.ITEMS[d.item][0], d.rarity); assert.ok(doc('wallets/' + ALICE).owned[d.item]); });
  const all = {}; SKINS.forEach(id => { all[id] = 1; });
  seed(BOB, { balance: 10 * CHEST, owned: all });
  const b = await call(chest, 'POST', 'wallet/chest', { as: BOB, body: { n: 10 } });
  assert.equal(b.data.spent, 10 * CHEST); assert.equal(b.data.refund, 10 * REFUND); assert.equal(bal(BOB), 10 * REFUND);
  assert.equal((await call(chest, 'POST', 'wallet/chest', { as: BOB, body: { n: 3 } })).status, 400);
  assert.equal((await call(chest, 'POST', 'wallet/chest', { as: BOB, body: { n: 10 } })).status, 402);
});
test('captain: never charged, never refunded, gifts drops free; nobody can gift a captain', async () => {
  world(); CATALOG.PUBLIC = false;
  seed(CAP, { balance: 7 });
  const c = await call(chest, 'POST', 'wallet/chest', { as: CAP, body: { n: 10 } });
  assert.equal(c.status, 200); assert.equal(c.data.spent, 0); assert.equal(c.data.refund, 0); assert.equal(bal(CAP), 7);
  seed(BOB, { balance: 0 });
  const g = await call(gift, 'POST', 'wallet/gift', { as: CAP, body: { what: DROP, to: BOB, toName: 'Bob', fromName: 'Cap' } });
  assert.equal(g.status, 200); assert.equal(g.data.spent, 0); assert.equal(bal(CAP), 7); assert.equal(Object.keys(doc('wallets/' + BOB).owned).length, 1);
  CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 5000 });
  const toCap = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: CAP } });
  assert.equal(toCap.status, 409); assert.equal(toCap.data.reason, 'captain'); assert.equal(bal(ALICE), 5000);
});
// ---------- The monthly reroll ----------
const MONTH = (t) => { const d = new Date(t); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };
const rollOf = (o) => Object.assign({ i: 'rollaaaaaaaa1', t: Date.now() - 1000, p: DECALS, n: DROPS[DECALS].items[0], d: 0, f: 0, x: 0 }, o || {});
const redo = (as, id, more) => call(reroll, 'POST', 'wallet/reroll', { as, body: Object.assign({ id }, more || {}) });
test('reroll: the item goes back, a different one from the same drop comes, free; one a month and never the same drop twice', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 5000 });
  const b = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DECALS } }), old = b.data.got.draws[0];
  assert.equal(b.data.state.reroll.left, 1); const B = bal(ALICE);
  const r = await redo(ALICE, old.roll, { req: 'rerollreq001' });
  assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.from, old.item); const x = r.data.got.draws[0];
  assert.notEqual(x.item, old.item); assert.ok(DROPS[DECALS].items.includes(x.item)); assert.equal(bal(ALICE), B, 'a reroll costs nothing');
  const w = doc('wallets/' + ALICE);
  assert.deepEqual(Object.keys(w.owned), [x.item], 'the old one went back'); assert.equal(w.rr, MONTH(Date.now()));
  assert.deepEqual(r.data.state.rolls.map(q => [q[0], q[3], q[6]]), [[x.roll, x.item, 0]], 'the new roll is final');
  assert.equal(r.data.state.reroll.left, 0); const nx = new Date(r.data.state.reroll.next); assert.ok(nx > Date.now() && nx.getUTCDate() === 1 && nx.getUTCHours() === 0 && nx - Date.now() <= 31 * 864e5);
  assert.equal((await redo(ALICE, old.roll, { req: 'rerollreq001' })).data.reason, 'duplicate', 'a request sent twice is done once');
  assert.equal((await redo(ALICE, x.roll)).data.reason, 'gone', 'what a reroll gave can\'t be rerolled');
  const b2 = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } });
  const no = await redo(ALICE, b2.data.got.draws[0].roll);
  assert.equal(no.status, 409); assert.equal(no.data.reason, 'used'); assert.ok(doc('wallets/' + ALICE).owned[b2.data.got.draws[0].item]);
  assert.ok(ledger(ALICE).some(l => l.kind === 'reroll' && l.d === 0 && /^Reroll: /.test(l.w)));
  CATALOG.PUBLIC = false;
});
test('reroll: unused months never add up, and the next month brings exactly one', async () => {
  world(); CATALOG.PUBLIC = true;
  const items = DROPS[DECALS].items, rolls = [0, 1, 2].map(k => rollOf({ i: 'rollaaaaaaaa' + k, n: items[k] }));
  const own = {}; rolls.forEach(r => { own[r.n] = 1; });
  // The last reroll was a year ago (eleven months unused): one now, not twelve.
  seed(ALICE, { balance: 0, owned: own, rolls, rr: MONTH(Date.now()) - 100 });
  assert.equal((await call(wallet, 'GET', 'wallet', { as: ALICE })).data.reroll.left, 1);
  assert.equal((await redo(ALICE, rolls[0].i)).status, 200);
  assert.equal((await redo(ALICE, rolls[1].i)).data.reason, 'used');
  // Two sent at once: one is done.
  seed(BOB, { balance: 0, owned: own, rolls, rr: 0 }); W.fs.gate = 2;
  const two = await Promise.all([redo(BOB, rolls[0].i), redo(BOB, rolls[1].i)]);
  assert.deepEqual(two.map(r => r.status).sort(), [200, 409]);
  const got = two.find(r => r.status === 200).data.got.draws[0];   // (one of the other two he has may come: a duplicate)
  assert.equal(Object.keys(doc('wallets/' + BOB).owned).length, got.dup ? 2 : 3); assert.ok(doc('wallets/' + BOB).owned[got.item]);
  // At the first moment of the next month (UTC) there is one again.
  const real = Date.now, t = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1);
  try {
    Date.now = () => t; resetLimits(); resetPricesCache();
    const w = await call(wallet, 'GET', 'wallet', { as: ALICE }); assert.equal(w.status, 200, JSON.stringify(w.data)); assert.equal(w.data.reroll.left, 1);
    const live = w.data.rolls.filter(r => r[6]).map(r => r[0]);
    assert.ok(live.length >= 1); assert.equal((await redo(ALICE, live[0])).status, 200); assert.equal((await redo(ALICE, rolls[2].i)).data.reason, 'used');
  } finally { Date.now = real; }
  CATALOG.PUBLIC = false;
});
test('reroll: a duplicate gives its mangos back first; old, gifted, unknown and junk rolls are refused; a wallet below zero can\'t', async () => {
  world(); CATALOG.PUBLIC = true;
  const it = DROPS[DECALS].items[0], f = back(DECALS), dupe = rollOf({ d: 1, f });
  seed(ALICE, { balance: f - 1, owned: { [it]: 1 }, rolls: [dupe] });
  const poor = await redo(ALICE, dupe.i);
  assert.equal(poor.status, 402); assert.equal(poor.data.need, 1); assert.equal(bal(ALICE), f - 1); assert.equal(doc('wallets/' + ALICE).rr || 0, 0, 'a refused reroll is not used up');
  seed(ALICE, { balance: f + 3, owned: { [it]: 1 }, rolls: [dupe] });
  const r = await redo(ALICE, dupe.i);
  assert.equal(r.status, 200); assert.ok(doc('wallets/' + ALICE).owned[it], 'the first one, won earlier, stays'); assert.equal(Object.keys(doc('wallets/' + ALICE).owned).length, 2);
  assert.equal(bal(ALICE), 3);
  // Everything owned already: the new roll is a duplicate too, and pays back the same.
  const all = {}; DROPS[DECALS].items.forEach(id => { all[id] = 1; });
  seed(ALICE, { balance: f, owned: all, rolls: [dupe] });
  const d2 = await redo(ALICE, dupe.i); assert.equal(d2.status, 200); assert.equal(d2.data.got.draws[0].dup, true); assert.equal(d2.data.refund, f); assert.equal(bal(ALICE), f);
  const day = 864e5, late = rollOf({ t: Date.now() - REROLL_DAYS * day - 1000 });
  seed(ALICE, { balance: 0, owned: { [it]: 1 }, rolls: [late] });
  assert.equal((await redo(ALICE, late.i)).data.reason, 'gone');
  for (const id of ['', 'nope', 'rollzzzzzzzz9', { a: 1 }, 5, null]) { const x = await redo(ALICE, id); assert.ok(x.status === 400 || (x.status === 409 && x.data.reason === 'gone'), JSON.stringify(id)); }
  assert.ok(doc('wallets/' + ALICE).owned[it]);
  seed(BOB, {}); seed(ALICE, { balance: 5000 });
  const g = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB } });
  assert.equal(g.status, 200); const bw = await call(wallet, 'GET', 'wallet', { as: BOB });
  assert.deepEqual(bw.data.rolls, [], 'a gift can\'t be rerolled'); assert.equal(bw.data.notices[0].got.draws[0].roll, undefined);
  seed(ALICE, { balance: -5, owned: { [it]: 1 }, rolls: [rollOf()] });
  assert.equal((await redo(ALICE, rollOf().i)).data.reason, 'negative');
  // Only the player's own rolls: Bob can't reroll Alice's.
  seed(ALICE, { balance: 0, owned: { [it]: 1 }, rolls: [rollOf()] });
  assert.equal((await redo(BOB, rollOf().i)).data.reason, 'gone'); assert.ok(doc('wallets/' + ALICE).owned[it]);
  // Captains are only trying it out: never charged, and always one left.
  seed(CAP, { balance: 0, owned: { [it]: 1 }, rolls: [rollOf(), rollOf({ i: 'rollaaaaaaaa2' })] });
  assert.equal((await redo(CAP, rollOf().i)).status, 200); assert.equal((await redo(CAP, 'rollaaaaaaaa2')).status, 200); assert.equal(bal(CAP), 0);
  CATALOG.PUBLIC = false;
  assert.equal((await redo(ALICE, rollOf().i)).status, 403, 'shut while the shop is closed');
});
test('gift: sender pays, the drop is rolled for the recipient with a notice; refusals; seen clears notices', async () => {
  world(); CATALOG.PUBLIC = true;
  const G = D + CHEST + 100;   // a drop and a chest, not five chests
  seed(ALICE, { balance: G });
  const nobody = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB } });
  assert.equal(nobody.status, 404); assert.equal(nobody.data.reason, 'recipient'); assert.equal(bal(ALICE), G);
  await call(wallet, 'GET', 'wallet', { as: BOB });   // Bob opens the shop once: his wallet now exists
  assert.equal(bal(BOB), 0);
  const note = 'Happy birthday! '.repeat(4).trim().slice(0, 60);
  const g = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB, toName: 'Bob', fromName: 'Alice <b>', note, req: 'giftreq0001' } });
  assert.equal(g.status, 200); assert.equal(g.data.spent, D); assert.equal(bal(ALICE), G - D);
  const bw = doc('wallets/' + BOB), got = bw.notices[0].got.draws[0].item;
  assert.ok(DROPS[DROP].items.includes(got) && bw.owned[got]); assert.equal(bw.balance, 0);
  assert.equal(bw.notices.length, 1); assert.equal(bw.notices[0].from, 'Alice b'); assert.equal(bw.notices[0].note, note);
  assert.equal((await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'item:' + ITEM_RARE, to: BOB } })).data.reason, 'chance', 'nobody picks an item for someone else either');
  assert.equal((await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: ALICE } })).data.reason, 'self');
  assert.equal((await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'emeralds-80', to: BOB } })).data.reason, 'money');
  const poor = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'draw-5', to: BOB } });
  assert.equal(poor.status, 402); assert.equal(bal(ALICE), G - D); assert.equal(Object.keys(doc('wallets/' + BOB).owned).length, 1);
  // a chest as a gift: opened for Bob, his duplicates refunded to him
  const all = {}; SKINS.forEach(id => { all[id] = 1; }); seed(BOB, { balance: 0, owned: all });
  const ch = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'draw-1', to: BOB, fromName: 'Alice' } });
  assert.equal(ch.status, 200); assert.equal(ch.data.spent, CHEST); assert.equal(bal(ALICE), G - D - CHEST); assert.equal(bal(BOB), REFUND);
  const st = await call(wallet, 'GET', 'wallet', { as: BOB });
  assert.equal(st.data.notices.length, 1); assert.equal(st.data.notices[0].got.draws.length, 1);
  const s = await call(seen, 'POST', 'wallet/seen', { as: BOB, body: { ids: [st.data.notices[0].id] } });
  assert.equal(s.data.notices.length, 0);
  assert.ok(st.data.recent.some(l => l[1] === REFUND && /Gift from Alice/.test(l[3])));
});
test('gift notes are filtered on the server: clean passes, rude masked, hidden-worst and 61 characters refused', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 5000 }); seed(BOB, {});
  const rot = w => w.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
  const bad = rot('shpx'), bad2 = rot('fuvg');   // two words from namefilter.js's list (kept in ROT13 here too)
  const send = (n, what) => call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: what, to: BOB, toName: 'Bob', fromName: 'Alice', note: n } });
  const ok = await send('Have fun with this one!', DROP);
  assert.equal(ok.status, 200);
  const masked = await send('you ' + bad + 'ing legend', DROP);
  assert.equal(masked.status, 200);
  const ns = doc('wallets/' + BOB).notices;
  assert.equal(ns[0].note, 'Have fun with this one!');
  assert.equal(ns[1].note, 'you ' + bad[0] + '******' + ' legend', 'masked like namefilter.js masks names');
  assert.ok(!ns[1].note.includes(bad));
  const hidden = await send(bad2.split('').join('.') + ' x', DROP);
  assert.equal(hidden.status, 400); assert.equal(hidden.data.reason, 'note');
  const long = await send('a'.repeat(61), DROP);
  assert.equal(long.status, 400); assert.equal(long.data.reason, 'note');
  assert.equal((await send('a'.repeat(60), DROP)).status, 200);
  assert.equal(bal(ALICE), 5000 - 3 * D, 'refused notes cost nothing');
  // the server's copy behaves exactly like /namefilter.js's NameFilter.clean
  const ctx = { window: {}, document: { readyState: 'complete', addEventListener() {}, querySelectorAll: () => [] }, setTimeout() {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'namefilter.js'), 'utf8'), ctx);
  const samples = ['Morgan', 'Shiitake fan', 'grapes', 'therapist', bad, 'big_' + rot('fuvg'), bad.toUpperCase() + 'face', bad2.split('').join(' '), rot('ovgpu') + 'y day',
    '5h' + rot('vg') + 'e', 'p0rn', 'nice ' + rot('cbea'), 'f' + 'uuuu' + bad.slice(1), 'hello there', 'x' + bad + 'x', 'a|b'];
  for (const t of samples) assert.equal(nameClean(t), ctx.window.NameFilter.clean(t), 'same answer for ' + rot(t));
  // Rude words (all in ROT13 here) are hidden, phone numbers are starred, and ordinary names come back exactly as typed.
  const both = (t) => { const a = nameClean(t); assert.equal(a, ctx.window.NameFilter.clean(t), 'same answer for ' + rot(t)); return a; };
  for (const t of ['chgn', 'chgn123', '1chgn', 'kXchgnXk', 'ShcrePhgn', 'uvwbqrchgn', 'zvreqn', 'craqrwb99', 'pnoe\u00f3a_7', 'pb\u00f1b', 'iretn', 'MvVretn', 'phyb5', 'c\u00fagnnn', 'wbqre'].map(rot)) assert.match(both(t), /\*/, rot(t));
  for (const t of ['c.h.g.n', 'c h g n', 'zepuvatnghznqer'].map(rot)) assert.equal(both(t), 'Player', rot(t));
  for (const t of ['555-010-4567', '(555) 010-4567', '+34 600 01 02 03', '5550104567', '5 5 5 0 1 0 4 5 6 7', '\uff15\uff15\uff15\uff10\uff11\uff10\uff14\uff15\uff16\uff17']) assert.equal(both(t), 'Player', t);
  assert.equal(both('Ana 555.010.4567'), 'Ana ***.***.****');
  for (const t of ['Vergara', 'Penelope', 'Pen\u00e9lope2', 'Cabrera', 'Maricarmen', 'Conor', 'Conchita', 'Culiac\u00e1n', 'Mamadou', 'Jodie', 'Joderick', 'Puteri', 'Putnam',
    'N\u00fa\u00f1ez', 'N\u00fa\u00f1ez'.normalize('NFD'), 'Pe\u00f1a', 'Ib\u00e1\u00f1ez', 'Jamie R Davis', 'Camp Utah', 'MacabroNico', 'J R R Smith', 'Jos\u00e9 99', 'Player 123', '1000000', '12345678',
    '1,250,000 points', '2026-2027', 'Love, Ana \ud83c\udf82 12/25', '\u041c\u0430\u0440\u0438\u044f', '\u674e\u5c0f\u9f99']) assert.equal(both(t), t, t);
});
test('chest odds over 1,000,000 server rolls are within 0.2 points', async () => {
  const next = cryptoNext(), n = 1000000, c = {};
  for (let i = 0; i < n; i++) { const r = roll(next, DROPS.draw); c[r.rarity] = (c[r.rarity] || 0) + 1; }
  const want = { common: 60, uncommon: 20, rare: 12.5, epic: 5, legendary: 2.5 };
  for (const k of Object.keys(want)) assert.ok(Math.abs(c[k] * 100 / n - want[k]) < 0.2, k + ' ' + (c[k] * 100 / n).toFixed(3) + '%');
  // A pool with no epic or legendary shares the odds out again (Chromaflage's hats have no legendary: out of 97.5%).
  const h = DROPS['drop:chromaflage:hat'], hc = {}; assert.ok(!h.groups.legendary);
  for (let i = 0; i < 200000; i++) { const r = roll(next, h); hc[r.rarity] = (hc[r.rarity] || 0) + 1; assert.ok(h.groups[r.rarity].includes(r.item)); }
  for (const k of Object.keys(h.groups)) assert.ok(Math.abs(hc[k] / 2000 - want[k] / 0.975) < 0.5, 'hat ' + k);
  console.log('    odds: ' + Object.keys(want).map(k => k + ' ' + (c[k] * 100 / n).toFixed(2) + '%').join(', '));
});
test('products (Golf Tour XP packs): priced like Golf Clash, listed, not on sale, and nothing sells them', async () => {
  world(); CATALOG.PUBLIC = true;
  const P = CATALOG.PRODUCTS.fairwild;
  assert.deepEqual(Object.keys(P), ['xp1000', 'xp3000', 'xp8000']);
  assert.deepEqual(Object.values(P).map(p => [p.name, p.price, p.soon]), [['1,000 XP', 42 * 17, 1], ['3,000 XP', 106 * 17, 1], ['8,000 XP', 212 * 17, 1]]);
  seed(ALICE, { balance: 100000 });
  for (const what of ['xp1000', 'drop:xp1000', 'fairwild:xp1000']) {
    const b = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what } });
    assert.equal(b.status, 400); assert.equal(b.data.reason, 'unknown');
  }
  const t = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'fairwild', what: 'xp1000' } });
  assert.equal(t.status, 400); assert.equal(t.data.reason, 'unknown');
  const c = await call(tycoon, 'POST', 'wallet/tycoon', { as: CAP, body: { game: 'fairwild', what: 'xp8000' } });
  assert.equal(c.status, 400);
  assert.equal(bal(ALICE), 100000); assert.equal(ledger(ALICE).length, 0);
  CATALOG.PUBLIC = false;
});
// ---------- Live prices: the admin page's Pricing tab (functions/_prices.js) ----------
// A random but valid change: a scale, some currencies and rows, 300 single items, products and tycoon prices.
function randomChange(R, t) {
  const PR = CATALOG.PRICING, o = { k: 'prices', v: 1, t }, pick = (a) => a[Math.floor(R() * a.length)];
  if (R() < 0.8) o.scale = Math.round((0.1 + R() * 2.9) * 1000) / 1000;
  o.bench = {}; Object.keys(PR.BENCH).forEach(k => { if (R() < 0.3) o.bench[k] = [Math.max(1, Math.round(PR.BENCH[k][0] * (0.5 + R()))), Math.max(0.01, Math.round(PR.BENCH[k][1] * (0.5 + R()) * 100) / 100)]; });
  o.rows = {}; PR.ROWS.forEach(r => { if (R() < 0.25) { let x = 0; o.rows[r[0] + ':' + r[1]] = r[3].map(a => (x = Math.max(x, Math.round(a * (0.3 + R() * 2) * 100) / 100 || 0.01))); } });
  o.usd = {};
  const ids = Object.keys(CATALOG.ITEMS).filter(id => !CATALOG.ITEMS[id][3]);
  for (let i = 0; i < 300; i++) o.usd['item:' + pick(ids)] = pick(PR.LADDER);
  Object.keys(CATALOG.PRODUCTS).forEach(g => Object.keys(CATALOG.PRODUCTS[g]).forEach(id => { if (R() < 0.5) o.usd['pr:' + g + ':' + id] = pick(PR.LADDER); }));
  Object.keys(CATALOG.TYCOON.PASSES).forEach(g => Object.keys(CATALOG.TYCOON.PASSES[g]).forEach(id => { if (R() < 0.4) o.usd['ty:' + g + ':' + id] = Math.round((0.01 + R() * 20) * 100) / 100; }));
  Object.keys(CATALOG.TYCOON.PRODUCTS).forEach(id => { if (R() < 0.4) o.usd['ty:' + id] = Math.round((0.01 + R() * 20) * 100) / 100; });
  return o;
}
test('live prices: the server works out every item, pack, product and tycoon price exactly as the pages do, under random changes', async () => {
  const require = createRequire(import.meta.url);
  const { C } = require(path.join(ROOT, 'e63334287a3deaa3/shop/tools/server-data.js')).build();
  const all = [].concat(C.SKINS, C.ACCESSORIES, C.GAME_ITEMS, C.SOON_ITEMS);
  // tycoon-shop.js as the build sandbox runs it (CATALOG only), for its repricing.
  const tctx = vm.createContext({}); tctx.window = tctx;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'e63334287a3deaa3/tycoon-shop.js'), 'utf8'), tctx);
  const TS = tctx.TycoonShop.CATALOG, tyMangos = (it) => (it.mg ? it.mg : it.em * 17);
  const R = rng(20261217);
  for (let k = 0; k < 8; k++) {
    const O = normalize(randomChange(R, 1765000000000 + k), true);
    assert.ok(Object.keys(O.usd).length > 100);
    assert.equal(C.setPrices(JSON.parse(JSON.stringify(O))), true);
    for (const it of all) assert.equal(itemCost(O, it.id), C.itemPrice(it), it.id + ' (change ' + k + ')');
    for (const id of Object.keys(DROPS)) for (const n of [1, 5, 10]) {
      const a = svPack(C.packId(id, n), O), b = C.pack(C.packId(id, n));
      assert.equal(a.price, b.price, id + ' (change ' + k + ')'); assert.equal(a.refund, b.refund, id); assert.ok(2 * a.refund < a.price / n, id + ' can pay for itself');
    }
    for (const g of Object.keys(CATALOG.PRODUCTS)) for (const p of C.catalogProducts(g)) assert.equal(productCost(O, g, p.id), C.productPrice(p), g + ':' + p.id);
    TS.reprice(JSON.parse(JSON.stringify(O)));
    for (const g of Object.keys(TS.PASSES)) {
      for (const it of TS.PASSES[g]) assert.equal(tycoonItem(g, it.id, O).price, tyMangos(it), g + ':' + it.id);
      for (const it of TS.PRODUCTS) assert.equal(tycoonItem(g, it.id, O).price, tyMangos(it), g + ':' + it.id);
    }
  }
  // Back to the code's prices: the same as the catalogue everywhere.
  assert.equal(C.setPrices(null), true); TS.reprice(null);
  for (const it of all) assert.equal(itemCost(null, it.id), C.itemPrice(it));
  const here = [''].concat(Object.keys(C.GAMES)).flatMap(g => C.drops(g));
  assert.deepEqual(here.map(d => d.id).sort(), Object.keys(DROPS).sort());
  for (const d of here) {
    assert.equal(svPack(C.packId(d.id, 1)).price, d.price); assert.equal(svPack(C.packId(d.id, 5)).name, C.pack(C.packId(d.id, 5)).name);
    assert.deepEqual(DROPS[d.id].groups, JSON.parse(JSON.stringify(d.groups)), d.id + ' holds the same items here and there'); assert.equal(DROPS[d.id].total, d.total);
    assert.equal(d.id === 'draw' ? d.price : dropCost({ k: 'prices', v: 1, t: 1 }, DROPS[d.id]), d.price, 'the server works out the price it was given');
  }
  for (const g of Object.keys(TS.PASSES)) for (const it of TS.PASSES[g]) assert.equal(tycoonItem(g, it.id, null).price, tyMangos(it));
  // An empty change is the code's prices too.
  C.setPrices({ k: 'prices', v: 1, t: 1 });
  for (const it of all.slice(0, 500)) assert.equal(C.itemPrice(it), CATALOG.ITEMS[it.id][4]);
  C.setPrices(null);
});
test('live prices: saved only with the admin key\'s signature; replays, stale changes, far-off clocks and junk refused; the history keeps every save', async () => {
  world();
  const g0 = await call(prices, 'GET', 'prices');
  assert.equal(g0.status, 200); assert.equal(g0.data.prices, null); assert.equal(g0.data.t, 0); assert.ok(Math.abs(g0.data.now - Date.now()) < 5000);
  const t1 = Date.now() - 1000;
  const c1 = { k: 'prices', v: 1, t: t1, scale: 0.5, usd: { ['item:' + ITEM_RARE]: 4.99, 'pr:fairwild:xp1000': 6.99 } };
  const s1 = await signed(c1);
  const p1 = await call(prices, 'POST', 'prices', { as: CAP, body: s1 });
  assert.equal(p1.status, 200, JSON.stringify(p1.data)); assert.deepEqual(p1.data.prices, c1);
  assert.deepEqual(doc('prices/live'), { r: s1.r, sig: s1.sig, t: t1 }); assert.deepEqual(doc('prices_log/' + t1), { r: s1.r, sig: s1.sig, t: t1 });
  // The same signed text again (a replay from the public history): refused.
  const again = await call(prices, 'POST', 'prices', { as: CAP, body: s1 });
  assert.equal(again.status, 409); assert.equal(again.data.reason, 'stale');
  // Another key, a changed text under the old signature, or no signature: refused.
  const other = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  for (const body of [await signed(Object.assign({}, c1, { t: t1 + 1 }), other), { r: s1.r.replace('"scale":0.5', '"scale":0.1').replace(String(t1), String(t1 + 1)), sig: s1.sig },
    { r: JSON.stringify(Object.assign({}, c1, { t: t1 + 1 })), sig: '' }, { r: s1.r }, { r: 5, sig: s1.sig }]) {
    const r = await call(prices, 'POST', 'prices', { as: CAP, body });
    assert.ok(r.status === 403 || r.status === 400, JSON.stringify(r.data)); assert.notEqual(r.data.ok, true);
  }
  // Signed more than 10 minutes from the server's clock: refused.
  for (const t of [Date.now() - 11 * 60000, Date.now() + 11 * 60000]) {
    const r = await call(prices, 'POST', 'prices', { as: CAP, body: await signed({ k: 'prices', v: 1, t }) });
    assert.equal(r.status, 409); assert.equal(r.data.reason, 'clock');
  }
  // Junk, each refused with what is wrong, and nothing saved.
  resetLimits();
  const t2 = t1 + 500, give = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][3]);
  for (const o of [{ usd: { 'item:nope': 0.99 } }, { usd: { ['item:' + ITEM_RARE]: 5 } }, { usd: { ['item:' + give]: 0.99 } }, { scale: 5 }, { scale: '1' },
    { rows: { 'locker:skin': [5, 4, 3, 2, 1] } }, { rows: { 'locker:skin': [1, 2, 3, 4] } }, { rows: { 'locker:skin': [0, 2, 3, 4, 5] } }, { rows: { 'nope:x': [1, 2, 3, 4, 5] } },
    { bench: { robux: [0, 4.99] } }, { bench: { robux: [400, 4.999] } }, { bench: { nope: [1, 1] } }, { extra: 1 }, { k: 'resets' }, { v: 2 },
    { usd: { 'ty:heartwood:nope': 1 } }, { usd: { 'ty:cash5': 500 } }, { usd: { 'ty:cash5': 0.001 } }, { usd: { 'pr:fairwild:nope': 0.99 } }, { usd: { 'pr:fairwild:xp1000': 7 } }, { usd: { other: 1 } }]) {
    resetLimits();
    const r = await call(prices, 'POST', 'prices', { as: CAP, body: await signed(Object.assign({ k: 'prices', v: 1, t: t2 }, o)) });
    assert.equal(r.status, 400, JSON.stringify(o)); assert.equal(r.data.reason, 'bad'); assert.ok(r.data.error.length > 5);
  }
  assert.deepEqual(doc('prices/live').t, t1);
  // A second save, then the history: newest first, each with its changes.
  const c2 = { k: 'prices', v: 1, t: t2, rows: { 'locker:skin': [300, 500, 800, 1100, 1700], 'boostball:decal': [100, 200, 400, 800, 2500] }, bench: { robux: [400, 3.99] }, usd: { 'ty:heartwood:x2': 3.49, 'ty:cash5': 0.15 } };
  const p2 = await call(prices, 'POST', 'prices', { as: CAP, body: await signed(c2) });
  assert.equal(p2.status, 200, JSON.stringify(p2.data));
  const g = await call(prices, 'GET', 'prices?log=1');
  assert.deepEqual(g.data.prices, c2); assert.equal(g.data.t, t2);
  assert.deepEqual(g.data.log.map(x => x.t), [t2, t1]); assert.deepEqual(g.data.log[1].prices, c1);
  // A save names the change it started from (base): when another save has come in since, nothing is saved, so one owner
  // never quietly undoes the other's. With the base in force it goes through.
  resetLimits();
  const c3 = { k: 'prices', v: 1, t: t2 + 100, scale: 2 };
  const st3 = await call(prices, 'POST', 'prices', { as: CAP, body: Object.assign(await signed(c3), { base: t1 }) });
  assert.equal(st3.status, 409); assert.equal(st3.data.reason, 'stale'); assert.equal(doc('prices/live').t, t2);
  for (const base of [-1, 1.5, '0', null]) assert.equal((await call(prices, 'POST', 'prices', { as: CAP, body: Object.assign(await signed(c3), { base }) })).status, 400, String(base));
  const ok3 = await call(prices, 'POST', 'prices', { as: CAP, body: Object.assign(await signed(c3), { base: t2 }) });
  assert.equal(ok3.status, 200, JSON.stringify(ok3.data)); assert.equal(doc('prices/live').t, t2 + 100);
  // A stored change whose signature doesn't check is ignored: nobody but the admin key sets prices, even with write access.
  W.fs.docs.set('prices/live', { fields: encFields({ r: JSON.stringify({ k: 'prices', v: 1, t: t2 + 5, scale: 0.1 }), sig: s1.sig, t: t2 + 5 }), v: 50 });
  assert.equal((await call(prices, 'GET', 'prices')).data.prices, null);
  // A body that is too big, or not JSON.
  const big = await call(prices, 'POST', 'prices', { as: CAP, body: { r: 'x'.repeat(140000), sig: 'a' } });
  assert.equal(big.status, 413);
  const req = new Request('https://ascoding11.com/api/prices', { method: 'POST', headers: { Origin: 'https://ascoding11.github.io', 'Content-Type': 'application/json', Authorization: 'Bearer ' + await keys.token(CAP) }, body: '{nope' });
  assert.equal((await prices.onRequestPost({ request: req, env })).status, 400);
  // CORS: the site's own origins only.
  const opt = prices.onRequestOptions({ request: new Request('https://ascoding11.com/api/prices', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }), env });
  assert.equal(opt.headers.get('Access-Control-Allow-Origin'), null);
});
test('live prices: the wallet charges them, sends them with its state, and never charges more than the page showed', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 200000 }); seed(BOB, { balance: 0 });
  // Boostball's rows doubled and 2048's cut to a tenth: their drops follow.
  const rows = {}; CATALOG.PRICING.ROWS.forEach(r => { if (r[0] === 'boostball') rows[r[0] + ':' + r[1]] = r[3].map(a => a * 3); if (r[0] === 'chromaflage' || r[0] === 'tumble-trials') rows[r[0] + ':' + r[1]] = r[3].map(a => Math.max(0.01, Math.round(a * 10) / 100)); });
  const O = { k: 'prices', v: 1, t: Date.now() - 1000, rows, usd: { 'ty:heartwood:x2': 0.5, 'ty:cash5': 1.99 } }, LOW = 'drop:tumble-trials';
  assert.equal((await call(prices, 'POST', 'prices', { as: CAP, body: await signed(O) })).status, 200);
  const NEW = dropCost(O, DROPS[DROP]), CHEAP = dropCost(O, DROPS[LOW]);
  assert.ok(NEW > D && CHEAP < price(LOW), NEW + ' ' + D + ' ' + CHEAP + ' ' + price(LOW));
  const w = await call(wallet, 'GET', 'wallet', { as: ALICE });
  assert.equal(w.status, 200); assert.deepEqual(w.data.prices, O);
  // The page still showed the old, lower price: nothing charged, and the new prices come back.
  const a = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, expect: D } });
  assert.equal(a.status, 409); assert.equal(a.data.reason, 'price'); assert.equal(a.data.price, NEW); assert.deepEqual(a.data.prices, O);
  assert.equal(bal(ALICE), 200000); assert.equal(ledger(ALICE).length, 0);
  // At the new price: charged exactly that, and the state carries the prices.
  const b = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, expect: NEW } });
  assert.equal(b.status, 200); assert.equal(b.data.spent, NEW); assert.equal(bal(ALICE), 200000 - NEW); assert.deepEqual(b.data.state.prices, O);
  // A page that showed more is charged the lower price.
  const c = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: LOW, expect: price(LOW) } });
  assert.equal(c.status, 200); assert.equal(c.data.spent, CHEAP);
  // A gift is charged the live price too; an older page that sends no expect still pays the live price.
  const gb = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB, toName: 'Bob', fromName: 'Al' } });
  assert.equal(gb.status, 200); assert.equal(gb.data.spent, NEW);
  const gr = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DECALS, to: BOB, toName: 'Bob', fromName: 'Al', expect: 1 } });
  assert.equal(gr.status, 409); assert.equal(gr.data.reason, 'price');
  // Tycoon: a pass and a product at their live prices; a raised one refused; junk expect refused.
  const before = bal(ALICE);
  const t = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'x2', expect: svUsdToMangos(0.5) } });
  assert.equal(t.status, 200); assert.equal(t.data.spent, svUsdToMangos(0.5));
  const t2 = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'motherlode', what: 'cash5', expect: 1 } });
  assert.equal(t2.status, 409); assert.equal(t2.data.reason, 'price');
  const t3 = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'motherlode', what: 'cash5' } });
  assert.equal(t3.status, 200); assert.equal(t3.data.spent, svUsdToMangos(1.99));
  assert.equal(bal(ALICE), before - svUsdToMangos(0.5) - svUsdToMangos(1.99));
  for (const expect of [-1, 1.5, '99', {}]) assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, expect } })).status, 400);
  // Captains are never charged (and own everything), so a stale expect doesn't stop their free gifts.
  const cg = await call(gift, 'POST', 'wallet/gift', { as: CAP, body: { what: DROP, to: BOB, toName: 'Bob', fromName: 'Cap', expect: 1 } });
  assert.equal(cg.status, 200, JSON.stringify(cg.data)); assert.equal(cg.data.spent, 0);
  // Back to the code's prices: an empty change.
  assert.equal((await call(prices, 'POST', 'prices', { as: CAP, body: await signed({ k: 'prices', v: 1, t: Date.now() }) })).status, 200);
  const w2 = await call(wallet, 'GET', 'wallet', { as: BOB });
  assert.deepEqual(w2.data.prices, { k: 'prices', v: 1, t: JSON.parse(doc('prices/live').r).t });
  const d = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, expect: D } });
  assert.equal(d.status, 200); assert.equal(d.data.spent, D);
  // Firestore can't be read: nothing is sold at a price that may be old.
  resetPricesCache();
  const orig = W.fs.handle; W.fs.handle = (url, opts) => /prices\/live/.test(url) ? Promise.resolve(new Response('{}', { status: 500 })) : orig(url, opts);
  const e = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } });
  W.fs.handle = orig;
  assert.equal(e.status, 503); assert.equal(e.data.reason, 'busy');
  CATALOG.PUBLIC = false;
});
test('catalogue check: passes in sync, fails when cosmetics.js, wallet.js, miles.js, tycoon-shop.js, adminkey.js, a back-end catalogue file, Golf Tour\'s XP packs or a generated file changes', async () => {
  execFileSync('node', [path.join(ROOT, 'e63334287a3deaa3/shop/tools/server-data.js'), '--check'], { stdio: 'pipe' });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wallet-check-'));
  const copy = (f) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f)); };
  const backEnd = fs.readdirSync(path.join(ROOT, 'e63334287a3deaa3/shop/catalog')).filter(f => f.endsWith('.js')).map(f => 'e63334287a3deaa3/shop/catalog/' + f);
  ['e63334287a3deaa3/cosmetics.js', 'e63334287a3deaa3/wallet.js', 'e63334287a3deaa3/miles.js', 'e63334287a3deaa3/tycoon-shop.js', 'e63334287a3deaa3/fairwild/index.html', 'namefilter.js', 'e63334287a3deaa3/shop/tools/server-data.js', 'functions/_catalog.js', 'functions/_captains.js', 'functions/_namefilter.js', 'e63334287a3deaa3/adminkey.js', 'functions/_adminkey.js', 'e63334287a3deaa3/shop/catalog/files.json', 'e63334287a3deaa3/gameshop.js'].concat(backEnd).forEach(copy);
  const run = () => { try { execFileSync('node', [path.join(tmp, 'e63334287a3deaa3/shop/tools/server-data.js'), '--check'], { stdio: 'pipe' }); return true; } catch (e) { if (process.env.WHY) console.log(String(e.stderr)); return false; } };
  assert.equal(run(), true);
  const edits = [['e63334287a3deaa3/cosmetics.js', 'var PRICE_SCALE = 0.6;', 'var PRICE_SCALE = 0.5;'], ['e63334287a3deaa3/wallet.js', 'emeralds: 39, usd: 4.99', 'emeralds: 40, usd: 4.99'],
    ['e63334287a3deaa3/wallet.js', 'enabled: false,', 'enabled: true,'], ['e63334287a3deaa3/miles.js', "'6QQvFAzdtMeJdAUSPwHd6v2zaDk1',", "'6QQvFAzdtMeJdAUSPwHd6v2zaDk1', 'someoneElse12345',"],
    ['functions/_catalog.js', '"CHEST_PRICE": 71', '"CHEST_PRICE": 1'], ['namefilter.js', "'shx'].map(rot)", "'shx', 'tbbsl'].map(rot)"],
    ['functions/_namefilter.js', '"shpx",', ''], ['e63334287a3deaa3/tycoon-shop.js', "name: 'Auto-Run', rbx: 299", "name: 'Auto-Run', rbx: 199"],
    ['e63334287a3deaa3/shop/catalog/wet-paint.js', "game: 'wet-paint', name: 'Wet Paint'", "game: 'wet-paint', live: true, name: 'Wet Paint'"],
    ['e63334287a3deaa3/shop/catalog/glidepuck.js', 'puck: [0.49, 0.99, 1.49, 1.99, 2.99]', 'puck: [0.49, 0.99, 1.49, 1.99, 3.99]'],
    ['e63334287a3deaa3/shop/catalog/fairwild.js', "name: '1,000 XP', price: 750", "name: '1,000 XP', price: 950"],
    ['e63334287a3deaa3/shop/catalog/fairwild.js', "name: '3,000 XP', price: 1900 }", "name: '3,000 XP', price: 1900, live: true }"],
    ['e63334287a3deaa3/fairwild/index.html', 'const XP_PACKS = { enabled: false,', 'const XP_PACKS = { enabled: true,'],
    ['e63334287a3deaa3/fairwild/index.html', "{ id: 'xp8000', xp: 8000 }", "{ id: 'xp8000', xp: 9000 }"],
    ['e63334287a3deaa3/adminkey.js', '"x": "VAh7', '"x": "WAh7'], ['functions/_adminkey.js', '"x":"VAh7', '"x":"WAh7'],
    ['e63334287a3deaa3/shop/catalog/files.json', '"2048.js",', ''], ['e63334287a3deaa3/gameshop.js', 'var OPEN = false', 'var OPEN = true'], ['functions/_catalog.js', '"moon-walker": [ "common", "s", "Moon Walker", "", 238, 0, 5 ]', '"moon-walker": [ "common", "s", "Moon Walker", "", 238, 0, 6 ]']];
  // The shop's own switch is tried both ways round, so this passes before and after purchases are switched on.
  const flip = { 'enabled: false,': 1, 'var OPEN = false': 1 };
  for (let [f, a, b] of edits) {
    const p = path.join(tmp, f), was = fs.readFileSync(p, 'utf8');
    if (flip[a] && !was.includes(a)) [a, b] = [b, a];
    assert.ok(was.includes(a), f + ' has ' + a);
    fs.writeFileSync(p, was.replace(a, b));
    assert.equal(run(), false, 'check fails after editing ' + f);
    fs.writeFileSync(p, was);
    assert.equal(run(), true);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

// ---------- Hardening (attacks a cheater would try) ----------
test('attack: webhook replay older than 5 minutes, a non-numeric timestamp and a huge body are refused', async () => {
  world();
  const old = await event(session(), null, null, null, raw => stripeSig(raw, FAKE_WH, Math.floor(Date.now() / 1000) - 301));
  assert.equal(old.status, 400);
  const nan = await event(session(), null, null, null, raw => stripeSig(raw, FAKE_WH, 'abc'));
  assert.equal(nan.status, 400, 'Number("abc") is NaN, and NaN > 300 is false: the age check must not be skipped');
  const big = await event(session({ pad: 'x'.repeat(600 * 1024) }));
  assert.equal(big.status, 413);
  assert.equal(W.fs.writes, 0);
});
test('attack: test-mode event while a live key is set (and the other way round) credits nobody, recorded unclaimed', async () => {
  world();
  const live = Object.assign({}, env, { STRIPE_SECRET_KEY: 'sk_' + 'live_' + 'not-real' });
  const req = async (s, extra, e) => {
    const raw = JSON.stringify(Object.assign({ id: 'evt_x', type: 'checkout.session.completed', created: Math.floor(Date.now() / 1000), data: { object: s } }, extra));
    const r = await webhook.onRequestPost({ request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripeSig(raw, FAKE_WH) }, body: raw }), env: e });
    return { status: r.status, data: await r.json() };
  };
  const a = await req(session({ id: 'cs_test_m1' }), { livemode: false }, live);
  assert.equal(a.status, 200); assert.equal(a.data.unclaimed, 'mode');
  const b = await req(session({ id: 'cs_live_m2' }), { livemode: true }, TEST_ENV);
  assert.equal(b.data.unclaimed, 'mode');
  const c = await req(session({ id: 'cs_test_m3' }), {}, TEST_ENV);   // no livemode at all
  assert.equal(c.data.unclaimed, 'mode');
  assert.equal(doc('wallets/' + ALICE), null);
  assert.equal(doc('orders/cs_test_m1').status, 'unclaimed'); assert.equal(doc('orders/cs_test_m1').reason, 'mode');
  const d = await event(session({ id: 'cs_test_m4' }), null, null, { account: 'acct_seller1' });
  assert.equal(d.data.ignored, 'connected account'); assert.equal(doc('orders/cs_test_m4'), null);
  assert.equal(doc('wallets/' + ALICE), null);
});
test('attack: a Payment Link (?client_reference_id=anyone) or a session not made by our checkout credits nobody, recorded', async () => {
  world();
  // one of the owners' Payment Links, opened with someone's uid in the address
  const a = await event(session({ id: 'cs_test_pl1', payment_link: 'plink_test_1', client_reference_id: BOB, metadata: {} }));
  assert.equal(a.data.unclaimed, 'payment link');
  // the same, if the link had been given the pack's sku as metadata
  const b = await event(session({ id: 'cs_test_pl2', payment_link: 'plink_test_2', client_reference_id: BOB, metadata: { sku: 'emeralds_7' } }));
  assert.equal(b.data.unclaimed, 'payment link');
  // a session with the sku but without our checkout's uid and kind (made in the dashboard or by another tool)
  const c = await event(session({ id: 'cs_test_pl3', client_reference_id: BOB, metadata: { sku: 'emeralds_7' } }));
  assert.equal(c.data.unclaimed, 'not from our checkout');
  // an item session with only client_reference_id
  const d = await event(session({ id: 'cs_test_pl4', amount_total: 299, client_reference_id: BOB, metadata: { sku: 'boostball_flame' } }));
  assert.equal(d.data.unclaimed, 'no player or item');
  assert.equal(doc('wallets/' + BOB), null); assert.equal(doc('entitlements/' + BOB), null);
  for (const id of ['cs_test_pl1', 'cs_test_pl2', 'cs_test_pl3', 'cs_test_pl4']) assert.equal(doc('orders/' + id).status, 'unclaimed', id);
  assert.equal(doc('orders/cs_test_pl1').clientRef, BOB); assert.equal(doc('orders/cs_test_pl1').paymentLink, 'plink_test_1');
  // a repeat delivery doesn't fail or change it
  assert.equal((await event(session({ id: 'cs_test_pl1', payment_link: 'plink_test_1', metadata: {} }))).status, 200);
  // async payments: unpaid on completion, then failed: nothing; then succeeded: credited once
  const s2 = session({ id: 'cs_test_async', payment_status: 'unpaid' });
  await event(s2); await event(Object.assign({}, s2), 'checkout.session.async_payment_failed');
  assert.equal(doc('orders/cs_test_async'), null);
  await event(Object.assign({}, s2, { payment_status: 'paid' }), 'checkout.session.async_payment_succeeded');
  assert.equal(doc('orders/cs_test_async').status, 'credited'); assert.equal(bal(ALICE), 119);
});
// A paid emerald session that Stripe holds (found by payment intent for refunds and disputes).
function paidSession(id, pi, sku, uid) {
  const e = CATALOG.EMERALDS[sku];
  const s = session({ id, payment_intent: pi, amount_total: e.cents, client_reference_id: uid, metadata: { uid, sku, kind: 'emeralds' } });
  W.st.paid.push(s); return s;
}
const charge = (pi, refunded, amount) => ({ id: 'ch_' + pi, object: 'charge', payment_intent: pi, amount, amount_refunded: refunded, refunded: refunded >= amount });
const dispute = (pi, status, amount) => ({ id: 'dp_' + pi, object: 'dispute', payment_intent: pi, status, amount });
test('refund: pay, spend, refund: the mangos are taken back, the wallet goes below zero and is frozen; idempotent', async () => {
  world(); CATALOG.PUBLIC = true;
  const SC = D;
  const s = paidSession('cs_test_r1', 'pi_r1', 'emeralds_39', ALICE);
  await event(s);
  assert.equal(bal(ALICE), 39 * 17);
  const b = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } });
  assert.equal(b.status, 200); assert.equal(bal(ALICE), 663 - SC);
  const r = await event(charge('pi_r1', 499, 499), 'charge.refunded');
  assert.equal(r.status, 200); assert.equal(r.data.clawed, 663);
  assert.equal(bal(ALICE), 663 - SC - 663);
  assert.equal(doc('orders/cs_test_r1').status, 'refunded'); assert.equal(doc('orders/cs_test_r1').clawed, 663);
  assert.equal(ledger(ALICE).filter(l => l.kind === 'reversal').length, 1);
  const again = await event(charge('pi_r1', 499, 499), 'charge.refunded');
  assert.equal(again.status, 200); assert.equal(bal(ALICE), -SC, 'a repeated event takes nothing twice');
  assert.equal(ledger(ALICE).filter(l => l.kind === 'reversal').length, 1);
  // frozen: no buy, chest or gift while below zero
  seed(BOB, {});
  const nb = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } });
  assert.equal(nb.status, 402); assert.equal(nb.data.reason, 'negative');
  assert.equal((await call(chest, 'POST', 'wallet/chest', { as: ALICE, body: { n: 1 } })).data.reason, 'negative');
  assert.equal((await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB } })).data.reason, 'negative');
  const w = await call(wallet, 'GET', 'wallet', { as: ALICE });
  assert.equal(w.status, 200); assert.equal(w.data.balance, -SC, 'the page sees the debt');
  // topping up pays off the debt first
  await event(paidSession('cs_test_r2', 'pi_r2', 'emeralds_80', ALICE));
  assert.equal(bal(ALICE), -SC + 80 * 17);
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } })).status, 200);
  CATALOG.PUBLIC = false;
});
test('refund: partial refunds take back their share (rounded up); a refund before the credit means no credit later', async () => {
  world();
  const s = paidSession('cs_test_p1', 'pi_p1', 'emeralds_80', ALICE);   // 999 cents, 1360 mangos
  await event(s);
  await event(charge('pi_p1', 500, 999), 'charge.refunded');
  assert.equal(bal(ALICE), 1360 - Math.ceil(1360 * 500 / 999)); assert.equal(doc('orders/cs_test_p1').status, 'partly-refunded');
  await event(charge('pi_p1', 400, 999), 'charge.refunded');   // an older event arriving late: never gives back
  assert.equal(bal(ALICE), 1360 - Math.ceil(1360 * 500 / 999));
  await event(charge('pi_p1', 999, 999), 'charge.refunded');
  assert.equal(bal(ALICE), 0); assert.equal(doc('orders/cs_test_p1').status, 'refunded');
  // refunded before the payment webhook arrived
  const s2 = paidSession('cs_test_p2', 'pi_p2', 'emeralds_7', BOB);
  await event(charge('pi_p2', 99, 99), 'charge.refunded');
  assert.equal(doc('orders/cs_test_p2').status, 'reversed');
  const late = await event(s2);
  assert.equal(late.data.already, true); assert.equal(doc('wallets/' + BOB), null, 'never credited');
  // not one of ours: an unknown payment intent (items have their own test below)
  assert.equal((await event(charge('pi_nobody', 99, 99), 'charge.refunded')).data.skipped, 'not an emerald pack');
  // the mode check applies to refunds too
  assert.equal((await event(charge('pi_p1', 999, 999), 'charge.refunded', null, { livemode: false })).data.ignored, 'mode');
});
test('chargeback: dispute takes everything back, won gives it back, lost keeps it taken; out of order is safe', async () => {
  world();
  await event(paidSession('cs_test_d1', 'pi_d1', 'emeralds_180', ALICE));
  const full = 180 * 17, t = Math.floor(Date.now() / 1000);
  await event(charge('pi_d1', 999, 1999), 'charge.refunded');   // half refunded first
  const half = Math.ceil(full * 999 / 1999);
  assert.equal(bal(ALICE), full - half);
  await event(dispute('pi_d1', 'needs_response', 1999), 'charge.dispute.created', null, { created: t });
  assert.equal(bal(ALICE), 0); assert.equal(doc('orders/cs_test_d1').status, 'disputed');
  await event(dispute('pi_d1', 'needs_response', 1999), 'charge.dispute.created', null, { created: t });
  assert.equal(bal(ALICE), 0, 'idempotent');
  await event(dispute('pi_d1', 'won', 1999), 'charge.dispute.closed', null, { created: t + 10 });
  assert.equal(bal(ALICE), full - half, 'a won dispute gives back what the dispute took, not the refund');
  await event(dispute('pi_d1', 'needs_response', 1999), 'charge.dispute.created', null, { created: t });   // stale, late
  assert.equal(bal(ALICE), full - half, 'an older dispute event arriving late changes nothing');
  await event(paidSession('cs_test_d2', 'pi_d2', 'emeralds_7', BOB));
  await event(dispute('pi_d2', 'lost', 99), 'charge.dispute.closed', null, { created: t + 20 });
  assert.equal(bal(BOB), 0); assert.equal(doc('orders/cs_test_d2').clawed, 119);
  const rev = ledger(ALICE).filter(l => l.kind === 'reversal').map(l => l.d);
  assert.deepEqual(rev, [-half, -(full - half), full - half]);
});
// ---------- Holes closed in the December 2026 wallet check ----------
const itemPaid = (id, pi, uid, o) => { const s = session(Object.assign({ id, payment_intent: pi, amount_total: 299, client_reference_id: uid, metadata: { uid, sku: 'boostball_flame' } }, o || {})); W.st.paid.push(s); return s; };
const items = (uid) => Object.keys((doc('entitlements/' + uid) || {}).items || {});
test('attack: free test cards: with a test key only captains can start a Checkout or be credited, even with the shop open', async () => {
  world(); CATALOG.PUBLIC = true;
  const back = 'https://ascoding11.com/e63334287a3deaa3/shop/';
  for (const sku of ['emeralds_4000', 'boostball_flame']) {
    const r = await call(checkout, 'POST', 'checkout', { as: ALICE, env: TEST_ENV, body: { sku, back } });
    assert.equal(r.status, 403, sku); assert.equal(r.data.reason, 'closed');
    assert.equal((await call(checkout, 'POST', 'checkout', { as: CAP, env: TEST_ENV, body: { sku, back } })).status, 200, 'a captain can still test ' + sku);
  }
  // A Checkout page opened before this check, or while the key was being swapped, credits nobody either.
  const a = await event(paidSession('cs_test_free1', 'pi_free1', 'emeralds_4000', ALICE), null, null, null, null, TEST_ENV);
  const b = await event(itemPaid('cs_test_free2', 'pi_free2', ALICE), null, null, null, null, TEST_ENV);
  assert.equal(a.data.unclaimed, 'test payment'); assert.equal(b.data.unclaimed, 'test payment');
  assert.equal(doc('wallets/' + ALICE), null); assert.equal(doc('entitlements/' + ALICE), null);
  assert.equal(doc('orders/cs_test_free1').status, 'unclaimed');
  await event(paidSession('cs_test_free3', 'pi_free3', 'emeralds_7', CAP), null, null, null, null, TEST_ENV);
  assert.equal(bal(CAP), 119, 'the captains\' test purchase works'); assert.equal(doc('orders/cs_test_free3').livemode, false);
  CATALOG.PUBLIC = false;
});
test('attack: the item shop is shut while the shop is closed; checkout is limited and takes no junk', async () => {
  world(); CATALOG.PUBLIC = false;
  const back = 'https://ascoding11.com/boostball/';
  assert.equal((await call(checkout, 'POST', 'checkout', { as: ALICE, body: { sku: 'boostball_flame', back } })).status, 403);
  assert.equal(W.st.calls, 0, 'Stripe is never asked');
  assert.equal((await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'boostball_flame', back, x: 'y'.repeat(5000) } })).status, 413);
  assert.equal((await call(checkout, 'POST', 'checkout', { as: CAP, body: null })).status, 400);
  let last; for (let i = 0; i < 20; i++) last = await call(checkout, 'POST', 'checkout', { as: CAP, body: { sku: 'emeralds_7', back } });
  assert.equal(last.status, 429);
});
test('attack: buy an item, get the money back, keep the item: a refund or chargeback takes it away', async () => {
  world();
  const s = itemPaid('cs_item1', 'pi_i1', ALICE);
  await event(s); assert.deepEqual(items(ALICE), ['boostball_flame']); assert.equal(doc('orders/cs_item1').status, 'credited');
  W.fs.docs.get('entitlements/' + ALICE).fields.items.mapValue.fields.other_item = { integerValue: '5' };
  await event(charge('pi_i1', 100, 299), 'charge.refunded');
  assert.equal(items(ALICE).length, 2, 'a partial refund leaves it'); assert.equal(doc('orders/cs_item1').status, 'partly-refunded');
  await event(charge('pi_i1', 299, 299), 'charge.refunded');
  assert.deepEqual(items(ALICE), ['other_item'], 'only the refunded item goes'); assert.equal(doc('orders/cs_item1').status, 'refunded');
  assert.equal((await event(s)).data.already, true); assert.deepEqual(items(ALICE), ['other_item'], 'the purchase event sent again gives nothing back');
  // chargeback: taken, back when won, taken when lost; repeats and late events change nothing
  const t = Math.floor(Date.now() / 1000), d = (st, type, at) => event(dispute('pi_i2', st, 299), 'charge.dispute.' + type, null, { created: at });
  await event(itemPaid('cs_item2', 'pi_i2', BOB));
  await d('needs_response', 'created', t); await d('needs_response', 'created', t); assert.deepEqual(items(BOB), []); assert.equal(doc('orders/cs_item2').status, 'disputed');
  await d('won', 'closed', t + 9); assert.deepEqual(items(BOB), ['boostball_flame']);
  await d('needs_response', 'created', t); assert.deepEqual(items(BOB), ['boostball_flame'], 'late');
  await d('lost', 'closed', t + 20); assert.deepEqual(items(BOB), []);
});
test('items: refunded before the purchase arrives is never given; paid twice gives once and refunding the second keeps it; an old order still reverses', async () => {
  world();
  const early = itemPaid('cs_item3', 'pi_i3', ALICE);
  await event(charge('pi_i3', 299, 299), 'charge.refunded');
  assert.equal((await event(early)).data.already, true); assert.deepEqual(items(ALICE), []);
  await event(itemPaid('cs_item4', 'pi_i4', BOB)); const two = await event(itemPaid('cs_item5', 'pi_i5', BOB));
  assert.equal(two.data.duplicate, 'boostball_flame'); assert.equal(doc('orders/cs_item5').status, 'duplicate');
  await event(charge('pi_i5', 299, 299), 'charge.refunded'); assert.deepEqual(items(BOB), ['boostball_flame']);
  // written before orders had a status
  W.fs.docs.set('orders/cs_item6', { fields: encFields({ uid: CAP, sku: 'boostball_flame', amount: 299, currency: 'usd', email: '', created: 5 }), v: 1 });
  W.fs.docs.set('entitlements/' + CAP, { fields: encFields({ items: { boostball_flame: 5 } }), v: 1 }); itemPaid('cs_item6', 'pi_i6', CAP);
  await event(charge('pi_i6', 299, 299), 'charge.refunded'); assert.deepEqual(items(CAP), []);
  // the same purchase event twice at once gives it once
  world(); const s7 = itemPaid('cs_item7', 'pi_i7', ALICE); W.fs.gate = 2;
  const both = await Promise.all([event(s7), event(s7)]);
  assert.equal(both.filter(r => r.data.granted).length, 1); assert.equal(both.filter(r => r.data.already).length, 1);
});
test('attack: the admin key alone can\'t change a price: a captain\'s Google sign-in is needed as well', async () => {
  world(); const body = await signed({ k: 'prices', v: 1, t: Date.now(), scale: 0.1 });
  for (const [o, status, reason] of [[{}, 401, 'signin'], [{ as: CAP, provider: 'anonymous' }, 401, 'signin'], [{ as: ALICE }, 403, 'captain']]) {
    const r = await call(prices, 'POST', 'prices', Object.assign({ body }, o));
    assert.equal(r.status, status); assert.equal(r.data.reason, reason);
  }
  assert.equal(doc('prices/live'), null);
  const wrong = await call(prices, 'POST', 'prices', { as: CAP, body: Object.assign({}, body, { sig: 'AAAA' }) });
  assert.equal(wrong.data.reason, 'signature', 'and the sign-in alone can\'t either');
  assert.equal((await call(prices, 'POST', 'prices', { as: CAP, body })).status, 200);
});
test('attack: captain free gifts pay no duplicate refunds', async () => {
  world(); CATALOG.PUBLIC = true;
  const all = {}; SKINS.forEach(id => { all[id] = 1; });
  seed(BOB, { balance: 0, owned: all });
  const g = await call(gift, 'POST', 'wallet/gift', { as: CAP, body: { what: 'draw-10', to: BOB, fromName: 'Cap' } });
  assert.equal(g.status, 200); assert.equal(bal(BOB), 0, 'before the fix: 480 mangos from nothing per free gift');
  seed(ALICE, { balance: 5000 });
  // a paid gift of chests still refunds the recipient's duplicates (the sender paid more than that)
  const c = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'draw-1', to: BOB } });
  assert.equal(c.status, 200); assert.equal(bal(BOB), REFUND); assert.equal(bal(ALICE), 5000 - CHEST);
});
test('money: no sequence of buys, packs, chests and gifts makes mangos (every refund is below its price)', async () => {
  // The rule behind it, checked over the whole catalogue: a duplicate pays back 40% of its drop's price, always less than
  // half. So each purchase or gift takes more from the payer than it can ever pay back to anyone, a reroll gives back at
  // most what the old roll handed in, and the total of all wallets only grows when emeralds are bought.
  for (const id of Object.keys(CATALOG.DROPS)) for (const n of CATALOG.DROP_COUNTS) { const p = svPack(id === 'draw' ? 'draw-' + n : id + (n > 1 ? '*' + n : '')); assert.ok(p.price > 2 * n * p.refund && p.refund > 0, id); }
  world(); CATALOG.PUBLIC = true;
  const saved = Object.assign({}, LIMITS); LIMITS.perMinute = 1e6; LIMITS.giftsPerDay = 1e6; LIMITS.receivedPerDay = 1e6; LIMITS.callsPerMinute = 1e6;
  const C = 'carolCCCCCCCCCCCCCCCCCCCCCC3', people = [ALICE, BOB, C];
  people.forEach(u => seed(u, { balance: 20000 }));
  const whats = Object.keys(CATALOG.DROPS).map(id => (id === 'draw' ? 'draw-1' : id)).concat(['draw-10', 'drop:2048*5', 'drop:gridpop*10', 'drop:coil*10']);
  let total = 60000, seedn = 12345; const rnd = n => { seedn = (seedn * 1103515245 + 12345) % 2147483648; return seedn % n; };
  for (let i = 0; i < 250; i++) {
    const u = people[rnd(3)], what = whats[rnd(whats.length)], kind = rnd(4);
    if (kind === 3) {   // a reroll of anything still held, as if it were a new month every time
      const p = 'wallets/' + u, raw = W.fs.docs.get(p); raw.fields.rr = { integerValue: '0' }; const rs = doc(p).rolls.filter(r => !r.x);
      if (rs.length) { const h = bal(u), q = rs[rnd(rs.length)], x = await redo(u, q.i); if (x.status === 200) { assert.ok(bal(u) <= h - q.f + back(q.p)); } }
    } else if (kind === 0) await call(buy, 'POST', 'wallet/buy', { as: u, body: { what } });
    else if (kind === 1) await call(chest, 'POST', 'wallet/chest', { as: u, body: { n: [1, 5, 10][rnd(3)] } });
    else await call(gift, 'POST', 'wallet/gift', { as: u, body: { what, to: people[(people.indexOf(u) + 1 + rnd(2)) % 3] } });
    const now = people.reduce((t, p) => t + bal(p), 0);
    assert.ok(now <= total, 'step ' + i + ': mangos went up from ' + total + ' to ' + now);
    total = now;
  }
  assert.ok(total < 60000);
  Object.assign(LIMITS, saved);
});
test('attack: rate limits: changes a minute, gifts a day (sent and received), calls a minute, body size', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 100000 }); seed(BOB, {});
  const rs = [];
  for (let i = 0; i < LIMITS.perMinute + 2; i++) rs.push(await call(chest, 'POST', 'wallet/chest', { as: ALICE, body: { n: 1 } }));
  assert.equal(rs.filter(r => r.status === 200).length, LIMITS.perMinute);
  assert.equal(rs[rs.length - 1].status, 429); assert.equal(rs[rs.length - 1].data.reason, 'slow');
  // gifts a day: the minute limit lifted to see the daily one
  world(); seed(ALICE, { balance: 100000 }); seed(BOB, {});
  const saved = LIMITS.perMinute; LIMITS.perMinute = 1000;
  let last;
  for (let i = 0; i < LIMITS.giftsPerDay + 1; i++) last = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: 'draw-1', to: BOB } });
  assert.equal(last.status, 429); assert.equal(last.data.reason, 'gifts');
  assert.equal(bal(ALICE), 100000 - LIMITS.giftsPerDay * CHEST);
  // received a day: many senders, one inbox
  world(); seed(BOB, {});
  const senders = Array.from({ length: LIMITS.receivedPerDay + 1 }, (_, i) => 'sender' + String(i).padStart(22, 'S'));
  senders.forEach(u => seed(u, { balance: 1000 }));
  for (const u of senders) last = await call(gift, 'POST', 'wallet/gift', { as: u, body: { what: 'draw-1', to: BOB } });
  assert.equal(last.status, 429); assert.equal(last.data.reason, 'inbox');
  assert.equal(doc('wallets/' + BOB).notices.length, 20);
  LIMITS.perMinute = saved;
  // plain calls a minute (per Cloudflare instance), before any Firestore read
  world(); const savedC = LIMITS.callsPerMinute; LIMITS.callsPerMinute = 5;
  const gets = []; for (let i = 0; i < 7; i++) gets.push((await call(wallet, 'GET', 'wallet', { as: ALICE })).status);
  assert.deepEqual(gets, [200, 200, 200, 200, 200, 429, 429]);
  LIMITS.callsPerMinute = savedC; resetLimits();
  const huge = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, pad: 'x'.repeat(5000) } });
  assert.equal(huge.status, 413);
  CATALOG.PUBLIC = false;
});
test('attack: sign-in tokens: alg none, wrong kid, other project, wrong issuer, expired, future, no exp, anonymous', async () => {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const good = { aud: 'rumblekarts', iss: 'https://securetoken.google.com/rumblekarts', sub: ALICE, iat: now - 5, exp: now + 3600, firebase: { sign_in_provider: 'google.com' } };
  const ask = async tok => googleUser(new Request('https://x/', { headers: { Authorization: 'Bearer ' + tok } }), (u, o) => fakeFetch(keys, fakeFirestore(), fakeStripe({}))(u, o));
  resetKeyCache();
  assert.ok(await ask(await keys.token(ALICE)), 'a good token passes');
  assert.equal(await ask(b64({ alg: 'none', kid: 'test-kid' }) + '.' + b64(good) + '.x'), null);
  assert.equal(await ask(b64({ alg: 'HS256', kid: 'test-kid' }) + '.' + b64(good) + '.x'), null);
  const bad = [Object.assign({}, good, { aud: 'other-project' }), Object.assign({}, good, { iss: 'https://securetoken.google.com/other-project' }),
    Object.assign({}, good, { exp: now - 1 }), Object.assign({}, good, { iat: now + 3600 }), Object.assign({}, good, { exp: undefined }),
    Object.assign({}, good, { firebase: { sign_in_provider: 'anonymous' } }), Object.assign({}, good, { sub: '' })];
  for (const p of bad) assert.equal(await ask(await keys.tokenWith({ alg: 'RS256', kid: 'test-kid', typ: 'JWT' }, p)), null, JSON.stringify(p));
  assert.ok(await ask(await keys.tokenWith({ alg: 'RS256', kid: 'test-kid', typ: 'JWT' }, good)));
  // a token signed by some other key that claims our kid: the signature fails
  const other = await makeKeys();
  assert.equal(await ask(await other.token(ALICE)), null);
});
test('attack: Google rotates its keys: a new kid is fetched again (at most once a minute), junk kids do not refetch', async () => {
  resetKeyCache();
  const k1 = keys, k2 = await makeKeys('rotated-kid');
  let served = [k1.jwk], fetches = 0;
  const f = async (u) => { fetches++; return new Response(JSON.stringify({ keys: served }), { status: 200, headers: { 'Cache-Control': 'public, max-age=20000' } }); };
  const ask = async tok => googleUser(new Request('https://x/', { headers: { Authorization: 'Bearer ' + tok } }), f);
  assert.ok(await ask(await k1.token(ALICE))); assert.equal(fetches, 1);
  served = [k1.jwk, k2.jwk];
  // within a minute of the last fetch an unknown kid is not refetched (junk kids can't make us fetch every time)
  assert.equal(await ask(await k2.token(ALICE)), null); assert.equal(fetches, 1);
  const realNow = Date.now; Date.now = () => realNow() + 61000;
  try { assert.ok(await ask(await k2.token(ALICE)), 'the rotated key is picked up'); assert.equal(fetches, 2); }
  finally { Date.now = realNow; }
  // an empty answer is never cached over good keys
  resetKeyCache(); served = []; let threw = false;
  try { await ask(await k1.token(ALICE)); } catch (e) { threw = true; }
  assert.ok(threw); served = [k1.jwk];
  assert.ok(await ask(await k1.token(ALICE)));
  resetKeyCache();
});
test('Google’s sign-in keys can’t be reached: checkout and what you own say try again, and nothing is started', async () => {
  world(); CATALOG.PUBLIC = true; resetKeyCache();
  const real = globalThis.fetch, h = { Authorization: 'Bearer ' + await keys.token(ALICE), Origin: 'https://ascoding11.com' };
  globalThis.fetch = async () => { throw new TypeError('network down'); };
  try {
    for (const r of [await checkout.onRequestPost({ request: new Request('https://ascoding11.com/api/checkout', { method: 'POST', headers: h, body: JSON.stringify({ sku: 'emeralds_7', back: 'https://ascoding11.com/' }) }), env }),
      await owned.onRequestGet({ request: new Request('https://ascoding11.com/api/owned', { headers: h }), env })]) {
      assert.equal(r.status, 502); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://ascoding11.com');
      const d = await r.json(); assert.match(d.error, /check your sign-in/); assert.equal(d.reason, 'server');
    }
    assert.equal(W.st.sessions.length, 0);
  } finally { globalThis.fetch = real; resetKeyCache(); CATALOG.PUBLIC = false; }
});
test('a renamed or removed item stays in the wallet (not silently dropped by the next purchase)', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 500, owned: { 'retired-item': 5 } });
  await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } });
  assert.equal(doc('wallets/' + ALICE).owned['retired-item'], 5);
  CATALOG.PUBLIC = false;
});

// ---------- Wearing what you don't own: the public owned list ----------
async function ownedOf(uids, extra) {
  const r = await owned.onRequestGet(Object.assign({ request: new Request('https://ascoding11.com/api/owned?uids=' + uids, { headers: { Origin: 'https://ascoding11.github.io' } }), env }, extra || {}));
  return { status: r.status, data: await r.json(), headers: r.headers };
}
test('public owned list: wallet items, gifts and item-shop skus; captains own everything; nothing private; negative = nothing', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 1000, owned: { [ITEM_RARE]: 1, 'ty:heartwood:x2': 1 } }); seed(BOB, {});
  await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB, note: 'secret note' } });
  const GOT = Object.keys(doc('wallets/' + BOB).owned)[0];
  W.fs.docs.set('entitlements/' + BOB, { fields: encFields({ items: { boostball_flame: 5, deepword_unlimited: 5 } }), v: 1 });
  const C = 'carolCCCCCCCCCCCCCCCCCCCCCC3';
  const r = await ownedOf([BOB, ALICE, CAP, C].join(','));
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.players[ALICE], [ITEM_RARE], 'only what others can see: no tycoon perks');
  assert.deepEqual(r.data.players[BOB], ['boostball_flame', GOT].sort(), 'a gift counts, and so does an item-shop purchase, but no pass');
  assert.equal(r.data.players[CAP], '*'); assert.deepEqual(r.data.players[C], []);
  assert.ok(r.data.give.length > 0 && r.data.give.every(id => CATALOG.ITEMS[id][3]));
  const text = JSON.stringify(r.data);
  assert.ok(!/secret note|balance|recent|notices|reqs|example\.invalid/.test(text), 'no balance, notes, history or email');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), '*'); assert.match(r.headers.get('Cache-Control'), /max-age=60/);
  assert.equal(W.fs.batchGets, 1, 'one Firestore call for the whole list (captains need none)');
  // a wallet below zero shows nothing until topped up
  seed(ALICE, { balance: -5, owned: { [ITEM_RARE]: 1 } });
  assert.deepEqual((await ownedOf(ALICE)).data.players[ALICE], []);
  // bad lists
  assert.equal((await ownedOf(Array.from({ length: 25 }, (_, i) => 'user' + String(i).padStart(24, 'x')).join(','))).status, 400);
  assert.equal((await ownedOf('../wallets/x')).status, 400);
  assert.equal((await ownedOf('')).status, 400);
  // the signed-in form is unchanged
  assert.equal((await call(owned, 'GET', 'owned')).status, 401);
  CATALOG.PUBLIC = false;
});
test('public owned list: edge-cached by the sorted list; a flood from one address is limited', async () => {
  world(); seed(ALICE, { owned: { [ITEM_RARE]: 1 } });
  const store = new Map(); let puts = 0;
  globalThis.caches = { default: { match: async k => { const v = store.get(k.url); return v ? v.clone() : undefined; }, put: async (k, v) => { puts++; store.set(k.url, v); } } };
  try {
    const a = await ownedOf(ALICE + ',' + BOB), b = await ownedOf(BOB + ',' + ALICE);
    assert.deepEqual(a.data, b.data); assert.equal(W.fs.batchGets, 1, 'the second order was answered from the cache'); assert.equal(puts, 1);
    store.clear();
    const st = [];
    for (let i = 0; i < 62; i++) st.push((await ownedOf('', { request: new Request('https://ascoding11.com/api/owned?uids=flood' + String(i).padStart(10, '0'), { headers: { 'CF-Connecting-IP': '203.0.113.9' } }) })).status);
    assert.equal(st.filter(s => s === 429).length, 2, 'cache misses (a new list each time) are limited per address');
  } finally { delete globalThis.caches; resetLimits(); }
});
test('owned.js: check() is batched, cached, true/false/undefined, and fails to "default look" without throwing', async () => {
  world(); seed(ALICE, { owned: { [ITEM_RARE]: 1 } });
  const calls = []; let down = false;
  const ctx = { location: { hostname: 'ascoding11.github.io' }, setTimeout, clearTimeout, Date, console,
    fetch: async (u) => { calls.push(u); if (down) throw new Error('offline'); const q = new URL(u).searchParams.get('uids');
      const r = await owned.onRequestGet({ request: new Request(u), env }); return r; } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'e63334287a3deaa3/owned.js'), 'utf8'), ctx);
  const O = ctx.BackRoomOwned; const changed = []; O.onChange(u => changed.push(u));
  assert.equal(O.check(ALICE, ITEM_RARE), undefined, 'not known yet: draw the default look');
  assert.equal(O.check(BOB, ITEM_RARE), undefined); assert.equal(O.check(CAP, ITEM_RARE), undefined);
  await new Promise(r => setTimeout(r, 150));
  assert.equal(calls.length, 1, 'three asks, one request'); assert.match(calls[0], /^https:\/\/ascoding11\.com\/api\/owned\?uids=/);
  assert.equal(changed.length, 1);
  assert.equal(O.check(ALICE, ITEM_RARE), true); assert.equal(O.check(ALICE, ITEM_RARE2), false);
  assert.equal(O.check(BOB, ITEM_RARE), false); assert.equal(O.check(CAP, ITEM_RARE2), true);
  const free = Object.keys(CATALOG.ITEMS).find(id => CATALOG.ITEMS[id][3]);
  assert.equal(O.check(BOB, free), true, 'a give item anyone may wear');
  assert.equal(calls.length, 1, 'answers are kept');
  O._reset(); down = true; resetLimits();
  assert.equal(O.check(ALICE, ITEM_RARE), undefined);
  await new Promise(r => setTimeout(r, 150));
  assert.equal(O.check(ALICE, ITEM_RARE), undefined, 'offline: still the default look, no throw');
  assert.equal(O.active(), false);
  ctx.BackRoomWallet = { PAYMENTS: { enabled: true } }; assert.equal(O.active(), true);
});

test('attack: buy + gift at once, and chest + chest at once, with money for one: exactly one goes through', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: D }); seed(BOB, {});
  W.fs.gate = 2;
  const rs = await Promise.all([call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } }),
    call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to: BOB } })]);
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 402]); assert.equal(bal(ALICE), 0); assert.ok(W.fs.aborts >= 1);
  seed(ALICE, { balance: CHEST }); W.fs.gate = 2;
  const cs = await Promise.all([1, 2].map(() => call(chest, 'POST', 'wallet/chest', { as: ALICE, body: { n: 1 } })));
  assert.deepEqual(cs.map(r => r.status).sort(), [200, 402]);
  const ok = cs.find(r => r.status === 200);
  assert.equal(bal(ALICE), ok.data.refund);
  CATALOG.PUBLIC = false;
});
test('attack: junk counts, ids and recipients are refused and cost nothing', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 5000 }); seed(BOB, {});
  for (const n of [-1, 0, 1.5, 'NaN', 1e309, 2, 100, null, {}, [1, 5], true]) {
    const r = await call(chest, 'POST', 'wallet/chest', { as: ALICE, body: { n } });
    assert.equal(r.status, 400, 'n = ' + JSON.stringify(n));
  }
  for (const what of ['', '__proto__', 'constructor', 'drop:__proto__', 'drop:constructor', 'drop:', 'draw', 'draw-1000', 'draw--1', 'draw-01', 'draw-2', { x: 1 }, 'emeralds_4000', DROP + ' ', DROP + '*', DROP + '*1', DROP + '*2', DROP + '*05', DROP + '*1e1', 'drop:boostball:__proto__', 'drop:boostball:wheels', 'drop:warzone']) {
    const r = await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what } });
    assert.equal(r.status, 400, 'what = ' + JSON.stringify(what));
  }
  for (const to of ['', 'x', '../wallets/' + BOB, [BOB], { a: 1 }, BOB + '/x']) {
    const r = await call(gift, 'POST', 'wallet/gift', { as: ALICE, body: { what: DROP, to } });
    assert.equal(r.status, 400, 'to = ' + JSON.stringify(to));
  }
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: [1, 2] })).status, 400);
  assert.equal((await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP, req: 'BAD REQ!' } })).status, 400);
  assert.equal(bal(ALICE), 5000); assert.equal(ledger(ALICE).length, 0);
  CATALOG.PUBLIC = false;
});


// ---------- Tycoon perks (tycoon-shop.js; POST /api/wallet/tycoon) ----------
const TYP = (g, id) => CATALOG.TYCOON.PASSES[g][id].price, TYQ = (id) => CATALOG.TYCOON.PRODUCTS[id].price;
test('tycoon: the catalogue matches tycoon-shop.js, in whole emeralds or whole mangos', async () => {
  assert.deepEqual(Object.keys(CATALOG.TYCOON.GAMES), ['heartwood', 'motherlode', 'gearhead']);
  assert.equal(TYP('heartwood', 'x2'), 24 * 17); assert.equal(TYQ('cash60'), 13 * 17);   // 449 and 249 Robux, 40% off: $3.36, $1.86
  for (const g of ['heartwood', 'motherlode', 'gearhead']) assert.equal(TYP(g, 'offline'), 21 * 17); assert.equal(TYP('gearhead', 'vip'), 11 * 17); assert.equal(TYP('motherlode', 'lift'), 8 * 17);   // $2.99, $1.49, $1.12 (owner decision, 24 December 2026)
  assert.equal(TYP('motherlode', 'crew1'), 89); assert.equal(TYQ('cash5'), 23);    // 99 Robux $0.74; 25 Robux $0.19: under $0.99, whole mangos
  assert.equal(TYQ('boost10'), 44);
  for (const g of Object.keys(CATALOG.TYCOON.PASSES)) for (const [id, p] of Object.entries(CATALOG.TYCOON.PASSES[g])) {
    assert.ok(Number.isInteger(p.price) && p.price > 0);
    if (p.price >= 7 * 17) assert.equal(p.price % 17, 0, g + ':' + id + ': a pass at $0.99 or more is whole emeralds');
  }
});
test('tycoon: a mango-priced product charges exactly its mangos', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 60 });
  const a = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', what: 'cash5', req: 'reqmango0001' } });
  assert.equal(a.status, 200); assert.equal(a.data.spent, 23); assert.equal(bal(ALICE), 37);
  assert.equal(a.data.kind, 'product');
  const b = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', what: 'boost10', req: 'reqmango0002' } });
  assert.equal(b.status, 402); assert.equal(bal(ALICE), 37);
  CATALOG.PUBLIC = false;
});
test('tycoon: a pass is charged once, owned, and refused the second time; shut while closed', async () => {
  world(); CATALOG.PUBLIC = false;
  seed(ALICE, { balance: 2000 });
  assert.equal((await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'x2' } })).status, 403);
  CATALOG.PUBLIC = true;
  const a = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'x2', req: 'reqaaaaaaaa1' } });
  assert.equal(a.status, 200); assert.equal(a.data.kind, 'pass'); assert.equal(a.data.spent, TYP('heartwood', 'x2'));
  assert.ok(a.data.state.owned.includes('ty:heartwood:x2'));
  assert.equal(bal(ALICE), 2000 - TYP('heartwood', 'x2'));
  const again = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'x2', req: 'reqaaaaaaaa2' } });
  assert.equal(again.status, 409); assert.equal(again.data.reason, 'owned');
  const dup = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'auto', req: 'reqaaaaaaaa1' } });
  assert.equal(dup.status, 409); assert.equal(dup.data.reason, 'duplicate');
  const other = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'motherlode', what: 'x2' } });
  assert.equal(other.status, 200, 'the same pass in another game is its own purchase');
  assert.equal(bal(ALICE), 2000 - TYP('heartwood', 'x2') - TYP('motherlode', 'x2'));
  assert.equal(ledger(ALICE).filter(l => l.kind === 'buy').length, 2);
  CATALOG.PUBLIC = false;
});
test('tycoon: products make grants, claiming removes them once, other games untouched', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 1000 });
  const a = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', what: 'cash60' } });
  const b = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', what: 'boost30' } });
  const c = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'cash15' } });
  assert.equal(a.status, 200); assert.equal(a.data.kind, 'product'); assert.match(a.data.grant.id, /^[a-z0-9]{8,40}$/);
  assert.equal(bal(ALICE), 1000 - TYQ('cash60') - TYQ('boost30') - TYQ('cash15'));
  assert.equal(c.data.state.grants.length, 3);
  const cl = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', claim: [a.data.grant.id, b.data.grant.id, c.data.grant.id] } });
  assert.equal(cl.status, 200); assert.equal(cl.data.claimed, 2, 'a claim only touches its own game');
  assert.deepEqual(cl.data.state.grants.map(g => g.k), ['cash15']);
  const cl2 = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'gearhead', claim: [a.data.grant.id] } });
  assert.equal(cl2.data.claimed, 0);
  const g = await call(wallet, 'GET', 'wallet', { as: ALICE });
  assert.deepEqual(g.data.grants.map(x => x.k), ['cash15'], 'grants survive other wallet reads and writes');
  await call(buy, 'POST', 'wallet/buy', { as: ALICE, body: { what: DROP } }).catch(() => {});
  assert.equal(doc('wallets/' + ALICE).grants.length, 1, 'a cosmetics purchase keeps the grants');
  CATALOG.PUBLIC = false;
});
test('tycoon: not enough emeralds, a backlog of grants, captains free, junk refused', async () => {
  world(); CATALOG.PUBLIC = true;
  seed(ALICE, { balance: 10 });
  const poor = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body: { game: 'heartwood', what: 'x2' } });
  assert.equal(poor.status, 402); assert.equal(poor.data.need, TYP('heartwood', 'x2') - 10); assert.equal(bal(ALICE), 10);
  seed(BOB, { balance: 100000, grants: Array.from({ length: 20 }, (_, i) => ({ id: 'waiting' + String(i).padStart(4, '0'), g: 'motherlode', k: 'cash15', t: Date.now() })) });
  const full = await call(tycoon, 'POST', 'wallet/tycoon', { as: BOB, body: { game: 'motherlode', what: 'cash15' } });
  assert.equal(full.status, 409); assert.equal(full.data.reason, 'backlog');
  assert.equal((await call(tycoon, 'POST', 'wallet/tycoon', { as: BOB, body: { game: 'heartwood', what: 'cash15' } })).status, 200, 'the backlog is per game');
  seed(CAP, { balance: 0 });
  const free = await call(tycoon, 'POST', 'wallet/tycoon', { as: CAP, body: { game: 'gearhead', what: 'vip' } });
  assert.equal(free.status, 200); assert.equal(free.data.spent, 0); assert.ok(free.data.state.owned.includes('ty:gearhead:vip'));
  assert.equal((await call(tycoon, 'POST', 'wallet/tycoon', { as: CAP, body: { game: 'gearhead', what: 'car' } })).status, 400, 'the Founder\'s Car is no pass any more: it comes out of the drops');
  for (const body of [{ game: 'nope', what: 'x2' }, { game: 'heartwood', what: 'nope' }, { game: 'heartwood', what: '__proto__' }, { game: '__proto__', what: 'x2' },
    { game: 'heartwood', what: 'lift' }, { game: 'heartwood', claim: [] }, { game: 'heartwood', claim: 'x' }, { game: 'heartwood', claim: ['BAD ID'] }, { game: { a: 1 }, what: 'x2' }]) {
    const r = await call(tycoon, 'POST', 'wallet/tycoon', { as: ALICE, body });
    assert.equal(r.status, 400, JSON.stringify(body));
  }
  assert.equal(bal(ALICE), 10);
  CATALOG.PUBLIC = false;
});

for (const [name, fn] of tests) {
  try { await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e).toString().split("\n").slice(0, 7).join('\n     ')); process.exitCode = 1; }
}
globalThis.fetch = realFetch;
console.log(passed + '/' + tests.length + ' passed');
