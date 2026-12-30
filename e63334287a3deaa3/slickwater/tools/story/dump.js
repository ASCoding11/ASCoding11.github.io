/* Every written line as JSON, for voice.py: node tools/story/dump.js > lines.json   [{ of, who, via, mood, en, es, id }] */
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '../..'); global.window = global;
global.RP = { t: s => s, on() {}, emit() {}, sys: { add() {} }, G: {}, settings: {}, part: () => ({ flags: {} }) };
const run = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), f); run('js/talk.js');
fs.readdirSync(path.join(root, 'js/story/lines')).sort().forEach(f => run('js/story/lines/' + f));
const T = RP.Talk, out = [], seen = {}, bad = T.check(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
for (const k in T.S) T.S[k].L.forEach(l => { if (!l.en || !l.who) return; const id = T.hash(l.who, l.en), n = T.S[k].of + id; if (seen[n]) return; seen[n] = 1; out.push({ of: T.S[k].of, scene: k, who: l.who, via: l.via, mood: l.mood, en: l.en, es: l.es, id }); });
console.log(JSON.stringify(out));
