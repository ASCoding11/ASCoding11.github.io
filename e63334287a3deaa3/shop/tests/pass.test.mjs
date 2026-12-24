// Deepword Unlimited's server side (functions/_passes.js): what /api/checkout sells and to whom, and what the webhook gives
// and takes back, with the real Pages Functions over the fake Firestore and Stripe of fakes.mjs. Nothing real is reached.
// Run: node --test e63334287a3deaa3/shop/tests/pass.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig, plain } from './fakes.mjs';
import { OWNERS } from '../../../functions/_captains.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';
import * as checkout from '../../../functions/api/checkout.js';
import * as ownedApi from '../../../functions/api/owned.js';
import { PASSES } from '../../../functions/_passes.js';
import { resetLimits } from '../../../functions/_lib.js';

const SKU = 'deepword_unlimited', PASS = PASSES[SKU], GAME = 'https://ascoding11.com/e63334287a3deaa3/deepword/';
const ALICE = 'aliceAAAAAAAAAAAAAAAAAAAAAA1', BOB = 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', CAP = OWNERS[0];
const keys = await makeKeys(), FAKE_WH = 'wh' + 'sec_' + 'not-a-real-secret';
const env = { STRIPE_SECRET_KEY: 'sk_' + 'test_' + 'not-a-real-key', STRIPE_WEBHOOK_SECRET: FAKE_WH, FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount };
const LIVE = { ...env, STRIPE_SECRET_KEY: 'sk_' + 'live_' + 'not-a-real-key' };
const shipped = PASS.open;
let fs, st;
globalThis.fetch = (u, o) => fakeFetch(keys, fs, st)(u, o);
const doc = (p) => { const d = fs.docs.get(p); return d ? plain(d.fields) : null; };
const fresh = (isOpen) => { fs = fakeFirestore(); st = fakeStripe({}); resetLimits(); PASS.open = !!isOpen; };

async function ask(uid, e, body) {
  const request = new Request('https://ascoding11.com/api/checkout', { method: 'POST', headers: { Origin: 'https://ascoding11.com', ...(uid ? { Authorization: 'Bearer ' + await keys.token(uid) } : {}) }, body: JSON.stringify({ sku: SKU, back: GAME, ...body }) });
  const r = await checkout.onRequestPost({ request, env: e });
  return { status: r.status, data: await r.json() };
}
async function hook(type, object, e, extra) {
  const raw = JSON.stringify({ id: 'evt_' + Math.random().toString(36).slice(2), type, livemode: !/_test_/.test(e.STRIPE_SECRET_KEY), created: Math.floor(Date.now() / 1000), data: { object }, ...extra });
  const r = await webhook.onRequestPost({ request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripeSig(raw, FAKE_WH) }, body: raw }), env: e });
  return { status: r.status, data: await r.json() };
}
// The finished Checkout Stripe would send for the newest session our server made.
function paid(n) {
  const s = st.sessions[st.sessions.length - 1], p = s.params;
  const o = { id: s.id + (n || ''), mode: p.mode, payment_status: 'paid', amount_total: Number(p['line_items[0][price_data][unit_amount]']), currency: p['line_items[0][price_data][currency]'],
    metadata: { uid: p['metadata[uid]'], sku: p['metadata[sku]'] }, payment_intent: 'pi_' + s.id.replace(/\W/g, '') + (n || ''), customer_details: { email: 'a@example.invalid' } };
  st.paid.push(o); return o;
}

const tests = [
  ['the two switches and the two prices agree', async () => {
    const src = readFileSync(new URL('../../deepword/pass.js', import.meta.url), 'utf8');
    assert.equal(/var OPEN = (true|false);/.exec(src)[1], String(shipped), 'OPEN in deepword/pass.js and deepword_unlimited.open in functions/_passes.js must be flipped together');
    assert.equal(/PRICE = '\$([\d.]+)'/.exec(src)[1], (PASS.cents / 100).toFixed(2));
    assert.equal(/SKU = '(\w+)'/.exec(src)[1], SKU);
  }],
  ['checkout: closed to players, open to captains; open to players only with a live key', async () => {
    fresh(false);
    assert.equal((await ask(null, env)).status, 401);
    assert.equal((await ask(ALICE, env)).status, 403); assert.equal((await ask(ALICE, LIVE)).status, 403);
    assert.equal((await ask(CAP, env)).status, 200);
    fresh(true);
    const t = await ask(ALICE, env); assert.equal(t.status, 403, 'a test card is free, so players can\'t use one'); assert.equal(t.data.reason, 'closed');
    assert.equal((await ask(ALICE, LIVE)).status, 200);
    const p = st.sessions[0].params;
    assert.equal(p.mode, 'payment'); assert.equal(p['line_items[0][price_data][unit_amount]'], '399'); assert.equal(p['line_items[0][price_data][currency]'], 'usd');
    assert.equal(p['line_items[0][price_data][product_data][name]'], 'Deepword Unlimited'); assert.equal(p['metadata[uid]'], ALICE); assert.equal(p['metadata[kind]'], undefined);
    assert.match(p.success_url, /purchase=success&sku=deepword_unlimited/); assert.match(p['custom_text[submit][message]'], /Paid once/);
    // The rest of the shop stays shut while its own switch is off.
    assert.equal((await ask(ALICE, LIVE, { sku: 'emeralds_7' })).status, 403); assert.equal((await ask(ALICE, LIVE, { sku: 'boostball_flame' })).status, 403);
    assert.equal((await ask(ALICE, LIVE, { back: 'https://example.com/' })).status, 400);
  }],
  ['webhook: gives the pass once, to the payer only; a full refund and a chargeback take it back', async () => {
    fresh(true);
    await ask(ALICE, LIVE); const s = paid();
    assert.equal((await hook('checkout.session.completed', s, LIVE)).data.granted, SKU);
    assert.equal((await hook('checkout.session.completed', s, LIVE)).data.already, true);
    assert.ok(doc('entitlements/' + ALICE).items[SKU]); assert.equal(doc('entitlements/' + BOB), null);
    assert.equal(doc('orders/' + s.id).amount, 399);
    assert.equal((await ask(ALICE, LIVE)).data.owned, true, 'never sold twice');
    const pub = await (await ownedApi.onRequestGet({ request: new Request('https://ascoding11.com/api/owned?uids=' + ALICE), env: LIVE })).json();
    assert.ok(pub.players[ALICE].includes(SKU));
    await hook('charge.refunded', { payment_intent: s.payment_intent, amount: 399, amount_refunded: 399 }, LIVE);
    assert.equal(doc('entitlements/' + ALICE).items[SKU], undefined); assert.equal(doc('orders/' + s.id).status, 'refunded');
    await ask(ALICE, LIVE); const s2 = paid('b');
    await hook('checkout.session.completed', s2, LIVE); assert.ok(doc('entitlements/' + ALICE).items[SKU]);
    await hook('charge.dispute.created', { payment_intent: s2.payment_intent, status: 'needs_response' }, LIVE);
    assert.equal(doc('entitlements/' + ALICE).items[SKU], undefined);
    // A test payment sent while the live key is set gives nothing.
    await ask(BOB, LIVE); assert.ok((await hook('checkout.session.completed', paid('c'), LIVE, { livemode: false })).data.unclaimed);
    assert.equal(doc('entitlements/' + BOB), null);
  }]
];
for (const [name, fn] of tests) await test(name, fn);
