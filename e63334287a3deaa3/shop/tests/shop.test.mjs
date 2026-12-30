// The shop page in a real browser (Playwright), with the server wallet. The page's requests to https://ascoding11.com/api
// are answered by the real Pages Functions (functions/api/*) running here in node over the fake Firestore and Stripe of
// tests/fakes.mjs: no real Stripe, Firestore, Realtime Database or Google is reached (firebaseio, gstatic, account.js,
// analytics and fonts are blocked; account.js is replaced by a stand-in Google sign-in).
//   python3 -m http.server 8962   (from the repo root, in another terminal)
//   node e63334287a3deaa3/shop/tests/shop.test.mjs
import assert from 'node:assert/strict';
import { CATALOG, DROPS, webhook, stripeSig, execFileSync, SHOP, HUB, FAKE_WH, env, fs, st, world, livePrice, apiCalls, ALICE, BOB, CAP, seed, bal, owns, open, openShop, shot, noOverlap, twoTap, run } from './harness.mjs';

const CHEST = CATALOG.CHEST_PRICE;   // whole mangos
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const SIZES = [['laptop', { width: 1366, height: 768 }], ['phone', { width: 390, height: 844 }]];
// A drop's Open button, an item of it that is worst or best, and what one is worth when it comes back (the server's own sums).
const OPEN1 = id => `.drop[data-drop="${id}"] [data-pack="${id === 'draw' ? 'draw-1' : id}"]`;
const back = id => Math.round(DROPS[id].base * CATALOG.REFUND_SHARE);
const tab = (page, t) => page.click(`.tabs button[data-tab="${t}"]`);
const giftTo = async (page, id) => {
  await page.evaluate(() => { window.BackRoomWallet.giftPeople = () => Promise.resolve([{ uid: 'bobBBBBBBBBBBBBBBBBBBBBBBBB2', n: 'Bob', from: 'online' }]); });
  await page.evaluate(i => window.__shop.giftDialog(i), id); await page.click('#giftdlg button[data-to]');
};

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
    await twoTap(page, OPEN1('draw'));
    await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.equal(fs.docs.get('wallets/' + CAP).fields.balance.integerValue, '0');
    await shot(page, sz + '-preview-chest');
    await page.click('#reveal .done:not(.go):not([data-reroll])');
    // a gift to Bob (who has a wallet), free for a captain
    await giftTo(page, 'draw-1'); await page.fill('#gnote', 'From the captain');
    await page.click('#gyes');
    await page.waitForSelector('#giftdlg', { state: 'detached', timeout: 8000 });
    assert.equal(owns(BOB).length, 1, 'Bob owns what the gift rolled');
    // emeralds: Buy goes to Stripe Checkout (the test stand-in page)
    await tab(page, 'emeralds');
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

  test(sz + ': PAYMENTS on: balance, open drops by chance, nothing sold on its own, send a gift, buy emeralds and come back to the new balance', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 2000 }); seed(BOB, {});
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    assert.equal(await page.textContent('#wEm').then(t => t.trim()), '117');   // 2000 mangos = 117 emeralds 11 mangos
    assert.match(await page.textContent('#wMa'), /11\/17/);
    assert.equal(await page.isVisible('#testTag'), false, 'no Test mode tag with a live key');
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-open');
    // the Locker shows every item with its chance, and has nothing to buy
    await tab(page, 'locker');
    assert.equal(await page.locator('#t-locker [data-pack], #t-locker [data-gift]').count(), 0, 'no Buy or Gift in the locker');
    assert.match(await page.textContent('#t-locker .item.locked .lock'), /^[\d.]+% in /);
    assert.deepEqual(await page.evaluate(() => ['item:pom-beanie', 'pom-beanie'].map(i => window.BackRoomCosmetics.pack(i))), [null, null], 'no pack is one chosen item');
    await shot(page, sz + '-locker');
    // the odds of a drop are written out, and add up to 100
    await tab(page, 'packs');
    const odds = await page.evaluate(() => window.BackRoomCosmetics.drops().concat(window.BackRoomCosmetics.drops('boostball')).map(d => d.items.reduce((t, id) => t + window.BackRoomCosmetics.chance(d, id), 0)));
    assert.ok(odds.length > 5); odds.forEach(x => assert.ok(Math.abs(x - 1) < 1e-9, 'chances add up: ' + x));
    // one tap only asks; the second opens it, and the server says what came out
    await page.click(OPEN1('draw')); await page.waitForTimeout(300); assert.equal(bal(ALICE), 2000, 'one tap opens nothing');
    await page.click(OPEN1('draw')); await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.equal(bal(ALICE), 2000 - CHEST); assert.equal(owns(ALICE).length, 1);
    assert.equal(await page.textContent('#reveal .cn'), await page.evaluate(id => window.BackRoomCosmetics.item(id).name, owns(ALICE)[0]));
    await shot(page, sz + '-reveal');
    await page.click('#reveal .done:not(.go):not([data-reroll])');
    // an accessory drop, a gift at the same price, rolled for Bob
    await twoTap(page, OPEN1('drop:acc')); await page.waitForSelector('#reveal .card', { timeout: 8000 }); await page.click('#reveal .done:not(.go):not([data-reroll])');
    const after = bal(ALICE); assert.equal(after, 2000 - CHEST - DROPS['drop:acc'].base);
    await giftTo(page, 'drop:acc'); await page.click('#gyes'); await page.waitForSelector('#giftdlg', { state: 'detached', timeout: 8000 });
    const HAT = DROPS['drop:acc'].base;
    assert.equal(bal(ALICE), after - HAT); assert.equal(owns(BOB).length, 1); assert.equal(owns(ALICE).length, 2);
    // emeralds: Checkout, then Stripe's webhook, then back to the shop
    await tab(page, 'emeralds'); await page.click('button[data-emerald="emeralds-39"]');
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 8000 });
    const s = st.sessions[st.sessions.length - 1];
    assert.equal(s.params['metadata[uid]'], ALICE);
    const raw = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', livemode: true, created: Math.floor(Date.now() / 1000), data: { object: {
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

  test(sz + ': the games: found by name, and each opens its sheet, with every item and its chance, its kinds, and the Open buttons', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 2000 });
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    const games = await page.evaluate(() => Object.keys(window.BackRoomCosmetics.GAMES).filter(g => window.BackRoomCosmetics.drops(g).length).length), shown = () => page.locator('#t-packs .game:visible').count();
    assert.equal(await shown(), games, 'every game with drops has a picture');
    await page.fill('#gfind', 'zzzz'); assert.equal(await shown(), 0); assert.equal(await page.isVisible('#t-packs .empty'), true);
    await page.fill('#gfind', 'boostb'); assert.equal(await shown(), 1); assert.equal(await page.isVisible('#t-packs .empty'), false);
    await page.click('#t-packs .game:visible'); await page.waitForSelector('#dropdlg');
    const D = 'drop:boostball', said = () => page.evaluate(() => { const d = window.BackRoomCosmetics.drop(document.querySelector('#dropdlg [data-kind][aria-pressed="true"]').dataset.kind); return { id: d.id, want: d.items.length, tiles: document.querySelectorAll('#dropdlg .item').length, odds: [...document.querySelectorAll('#dropdlg .odds li')].map(e => parseFloat(e.textContent.match(/[\d.]+(?=%)/)[0])).reduce((a, b) => a + b, 0), each: [...document.querySelectorAll('#dropdlg .rh small')].map(e => e.textContent) }; });
    let s = await said(); assert.equal(s.id, D); assert.equal(s.tiles, s.want); assert.ok(Math.abs(s.odds - 100) < 0.3, 'odds add up: ' + s.odds); assert.ok(s.each.length >= 4 && s.each.every(x => /^[\d.]+% each$/.test(x)), s.each.join());
    await shot(page, sz + '-sheet');
    const K = await page.locator('#dropdlg [data-kind]').nth(1).getAttribute('data-kind'); await page.click(`#dropdlg [data-kind="${K}"]`);
    s = await said(); assert.equal(s.id, K); assert.equal(s.tiles, s.want);
    // opened from the sheet: one tap asks and moves nothing, the second opens; the sheet is still there afterwards
    await page.evaluate(() => { document.querySelector('#dropdlg .mid').scrollTop = 200; });
    const B = `#dropdlg [data-pack="${K}"]`; await page.click(B); assert.match(await page.textContent(B), /Tap again/); assert.equal(bal(ALICE), 2000);
    await page.click(B); await page.waitForSelector('#reveal .card', { timeout: 8000 }); assert.equal(bal(ALICE), 2000 - DROPS[K].base); assert.ok(DROPS[K].items.includes(owns(ALICE)[0]));
    await page.keyboard.press('Escape'); assert.equal(await page.$('#reveal'), null); assert.equal(await page.isVisible('#dropdlg'), true, 'Escape closes only the reveal');
    assert.equal(await page.locator('#dropdlg .item.got').count(), 1, 'the new item is ticked'); assert.equal(await page.evaluate(() => document.querySelector('#dropdlg .mid').scrollTop), 200, 'and the list stays where it was');
    await page.click('#dropdlg [data-gift]'); await page.waitForSelector('#giftdlg'); await page.keyboard.press('Escape'); assert.equal(await page.$('#giftdlg'), null); assert.equal(await page.isVisible('#dropdlg'), true, 'Escape closes only the gift');
    await page.keyboard.press('Escape'); assert.equal(await page.$('#dropdlg'), null); assert.equal(await page.inputValue('#gfind'), 'boostb', 'the search is still there'); assert.equal(await shown(), 1);
    // the same sheet from a chest's own button
    await page.click('.drop[data-drop="draw"] .see'); assert.equal(await page.locator('#dropdlg .item').count(), 100); await page.click('#dropdlg .x'); assert.equal(await page.$('#dropdlg'), null);
    assert.deepEqual(await noOverlap(page), []);
    await browser.close();
  });

  test(sz + ': PAYMENTS on, signed out: "Buying needs a Google sign-in", nothing is bought', async () => {
    world(); CATALOG.PUBLIC = true;
    const { browser, page } = await open(vp, { uid: '', paymentsOn: true });
    await openShop(page, {});
    assert.equal(await page.isVisible('#signinNote'), true);
    assert.match(await page.textContent('#signinNote'), /Buying needs a Google sign-in/);
    assert.match(await page.textContent(OPEN1('draw')), /Sign in to buy/);
    await page.click(OPEN1('draw'));
    await page.waitForFunction(() => /Google sign-in/.test(document.getElementById('toast').textContent));
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-signed-out');
    assert.equal(fs.writes, 0);
    await browser.close();
  });

  test(sz + ': live prices: the shop shows the price set on the admin page, and a price raised while the page is open is refused, not charged, until the page shows it', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 5000 });
    // The owner raises every price: the accessory drop is priced from what is in it, so it moves too (the skin chest doesn't).
    const D = 'drop:acc', M0 = DROPS[D].base; await livePrice({ scale: 2 }, Date.now() - 2000);
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    const price = () => page.evaluate(d => window.BackRoomCosmetics.drop(d).price, D), M1 = await price();
    assert.ok(M1 > M0, 'the page shows the live price: ' + M1);
    assert.equal(await page.evaluate(() => window.BackRoomCosmetics.drop('draw').price), CHEST);
    // Raised again while the page is open: opening at the price the page showed is refused, and nothing is charged.
    await livePrice({ scale: 3 }, Date.now() - 1000);
    await twoTap(page, OPEN1(D));
    await page.waitForFunction(() => /price just changed/.test(document.getElementById('toast').textContent), null, { timeout: 8000 });
    assert.equal(bal(ALICE), 5000); assert.equal(await page.evaluate(() => window.BackRoomWallet.balance()), 5000); assert.deepEqual(owns(ALICE), []);
    // The page now shows the new price (the refusal carries the prices in force) ...
    await page.waitForFunction(([d, m]) => window.BackRoomCosmetics.drop(d).price > m, [D, M1], { timeout: 8000 }); const M2 = await price();
    assert.deepEqual(await noOverlap(page), []);
    await shot(page, sz + '-live-price');
    // ... and opening again, at that price, charges exactly it.
    await twoTap(page, OPEN1(D)); await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.equal(bal(ALICE), 5000 - M2); assert.equal(owns(ALICE).length, 1);
    await browser.close();
  });

  test(sz + ': the monthly reroll: one swap of one roll, for free, final; then none until the month is over, however long none was used', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 2000, created: 1 });   // an old account that never used one still has one
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {});
    assert.equal(await page.locator('[data-reroll]').count(), 0, 'nothing opened yet, so nothing to swap');
    for (const d of ['draw', 'drop:acc']) { await twoTap(page, OPEN1(d)); await page.waitForSelector('#reveal .card', { timeout: 8000 }); await page.click('#reveal .done:not(.go):not([data-reroll])'); }
    const paid = bal(ALICE), had = owns(ALICE); assert.equal(had.length, 2);
    await page.waitForSelector('.redo [data-reroll]'); assert.equal(await page.evaluate(() => window.BackRoomWallet.rerollLeft()), 1);
    assert.match(await page.textContent('.redo'), /You have 1 reroll this month/);
    assert.deepEqual(await noOverlap(page), []); await page.locator('.redo').first().scrollIntoViewIfNeeded(); await shot(page, sz + '-reroll');
    // one tap asks, the second swaps: the old one goes back, a new one from the same drop comes, nothing is charged
    const b = page.locator('.redo [data-reroll]').first(), was = await b.evaluate(e => e.closest('li').querySelector('.in').textContent);
    await b.click(); await page.waitForTimeout(300); assert.deepEqual(owns(ALICE), had, 'one tap swaps nothing');
    await page.locator('.redo [data-reroll]').first().click(); await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.match(await page.textContent('#reveal .say'), new RegExp('^' + was.replace(/[^\w ]/g, '.') + ' went back\\. You got '));
    assert.equal(await page.locator('#reveal [data-reroll]').count(), 0, 'a reroll is final'); await shot(page, sz + '-rerolled');
    const now = owns(ALICE), name = id => page.evaluate(i => window.BackRoomCosmetics.item(i).name, id);
    assert.equal(now.length, 2); assert.equal(now.filter(x => had.includes(x)).length, 1, 'one kept, one swapped'); assert.equal(await name(had.find(x => !now.includes(x))), was); assert.equal(bal(ALICE), paid);
    await page.click('#reveal .done:not(.go):not([data-reroll])');
    // used up: no buttons, the page says when the next one comes, and asking the server anyway is refused
    assert.equal(await page.locator('[data-reroll]').count(), 0); await tab(page, 'history'); assert.match(await page.textContent('#t-history .redo'), /You used this month.s reroll\. The next one comes on /);
    await tab(page, 'packs'); await twoTap(page, OPEN1('draw')); await page.waitForSelector('#reveal .card', { timeout: 8000 }); assert.equal(await page.locator('#reveal [data-reroll]').count(), 0);
    const no = await page.evaluate(() => window.BackRoomWallet._reroll(window.BackRoomWallet.rolls()[0].id).then(r => r, e => ({ ok: false, reason: e.reason })));
    assert.notEqual(no.ok, true); assert.equal(owns(ALICE).length >= 2, true);
    await browser.close();
  });

  test(sz + ': inside a game (?in=boostball): its own drops first, the site’s chests and the same emeralds beside them, Checkout in a new tab, no links away', async () => {
    world(); CATALOG.PUBLIC = true; seed(ALICE, { balance: 2000 });
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, { query: '?in=boostball' });
    const seen = await page.evaluate(() => ({ h: [...document.querySelectorAll('h1')].filter(e => e.offsetWidth).map(e => e.textContent).join(), tabs: [...document.querySelectorAll('.tabs button')].filter(b => b.offsetWidth).map(b => b.dataset.tab), drops: [...document.querySelectorAll('.drop')].filter(e => e.offsetWidth).map(e => e.dataset.drop) }));
    assert.match(seen.h, /Boostball/); assert.deepEqual(seen.tabs, ['game', 'packs', 'emeralds', 'history']);
    assert.ok(seen.drops.length >= 4 && seen.drops.every(d => /^drop:boostball/.test(d)), 'only Boostball’s drops: ' + seen.drops);
    assert.deepEqual(await noOverlap(page), []); await shot(page, sz + '-in-boostball');
    // Escape closes the sheet first, and only then the shop
    await page.evaluate(() => { window.__told = []; window.parent.postMessage = m => window.__told.push(m.gs); Object.defineProperty(window, 'parent', { value: { postMessage: m => window.__told.push(m.gs) } }); });
    await page.click('.drop .see'); await page.keyboard.press('Escape'); assert.equal(await page.$('#dropdlg'), null);
    assert.deepEqual(await page.evaluate(() => window.__told), [], 'the shop stays open'); await page.keyboard.press('Escape'); assert.deepEqual(await page.evaluate(() => window.__told), ['close']);
    const D = seen.drops[1]; await twoTap(page, OPEN1(D)); await page.waitForSelector('#reveal .card', { timeout: 8000 });
    assert.equal(bal(ALICE), 2000 - DROPS[D].base); assert.ok(DROPS[D].items.includes(owns(ALICE)[0]), 'it came out of that drop'); await page.click('#reveal .done:not(.go):not([data-reroll])');
    await tab(page, 'emeralds'); assert.equal(await page.locator('button[data-emerald]').count(), 6, 'the same emerald packs');
    const [pop] = await Promise.all([page.waitForEvent('popup'), page.click('button[data-emerald="emeralds-7"]')]);
    await pop.waitForURL(/checkout\.stripe\.com/, { timeout: 8000 }); assert.match(page.url(), /in=boostball/, 'the game’s page stays');
    assert.equal(st.sessions.at(-1).params['metadata[uid]'], ALICE);
    await browser.close();
  });
}

// (The closed page was pixel-identical too until the shop's new look of December 2026; its words still are the same.)
test('everything off: the shop and the Back Room page say and do the same as before the server wallet', async () => {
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
    await browser.close();
    return out;
  };
  for (const [url, uid] of [[SHOP, ALICE], [SHOP, CAP], [HUB, ALICE]]) {
    const a = await look(true, url, uid), b = await look(false, url, uid);
    assert.equal(b.text, a.text, url); assert.equal(b.chip, false); assert.equal(b.topbar, a.topbar); assert.equal(b.wallet, null); assert.equal(b.cos, null); assert.equal(b.preview, null);
    assert.deepEqual(b.api, []);
  }
});

// ---------- All sales are final, and Payment help ----------
for (const [sz, vp] of SIZES.concat([['phone-sideways', { width: 844, height: 390 }]])) {
  test(sz + ': "All sales are final" under every emerald Buy button; Payment help validates, sends one "Payment help:" note a day', async () => {
    world(); CATALOG.PUBLIC = true;
    seed(ALICE, { balance: 2000, recent: [{ t: Date.now() - 60000, d: 663, b: 2000, w: 'Bought Emerald Pouch (39 emeralds)', r: 'cs_test_helpme' }] });
    const { browser, page } = await open(vp, { uid: ALICE, paymentsOn: true });
    await openShop(page, {}); await tab(page, 'emeralds');
    const finals = await page.$$eval('.pack button[data-emerald]', bs => bs.map(b => (b.nextElementSibling && b.nextElementSibling.className === 'final' && b.nextElementSibling.textContent) || ''));
    assert.equal(finals.length, 6); finals.forEach(f => assert.equal(f, 'All sales are final. No refunds.'));
    const terms = await page.$eval('[data-terms]', a => ({ href: new URL(a.href).pathname, blank: a.target, line: a.parentElement.textContent }));
    assert.deepEqual(terms, { href: '/terms/', blank: '_blank', line: 'Under 18? Ask a parent or guardian before you buy. · Terms' });
    await page.locator('[data-payhelp]').first().scrollIntoViewIfNeeded();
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
  await openShop(page, {}); await tab(page, 'emeralds');
  await page.waitForFunction(() => document.querySelector('.pack .final') && document.querySelector('.pack .final').textContent === 'Todas las ventas son definitivas. No hay reembolsos.');
  assert.equal((await page.textContent('[data-payhelp]')).trim(), 'Ayuda con un pago');
  assert.equal(await page.$eval('[data-terms]', a => a.parentElement.textContent), '¿Tienes menos de 18? Pregúntale a tu madre, tu padre o tu tutor antes de comprar. · Términos');
  await page.click('[data-payhelp]');
  await page.fill('#hmail', 'x'); await page.click('#hyes');
  await page.waitForFunction(() => document.getElementById('herr').textContent === 'Escribe un email válido para que podamos responderte.');
  await page.fill('#hmail', 'parent@example.com'); await page.fill('#hwhat', 'No llegaron'); await page.click('#hyes');
  await page.waitForFunction(() => document.getElementById('hok').textContent === 'Enviado. Te escribiremos por email, normalmente en unos días.');
  assert.ok((await page.evaluate(() => window.__sent[0])).startsWith('Payment help: No llegaron'), 'the note itself stays "Payment help:" for the admin filter');
  await shot(page, 'phone-payhelp-es');
  await browser.close();
});

test('Spanish: what a buyer reads, from prices to the wallet, and back to English', async () => {
  world(); CATALOG.PUBLIC = true;
  const T = Date.now(), rows = ['Bought Emerald Pouch (39 emeralds)', 'Bought Skin Chest', 'Back for a duplicate', 'Back for 3 duplicates', 'Duplicate given back for a reroll', 'Reroll: Night Owl to Red Fox',
    'Gift to Bob: Skin Chest', 'Gift from Bob: Skin Chest', 'Taken back (refund): Emerald Pouch', 'Given back (chargeback won): Emerald Sack'];
  seed(ALICE, { balance: 1709, recent: rows.map((w, i) => ({ t: T - (i + 1) * 6e4, d: 17, b: 100, w, r: 'x' + i })) });
  const { browser, page } = await open(SIZES[0][1], { uid: ALICE, paymentsOn: true, lang: 'es' });
  const says = (sel, re) => page.waitForFunction(([s, r]) => { const e = document.querySelector(s); return e && new RegExp(r).test(e.innerText || e.textContent); }, [sel, re.source], { timeout: 8000 });
  await openShop(page, {});
  await says('#t-packs', /Común 60%[\s\S]*Uno repetido te devuelve 1 esmeralda 11 mangos\./);
  await tab(page, 'emeralds');
  await says('#t-emeralds', /39\s+esmeraldas[\s\S]*Bolsita de esmeraldas[\s\S]*Comprar por \$4\.99/);
  await tab(page, 'history');
  await says('#t-history', /Compraste Bolsita de esmeraldas \(39 esmeraldas\)/);
  const h = await page.innerText('#t-history');
  for (const w of ['Compraste Cofre de skins', 'Devuelto por algo repetido', 'Devuelto por 3 cosas repetidas', 'Algo repetido, devuelto para un cambio', 'Cambio: Night Owl por Red Fox', 'Regalo para Bob: Cofre de skins', 'Regalo de Bob: Cofre de skins', 'Retirado (reembolso): Bolsita de esmeraldas', 'Devuelto (disputa resuelta): Saco de esmeraldas']) assert.ok(h.includes(w), w);
  assert.doesNotMatch(h, /\b(Bought|Back for|Gift|Taken back|Given back|emeralds?)\b/);
  assert.equal(await page.evaluate(() => window.BackRoomWallet.format(9)), '9 mangos');
  assert.equal(await page.evaluate(() => window.BackRoomWallet.format(17)), '1 esmeralda');
  await shot(page, 'laptop-wallet-es');
  // the way back from Stripe after leaving its page
  await openShop(page, { query: '?purchase=cancel&sku=emeralds_39' });
  await says('#toast', /Cancelaste el pago: no se te cobró nada\./);
  assert.equal(await page.evaluate(() => window.BackRoomWallet.balance()), 1709);
  // switching the language redraws words the page put together itself
  await page.evaluate(() => window.BackRoomLang.set('en')); await tab(page, 'history');
  await says('#t-history', /Bought Emerald Pouch \(39 emeralds\)/);
  assert.doesNotMatch(await page.innerText('#t-history'), /Compraste|esmeralda|Devuelto|Regalo/);
  await browser.close();
});

await run(tests);
