// Every English line a player can read, and whether it has Spanish; and what is said two ways.   node tests/screens/spanish.cjs [all]
// It reads the scripts, it doesn't run them: words handed to RP.t(), HUD.card() and the like, and the fields of missions, places and lines. Needs acorn (ACORN=its folder)
const fs = require('fs'), path = require('path'), vm = require('vm'), AC = process.env.ACORN || '/opt/node-tools/node_modules'; const acorn = require(AC + '/acorn'), walk = require(AC + '/acorn-walk');
const JS = path.join(__dirname, '../../js'), files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const WORDS = new Map(), twice = [], short = f => path.relative(JS, f);
function add(en, es, f) { const w = WORDS.get(en); if (w && w[0] !== es) twice.push([en, w[0] + ' (' + w[1] + ')', es + ' (' + f + ')']); WORDS.set(en, [es, f]); }
const str = n => !n ? null : n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'BinaryExpression' && n.operator === '+' ? (a => a[0] != null && a[1] != null ? a[0] + a[1] : null)([str(n.left), str(n.right)]) : null;
const all = n => !n ? [] : n.type === 'ConditionalExpression' ? [...all(n.consequent), ...all(n.alternate)] : n.type === 'LogicalExpression' ? [...all(n.left), ...all(n.right)] : n.type === 'ArrayExpression' ? n.elements.flatMap(all) : str(n) != null ? [str(n)] : [];
const CALL = /^(t|say|card|hint|toast|ask|note|feed|title|again|shout|call|objective|tell|fail)$/, FIELD = /^(label|title|blurb|line|text|hint|obj|objective|why|goal|desc|sub|note|say|t|name|tips|unit|verb)$/, USED = new Map();
const WORDS_HAS = s => RAW.has(s), RAW = { has: s => /\s$/.test(s) && WORDS.has(s) };
const use = (s, f, how) => { if (WORDS_HAS(s)) return; s = s.trim(); if (s.length < 2 || !/[a-zA-Z]{2}/.test(s) || !/[ A-Z]/.test(s) || /^[#.\/]|^[a-z]+[A-Z]\w*$|[{}<>;=]{2}|\.(js|webp|glb|bin|json)\b|^(data:|https?:)/.test(s)) return; if (!USED.has(s)) USED.set(s, []); USED.get(s).push(f + ':' + how); };
for (const f of files(JS)) {
  const src = fs.readFileSync(f, 'utf8'); let tree; try { tree = acorn.parse(src, { ecmaVersion: 'latest', locations: true }); } catch (e) { console.log('cannot read ' + short(f)); continue; }
  const es = f.includes('/es/'); walk.simple(tree, {
    CallExpression(n) { const c = n.callee, k = c.type === 'MemberExpression' && !c.computed ? c.property.name : c.type === 'Identifier' ? c.name : ''; if (k === 'add' && c.object && c.object.name === 'BackRoomLang' && n.arguments[0].type === 'ObjectExpression') n.arguments[0].properties.forEach(p => { const v = str(p.value); if (v != null) add(p.key.value != null ? String(p.key.value) : p.key.name, v, short(f) + ':' + p.loc.start.line); });
      if (!es && CALL.test(k)) n.arguments.forEach(a => all(a).forEach(s => use(s, short(f), k))); },
    Property(n) { if (!es && FIELD.test(n.key.name || n.key.value)) all(n.value).forEach(s => use(s, short(f), n.key.name)); }
  });
}
module.exports = { WORDS, USED, twice };
const PAT = [...WORDS.keys()].filter(k => /\{\w+\}/.test(k)).map(k => new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+') + '$')), miss = [...USED].filter(([s]) => !WORDS.has(s) && !PAT.some(p => p.test(s)));
console.log(WORDS.size + ' in Spanish, ' + twice.length + ' said two ways'); twice.forEach(q => console.log('  2x ' + q.join(' | '))); console.log(miss.length + ' that may have none'); if (process.argv[2]) miss.forEach(([s, w]) => console.log('  ' + w[0] + '  ' + s));
