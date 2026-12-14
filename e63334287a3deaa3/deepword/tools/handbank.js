/*
 * Head files for lists that are hand-written only. Run in this folder after adding a list to prompts.js when there
 * is no data feed for it (and so nothing for build.js to fetch):
 *     node tools/handbank.js          write bank/l-<list>.js for every list a prompt uses that has no bank file yet,
 *                                     and add it to bank/index.js
 *     node tools/curate.js apply      then write each new list's curated line and its count
 * It needs no cache and never touches a list that already has a bank file. The head it writes is what build.js writes
 * for a list with no feed: the first spelling of every answer in prompts.js, in order, and no fame. A later full build
 * rewrites these files the same way, so nothing here has to be kept in step by hand.
 */
'use strict';
const fs = require('fs'), path = require('path');
const game = require('./game.js');
const bank = path.join(__dirname, '..', 'bank'), ixFile = path.join(bank, 'index.js');
const src = fs.readFileSync(ixFile, 'utf8'), at = src.indexOf('DW_EXT.index='), end = src.lastIndexOf('}');
if (at < 0 || end < at) throw new Error('bank/index.js is not in the shape build.js writes');
const index = JSON.parse(src.slice(at + 13, end + 1));
const header = '/* Deepword answer data, built by tools/build.js from prompts.js and free data (see tools/SOURCES.md). Do not edit by hand. */\n';
const q = s => JSON.stringify(s);
let made = 0;
for (const p of game.BANK.prompts) {
  const key = p[2];
  if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(game.BANK.lists, key) || index[key]) continue;
  const names = game.parseList(game.BANK.lists[key]).map(e => e.raw);
  if (names.some(n => /[;|"\\]/.test(n))) throw new Error('the list "' + key + '" has a name with ; | " or \\ in it');
  const f = game.fileOf(key);
  fs.writeFileSync(path.join(bank, f + '.js'), header + 'DW_EXT.add(' + q(key) + ',' + q(names.join(';')) + ',"");\n');
  index[key] = [f, names.length];
  made++;
}
if (made) fs.writeFileSync(ixFile, src.slice(0, at + 13) + JSON.stringify(index) + src.slice(end + 1));
console.log(made ? 'wrote ' + made + ' head file' + (made === 1 ? '' : 's') + ' and bank/index.js; now run: node tools/curate.js apply' : 'every list a prompt uses has a bank file already');
