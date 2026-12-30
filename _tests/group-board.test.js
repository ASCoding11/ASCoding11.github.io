// Group board: how everyone's changes are put together, and what the page makes of them.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, '..', 'group-board', 'index.html'), 'utf8');
const G = new Function(page.split('/* board: start */')[1].split('/* board: end */')[0] + ';return { cleanFacts, mergeFacts, mineOnly, prune, sameFacts, view, groups, dueWords, summary, stateOf }')();
const base = { 'b:title': ['Bio', 10, 'a'], 'p:a:name': ['Ana', 10, 'a'], 'p:s:name': ['Sam', 10, 'a'], 't:1:title': ['Sources', 11, 'a'], 't:1:who': ['s', 11, 'a'], 't:1:due': ['2027-01-04', 11, 'a'] };

test('the newest change to each thing wins, in whatever order they arrive', () => {
  const x = { 't:1:due': ['2027-01-09', 20, 's'] }, y = { 't:1:done': [1, 15, 'a'] };
  const all = [[base, x, y], [y, x, base], [x, base, y]].map(l => G.mergeFacts(...l));
  assert.deepEqual(all[0], all[1]); assert.deepEqual(all[0], all[2]);
  const t = G.view(all[0]).tasks[0]; assert.equal(t.due, '2027-01-09'); assert.equal(t.done, 1); assert.equal(t.title, 'Sources');
});
test('two changes at the same moment settle the same way for everyone', () => {
  const a = { 't:1:who': ['a', 30, 'a'] }, b = { 't:1:who': ['s', 30, 's'] };
  assert.deepEqual(G.mergeFacts(a, b), G.mergeFacts(b, a));
});
test('my entry keeps what I set until somebody changes it', () => {
  const own = { 'b:title': ['Bio', 10, 'a'], 'b:due': ['2027-02-01', 10, 'a'] };
  assert.deepEqual(G.mineOnly(own, { 'b:title': ['Biology', 12, 's'], 'b:due': ['2027-01-01', 9, 's'] }), { 'b:due': ['2027-02-01', 10, 'a'] });
  assert.deepEqual(G.mineOnly(own, own), own);
});
test('anything that is not a fact is thrown away', () => {
  const c = G.cleanFacts({ ...base, evil: ['x', 1, 'a'], 't:"><img:title': ['x', 1, 'a'], 't:2:title': [5, 1, 'a'], 't:3:due': ['soon', 1, 'a'], 't:4:title': ['x', 9e15, 'a'], 't:5:who': ['"><b>', 1, 'a'], 't:6:title': ['y'.repeat(900), 5, '"x'], __proto__x: 1 });
  assert.deepEqual(Object.keys(c).sort(), [...Object.keys(base), 't:6:title'].sort());
  assert.equal(c['t:6:title'][0].length, 200); assert.equal(c['t:6:title'][2], '');
  for (const bad of [null, 'x', 4, [], undefined]) assert.deepEqual(G.cleanFacts(bad), {});
});
test('a removed person leaves their tasks with nobody, and a deleted task can come back', () => {
  let v = G.view(G.mergeFacts(base, { 'p:s:gone': [1, 20, 'a'] })); assert.equal(v.people.length, 1); assert.equal(v.tasks[0].who, '');
  assert.equal(G.view(G.mergeFacts(base, { 't:1:gone': [1, 20, 'a'] })).tasks.length, 0);
  assert.equal(G.view(G.mergeFacts(base, { 't:1:gone': [1, 20, 'a'] }, { 't:1:gone': [0, 21, 's'] })).tasks.length, 1);
});
test('late, coming up, no date and done', () => {
  const f = { ...base, 't:2:title': ['Map', 1, 'a'], 't:3:title': ['Slides', 1, 'a'], 't:3:due': ['2027-01-05', 1, 'a'], 't:4:title': ['Topic', 1, 'a'], 't:4:due': ['2027-01-01', 1, 'a'], 't:4:done': [1, 2, 'a'] };
  const g = G.groups(G.view(f), '2027-01-05'), n = l => l.map(t => t.title);
  assert.deepEqual([n(g.late), n(g.next), n(g.loose), n(g.done)], [['Sources'], ['Slides'], ['Map'], ['Topic']]);
  assert.deepEqual(['2027-01-05', '2027-01-06', '2027-01-04', '2027-01-01'].map(d => G.dueWords(d, '2027-01-05')), ['due today', 'due tomorrow', '1 day late', '4 days late']);
});
test('the summary names who has what, and what is late', () => {
  const s = G.summary(G.view(base), '2027-01-06', 'https://x/#k');
  assert.match(s, /^Bio\n0 of 1 done\n\nLate\n- Sam: Sources \(2 days late\)\n\nhttps:\/\/x\/#k$/);
});
test('the key stays in the part of the link browsers do not send, and room names stay short enough to read', () => {
  assert.match(page, /const linkOf = k => [^;]*'#' \+ k;/);
  const m = /h\.subarray\(0, (\d+)\)/.exec(page); assert.ok(3 + +m[1] <= 20, 'the database only lets rooms with names of 20 letters or fewer be read');
});
test('a task deleted days ago shrinks to one fact and stays deleted', () => {
  const now = 1e12, f = { ...base, 't:1:gone': [1, now - 2 * 864e5, 's'] }, p = G.prune(f, now);
  assert.deepEqual(Object.keys(p).filter(k => k[0] === 't'), ['t:1:gone']); assert.equal(G.view(G.mergeFacts(p, base)).tasks.length, 0);
  assert.deepEqual(G.prune({ ...base, 't:1:gone': [1, now - 1000, 's'] }, now)['t:1:title'], base['t:1:title'], 'still there for Undo');
});
test('somebody who was removed is remembered, so they can come back as themselves', () => {
  assert.deepEqual(G.view({ ...base, 'p:s:gone': [1, 20, 'a'] }).left.map(p => p.id), ['s']);
});
test('one entry dated far in the future can’t beat every later change', () => {
  assert.deepEqual(G.cleanFacts({ 'b:title': ['Stuck', 3999999999999, 'a'] }), {});
  assert.deepEqual(Object.keys(G.cleanFacts({ 'b:title': ['Bio', Date.now() + 36e5, 'a'] })), ['b:title'], 'a clock an hour fast is fine');
});
