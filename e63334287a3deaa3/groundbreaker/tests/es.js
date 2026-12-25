/* Every string the game shows has its Spanish: node tests/es.js (reads the source; no browser). */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'js'), add = {};
global.window = global; global.GB = { on() {}, t: s => s }; global.BackRoomLang = { add: d => Object.assign(add, d) };
const ev = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8')); ev('lines.js'); ev('recaps.js'); ev('es.js');
let bad = 0; const miss = (s, w) => { bad++; console.log('no Spanish (' + w + '): ' + s); }, have = (s, w) => { if (s && /[a-z]{2}/.test(s) && !(s in add)) miss(s, w); };
for (const k in GB.LINES) { const l = GB.LINES[k]; if (!GB.ES[k]) miss(l[1], k); } for (const k in GB.ES) if (!GB.LINES[k]) miss(k, 'no such line');
for (const k in GB.RECAPS) for (const s of GB.RECAPS[k]) have(s, 'recap ' + k);
const files = ['chapter', 'stage', 'hud', 'use', 'menu', 'touch', 'main', 'levels/c1', 'levels/c2', 'levels/c3', 'levels/c4', 'levels/c5'];
const S = "'((?:[^'\\\\]|\\\\.)*)'", R = ['\\b(?:goal|tip|toast|skipHint|txt|btn|GB\\.t|GB\\.T|fail|reach)\\(' + S, '\\b(?:goal|label|head|sub|body|day|fail|tip|text|boss):\\s*' + S, '\\[\\[' + S + ', C\\.', '\\bcard\\([^;]*?,\\s*' + S + ',\\s*\\d'];
for (const f of files) { const t = fs.readFileSync(path.join(root, f + '.js'), 'utf8'); for (const r of R) for (const m of t.matchAll(new RegExp(r, 'g'))) have(m[1].replace(/\\'/g, "'"), f); }
const K = fs.readFileSync(path.join(root, 'hud.js'), 'utf8').match(/var KEYS = .*/)[0]; for (const m of K.matchAll(/\w: '([^']{3,})'/g)) if (!/^(Shift|Tab|W A S D|D-pad)$/.test(m[1])) have(m[1], 'keys');
for (const en in add) { const a = (en.match(/\{\w+\}/g) || []).sort().join(), b = (add[en].match(/\{\w+\}/g) || []).sort().join(); if (a !== b) { bad++; console.log('parts differ: ' + en); } }
console.log(bad ? bad + ' to fix' : 'every string has its Spanish (' + Object.keys(add).length + ')'); process.exit(bad ? 1 : 0);
