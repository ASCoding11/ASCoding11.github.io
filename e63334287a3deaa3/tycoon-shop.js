/*
 * Tycoon shop: what the tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon) sell for the Back Room wallet's emeralds, and the
 * shop panel they open. Modelled on how Roblox tycoons sell things:
 *   PASSES    bought once and kept for good (a Roblox "game pass"): 2x profits, auto-collect, faster crews, bigger
 *             storage, better offline earnings, and one special per game.
 *   PRODUCTS  bought as often as wanted (a Roblox "developer product"): cash worth some minutes of the player's current
 *             income, and timed 2x boosts.
 * Prices are 40% below what Roblox tycoons charge for the same thing: each item's `rbx` is that price in Robux, turned into
 * US dollars (`usd`) at 400 Robux for $4.99 (Roblox's smallest regular pack in the app) times SCALE (0.6), and then into whole
 * emeralds (`em`, from $0.99 up) or whole mangos (`mg`, below), at 7 emeralds (119 mangos) for $0.99, the smallest emerald
 * pack (wallet.js EMERALD_PACKS). Bigger cash products are better value on purpose. See shop/PRICING.md.
 * Every game also sells the same four SHARED passes: Extra Hands I, II and III (crew1-3: each adds one more helper of every
 * kind the player already has, right away, TycoonShop.crew(perks) of them) and Mega Profits (mega: another 2x on
 * every sale, 4x with 2x Profits). WHAT A PASS SAYS IS WHAT IT DOES: each was measured in each game at every stage of a
 * playthrough (shop/PRICING.md, "What the tycoon passes are worth"); measure again before changing a text or a number.
 * LOOKS (clothes, pets, paint) are a part of the panel too, in tycoon-looks.js, fetched only for a player who may see them.
 *
 * THE SERVER IS THE TRUTH. After changing anything in CATALOG below, run  node e63334287a3deaa3/shop/tools/server-data.js
 * and commit functions/_catalog.js (CATALOG.TYCOON): the server only sells what it lists there, at its own price.
 * Buying is POST /api/wallet/tycoon (functions/_wallet.js, "Tycoon perks"). Passes come back in the wallet's `owned` as
 * 'ty:<game>:<id>'; a product comes back as a grant { id, g, k } that the game applies once (core.redeem(id, fn), kept in
 * the game's own save) and then claims, so a purchase is never applied twice or lost to a closed tab.
 *
 * WHO SEES THE SHOP. Nobody, until wallet.js PAYMENTS.enabled is true (the one switch for real money on the site), except a
 * captain signed in with Google (captains.js), who sees it as a preview and is never charged (the server's rule). Every
 * element with `data-tycoon-shop` is the shop button: hidden while the shop is shut, opens the panel when clicked.
 * Its value, if any ('cash', 'boost' or 'passes'), opens the panel at that part. TycoonShop.available() says whether the
 * shop is open to this player, and document gets a `tycoon:shopstate` event { detail: { available } } whenever that changes,
 * so a game can show or hide its own shop shortcuts (a "+" by the cash, a 2x boost button). TycoonShop.open(section) opens
 * it from game code, and does nothing while the shop is shut; a pass id ('crew1', 'mega', or 'crew' for the next Extra Hands
 * not owned yet) opens it at that pass.
 * INSTANT BUY. When the player is short of cash for something in the game, TycoonShop.quickOffer(short) gives the smallest
 * cash product that covers it ({ id, name, cash, price } with price like '\uD83E\uDD6D 8', or null), and
 * TycoonShop.quickBuy(short, label, done) opens a small card for it (what it is for, the pack, its cash and its price),
 * buys that pack, pays the cash in and then calls done() so the game finishes the purchase. short is the cash missing, or a
 * function that works it out right now (best where the price or the cash can move under the card: a pad that is paid into,
 * a foreman who buys things). With a number, cash the core has spent since (core.S.cash) counts as missing too. A pack that
 * no longer covers it is offered again instead of sold, and one that falls a little short is topped up, so the thing the
 * player paid for is always bought. TycoonShop.price(id) is any pass or product's price label.
 *
 * WHAT IS SHOWN IS WHAT IS SOLD. render() notes the item, price and cash amount behind every button it draws (`shown`), and
 * a click buys exactly that note: the Buy now card keeps the offer it opened with, and a price that changed since is drawn
 * again (with a line saying so, and the buttons dead for a moment) instead of charged. The cash amount shown is a promise
 * too: income moves while a card is open, so it is kept (localStorage 'tycoonshop:due') until the grant arrives, and the
 * grant pays that much or what the pack is worth by then, whichever is more.
 *
 * A GAME USES IT like this (after loading ../wallet.js and ../tycoon-shop.js; captains.js is already in its <head>):
 *   TycoonShop.perksNow('heartwood')   the passes this browser last saw on the account, for core.setPerks() before the
 *                                      save's offline earnings are worked out (the server answer follows a moment later)
 *   TycoonShop.attach({ game: 'heartwood', core, toast: fn(text) })   once the save is loaded. core must have
 *                                      setPerks(perks), addBoost(id, mult, seconds), cashFor(seconds), grant(cash, why),
 *                                      redeem(id, fn). toast is the game's own one-line message (optional). Pass a redeem
 *                                      that saves straight after it pays: the purchase is claimed on the server next.
 *                                      core.settled() (optional): false in a new player's first minutes, when Buy now and
 *                                      the ads (tycoon-ads.js) stay away. looks: 'js/looks.js', the game's looks (optional).
 * Perks from passes are never saved in the game: they follow the Google account, on every device.
 */
(function () {
  'use strict';
  if (window.TycoonShop) return;

  var MPE = 17;
  // Robux to dollars: 400 Robux for $4.99. SCALE 0.6 is 40% below Roblox's own prices (the owners' rule since 23 Dec
  // 2026; it was 1 from 17 Dec), the same number as PRICE_SCALE in cosmetics.js.
  var ROBUX_USD = 4.99 / 400, SCALE = 0.6;
  var GAMES = { heartwood: 'Idle Woodshop Tycoon', motherlode: 'Idle Mine Tycoon', gearhead: 'Idle Garage Tycoon' };
  // id: the perk name the game's core.setPerks() reads. ico: a key into ICONS below.
  var PASSES = {
    heartwood: [
      { id: 'x2', name: '2x Profits', rbx: 449, ico: 'x2', desc: 'Every sale pays double, for good.' },
      { id: 'auto', name: 'Auto-Collect', rbx: 299, ico: 'auto', desc: 'Money banks itself, finished planks fly to you from a few steps away, and every customer tips 60%.' },
      { id: 'speed', name: 'Faster Crews', rbx: 199, ico: 'speed', desc: 'Every helper and machine works 50% faster, and trees grow back 50% faster.' },
      { id: 'storage', name: 'Bigger Yards', rbx: 149, ico: 'box', desc: 'You, your helpers and every pile hold twice as much, and everything sells for 20% more.' },
      { id: 'offline', name: 'Idle Pro', rbx: 399, ico: 'moon', desc: 'Away earnings at 100% instead of 50%, for up to 6 hours instead of 3.' },
      { id: 'tool', name: 'Golden Axe', rbx: 249, ico: 'axe', desc: 'You and your lumberjacks chop twice as hard, and every 4th tree falls golden: its logs sell for double.' }
    ],
    motherlode: [
      { id: 'x2', name: '2x Profits', rbx: 449, ico: 'x2', desc: 'Every ore sale pays double, for good.' },
      { id: 'auto', name: 'Auto-Run', rbx: 299, ico: 'auto', desc: 'Every shaft, the lift and the minecart run themselves, no managers needed. Nobody slacks off or stops for coffee, and every sale pays 60% more.' },
      { id: 'speed', name: 'Faster Crews', rbx: 199, ico: 'speed', desc: 'Miners, the lift and the minecart move 50% faster.' },
      { id: 'storage', name: 'Deep Bins', rbx: 149, ico: 'box', desc: 'Every shaft’s crate, the ore pile and the minecart hold twice as much, and every sale pays 20% more.' },
      { id: 'offline', name: 'Idle Pro', rbx: 399, ico: 'moon', desc: 'Away earnings at 100% instead of 50%, for up to 10 hours instead of 3, and every sale pays 25% more.' },
      { id: 'lift', name: 'Express Lift', rbx: 149, ico: 'lift', desc: 'The lift carries twice as much, in a gold-trimmed cage, and every sale pays 20% more.' }
    ],
    gearhead: [
      { id: 'x2', name: '2x Profits', rbx: 449, ico: 'x2', desc: 'Every job and every sale pays double, for good.' },
      { id: 'auto', name: 'Auto-Collect', rbx: 299, ico: 'auto', desc: 'Pay goes straight into your cash, with no register to empty, and every job, sale and building pays 40% more.' },
      { id: 'speed', name: 'Turbo Crew', rbx: 199, ico: 'speed', desc: 'Your whole crew and the parts works run 50% faster, nobody slacks off as often, and every job, sale and building pays 40% more.' },
      { id: 'vip', name: 'VIP', rbx: 199, ico: 'crown', desc: 'One customer in five is a VIP who pays 2.5 times as much, you get a gold VIP tag, and every job, sale and building pays 40% more.' },
      { id: 'offline', name: 'Idle Pro', rbx: 399, ico: 'moon', desc: 'Away earnings at 100% instead of 50%, for up to 6 hours instead of 3.' }
    ]
  };
  // The same products in every game. cash: minutes of the player's current income; boost: [multiplier, seconds].
  // Sold in every game, after its own five or six. Extra Hands are cheap, so players top up their crew a little at a time.
  // Their text says which helpers, because it differs by game (crewDesc below; the code: core.js extraOf in heartwood,
  // extraHands in motherlode, freeHands in gearhead).
  // need: the pass to own first. Each step up gives exactly what the cheaper one below it gives, so sold on its own it would
  // only be the same thing for more money (Mega Profits without 2x Profits is 2x, for $2.62 more). The shop alone holds to
  // this: the wallet would still sell a step on its own, and every game counts one that is owned without the one below.
  var SHARED = [
    { id: 'crew1', name: 'Extra Hands I', rbx: 99, ico: 'crew' },
    { id: 'crew2', name: 'Extra Hands II', rbx: 149, ico: 'crew', need: 'crew1' },
    { id: 'crew3', name: 'Extra Hands III', rbx: 199, ico: 'crew', need: 'crew2' },
    { id: 'mega', name: 'Mega Profits', rbx: 799, ico: 'x2', need: 'x2', desc: 'Another 2x on every sale. With 2x Profits, that is 4x.' }
  ];
  var crewDesc = {
    heartwood: 'One more lumberjack in every area, and one more carrier, forklift driver and foreman, as soon as you have your first. Everything sells for 20% more too.',
    motherlode: 'One more miner in every shaft you have and every one you open, +25% output each. Every sale pays 15% more too.',
    gearhead: 'One more helper of every kind you have unlocked, right away. Every job, sale and building pays 35% more too.'
  };
  var crewHead = { heartwood: 'More helpers, right away', motherlode: 'More miners, right away', gearhead: 'More helpers, right away' };
  // Each game gets its own copy of the shared passes, so a live price change for one game's pass (reprice, below) stays in
  // that game.
  Object.keys(PASSES).forEach(function (g) { PASSES[g] = PASSES[g].concat(SHARED.map(function (x) { var c = {}; for (var k in x) c[k] = x[k]; if (!c.desc) c.desc = crewDesc[g]; return c; })); });

  var PRODUCTS = [
    { id: 'cash5', name: 'Cash Bag', rbx: 25, ico: 'cash', cash: 5, desc: '5 minutes of your income, now.' },
    { id: 'cash15', name: 'Cash Crate', rbx: 69, ico: 'cash', cash: 15, desc: '15 minutes of your income, now.' },
    { id: 'cash60', name: 'Cash Truck', rbx: 249, ico: 'cash', cash: 60, desc: 'An hour of your income, now.' },
    { id: 'cash240', name: 'Cash Vault', rbx: 749, ico: 'cash', cash: 240, desc: 'Four hours of your income, now. The best value.' },
    { id: 'boost10', name: '2x Boost: 10 minutes', rbx: 49, ico: 'bolt', boost: [2, 600], desc: 'Every sale pays double for 10 minutes.' },
    { id: 'boost30', name: '2x Boost: 30 minutes', rbx: 99, ico: 'bolt', boost: [2, 1800], desc: 'Every sale pays double for 30 minutes. Stacks with 2x Profits.' },
    { id: 'boost120', name: '2x Boost: 2 hours', rbx: 299, ico: 'bolt', boost: [2, 7200], desc: 'Every sale pays double for 2 hours. Stacks with 2x Profits.' }
  ];
  // An item's text in this game, for this player. Boosts: what they double, and that they run down while the player is away
  // too (every tycoon's away pay counts them, so a game that stops doing that must change this text and tycoon-ads.js). Idle
  // Pro: the away rate the player has now (core.offlineEff(), which upgrades can have raised past 50% in Idle Garage
  // Tycoon) and the hours they have now (core.offlineCap(), which Star Powers raise in Idle Mine Tycoon).
  var PRO = { motherlode: { h: 7, pay: 25 }, other: { h: 3 } };   // Idle Pro: the hours it adds, and what every sale pays more (D.OFFLINE, D.PERK.pro)
  function textOf(it, own) {
    if (it.boost) return L(G.game === 'gearhead' ? 'Every job and every sale pays double for {t}.' : 'Every sale pays double for {t}.', { t: L(it.boost[1] < 3600 ? it.boost[1] / 60 + ' minutes' : it.boost[1] / 3600 + ' hours') }) +
      (it.boost[1] > 600 ? ' ' + L('Stacks with 2x Profits.') : '') + ' ' + L('It keeps counting down while you are away.');
    if (it.id === 'offline' && G.core.offlineEff && G.core.offlineCap) try {
      var p = Math.round(G.core.offlineEff() * 100), h = Math.round(G.core.offlineCap() / 360) / 10;
      if (!(p > 0 && h > 0)) return L(it.desc);
      var P = PRO[G.game] || PRO.other, more = P.pay ? ' ' + L('Every sale pays {p}% more too.', { p: P.pay }) : '';
      if (own) return L('Away earnings at the full 100%, for up to {h} hours.', { h: h }) + more;
      return L(p < 100 ? 'Away earnings at 100% instead of {p}%, for up to {h} hours instead of {g}.' : 'Away earnings at the full 100%, for up to {h} hours instead of {g}.', { p: p, h: h + P.h, g: h }) + more;
    } catch (e) {}
    return L(it.desc);
  }
  // Each item's Robux price (rbx) becomes US dollars (usd, to the cent), and that becomes mangos the same way as wallet.js
  // and cosmetics.js (see there); each item then gets em (whole emeralds) or mg (whole mangos, under $0.99) for the server
  // catalogue and the buttons.
  function usdToMangos(usd) {
    if (!(usd > 0)) return 0;
    if (usd >= 0.99) return Math.round(usd * 7 / 0.99) * 17;
    return Math.max(1, Math.round(usd * 119 / 0.99));
  }
  function priced(it) { it.usd = Math.round(it.rbx * ROBUX_USD * SCALE * 100) / 100; var m = usdToMangos(it.usd); if (m % MPE === 0 && it.usd >= 0.99) it.em = m / MPE; else it.mg = m; }
  Object.keys(PASSES).forEach(function (g) { PASSES[g].forEach(priced); });
  PRODUCTS.forEach(priced);
  // Live prices from the admin page's Pricing tab (functions/_prices.js): the wallet's state carries the changes in force,
  // in dollars: 'ty:<game>:<pass>' for one game's pass, 'ty:<product>' for a product in every game. Anything without one
  // goes back to its price above.
  function reprice(O) {
    var u = O && typeof O === 'object' && O.k === 'prices' && O.usd && typeof O.usd === 'object' ? O.usd : {};
    function set(it, usd) {
      delete it.em; delete it.mg;
      if (typeof usd !== 'number' || !(usd > 0)) return priced(it);
      it.usd = usd; var m = usdToMangos(usd); if (m % MPE === 0 && usd >= 0.99) it.em = m / MPE; else it.mg = m;
    }
    Object.keys(PASSES).forEach(function (g) { PASSES[g].forEach(function (it) { set(it, Object.prototype.hasOwnProperty.call(u, 'ty:' + g + ':' + it.id) ? u['ty:' + g + ':' + it.id] : null); }); });
    PRODUCTS.forEach(function (it) { set(it, Object.prototype.hasOwnProperty.call(u, 'ty:' + it.id) ? u['ty:' + it.id] : null); });
  }
  // reprice(O): the live prices O (or null) on every pass and product above (the admin page's Pricing tab uses it too).
  var CATALOG = { usdToMangos: usdToMangos, MPE: MPE, GAMES: GAMES, PASSES: PASSES, PRODUCTS: PRODUCTS, reprice: reprice };

  var api = window.TycoonShop = { CATALOG: CATALOG };
  // (Blocked or missing storage doesn't stop the shop: every use of it below is guarded, it just remembers nothing.)
  if (!window.document || !document.createElement || /^build$/.test((window.location || {}).hostname)) return;   // server-data.js reads CATALOG only

  // ---------------------------------------------------------------- state
  var API = /(^|\.)ascoding11\.com$/.test(location.hostname) ? '/api/' : 'https://ascoding11.com/api/';
  var CACHE = 'tycoonshop:v1';
  var G = null;                // { game, core, toast }
  var SV = { ready: false, signedIn: null, closed: false, error: '', balance: 0, owned: [], grants: [], captain: false, test: false };
  var busy = false;
  function L(s, v) { try { return window.BackRoomLang ? BackRoomLang.t(s, v) : fill(s, v); } catch (e) { return fill(s, v); } }
  function fill(s, v) { return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; }
  function lsGet() { try { var o = JSON.parse(localStorage.getItem(CACHE) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function lsSet(o) { try { localStorage.setItem(CACHE, JSON.stringify(o)); } catch (e) {} }
  // The cash amounts promised on a button that was tapped, by game and pack, until their grants are paid in (deliver).
  // They are kept in localStorage too, in case the page closes between paying and the cash arriving.
  var DUE = 'tycoonshop:due', due = null;
  function dues() { if (!due) { try { due = JSON.parse(localStorage.getItem(DUE) || 'null'); } catch (e) {} if (!due || typeof due !== 'object') due = {}; } return due; }
  function setDue(what, cash) { var d = dues(), k = G.game + ':' + what; if (cash > 0) d[k] = cash; else delete d[k]; try { localStorage.setItem(DUE, JSON.stringify(d)); } catch (e) {} }
  function rid() { var s = '', a = new Uint8Array(16); try { crypto.getRandomValues(a); } catch (e) { for (var j = 0; j < 16; j++) a[j] = Math.random() * 256; } for (var i = 0; i < 16; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(a[i] % 36); return s; }
  function passOf(game, id) { return (PASSES[game] || []).filter(function (p) { return p.id === id; })[0] || null; }
  function prodOf(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0] || null; }

  function payOpen() { try { var w = window.BackRoomWallet; return !!(w && w.PAYMENTS && w.PAYMENTS.enabled); } catch (e) { return false; } }
  function captain() { try { var c = window.BackRoomCaptains; return !!(c && c.captain && c.captain()); } catch (e) { return false; } }
  function shopOpen() { return payOpen() || captain() || (SV.signedIn && !SV.closed && SV.ready && SV.captain); }
  // Captains own every pass (the owners' rule since 17 Dec 2026): nothing is bought or stored for it, the passes simply
  // count as owned while a captain is signed in. captains.js decides once it has answered; until then (a moment after the
  // page loads) the last answer this browser saw does: the server's, or the cache's cap. Products stay as they are (free
  // for captains, the server's rule).
  function capKnown() { try { var c = window.BackRoomCaptains; return !!(c && c.known && c.known()); } catch (e) { return false; } }
  // A captain can switch the free passes off for a game (captains.js perksOn(game), 'br-perks:<game>'), to play it with
  // only what the account really owns, like everyone else.
  function capPerksOn(game) { try { var c = window.BackRoomCaptains; return !(c && c.perksOn) || c.perksOn(game); } catch (e) { return true; } }
  function allPasses(game) {
    if (!capPerksOn(game)) return false;
    if (captain()) return true;
    if (capKnown()) return false;                      // captains.js has answered: not a captain (or signed out)
    return !!(SV.ready && SV.signedIn && !SV.closed && SV.captain) || lsGet().cap === 1;
  }
  function needs(p) { return p.need && !hasPass(G.game, p.need) ? passOf(G.game, p.need) : null; }   // the pass to buy before this one, or null
  function hasPass(game, id) { return allPasses(game) || SV.owned.indexOf('ty:' + game + ':' + id) >= 0; }

  // The passes this browser last saw on the account (localStorage), as core.setPerks() wants them. all: every pass (a
  // captain: allPasses(), so a captain's offline earnings count them too).
  // GONE: passes that are no longer sold; who has one keeps it. The Garage's Founder's Car is a look out of the drops since
  // 24 December 2026 (shop/catalog/gearhead.js).
  var GONE = { gearhead: [{ id: 'car' }] };
  function perksFrom(owned, game, all) {
    var out = {};
    (PASSES[game] || []).concat(GONE[game] || []).forEach(function (p) { out[p.id] = !!all || owned.indexOf('ty:' + game + ':' + p.id) >= 0; });
    return out;
  }
  api.perksNow = function (game) { var c = lsGet(); return perksFrom(Array.isArray(c.owned) ? c.owned : [], game, allPasses(game)); };

  // ---------------------------------------------------------------- the server
  var storeP = null;
  function store() {
    if (window.Store) return Promise.resolve(window.Store);
    if (!storeP) {
      storeP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/store.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); })
        .then(function () { return window.Store || null; });
      storeP.catch(function () { storeP = null; });
    }
    return storeP;
  }
  var writes = 0;
  function call(path, body, user) {
    if (!body) return ask(path, null, user);
    var end = function () { writes++; }, p = (writes++, ask(path, body, user)); p.then(end, end);
    return p;
  }
  function ask(path, body, user) {
    return (user ? Promise.resolve(user) : store().then(function (St) { return St ? St.user() : null; })).then(function (u) {
      if (!u) { var e = new Error(L('Sign in with Google to use the shop.')); e.reason = 'signin'; throw e; }
      return u.getIdToken().then(function (t) {
        var h = { Authorization: 'Bearer ' + t }; if (body) h['Content-Type'] = 'application/json';
        return fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined });
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.error || L('Something went wrong. Try again in a minute.')); e.reason = d.reason || (r.status === 401 ? 'signin' : 'server'); e.data = d; throw e; }
        return d;
      });
    });
  }
  function adopt(st) {
    if (!st || typeof st.balance !== 'number') return;
    if (Object.prototype.hasOwnProperty.call(st, 'prices')) { reprice(st.prices); LIVE = st.prices; lookPrices(); }
    SV.ready = true; SV.signedIn = true; SV.closed = false; SV.error = '';
    SV.balance = st.balance; SV.captain = !!st.captain; SV.test = !!st.test;
    SV.owned = Array.isArray(st.owned) ? st.owned.filter(function (x) { return typeof x === 'string' && /^(ty:|(hw|ml|gh)-)/.test(x); }) : [];   // passes, and looks (shop/catalog)
    SV.grants = Array.isArray(st.grants) ? st.grants.filter(function (g) { return g && typeof g.id === 'string'; }) : [];
    lsSet({ owned: SV.owned, at: Date.now(), cap: SV.captain ? 1 : 0 });
    applyPerks();
    deliver();
    render();
  }
  // A wallet asked for before or during a purchase can answer after it, and would take back what was just bought until the
  // next refresh. So an answer that any purchase or claim (`writes`, counted as each starts and ends) overlapped is asked for again.
  function refresh() {
    if (!G) return Promise.resolve();
    var at = writes;
    return call('wallet').then(function (st) { return at === writes ? adopt(st) : refresh(); }, function (e) {
      SV.ready = true;
      if (e.reason === 'signin') { SV.signedIn = false; SV.owned = []; SV.grants = []; lsSet({ owned: [], at: Date.now() }); applyPerks(); if (api.isOpen()) publicPrices(); }
      else if (e.reason === 'closed') { SV.signedIn = true; SV.closed = true; var c = lsGet(); if (c.cap) { c.cap = 0; lsSet(c); } applyPerks(); }   // not a captain
      else SV.error = e.message;
      render();
    }).then(showButtons);
  }

  // ---------------------------------------------------------------- applying
  var askedP = false;
  function publicPrices() {
    if (askedP) return; askedP = true;
    fetch(API + 'prices').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && SV.signedIn === false && Object.prototype.hasOwnProperty.call(d, 'prices')) { reprice(d.prices); LIVE = d.prices; lookPrices(); shown = {}; render(); }   // (nothing can be bought yet, so no "a price changed")
    }).catch(function () { askedP = false; });
  }
  function applyPerks() { if (G && G.core && G.core.setPerks) try { G.core.setPerks(perksFrom(SV.owned, G.game, allPasses(G.game))); } catch (e) {} if (window.TycoonLooks) TycoonLooks.refresh(); }
  function applyProduct(k) {
    var p = prodOf(k), c = G.core; if (!p) return '';
    if (p.cash) {
      var amt = Math.max(0, +c.cashFor(p.cash * 60) || 0, +dues()[G.game + ':' + p.id] || 0); setDue(p.id, 0);
      if (buying) { var gap = missing(buying); if (gap > amt && gap < amt * 4) amt = gap * 1.000001; }   // Buy now: a foreman spent some meanwhile, so top it up 
      c.grant(amt, p.name); return L('{n}: +{m}', { n: L(p.name), m: money(amt) });
    }
    if (p.boost) { c.addBoost('paid2x', p.boost[0], p.boost[1]); return L('{n} is on', { n: L(p.name) }); }
    return '';
  }
  var claiming = false;
  function deliver() {
    if (!G || claiming) return;
    if (window.Tycoon && Tycoon.tabOk && !Tycoon.tabOk()) return;   // a newer tab has the save, so its shop collects (tycoon.js oneTab)
    var mine = SV.grants.filter(function (g) { return g.g === G.game; });
    if (!mine.length) return;
    var ids = [];
    mine.forEach(function (g) {
      var msg = '';
      try { G.core.redeem(g.id, function () { msg = applyProduct(g.k); }); } catch (e) {}
      if (msg) say(msg);
      ids.push(g.id);
    });
    claiming = true;
    call('wallet/tycoon', { game: G.game, claim: ids }).then(function (d) { if (d.state) { claiming = false; adopt(d.state); } }, function () {}).then(function () { claiming = false; });
  }
  function money(n) { return window.Tycoon ? Tycoon.money(n) : '$' + Math.round(n); }
  function say(t) { if (G && G.toast) try { G.toast(t); return; } catch (e) {} toastEl(t); }

  // ---------------------------------------------------------------- looks (tycoon-looks.js and the game's js/looks.js)
  // Fetched once the shop is open to this player, and then only if the game's looks are on sale (live: true in its
  // catalogue file) or the player is a captain. cosmetics.js, which knows their prices, waits until the panel opens.
  var BASE = (function () { try { return document.currentScript.src.replace(/[^\/]*$/, ''); } catch (e) { return '../'; } })();
  var LIVE = null, looksLive = false, looksP = null, pricesP = null;
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function looksOn() { return !!(G && G.looks) && (captain() || (looksLive && payOpen())); }
  function startLooks() {
    if (!G || !G.looks || looksP || !shopOpen()) return;
    var g = G.game;
    looksP = script(BASE + 'shop/catalog/' + g + '.js').then(function () {
      var q = window.BACKROOM_CATALOG; if (Array.isArray(q)) looksLive = q.some(function (d) { return d && d.game === g && d.live === true; });
      if (!looksOn()) { looksP = null; return; }
      return script(BASE + 'tycoon-looks.js').then(function () { TycoonLooks.host(looksHost()); return script(G.looks); }).then(function () { if (api.isOpen()) { lookPrices(true); render(); } });
    }).catch(function () { looksP = null; });
  }
  // cosmetics.js, with the live prices the wallet sent. load: fetch it now if it isn't here.
  function lookPrices(load) {
    if (window.BackRoomCosmetics) { try { BackRoomCosmetics.setPrices(LIVE); } catch (e) {} return; }
    if (load && !pricesP && window.TycoonLooks) pricesP = script(BASE + 'cosmetics.js').then(function () { lookPrices(); render(); }, function () { pricesP = null; });
  }
  function looksHost() {
    return { core: G.core, L: L, esc: esc, svg: svg, on: looksOn, all: function () { return allPasses(G.game); }, has: function (id) { return SV.owned.indexOf(id) >= 0; },
      say: say, render: render, close: close, open: function (s) { api.open(s); }, drops: openDrops };
  }
  // The looks' drops: the site's shop on this game's own tab, over the game (gameshop.js). What was won there is read back.
  function openDrops(tab) { if (window.GameShop && GameShop.on()) { close(); GameShop.open(typeof tab === 'string' ? tab : 'game'); } }
  // "Get emeralds": the same shop on its emerald packs, over the game. Closing it comes back to this panel where it was
  // left, or to the Buy now card if that is still short of cash. (Without gameshop.js the link opens the shop in another tab.)
  var again = null;
  function emeralds() {
    if (!window.GameShop || !GameShop.on()) return false;
    var a = { q: qb, top: ov && ov.firstChild ? ov.firstChild.scrollTop : 0 };
    openDrops('emeralds'); again = a; return true;
  }
  document.addEventListener('gameshop', function (e) {
    if (!e.detail || e.detail.open || !G) return;
    var a = again; again = null;
    if (!a || api.isOpen()) { refresh(); return; }
    if (a.q) { var m = missing(a.q); if (!(m > 0)) { refresh(); return; } quote(a.q, m); }
    qb = a.q; open(''); if (!qb && ov.firstChild) ov.firstChild.scrollTop = a.top;
  });
  document.addEventListener('gameshop:wear', function (e) { var t = window.TycoonLooks, id = e.detail && e.detail.id; if (!t || !G) return; e.preventDefault(); refresh().then(function () { t.wear(id); }); });

  // ---------------------------------------------------------------- the panel
  var ICONS = {
    x2: '<path d="M4 7l6 10M10 7L4 17"/><path d="M14 9.5a3 3 0 0 1 6 0c0 2.5-6 4-6 7.5h6"/>',
    auto: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/><path d="M9 12l2 2 4-4"/>',
    speed: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    axe: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M12 9L4 20"/>',
    lift: '<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M9 10l3-3 3 3M9 14l3 3 3-3"/>',
    crew: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M17 8v6M14 11h6"/>',
    crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
    car: '<path d="M4 16v-3l2-4.5A2 2 0 0 1 7.8 7h8.4a2 2 0 0 1 1.8 1.5L20 13v3"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9v.01M17.5 15v.01"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    shirt: '<path d="M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
    paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 11.5c-3 0-5.5 3-5.5 5.6 0 2 1.7 2.9 3.2 2.3 1.5-.6 3.1-.6 4.6 0 1.5.6 3.2-.3 3.2-2.3 0-2.6-2.5-5.6-5.5-5.6z"/>',
    house: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    cart: '<path d="M3 6h18l-2.5 9h-13z"/><circle cx="8" cy="19" r="2"/><circle cx="16" cy="19" r="2"/>',
    gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 6 3-6M12 21L9 9M12 21l3-12"/>'
  };
  function svg(k, cls) { return '<svg class="' + (cls || 'ts-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[k] || '') + '</svg>'; }
  function tile(k) { return '<i class="ts-tile" style="--c:' + (TILE[k] || '#16a34a') + '">' + svg(k) + '</i>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function emStr(n) { return L(n === 1 ? '{n} emerald' : '{n} emeralds', { n: n }); }
  function mgStr(n) { return L(n === 1 ? '{n} mango' : '{n} mangos', { n: n }); }
  // An item's price: in mangos for the server, as words for the confirm step, and as a short chip for buttons.
  var GEM = '\uD83D\uDC8E', MANGO = '\uD83E\uDD6D';
  function mangosOf(it) { return it.mg ? it.mg : it.em * MPE; }
  function priceWords(it) { return it.mg ? mgStr(it.mg) : emStr(it.em); }
  function priceChip(it) { return it.mg ? MANGO + ' ' + it.mg : GEM + ' ' + it.em; }
  function balStr(m) {
    if (SV.captain) return L('Captain: free');
    if (m < 0) return '−' + balStr(-m);                  // below zero after a refund
    var e = Math.floor(m / MPE), r = m - e * MPE;
    return r ? (e ? emStr(e) + ' ' : '') + mgStr(r) : emStr(e);
  }

  // The panel is drawn like the games' own: white cards, a thick outline in the game's own ink and chunky buttons (LOOK below
  // has each game's colours; the ink and the two fonts are the game's own variables). Gearhead's panels have no outline.
  var LOOK = { motherlode: ['#ffe766', '#ffbe2b', '#f6f1fc'], heartwood: ['#8fe8a6', '#4fd07f', '#f2f7fd'], gearhead: ['#ffffff', '#e4f3fb', '#f3f5f9'] };
  var TILE = { x2: '#f59e0b', auto: '#2f9be8', speed: '#f97316', box: '#8b5cf6', moon: '#4f6bff', crew: '#ec4f86', crown: '#d97706', cash: '#16a34a', bolt: '#f97316', gem: '#16a34a' };
  var CSS = '.ts-ov{--tsi:var(--ink,#1f2a44);--tsb:2px solid var(--tsi);--tss:0 3px 0 var(--tsi);position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(18,14,36,.6);padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));font:700 14px/1.35 var(--f-b,system-ui,-apple-system,"Segoe UI",sans-serif);color:var(--tsi);user-select:none;-webkit-user-select:none}' +
    '.ts-card.flat{--tsb:1px solid rgba(29,43,68,.2);--tss:0 2px 6px rgba(20,30,50,.16)}' +
    '.ts-card{width:min(780px,100%);max-height:100%;overflow:auto;background:#fff;border:3px solid var(--tsi);border-radius:24px;box-shadow:0 5px 0 var(--tsi),0 24px 60px rgba(10,10,30,.45);padding:0 16px 14px;box-sizing:border-box;position:relative;-webkit-overflow-scrolling:touch;touch-action:pan-y}.ts-card.flat{border:0;box-shadow:0 24px 60px rgba(10,20,40,.4)}' +
    // (the title, the way out, the balance and the tabs stay in view while the shop scrolls)
    '.ts-top{position:sticky;top:0;z-index:2;margin:0 -16px 12px;padding:11px 16px 10px;background:linear-gradient(180deg,var(--ts1),var(--ts2));border-bottom:3px solid var(--tsi)}.flat .ts-top{border-bottom:1px solid rgba(29,43,68,.16)}' +
    '.ts-hd{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;padding-right:48px;min-height:40px}.ts-hd h2{margin:0;font:700 23px/1.1 var(--f-d,var(--f-b,system-ui,sans-serif));flex:1;min-width:130px;color:var(--tsi)}' +
    '.ts-bal{display:flex;align-items:center;gap:6px;background:#fff;border:var(--tsb);border-radius:999px;padding:4px 11px;min-height:36px;box-sizing:border-box;color:var(--tsi);font-weight:800;white-space:nowrap;text-decoration:none}.ts-bal .ts-i{width:18px;height:18px;color:#15803d}.ts-bal i{font:900 17px/20px var(--f-b,system-ui,sans-serif);width:20px;text-align:center;border-radius:50%;background:#15803d;color:#fff;margin-right:-5px}' +
    '.ts-x{position:absolute;top:11px;right:12px;width:40px;height:40px;border-radius:14px;border:var(--tsb);background:#fff;box-shadow:var(--tss);color:var(--tsi);font:900 22px/1 var(--f-b,system-ui,sans-serif);cursor:pointer;padding:0}' +
    '.ts-tag{font-size:11px;text-transform:uppercase;letter-spacing:.06em;background:var(--tsi);color:#fff;border-radius:6px;padding:2px 7px}' +
    '.ts-h3{margin:20px 2px 9px;font:700 18px/1.2 var(--f-d,var(--f-b,system-ui,sans-serif));color:var(--tsi)}.ts-h3:first-child{margin-top:2px}[data-sec]{scroll-margin:120px 0 20px}' +
    '.ts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:11px}' +
    '.ts-hl{animation:tsHl 1.6s ease-out}@keyframes tsHl{0%,40%{box-shadow:0 0 0 4px #ffb400,0 0 22px rgba(255,180,0,.8)}100%{box-shadow:0 0 0 0 rgba(255,180,0,0)}}' +
    '.ts-it{display:flex;gap:11px;align-items:stretch;background:var(--ts3);border:var(--tsb);border-radius:16px;box-shadow:var(--tss);padding:11px}.ts-it>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start}' +
    '.ts-tile{flex:none;width:44px;height:44px;border-radius:13px;border:var(--tsb);box-sizing:border-box;display:grid;place-items:center;background:var(--c);color:#fff}.ts-tile .ts-i{width:27px;height:27px;stroke-width:2.4}' +
    '.ts-it b{display:block;font:700 16.5px/1.15 var(--f-d,var(--f-b,system-ui,sans-serif))}.ts-it small{display:block;color:#4d5670;font-weight:700;font-size:13px;line-height:1.3;margin:3px 0 9px}.ts-it em{font-style:normal;font-weight:800;color:#15703a;font-size:13.5px;display:block;margin:-3px 0 8px}.ts-it em.ts-need{color:#8a3b00}' +
    '.ts-b{border:var(--tsb);border-radius:13px;padding:6px 14px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;background:linear-gradient(180deg,#7bea93,#3fcf70);box-shadow:var(--tss);color:#0b2914;min-height:40px}.ts-b:active{transform:translateY(2px);box-shadow:none}.ts-it .ts-b{margin-top:auto;min-width:88px}.ts-b[disabled]{opacity:.55;cursor:default}.ts-b.sure{background:linear-gradient(180deg,#ffe569,#ffc526);color:#2b1c00}.ts-b.own,.ts-b.own[disabled]{background:none;box-shadow:none;border:2px solid #15803d;color:#15703a;opacity:1}' +
    'a.ts-b{display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}.ts-b.alt{background:#fff;color:var(--tsi)}' +
    '.ts-msg{position:absolute;left:12px;right:12px;top:calc(100% + 9px);margin:0 auto;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;background:var(--tsi);color:#fff;border-radius:13px;padding:8px 15px;font-weight:800;text-align:center;box-shadow:0 8px 22px rgba(10,10,30,.4);pointer-events:none}.ts-msg.bad{background:#a5142a}.ts-msg:empty{display:none}' +
    '.ts-ft{margin:16px 2px 0;color:#4d5670;font-size:12.5px}.ts-ft a{color:#15703a;font-weight:900}' +
    '.ts-gate{padding:22px 6px;text-align:center}.ts-gate p{margin:0 0 14px;font-size:15px}' +
    '.ts-sign{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;margin:0 0 4px;padding:10px 13px;border:var(--tsb);border-radius:16px;background:#e8f4ff}.ts-sign p{margin:0;flex:1 1 240px;font-size:13.5px}' +
    '.ts-toast{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483001;background:#12301f;color:#bfffd9;border:1px solid rgba(60,220,140,.5);border-radius:999px;padding:8px 16px;font:700 14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);pointer-events:none;transition:opacity .4s}' +
    '.ts-small{width:min(420px,100%)}.ts-q{padding:2px}.ts-q p{margin:0 0 12px;font-size:15.5px}.ts-q .ts-it{margin-bottom:14px}.ts-q .ts-it small{margin-bottom:0}.ts-row{display:flex;gap:10px;flex-wrap:wrap}.ts-row .ts-b{flex:1;min-height:46px;font-size:16px}' +
    '.ts-perk{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:9px 13px;border:2px dashed #b57f00;border-radius:16px;background:#fff8dc}.ts-perk b{font-size:14px}.ts-perk small{flex:1 1 220px;color:#5b4a12;font-weight:700;font-size:13px}.ts-seg{display:flex;gap:6px}.ts-seg .ts-b{min-height:36px;padding:4px 14px}.ts-seg .ts-b[aria-pressed="false"]{background:#fff;color:var(--tsi)}' +
    '.ts-nav{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0 0}.ts-nav .ts-b{min-height:36px;padding:4px 14px;font-size:14px;background:#fff;color:var(--tsi)}' +
    '@media (max-width:520px){.ts-card{padding:0 12px 12px}.ts-top{margin:0 -12px 11px;padding:9px 12px}.ts-grid{grid-template-columns:1fr}.ts-hd h2{font-size:20px;min-width:110px}.ts-x{top:9px;right:10px}.ts-nav .ts-b{padding:4px 11px}}' +
    '.ts-it.ts-big{grid-column:1/-1;background:linear-gradient(100deg,#fff1b8,#ffd766)}.ts-big small{color:#55400a}' +
    // a phone on its side: one line, the tabs where the shop's name was
    '@media (max-height:480px){.ts-top{padding:6px 12px}.ts-x{top:6px}.ts-t2{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px}.ts-t2 .ts-nav{order:-1;margin:0;flex:1 0 auto;padding-right:0}.ts-t2 h2{display:none}.ts-t2 .ts-hd{flex:0 1 auto}[data-sec]{scroll-margin:66px 0 12px}}';
  var buying = null;           // the Buy now card whose pack is being paid in right now
  var ov = null, msgT = 0, sure = '', sureT = 0, qb = null;
  var shown = {}, hold = 0;    // what each button on screen sells: 'pass:x2' / 'prod:cash5' -> { price (mangos), cash }; hold: buttons are dead until then
  // What a cash pack pays right now. Income goes up and down all the time, so while the shop is open a pack never shows less
  // than it already has, and only shows more once it is worth 10% more: the figure a player reads is the one they get.
  var seen = {};
  function worth(p) { var v = 0; if (p.cash) try { v = Math.max(0, +G.core.cashFor(p.cash * 60) || 0); } catch (e) {} return seen[p.id] >= v / 1.1 ? seen[p.id] : (seen[p.id] = v); }
  function ensureCss() { if (document.getElementById('ts-css')) return; var s = document.createElement('style'); s.id = 'ts-css'; s.textContent = CSS; document.head.appendChild(s); }
  function toastEl(t) {
    ensureCss();
    var el = document.createElement('div'); el.className = 'ts-toast'; el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; }, 2600); setTimeout(function () { el.remove(); }, 3100);
  }
  var want = '';
  function open(section) {
    if (!G) return;
    want = typeof section === 'string' ? section : '';
    ensureCss();
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'ts-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('data-no-ad-refresh', '');
      ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (e.target === ov) close(); });
      ['keydown', 'keyup', 'wheel', 'touchstart', 'touchmove', 'mousedown', 'contextmenu'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') close(); }, { passive: t !== 'contextmenu' && t !== 'keydown' ? true : false }); });
      ov.addEventListener('click', onClick);
    }
    document.body.appendChild(ov);
    if (window.TycoonLooks) { TycoonLooks.stopTry(); lookPrices(true); }
    render();
    refresh();
    try { document.dispatchEvent(new CustomEvent('tycoon:shop', { detail: { open: true } })); } catch (e) {}
  }
  // open('cash' | 'boost' | 'passes') scrolls that part of the shop into view and makes it glow for a moment.
  function focusWant() {
    if (!want || !ov) return;
    if (want === 'crew') { var c = (PASSES[G.game] || []).filter(function (p) { return /^crew/.test(p.id) && !hasPass(G.game, p.id); })[0]; want = c ? c.id : 'crew1'; }
    var el = ov.querySelector('[data-sec="' + want + '"]'); if (!el) return;
    try { el.scrollIntoView({ block: /^(passes|looks)$/.test(want) ? 'start' : 'center' }); } catch (e) {}
    want = '';
    el.classList.add('ts-hl'); setTimeout(function () { el.classList.remove('ts-hl'); }, 1600);
  }
  function close() { qb = null; shown = {}; seen = {}; hold = 0; if (ov && ov.parentNode) ov.parentNode.removeChild(ov); sure = ''; try { document.dispatchEvent(new CustomEvent('tycoon:shop', { detail: { open: false } })); } catch (e) {} }
  api.open = function (section) { if (G && shopOpen()) { qb = null; open(section); } }; api.close = close; api.isOpen = function () { return !!(ov && ov.parentNode); };
  // While the panel is open it has the keyboard, wherever focus is (a purchase redraws it, dropping focus to the page):
  // Esc closes it and the game never sees a key, so WASD and the game's own Esc menu don't fire under it.
  window.addEventListener('keydown', function (e) {
    if (!api.isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    e.stopImmediatePropagation();
  }, true);

  function sureStr(p) { return SV.signedIn === false ? L('Sign in to buy') : L('Confirm: {p}', { p: p }); }      // what a price says once it is tapped
  function render() {
    if (!ov || !ov.parentNode || !G) return;
    var game = G.game, h = '', was = shown, moved = false;
    shown = {};
    var goods = SV.ready && !qb && !SV.closed && !(SV.error && SV.signedIn !== false && !SV.balance && !SV.owned.length);
    h += '<div class="ts-card' + (game === 'gearhead' ? ' flat' : '') + (qb ? ' ts-small' : '') + '" style="' + (LOOK[game] || LOOK.heartwood).map(function (c, i) { return '--ts' + (i + 1) + ':' + c; }).join(';') + '"><div class="ts-top' + (goods ? ' ts-t2' : '') + '"><div class="ts-hd"><h2>' + esc(qb ? L('Buy now') : L('{g} Shop', { g: GAMES[game] })) + '</h2>';
    // the balance is the way to more emeralds, too (emeralds(), above)
    if (SV.signedIn && !SV.closed) h += SV.captain || qb ? '<span class="ts-bal">' + svg('gem') + esc(balStr(SV.balance)) + '</span>'
      : '<a class="ts-bal" data-em href="/e63334287a3deaa3/shop/" target="_blank" rel="noopener" title="' + esc(L('Get emeralds')) + '">' + svg('gem') + esc(balStr(SV.balance)) + '<i>+</i></a>';
    if (SV.test) h += '<span class="ts-tag">' + esc(L('Test mode')) + '</span>';
    h += '<button type="button" class="ts-x" data-a="close" aria-label="' + esc(L('Close')) + '">&times;</button></div>';
    var looks = goods && looksOn() && window.TycoonLooks ? TycoonLooks.html(busy) : '';
    if (goods) h += '<div class="ts-nav">' + [['passes', 'Passes'], looks && ['looks', 'Looks'], ['cash', 'Cash'], ['boost', 'Boosts']].map(function (x) { return x ? '<button type="button" class="ts-b" data-a="go" data-s="' + x[0] + '">' + esc(L(x[1])) + '</button>' : ''; }).join('') + '</div>';
    h += '<div class="ts-msg" id="ts-msg" role="status"></div></div>';
    // A captain's switch for the free passes, whatever the wallet says (it is this browser's choice only).
    if (captain() && !qb) {
      var pOn = capPerksOn(game);
      h += '<div class="ts-perk"><b>' + esc(L('Owner passes')) + '</b><small>' + esc(pOn ? L('On: as a captain you own every pass here for free.') : L('Off: you play with only what your account bought, like everyone else.')) + '</small>' +
        '<div class="ts-seg"><button type="button" class="ts-b" data-a="perks" data-v="1" aria-pressed="' + pOn + '">' + esc(L('On')) + '</button><button type="button" class="ts-b" data-a="perks" data-v="0" aria-pressed="' + !pOn + '">' + esc(L('Off')) + '</button></div></div>';
    }
    if (!SV.ready) h += '<div class="ts-gate"><p>' + esc(L('Opening your wallet…')) + '</p></div>';
    else if (SV.closed) h += '<div class="ts-gate"><p>' + esc(L('The shop isn’t open yet.')) + '</p></div>';
    else if (!goods && !qb) h += '<div class="ts-gate"><p>' + esc(L(SV.error)) + '</p><button type="button" class="ts-b alt" data-a="retry">' + esc(L('Try again')) + '</button></div>';
    else if (qb) h += quickHtml();
    else {
      // Signed out: everything is here to look at, at its price; a price asks for a sign-in when it is tapped.
      if (SV.signedIn === false) h += '<div class="ts-sign"><p>' + esc(L('Passes and boosts belong to your Google account, so they work on every device you sign in on.')) + '</p><button type="button" class="ts-b" data-a="signin">' + esc(L('Sign in with Google')) + '</button></div>';
      var passHtml = function (p) {
        var own = hasPass(game, p.id), k = 'pass:' + p.id, first = own ? null : needs(p);
        if (first) delete shown[k]; else shown[k] = { price: mangosOf(p), cash: 0 };
        return '<div class="ts-it' + (p.id === 'mega' ? ' ts-big' : '') + '" data-sec="' + p.id + '">' + tile(p.ico) + '<div><b>' + esc(L(p.name)) + '</b><small>' + esc(textOf(p, own)) + '</small>' +
          (own ? '<button type="button" class="ts-b own" disabled>' + esc(L('Owned')) + '</button>'
            : first ? '<em class="ts-need">' + esc(L('Get {n} first', { n: L(first.name) })) + '</em><button type="button" class="ts-b" disabled>' + esc(priceChip(p)) + '</button>'
            : '<button type="button" class="ts-b' + (sure === k ? ' sure' : '') + '" data-a="buy" data-k="' + k + '"' + (busy ? ' disabled' : '') + '>' + esc(sure === k ? sureStr(priceWords(p)) : priceChip(p)) + '</button>') + '</div></div>';
      };
      var mine = (PASSES[game] || []).filter(function (p) { return !/^crew/.test(p.id); }), crew = (PASSES[game] || []).filter(function (p) { return /^crew/.test(p.id); });
      h += '<div class="ts-h3" data-sec="passes">' + esc(L('Game passes: buy once, keep for good')) + '</div><div class="ts-grid">' + mine.map(passHtml).join('') + '</div>';
      if (crew.length) h += '<div class="ts-h3">' + esc(L(crewHead[game])) + '</div><div class="ts-grid">' + crew.map(passHtml).join('') + '</div>';
      h += looks;
      h += '<div class="ts-h3">' + esc(L('Cash and boosts: buy any time')) + '</div><div class="ts-grid">';
      var secs = {};
      PRODUCTS.forEach(function (p) {
        var k = 'prod:' + p.id, now = '', sec = p.cash ? 'cash' : 'boost', tag = secs[sec] ? '' : ' data-sec="' + sec + '"';
        secs[sec] = 1;
        shown[k] = { price: mangosOf(p), cash: sure === k && was[k] ? was[k].cash : worth(p) };   // a price tapped once keeps its amount
        if (p.cash) now = L('Worth {m} right now', { m: money(shown[k].cash) });
        h += '<div class="ts-it"' + tag + '>' + tile(p.ico) + '<div><b>' + esc(L(p.name)) + '</b><small>' + esc(textOf(p)) + '</small>' + (now ? '<em data-w="' + k + '">' + esc(now) + '</em>' : '') +
          '<button type="button" class="ts-b' + (sure === k ? ' sure' : '') + '" data-a="buy" data-k="' + k + '"' + (busy ? ' disabled' : '') + '>' + esc(sure === k ? sureStr(priceWords(p)) : priceChip(p)) + '</button></div></div>';
      });
      h += '</div>';
      h += '<div class="ts-ft">' + esc(L('Prices are in emeralds (7 for $0.99) and mangos (17 make an emerald). Tap a price, then tap again to confirm.')) + ' <a data-em href="/e63334287a3deaa3/shop/" target="_blank" rel="noopener">' + esc(L('Get emeralds')) + '</a></div>';
    }
    h += '</div>';
    var top = ov.firstChild && !qb ? ov.firstChild.scrollTop : 0;
    ov.innerHTML = h;
    if (top) ov.firstChild.scrollTop = top;                       // a redraw leaves the panel where it was scrolled to
    if (SV.ready) focusWant();
    // a price that changed while the panel was open: say so, and let no tap already on its way buy at the new one
    for (var sk in shown) if (was[sk] && was[sk].price !== shown[sk].price) moved = true;
    if (moved) { sure = ''; hold = Date.now() + 900; msg(L('A price just changed. Check it before you tap.'), true); }
  }
  // The "Worth ... right now" amounts follow the player's income while the shop is open.
  setInterval(function () {
    if (!api.isOpen() || qb || busy || !G) return;
    var els = ov.querySelectorAll('[data-w]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-w'), p = prodOf(k.split(':')[1]); if (!p || !shown[k] || sure === k) continue;
      shown[k].cash = worth(p); els[i].textContent = L('Worth {m} right now', { m: money(shown[k].cash) });
    }
  }, 1000);
  function msg(t, bad) { var m = ov && ov.querySelector('#ts-msg'); if (!m) return; m.textContent = t || ''; m.className = 'ts-msg' + (bad ? ' bad' : ''); clearTimeout(msgT); if (t) msgT = setTimeout(function () { if (m) m.textContent = ''; }, 6000); }
  function onClick(e) {
    var em = e.target.closest && e.target.closest('a[data-em]');
    if (em) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && emeralds()) e.preventDefault(); return; }
    var b = e.target.closest && e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'close') return close();
    if (a === 'perks') { var C = window.BackRoomCaptains; if (C && C.setPerks && captain()) C.setPerks(G.game, b.getAttribute('data-v') === '1'); return; }
    if (a === 'retry') { SV.ready = false; render(); return refresh(); }
    if (a === 'go') { want = b.getAttribute('data-s'); focusWant(); return; }
    if (a === 'look') { if (window.TycoonLooks) TycoonLooks.click(b); return; }
    if (a === 'full') { qb = null; want = 'cash'; render(); return; }
    if ((a === 'qbuy' || a === 'buy') && Date.now() < hold) return;
    if (a === 'qbuy') {
      if (!qb || !qb.offer) return;
      if (missing(qb) > qb.offer.cash * 1.25) {          // the cash moved so far that this pack is too small: offer the right one, sell nothing
        quote(qb, missing(qb)); hold = Date.now() + 900; render(); msg(L('Your cash changed. Check the pack before you tap.'), true); return;
      }
      buy('prod:' + qb.offer.id, qb); return;
    }
    if (a === 'signin') return signIn('');
    if (a === 'buy') {
      var k = b.getAttribute('data-k');
      if (sure !== k) { sure = k; clearTimeout(sureT); sureT = setTimeout(function () { sure = ''; render(); }, 4000); render(); return; }
      sure = ''; if (SV.signedIn === false) return signIn(k.indexOf('pass:') ? (prodOf(k.slice(5)) || {}).cash ? 'cash' : 'boost' : k.slice(5));
      buy(k);
    }
  }
  // back: the part of the shop to come back to. Signing in never buys by itself: the player taps the price again.
  function signIn(back) {
    store().then(function (St) { if (!St || !St.signIn) throw new Error('no'); return St.signIn(); }).then(function () {
      SV.ready = false; if (!api.isOpen()) return open(back);        // from the Trying on bar, with the shop put away
      want = back || ''; render(); return refresh();
    }, function () { var t = L('Couldn’t sign in. Try again.'); if (!api.isOpen()) return say(t); render(); msg(t, true); });
  }
  function buy(k, q) {
    if (busy || !G) return;
    var parts = k.split(':'), what = parts[1], isPass = parts[0] === 'pass', item = isPass ? passOf(G.game, what) : prodOf(what);
    var tag = shown[k];                                  // what the button that was tapped says
    if (!item || !tag || isPass && needs(item)) return;
    if (tag.price !== mangosOf(item)) { render(); return; }   // the price moved under it: draw the new one, charge nothing
    if (tag.cash > 0) setDue(what, tag.cash);
    busy = true; render(); msg(L('Buying…'));
    // expect: the price shown; if an owner has raised it since, nothing is charged and the new prices come back (409 price).
    call('wallet/tycoon', { game: G.game, what: what, req: rid(), expect: tag.price }).then(function (d) {
      busy = false;
      buying = q || null;
      if (d.state) adopt(d.state);                       // passes switch on and the grant is applied and claimed in adopt()
      buying = null;
      if (isPass) say(L('{n} is yours', { n: L(item.name) }));
      if (q) { close(); try { q.fn && q.fn(); } catch (e) {} return; }   // instant buy: the cash is in, so the game finishes the purchase
      msg(L('Done. Thanks for supporting the site!'));
    }, function (e) {
      busy = false;
      if (e.reason && e.reason !== 'server' && tag.cash > 0) setDue(what, 0);   // refused, so nothing is on its way (a lost connection may still have bought it)
      if (e.reason === 'price' && e.data && Object.prototype.hasOwnProperty.call(e.data, 'prices')) reprice(e.data.prices);
      if (e.reason === 'funds' && e.data && e.data.need > 0) SV.balance = Math.max(0, tag.price - e.data.need);   // so Buy now offers emeralds instead
      render();
      if (e.reason === 'funds') msg(L(q ? 'You need {n} more.' : 'You need {n} more. Tap + for emeralds.', { n: balStr((e.data && e.data.need) || 0) }), true);
      else if (e.reason === 'signin') { SV.signedIn = false; render(); }
      else msg(L(e.message), true);
    });
  }

  // ---------------------------------------------------------------- instant buy
  // The smallest cash product that covers a shortfall right now (its cash follows the player's income), or null.
  // None in a new player's first minutes (core.settled).
  function settled() { try { return !G.core.settled || !!G.core.settled(); } catch (e) { return true; } }
  function quickOffer(short) {
    if (!G || !(short > 0)) return null;
    var best = null;
    PRODUCTS.forEach(function (p) {
      if (!p.cash || best) return;
      var v = 0; try { v = +G.core.cashFor(p.cash * 60) || 0; } catch (e) {}
      if (v >= short) best = { id: p.id, name: L(p.name), cash: v, price: priceChip(p) };
    });
    return best;
  }
  // The cash still missing for what the card is for. NaN and Infinity (a pad that is gone) count as nothing missing.
  function cashNow() { try { var c = G.core.S.cash; return typeof c === 'number' && isFinite(c) ? c : null; } catch (e) { return null; } }
  function missing(q) {
    var v = q.short, c = cashNow();
    try { v = q.live ? +q.live() : c != null && q.cash != null ? q.short + q.cash - c : q.short; } catch (e) {}
    return isFinite(v) && v > 0 ? v : 0;
  }
  function quote(q, short) { q.short = short; q.cash = cashNow(); q.offer = null; }
  function quickHtml() {
    var o = qb.offer || (qb.offer = quickOffer(qb.short)), p = o && prodOf(o.id);   // one offer for as long as the card is open
    if (!o) return '<div class="ts-q"><p>' + esc(L('That costs more than our biggest cash pack right now.')) + '</p><div class="ts-row"><button type="button" class="ts-b alt" data-a="full">' + esc(L('See the shop')) + '</button></div></div>';
    shown['prod:' + o.id] = { price: mangosOf(p), cash: o.cash };
    // Not enough emeralds: the button goes to where they are sold (emeralds(), above).
    var out = SV.signedIn === false, broke = !out && !SV.captain && SV.balance < mangosOf(p), buyB = out ? '<button type="button" class="ts-b" data-a="signin">' + esc(L('Sign in to buy')) + '</button>' : broke
      ? '<a class="ts-b" data-em href="/e63334287a3deaa3/shop/" target="_blank" rel="noopener">' + esc(L('Get emeralds')) + '</a>'
      : '<button type="button" class="ts-b" data-a="qbuy"' + (busy ? ' disabled' : '') + '>' + esc(L('Buy for {p}', { p: priceWords(p) })) + '</button>';
    return '<div class="ts-q"><p><b>' + esc(qb.label) + '</b><br>' + esc(L('You need {n} more.', { n: money(qb.short) })) + '</p>' +
      '<div class="ts-it">' + tile(p.ico) + '<div><b>' + esc(L(p.name)) + ': +' + esc(money(o.cash)) + '</b><small>' + esc(L('Pays for it right away. Any cash left over is yours.')) + '</small></div></div>' +
      (out ? '<p>' + esc(L('It costs {p}.', { p: priceWords(p) })) + '</p>' : broke ? '<p>' + esc(L('It costs {p} and you have {b}.', { p: priceWords(p), b: balStr(SV.balance) })) + '</p>' : '') +
      '<div class="ts-row">' + buyB + '<button type="button" class="ts-b alt" data-a="full">' + esc(L('More options')) + '</button></div></div>';
  }
  api.quickOffer = function (short) { return api.available() && settled() ? quickOffer(short) : null; };
  api.quickBuy = function (short, label, done) {
    var live = typeof short === 'function' ? short : null;
    if (live) short = +live();
    if (!api.available() || !settled() || !(short > 0) || !isFinite(short)) return false;
    shown = {}; qb = { live: live, label: String(label || ''), fn: done }; quote(qb, short); open('');
    return true;
  };
  api.price = function (id) { var it = (G && passOf(G.game, id)) || prodOf(id); return it ? priceChip(it) : ''; };
  // How many Extra Hands passes the perks hold (0-3): the extra helpers a game allows past its normal max.
  api.crew = function (perks) { return perks ? (perks.crew1 ? 1 : 0) + (perks.crew2 ? 1 : 0) + (perks.crew3 ? 1 : 0) : 0; };

  // ---------------------------------------------------------------- buttons and start
  var lastOn = null;
  function showButtons() {
    var on = !!G && !!shopOpen();
    var els = document.querySelectorAll('[data-tycoon-shop]');
    for (var i = 0; i < els.length; i++) els[i].hidden = !on;
    if (on) startLooks();
    // Games show their own extra shop buttons (a "+" by the cash, a 2x boost button) only while this is true.
    if (on !== lastOn) { lastOn = on; try { document.dispatchEvent(new CustomEvent('tycoon:shopstate', { detail: { available: on } })); } catch (e) {} }
  }
  api.available = function () { return !!G && !!shopOpen(); };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-tycoon-shop]');
    if (b && G && shopOpen()) { e.preventDefault(); qb = null; open(b.getAttribute('data-tycoon-shop') || ''); }
  });
  api.attach = function (opts) {
    if (!opts || !GAMES[opts.game] || !opts.core) return;
    G = { game: opts.game, core: opts.core, toast: opts.toast || null, looks: opts.looks || '' };
    var c = lsGet(); SV.owned = Array.isArray(c.owned) ? c.owned : []; applyPerks();
    showButtons();
    // Only ask the server when the shop could be open: the payments switch is on, or this may be a captain.
    // A captain's passes count at once (allPasses), before the server answers; once captains.js says this isn't a captain
    // (signed out, another account) the cache forgets the last captain's answer, so the passes go.
    function go() {
      if (capKnown() && !captain()) { var c = lsGet(); if (c.cap) { c.cap = 0; lsSet(c); } }
      applyPerks(); render();
      if (payOpen() || captain()) refresh(); else showButtons();
    }
    try { if (window.BackRoomCaptains && BackRoomCaptains.onChange) BackRoomCaptains.onChange(function () { go(); }); } catch (e) {}
    try { if (window.BackRoomCaptains && BackRoomCaptains.onPerks) BackRoomCaptains.onPerks(function (g) { if (G && g === G.game) { applyPerks(); render(); } }); } catch (e) {}
    if (document.readyState === 'complete') setTimeout(go, 400); else addEventListener('load', function () { setTimeout(go, 400); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && SV.signedIn) refresh(); });
    // Coming back from another tab, where emeralds may have been bought.
    addEventListener('focus', function () { if (SV.signedIn && api.isOpen()) refresh(); });
  };
  api.state = function () { return SV; };
  if (navigator.webdriver) api._test = { adopt: adopt, deliver: deliver, perksFrom: perksFrom, sv: SV, setG: function (g) { G = g; } };

  // ---------------------------------------------------------------- Spanish
  if (window.BackRoomLang) BackRoomLang.add({
    '{g} Shop': 'Tienda de {g}', 'Close': 'Cerrar', 'Test mode': 'Modo de prueba', 'Captain: free': 'Capitán: gratis',
    'Owner passes': 'Pases de dueño', 'On': 'Sí', 'Off': 'No',
    'On: as a captain you own every pass here for free.': 'Sí: como capitán tienes gratis todos los pases de este juego.',
    'Off: you play with only what your account bought, like everyone else.': 'No: juegas solo con lo que compró tu cuenta, como todos los demás.',
    '{n} emerald': '{n} esmeralda', '{n} emeralds': '{n} esmeraldas', 'It costs {p} and you have {b}.': 'Cuesta {p} y tienes {b}.',
    'Opening your wallet…': 'Abriendo tu billetera…', 'Sign in with Google': 'Iniciar sesión con Google', 'Try again': 'Reintentar',
    'Passes and boosts belong to your Google account, so they work on every device you sign in on.': 'Los pases y potenciadores son de tu cuenta de Google, así que funcionan en cualquier dispositivo donde inicies sesión.',
    'The shop isn’t open yet.': 'La tienda todavía no está abierta.', 'Sign in with Google to use the shop.': 'Inicia sesión con Google para usar la tienda.',
    'Game passes: buy once, keep for good': 'Pases: se compran una vez y son para siempre', 'Cash and boosts: buy any time': 'Dinero y potenciadores: cómpralos cuando quieras',
    'Owned': 'Tuyo', 'Confirm: {p}': 'Confirmar: {p}', 'Worth {m} right now': 'Vale {m} ahora mismo', 'Buying…': 'Comprando…',
    'Done. Thanks for supporting the site!': 'Listo. ¡Gracias por apoyar el sitio!', '{n} is yours': '{n} ya es tuyo', '{n} is on': '{n} está activo', '{n}: +{m}': '{n}: +{m}',
    'You need {n} more. Tap + for emeralds.': 'Te faltan {n}. Toca + para conseguir esmeraldas.', 'Sign in to buy': 'Inicia sesión para comprar', 'It costs {p}.': 'Cuesta {p}.', 'Get emeralds': 'Conseguir esmeraldas',
    'Couldn’t sign in. Try again.': 'No se pudo iniciar sesión. Inténtalo de nuevo.', 'Something went wrong. Try again in a minute.': 'Algo salió mal. Inténtalo en un minuto.',
    'Prices are in emeralds (7 for $0.99). Tap a price, then tap again to confirm.': 'Los precios están en esmeraldas (7 por US$0,99). Toca un precio y vuelve a tocarlo para confirmar.',
    '2x Profits': 'Ganancias x2', 'Auto-Collect': 'Recogida automática', 'Auto-Run': 'Marcha automática', 'Faster Crews': 'Equipos más rápidos', 'Turbo Crew': 'Equipo turbo',
    'Bigger Yards': 'Patios más grandes', 'Deep Bins': 'Tolvas profundas', 'Idle Pro': 'Inactivo pro', 'Golden Axe': 'Hacha dorada', 'Express Lift': 'Ascensor exprés',
    'VIP': 'VIP', 'Cash Crate': 'Caja de dinero', 'Cash Truck': 'Camión de dinero', 'Cash Vault': 'Bóveda de dinero',
    '2x Boost: 30 minutes': 'Potenciador x2: 30 minutos', '2x Boost: 2 hours': 'Potenciador x2: 2 horas',
    'Every sale pays double, for good.': 'Cada venta paga el doble, para siempre.', 'Every ore sale pays double, for good.': 'Cada venta de mineral paga el doble, para siempre.',
    'Every job and every sale pays double, for good.': 'Cada trabajo y cada venta pagan el doble, para siempre.',
    'Money banks itself, finished planks fly to you from a few steps away, and every customer tips 60%.': 'El dinero se guarda solo, los tablones terminados vuelan hacia ti desde unos pasos y cada cliente deja un 60% de propina.',
    'Every shaft, the lift and the minecart run themselves, no managers needed. Nobody slacks off or stops for coffee, and every sale pays 60% more.': 'Cada pozo, el ascensor y la vagoneta funcionan solos, sin gerentes. Nadie holgazanea ni para a tomar café, y cada venta paga un 60% más.',
    'Pay goes straight into your cash, with no register to empty, and every job, sale and building pays 40% more.': 'La paga va directo a tu dinero, sin caja que vaciar, y cada trabajo, venta y edificio paga un 40% más.',
    'Every helper and machine works 50% faster, and trees grow back 50% faster.': 'Cada ayudante y máquina trabaja un 50% más rápido, y los árboles vuelven a crecer un 50% más rápido.',
    'Miners, the lift and the minecart move 50% faster.': 'Los mineros, el ascensor y la vagoneta van un 50% más rápido.', 'Your whole crew and the parts works run 50% faster, nobody slacks off as often, and every job, sale and building pays 40% more.': 'Todo tu equipo y la fábrica de piezas van un 50% más rápido, nadie flojea tan seguido y cada trabajo, venta y edificio paga un 40% más.',
    'You, your helpers and every pile hold twice as much, and everything sells for 20% more.': 'Tú, tus ayudantes y cada pila guardan el doble, y todo se vende un 20% más caro.', 'Every shaft’s crate, the ore pile and the minecart hold twice as much, and every sale pays 20% more.': 'El cajón de cada pozo, el montón de mineral y la vagoneta llevan el doble, y cada venta paga un 20% más.',
    'Away earnings at 100% instead of 50%, for up to 10 hours instead of 3, and every sale pays 25% more.': 'Ganancias mientras no estás al 100% en vez del 50%, hasta 10 horas en vez de 3, y cada venta paga un 25% más.', 'Every sale pays {p}% more too.': 'Además, cada venta paga un {p}% más.',
    'Away earnings at 100% instead of 50%, for up to 6 hours instead of 3.': 'Ganancias mientras no estás al 100% en vez del 50%, hasta 6 horas en vez de 3.',
    'You and your lumberjacks chop twice as hard, and every 4th tree falls golden: its logs sell for double.': 'Tú y tus leñadores talan el doble de fuerte, y uno de cada 4 árboles cae dorado: sus troncos se venden al doble.',
    'The lift carries twice as much, in a gold-trimmed cage, and every sale pays 20% more.': 'El ascensor lleva el doble, en una jaula con detalles dorados, y cada venta paga un 20% más.',
    'One customer in five is a VIP who pays 2.5 times as much, you get a gold VIP tag, and every job, sale and building pays 40% more.': 'Uno de cada cinco clientes es VIP y paga 2.5 veces lo normal, recibes una placa VIP dorada y cada trabajo, venta y edificio paga un 40% más.',
    '15 minutes of your income, now.': '15 minutos de tus ingresos, ya.', 'An hour of your income, now.': 'Una hora de tus ingresos, ya.',
    'Four hours of your income, now. The best value.': 'Cuatro horas de tus ingresos, ya. El mejor precio.',
    'Every sale pays double for {t}.': 'Cada venta paga el doble por {t}.', 'Every job and every sale pays double for {t}.': 'Cada trabajo y cada venta pagan el doble por {t}.',
    '10 minutes': '10 minutos', '30 minutes': '30 minutos', '2 hours': '2 horas', 'Stacks with 2x Profits.': 'Se suma a Ganancias x2.',
    'Away earnings at 100% instead of {p}%, for up to {h} hours instead of {g}.': 'Ganancias mientras no estás al 100% en vez del {p}%, hasta {h} horas en vez de {g}.',
    'Away earnings at the full 100%, for up to {h} hours instead of {g}.': 'Ganancias mientras no estás al 100% completo, hasta {h} horas en vez de {g}.',
    'Away earnings at the full 100%, for up to {h} hours.': 'Ganancias mientras no estás al 100% completo, hasta {h} horas.',
    'Shop': 'Tienda', '{n} mango': '{n} mango', '{n} mangos': '{n} mangos',
    'Prices are in emeralds (7 for $0.99) and mangos (17 make an emerald). Tap a price, then tap again to confirm.': 'Los precios están en esmeraldas (7 por US$0,99) y mangos (17 hacen una esmeralda). Toca un precio y vuelve a tocarlo para confirmar.',
    'More miners, right away': 'Más mineros, al instante', 'Extra Hands I': 'Manos extra I', 'Extra Hands II': 'Manos extra II', 'Extra Hands III': 'Manos extra III',
    'Mega Profits': 'Megaganancias', 'Get {n} first': 'Primero consigue {n}',
    'One more lumberjack in every area, and one more carrier, forklift driver and foreman, as soon as you have your first. Everything sells for 20% more too.': 'Un leñador más en cada zona, y un cargador, un montacarguista y un capataz más en cuanto tengas el primero. Todo se vende además un 20% más caro.',
    'More helpers, right away': 'Más ayudantes, al instante', 'Passes': 'Pases', 'Looks': 'Estilos', 'Cash': 'Dinero', 'Boosts': 'Potenciadores',
    'One more miner in every shaft you have and every one you open, +25% output each. Every sale pays 15% more too.': 'Un minero más en cada pozo que tengas y en cada uno que abras, +25% de producción cada uno. Además, cada venta paga un 15% más.',
    'One more helper of every kind you have unlocked, right away. Every job, sale and building pays 35% more too.': 'Un ayudante más de cada tipo que tengas desbloqueado, al instante. Además, cada trabajo, venta y edificio paga un 35% más.',
    'It keeps counting down while you are away.': 'Sigue corriendo mientras no estás.', 'A price just changed. Check it before you tap.': 'Un precio acaba de cambiar. Míralo antes de tocar.', 'Your cash changed. Check the pack before you tap.': 'Tu dinero cambió. Mira el paquete antes de tocar.',
    'Another 2x on every sale. With 2x Profits, that is 4x.': 'Otro x2 en cada venta. Con Ganancias x2, es x4.',
    'Cash Bag': 'Bolsa de dinero', '5 minutes of your income, now.': '5 minutos de tus ingresos, ya.',
    '2x Boost: 10 minutes': 'Potenciador x2: 10 minutos',
    'Buy now': 'Comprar ya', 'You need {n} more.': 'Te faltan {n}.', 'That costs more than our biggest cash pack right now.': 'Eso cuesta más que nuestro paquete de dinero más grande por ahora.',
    'See the shop': 'Ver la tienda', 'Pays for it right away. Any cash left over is yours.': 'Lo paga al instante. El dinero que sobre es tuyo.',
    'Buy for {p}': 'Comprar por {p}', 'More options': 'Más opciones',
    // what the server answers when it sells nothing (functions/_wallet.js)
    'The price just changed. Check the new price and try again.': 'El precio acaba de cambiar. Mira el nuevo precio e inténtalo de nuevo.',
    'Your wallet is below zero after a refund or chargeback. Buy emeralds to top it up first.': 'Tu saldo está por debajo de cero después de un reembolso o una disputa. Primero compra esmeraldas para reponerlo.',
    'You already own this.': 'Ya lo tienes.', 'Open the game to collect what you already bought first.': 'Primero abre el juego para recoger lo que ya compraste.', 'That was already done.': 'Eso ya se hizo.',
    'Couldn’t check your sign-in. Try again in a minute.': 'No pudimos comprobar tu sesión. Inténtalo en un minuto.', 'Buying needs a Google sign-in.': 'Para comprar hay que iniciar sesión con Google.',
    'That’s a lot of clicks. Wait a minute and try again.': 'Son muchos clics seguidos. Espera un minuto e inténtalo de nuevo.', 'The shop is busy. Try again in a moment.': 'La tienda está ocupada. Inténtalo en un momento.',
    'Bad request.': 'Algo salió mal con el pedido.', 'Unknown item.': 'Eso ya no está en la tienda.', 'Unknown game.': 'Algo salió mal con el pedido.'
  });
})();
