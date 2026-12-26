/*
 * Passes: things a player buys once, straight with money (no emeralds), such as unlimited play in one game. Sold by
 * /api/checkout, given by the Stripe webhook as an ordinary item (functions/_wallet.js creditItem: entitlements/{uid}.items,
 * one orders/{session id} row per payment, taken back by a full refund or a chargeback), and read back with /api/owned.
 *
 * The price is written here and sent to Stripe with each Checkout, so nothing has to be made in the Stripe dashboard.
 *
 *   open   false: only captains can buy it (the preview: ?unlimited=preview in the game). true: every player, and only
 *          while Cloudflare holds a live Stripe key (mayPay in functions/_wallet.js: a test card is free).
 *          Each pass has a second switch in its game's own page. Flip both in the same commit
 *          (e63334287a3deaa3/shop/tests/pass.test.mjs fails while they disagree):
 *            deepword_unlimited   OPEN at the top of e63334287a3deaa3/deepword/pass.js
 *   cents  the price in US cents. The game shows its own copy (PRICE in the same file; the same test compares them).
 *   about  what it is, on Stripe's page. aboutEs: the same in Spanish.
 * A pass's key is its sku for good: it is what players' accounts hold. Never rename one.
 */
export const PASSES = {
  deepword_unlimited: { name: 'Deepword Unlimited', about: 'Unlimited practice dives and past Daily Dives in Deepword, on your Google account.', aboutEs: 'Buceos de práctica sin límite y Buceos diarios anteriores en Deepword, en tu cuenta de Google.', cents: 399, currency: 'usd', open: false }
};
export function passOf(sku) { return Object.prototype.hasOwnProperty.call(PASSES, sku) ? PASSES[sku] : null; }
