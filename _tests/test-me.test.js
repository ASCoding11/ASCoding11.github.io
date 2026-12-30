/* Test me (test-me/): turning pasted notes into cards, checking a typed answer, and when a card comes back.
   Run with: node --test _tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const page = fs.readFileSync(path.join(__dirname, '..', 'test-me', 'index.html'), 'utf8');
const src = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return page.slice(i, j); };
const R = new Function(src('/* ---- reading: start', '/* ---- reading: end */') + src('/* ---- timing: start', '/* ---- timing: end */') + '; return { readNotes, pair, check, ask, hideTerm, graded, pickRound, isDue, dueOn };')();
const cards = t => R.readNotes(t).cards.map(c => [c.t, c.d]);

test('one line each: colon, dash, equals, tab', () => {
  assert.deepEqual(cards('Mitosis: a cell divides\n- Osmosis - water moves\n2. Diffusion – spreading out\nF = ma\nperro\tdog\n**Atom** — smallest piece'), [['Mitosis', 'a cell divides'], ['Osmosis', 'water moves'], ['Diffusion', 'spreading out'], ['F', 'ma'], ['perro', 'dog'], ['Atom', 'smallest piece']]);
  assert.deepEqual(cards('Self-control: stopping yourself\nmitosis- cell division\nPhotosynthesis: plants - and algae - make sugar'), [['Self-control', 'stopping yourself'], ['mitosis', 'cell division'], ['Photosynthesis', 'plants - and algae - make sugar']]);
  assert.deepEqual(cards('Term\tDefinition\nAtom\tSmall piece\tof matter'), [['Atom', 'Small piece; of matter']]);
});
test('sentences, questions, headings and lists under a term', () => {
  assert.deepEqual(cards('The mitochondria is the powerhouse of the cell.\nAbraham Lincoln was the 16th president.'), [['mitochondria', 'the powerhouse of the cell.'], ['Abraham Lincoln', 'the 16th president.']]);
  assert.deepEqual(cards('It is a very long day today\nThis is the best chapter ever'), []);
  assert.deepEqual(cards('Q: What is H2O?\nA: Water\nWho wrote Hamlet? Shakespeare\nWhen did WWII end?\n1945'), [['What is H2O?', 'Water'], ['Who wrote Hamlet?', 'Shakespeare'], ['When did WWII end?', '1945']]);
  assert.deepEqual(cards('Vocabulary:\n- Atom: small\n- Ion: charged\n\nCauses of WWI:\n- alliances\n- militarism'), [['Atom', 'small'], ['Ion', 'charged'], ['Causes of WWI', 'alliances; militarism']]);
  assert.deepEqual(cards('# Unit 3\nAtom\nThe smallest piece of an element\n\nIon\nAn atom with a charge'), [['Atom', 'The smallest piece of an element'], ['Ion', 'An atom with a charge']]);
});
test('carried-on lines, repeats and lines it can’t use', () => {
  assert.deepEqual(cards('Osmosis: water moving\nthrough a membrane\nIon: charged'), [['Osmosis', 'water moving through a membrane'], ['Ion', 'charged']]);
  assert.deepEqual(cards('Ion: charged\nion: charged\nIon: has gained electrons'), [['Ion', 'charged; has gained electrons']]);
  const r = R.readNotes('Ion: charged\n\nWe talked about lots of things in class and then the bell rang.\nClass starts at 7:20\nhttps://example.com/a');
  assert.equal(r.cards.length, 1); assert.equal(r.left.length, 3);
  assert.deepEqual(R.readNotes(''), { cards: [], left: [] });
});
test('typed answers: what counts', () => {
  const c = R.check;
  assert.equal(c('Mitosis', ' mitosis. '), 'yes'); assert.equal(c('The Great Depression', 'great depression'), 'yes');
  assert.equal(c('Mitochondria', 'mitochondira'), 'close'); assert.equal(c('año', 'ano'), 'close');
  assert.equal(c('Mitosis', 'Meiosis', ['Meiosis']), 'no'); assert.equal(c('Endothermic', 'Exothermic'), 'no'); assert.equal(c('hypotonic', 'hypertonic'), 'no');
  assert.equal(c('1945', '1954'), 'no'); assert.equal(c('World War 1', 'World War 2'), 'no'); assert.equal(c('cat', 'cap'), 'no'); assert.equal(c('-5', '5'), 'no'); assert.equal(c('C++', 'C'), 'no');
  assert.equal(c('ATP (adenosine triphosphate)', 'atp'), 'yes'); assert.equal(c('ATP (adenosine triphosphate)', 'adenosine triphosphate'), 'yes'); assert.equal(c('noun (plural)', 'plural'), 'no');
  assert.equal(c('car / automobile', 'automobile'), 'yes'); assert.equal(c('+', '+'), 'yes'); assert.equal(c('食べる', '食べる'), 'yes'); assert.equal(c('Mitosis', ''), 'no');
});
test('the question never gives the answer away', () => {
  assert.equal(R.hideTerm('An atom is the smallest piece; atoms join up, not atomic', 'Atom'), 'An _____ is the smallest piece; _____ join up, not atomic');
  assert.equal(R.hideTerm('atom', 'Atom'), 'atom');
  assert.equal(R.ask({ t: 'Atom', d: 'small' }).a, 'Atom'); assert.equal(R.ask({ t: 'What is H2O?', d: 'Water' }).a, 'Water');
  assert.ok(R.ask({ t: 'Why did the war start?', d: 'Many reasons, starting with a tangle of promises between countries' }).self);
  assert.ok(R.ask({ t: 'Atom', d: 'small' }, 'flip').self);
});
test('what you miss comes back sooner, and cramming doesn’t count as knowing', () => {
  const n = { id: 'a', t: 'a', d: 'b', box: 0, due: 0, last: 0, n: 0, miss: 0 }, a = R.graded(n, true, 100, 0);
  assert.deepEqual([a.box, a.due], [1, 101]);
  assert.deepEqual([R.graded(a, true, 100, 0).box, R.graded(a, true, 100, 0).due], [1, 101]);
  const b = R.graded(a, true, 101, 0), c = R.graded(b, true, 104, 0); assert.deepEqual([b.due, c.box, c.due], [104, 3, 111]);
  const m = R.graded(c, false, 111, 0); assert.deepEqual([m.box, m.due, m.miss], [1, 112, 1]);
  assert.equal(R.dueOn(c, 108), 107); assert.equal(R.dueOn(c, 105), 105); assert.equal(R.dueOn(c, 0), 111);
});
test('a round takes what’s due first, then new cards', () => {
  const k = (id, n, box, due) => ({ id, n, box, due, last: 90, miss: 0 }), l = [k('new1', 0, 0, 0), k('later', 2, 2, 120), k('due2', 3, 2, 99), k('due0', 1, 0, 100), k('new2', 0, 0, 0)];
  assert.deepEqual(R.pickRound(l, 100, 0, 3).map(c => c.id), ['due0', 'due2', 'new1']);
  assert.deepEqual(R.pickRound([l[1]], 100, 0, 3).map(c => c.id), ['later']);
});
