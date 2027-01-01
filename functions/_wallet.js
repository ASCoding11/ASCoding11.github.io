/*
 * The emerald wallet's server side: the balance, what each player owns and every change to them live here, in
 * Firestore, written only by these functions with the service account (functions/_lib.js has the secrets). The page
 * (e63334287a3deaa3/wallet.js and cosmetics.js, when the server wallet is in use) only asks for them.
 *
 *   wallets/{uid}   balance (whole mangos), owned { item id: time got, ms }, recent [last 40 ledger lines, newest last:
 *                   { t, d (change in mangos), b (balance after), w (why), r (ref) }], notices [gifts not yet seen:
 *                   { id, t, from, what, note, got, refund }], reqs { request id: time } (the last 30, so a request
 *                   sent twice is done once), rolls [the last 30 drops this player opened for themselves: { i: id, t,
 *                   p: drop id, n: item id, d: 1 for a duplicate, f: mangos that duplicate paid back, x: 1 when it can't
 *                   be rerolled (any more) }], rr (the month of the last reroll, 202612; 0: never), created, updated
 *   ledger/{id}     one row per change, never edited: uid, t, d, b, w, r, kind (emeralds | buy | chest | reroll | gift-out |
 *                   gift-in | refund | reversal (mangos taken back for a Stripe refund or chargeback, or returned when
 *                   the chargeback is won))
 *   wallets/{uid}.lim  { m: [minute, changes], gd: [day, gifts sent], gr: [day, gifts received] }: the rate limits
 *   orders/{session id}  the shop's existing record of a paid Checkout; for emeralds it also says kind 'emeralds',
 *                   mangos credited, and status 'mismatch' when the amount paid didn't match the pack (nothing credited),
 *                   'unclaimed' (paid, but not through our own checkout, e.g. a Payment Link, or in the other Stripe
 *                   mode: nothing credited, the owners decide by hand), 'refunded' / 'partly-refunded' / 'disputed'
 *                   (refunded = cents refunded, dispute = Stripe's dispute status, clawed = mangos taken back); an item's
 *                   (kind 'item') says 'credited', 'duplicate' or the same refund words, and taken while it is taken away
 *   entitlements/{uid}  items { sku: time bought } and paid { sku: { session id: time } }, see setItem; open { sku: the last
 *                       payment page }, see buying
 *
 * Every change is one Firestore transaction (read the wallet, check, debit, grant, write the ledger), retried when
 * Firestore says another request changed the same wallet first, so double clicks and concurrent requests can't
 * overspend or pay twice. Emeralds come only from the Stripe webhook (creditEmeralds), once per Checkout session.
 *
 * Every look is won by chance: what is sold is a drop (a chest), which gives one random item from its pool at the RARITY odds
 * (cosmetics.js, Drops). No item can be bought or gifted on its own ('item:<id>' is refused: 409 chance). Once a calendar
 * month (UTC), never saved up, a player may reroll one drop they bought in the last 30 days (walletReroll).
 *
 * The numbers (prices, drops, their odds, emerald packs) are in _catalog.js, generated from the browser files by
 * e63334287a3deaa3/shop/tools/server-data.js; the captains are in _captains.js, generated from miles.js the same way.
 * Prices an owner has changed on the admin page's Pricing tab (live prices, functions/_prices.js) are charged instead of
 * the catalogue's, and sent with every wallet state (prices) so the pages show them. A buy or gift may say the price the
 * page showed (expect, whole mangos): if the price has gone up since, nothing is charged (409 price, with the new prices).
 * While Cloudflare holds a Stripe TEST key, only captains can start a Checkout or be credited (mayPay): test cards are
 * free, and what they buy would still be there once the live key is set.
 * Captains are never charged, own everything and are never paid refunds or rewards. While wallet.js's
 * PAYMENTS.enabled is false (CATALOG.PUBLIC), only captains may use any of this: the live captains' preview.
 */
import { DOCS, FS, SKU_RE, googleToken, googleUser, json, cors, readBody, underLimit, stripe } from './_lib.js';
import { CATALOG } from './_catalog.js';
import { OWNERS } from './_captains.js';
import { NAMEFILTER } from './_namefilter.js';
import { livePrices, currentPrices, DROPS, RARITIES, dropCost, dropRefund, tycoonCost } from './_prices.js';

export { CATALOG };
export const MPE = CATALOG.MANGOS_PER_EMERALD;
const RECENT_MAX = 40, NOTICE_MAX = 20, REQ_MAX = 30, ROLL_MAX = 30, MAX_BAL = 1e12;
// A drop can be rerolled for this many days after it was opened.
export const REROLL_DAYS = 30;
// Rate limits, kept in the wallet document and checked inside the same transaction (no extra reads or writes):
// changes a minute per player (buy, chest, reroll, gift, seen), gifts sent a day (captains have their own cap), gifts one
// player can receive a day, and plain calls a minute per player per Cloudflare instance (reads included).
export const LIMITS = { perMinute: 20, giftsPerDay: 30, captainGiftsPerDay: 200, receivedPerDay: 40, callsPerMinute: 120 };
const MINUTE = 60000, DAY = 86400000, BODY_MAX = 4096;
export const UID_RE = /^[A-Za-z0-9_-]{6,128}$/;
const REQ_RE = /^[a-z0-9]{8,40}$/;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export class WErr extends Error { constructor(status, reason, message, extra) { super(message); this.status = status; this.reason = reason; this.extra = extra; } }

export function isCaptain(uid) { return OWNERS.indexOf(uid) >= 0; }
// While PAYMENTS.enabled is false (the generated CATALOG.PUBLIC), only captains get in: the preview.
export function allowed(uid) { return !!CATALOG.PUBLIC || isCaptain(uid); }
// True while Cloudflare holds a Stripe test key (sandbox: no real money). The key itself never leaves the server.
export function testMode(env) { return /^(sk|rk)_test_/.test(String((env && env.STRIPE_SECRET_KEY) || '')); }
// Who may pay (start a Checkout) and be credited for it: with a test key only captains, whatever PAYMENTS.enabled says.
// Anyone can type Stripe's test card, and emeralds or items got with it would be kept when the live key goes in.
export function mayPay(env, uid) { return isCaptain(uid) || !testMode(env); }

// ---------- Firestore values ----------
export function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(enc) } : {} };
  return { mapValue: { fields: encFields(v) } };
}
export function encFields(o) { const f = {}; for (const k of Object.keys(o)) if (o[k] !== undefined) f[k] = enc(o[k]); return f; }
export function dec(v) {
  if (!v || typeof v !== 'object') return null;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return !!v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(dec);
  if ('mapValue' in v) return decFields((v.mapValue && v.mapValue.fields) || {});
  return null;
}
export function decFields(f) { const o = {}; for (const k of Object.keys(f || {})) o[k] = dec(f[k]); return o; }

// ---------- The catalogue ----------
// ITEMS[id] = [rarity, kind, name, give ('' or 'free' / 'earned' / 'exclusive': never sold), price in whole mangos (the
// price book: what the real game that inspired its game charges), 1 when it is only on the back end (not on sale yet),
// price-book row, 'game:slot' when a game's drops can give it].
const ITEMS = CATALOG.ITEMS;
export function itemName(id) { return has(ITEMS, id) ? ITEMS[id][2] : id; }
// What is sold: one drop, or 5 or 10 of it at once, by the ids cosmetics.js uses ('draw-1', 'drop:boostball',
// 'drop:boostball:decal*5'). O: the live price changes (livePrices; null or left out: the catalogue's prices). Anything else
// is null: no item is sold on its own. -> { id, kind, name, price, refund (for each item already owned), draws, drop }
export function pack(id, O) {
  id = String(id || '').slice(0, 80);
  const m = /^(draw)-(\d+)$/.exec(id) || /^(drop:[a-z0-9-]+(?::[a-z0-9]+)?)(?:\*(\d+))?$/.exec(id), n = m ? Number(m[2] || 1) : 0;
  if (!m || !has(DROPS, m[1]) || CATALOG.DROP_COUNTS.indexOf(n) < 0 || packId(m[1], n) !== id) return null;
  const d = DROPS[m[1]], one = dropCost(O, d);
  return { id, kind: 'draws', name: n > 1 ? n + ' × ' + d.name : d.name, price: n * one, refund: dropRefund(one), draws: n, drop: d };
}
export function packId(dropId, n) { return dropId === 'draw' ? 'draw-' + n : dropId + (n > 1 ? '*' + n : ''); }
// Why something that isn't a pack can't be had.
function noPack(what, gift) {
  what = String(what || '');
  if (/^item:/.test(what)) return new WErr(409, 'chance', 'Looks can’t be picked one by one: they come from chests and drops.');
  if (/^emeralds[-_]/.test(what)) return new WErr(400, 'money', gift ? 'Emeralds and mangos can’t be gifted.' : 'Emeralds are bought with Buy emeralds.');
  return new WErr(400, 'unknown', 'Unknown item.');
}
// The price the page showed (expect, whole mangos, optional): a price that has gone up since (an owner changed it on the
// admin page) charges nothing and sends the page the prices now in force. A lower price is simply charged.
function checkExpect(expect, price) {
  if (expect === undefined || expect === null) return;
  if (!int(expect) || expect < 0) throw new WErr(400, 'bad', 'Bad request.');
  if (price > expect) throw new WErr(409, 'price', 'The price just changed. Check the new price and try again.', { price, prices: currentPrices() });
}

// ---------- Chest rolls: crypto randomness, the same unbiased roll as cosmetics.js ----------
export function cryptoNext() {
  const buf = new Uint32Array(256); let i = 256;
  return () => { if (i >= 256) { crypto.getRandomValues(buf); i = 0; } return buf[i++]; };
}
export function below(next, n) {
  const lim = Math.floor(4294967296 / n) * n; let x;
  do { x = next(); } while (x >= lim);
  return x % n;
}
// One roll of a drop: { rarity, item } at the RARITY weights of the rarities its pool has, then one item of that rarity, all
// equally likely. not: an item it may not give (a reroll never gives back what was handed in).
export function roll(next, d, not) {
  const groups = RARITIES.map(r => [r, (d.groups[r] || []).filter(id => id !== not)]).filter(g => g[1].length);
  const w = {}; CATALOG.RARITY.forEach(r => { w[r.id] = r.w; });
  const r = below(next, groups.reduce((t, g) => t + w[g[0]], 0)); let acc = 0, hit = groups[groups.length - 1];
  for (const g of groups) { acc += w[g[0]]; if (r < acc) { hit = g; break; } }
  return { rarity: hit[0], item: hit[1][below(next, hit[1].length)] };
}
// Roll what a pack holds into `owned`. -> { got: { draws: [{ rarity, item, dup }] }, dups, refund }
export function fill(owned, p, next, now) {
  const draws = []; let dups = 0;
  for (let i = 0; i < p.draws; i++) {
    const r = roll(next, p.drop), dup = has(owned, r.item);
    if (dup) dups++; else owned[r.item] = now;
    draws.push({ rarity: r.rarity, item: r.item, dup });
  }
  return { got: { draws }, dups, refund: dups * p.refund };
}

// ---------- The wallet document ----------
function blank(now) { return { balance: 0, owned: {}, recent: [], notices: [], grants: [], reqs: {}, lim: {}, rolls: [], rr: 0, created: now, updated: now }; }
// Rerolls: the drops a player opened for themselves (never gifts), and the month (UTC, as 202612) of their last reroll.
const month = now => { const d = new Date(now); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };
const nextMonth = now => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
function okRoll(r) { return !!(r && typeof r === 'object' && typeof r.i === 'string' && REQ_RE.test(r.i) && int(r.t) && typeof r.p === 'string' && typeof r.n === 'string' && r.n.length <= 80 && int(r.f) && r.f >= 0); }
function canReroll(r, now) { return !r.x && now - r.t < REROLL_DAYS * DAY && has(DROPS, r.p); }
// left: how many rerolls this player has now (never more than one, whatever was unused before; captains always one, since
// they are never charged and are only trying it out). next: when the next one comes.
function rerollView(w, uid, now) { return { left: isCaptain(uid) || w.rr !== month(now) ? 1 : 0, next: nextMonth(now) }; }
function keepRolls(w, p, got, now) {
  for (const x of got.draws) { const r = { i: newId(), t: now, p: p.drop.id, n: x.item, d: x.dup ? 1 : 0, f: x.back || 0, x: 0 }; x.roll = r.i; delete x.back; w.rolls.push(r); }
  w.rolls = w.rolls.slice(-ROLL_MAX);
}
// Counts one more against a limit kept in w.lim[key] (per span of time); refuses with 429 once max is reached.
function limit(w, key, now, span, max, reason, message) {
  const slot = Math.floor(now / span), c = w.lim[key], n = c && c[0] === slot ? c[1] : 0;
  if (n >= max) throw new WErr(429, reason, message);
  w.lim[key] = [slot, n + 1];
}
const busy = (w, now) => limit(w, 'm', now, MINUTE, LIMITS.perMinute, 'slow', 'That’s a lot of clicks. Wait a minute and try again.');
// A wallet below zero (a refund or chargeback took back mangos already spent) can't buy, open chests or send gifts.
function notNegative(w) {
  if (w.balance < 0) throw new WErr(402, 'negative', 'Your wallet is below zero after a refund or chargeback. Buy emeralds to top it up first.', { balance: w.balance });
}
function int(v) { return typeof v === 'number' && Number.isSafeInteger(v); }
function clean(d, now) {
  if (!d) return null;
  const w = blank(now);
  // The balance can be below zero after a refund or chargeback took mangos back (see reversePayment).
  if (int(d.balance) && d.balance >= -MAX_BAL) w.balance = d.balance;
  // Items the catalogue no longer lists are kept (a renamed or removed item must not silently vanish from a wallet).
  if (d.owned && typeof d.owned === 'object') for (const k of Object.keys(d.owned)) if (k.length <= 80) w.owned[k] = int(d.owned[k]) ? d.owned[k] : now;
  if (d.lim && typeof d.lim === 'object') for (const k of ['m', 'gd', 'gr']) { const c = d.lim[k]; if (Array.isArray(c) && c.length === 2 && int(c[0]) && int(c[1])) w.lim[k] = c; }
  if (Array.isArray(d.recent)) w.recent = d.recent.filter(x => x && int(x.t)).slice(-RECENT_MAX);
  if (Array.isArray(d.notices)) w.notices = d.notices.filter(x => x && typeof x.id === 'string').slice(-NOTICE_MAX);
  if (d.reqs && typeof d.reqs === 'object') for (const k of Object.keys(d.reqs)) if (REQ_RE.test(k) && int(d.reqs[k])) w.reqs[k] = d.reqs[k];
  if (Array.isArray(d.grants)) w.grants = d.grants.filter(okGrant).slice(-GRANTS_MAX);
  if (Array.isArray(d.rolls)) w.rolls = d.rolls.filter(okRoll).slice(-ROLL_MAX);
  if (int(d.rr)) w.rr = d.rr;
  if (int(d.created)) w.created = d.created;
  return w;
}
export function cleanText(t, max) {
  return String(t == null ? '' : t).replace(/[|<>\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
// ---------- Rude words in gift notes and names: a copy of /namefilter.js's NameFilter.clean ----------
// The word lists are generated from namefilter.js (_namefilter.js, ROT13 there too). Everything from norm() to clean() below
// is namefilter.js's own text: change it there, then copy it here; the server tests compare the two on sample text.
export const nameClean = (function () {
  const rot = w => w.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
  const WORDS = NAMEFILTER.words.map(rot), WHOLE = NAMEFILTER.whole.map(rot), WORST = NAMEFILTER.worst.map(rot), SAFE = NAMEFILTER.safe, LEET = NAMEFILTER.leet;

  // Lower case, look-alikes and accented letters as the plain letter, one character for each of the name's own, so a place in
  // one is the same place in the other. ñ stays itself: it is its own letter in Spanish, and swapping it for n changes words.
  function norm(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i).toLowerCase().charAt(0);
      if (c > '~' && c !== '\u00f1') c = c.normalize('NFKD').charAt(0);
      out += LEET[c] || c;
    }
    return out;
  }
  // Letters only, letters repeated three or more times squashed: "F.u.u.u.c k" -> "fuck". Doubles stay, so "Shiitake" is fine.
  function squash(n) { return n.replace(/[^a-z]/g, '').replace(/(.)\1{2,}/g, '$1'); }
  function unsafe(sq) { for (var i = 0; i < SAFE.length; i++) sq = sq.split(SAFE[i]).join('_'); return sq; }
  // Each letter once, or held down (three or more).
  function stretch(w) { return w.replace(/./g, function (c) { return c + '(?:' + c + c + '+)?'; }); }

  // Where a word can start or end: beside anything that isn't a letter in the name as typed (a digit too, though it may
  // stand for one), and where a capital follows a small letter ("bigDog").
  function outside(s, n, i) { var c = s.charAt(i); return !/[a-z\u00f1]/.test(n.charAt(i)) || c.toLowerCase() === c.toUpperCase(); }
  function hump(s, i) { var a = s.charAt(i - 1), b = s.charAt(i); return a !== a.toUpperCase() && b !== b.toLowerCase(); }
  // How many characters the rude word starting at i takes up, with the rest of its word; 0 if there isn't one.
  function wordAt(s, n, i) {
    if (!outside(s, n, i - 1) && !hump(s, i)) return 0;
    var t = n.slice(i), m = WORD_RE.exec(t);
    if (m) return m[0].length;
    m = WHOLE_RE.exec(t);
    var end = m ? i + m[0].length : 0;
    return m && (outside(s, n, end) || hump(s, end)) ? m[0].length : 0;
  }
  function mask(s, n) {
    var out = '', i = 0;
    while (i < s.length) {
      var len = wordAt(s, n, i) || 1;
      out += s.charAt(i) + new Array(len).join('*');
      i += len;
    }
    return out;
  }
  // A word spelled out a letter at a time ("a.b.c", "a b c").
  function spelled(n) {
    var re = /(?:^|[^a-z\u00f1])((?:([a-z\u00f1])\2*[^a-z\u00f1]{1,3}){2,}([a-z\u00f1])\3*)(?![a-z\u00f1])/g, m;
    while ((m = re.exec(n))) {
      var w = m[1].replace(/([a-z\u00f1])\1+/g, '$1').replace(/[^a-z\u00f1]/g, '');
      if (wordAt(w, w, 0)) return true;
    }
    return false;
  }
  // Phone numbers: seven or more digits with at most three spaces, dots, dashes or brackets between them. Counting up or
  // down, a couple of digits repeated (1000000), thousands with commas and two years (2026-2027) aren't one.
  function hidePhone(s) {
    var shape = '', i, c, k, d, BASE = [0x30, 0x660, 0x6f0, 0xff10];
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i); k = c.charCodeAt(0); d = -1;
      for (var b = 0; b < 4; b++) if (k >= BASE[b] && k < BASE[b] + 10) d = k - BASE[b];
      shape += d >= 0 ? d : c.toLowerCase() !== c.toUpperCase() || (k > 0x58f && k < 0x2000) || (k > 0x303f && k < 0xd800) ? 'a' : c === ',' ? ',' : ' ';
    }
    var starred = shape.replace(/\d(?:[^\da]{0,3}\d){6,}/g, function (p) {
      var ds = p.replace(/\D/g, ''), kinds = 0;
      for (var j = 0; j < 10; j++) if (ds.indexOf(j) !== -1) kinds++;
      if (kinds < 3 || '01234567890'.indexOf(ds) !== -1 || '09876543210'.indexOf(ds) !== -1 ||
        /^\d{1,3}(,\d{3})+$/.test(p) || /^(19|20)\d\d\D+(19|20)\d\d$/.test(p)) return p;
      return p.replace(/\d/g, '*');
    });
    var out = '';
    for (i = 0; i < s.length; i++) out += starred.charAt(i) === '*' ? '*' : s.charAt(i);
    return out !== s && starred.indexOf('a') === -1 ? 'Player' : out;      // nothing but a number
  }

  // An x or two in front is decoration ("xXNameXx").
  var WORD_RE = new RegExp('^x*?(?:' + WORDS.map(stretch).join('|') + ')[a-z\\u00f1]*');
  var WHOLE_RE = new RegExp('^x*?(?:' + WHOLE.map(stretch).join('|') + ')s*x*');
  var WORST_SQ = WORST.map(squash);

  function clean(name) {
    if (name == null) return name;
    // An accent typed as its own character is joined to its letter first; a clean name still comes back exactly as it was.
    var typed = String(name), whole = typed.normalize('NFC'), s = hidePhone(whole), n = norm(s);
    if (spelled(n)) return 'Player';
    var out = mask(s, n), sq = unsafe(squash(n)), left = unsafe(squash(norm(out)));
    // Masking can't cover a word spread across the name, so the whole name goes.
    for (var i = 0; i < WORST_SQ.length; i++) if (sq.indexOf(WORST_SQ[i]) !== -1 && (out === s || left.indexOf(WORST_SQ[i]) !== -1)) return 'Player';
    return out === whole ? typed : out;
  }
  return clean;
})();
// A gift note: at most NOTE_MAX characters (longer is refused, not cut), a rude word masked the way namefilter.js masks
// names ("F***"); a note that hides one of the worst words some other way (which namefilter.js turns into "Player") is
// refused. -> the note to keep
export function cleanNote(raw) {
  const t = cleanText(raw, 1000);
  if (t.length > CATALOG.NOTE_MAX) throw new WErr(400, 'note', 'A note can be at most ' + CATALOG.NOTE_MAX + ' characters.');
  if (!t) return '';
  const c = nameClean(t);
  if (c === 'Player' && t !== 'Player') throw new WErr(400, 'note', 'Please change the note: it has a word that isn’t allowed.');
  return c;
}
function newId() { return crypto.randomUUID().replace(/-/g, ''); }
// A ledger line: added to the wallet's recent list and written as its own ledger row (never edited).
function line(w, uid, now, d, why, ref, kind, writes, id) {
  const l = { t: now, d, b: w.balance, w: cleanText(why, 80) || kind, r: ref || '' };
  w.recent.push(l); w.recent = w.recent.slice(-RECENT_MAX);
  writes.push(put('ledger/' + (id || newId()), Object.assign({ uid, kind }, l), true));
}
function seenReq(w, req, now) {
  if (!req) return;
  if (!REQ_RE.test(req)) throw new WErr(400, 'bad', 'Bad request.');
  if (has(w.reqs, req)) throw new WErr(409, 'duplicate', 'That was already done.');
  w.reqs[req] = now;
  const ks = Object.keys(w.reqs).sort((a, b) => w.reqs[b] - w.reqs[a]);
  for (const k of ks.slice(REQ_MAX)) delete w.reqs[k];
}
// What the page is told: never reqs, never anything about another player. prices: the live price changes in force (null:
// the catalogue's prices), for the page's own price labels (cosmetics.js setPrices).
export function view(w, uid, env) {
  const now = Date.now(); w = w || blank(now);
  return { balance: w.balance, captain: isCaptain(uid), owned: Object.keys(w.owned), notices: w.notices, grants: w.grants || [],
    recent: w.recent.map(l => [l.t, l.d, l.b, l.w, l.r]), rolls: w.rolls.map(r => [r.i, r.t, r.p, r.n, r.d ? 1 : 0, r.f, canReroll(r, now) ? 1 : 0]), reroll: rerollView(w, uid, now), mangosPerEmerald: MPE, test: testMode(env), public: !!CATALOG.PUBLIC, prices: currentPrices() };
}

// ---------- Firestore REST, with transactions ----------
const put = (p, obj, mustBeNew) => { const w = { update: { name: DOCS + '/' + p, fields: encFields(obj) } }; if (mustBeNew) w.currentDocument = { exists: false }; return w; };
const docPath = (col, id) => col + '/' + encodeURIComponent(id);
async function headers(env) { return { Authorization: 'Bearer ' + await googleToken(env, fetch), 'Content-Type': 'application/json' }; }
async function getDoc(env, p, txid) {
  const r = await fetch(FS + '/' + p + (txid ? '?transaction=' + encodeURIComponent(txid) : ''), { headers: await headers(env) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Firestore error ' + r.status);
  return decFields((await r.json()).fields || {});
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Runs body(get) in a read-write transaction: body reads with get(path) and returns { writes, result }. Retried when
// Firestore reports a conflict (another request touched the same documents first), up to 8 times.
export async function transact(env, body) {
  for (let i = 0; i < 8; i++) {
    const H = await headers(env);
    const b = await fetch(FS + ':beginTransaction', { method: 'POST', headers: H, body: JSON.stringify({ options: { readWrite: {} } }) });
    if (!b.ok) throw new Error('Firestore error ' + b.status);
    const txid = (await b.json()).transaction;
    let out;
    try { out = await body(p => getDoc(env, p, txid)); }
    catch (e) { await fetch(FS + ':rollback', { method: 'POST', headers: H, body: JSON.stringify({ transaction: txid }) }).catch(() => {}); throw e; }
    if (!out.writes.length) { await fetch(FS + ':rollback', { method: 'POST', headers: H, body: JSON.stringify({ transaction: txid }) }).catch(() => {}); return out.result; }
    const c = await fetch(FS + ':commit', { method: 'POST', headers: H, body: JSON.stringify({ writes: out.writes, transaction: txid }) });
    if (c.ok) return out.result;
    const text = await c.text();
    if (c.status === 409 || c.status === 503 || (c.status === 400 && /FAILED_PRECONDITION|ALREADY_EXISTS/.test(text))) { await sleep(20 + Math.random() * 60 * (i + 1)); continue; }
    throw new Error('Firestore error ' + c.status + ' ' + text.slice(0, 200));
  }
  throw new WErr(503, 'busy', 'The shop is busy. Try again in a moment.');
}

// ---------- What the endpoints do ----------
export async function walletGet(env, user) {
  const now = Date.now(), p = docPath('wallets', user.uid);
  let w = clean(await getDoc(env, p), now);
  if (!w) {
    // First visit: make the wallet, so others can send this player gifts. A race with another first visit is harmless.
    w = blank(now);
    await fetch(FS + ':commit', { method: 'POST', headers: await headers(env), body: JSON.stringify({ writes: [put(p, w, true)] }) }).catch(() => {});
  }
  return view(w, user.uid, env);
}

// Buy a drop (what: a pack id, see pack()), for yourself: it is rolled here, and each roll is kept for a reroll.
export async function walletBuy(env, user, body, next) {
  const p = pack(body.what, await livePrices(env));
  if (!p) throw noPack(body.what);
  const cap = isCaptain(user.uid), req = body.req ? String(body.req) : '';
  if (!cap) checkExpect(body.expect, p.price);
  next = next || cryptoNext();
  return transact(env, async get => {
    const now = Date.now(), writes = [];
    const w = clean(await get(docPath('wallets', user.uid)), now) || blank(now);
    seenReq(w, req, now);
    busy(w, now); notNegative(w);
    const price = cap ? 0 : p.price;
    if (w.balance < price) throw new WErr(402, 'funds', 'Not enough emeralds yet.', { need: price - w.balance, balance: w.balance });
    w.balance -= price;
    const f = fill(w.owned, p, next, now), refund = cap ? 0 : f.refund;
    if (!cap) f.got.draws.forEach(x => { if (x.dup) x.back = p.refund; });
    keepRolls(w, p, f.got, now);
    line(w, user.uid, now, -price, (cap ? 'Free (captain): ' : 'Bought ') + p.name, p.id, 'chest', writes);
    if (refund) { w.balance += refund; line(w, user.uid, now, refund, f.dups === 1 ? 'Back for a duplicate' : 'Back for ' + f.dups + ' duplicates', p.id, 'refund', writes); }
    w.updated = now;
    writes.unshift(put(docPath('wallets', user.uid), w));
    return { writes, result: { ok: true, pack: p.id, spent: price, got: f.got, refund, balance: w.balance, state: view(w, user.uid, env) } };
  });
}
export function walletChest(env, user, body, next) {
  const n = typeof body.n === 'number' || typeof body.n === 'string' ? Number(body.n) : NaN;   // not true, [5] or {}
  if (CATALOG.DROP_COUNTS.indexOf(n) < 0) return Promise.reject(new WErr(400, 'bad', 'Chests come in 1, 5 or 10.'));
  return walletBuy(env, user, { what: 'draw-' + n, req: body.req, expect: body.expect }, next);
}

// The monthly reroll (body.id: one of the wallet's rolls): what that roll gave goes back (the item, or the mangos a
// duplicate paid) and the same drop is rolled again, at the same odds, never giving the same item back. Free. One a calendar
// month (UTC), never saved up; only a drop this player bought, in the last REROLL_DAYS days, and never one already rerolled.
export async function walletReroll(env, user, body, next) {
  const id = typeof body.id === 'string' ? body.id : '', O = await livePrices(env);
  if (!REQ_RE.test(id)) throw new WErr(400, 'bad', 'Bad request.');
  const cap = isCaptain(user.uid), req = body.req ? String(body.req) : '';
  next = next || cryptoNext();
  return transact(env, async get => {
    const now = Date.now(), writes = [], gone = () => new WErr(409, 'gone', 'That one can’t be rerolled any more.');
    const w = clean(await get(docPath('wallets', user.uid)), now);
    if (!w) throw gone();
    seenReq(w, req, now);
    busy(w, now); notNegative(w);
    const old = w.rolls.find(r => r.i === id);
    if (!old || !canReroll(old, now)) throw gone();
    if (!rerollView(w, user.uid, now).left) throw new WErr(409, 'used', 'You’ve used this month’s reroll. The next one comes on the 1st.', { next: nextMonth(now) });
    const p = pack(packId(old.p, 1), O);
    // What it gave goes back first: a duplicate's mangos, or the item itself.
    if (old.d) {
      if (w.balance < old.f) throw new WErr(402, 'funds', 'That duplicate paid mangos back, and they have to go back before a reroll.', { need: old.f - w.balance, balance: w.balance });
      if (old.f) { w.balance -= old.f; line(w, user.uid, now, -old.f, 'Duplicate given back for a reroll', old.p, 'reroll', writes); }
    } else delete w.owned[old.n];
    const r = roll(next, p.drop, old.n), dup = has(w.owned, r.item), refund = dup && !cap ? p.refund : 0;
    if (!dup) w.owned[r.item] = now;
    line(w, user.uid, now, 0, 'Reroll: ' + itemName(old.n) + ' to ' + itemName(r.item), old.p, 'reroll', writes);
    if (refund) { w.balance += refund; line(w, user.uid, now, refund, 'Back for a duplicate', old.p, 'refund', writes); }
    const got = { draws: [{ rarity: r.rarity, item: r.item, dup, back: refund }] };
    w.rolls = w.rolls.filter(x => x !== old);
    keepRolls(w, p, got, now);
    w.rolls[w.rolls.length - 1].x = 1;                 // a reroll is final
    if (!cap) w.rr = month(now);
    w.updated = now;
    writes.unshift(put(docPath('wallets', user.uid), w));
    return { writes, result: { ok: true, from: old.n, pack: p.id, got, refund, balance: w.balance, state: view(w, user.uid, env) } };
  });
}

// Send a drop to another player: the sender pays the same price, and it is rolled for the recipient here, with a notice.
// (A gift can't be rerolled: only what a player bought can.) The recipient must have a wallet (opened the shop signed in with Google once).
export async function walletGift(env, user, body, next) {
  const to = typeof body.to === 'string' ? body.to : '', what = String(body.what || '');
  if (!UID_RE.test(to)) throw new WErr(400, 'recipient', 'Pick who to send it to.');
  if (to === user.uid) throw new WErr(400, 'self', 'You can’t send a gift to yourself.');
  const p = pack(what, await livePrices(env));
  if (!p) throw noPack(what, true);
  if (isCaptain(to)) throw new WErr(409, 'captain', 'Captains already own everything.');
  const note = cleanNote(body.note), from = nameClean(cleanText(body.fromName, 14)) || 'A player', toName = nameClean(cleanText(body.toName, 14)) || 'a player';
  const cap = isCaptain(user.uid), req = body.req ? String(body.req) : '';
  if (!cap) checkExpect(body.expect, p.price);
  next = next || cryptoNext();
  return transact(env, async get => {
    const now = Date.now(), writes = [];
    const w = clean(await get(docPath('wallets', user.uid)), now) || blank(now);
    const r = clean(await get(docPath('wallets', to)), now);
    if (!r) throw new WErr(404, 'recipient', toName + ' needs to open the shop once, signed in with Google, before they can get gifts.');
    seenReq(w, req, now);
    busy(w, now); notNegative(w);
    limit(w, 'gd', now, DAY, cap ? LIMITS.captainGiftsPerDay : LIMITS.giftsPerDay, 'gifts', 'That’s the most gifts you can send today. Try again tomorrow.');
    limit(r, 'gr', now, DAY, LIMITS.receivedPerDay, 'inbox', toName + ' has had a lot of gifts today. Try again tomorrow.');
    const price = cap ? 0 : p.price;
    if (w.balance < price) throw new WErr(402, 'funds', 'Not enough emeralds yet.', { need: price - w.balance, balance: w.balance });
    w.balance -= price;
    const id = newId();
    line(w, user.uid, now, -price, (cap ? 'Free gift (captain) to ' : 'Gift to ') + toName + ': ' + p.name, 'gift:' + id, 'gift-out', writes, id + 'o');
    const f = fill(r.owned, p, next, now);
    // A free (captain's) gift pays no duplicate refunds: otherwise a captain could print mangos for anyone by sending
    // chests to a player who already owns every skin.
    if (cap) f.refund = 0;
    r.balance = Math.min(MAX_BAL, r.balance + f.refund);
    line(r, to, now, f.refund, 'Gift from ' + from + ': ' + p.name + (f.refund ? ' (' + (f.dups === 1 ? 'already had one' : 'already had ' + f.dups) + ')' : ''), 'gift:' + id, 'gift-in', writes, id + 'i');
    r.notices.push({ id, t: now, from, what: p.name, pack: p.id, note, got: f.got, refund: f.refund });
    r.notices = r.notices.slice(-NOTICE_MAX);
    w.updated = r.updated = now;
    writes.unshift(put(docPath('wallets', user.uid), w), put(docPath('wallets', to), r));
    return { writes, result: { ok: true, id, spent: price, balance: w.balance, state: view(w, user.uid, env) } };
  });
}

// The page has shown these gift notices: drop them.
export async function walletSeen(env, user, body) {
  const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 50) : [];
  return transact(env, async get => {
    const now = Date.now(), w = clean(await get(docPath('wallets', user.uid)), now);
    if (!w) return { writes: [], result: view(null, user.uid, env) };
    const before = w.notices.length;
    w.notices = w.notices.filter(n => ids.indexOf(n.id) < 0);
    if (w.notices.length === before) return { writes: [], result: view(w, user.uid, env) };
    busy(w, now);
    return { writes: [put(docPath('wallets', user.uid), w)], result: view(w, user.uid, env) };
  });
}

// The Stripe webhook's part (functions/api/stripe-webhook.js): a paid Checkout for an emerald pack. The count comes
// from CATALOG.EMERALDS by the sku our own checkout put in the metadata, never from Stripe's metadata or the page, and
// the amount and currency paid must match the pack exactly. Credits once per Checkout session: orders/{session id}
// is read and written in the same transaction, so a repeated or concurrent webhook finds it and does nothing.
// The player is metadata.uid, which only our /api/checkout sets (with kind 'emeralds'); never client_reference_id,
// which a Payment Link takes from its own address (?client_reference_id=anyone). A session without them is
// recorded as 'unclaimed' and credits nobody.
export async function creditEmeralds(env, s, at) {
  const md = s.metadata || {}, sku = String(md.sku || ''), E = has(CATALOG.EMERALDS, sku) ? CATALOG.EMERALDS[sku] : null;
  const uid = String(md.uid || '');
  if (!E || !/^[A-Za-z0-9_]{1,200}$/.test(String(s.id || ''))) return { skipped: 'not an emerald pack' };
  if (md.kind !== 'emeralds' || !UID_RE.test(uid)) return recordUnclaimed(env, s, at, 'not from our checkout');
  if (!mayPay(env, uid)) return recordUnclaimed(env, s, at, 'test payment');
  // Exactly the pack's price must have been paid, in its own currency (dollars). With Stripe's Adaptive Pricing a player
  // abroad pays in their own currency: a session made since 30 March 2025 still has our amount and currency at the top
  // (theirs is in presentment_details), but an older Stripe API version shows theirs at the top and ours in
  // currency_conversion. Either shape counts; anything else is a mismatch and credits nothing.
  const lc = (x) => String(x || '').toLowerCase(), cc = s.currency_conversion;
  const paidOk = (s.amount_total === E.cents && lc(s.currency) === E.currency) ||
    (!!cc && typeof cc === 'object' && cc.amount_total === E.cents && lc(cc.source_currency) === E.currency);
  return transact(env, async get => {
    const op = docPath('orders', s.id);
    if (await get(op)) return { writes: [], result: { already: true } };
    const order = { uid, sku, amount: int(s.amount_total) ? s.amount_total : 0, currency: String(s.currency || ''),
      email: (s.customer_details && s.customer_details.email) || s.customer_email || '', created: at, kind: 'emeralds',
      pi: typeof s.payment_intent === 'string' ? s.payment_intent : '', livemode: !!s.livemode };
    if (!paidOk) return { writes: [put(op, Object.assign(order, { status: 'mismatch', mangos: 0 }), true)], result: { refused: 'amount' } };
    const w = clean(await get(docPath('wallets', uid)), at) || blank(at), m = E.emeralds * MPE, writes = [];
    w.balance = Math.min(MAX_BAL, w.balance + m); w.updated = at;
    line(w, uid, at, m, 'Bought ' + E.name + ' (' + E.emeralds.toLocaleString('en-US') + ' emeralds)', s.id, 'emeralds', writes, 'stripe_' + s.id);
    writes.unshift(put(docPath('wallets', uid), w), put(op, Object.assign(order, { status: 'credited', mangos: m }), true));
    return { writes, result: { credited: m } };
  });
}

// ---------- Item-shop purchases (a sku that isn't an emerald pack) ----------
// The whole entitlements document is never rewritten: only this sku's two fields are set, or (no value) removed.
// items.<sku> = when it was bought: the player has it. paid.<sku> = { Checkout session id: time }: every payment for it that
// still stands, so an item paid for twice stays until both are refunded. 'before' stands for an item given with no
// record of its payment (one from before paid was kept, or given by hand).
function setItem(uid, sku, at, paid) {
  const one = v => v === null ? {} : { [sku]: enc(v) }, by = paid && Object.keys(paid).length ? paid : null;
  return { update: { name: DOCS + '/entitlements/' + encodeURIComponent(uid), fields: { items: { mapValue: { fields: one(at) } }, paid: { mapValue: { fields: one(by) } } } },
    updateMask: { fieldPaths: ['items.' + sku, 'paid.' + sku] } };
}
// -> { at: when the player got it (null: they don't have it), paid: the payments that stand }
async function itemOf(get, uid, sku) {
  const e = (await get(docPath('entitlements', uid))) || {}, i = e.items || {}, p = e.paid || {};
  return { at: has(i, sku) ? i[sku] : null, paid: has(p, sku) && p[sku] && typeof p[sku] === 'object' ? p[sku] : {} };
}
// The payment page a player last opened for an item (functions/api/checkout.js onePage): entitlements/{uid}.open { sku:
// { id: Checkout session, terms } }. -> { owned, page: null or { id, terms } }
function buyingOf(e, sku) {
  const i = (e && e.items) || {}, p = (e && e.open) || {}, page = has(p, sku) && p[sku] && typeof p[sku].id === 'string' && p[sku].id ? p[sku] : null;
  return { owned: has(i, sku), page };
}
export async function buying(env, uid, sku) { return buyingOf(await getDoc(env, docPath('entitlements', uid)), sku); }
// Remembers a new page, unless the item has been given or another page was opened since the one that was read (was: its id,
// or '') -> { ok: true }, or { ok: false, owned, page } with what is there now
export function setBuying(env, uid, sku, was, page) {
  return transact(env, async get => {
    const now = buyingOf(await get(docPath('entitlements', uid)), sku);
    if (now.owned || (now.page ? now.page.id : '') !== was) return { writes: [], result: { ok: false, ...now } };
    const w = put(docPath('entitlements', uid), { open: { [sku]: page } });
    w.updateMask = { fieldPaths: ['open.' + sku] };
    return { writes: [w], result: { ok: true } };
  });
}
// Was this payment given back (refunded, or taken back by the bank)?
export async function givenBack(env, id) {
  const o = (await getDoc(env, docPath('orders', id))) || {};
  return !!o.returned || ['refunded', 'disputed'].includes(o.status);
}

// A paid Checkout for an item: gives it once per Checkout session. The order is read and written in the same transaction,
// so a repeated webhook (Stripe can resend one for weeks) finds it and does nothing: it can't hand back an item that a
// refund or chargeback has since taken away. Paid for twice (two tabs): the second order is marked 'duplicate' and gives
// nothing, for the owners to refund; refunding either one leaves the item alone.
export async function creditItem(env, s, at) {
  const md = s.metadata || {}, uid = String(md.uid || ''), sku = String(md.sku || '');
  if (!/^[A-Za-z0-9_]{1,200}$/.test(String(s.id || ''))) return { skipped: 'no session id' };
  if (!UID_RE.test(uid) || !SKU_RE.test(sku)) return recordUnclaimed(env, s, at, 'no player or item');
  if (!mayPay(env, uid)) return recordUnclaimed(env, s, at, 'test payment');
  return transact(env, async get => {
    const op = docPath('orders', s.id);
    if (await get(op)) return { writes: [], result: { already: true } };
    const own = await itemOf(get, uid, sku), dup = own.at !== null;
    const order = { uid, sku, kind: 'item', status: dup ? 'duplicate' : 'credited', amount: int(s.amount_total) ? s.amount_total : 0, currency: String(s.currency || ''),
      email: (s.customer_details && s.customer_details.email) || s.customer_email || '', created: at,
      pi: typeof s.payment_intent === 'string' ? s.payment_intent : '', livemode: !!s.livemode };
    const standing = !dup ? {} : Object.keys(own.paid).length ? own.paid : { before: own.at };
    const writes = [put(op, order, true), setItem(uid, sku, dup ? own.at : at, { ...standing, [s.id]: at })];
    return { writes, result: dup ? { duplicate: sku } : { granted: sku } };
  });
}

// A paid Checkout we won't credit (a Payment Link, a session not made by our checkout, or one from the other Stripe
// mode): written once to orders/{session id} with status 'unclaimed' and the reason, so the owners can see it in
// Firestore (and the webhook's 200 reply in Stripe) and refund it or credit the right player by hand.
export async function recordUnclaimed(env, s, at, reason) {
  if (!/^[A-Za-z0-9_]{1,200}$/.test(String(s.id || ''))) return { unclaimed: reason };
  const md = s.metadata || {};
  const order = { status: 'unclaimed', reason, uid: '', sku: String(md.sku || '').slice(0, 40), mangos: 0,
    amount: int(s.amount_total) ? s.amount_total : 0, currency: String(s.currency || '').slice(0, 8),
    email: String((s.customer_details && s.customer_details.email) || s.customer_email || '').slice(0, 200),
    paymentLink: String(s.payment_link || '').slice(0, 80), clientRef: String(s.client_reference_id || '').slice(0, 200),
    livemode: !!s.livemode, created: at };
  const r = await fetch(FS + ':commit', { method: 'POST', headers: await headers(env), body: JSON.stringify({ writes: [put(docPath('orders', s.id), order, true)] }) });
  if (!r.ok && r.status !== 409 && !(r.status === 400 && /FAILED_PRECONDITION|ALREADY_EXISTS/.test(await r.text()))) throw new Error('Firestore error ' + r.status);
  return { unclaimed: reason };
}

// Refunds and chargebacks (charge.refunded, charge.dispute.created, charge.dispute.closed): take back the mangos of
// the emerald pack that was refunded or disputed. The Checkout session is found from the charge's payment intent
// (Stripe: GET checkout/sessions?payment_intent=…), so only a session our checkout made for an emerald pack counts.
// Worked out as a target, not a step: clawed = all the pack's mangos while a dispute is open or lost, else the share
// refunded (rounded up); the wallet changes by the difference from what was already taken back. So a repeated,
// late or out-of-order event changes nothing twice, a won dispute gives the mangos back, and the balance may go
// below zero (the wallet then can't buy, open chests or send gifts until topped up). A refund that arrives before
// the purchase was credited writes the order first, so the purchase is never credited afterwards.
// An item (creditItem) is taken away while a dispute is open or lost, or once all of its price is refunded, and comes back
// when the dispute is won. A partial refund leaves it, and so does another payment for it that still stands.
export const DISPUTE_FREE = ['won', 'warning_closed'];
// Puts a refund or dispute event into the order: refunded (the most seen, so late events change nothing), charged (the
// charge's own total, in the currency of amount_refunded: a player abroad may have paid in theirs, see creditEmeralds), and
// the newest dispute status. -> { disputed, amt (what was charged; 0: not known), refunded (at most amt) }
function noteReversal(order, o, isDispute, evAt) {
  if (!isDispute) {
    order.refunded = Math.max(int(order.refunded) ? order.refunded : 0, int(o.amount_refunded) ? o.amount_refunded : 0);
    if (int(o.amount) && o.amount > 0) order.charged = o.amount;
  }
  else if (!int(order.disputeAt) || evAt >= order.disputeAt) { order.dispute = String(o.status || 'needs_response').slice(0, 30); order.disputeAt = evAt; }
  const amt = int(order.charged) && order.charged > 0 ? order.charged : int(order.amount) && order.amount > 0 ? order.amount : 0;
  return { disputed: !!order.dispute && DISPUTE_FREE.indexOf(order.dispute) < 0, amt, refunded: Math.min(order.refunded || 0, amt) };
}
function reverseItem(env, s, o, isDispute, evAt, at, pi) {
  const uid = String(s.metadata.uid), sku = String(s.metadata.sku);
  return transact(env, async get => {
    const op = docPath('orders', s.id), found = await get(op), writes = [];
    // Never credited to this player: there is nothing to take away. Noted, so they may buy it again (givenBack).
    if (found && found.status === 'unclaimed') {
      const order = { ...found }, r = noteReversal(order, o, isDispute, evAt);
      order.returned = r.disputed || (r.amt > 0 && r.refunded >= r.amt);
      return { writes: [put(op, order)], result: { skipped: found.status } };
    }
    const own = await itemOf(get, uid, sku), known = has(own.paid, s.id);
    // Paid twice, from before the payments were kept: the item came from the other one.
    if (found && found.status === 'duplicate' && !known) return { writes, result: { skipped: found.status } };
    const order = found || { uid, sku, kind: 'item', status: 'reversed', amount: int(s.amount_total) ? s.amount_total : 0, currency: String(s.currency || ''), created: at, pi };
    const r = noteReversal(order, o, isDispute, evAt), gone = r.disputed || (r.amt > 0 && r.refunded >= r.amt);
    // Nothing given yet and nothing to take: leave no order behind, or the purchase could never be given.
    if (!found && !gone) return { writes, result: { taken: false } };
    const standing = { ...own.paid };
    let dup = found && found.status === 'duplicate';
    if (gone && !order.taken) {
      delete standing[known ? s.id : 'before'];
      const left = Object.keys(standing);
      if (found) writes.push(setItem(uid, sku, left.length ? own.at : null, standing));
      // The one payment left is now what the item was bought with, so it is no longer one for the owners to refund.
      const other = found && left.length === 1 && left[0] !== 'before' ? docPath('orders', left[0]) : '', q = other ? await get(other) : null;
      if (q && q.status === 'duplicate') writes.push(put(other, { ...q, status: 'credited' }));
      order.taken = true;
    } else if (!gone && order.taken) {
      dup = own.at !== null;
      const since = int(order.created) ? order.created : at;
      if (dup && !Object.keys(standing).length) standing.before = own.at;
      writes.push(setItem(uid, sku, dup ? own.at : since, { ...standing, [s.id]: since })); order.taken = false;
    }
    order.status = r.disputed ? 'disputed' : gone ? 'refunded' : dup ? 'duplicate' : order.refunded > 0 ? 'partly-refunded' : 'credited';
    writes.unshift(put(op, order));
    return { writes, result: { taken: !!order.taken } };
  });
}
export async function reversePayment(env, ev, at, fetchFn) {
  const o = (ev.data && ev.data.object) || {}, isDispute = /^charge\.dispute\./.test(ev.type);
  const pi = typeof o.payment_intent === 'string' ? o.payment_intent : (o.payment_intent && o.payment_intent.id) || '';
  if (!/^pi_[A-Za-z0-9_]{1,200}$/.test(pi)) return { skipped: 'no payment intent' };
  const list = await stripe(env, 'GET', 'checkout/sessions', { payment_intent: pi, limit: 1 }, fetchFn);
  const s = list && list.data && list.data[0], md = (s && s.metadata) || {};
  const sku = String(md.sku || ''), E = has(CATALOG.EMERALDS, sku) ? CATALOG.EMERALDS[sku] : null, uid = String(md.uid || '');
  const evAt = int(ev.created) ? ev.created * 1000 : at;
  if (s && md.kind === 'market') return { market: s };   // a Marketplace sale: the webhook hands it to marketReversed (_market.js)
  if (s && !E && !md.kind && !s.payment_link && UID_RE.test(uid) && SKU_RE.test(sku) && /^[A-Za-z0-9_]{1,200}$/.test(String(s.id || ''))) return reverseItem(env, s, o, isDispute, evAt, at, pi);
  if (!s || !E || md.kind !== 'emeralds' || !UID_RE.test(uid) || !/^[A-Za-z0-9_]{1,200}$/.test(String(s.id || ''))) return { skipped: 'not an emerald pack' };
  return transact(env, async get => {
    const op = docPath('orders', s.id), writes = [];
    const order = (await get(op)) || { uid, sku, kind: 'emeralds', status: 'reversed', mangos: 0, created: at, pi,
      amount: int(s.amount_total) ? s.amount_total : 0, currency: String(s.currency || '') };
    order.clawed = int(order.clawed) ? order.clawed : 0;
    const { disputed, amt, refunded } = noteReversal(order, o, isDispute, evAt), m = int(order.mangos) && order.mangos > 0 ? order.mangos : 0;
    const share = disputed ? m : amt ? Math.min(m, Math.ceil(m * refunded / amt)) : 0;
    const delta = share - order.clawed;
    if (delta && order.uid) {
      const w = clean(await get(docPath('wallets', order.uid)), at) || blank(at);
      w.balance = Math.max(-MAX_BAL, w.balance - delta); w.updated = at;
      line(w, order.uid, at, -delta, (delta > 0 ? (disputed ? 'Taken back (chargeback): ' : 'Taken back (refund): ') : 'Given back (chargeback won): ') + E.name, s.id, 'reversal', writes);
      writes.unshift(put(docPath('wallets', order.uid), w));
    }
    order.clawed = share;
    if (m) order.status = disputed ? 'disputed' : share >= m ? 'refunded' : share > 0 ? 'partly-refunded' : 'credited';
    writes.unshift(put(op, order));
    return { writes, result: { clawed: share, change: -delta } };
  });
}

// ---------- Tycoon perks (Heartwood, Motherlode, Gearhead) ----------
// The tycoon games sell two kinds of thing for mangos (numbers in e63334287a3deaa3/tycoon-shop.js, copied into
// CATALOG.TYCOON by server-data.js):
//   passes    bought once and kept, like a Roblox game pass: owned['ty:<game>:<id>'] = time bought.
//   products  bought as often as wanted, like a Roblox developer product (cash, timed boosts): each purchase adds a
//             grant { id, g: game, k: product id, t } to wallets/{uid}.grants. The game applies a grant once (it keeps the
//             ids it has applied in its own save) and then claims it, which removes it here. Until claimed it stays, so
//             a purchase made just before a tab closed is still delivered next time. At most GRANTS_PER_GAME waiting
//             per game; a buy past that is refused until the game has claimed them.
// Captains are never charged (the same as everywhere in the wallet), but get exactly what they buy, so the games can be
// tried out as players will see them.
const TY = CATALOG.TYCOON || { GAMES: {}, PASSES: {}, PRODUCTS: {} };
const GRANTS_MAX = 60, GRANTS_PER_GAME = 20, GRANT_ID_RE = /^[a-z0-9]{8,40}$/;
function okGrant(x) { return !!(x && typeof x === 'object' && typeof x.id === 'string' && GRANT_ID_RE.test(x.id) && has(TY.GAMES, x.g) && typeof x.k === 'string' && int(x.t)); }
// O: the live price changes (livePrices; null or left out: the catalogue's prices).
export function tycoonItem(game, what, O) {
  game = String(game || ''); what = String(what || '');
  if (!has(TY.GAMES, game)) return null;
  const passes = has(TY.PASSES, game) ? TY.PASSES[game] : {};
  const pass = has(passes, what) ? passes[what] : null;
  if (pass && int(pass.price) && pass.price >= 0) return { kind: 'pass', game, id: what, key: 'ty:' + game + ':' + what, name: TY.GAMES[game] + ': ' + pass.name, price: tycoonCost(O, game, what, 'pass', pass.price) };
  const prod = has(TY.PRODUCTS, what) ? TY.PRODUCTS[what] : null;
  if (prod && int(prod.price) && prod.price >= 0) return { kind: 'product', game, id: what, key: 'ty:' + game + ':' + what, name: TY.GAMES[game] + ': ' + prod.name, price: tycoonCost(O, game, what, 'product', prod.price) };
  return null;
}
// POST /api/wallet/tycoon  { game, what, req }  buys a pass or product; { game, claim: [grant ids] } claims grants.
export async function walletTycoon(env, user, body) {
  const game = String(body.game || '');
  if (!has(TY.GAMES, game)) throw new WErr(400, 'unknown', 'Unknown game.');
  if (body.claim !== undefined) {
    const ids = Array.isArray(body.claim) ? body.claim.filter(x => typeof x === 'string' && GRANT_ID_RE.test(x)).slice(0, GRANTS_MAX) : null;
    if (!ids || !ids.length) throw new WErr(400, 'bad', 'Bad request.');
    return transact(env, async get => {
      const now = Date.now();
      const w = clean(await get(docPath('wallets', user.uid)), now);
      if (!w) return { writes: [], result: { ok: true, claimed: 0, state: view(null, user.uid, env) } };
      const before = w.grants.length;
      w.grants = w.grants.filter(x => !(x.g === game && ids.indexOf(x.id) >= 0));
      const claimed = before - w.grants.length;
      if (!claimed) return { writes: [], result: { ok: true, claimed: 0, state: view(w, user.uid, env) } };
      w.updated = now;
      return { writes: [put(docPath('wallets', user.uid), w)], result: { ok: true, claimed, state: view(w, user.uid, env) } };
    });
  }
  const it = tycoonItem(game, body.what, await livePrices(env));
  if (!it) throw new WErr(400, 'unknown', 'Unknown item.');
  const cap = isCaptain(user.uid), req = body.req ? String(body.req) : '';
  if (!cap) checkExpect(body.expect, it.price);
  return transact(env, async get => {
    const now = Date.now(), writes = [];
    const w = clean(await get(docPath('wallets', user.uid)), now) || blank(now);
    seenReq(w, req, now);
    busy(w, now); notNegative(w);
    if (it.kind === 'pass' && w.owned[it.key]) throw new WErr(409, 'owned', 'You already own this.');
    if (it.kind === 'product' && w.grants.filter(x => x.g === game).length >= GRANTS_PER_GAME) throw new WErr(409, 'backlog', 'Open the game to collect what you already bought first.');
    const price = cap ? 0 : it.price;
    if (w.balance < price) throw new WErr(402, 'funds', 'Not enough emeralds yet.', { need: price - w.balance, balance: w.balance });
    w.balance -= price;
    let grant = null;
    if (it.kind === 'pass') w.owned[it.key] = now;
    else { grant = { id: newId(), g: game, k: it.id, t: now }; w.grants.push(grant); w.grants = w.grants.slice(-GRANTS_MAX); }
    line(w, user.uid, now, -price, (cap ? 'Free (captain): ' : 'Bought ') + it.name, it.key, 'buy', writes);
    w.updated = now;
    writes.unshift(put(docPath('wallets', user.uid), w));
    return { writes, result: { ok: true, what: it.id, kind: it.kind, spent: price, grant, balance: w.balance, state: view(w, user.uid, env) } };
  });
}

// ---------- HTTP ----------
// Every wallet endpoint: the same verified Google sign-in the shop uses, then the preview / public check.
export function endpoint(fn) {
  return async ({ request, env }) => {
    const h = cors(request, env);
    let user = null;
    try { user = await googleUser(request); } catch (e) { return json({ error: 'Couldn’t check your sign-in. Try again in a minute.', reason: 'server' }, 502, h); }
    if (!user) return json({ error: 'Buying needs a Google sign-in.', reason: 'signin' }, 401, h);
    if (!allowed(user.uid)) return json({ error: 'The shop isn’t open yet.', reason: 'closed' }, 403, h);
    if (!underLimit('w:' + user.uid, LIMITS.callsPerMinute)) return json({ error: 'That’s a lot of clicks. Wait a minute and try again.', reason: 'slow' }, 429, h);
    // The live prices, so the state sent back (view) carries them. Without them nothing is sold (a price could be old).
    try { await livePrices(env); } catch (e) { return json({ error: 'The shop is busy. Try again in a moment.', reason: 'busy' }, 503, h); }
    let body = {};
    if (request.method === 'POST') {
      const raw = await readBody(request, BODY_MAX);
      if (raw === null) return json({ error: 'Bad request.', reason: 'bad' }, 413, h);
      try { body = JSON.parse(raw); } catch (e) { return json({ error: 'Bad request.', reason: 'bad' }, 400, h); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Bad request.', reason: 'bad' }, 400, h);
    }
    try { return json(await fn(env, user, body), 200, h); }
    catch (e) {
      if (e instanceof WErr) return json(Object.assign({ error: e.message, reason: e.reason }, e.extra || {}), e.status, h);
      return json({ error: 'Something went wrong. Try again in a minute.', reason: 'server' }, 502, h);
    }
  };
}
export const options = ({ request, env }) => new Response(null, { status: 204, headers: cors(request, env) });
