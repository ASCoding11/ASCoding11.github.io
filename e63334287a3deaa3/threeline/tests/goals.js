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
      // in every fight, once: thrown off it (far below, or out in the street) and left there, he is brought back up to where he can stand
      const falls = [], had = [], tick = () => { X.In.update(1 / 60); X.Main.tick(1 / 60); }, ok = v => v.toArray().every(Number.isFinite), fall = a => { let P = X.G.player, n = 0; for (; n < 40 && (X.G.cine || P.dead); n++) { X.In.fake = {}; tick(); P = X.G.player; } P.god = true; P.b.place(a.x0 - 24, Math.max(1.2, a.y - 38), (a.z0 + a.z1) / 2, 0); let t = 0; const on = () => { const c = X.G.player.c; return c.x > a.x0 - 1 && c.x < a.x1 + 1 && c.z > a.z0 - 1 && c.z < a.z1 + 1 && Math.abs(c.y - .95 - a.y) < 1; }; X.In.fake = {}; for (; t < 22 && ok(X.G.player.c) && !on(); t += 1 / 60) tick(); for (let i = 0; i < 50; i++) tick(); P = X.G.player; const c = P.c; P.god = false;
        falls.push({ y: Math.round(a.y), t, bad: !ok(c) || !ok(X.R.camera.position) ? 'he is nowhere' : !on() ? 'he is not back on it' : W.blocked(c.x, c.y - .8, c.z, .3, 1.5) ? 'he is inside something' : '' }); };
      for (let i = 0; i < 900 * 60 && X.Menu.at !== 'end' && !X.Menu.failing; i++) { if (K.ring && !had.includes(K.ring)) { had.push(K.ring); fall(K.ring); } window.__bot(1 / 60); X.In.update(1 / 60); X.Main.tick(1 / 60); }
      const P = X.G.player; return { out, falls, end: X.Menu.at === 'end', why: JSON.stringify({ failing: X.Menu.failing, menu: X.Menu.at, goal: X.Hud.goalText, scene: !!X.G.cine, at: P && P.c.toArray().map(Math.round), mode: P && P.b.mode, pulls: K.pulls.length, foes: X.G.foes.filter(f => f.alive).map(f => [f.kind || f.tag, f.st, ...f.c.toArray().map(Math.round)]), log: Auto.log.slice(-4) }) };
    });
    for (const f of r.falls) { if (f.bad) bad++; console.log(`${f.bad ? 'BAD ' : 'ok  '} chapter ${ch}, off the fight at ${f.y} m: ${f.bad || 'back up after ' + f.t.toFixed(1) + ' s'}`); } if (!r.falls.length) { bad++; console.log(`BAD  chapter ${ch}: no fight was seen`); }
    if (!r.end) { bad++; console.log(`BAD  chapter ${ch}: did not get to the end: ${r.why}`); }
    r.out.forEach(q => { const no = q.inside ? 'inside a wall' : q.stand && q.near > q.r * .75 ? 'nowhere to stand near it' : ''; if (no) bad++; console.log(`${no ? 'BAD ' : 'ok  '} chapter ${ch}, ${q.text || 'go on'} (${q.id})${q.stand ? ': nearest place to stand ' + q.near.toFixed(1) + ' m, may be ' + q.r : ''}${no ? ': ' + no : ''}`); });
  }));
  console.log(bad ? 'BAD: ' + bad : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
