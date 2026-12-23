// MotionKit in Node, with every clip loaded: for tests and tools.  const MK = require('./motionkit/node.js')
const fs = require('fs'), path = require('path'), MK = require('./motionkit.js');
const dir = path.join(__dirname, 'clips');
MK.register(JSON.parse(fs.readFileSync(path.join(dir, 'clips.json'))));
for (const p of ['core', 'more']) { const b = fs.readFileSync(path.join(dir, p + '.bin')); MK.decodePack(p, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
if (fs.existsSync(path.join(__dirname, 'moves.js'))) require('./moves.js')(MK);
require('./presets.js')(MK); require('./actor.js')(MK);
module.exports = MK;
