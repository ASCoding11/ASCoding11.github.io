/* Every English line of the missions a player reads apart from the dialogue (goals, prompts, titles, medals, why it was lost), from the source.
 *   node tools/story/words.js          those without Spanish in js/es/story.js · --all all of them.  tests/story-check.js uses need(). */
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../..'), S = `('(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*")`;
const un = s => (0, eval)(s);
exports.all = () => {
  const out = new Set(), files = fs.readdirSync(path.join(dir, 'js/story')).filter(f => /\.js$/.test(f));
  files.forEach(f => {
    const t = fs.readFileSync(path.join(dir, 'js/story', f), 'utf8').replace(/^\s*\/\/.*$/gm, ''), add = re => { let m; while ((m = re.exec(t))) m.slice(1).forEach(q => q && /^['"]/.test(q) && out.add(un(q))); };
    add(new RegExp(`\\b(?:title|blurb|text|sub):\\s*${S}`, 'g')); add(new RegExp(`K\\.(?:tip|meter)\\(${S}`, 'g')); add(new RegExp(`RP\\.t\\(${S}`, 'g'));
    // whole sentences anywhere else: a capital, then small letters, and a space (labels, names of marks, why it was lost)
    let m; const re = new RegExp(S, 'g'); t.split('\n').forEach(l => { while ((m = re.exec(l))) { const s = un(m[1]); if (/^[A-Z$"“¡{][^=<>#]*$/.test(s) && (/ /.test(s) || /^[A-Z][a-z]{3,}$/.test(s)) && !/console|\bgradient|Georgia|^[A-Z][a-z]+ [0-9]+px/.test(l.slice(Math.max(0, m.index - 14), m.index) + s)) out.add(s); } });
  });
  return [...out].filter(s => s.trim() && !['Room', 'Pete', 'Nell', '$', 'Pete follows the player badly'].includes(s) && !/^(BoxGeometry|Float32BufferAttribute)/.test(s));
};
exports.need = es => exports.all().filter(s => !es[s]);
if (require.main === module) {
  const es = {}; global.window = { BackRoomLang: { add: o => Object.assign(es, o) } }; global.BackRoomLang = window.BackRoomLang;
  fs.readdirSync(path.join(dir, 'js/es')).forEach(f => (0, eval)(fs.readFileSync(path.join(dir, 'js/es', f), 'utf8')));
  const L = process.argv[2] === '--all' ? exports.all() : exports.need(es); console.log(L.join('\n')); console.error(L.length + ' lines');
}
