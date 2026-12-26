// Deepword Unlimited, bought start to finish in a real browser: the game's own page and pass.js, the real Pages Functions
// (harness.mjs), and a stand-in for Google sign-in and for Stripe's page. Both switches are turned on for the test only.
// Run: python3 -m http.server 8962 (from the repo folder), then node e63334287a3deaa3/shop/tests/unlock.test.mjs [words of a test's name]
import assert from 'node:assert/strict';
import { webhook, stripeSig, BASE, FAKE_WH, env, fs, st, world, ALICE, BOB, open as openBrowser, shot, run, keys } from './harness.mjs';
import { readFileSync } from 'node:fs';
import { PASSES } from '../../../functions/_passes.js';
import { resetLimits } from '../../../functions/_lib.js';

const SKU = 'deepword_unlimited', GAME = BASE + '/e63334287a3deaa3/deepword/';
if (process.argv[2]) process.env.ONLY = process.argv.slice(2).join(' ');
const CAPTAINS = readFileSync(new URL('../../captains.js', import.meta.url), 'utf8');
PASSES[SKU].open = true;
const has = (uid) => { const d = fs.docs.get('entitlements/' + uid), i = d && d.fields.items; return !!(i && i.mapValue.fields && i.mapValue.fields[SKU]); };

// Firebase, as far as this page asks: who is signed in (kept in this browser where Firebase keeps it, so captains.js finds
// it too), and a sign-in window that picks `next`.
const SAVED = /AUTH_KEY = '([^']+)' \+ API_KEY \+ '([^']+)'/.exec(CAPTAINS)[1] + /API_KEY = '([^']+)'/.exec(CAPTAINS)[1] + ':[DEFAULT]';
const FIREBASE = {
  app: 'window.firebase = { apps: [], initializeApp: function (c) { this.apps.push(c); return {}; } };',
  auth: `(function () {
    var T = window.__tokens, a = { currentUser: null }, mk = function (id) { return id ? { uid: id, email: id.slice(0, 5) + '@example.invalid', isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: function () { return Promise.resolve(T[id]); } } : null; };
    a.currentUser = mk((JSON.parse(localStorage.getItem('${SAVED}') || 'null') || {}).uid);
    a.onAuthStateChanged = function (f) { setTimeout(function () { f(a.currentUser); }, 0); return function () {}; };
    a.signInWithPopup = function () { var id = localStorage.getItem('test:next'); if (!id) return Promise.reject({ code: 'auth/popup-closed-by-user' }); localStorage.setItem('${SAVED}', JSON.stringify({ uid: id, isAnonymous: false })); a.currentUser = mk(id); return Promise.resolve({ user: a.currentUser }); };
    firebase.auth = function () { return a; }; firebase.auth.GoogleAuthProvider = function () { this.setCustomParameters = function () {}; };
  })();` };
// One computer: its own browser, with somebody signed in (o.in) or ready to sign in (o.next).
async function computer(o) {
  const { browser, page } = await openBrowser({ width: 1440, height: 900 }, { paymentsOn: true, lang: o.lang });
  const ctx = page.context(), tokens = { [ALICE]: await keys.token(ALICE), [BOB]: await keys.token(BOB) };
  await ctx.route(/gstatic\.com.*firebase-(app|auth)-compat\.js/, r => r.fulfill({ contentType: 'text/javascript', body: FIREBASE[/-(app|auth)-/.exec(r.request().url())[1]] }));
  await ctx.route('**/deepword/pass.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('var OPEN = false;', 'var OPEN = true;') }); });
  await ctx.addInitScript(([t, i, n, k]) => { window.__tokens = t; if (location.hostname !== 'localhost') return; if (i && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ uid: i, isAnonymous: false })); if (n) localStorage.setItem('test:next', n); }, [tokens, o.in || '', o.next || o.in || '', SAVED]);
  return { browser, page, ctx };
}
const text = (page) => page.locator('#unlock .card').innerText();
const says = (page, re) => page.waitForFunction(s => new RegExp(s, 'i').test(document.querySelector('#unlock .card').innerText), re.source, { timeout: 12000 });
const go = (page) => page.locator('#uGo').click();
async function practice(page) { await page.goto(GAME); await page.locator('#practice').click(); await page.waitForSelector('#unlock:not([hidden])'); }
const atStripe = (page) => page.waitForURL(/checkout\.stripe\.com/, { timeout: 12000 });
// What Stripe does when the newest page is paid. told: false leaves the webhook for later (send() it).
function pay(o) {
  const s = st.sessions[st.sessions.length - 1], p = s.params;
  Object.assign(s, { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + s.id });
  const done = { id: s.id, mode: 'payment', payment_status: 'paid', amount_total: 399, currency: 'usd', metadata: { uid: p['metadata[uid]'], sku: p['metadata[sku]'] }, payment_intent: s.payment_intent };
  st.paid.push(done);
  return { url: p.success_url.replace('{CHECKOUT_SESSION_ID}', s.id), send: () => hook('checkout.session.completed', done), done };
}
async function hook(type, object) {
  const raw = JSON.stringify({ id: 'evt_' + type + Math.random(), type, livemode: true, created: Math.floor(Date.now() / 1000), data: { object } });
  const r = await webhook.onRequestPost({ request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripeSig(raw, FAKE_WH) }, body: raw }), env });
  assert.equal(r.status, 200);
}
const start = () => { world(); resetLimits(); };

await run([
  ['signed out: price and terms shown, sign in, buy, play', async () => {
    start(); const { browser, page } = await computer({ next: ALICE });
    await practice(page); await says(page, /Sign in with Google/);
    const t = await text(page);
    for (const w of ['$3.99', 'Paid once. Not a subscription.', 'Practice dives, as many as you like', 'The last 30 Daily Dives', 'Under 18?', 'All sales are final', 'Terms', 'Help with a payment']) assert.ok(t.includes(w), w + ' in: ' + t);
    await shot(page, 'unlock-en');
    await go(page); await says(page, /Get Unlimited · \$3\.99/); await go(page); await atStripe(page);
    const p = pay(); await p.send(); await page.goto(p.url);
    await says(page, /got Unlimited/); assert.ok(has(ALICE)); assert.equal(st.sessions.length, 1); assert.ok(!('locale' in st.sessions[0].params));
    await page.goto(GAME); await page.locator('#practice').click(); await page.waitForSelector('#unlock', { state: 'hidden' });
    await browser.close();
  }],
  ['cancelled halfway, and a declined card: nothing charged, nothing given, and one payment page', async () => {
    start(); const { browser, page } = await computer({ in: ALICE });
    await practice(page); await says(page, /Get Unlimited/); await go(page); await atStripe(page);
    await page.goto(st.sessions[0].params.cancel_url); await says(page, /Nothing was charged/); await says(page, /Get Unlimited/); assert.ok(!has(ALICE));
    // A declined card leaves the player on Stripe's page with the page still open: no message is sent. A bank payment that
    // is not through yet is told as unpaid, and gives nothing.
    await go(page); await atStripe(page); assert.equal(st.sessions.length, 1, 'the same page again');
    await hook('checkout.session.completed', { id: st.sessions[0].id, mode: 'payment', payment_status: 'unpaid', metadata: { uid: ALICE, sku: SKU } }); assert.ok(!has(ALICE));
    await page.goBack(); await says(page, /Get Unlimited|Sign in/); assert.ok(!(await page.locator('#uGo').isDisabled()));
    await browser.close();
  }],
  ['the tab closed after paying: never asked to pay again, and it turns up', async () => {
    start(); const { browser, page, ctx } = await computer({ in: ALICE });
    await practice(page); await says(page, /Get Unlimited/); await go(page); await atStripe(page);
    const p = pay(); await page.close();                       // paid, tab closed, and Stripe's message still on its way
    const later = await ctx.newPage(); await practice(later); await says(later, /Get Unlimited/); await go(later);
    await says(later, /Almost there/); assert.ok(!(await later.locator('#uGo').isVisible()), 'no Buy button'); assert.equal(st.sessions.length, 1);
    await shot(later, 'unlock-wait');
    await p.send(); await says(later, /got Unlimited/);
    await browser.close();
  }],
  ['another computer has it after signing in; another account does not; a refund takes it back', async () => {
    start(); const a = await computer({ in: ALICE });
    await practice(a.page); await says(a.page, /Get Unlimited/); await go(a.page); await atStripe(a.page); const p = pay(); await p.send(); await a.browser.close();
    const b = await computer({ next: ALICE });
    await practice(b.page); await says(b.page, /Sign in with Google/); await go(b.page); await says(b.page, /got Unlimited/); assert.equal(st.sessions.length, 1);
    const c = await computer({ in: BOB });
    await practice(c.page); await says(c.page, /Get Unlimited/); await c.browser.close();
    await hook('charge.refunded', { payment_intent: p.done.payment_intent, amount: 399, amount_refunded: 399 }); assert.ok(!has(ALICE));
    const d = await computer({ in: ALICE }); await practice(d.page); await says(d.page, /Get Unlimited/); await d.browser.close();
    // the computer that already had it asks again after 12 hours
    const asked = []; b.page.on('request', q => { if (/\/api\/owned/.test(q.url())) asked.push(new URL(q.url()).search); });
    await b.page.evaluate(() => { const o = JSON.parse(localStorage.getItem('deepword:pass')); o.t -= 13 * 3600e3; localStorage.setItem('deepword:pass', JSON.stringify(o)); });
    await b.page.goto(GAME); await b.page.waitForFunction(() => !DeepwordPass.can(), null, { timeout: 12000 }); await practice(b.page); await says(b.page, /Get Unlimited/);
    assert.ok(asked.includes(''), 'asked with the sign-in (gameshop.js asks the public list, for skins): ' + asked); await b.browser.close();
  }],
  ['in Spanish', async () => {
    start(); const { browser, page } = await computer({ in: ALICE, lang: 'es' });
    await practice(page); await page.waitForFunction(() => /3[.,]99/.test(document.querySelector('#uGo').innerText));
    const t = await text(page); await shot(page, 'unlock-es');
    assert.doesNotMatch(t, /\b(the|your|Get|Paid|Practice|sales|Under|Help|Terms|Back|Keep)\b/, t);
    assert.match(t, /Todas las ventas/);
    await go(page); await atStripe(page); assert.equal(st.sessions[0].params.locale, 'es-419', 'Stripe asked for in Spanish'); pay(); await page.goto(GAME); await page.locator('#practice').click(); await page.waitForFunction(() => /3[.,]99/.test(document.querySelector('#uGo').innerText)); await go(page);
    await page.waitForFunction(() => document.querySelector('#uGo').hidden); assert.doesNotMatch(await text(page), /\b(Almost|Adding|account|your)\b/);
    await browser.close();
  }],
]);
