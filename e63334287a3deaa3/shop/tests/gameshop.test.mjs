// The shop inside every game (../../gameshop.js), and the rule that a locker offers only what its player has won.
//   python3 -m http.server 8962   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/shop/tests/gameshop.test.mjs            the tags, then every locker in a real browser (about a minute)
//   node e63334287a3deaa3/shop/tests/gameshop.test.mjs coil spire only these games;  TAGS=1: only the tags, no browser
// Payments are switched on inside the test only (window.__gameshopOpen), and /api/owned is answered here: nothing real is
// reached but the pages' own three.js, fetched once from its CDN with curl and kept in the system's temporary folder.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
import { OWNERS } from '../../../functions/_captains.js';
const BR = path.resolve(import.meta.dirname, '../..'), ROOT = path.dirname(BR);
const BASE = 'http://localhost:' + (process.env.PORT || 8962), CAP = OWNERS[0], WINNER = 'winnerWWWWWWWWWWWWWWWWWWWWWW1';
const only = process.argv.slice(2); let failed = 0;
const say = (ok, what, why) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || !why ? '' : '\n         ' + why)); if (!ok) failed++; };

// ---------------- The tags ----------------
const read = p => fs.readFileSync(p, 'utf8');
const g = { addEventListener() {}, location: { hostname: 'x', pathname: '/', search: '', hash: '' }, navigator: {}, CustomEvent: function () {}, setTimeout, console };
g.localStorage = g.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.document = { addEventListener() {}, dispatchEvent() {}, readyState: 'complete', documentElement: {}, head: { appendChild() {} }, createElement: () => ({ style: {} }), querySelector: () => null, getElementById: () => null };
g.window = g; vm.createContext(g); vm.runInContext(read(BR + '/cosmetics.js'), g);
const C = g.BackRoomCosmetics, attr = (tag, a) => (new RegExp(' data-' + a + '="([^"]*)"').exec(tag) || [])[1];
const cards = [...new Set([...read(BR + '/index.html').matchAll(/href="(?:\/e63334287a3deaa3\/)?([a-z0-9-]+)\/(?:index\.html)?"/g)].map(m => m[1]))].filter(d => !['shop', 'm', 'daily', 'replays'].includes(d) && fs.existsSync(BR + '/' + d + '/index.html'));
const pages = cards.map(d => [d, BR + '/' + d]).concat([['boxed', ROOT + '/boxed'], ['hype-cycle-exchange', ROOT + '/hype-cycle-exchange']]);
const TAG = {};
for (const [d, dir] of pages) {
  const page = read((d === 'warzone' ? BR + '/ironveil' : dir) + '/index.html');      // (Warzone's page opens the campaign's, which writes the tag for both)
  const m = /<script src="[^"]*gameshop\.js"[^\n]*/.exec(page) || /shop = ' data-game="[^\n]*/.exec(page);
  if (!m) { say(false, d + ' has the shop in it', 'no gameshop.js tag in its index.html'); continue; }
  TAG[d] = m[0];
}
say(true, Object.keys(TAG).length + ' games have the shop in them');
for (const [d, tag] of Object.entries(TAG)) {
  const gate = attr(tag, 'gate'), items = (attr(tag, 'items') || '').split(' ').filter(Boolean), lock = attr(tag, 'locker'), dir = pages.find(p => p[0] === d)[1];
  if (attr(tag, 'game') && attr(tag, 'game') !== d && !/IV_MP/.test(tag)) say(false, d + ': data-game', attr(tag, 'game'));
  if (!gate) continue;
  const code = fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f)).map(f => read(dir + '/' + f)).join('\n'), why = [];
  if (!new RegExp("may\\([^)]*,\\s*'" + gate + "'").test(code)) why.push('nothing here asks captains.js for "' + gate + '"');
  const want = [...new Set(C.gameItems(d).filter(i => !i.give).map(i => i.id.split('-').slice(0, 2).join('-')))];
  want.filter(p => !items.includes(p)).forEach(p => why.push('data-items is missing ' + p));
  items.filter(p => !C.gameItems(d).some(i => i.id.startsWith(p + '-'))).forEach(p => why.push('data-items: nothing starts with ' + p));
  if (!lock && d !== 'boostball') why.push('no data-locker'); else if (lock && !code.includes("'" + lock.slice(1) + "'") && !code.includes('id="' + lock.slice(1) + '"')) why.push('no ' + lock + ' here');
  if (!/GameShop/.test(code) && !/GameShop/.test(read(BR + '/outfits.js'))) why.push('its locker never asks GameShop what is owned');
  if (why.length) say(false, d + "'s tag", why.join('; '));
}
if (!failed) say(true, 'every tag matches its game: gate, item prefixes and locker button');

// ---------------- The lockers ----------------
// the button that opens it (a selector, or its words), its tabs, its tiles
const BF = ['#bfWr .bf-tabs button', '#bfWr .bf-grid button'], WD = ['#wdTabs button', '#wdGrid button'];
const LOCKERS = {
  '2048': ['#stylesRow', '#t48StTabs button', '#t48St .it'], 'gridpop': ['#stylesHelp', '#gpStTabs button', '#gpSt .it'], 'melon-merge': ['#stylesStart', '#mmStTabs button', '#mmSt .it'],
  'stackfall': ['#stylesMenu', '#sfStTabs button', '#sfSt .it'], 'flickerwood': ['#bWr', '#fwWrTabs button', '#fwWr .it'], 'patchwork-tower': ['#bWr', '#ptWrTabs button', '#ptWr .it'],
  'tidewick': ['#twWrBtn', '#twWr .tabs button', '#twWr .it'], 'asteroid-run': ['#wrOpen', '#wrTabs button', '.wr-grid button'], 'coil': ['#wardrobeBtn', '[role=tab][data-t]', '.writ'],
  'escapade': ['#wrBtn', ...BF], 'spire': ['#wrBtn', ...BF], 'turbo-trail': ['#wrBtn', ...BF], 'lanternhold': ['#wdOpen', ...WD], 'puffer-party': ['#wdOpen', ...WD], 'showdown': ['#wdOpen', ...WD], 'odd-one-out': ['#wdOpen', ...WD],
  'blockstorm': ['#kitOpen', '#kitTabs button', '.kit-tile'], 'sky-duel': ['#kitOpen', '#kitTabs button', '#kitGrid button'], 'backrooms-1v1': ['#lkOpen', '.lk-head .seg button', '.lk-tile'],
  'shell-crackers': ['#kitOpen', '#kitTabs button', '#kitGrid button'], 'chromaflage': ['#kitOpen', '.ktabs button', '.ktile'], 'drop-zone': ['#lockerBtn', '.lk-tabs button', '.lk-card'],
  'tumble-trials': ['#closetBtn', '#clTabs button', '.cl-it'], 'rampline': ['#gxOpen', '.cg-tabs button', '.cg-it'], 'rumble-karts': ['#bGarage', '.g-tabs button', '.g-tile'],
  'updraft': ['#gearMenu', '.gtabs button', '.gt:not(.lock)'], 'boostball': ['#kit', '.kit-tabs button', '.kit-grid button']
};
const FREE = { 'drop-zone': 1 };   // looks everyone may pick besides "none" (Battle Royale: the standard outfit and the Noob)
function lib(url) {
  const f = path.join(os.tmpdir(), 'gameshop-test-' + url.replace(/\W+/g, '_'));
  if (!fs.existsSync(f)) execFileSync('curl', ['-sSf', '-o', f, url]);
  return { path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } };
}
async function locker(browser, game) {
  const [btn, tabs, tiles] = LOCKERS[game], ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }), errors = [];
  const items = C.gameItems(game).filter(i => !i.give), by = {}; items.forEach(i => { (by[i.slot] = by[i.slot] || []).push(i.id); });
  const won = Object.values(by).flatMap(a => [a[0], a[a.length - 1]]);
  let pages = 0;
  await ctx.route(/^https?:\/\/(?!localhost)/, r => {
    const u = r.request().url();
    if (/\/api\/owned/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { [WINNER]: won } }) });
    return /cdnjs\.cloudflare\.com.*three/.test(u) ? r.fulfill(lib(u)) : r.abort();
  });
  const visit = async open => {
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    if (open) await page.addInitScript(() => { window.__gameshopOpen = true; });
    await page.goto(BASE + '/e63334287a3deaa3/' + game + '/', { waitUntil: 'load', timeout: 45000 }); pages++;
    await page.waitForFunction(() => window.__captains && window.GameShop, null, { timeout: 20000 });
    return page;
  };
  const shown = (page, s) => page.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length, s);
  const as = (page, uid) => page.evaluate(u => window.__captains.as(u), uid);
  const press = async page => { await page.waitForSelector(btn, { state: 'attached', timeout: 25000 }); if (btn !== '#kit') await page.evaluate(s => document.querySelector(s).click(), btn); await page.waitForFunction(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), tiles, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(600); };   // one press; a game may still be loading its map when it comes
  try {
    // payments off: a player sees neither the shop nor the locker, even one who has won something
    let page = await visit(false); await as(page, WINNER); await page.waitForTimeout(700);
    assert.equal(await shown(page, '#gameShopBtn,' + btn), 0, 'the shop or the locker shows before payments open');
    // a captain sees both, may pick anything, and picks something this player will not have won
    await as(page, CAP); await page.waitForSelector('#gameShopBtn', { state: 'attached', timeout: 15000 }); await press(page);
    await page.evaluate(s => { const t = document.querySelector(s); if (t) t.click(); }, tabs);
    const all = await page.evaluate(([s]) => { const v = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length); v[2].click(); return v.length; }, [tiles]);
    assert.ok(all > 3, 'a captain is offered everything (' + all + ')');
    await page.waitForTimeout(250); await page.close();
    // payments on: signed out there is a shop and no locker; the winner's locker opens, with only what they won
    page = await visit(true); await page.waitForSelector('#gameShopBtn', { state: 'attached', timeout: 15000 });
    assert.equal(await shown(page, btn), 0, 'the locker shows to someone who has won nothing');
    await as(page, WINNER); await page.waitForFunction(() => GameShop.any(), null, { timeout: 15000 }); await press(page);
    const n = await page.evaluate(s => document.querySelectorAll(s).length, tabs); let most = 0, none = 0;
    for (let i = 0; i < n; i++) {
      await page.evaluate(([s, i]) => document.querySelectorAll(s)[i].click(), [tabs, i]); await page.waitForTimeout(120);
      const [c, on] = await page.evaluate(s => { const v = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length); return [v.length, v.findIndex(e => e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on'))]; }, tiles);
      most += c; if (i === 0) none = on;
    }
    const slots = Object.keys(by).length + (game === 'updraft' ? 1 : 0), max = won.length + slots + (FREE[game] || 0) + (game === 'coil' ? 3 : 0);   // coil: some slots share a tab, with a "none" each
    assert.ok(most >= new Set(won).size, 'something won is missing: ' + most + ' tiles for ' + won.length + ' items');
    assert.ok(most <= max, 'more than what was won is offered: ' + most + ' tiles, at most ' + max);
    if (!FREE[game]) assert.equal(none, 0, 'a look that was not won is still worn');
    const words = await page.evaluate(() => { const w = document.createTreeWalker(document.body, 4), o = []; let x; while (x = w.nextNode()) if (/captains? only|only captains/i.test(x.nodeValue) && x.parentElement.getClientRects().length && !/^(SCRIPT|STYLE)$/.test(x.parentElement.tagName)) o.push(x.nodeValue.trim()); return o; });
    assert.deepEqual(words, [], 'a player is told it is for captains');
    // the shop over the game: opens, takes the keys, closes with Escape
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'locker-' + game + '.jpg'), type: 'jpeg', quality: 60 });
    await page.evaluate(() => { window.__keys = 0; document.addEventListener('keydown', () => window.__keys++); GameShop.open('game'); });
    await page.waitForSelector('#gameShop iframe', { timeout: 5000 });
    await page.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    assert.deepEqual(await page.evaluate(() => [window.__keys, GameShop.isOpen()]), [0, false], 'keys reach the game behind the shop, or Escape does not close it');
    assert.deepEqual([...new Set(errors)], [], 'page errors');
    say(true, game + ': ' + most + ' tiles for ' + won.length + ' items won, of ' + items.length);
  } catch (e) { say(false, game, String(e.message || e).replace(/\s+/g, ' ').slice(0, 300) + (errors.length ? ' | ' + errors[0] : '')); }
  await ctx.close();
}
if (!process.env.TAGS) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const queue = only.length ? only.filter(x => LOCKERS[x]) : Object.keys(LOCKERS);
  await Promise.all(Array.from({ length: +process.env.N || 4 }, async () => { while (queue.length) await locker(browser, queue.shift()); }));
  await browser.close();
}
console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
