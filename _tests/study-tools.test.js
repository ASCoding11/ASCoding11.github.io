// Docket and Prompted: everything in a restored backup is drawn as plain text, whatever it holds.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { fn, line } = require('./lib.js');
const ODD = '"><b>x</b>', D = '/docket/index.html', P = '/prompted/index.html';
const page = () => { const el = {}; return { $: k => el[k] || (el[k] = { innerHTML: '' }), all: () => Object.values(el).map(e => e.innerHTML).join('') }; };

test('Docket: classes, activities, calendars and study hours', () => {
  const draw = (S, p) => new Function('S', '$', 'TYPES', line(D, 'const esc = s =>') + line(D, 'const DOW = [') + fn(D, 'function dayList(') + 'const fmtDay=t=>"day",fmtTime=String,atTime=(d,t)=>t;' + fn(D, 'function renderLists(') + ';renderLists()')(S, p.$, {});
  const make = v => ({ tasks: [], calib: {}, courses: { [v || 'Math']: { c: v || 2, level: 3, alias: v } }, activities: [{ id: v || 'a1', name: v || 'Swim', start: v || '16:00', end: v || '17:00', days: [1] }],
    calendars: [{ id: v || 'c1', name: v || 'Cal', count: v || 3, at: 1, on: true }], settings: { days: Array.from({ length: 7 }, () => ({ on: true, start: v || '16:00', end: v || '21:00', max: v || 3 })) } });
  let p = page(); draw(make(ODD), p); assert.ok(!p.all().includes('<b>x</b>'));
  p = page(); draw(make(''), p); const h = p.all();
  for (const s of ['<li class="c2">', 'data-id="a1"', 'data-id="c1"', '3 events', 'value="16:00"', 'value="21:00"', 'value="3"']) assert.ok(h.includes(s), s);
});

test('Prompted: the row for a prompt keeps its id, and an odd one stays text', () => {
  const row = new Function('schoolOf', 'measure', 'COUNTED', 'STATUS', 'TYPE', 'countHTML', 'statusHTML', 'meterHTML', line(P, 'const esc = s =>') + fn(P, 'function essayRow(e, opts = {}){') + ';return essayRow')(
    () => ({ c: 1, name: 'S' }), () => 1, new Set(), { draft: 'Draft' }, { why: { label: 'Why us' } }, () => '1', () => '', () => '');
  const e = id => ({ id, schoolId: 's', status: 'draft', type: 'why', prompt: id, required: true });
  assert.ok(row(e('e1')).includes('data-open="e1"')); assert.ok(!row(e(ODD)).includes('<b>x</b>'));
});

test('Prompted: school cards print ids and ranks as text', () => {
  const f = fn(P, 'function renderSchools(');
  assert.ok(!/data-id="\$\{s\.id\}"/.test(f)); assert.ok(/data-id="\$\{esc\(s\.id\)\}"/.test(f)); assert.ok(!f.includes('#${s.rank}'));
});
