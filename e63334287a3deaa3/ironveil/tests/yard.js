/* WWII: Frontline, mission 3: RAIL YARD AFTER THE BLAST: from the coal stage to the truck, by four kinds of player on the three difficulties.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/yard.js            the check: a few tries of each kind, loose limits (a minute or two)
     ... yard.js --measure --n 12 --diff recruit,regular,veteran --who idle,sprint,sneak,shed,fight      the numbers, no limits
   Each try starts as coming back in at the blast's checkpoint does. The game is stepped 33 ms at a time and nothing is drawn, so all times are game time.
   THE PLAYERS (0.35 to 0.5 s to notice a man, an unsteady aim, no memory of where the guards stand):
     idle    stays on the coal stage; foot: stays at the foot of its stair
     sprint  runs straight for the truck and never fires
     sneak   along the north wall: walks while it is dark, then keeps low; waits while a man ahead looks his way, follows him when he turns his back and uses the
             rifle butt; shoots only at men who have seen him. shed: the same, through the engine shed
     fight   runs for the truck, stops for every man he sees and shoots it out; badly hurt, he goes back the way he came until he is better */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; }, measure = argv.includes('--measure'), BASE = process.env.BASE || 'http://localhost:8765';

function install() {
  const P = MO.player, I = MO.input, W = MO.weapon, M = MO.mission, EN = MO.enemies, rnd = (a, b) => a + Math.random() * (b - a), g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const SK = { off: 0.15, wander: 0.45, turn: 3.6, tol: 0.09, see: 42 }, TR = { x: -51.1, z: -48.5 };
  const WAY = { sneak: [[46, -48.6], [30, -49.8], [14, -49.6], [-4, -49.8], [-20, -49.8], [-34, -48.6], [-44, -48.4]], shed: [[44, -39], [24, -38.6], [4, -36.6], [-10, -38.5], [-22.5, -38.6], [-31, -41.6], [-43, -42.2], [-44, -47]], fight: [[46, -46], [20, -44], [-10, -40], [-26, -48]], sprint: [] };
  const Y = window.__y = { mode: 'idle' }; let B;
  Y.reset = (mode, at) => { Y.mode = mode; B = { path: null, wp: (WAY[mode] || []).slice(), pT: 0, tgt: null, look: 0, seen: 0, need: 0, wT: 0, ex: 0, ey: 0, fT: 0, t: 0, trail: [], trT: 0, calm: 0, turnTo: null, turnT: 0 }; };
  MO.on('hurt', (n, x, z) => { if (B && !B.tgt) { B.turnTo = { x, z }; B.turnT = rnd(0.35, 0.5); } });
  const poll = I.poll; I.poll = (dt) => { poll(dt); I.mx = I.my = 0; I.fire = I.aim = I.sprint = I.crouch = I.use = false; if (!B || !P.alive || M.state !== 'play') return; B.t += dt; if (Y.mode === 'idle' || Y.mode === 'foot') return;
    const ex = P.pos.x, ez = P.pos.z, ey = P.pos.y + P.eye, turn = (yaw, v) => { P.yaw += MO.clamp(MO.angDiff(P.yaw, yaw), -v * dt, v * dt); }, yawTo = (q) => Math.atan2(-(q.x - ex), -(q.z - ez)), low = Y.mode === 'sneak' || Y.mode === 'shed';
    const go = (q, how) => { const y = yawTo(q); turn(y, 6); P.pitch *= 0.9; if (Math.abs(MO.angDiff(P.yaw, y)) < 0.7) { I.my = 1; I.sprint = how === 'run'; } I.crouch = how === 'low'; };
    if (P.pos.y > 0.4) { const q = P.pos.z > -42.3 ? { x: 58.4, z: -43.3 } : { x: 49.6, z: -43.3 }; go(q, 'run'); return; }      // down the stair
    // --- whom he shoots at: everyone in front of him (the fighter), or only those who have seen him
    if (Y.mode !== 'sprint') { if ((B.look -= dt) <= 0) { B.look = 0.12; let b = null, bd = SK.see; for (const s of EN.list) { if (!s.alive || (low && s.state !== 'combat')) continue; const d = Math.hypot(s.x - ex, s.z - ez); if (d < bd && Math.abs(MO.angDiff(P.yaw, yawTo(s))) < (s === B.tgt ? 1.4 : 0.8) && MO.phys.los(ex, ey, ez, s.x, s.y + 1.4, s.z)) { bd = d; b = s; } } if (b !== B.tgt) { B.tgt = b; B.seen = 0; B.need = rnd(0.35, 0.5); B.wT = 0; } }
      if ((B.trT -= dt) <= 0) { B.trT = 1; B.trail.push({ x: ex, z: ez }); if (B.trail.length > 8) B.trail.shift(); }
      if (P.hp < 40 || B.hurt) { B.hurt = P.hp < Math.min(75, (P.cap || 100) - 8); if (B.hurt && B.trail.length && EN.inCombat) { const q = B.trail[0]; if (Math.hypot(q.x - ex, q.z - ez) > 1) { if (!B.path || !B.bk) { B.path = MO.phys.path(ex, ez, q.x, q.z); B.bk = true; } } else { I.crouch = true; return; } } }
      const s = B.tgt; if (s && s.alive && !(B.hurt && B.bk)) { B.turnTo = null; B.path = null; B.seen += dt; if (B.seen > B.need) { if ((B.wT -= dt) <= 0) { B.wT = SK.wander; B.ex = g() * SK.off; B.ey = g() * SK.off * 0.5; } const d = Math.hypot(s.x - ex, s.z - ez), y = yawTo(s) + B.ex; turn(y, SK.turn); P.pitch += MO.clamp(Math.atan2(s.y + 1.2 - (s.crouch || 0) * 0.4 - ey, d) + B.ey - P.pitch, -SK.turn * dt, SK.turn * dt);
          I.aim = d > 14; I.crouch = d > 10; B.fT -= dt; if (B.fT < -0.35) B.fT = 0.55; I.fire = B.fT > 0 && Math.abs(MO.angDiff(P.yaw, y)) < SK.tol; } return; }
      if (B.turnTo && !B.hurt) { if ((B.turnT -= dt) <= 0) { const y = yawTo(B.turnTo); turn(y, SK.turn); I.crouch = low; if (Math.abs(MO.angDiff(P.yaw, y)) < 0.2 || B.turnT < -1.5) B.turnTo = null; } return; } }
    if (!B.hurt) B.bk = false;
    // --- on towards the truck
    if (!B.path || !B.path.length || (B.pT -= dt) <= 0) { B.pT = 6; if (!B.bk) { while (B.wp.length && Math.hypot(B.wp[0][0] - ex, B.wp[0][1] - ez) < 2.5) B.wp.shift(); while (B.wp.length > 1 && B.wp[0][0] > ex + 3) B.wp.shift(); const q = B.wp.length ? { x: B.wp[0][0], z: B.wp[0][1] } : TR; B.path = MO.phys.path(ex, ez, q.x, q.z) || [q]; } }
    if (low && B.t > 9 && !EN.inCombat) {      // what Dunning tells you: lie in wait while a man looks your way, go when he turns his back, the rifle butt when you are on him
      let m = null, bd = 16; for (const s of EN.list) { if (!s.alive || s.state === 'combat') continue; const d = Math.hypot(s.x - ex, s.z - ez); if (d < bd && Math.abs(MO.angDiff(P.yaw, yawTo(s))) < 1.3 && MO.phys.los(ex, ey, ez, s.x, s.y + 1.4, s.z)) { bd = d; m = s; } }
      if (m) { const away = Math.sin(m.h) * (ex - m.x) + Math.cos(m.h) * (ez - m.z) < 0; if (!away) { B.need = 0.4; I.crouch = true; return; } if ((B.need -= dt) > 0) { I.crouch = true; return; } if (bd < 1.9) { turn(yawTo(m), 8); I.crouch = true; I.meleeP = true; return; } if (bd < 7) { go(m, 'low'); return; } } }
    const n = B.path[0]; if (!n) return; if (Math.hypot(n.x - ex, n.z - ez) < 0.6) { B.path.shift(); return; } go(n, low ? (B.t < 9 && !EN.inCombat ? 'walk' : 'low') : 'run'); };
}
/* one try, from the checkpoint the blast makes */
async function attempt([mode, max, diff]) {
  const M = MO.mission, P = MO.player, EN = MO.enemies; MO.settings.diff = diff; MO.applyDiff(); M.begin(true); M.state = 'play'; __y.reset(mode); if (mode === 'foot') { P.pos.set(50.3, 0, -43.3); }
  let t = 0, seen = 0, off = 0, hurt = 0, lo = 100, said = [], near = 0; const say = MO.hud.say; MO.hud.say = (w, x, d) => { said.push(Math.round(t) + ' ' + x); say(w, x, d); };
  while (t < max && P.alive && M.state === 'play') { __mo.step(1); t += 0.033; if (!off && P.pos.y < 3) off = t; if (!seen && EN.alerted && t > 0.5) seen = t; lo = Math.min(lo, P.hp); if (Math.round(t * 30) % 300 === 0) await new Promise((r) => setTimeout(r, 0)); }
  MO.hud.say = say; const r = { mode, diff, won: M.state === 'done', dead: !P.alive, t: Math.round(t), seen: Math.round(seen * 10) / 10, lo: Math.round(lo), x: Math.round(P.pos.x), z: Math.round(P.pos.z), k: EN.kills, said }; await new Promise((q) => setTimeout(q, 0)); return r;
}
async function open(browser, how) {
  const p = await (await browser.newContext(how || { viewport: { width: 320, height: 200 } })).newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {},
    cp: { id: 'railyard', ids: ['A', 'B', 'C'], pos: { x: 57, y: 4.5, z: -40.2, yaw: 2.6 }, st: { cpIn: true, alarm: true, clockOn: true, clock: 0, up: true, blown: true, phase: 'boom', outT: 4.5, wait: 0 }, time: 300, retries: 0, vet: 0, tl: [10, 100, 30] } })); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&nocine=1&m=railyard'); await p.waitForFunction('window.__ready === true', null, { timeout: 180000 });
  await p.evaluate(() => { MO.R.render = () => {}; const raf = window.requestAnimationFrame; __mo.deploy(MO.mission.resume()); }); await p.waitForFunction(() => /play|intro/.test(MO.mission.state), null, { timeout: 120000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 1; }); await p.waitForTimeout(150); await p.evaluate(install); return p;      // (from here only the test steps the game)
}
module.exports = { open, attempt };
if (require.main === module) (async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const D = opt('diff', 'recruit,regular,veteran').split(','), WHO = opt('who', 'idle,sprint,sneak,shed,fight').split(','), N = +opt('n', measure ? 12 : 6), L = [], all = {}; for (const who of WHO) for (const d of D) L.push([who, d]);
  const work = async () => { const p = await open(browser); while (L.length) { const [who, d] = L.shift(), R = []; for (let i = 0; i < (who === 'idle' || who === 'foot' ? Math.min(N, 3) : !measure && who === 'sprint' && d === 'regular' ? N * 2 : N); i++) R.push(await p.evaluate(attempt, [who, 240, d])); if (p.errs.length) throw new Error(p.errs.join('\n'));
    const m = (f) => R.reduce((a, q) => a + f(q), 0) / R.length, won = R.filter((q) => q.won); all[who + ':' + d] = { won: won.length / R.length, R }; console.log([who.padEnd(6), d.padEnd(8), 'reached the truck ' + won.length + ' of ' + R.length, 'after ' + Math.round(won.reduce((a, q) => a + q.t, 0) / Math.max(1, won.length)) + ' s', 'seen at ' + m((q) => q.seen).toFixed(1) + ' s', 'lowest health ' + Math.round(m((q) => q.lo)), 'fell: ' + R.filter((q) => q.dead).map((q) => q.t + 's@' + q.x + ',' + q.z).join(' ')].join('  ')); if (argv.includes('--said')) console.log('   ' + R[0].said.join('\n   ')); } };
  if (measure) { await Promise.all(Array.from({ length: +opt('pages', 3) }, work)); await browser.close(); return; }
  console.log('WWII: Frontline, Rail Yard after the blast'); let failed = 0; const check = (ok, what, more) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || more === undefined ? '' : '  ' + JSON.stringify(more))); if (!ok) failed++; };
  /* the words and the small things, one page */
  { const p = await open(browser), r = await p.evaluate(async () => {
      const M = MO.mission, P = MO.player, W = MO.weapon, EN = MO.enemies, L = MO.level, o = {}, step = (s) => __mo.step(Math.round(s * 30)), title = () => document.getElementById('h-objt').textContent, line = () => document.getElementById('d-line').textContent;
      const mark = () => [...document.querySelectorAll('#marks .h-mark.exit b')].map((e) => e.textContent).join(), said = []; const say = MO.hud.say; MO.hud.say = (w, x, d) => { said.push(x); say(w, x, d); }; MO.hud.show(true);
      M.begin(true); M.state = 'play'; step(1); o.early = mark(); EN.clear();
      // all three set and nobody up on the stage yet: the save as it was a moment after the third charge
      const st = M.state_(); st.blown = false; st.phase = 'set'; st.up = false; st.clockOn = true; st.clock = 150; st.outT = 0; L.exit = { x: 56.6, z: -40.4, y: 4.5, foot: { x: 50.3, z: -43.3 } }; P.god = true; P.pos.set(20, 0, -46); M.objective(); step(0.5); o.far = title(); said.length = 0; P.pos.set(50.3, 0, -43.3); step(5); o.foot = title(); o.footSaid = said.slice();
      // the blast itself, with an empty gun: the way out keeps its name till it moves, both guns are filled
      W.ammo; const S = MO.weapon; P.pos.set(56.6, 4.5, -40.4); S.ammo = 0; S.reserve = 0; o.before = S.ammo; M.state_().clock = 0.02; step(0.2); o.boom = M.state_().phase; o.label = MO.missions.current.exitLabel; o.after = [S.ammo, S.reserve]; o.where = L.exit.x > 0; P.god = false;
      // what the death screen says
      P.damage(9999, 60, -5, 'r'); o.line = line(); await new Promise((r) => setTimeout(r, 50));
      M.begin(true); M.state = 'play'; step(1); P.damage(9999, 60, -5, 'r'); o.line2 = line(); await new Promise((r) => setTimeout(r, 50));      // (the same place again)
      M.begin(true); M.state = 'play'; step(1);
      // two who have climbed after you, and you gone down again, in plain sight of them: they come down too
      const st2 = M.state_(); P.god = true; P.pos.set(56.6, 4.5, -40.4); st2.wait = 89.9; step(0.5); const two = EN.list.filter((s) => s.alive && s.searchT > 100); two.forEach((s, i) => { s.x = 49.5 - i; s.z = -43.3; s.path = null; }); st2.wait = 130; step(9); o.up = two.filter((s) => s.alive && s.y > 1).length; for (let i = 0; i < 28; i++) { P.pos.set(47, 0, -40); step(0.5); two.forEach((s) => { s.los = true; }); } o.left = two.filter((s) => s.alive && s.y > 1).length; o.two = two.length;
      EN.clear(); const a = EN.spawn('r', 30, -46.5, {}); P.pos.set(30, 0, -47.6); void a; const msgs = []; MO.on('msg', (m) => msgs.push(m)); return o; });
    check(r.far === 'Climb the coal stage by the north gate' && r.foot === 'Climb the stair', 'at the foot of the coal stage it says to climb the stair', [r.far, r.foot]); check(r.footSaid.some((x) => /stair/.test(x)), 'and Dunning says so within 5 s', r.footSaid);
    check(r.label === 'Coal stage' && r.boom === 'boom', 'while the train goes up the way out is still the coal stage', [r.label, r.boom]); check(r.after[0] === 30 && r.after[1] >= 100, 'the checkpoint after the blast fills the guns', [r.before, r.after]);
    check(/rifleman shot you from \d+ m/.test(r.line) && /after the blast/.test(r.line), 'the death screen says what killed you and where you come back in: ' + r.line); check(!/north wall/.test(r.line) && /north wall/.test(r.line2), 'the second time you fall there it also says how to get past them: ' + r.line2); check(r.two === 2 && r.up > 0 && r.left === 0, 'the two who climb after you come down again when you leave', [r.two, r.up, r.left]);
    if (p.errs.length) check(false, 'no errors', p.errs); await p.context().close(); }
  /* the train goes up before anybody has raised the alarm: the blast rouses them, and the floodlights it has put out stay out */
  { const p = await open(browser), r = await p.evaluate(() => { const M = MO.mission, P = MO.player, L = MO.level, out = { said: [] }; const m0 = MO.hud.msg; MO.hud.msg = (t) => { out.said.push(t); m0(t); }; M.begin(true); M.state = 'play'; __mo.step(3); const st = M.state_(); P.god = true; MO.enemies.alerted = false; st.alarm = false; st.blown = false; st.phase = 'set'; st.up = true; st.clockOn = true; st.clock = 0.2; st.outT = 0; P.pos.set(56.6, 4.5, -40.4);
      for (let i = 0; i < 20 && !st.blown; i++) __mo.step(1); out.blown = st.blown; MO.enemies.alerted = true; for (let i = 0; i < 240; i++) __mo.step(1); out.lit = L.floods.filter((q) => !q.off).length; return out; });
    check(r.blown && !r.lit && !r.said.some((x) => /Floodlights!/.test(x)), 'the train blown before the alarm: no floodlights after it', r); await p.context().close(); }
  /* a phone: a line on the radio does not lie over the coal stage's marker, nor does the marker then lie on the crosshair. Dead ahead on a phone held sideways
     there is no room for it between the compass and the radio, and it waits (the compass has it: hud.js, since 24 December 2026); to the side it is there */
  for (const [w, h] of [[844, 390], [390, 844]]) { const p = await open(browser, { viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), r = await p.evaluate(() => {
      const M = MO.mission, P = MO.player, out = []; M.begin(true); M.state = 'play'; __mo.step(3); MO.enemies.clear(); const st = M.state_(); st.blown = false; st.phase = 'set'; st.up = false; st.clockOn = true; st.clock = 150; st.outT = 0; MO.level.exit = { x: 56.6, z: -40.4, y: 4.5, foot: { x: 50.3, z: -43.3 } }; P.god = true; M.objective(); MO.hud.quiet(); MO.hud.show(true);
      MO.hud.say('Sgt. Dunning', MO.T('All three are set. Now get clear of it: up on the coal stage by the north gate, all of you. Go!'), 50); const box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      for (const [y, turn] of [[0, 0], [0.08, 0], [-0.08, 0], [-0.2, 0], [0, 0.45], [0, -0.45]]) { P.pos.set(20, 0, -46); P.yaw = Math.atan2(-(56.6 - 20), -(-40.4 + 46)) + turn; P.pitch = y; __mo.step(4); const R = document.getElementById('radio'), m = document.querySelector('#marks .h-mark.exit'), b = box(m); out.push([R.classList.contains('on') && m.style.display !== 'none', hit(b, box(R)), b.top, b.bottom]); } return out; });
    check(r.some((q) => q[0]) && r.every((q) => !q[0] || !q[1]), w + ' x ' + h + ': the radio line does not lie over the coal stage marker', r); if (w > h) check(r.slice(0, 3).every((q) => q[3] < h / 2 - 20 || q[2] > h / 2 + 20), 'and the marker keeps off the crosshair', r); await p.context().close(); }
  L.length = 0; for (const [w, d] of [['sprint', 'regular'], ['sprint', 'veteran'], ['sneak', 'regular'], ['shed', 'regular'], ['fight', 'recruit'], ['idle', 'regular'], ['foot', 'regular']]) L.push([w, d]);
  await Promise.all(Array.from({ length: +opt('pages', 2) }, work)); const w = (k) => all[k].won, n = (L) => L.reduce((a, b) => a + b, 0) / L.length;
  check(w('sprint:regular') <= 0.7 && w('sprint:veteran') <= 0.35, 'a straight sprint to the truck usually does not work on Regular, and hardly ever on Veteran', [w('sprint:regular'), w('sprint:veteran')]);      // (it gets through about 6 times in 24 and 0 in 18; with too few tries this failed by chance)
  check(all['sprint:regular'].R.every((q) => q.seen > 10), 'for ten seconds after the blast nobody notices you', all['sprint:regular'].R.map((q) => q.seen));
  check(n([w('sneak:regular'), w('shed:regular')]) >= 0.5, 'keeping low works more often than not, along the wall or through the shed'); check(w('fight:recruit') >= 0.5, 'so does fighting, on Recruit'); check(w('idle:regular') === 0 && all['idle:regular'].R.every((q) => q.dead), 'staying on the coal stage does not last');
  check(all['foot:regular'].R.every((q) => q.said.some((x) => /cannot stay here/.test(x)) && (q.dead || q.said.some((x) => /Two of them are coming|They have seen you!/.test(x)))), 'nor is it quiet at its foot: you are told to go, and men come for you (or have seen you already)', all['foot:regular'].R[0].said); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
