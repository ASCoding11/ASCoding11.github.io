// The Marketplace page (marketplace/index.html), used start to finish in a real browser at computer size: the page itself, the
// real server code (functions/_market.js and the webhook) over the fakes, and a stand-in for Google sign-in and for Stripe's pages.
// Run: python3 -m http.server 8962 (from the repo folder), then node e63334287a3deaa3/shop/tests/marketpage.test.mjs [words of a test's name]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeKeys, fakeFirestore, fakeStripe, fakeFetch, stripeSig, plain } from './fakes.mjs';
import { handle, resetBoard } from '../../../functions/_market.js';
import { encFields } from '../../../functions/_wallet.js';
import { resetLimits } from '../../../functions/_lib.js';
import * as webhook from '../../../functions/api/stripe-webhook.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const keys = await makeKeys(), WH = 'wh' + 'sec_' + 'not-a-real-secret', PAGE = 'http://localhost:8962/marketplace/', PC = { width: 1440, height: 900 };
const env = { STRIPE_SECRET_KEY: 'sk_' + 'live_' + 'not-a-real-key', STRIPE_WEBHOOK_SECRET: WH, FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, ALLOWED_ORIGINS: 'http://localhost:8962' };
const SELLER = 'sellerAAAAAAAAAAAAAAAAAAAAA1', BUYER = 'buyerBBBBBBBBBBBBBBBBBBBBBB2', OTHER = 'otherCCCCCCCCCCCCCCCCCCCCCC3';
const real = globalThis.fetch, errors = [], said = [];
let fs, st, browsers = [];
globalThis.fetch = (u, o) => /^http:\/\/localhost/.test(String(u)) ? real(u, o) : fakeFetch(keys, fs, st)(u, o);
function world() {
  resetLimits(); resetBoard(); fs = fakeFirestore(); st = fakeStripe({});
  st.accounts.acct_1 = { id: 'acct_1', capabilities: { transfers: 'active' }, payouts_enabled: true };
  fs.docs.set('marketSellers/' + SELLER, { fields: encFields({ acct: 'acct_1', ready: true }), v: 1 });
}
const row = (p) => { const d = fs.docs.get(p); return d ? plain(d.fields) : null; };
async function call(action, as, body) {
  const [name, q] = action.split('?'), h = { Origin: 'https://ascoding11.com', Authorization: 'Bearer ' + await keys.token(as) };
  const r = await handle(new Request('https://ascoding11.com/api/market/' + name + (q ? '?' + q : ''), { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }), env, name);
  const data = await r.json(); assert.equal(r.status, 200, JSON.stringify(data)); return data;
}
const PIC = '/9j/' + 'A'.repeat(40);
const lamp = () => call('create', SELLER, { title: 'Desk lamp', desc: 'Works fine', price: 2000, cat: 'home', cond: 'good', area: 'Princeton', contact: 'text 555', photos: [PIC] });
// A real picture file to pick in the sell form.
const PNG = { name: 'lamp.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
async function hook(type, object) {
  const raw = JSON.stringify({ id: 'evt', type, created: Math.floor(Date.now() / 1000), livemode: true, data: { object } });
  const r = await webhook.onRequestPost({ env, request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', body: raw, headers: { 'Stripe-Signature': await stripeSig(raw, WH) } }) });
  assert.equal(r.status, 200); return r.json();
}
const last = () => st.sessions[st.sessions.length - 1];
// The buyer pays on Stripe's page; send() is Stripe's message to the site, now or later.
function pay(cs) {
  const p = cs.params, meta = {}, amount = Number(p['line_items[0][price_data][unit_amount]']);
  for (const k of ['kind', 'offer', 'listing', 'uid']) meta[k] = p['metadata[' + k + ']'];
  cs.status = 'complete';
  const s = { id: cs.id, mode: 'payment', payment_status: 'paid', payment_intent: 'pi_1', amount_total: amount, currency: 'usd', metadata: meta };
  st.paid.push(s); st.charges.ch_1 = { id: 'ch_1', amount, transfer: { id: 'tr_1', amount, amount_reversed: 0, reversals: { data: [] } } };
  return { back: p.success_url, send: () => hook('checkout.session.completed', s) };
}
// One computer, signed in as uid ('' is signed out). It keeps a page in memory for the Back button, as a buyer's browser does.
async function computer(uid, hash, lang) {
  const browser = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] }); browsers.push(browser);
  const ctx = await browser.newContext({ viewport: PC }), token = uid ? await keys.token(uid) : '';
  await ctx.route(/firebaseio\.com|gstatic\.com|googleapis\.com|googlesyndication|analytics\/tracker|fonts\.g/, r => r.abort());
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await ctx.route(/^https:\/\/(checkout|connect)\.stripe\.com\//, r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Stripe (test stand-in)</title><h1>Stripe (test stand-in)</h1>' }));
  await ctx.route('**/api/market/**', async r => {
    const q = r.request(), url = new URL(q.url()), post = q.method() === 'POST';
    const res = await handle(new Request(url, { method: q.method(), headers: Object.assign({}, await q.allHeaders(), { origin: url.origin }), body: post ? q.postData() : undefined }), env, url.pathname.split('/').pop());
    await r.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() }).catch(() => {});
  });
  await ctx.addInitScript(([uid, token, lang]) => {
    if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('lang:v1', lang); }
    const u = uid ? { uid, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: () => Promise.resolve(token) } : null;
    window.SiteAccount = { boot: () => Promise.resolve(u), user: () => u, signIn: () => Promise.resolve(u), onChange: () => {} };
  }, [uid, token, lang || 'en']);
  const page = await ctx.newPage(); page.setDefaultTimeout(12000); page.on('pageerror', e => errors.push(String(e))); page.on('dialog', d => { said.push(d.message()); d.accept(d.type() === 'prompt' ? 'fake photos' : undefined); });
  await page.goto(PAGE + (hash || '')); return page;
}
const sees = (page, text) => page.waitForFunction(t => document.body.innerText.replace(/\s+/g, ' ').toLowerCase().includes(t.toLowerCase()), text);
const words = (page) => page.evaluate(() => document.body.innerText);
const press = (page, act) => page.click('[data-act="' + act + '"]');
const atStripe = (page) => page.waitForURL(/stripe\.com/);
// Every line on the page in Spanish, next to the same line in English (it switches there and back): what stayed the same was
// never translated. What people typed (data-noi18n), prices and names are right to stay.
const lines = (page) => page.evaluate(async () => {
  const all = () => {
    const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (!n.parentElement.closest('script,style,noscript,[data-lang-toggle],[data-noi18n],svg')) { const t = n.data.replace(/\s+/g, ' ').trim(); if (t) out.push(t); }
    document.querySelectorAll('[placeholder],[aria-label],[alt]').forEach(e => { if (!e.closest('[data-lang-toggle],[data-noi18n]')) for (const a of ['placeholder', 'aria-label', 'alt']) if (e.getAttribute(a)) out.push(e.getAttribute(a)); });
    return out;
  };
  const wait = () => new Promise(r => setTimeout(r, 120));
  const es = all(); BackRoomLang.set('en'); await wait(); const en = all(); BackRoomLang.set('es'); await wait(); const again = all();
  return { es, en, again };
});
const SAME = /^(ASCoding|Marketplace|EN|ES|English|Español|No|Stripe|©.*|[^A-Za-z]*)$/;
async function spanish(page, where) {
  await page.waitForTimeout(250);
  const { es, en, again } = await lines(page);
  assert.equal(es.length, en.length, where + ': the same number of lines'); assert.deepEqual(again, es, where + ': back in Spanish');
  assert.deepEqual(es.filter((t, i) => t === en[i] && !SAME.test(t)), [], where + ': nothing left in English');
  assert.deepEqual(es.filter(t => /\b(the|you|your|buyers?|sellers?|offers?|deals?|paid|pay|sold|listing|price|and|of|for|ago|with|this|just|now)\b/i.test(t)), [], where + ': no English inside a Spanish line');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + where.replace(/\W+/g, '-') + '.png', fullPage: true });
}
async function agreed() { const { id } = await lamp(); const o = await call('offer', BUYER, { listing: id, amount: 2000 }); assert.equal(o.status, 'accepted'); return { id, offer: o.id }; }

const tests = [
  ['buy from the list to the seller’s details; the seller sees the sale; a third person sees neither', async () => {
    const { id } = await lamp(), page = await computer(BUYER);
    await page.click('.mk-card'); await sees(page, 'Buy at $20'); assert.ok(!/text 555/.test(await words(page)), 'no contact details before paying');
    await press(page, 'buy'); await sees(page, 'You agreed on $20'); assert.ok(!/text 555/.test(await words(page)));
    await press(page, 'pay'); await atStripe(page);
    assert.equal(last().params['line_items[0][price_data][unit_amount]'], '2000');
    const p = pay(last()); await page.goto(p.back); await sees(page, 'Payment received'); assert.ok(!/text 555/.test(await words(page)), 'not before Stripe has said so');
    await p.send(); await sees(page, 'text 555'); await sees(page, 'Paid. Here’s who you bought it from');
    assert.equal(st.sessions.length, 1); await page.context().browser().close();
    const s = await computer(SELLER, '#item/' + id); await sees(s, 'Here’s your buyer'); await s.context().browser().close();
    const o = await computer(OTHER, '#item/' + id); await o.waitForTimeout(1200); assert.ok(!/text 555|Here’s/.test(await words(o)), 'a third person sees no details');
  }],
  ['cancelled on Stripe’s page: nothing is paid, the deal is still on, and paying later works', async () => {
    const { id } = await agreed(), page = await computer(BUYER, '#item/' + id);
    await press(page, 'pay'); await atStripe(page); await page.goto(last().params.cancel_url); await sees(page, 'Payment cancelled. The deal is still on');
    await page.click('a.deal'); await sees(page, 'You agreed on $20'); assert.ok(!/text 555/.test(await words(page)));
    await press(page, 'pay'); await atStripe(page); assert.equal(st.sessions.length, 1, 'the same Stripe page again');
    const p = pay(last()); await p.send(); await page.goto(p.back); await sees(page, 'text 555');
  }],
  ['a declined card, then the browser’s Back button: Pay works again straight away', async () => {
    const { id } = await agreed(), page = await computer(BUYER, '#item/' + id);
    await page.waitForSelector('[data-act="pay"]'); await page.evaluate(() => { window.__kept = 1; });
    await press(page, 'pay'); await atStripe(page); await page.goBack({ waitUntil: 'commit' });
    await page.waitForSelector('[data-act="pay"]'); assert.equal(await page.evaluate(() => window.__kept), 1, 'the page came from memory, not loaded again');
    await page.waitForFunction(() => !document.querySelector('[data-act="pay"]').disabled, null, { timeout: 3000 });
    await press(page, 'pay'); await atStripe(page); assert.equal(st.sessions.length, 1);
    assert.equal(row('marketOffers/' + (await call('mine', BUYER)).buying[0].id).status, 'accepted');
  }],
  ['the tab closed right after paying: another computer has the seller’s details, once Stripe has said so', async () => {
    const { id } = await agreed(), page = await computer(BUYER, '#item/' + id);
    await press(page, 'pay'); await atStripe(page); const p = pay(last()); await page.context().browser().close();
    await p.send(); await p.send();
    const b = await computer(BUYER, '#deals'); await sees(b, 'Paid $20'); await b.click('a.deal'); await sees(b, 'text 555');
    assert.equal(await b.locator('[data-act="pay"]').count(), 0, 'nothing left to pay');
  }],
  ['signed out: the page asks for the Google sign-in and has no Buy or Pay button', async () => {
    const { id } = await lamp(), page = await computer('', '#item/' + id);
    await sees(page, 'Sign in to buy this or make an offer'); assert.equal(await page.locator('[data-act="buy"],[data-act="pay"]').count(), 0);
  }],
  ['a slow answer from before the sign-in never hides what was paid for', async () => {
    const { id, offer } = await agreed(); await call('pay', BUYER, { offer, back: PAGE }); await pay(last()).send();
    const page = await computer(BUYER, '#deals'); await page.waitForSelector('a.deal'); let slow = 0;
    await page.route(u => u.pathname.endsWith('/market/listing'), async r => { if (!r.request().headers().authorization) { slow++; await new Promise(d => setTimeout(d, 700)); } await r.fallback(); });
    await page.goto(PAGE + '#item/' + id); await page.reload(); await sees(page, 'text 555'); await page.waitForTimeout(1200);
    assert.equal(slow, 1, 'the page asked once before the sign-in'); assert.match(await words(page), /text 555/);
  }],
  ['a new listing needs a photo: without one nothing is posted, and with one it goes up', async () => {
    const page = await computer(SELLER, '#sell'); await page.waitForSelector('[name=title]'); let posts = 0;
    page.on('request', r => { if (/market\/(create|edit)$/.test(r.url())) posts++; });
    for (const [n, v] of [['title', 'Desk lamp'], ['price', '20'], ['area', 'Princeton'], ['contact', 'text 555']]) await page.fill('[name=' + n + ']', v);
    await sees(page, 'Add at least one. The first one is the cover.');
    await page.click('[type=submit]'); await sees(page, 'Add at least one photo.'); await page.waitForTimeout(300); assert.equal(posts, 0);
    await page.setInputFiles('[name=photos]', { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') }); await sees(page, 'That photo didn’t work');
    await page.click('[type=submit]'); await sees(page, 'Add at least one photo.'); assert.equal(posts, 0);
    await page.setInputFiles('[name=photos]', PNG); await page.click('[type=submit]');   // pressed straight away, while the photo is still being made smaller
    await page.waitForURL(/#item/); assert.equal(posts, 1); assert.equal(row('marketListings/' + page.url().split('/').pop()).photos, 1);
  }],
  ['changing a listing: leaving the photos alone, or closing the file window, keeps them', async () => {
    const { id } = await lamp(), page = await computer(SELLER, '#edit/' + id), kept = () => row('marketListings/' + id);
    await page.waitForSelector('#picks img'); await page.setInputFiles('[name=photos]', PNG); await page.waitForSelector('#picks img[src^="data:"]');
    await page.setInputFiles('[name=photos]', []); await page.waitForSelector('#picks img[src*="photo?id="]');   // what the browser sends when the window is closed
    await page.fill('[name=price]', '15'); await page.click('[type=submit]'); await page.waitForURL(/#item/);
    assert.equal(kept().price, 1500); assert.equal(kept().photos, 1); assert.equal(row('marketPhotos/' + id + '_0').data.bytesValue, PIC);
  }],
  ['in Spanish, buying: the list, haggling, Stripe’s page, the seller’s details and My deals', async () => {
    const { id } = await lamp(), out = await computer('', '', 'es'); await sees(out, 'Princeton'); await spanish(out, 'list signed out');
    await out.click('.mk-card'); await sees(out, 'Works fine'); await spanish(out, 'item signed out'); await out.context().browser().close();
    const page = await computer(BUYER, '#item/' + id, 'es'); await page.waitForSelector('[data-act="buy"]'); await spanish(page, 'item');
    const offer = async (kind, amount, note) => { const f = page.locator('form[data-form="' + kind + '"]'); await f.locator('[name=amount]').fill(amount); await f.locator('[name=note]').fill(note); await f.locator('button').click(); };
    await offer('offer', '12', 'Cash today?'); await page.waitForSelector('[data-act="withdraw"]'); await spanish(page, 'my offer');
    const o = (await call('mine', BUYER)).buying[0].id; await call('respond', SELLER, { offer: o, action: 'counter', amount: 1600, note: 'Meet me halfway' });
    await page.reload(); await page.waitForSelector('[data-act="accept"]'); await spanish(page, 'the counter');
    await press(page, 'accept'); await page.waitForSelector('[data-act="pay"]'); await spanish(page, 'agreed');
    await press(page, 'pay'); await atStripe(page); assert.equal(last().params.locale, 'es-419'); assert.equal(last().params['line_items[0][price_data][unit_amount]'], '1600');
    await page.goto(last().params.cancel_url); await page.waitForSelector('a.deal'); await spanish(page, 'cancelled');
    await page.click('a.deal'); await press(page, 'pay'); await atStripe(page); const p = pay(last()); await p.send(); await page.goto(p.back); await sees(page, 'text 555'); await spanish(page, 'paid');
    await hook('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', amount: 1600, amount_refunded: 600 }); await page.reload(); await sees(page, '$6'); await spanish(page, 'part refunded');
    await page.goto(PAGE + '#deals'); await page.waitForSelector('a.deal'); await spanish(page, 'my deals, buying');
  }],
  ['in Spanish, selling: the form, its answers, an offer, calling it off, the sale, and the owners’ box', async () => {
    const page = await computer(SELLER, '#sell', 'es'); await page.waitForSelector('[name=title]'); await spanish(page, 'sell form');
    const put = (n, v) => page.fill('[name=' + n + ']', v);
    await put('title', 'Desk lamp'); await put('area', 'Princeton'); await put('desc', 'Works fine'); await put('contact', 'text 555'); await put('price', '9999'); await page.click('[type=submit]'); await page.waitForTimeout(300); await spanish(page, 'price too high');
    await put('price', '20'); await spanish(page, 'what you get'); await page.click('[type=submit]'); await sees(page, 'Agrega al menos una foto'); await spanish(page, 'no photo yet');
    await page.setInputFiles('[name=photos]', PNG); await page.click('[type=submit]'); await page.waitForURL(/#item/); await sees(page, 'Works fine'); await spanish(page, 'just posted');
    const id = page.url().split('/').pop(), o = await call('offer', BUYER, { listing: id, amount: 1500, note: 'Is it bright?' });
    await page.reload(); await page.waitForSelector('[data-act="accept"]'); await spanish(page, 'an offer');
    await press(page, 'accept'); await page.waitForSelector('[data-act="cancel"]'); await spanish(page, 'accepted');
    await press(page, 'cancel'); await page.waitForSelector('[data-act="remove"]'); await spanish(page, 'called off'); assert.equal(said.length, 1); assert.match(said[0], /^¿/);
    await call('offer', BUYER, { listing: id, amount: 2000 }); const t = await call('pay', BUYER, { offer: o.id, back: PAGE }); assert.ok(t.url); assert.equal(last().params.locale, undefined, 'an English page gets Stripe’s own choice');
    await pay(last()).send(); await page.reload(); await sees(page, '$20'); await page.waitForSelector('.who'); await spanish(page, 'sold');
    await page.goto(PAGE + '#deals'); await page.waitForSelector('a.deal'); await spanish(page, 'my deals, selling');
    await call('report', BUYER, { id, reason: 'never answered' });
    await hook('charge.dispute.created', { id: 'dp_1', object: 'dispute', charge: 'ch_1', payment_intent: 'pi_1', amount: 2000, status: 'needs_response' });
    await page.goto(PAGE + '#item/' + id); await page.reload(); await page.waitForSelector('.who'); await spanish(page, 'disputed'); await page.context().browser().close();
    env.MARKET_ADMINS = OTHER + '@example.invalid';
    try { const own = await computer(OTHER, '#deals', 'es'); await own.waitForSelector('.deal.look'); await spanish(own, 'the owners’ box'); assert.match(await words(own), /never answered/); } finally { delete env.MARKET_ADMINS; }
  }]
];
const want = process.argv.slice(2).join(' '); let bad = 0;
for (const [name, fn] of tests.filter(t => t[0].includes(want))) {
  world(); errors.length = said.length = 0; const t = Date.now();
  try { await fn(); assert.deepEqual(errors, []); console.log('ok   ' + name + ' (' + (Date.now() - t) + ' ms)'); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 6).join('\n     ')); }
  await Promise.all(browsers.map(b => b.close().catch(() => {}))); browsers = [];
}
process.exit(bad ? 1 : 0);
