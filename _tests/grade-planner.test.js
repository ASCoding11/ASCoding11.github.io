// Grade planner: the grade sums (weights, dropped scores, missing work, what's needed), pasted lines, and odd saved data drawn as plain text.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line } = require('./lib.js');
const G = '/grade-planner/index.html', maths = src(G).split('maths: start')[1].split('*/').slice(1).join('*/').split('/* maths: end */')[0];
const M = new Function(maths + ';return {sumCat,total,left,plan,finalNeed,p1,letterOf,gpaOf,readLine}')();
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' is not ' + b);
const cls = (cats, mode) => { const c = { mode: mode || 'weights', cats: [], items: [] }; cats.forEach(([weight, list, drop], n) => { c.cats.push({ id: 'k' + n, weight, drop: drop || 0 }); list.forEach(([got, max, st], i) => c.items.push({ id: n + '-' + i, cat: 'k' + n, got, max, st: st || (got === null ? 'todo' : 'done') })); }); return c; };
const SCALE = [['A', 90], ['B', 80], ['C', 70], ['D', 60], ['F', 0]];

test('the grade now: weighted, by points, and scaled up when a category has nothing in it', () => {
  near(M.total(cls([[60, [[80, 100]]], [40, [[45, 50]]]]), null), 84);
  near(M.total(cls([[60, [[80, 100]]], [40, [[45, 50]]]], 'points'), null), 125 / 150 * 100);
  near(M.total(cls([[60, [[80, 100]]], [40, [[null, 50]]]]), null), 80);
  near(M.total(cls([[null, [[80, 100]]], [null, [[45, 50]]]]), null), 125 / 150 * 100);   // no weights yet: points
  near(M.total(cls([[100, [[80, 100]]], [5, [[5, 5]]]]), null), 85);                        // over 100 is extra credit
  assert.equal(M.total(cls([[60, []], [40, []]]), null), null);
});
test('extra credit out of 0 adds points, and missing work counts as a zero', () => {
  near(M.total(cls([[100, [[80, 100], [5, 0]]]]), null), 85);
  near(M.total(cls([[100, [[80, 100], [null, 100, 'missing']]]]), null), 40);
});
test('dropping the lowest leaves the best percent, not just the lowest score gone', () => {
  const pct = (l, d) => { const r = M.sumCat(l.map(([g, m]) => ({ g, m })), d); return r.g / r.m; };
  near(pct([[6, 10], [9, 10], [10, 10]], 1), .95);
  near(pct([[1, 1]], 3), 1);                                                                 // the last score is never dropped
  const l = [[80, 100], [20, 100], [1, 20], [14, 20], [55, 90], [3, 4]];                     // against every way of dropping two
  let best = 0; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const k = l.filter((_, i) => i !== a && i !== b); best = Math.max(best, k.reduce((t, x) => t + x[0], 0) / k.reduce((t, x) => t + x[1], 0)); }
  near(pct(l, 2), best);
});
test('what is needed: the answer reaches the goal, and a tenth less does not', () => {
  const c = cls([[50, [[84, 100], [null, 100]]], [30, [[27, 30], [null, 30, 'missing']]], [20, []]]);
  for (const t of [55, 70, 80]) { const r = M.plan(c, t); assert.equal(r.kind, 'need'); assert.ok(M.total(c, r.need / 100) >= t - 1e-6); assert.ok(M.total(c, (r.need - .11) / 100) < t); }
  const r = M.plan(c, 90); assert.ok(r.need > 100 && r.best < 90);
  assert.equal(M.plan(cls([[80, [[95, 100]]], [20, []]]), 70).kind, 'safe');
  assert.deepEqual([M.plan(cls([[100, [[90, 100]]]]), 90).kind, M.plan(cls([[100, [[90, 100]]]]), 90).hit], ['final', true]);
  assert.equal(M.plan(cls([[null, []]]), 90).kind, 'none');
  assert.equal(M.plan(cls([[80, [[90, 100]]], [20, [[null, 100]]]]), 90).need, 90);
  const g = cls([[50, [[90, 100]]], [50, [[70, 100, 'guess']]]]); near(M.total(g, null), 90); near(M.total(g, 0), 80);
});
test('the final on its own', () => {
  assert.equal(M.finalNeed(87.5, 20, 90), 100); assert.equal(M.finalNeed(92, 20, 90), 82); assert.ok(M.finalNeed(80, 10, 90) > 100); assert.ok(M.finalNeed(98, 10, 80) <= 0);
});
test('percents are cut, never rounded up over a letter', () => {
  assert.equal(M.p1(89.96), '89.9%'); assert.equal(M.p1(90), '90%'); assert.equal(M.p1(82.3), '82.3%');
  assert.equal(M.letterOf(89.96, SCALE, false), 'B'); assert.equal(M.letterOf(89.5, SCALE, true), 'A'); assert.equal(M.letterOf(12, SCALE), 'F');
  assert.equal(M.gpaOf('A+'), 4); near(M.gpaOf('B-'), 2.7); assert.equal(M.gpaOf('F'), 0); assert.equal(M.gpaOf('P'), null);
});
test('pasted lines', () => {
  const r = t => { const o = M.readLine(t); return [o.name, o.got, o.max, o.st]; };
  assert.deepEqual(r('Unit 3 quiz 18/20'), ['Unit 3 quiz', 18, 20, 'done']);
  assert.deepEqual(r('Unit 3 quiz\t18 / 20 (90%)'), ['Unit 3 quiz', 18, 20, 'done']);
  assert.deepEqual(r('Essay: 85%'), ['Essay', 85, 100, 'done']);
  assert.deepEqual(r('Lab 2 missing /30'), ['Lab 2', null, 30, 'missing']);
  assert.deepEqual(r('Lab 2 - 0/30 missing'), ['Lab 2', null, 30, 'missing']);
  assert.deepEqual(r('Final exam –/100'), ['Final exam', null, 100, 'todo']);
  assert.deepEqual(r('Chapter 7'), ['Chapter 7', null, 100, 'todo']); assert.equal(M.readLine('   '), null);
});
test('odd saved data is cleaned, and drawn as plain text', () => {
  const ODD = '"><b>x</b>', c = src(G), part = c.slice(c.indexOf('const id = v => str(v'), c.indexOf('const fresh = ()'));
  const clean = new Function(line(G, 'const str = (v, n)') + line(G, 'const uid = ()') + line(G, 'const num = v =>') + 'const SCALES={plain:[["A",90],["F",0]]};' + part + ';return clean')();
  const S = clean({ classes: [null, 5, { id: ODD, name: ODD, goal: ODD, cats: [{ id: ODD, name: ODD, weight: ODD }], items: [{ id: ODD, name: ODD, got: ODD, max: ODD, st: ODD, cat: 'gone' }], cid: 1, canvas: ODD }], scale: ODD, gone: { [ODD]: 1 }, late: ODD });
  assert.equal(S.classes.length, 1); assert.equal(S.classes[0].items[0].cat, S.classes[0].cats[0].id); assert.equal(S.late, 70); assert.deepEqual(S.gone, {});
  const html = new Function('S', line(G, 'const esc = s') + line(G, 'const opts = (list') + line(G, 'const val = n') + 'const trim=String,goalOpts=()=>"",open=new Set(),pasting=new Set();' + fn(G, 'function itemHTML(c, i){') + fn(G, 'function catHTML(c, k){') + c.slice(c.indexOf('const classHTML ='), c.indexOf('// Hardest first')) + ';return classHTML(S.classes[0])')(S);
  assert.ok(!html.includes('<b>x</b>')); assert.ok(html.includes('data-do="del-class"'));
});
