// Someone staggered, and hit again before their head has cleared (foe.js):   node tests/dizzy.js        PORT=
//   the pose he sways in must fade as he is thrown, not be gone in one frame: measured from the hips, no hand or foot may jump. Every kind, hit at eight moments of the stagger, from the front and from the side.
//   Nothing here is left to chance: Math.random is a fixed list, begun again for each go.
const { chromium } = require('playwright');
const FAR = .5; // metres, a hand or a foot in one frame, for someone of ordinary size
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0; const ok = (w, c, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'BAD  ') + w + (x === undefined ? '' : ': ' + x)); };
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no fault in the page', false, (e.stack || e.message).slice(0, 300))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' }); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  const rows = await p.evaluate(() => {
    const G = GB.G, P = G.player, V = THREE.Vector3, dt = 1 / 60, X = P.pos.x, Z = P.pos.z, floor = GB.W.floor(X, 50, Z).y, out = [], ENDS = ['left hand', 'right hand', 'left foot', 'right foot'];
    GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; GB.Cam.cine = null; P.frozen = false; P.god = true; P.auto = {};
    const step = () => { GB.In.update(dt); GB.Main.tick(dt); };
    for (const [kind, mass] of [['collector', 1], ['clerk', .8], ['assessor', 2.6]]) for (const side of [0, 1]) for (const wait of [6, 14, 22, 30, 42, 54, 66, 80]) {
      let r = 12345; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
      G.foes.forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0; P.place(X, floor, Z, 0); P.vel.set(0, 0, 0); G.hit = 0; for (let i = 0; i < 10; i++) step();
      const f = GB.Foe(kind, { x: X, y: floor, z: Z + 6, yaw: Math.PI, hold: 1, hp: 9999 }); f.wait = 99; if (!G.foes.includes(f)) G.foes.push(f); for (let i = 0; i < 40; i++) step();
      const a = f.actor, at = n => a.bones[n].getWorldPosition(new V()), ends = () => { const c = at('pelvis'), q = a.root.quaternion.clone().invert(); return ['hand_l', 'hand_r', 'foot_l', 'foot_r'].map(n => at(n).sub(c).applyQuaternion(q)); };
      f.set('stag'); f.stagT = 1.7; f.show('brake', 14); for (let i = 0; i < wait; i++) step();
      const was = f.st, go = { kind, side, wait, was, jump: 0 }; let last = ends(); f.hurt(5, { dir: side ? new V(.9, .3, .3).normalize() : new V(0, .3, 1).normalize(), force: 40 * mass, kind: 'punch', how: 'right' }); go.st = f.st;
      for (let i = 0; i < 30; i++) { step(); const e = ends(); e.forEach((v, k) => { const d = v.distanceTo(last[k]) / a.root.scale.x; if (d > go.jump) { go.jump = d; go.end = ENDS[k]; go.at = i + 1; } }); last = e; }
      out.push(go);
    }
    return out;
  });
  for (const kind of ['collector', 'clerk', 'assessor']) for (const side of [0, 1]) {
    const all = rows.filter(r => r.kind === kind && r.side === side), w = `${kind}, hit from ${side ? 'the side' : 'the front'}`, top = all.reduce((m, r) => r.jump > m.jump ? r : m);
    ok(`${w}: staggered, then thrown`, all.every(r => r.was === 'stag' && r.st === 'flung'), all.map(r => r.was + '>' + r.st).filter((q, i, l) => l.indexOf(q) === i).join(' '));
    ok(`${w}: no hand or foot jumps`, top.jump <= FAR, `${top.jump.toFixed(2)} m at most (${top.end}, frame ${top.at}, hit ${(top.wait / 60).toFixed(2)} s in); ${all.map(r => r.jump.toFixed(2)).join(' ')}`);
  }
  console.log(bad ? bad + ' BAD' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
