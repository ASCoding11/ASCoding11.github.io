// POST /api/checkout  { sku, back, lang }  with "Authorization: Bearer <Firebase ID token>" from a Google sign-in.
// Starts a Stripe-hosted Checkout for one item and returns { url } to send the player to. The item is the active
// Stripe price whose lookup key is the sku; back is the page to return to (on one of the site's own addresses).
// The six emerald packs (emeralds_7 … emeralds_4000, functions/_catalog.js) are consumables: bought as often as
// wanted, only while the wallet is open to this player (functions/_wallet.js allowed()), and only when the Stripe
// price's amount and currency match the pack exactly. The webhook credits them; the return address also carries
// the Checkout session id (session=cs_…) so the shop can tell when the emeralds have arrived.
// Nothing at all is sold while the shop is closed (allowed()) or, with a Stripe test key, to anyone but a captain
// (mayPay()): a test card is free, and what it bought would still be there when real payments open.
// A pass (functions/_passes.js, e.g. deepword_unlimited) has its own switch, apart from the shop's, and its price is written
// there and sent with the Checkout, so it needs no price in Stripe.
// A pass or an item is bought once, so a player has one payment page for it at a time (onePage below): asking again goes
// back to the page that is still open, and two tabs can't both be paid.
import { cors, json, allowedOrigin, googleUser, stripe, payFailed, readBody, underLimit, SKU_RE } from '../_lib.js';
import { CATALOG, allowed, isCaptain, mayPay, buying, setBuying, givenBack } from '../_wallet.js';
import { passOf } from '../_passes.js';

// Shown on Stripe's page above the Pay button (custom_text.submit, plain text, Stripe allows up to 1,200 characters).
// All sales are final: the site never offers a refund; a refund the owners make by hand in Stripe, or a chargeback,
// takes the emeralds back (stripe-webhook.js). Players who need help use Payment help in the shop.
export const FINAL_TEXT = 'All sales are final. No refunds. Need help with a payment? Use Payment help in the Back Room shop. Terms: ascoding11.com/terms';
// The same for a pass, whose buyers may not have the shop (it can be closed while a pass is on sale).
export const PASS_TEXT = 'Paid once, not a subscription. All sales are final. No refunds. Need help with a payment? Write to us on the Contact page at ascoding11.com/contact. Terms: ascoding11.com/terms';
// The same two for a player whose site is in Spanish (the page sends lang: 'es'); Stripe's own words follow with locale.
// Everybody else gets Stripe's page in their browser's language, as Stripe does by itself.
export const FINAL_TEXT_ES = 'Todas las ventas son definitivas. No hay reembolsos. ¿Problemas con un pago? Usa Ayuda con un pago en la tienda del Back Room. Términos (en inglés): ascoding11.com/terms';
export const PASS_TEXT_ES = 'Un solo pago, no es una suscripción. Todas las ventas son definitivas. No hay reembolsos. ¿Problemas con un pago? Escríbenos en la página de contacto: ascoding11.com/contact. Términos (en inglés): ascoding11.com/terms';

class Stop extends Error { constructor(more, message) { super(message); this.more = more; } }
const owns = () => new Stop({ owned: true }, 'You already own this.');
const paidFor = () => new Stop({ reason: 'paid' }, 'You’ve already paid for this. It can take a minute to show up here.');
const expire = (env, id) => stripe(env, 'POST', 'checkout/sessions/' + id + '/expire');

// The one payment page this player has for this pass or item -> its address. terms is everything the page was made with
// (price, return page and Spanish): the page still open is used again when they are the same, and closed for a new one when not.
// If Stripe can't say how the last page stands, this stops (the player tries again): another page could charge them twice.
async function onePage(env, uid, sku, terms, make) {
  const now = await buying(env, uid, sku);
  if (now.owned) throw owns();
  if (now.page) {
    let was = await stripe(env, 'GET', 'checkout/sessions/' + now.page.id).catch(e => { if (e.status === 404) return null; throw e; });
    if (was && was.status === 'open') {
      if (now.page.terms === terms && was.url) return was.url;
      was = await expire(env, was.id).catch(() => stripe(env, 'GET', 'checkout/sessions/' + now.page.id));   // can't be closed: paid this very moment?
      if (was.status === 'open') throw new Error('page still open');
    }
    // Paid, and the webhook is on its way. (Unless that payment was given back since, or never came through.)
    if (was && was.status === 'complete' && !(await givenBack(env, was.id)) && !(await payFailed(env, was))) throw paidFor();
  }
  const mine = await make();
  let kept;
  try { kept = await setBuying(env, uid, sku, now.page ? now.page.id : '', { id: mine.id, terms }); }
  catch (e) { await expire(env, mine.id).catch(() => {}); throw e; }   // not remembered, so not offered
  if (kept.ok) return mine.url;
  await expire(env, mine.id).catch(() => {});   // asked twice at once: the first page kept is the one both get
  if (kept.owned) throw owns();
  const other = await stripe(env, 'GET', 'checkout/sessions/' + kept.page.id);
  if (other.status === 'open' && other.url) return other.url;
  if (other.status === 'complete') throw paidFor();
  throw new Error('page gone');
}

export const onRequestOptions = ({ request, env }) => new Response(null, { status: 204, headers: cors(request, env) });

export async function onRequestPost({ request, env }) {
  const h = cors(request, env);
  let user;
  try { user = await googleUser(request); } catch (e) { return json({ error: 'Couldn’t check your sign-in. Try again in a minute.', reason: 'server' }, 502, h); }
  if (!user) return json({ error: 'Sign in with Google to buy items.' }, 401, h);
  const closed = () => json({ error: 'The shop isn’t open yet.', reason: 'closed' }, 403, h);
  if (!mayPay(env, user.uid)) return closed();
  if (!underLimit('c:' + user.uid, 15)) return json({ error: 'That’s a lot of clicks. Wait a minute and try again.', reason: 'slow' }, 429, h);
  const raw = await readBody(request, 4096);
  if (raw === null) return json({ error: 'Bad request.' }, 413, h);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: 'Bad request.' }, 400, h); }
  if (!body || typeof body !== 'object') return json({ error: 'Bad request.' }, 400, h);
  const sku = String(body.sku || '');
  const pass = passOf(sku);
  if (pass ? !pass.open && !isCaptain(user.uid) : !allowed(user.uid)) return closed();
  if (!SKU_RE.test(sku)) return json({ error: 'Unknown item.' }, 400, h);
  let back;
  try { back = new URL(String(body.back || '')); } catch (e) { return json({ error: 'Bad return page.' }, 400, h); }
  if (!allowedOrigin(back.origin, env)) return json({ error: 'Bad return page.' }, 400, h);
  back.hash = '';
  const es = body.lang === 'es', locale = es ? 'es-419' : undefined;   // Latin American Spanish, like the site's

  const E = Object.prototype.hasOwnProperty.call(CATALOG.EMERALDS, sku) ? CATALOG.EMERALDS[sku] : null;
  if (E) {
    try {
      const prices = await stripe(env, 'GET', 'prices', { lookup_keys: [sku], active: 'true' });
      const price = prices.data && prices.data[0];
      if (!price) return json({ error: 'Unknown item.' }, 404, h);
      if (price.unit_amount !== E.cents || String(price.currency || '').toLowerCase() !== E.currency || (price.type && price.type !== 'one_time'))
        return json({ error: 'This pack isn’t set up right yet.', reason: 'price' }, 409, h);
      const ret = (k) => { const u = new URL(back); u.searchParams.set('purchase', k); u.searchParams.set('sku', sku); return u.toString() + (k === 'success' ? '&session={CHECKOUT_SESSION_ID}' : ''); };
      const session = await stripe(env, 'POST', 'checkout/sessions', {
        mode: 'payment',
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: user.uid,
        customer_email: user.email || undefined,
        metadata: { uid: user.uid, sku, kind: 'emeralds' },
        payment_intent_data: { metadata: { uid: user.uid, sku, kind: 'emeralds' } },
        locale,
        custom_text: { submit: { message: es ? FINAL_TEXT_ES : FINAL_TEXT } },
        success_url: ret('success'),
        cancel_url: ret('cancel')
      });
      return json({ url: session.url }, 200, h);
    } catch (e) {
      return json({ error: 'Couldn’t start checkout. Try again in a minute.' }, 502, h);
    }
  }

  try {
    let line, price = null;
    if (pass) line = { price_data: { currency: pass.currency, unit_amount: pass.cents, product_data: { name: pass.name, description: es ? pass.aboutEs : pass.about } }, quantity: 1 };
    else {
      const prices = await stripe(env, 'GET', 'prices', { lookup_keys: [sku], active: 'true' });
      price = prices.data && prices.data[0];
      if (!price) return json({ error: 'Unknown item.' }, 404, h);
      line = { price: price.id, quantity: 1 };
    }
    const ret = (k) => { const u = new URL(back); u.searchParams.set('purchase', k); u.searchParams.set('sku', sku); return u.toString(); };
    const terms = [price ? price.id : pass.currency + pass.cents, back, ...(es ? ['es'] : [])].join(' ');
    const url = await onePage(env, user.uid, sku, terms, () => stripe(env, 'POST', 'checkout/sessions', {
      mode: 'payment',
      line_items: [line],
      client_reference_id: user.uid,
      customer_email: user.email || undefined,
      metadata: { uid: user.uid, sku },
      payment_intent_data: { metadata: { uid: user.uid, sku } },
      locale,
      custom_text: { submit: { message: pass ? (es ? PASS_TEXT_ES : PASS_TEXT) : es ? FINAL_TEXT_ES : FINAL_TEXT } },
      success_url: ret('success'),
      cancel_url: ret('cancel')
    }));
    return json({ url }, 200, h);
  } catch (e) {
    if (e instanceof Stop) return json({ error: e.message, ...e.more }, 409, h);
    return json({ error: 'Couldn’t start checkout. Try again in a minute.' }, 502, h);
  }
}
