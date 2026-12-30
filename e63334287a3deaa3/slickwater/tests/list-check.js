/* The files everybody adds lines to (js/list.js, tests/tour.json), after a merge: node tests/list-check.js
 * Every script is there, none is named twice, nothing of a conflict is left, all parse, and no function is declared twice in one scope. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), D = path.join(__dirname, '..'); let bad = 0; const no = t => { bad++; console.log('BAD ' + t); };
// a function declared twice in one scope: the second quietly takes the first one's place, and whoever meant the first gets the other. Strings, patterns and remarks are stepped over
function twice(s) {
  const st = [{}], out = []; let i = 0, line = 1, prev = '';
  while (i < s.length) {
    const c = s[i]; if (c === '\n') { line++; i++; continue; } if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); line += s.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    if (c === '"' || c === "'" || c === '`') { i++; while (i < s.length && s[i] !== c) { if (s[i] === '\\') i++; if (s[i] === '\n') line++; i++; } i++; prev = 'x'; continue; }
    if (c === '/' && (prev === 'return' || /^$|^[=(,:;!&|?{}+\-*%<>~^[]$/.test(prev))) { let k = i + 1, set = false; for (; k < s.length && s[k] !== '\n'; k++) { if (s[k] === '\\') k++; else if (s[k] === '[') set = true; else if (s[k] === ']') set = false; else if (s[k] === '/' && !set) break; } if (s[k] === '/') { i = k + 1; while (/[a-z]/.test(s[i])) i++; prev = 'x'; continue; } }
    if (/[A-Za-z_$]/.test(c)) {
      let k = i; while (/[\w$]/.test(s[k] || '')) k++; const w = s.slice(i, k), m = w === 'function' && /^$|^[;{})]$/.test(prev) && /^function\s*\*?\s*([\w$]+)\s*\(/.exec(s.slice(i, i + 200)), T = st[st.length - 1];
      if (m) { if (Object.prototype.hasOwnProperty.call(T, m[1])) out.push(m[1] + ' (lines ' + T[m[1]] + ' and ' + line + ')'); T[m[1]] = line; } prev = /^(return|typeof|case|in|of|else|do)$/.test(w) ? 'return' : 'x'; i = k; continue;
    }
    if (c === '{') st.push({}); else if (c === '}' && st.length > 1) st.pop(); prev = c; i++;
  } return out;
}
const s = fs.readFileSync(D + '/js/list.js', 'utf8'), L = eval('(' + s.match(/var LIST = (\{[\s\S]*?\n  \});/)[1] + ')'), all = Object.values(L).join(' ').trim().split(/\s+/), seen = new Set();
if (/^[<>=|]{7}/m.test(s + fs.readFileSync(__dirname + '/tour.json', 'utf8'))) no('a conflict is left');
for (const f of all) { if (seen.has(f)) no(f + ' stands twice in js/list.js'); seen.add(f); const p = D + '/js/' + f + '.js'; if (!fs.existsSync(p)) { no('js/' + f + '.js is missing'); continue; } for (const w of twice(fs.readFileSync(p, 'utf8'))) no(f + ': two functions called ' + w); if (/^(<{7}|>{7})/m.test(fs.readFileSync(p, 'utf8'))) no(f + ': a conflict is left'); try { execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' }); } catch (e) { no(f + ' does not parse: ' + String(e.stderr).split('\n')[4]); } }
if (L.landmarks.trim().split(/\s+/).pop() !== 'city/landmarks/walls') no('city/landmarks/walls has to be the last of the landmarks');
const t = JSON.parse(fs.readFileSync(__dirname + '/tour.json', 'utf8')).filter(v => v.at), n = new Set(); for (const v of t) { const k = v.area + ' ' + v.name; if (n.has(k)) no('tour.json has ' + k + ' twice'); n.add(k); }
// a room's pictures are laid in stacks of one size (js/squeeze.js), so each has to be as large as its name says: one that isn't and the whole room stays empty
const TEX = D + '/assets/rooms/tex/';
function webp(f) { const b = fs.readFileSync(f), k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 16383) + 1, (v >>> 14 & 16383) + 1]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; }
for (const f of fs.readdirSync(TEX)) { const m = /\.(\d+)(\.nr)?\.webp$/.exec(f); if (!m) continue; const q = webp(TEX + f); if (q[0] !== +m[1] || q[1] !== +m[1]) no('assets/rooms/tex/' + f + ' is ' + q.join(' x ')); }
console.log(bad ? bad + ' to put right' : all.length + ' scripts and ' + t.length + ' views, all good'); process.exit(bad ? 1 : 0);
