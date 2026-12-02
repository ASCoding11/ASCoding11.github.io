#!/usr/bin/env node
/* Midnight Ops: the checks that stand in for a person playing. Run from the repo root with the site served:

     python3 -m http.server 8765 &
     node e63334287a3deaa3/ironveil/tests/play.js                 every mission, both checks
     node e63334287a3deaa3/ironveil/tests/play.js nightdrop       one mission
     node e63334287a3deaa3/ironveil/tests/play.js --skill human   the weaker player (slow to react, wobbly aim, sees less far)
     node e63334287a3deaa3/ironveil/tests/play.js --numbers       only the shooting numbers
     BASE=http://localhost:8000 node ...                          a server somewhere else

   What it does, per mission, in headless Chromium (Playwright, already installed in the cloud workspace):
   1. reach: window.__mo.reach() must return an empty list (every target, checkpoint, gate and the way out can be
      walked to by the path grid).
   2. walk: a scripted player follows ROUTES below by the game's own path grid, fights what it can see, plants the
      charges and holds where the mission ends, coming back in from checkpoints when it dies. The mission must end
      'done'. It uses no cover, so its deaths say little about a person's; they do show a checkpoint that kills you
      on arrival (a loop) or a place nobody can get past (stuck).
   Once: the shooting numbers. The time-to-kill table from MO.TUNE; full-auto round counts at 20, 30, 60 and 144
   frames a second (must match the gun's rate within one round); aim sensitivity against the field-of-view ratio.

   ROUTES are waypoints through each map: [x, z] walk there; ['use', id] go to that target and hold E; ['wait', x, z, s]
   go there and wait (a fuse); ['hold', x, z] go there and stay (a mission that ends by itself); ['exit'] walk to the
   way out. When a map changes, change its route. The software renderer draws about a frame a second, so the game is
   advanced with __mo.step(n) and nothing here measures speed. Exit code 1 if anything fails. */
const { chromium } = require('playwright');
const ROUTES = {
  nightdrop: [[-22.5, 51], [-22.5, 41.5], [-31.5, 40.5], [-31.5, 33.6], [-30, 31], [-25.5, 30.6], [-20.5, 30.3], [-18, 28.6], [-18, 25], ['use', 'A'], ['wait', -10, 26, 7.5], [-7.5, 20.5], [0, 18.5], [8, 16.5], [14.5, 16.5], [14.5, 11.5], [23.5, 11.5], ['use', 'B'], ['wait', 19, 11.5, 7.5],
    [14.5, 11.5], [14.5, 16.5], [8, 16.5], [0, 14], [0, 2], [-3, -8.3], [-20, -8.6], [-24.4, -14], [-24.3, -21], [-20.5, -22.8], [-20.5, -27], [-18, -31.6], [-14.5, -36.5], ['use', 'C'], ['wait', -9, -36, 7.5], [-7, -42.7], [-2.5, -43], [-2, -60], ['hold', -1.9, -68]],
  radiomast: [[-40, 40], [-36, 14], [-34, -12], [-28, -12], [-20, -10.5], [-10, -9], [-6.5, -9.5], [-6.5, -25.5], [-9.5, -27], [-13, -27], ['use', 'R'], ['wait', -12, -24, 7.5], [-6.5, -27], [0, -22], ['use', 'M'], ['wait', -2, -26, 7.5],
    [-6.5, -26], [-6.5, -9.5], [-20, -10.5], [-28, -12], [-34, -12], [-40, -30], [-46, -50], ['exit']],
  bridge: [[45, 45], [28, 34], [22, 22], [16, 8], [12.5, 1.5], [6, 0.3], ['use', 'A'], [-6, 0], ['use', 'B'], [-4, 0], ['hold', 11.6, 1.2]]
};
const SKILLS = { ace: { see: 60, seeHot: 60, react: 0.35, turn: 4.2, wob: 0.011, tol: 0.035, retreat: 0 }, human: { see: 30, seeHot: 60, react: 0.6, turn: 2.6, wob: 0.03, tol: 0.05, retreat: 35 } };
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const BASE = process.env.BASE || 'http://localhost:8765', skill = opt('skill', 'ace'), only = argv.find((a) => ROUTES[a]), numbersOnly = argv.includes('--numbers');
let failed = 0; const fail = (m) => { failed++; console.log('  FAIL ' + m); }, pass = (m) => console.log('  ok   ' + m);

/* runs in the page: takes over the input each frame and plays */
function installBot([route, SK]) {
  const P = MO.player, I = MO.input, B = window.__bot = { route: route, i: 0, deaths: 0, at: [], path: null, pi: 0, repath: 0, seenT: 0, tgt: null, waitT: 0, spot: null, hurtT: 0 };
  const goTo = (x, z, dt) => { B.repath -= dt; if (!B.path || B.repath <= 0) { B.repath = 1; B.path = MO.phys.path(P.pos.x, P.pos.z, x, z); B.pi = 0; }
    let q = B.path && B.path[B.pi]; if (!q) { B.path = null; q = { x: x, z: z }; } else if (Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 0.5) { B.pi++; return; }
    P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(q.x - P.pos.x), -(q.z - P.pos.z))), -5 * dt, 5 * dt); P.pitch *= 0.9; I.my = 1; };
  const spotFor = (t) => { const reach = t.reach || 2.6; let best = null, bl = 1e9;      // the nearest place to stand at a target, by path
    for (let d = reach - 0.35; d > 0.9; d -= 0.3) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!MO.phys.walkable(x, z) || MO.phys.blocked(x, 0, z, 0.3, 1.7) || !MO.mission.clear(t, x, (t.y0 || 0) + 1.66, z)) continue;
      const p = MO.phys.path(P.pos.x, P.pos.z, x, z); if (!p || !p.length) continue; let len = 0, px = P.pos.x, pz = P.pos.z; for (const q of p) { len += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; }
      if (Math.hypot(px - x, pz - z) > 1.2) continue; if (len < bl) { bl = len; best = [x, z]; } }
    return best; };
  const poll = I.poll;
  I.poll = (dt) => { poll(dt); if (!P.alive || MO.mission.state !== 'play') { I.fire = false; return; }
    const w = B.route[B.i]; I.mx = 0; I.my = 0; I.fire = false; I.aim = false; I.use = false; I.sprint = false;
    let tgt = null, bd = 99; const ex = P.pos.x, ey = P.pos.y + P.eye, ez = P.pos.z;      // the nearest soldier it can see
    for (const e of MO.enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - ex, e.z - ez); if (d > (e.state === 'combat' && e.aim > 0.5 ? SK.seeHot : SK.see)) continue;
      if (d < bd && MO.phys.los(ex, ey, ez, e.x, e.y + (e.duck > 0.5 ? 0.75 : 1.25), e.z)) { bd = d; tgt = e; } }
    if (tgt !== B.tgt) { B.tgt = tgt; B.seenT = 0; }
    if (tgt) { B.seenT += dt; const dx = tgt.x - ex, dy = tgt.y + (tgt.duck > 0.5 ? 0.7 : 1.2) - ey, dz = tgt.z - ez, hd = Math.hypot(dx, dz), wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, hd), turn = SK.turn * dt;
      if (P.hp < SK.retreat) B.hurtT = 3.5;      // badly hurt: back away until the health returns (a person would get behind something)
      if (B.hurtT > 0 && P.hp < 80) { B.hurtT -= dt; I.crouch = false; I.my = -1; P.yaw += MO.clamp(MO.angDiff(P.yaw, wy), -turn, turn); return; }
      if (B.seenT > SK.react) { P.yaw += MO.clamp(MO.angDiff(P.yaw, wy), -turn, turn) + (Math.random() - 0.5) * SK.wob; P.pitch += MO.clamp(wp - P.pitch, -turn, turn) + (Math.random() - 0.5) * SK.wob;
        I.aim = hd > 14; I.crouch = true; if (Math.abs(MO.angDiff(P.yaw, wy)) < SK.tol && Math.abs(wp - P.pitch) < SK.tol) I.fire = (MO.time % 0.9) < 0.6; }
      return; }
    I.crouch = false; if (!w) return; const k = w[0];
    if (k === 'use') { const t = MO.level.targets.find((q) => q.id === w[1]); if (!t || t.planted) { B.i++; B.spot = null; B.path = null; return; }
      if (!B.spot) { B.spotT = (B.spotT || 0) - dt; if (B.spotT > 0) return; B.spotT = 1; B.spot = spotFor(t); if (!B.spot) return; }      // (looked for once a second: it is many path searches)
      if (Math.hypot(B.spot[0] - P.pos.x, B.spot[1] - P.pos.z) > 0.45) { goTo(B.spot[0], B.spot[1], dt); return; }
      P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z))), -6 * dt, 6 * dt); P.pitch += (-0.25 - P.pitch) * 0.2; I.use = true; return; }
    if (k === 'wait') { if (Math.hypot(w[1] - P.pos.x, w[2] - P.pos.z) < 1.2) { B.waitT += dt; if (B.waitT > w[3]) { B.waitT = 0; B.i++; B.path = null; } return; } goTo(w[1], w[2], dt); return; }
    if (k === 'hold') { if (Math.hypot(w[1] - P.pos.x, w[2] - P.pos.z) > 1.5) goTo(w[1], w[2], dt); return; }
    if (k === 'exit') { goTo(MO.level.exit.x, MO.level.exit.z, dt); return; }
    if (Math.hypot(w[0] - P.pos.x, w[1] - P.pos.z) < 1.1) { B.i++; B.path = null; return; }
    goTo(w[0], w[1], dt); };
}
/* runs in the page: the shooting numbers */
function numbers() {
  const out = { ttk: [], rate: [], ads: [] }, T = MO.TUNE, P = MO.player, I = MO.input, W = MO.weapon, S = MO.settings; P.god = true; MO.enemies.clear();
  for (const g of T.guns) for (const k of ['r', 's', 'mg']) { const n = Math.ceil(T.enemy.hp[k] / g.dmg); out.ttk.push({ gun: g.name, target: k, hp: T.enemy.hp[k], shots: n, s: +((n - 1) / (g.rpm / 60)).toFixed(3), auto: g.auto }); }
  const g0 = T.guns[0], mag = g0.mag; g0.mag = 1e6;
  for (const fps of [20, 30, 60, 144]) { W.reset(); P.shots = 0; I.fire = true; I.aim = false; I.sprint = false; const dt = 1 / fps; for (let t = 0; t < 10 - 1e-9; t += dt) W.update(dt); I.fire = false; W.update(dt); out.rate.push({ fps: fps, rounds: P.shots, want: g0.rpm / 6 }); }
  g0.mag = mag; W.reset();
  const turn = (aim) => { P.aimK = aim; I.aim = !!aim; I.lx = 100; I.ly = 0; const y0 = P.yaw; P.update(1 / 60); I.lx = 0; return Math.abs(P.yaw - y0); }, f0 = S.fov;
  for (const fov of [60, 74, 95]) { S.fov = fov; const a = turn(0), b = turn(1), ads = fov - (fov - 50) * 0.72; out.ads.push({ fov: fov, ratio: +(b / a).toFixed(3), want: +(0.8 * Math.tan(ads * Math.PI / 360) / Math.tan(fov * Math.PI / 360)).toFixed(3) }); }
  S.fov = f0; P.aimK = 0; I.aim = false; return out;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (mission) => { const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {} });
    const page = await ctx.newPage(), errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&m=' + mission, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', null, { timeout: 180000 });
    await page.evaluate(() => window.__mo.deploy(false)); await page.waitForTimeout(900); await page.evaluate(() => window.__mo.step(150));
    return { page, ctx, errs }; };

  { console.log('shooting numbers'); const { page, ctx, errs } = await open('nightdrop'); const n = await page.evaluate(numbers);
    for (const r of n.ttk) { const line = r.gun + ' on ' + r.target + ' (' + r.hp + '): ' + r.shots + ' rounds, ' + r.s + ' s'; if (r.auto && (r.s < 0.2 || r.s > 0.5)) fail(line + ', outside 0.2 to 0.5 s'); else pass(line); }
    for (const r of n.rate) (Math.abs(r.rounds - r.want) <= 1 ? pass : fail)('full auto at ' + r.fps + ' frames a second: ' + r.rounds + ' rounds in 10 s (the gun fires ' + r.want.toFixed(1) + ')');
    for (const r of n.ads) (Math.abs(r.ratio - r.want) < 0.01 ? pass : fail)('aim turn ratio at field of view ' + r.fov + ': ' + r.ratio + ' (wanted ' + r.want + ')');
    if (errs.length) fail('console errors: ' + errs.slice(0, 3).join(' | ')); await ctx.close(); }

  for (const mission of numbersOnly ? [] : (only ? [only] : Object.keys(ROUTES))) {
    console.log(mission + ' (' + skill + ')'); const { page, ctx, errs } = await open(mission);
    const bad = await page.evaluate(() => window.__mo.reach()); (bad.length ? fail : pass)('reach: ' + (bad.length ? bad.join(', ') : 'everything can be walked to'));
    await page.evaluate(installBot, [ROUTES[mission], SKILLS[skill]]);
    let last = '', stuck = 0, r = null, deaths = 0, end = 'ran out of time';
    for (let k = 0; k < 900; k++) {
      r = await page.evaluate(() => { __mo.step(150); const B = window.__bot, P = MO.player, M = MO.mission; return { st: M.state, i: B.i, x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), t: M.time | 0, kills: MO.enemies.kills, hold: B.route[B.i] && B.route[B.i][0] === 'hold' }; });
      if (r.st === 'dead') { deaths++; if (deaths > 40) { end = 'died 40 times'; break; } await page.waitForTimeout(1700); await page.evaluate(() => __mo.deploy(true)); await page.waitForTimeout(900);
        await page.evaluate(() => { const B = window.__bot, P = MO.player; B.path = null; B.spot = null; B.waitT = 0; let best = B.i, bd = 1e9;      // carry on from the step nearest where it came back in
          B.route.forEach((w, j) => { if (j > B.i || typeof w[0] !== 'number') return; const d = Math.hypot(w[0] - P.pos.x, w[1] - P.pos.z); if (d < bd) { bd = d; best = j; } }); B.i = best; }); continue; }
      if (r.st === 'done') { end = 'done'; break; }
      const key = r.i + '|' + r.x + '|' + r.z + '|' + r.kills; stuck = key === last ? stuck + 1 : 0; last = key;
      if (stuck > (r.hold ? 60 : 24)) { end = 'stuck at step ' + r.i + ' (' + r.x + ', ' + r.z + ')'; break; }
    }
    (end === 'done' ? pass : fail)('walk: ' + end + ' after ' + (r ? r.t : 0) + ' s of play, ' + deaths + ' deaths');
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
