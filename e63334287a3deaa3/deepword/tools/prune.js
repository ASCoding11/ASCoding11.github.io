/*
 * Takes the answers that a list's [drop] lines name out of the list's data files, so a phone downloads neither the
 * wrong name nor the line that removes it. Run it in this folder after a change with many [drop] lines, then apply:
 *     node tools/prune.js            every list whose dropped names weigh 2 KB or more (--min <bytes> to change it)
 *     node tools/curate.js apply
 * Only whole answers from the data go (never a hand-written one, and not "answer|spelling" lines), and the list then
 * accepts exactly what it did before. Keep the [drop] lines: the next full build brings the names back from the data
 * and they take them out again (until then `curate.js check` warns that there is nothing to drop, which is fine).
 *     --bank <dir>  another copy of ../bank/      --dry  only say what would go
 */
'use strict';
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const bank = opt('--bank') ? path.resolve(opt('--bank')) : path.join(__dirname, '..', 'bank');
const min = +(opt('--min') || 2048), dry = argv.includes('--dry');
const game = require('./game.js'), curate = require('./curate.js');
const g0 = game.load({ bank, files: 'none' }), norm = g0.norm, index = g0.index;
const C0 = curate.readCurated(g0, path.join(__dirname, 'curated'));
// lists worth a look: by the size of their whole-answer [drop] lines
const lists = [...C0.lists].filter(([k, f]) => index[k] && k !== '@words' &&
  (f.sec.drop || []).reduce((n, x) => n + (x.text.includes('|') ? 0 : Buffer.byteLength(x.text) + 1), 0) >= min).map(x => x[0]);
let names = 0, bytes = 0, files = 0;
for (let at = 0; at < lists.length; at += 12) {
  const part = lists.slice(at, at + 12), need = new Set(part);
  for (const k of part) for (const q of C0.lists.get(k).inherit) need.add(q);
  const g = game.load({ bank, files: [...need], rank: false, articles: false }), C = curate.readCurated(g, path.join(__dirname, 'curated'));
  const RES = curate.compileAll(g, C, part);
  for (const k of part) {
    const d = ((RES.get(k) || {}).payload || {}).d || '', gone = new Set(d.split(';').filter(t => t && !t.includes('|')).map(norm));
    if (!gone.size) continue;
    const [file, , chunks] = index[k], cut = s => s.split(';').map((t, i) => [t, i]).filter(([t]) => !gone.has(norm(t.split('|')[0])));
    let took = 0;
    for (let c = 1; c <= (chunks || 1); c++) {
      const f = path.join(bank, file + (c > 1 ? '.' + c : '') + '.js'), text = fs.readFileSync(f, 'utf8');
      const m = (c === 1 ? /(DW_EXT\.add\("[^"]+",)("(?:[^"\\]|\\.)*")(,)("(?:[^"\\]|\\.)*")/ : /(DW_EXT\.more\("[^"]+",\d+,)("(?:[^"\\]|\\.)*")/).exec(text);
      if (!m) throw new Error(file + ' chunk ' + c + ' is not in the shape build.js writes');
      const was = JSON.parse(m[2]), kept = cut(was), all = was.split(';').length;
      if (kept.length === all) continue;
      let next = m[1] + JSON.stringify(kept.map(x => x[0]).join(';'));
      // the head's fame string has two characters for each answer, in the same order
      if (c === 1) { const fame = JSON.parse(m[4]); next += m[3] + JSON.stringify(kept.map(([, i]) => fame.slice(i * 2, i * 2 + 2)).join('')); }
      took += all - kept.length; files++;
      const out = text.slice(0, m.index) + next + text.slice(m.index + m[0].length); bytes += text.length - out.length;
      if (!dry) fs.writeFileSync(f, out);
    }
    names += took; console.log(k + ': ' + took + ' of ' + gone.size + ' dropped names taken out of the data');
  }
}
console.log((dry ? 'would take ' : 'took ') + names + ' names out of ' + files + ' files of ' + lists.length + ' lists, ' + Math.round(bytes / 1024) + ' KB' + (dry ? '' : '; now run: node tools/curate.js apply'));
