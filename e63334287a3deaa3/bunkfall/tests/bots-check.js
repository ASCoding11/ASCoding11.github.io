// Checks the bots' choices (the block between the BOT CHOICES marks in ../index.html) without a browser:
//   node e63334287a3deaa3/bunkfall/tests/bots-check.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = src.match(/\/\/ \[BOT CHOICES[^\n]*\n([\s\S]*?)\/\/ BOT CHOICES\]/);
if (!m) { console.error('BOT CHOICES block not found'); process.exit(1); }
const BB = new Function(m[1] + 'return BB')();
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.error('FAIL', what); } };

// who to fight (lowest wins); foe(level, metres, current, hp, hit us, by our bed)
ok(BB.foe(0, 8, 1, 3, 1, 1) === 8, 'Easy only looks at distance');
ok(BB.foe(1, 8, 0, 20, 0, 0) === 8, 'a healthy stranger is just a distance');
ok(BB.foe(1, 8, 1, 8, 1, 1) === -3, 'everything counts together');
ok(BB.foe(1, 13, 0, 8, 0, 0) === 11 && BB.foe(2, 15, 0, 3, 0, 0) === 15, 'low health counts only as near as its bar shows');
ok(BB.foe(1, 9, 0, 20, 1, 0) < BB.foe(1, 6, 0, 20, 0, 0), 'someone hitting us beats someone 3 m nearer');
ok(BB.foe(1, 9, 0, 20, 1, 0) > BB.foe(1, 4, 0, 20, 0, 0), 'but not someone 5 m nearer');
ok(BB.foe(1, 7, 1, 20, 0, 0) < BB.foe(1, 6, 0, 20, 0, 0), 'no swapping on a small difference');

// leaving someone across open sky; leave(level, metres, hit us or by our bed, gap)
ok(!BB.leave(0, 9, false, true), 'Easy still goes after anyone');
ok(BB.leave(1, 9, false, true) && BB.leave(2, 9, false, true), 'Normal and Hard leave a foe over a gap');
ok(!BB.leave(1, 9, true, true), 'unless they hit us or are at our bed');
ok(!BB.leave(1, 9, false, false), 'or there is ground between');
ok(!BB.leave(1, 6, false, true), 'or they are close');

// finishing a dig; finish(level, seconds left, metres to the foe)
ok(!BB.finish(0, 0.1, 14), 'Easy never finishes first');
ok(!BB.finish(1, 1.4, 8) && BB.finish(1, 1.4, 9), 'Normal finishes a bare bed with the foe 9 m off');
ok(BB.finish(2, 1.4, 6) && !BB.finish(2, 1.4, 5), 'Hard at 6 m');
ok(!BB.finish(2, 1.4, 1), 'nobody ignores someone beside them for a whole bed');
ok(BB.finish(1, 0.3, 1), 'but the last moment of a dig is worth it');

console.log(`${n - bad}/${n} passed`);
process.exit(bad ? 1 : 0);
