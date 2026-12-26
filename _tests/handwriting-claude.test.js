// "Read with Claude" in the Handwriting Typewriter (functions/api/handwriting.js), with stand-ins for Claude and Firestore:
// what it refuses, that the limits hold, and that nothing is sent to Claude when it shouldn't be.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), { generateKeyPairSync } = require('node:crypto'), { pathToFileURL } = require('node:url');
const { ROOT } = require('./lib.js');
const load = f => import(pathToFileURL(path.join(ROOT, 'functions', f)).href);
const pem = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' });
const ENV = { ANTHROPIC_API_KEY: 'test-key', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b.c', private_key: pem }) };
const JPEG = '/9j/' + 'A'.repeat(400);
let sent, counts, reply, broken;
const answer = (d, status) => new Response(JSON.stringify(d), { status: status || 200 });
global.fetch = async (url, o) => {
  url = String(url);
  if (url.includes('oauth2')) return answer({ access_token: 't', expires_in: 3600 });
  if (url.endsWith(':commit')) { if (broken) return answer({}, 500); const f = JSON.parse(o.body).writes[0].transform.fieldTransforms[0].fieldPath; counts[f] = (counts[f] || 0) + 1; return answer({ writeResults: [{ transformResults: [{ integerValue: String(counts[f]) }] }] }); }
  if (url.startsWith('https://firestore')) return answer({});
  if (url.startsWith('https://api.anthropic.com/')) { sent.push({ headers: o.headers, body: JSON.parse(o.body) }); return reply; }
  throw new Error('unexpected request: ' + url);
};
const said = (text, stop) => answer({ stop_reason: stop || 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] });
async function post(o) {
  o = o || {}; const m = await load('api/handwriting.js'), lib = await load('_lib.js'); if (!o.keep) lib.resetLimits();
  const r = await m.onRequestPost({ env: o.env || ENV, request: new Request('https://ascoding11.com/api/handwriting', { method: 'POST', headers: { Origin: o.origin || 'https://ascoding11.com', 'CF-Connecting-IP': o.ip || '1.2.3.4' }, body: 'body' in o ? o.body : JSON.stringify({ image: JPEG }) }) });
  return { status: r.status, ...(await r.json()) };
}
test.beforeEach(() => { sent = []; counts = {}; broken = false; reply = said('Dear Priya,\nthank you'); });

test('reads a photo and never sends the key back', async () => {
  const r = await post(); assert.deepEqual(r, { status: 200, text: 'Dear Priya,\nthank you' });
  assert.equal(sent.length, 1); assert.equal(sent[0].body.messages[0].content[0].source.data, JPEG); assert.equal(sent[0].headers['x-api-key'], 'test-key');
});
test('is off without a key, or with a daily limit of 0', async () => {
  const m = await load('api/handwriting.js'), get = async env => (await m.onRequestGet({ env, request: new Request('https://ascoding11.com/api/handwriting') })).json();
  assert.deepEqual(await get(ENV), { on: true }); assert.deepEqual(await get({}), { on: false }); assert.deepEqual(await get({ ...ENV, HANDWRITING_DAILY: '0' }), { on: false });
  assert.equal((await post({ env: { ...ENV, ANTHROPIC_API_KEY: '' } })).status, 503); assert.equal(sent.length, 0);
});
test('refuses other sites, and anything that is not a JPEG', async () => {
  assert.equal((await post({ origin: 'https://example.com' })).status, 403);
  for (const body of ['', 'null', '{}', '{"image":5}', '{"image":"aGVsbG8="}', JSON.stringify({ image: JPEG + '<' }), JSON.stringify({ image: '/9j/' + 'A'.repeat(3e6) })]) assert.equal((await post({ body })).status, 400, body.slice(0, 40));
  assert.equal(sent.length, 0); assert.deepEqual(counts, {});
});
test('one visitor stops at their own limit without using up everyone else\'s', async () => {
  const { EACH } = await load('api/handwriting.js'); let ok = 0;
  for (let i = 0; i < EACH + 5; i++) { reply = said('hi'); if ((await post()).status === 200) ok++; }
  assert.equal(ok, EACH); assert.equal(sent.length, EACH); assert.equal(counts.all, EACH);
  reply = said('hi'); assert.equal((await post({ ip: '5.6.7.8' })).status, 200);
  assert.ok(!Object.keys(counts).some(k => k.includes('1.2.3.4')), 'the internet address itself is never stored');
});
test('the whole site stops at the daily limit', async () => {
  let ok = 0; for (let i = 0; i < 6; i++) { reply = said('hi'); if ((await post({ ip: '9.9.9.' + i, env: { ...ENV, HANDWRITING_DAILY: '3' } })).status === 200) ok++; }
  assert.equal(ok, 3); assert.equal(sent.length, 3);
});
test('sends nothing when it can\'t count', async () => { broken = true; assert.equal((await post()).status, 502); assert.equal(sent.length, 0); });
test('a burst from one address is slowed', async () => {
  const s = []; for (let i = 0; i < 6; i++) { reply = said('hi'); s.push((await post({ keep: i > 0, ip: '7.7.7.7' })).status); } assert.deepEqual(s, [200, 200, 200, 200, 429, 429]);
});
test('no writing, too much writing, a refusal and an error each get a plain message', async () => {
  for (const [r, status] of [[said('NONE'), 422], [said('half a pa', 'max_tokens'), 422], [said('', 'refusal'), 422], [answer({ error: { type: 'authentication_error', message: 'secret detail' } }, 401), 502]]) { reply = r; const a = await post(); assert.equal(a.status, status); assert.ok(a.error && !a.text && !/secret/.test(a.error)); }
});
