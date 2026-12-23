// runs the villages' files without a browser and prints every x, z they ask V.cut for (build.py uses it): node cuts.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../../js/city/landmarks/'), C = [];
const area = P => { let a = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return a / 2; };
const wound = P => { if (area(P) > 0) return P; const Q = []; for (let i = P.length - 2; i >= 0; i -= 2) Q.push(P[i], P[i + 1]); return Q; };
global.RP = { Landmarks: { Kit: function () {}, S: {}, list: [], style() {}, add() {}, wound, area, norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross: () => [0, 1, 0] } }; global.THREE = {}; const cons = console; global.console = { warn() {}, log() {} };
const run = f => new Function(fs.readFileSync(D + f, 'utf8'))(), all = fs.readdirSync(D).filter(f => /^village.*\.js$/.test(f)), first = ['villagekit.js', 'villagehouse.js'];
first.forEach(run); const V = RP.Villages; V.IRON = []; V.ROWS = []; V.MID = new Proxy({}, { get: (t, k) => { if (typeof k === 'string' && k.indexOf(',') > 0) C.push(k.split(',').map(Number)); return [0, 0]; } });
['villages.js'].concat(all.filter(f => first.indexOf(f) < 0 && f !== 'villages.js' && !/data|rows/.test(f))).forEach(run); cons.log(JSON.stringify(C));
