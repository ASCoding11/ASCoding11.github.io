// Stormrig: an admin-only preview. SR is the game, SR.G what is going on now, SR.save what is kept
const plays = () => SR.G.running && !SR.G.paused && !SR.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => SR.G.running && !SR.Menu.at && !document.querySelector('#load.on'), 15000, `${what} did not open`); await faded(t); await t.run(500); };
// a button of a menu, by its first words
const tap = async (t, words) => { await t.needs(w => { document.querySelectorAll('[data-tap]').forEach(b => b.removeAttribute('data-tap')); const b = [...document.querySelectorAll('#screens button')].find(b => b.textContent.startsWith(w)); if (b) b.dataset.tap = 1; return !!b; }, 2000, `there is no “${words}” to press`, words); await t.press('[data-tap]'); };
// a scene goes by with one press, and so does the page that says what it was about: a new press now and then for as long as there is one
const talks = () => !!SR.sliding || !!(SR.scene && SR.scene.open);
const skip = async (t, done, ms, say) => { for (const end = ms; ; ) { await t.run(300); ms -= 300; if (await t.eval(done)) return t.run(100); if (ms <= 0) return t.needs(done, 1, say + ` (${end} ms)`); if (!await t.eval(talks)) continue; if (t.touch) { await t.finger('touchStart', [await t.eval(() => !!SR.sliding) ? [200, 200] : await t.mid('#touch [data-act=jump]')]); await t.run(50); await t.finger('touchEnd'); } else await t.key(' ', 50); } };
const keep = (t, o) => t.eval(o => { localStorage['stormrig:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, gone on with from the title
// window.__gap('l'): the knee's bend in degrees and, on five rays out across its front, centimetres between the leg under the cap and the cap
const kneeGap = () => { const P = SR.G.player, A = P.actor, rig = P.suit.rig, V = THREE.Vector3; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; });
        // rays out of the knee, across the front of it: centimetres between where the leg under the cap ends and where the cap begins
        window.__gap = s => { A.root.updateMatrixWorld(true); const body = [], cap = [], v = new V();
          A.root.traverse(o => { if (!o.isMesh) return; for (let q = o; q && q !== A.root; q = q.parent) if (!q.visible) return; const g = o.geometry, pos = g.attributes.position, idx = g.index, own = rig.meshes.indexOf(o) >= 0, si = g.attributes.skinIndex, pts = [];
            for (let i = 0; i < pos.count; i++) { if (own) v.fromBufferAttribute(pos, i).applyMatrix4(rig.plates[si.getX(i)].m).applyMatrix4(A.root.matrixWorld); else o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); pts.push(v.clone()); }
            const n = idx ? idx.count : pos.count; for (let i = 0; i < n; i += 3) { const k = [0, 1, 2].map(j => idx ? idx.getX(i + j) : i + j); (own && rig.plates[si.getX(k[0])].def.name === 'knee_' + s ? cap : body).push(k.map(j => pts[j])); } });
          const at = n => A.bones[n + '_' + s].getWorldPosition(new V()), kn = at('calf'), a = kn.clone().sub(at('thigh')), b = at('foot').sub(kn), ax = new V().crossVectors(a, b).normalize(), mid = new V(); let n = 0;
          for (const tri of cap) for (const p of tri) if (Math.abs(p.clone().sub(kn).dot(ax)) < .035) { mid.add(p); n++; }
          const out = mid.divideScalar(n).sub(kn); out.addScaledVector(ax, -out.dot(ax)).normalize();
          const ray = new THREE.Ray(), hit = new V(), cast = (tris, d, far, first) => { ray.set(kn, d); let r = null; for (const q of tris) if (ray.intersectTriangle(q[0], q[1], q[2], false, hit)) { const l = hit.distanceTo(kn); if (l <= far && (r === null || (first ? l < r : l > r))) r = l; } return r; };
          return { bend: Math.round(a.angleTo(b) * 57.3), cm: [-20, -10, 0, 10, 20].map(deg => { const d = out.clone().applyAxisAngle(ax, deg / 57.3), c = cast(cap, d, .25, true); return c === null ? 99 : Math.round((c - (cast(body, d, c) || 0)) * 1000) / 10; }) }; }; };
const from = async (t, ch, cp, more = {}) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ...more }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [SR.Menu.id, SR.Menu.cp]), [ch, cp], 'the chapter and the save point it goes on from'); };
const back = async t => { await t.needs(() => !SR.Menu.failing && SR.G.running && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); };
const kept = t => t.eval(() => { const s = JSON.parse(localStorage['stormrig:save']); return [s.cpc, s.cp]; });
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };
// a saved game with these chapters finished, opened at the title
const story = async (t, done, more = {}) => { await keep(t, { v: 1, ch: Math.min(5, Math.max(...done) + 1), done: Object.fromEntries(done.map(c => [c, { t: 400 }])), best: { open: 1 }, livery: 0, cpc: 0, cp: 0, at: {}, ...more }); await t.load(true); };
const free = () => !SR.G.cine && SR.G.player && !SR.G.player.frozen;

export default {
  limit: 300,
  flags: { 'stormrig:preview': '1', 'stormrig:settings': '{"quality":"low"}' },
  ready: () => window.SR && SR.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  // a new game begins with a flight
  start: async t => { await t.press('.list .go'); await opens(t, 'Chapter 1'); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 9000, 'the first scene cannot be skipped'); },
  playing: plays,
  now: () => [SR.G.time.toFixed(1), SR.G.player.pos.x.toFixed(1), SR.G.player.pos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [SR.G.player.pos.x, SR.G.player.pos.z, SR.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 1000); await t.drag(260, 420, 320, 420, 300); } else { await t.key('w', 1000); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(300); }
    const q = await t.eval(() => [SR.G.player.pos.x, SR.G.player.pos.z, SR.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 5, 'the rig did not fly'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
  },
  pause: paused, paused: () => SR.Menu.at === 'pause' && SR.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 600); } else await t.key('d', 600); },
  restart: async t => { await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); },
  fresh: () => SR.G.time < 2.5 && SR.Menu.cp === 0 && SR.Menu.id === 1,
  toSave: async t => { await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); },
  saves: ['stormrig:save', 'stormrig:settings'], saved: () => [SR.save.ch, SR.save.cpc, SR.save.cp, SR.settings.difficulty],

  rules: {
    'the suit comes down on the ground you see, cobbles and hillside alike, not into it': async t => {
      await from(t, 4, 1); await skip(t, free, 15000, 'the scene cannot be skipped'); await t.eval(() => { SR.G.level.step = () => {}; SR.G.player.god = true; });
      // the quay, the foot of a hill street, the street by the hill wall, and the hill behind the town: [x, the drawn ground there, z]
      for (const [x, y, z] of [[471.25, 3.17, 748.25], [296.5, 20.05, 768.25], [302.5, 20.05, 784.3], [570, 33.9, 864]]) {
        await t.eval(([x, y, z]) => { SR.G.player.place(x, y + 2.5, z, 0); }, [x, y, z]); await t.run(100); await t.key('c', 3500); await t.run(600);
        const at = await t.eval(() => SR.G.player.pos.y); t.check(Math.abs(at - y) < 0.15, `at ${x}, ${z} it comes down to ${at.toFixed(2)} m and the ground is drawn at ${y}`);
      }
    },
    'hanging in the storm, the suit braces and catches itself and is never still, and stays where it is': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped'); await t.eval(() => { SR.G.level.step = () => {}; SR.G.player.god = true; SR.G.player.place(60, 40, -330, 3); }); await t.run(2500);
      const read = () => t.eval(() => { const P = SR.G.player; P.actor.root.updateMatrixWorld(true); return [P.pos.x, P.pos.z, ...['hand_l', 'hand_r', 'foot_l', 'foot_r'].map(n => P.actor.bones[n].getWorldPosition(new THREE.Vector3()).sub(P.pos).toArray())]; });
      const S = []; for (let i = 0; i < 60; i++) { await t.run(150); S.push(await read()); }
      const moved = []; for (let i = 0; i + 7 < S.length; i++) moved.push(Math.max(...[2, 3, 4, 5].map(n => Math.hypot(...S[i + 7][n].map((v, k) => v - S[i][n][k])))));
      const mean = moved.reduce((a, b) => a + b, 0) / moved.length; t.check(mean > 0.15, `in a second of hanging his hands and feet move ${mean.toFixed(3)} m`); t.check(Math.hypot(S.at(-1)[0] - S[0][0], S.at(-1)[1] - S[0][1]) < 0.3, 'and he is blown off the spot');
    },
    'at the lens his arms are bent, and he stands up again afterwards': async t => {
      await from(t, 3, 0); await t.eval(() => { const L = SR.G.level, a = L.X.jobs.lens, s = L.spots.lensStand, P = SR.G.player; SR.G.cine = null; P.frozen = P.still = false; P.place(s[0], s[1], s[2], s[3]); SR.Build.play('lens', { at: new THREE.Vector3(...a.at), yaw: a.yaw, up: .455, back: .30 }); }); await t.run(2500);
      const arms = await t.eval(() => { const a = SR.G.player.actor, W = n => a.bones[n].getWorldPosition(new THREE.Vector3()); a.root.updateMatrixWorld(true); return ['l', 'r'].map(s => W('upperarm_' + s).distanceTo(W('hand_' + s)) / (W('upperarm_' + s).distanceTo(W('lowerarm_' + s)) + W('lowerarm_' + s).distanceTo(W('hand_' + s)))); });
      t.check(Math.max(...arms) < 0.93, `shoulder to wrist is ${arms.map(v => v.toFixed(2)).join(' and ')} of the whole arm: held out straight`);
      await t.eval(() => SR.Build.stop()); await t.run(300); t.same(await t.eval(() => !!SR.G.player.actor.flex), false, 'and the lean is still on him once the lens is done');
    },
    'the gate: too slow and you start again, in time and chapter 2 opens': async t => {
      const bench = () => skip(t, () => SR.G.level.siege && !SR.G.cine && SR.Use.list.some(u => u.on), 12000, 'the men at the gate do not come'), job = async (label, x, z, kind) => { await t.eval(([x, z]) => { SR.G.player.place(x, null, z, 0); }, [x, z]); await t.eval(() => { const u = SR.Use.list.find(u => u.on), P = SR.G.player; SR.Cam.snap(Math.atan2(u.pos.x - P.pos.x, u.pos.z - P.pos.z), -0.1); }); await t.run(150); t.same(await t.eval(() => SR.Use.near && SR.Use.near.label), label, 'what E would do here'); await t.key('e', 700); };
      await from(t, 1, 3); await bench(); await t.eval(() => { SR.G.level.siege.t = 0.4; }); await t.needs(() => SR.Menu.failing, 2000, 'the gate is up and nothing comes of it'); await back(t); t.same(await kept(t), [1, 3], 'the chapter and the save point after it');
      await bench(); await job('Bolt the helmet', -12.02, 2.6); await t.needs(() => SR.Build.cur, 2000, 'the bolts do not start'); await t.eval(() => { window.__hold = () => { const g = SR.Build.cur; return !!g && !g.win && (g.kind === 'bolts' ? g.wait <= 0 && g.k < (g.lo + g.hi) / 2 : g.k + g.v * 0.35 < (g.lo + g.hi) / 2); }; });
      const work = async () => { let on = false; for (let i = 0; i < 1500 && await t.eval(() => SR.Build.cur && !SR.Build.cur.win); i++) { const want = await t.eval(() => __hold()); if (want !== on) { on = want; await (on ? t.page.mouse.down() : t.page.mouse.up()); } await t.run(34); } if (on) await t.page.mouse.up(); await t.needs(() => !SR.Build.cur, 5000, 'the job does not end'); };
      await work(); await t.needs(() => SR.Use.list.some(u => u.on && u.label === 'Climb in'), 4000, 'the helmet is on and nothing follows'); await job('Climb in', -13, 6.6); await skip(t, () => SR.Build.cur && SR.Build.cur.kind === 'boil', 9000, 'the fire is not to be lit'); await work();
      await skip(t, () => SR.Menu.id === 2 && SR.G.running && !document.querySelector('#load.on'), 20000, 'steam is up and chapter 2 does not begin'); t.same(await t.eval(() => { const s = JSON.parse(localStorage['stormrig:save']); return [s.ch, s.cpc, s.cp, !!s.done[1], 't' in (s.done[1] || {})]; }), [2, 2, 0, true, false], 'the furthest chapter, the one in hand, its save point, chapter 1 done, and a time for it (only when it is played whole)');
    },
    'caught by a guard: back to the bench, and nothing built is lost': async t => {
      await from(t, 1, 1); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 12000, 'the scene cannot be skipped'); t.check(await t.eval(() => { const m = SR.G.foes.find(m => m.alive && !m.o.still) || SR.G.foes[0]; if (!m) return false; SR.G.player.place(m.pos.x + Math.sin(m.yaw) * 0.9, null, m.pos.z + Math.cos(m.yaw) * 0.9, 0); return true; }), 'there are no guards');
      await t.needs(() => SR.G.cine, 6000, 'face to face with a guard, and Kit is not caught'); await t.needs(() => !SR.G.cine && !SR.G.player.frozen, 5000, 'caught, and it goes no further'); t.same(await t.eval(() => [Math.round(SR.G.player.pos.x), Math.round(SR.G.player.pos.z), SR.Menu.failing || false]), [-11, 3, false], 'where Kit is'); t.same(await kept(t), [1, 1], 'the chapter and the save point');
    },
    'the rig goes down and gets back up, for one charge': async t => {
      await from(t, 3, 4); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 15000, 'the scene cannot be skipped'); await t.needs(() => SR.Hud.goalText, 9000, 'the storm does not come'); await t.eval(() => { const P = SR.G.player; P.charge = 2; P.safe = 0; P.god = false; P.hurt(9999, { kind: 'debris', dir: new THREE.Vector3(1, 0, 0), from: P.cpos.clone() }); }); t.check(await t.eval(() => SR.G.player.dead), 'the rig is still flying');
      await t.needs(() => !SR.G.player.dead && !SR.G.player.frozen, 9000, 'the rig does not get up again'); t.same(await t.eval(() => [Math.round(SR.G.player.charge), SR.G.player.hp > 0, SR.Menu.failing || false, SR.Menu.cp]), [1, true, false, 4], 'charges, health, whether it is a new try and the save point');
    },
    'boots catch a wall, let go of it again, and shoot off it where you look': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped'); const k = t.page.keyboard;
      // at the harbour wall, flat out; `until` is when to let go of the keys
      const at = async (until, keep) => { await t.eval(() => { const P = SR.G.player, C = SR.Cam; P.god = true; P.vel.set(0, 0, 0); P.place(430, 1.6, 655, 0); C.snap(0, 0); P.mode = 'fly'; P.dir.set(0, 0, 1); P.spd = 56; P.vel.set(0, 0, 56); }); await k.down('Shift'); await k.down('w'); for (let i = 0; i < 90 && !await t.eval(until); i++) await t.run(17); if (!keep) { await k.up('w'); await k.up('Shift'); } };
      const wall = () => t.eval(() => [!!SR.G.player.S.wl, +SR.G.player.actor.layers.wall.w.toFixed(1), SR.G.player.mode]);
      await at(() => !!SR.G.player.S.wl); t.check((await wall())[0], 'the wall is not seen coming'); await t.run(600); t.same(await wall(), [false, 0, 'air'], 'fly let go of just before the wall: still at it, the pose, the mode');
      await at(() => !!SR.G.player.S.wl && SR.G.player.S.wl.t >= 0); t.check((await wall())[0], 'the boots do not catch the wall'); await t.run(1200); t.same((await wall()).slice(0, 2), [false, 0], 'some time after the wall: still on it, the pose');
      await at(() => !!SR.G.player.S.wl && SR.G.player.S.wl.t >= 0, true); await t.eval(() => { SR.Cam.yaw = Math.PI; }); await t.run(450); const v = await t.eval(() => [SR.G.player.mode, SR.G.player.vel.z]); await k.up('w'); await k.up('Shift'); t.check(v[0] === 'fly' && v[1] < -35, 'fly held and the view turned round, and it does not shoot off the wall: ' + v);
    },
    'straight up in the suit: it draws in, pushes, and stands on its jets; tapping does not make it twitch': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped'); const k = t.page.keyboard;
      const hover = async () => { await t.eval(() => { const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; }); await t.run(1300); };
      // how long the legs are from hip to ankle, and how steeply the toes point down (1: straight down, and the jets under the soles would blow backwards)
      const legs = () => t.eval(() => { const B = SR.G.player.actor.bones, at = n => B[n].getWorldPosition(new THREE.Vector3()), l = s => { const f = at('foot_' + s), b = at('ball_' + s); return [at('thigh_' + s).distanceTo(f), (f.y - b.y) / f.distanceTo(b)]; }, a = l('l'), b = l('r'); return [(a[0] + b[0]) / 2, Math.max(a[1], b[1]), SR.G.player.pos.y]; });
      await hover(); const rest = await legs(); let drawn = 9, y1 = 0; await k.down('Space'); for (let i = 0; i < 12; i++) { await t.run(17); const l = await legs(); drawn = Math.min(drawn, l[0]); if (i === 5) y1 = l[2]; }
      await t.run(600); const up = await legs(); await k.up('Space');
      t.check(y1 > rest[2] + .05, 'the climb waits for the pose: ' + (y1 - rest[2]).toFixed(2) + ' m after a tenth of a second'); t.check(drawn < rest[0] - .06, 'no drawing in before the push: ' + [rest[0], drawn].map(v => v.toFixed(2)));
      t.check(up[0] > drawn + .06, 'it does not stretch out again: ' + [drawn, up[0]].map(v => v.toFixed(2))); t.check(up[1] < .8, 'the toes hang and the jets blow backwards: ' + up[1].toFixed(2));
      await hover(); let n = 0, low = false; for (let i = 0; i < 10; i++) for (let j = 0; j < 12; j++) { if (!j) await k.down('Space'); if (j === 3) await k.up('Space'); await t.run(17); const l = (await legs())[0]; if (l < rest[0] - .06 && !low) { n++; low = true; } else if (l > rest[0] - .04) low = false; }
      t.check(n && n <= 5, 'tapped ten times in two seconds, and it draws in ' + n + ' times');
    },
    'climbing, hanging and sinking straight down in the suit are three poses: arms driven down and back, at rest, held out wide': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 40, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; }); await t.run(1300);
      // the hands from the shoulders (how high, how far ahead) and how far apart they are, and hip to ankle
      const read = () => t.eval(() => { const a = SR.G.player.actor; a.root.updateMatrixWorld(true); const at = n => a.bones[n].getWorldPosition(new THREE.Vector3()), y = a.root.rotation.y, h = s => at('hand_' + s).sub(at('upperarm_' + s)), l = h('l'), r = h('r');
        const knee = s => { const k = at('calf_' + s), t = k.clone().sub(at('thigh_' + s)); return t.angleTo(at('foot_' + s).sub(k)) * 57.3; }, fwd = v => v.x * Math.sin(y) + v.z * Math.cos(y);
        return { knee: Math.max(knee('l'), knee('r')), top: Math.max(l.y, r.y), split: Math.abs(fwd(l) - fwd(r)), high: (l.y + r.y) / 2, ahead: (l.x + r.x) / 2 * Math.sin(y) + (l.z + r.z) / 2 * Math.cos(y), wide: at('hand_l').distanceTo(at('hand_r')), leg: (at('thigh_l').distanceTo(at('foot_l')) + at('thigh_r').distanceTo(at('foot_r'))) / 2 }; });
      const n = o => JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)])));
      const hang = await read(); await t.eval(() => { SR.In.fake = { jump: 1 }; }); await t.run(750); const up = await read(); await t.eval(() => { SR.In.fake = { crouch: 1 }; }); await t.run(850); const down = await read(); await t.eval(() => { SR.In.fake = null; });
      const all = ' climbing ' + n(up) + ', hanging ' + n(hang) + ', sinking ' + n(down);
      t.check(up.ahead < -.1 && up.leg > hang.leg + .02, 'the climb is no long push with the arms behind:' + all);
      t.check(up.knee < 14, 'climbing, a knee stays bent:' + all);
      t.check(down.high > hang.high + .3 && down.wide > hang.wide + .2, 'sinking, the arms are not held out wide:' + all);
      t.check(down.top < .1 && down.split > .3, 'sinking, seen from the side it is one raised arm: a hand is up over its shoulder, or the two are not one ahead and one behind:' + all);
    },
    'the roll of a side dash is wound up and comes to rest: the hips never start or stop turning from one frame to the next': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; }); await t.run(1000);
      await t.eval(() => { const P = SR.G.player, b = P.actor.bones.pelvis, q = window.__r = []; let was = null; P.dashCool = 0; window.__off = SR.on('drawn', () => { P.actor.root.updateMatrixWorld(true); const now = b.getWorldQuaternion(new THREE.Quaternion()); if (was) q.push(was.angleTo(now) * 57.3); was = now; }); SR.In.fake = { right: 1 }; });
      await t.run(60); await t.eval(() => { SR.In.fake = { right: 1, sprint: 1 }; }); await t.run(100); await t.eval(() => { SR.In.fake = {}; }); await t.run(700);
      const v = await t.eval(() => { window.__off(); SR.In.fake = null; return window.__r; });
      const turned = v.reduce((a, b) => a + b, 0), jump = Math.max(...v.map((x, i) => i ? Math.abs(x - v[i - 1]) : 0));
      t.check(turned > 300, 'there was no roll: the hips turned ' + Math.round(turned) + ' degrees');
      t.check(jump < 9, 'from one frame to the next the turn of the hips changes by ' + jump.toFixed(1) + ' degrees');
    },
    'coming out of fast flight the arms open wide to the wind: none starts at full speed, none hangs from a half upright body': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; }); await t.run(400);
      await t.eval(() => { SR.In.fake = { up: 1, sprint: 1 }; }); await t.run(1600);
      // each drawn frame: how far an upper arm turned, how far the body leans from upright, and how far apart the hands are
      await t.eval(() => { const P = SR.G.player, a = P.actor, q = window.__r = []; let was = null; const at = n => a.bones[n].getWorldPosition(new THREE.Vector3()); window.__off = SR.on('drawn', () => { a.root.updateMatrixWorld(true); const u = at('neck_01').sub(at('pelvis')), now = at('lowerarm_l').sub(at('upperarm_l')).normalize(); const out = ['l', 'r'].map(e => 180 - at('lowerarm_' + e).sub(at('upperarm_' + e)).angleTo(u) * 57.3); q.push([P.mode, was ? was.angleTo(now) * 57.3 : 0, Math.atan2(Math.hypot(u.x, u.z), u.y) * 57.3, at('hand_l').distanceTo(at('hand_r')), Math.min(...out)]); was = now; }); });
      await t.run(100); await t.eval(() => { SR.In.fake = {}; });
      for (let i = 0; i < 30; i++) await t.run(1000 / 60);
      const S = await t.eval(() => { window.__off(); SR.In.fake = null; return window.__r; });
      const out = S.findIndex(v => v[0] === 'air'); t.check(out > 0, 'he was not flying, or never came out of the flight');
      const fast = Math.max(...S.slice(out).map(v => v[1])), half = S.slice(out).filter(v => v[2] > 25 && v[2] < 50), wide = half.length ? Math.min(...half.map(v => v[3])) : 0;
      t.check(fast < 13, 'coming out of the flight an arm turns ' + fast.toFixed(1) + ' degrees in a frame');
      t.check(half.length > 0 && wide > 1.05, 'half way upright his hands are ' + wide.toFixed(2) + ' m apart');
      // (the arms lead: they are well out from his sides before he is upright)
      const open = half.length ? Math.min(...half.map(v => v[4])) : 0; t.check(open > 48, 'half way upright an arm is still only ' + open.toFixed(0) + ' degrees out from his side');
    },
    'out of a sink or a hover dip into fast flight his arms sweep back: neither turns more than 13 degrees in a drawn frame, the forearms no more than that either': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.player.god = true; });
      for (const [held, what] of [[[.9, { crouch: 1 }], 'a sink'], [[.25, { crouch: 1 }], 'a dip']]) {
        await t.eval(() => { const P = SR.G.player; P.S.lunge = null; P.vel.set(0, 0, 0); P.place(600, 40, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; }); await t.run(1800);
        await t.eval(h => { SR.In.fake = h; }, held[1]); await t.run(held[0] * 1000);
        // the upper arms, in the world, frame by drawn frame, as the flight takes over
        await t.eval(() => { const a = SR.G.player.actor, was = []; window.__m = { most: 0, fore: 0, flew: 0 }; const at = n => a.bones[n].getWorldPosition(new THREE.Vector3()); window.__off = SR.on('drawn', () => { a.root.updateMatrixWorld(true); ['l', 'r'].forEach((e, i) => { const now = at('lowerarm_' + e).sub(at('upperarm_' + e)).normalize(); if (was[i]) window.__m.most = Math.max(window.__m.most, was[i].angleTo(now) * 57.3); was[i] = now; const f = at('hand_' + e).sub(at('lowerarm_' + e)).normalize(); if (was[i + 2]) window.__m.fore = Math.max(window.__m.fore, was[i + 2].angleTo(f) * 57.3); was[i + 2] = f; }); if (SR.G.player.mode === 'fly') window.__m.flew++; }); });
        await t.run(50); await t.eval(() => { SR.In.fake = { up: 1, sprint: 1 }; }); await t.run(900);
        const m = await t.eval(() => { window.__off(); SR.In.fake = null; return window.__m; });
        t.check(m.flew > 0, 'he never flew out of ' + what);
        t.check(m.most < 13, 'out of ' + what + ' an arm turns ' + m.most.toFixed(1) + ' degrees in a frame');
        t.check(m.fore < 13, 'out of ' + what + ' a forearm turns ' + m.fore.toFixed(1) + ' degrees in a frame');
      }
    },
    'a turn in fast flight is led by the chest: it curves into the turn, the legs only trail a touch, and he straightens after': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.settings.shake = false; /* the wind's gusts come at random and swing his legs up to 4 degrees even so */ SR.G.level.step = () => {}; const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 60, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; }); await t.run(400);
      await t.eval(() => { SR.In.fake = { up: 1, sprint: 1 }; }); await t.run(1800);
      // each drawn frame: how far the chest and the feet lie to his left of the line of his hips, in degrees
      await t.eval(() => { const a = SR.G.player.actor, q = window.__r = []; const at = n => a.bones[n].getWorldPosition(new THREE.Vector3()); window.__off = SR.on('drawn', () => { a.root.updateMatrixWorld(true); const p = at('pelvis'), L = at('thigh_l').sub(at('thigh_r')).normalize(), side = v => Math.asin(v.sub(p).normalize().dot(L)) * 57.3; q.push([side(at('neck_01')), side(at('foot_l').add(at('foot_r')).multiplyScalar(.5))]); }); });
      await t.run(100); for (let i = 0; i < 36; i++) { await t.eval(() => { SR.Cam.yaw += 1.4 / 60; }); await t.run(1000 / 60); }
      for (let i = 0; i < 90; i++) await t.run(1000 / 60);
      const S = await t.eval(() => { window.__off(); SR.In.fake = null; return window.__r; });
      // the yaw starts on frame 6 and lasts 36
      const d = S.map(v => [v[0] - S[0][0], v[1] - S[0][1]]), turn = d.slice(6, 42), into = turn.slice(10, 30).reduce((n, v) => n + v[0], 0) / 20, trail = Math.max(...turn.map(v => -v[1])), end = d[d.length - 1];
      t.check(into > 1.5, 'in the turn his chest curves ' + into.toFixed(1) + ' degrees into it');
      t.check(trail < 6, 'in the turn his legs are flung ' + trail.toFixed(1) + ' degrees wide');
      t.check(Math.abs(end[0]) < 2.5 && Math.abs(end[1]) < 5, `after it he is still bent ${end[0].toFixed(1)} and ${end[1].toFixed(1)} degrees`);
    },
    'the crew thrown off a sinking gunboat are drawn, in the air and in the sea, though the sea bed is far below them': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 14, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {};
        const b = window.__b = SR.Foes.boat(600, 420, { yaw: 1.6, speed: 4 }), hit = (part, kind, dmg) => b.hurt(dmg, { kind, part: b.parts[part], at: b.parts[part].c, dir: new THREE.Vector3(0, 0, 1), from: P.cpos, force: 9 }); hit('turret', 'punch', 400); b.hp = 1; hit('hull', 'bolt', 9999); });
      // a camera close on each man's hips, as when you fly past: which of his skinned meshes does the renderer take?
      const look = () => t.eval(() => SR.G.foes.filter(m => m !== window.__b && m.a && m.a.rag).map(m => { const R = SR.R, c = R.camera, was = [c.position.clone(), c.quaternion.clone()], at = m.a.bones.pelvis.getWorldPosition(new THREE.Vector3()); let drawn = 0;
        const skins = m.a.meshes.filter(o => o.isSkinnedMesh && o.visible); skins.forEach(o => { o.onBeforeRender = () => { drawn++; }; });
        c.position.set(at.x + 3.5, at.y + 1, at.z + 4.5); c.lookAt(at); c.updateMatrixWorld(true); R.draw(1 / 600); skins.forEach(o => { o.onBeforeRender = () => {}; }); c.position.copy(was[0]); c.quaternion.copy(was[1]); c.updateMatrixWorld(true);
        return { up: +(at.y - SR.Water.height(at.x, at.z)).toFixed(1), deep: +(at.y - m.a.root.position.y).toFixed(1), skins: skins.length, drawn: drawn > 0 }; }));
      await t.run(800); const air = await look(); await t.run(2400); const sea = await look();
      const all = ' in the air ' + JSON.stringify(air) + ', in the water ' + JSON.stringify(sea);
      t.check(air.length === 2 && sea.length === 2 && air.every(m => m.up > 1.5 && m.deep > 6 && m.skins > 0) && sea.every(m => m.up < .5), 'there are not two men thrown over a deep sea:' + all);
      t.check(air.concat(sea).every(m => m.drawn), 'a man of the crew is not drawn:' + all);
    },
    'three punches in a row: the last one hits harder and throws': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.place(436, null, 720, Math.PI / 2); SR.Cam.snap(Math.PI / 2, 0); }); await t.run(400);
      const blow = async combo => { await t.eval(combo => { const P = SR.G.player; if (window.__m) window.__m.dispose(); window.__m = SR.Foes.man('foreman', P.pos.x + 2.2, null, P.pos.z, { yaw: -Math.PI / 2, hush: true }); __m.hp = __m.hpMax = 1000; P.S.combo = combo; P.S.punchT = 0.3; P.melee(); }, combo); await t.run(500); return t.eval(() => [SR.G.player.S.fin, Math.round(1000 - __m.hp)]); };
      const a = await blow(0), b = await blow(1); t.same([a[0], b[0]], [false, true], 'whether the first and the third are the big one'); t.check(a[1] > 0 && b[1] > a[1] * 1.3, `the third takes no more off than the first: ${a[1]} and ${b[1]}`);
      await t.eval(() => { __m.dispose(); });
    },
    'every shot of the suit throws its hand up and back, far enough to see from behind, one hand and then the other': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); P.mode = 'air'; SR.Cam.snap(0, 0); });
      const read = () => t.eval(() => { const a = SR.G.player.actor; a.root.updateMatrixWorld(true); const y = n => a.bones[n].getWorldPosition(new THREE.Vector3()).y; return ['l', 'r'].map(s => y('hand_' + s) - y('upperarm_' + s)); });
      await t.page.mouse.move(600, 380); await t.page.mouse.down(); await t.run(600); const S = []; for (let i = 0; i < 40; i++) { await t.run(30); S.push(await read()); } await t.page.mouse.up();
      const rise = [0, 1].map(n => Math.max(...S.map(v => v[n])) - Math.min(...S.map(v => v[n]))); t.check(Math.min(...rise) > 0.13, `from one shot to the next his hands go up and down ${rise.map(v => v.toFixed(2)).join(' and ')} m`);
    },
    'a fast landing slides in a fan of sparks, and he comes up out of the slide before it ends': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.place(506, 7.5, 712, 4.712); SR.Cam.snap(4.712, 0); P.mode = 'fly'; P.dir.copy(SR.Cam.fwd); P.spd = 40; P.vel.set(-40, 0, 0); window.__sp = [0, 0]; const was = SR.FX.sparks; SR.FX.sparks = function (x, y, z, nx, ny, nz, n, o) { if (P.S.skidT > .1) { __sp[0] += n * ((o && o.size) || 1); __sp[1]++; } return was.apply(this, arguments); }; SR.In.fake = { up: 1, sprint: 1 }; });
      await t.run(500); await t.eval(() => { SR.In.fake = { up: 1, crouch: 1 }; }); const S = []; for (let i = 0; i < 140; i++) { await t.run(1000 / 60); S.push(await t.eval(() => { const P = SR.G.player, a = P.actor; a.root.updateMatrixWorld(true); return [P.S.skidT, a.bones.pelvis.getWorldPosition(new THREE.Vector3()).y - P.pos.y]; })); }
      const [amount, times] = await t.eval(() => { SR.In.fake = null; return __sp; }); const on = S.filter(v => v[0] > .28), late = S.filter(v => v[0] > .1 && v[0] < .17);
      t.check(on.length > 5 && late.length > 1, 'he never slid'); t.check(amount / times > 6, `the slide throws ${(amount / times).toFixed(1)} of sparks a step`);
      const low = Math.min(...on.map(v => v[1])), rose = late[late.length - 1][1] - low; t.check(rose > 0.07, `near the end of the slide his hips are ${rose.toFixed(2)} m over where they were in it`);
    },
    'coming up out of a landing slide his arms follow on: neither turns more than 13 degrees in a drawn frame, and the armour stays on them': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.place(506, 7.5, 712, 4.712); SR.Cam.snap(4.712, 0); P.mode = 'fly'; P.dir.copy(SR.Cam.fwd); P.spd = 40; P.vel.set(-40, 0, 0); SR.In.fake = { up: 1, sprint: 1 };
        // the upper arms on their shoulders, drawn frame by drawn frame, from the touch of the slide to half a second after it
        const a = P.actor, was = []; let after = 0; window.__m = { most: 0, slid: 0, off: 0, plates: 0 };
        // where the wrist is in each plate of the forearms, standing: it has to be there in the slide too
        const wrist = (e, v) => a.root.worldToLocal(a.bones['hand_' + e].getWorldPosition(v)), on = []; a.root.updateMatrixWorld(true); P.suit.rig.plates.forEach(p => { const e = (/^lowerarm_([lr])$/.exec(p.def.joint) || [])[1]; if (e && !p.def.joint2) on.push({ p, e, at: wrist(e, new THREE.Vector3()).applyMatrix4(p.m.clone().invert()) }); }); window.__m.plates = on.length;
        window.__on = () => { a.root.updateMatrixWorld(true); const v = new THREE.Vector3(); on.forEach(o => { window.__m.off = Math.max(window.__m.off, o.at.clone().applyMatrix4(o.p.m).distanceTo(wrist(o.e, v))); }); }; window.__off = SR.on('drawn', () => { const slid = P.S.skidT > 0; if (slid) { after = 30; window.__m.slid++; } else after--; if (after > 0) window.__on(); ['l', 'r'].forEach((e, i) => { const q = a.bones['upperarm_' + e].quaternion; if (after > 0 && was[i]) window.__m.most = Math.max(window.__m.most, was[i].angleTo(q) * 180 / Math.PI); was[i] = q.clone(); }); }); });
      await t.run(500); await t.eval(() => { SR.In.fake = { up: 1, crouch: 1 }; }); for (let i = 0; i < 140; i++) await t.run(1000 / 60);   // (the dive, the slide and the run out of it)
      const m = await t.eval(() => { window.__off(); SR.In.fake = null; return window.__m; });
      t.check(m.slid > 5, 'he never slid'); t.check(m.most < 13, 'coming out of the slide an arm turns ' + m.most.toFixed(1) + ' degrees in a frame');
      t.check(m.plates > 1 && m.off < .03, `in the slide a plate of a forearm is ${(m.off * 100).toFixed(1)} cm off its arm (${m.plates} plates looked at)`);
    },
    'down into a landing slide and up out of it his legs do not jump: no thigh and no calf turns more than 29 degrees in a drawn frame': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; });
      for (const spd of [25, 60]) {
        await t.eval(spd => { const P = SR.G.player, a = P.actor, was = {}; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.S.skidT = 0; P.place(506, 7.5, 712, 4.712); SR.Cam.snap(4.712, 0); P.mode = 'fly'; P.dir.copy(SR.Cam.fwd); P.spd = spd; P.vel.set(-spd, 0, 0); SR.In.fake = { up: 1, sprint: 1 };
          // the bones of his legs in the world, from the touch of the slide to a third of a second after it: how far each turns from one picture to the next
          window.__go = false; let n = 0, after = 0; const m = window.__m = { slid: 0, most: 0, what: '' }, at = b => a.bones[b].getWorldPosition(new THREE.Vector3()); if (window.__off) window.__off();
          window.__off = SR.on('drawn', () => { if (!window.__go) return; if (P.S.skidT > 0) { after = 20; m.slid++; } else after--; a.root.updateMatrixWorld(true); if (m.slid) n++;
            for (const [b, c] of [['thigh_l', 'calf_l'], ['thigh_r', 'calf_r'], ['calf_l', 'foot_l'], ['calf_r', 'foot_r']]) { const now = at(c).sub(at(b)).normalize(), by = was[b] ? was[b].angleTo(now) * 57.3 : 0; was[b] = now; if (after > 0 && by > m.most) { m.most = by; m.what = b + ' in picture ' + n; } } }); }, spd);
        await t.run(500); await t.eval(() => { window.__go = true; SR.In.fake = { up: 1, crouch: 1 }; }); for (let i = 0; i < 140; i++) await t.run(1000 / 60);
        const m = await t.eval(() => { window.__off(); window.__off = null; SR.In.fake = null; return window.__m; });
        t.check(m.slid > 5, 'he never slid at ' + spd); t.check(m.most < 29, `sliding in at ${spd} m/s ${m.what} turns ${m.most.toFixed(1)} degrees`);
      }
    },
    'a man stands at the gun of a gunboat: round with it, both hands on it, and he goes over the side once, with his gun': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(600, 14, 380, 0); SR.Cam.snap(0, 0); P.mode = 'air'; P.spd = 0; SR.In.fake = {}; window.__had = SR.G.foes.length; window.__b = SR.Foes.boat(600, 420, { yaw: 1.6, speed: 4 }); });
      // his hands from the back corners of the mount's cheeks, which turn with the gun, and which way he looks against the way the gun points
      const look = () => t.eval(() => { const b = __b, a = b.man && b.man.a; if (!a || !a.root.visible) return null; b.group.updateMatrixWorld(true); a.root.updateMatrixWorld(true); const V = THREE.Vector3, at = n => a.bones[n].getWorldPosition(new V()), q = new THREE.Quaternion();
        const way = b.dir('gun', new V(0, 0, 1), new V()).setY(0).normalize(), eye = new V(0, 0, 1).applyQuaternion(a.root.getWorldQuaternion(q)).setY(0).normalize();
        return { hands: ['l', 'r'].map((s, i) => +at('hand_' + s).distanceTo(b.pt('turret', new V(i ? -.27 : .27, 1.65, 2.11), new V())).toFixed(2)), off: +(eye.angleTo(way) * 57.3).toFixed(0), way: Math.atan2(way.x, way.z), up: +b.tp.toFixed(2), kept: SR.G.foes.length - __had }; });
      await t.run(900); const S = [await look()]; await t.eval(() => { const P = SR.G.player, p = __b.group.position; P.place(640, 34, 410, 0); P.mode = 'air'; SR.Cam.snap(Math.atan2(p.x - 640, p.z - 410), -.4); }); await t.run(2500); S.push(await look());
      t.check(S.every(v => v), 'nobody stands at the gun: ' + JSON.stringify(S)); if (!S.every(v => v)) return;
      const all = ' ' + JSON.stringify(S), turned = Math.abs(Math.atan2(Math.sin(S[1].way - S[0].way), Math.cos(S[1].way - S[0].way))) * 57.3;
      t.check(turned > 25, 'the gun was not turned:' + all); t.check(S.every(v => v.off < 12), 'he does not look along his gun:' + all); t.check(S.every(v => v.hands.every(d => d < .08)), 'a hand is off the gun:' + all); t.check(S.every(v => v.kept === 1), 'he counts as a man of the fight:' + all);
      // the gun is knocked off: he goes with it, and once only, though the boat goes down after it
      const men = () => t.eval(() => [!!(__b.man), SR.G.foes.filter(m => m !== __b && m.a && m.a.rag).length]);
      await t.eval(() => { const b = __b, P = SR.G.player; b.hurt(400, { kind: 'punch', part: b.parts.turret, at: b.parts.turret.c, dir: new THREE.Vector3(0, 0, 1), from: P.cpos, force: 9 }); }); await t.run(300); t.same(await men(), [false, 1], 'whether he still stands there, and the men in the water, after his gun is gone');
      await t.eval(() => { const b = __b, P = SR.G.player; b.hp = 1; b.hurt(9999, { kind: 'bolt', part: b.parts.hull, at: b.parts.hull.c, dir: new THREE.Vector3(0, 0, 1), from: P.cpos, force: 9 }); }); await t.run(1200); t.same(await men(), [false, 2], 'the same, after the boat is sunk');
    },
    'the stoker holds his steam lance at the hip, level, both hands on it, and it still burns you': async t => {
      await from(t, 4, 1); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.god = true; P.vel.set(0, 0, 0); P.place(436, null, 760, 0); SR.In.fake = {}; SR.G.foes.slice().forEach(f => f.dispose && f.dispose()); SR.G.foes.length = 0; window.__m = SR.Foes.man('stoker', 436, null, 720, { yaw: Math.PI / 2, brain: SR.Foes.IDLE, hp: 999 }); });
      await t.run(900); await t.eval(() => { __m.level = true; __m.armed = 1; }); await t.run(900);
      const s = await t.eval(() => { const V = THREE.Vector3, a = __m.a, g = __m.gun; a.root.updateMatrixWorld(true); g.updateMatrixWorld(true); const at = n => a.bones[n].getWorldPosition(new V()), y = a.root.position.y, f = new V(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())); return { mouth: g.userData.muzzle.getWorldPosition(new V()).y - y, hand: at('hand_r').y - y, left: at('hand_l').distanceTo(g.userData.gripL.getWorldPosition(new V())), up: Math.asin(f.y) * 57.3, along: f.dot(new V(1, 0, 0)), head: at('Head').y - y }; });
      const all = ' ' + JSON.stringify(s, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v); t.check(s.mouth > .85 && s.mouth < 1.2 && s.hand < 1.2, 'the lance is not at his hip:' + all); t.check(Math.abs(s.up) < 8 && s.along > .97, 'it does not point level along his aim:' + all); t.check(s.left < .2, 'his left hand is off it:' + all); t.check(s.head > 1.4, 'his head is bent down to it:' + all);
      // left to himself, in the open where he can see you, he turns it on you: near and a little further off
      for (const d of [3, 7]) { const got = await t.eval(d => { __m.dispose(); const P = SR.G.player; P.place(398 + d, 3.3, 724, -Math.PI / 2); P.vel.set(0, 0, 0); window.__hit = 0; const was = P.__hurt || (P.__hurt = P.hurt); P.hurt = function (n, h) { if (h && h.kind === 'flame' || h && h.kind === 'steam') window.__hit++; return was.apply(this, arguments); }; window.__m = SR.Foes.man('stoker', 398, 3.3, 724, { yaw: Math.PI / 2, hp: 999 }); return 1; }, d); await t.run(6000); const n = await t.eval(() => [window.__hit, Math.round(__m.a.root.position.distanceTo(SR.G.player.pos) * 10) / 10]); t.check(got && n[0] > 0, `he never burns you from ${d} m: ` + n); }
      await t.eval(() => { const P = SR.G.player; P.hurt = P.__hurt; __m.dispose(); });
    },
    'a shot that catches the suit in the air from in front rolls it over, far enough to see from behind': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.auto = P.push = null; P.frozen = false; P.god = true; P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); P.mode = 'air'; SR.Cam.snap(0, 0); });
      // how far the line from his hips to his head leans to one side, seen from behind
      const read = () => t.eval(() => { const P = SR.G.player, a = P.actor; a.root.updateMatrixWorld(true); const v = n => a.bones[n].getWorldPosition(new THREE.Vector3()), u = v('spine_03').sub(v('pelvis')), r = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); return Math.atan2(u.dot(r), u.y) * 180 / Math.PI; });
      await t.run(1200); const rest = await read(); await t.eval(() => { const P = SR.G.player, d = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); P.god = false; P.safe = 0; P.hurt(20, { kind: 'bolt', dir: d, from: P.pos.clone().addScaledVector(d, -20) }); P.god = true; });
      let most = 0; for (let i = 0; i < 24; i++) { await t.run(1000 / 60); most = Math.max(most, Math.abs(await read() - rest)); }
      t.check(most > 10, `he rolls ${most.toFixed(0)} degrees`);   // (15 to 23, by how he happens to hang in the air; without the roll under 5)
    },
    'a run pulls up with weight: the knees give, the chest goes on, then it stands up again': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped'); const k = t.page.keyboard;
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; const P = SR.G.player, v = new THREE.Vector3(), w = new THREE.Vector3(); P.god = true; P.vel.set(0, 0, 0); P.place(436, SR.W.ground(436, 720, 8, .5).y, 720, 0); SR.Cam.snap(0, 0); P.mode = 'ground';
        // how high the hips are over the feet, how far the chest leans ahead of them, and how fast it is going
        SR.on('drawn', () => { const b = P.actor.bones, y = P.actor.root.rotation.y; b.pelvis.getWorldPosition(v); b.neck_01.getWorldPosition(w).sub(v); (window.__run1 || (window.__run1 = [])).push({ hip: v.y - P.actor.root.position.y, lean: Math.atan2(w.x * Math.sin(y) + w.z * Math.cos(y), w.y), v: Math.hypot(P.vel.x, P.vel.z), mode: P.mode }); }); });
      await t.run(500); await k.down('w'); await t.run(1200); await t.eval(() => { window.__run1 = []; }); await k.up('w'); await t.run(1500);
      const f = await t.eval(() => __run1), stand = f[f.length - 1].hip, stopped = f.findIndex(q => q.v < .1), low = Math.min(...f.slice(Math.max(0, stopped)).map(q => q.hip));   // (only from where it has stopped: a runner's hips are low anyway)
      t.check(f[0].v > 4 && f.every(q => q.mode === 'ground'), `it was not running on the ground, ${f[0].v.toFixed(1)} m/s ${f[0].mode}`); t.check(stopped >= 0 && stopped < f.length / 3, 'it does not stop soon after the key is let go');
      t.check(stand - low > .08, `it stops bolt upright: the hips give ${((stand - low) * 100).toFixed(1)} cm`);
      t.check(f[stopped].lean > .07, `the chest does not go on past the feet, ${(f[stopped].lean * 57.3).toFixed(1)} degrees`); t.check(f.slice(-20).every(q => Math.abs(q.hip - stand) < .01), 'it does not stand up again');
    },
    'left standing, the flying suit is alive: its weight goes from boot to boot, the boots stay put, and it holds still on the pause screen': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; const P = SR.G.player, v = new THREE.Vector3(); P.god = true; P.vel.set(0, 0, 0); P.place(436, SR.W.ground(436, 720, 8, .5).y, 720, 0); SR.Cam.snap(0, 0);
        // where the hips are to one side of the suit, and where the two boots are on the ground
        const at = n => P.actor.bones[n].getWorldPosition(v).clone(); window.__bones = () => ['pelvis', 'neck_01', 'Head', 'hand_l', 'foot_l', 'foot_r'].map(at);
        SR.on('drawn', () => { const y = P.actor.root.rotation.y, h = at('pelvis').sub(P.actor.root.position); (window.__stand || (window.__stand = [])).push({ side: h.x * Math.cos(y) - h.z * Math.sin(y), l: at('foot_l'), r: at('foot_r') }); }); });
      const watch = async () => { await t.run(2500); await t.eval(() => { window.__stand = []; }); await t.run(12000); return t.eval(() => { const q = __stand, side = q.map(f => f.side); return { sway: Math.max(...side) - Math.min(...side), slide: Math.max(...q.map(f => Math.max(...['l', 'r'].map(k => Math.hypot(f[k].x - q[0][k].x, f[k].z - q[0][k].z))))) }; }); };
      const a = await watch();
      t.check(a.sway > .07, `it stands like a shop dummy: the hips move ${(a.sway * 100).toFixed(1)} cm from side to side`); t.check(a.slide < .01, `a boot slides ${(a.slide * 100).toFixed(1)} cm as the weight moves`);
      await t.eval(() => { SR.G.paused = true; window.__was = __bones(); }); await t.run(2000);
      const moved = await t.eval(() => Math.max(...__bones().map((p, i) => p.distanceTo(__was[i])))); await t.eval(() => { SR.G.paused = false; }); t.check(moved < .001, `it goes on moving on the pause screen, ${(moved * 100).toFixed(1)} cm`);
      await t.page.emulateMedia({ reducedMotion: 'reduce' }); const b = await watch(); await t.page.emulateMedia({ reducedMotion: null });
      t.check(b.sway < .03, `with less motion asked for the hips still move ${(b.sway * 100).toFixed(1)} cm`);
    },
    'a man who has fired his gun stands up out of his crouch, and is back in it with the gun up as quickly as before': async t => {
      await from(t, 2, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player, v = new THREE.Vector3(), w = new THREE.Vector3(); P.god = true; P.place(10, null, 56, Math.PI / 2); SR.G.foes.slice().forEach(f => f.dispose && f.dispose()); SR.G.foes.length = 0;
        window.__stand = (kind, weapon) => { SR.G.foes.forEach(f => f.dispose && f.dispose()); SR.G.foes.length = 0; const m = SR.Foes.man(kind, 19, null, 56, { yaw: -Math.PI / 2, hp: 999, weapon }); m.fireT = 99; window.__man = m; };
        // held where he is; how far he leans forward, how high his head is and how high the end of his rifle is
        SR.on('drawn', () => { const m = window.__man; if (!m) return; m.spot = { x: m.pos.x, z: m.pos.z, low: false }; m.spotT = 99; const b = m.a.bones, y = m.a.root.rotation.y; b.pelvis.getWorldPosition(w); b.neck_01.getWorldPosition(v).sub(w);
          const hip = b.pelvis.getWorldPosition(w).y - m.pos.y, d = b.foot_l.getWorldPosition(v).clone().sub(b.foot_r.getWorldPosition(w));
          window.__at = { hip, wide: d.x * Math.cos(y) - d.z * Math.sin(y), fore: d.x * Math.sin(y) + d.z * Math.cos(y), head: b.Head.getWorldPosition(v).y - m.pos.y, muzzle: m.gun.userData.muzzle.getWorldPosition(v).y - m.pos.y, aim: m.aimT, burst: m.burst, look: m.a._headFwd.clone().applyQuaternion(b.Head.getWorldQuaternion(new THREE.Quaternion())).angleTo(P.cpos.clone().sub(b.Head.getWorldPosition(w))) * 180 / Math.PI }; }); });
      const until = async (f, msg) => { for (let i = 0; i < 200; i++) { await t.run(30); if (await t.eval(f)) return; } t.check(false, msg); };
      for (const [kind, weapon] of [['lampman', 'carbine'], ['foreman', 'flare']]) {
        await t.eval(([k, w]) => { __at = null; __stand(k, w); }, [kind, weapon]); await t.run(1500); await t.eval(() => { __man.fireT = 0; }); await until(() => __at.burst > 0, `the ${kind} never fires`); await until(() => !__at.burst, `the ${kind} never stops firing`); await t.eval(() => { __man.fireT = 99; });
        await t.run(2500); const a = await t.eval(() => __at); t.check(a.hip > .86 && a.head > 1.53, `long after the shot the ${kind} is still in his crouch: hips at ${a.hip.toFixed(2)} m, head at ${a.head.toFixed(2)} m`);
        t.check(a.wide > .22 && a.wide < .45 && a.fore > .08 && a.fore < .23, `the ${kind} stands badly: feet ${a.wide.toFixed(2)} m apart, the left ${a.fore.toFixed(2)} m ahead`);
        let look = 0; for (let i = 0; i < 8; i++) { await t.run(400); look = Math.max(look, await t.eval(() => __at.look)); } t.check(look < 14, `standing easy the ${kind} looks away from whoever he is shooting at, by ${look.toFixed(0)} degrees`);
        await t.eval(() => { __man.fireT = 0; }); await until(() => __at.aim > 0, `the ${kind} never aims again`); await t.run(230); const b = await t.eval(() => __at);
        t.check(b.aim > 0 && b.muzzle > 1.36, `the ${kind}'s warning comes late: a quarter of a second into the aim his gun is at ${b.muzzle.toFixed(2)} m`);
      }
    },
    'a gunman waiting between bursts is not a statue, and his gun is back where it was when he shoots': async t => {
      await from(t, 2, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.god = true; P.place(10, null, 56, Math.PI / 2); SR.G.foes.slice().forEach(f => f.dispose && f.dispose()); SR.G.foes.length = 0;
        const men = window.__men = [54.5, 57.5].map(z => { const m = SR.Foes.man('lampman', 19, null, z, { yaw: -Math.PI / 2, hp: 999, weapon: 'carbine' }); m.fireT = 99; return m; }), v = new THREE.Vector3();
        SR.on('drawn', () => { men.forEach(m => { m.spot = { x: m.pos.x, z: m.pos.z, low: false }; m.spotT = 99; });
          window.__now = men.map(m => { const at = n => { const p = m.a.bones[n].getWorldPosition(v); return [p.x - m.pos.x, p.z - m.pos.z]; }; return { l: at('foot_l'), r: at('foot_r'), hip: at('pelvis'), still: m.speed < .05, ease: m.ease, reload: m.a.reloadU != null, sway: m.a.sway || 0, muzzle: m.gun.userData.muzzle.getWorldPosition(v).y - m.pos.y, aim: m.aimT, burst: m.burst }; }); }); });
      const now = () => t.eval(() => __now), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      await t.run(1500);
      let reloads = 0, apart = 0, slide = 0, moved = 0;
      for (let wait = 0; wait < 4; wait++) {
        await t.eval(() => { __men.forEach(m => { m.fireT = 0; }); });
        for (let i = 0; i < 100; i++) { await t.run(50); const n = await now(); n.forEach(m => { if (m.aim > 0 && m.aim < .2) t.check(!m.reload && Math.abs(m.sway) < .01 && m.muzzle > 1.36, `he is still fidgeting as he takes aim: reload ${m.reload}, ${(m.sway * 100).toFixed(1)} cm off centre, gun at ${m.muzzle.toFixed(2)} m`); }); if (n.every(m => !(m.aim > 0) && !m.burst) && i > 20) break; }
        await t.eval(() => { __men.forEach(m => { m.fireT = 8; }); });
        let was = [false, false], first = null;
        for (let i = 0; i < 50; i++) {
          await t.run(100); const n = await now(); n.forEach((m, k) => { if (m.reload && !was[k]) reloads++; was[k] = m.reload; });
          if (i < 20) continue; first = first || n;   // (the first two seconds are him settling into standing easy)
          n.forEach((m, k) => { if (!m.still || !first[k].still) return; slide = Math.max(slide, far(m.l, first[k].l), far(m.r, first[k].r)); moved = Math.max(moved, far(m.hip, first[k].hip)); });
          apart = Math.max(apart, Math.abs(n[0].sway - n[1].sway));
        }
      }
      t.check(moved > .05, `waiting, he stands like a statue: his hips move ${(moved * 100).toFixed(1)} cm`); t.check(slide < .012, `and his feet slide ${(slide * 100).toFixed(1)} cm under him`);
      t.check(reloads > 0, 'in four waits neither of them ever changes a magazine'); t.check(apart > .04, `the two of them move as one, never more than ${(apart * 100).toFixed(1)} cm out of step`);
    },
    'a bolt in a lampman shows where it came from: from behind he folds forward on planted feet, and nothing snaps': async t => {
      await from(t, 4, 1); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; const P = SR.G.player; P.god = true; P.place(436, null, 735, 0); SR.G.foes.slice().forEach(f => f.dispose && f.dispose()); SR.G.foes.length = 0;
        const V = THREE.Vector3, m = SR.Foes.man('lampman', 436, null, 720, { yaw: Math.PI / 2, brain: SR.Foes.IDLE, hp: 999, weapon: 'carbine' }), a = m.a, at = n => a.bones[n].getWorldPosition(new V()), turn = () => ['spine_02', 'upperarm_l', 'upperarm_r', 'thigh_l', 'thigh_r'].map(n => a.bones[n].getWorldQuaternion(new THREE.Quaternion()));
        let was = null, d = null; window.__aim = null;
        SR.on('drawn', () => { a.weaponPitch = window.__aim; a.root.updateMatrixWorld(true); const chest = at('neck_01').sub(at('pelvis')), feet = [at('foot_l'), at('foot_r')], q = turn(), o = window.__hit; if (o && was) { o.along = Math.max(o.along, chest.clone().sub(was.chest).dot(d)); o.slid = Math.max(o.slid, ...feet.map((f, i) => f.distanceTo(was.feet[i]))); o.snap = Math.max(o.snap, ...q.map((r, i) => r.angleTo(was.q[i]) * 180 / Math.PI)); was.q = q; } window.__now = { chest, feet, q }; });
        window.__shoot = (x, z) => { d = new V(x, 0, z); was = window.__now; window.__hit = { along: 0, slid: 0, snap: 0 }; m.hurt(13, { kind: 'bolt', dir: d, at: at('spine_03') }); }; });
      for (const aim of [null, 0]) {
        await t.eval(a => { window.__aim = a; }, aim); const how = aim == null ? 'standing' : 'with his gun up';
        for (const [from, x] of [['behind', 1], ['in front', -1], ['his left', 0], ['his right', 0]]) {
          const z = from === 'his left' ? 1 : from === 'his right' ? -1 : 0; await t.run(1500); await t.eval(([x, z]) => __shoot(x, z), [x, z]); await t.run(700); const r = await t.eval(() => __hit), cm = n => (n * 100).toFixed(0);
          t.check(r.along > (from === 'behind' ? .2 : .07), `${how}, a bolt from ${from} moves his chest only ${cm(r.along)} cm the way it was going`);
          if (from === 'behind') { t.check(r.slid < .05, `${how}, hit from behind his foot jumps ${cm(r.slid)} cm`); t.check(r.snap < 13, `${how}, hit from behind a limb turns ${r.snap.toFixed(0)} degrees in one frame`); }
        }
      }
    },
    'the heavy suit jumps with its whole body, lands on its boots, and its shadow stays on the ground': async t => {
      await from(t, 4, 0); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; SR.G.player.dispose(); const P = SR.G.player = SR.Kettle({}); P.can.hop = true; P.god = true; P.steam = 1; P.place(436, null, 720, Math.PI / 2); SR.Cam.snap(Math.PI / 2, 0);
        const blob = SR.FX.blob; SR.FX.blob = function (x, y, z, s, tall, w, body) { if (body === P.actor) window.__dark = y; return blob.apply(this, arguments); };
        const v = new THREE.Vector3(), y = n => P.actor.bones[n].getWorldPosition(v).y; window.__leg = () => ({ y: P.pos.y, up: P.S.air, knee: y('pelvis') - y('calf_l'), sole: Math.min(y('ball_l'), y('ball_r')) - P.pos.y, dark: window.__dark }); });
      await t.run(600); const a = await t.eval(() => __leg()); await t.eval(() => { SR.G.player.auto = { x: 0, y: 0, jump: 1 }; }); await t.run(60); await t.eval(() => { const P = SR.G.player; if (!P.S.air) { P.S.air = P.S.leapt = true; P.S.fall = 7.5; } P.auto = { x: 0, y: 0 }; });
      let top = a, last = a; for (let i = 0; i < 60; i++) { await t.run(30); const b = await t.eval(() => __leg()); if (!b.up && last.up) break; if (b.up && b.y > top.y) top = b; last = b; }
      t.check(top.y > a.y + 0.8, 'it does not leave the ground'); t.check(top.knee < a.knee - 0.12, `its legs hang straight in the air: hip over knee ${a.knee.toFixed(2)} standing, ${top.knee.toFixed(2)} at the top`);
      t.check(Math.abs(top.dark - a.y) < 0.15, `its shadow went up with it, ${(top.dark - a.y).toFixed(2)} m`); t.check(last.sole < a.sole + 0.06, `it comes down with its boots ${((last.sole - a.sole) * 100).toFixed(0)} cm too high`);
    },
    'a blow shows on the heavy suit, from the side it came from and on Easy too, and makes it step without skating': async t => {
      await from(t, 4, 1); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; SR.G.player.dispose(); const P = SR.G.player = SR.Kettle({}); P.auto = { x: 0, y: 0 }; SR.settings.difficulty = 'easy'; const v = new THREE.Vector3(), w = new THREE.Vector3(); let last = null;
        // where the head and the hands are, seen from the hips: ahead, to the left, up
        window.__pose = () => { const b = P.actor.bones, y = P.actor.root.rotation.y, at = []; b.pelvis.getWorldPosition(w); for (const n of [b.head || b.Head, b.hand_l, b.hand_r]) { n.getWorldPosition(v).sub(w); at.push(v.x * Math.sin(y) + v.z * Math.cos(y), v.x * Math.cos(y) - v.z * Math.sin(y), v.y); } return { at, x: P.pos.x, z: P.pos.z, yaw: y }; };
        // how far it skates: one foot at least has to stay where it is while the other steps
        SR.on('drawn', () => { const f = ['ball_l', 'ball_r'].map(n => P.actor.bones[n].getWorldPosition(new THREE.Vector3())); if (last) window.__slip += Math.min(...f.map((q, i) => Math.hypot(q.x - last[i].x, q.z - last[i].z))); last = f; });
        window.__blow = (x, z) => { window.__slip = 0; P.god = false; P.safe = 0; P.hp = P.hpMax; P.hurt(11, { kind: 'blow', dir: new THREE.Vector3(x, 0, z), from: P.cpos.clone(), at: P.cpos.clone() }); P.hp = P.hpMax; P.god = true; }; P.place(436, null, 720, 0); SR.Cam.snap(0, 0); });
      const seen = {}, off = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
      for (const [side, x, z] of [['front', 0, -1], ['behind', 0, 1], ['left', -1, 0], ['right', 1, 0]]) {
        await t.eval(() => { SR.G.player.place(436, null, 720, 0); }); await t.run(1200); const a = await t.eval(() => __pose()); await t.eval(([x, z]) => __blow(x, z), [x, z]); await t.run(120); const b = await t.eval(() => __pose()); await t.run(1100); const c = await t.eval(() => __pose()), slip = await t.eval(() => __slip);
        seen[side] = b.at.map((v, i) => +(v - a.at[i]).toFixed(2)); const went = (c.x - a.x) * x + (c.z - a.z) * z; t.check(went > 0.15 && went < 1, `${side}: pushed ${went.toFixed(2)} m`); t.check(slip < went * 0.6, `${side}: both feet slide ${slip.toFixed(2)} m of the ${went.toFixed(2)} it is pushed`);
        t.check(Math.hypot(...seen[side]) > 0.25, `${side}: head and hands hardly move, ${seen[side]}`); t.check(Math.abs(c.yaw - a.yaw) < 0.3, `${side}: it turned round by ${(c.yaw - a.yaw).toFixed(2)}`); t.check(off(c.at, a.at) < 0.15, `${side}: it does not come back to how it stood, ${off(c.at, a.at).toFixed(2)}`);
      }
      t.check(off(seen.front, seen.behind) > 0.3, `a blow from in front looks like one from behind, ${JSON.stringify(seen)}`); t.check(off(seen.left, seen.right) > 0.3, `left looks like right, ${JSON.stringify(seen)}`);
      // in a scene it stays on its mark
      const far = await t.eval(() => { const P = SR.G.player; P.place(436, null, 720, 0); SR.G.cine = {}; __blow(0, -1); SR.G.cine = null; return Math.hypot(P.vel.x, P.vel.z); }); t.check(far < 0.01, `a blow in a scene pushes it, ${far.toFixed(2)} m/s`);
    },
    'Hard hurts more than Normal and Normal more than Easy, and it stays the way you set it': async t => {
      // what the same blow takes off the whole rig
      const blow = () => t.eval(() => { const P = SR.G.player; P.safe = 0; P.god = false; P.hp = P.hpMax; P.hurt(40, { kind: 'debris', dir: new THREE.Vector3(1, 0, 0), from: P.cpos.clone() }); const d = P.hpMax - P.hp; P.hp = P.hpMax; return Math.round(d); }), set = async w => { await paused(t); await tap(t, 'Settings'); await tap(t, w); await tap(t, 'Back'); await t.press('.pane .go'); await t.run(100); };
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped'); const normal = await blow(); await set('Easy'); const easy = await blow(); await set('Hard'); const hard = await blow(); t.check(easy > 0 && easy < normal * 0.8 && hard > normal * 1.2, `the same blow takes ${easy} on Easy, ${normal} on Normal and ${hard} on Hard`);
      await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); await skip(t, free, 15000, 'the scene cannot be skipped'); t.same(await blow(), hard, 'the blow after opening the game again');
    },
    'a paint is shut until it is earned, and the one you choose is on the rig and stays': async t => {
      const tiles = () => t.eval(() => [...document.querySelectorAll('.tile')].map(b => (b.disabled ? 'shut' : b.getAttribute('aria-pressed') === 'true' ? 'on' : 'open'))), coat = () => t.eval(() => SR.G.player.suit.mat.userData.u.zA.value[0].toArray().slice(0, 3).map(x => +x.toFixed(3))), color = i => t.eval(i => SR.col(SR.Suit.LIVERY[i].shell).toArray().map(x => +x.toFixed(3)), i);
      await story(t, [1, 2]); t.check(!await t.eval(() => [...document.querySelectorAll('.list button')].some(b => b.textContent.startsWith('Paint'))), 'there is paint for a rig that has not been built yet'); const i = await t.eval(() => SR.Suit.LIVERY.findIndex(p => p.ch === 4));
      await story(t, [1, 2, 3], { cpc: 3, cp: 4 }); await tap(t, 'Paint'); const a = await tiles(); t.check(a.length > 2 && a[0] === 'on' && a.slice(1).every(x => x === 'shut'), 'the paints after chapter 3: ' + a);
      await story(t, [1, 2, 3, 4], { cpc: 3, cp: 4 }); await tap(t, 'Paint'); t.same((await tiles()).map((x, k) => (x === 'shut' ? 0 : k)).filter(k => k), [i], 'the paints that are open after chapter 4, besides the first'); await t.press(`.tile:nth-child(${i + 1})`); t.same((await tiles()).indexOf('on'), i, 'the paint that is on after choosing it');
      await t.load(true); await tap(t, 'Paint'); t.same((await tiles()).indexOf('on'), i, 'the paint that is on after opening the game again'); await tap(t, 'Back'); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await coat(), await color(i), 'the colour of the plates in the air');
    },
    'Patrol: a lamp is kept if you are in time, and the lamps of all nights earn paint': async t => {
      const X = f => t.eval(`(() => { const X = SR.G.level.peek(), P = SR.G.player; return (${f}); })()`), gate = async () => { for (const s of [-3, 3]) { await t.eval(s => { const g = SR.G.level.peek().gates, q = g.list[g.i], P = SR.G.player; if (!q) return; SR.G.player.place(q.s[0] + Math.sin(q.s[3]) * s, q.s[1] - 0.95, q.s[2] + Math.cos(q.s[3]) * s, q.s[3]); P.safe = 9; }, s); await t.run(40); } };
      const i = await t.eval(() => SR.Suit.LIVERY.findIndex(p => p.lamps)), need = await t.eval(i => SR.Suit.LIVERY[i].lamps, i); await story(t, [1, 2, 3], { best: { open: 1, paint: [0], patrol: { nights: 1, lamps: need - 1, most: 1, runs: { gut: 99 } } } }); await tap(t, 'Patrol'); await opens(t, 'Patrol');
      // a short night: two courses of lights
      await X("X.night.splice(0, 9, 'gut', 'cliffs')"); await skip(t, () => !SR.G.cine && SR.G.player && !SR.G.player.frozen && SR.G.level.peek().gates, 20000, 'there are no lights to fly through'); let n = await X('X.gates.n'); t.check(n > 5, 'lights on the first course: ' + n); for (let k = 0; k < n; k++) await gate();
      t.check(await X('X.gates.done'), 'the first course is flown and not over'); await t.needs(() => SR.G.level.peek().now === 1 && SR.G.level.peek().gates && !SR.G.level.peek().gates.done, 15000, 'the second call does not come'); t.same(await X('X.kept[0]'), 1, 'the lamp of the first course, flown in good time');
      n = await X('X.gates.n'); await gate(); t.check(await X('X.lamp.on && X.lamp.k > 0.9'), 'the lamp does not burn from the first light on'); await X('X.lamp.t = X.lamp.par - 0.5'); await t.run(900); t.check(await X('X.lamp.k <= 0'), 'its time is up and the lamp still burns'); for (let k = 1; k < n; k++) await gate();
      await t.needs(() => SR.G.level.peek().now === 2, 15000, 'it does not get light'); t.same(await X('X.kept[1]'), -1, 'the lamp of the second course, flown too late'); await t.until(() => /gallery/.test(SR.Hud.goalText) || SR.G.level.peek().gates && !SR.G.level.peek().gates.done && SR.G.level.peek().gates.n < 12, 9000); await t.eval(() => SR.G.player.place(-332, 62, 124, 0));
      await skip(t, () => SR.Menu.at === 'end', 25000, 'back on the gallery and the night does not end'); t.check((await t.text('.end')).includes('1 / 2'), 'the lamps of the night on the last card: ' + await t.text('.end')); await tap(t, 'Wear it from now on'); await t.load(true); const p = await t.eval(() => SR.save.best.patrol); t.same([p.nights, p.lamps, p.most, p.runs.gut < 99, await t.eval(() => SR.save.livery)], [2, need, 1, true, i], 'nights, lamps, most in one night, a better time on the first course, and the new paint on the rig, after opening the game again');
    },
    'the chapter list opens what you have reached, keeps your place in each, and a slower time is not the best': async t => {
      const list = () => t.eval(() => [...document.querySelectorAll('.ch')].map(b => ({ n: b.querySelector('i').textContent, shut: b.disabled, best: b.querySelector('u') ? b.querySelector('u').textContent : '' }))), end = async secs => { await skip(t, free, 20000, 'the scene cannot be skipped'); await t.eval(s => { SR.G.time = s; SR.Menu.done([]); }, secs); await t.run(200); const a = await t.eval(() => document.querySelector('.end .rows b').textContent); return a; };
      await story(t, [1, 2], { cpc: 3, cp: 2, at: { 3: 2 } }); await tap(t, 'Chapters'); t.same((await list()).filter(c => c.shut).map(c => c.n), ['4', '5'], 'the chapters that are shut'); t.same((await list()).find(c => c.n === '2').best, '6:40', 'the best time of chapter 2');
      await tap(t, '2'); await opens(t, 'Chapter 2'); t.same(await t.eval(() => [SR.Menu.id, SR.Menu.cp]), [2, 0], 'where it starts'); t.same(await end(900), '15:00', 'the time on the last card'); await tap(t, 'Play it again'); await opens(t, 'Chapter 2 again'); await t.eval(() => { window.__t = SR.save.done[2].t; }); t.same(await t.eval(() => __t), 400, 'the best time after a slower run'); await end(200);
      await tap(t, 'Quit to title'); await t.needs(() => SR.Menu.at === 'title', 9000, 'the title does not come'); await t.load(true); await tap(t, 'Chapters'); t.same((await list()).find(c => c.n === '2').best, '3:20', 'the best time after a quicker run'); await tap(t, '3'); await tap(t, 'Carry on'); await opens(t, 'Chapter 3'); t.same(await t.eval(() => [SR.Menu.id, SR.Menu.cp]), [3, 2], 'the chapter and the save point it carries on from');
    },

    'a best time holds the whole chapter: a restart from pause, a way out to the title and a later save point do not make it shorter': async t => {
      const ready = async name => { await opens(t, name); await skip(t, free, 20000, 'the scene cannot be skipped'); }, stop = secs => t.eval(s => { SR.G.time = s; SR.Menu.pause(); }, secs), out = async () => { await tap(t, 'Quit to title'); await t.needs(() => SR.Menu.at === 'title', 9000, 'the title does not come'); };
      const end = async secs => { await t.eval(s => { SR.G.time = s; SR.Menu.done([]); }, secs); await t.run(200); return t.eval(() => document.querySelector('.end .rows b').textContent); };
      await story(t, [1, 2], { cpc: 3, cp: 2, at: { 3: 2 } }); await tap(t, 'Chapters'); await tap(t, '2'); await ready('Chapter 2'); await t.eval(() => SR.Menu.checkpoint(1)); await stop(300); await tap(t, 'Restart from the last save point'); await ready('Chapter 2 from its save point');
      await stop(100); await out(); await t.run(3000); await tap(t, 'Continue'); await ready('Chapter 2 after the title'); t.same(await t.eval(() => [SR.Menu.id, SR.Menu.cp]), [2, 1], 'where it carries on'); t.same(await end(50), '7:30', 'the time on the last card: 5:00, 1:40 and 0:50'); t.same(await t.eval(() => SR.save.done[2].t), 400, 'the best time after it');
      await out(); await tap(t, 'Chapters'); await tap(t, '3'); await tap(t, 'From the beginning'); await ready('Chapter 3'); await stop(20); await out(); await tap(t, 'Chapters'); await tap(t, '3'); await tap(t, 'Carry on'); await ready('Chapter 3 from its save point'); t.same(await t.eval(() => SR.Menu.cp), 2, 'the save point of the long run');
      await end(30); t.same(await t.eval(() => SR.save.done[3].t === undefined), true, 'no best time for a chapter that was begun, left and carried on further along');
    },

    'the men posted on a storm mast stand on the deck that is drawn, not in a heap of rock on it': async t => {
      await keep(t, { v: 1, ch: 5, done: {}, cpc: 5, cp: 1 }); await t.load(true);
      await t.eval(() => { const man = SR.Foes.man; window.__men = []; SR.Foes.man = function (kind, x, y, z) { const m = man.apply(this, arguments); __men.push({ x, y, z, lift: m.o.lift || 0 }); return m; }; });
      await t.press('.list .go'); await opens(t, 'Continue');
      const off = await t.eval(() => { const meshes = [], rc = new THREE.Raycaster(), W = SR.W; SR.G.level.root.updateMatrixWorld(true); SR.G.level.root.traverse(o => { if (o.isMesh && !o.material.transparent) meshes.push(o); });
        return __men.map(m => { const feet = W.ground(m.x, m.z, m.y, .5).y + m.lift, p = new THREE.Vector3(m.x, feet, m.z); rc.set(new THREE.Vector3(m.x, feet + 1.2, m.z), new THREE.Vector3(0, -1, 0)); const hit = rc.intersectObjects(meshes, false)[0];
          for (let i = 0; i < 8; i++) W.move(p, 0, 0, .32, 1.7);
          return { at: m.x.toFixed(0) + ', ' + m.z.toFixed(0), ground: hit ? hit.point.y - feet : 99, push: Math.hypot(p.x - m.x, p.z - m.z) }; }); });
      t.same(off.length, 6, 'the men on the masts');
      for (const m of off) t.check(Math.abs(m.ground) <= .15 && m.push < .1, 'the man posted at ' + m.at + ' starts ' + Math.abs(m.ground * 100).toFixed(0) + ' cm ' + (m.ground > 0 ? 'under' : 'over') + ' the ground that is drawn, and is shoved ' + m.push.toFixed(2) + ' m');
    // the lift belongs to the post: a man walked off it stands on the ground where he gets to
    const walked = await t.eval(() => {
      const W = SR.W, p = __men[0], g0 = W.ground(p.x, p.z, p.y, .5).y, v = new THREE.Vector3(), spot = [];
      for (let a = 0; a < 32 && !spot.length; a++) { const x = p.x + Math.sin(a * Math.PI / 16) * 3, z = p.z + Math.cos(a * Math.PI / 16) * 3, y = W.ground(x, z, g0 + .3, .5).y; v.set(x, y, z); W.move(v, 0, 0, .32, 1.7); if (Math.abs(y - g0) < .1 && Math.hypot(v.x - x, v.z - z) < .01) spot.push(x, z); }
      window.__walk = { m: SR.Foes.man('lampman', p.x, p.y, p.z, { lift: .26, brain: SR.Foes.IDLE }), spot }; return spot.length;
    });
    t.same(walked, 2, 'somewhere on the deck to walk him to');
    const above = () => t.eval(() => { const m = __walk.m; return m.pos.y - SR.W.ground(m.pos.x, m.pos.z, m.pos.y, .5).y; });
    await t.run(800); const posted = await above();
    t.check(Math.abs(posted - .26) <= .03, 'at his post a lifted man stands ' + (posted * 100).toFixed(0) + ' cm up, not 26');
    await t.eval(() => { const m = __walk.m; m.pos.x = __walk.spot[0]; m.pos.z = __walk.spot[1]; });
    await t.run(800); const off2 = await above();
    t.check(Math.abs(off2) <= .03, 'moved 3 m off his post a lifted man stands ' + (off2 * 100).toFixed(0) + ' cm off the ground');
    // and once he has fallen it is gone, even back at the post
    await t.eval(() => { const m = __walk.m; m.pos.x = m.post[0]; m.pos.z = m.post[1]; m.pos.y += 1.5; });
    await t.run(1500); const fallen = await above();
    t.check(Math.abs(fallen) <= .03, 'after a fall a lifted man stands ' + (fallen * 100).toFixed(0) + ' cm off the ground');
    },

    'a hard landing reads from behind: down low, the fist at the ground, no arm stuck out': async t => {
      await from(t, 4, 1);
      const land = async () => {
        await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); P.place(410, 24, 708, 0); P.mode = 'air'; });
        for (let i = 0; i < 6; i++) { await t.eval(() => { SR.In.mouseDY += 130; }); await t.run(50); }
        await t.eval(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }))); await t.run(50); await t.eval(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV' })));
        await t.until(() => SR.G.player.mode === 'ground', 4000, 'the dive does not land'); await t.run(450);
      };
      // centimetres above the ground he stands on, and each hand under its own shoulder
      const shape = () => t.eval(() => { const P = SR.G.player, b = P.actor.bones, V = THREE.Vector3; P.actor.root.updateMatrixWorld(true); const y = n => Math.round((b[n].getWorldPosition(new V()).y - P.pos.y) * 100);
        return { left: y('upperarm_l') - y('hand_l'), right: y('upperarm_r') - y('hand_r'), fist: y('hand_r'), hips: y('pelvis'), low: Math.min(y('foot_l'), y('foot_r'), y('calf_l'), y('calf_r'), y('hand_l'), y('hand_r')) }; });
      for (const calm of [false, true]) {
        await t.eval(c => { SR.settings.shake = !c; SR.settings.flashes = !c; }, calm); await land(); const a = await shape(), how = (calm ? 'with shaking and flashes off, ' : '') + JSON.stringify(a);
        t.check(a.left >= 20 && a.right >= 20, 'an arm is stuck out level with the shoulder in the landing: ' + how);
        t.check(a.fist <= 30 && a.hips <= 50, 'he is not down on the ground with a fist to it: ' + how);
        t.check(a.low >= 0, 'part of him is under the ground: ' + how);
        await t.run(1500); t.check((await shape()).hips > 75, 'he does not get up again');
      }
    },

    'a hard landing lies with what it landed on: along a slope, and clear of a wall behind him': async t => {
      await from(t, 4, 1);
      // dropped hard, facing up the slope (yaw null) or as told; centimetres of each bone over the ground straight under it, and to the wall behind
      const land = async (x, z, yaw) => {
        await t.eval(([x, z, yaw]) => { const P = SR.G.player, W = SR.W; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; });
          const f = (a, b) => W.floor(a, 80, b).y, gy = f(x, z); if (yaw === null) yaw = Math.atan2(f(x + 1, z) - f(x - 1, z), f(x, z + 1) - f(x, z - 1));
          if (!SR.FX.__mark) { SR.FX.__mark = SR.FX.mark; SR.FX.mark = function (...q) { window.__mk = q; return SR.FX.__mark.apply(this, q); }; } window.__mk = null;
          P.place(x, gy + 1.6, z, yaw); P.mode = 'air'; SR.Cam.snap(yaw, -.25); P.vel.set(0, -26, 0); }, [x, z, yaw]);
        await t.until(() => SR.G.player.mode === 'ground', 4000, 'the drop does not land'); await t.run(250);
        return t.eval(() => { const P = SR.G.player, W = SR.W, A = P.actor, V = THREE.Vector3; A.root.updateMatrixWorld(true); const o = { lie: A.plane ? A.plane.length() : 0 };
          for (const n of ['foot_l', 'foot_r', 'hand_r', 'calf_r']) { const q = A.bones[n].getWorldPosition(new V()); const g = W.floor(q.x, q.y + .8, q.z).y; o[n] = Math.round((q.y - g - W.rise(q.x, g, q.z)) * 100);   // (over the ground as it is drawn)
            const s = Math.sin(A.root.rotation.y), c = Math.cos(A.root.rotation.y), h = W.ray(q.x, q.y, q.z, -s, 0, -c, 2); if (n === 'foot_r') o.behind = h && h.box ? Math.round(h.t * 100) : null; }
          // how far the broken stone under him is off the ground a metre to each side of it, along the way it was laid
          const top = (x, y, z) => { const f = W.floor(x, y, z).y; return f + W.rise(x, f, z); };
          const m = window.__mk; if (m) o.stone = Math.round(Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Math.abs(m[1] - (m[3] * dx + m[5] * dz) / m[4] - top(m[0] + dx, m[1] + 1.2, m[2] + dz)))) * 100);
          return o; });
      };
      const flat = await land(410, 708, 0);
      t.check(flat.lie < .02, 'he leans on flat ground: ' + JSON.stringify(flat));
      for (const [x, z] of [[268, 744], [308, 784]]) {
        await t.run(1500); const a = await land(x, z, null), how = x + ',' + z + ' ' + JSON.stringify(a) + ', flat ' + JSON.stringify(flat);
        for (const n of ['foot_l', 'foot_r', 'hand_r', 'calf_r']) t.check(Math.abs(a[n] - flat[n]) <= 12, n + ' is not where the slope is: ' + how);
        t.check(a.stone <= 15, 'the broken stone does not lie along the slope: ' + how);
      }
      await t.run(1500); t.check(await t.eval(() => !SR.G.player.actor.lie), 'still leaning after he has got up');
      const w = await land(407.14, 740, -Math.PI / 2);
      t.check(w.behind !== null && w.behind >= 41, 'the back leg is in the wall: ' + JSON.stringify(w));
    },

    'a landing slide on a hill keeps both boots on the hill: it leans with it, and is not a few frames behind the rise': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); });
      // thrown in low and fast up a slope (10 degrees, then 20); in every picture of the slide, the lowest point of each sole over the rock as drawn
      for (const [at, yaw, vx] of [[[255, 71, 908], 4.712, -28], [[555, 47, 873], 1.571, 24]]) {
        await t.run(900);
        await t.eval(([at, yaw, vx]) => { const P = SR.G.player, W = SR.W, A = P.actor, V = THREE.Vector3; P.place(at[0], at[1], at[2], yaw); P.mode = 'air'; SR.Cam.snap(yaw, 0); P.vel.set(vx, -24, 0); SR.In.fake = { crouch: 1, up: 1 }; const out = window.__sl = [];
          if (window.__off) window.__off(); window.__off = SR.on('drawn', () => { const k = P.S.skidT; if (P.mode !== 'ground' || !(k > .12 && k < .5)) return; A.root.updateMatrixWorld(true);
            out.push(['l', 'r'].map(s => { let lo = 9; for (const c of A.boots[s]) { const q = new V().copy(c.p).applyMatrix4(A.bones[c.bone].matrixWorld); let h = W.skin(q.x, q.z, q.y - 1.5, q.y + 1.5); if (h === null) h = W.ground(q.x, q.z, q.y + .6, .05).y; lo = Math.min(lo, q.y - h); } return Math.round(lo * 100); })); }); }, [at, yaw, vx]);
        await t.until(() => SR.G.player.mode === 'ground' && !(SR.G.player.S.skidT > .1), 5000, 'no landing slide');
        const r = await t.eval(() => { SR.In.fake = {}; return window.__sl; });
        t.check(r.length >= 3, 'the slide was not seen: ' + JSON.stringify(r));
        t.check(r.every(([l, q]) => Math.abs(l) <= 8 && Math.abs(q) <= 8), 'a boot is in the hill or over it (cm, left and right): ' + at + ' ' + JSON.stringify(r));
      }
    },

    'a folded knee keeps its cap on it: on a landing slide and a hard landing the cap is no further off the leg than standing': async t => {
      await from(t, 4, 1);
      await t.eval(kneeGap);
      for (const [how, at, vel, keys, ready] of [['landing slide', [498, 10, 712], [-28, -24], { crouch: 1, up: 1 }, () => SR.G.player.S.skidT > 0 && SR.G.player.S.skidT <= .36], ['hard landing', [436, 12, 720], [0, -34], { crouch: 1 }, () => SR.G.player.S.softT > .4]]) {
        await t.run(900);
        await t.eval(([at, vel, keys, ready]) => { const P = SR.G.player, yaw = vel[0] ? 4.712 : 0, ok = eval('(' + ready + ')'); P.S.skidT = 0; P.S.softT = 0; P.place(at[0], at[1], at[2], yaw); P.mode = 'air'; SR.Cam.snap(yaw, 0); P.vel.set(vel[0], vel[1], 0); SR.In.fake = keys; window.__kn = null;
          if (window.__off) window.__off(); window.__off = SR.on('drawn', () => { if (!window.__kn && P.mode === 'ground' && ok()) window.__kn = ['l', 'r'].map(window.__gap); }); }, [at, vel, keys, String(ready)]);
        await t.until(() => !!window.__kn, 5000, 'no ' + how);
        const r = await t.eval(() => { SR.In.fake = {}; return window.__kn; });
        t.check(Math.max(r[0].bend, r[1].bend) > 90, 'no knee is folded in the ' + how + ': ' + JSON.stringify(r));
        t.check(r.every(q => q.cm.every(c => c <= 3.8)), 'a knee cap hangs off the leg on the ' + how + ' (cm, left and right): ' + JSON.stringify(r));
      }
    },

    'the heavy suit keeps its knee caps on its legs: walking, leaping and coming down a folded knee has no more gap under the cap than a straight one': async t => {
      await from(t, 4, 1);
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.cine = null; SR.G.player.dispose(); const P = SR.G.player = SR.Kettle({}); P.can.hop = true; P.god = true; P.place(436, null, 720, Math.PI / 2); SR.Cam.snap(Math.PI / 2, 0); });
      await t.eval(kneeGap);
      await t.run(600);
      await t.eval(() => { const out = window.__kk = []; let n = 0; window.__off = SR.on('drawn', () => { if (++n % 4 === 0) out.push(window.__gap('l'), window.__gap('r')); }); });
      for (const [keys, ms] of [[{ up: 1 }, 1400], [{ jump: 1 }, 100], [{}, 1100], [{ up: 1 }, 300], [{ up: 1, jump: 1 }, 100], [{ up: 1 }, 1000]]) { await t.eval(k => { SR.In.fake = k; }, keys); await t.run(ms); }
      const r = await t.eval(() => { SR.In.fake = {}; window.__off(); return window.__kk.map(q => [q.bend, Math.max(...q.cm)]); }), bent = r.filter(q => q[0] > 70);
      t.check(bent.length > 6 && Math.max(...bent.map(q => q[0])) > 100, 'no knee was folded: ' + bent.length);
      t.check(bent.every(q => q[1] <= 6), 'a knee cap of the heavy suit hangs off the leg (bend, cm): ' + JSON.stringify(bent.sort((a, b) => b[1] - a[1]).slice(0, 6)));
    },

    'braking out of a fast flight he stops himself: boots driven out ahead, sat up over them, both hands pushed forward and below his head': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); SR.settings.shake = false; /* calmer gusts, they come at random */ P.place(255, 120, 908, 4.712); P.mode = 'air'; SR.Cam.snap(4.712, 0); SR.In.fake = { up: 1, sprint: 1 }; });
      await t.run(1600);
      await t.eval(() => { const P = SR.G.player, A = P.actor, V = THREE.Vector3; SR.In.fake = {}; let t0 = null; const out = window.__br = [];
        window.__off = SR.on('drawn', () => { if (P.mode !== 'air') return; if (t0 === null) t0 = P.S.bobT; const k = P.S.bobT - t0; if (k < .3 || k > .75) return; A.root.updateMatrixWorld(true);
          const y = A.root.rotation.y, at = n => A.bones[n].getWorldPosition(new V()), ahead = v => v.x * Math.sin(y) + v.z * Math.cos(y), hip = at('pelvis'), neck = at('neck_01').sub(hip), head = at('Head');
          const rel = n => at(n).sub(hip);
          out.push({ back: Math.round(Math.atan2(-ahead(neck), neck.y) * 57.3), boot: Math.round(Math.max(ahead(rel('foot_l')), ahead(rel('foot_r'))) * 100), hand: Math.round(Math.min(ahead(rel('hand_l')), ahead(rel('hand_r'))) * 100), over: Math.round(Math.max(at('hand_l').y - head.y, at('hand_r').y - head.y) * 100) }); }); });
      await t.run(1000);
      const r = await t.eval(() => window.__br), mid = r.filter((_, i) => i % 3 === 0);
      t.check(r.length >= 10, 'the braking was not seen: ' + r.length);
      t.check(r.every(q => q.back <= 40), 'he lies back as if in a chair (deg): ' + JSON.stringify(mid));
      t.check(r.every(q => q.boot >= 25), 'no boot is out ahead to stop him (cm): ' + JSON.stringify(mid));
      t.check(r.every(q => q.hand >= 25 && q.over <= -1), 'the hands are not pushed out ahead below the head (cm): ' + JSON.stringify(mid));
    },

    'on the hills you, a man and a fallen man are drawn on the ground you can see, which is not quite the ground that stops you': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); });
      // places where the drawn rock is 20 to 30 cm over what stops you, and under it: centimetres of the balls of the feet over the rock straight under them
      const lows = [];
      for (const [x, z] of [[308, 784], [183, 767], [268, 744], [585, 965]]) {
        await t.eval(([x, z]) => { const P = SR.G.player, W = SR.W; P.place(x, W.floor(x, 80, z).y, z, Math.PI / 2);
          const m = window.__m || (window.__m = SR.Foes.man('hand', x, null, z, {})); if (!m.a.root.parent) SR.R.scene.add(m.a.root); if (m.a.rag) SR.Rag.release(m.a); m.rag = false; m.upT = 0;
          m.pos.set(x + 1.6, W.floor(x + 1.6, 80, z).y, z); m.pp.copy(m.pos); m.a.up = null; m.ghost = m.hush = true; m.o.hush = false; m.steer = function () { this.vel.set(0, 0, 0); }; }, [x, z]);
        await t.run(1500);
        const look = () => t.eval(() => { const P = SR.G.player, m = window.__m, V = THREE.Vector3, ray = new THREE.Raycaster(), lv = SR.G.level.lv;
          const over = (a, names) => { a.root.updateMatrixWorld(true); return names.map(n => { const q = a.bones[n].getWorldPosition(new V()); ray.set(new V(q.x, q.y + 3, q.z), new V(0, -1, 0)); const h = ray.intersectObject(lv.rockBatch, false); return h.length ? Math.round((q.y - h[0].point.y) * 100) : null; }); };
          return { you: over(P.actor, ['ball_l', 'ball_r']), man: over(m.a, m.rag ? ['pelvis', 'spine_03', 'Head', 'foot_l', 'foot_r'] : ['ball_l', 'ball_r']), stop: m.rag ? Math.min(...['pelvis', 'spine_03', 'Head', 'foot_l', 'foot_r'].map(n => { const q = m.a.bones[n].getWorldPosition(new V()); return Math.round((q.y - SR.W.floor(q.x, q.y + .5, q.z).y) * 100); })) : null, at: [P.pos.y - SR.W.floor(P.pos.x, P.pos.y + 1, P.pos.z).y, m.pos.y - SR.W.floor(m.pos.x, m.pos.y + .5, m.pos.z).y] }; });
        const up = await look(), how = x + ',' + z + ' ' + JSON.stringify(up);
        // (a ball of a foot is a few centimetres over its sole; on a side slope the downhill foot of a man cannot always reach)
        for (const n of up.you) t.check(n !== null && n > -6 && n < 20, 'your boots are not on the hill you see: ' + how);
        t.check(Math.min(...up.man) > -13 && Math.min(...up.man) < 14, 'his are not: ' + how);
        await t.eval(() => { const m = window.__m; m.ghost = false; m.hp = m.hpMax = 1e6; m.throwBy(new THREE.Vector3(0, 1, 0)); });
        // (on a steep hill he rolls and slides for a while, and may stop bent double: the last look before he gets up is the one that counts)
        let down = null; for (let i = 0; i < 60; i++) { await t.run(200); const q = await look(); if (q.man.length === 5) down = q; else if (down) break; }
        t.need(down, 'he was thrown up and never lay down: ' + x + ',' + z); const say = x + ',' + z + ' ' + JSON.stringify(down);
        const low = Math.min(...down.man); lows.push([low, down.stop]); t.check(low > -22 && low < 22, 'fallen, he is in the hill or clear of it: ' + say);
      }
      // (one fall lies a hand higher or lower than the next, so all four together: his lowest bone lies some 6 cm over what he lies on. Is that the hill you see, or what stops him?)
      const nearer = lows.reduce((sum, [hill, stop]) => sum + Math.abs(stop - 6) - Math.abs(hill - 6), 0);
      t.check(nearer > 20, `fallen, he does not lie on the hill you see but on what stops him (${nearer} cm nearer to the hill, his lowest bone over the hill and over what stops him: ${JSON.stringify(lows)})`);
    },

    'the boots of both suits stand on flat ground and never go through it: standing, walking, running and in a punch': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.foes.forEach(f => { f.ghost = true; });
        const down = window.__down = {}, od = SR.In.down, op = SR.In.pressed; window.__prs = {}; SR.In.down = x => down[x] || od(x); SR.In.pressed = x => { if (__prs[x]) { __prs[x] = 0; return true; } return op(x); };
        // the lowest point of the plates of each boot and toe cap, in centimetres over the ground the suit stands on
        const v = new THREE.Vector3();
        window.__lows = () => { const P = SR.G.player, a = P.actor, rig = P.suit.rig, ground = a.root.position.y - a.sole; a.root.updateMatrixWorld(true);
          const low = { l: 1e9, r: 1e9 }, g = rig.meshes[0].geometry, pos = g.attributes.position, si = g.attributes.skinIndex;
          for (let i = 0; i < pos.count; i++) { const q = rig.plates[si.getX(i)], m = /^(foot|ball)_([lr])$/.exec(q.joint || ''); if (m) low[m[2]] = Math.min(low[m[2]], v.fromBufferAttribute(pos, i).applyMatrix4(q.m).applyMatrix4(a.root.matrixWorld).y); }
          return [(low.l - ground) * 100, (low.r - ground) * 100]; };
        SR.on('drawn', () => { if (window.__seen && !SR.G.player.actor.airborne && window.__seen.length < 40) __seen.push(__lows()); }); });
      const watch = async ms => { await t.eval(() => { window.__seen = []; }); await t.run(ms); return t.eval(() => { const q = window.__seen, lower = q.map(f => Math.min(...f)).sort((a, b) => a - b); return { n: q.length, deepest: +lower[0].toFixed(1), middle: +lower[lower.length >> 1].toFixed(1) }; }); };
      const stand = () => t.eval(() => { const P = SR.G.player; for (const k in __down) delete __down[k]; P.auto = { x: 0, y: 0 }; P.vel.set(0, 0, 0); P.place(436, SR.W.ground(436, 720, 8, .5).y, 720, Math.PI / 2); });
      for (const kind of ['Kettle', 'Bird']) {
        await t.eval(k => { SR.G.player.dispose(); const P = SR.G.player = SR[k]({}); P.god = true; SR.Cam.snap(Math.PI / 2, 0); }, kind);
        const got = {};
        await stand(); await t.run(2500); got.standing = await watch(600);
        await t.eval(() => { SR.G.player.auto = { x: 0, y: 1, speed: 1 }; }); await t.run(1000); got.walking = await watch(900);
        await t.eval(() => { __down.sprint = 1; }); got.running = await watch(500);
        await stand(); await t.run(1500); await t.eval(() => { __prs.fire = 1; }); got.punching = await watch(900);
        for (const how in got) { const g = got[how], say = kind + ', ' + how + ': ' + JSON.stringify(g); t.check(g.n > 8, 'not watched on the ground long enough: ' + say); t.check(g.deepest > -1, 'a boot goes into the flat ground: ' + say); t.check(g.middle > -1 && g.middle < 1, 'the boot that is down is not on the ground: ' + say); }
      }
    },

    'at a ledge a foot stays on the level you stand on, standing and walking over it': async t => {
      await from(t, 3, 4); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.foes.forEach(f => { f.ghost = true; });
        window.__reach = { most: 0, pop: 0, n: 0, was: null };
        SR.on('drawn', () => { const a = SR.G.player.actor, q = window.__reach, f = a._fd; if (a.airborne || !f) { q.was = null; return; } q.n++; q.most = Math.max(q.most, Math.abs(f.l), Math.abs(f.r));
          if (q.was) q.pop = Math.max(q.pop, Math.abs(f.l - q.was[0]), Math.abs(f.r - q.was[1])); q.was = [f.l, f.r]; }); });
      // eight ledges and broken faces on the coast, each walked across two ways
      for (const [x, z] of [[162.9, 696.4], [340, 744.6], [364.7, 758.9], [427.1, 760.2], [-305, 169.2], [-369.4, 144], [-323.2, 109], [-300.8, 120.2]]) {
        for (const yaw of [.1, 1.67]) {
          await t.eval(([x, z, yaw]) => { const P = SR.G.player, W = SR.W, px = x - Math.sin(yaw) * 1.6, pz = z - Math.cos(yaw) * 1.6; P.god = true; P.vel.set(0, 0, 0); P.auto = { x: 0, y: 0 };
            P.place(px, W.ground(px, pz, W.floor(x, 80, z).y + .3, .6).y, pz, yaw); SR.Cam.snap(yaw, 0); }, [x, z, yaw]);
          await t.run(700); await t.eval(() => { window.__reach = { most: 0, pop: 0, n: 0, was: null }; SR.G.player.auto = { x: 0, y: 1, speed: 1 }; }); await t.run(2100);
          const q = await t.eval(() => window.__reach), say = 'at ' + x + ',' + z + ' going ' + yaw + ': ' + JSON.stringify(q);
          t.check(q.n > 40, 'not watched on the ground long enough ' + say); t.check(q.most < .33, 'a foot is stretched to another level ' + say); t.check(q.pop < .36, 'a foot jumps from one level to another ' + say);
        }
      }
    },

    'walked off the edge of a step, you stop with both boots on it: neither hangs over the drop, and no foot jumps there': async t => {
      await from(t, 1, 1); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.foes.forEach(f => { f.ghost = true; });
        const v = new THREE.Vector3(), w = new THREE.Vector3();
        SR.on('drawn', () => { const q = window.__step; if (!q) return; const a = SR.G.player.actor, W = SR.W; a.root.updateMatrixWorld(true);
          for (const s of ['l', 'r']) {
            const f = a.bones['foot_' + s].getWorldPosition(new THREE.Vector3()), b = a.bones['ball_' + s].getWorldPosition(new THREE.Vector3());
            const pts = [f.clone().setY(f.y - .085 * a.hs), b.clone().setY(b.y - .035), b.clone().addScaledVector(w.copy(b).sub(f).setY(0).normalize(), .06).setY(b.y - .035)];   // (a centimetre short of the tip: the game draws a boot in until the tip is just on the step)
            const low = Math.min(...pts.map(p => p.y)), down = pts.filter(p => p.y < low + .05);
            const off = down.filter(p => p.y - W.ground(p.x, p.z, f.y + .45, .03, {}).y > .12).length;
            if (low - W.ground(f.x, f.z, f.y + .45, .03, {}).y < .06 || off) { q.n++; if (off / down.length >= .3) q.hang++; }
            if (q[s]) q.pop = Math.max(q.pop, q[s].distanceTo(f)); q[s] = f;
          } }); });
      // two steps of the cave, each walked off towards the drop: [x, z, the way up it, the low floor, its height]
      for (const [x, z, yaw, y, j] of [[-22.84, 30.97, 3.14, 0, .55], [30.52, -27.79, 1.57, -.01, .56]]) {
        await t.eval(([x, z, yaw, y, j]) => { const P = SR.G.player, W = SR.W, px = x + Math.sin(yaw) * 1.3, pz = z + Math.cos(yaw) * 1.3; window.__step = null; P.god = true; P.vel.set(0, 0, 0); P.auto = { x: 0, y: 0 };
          P.place(px, W.ground(px, pz, y + j + .3, .05).y, pz, yaw + Math.PI); SR.Cam.snap(yaw + Math.PI, 0); }, [x, z, yaw, y, j]);
        await t.run(400); await t.eval(() => { SR.G.player.auto = { x: 0, y: 1, speed: 1 }; }); await t.run(900);
        await t.eval(() => { SR.G.player.auto = { x: 0, y: 0 }; }); await t.run(400);
        await t.eval(() => { window.__step = { n: 0, hang: 0, pop: 0 }; }); await t.run(800);
        const q = await t.eval(() => ({ n: window.__step.n, hang: window.__step.hang, pop: window.__step.pop })), say = 'at ' + x + ',' + z + ': ' + JSON.stringify(q);
        t.check(q.n > 30, 'the boots were not watched ' + say); t.check(q.hang === 0, 'a boot hangs over the drop ' + say); t.check(q.pop < .03, 'a foot jumps while you stand ' + say);
      }
    },

    'Kit walking and sprinting on flat ground: the sole that is down is on the floor, neither over it nor in it': async t => {
      await from(t, 3, 1); await skip(t, free, 15000, 'the scene cannot be skipped');
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.foes.forEach(f => { f.ghost = true; }); SR.G.player.god = true;
        const down = window.__down = {}, od = SR.In.down; SR.In.down = x => down[x] || od(x);
        const V = THREE.Vector3, v = new V(), a = SR.G.player.actor, pts = [];
        a.root.traverse(o => { if (!o.isSkinnedMesh) return; const sk = o.skeleton, g = o.geometry.attributes, at = n => new V().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b => b.name === n)].clone().invert());
          for (const s of ['l', 'r']) { const idx = []; for (let i = 0; i < g.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) { const n = sk.bones[g.skinIndex.getComponent(i, k)].name; if (n === 'foot_' + s || n === 'ball_' + s) w += g.skinWeight.getComponent(i, k); } if (w > .8) idx.push(i); }
            if (!idx.length) continue; const up = at('pelvis').sub(at('foot_' + s)).normalize(), h = idx.map(i => new V().fromBufferAttribute(g.position, i).applyMatrix4(o.bindMatrix).dot(up)), low = Math.min(...h); idx.filter((i, j) => h[j] < low + .014).forEach(i => pts.push([o, i])); } });
        SR.on('drawn', () => { if (!window.__w) return; a.root.updateMatrixWorld(true); let lo = 1e9; for (const [o, i] of pts) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y - SR.W.ground(v.x, v.z, v.y + .4, .03, {}).y - (a.up || 0)); } __w.push(lo * 100); }); });
      for (const [how, sprint] of [['walking', 0], ['sprinting', 1]]) {
        await t.eval(() => { const P = SR.G.player; window.__w = null; for (const k in __down) delete __down[k]; P.auto = { x: 0, y: 0 }; P.vel.set(0, 0, 0); P.place(436, SR.W.ground(436, 720, 8, .5).y, 720, Math.PI / 2); SR.Cam.snap(Math.PI / 2, 0); });
        await t.run(600); await t.eval(s => { SR.G.player.auto = { x: 0, y: 1, speed: 1 }; if (s) __down.sprint = 1; }, sprint); await t.run(700);
        await t.eval(() => { window.__w = []; }); await t.run(1200);
        // (a run leaves the ground between strides: only the pictures with a boot within 5 cm of it are a footfall, and the first and last of one are on their way down or up)
        const q = await t.eval(() => { const w = window.__w, near = w.filter(y => y < 5), stance = w.filter((y, i) => y < 5 && w[i - 1] < 5 && w[i + 1] < 5); return { n: stance.length, low: +Math.min(...near).toFixed(2), high: +Math.max(...stance).toFixed(2) }; }), say = how + ': ' + JSON.stringify(q);
        t.check(q.n > 25, 'the footfalls were not watched ' + say); t.check(q.low > -.5, 'a sole goes into the floor ' + say); t.check(q.high < .5, 'the sole that is down floats over the floor ' + say);
      }
      await t.eval(() => { SR.G.player.auto = null; window.__w = null; });
    },

    'a dash on the ground is run out of: you do not fold down into a crouch when it ends': async t => {
      await from(t, 4, 1);
      await t.eval(() => { SR.stopScripts(); SR.G.level.step = () => {}; SR.G.foes.forEach(f => { f.ghost = true; }); const P = SR.G.player; P.god = true; P.can.dash = true;
        const v = new THREE.Vector3(); window.__pel = 9; SR.on('drawn', () => { const a = SR.G.player.actor; if (window.__pel == null) return; a.root.updateMatrixWorld(true); window.__pel = Math.min(window.__pel, a.bones.pelvis.getWorldPosition(v).y - a.root.position.y); });
        const was = SR.In.pressed; SR.In.pressed = k => { if (k === 'sprint' && window.__dash) { window.__dash = false; return true; } return was(k); }; });
      // to the right, and backwards, on the flat of the harbour
      for (const stick of [[1, 0], [0, -1]]) {
        await t.eval(() => { const P = SR.G.player; P.vel.set(0, 0, 0); P.dashCool = 0; P.place(432, SR.W.ground(432, 720, 8, .5).y, 720, Math.PI / 2); SR.Cam.snap(Math.PI / 2, 0); });
        await t.run(900); await t.eval(s => { window.__pel = 9; SR.In.fake = { stick: s }; }, stick); await t.run(40);
        await t.eval(() => { window.__dash = true; }); await t.run(30); const dashed = await t.eval(() => { SR.In.fake = null; return SR.G.player.S.dashT > 0; }); await t.run(1100);
        const low = await t.eval(() => window.__pel);
        t.check(dashed, 'no dash happened with the stick at ' + stick); t.check(low > .65, 'the hips drop to ' + low.toFixed(2) + ' m after a dash with the stick at ' + stick);
      }
    },

    'on a side slope each boot is down on the hill and lies along it, standing, walking and in the middle of a blow': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player, W = SR.W, lv = SR.G.level.lv, V = THREE.Vector3; SR.R.q.lod = [5000, 6000]; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; });
        const m = window.__m = SR.Foes.man('hand', 200, null, 760, {}); if (!m.a.root.parent) SR.R.scene.add(m.a.root); m.ghost = m.hush = true; m.o.hush = false; m.think = function () {};
        const ray = new THREE.Raycaster(), v = new V(), drawn = (x, y, z) => { ray.set(new V(x, y + 1, z), new V(0, -1, 0)); const h = ray.intersectObject(lv.rockBatch, false); return h.length && h[0].point.y > y - .7 ? h[0].point.y : W.ground(x, z, y + .4, .2).y; };
        window.__drawn = drawn;
        // the underside of a boot: the points of the skin that go with the foot and lie lowest as the model was made
        const soles = a => a.__s || (a.__s = (() => { const out = { l: [], r: [] }; a.root.traverse(o => { if (!o.isSkinnedMesh) return; const sk = o.skeleton, g = o.geometry.attributes, at = n => new V().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b => b.name === n)].clone().invert());
          for (const s of ['l', 'r']) { const idx = []; for (let i = 0; i < g.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) { const n = sk.bones[g.skinIndex.getComponent(i, k)].name; if (n === 'foot_' + s || n === 'ball_' + s) w += g.skinWeight.getComponent(i, k); } if (w > .8) idx.push(i); }
            if (!idx.length) continue; const up = at('pelvis').sub(at('foot_' + s)).normalize(), h = idx.map(i => new V().fromBufferAttribute(g.position, i).applyMatrix4(o.bindMatrix).dot(up)), low = Math.min(...h); idx.filter((i, j) => h[j] < low + .014).filter((i, j, l) => !(j % Math.ceil(l.length / 40))).forEach(i => out[s].push([o, i])); } }); return out; })());
        // centimetres of the lowest point of each sole over the drawn ground under it, and whether each knee still points the way he faces
        window.__boots = a => { a.root.updateMatrixWorld(true); const S = soles(a), r = { low: [], off: [], knee: [] }, fwd = new V(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y));
          for (const s of ['l', 'r']) { let lo = 1e9, hi = -1e9; for (const [o, i] of S[s]) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); const c = (v.y - drawn(v.x, v.y, v.z)) * 100; lo = Math.min(lo, c); hi = Math.max(hi, c); }
            const [h, k, f] = ['thigh_', 'calf_', 'foot_'].map(n => a.bones[n + s].getWorldPosition(new V())), line = f.clone().sub(h).normalize(), off = k.sub(h); off.addScaledVector(line, -off.dot(line));
            r.low.push(Math.round(lo)); r.off.push(Math.round(hi - lo)); r.knee.push(Math.round(off.dot(fwd) * 100)); }
          return r; };
      });
      // hills of 20 to 28 degrees, stood across them, so that one foot is well above the other
      for (const [x, z] of [[188.7, 705.8], [183, 767], [308, 784]]) {
        await t.eval(([x, z]) => { const P = SR.G.player, W = SR.W, m = window.__m, y = W.floor(x, 80, z).y, d = window.__drawn;
          const gx = d(x + .35, y, z) - d(x - .35, y, z), gz = d(x, y, z + .35) - d(x, y, z - .35), yaw = Math.atan2(-gz, gx), mx = x + Math.sin(yaw) * 2.2, mz = z + Math.cos(yaw) * 2.2;
          window.__at = { x, y, z, yaw, mx, mz }; P.place(x, y, z, yaw); m.pos.set(mx, W.floor(mx, 80, mz).y, mz); m.pp.copy(m.pos); m.a.up = null; m.yaw = m.want = yaw; m.steer = function () { this.speed = 0; this.path = null; this.vel.set(0, 0, 0); }; }, [x, z]);
        const look = () => t.eval(() => ({ you: window.__boots(SR.G.player.actor), man: window.__boots(window.__m.a) }));
        const check = (b, what, top) => { const how = what + ' at ' + x + ',' + z + ' ' + JSON.stringify(b);
          // (these are the points of your skin, inside the suit's boots: 3 cm up on the flat, where a man's are on the ground)
          t.check(b.you.low[0] > -3 && b.you.low[0] < 7 && b.you.low[1] > -3 && b.you.low[1] < top, 'your boots are off the hill, ' + how);
          t.check(b.man.low[0] > -7 && b.man.low[0] < 5 && b.man.low[1] > -7 && b.man.low[1] < top - 1, 'his are, ' + how);
          t.check(Math.min(...b.you.knee, ...b.man.knee) > -2, 'a knee bends backwards, ' + how); };
        await t.run(2500); const still = await look(); check(still, 'standing', 7);
        // (lying along the slope, a sole is the same height off it all over, to within the roll of its toe)
        t.check(Math.max(...still.you.off, ...still.man.off) <= 7, 'a boot does not lie along the hill at ' + x + ',' + z + ' ' + JSON.stringify(still));
        await t.eval(() => { SR.G.player.actor.move('bigSwing'); window.__m.a.move('bigSwing'); });
        await t.run(300); check(await look(), 'swinging', 13);   // (the right foot is up on its toe in this blow, on the flat too)
        await t.run(1400);
        // walking along the hill: the boot that is down, over a second and a bit
        await t.eval(() => { const m = window.__m, a = window.__at; m.steer = function (dt) { this.speed = 1.3; this.path = null; const vx = Math.sin(a.yaw) * 1.3, vz = Math.cos(a.yaw) * 1.3; this.vel.set(vx, 0, vz); this.yaw = this.want = a.yaw; const nx = this.pos.x + vx * dt, nz = this.pos.z + vz * dt; this.pos.set(nx, SR.W.floor(nx, this.pos.y + 1, nz).y, nz); this.pp.copy(this.pos); }; });
        await t.run(600); const down = [];
        for (let i = 0; i < 24; i++) { await t.run(50); const b = await t.eval(() => { const a = window.__m.a, on = a._fp; return window.__boots(a).low.filter((v, j) => on[j ? 'r' : 'l'].on); }); down.push(...b); }
        down.sort((p, q) => p - q);
        t.check(down.length > 8 && down[down.length >> 1] > -5 && down[down.length >> 1] < 4 && down[1] > -8, 'walking, the boot he stands on is off the hill at ' + x + ',' + z + ': ' + JSON.stringify(down));
      }
    },

    'a fallen man has a soft shade under him that lies along the hill, comes as he comes to rest and goes as he gets up': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player, W = SR.W, x = 183, z = 767; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; });
        P.place(x - 4, W.floor(x - 4, 80, z - 5).y, z - 5, 0);
        const m = window.__m = SR.Foes.man('hand', x, null, z, {}); if (!m.a.root.parent) SR.R.scene.add(m.a.root);
        m.pos.set(x, W.floor(x, 80, z).y, z); m.pp.copy(m.pos); m.hush = true; m.o.hush = false; m.steer = function () { this.vel.set(0, 0, 0); };
        const F = SR.FX, blob = F.blob; window.__shade = []; F.blob = function (x, y, z, s, tall, wide, body, gx, gz, k) { if (!tall && !body && gx !== undefined) window.__shade.push({ x, y, z, gx, gz, k }); return blob.apply(F, arguments); }; });
      await t.run(800);
      // (the patches asked for in one picture: those of the last frame, taken after it)
      const look = () => t.eval(() => { const m = window.__m, lv = SR.G.level.lv, ray = new THREE.Raycaster(), V = THREE.Vector3; window.__shade.length = 0; m.draw(1, 0);
        const drawn = (x, y, z) => { ray.set(new V(x, y + 1.5, z), new V(0, -1, 0)); const h = ray.intersectObject(lv.rockBatch, false); return h.length ? h[0].point.y : 1e4; };
        const at = window.__shade.filter(q => Math.hypot(q.x - m.c.x, q.z - m.c.z) < 2.5);
        // each patch against the rock you see: at its middle, and a hand out to the side and along, where the patch's own tilt puts it
        const off = at.map(q => Math.max(Math.abs(q.y - drawn(q.x, q.y, q.z)), Math.abs(q.y + q.gx * .25 - drawn(q.x + .25, q.y, q.z)), Math.abs(q.y + q.gz * .25 - drawn(q.x, q.y, q.z + .25))));
        off.sort((a, b) => a - b);
        return { n: at.length, k: at.length ? Math.max(...at.map(q => q.k)) : 0, typical: off.length ? off[off.length >> 1] : 0, full: SR.R.q.shadow ? .45 : 1, rag: !!m.rag, up: m.upT || 0 }; });
      const before = await look();
      t.check(before.n === 0, 'standing, he has the patches of a man lying down: ' + JSON.stringify(before));
      await t.eval(() => { const m = window.__m; m.hp = m.hpMax = 1e6; m.throwBy(new THREE.Vector3(1.2, 1, 0)); });
      await t.run(120);
      const flying = await look();
      t.check(flying.k < .6 * flying.full, 'still going over, the shade is already all there: ' + JSON.stringify(flying));
      let rest = flying, gone = null;
      for (let i = 0; i < 40; i++) { await t.run(250); const s = await look(); if (s.rag && s.k >= rest.k) rest = s; if (!s.rag && i > 4) { await t.run(1500); gone = await look(); break; } }
      t.check(rest.n >= 6 && rest.k > .7 * rest.full, 'lying still, there is no shade under him: ' + JSON.stringify(rest));
      t.check(rest.typical < .03, 'the shade does not lie along the hill he is on: ' + JSON.stringify(rest));
      t.check(gone && gone.n === 0, 'up again, the shade is still on the ground: ' + JSON.stringify(gone));
    },

    'a heavy blow on a door shield is taken: the knees give, a foot goes back, the door comes in to him, and he sets himself again': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player, V = THREE.Vector3; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); P.place(425, SR.W.floor(425, 80, 732).y, 732, .6);
        const m = window.__m = SR.Foes.man('hand', 428, null, 738, { hatch: true }); if (!m.a.root.parent) SR.R.scene.add(m.a.root); if (!m.hatch) m.hatch = SR.Hatch.give(m);
        m.pos.set(428, SR.W.floor(428, 80, 738).y, 738); m.pp.copy(m.pos); m.yaw = m.want = 0; m.hush = true; m.o.hush = false; m.wait = 99; m.think = function () {}; m.steer = function () { this.speed = 0; this.path = null; this.vel.set(0, 0, 0); }; });
      await t.run(1500);
      const look = () => t.eval(() => { const m = window.__m, V = THREE.Vector3, at = n => { const v = new V(); (n ? m.a.bones[n] : m.hatch.o).getWorldPosition(v); return v; }; m.a.root.updateMatrixWorld(true);
        const hip = at('pelvis'), r = at('foot_r'), l = at('foot_l'), head = at('Head'), door = at(); return { hips: hip.y - m.pos.y, behind: l.z - r.z, door: door.z - m.pos.z, over: head.y - door.y, z: m.pos.z, door1: !!m.hatch }; });
      const set = await look();
      await t.eval(() => { const m = window.__m, V = THREE.Vector3; m.hatch.hurt(14, { kind: 'heavy', dir: new V(0, 0, -1), force: 8, at: m.c.clone().add(new V(0, 0, .45)) }); });
      await t.run(220);
      const hit = await look();
      await t.run(1300);
      const after = await look(), say = JSON.stringify({ set, hit, after });
      t.check(hit.door1 && set.hips - hit.hips > .1, 'his knees do not give: ' + say);
      t.check(hit.behind - set.behind > .12, 'no foot goes back to take it: ' + say);
      t.check(set.door - hit.door > .08, 'the door is not driven in to him: ' + say);
      t.check(Math.abs(after.hips - set.hips) < .05 && Math.abs(after.behind - set.behind) < .08, 'he does not set himself again: ' + say);
      t.check(Math.abs(set.z - after.z - .28) < .06, 'he does not slide as far as he did: ' + say);
    },

    'the drawn hills are sorted a little each frame, not all at once when somebody first stands on them': async t => {
      await from(t, 4, 1);
      const ask = () => t.eval(() => { const g = SR.W.ground(183, 767, 80).y, v = SR.W.skin(183, 767, g - .9, g + .9); return v === null ? null : Math.round((v - g) * 100); });
      const first = await ask();
      await t.run(4000);
      const later = await ask();
      t.check(first === null && later !== null, 'a hill nobody had been near was sorted in one go, or never: ' + JSON.stringify({ first, later }));
    },

    'a man on the raised paving round the harbour is drawn standing on it, and is where he was': async t => {
      await from(t, 4, 1);
      const r = await t.eval(() => { const G = SR.G, P = G.player, V = THREE.Vector3; P.god = true; P.place(428, 3.2, 734, -1.57);
        const f = G.foes.find(f => f.a && f.alive && f.wn !== undefined && !f.friend && f.pos.y < 4); window.__man = f; f.hush = false;
        f.tick = f.think = f.step = f.update = function () { this.pp.copy(this.pos); };
        f.speed = 0; f.yaw = 0; f.a.root.rotation.y = 0;
        const at = x => { f.pos.set(x, 3.2, 735); f.pp.copy(f.pos); f.vel.set(0, 0, 0); };
        window.__at = at; at(415.75); return 1; });
      const read = () => t.eval(() => { const f = window.__man, a = f.a; a.root.updateMatrixWorld(true); const v = new THREE.Vector3();
        return { pos: f.pos.y, root: a.root.position.y, feet: ['foot_l', 'foot_r'].map(n => a.bones[n].getWorldPosition(v).y - a.root.position.y) }; });
      await t.run(800); const on = await read();
      await t.eval(() => window.__at(420)); await t.run(800); const off = await read();
      const how = 'on ' + JSON.stringify(on) + ', off ' + JSON.stringify(off);
      t.check(Math.abs(on.pos - 3.2) < .001, 'he has been moved: ' + how);
      t.check(Math.abs(on.root - 3.33) < .02, 'he is sunk in the paving: ' + how);
      t.check(Math.abs(off.root - 3.2) < .02, 'he floats over the square: ' + how);
      for (let i = 0; i < 2; i++) t.check(Math.abs(on.feet[i] - off.feet[i]) < .05, 'his feet are not on it: ' + how);
    },

    'every body knocked down lies on the ground, face up and face down, on flat quay and on the raised paving: the thick ones are not sunk in it': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); P.place(428, 3.2, 724, 0); });
      await t.run(400);
      const bad = await t.eval(() => {
        const T = THREE, W = SR.W, v = new T.Vector3(), bad = [], random = Math.random;
        const top = (x, z, y) => { const g = W.ground(x, z, y + .6, 1.5).y; return g + W.rise(x, g, z); };
        try {
          for (const kind of Object.keys(SR.Chars.BODIES).filter(k => k !== 'kit')) for (const [place, x, z] of [['flat', 428, 738], ['paving', 415.6, 750.3]]) for (const way of [-1, 1]) {
            const a = SR.Chars.spawn(kind); SR.R.scene.add(a.root); a.root.position.set(x, W.ground(x, z, 3.8, 1.5).y, z); a.root.rotation.y = 0;
            for (let i = 0; i < 20; i++) a.update(1 / 60); a.root.updateMatrixWorld(true);
            let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
            SR.Rag.start(a, new T.Vector3(0, 1.2, 4 * way), a.bones.Head.getWorldPosition(new T.Vector3()));
            for (let i = 0; i < 300 && !(a.rag.still > .6 && a.rag.t > 1); i++) { SR.Rag.keep(); SR.Rag.update(1 / 60); }
            const rag = a.rag; for (const j in rag.p) rag.r[j].copy(rag.p[j]); rag.pose(a); a.root.updateMatrixWorld(true);
            let low = 9;
            a.meshes.forEach(me => { if (!me.visible || !me.isSkinnedMesh) return; const p = me.geometry.attributes.position; for (let j = 0; j < p.count; j += 2) { v.fromBufferAttribute(p, j); me.applyBoneTransform(j, v); v.applyMatrix4(me.matrixWorld); low = Math.min(low, v.y - top(v.x, v.z, v.y)); } });
            if (low < -.065) bad.push([kind, place, way, Math.round(low * 100)].join(' '));
            SR.Rag.release(a); a.dispose();
          }
        } finally { Math.random = random; }
        return bad;
      });
      t.check(!bad.length, 'sunk (cm below the ground): ' + bad.join(', '));
    },

    'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const G = SR.G, P = G.player; P.god = true; G.foes.forEach(f => { f.ghost = true; }); P.place(428, 3.2, 724, 0); });
      await t.run(600);
      await t.eval(() => { window.__men = SR.G.foes.filter(f => f.a && f.alive && f.kind === 'hand' && !f.friend && f.pos.y < 4); });
      for (const [way, clip, dur, x, z, far] of [[1, 'getUpF', 1.15, 428, 738], [-1, 'getUpB', 1.224, 428, 738], [1, 'getUpF', 1.15, 428, 738, true], [-1, 'getUpB', 1.224, 428, 738, true], [1, 'getUpF', 1.15, 188.7, 705.8], [-1, 'getUpB', 1.224, 308, 784]]) {
        const r = await t.eval(([way, x, z, far]) => {
          const T = THREE, R = SR.R, W = SR.W, P = SR.G.player, draw = R.draw, lod = R.q.lod; R.draw = d => SR.emit('drawn', d); if (far) R.q.lod = [.1, .2];
          const hill = x !== 428, y = hill ? W.floor(x, 80, z).y : 3.2, m = (!hill && window.__men.pop()) || SR.Foes.man('hand', x, null, z, {}); if (!m.a.root.parent) R.scene.add(m.a.root);
          if (hill) P.place(x, W.floor(x, 80, z - 10).y, z - 10, 0);
          const run = () => { SR.In.update(1 / 60); SR.Main.tick(1 / 60); };
          try {
            m.ghost = m.hush = m.o.hush = false; m.pos.set(x, y, z); m.pp.copy(m.pos); m.vel.set(0, 0, 0); m.speed = 0; m.path = null; m.yaw = m.want = 0; for (let i = 0; i < 20; i++) run();
            m.throwBy(new T.Vector3(0, 1.2, 0)); const y0 = m.a.root.rotation.y; SR.Rag.push(m.a, new T.Vector3(Math.sin(y0) * 4 * way, 0, Math.cos(y0) * 4 * way), m.a.bones.Head.getWorldPosition(new T.Vector3()));
            // a jump is a step far longer or shorter than the one before it: a leg that swings in under him goes fast too, but it gets there bit by bit. Watched as the fall hands over (now and then a leg still flicks round a few pictures later: on the list of faults)
            const a = m.a, names = ['pelvis', 'Head', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'hand_l', 'hand_r'], seen = [];
            const watch = () => { a.root.updateMatrixWorld(true); seen.push(names.map(n => a.bones[n].getWorldPosition(new T.Vector3()))); if (seen.length > 3) seen.shift(); };
            const jump = () => Math.max(...seen[2].map((p, k) => p.clone().sub(seen[1][k]).sub(seen[1][k].clone().sub(seen[0][k])).length()));
            for (let i = 0; i < 900 && (m.rag || !(m.upT > 0)); i++) { run(); watch(); }
            const mv = a.moveOf('getUp'); if (!mv) return { never: true };
            const out = { lod: a.lodLevel, clip: mv.c.name, dur: mv.dur, wide: 0, slide: 0, sunk: 0, jump: hill ? 0 : jump(), hands: [9, 9], kneel: false, end: null };
            const yaw = a.root.rotation.y, held = {}; let last = null;
            for (let i = 0; i < 90 && mv.t < mv.dur * .95; i++) {
              a.root.updateMatrixWorld(true); const q = {}; names.forEach(n => { const p = a.bones[n].getWorldPosition(new T.Vector3()), h = hill ? W.skin(p.x, p.z, a.root.position.y - 1.5, a.root.position.y + 1.5) : null; p.y -= h === null ? a.root.position.y : h; q[n] = p; });
              const side = (x, y) => Math.abs((q[x].x - q[y].x) * Math.cos(yaw) - (q[x].z - q[y].z) * Math.sin(yaw));
              out.hands = [Math.min(out.hands[0], q.hand_l.y), Math.min(out.hands[1], q.hand_r.y)];
              if (i > 22) {   // (by now the fall has handed over)
                out.wide = Math.max(out.wide, side('calf_l', 'calf_r'));
                for (const [n, low] of [['calf_l', .05], ['calf_r', .05], ['foot_l', .06], ['foot_r', .06], ['hand_l', .03], ['hand_r', .03]]) out.sunk = Math.max(out.sunk, low - q[n].y);
                for (const [n, h] of [['foot_l', .14], ['foot_r', .14], ['hand_l', .1], ['hand_r', .1]]) { const down = q[n].y < h && Math.abs(q[n].y - last[n].y) < .006; if (!down) held[n] = null; else { held[n] = held[n] || q[n].clone(); out.slide = Math.max(out.slide, Math.hypot(q[n].x - held[n].x, q[n].z - held[n].z)); } }
                for (const [k, f] of [['calf_l', 'foot_r'], ['calf_r', 'foot_l']]) if (q[k].y < .2 && q[f].y < .15 && q[f === 'foot_r' ? 'calf_r' : 'calf_l'].y > .25) out.kneel = true;
              }
              if (i > 22 && a.held && a.held.userData.oneHandMelee && q.hand_r.y < .4) a.held.traverse(o => {   // (the stick in the hand that is on the ground)
                if (!o.isMesh) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
                for (let c = 0; c < 8; c++) { const p = new T.Vector3(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld), h = hill ? W.skin(p.x, p.z, a.root.position.y - 1.5, a.root.position.y + 1.5) : null; out.stick = Math.max(out.stick || 0, (h === null ? a.root.position.y : h) - p.y); }
              });
              out.end = { apart: side('foot_l', 'foot_r'), hips: q.pelvis.y }; last = q; run(); watch(); if (i < 3 && !hill) out.jump = Math.max(out.jump, jump());
            }
            return out;
          } finally { R.draw = draw; R.q.lod = lod; }
        }, [way, x, z, !!far]);
        const how = `${way > 0 ? 'face down' : 'on his back'}${far ? ', far off' : x !== 428 ? ', on a hill' : ''}: ${JSON.stringify(r)}`;
        t.check(far ? r.lod === 2 : r.lod < 2, 'he is not as near or far as meant, ' + how);
        t.check(!r.never && r.clip === clip && Math.abs(r.dur - dur) < .005, 'another move, or another length, ' + how);
        t.check(r.hands[0] < (x === 428 ? .1 : .15) && r.hands[1] < .15 && (r.kneel || x !== 428), 'no hand to the ground or no knee under him, ' + how);
        t.check(r.wide < (x === 428 ? .46 : .55), `his knees are ${(r.wide * 100).toFixed(0)} cm apart, ` + how);
        t.check(r.slide < .02, 'a planted hand or foot slides, ' + how);
        t.check(r.sunk < (x === 428 ? .02 : .09), 'he goes into the ground, ' + how);
        t.check(r.jump < .3, 'he jumps as the fall hands over, ' + how);
        t.check(!(r.stick > .12), 'the stick in his hand goes into the ground while he leans on that hand, ' + how);
        t.check(r.end.apart > .12 && r.end.apart < .55 && r.end.hips > .74, 'he does not end on his feet, ' + how);
      }
    },
    'on that paving you and a man who has fallen are drawn on top of it too, and nothing else moves': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const G = SR.G, P = G.player; P.god = true; G.foes.forEach(f => { f.ghost = true; }); P.place(428, 3.2, 734, -1.57); });
      await t.run(600);
      const stand = async x => {
        await t.eval(x => { const P = SR.G.player; P.place(x, 3.2, 741, 0); SR.Cam.snap(0, -.1); }, x); await t.run(900);
        return t.eval(() => { const P = SR.G.player, A = P.actor, v = new THREE.Vector3(); A.root.updateMatrixWorld(true);
          return { pos: P.pos.y, cam: P.cpos.y, root: A.root.position.y, feet: ['foot_l', 'foot_r'].map(n => A.bones[n].getWorldPosition(v).y) }; });
      };
      const off = await stand(420), on = await stand(415.7), how = 'on ' + JSON.stringify(on) + ', off ' + JSON.stringify(off);
      t.check(Math.abs(on.pos - off.pos) < .001 && Math.abs(on.cam - off.cam) < .005, 'you or the camera have moved: ' + how);
      t.check(Math.abs(on.root - off.root - .13) < .01, 'you are sunk in the paving: ' + how);
      for (let i = 0; i < 2; i++) t.check(Math.abs(on.feet[i] - off.feet[i] - .13) < .03, 'your feet are not on it: ' + how);
      // over the kerb a centimetre or two at a time, and down on to it from a metre up: never a jump, and never through
      const r = await t.eval(() => { const P = SR.G.player, W = SR.W; let jump = 0, through = 0, last = null;
        for (let x = 416.8; x > 415.6; x -= .02) { P.pos.x = P.pp.x = x; P.draw(1, 0); const y = P.actor.root.position.y; if (last !== null) jump = Math.max(jump, Math.abs(y - last)); last = y; }
        last = null; for (let y = 4.4; y >= 3.2; y -= .02) { const d = y + W.rise(415.7, y, 741); through = Math.max(through, 3.33 - d); if (last !== null) jump = Math.max(jump, Math.abs(d - last)); last = d; }
        return { jump: jump, through: through }; });
      t.check(r.jump < .03 && r.through < .001, 'it pops or he goes through it: ' + JSON.stringify(r));
      // the shot leaves from where it did, not from where the fist is now drawn
      const shot = async x => {   // the middle one of a second's shots (the two fists take turns, and each moves as it fires)
        await stand(x); await t.eval(() => { const C = SR.Combat; window.__sh = []; if (!C.__s) { C.__s = C.shoot; C.shoot = function (o) { window.__sh.push(o.p.y); return C.__s.apply(this, arguments); }; } });
        await t.page.mouse.down(); await t.run(1500); await t.page.mouse.up(); return t.eval(() => window.__sh.sort((a, b) => a - b)[window.__sh.length >> 1] ?? null);
      };
      const s0 = await shot(420), s1 = await shot(415.7);
      t.check(s0 !== null && s1 !== null && Math.abs(s0 - s1) < .07, 'the shot starts somewhere else: ' + s0 + ' and ' + s1);
      // a man knocked flat on it: the lowest his hips, chest and head ever get, against the top of the paving
      await t.eval(() => { const G = SR.G, m = G.foes.find(f => f.a && f.alive && f.wn !== undefined && !f.friend && f.pos.y < 4); window.__man = m; G.player.place(428, 3.2, 734, -1.57);
        m.ghost = m.hush = m.o.hush = false; m.pos.set(415.7, 3.2, 735.5); m.pp.copy(m.pos); m.vel.set(0, 0, 0); m.speed = 0; m.path = null; });
      await t.run(300);
      await t.eval(() => { const m = window.__man; m.hurt(9999, { kind: 'punch', dir: new THREE.Vector3(0, 0, 1), from: new THREE.Vector3(415.7, 4, 734) }); });
      let low = 9;
      for (let i = 0; i < 12; i++) { await t.run(500); low = Math.min(low, await t.eval(() => { const a = window.__man.a, v = new THREE.Vector3(); a.root.updateMatrixWorld(true);
        return Math.min(...[['pelvis', .12], ['spine_03', .13], ['Head', .1]].map(([n, r]) => { a.bones[n].getWorldPosition(v); return v.x > 415 && v.x < 416.3 ? v.y - r - 3.33 : 9; })); })); }
      t.check(low > -.09 && low < .06, 'the fallen man is not lying on it: ' + low);
    },

    'taking off, the suit pushes itself long off the ground before it gathers its knees, and leaves on the same frame': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const P = SR.G.player; P.god = true; SR.G.foes.forEach(f => { f.ghost = true; }); });
      await t.run(600);
      const read = () => t.eval(() => { const P = SR.G.player, A = P.actor, V = THREE.Vector3; A.root.updateMatrixWorld(true);
        const p = n => A.bones[n].getWorldPosition(new V()), bent = s => Math.round(180 - p('thigh_' + s).sub(p('calf_' + s)).angleTo(p('foot_' + s).sub(p('calf_' + s))) * 57.3);
        return { mode: P.mode, l: bent('l'), r: bent('r') }; });
      await t.eval(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })));
      await t.run(167); const off = await read();
      await t.run(166); const push = await read();
      await t.eval(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })));
      t.check(off.mode === 'air', 'he has not left the ground a sixth of a second after the press: ' + JSON.stringify(off));
      t.check(push.l < 35 && push.r < 38, 'he goes up folded, not pushing off: knees bent ' + JSON.stringify(push));
    },

    'the men on a storm mast keep to boards that are drawn under them for as long as the watch lasts': async t => {
      await keep(t, { v: 1, ch: 5, done: {}, cpc: 5, cp: 1 }); await t.load(true);
      await t.eval(() => { const man = SR.Foes.man; window.__men = []; SR.Foes.man = function () { const m = man.apply(this, arguments); __men.push(m); return m; }; });
      await t.press('.list .go'); await opens(t, 'Continue');
      await t.eval(() => { let sd = 11; Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        const P = SR.G.player, meshes = [], rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); P.hurt = () => {}; SR.G.level.root.updateMatrixWorld(true); SR.G.level.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.material.transparent) meshes.push(o); });
        const men = __men.slice(), w = window.__w = { n: 0, men: men.length, sunk: 0, who: '', off: 0, far: 0 }, from = men.map(m => m.pos.clone()); let f = 0;
        SR.on('drawn', () => { f++; const s = f / 60, c = from[Math.floor(s / 10) % 3 * 2], a = s * .9; P.place(c.x + Math.sin(a) * 24, c.y + 7, c.z + Math.cos(a) * 24, a + Math.PI); if (f % 30) return;
          men.forEach((m, i) => { if (!m.alive || m.rag || m.fall) return; w.n++; w.far = Math.max(w.far, m.pos.distanceTo(from[i])); if (m.pos.y < 8.6) w.off++;
            rc.set(new THREE.Vector3(m.pos.x, m.pos.y + 1.2, m.pos.z), down); const hit = rc.intersectObjects(meshes, false).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
            const d = hit ? hit.point.y - m.pos.y : 0; if (d > w.sunk) { w.sunk = d; w.who = m.pos.x.toFixed(1) + ', ' + m.pos.z.toFixed(1); } }); }); });
      await t.run(30000);
      const w = await t.eval(() => __w);
      t.same(w.men, 6, 'the men on the masts');
      t.check(w.n > 300, 'the watch was not measured: ' + w.n);
      t.check(w.sunk <= .05, 'a man of the watch stands ' + (w.sunk * 100).toFixed(0) + ' cm in the drawn ground at ' + w.who);
      t.same(w.off, 0, 'times a man of the watch was off his deck');
      t.check(w.far > .5, 'no man of the watch ever shifts to shoot');
    },

    // How far each plate of its arms turns from one picture to the next, and where the hips are while a foot is in the air
    'the Breakwater moves with its whole weight: its hips over the foot it stands on, no elbow that flips over, and it fights on with one arm': async t => {
      await from(t, 5, 2); await skip(t, free, 20000, 'the scene cannot be skipped');
      await t.eval(() => { const b = SR.G.level.peek().b, P = SR.G.player, q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), m = new THREE.Matrix4(), last = {}; let sd = 7, a = 0;
        Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        P.hurt = () => {}; const w = window.__w = { b, turn: 0, who: '', over: 0, up: 0, modes: {} };
        SR.on('drawn', () => { a += .0035; w.modes[b.mode] = 1; if (b.mode !== 'held') P.place(b.pos.x + Math.sin(a) * 70, 28 + 12 * Math.sin(a * 5), b.pos.z + Math.cos(a) * 70, a + Math.PI);
          b.group.updateMatrixWorld(true); for (const k of ['arm_l', 'arm_r', 'fore_l', 'fore_r']) { const pl = b.by[k]; if (!pl.on) continue; m.copy(b.group.matrixWorld).multiply(pl.m).decompose(v, q, s);
            if (last[k]) { const d = 2 * Math.acos(Math.min(1, Math.abs(last[k].dot(q)))) * 57.3; if (d > w.turn) { w.turn = d; w.who = k + ' in ' + b.mode; } } last[k] = q.clone(); }
          const f = b.mover; if (f && b.mode === 'stalk' && f.u > .25 && f.u < .5) { w.up++; w.over -= f.side * b.sp.sx.x; } }); });
      await t.run(9000);
      for (const go of ['swipe', 'slam', 'toss', 'slag', 'strike']) { await t.eval(m => { __w.b.end(); __w.b.go(m); }, go); await t.run(4200); }
      const w = await t.eval(() => ({ turn: __w.turn, who: __w.who, up: __w.up, over: __w.over / __w.up }));
      t.check(w.turn < 60, 'a plate of its arms turns ' + w.turn.toFixed(0) + ' degrees from one picture to the next (' + w.who + ')');
      t.check(w.up > 30 && w.over > .8, 'its hips are not over the foot it stands on: ' + w.over.toFixed(2) + ' m to that side in ' + w.up + ' pictures of a step');
      await t.eval(() => { const b = __w.b, a = b.arms.l; b.end(); a.weak.open = true; b.wound(a.weak, 1e5, { at: a.weak.c.clone(), dir: new THREE.Vector3(0, 0, 1), kind: 'bolt' }); __w.modes = {}; });
      t.same(await t.eval(() => __w.b.live()), 1, 'arms left');
      await t.needs(() => Object.keys(__w.modes).some(m => !/stalk|stagger|roar/.test(m)), 16000, 'it does not fight on when an arm comes off');
    },

    'a move of the Breakwater that is cut short leaves nothing behind: no foot in the air, no blow that counts as landed': async t => {
      await from(t, 5, 2); await skip(t, free, 20000, 'the scene cannot be skipped');
      await t.eval(() => { window.__b = SR.G.level.peek().b; SR.G.player.hurt = () => {}; __b.end(); __b.go('stomp'); });
      await t.needs(() => __b.legs.some(l => l.up > .3), 6000, 'it lifts no foot to stomp');
      t.same(await t.eval(() => { __b.stun(1, .1); return __b.legs.map(l => l.up).join(); }), '0,0', 'feet still in the air after a stagger');
      await t.run(1500); await t.eval(() => { __b.end(); __b.go('slam'); });
      await t.needs(() => __b.hit1, 8000, 'its slam never lands');
      t.same(await t.eval(() => { __b.stun(1, .1); return !!(__b.hit1 || __b.wh || __b.fast); }), false, 'the slam still counts as landed after a stagger, so the next one does nothing');
    },
    'the camera draws in for the big shot and still has the whole suit in the picture, boots and all': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const G = SR.G, P = G.player; G.level.step = () => {}; P.god = true; G.foes.forEach(f => { f.ghost = true; }); P.place(428, 3.2, 734, -1.57); SR.Cam.snap(-1.57, -.05); });
      await t.run(1500);
      const see = () => t.eval(() => { const A = SR.G.player.actor, c = SR.R.camera, v = new THREE.Vector3(); c.updateMatrixWorld(true); A.root.updateMatrixWorld(true);
        const y = ['Head', 'ball_l', 'ball_r'].map(n => { A.bones[n].getWorldPosition(v); if (n === 'Head') v.y += .22; return v.project(c).y; });
        return { tall: (y[0] - Math.min(y[1], y[2])) / 2, low: Math.min(y[1], y[2]), fov: c.fov, charge: SR.G.player.S.coil }; });
      await t.page.mouse.down({ button: 'right' }); await t.run(900);
      const r = await see(); await t.page.mouse.up({ button: 'right' });
      t.check(r.charge > .5 && r.fov < 58, 'the camera has not drawn in: ' + JSON.stringify(r));
      t.check(r.low > -.97, 'the boots are off the bottom of the picture: ' + JSON.stringify(r));
      t.check(r.tall < .55, 'the suit fills the picture: ' + JSON.stringify(r));
    },
    'the hop that ends three punches comes down into the knees, not onto straight legs': async t => {
      await from(t, 4, 1);
      await t.eval(() => { const G = SR.G, P = G.player; G.level.step = () => {}; P.god = true; G.foes.forEach(f => { f.ghost = true; }); G.foes.length = 0; P.place(428, 3.2, 734, -1.57); });
      await t.run(1500);
      const r = await t.eval(() => { const P = SR.G.player, A = P.actor, v = new THREE.Vector3(), hips = () => (A.root.updateMatrixWorld(true), A.bones.pelvis.getWorldPosition(v).y - P.pos.y);
        const stand = hips(); let top = 0, low = 9, down = false;
        for (let i = 0; i < 180; i++) { if (i === 0 || i === 27 || i === 54) P.melee(); SR.In.update(1 / 60); SR.Main.tick(1 / 60); top = Math.max(top, P.S.hop || 0); if (top > .5 && P.S.hop < .2) down = true; if (down) low = Math.min(low, hips()); }
        return { top, give: stand - low, end: stand - hips() }; });
      t.check(r.top > .5, 'the third punch does not hop: ' + JSON.stringify(r));
      t.check(r.give > .07 && r.give < .3, 'the knees do not take the landing: ' + JSON.stringify(r));
      t.check(Math.abs(r.end) < .03, 'he does not stand up again: ' + JSON.stringify(r));
    },
    'a man who shoots is kicked by it, and holds the gun up long enough to be seen': async t => {
      await from(t, 4, 1);
      const r = await t.eval(() => { const G = SR.G, P = G.player, V = THREE.Vector3; G.level.step = () => {}; P.god = true; G.foes.forEach(f => { f.ghost = true; }); G.foes.length = 0; P.place(428, 3.2, 734, -1.57); SR.M.pick = a => a[0];
        const at = P.pos.clone(), m = SR.Foes.man('lampman', at.x - 12, null, at.z, { yaw: 1.57 }); m.fireT = .4;
        const step = () => { P.pos.copy(at); P.vel.set(0, 0, 0); SR.In.update(1 / 60); SR.Main.tick(1 / 60); };
        const gun = () => { m.a.root.updateMatrixWorld(true); const d = new V(0, 0, 1).applyQuaternion(m.gun.getWorldQuaternion(new THREE.Quaternion())); return { dir: d, pitch: Math.asin(d.y) * 57.3, y: m.gun.getWorldPosition(new V()).y - m.a.root.position.y }; };
        let before = null; for (let i = 0; i < 900; i++) { const pre = gun(); step(); if (m.a._kickT < .02) { before = pre; break; } }
        if (!before) return { shot: false };
        let rise = 0, up = 0; for (let i = 0; i < 40; i++) { if (i) step(); const g = gun(); if (i < 8) rise = Math.max(rise, g.pitch - before.pitch); if (up === i && g.y > 1.2 && Math.abs(g.dir.y) < .25) up = i + 1; }
        return { shot: true, rise, up: up / 60 }; });
      t.check(r.shot, 'the man never fired: ' + JSON.stringify(r));
      t.check(r.rise > 8, 'the shot hardly moves the gun: ' + JSON.stringify(r));
      t.check(r.up > .35, 'the gun drops as soon as he has fired: ' + JSON.stringify(r));
    },
    'a thrown bolt is thrown with the whole of him: wound back onto the rear foot, through onto the front one': async t => {
      await from(t, 1, 1); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 12000, 'the scene cannot be skipped'); t.same(await t.eval(() => SR.G.player.kind), 'foot', 'Kit is not on foot');
      const r = await t.eval(() => { const G = SR.G, P = G.player, V = THREE.Vector3; SR.stopScripts(); G.cine = null; SR.Cam.cine = null; SR.scene = null; SR.fade(0, .01); G.level.step = () => {}; P.god = true; P.frozen = false; P.auto = P.push = null; P.canThrow = true;
        const b = P.actor.bones, at = n => P.actor.root.worldToLocal(b[n].getWorldPosition(new V()));
        const read = () => { P.actor.root.updateMatrixWorld(true); const s = at('upperarm_l').sub(at('upperarm_r')); return { turn: Math.atan2(-s.z, s.x), back: at('foot_r').z - at('foot_l').z, front: b.foot_r.getWorldPosition(new V()) }; };
        let worst = 0, from0 = null; const run = (sec, keys) => { SR.In.fake = keys; for (let i = 0; i < sec * 60; i++) { SR.In.update(1 / 60); SR.Main.tick(1 / 60); if (from0) worst = Math.max(worst, read().front.distanceTo(from0)); } return read(); };
        SR.Cam.snap(P.actor.root.rotation.y, 0); const rest = run(1.5, {}); from0 = rest.front; const wound = run(.7, { fire: 1 }), thrown = run(.22, {}), after = run(1.6, {}); SR.In.fake = null;
        return { rest: [rest.turn, rest.back], wound: [wound.turn, wound.back], thrown: [thrown.turn, thrown.back], after: [after.turn, after.back], slid: worst }; });
      t.check(r.wound[0] - r.rest[0] > .25, 'the chest is not turned back for the throw: ' + JSON.stringify(r));
      t.check(r.wound[1] - r.rest[1] > .2, 'the throwing side never steps back to take the weight: ' + JSON.stringify(r));
      t.check(r.wound[0] - r.thrown[0] > .5, 'the chest does not come through with the arm: ' + JSON.stringify(r));
      t.check(Math.abs(r.after[0] - r.rest[0]) < .12 && Math.abs(r.after[1] - r.rest[1]) < .08, 'he stays wound up afterwards: ' + JSON.stringify(r));
      t.check(r.slid < .015, 'the foot he stands on slides: ' + JSON.stringify(r));
    },
    'the bolt is seen to leave the glove, at a hover and flat out, and its line stays with the hand': async t => {
      await from(t, 5, 0);
      const r = await t.eval(() => { const G = SR.G, P = G.player, V = THREE.Vector3; SR.stopScripts(); G.cine = null; SR.Cam.cine = null; SR.scene = null; SR.fade(0, .01); G.level.step = () => {}; P.god = true; P.frozen = false; P.auto = P.push = null; for (const k in P.can) P.can[k] = true; G.foes.length = 0; G.actors = [];
        const tip = s => { const b = P.actor.bones, h = b['hand_' + s].getWorldPosition(new V()); return h.add(h.clone().sub(b['lowerarm_' + s].getWorldPosition(new V())).normalize().multiplyScalar(.24)); };
        const fresh = [], spark = SR.FX.p; SR.FX.p = o => { if (o.tile === SR.FX.TILE.FLASH && o.b === 9.5) fresh.push(new V(o.x, o.y, o.z)); spark(o); };
        const flash = [], line = [], seen = new Map(); const off = SR.on('drawn', () => { P.actor.root.updateMatrixWorld(true); const at = ['l', 'r'].map(tip);
          for (const p of fresh.splice(0)) flash.push(Math.min(...at.map(h => h.distanceTo(p))));
          for (const q of SR.Combat.shots) if (q.mine !== false) { if (!seen.has(q)) seen.set(q, 0); const n = seen.get(q); seen.set(q, n + 1); if (n < 6) { const o = q.muz ? q.muz.ref.clone().add(q.muz.off) : q.o; const d = Math.min(...at.map(h => h.distanceTo(o))); line.push(d); } } });
        const out = {};
        for (const [name, keys] of [['hover', { fire: 1 }], ['fly', { fire: 1, up: 1, sprint: 1 }]]) {
          P.vel.set(0, 0, 0); P.place(600, 30, 380, 0); P.mode = 'air'; SR.Cam.snap(0, 0); SR.In.fake = {}; const step = () => { SR.In.update(1 / 60); SR.Main.tick(1 / 60); };
          for (let i = 0; i < 30; i++) step(); SR.In.fake = keys; for (let i = 0; i < 90; i++) step(); flash.length = line.length = 0; for (let i = 0; i < 90; i++) step();
          out[name] = { shots: flash.length, flash: Math.max(...flash), line: Math.max(...line), speed: P.vel.length() }; }
        SR.In.fake = null; SR.FX.p = spark; off(); return out; });
      t.check(r.fly.speed > 30 && r.hover.shots > 5 && r.fly.shots > 5, 'he never got to firing flat out: ' + JSON.stringify(r));
      for (const n of ['hover', 'fly']) { t.check(r[n].flash < .25, n + ': the flash is in the air beside the hand: ' + JSON.stringify(r)); t.check(r[n].line < .6, n + ': the line of the bolt starts away from the hand: ' + JSON.stringify(r)); }
    },
  'the gantry opens without its arms sweeping across the camera: the suit can be seen all the way': async t => {
    await from(t, 3, 1);
    await t.eval(() => { SR.G.player.place(-300, 4.6, 73.7, 0); }); await t.run(300);
    await t.page.keyboard.down('KeyE'); await t.run(120); await t.page.keyboard.up('KeyE');
    let worst = 0, seen = 0;
    for (let i = 0; i < 700 && seen < 26; i++) {
      await t.run(200);
      const f = await t.eval(() => {
        if (SR.G.player.kind !== 'bird' || !SR.G.cine) return null;
        const L = SR.G.level, cam = SR.R.camera, R = new THREE.Raycaster(); L.root.updateMatrixWorld(true); cam.updateMatrixWorld(true);
        let near = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { R.setFromCamera({ x: (i + .5) / 6 - 1, y: (j + .5) / 3.5 - 1 }, cam); const h = R.intersectObjects([L.dyn.gantryL, L.dyn.gantryR], true)[0]; if (h && h.distance < 1.6) near++; }
        return near / 84;
      });
      if (f !== null) { seen++; worst = Math.max(worst, f); }
    }
    t.check(seen >= 20, `the gantry did not open with the suit on (${seen} looks at it)`);
    t.check(worst < .2, `the arms of the gantry cross right in front of the camera: ${Math.round(worst * 100)}% of the view`);
  },
  'on the press Kit holds the table clear of the head: his hands are never under it, and never sunk in the top': async t => {
    await from(t, 3, 1); await t.run(1000);
    await t.eval(() => { const G = SR.G, L = G.level, a = L.X.jobs.press, s = L.spots.press; G.player.place(s[0], s[1], s[2], s[3]); L.dyn.press.visible = false; SR.Build.play('press', { at: new THREE.Vector3(a.at[0], a.at[1], a.at[2]), yaw: a.yaw }); });
    await t.run(2500);
    const look = () => t.eval(() => { const g = SR.Build.cur, a = SR.G.player.actor, v = new THREE.Vector3(); if (!g) return null; a.root.updateMatrixWorld(true); g.grp.updateMatrixWorld(true); let out = 9, low = 9, n = 0; a.root.traverse(o => { if (!o.isBone || !/^(hand|index|middle|ring|pinky|thumb)/i.test(o.name)) return; o.getWorldPosition(v); g.grp.worldToLocal(v); n++; out = Math.min(out, Math.hypot(v.x, v.z)); low = Math.min(low, v.y); }); return { out, low, n, k: g.k }; });
    const seen = []; const watch = async n => { for (let i = 0; i < n; i++) { await t.run(34); const m = await look(); if (m) seen.push(m); } };
    for (let i = 0; i < 3; i++) { await t.page.mouse.down(); await watch(14); for (let j = 0; j < 40 && (seen.at(-1) || {}).k <= .73; j++) await watch(1); await t.page.mouse.up(); await watch(20); }
    t.check(seen.length > 80 && seen[0].n > 20, 'the press was not watched with his hands on it: ' + seen.length + ' frames');
    const out = Math.min(...seen.map(m => m.out)), low = Math.min(...seen.map(m => m.low));
    t.check(out > .38, 'a hand is under the head of the press (it is .34 across): ' + out.toFixed(2) + ' m from its middle');
    t.check(low > -.065, 'a hand is sunk in the table (its top is at -0.04): ' + low.toFixed(3));
  },
  },

  breaks: [
    { name: 'the body is culled with the sea bed', file: 'js/rag.js', find: 'cullAt(a, p.pelvis);', put: '', test: 'the crew thrown off a sinking gunboat are drawn, in the air and in the sea, though the sea bed is far below them' },
    { name: 'the time before a restart is lost', file: 'js/menu.js', find: 'show(null); bank(); if (!cp', put: 'show(null); if (!cp', test: 'a best time holds the whole chapter: a restart from pause, a way out to the title and a later save point do not make it shorter' },
    { name: 'the clock of the title counts for the chapter', file: 'js/menu.js', find: 'G.time; N.on = false; }', put: 'G.time; }', test: 'a best time holds the whole chapter: a restart from pause, a way out to the title and a later save point do not make it shorter' },
    { name: 'a later save point counts as played from the start', file: 'js/menu.js', find: 'N.id !== id || N.cp !== cp)', put: 'N.id !== id)', test: 'a best time holds the whole chapter: a restart from pause, a way out to the title and a later save point do not make it shorter' },
    { name: 'nothing drawn holds you, only the height map', file: 'js/mat.js', find: 'W.setFloors(lv.floors, lv.land);', put: '', test: 'the suit comes down on the ground you see, cobbles and hillside alike, not into it' },
    { name: 'the hill is drawn over you', file: 'js/mat.js', find: 'W.setFloors(lv.floors, lv.land);', put: 'W.setFloors(lv.floors);', test: 'the suit comes down on the ground you see, cobbles and hillside alike, not into it' },
    { name: 'he hangs in one frozen pose', file: 'js/bird.js', find: 'breeze(dt); hang(dt);', put: 'breeze(dt);', test: 'hanging in the storm, the suit braces and catches itself and is never still, and stays where it is' },
    { name: 'he reaches for the lens from too far off', file: 'js/build.js', find: 'var LENS_IN = .19, LENS_LEAN = .50,', put: 'var LENS_IN = .17, LENS_LEAN = 0,', test: 'at the lens his arms are bent, and he stands up again afterwards' },
    { name: 'the elbow of the giant is no hinge', file: 'js/breakwater.js', find: "this.reach('arm_' + i, 'fore_' + i, a.hw, a2, true);", put: "this.reach('arm_' + i, 'fore_' + i, a.hw, a2);", test: 'the Breakwater moves with its whole weight: its hips over the foot it stands on, no elbow that flips over, and it fights on with one arm' },
    { name: 'the hips of the giant stay in the middle', file: 'js/breakwater.js', find: 'H.x + st * 2.4 * on', put: 'H.x', test: 'the Breakwater moves with its whole weight: its hips over the foot it stands on, no elbow that flips over, and it fights on with one arm' },
    { name: 'the giant keeps its foot in the air when it is staggered', file: 'js/breakwater.js', find: 'this.legs[0].up = this.legs[1].up = 0;', put: '', test: 'a move of the Breakwater that is cut short leaves nothing behind: no foot in the air, no blow that counts as landed' },
    { name: 'a blow of the giant still counts as landed after a stagger', file: 'js/breakwater.js', find: 'this.hit1 = this.wh = 0; this.fast', put: 'this.fast', test: 'a move of the Breakwater that is cut short leaves nothing behind: no foot in the air, no blow that counts as landed' },
    { name: 'the giant stops fighting when an arm comes off', file: 'js/breakwater.js', find: 'this.stun(3.6, .1);', put: 'this.stun(999, .1);', test: 'the Breakwater moves with its whole weight: its hips over the foot it stands on, no elbow that flips over, and it fights on with one arm' },
    { name: 'the gate never gives', file: 'js/levels/mine.js', find: 'if (s.t <= 0) broken();', put: '', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'N.tried = 1; N.play(N.id, N.cp || 0, N.fresh);', put: 'N.tried = 1; N.play(N.id, 0, N.fresh);', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'half a chapter counts as a time', file: 'js/menu.js', find: 'if (N.whole) d.t =', put: 'd.t =', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'a guard who catches you does nothing', file: 'js/guard.js', find: "SR.emit('caught', m); m.stop();", put: 'm.stop();', test: 'caught by a guard: back to the bench, and nothing built is lost' },
    { name: 'the wall pose stays when the flight stops short', file: 'js/bird.js', find: "S.wl.t < 0 && P.mode !== 'fly')) S.wl = null;", put: 'false)) S.wl = null;', test: 'boots catch a wall, let go of it again, and shoot off it where you look' },
    { name: 'the suit goes up like a lift', file: 'js/bird.js', find: 'CL.t = 0; CL.rest = .5;', put: 'CL.rest = .5;', test: 'straight up in the suit: it draws in, pushes, and stands on its jets; tapping does not make it twitch' },
    { name: 'sinking, both hands are up over his head', file: 'js/poses.js', find: 'armL: arm([.62, -.44, .65], [.46, .10, .88], [.42, .02, .91], [.05, -.99, .08], 7), armR: arm([-.80, -.40, -.45], [-.80, .12, -.59], [-.76, .14, -.63], [-.04, -.99, .10], 8)', put: 'arm: arm([.92, -.10, -.38], [.90, .32, -.28], [.88, .46, -.12], [.04, -.99, .10], 10)', test: 'climbing, hanging and sinking straight down in the suit are three poses: arms driven down and back, at rest, held out wide' },
    { name: 'climbing, one knee stays bent', file: 'js/poses.js', find: '[-.02, -.999, -.04]', put: '[-.015, -.955, -.29]', test: 'climbing, hanging and sinking straight down in the suit are three poses: arms driven down and back, at rest, held out wide' },
    { name: 'sinking, he sits with his arms in front', file: 'js/poses.js', find: 'armL: arm([.62, -.44, .65], [.46, .10, .88], [.42, .02, .91], [.05, -.99, .08], 7), armR: arm([-.80, -.40, -.45], [-.80, .12, -.59], [-.76, .14, -.63], [-.04, -.99, .10], 8)', put: 'arm: arm([.86, -.44, .24], [.80, -.20, .57], [.70, -.10, .70], [.05, -.97, .10], 10)', test: 'climbing, hanging and sinking straight down in the suit are three poses: arms driven down and back, at rest, held out wide' },
    { name: 'climbing, the arms stay at his sides as in a hover', file: 'js/poses.js', find: 'arm: arm([.36, -.82, -.46], [.28, -.84, -.47], [.24, -.86, -.45], [.05, -.45, -.89], -4)', put: 'arm: arm([.45, -.89, .05], [.35, -.87, .35], [.25, -.90, .36], [.05, -.45, -.89], -4)', test: 'climbing, hanging and sinking straight down in the suit are three poses: arms driven down and back, at rest, held out wide' },
    { name: 'the side dash rolls at one even speed', file: 'js/bird.js', find: 'S.dashS * rolled(1 - S.dashT / TF.dashT)', put: 'S.dashS * (1 - S.dashT / TF.dashT)', test: 'the roll of a side dash is wound up and comes to rest: the hips never start or stop turning from one frame to the next' },
    { name: 'an arm starts at full speed out of a flight', file: 'js/bird.js', find: 'easeArms(T1, who._snap);', put: '', test: 'coming out of fast flight the arms open wide to the wind: none starts at full speed, none hangs from a half upright body' },
    { name: 'the flight whips his arms back', file: 'js/bird.js', find: 'easeArms(T1, who._snap);', put: '', test: 'out of a sink or a hover dip into fast flight his arms sweep back: neither turns more than 13 degrees in a drawn frame, the forearms no more than that either' },
    { name: 'out of a flight the arms hang', file: 'js/bird.js', find: 'if (openK > .01) AN.mix(T1, PO.flare, openK);', put: '', test: 'coming out of fast flight the arms open wide to the wind: none starts at full speed, none hangs from a half upright body' },
    { name: 'the arms opening wide take his hands off the brake', file: 'js/bird.js', find: 'openK * (1 - brA)', put: 'openK', test: 'braking out of a fast flight he stops himself: boots driven out ahead, sat up over them, both hands pushed forward and below his head' },
    { name: 'the arms come up late out of a flight', file: 'js/bird.js', find: '1.7 * OUT_V', put: 'OUT_V', test: 'coming out of fast flight the arms open wide to the wind: none starts at full speed, none hangs from a half upright body' },
    { name: 'his legs are thrown into a slide in one picture', file: 'js/bird.js', find: 'S.skidT > .3 ? 6 : 11', put: '22', test: 'down into a landing slide and up out of it his legs do not jump: no thigh and no calf turns more than 29 degrees in a drawn frame' },
    { name: 'the gunner stands too far off to reach', file: 'js/machine.js', find: 'a0.set(0, DECK, 1.8)', put: 'a0.set(0, DECK, 1.6)', test: 'a man stands at the gun of a gunboat: round with it, both hands on it, and he goes over the side once, with his gun' },
    { name: 'the gunner stays aboard without his gun', file: 'js/machine.js', find: 'a1.y += .3; b.relieve();', put: 'a1.y += .3;', test: 'a man stands at the gun of a gunboat: round with it, both hands on it, and he goes over the side once, with his gun' },
    { name: 'the forearms are flung round into flight', file: 'js/bird.js', find: '(out ? 1.7 * OUT_V : AIR_V) * dt', put: '99', test: 'out of a sink or a hover dip into fast flight his arms sweep back: neither turns more than 13 degrees in a drawn frame, the forearms no more than that either' },
    { name: 'nobody is at the gun of a gunboat', file: 'js/machine.js', find: 'this.man.draw(dt)', put: '0', test: 'a man stands at the gun of a gunboat: round with it, both hands on it, and he goes over the side once, with his gun' },
    { name: 'the gunner stands still as his gun turns', file: 'js/machine.js', find: '.multiply(q0.setFromAxisAngle(a1.set(0, 1, 0), b.tyaw))', put: '', test: 'a man stands at the gun of a gunboat: round with it, both hands on it, and he goes over the side once, with his gun' },
    { name: 'the stoker shoulders his lance like a rifle', file: 'js/props.js', find: "if (name === 'lance') u.hip = true;", put: '', test: 'the stoker holds his steam lance at the hip, level, both hands on it, and it still burns you' },
    { name: 'a turn is one rigid roll', file: 'js/bird.js', find: 'ld = swing(\'tn\', T1n, d), tf = swing(\'tf\', T1n, d);', put: 'ld = 0, tf = 0;', test: 'a turn in fast flight is led by the chest: it curves into the turn, the legs only trail a touch, and he straightens after' },
    { name: 'every tap of up draws the suit in', file: 'js/bird.js', find: 'CL.rest <= 0 && ', put: '', test: 'straight up in the suit: it draws in, pushes, and stands on its jets; tapping does not make it twitch' },
    { name: 'a shot hardly moves the arm', file: 'js/bird.js', find: 'cc) + rec * .25)', put: 'cc) + rec * .03)', test: 'every shot of the suit throws its hand up and back, far enough to see from behind, one hand and then the other' },
    { name: 'a slide lets go of the arms in a flick', file: 'js/bird.js', find: 'slideArms(dt); plates(dt);', put: 'plates(dt);', test: 'coming up out of a landing slide his arms follow on: neither turns more than 13 degrees in a drawn frame, and the armour stays on them' },
    { name: 'the armour lets go of the arms in a slide', file: 'js/bird.js', find: 'slideArms(dt); plates(dt);', put: 'plates(dt); slideArms(dt);', test: 'coming up out of a landing slide his arms follow on: neither turns more than 13 degrees in a drawn frame, and the armour stays on them' },
    { name: 'a slide throws next to no sparks', file: 'js/bird.js', find: 'spread: 1, size: 1.8', put: 'spread: 1, size: .6', test: 'a fast landing slides in a fan of sparks, and he comes up out of the slide before it ends' },
    { name: 'a slide is held to its last moment', file: 'js/bird.js', find: 'M.sat(S.skidT / .3) : 0', put: 'M.sat(S.skidT / .1) : 0', test: 'a fast landing slides in a fan of sparks, and he comes up out of the slide before it ends' },
    { name: 'a blow in the air does not show from behind', file: 'js/bird.js', find: 'if (!gr && dmg >= 8) {', put: 'if (false) {', test: 'a shot that catches the suit in the air from in front rolls it over, far enough to see from behind' },
    { name: 'every punch is the same', file: 'js/bird.js', find: 'S.fin = ', put: 'S.fin = false && ', test: 'three punches in a row: the last one hits harder and throws' },
    { name: 'the heavy suit stands to attention in the air', file: 'js/kettle.js', find: "show('hop', up ? ", put: "show('hop', false && up ? ", test: 'the heavy suit jumps with its whole body, lands on its boots, and its shadow stays on the ground' },
    { name: 'a run stops without weight', file: 'js/chars.js', find: 'drop -= this._give.x * free;', put: '', test: 'a run pulls up with weight: the knees give, the chest goes on, then it stands up again' },
    { name: 'the flying suit stands like a dummy', file: 'js/bird.js', find: 'actor.atRest = true;', put: '', test: 'left standing, the flying suit is alive: its weight goes from boot to boot, the boots stay put, and it holds still on the pause screen' },
    { name: 'a man who has fired stays in his crouch', file: 'js/foes.js', find: ' ready *= 1 - a.easy;', put: '', test: 'a man who has fired his gun stands up out of his crouch, and is back in it with the gun up as quickly as before' },
    { name: 'a man standing easy looks about him', file: 'js/chars.js', find: '0.9 * (this._easyW || 0)', put: '0', test: 'a man who has fired his gun stands up out of his crouch, and is back in it with the gun up as quickly as before' },
    { name: 'a lifted man floats away from his post', file: 'js/foes.js', find: '* M.sat(2.5 - Math.hypot(this.pos.x - this.post[0], this.pos.z - this.post[1]))', put: '', test: 'the men posted on a storm mast stand on the deck that is drawn, not in a heap of rock on it' },
  { name: 'a man keeps his lift after a fall', file: 'js/foes.js', find: 'this.lift = 0; gy = g.y;', put: '', test: 'the men posted on a storm mast stand on the deck that is drawn, not in a heap of rock on it' },
  { name: 'the men of the watch walk where they like', file: 'js/levels/eye.js', find: ', area: t.deck(j, P0) }); m.o.off = false;', put: ' }); m.o.off = false;', test: 'the men on a storm mast keep to boards that are drawn under them for as long as the watch lasts' },
  { name: 'a man on a mast stands in the rock', file: 'js/levels/eye.js', find: '[[4.13, 3.7], [-4.78, -1.22]]', put: '[[4.13, 3.7], [-3.4, -4.2]]', test: 'the men posted on a storm mast stand on the deck that is drawn, not in a heap of rock on it' },
    { name: 'a blow only rocks the heavy suit', file: 'js/kettle.js', find: 'var on = S.reT < .9 && ', put: 'var on = false && ', test: 'a blow shows on the heavy suit, from the side it came from and on Easy too, and makes it step without skating' },
    { name: 'the heavy suit skates when it is pushed', file: 'js/kettle.js', find: 'S.brace = P.spd < .8;', put: 'S.brace = false;', test: 'a blow shows on the heavy suit, from the side it came from and on Easy too, and makes it step without skating' },
    { name: 'on Easy a wrench does not show', file: 'js/kettle.js', find: 'if (!hard || G.cine', put: 'if (dmg < 6 || G.cine', test: 'a blow shows on the heavy suit, from the side it came from and on Easy too, and makes it step without skating' },
    { name: 'a blow moves the heavy suit in a scene', file: 'js/kettle.js', find: 'if (!hard || G.cine || P.frozen || ', put: 'if (!hard || ', test: 'a blow shows on the heavy suit, from the side it came from and on Easy too, and makes it step without skating' },
    { name: 'going down costs nothing', file: 'js/levels/coast.js', find: 'P.charge = Math.max(0, P.charge - 1); return false;', put: 'return false;', test: 'the rig goes down and gets back up, for one charge' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!G.paused && !page) { SR.Cam.turn(In.look, real); acc += dt;', put: '{ SR.Cam.turn(In.look, real); acc += G.paused ? real : dt;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(SR.save));', put: '' },
    { name: 'every difficulty hurts the same', file: 'js/bird.js', find: 'dmg *= SR.diff().hurt * SR.ease()', put: 'dmg *= SR.ease()', test: 'Hard hurts more than Normal and Normal more than Easy, and it stays the way you set it' },
    { name: 'the settings are forgotten', file: 'js/core.js', find: 'localStorage.setItem(SKEY, JSON.stringify(SR.settings));', put: '', test: 'Hard hurts more than Normal and Normal more than Easy, and it stays the way you set it' },
    { name: 'every paint is open', file: 'js/suit.js', find: 'return !!l && (!l.ch ||', put: 'return !!l || (!l.ch ||', test: 'a paint is shut until it is earned, and the one you choose is on the rig and stays' },
    { name: 'the rig flies in its first colours', file: 'js/bird.js', find: "'kittiwake', { livery: SR.save.livery }", put: "'kittiwake', {}", test: 'a paint is shut until it is earned, and the one you choose is on the rig and stays' },
    { name: 'a lamp never goes out', file: 'js/levels/patrol.js', find: 'lamp.k = lamp.n / lamp.par;', put: 'lamp.k = 1;', test: 'Patrol: a lamp is kept if you are in time, and the lamps of all nights earn paint' },
    { name: 'the hard landing holds one arm out like a signpost', file: 'js/poses.js', find: 'arm([.56, -.64, -.53], [.38, -.66, -.65], [.30, -.62, -.72]', put: 'arm([.74, .30, -.60], [.60, .52, -.61], [.5, .4, -.76]', test: 'a hard landing reads from behind: down low, the fist at the ground, no arm stuck out' },
    { name: 'a hard landing stands level in a hillside', file: 'js/bird.js', find: 'var gx = side(LIE, 0), gz = side(0, LIE),', put: 'var gx = 0, gz = 0,', test: 'a hard landing lies with what it landed on: along a slope, and clear of a wall behind him' },
    { name: 'a foot reaches for whatever is under it', file: 'js/chars.js', find: 'off > 0.3 || off > 0.22 &&', put: 'off > 9 || off > 9 &&', test: 'at a ledge a foot stays on the level you stand on, standing and walking over it' },
    { name: 'a boot stays out over the drop', file: 'js/chars.js', find: 'want = bootClear(this,', put: 'want = null && bootClear(this,', test: 'walked off the edge of a step, you stop with both boots on it: neither hangs over the drop, and no foot jumps there' },
    { name: 'a walking foot is left a finger over the floor', file: 'js/foot.js', find: 'actor.plant = !!actor.boots;', put: 'actor.plant = false;', test: 'Kit walking and sprinting on flat ground: the sole that is down is on the floor, neither over it nor in it' },
    { name: 'the legs guess where his soles are', file: 'js/foot.js', find: 'actor.boots = soles(actor);', put: 'actor.boots = null;', test: 'Kit walking and sprinting on flat ground: the sole that is down is on the floor, neither over it nor in it' },
    { name: 'the legs are told the speed of a dash', file: 'js/bird.js', find: 'speed: Math.min(hs2, TF.sprint),', put: 'speed: hs2,', test: 'a dash on the ground is run out of: you do not fold down into a crouch when it ends' },
    { name: 'the legs do not know how big the boots are', file: 'js/suit.js', find: 'actor.boots = boots(this); ', put: '', test: 'the boots of both suits stand on flat ground and never go through it: standing, walking, running and in a punch' },
    { name: 'the broken stone of a landing stays level in a hillside', file: 'js/bird.js', find: 'lieX(p, 1, 0), 1, lieX(p, 0, 1),', put: '0, 1, 0,', test: 'a hard landing lies with what it landed on: along a slope, and clear of a wall behind him' },
    { name: 'a bolt in the back is only a shiver again', file: 'js/chars.js', find: "this.move('hitBack', { speed: 1.6, stack: true })", put: '0', test: 'a bolt in a lampman shows where it came from: from behind he folds forward on planted feet, and nothing snaps' },
    { name: 'a bolt in the back throws him forward in a single snap', file: 'js/chars.js', find: 'in: 0.3, out: 0.3 },', put: 'in: 0.02, out: 0.3 },', test: 'a bolt in a lampman shows where it came from: from behind he folds forward on planted feet, and nothing snaps' },
    { name: 'a knee cap hangs off the folded knee', file: 'js/suit.js', find: 'fold(this.a.bones, by, e, .038,', put: 'fold(this.a.bones, by, e, 0,', test: 'a folded knee keeps its cap on it: on a landing slide and a hard landing the cap is no further off the leg than standing' },
    { name: 'the heavy suit leaves its knee caps out in front', file: 'js/suit.js', find: "fold(this.a.bones, by, '_l', .06, .5, 1.5); fold(this.a.bones, by, '_r', .06, .5, 1.5);", put: '', test: 'the heavy suit keeps its knee caps on its legs: walking, leaping and coming down a folded knee has no more gap under the cap than a straight one' },
    { name: 'a landing slide stands level on a hillside', file: 'js/bird.js', find: 'S.skidT > .1 ? 1 : act.land3.w', put: 'act.land3.w', test: 'a landing slide on a hill keeps both boots on the hill: it leans with it, and is not a few frames behind the rise' },
    { name: 'a landing slide is a few frames behind the rise of the hill', file: 'js/bird.js', find: 'grounded() && S.skidT > .1 ? null : P.up,', put: 'P.up,', test: 'a landing slide on a hill keeps both boots on the hill: it leans with it, and is not a few frames behind the rise' },
    { name: 'braking, he lies back as if in a chair', file: 'js/bird.js', find: 'M.clamp(sz.x * .36, -.5, .5) * (1 - brakeK) - brakeK * .38', put: 'M.clamp(sz.x * .36, -.5, .5) - brakeK * .5', test: 'braking out of a fast flight he stops himself: boots driven out ahead, sat up over them, both hands pushed forward and below his head' },
    { name: 'braking, a hand is flung up over his head', file: 'js/poses.js', find: 'arm: arm([.48, -.60, .64], [.20, -.34, .92], [.08, .72, .69], [0, -.55, .83], 12)', put: 'arm: arm([.62, -.34, .71], [.36, .02, .93], [.18, .80, .57], [-.05, -.45, .89], 12)', test: 'braking out of a fast flight he stops himself: boots driven out ahead, sat up over them, both hands pushed forward and below his head' },
    { name: 'a hard landing puts a leg through the wall', file: 'js/bird.js', find: 'actor.nudgeZ = push(-s, -c) * lieK;', put: 'actor.nudgeZ = 0;', test: 'a hard landing lies with what it landed on: along a slope, and clear of a wall behind him' },
    { name: 'a fallen man lies in the hill', file: 'js/rag.js', find: 'up = W.rise(p[k].x, p[k].y - (rag.rad[k] || RAD[k] || .05), p[k].z);', put: 'up = 0;', test: 'on the hills you, a man and a fallen man are drawn on the ground you can see, which is not quite the ground that stops you' },
    { name: 'boots go into the hills', file: 'js/world.js', find: 'd = t - (stands ? y : gy);', put: 'd = 0;', test: 'on the hills you, a man and a fallen man are drawn on the ground you can see, which is not quite the ground that stops you' },
    { name: 'the shade under a fallen man stays level in a hillside', file: 'js/fx.js', find: 'q.gx = side(.3, 0); q.gz = side(0, .3);', put: 'q.gx = 0; q.gz = 0;', test: 'a fallen man has a soft shade under him that lies along the hill, comes as he comes to rest and goes as he gets up' },
    { name: 'a blow on the door leaves him as he stood', file: 'js/hatch.js', find: 'a.brace = back || t > .8', put: 'a.brace = true || t > .8', test: 'a heavy blow on a door shield is taken: the knees give, a foot goes back, the door comes in to him, and he sets himself again' },
    { name: 'a boot lies level on a side slope', file: 'js/chars.js', find: 'if (tl > 1e-5) {', put: 'if (tl > 1e9) {', test: 'on a side slope each boot is down on the hill and lies along it, standing, walking and in the middle of a blow' },
    { name: 'a blow lifts your feet off the hill', file: 'js/chars.js', find: '(1 - Fb) * (1 - this._MN)', put: 'free', test: 'on a side slope each boot is down on the hill and lies along it, standing, walking and in the middle of a blow' },
    { name: 'a hill is sorted the moment it is stood on', file: 'js/mat.js', find: 'if (wait) return null;', put: 'if (wait) skin.work(1e9);', test: 'the drawn hills are sorted a little each frame, not all at once when somebody first stands on them' },
    { name: 'the men sink into the harbour paving', file: 'js/foes.js', find: 'a.root.position.y += a.up;', put: '', test: 'a man on the raised paving round the harbour is drawn standing on it, and is where he was' },
    { name: 'you sink into the harbour paving', file: 'js/bird.js', find: 'pos.y += up;   //', put: '//', test: 'on that paving you and a man who has fallen are drawn on top of it too, and nothing else moves' },
    { name: 'a fallen man sinks into the harbour paving', file: 'js/rag.js', find: 'return any ? q : p;', put: 'return p;', test: 'on that paving you and a man who has fallen are drawn on top of it too, and nothing else moves' },
    { name: 'the shot leaves from the fist as it is drawn on the paving', file: 'js/bird.js', find: 'out.y -= P.up || 0; return out;', put: 'return out;', test: 'on that paving you and a man who has fallen are drawn on top of it too, and nothing else moves' },
    { name: 'the take-off has no push', file: 'js/bird.js', find: "show('leap', S.leap > 0 && !gnd ? 1 : 0", put: "show('leap', 0", test: 'taking off, the suit pushes itself long off the ground before it gathers its knees, and leaves on the same frame' },
    { name: 'the lamps of a night are not added', file: 'js/levels/patrol.js', find: 'B.lamps += won;', put: '', test: 'Patrol: a lamp is kept if you are in time, and the lamps of all nights earn paint' },
    { name: 'every chapter is open', file: 'js/menu.js', find: "e.disabled = !open; e.insertBefore(h('i', '', String(c))", put: "e.insertBefore(h('i', '', String(c))", test: 'the chapter list opens what you have reached, keeps your place in each, and a slower time is not the best' },
    { name: 'the last time is the best', file: 'js/menu.js', find: 'd.t = d.t ? Math.min(d.t, t) : t;', put: 'd.t = t;', test: 'the chapter list opens what you have reached, keeps your place in each, and a slower time is not the best' },
    { name: 'the place in a chapter is not kept', file: 'js/menu.js', find: 'if (at) part(c, at); else N.play(c);', put: 'N.play(c);', test: 'the chapter list opens what you have reached, keeps your place in each, and a slower time is not the best' },
    { name: 'every body is as thin as the bare joints', file: 'js/rag.js', find: 'rag.girth = girth(actor); rag.rad = {};', put: 'rag.girth = { b: {}, f: {} }; rag.rad = {};', test: 'every body knocked down lies on the ground, face up and face down, on flat quay and on the raised paving: the thick ones are not sunk in it' },
    { name: 'the stick in a planted hand digs into the ground', file: 'js/chars.js', find: 'var club = gun && this.held.userData.oneHandMelee;', put: 'var club = false;', test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'a far man gets up by the old squat', file: 'js/chars.js', find: "var gu = this.moveOf('getUp');", put: "var gu = lod < 2 && this.moveOf('getUp');", test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'a man on a hill gets up off a level floor', file: 'js/chars.js', find: 'this.plane = gu.pl || null;', put: 'this.plane = null;', test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'a stepping foot skates in as he gets up', file: 'js/chars.js', find: '- 0.15) / 0.65, 0, 1)', put: ') / 1, 0, 1)', test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'a fallen man jumps into the move that gets him up', file: 'js/chars.js', find: 'this._blendFrom = snap; this._blendT = this._blendMax = 0.35;', put: 'this._blendFrom = null;', test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'a man gets up with his knees spread', file: 'js/chars.js', find: '_gk.set(AXL.x * _gk.x', put: '_gk.x += i ? -2 : 2; _gk.set(AXL.x * _gk.x', test: 'a man knocked down gets up on his hands, puts a knee under him and a foot out, and stands: knees together, nothing slid, sunk or jumping, near, far off and on a hill' },
    { name: 'the camera stays where the gantry arms sweep', file: 'js/levels/coast.js', find: 'dr([.7, .25, -3.4], [.2, .55, -2.4], [0, 1.6, 3]', put: 'dr([.7, .8, -2.2], [0, 1.4, -1.0], [0, 1.45, 3]', test: 'the gantry opens without its arms sweeping across the camera: the suit can be seen all the way' },
    { name: 'the hands stay under the press', file: 'js/build.js', find: 'g.rod.position.y = y + .9; this.hands(g, dt);', put: 'g.rod.position.y = y + .9;', test: 'on the press Kit holds the table clear of the head: his hands are never under it, and never sunk in the top' },
    { name: 'the camera for the big shot is nose to back again', file: 'js/cam.js', find: 'aim: { side: 1.05, up: .48, back: 4.1, fov: 53, h: 1.36 },', put: 'aim: { side: .92, up: .38, back: 3.0, fov: 47, h: 1.42 },', test: 'the camera draws in for the big shot and still has the whole suit in the picture, boots and all' },
    { name: 'the hop lands on stiff legs again', file: 'js/bird.js', find: "actor.dip(3.4);", put: "", test: 'the hop that ends three punches comes down into the knees, not onto straight legs' },
    { name: 'the flash is put where the hand was', file: 'js/bird.js', find: 'p = m.p || suit.fist[m.s];', put: 'p = m.p || suit.fist[m.s].clone().addScaledVector(P.v, -1 / 60);', test: 'the bolt is seen to leave the glove, at a hover and flat out, and its line stays with the hand' },
    { name: 'the line of a bolt is left behind in flight', file: 'js/bird.js', find: 'm.shot.muz = {', put: 'm.shot.no = {', test: 'the bolt is seen to leave the glove, at a hover and flat out, and its line stays with the hand' },
    { name: 'a waiting gunman is a statue again', file: 'js/foes.js', find: 'if (this.ranged) fidget(this, dt,', put: 'if (0) fidget(this, dt,', test: 'a gunman waiting between bursts is not a statue, and his gun is back where it was when he shoots' },
    { name: 'a throw is only the arm again', file: 'js/foot.js', find: 'actor.coil = M.damp(actor.coil || 0, wind,', put: 'actor.coil = M.damp(actor.coil || 0, 0,', test: 'a thrown bolt is thrown with the whole of him: wound back onto the rear foot, through onto the front one' },
    { name: 'their guns barely kick again', file: 'js/foes.js', find: " a.recoil = 2.8;", put: "", test: 'a man who shoots is kicked by it, and holds the gun up long enough to be seen' },
    { name: 'they lower the gun as they fire', file: 'js/foes.js', find: " || this.fired && a._kickT < .45", put: "", test: 'a man who shoots is kicked by it, and holds the gun up long enough to be seen' },
  ],
};
