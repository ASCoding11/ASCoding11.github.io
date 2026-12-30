/* Rubric check (rubric-check/): turning a pasted rubric into a checklist, and following marks into a new draft.
   Run with: node --test _tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const page = fs.readFileSync(path.join(__dirname, '..', 'rubric-check', 'index.html'), 'utf8');
const src = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return page.slice(i, j); };
const reading = src('/* ---- reading: start', '/* ---- reading: end */');
const R = new Function(reading + '; return { score, sentences, words, readRubric, lengthRule, follow };')();
const names = t => R.readRubric(t).map(p => p.t);

test('points are read only where they are a score', () => {
  const s = t => { const r = R.score(t); return [r.max, r.rest]; };
  assert.deepEqual(s('Thesis (10 pts)'), [10, 'Thesis']);
  assert.deepEqual(s('Thesis: 10 points'), [10, 'Thesis']);
  assert.deepEqual(s('10 pts - Clear thesis'), [10, 'Clear thesis']);
  assert.deepEqual(s('Organization /20'), [20, 'Organization']);
  assert.deepEqual(s('Evidence (8-10 points)'), [10, 'Evidence']);
  assert.deepEqual(s('Has at least 3 points of evidence'), [0, 'Has at least 3 points of evidence']);
  assert.deepEqual(s('Makes 3 points'), [0, 'Makes 3 points']);
  assert.deepEqual(s('Uses two sources'), [0, 'Uses two sources']);
});
test('lists: bullets, numbers, headings and totals', () => {
  assert.deepEqual(names('Requirements:\n- Clear thesis\n- 3 sources\n* MLA format\n1. Title page\n\nTotal: 50 points'), ['Clear thesis', '3 sources', 'MLA format', 'Title page']);
  const g = R.readRubric('Content\n• Clear thesis\n• Evidence\nFormat:\n• MLA');
  assert.deepEqual(g.map(p => [p.g, p.t]), [['Content', 'Clear thesis'], ['Content', 'Evidence'], ['Format', 'MLA']]);
  assert.deepEqual(names('Clear thesis\nThree sources\nMLA format'), ['Clear thesis', 'Three sources', 'MLA format']);
  assert.deepEqual(names('A clear thesis\nI include a title'), ['A clear thesis', 'I include a title']);
  assert.deepEqual(names('5-7 pages\n2 sources'), ['5-7 pages', '2 sources']);
  assert.deepEqual(R.readRubric('  \n\n'), []);
});
test('tables: levels, points, whichever way round they run', () => {
  const t = 'Criteria\tExcellent (10)\tGood (8)\tNeeds work (5)\nThesis\tClear side\tSome side\tNo side\nEvidence\tThree facts\tTwo facts\tNone\nTotal\t\t\t';
  const r = R.readRubric(t); assert.deepEqual(r.map(p => [p.t, p.d, p.max, p.lv.length]), [['Thesis', 'Clear side', 10, 3], ['Evidence', 'Three facts', 10, 3]]);
  const b = R.readRubric('Criteria\t1 Beginning\t2 Developing\t3 Proficient\t4 Advanced\nVoice\tFlat\tUneven\tClear\tStrong');
  assert.deepEqual([b[0].t, b[0].d, b[0].max], ['Voice', 'Strong', 4]);
  const n = R.readRubric('\tBeginning\tMeets\tExceeds\nVoice\tFlat\tClear\tStrong\nIdeas\tFew\tSome\tMany');
  assert.deepEqual(n.map(p => p.d), ['Strong', 'Many']);
  const p = R.readRubric('Criteria\tDescription\tPoints\nThesis\tTakes a side\t10\nSources\tThree of them\t5');
  assert.deepEqual(p.map(x => [x.t, x.d, x.max]), [['Thesis', 'Takes a side', 10], ['Sources', 'Three of them', 5]]);
});
test('length rules', () => {
  const l = R.lengthRule;
  assert.deepEqual(l('400–600 words'), [400, 600]); assert.deepEqual(l('between 1,000 and 1,200 words'), [1000, 1200]);
  assert.deepEqual(l('At least 500 words'), [500, 0]); assert.deepEqual(l('No more than 250 words'), [0, 250]);
  assert.deepEqual(l('500-word minimum'), [500, 0]); assert.deepEqual(l('650 words or fewer'), [0, 650]);
  assert.equal(l('Uses 5 vocabulary words'), null); assert.equal(l('In your own words'), null);
});
test('sentences and word counts', () => {
  assert.deepEqual(R.sentences('Dr. Lee agreed. It cost $3.50 in the U.S. market. “Why?” she asked. J. K. Rowling wrote it.'), ['Dr. Lee agreed.', 'It cost $3.50 in the U.S. market.', '“Why?” she asked.', 'J. K. Rowling wrote it.']);
  assert.deepEqual(R.sentences('So do I. Then we left.'), ['So do I.', 'Then we left.']);
  assert.equal(R.words('It’s a well-known fact — 61 of 84.'), 7);
});
test('marks follow a sentence into a new draft, and say when it changed or went', () => {
  const q = 'High schools should start later because students need sleep.';
  assert.deepEqual(R.follow(q, ['Hi.', q]), { s: q, same: true });
  assert.equal(R.follow(q, ['Hi.', 'High schools should start much later because teenage students need sleep.']).same, false);
  assert.equal(R.follow(q, ['Cats are nice animals to keep at home.']), null);
});
test('odd saved data is cleaned, and drawn as plain text', () => {
  const ODD = '"><b>x</b>';
  const all = src("'use strict';", 'const fresh = () =>') + src('const list = c =>', 'function draw(');
  const { clean, ptHTML, draftHTML, cleanCheck } = new Function('document', 'localStorage', 'let mark="", editing=false, typed=null; const open=new Set(), P=()=>null;' + all + '; return { clean, ptHTML, draftHTML, cleanCheck };')({ querySelector() {} }, {});
  const c = clean({ checks: [null, 3, { id: ODD, title: ODD, draft: ODD, pts: [null, { t: '' }, { id: ODD, t: ODD, d: ODD, g: ODD, note: ODD, st: ODD, max: -4, re: 9, q: [ODD, 5], lv: [null, { n: ODD, t: ODD }] }] }, { id: 'a' }, { id: 'a' }], gone: { [ODD]: 5, ok: 'x' } });
  assert.equal(c.checks.length, 2); const k = c.checks[0], p = k.pts[0];
  assert.equal(k.pts.length, 1); assert.equal(p.max, 0); assert.equal(p.st, ''); assert.equal(p.re, 0); assert.deepEqual(p.q, [ODD]); assert.deepEqual(c.gone, {});
  assert.ok(!(ptHTML(p, k) + draftHTML(k)).includes('<b>x</b>'));
  assert.equal(cleanCheck('x'), null);
});
