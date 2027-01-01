// node tests/things.test.js : every recipe is valid, unique and reachable, every thing has a picture and Spanish
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..');
global.window = {};
new Function('window', fs.readFileSync(path.join(dir, 'things.js'), 'utf8'))(window);
const S = window.SMOOSH, bad = [];
const seen = {};
for (const it of S.items) {
  if (S.items.filter(x => x.id === it.id).length > 1) bad.push('two things called ' + it.id);
  if (!it.name || !it.about) bad.push(it.id + ' has no name or line');
  if (!S.GROUPS.some(g => g[0] === it.group)) bad.push(it.id + ' is in no group');
  if (!it.ways.length && !S.START.includes(it.id)) bad.push(it.id + ' has no recipe');
  for (const w of it.ways) {
    const k = S.key(w[0], w[1]);
    for (const x of w) if (!S.by[x]) bad.push(it.id + ': no thing called ' + x);
    if (seen[k]) bad.push(k + ' makes both ' + seen[k] + ' and ' + it.id);
    seen[k] = it.id;
    if (w.includes(it.id)) bad.push(k + ' only makes itself');
  }
}
// Reach everything from the starters, and see how often a blind try pays off on the way
const have = new Set(S.START); let steps = 0; const rate = {};
for (;;) {
  const ids = [...have]; let hit = 0, all = 0; const fresh = new Set();
  for (let i = 0; i < ids.length; i++) for (let j = i; j < ids.length; j++) { all++; const r = S.mix(ids[i], ids[j]); if (r) { hit++; if (!have.has(r)) fresh.add(r); } }
  rate[have.size] = Math.round(100 * hit / all) + '%';
  if (!fresh.size) break;
  fresh.forEach(x => have.add(x)); steps++;
}
for (const it of S.items) if (!have.has(it.id)) bad.push(it.id + ' can never be made');
const single = S.items.filter(i => i.ways.length === 1).map(i => i.id), ends = S.items.filter(i => !i.uses.length).map(i => i.id);
if (fs.existsSync(path.join(dir, 'art.js'))) {
  const art = fs.readFileSync(path.join(dir, 'art.js'), 'utf8');
  for (const it of S.items) if (!new RegExp('(^|[\\s,{])' + it.id + '\\(\\) ?\\{').test(art)) bad.push(it.id + ' has no picture');
}
if (fs.existsSync(path.join(dir, 'es.js'))) {
  const es = {}; window.BackRoomLang = { add: o => Object.assign(es, o) };
  new Function('window', 'BackRoomLang', fs.readFileSync(path.join(dir, 'es.js'), 'utf8'))(window, window.BackRoomLang);
  for (const it of S.items) for (const t of [it.name, it.about]) if (!es[t]) bad.push('no Spanish for: ' + t);
  for (const g of S.GROUPS) if (!es[g[1]]) bad.push('no Spanish for: ' + g[1]);
}
console.log(S.items.length + ' things, ' + Object.keys(S.recipes).length + ' recipes, ' + steps + ' steps deep');
console.log('pairs that work, by how many things you have: ' + JSON.stringify(rate));
if (process.argv.includes('-v')) console.log('one way only: ' + single.join(' ') + '\nmake nothing: ' + ends.length + ' ' + ends.join(' '));
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('ok');
