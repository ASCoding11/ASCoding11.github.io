// Every place the story sends you to can be got to: no marker stands inside a wall, and where you have to stand there is
// room to stand near enough. Plays each chapter with the bot (it jumps from place to place) and looks at each goal as it is given.
//   node tests/goals.js [chapters, e.g. 1,5]      PORT=8001 looks at another copy
const { chromium } = require('playwright'), path = require('path');
process.env.CP = '0'; delete process.env.FLY; delete process.env.SCENES; process.env.T = '1';
(async () => {
  const chs = (process.argv[2] || '1,2,3,4,5').split(','), base = `http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  await Promise.all(chs.map(async ch => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => { bad++; console.log('BAD  page error', e.message); });
    await p.goto(base + `?test&q=low&ch=${ch}`); await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 180000 });
    process.env.CH = ch; delete require.cache[path.join(__dirname, 'story.js')]; const steps = require('./story.js');
    await p.evaluate(steps[1].do);
    const r = await p.evaluate(() => {
      const X = TL, K = X.Kit, W = X.W, out = [], seen = {}, re = K.reach, lo = {}; X.R.draw = d => X.emit('drawn', d);
      const inside = (x, y, z) => W.near(x, z, 1, []).some(l => { if (l.nocol || y < l.y0 + .05 || y > l.y1 - .05) return false; W.toLocal(l, x, z, lo); return Math.abs(lo.x) < l.hx && Math.abs(lo.z) < l.hz; });
      K.reach = function (p, r, text, o) { o = o || {}; const it = re.apply(this, arguments); return (function* () { let n = 0, first = true; while (true) { const v = it.next(); if (v.done) return v.value; if (first) { first = false; const q = X.Hud.marks.go ? X.Hud.marks.go.p : p; const id = [q.x | 0, q.y | 0, q.z | 0].join();
        if (!seen[id]) { seen[id] = 1; let near = 99; if (o.stand) for (let i = 0; i < 400; i++) { const a = i * 2.4, d = r * Math.sqrt(i / 400), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, y = W.ground(x, z, q.y + 1, .3).y, e = Math.hypot(d, y + .95 - q.y); if (e < r && !W.blocked(x, y + .1, z, .5, 1.7)) near = Math.min(near, e); }
          out.push({ text: text || '', id, inside: inside(q.x, q.y, q.z), stand: !!o.stand, near, r }); } } yield v.value; } })(); };
      for (let i = 0; i < 900 * 60 && X.Menu.at !== 'end' && !X.Menu.failing; i++) { window.__bot(1 / 60); X.In.update(1 / 60); X.Main.tick(1 / 60); }
      return { out, end: X.Menu.at === 'end' };
    });
    if (!r.end) { bad++; console.log(`BAD  chapter ${ch}: did not get to the end`); }
    r.out.forEach(q => { const no = q.inside ? 'inside a wall' : q.stand && q.near > q.r * .75 ? 'nowhere to stand near it' : ''; if (no) bad++; console.log(`${no ? 'BAD ' : 'ok  '} chapter ${ch}, ${q.text || 'go on'} (${q.id})${q.stand ? ': nearest place to stand ' + q.near.toFixed(1) + ' m, may be ' + q.r : ''}${no ? ': ' + no : ''}`); });
  }));
  console.log(bad ? 'BAD: ' + bad : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
