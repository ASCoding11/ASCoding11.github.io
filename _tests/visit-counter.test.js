// The visit counter saves often at the start of a visit and seldom later, and never loses the end of one.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');

// Runs tracker.js on a made-up page with a made-up clock. Nothing is sent anywhere: fetch only writes down what it was given.
async function visit(minutes, leave) {
  let t = Date.UTC(2026, 11, 25), timers = [];
  const sent = [], on = {}, kept = {};
  const add = (ev, f) => (on[ev] = on[ev] || []).push(f), fire = ev => (on[ev] || []).forEach(f => f({}));
  const D = class extends Date { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return t; } };
  const document = { currentScript: { getAttribute: () => 'test' }, referrer: '', title: 'Test', visibilityState: 'visible', addEventListener: add };
  new Function('location', 'document', 'navigator', 'localStorage', 'window', 'fetch', 'setInterval', 'Date', src('/analytics/tracker.js'))(
    { protocol: 'https:', hostname: 'example.com', hash: '', pathname: '/x/' }, document, { userAgent: 'x' },
    { getItem: k => k in kept ? kept[k] : null, setItem: (k, v) => { kept[k] = String(v); } }, { addEventListener: add },
    (url, o) => { sent.push({ how: o.method, sec: +JSON.parse(o.body).fields.dur.integerValue }); return Promise.resolve({ ok: true }); },
    (f, ms) => timers.push({ f, ms, at: t + ms }), D);
  await new Promise(r => setImmediate(r));
  for (const end = t + minutes * 60000; t < end;) { t += 5000; fire('keydown'); timers.forEach(x => { if (t >= x.at) { x.at += x.ms; x.f(); } }); }
  if (leave) { document.visibilityState = 'hidden'; fire('visibilitychange'); fire('pagehide'); }
  return sent;
}

test('Visit counter: a long visit takes few saves', async () => {
  const s = await visit(20);
  assert.equal(s[0].how, 'POST');
  assert.ok(s.length <= 15, s.length + ' saves in 20 minutes');
  [30, 60, 90, 120].forEach((x, i) => assert.ok(Math.abs(s[i + 1].sec - x) <= 5, 'save ' + (i + 1) + ' says ' + s[i + 1].sec));   // the first four still come every 30 seconds
});

test('Visit counter: leaving saves the time up to that moment, once', async () => {
  const s = await visit(7.5, true), last = s[s.length - 1];
  assert.ok(last.sec >= 445 && last.sec <= 450, 'last save says ' + last.sec);
  assert.equal(s.filter(x => x.sec === last.sec).length, 1);
});
