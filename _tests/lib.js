// Small tools for the tests: they run a page's own code, cut out of its file, with plain Node and nothing to install.
// Run them all from the repo folder: node --test "_tests/*.test.js"
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), BR = path.join(ROOT, 'e63334287a3deaa3');
const src = f => fs.readFileSync(path.join(f[0] === '/' ? ROOT : BR, f), 'utf8');
// One function (or method) out of a file, from its first words to its closing brace.
function fn(file, head) {
  const s = src(file), i = s.indexOf(head);
  if (i < 0) throw new Error(file + ' no longer has "' + head + '"');
  let d = 0, q = null;
  for (let k = s.indexOf('{', i + head.length - 1); k < s.length; k++) {
    const c = s[k];
    if (q) { if (q === '//') { if (c === '\n') q = null; } else if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === '/' && s[k + 1] === '/') { q = '//'; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') d++;
    if (c === '}' && --d === 0) return s.slice(i, k + 1);
  }
  throw new Error('no end to ' + head);
}
// The one line of a file that holds some words.
function line(file, words) {
  const l = src(file).split('\n').filter(x => x.includes(words));
  if (l.length !== 1) throw new Error(file + ': ' + l.length + ' lines with "' + words + '"');
  return l[0];
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
module.exports = { src, fn, line, clamp, BR, ROOT };
