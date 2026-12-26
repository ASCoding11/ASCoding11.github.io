// The three tycoon games' own shop (tycoon-shop.js), bought from in a real browser at computer size: the real game page,
// the real Pages Functions (harness.mjs) and stand-ins for Google and Firestore. The switch is on for the test only.
// Run: python3 -m http.server 8962 (from the repo folder), then node e63334287a3deaa3/shop/tests/tycoonshop.test.mjs [heartwood|motherlode|gearhead]
// (naming one game leaves out the item shop's own check at the end; ONLY=item runs just that one)
import assert from 'node:assert/strict';
import fsx from 'node:fs';
import { CATALOG, BASE, fs, world, apiCalls, ALICE, BOB, seed, bal, owns, open, openShop, shot, run } from './harness.mjs';
import { resetLimits } from '../../../functions/_lib.js';

const PC = { width: 1440, height: 900 }, GAMES = ['heartwood', 'motherlode', 'gearhead'].filter(g => !process.argv[2] || process.argv.slice(2).includes(g));
const start = () => { world(); resetLimits(); CATALOG.PUBLIC = true; };
const waiting = (uid) => { const g = fs.docs.get('wallets/' + uid).fields.grants; return g && g.arrayValue.values ? g.arrayValue.values.length : 0; };
const url = (g) => BASE + '/e63334287a3deaa3/' + g + '/';
async function play(page, g, signedOut) {
  await page.goto(url(g));
  await page.waitForFunction(out => window.TycoonShop && TycoonShop.available() && (out ? TycoonShop.state().signedIn === false : TycoonShop.state().ready), !!signedOut, { timeout: 25000 });
}
async function computer(uid, g) { const c = await open(PC, { uid, paymentsOn: true }); await play(c.page, g, !uid); return c; }
// What the save on this computer says: its cash gifts are counted by the receipts it has used.
const receipts = (page, g) => page.evaluate(g => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith(g) || /bak/.test(k)) continue; try { const v = JSON.parse(localStorage.getItem(k)), r = (v.d || v.s || v.data || v).redeemed; if (Array.isArray(r)) return r.length; } catch (e) {} } return -1; }, g);
const shop = (page, part) => page.evaluate(s => TycoonShop.open(s), part || '');
const btn = (k) => '[data-a="buy"][data-k="' + k + '"]';
const tap2 = async (page, k) => { await page.locator(btn(k)).first().click(); await page.locator(btn(k) + '.sure').first().click(); };
const quiet = (page) => page.waitForFunction(() => !document.querySelector('[data-a="buy"][disabled]') && !TycoonShop.state().grants.length, null, { timeout: 12000 });
const price = (page, id) => page.evaluate(id => TycoonShop.price(id), id);
const posts = () => apiCalls.filter(c => c === 'POST wallet/tycoon').length;

const tests = [];
for (const g of GAMES) tests.push(
  [g + ': a pass is charged once at the price shown, works at once, and is there on another computer but not for another player', async () => {
    start(); seed(ALICE, { balance: 1000 }); seed(BOB, { balance: 1000 });
    const a = await computer(ALICE, g); await shop(a.page);
    const cost = 24 * 17; assert.match(await price(a.page, 'x2'), /24/);
    await a.page.locator(btn('pass:x2')).first().click(); await a.page.waitForTimeout(300);
    assert.equal(bal(ALICE), 1000, 'the first tap only asks');
    await a.page.locator(btn('pass:x2') + '.sure').first().click();
    await a.page.waitForFunction(k => TycoonShop.state().owned.includes(k), 'ty:' + g + ':x2');
    assert.equal(bal(ALICE), 1000 - cost); assert.deepEqual(owns(ALICE), ['ty:' + g + ':x2']);
    assert.equal(await a.page.locator(btn('pass:x2')).count(), 0, 'no second Buy for something owned');
    const on = (p) => p.evaluate(g => TycoonShop.perksNow(g).x2, g);
    assert.ok(await on(a.page), 'the perk is on without a reload');
    await a.browser.close();
    const b = await computer(ALICE, g); assert.ok(await on(b.page), 'the same account on another computer'); await b.browser.close();
    const c = await computer(BOB, g); assert.ok(!await on(c.page), 'not another player'); await c.browser.close();
    assert.equal(bal(ALICE), 1000 - cost);
  }],
  [g + ': cash is charged once and arrives once, also when the connection drops while paying or while it is handed over', async () => {
    start(); seed(ALICE, { balance: 1000 });
    const { browser, page } = await computer(ALICE, g), one = 23;
    await shop(page, 'cash'); await tap2(page, 'prod:cash5'); await quiet(page);
    assert.equal(bal(ALICE), 1000 - one); assert.equal(waiting(ALICE), 0, 'nothing left waiting');
    await page.waitForTimeout(700); assert.equal(await receipts(page, g), 1);
    // cut('buy'): the server takes the purchase but its answer never arrives. cut('claim'): the same for "handed over".
    const cut = (kind) => page.evaluate(kind => {
      const f = window.fetch; let done = false;
      window.fetch = function (u, o) {
        const p = f.apply(this, arguments), b = /wallet\/tycoon/.test(u) && o && o.body ? JSON.parse(o.body) : null;
        if (!b || done || (b.claim ? 'claim' : 'buy') !== kind) return p;
        done = true; return p.then(() => { throw new TypeError('Failed to fetch'); });
      };
    }, kind);
    await cut('buy'); await tap2(page, 'prod:cash5'); await page.waitForFunction(() => !document.querySelector('[data-a="buy"][disabled]'));
    assert.equal(bal(ALICE), 1000 - 2 * one); assert.equal(waiting(ALICE), 1, 'paid for and still owed');
    await play(page, g); await quiet(page); await page.waitForTimeout(700);
    assert.equal(await receipts(page, g), 2, 'it came on the next visit'); assert.equal(waiting(ALICE), 0); assert.equal(bal(ALICE), 1000 - 2 * one);
    await shop(page, 'cash'); await cut('claim'); await tap2(page, 'prod:cash5'); await page.waitForTimeout(700);
    assert.equal(await receipts(page, g), 3); await play(page, g); await quiet(page); await page.waitForTimeout(700);
    assert.equal(await receipts(page, g), 3, 'not handed over twice'); assert.equal(waiting(ALICE), 0); assert.equal(bal(ALICE), 1000 - 3 * one);
    await browser.close();
  }],
  [g + ': signed out it asks for Google and charges nobody; without enough emeralds it sells nothing', async () => {
    start(); seed(ALICE, { balance: 5 }); const before = posts();
    const o = await computer('', g); await o.page.evaluate(() => { window.__asked = 0; const f = SiteAccount.signIn; SiteAccount.signIn = function () { window.__asked++; return f.apply(this, arguments); }; }); await shop(o.page, 'cash');
    await tap2(o.page, 'prod:cash5'); await o.page.waitForTimeout(500);
    assert.equal(await o.page.evaluate(() => window.__asked), 1, 'the Google sign-in was opened');
    assert.ok(await receipts(o.page, g) <= 0, 'no cash given'); assert.equal(posts(), before, 'the server was never asked to sell');
    await o.browser.close();
    const p = await computer(ALICE, g); await shop(p.page, 'cash');
    await tap2(p.page, 'prod:cash5'); await p.page.getByText(/You need 1 emerald 1 mango more\. (Tap|Click) \+ for emeralds\./).waitFor();   // Idle Mine says Click on a computer
    assert.ok(posts() > before, 'the server was asked and said no');
    assert.equal(bal(ALICE), 5); assert.equal(waiting(ALICE), 0); assert.deepEqual(owns(ALICE), []);
    await p.browser.close();
  }],
  [g + ': below zero after a refund it says so, shows by how much and sells nothing, in English and Spanish', async () => {
    for (const lang of ['en', 'es']) {
      const es = lang === 'es'; start(); seed(ALICE, { balance: -40 });   // 2 emeralds 6 mangos below
      const c = await open(PC, { uid: ALICE, paymentsOn: true, lang }); await play(c.page, g); await shop(c.page, 'cash');
      assert.equal(await c.page.locator('.ts-bal').first().evaluate(e => e.childNodes[1].textContent), es ? '−2 esmeraldas 6 mangos' : '−2 emeralds 6 mangos');
      await tap2(c.page, 'prod:cash5'); await c.page.getByText(es ? 'Tu saldo está por debajo de cero después de un reembolso o una disputa.' : 'Your wallet is below zero after a refund or chargeback.').waitFor();
      assert.equal(bal(ALICE), -40); assert.equal(waiting(ALICE), 0); await shot(c.page, 'tycoon-below-zero-' + g + '-' + lang);
      if (es) assert.deepEqual(await c.page.evaluate(w => w.filter(x => BackRoomLang.t(x) === x), REASONS.filter(x => !/chest|gift|note|looks|reroll|send it|captains|not enough|emeralds are/i.test(x))), [], 'no Spanish for these');
      await c.browser.close();
    }
  }]);
// Every reason the server gives for selling nothing has its Spanish, in the item shop too.
const REASONS = [...fsx.readFileSync(new URL('../../../functions/_wallet.js', import.meta.url), 'utf8').matchAll(/(?:'\w+', (?:gift \? )?|error: | : )'([A-Z][^']+\.)'(?! \+)/g)].map(m => m[1]);
if (GAMES.length !== 1) tests.push(['the item shop has Spanish for every reason the server gives', async () => {
  start(); seed(ALICE, { balance: 5 }); assert.ok(REASONS.length > 25, 'found the reasons: ' + REASONS.length);
  const { browser, page } = await open(PC, { uid: ALICE, paymentsOn: true, lang: 'es' }); await openShop(page, {});
  assert.deepEqual(await page.evaluate(w => w.filter(x => BackRoomLang.t(x) === x), REASONS), [], 'no Spanish for these'); await browser.close();
}]);
run(tests);
