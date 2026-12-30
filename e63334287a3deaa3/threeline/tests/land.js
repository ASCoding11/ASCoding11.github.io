// Coming down: the arms must not be whipped down, and no foot may be left hanging over the floor.
//
// Two faults, both just after he touches down:
//   - the standing pose came in all at once and the falling pose was gone in about three frames, so his raised arms were whipped down at 30-40 cm a frame;
//   - he touches down a frame before his body is drawn on the floor. The feet were planted in that frame, 30-40 cm up, and stayed there while he crouched,
//     with his knees folded to his chest.
//
//   node tests/land.js [heroes]        every hero: a hop, a 7 metre and a 14 metre drop. PORT=8003 compares another copy
const { chromium } = require('playwright'), PORT = process.env.PORT || 8000, ANKLE = 20, HAND = { pip: 26, dez: 33, marlow: 30 };   // cm (their arms are not the same length)
let bad = 0, n = 0;
const ok = (good, w) => { n++; if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const one = async hero => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = [];
    p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(() => {
      const G = TL.G, P = G.player, dt = 1 / 60, out = [];
      TL.R.draw = d => TL.emit('drawn', d);
      const t = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) t();
      TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; TL.Kit.ring = null; TL.slow = () => {}; TL.hitstop = () => {}; P.god = true;
      const a = P.actor || P.body, home = P.pos.clone();
      (TL.Foes.list || G.foes || []).forEach(f => { f.wait = 999; if (f.pos) f.pos.x += 60; });
      for (const [name, h] of [['a hop', 0], ['a 7 m drop', 7], ['a 14 m drop', 14]]) {
        P.place(home.x, home.y, home.z, 0);
        for (let i = 0; i < 45; i++) t();
        if (h) P.place(home.x, home.y + h, home.z, 0);
        let up = false, touch = -1, prev = null, ankle = 0, hand = 0;
        for (let i = 0; i < 220 && (touch < 0 || i < touch + 25); i++) {
          t(!h && i < 6 ? { jump: 1, _jump: i === 0 } : {});
          const y = P.pos.y - home.y;
          if (y > 0.4) up = true;
          if (up && touch < 0 && y < 0.06) touch = i;
          // against his body, as it is drawn: that trails the place he stands by one step
          const w = ['hand_l', 'hand_r', 'foot_l', 'foot_r'].map(k => a.bones[k].getWorldPosition(new THREE.Vector3()).sub(a.root.position));
          if (prev && touch >= 0) hand = Math.max(hand, w[0].distanceTo(prev[0]), w[1].distanceTo(prev[1]));
          if (touch >= 0 && i >= touch + 3 && i <= touch + 8) ankle = Math.max(ankle, w[2].y, w[3].y);
          prev = w;
        }
        out.push({ name, high: h > 10, touch, hand: Math.round(hand * 100), ankle: Math.round(ankle * 100) });
      }
      return out;
    });
    for (const x of r) {
      ok(x.touch > 0, `${hero}: ${x.name} comes down`);
      ok(x.hand <= HAND[hero], `${hero}: after ${x.name} the arms come down, not whipped down (${x.hand} cm in the fastest frame, at most ${HAND[hero]})`);
      // a hop has him coming down on one leg with the other still tucked, and a 7 m drop was no worse than now, so only the high drop says where a foot is left
      if (x.high) ok(x.ankle <= ANKLE, `${hero}: after ${x.name} both feet are down (higher ankle ${x.ankle} cm, at most ${ANKLE})`);
    }
    ok(!errs.length, `${hero}: no errors${errs.length ? ': ' + errs[0] : ''}`);
    await p.close();
  };
  for (const h of (process.argv[2] || 'pip,dez,marlow').split(',')) await one(h);
  await b.close();
  console.log(bad ? `\n${bad} of ${n} BAD` : `\nall ok: ${n}`);
  process.exitCode = bad ? 1 : 0;
})();
