/*
 * The admin page's Pricing tab: every price in the shop, and changes to them that the server charges straight away.
 *   index.html (this folder) mounts it: BackRoomPricing.admin(panel, { sign: async (text) => base64 signature,
 *   token: async () => a captain's Google ID token, asking them to sign in if they aren't })
 *
 * WHERE THE PRICES COME FROM. The code the shop itself runs, fetched and run here in a sandbox (a stand-in window like
 * shop/tools/server-data.js's, so nothing on this page or in this browser's storage is touched): cosmetics.js (the price
 * book: for each game and slot, five amounts by rarity in the currency of the real game it is priced like; each currency's
 * smallest pack; the scale), the catalogue files (shop/catalog/, listed in files.json: back-end items and Golf Tour's XP
 * packs), tycoon-shop.js (the tycoon games' passes and products, in dollars) and wallet.js (the emerald packs, shown only).
 * The same code works every price out again with the changes being made (cosmetics.js setPrices, tycoon-shop.js reprice),
 * so the tab shows what the shop will show and what the server will charge (shop/tests/server.test.mjs compares them).
 *
 * WHAT A SAVE DOES. All the changes in force are one JSON text (the format is in functions/_prices.js), signed here with
 * the admin key (index.html's sign: only this page, unlocked with the two codes, holds it) and sent to POST /api/prices.
 * The save also carries a captain's Google sign-in (token), so the codes alone can't change a price.
 * The server checks the sign-in, the signature and every value, keeps it in Firestore (prices/live, and prices_log for the History
 * card) and charges it at once. It also sends it with every wallet state, so open shop pages switch to it the next time
 * they read the wallet, and a purchase at a price that has gone up since the page showed it is refused, not charged.
 * A save names the change it started from (base), so one owner's save never quietly undoes the other's.
 * Items are only won from drops, and a drop is priced from the items in it (shop/PRICING.md), so an item's price moves its
 * drops. The skin chest, the duplicate refund and the emerald packs (Stripe prices) can't be changed here. To make a change part of the
 * code, put it in cosmetics.js (shop/PRICING.md says how), deploy, then clear it here.
 */
(function () {
  'use strict';
  if (window.BackRoomPricing) return;
  var BR = '/e63334287a3deaa3/';
  var API = /(^|\.)ascoding11\.com$/.test(location.hostname) ? '/api/' : 'https://ascoding11.com/api/';
  var PAGE = 100, R_MAX = 65536, LOG_SHOW = 30;
  var RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'], RNAME = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls) { var b = el('button', cls || 'sm', text); b.type = 'button'; return b; }
  function usd(v) { return '$' + Number(v).toFixed(2); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function errText(e) { return (e && e.message) || String(e); }
  // A number typed in a box: commas, spaces and a $ are fine. NaN for anything else.
  function num(s) { s = String(s).replace(/[\s,$]/g, ''); return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN; }
  // The same checks as the server's (functions/_prices.js normalize).
  function twoPlaces(x) { return typeof x === 'number' && isFinite(x) && Math.abs(Math.round(x * 100) - x * 100) < 1e-6; }
  // The note under a price: what is charged now (live) when saving would change it, and the code's price when it differs
  // from both. v: the draft's price, l: the live one, k: the code's.
  function notes(v, l, k) { var w = []; if (v !== l) w.push('live ' + usd(l)); if (k !== v && k !== l) w.push('code ' + usd(k)); return w.join(' · '); }

  // ================= The shop's own price code, run in a sandbox =================
  // The files run as a page runs them, but against a stand-in window: no real document, storage, timers or network.
  // Only these language built-ins come from this page.
  var SAFE = {};
  ['Object', 'Array', 'Math', 'JSON', 'Number', 'String', 'Boolean', 'Symbol', 'Date', 'RegExp', 'Error', 'TypeError', 'RangeError',
    'SyntaxError', 'ReferenceError', 'Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'Reflect', 'Intl', 'parseInt', 'parseFloat',
    'isNaN', 'isFinite', 'Infinity', 'NaN', 'undefined', 'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI',
    'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Int32Array', 'Float32Array', 'Float64Array',
    'ArrayBuffer', 'DataView', 'TextEncoder', 'TextDecoder', 'atob', 'btoa', 'console'].forEach(function (k) { SAFE[k] = 1; });
  function sandbox() {
    var noop = function () {}, none = function () { return null; }, list = function () { return []; }, miss = {};
    var node = function () {
      return { style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: function () { return false; } },
        setAttribute: noop, getAttribute: none, removeAttribute: noop, appendChild: noop, append: noop, insertBefore: noop, remove: noop,
        addEventListener: noop, removeEventListener: noop, querySelector: none, querySelectorAll: list };
    };
    var doc = { currentScript: null, readyState: 'complete', visibilityState: 'visible', hidden: false, addEventListener: noop,
      removeEventListener: noop, dispatchEvent: noop, querySelector: none, querySelectorAll: list, getElementById: none,
      getElementsByTagName: list, getElementsByClassName: list, createElement: node, head: node(), body: node(), documentElement: node() };
    var mem = { getItem: none, setItem: noop, removeItem: noop, key: none, length: 0 };
    var g = { document: doc, localStorage: mem, sessionStorage: mem, navigator: {},
      location: { search: '', hash: '', hostname: 'build', host: 'build', pathname: '/', href: 'http://build/', origin: 'http://build', protocol: 'http:' },
      addEventListener: noop, removeEventListener: noop, dispatchEvent: noop, setTimeout: function () { return 0; }, clearTimeout: noop,
      setInterval: function () { return 0; }, clearInterval: noop, requestAnimationFrame: function () { return 0; }, cancelAnimationFrame: noop,
      CustomEvent: function () {}, Event: function () {}, MutationObserver: function () { this.observe = noop; this.disconnect = noop; } };
    function get(t, k) { if (typeof k !== 'string') return undefined; if (own(t, k)) return t[k]; if (SAFE[k]) return window[k]; miss[k] = 1; return undefined; }
    // window inside the files: what they set on it and the built-ins above. scope: every name they use without var.
    var win = new Proxy(g, { get: get, has: function (t, k) { return own(t, k) || (typeof k === 'string' && !!SAFE[k]); } });
    var scope = new Proxy(g, { get: get, has: function () { return true; } });
    g.window = g.self = g.top = g.parent = g.globalThis = g.frames = win;
    return {
      g: g, miss: miss,
      run: function (src, name) {
        var f;
        try { f = new Function('__sb', 'with (__sb) {\n' + src + '\n}'); } catch (e) { throw new Error(name + ': ' + errText(e)); }
        try { f(scope); } catch (e) { throw new Error(name + ': ' + errText(e)); }
      }
    };
  }
  function text(path) {
    return fetch(BR + path, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(path + ': ' + r.status); return r.text(); });
  }
  var SB = null;
  // -> the model: every item, row, currency, product, tycoon price and drop, as the code prices them.
  async function loadCode() {
    var files = JSON.parse(await text('shop/catalog/files.json'));
    if (!Array.isArray(files) || !files.every(function (f) { return typeof f === 'string' && /^[a-z0-9][a-z0-9-]*\.js$/.test(f); })) throw new Error('shop/catalog/files.json is not a list of files');
    var names = ['cosmetics.js', 'wallet.js'].concat(files.map(function (f) { return 'shop/catalog/' + f; }), ['tycoon-shop.js']);
    var srcs = await Promise.all(names.map(text));
    var sb = sandbox();
    names.forEach(function (n, i) { sb.run(srcs[i], n); });
    SB = sb;
    return model(sb.g);
  }

  // ================= The model =================
  function plural(s) { return /s$/.test(s) ? s : s + 's'; }
  function model(g) {
    var C = g.BackRoomCosmetics, W = g.BackRoomWallet, T = g.TycoonShop && g.TycoonShop.CATALOG;
    if (!C || !C.setPrices || !C.PRICEBOOK || !W || !W.EMERALD_PACKS || !T || !T.reprice) throw new Error('The shop’s price files didn’t load (is this the latest version of the site?)');
    C.setPrices(null); T.reprice(null);
    var M = { C: C, W: W, T: T, LADDER: C.LADDER.slice(), items: [], byId: {}, rows: [], rowBy: {}, games: [], gameBy: {}, products: [], prodBy: {}, ty: [], tyBy: {} };
    // Games: the Back Room's own skins and accessories first, then every game with a price-book row, by name.
    Object.keys(C.PRICEBOOK).forEach(function (id) {
      var b = C.PRICEBOOK[id], nm = id === 'locker' ? 'Skins and accessories' : (C.GAMES[id] && C.GAMES[id].name) || (C.BACKEND[id] && C.BACKEND[id].name) || id;
      var G = { id: id, name: nm, like: b.like || '', bench: b.bench, live: id === 'locker' || !!C.GAMES[id] };
      M.games.push(G); M.gameBy[id] = G;
    });
    M.games.sort(function (a, b) { return (a.id === 'locker' ? -1 : 0) - (b.id === 'locker' ? -1 : 0) || a.name.localeCompare(b.name); });
    function slotLabel(gid, sl) {
      if (sl === '*') return 'Everything else';
      if (gid === 'locker') return sl === 'skin' ? 'Skins' : plural((C.SLOT_NAMES && C.SLOT_NAMES[sl]) || sl);
      var f = ((C.GAMES[gid] && C.GAMES[gid].slots) || []).concat((C.BACKEND[gid] && C.BACKEND[gid].slots) || []).filter(function (x) { return x[0] === sl; })[0];
      return f ? f[1] : sl;
    }
    M.slotLabel = slotLabel;
    // Rows: [five amounts] in a currency. probe: a stand-in item of each rarity, priced by this row alone.
    Object.keys(C.PRICEBOOK).forEach(function (gid) {
      var b = C.PRICEBOOK[gid];
      Object.keys(b.slots).forEach(function (sl) {
        var r = b.slots[sl], R = { key: gid + ':' + sl, game: gid, slot: sl, label: slotLabel(gid, sl), bench: typeof r[5] === 'string' ? r[5] : b.bench, code: r.slice(0, 5), n: 0 };
        R.probe = RAR.map(function (rar) { return gid === 'locker' ? { rarity: rar, slot: sl } : { rarity: rar, game: gid, slot: sl }; });
        M.rows.push(R); M.rowBy[R.key] = R;
      });
    });
    // An item's row, the way cosmetics.js's priceUsd (and server-data.js's rowOf) finds it.
    function rowOf(gid, sl) {
      var b = C.PRICEBOOK[gid];
      return b && b.slots[sl] ? gid + ':' + sl : b && b.slots['*'] ? gid + ':*' : 'locker:skin';
    }
    function add(it, gid, sl, kind, soon) {
      var x = { i: M.items.length, it: it, id: it.id, name: it.name, game: gid, slot: sl, kind: kind, rarity: it.rarity, ix: RAR.indexOf(it.rarity),
        give: it.give || '', soon: !!soon, row: rowOf(gid, sl), key: 'item:' + it.id, find: (it.name + ' ' + it.id).toLowerCase() };
      x.slotLabel = slotLabel(gid, sl);
      M.items.push(x); M.byId[x.id] = x;
      if (!x.give && M.rowBy[x.row]) M.rowBy[x.row].n++;
    }
    C.SKINS.forEach(function (s) { add(s, 'locker', s.slot || 'skin', 'Skin'); });
    C.ACCESSORIES.forEach(function (a) { add(a, 'locker', a.slot, 'Accessory'); });
    C.GAME_ITEMS.forEach(function (it) { add(it, it.game, it.slot, 'Item'); });
    C.SOON_ITEMS.forEach(function (it) { add(it, it.game, it.slot, 'Item', true); });
    // Products from the catalogue files (Golf Tour's XP packs): an amount in their game's currency, like an item.
    Object.keys(C.BACKEND).sort().forEach(function (gid) {
      (C.BACKEND[gid].products || []).forEach(function (p) {
        var P = { key: 'pr:' + gid + ':' + p.id, p: p, game: gid, gameName: C.BACKEND[gid].name, name: p.name, amount: p.amount, bench: p.bench, live: !!p.live };
        P.probe = { game: gid, id: '', amount: p.amount, bench: p.bench };   // priced by its amount alone
        M.products.push(P); M.prodBy[P.key] = P;
      });
    });
    // Tycoon passes (one game's) and products (every tycoon game's), priced in dollars.
    Object.keys(T.GAMES).forEach(function (gid) {
      (T.PASSES[gid] || []).forEach(function (it) { var X = { key: 'ty:' + gid + ':' + it.id, it: it, game: gid, gameName: T.GAMES[gid], name: it.name, kind: 'Pass', code: it.usd }; M.ty.push(X); M.tyBy[X.key] = X; });
    });
    T.PRODUCTS.forEach(function (it) { var X = { key: 'ty:' + it.id, it: it, game: '', gameName: 'Every tycoon game', name: it.name, kind: 'Product', code: it.usd }; M.ty.push(X); M.tyBy[X.key] = X; });
    M.drops = [''].concat(Object.keys(C.GAMES)).reduce(function (l, g) { return l.concat(C.drops(g)); }, []);
    // Which games use each currency (for the Currencies card).
    M.benchUse = {};
    M.rows.forEach(function (r) { var u = M.benchUse[r.bench] || (M.benchUse[r.bench] = {}); u[r.game] = 1; });
    M.products.forEach(function (p) { var u = M.benchUse[p.bench] || (M.benchUse[p.bench] = {}); u[p.game] = 1; });
    return M;
  }

  // ================= Changes: the draft, the server's, and their prices =================
  // A set of changes: { scale (null: the code's), bench { currency: [n, dollars] }, rows { 'game:slot': [5] },
  // usd { 'item:<id>' | 'pr:<game>:<id>' | 'ty:...': dollars } }; as sent to the server it is toO()'s object.
  function empty() { return { scale: null, bench: {}, rows: {}, usd: {} }; }
  function knownUsd(M, k) {
    if (/^item:/.test(k)) { var x = M.byId[k.slice(5)]; return !!x && !x.give; }
    return own(M.prodBy, k) || own(M.tyBy, k);
  }
  // The server's change (O, or null) as a set of changes, leaving out anything this version of the code doesn't have.
  function fromO(M, O) {
    var d = empty();
    if (!O || typeof O !== 'object') return d;
    if (typeof O.scale === 'number') d.scale = O.scale;
    if (O.bench && typeof O.bench === 'object') Object.keys(O.bench).forEach(function (k) { var v = O.bench[k]; if (own(M.C.BENCH, k) && Array.isArray(v) && v.length === 2) d.bench[k] = [v[0], v[1]]; });
    if (O.rows && typeof O.rows === 'object') Object.keys(O.rows).forEach(function (k) { var v = O.rows[k]; if (own(M.rowBy, k) && Array.isArray(v) && v.length === 5) d.rows[k] = v.slice(); });
    if (O.usd && typeof O.usd === 'object') Object.keys(O.usd).forEach(function (k) { if (knownUsd(M, k) && typeof O.usd[k] === 'number') d.usd[k] = O.usd[k]; });
    return d;
  }
  function toO(d, t) {
    var O = { k: 'prices', v: 1, t: t };
    if (d.scale != null) O.scale = d.scale;
    ['bench', 'rows', 'usd'].forEach(function (s) {
      var ks = Object.keys(d[s]).sort();
      if (ks.length) { O[s] = {}; ks.forEach(function (k) { O[s][k] = d[s][k]; }); }
    });
    return O;
  }
  // The keys two sets of changes disagree on: 'scale', 'bench:robux', 'rows:locker:skin', 'usd:item:moon-walker'.
  function diff(a, b) {
    var out = [];
    if ((a.scale == null ? null : a.scale) !== (b.scale == null ? null : b.scale)) out.push('scale');
    ['bench', 'rows', 'usd'].forEach(function (s) {
      var ks = {};
      Object.keys(a[s]).concat(Object.keys(b[s])).forEach(function (k) { ks[k] = 1; });
      Object.keys(ks).sort().forEach(function (k) { if (!same(a[s][k], b[s][k])) out.push(s + ':' + k); });
    });
    return out;
  }
  function size(d) { return (d.scale != null ? 1 : 0) + Object.keys(d.bench).length + Object.keys(d.rows).length + Object.keys(d.usd).length; }
  // Every price with a set of changes (null: the code's), worked out by the shop's own code.
  function evaluate(M, d) {
    var C = M.C, T = M.T, O = d ? toO(d, 1) : null;
    C.setPrices(O); T.reprice(O);
    var out = { items: new Float64Array(M.items.length), rows: {}, products: {}, byAmount: {}, ty: {}, drops: {} };
    M.items.forEach(function (x, i) { out.items[i] = C.priceUsd(x.it); });
    M.rows.forEach(function (r) { out.rows[r.key] = r.probe.map(function (p) { return C.priceUsd(p); }); });
    M.products.forEach(function (p) { out.products[p.key] = C.productUsd(p.p); out.byAmount[p.key] = C.productUsd(p.probe); });
    M.ty.forEach(function (x) { out.ty[x.key] = x.it.usd; });
    M.drops.forEach(function (p) { out.drops[p.id] = p.price; });
    return out;
  }
  // A short list of what a set of changes holds ("scale 1.1, 2 currencies, 5 rows, 12 prices").
  function summary(d) {
    var a = [], nb = Object.keys(d.bench).length, nr = Object.keys(d.rows).length, nu = Object.keys(d.usd).length;
    if (d.scale != null) a.push('scale ' + d.scale);
    if (nb) a.push(nb + (nb === 1 ? ' currency' : ' currencies'));
    if (nr) a.push(nr + (nr === 1 ? ' row' : ' rows'));
    if (nu) a.push(nu + (nu === 1 ? ' price of its own' : ' prices of their own'));
    return a.length ? a.join(', ') : 'no changes: the code’s prices';
  }

  // ================= The tab =================
  function admin(root, api) {
    var M = null, K = null, L = null, E = null;     // the model, and the prices of: the code, the server's change, the draft
    var S = { live: null, t: 0, now: 0, at: 0, log: [], d: empty() };   // from the server; d: its change as a set
    var D = empty(), bad = {}, busy = false, shown = PAGE, paints = {}, view = { q: '', show: 'all' };
    root.textContent = '';
    root.classList.add('pz');

    var note = el('p', 'ro', 'Every price in the shop, as the code sets it, and your changes on top. A save is signed with the admin key. '
      + 'The server charges the new prices at once, and open shop pages show them the next time they check the wallet. '
      + 'A player never pays more than the price they saw: a purchase at a price that has gone up is refused. '
      + 'Items are only won from drops, and a drop costs a share of what is in it, so an item’s price here moves its drops. '
      + 'The skin chest, the duplicate refund and the emerald packs can’t be changed here.');
    var bar = el('div', 'pz-bar'), cnt = el('span', 'pz-n', 'Loading…'), fx = el('span', 'pz-fx');
    var saveB = btn('Save', 'sm pz-save'), discB = btn('Discard'), loadB = btn('Reload');
    saveB.id = 'pzSave'; discB.id = 'pzDiscard'; loadB.id = 'pzReload'; cnt.id = 'pzCount';
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Unsaved price changes');
    bar.append(cnt, fx, saveB, discB, loadB);
    var stat = el('p', 'status'); stat.setAttribute('role', 'status'); stat.setAttribute('aria-live', 'polite');
    var body = el('div', 'pz-body'); body.hidden = true;
    root.append(note, bar, stat, body);
    function say(t, err) { stat.textContent = t || ''; stat.classList.toggle('err', !!err); }

    // ---------- Painting: everything that follows the draft is redrawn after each change ----------
    function painter(sec, f) { (paints[sec] = paints[sec] || []).push(f); f(); }
    function paint() { Object.keys(paints).forEach(function (k) { paints[k].forEach(function (f) { f(); }); }); drawBar(); }
    function recalc() { E = evaluate(M, D); paint(); }
    // One change to the draft. v null: back to the code's.
    function set(sec, key, v) {
      if (sec === 'scale') D.scale = v;
      else if (v === null) delete D[sec][key]; else D[sec][key] = v;
      recalc();
    }
    function unsaved(sec, key) { return sec === 'scale' ? D.scale !== S.d.scale : !same(D[sec][key], S.d[sec][key]); }
    // A box holding something that can't be saved: marked, and Save waits until it is fixed.
    function setBad(id, msg, inputs) {
      if (msg) bad[id] = msg; else delete bad[id];
      inputs.forEach(function (i) { if (msg) { i.setAttribute('aria-invalid', 'true'); i.title = msg; } else { i.removeAttribute('aria-invalid'); i.removeAttribute('title'); } });
    }
    function clearBad(prefix) { Object.keys(bad).forEach(function (k) { if (k.indexOf(prefix) === 0) delete bad[k]; }); }
    // Whole emeralds (17 mangos each) when it divides, as the shop shows a price; otherwise mangos.
    function mgText(m) { return m >= 17 && m % 17 === 0 ? (m / 17).toLocaleString('en-US') + (m === 17 ? ' emerald' : ' emeralds') : m.toLocaleString('en-US') + (m === 1 ? ' mango' : ' mangos'); }
    function mg(usdV) { return mgText(M.C.usdToMangos(usdV)); }
    function serverNow() { return S.now + (Date.now() - S.at); }

    // ---------- The bar: unsaved changes, what they do, Save ----------
    function drawBar() {
      if (!M) return;
      var keys = diff(D, S.d), n = keys.length, nb = Object.keys(bad).length;
      bar.classList.toggle('on', n > 0 || nb > 0);
      cnt.textContent = n ? n + (n === 1 ? ' unsaved change' : ' unsaved changes') : 'No unsaved changes';
      var parts = [];
      if (nb) parts.push('Fix the ' + (nb === 1 ? 'box' : nb + ' boxes') + ' marked in red first.');
      else if (n) {
        var ni = 0, np = 0, nt = 0, nk = 0;
        for (var i = 0; i < E.items.length; i++) if (E.items[i] !== L.items[i] && !M.items[i].give) ni++;
        M.products.forEach(function (p) { if (E.products[p.key] !== L.products[p.key]) np++; });
        M.ty.forEach(function (x) { if (E.ty[x.key] !== L.ty[x.key]) nt++; });
        M.drops.forEach(function (p) { if (E.drops[p.id] !== L.drops[p.id]) nk++; });
        var w = [];
        if (ni) w.push(ni.toLocaleString('en-US') + (ni === 1 ? ' item' : ' items'));
        if (nk) w.push(nk + (nk === 1 ? ' drop' : ' drops'));
        if (np) w.push(np + (np === 1 ? ' product' : ' products'));
        if (nt) w.push(nt + ' tycoon ' + (nt === 1 ? 'price' : 'prices'));
        parts.push(w.length ? 'Saving changes the price of ' + w.join(', ') + '.' : 'Saving changes no price (the same prices, set another way).');
      }
      fx.textContent = parts.join(' ');
      saveB.disabled = busy || !n || nb > 0; discB.disabled = busy || (!n && !nb); loadB.disabled = busy;
    }

    // ---------- Cards ----------
    function card(title, hint) {
      var c = el('section', 'card'); c.append(el('h2', null, title));
      if (hint) c.append(el('p', 'hint', hint));
      body.append(c); return c;
    }
    function box(label, value, cls) {
      var i = el('input', cls || null); i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.spellcheck = false;
      i.setAttribute('aria-label', label); if (value != null) i.value = value; return i;
    }
    function ladderSelect(label, firstText) {
      var s = el('select'); s.setAttribute('aria-label', label);
      var o0 = el('option', null, firstText); o0.value = ''; s.append(o0);
      M.LADDER.forEach(function (p) { var o = el('option', null, usd(p)); o.value = String(p); s.append(o); });
      return s;
    }
    function badge(text, cls) { return el('span', 'badge ' + (cls || ''), text); }

    // Scale
    var scaleIn, scaleOut, scaleReset;
    function drawScale() {
      var c = card('Scale', 'Every price worked out from the price book is multiplied by this, then rounded to the nearest store price ($0.29 to $49.99). '
        + '1 is the real games’ prices. Items and products with a price of their own, and the tycoon prices, don’t follow it.');
      var f = el('div', 'filters'), lab = el('label', null, 'Scale');
      scaleIn = box('Scale', String(D.scale != null ? D.scale : M.C.PRICE_SCALE), 'pz-scale'); scaleIn.id = 'pzScale';
      lab.append(scaleIn); scaleOut = el('span', 'pz-dim'); scaleReset = btn('Back to the code’s');
      f.append(lab, scaleReset, scaleOut); c.append(f);
      scaleIn.addEventListener('input', function () {
        var v = num(scaleIn.value), msg = isNaN(v) || v < 0.1 || v > 3 ? 'The scale must be between 0.1 and 3.' : '';
        setBad('scale', msg, [scaleIn]);
        if (!msg) set('scale', null, v === M.C.PRICE_SCALE ? null : v); else drawBar();
      });
      scaleReset.addEventListener('click', function () { scaleIn.value = String(M.C.PRICE_SCALE); setBad('scale', '', [scaleIn]); set('scale', null, null); });
      painter('scale', function () {
        scaleOut.textContent = 'The code’s: ' + M.C.PRICE_SCALE + (S.d.scale != null ? '. In force: ' + S.d.scale : '') + '.';
        scaleReset.hidden = D.scale == null && !bad.scale;
        c.classList.toggle('pz-uns', unsaved('scale'));
      });
    }

    // Currencies
    var benchBody;
    function drawBench() {
      var c = card('Currencies', 'Each real game’s premium currency, at its smallest regular pack. A price-book amount becomes dollars at this rate. '
        + 'Change one when that game changes its prices.');
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t'), hd = el('tr');
      ['Currency', 'Pack', 'Price', 'Used by', ''].forEach(function (h, i) { var th = el('th', i === 3 ? 'opt' : null, h); hd.append(th); });
      tb.append(hd); sc.append(tb); c.append(sc); benchBody = tb;
      Object.keys(M.C.BENCH).forEach(function (k) {
        var b = M.C.BENCH[k], cur = own(D.bench, k) ? D.bench[k] : [b.n, b.usd], tr = el('tr'); tr.dataset.bench = k;
        var nIn = box(b.name + ': how many in the pack', String(cur[0])), uIn = box(b.name + ': the pack’s price in dollars', cur[1].toFixed(2));
        var td0 = el('td'); td0.append(el('span', 'pz-nm', b.name), el('small', 'pz-id', k));
        var td1 = el('td'), td2 = el('td'), wrapU = el('span', 'pz-usd'); td1.append(nIn); wrapU.append('$', uIn); td2.append(wrapU);
        var use = Object.keys(M.benchUse[k] || {}).map(function (g) { return M.gameBy[g] ? M.gameBy[g].name : g; }).sort();
        var td3 = el('td', 'opt pz-dim', use.length ? use.slice(0, 4).join(', ') + (use.length > 4 ? ' and ' + (use.length - 4) + ' more' : '') : 'Nothing yet');
        var rs = btn('Reset'), td4 = el('td'); td4.append(rs);
        tr.append(td0, td1, td2, td3, td4); tb.append(tr);
        function upd() {
          var n = num(nIn.value), u = num(uIn.value), msg = '';
          if (!(Number.isSafeInteger(n) && n >= 1 && n <= 1e9)) msg = 'The pack is a whole number, 1 to 1,000,000,000.';
          else if (!(twoPlaces(u) && u >= 0.01 && u <= 1000)) msg = 'The price is $0.01 to $1,000, in whole cents.';
          setBad('bench:' + k, msg, [nIn, uIn]);
          if (!msg) set('bench', k, n === b.n && u === b.usd ? null : [n, u]); else drawBar();
        }
        nIn.addEventListener('input', upd); uIn.addEventListener('input', upd);
        rs.addEventListener('click', function () { nIn.value = String(b.n); uIn.value = b.usd.toFixed(2); setBad('bench:' + k, '', [nIn, uIn]); set('bench', k, null); });
        painter('bench', function () {
          rs.hidden = !own(D.bench, k) && !bad['bench:' + k];
          tr.classList.toggle('pz-uns', unsaved('bench', k));
          td0.title = own(D.bench, k) ? 'The code’s: ' + b.n + ' for ' + usd(b.usd) : '';
        });
      });
    }

    // Games: the price rows of one game, and its items
    var gameSel, findIn, showSel, rowsBox, itemsBox, itemsSum;
    function drawGames() {
      var c = card('Games', 'Pick a game to change its price book: one row per slot, with what the real game charges at each rarity, in its currency. '
        + 'Every item in that slot follows its row. An item can also have a price of its own, which no row, currency or scale changes.');
      var f = el('div', 'filters'), l1 = el('label', null, 'Game'), l2 = el('label', null, 'Find'), l3 = el('label', null, 'Show');
      gameSel = el('select'); gameSel.id = 'pzGame'; M.games.forEach(function (G) { var o = el('option', null, G.name + (G.live ? '' : ' (not on sale yet)')); o.value = G.id; gameSel.append(o); });
      var oa = el('option', null, 'Every game'); oa.value = '*'; gameSel.append(oa);
      var saved = store('bra:pz:game'); gameSel.value = saved && (saved === '*' || M.gameBy[saved]) ? saved : 'locker';
      findIn = el('input'); findIn.id = 'pzFind'; findIn.type = 'search'; findIn.placeholder = 'Item name or id'; findIn.setAttribute('aria-label', 'Find an item'); findIn.value = view.q;
      showSel = el('select'); showSel.id = 'pzShow';
      [['all', 'Every item'], ['changed', 'Not the code’s price'], ['own', 'With a price of its own'], ['unsaved', 'Price changes on save'], ['sale', 'On sale'], ['soon', 'Not on sale yet']]
        .forEach(function (x) { var o = el('option', null, x[1]); o.value = x[0]; showSel.append(o); });
      showSel.value = view.show;
      l1.append(gameSel); l2.append(findIn); l3.append(showSel); f.append(l1, l2, l3); c.append(f);
      rowsBox = el('div', 'pz-rows'); c.append(rowsBox);
      itemsSum = el('p', 'sum'); itemsBox = el('div'); c.append(el('h3', 'pz-h3', 'Items'), itemsSum, itemsBox);
      gameSel.addEventListener('change', function () { store('bra:pz:game', gameSel.value); shown = PAGE; drawRows(); drawItems(); });
      var tm = 0;
      findIn.addEventListener('input', function () { view.q = findIn.value; clearTimeout(tm); tm = setTimeout(function () { shown = PAGE; drawItems(); }, 150); });
      showSel.addEventListener('change', function () { view.show = showSel.value; shown = PAGE; drawItems(); });
      drawRows(); drawItems();
    }
    function drawRows() {
      paints.rows = []; clearBad('rows:'); rowsBox.textContent = '';
      var gid = gameSel.value, G = M.gameBy[gid];
      if (!G) { rowsBox.append(el('p', 'hint', 'Pick one game to change its rows.')); drawBar(); return; }
      var b = M.C.BENCH[G.bench];
      rowsBox.append(el('p', 'hint', 'Priced like ' + (G.like || 'its real game') + ', in ' + (b ? b.name : G.bench) + '. Amounts are in that currency; below each is what it comes to in the shop.'));
      M.rows.filter(function (r) { return r.game === gid; }).forEach(drawRow);
      drawBar();
    }
    function drawRow(r) {
      var wrap = el('div', 'pz-row'), head = el('div', 'pz-rh'), cur = own(D.rows, r.key) ? D.rows[r.key] : r.code;
      wrap.dataset.row = r.key;
      var title = el('span', 'pz-nm', r.label), meta = el('span', 'pz-dim', r.n + (r.n === 1 ? ' item' : ' items') + (r.bench !== M.gameBy[r.game].bench ? ' · in ' + M.C.BENCH[r.bench].name : ''));
      var rs = btn('Reset row'); head.append(title, el('small', 'pz-id', r.key), meta, rs);
      var cells = el('div', 'pz-cells'), ins = [];
      r.code.forEach(function (a, i) {
        var cell = el('label', 'pz-cell'), inp = box(r.label + ', ' + RNAME[i] + ': amount in ' + M.C.BENCH[r.bench].name, String(cur[i]));
        var out = el('span', 'pz-out'), was = el('span', 'pz-was');
        cell.append(el('span', 'pz-rar', RNAME[i]), inp, out, was); cells.append(cell); ins.push(inp);
        painter('rows', function () {
          var v = E.rows[r.key][i], l = L.rows[r.key][i];
          out.textContent = usd(v) + ' · ' + mg(v);
          var w = [];
          if (v !== l) w.push('live ' + usd(l));
          if (num(inp.value) !== a && !inp.getAttribute('aria-invalid')) w.push('code ' + a.toLocaleString('en-US'));
          was.textContent = w.join(' · ');
        });
        inp.addEventListener('input', function () {
          var v = ins.map(function (x) { return num(x.value); }), msg = '';
          if (!v.every(function (x) { return twoPlaces(x) && x > 0 && x <= 1e9; })) msg = 'Each amount is a number above zero, with at most two decimals.';
          else if (!v.every(function (x, j) { return !j || x >= v[j - 1]; })) msg = 'The amounts can’t go down from common to legendary.';
          setBad('rows:' + r.key, msg, ins);
          if (!msg) set('rows', r.key, same(v, r.code) ? null : v); else paint();
        });
      });
      wrap.append(head, cells); rowsBox.append(wrap);
      rs.addEventListener('click', function () { ins.forEach(function (x, i) { x.value = String(r.code[i]); }); setBad('rows:' + r.key, '', ins); set('rows', r.key, null); });
      painter('rows', function () {
        rs.hidden = !own(D.rows, r.key) && !bad['rows:' + r.key];
        wrap.classList.toggle('pz-uns', unsaved('rows', r.key));
        wrap.classList.toggle('pz-set', own(D.rows, r.key));
      });
    }
    function itemMatch(x, show) {
      var k = x.key;
      switch (show) {
        case 'changed': return !x.give && E.items[x.i] !== K.items[x.i];
        case 'own': return own(D.usd, k);
        case 'unsaved': return !x.give && (E.items[x.i] !== L.items[x.i] || unsaved('usd', k));
        case 'sale': return !x.soon && !x.give;
        case 'soon': return x.soon;
        default: return true;
      }
    }
    function drawItems() {
      paints.items = []; itemsBox.textContent = '';
      var gid = gameSel.value, q = findIn.value.trim().toLowerCase(), show = showSel.value, all = gid === '*', hits = [];
      M.items.forEach(function (x) {
        if (!all && x.game !== gid) return;
        if (q && x.find.indexOf(q) < 0) return;
        if (!itemMatch(x, show)) return;
        hits.push(x);
      });
      itemsSum.textContent = hits.length.toLocaleString('en-US') + (hits.length === 1 ? ' item' : ' items') + (hits.length > shown ? ', the first ' + shown + ' shown' : '');
      if (!hits.length) { itemsBox.append(el('p', 'empty-l', 'No items match.')); return; }
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t pz-items'), hd = el('tr');
      [['Item'], all ? ['Game', 'opt'] : null, ['Slot', 'opt'], ['Rarity'], ['Price'], ['In the shop', 'num']].forEach(function (h) { if (h) hd.append(el('th', h[1] || null, h[0])); });
      tb.append(hd);
      hits.slice(0, shown).forEach(function (x) { tb.append(itemRow(x, all)); });
      sc.append(tb); itemsBox.append(sc);
      if (hits.length > shown) {
        var more = btn('Show ' + Math.min(PAGE, hits.length - shown) + ' more', 'sm more');
        more.addEventListener('click', function () { shown += PAGE; drawItems(); });
        itemsBox.append(more);
      }
    }
    function itemRow(x, all) {
      var tr = el('tr'), t0 = el('td'); tr.dataset.key = x.key;
      t0.append(el('span', 'pz-nm', x.name), el('small', 'pz-id', x.id));
      if (x.soon) t0.append(badge('Not on sale yet'));
      tr.append(t0);
      if (all) tr.append(el('td', 'opt', M.gameBy[x.game] ? M.gameBy[x.game].name : x.game));
      tr.append(el('td', 'opt', x.slotLabel), el('td', 'pz-rarity', RNAME[x.ix] || x.rarity));
      var tp = el('td'), out = el('td', 'num'), was = el('span', 'pz-was'), sel = null, o0 = null;
      if (x.give) tp.append(el('span', 'pz-dim', x.give === 'free' ? 'Free in its game' : 'Earned in its game'));
      else {
        sel = ladderSelect('Price of ' + x.name, ''); o0 = sel.firstChild;
        sel.value = own(D.usd, x.key) ? String(D.usd[x.key]) : '';
        sel.addEventListener('change', function () { set('usd', x.key, sel.value === '' ? null : Number(sel.value)); });
        tp.append(sel);
      }
      tp.append(was); tr.append(tp, out);
      painter('items', function () {
        var i = x.i, v = E.items[i];
        if (o0) o0.textContent = 'By its row (' + usd(E.rows[x.row][x.ix]) + ')';
        out.textContent = x.give ? '' : usd(v) + ' · ' + mg(v);
        was.textContent = x.give ? '' : notes(v, L.items[i], K.items[i]);
        tr.classList.toggle('pz-uns', !x.give && (v !== L.items[i] || unsaved('usd', x.key)));
        tr.classList.toggle('pz-set', own(D.usd, x.key));
      });
      return tr;
    }

    // Products (Golf Tour's XP packs and any later ones)
    function drawProducts() {
      if (!M.products.length) return;
      var c = card('Products', 'Things a game sells again and again (never owned, never in a chest), priced like items: an amount in the game’s currency, or a price of their own.');
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t'), hd = el('tr');
      [['Product'], ['Game', 'opt'], ['Amount', 'opt'], ['Price'], ['In the shop', 'num']].forEach(function (h) { hd.append(el('th', h[1] || null, h[0])); });
      tb.append(hd); sc.append(tb); c.append(sc);
      M.products.forEach(function (P) {
        var tr = el('tr'), t0 = el('td'); tr.dataset.key = P.key; t0.append(el('span', 'pz-nm', P.name), el('small', 'pz-id', P.key.slice(3)));
        if (!P.live) t0.append(badge('Not on sale yet'));
        var sel = ladderSelect('Price of ' + P.gameName + ' ' + P.name, ''), o0 = sel.firstChild, was = el('span', 'pz-was'), tp = el('td'), out = el('td', 'num');
        sel.value = own(D.usd, P.key) ? String(D.usd[P.key]) : '';
        sel.addEventListener('change', function () { set('usd', P.key, sel.value === '' ? null : Number(sel.value)); });
        tp.append(sel, was);
        tr.append(t0, el('td', 'opt', P.gameName), el('td', 'opt', P.amount.toLocaleString('en-US') + ' ' + (M.C.BENCH[P.bench] ? M.C.BENCH[P.bench].name.replace(/ \(.*\)$/, '') : P.bench)), tp, out);
        tb.append(tr);
        painter('products', function () {
          var v = E.products[P.key], l = L.products[P.key], k0 = K.products[P.key];
          o0.textContent = 'By its amount (' + usd(E.byAmount[P.key]) + ')';
          out.textContent = usd(v) + ' · ' + mg(v);
          was.textContent = notes(v, l, k0);
          tr.classList.toggle('pz-uns', v !== l || unsaved('usd', P.key)); tr.classList.toggle('pz-set', own(D.usd, P.key));
        });
      });
    }

    // Tycoon games: passes and products, in dollars
    function drawTycoon() {
      var c = card('Tycoon games', 'Game passes (kept for good, in one game) and products (cash and boosts, in every tycoon game), priced like Roblox in dollars. '
        + 'Leave a box empty for the code’s price. The scale and currencies above don’t change these.');
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t'), hd = el('tr');
      [['Pass or product'], ['Game', 'opt'], ['Price'], ['In the shop', 'num']].forEach(function (h) { hd.append(el('th', h[1] || null, h[0])); });
      tb.append(hd); sc.append(tb); c.append(sc);
      M.ty.forEach(function (X) {
        var tr = el('tr'), t0 = el('td'); tr.dataset.key = X.key; t0.append(el('span', 'pz-nm', X.name), el('small', 'pz-id', X.key.slice(3)));
        var inp = box('Price of ' + X.name + (X.game ? ' in ' + X.gameName : ' in every tycoon game') + ', in dollars', own(D.usd, X.key) ? D.usd[X.key].toFixed(2) : '');
        inp.placeholder = X.code.toFixed(2);
        var tp = el('td'), wrapU = el('span', 'pz-usd'), was = el('span', 'pz-was'), out = el('td', 'num');
        wrapU.append('$', inp); tp.append(wrapU, was);
        tr.append(t0, el('td', 'opt', X.gameName), tp, out); tb.append(tr);
        inp.addEventListener('input', function () {
          var s = inp.value.trim(), v = s === '' ? null : num(s), msg = '';
          if (v !== null && !(twoPlaces(v) && v >= 0.01 && v <= 200 && M.C.usdToMangos(v) <= 17000)) msg = 'A tycoon price is $0.01 to $200, in whole cents.';
          setBad('ty:' + X.key, msg, [inp]);
          if (!msg) set('usd', X.key, v === null ? null : v); else drawBar();
        });
        painter('tycoon', function () {
          var v = E.ty[X.key], l = L.ty[X.key];
          out.textContent = usd(v) + ' · ' + mg(v);
          was.textContent = notes(v, l, X.code);
          tr.classList.toggle('pz-uns', v !== l || unsaved('usd', X.key)); tr.classList.toggle('pz-set', own(D.usd, X.key));
        });
      });
    }

    // Drops: what a drop costs follows its items
    function drawDrops() {
      var c = card('Drops', null), d = el('details'), sm = el('summary', null, M.drops.length + ' drops, the only way to get an item. Each costs ' + Math.round(M.C.DROP_SHARE * 100) + '% of what its average roll is worth, so it follows its items’ prices.');
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t'), hd = el('tr');
      [['Drop'], ['Items', 'num opt'], ['Code', 'num opt'], ['Live', 'num'], ['After saving', 'num']].forEach(function (h) { hd.append(el('th', h[1] || null, h[0])); });
      tb.append(hd); sc.append(tb); d.append(sm, sc); c.append(d);
      M.drops.forEach(function (p) {
        var ids = p.items;
        var tr = el('tr'), now = el('td', 'num'), aft = el('td', 'num'), code = el('td', 'num opt');
        var t0 = el('td'); t0.append(el('span', 'pz-nm', p.name), el('small', 'pz-id', p.id));
        tr.append(t0, el('td', 'num opt', String(ids.length)), code, now, aft); tb.append(tr);
        painter('drops', function () {
          code.textContent = mgText(K.drops[p.id]); now.textContent = mgText(L.drops[p.id]); aft.textContent = mgText(E.drops[p.id]);
          tr.classList.toggle('pz-uns', E.drops[p.id] !== L.drops[p.id]);
        });
      });
    }

    // Fixed prices, shown only
    function drawFixed() {
      var C = M.C, W = M.W;
      var c = card('Fixed prices', 'Set in the code only. The emerald packs are Stripe prices: changing one needs a new Stripe price as well (wallet.js says how).');
      var ul = el('ul', 'pz-fixed');
      [['Skin chest', usd(C.CHEST_USD) + ' · ' + mg(C.CHEST_USD) + ' for one skin at the chest odds'],
        ['Duplicate refund', Math.round(C.REFUND_SHARE * 100) + '% of the drop’s price back for something already owned, so opening drops never makes mangos'],
        ['Reroll', 'One a month for each player: one roll swapped for another of the same drop, free. Unused ones don’t add up.'],
        ['The shop', W.PAYMENTS && W.PAYMENTS.enabled ? 'Open: every signed-in player can buy.' : 'Closed to players (PAYMENTS.enabled is false in wallet.js): only Captains can buy, as a preview, and they are never charged.']]
        .forEach(function (x) { var li = el('li'); li.append(el('b', null, x[0] + ': '), x[1]); ul.append(li); });
      var sc = el('div', 'scroll'), tb = el('table', 'pz-t'), hd = el('tr');
      ['Emerald pack', 'Emeralds', 'Price'].forEach(function (h, i) { hd.append(el('th', i ? 'num' : null, h)); });
      tb.append(hd);
      W.EMERALD_PACKS.forEach(function (e) { var tr = el('tr'); tr.append(el('td', null, e.name), el('td', 'num', e.emeralds.toLocaleString('en-US')), el('td', 'num', usd(e.usd))); tb.append(tr); });
      sc.append(tb); c.append(ul, sc);
    }

    // History: the last saves, newest first
    var histBox;
    function drawHistory() {
      var c = card('History', 'The last ' + LOG_SHOW + ' saves. Load one to put its prices in the editor, check them, then Save to bring them back.');
      var f = el('div', 'filters'), clr = btn('Back to the code’s prices', 'sm danger'); clr.id = 'pzClear';
      f.append(clr); c.append(f); histBox = el('div'); c.append(histBox);
      clr.addEventListener('click', function () {
        if (!size(D) && !Object.keys(bad).length) { say('There are no changes to clear: these are already the code’s prices.'); return; }
        if (!window.confirm('Clear every change in the editor? Nothing is saved until you press Save.')) return;
        D = empty(); bad = {}; redraw(); say('Every change is cleared in the editor. Save to charge the code’s prices again.');
      });
      fillHistory();
    }
    function fillHistory() {
      histBox.textContent = '';
      if (!S.log.length) { histBox.append(el('p', 'empty-l', 'Nothing saved yet: the shop charges the code’s prices.')); return; }
      var ul = el('ul', 'list');
      S.log.forEach(function (h) {
        var li = el('li', 'item pz-h'), meta = el('div', 'meta'), d = new Date(h.t), set0 = fromO(M, h.prices); li.dataset.t = String(h.t);
        var tm = el('time', null, d.toLocaleString()); tm.dateTime = d.toISOString();
        meta.append(tm);
        if (h.t === S.t) meta.append(badge('In force', 'ok'));
        var p = el('p', 'pz-dim', summary(set0)), ld = btn('Load');
        ld.addEventListener('click', function () {
          if (diff(D, S.d).length && !window.confirm('Swap your unsaved changes for the ones saved at ' + d.toLocaleString() + '?')) return;
          D = set0; bad = {}; redraw();
          say('Loaded the changes saved at ' + d.toLocaleString() + '. ' + (diff(D, S.d).length ? 'Save to put them in force.' : 'They are the ones in force.'));
        });
        li.append(meta, p, ld); ul.append(li);
      });
      histBox.append(ul);
    }

    // ---------- Everything ----------
    function redraw() {
      paints = {}; body.textContent = '';
      E = evaluate(M, D);
      drawScale(); drawBench(); drawGames(); drawProducts(); drawTycoon(); drawDrops(); drawFixed(); drawHistory();
      drawBar();
    }
    async function readServer() {
      var r = await fetch(API + 'prices?log=1', { cache: 'no-store' });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(d.error || 'The server answered ' + r.status + '.');
      S.live = d.prices && typeof d.prices === 'object' ? d.prices : null;
      S.t = Number.isSafeInteger(d.t) ? d.t : 0;
      S.now = typeof d.now === 'number' ? d.now : Date.now(); S.at = Date.now();
      S.log = Array.isArray(d.log) ? d.log.filter(function (h) { return h && Number.isSafeInteger(h.t) && h.prices; }).slice(0, LOG_SHOW) : [];
    }
    function adoptServer() { S.d = fromO(M, S.live); L = evaluate(M, S.d); }
    async function start() {
      busy = true; drawBar(); say('Loading the prices…'); loadB.disabled = true;
      try {
        var r = await Promise.all([M ? M : loadCode(), readServer()]);
        M = r[0];
        if (!K) K = evaluate(M, null);
        adoptServer(); D = fromO(M, S.live); bad = {};
        busy = false; body.hidden = false; redraw();
        say(S.t ? 'The changes in force were saved ' + new Date(S.t).toLocaleString() + '.' : 'No changes are in force: the shop charges the code’s prices.');
      } catch (e) {
        busy = false; drawBar(); loadB.disabled = false;
        say('Couldn’t load the prices: ' + errText(e), true);
        if (!M) cnt.textContent = 'Not loaded';
      }
    }
    async function save() {
      if (busy || !M) return;
      if (!diff(D, S.d).length || Object.keys(bad).length) return;
      busy = true; drawBar(); say('Signing and saving…');
      try {
        var tok = await api.token();   // first: a sign-in window may only open straight from the click
        var t = Math.max(Math.round(serverNow()), S.t + 1), O = toO(D, t), r = JSON.stringify(O);
        if (r.length > R_MAX) throw new Error('That’s too many changes for one save.');
        var sig = await api.sign(r);
        var res = await fetch(API + 'prices', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ r: r, sig: sig, base: S.t }) });
        var d = await res.json().catch(function () { return {}; });
        if (d.reason === 'captain' && api.forget) await api.forget();   // the wrong Google account: ask again next time
        if (!res.ok) throw new Error(d.error || 'The server answered ' + res.status + '.');
        S.live = d.prices; S.t = d.t;
        S.log.unshift({ t: d.t, prices: d.prices }); S.log = S.log.slice(0, LOG_SHOW);
        adoptServer(); D = fromO(M, S.live); bad = {};
        busy = false; redraw();
        say('Saved. The server charges these prices now; shop pages show them the next time they check the wallet.');
      } catch (e) {
        busy = false; drawBar();
        say('Couldn’t save: ' + errText(e), true);
      }
    }
    saveB.addEventListener('click', save);
    discB.addEventListener('click', function () {
      if (!M) return;
      D = fromO(M, S.live); bad = {}; redraw(); say('Your unsaved changes are gone; these are the prices in force.');
    });
    loadB.addEventListener('click', function () {
      if (M && diff(D, S.d).length && !window.confirm('Reload the prices and lose your unsaved changes?')) return;
      start();
    });
    // Leaving with unsaved changes (Lock reloads the page) asks first.
    pending = function () { return !!M && (diff(D, S.d).length > 0 || Object.keys(bad).length > 0); };

    if (navigator.webdriver) window.__pricing = {
      get ready() { return !!M && !!E && !busy; }, get busy() { return busy; },
      get draft() { return JSON.parse(JSON.stringify(D)); }, get live() { return JSON.parse(JSON.stringify(S.live)); }, get t() { return S.t; },
      get unsaved() { return M ? diff(D, S.d) : []; }, get bad() { return Object.keys(bad); }, get miss() { return SB ? Object.keys(SB.miss).sort() : []; },
      get counts() { return M ? { items: M.items.length, rows: M.rows.length, games: M.games.length, products: M.products.length, ty: M.ty.length, drops: M.drops.length } : null; },
      item: function (id) { var x = M.byId[id]; return x ? { code: K.items[x.i], live: L.items[x.i], draft: E.items[x.i], row: x.row, mangos: M.C.usdToMangos(E.items[x.i]) } : null; },
      row: function (k) { return { code: K.rows[k], live: L.rows[k], draft: E.rows[k] }; },
      product: function (k) { return { code: K.products[k], live: L.products[k], draft: E.products[k] }; },
      ty: function (k) { return { code: K.ty[k], live: L.ty[k], draft: E.ty[k] }; },
      drop: function (id) { return { code: K.drops[id], live: L.drops[id], draft: E.drops[id] }; },
      // Every price with a set of changes, for comparing with the server's arithmetic.
      prices: function (d) { var P = evaluate(M, d ? fromO(M, d) : null), o = { items: {}, products: P.products, ty: P.ty, drops: P.drops }; M.items.forEach(function (x) { if (!x.give) o.items[x.id] = M.C.usdToMangos(P.items[x.i]); }); E = evaluate(M, D); return o; }
    };
    start();
  }

  var pending = null;   // the tab mounted last: does it have unsaved changes?
  window.addEventListener('beforeunload', function (e) { if (pending && pending()) { e.preventDefault(); e.returnValue = ''; } });
  window.BackRoomPricing = { admin: admin };
})();
