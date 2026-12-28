// Every place the story sends you to can be got to: no marker hangs inside a house or a tower, and there is room near it to stand or fly.
// The bot plays each chapter to its end card and each new marker is looked at as it is given. Where the chapter flies him itself
// (through the sign in chapter 1) he has to arrive, not hang in the air until the time is up. About half a minute for all five.
//   node tests/goals.js [chapters, e.g. 1,5]      PORT=8001 looks at another copy
const { chromium } = require('playwright'), bot = require('./bot.js');
(async () => {
  const chs = (process.argv[2] || '1,2,3,4,5').split(','), base = `http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const no = s => { bad++; console.log('BAD ' + s); };
  const one = async ch => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => no(`ch ${ch} page error ${e.message.slice(0, 100)}`));
    await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await p.goto(base + `?test&q=low&ch=${ch}`); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 180000 });
    await p.evaluate(bot({ watch: 1 }));
    const r = await p.evaluate(() => {
      const X = GB, W = X.W, S = X.Stage, P = X.G.player, reach = S.reach, mark = X.Hud.mark, goal = X.Hud.goal, lo = {}, out = [], seen = {}, rides = []; X.R.draw = d => X.emit('drawn', d);
      const inside = q => W.near(q.x, q.z, 1, []).some(l => { if (l.nocol || q.y < l.y0 + .05 || q.y > l.y1 - .05) return false; W.toLocal(l, q.x, q.z, lo); return Math.abs(lo.x) < l.hx && Math.abs(lo.z) < l.hz; });
      let text = '', want = null, look = null, ride = 0, n = 0;
      S.reach = function (at, r, o) { want = { r, o: o || {} }; return reach.apply(this, arguments); };
      X.Hud.goal = function (s) { if (typeof s === 'string') text = s; return goal.apply(this, arguments); };
      X.Hud.mark = function (id, at, o) { mark.apply(this, arguments); if (id === 'goal') look = { at, o: o || {} }; };
      const check = () => {
        const q0 = typeof look.at === 'function' ? look.at() : look.at, q = { x: q0.x, y: q0.y, z: q0.z }, label = look.o.label || text, ring = look.o.up === 0 && !want; // a ring to fly through is 11 m
        const w = ring ? { r: 11, o: {} } : want || { r: look.o.r || 9, o: {} }, key = label + [q.x, q.y, q.z].map(v => Math.round(v / 5)).join(); want = look = null;
        if (seen[key]) return; seen[key] = 1; let land = 99, air = 99; const flat = w.o.flat ? 0 : .8;
        for (let i = 0; i < 500; i++) {
          const a = i * 2.4, d = w.r * Math.sqrt(i / 500), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d;
          for (const up of [1, 6]) { const y = W.ground(x, z, q.y + up, .3).y, e = Math.hypot(d, (q.y - y - .45) * flat); if (isFinite(y) && e < land && !W.blocked(x, y + .1, z, .5, 1.7)) land = e; }
          for (const dy of [-1, 1, 3]) { const y = q.y + dy, e = Math.hypot(d, (dy + .5) * flat); if (e < air && y > W.floor(x, y, z).y && !W.blocked(x, y - .9, z, .5, 1.8)) air = e; }
        }
        const near = w.o.land ? land : Math.min(land, air), at = [q.x, q.y, q.z].map(Math.round).join(' ');
        /* the one marker that belongs inside a house: the empty one he is told to knock down */
        out.push({ label, at, why: label !== 'Bring it down' && inside(q) ? 'is inside something solid' : near > w.r * .75 ? `has no room nearer than ${near.toFixed(1)} m, and counts within ${w.r} m` : '' });
      };
      for (; n < 900 * 60 && X.Menu.at !== 'end'; n++) {
        window.__bot(1 / 60); X.In.update(1 / 60); X.Main.tick(1 / 60); if (look) check();
        if (P.auto && !P.auto.bot) ride++; else if (ride) { rides.push(ride / 60); ride = 0; }
      }
      return { out, rides, t: Math.round(n / 60), end: X.Menu.at === 'end' };
    });
    console.log(`ch ${ch}: ${r.t} s of play, ${r.out.length} places${r.rides.length ? ', flown by the chapter ' + r.rides.map(t => t.toFixed(1)).join(' ') + ' s' : ''}`);
    if (!r.end) no(`ch ${ch} the bot did not get to the end card`);
    r.out.forEach(q => q.why && no(`ch ${ch} "${q.label}" at ${q.at} ${q.why}`)); r.rides.forEach(t => t > 3.5 && no(`ch ${ch} the chapter flew him for ${t.toFixed(1)} s and he never got there`));
    if (ch === '1' && !r.rides.length) no('ch 1 he was never flown through the sign');
    await p.close();
  };
  const go = async () => { while (chs.length) await one(chs.shift()); }; await Promise.all([go(), go()]);
  console.log(bad ? 'BAD: ' + bad : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ERR', e.message.slice(0, 300)); process.exit(2); });
