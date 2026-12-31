// Streets whose lanes ran partly over a curb, moved sideways with their paint so that they lie on the roadway of the tiles' own ground: [piece, the
// lanes along it, the lanes against it] in cm from its line.   node tools/streets/shift.js [write]   (writes roads.json and paint.json: raise VERSION
// in js/city/roads.js and ?v= in js/city/paint.js). It sets lanes, so it can run again.
const fs = require('fs'), D = __dirname + '/../..', R = JSON.parse(fs.readFileSync(D + '/assets/city/roads.json')), P = JSON.parse(fs.readFileSync(D + '/assets/streets/paint.json'));
[[9441, [], [-265, -525]],      // South St, by the East River park
 [1199, [150], [-110]]          // Monroe St, narrow and two ways
].forEach(([i, f, r]) => {
  const e = R.E[i], was = e[16].concat(e[17]), now = f.concat(r), by = Math.round(now.reduce((a, v, k) => a + v - was[k], 0) / now.length), q = P.R.find(q => q[0] === i); if (was.length !== now.length) throw new Error('lanes of ' + i);
  e[16] = f; e[17] = r; if (q) { q[3] = f; q[4] = r; q[7].forEach(b => { b[1] += by; }); } console.log(i, R.names[e[2]], was.join(' '), '->', now.join(' '), q ? 'paint too' : 'no paint of its own');
});
// E 33 St between Second and First Avenue goes both ways, a painted island in its middle and cars parked at both curbs (seen on the aerial pictures); the
// graph had two lanes one way and the parked cars along the island
{ const i = 4128, e = R.E[i]; e[7] = 3; e[16] = [440]; e[17] = [-90]; P.R = P.R.filter(q => q[0] !== i); const a = R.N.slice(e[0] * 4, e[0] * 4 + 2), b = R.N.slice(e[1] * 4, e[1] * 4 + 2);
  P.R.push([i, Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2), e[16], e[17], -390, 785, [[17, 440, 192, 1], [17, -90, 192, -1], [0, -275, 10, 0], [0, 665, 10, 0]]]); P.R.sort((x, y) => x[0] - y[0]); console.log(i, R.names[e[2]], 'both ways'); }
if (process.argv[2] === 'write') { fs.writeFileSync(D + '/assets/city/roads.json', JSON.stringify(R)); fs.writeFileSync(D + '/assets/streets/paint.json', JSON.stringify(P)); console.log('written'); }
