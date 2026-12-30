// Activities list: the trims only shorten and stop when it fits, and odd saved data is cleaned and drawn as plain text.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const c = src('/activities-list/index.html'), part = c.split('/* ---- trims: start')[1].split('*/').slice(1).join('*/').split('/* ---- trims: end')[0];
const T = new Function(part + ';return {TRIMS,useTrim,trims,fit}')();
const all = t => T.fit(t, 0);

test('each trim does what its label says', () => {
  const is = (a, b) => assert.equal(all(a), b);
  is('I was responsible for opening the store.', 'Opening store');
  is('Trained six new staff and two leads', 'Trained 6 new staff & 2 leads');
  is('Raised more than $1,500 in order to buy books', 'Raised $1,500+ to buy books');
  is('Ran practice for about 20 kids every week', 'Ran practice for ~20 kids/wk');
  is('Taught three hours per week', 'Taught 3 hrs/wk');
  is('Cut waste by 30 percent', 'Cut waste by 30%');
});
test('trims leave alone what they would break', () => {
  const same = t => assert.equal(all(t), t);
  same('Sang a cappella'); same('Biked over 2,000-mile route'); same('Over 50% of members came back');
same('Twenty-five kids taught'); same('Two hundred meals'); same('Hosted U.S. History night'); same('Grew from 1.5 acres');
  assert.equal(all('Read I Am Malala aloud'), 'Read I Am Malala aloud');
  assert.equal(all('Got an A in band'), 'Got A in band'); same('Saw The Who live'); same('The Outsiders book club');
});
test('trim to fit stops as soon as it fits, and never makes anything longer', () => {
  const t = 'I was responsible for opening the store and training six new staff; handled over $900 in sales every week and reorganized the stock room, which cut our weekly waste by a third.';
  const u = T.fit(t, 150); assert.ok(u.length <= 150, u.length + ': ' + u); assert.ok(/^[A-Z]/.test(u));
  assert.equal(T.fit('Short and sweet.', 150), 'Short and sweet.');
  for (const r of T.trims(t)) assert.equal(T.useTrim(t, r.n).length, t.length - r.save);
  for (let n = 0; n < T.TRIMS.length; n++) for (const s of [t, '', '   ', 'and and and', 'a a a', 'x'.repeat(400)]) assert.ok(T.useTrim(s, n).length <= s.length);
});
test('odd saved data is cleaned, and drawn as plain text', () => {
  const ODD = '"><b>x</b>', base = c.slice(c.indexOf('const esc = s'), c.indexOf("const KEY =")), body = c.slice(c.indexOf('const MAX ='), c.indexOf('/* ---------------------------------------------------------------- saving'));
  const draw = c.slice(c.indexOf('const open = new Set()'), c.indexOf('function draw(focus)'));
  const P = new Function(base + body + 'let S = fresh();' + draw + ';return {clean,entHTML}')();
  const o = P.clean({ entries: [{ id: ODD, kind: 'act', type: ODD, role: ODD, org: ODD, desc: ODD, grades: [ODD, '9'], when: ODD, hrs: 1e9, wks: -4, go: ODD, at: ODD, pos: ODD }, { kind: 'hon', title: ODD, levels: [ODD, 'state'] }, null, 7, { id: 'a' }, { id: 'a' }], gone: { [ODD]: 5, ok: 6 } });
  assert.equal(o.entries.length, 3); assert.deepEqual(o.gone, { ok: 6 });
  const [a, h] = o.entries; assert.deepEqual([a.type, a.grades, a.when, a.hrs, a.wks, a.go, a.at, a.pos], ['', ['9'], [], 168, null, '', 0, 0]); assert.deepEqual(h.levels, ['state']);
  for (const e of o.entries) assert.ok(!P.entHTML(e, 0, 3).includes('<b>'));
  assert.equal(P.clean({ entries: [] }).entries.length, 0);
});
