// From afar (and on the bridges) a building under 128 m is drawn from the City's tiles, close by from downtownoffice.js. This gives the tile the material and the
// rhythm of windows of our model, so that nothing changes colour when you come near:
// (tools/city/seenbin.py does the colour for every hand-made house; this adds the kind of front for those over 40 m, which are seen over the roofs)
//   node tools/landmarks/downtown/farlook.js        writes the entries marked "as its model" into tools/city/fixes/downtown.json (leaves all others alone); the lead runs tools/city/fixes.py
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../..') + '/', F = R + 'tools/city/fixes/downtown.json';
let src = fs.readFileSync(R + 'js/city/landmarks/downtownoffice.js', 'utf8'); const out = {};
src = src.replace(/\n  Object\.keys\(T\)\.forEach\(function \(n\) \{\n    var id = 'ft'/, "\n  OUT.T = T; OUT.D = D; return;\n$&"); const ST = {}, PL = {};
const L = new Proxy({ D: PL, style: (n, o, p) => { ST[n] = Object.assign({}, ST[p] || {}, o); }, plans: o => Object.assign(PL, o), town: () => 0, add: () => 0 }, { get: (o, k) => k in o ? o[k] : (o[k] = Object.assign(function () { return []; }, {})) });
L.kin = L.style; new Function('window', 'RP', 'OUT', 'THREE', src.replace(/\(function \(\) \{/, '(function () {'))({ RP: { Landmarks: L } }, { Landmarks: L, City: {}, M: {} }, out, {});
const W = [...fs.readFileSync(R + 'js/city/walls.js', 'utf8').matchAll(/^    '([a-z]+): (\w+) \| (#\w+) \|/gm)].map(m => ({ n: m[1], tex: m[2], c: m[3] })), GL = /glass|mirror|metal|steel|aluminium|bronze|champagne/;
const lab = h => { let q = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92), x = (q[0] * .4124 + q[1] * .3576 + q[2] * .1805) / .9505, y = q[0] * .2126 + q[1] * .7152 + q[2] * .0722, z = (q[0] * .0193 + q[1] * .1192 + q[2] * .9505) / 1.089, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const kind = { brick: 'brick', brickbuff: 'brick', brickmix: 'brick', stone: 'stone', ashlar: 'stone', concrete: 'stone', stucco: 'stone' };
const L0 = JSON.parse(fs.readFileSync(F, 'utf8')).filter(e => !/ as its model$/.test(e.name)), taken = new Set(L0.map(e => e.at.map(v => Math.round(v)).join()));
const add = [], OTHERS = ['washington140'];   // (done in towers.json)
for (const n in out.T) { if (OTHERS.includes(n)) continue;
  const d = out.D['ft' + n]; if (!d || d.l[d.l.length - 1][1] < 40) continue; const at = d.c, s = ST[out.T[n][0]]; if (!s || taken.has(at.map(v => Math.round(v)).join())) continue;
  const glass = s.f0 && s.w / s.bay > .88 && s.h / s.fh > .75, a = lab(s.wall), M = W.filter(m => glass ? GL.test(m.n) && !/gold|copper/.test(m.n) : !GL.test(m.n) && (kind[m.tex] === kind[s.tex]) && !/^iron|^paint|corten|zinc/.test(m.n));
  const best = M.map(m => { const b = lab(m.c); return [Math.hypot(a[0] - b[0], 1.4 * (a[1] - b[1]), 1.4 * (a[2] - b[2])), m]; }).sort((p, q) => p[0] - q[0])[0];
  const w = s.w / s.bay, form = glass ? 'glass' : s.dep > .8 && s.h / s.fh < .65 && w > .85 ? 'decks' : w > .88 ? 'ribbon' : s.span ? 'stripe' : kind[s.tex] === 'brick' ? (s.w < 1.3 ? 'prewar' : 'postwar') : s.tex === 'stone' && s.w < 1.4 && s.py > 1 ? 'limestone' : 'grid';
  add.push({ name: n + ' as its model', at, form, mat: best[1].n, _: +best[0].toFixed(1) });
}
if (process.argv.includes('-v')) add.forEach(e => console.log(e.name, e.form, e.mat, e._)); add.forEach(e => delete e._);
fs.writeFileSync(F, '[\n' + L0.concat(add).map(e => ' ' + JSON.stringify(e)).join(',\n') + '\n]\n'); console.log(add.length, 'written,', L0.length, 'left as they were');
