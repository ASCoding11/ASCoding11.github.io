/* The files everybody adds lines to (js/list.js, tests/tour.json), after a merge: node tests/list-check.js
 * Every script is there, none is named twice, nothing of a conflict is left, and all parse. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), D = path.join(__dirname, '..'); let bad = 0; const no = t => { bad++; console.log('BAD ' + t); };
const s = fs.readFileSync(D + '/js/list.js', 'utf8'), L = eval('(' + s.match(/var LIST = (\{[\s\S]*?\n  \});/)[1] + ')'), all = Object.values(L).join(' ').trim().split(/\s+/), seen = new Set();
if (/^[<>=|]{7}/m.test(s + fs.readFileSync(__dirname + '/tour.json', 'utf8'))) no('a conflict is left');
for (const f of all) { if (seen.has(f)) no(f + ' stands twice in js/list.js'); seen.add(f); const p = D + '/js/' + f + '.js'; if (!fs.existsSync(p)) { no('js/' + f + '.js is missing'); continue; } if (/^(<{7}|>{7})/m.test(fs.readFileSync(p, 'utf8'))) no(f + ': a conflict is left'); try { execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' }); } catch (e) { no(f + ' does not parse: ' + String(e.stderr).split('\n')[4]); } }
if (L.landmarks.trim().split(/\s+/).pop() !== 'city/landmarks/walls') no('city/landmarks/walls has to be the last of the landmarks');
const t = JSON.parse(fs.readFileSync(__dirname + '/tour.json', 'utf8')).filter(v => v.at), n = new Set(); for (const v of t) { const k = v.area + ' ' + v.name; if (n.has(k)) no('tour.json has ' + k + ' twice'); n.add(k); }
console.log(bad ? bad + ' to put right' : all.length + ' scripts and ' + t.length + ' views, all good'); process.exit(bad ? 1 : 0);
