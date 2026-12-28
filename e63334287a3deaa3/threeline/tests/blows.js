// How an ordinary enemy's blow is thrown: raised slowly through the warning, then struck at full speed. The whole blow
// used to be played in slow motion to fill the warning, so it landed like a push.
//   node tests/blows.js [hand,heavy]      needs a server on 8000 from the repo's root, or PORT=
const { chromium } = require('playwright');
const kinds = (process.argv[2] || 'hand,heavy').split(','), WARN = { hand: .62, heavy: .88 }, HARD = { hand: 20, heavy: 30 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; let bad = 0; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=pip`, { waitUntil: 'load' });
  await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 60000 });
  const ok = (v, min, max, words, unit) => { const f = !(v >= min && v <= max); if (f) bad++; console.log((f ? ' BAD ' : '  ok ') + words + ': ' + (+v).toFixed(2) + (unit ? ' ' + unit : '') + (f ? '   wanted ' + min + ' to ' + max : '')); };
  for (const kind of kinds) {
    const r = await p.evaluate(kind => {
      const G = TL.G, P = G.player, dt = 1 / 60, V = THREE.Vector3, q = TL.R.q.lod; TL.R.draw = d => TL.emit('drawn', d); P.god = true; q[0] = 500; q[1] = 900;
      let luck = 1; Math.random = () => { luck = luck * 16807 % 2147483647; return luck / 2147483647; };   // the same fight each time, so the same code gives the same answer
      const at = window._at = window._at || P.pos.clone(), blows = {}, cut = { n: 0, jump: 0, turn: 0, up: 0 };
      const start = () => { G.foes.slice().forEach(f => { f.alive = false; f.gone = true; f.a.setVisible(false); }); G.foes.length = 0; P.place(at.x, at.y, at.z, 0); return TL.Foes.man(kind, 'clip', at.x, at.y, at.z + 1.8, { yaw: Math.PI, hp: 9999 }); };
      const hand = f => f.a.root.worldToLocal(f.a.bones.hand_r.getWorldPosition(new V())).multiplyScalar(f.a.root.scale.y || 1), tick = f => { if (f.pos.distanceTo(at) > 14) f.pos.set(at.x, at.y, at.z + 4); P.pos.copy(at); TL.In.fake = {}; TL.In.update(dt); TL.Main.tick(dt); f.a.root.updateMatrixWorld(true); return hand(f); };
      let f = start(), cur = null, prev = '';
      for (let i = 0; i < 60 * 30; i++) { const h = tick(f); if (f.st === 'wind') { if (prev !== 'wind') cur = { n: f.mv ? f.mv.name : '-', h: [] }; cur.h.push(h); } else if (prev === 'wind' && cur) { cur.h.push(h); (blows[cur.n] = blows[cur.n] || []).push(cur.h); cur = null; } prev = f.st; }
      const R = {}; for (const n in blows) { const all = blows[n].map(h => { const end = h[h.length - 1], far = h.map(v => v.distanceTo(end)), top = Math.max(...far); let k = far.length - 1; while (k > 0 && far[k] < top * .85) k--; return { warn: h.length * dt, strike: (far.length - 1 - k) * dt, swing: top }; }), mid = k => all.map(o => o[k]).sort((x, y) => x - y)[all.length >> 1]; R[n] = { n: all.length, warn: mid('warn'), strike: Math.max(...all.map(o => o.strike)), swing: mid('swing') }; }
      // knocked out of it with the arm up: it comes down, and doesn't snap down
      for (let k = 0; k < 48; k++) { f = start(); let i = 0, was = null; for (; i < 900 && f.st !== 'wind'; i++) tick(f); if (f.st !== 'wind') continue; for (i = 0; i < 6 + k % 6 * 4 && f.st === 'wind'; i++) was = tick(f); if (f.st !== 'wind') continue; cut.n++; f.hurt(4, { dir: new V(0, 0, 1), force: 2, from: P.pos.clone(), kind: 'jab' }); f.wait = 9; const turns = []; for (i = 0; i < 45; i++) { const pel = f.a.bones.pelvis.quaternion.clone(), h = tick(f); cut.jump = Math.max(cut.jump, h.distanceTo(was)); turns.push(f.a.bones.pelvis.quaternion.angleTo(pel) * 180 / Math.PI); was = h; } for (i = 1; i < 44; i++) { const o = turns[i] - Math.max(turns[i - 1], turns[i + 1]); cut.turn = Math.max(cut.turn, o); } const m = f.a.moveOf && f.a.moveOf('swing') || f.a.moveOf && f.a.moveOf('chop') || f.a.moveOf && f.a.moveOf('bigSwing'); if (m && !m.old && f.st !== 'wind') cut.up++; }
      /* a hit hard enough to break his wind-up, early, halfway and late in it. Both hands are watched: the left one, off the handle, used to whip round and down */
      const both = f => ['hand_l', 'hand_r'].map(b => f.a.root.worldToLocal(f.a.bones[b].getWorldPosition(new V())).multiplyScalar(f.a.root.scale.y || 1)), hard = { n: 0, jump: 0, at: '' };
      for (const hit of ['strike', 'pull', 'trip']) for (const late of [12, 24, 36]) {
        f = start(); let i = 0, was; for (; i < 900 && f.st !== 'wind'; i++) tick(f); for (i = 0; i < late && f.st === 'wind'; i++) tick(f); if (f.st !== 'wind') continue; was = both(f);
        f.hurt(1, { kind: hit, dir: new V(0, 0, 1), how: 'r', at: f.aim.clone() }); f.wait = 9; if (f.st === 'wind') continue; hard.n++;
        for (i = 0; i < 40 && !f.rag; i++) { tick(f); const now = both(f); now.forEach((h, s) => { const d = h.distanceTo(was[s]); if (d > hard.jump) { hard.jump = d; hard.at = hit + ' ' + late + ' frames in, ' + (s ? 'right' : 'left') + ' hand'; } }); was = now; }
      }
      return { R, cut, hard };
    }, kind);
    const names = Object.keys(r.R); ok(names.length, kind === 'hand' ? 2 : 1, 3, kind + ', different blows seen');
    for (const n of names) { const o = r.R[n]; ok(o.warn, WARN[kind] - .06, WARN[kind] * 1.7, kind + ' ' + n + ' (' + o.n + ' of them), the warning before it lands lasts', 's'); ok(o.strike, .03, .2, kind + ' ' + n + ', the strike itself takes no longer than', 's'); ok(o.swing, .25, 2, kind + ' ' + n + ', his fist comes from', 'm away'); }
    ok(r.cut.n, 40, 48, kind + ', times he was knocked out of one'); ok(r.cut.jump * 100, 0, 20, kind + ', knocked out of it his hand never jumps more than', 'cm in a frame'); ok(r.cut.turn, 0, 6, kind + ', knocked out of it his hips never snap round', 'degrees more than in the frames beside it'); ok(r.cut.up, 0, 0, kind + ', blows still running three quarters of a second later');
    ok(r.hard.n, 6, 9, kind + ', times a harder hit broke one off'); ok(r.hard.jump * 100, 0, HARD[kind], kind + ', then neither hand jumps more than (' + r.hard.at + ')', 'cm in a frame');
  }
  ok(errs.length, 0, 0, 'page errors' + (errs[0] ? ' ' + errs[0] : '')); await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('BAD ' + String(e).slice(0, 400)); process.exit(1); });
