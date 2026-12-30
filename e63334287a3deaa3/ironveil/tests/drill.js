/* WWII: Frontline: soldiers work the bolt, run dry and reload (js/drill.js). From this folder, with the site served:
     BASE=http://localhost:8765 node tests/drill.js        (CHROME=/path/to/chrome) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; });      // (a browser without a screen that holds the pointer sends itself mouse moves without end)
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000, polling: 200 });
  await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true;
    const EN = MO.enemies, P = MO.player, ph = MO.phys, V = THREE.Vector3;
    let best = null; for (let i = 0; i < 4000 && !(best && best.r >= 14); i++) { const x = P.pos.x + (Math.random() - 0.5) * 60, z = P.pos.z + (Math.random() - 0.5) * 60; let r = 14; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; let q = 0; while (q < 14 && ph.walkable(x + Math.sin(a) * q, z + Math.cos(a) * q)) q += 0.5; r = Math.min(r, q); } if (!best || r > best.r) best = { x, z, r }; }
    const heard = []; const play = MO.audio.play; MO.audio.play = function (n) { heard.push(n); return play.apply(this, arguments); };
    window.N = { at: best, heard, clear() { EN.clear(); EN.queue.length = 0; MO.squad.list.forEach((f) => { f.shootT = 99; f.x = P.pos.x; }); MO.actions.reset(); heard.length = 0; },
      step(n) { for (let i = 0; i < n; i++) { MO.squad.list.forEach((f) => { f.shootT = 99; }); __mo.step(1); } },
      /* a man twelve metres in front of you who sees you and stays where he is */
      man(k) { N.clear(); __mo.tp(best.x, best.z + 8, 0); P.pitch = 0; P.vel.set(0, 0, 0); const s = EN.spawn(k, best.x, best.z - 4, { face: 0, plain: true }); s.nade = 0; s.findCover = () => null; N.step(3); s.state = 'combat'; s.first = false; s.seen = { x: P.pos.x, z: P.pos.z, t: MO.time }; s.fireT = 0.2; s.shots = []; for (const k of ['shoot', 'shootAt']) { const f = s[k]; s[k] = function (x, d) { this.shots.push(MO.time); return f.call(this, x, d); }; } return s; },      // (at you, or at one of your men)
      /* how far a hand's grip is from a place on the part that moves (or on the weapon) */
      hand(s, side, at, bone) { s.group.updateMatrixWorld(true); const h = new V(-side * 0.026, -0.072, 0).applyMatrix4((side > 0 ? s.b.lHa : s.b.rHa).matrixWorld); return h.distanceTo(new V().fromArray(at).applyMatrix4(s.b[bone].matrixWorld)); },
      still(s) { const w = s.b.work; return w.position.length() < 1e-6 && Math.abs(w.quaternion.w) > 1 - 1e-6 && w.scale.x === 1; } }; });

  // ---- a rifleman: the bolt after every round, and five rounds to the clip
  const r = await p.evaluate(() => { const s = N.man('r'), o = { bolts: 0, back: 0, off: 0 }; s.rounds = 5; s.strafeT = 99; let was = null, t = 0;
    while (!MO.drill.busy(s) && t++ < 900) { s.strafeT = 99; s.path = null; N.step(1); const d = s.dr; if (d && d !== was) o.bolts++; was = d; if (d && d.k === 'bolt') { o.back = Math.max(o.back, -s.b.work.position.z); if (d.u > 0.29 && d.u < 0.74) o.off = Math.max(o.off, N.hand(s, -1, [-0.05, -0.003, 0.032], 'work')); } }
    o.shots = s.shots.length; o.heard = N.heard.filter((n) => n === 'bolt_up').length; const t0 = MO.time; N.heard.length = 0; o.low = 1; o.off2 = 0; while (MO.drill.busy(s)) { N.step(1); if (MO.drill.busy(s)) { const u = s.dr.u; o.low = Math.min(o.low, s.aim); if (u > 0.09 && u < 0.18 || u > 0.8 && u < 0.9) o.off2 = Math.max(o.off2, N.hand(s, -1, [-0.05, -0.003, 0.032], 'work')); } }
    o.took = +(MO.time - t0).toFixed(2); o.during = s.shots.length - o.shots; o.rounds = s.rounds; o.kneel = +s.crouch.toFixed(2); o.sound = N.heard.filter((n) => /bolt|mag/.test(n)).join(); N.step(20); o.still = N.still(s); t = 0; while (s.shots.length === o.shots && t++ < 200) N.step(1); o.again = +(MO.time - t0).toFixed(2); return o; });
  check(r.shots === 5 && r.bolts === 5 && r.heard === 4, 'a rifleman fires five rounds and works the bolt after each', r); check(r.back > 0.08 && r.off < 0.03, 'the bolt comes back and his hand is on it (' + (r.off * 100).toFixed(1) + ' cm off at most)', r);
  check(r.took > 2.3 && r.took < 3.6 && !r.during && r.rounds === 5 && r.low < 0.1 && r.kneel > 0.9, 'then he goes down on a knee and reloads: ' + r.took + ' s without a shot', r); check(r.off2 < 0.03, 'his hand is on the bolt then too', r); check(r.sound === 'bolt_up,mag_in,bolt_down', 'you hear it', r.sound); check(r.still, 'the bolt is shut afterwards', r); check(r.again < 7, 'and he fires again, ' + r.again + ' s after his last', r);

  // ---- a submachine gun: the magazine comes out, goes away and a full one goes in
  const m = await p.evaluate(() => { const s = N.man('s'), o = { off: 0, out: 0, gone: false }; s.rounds = 6; let t = 0; while (!MO.drill.busy(s) && t++ < 600) { s.strafeT = 99; s.path = null; N.step(1); }
    o.shots = s.shots.length; const t0 = MO.time; N.heard.length = 0; while (MO.drill.busy(s)) { N.step(1); if (!MO.drill.busy(s)) break; const u = s.dr.u, w = s.b.work; if (w.scale.x < 0.5) o.gone = true; else if (u > 0.18 && u < 0.35 || u > 0.48 && u < 0.8) { o.off = Math.max(o.off, N.hand(s, 1, [0, -0.16, 0.127], 'work')); o.out = Math.max(o.out, w.position.length()); } }
    o.took = +(MO.time - t0).toFixed(2); o.during = s.shots.length - o.shots; o.rounds = s.rounds; o.sound = N.heard.filter((n) => /bolt|mag/.test(n)).join(); N.step(20); o.still = N.still(s); return o; });
  check(m.shots >= 6 && m.shots <= 8, 'a submachine gun runs dry, at the end of the burst', m); check(m.out > 0.18 && m.gone && m.off < 0.03, 'his left hand takes the magazine out, puts it away and brings a full one', m); check(m.took > 1.9 && m.took < 3 && !m.during && m.rounds === 28, m.took + ' s without a shot', m); check(/^mag_out,mag_in/.test(m.sound) && m.still, 'you hear it, and the magazine is home again', m);

  // ---- with cover near he runs there first; killed in the middle of it, nothing is left hanging in the air; a grenade comes first
  const c = await p.evaluate(() => { const s = N.man('r'), at = { x: N.at.x + 6, z: N.at.z - 6 }; s.findCover = () => at; s.rounds = 1; s.fireT = 0; s.strafeT = 99; let t = 0; while (!s.shots.length && t++ < 200) N.step(1); let run = 0; t = 0; while (!MO.drill.busy(s) && t++ < 200) { N.step(1); run = Math.max(run, s.speed); } const o = { run: +run.toFixed(1), left: +Math.hypot(s.x - at.x, s.z - at.z).toFixed(2), wait: t }; let up = false; t = 0; while (MO.drill.busy(s) && t++ < 200) { N.step(1); if (s.cover && s.cover.up) up = true; } o.up = up; o.duck = +s.duck.toFixed(2); o.shots = s.shots.length; return o; });
  check(c.run > 3 && c.left < 1.2 && !c.up && c.duck > 0.9 && c.shots === 1, 'with cover near he runs to it and reloads behind it', c);
  const k = await p.evaluate(() => { const o = []; for (const kind of ['s', 'r']) { const s = N.man(kind); s.rounds = 1; s.burst = 0; MO.drill.fired(s); let t = 0; while (!(s.dr && s.dr.k !== 'bolt' && s.dr.u > 0.3) && t++ < 200) N.step(1); const mid = !N.still(s); s.hit(500, false, 0, -1); N.step(3); o.push({ mid, dead: !s.alive, still: N.still(s) }); } return o; });
  check(k.every((o) => o.mid && o.dead && o.still), 'killed while he reloads, his weapon is whole again', k);
  const g = await p.evaluate(() => { let o = null; for (let i = 0; i < 12 && !o; i++) { const s = N.man('r'); s.rounds = 1; MO.drill.fired(s); s.dr = null; const n = MO.actions.launch(s.x + 1.2, 1.2, s.z + 0.5, 0, 0, 0, 3, false); let t = 0, far = 0, d0 = 0; while (n.on && t++ < 95) { N.step(1); if (s.run && !d0) d0 = 1; far = Math.max(far, s.speed); } if (d0 && far > 2) o = { ran: +far.toFixed(1) }; } return o; });
  check(g && g.ran > 2, 'an empty rifle does not keep him from running from a grenade', g);

  // ---- one of ours: eight rounds and the clip
  const f = await p.evaluate(() => { const f = MO.squad.list[0]; if (!f) return null; N.clear(); f.rounds = 1; MO.drill.fired(f); const o = { busy: 0 }; let t = 0; while (t++ < 200) { __mo.step(1); if (MO.drill.busy(f)) o.busy++; else if (o.busy) break; } o.s = +(o.busy / 30).toFixed(1); o.rounds = f.rounds; o.ping = N.heard.includes('ping'); return o; });
  check(f && f.s > 1.4 && f.s < 3 && f.rounds === 8 && f.ping, 'one of your own men reloads too', f);
  const e = await p.evaluate(() => MO.errors.slice(0, 3)); check(!errs.length && !e.length, 'no script errors', errs.concat(e)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
