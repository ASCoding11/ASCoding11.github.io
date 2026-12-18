/*
 * College Shoutouts' server side (the page is shoutouts/index.html; the home page shows the newest few). Runs on
 * Cloudflare at https://ascoding11.com/api/shoutouts/<action> (functions/api/shoutouts/[action].js), with the shop's
 * FIREBASE_SERVICE_ACCOUNT secret (functions/_lib.js). Posting needs a Google sign-in; reading doesn't.
 *
 *   collegeShoutouts/{id}       uid, name, college, kind (committed | admitted | early | waitlist), year, msg,
 *                               cheers, reports, status (live | hidden | removed), created
 *   collegeCheers/{id}_{hash}   one row per account per shoutout, so a 🎉 counts once
 *   collegeReports/{id}_{hash}  one row per account per shoutout; HIDE_AT_REPORTS reports hide it
 *
 * Only this file reads and writes those collections (the service account skips the security rules), so no Firestore
 * rules change. Names, colleges and messages go through the same rude-word filter as players' names (_wallet.js), and
 * messages can't hold links, emails or phone numbers. Owners (SHOUTOUT_ADMINS or MARKET_ADMINS in Cloudflare, comma-
 * separated emails) can take any shoutout down.
 */
import { DOCS, FS, googleToken, googleUser, json, cors } from './_lib.js';
import { nameClean, cleanText } from './_wallet.js';

export const KINDS = ['committed', 'admitted', 'early', 'waitlist'];
const MAX_MINE = 5, HIDE_AT_REPORTS = 3, LIST_MAX = 300;
const MAX = { name: 40, college: 70, msg: 160 };
class Err extends Error { constructor(status, message) { super(message); this.status = status; } }

// ---------- Firestore (service account) ----------
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  return { stringValue: String(v) };
}
function encFields(o) { const f = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) f[k] = enc(v); return f; }
function dec(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  return null;
}
function toDoc(d) { const o = {}; for (const [k, v] of Object.entries(d.fields || {})) o[k] = dec(v); return { id: d.name.split('/').pop(), data: o, at: d.updateTime }; }
async function fsCall(env, path, body) {
  return fetch(FS + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: 'Bearer ' + await googleToken(env, fetch), 'Content-Type': 'application/json' } });
}
async function getDoc(env, coll, id) {
  const r = await fsCall(env, '/' + coll + '/' + encodeURIComponent(id));
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Firestore error ' + r.status);
  return toDoc(await r.json());
}
// One equality filter on one field, so Firestore's automatic indexes are enough; sorting is done here.
async function find(env, field, value, limit) {
  const r = await fsCall(env, ':runQuery', { structuredQuery: { from: [{ collectionId: 'collegeShoutouts' }], limit: limit || LIST_MAX,
    where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: enc(value) } } } });
  if (!r.ok) throw new Error('Firestore error ' + r.status);
  return (await r.json()).filter(x => x.document).map(x => toDoc(x.document));
}
function put(coll, id, data, opts) {
  opts = opts || {};
  const w = { update: { name: DOCS + '/' + coll + '/' + id, fields: encFields(data) } };
  if (opts.merge) w.updateMask = { fieldPaths: Object.keys(data) };
  if (opts.create) w.currentDocument = { exists: false }; else if (opts.at) w.currentDocument = { updateTime: opts.at };
  return w;
}
// False when a row already exists or changed under us.
async function commit(env, writes) {
  const r = await fsCall(env, ':commit', { writes });
  if (r.ok) return true;
  const t = await r.text();
  if (r.status === 409 || r.status === 404 || /FAILED_PRECONDITION|ALREADY_EXISTS/.test(t)) return false;
  throw new Error('Firestore error ' + r.status);
}

// ---------- checks ----------
function newId() { const a = crypto.getRandomValues(new Uint8Array(15)); let s = ''; for (const b of a) s += 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]; return s; }
const ID_RE = /^[a-z0-9]{6,40}$/;
async function rowId(id, uid) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id + ':' + uid)));
  return id + '_' + [...d.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export function leaks(s) { return /@|https?:|www\.|\.(com|net|org|io|me|gg|edu)\b/i.test(s) || /(?:\d[\s().+-]*){7,}/.test(s); }
// A rude word anywhere in a field is masked (or the field refused, for the worst ones), like players' names.
function clean(v, max, what) {
  const s = cleanText(v, max);
  const c = nameClean(s);
  if (c !== s) throw new Err(400, 'Keep it friendly: that ' + what + ' has a word we don’t allow.');
  return s;
}
export function fields(body, now) {
  const year = Math.round(Number(body.year));
  const thisYear = new Date(now || Date.now()).getUTCFullYear();
  const f = {
    name: clean(body.name, MAX.name, 'name'),
    college: clean(body.college, MAX.college, 'college'),
    kind: String(body.kind || ''),
    year: year,
    msg: clean(body.msg, MAX.msg, 'message'),
  };
  if (f.name.length < 1) throw new Err(400, 'Add the name to show (a first name is fine).');
  if (f.college.length < 2) throw new Err(400, 'Add the college.');
  if (!KINDS.includes(f.kind)) throw new Err(400, 'Pick committed, admitted, early or waitlisted.');
  if (!(year >= thisYear - 1 && year <= thisYear + 4)) throw new Err(400, 'Pick a class year between ' + (thisYear - 1) + ' and ' + (thisYear + 4) + '.');
  if (leaks(f.name + ' ' + f.college + ' ' + f.msg)) throw new Err(400, 'Leave out links, emails, usernames and phone numbers.');
  return f;
}
function isAdmin(env, user) {
  const list = String((env && (env.SHOUTOUT_ADMINS || env.MARKET_ADMINS)) || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  return !!user && !!user.email && list.includes(user.email.toLowerCase());
}
function view(d, uid) {
  const x = d.data;
  return { id: d.id, name: x.name, college: x.college, kind: x.kind, year: x.year, msg: x.msg || '', cheers: x.cheers || 0, created: x.created, mine: !!uid && x.uid === uid };
}

// ---------- actions ----------
async function list(env, user) {
  const uid = user ? user.uid : '';
  const rows = (await find(env, 'status', 'live')).sort((a, b) => b.data.created - a.data.created);
  const out = { shoutouts: rows.map(d => view(d, uid)), admin: isAdmin(env, user) };
  if (uid) {
    const ids = await Promise.all(rows.map(d => rowId(d.id, uid)));
    if (ids.length) {
      const r = await fsCall(env, ':batchGet', { documents: ids.map(id => DOCS + '/collegeCheers/' + id) });
      if (r.ok) { const had = new Set((await r.json()).filter(x => x.found).map(x => x.found.name.split('/').pop().split('_')[0])); out.shoutouts.forEach(s => { s.cheered = had.has(s.id); }); }
    }
  }
  return out;
}
async function create(env, user, body) {
  const f = fields(body);
  const mine = (await find(env, 'uid', user.uid, 50)).filter(d => d.data.status === 'live');
  if (mine.length >= MAX_MINE) throw new Err(400, 'You have ' + MAX_MINE + ' shoutouts up already. Take one down first.');
  const id = newId(), now = Date.now();
  const d = Object.assign(f, { uid: user.uid, cheers: 0, reports: 0, status: 'live', created: now });
  if (!(await commit(env, [put('collegeShoutouts', id, d, { create: true })]))) throw new Err(409, 'Try again.');
  return { shoutout: view({ id, data: d }, user.uid) };
}
async function live(env, id) {
  if (!ID_RE.test(String(id || ''))) throw new Err(404, 'That shoutout is gone.');
  const d = await getDoc(env, 'collegeShoutouts', id);
  if (!d || d.data.status !== 'live') throw new Err(404, 'That shoutout is gone.');
  return d;
}
async function remove(env, user, body) {
  const d = await live(env, body.id);
  if (d.data.uid !== user.uid && !isAdmin(env, user)) throw new Err(403, 'Only the person who posted it can take it down.');
  if (!(await commit(env, [put('collegeShoutouts', d.id, { status: 'removed' }, { merge: true })]))) throw new Err(409, 'Try again.');
  return { ok: true };
}
// Adds one to a counter, retrying when someone else changed the row at the same moment.
async function bump(env, id, field, extra) {
  for (let i = 0; i < 4; i++) {
    const d = await getDoc(env, 'collegeShoutouts', id);
    if (!d) return null;
    const f = Object.assign({ [field]: (d.data[field] || 0) + 1 }, extra ? extra(d.data) : {});
    if (await commit(env, [put('collegeShoutouts', id, f, { merge: true, at: d.at })])) return f[field];
  }
  return null;
}
async function cheer(env, user, body) {
  const d = await live(env, body.id);
  const fresh = await commit(env, [put('collegeCheers', await rowId(d.id, user.uid), { at: Date.now() }, { create: true })]);
  if (!fresh) return { cheers: d.data.cheers || 0, cheered: true };
  const n = await bump(env, d.id, 'cheers');
  return { cheers: n === null ? (d.data.cheers || 0) + 1 : n, cheered: true };
}
async function report(env, user, body) {
  const d = await live(env, body.id);
  if (d.data.uid === user.uid) throw new Err(400, 'That’s your own shoutout. Use Remove instead.');
  const fresh = await commit(env, [put('collegeReports', await rowId(d.id, user.uid), { id: d.id, uid: user.uid, at: Date.now() }, { create: true })]);
  if (fresh) await bump(env, d.id, 'reports', x => ((x.reports || 0) + 1 >= HIDE_AT_REPORTS ? { status: 'hidden' } : {}));
  return { ok: true };
}

const GETS = { list }, POSTS = { create, remove, cheer, report };
export async function handle(request, env, action) {
  const h = cors(request, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  try {
    const fn = (request.method === 'GET' ? GETS : request.method === 'POST' ? POSTS : {})[action];
    if (!fn) return json({ error: 'Not found.' }, 404, h);
    const user = await googleUser(request);
    if (!user && request.method !== 'GET') return json({ error: 'Sign in with Google first.' }, 401, h);
    let body = null;
    if (request.method === 'POST') {
      const t = await request.text();
      if (t.length > 4000) return json({ error: 'Too long.' }, 400, h);
      try { body = JSON.parse(t); } catch (e) { body = null; }
      if (!body || typeof body !== 'object') return json({ error: 'Bad request.' }, 400, h);
    }
    return json(await fn(env, user, body), 200, h);
  } catch (e) {
    if (e instanceof Err) return json({ error: e.message }, e.status, h);
    return json({ error: 'Something went wrong. Try again in a minute.' }, 502, h);
  }
}
