/*
 * Where to stand: turns a street corner into numbers for tests/tour.json (and the other way round).
 *   node tests/spot.js "7 Av & W 38 St, up, right, 20, 10" ...     on 7 Av by W 38 St, looking uptown (up down east west), on the right sidewalk (left right mid), 20 m on, head 10 degrees up; a sixth number turns it right
 *   node tests/spot.js at 885 2262                                 which corner is that
 */
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..'), args = process.argv.slice(2);
global.window = global; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.THREE = {}; global.performance = require('perf_hooks').performance;
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(path.join(dir, f.split('?')[0]))) });
['core', 'sys', 'city/roads'].forEach(f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8')));
const src = fs.readFileSync(path.join(__dirname, 'fly.html'), 'utf8'), i = src.indexOf('  function where(t) {'), where = eval('(' + src.slice(i, src.indexOf('\n  }\n', i) + 4).trim() + ')');
RP.Roads.load().then(() => {
  if (args[0] === 'at') return console.log(RP.Roads.corner(+args[1], +args[2]));
  args.forEach(a => { const w = where(a); if (w.x == null) return; console.log(JSON.stringify([+w.x.toFixed(1), +w.y.toFixed(1), +w.z.toFixed(1), Math.round(((w.yaw % 360) + 360) % 360), w.pitch]), ' ', a, '|', RP.Roads.corner(w.x, w.z)); });
});
