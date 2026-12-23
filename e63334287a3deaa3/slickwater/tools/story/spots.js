// Which places do the missions ask of a room that the room (js/story/points.js), my own additions (K.more) and the sets don't have? Those fall back to the sidewalk. node tools/story/spots.js
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../../js/'), RP = { Story: {} }; new Function('RP', fs.readFileSync(DIR + 'story/points.js', 'utf8'))(RP); const P = RP.Story.POINTS, kit = fs.readFileSync(DIR + 'story/kit.js', 'utf8'), SAME = eval('(' + kit.match(/var SAME = (\{[^}]*\})/)[1] + ')');
const sets = fs.readdirSync(DIR + 'sets').map(f => fs.readFileSync(DIR + 'sets/' + f, 'utf8')).join('\n');
for (const f of fs.readdirSync(DIR + 'story').filter(f => /^m\d\d\.js$/.test(f))) {
  const s = fs.readFileSync(DIR + 'story/' + f, 'utf8'), more = {}, miss = {}; let m, re = /K\.more\.(\w+) = (\{[\s\S]*?\n  \});/g; while ((m = re.exec(s))) more[m[1]] = eval('(' + m[2] + ')');
  const pre = {}; re = /function (\w+)\(n, f, r\) \{ return K\.spot\('(\w+)\.' \+ n/g; while ((m = re.exec(s))) pre[m[1]] = m[2];
  const ask = (n) => { const i = n.indexOf('.'), id = n.slice(0, i), k = n.slice(i + 1); if (i < 0) return; const has = (a, b) => P[a] && (P[a][b] || Object.keys(P[a]).some(q => b.endsWith('*') && q.startsWith(b.slice(0, -1)))) || more[a] && (more[a][b] || Object.keys(more[a]).some(q => b.endsWith('*') && q.startsWith(b.slice(0, -1)))); if (has(id, k)) return; const t = SAME[n]; if (t && has(...t.split('.'))) return; (miss[id] = miss[id] || new Set()).add(k); };
  re = /\b(\w+)\('([\w.]+)'( \+)?/g; while ((m = re.exec(s))) { if (pre[m[1]]) ask(pre[m[1]] + '.' + m[2] + (m[3] ? '*' : '')); else if (m[1] === 'spot') ask(m[2] + (m[3] ? '*' : '')); }
  const set = id => new RegExp("Sets\\.define\\('" + id + "'").test(sets); console.log(f, Object.keys(miss).map(k => k + (P[k] ? '' : set(k) ? ' (a set)' : ' (NO ROOM)') + ': ' + [...miss[k]].join(' ')).join(' | ') || 'all there');
}
const { make, OUT } = require('./points.js'); if (make() !== fs.readFileSync(OUT, 'utf8')) console.log("points.js isn't what the room files say: node tools/story/points.js");
