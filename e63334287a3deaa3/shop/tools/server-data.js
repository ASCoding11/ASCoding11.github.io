/*
 * The server wallet's copy of the shop's numbers, made from the browser files so the two can't drift apart.
 *
 *   node e63334287a3deaa3/shop/tools/server-data.js          writes functions/_catalog.js, _captains.js, _namefilter.js and
 *                                                  _adminkey.js, and e63334287a3deaa3/shop/catalog/files.json
 *   node e63334287a3deaa3/shop/tools/server-data.js --check  writes nothing; fails (exit 1) if any of them is out of date
 *   node e63334287a3deaa3/shop/tools/server-data.js --prices [game]   writes nothing; checks everything, then prints each
 *                                                  game's price list (or one game's): dollars and mangos by rarity, per slot
 *
 * Run it (without --check) after changing anything the server must agree on, then commit the two files it writes:
 *   cosmetics.js   the price book (every item's price, itemPrice), chest price and duplicate refund, rarity weights, every
 *                  skin / accessory / game item id and rarity (and which are `give` items, never sold), every pack and
 *                  what it holds
 *   shop/catalog/  every game's back-end items (one file per game, read in name order after cosmetics.js): priced and
 *                  listed, but not on sale yet (`soon`), so the server refuses to sell, gift or count them; and its
 *                  products (CATALOG.PRODUCTS: Golf Tour's XP packs), checked against the game's own list (XP_PACKS)
 *   wallet.js      MANGOS_PER_EMERALD, EMERALD_PACKS (count and dollar price of each pack; its Stripe lookup key is the
 *                  pack id with _ for -, e.g. emeralds_7), and PAYMENTS.enabled (the one switch: while it is false the
 *                  server only serves captains)
 *   /namefilter.js the rude-word lists (WORDS, WHOLE, WORST, SAFE, LEET), kept in ROT13 as there, for the server's check of
 *                  gift notes (functions/_wallet.js cleanNote, a copy of NameFilter.clean)
 *   tycoon-shop.js the tycoon games' passes and products and their prices in emeralds (CATALOG.TYCOON, in mangos)
 *   miles.js       OWNERS (captains: never charged, own everything, never paid rewards). Vice Captains are not included,
 *                  the same as captains.js.
 *   adminkey.js    the admin key's public half (_adminkey.js), which the server checks the admin page's live price changes
 *                  against (functions/_prices.js)
 * It also gives the server the price book itself (CATALOG.PRICING, and each item's price-book row as ITEMS[id][6]), so a
 * live price change made on the admin page's Pricing tab is worked out there exactly as cosmetics.js works it out, and
 * lists the catalogue files (shop/catalog/files.json) for the Pricing tab, which can't list a folder itself, and writes the
 * payments switch and the games on sale into gameshop.js (its `var OPEN = ..., LIVE = ...;` line), which every game loads.
 * The browser files are run in a sandbox the way a page runs them (no libraries); nothing else is read.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..', '..');
const BR = path.join(ROOT, 'e63334287a3deaa3');
const OUT_CAT = path.join(ROOT, 'functions', '_catalog.js');
const OUT_CAP = path.join(ROOT, 'functions', '_captains.js');
const OUT_NF = path.join(ROOT, 'functions', '_namefilter.js');
const OUT_KEY = path.join(ROOT, 'functions', '_adminkey.js');
const OUT_FILES = path.join(BR, 'shop', 'catalog', 'files.json');
const OUT_GS = path.join(BR, 'gameshop.js');                         // only its one line of switches (OPEN, LIVE)

// The word lists from /namefilter.js, as written there (ROT13): each `var NAME = <literal>` is evaluated on its own.
function nameFilterData() {
  const src = fs.readFileSync(path.join(ROOT, 'namefilter.js'), 'utf8');
  const out = {};
  for (const [k, re] of [['words', /var WORDS = (\[[\s\S]*?\])\.map\(rot\);/], ['whole', /var WHOLE = (\[[\s\S]*?\])\.map\(rot\);/],
    ['worst', /var WORST = (\[[\s\S]*?\])\.map\(rot\);/],
    ['safe', /var SAFE = (\[[\s\S]*?\]);/], ['leet', /var LEET = (\{[\s\S]*?\});/]]) {
    const m = re.exec(src);
    if (!m) throw new Error('namefilter.js: could not find ' + k.toUpperCase() + ' (keep it as one `var` the way it is written now)');
    out[k] = vm.runInNewContext('(' + m[1] + ')');
  }
  if (!out.words.length || !out.whole.length || !out.worst.length) throw new Error('namefilter.js: empty word list');
  return out;
}

function sandbox() {
  const noop = () => {};
  const el = () => ({ style: {}, setAttribute: noop, appendChild: noop, addEventListener: noop, querySelector: () => null });
  const document = { currentScript: null, readyState: 'complete', addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, getElementsByTagName: () => [], createElement: el,
    head: { appendChild: noop }, body: { appendChild: noop }, documentElement: { appendChild: noop } };
  const store = { getItem: () => null, setItem: noop, removeItem: noop };
  const win = { document, localStorage: store, sessionStorage: store, navigator: {}, location: { search: '', hostname: 'build', pathname: '/', href: 'http://build/' },
    addEventListener: noop, setTimeout: () => 0, clearTimeout: noop, console, CustomEvent: function () {}, MutationObserver: function () { this.observe = noop; } };
  win.window = win; win.parent = win; win.top = win; win.self = win;
  return vm.createContext(win);
}
function run(ctx, file) { vm.runInContext(fs.readFileSync(path.join(BR, file), 'utf8'), ctx, { filename: file }); }
// The back-end catalogue files, in name order (a file whose name starts with _ is not a game's).
const CATALOG_DIR = path.join(BR, 'shop', 'catalog');
function catalogFiles() {
  if (!fs.existsSync(CATALOG_DIR)) return [];
  return fs.readdirSync(CATALOG_DIR).filter(f => /^[a-z0-9][a-z0-9-]*\.js$/.test(f)).sort().map(f => 'shop/catalog/' + f);
}

// A game's own list of the products it sells, read from its page, where the game keeps it (each is one line, a literal).
// Its ids must be the products in its catalogue file, and the game's switch must match their `live`, so the server never
// sells a product the game doesn't deliver.
const GAME_PRODUCTS = {
  fairwild: { file: 'fairwild/index.html', re: /^const XP_PACKS = (\{.*\});$/m, name: 'XP_PACKS', label: p => p.xp.toLocaleString('en-US') + ' XP' }
};
function gameProducts(g) {
  const d = GAME_PRODUCTS[g], src = fs.readFileSync(path.join(BR, d.file), 'utf8'), m = d.re.exec(src);
  if (!m) throw new Error(d.file + ': could not find ' + d.name + ' (keep it on one line: const ' + d.name + ' = { enabled, packs: [...] };)');
  const v = vm.runInNewContext('(' + m[1] + ')');
  if (!v || typeof v.enabled !== 'boolean' || !Array.isArray(v.packs)) throw new Error(d.file + ': ' + d.name + ' needs enabled and packs');
  return v;
}

function build() {
  const ctx = sandbox();
  run(ctx, 'cosmetics.js');
  run(ctx, 'wallet.js');
  const C = ctx.BackRoomCosmetics, W = ctx.BackRoomWallet;
  if (!C || !W) throw new Error('cosmetics.js or wallet.js did not load');
  const files = catalogFiles();
  files.forEach(f => { try { run(ctx, f); } catch (e) { throw new Error(f + ': ' + e.message); } });
  const items = {};
  // The price book's rows, for the server (functions/_prices.js): ROWS[i] = [game ('locker' for the Back Room's skins and
  // accessories), slot ('*' for a game's row for any other slot), currency (a BENCH key), [five amounts]].
  const rows = [], rowIx = {};
  Object.keys(C.PRICEBOOK).forEach(g => { const b = C.PRICEBOOK[g];
    Object.keys(b.slots).forEach(sl => { const r = b.slots[sl]; rowIx[g + ':' + sl] = rows.length; rows.push([g, sl, typeof r[5] === 'string' ? r[5] : b.bench, r.slice(0, 5)]); }); });
  // The row an item is priced by, the way cosmetics.js's priceUsd finds it: a game item by its game's row for its slot (or
  // the game's '*' row), a skin or accessory by the locker's, and anything without one by the locker's skin row.
  const rowOf = (it) => {
    const g = it.game || 'locker', sl = it.game ? it.slot : (it.slot || 'skin'), b = C.PRICEBOOK[g];
    const k = b && b.slots[sl] ? g + ':' + sl : b && b.slots['*'] ? g + ':*' : 'locker:skin';
    return rowIx[k];
  };
  // ITEMS: { id: [rarity, kind ('s' skin, 'a' accessory, 'g' game item), name, give ('free' / 'earned': never sold; ''
  //          otherwise), price (whole mangos, from the price book), 1 when it is only on the back end (soon: not on sale)
  //          or 0, its price-book row (an index into PRICING.ROWS), and for a game item on sale 'game:slot' (which drops
  //          it is in: functions/_prices.js)] }
  const add = (it, kind, soon) => {
    const id = it.id;
    if (items[id]) throw new Error('two items share the id ' + id + ' (the server keeps one owned list for all of them)');
    if (!C.PRICE[it.rarity]) throw new Error(id + ': unknown rarity ' + it.rarity);
    if (kind === 'g' && !C.priceRow(it.game, it.slot)) throw new Error(id + ': ' + it.game + ' has no price-book row for ' + it.slot + ' (PRICEBOOK in cosmetics.js, or prices in its catalogue file)');
    const price = C.itemPrice(it);
    if (!(Number.isInteger(price) && price > 0 && price <= 17 * 2000)) throw new Error(id + ': price ' + price + ' mangos is outside 1 to 34000');
    if (C.LADDER.indexOf(C.priceUsd(it)) < 0) throw new Error(id + ': $' + C.priceUsd(it) + ' is not a LADDER price');
    if (soon && it.give) throw new Error(id + ': a back-end item can\'t be a give item');
    const ri = rowOf(it);
    if (ri === undefined) throw new Error(id + ': no price-book row');
    const r = rows[ri], b = C.BENCH[r[2]];
    // The server works a live price out from the row (functions/_prices.js); with no live changes it must come to this price.
    if (W.usdToMangos(C.snapUsd(r[3][['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(it.rarity)] * b.usd / b.n * C.PRICE_SCALE)) !== price)
      throw new Error(id + ': its price-book row ' + r[0] + ':' + r[1] + ' doesn\'t give its price ' + price + ' (priceRow and rowOf in server-data.js disagree)');
    items[id] = [it.rarity, kind, it.name, it.give || '', price, soon ? 1 : 0, ri];
    if (kind === 'g' && !soon && !it.give) items[id].push(it.game + ':' + it.slot);
  };
  C.SKINS.forEach(s => add(s, 's'));
  C.ACCESSORIES.forEach(a => add(a, 'a'));
  C.GAME_ITEMS.forEach(g => add(g, 'g'));
  C.SOON_ITEMS.forEach(g => add(g, 'g', true));
  // DROPS: { id: [name, price (whole mangos), 'game:slot' ('' for the Back Room's two, 'game:' for a whole game)] }. The
  // server finds each pool from ITEMS and works out the price again when prices are live (functions/_prices.js).
  const drops = {};
  [''].concat(Object.keys(C.GAMES)).forEach(g => C.drops(g).forEach(d => {
    drops[d.id] = [d.name, d.price, d.game ? d.game + ':' + d.slot : ''];
    d.items.forEach(id => { if (!items[id]) throw new Error(d.id + ' holds unknown item ' + id); if (items[id][5] || items[id][3]) throw new Error(d.id + ' holds ' + id + ', which is not for sale'); });
    if (d.items.length < 2) throw new Error(d.id + ' has only one item: a reroll could give nothing else');
    // Opening drops must never pay for itself: even when every roll is a duplicate, less than half comes back.
    if (!(Number.isInteger(d.price) && d.price > 0 && Number.isInteger(d.refund) && d.refund >= 0 && d.refund * 2 < d.price)) throw new Error(d.id + ' costs ' + d.price + ' and pays back ' + d.refund + ' for a duplicate');
  }));
  const emeralds = {};
  W.EMERALD_PACKS.forEach(e => {
    const sku = e.id.replace(/-/g, '_');
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(sku)) throw new Error('bad emerald pack id ' + e.id);
    emeralds[sku] = { name: e.name, emeralds: e.emeralds, cents: Math.round(e.usd * 100), currency: 'usd' };
  });
  // The tycoon games' passes and products (tycoon-shop.js), priced in whole mangos for the server.
  const tctx = sandbox();
  run(tctx, 'tycoon-shop.js');
  const TS = tctx.TycoonShop && tctx.TycoonShop.CATALOG;
  if (!TS) throw new Error('tycoon-shop.js did not load');
  if (TS.MPE !== W.MANGOS_PER_EMERALD) throw new Error('tycoon-shop.js MPE ' + TS.MPE + ' is not wallet.js MANGOS_PER_EMERALD ' + W.MANGOS_PER_EMERALD);
  // Every price is set in dollars and converted the same way in wallet.js, cosmetics.js and tycoon-shop.js.
  [0.01, 0.15, 0.29, 0.49, 0.5, 0.59, 0.89, 0.98, 0.99, 1, 1.29, 1.49, 2.79, 2.99, 4.99, 7.99, 19.99, 99.99].forEach(u => {
    const w = W.usdToMangos(u);
    if (C.usdToMangos(u) !== w) throw new Error('cosmetics.js usdToMangos(' + u + ') is not wallet.js\'s ' + w);
    if (TS.usdToMangos(u) !== w) throw new Error('tycoon-shop.js usdToMangos(' + u + ') is not wallet.js\'s ' + w);
  });
  Object.keys(C.PRICE_USD).forEach(r => { if (C.PRICE[r] !== W.usdToMangos(C.PRICE_USD[r])) throw new Error('cosmetics.js PRICE.' + r + ' is not its PRICE_USD'); });
  // Every price-book row: five amounts that never go down with rarity, in a known currency.
  Object.keys(C.PRICEBOOK).forEach(g => { const b = C.PRICEBOOK[g];
    if (!C.BENCH[b.bench]) throw new Error('PRICEBOOK.' + g + ': unknown currency ' + b.bench);
    Object.keys(b.slots).forEach(sl => { const row = b.slots[sl], a = row.slice(0, 5);
      if (row.length !== 5 && !(row.length === 6 && C.BENCH[row[5]])) throw new Error('PRICEBOOK.' + g + '.' + sl + ': five amounts, then at most a currency');
      if (!a.every((x, i) => typeof x === 'number' && x > 0 && (!i || x >= a[i - 1]))) throw new Error('PRICEBOOK.' + g + '.' + sl + ': amounts must be above zero and never go down with rarity');
    }); });
  if (C.CHEST_PRICE !== W.usdToMangos(C.CHEST_USD)) throw new Error('cosmetics.js CHEST_PRICE is not CHEST_USD');
  const okId = s => /^[a-z][a-z0-9]{0,15}$/.test(s);
  // An item is priced in whole emeralds (em) or whole mangos (mg), never both.
  const price = (o, where) => {
    if (!(typeof o.usd === 'number' && o.usd > 0 && o.usd <= 200)) throw new Error('tycoon-shop.js ' + where + ': every price is set in dollars (usd)');
    if ((o.mg != null ? o.mg : o.em * TS.MPE) !== W.usdToMangos(o.usd)) throw new Error('tycoon-shop.js ' + where + ': its em/mg is not usdToMangos(usd)');
    if (o.mg != null) {
      if (o.em != null) throw new Error('tycoon-shop.js ' + where + ': give em or mg, not both');
      if (!(Number.isInteger(o.mg) && o.mg >= 1 && o.mg <= 17000)) throw new Error('tycoon-shop.js ' + where + ': mg must be a whole number of mangos, 1 to 17000');
      return o.mg;
    }
    if (!(Number.isInteger(o.em) && o.em >= 1 && o.em <= 1000)) throw new Error('tycoon-shop.js ' + where + ': em must be a whole number of emeralds, 1 to 1000');
    return o.em * TS.MPE;
  };
  const tycoon = { GAMES: {}, PASSES: {}, PRODUCTS: {} };
  Object.keys(TS.GAMES).forEach(g => {
    if (!okId(g)) throw new Error('tycoon-shop.js: bad game id ' + g);
    tycoon.GAMES[g] = TS.GAMES[g]; tycoon.PASSES[g] = {};
    (TS.PASSES[g] || []).forEach(p => { if (!okId(p.id) || tycoon.PASSES[g][p.id]) throw new Error('tycoon-shop.js: bad or repeated pass ' + g + ':' + p.id); tycoon.PASSES[g][p.id] = { name: p.name, price: price(p, g + ':' + p.id) }; });
  });
  TS.PRODUCTS.forEach(p => {
    if (!okId(p.id) || tycoon.PRODUCTS[p.id]) throw new Error('tycoon-shop.js: bad or repeated product ' + p.id);
    Object.keys(tycoon.PASSES).forEach(g => { if (tycoon.PASSES[g][p.id]) throw new Error('tycoon-shop.js: ' + p.id + ' is both a pass and a product'); });
    tycoon.PRODUCTS[p.id] = { name: p.name, price: price(p, p.id) };
  });
  // Products from the catalogue files (things a game sells as often as wanted, like Golf Tour's XP packs), priced like
  // items: PRODUCTS[game][id] = { name, price (whole mangos), soon: 1 until the product is live }.
  const products = {};
  Object.keys(C.BACKEND).sort().forEach(g => {
    const list = C.BACKEND[g].products || [];
    if (!list.length) return;
    if (!GAME_PRODUCTS[g]) throw new Error('shop/catalog/' + g + '.js has products, but server-data.js doesn\'t know where ' + g + ' lists them (GAME_PRODUCTS)');
    products[g] = {};
    list.forEach(p => {
      const usd = C.productUsd(p), mg = C.productPrice(p);
      if (C.LADDER.indexOf(usd) < 0) throw new Error(g + ':' + p.id + ': $' + usd + ' is not a LADDER price');
      if (!(Number.isInteger(mg) && mg > 0 && mg <= 17 * 2000)) throw new Error(g + ':' + p.id + ': price ' + mg + ' mangos is outside 1 to 34000');
      products[g][p.id] = Object.assign({ name: p.name, price: mg, amount: p.amount, bench: p.bench }, p.live ? {} : { soon: 1 });
    });
    const own = gameProducts(g), d = GAME_PRODUCTS[g], ids = own.packs.map(x => x && x.id);
    own.packs.forEach(x => {
      const pr = x && products[g][x.id];
      if (!pr) throw new Error(d.file + ': ' + d.name + ' has ' + (x && x.id) + ', which shop/catalog/' + g + '.js doesn\'t price');
      if (pr.name !== d.label(x)) throw new Error('shop/catalog/' + g + '.js: ' + x.id + ' is called ' + pr.name + ', but the game gives ' + d.label(x));
      if (own.enabled === !!pr.soon) throw new Error(g + ':' + x.id + ': ' + d.name + '.enabled is ' + own.enabled + ' but the product is ' + (pr.soon ? 'not live' : 'live') + ' (they go on together)');
    });
    Object.keys(products[g]).forEach(id => { if (ids.indexOf(id) < 0) throw new Error('shop/catalog/' + g + '.js prices ' + id + ', which ' + d.file + ' (' + d.name + ') doesn\'t sell'); });
  });
  const cat = {
    PUBLIC: !!(W.PAYMENTS && W.PAYMENTS.enabled),
    MANGOS_PER_EMERALD: W.MANGOS_PER_EMERALD,
    PRICE: Object.assign({}, C.PRICE),
    CHEST_PRICE: C.CHEST_PRICE,
    RARITY: C.RARITY.map(r => ({ id: r.id, name: r.name, w: r.w })),
    RARITY_TOTAL: C.RARITY_TOTAL,
    NOTE_MAX: W.NOTE_MAX,
    ITEMS: items,
    DROPS: drops,
    DROP_SHARE: C.DROP_SHARE,
    REFUND_SHARE: C.REFUND_SHARE,
    DROP_COUNTS: C.DROP_COUNTS.slice(),
    EMERALDS: emeralds,
    TYCOON: tycoon,
    PRODUCTS: products,
    // The price book, so the server can work out a live price change (functions/_prices.js) the way cosmetics.js does:
    // SCALE (PRICE_SCALE), LADDER (the store prices, in dollars), BENCH { currency: [n, dollars] } and ROWS (above).
    PRICING: { SCALE: C.PRICE_SCALE, LADDER: C.LADDER.slice(), BENCH: Object.keys(C.BENCH).reduce((o, k) => { o[k] = [C.BENCH[k].n, C.BENCH[k].usd]; return o; }, {}), ROWS: rows }
  };
  C.RARITY.forEach(r => { if (!C.SKINS.some(s => s.rarity === r.id)) throw new Error('no skin is ' + r.id + ': a chest roll could not be paid out'); });
  const mctx = sandbox();
  run(mctx, 'miles.js');
  const owners = (mctx.BackRoomMiles && mctx.BackRoomMiles.OWNERS) || [];
  if (!owners.length) throw new Error('miles.js has no OWNERS');

  const head = '// GENERATED by e63334287a3deaa3/shop/tools/server-data.js: do not edit by hand. Run that script after changing ';
  const catJs = head + 'cosmetics.js\n// or wallet.js, and commit this file; its --check fails while the two disagree. Read by functions/_wallet.js and _prices.js.\n' +
    'export const CATALOG = ' + JSON.stringify(cat, null, 1).replace(/\n\s*/g, ' ').replace(/\{ "/g, '{"') + ';\n';
  const nf = nameFilterData();
  const nfJs = head + "/namefilter.js's\n// word lists, and commit this file. ROT13 like namefilter.js. Read by functions/_wallet.js (cleanNote).\n" +
    'export const NAMEFILTER = ' + JSON.stringify(nf) + ';\n';
  const capJs = head + "miles.js's\n// OWNERS (the captains: never charged, own everything, never paid rewards), and commit this file.\n" +
    'export const OWNERS = ' + JSON.stringify(owners.slice()) + ';\n';
  // The admin key's public half (adminkey.js): only the admin page, unlocked with the two codes, can sign with its private
  // half, so the server takes a live price change only when this key checks its signature.
  const kctx = sandbox();
  run(kctx, 'adminkey.js');
  const K = kctx.BackRoomAdminKey && kctx.BackRoomAdminKey.pub;
  if (!K || K.kty !== 'EC' || K.crv !== 'P-256' || !/^[\w-]{43}$/.test(K.x || '') || !/^[\w-]{43}$/.test(K.y || '')) throw new Error('adminkey.js: pub must be a P-256 public key (JWK)');
  const keyJs = head + "adminkey.js's\n// public half (pub), and commit this file. functions/_prices.js checks the admin page's signatures with it.\n" +
    'export const ADMIN_PUB = ' + JSON.stringify({ kty: 'EC', crv: 'P-256', x: K.x, y: K.y }) + ';\n';
  // The catalogue files, for the admin page's Pricing tab (a page can't list a folder).
  const filesJson = JSON.stringify(files.map(f => f.replace(/^shop\/catalog\//, ''))) + '\n';
  // gameshop.js: the payments switch and the games whose catalogue file is on sale, on its one `var OPEN` line.
  const gs = fs.readFileSync(OUT_GS, 'utf8'), gsRe = /var OPEN = (?:true|false), LIVE = \[[^\]]*\];/;
  if (!gsRe.test(gs)) throw new Error('gameshop.js: could not find its `var OPEN = ..., LIVE = [...];` line');
  const live = Object.keys(C.BACKEND).filter(g => C.BACKEND[g].live).sort();
  const gsJs = gs.replace(gsRe, 'var OPEN = ' + cat.PUBLIC + ', LIVE = [' + live.map(g => "'" + g + "'").join(', ') + '];');
  return { catJs, capJs, nfJs, keyJs, filesJson, gsJs, cat, owners, C };
}

// One game's price list (or every game's), from the price book: what each slot costs by rarity, and how many items it has.
function priceList(C, only) {
  const R = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const games = Object.keys(C.PRICEBOOK).filter(g => !only || g === only);
  if (only && !games.length) throw new Error('no price book for ' + only);
  const all = C.GAME_ITEMS.concat(C.SOON_ITEMS);
  // The locker's own rows price the Back Room's skins (slot 'skin') and accessories (by their slot).
  const locker = C.SKINS.map(() => ({ game: 'locker', slot: 'skin' })).concat(C.ACCESSORIES.map(it => ({ game: 'locker', slot: it.slot })));
  games.forEach(g => {
    const b = C.PRICEBOOK[g], cur = C.BENCH[b.bench], name = (C.GAMES[g] && C.GAMES[g].name) || (C.BACKEND[g] && C.BACKEND[g].name) || g;
    console.log('\n' + name + ' (' + g + ')' + (b.like ? ', priced like ' + b.like : '') + ': ' + b.bench + (b.bench === 'usd' ? '' : ' (' + cur.n + ' for $' + cur.usd + ')'));
    Object.keys(b.slots).forEach(sl => {
      const its = (g === 'locker' ? locker : all).filter(it => it.game === g && it.slot === sl), soon = its.filter(it => it.soon).length;
      const usd = R.map(r => C.priceUsd({ game: g, slot: sl, rarity: r })), mg = R.map(r => C.itemPrice({ game: g, slot: sl, rarity: r }));
      console.log('  ' + (sl + '          ').slice(0, 11) + ('    ' + (its.length - soon)).slice(-4) + ' on sale ' + ('    ' + soon).slice(-4) + ' soon   ' +
        usd.map(u => '$' + u.toFixed(2)).join(' / ') + '   (' + mg.join(' / ') + ' mangos)   row ' + JSON.stringify(b.slots[sl]));
    });
    C.catalogProducts(g).forEach(p => console.log('  product ' + (p.id + '        ').slice(0, 8) + (p.name + '            ').slice(0, 12) +
      (p.live ? ' on sale ' : '    soon ') + '$' + C.productUsd(p).toFixed(2) + '   (' + C.productPrice(p) + ' mangos)   ' + p.amount + ' ' + p.bench));
  });
}

if (require.main === module) {
  const check = process.argv.includes('--check'), pi = process.argv.indexOf('--prices');
  let out;
  try { out = build(); } catch (e) { console.error('server-data: ' + e.message); process.exit(1); }
  if (pi >= 0) {
    try { priceList(out.C, process.argv[pi + 1]); } catch (e) { console.error('server-data: ' + e.message); process.exit(1); }
    const soon = Object.values(out.cat.ITEMS).filter(x => x[5]).length;
    console.log('\nserver-data: everything checks out (' + Object.keys(out.cat.ITEMS).length + ' items, ' + soon + ' of them not on sale yet). Nothing written.');
    process.exit(0);
  }
  const files = [[OUT_CAT, out.catJs], [OUT_CAP, out.capJs], [OUT_NF, out.nfJs], [OUT_KEY, out.keyJs], [OUT_FILES, out.filesJson], [OUT_GS, out.gsJs]];
  if (check) {
    let bad = 0;
    for (const [f, want] of files) {
      const have = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
      if (have !== want) { bad++; console.error('OUT OF DATE: ' + path.relative(ROOT, f) + ' (run: node e63334287a3deaa3/shop/tools/server-data.js)'); }
    }
    if (bad) process.exit(1);
    const soon = Object.values(out.cat.ITEMS).filter(x => x[5]).length;
    console.log('server-data: functions/_catalog.js, _captains.js, _namefilter.js, _adminkey.js, shop/catalog/files.json and gameshop.js match the browser files (' + Object.keys(out.cat.ITEMS).length + ' items, ' + soon + ' of them not on sale yet, ' +
      Object.keys(out.cat.DROPS).length + ' drops, ' + Object.keys(out.cat.EMERALDS).length + ' emerald packs, ' + out.owners.length + ' captains; PAYMENTS.enabled ' + out.cat.PUBLIC + ').');
  } else {
    for (const [f, want] of files) fs.writeFileSync(f, want);
    const soon = Object.values(out.cat.ITEMS).filter(x => x[5]).length;
    console.log('server-data: wrote functions/_catalog.js, _captains.js, _namefilter.js, _adminkey.js, shop/catalog/files.json and gameshop.js (' + Object.keys(out.cat.ITEMS).length + ' items, ' + soon + ' of them not on sale yet)');
  }
}
module.exports = { build };
