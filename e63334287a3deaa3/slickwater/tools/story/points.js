// Where things stand in the rooms, for the story: the points of every room's file (assets/rooms/*.bin), in the room's own metres, written to js/story/points.js.
// A room's own points are only there once it has come in, and a mission has to know them before that (the goal's mark, a start inside). node tools/story/points.js after
// Rooms has changed one; tests/story-check.js says when it's needed.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), ROOT = path.join(__dirname, '../..'), DIR = path.join(ROOT, 'assets/rooms/'), OUT = path.join(ROOT, 'js/story/points.js');
exports.make = function () {
  const all = {}; for (const f of fs.readdirSync(DIR).filter(f => /\.bin$/.test(f)).sort()) {
    const b = zlib.gunzipSync(fs.readFileSync(DIR + f)), n = b.readUInt32LE(0), h = JSON.parse(b.slice(4, 4 + n).toString()), L = h.points || (h.head && h.head.points) || []; const o = all[f.replace('.bin', '')] = {};
    L.forEach(q => { o[q.name] = [q.x, q.y, q.z, q.yaw].map(v => Math.round(v * 100) / 100); });
  }
  return "/* Made by tools/story/points.js out of assets/rooms: name → x, y, z, yaw in the room's own metres. Don't edit. */\nRP.Story.POINTS = {\n" + Object.keys(all).map(k => '  ' + k + ': ' + JSON.stringify(all[k]).replace(/"([a-z][A-Za-z0-9_]*)":/g, '$1:').replace(/"/g, "'")).join(',\n') + '\n};\n';
};
exports.OUT = OUT; if (require.main === module) { const s = exports.make(); fs.writeFileSync(OUT, s); console.log(s.length + ' bytes, ' + (s.match(/\[/g) || []).length + ' points'); }
