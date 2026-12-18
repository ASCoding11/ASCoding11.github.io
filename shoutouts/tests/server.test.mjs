// College Shoutouts' server side (functions/_shoutouts.js), run in node with fetch faked (the shop's test fakes): no real
// Firestore or Google is ever called. Run from the repo root:   node shoutouts/tests/server.test.mjs
import assert from 'node:assert/strict';
import { makeKeys, fakeFirestore, fakeFetch, fakeStripe, plain } from '../../e63334287a3deaa3/shop/tests/fakes.mjs';
import * as route from '../../functions/api/shoutouts/[action].js';
import { fields, leaks } from '../../functions/_shoutouts.js';

const keys = await makeKeys();
const env = { FIREBASE_SERVICE_ACCOUNT: keys.serviceAccount, SHOUTOUT_ADMINS: 'owner@example.invalid' };
const fs = fakeFirestore();
// The shared fake has no :runQuery; add the one kind this file asks for (one EQUAL filter on one field).
const handle = fs.handle;
fs.handle = async (url, opts) => {
  if (String(url).endsWith(':runQuery')) {
    const q = JSON.parse(opts.body).structuredQuery, col = q.from[0].collectionId, ff = q.where.fieldFilter;
    const want = plain({ v: ff.value }).v;
    const out = [...fs.docs.entries()].filter(([k, d]) => k.startsWith(col + '/') && plain(d.fields)[ff.field.fieldPath] === want)
      .slice(0, q.limit).map(([k, d]) => ({ document: { name: 'projects/rumblekarts/databases/(default)/documents/' + k, fields: d.fields } }));
    return new Response(JSON.stringify(out.length ? out : [{ readTime: 'x' }]), { status: 200 });
  }
  return handle(url, opts);
};
globalThis.fetch = (u, o) => fakeFetch(keys, fs, fakeStripe({}))(u, o);

async function call(action, body, as) {
  const h = { Origin: 'https://ascoding11.com' };
  if (as) h.Authorization = 'Bearer ' + await keys.token(as);
  if (body) h['Content-Type'] = 'application/json';
  const r = await route.onRequest({ request: new Request('https://ascoding11.com/api/shoutouts/' + action, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }), env, params: { action } });
  return { status: r.status, data: await r.json() };
}
const YEAR = new Date().getUTCFullYear();
const good = { name: 'Maya', college: 'University of Michigan', kind: 'committed', year: YEAR + 1, msg: 'Go Blue!' };

// Reading is open; writing needs a Google sign-in.
assert.deepEqual((await call('list')).data.shoutouts, []);
assert.equal((await call('create', good)).status, 401);

// Posting, then seeing it on the wall.
let r = await call('create', good, 'alice');
assert.equal(r.status, 200, JSON.stringify(r.data));
const id = r.data.shoutout.id;
r = await call('list', null, 'alice');
assert.equal(r.data.shoutouts.length, 1);
assert.equal(r.data.shoutouts[0].college, 'University of Michigan');
assert.equal(r.data.shoutouts[0].mine, true);
assert.equal((await call('list', null, 'bob')).data.shoutouts[0].mine, false);
assert.ok(!('uid' in r.data.shoutouts[0]), 'the poster’s account id is never shown');

// Bad posts are refused.
for (const bad of [{ kind: 'rejected' }, { college: '' }, { name: '' }, { year: YEAR + 9 }, { msg: 'text me 555 123 4567' }, { msg: 'see insta.com/me' }, { name: 'shit head' }, { college: 'F.U.C.K U' }]) {
  r = await call('create', Object.assign({}, good, bad), 'alice');
  assert.equal(r.status, 400, JSON.stringify(bad) + ' ' + JSON.stringify(r.data));
}
assert.equal(leaks('Go Blue!'), false);
assert.equal(fields(good).college, 'University of Michigan');

// A cheer counts once per account.
r = await call('cheer', { id }, 'bob'); assert.equal(r.data.cheers, 1);
r = await call('cheer', { id }, 'bob'); assert.equal(r.data.cheers, 1);
r = await call('cheer', { id }, 'carol'); assert.equal(r.data.cheers, 2);
r = await call('list', null, 'bob'); assert.equal(r.data.shoutouts[0].cheered, true);
r = await call('list', null, 'dave'); assert.equal(r.data.shoutouts[0].cheered, false);

// Only the poster (or an owner) can take it down; three reports hide it.
assert.equal((await call('remove', { id }, 'bob')).status, 403);
assert.equal((await call('report', { id }, 'alice')).status, 400, 'can’t report your own');
for (const u of ['bob', 'bob', 'carol']) assert.equal((await call('report', { id }, u)).status, 200);
assert.equal((await call('list')).data.shoutouts.length, 1, 'two different reporters: still up');
await call('report', { id }, 'dave');
assert.equal((await call('list')).data.shoutouts.length, 0, 'three reporters: hidden');

const id2 = (await call('create', good, 'alice')).data.shoutout.id;
assert.equal((await call('remove', { id: id2 }, 'alice')).status, 200);
const id3 = (await call('create', good, 'alice')).data.shoutout.id;
assert.equal((await call('remove', { id: id3 }, 'owner')).status, 200, 'an owner can take any shoutout down');
assert.equal((await call('list')).data.shoutouts.length, 0);

// Five up at once at most.
for (let i = 0; i < 5; i++) assert.equal((await call('create', good, 'erin')).status, 200);
assert.equal((await call('create', good, 'erin')).status, 400);

// CORS for the github.io address.
const o = await route.onRequest({ request: new Request('https://ascoding11.com/api/shoutouts/list', { method: 'OPTIONS', headers: { Origin: 'https://ascoding11.github.io' } }), env, params: { action: 'list' } });
assert.equal(o.headers.get('Access-Control-Allow-Origin'), 'https://ascoding11.github.io');

console.log('College Shoutouts server tests passed');
