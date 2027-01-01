// runs the landmark files without a browser, in the order of js/list.js, and prints the x, z of every plain building they leave out, but for those made from our own lists (chelsea-rows.py and chelsea-lofts.py use it): node chelsea-cuts.js
const fs = require('fs'), path = require('path'), J = path.join(__dirname, '../../js/'), C = [], any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : any, apply: () => any });
const soft = t => new Proxy(t, { get: (o, k) => k in o ? o[k] : any });
const L = soft({ D: {}, style() {}, add(id, o) { (o.cut || []).forEach(c => C.push([c[0], c[1]])); } }); global.RP = { Landmarks: L, Villages: soft({}) }; global.THREE = any; global.document = {};
const S = fs.readFileSync(J + 'list.js', 'utf8'), all = [...new Set(S.match(/city\/landmarks\/[\w-]+/g))].filter(f => /\/(chelsea|midtown|towers|midwest|mideast|timessquare|eastside)/.test(f) && !/(rows|houses|lofts|chelsearest|midwest-\w+)$/.test(f)); let n = 0;
all.forEach(f => { const c = C.length; try { new Function(fs.readFileSync(J + f + '.js', 'utf8'))(); } catch (e) { console.error('stopped in ' + f + ' after ' + (C.length - c) + ' cuts: ' + e.message.slice(0, 120)); } });
console.log(JSON.stringify(C));
