// The Collections people glide, dash, float up and are knocked about without their walk ever hearing of it. This watches the hips
// and feet of all three kinds while they stand, fight, dash and are hit, and as the camera's distance switches the feet pass on and off:
// nothing may jump in one frame. It also watches the hands where the winding up of a blow turns into the strike. A jump is what one frame moves over and above the frames on either side of it, so a fast blow
// that takes several frames is not one. An assessor is 2.7 times a person's size, so a foot of his is allowed 20 cm, not 16.
// node tests/hips.js [collector,clerk,assessor]   PORT=8003 compares another copy
const { chromium } = require('playwright');
(async () => {
  const kinds = (process.argv[2] || 'collector,clerk,assessor').split(','), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' });
  await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 60000 });
  let bad = 0; const ok = (v, max, w) => { const good = v <= max; if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w.replace('#', v.toFixed(1) + ' cm') + ' (at most ' + max + ')'); };
  for (const kind of kinds) {
    const r = await p.evaluate(kind => {
      const G = GB.G, P = G.player, dt = 1 / 60, V = THREE.Vector3, out = {}, q = GB.R.q.lod, q0 = q.slice(); P.auto = {}; GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; P.frozen = false; P.god = true;
      const X = window._hx = window._hx || P.pos.x, Z = window._hz = window._hz || P.pos.z, floor = GB.W.floor(X, 50, Z).y; q[1] = 900;
      for (const how of ['stands', 'fights', 'is hit', 'dashes']) {
        G.foes.slice().forEach(f => f.remove && f.remove()); G.foes.length = 0; P.pos.set(X, floor, Z); P.pp && P.pp.copy(P.pos);
        const f = GB.Foe(kind, { x: X, y: floor, z: Z + 5, yaw: Math.PI, hold: how === 'fights' ? 0 : 1 }), a = f.actor, w = n => a.root.worldToLocal(a.bones[n].getWorldPosition(new V())).multiplyScalar(a.root.scale.x);
        const T = { hips: [], foot_l: [], foot_r: [] }, was = {}, sw = []; let near = true; f.wait = how === 'fights' ? .4 : 999;
        for (let i = 0; i < 60 * 11; i++) {
          if (how === 'fights') { f.wait = Math.min(f.wait, .4); P.hp = P.maxhp || 100; }
          if (how === 'is hit' && i % 45 === 30) f.hurt(1, { dir: new V(0, 0, i % 90 < 45 ? 1 : -1), force: 3, at: f.pos.clone(), from: P, kind: 'jab' });
          if (how === 'dashes') { const s = i % 50 < 48 ? .02 : -.48; f.pos.z += s; }   // backs off slowly, then half a metre forward in each of two frames
          if (i > 60 && i % 37 === 0) near = !near; q[0] = near ? 500 : 0;
          GB.In.update(dt); GB.Main.tick(dt); if (!f.actor || !a.root.parent) break; a.root.updateMatrixWorld(true); sw.push(i > 60 && i % 37 === 0);
          for (const n in T) { const v = w(n === 'hips' ? 'pelvis' : n); T[n].push(was[n] ? v.distanceTo(was[n]) * 100 : 0); was[n] = v; }
        }
        const o = out[how] = { hips: 0, feet: 0, turn: 0, n: T.hips.length };
        for (const n in T) for (let i = 62; i < T[n].length - 1; i++) { const j = T[n][i] - Math.max(T[n][i - 1], T[n][i + 1]), k = n === 'hips' ? (sw[i] ? 'turn' : 'hips') : 'feet'; if (j > o[k]) { o[k] = j; o[k + 'At'] = i + f.st; } }
        f.remove && f.remove();
      }
      // each kind of blow on its own, thrown from three metres off: the hands in the frames where the winding up turns into the strike, and the hips and feet as he glides in for it
      const acts = { collector: ['palm', 'reckon', 'levy'], clerk: ['palm', 'mark'], assessor: ['reckon', 'palm', 'mark', 'levy'] }[kind], o = out['strikes'] = { hips: 0, feet: 0, turn: 0, hand: 0, joins: 0, n: 0 }; q[0] = 500; q[1] = 900;
      for (const act of acts) for (let k = 0; k < 3; k++) {
        G.foes.slice().forEach(f => f.remove && f.remove()); G.foes.length = 0; P.pos.set(X, floor, Z); P.pp && P.pp.copy(P.pos);
        const f = GB.Foe(kind, { x: X, y: floor, z: Z + 3, yaw: Math.PI, hold: 1 }), a = f.actor, T = { pelvis: [], foot_l: [], foot_r: [], hand_l: [], hand_r: [] }, was = {}, join = []; f.hp = 9999;
        for (let i = 0; i < 115; i++) {
          f.wait = 999; if (i === 40 + k * 7) f.begin(act);
          GB.In.update(dt); GB.Main.tick(dt); if (!f.actor || !a.root.parent) break; a.root.updateMatrixWorld(true); o.n++;
          const b = f.bl; join.push(!!b && b.t >= b.tw && b.t < b.tw + 2.5 * dt); if (join[i] && !join[i - 1]) o.joins++;
          for (const n in T) { const v = a.root.worldToLocal(a.bones[n].getWorldPosition(new V())).multiplyScalar(a.root.scale.x); T[n].push(was[n] ? v.distanceTo(was[n]) * 100 : 0); was[n] = v; }
        }
        for (const n in T) for (let i = 30; i < T[n].length - 1; i++) { const h = n.slice(0, 4) === 'hand', w = h ? 'hand' : n === 'pelvis' ? 'hips' : 'feet'; if (h && !join[i]) continue; const j = T[n][i] - Math.max(T[n][i - 1], T[n][i + 1]); if (j > o[w]) { o[w] = j; o[w + 'At'] = act + i; } }
        f.remove && f.remove();
      }
      q[0] = q0[0]; q[1] = q0[1]; return out;
    }, kind);
    for (const how in r) { const o = r[how], s = kind + ' ' + how + ': '; if (o.n < 200) { bad++; console.log('  BAD  ' + s + 'only seen for ' + o.n + ' frames'); }
      ok(o.hips, 6, s + 'the hips jump # in one frame'); ok(o.turn, 4, s + 'they jump # as the camera comes near or leaves'); ok(o.feet, kind === 'assessor' ? 20 : 16, s + 'a foot jumps #'); if (how === 'strikes') { if (o.joins < 6) { bad++; console.log('  BAD  ' + s + 'only ' + o.joins + ' blows seen'); } ok(o.hand, kind === 'assessor' ? 12 : 8, s + 'a hand jumps # as the winding up turns into the strike'); } if (process.env.WHERE) console.log('       ' + JSON.stringify(o)); }
  }
  if (errs.length) { bad++; console.log('  BAD  page errors: ' + errs.join(' | ')); }
  await b.close(); console.log(bad ? bad + ' wrong' : 'all ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(String(e).slice(0, 400)); process.exit(1); });
