/*
 * Live prices: the changes an owner makes on the admin page's Pricing tab (e63334287a3deaa3/d06440218d1813a3/pricing.js),
 * on top of the prices in the code (cosmetics.js's price book, the catalogue files' products, tycoon-shop.js), with no new
 * version of the site. The wallet charges them (functions/_wallet.js) and sends them with every wallet state, so the pages
 * show the same prices (cosmetics.js setPrices, tycoon-shop.js).
 *
 * A change is one JSON text, r, signed with the admin key (adminkey.js: only the admin page, unlocked with the two codes,
 * holds its private half; the server checks with the public half in _adminkey.js). It lists every change in force:
 *   { k: 'prices', v: 1, t: when it was signed (ms),
 *     scale  every price x this before it is rounded to a store price (PRICE_SCALE in the code, 0.6; 1 = real-game prices)
 *     bench  { currency: [n, dollars] }   a real game's smallest pack (BENCH), when that game changes it
 *     rows   { 'game:slot': [five amounts] }   a price-book row in its currency: 'locker:skin', 'boostball:decal',
 *            'tidewick:*' (CATALOG.PRICING.ROWS lists them)
 *     usd    { 'item:<id>': dollars           one item's own price, whatever its row says (a LADDER price)
 *              'pr:<game>:<id>': dollars      a product's (Golf Tour's XP packs; a LADDER price)
 *              'ty:<game>:<pass>': dollars    a tycoon game's pass (in that game)
 *              'ty:<product>': dollars        a tycoon product (in every tycoon game) } }
 * Anything not named keeps the code's price. Items are never sold on their own: an item's price is what the drops it is in
 * are priced from (dropCost), so a change here moves those. The skin chest, the refund share and the emerald packs (Stripe
 * prices) can't be changed here. A drop always costs more than twice what a duplicate pays back, so opening drops can never
 * make mangos.
 *
 * Firestore (written only here, with the service account; the pages can't read or write it, so no rules change):
 *   prices/live         { r, sig, t }   the changes in force (missing: the code's prices)
 *   prices_log/{t}      { r, sig, t }   every save, never edited: the Pricing tab's history (restoring one saves it again)
 * A save must be newer than the change in force (t) and signed within 10 minutes of the server's clock, so a signed text
 * from the history (which anyone can read) can never be sent again. A stored text whose signature doesn't check is ignored.
 */
import { FS, DOCS, googleToken } from './_lib.js';
import { CATALOG } from './_catalog.js';
import { ADMIN_PUB } from './_adminkey.js';

const PR = CATALOG.PRICING, ITEMS = CATALOG.ITEMS, PRODUCTS = CATALOG.PRODUCTS || {};
const TY = CATALOG.TYCOON || { GAMES: {}, PASSES: {}, PRODUCTS: {} };
const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const RIX = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
const ROW = {}; PR.ROWS.forEach((r, i) => { ROW[r[0] + ':' + r[1]] = i; });
// R_MAX: the longest signed text (characters); SKEW: how far its time may be from the server's; CACHE_MS: how long one
// Cloudflare instance charges the change it last read before reading it again; LOG_MAX: saves the history shows.
export const R_MAX = 65536, SKEW = 10 * 60000, CACHE_MS = 15000, LOG_MAX = 30;

export class PErr extends Error { constructor(status, reason, message) { super(message); this.status = status; this.reason = reason; } }

// ---------- The same arithmetic as cosmetics.js (usdToMangos, snapUsd, priceUsd, productUsd); the server tests compare ----------
export function usdToMangos(usd) {
  if (!(usd > 0)) return 0;
  if (usd >= 0.99) return Math.round(usd * 7 / 0.99) * 17;
  return Math.max(1, Math.round(usd * 119 / 0.99));
}
export function snapUsd(usd) {
  let best = PR.LADDER[0];
  for (const p of PR.LADDER) if (Math.abs(p - usd) < Math.abs(best - usd) - 1e-9) best = p;   // a tie keeps the lower
  return best;
}
const scaleOf = (O) => (O && typeof O.scale === 'number' ? O.scale : PR.SCALE);
const benchOf = (O, k) => (O && has(O.bench, k) ? O.bench[k] : PR.BENCH[k]);
const liveUsd = (O, k) => (O && has(O.usd, k) && typeof O.usd[k] === 'number' ? O.usd[k] : null);
function rowUsd(O, ri, ix) {
  const row = PR.ROWS[ri], key = row[0] + ':' + row[1], b = benchOf(O, row[2]);
  const a = O && has(O.rows, key) ? O.rows[key] : row[3];
  return snapUsd(a[ix] * b[1] / b[0] * scaleOf(O));
}
// An item's price with the live changes O (null: none): in dollars, and in whole mangos (what the wallet charges).
export function itemUsd(O, id) { const it = ITEMS[id], o = liveUsd(O, 'item:' + id); return o !== null ? o : rowUsd(O, it[6], RIX[it[0]]); }
export function itemCost(O, id) { return O ? usdToMangos(itemUsd(O, id)) : ITEMS[id][4]; }
// The drops (cosmetics.js, Drops): DROPS[id] = { id, name, base (the code's price), items, groups { rarity: [ids] }, total }.
// Pools and prices are worked out the same way as makeDrop and priceDrop there; the server tests compare every one.
const W = {}; CATALOG.RARITY.forEach(r => { W[r.id] = r.w; });
export const RARITIES = CATALOG.RARITY.map(r => r.id);
export const DROPS = {};
{
  const pool = {}, add = (k, id) => { (pool[k] = pool[k] || []).push(id); };
  for (const id of Object.keys(ITEMS)) {
    const it = ITEMS[id]; if (it[3] || it[5]) continue;
    if (it[1] === 's') add('draw', id); else if (it[1] === 'a') add('drop:acc', id);
    else if (it[7]) { add('drop:' + it[7].split(':')[0], id); add('drop:' + it[7], id); }
  }
  for (const id of Object.keys(CATALOG.DROPS)) {
    const d = { id, name: CATALOG.DROPS[id][0], base: CATALOG.DROPS[id][1], items: pool[id] || [], groups: {}, total: 0 };
    d.items.forEach(x => { (d.groups[ITEMS[x][0]] = d.groups[ITEMS[x][0]] || []).push(x); });
    RARITIES.forEach(r => { if (d.groups[r]) d.total += W[r]; });
    DROPS[id] = d;
  }
}
// One drop's price with the live changes O: a share of what its average roll is worth, at a store price. The skin chest
// keeps its own.
export function dropCost(O, d) {
  if (!O || d.id === 'draw') return d.base;
  let avg = 0;
  for (const r of RARITIES) { const g = d.groups[r]; if (g) avg += W[r] / d.total * g.reduce((t, id) => t + itemUsd(O, id), 0) / g.length; }
  return usdToMangos(snapUsd(avg * CATALOG.DROP_SHARE));
}
// What an item already owned pays back, from the drop's price.
export function dropRefund(price) { return Math.round(price * CATALOG.REFUND_SHARE); }
// A tycoon pass (kind 'pass', in one game) or product (in every tycoon game); base is the code's price in mangos.
export function tycoonCost(O, game, id, kind, base) { const o = liveUsd(O, kind === 'pass' ? 'ty:' + game + ':' + id : 'ty:' + id); return o !== null ? usdToMangos(o) : base; }
// A product from a catalogue file (Golf Tour's XP packs): its amount in its currency, on the LADDER like an item.
export function productUsd(O, game, id) {
  const p = PRODUCTS[game][id], o = liveUsd(O, 'pr:' + game + ':' + id);
  if (o !== null) return o;
  const b = benchOf(O, p.bench);
  return snapUsd(p.amount * b[1] / b[0] * scaleOf(O));
}
export function productCost(O, game, id) { return O ? usdToMangos(productUsd(O, game, id)) : PRODUCTS[game][id].price; }

// ---------- One change, checked ----------
const num = (x) => typeof x === 'number' && isFinite(x);
const twoPlaces = (x) => num(x) && Math.abs(Math.round(x * 100) - x * 100) < 1e-6;
const onLadder = (x) => PR.LADDER.indexOf(x) >= 0;
// strict (a save): anything wrong is refused (PErr 400, saying what). Otherwise (a stored change, read back) what no longer
// fits, such as an item or row the code has since removed, is left out. -> the change, or null when it isn't one.
export function normalize(o, strict) {
  const bad = (m) => { if (strict) throw new PErr(400, 'bad', m); };
  if (!isObj(o) || o.k !== 'prices' || o.v !== 1 || !Number.isSafeInteger(o.t) || o.t <= 0) { bad('That isn’t a price change.'); return null; }
  const out = { k: 'prices', v: 1, t: o.t };
  Object.keys(o).forEach(k => { if (['k', 'v', 't', 'scale', 'bench', 'rows', 'usd'].indexOf(k) < 0) bad('Unknown part: ' + k + '.'); });
  if (o.scale !== undefined) {
    if (num(o.scale) && o.scale >= 0.1 && o.scale <= 3) out.scale = o.scale; else bad('The scale must be between 0.1 and 3.');
  }
  if (o.bench !== undefined) {
    const b = {};
    if (!isObj(o.bench)) bad('Currencies must be a list by name.');
    else Object.keys(o.bench).forEach(k => {
      const v = o.bench[k];
      if (!has(PR.BENCH, k)) return bad('Unknown currency: ' + k + '.');
      if (!(Array.isArray(v) && v.length === 2 && Number.isSafeInteger(v[0]) && v[0] >= 1 && v[0] <= 1e9 && twoPlaces(v[1]) && v[1] >= 0.01 && v[1] <= 1000))
        return bad(k + ': a pack is a whole number of the currency (1 to 1,000,000,000) for $0.01 to $1,000.');
      b[k] = [v[0], v[1]];
    });
    if (Object.keys(b).length) out.bench = b;
  }
  if (o.rows !== undefined) {
    const rows = {};
    if (!isObj(o.rows)) bad('Rows must be a list by game:slot.');
    else Object.keys(o.rows).forEach(k => {
      const a = o.rows[k];
      if (!has(ROW, k)) return bad('Unknown price row: ' + k + '.');
      if (!(Array.isArray(a) && a.length === 5 && a.every((x, i) => twoPlaces(x) && x > 0 && x <= 1e9 && (!i || x >= a[i - 1]))))
        return bad(k + ': five amounts above zero (at most two decimals) that never go down from common to legendary.');
      rows[k] = a.slice();
    });
    if (Object.keys(rows).length) out.rows = rows;
  }
  if (o.usd !== undefined) {
    const usd = {};
    if (!isObj(o.usd)) bad('Prices must be a list by item.');
    else Object.keys(o.usd).forEach(k => {
      const v = o.usd[k];
      let m;
      if ((m = /^item:(.{1,80})$/.exec(k))) {
        if (!has(ITEMS, m[1]) || ITEMS[m[1]][3]) return bad('Unknown item, or one that is never sold: ' + m[1] + '.');
        if (!onLadder(v)) return bad(m[1] + ': $' + v + ' is not a store price.');
      } else if ((m = /^pr:([a-z0-9-]{1,40}):([a-z0-9]{1,16})$/.exec(k))) {
        if (!has(PRODUCTS, m[1]) || !has(PRODUCTS[m[1]], m[2])) return bad('Unknown product: ' + m[1] + ':' + m[2] + '.');
        if (!onLadder(v)) return bad(m[1] + ':' + m[2] + ': $' + v + ' is not a store price.');
      } else if ((m = /^ty:([a-z0-9]{1,16})(?::([a-z0-9]{1,16}))?$/.exec(k))) {
        const ok = m[2] ? has(TY.PASSES, m[1]) && has(TY.PASSES[m[1]], m[2]) : has(TY.PRODUCTS, m[1]);
        if (!ok) return bad('Unknown tycoon ' + (m[2] ? 'pass: ' + m[1] + ':' + m[2] : 'product: ' + m[1]) + '.');
        if (!(twoPlaces(v) && v >= 0.01 && v <= 200 && usdToMangos(v) <= 17000)) return bad(k.slice(3) + ': a tycoon price is $0.01 to $200 (whole cents).');
      } else return bad('Unknown price: ' + k + '.');
      usd[k] = v;
    });
    if (Object.keys(usd).length) out.usd = usd;
  }
  return out;
}

// ---------- The admin key's signature ----------
let pubJwk = ADMIN_PUB, pubKey = null;
// For the server tests only: check signatures against another key (the admin key's private half is never in the repo).
export function _useAdminKey(jwk) { pubJwk = jwk || ADMIN_PUB; pubKey = null; }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
// true when sig (base64, as the admin page's crypto.subtle.sign gives it) is the admin key's ECDSA P-256 signature of r.
export async function signedBy(r, sig) {
  if (typeof r !== 'string' || typeof sig !== 'string' || !r || r.length > R_MAX || sig.length > 200 || !/^[A-Za-z0-9+/]+={0,2}$/.test(sig)) return false;
  try {
    if (!pubKey) pubKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pubJwk.x, y: pubJwk.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, unb64(sig), new TextEncoder().encode(r));
  } catch (e) { return false; }
}

// ---------- Firestore ----------
const headers = async (env, f) => ({ Authorization: 'Bearer ' + await googleToken(env, f), 'Content-Type': 'application/json' });
const strOf = (fl, k) => (fl && fl[k] && typeof fl[k].stringValue === 'string' ? fl[k].stringValue : '');
const intOf = (fl, k) => { const v = fl && fl[k] && Number(fl[k].integerValue); return Number.isSafeInteger(v) ? v : 0; };
const fromFields = (fl) => ({ r: strOf(fl, 'r'), sig: strOf(fl, 'sig'), t: intOf(fl, 't') });
async function readDoc(env, f, p, tx) {
  const r = await f(FS + '/' + p + (tx ? '?transaction=' + encodeURIComponent(tx) : ''), { headers: await headers(env, f) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Firestore error ' + r.status);
  return fromFields((await r.json()).fields);
}
// A stored change, checked: { O (null: the code's prices), t (0 when there is none or it doesn't check) }.
async function opened(d) {
  if (!d || !d.r || !(await signedBy(d.r, d.sig))) return { O: null, t: 0 };
  let O = null;
  try { O = normalize(JSON.parse(d.r), false); } catch (e) { O = null; }
  return O ? { O, t: O.t } : { O: null, t: 0 };
}

let cache = null, cacheAt = 0, loading = null;
// The changes in force (null: the code's prices), read again at most every CACHE_MS. Throws when Firestore can't be read,
// so nothing is sold at a price that may be out of date (the wallet then answers 503 busy).
export async function livePrices(env, fetchFn) {
  if (cache && Date.now() - cacheAt < CACHE_MS) return cache.O;
  if (!loading) loading = readDoc(env, fetchFn || fetch, 'prices/live').then(opened).then(x => { cache = x; cacheAt = Date.now(); loading = null; return x; }, e => { loading = null; throw e; });
  return (await loading).O;
}
// What livePrices last read on this instance (for the wallet's view, after livePrices).
export function currentPrices() { return cache ? cache.O : null; }
export function resetPricesCache() { cache = null; cacheAt = 0; loading = null; }

// GET /api/prices: the change in force, read fresh, and with log the last LOG_MAX saves (newest first).
export async function pricesGet(env, withLog, fetchFn) {
  const f = fetchFn || fetch;
  const cur = await opened(await readDoc(env, f, 'prices/live'));
  cache = cur; cacheAt = Date.now();
  const out = { prices: cur.O, t: cur.t, now: Date.now() };
  if (withLog) {
    const r = await f(FS + '/prices_log?pageSize=' + LOG_MAX + '&orderBy=' + encodeURIComponent('t desc'), { headers: await headers(env, f) });
    if (!r.ok) throw new Error('Firestore error ' + r.status);
    out.log = [];
    for (const d of ((await r.json()).documents || [])) { const x = await opened(fromFields(d.fields)); if (x.O) out.log.push({ t: x.t, prices: x.O }); }
  }
  return out;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
// POST /api/prices { r, sig, base }: saves a change signed with the admin key. The change in force is read and replaced in
// one transaction, so of two saves at once only the newer can win. base (optional): the t of the change the admin started
// from (0: the code's prices); when another save has come in since, nothing is saved (409 stale), so one owner's save
// never quietly undoes the other's. -> { ok, t, prices }
export async function pricesSave(env, body, fetchFn) {
  const f = fetchFn || fetch, r = body && body.r, sig = body && body.sig, base = body && body.base;
  if (typeof r !== 'string' || typeof sig !== 'string') throw new PErr(400, 'bad', 'Bad request.');
  if (base !== undefined && !(Number.isSafeInteger(base) && base >= 0)) throw new PErr(400, 'bad', 'Bad request.');
  if (r.length > R_MAX) throw new PErr(413, 'big', 'That’s too many changes for one save.');
  if (!(await signedBy(r, sig))) throw new PErr(403, 'signature', 'That isn’t signed with the admin key. Unlock the admin page again.');
  let o; try { o = JSON.parse(r); } catch (e) { throw new PErr(400, 'bad', 'Bad request.'); }
  const O = normalize(o, true);
  if (!(Math.abs(O.t - Date.now()) <= SKEW)) throw new PErr(409, 'clock', 'That was signed more than 10 minutes away from the server’s time. Reload the Pricing tab and save again.');
  const doc = (p, isNew) => { const w = { update: { name: DOCS + '/' + p, fields: { r: { stringValue: r }, sig: { stringValue: sig }, t: { integerValue: String(O.t) } } } }; if (isNew) w.currentDocument = { exists: false }; return w; };
  for (let i = 0; i < 6; i++) {
    const h = await headers(env, f);
    const b = await f(FS + ':beginTransaction', { method: 'POST', headers: h, body: JSON.stringify({ options: { readWrite: {} } }) });
    if (!b.ok) throw new Error('Firestore error ' + b.status);
    const tx = (await b.json()).transaction;
    let cur;
    try { cur = await opened(await readDoc(env, f, 'prices/live', tx)); }
    catch (e) { await f(FS + ':rollback', { method: 'POST', headers: h, body: JSON.stringify({ transaction: tx }) }).catch(() => {}); throw e; }
    if (O.t <= cur.t || (base !== undefined && base !== cur.t)) {
      await f(FS + ':rollback', { method: 'POST', headers: h, body: JSON.stringify({ transaction: tx }) }).catch(() => {});
      throw new PErr(409, 'stale', 'Other price changes were saved after you opened this tab. Reload it to see them, then make your change again.');
    }
    const c = await f(FS + ':commit', { method: 'POST', headers: h, body: JSON.stringify({ transaction: tx, writes: [doc('prices/live'), doc('prices_log/' + O.t, true)] }) });
    if (c.ok) { cache = { O, t: O.t }; cacheAt = Date.now(); return { ok: true, t: O.t, prices: O }; }
    const text = await c.text();
    if (c.status === 409 || c.status === 503 || (c.status === 400 && /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(text))) { await sleep(20 + Math.random() * 60 * (i + 1)); continue; }
    throw new Error('Firestore error ' + c.status + ' ' + text.slice(0, 200));
  }
  throw new PErr(503, 'busy', 'Couldn’t save just now. Try again in a moment.');
}
