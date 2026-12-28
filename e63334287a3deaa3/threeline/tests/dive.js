// node tests/dive.js [heroes]: with the line button held high over the roofs and nothing in reach, the hero dives instead of just dropping,
// and comes out of it well: into a line, into a roll, or (Pip) into a glide. About 20 s. Needs a server on 8000 from the repo's root (or PORT=).
const { chromium } = require('playwright');
const MEN = (process.argv[2] || 'pip,dez,marlow').split(',');
// seconds from the top of an 80 m drop to 18 m over the roof; a plain drop takes pip 2.70, dez 2.50, marlow 2.40; the dive 2.13, 1.98, 1.92
const MOST = { pip: 2.4, dez: 2.2, marlow: 2.15 };
let bad = 0;
const ok = (good, words) => { if (!good) bad++; console.log((good ? 'ok   ' : 'BAD  ') + words); };
(async () => {
  for (const hero of MEN) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });   // one browser each: a second page in the same one can hang while loading
    const p = await b.newPage({ viewport: { width: 480, height: 270 } });
    p.on('pageerror', e => { bad++; console.log('BAD  page error: ' + e.message.slice(0, 200)); });
    await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await p.addInitScript(() => { let s = 1; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; window.AudioContext = window.webkitAudioContext = undefined; });
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=brawl&foe=hand&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(() => {
      const G = TL.G, P = G.player, B = P.b, dt = 1 / 60, find = TL.Lines.find, on = B.ev; let landed = null;
      const t = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) t(); TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; P.god = true; for (const f of G.foes) { f.gone = true; f.alive = false; }
      B.ev = function (k, x, y) { if (k === 'land' && !landed) landed = { vy: x, roll: !!y }; return on.apply(this, arguments); };
      // from the back edge of the roof: a dive carries the hero a good way forward
      const c0 = B.c, q = TL.W.boxes.filter(q => Math.abs(q.y1 - B.floor) < .1 && !q.yaw && Math.abs(q.x - c0.x) < q.hx && Math.abs(q.z - c0.z) < q.hz).sort((a, b) => b.hz - a.hz)[0];
      const x = P.pos.x, z = q.z - q.hz + 1.5, long = q.hz * 2, roof = B.floor, over = () => B.c.y - 1 - roof;
      const drop = (high, keys, till) => { P.place(x, roof + high, z, 0); landed = null; let dived = 0, i = 0; for (; i < 600 && !landed && !(till && till(i)); i++) { t(keys(i)); if (B.diving) dived++; } return { s: i / 60, dived, landed, stun: B.stun || 0, mode: B.mode }; };
      TL.Lines.find = () => null; const line = () => ({ sprint: 1 });
      const out = { fast: drop(80, line, () => over() < 18), all: drop(80, line), none: drop(80, () => ({})), low: drop(14, line), long };
      // a roof edge comes into reach on the way down: a real place to hold, handed back once the dive is under way
      TL.Lines.find = c => B.diving && over() < 45 ? { x: c.x, y: c.y + 20, z: c.z + 14, nx: 0, ny: 1, nz: 0, box: null, side: 1 } : null;
      out.line = drop(80, line, () => B.mode === 'swing'); out.line.still = B.diving && B.mode === 'swing'; TL.Lines.find = () => null;
      out.glide = drop(80, () => B.diving || B.kite ? { sprint: 1, jump: 1 } : { sprint: 1 }, () => B.kite); out.glide.kite = !!B.kite; TL.Lines.find = find; return out;
    });
    const { fast, all, none, low, line, glide } = r;
    ok(fast.s <= MOST[hero], `${hero}, nothing to hold: ${fast.s.toFixed(2)} s from 80 m up to the lower roofs (at most ${MOST[hero]})`);
    ok(all.dived > 0 && all.landed && all.landed.roll && !all.stun, `${hero}, the dive ends in a roll, not a stun` + (all.landed ? ` (${all.landed.vy.toFixed(0)} m/s)` : ': never landed'));
    ok(!none.dived, `${hero}, no line asked for, no dive`);
    ok(!low.dived, `${hero}, a 14 m drop is no dive`);
    ok(line.dived > 0 && line.mode === 'swing' && !line.still, `${hero}, a line in reach ends the dive in a swing`);
    if (hero === 'pip') ok(glide.kite, 'pip, Jump held in the dive opens the glide');
    await b.close();
  }
  console.log(bad ? bad + ' bad' : 'all ok'); process.exit(bad ? 1 : 0);
})();
