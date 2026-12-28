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
import { CATALOG } from '../../../functions/_wallet.js';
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
const fresh = (isOpen) => { fs = fakeFirestore(); st = fakeStripe({}); resetLimits(); PASS.open = !!isOpen; CATALOG.PUBLIC = false; };   // the emerald shop's own switch is off here, whichever way the repo has it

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
  ['checkout in Spanish: Stripe\'s page is too, and changing language closes the page left open', async () => {
    fresh(true);
    const en = (await ask(ALICE, LIVE)).data.url, es = (await ask(ALICE, LIVE, { lang: 'es' })).data.url;
    assert.notEqual(es, en); assert.equal(st.sessions[0].status, 'expired', 'never two pages to pay on'); assert.equal(st.sessions.length, 2);
    const p = st.sessions[1].params;
    assert.equal(p.locale, 'es-419'); assert.match(p['custom_text[submit][message]'], /^Un solo pago, no es una suscripción\. Todas las ventas son definitivas\. No hay reembolsos\./);
    assert.equal(p['line_items[0][price_data][product_data][description]'], PASS.aboutEs); assert.equal(p['line_items[0][price_data][unit_amount]'], '399');
    assert.equal((await ask(ALICE, LIVE, { lang: 'es' })).data.url, es, 'the same page while it is open');
    assert.ok(!('locale' in st.sessions[0].params));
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
    assert.deepEqual(pub.players[ALICE], [], 'who paid for a pass is nobody else\'s to look up');
    await hook('charge.refunded', { payment_intent: s.payment_intent, amount: 399, amount_refunded: 399 }, LIVE);
    assert.equal(doc('entitlements/' + ALICE).items[SKU], undefined); assert.equal(doc('orders/' + s.id).status, 'refunded');
    await ask(ALICE, LIVE); const s2 = paid('b');
    await hook('checkout.session.completed', s2, LIVE); assert.ok(doc('entitlements/' + ALICE).items[SKU]);
    await hook('charge.dispute.created', { payment_intent: s2.payment_intent, status: 'needs_response' }, LIVE);
    assert.equal(doc('entitlements/' + ALICE).items[SKU], undefined);
    // A test payment sent while the live key is set gives nothing.
    await ask(BOB, LIVE); assert.ok((await hook('checkout.session.completed', paid('c'), LIVE, { livemode: false })).data.unclaimed);
    assert.equal((doc('entitlements/' + BOB) || {}).items, undefined);
  }],
  ['paid for twice: refunding either payment keeps the pass, refunding both takes it', async () => {
    const refund = (s, part) => hook('charge.refunded', { payment_intent: s.payment_intent, amount: 399, amount_refunded: part || 399 }, LIVE);
    const dispute = (s, type, status) => hook('charge.dispute.' + type, { payment_intent: s.payment_intent, status }, LIVE);
    const has = () => !!((doc('entitlements/' + ALICE) || {}).items || {})[SKU], status = (s) => doc('orders/' + s.id).status;
    async function twice() {
      fresh(true);
      await ask(ALICE, LIVE); const a = paid('a'), b = paid('b');
      assert.equal((await hook('checkout.session.completed', a, LIVE)).data.granted, SKU);
      assert.equal((await hook('checkout.session.completed', b, LIVE)).data.duplicate, SKU);
      assert.equal(status(b), 'duplicate');
      return [a, b];
    }
    for (const first of [0, 1]) {
      const two = await twice(), x = two[first], y = two[1 - first];
      await refund(x); await refund(x);
      assert.ok(has(), 'the other payment still stands'); assert.equal(status(x), 'refunded');
      assert.equal(status(y), 'credited', 'and is no longer one to refund');
      await refund(y); assert.ok(!has(), 'both refunded'); assert.equal(status(y), 'refunded');
    }
    // A chargeback on the first: kept while it is open, and once it is won there are two payments again.
    let [a, b] = await twice();
    await dispute(a, 'created', 'needs_response'); assert.ok(has()); assert.equal(status(a), 'disputed'); assert.equal(status(b), 'credited');
    await dispute(a, 'closed', 'won'); assert.ok(has()); assert.equal(status(a), 'duplicate');
    await refund(b); assert.ok(has()); await refund(a); assert.ok(!has());
    // Part of a refund changes nothing, and one that arrives before its payment never gives or takes anything.
    [a, b] = await twice(); await refund(b, 100); assert.equal(status(b), 'duplicate'); await refund(a); assert.ok(has());
    const c = paid('c'); await refund(c); assert.ok(has()); assert.equal((await hook('checkout.session.completed', c, LIVE)).data.already, true); assert.ok(has());
    // The pass came from before payments were kept (or an owner gave it): a second payment refunded leaves it, and
    // refunding the first one too takes it.
    [a, b] = await twice();
    delete fs.docs.get('entitlements/' + ALICE).fields.paid;
    fs.docs.delete('orders/' + b.id);
    await hook('checkout.session.completed', b, LIVE); assert.equal(status(b), 'duplicate');
    await refund(b); assert.ok(has()); await refund(a); assert.ok(!has());
  }],
  ['one payment page at a time: asking again goes back to it, so two tabs can\'t both be paid', async () => {
    fresh(true);
    const open = () => st.sessions.filter(s => s.status === 'open').length, last = () => st.sessions[st.sessions.length - 1];
    // Cancelled, a declined card, the tab closed, or a second tab: the page is still open, and is the one they get.
    const one = await ask(ALICE, LIVE), two = await ask(ALICE, LIVE);
    assert.equal(one.status, 200); assert.equal(two.data.url, one.data.url); assert.equal(st.sessions.length, 1);
    const bobs = await ask(BOB, LIVE); assert.notEqual(bobs.data.url, one.data.url, 'each player has their own');
    // Another return page or another price: a new page, and the old one is closed first.
    const moved = await ask(ALICE, LIVE, { back: GAME + '?unlimited=preview' });
    assert.notEqual(moved.data.url, one.data.url); assert.equal(st.sessions[0].status, 'expired'); assert.equal(open(), 2);
    const cents = PASS.cents;
    try { PASS.cents = 299; const cheaper = await ask(ALICE, LIVE); assert.notEqual(cheaper.data.url, moved.data.url); assert.equal(last().params['line_items[0][price_data][unit_amount]'], '299'); assert.equal(open(), 2); }
    finally { PASS.cents = cents; }
    // The page ran out (Stripe closes one after a day), or Stripe doesn't know it: a new one.
    last().status = 'expired'; assert.equal((await ask(ALICE, LIVE)).status, 200); assert.equal(open(), 2);
    st.sessions.splice(st.sessions.indexOf(last()), 1); st.sessions.push({ id: 'cs_test_x', status: 'expired', params: {} });
    assert.equal((await ask(ALICE, LIVE)).status, 200);
    // Stripe can't say how the page stands: nothing new is opened.
    const n = st.sessions.length; st.down = true; assert.equal((await ask(ALICE, LIVE)).status, 502); st.down = false; assert.equal(st.sessions.length, n);
    // Paid, and the webhook hasn't come yet: they are told so and no page opens. Then it comes, and they own it.
    const s = last(), done = paid(); Object.assign(s, { status: 'complete', payment_status: 'paid' });
    let r = await ask(ALICE, LIVE); assert.equal(r.status, 409); assert.equal(r.data.reason, 'paid'); assert.ok(!r.data.owned); assert.equal(st.sessions.length, n);
    assert.equal((await hook('checkout.session.completed', done, LIVE)).data.granted, SKU);
    r = await ask(ALICE, LIVE); assert.equal(r.status, 409); assert.equal(r.data.owned, true);
    assert.ok(doc('entitlements/' + ALICE).open[SKU], 'giving the pass leaves the rest of the record alone');
    // Refunded: they may buy it again.
    await hook('charge.refunded', { payment_intent: done.payment_intent, amount: 399, amount_refunded: 399 }, LIVE);
    r = await ask(ALICE, LIVE); assert.equal(r.status, 200); assert.equal(st.sessions.length, n + 1);
    assert.equal((await hook('checkout.session.completed', paid(), LIVE)).data.granted, SKU);
  }],
  ['a payment page that was paid but credited nobody never leads to paying again; a failed bank payment does', async () => {
    fresh(true); await ask(ALICE, LIVE);
    const done = paid(); Object.assign(st.sessions[0], { status: 'complete', payment_status: 'paid' });
    assert.ok((await hook('checkout.session.completed', done, LIVE, { livemode: false })).data.unclaimed);
    assert.equal((await ask(ALICE, LIVE)).data.reason, 'paid');
    const back = { payment_intent: done.payment_intent, amount: 399 };
    await hook('charge.refunded', { ...back, amount_refunded: 100 }, LIVE); assert.equal((await ask(ALICE, LIVE)).data.reason, 'paid', 'only part of it given back');
    await hook('charge.refunded', { ...back, amount_refunded: 399 }, LIVE); assert.equal(doc('orders/' + done.id).status, 'unclaimed');
    assert.equal((await ask(ALICE, LIVE)).status, 200, 'refunded, so they may buy it');
    fresh(true); await ask(ALICE, LIVE);
    Object.assign(st.sessions[0], { status: 'complete', payment_status: 'unpaid', payment_intent: 'pi_bank' });
    st.intents.pi_bank = { status: 'processing' }; assert.equal((await ask(ALICE, LIVE)).data.reason, 'paid');
    st.intents.pi_bank = { status: 'requires_payment_method' }; assert.equal((await ask(ALICE, LIVE)).status, 200);
  }],
  ['Buy pressed twice at the same moment: one page stays open and both presses get it', async () => {
    for (let i = 0; i < 5; i++) {
      fresh(true); fs.gate = 2;
      const [a, b] = await Promise.all([ask(ALICE, LIVE), ask(ALICE, LIVE)]);
      assert.equal(a.status, 200); assert.equal(b.status, 200); assert.equal(a.data.url, b.data.url);
      assert.deepEqual(st.sessions.map(s => s.status).sort(), ['expired', 'open']);
      assert.equal(a.data.url, st.sessions.find(s => s.status === 'open').url);
    }
  }]
];
for (const [name, fn] of tests) await test(name, fn);
