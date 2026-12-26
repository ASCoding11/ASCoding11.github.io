// The Marketplace's server side (functions/_market.js) and what the Stripe webhook does with its payments, with fetch
// faked (fakes.mjs): no real Stripe, Firestore or Google is ever called.
// Run from the repo root:   node e63334287a3deaa3/shop/tests/market.test.mjs
import assert from 'node:assert/strict';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig, plain } from './fakes.mjs';
import { handle, resetBoard, split } from '../../../functions/_market.js';
import { encFields } from '../../../functions/_wallet.js';
import { resetLimits } from '../../../functions/_lib.js';
import { OWNERS } from '../../../functions/_captains.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';

const keys = await makeKeys();
const WH = 'wh' + 'sec_' + 'not-a-real-secret';
const env = { STRIPE_SECRET_KEY: 'sk_' + 'live_' + 'not-a-real-key', STRIPE_WEBHOOK_SECRET: WH, FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, MARKET_FEE_PERCENT: '10' };
const TEST_ENV = Object.assign({}, env, { STRIPE_SECRET_KEY: 'sk_' + 'test_' + 'not-a-real-key' });
const SELLER = 'sellerAAAAAAAAAAAAAAAAAAAAA1', BUYER = 'buyerBBBBBBBBBBBBBBBBBBBBBB2', OTHER = 'otherCCCCCCCCCCCCCCCCCCCCCC3', OWNER = OWNERS[0];
let fs, st;
globalThis.fetch = (u, o) => fakeFetch(keys, fs, st)(u, o);
function world() {
  resetLimits(); resetBoard();
  fs = fakeFirestore(); st = fakeStripe({});
  st.accounts.acct_1 = { id: 'acct_1', capabilities: { transfers: 'active' }, payouts_enabled: true };
  fs.docs.set('marketSellers/' + SELLER, { fields: encFields({ acct: 'acct_1', ready: true }), v: 1 });
}
const row = (p) => { const d = fs.docs.get(p); return d ? plain(d.fields) : null; };
async function call(action, as, body, opts) {
  opts = opts || {};
  const [name, q] = action.split('?'), h = { Origin: 'https://ascoding11.com', 'CF-Connecting-IP': opts.ip || '203.0.113.5' };
  if (as) h.Authorization = 'Bearer ' + (keys.cache = keys.cache || {}, keys.cache[as] = keys.cache[as] || await keys.token(as));
  const r = await handle(new Request('https://ascoding11.com/api/market/' + name + (q ? '?' + q : ''), { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }), opts.env || env, name);
  return { status: r.status, data: await r.json().catch(() => null) };
}
const PIC = '/9j/' + 'A'.repeat(40);
const ITEM = { title: 'Desk lamp', desc: 'Works fine', price: 2000, cat: 'home', cond: 'good', area: 'Princeton', contact: 'text 555', photos: [PIC] };
async function ok(p) { const r = await p; assert.equal(r.status, 200, JSON.stringify(r)); return r.data; }
// A listing the buyer has agreed to buy at the asking price.
async function deal(price) {
  const { id } = await ok(call('create', SELLER, Object.assign({}, ITEM, { price: price || 2000 })));
  const o = await ok(call('offer', BUYER, { listing: id, amount: price || 2000 }));
  assert.equal(o.status, 'accepted');
  return { id, offer: o.id };
}
const BACK = 'https://ascoding11.com/marketplace/';
async function hook(type, object, created, e) {
  const raw = JSON.stringify({ id: 'evt', type, created: created || Math.floor(Date.now() / 1000), livemode: (e || env) === env, data: { object } });
  const r = await webhook.onRequestPost({ env: e || env, request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', body: raw, headers: { 'Stripe-Signature': await stripeSig(raw, WH) } }) });
  return { status: r.status, data: await r.json() };
}
// Stripe's side of a finished payment: the session, the charge and its transfer to the seller.
function finish(cs, n) {
  const p = cs.params, amount = Number(p['line_items[0][price_data][unit_amount]']), meta = {};
  for (const k of ['kind', 'offer', 'listing', 'uid']) meta[k] = p['metadata[' + k + ']'];
  cs.status = 'complete';
  const s = { id: cs.id, mode: 'payment', payment_status: 'paid', payment_intent: 'pi_' + n, amount_total: amount, currency: 'usd', metadata: meta };
  st.paid.push(s);
  st.charges['ch_' + n] = { id: 'ch_' + n, amount, transfer: { id: 'tr_' + n, amount, amount_reversed: 0, reversals: { data: [] } } };
  return s;
}
async function sale(price) {
  const d = await deal(price);
  await ok(call('pay', BUYER, { offer: d.offer, back: BACK }));
  const s = finish(st.sessions[st.sessions.length - 1], 1);
  assert.equal((await hook('checkout.session.completed', s)).status, 200);
  assert.equal(row('marketOffers/' + d.offer).status, 'paid');
  return d;
}
const dispute = (status, amount, id) => ({ id: id || 'dp_1', object: 'dispute', charge: 'ch_1', payment_intent: 'pi_1', amount: amount || 2000, status });

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('a sale: agreed, paid, and only then does each side see the other', async () => {
  const { id, offer } = await deal();
  assert.equal((await ok(call('mine', BUYER))).buying[0].other, null);
  await ok(call('pay', BUYER, { offer, back: BACK }));
  const p = st.sessions[0].params;
  assert.equal(p['payment_intent_data[transfer_data][destination]'], 'acct_1');
  assert.equal(p['payment_intent_data[application_fee_amount]'], String(split(2000, 10).fee));
  await hook('checkout.session.completed', finish(st.sessions[0], 1));
  const b = (await ok(call('mine', BUYER))).buying[0];
  assert.equal(b.status, 'paid'); assert.equal(b.other.contact, 'text 555'); assert.equal(b.money, null);
  assert.equal(row('marketListings/' + id).status, 'sold');
});

test('test cards: with a Stripe test key only captains can pay, and nobody else is marked paid', async () => {
  const { offer } = await deal();
  const r = await call('pay', BUYER, { offer, back: BACK }, { env: TEST_ENV });
  assert.equal(r.status, 403); assert.equal(st.sessions.length, 0);
  assert.equal((await ok(call('mine', BUYER, null, { env: TEST_ENV }))).config.paying, false);
  assert.equal((await ok(call('mine', OWNER, null, { env: TEST_ENV }))).config.paying, true);
  assert.equal((await ok(call('listings', '', null))).config.paying, true);
  // A test payment that was started before this check existed.
  const s = { id: 'cs_old', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_9', amount_total: 2000, metadata: { kind: 'market', offer, uid: BUYER } };
  assert.equal((await hook('checkout.session.completed', s, 0, TEST_ENV)).data.unclaimed, 'test payment');
  assert.equal(row('marketOffers/' + offer).status, 'accepted'); assert.equal(row('orders/cs_old').status, 'unclaimed');
});

test('pressing Pay again goes back to the same Stripe page, or to a new one once that has run out', async () => {
  const { offer } = await deal();
  const a = await ok(call('pay', BUYER, { offer, back: BACK })), b = await ok(call('pay', BUYER, { offer, back: BACK }));
  assert.equal(a.url, b.url); assert.equal(st.sessions.length, 1);
  st.sessions[0].status = 'expired';
  assert.notEqual((await ok(call('pay', BUYER, { offer, back: BACK }))).url, a.url);
  st.sessions[1].status = 'complete';
  assert.equal((await call('pay', BUYER, { offer, back: BACK })).status, 409);
  assert.equal(st.sessions.length, 2);
});

test('Pay pressed twice at once leaves one page open', async () => {
  const { offer } = await deal();
  const r = await Promise.all([1, 2].map(() => call('pay', BUYER, { offer, back: BACK })));
  // Whichever way the two land (the second is told to refresh, or gets the first one's page), only one page can be paid.
  const open = st.sessions.filter(s => s.status === 'open'), got = r.filter(x => x.status === 200);
  assert.equal(open.length, 1);
  assert.ok(got.length >= 1 && r.every(x => x.status === 200 || x.status === 409), JSON.stringify(r));
  for (const x of got) assert.equal(x.data.url, open[0].url);
});

test('a second payment for the same deal is recorded and flagged for the owners, not lost', async () => {
  const { offer } = await sale();
  const again = { id: 'cs_two', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_2', amount_total: 2000, metadata: { kind: 'market', offer, uid: BUYER } };
  assert.equal((await hook('checkout.session.completed', again)).data.unclaimed, 'paid twice');
  assert.equal(row('orders/cs_two').reason, 'paid twice');
  const look = (await ok(call('mine', OWNER))).look;
  assert.deepEqual(look.deals.map(d => [d.flag, d.pi]), [['twice', 'pi_2']]);
  // Refunding that one changes nothing on the deal.
  st.paid.push(again);
  await hook('charge.refunded', { id: 'ch_2', payment_intent: 'pi_2', amount: 2000, amount_refunded: 2000 });
  assert.equal(row('marketOffers/' + offer).money, undefined);
});

test('the same Stripe event twice changes nothing', async () => {
  const { offer } = await sale(), before = JSON.stringify(row('marketOffers/' + offer));
  await hook('checkout.session.completed', st.paid[0]);
  assert.equal(JSON.stringify(row('marketOffers/' + offer)), before); assert.equal(row('orders/' + st.paid[0].id), null);
});

test('a refund shows on both sides, and takes nothing from the seller by itself', async () => {
  const { offer } = await sale();
  const refund = n => hook('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', amount: 2000, amount_refunded: n });
  await refund(500);
  assert.deepEqual((await ok(call('mine', BUYER))).buying[0].money, { refunded: 500, dispute: '', back: 0 });
  await refund(2000); await refund(500);   // the older event arrives late
  assert.equal((await ok(call('mine', SELLER))).incoming[0].money.refunded, 2000);
  assert.equal(row('marketOffers/' + offer).status, 'paid'); assert.equal(st.reversals.length, 0);
  assert.equal((await ok(call('mine', OWNER))).look.deals.length, 0);
});

test('a dispute: flagged while it is open, and what the seller was paid is taken back once it is lost', async () => {
  const { offer } = await sale();
  await hook('charge.dispute.created', dispute('needs_response'), 1000);
  assert.equal((await ok(call('mine', SELLER))).incoming[0].money.dispute, 'open');
  assert.deepEqual((await ok(call('mine', OWNER))).look.deals.map(d => [d.flag, d.pi]), [['dispute', 'pi_1']]);
  assert.equal(st.reversals.length, 0);
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).data.back, 2000);
  assert.deepEqual(st.reversals.map(r => [r.amount, r.fee, r.metadata.dispute]), [[2000, 'true', 'dp_1']]);
  assert.deepEqual((await ok(call('mine', SELLER))).incoming[0].money, { refunded: 0, dispute: 'lost', back: 2000 });
  assert.equal((await ok(call('mine', OWNER))).look.deals.length, 0);
  // Events again, late and out of order.
  await hook('charge.dispute.closed', dispute('lost'), 2000); await hook('charge.dispute.created', dispute('needs_response'), 1000);
  assert.equal(st.reversals.length, 1); assert.equal(row('marketOffers/' + offer).disputes.dp_1.status, 'lost');
});

test('a dispute that is won, or was only a question from the bank, takes nothing', async () => {
  for (const end of ['won', 'warning_closed']) {
    world(); await sale();
    await hook('charge.dispute.created', dispute('needs_response'), 1000);
    await hook('charge.dispute.closed', dispute(end), 2000);
    assert.equal((await ok(call('mine', SELLER))).incoming[0].money.dispute, 'won');
    assert.equal((await ok(call('mine', OWNER))).look.deals.length, 0); assert.equal(st.reversals.length, 0);
  }
});

test('a seller with no money left: Stripe is asked to try again, the owners see it, and it is never taken twice', async () => {
  const { offer } = await sale();
  st.sellerBroke = true;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).status, 500);
  assert.equal((await ok(call('mine', OWNER))).look.deals[0].flag, 'owed');
  st.sellerBroke = false;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).data.back, 2000);
  assert.equal((await ok(call('mine', OWNER))).look.deals.length, 0);
  // Taken, but noting it failed: the next try finds the reversal by the dispute's id.
  const d = fs.docs.get('marketOffers/' + offer), m = plain(d.fields).disputes; delete m.dp_1.back; d.fields.disputes = encFields({ m }).m;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).data.back, 2000);
  assert.equal(st.reversals.length, 1);
});

test('an owner can let it go, and then the retries stop', async () => {
  const { offer } = await sale();
  st.sellerBroke = true;
  await hook('charge.dispute.closed', dispute('lost'), 2000);
  const owed = { offer, flag: 'owed', key: 'dp_1' };
  assert.equal((await call('settled', SELLER, owed)).status, 403);
  assert.equal((await call('settled', OWNER, Object.assign({}, owed, { flag: 'dispute' }))).status, 409);   // their page still showed it as open
  await ok(call('settled', OWNER, owed));
  st.sellerBroke = false;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).status, 200);
  assert.equal(st.reversals.length, 0); assert.equal((await call('settled', OWNER, owed)).status, 409);
});

test('two disputes on one payment are each taken back', async () => {
  await sale();
  await hook('charge.dispute.closed', dispute('lost', 800, 'dp_1'), 2000);
  assert.equal((await hook('charge.dispute.closed', dispute('lost', 1200, 'dp_2'), 3000)).data.back, 1200);
  assert.equal((await ok(call('mine', SELLER))).incoming[0].money.back, 2000);
});

test('a lost dispute on the second payment for a deal is taken back too', async () => {
  const { offer } = await sale();
  const again = { id: 'cs_two', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_2', amount_total: 2000, metadata: { kind: 'market', offer, uid: BUYER } };
  st.paid.push(again); st.charges.ch_2 = { id: 'ch_2', amount: 2000, transfer: { id: 'tr_2', amount: 2000, amount_reversed: 0, reversals: { data: [] } } };
  await hook('checkout.session.completed', again);
  const dp = s => ({ id: 'dp_2', charge: 'ch_2', payment_intent: 'pi_2', amount: 2000, status: s });
  await hook('charge.dispute.created', dp('needs_response'), 1000);
  assert.deepEqual((await ok(call('mine', OWNER))).look.deals.map(d => [d.flag, d.pi]), [['dispute', 'pi_2'], ['twice', 'pi_2']]);
  assert.equal((await hook('charge.dispute.closed', dp('lost'), 2000)).data.back, 2000);
  assert.equal(st.charges.ch_2.transfer.amount_reversed, 2000);
  assert.equal((await ok(call('mine', BUYER))).buying[0].money, null);   // the payment that counted still stands
});

test('one thing to look at never hides another', async () => {
  const { id, offer } = await sale();
  await hook('checkout.session.completed', { id: 'cs_two', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_2', amount_total: 2000, metadata: { kind: 'market', offer, uid: BUYER } });
  await ok(call('report', BUYER, { id, reason: 'Broken' }));
  await hook('charge.dispute.created', dispute('needs_response'), 1000);
  const flags = async () => (await ok(call('mine', OWNER))).look.deals.map(d => d.flag);
  assert.deepEqual(await flags(), ['dispute', 'twice', 'report']);
  await hook('charge.dispute.closed', dispute('won'), 2000);
  assert.deepEqual(await flags(), ['twice', 'report']);
  await ok(call('settled', OWNER, { offer, flag: 'report', key: 'report' })); await ok(call('settled', OWNER, { offer, flag: 'twice', key: 'twice' }));
  assert.deepEqual(await flags(), []); assert.equal(row('marketOffers/' + offer).look, false);
});

test('a dispute that was dealt with comes back up only if it is lost and the money is still owed', async () => {
  const { offer } = await sale(), flags = async () => (await ok(call('mine', OWNER))).look.deals.map(d => d.flag);
  await hook('charge.dispute.created', dispute('needs_response'), 1000);
  await ok(call('settled', OWNER, { offer, flag: 'dispute', key: 'dp_1' }));
  assert.deepEqual(await flags(), []);
  st.sellerBroke = true; await hook('charge.dispute.closed', dispute('lost'), 2000);
  assert.deepEqual(await flags(), ['owed']);
});

test('if Stripe can’t say how the first payment page stands, no second one is opened', async () => {
  const { offer } = await deal();
  await ok(call('pay', BUYER, { offer, back: BACK }));
  st.down = true; assert.equal((await call('pay', BUYER, { offer, back: BACK })).status, 502);
  st.down = false; assert.equal(st.sessions.length, 1);
  st.sessions.length = 0;   // a page Stripe has never heard of (its key was swapped for another account's)
  await ok(call('pay', BUYER, { offer, back: BACK })); assert.equal(st.sessions.length, 1);
});

test('a bank payment that failed later can be tried again, one that is on its way can’t', async () => {
  const { offer } = await deal();
  await ok(call('pay', BUYER, { offer, back: BACK }));
  Object.assign(st.sessions[0], { status: 'complete', payment_status: 'unpaid', payment_intent: 'pi_1' });
  st.intents.pi_1 = { status: 'processing' };
  assert.equal((await call('pay', BUYER, { offer, back: BACK })).status, 409);
  st.intents.pi_1.status = 'requires_payment_method';
  await ok(call('pay', BUYER, { offer, back: BACK })); assert.equal(st.sessions.length, 2);
});

test('people writing at the same moment: tried again, and never reported as a change', async () => {
  fs.busy = 3;
  await ok(call('create', SELLER, ITEM));
  fs.busy = 9;
  assert.equal((await call('create', SELLER, ITEM)).status, 503);
});

test('only what is left with the seller is taken: part of it disputed, or reversed by hand before', async () => {
  await sale();
  assert.equal((await hook('charge.dispute.closed', dispute('lost', 800), 2000)).data.back, 800);
  world(); await sale();
  st.charges.ch_1.transfer.amount_reversed = 1500;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).data.back, 500);
  world(); await sale();
  st.charges.ch_1.transfer.amount_reversed = 2000;
  assert.equal((await hook('charge.dispute.closed', dispute('lost'), 2000)).data.back, 0); assert.equal(st.reversals.length, 0);
});

test('a dispute that arrives before the payment was noted is asked for again', async () => {
  const { offer } = await deal();
  await ok(call('pay', BUYER, { offer, back: BACK }));
  const s = finish(st.sessions[0], 1);
  assert.equal((await hook('charge.dispute.created', dispute('needs_response'), 1000)).status, 500);
  await hook('checkout.session.completed', s);
  assert.equal((await hook('charge.dispute.created', dispute('needs_response'), 1000)).status, 200);
});

test('reports: three hide a listing, an owner sees why and can put it back, and it takes three new ones to hide it again', async () => {
  const { id } = await ok(call('create', SELLER, ITEM));
  const rep = (n, reason) => ok(call('report', 'reporter' + n + 'DDDDDDDDDDDDDDDDDDD', { id, reason }));
  await rep(1, 'looks fake'); await rep(1, 'again'); await rep(2, '');
  assert.equal(row('marketListings/' + id).status, 'active');
  await rep(3, 'stolen');
  assert.equal(row('marketListings/' + id).status, 'hidden');
  assert.equal((await ok(call('mine', SELLER))).look, null);
  const h = (await ok(call('mine', OWNER))).look.hidden;
  assert.deepEqual(h.map(x => [x.id, x.why]), [[id, ['looks fake', 'stolen']]]);
  assert.equal((await call('restore', SELLER, { id })).status, 403);
  await ok(call('restore', OWNER, { id }));
  await rep(4); await rep(5);
  assert.equal(row('marketListings/' + id).status, 'active');
  await rep(6);
  assert.equal(row('marketListings/' + id).status, 'hidden');
});

test('a buyer who reports what they paid for reaches the owners straight away', async () => {
  const { id, offer } = await deal();
  await ok(call('report', BUYER, { id, reason: 'Is this real?' }));   // before paying: only a report
  await ok(call('pay', BUYER, { offer, back: BACK }));
  await hook('checkout.session.completed', finish(st.sessions[0], 1));
  await ok(call('report', OTHER, { id, reason: 'nosy' }));
  assert.equal((await ok(call('mine', OWNER))).look.deals.length, 0);
  await ok(call('report', BUYER, { id, reason: 'It never came' }));
  assert.deepEqual((await ok(call('mine', OWNER))).look.deals.map(d => [d.flag, d.pi, d.why]), [['report', 'pi_1', 'It never came']]);
});

test('the list of what is for sale is read once, and again after any change', async () => {
  const { id } = await ok(call('create', SELLER, ITEM));
  const asked = () => fs.queries.filter(q => q === 'marketListings.status').length;
  for (let i = 0; i < 5; i++) assert.equal((await ok(call('listings'))).listings.length, 1);
  assert.equal(asked(), 1);
  assert.equal((await ok(call('listings', SELLER))).listings[0].mine, true);   // the copy is shared, "mine" isn't
  assert.equal((await ok(call('listings', BUYER))).listings[0].mine, false);
  await ok(call('offer', BUYER, { listing: id, amount: 1500 }));
  assert.equal((await ok(call('listings'))).listings[0].top, 1500);
  await ok(call('edit', SELLER, Object.assign({}, ITEM, { id, title: 'Tall desk lamp' })));
  assert.equal((await ok(call('listings'))).listings[0].title, 'Tall desk lamp');
  await ok(call('remove', SELLER, { id }));
  assert.equal((await ok(call('listings'))).listings.length, 0);
  assert.equal(asked(), 4);
});

test('a listing from before the explicit-words rule is still checked, and the list is only kept once it has been', async () => {
  const { id } = await ok(call('create', SELLER, ITEM));
  const d = fs.docs.get('marketListings/' + id); delete d.fields.chk;
  assert.equal((await ok(call('listings'))).listings.length, 1);
  assert.ok(row('marketListings/' + id).chk);
  await ok(call('listings')); await ok(call('listings'));
  assert.equal(fs.queries.filter(q => q === 'marketListings.status').length, 2);
});

test('a street address is refused as the rough area, and one already up is hidden from everyone but its seller', async () => {
  for (const area of ['12 Example St 10001', '4b Sample Avenue', '250 W Sample Rd, Princeton']) {
    const r = await call('create', SELLER, Object.assign({}, ITEM, { area }));
    assert.equal(r.status, 400, area); assert.match(r.data.error, /street address/);
  }
  for (const area of ['Princeton', 'Chelsea, near 10th Ave and 25th St', '5 min from Nassau St', 'PS 11', 'Avenues New York'])
    await ok(call('create', SELLER, Object.assign({}, ITEM, { area })));
  const { id } = await ok(call('create', SELLER, ITEM));
  assert.equal((await call('edit', SELLER, Object.assign({}, ITEM, { id, area: '12 Example St' }))).status, 400);
  // posted before the rule: still up, but only its seller sees where
  fs.docs.get('marketListings/' + id).fields.area = { stringValue: '12 Example St 10001' };
  resetBoard();
  assert.equal((await ok(call('listings'))).listings.find(l => l.id === id).area, 'Area hidden');
  assert.equal((await ok(call('listing?id=' + id, BUYER))).listing.area, 'Area hidden');
  assert.equal((await ok(call('listing?id=' + id, SELLER))).listing.area, '12 Example St 10001');
  await ok(call('offer', BUYER, { listing: id, amount: 1500 }));
  assert.equal((await ok(call('mine', BUYER))).buying[0].item.area, 'Area hidden');
});

test('limits: calls a minute, listings a day, and the size of what is sent', async () => {
  const now = Date.now, at = now(); Date.now = () => at;   // so the minute can't turn over half way
  try { await limits(); } finally { Date.now = now; }
});
async function limits() {
  let r; for (let i = 0; i < 31; i++) r = await call('respond', BUYER, { offer: 'x' });
  assert.equal(r.status, 429);
  assert.equal((await call('respond', OTHER, { offer: 'x' })).status, 404);   // only for that person
  for (let i = 0; i < 301; i++) r = await call('listings', '', null, { ip: '198.51.100.7' });
  assert.equal(r.status, 429); assert.equal((await call('listings')).status, 200);
  world();
  for (let i = 0; i < 20; i++) await ok(call('create', SELLER, ITEM));
  r = await call('create', SELLER, ITEM);
  assert.equal(r.status, 429); assert.match(r.data.error, /tomorrow/);
  assert.equal((await call('create', OTHER, Object.assign({}, ITEM, { photos: ['/9j/' + 'A'.repeat(2500000)] }))).status, 400);
}

test('a new listing needs a photo, and a listing with photos can’t lose them all', async () => {
  const none = Object.assign({}, ITEM); delete none.photos;
  for (const photos of [undefined, null, [], '', {}, 'none', [''], ['not a photo']]) {
    const r = await call('create', SELLER, Object.assign({}, none, photos === undefined ? {} : { photos }));
    assert.equal(r.status, 400, JSON.stringify(photos)); assert.match(r.data.error, /photo/);
  }
  assert.equal((await call('create', SELLER, none)).data.error, 'Add at least one photo.');
  assert.equal((await ok(call('listings'))).listings.length, 0); assert.ok(![...fs.docs.keys()].some(k => /^marketPhotos/.test(k)), 'nothing was saved');
  const { id } = await ok(call('create', SELLER, Object.assign({}, ITEM, { photos: [PIC, PIC] })));
  assert.equal((await call('edit', SELLER, Object.assign({}, ITEM, { id, photos: [] }))).status, 400);
  assert.equal(row('marketListings/' + id).photos, 2); assert.ok(fs.docs.has('marketPhotos/' + id + '_1'));
  await ok(call('edit', SELLER, Object.assign({}, none, { id, price: 2500 })));                  // photos left alone
  assert.equal(row('marketListings/' + id).photos, 2);
  await ok(call('edit', SELLER, Object.assign({}, ITEM, { id })));                               // two swapped for one
  assert.equal(row('marketListings/' + id).photos, 1); assert.ok(!fs.docs.has('marketPhotos/' + id + '_1'));
});

test('a listing from before photos were needed stays up, and can still be changed and bought', async () => {
  const { id } = await ok(call('create', SELLER, ITEM));
  fs.docs.get('marketListings/' + id).fields.photos = { integerValue: '0' }; fs.docs.delete('marketPhotos/' + id + '_0'); resetBoard();
  const shown = (await ok(call('listings'))).listings; assert.equal(shown.length, 1); assert.equal(shown[0].photos, 0);
  await ok(call('edit', SELLER, Object.assign({}, ITEM, { id, price: 1500, photos: [] })));
  const o = await ok(call('offer', BUYER, { listing: id, amount: 1500 })); assert.equal(o.status, 'accepted');
  await ok(call('pay', BUYER, { offer: o.id, back: BACK }));
  assert.equal((await hook('checkout.session.completed', finish(st.sessions[0], 1))).status, 200);
  assert.equal(row('marketOffers/' + o.id).status, 'paid');
});

test('a deal that was called off and agreed again never reuses the old payment page', async () => {
  const { id, offer } = await deal();
  await ok(call('pay', BUYER, { offer, back: BACK }));
  assert.equal((await call('respond', SELLER, { offer, action: 'cancel' })).status, 409);   // the buyer is paying
  fs.docs.get('marketOffers/' + offer).fields.payStarted = { integerValue: '1000' };          // 35 minutes later
  await ok(call('respond', SELLER, { offer, action: 'cancel' }));
  await ok(call('edit', SELLER, Object.assign({}, ITEM, { id, price: 3000 })));
  await ok(call('offer', BUYER, { listing: id, amount: 3000 }));
  await ok(call('pay', BUYER, { offer, back: BACK }));
  assert.equal(st.sessions.length, 2); assert.equal(st.sessions[1].params['line_items[0][price_data][unit_amount]'], '3000');
});

let failed = 0;
for (const [name, fn] of tests) {
  world();
  try { await fn(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.stack || e).split('\n').slice(0, 12).join('\n     ')); }
}
console.log(`${tests.length - failed} of ${tests.length} passed`);
process.exit(failed ? 1 : 0);
