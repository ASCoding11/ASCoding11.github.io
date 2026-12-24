// The live price changes made on the admin page's Pricing tab. See functions/_prices.js.
// GET  /api/prices          { prices: the changes in force (null: the code's prices), t: when they were saved, now: the
//                           server's clock (the admin page signs in the server's time) }. Public: they are only prices.
// GET  /api/prices?log=1    the same, and log: the last 30 saves, newest first: [{ t, prices }]
// POST /api/prices { r, sig, base }   (a captain's Google sign-in required too: Authorization: Bearer <Firebase ID token>,
//                           so the admin codes alone can't change a price) saves new changes: r is the change (JSON text), sig its signature with the admin
//                           key, base the t of the changes the admin started from (0: none). { ok, t, prices }. Refused:
//                           401 signin, 403 captain, 403 signature, 409 stale (other changes were saved first) or clock, 400 bad (says what is
//                           wrong), 413 big, 429 slow.
import { cors, json, googleUser, readBody, underLimit } from '../_lib.js';
import { isCaptain } from '../_wallet.js';
import { pricesGet, pricesSave, PErr, R_MAX } from '../_prices.js';

const ip = (request) => request.headers.get('CF-Connecting-IP') || 'local';
export const onRequestOptions = ({ request, env }) => new Response(null, { status: 204, headers: cors(request, env) });

export async function onRequestGet({ request, env }) {
  const h = cors(request, env);
  if (!underLimit('pg:' + ip(request), 60)) return json({ error: 'Too many requests. Wait a minute and try again.', reason: 'slow' }, 429, h);
  try { return json(await pricesGet(env, new URL(request.url).searchParams.get('log') === '1'), 200, h); }
  catch (e) { return json({ error: 'Couldn’t read the prices. Try again in a minute.', reason: 'server' }, 502, h); }
}

export async function onRequestPost({ request, env }) {
  const h = cors(request, env);
  if (!underLimit('pp:' + ip(request), 20)) return json({ error: 'Too many saves. Wait a minute and try again.', reason: 'slow' }, 429, h);
  // Two locks: the admin key's signature (pricesSave) and a captain's own Google account. The key's private half is in the
  // public repo, encrypted under the admin codes, so someone could try codes against it offline for as long as they like.
  let user;
  try { user = await googleUser(request); } catch (e) { return json({ error: 'Couldn’t check your sign-in. Try again in a minute.', reason: 'server' }, 502, h); }
  if (!user) return json({ error: 'Saving prices needs your Google sign-in as well.', reason: 'signin' }, 401, h);
  if (!isCaptain(user.uid)) return json({ error: 'Only a captain’s Google account can save prices.', reason: 'captain' }, 403, h);
  // The signed text travels as a JSON string, where escaping can make it up to twice as long.
  const raw = await readBody(request, 2 * R_MAX + 1024);
  if (raw === null) return json({ error: 'That’s too many changes for one save.', reason: 'big' }, 413, h);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: 'Bad request.', reason: 'bad' }, 400, h); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Bad request.', reason: 'bad' }, 400, h);
  try { return json(await pricesSave(env, body), 200, h); }
  catch (e) {
    if (e instanceof PErr) return json({ error: e.message, reason: e.reason }, e.status, h);
    return json({ error: 'Something went wrong. Try again in a minute.', reason: 'server' }, 502, h);
  }
}
