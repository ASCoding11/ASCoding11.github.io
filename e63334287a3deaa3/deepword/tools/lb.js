/*
 * Looks things up in Linguabase's categories table (CC0, see SOURCES.md): 72,802 topics, each with its member
 * words sorted by how familiar they are. A curator uses it to find real answers a list is missing, then checks
 * each one by hand before adding it under [add] in tools/curated/ (a member that fits loosely is not an answer).
 *     node lb.js melt                 topics whose name or other names contain "melt", biggest first
 *     node lb.js "^things that"       the argument is a regular expression (case ignored)
 *     node lb.js = "sticky things"    one topic in full: its members by familiarity, then the loosely fitting ones
 * Needs tools/cache/lb_categories.tsv.gz (categories/categories.full.tsv.gz from the Linguabase dataset; the
 * cache is not committed). Topics Linguabase marks as sensitive are left out: this is a school game.
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const f = path.join(__dirname, 'cache', 'lb_categories.tsv.gz');
if (!fs.existsSync(f)) { console.error('missing ' + f + ' (see the comment at the top of this file)'); process.exit(1); }
const args = process.argv.slice(2);
if (!args.length) { console.error('usage: node lb.js <regex>   or   node lb.js = "<topic name>"'); process.exit(1); }
const exact = args[0] === '=' ? String(args[1] || '').toLowerCase() : null;
const re = exact == null ? new RegExp(args[0], 'i') : null;
const lines = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').split('\n');
const unq = s => { s = String(s || ''); return s[0] === '"' && s[s.length - 1] === '"' ? s.slice(1, -1).replace(/""/g, '"') : s; };
const hits = [];
for (let i = 1; i < lines.length; i++) {
  const c = lines[i].split('\t'); if (c.length < 12) continue;
  const name = unq(c[0]), alt = unq(c[10]);
  if (exact != null ? name.toLowerCase() !== exact : !(re.test(name) || re.test(alt))) continue;
  if (!/^(neutral|none|)$/i.test(c[7]) || !/^(none|)$/i.test(c[8])) continue; // sensitive topic or innuendo: skip
  hits.push({ name, n: +c[1] || 0, core: unq(c[3]), loose: unq(c[4]), suit: c[5], strength: c[6], alt, fam: unq(c[11]) });
}
hits.sort((a, b) => b.n - a.n);
if (!hits.length) { console.log('no topic matches'); process.exit(0); }
if (exact == null) {
  console.log(hits.length + ' topics (members, game suitability 1-5, how well the topic holds together 1-5):');
  for (const h of hits.slice(0, 60)) console.log('  ' + h.name + '  [' + h.n + ', ' + h.suit + ', ' + h.strength + ']' + (h.alt && h.alt !== '-' ? '  also: ' + h.alt : ''));
  if (hits.length > 60) console.log('  … ' + (hits.length - 60) + ' more: narrow the search');
  console.log('\nnode lb.js = "<topic>" prints one in full.');
} else {
  for (const h of hits) {
    console.log('== ' + h.name + ' (' + h.n + ' members; suitability ' + h.suit + ', strength ' + h.strength + ')');
    for (const part of h.fam.split(/;\s*/)) if (part.trim()) console.log('  ' + part.trim());
    if (h.loose && h.loose !== '-') console.log('  FITS LOOSELY (check each before using): ' + h.loose);
  }
}
