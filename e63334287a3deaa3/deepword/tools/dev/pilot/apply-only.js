// Pilot helper: what `node tools/curate.js apply` does, for the named lists only (other lists' rank lines, their
// counts and SNAPSHOT.txt are left alone). Used because other agents' unfinished curated files stop a whole apply.
//   node apply-only.js animals allanimals fruits melts states
'use strict';
const fs = require('fs'), path = require('path');
const T = '/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools';
const game = require(T + '/game.js'), cur = require(T + '/curate.js');
const bank = path.join(T, '..', 'bank'), dir = path.join(T, 'curated');
const only = process.argv.slice(2);
const g = game.load({ bank, rank: false }), C = cur.readCurated(g, dir), RES = cur.compileAll(g, C, only);
const isRank = l => /^DW_EXT\.rank(&&DW_EXT\.rank)?\(/.test(l);
const errors = C.errors.filter(e => only.some(k => e.startsWith(cur.fileOf(k) + '.txt') || e.startsWith(cur.fileOf(k) + '@')));
for (const R of RES.values()) errors.push(...R.errors);
if (errors.length) { for (const e of errors) console.log('REFUSED ' + e); console.log('nothing written'); process.exit(1); }
const index = JSON.parse(JSON.stringify(g.index)), changed = [];
for (const key of only) {
  const f = path.join(bank, index[key][0] + '.js'), text = fs.readFileSync(f, 'utf8'), R = RES.get(key), line = R.line || '';
  const body = text.split('\n').filter(l => l !== '' && !isRank(l)), at = body.findIndex(l => l.startsWith('DW_EXT.add('));
  if (at < 0) { console.log(f + ': no DW_EXT.add line'); process.exit(1); }
  if (line) body.splice(at + 1, 0, line);
  const next = body.join('\n') + '\n';
  if (next !== text) { fs.writeFileSync(f, next); changed.push(index[key][0] + '.js'); }
  const n = g.all(key).length; if (n !== index[key][1]) { console.log('count ' + key + ': ' + index[key][1] + ' -> ' + n); index[key][1] = n; }
}
const ixf = path.join(bank, 'index.js'), ixt = fs.readFileSync(ixf, 'utf8'), at = ixt.indexOf('window.DW_EXT=');
const next = (at > 0 ? ixt.slice(0, at) : '') + 'window.DW_EXT=window.DW_EXT||{};DW_EXT.index=' + JSON.stringify(index) + ';\n';
if (next !== ixt) { fs.writeFileSync(ixf, next); changed.push('index.js'); }
console.log('apply-only: ' + only.join(', ') + ': ' + (changed.length ? 'written ' + changed.join(', ') : 'nothing changed'));
