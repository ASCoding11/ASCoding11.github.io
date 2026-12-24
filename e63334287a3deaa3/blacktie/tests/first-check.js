/*
 * The first minutes, as somebody new plays them: `node e63334287a3deaa3/blacktie/tests/first-check.js [part]`. N=<n> for more tries.
 *   gate    Lemon Light: sneaking up the steps as the screen says, slowly and a little clumsily, gets you past or behind the man at the
 *           service gate nine times in ten; running at him still fails, and says why; the hints come before they are needed
 *   stand   standing still where a mission or free roam begins: nobody comes for you in free roam, however long
 *   signs   the Takedown button goes when it is used; the marksman on the tower has to be shot from further off, and you are told
 *   square  Saint's Square on Normal: a late and inexact player gets through with 0 to 2 falls, even in the open; cover is taught first.
 *           (COVER=1: only the one who keeps to the walls. It takes first aid when low but throws nothing: a number to compare, not a pass mark)
 */
const { ok, page, run } = require('./lib');
const N = +process.env.N || 20;
const HELP = `window.HAND = (() => {
  const t = __RP__, G = RP.G, M = RP.M; let k = 0.0022, kp = -0.0022;
  const tune = () => { t.start('villa'); t.step(2); const a = RP.Cam.yaw, b = RP.Cam.pitch; t.look(50, 0); t.step(1); k = (a - RP.Cam.yaw) / 50; t.look(0, 50); t.step(1); kp = (RP.Cam.pitch - b) / 50 || kp; };
  const turn = (yaw, rate, pitch) => { const d = M.wrap(yaw - RP.Cam.yaw), s = M.clamp(d, -rate / 60, rate / 60), q = pitch == null ? 0 : M.clamp(pitch - RP.Cam.pitch, -2 / 60, 2 / 60); t.look(-s / k, q / kp); return Math.abs(d); };
  const stick = (yaw, sp) => { const a = M.wrap(yaw - RP.Cam.yaw); t.move(-Math.sin(a) * sp, Math.cos(a) * sp); };
  const tap = a => { t.press(a, true); t.step(2); t.press(a, false); t.step(1); };
  const off = () => { t.move(0, 0); ['sprint', 'interact', 'fire', 'aim', 'stealth', 'cover', 'reload'].forEach(a => t.press(a, false)); };
  return { tune, turn, stick, tap, off };
})();`;
const open = async b => { const p = await page(b); await p.evaluate(HELP); await p.evaluate(() => { RP._noDraw = true; HAND.tune(); }); return p; };
run({
  async gate(b) {
    const p = await open(b), go = (how, n) => p.evaluate(([how, n]) => {
      const t = __RP__, G = RP.G, M = RP.M, H = HAND, out = [];
      for (let i = 0; i < n; i++) {
        H.off(); t.start('villa'); const P = G.player, m = G.mission, man = G.guards[4], said = [], on = s => { if (G.mission === m) said.push([+G.time.toFixed(1), s]); }; RP.on('sub', on); let saw = 0, who = '', al = 0; RP.on('guardSaw', g => { if (!saw && G.mission === m) { saw = +G.time.toFixed(1); who = G.guards.indexOf(g); } });
        const nav = {}, begin = 60 * (how === 'run' ? 0.3 : 1 + Math.random() * 4), sp = 0.7 + Math.random() * 0.3, late = 0.5 + Math.random() * 1; let hold = 0, td = false, wob = 0; t.step(Math.round(begin)); if (how !== 'run') H.tap('stealth');
        for (let f = 0; f < 60 * 120 && !G.over && !al && !(saw && how === 'run' && G.time > saw + 4); f++) {
          al = RP.Alert.level; if (m.step > 0 || !man.alive) break; if (how !== 'run' && !P.stealth && P.state === 'move') H.tap('stealth');
          // as told: he stands while the man looks his way, noticing it late
          const look = Math.abs(M.wrap(Math.atan2(P.pos.x - man.pos.x, P.pos.z - man.pos.z) - man.yaw)) < 1.2; hold = look ? hold + 1 / 60 : 0; if (P.tdTarget && how !== 'run') { t.move(0, 0); H.tap('fire'); td = true; t.step(20); continue; }
          const behind = !look && man.pos.distanceTo(P.pos) < 14, q = behind && how === 'told' ? { x: man.pos.x - Math.sin(man.yaw) * 0.8, z: man.pos.z - Math.cos(man.yaw) * 0.8 } : { x: -171, z: 8 }; nav.pos = P.pos; const mv = RP.AI.goTo(nav, q.x, q.z, 1 / 60); wob += (Math.random() - 0.5) * 0.06; wob *= 0.98; const a = Math.atan2(mv.dx, mv.dz) + wob;
          H.turn(a, 3); if (how === 'told' && hold > late && !P.tdTarget) t.move(0, 0); else H.stick(a, how === 'run' ? 1 : sp); if (how === 'run') t.press('sprint', true); t.step(1);
        }
        if (how === 'run') t.step(240); out.push({ ok: !al && !saw, td: td && !man.alive, t: +G.time.toFixed(0), saw, who, al, at: [Math.round(P.pos.x), Math.round(P.pos.z)], said }); H.off();
      }
      return out;
    }, [how, n]);
    for (const how of ['told', 'blind', 'run']) {
      const r = await go(how, how === 'run' ? 4 : N), good = r.filter(q => q.ok).length; console.log(how, good + '/' + r.length, 'takedowns ' + r.filter(q => q.td).length, r.map(q => (q.ok ? 'ok' : 'SEEN by ' + q.who + '@' + q.saw + ' at ' + q.at) + ' ' + q.t).join(' | ')); if (how === 'run') console.log(JSON.stringify(r[0].said));
      if (how === 'told') { ok(good >= r.length * 0.9, 'sneaking up as the screen says works nine times in ten', good + ' of ' + r.length); ok(r.filter(q => q.td).length >= r.length * 0.7, 'and mostly ends in the first takedown'); const f = r[0].said.find(s => /gate/.test(s[1])); ok(f && f[0] < 5, 'the radio points the man out before you can reach him', r[0].said); }
      if (how === 'blind') ok(good >= r.length * 0.6, 'sneaking on without watching him mostly works too', good + ' of ' + r.length);
      if (how === 'run') { ok(good === 0, 'running at him does not', good); ok(r.every(q => q.said.some(s => /turns his back/.test(s[1]) && s[0] >= q.saw)), 'and the radio says why', r[0].said); }
    }
  },
  async stand(b) {
    const p = await open(b), r = await p.evaluate(n => { const o = []; for (let i = 0; i < n; i++) { HAND.off(); __RP__.start('free'); let saw = 0, who = ''; const m = RP.G.mission; RP.on('guardSaw', g => { if (!saw && RP.G.mission === m) { saw = Math.round(RP.G.time); who = g.type + ' ' + g.pos.x.toFixed(0) + ' ' + g.pos.z.toFixed(0); } }); while (RP.G.time < (i ? 200 : 600) && RP.G.player.alive && !saw) __RP__.step(60); o.push([Math.round(RP.G.time), saw, who, RP.Alert.level]); } return o; }, 3);
    console.log('stand', JSON.stringify(r)); ok(r.every(q => !q[1] && !q[3]), 'ten minutes at the start of free roam and nobody has seen you', r);
  },
  // somebody late and inexact in the square. cover: goes to the nearest wall between him and them, leans out, goes in again to reload and heal
  async square(b) {
    const p = await open(b), go = (cover, n) => p.evaluate(([cover, n]) => {
      const t = __RP__, G = RP.G, M = RP.M, H = HAND, out = []; RP.settings.difficulty = 'normal';
      const SPOTS = [[4.4, -5.9], [-5.5, -6], [3.9, -12.3], [-6.7, -13.2], [-2.3, -18.9], [10.8, -18], [-0.5, -19.7], [9.2, -4.3], [2, -34.9], [-7.2, -33.9], [-4.5, -36], [8.9, -34.3]];
      for (let i = 0; i < n; i++) {
        H.off(); RP.save.done = {}; t.start('piazza'); const falls = [], T = [], by = {}, mineRun = window.run = (window.run || 0) + 1; RP.on('hurt', (q, i) => { if (q === G.player && i && i.from && i.from.type && !G.over && window.run === mineRun) by[G.mission.step + i.from.type.slice(0, 4)] = Math.round((by[G.mission.step + i.from.type.slice(0, 4)] || 0) + 1); }); let tries = 0, taught = null, total = 0;
        while (tries++ < 14) {
          const m = G.mission, P = G.player; let react = 0, burst = 0, err = 0, errP = 0, errT = 0, spot = null, spotT = 0, hunt = false, rest = 0, dryT = 0, hits0 = 0, bold = 0, kitT = 0; const nav = {}, T0 = G.time;
          const walk = (x, z, sp, look) => { nav.pos = P.pos; const mv = RP.AI.goTo(nav, x, z, 1 / 60), a = Math.atan2(mv.dx, mv.dz); H.turn(look == null ? a : look, 3); H.stick(a, sp || 1); return Math.hypot(P.pos.x - x, P.pos.z - z); };
          for (let f = 0; f < 60 * 300 && !G.over && P.alive; f++) {
            if (m.step === 0) { t.press('aim', false); t.press('fire', false); if (cover && !m.taught) { if (P.state === 'cover') { t.move(0, 0); t.step(1); continue; } if (walk(5, 7.9) < 0.9) { t.move(0, 0); H.turn(Math.PI, 6); H.tap('cover'); t.step(30); if (taught == null) taught = P.state; continue; } } else { if (P.state === 'cover') { H.tap('cover'); t.step(20); } walk(0.5, 0); } t.step(1); continue; }
            const foes = G.guards.filter(g => g.alive && !g.down).map(g => ({ g, d: g.pos.distanceTo(P.pos), see: RP.W.los(P.pos.x, P.pos.y + 1.6, P.pos.z, g.pos.x, g.pos.y + 1.3, g.pos.z) })).sort((a, b) => (b.see - a.see) || a.d - b.d), q = foes[0], e = P.inv[P.cur];
            if (!q) { t.press('fire', false); t.press('aim', false); if (P.state === 'cover') { if (m.step === 4) { H.tap('cover'); t.step(20); } } else if (G.objPos && m.step === 4) walk(G.objPos.x, G.objPos.z); else t.move(0, 0); t.step(1); continue; }
            react = q.see ? react + 1 / 60 : 0; if ((errT -= 1 / 60) < 0) { errT = 0.5; err = (Math.random() - 0.5) * 0.09; errP = (Math.random() - 0.5) * 0.045; }
            const aim = () => { const ray = RP.Cam.aimRay(), dx = q.g.pos.x - ray.o.x, dz = q.g.pos.z - ray.o.z; return H.turn(Math.atan2(dx, dz) + err, 2.4, Math.atan2(q.g.pos.y + (q.g.crouch ? 0.8 : 1.25) - ray.o.y, Math.hypot(dx, dz)) + errP); }, shoot = d => { burst += 1 / 60; t.press('fire', react > 0.9 && d < 0.07 && burst % 1.1 < 0.4); };
            if (e && e.mag + e.reserve < 1 && !P.swap) { const w = ['tern', 'corsa', 'breaker'].find(k => P.inv[k] && P.inv[k].mag + P.inv[k].reserve > 0); t.press('fire', false); t.press('aim', false); if (w) { H.tap('slot' + (RP.Weapons.CATS.indexOf(RP.Weapons.DEFS[w].cat) + 1)); t.step(30); continue; } if (P.state === 'cover') { H.tap('cover'); t.step(15); } walk(RP.G.time % 60 < 30 ? -16 : 12, RP.G.time % 60 < 30 ? -10 : -6); t.step(1); continue; }   // (nothing left to shoot with: to the ammunition)
            if (e && e.mag < 1 && !P.reload) { t.press('fire', false); t.press('aim', false); H.tap('reload'); continue; }
            if (cover && P.hp >= 40 && P.hp <= 60 && P.onGround) {   // got its breath back behind a wall, and that is all that comes back by itself: to the first aid
              const kit = RP.Items.list.filter(i => i.kind === 'health' && !i.gone && Math.abs(i.g.position.y - P.pos.y) < 4 && P.pos.distanceTo(i.g.position) < 24).sort((a, b) => P.pos.distanceTo(a.g.position) - P.pos.distanceTo(b.g.position))[0];
              if (kit && (kitT += 1 / 60) < 12) { t.press('fire', false); t.press('aim', false); if (P.state === 'cover') { H.tap('cover'); t.step(15); } walk(kit.g.position.x, kit.g.position.z); spot = null; spotT = 0; t.step(1); continue; }
            } else if (P.hp > 60) kitT = 0;
            if (cover) {
              if (P.state === 'cover') {   // out for a second and a half, in for one; stays in while hurt or loading
                rest += 1 / 60; const round = P.cover && (P.cover.n.x * (q.g.pos.x - P.pos.x) + P.cover.n.z * (q.g.pos.z - P.pos.z)) > 2, out1 = P.hp > 45 && !P.reload && rest % 2.6 < 1.7; const d = aim(); t.press('aim', out1); if (out1) shoot(d); else t.press('fire', false); t.move(0, 0);
                spotT += 1 / 60; if (P.hits !== hits0) { hits0 = P.hits; dryT = 0; } else dryT += 1 / 60; const dry = dryT > 10 && P.hp > 45 && !P.reload; if (round || dry || spotT > 7 && !q.see && P.hp > 45) { dryT = 0; hunt = !round; bold = dry ? 6 : 0; t.press('aim', false); t.press('fire', false); H.tap('cover'); t.step(15); spot = null; spotT = 0; } t.step(1); continue;
              }
              if (bold > 0 && q.see && q.d < 20) { bold -= 1 / 60; hunt = false; t.press('aim', true); shoot(aim()); const h = Math.floor(G.time / 2) % 2 ? 1 : -1; t.move(h * 0.5, 0); t.step(1); continue; }
              if (hunt) { t.press('fire', false); if (q.see && q.d < 26 && !(bold > 0)) { hunt = false; t.move(0, 0); H.tap('cover'); t.step(25); if (P.state !== 'cover') { t.press('aim', true); for (let k = 0; k < 120 && P.alive; k++) { if (P.inv[P.cur].mag < 1) break; react = 1; shoot(aim()); t.step(1); } hunt = P.hp > 45; } spotT = 0; continue; } else { t.press('aim', false); walk(q.g.pos.x, q.g.pos.z, 0.8); t.step(1); continue; } }   // (nobody to be seen from there: on toward them, and to the next wall)
              if (!spot) { spot = SPOTS.map(s => { const dx = q.g.pos.x - s[0], dz = q.g.pos.z - s[1], d = Math.hypot(dx, dz); return [s, Math.hypot(P.pos.x - s[0], P.pos.z - s[1]) + (dz > -4 ? 25 : 0) + (d < 9 ? 15 : 0) + (d > 34 ? d - 34 : 0) + Math.random() * 4]; }).sort((a, b) => a[1] - b[1])[0][0]; spotT = 0; }
              t.press('fire', false); t.press('aim', false); spotT += 1 / 60; if (walk(spot[0], spot[1]) < 0.8 || spotT > 9) { t.move(0, 0); H.tap('cover'); t.step(25); if (P.state !== 'cover') { spot = null; if (q.see) { t.press('aim', true); for (let k = 0; k < 90; k++) { shoot(aim()); t.step(1); } } } spotT = 0; } t.step(1); continue;
            }
            if (!q.see) { t.press('fire', false); t.press('aim', false); walk(q.g.pos.x, q.g.pos.z, 0.8); t.step(1); continue; }
            t.press('aim', true); shoot(aim()); const h = Math.floor(G.time / 2) % 2 ? 1 : -1; t.move(P.hp < 50 ? h * 0.8 : h * 0.3, 0); t.step(1);
          }
          H.off(); total += G.time - T0; if (P.alive && G.over) { T.push('won'); break; } if (P.alive) { T.push('stuck@' + m.step + ' ' + [P.state, P.pos.x.toFixed(1), P.pos.z.toFixed(1), P.pos.y.toFixed(1), 'hp' + Math.round(P.hp), P.cur, P.inv[P.cur].mag + '/' + P.inv[P.cur].reserve, hunt, bold.toFixed(1)].join(' ') + ' foes ' + G.guards.filter(g => g.alive).map(g => [g.type, g.state, g.act && g.act.mode || g.act && g.act.k || '', g.pos.x.toFixed(1), g.pos.z.toFixed(1), g.pos.y.toFixed(1), 'los' + RP.W.los(P.pos.x, P.pos.y + 1.6, P.pos.z, g.pos.x, g.pos.y + 1.3, g.pos.z)].join('/')).join(' ')); break; } falls.push(m.step); t.step(200); document.getElementById('resRetry').click(); t.step(2);
        }
        out.push({ falls: falls.join(''), end: T.join(), taught, by: JSON.stringify(by).replace(/["{}]/g, ''), t: Math.round(total) });
      }
      return out;
    }, [cover, n]);
    for (const c of [true, false].filter(c => !process.env.COVER || c === !!+process.env.COVER)) { const r = []; for (let i = 0; i < (+process.env.N || (c ? 1 : 5)); i++) { const q = (await go(c, 1))[0]; r.push(q); console.log(c ? 'cover' : 'no cover', q.falls || '-', q.end, q.t + ' s', 'hit by', q.by); } const few = r.filter(q => /won/.test(q.end) && q.falls.length <= 2).length; if (c) ok(r.every(q => q.taught === 'cover'), 'the wall by the archway gives cover', r[0]); else ok(few >= r.length * 0.8, 'late, inexact and in the open: through with 0 to 2 falls', few + ' of ' + r.length); }
  },
  // small things that misled: a Takedown button that stayed up while it played, and a marksman nobody can hit from under his tower
  async signs(b) {
    const p = await open(b);
    const r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, said = []; RP.on('sub', s => said.push(s)); t.start('villa'); let P = G.player; const g = G.guards[4]; g.yaw = 0; g.patrol = null;
      P.pos.set(g.pos.x, g.pos.y, g.pos.z - 1); P.yaw = 0; HAND.tap('stealth'); let had = false, i = 0; for (; i < 60 && !had; i++) { g.yaw = 0; t.step(1); had = !!P.tdTarget; }
      HAND.tap('fire'); t.step(20); const td = [had, P.state, !!P.tdTarget];
      t.start('free'); P = G.player; const hi = G.mission.high, far = () => said.filter(s => /top of the tower/.test(s)).length; t.step(300); const before = far();
      const x = hi.pos.x + 12, z = hi.pos.z; for (i = 0; i < 1500; i++) { P.pos.set(x, RP.W.terrainH(x, z), z); P.hp = 100; P.graceT = G.time + 1; t.step(1); } return { td, before, after: far(), up: hi.pos.y - P.pos.y };
    });
    ok(r.td[0] && r.td[1] === 'takedown' && !r.td[2], 'the Takedown button goes once it has begun', r.td); ok(!r.before && r.after === 1, 'under the tower the radio says once to step back', r);
  }
});
