// Signing in with Google from a page with only the top bar: the guest's play time and records on the Leaderboards come along (account.js
// marks them and leaves a note, stats.js or account-nudge.js adds them up). Real scripts, a pretend Google window and database.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { Clock, DB, Device, Tab, G } = require('./devices.js');
const BR = 'e63334287a3deaa3/', LB = 'rooms/lb-all/players/', id = c => c.repeat(28), GUEST = id('a'), ME = id('m'), OTHER = id('z');

function world() {
  const c = new Clock(Date.UTC(2026, 11, 20, 12)), db = new DB(c), d = new Device(c, db), w = { c, db, d, patches: [] };
  w.guest = { uid: GUEST, isAnonymous: true, getIdToken: () => Promise.resolve('tok-' + GUEST) };
  w.me = Object.assign(G(ME, 'Mia'), { getIdToken: () => Promise.resolve('tok-' + ME) });
  // The database's web address, with its two rules: signed in to read, your own entry only to write.
  w.fetch = (url, o) => {
    const m = /\/rooms\/lb-all\/players\/(\w+)\.json\?auth=tok-(\w+)$/.exec(url), ok = v => Promise.resolve({ ok: true, json: () => Promise.resolve(v) });
    if (!m) return ok({});
    if (w.offline) return Promise.reject(new Error('offline'));
    if (w.hangs) return new Promise(() => {});
    if (!o) return ok(db.get(LB + m[1]));
    if (m[1] !== m[2] || o.method !== 'PATCH' || !o.keepalive) return Promise.resolve({ ok: false });
    if (w.sent) w.sent();
    const v = JSON.parse(o.body); if (v.ts && v.ts['.sv'] === 'timestamp') v.ts = c.t;
    w.patches.push(m[1]); db.put(LB + m[1], Object.assign(db.get(LB + m[1]) || {}, v)); return ok(v);
  };
  // A page with the top bar on it. press(): the Sign in button; google(user or error): what the Google window answers. The
  // page hears who is signed in first, then gets the window's answer (soon: the other way round).
  w.page = async () => {
    const t = new Tab(d, { path: '/projects/', firebase: true, party: false, account: false }), app = t.app, auth = app.auth(), wait = [];
    auth.signInWithPopup = () => new Promise((res, rej) => wait.push([res, rej]));
    app.auth = () => auth; app.options.apiKey = ''; t.w.firebase.initializeApp = () => app; t.w.fetch = w.fetch;
    t.w.firebase.auth.GoogleAuthProvider = function () { this.setCustomParameters = () => {}; };
    const bar = t.doc.createElement('div'), find = t.doc.querySelector; t.doc.querySelector = q => q === '.topbar' ? bar : find(q);
    t.load('account/account.js'); t.press = () => t.w.SiteAccount.signIn();
    t.google = async (u, soon) => { const p = wait.shift(); if (!u.uid) return p[1](u); d.signIn(u); if (!soon) await c.adv(20); p[0]({ user: u }); };
    const up = t.w.SiteAccount.boot(); await c.adv(100); await up; return t;
  };
  // Play a game for a while, as whoever is signed in, and send it.
  w.play = async (game, secs, best) => {
    d.set('lbs:v2', Object.assign(JSON.parse(d.get('lbs:v2') || '{}'), { un: { [game]: secs }, b: { [game]: best } }));
    const t = new Tab(d, { path: '/' + BR + game + '/' }); t.w.parent = { Party: t.w.Party, JSON };   // the home page the game is open in, which has the sign-in
    t.load(BR + 'stats.js', { 'data-game': game });
    await c.adv(500); t.w.__lbs.setPub(true); t.w.__lbs.publish(true); await c.adv(3000); t.close(); await c.adv(1000);
  };
  w.entry = u => db.get(LB + u); w.note = () => JSON.parse(d.get('lbs:v2') || '{}').lk || {};
  w.hours = u => { const e = w.entry(u); return e && e.g ? Math.round((e.g.coil || {}).s || 0) : 0; };
  return w;
}
// a guest plays Slither Snake for ten hours, then opens a page with only the top bar
async function guestOnAPage() { const w = world(); w.d.signIn(w.guest); await w.play('coil', 36000, { best: 50 }); w.t = await w.page(); return w; }
async function signIn(w, u, soon) { const p = w.t.press(); await w.c.adv(100); await w.t.google(u || w.me, soon); await p; await w.c.adv(1000); }

test('signing in on a page with only the top bar: the guest\'s hours and records are added to the Google account, once', async () => {
  const w = await guestOnAPage(); assert.equal(w.hours(GUEST), 36000);
  await signIn(w); w.t.close();
  assert.equal(w.entry(GUEST).to, ME); assert.equal(w.note()[GUEST], ME);
  for (let i = 1; i <= 2; i++) { await w.play('coil', 60, { best: 20 }); assert.equal(w.hours(ME), 36000 + 60 * i); }
  assert.equal(w.entry(ME).g.coil.best, 50); assert.deepEqual(w.note(), {}); assert.deepEqual(w.patches, [GUEST]);
});

test('the Back Room page adds them too, without a game being played', async () => {
  const w = await guestOnAPage(); await signIn(w); w.t.close();
  const h = new Tab(w.d, { scripts: s => /stats\.js/.test(s) ? BR + 'stats.js' : null });
  h.doc.createElement = () => { const e = { attributes: {}, style: {}, setAttribute(k, v) { e.attributes[k] = v; }, addEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], classList: { add() {}, remove() {}, toggle() {} } }; return e; };
  h.load(BR + 'account-nudge.js'); await w.c.adv(20000); h.close();
  assert.equal(w.hours(ME), 36000); assert.deepEqual(w.note(), {});
});

test('a guest who only gets their account after the page has opened is remembered too', async () => {
  const w = await guestOnAPage(); w.t.close(); w.d.signIn(null);
  w.t = await w.page(); w.d.signIn(w.guest); await w.c.adv(100);
  await signIn(w, w.me, true); assert.equal(w.note()[GUEST], ME);
});

test('pressing Sign in twice, with the first window closed, still brings them', async () => {
  const w = await guestOnAPage(), a = w.t.press(), b = w.t.press();
  await w.t.google({ code: 'auth/cancelled-popup-request' }); await a; await w.c.adv(50);
  await w.t.google(w.me); await b; await w.c.adv(1000); assert.equal(w.note()[GUEST], ME);
});

test('nothing to bring, or not theirs to bring: nothing is written', async () => {
  let w = await guestOnAPage(); w.db.put(LB + GUEST, null); await signIn(w);
  assert.deepEqual([w.patches, w.note()], [[], {}]);
  w = await guestOnAPage(); w.db.put(LB + GUEST + '/to', OTHER); await signIn(w);          // already joined to another account
  assert.deepEqual([w.patches, w.note(), w.entry(GUEST).to], [[], {}, OTHER]);
  w = world(); w.t = await w.page(); await signIn(w);   // no guest at all
  assert.deepEqual([w.patches, w.note()], [[], {}]);
  w = await guestOnAPage(); w.d.signIn(null); await w.c.adv(100); await signIn(w);          // the guest had signed out before
  assert.deepEqual([w.patches, w.note()], [[], {}]);
});

test('sign-in works the same when the hours can\'t be reached or the window is closed', async () => {
  let w = await guestOnAPage(); w.offline = true; await signIn(w);
  assert.equal(w.t.w.SiteAccount.user().uid, ME); assert.deepEqual(w.note(), {});
  w = await guestOnAPage(); await signIn(w, { code: 'auth/popup-closed-by-user' });
  assert.equal(w.t.w.SiteAccount.user(), null); assert.deepEqual([w.patches, w.note()], [[], {}]);
  await signIn(w); assert.equal(w.note()[GUEST], ME);                                       // and the next try still brings them
});

test('a record of play time that can\'t be read is left alone, and the guest\'s entry with it', async () => {
  for (const [k, v] of [['lbs:v2', '{"un":{"coil":12'], ['lbs:v2', '[1]'], ['lbs:v1', '{"g":{"coil":5}}']]) {
    const w = await guestOnAPage(); w.d.api.removeItem('lbs:v2'); w.d.set(k, v); await signIn(w);
    assert.equal(w.d.get(k), v); assert.deepEqual(w.patches, []); assert.equal(w.t.w.SiteAccount.user().uid, ME);
  }
});

test('leaving the page the moment the entry is marked: the hours still come', async () => {
  const w = await guestOnAPage(); let noted = null;
  w.sent = () => { noted = w.note()[GUEST]; w.t.kill(); };                                  // the request is out, its answer is never heard
  await signIn(w); assert.equal(noted, ME);
  w.sent = null; await w.play('coil', 60, 40); assert.equal(w.hours(ME), 36060);
});

test('a note dropped by an open game before the entry was marked is written again', async () => {
  const w = await guestOnAPage(); w.sent = () => { const o = JSON.parse(w.d.get('lbs:v2')); delete o.lk[GUEST]; w.d.set('lbs:v2', JSON.stringify(o)); };
  await signIn(w); assert.equal(w.note()[GUEST], ME);
});

test('a device that is out of storage: the guest\'s entry is not marked, as nothing could add it later', async () => {
  const w = await guestOnAPage(), ls = w.t.w.localStorage, set = ls.setItem;
  ls.setItem = () => { throw new Error('QuotaExceededError'); }; await signIn(w); ls.setItem = set;
  assert.deepEqual([w.patches, w.note()], [[], {}]); assert.equal(w.t.w.SiteAccount.user().uid, ME);
});

test('sign-in waits for the hours, but never longer than a moment', async () => {
  const w = await guestOnAPage(); let done = null; w.hangs = true;
  const p = w.t.press(); p.then(u => { done = u; }); await w.t.google(w.me); await w.c.adv(1000); assert.equal(done, null);
  await w.c.adv(600); assert.equal(done && done.uid, ME);
  const q = await guestOnAPage(), r = q.t.press(); let marked = null; r.then(() => { marked = q.entry(GUEST).to; });
  await q.t.google(q.me); await q.c.adv(100); assert.equal(marked, ME);
});
