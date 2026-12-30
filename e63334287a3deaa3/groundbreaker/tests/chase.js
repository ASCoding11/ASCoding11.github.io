// Flying after someone you have knocked away, and hitting them again (hero.js, stepChase):   node tests/chase.js        PORT=
//   the arm he flies with drawn back is the arm he hits with; the fist is out and at them on the frame the hit lands, not still drawn back; the hand never jumps;
//   it still lands soon; and if there is nobody left to hit, the arm comes down. Every blow of the chain, aimed level, up and down, from near and from far.
const { chromium } = require('playwright');
const FAR = 1.4, HAND = .3, LATE = 1.1, DOWN = .5; // the fist to the middle of the one it hits, a hand in one frame (metres), and the longest a chase and the arm coming down may take (seconds)
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0; const ok = (w, c, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'BAD  ') + w + (x === undefined ? '' : ': ' + x)); };
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no fault in the page', false, (e.stack || e.message).slice(0, 300))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' }); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  const rows = await p.evaluate(() => {
    const G = GB.G, P = G.player, V = THREE.Vector3, dt = 1 / 60, aim = new V(0, 0, 1), out = [], S = P.S, a = P.actor || P.body;
    GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; GB.Cam.cine = null; P.frozen = false; P.god = true; P.auto = {};
    for (const k of ['fly', 'boost', 'leap', 'punch', 'hay', 'chase', 'clap', 'dodge', 'slam', 'grab']) P.can[k] = true;
    const look = new V(); Object.defineProperty(GB.Cam, 'fwd', { get: () => look.copy(aim) });
    const step = () => { GB.In.update(dt); GB.Main.tick(dt); }, at = n => a.bones[n].getWorldPosition(new V());
    const clear = () => { G.foes.forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0; };
    const start = (chain, far, y) => {
      clear(); aim.set(0, 0, 1); P.auto = {}; P.place(0, 80, 0, 0); P.vel.set(0, 0, 0); for (let i = 0; i < 50; i++) { P.vel.set(0, 0, 0); step(); } P.S.chase = null;
      const f = GB.Foe('collector', { x: P.pos.x, y: P.pos.y, z: P.pos.z + far, yaw: Math.PI, hold: 1, hp: 9999 }); f.wait = 99; if (!G.foes.includes(f)) G.foes.push(f); step();
      f.vel.set(0, 6, 34); f.flungT = 1.5; f.st = 'flung'; f.t = 0; P.S.last = f; P.S.lastT = 0; P.S.chain = chain - 1; aim.set(0, y, 1).normalize(); G.hit = 0; return f;
    };
    const hurtOf = f => { const h = f.hurt; let got = null; f.hurt = function (d, x) { if (x && x.kind === 'chase') got = got || { how: x.how, to: f.c.clone().sub(P.pos).sub({ x: 0, y: 1, z: 0 }) }; return h.apply(this, arguments); }; return () => got; };
    for (const far of [8, 40]) for (const [chain, y, aimed] of [[1, 0, 'level'], [2, 0, 'level'], [3, 0, 'level'], [1, 1, 'up'], [2, -1, 'down']]) {
      const f = start(chain, far, y), got = hurtOf(f), r = { far, chain, aimed, jump: 0, n: 0 }; let last = null, wind = null; P.auto = { fire: 1, _fire: true };
      for (let i = 0; i < 110 && !got(); i++) {
        step(); P.auto = {}; r.n = i + 1; const hip = at('pelvis'), h = ['hand_l', 'hand_r'].map(n => at(n).sub(hip));
        if (P.S.show && P.S.show.on && P.S.show.tw > 5) wind = P.S.show.a; if (last && !(P.S.show && P.S.show.on && P.S.show.tw < 5)) h.forEach((q, k) => { r.jump = Math.max(r.jump, q.distanceTo(last[k])); }); last = h;
      }
      const g = got(); r.how = g && g.how; if (g) { const m = g.to, hands = r.how === 'left' ? ['hand_l'] : r.how === 'over' ? ['hand_l', 'hand_r'] : ['hand_r'], hip = at('pelvis'); r.fist = Math.max(...hands.map(n => at(n).sub(hip).distanceTo(m))); r.out = Math.min(...hands.map(n => at(n).sub(hip).length())); r.body = m.length(); r.wind = wind; r.blow = P.S.show.a; }
      let prev = null; r.after = 0; for (let i = 0; i < 30; i++) { const hip = at('pelvis'), h = ['hand_l', 'hand_r'].map(n => at(n).sub(hip)); if (prev) h.forEach((q, k) => { r.after = Math.max(r.after, q.distanceTo(prev[k])); }); prev = h; step(); }
      out.push(r);
    }
    { const f = start(1, 60, 0), r = { gone: 1 }; P.auto = { fire: 1, _fire: true }; step(); P.auto = {}; for (let i = 0; i < 8; i++) step(); r.held = !!(P.S.chase && P.S.show && P.S.show.on); f.alive = false; f.gone = true; r.t = 9; for (let i = 0; i < 90; i++) { step(); const l = a.layers.hit; if (!P.S.show.on && l.w < .05) { r.t = i / 60; break; } } out.push(r); }
    return out;
  });
  const n = x => x === undefined || x === null ? 'none' : typeof x === 'number' ? x.toFixed(2) : x;
  for (const r of rows) {
    if (r.gone) { ok('a chase with nobody left to hit: the arm comes down', r.held && r.t <= DOWN, `held ${r.held}, down after ${n(r.t)} s`); continue; }
    const w = `${r.far} m away, blow ${r.chain} aimed ${r.aimed}`;
    ok(`${w}: it lands`, r.how && r.n / 60 <= LATE, `${r.how} after ${n(r.n / 60)} s`); ok(`${w}: the arm drawn back is the arm that hits`, r.wind && r.wind === r.blow, `${r.wind} then ${r.blow}`);
    ok(`${w}: the fist is there when it lands`, r.fist <= FAR, `${n(r.fist)} m from them, body ${n(r.body)}, arm ${n(r.out)}`); ok(`${w}: no hand jumps`, r.jump <= HAND, `${n(r.jump)} m in a frame on the way, ${n(r.after)} after`);
  }
  console.log(bad ? bad + ' BAD' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
