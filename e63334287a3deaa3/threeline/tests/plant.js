// Feet stay where they are planted in kicks and punches. Real chains on an enemy who can't fall: how far each foot slides while its ball is on the ground,
// and, with the button pressed faster and faster, how far a foot lurches in one frame when one move cuts another short.
//   node tests/plant.js [hero]      PORT= another server
const { chromium } = require('playwright'), PORT = process.env.PORT || 8000;
// the most a foot may slide in one of these moves, in cm, as an average (before: dez's kick 29, his whirl 124, pip's hop kick 37;
// punches: dez's cross 53, pip's jab 80, cross 37, hook 46, marlow's right 76, left 39, uppercut 49)
const MOST = { dez: { jab: 45, kick: 20, whirl: 55, cross: 40 }, pip: { hopKick: 22, jab: 30, cross: 25, hook: 30 }, marlow: { right: 18, left: 26, haymaker: 25, uppercut: 18 } };
// the most a foot may lurch: how much further it goes in one frame than in the frames before and after it, in cm (before: pip 25, dez 30, marlow 27)
const LURCH = 18;
const BENT = 145, CLIMB = 7; // an uppercut: degrees at the elbow (180 is a straight arm), and cm
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  let bad = 0, n = 0; const say = (ok, what) => { n++; if (!ok) bad++; console.log(ok ? '  ok' : ' BAD', what); };
  for (const hero of process.argv[2] ? [process.argv[2]] : Object.keys(MOST)) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.addInitScript(() => { let s = 1; window.__seed = v => { s = v; }; window.AudioContext = window.webkitAudioContext = undefined; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 60000 });
    const r = await p.evaluate(() => {
      const V = THREE.Vector3, G = TL.G, P = G.player, a = P.actor, dt = 1 / 60, M = {};
      TL.R.draw = () => {}; const tick = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) tick();
      TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; P.god = true; TL.Kit.ring = null; TL.slow = () => {}; TL.hitstop = () => {};
      for (const f of G.foes) { f.gone = true; f.alive = false; }
      const X = P.pos.x, Y = P.pos.y, Z = P.pos.z;
      for (let round = 1; round <= 2; round++) for (const every of [13, 22, 30]) {
        window.__seed(round * 7919 + every); P.place(X, Y, Z, 0); for (let i = 0; i < 40; i++) tick(); P.god = true;
        const f = TL.Foes.man('hand', 'clip', X, Y, Z + 1.6, { yaw: Math.PI, hp: 9999, hush: 1 }); let old = null, was = null, cur = null;
        for (let i = 0; i < 300; i++) {
          tick(i % every < 2 ? { fire: 1 } : {}); a.root.updateMatrixWorld(true);
          const y = a.root.position.y, now = (a.moves || []).filter(m => !m.old && !m.def.proc).pop() || null, q = {};
          if (now !== was) { was = now; cur = null; if (now) { cur = M[now.name] = M[now.name] || { n: 0, l: 0, r: 0 }; cur.n++; } }
          for (const s of ['l', 'r']) { q[s] = a.bones['ball_' + s].getWorldPosition(new V()); q[s].h = q[s].y - y; if (old && cur && q[s].h < .05 && old[s].h < .05) cur[s] += Math.hypot(q[s].x - old[s].x, q[s].z - old[s].z); }
          /* an uppercut goes up: from the moment it lands the elbow stays bent and the fist keeps climbing */
          if (now && now.name === 'uppercut' && now.t > .24 && now.t < .36) {
            const g = k => a.bones[k + now.def.hand].getWorldPosition(new V()), s = g('upperarm_'), e = g('lowerarm_'), h = g('hand_'), m = M.uppercut;
            m.bend = Math.max(m.bend || 0, 180 - e.clone().sub(s).angleTo(h.clone().sub(e)) * 57.3); if (cur.from === undefined || now !== cur.of) { cur.of = now; cur.from = h.y; cur.top = h.y; (m.up = m.up || []).push(0); }
            cur.top = Math.max(cur.top, h.y); m.up[m.up.length - 1] = cur.top - cur.from;
          }
          old = q;
        }
        f.gone = true; f.alive = false; if (f.a) f.a.setVisible(false); tick(); G.foes.length = 0;
      }
      /* a foot against the pelvis, in the hero's own turn, with the button pressed faster and faster */
      let lurch = 0, where = '';
      for (const every of [7, 8, 11, 17]) for (const seed of [1, 2]) {
        window.__seed(seed * 77 + every); P.place(X, Y, Z, 0); for (let i = 0; i < 40; i++) tick(); P.god = true;
        const f = TL.Foes.man('hand', 'clip', X, Y, Z + 1.6, { yaw: Math.PI, hp: 9999, hush: 1 }), H = [];
        for (let i = 0; i < 520; i++) {
          tick(i % every < 2 ? { fire: 1 } : {}); a.root.updateMatrixWorld(true);
          const c = a.bones.pelvis.getWorldPosition(new V()), q = a.root.quaternion.clone().invert();
          H.push(['foot_l', 'foot_r'].map(k => a.bones[k].getWorldPosition(new V()).sub(c).applyQuaternion(q)));
        }
        for (let j = 0; j < 2; j++) for (let i = 2; i < H.length - 1; i++) {
          const d = k => H[k][j].distanceTo(H[k - 1][j]), e = d(i) - Math.max(d(i - 1), d(i + 1));
          if (e > lurch) { lurch = e; where = `${j ? 'right' : 'left'} foot, a press every ${every} frames`; }
        }
        f.gone = true; f.alive = false; if (f.a) f.a.setVisible(false); tick(); G.foes.length = 0;
      }
      for (const k in M) delete M[k].of;
      return { M, lurch: lurch * 100, where };
    });
    for (const k in MOST[hero]) {
      const m = r.M[k] || { n: 0, l: 0, r: 0 }, l = m.l / m.n * 100, d = m.r / m.n * 100;
      say(m.n >= 10, `${hero}, times the ${k} was thrown: ${m.n}   wanted 10 or more`);
      say(Math.max(l, d) <= MOST[hero][k], `${hero}, ${k}: the left foot slides ${l.toFixed(0)} cm on the ground, the right ${d.toFixed(0)} cm   wanted ${MOST[hero][k]} at most`);
    }
    if (r.M.uppercut) {
      const m = r.M.uppercut, up = m.up.reduce((x, y) => x + y, 0) / m.up.length * 100;
      say(m.bend <= BENT, `${hero}, uppercut: the straightest its elbow gets from the hit on: ${m.bend.toFixed(0)} degrees   wanted ${BENT} at most`);
      say(up >= CLIMB, `${hero}, uppercut: the fist climbs ${up.toFixed(0)} cm after it lands   wanted ${CLIMB} or more`);
    }
    say(r.lurch <= LURCH, `${hero}, the furthest a foot lurches in one frame: ${r.lurch.toFixed(0)} cm (${r.where})   wanted ${LURCH} at most`);
    say(!errs.length, `${hero}, page errors: ${errs.length} ${errs[0] || ''}`); await p.close();
  }
  await b.close(); console.log(bad ? `BAD: ${bad}` : `all ok: ${n}`); process.exit(bad ? 1 : 0);
})();
