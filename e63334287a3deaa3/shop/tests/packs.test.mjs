// Emerald packs, bought start to finish in a real browser at computer size: the shop page, wallet.js and store.js, the real
// Pages Functions (harness.mjs), and a stand-in for Google sign-in and for Stripe's page. The switch is on for the test only.
// Run: python3 -m http.server 8962 (from the repo folder), then node e63334287a3deaa3/shop/tests/packs.test.mjs [words of a test's name]
import assert from 'node:assert/strict';
import { CATALOG, webhook, stripeSig, FAKE_WH, SHOP, env, fs, st, world, ALICE, BOB, seed, bal, owns, open, openShop, shot, twoTap, run, keys } from './harness.mjs';
import { resetLimits } from '../../../functions/_lib.js';

if (process.argv[2]) process.env.ONLY = process.argv.slice(2).join(' ');
const PC = { width: 1440, height: 900 }, PACK = CATALOG.EMERALDS;
const start = () => { world(); resetLimits(); CATALOG.PUBLIC = true; };
const has = (uid) => fs.docs.has('wallets/' + uid) ? bal(uid) : 0;
const said = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.getElementById('toast').textContent), re.source, { timeout: 12000 });
const shows = (page, n) => page.waitForFunction(n => window.BackRoomWallet.balance() === n, n, { timeout: 12000 });
const atStripe = (page) => page.waitForURL(/checkout\.stripe\.com/, { timeout: 12000 });
const buy = (page, id) => page.click('[data-emerald="' + id + '"]');
async function computer(uid, o) {
  const c = await open(PC, Object.assign({ uid, paymentsOn: true }, o)); await openShop(c.page, o || {}); return c;
}
// What Stripe does when a page is paid; send() is its message to the site, now or later.
function pay(s) {
  const p = s.params, sku = p['metadata[sku]'];
  Object.assign(s, { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + s.id });
  const done = { id: s.id, mode: 'payment', payment_status: 'paid', amount_total: PACK[sku].cents, currency: 'usd', metadata: { uid: p['metadata[uid]'], sku, kind: 'emeralds' }, payment_intent: s.payment_intent };
  st.paid.push(done);
  return { done, back: p.success_url.replace('{CHECKOUT_SESSION_ID}', s.id), send: () => hook('checkout.session.completed', done) };
}
async function hook(type, object) {
  const raw = JSON.stringify({ id: 'evt_' + type + Math.random(), type, livemode: true, created: Math.floor(Date.now() / 1000), data: { object } });
  const r = await webhook.onRequestPost({ request: new Request('https://ascoding11.com/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripeSig(raw, FAKE_WH) }, body: raw }), env });
  assert.equal(r.status, 200);
}
const last = () => st.sessions[st.sessions.length - 1];
const emeralds = (page) => page.click('.tabs button[data-tab="emeralds"]');

run([
  ['signed out: Buy asks for the Google sign-in and opens no payment page; signed in, the same button buys it', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer('');
    await emeralds(page); await buy(page, 'emeralds-7'); await said(page, /Buying needs a Google sign-in/);
    assert.equal(st.sessions.length, 0, 'no payment page');
    // The player picks their Google account in the sign-in that opens.
    const google = ([uid, t]) => {
      const u = { uid, isAnonymous: false, providerData: [{ providerId: 'google.com' }], getIdToken: () => Promise.resolve(t) }; let me = null;
      window.SiteAccount = { boot: () => Promise.resolve(me), user: () => me, signIn: () => Promise.resolve(me = u), onChange: () => {} };
    }, who = [ALICE, await keys.token(ALICE)];
    await page.evaluate(google, who);
    await buy(page, 'emeralds-7'); await page.waitForFunction(() => window.BackRoomWallet.signedIn() === true);
    assert.equal(st.sessions.length, 0, 'signing in buys nothing by itself');
    await buy(page, 'emeralds-7'); await atStripe(page);
    assert.equal(last().params['metadata[uid]'], ALICE); assert.equal(last().params.locale, undefined, 'English site, Stripe picks as before');
    // Google keeps the player signed in on the way back, as a real browser does.
    await page.addInitScript(google, who); await page.addInitScript(() => window.SiteAccount.signIn());
    const p = pay(last()); await p.send(); await page.goto(p.back); await said(page, /Added 7 emeralds/); await shows(page, 7 * 17);
    await browser.close();
  }],
  ['every pack: the price on the button is the price Stripe is asked for, and the pack that arrives is the one paid for', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer(ALICE); let sum = 0;
    for (const id of Object.keys(PACK)) {
      resetLimits(); await emeralds(page);
      const b = page.locator('[data-emerald="' + id.replace('_', '-') + '"]'), text = await b.textContent();
      assert.ok(text.includes('$' + (PACK[id].cents / 100).toFixed(2)), id + ': ' + text);
      await b.click(); await atStripe(page);
      const s = last(); assert.equal(s.params['metadata[sku]'], id);
      const p = pay(s); await p.send(); sum += PACK[id].emeralds * 17;
      assert.equal(has(ALICE), sum, id); await page.goto(p.back); await said(page, /Added [\d,]+ emeralds/); await shows(page, sum);
    }
    assert.equal(st.sessions.length, 6);
    await browser.close();
  }],
  ['cancelled halfway, then a declined card: nothing charged, nothing added, and buying again works', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer(ALICE);
    await emeralds(page); await buy(page, 'emeralds-39'); await atStripe(page);
    await page.goto(last().params.cancel_url); await said(page, /Checkout cancelled: nothing was charged/);
    assert.equal(new URL(page.url()).search, ''); assert.equal(has(ALICE), 0);
    // A declined card stays on Stripe's page and sends the site nothing. The player gives up with the browser's Back button.
    await emeralds(page); await buy(page, 'emeralds-39'); await atStripe(page);
    await hook('payment_intent.payment_failed', { id: 'pi_no', metadata: { uid: ALICE, sku: 'emeralds_39' } });
    await hook('checkout.session.expired', { id: last().id, mode: 'payment', payment_status: 'unpaid', metadata: { uid: ALICE, sku: 'emeralds_39' } });
    await page.goBack(); await page.waitForSelector('.topbar'); await page.waitForFunction(() => window.BackRoomWallet.state().ready);
    assert.equal(has(ALICE), 0);
    await emeralds(page); assert.match(await page.textContent('[data-emerald="emeralds-39"]'), /Buy for \$4\.99/); await buy(page, 'emeralds-39'); await atStripe(page);
    const p = pay(last()); await p.send(); await page.goto(p.back); await shows(page, 39 * 17);
    assert.equal(has(ALICE), 39 * 17);
    await browser.close();
  }],
  ['the browser’s Back button from Stripe’s page brings the shop back as it was left: Buy works again straight away', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer(ALICE, { memory: true });
    await emeralds(page); await page.evaluate(() => { window.__kept = 1; }); await buy(page, 'emeralds-39'); await atStripe(page);
    await page.goBack({ waitUntil: 'commit' }); await page.waitForSelector('[data-emerald="emeralds-39"]');
    assert.equal(await page.evaluate(() => window.__kept), 1, 'the page came from memory, not loaded again');
    await page.waitForFunction(() => { const b = document.querySelector('[data-emerald="emeralds-39"]'); return !b.disabled && /Buy for \$4\.99/.test(b.textContent); }, null, { timeout: 4000 });
    await buy(page, 'emeralds-39'); await atStripe(page); assert.equal(has(ALICE), 0);
    await browser.close();
  }],
  ['the tab closed right after paying: the emeralds are there next time, and Stripe repeating itself adds nothing', async () => {
    start(); seed(ALICE, { balance: 0 });
    const a = await computer(ALICE); await emeralds(a.page); await buy(a.page, 'emeralds-80'); await atStripe(a.page);
    const p = pay(last()); await a.browser.close();
    await p.send(); await p.send(); await Promise.all([p.send(), hook('checkout.session.async_payment_succeeded', p.done)]);
    assert.equal(has(ALICE), 80 * 17);
    const b = await computer(ALICE); await shows(b.page, 80 * 17);
    await b.page.click('.tabs button[data-tab="history"]'); assert.equal((await b.page.textContent('#t-history')).split('Bought Emerald Sack').length - 1, 1, 'one line in the history');
    // Opening the old "paid" address again adds nothing either.
    await b.page.goto(p.back); await said(b.page, /Added 80 emeralds/); assert.equal(has(ALICE), 80 * 17);
    await b.browser.close();
  }],
  ['Buy pressed many times opens one payment page; two packs paid for on two tabs are two packs', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer(ALICE); await emeralds(page);
    await page.evaluate(() => { const b = document.querySelector('[data-emerald="emeralds-7"]'); for (let i = 0; i < 5; i++) b.click(); });
    await atStripe(page); assert.equal(st.sessions.length, 1);
    const one = last(), tab2 = await page.context().newPage(); await openShop(tab2, {});
    await emeralds(tab2); await buy(tab2, 'emeralds-7'); await atStripe(tab2);
    assert.equal(st.sessions.length, 2);
    const p1 = pay(one), p2 = pay(last()); await Promise.all([p1.send(), p2.send()]);
    assert.equal(has(ALICE), 2 * 7 * 17);
    await page.goto(p1.back); await shows(page, 2 * 7 * 17);
    // One of the two refunded takes back that one only; told twice, still once.
    const back = { payment_intent: p1.done.payment_intent, amount: 99, amount_refunded: 99 };
    await hook('charge.refunded', back); await hook('charge.refunded', back); assert.equal(has(ALICE), 7 * 17);
    await browser.close();
  }],
  ['another computer has the emeralds and what they bought; another account has neither; a refund shows on both', async () => {
    start(); seed(ALICE, { balance: 0 }); seed(BOB, { balance: 0 });
    const a = await computer(ALICE); await emeralds(a.page); await buy(a.page, 'emeralds-39'); await atStripe(a.page);
    const p = pay(last()); await p.send(); await a.page.goto(p.back); await shows(a.page, 39 * 17);
    await a.page.click('.tabs button[data-tab="chests"], .tabs button[data-tab="drops"], .tabs button >> nth=0');
    await twoTap(a.page, '.drop[data-drop="draw"] [data-pack="draw-1"]'); await a.page.waitForSelector('#reveal .card');
    const left = 39 * 17 - CATALOG.CHEST_PRICE, got = owns(ALICE); assert.equal(has(ALICE), left); assert.equal(got.length, 1);
    await a.browser.close();
    const b = await computer(ALICE); await shows(b.page, left); assert.deepEqual(await b.page.evaluate(() => window.BackRoomWallet._owned()), got);
    await hook('charge.refunded', { payment_intent: p.done.payment_intent, amount: 499, amount_refunded: 499 });
    assert.equal(has(ALICE), left - 39 * 17, 'spent emeralds leave the wallet below zero, so nothing more can be bought');
    await b.page.reload(); await b.page.waitForFunction(() => window.BackRoomWallet.state().ready); await b.page.waitForSelector('.topbar'); await shot(b.page, 'packs-after-refund');
    await b.page.click('.drop[data-drop="draw"] [data-pack="draw-1"]').catch(() => {}); assert.equal(owns(ALICE).length, 1);
    await b.browser.close();
    const c = await computer(BOB); assert.equal(await c.page.evaluate(() => window.BackRoomWallet.balance()), 0); assert.deepEqual(await c.page.evaluate(() => window.BackRoomWallet._owned()), []);
    // Bob opens the address Alice came back to: nothing of hers becomes his.
    await c.page.goto(p.back); await said(c.page, /Payment received/); await c.page.waitForTimeout(2500); assert.equal(has(BOB), 0);
    await c.browser.close();
  }],
  ['below zero after a refund: the shop says so and by how much before anyone buys more, and after, in English and Spanish', async () => {
    for (const lang of ['en', 'es']) {
      start(); seed(ALICE, { balance: -10 * 17 }); const es = lang === 'es', text = (page, id) => page.textContent(id);
      const { browser, page } = await computer(ALICE, { lang });
      const gap = (n) => es ? 'Tu saldo está ' + n + ' esmeraldas por debajo de cero' : 'Your wallet is ' + n + ' emeralds below zero after a refund';
      const now = (n) => page.waitForFunction(t => [...document.querySelectorAll('.owed')].some(e => e.offsetParent && e.textContent.includes(t)), gap(n), { timeout: 8000 });
      await now(10); await emeralds(page); await now(10); await shot(page, 'packs-below-zero-' + lang);
      await buy(page, 'emeralds-7'); await atStripe(page); let p = pay(last()); await p.send(); await page.goto(p.back);
      await said(page, es ? /Se añadieron 7 esmeraldas\. Tu saldo está 3 esmeraldas por debajo/ : /Added 7 emeralds\. Your wallet is 3 emeralds below zero/); assert.equal(has(ALICE), -3 * 17); await now(3);
      await emeralds(page); await buy(page, 'emeralds-7'); await atStripe(page); p = pay(last()); await p.send(); await page.goto(p.back);
      await said(page, es ? /Tienes 4 esmeraldas/ : /You have 4 emeralds/); assert.equal(await page.locator('.owed').count(), 0); assert.ok(await text(page, '#wEm').then(t => t.includes('4')));
      await browser.close();
    }
  }],
  ['Spanish: the shop page asks Stripe for its page in Spanish', async () => {
    start(); seed(ALICE, { balance: 0 });
    const { browser, page } = await computer(ALICE, { lang: 'es' }); await emeralds(page); await buy(page, 'emeralds-7'); await atStripe(page);
    assert.equal(last().params.locale, 'es-419');
    await browser.close();
  }]
]);
