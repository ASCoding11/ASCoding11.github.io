// runs the files js/city/landmarks/chelsea*.js without a browser and prints the x, z of every plain building they (and the big ones round them) leave out (chelsea-rows.py uses it): node chelsea-cuts.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../../js/city/landmarks/'), C = [], any = new Proxy(function () {}, { get: () => any, apply: () => any });
const L = new Proxy({ D: {}, style() {}, add(id, o) { (o.cut || []).forEach(c => C.push([c[0], c[1]])); } }, { get: (t, k) => k in t ? t[k] : any }); global.RP = { Landmarks: L };
const all = fs.readdirSync(D).filter(f => /^chelsea.*\.js$/.test(f) && !/rows|houses|lofts/.test(f)); all.sort((a, b) => (b === 'chelsea.js') - (a === 'chelsea.js') || (a < b ? -1 : 1)).forEach(f => new Function(fs.readFileSync(D + f, 'utf8'))());
// and the big ones of the other parts (the Flatiron once had a loft standing over it)
['midtown', 'towers', 'midwest', 'midwest2', 'midwest3', 'midwest4', 'midwest5', 'mideast', 'mideast-42', 'mideast-small', 'timessquare'].forEach(f => { try { new Function(fs.readFileSync(D + f + '.js', 'utf8'))(); } catch (e) { console.error('left out: ' + f + ' ' + e.message); } });
console.log(JSON.stringify(C));
